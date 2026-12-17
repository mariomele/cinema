'use strict';
// Continuity (foto di raccordo): per ogni personaggio in ogni scena un «cambio» con foto e note, così costume, trucco e oggetti
// restano uguali fra una scena e l'altra. Dati nel localStorage, foto in IndexedDB (il localStorage è troppo piccolo).
const KEY = 'continuity.v1', SP_KEY = 'spoglio.v1', CK_KEY = 'ciak.v1';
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
  document.title = tr('Continuity · Foto di raccordo');
  $('#lang').value = LANG;
}
function switchLang(l) {
  localStorage.setItem('ct.lang', l); localStorage.setItem('cinema-lang', l); // una lingua per la home e tutte le app
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (trOrig.has(n) && trDone.get(n) === n.nodeValue) { n.nodeValue = trOrig.get(n); trOrig.delete(n); trDone.delete(n); }
  for (const el of document.body.querySelectorAll('[placeholder],[aria-label],[title]')) { const o = trOrig.get(el); if (o) { for (const a in o) el.setAttribute(a, o[a]); trOrig.delete(el); } }
  setLang(l); render();
}
const autoLang = () => (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase()).find(x => LOCALE[x]) || 'en';
const dateFmt = (iso, opt = {weekday:'short', day:'numeric', month:'short'}) => { const d = new Date(iso + 'T12:00'); return iso && !isNaN(d) ? d.toLocaleDateString(LOCALE[LANG], opt) : ''; };

// ---------- reparti delle foto e intestazioni di scena ----------
const TAGS = [['costume','Costume','#ee7fb0'], ['trucco','Trucco','#f2cc3a'], ['capelli','Capelli','#d9a273'], ['oggetti','Oggetti di scena','#6b9fe6'], ['posizione','Posizione','#6fbf73']];
const TAG = Object.fromEntries(TAGS.map(([k, n, c]) => [k, {n, c}]));
const IE = ['INT', 'EST', 'INT/EST'];
const DN = ['GIORNO', 'NOTTE', 'ALBA', 'TRAMONTO', 'MATTINA', 'SERA'];

// ---------- foto: IndexedDB, chiave = id della foto, valore = data URL JPEG ----------
const idb = (() => {
  let dbp;
  const db = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open('continuity-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('p', mode); const q = fn(t.objectStore('p')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
  return {get: k => tx('readonly', s => s.get(k)), set: (k, v) => tx('readwrite', s => s.put(v, k)), del: k => tx('readwrite', s => s.delete(k))};
})();
const phCache = new Map();
const phGet = async id => { if (!phCache.has(id)) phCache.set(id, await idb.get(id).catch(() => '') || ''); return phCache.get(id); };
async function phPut(url) { const id = uid(); await idb.set(id, url); phCache.set(id, url); return id; }
// le <img data-ph> nascono senza src: le riempie dopo, leggendo dalla memoria del browser
const hydrate = (root = document) => Promise.all($$('img[data-ph]:not([src])', root).map(async im => { const u = await phGet(im.dataset.ph); if (u) { im.src = u; await im.decode().catch(() => {}); } else im.classList.add('miss'); }));
function resize(file, max = 1280, q = .8) {
  return new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', q)); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); };
    img.src = u;
  });
}
const sheetPh = c => c.sheet ? [...(c.sheet.ph || []), ...Object.values(c.sheet.ch || {}).flatMap(x => x.ph || [])] : [];
const phIds = p => [...Object.values(p.looks).flatMap(l => l.ph.map(x => x.id)), ...p.chars.flatMap(c => sheetPh(c).map(x => x.id))];
// un progetto duplicato condivide le foto: si cancellano solo quelle che nessun progetto usa più
async function dropPh(ids) { const keep = new Set(Object.values(S.projects).flatMap(phIds)); for (const id of ids) if (!keep.has(id)) { phCache.delete(id); await idb.del(id).catch(() => {}); } }

// ---------- stato ----------
// scheda attore (costumi e trucco) in chars[].sheet = {sz:{h, chest, waist, hips, leg, shoe, head, shirt}, allergy, mu, ph:[{id, tag}], ch:{'1':{desc, mu, ph:[{id, tag}]}}}:
// le scene di un cambio sono quelle con looks[scena:personaggio].n uguale al numero del cambio, così Personaggi e Attore leggono lo stesso dato
// progetto = {id, title, upd, chars:[{id, name, actor, sheet}], scenes:[{id, num, set, ie, dn, day, date, cast:[id personaggio], src?}], looks:{'scena:personaggio': {n, notes, ph:[{id, tag}]}}}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S || !S.projects) S = {cur:null, projects:{}};
const P = () => S.projects[S.cur];
function fixP(p) {
  p.chars ||= []; p.scenes ||= []; p.looks ||= {}; p.title ||= 'Continuity';
  p.scenes.forEach(s => { s.cast = (s.cast || []).filter(id => p.chars.some(c => c.id === id)); });
  Object.values(p.looks).forEach(l => { l.ph = (l.ph || []).filter(x => x && x.id); l.ph.forEach(x => { if (!TAG[x.tag]) x.tag = 'costume'; }); l.n = +l.n || 1; l.notes ||= ''; });
  p.chars.forEach(sheetOf);
  return p;
}
const SZ = [['h','Altezza'], ['chest','Torace / seno'], ['waist','Vita'], ['hips','Fianchi'], ['leg','Cavallo interno'], ['shoe','Scarpe'], ['head','Circonferenza testa'], ['shirt','Camicia / giacca']];
const fixPh = a => { a = (a || []).filter(x => x && x.id); a.forEach(x => { if (!TAG[x.tag]) x.tag = 'costume'; }); return a; };
function sheetOf(c) {
  const s = c.sheet ||= {}; s.sz ||= {}; s.allergy ||= ''; s.mu ||= ''; s.ph = fixPh(s.ph); s.ch ||= {};
  for (const [n, x] of Object.entries(s.ch)) { if (!(+n >= 1) || !x) { delete s.ch[n]; continue; } x.desc ||= ''; x.mu ||= ''; x.ph = fixPh(x.ph); }
  return s;
}
Object.values(S.projects).forEach(fixP);
if (S.cur && !S.projects[S.cur]) S.cur = null;
function save() {
  if (P()) P().upd = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert(tr('Memoria del browser piena: scarica un backup e togli i progetti vecchi.')); }
}
// annulla: istantanee del progetto aperto
const hist = []; let lastSnap = 0;
function snap() { const t = Date.now(); if (t - lastSnap > 800) { hist.push(JSON.stringify(P())); if (hist.length > 60) hist.shift(); } lastSnap = t; $('#undo').disabled = false; }
function undo() {
  if (!hist.length) return;
  const p = JSON.parse(hist.pop()), now = P();
  // le foto stanno in IndexedDB e restano fuori dall'annulla: ogni scheda tiene le foto che ha adesso
  Object.entries(p.looks).forEach(([k, l]) => { l.ph = now?.looks[k]?.ph || []; });
  Object.entries(now?.looks || {}).forEach(([k, l]) => { if (!p.looks[k] && l.ph.length) p.looks[k] = l; });
  S.projects[p.id] = p; S.cur = p.id; lastSnap = 0; save();
  if ($('#dlg').open) $('#dlg').close();
  render(); $('#undo').disabled = !hist.length; toast(tr('Modifica annullata'));
}
// le foto della scheda attore stanno fuori dall'annulla: aggiungerle o toglierle svuota la cronologia, così l'annulla non punta mai a una foto cancellata
const noUndo = () => { hist.length = 0; $('#undo').disabled = true; };
const ordered = p => [...p.scenes].sort((a, b) => natCmp(a.num, b.num));
const scenesOf = (p, cid) => ordered(p).filter(s => s.cast.includes(cid));
const lk = (sid, cid) => sid + ':' + cid;
const lookOf = (p, sid, cid) => p.looks[lk(sid, cid)];
const chOf = (p, cid) => p.chars.find(c => c.id === cid);
const scOf = (p, sid) => p.scenes.find(s => s.id === sid);
// scena precedente (in ordine di copione) in cui il personaggio ha già un cambio; con same solo se è lo stesso cambio
function prevLook(p, sid, cid, same) {
  const list = scenesOf(p, cid), i = list.findIndex(s => s.id === sid), n = lookOf(p, sid, cid)?.n;
  for (let j = i - 1; j >= 0; j--) { const l = lookOf(p, list[j].id, cid); if (l && (!same || l.n === n)) return list[j]; }
  return null;
}
// una scheda nuova parte dal cambio della scena prima: di solito il personaggio non si è cambiato
function ensureLook(p, sid, cid) {
  const k = lk(sid, cid);
  if (!p.looks[k]) { const pv = prevLook(p, sid, cid); p.looks[k] = {n: pv ? lookOf(p, pv.id, cid).n : 1, notes:'', ph:[]}; }
  return p.looks[k];
}
// cambio n della scena per il personaggio, 0 = nessuno; una scena con foto o note non si svuota (false), così non si perde niente
function setChg(p, sid, cid, n) {
  const k = lk(sid, cid), l = p.looks[k];
  if (n) { (p.looks[k] ||= {n, notes:'', ph:[]}).n = n; return true; }
  if (l && (l.notes || l.ph.length)) return false;
  delete p.looks[k]; return true;
}
// i cambi del personaggio: quelli descritti nella scheda attore più quelli già usati nelle scene
const chNums = (p, cid) => [...new Set([...Object.keys(sheetOf(chOf(p, cid)).ch).map(Number), ...scenesOf(p, cid).map(s => lookOf(p, s.id, cid)?.n).filter(Boolean)])].sort((a, b) => a - b);

