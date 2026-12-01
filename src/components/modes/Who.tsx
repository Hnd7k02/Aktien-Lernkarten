/**
 * «Wer bin ich?» (MASTER_PROMPT «Modi»): the description without the name, four names to choose
 * from. The answer moves the Leitner box of the company like a rating in the card mode (v1).
 */
import { useState } from 'preact/hooks';
import { QUIZ } from '@/config';
import { META, companyById, sizeUsdBn } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import { fmtUsdBn } from '@/lib/format';
import { redact, whoQuestion, type WhoQuestion } from '@/lib/modes/who';
import {
  EmptyMode,
  Feedback,
  OptionButton,
  ScoreLine,
  optionState,
  useAnswerKeys,
  type Score,
} from './parts';

interface Props {
  pool: readonly Company[];
  reference: readonly Company[];
  score: Score;
  onAnswer: (id: string, ok: boolean) => void;
  onOpen: (id: string) => void;
  onClearFilters: (() => void) | null;
  keysOn: boolean;
}

function sizeLine(c: Company): string {
  const v = sizeUsdBn(c);
  if (v === null) return c.revenueNote ?? '';
  return `${c.marketCapUsdBn === null ? 'Letzte Bewertung' : 'Börsenwert'} ${fmtUsdBn(v)}`;
}

export default function Who({
  pool,
  reference,
  score,
  onAnswer,
  onOpen,
  onClearFilters,
  keysOn,
}: Props) {
  const [recent, setRecent] = useState<string[]>([]);
  const [q, setQ] = useState<WhoQuestion | null>(() => whoQuestion(pool, reference, Math.random));
  const [pick, setPick] = useState<string | null>(null);

  const next = (): void => {
    const asked = q ? [q.id, ...recent].slice(0, QUIZ.recent) : recent;
    setRecent(asked);
    setQ(whoQuestion(pool, reference, Math.random, asked));
    setPick(null);
  };
  const choose = (id: string): void => {
    if (!q || pick) return;
    setPick(id);
    onAnswer(q.id, id === q.id);
  };
  useAnswerKeys(
    keysOn,
    q?.options.length ?? 0,
    (i) => q && choose(q.options[i]!),
    pick ? next : null,
  );

  if (!q) {
    return (
      <EmptyMode title="Keine Karten" onClear={onClearFilters}>
        Für «Wer bin ich?» braucht es mindestens eine Firma in der Auswahl.
      </EmptyMode>
    );
  }
  const c = companyById(q.id)!;
  const ok = pick === q.id;

  return (
    <section class="mode" aria-labelledby="who-q" data-deck={c.deck}>
      <ScoreLine
        items={[
          `Richtig ${score.right} von ${score.total}`,
          score.streak > 1 ? `Serie ${score.streak}` : null,
        ]}
      />
      <article class="card qcard">
        <p class="qtype" id="who-q">
          <span class="seg-dot" aria-hidden="true" />
          Wer bin ich? · {META.sectors[c.sector] ?? c.sector} ·{' '}
          {META.countries[c.country] ?? c.country}
        </p>
        <p class="what">{redact(c.summary, c)}</p>
        <ul class="facts">
          {c.facts.map((f) => (
            <li key={f}>{redact(f, c)}</li>
          ))}
        </ul>
        <p class="qsize">{sizeLine(c)}</p>
      </article>
      <div class="opts" role="group" aria-label="Wer ist es?">
        {q.options.map((id, i) => (
          <OptionButton
            key={id}
            n={i + 1}
            state={optionState(pick !== null, id === q.id, id === pick)}
            onClick={() => choose(id)}
          >
            {companyById(id)?.name}
          </OptionButton>
        ))}
      </div>
      {pick && (
        <Feedback ok={ok} onNext={next} onCard={() => onOpen(c.id)}>
          {ok ? `Richtig: ${c.name}.` : `Leider nein, gesucht war ${c.name}.`}
        </Feedback>
      )}
    </section>
  );
}
