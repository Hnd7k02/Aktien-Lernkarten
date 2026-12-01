/**
 * Übersicht (MASTER_PROMPT «Modi»): search and sort the companies of the selection.
 */
import { META, sizeUsdBn } from '@/lib/data';
import type { Company, Meta } from '@/lib/data/types';

export type SortKey = 'rank' | 'value' | 'name';

/** Lower case without accents: «Nestlé» and «nestle», «Zürich» and «zurich» match. */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

function haystack(c: Company, meta: Meta): string {
  return fold(
    [
      c.name,
      ...c.aliases,
      c.ticker,
      c.hq,
      meta.countries[c.country] ?? c.country,
      meta.sectors[c.sector] ?? c.sector,
      c.summary,
    ].join(' '),
  );
}

/** Companies whose name, alias, ticker, place, sector or description contain every word. */
export function search(list: readonly Company[], query: string, meta: Meta = META): Company[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...list];
  return list.filter((c) => {
    const h = haystack(c, meta);
    return words.every((w) => h.includes(w));
  });
}

/** Rank keeps the data order (deck, group, rank); value: biggest first, unknown last. */
export function sortCompanies(list: readonly Company[], key: SortKey): Company[] {
  const out = [...list];
  if (key === 'value') out.sort((a, b) => (sizeUsdBn(b) ?? -1) - (sizeUsdBn(a) ?? -1));
  if (key === 'name') out.sort((a, b) => a.name.localeCompare(b.name, 'de-CH'));
  return out;
}
