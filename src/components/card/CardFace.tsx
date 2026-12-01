/**
 * The two faces of a company card. Front: what you see before you know (name, ticker, place,
 * sector). Back: size, rank, comparison, what the company does, facts, KI role, mnemonic.
 */
import { META, sizeUsdBn } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import { fmtChfBn, fmtUsdBn } from '@/lib/format';
import type { ScaleKind } from '@/lib/scale';
import {
  anchorsFor,
  closestAnchor,
  compareText,
  deckScale,
  placeText,
  rankText,
  sizeKind,
  type DeckChoice,
} from '@/lib/size';
import { IconFlip } from '../icons';
import SizeBar from './SizeBar';
import Ticker from './Ticker';

const DECK_LABEL = (c: Company): string => META.decks[c.deck].label;

/**
 * Deck badge in the colour of the deck. The back says «#5 Schweiz», «Privat · USA» or
 * «KI-Bonus · Welt»; the front only names the deck, so the size is not given away.
 */
export function DeckBadge({ company, detail = true }: { company: Company; detail?: boolean }) {
  const label = !detail
    ? DECK_LABEL(company)
    : company.group === 'ranked'
      ? `#${company.rank} ${DECK_LABEL(company)}`
      : `${company.group === 'private' ? 'Privat' : 'KI-Bonus'} · ${DECK_LABEL(company)}`;
  return (
    <span class="chip chip-deck" data-deck={company.deck}>
      <span class="dot" aria-hidden="true" />
      {label}
    </span>
  );
}

/** Class of a big company name: long single words get a smaller size instead of breaking. */
export function nameClass(name: string): string {
  const longest = Math.max(...name.split(/[\s-]+/).map((w) => w.length));
  if (longest >= 16) return 'card-name is-xlong';
  return longest >= 12 ? 'card-name is-long' : 'card-name';
}

export function CardFront({ company, onFlip }: { company: Company; onFlip?: () => void }) {
  const sector = META.sectors[company.sector] ?? company.sector;
  return (
    <div class="card card-front">
      <div class="card-top">
        <DeckBadge company={company} detail={false} />
        <span class="card-place">{placeText(company)}</span>
      </div>
      <div>
        <h2 class={nameClass(company.name)}>{company.name}</h2>
        <p class="card-ticker">{company.ticker}</p>
      </div>
      <div class="card-bottom">
        <div class="card-chips">
          <span class="chip">{sector}</span>
          {company.ai && <span class="chip chip-ai">KI</span>}
          {company.badge && <span class="chip chip-neutral">{company.badge}</span>}
        </div>
        <button type="button" class="card-hint" onClick={onFlip} tabIndex={onFlip ? 0 : -1}>
          <IconFlip size={16} />
          Tippen zum Umdrehen
        </button>
      </div>
    </div>
  );
}

interface BackProps {
  company: Company;
  onFlip?: () => void;
  /** Deck chosen in the app: «all» uses the global scale. */
  deck: DeckChoice;
  scaleKind: ScaleKind;
  /** false until the card is turned: figures at 0, marker at the left end; then they move. */
  revealed?: boolean;
}

export function CardBack({ company, deck, scaleKind, onFlip, revealed = true }: BackProps) {
  const kind = sizeKind(company);
  const value = sizeUsdBn(company);
  const anchors = anchorsFor(company);
  const anchor = closestAnchor(company, anchors);
  const compare = anchor ? compareText(company, anchor) : null;
  const rank = rankText(company);
  const scale = deckScale(deck === 'all' ? 'all' : company.deck, scaleKind);
  const sources = company.sources
    .map((id) => META.sources.find((s) => s.id === id))
    .filter((s) => s !== undefined);

  return (
    <div class="card card-back">
      <div class="card-top">
        <DeckBadge company={company} />
        <span class="card-place">{placeText(company)}</span>
      </div>
      <div>
        <h2 class="card-name">{company.name}</h2>
        <p class="card-ticker">{company.ticker}</p>
        {company.listingNote && <p class="card-note">{company.listingNote}</p>}
      </div>

      {kind === 'none' ? (
        <div class="no-size">
          <strong>Keine Bewertung bekannt</strong>
          Nicht kotiert; Grösse über den Umsatz: {company.revenueNote}
        </div>
      ) : (
        <div>
          <p class="value-main">
            <Ticker text={fmtUsdBn(value!)} run={revealed} />
          </p>
          <p class="value-sub">
            {company.deck === 'ch' && (
              <span class="mono">
                ≈ <Ticker text={fmtChfBn(value!, META.fx.usdChf)} run={revealed} />
              </span>
            )}
            <span>
              {kind === 'valuation' ? `Bewertung · ${company.valuation!.note}` : 'Börsenwert'}
            </span>
          </p>
          <div class="value-facts">
            {rank && <span class="chip chip-neutral chip-mono">{rank}</span>}
            {compare && <span class="chip chip-neutral">{compare}</span>}
          </div>
        </div>
      )}
      {kind !== 'none' && (
        <SizeBar company={company} scale={scale} anchors={anchors} revealed={revealed} />
      )}

      <p class="what">{company.summary}</p>
      {company.mnemonic && (
        <p class="mnemonic">
          <span class="block-label">Merke</span>
          {company.mnemonic}
        </p>
      )}
      <ul class="facts">
        {company.facts.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>

      {company.ai && (
        <div class="ai-box">
          <span class="block-label">KI-Kette</span>
          <div class="ai-stations">
            {company.ai.stations.map((id) => (
              <span class="chip" key={id}>
                {META.aiChain.find((s) => s.id === id)?.title ?? id}
              </span>
            ))}
          </div>
          <p>{company.ai.role}</p>
        </div>
      )}

      {onFlip && (
        <button type="button" class="card-hint card-hint-back" onClick={onFlip}>
          <IconFlip size={16} />
          Zur Vorderseite
        </button>
      )}

      {sources.length > 0 && (
        <p class="sources">
          Quellen:{' '}
          {sources.map((s, i) => (
            <span key={s.id}>
              {i > 0 && ' · '}
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.title.split(':')[0]}
              </a>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
