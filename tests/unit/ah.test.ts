import { describe, expect, it } from 'vitest';
import { DECK_ANCHORS } from '@/config';
import { COMPANIES, META } from '@/lib/data';
import { aPremium, ahCapUsdBn, ahValues, usdHkd } from '@/lib/data/ah';
import { formatIssue } from '@/lib/data/issues';
import { checkAhShape } from '@/lib/data/schema';
import type { Company } from '@/lib/data/types';
import { applyAh, round1 } from '@/lib/data/update';
import { validateData } from '@/lib/data/validate';
import { ahFixture } from './helpers/ah';

const entry = (id: string) => ahFixture().companies.find((c) => c.id === id)!;
const fx = ahFixture().fx;

describe('A+H market cap (D-16)', () => {
  it('matches the control values of 30.11.2026', () => {
    expect(Object.fromEntries(ahValues(ahFixture()))).toEqual({
      icbc: 447,
      abc: 391.8,
      ccb: 351.1,
      boc: 324.4,
    });
    expect(ahCapUsdBn(entry('icbc'), fx)).toBeCloseTo(446.961, 3);
  });

  it('uses the CFETS cross rate for HKD', () => {
    expect(usdHkd(fx)).toBeCloseTo(7.8313, 4);
  });

  it('explains the old values: all shares at one class price', () => {
    const icbc = entry('icbc');
    const allAtH = ((icbc.aShares + icbc.hShares) * icbc.hPriceHkd * fx.hkdCny) / fx.usdCny / 1e9;
    expect(round1(allAtH)).toBe(350);
    expect(aPremium(icbc, fx)).toBeCloseTo(0.366, 3);
    expect(aPremium(entry('ccb'), fx)).toBeCloseTo(0.415, 3);
  });

  it('re-ranks the world deck: 6 ICBC, 7 CXMT, 8 Tencent, 9 ABC, 10 CCB, 11 BOC', () => {
    const next = applyAh(COMPANIES, ahFixture());
    const rank = (list: readonly Company[], id: string) => list.find((c) => c.id === id)?.rank;
    expect(['icbc', 'cxmt', 'tencent', 'abc', 'ccb', 'boc'].map((id) => rank(next, id))).toEqual([
      6, 7, 8, 9, 10, 11,
    ]);
    for (const c of COMPANIES.filter((x) => x.deck === 'world' && (x.rank ?? 0) >= 12)) {
      expect(rank(next, c.id), c.id).toBe(c.rank);
    }
    expect(next.filter((c) => c.deck !== 'world')).toEqual(
      COMPANIES.filter((c) => c.deck !== 'world'),
    );
  });
});

describe('checks of the A+H inputs', () => {
  it('accepts the inputs once the values are applied', () => {
    const ah = ahFixture();
    const issues = validateData(applyAh(COMPANIES, ah), META, { anchors: DECK_ANCHORS, ah });
    expect(issues.map(formatIssue)).toEqual([]);
    expect(checkAhShape(ah)).toEqual([]);
  });

  it('finds wrong dates, ids, sources, duplicates and stale values', () => {
    const ah = ahFixture({ asOf: '2026-12-01' });
    ah.fx.sources = ['nope'];
    ah.companies.push({ ...ah.companies[0]! });
    ah.companies.push({ ...ah.companies[0]!, id: 'rolex' }, { ...ah.companies[0]!, id: 'ghost' });
    ah.companies[1]!.sources = ['nope'];
    const companies = applyAh(COMPANIES, ahFixture()).map((c) =>
      c.id === 'ccb' ? { ...c, marketCapUsdBn: 485.7 } : c,
    );
    const p = validateData(companies, META, { ah }).map(formatIssue);
    expect(p).toEqual(
      expect.arrayContaining([
        `Fehler · ah.asOf: Stand 2026-12-01 passt nicht zu meta.asOf ${META.asOf}`,
        'Fehler · ah.fx.sources: unbekannte Quelle «nope»',
        'Fehler · ah.companies: Firma «icbc» doppelt',
        'Fehler · ah.abc.sources: unbekannte Quelle «nope»',
        'Fehler · ah.rolex: Firma ohne Börsenwert (nicht kotiert)',
        'Fehler · ah.ghost: Firma gibt es nicht in companies.json',
        'Fehler · ccb.marketCapUsdBn: 485.7 statt 351.1 aus A+H (D-16); npm run data:ah',
      ]),
    );
  });

  it('checks the shape of data/ah-listings.json', () => {
    const raw = ahFixture() as unknown as Record<string, unknown>;
    raw.asOf = '30.11.2026';
    (raw.fx as Record<string, unknown>).usdCny = 0;
    const companies = raw.companies as Record<string, unknown>[];
    companies[0]!.aShares = 1.5;
    delete companies[1]!.note;
    expect(checkAhShape(raw).map(formatIssue)).toEqual([
      'Fehler · ah.asOf: Datum JJJJ-MM-TT erwartet, ist «30.11.2026»',
      'Fehler · ah.fx.usdCny: positive Zahl erwartet',
      'Fehler · ah.companies[0].aShares: ganze Zahl ab 1 erwartet',
      'Fehler · ah.companies[1].note: Feld fehlt',
    ]);
  });
});
