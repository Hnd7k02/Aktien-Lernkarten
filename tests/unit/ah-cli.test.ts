/**
 * `npm run data:ah` and `npm run data:update` with data/ah-listings.json, end to end on a temporary
 * copy of data/ (--root); the real files are never touched.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { COMPANIES } from '@/lib/data';
import type { AhListings } from '@/lib/data/ah';
import type { Company } from '@/lib/data/types';
import { rerank, toJson } from '@/lib/data/update';
import { ahFixture } from './helpers/ah';
import { syntheticCsv } from './helpers/market';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const tsx = join(repo, 'node_modules', '.bin', 'tsx');
let dir: string;

/**
 * Temporary project with the old one-class bank values and their ranks (as before D-16), so
 * data:ah has work whatever the state of the real data.
 */
function project(ah: AhListings | null): string {
  const root = mkdtempSync(join(dir, 'project-'));
  mkdirSync(join(root, 'data'));
  const old: Record<string, number> = { ccb: 485.7, abc: 405.3, boc: 353.7, icbc: 350 };
  const companies = rerank(
    (JSON.parse(readFileSync(join(repo, 'data', 'companies.json'), 'utf8')) as Company[]).map(
      (c) => (c.id in old ? { ...c, marketCapUsdBn: old[c.id]! } : c),
    ),
  );
  writeFileSync(join(root, 'data', 'companies.json'), toJson(companies));
  cpSync(join(repo, 'data', 'meta.json'), join(root, 'data', 'meta.json'));
  cpSync(join(repo, 'README.md'), join(root, 'README.md'));
  if (ah) writeFileSync(join(root, 'data', 'ah-listings.json'), toJson(ah));
  return root;
}

function run(script: string, ...args: string[]): { status: number | null; out: string } {
  const r = spawnSync(tsx, [join(repo, 'scripts', script), ...args], {
    encoding: 'utf8',
    cwd: repo,
  });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}

const readCompanies = (root: string): Company[] =>
  JSON.parse(readFileSync(join(root, 'data', 'companies.json'), 'utf8')) as Company[];

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'boersen-atlas-ah-'));
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('scripts/ah-update.ts (npm run data:ah)', () => {
  it('shows the calculation, writes values and ranks, then has nothing left to do', () => {
    const root = project(ahFixture());
    const dry = run('ah-update.ts', '--dry-run', `--root=${root}`);
    expect(dry.out).toContain('USD/CNY 6.7080, HKD/CNY 0.85656, also USD/HKD 7.8313');
    expect(dry.out).toContain('ICBC: A 269’612’212’539 × CNY 9.00 + H 86’794’044’550 × HKD 7.69');
    expect(dry.out).toContain('(447; bisher 350, Rang 11 → 6; A-Prämie 37');
    expect(dry.out).toContain('Nichts geschrieben (--dry-run).');
    expect(dry.status).toBe(0);
    expect(readCompanies(root).find((c) => c.id === 'icbc')?.marketCapUsdBn).toBe(350);

    const real = run('ah-update.ts', `--root=${root}`);
    expect(real.out).toContain('Geschrieben: data/companies.json');
    expect(real.status).toBe(0);
    const companies = readCompanies(root);
    const get = (id: string) => companies.find((c) => c.id === id)!;
    expect(
      ['icbc', 'abc', 'ccb', 'boc'].map((id) => [get(id).marketCapUsdBn, get(id).rank]),
    ).toEqual([
      [447, 6],
      [391.8, 9],
      [351.1, 10],
      [324.4, 11],
    ]);
    const worldRanks = companies
      .filter((c) => c.deck === 'world' && c.group === 'ranked')
      .map((c) => c.rank ?? 0);
    expect(worldRanks).toEqual([...worldRanks].sort((a, b) => a - b)); // file order follows the ranks
    expect(run('ah-update.ts', `--root=${root}`).out).toContain('Nichts zu ändern');
  });

  it('stops when the date does not match meta.asOf or the file is missing', () => {
    const late = run('ah-update.ts', `--root=${project(ahFixture({ asOf: '2026-12-01' }))}`);
    expect(late.status).toBe(1);
    expect(late.out).toContain('Stand von data/ah-listings.json (2026-12-01) passt nicht');
    const none = run('ah-update.ts', `--root=${project(null)}`);
    expect(none.status).toBe(2);
    expect(none.out).toContain('data/ah-listings.json fehlt.');
    expect(run('ah-update.ts', '--help').out).toContain('Aufruf: npm run data:ah');
    expect(run('ah-update.ts', '--bogus').status).toBe(2);
  });

  it('refuses inputs that break a check', () => {
    const ah = ahFixture();
    ah.companies[0]!.sources = ['nope'];
    const r = run('ah-update.ts', `--root=${project(ah)}`);
    expect(r.status).toBe(1);
    expect(r.out).toContain('Fehler · ah.icbc.sources: unbekannte Quelle «nope»');
    const broken = ahFixture() as unknown as Record<string, unknown>;
    broken.fx = null;
    const b = run('ah-update.ts', `--root=${project(broken as unknown as AhListings)}`);
    expect(b.status).toBe(1);
    expect(b.out).toContain('Fehler · ah.fx: Objekt erwartet');
  });
});

describe('scripts/data-update.ts with data/ah-listings.json', () => {
  it('blocks a CSV update until the A+H prices have the new date', () => {
    const root = project(ahFixture());
    const csv = join(dir, 'export.csv');
    writeFileSync(csv, syntheticCsv(COMPANIES));
    const r = run('data-update.ts', csv, '--as-of=2027-03-01', `--root=${root}`);
    expect(r.out).toContain('A+H (D-16):');
    expect(r.out).toContain('Kurse vom 2027-03-01 fehlen in data/ah-listings.json');
    expect(r.status).toBe(1);
  });

  it('values the banks from the file when its date matches', () => {
    const root = project(ahFixture({ asOf: '2027-03-01' }));
    const csv = join(dir, 'export-2.csv');
    writeFileSync(csv, syntheticCsv(COMPANIES));
    const r = run('data-update.ts', csv, '--as-of=2027-03-01', `--root=${root}`);
    expect(r.out).toContain('aus data/ah-listings.json gerechnet');
    expect(r.status).toBe(0);
    expect(readCompanies(root).find((c) => c.id === 'icbc')?.marketCapUsdBn).toBe(447);
  });

  it('rejects a broken data/ah-listings.json before anything else', () => {
    const broken = ahFixture() as unknown as Record<string, unknown>;
    broken.companies = 'none';
    const root = project(broken as unknown as AhListings);
    const csv = join(dir, 'export-3.csv');
    writeFileSync(csv, syntheticCsv(COMPANIES));
    const r = run('data-update.ts', csv, '--dry-run', `--root=${root}`);
    expect(r.status).toBe(1);
    expect(r.out).toContain('Fehler · ah.companies: Liste erwartet');
  });
});
