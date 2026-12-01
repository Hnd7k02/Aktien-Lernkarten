/**
 * Pure core of `npm run data:update` (DECISIONS D-10): read CSV exports of companiesmarketcap.com,
 * match rows to companies, update market caps, ranks and asOf, and report what does not fit.
 * No file access and no network here; scripts/data-update.ts does the I/O.
 */
import { fmtDate, fmtFactor, fmtNumber, fmtPct, fmtUsdBn, parseIsoDate } from '../format';
import { ahValues, type AhListings } from './ah';
import { parseCsv } from './csv';
import { errorsOf, formatIssue, warningsOf, type Issue } from './issues';
import { checkShape } from './schema';
import { normalizeText, normalizeTexts, textChanges, type TextChange } from './text';
import { DECK_IDS, type Company, type DeckId, type GroupId, type Meta } from './types';
import { validateData, type ValidateOptions } from './validate';

export interface ExcludedCompany {
  name: string;
  symbol?: string;
  reason: string;
}

export interface UpdateConfig {
  /** Accepted header names per column, lower case. */
  columns: {
    name: readonly string[];
    symbol: readonly string[];
    marketCap: readonly string[];
    country: readonly string[];
  };
  /** Fixed CSV symbol per company id, for companies that ticker and name do not find. */
  symbols: Readonly<Record<string, string>>;
  /** Exchange as written in our ticker field → suffix of the symbol in the CSV ('' = none). */
  exchangeSuffix: Readonly<Record<string, string>>;
  /** Country as written in the CSV, lower case → deck; every other country is «world». */
  countryDeck: Readonly<Record<string, DeckId>>;
  /** Companies deliberately left out of the data set; never reported as candidates. */
  excluded: readonly ExcludedCompany[];
  /** A market cap that changes by more than this factor blocks the update (wrong match?). */
  maxJumpFactor: number;
  /** meta.asOfNote after an update. */
  asOfNote: (asOfIso: string) => string;
  /** meta.fx.note after --usd-chf. */
  fxNote: (usdChf: number, asOfIso: string) => string;
}

/** One company row of a CSV export. */
export interface MarketRow {
  name: string;
  symbol: string;
  capUsdBn: number;
  /** Deck by the CSV country; null if the file has no country column. */
  deck: DeckId | null;
  file: string;
  line: number;
}

const SCALE: Record<string, number> = { T: 1e12, B: 1e9, M: 1e6, K: 1e3 };

/**
 * Amount in USD: "3906530000000", "3,906,530,000,000", "$3.906 T", "395.2 B", "1.2e12".
 * Null if empty, unreadable or not positive.
 */
