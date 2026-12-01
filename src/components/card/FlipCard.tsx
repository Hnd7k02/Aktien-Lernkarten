/**
 * A company card with front and back, each with its own height, turned as a 3D flip (spring).
 * The visible face is in the flow and sets the height (MASTER_PROMPT, point 4). The first turn
 * reveals the back: the figures roll up, the size marker glides to its place.
 */
import { useRef } from 'preact/hooks';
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
}

export default function FlipCard({ company, deck, scaleKind, flipped, onFlip }: Props) {
  // Once turned, the back stays revealed: turning again does not replay the figures.
  const seen = useRef(flipped);
  if (flipped) seen.current = true;

  return (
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
            // Tapping the back turns the card again, except on a link or button.
            if (!(e.target as HTMLElement).closest('a, button')) onFlip();
          }}
        >
          <CardBack
            company={company}
            deck={deck}
            scaleKind={scaleKind}
            onFlip={onFlip}
            revealed={seen.current}
          />
        </div>
      </div>
    </div>
  );
}
