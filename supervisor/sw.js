const V = 'scriptsup-v79';
const ASSETS = ['../assets/logo-mark.svg', '../assets/export.js', '../assets/progetti.js', './', './index.html', './app.js', './i18n.js', './style.css', './manifest.webmanifest',
  './vendor/jspdf.umd.min.js', './vendor/jspdf.plugin.autotable.min.js', './vendor/xlsx.full.min.js',
  './vendor/tess/tesseract.min.js', './vendor/tess/worker.min.js', './vendor/tess/tesseract-core-simd-lstm.wasm.js', './vendor/tess/eng.traineddata.gz',
  './fonts/bc-600.woff2', './fonts/bc-700.woff2',
  './icons/favicon.svg', './icons/favicon-32.png', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('scriptsup-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.url.includes('/vendor/')) return e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req)));
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(req, {ignoreSearch: true}) || (req.mode === 'navigate' ? await c.match('./index.html') : null);
    // prima la rete, così una versione nuova si vede subito; senza campo, o se la rete tarda più di 3 s, la copia in cache
    const net = fetch(req, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
    if (!hit) return net;
    return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 3000))]);
  }));
});