export function parseMoney(raw: string): number | null {
  const s = raw
    .trim()
    .replace(/^(US\$|USD|\$)\s*/i, '')
    .replace(/[\s'’_]/g, '');
  const m = /^(\d[\d,]*(?:\.\d+)?(?:e[+-]?\d+)?)([TBMK])?$/i.exec(s);
  if (!m) return null;
  const n = Number(m[1]!.replace(/,/g, ''));
  if (!Number.isFinite(n) || n <= 0) return null;
  return m[2] ? n * SCALE[m[2].toUpperCase()]! : n;
}

export interface ReadResult {
  rows: MarketRow[];
  problems: string[];
}

/** Company rows of one CSV export; columns are found by their header names. */
export function readMarketRows(text: string, file: string, config: UpdateConfig): ReadResult {
  const table = parseCsv(text);
  const header = table[0];
  if (header === undefined) return { rows: [], problems: [`${file}: Datei ist leer`] };
  const names = header.map((h) => h.trim().toLowerCase());
  const column = (accepted: readonly string[]): number =>
    names.findIndex((h) => accepted.includes(h));
  const iName = column(config.columns.name);
  const iSymbol = column(config.columns.symbol);
  const iCap = column(config.columns.marketCap);
  const iCountry = column(config.columns.country);
  const missing = [
    iName < 0 ? 'Name' : null,
    iSymbol < 0 ? 'Symbol' : null,
    iCap < 0 ? 'marketcap' : null,
  ].filter((x): x is string => x !== null);
  if (missing.length > 0) {
    return {
      rows: [],
      problems: [`${file}: Spalte ${missing.join(', ')} fehlt (Kopfzeile: ${header.join(', ')})`],
    };
  }

  const rows: MarketRow[] = [];
  const problems: string[] = [];
  table.slice(1).forEach((cells, k) => {
    const line = k + 2;
    const name = normalizeText((cells[iName] ?? '').trim());
    const symbol = (cells[iSymbol] ?? '').trim();
    if (name === '' && symbol === '') return;
    const cap = parseMoney(cells[iCap] ?? '');
    if (cap === null) {
      problems.push(`${file}:${line}: Börsenwert «${cells[iCap] ?? ''}» nicht lesbar (${name})`);
      return;
    }
    const country = iCountry < 0 ? null : (cells[iCountry] ?? '').trim();
    const deck =
      country === null || country === ''
        ? null
        : (config.countryDeck[country.toLowerCase()] ?? 'world');
    rows.push({ name, symbol, capUsdBn: cap / 1e9, deck, file, line });
  });
  return { rows, problems };
}

/** Rows of several files; a symbol seen before (case-insensitive) is skipped. */
export function mergeRows(lists: readonly (readonly MarketRow[])[]): MarketRow[] {
  const seen = new Set<string>();
  const out: MarketRow[] = [];
  for (const list of lists) {
    for (const row of list) {
      const key = row.symbol === '' ? `name:${normName(row.name)}` : row.symbol.toUpperCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(row);
    }
  }
  return out;
}

/**
 * Possible CSV symbols of our ticker field, home listing first:
 * "ROG · SIX" → ROG.SW; "2330 · Taiwan / TSM · NYSE" → 2330.TW, TSM; "0700 · HKEX" → 0700.HK, 700.HK.
 */
export function tickerSymbols(ticker: string, suffixes: Readonly<Record<string, string>>): string[] {
  const out: string[] = [];
  const add = (s: string): void => {
    const u = s.toUpperCase();
    if (!out.includes(u)) out.push(u);
  };
  for (const segment of ticker.split(' / ')) {
    const [symbol, exchanges] = segment.split(' · ').map((s) => s.trim());
    if (!symbol || !exchanges) continue;
    const bases = [symbol.replace(/ /g, '-'), symbol.replace(/[ .]/g, '-'), symbol.replace(/ /g, '')];
    for (const exchange of exchanges.split('/').map((e) => e.trim())) {
      const suffix = suffixes[exchange];
      if (suffix === undefined) continue;
      for (const base of bases) {
        add(base + suffix);
        if (suffix === '.HK' && /^0+\d/.test(base)) add(base.replace(/^0+/, '') + suffix);
      }
    }
  }
  return out;
}

const NAME_NOISE = new Set([
  'inc',
  'incorporated',
  'corp',
  'corporation',
  'co',
  'company',
  'ltd',
  'limited',
  'plc',
  'ag',
  'sa',
  'se',
  'nv',
  'spa',
  'asa',
  'ab',
  'oyj',
  'holding',
  'holdings',
  'group',
  'the',
  'and',
]);

/** Name for matching: no accents, brackets, dots or legal form. "Nestlé S.A." → "nestle". */
export function normName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\./g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w !== '' && !NAME_NOISE.has(w))
    .join(' ');
}

export type MatchVia = 'config' | 'ticker' | 'name';

export interface Match {
  company: Company;
  row: MarketRow;
  via: MatchVia;
}

export interface MatchResult {
  matches: Match[];
  /** Listed companies without a row. */
  missing: Company[];
  /** Companies whose names fit several rows. */
  ambiguous: { company: Company; rows: MarketRow[] }[];
  /** Rows claimed by more than one company. */
  conflicts: { row: MarketRow; companies: Company[] }[];
}

