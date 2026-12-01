import { describe, expect, it } from 'vitest';
import { DATA_UPDATE, DECK_ANCHORS } from '@/config';
import { COMPANIES, META } from '@/lib/data';
import { errorsOf } from '@/lib/data/issues';
import type { Company } from '@/lib/data/types';
import {
  findCandidates,
  matchCompanies,
  mergeRows,
  normName,
  parseMoney,
  planUpdate,
  readMarketRows,
  readmeAsOfDates,
  renderReport,
  rerank,
  round1,
  setReadmeAsOf,
  tickerSymbols,
  toJson,
  type MarketRow,
  type ReportInfo,
  type UpdateConfig,
} from '@/lib/data/update';
import { fmtPct, fmtUsdBn, NBSP } from '@/lib/format';
import { ahFixture } from './helpers/ah';
import { syntheticCsv } from './helpers/market';

const config: UpdateConfig = DATA_UPDATE;
const byId = (list: readonly Company[], id: string): Company => list.find((c) => c.id === id)!;
const rowsOf = (csv: string): MarketRow[] => readMarketRows(csv, 'test.csv', config).rows;
const LISTED = COMPANIES.filter((c) => c.marketCapUsdBn !== null).length;

function row(
  name: string,
  symbol: string,
  capUsdBn: number,
  deck: MarketRow['deck'] = 'ch',
): MarketRow {
  return { name, symbol, capUsdBn, deck, file: 'test.csv', line: 2 };
}

const info: ReportInfo = {
  files: [{ name: 'test.csv', rows: 10 }],
  problems: [],
  dryRun: true,
  verbose: false,
  written: [],
  previousAsOf: '2026-11-30',
};

describe('parseMoney', () => {
  it('reads plain USD amounts and the T/B/M/K notation', () => {
    expect(parseMoney('3906530000000')).toBe(3906530000000);
    expect(parseMoney('3,906,530,000,000')).toBe(3906530000000);
    expect(parseMoney('$3.906 T')).toBeCloseTo(3.906e12, 0);
    expect(parseMoney('US$ 395.2B')).toBeCloseTo(395.2e9, 0);
    expect(parseMoney('USD 950 m')).toBe(950e6);
    expect(parseMoney('12k')).toBe(12000);
    expect(parseMoney('1.2e12')).toBe(1.2e12);
    expect(parseMoney("1'234'000")).toBe(1234000);
  });
  it('rejects empty, unreadable and non-positive values', () => {
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('n/a')).toBeNull();
    expect(parseMoney('-5')).toBeNull();
    expect(parseMoney('0')).toBeNull();
    expect(parseMoney('3.9 X')).toBeNull();
  });
});

describe('readMarketRows', () => {
  it('finds the columns by header name and maps countries to decks', () => {
    const csv =
      'Rank,NAME,symbol,MarketCap,price (USD),Country\n' +
      '1,Roche Holding,ROG.SW,390500000000,300,Switzerland\n' +
      '2,Apple,AAPL,$5.144 T,340,United States\n' +
      '3,Toyota,7203.T,250000000000,20,Japan\n' +
      '4,Nobody,,,,\n' +
      '5,Broken,BRK,n/a,1,Japan\n' +
      ',,,,,\n' +
      '6,Somewhere,SW,1000000000,1,\n';
    const { rows, problems } = readMarketRows(csv, 'x.csv', config);
    expect(rows.map((r) => [r.symbol, round1(r.capUsdBn), r.deck, r.line])).toEqual([
      ['ROG.SW', 390.5, 'ch', 2],
      ['AAPL', 5144, 'us', 3],
      ['7203.T', 250, 'world', 4],
      ['SW', 1, null, 8],
    ]);
    expect(problems).toEqual([
      'x.csv:5: Börsenwert «» nicht lesbar (Nobody)',
      'x.csv:6: Börsenwert «n/a» nicht lesbar (Broken)',
    ]);
  });

  it('works without a country column and reports missing columns', () => {
    expect(readMarketRows('Name,Symbol,marketcap\nA,A,5e9\n', 'x.csv', config).rows[0]?.deck).toBe(
      null,
    );
    expect(readMarketRows('Name,Price\nA,5\n', 'y.csv', config).problems).toEqual([
      'y.csv: Spalte Symbol, marketcap fehlt (Kopfzeile: Name, Price)',
    ]);
    expect(readMarketRows('', 'z.csv', config).problems).toEqual(['z.csv: Datei ist leer']);
  });
});

