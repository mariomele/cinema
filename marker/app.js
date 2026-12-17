'use strict';
// Marker: marker col timecode ora del giorno presi sul set, poi messi sulle clip in DaVinci Resolve (prompt per Claude con
// l'MCP, script Python, EDL), Final Cut (FCPXML) o in un foglio (CSV). Dati nel localStorage.
const KEY = 'marker.v1';
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pad = (n, w = 2) => String(n).padStart(w, '0');
const today = () => new Date().toLocaleDateString('sv');

// ---------- lingue: l'interfaccia è scritta in italiano; i18n.js traduce ogni testo (o modello con {0}…), come nelle altre app ----------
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
const SKIP_TR = 'textarea,script,style,pre,output,.notr';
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
  document.title = tr('Marker · Timecode ora del giorno');
  $('#lang').value = LANG;
}
function switchLang(l) {
  localStorage.setItem('mk.lang', l); localStorage.setItem('cinema-lang', l); // una lingua per la home e tutte le app
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (trOrig.has(n) && trDone.get(n) === n.nodeValue) { n.nodeValue = trOrig.get(n); trOrig.delete(n); trDone.delete(n); }
  for (const el of document.body.querySelectorAll('[placeholder],[aria-label],[title]')) { const o = trOrig.get(el); if (o) { for (const a in o) el.setAttribute(a, o[a]); trOrig.delete(el); } }
  setLang(l); render();
}
const autoLang = () => (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase()).find(x => LOCALE[x]) || 'en';
const parts = (...a) => a.filter(Boolean).map(x => `<span>${x}</span>`).join(' · '); // un pezzo per nodo, così ogni pezzo si traduce da solo

// ---------- timecode ----------
// shortcut: per 23.976/29.97/59.94 il TC si conta a 24/30/60 fotogrammi nominali e senza drop frame, come fanno quasi
// tutte le camere in time of day; se serve il drop frame vero, va gestito in tc()/tc2s() e negli export.
const FPS = ['23.976', '24', '25', '29.97', '30', '48', '50', '59.94', '60'];
const nom = fps => Math.round(+fps) || 25;
const DAY = 86400;
const wrap = s => ((s % DAY) + DAY) % DAY;
function tc(s, fps) {
  const n = nom(fps), f = Math.floor(wrap(s) * n + 1e-6), sec = Math.floor(f / n);
  return `${pad(Math.floor(sec / 3600))}:${pad(Math.floor(sec / 60) % 60)}:${pad(sec % 60)}:${pad(f % n)}`;
}
function tc2s(str, fps) { // «10:42:07:12», «10;42;07;12», «10.42.07» o «10420712» → secondi dalla mezzanotte
  const v = String(str || '').trim(), d = v.replace(/\D/g, '');
  const p = /[:;.,]/.test(v) ? v.split(/[:;.,]/).map(Number) : d.length >= 6 ? d.match(/\d\d/g).map(Number) : null;
  if (!p || p.length < 3 || p.some(isNaN)) return null;
  const [h, m, s, f = 0] = p, n = nom(fps);
  return h < 24 && m < 60 && s < 60 && f < n ? h * 3600 + m * 60 + s + f / n : null;
}
const frames = (s, fps) => Math.round(s * nom(fps));
const rawTod = () => { const d = new Date(); return (d - new Date(d).setHours(0, 0, 0, 0)) / 1000; };
const tod = s => wrap(rawTod() + (s.off || 0));
const hms = s => { s = Math.max(0, Math.round(s)); return s >= 3600 ? `${Math.floor(s / 3600)}h${pad(Math.floor(s / 60) % 60)}` : s >= 60 ? `${Math.floor(s / 60)}′${pad(s % 60)}″` : `${s}″`; };

// ---------- colori dei marker: gli stessi nomi di DaVinci Resolve ----------
const COLORS = {Blue:'#3c8ce6', Cyan:'#3fd0d8', Green:'#46b85a', Yellow:'#f1d43a', Red:'#e5484d', Pink:'#f08bc0', Purple:'#9b6be0', Fuchsia:'#d63fb0',
  Rose:'#f0a0a8', Lavender:'#b9a6f0', Sky:'#8fd0f5', Mint:'#8fe0b8', Lemon:'#f2ee8a', Sand:'#cdb38a', Cocoa:'#8a6a4f', Cream:'#f3ead2'};
const CNAME = {Blue:'Blu', Cyan:'Ciano', Green:'Verde', Yellow:'Giallo', Red:'Rosso', Pink:'Rosa', Purple:'Viola', Fuchsia:'Fucsia', Rose:'Rosa antico',
  Lavender:'Lavanda', Sky:'Cielo', Mint:'Menta', Lemon:'Limone', Sand:'Sabbia', Cocoa:'Cacao', Cream:'Crema'};
const PRESETS = () => [['Buona','Green'], ['Da rivedere','Yellow'], ['Errore','Red'], ['Momento','Blue'], ['Audio','Cyan'], ['Idea','Purple']].map(([name, color]) => ({id:uid(), name:tr(name), color})); // nella lingua dell'interfaccia: sono nomi che l'utente poi modifica

// ---------- dati ----------
let S = (() => { try { const s = JSON.parse((localStorage.getItem(KEY) || localStorage.getItem('segna.v1'))); if (s && s.sessions) return s; } catch (e) {} return {sessions:{}, cur:null}; })();
const save = () => {
  const s = P(); if (s) s.upd = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert(tr('Memoria del browser piena: scarica le sessioni in JSON e togli quelle vecchie.')); }
};
const P = () => S.sessions[S.cur];
const fixS = s => ({id:uid(), title:'Senza titolo', day:today(), fps:'25', reel:'', off:0, presets:PRESETS(), marks:[], open:null, last:null, upd:Date.now(), ...s});
const preset = (s, id) => id == null ? {name:'Intervallo', color:'Sand'} : s.presets.find(p => p.id === id) || {name:'Marker', color:'Blue'}; // null = intervallo ancora senza tipo
const recCol = s => s.recColor || 'Cream'; // Rec e Stop: colore a parte, scelto in «Pulsanti»; di base crema, lontano dal rosso di Errore
const sorted = s => [...s.marks].sort((a, b) => a.t - b.t);

function example() {
  const s = fixS({title:'Corto · Il gatto del faro', day:'2026-12-05', fps:'25', reel:'A001'});
  const [ok, rev, err, mom, aud, idea] = s.presets.map(p => p.id);
  const at = (h, m, sec, f) => h * 3600 + m * 60 + sec + f / 25;
  s.marks = [
    [at(9, 12, 4, 10), 0, mom, 'Sc. 4 — il gatto entra dalla finestra'],
    [at(9, 14, 31, 0), 0, err, 'Microfono in campo, in alto a destra'],
    [at(9, 18, 2, 15), 0, ok, 'Ciak 4/3: la migliore, sguardo in macchina perfetto'],
    [at(9, 26, 40, 5), 46, aud, 'Barca a motore in lontananza: rifare la battuta in wild track'],
    [at(10, 3, 12, 0), 0, idea, 'Bel controluce sul vetro: usarlo per i titoli'],
    [at(10, 21, 55, 20), 12, rev, 'Fuoco morbido sul primo piano del guardiano'],
    [at(10, 40, 8, 3), 0, ok, 'Sc. 5 — piano sequenza riuscito al primo colpo'],
  ].map(([t, d, p, note]) => ({id:uid(), t, d, p, note}));
  s.marks.forEach((m, i) => { m.clip = `A001C${pad(i + 3, 3)}`; });
  s.clip = 'A001C010'; s.last = ok;
  return s;
}

