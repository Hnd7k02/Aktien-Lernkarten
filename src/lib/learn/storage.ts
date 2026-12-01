/**
 * Learning state in localStorage (MASTER_PROMPT «Lernstand»), with a fallback without storage:
 * if the browser blocks it, the app runs on, only without memory. What is read back is checked;
 * anything broken or unknown is dropped instead of breaking the app.
 */
import type { ScaleKind } from '@/lib/scale';
import { NO_FILTERS, type DeckChoice, type Filters } from './filters';
import type { Box, CardProgress, Progress, Result, Round } from './round';

export const STORAGE_KEY = 'boersen-atlas';
const VERSION = 1;

export interface Settings {
  browseOnly: boolean;
  scaleKind: ScaleKind;
  shuffle: boolean;
}

export interface Saved {
  deck: DeckChoice;
  filters: Filters;
  settings: Settings;
  progress: Progress;
  round: Round | null;
  /** Best series in «Grösser?». */
  duelBest: number;
}

export function defaults(scaleKind: ScaleKind = 'log'): Saved {
  return {
    deck: 'ch',
    filters: { ...NO_FILTERS },
    settings: { browseOnly: false, scaleKind, shuffle: false },
    progress: {},
    round: null,
    duelBest: 0,
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const DECKS: readonly DeckChoice[] = ['ch', 'us', 'world', 'all'];
const GROUPS = ['all', 'ranked', 'private', 'aiBonus'];

function cleanProgress(v: unknown, ids: ReadonlySet<string>): Progress {
  if (!isRecord(v)) return {};
  const out: Record<string, CardProgress> = {};
  for (const [id, p] of Object.entries(v)) {
    if (!ids.has(id) || !isRecord(p)) continue;
    const box = p.box;
    if (box !== 1 && box !== 2 && box !== 3) continue;
    const n = (x: unknown): number =>
      Number.isInteger(x) && (x as number) >= 0 ? (x as number) : 0;
    out[id] = { box: box as Box, seen: n(p.seen), known: n(p.known), again: n(p.again) };
  }
  return out;
}

function cleanRound(v: unknown, ids: ReadonlySet<string>): Round | null {
  if (!isRecord(v) || typeof v.key !== 'string' || !isRecord(v.pass)) return null;
  const pass = v.pass;
  if (!Array.isArray(pass.ids) || !Array.isArray(pass.results)) return null;
  if (!Number.isInteger(pass.index) || !Number.isInteger(v.pos)) return null;
  const okIds = pass.ids.every((id) => typeof id === 'string' && ids.has(id));
  const okResults =
    pass.results.length === pass.ids.length &&
    pass.results.every((r) => r === null || r === 'known' || r === 'again');
  const pos = v.pos as number;
  if (!okIds || !okResults || pos < 0 || pos > pass.ids.length) return null;
  return {
    key: v.key,
    pass: {
      index: pass.index as number,
      ids: pass.ids as string[],
      results: pass.results as (Result | null)[],
    },
    pos,
    undo: [],
  };
}

/** Reads a stored state; whatever does not fit is replaced by the default. */
export function parseSaved(
  raw: string | null,
  ids: ReadonlySet<string>,
  base: Saved = defaults(),
): Saved {
  if (!raw) return base;
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return base;
  }
  if (!isRecord(v) || v.version !== VERSION) return base;
  const f = isRecord(v.filters) ? v.filters : {};
  const s = isRecord(v.settings) ? v.settings : {};
  return {
    deck: DECKS.includes(v.deck as DeckChoice) ? (v.deck as DeckChoice) : base.deck,
    filters: {
      sector: typeof f.sector === 'string' ? f.sector : 'all',
      group: GROUPS.includes(f.group as string) ? (f.group as Filters['group']) : 'all',
      onlyAi: f.onlyAi === true,
      onlyGaps: f.onlyGaps === true,
    },
    settings: {
      browseOnly: s.browseOnly === true,
      scaleKind:
        s.scaleKind === 'linear' || s.scaleKind === 'log' ? s.scaleKind : base.settings.scaleKind,
      shuffle: s.shuffle === true,
    },
    progress: cleanProgress(v.progress, ids),
    round: cleanRound(v.round, ids),
    duelBest:
      Number.isInteger(v.duelBest) && (v.duelBest as number) > 0 ? (v.duelBest as number) : 0,
  };
}

export function serialize(state: Saved): string {
  // The undo stack stays in memory only.
  const round = state.round ? { ...state.round, undo: [] } : null;
  return JSON.stringify({ version: VERSION, ...state, round });
}

export interface Store {
  /** False when the browser blocks storage: the app runs without memory. */
  persistent: boolean;
  load(ids: ReadonlySet<string>, base?: Saved): Saved;
  save(state: Saved): void;
  clear(): void;
}

/** A store on top of a Storage, or a memory-only store if there is none or it throws. */
export function createStore(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null,
): Store {
  let memory: string | null = null;
  let persistent = storage !== null;
  const read = (): string | null => {
    if (!persistent) return memory;
    try {
      return storage!.getItem(STORAGE_KEY);
    } catch {
      persistent = false;
      return memory;
    }
  };
  const write = (text: string | null): void => {
    memory = text;
    if (!persistent) return;
    try {
      if (text === null) storage!.removeItem(STORAGE_KEY);
      else storage!.setItem(STORAGE_KEY, text);
    } catch {
      persistent = false;
    }
  };
  return {
    get persistent() {
      return persistent;
    },
    load: (ids, base) => parseSaved(read(), ids, base),
    save: (state) => write(serialize(state)),
    clear: () => write(null),
  };
}

/** localStorage if the browser allows it (private modes and settings can block it). */
export function browserStorage(): Storage | null {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    const probe = `${STORAGE_KEY}:probe`;
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}
