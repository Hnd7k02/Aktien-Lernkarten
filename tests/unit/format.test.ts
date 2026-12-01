import { describe, expect, it } from 'vitest';
import {
  BIO,
  fmtBn,
  fmtChfBn,
  fmtDate,
  fmtDateLong,
  fmtFactor,
  fmtMoney,
  fmtMonthYear,
  fmtNumber,
  fmtPct,
  fmtPctValue,
  fmtUsdBn,
  MINUS,
  MRD,
  NBSP,
  parseIsoDate,
} from '@/lib/format';

/** Expected strings use a no-break space between value and unit. */
const n = (s: string): string => s.replace(/ /g, NBSP);

describe('fmtNumber', () => {
  it('uses the Swiss apostrophe and a decimal point', () => {
    expect(fmtNumber(12669.4)).toBe('12’669');
    expect(fmtNumber(1234567.891, { digits: 2 })).toBe('1’234’567.89');
    expect(fmtNumber(999)).toBe('999');
  });
  it('uses the typographic minus and an optional plus sign', () => {
    expect(fmtNumber(-30.82, { digits: 2 })).toBe('−30.82');
    expect(fmtNumber(976, { sign: true })).toBe('+976');
    expect(fmtNumber(-0.0001, { digits: 2 })).toBe('0.00');
    expect(fmtNumber(0, { sign: true })).toBe('0');
  });
  it('handles non-finite values', () => {
    expect(fmtNumber(Infinity)).toBe('∞');
    expect(fmtNumber(-Infinity)).toBe('−∞');
    expect(fmtNumber(NaN)).toBe('–');
  });
  it('can switch grouping off', () => {
    expect(fmtNumber(12669, { group: false })).toBe('12669');
  });
});

describe('percent and money', () => {
  it('puts a no-break space before %', () => {
    expect(fmtPct(0.08, 0)).toBe(n('8 %'));
    expect(fmtPctValue(6.04)).toBe(n('6.0 %'));
    expect(fmtPct(-0.0075, 2)).toBe(n('−0.75 %'));
    expect(fmtPct(0.18, 0, true)).toBe(n('+18 %'));
  });
  it('puts the currency code first', () => {
    expect(fmtMoney(12669, 'CHF')).toBe(n('CHF 12’669'));
    expect(fmtMoney(-1008, 'CHF', 0, true)).toBe(n('CHF −1’008'));
  });
});

describe('fmtBn: amounts in billions', () => {
  it('shows one decimal below 10 Mrd. and whole numbers up to 1’000 Mrd.', () => {
    expect(fmtBn(7.8)).toBe(`7.8${NBSP}${MRD}`);
    expect(fmtBn(8)).toBe(n('8 Mrd.'));
    expect(fmtBn(32)).toBe(n('32 Mrd.'));
    expect(fmtBn(84.2)).toBe(n('84 Mrd.'));
    expect(fmtBn(390.5)).toBe(n('391 Mrd.'));
    expect(fmtBn(999.4)).toBe(n('999 Mrd.'));
  });
  it('switches to Bio. from 1’000 Mrd. with up to two decimals', () => {
    expect(fmtBn(5144)).toBe(`5.14${NBSP}${BIO}`);
    expect(fmtBn(1832)).toBe(n('1.83 Bio.'));
    expect(fmtBn(1500)).toBe(n('1.5 Bio.'));
    expect(fmtBn(2000)).toBe(n('2 Bio.'));
    expect(fmtBn(1_234_567)).toBe(n('1’234.57 Bio.'));
  });
  it('moves values that round up into the next tier', () => {
    expect(fmtBn(9.96)).toBe(n('10 Mrd.'));
    expect(fmtBn(9.94)).toBe(n('9.9 Mrd.'));
    expect(fmtBn(999.6)).toBe(n('1 Bio.'));
  });
  it('handles zero, negatives and non-finite values', () => {
    expect(fmtBn(0)).toBe(n('0 Mrd.'));
    expect(fmtBn(-0.01)).toBe(n('0 Mrd.'));
    expect(fmtBn(-12.4)).toBe(n(`${MINUS}12 Mrd.`));
    expect(fmtBn(NaN)).toBe('–');
  });
  it('adds the currency', () => {
    expect(fmtUsdBn(390.5)).toBe(n('USD 391 Mrd.'));
    expect(fmtUsdBn(5144)).toBe(n('USD 5.14 Bio.'));
    expect(fmtChfBn(390.5, 0.84)).toBe(n('CHF 328 Mrd.'));
    expect(fmtChfBn(7.8, 0.84)).toBe(n('CHF 6.6 Mrd.'));
  });
});

describe('fmtFactor', () => {
  it('shows one decimal from 1, whole numbers from 10', () => {
    expect(fmtFactor(1.94)).toBe('1.9×');
    expect(fmtFactor(2)).toBe('2×');
    expect(fmtFactor(9.96)).toBe('10×');
    expect(fmtFactor(37.2)).toBe('37×');
    expect(fmtFactor(2190)).toBe('2’190×');
    expect(fmtFactor(0.996)).toBe('1×');
  });
  it('shows two significant digits below 1', () => {
    expect(fmtFactor(0.42)).toBe('0.42×');
    expect(fmtFactor(0.05)).toBe('0.05×');
    expect(fmtFactor(0.0015)).toBe('0.0015×');
  });
  it('rejects ratios that make no sense', () => {
    expect(fmtFactor(0)).toBe('–');
    expect(fmtFactor(-1)).toBe('–');
    expect(fmtFactor(Infinity)).toBe('–');
  });
});

describe('dates', () => {
  it('formats ISO dates', () => {
    expect(fmtDate('2026-11-30')).toBe('30.11.2026');
    expect(fmtDate('2015-01-05')).toBe('05.01.2015');
    expect(fmtMonthYear('2026-11-30')).toBe('Nov. 2026');
    expect(fmtMonthYear('2026-03-01')).toBe('März 2026');
    expect(fmtDateLong('2026-11-30')).toBe('30. November 2026');
  });
  it('rejects malformed and impossible dates', () => {
    expect(() => fmtDate('30.11.2026')).toThrow();
    expect(() => parseIsoDate('2026-02-30')).toThrow();
    expect(() => parseIsoDate('2026-13-01')).toThrow();
    expect(() => parseIsoDate('2026-11-30T12:00')).toThrow();
    expect(parseIsoDate('2024-02-29')).toEqual([2024, 2, 29]);
  });
});
