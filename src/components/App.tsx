/**
 * The app: deck switch and progress on top, the card in the middle, rating bar and mode tabs in
 * the thumb zone, filters in a sheet. Learning logic (phase 2): a fixed round, a repetition stack
 * after it, Leitner boxes, undo, browsing without rating; the state lives in localStorage and the
 * app runs on without it.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { SIZE_BAR } from '@/config';
import { COMPANIES, companyById, META } from '@/lib/data';
import { fmtDate } from '@/lib/format';
import {
  NO_FILTERS,
  filtersActive,
  pool,
  roundKey,
  type DeckChoice,
  type Filters,
} from '@/lib/learn/filters';
import {
  browse,
  canUndo,
  currentId,
  newRound,
  orderForRound,
  rate,
  startRepetition,
  tally,
  undo,
  type Progress,
  type Result,
  type Round,
} from '@/lib/learn/round';
import {
  browserStorage,
  createStore,
  defaults,
  type Settings,
  type Store,
} from '@/lib/learn/storage';
import FlipCard from './card/FlipCard';
import FilterSheet from './FilterSheet';
import RoundEnd from './RoundEnd';
import {
  DeckSwitch,
  FilterButton,
  MODES,
  ProgressBar,
  RatingBar,
  TabBar,
  type Mode,
} from './shell';

const ALL_IDS: ReadonlySet<string> = new Set(COMPANIES.map((c) => c.id));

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

function buildRound(
  deck: DeckChoice,
  filters: Filters,
  progress: Progress,
  shuffle: boolean,
): Round {
  const ids = pool(COMPANIES, deck, filters, progress).map((c) => c.id);
  return newRound(roundKey(deck, filters), orderForRound(ids, progress, shuffle));
}

export default function App() {
  const base = defaults(SIZE_BAR.defaultScale);
  const store = useRef<Store | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [deck, setDeck] = useState<DeckChoice>(base.deck);
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [settings, setSettings] = useState<Settings>(base.settings);
  const [progress, setProgress] = useState<Progress>({});
  const [round, setRound] = useState<Round>(() => buildRound(base.deck, NO_FILTERS, {}, false));
  const [duelBest, setDuelBest] = useState(0);
  const [mode, setMode] = useState<Mode>('cards');
  const [flipped, setFlipped] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Load the learning state once in the browser; the page itself is rendered without it.
  useEffect(() => {
    const s = createStore(browserStorage());
    store.current = s;
    const saved = s.load(ALL_IDS, base);
    setDeck(saved.deck);
    setFilters(saved.filters);
    setSettings(saved.settings);
    setProgress(saved.progress);
    setDuelBest(saved.duelBest);
    const key = roundKey(saved.deck, saved.filters);
    setRound(
      saved.round && saved.round.key === key
        ? saved.round
        : buildRound(saved.deck, saved.filters, saved.progress, saved.settings.shuffle),
    );
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || !store.current) return;
    store.current.save({ deck, filters, settings, progress, round, duelBest });
  }, [loaded, deck, filters, settings, progress, round, duelBest]);

  const poolSize = useMemo(
    () => pool(COMPANIES, deck, filters, progress).length,
    [deck, filters, progress],
  );
  const id = currentId(round);
  const current = id ? (companyById(id) ?? null) : null;
  const t = tally(round);

  const select = (nextDeck: DeckChoice, nextFilters: Filters): void => {
    setDeck(nextDeck);
    setFilters(nextFilters);
    setRound(buildRound(nextDeck, nextFilters, progress, settings.shuffle));
    setFlipped(false);
  };
  const onRate = (result: Result): void => {
    if (settings.browseOnly) {
      setRound(browse(round, result === 'known' ? 1 : -1));
    } else {
      const next = rate(round, progress, result);
      setRound(next.round);
      setProgress(next.progress);
    }
    setFlipped(false);
  };
  const onUndo = (): void => {
    const next = undo(round, progress);
    setRound(next.round);
    setProgress(next.progress);
    setFlipped(false);
  };
  const onNewRound = (): void => {
    setRound(buildRound(deck, filters, progress, settings.shuffle));
    setFlipped(false);
  };
  const onRepeat = (): void => {
    setRound(startRepetition(round));
    setFlipped(false);
  };
  const onReset = (): void => {
    store.current?.clear();
    setProgress({});
    setDuelBest(0);
    setRound(buildRound(deck, filters, {}, settings.shuffle));
    setFlipped(false);
  };

  const title = MODES.find((m) => m.id === mode)?.title ?? '';
  const showRating = mode === 'cards' && current !== null;

  return (
    <div class={`app${showRating ? ' has-rating' : ''}`} data-deck={deck}>
      <header class="app-header glass">
        <div class="app-header-inner">
          <h1 class="sr-only">Börsen-Atlas: {title}</h1>
          <div class="app-header-row">
            <DeckSwitch deck={deck} onChange={(d) => select(d, filters)} />
            <FilterButton active={filtersActive(filters)} onClick={() => setSheetOpen(true)} />
          </div>
          {mode === 'cards' && (
            <ProgressBar
              known={settings.browseOnly ? 0 : t.known}
              again={settings.browseOnly ? 0 : t.again}
              total={t.total}
              done={settings.browseOnly ? Math.min(t.done + 1, t.total) : t.done}
              label={
                round.pass.index > 0 ? 'Wiederholung' : settings.browseOnly ? 'Blättern' : null
              }
            />
          )}
        </div>
      </header>

      <main class="app-main" id="main" tabIndex={-1}>
        {mode === 'cards' &&
          (current ? (
            <div class="stage">
              <FlipCard
                key={`${round.pass.index}-${current.id}`}
                company={current}
                deck={deck}
                scaleKind={settings.scaleKind}
                flipped={flipped}
                onFlip={() => setFlipped(!flipped)}
                hasNext={round.pos + 1 < round.pass.ids.length}
              />
            </div>
          ) : (
            <RoundEnd
              round={round}
              poolSize={poolSize}
              progress={progress}
              deck={deck}
              filtersOn={filtersActive(filters)}
              browseOnly={settings.browseOnly}
              onRepeat={onRepeat}
              onNewRound={onNewRound}
              onUndo={canUndo(round) ? onUndo : null}
              onClearFilters={() => select(deck, NO_FILTERS)}
            />
          ))}
        {mode !== 'cards' && (
          <div class="card placeholder">
            <h2>{title}</h2>
            <p>Dieser Modus folgt in Phase 4.</p>
          </div>
        )}
        <Disclaimer />
      </main>

      {showRating && (
        <RatingBar
          onAgain={() => onRate('again')}
          onKnown={() => onRate('known')}
          onUndo={onUndo}
          canUndo={!settings.browseOnly && canUndo(round)}
          browseOnly={settings.browseOnly}
        />
      )}
      <TabBar mode={mode} onChange={setMode} />

      {sheetOpen && (
        <FilterSheet
          filters={filters}
          settings={settings}
          count={poolSize}
          onFilters={(f) => select(deck, f)}
          onSettings={setSettings}
          onClose={() => setSheetOpen(false)}
          onReset={onReset}
          persistent={store.current?.persistent ?? false}
        />
      )}
    </div>
  );
}
