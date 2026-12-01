/**
 * Renders the app icons from src/pwa/icon.svg and icon-maskable.svg to public/icons/ (D-23):
 * apple-touch-icon (180), 192, 512 and maskable 512. Needs a local Chromium for Playwright; the
 * PNGs are committed, so neither the build nor CI runs this. `npm run icons`.
 */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const SRC = new URL('../src/pwa/', import.meta.url);
const DIR = new URL('../public/icons/', import.meta.url);
const JOBS: { svg: string; size: number; out: string }[] = [
  { svg: 'icon.svg', size: 180, out: 'apple-touch-icon.png' },
  { svg: 'icon.svg', size: 192, out: 'icon-192.png' },
  { svg: 'icon.svg', size: 512, out: 'icon-512.png' },
  { svg: 'icon-maskable.svg', size: 512, out: 'icon-maskable-512.png' },
];

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const job of JOBS) {
  const svg = readFileSync(new URL(job.svg, SRC)).toString('base64');
  await page.setViewportSize({ width: job.size, height: job.size });
  await page.setContent(
    `<html><body style="margin:0"><img src="data:image/svg+xml;base64,${svg}" width="${job.size}" height="${job.size}" style="display:block"></body></html>`,
  );
  await page.screenshot({ path: new URL(job.out, DIR).pathname, omitBackground: false });
  console.log(`${job.out} (${job.size} px)`);
}
await browser.close();
