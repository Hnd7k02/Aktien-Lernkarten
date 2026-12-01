/**
 * «Wer bin ich?» (MASTER_PROMPT «Modi», v1): the description of a company with its names
 * blacked out, four names to choose from. Distractors come from the same deck, from the same
 * sector first.
 */
import type { Company } from '@/lib/data/types';
import { pickFresh, pickOthers, shuffle, type Random } from './random';

export const REDACTED = '▇▇▇';

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Text with the name and every alias of the company replaced by ▇▇▇, longest first. Whole words
 * only, also in the genitive («Roches»); short codes such as «ST» or «On» only in exactly that
 * spelling, so «Chiphersteller» and «on» stay as they are.
 */
export function redact(text: string, c: Company): string {
  const names = [c.name, ...c.aliases].filter((n) => n.trim().length > 0);
  names.sort((a, b) => b.length - a.length);
  let out = text;
  for (const n of names) {
    const flags = n.length <= 3 ? 'gu' : 'giu';
    const word = `(?<![\\p{L}\\p{N}])${escapeRe(n)}(?:s|’s|'s)?(?![\\p{L}\\p{N}])`;
    out = out.replace(new RegExp(word, flags), REDACTED);
  }
  return out;
}

export interface WhoQuestion {
  id: string;
  /** Four company ids in display order, the answer among them. */
  options: string[];
}

/**
 * A question for a company of `pool`; the other three names come from `reference` (the deck).
 * Null when the pool is empty or the deck has fewer than four companies.
 */
export function whoQuestion(
  pool: readonly Company[],
  reference: readonly Company[],
  random: Random,
  recent: readonly string[] = [],
): WhoQuestion | null {
  const c = pickFresh(pool, recent, random);
  if (!c) return null;
  const others = pickOthers(c, reference, 3, (x) => x.sector === c.sector, random);
  if (others.length < 3) return null;
  return { id: c.id, options: shuffle([c, ...others], random).map((x) => x.id) };
}
