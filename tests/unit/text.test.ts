import { describe, expect, it } from 'vitest';
import {
  forEachText,
  normalizeText,
  normalizeTexts,
  rawTypography,
  textChanges,
} from '@/lib/data/text';
import { NBSP } from '@/lib/format';

describe('normalizeText', () => {
  it('puts ’ between digits and a no-break space before % after a digit', () => {
    expect(normalizeText("Rund 100'000 Mitarbeitende")).toBe('Rund 100’000 Mitarbeitende');
    expect(normalizeText("1'234'567")).toBe('1’234’567');
    expect(normalizeText('über 20%')).toBe(`über 20${NBSP}%`);
    expect(normalizeText('(+34%)')).toBe(`(+34${NBSP}%)`);
    expect(normalizeText('20 % und 3\u202f%')).toBe(`20${NBSP}% und 3${NBSP}%`);
  });

  it('changes nothing else: no new separators, years, model names, letters', () => {
    for (const t of [
      "L'Oréal",
      'über 1000 Schiffe',
      '2024/25',
      'GPT-4o',
      '100 Prozent',
      `20${NBSP}%`,
      'Rabatt %',
      "Rock'n'Roll",
      "'25",
    ]) {
      expect(normalizeText(t)).toBe(t);
    }
  });

  it('is idempotent', () => {
    const once = normalizeText("50% von 100'000");
    expect(normalizeText(once)).toBe(once);
  });
});

describe('rawTypography', () => {
  it('finds what the check rejects', () => {
    expect(rawTypography('rund 20%')).toBe('0%');
    expect(rawTypography("100'000")).toBe("0'0");
    expect(rawTypography(`rund 20${NBSP}%`)).toBeNull();
    expect(rawTypography('100’000')).toBeNull();
  });
});

describe('normalizeTexts and forEachText', () => {
  const company = {
    id: "x1'2",
    ticker: "AB'1 · SIX",
    rank: 1,
    summary: 'Hält 50%.',
    facts: ["Über 1'000 Läden."],
    sources: ['src-1'],
    ai: { stations: ['chip'], role: 'Rund 10% Anteil.' },
    valuation: null,
  };

  it('changes text fields only and keeps the key order', () => {
    const out = normalizeTexts(company);
    expect(out).toEqual({
      ...company,
      summary: `Hält 50${NBSP}%.`,
      facts: ['Über 1’000 Läden.'],
      ai: { stations: ['chip'], role: `Rund 10${NBSP}% Anteil.` },
    });
    expect(Object.keys(out)).toEqual(Object.keys(company));
    expect(company.summary).toBe('Hält 50%.');
  });

  it('treats source titles as text but leaves ids, URLs and dates alone', () => {
    const meta = {
      asOf: '2026-11-30',
      sources: [{ id: "a'1", title: 'Up 5%', url: 'https://example.com/a5%20b' }],
    };
    expect(normalizeTexts(meta)).toEqual({
      asOf: '2026-11-30',
      sources: [{ id: "a'1", title: `Up 5${NBSP}%`, url: 'https://example.com/a5%20b' }],
    });
  });

  it('lists every text field with its path', () => {
    const paths: string[] = [];
    forEachText(company, 'x', (_, p) => paths.push(p));
    expect(paths).toEqual(['x.summary', 'x.facts[0]', 'x.ai.role']);
  });

  it('reports the changes with paths named by company id', () => {
    const changes = textChanges([company, { summary: '9%' }], { asOfNote: "Stand 1'000" });
    expect(changes.map((c) => c.path)).toEqual([
      "x1'2.summary",
      "x1'2.facts[0]",
      "x1'2.ai.role",
      'companies[1].summary',
      'meta.asOfNote',
    ]);
    expect(changes[0]).toEqual({
      path: "x1'2.summary",
      before: 'Hält 50%.',
      after: `Hält 50${NBSP}%.`,
    });
  });
});
