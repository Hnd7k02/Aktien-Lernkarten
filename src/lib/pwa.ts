/**
 * Offline (PWA, DECISIONS D-23): which built files the service worker stores on install. Pure
 * functions; the build step in astro.config.mjs lists dist/ and writes dist/sw.js with them.
 */

/** Font subsets the texts need (German, «», ’ and –); the browser loads no others. */
const FONT_SUBSETS = /-latin(?:-ext)?-\d{3}-normal\.[\w-]+\.woff2$/;

/** Whether a built file (path relative to dist/, with /) belongs in the offline store. */
export function precached(path: string): boolean {
  if (path === 'sw.js' || path.endsWith('.map')) return false;
  // Fontsource ships .woff as a fallback for old browsers and subsets for other scripts.
  if (path.endsWith('.woff')) return false;
  if (path.endsWith('.woff2')) return FONT_SUBSETS.test(path);
  return true;
}

/**
 * URLs to store, sorted: pages as their directory URL («index.html» → «/Aktien-Lernkarten/»),
 * everything else as a file under the base path.
 */
export function precacheUrls(paths: readonly string[], base: string): string[] {
  const root = base.endsWith('/') ? base : `${base}/`;
  return paths
    .map((p) => p.split('\\').join('/'))
    .filter(precached)
    .map((p) => root + p.replace(/(^|\/)index\.html$/, '$1'))
    .sort();
}

const VERSION_SLOT = "'__VERSION__'";
const ASSETS_SLOT = '[/* __ASSETS__ */]';

/** Fills the service worker template (src/pwa/sw.js): cache version and the list of URLs. */
export function fillServiceWorker(
  template: string,
  version: string,
  urls: readonly string[],
): string {
  if (!template.includes(VERSION_SLOT) || !template.includes(ASSETS_SLOT)) {
    throw new Error('Service worker template without its version or asset slot');
  }
  return template
    .replace(VERSION_SLOT, JSON.stringify(version))
    .replace(ASSETS_SLOT, JSON.stringify(urls));
}
