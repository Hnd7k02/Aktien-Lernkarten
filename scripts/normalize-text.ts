/**
 * npm run data:normalize -- [--dry-run]
 *
 * Typography of every text field in data/companies.json and data/meta.json (DECISIONS D-15):
 * ’ between digits, a no-break space before % after a digit. Prints each change as old → new
 * and writes the files in the canonical format only if something changed. No network.
 * Exit code: 0 done (or nothing to do), 2 wrong call.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { normalizeTexts, textChanges } from '../src/lib/data/text';
import { toJson } from '../src/lib/data/update';

const USAGE = `Aufruf: npm run data:normalize -- [--dry-run]

  --dry-run         nur zeigen, was sich ändern würde
  --root=<ordner>   Projektordner mit data/ (Standard: dieses Repo; für Tests)`;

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
    console.error(`${(e as Error).message}\n\n${USAGE}`);
    return process.exit(2);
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
};
const companies = JSON.parse(readFileSync(files.companies, 'utf8')) as unknown[];
const meta: unknown = JSON.parse(readFileSync(files.meta, 'utf8'));

const changes = textChanges(companies, meta);
for (const c of changes) {
  console.log(`${c.path}\n  alt: ${c.before}\n  neu: ${c.after}`);
}

const dryRun = args.values['dry-run'] ?? false;
if (changes.length === 0) {
  console.log('Typografie: nichts zu ändern.');
} else if (dryRun) {
  console.log(
    `\nTypografie: ${changes.length} Texte würden angeglichen (--dry-run, nichts geschrieben).`,
  );
} else {
  writeFileSync(files.companies, toJson(normalizeTexts(companies)));
  writeFileSync(files.meta, toJson(normalizeTexts(meta)));
  console.log(
    `\nTypografie: ${changes.length} Texte angeglichen; data/companies.json und data/meta.json geschrieben.`,
  );
}
