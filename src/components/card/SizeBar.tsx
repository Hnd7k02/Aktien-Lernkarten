/**
 * Size bar (MASTER_PROMPT «Grössenbalken»): the company on the scale of its deck, with the
 * anchors of its deck. Log with 1-2-5 ticks or linear; a private valuation is a dashed marker
 * with its date. Hand-written SVG drawn at the real pixel width, so labels never collide.
 * When the card is turned, the marker glides from the left end to its place (spring), the fill
 * follows it; switching log ↔ linear moves it the same way.
 */
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { sizeUsdBn } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import { fmtUsdBn } from '@/lib/format';
import { position, ticks, type SizeScale } from '@/lib/scale';
import { valuationDate } from '@/lib/size';

interface Props {
  company: Company;
  scale: SizeScale;
  anchors: readonly Company[];
  /** false: marker waits at the left end; true: at its place (glides there when it turns true). */
  revealed?: boolean;
}

const H = 78;
const PAD = 10;
const TRACK_Y = 34;
const CHAR_W = 6.4;

/** Spreads labels that would overlap: each at least its own width apart, inside [lo, hi]. */
function spread(xs: number[], widths: number[], lo: number, hi: number): number[] {
  const out = [...xs];
  for (let i = 1; i < out.length; i++) {
    const min = out[i - 1]! + (widths[i - 1]! + widths[i]!) / 2 + 6;
    if (out[i]! < min) out[i] = min;
  }
  for (let i = out.length - 1; i >= 0; i--) {
    const max =
      i === out.length - 1
        ? hi - widths[i]! / 2
        : out[i + 1]! - (widths[i]! + widths[i + 1]!) / 2 - 6;
    if (out[i]! > max) out[i] = max;
    if (out[i]! < lo + widths[i]! / 2) out[i] = lo + widths[i]! / 2;
  }
  return out;
}

export default function SizeBar({ company, scale, anchors, revealed = true }: Props) {
  const ref = useRef<HTMLElement>(null);
  const clipId = `sb-clip-${useId()}`;
  const [width, setWidth] = useState(320);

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

  const value = sizeUsdBn(company);
  if (value === null) return null;
  const isValuation = company.marketCapUsdBn === null;
  const x = (v: number): number => PAD + position(scale, v) * (width - 2 * PAD);
  const mx = x(value);
  // Marker and fill are drawn at x = 0 and moved by a transform, so CSS can glide them.
  const at = revealed ? mx : PAD;
  const move = { transform: `translateX(${at}px)` };
  const tickList = ticks(scale, width - 2 * PAD);

  const shownAnchors = anchors
    .filter((a) => a.id !== company.id && sizeUsdBn(a) !== null)
    .map((a) => ({ a, x: x(sizeUsdBn(a)!), w: a.name.length * CHAR_W }))
    .sort((p, q) => p.x - q.x);
  const labelX = spread(
    shownAnchors.map((s) => s.x),
    shownAnchors.map((s) => s.w),
    0,
    width,
  );

  const date = isValuation && company.valuation ? valuationDate(company.valuation.note) : null;
  const markerLabel = isValuation ? `Bewertung${date ? ` ${date}` : ''}` : null;
  const markerLabelW = (markerLabel?.length ?? 0) * CHAR_W;
  const markerLabelX = Math.min(Math.max(mx, markerLabelW / 2), width - markerLabelW / 2);

  const anchorText = shownAnchors.map((s) => `${s.a.name} ${fmtUsdBn(sizeUsdBn(s.a)!)}`).join(', ');
  const aria =
    `Grösse: ${company.name} ${fmtUsdBn(value)}${isValuation ? ' (letzte Bewertung)' : ''}. ` +
    `Skala ${fmtUsdBn(scale.min)} bis ${fmtUsdBn(scale.max)}, ${scale.kind === 'log' ? 'logarithmisch' : 'linear'}.` +
    (anchorText ? ` Anker: ${anchorText}.` : '');

  return (
    <figure class="sizebar" ref={ref}>
      <svg viewBox={`0 0 ${width} ${H}`} width={width} height={H} role="img" aria-label={aria}>
        <defs>
          <clipPath id={clipId}>
            <rect x={PAD - 3} y={0} width={width} height={H} />
          </clipPath>
        </defs>
        <line class="sb-track" x1={PAD} x2={width - PAD} y1={TRACK_Y} y2={TRACK_Y} />
        <g clip-path={`url(#${clipId})`}>
          <line class="sb-fill sb-move" x1={-width} x2={0} y1={TRACK_Y} y2={TRACK_Y} style={move} />
        </g>
        {tickList.map((t) => {
          const tx = PAD + t.pos * (width - 2 * PAD);
          return (
            <g key={t.value}>
              <line
                class={`sb-tick${t.major ? ' is-major' : ''}`}
                x1={tx}
                x2={tx}
                y1={TRACK_Y + 4}
                y2={TRACK_Y + (t.major ? 10 : 7)}
              />
              {t.label && (
                <text
                  class="sb-tick-label"
                  x={tx}
                  y={H - 4}
                  text-anchor={t.pos === 0 ? 'start' : t.pos === 1 ? 'end' : 'middle'}
                >
                  {t.label}
                </text>
              )}
            </g>
          );
        })}
        {shownAnchors.map((s, i) => (
          <g key={s.a.id}>
            <line class="sb-anchor" x1={s.x} x2={s.x} y1={TRACK_Y - 6} y2={TRACK_Y + 6} />
            <text class="sb-anchor-label" x={labelX[i]} y={TRACK_Y + 26} text-anchor="middle">
              {s.a.name}
            </text>
          </g>
        ))}
        <g class="sb-move" style={move}>
          <circle class="sb-marker-ring" cx={0} cy={TRACK_Y} r={13} />
          <circle
            class={`sb-marker${isValuation ? ' is-valuation' : ''}`}
            cx={0}
            cy={TRACK_Y}
            r={8}
          />
        </g>
        {markerLabel && (
          <text
            class="sb-marker-label"
            x={markerLabelX}
            y={11}
            text-anchor="middle"
            data-shown={String(revealed)}
          >
            {markerLabel}
          </text>
        )}
      </svg>
      <figcaption>
        {scale.kind === 'log' ? 'Log-Skala' : 'Lineare Skala'} in Mrd. USD · Striche: Anker
      </figcaption>
    </figure>
  );
}
