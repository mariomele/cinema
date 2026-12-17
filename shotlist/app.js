'use strict';
// Shot List & Storyboard: per ogni scena le inquadrature da girare (formato, ottica, movimento, camera) con una foto o un disegno.
// Progetti nel localStorage, immagini in IndexedDB (il localStorage è troppo piccolo per le foto).
const KEY = 'shotlist.v1', BD_KEY = 'spoglio.v1';
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const natCmp = (a, b) => String(a).localeCompare(String(b), undefined, {numeric:true});
const dur = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;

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
  document.title = tr('Shot List & Storyboard · Inquadrature');
  $('#lang').value = LANG;
}
function switchLang(l) {
  localStorage.setItem('sl.lang', l); localStorage.setItem('cinema-lang', l); // una lingua per la home e tutte le app
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (trOrig.has(n) && trDone.get(n) === n.nodeValue) { n.nodeValue = trOrig.get(n); trOrig.delete(n); trDone.delete(n); }
  for (const el of document.body.querySelectorAll('[placeholder],[aria-label],[title]')) { const o = trOrig.get(el); if (o) { for (const a in o) el.setAttribute(a, o[a]); trOrig.delete(el); } }
  setLang(l); render();
}
const autoLang = () => (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase()).find(x => LOCALE[x]) || 'en';

// ---------- vocabolario: gli stessi formati e movimenti di Script Supervisor ----------
const SIZES = ['Totale','Campo lungo','Figura intera','Piano americano','Mezza figura','Primo piano','Primissimo piano','Dettaglio','Insert','Quinta (OTS)','Soggettiva','Due / gruppo'];
const MOVES = ['Fisso','Panoramica','Tilt','Carrellata avanti','Carrellata indietro','Carrellata laterale','Dolly in','Dolly out','Orbita','Pedestal su','Pedestal giù','Gru su','Gru giù','Zoom in','Zoom out','Crash zoom','Whip pan','Rack focus','Seguendo il soggetto','Camera a mano'];
const LENSES = [14, 18, 21, 24, 28, 32, 35, 40, 50, 65, 75, 85, 100, 135];
const CAMS = ['A', 'B'];
const IE = ['INT', 'EST', 'INT/EST'];
const DN = ['GIORNO', 'NOTTE', 'ALBA', 'TRAMONTO', 'MATTINA', 'SERA'];
// lettere delle inquadrature come sul set: niente I e O, si confondono con 1 e 0
const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const letter = i => i < LET.length ? LET[i] : LET[Math.floor(i / LET.length) - 1] + LET[i % LET.length];
const shotNum = (s, i) => s.num + letter(i);