/** Finds the CSV row of every listed company: fixed symbol, then ticker, then name or alias. */
export function matchCompanies(
  companies: readonly Company[],
  rows: readonly MarketRow[],
  config: UpdateConfig,
): MatchResult {
  const bySymbol = new Map<string, MarketRow>();
  const byName = new Map<string, MarketRow[]>();
  for (const row of rows) {
    const symbol = row.symbol.toUpperCase();
    if (symbol !== '' && !bySymbol.has(symbol)) bySymbol.set(symbol, row);
    const name = normName(row.name);
    if (name !== '') byName.set(name, [...(byName.get(name) ?? []), row]);
  }

  const result: MatchResult = { matches: [], missing: [], ambiguous: [], conflicts: [] };
  for (const company of companies) {
    if (company.marketCapUsdBn === null) continue;
    const fixed = config.symbols[company.id];
    if (fixed !== undefined) {
      const row = bySymbol.get(fixed.toUpperCase());
      if (row) result.matches.push({ company, row, via: 'config' });
      else result.missing.push(company);
      continue;
    }
    const viaTicker = tickerSymbols(company.ticker, config.exchangeSuffix)
      .map((s) => bySymbol.get(s))
      .find((r) => r !== undefined);
    if (viaTicker) {
      result.matches.push({ company, row: viaTicker, via: 'ticker' });
      continue;
    }
    const names = new Set([company.name, ...company.aliases].map(normName).filter((n) => n !== ''));
    const found = [...new Set([...names].flatMap((n) => byName.get(n) ?? []))];
    if (found.length === 1) result.matches.push({ company, row: found[0]!, via: 'name' });
    else if (found.length > 1) result.ambiguous.push({ company, rows: found });
    else result.missing.push(company);
  }

  const claims = new Map<MarketRow, Company[]>();
  for (const m of result.matches) claims.set(m.row, [...(claims.get(m.row) ?? []), m.company]);
  for (const [row, claimed] of claims) {
    if (claimed.length > 1) result.conflicts.push({ row, companies: claimed });
  }
  return result;
}

const DECK_ORDER: Record<DeckId, number> = { ch: 0, us: 1, world: 2 };
const GROUP_ORDER: Record<GroupId, number> = { ranked: 0, private: 1, aiBonus: 2 };

/**
 * New ranks per deck by market cap (on a tie the old order stays) and the file order of the input:
 * deck, then group, then rank; private and KI-Bonus companies keep their order.
 */
export function rerank(companies: readonly Company[]): Company[] {
  const rank = new Map<string, number>();
  for (const deck of DECK_IDS) {
    companies
      .map((c, index) => ({ c, index }))
      .filter(({ c }) => c.deck === deck && c.group === 'ranked')
      .sort(
        (a, b) =>
          (b.c.marketCapUsdBn ?? 0) - (a.c.marketCapUsdBn ?? 0) ||
          (a.c.rank ?? 0) - (b.c.rank ?? 0) ||
          a.index - b.index,
      )
      .forEach(({ c }, i) => rank.set(c.id, i + 1));
  }
  return companies
    .map((c, index) => {
      const r = rank.get(c.id);
      return { c: r === undefined ? c : { ...c, rank: r }, index };
    })
    .sort(
      (a, b) =>
        DECK_ORDER[a.c.deck] - DECK_ORDER[b.c.deck] ||
        GROUP_ORDER[a.c.group] - GROUP_ORDER[b.c.group] ||
        (a.c.rank ?? 0) - (b.c.rank ?? 0) ||
        a.index - b.index,
    )
    .map(({ c }) => c);
}

/** Companies with the A+H values of data/ah-listings.json (D-16), re-ranked per deck. */
export function applyAh(companies: readonly Company[], ah: AhListings): Company[] {
  const values = ahValues(ah);
  return rerank(
    companies.map((c) => {
      const value = values.get(c.id);
      return value === undefined ? c : { ...c, marketCapUsdBn: value };
    }),
  );
}

export interface Candidate {
  row: MarketRow;
  deck: DeckId;
  /** Smallest company of the ranking it would push out. */
  above: Company;
}

/**
 * CSV companies that are not in the data set but bigger than the smallest company of the ranking
 * of their deck. Never added automatically: they become proposals in PROGRESS.md.
 */
