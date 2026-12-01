/**
 * The real input data (DECISIONS D-08, D-09): shape, consistency, file format and the date in the
 * README. Warnings are printed but do not fail (content questions, not data errors).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DECK_ANCHORS } from '@/config';
import { COMPANIES, META, companiesOf, companyById, sizeUsdBn } from '@/lib/data';
import { errorsOf, formatIssue, warningsOf } from '@/lib/data/issues';
import type { AhListings } from '@/lib/data/ah';
import { checkAhShape, checkShape } from '@/lib/data/schema';
import { DECK_IDS } from '@/lib/data/types';
import { readmeAsOfDates, toJson } from '@/lib/data/update';
import { validateData } from '@/lib/data/validate';
import { fmtDate } from '@/lib/format';

const read = (path: string): string =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

const AH = JSON.parse(read('data/ah-listings.json')) as AhListings;

describe('data files', () => {
  it('have the shape of data/README.md', () => {
    const issues = checkShape(
      JSON.parse(read('data/companies.json')),
      JSON.parse(read('data/meta.json')),
    );
    expect(issues.map(formatIssue)).toEqual([]);
  });

  it('are consistent: ids, ranks, groups, keys, sources, anchors', () => {
    const issues = validateData(COMPANIES, META, { anchors: DECK_ANCHORS, ah: AH });
    for (const w of warningsOf(issues)) console.warn(formatIssue(w));
    expect(errorsOf(issues).map(formatIssue)).toEqual([]);
  });

  it('are stored in the canonical JSON format', () => {
    expect(read('data/companies.json')).toBe(toJson(COMPANIES));
    expect(read('data/meta.json')).toBe(toJson(META));
    expect(read('data/ah-listings.json')).toBe(toJson(AH));
  });

  it('include valid A+H inputs (D-16) that match companies.json', () => {
    expect(checkAhShape(AH).map(formatIssue)).toEqual([]);
    // validateData with { ah } above checks date, ids, sources and every value.
    expect(AH.companies.map((c) => c.id).sort()).toEqual(['abc', 'boc', 'ccb', 'icbc']);
  });

  it('keep the file order deck → group → rank', () => {
    const deckOrder = { ch: 0, us: 1, world: 2 };
    const groupOrder = { ranked: 0, private: 1, aiBonus: 2 };
    const keys = COMPANIES.map((c) => [deckOrder[c.deck], groupOrder[c.group], c.rank ?? 0]);
    const sorted = [...keys].sort((a, b) => a[0]! - b[0]! || a[1]! - b[1]! || a[2]! - b[2]!);
    expect(keys).toEqual(sorted);
  });

  it('match the counts in meta and the brief', () => {
    for (const deck of DECK_IDS) {
      const ranked = companiesOf(deck).filter((c) => c.group === 'ranked');
      expect(ranked.length, deck).toBe(META.decks[deck].ranked);
    }
    expect(COMPANIES.filter((c) => c.ai !== null).length).toBeGreaterThan(0);
  });
});

describe('README', () => {
  it('shows the date of meta.asOf in every asof marker', () => {
    const dates = readmeAsOfDates(read('README.md'));
    expect(dates.length).toBeGreaterThan(0);
    for (const d of dates) expect(d).toBe(fmtDate(META.asOf));
  });
});

describe('data access', () => {
  it('finds companies by id and deck', () => {
    expect(companyById('ubs')?.name).toBe('UBS');
    expect(companyById('nope')).toBeUndefined();
    expect(companiesOf('all')).toHaveLength(COMPANIES.length);
    expect(companiesOf('ch').every((c) => c.deck === 'ch')).toBe(true);
  });

  it('knows the size of listed and private companies', () => {
    const roche = companyById('roche')!;
    expect(sizeUsdBn(roche)).toBe(roche.marketCapUsdBn);
    const openai = companyById('openai')!;
    expect(sizeUsdBn(openai)).toBe(openai.valuation?.usdBn);
    expect(sizeUsdBn(companyById('rolex')!)).toBeNull();
  });
});
