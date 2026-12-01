/**
 * Typography of the texts in data/ (DECISIONS D-15), the same as the app writes numbers:
 * an apostrophe between digits becomes ’ (U+2019, "100'000" → "100’000") and a percent sign
 * after a digit gets a no-break space ("20%" → "20 %"), as in Forward First.
 * Only characters that are there change: no new thousands separators. Ids, codes, tickers,
 * URLs and dates are no texts and stay untouched (NON_TEXT_KEYS).
 *
 * Used by `npm run data:normalize`, by `npm run data:update` on everything it writes, and by
 * validateData, which fails on «\d%» or «\d'\d» in a text field.
 */
import { NBSP } from '../format';

/**
 * Keys whose values are not prose: ids, codes, tickers, URLs and dates. Only a string or a list of
 * strings under such a key is skipped; meta.sources is a list of objects whose titles are text.
 */
export const NON_TEXT_KEYS: ReadonlySet<string> = new Set([
  'id',
  'deck',
  'group',
  'ticker',
  'country',
  'sector',
  'sources',
  'stations',
  'url',
  'asOf',
]);

const APOSTROPHE_BETWEEN_DIGITS = /(?<=\d)'(?=\d)/g;
const PERCENT_AFTER_DIGIT = /(?<=\d)[ \u202f]?%/g;
const RAW = /\d%|\d'\d/;

/** "100'000" → "100’000", "20%" or "20 %" → "20 %" (no-break space). */
export function normalizeText(text: string): string {
  return text
    .replace(APOSTROPHE_BETWEEN_DIGITS, '\u2019')
    .replace(PERCENT_AFTER_DIGIT, `${NBSP}%`);
}

function isCode(key: string, value: unknown): boolean {
  if (!NON_TEXT_KEYS.has(key)) return false;
  return typeof value === 'string' || (Array.isArray(value) && value.every((v) => typeof v === 'string'));
}

/** The first «\d%» or «\d'\d» in a text, or null if there is none. */
export function rawTypography(text: string): string | null {
  return RAW.exec(text)?.[0] ?? null;
}

/** Calls fn for every text field below value, with its path ("roche.facts[1]"). */
export function forEachText(
  value: unknown,
  path: string,
  fn: (text: string, path: string) => void,
): void {
  if (typeof value === 'string') fn(value, path);
  else if (Array.isArray(value)) value.forEach((v, i) => forEachText(v, `${path}[${i}]`, fn));
  else if (value !== null && typeof value === 'object') {
    for (const [key, v] of Object.entries(value)) {
      if (!isCode(key, v)) forEachText(v, `${path}.${key}`, fn);
    }
  }
}

/** Copy of value with normalizeText applied to every text field; keys keep their order. */
export function normalizeTexts<T>(value: T): T {
  if (typeof value === 'string') return normalizeText(value) as T;
  if (Array.isArray(value)) return value.map((v: unknown) => normalizeTexts(v)) as T;
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [key, isCode(key, v) ? v : normalizeTexts(v)]),
    ) as T;
  }
  return value;
}

/** One changed text field: where, before, after. */
export interface TextChange {
  path: string;
  before: string;
  after: string;
}

/** The text fields that normalizeTexts would change; companies are named by their id. */
export function textChanges(companies: readonly unknown[], meta: unknown): TextChange[] {
  const out: TextChange[] = [];
  const collect = (value: unknown, path: string): void =>
    forEachText(value, path, (text, p) => {
      const after = normalizeText(text);
      if (after !== text) out.push({ path: p, before: text, after });
    });
  companies.forEach((c, i) => {
    const id = (c as { id?: unknown }).id;
    collect(c, typeof id === 'string' ? id : `companies[${i}]`);
  });
  collect(meta, 'meta');
  return out;
}
