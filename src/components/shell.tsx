/**
 * Shell components: deck switch (segmented control), progress of the round, rating bar, tab bar.
 */
import { META } from '@/lib/data';
import { DECK_IDS } from '@/lib/data/types';
import type { DeckChoice } from '@/lib/size';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCards,
  IconChain,
  IconCompare,
  IconFilter,
  IconOverview,
  IconQuiz,
  IconUndo,
  IconWho,
} from './icons';

export const DECK_CHOICES: readonly DeckChoice[] = [...DECK_IDS, 'all'];

export function deckLabel(deck: DeckChoice): string {
  return deck === 'all' ? 'Alle' : META.decks[deck].label;
}

export function DeckSwitch({
  deck,
  onChange,
}: {
  deck: DeckChoice;
  onChange: (deck: DeckChoice) => void;
}) {
  return (
    <div class="seg" role="group" aria-label="Deck">
      {DECK_CHOICES.map((d) => (
        <button
          type="button"
          key={d}
          data-deck={d}
          aria-pressed={d === deck}
          onClick={() => onChange(d)}
        >
          <span class="seg-dot" aria-hidden="true" />
          {deckLabel(d)}
        </button>
      ))}
    </div>
  );
}

export function FilterButton({ active, onClick }: { active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      class="icon-btn"
      aria-label={active ? 'Filter und Einstellungen (Filter aktiv)' : 'Filter und Einstellungen'}
      onClick={onClick}
    >
      <IconFilter size={20} />
      {active && <span class="dot-badge" aria-hidden="true" />}
    </button>
  );
}

/** Segmented progress of the pass: gewusst, nochmal, offen, and «25 / 54» (never grows). */
export function ProgressBar({
  known,
  again,
  total,
  done,
  label,
}: {
  known: number;
  again: number;
  total: number;
  done: number;
  /** «Wiederholung» or «Blättern»; null in a normal round. */
  label: string | null;
}) {
  const open = Math.max(0, total - known - again);
  return (
    <div
      class="progress"
      role="img"
      aria-label={`${label ?? 'Runde'}: ${done} von ${total} Karten; ${known} gewusst, ${again} nochmal, ${open} offen`}
    >
      <div class="progress-bar">
        <span class="is-known" style={{ flexGrow: known }} />
        <span class="is-again" style={{ flexGrow: again }} />
        <span class="is-open" style={{ flexGrow: open }} />
      </div>
      {label && <span class="progress-label">{label}</span>}
      <span class="progress-count">
        {done}
        <span class="of"> / {total}</span>
      </span>
    </div>
  );
}

export function RatingBar({
  onAgain,
  onKnown,
  onUndo,
  canUndo,
  canAgain = true,
  browseOnly,
}: {
  onAgain: () => void;
  onKnown: () => void;
  onUndo: () => void;
  canUndo: boolean;
  /** While browsing, «Zurück» on the first card has nowhere to go. */
  canAgain?: boolean;
  browseOnly: boolean;
}) {
  return (
    <div class="rating">
      <div class="rating-inner">
        <button
          type="button"
          class="icon-btn"
          aria-label="Rückgängig: letzte Karte zurück"
          disabled={!canUndo}
          onClick={onUndo}
        >
          <IconUndo size={20} />
        </button>
        <button type="button" class="rate rate-again" onClick={onAgain} disabled={!canAgain}>
          <IconArrowLeft size={18} />
          {browseOnly ? 'Zurück' : 'Nochmal'}
        </button>
        <button type="button" class="rate rate-known" onClick={onKnown}>
          {browseOnly ? 'Weiter' : 'Gewusst'}
          <IconArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}

export type Mode = 'cards' | 'who' | 'duel' | 'quiz' | 'overview' | 'chain';

export const MODES: readonly { id: Mode; label: string; title: string; Icon: typeof IconCards }[] =
  [
    { id: 'cards', label: 'Karten', title: 'Karten', Icon: IconCards },
    { id: 'who', label: 'Wer?', title: 'Wer bin ich?', Icon: IconWho },
    { id: 'duel', label: 'Grösser?', title: 'Grösser?', Icon: IconCompare },
    { id: 'quiz', label: 'Quiz', title: 'Quiz', Icon: IconQuiz },
    { id: 'overview', label: 'Übersicht', title: 'Übersicht', Icon: IconOverview },
    { id: 'chain', label: 'KI-Kette', title: 'KI-Kette', Icon: IconChain },
  ];

export function TabBar({
  mode,
  onChange,
  inert = false,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
  /** Behind an open sheet. */
  inert?: boolean;
}) {
  return (
    <nav class="tabbar glass" aria-label="Modi" inert={inert}>
      <div class="tabbar-inner">
        {MODES.map(({ id, label, title, Icon }) => (
          <button
            type="button"
            key={id}
            class="tab"
            aria-current={id === mode ? 'page' : undefined}
            aria-label={label === title ? undefined : `${label} (${title})`}
            onClick={() => onChange(id)}
          >
            <Icon size={23} />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
