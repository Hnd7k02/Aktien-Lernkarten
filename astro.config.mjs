// @ts-check
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import { fillServiceWorker, precacheUrls } from './src/lib/pwa.ts';

// No network calls in build or CI (DECISIONS D-14): Astro records anonymous telemetry after it
// has loaded this file, so switching it off here covers build, preview, sync, dev and check.
process.env.ASTRO_TELEMETRY_DISABLED ??= '1';

// GitHub Pages project site: https://hnd7k02.github.io/Aktien-Lernkarten/ (DECISIONS D-05).
// SITE and BASE_PATH override both, e.g. BASE_PATH=/ for a custom domain.
const site = process.env.SITE ?? 'https://hnd7k02.github.io';
const base = process.env.BASE_PATH ?? '/Aktien-Lernkarten';

/**
 * All files below `dir`, relative and with «/».
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
async function listFiles(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((e) => e.isFile())
    .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join('/'))
    .sort();
}

/**
 * Offline (DECISIONS D-23): after the build, writes dist/sw.js from the hand-written worker in
 * src/pwa/sw.js, with the files to store and a version from their contents. No library.
 * @returns {import('astro').AstroIntegration}
 */
function serviceWorker() {
  return {
    name: 'boersen-atlas:service-worker',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const paths = (await listFiles(root)).filter((p) => p !== 'sw.js');
        const template = await readFile(new URL('./src/pwa/sw.js', import.meta.url), 'utf8');
        // A new version whenever a built file or the worker itself changes.
        const hash = createHash('sha256').update(template);
        for (const p of paths) hash.update(p).update(await readFile(join(root, p)));
        const version = hash.digest('hex').slice(0, 12);
        const urls = precacheUrls(paths, base);
        await writeFile(join(root, 'sw.js'), fillServiceWorker(template, version, urls));
        logger.info(`sw.js: ${urls.length} files offline, version ${version}`);
      },
    },
  };
}

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [preact(), serviceWorker()],
  devToolbar: { enabled: false },
  // HTML-aware whitespace compression (Astro 7 defaults to JSX rules, which can eat spaces).
  compressHTML: true,
});
