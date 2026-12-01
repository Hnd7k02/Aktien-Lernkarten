/**
 * data:update with a small sample in the format of a companiesmarketcap.com export
 * (tests/fixtures/cmc-3-rows.csv: header and 3 rows, synthetic values). Three rows can never
 * update the whole data set, so the run is blocked (D-10) and nothing is written, also with
 * --dry-run.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATA_UPDATE } from '@/config';
import { COMPANIES, META } from '@/lib/data';
import { matchCompanies, planUpdate, readMarketRows, renderReport } from '@/lib/data/update';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const fixture = join(repo, 'tests', 'fixtures', 'cmc-3-rows.csv');
const LISTED = COMPANIES.filter((c) => c.marketCapUsdBn !== null).length;
let dir: string;

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'boersen-atlas-sample-'));
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('3-row companiesmarketcap.com sample', () => {
  it('reads the three rows with value in Mrd. USD and deck', () => {
    const { rows, problems } = readMarketRows(
      readFileSync(fixture, 'utf8'),
      'sample.csv',
      DATA_UPDATE,
    );
    expect(problems).toEqual([]);
    expect(rows.map((r) => [r.name, r.symbol, Math.round(r.capUsdBn * 10) / 10, r.deck])).toEqual([
      ['Apple Inc.', 'AAPL', 5150, 'us'],
      ['Roche Holding', 'ROG.SW', 401.2, 'ch'],
      ['Nestlé S.A.', 'NSRGY', 270.4, 'ch'],
    ]);
  });

  it('matches Apple and Roche by ticker and Nestlé by name', () => {
    const { rows } = readMarketRows(readFileSync(fixture, 'utf8'), 'sample.csv', DATA_UPDATE);
    const result = matchCompanies(COMPANIES, rows, DATA_UPDATE);
    expect(result.matches.map((m) => [m.company.id, m.via])).toEqual([
      ['roche', 'ticker'],
      ['nestle', 'name'],
      ['apple', 'ticker'],
    ]);
    expect(result.missing).toHaveLength(LISTED - 3);
  });

  it('blocks the update and hints that the CSV covers only part of the list', () => {
    const { rows } = readMarketRows(readFileSync(fixture, 'utf8'), 'sample.csv', DATA_UPDATE);
    const plan = planUpdate(COMPANIES, META, rows, { asOf: '2026-12-01' }, DATA_UPDATE);
    expect(plan.blocking).toEqual([`${LISTED - 3} kotierte Firmen nicht in der CSV gefunden`]);
    const report = renderReport(plan, {
      files: [{ name: 'sample.csv', rows: 3 }],
      problems: [],
      dryRun: true,
      verbose: false,
      written: [],
      previousAsOf: META.asOf,
    });
    expect(report).toContain('Fehlt mehr als die Hälfte? Dann enthält die CSV nur einen Teil');
  });

  it('--dry-run: shows the report, writes nothing and exits with 1 (blocked)', () => {
    const root = mkdtempSync(join(dir, 'project-'));
    mkdirSync(join(root, 'data'));
    for (const f of ['companies.json', 'meta.json']) {
      cpSync(join(repo, 'data', f), join(root, 'data', f));
    }
    cpSync(join(repo, 'README.md'), join(root, 'README.md'));
    const before = ['data/companies.json', 'data/meta.json', 'README.md'].map((f) =>
      readFileSync(join(root, f), 'utf8'),
    );

    const r = spawnSync(
      join(repo, 'node_modules', '.bin', 'tsx'),
      [
        join(repo, 'scripts', 'data-update.ts'),
        fixture,
        '--dry-run',
        '--verbose',
        '--as-of=2026-12-01',
        `--root=${root}`,
      ],
      { encoding: 'utf8', cwd: repo },
    );
    const out = `${r.stdout}${r.stderr}`;
    expect(out).toContain('CSV: ');
    expect(out).toContain('(3 Firmen)');
    expect(out).toContain('Stand: 30.11.2026 → 01.12.2026');
    expect(out).toContain(`Zuordnung: 3 von ${LISTED} kotierten Firmen (Ticker 2, Name 1, fest 0)`);
    expect(out).toContain('apple ← Ticker «Apple Inc.» (AAPL,');
    expect(out).toContain('nestle ← Name «Nestlé S.A.» (NSRGY,');
    expect(out).toContain(`Nicht gefunden (${LISTED - 3})`);
    expect(out).toContain(`  … und ${LISTED - 3 - 30} weitere`);
    expect(out).toContain('Fehlt mehr als die Hälfte? Dann enthält die CSV nur einen Teil');
    expect(out).toContain('Nichts geschrieben, weil:');
    expect(r.status).toBe(1);
    const after = ['data/companies.json', 'data/meta.json', 'README.md'].map((f) =>
      readFileSync(join(root, f), 'utf8'),
    );
    expect(after).toEqual(before);
  });
});
