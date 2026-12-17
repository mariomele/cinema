'use strict';
// Location Scout (sopralluoghi): per ogni location foto, posizione, orari del sole, sopralluogo tecnico, contatti e costi.
// Dati nel localStorage, foto in IndexedDB. Legge i set dal Breakdown; la location confermata va fra i luoghi di Call Sheet.
const KEY = 'location.v1', SP_KEY = 'spoglio.v1', CS_KEY = 'callsheet.v1';
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const norm = v => String(v ?? '').trim().toLowerCase();
const natCmp = (a, b) => String(a).localeCompare(String(b), undefined, {numeric:true});

// ---------- lingue: l'interfaccia è scritta in italiano; i18n.js traduce ogni testo (o modello con {0}…), come in Call Sheet ----------
const LANGS = [['it','Italiano'],['en','English'],['es','Español'],['fr','Français'],['de','Deutsch'],['pt','Português'],['zh','中文']];
const LOCALE = {it:'it-IT', en:'en-GB', es:'es-ES', fr:'fr-FR', de:'de-DE', pt:'pt-PT', zh:'zh-CN'};
let LANG = 'it', DICT = null;
const compile = d => d && {d, pats: Object.keys(d).filter(k => /\{\d\}/.test(k)).map(k => {
  const ids = [...k.matchAll(/\{(\d)\}/g)].map(m => +m[1]);
  return [new RegExp('^' + k.split(/\{\d\}/).map(x => x.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('(.*?)') + '$'), k, ids, k.split('{')[0]]; }).sort((x, y) => y[1].replace(/\{\d\}/g, '').length - x[1].replace(/\{\d\}/g, '').length)};
const trWith = (D, s) => {
  if (!D || typeof s !== 'string') return s; const core = s.trim(); if (!core) return s;
  let o = D.d[core];
  if (o == null) for (const [re, k, ids, pre] of D.pats) { if (!core.startsWith(pre)) continue; const m = re.exec(core); if (m) { o = D.d[k].replace(/\{(\d)\}/g, (_, i) => { const c = m[ids.indexOf(+i) + 1] ?? ''; return D.d[c.trim()] ?? c; }); break; } }
  if (o == null && core.includes(' · ')) { const parts = core.split(' · '), t = parts.map(x => trWith(D, x)); if (t.some((x, i) => x !== parts[i])) o = t.join(' · '); }
  return o == null ? s : s.replace(core, o);
};
const tr = s => trWith(DICT, s);
const SKIP_TR = 'textarea,script,style,pre,.notr';
const trDone = new WeakMap(), trOrig = new WeakMap();
const trText = n => { if (trDone.get(n) === n.nodeValue) return; const v = tr(n.nodeValue); if (v !== n.nodeValue) { trOrig.set(n, n.nodeValue); n.nodeValue = v; trDone.set(n, v); } };
function trTree(root) {
  if (!DICT) return;
  if (root.nodeType === 3) { if (!root.parentElement?.closest(SKIP_TR)) trText(root); return; }
  if (root.nodeType !== 1 || root.closest(SKIP_TR)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (!n.parentElement.closest(SKIP_TR)) trText(n);
  for (const el of [root, ...root.querySelectorAll('[placeholder],[aria-label],[title]')]) for (const a of ['placeholder', 'aria-label', 'title']) { const v = el.getAttribute?.(a); if (v) { const t = tr(v); if (t !== v) { const o = trOrig.get(el) || {}; o[a] ??= v; trOrig.set(el, o); el.setAttribute(a, t); } } }
}
const trObs = new MutationObserver(ms => { for (const m of ms) if (m.type === 'characterData') trTree(m.target); else m.addedNodes.forEach(trTree); });
function setLang(l) {
  LANG = LOCALE[l] ? l : 'it'; DICT = LANG === 'it' ? null : compile(self.L10N?.[LANG]);
  document.documentElement.lang = LANG; trObs.disconnect();
  if (DICT) { trObs.observe(document.body, {childList:true, subtree:true, characterData:true}); trTree(document.body); }
  document.title = tr('Location Scout · Sopralluoghi');
  $('#lang').value = LANG;
}
function switchLang(l) {
  localStorage.setItem('ls.lang', l); localStorage.setItem('cinema-lang', l); // una lingua per la home e tutte le app
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (trOrig.has(n) && trDone.get(n) === n.nodeValue) { n.nodeValue = trOrig.get(n); trOrig.delete(n); trDone.delete(n); }
  for (const el of document.body.querySelectorAll('[placeholder],[aria-label],[title]')) { const o = trOrig.get(el); if (o) { for (const a in o) el.setAttribute(a, o[a]); trOrig.delete(el); } }
  setLang(l); render();
}
const autoLang = () => (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase()).find(x => LOCALE[x]) || 'en';
const dateFmt = (iso, opt = {weekday:'short', day:'numeric', month:'short'}) => { const d = new Date(iso + 'T12:00'); return iso && !isNaN(d) ? d.toLocaleDateString(LOCALE[LANG], opt) : ''; };

// ---------- stati e sopralluogo tecnico ----------
const STAT = [['vedere','Da vedere','#9aa0a6'], ['candidata','Candidata','#5aa6e8'], ['opzionata','Opzionata','#f2c230'], ['confermata','Confermata','#7ccf6a'], ['scartata','Scartata','#e8513a']];
const SORD = {confermata:0, opzionata:1, candidata:2, vedere:3, scartata:4};
const stName = k => STAT.find(s => s[0] === k)?.[1] || '';
const CHK = [['power','Corrente / allaccio'], ['gen','Generatore'], ['park','Parcheggio mezzi'], ['wc','Bagni'], ['mua','Zona trucco e costumi'], ['noise','Rumore'], ['permit','Permessi e costo'], ['access','Accesso e orari']];
const CHS = [['','Da verificare','?'], ['ok','Va bene','✓'], ['ko','Problema','!']];
const money = v => v === '' || v == null || isNaN(+v) ? '' : '€ ' + (+v).toLocaleString(LOCALE[LANG]); // shortcut: solo euro, aggiungere la valuta se serve all'estero
const parts = (...a) => a.filter(Boolean).map(x => `<span>${x}</span>`).join(' · '); // un pezzo per nodo, così ogni pezzo si traduce da solo

// ---------- sole: formula NOAA (declinazione ed equazione del tempo), tutto sul dispositivo ----------
const RAD = Math.PI / 180;
function solar(t) { // t = secoli giuliani dal 2000
  const L0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360, M = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const C = Math.sin(M * RAD) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * M * RAD) * (0.019993 - 0.000101 * t) + Math.sin(3 * M * RAD) * 0.000289;
  const om = 125.04 - 1934.136 * t, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * RAD);
  const eps = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om * RAD);
  const decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lam * RAD)), y = Math.tan(eps * RAD / 2) ** 2;
  const eqt = 4 / RAD * (y * Math.sin(2 * L0 * RAD) - 2 * e * Math.sin(M * RAD) + 4 * e * y * Math.sin(M * RAD) * Math.cos(2 * L0 * RAD) - 0.5 * y * y * Math.sin(4 * L0 * RAD) - 1.25 * e * e * Math.sin(2 * M * RAD));
  return {decl, eqt};
}
// minuti UTC dalla mezzanotte del giorno in cui il sole passa per l'altezza h (gradi), al mattino o alla sera; h null = mezzogiorno solare; null se non ci passa
function sunAt(iso, lat, lng, h, am) {
  const jd = Date.parse(iso + 'T00:00Z') / 864e5 + 2440587.5; let m = 720 - 4 * lng;
  for (let i = 0; i < 3; i++) { // tre passate: la posizione del sole si ricalcola all'ora trovata
    const {decl, eqt} = solar((jd + m / 1440 - 2451545) / 36525);
    if (h == null) { m = 720 - 4 * lng - eqt; continue; }
    const c = Math.cos((90 - h) * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl);
    if (c < -1 || c > 1) return null;
    m = 720 - 4 * lng - eqt + (am ? -4 : 4) * Math.acos(c) / RAD;
  }
  return m;
}
// alba e tramonto a -0,833° (rifrazione e raggio del disco); ora d'oro fra l'orizzonte e 6° di altezza
function sun(iso, lat, lng) {
  const at = (h, am) => { const m = sunAt(iso, lat, lng, h, am); return m == null ? null : new Date(Date.parse(iso + 'T00:00Z') + m * 6e4); };
  const rise = at(-0.833, true), set = at(-0.833, false);
  return {rise, set, noon:at(null), g1:at(6, true), g2:at(6, false), len:rise && set ? Math.round((set - rise) / 6e4) : null};
}
const hm = d => d ? d.toLocaleTimeString(LOCALE[LANG], {hour:'2-digit', minute:'2-digit'}) : '—';
const today = () => new Date().toLocaleDateString('sv');