// ---------- immagini in IndexedDB: chiave → data URL JPEG ----------
const idb = new Promise((ok, ko) => { const r = indexedDB.open('shotlist', 1); r.onupgradeneeded = () => r.result.createObjectStore('frames'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const fx = (mode, fn) => idb.then(db => new Promise((ok, ko) => { const t = db.transaction('frames', mode), r = fn(t.objectStore('frames')); t.oncomplete = () => ok(r.result); t.onerror = () => ko(t.error); }));
const fget = k => fx('readonly', s => s.get(k));
const fput = (k, v) => fx('readwrite', s => s.put(v, k)).catch(() => alert(tr('Memoria del browser piena: scarica un backup e togli i progetti vecchi.')));
const fdel = k => k && fx('readwrite', s => s.delete(k));
const FR = new Map(); // cache delle immagini già lette
const okImg = v => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(v); // da un file importato entrano solo immagini vere
const frameKeys = p => p.scenes.flatMap(s => s.shots.map(x => x.frame)).filter(Boolean);
async function loadFrames(p) { await Promise.all(frameKeys(p).filter(k => !FR.has(k)).map(k => fget(k).then(v => { if (v) FR.set(k, v); }))); }
async function framesOf(list) { const o = {}; for (const p of list) for (const k of frameKeys(p)) { const v = FR.get(k) || await fget(k); if (v) o[k] = v; } return o; }
function setFrame(sh, data) { sh.frame ||= uid(); FR.set(sh.frame, data); save(); return fput(sh.frame, data); }
// copia le immagini su chiavi nuove: due progetti non condividono mai un'immagine, così eliminarne uno non tocca l'altro
async function rekey(p, src = {}) {
  for (const sh of p.scenes.flatMap(s => s.shots)) {
    if (!sh.frame) continue;
    const v = src[sh.frame] ?? FR.get(sh.frame) ?? await fget(sh.frame);
    sh.frame = okImg(v) ? uid() : null;
    if (sh.frame) { FR.set(sh.frame, v); await fput(sh.frame, v); }
  }
}
// foto o disegno → JPEG di al massimo 1280 px
async function toJpeg(src) {
  const img = src instanceof HTMLCanvasElement ? src : await createImageBitmap(src);
  const k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .8);
}

// ---------- stato ----------
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S || !S.projects) S = {cur:null, projects:{}};
const P = () => S.projects[S.cur];
function fixP(p) {
  p.scenes ||= []; p.cols = +p.cols === 2 ? 2 : 3;
  p.scenes.forEach(s => { s.id ||= uid(); s.cast ||= []; s.shots ||= []; s.shots.forEach(x => { x.id ||= uid(); }); });
  return p;
}
Object.values(S.projects).forEach(fixP);
if (S.cur && !S.projects[S.cur]) S.cur = null;
function save() {
  if (P()) P().upd = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert(tr('Memoria del browser piena: scarica un backup e togli i progetti vecchi.')); }
}
// annulla: istantanee del progetto aperto (le immagini in IndexedDB restano come sono)
const hist = []; let lastSnap = 0;
function snap() { const t = Date.now(); if (t - lastSnap > 800) { hist.push(JSON.stringify(P())); if (hist.length > 60) hist.shift(); } lastSnap = t; $('#undo').disabled = false; }
function undo() {
  if (!hist.length) return;
  const p = JSON.parse(hist.pop()); S.projects[p.id] = p; S.cur = p.id; lastSnap = 0; save();
  if ($('#dlg').open) $('#dlg').close();
  render(); $('#undo').disabled = !hist.length; toast(tr('Modifica annullata'));
}
const sorted = p => [...p.scenes].sort((a, b) => natCmp(a.num, b.num));
const setupOf = list => list.reduce((a, x) => a + (+x.setup || 0), 0);
const find = id => { for (const s of P().scenes) { const i = s.shots.findIndex(x => x.id === id); if (i >= 0) return [s, s.shots[i], i]; } return []; };
const parts = (...a) => a.filter(Boolean).map(x => `<span>${x}</span>`).join(' · '); // un pezzo per nodo, così ogni pezzo si traduce da solo
const head = s => `<span>${esc(s.ie)}</span> <span class="notr">${esc(s.set)}</span> · <span>${esc(s.dn)}</span>`;
const tech = x => parts(esc(x.size), x.lens ? `${+x.lens} mm` : '', esc(x.move), x.cam ? `Cam ${esc(x.cam)}` : '');
const img = (x, cls = '') => FR.get(x.frame) ? `<img class="${cls}" src="${FR.get(x.frame)}" alt="">` : `<span class="nof ${cls}">${x.frame ? '' : '+'}</span>`;

// ---------- schermate ----------
function go(screen, tab) {
  if (screen === 'proj' && !P()) screen = 'home';
  document.body.dataset.screen = screen;
  if (tab) document.body.dataset.tab = tab;
  sessionStorage.setItem('sl.screen', screen); sessionStorage.setItem('sl.tab', document.body.dataset.tab);
  render(); $('main .screen:not([hidden])')?.scrollTo(0, 0);
  if (screen === 'proj') loadFrames(P()).then(render);
}
function render() {
  const sc = document.body.dataset.screen, tab = document.body.dataset.tab, p = P();
  $('#ttl').textContent = sc === 'proj' ? p.title : 'Shot List';
  $$('.tabs [data-v]').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === tab));
  $$('main .screen').forEach(s => { s.hidden = sc !== 'proj' || s.id !== tab; });
  if (sc === 'home') return renderHome();
  if (tab === 'list') renderList(); else renderBoard();
}

// ---------- home ----------
function renderHome() {
  const list = Object.values(S.projects).sort((a, b) => b.upd - a.upd);
  $('#plist').innerHTML = list.length ? list.map(p => {
    const shots = p.scenes.flatMap(s => s.shots), fr = shots.filter(x => x.frame).length;
    return `<article class="proj"><button class="open" data-a="open" data-id="${p.id}"><span class="ver">${parts(`${p.scenes.length} scene`, `${shots.length} inquadrature`)}</span><h3 class="notr">${esc(p.title)}</h3>
      <span class="meta">${parts(`${fr}/${shots.length} con immagine`, setupOf(shots) ? `${dur(setupOf(shots))} di setup` : '')}</span></button>
      <div class="pops"><button data-a="pdup" data-id="${p.id}">Duplica</button><button data-a="pjson" data-id="${p.id}">JSON</button><button data-a="pdel" data-id="${p.id}">Elimina</button></div></article>`;
  }).join('') : `<div class="empty"><p>Nessun progetto. Creane uno, prendi le scene da Breakdown oppure guarda come funziona con un esempio.</p><div class="dbtns start"><button class="pri" data-a="newp">+ Nuovo progetto</button><button data-a="bd">Da Breakdown</button><button data-a="example">Apri l'esempio</button></div></div>`;
}