// ---------- schermate ----------
function go(screen) {
  if (screen === 'sess' && !P()) screen = 'home';
  document.body.dataset.screen = screen; sessionStorage.setItem('mk.screen', screen);
  render(); wake(screen === 'sess');
}
function render() {
  const s = P(), sc = document.body.dataset.screen;
  $('#ttl').textContent = sc === 'sess' && s ? s.title : 'Marker';
  undoBtn(); if (sc === 'home') return renderHome();
  renderFn(); renderPads(); renderList(); tick();
}
function renderHome() {
  const list = Object.values(S.sessions).sort((a, b) => b.upd - a.upd);
  document.body.classList.toggle('none', !list.length);
  const day = d => { const x = new Date(d + 'T12:00'); return isNaN(x) ? '' : x.toLocaleDateString(LOCALE[LANG], {weekday:'short', day:'numeric', month:'short', year:'numeric'}); };
  $('#slist').innerHTML = list.length ? list.map(s => `<article class="proj"><button class="open" data-a="open" data-id="${s.id}"><span class="ver">${parts(`${s.marks.length} marker`, `${s.fps} fps`)}</span>
      <h3 class="notr">${esc(s.title)}</h3><span class="meta">${parts(esc(day(s.day)), s.reel && `<span class="notr">${esc(s.reel)}</span>`)}</span></button>
      <div class="pops"><button data-a="sdel" data-id="${s.id}">Elimina</button></div></article>`).join('')
    : `<div class="empty"><p>Nessuna sessione. Creane una all'inizio della giornata di riprese, oppure guarda come funziona con un esempio.</p><div class="dbtns start"><button class="pri" data-a="news">+ Nuova sessione</button><button data-a="example">Apri l'esempio</button></div></div>`;
}
// pulsanti a pagine (2, 4 o 6 per pagina): si scorre di lato; tenendo premuto un pulsante si apre un intervallo di quel tipo
const perPage = s => [2, 4, 6].includes(+s.per) ? +s.per : 4;
function renderPads() {
  const s = P(), per = perPage(s), pages = [];
  s.presets.forEach((p, i) => { (pages[Math.floor(i / per)] ||= []).push(`<button class="pad" data-a="mark" data-id="${p.id}" style="--c:${COLORS[p.color] || COLORS.Blue}"${i < 9 ? ` aria-keyshortcuts="${i + 1}"` : ''}><b>${esc(p.name)}</b><i class="el notr"></i>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</button>`); });
  s.page = Math.max(0, Math.min(s.page || 0, pages.length - 1));
  $('#pads').innerHTML = `<div class="pager" data-per="${per}">${pages.map((pg, k) => `<div class="page" role="group" aria-label="Pagina ${k + 1}">${pg.join('')}</div>`).join('')}</div>`
    + (pages.length > 1 ? `<div class="dots">${pages.map((_, k) => `<button data-a="pgo" data-k="${k}" aria-label="Pagina ${k + 1}"${k === s.page ? ' aria-current="true"' : ''}></button>`).join('')}</div>` : '');
  const pg = $('#pads .pager'); pg.scrollLeft = s.page * pg.clientWidth;
  pg.addEventListener('scroll', () => { clearTimeout(pg.t); pg.t = setTimeout(() => { const k = Math.round(pg.scrollLeft / pg.clientWidth); if (k !== s.page) { s.page = k; save(); } $$('#pads .dots button').forEach((b, i) => b.toggleAttribute('aria-current', i === k)); }, 80); });
  $('#pads').dataset.lk = '-';
}
const goPage = k => { const pg = $('#pads .pager'); if (pg) pg.scrollTo({left: Math.max(0, k) * pg.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); };
function renderList() {
  const s = P(), list = sorted(s).reverse(), q = pending(s), recs = [...(s.recs || []), ...(s.rec ? [s.rec] : [])];
  $('#pend').hidden = !q; $('#pads').classList.toggle('assign', !!q);
  if (q) $('#pend').innerHTML = `<p>${parts(`Intervallo di ${hms(q.d)}`, 'che tipo era?')}</p><button data-a="later">Più tardi</button>`;
  const recRow = (r, stop) => { const open = r === s.rec; return `<button class="mk recrow${open ? ' live' : ''}${stop ? ' stoprow' : ''}" data-a="redit" data-id="${r.id}" style="--c:${COLORS[recCol(s)]}"><span class="t notr">${tc(stop ? r.t + r.d : r.t, s.fps)}</span>
      <span class="b"><b>${stop ? 'Stop' : 'Rec'}</b>${open ? ' <i>in corso</i>' : ` <i class="notr">${hms(r.d)}</i>`}${r.clip ? ` <i class="notr">${esc(r.clip)}</i>` : ''}</span></button>`; };
  const all = [...list, ...recs.flatMap(r => [{t:r.t, rec:r}, ...(r === s.rec ? [] : [{t:r.t + r.d, rec:r, stop:true}])])].sort((a, b) => b.t - a.t);
  $('#mlist').innerHTML = all.length ? `<p class="lbl">${parts(`${list.length} marker`, 'tocca per modificare')}</p>` + all.map(m => { if (m.rec) return recRow(m.rec, m.stop);
    const p = preset(s, m.p), open = s.open === m.id;
    return `<button class="mk${open ? ' live' : ''}" data-a="edit" data-id="${m.id}" style="--c:${COLORS[p.color] || COLORS.Blue}"><span class="t notr">${tc(m.t, s.fps)}</span>
      <span class="b"><b>${esc(p.name)}</b>${open ? ' <i>in corso</i>' : m.d ? ` <i class="notr">${hms(m.d)}</i>` : ''}${m.p == null && !open ? ' <i class="todo">da assegnare</i>' : ''}${m.clip ? ` <i class="notr">${esc(m.clip)}</i>` : ''}${m.note ? `<span class="n notr">${esc(m.note)}</span>` : ''}</span></button>`;
  }).join('') : `<p class="empty">Ancora nessun marker. Tocca un pulsante colorato quando succede qualcosa da ritrovare in montaggio.</p>`;
}
let clockT = 0;
function tick() {
  cancelAnimationFrame(clockT);
  const s = P(); if (document.body.dataset.screen !== 'sess' || !s) return;
  $('#tc').value = tc(tod(s), s.fps);
  const o = s.open && s.marks.find(m => m.id === s.open);
  const r = $('#range'), want = o ? hms(tod(s) - o.t) : '-';
  if (r.dataset.t !== want) {
    r.dataset.t = want; r.classList.toggle('live', !!o);
    r.innerHTML = (o ? parts('Chiudi intervallo', `<span class="notr">${want}</span>`) : 'Inizia intervallo') + '<kbd class="notr">I</kbd>';
  }
  const lk = o && o.p != null ? o.p : '', pads = $('#pads');
  if (pads.dataset.lk !== lk) { pads.dataset.lk = lk; $$('.pad', pads).forEach(b => { b.classList.toggle('lock', b.dataset.id === lk); b.querySelector('.el').textContent = ''; }); }
  if (lk) { const e = $('#pads .pad.lock .el'); if (e && e.textContent !== want) e.textContent = want; }
  const rb = $('#rec'), rw = s.rec ? hms(tod(s) - s.rec.t) : '-';
  if (rb.dataset.t !== rw) { rb.dataset.t = rw; rb.classList.toggle('live', !!s.rec);
    rb.innerHTML = (s.rec ? parts('Stop registrazione', `<span class="notr">${rw}</span>`) : 'Rec · inizio registrazione') + '<kbd class="notr">R</kbd>'; }
  const info = parts(`${s.fps} fps`, 'ora del giorno') + ' ' + (synced(s) ? `<span class="ok">${parts(`sincronizzato ${s.off >= 0 ? '+' : '−'}${Math.abs(s.off).toFixed(2)} s`)}</span>` : '<button class="warn" data-a="settings">Non sincronizzato · tocca per allineare</button>');
  if ($('#tcinfo').dataset.t !== info) { $('#tcinfo').dataset.t = info; $('#tcinfo').innerHTML = info; }
  clockT = requestAnimationFrame(tick);
}

// ---------- marker ----------
const incClip = v => String(v || '').replace(/(\d+)(?!.*\d)/, m => String(Math.max(1, +m + 1)).padStart(m.length, '0')); // C0012 → C0013, come in Script Supervisor
// nome file standard A003C031: camera (A–Z), reel (001–999, +1 a ogni card formattata), C, clip su quel reel (001–999); ognuno su una rotella, la C è fissa; vuoto = senza nome file
const FN = /^([A-Z])(\d{3})(C)(\d{3})$/i, LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], N999 = Array.from({length: 999}, (_, i) => String(i + 1).padStart(3, '0'));
const fnParts = v => { const m = FN.exec(v || ''); return m ? m.slice(1).map(x => x.toUpperCase()) : ['A', '001', 'C', '001']; };
function renderFn() {
  const s = P(), box = $('#fn'), p = fnParts(s.clip), what = ['Camera', 'Reel', '', 'Clip'];
  box.closest('.fnrow').classList.toggle('off', !s.clip);
  box.innerHTML = [LETTERS, N999, null, N999].map((l, i) => l ? `<div class="cdial" data-i="${i}">${l.map(x => `<div class="di" data-v="${x}">${x}</div>`).join('')}</div>` : '<span class="fnc" aria-hidden="true">C</span>').join('');
  box.querySelectorAll('.cdial').forEach(el => { const i = +el.dataset.i;
    dial(el, p[i], v => { const before = s.clip, q = fnParts(s.clip); q[i] = v; s.clip = q.join(''); save(); box.closest('.fnrow').classList.remove('off');
      toast(`${tr('Nome file')} → ${s.clip}`, () => { s.clip = before; save(); renderFn(); }); }, tr(what[i])); });
}
// rotella che si apre col tocco (come in Script Supervisor): chiusa non ruba lo scorrimento della pagina
let liveDial = null;
const lockDial = () => { const d = liveDial; liveDial = null; d?.lock(); };
document.addEventListener('pointerdown', e => { if (liveDial && !liveDial.el.contains(e.target)) lockDial(); }, true);
function dial(el, sel, onPick, label) {
  const items = [...el.querySelectorAll('.di')], mid = x => x.offsetTop + x.offsetHeight / 2;
  let cur = items.find(x => x.dataset.v === sel) || items[0], t = 0, idle = 0, live = false;
  const mark = () => { items.forEach(x => x.classList.toggle('on', x === cur)); el.setAttribute('aria-valuetext', cur.textContent); };
  const centre = smooth => el.scrollTo({top: mid(cur) - el.clientHeight / 2, behavior: smooth ? 'smooth' : 'auto'});
  const pick = x => { if (x === cur) return; const old = cur.dataset.v; cur = x; mark(); navigator.vibrate?.(4); onPick(x.dataset.v, old); };
  const self = {el, lock() { live = false; clearTimeout(idle); el.classList.replace('live', 'lock'); el.setAttribute('aria-expanded', 'false'); requestAnimationFrame(() => centre()); }};
  const rest = () => { clearTimeout(idle); idle = setTimeout(() => { if (liveDial === self) lockDial(); }, 2500); };
  const open = () => { lockDial(); live = true; liveDial = self; el.classList.replace('lock', 'live'); el.setAttribute('aria-expanded', 'true'); requestAnimationFrame(() => centre()); rest(); };
  el.classList.add('lock'); el.tabIndex = 0; el.setAttribute('role', 'spinbutton'); el.setAttribute('aria-expanded', 'false'); el.setAttribute('aria-label', label);
  mark(); centre(); requestAnimationFrame(() => centre());
  el.addEventListener('click', e => { if (!live) { open(); return; } const x = e.target.closest('.di'); if (x && x !== cur) { pick(x); centre(true); } rest(); });
  el.addEventListener('keydown', e => { const d = {ArrowUp: -1, ArrowDown: 1}[e.key];
    if (d) { e.preventDefault(); pick(items[Math.max(0, Math.min(items.length - 1, items.indexOf(cur) + d))]); centre(); if (live) rest(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); live ? lockDial() : open(); }
    else if (e.key === 'Escape' && live) { e.preventDefault(); lockDial(); } });
  el.addEventListener('scroll', () => { if (!live) return; rest(); clearTimeout(t); t = setTimeout(() => {
    if (!live || !el.isConnected || !el.clientHeight) return;
    const c = el.scrollTop + el.clientHeight / 2; pick(items.reduce((a, b) => Math.abs(mid(b) - c) < Math.abs(mid(a) - c) ? b : a)); }, 110); }, {passive:true});
}
const decClip = v => String(v || '').replace(/(\d+)(?!.*\d)/, m => String(Math.max(1, +m - 1)).padStart(m.length, '0'));
const nextP = s => s.last && s.presets.some(p => p.id === s.last) ? s.last : s.presets[0].id;
const synced = s => !!(s.syncAt || s.off);
function mark(pid, d = 0) {
  const s = P(), n = $('#note'), m = {id:uid(), t:tod(s), d, p:pid, note:n.value.trim(), clip:s.clip || ''};
  s.marks.push(m); s.last = pid; n.value = ''; save(); renderList();
  navigator.vibrate?.(25);
  const el = $(`#pads [data-id="${pid}"]`); if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  toast(`${tr(preset(s, pid).name)} · ${tc(m.t, s.fps)}`, () => { s.marks = s.marks.filter(x => x !== m); if (s.open === m.id) s.open = null; save(); renderList(); });
  return m;
}
// l'intervallo si apre e si chiude senza tipo: se era buono o no si sa solo alla fine, quindi il tipo si sceglie dopo
const pending = s => s.pend && !s.open && s.marks.find(m => m.id === s.pend && m.p == null);
function range(pid = null) {
  const s = P(), o = s.open && s.marks.find(m => m.id === s.open);
  if (o && pid != null && o.p !== pid) range(); // un intervallo alla volta: tenere premuto un altro pulsante chiude quello aperto
  else if (o) { o.d = Math.max(1 / nom(s.fps), tod(s) - o.t); s.open = null; if (o.p == null) s.pend = o.id; if (s.clip && !s.recs?.length && !s.rec) { s.clip = incClip(s.clip); renderFn(); } save(); renderList(); navigator.vibrate?.([20, 40, 20]); return toast(o.p == null ? tr(`Intervallo chiuso · ${hms(o.d)}`) : `${tr(preset(s, o.p).name)} · ${hms(o.d)}`); }
  const n = $('#note'), m = {id:uid(), t:tod(s), d:0, p:pid, note:n.value.trim(), clip:s.clip || ''};
  s.marks.push(m); s.open = m.id; s.pend = null; if (pid != null) s.last = pid; n.value = ''; save(); renderList(); navigator.vibrate?.(pid != null ? [30, 40, 30] : 25);
  toast(pid != null ? `${tr(preset(s, pid).name)} · ${tr('bloccato, tocca per chiudere')}` : tr('Intervallo iniziato'), () => { s.marks = s.marks.filter(x => x !== m); if (s.open === m.id) s.open = null; save(); renderList(); });
}
// Rec facoltativo: segna inizio e fine di una registrazione della camera; allo stop la clip passa alla successiva
function rec() {
  const s = P(), clip = s.clip;
  if (s.rec) { const r = s.rec; r.d = Math.max(1 / nom(s.fps), tod(s) - r.t); (s.recs = s.recs || []).push(r); s.rec = null;
    if (s.clip) { s.clip = incClip(s.clip); renderFn(); } save(); renderList(); navigator.vibrate?.([20, 40, 20]);
    return toast(`${tr('Stop')} · ${hms(r.d)}`, () => { s.recs = s.recs.filter(x => x !== r); r.d = 0; s.rec = r; if (clip !== s.clip) { s.clip = clip; renderFn(); } save(); renderList(); }); }
  const r = {id:uid(), t:tod(s), d:0, clip:s.clip || ''}; s.rec = r; save(); renderList(); navigator.vibrate?.(25);
  toast(`Rec · ${tc(r.t, s.fps)}`, () => { if (s.rec === r) s.rec = null; save(); renderList(); });
}
function editRec(id) {
  const s = P(), r = s.rec?.id === id ? s.rec : (s.recs || []).find(x => x.id === id); if (!r) return;
  dialog(`${head('Rec')}
    <label>Nome file<input data-rf="clip" class="mono notr" value="${esc(r.clip || '')}" autocapitalize="characters" autocomplete="off" placeholder="A001C007"></label>
    <p class="hint notr">${tc(r.t, s.fps)}${r === s.rec ? '' : ' → ' + tc(r.t + r.d, s.fps)}</p>
    <div class="dbtns"><button class="dl" data-a="rdel" data-id="${r.id}">Elimina</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`);
  $('#dlg').dataset.id = id;
}
function tapPad(pid) { // con un intervallo da assegnare, il pulsante gli dà il tipo invece di creare un marker
  const s = P(), q = pending(s), o = s.open && s.marks.find(m => m.id === s.open);
  if (o && o.p === pid) return range(); // il pulsante bloccato si sblocca con un tocco
  if (!q) return mark(pid);
  q.p = pid; s.last = pid; s.pend = null; save(); renderList(); navigator.vibrate?.(25);
  toast(`${tr(preset(s, pid).name)} · ${hms(q.d)}`, () => { q.p = null; s.pend = q.id; save(); renderList(); });
}

