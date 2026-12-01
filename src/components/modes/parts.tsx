/**
 * Pieces shared by the quiz modes: score line, answer buttons, feedback, empty state, keys.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

export interface Score {
  right: number;
  total: number;
  streak: number;
}

export const NO_SCORE: Score = { right: 0, total: 0, streak: 0 };

export function scored(s: Score, ok: boolean): Score {
  return {
    right: s.right + (ok ? 1 : 0),
    total: s.total + 1,
    streak: ok ? s.streak + 1 : 0,
  };
}

export function ScoreLine({ items }: { items: (string | null)[] }) {
  return (
    <p class="score-line">
      {items
        .filter((x): x is string => x !== null)
        .map((x) => (
          <span key={x}>{x}</span>
        ))}
    </p>
  );
}

/** State of an answer button after the answer: right, the wrong pick, or neither. */
export type OptionState = 'open' | 'right' | 'wrong' | 'other';

export function optionState(answered: boolean, correct: boolean, picked: boolean): OptionState {
  if (!answered) return 'open';
  if (correct) return 'right';
  return picked ? 'wrong' : 'other';
}

export function OptionButton({
  n,
  state,
  onClick,
  children,
}: {
  n: number;
  state: OptionState;
  onClick: () => void;
  children: ComponentChildren;
}) {
  return (
    <button type="button" class={`opt is-${state}`} disabled={state !== 'open'} onClick={onClick}>
      <kbd aria-hidden="true">{n}</kbd>
      <span class="opt-text">{children}</span>
      {state === 'right' && <span class="sr-only"> (richtig)</span>}
      {state === 'wrong' && <span class="sr-only"> (deine Antwort, falsch)</span>}
    </button>
  );
}

/** Result of an answer with the next steps; the first action gets the focus. */
export function Feedback({
  ok,
  children,
  onNext,
  onCard,
}: {
  ok: boolean;
  children: ComponentChildren;
  onNext: () => void;
  onCard?: () => void;
}) {
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => next.current?.focus({ preventScroll: true }), []);
  return (
    <div class={`feedback ${ok ? 'is-ok' : 'is-no'}`}>
      <p>{children}</p>
      <div class="feedback-actions">
        {onCard && (
          <button type="button" class="btn btn-light" onClick={onCard}>
            Karte ansehen
          </button>
        )}
        <button type="button" class="btn btn-dark" ref={next} onClick={onNext}>
          Weiter
        </button>
      </div>
    </div>
  );
}

export function EmptyMode({
  title,
  children,
  onClear,
}: {
  title: string;
  children: ComponentChildren;
  onClear?: (() => void) | null;
}) {
  return (
    <section class="card mode-empty" aria-labelledby="mode-empty-title">
      <h2 id="mode-empty-title">{title}</h2>
      <p>{children}</p>
      {onClear && (
        <button type="button" class="btn btn-dark" onClick={onClear}>
          Filter zurücksetzen
        </button>
      )}
    </section>
  );
}

/**
 * Keys of the quiz modes (as in v1): 1–4 answer, Enter or → goes on. Only while `active` (no
 * sheet open) and not while typing in a field.
 */
export function useAnswerKeys(
  active: boolean,
  count: number,
  onPick: (i: number) => void,
  onNext: (() => void) | null,
): void {
  const latest = useRef({ active, count, onPick, onNext });
  latest.current = { active, count, onPick, onNext };
  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      const { active: on, count: n, onPick: pick, onNext: next } = latest.current;
      if (!on || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target instanceof Element ? e.target : null;
      if (t?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const digit = Number(e.key);
      if (Number.isInteger(digit) && digit >= 1 && digit <= n && !next) {
        e.preventDefault();
        pick(digit - 1);
      } else if (
        next &&
        (e.key === 'ArrowRight' || (e.key === 'Enter' && !t?.closest('button, a')))
      ) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
}