export function findCandidates(
  companies: readonly Company[],
  rows: readonly MarketRow[],
  match: MatchResult,
  config: UpdateConfig,
): Candidate[] {
  const matched = new Set(match.matches.map((m) => m.row));
  const known = new Set(companies.flatMap((c) => [c.name, ...c.aliases]).map(normName));
  const excludedNames = new Set(config.excluded.map((e) => normName(e.name)));
  const excludedSymbols = new Set(
    config.excluded.flatMap((e) => (e.symbol ? [e.symbol.toUpperCase()] : [])),
  );
  const smallest = new Map<DeckId, Company>();
  for (const c of companies) {
    if (c.group !== 'ranked' || c.marketCapUsdBn === null) continue;
    const current = smallest.get(c.deck);
    if (current === undefined || c.marketCapUsdBn < (current.marketCapUsdBn ?? Infinity)) {
      smallest.set(c.deck, c);
    }
  }
  const out: Candidate[] = [];
  for (const row of rows) {
    if (row.deck === null || matched.has(row)) continue;
    const name = normName(row.name);
    if (known.has(name) || excludedNames.has(name)) continue;
    if (excludedSymbols.has(row.symbol.toUpperCase())) continue;
    const above = smallest.get(row.deck);
    if (above !== undefined && row.capUsdBn > (above.marketCapUsdBn ?? Infinity)) {
      out.push({ row, deck: row.deck, above });
    }
  }
  return out.sort((a, b) => b.row.capUsdBn - a.row.capUsdBn);
}

export interface UpdateOptions {
  /** New meta.asOf, ISO "YYYY-MM-DD". */
  asOf: string;
  /** New meta.fx.usdChf; unchanged if omitted. */
  usdChf?: number;
  /** Apply values that change by more than config.maxJumpFactor. */
  acceptJumps?: boolean;
}

export interface ValueChange {
  company: Company;
  from: number;
  to: number;
  /** max(to / from, from / to), at least 1. */
  factor: number;
  jump: boolean;
  via: MatchVia;
  row: MarketRow;
}

export interface RankChange {
  company: Company;
  from: number;
  to: number;
}

export interface UpdatePlan {
  /** Updated and re-ranked companies, in file order. */
  companies: Company[];
  meta: Meta;
  match: MatchResult;
  changes: ValueChange[];
  rankChanges: RankChange[];
  candidates: Candidate[];
  /** Text fields whose typography the update aligned (D-15). */
  typography: TextChange[];
  /**
   * A+H companies (D-16): valued from data/ah-listings.json, never from the CSV. `applied` is false
   * when the inputs have another date than the update; the update is then blocked.
   */
  ah: { asOf: string; applied: boolean; values: { company: Company; from: number; to: number }[] } | null;
  /** checkShape and validateData of the result. */
  issues: Issue[];
  /** Reasons not to write anything; empty if the update may be written. */
  blocking: string[];
}

function isIsoDate(iso: string): boolean {
  try {
    parseIsoDate(iso);
    return true;
  } catch {
    return false;
  }
}

/** One decimal, as in companies.json. */
export function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

