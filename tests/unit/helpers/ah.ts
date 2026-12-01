/**
 * A+H inputs of 30.11.2026 (DECISIONS D-16) as test data. Sources point to an existing general
 * source, so the tests do not depend on the source entries in data/meta.json.
 */
import type { AhListings } from '@/lib/data/ah';

const AH: AhListings = {
  asOf: '2026-11-30',
  note: 'Testdaten',
  fx: {
    usdCny: 6.708,
    hkdCny: 0.85656,
    note: 'CFETS-Mittelkurs 30.11.2026',
    sources: ['cmc-global'],
  },
  companies: [
    {
      id: 'icbc',
      aShares: 269_612_212_539,
      aPriceCny: 9,
      hShares: 86_794_044_550,
      hPriceHkd: 7.69,
      note: null,
      sources: ['cmc-global'],
    },
    {
      id: 'abc',
      aShares: 319_244_210_777,
      aPriceCny: 7.69,
      hShares: 30_738_823_096,
      hPriceHkd: 6.57,
      note: 'H-Kurs aus einer Quelle',
      sources: ['cmc-global'],
    },
    {
      id: 'ccb',
      aShares: 21_183_061_579,
      aPriceCny: 12.33,
      hShares: 240_417_319_880,
      hPriceHkd: 10.17,
      note: null,
      sources: ['cmc-global'],
    },
    {
      id: 'boc',
      aShares: 238_590_135_419,
      aPriceCny: 7.29,
      hShares: 83_622_276_395,
      hPriceHkd: 6.1,
      note: null,
      sources: ['cmc-global'],
    },
  ],
};

/** A fresh copy that a test may change. */
export function ahFixture(changes: Partial<AhListings> = {}): AhListings {
  return { ...structuredClone(AH), ...changes };
}