// ---------- dialoghi ----------
function dialog(html, cls = '') { camStop(); const g = $('#dlg'); g.className = cls; g.innerHTML = `<div class="db">${html}</div>`; if (!g.open) { g.showModal(); (g.querySelector('[autofocus]') || g).focus(); } } // sul telefono la tastiera si apre solo dove serve
const head = t => `<div class="dh"><h2>${t}</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>`;
$('#dlg').addEventListener('click', e => { if (e.target.id === 'tcCan') e.target.classList.toggle('zoom'); });
$('#dlg').addEventListener('close', () => { camStop(); if (LTC.on) { LTC.stop(); LTC.msg = ''; } if (document.body.dataset.screen === 'sess') render(); else renderHome(); });

function editMark(id) {
  const s = P(), m = s.marks.find(x => x.id === id); if (!m) return;
  dialog(`${head('Marker')}
    <div class="pchips">${s.presets.map(p => `<button data-a="mpre" data-id="${p.id}" style="--c:${COLORS[p.color]}"${p.id === m.p ? ' aria-pressed="true"' : ''}><span>${esc(p.name)}</span></button>`).join('')}</div>
    <label>Nota<textarea data-mf="note" rows="3">${esc(m.note)}</textarea></label>
    <label>Nome file<input data-mf="clip" class="mono notr" value="${esc(m.clip || '')}" autocapitalize="characters" autocomplete="off" placeholder="A001C007"></label>
    <div class="g2"><label>Timecode<input data-mf="t" class="mono tcm" inputmode="numeric" autocomplete="off" value="${tc(m.t, s.fps)}"></label>
      <label>Fine dell’intervallo (vuota = marker singolo)<input data-mf="out" class="mono" inputmode="numeric" value="${m.d && s.open !== m.id ? tc(m.t + m.d, s.fps) : ''}"${s.open === m.id ? ' disabled' : ''}></label></div>
    <div class="dbtns"><button class="dl" data-a="mdel" data-id="${m.id}">Elimina</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`);
  $('#dlg').dataset.id = id;
}
$('#dlg').addEventListener('change', e => {
  const el = e.target, s = P(); if (!s) return;
  const m = s.marks.find(x => x.id === $('#dlg').dataset.id);
  if (el.dataset.rf) { const r = s.rec?.id === $('#dlg').dataset.id ? s.rec : (s.recs || []).find(x => x.id === $('#dlg').dataset.id); if (r) { r.clip = el.value.trim(); save(); } return; }
  if (el.dataset.mf && m) {
    const f = el.dataset.mf;
    if (f === 'note') m.note = el.value.trim();
    if (f === 'clip') m.clip = el.value.trim();
    if (f === 't') { const v = tc2s(el.value, s.fps); if (v == null) { el.value = tc(m.t, s.fps); return toast(tr('Timecode non valido')); } m.t = v; }
    if (f === 'out') { if (!el.value.trim()) m.d = 0; else { const v = tc2s(el.value, s.fps); if (v == null || wrap(v - m.t) > DAY / 2) { el.value = m.d ? tc(m.t + m.d, s.fps) : ''; return toast(tr('La fine deve venire dopo l’inizio')); } m.d = wrap(v - m.t); } }
    return save();
  }
  // niente nuovo disegno del dialogo: il fuoco resta dov'è
  if (el.dataset.sf === 'fps' && s.marks.length && !confirm(tr('Cambiare gli fps? I marker restano alla stessa ora, ma il loro fotogramma si ricalcola.'))) { el.value = s.fps; return; }
  if (el.dataset.sf === 'per') { s.per = +el.value; s.page = 0; save(); return renderPads(); }
  if (el.dataset.sf) { s[el.dataset.sf] = el.dataset.sf === 'title' ? el.value.trim() || 'Senza titolo' : el.value; return save(); }
  if (el.dataset.pf) { s.presets.find(x => x.id === el.closest('[data-pid]').dataset.pid).name = el.value.trim() || 'Marker'; return save(); }
});