describe('mergeRows', () => {
  it('keeps the first row per symbol, or per name without symbol', () => {
    const a = [row('Roche', 'ROG.SW', 1), row('Lindt', '', 2)];
    const b = [
      row('Roche Holding', 'rog.sw', 3),
      row('Lindt & Sprüngli', '', 4),
      row('Lindt', '', 5),
    ];
    expect(mergeRows([a, b]).map((r) => r.capUsdBn)).toEqual([1, 2, 4]);
  });
});

describe('tickerSymbols', () => {
  const s = (ticker: string): string[] => tickerSymbols(ticker, config.exchangeSuffix);
  it('derives Yahoo-style symbols from our ticker field', () => {
    expect(s('ROG · SIX')).toEqual(['ROG.SW']);
    expect(s('CB · NYSE')).toEqual(['CB']);
    expect(s('BRK.B · NYSE')).toEqual(['BRK.B', 'BRK-B']);
    expect(s('ALC · SIX/NYSE')).toEqual(['ALC.SW', 'ALC']);
    expect(s('2330 · Taiwan / TSM · NYSE')).toEqual(['2330.TW', 'TSM']);
    expect(s('0700 · HKEX')).toEqual(['0700.HK', '700.HK']);
    expect(s('1398 · HKEX / 601398 · Shanghai')).toEqual(['1398.HK', '601398.SS']);
    expect(s('NOVO B · Kopenhagen')).toEqual(['NOVO-B.CO', 'NOVOB.CO']);
    expect(s('ABI · Brüssel / BUD · NYSE')).toEqual(['ABI.BR', 'BUD']);
  });
  it('skips unknown exchanges and unlisted companies', () => {
    expect(s('IHC · Abu Dhabi')).toEqual([]);
    expect(s('nicht kotiert')).toEqual([]);
    expect(s('nicht kotiert (Alphabet-Mehrheit)')).toEqual([]);
  });
});

describe('normName', () => {
  it('drops accents, brackets, punctuation and legal forms', () => {
    expect(normName('Nestlé S.A.')).toBe('nestle');
    expect(normName('Nestlé SA')).toBe('nestle');
    expect(normName('Amazon.com, Inc.')).toBe('amazoncom');
    expect(normName('Roche Holding AG')).toBe('roche');
    expect(normName('Alphabet (Google)')).toBe('alphabet');
    expect(normName("L'Oréal")).toBe('l oreal');
    expect(normName('Johnson & Johnson')).toBe('johnson johnson');
    expect(normName('The Home Depot, Inc.')).toBe('home depot');
    expect(normName('UBS Group')).toBe('ubs');
  });
});

