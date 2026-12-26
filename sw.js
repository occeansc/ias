/* IAS service worker.
   Page and lots.json are network-first, never served stale while online. Cached copies exist only for offline.
   Bump VERSION when this file's behaviour changes; old caches are deleted on activate. */
const VERSION = 'ias-v16';
const SHELL = ['/', '/manifest.webmanifest', '/logo.png', '/icon-512.png', '/fonts/source-serif-4.woff2', '/fonts/inter.woff2'];
const NET_TIMEOUT = 4000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u =>
    fetch(new Request(u, {cache: 'reload'})).then(r => r.ok && c.put(u, r)).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* fetch with a timeout so a hanging connection falls back to the cache instead of freezing the app */
function network(req, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(req).then(r => { clearTimeout(t); resolve(r); }, err => { clearTimeout(t); reject(err); });
  });
}

/* Cached copy, marked so the page can tell it is offline data */
async function cached(key, mark) {
  const hit = await caches.match(key, {ignoreSearch: true});
  if (!hit || !mark) return hit;
  const h = new Headers(hit.headers);
  h.set('x-ias-source', 'cache');
  return new Response(hit.body, {status: hit.status, statusText: hit.statusText, headers: h});
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/_vercel/')) return;   // analytics and third parties untouched

  // The dataset: always fresh from the network, cache only for offline.
  if (url.pathname === '/lots.json') {
    e.respondWith((async () => {
      try {
        const r = await network(new Request(url.pathname + url.search, {cache: 'no-store'}), NET_TIMEOUT * 2);
        if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put('/lots.json', cp)); }
        return r;
      } catch (err) {
        return (await cached('/lots.json', true)) || new Response('{"error":"offline"}', {status: 503, headers: {'content-type': 'application/json'}});
      }
    })());
    return;
  }

  // The page: network first, so a new deploy is picked up on the next open.
  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    e.respondWith((async () => {
      try {
        const r = await network(new Request(req.url, {cache: 'no-store', credentials: 'same-origin'}), NET_TIMEOUT);
        if (r.ok && r.headers.get('content-type')?.includes('text/html')) { const cp = r.clone(); caches.open(VERSION).then(c => c.put('/', cp)); }
        return r;
      } catch (err) {
        return (await cached('/')) || Response.error();
      }
    })());
    return;
  }

  // Static files (fonts, icons, splash, manifest): cached copy now, refreshed in the background.
  e.respondWith((async () => {
    const hit = await caches.match(req);
    const refresh = fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return r; });
    if (hit) { refresh.catch(() => {}); return hit; }
    try { return await refresh; } catch (err) { return Response.error(); }
  })());
});