// ---------- foto: IndexedDB (il localStorage è troppo piccolo), ridotte a 1280 px JPEG ----------
const idb = new Promise((ok, ko) => { const r = indexedDB.open('location', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const ph = (mode, fn) => idb.then(db => new Promise((ok, ko) => { const t = db.transaction('photos', mode), r = fn(t.objectStore('photos')); t.oncomplete = () => ok(r.result); t.onerror = () => ko(t.error); }));
const phPut = (id, blob) => ph('readwrite', s => s.put(blob, id));
const phGet = id => ph('readonly', s => s.get(id));
const URLS = {};
const phDel = id => { URL.revokeObjectURL(URLS[id] || ''); delete URLS[id]; return ph('readwrite', s => s.delete(id)); };
async function fillPh(root = document) {
  for (const im of $$('img[data-ph]', root)) {
    const id = im.dataset.ph;
    if (!(id in URLS)) { const b = await phGet(id).catch(() => null); URLS[id] = b ? URL.createObjectURL(b) : ''; }
    if (URLS[id]) im.src = URLS[id]; else im.closest('.cv,.ph')?.classList.add('miss');
  }
}
async function shrink(file) {
  const bm = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(bm.width, bm.height));
  const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); bm.close?.();
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8));
}
const toData = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });

// ---------- stato ----------
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S || !S.projects) S = {cur:null, projects:{}};
const P = () => S.projects[S.cur];
let curLoc = sessionStorage.getItem('ls.loc');
const L = () => P()?.locs.find(l => l.id === curLoc);
function fixL(l) {
  l.id ||= uid(); if (!SORD.hasOwnProperty(l.status)) l.status = 'vedere';
  for (const k of ['name', 'set', 'addr', 'lat', 'lng', 'date', 'cost', 'notes']) l[k] ??= '';
  l.chk = Object.fromEntries(CHK.map(([k]) => [k, {s:l.chk?.[k]?.s || '', n:l.chk?.[k]?.n || ''}]));
  l.contacts ||= []; l.photos ||= [];
  return l;
}
function fixP(p) { p.locs ||= []; p.sp ||= ''; p.date ||= ''; p.title ||= 'Senza titolo'; p.upd ||= Date.now(); p.locs.forEach(fixL); return p; }
Object.values(S.projects).forEach(fixP);
if (S.cur && !S.projects[S.cur]) S.cur = null;
function save() {
  if (P()) P().upd = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert(tr('Memoria del browser piena: scarica un backup e togli i progetti vecchi.')); }
}
// annulla: istantanee del progetto aperto (le foto in IndexedDB no: aggiungere o togliere foto azzera la cronologia)
const hist = []; let lastSnap = 0;
const undoOn = () => $$('.undo').forEach(b => { b.disabled = !hist.length; });
function snap() { const t = Date.now(); if (t - lastSnap > 800) { hist.push(JSON.stringify(P())); if (hist.length > 60) hist.shift(); } lastSnap = t; undoOn(); }
const noUndo = () => { hist.length = 0; undoOn(); };
function undo() {
  if (!hist.length) return;
  const p = JSON.parse(hist.pop()); S.projects[p.id] = p; S.cur = p.id; lastSnap = 0; save();
  if ($('#dlg').open) $('#dlg').close();
  if (document.body.dataset.screen === 'loc' && !L()) go('proj'); else render();
  undoOn(); toast(tr('Modifica annullata'));
}
// coordinate valide oppure null; si accetta anche la virgola decimale
const ll = l => { const a = parseFloat(String(l.lat).replace(',', '.')), b = parseFloat(String(l.lng).replace(',', '.')); return isFinite(a) && isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 ? [a, b] : null; };
const enc = encodeURIComponent;
const gmaps = l => { const c = ll(l); return c ? `https://www.google.com/maps/search/?api=1&query=${c[0]},${c[1]}` : l.addr ? `https://www.google.com/maps/search/?api=1&query=${enc(l.addr)}` : ''; };
const osm = l => { const c = ll(l); return c ? `https://www.openstreetmap.org/?mlat=${c[0]}&mlon=${c[1]}#map=17/${c[0]}/${c[1]}` : l.addr ? `https://www.openstreetmap.org/search?query=${enc(l.addr)}` : ''; };
const amaps = l => { const c = ll(l); return c ? `https://maps.apple.com/?ll=${c[0]},${c[1]}&q=${enc(l.name || 'Location')}` : l.addr ? `https://maps.apple.com/?q=${enc(l.addr)}` : ''; };
const chkSum = l => { const v = Object.values(l.chk); return {ok:v.filter(x => x.s === 'ok').length, ko:v.filter(x => x.s === 'ko').length}; };
const sunDay = l => l.date || P()?.date || today();

// ---------- Breakdown: set e scene del progetto collegato (solo lettura) ----------
function spAll() { try { return JSON.parse(localStorage.getItem(SP_KEY))?.projects || {}; } catch (e) { return {}; } }
function spSets(p) {
  const m = {}; (spAll()[p.sp]?.scenes || []).forEach(s => { const k = String(s.set || '').trim(); if (k) (m[k] ||= []).push(s.num); });
  for (const k in m) m[k].sort(natCmp);
  return m;
}

// ---------- schermate ----------
function go(screen, tab) {
  if (screen !== 'home' && !P()) screen = 'home';
  if (screen === 'loc' && !L()) screen = 'proj';
  document.body.dataset.screen = screen;
  if (tab) document.body.dataset.tab = tab;
  sessionStorage.setItem('ls.screen', screen); sessionStorage.setItem('ls.tab', document.body.dataset.tab); sessionStorage.setItem('ls.loc', curLoc || '');
  render(); $('main .screen:not([hidden])')?.scrollTo(0, 0);
}
function render() {
  const sc = document.body.dataset.screen, tab = document.body.dataset.tab, p = P();
  $('#ttl').textContent = sc === 'proj' ? p.title : sc === 'loc' ? L().name || tr('Location senza nome') : 'Location Scout';
  $$('.tabs [data-v]').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === tab));
  $$('main .screen').forEach(s => { s.hidden = sc === 'loc' ? s.id !== 'loc' : sc !== 'proj' || s.id !== tab; });
  if (sc === 'home') return renderHome();
  if (sc === 'loc') return renderLoc();
  if (tab === 'cmp') renderCmp(); else renderList();
}

