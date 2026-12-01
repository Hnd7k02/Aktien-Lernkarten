/**
 * Learning logic (MASTER_PROMPT, feedback 1). A round has a fixed size, so the counter never grows
 * («25 / 54»). «Nochmal» cards do not come back during the round; after it they form a short
 * repetition stack, each card exactly once («12 Karten nochmal üben?»). Simple Leitner boxes 1–3
 * carry over between rounds, the last ratings can be undone, and «nur blättern» moves through the
 * cards without rating. Pure functions over plain data; the app keeps and stores the state.
 */

export type Result = 'known' | 'again';
export type Box = 1 | 2 | 3;

export interface CardProgress {
  box: Box;
  seen: number;
  known: number;
  again: number;
}

/** Progress per card id; a card without entry is new. */
export type Progress = Readonly<Record<string, CardProgress>>;

export interface Pass {
  /** 0 = the round, 1, 2 … = repetition stacks after it. */
  index: number;
  ids: string[];
  /** One entry per id; null = not rated (yet or skipped while browsing). */
  results: (Result | null)[];
}

interface UndoStep {
  pos: number;
  id: string;
  before: CardProgress | undefined;
}

export interface Round {
  /** Deck and filters the round was built for (roundKey). */
  key: string;
  pass: Pass;
  /** Index of the current card in the pass; ids.length = pass done. */
  pos: number;
  /** Ratings of the current pass that can be undone, latest last. */
  undo: UndoStep[];
}

/** Leitner box of a card; 0 for a new card. */
export function boxOf(progress: Progress, id: string): 0 | Box {
  return progress[id]?.box ?? 0;
}

/** Known moves one box up (a new card starts in box 1), «nochmal» goes back to box 1. */
export function nextBox(box: 0 | Box, result: Result): Box {
  if (result === 'again') return 1;
  return Math.min(3, Math.max(1, box) + 1) as Box;
}

/** Order of a new round: box 1 first, then new cards, then box 2, then box 3. */
const PRIORITY: Record<0 | Box, number> = { 1: 0, 0: 1, 2: 2, 3: 3 };

/**
 * Ids in round order: by Leitner priority; within a box in the given order (by rank), or
 * shuffled if `shuffle`.
 */
export function orderForRound(
  ids: readonly string[],
  progress: Progress,
  shuffle: boolean,
  random: () => number = Math.random,
): string[] {
  const keyed = ids.map((id, i) => ({
    id,
    p: PRIORITY[boxOf(progress, id)],
    r: shuffle ? random() : i,
  }));
  keyed.sort((a, b) => a.p - b.p || a.r - b.r);
  return keyed.map((k) => k.id);
}

export function newRound(key: string, ids: readonly string[]): Round {
  return { key, pass: { index: 0, ids: [...ids], results: ids.map(() => null) }, pos: 0, undo: [] };
}

/** Id of the card to show, or null when the pass is done. */
export function currentId(round: Round): string | null {
  return round.pass.ids[round.pos] ?? null;
}

export function isPassDone(round: Round): boolean {
  return round.pos >= round.pass.ids.length;
}

/** Progress after one result for a card: box and counters (also used by «Wer bin ich?»). */
export function record(progress: Progress, id: string, result: Result): Progress {
  const before = progress[id];
  const card: CardProgress = {
    box: nextBox(before?.box ?? 0, result),
    seen: (before?.seen ?? 0) + 1,
    known: (before?.known ?? 0) + (result === 'known' ? 1 : 0),
    again: (before?.again ?? 0) + (result === 'again' ? 1 : 0),
  };
  return { ...progress, [id]: card };
}

/** Rates the current card: stores the result, moves its box, goes to the next card. */
export function rate(
  round: Round,
  progress: Progress,
  result: Result,
): { round: Round; progress: Progress } {
  const id = currentId(round);
  if (id === null) return { round, progress };
  const before = progress[id];
  const results = [...round.pass.results];
  results[round.pos] = result;
  return {
    round: {
      ...round,
      pass: { ...round.pass, results },
      pos: round.pos + 1,
      undo: [...round.undo, { pos: round.pos, id, before }],
    },
    progress: record(progress, id, result),
  };
}

export function canUndo(round: Round): boolean {
  return round.undo.length > 0;
}

/** Takes back the last rating of the pass: card, result and box as before. */
export function undo(round: Round, progress: Progress): { round: Round; progress: Progress } {
  const step = round.undo.at(-1);
  if (!step) return { round, progress };
  const results = [...round.pass.results];
  results[step.pos] = null;
  const next = { ...progress };
  if (step.before) next[step.id] = step.before;
  else delete next[step.id];
  return {
    round: {
      ...round,
      pass: { ...round.pass, results },
      pos: step.pos,
      undo: round.undo.slice(0, -1),
    },
    progress: next,
  };
}

/** «Nur blättern»: one card forward or back, without rating; never past the ends. */
export function browse(round: Round, step: 1 | -1): Round {
  const pos = Math.min(Math.max(round.pos + step, 0), round.pass.ids.length);
  return { ...round, pos, undo: [] };
}

/** Ids rated «nochmal» in the current pass, each once, in the order of the pass. */
export function againIds(round: Round): string[] {
  const out: string[] = [];
  round.pass.ids.forEach((id, i) => {
    if (round.pass.results[i] === 'again' && !out.includes(id)) out.push(id);
  });
  return out;
}

/** The repetition stack after a pass: its «nochmal» cards, each exactly once. */
export function startRepetition(round: Round): Round {
  const ids = againIds(round);
  return {
    key: round.key,
    pass: { index: round.pass.index + 1, ids, results: ids.map(() => null) },
    pos: 0,
    undo: [],
  };
}

export interface Tally {
  known: number;
  again: number;
  /** Not rated yet. */
  open: number;
  /** Size of the pass; fixed while it runs. */
  total: number;
  /** Cards behind the current position. */
  done: number;
}

export function tally(round: Round): Tally {
  const r = round.pass.results;
  const known = r.filter((x) => x === 'known').length;
  const again = r.filter((x) => x === 'again').length;
  return {
    known,
    again,
    open: r.length - known - again,
    total: r.length,
    done: Math.min(round.pos, r.length),
  };
}
