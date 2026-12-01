/**
 * Companies listed with A shares (Shanghai or Shenzhen, in CNY) and H shares (Hong Kong, in HKD)
 * are valued with both share classes (DECISIONS D-16):
 *
 *   market cap = A shares × A price + H shares × H price, in USD at the CFETS central parity rates
 *   of the same day (USD/CNY and HKD/CNY).
 *
 * companiesmarketcap.com multiplies all shares with the price of one class, which makes these
 * companies incomparable; the inputs live in data/ah-listings.json instead.
 */

export interface AhFx {
  /** CNY per USD (CFETS central parity). */
  usdCny: number;
  /** CNY per HKD (CFETS central parity). */
  hkdCny: number;
  note: string;
  sources: string[];
}

export interface AhCompany {
  /** Company id in data/companies.json. */
  id: string;
  aShares: number;
  /** Closing price of the A share in CNY. */
  aPriceCny: number;
  hShares: number;
  /** Closing price of the H share in HKD. */
  hPriceHkd: number;
  /** Caveat about the inputs, e.g. a price from one source only. */
  note: string | null;
  sources: string[];
}

export interface AhListings {
  /** Date of prices and rates, ISO "YYYY-MM-DD"; must equal meta.asOf. */
  asOf: string;
  note: string;
  fx: AhFx;
  companies: AhCompany[];
}

/** Market cap in billions of USD from both share classes. */
export function ahCapUsdBn(c: AhCompany, fx: Pick<AhFx, 'usdCny' | 'hkdCny'>): number {
  const aUsd = (c.aShares * c.aPriceCny) / fx.usdCny;
  const hUsd = (c.hShares * c.hPriceHkd * fx.hkdCny) / fx.usdCny;
  return (aUsd + hUsd) / 1e9;
}

/** HKD per USD as cross rate of the two CFETS rates, e.g. 7.8313. */
export function usdHkd(fx: Pick<AhFx, 'usdCny' | 'hkdCny'>): number {
  return fx.usdCny / fx.hkdCny;
}

/** Value per company id, rounded to one decimal like marketCapUsdBn in companies.json. */
export function ahValues(ah: AhListings): Map<string, number> {
  return new Map(ah.companies.map((c) => [c.id, Math.round(ahCapUsdBn(c, ah.fx) * 10) / 10]));
}

/** Premium of the A share over the H share in the same currency, e.g. 0.366 for 36.6 %. */
export function aPremium(c: AhCompany, fx: Pick<AhFx, 'hkdCny'>): number {
  return c.aPriceCny / (c.hPriceHkd * fx.hkdCny) - 1;
}