function settings() {
  const s = P();
  dialog(`${head('Sessione')}
    <p class="lbl">Sincronizza con la camera</p>
    <p class="state${synced(s) ? ' ok' : ''}">${synced(s) ? parts(`Sincronizzato: scarto ${s.off >= 0 ? '+' : '−'}${Math.abs(s.off).toFixed(2)} s`) : 'Non sincronizzato: il timecode segue l’orologio del telefono.'}</p>
    <div class="sync"><button class="pri" data-a="photo">Foto del display</button><button data-a="ltc"${LTC.on ? ' class="live"' : ''}>${LTC.on ? 'Ferma l’ascolto' : 'Leggi l’LTC dal microfono'}</button>${synced(s) ? '<button data-a="unsync">Azzera</button>' : ''}<span id="ltcst" class="hint">${esc(LTC.msg)}</span></div>
    <p class="hint">Foto: inquadra il display del timecode e scatta, è il modo più preciso. LTC: collega l’uscita timecode di camera, registratore o generatore all’ingresso microfono (con un adattatore), oppure avvicina il telefono al suo altoparlante.</p>
    <p class="lbl">Oppure a mano</p>
    <div class="sync" id="manual"><input id="camtc" class="mono tcm" inputmode="numeric" value="00:00:00:00" aria-label="TC che vedi ora sulla camera" autocomplete="off"><button data-a="sync">Prepara</button></div>
    <p class="hint">Scrivi il TC che vedi e tocca «Prepara»: Marker ti mostra un TC di qualche secondo dopo. Tocca «Adesso» quando la camera ci arriva.</p>
    <p class="lbl">Sessione</p>
    <label>Titolo<input data-sf="title" value="${esc(s.title)}"></label>
    <div class="g3"><label>Giornata<input type="date" data-sf="day" value="${esc(s.day)}"></label>
      <label>Fotogrammi al secondo<select data-sf="fps">${FPS.map(f => `<option${f === s.fps ? ' selected' : ''}>${f}</option>`).join('')}</select></label>
      <label>Camera o rullo<input data-sf="reel" value="${esc(s.reel)}" placeholder="A001"></label></div>
    <p class="hint">Gli fps devono essere quelli del girato. Camera o rullo è facoltativo: se lo scrivi, lo script mette i marker solo sulle clip che lo hanno nel nome o nel reel.</p>
    <p class="lbl">Pulsanti</p>
    <button data-a="pads">Modifica pulsanti</button>
    <div class="dbtns"><span class="sp"></span><button class="pri" data-a="close">Chiudi</button></div>`, 'big');
}
function padsDlg() {
  const s = P();
  dialog(`${head('Pulsanti')}
    <p class="hint">Nome e colore di ogni pulsante. I colori sono quelli dei marker di DaVinci Resolve. Le sessioni nuove partono da questi pulsanti.</p>
    <label>Pulsanti per pagina<select data-sf="per">${[2, 4, 6].map(n => `<option${n === perPage(s) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    <p class="hint">Oltre questo numero i pulsanti vanno su altre pagine: scorri di lato per passare dall’una all’altra. Tieni premuto un pulsante per bloccarlo: diventa un intervallo di quel tipo, finché non lo tocchi di nuovo.</p>
    <div class="plist">${s.presets.map(p => `<div class="prow" data-pid="${p.id}">
      <button class="sw" data-a="pcol" style="--c:${COLORS[p.color]}" aria-label="Colore" aria-expanded="false"></button>
      <label class="sr" for="pn${p.id}">Nome</label><input id="pn${p.id}" data-pf="name" value="${esc(p.name)}" maxlength="24" autocomplete="off">
      <button class="x" data-a="pdel" data-id="${p.id}" aria-label="Elimina pulsante"${s.presets.length < 2 ? ' disabled' : ''}>✕</button>
      <div class="pal" hidden>${Object.keys(COLORS).map(k => `<button data-a="pset" data-c="${k}" style="--c:${COLORS[k]}"${k === p.color ? ' aria-pressed="true"' : ''}>${CNAME[k]}</button>`).join('')}</div></div>`).join('')}
      <div class="prow" data-pid="rec"><button class="sw" data-a="pcol" style="--c:${COLORS[recCol(s)]}" aria-label="Colore" aria-expanded="false"></button><span class="recn">Rec · Stop</span>
      <div class="pal" hidden>${Object.keys(COLORS).map(k => `<button data-a="pset" data-c="${k}" style="--c:${COLORS[k]}"${k === recCol(s) ? ' aria-pressed="true"' : ''}>${CNAME[k]}</button>`).join('')}</div></div></div>
    <div class="dbtns"><button data-a="padd"${s.presets.length >= 24 ? ' disabled' : ''}>+ Pulsante</button><span class="sp"></span><button class="pri" data-a="close">Chiudi</button></div>`, 'big');
}

// ---------- export ----------
const fname = (s, ext) => `Marker_${s.title.replace(/[^\w]+/g, '_').replace(/^_|_$/g, '')}_${s.day}.${ext}`;
// i Rec chiusi vanno nelle esportazioni come marker «Rec» nel colore dei Rec, lunghi quanto la registrazione, più un marker «Stop» sull'ultimo fotogramma
const rows = s => [...sorted(s).filter(m => m.id !== s.open).map(m => { const p = preset(s, m.p); return {id:m.id, t:m.t, d:m.d || 0, clip:m.clip || '', name:p.name, color:p.color, note:m.note || ''}; }),
  ...(s.recs || []).flatMap(r => [{id:r.id, t:r.t, d:r.d || 0, clip:r.clip || '', name:'Rec', color:recCol(s), note:''},
    {id:r.id + 's', t:r.t + Math.max(0, (r.d || 0) - 1 / nom(s.fps)), d:0, clip:r.clip || '', name:'Stop', color:recCol(s), note:''}])].sort((a, b) => a.t - b.t);
const csvCell = v => /[",;\n]/.test(v = String(v)) ? `"${v.replace(/"/g, '""')}"` : v;
// la tabella dei marker: la stessa per CSV, Excel, Word e Markdown (numeri come numeri)
const markerTable = s => [['#', 'TC In', 'TC Out', 'Durata (fotogrammi)', 'Marker', 'Colore', 'Nota', 'Nome file', 'Sessione', 'Giornata', 'Camera'],
  ...rows(s).map((m, i) => [i + 1, tc(m.t, s.fps), tc(m.t + (m.d || 1 / nom(s.fps)), s.fps), Math.max(1, frames(m.d, s.fps)), m.name, m.color, m.note, m.clip, s.title, s.day, s.reel])];
function toCSV(s) {
  return '\ufeff' + markerTable(s).map(r => r.map(csvCell).join(',')).join('\r\n');
}
// per Excel, Word e Markdown (modulo condiviso ../assets/export.js) l'intestazione va nella lingua dell'app
const markerTables = s => [{name: 'Marker', rows: markerTable(s).map((r, i) => i ? r : r.map(tr))}];
const docTitle = s => `${s.title} · ${s.day}`;
// EDL «a marker» come la esporta DaVinci: si importa da Timeline › Import › Timeline Markers from EDL
function toEDL(s) {
  const out = [`TITLE: ${s.title.replace(/[^\x20-\x7e]/g, '_').slice(0, 70)}`, 'FCM: NON-DROP FRAME', ''];
  rows(s).forEach((m, i) => {
    const a = tc(m.t, s.fps), b = tc(m.t + 1 / nom(s.fps), s.fps), n = String(i + 1).padStart(3, '0');
    out.push(`${n}  001      V     C        ${a} ${b} ${a} ${b}  `, ` |C:ResolveColor${m.color} |M:${[m.name, m.note].filter(Boolean).join(' - ').replace(/[|\r\n]/g, ' ')} |D:${Math.max(1, frames(m.d, s.fps))}`, '');
  });
  return out.join('\r\n');
}
// FCPXML: un progetto con un vuoto lungo quanto la giornata e i marker al loro timecode
const FD = {'23.976':[1001, 24000], '29.97':[1001, 30000], '59.94':[1001, 60000]};
const xml = v => esc(v).replace(/\n/g, '&#10;');
function toFCPXML(s) {
  const [num, den] = FD[s.fps] || [1, nom(s.fps)], r = (f => `${f * num}/${den}s`), list = rows(s);
  const f0 = list.length ? Math.max(0, frames(list[0].t, s.fps) - nom(s.fps) * 10) : 0;
  const f1 = list.length ? Math.max(...list.map(m => frames(m.t + m.d, s.fps))) + nom(s.fps) * 10 : f0 + nom(s.fps);
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.10">
  <resources><format id="r1" frameDuration="${num}/${den}s" width="1920" height="1080"/></resources>
  <library><event name="Marker ${xml(s.day)}"><project name="${xml(s.title)}">
    <sequence format="r1" tcStart="${r(f0)}" tcFormat="NDF" duration="${r(f1 - f0)}"><spine>
      <gap name="Marker" offset="${r(f0)}" start="${r(f0)}" duration="${r(f1 - f0)}">
${list.map(m => `        <marker start="${r(frames(m.t, s.fps))}" duration="${r(Math.max(1, frames(m.d, s.fps)))}" value="${xml(m.name)}"${m.note ? ` note="${xml(m.note)}"` : ''}/>`).join('\n')}
      </gap>
    </spine></sequence>
  </project></event></library>
</fcpxml>
`;
}
// Script Python per DaVinci Resolve: per ogni clip del Media Pool con timecode, mette sulla clip (non sulla timeline) i marker
// che cadono dentro la sua durata. Va dalla Console, da Workspace › Scripts o dal run_script dell'MCP; non duplica i marker.
function toPY(s) {
  const data = JSON.stringify({title:s.title, day:s.day, fps:+s.fps, reel:s.reel, markers:rows(s)}, null, 1);
  return `# Marker -> DaVinci Resolve: marker sulle clip del Media Pool, al timecode ora del giorno.
# Sessione: ${s.title.replace(/\n/g, ' ')} (${s.day}, ${s.fps} fps)
# Uso: Workspace > Console > Py3 e incolla tutto, oppure salva il file in Workspace > Scripts,
# oppure fallo eseguire a Claude con l'MCP di DaVinci Resolve (run_script).
import json

DATA = json.loads(r'''${data.replace(/'/g, '\\u0027')}''')

try:
    resolve
except NameError:
    import DaVinciResolveScript as bmd
    resolve = bmd.scriptapp("Resolve")

project = resolve.GetProjectManager().GetCurrentProject()
pool = project.GetMediaPool()
REEL = (DATA.get("reel") or "").strip().lower()


def tc_frames(tc, fps):
    h, m, s, f = [int(x) for x in tc.replace(";", ":").split(":")]
    return ((h * 60 + m) * 60 + s) * round(fps) + f


def tod(t):
    n = round(DATA["fps"])
    f = round(t * n)
    s = f // n
    return "%02d:%02d:%02d:%02d" % (s // 3600 % 24, s // 60 % 60, s % 60, f % n)


def clips(folder):
    for c in folder.GetClipList() or []:
        yield c
    for sub in folder.GetSubFolderList() or []:
        yield from clips(sub)


found = {m["id"]: [] for m in DATA["markers"]}
added = 0
for clip in clips(pool.GetRootFolder()):
    p = clip.GetClipProperty() or {}
    kind = str(p.get("Type", ""))
    if not p.get("Start TC") or not ("Video" in kind or "Audio" in kind):
        continue
    name = str(p.get("Clip Name") or p.get("File Name") or "")
    if REEL and REEL not in (name + " " + str(p.get("Reel Name", ""))).lower():
        continue
    fps = float(p.get("FPS") or DATA["fps"])
    n = round(fps)
    start = tc_frames(p["Start TC"], fps)
    length = int(p.get("Frames") or 0)
    if length <= 0:
        continue
    have = {str(v.get("customData", "")) for v in (clip.GetMarkers() or {}).values()}
    for m in DATA["markers"]:
        f = round(m["t"] * n) - start
        if f < 0:
            f += 86400 * n  # clip a cavallo della mezzanotte
        if not 0 <= f < length:
            continue
        if m.get("clip") and m["clip"].lower() not in name.lower():
            continue  # col nome file segnato, solo la clip con quel nome
        found[m["id"]].append(name)
        key = "marker:" + m["id"]
        if key in have:
            continue
        dur = max(1, min(round(m["d"] * n), length - f))
        if clip.AddMarker(f, m["color"], m["name"], m["note"], dur, key):
            added += 1

missing = [m for m in DATA["markers"] if not found[m["id"]]]
result = {
    "marker_nella_sessione": len(DATA["markers"]),
    "marker_aggiunti": added,
    "marker_su_clip": {tod(m["t"]) + " " + m["name"]: found[m["id"]] for m in DATA["markers"] if found[m["id"]]},
    "senza_clip": [tod(m["t"]) + " " + m["name"] + " - " + m["note"] for m in missing],
}
print("Marker: aggiunti %d marker; %d marker senza nessuna clip con quel timecode." % (added, len(missing)))
`;
}
function toPrompt(s) {
  const list = rows(s);
  return `# Marker da mettere in DaVinci Resolve

Ciao Claude, usa l'MCP di DaVinci Resolve per mettere questi marker sulle clip del progetto aperto.

**Sessione:** ${s.title} · ${s.day} · ${s.fps} fps · timecode ora del giorno${s.reel ? ` · camera/rullo «${s.reel}»` : ''}
**Marker:** ${list.length}

| # | TC | Durata | Nome file | Marker | Colore | Nota |
|---|---|---|---|---|---|---|
${list.map((m, i) => `| ${i + 1} | ${tc(m.t, s.fps)} | ${m.d ? hms(m.d) : '—'} | ${m.clip || '—'} | ${m.name} | ${m.color} | ${(m.note || '').replace(/\|/g, '/')} |`).join('\n')}

## Cosa fare
1. Controlla con \`get_resolve_status\` che Resolve sia aperto con un progetto. Se Resolve è chiuso o non c'è un progetto aperto, fermati e chiedimi quale aprire.
2. Esegui lo script qui sotto con \`run_script\` (\`resolve\` è già disponibile). Per ogni clip del Media Pool che ha un timecode, mette sulla clip (non sulla timeline) i marker che cadono dentro la sua durata, con colore, nome, nota e durata. Un marker con il nome file va solo sulla clip che ha quel nome. Non duplica i marker se lo esegui due volte.
3. Riportami quanti marker sono stati aggiunti e su quali clip, e quali marker non hanno trovato nessuna clip.
4. Se un marker con il nome file non trova la sua clip, dimmi se quella clip esiste nel Media Pool e a che timecode inizia.
5. Se molti marker non trovano clip, guarda i \`Start TC\` delle clip della giornata: se c'è uno sfasamento costante (per esempio il telefono avanti di qualche secondo rispetto alla camera) proponimi l'offset, ma non applicarlo senza chiedermelo.

Non cambiare nient'altro nel progetto: niente timeline nuove, niente spostamenti di clip.

\`\`\`python
${toPY(s)}\`\`\`
`;
}
const EXPORTS = [
  ['prompt', 'Prompt per Claude', 'Da incollare in Claude con l’MCP di DaVinci Resolve collegato: mette i marker sulle clip e ti dice quali non hanno trovato una clip.', 'md', toPrompt, 'text/markdown'],
  ['py', 'Script Python per DaVinci', 'Workspace › Console › Py3 e incolla, oppure salvalo in Workspace › Scripts. Marker sulle clip del Media Pool, al loro timecode.', 'py', toPY, 'text/x-python'],
  ['edl', 'EDL dei marker (DaVinci)', 'Su una timeline con lo stesso timecode del girato: Timeline › Import › Timeline Markers from EDL. Marker sulla timeline, non sulle clip.', 'edl', toEDL, 'text/plain'],
  ['fcpxml', 'FCPXML (Final Cut Pro)', 'File › Importa › XML: crea un progetto con i marker al loro timecode, da mettere sopra le clip sincronizzate.', 'fcpxml', toFCPXML, 'application/xml'],
  ['pdf', 'PDF', 'La lista dei marker impaginata, da stampare o salvare in PDF.', 'pdf', null, ''],
  ['csv', 'CSV', 'Per un foglio di calcolo, Premiere (con un convertitore di marker) o il montatore.', 'csv', toCSV, 'text/csv'],
  ['xlsx', 'Excel', 'Le colonne del CSV in un foglio, per Excel o Numbers.', 'xlsx', s => CinemaExport.xlsx(markerTables(s)), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['docx', 'Word', 'La lista dei marker in un documento, per Word o Pages.', 'docx', s => CinemaExport.docx(docTitle(s), markerTables(s)), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['mdx', 'Markdown', 'La lista dei marker in una tabella di testo, leggibile anche da Claude.', 'lista.md', s => CinemaExport.md(docTitle(s), markerTables(s)), 'text/markdown'],
];
function exportDlg() {
  const s = P(), n = rows(s).length;
  dialog(`${head('Esporta')}
    <p class="hint">${parts(`${n} marker`, `${s.fps} fps`, 'timecode ora del giorno')}${s.open ? ' · <b>L’intervallo in corso non è incluso</b>' : ''}</p>
    ${synced(s) ? '' : '<p class="state">Non sincronizzato: i marker seguono l’orologio del telefono e possono cadere qualche secondo fuori. <button class="warn" data-a="settings">Sincronizza</button></p>'}
    <div class="xl">${EXPORTS.map(([k, t, d, ext], i) => `<div class="xi${i ? '' : ' top'}"><div><b>${t}</b><span class="hint">${d}</span></div>
      <div class="xb">${k === 'prompt' ? '<button class="pri" data-a="xcopy" data-k="prompt">Copia</button>' : ''}<button data-a="xdl" data-k="${k}"${n ? '' : ' disabled'}>.${ext}</button></div></div>`).join('')}</div>
    <div class="dbtns"><button data-a="sjson">Scarica la sessione (JSON)</button><span class="sp"></span><button data-a="close">Chiudi</button></div>`, 'big');
}
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(text instanceof Blob ? new Blob([text], {type}) : new Blob([text], {type: type + ';charset=utf-8'})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }

// ---------- LTC: il timecode audio (biphase mark, 80 bit a fotogramma) dal microfono o dall'ingresso audio ----------
// Ogni bit inizia con un cambio di segno; un «1» ha un cambio in più a metà. Le ultime 16 cifre sono la parola di sync.
const LTC_SYNC = '0011111111111101';
function ltcDecoder(sr, fps, onFrame) {
  let per = sr / (80 * nom(fps)), lvl = 0, peak = 0, last = 0, n = 0, half = false;
  const reg = [];
  const bit = (b, i) => {
    reg.push(b); if (reg.length > 80) reg.shift();
    if (b !== 1 || reg.length < 80 || reg.slice(64).join('') !== LTC_SYNC) return;
    const v = (st, len) => { let x = 0; for (let k = 0; k < len; k++) x |= reg[st + k] << k; return x; };
    const t = {f:v(0, 4) + 10 * v(8, 2), s:v(16, 4) + 10 * v(24, 3), m:v(32, 4) + 10 * v(40, 3), h:v(48, 4) + 10 * v(56, 2)};
    if (t.f < 30 && t.s < 60 && t.m < 60 && t.h < 24) onFrame(t, i, sr / (per * 80));
  };
  return x => {
    for (let i = 0; i < x.length; i++, n++) {
      peak = Math.max(Math.abs(x[i]), peak * 0.9995);
      const st = x[i] > peak * .2 ? 1 : x[i] < -peak * .2 ? -1 : lvl; // isteresi: il rumore vicino allo zero non conta
      if (st === lvl) continue;
      const d = n - last, was = lvl; last = n; lvl = st;
      if (!was || d > per * 1.6 || d < per * .3) { half = false; continue; } // inizio, silenzio o disturbo
      if (d > per * .75) { per += (d - per) * .05; half = false; bit(0, i); }
      else if (half) { per += (2 * d - per) * .05; half = false; bit(1, i); }
      else half = true;
    }
  };
}
const LTC = {on:false, msg:'', stop:null};
const midnight = ms => new Date(ms).setHours(0, 0, 0, 0);
const todAt = ms => (ms - midnight(ms)) / 1000;
const setOff = (s, o) => { s.off = +(o > DAY / 2 ? o - DAY : o < -DAY / 2 ? o + DAY : o).toFixed(3); s.syncAt = Date.now(); save(); };
async function ltcStart() {
  const s = P(), n = nom(s.fps), say = m => { LTC.msg = m; const el = $('#ltcst'); if (el) el.textContent = m; };
  let stream, ctx;
  try {
    stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false, noiseSuppression:false, autoGainControl:false}});
    ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
  } catch (e) { stream?.getTracks().forEach(t => t.stop()); return toast(tr('Microfono non disponibile: controlla i permessi del browser')); }
  // shortcut: ScriptProcessor è deprecato ma va ovunque, Safari compreso; passare a un AudioWorklet se un browser lo toglie
  const src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(4096, 1, 1), sr = ctx.sampleRate;
  const offs = []; let prev = null, tEnd = 0, len = 0, seen = 0;
  const dec = ltcDecoder(sr, s.fps, (t, i, fps) => {
    seen++;
    if (Math.abs(fps - n) > 1) return say(tr(`Il segnale sembra a ${Math.round(fps)} fps, la sessione è a ${s.fps}`));
    const cnt = ((t.h * 60 + t.m) * 60 + t.s) * n + t.f;
    if (prev != null && cnt === prev + 1) { // due fotogrammi di fila: il segnale è buono
      // shortcut: l'istante del campione si stima dall'ora della callback; l'errore resta sotto un fotogramma
      const ms = tEnd - (len - i) / sr * 1000 - (ctx.baseLatency || 0) * 1000;
      offs.push((cnt + 1) / n - (ms - midnight(ms)) / 1000); // il TC letto vale all'inizio del fotogramma appena finito
    }
    prev = cnt;
    say(tr(`Ricevo ${pad(t.h)}:${pad(t.m)}:${pad(t.s)}:${pad(t.f)}`));
    if (offs.length >= 25) {
      const o = offs.sort((a, b) => a - b)[12];
      setOff(s, o);
      stop(); LTC.msg = ''; toast(tr('Allineato all’LTC')); if ($('#dlg').open) settings();
    }
  });
  proc.onaudioprocess = e => { tEnd = Date.now(); const x = e.inputBuffer.getChannelData(0); len = x.length; dec(x); };
  src.connect(proc); proc.connect(ctx.destination);
  const timer = setTimeout(() => { if (!seen) say(tr('Nessun LTC: controlla il cavo e il volume')); }, 6000);
  function stop() { clearTimeout(timer); proc.disconnect(); src.disconnect(); stream.getTracks().forEach(t => t.stop()); ctx.close(); LTC.on = false; LTC.stop = null; }
  LTC.on = true; LTC.stop = stop; LTC.msg = tr('In ascolto…'); settings();
}

// ---------- TC da una foto del display: l'istante dello scatto è noto al millisecondo, l'OCR legge HH:MM:SS:FF sulla foto ----------
// Tesseract.js e il modello inglese sono quelli già nella cartella di Script Supervisor (stessa origine): niente doppione da 11 MB.
// Il service worker li scarica all'installazione (cache «marker-ocr»), così l'OCR va anche senza rete dal primo giorno.
const TESS = new URL('../supervisor/vendor/tess/', location.href).href;
let ocrWorker = null, camStream = null, shotAt = 0;
const loadTess = () => window.Tesseract ? Promise.resolve() : new Promise((res, rej) => { const el = document.createElement('script'); el.src = TESS + 'tesseract.min.js'; el.onload = res; el.onerror = rej; document.head.appendChild(el); });
function tcInText(txt, fps) { // O→0, I/l/|→1; con o senza separatori
  const t = String(txt).replace(/[Oo]/g, '0').replace(/[Il|]/g, '1');
  const m = t.match(/(\d{2})\s*[:;.,]\s*(\d{2})\s*[:;.,]\s*(\d{2})\s*[:;.,]\s*(\d{2})/) || t.replace(/\s/g, '').match(/(\d{2})(\d{2})(\d{2})(\d{2})/);
  return m && tc2s(m.slice(1).join(':'), fps) != null ? m.slice(1).join(':') : null;
}
async function ocrTC(canvas, fps) {
  if ('TextDetector' in window) try { const r = await new TextDetector().detect(canvas); const v = tcInText(r.map(x => x.rawValue).join(' '), fps); if (v) return v; } catch (e) {}
  await loadTess();
  ocrWorker ??= await Tesseract.createWorker('eng', 1, {workerPath:TESS + 'worker.min.js', corePath:TESS, langPath:TESS.slice(0, -1), workerBlobURL:false});
  // copia ingrandita in grigi, poi il negativo: i display LCD/LED hanno spesso cifre chiare su fondo scuro
  const w = Math.min(2000, canvas.width * 2), h = Math.round(canvas.height * w / canvas.width), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.filter = 'grayscale(1) contrast(1.6)'; g.drawImage(canvas, 0, 0, w, h);
  for (const inv of [false, true]) { if (inv) { g.filter = 'invert(1)'; g.drawImage(c, 0, 0); } const v = tcInText((await ocrWorker.recognize(c)).data.text, fps); if (v) return v; }
  return null;
}
function camStop() { camStream?.getTracks().forEach(t => t.stop()); camStream = null; }
async function photoDlg() {
  dialog(`${head('TC da una foto')}
    <div class="tcph"><video id="tcVid" playsinline autoplay muted></video><canvas id="tcCan" hidden></canvas></div>
    <button class="pri big" data-a="tcshot">Scatta</button>
    <div id="tcRead" hidden><p class="hint" id="tcOcr">Leggo il TC nella foto…</p>
      <label class="sr" for="tcv">Timecode nella foto</label><input id="tcv" class="mono big tcm" inputmode="numeric" value="00:00:00:00" autocomplete="off">
      <div class="dbtns"><button data-a="photo">Rifai</button><span class="sp"></span><button class="pri" data-a="tcok">Allinea</button></div></div>
    <p class="hint">Inquadra il display del timecode: camera, registratore, Tentacle o ciak digitale. L’ora dello scatto è precisa; la lettura sta entro qualche fotogramma. Tocca la foto per ingrandirla.</p>
    <div class="dbtns"><button data-a="settings">Indietro</button></div>`, 'big');
  try { camStream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}, width:{ideal:1920}}, audio:false}); const v = $('#tcVid'); if (v) v.srcObject = camStream; else camStop(); }
  catch (e) { toast(tr('Fotocamera non disponibile: controlla i permessi del browser')); }
}
async function tcShot(b) {
  const v = $('#tcVid'), c = $('#tcCan'); if (!v?.videoWidth) return;
  shotAt = Date.now(); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
  camStop(); v.hidden = true; c.hidden = false; b.hidden = true; $('#tcRead').hidden = false;
  let r = null; try { r = await ocrTC(c, P().fps); } catch (e) {}
  const inp = $('#tcv'), msg = $('#tcOcr'); if (!inp) return;
  if (r && /^[0:]*$/.test(inp.value)) { inp.value = r; msg.textContent = tr('Ho letto questo TC: controllalo sulla foto e correggilo se serve.'); navigator.vibrate?.(15); }
  else if (!r) { msg.textContent = tr('Non riesco a leggerlo: scrivi il TC che vedi nella foto.'); inp.focus(); }
}

