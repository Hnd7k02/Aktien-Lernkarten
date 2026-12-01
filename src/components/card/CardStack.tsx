/**
 * The card stack (MASTER_PROMPT, feedback 1; phase 3). Swiping is the main control: right =
 * gewusst, left = nochmal. While dragging, the card tilts slightly, a clear label appears (green or
 * amber) and the next card lies visibly behind it, coming up as the drag goes on. Far or fast
 * enough, the card leaves; otherwise it springs back. Pointer Events and an own spring, no
 * library. Buttons and keys use the same way out (`StackApi.fling`); undo brings the card back
 * from the side it left. With «Wischen = nur blättern», right = weiter and left = zurück.
 */
import type { RefObject } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { SWIPE } from '@/config';
import type { Company } from '@/lib/data/types';
import {
  PEEK,
  REST,
  dragProgress,
  lerpPose,
  poseCss,
  rubberBand,
  springSettled,
  springStep,
  swipeDecision,
  tilt,
  velocity,
  type Pose,
} from '@/lib/motion';
import type { ScaleKind } from '@/lib/scale';
import type { DeckChoice } from '@/lib/size';
import { animatePose, prefersReducedMotion } from './animate';
import { CardFront } from './CardFace';
import FlipCard from './FlipCard';

export type Dir = 1 | -1;

/** How the card on top arrives; applied once, when the card of `slot` appears. */
export type Entry =
  /** From behind, after a swipe or a rating; `p` = how far it already came up while dragging. */
  | { slot: string; kind: 'rise'; p: number }
  /** Back from the side it left (undo). */
  | { slot: string; kind: 'return'; dir: Dir };

/** A card that leaves: what it showed and where, for the layer that lets it fly out. */
export interface Flight {
  company: Company;
  flipped: boolean;
  /** Untransformed box in viewport coordinates. */
  rect: { left: number; top: number; width: number };
  pose: Pose;
  origin: { x: number; y: number };
  /** Speed in px/s when it was let go. */
  vx: number;
  dir: Dir;
}

export interface StackApi {
  /** A rating by button or key: the card on top flies out to that side. */
  fling: (dir: Dir) => void;
}

interface Props {
  /** Changes with every new card on top (round, pass, position). */
  slot: string;
  company: Company;
  /** Card behind it; while browsing back, the previous card comes from behind instead. */
  next: Company | null;
  prev: Company | null;
  deck: DeckChoice;
  scaleKind: ScaleKind;
  flipped: boolean;
  onFlip: () => void;
  browseOnly: boolean;
  entry: Entry | null;
  /** The card left to one side; `flight` is null without motion. */
  onSwipe: (dir: Dir, flight: Flight | null, progress: number) => void;
  api: RefObject<StackApi | null>;
}

interface Drag {
  id: number;
  downX: number;
  downY: number;
  /** x of the card when the finger came down (it may have been springing back). */
  baseX: number;
  active: boolean;
  samples: { t: number; x: number }[];
  /** +1 grabbed in the upper half: the bottom lags behind; −1 in the lower half. */
  sign: 1 | -1;
}

