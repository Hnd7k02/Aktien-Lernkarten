/**
 * What a card says about size (MASTER_PROMPT «Grössenbalken»): the scale of its deck, its anchors,
 * the comparison with the closest anchor, the rank and the date of a private valuation.
 * Pure functions over the data; the deck «all» uses one global scale (D-11).
 */
import { DECK_ANCHORS, SIZE_BAR } from '@/config';
import { COMPANIES, META, sizeUsdBn } from '@/lib/data';
import type { Company, DeckId, Meta } from '@/lib/data/types';
import { fmtNumber } from '@/lib/format';
import { makeScale, type ScaleKind, type SizeScale } from '@/lib/scale';

export type DeckChoice = DeckId | 'all';

/** Market caps and private valuations of a deck (or of all decks). */
export function deckValues(deck: DeckChoice, list: readonly Company[] = COMPANIES): number[] {
  return list
    .filter((c) => deck === 'all' || c.deck === deck)
    .map(sizeUsdBn)
    .filter((v): v is number => v !== null);
}

/** Scale of the size bar for a deck; «all» spans every company. */
export function deckScale(
  deck: DeckChoice,
  kind: ScaleKind,
  list: readonly Company[] = COMPANIES,
): SizeScale {
  return makeScale(deckValues(deck, list), kind);
}

/** The anchor companies of a card: those of its own deck, also in the deck «all» (D-11). */
export function anchorsFor(c: Company, list: readonly Company[] = COMPANIES): Company[] {
  return DECK_ANCHORS[c.deck]
    .map((id) => list.find((x) => x.id === id))
    .filter((x): x is Company => x !== undefined);
}

/** The anchor closest in size (log distance), never the company itself. */
export function closestAnchor(c: Company, anchors: readonly Company[]): Company | null {
  const size = sizeUsdBn(c);
  if (size === null) return null;
  let best: Company | null = null;
  let bestDist = Infinity;
  for (const a of anchors) {
    const v = sizeUsdBn(a);
    if (a.id === c.id || v === null) continue;
    const dist = Math.abs(Math.log(size / v));
    if (dist < bestDist) {
      best = a;
      bestDist = dist;
    }
  }
  return best;
}

/** Ratio as text: one decimal below 10, whole numbers from 10 ("1.9", "17", "2’190"). */
function ratioText(r: number): string {
  return r < 9.95 ? fmtNumber(r, { digits: 1 }).replace(/\.0$/, '') : fmtNumber(r);
}

/** "≈ 1.9× UBS", "≈ 1/17 von UBS" or "≈ so gross wie UBS". */
export function compareText(c: Company, anchor: Company): string | null {
  const size = sizeUsdBn(c);
  const ref = sizeUsdBn(anchor);
  if (size === null || ref === null) return null;
  const r = size / ref;
  const tol = SIZE_BAR.sameSizeTolerance;
  if (r >= 1 - tol && r < 1 + tol) return `≈ so gross wie ${anchor.name}`;
  if (r >= 1) return `≈ ${ratioText(r)}× ${anchor.name}`;
  return `≈ 1/${ratioText(1 / r)} von ${anchor.name}`;
}

/** "#5 von 50" for the ranking; null for private and KI-Bonus companies. */
export function rankText(c: Company, meta: Meta = META): string | null {
  return c.rank === null ? null : `#${c.rank} von ${meta.decks[c.deck].ranked}`;
}

/** "Zürich, Schweiz". */
export function placeText(c: Company, meta: Meta = META): string {
  return `${c.hq}, ${meta.countries[c.country] ?? c.country}`;
}

const MONTHS: [RegExp, string][] = [
  [/^jan/i, 'Jan.'],
  [/^feb/i, 'Feb.'],
  [/^mär/i, 'März'],
  [/^apr/i, 'Apr.'],
  [/^mai/i, 'Mai'],
  [/^jun/i, 'Juni'],
  [/^jul/i, 'Juli'],
  [/^aug/i, 'Aug.'],
  [/^sep/i, 'Sept.'],
  [/^okt/i, 'Okt.'],
  [/^nov/i, 'Nov.'],
  [/^dez/i, 'Dez.'],
];
const MONTH_YEAR =
  /(Januar|Jan\.|Februar|Feb\.|März|April|Apr\.|Mai|Juni|Juli|August|Aug\.|September|Sept\.|Oktober|Okt\.|November|Nov\.|Dezember|Dez\.)\s+(\d{4})/;

/** Date of a private valuation from its note: "Nov. 2026", or the year alone ("2023"). */
export function valuationDate(note: string): string | null {
  const m = MONTH_YEAR.exec(note);
  if (m) {
    const month = MONTHS.find(([re]) => re.test(m[1]!))?.[1] ?? m[1]!;
    return `${month} ${m[2]}`;
  }
  return /\b(\d{4})\b/.exec(note)?.[1] ?? null;
}

/** How a card shows size: market cap, private valuation (dashed) or only a revenue hint. */
export type SizeKind = 'listed' | 'valuation' | 'none';

export function sizeKind(c: Company): SizeKind {
  if (c.marketCapUsdBn !== null) return 'listed';
  return c.valuation !== null ? 'valuation' : 'none';
}
