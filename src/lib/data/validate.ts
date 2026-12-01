/**
 * Consistency rules of the data set (DECISIONS D-09). Expects data that passed checkShape().
 * Errors fail the unit tests and block data:update; warnings are content questions for a human.
 */
import { ahValues, type AhListings } from './ah';
import { error, warning, type Issue } from './issues';
import { forEachText, rawTypography } from './text';
import { DECK_IDS, type Company, type DeckId, type Meta } from './types';

export interface ValidateOptions {
  /** Size anchors per deck (src/config.ts); each must be a listed company of that deck. */
  anchors?: Readonly<Record<DeckId, readonly string[]>>;
  /** Inputs of the A+H valuation (data/ah-listings.json, D-16). */
  ah?: AhListings;
}

/** Country rule per deck: ch = CH, us = US, world = neither. */
const DECK_COUNTRY: Record<DeckId, (country: string) => boolean> = {
  ch: (c) => c === 'CH',
  us: (c) => c === 'US',
  world: (c) => c !== 'CH' && c !== 'US',
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function duplicates(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const v of values) {
    if (seen.has(v)) dup.add(v);
    seen.add(v);
  }
  return [...dup];
}

function checkIds(companies: readonly Company[], out: Issue[]): void {
  for (const c of companies) {
    if (!SLUG.test(c.id)) out.push(error(c.id, 'ID ist kein Slug (a–z, 0–9, Bindestrich)'));
  }
  for (const id of duplicates(companies.map((c) => c.id))) out.push(error(id, 'ID doppelt'));
}

function checkGroupFields(c: Company, out: Issue[]): void {
  const p = c.id;
  if (c.group === 'ranked') {
    if (c.rank === null) out.push(error(`${p}.rank`, 'Firma der Rangliste ohne Rang'));
    if (c.marketCapUsdBn === null) {
      out.push(error(`${p}.marketCapUsdBn`, 'Firma der Rangliste ohne Börsenwert'));
    }
  } else if (c.rank !== null) {
    out.push(error(`${p}.rank`, 'nur Firmen der Rangliste haben einen Rang'));
  }

  if (c.group === 'private') {
    if (c.marketCapUsdBn !== null) {
      out.push(error(`${p}.marketCapUsdBn`, 'private Firma mit Börsenwert'));
    }
    if (c.valuation !== null && c.revenueNote !== null) {
      out.push(error(`${p}.revenueNote`, 'Bewertung und Umsatzhinweis zugleich; nur eines davon'));
    }
    if (c.valuation === null && c.revenueNote === null) {
      out.push(error(`${p}.revenueNote`, 'private Firma ohne Bewertung braucht einen Umsatzhinweis'));
    }
    if (c.sources.length === 0) {
      out.push(
        error(
          `${p}.sources`,
          c.valuation !== null ? 'private Bewertung ohne Quelle' : 'Umsatzhinweis ohne Quelle',
        ),
      );
    }
  } else {
    if (c.valuation !== null) {
      out.push(error(`${p}.valuation`, 'nur private Firmen haben eine Bewertung'));
    }
    if (c.revenueNote !== null) {
      out.push(error(`${p}.revenueNote`, 'nur private Firmen ohne Bewertung haben einen Umsatzhinweis'));
    }
  }

  if (c.group === 'aiBonus') {
    if (c.marketCapUsdBn === null) {
      out.push(error(`${p}.marketCapUsdBn`, 'KI-Bonus-Firma ohne Börsenwert'));
    }
    if (c.ai === null) out.push(error(`${p}.ai`, 'KI-Bonus-Firma ohne KI-Rolle'));
  }
}

