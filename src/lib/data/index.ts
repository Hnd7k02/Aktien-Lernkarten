/**
 * Typed access to the input data. The JSON files are bundled at build time; the browser gets them
 * without a runtime check, tests/unit/data.test.ts checks them instead (DECISIONS D-08).
 */
import companiesJson from '../../../data/companies.json';
import metaJson from '../../../data/meta.json';
import type { Company, DeckId, Meta } from './types';

export const COMPANIES: readonly Company[] = companiesJson as Company[];
export const META: Meta = metaJson as Meta;

const BY_ID: ReadonlyMap<string, Company> = new Map(COMPANIES.map((c) => [c.id, c]));

export function companyById(id: string): Company | undefined {
  return BY_ID.get(id);
}

/** Companies of one deck, or of all decks, in file order (deck, group, rank). */
export function companiesOf(deck: DeckId | 'all', list: readonly Company[] = COMPANIES): Company[] {
  return list.filter((c) => deck === 'all' || c.deck === deck);
}

/** Market cap, or the last valuation of a private company; null if neither is known. */
export function sizeUsdBn(c: Company): number | null {
  return c.marketCapUsdBn ?? c.valuation?.usdBn ?? null;
}
