import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fillServiceWorker, precached, precacheUrls } from '@/lib/pwa';

describe('offline store (service worker)', () => {
  it('keeps pages, scripts, styles, icons and the Latin font subsets', () => {
    expect(precached('index.html')).toBe(true);
    expect(precached('_astro/App.abc123.js')).toBe(true);
    expect(precached('_astro/shell.abc.css')).toBe(true);
    expect(precached('icons/icon-192.png')).toBe(true);
    expect(precached('_astro/plus-jakarta-sans-latin-400-normal.Dhut76fR.woff2')).toBe(true);
    expect(precached('_astro/plus-jakarta-sans-latin-ext-800-normal.B6Bj-B2Ju.woff2')).toBe(true);
    // not needed: other scripts, old .woff, source maps, the worker itself
    expect(precached('_astro/jetbrains-mono-cyrillic-500-normal.DmUKJPL_.woff2')).toBe(false);
    expect(precached('_astro/plus-jakarta-sans-vietnamese-400-normal.Cg2kxhWu.woff2')).toBe(false);
    expect(precached('_astro/plus-jakarta-sans-latin-400-normal.BDKaGhyp.woff')).toBe(false);
    expect(precached('_astro/App.js.map')).toBe(false);
    expect(precached('sw.js')).toBe(false);
  });

  it('maps files to URLs under the base path, pages as directories', () => {
    expect(
      precacheUrls(
        ['index.html', 'styleguide\\index.html', '_astro/a.js', 'sw.js', 'favicon.svg'],
        '/Aktien-Lernkarten',
      ),
    ).toEqual([
      '/Aktien-Lernkarten/',
      '/Aktien-Lernkarten/_astro/a.js',
      '/Aktien-Lernkarten/favicon.svg',
      '/Aktien-Lernkarten/styleguide/',
    ]);
    expect(precacheUrls(['index.html'], '/')).toEqual(['/']);
  });

  it('fills the hand-written worker and refuses a template without slots', () => {
    const template = readFileSync(new URL('../../src/pwa/sw.js', import.meta.url), 'utf8');
    const sw = fillServiceWorker(template, 'abc123', ['/x/', '/x/a.js']);
    expect(sw).toContain('const VERSION = "abc123";');
    expect(sw).toContain('const ASSETS = ["/x/","/x/a.js"];');
    expect(sw).not.toContain('__ASSETS__');
    expect(() => fillServiceWorker('const VERSION = 1;', 'v', [])).toThrow(/slot/);
  });
});