/** Computes the update without writing anything. */
export function planUpdate(
  companies: readonly Company[],
  meta: Meta,
  rows: readonly MarketRow[],
  options: UpdateOptions,
  config: UpdateConfig,
  validateOptions: ValidateOptions = {},
  ah: AhListings | null = null,
): UpdatePlan {
  // A+H companies never take a value from the CSV (D-16): their inputs must have the new date.
  const ahIds = new Set(ah?.companies.map((c) => c.id) ?? []);
  const ahApplied = ah !== null && ah.asOf === options.asOf;
  const ahNext = ahApplied ? ahValues(ah) : new Map<string, number>();
  const match = matchCompanies(
    companies.filter((c) => !ahIds.has(c.id)),
    rows,
    config,
  );
  const changes: ValueChange[] = match.matches.map(({ company, row, via }) => {
    const from = company.marketCapUsdBn ?? 0;
    const to = round1(row.capUsdBn);
    const factor = from > 0 && to > 0 ? Math.max(to / from, from / to) : Infinity;
    return { company, from, to, factor, jump: factor > config.maxJumpFactor, via, row };
  });
  const next = new Map([
    ...changes.filter((c) => !c.jump || options.acceptJumps).map((c) => [c.company.id, c.to] as const),
    ...ahNext,
  ]);
  const updated = companies.map((c) => {
    const value = next.get(c.id);
    return value === undefined ? c : { ...c, marketCapUsdBn: value };
  });
  const reranked = rerank(updated);
  const oldRank = new Map(companies.map((c) => [c.id, c.rank]));
  const rankChanges: RankChange[] = reranked.flatMap((c) => {
    const from = oldRank.get(c.id);
    return c.rank !== null && from !== undefined && from !== null && from !== c.rank
      ? [{ company: c, from, to: c.rank }]
      : [];
  });
  // An impossible date stays in meta.asOf, so checkShape reports it and the update is blocked;
  // the notes keep their old text because they cannot format that date.
  const dateOk = isIsoDate(options.asOf);
  const rawMeta: Meta = {
    ...meta,
    asOf: options.asOf,
    asOfNote: dateOk ? config.asOfNote(options.asOf) : meta.asOfNote,
    fx:
      options.usdChf === undefined
        ? meta.fx
        : {
            usdChf: options.usdChf,
            note: dateOk ? config.fxNote(options.usdChf, options.asOf) : meta.fx.note,
          },
  };
  // Everything that gets written has the typography of `npm run data:normalize` (D-15).
  const typography = textChanges(reranked, rawMeta);
  const nextCompanies = normalizeTexts(reranked);
  const nextMeta = normalizeTexts(rawMeta);
  const issues = [
    ...checkShape(nextCompanies, nextMeta),
    ...validateData(nextCompanies, nextMeta, ahApplied ? { ...validateOptions, ah } : validateOptions),
  ];
  const candidates = findCandidates(nextCompanies, rows, match, config);

  const blocking: string[] = [];
  const jumps = changes.filter((c) => c.jump);
  if (match.missing.length > 0) {
    blocking.push(`${match.missing.length} kotierte Firmen nicht in der CSV gefunden`);
  }
  if (match.ambiguous.length > 0) {
    blocking.push(`${match.ambiguous.length} Firmen passen auf mehrere CSV-Zeilen`);
  }
  if (match.conflicts.length > 0) {
    blocking.push(`${match.conflicts.length} CSV-Zeilen passen auf mehrere Firmen`);
  }
  if (jumps.length > 0 && !options.acceptJumps) {
    blocking.push(
      `${jumps.length} Werte ändern sich um mehr als Faktor ${config.maxJumpFactor} (prüfen, dann --accept-jumps)`,
    );
  }
  if (ah !== null && !ahApplied) {
    blocking.push(
      `${ahIds.size} A+H-Firmen (D-16): Kurse vom ${options.asOf} fehlen in data/ah-listings.json (dort Stand ${ah.asOf})`,
    );
  }
  const errors = errorsOf(issues);
  if (errors.length > 0) blocking.push(`${errors.length} Datenfehler nach dem Update`);
  if (options.asOf < meta.asOf) {
    blocking.push(`Stand ${options.asOf} liegt vor dem bisherigen Stand ${meta.asOf}`);
  }
  return {
    companies: nextCompanies,
    meta: nextMeta,
    match,
    changes,
    rankChanges,
    candidates,
    typography,
    ah:
      ah === null
        ? null
        : {
            asOf: ah.asOf,
            applied: ahApplied,
            values: nextCompanies
              .filter((c) => ahIds.has(c.id))
              .map((c) => ({
                company: c,
                from: companies.find((x) => x.id === c.id)?.marketCapUsdBn ?? 0,
                to: c.marketCapUsdBn ?? 0,
              })),
          },
    issues,
    blocking,
  };
}

/** JSON in the canonical format of the data files (DECISIONS D-08). */
export function toJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

const ASOF_MARKER = /<!-- asof -->[^<]*<!-- \/asof -->/g;

/** Dates between the README markers <!-- asof --> and <!-- /asof -->. */
export function readmeAsOfDates(readme: string): string[] {
  return [...readme.matchAll(/<!-- asof -->([^<]*)<!-- \/asof -->/g)].map((m) => m[1] ?? '');
}