// ---------- home ----------
function renderHome() {
  const list = Object.values(S.projects).sort((a, b) => b.upd - a.upd), sp = spAll();
  $('#plist').innerHTML = list.length ? list.map(p => {
    const conf = p.locs.filter(l => l.status === 'confermata').length, sets = new Set(p.locs.map(l => norm(l.set)).filter(Boolean)).size;
    return `<article class="proj"><button class="open" data-a="open" data-id="${p.id}"><span class="ver">${parts(`${p.locs.length} location`, `Confermate: ${conf}`)}</span><h3 class="notr">${esc(p.title)}</h3>
      <span class="meta">${parts(`${sets} set`, sp[p.sp] ? `<span>Breakdown:</span> <span class="notr">${esc(sp[p.sp].title)}</span>` : '', esc(dateFmt(p.date, {day:'numeric', month:'short', year:'numeric'})))}</span></button>
      <div class="pops"><button data-a="pjson" data-id="${p.id}">Scarica JSON</button><button data-a="pdel" data-id="${p.id}">Elimina</button></div></article>`;
  }).join('') : `<div class="empty"><p>Nessun progetto. Creane uno per il tuo film, spot o serie, oppure guarda come funziona con un esempio.</p><div class="dbtns start"><button class="pri" data-a="newp">+ Nuovo progetto</button><button data-a="example">Apri l'esempio</button></div></div>`;
}

// ---------- elenco location ----------
let flt = sessionStorage.getItem('ls.flt') || '';
const pin = '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="10" r="2.6" fill="currentColor"/></svg>';
const badge = k => `<span class="st s-${k}">${stName(k)}</span>`;
function renderList() {
  const p = P(), q = norm($('#q').value), cnt = {};
  p.locs.forEach(l => { cnt[l.status] = (cnt[l.status] || 0) + 1; });
  $('#filt').innerHTML = [['', 'Tutte', p.locs.length], ...STAT.map(([k, n]) => [k, n, cnt[k] || 0])].map(([k, n, c]) =>
    `<button data-a="flt" data-v="${k}" class="${k ? 's-' + k : ''}"${flt === k ? ' aria-pressed="true"' : ''}><span>${n}</span> <small>${c}</small></button>`).join('');
  // set del Breakdown collegato: quanti sopralluoghi e se uno è confermato
  const ss = spSets(p), cov = Object.keys(ss).sort(natCmp).map(k => {
    const ls = p.locs.filter(l => norm(l.set) === norm(k)), ok = ls.some(l => l.status === 'confermata');
    return `<button data-a="setq" data-v="${esc(k)}" class="cov${ok ? ' ok' : ls.length ? '' : ' none'}" title="${esc(tr(`Scene ${ss[k].join(', ')}`))}"><span class="notr">${esc(k)}</span> <small>${ok ? '✓' : ls.length}</small></button>`;
  }).join('');
  const list = p.locs.filter(l => (!flt || l.status === flt) && (!q || norm([l.name, l.set, l.addr, l.notes].join(' ')).includes(q)))
    .sort((a, b) => natCmp(norm(a.set) || '~', norm(b.set) || '~') || SORD[a.status] - SORD[b.status] || natCmp(a.name, b.name));
  $('#cards').innerHTML = (cov ? `<div class="covs"><p class="lbl">Set del Breakdown</p><div class="filt">${cov}</div></div>` : '') + (list.length ? list.map(l => {
    const c = chkSum(l), cover = l.photos[0];
    return `<button class="lc" data-a="openloc" data-id="${l.id}"><span class="cv">${cover ? `<img data-ph="${cover.id}" alt="">` : pin}${badge(l.status)}</span>
      <span class="lb"><b class="notr">${esc(l.name) || '—'}</b>${l.set ? `<span class="set notr">${esc(l.set)}</span>` : ''}${l.addr ? `<span class="ad notr">${esc(l.addr)}</span>` : ''}
      <span class="meta">${parts(l.cost !== '' ? `${money(l.cost)} al giorno` : '', `${c.ok}/${CHK.length} ok`, c.ko ? `<b class="ko">${c.ko} da risolvere</b>` : '', l.photos.length ? `Foto: ${l.photos.length}` : '')}</span></span></button>`;
  }).join('') : `<div class="empty"><p>${p.locs.length ? 'Nessuna location con questo filtro.' : 'Ancora nessuna location. Aggiungi la prima con «+ Location».'}</p></div>`);
  fillPh($('#cards'));
}

