import { describe, expect, it } from 'vitest';
import { DUEL } from '@/config';
import { COMPANIES, META, companyById, sizeUsdBn } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import { fmtUsdBn } from '@/lib/format';
import { duelPair, duelText, duelWinner } from '@/lib/modes/duel';
import { fold, search, sortCompanies } from '@/lib/modes/overview';
import { quizKinds, quizQuestion, roundSig, sizeOptions, type QuizKind } from '@/lib/modes/quiz';
import { pickFresh, pickOne, pickOthers, shuffle } from '@/lib/modes/random';
import { REDACTED, redact, whoQuestion } from '@/lib/modes/who';
import { squarify } from '@/lib/treemap';

/** Seeded random numbers (mulberry32), so every run asks the same questions. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const c = (id: string): Company => companyById(id)!;
const deck = (d: string): Company[] => COMPANIES.filter((x) => x.deck === d);

describe('random helpers', () => {
  it('shuffles without losing anything and picks the preferred ones first', () => {
    const r = seeded(1);
    const list = [1, 2, 3, 4, 5, 6, 7, 8];
    expect([...shuffle(list, r)].sort()).toEqual(list);
    expect(pickOne(['a'], r)).toBe('a');
    expect(pickOne(['a', 'b'], () => 0.999999)).toBe('b');
    const others = pickOthers(4, list, 3, (x) => x % 2 === 0, r);
    expect(others).toHaveLength(3);
    expect(others).not.toContain(4);
    expect(others.every((x) => x % 2 === 0)).toBe(true);
  });

  it('avoids recently asked items while others are left', () => {
    const items = [{ id: 'a' }, { id: 'b' }];
    expect(pickFresh(items, ['a'], seeded(2))?.id).toBe('b');
    expect(pickFresh(items, ['a', 'b'], seeded(2))).not.toBeNull();
    expect(pickFresh([], [], seeded(2))).toBeNull();
  });
});

describe('Wer bin ich?', () => {
  it('blacks out name and aliases, case-insensitive and longest first', () => {
    expect(redact('Nestlé ist gross. NESTLÉ auch.', c('nestle'))).toBe(
      `${REDACTED} ist gross. ${REDACTED} auch.`,
    );
    // «Zurich Insurance» before its alias «Zurich»
    expect(redact('Die Zurich Insurance und die Zurich', c('zurich'))).toBe(
      `Die ${REDACTED} und die ${REDACTED}`,
    );
    // special characters in names are no regular expressions
    expect(redact('Kühne+Nagel und Kuehne+Nagel', c('kuehne'))).toBe(`${REDACTED} und ${REDACTED}`);
  });

  it('only blacks out whole words; short codes only in their spelling (v1 bug)', () => {
    const st = c('stmicro');
    expect(redact('Chiphersteller für Leistungs-Chips', st)).toBe(
      'Chiphersteller für Leistungs-Chips',
    );
    expect(redact('ST und STMicro, nicht St. Gallen', st)).toBe(
      `${REDACTED} und ${REDACTED}, nicht St. Gallen`,
    );
    expect(redact('Roches Umsatz, Roche-Gruppe', c('roche'))).toBe(
      `${REDACTED} Umsatz, ${REDACTED}-Gruppe`,
    );
    // no company description keeps its own name
    for (const x of COMPANIES) {
      expect(redact(x.summary, x).toLowerCase()).not.toContain(x.name.toLowerCase());
    }
  });

  it('asks four names from the deck, the same sector first, the answer among them', () => {
    const r = seeded(3);
    for (let i = 0; i < 40; i++) {
      const q = whoQuestion(deck('ch'), deck('ch'), r)!;
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.id);
      const answer = c(q.id);
      const sameSector = deck('ch').filter((x) => x.sector === answer.sector).length - 1;
      const others = q.options.filter((id) => id !== q.id).map(c);
      expect(others.every((x) => x.deck === 'ch')).toBe(true);
      expect(others.filter((x) => x.sector === answer.sector).length).toBe(Math.min(3, sameSector));
    }
  });

  it('avoids the last companies and gives up without cards', () => {
    const pool = deck('us').slice(0, 2);
    expect(whoQuestion(pool, deck('us'), seeded(4), [pool[0]!.id])!.id).toBe(pool[1]!.id);
    expect(whoQuestion([], deck('us'), seeded(4))).toBeNull();
    expect(whoQuestion(pool, pool, seeded(4))).toBeNull();
  });
});

describe('Grösser?', () => {
  it('pairs companies with a size, 1.2× to 40× apart', () => {
    const r = seeded(5);
    for (let i = 0; i < 60; i++) {
      const p = duelPair(deck('ch'), r)!;
      const [a, b] = p.ids.map(c) as [Company, Company];
      expect(a.id).not.toBe(b.id);
      const ratio = Math.max(sizeUsdBn(a)!, sizeUsdBn(b)!) / Math.min(sizeUsdBn(a)!, sizeUsdBn(b)!);
      expect(ratio).toBeGreaterThanOrEqual(DUEL.minRatio);
      expect(ratio).toBeLessThanOrEqual(DUEL.maxRatio);
    }
    // Rolex has no size: never in a duel
    expect(duelPair([c('rolex'), c('ubs')], r)).toBeNull();
    // two of the same size still make a pair (Allwyn and PSP: USD 8.1 Mrd. each)
    expect([...duelPair([c('allwyn'), c('psp')], r)!.ids].sort()).toEqual(['allwyn', 'psp']);
    expect(duelPair([c('ubs')], r)).toBeNull();
  });

  it('names the winner and the factor', () => {
    expect(duelWinner(c('ubs'), c('nestle')).id).toBe(
      sizeUsdBn(c('ubs'))! > sizeUsdBn(c('nestle'))! ? 'ubs' : 'nestle',
    );
    expect(duelText(c('roche'), c('ubs'))).toMatch(
      /^Roche ist \d+(\.\d)?× so viel wert wie UBS\.$/,
    );
  });
});

describe('Quiz', () => {
  it('weights the kinds as in v1 and only asks what a company has', () => {
    expect(quizKinds(c('rolex'))).toEqual(['what', 'what', 'where']);
    expect(quizKinds(c('nvidia'))).toEqual(['what', 'what', 'where', 'size', 'size', 'ai', 'ai']);
  });

  it('asks every kind with four answers, exactly one right', () => {
    const r = seeded(6);
    const seen = new Set<QuizKind>();
    for (let i = 0; i < 200; i++) {
      const q = quizQuestion(COMPANIES, COMPANIES, r)!;
      seen.add(q.kind);
      expect(q.options).toHaveLength(4);
      expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      expect(new Set(q.options.map((o) => o.label)).size).toBe(4);
      const answer = c(q.id);
      const right = q.options.find((o) => o.correct)!.label;
      if (q.kind === 'what') expect(right).toBe(redact(answer.summary, answer));
      if (q.kind === 'ai') {
        expect(right).toBe(META.aiChain.find((s) => s.id === answer.ai!.stations[0])!.title);
      }
      if (q.kind === 'where') {
        expect(right).toBe(answer.deck === 'world' ? META.countries[answer.country] : answer.hq);
      }
    }
    expect([...seen].sort()).toEqual(['ai', 'size', 'what', 'where']);
    expect(quizQuestion([], COMPANIES, r)).toBeNull();
  });

  it('offers sizes in ascending order, within 1 Mrd. to 9 Bio.', () => {
    const opts = sizeOptions(391, seeded(7));
    expect(opts).toHaveLength(4);
    expect(opts.filter((o) => o.correct).map((o) => o.label)).toEqual([fmtUsdBn(390)]);
    expect([roundSig(391), roundSig(1173), roundSig(7.84), roundSig(0)]).toEqual([
      390, 1200, 7.8, 0,
    ]);
    const values = opts.map((o) => Number(o.label.replace(/[^\d.]/g, '')));
    const inMrd = opts.map((o, i) => (o.label.includes('Bio.') ? values[i]! * 1000 : values[i]!));
    expect(inMrd).toEqual([...inMrd].sort((a, b) => a - b));
    // a tiny value: only multiples above 1 Mrd. are left
    expect(sizeOptions(2, seeded(7)).every((o) => !o.label.includes('0.'))).toBe(true);
  });
});

describe('Übersicht', () => {
  it('finds companies without accents, by every word, and sorts', () => {
    expect(fold('Nestlé Zürich')).toBe('nestle zurich');
    expect(search(COMPANIES, 'nestle').map((x) => x.id)).toContain('nestle');
    expect(search(COMPANIES, 'zurich insurance').map((x) => x.id)).toEqual(['zurich']);
    expect(search(COMPANIES, '  ')).toHaveLength(COMPANIES.length);
    expect(search(COMPANIES, 'xyzxyz')).toEqual([]);
    const byValue = sortCompanies(deck('ch'), 'value');
    expect(sizeUsdBn(byValue[0]!)).toBe(Math.max(...deck('ch').map((x) => sizeUsdBn(x) ?? 0)));
    expect(sizeUsdBn(byValue.at(-1)!)).toBeNull();
    const byName = sortCompanies(deck('ch'), 'name').map((x) => x.name);
    expect(byName).toEqual([...byName].sort((a, b) => a.localeCompare(b, 'de-CH')));
    expect(sortCompanies(deck('ch'), 'rank')).toEqual(deck('ch'));
  });
});

describe('Treemap', () => {
  const items = deck('ch')
    .filter((x) => sizeUsdBn(x) !== null)
    .map((x) => ({ id: x.id, value: sizeUsdBn(x)! }));

  it('fills the area, proportional to the values, without overlaps', () => {
    const W = 358;
    const H = 430;
    const rects = squarify(items, W, H);
    expect(rects).toHaveLength(items.length);
    const total = items.reduce((a, b) => a + b.value, 0);
    const area = rects.reduce((a, r) => a + r.w * r.h, 0);
    expect(area).toBeCloseTo(W * H, 3);
    for (const r of rects) {
      expect(r.w * r.h).toBeCloseTo((r.value / total) * W * H, 3);
      expect(r.x).toBeGreaterThanOrEqual(-1e-6);
      expect(r.y).toBeGreaterThanOrEqual(-1e-6);
      expect(r.x + r.w).toBeLessThanOrEqual(W + 1e-6);
      expect(r.y + r.h).toBeLessThanOrEqual(H + 1e-6);
    }
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i]!;
        const b = rects[j]!;
        const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        expect(overlapX <= 1e-6 || overlapY <= 1e-6).toBe(true);
      }
    }
    // biggest first, top left, and not too thin
    expect(rects[0]!.id).toBe(items.reduce((a, b) => (b.value > a.value ? b : a)).id);
    expect(rects[0]!.x + rects[0]!.y).toBe(0);
    const aspect = (r: { w: number; h: number }): number => Math.max(r.w / r.h, r.h / r.w);
    expect(aspect(rects[0]!)).toBeLessThan(3);
  });

  it('skips empty values and empty areas', () => {
    expect(squarify([{ id: 'a', value: 0 }], 10, 10)).toEqual([]);
    expect(squarify(items, 0, 10)).toEqual([]);
    expect(squarify([{ id: 'a', value: 5 }], 10, 20)).toEqual([
      { id: 'a', value: 5, x: 0, y: 0, w: 10, h: 20 },
    ]);
  });
});