// ---------- shot list ----------
function renderList() {
  const p = P(), all = p.scenes.flatMap(s => s.shots);
  $('#lprog').innerHTML = p.scenes.length ? parts(`${p.scenes.length} scene`, `${all.length} inquadrature`, setupOf(all) ? `${dur(setupOf(all))} di setup` : '') : '';
  $('#scenes').innerHTML = `<h2 class="ptitle notr">${esc(p.title)}</h2>` + (sorted(p).map(s => `<section class="scard"><header class="shd"><b class="n notr">${esc(s.num)}</b>
      <div class="sh"><h3>${head(s)}</h3>${s.desc ? `<p class="notr">${esc(s.desc)}</p>` : ''}<p class="hint">${parts(`${s.shots.length} inquadrature`, setupOf(s.shots) ? `${dur(setupOf(s.shots))} di setup` : '')}${s.cast.length ? ` · <span class="notr">${esc(s.cast.join(', '))}</span>` : ''}</p></div>
      <div class="row"><button data-a="scedit" data-id="${s.id}">Scena</button><button class="pri" data-a="addshot" data-id="${s.id}">+ Inquadratura</button></div></header>
    <div class="shots">${s.shots.map((x, i) => `<div class="shot"><button class="th" data-a="shot" data-id="${x.id}" aria-label="Apri ${esc(shotNum(s, i))}">${img(x)}</button>
      <button class="sb" data-a="shot" data-id="${x.id}"><span class="l1"><b class="sn notr">${esc(shotNum(s, i))}</b> <span class="tc">${tech(x)}</span></span>${x.desc ? `<span class="sd notr">${esc(x.desc)}</span>` : ''}
        <span class="sx">${x.cast ? `<span class="notr">${esc(x.cast)}</span>` : ''}${x.cast && x.notes ? ' · ' : ''}${x.notes ? `<span class="notr">${esc(x.notes)}</span>` : ''}</span></button>
      <span class="su">${x.setup ? `${+x.setup} min` : ''}</span>
      <div class="sa"><button data-a="mv" data-id="${x.id}" data-d="-1" aria-label="Sposta su"${i ? '' : ' disabled'}>↑</button><button data-a="mv" data-id="${x.id}" data-d="1" aria-label="Sposta giù"${i < s.shots.length - 1 ? '' : ' disabled'}>↓</button><button data-a="dup" data-id="${x.id}">Duplica</button></div></div>`).join('')
      || '<p class="drop">Nessuna inquadratura. Aggiungi la prima.</p>'}</div></section>`).join('')
    || `<div class="empty"><p>Nessuna scena. Prendile da Breakdown oppure aggiungile a mano.</p><div class="dbtns start"><button class="pri" data-a="bd">Importa scene da Breakdown</button><button data-a="addscene">+ Scena</button></div></div>`);
}