/** README with the date of asOf between every pair of markers; throws if there is none. */
export function setReadmeAsOf(readme: string, asOfIso: string): string {
  if (readmeAsOfDates(readme).length === 0) {
    throw new Error('README.md: Marker <!-- asof -->…<!-- /asof --> fehlt');
  }
  return readme.replace(ASOF_MARKER, `<!-- asof -->${fmtDate(asOfIso)}<!-- /asof -->`);
}

const DECK_LABEL: Record<DeckId, string> = { ch: 'Schweiz', us: 'USA', world: 'Welt' };
const VIA_LABEL: Record<MatchVia, string> = { config: 'fest', ticker: 'Ticker', name: 'Name' };
const LIST_LIMIT = 15;

/** fmtDate, or the raw text for an impossible date (the report must still render). */
function dateText(iso: string): string {
  return isIsoDate(iso) ? fmtDate(iso) : iso;
}

function rowLabel(row: MarketRow): string {
  return `«${row.name}» (${row.symbol || 'ohne Symbol'}, ${row.file}:${row.line})`;
}

function limited(lines: string[], limit = LIST_LIMIT): string[] {
  return lines.length <= limit ? lines : [...lines.slice(0, limit), `  … und ${lines.length - limit} weitere`];
}

export interface ReportInfo {
  files: { name: string; rows: number }[];
  problems: string[];
  dryRun: boolean;
  verbose: boolean;
  /** Files written, empty if nothing was written. */
  written: string[];
  previousAsOf: string;
}