// ---------- schermo acceso mentre si segna ----------
let lock = null;
async function wake(on) {
  try { if (on && !lock && navigator.wakeLock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!on && lock) { await lock.release(); lock = null; } } catch (e) { lock = null; }
}
document.addEventListener('visibilitychange', () => { if (document.body.dataset.screen === 'sess') { wake(document.visibilityState === 'visible'); tick(); } });

// ---------- azioni ----------
const A = {
  back: () => document.body.dataset.screen === 'home' ? location.href = '../app/' : go('home'),
  news: () => dialog(`${head('Nuova sessione')}<label>Titolo<input id="ns_t" autofocus placeholder="Spot, corto, giornata 3…"></label>
    <div class="g2"><label>Giornata<input type="date" id="ns_d" value="${today()}"></label><label>Fotogrammi al secondo<select id="ns_f">${FPS.map(f => `<option${f === '25' ? ' selected' : ''}>${f}</option>`).join('')}</select></label></div>
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="screate">Crea</button></div>`),
  screate: () => { const tpl = Object.values(S.sessions).sort((a, b) => b.upd - a.upd)[0]; const s = fixS({presets:tpl ? tpl.presets.map(p => ({...p, id:uid()})) : PRESETS(), title:$('#ns_t').value.trim() || 'Senza titolo', day:$('#ns_d').value || today(), fps:$('#ns_f').value}); S.sessions[s.id] = s; S.cur = s.id; save(); $('#dlg').close(); go('sess'); settings(); },
  example: () => { location.href = '../app/?esempio=marker'; }, // il demo completo, uguale in tutte le app
  open: b => { S.cur = b.dataset.id; save(); go('sess'); },
  sdel: b => { const s = S.sessions[b.dataset.id]; if (confirm(tr(`Eliminare «${s.title}» e i suoi ${s.marks.length} marker? Non si può annullare.`))) { delete S.sessions[s.id]; if (S.cur === s.id) S.cur = null; save(); renderHome(); } },
  close: () => { $('#dlg').close(); if (P() && document.body.dataset.screen === 'sess') renderPads(); }, // nomi, colori e numero dei pulsanti cambiati nel dialogo
  undo: undoLast,
  mark: b => { if (held === b) { held = null; return; } tapPad(b.dataset.id); }, // dopo una pressione lunga il click che segue non crea un marker
  pgo: b => goPage(+b.dataset.k),
  later: () => { P().pend = null; save(); renderList(); },
  range: () => range(),
  rec,
  redit: b => editRec(b.dataset.id),
  rdel: b => { const s = P(), id = b.dataset.id, was = s.rec?.id === id ? s.rec : null, r = was || s.recs.find(x => x.id === id);
    if (was) s.rec = null; else s.recs = s.recs.filter(x => x !== r); save(); $('#dlg').close();
    toast(tr('Rec eliminato'), () => { if (was) s.rec = r; else s.recs.push(r); save(); renderList(); }); },
  edit: b => editMark(b.dataset.id),
  mpre: b => { const s = P(), m = s.marks.find(x => x.id === $('#dlg').dataset.id); m.p = b.dataset.id; if (s.pend === m.id) s.pend = null; save(); editMark(m.id); },
  mdel: b => { const s = P(), m = s.marks.find(x => x.id === b.dataset.id), was = s.open === m.id; s.marks = s.marks.filter(x => x !== m); if (was) s.open = null; save(); $('#dlg').close();
    toast(tr('Marker eliminato'), () => { s.marks.push(m); if (was) s.open = m.id; save(); renderList(); }); },
  settings,
  // a mano in due tempi: nessuno riesce a scrivere e toccare nello stesso istante, ma tutti sanno toccare quando un numero compare sul display
  sync: () => { const s = P(), v = tc2s($('#camtc').value, s.fps); if (v == null) return toast(tr('Timecode non valido'));
    const t = wrap(Math.ceil((v + 10) / 5) * 5);
    $('#manual').innerHTML = `<p class="tgt"><span>Quando la camera segna</span><output class="notr">${tc(t, s.fps)}</output></p><button class="pri big" data-a="syncnow" data-t="${t}">Adesso</button><button data-a="settings">Annulla</button>`; },
  syncnow: b => { setOff(P(), +b.dataset.t - rawTod()); settings(); toast(tr('Allineato alla camera')); },
  unsync: () => { const s = P(); s.off = 0; s.syncAt = 0; save(); settings(); },
  photo: photoDlg,
  tcshot: b => tcShot(b),
  tcok: () => { const s = P(), v = tc2s($('#tcv').value, s.fps); if (v == null) return toast(tr('Timecode non valido')); setOff(s, v - todAt(shotAt)); settings(); toast(tr('Allineato alla foto')); },
  ltc: () => { if (LTC.on) { LTC.stop(); LTC.msg = ''; settings(); } else ltcStart(); },
  pads: padsDlg,
  // card nuova formattata: reel +1, clip da 001
  fncard: () => { const s = P(), before = s.clip, p = fnParts(s.clip); p[1] = String(Math.min(999, +p[1] + (s.clip ? 1 : 0))).padStart(3, '0'); p[3] = '001'; s.clip = p.join(''); save(); renderFn();
    toast(`${tr('Nuova card')} · ${s.clip}`, () => { s.clip = before; save(); renderFn(); }); },
  fnclear: () => { const s = P(), before = s.clip; if (!before) return; s.clip = ''; save(); renderFn(); toast(tr('Marker senza nome file'), () => { s.clip = before; save(); renderFn(); }); },
  pcol: b => { const pal = b.parentElement.querySelector('.pal'); pal.hidden = !pal.hidden; b.setAttribute('aria-expanded', !pal.hidden); },
  pset: b => { // in posto, senza ridisegnare: il fuoco resta sul colore scelto
    const s = P(), row = b.closest('[data-pid]'), p = row.dataset.pid === 'rec' ? {} : s.presets.find(x => x.id === row.dataset.pid); p.color = b.dataset.c; if (row.dataset.pid === 'rec') s.recColor = p.color; save();
    row.querySelector('.sw').style.setProperty('--c', COLORS[p.color]); $$('.pal button', row).forEach(x => x.toggleAttribute('aria-pressed', x === b)); },
  padd: () => { const s = P(), used = new Set(s.presets.map(p => p.color)); s.presets.push({id:uid(), name:'Marker', color:Object.keys(COLORS).find(c => !used.has(c)) || 'Blue'}); save(); padsDlg(); $('.plist .prow:last-child input')?.select(); },
  pdel: b => { const s = P(); if (s.presets.length < 2) return; if (s.marks.some(m => m.p === b.dataset.id) && !confirm(tr('Alcuni marker usano questo pulsante: restano, ma diventano «Marker» blu. Eliminarlo?'))) return; s.presets = s.presets.filter(p => p.id !== b.dataset.id); save(); padsDlg(); },
  export: exportDlg,
  xdl: b => { const s = P(), [k, , , ext, fn, type] = EXPORTS.find(x => x[0] === b.dataset.k); if (k === 'pdf') { $('#dlg')?.close?.(); return CinemaExport.pdf(docTitle(s), markerTables(s)); } download(fname(s, ext), fn(s), type); },
  xcopy: async () => { try { await navigator.clipboard.writeText(toPrompt(P())); toast(tr('Prompt copiato: incollalo in Claude')); } catch (e) { download(fname(P(), 'md'), toPrompt(P()), 'text/markdown'); } },
  sjson: () => download(fname(P(), 'json'), JSON.stringify({app:'marker', session:P()}, null, 1), 'application/json'),
  imp: () => $('#impf').click(),
  lang: () => switchLang($('#lang').value)
};
document.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a && a.tagName !== 'SELECT' && !a.disabled && A[a.dataset.a]) A[a.dataset.a](a, e); });
$('#lang').addEventListener('change', A.lang);
// pressione lunga su un pulsante (450 ms, dito fermo): intervallo bloccato di quel tipo; se il dito scorre è un cambio pagina
let holdT = 0, held = null, hx = 0, hy = 0;
document.addEventListener('pointerdown', e => { const b = e.target.closest('.pad'); clearTimeout(holdT); held = null; if (!b || e.button) return;
  hx = e.clientX; hy = e.clientY; holdT = setTimeout(() => { holdT = 0; const s = P(), o = s.open && s.marks.find(m => m.id === s.open); if (o && o.p === b.dataset.id) return; held = b; range(b.dataset.id); }, 450); });