// ---------- scheda della location ----------
const seg = (a, k, cur, opts) => `<div class="seg" role="group">${opts.map(([v, n, g]) => `<button data-a="${a}" data-k="${k}" data-v="${v}" class="${a === 'status' ? 's-' + v : 'c-' + (v || 'q')}"${cur === v ? ' aria-pressed="true"' : ''}${a === 'chk' ? ` title="${n}" aria-label="${n}">${g}` : `>${n}`}</button>`).join('')}</div>`;
function renderLoc() {
  const l = L(), p = P(), ss = spSets(p);
  $('#loc').innerHTML = `<div class="det">
  <div class="col">
    <label>Nome della location<input data-f="name" class="notr" value="${esc(l.name)}" placeholder="Es. Casale sulla collina"></label>
    <label>Set / scene<input data-f="set" class="notr" list="sets" value="${esc(l.set)}" placeholder="Quale set del copione può diventare"></label>
    <datalist id="sets">${Object.keys(ss).map(k => `<option value="${esc(k)}">`).join('')}</datalist>
    <p id="scn" class="hint">${scnHint(l, ss)}</p>
    <p class="lbl">Stato</p>${seg('status', '', l.status, STAT)}
    <label>Indirizzo<input data-f="addr" class="notr" value="${esc(l.addr)}" placeholder="Via, numero, comune"></label>
    <div class="g2"><label>Latitudine<input data-f="lat" class="notr" inputmode="decimal" value="${esc(l.lat)}" placeholder="43.2203"></label><label>Longitudine<input data-f="lng" class="notr" inputmode="decimal" value="${esc(l.lng)}" placeholder="11.4021"></label></div>
    <div class="dbtns start"><button data-a="gps">Usa la mia posizione</button></div>
    <div id="maps" class="maps"></div>
    <h3>Sopralluogo tecnico</h3>
    <div class="chk">${CHK.map(([k, n]) => `<div class="cki"><span class="cn">${n}</span>${seg('chk', k, l.chk[k].s, CHS)}<input data-cn="${k}" class="notr" value="${esc(l.chk[k].n)}" placeholder="Note" aria-label="Note"></div>`).join('')}</div>
    <h3>Contatti</h3>
    <div class="cts">${l.contacts.map((c, i) => `<div class="ct"><input data-c="${i}" data-k="name" class="notr" value="${esc(c.name)}" placeholder="Nome e cognome" aria-label="Nome e cognome"><input data-c="${i}" data-k="role" class="notr" value="${esc(c.role)}" placeholder="Proprietario, gestore…" aria-label="Ruolo"><input data-c="${i}" data-k="tel" class="notr" inputmode="tel" value="${esc(c.tel)}" placeholder="Telefono" aria-label="Telefono">${c.tel ? `<a class="btn" href="tel:${esc(c.tel.replace(/[^\d+]/g, ''))}">Chiama</a>` : ''}<button class="x" data-a="delc" data-i="${i}" aria-label="Togli il contatto">✕</button></div>`).join('')}</div>
    <div class="dbtns start"><button data-a="addc">+ Contatto</button></div>
    <label>Costo al giorno (€)<input data-f="cost" type="number" min="0" step="10" inputmode="decimal" value="${esc(l.cost)}"></label>
    <label>Note<textarea data-f="notes" rows="4" placeholder="Luce, spazi, cosa va spostato, accordi presi">${esc(l.notes)}</textarea></label>
  </div>
  <div class="col">
    <h3>Foto</h3>
    <div class="phs">${l.photos.map((f, i) => `<figure class="ph"><img data-ph="${f.id}" alt=""><figcaption><input data-cap="${i}" class="notr" value="${esc(f.cap)}" placeholder="Didascalia" aria-label="Didascalia"></figcaption><div class="pa">${i ? `<button data-a="phcov" data-i="${i}" title="Usa come copertina" aria-label="Usa come copertina">★</button>` : '<span class="cvl">Copertina</span>'}<button data-a="phdel" data-i="${i}" aria-label="Elimina la foto">✕</button></div></figure>`).join('')}</div>
    <label class="btn pri addph">+ Foto<input type="file" id="phf" accept="image/*" multiple hidden></label>
    <h3>Sole</h3>
    <label>Giorno delle riprese<input data-f="date" type="date" value="${esc(l.date || p.date)}"></label>
    <div id="sun" class="sun"></div>
    <div id="act" class="act"></div>
    <div class="dbtns"><button class="dl" data-a="delloc">Elimina la location</button></div>
  </div></div>`;
  refreshSide(); fillPh($('#loc'));
}
function scnHint(l, ss) { const k = Object.keys(ss).find(x => norm(x) === norm(l.set)); return k ? `<span>Nel Breakdown:</span> <span>${esc(tr(`Scene ${ss[k].join(', ')}`))}</span>` : ''; }
// parti della scheda che dipendono da posizione, data e stato: si ridisegnano senza toccare i campi
function refreshSide() {
  const l = L(), c = ll(l), u = [['OpenStreetMap', osm(l)], ['Apple Maps', amaps(l)], ['Google Maps', gmaps(l)]];
  $('#maps').innerHTML = u[0][1] ? u.map(([n, h]) => `<a class="btn notr" href="${esc(h)}" target="_blank" rel="noopener">${n} ↗</a>`).join('') : '<p class="hint">Scrivi l\'indirizzo o prendi la posizione per aprire la mappa.</p>';
  if (!c) $('#sun').innerHTML = '<p class="hint">Serve la posizione GPS per calcolare alba, tramonto e ora d\'oro.</p>';
  else {
    const s = sun(sunDay(l), c[0], c[1]);
    $('#sun').innerHTML = `<dl><dt>Alba</dt><dd>${hm(s.rise)}</dd><dt>Tramonto</dt><dd>${hm(s.set)}</dd><dt>Mezzogiorno solare</dt><dd>${hm(s.noon)}</dd>
      <dt>Ora d'oro mattina</dt><dd>${hm(s.rise)}–${hm(s.g1)}</dd><dt>Ora d'oro sera</dt><dd>${hm(s.g2)}–${hm(s.set)}</dd><dt>Luce del giorno</dt><dd>${s.len == null ? '—' : `${Math.floor(s.len / 60)} h ${String(s.len % 60).padStart(2, '0')}′`}</dd></dl>
      <p class="hint">Calcolati sul dispositivo con la formula NOAA, nel fuso orario del dispositivo. Ora d'oro: sole sotto i 6° di altezza.</p>`;
  }
  const conf = l.status === 'confermata';
  $('#act').innerHTML = `<p class="lbl">Call Sheet</p><p class="hint">${conf ? 'La location è confermata: aggiungila ai luoghi di Call Sheet, così nel foglio si compila da sola.' : 'Quando la location è confermata puoi mandarla al Call Sheet.'}</p>
    <div class="dbtns start">${conf ? '<button class="pri" data-a="tocs">Manda al Call Sheet</button>' : ''}<button data-a="copy">Copia indirizzo e link</button></div>`;
  $('#ttl').textContent = l.name || tr('Location senza nome');
}

// ---------- confronto: 2–3 candidate per lo stesso set, una accanto all'altra ----------
let cmpSet = sessionStorage.getItem('ls.cset'), cmpSel = [];
function renderCmp() {
  const p = P(), sets = [...new Set(p.locs.map(l => l.set.trim()))].sort((a, b) => !a - !b || natCmp(a, b));
  if (!sets.includes(cmpSet)) cmpSet = sets.find(s => p.locs.filter(l => l.set.trim() === s).length > 1) ?? sets[0] ?? '';
  const cand = p.locs.filter(l => l.set.trim() === cmpSet).sort((a, b) => SORD[a.status] - SORD[b.status]);
  cmpSel = cmpSel.filter(id => cand.some(l => l.id === id));
  if (!cmpSel.length) cmpSel = cand.filter(l => l.status !== 'scartata').slice(0, 3).map(l => l.id);
  if (!cmpSel.length) cmpSel = cand.slice(0, 3).map(l => l.id);
  const cols = cmpSel.map(id => cand.find(l => l.id === id));
  const row = (h, f, cls = '') => `<tr class="${cls}"><th>${h}</th>${cols.map(l => `<td>${f(l)}</td>`).join('')}</tr>`;
  const suns = Object.fromEntries(cols.map(l => { const c = ll(l); return [l.id, c ? sun(sunDay(l), c[0], c[1]) : null]; }));
  const costs = cols.map(l => l.cost).filter(v => v !== '').map(Number), low = costs.length > 1 ? Math.min(...costs) : null;
  $('#cmp').innerHTML = !p.locs.length ? '<div class="empty"><p>Aggiungi almeno due location per lo stesso set per confrontarle.</p></div>' : `<div class="cbox">
    <div class="tool"><label class="inl">Set<select id="cset">${sets.map(s => `<option value="${esc(s)}"${s === cmpSet ? ' selected' : ''}${s ? ' class="notr"' : ''}>${esc(s) || 'Senza set'}</option>`).join('')}</select></label></div>
    <p class="hint">Scegli fino a 3 candidate.</p>
    <div class="filt">${cand.map(l => `<button data-a="cpick" data-id="${l.id}" class="s-${l.status}"${cmpSel.includes(l.id) ? ' aria-pressed="true"' : ''}><span class="notr">${esc(l.name) || '—'}</span></button>`).join('')}</div>
    ${cols.length ? `<div class="tw cmpw"><table class="cmpt" style="--n:${cols.length}"><thead><tr><th></th>${cols.map(l => `<th><button class="cmph" data-a="openloc" data-id="${l.id}"><span class="cv">${l.photos[0] ? `<img data-ph="${l.photos[0].id}" alt="">` : pin}</span><b class="notr">${esc(l.name) || '—'}</b></button></th>`).join('')}</tr></thead><tbody>
      ${row('Stato', l => badge(l.status))}
      ${row('Indirizzo', l => `<span class="notr">${esc(l.addr) || '—'}</span>${gmaps(l) ? `<br><a href="${esc(gmaps(l))}" target="_blank" rel="noopener">Mappa ↗</a>` : ''}`)}
      ${row('Costo al giorno', l => l.cost === '' ? '—' : `<span class="${+l.cost === low ? 'best' : ''}">${money(l.cost)}</span>`)}
      ${row('Alba', l => hm(suns[l.id]?.rise))}${row('Tramonto', l => hm(suns[l.id]?.set))}
      ${row('Ora d\'oro sera', l => suns[l.id] ? `${hm(suns[l.id].g2)}–${hm(suns[l.id].set)}` : '—')}
      ${row('Sopralluogo', l => { const c = chkSum(l); return parts(`${c.ok}/${CHK.length} ok`, c.ko ? `<b class="ko">${c.ko} da risolvere</b>` : ''); }, 'sumr')}
      ${CHK.map(([k, n]) => row(n, l => { const x = l.chk[k], g = CHS.find(c => c[0] === x.s); return `<span class="mk c-${x.s || 'q'}" title="${g[1]}">${g[2]}</span> <span class="notr">${esc(x.n)}</span>`; })).join('')}
      ${row('Contatti', l => l.contacts.map(c => `<span class="notr">${esc([c.name, c.role, c.tel].filter(Boolean).join(' · '))}</span>`).join('<br>') || '—')}
      ${row('Note', l => `<span class="notr">${esc(l.notes) || '—'}</span>`, 'notes')}
    </tbody></table></div>` : ''}</div>`;
  fillPh($('#cmp'));
}

