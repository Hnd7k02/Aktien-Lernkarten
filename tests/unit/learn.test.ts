import { describe, expect, it } from 'vitest';
import { COMPANIES } from '@/lib/data';
import { filtersActive, isGap, matches, NO_FILTERS, pool, roundKey } from '@/lib/learn/filters';
import {
  againIds,
  boxOf,
  browse,
  canUndo,
  currentId,
  isPassDone,
  newRound,
  nextBox,
  orderForRound,
  rate,
  record,
  startRepetition,
  tally,
  undo,
  type Progress,
  type Result,
  type Round,
} from '@/lib/learn/round';
import { browserStorage, createStore, defaults, parseSaved, serialize } from '@/lib/learn/storage';

const IDS = ['a', 'b', 'c', 'd', 'e', 'f'];

/** Rates the whole pass with the given results (cycled). */
function play(round: Round, progress: Progress, results: Result[]) {
  let r = round;
  let p = progress;
  let i = 0;
  while (!isPassDone(r)) {
    ({ round: r, progress: p } = rate(r, p, results[i % results.length]!));
    i += 1;
  }
  return { round: r, progress: p };
}

describe('fixed round (feedback 1)', () => {
  it('never grows the counter, whatever the ratings', () => {
    let r = newRound('k', IDS);
    let p: Progress = {};
    const seen: string[] = [];
    const pattern: Result[] = ['again', 'known', 'again', 'again', 'known', 'again'];
    for (let i = 0; i < IDS.length; i++) {
      seen.push(currentId(r)!);
      ({ round: r, progress: p } = rate(r, p, pattern[i]!));
      const t = tally(r);
      expect(t.total).toBe(IDS.length);
      expect(t.done).toBe(i + 1);
    }
    expect(isPassDone(r)).toBe(true);
    expect(currentId(r)).toBeNull();
    // every card exactly once during the round, «nochmal» cards are not reinserted
    expect(seen).toEqual(IDS);
    expect(tally(r)).toEqual({ known: 2, again: 4, open: 0, total: 6, done: 6 });
    // rating after the end changes nothing
    expect(rate(r, p, 'known').round).toBe(r);
  });

  it('brings each «nochmal» card back exactly once after the round', () => {
    const { round } = play(newRound('k', IDS), {}, ['again', 'known']);
    expect(againIds(round)).toEqual(['a', 'c', 'e']);
    const rep = startRepetition(round);
    expect(rep.pass.index).toBe(1);
    expect(rep.pass.ids).toEqual(['a', 'c', 'e']);
    expect(tally(rep)).toEqual({ known: 0, again: 0, open: 3, total: 3, done: 0 });
    // knowing them all ends the repetition: no further stack
    const done = play(rep, {}, ['known']).round;
    expect(againIds(done)).toEqual([]);
    expect(startRepetition(done).pass.ids).toEqual([]);
  });

  it('offers a shorter stack for cards that are still «nochmal»', () => {
    const first = play(newRound('k', IDS), {}, ['again']).round;
    const second = play(startRepetition(first), {}, ['known', 'again']).round;
    expect(startRepetition(second).pass.ids).toEqual(['b', 'd', 'f']);
    expect(startRepetition(second).pass.index).toBe(2);
  });
});