/** Human-readable report of an update plan (German). */
export function renderReport(plan: UpdatePlan, info: ReportInfo): string {
  const out: string[] = ['Börsen-Atlas · data:update', ''];
  for (const f of info.files) out.push(`CSV: ${f.name} (${fmtNumber(f.rows)} Firmen)`);
  out.push(`Stand: ${dateText(info.previousAsOf)} → ${dateText(plan.meta.asOf)}`);

  const listed = plan.changes.length + plan.match.missing.length + plan.match.ambiguous.length;
  const via = (v: MatchVia): number => plan.changes.filter((c) => c.via === v).length;
  out.push(
    `Zuordnung: ${plan.changes.length} von ${listed} kotierten Firmen (Ticker ${via('ticker')}, Name ${via('name')}, fest ${via('config')})`,
  );

  if (plan.ah !== null) {
    const names = plan.ah.values.map((v) => v.company.name).join(', ');
    out.push(
      plan.ah.applied
        ? `A+H (D-16): ${names} aus data/ah-listings.json gerechnet, nicht aus der CSV`
        : `A+H (D-16): ${names} gesperrt; data/ah-listings.json hat Stand ${dateText(plan.ah.asOf)}`,
    );
  }
  if (info.problems.length > 0) {
    out.push('', `Nicht lesbare Zeilen (${info.problems.length}):`);
    out.push(...limited(info.problems.map((p) => `  ${p}`)));
  }
  if (plan.match.missing.length > 0) {
    out.push('', `Nicht gefunden (${plan.match.missing.length}); Symbol in src/config.ts → DATA_UPDATE.symbols eintragen:`);
    out.push(
      ...limited(
        plan.match.missing.map(
          (c) => `  ${c.id}: ${c.name} (${c.ticker}), bisher ${fmtUsdBn(c.marketCapUsdBn ?? 0)}`,
        ),
        30,
      ),
    );
    if (plan.match.missing.length > listed / 2) {
      out.push(
        '  Fehlt mehr als die Hälfte? Dann enthält die CSV nur einen Teil (z.B. ein Land): die globale Liste nehmen oder weitere CSV-Dateien angeben.',
      );
    }
  }
  if (plan.match.ambiguous.length > 0) {
    out.push('', `Mehrdeutig (${plan.match.ambiguous.length}):`);
    for (const a of plan.match.ambiguous) {
      out.push(`  ${a.company.id}: ${a.rows.map(rowLabel).join(' oder ')}`);
    }
  }
  if (plan.match.conflicts.length > 0) {
    out.push('', `Doppelt zugeordnet (${plan.match.conflicts.length}):`);
    for (const c of plan.match.conflicts) {
      out.push(`  ${rowLabel(c.row)} ← ${c.companies.map((x) => x.id).join(', ')}`);
    }
  }
  const jumps = plan.changes.filter((c) => c.jump);
  if (jumps.length > 0) {
    out.push('', `Sprünge (${jumps.length}):`);
    out.push(
      ...jumps.map(
        (c) =>
          `  ${c.company.id}: ${fmtUsdBn(c.from)} → ${fmtUsdBn(c.to)} (Faktor ${fmtFactor(c.factor)}) über ${VIA_LABEL[c.via]} ${rowLabel(c.row)}`,
      ),
    );
    if (jumps.length > plan.changes.length / 2) {
      out.push('  Fast alle Werte springen: Ist die Spalte marketcap in USD (z.B. 3906530000000)?');
    }
  }

  const moves = plan.changes
    .filter((c) => !c.jump && c.from !== c.to)
    .sort((a, b) => Math.abs(Math.log(b.to / b.from)) - Math.abs(Math.log(a.to / a.from)));
  if (moves.length > 0) {
    out.push('', `Grösste Veränderungen (${moves.length} Werte geändert):`);
    out.push(
      ...moves
        .slice(0, 10)
        .map(
          (c) =>
            `  ${c.company.name} (${DECK_LABEL[c.company.deck]}): ${fmtUsdBn(c.from)} → ${fmtUsdBn(c.to)} (${fmtPct(c.to / c.from - 1, 0, true)})`,
        ),
    );
  }
  if (plan.rankChanges.length > 0) {
    const perDeck = DECK_IDS.map(
      (d) => `${DECK_LABEL[d]} ${plan.rankChanges.filter((r) => r.company.deck === d).length}`,
    ).join(', ');
    out.push('', `Neue Ränge: ${plan.rankChanges.length} (${perDeck})`);
    out.push(
      ...limited(
        plan.rankChanges.map(
          (r) => `  ${DECK_LABEL[r.company.deck]}: ${r.company.name} #${r.from} → #${r.to}`,
        ),
      ),
    );
  }
  if (plan.typography.length > 0) {
    out.push(
      '',
      `Typografie: ${plan.typography.length} Texte angeglichen (’ zwischen Ziffern, geschütztes Leerzeichen vor %).`,
    );
  }
  if (info.verbose) {
    out.push('', 'Alle Zuordnungen:');
    out.push(
      ...plan.changes.map(
        (c) =>
          `  ${c.company.id} ← ${VIA_LABEL[c.via]} ${rowLabel(c.row)}: ${fmtUsdBn(c.from)} → ${fmtUsdBn(c.to)}`,
      ),
    );
  }

  const warnings = warningsOf(plan.issues);
  const errors = errorsOf(plan.issues);
  if (warnings.length > 0) {
    out.push('', `Warnungen (${warnings.length}):`, ...warnings.map((i) => `  ${formatIssue(i)}`));
  }
  if (errors.length > 0) {
    out.push('', `Fehler (${errors.length}):`, ...limited(errors.map((i) => `  ${formatIssue(i)}`)));
  }
  if (plan.candidates.length > 0) {
    out.push(
      '',
      `Kandidaten (${plan.candidates.length}): nicht im Datensatz, aber mehr wert als die kleinste Firma der Rangliste.`,
      'Nicht eingebaut; als Vorschlag mit Quelle in PROGRESS.md übernehmen:',
    );
    out.push(
      ...limited(
        plan.candidates.map(
          (c) =>
            `  - ${DECK_LABEL[c.deck]}: ${c.row.name} (${c.row.symbol}), ${fmtUsdBn(c.row.capUsdBn)} > #${c.above.rank} ${c.above.name} ${fmtUsdBn(c.above.marketCapUsdBn ?? 0)} · Quelle: companiesmarketcap.com, CSV vom ${dateText(plan.meta.asOf)}`,
        ),
        30,
      ),
    );
  }

  out.push('');
  if (info.written.length > 0) out.push(`Geschrieben: ${info.written.join(', ')}`);
  else if (plan.blocking.length > 0) {
    out.push('Nichts geschrieben, weil:', ...plan.blocking.map((b) => `  - ${b}`));
  } else if (info.dryRun) out.push('Nichts geschrieben (--dry-run).');
  else out.push('Nichts geschrieben.');
  return out.join('\n');
}
