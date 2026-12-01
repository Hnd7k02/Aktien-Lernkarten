/**
 * End of a pass (MASTER_PROMPT, feedback 1): the result, the repetition stack for the «Nochmal»
 * cards («12 Karten nochmal üben?») or a new round, and the Leitner boxes of the deck.
 */
import { COMPANIES } from '@/lib/data';
import { fmtNumber } from '@/lib/format';
import type { DeckChoice } from '@/lib/learn/filters';
import { againIds, boxOf, tally, type Progress, type Round } from '@/lib/learn/round';
import { IconUndo } from './icons';

interface Props {
  round: Round;
  /** Cards of the current selection (deck and filters). */
  poolSize: number;
  progress: Progress;
  deck: DeckChoice;
  filtersOn: boolean;
  browseOnly: boolean;
  onRepeat: () => void;
  onNewRound: () => void;
  onUndo: (() => void) | null;
  onClearFilters: () => void;
}

const n = (x: number): string => fmtNumber(x);

export default function RoundEnd(p: Props) {
  if (p.round.pass.ids.length === 0) {
    return (
      <section class="card round-end" aria-labelledby="end-title">
        <h2 id="end-title">Keine Karten</h2>
        <p>
          Für diese Auswahl gibt es keine Firmen. «Nur Lücken» zeigt Karten aus Box 1 und 2: erst
          nach einer Runde gibt es welche.
        </p>
        {p.filtersOn && (
          <button type="button" class="btn btn-dark" onClick={p.onClearFilters}>
            Filter zurücksetzen
          </button>
        )}
      </section>
    );
  }

  const t = tally(p.round);
  const again = againIds(p.round).length;
  const isRepetition = p.round.pass.index > 0;
  const ids = COMPANIES.filter((c) => p.deck === 'all' || c.deck === p.deck).map((c) => c.id);
  const boxes = [3, 2, 1, 0].map((b) => ids.filter((id) => boxOf(p.progress, id) === b).length);

  return (
    <section class="card round-end" aria-labelledby="end-title">
      <h2 id="end-title">{isRepetition ? 'Wiederholung geschafft' : 'Runde geschafft'}</h2>
      {p.browseOnly ? (
        <p>Alle {n(t.total)} Karten durchgeblättert, ohne Bewertung.</p>
      ) : (
        <p class="round-score">
          <span class="known">{n(t.known)} gewusst</span>
          <span class="again">{n(t.again)} nochmal</span>
        </p>
      )}
      {again > 0 && !p.browseOnly ? (
        <>
          <p class="round-ask">
            {again === 1 ? '1 Karte nochmal üben?' : `${n(again)} Karten nochmal üben?`}
          </p>
          <div class="round-actions">
            <button type="button" class="btn btn-dark btn-block" onClick={p.onRepeat}>
              Nochmal üben
            </button>
            <button type="button" class="btn btn-light btn-block" onClick={p.onNewRound}>
              Neue Runde mit {n(p.poolSize)} Karten
            </button>
          </div>
        </>
      ) : (
        <div class="round-actions">
          <button type="button" class="btn btn-dark btn-block" onClick={p.onNewRound}>
            Neue Runde mit {n(p.poolSize)} Karten
          </button>
        </div>
      )}
      <div class="round-boxes" aria-label="Lernstand im Deck">
        <span class="block-label">Lernstand im Deck</span>
        <ul>
          <li>
            <b>{n(boxes[0]!)}</b> sitzen <small>Box 3</small>
          </li>
          <li>
            <b>{n(boxes[1]!)}</b> fast <small>Box 2</small>
          </li>
          <li>
            <b>{n(boxes[2]!)}</b> Lücken <small>Box 1</small>
          </li>
          <li>
            <b>{n(boxes[3]!)}</b> neu
          </li>
        </ul>
      </div>
      {p.onUndo && (
        <button type="button" class="card-hint round-undo" onClick={p.onUndo}>
          <IconUndo size={16} />
          Letzte Bewertung zurücknehmen
        </button>
      )}
    </section>
  );
}
