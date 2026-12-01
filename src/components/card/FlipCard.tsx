/**
 * A card in the stack: front and back with their own height, turned as a 3D flip (spring).
 * The visible face is in the flow and sets the height (MASTER_PROMPT, point 4); the next card
 * peeks out behind it.
 */
import type { Company } from '@/lib/data/types';
import type { ScaleKind } from '@/lib/scale';
import type { DeckChoice } from '@/lib/size';
import { CardBack, CardFront } from './CardFace';

interface Props {
  company: Company;
  deck: DeckChoice;
  scaleKind: ScaleKind;
  flipped: boolean;
  onFlip: () => void;
  /** Whether another card lies behind this one. */
  hasNext: boolean;
}

export default function FlipCard({ company, deck, scaleKind, flipped, onFlip, hasNext }: Props) {
  return (
    <div class="stack" data-deck={company.deck}>
      {hasNext && <div class="stack-peek" aria-hidden="true" />}
      <div class="flip" data-flipped={String(flipped)}>
        <div class="flip-inner">
          {/* The whole face reacts to a tap; keyboard users use the button inside the face. */}
          <div
            class="face face-front"
            inert={flipped}
            onClick={(e) => {
              if (!(e.target as HTMLElement).closest('a, button')) onFlip();
            }}
          >
            <CardFront company={company} onFlip={onFlip} />
          </div>
          <div
            class="face face-back"
            inert={!flipped}
            onClick={(e) => {
              // Tapping the back turns the card again, except on a link.
              if (!(e.target as HTMLElement).closest('a, button')) onFlip();
            }}
          >
            <CardBack company={company} deck={deck} scaleKind={scaleKind} onFlip={onFlip} />
          </div>
        </div>
      </div>
    </div>
  );
}