export default function CardStack(props: Props) {
  const { slot, company, next, prev, browseOnly, entry } = props;
  const stackRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const peekRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLSpanElement>(null);
  const leftRef = useRef<HTMLSpanElement>(null);
  const pose = useRef<Pose>(REST);
  const origin = useRef({ x: 0, y: 0 });
  const drag = useRef<Drag | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const suppressClick = useRef(false);
  // While browsing back, the previous card lies behind the one on top.
  const [behind, setBehind] = useState<'next' | 'prev'>('next');
  const behindRef = useRef(behind);
  behindRef.current = behind;

  const width = (): number => stackRef.current?.offsetWidth ?? 360;

  /** Writes a pose: the card on top, the card behind (comes up with the drag), the labels. */
  const apply = (p: Pose, labels = false): void => {
    pose.current = p;
    const top = topRef.current;
    if (top) {
      top.style.transformOrigin = `${origin.current.x}px ${origin.current.y}px`;
      top.style.transform = poseCss(p);
    }
    const progress = dragProgress(p.x, width());
    if (peekRef.current) {
      peekRef.current.style.transform = poseCss(lerpPose(PEEK, REST, progress), PEEK);
    }
    const show = (el: HTMLElement | null, on: boolean): void => {
      if (!el) return;
      el.style.opacity = on ? String(progress) : '0';
      el.style.transform = on ? `rotate(var(--label-rot)) scale(${0.85 + 0.15 * progress})` : '';
    };
    show(rightRef.current, labels && p.x > 0);
    show(leftRef.current, labels && p.x < 0 && (!browseOnly || prev !== null));
  };

  const halt = (): void => {
    stop.current?.();
    stop.current = null;
  };

  const setOrigin = (x: number, y: number): void => {
    origin.current = { x, y };
  };

  /** Centre of the part of the card that is on screen (for buttons, keys and undo). */
  const visibleCentre = (): void => {
    const el = topRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vh = typeof window === 'undefined' ? 800 : window.innerHeight;
    const top = Math.max(0, -r.top);
    const bottom = Math.min(el.offsetHeight, vh - r.top);
    setOrigin(el.offsetWidth / 2, bottom > top ? (top + bottom) / 2 : el.offsetHeight / 2);
  };

  /** Let the card go to one side; the app moves on and lets a copy fly out. */
  const leave = (dir: Dir, vx: number): void => {
    halt();
    const stack = stackRef.current;
    const progress = dragProgress(pose.current.x, width());
    let flight: Flight | null = null;
    if (stack && !prefersReducedMotion()) {
      const r = stack.getBoundingClientRect();
      flight = {
        company,
        flipped: props.flipped,
        rect: { left: r.left, top: r.top, width: r.width },
        pose: pose.current,
        origin: origin.current,
        vx,
        dir,
      };
    }
    props.onSwipe(dir, flight, progress);
  };

  /** Back to rest with the speed of the release; the tilt follows the way. */
  const springBack = (vx: number, sign: 1 | -1): void => {
    halt();
    if (prefersReducedMotion()) {
      apply(REST);
      return;
    }
    let s = { x: pose.current.x, v: vx };
    let raf = 0;
    let last = -1;
    const w = width();
    const frame = (now: number): void => {
      const dt = last < 0 ? 1 / 60 : Math.min(1 / 30, (now - last) / 1000);
      last = now;
      s = springStep(s, 0, SWIPE.spring, dt);
      if (springSettled(s, 0)) {
        apply(REST);
        stop.current = null;
        return;
      }
      apply({ x: s.x, y: 0, rot: tilt(s.x, w) * sign, scale: 1 }, true);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    stop.current = () => cancelAnimationFrame(raf);
  };

  // A new card on top: rise from behind, come back from the side (undo), or just be there.
  useLayoutEffect(() => {
    halt();
    const el = topRef.current;
    const e = entry && entry.slot === slot ? entry : null;
    if (!el || !e || prefersReducedMotion()) {
      apply(REST);
      return;
    }
    if (e.kind === 'rise') {
      setOrigin(el.offsetWidth / 2, el.offsetHeight);
      const from = lerpPose(PEEK, REST, e.p);
      apply(from);
      stop.current = animatePose(from, REST, {}, (p) => apply(p));
    } else {
      visibleCentre();
      const vw = window.innerWidth;
      const from: Pose = { x: e.dir * (vw / 2 + width()), y: 0, rot: e.dir * 10, scale: 1 };
      apply(from);
      stop.current = animatePose(from, REST, {}, (p) => apply(p));
    }
    return halt;
    // Once per new card on top.
  }, [slot]);

  // The card behind changed (browsing back): put it where the drag says.
  useLayoutEffect(() => {
    apply(pose.current, drag.current?.active ?? false);
    // Only when the card behind changes.
  }, [behind]);

  props.api.current = {
    fling(dir) {
      if (drag.current?.active) return;
      if (browseOnly && dir < 0 && !prev) return;
      visibleCentre();
      leave(dir, dir * SWIPE.flySpeed);
    },
  };

  const onPointerDown = (e: PointerEvent): void => {
    if (drag.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    suppressClick.current = false;
    const el = topRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const visTop = Math.max(r.top, 0);
    const visBottom = Math.min(r.bottom, vh);
    drag.current = {
      id: e.pointerId,
      downX: e.clientX,
      downY: e.clientY,
      baseX: pose.current.x,
      active: false,
      samples: [{ t: e.timeStamp, x: e.clientX }],
      sign: e.clientY < (visTop + visBottom) / 2 ? 1 : -1,
    };
  };

  const onPointerMove = (e: PointerEvent): void => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const mx = e.clientX - d.downX;
    const my = e.clientY - d.downY;
    const el = topRef.current;
    if (!d.active) {
      if (Math.abs(mx) < SWIPE.slopPx && Math.abs(my) < SWIPE.slopPx) return;
      // More vertical than horizontal: the page scrolls, no swipe.
      if (Math.abs(my) >= Math.abs(mx) || !el) {
        drag.current = null;
        return;
      }
      d.active = true;
      suppressClick.current = true;
      halt();
      el.setPointerCapture?.(e.pointerId);
      el.classList.add('is-dragging');
      window.getSelection?.()?.removeAllRanges();
      // Pivot at the height of the finger, so the card hangs from it.
      const r = el.getBoundingClientRect();
      setOrigin(el.offsetWidth / 2, Math.min(el.offsetHeight, Math.max(0, d.downY - r.top)));
    }
    d.samples.push({ t: e.timeStamp, x: e.clientX });
    if (d.samples.length > 16) d.samples.shift();
    let x = d.baseX + mx;
    if (browseOnly && x < 0 && !prev) x = rubberBand(x);
    const want = browseOnly && x < 0 && prev ? 'prev' : 'next';
    if (want !== behindRef.current) setBehind(want);
    apply({ x, y: 0, rot: tilt(x, width()) * d.sign, scale: 1 }, true);
  };

  const finish = (e: PointerEvent, cancelled: boolean): void => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    if (!d.active) return;
    topRef.current?.classList.remove('is-dragging');
    // The release counts as a sample: holding still before letting go is no flick.
    d.samples.push({ t: e.timeStamp, x: e.clientX });
    const vx = cancelled ? 0 : velocity(d.samples);
    let dir = cancelled ? 0 : swipeDecision(pose.current.x, vx, width());
    if (dir < 0 && browseOnly && !prev) dir = 0;
    if (dir === 0) springBack(vx, d.sign);
    else leave(dir, vx);
  };

  const behindCompany = behind === 'prev' && browseOnly ? prev : next;

  return (
    <div class="stack" ref={stackRef}>
      {behindCompany && (
        <div
          key={`p:${behindCompany.id}`}
          class="stack-peek"
          ref={peekRef}
          aria-hidden="true"
          inert
        >
          <CardFront company={behindCompany} />
        </div>
      )}
      <div
        key={`t:${slot}`}
        class="stack-top"
        ref={topRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => finish(e, false)}
        onPointerCancel={(e) => finish(e, true)}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          // A drag is not a tap: no flip, no link.
          if (suppressClick.current) {
            suppressClick.current = false;
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        <div class={`swipe-labels${browseOnly ? ' is-browse' : ''}`} aria-hidden="true">
          <span class="swipe-label is-right" ref={rightRef}>
            {browseOnly ? 'Weiter' : 'Gewusst'}
          </span>
          <span class="swipe-label is-left" ref={leftRef}>
            {browseOnly ? 'Zurück' : 'Nochmal'}
          </span>
        </div>
        <FlipCard
          company={company}
          deck={props.deck}
          scaleKind={props.scaleKind}
          flipped={props.flipped}
          onFlip={props.onFlip}
        />
      </div>
    </div>
  );
}
