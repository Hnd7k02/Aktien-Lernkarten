/**
 * Structural check of the raw JSON (DECISIONS D-08): every field present, of the right type, and no
 * unknown fields. Runs in the unit tests and in data:update before anything is written. The
 * consistency rules (ranks, keys, groups) live in validate.ts.
 */
import { parseIsoDate } from '../format';
import { error, type Issue } from './issues';
import { DECK_IDS, GROUP_IDS } from './types';

type Check = (value: unknown, path: string, out: Issue[]) => void;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const text: Check = (v, path, out) => {
  if (typeof v !== 'string') out.push(error(path, 'Text erwartet'));
  else if (v.trim() === '') out.push(error(path, 'leerer Text'));
  else if (v !== v.trim()) out.push(error(path, 'Leerzeichen am Anfang oder Ende'));
};

const positive: Check = (v, path, out) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) {
    out.push(error(path, 'positive Zahl erwartet'));
  }
};

const positiveInt: Check = (v, path, out) => {
  if (typeof v !== 'number' || !Number.isInteger(v) || v <= 0) {
    out.push(error(path, 'ganze Zahl ab 1 erwartet'));
  }
};

const isoDate: Check = (v, path, out) => {
  if (typeof v !== 'string') {
    out.push(error(path, 'Datum JJJJ-MM-TT erwartet'));
    return;
  }
  try {
    parseIsoDate(v);
  } catch {
    out.push(error(path, `Datum JJJJ-MM-TT erwartet, ist «${v}»`));
  }
};

const httpsUrl: Check = (v, path, out) => {
  text(v, path, out);
  if (typeof v === 'string' && !/^https:\/\/[^\s]+$/.test(v)) {
    out.push(error(path, 'https-Adresse erwartet'));
  }
};

function nullable(check: Check): Check {
  return (v, path, out) => {
    if (v !== null) check(v, path, out);
  };
}

function oneOf(allowed: readonly string[]): Check {
  return (v, path, out) => {
    if (typeof v !== 'string' || !allowed.includes(v)) {
      out.push(error(path, `einer von ${allowed.join(', ')} erwartet`));
    }
  };
}

function listOf(check: Check): Check {
  return (v, path, out) => {
    if (!Array.isArray(v)) out.push(error(path, 'Liste erwartet'));
    else v.forEach((item, i) => check(item, `${path}[${i}]`, out));
  };
}

function recordOf(check: Check): Check {
  return (v, path, out) => {
    if (!isRecord(v)) out.push(error(path, 'Objekt erwartet'));
    else for (const [k, item] of Object.entries(v)) check(item, `${path}.${k}`, out);
  };
}

function shape(spec: Record<string, Check>): Check {
  return (v, path, out) => {
    if (!isRecord(v)) {
      out.push(error(path, 'Objekt erwartet'));
      return;
    }
    for (const [key, check] of Object.entries(spec)) {
      if (!(key in v)) out.push(error(`${path}.${key}`, 'Feld fehlt'));
      else check(v[key], `${path}.${key}`, out);
    }
    for (const key of Object.keys(v)) {
      if (!(key in spec)) out.push(error(`${path}.${key}`, 'unbekanntes Feld'));
    }
  };
}

const company = shape({
  id: text,
  deck: oneOf(DECK_IDS),
  group: oneOf(GROUP_IDS),
  rank: nullable(positiveInt),
  name: text,
  aliases: listOf(text),
  ticker: text,
  hq: text,
  country: text,
  sector: text,
  marketCapUsdBn: nullable(positive),
  valuation: nullable(shape({ usdBn: positive, note: text })),
  revenueNote: nullable(text),
  badge: nullable(text),
  listingNote: nullable(text),
  summary: text,
  facts: listOf(text),
  ai: nullable(shape({ stations: listOf(text), role: text })),
  mnemonic: nullable(text),
  sources: listOf(text),
});

const deck = shape({ label: text, ranked: positiveInt, definition: text });

const meta = shape({
  asOf: isoDate,
  asOfNote: text,
  fx: shape({ usdChf: positive, note: text }),
  decks: shape(Object.fromEntries(DECK_IDS.map((d) => [d, deck]))),
  groups: shape(Object.fromEntries(GROUP_IDS.map((g) => [g, text]))),
  sectors: recordOf(text),
  countries: recordOf(text),
  aiChain: listOf(shape({ id: text, title: text, description: text })),
  sources: listOf(shape({ id: text, title: text, url: httpsUrl })),
});

const ahListings = shape({
  asOf: isoDate,
  note: text,
  fx: shape({ usdCny: positive, hkdCny: positive, note: text, sources: listOf(text) }),
  companies: listOf(
    shape({
      id: text,
      aShares: positiveInt,
      aPriceCny: positive,
      hShares: positiveInt,
      hPriceHkd: positive,
      note: nullable(text),
      sources: listOf(text),
    }),
  ),
});

/** Structural problems of data/ah-listings.json (D-16); empty if the shape is right. */
export function checkAhShape(raw: unknown): Issue[] {
  const out: Issue[] = [];
  ahListings(raw, 'ah', out);
  return out;
}

/** Path prefix of a company: its id if it has one, else its position. */
function companyPath(c: unknown, index: number): string {
  return isRecord(c) && typeof c.id === 'string' && c.id !== '' ? c.id : `companies[${index}]`;
}

/** Structural problems of the raw companies.json and meta.json; empty if the shape is right. */
export function checkShape(companies: unknown, metaJson: unknown): Issue[] {
  const out: Issue[] = [];
  if (!Array.isArray(companies)) out.push(error('companies', 'Liste erwartet'));
  else companies.forEach((c, i) => company(c, companyPath(c, i), out));
  meta(metaJson, 'meta', out);
  return out;
}
