/**
 * Smoke tests of the built app under the GitHub Pages base path (DECISIONS D-05, D-12, D-17):
 * the card mode with flip and sheet, swiping and keys, the styleguide, the disclaimer with the data
 * date, fonts, no horizontal scroll, axe (WCAG 2.2 AA).
 */
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fmtDate } from '../../src/lib/format';

const meta = JSON.parse(readFileSync(new URL('../../data/meta.json', import.meta.url), 'utf8')) as {
  asOf: string;
};

async function noHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function axe(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test.describe('Karten', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./');
  });

  test('shows the first card, the round and the rating buttons on the first screen', async ({
    page,
  }) => {
    await expect(page).toHaveTitle('Börsen-Atlas');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de-CH');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Börsen-Atlas: Karten');
    await expect(page.getByRole('button', { name: 'Schweiz' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('.face-front .card-name')).toHaveText('Roche');
    await expect(page.locator('.progress-count')).toHaveText('0 / 54');
    const viewport = page.viewportSize()!;
    for (const name of ['Nochmal', 'Gewusst']) {
      const box = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    }
    await expect(page.locator('.app-footer p').first()).toHaveText(
      `Börsen-Atlas · Lernhilfe, keine Anlageberatung. Börsenwerte Stand ${fmtDate(meta.asOf)}.`,
    );
  });

  test('turns the card and rates it', async ({ page }) => {
    await page.locator('.face-front').click();
    await expect(page.locator('.flip')).toHaveAttribute('data-flipped', 'true');
    // Screen readers get the value as text; the visible digits roll up to it (ticker).
    await expect(page.locator('.face-back .value-main .sr-only')).toHaveText('USD 391 Mrd.');
    await expect(page.locator('.face-back .value-main .tk-strip').first()).toHaveAttribute(
      'style',
      /translateY\(-30%\)/,
    );
    await expect(page.locator('.face-back figure.sizebar svg')).toHaveAttribute(
      'aria-label',
      /Roche/,
    );
    await axe(page);
    await page.getByRole('button', { name: 'Gewusst', exact: true }).click();
    await expect(page.locator('.face-front .card-name')).toHaveText('Novartis');
    await expect(page.locator('.progress-count')).toHaveText('1 / 54');
    await page.getByRole('button', { name: /Rückgängig/ }).click();
    await expect(page.locator('.face-front .card-name')).toHaveText('Roche');
  });

  test('opens and closes the filter sheet', async ({ page }) => {
    await page.getByRole('button', { name: /Filter und Einstellungen/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Filter und Einstellungen' });
    await expect(dialog).toBeVisible();
    await axe(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('loads the self-hosted fonts, has no horizontal scroll and no axe violations', async ({
    page,
  }) => {
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return {
        ui: document.fonts.check('700 16px "Plus Jakarta Sans"'),
        mono: document.fonts.check('600 16px "JetBrains Mono"'),
      };
    });
    expect(loaded).toEqual({ ui: true, mono: true });
    await noHorizontalScroll(page);
    await axe(page);
  });
});

test.describe('Runde (Lernlogik)', () => {
  const rateCard = async (page: Page, name: 'Gewusst' | 'Nochmal') =>
    page.getByRole('button', { name, exact: true }).click();

  test('fixed round, repetition stack, and the state survives a reload', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: /Filter und Einstellungen/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Privat', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect(page.locator('.progress-count')).toHaveText('0 / 4');
    await expect(page.locator('.face-front .card-name')).toHaveText('Rolex');

    await rateCard(page, 'Nochmal');
    await page.reload();
    await expect(page.locator('.progress-count')).toHaveText('1 / 4');
    await expect(page.locator('.face-front .card-name')).toHaveText('MSC');

    await rateCard(page, 'Gewusst');
    await rateCard(page, 'Nochmal');
    await rateCard(page, 'Gewusst');
    await expect(page.getByRole('heading', { name: 'Runde geschafft' })).toBeVisible();
    await expect(page.locator('.round-score')).toHaveText('2 gewusst2 nochmal');
    await expect(page.getByText('2 Karten nochmal üben?')).toBeVisible();
    await axe(page);

    await page.getByRole('button', { name: 'Nochmal üben' }).click();
    await expect(page.locator('.progress-label')).toHaveText('Wiederholung');
    await expect(page.locator('.progress-count')).toHaveText('0 / 2');
    await expect(page.locator('.face-front .card-name')).toHaveText('Rolex');
    await rateCard(page, 'Gewusst');
    await expect(page.locator('.face-front .card-name')).toHaveText('Vitol');
    await rateCard(page, 'Gewusst');
    await expect(page.getByRole('heading', { name: 'Wiederholung geschafft' })).toBeVisible();
    await expect(page.getByText('nochmal üben?')).toHaveCount(0);
    await page.getByRole('button', { name: 'Neue Runde mit 4 Karten' }).click();
    // Leitner: the cards known twice are mastered and come last; the others first
    await expect(page.locator('.progress-count')).toHaveText('0 / 4');
  });
});

test.describe('Wischen (Karten-Stapel)', () => {
  /** Drags the top card by dx with the mouse; `hold` waits before letting go (no flick). */
  async function drag(page: Page, dx: number, hold = 0): Promise<void> {
    const box = (await page.locator('.stack-top').boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + Math.min(box.height / 2, 220);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y, { steps: 12 });
    if (hold > 0) await page.waitForTimeout(hold);
    await page.mouse.up();
  }

  test('right = gewusst, left = nochmal, short drags spring back; keys and undo', async ({
    page,
  }) => {
    await page.goto('./');
    const name = page.locator('.face-front .card-name');
    const count = page.locator('.progress-count');
    await expect(name).toHaveText('Roche');

    // A short, slow drag is no rating and no tap: the card springs back, unturned.
    await drag(page, 50, 250);
    await expect(count).toHaveText('0 / 54');
    await expect(page.locator('.flip')).toHaveAttribute('data-flipped', 'false');
    await expect(page.locator('.stack-top')).not.toHaveAttribute('style', /translate3d/);

    await drag(page, 220);
    await expect(name).toHaveText('Novartis');
    await expect(count).toHaveText('1 / 54');
    await drag(page, -220);
    await expect(name).toHaveText('Nestlé');
    await expect(page.locator('.progress')).toHaveAttribute('aria-label', /1 gewusst, 1 nochmal/);
    // The leaving cards fly out and are gone.
    await expect(page.locator('.flights')).toHaveCount(0);

    // Keys: space turns, → rates, Z takes it back (the card returns).
    await page.keyboard.press(' ');
    await expect(page.locator('.flip')).toHaveAttribute('data-flipped', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(count).toHaveText('3 / 54');
    await page.keyboard.press('z');
    await expect(count).toHaveText('2 / 54');
    await expect(name).toHaveText('Nestlé');
    await expect(page.locator('.stack-top')).not.toHaveAttribute('style', /translate3d/);
    await noHorizontalScroll(page);
    await axe(page);
  });
});

test('styleguide renders without horizontal scroll or axe violations', async ({ page }) => {
  await page.goto('./styleguide/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Styleguide');
  await expect(page.locator('figure.sizebar')).toHaveCount(7);
  await noHorizontalScroll(page);
  await axe(page);
});
