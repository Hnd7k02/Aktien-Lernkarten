/**
 * The app: deck switch and progress on top, the card stack in the middle, rating bar and mode tabs
 * in the thumb zone, filters in a sheet. Learning logic (phase 2): a fixed round, a repetition
 * stack after it, Leitner boxes, undo, browsing without rating; the state lives in localStorage
 * and the app runs on without it. Phase 3: swiping, buttons and keys all move the stack the same
 * way; leaving cards fly out on their own layer while the next card is already there.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { SIZE_BAR } from '@/config';
import { COMPANIES, companyById, META } from '@/lib/data';
import type { Company } from '@/lib/data/types';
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
import CardStack, { type Dir, type Entry, type Flight, type StackApi } from './card/CardStack';
import Flights, { type FlightItem } from './card/Flights';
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

/** Next card at the top of the page (after a long back the page may be scrolled). */
function scrollToTop(): void {
  if (typeof window !== 'undefined' && window.scrollY > 0) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

/** Typing in a field, or a key meant for a button or link: not a shortcut. */
function keyTarget(e: KeyboardEvent): { field: boolean; control: boolean } {
  const t = e.target instanceof Element ? e.target : null;
  return {
    field: !!t?.closest('input, textarea, select, [contenteditable="true"]'),
    control: !!t?.closest('button, a, summary, [role="button"]'),
  };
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
  // Every new round gets a number, so the stack knows a new card from the same position.
  const [roundNo, setRoundNo] = useState(0);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [flights, setFlights] = useState<FlightItem[]>([]);
  const [announce, setAnnounce] = useState('');
  const flightNo = useRef(0);
  const stack = useRef<StackApi | null>(null);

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
    setRoundNo(1);
    const key = roundKey(saved.deck, saved.filters);
    setRound(
      saved.round && saved.round.key === key
        ? saved.round
        : buildRound(saved.deck, saved.filters, saved.progress, saved.settings.shuffle),
    );
    setLoaded(true);
  }, []);

  // Saved right after each render (layout effect), not after the next frame: a rating must
  // survive closing or reloading the app straight away.
  useLayoutEffect(() => {
    if (!loaded || !store.current) return;
    store.current.save({ deck, filters, settings, progress, round, duelBest });
  }, [loaded, deck, filters, settings, progress, round, duelBest]);

  const poolSize = useMemo(
    () => pool(COMPANIES, deck, filters, progress).length,
    [deck, filters, progress],
  );
  const company = (i: number): Company | null => {
    const cid = round.pass.ids[i];
    return cid ? (companyById(cid) ?? null) : null;
  };
  const id = currentId(round);
  const current = id ? (companyById(id) ?? null) : null;
  const t = tally(round);
  const slotOf = (r: Round, no = roundNo): string => `${no}:${r.pass.index}:${r.pos}`;

  /** A new round or stack: new number, no entry animation, page to the top. */
  const startRound = (r: Round): void => {
    setRound(r);
    setRoundNo((n) => n + 1);
    setEntry(null);
    setFlipped(false);
    scrollToTop();
  };
  const select = (nextDeck: DeckChoice, nextFilters: Filters): void => {
    setDeck(nextDeck);
    setFilters(nextFilters);
    startRound(buildRound(nextDeck, nextFilters, progress, settings.shuffle));
  };
  /** The card on top left to one side (swipe, button or key). */
  const onSwipe = (dir: Dir, flight: Flight | null, p: number): void => {
    let next: Round;
    if (settings.browseOnly) {
      next = browse(round, dir);
      if (next.pos === round.pos) return;
      setAnnounce(next.pos < round.pass.ids.length ? `Karte ${next.pos + 1}` : 'Ende der Runde');
    } else {
      const result: Result = dir > 0 ? 'known' : 'again';
      const rated = rate(round, progress, result);
      next = rated.round;
      setProgress(rated.progress);
      const nextId = currentId(next);
      const name = nextId ? companyById(nextId)?.name : null;
      setAnnounce(
        `${result === 'known' ? 'Gewusst' : 'Nochmal'}. ${name ? `Nächste Karte: ${name}` : 'Stapel fertig'}`,
      );
    }
    setRound(next);
    if (flight) {
      flightNo.current += 1;
      setFlights((fs) => [...fs, { ...flight, key: flightNo.current }]);
    }
    setEntry({ slot: slotOf(next), kind: 'rise', p });
    setFlipped(false);
    scrollToTop();
  };
  const onUndo = (): void => {
    const step = round.undo.at(-1);
    if (!step) return;
    const last = round.pass.results[step.pos];
    const next = undo(round, progress);
    setRound(next.round);
    setProgress(next.progress);
    // The card comes back from the side it left; its copy stops flying.
    setFlights((fs) => fs.filter((f) => f.company.id !== step.id));
    setEntry({ slot: slotOf(next.round), kind: 'return', dir: last === 'known' ? 1 : -1 });
    setFlipped(false);
    setAnnounce(`Rückgängig: ${companyById(step.id)?.name ?? ''}`);
    scrollToTop();
  };
  const onNewRound = (): void => startRound(buildRound(deck, filters, progress, settings.shuffle));
  const onRepeat = (): void => startRound(startRepetition(round));
  const onReset = (): void => {
    store.current?.clear();
    setProgress({});
    setDuelBest(0);
    startRound(buildRound(deck, filters, {}, settings.shuffle));
  };

  // Keys (as in v1): → gewusst, ← nochmal, space or enter turns the card, Z or ⌫ undoes.
  const onKey = useRef<(e: KeyboardEvent) => void>(() => undefined);
  onKey.current = (e) => {
    if (mode !== 'cards' || sheetOpen || !current) return;
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const { field, control } = keyTarget(e);
    if (field) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (!e.repeat) stack.current?.fling(e.key === 'ArrowRight' ? 1 : -1);
    } else if ((e.key === ' ' || e.key === 'Enter') && !control) {
      setFlipped((f) => !f);
    } else if ((e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') && !settings.browseOnly) {
      if (canUndo(round)) onUndo();
    } else {
      return;
    }
    e.preventDefault();
  };
  useEffect(() => {
    const handler = (e: KeyboardEvent): void => onKey.current(e);
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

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
              <CardStack
                slot={slotOf(round)}
                company={current}
                next={company(round.pos + 1)}
                prev={company(round.pos - 1)}
                deck={deck}
                scaleKind={settings.scaleKind}
                flipped={flipped}
                onFlip={() => setFlipped(!flipped)}
                browseOnly={settings.browseOnly}
                entry={entry}
                onSwipe={onSwipe}
                api={stack}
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

      {mode === 'cards' && (
        <Flights
          flights={flights}
          deck={deck}
          scaleKind={settings.scaleKind}
          onDone={(key) => setFlights((fs) => fs.filter((f) => f.key !== key))}
        />
      )}
      <p class="sr-only" role="status">
        {announce}
      </p>

      {showRating && (
        <RatingBar
          onAgain={() => stack.current?.fling(-1)}
          onKnown={() => stack.current?.fling(1)}
          onUndo={onUndo}
          canUndo={!settings.browseOnly && canUndo(round)}
          canAgain={!settings.browseOnly || round.pos > 0}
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
