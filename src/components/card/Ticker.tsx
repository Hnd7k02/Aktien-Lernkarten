/**
 * Ticker figures (MASTER_PROMPT «Zahlen rollen beim Aufdecken hoch»): every digit is a column
 * 0–9 that rolls up to its value when `run` turns true; other characters stay. Screen readers get
 * the plain text. Mono font, so nothing shifts while the digits roll.
 */
import { useEffect, useState } from 'preact/hooks';
import { afterFirstPaint } from './animate';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

interface Props {
  text: string;
  /** false: all digits at 0; true: rolled to the value (immediately if true from the start). */
  run: boolean;
  /** Roll up right after appearing, even when `run` is true from the start. */
  roll?: boolean;
  class?: string;
}

export default function Ticker({ text, run: wanted, roll = false, class: cls }: Props) {
  const [armed, setArmed] = useState(!roll);
  useEffect(() => (armed ? undefined : afterFirstPaint(() => setArmed(true))), [armed]);
  const run = wanted && armed;
  const chars = [...text];
  let digit = 0;
  return (
    <span class={`ticker${cls ? ` ${cls}` : ''}`}>
      <span class="sr-only">{text}</span>
      <span class="ticker-vis" aria-hidden="true">
        {chars.map((ch, i) => {
          if (!/\d/.test(ch)) {
            return (
              <span class="tk-c" key={i}>
                {ch}
              </span>
            );
          }
          // Later digits roll a little later: the number builds up from left to right.
          const n = digit++;
          return (
            <span class="tk-d" key={i}>
              <span
                class="tk-strip"
                style={{
                  transform: `translateY(${run ? -Number(ch) * 10 : 0}%)`,
                  transitionDelay: `calc(var(--tk-delay) + var(--tk-step) * ${n})`,
                }}
              >
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
