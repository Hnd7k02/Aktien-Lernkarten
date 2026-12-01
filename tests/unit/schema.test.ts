import { describe, expect, it } from 'vitest';
import { COMPANIES, META } from '@/lib/data';
import { formatIssue } from '@/lib/data/issues';
import { checkShape } from '@/lib/data/schema';

type Json = Record<string, unknown>;

/** Real data as plain JSON that a test may break. */
function data(): { companies: Json[]; meta: Json } {
  return {
    companies: structuredClone(COMPANIES) as unknown as Json[],
    meta: structuredClone(META) as unknown as Json,
  };
}

function problems(companies: unknown, meta: unknown): string[] {
  return checkShape(companies, meta).map(formatIssue);
}

describe('checkShape', () => {
  it('accepts the real data', () => {
    const d = data();
    expect(problems(d.companies, d.meta)).toEqual([]);
  });

  it('wants a list of objects', () => {
    const d = data();
    expect(problems({}, d.meta)).toContain('Fehler · companies: Liste erwartet');
    expect(problems([42], d.meta)).toContain('Fehler · companies[0]: Objekt erwartet');
  });

  it('finds missing and unknown fields', () => {
    const d = data();
    const roche = d.companies[0]!;
    delete roche.ticker;
    roche.tickr = 'ROG';
    delete d.companies[1]!.id;
    const p = problems(d.companies, d.meta);
    expect(p).toContain('Fehler · roche.ticker: Feld fehlt');
    expect(p).toContain('Fehler · roche.tickr: unbekanntes Feld');
    expect(p).toContain('Fehler · companies[1].id: Feld fehlt');
  });

  it('checks the type of every company field', () => {
    const d = data();
    const [a, b, c, e] = d.companies;
    Object.assign(a!, { name: 5, deck: 'eu', rank: 1.5, aliases: 'Roche', marketCapUsdBn: -1 });
    Object.assign(b!, { name: '', hq: ' Basel', facts: [1], valuation: { usdBn: 0, note: 'x' } });
    Object.assign(c!, { ai: { stations: 'chip', role: 'x' }, mnemonic: 3, group: 'top' });
    Object.assign(e!, { rank: '4', sources: null });
    const p = problems(d.companies, d.meta);
    expect(p).toEqual(
      expect.arrayContaining([
        'Fehler · roche.name: Text erwartet',
        'Fehler · roche.deck: einer von ch, us, world erwartet',
        'Fehler · roche.rank: ganze Zahl ab 1 erwartet',
        'Fehler · roche.aliases: Liste erwartet',
        'Fehler · roche.marketCapUsdBn: positive Zahl erwartet',
        'Fehler · novartis.name: leerer Text',
        'Fehler · novartis.hq: Leerzeichen am Anfang oder Ende',
        'Fehler · novartis.facts[0]: Text erwartet',
        'Fehler · novartis.valuation.usdBn: positive Zahl erwartet',
        'Fehler · nestle.ai.stations: Liste erwartet',
        'Fehler · nestle.mnemonic: Text erwartet',
        'Fehler · nestle.group: einer von ranked, private, aiBonus erwartet',
        'Fehler · abb.rank: ganze Zahl ab 1 erwartet',
        'Fehler · abb.sources: Liste erwartet',
      ]),
    );
  });

  it('checks meta.json', () => {
    const d = data();
    const meta = d.meta;
    meta.asOf = '30.11.2026';
    (meta.fx as Json).usdChf = '0.84';
    delete (meta.decks as Json).us;
    meta.sectors = ['tech'];
    (meta.sources as Json[])[0]!.url = 'http://example.com';
    (meta.aiChain as Json[])[0]!.extra = true;
    const p = problems(d.companies, meta);
    expect(p).toEqual(
      expect.arrayContaining([
        'Fehler · meta.asOf: Datum JJJJ-MM-TT erwartet, ist «30.11.2026»',
        'Fehler · meta.fx.usdChf: positive Zahl erwartet',
        'Fehler · meta.decks.us: Feld fehlt',
        'Fehler · meta.sectors: Objekt erwartet',
        'Fehler · meta.sources[0].url: https-Adresse erwartet',
        'Fehler · meta.aiChain[0].extra: unbekanntes Feld',
      ]),
    );
    expect(problems(d.companies, { ...meta, asOf: 20261130 })).toContain(
      'Fehler · meta.asOf: Datum JJJJ-MM-TT erwartet',
    );
    expect(problems(d.companies, null)).toContain('Fehler · meta: Objekt erwartet');
  });
});
