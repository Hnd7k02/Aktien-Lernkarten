/**
 * «Grösser?» (MASTER_PROMPT «Modi», v1): which of two companies is worth more? Market cap or last
 * valuation; pairs differ by a factor between 1.2 and 40, so the answer is neither trivial nor a
 * coin toss.
 */
import { DUEL } from '@/config';
import { sizeUsdBn } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import { fmtFactor } from '@/lib/format';
import { pickFresh, pickOne, shuffle, type Random } from './random';

export interface DuelPair {
  ids: [string, string];
}

const ratio = (a: number, b: number): number => Math.max(a, b) / Math.min(a, b);

/** A pair from `pool` (companies without a size are left out); null with fewer than two. */
export function duelPair(
  pool: readonly Company[],
  random: Random,
  recent: readonly string[] = [],
): DuelPair | null {
  const sized = pool.filter((c) => sizeUsdBn(c) !== null);
  const a = pickFresh(sized, recent, random);
  if (!a || sized.length < 2) return null;
  const va = sizeUsdBn(a)!;
  const others = sized.filter((x) => x !== a);
  const fair = others.filter((x) => {
    const r = ratio(va, sizeUsdBn(x)!);
    return r >= DUEL.minRatio && r <= DUEL.maxRatio;
  });
  const different = others.filter((x) => sizeUsdBn(x) !== va);
  const b = pickOne(fair.length > 0 ? fair : different.length > 0 ? different : others, random);
  const [x, y] = shuffle([a, b], random);
  return { ids: [x!.id, y!.id] };
}

/** The bigger one (the first one on a tie). */
export function duelWinner(a: Company, b: Company): Company {
  return (sizeUsdBn(b) ?? 0) > (sizeUsdBn(a) ?? 0) ? b : a;
}

/** «Nestlé ist 1.5× so viel wert wie UBS.» */
export function duelText(winner: Company, loser: Company): string {
  const r = (sizeUsdBn(winner) ?? 0) / (sizeUsdBn(loser) ?? 1);
  return `${winner.name} ist ${fmtFactor(r)} so viel wert wie ${loser.name}.`;
}
