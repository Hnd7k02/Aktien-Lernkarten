/*
 * Börsen-Atlas service worker (DECISIONS D-23), hand-written. The build copies it to dist/sw.js
 * and fills in VERSION and ASSETS (src/lib/pwa.ts). Everything the app needs is stored on
 * install, so the app opens and runs offline; there are no requests to other hosts.
 *
 * Pages: from the network when it answers within 3 s (so a new version arrives), otherwise the
 * stored copy. Files: built files have content hashes in their names, so the stored copy is
 * always right; anything else is stored when it is first used. Lookups ignore «Vary»: scripts
 * and fonts are requested with an Origin header the stored copies were not, and a server that
 * answers «Vary: Origin» would otherwise make every lookup miss offline.
 */
const VERSION = '__VERSION__';
const ASSETS = [/* __ASSETS__ */];
const PREFIX = 'boersen-atlas-';
const CACHE = PREFIX + VERSION;
const SCOPE = new URL(self.registration.scope).pathname;
const PAGE_TIMEOUT_MS = 3000;
const MATCH = { ignoreVary: true };

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function store(request, response) {
  if (response.ok && response.type === 'basic') {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
}

async function page(request) {
  const network = fetch(request).then((response) => store(request, response));
  // Offline the request fails after the stored copy has answered: not an error worth logging.
  network.catch(() => undefined);
  const late = new Promise((resolve) => setTimeout(resolve, PAGE_TIMEOUT_MS, null));
  const first = await Promise.race([network.catch(() => null), late]);
  if (first) return first;
  const stored =
    (await caches.match(request, { ...MATCH, ignoreSearch: true })) ??
    (await caches.match(SCOPE, MATCH));
  return stored ?? network;
}

async function file(request) {
  const stored = await caches.match(request, MATCH);
  return stored ?? fetch(request).then((response) => store(request, response));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  event.respondWith(request.mode === 'navigate' ? page(request) : file(request));
});
