// Digital Recharge — service worker (v1.6.0)
// App shell (static files) is cached so the app opens offline.
// API calls are NEVER cached: login/session and all POSTs always hit
// the network, so balances, orders and approvals are never stale.
const CACHE_NAME = 'digital-recharge-v1.6.0';
const APP_SHELL = [
  '/',
 '/index.html',
  '/style.css',
  '/app.js',
  '/logo.png',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/apple-touch-icon.png',
  '/operators/grameenphone.png',
  '/operators/banglalink.png',
  '/operators/robi.png',
  '/operators/airtel.png',
  '/operators/teletalk.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return; // never intercept writes
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // only our own origin
  // API: network only — never serve or store API responses.
  if (url.pathname.startsWith('/api/')) return;
  // Navigation: network first, fall back to the cached shell offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }
  // Static assets: cache first, refresh in the background.
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
