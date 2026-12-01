/**
 * Types of the input data in data/companies.json and data/meta.json (schema: data/README.md).
 * Sectors, countries, AI stations and sources are keys defined in meta.json, so they stay strings
 * here; validateData() checks that every key exists (DECISIONS D-08, D-09).
 */

export const DECK_IDS = ['ch', 'us', 'world'] as const;
export type DeckId = (typeof DECK_IDS)[number];

export const GROUP_IDS = ['ranked', 'private', 'aiBonus'] as const;
export type GroupId = (typeof GROUP_IDS)[number];

/** Last valuation of a private company; `note` names occasion and date. */
export interface Valuation {
  usdBn: number;
  note: string;
}

/** Place in the AI chain: stations from meta.aiChain, the first one is the main role. */
export interface AiRole {
  stations: string[];
  role: string;
}

export interface Company {
  /** Unique and stable (key of the learning progress). */
  id: string;
  deck: DeckId;
  group: GroupId;
  /** Rank by market cap within the deck; only for group `ranked`, gapless 1…n. */
  rank: number | null;
  name: string;
  /** Further names; redacted in «Wer bin ich?». */
  aliases: string[];
  /** Ticker · exchange, «nicht kotiert» for private companies. */
  ticker: string;
  hq: string;
  /** ISO code, name in meta.countries. */
  country: string;
  /** Key of meta.sectors. */
  sector: string;
  /** Market cap in billions of USD (listed companies). */
  marketCapUsdBn: number | null;
  valuation: Valuation | null;
  /** Only for private companies without a valuation. */
  revenueNote: string | null;
  badge: string | null;
  listingNote: string | null;
  summary: string;
  facts: string[];
  ai: AiRole | null;
  mnemonic: string | null;
  /** Ids of meta.sources for valuations and 2026 events. */
  sources: string[];
}

export interface DeckMeta {
  label: string;
  /** Number of companies in the ranking of this deck. */
  ranked: number;
  definition: string;
}

export interface AiStation {
  id: string;
  title: string;
  description: string;
}

export interface Source {
  id: string;
  title: string;
  url: string;
}

export interface Meta {
  /** Date of the market caps, ISO "YYYY-MM-DD". */
  asOf: string;
  asOfNote: string;
  fx: { usdChf: number; note: string };
  decks: Record<DeckId, DeckMeta>;
  groups: Record<GroupId, string>;
  sectors: Record<string, string>;
  countries: Record<string, string>;
  aiChain: AiStation[];
  sources: Source[];
}
