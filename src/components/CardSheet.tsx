/**
 * A company card in a sheet, opened from the quiz modes, the overview, the treemap and the
 * KI-Kette («Tippen öffnet die Karte»). The back turns up as on the stack: figures roll, the
 * marker glides.
 */
import { useEffect, useState } from 'preact/hooks';
import type { Company } from '@/lib/data/types';
import type { ScaleKind } from '@/lib/scale';
import type { DeckChoice } from '@/lib/size';
import { afterFirstPaint } from './card/animate';
import { CardBack } from './card/CardFace';
import Sheet from './Sheet';

interface Props {
  company: Company;
  deck: DeckChoice;
  scaleKind: ScaleKind;
  onClose: () => void;
}

export default function CardSheet({ company, deck, scaleKind, onClose }: Props) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => afterFirstPaint(() => setRevealed(true)), []);

  return (
    <Sheet title={`Karte: ${company.name}`} hideTitle onClose={onClose} class="sheet-card">
      <div data-deck={company.deck}>
        <CardBack company={company} deck={deck} scaleKind={scaleKind} revealed={revealed} />
      </div>
    </Sheet>
  );
}