describe('matchCompanies', () => {
  const ch = COMPANIES.filter((c) => c.deck === 'ch');

  it('matches by fixed symbol, by ticker, then by name or alias', () => {
    const rows = [
      row('Roche Holding', 'ROG.SW', 400),
      row('Novartis AG', 'NVS', 300),
      row('Nestlé S.A.', 'NSRGY', 270),
      row('A B B', 'ABBNY', 150),
    ];
    const cfg: UpdateConfig = { ...config, symbols: { abb: 'abbny' } };
    const result = matchCompanies(ch, rows, cfg);
    expect(result.matches.map((m) => [m.company.id, m.row.symbol, m.via])).toEqual([
      ['roche', 'ROG.SW', 'ticker'],
      ['novartis', 'NVS', 'name'],
      ['nestle', 'NSRGY', 'name'],
      ['abb', 'ABBNY', 'config'],
    ]);
    expect(result.missing.map((c) => c.id)).toContain('ubs');
    // private companies have no market cap to update
    expect(result.missing.map((c) => c.id)).not.toContain('rolex');
  });

  it('reports missing fixed symbols, ambiguous names and conflicting rows', () => {
    const rows = [
      row('Lindt', 'X1', 30),
      row('Lindt & Sprüngli', 'X2', 31),
      row('Roche', 'ROG.SW', 400),
    ];
    const companies = [
      { ...byId(COMPANIES, 'lindt'), aliases: ['Lindt'] },
      byId(COMPANIES, 'roche'),
      { ...byId(COMPANIES, 'novartis'), ticker: 'ROG · SIX' },
      byId(COMPANIES, 'ubs'),
    ];
    const cfg: UpdateConfig = { ...config, symbols: { ubs: 'UBS' } };
    const result = matchCompanies(companies, rows, cfg);
    expect(result.ambiguous.map((a) => [a.company.id, a.rows.length])).toEqual([['lindt', 2]]);
    expect(result.conflicts.map((c) => c.companies.map((x) => x.id))).toEqual([
      ['roche', 'novartis'],
    ]);
    expect(result.missing.map((c) => c.id)).toEqual(['ubs']);
  });
});

describe('rerank', () => {
  it('ranks by value, keeps the old order on ties and the file order', () => {
    const list = COMPANIES.map((c) => {
      if (c.id === 'ubs') return { ...c, marketCapUsdBn: 999 };
      return c;
    });
    const ranked = rerank(list);
    expect(byId(ranked, 'ubs').rank).toBe(1);
    expect(byId(ranked, 'roche').rank).toBe(2);
    expect(ranked.slice(0, 3).map((c) => c.id)).toEqual(['ubs', 'roche', 'novartis']);
    expect(ranked.map((c) => c.id).sort()).toEqual(COMPANIES.map((c) => c.id).sort());
    // private and KI-Bonus companies keep their place after the ranking of their deck
    const ch = ranked.filter((c) => c.deck === 'ch');
    expect(ch.slice(-4).map((c) => c.id)).toEqual(['rolex', 'msc', 'vitol', 'trafigura']);
  });

  it('keeps the previous order of equal values', () => {
    const tie = COMPANIES.filter(
      (c) => c.deck === 'ch' && c.group === 'ranked' && c.marketCapUsdBn === 8.1,
    );
    expect(tie.length).toBeGreaterThan(1);
    const ranked = rerank(COMPANIES);
    expect(tie.map((c) => byId(ranked, c.id).rank)).toEqual(tie.map((c) => c.rank));
  });
});

describe('findCandidates', () => {
  it('reports unknown companies bigger than the smallest of the ranking', () => {
    const rows = [
      row('Neue Fabrik', 'NEU.SW', 9, 'ch'),
      row('Kleine Fabrik', 'KLE.SW', 5, 'ch'),
      row('TE Connectivity', 'TEL', 60, 'ch'),
      row('Other TE', 'tel', 60, 'ch'),
      row('Lindt & Spruengli', 'LISN.SW', 30, 'ch'),
      row('Rolex', 'RLX', 50, 'ch'),
      row('Unknown Land', 'UNK', 900, null),
      row('Big Japan', 'BIG.T', 200, 'world'),
    ];
    const match = matchCompanies(COMPANIES, rows, config);
    const result = findCandidates(COMPANIES, rows, match, config);
    expect(result.map((c) => [c.row.name, c.deck, c.above.rank])).toEqual([
      ['Big Japan', 'world', 50],
      ['Neue Fabrik', 'ch', 50],
    ]);
  });
});