function checkRanks(companies: readonly Company[], meta: Meta, out: Issue[]): void {
  for (const deck of DECK_IDS) {
    const inDeck = companies.filter((c) => c.deck === deck);
    const ranked = inDeck.filter((c) => c.group === 'ranked');
    const expected = meta.decks[deck].ranked;
    if (ranked.length !== expected) {
      out.push(
        error(
          `meta.decks.${deck}.ranked`,
          `${expected} Firmen in der Rangliste erwartet, im Datensatz sind ${ranked.length}`,
        ),
      );
    }
    const byRank = ranked
      .filter((c) => c.rank !== null)
      .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
    byRank.forEach((c, i) => {
      if (c.rank !== i + 1) {
        out.push(error(`${c.id}.rank`, `Rang ${i + 1} erwartet, ist ${c.rank} (Lücke oder doppelt)`));
      }
    });
    for (let i = 1; i < byRank.length; i++) {
      const prev = byRank[i - 1]!;
      const cur = byRank[i]!;
      if ((cur.marketCapUsdBn ?? 0) > (prev.marketCapUsdBn ?? 0)) {
        out.push(
          error(
            `${cur.id}.marketCapUsdBn`,
            `#${cur.rank} ist mehr wert als #${prev.rank} ${prev.name} (${cur.marketCapUsdBn} > ${prev.marketCapUsdBn})`,
          ),
        );
      }
    }
    const smallest = byRank.at(-1);
    if (smallest !== undefined && smallest.marketCapUsdBn !== null) {
      for (const c of inDeck.filter((x) => x.group === 'aiBonus')) {
        if ((c.marketCapUsdBn ?? 0) > smallest.marketCapUsdBn) {
          out.push(
            warning(
              `${c.id}.marketCapUsdBn`,
              `KI-Bonus-Firma ist mehr wert als #${smallest.rank} ${smallest.name} (${c.marketCapUsdBn} > ${smallest.marketCapUsdBn}); in die Rangliste aufnehmen?`,
            ),
          );
        }
      }
    }
  }
}

function checkKeys(companies: readonly Company[], meta: Meta, out: Issue[]): void {
  const stations = new Set(meta.aiChain.map((s) => s.id));
  const sources = new Set(meta.sources.map((s) => s.id));
  for (const id of duplicates(meta.aiChain.map((s) => s.id))) {
    out.push(error('meta.aiChain', `Station «${id}» doppelt`));
  }
  for (const id of duplicates(meta.sources.map((s) => s.id))) {
    out.push(error('meta.sources', `Quelle «${id}» doppelt`));
  }
  const usedStations = new Set<string>();

  for (const c of companies) {
    const p = c.id;
    if (!Object.hasOwn(meta.sectors, c.sector)) {
      out.push(error(`${p}.sector`, `unbekannte Branche «${c.sector}»`));
    }
    if (!Object.hasOwn(meta.countries, c.country)) {
      out.push(error(`${p}.country`, `unbekanntes Land «${c.country}»`));
    } else if (!DECK_COUNTRY[c.deck](c.country)) {
      out.push(error(`${p}.country`, `Land ${c.country} passt nicht zum Deck ${c.deck}`));
    }
    if (c.ai !== null) {
      if (c.ai.stations.length === 0) out.push(error(`${p}.ai.stations`, 'keine KI-Station'));
      for (const s of c.ai.stations) {
        usedStations.add(s);
        if (!stations.has(s)) out.push(error(`${p}.ai.stations`, `unbekannte KI-Station «${s}»`));
      }
      for (const s of duplicates(c.ai.stations)) {
        out.push(error(`${p}.ai.stations`, `KI-Station «${s}» doppelt`));
      }
    }
    for (const s of c.sources) {
      if (!sources.has(s)) out.push(error(`${p}.sources`, `unbekannte Quelle «${s}»`));
    }
    for (const s of duplicates(c.sources)) {
      out.push(error(`${p}.sources`, `Quelle «${s}» doppelt`));
    }
    if (c.facts.length < 2 || c.facts.length > 3) {
      out.push(error(`${p}.facts`, `2–3 Fakten erwartet, sind ${c.facts.length}`));
    }
    for (const a of duplicates([c.name, ...c.aliases])) {
      out.push(error(`${p}.aliases`, `Name «${a}» doppelt`));
    }
  }
  for (const s of stations) {
    if (!usedStations.has(s)) out.push(warning(`meta.aiChain.${s}`, 'keine Firma an dieser Station'));
  }
}

