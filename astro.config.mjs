// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

// No network calls in build or CI (DECISIONS D-14): Astro records anonymous telemetry after it
// has loaded this file, so switching it off here covers build, preview, sync, dev and check.
process.env.ASTRO_TELEMETRY_DISABLED ??= '1';

// GitHub Pages project site: https://hnd7k02.github.io/Aktien-Lernkarten/ (DECISIONS D-05).
// SITE and BASE_PATH override both, e.g. BASE_PATH=/ for a custom domain.
const site = process.env.SITE ?? 'https://hnd7k02.github.io';
const base = process.env.BASE_PATH ?? '/Aktien-Lernkarten';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [preact()],
  devToolbar: { enabled: false },
  // HTML-aware whitespace compression (Astro 7 defaults to JSX rules, which can eat spaces).
  compressHTML: true,
});
