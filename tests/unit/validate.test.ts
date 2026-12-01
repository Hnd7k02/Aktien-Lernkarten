import { describe, expect, it } from 'vitest';
import { DECK_ANCHORS } from '@/config';
import { COMPANIES, META } from '@/lib/data';
import { formatIssue } from '@/lib/data/issues';
import type { Company, Meta } from '@/lib/data/types';
import { validateData, type ValidateOptions } from '@/lib/data/validate';

/** Real data that a test may break. */
function data(): { companies: Company[]; meta: Meta; get: (id: string) => Company } {
  const companies = structuredClone(COMPANIES) as Company[];
  return {
    companies,
    meta: structuredClone(META),
    get: (id) => companies.find((c) => c.id === id)!,
  };
}

function problems(companies: Company[], meta: Meta, options?: ValidateOptions): string[] {
  return validateData(companies, meta, options).map(formatIssue);
}

describe('validateData', () => {
  it('accepts the real data without errors or warnings', () => {
    const d = data();
    expect(problems(d.companies, d.meta, { anchors: DECK_ANCHORS })).toEqual([]);
  });

  it('wants unique slug ids', () => {
    const d = data();
    d.get('roche').id = 'Roche AG';
    d.get('novartis').id = 'nestle';
    const p = problems(d.companies, d.meta);
    expect(p).toContain('Fehler · Roche AG: ID ist kein Slug (a–z, 0–9, Bindestrich)');
    expect(p).toContain('Fehler · nestle: ID doppelt');
  });

  it('knows which fields each group has', () => {
    const d = data();
    Object.assign(d.get('roche'), { rank: null, marketCapUsdBn: null });
    Object.assign(d.get('rolex'), { rank: 3, marketCapUsdBn: 10, sources: [] });
    Object.assign(d.get('openai'), { revenueNote: 'Umsatz' });
    Object.assign(d.get('msc'), { revenueNote: null });
    Object.assign(d.get('stripe'), { sources: [] });
    Object.assign(d.get('ubs'), { valuation: { usdBn: 1, note: 'x' }, revenueNote: 'y' });
    Object.assign(d.get('sandisk'), { marketCapUsdBn: null, ai: null });
    const p = problems(d.companies, d.meta);
    expect(p).toEqual(
      expect.arrayContaining([
        'Fehler · roche.rank: Firma der Rangliste ohne Rang',
        'Fehler · roche.marketCapUsdBn: Firma der Rangliste ohne Börsenwert',
        'Fehler · rolex.rank: nur Firmen der Rangliste haben einen Rang',
        'Fehler · rolex.marketCapUsdBn: private Firma mit Börsenwert',
        'Fehler · rolex.sources: Umsatzhinweis ohne Quelle',
        'Fehler · openai.revenueNote: Bewertung und Umsatzhinweis zugleich; nur eines davon',
        'Fehler · msc.revenueNote: private Firma ohne Bewertung braucht einen Umsatzhinweis',
        'Fehler · stripe.sources: private Bewertung ohne Quelle',
        'Fehler · ubs.valuation: nur private Firmen haben eine Bewertung',
        'Fehler · ubs.revenueNote: nur private Firmen ohne Bewertung haben einen Umsatzhinweis',
        'Fehler · sandisk.marketCapUsdBn: KI-Bonus-Firma ohne Börsenwert',
        'Fehler · sandisk.ai: KI-Bonus-Firma ohne KI-Rolle',
      ]),
    );
  });

  it('wants gapless ranks 1…n, descending by value, as many as meta says', () => {
    const d = data();
    d.get('novartis').rank = 3; // nestle is #3 too, #2 is missing
    d.get('apple').marketCapUsdBn = 1; // #1 USA smaller than #2
    d.meta.decks.world.ranked = 51;
    const p = problems(d.companies, d.meta);
    expect(p).toContain('Fehler · novartis.rank: Rang 2 erwartet, ist 3 (Lücke oder doppelt)');
    expect(
      p.some((x) => x.startsWith('Fehler · nvidia.marketCapUsdBn: #2 ist mehr wert als #1')),
    ).toBe(true);
    expect(p).toContain(
      'Fehler · meta.decks.world.ranked: 51 Firmen in der Rangliste erwartet, im Datensatz sind 50',
    );
  });

  it('allows equal values (ties) in the ranking', () => {
    const d = data();
    const [first, second] = d.companies.filter((c) => c.deck === 'ch' && c.rank! <= 2);
    second!.marketCapUsdBn = first!.marketCapUsdBn;
    expect(problems(d.companies, d.meta)).toEqual([]);
  });

  it('warns when a KI-Bonus company outgrows the ranking', () => {
    const d = data();
    d.get('sandisk').marketCapUsdBn = 500;
    const p = validateData(d.companies, d.meta);
    expect(p).toHaveLength(1);
    expect(p[0]!.level).toBe('warning');
    expect(formatIssue(p[0]!)).toMatch(
      /^Warnung · sandisk\.marketCapUsdBn: KI-Bonus-Firma ist mehr wert als #100 .*in die Rangliste aufnehmen\?$/,
    );
  });

  it('checks sectors, countries, KI stations, sources, facts and aliases', () => {
    const d = data();
    Object.assign(d.get('roche'), { sector: 'pharma', country: 'XX' });
    Object.assign(d.get('novartis'), { country: 'US' });
    Object.assign(d.get('nvidia'), {
      ai: { stations: ['chip', 'warp', 'chip'], role: 'x' },
      sources: ['nvidia-ceo', 'nope', 'nvidia-ceo'],
    });
    Object.assign(d.get('tsmc'), { ai: { stations: [], role: 'x' }, country: 'CH' });
    Object.assign(d.get('nestle'), { facts: ['eins'], aliases: ['Nestlé'] });
    const p = problems(d.companies, d.meta);
    expect(p).toEqual(
      expect.arrayContaining([
        'Fehler · roche.sector: unbekannte Branche «pharma»',
        'Fehler · roche.country: unbekanntes Land «XX»',
        'Fehler · novartis.country: Land US passt nicht zum Deck ch',
        'Fehler · tsmc.country: Land CH passt nicht zum Deck world',
        'Fehler · nvidia.ai.stations: unbekannte KI-Station «warp»',
        'Fehler · nvidia.ai.stations: KI-Station «chip» doppelt',
        'Fehler · tsmc.ai.stations: keine KI-Station',
        'Fehler · nvidia.sources: unbekannte Quelle «nope»',
        'Fehler · nvidia.sources: Quelle «nvidia-ceo» doppelt',
        'Fehler · nestle.facts: 2–3 Fakten erwartet, sind 1',
        'Fehler · nestle.aliases: Name «Nestlé» doppelt',
      ]),
    );
  });

  it('checks the lists in meta.json', () => {
    const d = data();
    d.meta.aiChain.push({ ...d.meta.aiChain[0]! });
    d.meta.aiChain.push({ id: 'space', title: 'Raumfahrt', description: 'x' });
    d.meta.sources.push({ ...d.meta.sources[0]! });
    d.meta.fx.usdChf = 2;
    const p = problems(d.companies, d.meta);
    expect(p).toEqual(
      expect.arrayContaining([
        'Fehler · meta.aiChain: Station «eda» doppelt',
        'Fehler · meta.sources: Quelle «cmc-ch» doppelt',
        'Warnung · meta.aiChain.space: keine Firma an dieser Station',
        'Warnung · meta.fx.usdChf: ungewöhnlicher Kurs 2',
      ]),
    );
  });

  it('wants Swiss spelling (ss, not ß)', () => {
    const d = data();
    d.get('roche').summary = 'Grösster Pharmakonzern, gemäß Umsatz.';
    d.meta.asOfNote = 'Straße';
    const p = problems(d.companies, d.meta);
    expect(p).toContain('Fehler · roche: ß statt ss (Schweizer Schreibweise)');
    expect(p).toContain('Fehler · meta: ß statt ss (Schweizer Schreibweise)');
  });

  it('rejects raw typography in text fields, not in URLs (D-15)', () => {
    const d = data();
    d.get('roche').facts = ['Rund 20% Marge.', ...d.get('roche').facts.slice(1)];
    d.get('ubs').summary = "Über 100'000 Kunden.";
    d.meta.sources[0]!.title = 'Up 5%';
    d.meta.sources[1]!.url = 'https://example.com/a5%20b';
    const p = problems(d.companies, d.meta);
    expect(p).toEqual([
      'Fehler · roche.facts[0]: Typografie «0%»; npm run data:normalize',
      "Fehler · ubs.summary: Typografie «0'0»; npm run data:normalize",
      'Fehler · meta.sources[0].title: Typografie «5%»; npm run data:normalize',
    ]);
  });

  it('checks the size anchors', () => {
    const d = data();
    const anchors = { ch: ['ubs', 'nope'], us: ['nestle'], world: ['bytedance'] };
    const p = problems(d.companies, d.meta, { anchors });
    expect(p).toEqual([
      'Fehler · anchors.ch: Anker «nope» gibt es nicht',
      'Fehler · anchors.us: Anker «nestle» gehört zum Deck ch',
      'Fehler · anchors.world: Anker «bytedance» hat keinen Börsenwert',
    ]);
  });
});
