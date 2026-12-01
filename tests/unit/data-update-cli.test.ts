/**
 * `npm run data:update` end to end: the script runs in a child process against a temporary copy
 * of data/ and README.md (--root), so the real files are never touched.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { COMPANIES } from '@/lib/data';
import type { Company, Meta } from '@/lib/data/types';
import { syntheticCsv } from './helpers/market';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const tsx = join(repo, 'node_modules', '.bin', 'tsx');
const script = join(repo, 'scripts', 'data-update.ts');
const LISTED = COMPANIES.filter((c) => c.marketCapUsdBn !== null).length;

let dir: string;

function project(): string {
  const root = mkdtempSync(join(dir, 'project-'));
  mkdirSync(join(root, 'data'));
  cpSync(join(repo, 'data', 'companies.json'), join(root, 'data', 'companies.json'));
  cpSync(join(repo, 'data', 'meta.json'), join(root, 'data', 'meta.json'));
  cpSync(join(repo, 'README.md'), join(root, 'README.md'));
  return root;
}

function csvFile(text: string): string {
  const file = join(dir, `export-${Math.random().toString(36).slice(2)}.csv`);
  writeFileSync(file, text);
  return file;
}

function run(...args: string[]): { status: number | null; out: string } {
  const r = spawnSync(tsx, [script, ...args], { encoding: 'utf8', cwd: repo });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'boersen-atlas-'));
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('scripts/data-update.ts', () => {
  it('writes values, ranks, asOf and the README date', () => {
    const root = project();
    const csv = csvFile(syntheticCsv(COMPANIES, { factor: 1.02, factors: { ubs: 2 } }));
    const r = run(csv, '--as-of=2027-03-01', '--usd-chf=0.81', `--root=${root}`);
    expect(r.out).toContain(`Zuordnung: ${LISTED} von ${LISTED} kotierten Firmen`);
    expect(r.out).toContain('Geschrieben: data/companies.json, data/meta.json, README.md');
    expect(r.status).toBe(0);

    const companies = JSON.parse(
      readFileSync(join(root, 'data', 'companies.json'), 'utf8'),
    ) as Company[];
    const meta = JSON.parse(readFileSync(join(root, 'data', 'meta.json'), 'utf8')) as Meta;
    expect(companies.find((c) => c.id === 'ubs')?.marketCapUsdBn).toBe(276.4);
    expect(companies.find((c) => c.id === 'ubs')?.rank).toBe(3);
    expect(meta.asOf).toBe('2027-03-01');
    expect(meta.fx.usdChf).toBe(0.81);
    expect(readFileSync(join(root, 'README.md'), 'utf8')).toContain(
      '<!-- asof -->01.03.2027<!-- /asof -->',
    );
  });

  it('writes nothing in a dry run', () => {
    const root = project();
    const before = readFileSync(join(root, 'data', 'companies.json'), 'utf8');
    const r = run(csvFile(syntheticCsv(COMPANIES, { factor: 1.5 })), '--dry-run', `--root=${root}`);
    expect(r.out).toContain('Nichts geschrieben (--dry-run).');
    expect(r.out).toContain('Hinweis: USD/CHF bleibt 0.84');
    expect(r.status).toBe(0);
    expect(readFileSync(join(root, 'data', 'companies.json'), 'utf8')).toBe(before);
  });

  it('blocks and exits with 1 when a company is missing', () => {
    const root = project();
    const before = readFileSync(join(root, 'data', 'meta.json'), 'utf8');
    const r = run(
      csvFile(syntheticCsv(COMPANIES, { skip: ['lindt'] })),
      '--as-of=2027-03-01',
      `--root=${root}`,
    );
    expect(r.out).toContain('Nicht gefunden (1)');
    expect(r.out).toContain('Nichts geschrieben, weil:');
    expect(r.status).toBe(1);
    expect(readFileSync(join(root, 'data', 'meta.json'), 'utf8')).toBe(before);
  });

  it('exits with 2 on a wrong call', () => {
    expect(run().status).toBe(2);
    expect(run().out).toContain('Keine CSV-Datei angegeben.');
    expect(run('x.csv', '--as-of=2027-02-30').out).toContain('Ungültiges Datum für --as-of');
    expect(run('x.csv', '--usd-chf=abc').status).toBe(2);
    expect(run('--bogus').status).toBe(2);
    expect(run(join(dir, 'missing.csv'), '--dry-run').out).toContain('CSV nicht lesbar');
    expect(run(csvFile('Name,Symbol,marketcap\n'), '--dry-run').out).toContain(
      'keine lesbaren Firmen',
    );
    const help = run('--help');
    expect(help.status).toBe(0);
    expect(help.out).toContain('Aufruf: npm run data:update');
  });
});
