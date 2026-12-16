const C = 'ias-v4';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(['/manifest.webmanifest', '/logo.png', '/icon-512.png','/fonts/source-serif-4.woff2','/fonts/inter.woff2'])));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k))))
    .then(() => clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const fresh = url.origin === location.origin &&
    (url.pathname === '/' || url.pathname === '/index.html' || url.pathname === '/lots.json' || url.pathname === '/sw.js');
  if (fresh || e.request.mode === 'navigate') {
    // Network first for page and data: never serve yesterday's snapshot when online.
    e.respondWith(fetch(e.request, {cache: 'no-store'}).then(r => {
      const cp = r.clone();
      caches.open(C).then(c => c.put(e.request, cp));
      return r;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match('/'))));
    return;
  }
  e.respondWith(fetch(e.request).then(r => {
    const cp = r.clone();
    caches.open(C).then(c => c.put(e.request, cp));
    return r;
  }).catch(() => caches.match(e.request)));
});
