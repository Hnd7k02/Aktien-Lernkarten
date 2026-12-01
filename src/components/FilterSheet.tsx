/**
 * Filters and settings in a bottom sheet (MASTER_PROMPT: «Filter in einem Sheet»): sector, group,
 * only KI, only gaps; settings «Wischen = nur blättern» and log ↔ linear.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { META } from '@/lib/data';
import type { GroupId } from '@/lib/data/types';
import type { Filters } from '@/lib/learn/filters';
import type { Settings } from '@/lib/learn/storage';
import { fmtNumber } from '@/lib/format';
import { IconClose } from './icons';

export type { Filters } from '@/lib/learn/filters';
export type { Settings } from '@/lib/learn/storage';

const GROUPS: { id: GroupId | 'all'; label: string }[] = [
  { id: 'all', label: 'Alle' },
  { id: 'ranked', label: 'Rangliste' },
  { id: 'private', label: 'Privat' },
  { id: 'aiBonus', label: 'KI-Bonus' },
];

interface Props {
  filters: Filters;
  settings: Settings;
  /** Cards that match the filters in the chosen deck. */
  count: number;
  onFilters: (f: Filters) => void;
  onSettings: (s: Settings) => void;
  onClose: () => void;
  /** Deletes boxes, round and record. */
  onReset: () => void;
  /** False when the browser blocks storage. */
  persistent: boolean;
}

export default function FilterSheet({
  filters,
  settings,
  count,
  onFilters,
  onSettings,
  onClose,
  onReset,
  persistent,
}: Props) {
  const [confirmReset, setConfirmReset] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <div class="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div class="sheet-grabber" aria-hidden="true" />
        <div class="sheet-head">
          <h2 class="sheet-title" id="sheet-title">
            Filter und Einstellungen
          </h2>
          <button
            type="button"
            class="icon-btn"
            aria-label="Schliessen"
            ref={closeRef}
            onClick={onClose}
          >
            <IconClose size={20} />
          </button>
        </div>

        <div class="sheet-section">
          <span class="block-label" id="f-group">
            Gruppe
          </span>
          <div class="seg" role="group" aria-labelledby="f-group">
            {GROUPS.map((g) => (
              <button
                type="button"
                key={g.id}
                aria-pressed={filters.group === g.id}
                onClick={() => onFilters({ ...filters, group: g.id })}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div class="sheet-section">
          <span class="block-label" id="f-sector">
            Branche
          </span>
          <div class="choice" role="group" aria-labelledby="f-sector">
            {[['all', 'Alle'] as const, ...Object.entries(META.sectors)].map(([id, label]) => (
              <button
                type="button"
                key={id}
                aria-pressed={filters.sector === id}
                onClick={() => onFilters({ ...filters, sector: id })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div class="sheet-section">
          <label class="switch-row">
            <span>
              Nur KI-Firmen
              <small>Firmen mit einer Rolle in der KI-Kette</small>
            </span>
            <input
              type="checkbox"
              class="switch"
              role="switch"
              checked={filters.onlyAi}
              onChange={(e) => onFilters({ ...filters, onlyAi: e.currentTarget.checked })}
            />
          </label>
          <label class="switch-row">
            <span>
              Nur Lücken
              <small>Karten, die noch nicht sitzen (Box 1 und 2)</small>
            </span>
            <input
              type="checkbox"
              class="switch"
              role="switch"
              checked={filters.onlyGaps}
              onChange={(e) => onFilters({ ...filters, onlyGaps: e.currentTarget.checked })}
            />
          </label>
        </div>

        <div class="sheet-section">
          <span class="block-label">Einstellungen</span>
          <label class="switch-row">
            <span>
              Wischen = nur blättern
              <small>Vor und zurück, ohne Bewertung</small>
            </span>
            <input
              type="checkbox"
              class="switch"
              role="switch"
              checked={settings.browseOnly}
              onChange={(e) => onSettings({ ...settings, browseOnly: e.currentTarget.checked })}
            />
          </label>
          <label class="switch-row">
            <span>
              Gemischte Reihenfolge
              <small>Neue Runden mischen; sonst nach Rang</small>
            </span>
            <input
              type="checkbox"
              class="switch"
              role="switch"
              checked={settings.shuffle}
              onChange={(e) => onSettings({ ...settings, shuffle: e.currentTarget.checked })}
            />
          </label>
          <span class="switch-row" id="f-scale">
            <span>
              Grössenbalken
              <small>Linear zeigt die echten Proportionen</small>
            </span>
          </span>
          <div class="seg" role="group" aria-labelledby="f-scale">
            {(['log', 'linear'] as const).map((k) => (
              <button
                type="button"
                key={k}
                aria-pressed={settings.scaleKind === k}
                onClick={() => onSettings({ ...settings, scaleKind: k })}
              >
                {k === 'log' ? 'Logarithmisch' : 'Linear'}
              </button>
            ))}
          </div>
          {/* Only where there is a keyboard (CSS: fine pointer with hover). */}
          <p class="sheet-note keys-note">
            Tastatur: <kbd>→</kbd> gewusst · <kbd>←</kbd> nochmal · <kbd>Leertaste</kbd> umdrehen ·{' '}
            <kbd>Z</kbd> rückgängig
          </p>
        </div>

        <div class="sheet-foot">
          {!persistent && (
            <p class="sheet-note">
              Dieser Browser erlaubt keinen Speicher: Der Lernstand gilt nur bis zum Schliessen.
            </p>
          )}
          <button type="button" class="btn btn-dark btn-block" onClick={onClose}>
            {count === 1 ? '1 Karte zeigen' : `${fmtNumber(count)} Karten zeigen`}
          </button>
          <button
            type="button"
            class="btn-text"
            onClick={() => {
              if (confirmReset) {
                onReset();
                setConfirmReset(false);
              } else setConfirmReset(true);
            }}
          >
            {confirmReset ? 'Wirklich alles zurücksetzen?' : 'Lernstand zurücksetzen'}
          </button>
        </div>
      </section>
    </>
  );
}
