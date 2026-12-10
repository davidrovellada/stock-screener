// Offline support: the app shell and the last data.json are cached.
// Everything is fetched network-first, so a new data.json shows up as soon as there is a connection.
const CACHE = 'screener-v1';
const SHELL = ['./', 'index.html', 'data.json', 'manifest.webmanifest',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Only same-origin GETs; logos and TradingView charts go straight to the network.
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) {
        const copy = res.clone();
        const key = url.pathname.endsWith('data.json') ? 'data.json' : e.request;
        caches.open(CACHE).then(c => c.put(key, copy));
      }
      return res;
    }).catch(() =>
      caches.match(url.pathname.endsWith('data.json') ? 'data.json' : e.request)
        .then(r => r || caches.match('index.html')))
  );
});
