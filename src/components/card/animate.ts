/**
 * Runs the springs of src/lib/motion.ts per animation frame. The components hand in a callback
 * that writes the transform; nothing here renders.
 */
import { SWIPE } from '@/config';
import { POSE_EPS, springSettled, springStep, type Pose, type SpringState } from '@/lib/motion';

const FIELDS = ['x', 'y', 'rot', 'scale'] as const;

/**
 * Runs `fn` once the current state has been painted (two frames), so a CSS transition starts from
 * it. Returns a function that cancels it.
 */
export function afterFirstPaint(fn: () => void): () => void {
  let inner = 0;
  const outer = requestAnimationFrame(() => {
    inner = requestAnimationFrame(fn);
  });
  return () => {
    cancelAnimationFrame(outer);
    cancelAnimationFrame(inner);
  };
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Springs every field of a pose from `from` (with optional start speeds) to `to`. Calls `onFrame`
 * each frame and `onDone` at rest; returns a function that stops it.
 */
export function animatePose(
  from: Pose,
  to: Pose,
  speed: Partial<Pose>,
  onFrame: (p: Pose) => void,
  onDone?: () => void,
): () => void {
  const state = Object.fromEntries(
    FIELDS.map((k) => [k, { x: from[k], v: speed[k] ?? 0 }]),
  ) as Record<(typeof FIELDS)[number], SpringState>;
  let raf = 0;
  let last = -1;
  const frame = (now: number): void => {
    // At most 1/30 s per frame, so a hidden tab does not make the card jump.
    const dt = last < 0 ? 1 / 60 : Math.min(1 / 30, (now - last) / 1000);
    last = now;
    for (const k of FIELDS) state[k] = springStep(state[k], to[k], SWIPE.spring, dt);
    const done = FIELDS.every((k) => springSettled(state[k], to[k], POSE_EPS[k]));
    if (done) {
      onFrame(to);
      onDone?.();
      return;
    }
    onFrame({ x: state.x.x, y: state.y.x, rot: state.rot.x, scale: state.scale.x });
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
