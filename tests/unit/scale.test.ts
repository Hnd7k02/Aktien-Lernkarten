import { describe, expect, it } from 'vitest';
import { makeScale, niceCeil, niceFloor, position, tickLabel, ticks } from '@/lib/scale';
import { deckScale } from '@/lib/size';

describe('nice 1-2-5 values', () => {
  it('rounds down and up to 1-2-5 × 10^n', () => {
    expect([7.8, 24, 32, 391, 1832, 5144].map(niceFloor)).toEqual([5, 20, 20, 200, 1000, 5000]);
    expect([7.8, 24, 32, 391, 1832, 5144].map(niceCeil)).toEqual([10, 50, 50, 500, 2000, 10000]);
    expect(niceFloor(5)).toBe(5);
    expect(niceCeil(200)).toBe(200);
    expect(niceFloor(0.3)).toBe(0.2);
  });
});

describe('deck scales from the data', () => {
  it('spans the deck: Schweiz 5–500, USA 20–10’000, Welt 20–2’000, Alle 5–10’000 Mrd.', () => {
    expect(deckScale('ch', 'log')).toEqual({ kind: 'log', min: 5, max: 500 });
    expect(deckScale('us', 'log')).toEqual({ kind: 'log', min: 20, max: 10000 });
    expect(deckScale('world', 'log')).toEqual({ kind: 'log', min: 20, max: 2000 });
    expect(deckScale('all', 'log')).toEqual({ kind: 'log', min: 5, max: 10000 });
    expect(deckScale('us', 'linear')).toEqual({ kind: 'linear', min: 0, max: 10000 });
  });

  it('falls back to a default range without values', () => {
    expect(makeScale([], 'log')).toEqual({ kind: 'log', min: 1, max: 10 });
    expect(makeScale([NaN, -1], 'linear')).toEqual({ kind: 'linear', min: 0, max: 10 });
  });
});

describe('position', () => {
  const log = { kind: 'log', min: 5, max: 500 } as const;
  it('is logarithmic or linear and clamped', () => {
    expect(position(log, 50)).toBeCloseTo(0.5, 10);
    expect(position(log, 5)).toBe(0);
    expect(position(log, 1000)).toBe(1);
    expect(position(log, 0)).toBe(0);
    expect(position({ kind: 'linear', min: 0, max: 500 }, 125)).toBe(0.25);
  });
});

describe('ticks', () => {
  it('puts log ticks at 1-2-5 and labels powers of ten and both ends', () => {
    const t = ticks({ kind: 'log', min: 5, max: 500 }, 1000);
    expect(t.map((x) => x.value)).toEqual([5, 10, 20, 50, 100, 200, 500]);
    expect(t.filter((x) => x.major).map((x) => x.value)).toEqual([10, 100]);
    expect(t.filter((x) => x.label).map((x) => x.label)).toEqual(['5', '10', '100', '500']);
  });

  it('drops labels that would collide on a narrow bar', () => {
    const t = ticks({ kind: 'log', min: 20, max: 10000 }, 320);
    expect(t.filter((x) => x.label).map((x) => x.label)).toEqual(['20', '100', '1 Bio', '10 Bio']);
    const tiny = ticks({ kind: 'log', min: 5, max: 500 }, 60);
    expect(tiny.filter((x) => x.label).map((x) => x.label)).toEqual(['5', '500']);
  });

  it('spaces linear ticks with a 1-2-5 step', () => {
    const t = ticks({ kind: 'linear', min: 0, max: 10000 }, 1000);
    expect(t.map((x) => x.value)).toEqual([0, 2000, 4000, 6000, 8000, 10000]);
    expect(t.map((x) => x.label)).toEqual(['0', '2 Bio', '4 Bio', '6 Bio', '8 Bio', '10 Bio']);
  });

  it('labels Mrd. bare and Bio. with unit', () => {
    expect([5, 500, 1000, 2500, 10000].map(tickLabel)).toEqual([
      '5',
      '500',
      '1 Bio',
      '2.5 Bio',
      '10 Bio',
    ]);
  });
});
