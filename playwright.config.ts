/**
 * End-to-end tests against the built site (`npm run build` first), served by `astro preview`
 * under the same base path as GitHub Pages (DECISIONS D-05, D-12).
 *
 * Projects: WebKit iPhone 390 × 844, WebKit iPad 820 × 1180, Chromium 1440 × 900 and
 * Chromium 390 × 844 with touch. The build sandbox has no WebKit; run locally with
 * `npm run e2e -- --project=chromium-390 --project=chromium-1440`. CI runs all projects.
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;
const BASE = (process.env.BASE_PATH ?? '/Aktien-Lernkarten').replace(/\/?$/, '/');
const ORIGIN = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `${ORIGIN}${BASE}`,
    // Traces cost CPU on every test; keep them only for failures in CI.
    trace: process.env.CI ? 'retain-on-failure' : 'off',
  },
  webServer: {
    command: `npx astro preview --port ${PORT}`,
    // Astro 7 detaches preview and dev servers by default; Playwright needs them in the foreground.
    env: { ASTRO_PREVIEW_BACKGROUND: '0', ASTRO_DEV_BACKGROUND: '0' },
    url: `${ORIGIN}${BASE}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    {
      name: 'webkit-iphone',
      use: { ...devices['iPhone 14'], viewport: { width: 390, height: 844 } },
    },
    {
      name: 'webkit-ipad',
      use: { ...devices['iPad Pro 11'], viewport: { width: 820, height: 1180 } },
    },
    {
      name: 'chromium-1440',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'chromium-390',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      },
    },
  ],
});
