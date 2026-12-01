/**
 * Übersicht (MASTER_PROMPT «Modi»): the Grössen-Karte (treemap) and a list with search and sort.
 * Every company opens its card; the list shows where it stands in the Leitner boxes.
 */
import { useState } from 'preact/hooks';
import { META, sizeUsdBn } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import { fmtNumber, fmtUsdBn } from '@/lib/format';
import { boxOf, type Progress } from '@/lib/learn/round';
import { search, sortCompanies, type SortKey } from '@/lib/modes/overview';
import Treemap from './Treemap';

interface Props {
  pool: readonly Company[];
  progress: Progress;
  onOpen: (id: string) => void;
}

const SORTS: { id: SortKey; label: string }[] = [
  { id: 'rank', label: 'Rang' },
  { id: 'value', label: 'Wert' },
  { id: 'name', label: 'Name' },
];

const BOX: Record<0 | 1 | 2 | 3, { label: string; cls: string } | null> = {
  0: null,
  1: { label: 'Lücke', cls: 'is-gap' },
  2: { label: 'Fast', cls: 'is-near' },
  3: { label: 'Sitzt', cls: 'is-known' },
};

function groupLabel(c: Company): string {
  if (c.rank !== null) return `#${c.rank}`;
  return c.group === 'private' ? 'Privat' : 'KI-Bonus';
}

export default function Overview({ pool, progress, onOpen }: Props) {
  const [view, setView] = useState<'map' | 'list'>('map');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('rank');
  const rows = sortCompanies(search(pool, query), sort);

  return (
    <section class="mode overview" aria-label="Übersicht">
      <div class="seg seg-wide" role="group" aria-label="Ansicht">
        <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>
          Grössen-Karte
        </button>
        <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
          Liste
        </button>
      </div>

      {view === 'map' ? (
        <Treemap companies={pool} onOpen={onOpen} />
      ) : (
        <>
          <div class="list-tools">
            <label class="search">
              <span class="sr-only">Suchen</span>
              <input
                type="search"
                placeholder="Firma, Ort oder Stichwort"
                value={query}
                onInput={(e) => setQuery(e.currentTarget.value)}
                autocomplete="off"
              />
            </label>
            <div class="seg" role="group" aria-label="Sortieren nach">
              {SORTS.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  aria-pressed={sort === s.id}
                  onClick={() => setSort(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <p class="list-count" role="status">
            {rows.length === 1 ? '1 Firma' : `${fmtNumber(rows.length)} Firmen`}
          </p>
          {rows.length === 0 ? (
            <p class="mode-note">Nichts gefunden. Andere Schreibweise oder Filter probieren.</p>
          ) : (
            <ul class="list">
              {rows.map((c) => {
                const v = sizeUsdBn(c);
                const box = BOX[boxOf(progress, c.id)];
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      class="row"
                      data-deck={c.deck}
                      onClick={() => onOpen(c.id)}
                    >
                      <span class="row-rank">{groupLabel(c)}</span>
                      <span class="row-main">
                        <span class="row-name">{c.name}</span>
                        <small>
                          {c.hq} · {META.sectors[c.sector] ?? c.sector}
                          {c.ai ? ' · KI' : ''}
                        </small>
                      </span>
                      <span class="row-value">
                        {v === null ? '–' : fmtUsdBn(v)}
                        {v !== null && c.marketCapUsdBn === null && <small>Bewertung</small>}
                      </span>
                      <span class={`row-box ${box?.cls ?? ''}`}>{box?.label ?? ''}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
