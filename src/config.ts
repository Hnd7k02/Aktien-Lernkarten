/**
 * Every choice that should stay easy to change lives here (CLAUDE.md, «Arbeitsweise»).
 * Each entry names the decision in DECISIONS.md that explains it.
 */
import { fmtDate } from '@/lib/format';
import type { DeckId } from '@/lib/data/types';
import type { UpdateConfig } from '@/lib/data/update';

/**
 * Size anchors per deck: the size bar marks them, and every card compares itself with them
 * (D-11). In the deck «Alle», a card uses the anchors of its own deck.
 */
export const DECK_ANCHORS: Readonly<Record<DeckId, readonly string[]>> = {
  ch: ['ubs', 'nestle'],
  us: ['apple', 'jpm'],
  world: ['tsmc', 'hsbc'],
};

/** Size bar and comparison on the card back (D-18). */
export const SIZE_BAR = {
  /** Scale when the app starts; the sheet switches between log and linear. */
  defaultScale: 'log' as 'log' | 'linear',
  /** Within ±5 % the card says «≈ so gross wie UBS» instead of a factor. */
  sameSizeTolerance: 0.05,
};

/** Settings of `npm run data:update` (D-10). */
export const DATA_UPDATE: UpdateConfig = {
  columns: {
    name: ['name', 'company', 'firma'],
    symbol: ['symbol', 'ticker'],
    marketCap: ['marketcap', 'market cap', 'market_cap', 'marketcap (usd)', 'market cap (usd)'],
    country: ['country', 'land'],
  },
  // Fixed CSV symbol per company id, for the few that neither ticker nor name find.
  // Filled after the first real run; e.g. { tencent: 'TCEHY' }.
  symbols: {},
  // Exchange in our ticker field → symbol suffix on companiesmarketcap.com (Yahoo style).
  exchangeSuffix: {
    NYSE: '',
    Nasdaq: '',
    SIX: '.SW',
    London: '.L',
    Paris: '.PA',
    Amsterdam: '.AS',
    Brüssel: '.BR',
    Xetra: '.DE',
    Madrid: '.MC',
    Stockholm: '.ST',
    Kopenhagen: '.CO',
    Athen: '.AT',
    Tokio: '.T',
    HKEX: '.HK',
    HK: '.HK',
    Shanghai: '.SS',
    'Shanghai STAR': '.SS',
    Shenzhen: '.SZ',
    Taiwan: '.TW',
    KRX: '.KS',
    Tadawul: '.SR',
    NSE: '.NS',
    ASX: '.AX',
    Toronto: '.TO',
    TSX: '.TO',
  },
  countryDeck: {
    switzerland: 'ch',
    schweiz: 'ch',
    'united states': 'us',
    'united states of america': 'us',
    usa: 'us',
  },
  excluded: [
    {
      name: 'TE Connectivity',
      symbol: 'TEL',
      reason: 'Sitz seit 2024 Irland (meta.decks.ch.definition)',
    },
  ],
  maxJumpFactor: 3,
  asOfNote: (asOf) =>
    `Börsenwerte von companiesmarketcap.com, CSV-Export vom ${fmtDate(asOf)}, in Mrd. USD. Ranglisten schwanken täglich.`,
  fxNote: (usdChf, asOf) => `USD/CHF am ${fmtDate(asOf)} (Franken bei rund ${usdChf})`,
};