// Breakdown → scene e personaggi. Le scene già importate si riconoscono dall'id di Breakdown: si aggiornano, foto e note restano.
function fromBreakdown(p, sp) {
  const day = {}; (sp.days || []).forEach((d, i) => (d.ids || []).forEach(id => { day[id] = {n:i + 1, date:d.date || ''}; }));
  const used = new Set((sp.scenes || []).flatMap(x => x.el?.cast || []));
  let ns = 0, nc = 0;
  const addCh = (name, actor) => { let c = p.chars.find(x => norm(x.name) === norm(name)); if (!c) { c = {id:uid(), name, actor:actor || ''}; p.chars.push(c); nc++; } else if (!c.actor && actor) c.actor = actor; return c; };
  Object.entries(sp.cast || {}).filter(([n]) => used.has(n)).sort((a, b) => (a[1].id || 999) - (b[1].id || 999)).forEach(([n, x]) => addCh(n, x.actor)); // il protagonista (1) per primo
  for (const x of sp.scenes || []) {
    let s = (x.id && p.scenes.find(y => y.src === x.id)) || p.scenes.find(y => !y.src && norm(y.num) === norm(x.num));
    if (!s) { s = {id:uid(), cast:[]}; p.scenes.push(s); ns++; }
    Object.assign(s, {src:x.id, num:String(x.num ?? ''), set:x.set || '', ie:x.ie || '', dn:x.dn || '', day:day[x.id]?.n || '', date:day[x.id]?.date || ''});
    (x.el?.cast || []).forEach(n => { const c = addCh(n, sp.cast?.[n]?.actor); if (!s.cast.includes(c.id)) s.cast.push(c.id); });
  }
  return [ns, nc];
}

// Script Supervisor → ciak per scena, in sola lettura: progetto con lo stesso titolo (maiuscole e accenti a parte), scena con lo stesso numero
const tnorm = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
function ciakBy(p) {
  let c; try { c = JSON.parse(localStorage.getItem(CK_KEY)); } catch (e) {}
  const sp = (Array.isArray(c?.projects) ? c.projects : []).find(x => tnorm(x?.title) === tnorm(p.title)), by = new Map();
  for (const t of sp?.takes || []) if (t && t.kind !== 'void') { const k = norm(t.scene); by.has(k) || by.set(k, []); by.get(k).push(t); }
  by.forEach(l => l.sort((a, b) => natCmp(a.shot, b.shot) || natCmp(a.take, b.take)));
  return by;
}
const RATE = {ok:'Buona', hold:'Riserva', ng:'Scarto'};
const takesHtml = ts => ts?.length ? `<div class="tks"><p class="lbl">Ciak girati</p>${ts.map(t => `<span class="tk ${RATE[t.rating] ? t.rating : ''}"><b class="notr">${esc(t.shot)}-${esc(t.take)}</b> <span>${RATE[t.rating] || 'Da valutare'}</span>${t.tc || t.time ? ` <small class="notr">${esc(t.tc || t.time)}</small>` : ''}${t.notes ? ` <span class="nt notr">${esc(t.notes)}</span>` : ''}</span>`).join('')}</div>` : '';

// ---------- pezzi di interfaccia ----------
const parts = (...a) => a.filter(Boolean).map(x => `<span>${x}</span>`).join(' · '); // un pezzo per nodo, così ogni pezzo si traduce da solo
const when = s => [s.ie, s.dn].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join(' ') + (s.day ? ` · <span>Giorno ${esc(s.day)}</span>` : '') + (s.date ? ` · <span class="notr">${esc(dateFmt(s.date))}</span>` : '');
const shead = s => `<b class="sn notr">${esc(s.num)}</b><span class="b"><span class="h notr">${esc(s.set || '—')}</span><small class="w">${when(s)}</small></span>`;
const thumb = x => `<img class="th" data-ph="${esc(x.id)}" alt="" title="${esc(TAG[x.tag].n)}" style="--c:${TAG[x.tag].c}">`;
const cb = n => `<b class="cb">Cambio ${n}</b>`;
const todo = '<span class="todo">Da fare</span>';
const warn = '<span class="warn"><span aria-hidden="true">⚠</span> Nessun cambio</span>';

// ---------- schermate ----------
function go(screen, tab) {
  if (screen === 'proj' && !P()) screen = 'home';
  document.body.dataset.screen = screen;
  if (tab) document.body.dataset.tab = tab;
  sessionStorage.setItem('ct.screen', screen); sessionStorage.setItem('ct.tab', document.body.dataset.tab);
  render(); $('main .screen:not([hidden])')?.scrollTo(0, 0);
}
function render() {
  const sc = document.body.dataset.screen, tab = document.body.dataset.tab, p = P();
  $('#ttl').textContent = sc === 'proj' ? p.title : 'Continuity';
  $$('.tabs [data-v]').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === tab));
  $$('main .screen').forEach(s => { s.hidden = sc !== 'proj' || s.id !== tab; });
  if (sc === 'home') return renderHome();
  ({pers:renderPers, scene:renderScenes, conf:renderConf, att:renderAtt}[tab] || renderPers)();
  hydrate($('main'));
}

// ---------- home ----------
function renderHome() {
  const list = Object.values(S.projects).sort((a, b) => b.upd - a.upd);
  $('#plist').innerHTML = list.length ? list.map(p => `<article class="proj"><button class="open" data-a="open" data-id="${p.id}"><span class="ver">${parts(`${p.chars.length} personaggi`, `${p.scenes.length} scene`)}</span><h3 class="notr">${esc(p.title)}</h3>
      <span class="meta">${parts(`${phIds(p).length} foto`, `${Object.keys(p.looks).length} schede`)}</span></button>
      <div class="pops"><button data-a="pjson" data-id="${p.id}" title="Scarica JSON del progetto">JSON</button><button data-a="pdup" data-id="${p.id}">Duplica</button><button data-a="pdel" data-id="${p.id}">Elimina</button></div></article>`).join('')
    : `<div class="empty"><p>Nessun progetto. Prendi scene e cast da Breakdown, creane uno vuoto, oppure guarda come funziona con un esempio.</p><div class="dbtns start"><button class="pri" data-a="fromsp">Da Breakdown</button><button data-a="newp">+ Nuovo progetto</button><button data-a="example">Apri l'esempio</button></div></div>`;
}