// ---------- storyboard ----------
function renderBoard() {
  const p = P();
  $$('#board .seg button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === p.cols));
  const sc = sorted(p).filter(s => s.shots.length);
  $('#sb').innerHTML = `<h2 class="ptitle notr">${esc(p.title)}</h2>` + (sc.map(s => `<section class="sbs"><h3 class="sbh"><span>Scena</span> <b class="notr">${esc(s.num)}</b> · ${head(s)}</h3>
    <div class="sbg c${p.cols}">${s.shots.map((x, i) => `<button class="fr" data-a="shot" data-id="${x.id}"><span class="pic">${img(x)}</span>
      <span class="cap"><b class="notr">${esc(shotNum(s, i))}</b> ${parts(esc(x.size), x.lens ? `${+x.lens} mm` : '', esc(x.move))}</span>${x.desc ? `<span class="cd notr">${esc(x.desc)}</span>` : ''}</button>`).join('')}</div></section>`).join('')
    || `<div class="empty"><p>Lo storyboard è vuoto: aggiungi le inquadrature nella shot list.</p></div>`);
}

// ---------- scheda della scena ----------
const opts = (list, v, blank) => (blank ? '<option value="">—</option>' : '') + list.map(x => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
let cur = null; // scena o inquadratura aperta nel dialogo
function sceneDlg(id) {
  const s = P().scenes.find(x => x.id === id); if (!s) return; cur = s;
  dialog(`<div class="dh"><h2>Scena <input data-f="num" class="numi notr" value="${esc(s.num)}" aria-label="Numero scena"></h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="g3"><label>Int./Est.<select data-f="ie">${opts(IE, s.ie)}</select></label><label class="w2">Set<input data-f="set" class="notr" value="${esc(s.set)}" placeholder="CUCINA"></label></div>
    <div class="g3"><label>Momento<select data-f="dn">${opts(DN, s.dn)}</select></label><label class="w2">Cast<input data-f="cast" class="notr" value="${esc(s.cast.join(', '))}" placeholder="Nomi separati da virgola"></label></div>
    <label>Sinossi<textarea data-f="desc" rows="2" placeholder="Cosa succede, in una riga">${esc(s.desc)}</textarea></label>
    <div class="dbtns"><button data-a="scdel" class="dl">Elimina scena</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`);
}

// ---------- scheda dell'inquadratura ----------
function shotDlg(id) {
  const [s, x, i] = find(id); if (!x) return; cur = x;
  dialog(`<div class="dh"><h2><span>Inquadratura</span> <span class="notr">${esc(shotNum(s, i))}</span></h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p class="hint">${head(s)}</p>
    <div class="frm">${img(x)}</div>
    <div class="dbtns start"><button data-a="photo" data-v="cam">Scatta foto</button><button data-a="photo" data-v="gal">Dalla galleria</button><button data-a="sketch" data-id="${id}">Disegna</button>${x.frame ? '<button data-a="unframe" class="dl">Togli immagine</button>' : ''}</div>
    <div class="g3"><label>Formato<select data-f="size">${opts(SIZES, x.size, 1)}</select></label><label>Ottica (mm)<input data-f="lens" type="number" min="1" inputmode="numeric" list="dl-lens" value="${esc(x.lens)}" placeholder="35"></label><label>Camera<select data-f="cam">${opts(CAMS, x.cam, 1)}</select></label></div>
    <datalist id="dl-lens">${LENSES.map(v => `<option value="${v}">`).join('')}</datalist>
    <div class="g3"><label class="w2">Movimento<select data-f="move">${opts(MOVES, x.move, 1)}</select></label><label>Setup (min)<input data-f="setup" type="number" min="0" step="5" inputmode="numeric" value="${esc(x.setup)}" placeholder="15"></label></div>
    <label>Descrizione<textarea data-f="desc" rows="2" class="notr" placeholder="Cosa si vede e cosa succede nell'inquadratura">${esc(x.desc)}</textarea></label>
    <label>Cast<input data-f="cast" class="notr" list="dl-cast" value="${esc(x.cast)}" placeholder="Chi è in campo"></label><datalist id="dl-cast">${s.cast.map(v => `<option value="${esc(v)}">`).join('')}</datalist>
    <label>Note<textarea data-f="notes" rows="2" placeholder="Attrezzatura, luce, suono, cose da ricordare">${esc(x.notes)}</textarea></label>
    <div class="dbtns"><button data-a="shdel" class="dl">Elimina</button><span class="sp"></span><button data-a="snav" data-d="-1" aria-label="Inquadratura precedente">←</button><button data-a="snav" data-d="1" aria-label="Inquadratura successiva">→</button><button class="pri" data-a="close">Fatto</button></div>`, 'big');
}

// ---------- disegno col dito o col mouse, salvato come immagine ----------
let pen = 'pen', dirty = false;
function sketchDlg(id) {
  const [s, x, i] = find(id); dirty = false;
  dialog(`<div class="dh"><h2><span>Disegno</span> <span class="notr">${esc(shotNum(s, i))}</span></h2><button class="x" data-a="shot" data-id="${id}" aria-label="Chiudi">✕</button></div>
    <canvas id="cv" width="1280" height="720"></canvas>
    <div class="dbtns"><div class="seg" role="group" aria-label="Strumento"><button data-a="pen" data-v="pen" aria-pressed="${pen === 'pen'}">Penna</button><button data-a="pen" data-v="eraser" aria-pressed="${pen === 'eraser'}">Gomma</button></div><button data-a="sclear">Cancella tutto</button>
      <span class="sp"></span><button data-a="shot" data-id="${id}">Annulla</button><button class="pri" data-a="ssave" data-id="${id}">Salva disegno</button></div>`, 'big');
  const c = $('#cv'), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  if (FR.get(x.frame)) { const im = new Image(); im.onload = () => { const k = Math.max(c.width / im.width, c.height / im.height); g.drawImage(im, (c.width - im.width * k) / 2, (c.height - im.height * k) / 2, im.width * k, im.height * k); }; im.src = FR.get(x.frame); } // si disegna sopra la foto
}
let stroke = null;
document.addEventListener('pointerdown', e => {
  if (e.target.id !== 'cv' || e.button > 0) return;
  e.preventDefault(); const c = e.target, g = c.getContext('2d'); c.setPointerCapture(e.pointerId); dirty = true;
  Object.assign(g, {lineCap:'round', lineJoin:'round', strokeStyle:pen === 'pen' ? '#15110f' : '#fff', lineWidth:pen === 'pen' ? 5 : 44});
  const r = c.getBoundingClientRect(), at = ev => [(ev.clientX - r.left) * c.width / r.width, (ev.clientY - r.top) * c.height / r.height];
  stroke = {g, at}; g.beginPath(); g.moveTo(...at(e)); g.lineTo(...at(e)); g.stroke();
});
document.addEventListener('pointermove', e => { if (!stroke) return; for (const ev of e.getCoalescedEvents?.() || [e]) { stroke.g.lineTo(...stroke.at(ev)); } stroke.g.stroke(); stroke.g.beginPath(); stroke.g.moveTo(...stroke.at(e)); });
const endStroke = () => { stroke = null; };
document.addEventListener('pointerup', endStroke);
document.addEventListener('pointercancel', endStroke);

// ---------- Breakdown → scene (legge soltanto spoglio.v1, non lo modifica) ----------
function bdProjects() { let d; try { d = JSON.parse(localStorage.getItem(BD_KEY)); } catch (e) {} return Object.entries(d?.projects || {}).map(([id, p]) => ({...p, id})).filter(p => Array.isArray(p.scenes) && p.scenes.length).sort((a, b) => (b.upd || 0) - (a.upd || 0)); }
const fromBd = s => ({id:uid(), num:String(s.num ?? ''), ie:s.ie || 'INT', dn:s.dn || 'GIORNO', set:s.set || '', desc:s.desc || '', cast:[...(s.el?.cast || [])], shots:[]});
function bdDlg() {
  const list = bdProjects(), inProj = document.body.dataset.screen === 'proj';
  dialog(`<div class="dh"><h2>Scene da Breakdown</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    ${list.length ? `<p class="hint">${inProj ? 'Scegli il progetto: le scene che mancano si aggiungono a questa shot list.' : 'Scegli il progetto: diventa una nuova shot list con tutte le sue scene.'}</p>
      <div class="mvl">${list.map(p => `<button data-a="bdpick" data-id="${esc(p.id)}"><span class="notr">${esc(p.title)}</span> <small>${p.scenes.length} scene</small></button>`).join('')}</div>`
    : `<p class="hint">Nessun progetto di Breakdown su questo dispositivo. Apri Breakdown & Stripboard, spoglia il copione e torna qui.</p><div class="dbtns start"><a class="btn" href="../spoglio/">Apri Breakdown</a></div>`}`);
}
function bdPick(id) {
  const b = bdProjects().find(p => p.id === id); if (!b) return;
  $('#dlg').close();
  if (document.body.dataset.screen === 'proj') {
    const p = P(), have = new Set(p.scenes.map(s => s.num)), add = b.scenes.filter(s => !have.has(String(s.num))).map(fromBd);
    snap(); p.scenes.push(...add); save(); render(); return toast(tr(`${add.length} scene importate`));
  }
  const p = fixP({id:uid(), title:b.title || tr('Senza titolo'), upd:Date.now(), src:b.id, scenes:[...b.scenes].sort((x, y) => natCmp(x.num, y.num)).map(fromBd)});
  S.projects[p.id] = p; open(p.id); toast(tr(`${p.scenes.length} scene importate`));
}

// ---------- esempio: dati inventati, immagini = schizzi generati ----------
function doodle(size) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 640, 360); Object.assign(g, {strokeStyle:'#2a2622', lineWidth:4, lineCap:'round', lineJoin:'round'});
  const line = (...pt) => { g.beginPath(); g.moveTo(pt[0], pt[1]); for (let i = 2; i < pt.length; i += 2) g.lineTo(pt[i], pt[i + 1]); g.stroke(); };
  const k = {'Campo lungo':.25, Totale:.4, 'Figura intera':.85, 'Piano americano':1.2, 'Mezza figura':1.6, 'Primo piano':2.6, 'Primissimo piano':3.6}[size] ?? 0;
  if (!k) { line(250, 300, 250, 160, 390, 160, 390, 300, 250, 300); line(240, 150, 400, 150); return c.toDataURL('image/jpeg', .8); } // dettaglio: un barattolo
  if (k < 1) { line(0, 250, 640, 250); line(60, 250, 130, 170, 200, 250); g.beginPath(); g.arc(470, 130, 50 * k + 20, 0, 7); g.stroke(); } // orizzonte, collina, sole
  const h = 220 * k, top = k < 1 ? 250 - h : 70, r = h * .1, cx = 320;
  g.beginPath(); g.arc(cx, top + r, r, 0, 7); g.stroke();
  line(cx - r * 2, top + r * 3.2, cx - r * 1.2, top + r * 2.3, cx + r * 1.2, top + r * 2.3, cx + r * 2, top + r * 3.2); // spalle
  line(cx, top + r * 2, cx, top + h * .6); line(cx, top + h * .6, cx - r, top + h); line(cx, top + h * .6, cx + r, top + h);
  return c.toDataURL('image/jpeg', .8);
}
function example() {
  const sh = (size, lens, move, cam, desc, cast, setup, notes = '') => ({id:uid(), size, lens, move, cam, desc, cast, setup, notes, frame:null});
  const p = fixP({id:uid(), title:'Esempio · Il ciliegio', upd:Date.now(), demo:true, cols:3, scenes:[
    {id:uid(), num:'1', ie:'EST', dn:'ALBA', set:'GIARDINO', desc:'Marta trova il vecchio ciliegio fiorito.', cast:['MARTA'], shots:[
      sh('Campo lungo', 24, 'Gru giù', 'A', 'Il giardino nella nebbia, Marta entra dal cancello.', 'MARTA', 45, 'Macchina del fumo'),
      sh('Figura intera', 35, 'Carrellata laterale', 'A', 'Marta cammina verso il ciliegio.', 'MARTA', 20, 'Binario 6 m'),
      sh('Primo piano', 85, 'Fisso', 'B', 'Marta alza lo sguardo verso i fiori.', 'MARTA', 10)]},
    {id:uid(), num:'2', ie:'INT', dn:'GIORNO', set:'CUCINA', desc:'Il nonno prepara la marmellata di ciliegie.', cast:['NONNO PIETRO', 'MARTA'], shots:[
      sh('Totale', 28, 'Fisso', 'A', 'La cucina, il nonno ai fornelli, Marta sulla porta.', 'NONNO PIETRO, MARTA', 30),
      sh('Mezza figura', 50, 'Camera a mano', 'A', 'Il nonno versa le ciliegie nella pentola.', 'NONNO PIETRO', 15),
      sh('Dettaglio', 100, 'Rack focus', 'B', 'Il barattolo sul tavolo, fuoco dal vetro alla finestra.', '', 15, 'Barattolo con etichetta a mano')]},
    {id:uid(), num:'3', ie:'EST', dn:'TRAMONTO', set:'STRADA DEI CILIEGI', desc:'Marta e il nonno tornano a casa.', cast:['MARTA', 'NONNO PIETRO'], shots:[
      sh('Totale', 21, 'Dolly out', 'A', 'I due si allontanano sulla strada, il sole basso.', 'MARTA, NONNO PIETRO', 40, 'Finestra di luce: 20 minuti')]}]});
  p.scenes.forEach(s => s.shots.forEach(x => setFrame(x, doodle(x.size))));
  return p;
}
function open(id, tab = 'list') { S.cur = id; hist.length = 0; $('#undo').disabled = true; save(); go('proj', tab); }
const newShot = () => ({id:uid(), size:'', lens:'', move:'', cam:'A', desc:'', cast:'', notes:'', setup:'', frame:null});

