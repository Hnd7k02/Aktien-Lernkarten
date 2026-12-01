/**
 * `npm run data:normalize` end to end on a temporary copy of data/ (--root); the real files are
 * never touched.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Company } from '@/lib/data/types';
import { toJson } from '@/lib/data/update';
import { NBSP } from '@/lib/format';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const tsx = join(repo, 'node_modules', '.bin', 'tsx');
const script = join(repo, 'scripts', 'normalize-text.ts');
let dir: string;

function project(edit: (companies: Company[]) => void): string {
  const root = mkdtempSync(join(dir, 'project-'));
  mkdirSync(join(root, 'data'));
  const companies = JSON.parse(
    readFileSync(join(repo, 'data', 'companies.json'), 'utf8'),
  ) as Company[];
  edit(companies);
  writeFileSync(join(root, 'data', 'companies.json'), toJson(companies));
  cpSync(join(repo, 'data', 'meta.json'), join(root, 'data', 'meta.json'));
  return root;
}

function run(...args: string[]): { status: number | null; out: string } {
  const r = spawnSync(tsx, [script, ...args], { encoding: 'utf8', cwd: repo });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'boersen-atlas-normalize-'));
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('scripts/normalize-text.ts', () => {
  it('lists the changes, writes them, and has nothing left to do afterwards', () => {
    const root = project((companies) => {
      companies[0]!.facts = ['Marge 20%.', "Rund 100'000 Leute."];
    });
    const file = join(root, 'data', 'companies.json');

    const dry = run('--dry-run', `--root=${root}`);
    expect(dry.status).toBe(0);
    expect(dry.out).toContain('roche.facts[0]\n  alt: Marge 20%.\n');
    expect(dry.out).toContain('(--dry-run, nichts geschrieben)');
    expect(readFileSync(file, 'utf8')).toContain('Marge 20%.');

    const real = run(`--root=${root}`);
    expect(real.status).toBe(0);
    expect(real.out).toContain(
      'Texte angeglichen; data/companies.json und data/meta.json geschrieben.',
    );
    const companies = JSON.parse(readFileSync(file, 'utf8')) as Company[];
    expect(companies[0]!.facts).toEqual([`Marge 20${NBSP}%.`, 'Rund 100’000 Leute.']);
    expect(readFileSync(file, 'utf8')).toBe(toJson(companies));

    expect(run(`--root=${root}`).out).toContain('Typografie: nichts zu ändern.');
  });

  it('shows help and rejects unknown options', () => {
    expect(run('--help').out).toContain('Aufruf: npm run data:normalize');
    expect(run('--bogus').status).toBe(2);
  });
});