describe('Leitner boxes 1–3', () => {
  it('moves known cards up, «nochmal» back to box 1', () => {
    expect(nextBox(0, 'known')).toBe(2);
    expect(nextBox(0, 'again')).toBe(1);
    expect(nextBox(1, 'known')).toBe(2);
    expect(nextBox(2, 'known')).toBe(3);
    expect(nextBox(3, 'known')).toBe(3);
    expect(nextBox(3, 'again')).toBe(1);
  });

  it('keeps boxes and counts across rounds', () => {
    let p: Progress = {};
    p = play(newRound('k', ['a', 'b']), p, ['known', 'again']).progress;
    expect(p).toEqual({
      a: { box: 2, seen: 1, known: 1, again: 0 },
      b: { box: 1, seen: 1, known: 0, again: 1 },
    });
    p = play(newRound('k', ['a', 'b']), p, ['known', 'known']).progress;
    expect([boxOf(p, 'a'), boxOf(p, 'b'), boxOf(p, 'new')]).toEqual([3, 2, 0]);
    expect(p.b).toEqual({ box: 2, seen: 2, known: 1, again: 1 });
  });

  it('orders a round: box 1, new, box 2, box 3; shuffles only within a box', () => {
    const p: Progress = {
      a: { box: 3, seen: 2, known: 2, again: 0 },
      b: { box: 1, seen: 1, known: 0, again: 1 },
      d: { box: 2, seen: 1, known: 1, again: 0 },
    };
    expect(orderForRound(['a', 'b', 'c', 'd', 'e'], p, false)).toEqual(['b', 'c', 'e', 'd', 'a']);
    const backwards = (() => {
      let x = 1;
      return () => (x -= 0.1);
    })();
    expect(orderForRound(['a', 'b', 'c', 'd', 'e'], p, true, backwards)).toEqual([
      'b',
      'e',
      'c',
      'd',
      'a',
    ]);
  });
});

describe('answers outside the card mode', () => {
  it('move the box like a rating (Wer bin ich?)', () => {
    let p: Progress = {};
    p = record(p, 'a', 'known');
    p = record(p, 'a', 'known');
    expect(p.a).toEqual({ box: 3, seen: 2, known: 2, again: 0 });
    p = record(p, 'a', 'again');
    expect(p.a).toEqual({ box: 1, seen: 3, known: 2, again: 1 });
  });
});

describe('undo', () => {
  it('takes back the last rating: card, result and box', () => {
    let r = newRound('k', IDS);
    let p: Progress = { b: { box: 2, seen: 1, known: 1, again: 0 } };
    ({ round: r, progress: p } = rate(r, p, 'known'));
    ({ round: r, progress: p } = rate(r, p, 'again'));
    expect(canUndo(r)).toBe(true);
    ({ round: r, progress: p } = undo(r, p));
    expect(currentId(r)).toBe('b');
    expect(r.pass.results[1]).toBeNull();
    expect(p.b).toEqual({ box: 2, seen: 1, known: 1, again: 0 });
    ({ round: r, progress: p } = undo(r, p));
    expect(currentId(r)).toBe('a');
    expect(p.a).toBeUndefined();
    expect(canUndo(r)).toBe(false);
    expect(undo(r, p).round).toBe(r);
  });
});

describe('nur blättern', () => {
  it('moves forward and back without rating', () => {
    let r = newRound('k', ['a', 'b', 'c']);
    r = browse(r, -1);
    expect(r.pos).toBe(0);
    r = browse(browse(browse(browse(r, 1), 1), 1), 1);
    expect(r.pos).toBe(3);
    expect(isPassDone(r)).toBe(true);
    r = browse(r, -1);
    expect(currentId(r)).toBe('c');
    expect(tally(r)).toEqual({ known: 0, again: 0, open: 3, total: 3, done: 2 });
    expect(r.undo).toEqual([]);
  });
});