// ---------- dialoghi ----------
function dialog(html, cls = '') { const g = $('#dlg'); g.className = cls; g.innerHTML = `<div class="db">${html}</div>`; if (!g.open) { g.showModal(); (g.querySelector('[autofocus]') || g).focus(); } }
$('#dlg').addEventListener('close', () => { cur = null; stroke = null; if (document.body.dataset.screen === 'proj') render(); });
$('#dlg').addEventListener('input', e => {
  const el = e.target, f = el.dataset.f;
  if (f && cur) { snap(); cur[f] = f === 'cast' && cur.shots ? el.value.split(',').map(v => v.trim().toUpperCase()).filter(Boolean) : el.value; save(); }
  if (el.dataset.pf) { snap(); P()[el.dataset.pf] = el.value; save(); $('#ttl').textContent = P().title; }
});
$('#dlg').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'np_t') { e.preventDefault(); A.create(); } });
// foto dalla fotocamera o dalla galleria per l'inquadratura aperta
let pending = null;
for (const id of ['cam', 'gal']) $('#' + id).addEventListener('change', async e => {
  const f = e.target.files[0], sid = pending; e.target.value = ''; if (!f || !sid) return;
  try { const [, x] = find(sid); snap(); await setFrame(x, await toJpeg(f)); shotDlg(sid); render(); } catch (err) { toast(tr('Immagine non leggibile')); }
});

