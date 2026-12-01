/**
 * npm run data:ah -- [--dry-run]
 *
 * Values the A+H companies of data/ah-listings.json (DECISIONS D-16): A shares × A price +
 * H shares × H price, in USD at the CFETS central parity rates, then new ranks per deck.
 * Prints the calculation and old → new; writes data/companies.json only if every check passes.
 * No network. Exit code: 0 written, dry run or nothing to do; 1 blocked; 2 wrong call.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { DECK_ANCHORS } from '../src/config';
import { aPremium, ahCapUsdBn, usdHkd, type AhListings } from '../src/lib/data/ah';
import { errorsOf, formatIssue } from '../src/lib/data/issues';
import { checkAhShape, checkShape } from '../src/lib/data/schema';
import type { Company, Meta } from '../src/lib/data/types';
import { applyAh, toJson } from '../src/lib/data/update';
import { validateData } from '../src/lib/data/validate';
import { fmtDate, fmtNumber, fmtPct, fmtUsdBn } from '../src/lib/format';

const USAGE = `Aufruf: npm run data:ah -- [--dry-run]

  --dry-run         nur rechnen und zeigen, nichts schreiben
  --root=<ordner>   Projektordner mit data/ (Standard: dieses Repo; für Tests)`;

function fail(message: string, code: 1 | 2): never {
  console.error(code === 2 ? `${message}\n\n${USAGE}` : message);
  process.exit(code);
}

function readArgs() {
  try {
    return parseArgs({
      options: {
        'dry-run': { type: 'boolean' },
        root: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (e) {
    return fail((e as Error).message, 2);
  }
}

const args = readArgs();
if (args.values.help) {
  console.log(USAGE);
  process.exit(0);
}

const root = args.values.root
  ? pathToFileURL(`${resolve(args.values.root)}/`)
  : new URL('../', import.meta.url);
const files = {
  companies: new URL('data/companies.json', root),
  meta: new URL('data/meta.json', root),
  ah: new URL('data/ah-listings.json', root),
};
if (!existsSync(files.ah)) fail('data/ah-listings.json fehlt.', 2);

const rawCompanies: unknown = JSON.parse(readFileSync(files.companies, 'utf8'));
const rawMeta: unknown = JSON.parse(readFileSync(files.meta, 'utf8'));
const rawAh: unknown = JSON.parse(readFileSync(files.ah, 'utf8'));
const shapeErrors = errorsOf([...checkShape(rawCompanies, rawMeta), ...checkAhShape(rawAh)]);
if (shapeErrors.length > 0) {
  fail(
    `Die Datendateien sind fehlerhaft:\n${shapeErrors.map((i) => `  ${formatIssue(i)}`).join('\n')}`,
    1,
  );
}
const companies = rawCompanies as Company[];
const meta = rawMeta as Meta;
const ah = rawAh as AhListings;
if (ah.asOf !== meta.asOf) {
  fail(
    `Stand von data/ah-listings.json (${ah.asOf}) passt nicht zu data/meta.json (${meta.asOf}). Kurse zum Stand ${meta.asOf} eintragen.`,
    1,
  );
}

const fxLine = `USD/CNY ${fmtNumber(ah.fx.usdCny, { digits: 4 })}, HKD/CNY ${fmtNumber(ah.fx.hkdCny, { digits: 5 })}, also USD/HKD ${fmtNumber(usdHkd(ah.fx), { digits: 4 })}`;
console.log(`A+H-Bewertung (D-16), Stand ${fmtDate(ah.asOf)}: ${fxLine}\n`);

const next = applyAh(companies, ah);
const byId = (list: readonly Company[], id: string): Company | undefined =>
  list.find((c) => c.id === id);
for (const entry of ah.companies) {
  const before = byId(companies, entry.id);
  const after = byId(next, entry.id);
  const cny = (x: number): string => fmtNumber(x, { digits: 2 });
  console.log(
    `${after?.name ?? entry.id}: A ${fmtNumber(entry.aShares)} × CNY ${cny(entry.aPriceCny)} + H ${fmtNumber(entry.hShares)} × HKD ${cny(entry.hPriceHkd)}` +
      ` = ${fmtUsdBn(ahCapUsdBn(entry, ah.fx))} (${after?.marketCapUsdBn ?? '–'}; bisher ${before?.marketCapUsdBn ?? '–'}, Rang ${before?.rank ?? '–'} → ${after?.rank ?? '–'}; A-Prämie ${fmtPct(aPremium(entry, ah.fx), 0)})`,
  );
}

const moved = next.filter((c) => c.rank !== null && byId(companies, c.id)?.rank !== c.rank);
if (moved.length > 0) {
  console.log(
    `\nNeue Ränge: ${moved.map((c) => `${c.name} #${byId(companies, c.id)?.rank} → #${c.rank}`).join(', ')}`,
  );
}

const issues = validateData(next, meta, { anchors: DECK_ANCHORS, ah });
const errors = errorsOf(issues);
if (errors.length > 0) {
  fail(
    `\nNichts geschrieben, Datenfehler:\n${errors.map((i) => `  ${formatIssue(i)}`).join('\n')}`,
    1,
  );
}

const output = toJson(next);
if (output === readFileSync(files.companies, 'utf8')) {
  console.log('\nNichts zu ändern: data/companies.json stimmt schon.');
} else if (args.values['dry-run']) {
  console.log('\nNichts geschrieben (--dry-run).');
} else {
  writeFileSync(files.companies, output);
  console.log('\nGeschrieben: data/companies.json');
}
