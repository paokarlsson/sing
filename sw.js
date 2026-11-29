/* Service worker: nätverk först, cache som reserv.
   Online hämtas alltid färska filer (och cachen fylls på), offline startar
   appen från det som senast hämtades. Förcachen räcker för att startvyn ska
   gå att öppna offline direkt efter första besöket. Höj CACHE när listan ändras. */

const CACHE = 'sjunga-v1';
const PRECACHE = [
  './',
  'css/tokens.css',
  'css/base.css',
  'css/home.css',
  'css/psalmspelaren.css',
  'css/mic-till-midi.css',
  'css/karaoke.css',
  'js/app.js',
  'js/theme.js',
  'js/wakelock.js',
  'js/views/home.js',
  'views/home.html',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Bara egna GET-anrop; ljudfiler med Range och strömmar går direkt till nätet.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.headers.has('range') || request.headers.get('accept') === 'text/event-stream') return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: request.mode === 'navigate' })
        .then((hit) => hit || (request.mode === 'navigate' ? caches.match('./') : undefined))
        .then((hit) => hit || Response.error())),
  );
});