describe('planUpdate', () => {
  const asOf = '2027-03-01';

  it('updates every listed company, the ranks and asOf', () => {
    const csv = syntheticCsv(COMPANIES, { factor: 1.1, factors: { ubs: 2.5, roche: 0.5 } });
    const plan = planUpdate(COMPANIES, META, rowsOf(csv), { asOf }, config, {
      anchors: DECK_ANCHORS,
    });
    expect(plan.blocking).toEqual([]);
    expect(plan.changes).toHaveLength(LISTED);
    expect(plan.match.missing).toEqual([]);
    expect(byId(plan.companies, 'ubs').marketCapUsdBn).toBe(round1(138.2 * 2.5));
    expect(byId(plan.companies, 'ubs').rank).toBe(1);
    expect(byId(plan.companies, 'roche').marketCapUsdBn).toBe(round1(390.5 * 0.5));
    expect(plan.rankChanges.some((r) => r.company.id === 'ubs' && r.from === 6 && r.to === 1)).toBe(
      true,
    );
    expect(plan.meta.asOf).toBe(asOf);
    expect(plan.meta.asOfNote).toContain('01.03.2027');
    expect(plan.meta.fx).toEqual(META.fx);
    expect(errorsOf(plan.issues)).toEqual([]);
    // private companies keep their valuation
    expect(byId(plan.companies, 'openai')).toEqual(byId(COMPANIES, 'openai'));
  });

  it('can set a new franc rate', () => {
    const plan = planUpdate(
      COMPANIES,
      META,
      rowsOf(syntheticCsv(COMPANIES)),
      { asOf, usdChf: 0.81 },
      config,
    );
    expect(plan.meta.fx).toEqual({
      usdChf: 0.81,
      note: 'USD/CHF am 01.03.2027 (Franken bei rund 0.81)',
    });
    expect(plan.rankChanges).toEqual([]);
  });

  it('blocks on missing companies, jumps, earlier dates and data errors', () => {
    const csv = syntheticCsv(COMPANIES, { skip: ['lindt'], factors: { apple: 0.2 } });
    const plan = planUpdate(COMPANIES, META, rowsOf(csv), { asOf: '2026-01-01' }, config);
    expect(plan.blocking).toEqual([
      '1 kotierte Firmen nicht in der CSV gefunden',
      '1 Werte ändern sich um mehr als Faktor 3 (prüfen, dann --accept-jumps)',
      'Stand 2026-01-01 liegt vor dem bisherigen Stand 2026-11-30',
    ]);
    expect(byId(plan.companies, 'apple').marketCapUsdBn).toBe(5144);

    const accepted = planUpdate(COMPANIES, META, rowsOf(csv), { asOf, acceptJumps: true }, config);
    expect(byId(accepted.companies, 'apple').marketCapUsdBn).toBe(round1(5144 * 0.2));
    expect(accepted.blocking).toEqual(['1 kotierte Firmen nicht in der CSV gefunden']);

    const badDate = planUpdate(
      COMPANIES,
      META,
      rowsOf(syntheticCsv(COMPANIES)),
      { asOf: '2027-02-30' },
      config,
    );
    expect(badDate.blocking).toEqual(['1 Datenfehler nach dem Update']);
  });

  it('lists candidates but never adds them', () => {
    const csv = syntheticCsv(COMPANIES, {
      extra: [
        { name: 'Neue Fabrik AG', symbol: 'NEU.SW', capUsdBn: 12, country: 'Switzerland' },
        { name: 'TE Connectivity', symbol: 'TEL', capUsdBn: 60, country: 'Switzerland' },
      ],
    });
    const plan = planUpdate(COMPANIES, META, rowsOf(csv), { asOf }, config);
    expect(plan.candidates.map((c) => c.row.name)).toEqual(['Neue Fabrik AG']);
    expect(plan.companies).toHaveLength(COMPANIES.length);
    expect(plan.blocking).toEqual([]);
  });
});

