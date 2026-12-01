/**
 * Smoke test of the built site under the GitHub Pages base path (DECISIONS D-05, D-12):
 * title, disclaimer with the data date, self-hosted fonts, no horizontal scroll, axe.
 */
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fmtDate } from '../../src/lib/format';

const meta = JSON.parse(readFileSync(new URL('../../data/meta.json', import.meta.url), 'utf8')) as {
  asOf: string;
};

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('start page shows title, decks and the disclaimer with the data date', async ({ page }) => {
  await expect(page).toHaveTitle('Börsen-Atlas');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de-CH');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Börsen-Atlas');
  await expect(page.getByRole('list', { name: 'Decks' })).toContainText('Schweiz');
  const disclaimer = page.locator('footer [data-as-of]');
  await expect(disclaimer).toHaveText(
    `Börsen-Atlas · Lernhilfe, keine Anlageberatung. Börsenwerte Stand ${fmtDate(meta.asOf)}.`,
  );
  await expect(disclaimer).toHaveAttribute('data-as-of', meta.asOf);
});

test('fonts are self-hosted and load under the base path', async ({ page }) => {
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      ui: document.fonts.check('700 16px "Plus Jakarta Sans"'),
      mono: document.fonts.check('600 16px "JetBrains Mono"'),
    };
  });
  expect(loaded).toEqual({ ui: true, mono: true });
});

test('no horizontal scroll', async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('no WCAG 2.2 AA violations (axe)', async ({ page }) => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});
