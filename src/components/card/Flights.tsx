/**
 * Cards that leave the stack fly out on their own layer: the app has already moved on, so fast
 * ratings never wait for an animation. Each copy keeps the speed it was let go with and speeds
 * up (throw), tilting further, until it is off screen. Fixed to the viewport, below the bars,
 * without pointer events and hidden from assistive technology.
 */
import { useLayoutEffect, useRef } from 'preact/hooks';
import { poseCss, throwStep } from '@/lib/motion';
import type { ScaleKind } from '@/lib/scale';
import type { DeckChoice } from '@/lib/size';
import { CardBack, CardFront } from './CardFace';
import type { Flight } from './CardStack';

export type FlightItem = Flight & { key: number };

const noop = (): void => undefined;

interface Props {
  flights: readonly FlightItem[];
  deck: DeckChoice;
  scaleKind: ScaleKind;
  onDone: (key: number) => void;
}

function FlightCard({
  f,
  deck,
  scaleKind,
  onDone,
}: {
  f: FlightItem;
  deck: DeckChoice;
  scaleKind: ScaleKind;
  onDone: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const x0 = f.pose.x;
    const turn = f.pose.rot === 0 ? f.dir : Math.sign(f.pose.rot);
    const limit = window.innerWidth + f.rect.width;
    let s = { x: x0, v: f.vx };
    let raf = 0;
    let last = -1;
    const frame = (now: number): void => {
      const dt = last < 0 ? 1 / 60 : Math.min(1 / 30, (now - last) / 1000);
      last = now;
      s = throwStep(s, f.dir, dt);
      const rot = f.pose.rot + turn * Math.min(18, Math.abs(s.x - x0) * 0.03);
      el.style.transform = poseCss({ ...f.pose, x: s.x, rot });
      if (Math.abs(s.x) > limit) onDone();
      else raf = requestAnimationFrame(frame);
    };
    el.style.transform = poseCss(f.pose);
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // One flight per mount.
  }, []);

  return (
    <div
      ref={ref}
      class="flight"
      style={{
        left: `${f.rect.left}px`,
        top: `${f.rect.top}px`,
        width: `${f.rect.width}px`,
        transformOrigin: `${f.origin.x}px ${f.origin.y}px`,
      }}
    >
      {/* Same faces as on the stack (with their buttons), so nothing shifts when it takes off. */}
      {f.flipped ? (
        <CardBack company={f.company} deck={deck} scaleKind={scaleKind} onFlip={noop} />
      ) : (
        <CardFront company={f.company} onFlip={noop} />
      )}
    </div>
  );
}

export default function Flights({ flights, deck, scaleKind, onDone }: Props) {
  if (flights.length === 0) return null;
  return (
    <div class="flights" aria-hidden="true" inert>
      {flights.map((f) => (
        <FlightCard
          key={f.key}
          f={f}
          deck={deck}
          scaleKind={scaleKind}
          onDone={() => onDone(f.key)}
        />
      ))}
    </div>
  );
}
