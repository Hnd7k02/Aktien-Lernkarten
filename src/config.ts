/**
 * Every choice that should stay easy to change lives here (CLAUDE.md, «Arbeitsweise»).
 * Each entry names the decision in DECISIONS.md that explains it.
 */
import type { DeckId } from '@/lib/data/types';

/**
 * Size anchors per deck: the size bar marks them, and every card compares itself with them
 * (D-11). In the deck «Alle», a card uses the anchors of its own deck.
 */
export const DECK_ANCHORS: Readonly<Record<DeckId, readonly string[]>> = {
  ch: ['ubs', 'nestle'],
  us: ['apple', 'jpm'],
  world: ['tsmc', 'hsbc'],
};
