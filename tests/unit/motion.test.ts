import { describe, expect, it } from 'vitest';
import { SWIPE } from '@/config';
import {
  PEEK,
  REST,
  dragProgress,
  isRest,
  lerpPose,
  poseCss,
  rubberBand,
  springSettled,
  springStep,
  swipeDecision,
  throwStep,
  tilt,
  velocity,
} from '@/lib/motion';

function settle(x: number, v: number, fps: number) {
  let s = { x, v };
  let t = 0;
  let max = x;
  while (!springSettled(s, 0) && t < 5) {
    s = springStep(s, 0, SWIPE.spring, 1 / fps);
    t += 1 / fps;
    max = Math.min(max, s.x);
  }
  return { s, t, undershoot: -max };
}

describe('spring', () => {
  it('brings a dragged card back to rest within half a second, with a small overshoot', () => {
    const { s, t, undershoot } = settle(120, 0, 60);
    expect(springSettled(s, 0)).toBe(true);
    expect(t).toBeLessThan(0.6);
    expect(undershoot).toBeGreaterThan(0);
    expect(undershoot).toBeLessThan(120 * 0.05);
  });

  it('hardly depends on the frame rate', () => {
    const a = springStep({ x: 120, v: 0 }, 0, SWIPE.spring, 0.1);
    let b = { x: 120, v: 0 };
    for (let i = 0; i < 12; i++) b = springStep(b, 0, SWIPE.spring, 0.1 / 12);
    expect(Math.abs(a.x - b.x)).toBeLessThan(0.5);
    expect(springStep({ x: 5, v: 1 }, 0, SWIPE.spring, -1)).toEqual({ x: 5, v: 1 });
  });

  it('takes the release speed along', () => {
    const still = springStep({ x: 0, v: 0 }, 0, SWIPE.spring, 1 / 60);
    const moving = springStep({ x: 0, v: 900 }, 0, SWIPE.spring, 1 / 60);
    expect(still.x).toBe(0);
    expect(moving.x).toBeGreaterThan(10);
  });
});

describe('throw', () => {
  it('keeps a fast flick, gives a slow card the minimum speed and accelerates', () => {
    const fast = throwStep({ x: 0, v: 3000 }, 1, 0.1);
    expect(fast.v).toBeCloseTo(3000 + SWIPE.flyAccel * 0.1);
    const slow = throwStep({ x: 0, v: 100 }, 1, 0.1);
    expect(slow.v).toBeCloseTo(SWIPE.flySpeed + SWIPE.flyAccel * 0.1);
    const left = throwStep({ x: -40, v: 200 }, -1, 0.1);
    expect(left.x).toBeLessThan(-40 - SWIPE.flySpeed * 0.1);
    expect(left.v).toBeLessThan(-SWIPE.flySpeed);
  });
});

describe('swipe rules', () => {
  const W = 360;

  it('counts a swipe by distance or by speed', () => {
    expect(swipeDecision(W * 0.3, 0, W)).toBe(1);
    expect(swipeDecision(-W * 0.31, 0, W)).toBe(-1);
    expect(swipeDecision(W * 0.2, 0, W)).toBe(0);
    // a flick: short but fast, in the same direction
    expect(swipeDecision(30, 900, W)).toBe(1);
    expect(swipeDecision(-30, -900, W)).toBe(-1);
    // too short, or fast the other way: back
    expect(swipeDecision(10, 900, W)).toBe(0);
    expect(swipeDecision(40, -900, W)).toBe(0);
  });

  it('measures the speed over the last 100 ms', () => {
    expect(velocity([])).toBe(0);
    expect(velocity([{ t: 0, x: 0 }])).toBe(0);
    const samples = [
      { t: 0, x: 0 },
      { t: 200, x: 10 },
      { t: 250, x: 40 },
      { t: 300, x: 70 },
    ];
    expect(velocity(samples)).toBeCloseTo(600);
  });

  it('tilts with the way, within limits, and follows the progress to the threshold', () => {
    expect(tilt(0, W)).toBe(0);
    expect(tilt(W / 4, W)).toBeCloseTo(4);
    expect(tilt(W * 2, W)).toBe(SWIPE.maxTiltDeg);
    expect(tilt(-W * 2, W)).toBe(-SWIPE.maxTiltDeg);
    expect(dragProgress(W * 0.15, W)).toBeCloseTo(0.5);
    expect(dragProgress(-W, W)).toBe(1);
    expect(rubberBand(100)).toBe(25);
  });
});

describe('poses', () => {
  it('interpolates, knows rest and writes CSS only away from rest', () => {
    const half = lerpPose(PEEK, REST, 0.5);
    expect(half.y).toBeCloseTo(6);
    expect(half.scale).toBeCloseTo(0.97);
    expect(isRest({ ...REST, x: 0.4 })).toBe(true);
    expect(isRest({ ...REST, scale: 0.99 })).toBe(false);
    expect(poseCss(REST)).toBe('');
    expect(poseCss(PEEK, PEEK)).toBe('');
    expect(poseCss({ x: 12.345, y: 0, rot: -3.214, scale: 0.98765 })).toBe(
      'translate3d(12.35px, 0px, 0) rotate(-3.21deg) scale(0.9877)',
    );
  });
});