// ---------- scheda stampabile (carta chiara, come il foglio di Call Sheet) ----------
async function printSheet() {
  const l = L(), p = P(), c = ll(l), d = sunDay(l), s = c && sun(d, c[0], c[1]);
  const kv = (k, v) => v ? `<tr><th>${k}</th><td colspan="2">${v}</td></tr>` : '';
  $('#sheet').innerHTML = `<article class="sh">
    <header><p class="k"><span>Scheda location</span> · <span class="notr">${esc(p.title)}</span></p><h1 class="notr">${esc(l.name) || '—'}</h1>
      <p class="sub">${l.set ? `<span class="notr">${esc(l.set)}</span> · ` : ''}<span>${stName(l.status)}</span></p></header>
    ${l.photos.length ? `<div class="sg">${l.photos.slice(0, 4).map(f => `<figure><img data-ph="${f.id}" alt=""><figcaption class="notr">${esc(f.cap)}</figcaption></figure>`).join('')}</div>` : ''}
    <table class="kv">${kv('Indirizzo', `<span class="notr">${esc(l.addr)}</span>`)}${kv('Posizione', c ? `${c[0]}, ${c[1]}` : '')}${kv('Mappa', gmaps(l) ? `<span class="url">${esc(gmaps(l))}</span>` : '')}
      ${kv('Costo al giorno', money(l.cost))}
      ${s ? kv(`<span>Sole</span> <span>${esc(dateFmt(d, {weekday:'short', day:'numeric', month:'short', year:'numeric'}))}</span>`, `<span>Alba</span> ${hm(s.rise)} · <span>Tramonto</span> ${hm(s.set)} · <span>Ora d'oro</span> ${hm(s.rise)}–${hm(s.g1)}, ${hm(s.g2)}–${hm(s.set)}`) : ''}</table>
    <h2>Sopralluogo tecnico</h2><table class="kv">${CHK.map(([k, n]) => { const x = l.chk[k], g = CHS.find(z => z[0] === x.s); return `<tr><th>${n}</th><td class="m c-${x.s || 'q'}"><span>${g[2]}</span> <span>${g[1]}</span></td><td class="notr">${esc(x.n)}</td></tr>`; }).join('')}</table>
    ${l.contacts.length ? `<h2>Contatti</h2><table class="kv">${l.contacts.map(x => `<tr><th class="notr">${esc(x.name)}</th><td class="notr">${esc(x.role)}</td><td class="notr">${esc(x.tel)}</td></tr>`).join('')}</table>` : ''}
    ${l.notes ? `<h2>Note</h2><p class="notr nt">${esc(l.notes)}</p>` : ''}
    <footer>Location Scout · ${esc(new Date().toLocaleDateString(LOCALE[LANG]))}</footer></article>`;
  await fillPh($('#sheet'));
  await Promise.all($$('#sheet img').map(i => i.decode?.().catch(() => {})));
  window.print();
}

// ---------- esporta: le tabelle per ../assets/export.js (numeri come numeri) ----------
const nOr = v => v === '' || isNaN(+String(v).replace(',', '.')) ? v : +String(v).replace(',', '.');
function locRows(p) {
  const head = ['Nome', 'Set', 'Stato', 'Indirizzo', 'Latitudine', 'Longitudine', 'Mappa', 'Costo al giorno', ...CHK.flatMap(([, n]) => [tr(n), tr(n) + ' · ' + tr('Note')]), 'Contatti', 'Note'].map(tr);
  return [head, ...p.locs.map(l => [l.name, l.set, tr(stName(l.status)), l.addr, nOr(l.lat), nOr(l.lng), gmaps(l), nOr(l.cost), ...CHK.flatMap(([k]) => [tr(CHS.find(c => c[0] === l.chk[k].s)[1]), l.chk[k].n]),
    l.contacts.map(c => [c.name, c.role, c.tel].filter(Boolean).join(' ')).join(' | '), l.notes])];
}
// rubrica: un contatto per riga, con la location a cui appartiene
const contactRows = p => [['Location', 'Set', 'Nome', 'Ruolo', 'Telefono'].map(tr), ...p.locs.flatMap(l => l.contacts.map(c => [l.name, l.set, c.name, c.role, c.tel]))];
function openExport() {
  const p = P();
  CinemaExport.open({name:`Location_${p.title}`, title:`Location Scout · ${p.title}`, pdf:document.body.dataset.screen === 'loc' ? printSheet : null, // la stampa è la scheda della location aperta
    tables:() => [{name:tr('Location'), rows:locRows(p)}, {name:tr('Contatti'), rows:contactRows(p)}],
    extra:[{label:'JSON', note:tr('Backup del progetto, da riaprire su un altro telefono'), run:() => A.pjson()}]});
}

// ---------- Call Sheet: la location confermata entra nella memoria dei luoghi (st.mem.places, la stessa della scheda «Luoghi» di Call Sheet) ----------
const csText = l => [l.name, l.addr, gmaps(l)].filter(Boolean).join('\n');
function toCallSheet(l) {
  let cs; try { cs = JSON.parse(localStorage.getItem(CS_KEY)); } catch (e) {}
  // senza fogli Call Sheet ripartirebbe dall'esempio e perderebbe la memoria: in quel caso non si scrive nulla
  if (!cs || !cs.sheets || typeof cs.sheets !== 'object') return copyDlg(l, 'Su questo dispositivo Call Sheet non ha ancora fogli salvati: copia indirizzo e link e incollali nel foglio.');
  const name = [l.name, l.addr].filter(Boolean).join(', ');
  if (!norm(name)) return toast(tr('Scrivi prima il nome o l\'indirizzo della location.'));
  cs.mem ||= {people:{}, places:{}}; cs.mem.places ||= {};
  cs.mem.places[norm(name)] = {...cs.mem.places[norm(name)], name, label:l.set || 'Location', url:gmaps(l)}; // stessa chiave di remember() in Call Sheet
  try { localStorage.setItem(CS_KEY, JSON.stringify(cs)); } catch (e) { return alert(tr('Memoria del browser piena: in Call Sheet scarica un backup e togli i fogli vecchi.')); }
  dialog(`<div class="dh"><h2>Aggiunta a Call Sheet</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p>La location è fra i luoghi di Call Sheet. Nel foglio, scrivi il suo nome in un punto della mappa: link ed etichetta si compilano da soli.</p><p class="hint notr">${esc(name)}</p>
    <div class="dbtns"><button data-a="copy">Copia indirizzo e link</button><a class="btn pri" href="../callsheet/">Apri Call Sheet</a></div>`);
}
function copyDlg(l, msg) {
  dialog(`<div class="dh"><h2>Copia indirizzo e link</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div><p>${msg}</p>
    <textarea class="mono" rows="4" readonly>${esc(csText(l))}</textarea><div class="dbtns"><button class="pri" data-a="copy">Copia</button></div>`);
}

// ---------- esempio (dati inventati) ----------
const EX = 'Esempio · I pomodori della nonna';
function example() {
  const sp = Object.values(spAll()).find(x => /^Esempio/.test(x.title)), t = new Date(); t.setDate(t.getDate() + 7);
  const C = (o, chk) => fixL({id:uid(), ...o, chk:Object.fromEntries(Object.entries(chk).map(([k, v]) => [k, {s:v[0], n:v[1]}]))});
  const p = {id:uid(), title:EX, upd:Date.now(), sp:sp?.id || '', date:t.toLocaleDateString('sv'), locs:[
    C({name:'Casale Le Querce', set:'CUCINA DELLA NONNA', status:'confermata', addr:'Via dei Ciliegi 12, Borgo Esempio (SI)', lat:'43.2203', lng:'11.4021', cost:600,
      contacts:[{name:'Anna Esempio', role:'Proprietaria', tel:'555 0101'}], notes:'Cucina con camino e finestra a est: luce del mattino perfetta per la scena 1. Spostare la credenza per il carrello.'},
      {power:['ok', 'Contatore 6 kW, allaccio in cucina'], gen:['ok', 'Spazio dietro il fienile'], park:['ok', 'Aia sterrata per 3 camion'], wc:['ok', '2 bagni al piano terra'],
       mua:['ok', 'Salone al primo piano'], noise:['', 'Strada provinciale a 400 m: riascoltare alle 7'], permit:['ok', 'Contratto con la proprietaria, niente permessi comunali'], access:['ok', 'Dalle 6:00 alle 22:00']}),
    C({name:'Cascina dei Tigli', set:'CUCINA DELLA NONNA', status:'candidata', addr:'Strada dei Tigli 4, Borgo Esempio (SI)', lat:'43.2291', lng:'11.3874', cost:450,
      contacts:[{name:'Marco Finto', role:'Gestore', tel:'555 0123'}], notes:'Cucina più piccola, soffitti bassi: difficile illuminare dall\'alto.'},
      {power:['ko', 'Solo 3 kW: serve il generatore'], gen:['ok', 'Cortile sul retro'], park:['ko', 'Strada stretta: mezzi a 300 m'], wc:['ok', '1 bagno'], noise:['ok', 'Silenziosa'], permit:['ok', ''], access:['ok', 'Sempre, chiavi al gestore']}),
    C({name:'Agriturismo Il Fico', set:'CUCINA DELLA NONNA', status:'scartata', addr:'Località Il Fico 1, Borgo Esempio (SI)', lat:'43.2105', lng:'11.4188', cost:800,
      contacts:[{name:'Reception Il Fico', role:'Agriturismo', tel:'555 0199'}], notes:'Bellissima, ma sempre piena di ospiti e sotto la rotta dell\'elisoccorso.'},
      {power:['ok', ''], gen:['ok', ''], park:['ok', 'Parcheggio ospiti'], wc:['ok', ''], mua:['ok', 'Sala colazioni'], noise:['ko', 'Elicotteri e ospiti'], permit:['ko', 'Solo chiudendo la struttura: costo doppio'], access:['ko', 'Solo dopo le 11']}),
    C({name:'Orto del Mulino', set:'ORTO', status:'opzionata', addr:'Via del Mulino 7, Borgo Esempio (SI)', lat:'43.2241', lng:'11.4102', cost:250,
      contacts:[{name:'Giulio Prova', role:'Agricoltore', tel:'555 0144'}], notes:'Pomodori maturi fino a fine mese: girare entro due settimane. Spesso nebbia al mattino.'},
      {power:['ko', 'Nessuna corrente'], gen:['ok', 'Generatore silenziato a 50 m'], park:['ok', 'Campo accanto'], wc:['ko', 'Noleggiare bagni chimici'], mua:['', 'Tenda o camper'], noise:['ok', ''], permit:['', 'Chiedere al Comune per la strada vicinale'], access:['ok', 'Libero, avvisare il contadino']}),
    C({name:'Strada bianca delle Crete', set:'STRADA DI CAMPAGNA', status:'vedere', addr:'Strada vicinale delle Crete, Borgo Esempio (SI)', lat:'43.2350', lng:'11.4300', cost:'', contacts:[], notes:'Da vedere al tramonto.'},
      {permit:['', 'Chiusura al traffico: chiedere alla Polizia locale']})]};
  return fixP(p);
}
// foto d'esempio: paesaggi disegnati su canvas, niente immagini vere
async function examplePhotos(p) {
  const pal = [['#f4c27a', '#7aa0c8', '#5d7a3a'], ['#f6d9a8', '#9cb8d6', '#6f8a45'], ['#e9b57d', '#8fa9c9', '#7c8c3c'], ['#f2c98f', '#86a6cc', '#4f6e33']];
  const caps = [['Facciata da sud', 'Cucina: finestra a est'], ['Ingresso e cortile'], ['Sala colazioni'], ['Filari al mattino']];
  for (const [i, l] of p.locs.slice(0, 4).entries()) for (const [j, cap] of caps[i].entries()) {
    const c = document.createElement('canvas'); c.width = 960; c.height = 640; const g = c.getContext('2d'), [sk, hz, gr] = pal[(i + j) % 4];
    const sky = g.createLinearGradient(0, 0, 0, 420); sky.addColorStop(0, hz); sky.addColorStop(1, sk); g.fillStyle = sky; g.fillRect(0, 0, 960, 640);
    g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(700 - j * 300, 300, 46, 0, 7); g.fill();
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 430); g.bezierCurveTo(240, 330, 520, 470, 960, 380); g.lineTo(960, 640); g.lineTo(0, 640); g.fill();
    if (i < 3) { const x = 300 + j * 120; g.fillStyle = '#d9c3a0'; g.fillRect(x, 300, 260, 150); g.fillStyle = '#8c4a32'; g.beginPath(); g.moveTo(x - 20, 305); g.lineTo(x + 130, 230); g.lineTo(x + 280, 305); g.fill(); g.fillStyle = '#3a2a20'; g.fillRect(x + 110, 380, 40, 70); }
    else { g.strokeStyle = '#2f4a1e'; g.lineWidth = 6; for (let x = -200; x < 1200; x += 90) { g.beginPath(); g.moveTo(480, 420); g.lineTo(x, 640); g.stroke(); } }
    const id = uid(); await phPut(id, await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8))); l.photos.push({id, cap});
  }
}

// ---------- progetti ----------
function open(id) { S.cur = id; noUndo(); save(); go('proj', 'list'); }
function openLoc(id) { curLoc = id; go('loc'); }
const exportP = list => Promise.all(list.map(async p => ({...p, locs:await Promise.all(p.locs.map(async l => ({...l, photos:await Promise.all(l.photos.map(async f => {
  const b = await phGet(f.id).catch(() => null); return {...f, data:b ? await toData(b) : ''}; }))})))})));
async function delPhotos(locs) { for (const l of locs) for (const f of l.photos) await phDel(f.id).catch(() => {}); }
function download(name, obj) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj)], {type:'application/json'})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
const spOptions = cur => `<option value="">Nessuno</option>${Object.values(spAll()).sort((a, b) => (b.upd || 0) - (a.upd || 0)).map(x => `<option value="${x.id}" class="notr"${x.id === cur ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}`;

// ---------- dialoghi ----------
function dialog(html, cls = '') { const g = $('#dlg'); g.className = cls; g.innerHTML = `<div class="db">${html}</div>`; if (!g.open) { g.showModal(); (g.querySelector('[autofocus]') || g).focus(); } }
$('#dlg').addEventListener('close', () => { if (document.body.dataset.screen !== 'home') render(); });
$('#dlg').addEventListener('input', e => { const el = e.target, p = P(); if (el.dataset.pf && p) { snap(); p[el.dataset.pf] = el.value; save(); if (el.dataset.pf === 'title') $('#ttl').textContent = p.title; } });
$('#dlg').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'np_t' && !e.isComposing) { e.preventDefault(); A.create(); } });

