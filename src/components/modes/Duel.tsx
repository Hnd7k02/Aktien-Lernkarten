/**
 * «Grösser?» (MASTER_PROMPT «Modi»): which of two companies is worth more? A series and a record
 * (kept in the learning state). The values roll up and two bars show the proportions.
 */
import { useState } from 'preact/hooks';
import { QUIZ } from '@/config';
import { META, companyById, sizeUsdBn } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import { fmtUsdBn } from '@/lib/format';
import { duelPair, duelText, duelWinner, type DuelPair } from '@/lib/modes/duel';
import { DeckBadge } from '../card/CardFace';
import Ticker from '../card/Ticker';
import { EmptyMode, Feedback, ScoreLine, useAnswerKeys } from './parts';
import { placeText } from '@/lib/size';

interface Props {
  pool: readonly Company[];
  streak: number;
  best: number;
  onAnswer: (ok: boolean) => void;
  onOpen: (id: string) => void;
  onClearFilters: (() => void) | null;
  keysOn: boolean;
}

export default function Duel({
  pool,
  streak,
  best,
  onAnswer,
  onOpen,
  onClearFilters,
  keysOn,
}: Props) {
  const [recent, setRecent] = useState<string[]>([]);
  const [pair, setPair] = useState<DuelPair | null>(() => duelPair(pool, Math.random));
  const [pick, setPick] = useState<string | null>(null);

  const next = (): void => {
    const asked = pair ? [...pair.ids, ...recent].slice(0, QUIZ.recent) : recent;
    setRecent(asked);
    setPair(duelPair(pool, Math.random, asked));
    setPick(null);
  };
  const companies = pair ? pair.ids.map((id) => companyById(id)!) : [];
  const choose = (id: string): void => {
    if (!pair || pick) return;
    const [a, b] = companies as [Company, Company];
    setPick(id);
    onAnswer(duelWinner(a, b).id === id);
  };
  useAnswerKeys(keysOn, 2, (i) => pair && choose(pair.ids[i]!), pick ? next : null);

  if (!pair) {
    return (
      <EmptyMode title="Zu wenige Firmen" onClear={onClearFilters}>
        Für «Grösser?» braucht es mindestens zwei Firmen mit Börsenwert oder Bewertung.
      </EmptyMode>
    );
  }
  const [a, b] = companies as [Company, Company];
  const win = duelWinner(a, b);
  const lose = win === a ? b : a;
  const max = Math.max(sizeUsdBn(a)!, sizeUsdBn(b)!);
  const ok = pick === win.id;

  return (
    <section class="mode" aria-labelledby="duel-q">
      <ScoreLine items={[`Serie ${streak}`, `Rekord ${best}`]} />
      <h2 class="mode-q" id="duel-q">
        Wer ist mehr wert?
      </h2>
      <div class="duel" role="group" aria-labelledby="duel-q">
        {companies.map((c, i) => {
          const v = sizeUsdBn(c)!;
          const state = !pick ? '' : c === win ? ' is-win' : ' is-lose';
          return (
            <button
              type="button"
              key={c.id}
              class={`duel-tile${state}`}
              data-deck={c.deck}
              // After the answer, a tile opens its card.
              onClick={() => (pick ? onOpen(c.id) : choose(c.id))}
            >
              <kbd aria-hidden="true">{i + 1}</kbd>
              {/* Without the rank: it would give the answer away. */}
              <DeckBadge company={c} detail={false} />
              <span class="duel-name">{c.name}</span>
              <span class="duel-meta">
                {placeText(c)} · {META.sectors[c.sector] ?? c.sector}
              </span>
              <span class="duel-value">
                {pick ? <Ticker text={fmtUsdBn(v)} run roll /> : <span aria-hidden="true">?</span>}
                {!pick && <span class="sr-only">Wert verdeckt</span>}
              </span>
              {pick && (
                <>
                  <span class="sr-only">, Karte öffnen</span>
                  <span class="duel-kind">
                    {c.marketCapUsdBn === null ? 'Letzte Bewertung' : 'Börsenwert'}
                  </span>
                  <span class="duel-bar" aria-hidden="true">
                    <i style={{ width: `${Math.max(1.5, (v / max) * 100)}%` }} />
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
      {pick ? (
        <Feedback ok={ok} onNext={next}>
          {ok ? 'Richtig.' : 'Falsch.'} {duelText(win, lose)}
        </Feedback>
      ) : (
        <p class="mode-note">Börsenwert oder letzte Bewertung (private Firmen), in USD.</p>
      )}
    </section>
  );
}
