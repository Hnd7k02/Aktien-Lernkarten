import { describe, expect, it } from 'vitest';
import { companyById } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import {
  anchorsFor,
  closestAnchor,
  compareText,
  deckValues,
  placeText,
  rankText,
  sizeKind,
  valuationDate,
} from '@/lib/size';

const c = (id: string): Company => companyById(id)!;

describe('anchors and comparisons', () => {
  it('uses the anchors of the card’s own deck', () => {
    expect(anchorsFor(c('chubb')).map((x) => x.id)).toEqual(['ubs', 'nestle']);
    expect(anchorsFor(c('nvidia')).map((x) => x.id)).toEqual(['apple', 'jpm']);
    expect(anchorsFor(c('toyota')).map((x) => x.id)).toEqual(['tsmc', 'hsbc']);
  });

  it('compares with the anchor closest in size, never with itself', () => {
    expect(closestAnchor(c('chubb'), anchorsFor(c('chubb')))?.id).toBe('ubs');
    expect(closestAnchor(c('ubs'), anchorsFor(c('ubs')))?.id).toBe('nestle');
    expect(closestAnchor(c('rolex'), anchorsFor(c('rolex')))).toBeNull();
  });

  it('says how many times bigger or smaller', () => {
    expect(compareText(c('roche'), c('ubs'))).toBe('≈ 2.8× UBS');
    expect(compareText(c('ubs'), c('nestle'))).toBe('≈ 1/1.9 von Nestlé');
    expect(compareText(c('barry'), c('ubs'))).toBe('≈ 1/17 von UBS');
    expect(compareText(c('chubb'), c('ubs'))).toBe('≈ so gross wie UBS');
    expect(compareText(c('apple'), c('jpm'))).toBe('≈ 6× JPMorgan Chase');
    expect(compareText(c('rolex'), c('ubs'))).toBeNull();
  });
});

describe('card texts', () => {
  it('names rank and place', () => {
    expect(rankText(c('chubb'))).toBe('#5 von 50');
    expect(rankText(c('nvidia'))).toBe('#2 von 100');
    expect(rankText(c('openai'))).toBeNull();
    expect(placeText(c('chubb'))).toBe('Zürich, Schweiz');
  });

  it('finds the date of a private valuation', () => {
    expect(
      valuationDate('Finanzierungsrunde November 2026 (erste Tranche; Runde noch offen)'),
    ).toBe('Nov. 2026');
    expect(valuationDate('Series H, Mai 2026')).toBe('Mai 2026');
    expect(
      valuationDate('Bewertung der Investoren Aug. 2026 (letzter Preis 2025: USD 42 Mrd.)'),
    ).toBe('Aug. 2026');
    expect(valuationDate('Series D, September 2026 (EUR 21 Mrd.)')).toBe('Sept. 2026');
    expect(valuationDate('Rückkauf-Angebot März 2026')).toBe('März 2026');
    expect(valuationDate('letzter Aktienrückkauf 2023 (heute eher höher geschätzt)')).toBe('2023');
    expect(valuationDate('ohne Datum')).toBeNull();
  });

  it('knows how a card shows size', () => {
    expect([c('ubs'), c('openai'), c('rolex')].map(sizeKind)).toEqual([
      'listed',
      'valuation',
      'none',
    ]);
    expect(deckValues('ch').length).toBe(50);
  });
});
