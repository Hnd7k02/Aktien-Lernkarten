/**
 * Motion for the card stack (MASTER_PROMPT «Wischen», phase 3): a damped spring for springing
 * back and settling, a throw for cards that leave, and the swipe rules (threshold by distance or
 * speed, tilt). Pure functions without the DOM; the components run them per animation frame.
 */
import { SWIPE } from '@/config';

/** Spring without mass (m = 1): stiffness k in 1/s², damping c in 1/s. */
export interface SpringParams {
  stiffness: number;
  damping: number;
}

/** Position and velocity (units per second). */
export interface SpringState {
  x: number;
  v: number;
}

const SUBSTEP = 1 / 240;

/**
 * Advances a spring towards `target` by `dt` seconds (semi-implicit Euler in substeps of at most
 * 1/240 s, so the result hardly depends on the frame rate).
 */
export function springStep(
  s: SpringState,
  target: number,
  p: SpringParams,
  dt: number,
): SpringState {
  let { x, v } = s;
  let left = Math.max(0, dt);
  while (left > 1e-9) {
    const h = Math.min(SUBSTEP, left);
    const a = -p.stiffness * (x - target) - p.damping * v;
    v += a * h;
    x += v * h;
    left -= h;
  }
  return { x, v };
}

/** At rest: close to the target and nearly still. */
export function springSettled(s: SpringState, target: number, eps = 0.5, vEps = 4 * eps): boolean {
  return Math.abs(s.x - target) <= eps && Math.abs(s.v) <= vEps;
}

/** Throw: a card that leaves keeps its speed (at least `minSpeed`) and accelerates. */
export function throwStep(
  s: SpringState,
  dir: 1 | -1,
  dt: number,
  minSpeed = SWIPE.flySpeed,
  accel = SWIPE.flyAccel,
): SpringState {
  const v0 = dir * Math.max(dir * s.v, minSpeed);
  const v = v0 + dir * accel * dt;
  return { x: s.x + ((v0 + v) / 2) * dt, v };
}

/** Speed in px/s from the last pointer samples (within `windowMs`); 0 with fewer than two. */
export function velocity(
  samples: readonly { t: number; x: number }[],
  windowMs = SWIPE.velocityWindowMs,
): number {
  const last = samples.at(-1);
  if (!last) return 0;
  const recent = samples.filter((s) => last.t - s.t <= windowMs);
  const first = recent[0]!;
  const dt = last.t - first.t;
  return dt > 0 ? ((last.x - first.x) / dt) * 1000 : 0;
}

/**
 * Decision when the finger lifts: +1 (right, gewusst), −1 (left, nochmal) or 0 (spring back).
 * Far enough (a share of the card width) or fast enough in the same direction.
 */
export function swipeDecision(dx: number, vx: number, width: number, cfg = SWIPE): -1 | 0 | 1 {
  const dist = Math.max(1, width * cfg.distance);
  if (Math.abs(dx) >= dist) return dx > 0 ? 1 : -1;
  const flick = Math.abs(vx) >= cfg.velocity && Math.abs(dx) >= cfg.minFlickPx;
  if (flick && Math.sign(vx) === Math.sign(dx)) return dx > 0 ? 1 : -1;
  return 0;
}

/** How far the drag is towards the threshold, 0…1 (label and the card behind follow it). */
export function dragProgress(dx: number, width: number, cfg = SWIPE): number {
  return Math.min(1, Math.abs(dx) / Math.max(1, width * cfg.distance));
}

/** Tilt in degrees: proportional to the way, at most `maxTiltDeg`. */
export function tilt(dx: number, width: number, cfg = SWIPE): number {
  const deg = (dx / Math.max(1, width)) * cfg.tiltPerWidthDeg;
  return Math.max(-cfg.maxTiltDeg, Math.min(cfg.maxTiltDeg, deg));
}

/** Rubber band where nothing comes (browsing before the first card): a quarter of the way. */
export function rubberBand(dx: number, factor = 0.25): number {
  return dx * factor;
}

/** Place of a card in the stack: shift in px, tilt in degrees, scale. */
export interface Pose {
  x: number;
  y: number;
  rot: number;
  scale: number;
}

/** On top, at rest. */
export const REST: Pose = { x: 0, y: 0, rot: 0, scale: 1 };
/** Behind the top card: a little lower and smaller. */
export const PEEK: Pose = { x: 0, y: SWIPE.peekOffsetPx, rot: 0, scale: SWIPE.peekScale };

/** Pose between a (t = 0) and b (t = 1). */
export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const m = (p: number, q: number): number => p + (q - p) * t;
  return { x: m(a.x, b.x), y: m(a.y, b.y), rot: m(a.rot, b.rot), scale: m(a.scale, b.scale) };
}

/** Threshold below which a field counts as arrived (px, degrees, scale). */
export const POSE_EPS: Pose = { x: 0.5, y: 0.5, rot: 0.05, scale: 0.001 };

export function isRest(p: Pose, rest: Pose = REST): boolean {
  return (Object.keys(rest) as (keyof Pose)[]).every(
    (k) => Math.abs(p[k] - rest[k]) <= POSE_EPS[k],
  );
}

/** CSS transform of a pose; empty at rest, so the stylesheet applies. */
export function poseCss(p: Pose, rest: Pose = REST): string {
  if (isRest(p, rest)) return '';
  const r = (n: number, d = 2): number => Number(n.toFixed(d));
  return `translate3d(${r(p.x)}px, ${r(p.y)}px, 0) rotate(${r(p.rot)}deg) scale(${r(p.scale, 4)})`;
}