function checkSpelling(companies: readonly Company[], meta: Meta, out: Issue[]): void {
  for (const c of companies) {
    if (JSON.stringify(c).includes('ß')) out.push(error(c.id, 'ß statt ss (Schweizer Schreibweise)'));
  }
  if (JSON.stringify(meta).includes('ß')) out.push(error('meta', 'ß statt ss (Schweizer Schreibweise)'));
}

/** «20%» or «100'000» left in a text field (D-15); npm run data:normalize fixes it. */
function checkTypography(companies: readonly Company[], meta: Meta, out: Issue[]): void {
  const check = (text: string, path: string): void => {
    const raw = rawTypography(text);
    if (raw !== null) out.push(error(path, `Typografie «${raw}»; npm run data:normalize`));
  };
  for (const c of companies) forEachText(c, c.id, check);
  forEachText(meta, 'meta', check);
}

function checkAnchors(
  companies: readonly Company[],
  anchors: Readonly<Record<DeckId, readonly string[]>>,
  out: Issue[],
): void {
  const byId = new Map(companies.map((c) => [c.id, c]));
  for (const deck of DECK_IDS) {
    for (const id of anchors[deck]) {
      const c = byId.get(id);
      if (c === undefined) out.push(error(`anchors.${deck}`, `Anker «${id}» gibt es nicht`));
      else if (c.deck !== deck) {
        out.push(error(`anchors.${deck}`, `Anker «${id}» gehört zum Deck ${c.deck}`));
      } else if (c.marketCapUsdBn === null) {
        out.push(error(`anchors.${deck}`, `Anker «${id}» hat keinen Börsenwert`));
      }
    }
  }
}

/**
 * A+H companies (D-16): each entry names a listed company once, cites known sources, has the
 * date of meta.asOf, and companies.json holds exactly the value computed from the inputs.
 */
function checkAh(companies: readonly Company[], meta: Meta, ah: AhListings, out: Issue[]): void {
  const byId = new Map(companies.map((c) => [c.id, c]));
  const sources = new Set(meta.sources.map((s) => s.id));
  const values = ahValues(ah);
  if (ah.asOf !== meta.asOf) {
    out.push(error('ah.asOf', `Stand ${ah.asOf} passt nicht zu meta.asOf ${meta.asOf}`));
  }
  for (const s of ah.fx.sources) {
    if (!sources.has(s)) out.push(error('ah.fx.sources', `unbekannte Quelle «${s}»`));
  }
  for (const id of duplicates(ah.companies.map((c) => c.id))) {
    out.push(error('ah.companies', `Firma «${id}» doppelt`));
  }
  for (const entry of ah.companies) {
    const p = `ah.${entry.id}`;
    for (const s of entry.sources) {
      if (!sources.has(s)) out.push(error(`${p}.sources`, `unbekannte Quelle «${s}»`));
    }
    const c = byId.get(entry.id);
    if (c === undefined) {
      out.push(error(p, 'Firma gibt es nicht in companies.json'));
    } else if (c.marketCapUsdBn === null) {
      out.push(error(p, 'Firma ohne Börsenwert (nicht kotiert)'));
    } else if (c.marketCapUsdBn !== values.get(entry.id)) {
      out.push(
        error(
          `${entry.id}.marketCapUsdBn`,
          `${c.marketCapUsdBn} statt ${values.get(entry.id)} aus A+H (D-16); npm run data:ah`,
        ),
      );
    }
  }
}

/** Consistency problems of the data set; an empty list means everything is in order. */
export function validateData(
  companies: readonly Company[],
  meta: Meta,
  options: ValidateOptions = {},
): Issue[] {
  const out: Issue[] = [];
  checkIds(companies, out);
  for (const c of companies) checkGroupFields(c, out);
  checkRanks(companies, meta, out);
  checkKeys(companies, meta, out);
  checkSpelling(companies, meta, out);
  checkTypography(companies, meta, out);
  if (options.anchors) checkAnchors(companies, options.anchors, out);
  if (options.ah) checkAh(companies, meta, options.ah, out);
  if (meta.fx.usdChf < 0.5 || meta.fx.usdChf > 1.5) {
    out.push(warning('meta.fx.usdChf', `ungewöhnlicher Kurs ${meta.fx.usdChf}`));
  }
  return out;
}