// ---------- per personaggio: tutte le sue scene in ordine, con i cambi ----------
let curCh = sessionStorage.getItem('ct.ch');
const pickCh = p => { if (!chOf(p, curCh)) curCh = p.chars[0]?.id || null; return curCh; };
const pillsOf = (p, cid) => `<div class="pills">${p.chars.map(x => `<button class="pill" data-a="pickch" data-id="${x.id}"${x.id === cid ? ' aria-current="true"' : ''}><span class="notr">${esc(x.name)}</span> <small>${scenesOf(p, x.id).length}</small></button>`).join('')}<button data-a="addch">+ Personaggio</button></div>`;
function renderPers() {
  const p = P(), cid = pickCh(p), c = chOf(p, cid), pills = pillsOf(p, cid);
  if (!c) return $('#pers').innerHTML = pills + '<div class="empty"><p>Nessun personaggio. Aggiungili a mano, oppure prendi scene e cast da Breakdown in Progetto.</p></div>';
  const list = scenesOf(p, cid), nl = new Set(list.map(s => lookOf(p, s.id, cid)?.n).filter(Boolean)).size;
  let last = null;
  const rows = list.map(s => {
    const l = lookOf(p, s.id, cid), sep = l && l.n !== last ? `<p class="chg">${cb(l.n)}</p>` : ''; if (l) last = l.n;
    return sep + `<button class="lrow" data-a="look" data-s="${s.id}" data-c="${cid}">${shead(s)}${l ? '' : todo}
      ${l?.notes ? `<span class="d notr">${esc(l.notes)}</span>` : ''}${l?.ph.length ? `<span class="ths">${l.ph.map(thumb).join('')}</span>` : ''}</button>`;
  }).join('');
  $('#pers').innerHTML = pills + `<div class="chead"><div><h2 class="notr">${esc(c.name)}</h2><p class="hint">${c.actor ? `<span class="notr">${esc(c.actor)}</span> · ` : ''}${parts(`${list.length} scene`, `${nl} cambi`)}</p></div>
    <div class="row"><button data-a="chedit" data-id="${cid}">Modifica</button><button data-a="tocmp" data-c="${cid}">Confronta</button><button data-a="print">Stampa</button></div></div>`
    + (rows ? `<div class="llist">${rows}</div>` : '<div class="empty"><p>Questo personaggio non è in nessuna scena: apri una scena in Scene e spunta il suo nome.</p></div>');
}

// ---------- per scena: tutti i personaggi della scena ----------
function renderScenes() {
  const p = P(), ck = ciakBy(p);
  const rows = ordered(p).map(s => `<article class="scard"><header>${shead(s)}<button data-a="scedit" data-id="${s.id}">Modifica</button></header>
    <div class="who">${s.cast.map(cid => { const c = chOf(p, cid), l = lookOf(p, s.id, cid), ph = l?.ph[0];
      return `<button class="pc" data-a="look" data-s="${s.id}" data-c="${cid}">${ph ? thumb(ph) : '<span class="th none" aria-hidden="true">+</span>'}<span class="nm notr">${esc(c.name)}</span>${l ? cb(l.n) : todo}</button>`; }).join('')
      || '<p class="hint">Nessun personaggio in questa scena: tocca Modifica per aggiungerli.</p>'}</div>${takesHtml(ck.get(norm(s.num)))}</article>`).join('');
  $('#scene').innerHTML = '<div class="tool"><button data-a="addsc" class="pri">+ Scena</button><button data-a="addch">+ Personaggio</button></div>'
    + (rows ? `<div class="sgrid">${rows}</div>` : '<div class="empty"><p>Nessuna scena. Aggiungile a mano, oppure prendile da Breakdown in Progetto.</p></div>');
}

// ---------- scheda attore: misure, allergie, cambi costume con le loro scene, trucco e capelli; poi scena per scena ----------
const phArr = (s, k) => k === 'g' ? s.ph : (s.ch[k] ||= {desc:'', mu:'', ph:[]}).ph;
const sphGrid = (a, k) => `<div class="phgrid">${a.map((x, i) => `<figure style="--c:${TAG[x.tag].c}"><button class="z" data-a="zoom" data-ph="${x.id}" aria-label="Ingrandisci">${thumb(x)}</button>
  <select data-spt="${i}" data-k="${k}" aria-label="Reparto">${['costume', 'trucco', 'capelli'].map(t => `<option value="${t}"${t === x.tag ? ' selected' : ''}>${TAG[t].n}</option>`).join('')}</select><button class="phx" data-a="sphdel" data-k="${k}" data-i="${i}" aria-label="Elimina foto">✕</button></figure>`).join('')}
  <label class="addph"><b>+</b><span>Scatta</span><input type="file" accept="image/*" capture="environment" data-sadd="${k}" hidden></label><label class="addph"><b>▦</b><span>Album</span><input type="file" accept="image/*" multiple data-sadd="${k}" hidden></label></div>`;
function renderAtt() {
  const p = P(), cid = pickCh(p), c = chOf(p, cid), pills = pillsOf(p, cid);
  if (!c) return $('#att').innerHTML = pills + '<div class="empty"><p>Nessun personaggio. Aggiungili a mano, oppure prendi scene e cast da Breakdown in Progetto.</p></div>';
  const s = sheetOf(c), list = scenesOf(p, cid), nums = chNums(p, cid), miss = list.filter(x => !lookOf(p, x.id, cid));
  const chg = nums.map(n => { const x = s.ch[n] || {desc:'', mu:'', ph:[]};
    return `<article class="acard chc" data-n="${n}"><div class="dh"><h3>${cb(n)}</h3><button class="dl" data-a="chgdel" data-n="${n}">Elimina cambio</button></div>
      <label>Descrizione<textarea data-xf="desc" rows="2" placeholder="Es. maglione verde, gonna lunga, stivali marroni">${esc(x.desc)}</textarea></label>
      <p class="lbl">Scene del cambio</p><div class="cks">${list.map(sc => `<label class="ck"><input type="checkbox" data-xs="${sc.id}"${lookOf(p, sc.id, cid)?.n === n ? ' checked' : ''}><span class="notr">${esc(sc.num)}</span></label>`).join('') || '<p class="hint">Questo personaggio non è in nessuna scena: apri una scena in Scene e spunta il suo nome.</p>'}</div>
      <label>Trucco e capelli<textarea data-xf="mu" rows="2" placeholder="Es. capelli sciolti, occhiaie leggere">${esc(x.mu)}</textarea></label>
      <p class="lbl">Foto di riferimento</p>${sphGrid(x.ph, n)}</article>`; }).join('');
  const rows = list.map(sc => { const l = lookOf(p, sc.id, cid), d = l && s.ch[l.n]?.desc;
    return `<div class="arow${l ? '' : ' miss'}">${shead(sc)}${l ? cb(l.n) : warn}${d ? `<span class="d notr">${esc(d)}</span>` : ''}</div>`; }).join('');
  $('#att').innerHTML = pills + `<div class="chead"><div><h2 class="notr">${esc(c.name)}</h2><p class="hint">${parts(`${list.length} scene`, `${nums.length} cambi`)}</p></div><div class="row"><button data-a="print">Stampa</button></div></div>
    <section class="acard"><h3>Attore e misure</h3>
      <label>Attore / attrice<input data-af="actor" class="notr" value="${esc(c.actor)}" placeholder="Nome e cognome"></label>
      <div class="g4">${SZ.map(([k, n]) => `<label>${n}<input data-sz="${k}" class="notr" value="${esc(s.sz[k] || '')}"></label>`).join('')}</div>
      <label>Allergie e sensibilità<textarea data-af="allergy" rows="2" placeholder="Es. lattice, nichel, colla per parrucche, un fondotinta preciso">${esc(s.allergy)}</textarea></label></section>
    <section class="acard"><h3>Trucco e capelli · generale</h3><textarea data-af="mu" rows="2" aria-label="Trucco e capelli · generale" placeholder="Es. base leggera, niente rossetto">${esc(s.mu)}</textarea>${sphGrid(s.ph, 'g')}</section>
    <div class="tool ahd"><h3 class="ah">Cambi costume</h3><button data-a="addchg" class="pri">+ Cambio</button></div>${chg || '<div class="empty"><p>Nessun cambio: aggiungine uno con + Cambio.</p></div>'}
    <h3 class="ah">Scena per scena</h3>${miss.length ? `<p class="flag warn">⚠ <span>Scene senza cambio: ${miss.map(x => esc(x.num)).join(', ')}</span></p>` : ''}<div class="llist">${rows || '<p class="hint">Questo personaggio non è in nessuna scena: apri una scena in Scene e spunta il suo nome.</p>'}</div>`;
}
$('#att').addEventListener('input', e => {
  const el = e.target, c = chOf(P(), curCh); if (!c) return; const s = sheetOf(c);
  if (el.dataset.af) { snap(); if (el.dataset.af === 'actor') c.actor = el.value; else s[el.dataset.af] = el.value; save(); }
  else if (el.dataset.sz) { snap(); s.sz[el.dataset.sz] = el.value; save(); }
  else if (el.dataset.xf) { snap(); (s.ch[el.closest('[data-n]').dataset.n] ||= {desc:'', mu:'', ph:[]})[el.dataset.xf] = el.value; save(); }
});
$('#att').addEventListener('change', async e => {
  const el = e.target, p = P(), cid = curCh, c = chOf(p, cid); if (!c) return;
  if (el.dataset.xs) {
    const n = +el.closest('[data-n]').dataset.n, sc = scOf(p, el.dataset.xs); snap();
    if (!setChg(p, sc.id, cid, el.checked ? n : 0)) toast(tr(`La scena ${sc.num} ha foto o note: assegnala a un altro cambio.`));
    sheetOf(c).ch[n] ||= {desc:'', mu:'', ph:[]}; save(); render(); // il cambio resta in elenco anche senza scene
  }
  if (el.dataset.spt != null) { snap(); phArr(sheetOf(c), el.dataset.k)[+el.dataset.spt].tag = el.value; save(); el.closest('figure').style.setProperty('--c', TAG[el.value].c); }
  if (el.dataset.sadd && el.files.length) {
    const k = el.dataset.sadd, files = [...el.files]; el.value = ''; toast(tr('Salvo le foto…'));
    for (const f of files) { try { const id = await phPut(await resize(f)), ch = chOf(P(), cid); if (!ch) break; phArr(sheetOf(ch), k).push({id, tag:k === 'g' ? 'trucco' : 'costume'}); save(); } catch (err) { toast(tr('Foto non salvata: memoria piena o file non leggibile')); break; } }
    noUndo(); render();
  }
});

