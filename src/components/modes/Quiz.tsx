/**
 * Quiz (MASTER_PROMPT «Modi»): «Was macht …?», KI role, size, headquarters or country; four
 * answers, then what the company does.
 */
import { useState } from 'preact/hooks';
import { QUIZ } from '@/config';
import { META, companyById } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import { quizQuestion, type QuizQuestion } from '@/lib/modes/quiz';
import { nameClass } from '../card/CardFace';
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
  onAnswer: (ok: boolean) => void;
  onOpen: (id: string) => void;
  onClearFilters: (() => void) | null;
  keysOn: boolean;
}

export default function Quiz({
  pool,
  reference,
  score,
  onAnswer,
  onOpen,
  onClearFilters,
  keysOn,
}: Props) {
  const [recent, setRecent] = useState<string[]>([]);
  const [q, setQ] = useState<QuizQuestion | null>(() => quizQuestion(pool, reference, Math.random));
  const [pick, setPick] = useState<number | null>(null);

  const next = (): void => {
    const asked = q ? [q.id, ...recent].slice(0, QUIZ.recent) : recent;
    setRecent(asked);
    setQ(quizQuestion(pool, reference, Math.random, asked));
    setPick(null);
  };
  const choose = (i: number): void => {
    if (!q || pick !== null) return;
    setPick(i);
    onAnswer(q.options[i]!.correct);
  };
  useAnswerKeys(keysOn, q?.options.length ?? 0, choose, pick !== null ? next : null);

  if (!q) {
    return (
      <EmptyMode title="Keine Fragen" onClear={onClearFilters}>
        Für diese Auswahl gibt es keine Firmen.
      </EmptyMode>
    );
  }
  const c = companyById(q.id)!;
  const ok = pick !== null && q.options[pick]!.correct;

  return (
    <section class="mode" aria-labelledby="quiz-q" data-deck={c.deck}>
      <ScoreLine
        items={[
          `Richtig ${score.right} von ${score.total}`,
          `${META.decks[c.deck].label} · ${META.sectors[c.sector] ?? c.sector}`,
        ]}
      />
      <article class="card qcard">
        <p class="qtype" id="quiz-q">
          {q.prompt}
        </p>
        <h2 class={nameClass(c.name)}>{c.name}</h2>
        <p class="card-ticker">{c.ticker}</p>
      </article>
      <div
        class={`opts${q.kind === 'what' ? ' is-long' : ''}`}
        role="group"
        aria-labelledby="quiz-q"
      >
        {q.options.map((o, i) => (
          <OptionButton
            key={o.label}
            n={i + 1}
            state={optionState(pick !== null, o.correct, i === pick)}
            onClick={() => choose(i)}
          >
            {o.label}
          </OptionButton>
        ))}
      </div>
      {pick !== null && (
        <Feedback ok={ok} onNext={next} onCard={() => onOpen(c.id)}>
          {ok ? 'Richtig.' : 'Nicht ganz.'} {c.summary}
        </Feedback>
      )}
    </section>
  );
}