// ---------- campi della scheda ----------
$('#loc').addEventListener('input', e => {
  const el = e.target, l = L(); if (!l) return;
  if (el.dataset.f || el.dataset.cn || el.dataset.c || el.dataset.cap) snap();
  if (el.dataset.f) { l[el.dataset.f] = el.value; if (el.dataset.f === 'set') $('#scn').innerHTML = scnHint(l, spSets(P())); if (/^(name|addr|lat|lng|date)$/.test(el.dataset.f)) refreshSide(); }
  else if (el.dataset.cn) l.chk[el.dataset.cn].n = el.value;
  else if (el.dataset.c) l.contacts[el.dataset.c][el.dataset.k] = el.value;
  else if (el.dataset.cap) l.photos[el.dataset.cap].cap = el.value;
  else return;
  save();
});
$('#loc').addEventListener('change', async e => {
  if (e.target.id === 'phf') {
    const fs = [...e.target.files], l = L(); e.target.value = ''; if (!fs.length) return;
    toast(tr('Riduco le foto…'));
    for (const f of fs) { try { const id = uid(); await phPut(id, await shrink(f)); l.photos.push({id, cap:''}); } catch (err) { toast(tr('Questa foto non si legge: prova un JPEG o un PNG.')); } }
    noUndo(); save(); renderLoc();
  }
  if (e.target.dataset.c && e.target.dataset.k === 'tel') renderLoc(); // compare il tasto «Chiama»
});
$('#cmp').addEventListener('change', e => { if (e.target.id === 'cset') { cmpSet = e.target.value; cmpSel = []; sessionStorage.setItem('ls.cset', cmpSet); renderCmp(); } });
$('#q').addEventListener('input', renderList);