// ---------- confronto: due scene dello stesso personaggio fianco a fianco, reparto per reparto ----------
const CF = {c:null, a:null, b:null};
function cfDefaults(p) {
  if (!chOf(p, CF.c)) { CF.c = pickCh(p); CF.a = CF.b = null; }
  const list = scenesOf(p, CF.c), has = id => list.some(s => s.id === id);
  // di base l'ultima scena che deve raccordare con una precedente dello stesso cambio
  if (!has(CF.b)) CF.b = [...list].reverse().find(s => lookOf(p, s.id, CF.c) && prevLook(p, s.id, CF.c, true))?.id || [...list].reverse().find(s => lookOf(p, s.id, CF.c))?.id || list.at(-1)?.id;
  if (!has(CF.a) || CF.a === CF.b) CF.a = (prevLook(p, CF.b, CF.c, true) || prevLook(p, CF.b, CF.c) || list.find(s => s.id !== CF.b))?.id;
}
function renderConf() {
  const p = P(); cfDefaults(p);
  const list = scenesOf(p, CF.c);
  const opt = sel => list.map(s => { const l = lookOf(p, s.id, CF.c); return `<option value="${s.id}"${s.id === sel ? ' selected' : ''}>${esc(s.num)} · ${esc(s.set || '—')}${l ? ` · Cambio ${l.n}` : ''}</option>`; }).join('');
  const tool = `<div class="tool cft"><label>Personaggio<select data-cf="c" class="notr">${p.chars.map(c => `<option value="${c.id}"${c.id === CF.c ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label>Scena A<select data-cf="a">${opt(CF.a)}</select></label><label>Scena B<select data-cf="b">${opt(CF.b)}</select></label>
    <button data-a="cfprev" title="Per la scena B, la scena precedente dello stesso personaggio con lo stesso cambio">Stesso cambio prima</button></div>`;
  if (list.length < 2) return $('#conf').innerHTML = (p.chars.length ? tool : '') + '<div class="empty"><p>Per confrontare servono almeno due scene dello stesso personaggio.</p></div>';
  const A = scOf(p, CF.a), B = scOf(p, CF.b), la = lookOf(p, A.id, CF.c), lb = lookOf(p, B.id, CF.c);
  const col = (s, l, k) => `<div class="cc"><span class="ab">${k}</span><button class="cch" data-a="look" data-s="${s.id}" data-c="${CF.c}">${shead(s)}${l ? cb(l.n) : todo}</button>${l?.notes ? `<p class="nt notr">${esc(l.notes)}</p>` : ''}</div>`;
  const flag = la && lb ? (la.n === lb.n ? '<p class="flag ok">Stesso cambio: costume, trucco e oggetti devono combaciare.</p>' : '<p class="flag">Cambi diversi: fra le due scene il personaggio si è cambiato.</p>') : '';
  const rows = TAGS.filter(([k]) => [la, lb].some(l => l?.ph.some(x => x.tag === k))).map(([k, n, c]) => `<h3 class="tagh" style="--c:${c}"><i></i>${n}</h3>
    <div class="cmp2">${[la, lb].map(l => `<div class="phs">${(l?.ph || []).filter(x => x.tag === k).map(x => `<button class="z" data-a="zoom" data-ph="${x.id}" aria-label="Ingrandisci">${thumb(x)}</button>`).join('') || '<span class="none">—</span>'}</div>`).join('')}</div>`).join('');
  $('#conf').innerHTML = tool + flag + `<div class="cmp2 heads">${col(A, la, 'A')}${col(B, lb, 'B')}</div>` + (rows || '<div class="empty"><p>Nessuna foto in queste due scene.</p></div>');
}
$('#conf').addEventListener('change', e => {
  const k = e.target.dataset.cf; if (!k) return;
  CF[k] = e.target.value;
  if (k === 'c') { CF.a = CF.b = null; curCh = CF.c; sessionStorage.setItem('ct.ch', curCh); }
  render();
});

// ---------- scheda del cambio: foto per reparto e note ----------
let curLook = null, curTag = 'costume';
function lookDlg(sid, cid) {
  const p = P(), s = scOf(p, sid), c = chOf(p, cid); if (!s || !c) return;
  curLook = {sid, cid};
  const l = ensureLook(p, sid, cid); save();
  const pv = prevLook(p, sid, cid, true);
  dialog(`<div class="dh"><h2><span>Scena</span> <span class="notr">${esc(s.num)}</span> · <span class="notr">${esc(c.name)}</span></h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p class="hint w"><span class="notr">${esc(s.set || '—')}</span> · ${when(s)}</p>
    <div class="g3"><label>Cambio<input type="number" min="1" inputmode="numeric" data-lf="n" value="${l.n}"></label></div>
    <label>Note di raccordo<textarea data-lf="notes" rows="3" placeholder="Es. giacca aperta, orologio al polso sinistro, sigaretta a metà">${esc(l.notes)}</textarea></label>
    <p class="lbl">Reparto delle prossime foto</p>
    <div class="tagpick">${TAGS.map(([k, n, col]) => `<button data-a="ptag" data-k="${k}" style="--c:${col}" aria-pressed="${k === curTag}">${n}</button>`).join('')}</div>
    <div class="phgrid">${l.ph.map((x, i) => `<figure style="--c:${TAG[x.tag].c}"><button class="z" data-a="zoom" data-ph="${x.id}" aria-label="Ingrandisci">${thumb(x)}</button>
      <select data-pt="${i}" aria-label="Reparto">${TAGS.map(([k, n]) => `<option value="${k}"${k === x.tag ? ' selected' : ''}>${n}</option>`).join('')}</select><button class="phx" data-a="phdel" data-i="${i}" aria-label="Elimina foto">✕</button></figure>`).join('')}
      <label class="addph"><b>+</b><span>Scatta</span><input type="file" accept="image/*" capture="environment" data-add hidden></label><label class="addph"><b>▦</b><span>Album</span><input type="file" accept="image/*" multiple data-add hidden></label></div>
    <div class="dbtns"><button data-a="lnav" data-d="-1" aria-label="Scena precedente">‹</button><button data-a="lnav" data-d="1" aria-label="Scena successiva">›</button>
      ${pv ? `<button data-a="tocmp" data-c="${cid}" data-b="${sid}">Confronta con la scena ${esc(pv.num)}</button>` : ''}<span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`, 'big');
  hydrate($('#dlg'));
}
function sceneDlg(id) {
  const p = P(), s = scOf(p, id), sel = (list, v) => [...new Set([...list, v].filter(Boolean))].map(x => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
  dialog(`<div data-sid="${s.id}"><div class="dh"><h2>Scena <input class="numi notr" data-sf="num" value="${esc(s.num)}" aria-label="Numero scena"></h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Set<input data-sf="set" class="notr" value="${esc(s.set)}" placeholder="Es. CUCINA DI MARTA"></label>
    <div class="g3"><label>Int./Est.<select data-sf="ie">${sel(IE, s.ie)}</select></label><label>Momento<select data-sf="dn">${sel(DN, s.dn)}</select></label><label>Giorno di ripresa<input type="number" min="1" inputmode="numeric" data-sf="day" value="${esc(s.day)}"></label></div>
    <label>Data<input type="date" data-sf="date" value="${esc(s.date)}"></label>
    <p class="lbl">Personaggi in scena</p>
    <div class="cks">${p.chars.map(c => `<label class="ck"><input type="checkbox" data-cast="${c.id}"${s.cast.includes(c.id) ? ' checked' : ''}><span class="notr">${esc(c.name)}</span></label>`).join('') || '<p class="hint">Nessun personaggio: aggiungili con + Personaggio.</p>'}</div>
    <div class="dbtns"><button class="dl" data-a="scdel" data-id="${s.id}">Elimina scena</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div></div>`);
}
function chDlg(id) {
  const c = chOf(P(), id);
  dialog(`<div data-cid="${c.id}"><div class="dh"><h2>Personaggio</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Nome del personaggio<input data-chf="name" class="notr" value="${esc(c.name)}" autofocus></label>
    <label>Attore / attrice<input data-chf="actor" class="notr" value="${esc(c.actor)}" placeholder="Nome e cognome"></label>
    <div class="dbtns"><button class="dl" data-a="chdel" data-id="${c.id}">Elimina personaggio</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div></div>`);
}

// ---------- scheda di continuity da stampare: un personaggio, tutte le sue scene ----------
async function printSheet() {
  if (document.body.dataset.tab === 'att') return printActor();
  const p = P(), cid = document.body.dataset.tab === 'conf' ? CF.c || pickCh(p) : pickCh(p), c = chOf(p, cid);
  if (!c) return toast(tr('Aggiungi prima un personaggio'));
  $('#sheet').innerHTML = `<header class="shh"><div><p class="k">Scheda di continuity</p><h1 class="notr">${esc(c.name)}</h1><p>${c.actor ? `<span class="notr">${esc(c.actor)}</span> · ` : ''}<span class="notr">${esc(p.title)}</span></p></div><p class="k notr">${esc(new Date().toLocaleDateString(LOCALE[LANG]))}</p></header>`
    + scenesOf(p, cid).map(s => { const l = lookOf(p, s.id, cid);
      return `<section class="shs"><h2><span>Scena</span> <b class="notr">${esc(s.num)}</b> <span class="notr">${esc(s.set)}</span> <small>${when(s)}</small>${l ? cb(l.n) : ''}</h2>${l?.notes ? `<p class="notr">${esc(l.notes)}</p>` : ''}
      ${l?.ph.length ? `<div class="shp">${l.ph.map(x => `<figure>${thumb(x)}<figcaption>${TAG[x.tag].n}</figcaption></figure>`).join('')}</div>` : ''}</section>`; }).join('');
  await hydrate($('#sheet'));
  window.print();
}

// ---------- scheda attore da stampare (A4, nero su bianco) per costumi e trucco ----------
async function printActor() {
  const p = P(), cid = pickCh(p), c = chOf(p, cid);
  if (!c) return toast(tr('Aggiungi prima un personaggio'));
  const s = sheetOf(c), list = scenesOf(p, cid);
  const figs = a => a.length ? `<div class="shp">${a.map(x => `<figure>${thumb(x)}<figcaption>${TAG[x.tag].n}</figcaption></figure>`).join('')}</div>` : '';
  $('#sheet').innerHTML = `<div class="act"><header class="shh"><div><p class="k">Scheda attore · Costumi e trucco</p><h1 class="notr">${esc(c.name)}</h1><p>${c.actor ? `<span class="notr">${esc(c.actor)}</span> · ` : ''}<span class="notr">${esc(p.title)}</span></p></div><p class="k notr">${esc(new Date().toLocaleDateString(LOCALE[LANG]))}</p></header>
    <h2 class="ash">Misure</h2><dl class="szs">${SZ.map(([k, n]) => `<div><dt>${n}</dt><dd class="notr">${esc(s.sz[k] || '—')}</dd></div>`).join('')}</dl>
    <div class="alg"><b>Allergie e sensibilità</b><p class="notr">${esc(s.allergy || '—')}</p></div>
    ${s.mu || s.ph.length ? `<h2 class="ash">Trucco e capelli · generale</h2>${s.mu ? `<p class="notr">${esc(s.mu)}</p>` : ''}${figs(s.ph)}` : ''}
    <h2 class="ash">Cambi costume</h2>${chNums(p, cid).map(n => { const x = s.ch[n] || {desc:'', mu:'', ph:[]}, sc = list.filter(y => lookOf(p, y.id, cid)?.n === n);
      return `<section class="shs"><h3>${cb(n)} <small><span>Scene</span> <span class="notr">${sc.map(y => esc(y.num)).join(', ') || '—'}</span></small></h3>${x.desc ? `<p class="notr">${esc(x.desc)}</p>` : ''}${x.mu ? `<p><b>Trucco e capelli</b>: <span class="notr">${esc(x.mu)}</span></p>` : ''}${figs(x.ph)}</section>`; }).join('')}
    <h2 class="ash">Scena per scena</h2><table class="sst"><thead><tr><th>Scena</th><th>Set</th><th>Giorno di ripresa</th><th>Cambio</th></tr></thead><tbody>${list.map(y => { const l = lookOf(p, y.id, cid);
      return `<tr><td class="notr">${esc(y.num)}</td><td class="notr">${esc(y.set)}</td><td class="notr">${esc(y.day)}</td><td>${l ? `<b>Cambio ${l.n}</b>` : '⚠ <span>Nessun cambio</span>'}</td></tr>`; }).join('')}</tbody></table></div>`;
  await hydrate($('#sheet'));
  window.print();
}

// ---------- esporta: le tabelle del progetto per CinemaExport (../assets/export.js), intestazioni nella lingua scelta ----------
function tables(p = P()) {
  const num = v => v === '' || v == null || isNaN(+v) ? v ?? '' : +v; // il giorno di ripresa scritto a mano arriva come testo
  const photos = l => TAGS.map(([k, n]) => { const c = l.ph.filter(x => x.tag === k).length; return c ? `${tr(n)} ${c}` : ''; }).filter(Boolean).join(' · ');
  return [
    {name:tr('Scheda di continuity'), rows:[[tr('Personaggio'), tr('Attore / attrice'), tr('Scena'), tr('Set'), tr('Int./Est.'), tr('Momento'), tr('Giorno di ripresa'), tr('Data'), tr('Cambio'), tr('Note di raccordo'), tr('Foto')],
      ...p.chars.flatMap(c => scenesOf(p, c.id).map(s => { const l = lookOf(p, s.id, c.id); return [c.name, c.actor, s.num, s.set, tr(s.ie), tr(s.dn), num(s.day), s.date, l?.n ?? '', l?.notes ?? '', l ? photos(l) : '']; }))]},
    {name:tr('Scene'), rows:[[tr('Scena'), tr('Set'), tr('Int./Est.'), tr('Momento'), tr('Giorno di ripresa'), tr('Data'), tr('Personaggi in scena')],
      ...ordered(p).map(s => [s.num, s.set, tr(s.ie), tr(s.dn), num(s.day), s.date, s.cast.map(id => chOf(p, id)?.name).filter(Boolean).join(', ')])]},
    {name:tr('Personaggi'), rows:[[tr('Nome del personaggio'), tr('Attore / attrice'), tr('Scene')], ...p.chars.map(c => [c.name, c.actor, scenesOf(p, c.id).length])]},
    {name:tr('Scheda attore'), rows:[[tr('Personaggio'), tr('Attore / attrice'), ...SZ.map(([, n]) => tr(n)), tr('Allergie e sensibilità'), tr('Trucco e capelli')],
      ...p.chars.map(c => { const s = sheetOf(c); return [c.name, c.actor, ...SZ.map(([k]) => s.sz[k] || ''), s.allergy, s.mu]; })]},
    {name:tr('Cambi costume'), rows:[[tr('Personaggio'), tr('Cambio'), tr('Descrizione'), tr('Scene'), tr('Trucco e capelli'), tr('Foto')],
      ...p.chars.flatMap(c => chNums(p, c.id).map(n => { const x = sheetOf(c).ch[n]; return [c.name, n, x?.desc ?? '', scenesOf(p, c.id).filter(s => lookOf(p, s.id, c.id)?.n === n).map(s => s.num).join(', '), x?.mu ?? '', x?.ph.length || '']; }))]},
  ];
}

// ---------- esempio: dati inventati, foto finte disegnate su canvas ----------
function fakePhoto(name, tag, n, hue) {
  const c = document.createElement('canvas'); c.width = 480; c.height = 600; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 600); gr.addColorStop(0, `hsl(${hue} 28% 36%)`); gr.addColorStop(1, `hsl(${hue} 32% 13%)`);
  g.fillStyle = gr; g.fillRect(0, 0, 480, 600);
  g.fillStyle = '#f6efe5'; g.globalAlpha = .82; g.beginPath(); g.arc(240, 220, 72, 0, 7); g.fill(); g.beginPath(); g.roundRect(118, 310, 244, 320, 96); g.fill();
  g.globalAlpha = 1; g.fillStyle = TAG[tag].c; g.fillRect(0, 0, 480, 16);
  g.fillStyle = '#fff'; g.font = '700 38px sans-serif'; g.fillText(name, 26, 70); g.font = '26px sans-serif'; g.fillText(`${tag} · ${n}`, 26, 106);
  return c.toDataURL('image/jpeg', .8);
}
async function example() {
  const p = fixP({id:uid(), title:'La casa sul lago', ex:1, upd:Date.now(), chars:[], scenes:[], looks:{}});
  const C = p.chars = [['MARTA', 'Anna Prova'], ['PAOLO', 'Luca Esempio'], ['NONNO ELIA', 'Bruno Demo']].map(([name, actor]) => ({id:uid(), name, actor}));
  const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv'); };
  p.scenes = [['1', 'CUCINA DI MARTA', 'INT', 'GIORNO', 1, [0, 1]], ['2', 'PONTILE', 'EST', 'GIORNO', 2, [0]], ['3', 'CUCINA DI MARTA', 'INT', 'SERA', 1, [0, 1, 2]],
    ['4', 'BOSCO', 'EST', 'NOTTE', 3, [1]], ['5', 'CAMERA DI MARTA', 'INT', 'NOTTE', 1, [0]], ['6', 'PONTILE', 'EST', 'ALBA', 2, [0, 2]]]
    .map(([num, set, ie, dn, day, cast]) => ({id:uid(), num, set, ie, dn, day, date:iso(day), cast:cast.map(i => C[i].id)}));
  const L = [ // [scena, personaggio, cambio, note, reparti delle foto]
    [0, 0, 1, 'Giacca di jeans aperta, orologio al polso sinistro, capelli raccolti con una matita.', ['costume', 'capelli', 'oggetti']],
    [1, 0, 1, 'Giacca chiusa fino a metà, occhiali da sole nella mano destra.', ['costume', 'capelli']],
    [2, 0, 2, 'Maglione verde con le maniche tirate su, cerotto sull’indice destro.', ['costume', 'trucco']],
    [4, 0, 2, 'Come la scena 3 ma capelli sciolti. Il cerotto c’è ancora.', ['costume', 'capelli']],
    [5, 0, 3, 'Cappotto lungo grigio, sciarpa rossa, tazza nella mano sinistra.', []],
    [0, 1, 1, 'Camicia a quadri, sigaretta a metà nella mano destra, orologio al polso destro.', ['costume', 'oggetti']],
    [2, 1, 1, 'Stessa camicia, primo bottone slacciato. Niente sigaretta.', ['costume', 'posizione']],
    [3, 1, 2, 'Giaccone blu, torcia accesa nella mano sinistra, fango sugli scarponi.', []],
    [2, 2, 1, 'Berretto di lana, bastone nella mano sinistra.', []]];
  for (const [si, ci, n, notes, tags] of L) {
    const ph = []; for (const t of tags) try { ph.push({id:await phPut(fakePhoto(C[ci].name, t, n, [200, 20, 120][ci] + si * 9)), tag:t}); } catch (e) {} // senza IndexedDB l'esempio si apre lo stesso, senza foto
    p.looks[lk(p.scenes[si].id, C[ci].id)] = {n, notes, ph};
  }
  await demoSheet(p);
  return p;
}
// scheda attore d'esempio (dati inventati) sul primo personaggio; se le sue scene non hanno ancora cambi li assegna, lasciando l'ultima scena senza per mostrare l'avviso ⚠
async function demoSheet(p) {
  const c = p.chars[0]; if (!c) return;
  const s = sheetOf(c), list = scenesOf(p, c.id), half = Math.ceil((list.length - 1) / 2);
  Object.assign(s.sz, {h:'168 cm', chest:'88 cm', waist:'70 cm', hips:'94 cm', leg:'78 cm', shoe:'38', head:'56 cm', shirt:'M / 42'});
  s.allergy = 'Lattice: solo guanti in nitrile. Pelle sensibile al nichel: niente bottoni o fibbie a contatto.';
  s.mu = 'Base leggera, niente rossetto. Lentiggini sempre visibili.';
  const D = [['Giacca di jeans, maglietta bianca, scarponcini marroni.', 'Capelli raccolti con una matita.'], ['Maglione verde a coste, gonna lunga scura, stivali.', 'Capelli sciolti, occhiaie leggere.']];
  for (const [i, [desc, mu]] of D.entries()) { const ph = []; try { ph.push({id:await phPut(fakePhoto(c.name, 'costume', i + 1, 300 + i * 40)), tag:'costume'}); } catch (e) {} s.ch[i + 1] = {desc, mu, ph}; }
  if (!list.some(sc => lookOf(p, sc.id, c.id))) list.slice(0, -1).forEach((sc, i) => setChg(p, sc.id, c.id, i < half ? 1 : 2));
}
function open(id) { S.cur = id; hist.length = 0; $('#undo').disabled = true; save(); go('proj', 'pers'); }

// ---------- dialoghi ----------
function dialog(html, cls = '') { const g = $('#dlg'); g.className = cls; g.innerHTML = `<div class="db">${html}</div>`; if (!g.open) { g.showModal(); (g.querySelector('[autofocus]') || g).focus(); } }
$('#dlg').addEventListener('close', () => { curLook = null; if (document.body.dataset.screen === 'proj') render(); else renderHome(); });
$('#dlg').addEventListener('input', e => {
  const el = e.target, p = P(); if (!p) return;
  if ((el.dataset.lf && curLook) || el.dataset.sf || el.dataset.chf || el.dataset.pf) snap();
  if (el.dataset.lf && curLook) { const l = ensureLook(p, curLook.sid, curLook.cid); l[el.dataset.lf] = el.dataset.lf === 'n' ? Math.max(1, parseInt(el.value) || 1) : el.value; save(); }
  if (el.dataset.sf) { const s = scOf(p, el.closest('[data-sid]').dataset.sid); s[el.dataset.sf] = el.value; save(); }
  if (el.dataset.chf) { const c = chOf(p, el.closest('[data-cid]').dataset.cid); c[el.dataset.chf] = el.value; save(); }
  if (el.dataset.pf) { p[el.dataset.pf] = el.value; save(); $('#ttl').textContent = p.title; }
});
$('#dlg').addEventListener('change', async e => {
  const el = e.target, p = P(); if (!p) return;
  if (el.dataset.cast) { snap(); const s = scOf(p, el.closest('[data-sid]').dataset.sid); s.cast = el.checked ? [...new Set([...s.cast, el.dataset.cast])] : s.cast.filter(x => x !== el.dataset.cast); save(); }
  if (el.dataset.pt != null && curLook) { lookOf(p, curLook.sid, curLook.cid).ph[+el.dataset.pt].tag = el.value; save(); el.closest('figure').style.setProperty('--c', TAG[el.value].c); }
  if (el.hasAttribute('data-add') && el.files.length && curLook) {
    const {sid, cid} = curLook, files = [...el.files], tag = curTag; el.value = '';
    toast(tr('Salvo le foto…'));
    for (const f of files) { try { ensureLook(p, sid, cid).ph.push({id:await phPut(await resize(f)), tag}); save(); } catch (err) { toast(tr('Foto non salvata: memoria piena o file non leggibile')); break; } }
    if (curLook?.sid === sid && curLook.cid === cid) lookDlg(sid, cid);
  }
});
$('#zoom').addEventListener('close', () => { $('#zoom img').removeAttribute('src'); });

// ---------- azioni ----------
const A = {
  back: () => document.body.dataset.screen === 'home' ? location.href = '../app/' : go('home'),
  tab: b => go('proj', b.dataset.v),
  open: b => open(b.dataset.id),
  example: () => { location.href = '../app/?esempio=continuity'; }, // il demo completo, uguale in tutte le app
  newp: () => dialog(`<div class="dh"><h2>Nuovo progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input id="np_t" class="notr" autofocus placeholder="Titolo del film, dello spot o della serie"></label>
    <p class="hint">Scene e personaggi li aggiungi dopo, a mano o da Breakdown.</p>
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="create">Crea</button></div>`),
  create: () => { const p = fixP({id:uid(), title:$('#np_t').value.trim() || tr('Senza titolo'), upd:Date.now(), chars:[], scenes:[], looks:{}}); S.projects[p.id] = p; $('#dlg').close(); open(p.id); },
  fromsp: b => {
    let sp; try { sp = JSON.parse(localStorage.getItem(SP_KEY)); } catch (e) {}
    const list = Object.values(sp?.projects || {}).filter(x => x?.scenes?.length).sort((a, b) => (b.upd || 0) - (a.upd || 0)), into = b.dataset.into ? S.cur : '';
    dialog(`<div class="dh"><h2>${into ? 'Aggiorna da Breakdown' : 'Da Breakdown'}</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>${list.length
      ? `<p class="hint">Scegli il progetto: ogni scena porta numero, set, momento e giornata; il cast diventa i personaggi.</p><div class="mvl">${list.map(x => `<button data-a="spdo" data-id="${esc(x.id)}" data-into="${into}"><span class="notr">${esc(x.title)}</span> <small>${x.scenes.length} scene</small></button>`).join('')}</div>`
      : '<p class="hint">Nessun progetto di Breakdown & Stripboard in questo browser. Apri Breakdown, crea o importa il progetto, poi torna qui.</p><div class="dbtns start"><a class="btn" href="../spoglio/">Apri Breakdown & Stripboard</a></div>'}`);
  },
  spdo: b => {
    let sp; try { sp = JSON.parse(localStorage.getItem(SP_KEY)).projects[b.dataset.id]; } catch (e) {}
    if (!sp) return toast(tr('Progetto di Breakdown non trovato'));
    let p = b.dataset.into && S.projects[b.dataset.into];
    if (!p) { p = fixP({id:uid(), title:sp.title || tr('Senza titolo'), upd:Date.now(), chars:[], scenes:[], looks:{}}); S.projects[p.id] = p; } else snap();
    const [ns, nc] = fromBreakdown(p, sp);
    if (b.dataset.into) { save(); $('#dlg').close(); } else { $('#dlg').close(); open(p.id); }
    toast(tr(`${ns} scene e ${nc} personaggi nuovi da Breakdown`));
  },
  pjson: async b => { const p = S.projects[b.dataset.id]; download(`Continuity_${p.title.replace(/[^\w]+/g, '_')}.json`, {app:'continuity', project:p, photos:await photosOf([p])}); },
  backup: async () => download(`Continuity_backup_${new Date().toLocaleDateString('sv')}.json`, {app:'continuity', projects:S.projects, photos:await photosOf(Object.values(S.projects))}),
  imp: () => $('#impf').click(),
  pdup: b => { const c = structuredClone(S.projects[b.dataset.id]); c.id = uid(); c.title += ' ' + tr('(copia)'); c.upd = Date.now(); delete c.ex; S.projects[c.id] = c; save(); renderHome(); },
  pdel: b => { const p = S.projects[b.dataset.id]; if (!confirm(tr(`Eliminare «${p.title}» e le sue foto? Non si può annullare.`))) return; delete S.projects[p.id]; if (S.cur === p.id) S.cur = null; save(); renderHome(); dropPh(phIds(p)); },
  settings: () => { const p = P(); dialog(`<div class="dh"><h2>Progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input data-pf="title" class="notr" value="${esc(p.title)}"></label>
    <div class="dbtns start"><button data-a="fromsp" data-into="1">Aggiorna da Breakdown</button><button data-a="pjson" data-id="${p.id}">Scarica JSON del progetto</button></div>
    <p class="hint">Aggiorna da Breakdown aggiunge scene e personaggi nuovi e aggiorna set, momento e giornate. Foto e note restano.</p>
    <div class="dbtns"><button class="pri" data-a="close">Fatto</button></div>`); },
  print: () => printSheet(),
  export: () => { const p = P(); CinemaExport.open({name:`Continuity_${p.title}`, title:`Continuity · ${p.title}`, tables, pdf:printSheet,
    extra:[{label:'JSON', note:tr('Backup del progetto, da riaprire su un altro telefono'), run:() => A.pjson({dataset:{id:p.id}})}]}); },
  pickch: b => { curCh = b.dataset.id; sessionStorage.setItem('ct.ch', curCh); render(); },
  addch: () => { snap(); const p = P(), c = {id:uid(), name:`${tr('Personaggio')} ${p.chars.length + 1}`, actor:''}; p.chars.push(c); curCh = c.id; save(); render(); chDlg(c.id); $('#dlg [data-chf=name]').select(); },
  chedit: b => chDlg(b.dataset.id),
  chdel: b => { const p = P(), c = chOf(p, b.dataset.id); if (!confirm(tr(`Eliminare «${c.name}» e le sue foto?`))) return; snap();
    const gone = Object.keys(p.looks).filter(k => k.endsWith(':' + c.id)), sph = sheetPh(c).map(x => x.id), ids = [...gone.flatMap(k => p.looks[k].ph.map(x => x.id)), ...sph];
    gone.forEach(k => delete p.looks[k]); p.chars = p.chars.filter(x => x !== c); p.scenes.forEach(s => { s.cast = s.cast.filter(x => x !== c.id); }); save(); $('#dlg').close(); if (sph.length) noUndo(); dropPh(ids); },
  addchg: () => { const p = P(), c = chOf(p, curCh); if (!c) return; snap(); const n = Math.max(0, ...chNums(p, c.id)) + 1; sheetOf(c).ch[n] = {desc:'', mu:'', ph:[]}; save(); render(); $(`#att [data-n="${n}"] textarea`)?.focus(); },
  chgdel: b => {
    const p = P(), cid = curCh, s = sheetOf(chOf(p, cid)), n = +b.dataset.n, used = scenesOf(p, cid).filter(x => lookOf(p, x.id, cid)?.n === n);
    if (used.some(x => { const l = lookOf(p, x.id, cid); return l.notes || l.ph.length; })) return toast(tr(`Il cambio ${n} ha scene con foto o note: spostale prima su un altro cambio.`));
    const ids = (s.ch[n]?.ph || []).map(x => x.id);
    if (ids.length && !confirm(tr(`Eliminare il cambio ${n} e le sue foto?`))) return;
    snap(); used.forEach(x => setChg(p, x.id, cid, 0)); delete s.ch[n]; save(); render();
    if (ids.length) { noUndo(); dropPh(ids); }
  },
  sphdel: b => { if (!confirm(tr('Eliminare questa foto?'))) return; const [x] = phArr(sheetOf(chOf(P(), curCh)), b.dataset.k).splice(+b.dataset.i, 1); save(); noUndo(); dropPh([x.id]); render(); },
  addsc: () => { snap(); const p = P(), n = Math.max(0, ...p.scenes.map(s => parseInt(s.num) || 0)) + 1, s = {id:uid(), num:String(n), set:'', ie:'INT', dn:'GIORNO', day:'', date:'', cast:[]}; p.scenes.push(s); save(); render(); sceneDlg(s.id); $('#dlg [data-sf=set]').focus(); },
  scedit: b => sceneDlg(b.dataset.id),
  scdel: b => { const p = P(), s = scOf(p, b.dataset.id); if (!confirm(tr(`Eliminare la scena ${s.num} e le sue foto?`))) return; snap();
    const gone = Object.keys(p.looks).filter(k => k.startsWith(s.id + ':')), ids = gone.flatMap(k => p.looks[k].ph.map(x => x.id));
    gone.forEach(k => delete p.looks[k]); p.scenes = p.scenes.filter(x => x !== s); save(); $('#dlg').close(); dropPh(ids); },
  look: b => lookDlg(b.dataset.s, b.dataset.c),
  lnav: b => { const p = P(), {sid, cid} = curLook, list = scenesOf(p, cid), i = list.findIndex(s => s.id === sid); if (list.length) lookDlg(list[(i + +b.dataset.d + list.length) % list.length].id, cid); },
  ptag: b => { curTag = b.dataset.k; $$('#dlg [data-a=ptag]').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === curTag)); },
  phdel: b => { if (!confirm(tr('Eliminare questa foto?'))) return; const {sid, cid} = curLook, [x] = lookOf(P(), sid, cid).ph.splice(+b.dataset.i, 1); save(); dropPh([x.id]); lookDlg(sid, cid); },
  zoom: async b => { const z = $('#zoom'); z.querySelector('img').src = await phGet(b.dataset.ph); z.showModal(); },
  unzoom: () => $('#zoom').close(),
  tocmp: b => { CF.c = b.dataset.c || pickCh(P()); if (b.dataset.b) { CF.b = b.dataset.b; CF.a = null; } if ($('#dlg').open) $('#dlg').close(); go('proj', 'conf'); },
  cfprev: () => { const pv = prevLook(P(), CF.b, CF.c, true); if (!pv) return toast(tr('Nessuna scena precedente con lo stesso cambio')); CF.a = pv.id; render(); },
  close: () => $('#dlg').close(),
  undo,
  lang: () => switchLang($('#lang').value)
};
async function photosOf(list) { const o = {}; for (const id of new Set(list.flatMap(phIds))) { const u = await phGet(id); if (u) o[id] = u; } return o; }
function download(name, obj) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj)], {type:'application/json'})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !e.target.closest('input,textarea') && document.body.dataset.screen === 'proj') { e.preventDefault(); undo(); } });
document.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a && a.tagName !== 'SELECT' && A[a.dataset.a]) A[a.dataset.a](a, e); });
$('#lang').addEventListener('change', A.lang);
$('#impf').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'continuity' || !(d.projects || d.project)) throw 0;
    const list = d.projects ? Object.values(d.projects) : [d.project];
    if (!list.every(p => p && Array.isArray(p.scenes) && Array.isArray(p.chars))) throw 0;
    for (const [id, url] of Object.entries(d.photos || {})) if (typeof url === 'string' && url.startsWith('data:image/')) { await idb.set(id, url); phCache.set(id, url); }
    list.forEach(p => { if (d.project || !p.id) p.id = uid(); S.projects[p.id] = fixP(p); });
    save(); renderHome(); toast(tr(`${list.length} progetti importati`));
  } catch (err) { alert(tr('File non valido: serve un JSON scaricato da Continuity.')); }
});
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