// ---------- azioni ----------
// ---------- esporta: le tabelle per ../assets/export.js (numeri come numeri) ----------
const nOr = v => v === '' || v == null || isNaN(+v) ? v ?? '' : +v;
const shotRows = p => [['Scena', 'Inquadratura', 'Int./Est.', 'Momento', 'Set', 'Formato', 'Ottica (mm)', 'Movimento', 'Camera', 'Descrizione', 'Cast', 'Note', 'Setup (min)'].map(tr),
  ...sorted(p).flatMap(s => s.shots.map((x, i) => [s.num, shotNum(s, i), tr(s.ie), tr(s.dn), s.set, tr(x.size), nOr(x.lens), tr(x.move), x.cam, x.desc, x.cast, x.notes, nOr(x.setup)]))];
// una riga per scena: quante inquadrature e quanti minuti di setup
const sceneRows = p => [['Scena', 'Int./Est.', 'Momento', 'Set', 'Cast', 'Inquadrature', 'Setup (min)'].map(tr),
  ...sorted(p).map(s => [s.num, tr(s.ie), tr(s.dn), s.set, s.cast.join(', '), s.shots.length, setupOf(s.shots)])];

const A = {
  back: () => document.body.dataset.screen === 'home' ? location.href = '../app/' : go('home'),
  tab: b => go('proj', b.dataset.v),
  open: b => open(b.dataset.id),
  example: () => { location.href = '../app/?esempio=shotlist'; }, // il demo completo, uguale in tutte le app
  newp: () => dialog(`<div class="dh"><h2>Nuovo progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input id="np_t" class="notr" autofocus placeholder="Titolo del film, dello spot o della serie"></label>
    <p class="hint">Le scene si aggiungono a mano o si prendono da Breakdown.</p>
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="create">Crea</button></div>`),
  create: () => { const t = $('#np_t').value.trim(); $('#dlg').close(); const p = fixP({id:uid(), title:t || tr('Senza titolo'), upd:Date.now(), scenes:[]}); S.projects[p.id] = p; open(p.id); },
  pdup: async b => { const c = structuredClone(S.projects[b.dataset.id]); c.id = uid(); c.title += ' ' + tr('(copia)'); delete c.demo; await rekey(c); c.upd = Date.now(); S.projects[c.id] = c; save(); renderHome(); },
  pdel: b => { const p = S.projects[b.dataset.id]; if (!confirm(tr(`Eliminare «${p.title}»? Non si può annullare.`))) return; frameKeys(p).forEach(fdel); delete S.projects[p.id]; if (S.cur === p.id) S.cur = null; save(); renderHome(); },
  pjson: async b => { const p = S.projects[b.dataset.id || S.cur]; download(`ShotList_${p.title.replace(/[^\w]+/g, '_')}.json`, {app:'shotlist', project:p, frames:await framesOf([p])}); },
  backup: async () => { const l = Object.values(S.projects); download(`ShotList_backup_${new Date().toLocaleDateString('sv')}.json`, {app:'shotlist', projects:S.projects, frames:await framesOf(l)}); },
  imp: () => $('#impf').click(),
  bd: bdDlg,
  bdpick: b => bdPick(b.dataset.id),
  addscene: () => { const p = P(), n = Math.max(0, ...p.scenes.map(s => parseInt(s.num) || 0)) + 1, s = {id:uid(), num:String(n), ie:'INT', dn:'GIORNO', set:'', desc:'', cast:[], shots:[]}; snap(); p.scenes.push(s); save(); sceneDlg(s.id); $('#dlg [data-f=set]').focus(); },
  scedit: b => sceneDlg(b.dataset.id),
  scdel: () => { const s = cur; if (!confirm(tr(`Eliminare la scena ${s.num} e le sue inquadrature?`))) return; snap(); s.shots.forEach(x => fdel(x.frame)); P().scenes = P().scenes.filter(x => x !== s); save(); $('#dlg').close(); },
  addshot: b => { const s = P().scenes.find(x => x.id === b.dataset.id), x = newShot(); snap(); s.shots.push(x); save(); shotDlg(x.id); },
  shot: b => shotDlg(b.dataset.id),
  shdel: () => { const [s, x, i] = find(cur.id); if (!confirm(tr(`Eliminare l'inquadratura ${shotNum(s, i)}?`))) return; snap(); fdel(x.frame); FR.delete(x.frame); s.shots.splice(i, 1); save(); $('#dlg').close(); },
  snav: b => { const l = sorted(P()).flatMap(s => s.shots), i = l.indexOf(cur); shotDlg(l[(i + +b.dataset.d + l.length) % l.length].id); },
  mv: b => { const [s, , i] = find(b.dataset.id), j = i + +b.dataset.d; if (j < 0 || j >= s.shots.length) return; snap(); [s.shots[i], s.shots[j]] = [s.shots[j], s.shots[i]]; save(); render(); },
  dup: async b => { const [s, x, i] = find(b.dataset.id), c = {...x, id:uid(), frame:null}, v = x.frame && (FR.get(x.frame) || await fget(x.frame)); snap(); s.shots.splice(i + 1, 0, c); if (v) await setFrame(c, v); save(); render(); toast(tr(`Duplicata come ${shotNum(s, i + 1)}`)); },
  photo: b => { pending = cur.id; $('#' + b.dataset.v).click(); },
  unframe: () => { const x = cur; snap(); fdel(x.frame); FR.delete(x.frame); x.frame = null; save(); shotDlg(x.id); },
  sketch: b => sketchDlg(b.dataset.id),
  pen: b => { pen = b.dataset.v; $$('#dlg .seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  sclear: () => { const c = $('#cv'), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); dirty = true; },
  ssave: async b => { const [, x] = find(b.dataset.id); if (dirty) { snap(); await setFrame(x, await toJpeg($('#cv'))); } shotDlg(x.id); },
  cols: b => { snap(); P().cols = +b.dataset.v; save(); render(); },
  settings: () => { const p = P(); dialog(`<div class="dh"><h2>Progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input data-pf="title" class="notr" value="${esc(p.title)}"></label>
    <div class="dbtns"><button data-a="pjson">Scarica JSON del progetto</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`); },
  export: () => {
    const p = P();
    CinemaExport.open({name:`ShotList_${p.title}`, title:`Shot List · ${p.title}`, pdf:A.print,
      tables:() => [{name:tr('Inquadrature'), rows:shotRows(p)}, {name:tr('Scene'), rows:sceneRows(p)}],
      extra:[{label:'JSON', note:tr('Backup del progetto, da riaprire su un altro telefono'), run:() => A.pjson({dataset:{}})}]});
  },
  undo,
  close: () => $('#dlg').close(),
  print: () => window.print(),
  lang: () => switchLang($('#lang').value)
};
function download(name, obj) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj)], {type:'application/json'})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
document.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a && a.tagName !== 'SELECT' && A[a.dataset.a]) A[a.dataset.a](a, e); });
$('#lang').addEventListener('change', A.lang);
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !e.target.closest('input,textarea') && document.body.dataset.screen === 'proj') { e.preventDefault(); undo(); } });
$('#impf').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'shotlist' || !(d.projects || d.project)) throw 0;
    const list = d.projects ? Object.values(d.projects) : [d.project], fr = d.frames || {};
    for (const p of list) {
      if (!Array.isArray(p.scenes)) throw 0;
      fixP(p);
      if (d.project) { p.id = uid(); await rekey(p, fr); } // un progetto singolo entra come copia nuova
      else for (const x of p.scenes.flatMap(s => s.shots)) if (x.frame) { if (okImg(fr[x.frame])) { FR.set(x.frame, fr[x.frame]); await fput(x.frame, fr[x.frame]); } else if (!await fget(x.frame)) x.frame = null; }
      S.projects[p.id] = p;
    }
    save(); renderHome(); toast(tr(`${list.length} progetti importati`));
  } catch (err) { alert(tr('File non valido: serve un JSON scaricato da Shot List & Storyboard.')); }
});
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