// ---------- azioni ----------
const A = {
  back: () => { const s = document.body.dataset.screen; if (s === 'home') location.href = '../app/'; else go(s === 'loc' ? 'proj' : 'home'); },
  tab: b => go('proj', b.dataset.v),
  open: b => open(b.dataset.id),
  openloc: b => openLoc(b.dataset.id),
  example: () => { location.href = '../app/?esempio=location'; }, // il demo completo, uguale in tutte le app
  newp: () => dialog(`<div class="dh"><h2>Nuovo progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input id="np_t" class="notr" autofocus placeholder="Titolo del film, dello spot o della serie"></label>
    <label>Progetto Breakdown collegato<select id="np_sp">${spOptions('')}</select></label>
    <p class="hint">Dal Breakdown arrivano i set del copione: per ognuno vedi quante location hai visto e se una è confermata.</p>
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="create">Crea</button></div>`),
  create: () => { const p = fixP({id:uid(), title:$('#np_t').value.trim() || tr('Senza titolo'), upd:Date.now(), sp:$('#np_sp').value, date:'', locs:[]}); $('#dlg').close(); S.projects[p.id] = p; open(p.id); },
  close: () => $('#dlg').close(),
  pdel: async b => { const p = S.projects[b.dataset.id]; if (!confirm(tr(`Eliminare «${p.title}» con tutte le sue foto? Non si può annullare.`))) return; await delPhotos(p.locs); delete S.projects[p.id]; if (S.cur === p.id) S.cur = null; save(); renderHome(); },
  pjson: async b => { const p = b?.dataset.id ? S.projects[b.dataset.id] : P(); download(`Location_${p.title.replace(/[^\w]+/g, '_')}.json`, {app:'location', project:(await exportP([p]))[0]}); },
  backup: async () => { const all = await exportP(Object.values(S.projects)); download(`Location_backup_${today()}.json`, {app:'location', projects:Object.fromEntries(all.map(p => [p.id, p]))}); },
  imp: () => $('#impf').click(),
  settings: () => { const p = P(); dialog(`<div class="dh"><h2>Progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input data-pf="title" class="notr" value="${esc(p.title)}"></label>
    <label>Progetto Breakdown collegato<select data-pf="sp">${spOptions(p.sp)}</select></label>
    <label>Primo giorno di riprese<input type="date" data-pf="date" value="${esc(p.date)}"></label>
    <p class="hint">Il giorno serve a calcolare gli orari del sole; ogni location può averne uno suo.</p>
    <div class="dbtns"><button data-a="pjson">Scarica JSON del progetto</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`); },
  export: openExport,
  flt: b => { flt = b.dataset.v; sessionStorage.setItem('ls.flt', flt); renderList(); },
  setq: b => { $('#q').value = b.dataset.v; flt = ''; renderList(); },
  addloc: () => { const p = P(), q = $('#q').value.trim(), l = fixL({status:'vedere', set:q && p.locs.some(x => norm(x.set) === norm(q)) ? q : ''}); snap(); p.locs.push(l); save(); openLoc(l.id); $('#loc [data-f=name]').focus(); },
  status: b => { snap(); L().status = b.dataset.v; save(); $$('#loc [data-a=status]').forEach(x => x.toggleAttribute('aria-pressed', x === b)); refreshSide(); },
  chk: b => { snap(); L().chk[b.dataset.k].s = b.dataset.v; save(); $$(`#loc [data-a=chk][data-k=${b.dataset.k}]`).forEach(x => x.toggleAttribute('aria-pressed', x === b)); },
  addc: () => { snap(); L().contacts.push({name:'', role:'', tel:''}); save(); renderLoc(); $$('#loc [data-c][data-k=name]').at(-1).focus(); },
  delc: b => { snap(); L().contacts.splice(+b.dataset.i, 1); save(); renderLoc(); },
  phcov: b => { snap(); const f = L().photos.splice(+b.dataset.i, 1)[0]; L().photos.unshift(f); save(); renderLoc(); },
  phdel: async b => { if (!confirm(tr('Eliminare la foto?'))) return; const f = L().photos.splice(+b.dataset.i, 1)[0]; noUndo(); save(); await phDel(f.id).catch(() => {}); renderLoc(); },
  gps: b => {
    if (!navigator.geolocation) return toast(tr('Questo dispositivo non dà la posizione.'));
    const id = curLoc; b.disabled = true; b.textContent = tr('Cerco la posizione…');
    navigator.geolocation.getCurrentPosition(pos => {
      const l = P()?.locs.find(x => x.id === id); if (!l) return;
      snap(); l.lat = pos.coords.latitude.toFixed(5); l.lng = pos.coords.longitude.toFixed(5); save(); if (curLoc === id) renderLoc();
      toast(tr(`Posizione presa (± ${Math.round(pos.coords.accuracy)} m)`));
    }, err => { b.disabled = false; b.textContent = tr('Usa la mia posizione'); toast(tr(err.code === 1 ? 'Permesso negato: consenti la posizione nelle impostazioni del browser.' : 'Posizione non disponibile: riprova all\'aperto.')); },
    {enableHighAccuracy:true, timeout:20000, maximumAge:0});
  },
  delloc: async () => { const l = L(); if (!confirm(tr(`Eliminare «${l.name || tr('Location senza nome')}» con le sue foto?`))) return; P().locs = P().locs.filter(x => x !== l); noUndo(); save(); await delPhotos([l]); curLoc = null; go('proj'); },
  tocs: () => toCallSheet(L()),
  copy: async () => { try { await navigator.clipboard.writeText(csText(L())); toast(tr('Indirizzo e link copiati')); } catch (e) { copyDlg(L(), 'Seleziona il testo e copialo.'); } },
  cpick: b => {
    const id = b.dataset.id;
    if (cmpSel.includes(id)) cmpSel = cmpSel.filter(x => x !== id); else if (cmpSel.length >= 3) return toast(tr('Al massimo 3 location: togline una.')); else cmpSel.push(id);
    renderCmp();
  },
  print: printSheet, undo,
  lang: () => switchLang($('#lang').value)
};
document.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a && a.tagName !== 'SELECT' && A[a.dataset.a]) A[a.dataset.a](a, e); });
$('#dlg').addEventListener('change', e => { if (e.target.dataset.pf === 'sp') { snap(); P().sp = e.target.value; save(); } });
$('#lang').addEventListener('change', A.lang);
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !e.target.closest('input,textarea') && /^(proj|loc)$/.test(document.body.dataset.screen)) { e.preventDefault(); undo(); } });
$('#impf').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'location' || !(d.projects || d.project)) throw 0;
    const list = d.projects ? Object.values(d.projects) : [d.project];
    for (const p of list) if (!Array.isArray(p.locs)) throw 0;
    for (const p of list) {
      if (d.project) p.id = uid();
      for (const l of p.locs) for (const f of l.photos || []) { // id nuovi: due copie dello stesso progetto non devono condividere le foto
        f.id = uid(); if (f.data) await phPut(f.id, await (await fetch(f.data)).blob()); delete f.data;
      }
      S.projects[p.id] = fixP(p);
    }
    save(); renderHome(); toast(tr(`${list.length} progetti importati`));
  } catch (err) { alert(tr('File non valido: serve un JSON scaricato da Location Scout.')); }
});
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

