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

/** Swiping the card stack (D-21). Distances in px, speeds in px/s, springs in 1/s² and 1/s. */
export const SWIPE = {
  /** A card counts as swiped from this share of the card width … */
  distance: 0.3,
  /** … or when it is flicked at least this fast, over at least `minFlickPx`. */
  velocity: 550,
  minFlickPx: 24,
  /** Pointer samples for the speed: the last 100 ms. */
  velocityWindowMs: 100,
  /** A drag starts after this many px; more vertical than horizontal means scrolling. */
  slopPx: 8,
  /** Tilt: 16° per card width, at most 12°. */
  tiltPerWidthDeg: 16,
  maxTiltDeg: 12,
  /** Springing back and settling: slightly underdamped (damping ratio ≈ 0.78). */
  spring: { stiffness: 420, damping: 32 },
  /** A card that leaves: at least 1’600 px/s, accelerating with 4’000 px/s². */
  flySpeed: 1600,
  flyAccel: 4000,
  /** The card behind lies 12 px lower and at 94 %. */
  peekOffsetPx: 12,
  peekScale: 0.94,
};

/** Quiz modes (D-22). */
export const DUEL = {
  /** «Grösser?» pairs differ by at least 1.2× and at most 40× (v1). */
  minRatio: 1.2,
  maxRatio: 40,
};
export const QUIZ = {
  /** Wrong size answers: these multiples of the real value, between 1 Mrd. and 9 Bio. (v1). */
  sizeFactors: [0.1, 0.2, 0.33, 3, 5, 10],
  sizeRange: [1, 9000] as [number, number],
  /** A company asked in the last n questions is not asked again while others are left. */
  recent: 8,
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