describe('filters', () => {
  const p: Progress = {
    roche: { box: 1, seen: 1, known: 0, again: 1 },
    novartis: { box: 2, seen: 1, known: 1, again: 0 },
    nestle: { box: 3, seen: 2, known: 2, again: 0 },
  };

  it('takes boxes 1 and 2 as gaps', () => {
    expect(['roche', 'novartis', 'nestle', 'abb'].map((id) => isGap(p, id))).toEqual([
      true,
      true,
      false,
      false,
    ]);
    const gaps = pool(COMPANIES, 'ch', { ...NO_FILTERS, onlyGaps: true }, p);
    expect(gaps.map((c) => c.id)).toEqual(['roche', 'novartis']);
  });

  it('filters by deck, group, sector and KI', () => {
    expect(pool(COMPANIES, 'ch', NO_FILTERS, {})).toHaveLength(54);
    expect(pool(COMPANIES, 'all', NO_FILTERS, {})).toHaveLength(COMPANIES.length);
    expect(pool(COMPANIES, 'us', { ...NO_FILTERS, group: 'private' }, {})).toHaveLength(6);
    const semi = pool(COMPANIES, 'all', { ...NO_FILTERS, sector: 'semi', onlyAi: true }, {});
    expect(semi.length).toBeGreaterThan(0);
    expect(semi.every((c) => c.sector === 'semi' && c.ai !== null)).toBe(true);
    expect(matches(COMPANIES[0]!, 'us', NO_FILTERS, {})).toBe(false);
  });

  it('knows when filters are active and builds a round key', () => {
    expect(filtersActive(NO_FILTERS)).toBe(false);
    expect(filtersActive({ ...NO_FILTERS, onlyAi: true })).toBe(true);
    expect(roundKey('ch', NO_FILTERS)).toBe('ch|all|all|-|-');
    expect(roundKey('us', { sector: 'semi', group: 'ranked', onlyAi: true, onlyGaps: true })).toBe(
      'us|semi|ranked|ai|gaps',
    );
  });
});

describe('storage (with fallback)', () => {
  const ids = new Set(COMPANIES.map((c) => c.id));

  function memoryStorage() {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  }

  it('saves and loads deck, filters, settings, progress, round and record', () => {
    const store = createStore(memoryStorage());
    const round = rate(newRound('ch|all|all|-|-', ['roche', 'novartis']), {}, 'again');
    const state = {
      ...defaults(),
      deck: 'us' as const,
      filters: { ...NO_FILTERS, onlyAi: true },
      settings: { browseOnly: true, scaleKind: 'linear' as const, shuffle: true },
      progress: round.progress,
      round: round.round,
      duelBest: 7,
    };
    store.save(state);
    expect(store.persistent).toBe(true);
    const back = store.load(ids);
    expect(back).toEqual({ ...state, round: { ...round.round, undo: [] } });
    store.clear();
    expect(store.load(ids)).toEqual(defaults());
  });

  it('drops what is broken or unknown instead of failing', () => {
    expect(parseSaved('{not json', ids)).toEqual(defaults());
    expect(parseSaved(JSON.stringify({ version: 99 }), ids)).toEqual(defaults());
    const saved = parseSaved(
      JSON.stringify({
        version: 1,
        deck: 'mars',
        filters: { group: 'x', sector: 5 },
        settings: { scaleKind: 'cubic' },
        progress: {
          roche: { box: 2, seen: 1, known: 1, again: -3 },
          ghost: { box: 1 },
          ubs: { box: 9 },
        },
        round: {
          key: 'k',
          pass: { index: 0, ids: ['roche', 'ghost'], results: [null, null] },
          pos: 0,
        },
        duelBest: -2,
      }),
      ids,
    );
    expect(saved.deck).toBe('ch');
    expect(saved.filters).toEqual(NO_FILTERS);
    expect(saved.settings.scaleKind).toBe('log');
    expect(saved.progress).toEqual({ roche: { box: 2, seen: 1, known: 1, again: 0 } });
    expect(saved.round).toBeNull();
    expect(saved.duelBest).toBe(0);
    expect(serialize(defaults())).toContain('"version":1');
  });

  it('keeps working in memory when the storage throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    const store = createStore(broken);
    store.save({ ...defaults(), duelBest: 3 });
    expect(store.persistent).toBe(false);
    expect(store.load(ids).duelBest).toBe(3);
    const none = createStore(null);
    none.save({ ...defaults(), deck: 'world' });
    expect(none.load(ids).deck).toBe('world');
    expect(none.persistent).toBe(false);
    expect(browserStorage()).toBeNull();
  });
});
