/**
 * npm run data:update -- <export.csv> [more.csv] [--as-of=YYYY-MM-DD] [--usd-chf=0.84]
 *                        [--dry-run] [--accept-jumps] [--verbose]
 *
 * Reads CSV exports of companiesmarketcap.com and updates marketCapUsdBn, ranks, asOf and the
 * date in README.md (DECISIONS D-10). No network. Writes only if nothing blocks; prints a report.
 * Exit code: 0 written or dry run without blockers, 1 blocked, 2 wrong call.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { DATA_UPDATE, DECK_ANCHORS } from '../src/config';
import { parseIsoDate } from '../src/lib/format';
import type { AhListings } from '../src/lib/data/ah';
import { checkAhShape, checkShape } from '../src/lib/data/schema';
import { errorsOf, formatIssue } from '../src/lib/data/issues';
import type { Company, Meta } from '../src/lib/data/types';
import {
  mergeRows,
  planUpdate,
  readMarketRows,
  renderReport,
  setReadmeAsOf,
  toJson,
} from '../src/lib/data/update';

const USAGE = `Aufruf: npm run data:update -- <export.csv> [weitere.csv] [Optionen]

  --as-of=JJJJ-MM-TT  Stand der Börsenwerte (Standard: heute)
  --usd-chf=0.84      neuer USD/CHF-Kurs (Standard: unverändert)
  --dry-run           nur Bericht, nichts schreiben
  --accept-jumps      Werte übernehmen, die sich um mehr als Faktor ${DATA_UPDATE.maxJumpFactor} ändern
  --verbose           jede Zuordnung im Bericht zeigen
  --root=<ordner>     Projektordner mit data/ und README.md (Standard: dieses Repo; für Tests)`;

function fail(message: string): never {
  console.error(`${message}\n\n${USAGE}`);
  process.exit(2);
}

function todayIso(): string {
  const d = new Date();
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const OPTIONS = {
  'as-of': { type: 'string' },
  'usd-chf': { type: 'string' },
  'dry-run': { type: 'boolean' },
  'accept-jumps': { type: 'boolean' },
  verbose: { type: 'boolean' },
  root: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} as const;

function readArgs() {
  try {
    return parseArgs({ allowPositionals: true, options: OPTIONS });
  } catch (e) {
    return fail((e as Error).message);
  }
}

const args = readArgs();
if (args.values.help) {
  console.log(USAGE);
  process.exit(0);
}
if (args.positionals.length === 0) fail('Keine CSV-Datei angegeben.');

const root = args.values.root
  ? pathToFileURL(`${resolve(args.values.root)}/`)
  : new URL('../', import.meta.url);
const paths = {
  companies: new URL('data/companies.json', root),
  meta: new URL('data/meta.json', root),
  ah: new URL('data/ah-listings.json', root),
  readme: new URL('README.md', root),
};

const asOf = args.values['as-of'] ?? todayIso();
try {
  parseIsoDate(asOf);
} catch {
  fail(`Ungültiges Datum für --as-of: ${asOf}`);
}
let usdChf: number | undefined;
if (args.values['usd-chf'] !== undefined) {
  usdChf = Number(args.values['usd-chf']);
  if (!Number.isFinite(usdChf) || usdChf <= 0)
    fail(`Ungültiger Kurs für --usd-chf: ${args.values['usd-chf']}`);
}

const rawCompanies: unknown = JSON.parse(readFileSync(paths.companies, 'utf8'));
const rawMeta: unknown = JSON.parse(readFileSync(paths.meta, 'utf8'));
// A+H companies (D-16) are valued from data/ah-listings.json, never from the CSV.
const rawAh: unknown = existsSync(paths.ah) ? JSON.parse(readFileSync(paths.ah, 'utf8')) : null;
const shapeErrors = errorsOf([
  ...checkShape(rawCompanies, rawMeta),
  ...(rawAh === null ? [] : checkAhShape(rawAh)),
]);
if (shapeErrors.length > 0) {
  console.error('Die Datendateien sind schon vor dem Update fehlerhaft:');
  for (const i of shapeErrors) console.error(`  ${formatIssue(i)}`);
  process.exit(1);
}
const companies = rawCompanies as Company[];
const meta = rawMeta as Meta;

const files: { name: string; rows: number }[] = [];
const problems: string[] = [];
const lists = args.positionals.map((file) => {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch (e) {
    fail(`CSV nicht lesbar: ${file} (${(e as Error).message})`);
  }
  const result = readMarketRows(text, file, DATA_UPDATE);
  files.push({ name: file, rows: result.rows.length });
  problems.push(...result.problems);
  return result.rows;
});
const rows = mergeRows(lists);
if (rows.length === 0) fail('Die CSV-Dateien enthalten keine lesbaren Firmen.');

const plan = planUpdate(
  companies,
  meta,
  rows,
  { asOf, usdChf, acceptJumps: args.values['accept-jumps'] ?? false },
  DATA_UPDATE,
  { anchors: DECK_ANCHORS },
  rawAh as AhListings | null,
);

const dryRun = args.values['dry-run'] ?? false;
const written: string[] = [];
if (!dryRun && plan.blocking.length === 0) {
  const readme = setReadmeAsOf(readFileSync(paths.readme, 'utf8'), plan.meta.asOf);
  writeFileSync(paths.companies, toJson(plan.companies));
  writeFileSync(paths.meta, toJson(plan.meta));
  writeFileSync(paths.readme, readme);
  written.push('data/companies.json', 'data/meta.json', 'README.md');
}

console.log(
  renderReport(plan, {
    files,
    problems,
    dryRun,
    verbose: args.values.verbose ?? false,
    written,
    previousAsOf: meta.asOf,
  }),
);
if (usdChf === undefined) {
  console.log(
    `\nHinweis: USD/CHF bleibt ${meta.fx.usdChf} («${meta.fx.note}»); mit --usd-chf anpassen und die Quelle «usdchf» in data/meta.json prüfen.`,
  );
}
process.exit(plan.blocking.length > 0 ? 1 : 0);
