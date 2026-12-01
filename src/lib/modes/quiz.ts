/**
 * Quiz (MASTER_PROMPT «Modi», v1): «Was macht …?», KI role, size and headquarters or country.
 * Four answers each; the kinds are weighted as in v1 (what 2, where 1, size 2, KI 2), size and
 * KI only where the company has them.
 */
import { QUIZ } from '@/config';
import { META, sizeUsdBn } from '@/lib/data';
import type { Company, Meta } from '@/lib/data/types';
import { fmtUsdBn } from '@/lib/format';
import { pickFresh, pickOne, pickOthers, shuffle, type Random } from './random';
import { redact } from './who';

export type QuizKind = 'what' | 'where' | 'size' | 'ai';

export interface QuizOption {
  label: string;
  correct: boolean;
}

export interface QuizQuestion {
  id: string;
  kind: QuizKind;
  prompt: string;
  options: QuizOption[];
}

/** The kinds a company allows, with v1 weights. */
export function quizKinds(c: Company): QuizKind[] {
  const kinds: QuizKind[] = ['what', 'what', 'where'];
  if (sizeUsdBn(c) !== null) kinds.push('size', 'size');
  if (c.ai) kinds.push('ai', 'ai');
  return kinds;
}

const opt = (label: string, correct = false): QuizOption => ({ label, correct });

function whatQuestion(c: Company, reference: readonly Company[], random: Random): QuizOption[] {
  // Descriptions from other sectors, so exactly one fits.
  const others = pickOthers(c, reference, 3, (x) => x.sector !== c.sector, random);
  return shuffle(
    [c, ...others].map((x) => opt(redact(x.summary, x), x === c)),
    random,
  );
}

function aiQuestion(c: Company, random: Random, meta: Meta): QuizOption[] {
  const main = c.ai!.stations[0]!;
  const title = (id: string): string => meta.aiChain.find((s) => s.id === id)?.title ?? id;
  const wrong = shuffle(
    meta.aiChain.filter((s) => !c.ai!.stations.includes(s.id)),
    random,
  ).slice(0, 3);
  return shuffle([opt(title(main), true), ...wrong.map((s) => opt(s.title))], random);
}

/** Two significant digits: 391 → 390, 1’173 → 1’200, 7.84 → 7.8. */
export function roundSig(x: number, digits = 2): number {
  if (x <= 0 || !Number.isFinite(x)) return x;
  return Number(x.toPrecision(digits));
}

/**
 * Size answers in ascending order: the real value and three multiples of it, all rounded to two
 * significant digits, so the exact factor does not give the answer away.
 */
export function sizeOptions(value: number, random: Random): QuizOption[] {
  const label = (v: number): string => fmtUsdBn(roundSig(v));
  const seen = new Set([label(value)]);
  const out = [{ v: value, o: opt(label(value), true) }];
  for (const f of shuffle(QUIZ.sizeFactors, random)) {
    const v = value * f;
    const text = label(v);
    if (v < QUIZ.sizeRange[0] || v > QUIZ.sizeRange[1] || seen.has(text)) continue;
    seen.add(text);
    out.push({ v, o: opt(text) });
    if (out.length === 4) break;
  }
  return out.sort((a, b) => a.v - b.v).map((x) => x.o);
}

function whereQuestion(
  c: Company,
  reference: readonly Company[],
  random: Random,
  meta: Meta,
): { prompt: string; options: QuizOption[] } {
  if (c.deck === 'world') {
    const name = (code: string): string => meta.countries[code] ?? code;
    const codes = [...new Set(reference.filter((x) => x.deck === 'world').map((x) => x.country))];
    const wrong = shuffle(
      codes.filter((x) => x !== c.country),
      random,
    ).slice(0, 3);
    return {
      prompt: 'Aus welchem Land kommt diese Firma?',
      options: shuffle([opt(name(c.country), true), ...wrong.map((x) => opt(name(x)))], random),
    };
  }
  const cities = [...new Set(reference.filter((x) => x.deck === c.deck).map((x) => x.hq))];
  const wrong = shuffle(
    cities.filter((x) => x !== c.hq),
    random,
  ).slice(0, 3);
  return {
    prompt: 'Wo ist der Hauptsitz?',
    options: shuffle([opt(c.hq, true), ...wrong.map((x) => opt(x))], random),
  };
}

/** A question about a company of `pool`; other answers come from `reference` (the deck). */
export function quizQuestion(
  pool: readonly Company[],
  reference: readonly Company[],
  random: Random,
  recent: readonly string[] = [],
  meta: Meta = META,
): QuizQuestion | null {
  const c = pickFresh(pool, recent, random);
  if (!c) return null;
  const kind = pickOne(quizKinds(c), random);
  if (kind === 'what') {
    return {
      id: c.id,
      kind,
      prompt: 'Was macht diese Firma?',
      options: whatQuestion(c, reference, random),
    };
  }
  if (kind === 'ai') {
    return {
      id: c.id,
      kind,
      prompt: 'Wo sitzt diese Firma in der KI-Kette?',
      options: aiQuestion(c, random, meta),
    };
  }
  if (kind === 'size') {
    const value = sizeUsdBn(c)!;
    const options = sizeOptions(value, random);
    const prompt =
      c.marketCapUsdBn === null
        ? 'Wie hoch ist die letzte Bewertung ungefähr?'
        : 'Wie viel ist diese Firma an der Börse ungefähr wert?';
    if (options.length === 4) return { id: c.id, kind, prompt, options };
  }
  const where = whereQuestion(c, reference, random, meta);
  return { id: c.id, kind: 'where', ...where };
}