describe('renderReport', () => {
  it('summarises a clean update', () => {
    const csv = syntheticCsv(COMPANIES, { factors: { ubs: 2 } });
    const plan = planUpdate(COMPANIES, META, rowsOf(csv), { asOf: '2027-03-01' }, config);
    const text = renderReport(plan, info);
    expect(text).toContain('Stand: 30.11.2026 → 01.03.2027');
    expect(text).toContain(`Zuordnung: ${LISTED} von ${LISTED} kotierten Firmen`);
    expect(text).toContain('Grösste Veränderungen (1 Werte geändert):');
    expect(text).toContain(
      `UBS (Schweiz): ${fmtUsdBn(138.2)} → ${fmtUsdBn(276.4)} (${fmtPct(1, 0, true)})`,
    );
    expect(text).toContain('Neue Ränge:');
    expect(text).toContain('Nichts geschrieben (--dry-run).');
    expect(renderReport(plan, { ...info, dryRun: false, written: ['data/meta.json'] })).toContain(
      'Geschrieben: data/meta.json',
    );
    expect(renderReport(plan, { ...info, dryRun: false })).toContain('Nichts geschrieben.');
    const verbose = renderReport(plan, { ...info, verbose: true });
    expect(verbose).toContain('Alle Zuordnungen:');
    expect(verbose).toContain('roche ← Ticker «Roche» (ROG.SW, test.csv:2)');
  });

  it('explains what blocks', () => {
    const csv = syntheticCsv(COMPANIES, {
      skip: ['lindt'],
      factor: 1e-3,
      extra: [{ name: 'Neue Fabrik AG', symbol: 'NEU.SW', capUsdBn: 500, country: 'Switzerland' }],
    });
    const rows = [...rowsOf(csv), row('Lindt', 'L1', 30), row('Lindt & Sprüngli', 'L2', 31)];
    const plan = planUpdate(
      COMPANIES.map((c) => (c.id === 'lindt' ? { ...c, aliases: ['Lindt'] } : c)),
      { ...META, asOf: '2026-11-30' },
      rows,
      { asOf: '2027-02-30' },
      { ...config, symbols: { ubs: 'NOPE' } },
    );
    const text = renderReport(plan, {
      ...info,
      problems: ['x.csv:9: Börsenwert «n/a» nicht lesbar (X)'],
    });
    expect(text).toContain('Nicht lesbare Zeilen (1):');
    expect(text).toContain(
      'Nicht gefunden (1); Symbol in src/config.ts → DATA_UPDATE.symbols eintragen:',
    );
    expect(text).toContain('Mehrdeutig (1):');
    expect(text).toContain('Sprünge (');
    expect(text).toContain('Fast alle Werte springen: Ist die Spalte marketcap in USD');
    expect(text).toContain('Fehler (');
    expect(text).toContain('Kandidaten (1)');
    expect(text).toContain('Nichts geschrieben, weil:');
  });

  it('shows conflicts and warnings', () => {
    const companies = COMPANIES.map((c) =>
      c.id === 'novartis' ? { ...c, ticker: 'ROG · SIX' } : c,
    );
    const csv = syntheticCsv(COMPANIES, { factors: { sandisk: 3 } });
    const plan = planUpdate(companies, META, rowsOf(csv), { asOf: '2027-03-01' }, config);
    const text = renderReport(plan, info);
    expect(text).toContain('Doppelt zugeordnet (1):');
    expect(text).toContain('Warnungen (1):');
    expect(text).toContain('Warnung · sandisk.marketCapUsdBn');
  });

  it('shortens long lists', () => {
    const factors = Object.fromEntries(COMPANIES.map((c, i) => [c.id, i % 2 ? 0.6 : 1.6]));
    const plan = planUpdate(
      COMPANIES,
      META,
      rowsOf(syntheticCsv(COMPANIES, { factors })),
      { asOf: '2027-03-01' },
      config,
    );
    expect(plan.rankChanges.length).toBeGreaterThan(15);
    expect(renderReport(plan, info)).toMatch(/\n {2}… und \d+ weitere\n/);
  });
});

