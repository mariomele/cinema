// offline: tiene in cache i file dell'app; prima la rete, la cache quando manca. Alza V a ogni modifica dei file.
const V = 'marker-v28';
const ASSETS = ['../assets/logo-mark.svg', '../assets/bar.js', '../assets/export.js', '../assets/progetti.js', './', './index.html', './app.js', './i18n.js', './style.css', './icon.svg', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', '../assets/bc-700.woff2'];
// l'OCR (Tesseract.js e modello inglese, ~7 MB, nella cartella di Script Supervisor) sta in una cache a parte che non cambia
// con V: si scarica una volta sola all'installazione e non a ogni aggiornamento. Alza TESS se cambiano quei file.
const TESS = 'marker-ocr-1';
const TESS_FILES = ['tesseract.min.js', 'worker.min.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js', 'eng.traineddata.gz'].map(f => '../supervisor/vendor/tess/' + f);
self.addEventListener('install', e => { e.waitUntil(Promise.all([
  caches.open(V).then(c => c.addAll(ASSETS.map(u => new Request(u, {cache: 'reload'})))),
  caches.open(TESS).then(async c => { for (const u of TESS_FILES) if (!await c.match(u)) await c.add(u); })
]).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('marker-') && k !== V && k !== TESS).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.url.includes('/vendor/tess/')) return e.respondWith(caches.open(TESS).then(c => c.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))));
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(req, {ignoreSearch: true}) || (req.mode === 'navigate' ? await c.match('./index.html') : null);
    // prima la rete, così una versione nuova si vede subito; senza campo, o se la rete tarda più di 3 s, la copia in cache
    const net = fetch(req, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
    if (!hit) return net;
    return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 3000))]);
  }));
});
