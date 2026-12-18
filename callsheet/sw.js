// offline: tiene in cache i file dell'app; prima la rete, la cache quando manca
const V = 'callsheet-v30';
const ASSETS = ['../assets/logo-mark.svg', '../assets/bar.js', './', './index.html', './app.js', './i18n.js', './style.css', './sheet.css', './icon.svg', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', '../assets/bc-600.woff2', '../assets/bc-700.woff2', '../assets/export.js', '../assets/progetti.js', '../assets/troupe.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS.map(u => new Request(u, {cache: 'reload'}))) /* salta la cache HTTP: ogni versione nuova prende i file nuovi */).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('callsheet-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(req, {ignoreSearch: true}) || (req.mode === 'navigate' ? await c.match('./index.html') : null);
    // prima la rete, così una versione nuova si vede subito; senza campo, o se la rete tarda più di 3 s, la copia in cache
    const net = fetch(req, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
    if (!hit) return net;
    return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 3000))]);
  }));
});
