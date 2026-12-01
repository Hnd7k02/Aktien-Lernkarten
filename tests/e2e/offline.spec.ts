/**
 * Home screen app and offline use (MASTER_PROMPT phase 5, DECISIONS D-23): manifest and icons are
 * linked, the service worker stores the app, and after that the app runs without network.
 * Playwright switches service workers offline only in Chromium, so WebKit skips this test.
 */
import { expect, test } from '@playwright/test';

test('installs as an app and runs offline', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'offline service workers are driven in Chromium only');
  await page.goto('./');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    '/Aktien-Lernkarten/manifest.webmanifest',
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/Aktien-Lernkarten/icons/apple-touch-icon.png',
  );
  const manifest = (await (await page.request.get('manifest.webmanifest')).json()) as {
    display: string;
    start_url: string;
    icons: { src: string; purpose: string }[];
  };
  expect(manifest.display).toBe('standalone');
  expect(manifest.start_url).toBe('./');
  for (const icon of manifest.icons) {
    expect((await page.request.get(icon.src)).ok()).toBe(true);
  }

  // The worker installs, stores the app and takes over the page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.face-front .card-name')).toHaveText('Roche');
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return (
      document.fonts.check('800 16px "Plus Jakarta Sans"') &&
      document.fonts.check('600 16px "JetBrains Mono"')
    );
  });
  expect(fonts).toBe(true);
  // Learning works offline: rate a card, switch to the overview.
  await page.getByRole('button', { name: 'Gewusst', exact: true }).click();
  await expect(page.locator('.progress-count')).toHaveText('1 / 54');
  await page
    .locator('.tabbar')
    .getByRole('button', { name: /Übersicht/ })
    .click();
  await expect(page.locator('.tm-tile')).toHaveCount(50);
  await context.setOffline(false);
});