// ---------- avvio (?lang=xx sceglie la lingua; ?demo apre l'esempio, ?demo=loc la prima scheda, ?demo=cmp il confronto) ----------
const QS = new URLSearchParams(location.search);
$('#lang').innerHTML = LANGS.map(([k, l]) => `<option value="${k}" lang="${k}">${l}</option>`).join('');
if (LOCALE[QS.get('lang')]) { localStorage.setItem('ls.lang', QS.get('lang')); localStorage.setItem('cinema-lang', QS.get('lang')); }
setLang(localStorage.getItem('cinema-lang') || localStorage.getItem('ls.lang') || autoLang());
document.body.dataset.tab = sessionStorage.getItem('ls.tab') || 'list';
if (QS.has('demo')) {
  let p = Object.values(S.projects).find(x => x.title === EX);
  if (!p) { p = example(); S.projects[p.id] = p; examplePhotos(p).then(() => { save(); render(); }, e => console.warn('example photos', e)); }
  S.cur = p.id; save(); const v = QS.get('demo');
  if (v === 'loc') openLoc(p.locs[0].id); else go('proj', v === 'cmp' ? 'cmp' : 'list');
} else go(sessionStorage.getItem('ls.screen') || 'home');
// progetto scelto nella home di Cinema (?progetto=Titolo): apre quello con lo stesso titolo; se manca, propone di crearlo col titolo già scritto.
// Il progetto d'esempio di Cinema invece si costruisce da solo, prendendo i dati dalle altre app come farebbe chi lo usa
function fromHub(openIt, create, demo) {
  const t = new URLSearchParams(location.search).get('progetto'), n = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t?.trim()) return; history.replaceState(history.state, '', location.pathname);
  const same = x => n(x) === n(t);
  if (!openIt(same)) (demo && same('Esempio · I pomodori della nonna') ? demo : create)(t.trim(), same);
}
fromHub(same => { const p = Object.values(S.projects).find(x => same(x.title)); if (p) open(p.id); return p; }, t => { go('home'); A.newp(); $('#np_t').value = t; }, t => { const p = example(); p.title = t; S.projects[p.id] = p; save(); examplePhotos(p).then(() => { save(); render(); }, e => console.warn('example photos', e)); open(p.id); });
// un'altra scheda ha scritto questi progetti, o qui è cambiato il titolo: vedi ../assets/progetti.js
Progetti.sync('location', s => { const cur = S.cur; S = s?.projects ? s : {projects:{}}; Object.values(S.projects).forEach(fixP); S.cur = S.projects[cur] ? cur : null; noUndo(); if ($('#dlg').open) $('#dlg').close(); go(document.body.dataset.screen); }, () => P() && [P().id, P().title]);
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// self-check: Londra il 21/6/2024 → alba 03:43 UTC, tramonto 20:21 UTC (calcolatore NOAA); all'equatore l'equinozio dura ~12 h; oltre il circolo polare d'estate il sole non tramonta
console.assert((() => { const m = am => sunAt('2024-06-21', 51.5074, -0.1278, -0.833, am); return Math.abs(m(true) - 223) < 2 && Math.abs(m(false) - 1221) < 2; })(), 'location sun self-check failed');
console.assert((() => { const s = sun('2024-03-20', 0, 0); return Math.abs(s.len - 727) < 4 && sunAt('2024-06-21', 80, 0, -0.833, true) === null; })(), 'location sun range self-check failed');
console.assert(ll({lat:'43,22', lng:'11.4'})?.[0] === 43.22 && ll({lat:'95', lng:'1'}) === null && ll({lat:'', lng:''}) === null, 'location coords self-check failed');