// ---------- avvio (?lang=xx e ?demo servono per le prove e le anteprime) ----------
const Q = new URLSearchParams(location.search);
if (LOCALE[Q.get('lang')]) { localStorage.setItem('sl.lang', Q.get('lang')); localStorage.setItem('cinema-lang', Q.get('lang')); }
$('#lang').innerHTML = LANGS.map(([k, l]) => `<option value="${k}" lang="${k}">${l}</option>`).join('');
setLang(localStorage.getItem('cinema-lang') || localStorage.getItem('sl.lang') || autoLang());
document.body.dataset.tab = Q.get('tab') || sessionStorage.getItem('sl.tab') || 'list';
if (Q.has('demo')) { const d = Object.values(S.projects).find(p => p.demo) || example(); S.projects[d.id] = d; open(d.id, Q.get('tab') || 'list'); }
else go(sessionStorage.getItem('sl.screen') || 'home');
// progetto scelto nella home di Cinema (?progetto=Titolo): apre quello con lo stesso titolo; se manca, propone di crearlo col titolo già scritto.
// Il progetto d'esempio di Cinema invece si costruisce da solo, prendendo i dati dalle altre app come farebbe chi lo usa
function fromHub(openIt, create, demo) {
  const t = new URLSearchParams(location.search).get('progetto'), n = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t?.trim()) return; history.replaceState(history.state, '', location.pathname);
  const same = x => n(x) === n(t);
  if (!openIt(same)) (demo && same('Esempio · I pomodori della nonna') ? demo : create)(t.trim(), same);
}
fromHub(same => { const p = Object.values(S.projects).find(x => same(x.title)); if (p) open(p.id); return p; }, t => { go('home'); A.newp(); $('#np_t').value = t; }, (t, same) => { const b = bdProjects().find(x => same(x.title)); if (!b) return A.newp();
  bdPick(b.id); const p = P(), sh = (size, lens, move, desc) => ({id:uid(), size, lens, move, cam:'A', desc, cast:'', setup:15, notes:'', frame:null});
  p.scenes.find(s => s.num === '1')?.shots.push(sh('Totale', 28, 'Fisso', 'La cucina, la nonna al fornello.'), sh('Primo piano', 85, 'Fisso', 'La nonna assaggia il sugo.'));
  p.scenes.find(s => s.num === '3')?.shots.push(sh('Mezza figura', 50, 'Camera a mano', 'Tutti a tavola, il barattolo passa di mano.'));
  save(); render(); });
// un'altra scheda ha scritto questi progetti, o qui è cambiato il titolo: vedi ../assets/progetti.js
Progetti.sync('shotlist', s => { const cur = S.cur; S = s?.projects ? s : {cur:null, projects:{}}; Object.values(S.projects).forEach(fixP); S.cur = S.projects[cur] ? cur : null; hist.length = 0; $('#undo').disabled = true; if ($('#dlg').open) $('#dlg').close(); go(document.body.dataset.screen); }, () => P() && [P().id, P().title]);
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// self-check: numeri delle inquadrature, scene da Breakdown
console.assert(letter(0) === 'A' && letter(7) === 'H' && letter(8) === 'J' && letter(23) === 'Z' && letter(24) === 'AA' && shotNum({num:'12'}, 1) === '12B', 'shotlist letters self-check failed');
console.assert((() => { const s = fromBd({num:4, ie:'EST', dn:'ALBA', set:'ORTO', el:{cast:['LUCA']}}); return s.num === '4' && s.cast[0] === 'LUCA' && s.shots.length === 0; })(), 'shotlist breakdown self-check failed');
