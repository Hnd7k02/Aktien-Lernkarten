/**
 * Number and date formatting for the Börsen-Atlas (de-CH), ported from Forward First.
 *
 * Apostrophe ’ (U+2019) as thousands separator, point as decimal sign, typographic minus (U+2212),
 * percent with a no-break space ("8 %"), currency code first ("USD 391 Mrd.", "CHF 12’669").
 * Implemented by hand instead of Intl so the output does not depend on the browser's ICU version.
 */

export const MINUS = '−';
export const NBSP = '\u00a0';
export const THIN_NBSP = '\u202f';
const GROUP = '’';

/** Unit words for amounts given in billions (Milliarden) and trillions (Billionen). */
export const MRD = 'Mrd.';
export const BIO = 'Bio.';

export interface NumberOptions {
  /** Decimal places (default 0). */
  digits?: number;
  /** Show "+" for positive values. */
  sign?: boolean;
  /** Use thousands separators (default true). */
  group?: boolean;
}

/** Formats a plain number, e.g. fmtNumber(12669.4) → "12’669". */
export function fmtNumber(x: number, opts: NumberOptions = {}): string {
  const { digits = 0, sign = false, group = true } = opts;
  if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? `${MINUS}∞` : '–';
  const fixed = Math.abs(x).toFixed(digits);
  const isZero = Number(fixed) === 0;
  const [int = '0', frac] = fixed.split('.');
  const intGrouped = group ? int.replace(/\B(?=(\d{3})+(?!\d))/g, GROUP) : int;
  const body = frac !== undefined ? `${intGrouped}.${frac}` : intGrouped;
  if (x < 0 && !isZero) return MINUS + body;
  if (sign && !isZero) return `+${body}`;
  return body;
}

/** Percent from a fraction: fmtPct(0.08, 0) → "8 %". */
export function fmtPct(fraction: number, digits = 1, sign = false): string {
  return `${fmtNumber(fraction * 100, { digits, sign })}${NBSP}%`;
}

/** Percent from a value already in percent: fmtPctValue(6.04) → "6.0 %". */
export function fmtPctValue(percent: number, digits = 1, sign = false): string {
  return fmtPct(percent / 100, digits, sign);
}

/** Money: fmtMoney(12669, 'CHF') → "CHF 12’669". */
export function fmtMoney(x: number, ccy: string, digits = 0, sign = false): string {
  return `${ccy}${NBSP}${fmtNumber(x, { digits, sign })}`;
}

/** Drops trailing zeros after the decimal point: "5.10" → "5.1", "2.00" → "2". */
function trimZeros(s: string): string {
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}

/**
 * Amount given in billions as short text: "7.8 Mrd.", "391 Mrd.", "5.14 Bio.".
 * Below 10 Mrd. one decimal, from 10 Mrd. whole numbers, from 1’000 Mrd. trillions with up to
 * two decimals. Trailing zeros are dropped ("1.5 Bio.", "2 Bio."); a value that rounds up into
 * the next tier is shown in that tier (9.96 → "10 Mrd.", 999.6 → "1 Bio.").
 */
export function fmtBn(bn: number): string {
  if (!Number.isFinite(bn)) return fmtNumber(bn);
  const abs = Math.abs(bn);
  const oneDecimal = abs.toFixed(1);
  let body: string;
  let unit = MRD;
  if (Number(oneDecimal) < 10) {
    body = trimZeros(oneDecimal);
  } else if (Math.round(abs) < 1000) {
    body = String(Math.round(abs));
  } else {
    const [int = '0', frac] = trimZeros((abs / 1000).toFixed(2)).split('.');
    body = fmtNumber(Number(int)) + (frac ? `.${frac}` : '');
    unit = BIO;
  }
  const sign = bn < 0 && body !== '0' ? MINUS : '';
  return `${sign}${body}${NBSP}${unit}`;
}

/** Amount in billions of US dollars: fmtUsdBn(390.5) → "USD 391 Mrd.". */
export function fmtUsdBn(usdBn: number): string {
  return `USD${NBSP}${fmtBn(usdBn)}`;
}

/** Amount in billions of US dollars converted to francs: fmtChfBn(390.5, 0.84) → "CHF 328 Mrd.". */
export function fmtChfBn(usdBn: number, usdChf: number): string {
  return `CHF${NBSP}${fmtBn(usdBn * usdChf)}`;
}

/**
 * A size ratio as factor: "1.9×", "12×", "0.42×".
 * From 10 whole numbers, from 1 one decimal, below 1 two significant digits; trailing zeros are
 * dropped ("2×").
 */
export function fmtFactor(r: number): string {
  if (!Number.isFinite(r) || r <= 0) return '–';
  let body: string;
  if (Number(r.toFixed(1)) >= 10) body = fmtNumber(r);
  else if (r >= 0.995) body = trimZeros(r.toFixed(1));
  else body = trimZeros(r.toPrecision(2));
  return `${body}×`;
}

const MONTHS = [
  'Jan.',
  'Feb.',
  'März',
  'Apr.',
  'Mai',
  'Juni',
  'Juli',
  'Aug.',
  'Sept.',
  'Okt.',
  'Nov.',
  'Dez.',
];
const MONTHS_LONG = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
];

/** Splits an ISO date "YYYY-MM-DD" and checks that the day exists. */
export function parseIsoDate(iso: string): [number, number, number] {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`Invalid ISO date: ${iso}`);
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
    throw new Error(`Invalid ISO date: ${iso}`);
  }
  return [y, mo, d];
}

/** Date: "30.11.2026". Input ISO "YYYY-MM-DD". */
export function fmtDate(iso: string): string {
  const [y, mo, d] = parseIsoDate(iso);
  return `${String(d).padStart(2, '0')}.${String(mo).padStart(2, '0')}.${y}`;
}

/** Month and year: "Nov. 2026". */
export function fmtMonthYear(iso: string): string {
  const [y, mo] = parseIsoDate(iso);
  return `${MONTHS[mo - 1]} ${y}`;
}

/** Long date: "30. November 2026". */
export function fmtDateLong(iso: string): string {
  const [y, mo, d] = parseIsoDate(iso);
  return `${d}. ${MONTHS_LONG[mo - 1]} ${y}`;
}
