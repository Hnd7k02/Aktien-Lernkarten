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

/**
 * Ticks of a scale for a bar of `widthPx` pixels. Labels go to the major ticks (powers of ten and
 * the ends for log, every tick for linear) and are dropped where they would come closer than
 * `minGapPx`; the ends win.
 */
export function ticks(scale: SizeScale, widthPx: number, minGapPx = 34): Tick[] {
  const out: Tick[] = [];
  if (scale.kind === 'log') {
    const first = Math.floor(Math.log10(scale.min));
    const last = Math.ceil(Math.log10(scale.max));
    for (let exp = first; exp <= last; exp++) {
      STEPS.forEach((step, i) => {
        const v = step * 10 ** exp;
        if (v < scale.min * (1 - 1e-9) || v > scale.max * (1 + 1e-9)) return;
        out.push({ value: v, pos: position(scale, v), major: i === 0, label: null });
      });
    }
    const ends = new Set([out[0], out.at(-1)]);
    for (const t of out) if (t.major || ends.has(t)) t.label = tickLabel(t.value);
  } else {
    const step = linearStep(scale.max, 5);
    for (let k = 0; k * step <= scale.max * (1 + 1e-9); k++) {
      const v = k * step;
      out.push({ value: v, pos: position(scale, v), major: true, label: tickLabel(v) });
    }
  }
  // Drop labels that would collide: both ends stay, inner labels left to right.
  const labelled = out.filter((t) => t.label !== null);
  const left = labelled[0]!;
  const right = labelled.at(-1)!;
  const kept = new Set<Tick>([left, right]);
  let prevX = left.pos * widthPx;
  for (const t of labelled.slice(1, -1)) {
    const x = t.pos * widthPx;
    if (x - prevX >= minGapPx && right.pos * widthPx - x >= minGapPx) {
      kept.add(t);
      prevX = x;
    }
  }
  for (const t of out) if (!kept.has(t)) t.label = null;
  return out;
}
