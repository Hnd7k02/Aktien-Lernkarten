/**
 * Scale of the size bar (MASTER_PROMPT «Grössenbalken»): the range comes from the data of a deck
 * and is rounded to nice values (1-2-5 × 10^n); log with ticks at 1-2-5, or linear for the real
 * proportions. Values are billions of USD. Pure functions; drawing is in SizeBar.tsx.
 */

export type ScaleKind = 'log' | 'linear';

export interface SizeScale {
  kind: ScaleKind;
  /** Lower end in Mrd. USD; 0 for linear. */
  min: number;
  /** Upper end in Mrd. USD. */
  max: number;
}

export interface Tick {
  value: number;
  /** Position 0…1 along the bar. */
  pos: number;
  /** Power of ten (log) or every tick (linear). */
  major: boolean;
  /** Text under the tick, or null where it would collide. */
  label: string | null;
}

const STEPS = [1, 2, 5] as const;

/** The 1-2-5 values of one decade, e.g. decade(2) → [100, 200, 500]. */
function decade(exp: number): number[] {
  return STEPS.map((s) => s * 10 ** exp);
}

/** Largest 1-2-5 value ≤ x (x > 0): 7.8 → 5, 391 → 200, 1832 → 1000. */
export function niceFloor(x: number): number {
  let exp = Math.floor(Math.log10(x));
  for (;;) {
    const below = decade(exp).filter((v) => v <= x * (1 + 1e-9));
    if (below.length > 0) return below.at(-1)!;
    exp -= 1;
  }
}

/** Smallest 1-2-5 value ≥ x (x > 0): 391 → 500, 5144 → 10’000, 24 → 50. */
export function niceCeil(x: number): number {
  let exp = Math.floor(Math.log10(x));
  for (;;) {
    const above = decade(exp).filter((v) => v >= x * (1 - 1e-9));
    if (above.length > 0) return above[0]!;
    exp += 1;
  }
}

/** Scale for the given values: log from niceFloor(min) to niceCeil(max), linear from 0. */
export function makeScale(values: readonly number[], kind: ScaleKind): SizeScale {
  const positive = values.filter((v) => Number.isFinite(v) && v > 0);
  if (positive.length === 0) return { kind, min: kind === 'log' ? 1 : 0, max: 10 };
  const lo = Math.min(...positive);
  const hi = Math.max(...positive);
  return kind === 'log'
    ? { kind, min: niceFloor(lo), max: niceCeil(hi) }
    : { kind, min: 0, max: niceCeil(hi) };
}

/** Position 0…1 of a value on the scale, clamped to the ends. */
export function position(scale: SizeScale, value: number): number {
  let p: number;
  if (scale.kind === 'log') {
    if (value <= 0) return 0;
    p = Math.log10(value / scale.min) / Math.log10(scale.max / scale.min);
  } else {
    p = (value - scale.min) / (scale.max - scale.min);
  }
  return Math.min(1, Math.max(0, p));
}

/** Tick label: Mrd. without unit ("5", "500"), from 1’000 Mrd. in Bio. ("1 Bio", "2.5 Bio"). */
export function tickLabel(value: number): string {
  if (value >= 1000) return `${Number((value / 1000).toFixed(2))} Bio`;
  return String(Number(value.toFixed(2)));
}

/** Step of a linear scale: a 1-2-5 value giving at most `count` intervals. */
function linearStep(max: number, count: number): number {
  return niceCeil(max / count);
}

/** Approximate width of a tick label in px (JetBrains Mono 10 px: about 6.2 px per character). */
export function labelWidth(label: string): number {
  return label.length * 6.2;
}

/**
 * Ticks of a scale for a bar of `widthPx` pixels. Every tick at 1-2-5 gets a label where there is
 * space (Schweiz: 5 · 10 · 20 · 50 · 100 · 200 · 500); labels that would touch their neighbour are
 * dropped, the ends and the powers of ten first. Linear: a 1-2-5 step, every tick labelled.
 */
export function ticks(scale: SizeScale, widthPx: number, gapPx = 6): Tick[] {
  const out: Tick[] = [];
  if (scale.kind === 'log') {
    const first = Math.floor(Math.log10(scale.min));
    const last = Math.ceil(Math.log10(scale.max));
    for (let exp = first; exp <= last; exp++) {
      STEPS.forEach((step, i) => {
        const v = step * 10 ** exp;
        if (v < scale.min * (1 - 1e-9) || v > scale.max * (1 + 1e-9)) return;
        out.push({ value: v, pos: position(scale, v), major: i === 0, label: tickLabel(v) });
      });
    }
  } else {
    const step = linearStep(scale.max, 5);
    for (let k = 0; k * step <= scale.max * (1 + 1e-9); k++) {
      const v = k * step;
      out.push({ value: v, pos: position(scale, v), major: true, label: tickLabel(v) });
    }
  }
  // Ends and powers of ten get their label first, then the 2s and 5s where they still fit.
  const x = (t: Tick): number => t.pos * widthPx;
  const ends = new Set([out[0], out.at(-1)]);
  const rank = (t: Tick): number => (ends.has(t) ? 0 : t.major ? 1 : 2);
  const kept: Tick[] = [];
  for (const t of [...out].sort((a, b) => rank(a) - rank(b) || a.pos - b.pos)) {
    const w = labelWidth(t.label!);
    const fits = kept.every((k) => Math.abs(x(k) - x(t)) >= (w + labelWidth(k.label!)) / 2 + gapPx);
    if (fits || ends.has(t)) kept.push(t);
  }
  for (const t of out) if (!kept.includes(t)) t.label = null;
  return out;
}