// ---------- avvio: ?lang=xx e ?demo (o ?demo=conf) servono per le prove e le anteprime ----------
const Q = new URLSearchParams(location.search);
$('#lang').innerHTML = LANGS.map(([k, l]) => `<option value="${k}" lang="${k}">${l}</option>`).join('');
setLang(Q.get('lang') || localStorage.getItem('cinema-lang') || localStorage.getItem('ct.lang') || autoLang());
document.body.dataset.tab = sessionStorage.getItem('ct.tab') || 'pers';
if (Q.has('demo')) (async () => { let p = Object.values(S.projects).find(x => x.ex); if (!p) { p = await example(); S.projects[p.id] = p; } open(p.id); if (Q.get('demo')) go('proj', Q.get('demo')); })();
else go(sessionStorage.getItem('ct.screen') || 'home');
// progetto scelto nella home di Cinema (?progetto=Titolo): apre quello con lo stesso titolo; se manca, propone di crearlo col titolo già scritto.
// Il progetto d'esempio di Cinema invece si costruisce da solo, prendendo i dati dalle altre app come farebbe chi lo usa
function fromHub(openIt, create, demo) {
  const t = new URLSearchParams(location.search).get('progetto'), n = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t?.trim()) return; history.replaceState(history.state, '', location.pathname);
  const same = x => n(x) === n(t);
  if (!openIt(same)) (demo && same('Esempio · I pomodori della nonna') ? demo : create)(t.trim(), same);
}
fromHub(same => { const p = Object.values(S.projects).find(x => same(x.title)); if (p) open(p.id); return p; }, t => { go('home'); A.newp(); $('#np_t').value = t; }, (t, same) => { let sp; try { sp = Object.values(JSON.parse(localStorage.getItem(SP_KEY)).projects).find(x => same(x.title)); } catch (e) {} if (!sp) return A.newp(); A.spdo({dataset:{id:sp.id}}); demoSheet(P()).then(save); });
// un'altra scheda ha scritto questi progetti, o qui è cambiato il titolo: vedi ../assets/progetti.js
Progetti.sync('continuity', s => { const cur = S.cur; S = s?.projects ? s : {cur:null, projects:{}}; Object.values(S.projects).forEach(fixP); S.cur = S.projects[cur] ? cur : null; hist.length = 0; $('#undo').disabled = true; if ($('#dlg').open) $('#dlg').close(); go(document.body.dataset.screen); }, () => P() && [P().id, P().title]);
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// self-check: import da Breakdown (ordine del cast, giornate, nessun doppione al secondo import) e cambio ereditato dalla scena prima
console.assert((() => {
  const p = fixP({chars:[], scenes:[], looks:{}}), sp = {cast:{ANNA:{id:2, actor:'X'}, BEA:{id:1}, VECCHIO:{id:3}}, days:[{id:'d', date:'2026-01-02', ids:['b']}],
    scenes:[{id:'a', num:'2', set:'BAR', ie:'INT', dn:'NOTTE', el:{cast:['ANNA']}}, {id:'b', num:'1', set:'MARE', ie:'EST', dn:'GIORNO', el:{cast:['ANNA', 'BEA']}}]};
  const r = fromBreakdown(p, sp), r2 = fromBreakdown(p, sp), [s1, s2] = ordered(p), a = p.chars[1];
  p.looks[lk(s1.id, a.id)] = {n:3, notes:'', ph:[]};
  return r.join() === '2,2' && r2.join() === '0,0' && p.chars[0].name === 'BEA' && a.actor === 'X' && s1.day === 1 && s1.date === '2026-01-02' && s2.day === ''
    && prevLook(p, s2.id, a.id)?.id === s1.id && ensureLook(p, s2.id, a.id).n === 3 && prevLook(p, s2.id, a.id, true)?.id === s1.id;
})(), 'continuity self-check failed');
// export: personaggi × scene (ANNA in 2, BEA in 1), il giorno resta un numero; un progetto vuoto non si rompe
console.assert((() => {
  const p = fixP({chars:[], scenes:[], looks:{}}); fromBreakdown(p, {cast:{ANNA:{id:1}, BEA:{id:2}}, days:[{ids:['b']}], scenes:[{id:'a', num:'2', el:{cast:['ANNA']}}, {id:'b', num:'1', el:{cast:['ANNA', 'BEA']}}]});
  const t = tables(p), e = tables(fixP({chars:[], scenes:[], looks:{}}));
  return t[0].rows.length === 4 && t[0].rows[1][2] === '1' && t[0].rows[1][6] === 1 && t[1].rows.length === 3 && t[2].rows[1][2] === 2 && e.every(x => x.rows.length === 1);
})(), 'continuity export self-check failed');
// scheda attore: assegnare e togliere una scena da un cambio (mai se la scena ha note), elenco dei cambi, foto contate e tabelle in più
console.assert((() => {
  const p = fixP({chars:[{id:'c', name:'A'}], scenes:[{id:'s1', num:'1', cast:['c']}, {id:'s2', num:'2', cast:['c']}], looks:{}});
  p.looks[lk('s2', 'c')] = {n:2, notes:'x', ph:[]};
  const ok = setChg(p, 's1', 'c', 1) && lookOf(p, 's1', 'c').n === 1 && !setChg(p, 's2', 'c', 0) && lookOf(p, 's2', 'c') && setChg(p, 's1', 'c', 0) && !lookOf(p, 's1', 'c');
  p.chars[0].sheet.ch[3] = {ph:[{id:'q', tag:'x'}]}; fixP(p);
  const t = tables(p);
  return ok && chNums(p, 'c').join() === '2,3' && p.chars[0].sheet.ch[3].ph[0].tag === 'costume' && phIds(p).includes('q') && t.length === 5 && t[4].rows.length === 3 && t[4].rows[1][3] === '2';
})(), 'continuity actor sheet self-check failed');
