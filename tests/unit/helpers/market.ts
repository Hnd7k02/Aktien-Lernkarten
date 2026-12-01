/**
 * Synthetic companiesmarketcap.com exports built from the real data, so the update tests keep
 * working when companies are added. Header and number format follow the site's CSV export:
 * Rank,Name,Symbol,marketcap,price (USD),country (market cap in USD).
 */
import { DATA_UPDATE } from '@/config';
import { tickerSymbols } from '@/lib/data/update';
import type { Company } from '@/lib/data/types';

export interface ExtraRow {
  name: string;
  symbol: string;
  capUsdBn: number;
  country: string;
}

const COUNTRY = { ch: 'Switzerland', us: 'United States', world: 'Japan' } as const;

function quote(s: string): string {
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * One row per listed company, its value multiplied by `factor` (per id via `factors`).
 * The symbol is the home symbol derived from the ticker; companies without one get a symbol that
 * matches nothing, so they are found by name.
 */
export function syntheticCsv(
  companies: readonly Company[],
  options: {
    factor?: number;
    factors?: Record<string, number>;
    skip?: readonly string[];
    extra?: readonly ExtraRow[];
  } = {},
): string {
  const { factor = 1, factors = {}, skip = [], extra = [] } = options;
  const lines = ['Rank,Name,Symbol,marketcap,price (USD),country'];
  let rank = 0;
  for (const c of companies) {
    if (c.marketCapUsdBn === null || skip.includes(c.id)) continue;
    rank += 1;
    const symbol = tickerSymbols(c.ticker, DATA_UPDATE.exchangeSuffix)[0] ?? `ZZ${rank}`;
    const cap = Math.round(c.marketCapUsdBn * (factors[c.id] ?? factor) * 1e9);
    lines.push([rank, quote(c.name), symbol, cap, '100.00', COUNTRY[c.deck]].join(','));
  }
  for (const e of extra) {
    rank += 1;
    lines.push(
      [rank, quote(e.name), e.symbol, Math.round(e.capUsdBn * 1e9), '1.00', e.country].join(','),
    );
  }
  return `${lines.join('\n')}\n`;
}
