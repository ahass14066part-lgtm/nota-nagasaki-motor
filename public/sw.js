const CACHE_NAME = 'nota-pos-v8';
const ASSETS = [
  '/',
  '/index.html',
  '/css/styles.css?v=2.5',
  '/js/api.js?v=2.5',
  '/js/qr.js?v=2.5',
  '/js/receipt.js?v=2.5',
  '/js/app.js?v=2.5',
  '/icon.svg?v=2.6',
  '/icon-192.png?v=2.6',
  '/icon-512.png?v=2.6'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.pathname.startsWith('/api/')) {
    return;
  }
  const fetchPromise = reqUrl.origin === self.location.origin
    ? fetch(event.request, { cache: 'no-cache' })
    : fetch(event.request);

  event.respondWith(
    fetchPromise
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
