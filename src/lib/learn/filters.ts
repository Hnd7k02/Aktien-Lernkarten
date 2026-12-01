/**
 * Which cards a round, a quiz or the overview uses (MASTER_PROMPT «Filter»): deck, sector, group,
 * only KI, only gaps. «Nur Lücken» takes Leitner boxes 1 and 2 (feedback 1).
 */
import type { Company, DeckId, GroupId } from '@/lib/data/types';
import { boxOf, type Progress } from './round';

export type DeckChoice = DeckId | 'all';

export interface Filters {
  sector: string;
  group: GroupId | 'all';
  onlyAi: boolean;
  onlyGaps: boolean;
}

export const NO_FILTERS: Filters = { sector: 'all', group: 'all', onlyAi: false, onlyGaps: false };

export function filtersActive(f: Filters): boolean {
  return f.sector !== 'all' || f.group !== 'all' || f.onlyAi || f.onlyGaps;
}

/** A card is a gap when it is in box 1 or 2: seen, but not yet known twice in a row. */
export function isGap(progress: Progress, id: string): boolean {
  const box = boxOf(progress, id);
  return box === 1 || box === 2;
}

export function matches(c: Company, deck: DeckChoice, f: Filters, progress: Progress): boolean {
  return (
    (deck === 'all' || c.deck === deck) &&
    (f.group === 'all' || c.group === f.group) &&
    (f.sector === 'all' || c.sector === f.sector) &&
    (!f.onlyAi || c.ai !== null) &&
    (!f.onlyGaps || isGap(progress, c.id))
  );
}

export function pool(
  list: readonly Company[],
  deck: DeckChoice,
  f: Filters,
  progress: Progress,
): Company[] {
  return list.filter((c) => matches(c, deck, f, progress));
}

/** Signature of deck and filters: a round belongs to one selection. */
export function roundKey(deck: DeckChoice, f: Filters): string {
  return [deck, f.sector, f.group, f.onlyAi ? 'ai' : '-', f.onlyGaps ? 'gaps' : '-'].join('|');
}