document.addEventListener('pointermove', e => { if (holdT && Math.hypot(e.clientX - hx, e.clientY - hy) > 10) { clearTimeout(holdT); holdT = 0; } });
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { clearTimeout(holdT); holdT = 0; }));
document.addEventListener('contextmenu', e => { if (e.target.closest('.pad')) e.preventDefault(); });
// campi TC: sempre HH:MM:SS:FF, le cifre entrano da destra come in DaVinci (1 → 00:00:00:01, 104207 → 00:10:42:07)
const tcMask = v => (v.replace(/\D/g, '').slice(-8).padStart(8, '0').match(/../g)).join(':');
const isTcm = el => el.classList?.contains('tcm');
document.addEventListener('beforeinput', e => { // le cifre si aggiungono a destra ovunque sia il cursore; cancellare toglie l'ultima
  const el = e.target; if (!isTcm(el)) return; const d = el.value.replace(/\D/g, '');
  const n = e.inputType.startsWith('delete') ? '0' + d.slice(0, -1) : e.data != null ? d + e.data.replace(/\D/g, '') : null;
  if (n == null) return; e.preventDefault(); el.value = tcMask(n); el.setSelectionRange(11, 11);
});
document.addEventListener('input', e => { if (isTcm(e.target)) e.target.value = tcMask(e.target.value); }); // incolla e tastiere che non mandano beforeinput
document.addEventListener('focusin', e => { const el = e.target; if (isTcm(el)) { el.dataset.v0 = el.value; setTimeout(() => el.setSelectionRange(11, 11)); } });
document.addEventListener('focusout', e => { const el = e.target; if (isTcm(el) && el.value !== el.dataset.v0) el.dispatchEvent(new Event('change', {bubbles: true})); });
$('#note').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); mark(nextP(P())); } });
document.addEventListener('keydown', e => { // 1–9: i pulsanti, I: intervallo, R: rec (da computer o con una tastiera bluetooth)
  if (document.body.dataset.screen !== 'sess' || $('#dlg').open || e.target.closest('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return;
  const p = P().presets[+e.key - 1];
  if (p && /^[1-9]$/.test(e.key)) { e.preventDefault(); tapPad(p.id); } else if (e.key.toLowerCase() === 'i') { e.preventDefault(); range(); } else if (e.key.toLowerCase() === 'r') { e.preventDefault(); rec(); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); goPage((P().page || 0) + (e.key === 'ArrowRight' ? 1 : -1)); }
});
$('#impf').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text()); if (!['marker', 'segna'].includes(d.app) || !Array.isArray(d.session?.marks)) throw 0;
    const s = fixS({...d.session, id:uid()}); S.sessions[s.id] = s; save(); renderHome(); toast(tr('Sessione importata'));
  } catch (err) { toast(tr('File non valido: serve un JSON scaricato da Marker.')); }
});
let toastT;
// l'avviso dura poco e non si tocca; l'annulla sta nel tasto ↶ della barra, sempre lì, per le ultime 30 operazioni della sessione aperta
const UNDO = [];
function toast(m, undo) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(m)}</span>`;
  if (undo) { UNDO.push({fn:undo, m, ctx:S.cur}); if (UNDO.length > 30) UNDO.shift(); undoBtn(); }
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1600);
}
function undoBtn() { const b = $('#undo'), top = UNDO.filter(x => x.ctx === S.cur).at(-1); b.disabled = !top; b.title = top ? `${tr('Annulla')}: ${top.m}` : tr('Niente da annullare'); }
function undoLast() { const i = UNDO.findLastIndex(x => x.ctx === S.cur); if (i < 0) return; const [e] = UNDO.splice(i, 1); e.fn(); undoBtn(); toast(`${tr('Annullato')}: ${e.m}`); }

$('#lang').innerHTML = LANGS.map(([k, l]) => `<option value="${k}" lang="${k}">${l}</option>`).join('');
setLang(localStorage.getItem('cinema-lang') || localStorage.getItem('mk.lang') || localStorage.getItem('sp.lang') || localStorage.getItem('cs.lang') || autoLang());
go(sessionStorage.getItem('mk.screen') || 'home');
// progetto scelto nella home di Cinema (?progetto=Titolo): apre quello con lo stesso titolo; se manca, propone di crearlo col titolo già scritto.
// Il progetto d'esempio di Cinema invece si costruisce da solo, prendendo i dati dalle altre app come farebbe chi lo usa
function fromHub(openIt, create, demo) {
  const t = new URLSearchParams(location.search).get('progetto'), n = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t?.trim()) return; history.replaceState(history.state, '', location.pathname);
  const same = x => n(x) === n(t);
  if (!openIt(same)) (demo && same('Esempio · I pomodori della nonna') ? demo : create)(t.trim(), same);
}
fromHub(same => { const s = Object.values(S.sessions).find(x => same(x.title)); if (s) { S.cur = s.id; save(); go('sess'); } return s; }, t => { go('home'); A.news(); $('#ns_t').value = t; }, t => { const s = example(); s.title = t; S.sessions[s.id] = s; S.cur = s.id; save(); go('sess'); });
// un'altra scheda ha scritto questi progetti, o qui è cambiato il titolo: vedi ../assets/progetti.js
Progetti.sync('marker', s => { const cur = S.cur; S = s?.sessions ? s : {sessions:{}}; S.cur = S.sessions[cur] ? cur : null; UNDO.length = 0; if ($('#dlg').open) $('#dlg').close(); go(document.body.dataset.screen); }, () => P() && [P().id, P().title]);
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// self-check: timecode avanti e indietro, export dell'esempio coerenti
console.assert(tc(at3(10, 42, 7) + 12 / 25, '25') === '10:42:07:12' && tc2s('10:42:07:12', '25') === at3(10, 42, 7) + 12 / 25 && tc2s('10420712', '25') === tc2s('10;42;07;12', '25')
  && tc2s('25:00:00:00', '25') === null && tc2s('10:00:00:25', '25') === null && tc(-1, '25') === '23:59:59:00' && tc(3600.5, '23.976') === '01:00:00:12', 'marker tc self-check failed');
function at3(h, m, s) { return h * 3600 + m * 60 + s; }
console.assert((() => { const t = markerTable(example()); return t.length === 8 && t.slice(1).every(r => typeof r[0] === 'number' && typeof r[3] === 'number') && toCSV(example()).split('\r\n').length === t.length; })(), 'marker table self-check failed');
console.assert((() => { const s = example(), e = toEDL(s), x = toFCPXML(s), c = toCSV(s), py = toPY(s);
  return e.includes('001  001      V     C        09:12:04:10 09:12:04:11') && /\|C:ResolveColorCyan \|M:[^|]+ - Barca/.test(e) && e.includes('|D:1150')
    && x.includes('<marker start="828110/25s"') && (x.match(/<marker /g) || []).length === 7 && c.split('\r\n').length === 8 && /09:26:40:05,09:27:26:05,1150,[^,]+,Cyan/.test(c)
    && py.includes('"color": "Green"') && py.includes('"note": "Ciak 4/3'); })(), 'marker export self-check failed');
function ltcSignal(sr, fps, start, count) { // generatore di prova: count fotogrammi da start, a 0,5 di ampiezza
  const n = nom(fps), spb = sr / (80 * n), out = []; let lvl = 1, k0 = Math.round(start * n);
  for (let k = 0; k < count; k++) {
    const fr = k0 + k, f = fr % n, sec = Math.floor(fr / n), b = Array(80).fill(0), put = (st, len, v) => { for (let j = 0; j < len; j++) b[st + j] = (v >> j) & 1; };
    put(0, 4, f % 10); put(8, 2, Math.floor(f / 10)); put(16, 4, sec % 10); put(24, 3, Math.floor(sec % 60 / 10)); put(32, 4, Math.floor(sec / 60) % 10);
    put(40, 3, Math.floor(sec / 600) % 6); put(48, 4, Math.floor(sec / 3600) % 10); put(56, 2, Math.floor(sec / 36000));
    [...LTC_SYNC].forEach((c, j) => { b[64 + j] = +c; });
    for (const bt of b) { lvl = -lvl; for (let j = 0; j < spb; j++) { if (bt && j === Math.floor(spb / 2)) lvl = -lvl; out.push(lvl * .5); } }
  }
  for (let j = 0; j < 30; j++) out.push(-lvl * .5); // un ultimo cambio chiude l'ultimo bit
  return Float32Array.from(out);
}
console.assert(['25', '24', '29.97'].every(fps => { const got = [], x = ltcSignal(48000, fps, at3(10, 42, 7) + 12 / nom(fps), 6); ltcDecoder(48000, fps, t => got.push(`${pad(t.h)}:${pad(t.m)}:${pad(t.s)}:${pad(t.f)}`))(x);
  return got.length === 6 && got[0] === '10:42:07:12' && got[5] === '10:42:07:17'; }), 'marker ltc self-check failed');
console.assert(tcInText('TC 1O:42:O7:12 REC', '25') === '10:42:07:12' && tcInText('10 42 07 12', '25') === '10:42:07:12' && tcInText('25:00:00:00', '25') === null && tcInText('10:42:07:27', '25') === null, 'marker ocr self-check failed');
console.assert(fnParts('b002c014').join('') === 'B002C014' && fnParts('C0001').join('') === 'A001C001' && fnParts('B002D003').join('') === 'A001C001', 'marker file name self-check failed');
console.assert(incClip('A001C009') === 'A001C010' && incClip('C0099') === 'C0100' && decClip('C0001') === 'C0001' && incClip('') === '', 'marker clip self-check failed');
console.assert(tcMask('00:00:00:001') === '00:00:00:01' && tcMask('00:00:00:0') === '00:00:00:00' && tcMask('10420700') === '10:42:07:00', 'marker tc mask self-check failed');
