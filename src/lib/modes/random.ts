/**
 * Chance for the quiz modes, with an injectable source so tests can fix it.
 */
export type Random = () => number;

/** One element of a non-empty list. */
export function pickOne<T>(list: readonly T[], random: Random): T {
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))]!;
}

/** Fisher–Yates; returns a new array. */
export function shuffle<T>(list: readonly T[], random: Random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * `n` others from `candidates` (never `target`): first those for which `prefer` holds, each group
 * shuffled (v1: distractors from the same sector make «Wer bin ich?» harder).
 */
export function pickOthers<T>(
  target: T,
  candidates: readonly T[],
  n: number,
  prefer: (x: T) => boolean,
  random: Random,
): T[] {
  const rest = candidates.filter((x) => x !== target);
  const first = shuffle(
    rest.filter((x) => prefer(x)),
    random,
  );
  const second = shuffle(
    rest.filter((x) => !prefer(x)),
    random,
  );
  return [...first, ...second].slice(0, n);
}

/**
 * Picks the next item, avoiding the ones asked last (`recent`) while enough others are left.
 */
export function pickFresh<T extends { id: string }>(
  list: readonly T[],
  recent: readonly string[],
  random: Random,
): T | null {
  if (list.length === 0) return null;
  const fresh = list.filter((x) => !recent.includes(x.id));
  return pickOne(fresh.length > 0 ? fresh : list, random);
}
