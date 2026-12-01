/**
 * The app shell (phase 1): deck switch and progress on top, the card in the middle, rating bar and
 * mode tabs at the bottom in the thumb zone, filters in a sheet. The round here is a simple demo
 * in file order; the learning logic (fixed round, Leitner boxes, repetition) comes in phase 2.
 */
import { useMemo, useState } from 'preact/hooks';
import { SIZE_BAR } from '@/config';
import { COMPANIES, META } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import { fmtDate, fmtNumber } from '@/lib/format';
import type { DeckChoice } from '@/lib/size';
import FlipCard from './card/FlipCard';
import FilterSheet, { filtersActive, NO_FILTERS, type Filters, type Settings } from './FilterSheet';
import {
  DeckSwitch,
  FilterButton,
  MODES,
  ProgressBar,
  RatingBar,
  TabBar,
  type Mode,
} from './shell';

type Result = 'known' | 'again';

function matches(c: Company, deck: DeckChoice, f: Filters): boolean {
  return (
    (deck === 'all' || c.deck === deck) &&
    (f.group === 'all' || c.group === f.group) &&
    (f.sector === 'all' || c.sector === f.sector) &&
    (!f.onlyAi || c.ai !== null)
  );
}

export function Disclaimer() {
  return (
    <footer class="app-footer">
      <p>
        <strong>Börsen-Atlas</strong> · Lernhilfe, keine Anlageberatung. Börsenwerte Stand{' '}
        {fmtDate(META.asOf)}.
      </p>
      <p>Börsenwerte: companiesmarketcap.com, in USD. Code MIT, Texte und Daten CC BY 4.0.</p>
    </footer>
  );
}

export interface AppProps {
  initialDeck?: DeckChoice;
  initialMode?: Mode;
}

export default function App({ initialDeck = 'ch', initialMode = 'cards' }: AppProps) {
  const [deck, setDeck] = useState<DeckChoice>(initialDeck);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [settings, setSettings] = useState<Settings>({
    browseOnly: false,
    scaleKind: SIZE_BAR.defaultScale,
  });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [flipped, setFlipped] = useState(false);

  const pool = useMemo(() => COMPANIES.filter((c) => matches(c, deck, filters)), [deck, filters]);
  const pos = results.length;
  const current = pool[pos] ?? null;
  const known = results.filter((r) => r === 'known').length;

  const restart = (): void => {
    setResults([]);
    setFlipped(false);
  };
  const rate = (r: Result): void => {
    if (!current) return;
    setResults([...results, r]);
    setFlipped(false);
  };
  const undo = (): void => {
    if (results.length === 0) return;
    setResults(results.slice(0, -1));
    setFlipped(false);
  };

  const title = MODES.find((m) => m.id === mode)?.title ?? '';

  return (
    <div class={`app${mode === 'cards' && current ? ' has-rating' : ''}`} data-deck={deck}>
      <header class="app-header glass">
        <div class="app-header-inner">
          <h1 class="sr-only">Börsen-Atlas: {title}</h1>
          <div class="app-header-row">
            <DeckSwitch
              deck={deck}
              onChange={(d) => {
                setDeck(d);
                restart();
              }}
            />
            <FilterButton active={filtersActive(filters)} onClick={() => setSheetOpen(true)} />
          </div>
          {mode === 'cards' && (
            <ProgressBar known={known} again={results.length - known} total={pool.length} />
          )}
        </div>
      </header>

      <main class="app-main" id="main" tabIndex={-1}>
        {mode === 'cards' &&
          (current ? (
            <div class="stage">
              <FlipCard
                key={current.id}
                company={current}
                deck={deck}
                scaleKind={settings.scaleKind}
                flipped={flipped}
                onFlip={() => setFlipped(!flipped)}
                hasNext={pos + 1 < pool.length}
              />
            </div>
          ) : (
            <div class="card placeholder">
              <h2>{pool.length === 0 ? 'Keine Karten' : 'Runde geschafft'}</h2>
              <p>
                {pool.length === 0
                  ? 'Für diese Filter gibt es keine Firmen.'
                  : `${fmtNumber(known)} von ${fmtNumber(pool.length)} gewusst.`}
              </p>
            </div>
          ))}
        {mode !== 'cards' && (
          <div class="card placeholder">
            <h2>{title}</h2>
            <p>Dieser Modus folgt in Phase 4.</p>
          </div>
        )}
        <Disclaimer />
      </main>

      {mode === 'cards' && current && (
        <RatingBar
          onAgain={() => rate('again')}
          onKnown={() => rate('known')}
          onUndo={undo}
          canUndo={results.length > 0}
          browseOnly={settings.browseOnly}
        />
      )}
      <TabBar mode={mode} onChange={setMode} />

      {sheetOpen && (
        <FilterSheet
          filters={filters}
          settings={settings}
          count={pool.length}
          onFilters={(f) => {
            setFilters(f);
            restart();
          }}
          onSettings={setSettings}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </div>
  );
}
