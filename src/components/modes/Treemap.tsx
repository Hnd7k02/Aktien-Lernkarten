/**
 * Grössen-Karte (MASTER_PROMPT «Übersicht»): a squarified treemap, area = market cap (dashed:
 * last valuation of a private company). Tapping a tile opens its card. Hand-written SVG drawn
 * at the real pixel width; the list next to it does the same for keyboard and screen readers.
 */
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { sizeUsdBn } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import { fmtBn, fmtUsdBn } from '@/lib/format';
import { squarify } from '@/lib/treemap';

interface Props {
  companies: readonly Company[];
  onOpen: (id: string) => void;
}

const GAP = 2;

/** Fits a name into `width` px at `size` px (Plus Jakarta Sans 700 ≈ 0.6 em per character). */
function fit(name: string, width: number, size: number): string | null {
  const chars = Math.floor(width / (size * 0.6));
  if (chars >= name.length) return name;
  if (chars < 4) return null;
  return `${name.slice(0, chars - 1).trimEnd()}…`;
}

export default function Treemap({ companies, onOpen }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(358);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry?.contentRect.width ?? 0);
      if (w > 0) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const height = Math.round(Math.min(Math.max(width * 1.2, 320), 680));
  const sized = companies.filter((c) => sizeUsdBn(c) !== null);
  const missing = companies.filter((c) => sizeUsdBn(c) === null);
  const byId = new Map(sized.map((c) => [c.id, c]));
  const rects = useMemo(
    () =>
      squarify(
        sized.map((c) => ({ id: c.id, value: sizeUsdBn(c)! })),
        width,
        height,
      ),
    // The selection and the width decide the layout.
    [companies, width, height],
  );

  const top = [...sized].sort((p, q) => sizeUsdBn(q)! - sizeUsdBn(p)!).slice(0, 3);
  const aria =
    `Grössen-Karte: ${sized.length} Firmen, Fläche nach Börsenwert. Grösste: ` +
    top.map((c) => `${c.name} ${fmtUsdBn(sizeUsdBn(c)!)}`).join(', ') +
    '. Die Liste öffnet jede Karte auch mit der Tastatur.';

  return (
    <figure class="treemap" ref={ref}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        role="img"
        aria-label={aria}
        onClick={(e) => {
          const id = (e.target as Element).closest('[data-id]')?.getAttribute('data-id');
          if (id) onOpen(id);
        }}
      >
        {rects.map((r) => {
          const c = byId.get(r.id)!;
          const w = Math.max(0, r.w - GAP);
          const h = Math.max(0, r.h - GAP);
          const size = Math.max(10, Math.min(16, Math.min(w / 6, h / 2.6)));
          const name = w >= 34 && h >= 20 ? fit(c.name, w - 12, size) : null;
          const showValue = name !== null && h >= size * 2.6 + 6 && w >= 52;
          return (
            <g
              key={r.id}
              data-id={r.id}
              data-deck={c.deck}
              class={`tm-tile${c.marketCapUsdBn === null ? ' is-valuation' : ''}`}
            >
              <title>{`${c.name}: ${fmtUsdBn(r.value)}`}</title>
              <rect
                x={r.x + GAP / 2}
                y={r.y + GAP / 2}
                width={w}
                height={h}
                rx={Math.min(10, w / 4, h / 4)}
              />
              {name && (
                <text class="tm-name" x={r.x + 7} y={r.y + 5 + size} font-size={size}>
                  {name}
                </text>
              )}
              {showValue && (
                <text
                  class="tm-value"
                  x={r.x + 7}
                  y={r.y + 7 + size * 2.15}
                  font-size={size * 0.78}
                >
                  {fmtBn(r.value)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption>
        Fläche = Börsenwert in USD; gestrichelt: letzte Bewertung (privat). Tippen öffnet die Karte.
        {missing.length > 0 &&
          ` Ohne Bewertung nicht dabei: ${missing.map((c) => c.name).join(', ')}.`}
      </figcaption>
    </figure>
  );
}