describe('files', () => {
  it('writes canonical JSON', () => {
    expect(toJson({ a: [1, 2], b: null })).toBe(
      '{\n  "a": [\n    1,\n    2\n  ],\n  "b": null\n}\n',
    );
  });

  it('replaces the date in every README marker', () => {
    const readme = 'Stand <!-- asof -->30.11.2026<!-- /asof --> und <!-- asof -->x<!-- /asof -->.';
    const next = setReadmeAsOf(readme, '2027-03-01');
    expect(readmeAsOfDates(next)).toEqual(['01.03.2027', '01.03.2027']);
    expect(() => setReadmeAsOf('kein Marker', '2027-03-01')).toThrow(/Marker/);
  });
});

describe('typography on import (D-15)', () => {
  it('writes every text with ’ between digits and a no-break space before %', () => {
    const companies = COMPANIES.map((c) =>
      c.id === 'roche' ? { ...c, facts: ['Rund 20% Marge.', "Über 100'000 Leute."] } : c,
    );
    const meta = { ...META, fx: { ...META.fx, note: 'Kurs plus 2%' } };
    const plan = planUpdate(
      companies,
      meta,
      rowsOf(syntheticCsv(COMPANIES)),
      { asOf: '2027-03-01' },
      config,
    );
    expect(byId(plan.companies, 'roche').facts).toEqual([
      `Rund 20${NBSP}% Marge.`,
      'Über 100’000 Leute.',
    ]);
    expect(plan.meta.fx.note).toBe(`Kurs plus 2${NBSP}%`);
    expect(plan.typography.map((t) => t.path)).toEqual(
      expect.arrayContaining(['roche.facts[0]', 'roche.facts[1]', 'meta.fx.note']),
    );
    expect(renderReport(plan, info)).toContain(
      `Typografie: ${plan.typography.length} Texte angeglichen`,
    );
    expect(plan.blocking).toEqual([]);
  });

  it('normalises company names read from the CSV', () => {
    const csv = 'Name,Symbol,marketcap\n"Firma 100\'000",F1,5000000000\n';
    expect(rowsOf(csv)[0]?.name).toBe('Firma 100’000');
  });
});

describe('A+H companies in data:update (D-16)', () => {
  const ahIds = ['icbc', 'abc', 'ccb', 'boc'];

  it('values them from data/ah-listings.json, never from the CSV, if the date matches', () => {
    // The CSV doubles the banks: those rows must be ignored.
    const factors = Object.fromEntries(ahIds.map((id) => [id, 2]));
    const csv = syntheticCsv(COMPANIES, { factors });
    const ah = ahFixture({ asOf: '2027-03-01' });
    const plan = planUpdate(COMPANIES, META, rowsOf(csv), { asOf: '2027-03-01' }, config, {}, ah);
    expect(plan.blocking).toEqual([]);
    expect(ahIds.map((id) => byId(plan.companies, id).marketCapUsdBn)).toEqual([
      447, 391.8, 351.1, 324.4,
    ]);
    expect(plan.changes.map((c) => c.company.id)).not.toContain('icbc');
    expect(plan.ah?.applied).toBe(true);
    expect(plan.candidates).toEqual([]);
    const report = renderReport(plan, info);
    expect(report).toContain(`Zuordnung: ${LISTED - 4} von ${LISTED - 4} kotierten Firmen`);
    expect(report).toContain(
      'A+H (D-16): ICBC, Agricultural Bank of China, China Construction Bank, Bank of China aus data/ah-listings.json gerechnet',
    );
  });

  it('blocks the update if the A+H prices have another date', () => {
    const plan = planUpdate(
      COMPANIES,
      META,
      rowsOf(syntheticCsv(COMPANIES)),
      { asOf: '2027-03-01' },
      config,
      {},
      ahFixture(),
    );
    expect(plan.blocking).toEqual([
      '4 A+H-Firmen (D-16): Kurse vom 2027-03-01 fehlen in data/ah-listings.json (dort Stand 2026-11-30)',
    ]);
    expect(plan.ah?.applied).toBe(false);
    expect(renderReport(plan, info)).toContain(
      'gesperrt; data/ah-listings.json hat Stand 30.11.2026',
    );
  });
});
