'use strict';
// Breakdown & Stripboard (spoglio e piano di lavorazione): il copione diventa scene con i loro elementi, le scene diventano strisce da mettere
// nelle giornate, ogni giornata diventa un foglio di Call Sheet. Dati nel localStorage.
const KEY = 'spoglio.v1', CS_KEY = 'callsheet.v1';
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const norm = v => String(v ?? '').trim().toLowerCase();
const natCmp = (a, b) => String(a).localeCompare(String(b), undefined, {numeric:true});
const mins = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
const dur = m => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
// pagine in ottavi, come sui piani di lavorazione: 11 → «1 3/8»
const fmtE = e => { e = Math.max(0, Math.round(e || 0)); const p = Math.floor(e / 8), r = e % 8; return [p || '', r ? r + '/8' : ''].filter(Boolean).join(' ') || '0'; };
const parseE = s => { s = String(s || '').trim().replace(',', '.'); const m = s.match(/^(\d+)?\s*(?:(\d+)\/8)?$/); if (m && (m[1] || m[2])) return (+m[1] || 0) * 8 + (+m[2] || 0); const f = parseFloat(s); return isNaN(f) ? null : Math.round(f * 8); };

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
  document.title = tr('Breakdown & Stripboard · Piano di lavorazione');
  $('#lang').value = LANG;
}
function switchLang(l) {
  localStorage.setItem('sp.lang', l); localStorage.setItem('cinema-lang', l); // una lingua per la home e tutte le app
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (trOrig.has(n) && trDone.get(n) === n.nodeValue) { n.nodeValue = trOrig.get(n); trOrig.delete(n); trDone.delete(n); }
  for (const el of document.body.querySelectorAll('[placeholder],[aria-label],[title]')) { const o = trOrig.get(el); if (o) { for (const a in o) el.setAttribute(a, o[a]); trOrig.delete(el); } }
  setLang(l); render();
}
const autoLang = () => (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase()).find(x => LOCALE[x]) || 'en';
const dateFmt = (iso, opt = {weekday:'short', day:'numeric', month:'short'}) => { const d = new Date(iso + 'T12:00'); return iso && !isNaN(d) ? d.toLocaleDateString(LOCALE[LANG], opt) : ''; };

// ---------- elementi dello spoglio: colori dei fogli di spoglio classici ----------
const CATS = [['cast','Cast','#e5484d'], ['extras','Comparse','#46a758'], ['stunts','Stunt','#f76b15'], ['sfx','Effetti speciali','#3e8ed0'],
  ['props','Oggetti di scena','#8e4ec6'], ['set','Arredo scena','#b48ee0'], ['vehicles','Veicoli','#e93d82'], ['animals','Animali','#d6409f'],
  ['costumes','Costumi','#12a594'], ['makeup','Trucco e capelli','#e8b13a'], ['sound','Suono e musica','#a07553'], ['equip','Attrezzatura speciale','#8b8d98']];
const IE = ['INT', 'EST', 'INT/EST'];
const DN = ['GIORNO', 'NOTTE', 'ALBA', 'TRAMONTO', 'MATTINA', 'SERA'];
const tone = s => /NOTTE|SERA/.test(s.dn) ? 'n' : /ALBA|TRAMONTO/.test(s.dn) ? 'm' : 'd';
const kind = s => (s.ie === 'INT' ? 'i' : 'e') + tone(s); // colore della striscia: int/est × giorno/notte/alba-tramonto

// ---------- copione → scene ----------
// intestazioni tipo «12. INT. CUCINA – GIORNO»; personaggi = nomi in maiuscolo sopra le battute (senza V.O., O.S., CONT'D)
function parseScript(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const re = /^\s*(?:(?:SC(?:ENA)?\.?\s*)?(\d+[A-Za-z]?)[.)\s-]+)?\s*(INT\.?\s*\/\s*EST\.?|EST\.?\s*\/\s*INT\.?|INT\.?\s*\/\s*EXT\.?|I\/E\.?|INT\.?|EST\.?|EXT\.?)\s+(.+?)\s*$/i;
  const out = []; let cur = null, n = 0, dlg = false;
  for (const raw of lines) {
    const l = raw.trim(), m = raw.match(re);
    if (m && l.length < 120 && /^(INT|EST|EXT|I\/E)/i.test(m[2])) {
      if (cur) out.push(cur);
      let rest = m[3].replace(/\s+\d+[A-Za-z]?\s*$/, ''), dn = '';
      const dm = rest.match(/\s*[-–—.,]\s*(GIORNO|NOTTE|ALBA|TRAMONTO|SERA|MATTINA|POMERIGGIO|DAY|NIGHT|DAWN|DUSK|MORNING|EVENING|CONTINUOUS)\b.*$/i);
      if (dm) { dn = dm[1].toUpperCase(); rest = rest.slice(0, dm.index); }
      dn = {DAY:'GIORNO', NIGHT:'NOTTE', DAWN:'ALBA', DUSK:'TRAMONTO', MORNING:'MATTINA', EVENING:'SERA', POMERIGGIO:'GIORNO', CONTINUOUS:'GIORNO'}[dn] || dn || 'GIORNO';
      const ieRaw = m[2].toUpperCase().replace(/\s|\./g, '');
      n = m[1] ? (parseInt(m[1]) || n + 1) : n + 1;
      cur = {num:m[1] ? m[1].toUpperCase() : String(n), ie:ieRaw.includes('/') ? 'INT/EST' : ieRaw.startsWith('INT') ? 'INT' : 'EST', dn,
        set:rest.trim().replace(/[\s.\-–—]+$/, ''), lines:0, desc:'', cast:[], text:[l]};
      dlg = false; continue;
    }
    if (!cur) continue;
    cur.text.push(raw.replace(/\s+$/, ''));
    if (!l) { dlg = false; continue; }
    cur.lines++;
    if (!dlg && l.length < 40 && l === l.toUpperCase() && /\p{Lu}/u.test(l) && !/[.!?:;]$/.test(l) && !/^(STACCO|DISSOLVENZA|TAGLIO|FINE|NERO|CUT|FADE|DISSOLVE)\b/.test(l)) {
      const who = l.replace(/\s*\([^)]*\)\s*$/, '').replace(/\s*\^$/, '').trim(); // via «(V.O.)», «(CONT'D)» e il ^ dei dialoghi doppi Fountain
      if (who && !cur.cast.includes(who)) cur.cast.push(who);
      dlg = true;
    } else if (!dlg && !cur.desc) cur.desc = l.slice(0, 200);
  }
  if (cur) out.push(cur);
  return out.map(s => ({id:uid(), num:s.num, ie:s.ie, dn:s.dn, set:s.set, loc:'', pg:Math.max(1, Math.round(s.lines / 6.9)), est:null, desc:s.desc, notes:'', done:false,
    el:Object.fromEntries(CATS.map(([k]) => [k, k === 'cast' ? s.cast : []])), text:s.text.join('\n').trim()}));
}
// Final Draft (.fdx) → testo con le stesse regole: righe vuote prima di intestazioni, azioni e personaggi
function fdxToText(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  return $$('Content > Paragraph', doc).map(p => {
    const t = $$('Text', p).map(x => x.textContent).join(''), ty = p.getAttribute('Type');
    return ty === 'Character' ? '\n' + t.toUpperCase() : /Dialogue|Parenthetical/.test(ty) ? t : '\n' + t;
  }).join('\n');
}
// PDF → testo impaginato come il copione: le righe si ricompongono dalla y dei pezzi di testo, il rientro dalla x (in caratteri Courier),
// una riga vuota dove fra due righe c'è più spazio del normale. Via numeri di pagina, CONTINUED/(MORE) e simili di testate e piedi.
// pages = [[{str, x, y, w, h}]] come li dà pdf.js (y dal basso)
const PDF_NOISE = /^(?:\(?(?:CONTINUED|CONTINUES|CONTINUA|SEGUE|MORE|CONT'D|CONT\.)\)?:?(?:\s*\(\d+\))?|(?:PAG(?:E|INA|\.)?\s*)?[-–]?\s*\d{1,4}[A-Z]?\s*[-–]?(?:\s*\/\s*\d+)?\.?)$/i;
const median = a => { a = a.filter(v => v > 0).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
function pdfText(pages) {
  const all = pages.flat().filter(i => i.str.trim());
  if (all.reduce((n, i) => n + i.str.trim().length, 0) < 20 * pages.length) throw new Error('notext'); // una scansione: nessun testo da leggere (niente OCR)
  const cw = median(all.filter(i => i.str.length > 3).map(i => i.w / i.str.length)) || 7.2, fh = median(all.map(i => i.h)) || 12;
  const pls = pages.map(items => {
    const ls = [];
    items.filter(i => i.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x).forEach(i => {
      const l = ls.at(-1);
      if (l && Math.abs(l.y - i.y) < fh * 0.4) l.it.push(i); else ls.push({y:i.y, it:[i]});
    });
    return ls.map(l => {
      l.it.sort((a, b) => a.x - b.x); let s = '', end = null;
      for (const i of l.it) { const gap = end == null ? 0 : i.x - end; s += (gap > cw * 0.3 ? ' '.repeat(Math.max(1, Math.round(gap / cw))) : '') + i.str; end = i.x + i.w; }
      return {y:l.y, x:l.it[0].x, s:s.replace(/\s+$/, '')};
    }).filter(l => !PDF_NOISE.test(l.s.trim().replace(/^\d+[A-Z]?\s+(?=\D)|(?<=\D)\s+\d+[A-Z]?$/g, ''))); // anche «12 CONTINUED: 12»
  });
  const left = Math.min(...pls.flat().map(l => l.x));
  return pls.map(ls => ls.map((l, k) => (k && ls[k - 1].y - l.y > fh * 1.6 ? '\n' : '') + ' '.repeat(Math.max(0, Math.round((l.x - left) / cw))) + l.s).join('\n')).join('\n\n');
}
// pdf.js si carica solo qui, al primo PDF (poi resta nella cache del service worker per l'uso offline)
async function pdfToText(file) {
  const pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', location.href).href;
  const task = pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}), pages = [];
  try {
    const doc = await task.promise;
    for (let n = 1; n <= doc.numPages; n++) pages.push((await (await doc.getPage(n)).getTextContent()).items.filter(i => i.str != null)
      .map(i => ({str:i.str, x:i.transform[4], y:i.transform[5], w:i.width, h:Math.hypot(i.transform[2], i.transform[3]) || i.height})));
  } finally { task.destroy(); }
  return pdfText(pages);
}

// ---------- revisioni del copione: colori nell'ordine standard; la 0 è il copione bianco originale ----------
const REV = [['Bianca','#f3efe6'], ['Blu','#7fb2ee'], ['Rosa','#ee7fb0'], ['Gialla','#f2cc3a'], ['Verde','#7ccf6a'], ['Oro','#daa520'], ['Camoscio','#e6cf9c'], ['Salmone','#f59a82'], ['Ciliegia','#de4a64']];
const revCol = n => REV[n % 9][1];
// shortcut: dopo la «Tripla» il prefisso è «4×» e non si traduce; da rivedere se un copione arriva a 27 revisioni
const revName = n => { const c = Math.floor(n / 9), k = REV[n % 9][0]; return c ? `${['', 'Doppia', 'Tripla'][c] || c + 1 + '×'} ${k}` : k; };
// il copione nuovo contro le scene attuali: prima lo stesso numero, poi l'intestazione più simile. Cast tolto solo se veniva dal copione (non quello aggiunto a mano)
const body = t => String(t || '').split('\n').slice(1).join(' ').replace(/\s+/g, ' ').trim();
const words = s => new Set(`${s.ie} ${s.set} ${s.dn}`.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));
const headSim = (a, b) => { const x = words(a), y = words(b); let k = 0; x.forEach(w => { if (y.has(w)) k++; }); return 2 * k / (x.size + y.size || 1); };
function diffScenes(old, neu) {
  const pair = new Map(), byNum = new Map(old.map(s => [norm(s.num), s]));
  neu.forEach(n => { const o = byNum.get(norm(n.num)); if (o) { pair.set(n, o); byNum.delete(norm(n.num)); } });
  const used = new Set(pair.values()), freeO = old.filter(o => !used.has(o));
  neu.filter(n => !pair.has(n)).flatMap(n => freeO.map(o => [headSim(n, o), n, o])).filter(x => x[0] >= 0.6).sort((a, b) => b[0] - a[0])
    .forEach(([, n, o]) => { if (!pair.has(n) && !used.has(o)) { pair.set(n, o); used.add(o); } });
  const d = {changed:[], same:0, added:neu.filter(n => !pair.has(n)), omitted:old.filter(o => !used.has(o) && !o.omit)};
  pair.forEach((o, n) => {
    const was = o.text ? parseScript(o.text)[0] : null, h = was || o, wc = was?.el.cast || [];
    const plus = n.el.cast.filter(c => !wc.includes(c) && !o.el.cast.includes(c)), minus = wc.filter(c => !n.el.cast.includes(c) && o.el.cast.includes(c)), what = [];
    if (o.omit) what.push(['Ripristinata']);
    if (norm(o.num) !== norm(n.num)) what.push(['Numero', `${o.num} → ${n.num}`]);
    if (h.ie !== n.ie || h.set !== n.set || h.dn !== n.dn) what.push(['Intestazione']);
    if (body(o.text) !== body(n.text)) what.push(['Testo']);
    if (plus.length || minus.length) what.push(['Cast', [...plus.map(c => '+ ' + c), ...minus.map(c => '− ' + c)].join(', ')]);
    if (what.length) d.changed.push({o, n, what, plus, minus, was}); else d.same++;
  });
  return d;
}
// applica: le scene cambiate prendono testo e intestazione nuovi e tengono spoglio e posto nel piano; le nuove si aggiungono; le omesse restano, segnate
function applyRev(p, d, date, txt) {
  const r = (p.revs ||= []).length + 1;
  d.changed.forEach(({o, n, plus, minus, was}) => {
    Object.assign(o, {num:n.num, ie:n.ie, set:n.set, dn:n.dn, text:n.text, rev:r}); delete o.omit;
    if (!was || o.pg === was.pg) o.pg = n.pg; // pagine e sinossi cambiate a mano restano
    if (!o.desc || o.desc === was?.desc) o.desc = n.desc;
    o.el.cast = [...o.el.cast.filter(c => !minus.includes(c)), ...plus];
  });
  d.omitted.forEach(o => { o.omit = true; o.rev = r; });
  d.added.forEach(n => { n.rev = r; p.scenes.push(n); });
  p.revs.push({n:r, date, changed:d.changed.length, added:d.added.length, omitted:d.omitted.length});
  p.script = txt;
  return p;
}
// self-check (gira anche in node: tutto quel che serve sta sopra «stato»): stesso numero, numero cambiato ma stessa intestazione, omessa, nuova, cast a mano che resta
console.assert((() => {
  const a = parseScript('1. INT. CUCINA - GIORNO\n\nRosa cucina.\n\nROSA\nCiao.\n\n2. EST. CORTILE - GIORNO\n\nPiove.\n\n3. INT. AUTO - NOTTE\n\nSilenzio.\n\n5. INT. CASA - NOTTE\n\nBuio.');
  a[0].el.props.push('Pentola'); a[1].el.cast.push('LUCA');
  const b = parseScript('1. INT. CUCINA - GIORNO\n\nRosa cucina.\n\nLUCA\nCiao.\n\n2B. EST. CORTILE - GIORNO\n\nPiove.\n\n4. EST. ORTO - ALBA\n\nNebbia.\n\n5. INT. CASA - NOTTE\n\nBuio.');
  const d = diffScenes(a, b), [c1, c2] = d.changed, w = c => c.what.map(x => x.join(':')).join('|');
  const ok = d.same === 1 && d.changed.length === 2 && c1.o === a[0] && w(c1) === 'Testo|Cast:+ LUCA, − ROSA' && c2.o === a[1] && w(c2) === 'Numero:2 → 2B'
    && d.omitted.length === 1 && d.omitted[0] === a[2] && d.added.length === 1 && d.added[0].num === '4' && !diffScenes(a, parseScript(a.map(s => s.text).join('\n\n'))).changed.length;
  const p = applyRev({scenes:a}, d, '2026-12-07', '');
  return ok && p.scenes.length === 5 && a[0].el.cast.join() === 'LUCA' && a[0].el.props.join() === 'Pentola' && a[0].rev === 1 && a[1].num === '2B' && a[1].el.cast.join() === 'LUCA'
    && a[2].omit && !a[3].rev && p.revs[0].added === 1 && diffScenes(a, b).changed.length === 0 && !diffScenes(a, b).omitted.length
    && revName(1) === 'Blu' && revName(8) === 'Ciliegia' && revName(9) === 'Doppia Bianca' && revName(19) === 'Tripla Blu';
})(), 'spoglio revision self-check failed');

// ---------- stato ----------
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S || !S.projects) S = {cur:null, projects:{}};
const P = () => S.projects[S.cur];
function fixP(p) {
  p.scenes ||= []; p.days ||= []; p.pool ||= []; p.revs ||= []; p.cast ||= {}; p.mpp ||= 60; p.start ||= '08:00';
  p.scenes.forEach(s => { s.el = Object.fromEntries(CATS.map(([k]) => [k, s.el?.[k] || []])); });
  p.days.forEach(d => { d.ids ||= []; d.id ||= uid(); });
  return tidy(p);
}
// ogni scena sta in una sola giornata oppure fra quelle da programmare; il cast prende un numero (il protagonista è l'1)
function tidy(p) {
  const ids = new Set(p.scenes.map(s => s.id)), used = new Set();
  p.days.forEach(d => { d.ids = d.ids.filter(i => ids.has(i) && !used.has(i) && used.add(i)); });
  p.pool = p.pool.filter(i => ids.has(i) && !used.has(i));
  const inPool = new Set(p.pool);
  p.scenes.forEach(s => { if (!used.has(s.id) && !inPool.has(s.id)) p.pool.push(s.id); });
  const cnt = castCount(p);
  let next = Math.max(0, ...Object.values(p.cast).map(c => c.id)) + 1;
  Object.keys(cnt).filter(n => !p.cast[n]).sort((a, b) => cnt[b] - cnt[a] || natCmp(a, b)).forEach(n => { p.cast[n] = {id:next++, actor:'', tel:''}; });
  return p;
}
const castCount = p => { const c = {}; p.scenes.forEach(s => s.el.cast.forEach(n => { c[n] = (c[n] || 0) + 1; })); return c; };
const cid = (p, n) => p.cast[n]?.id ?? '?';
const castIds = (p, list) => [...new Set(list)].map(n => cid(p, n)).sort((a, b) => a - b).join(', ');
const est = (p, s) => s.est != null && s.est !== '' ? Math.max(1, +s.est) : Math.max(5, Math.round(s.pg / 8 * p.mpp)); // minuti
const byId = p => Object.fromEntries(p.scenes.map(s => [s.id, s]));
const sorted = p => [...p.scenes].sort((a, b) => natCmp(a.num, b.num));
const head = s => `${s.ie}. ${s.set} – ${s.dn}`;
const revMark = n => n ? `<i class="rv" style="--r:${revCol(n)}">${esc(tr(revName(n)))}</i>` : '';
const marks = s => (s.omit ? `<i class="rv" style="--r:var(--mute)">${esc(tr('OMESSA'))}</i>` : '') + revMark(s.rev);
const strike = (s, h) => s.omit ? `<s>${h}</s>` : h;
let revOnly = false; // filtro dell'elenco: solo le scene cambiate nell'ultima revisione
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
  const p = JSON.parse(hist.pop()); S.projects[p.id] = p; S.cur = p.id; lastSnap = 0; save();
  if ($('#dlg').open) { curScene = null; $('#dlg').close(); }
  render(); $('#undo').disabled = !hist.length; toast(tr('Modifica annullata'));
}
const mut = fn => { snap(); fn(P()); tidy(P()); save(); render(); };

// ---------- schermate ----------
function go(screen, tab) {
  if (screen === 'proj' && !P()) screen = 'home';
  document.body.dataset.screen = screen;
  if (tab) document.body.dataset.tab = tab;
  sessionStorage.setItem('sp.screen', screen); sessionStorage.setItem('sp.tab', document.body.dataset.tab);
  render(); $('main .screen:not([hidden])')?.scrollTo(0, 0);
}
function render() {
  const sc = document.body.dataset.screen, tab = document.body.dataset.tab, p = P();
  $('#ttl').textContent = sc === 'proj' ? p.title : 'Breakdown';
  $$('.tabs [data-v]').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === tab));
  $$('main .screen').forEach(s => { s.hidden = sc !== 'proj' || s.id !== tab; });
  if (sc === 'home') return renderHome();
  if (tab === 'scene') renderScenes(); else if (tab === 'piano') renderBoard(); else renderReport();
}

// ---------- home ----------
function span(p) { const ds = p.days.map(d => d.date).filter(Boolean).sort(); return ds.length ? [...new Set([ds[0], ds.at(-1)])].map(d => dateFmt(d, {day:'numeric', month:'short'})).join(' → ') : ''; }
function renderHome() {
  const list = Object.values(S.projects).sort((a, b) => b.upd - a.upd);
  $('#plist').innerHTML = list.length ? list.map(p => {
    const pages = p.scenes.reduce((a, s) => a + s.pg, 0), plan = p.scenes.length - p.pool.length;
    return `<article class="proj"><button class="open" data-a="open" data-id="${p.id}"><span class="ver">${parts(`${p.scenes.length} scene`, `${fmtE(pages)} pag.`)}</span><h3 class="notr">${esc(p.title)}</h3>
      <span class="meta">${parts(`${p.days.length} giornate`, `${plan}/${p.scenes.length} in piano`, esc(span(p)))}</span></button>
      <div class="pops"><button data-a="pdup" data-id="${p.id}">Duplica</button><button data-a="pdel" data-id="${p.id}">Elimina</button></div></article>`;
  }).join('') : `<div class="empty"><p>Nessun progetto. Crea il primo incollando il copione, oppure guarda come funziona con un esempio.</p><div class="dbtns start"><button class="pri" data-a="newp">+ Nuovo progetto</button><button data-a="example">Apri l'esempio</button></div></div>`;
}

// ---------- spoglio: elenco scene ----------
const parts = (...a) => a.filter(Boolean).map(x => `<span>${x}</span>`).join(' · '); // un pezzo per nodo, così ogni pezzo si traduce da solo
const tags = (p, s) => CATS.map(([k, n, c]) => s.el[k].length ? `<i style="--c:${c}" title="${esc(n)}">${k === 'cast' ? esc(castIds(p, s.el.cast)) : s.el[k].length}</i>` : '').join('');
const full = s => CATS.filter(([k]) => s.el[k].length).map(([k, n, c]) => `<span><b style="color:${c}">${esc(n)}:</b> <span class="notr">${esc(s.el[k].join(', '))}</span></span>`).join('');
function renderScenes() {
  const p = P(), q = norm($('#sq').value);
  const last = p.revs.length; if (!last) revOnly = false;
  $('#revf').hidden = !last; $('#revf').setAttribute('aria-pressed', revOnly);
  const list = sorted(p).filter(s => (!revOnly || s.rev === last) && (!q || norm([s.num, head(s), s.loc, s.desc, s.notes, ...Object.values(s.el).flat()].join(' ')).includes(q)));
  const done = p.scenes.filter(s => s.done).length;
  $('#sprog').innerHTML = p.scenes.length ? parts(`${done}/${p.scenes.length} scene spogliate`, `${fmtE(p.scenes.reduce((a, s) => a + s.pg, 0))} pagine`) : '';
  $('#slist').innerHTML = list.map(s => `<button class="scn k-${kind(s)}${s.omit ? ' om' : ''}" data-a="scene" data-id="${s.id}"><b class="n">${esc(s.num)}</b>
    <span class="b"><span class="h notr">${marks(s)}${strike(s, esc(head(s)))}${s.loc ? ` <small>· ${esc(s.loc)}</small>` : ''}</span><span class="d notr">${esc(s.desc)}</span><span class="tags">${tags(p, s)}</span><span class="full">${full(s)}</span></span>
    <span class="pg">${fmtE(s.pg)}</span><span class="ok" title="Spoglio completato">${s.done ? '✓' : ''}</span></button>`).join('')
    || `<div class="empty"><p>${p.scenes.length ? 'Nessuna scena trovata.' : 'Nessuna scena. Importa il copione: ogni intestazione INT./EST. diventa una scena, con i personaggi che parlano già nel cast.'}</p>${p.scenes.length ? '' : '<div class="dbtns start"><button class="pri" data-a="import">Importa copione</button><button data-a="addscene">+ Scena</button></div>'}</div>`;
}

// ---------- scheda della scena ----------
let curScene = null;
const scene = () => P()?.scenes.find(s => s.id === curScene);
function sceneDlg(id, focus) {
  const p = P(), s = p.scenes.find(x => x.id === id); if (!s) return;
  curScene = id;
  const opts = (list, v) => list.map(x => `<option value="${x}"${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
  const uniq = k => [...new Set(p.scenes.flatMap(x => x.el[k]))].sort(natCmp);
  const locs = [...new Set(p.scenes.map(x => x.loc).filter(Boolean))];
  dialog(`<div class="dh"><h2>Scena <input data-f="num" class="numi notr" value="${esc(s.num)}" aria-label="Numero scena"></h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="g3"><label>Int./Est.<select data-f="ie">${opts(IE, s.ie)}</select></label><label class="w2">Set<input data-f="set" class="notr" value="${esc(s.set)}" placeholder="CUCINA DELLA NONNA"></label></div>
    <div class="g3"><label>Momento<select data-f="dn">${opts(DN, s.dn)}</select></label><label class="w2">Location reale<input data-f="loc" class="notr" list="dl-loc" value="${esc(s.loc)}" placeholder="Via, casa, luogo delle riprese"></label></div>
    <div class="g3"><label>Pagine<input data-f="pg" inputmode="decimal" value="${esc(fmtE(s.pg))}" placeholder="1 3/8"></label><label>Durata stimata (min)<input data-f="est" type="number" min="1" step="5" value="${s.est ?? ''}" placeholder="${est(p, {...s, est:null})}"></label><label class="ck"><input type="checkbox" data-f="done"${s.done ? ' checked' : ''}> Spoglio completato</label></div>
    <label>Sinossi<textarea data-f="desc" rows="2" placeholder="Cosa succede, in una riga">${esc(s.desc)}</textarea></label>
    <div class="cats">${CATS.map(([k, n, c]) => `<div class="cat" data-cat="${k}" style="--c:${c}"><span class="cl">${esc(n)}</span><div class="chips">${s.el[k].map((v, i) => `<span class="chip"><span class="notr">${k === 'cast' ? `<b>${cid(p, v)}</b> ` : ''}${esc(v)}</span><button data-a="chipx" data-k="${k}" data-i="${i}" aria-label="Togli ${esc(v)}">✕</button></span>`).join('')}<input list="dl-${k}" class="notr" placeholder="+ aggiungi" aria-label="Aggiungi a ${esc(n)}"></div><datalist id="dl-${k}">${uniq(k).filter(v => !s.el[k].includes(v)).map(v => `<option value="${esc(v)}">`).join('')}</datalist></div>`).join('')}</div>
    <datalist id="dl-loc">${locs.map(v => `<option value="${esc(v)}">`).join('')}</datalist>
    <label>Note di produzione<textarea data-f="notes" rows="2" placeholder="Permessi, orari, rischi, cose da ricordare">${esc(s.notes)}</textarea></label>
    ${s.text ? `<details class="sct"><summary>Testo della scena</summary><pre>${esc(s.text)}</pre></details>` : ''}
    <div class="dbtns"><button data-a="sdel" class="dl">Elimina scena</button><span class="sp"></span><button data-a="snav" data-d="-1" aria-label="Scena precedente">←</button><button data-a="snav" data-d="1" aria-label="Scena successiva">→</button><button class="pri" data-a="close">Fatto</button></div>`, 'big');
  if (focus) $(`#dlg [data-cat="${focus}"] input`)?.focus();
}
function addEl(k, v) {
  const s = scene(); v = String(v || '').trim().replace(/\s+/g, ' '); if (!s || !v) return;
  if (k === 'cast') v = v.toUpperCase();
  if (!s.el[k].some(x => norm(x) === norm(v))) { snap(); s.el[k].push(v); tidy(P()); save(); }
  if ($('#dlg').open) sceneDlg(s.id, k); // chiusa con Esc: il testo scritto resta, la scheda non si riapre
}
// rinomina un elemento in tutte le scene; se il nuovo nome c'è già, li unisce (es. «ROSA» dentro «NONNA ROSA»)
function renameEl(k, from, to) {
  const p = P(); to = k === 'cast' ? to.trim().toUpperCase() : to.trim();
  if (!to || to === from) return render();
  snap();
  p.scenes.forEach(s => { const i = s.el[k].indexOf(from); if (i < 0) return; s.el[k].splice(i, 1); if (!s.el[k].includes(to)) s.el[k].splice(i, 0, to); });
  if (k === 'cast' && p.cast[from]) { if (!p.cast[to]) p.cast[to] = p.cast[from]; delete p.cast[from]; }
  tidy(p); save(); render(); toast(tr('Rinominato in tutte le scene'));
}

// ---------- piano di lavorazione ----------
// attori non disponibili: p.cast[n].off = [{from, to}] in AAAA-MM-GG. Una scena con un loro personaggio in quella data è un avviso, mai un blocco
const offOn = (p, n, date) => isoDay(date) && (p.cast[n]?.off || []).some(r => isoDay(r.from) && date >= r.from && date <= (r.to > r.from ? r.to : r.from));
const clash = (p, d, s) => d ? s.el.cast.filter(n => offOn(p, n, d.date)) : [];
const offTxt = (p, n) => (p.cast[n]?.off || []).filter(r => isoDay(r.from)).map(r => [r.from, r.to > r.from ? r.to : ''].filter(Boolean).map(x => dateFmt(x, {day:'numeric', month:'short'})).join('–')).join(', ');
function dayStats(p, d) {
  const B = byId(p), sc = d.ids.map(i => B[i]).filter(s => s && !s.omit), start = mins(d.start || p.start); // le omesse restano nella giornata ma non contano
  const total = sc.reduce((a, s) => a + est(p, s), 0);
  return {sc, start, end:start + total, total, pages:sc.reduce((a, s) => a + s.pg, 0), cast:castIds(p, sc.flatMap(s => s.el.cast))};
}
const strip = (p, s, t, d) => { const cx = s.omit ? [] : clash(p, d, s), rv = d && s.rev && s.rev === p.revs.length; // in giornata e cambiata nell'ultima revisione: avviso
  return `<div class="strip k-${kind(s)}${cx.length ? ' cx' : ''}${rv ? ' rvw' : ''}${s.omit ? ' om' : ''}" data-id="${s.id}" data-a="scene"><span class="hd" title="Trascina" aria-hidden="true">⠿</span><span class="t">${t || ''}</span><b class="n notr">${esc(s.num)}</b><span class="ie">${esc(s.ie)}</span>
  <span class="st notr">${marks(s)}${strike(s, esc(s.set))}${s.desc ? `<small>${esc(s.desc)}</small>` : ''}</span><span class="dn">${esc(s.dn)}</span><span class="pg">${fmtE(s.pg)}</span><span class="cs" title="${cx.length ? `Non disponibile in questa data: ${esc(castIds(p, cx))}` : 'Cast'}">${cx.length ? '⚠ ' : ''}${esc(castIds(p, s.el.cast))}</span>
  <button class="mv" data-a="strip" data-id="${s.id}" aria-label="Sposta la scena ${esc(s.num)}">⋯</button></div>`; };
function renderBoard() {
  const p = P(), B = byId(p);
  const days = p.days.map((d, i) => {
    const x = dayStats(p, d), all = d.ids.map(i => B[i]).filter(Boolean), rv = p.revs.length ? all.filter(s => s.rev === p.revs.length) : []; let t = x.start;
    const long = x.total > 10 * 60, cx = [...new Set(x.sc.flatMap(s => clash(p, d, s)))].sort((a, b) => cid(p, a) - cid(p, b));
    return `<section class="day" data-day="${d.id}"><header class="dhd"><div><h3>Giorno ${i + 1} <small>${esc(dateFmt(d.date))}</small></h3>
      <p><span>${x.sc.length} scene</span> · <span>${fmtE(x.pages)} pag.</span> · <span class="${long ? 'warn' : ''}" title="${long ? 'Più di 10 ore stimate' : ''}">${hhmm(x.start)}–${hhmm(x.end)} (${dur(x.total)})</span>${x.cast ? ` · <span>cast ${esc(x.cast)}</span>` : ''}${d.note ? ` · <span class="notr">${esc(d.note)}</span>` : ''}</p>
      ${rv.length ? `<p class="cxw" role="note"><b aria-hidden="true">⚠</b> <span>Cambiate nell'ultima revisione</span>: <span class="notr">${esc(rv.map(s => s.num).join(', '))}</span></p>` : ''}
      ${cx.length ? `<p class="cxw" role="note"><b aria-hidden="true">⚠</b> <span>Non disponibile in questa data</span>: <span class="notr">${cx.map(n => esc(`${cid(p, n)} ${n}${p.cast[n].actor ? ` (${p.cast[n].actor})` : ''}`)).join(', ')}</span></p>` : ''}</div>
      <div class="row"><button data-a="dayedit" data-day="${d.id}">Modifica</button><button data-a="daycs" data-day="${d.id}" title="Crea il foglio di convocazione di questa giornata">Call Sheet</button></div></header>
      <div class="slist" data-day="${d.id}">${all.map(s => { const h = strip(p, s, s.omit ? '' : hhmm(t), d); if (!s.omit) t += est(p, s); return h; }).join('') || '<p class="drop">Trascina qui le scene</p>'}</div></section>`;
  }).join('');
  const pool = p.pool.map(i => B[i]).filter(Boolean);
  $('#board').innerHTML = (p.days.length ? days : '<div class="empty"><p>Nessuna giornata. Aggiungine una e trascina le scene dentro.</p></div>') +
    `<section class="day pool" data-day="pool"><header class="dhd"><div><h3>Da programmare</h3><p>${parts(`${pool.length} scene`, `${fmtE(pool.reduce((a, s) => a + s.pg, 0))} pag.`)}</p></div>
    <div class="row">${pool.length > 1 ? '<button data-a="sortpool" title="Raggruppa per location, set, interno/esterno e momento">Ordina per set</button>' : ''}</div></header>
    <div class="slist" data-day="pool">${pool.map(s => strip(p, s)).join('') || '<p class="drop">Tutte le scene sono in piano.</p>'}</div></section>`;
}
// trascinamento con il dito o il mouse dalla maniglia ⠿ (gli eventi pointer valgono per entrambi; il drag&drop HTML non va sul telefono)
let drag = null, justDragged = 0;
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('.strip .hd'); if (!h || e.button > 0) return;
  e.preventDefault();
  const el = h.parentElement, r = el.getBoundingClientRect(), g = el.cloneNode(true);
  g.classList.add('ghost'); Object.assign(g.style, {width:r.width + 'px', left:r.left + 'px', top:r.top + 'px'});
  document.body.append(g); el.classList.add('ph');
  drag = {el, g, dy:e.clientY - r.top, x:e.clientX, y:e.clientY, moved:false};
  h.setPointerCapture(e.pointerId); requestAnimationFrame(tick);
});
document.addEventListener('pointermove', e => { if (!drag) return; drag.x = e.clientX; drag.y = e.clientY; drag.moved = true; place(); });
function place() {
  const {el, g, x, y} = drag;
  g.style.top = (y - drag.dy) + 'px';
  const under = document.elementFromPoint(x, y), list = under?.closest('.slist') || under?.closest('.day')?.querySelector('.slist');
  if (!list) return;
  const after = $$('.strip:not(.ph)', list).find(s => { const r = s.getBoundingClientRect(); return y < r.top + r.height / 2; });
  after ? list.insertBefore(el, after) : list.append(el);
}
function tick() { // scorre la pagina quando la striscia arriva al bordo
  if (!drag) return;
  const sc = $('#piano'), r = sc.getBoundingClientRect(), v = drag.y < r.top + 70 ? -14 : drag.y > r.bottom - 70 ? 14 : 0;
  if (v) { sc.scrollTop += v; place(); }
  requestAnimationFrame(tick);
}
function endDrag() {
  if (!drag) return;
  const {el, g, moved} = drag; drag = null; g.remove(); el.classList.remove('ph');
  if (!moved) return;
  justDragged = Date.now();
  mut(p => $$('#board .slist').forEach(l => { const ids = $$('.strip', l).map(s => s.dataset.id); if (l.dataset.day === 'pool') p.pool = ids; else p.days.find(d => d.id === l.dataset.day).ids = ids; }));
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
const where = (p, id) => p.days.find(d => d.ids.includes(id))?.id || 'pool';
const listOf = (p, w) => w === 'pool' ? p.pool : p.days.find(d => d.id === w).ids;
function stripDlg(id) {
  const p = P(), s = p.scenes.find(x => x.id === id), w = where(p, id);
  dialog(`<div class="dh"><h2>Scena <span class="notr">${esc(s.num)}</span></h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div><p class="hint notr">${esc(head(s))}</p>
    <p class="lbl">Sposta in</p><div class="mvl">${p.days.map((d, i) => `<button data-a="moveto" data-id="${id}" data-day="${d.id}"${d.id === w ? ' aria-current="true"' : ''}>Giorno ${i + 1} <small>${esc(dateFmt(d.date))}</small></button>`).join('')}
    <button data-a="moveto" data-id="${id}" data-day="pool"${w === 'pool' ? ' aria-current="true"' : ''}>Da programmare</button></div>
    <div class="dbtns"><button data-a="mvstep" data-id="${id}" data-d="-1">↑ Prima</button><button data-a="mvstep" data-id="${id}" data-d="1">↓ Dopo</button><span class="sp"></span><button data-a="scene" data-id="${id}">Apri la scheda</button></div>`);
}
function dayDlg(id) {
  const p = P(), i = p.days.findIndex(d => d.id === id), d = p.days[i];
  dialog(`<div class="dh"><h2>Giorno ${i + 1}</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="g3"><label>Data<input type="date" data-df="date" value="${esc(d.date)}"></label><label>Inizio riprese<input type="time" data-df="start" value="${esc(d.start || p.start)}"></label></div>
    <label>Nota della giornata<input data-df="note" class="notr" value="${esc(d.note)}" placeholder="Es. cambio location a pranzo"></label>
    <div class="dbtns"><button data-a="daydel" data-day="${id}" class="dl">Elimina giornata</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`);
}

// anteprima della revisione: conteggi e scena per scena cosa cambia, prima di applicare
let pendRev = null;
function revDlg(txt) {
  const p = P(), d = diffScenes(p.scenes, parseScript(txt));
  if (!d.changed.length && !d.added.length && !d.omitted.length) return toast(tr('Nessuna differenza dalle scene attuali'));
  pendRev = {txt};
  const row = (cls, num, set, what) => `<li class="${cls}"><b class="notr">${esc(num)}</b> <span class="notr">${esc(set)}</span> · ${what}</li>`;
  const what = c => c.what.map(([k, v]) => `<span>${esc(k)}</span>${v ? `: <span class="notr">${esc(v)}</span>` : ''}`).join(', ');
  dialog(`<div class="dh"><h2>${revMark(p.revs.length + 1)}Nuova revisione</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="g3"><label>Data della revisione<input type="date" id="revd" value="${new Date().toLocaleDateString('sv')}"></label></div>
    <p class="prog">${parts(`Cambiate: ${d.changed.length}`, `Nuove: ${d.added.length}`, `Omesse: ${d.omitted.length}`, `Invariate: ${d.same}`)}</p>
    <ul class="revl">${d.changed.map(c => row('ch', c.n.num, c.n.set, what(c))).join('')}${d.added.map(n => row('nw', n.num, n.set, '<span>Nuova</span>')).join('')}${d.omitted.map(o => row('om', o.num, o.set, '<span>Omessa</span>')).join('')}</ul>
    <p class="hint">Le scene cambiate tengono il loro spoglio e il posto nel piano; le nuove vanno fra quelle da programmare; le omesse restano dove sono, segnate OMESSA. Puoi annullare.</p>
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="revdo">Applica revisione</button></div>`, 'big');
}

let curCast = null;
function offDlg(n) {
  const p = P(), c = p.cast[n]; curCast = n; c.off ||= [];
  dialog(`<div class="dh"><h2>Non disponibile</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p class="hint notr">${esc(`${c.id} ${n}${c.actor ? ` · ${c.actor}` : ''}`)}</p>
    <p class="hint">Giorni in cui l'attore non può girare. Nel piano le giornate con le sue scene in quelle date si segnano con ⚠, ma puoi spostarle lo stesso.</p>
    ${c.off.map((r, i) => `<div class="g3 offr"><label>Dal<input type="date" data-of="from" data-i="${i}" value="${esc(r.from)}"></label><label>Al<input type="date" data-of="to" data-i="${i}" value="${esc(r.to)}"></label><button data-a="offdel" data-i="${i}" class="x" aria-label="Togli il periodo">✕</button></div>`).join('')}
    <div class="dbtns"><button data-a="offadd">+ Periodo</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`);
}

// ---------- report: day out of days e liste degli elementi ----------
function renderReport() {
  const p = P(), B = byId(p), dayOf = {};
  p.days.forEach((d, i) => d.ids.forEach(id => { dayOf[id] = i; }));
  const pages = p.scenes.reduce((a, s) => a + s.pg, 0), planned = p.scenes.length - p.pool.length;
  const cnt = castCount(p), cast = Object.keys(cnt).sort((a, b) => cid(p, a) - cid(p, b));
  const work = n => new Set(p.scenes.filter(s => s.el.cast.includes(n) && !s.omit && dayOf[s.id] != null).map(s => dayOf[s.id]));
  const code = (w, i) => { if (!w.size) return ''; const f = Math.min(...w), l = Math.max(...w); return !w.has(i) ? (i > f && i < l ? 'H' : '') : f === l ? 'SWF' : i === f ? 'SW' : i === l ? 'WF' : 'W'; };
  const scNums = list => list.map(s => s.num).sort(natCmp).join(', ');
  const dayNums = list => [...new Set(list.map(s => dayOf[s.id]).filter(x => x != null))].sort((a, b) => a - b).map(i => i + 1).join(', ');
  const stat = (v, l) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  const sets = {};
  p.scenes.forEach(s => { const k = s.loc || s.set; (sets[k] ||= []).push(s); });
  const elTable = (k, n, c) => {
    const items = [...new Set(p.scenes.flatMap(s => s.el[k]))].sort(natCmp);
    return items.length ? `<h3><i style="--c:${c}"></i>${esc(n)} <small>${items.length}</small></h3><div class="tw"><table><thead><tr><th>Elemento</th><th>Scene</th><th>Giornate</th></tr></thead><tbody>${items.map(v => {
      const sc = p.scenes.filter(s => s.el[k].includes(v));
      return `<tr><td><input class="notr" data-ren="${k}" data-old="${esc(v)}" value="${esc(v)}" aria-label="Nome"></td><td class="notr">${esc(scNums(sc))}</td><td>${esc(dayNums(sc)) || '—'}</td></tr>`; }).join('')}</tbody></table></div>` : '';
  };
  $('#rep').innerHTML = `<div class="stats">${stat(p.scenes.length, 'scene')}${stat(fmtE(pages), 'pagine')}${stat(p.days.length, 'giornate')}${stat(`${planned}/${p.scenes.length}`, 'scene in piano')}${stat(p.days.length ? fmtE(Math.round(pages / p.days.length)) : '—', 'pagine al giorno')}${stat(cast.length, 'personaggi')}</div>
    <h3><i style="--c:${CATS[0][2]}"></i>Cast · day out of days</h3>
    <p class="hint"><span>SW primo giorno di lavoro · W lavoro · WF ultimo giorno · SWF un giorno solo · H in attesa fra due giornate (da pagare o tenere a disposizione). Rinomina un personaggio per unirlo a un altro.</span> <span>⚠ attore non disponibile in una giornata in cui lavora.</span></p>
    ${cast.length ? `<div class="tw"><table class="dood"><thead><tr><th>#</th><th>Personaggio</th><th>Attore / attrice</th><th>Telefono</th><th>Non disponibile</th><th>Scene</th>${p.days.map((d, i) => `<th title="${esc(dateFmt(d.date))}">${i + 1}</th>`).join('')}<th>Giorni</th></tr></thead><tbody>${cast.map(n => {
      const w = work(n), c = p.cast[n];
      return `<tr><td><b>${c.id}</b></td><td><input class="notr" data-ren="cast" data-old="${esc(n)}" value="${esc(n)}" aria-label="Personaggio"></td><td><input class="notr" data-cf="actor" data-n="${esc(n)}" value="${esc(c.actor)}" placeholder="Nome e cognome"></td><td><input class="notr" data-cf="tel" data-n="${esc(n)}" value="${esc(c.tel)}" inputmode="tel" placeholder="Telefono"></td><td><button class="offb" data-a="offdlg" data-n="${esc(n)}">${c.off?.length ? `<span class="notr">${esc(offTxt(p, n))}</span>` : '+ Date'}</button></td><td>${cnt[n]}</td>${p.days.map((d, i) => { const x = code(w, i), na = offOn(p, n, d.date);
        return `<td class="c-${x}${na ? (x.includes('W') ? ' cx' : ' na') : ''}"${na ? ' title="Non disponibile"' : ''}>${na && x.includes('W') ? '⚠' : ''}${x}</td>`; }).join('')}<td><b>${w.size}</b></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="hint">Nessun personaggio: aggiungili nella scheda delle scene.</p>'}
    ${p.scenes.length ? `<h3><i style="--c:#9aa0a6"></i>Set e location <small>${Object.keys(sets).length}</small></h3><div class="tw"><table><thead><tr><th>Location / set</th><th>Scene</th><th>Pagine</th><th>Giornate</th></tr></thead><tbody>${Object.entries(sets).sort((a, b) => natCmp(a[0], b[0])).map(([k, sc]) => `<tr><td class="notr">${esc(k)}</td><td class="notr">${esc(scNums(sc))}</td><td>${fmtE(sc.reduce((a, s) => a + s.pg, 0))}</td><td>${esc(dayNums(sc)) || '—'}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${CATS.slice(1).map(c => elTable(...c)).join('')}`;
}

// ---------- esporta: le tabelle del progetto per CinemaExport (../assets/export.js), intestazioni nella lingua scelta ----------
function tables(p = P()) {
  const B = byId(p), dayOf = {}, cnt = castCount(p), sets = {};
  p.days.forEach((d, i) => d.ids.forEach(id => { dayOf[id] = i + 1; }));
  p.scenes.forEach(s => { (sets[s.loc || s.set] ||= []).push(s); });
  const nums = list => list.map(s => s.num).sort(natCmp).join(', ');
  const days = list => [...new Set(list.map(s => dayOf[s.id]).filter(Boolean))].sort((a, b) => a - b).join(', ');
  const pages = list => fmtE(list.reduce((a, s) => a + s.pg, 0));
  const pool = p.pool.map(i => B[i]).filter(Boolean);
  return [
    {name:tr('Spoglio'), rows:[[tr('Scena'), tr('Int./Est.'), tr('Set'), tr('Momento'), tr('Location reale'), tr('Pagine'), tr('Durata stimata (min)'), tr('Sinossi'), ...CATS.map(([, n]) => tr(n)), tr('Note di produzione'), tr('Giorno')],
      ...sorted(p).map(s => [s.num, tr(s.ie), s.set, tr(s.dn), s.loc, fmtE(s.pg), est(p, s), s.desc, ...CATS.map(([k]) => s.el[k].join(', ')), s.notes, dayOf[s.id] ?? ''])]},
    {name:tr('Piano'), rows:[[tr('Giorno'), tr('Data'), tr('Inizio riprese'), tr('Fine riprese'), tr('Scene'), tr('Pagine'), tr('Cast'), tr('Nota della giornata')],
      ...p.days.map((d, i) => { const x = dayStats(p, d); return [i + 1, d.date || '', hhmm(x.start), hhmm(x.end), nums(x.sc), pages(x.sc), x.cast, d.note || '']; }),
      ...(pool.length ? [[tr('Da programmare'), '', '', '', nums(pool), pages(pool), castIds(p, pool.flatMap(s => s.el.cast)), '']] : [])]},
    {name:tr('Cast'), rows:[['#', tr('Personaggio'), tr('Attore / attrice'), tr('Telefono'), tr('Scene'), tr('Giornate'), tr('Non disponibile')],
      ...Object.keys(cnt).sort((a, b) => cid(p, a) - cid(p, b)).map(n => [cid(p, n), n, p.cast[n]?.actor || '', p.cast[n]?.tel || '', cnt[n], days(p.scenes.filter(s => s.el.cast.includes(n))), offTxt(p, n)])]},
    {name:tr('Set e location'), rows:[[tr('Location / set'), tr('Scene'), tr('Pagine'), tr('Giornate')],
      ...Object.entries(sets).sort((a, b) => natCmp(a[0], b[0])).map(([k, sc]) => [k, nums(sc), pages(sc), days(sc)])]},
  ];
}

// ---------- calendario .ics (RFC 5545): ore locali «fluttuanti» (l'app non salva un fuso), testo con escape, righe CRLF piegate a 75 byte ----------
const icsTxt = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const U8 = new TextEncoder();
const icsFold = line => { let out = '', n = 0; for (const ch of line) { const b = U8.encode(ch).length; if (n + b > 75) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; };
const icsDay = (iso, add = 0) => { const t = new Date(iso + 'T12:00Z'); t.setUTCDate(t.getUTCDate() + add); return t.toISOString().slice(0, 10).replace(/-/g, ''); };
const icsTime = t => /^\d{1,2}:\d{2}$/.test(t || '') ? t.padStart(5, '0').replace(':', '') + '00' : '';
// eventi {uid, date:'AAAA-MM-GG', from:'HH:MM', to:'HH:MM', summary, location, desc}; senza «from» è un evento di un giorno intero; «to» prima di «from» = finisce il giorno dopo
function ics(evs, prod) {
  const now = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const ev = e => { const a = icsTime(e.from), b = icsTime(e.to);
    return ['BEGIN:VEVENT', `UID:${e.uid}`, `DTSTAMP:${now}`, a ? `DTSTART:${icsDay(e.date)}T${a}` : `DTSTART;VALUE=DATE:${icsDay(e.date)}`,
      a ? (b && b !== a ? `DTEND:${icsDay(e.date, b < a ? 1 : 0)}T${b}` : '') : `DTEND;VALUE=DATE:${icsDay(e.date, 1)}`,
      `SUMMARY:${icsTxt(e.summary)}`, e.location ? `LOCATION:${icsTxt(e.location)}` : '', e.desc ? `DESCRIPTION:${icsTxt(e.desc)}` : '', 'END:VEVENT']; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//Cinema//${prod}//IT`, 'CALSCALE:GREGORIAN', ...evs.flatMap(ev), 'END:VCALENDAR'].filter(Boolean).map(icsFold).join('\r\n') + '\r\n';
}
const isoDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

// ---------- giornate → Call Sheet (stessa origine: scrive direttamente fra i fogli di Call Sheet e lo apre) ----------
function callSheetFrom(p, dayIds, stay) {
  const B = byId(p), lang = LANG;
  let cs; try { cs = JSON.parse(localStorage.getItem(CS_KEY)); } catch (e) {}
  if (!cs || !cs.sheets) cs = {sheets:{}};
  const last = Object.values(cs.sheets).filter(d => d.meta?.title && d.meta.title !== 'Titolo progetto').sort((a, b) => (b.upd || 0) - (a.upd || 0))[0];
  const scenes = [];
  const days = p.days.filter(d => dayIds.includes(d.id)).map((d, j) => {
    const i = p.days.indexOf(d), x = dayStats(p, d); let t = x.start;
    scenes.push(...x.sc);
    const cast = [...new Set(x.sc.flatMap(s => s.el.cast))].sort((a, b) => cid(p, a) - cid(p, b));
    return {label:tr(`Giorno ${String(i + 1).padStart(2, '0')}`), date:d.date || '', tag:x.sc.length ? tr(`Scene ${x.sc.map(s => s.num).join(', ')}`) : '', hl:!j,
      title:p.title, subtitle:[...new Set(x.sc.map(s => s.loc || s.set))].join(' · '), start:hhmm(x.start), end:hhmm(x.end), callNote:d.note || '',
      blocks:[{from:hhmm(x.start), to:hhmm(x.end), label:tr('Riprese'), kind:'work'}],
      crew:cast.map(n => ({dept:'cast', role:n, who:p.cast[n]?.actor || '', tel:p.cast[n]?.tel || '', email:'', call:hhmm(x.start), n:1})),
      shots:x.sc.map(s => { const r = {time:hhmm(t), scene:s.num, shot:'', type:'', desc:[head(s), s.desc].filter(Boolean).join('\n'), cast:s.el.cast.join(', '),
        notes:[`${fmtE(s.pg)} ${tr('pag.')}`, ...s.el.props, ...s.el.vehicles, ...s.el.animals, ...s.el.sfx].join(' · ')}; t += est(p, s); return r; }),
      totalNote:'', notes:d.note ? [{title:tr('Note'), text:d.note, dark:false}] : []};
  });
  const id = uid(), meta = {producer:'', header:'', kicker:'', title:p.title, subtitle:'', footer:'', version:1, lang};
  for (const k of ['producer', 'footer', 'accent', 'accent2']) if (last?.meta?.[k]) meta[k] = last.meta[k]; // lo studio resta quello dell'ultimo foglio
  cs.sheets[id] = {meta, where:{city:scenes[0] ? scenes[0].loc || scenes[0].set : '', pins:[]}, contacts:[], brief:[],
    story:{show:false, kicker:'', title:'', setting:'', beats:[], characters:[], source:''},
    script:{show:true, title:tr('Sceneggiatura'), text:scenes.map(s => s.text || head(s)).join('\n\n')}, days,
    set:{show:false, kicker:'', title:'', photo:'', caption:'', cards:[], clientTitle:'', clientText:'', links:[], logCards:[], pins:[]}, pid:id, upd:Date.now()};
  cs.cur = id;
  try { localStorage.setItem(CS_KEY, JSON.stringify(cs)); } catch (e) { return alert(tr('Memoria del browser piena: in Call Sheet scarica un backup e togli i fogli vecchi.')); }
  if (stay) return;
  sessionStorage.setItem('cs.screen', 'edit'); sessionStorage.setItem('cs.step', '6'); // Call Sheet si apre sullo step «Giornate»
  location.href = '../callsheet/';
}

// ---------- esempio ----------
const SAMPLE = `1. INT. CUCINA DELLA NONNA - GIORNO

Una cucina di campagna, il sole entra dalla finestra. NONNA ROSA (80) mescola il sugo in una pentola di rame.

NONNA ROSA
(senza voltarsi)
Hai lavato le mani?

LUCA (10) entra di corsa con un pallone sotto il braccio.

LUCA
Sì, nonna!

2. EST. CORTILE - GIORNO

Luca palleggia contro il muro. Il cane Bruno lo insegue abbaiando.

3. INT. CUCINA DELLA NONNA - SERA

La tavola è apparecchiata. PAPÀ (45) taglia il pane. Sul tavolo, un barattolo di pomodori fatto in casa.

PAPÀ
Questo è l'ultimo dell'estate.

NONNA ROSA
Allora domani ne facciamo altri.

4. EST. ORTO - ALBA

Nonna Rosa e Luca raccolgono pomodori in una cassetta di legno. Nebbia bassa sul campo.

LUCA
Quanti ne servono?

NONNA ROSA
Tutti quelli rossi.

5. EST. STRADA DI CAMPAGNA - GIORNO

Il vecchio motocarro di Papà avanza piano, carico di cassette di pomodori.

PAPÀ (V.O.)
Ogni anno la stessa strada.

6. INT. CUCINA DELLA NONNA - NOTTE

Barattoli in fila sul tavolo, ancora caldi. Luca dorme sulla sedia. La nonna gli mette una coperta sulle spalle.`;
function example() {
  const p = {id:uid(), title:'Esempio · I pomodori della nonna', upd:Date.now(), script:SAMPLE, scenes:parseScript(SAMPLE), days:[], pool:[], cast:{}, mpp:60, start:'08:00'};
  const s = n => p.scenes.find(x => x.num === n), add = (n, o) => { Object.entries(o).forEach(([k, v]) => s(n).el[k].push(...v)); s(n).done = true; };
  add('1', {props:['Pentola di rame', 'Sugo', 'Pallone'], costumes:['Grembiule della nonna']});
  add('2', {props:['Pallone'], animals:['Cane (Bruno)']});
  add('3', {props:['Barattolo di pomodori', 'Pane'], set:['Tavola apparecchiata']});
  add('4', {props:['Cassetta di legno'], sfx:['Nebbia'], equip:['Macchina del fumo']});
  add('5', {vehicles:['Motocarro'], props:['Cassette di pomodori']});
  Object.entries({1:120, 2:60, 3:150, 4:90, 5:90, 6:60}).forEach(([n, m]) => { s(n).est = m; }); // minuti stimati a mano
  ['1', '3', '4', '5', '6'].forEach(n => { s(n).loc = n === '4' || n === '5' ? 'Podere Le Querce · esterni' : 'Podere Le Querce · casa'; });
  s('2').loc = 'Podere Le Querce · casa';
  const t = new Date(); t.setDate(t.getDate() + 7);
  const d1 = t.toLocaleDateString('sv'); t.setDate(t.getDate() + 1); const d2 = t.toLocaleDateString('sv');
  p.days = [{id:uid(), date:d1, start:'08:00', note:'', ids:['1', '3', '6'].map(n => s(n).id)}, {id:uid(), date:d2, start:'06:00', note:'Alba alle 06:40: pronti in campo alle 06:15', ids:['4', '2'].map(n => s(n).id)}];
  fixP(p); p.cast['PAPÀ'].off = [{from:d2, to:d2}]; // Papà non c'è il giorno 2: la scena 5 (da programmare) lì darebbe l'avviso
  return p;
}
function newProject(title, text) {
  const t = new Date(); t.setDate(t.getDate() + 1);
  const p = fixP({id:uid(), title:title.trim() || tr('Senza titolo'), upd:Date.now(), script:text || '', scenes:parseScript(text), days:[{id:uid(), date:t.toLocaleDateString('sv'), start:'08:00', note:'', ids:[]}], pool:[], cast:{}, mpp:60, start:'08:00'});
  S.projects[p.id] = p; open(p.id);
}
function open(id) { S.cur = id; hist.length = 0; $('#undo').disabled = true; save(); go('proj', 'scene'); }

// ---------- dialoghi ----------
let drawing = false; // mentre il dialogo si ridisegna, il campo che perde il fuoco non deve aggiungere di nuovo il suo testo
function dialog(html, cls = '') { const g = $('#dlg'); g.className = cls; drawing = true; try { g.innerHTML = `<div class="db">${html}</div>`; } finally { drawing = false; } if (!g.open) { g.showModal(); (g.querySelector('[autofocus]') || g).focus(); } } // sul telefono la tastiera si apre solo dove serve
$('#dlg').addEventListener('close', () => { if (curScene) { curScene = null; tidy(P()); save(); } if (document.body.dataset.screen === 'proj') render(); });
const scriptBox = (n, af) => `<label>Copione<textarea id="scr" rows="9" class="mono"${af ? ' autofocus' : ''} placeholder="1. INT. CUCINA - GIORNO&#10;&#10;La nonna mescola il sugo.&#10;&#10;NONNA ROSA&#10;Hai lavato le mani?"></textarea></label>
  <div class="dbtns start"><label class="btn">Carica file (.pdf, .txt, .fountain, .fdx)<input type="file" id="scrf" accept=".pdf,.txt,.fountain,.fdx,application/pdf,text/plain" hidden></label></div>
  <p class="hint">Ogni intestazione INT./EST. diventa una scena; i nomi in maiuscolo sopra le battute diventano il cast. Un PDF scansionato non ha testo da leggere: serve il PDF esportato dal programma di scrittura.</p><p id="scrN" class="prog">${n}</p>`;
$('#dlg').addEventListener('input', e => {
  const el = e.target, s = scene();
  if (el.id === 'scr') { const n = parseScript(el.value).length; $('#scrN').textContent = tr(n ? `${n} scene riconosciute` : 'Nessuna scena riconosciuta finora'); return; }
  if (el.closest('.chips') && el.value.trim() && (e.inputType === 'insertReplacementText' || e.inputType == null)) return addEl(el.closest('.cat').dataset.cat, el.value); // scelto dai suggerimenti
  if (el.closest('.chips') && el.value.includes(',')) { const [a, ...b] = el.value.split(','); el.value = b.join(','); return addEl(el.closest('.cat').dataset.cat, a); }
  if (el.dataset.f && s) {
    snap(); const f = el.dataset.f;
    if (f === 'pg') { const v = parseE(el.value); if (v != null) s.pg = Math.max(1, v); }
    else if (f === 'est') s.est = el.value === '' ? null : Math.max(1, +el.value);
    else if (f === 'done') s.done = el.checked;
    else s[f] = el.value;
    if (f === 'pg') $('#dlg [data-f=est]').placeholder = est(P(), {...s, est:null});
    save();
  }
  if (el.dataset.df) { snap(); const p = P(), d = p.days.find(x => x.id === $('#dlg [data-a=daydel]').dataset.day); d[el.dataset.df] = el.value; if (el.dataset.df === 'date') p.days.sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1); save(); }
  if (el.dataset.of) { snap(); const r = P().cast[curCast].off[+el.dataset.i]; r[el.dataset.of] = el.value; if (el.dataset.of === 'from' && isoDay(r.from) && !(r.to >= r.from)) $(`#dlg [data-of=to][data-i="${el.dataset.i}"]`).value = r.to = r.from; save(); }
  if (el.dataset.pf) { snap(); const p = P(); p[el.dataset.pf] = el.dataset.pf === 'mpp' ? Math.max(5, +el.value || 60) : el.value; save(); $('#ttl').textContent = p.title; }
});
$('#dlg').addEventListener('change', e => {
  const el = e.target;
  if (!drawing && el.closest('.chips') && el.value.trim()) addEl(el.closest('.cat').dataset.cat, el.value);
  if (el.id === 'scrf' && el.files[0]) {
    const f = el.files[0], pdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf'; el.value = '';
    if (pdf) $('#scrN').textContent = tr('Lettura del PDF…');
    (pdf ? pdfToText(f) : f.text().then(t => /\.fdx$/i.test(f.name) ? fdxToText(t) : t)).then(t => { $('#scr').value = t; $('#scr').dispatchEvent(new Event('input', {bubbles:true})); })
      .catch(err => { const m = tr(err?.message === 'notext' ? 'Questo PDF non ha testo (è una scansione): esporta il PDF dal programma di scrittura o incolla il testo.' : 'PDF non leggibile: prova a esportarlo di nuovo o incolla il testo.'); $('#scrN').textContent = m; toast(m); });
  }
});
$('#dlg').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName === 'TEXTAREA' || e.isComposing) return;
  e.preventDefault();
  if (e.target.closest('.chips')) addEl(e.target.closest('.cat').dataset.cat, e.target.value);
  else if (e.target.id === 'np_t') A.create();
});
$('#rep').addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.ren) renameEl(el.dataset.ren, el.dataset.old, el.value);
  if (el.dataset.cf) { snap(); P().cast[el.dataset.n][el.dataset.cf] = el.value.trim(); save(); }
});
$('#sq').addEventListener('input', renderScenes);

// ---------- azioni ----------
const A = {
  back: () => document.body.dataset.screen === 'home' ? location.href = '../app/' : go('home'),
  tab: b => go('proj', b.dataset.v),
  open: b => open(b.dataset.id),
  example: () => { location.href = '../app/?esempio=spoglio'; }, // il demo completo, uguale in tutte le app
  newp: () => dialog(`<div class="dh"><h2>Nuovo progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input id="np_t" class="notr" autofocus placeholder="Titolo del film, dello spot o della serie"></label>${scriptBox('Puoi anche incollarlo dopo.')}
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="create">Crea</button></div>`, 'big'),
  create: () => { const t = $('#np_t').value, s = $('#scr').value; $('#dlg').close(); newProject(t, s); },
  pdup: b => { const c = structuredClone(S.projects[b.dataset.id]); c.id = uid(); c.title += ' ' + tr('(copia)'); c.upd = Date.now(); S.projects[c.id] = c; save(); renderHome(); },
  pdel: b => { const p = S.projects[b.dataset.id]; if (!confirm(tr(`Eliminare «${p.title}»? Non si può annullare.`))) return; delete S.projects[p.id]; if (S.cur === p.id) S.cur = null; save(); renderHome(); },
  import: () => dialog(`<div class="dh"><h2>Importa copione</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>${scriptBox('', true)}
    ${P().scenes.length ? `<p class="hint">Nuova revisione: il copione si confronta con le scene attuali; cambiate, nuove e omesse prendono il colore della revisione, e spoglio e piano restano.</p>
    <div class="dbtns"><button data-a="impdo" data-m="rep" title="Le scene attuali e il loro spoglio vengono tolti">Sostituisci tutte le scene</button><button data-a="impdo" data-m="add">Aggiungi in fondo</button><button class="pri" data-a="impdo" data-m="rev">${revMark(P().revs.length + 1)}Nuova revisione</button></div>` : '<div class="dbtns"><button class="pri" data-a="impdo" data-m="add">Importa</button></div>'}`, 'big'),
  impdo: b => {
    const txt = $('#scr').value, sc = parseScript(txt);
    if (!sc.length) return toast(tr('Nessuna intestazione INT./EST. trovata'));
    if (b.dataset.m === 'rev') return revDlg(txt);
    if (b.dataset.m === 'rep' && !confirm(tr('Sostituire tutte le scene? Lo spoglio fatto finora si perde (puoi annullare).'))) return;
    $('#dlg').close();
    mut(p => { if (b.dataset.m === 'rep') { p.scenes = []; p.days.forEach(d => { d.ids = []; }); p.pool = []; p.script = ''; } p.scenes.push(...sc); p.script = [p.script, txt].filter(Boolean).join('\n\n'); });
    toast(tr(`${sc.length} scene importate`));
  },
  addscene: () => { const p = P(), n = Math.max(0, ...p.scenes.map(s => parseInt(s.num) || 0)) + 1; const s = {id:uid(), num:String(n), ie:'INT', dn:'GIORNO', set:'', loc:'', pg:8, est:null, desc:'', notes:'', done:false, el:Object.fromEntries(CATS.map(([k]) => [k, []])), text:''}; mut(p => p.scenes.push(s)); sceneDlg(s.id); $('#dlg [data-f=set]').focus(); },
  scene: (b, e) => { if (Date.now() - justDragged < 400 || e.target.closest('.hd')) return; sceneDlg(b.dataset.id); },
  chipx: b => { const s = scene(); snap(); s.el[b.dataset.k].splice(+b.dataset.i, 1); tidy(P()); save(); sceneDlg(s.id, b.dataset.k); },
  snav: b => { const list = sorted(P()), i = list.findIndex(s => s.id === curScene), n = list[(i + +b.dataset.d + list.length) % list.length]; tidy(P()); save(); sceneDlg(n.id); },
  sdel: () => { const s = scene(); if (!confirm(tr(`Eliminare la scena ${s.num}?`))) return; curScene = null; $('#dlg').close(); mut(p => { p.scenes = p.scenes.filter(x => x.id !== s.id); }); },
  close: () => $('#dlg').close(),
  strip: (b, e) => { e.stopPropagation(); stripDlg(b.dataset.id); },
  moveto: b => { $('#dlg').close(); mut(p => { const w = where(p, b.dataset.id); listOf(p, w).splice(listOf(p, w).indexOf(b.dataset.id), 1); listOf(p, b.dataset.day).push(b.dataset.id); }); },
  mvstep: b => { mut(p => { const l = listOf(p, where(p, b.dataset.id)), i = l.indexOf(b.dataset.id), j = i + +b.dataset.d; if (j >= 0 && j < l.length) [l[i], l[j]] = [l[j], l[i]]; }); stripDlg(b.dataset.id); },
  addday: () => mut(p => { const last = p.days.at(-1)?.date, t = last ? new Date(last + 'T12:00') : new Date(); t.setDate(t.getDate() + 1); p.days.push({id:uid(), date:t.toLocaleDateString('sv'), start:p.start, note:'', ids:[]}); }),
  dayedit: b => dayDlg(b.dataset.day),
  revf: () => { revOnly = !revOnly; renderScenes(); },
  revdo: () => {
    const {txt} = pendRev, date = $('#revd').value; $('#dlg').close();
    mut(p => applyRev(p, diffScenes(p.scenes, parseScript(txt)), date, txt)); // un solo passo di annulla per tutta la revisione
    toast(tr(`Revisione ${revName(P().revs.length)} applicata`));
  },
  offdlg: b => offDlg(b.dataset.n),
  offadd: () => { const p = P(), d = p.days.find(x => isoDay(x.date))?.date || new Date().toLocaleDateString('sv'); snap(); p.cast[curCast].off.push({from:d, to:d}); save(); offDlg(curCast); $(`#dlg [data-of=from][data-i="${p.cast[curCast].off.length - 1}"]`)?.focus(); },
  offdel: b => { snap(); P().cast[curCast].off.splice(+b.dataset.i, 1); save(); offDlg(curCast); },
  daydel: b => { $('#dlg').close(); mut(p => { const d = p.days.find(x => x.id === b.dataset.day); p.pool.push(...d.ids); p.days = p.days.filter(x => x !== d); }); toast(tr('Giornata eliminata: le sue scene sono tornate da programmare')); },
  daycs: b => callSheetFrom(P(), [b.dataset.day]),
  allcs: () => { const p = P(); if (!p.days.length) return toast(tr('Aggiungi prima una giornata')); callSheetFrom(p, p.days.map(d => d.id)); },
  sortpool: () => mut(p => { const B = byId(p), k = s => [s.loc || s.set, s.ie, tone(s)].join('|'); p.pool.sort((a, b) => natCmp(k(B[a]), k(B[b])) || natCmp(B[a].num, B[b].num)); }),
  settings: () => { const p = P(); dialog(`<div class="dh"><h2>Progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input data-pf="title" class="notr" value="${esc(p.title)}"></label>
    <div class="g3"><label>Minuti per pagina<input type="number" min="5" step="5" data-pf="mpp" value="${p.mpp}"></label><label>Inizio giornata<input type="time" data-pf="start" value="${esc(p.start)}"></label></div>
    ${p.revs.length ? `<p class="lbl">Revisioni del copione</p><ul class="revl">${p.revs.map(r => `<li>${revMark(r.n)}<span>${esc(dateFmt(r.date) || '—')}</span> · ${parts(`Cambiate: ${r.changed}`, `Nuove: ${r.added}`, `Omesse: ${r.omitted}`)}</li>`).reverse().join('')}</ul>` : ''}
    <p class="hint">I minuti per pagina servono a stimare la durata di ogni scena (un film gira 3–5 pagine al giorno, uno spot molto meno). Nella scheda di una scena puoi scrivere la sua durata a mano.</p>
    <div class="dbtns"><button data-a="pjson">Scarica JSON del progetto</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`); },
  pjson: () => download(`Spoglio_${P().title.replace(/[^\w]+/g, '_')}.json`, {app:'spoglio', project:P()}),
  backup: () => download(`Spoglio_backup_${new Date().toLocaleDateString('sv')}.json`, {app:'spoglio', projects:S.projects}),
  imp: () => $('#impf').click(),
  undo, print: () => window.print(),
  export: () => CinemaExport.open({name:`Spoglio_${P().title}`, title:`Breakdown · ${P().title}`, tables, pdf:A.print,
    extra:[{label:'JSON', note:tr('Backup del progetto, da riaprire su un altro telefono'), run:A.pjson}, {label:tr('Calendario (.ics)'), note:tr('Una giornata di riprese per evento, nel calendario del telefono'), run:A.ics}]}),
  // piano nel calendario: un evento di un giorno intero per giornata, con scene e location
  ics: () => {
    const p = P(), evs = p.days.flatMap((d, i) => {
      if (!isoDay(d.date)) return [];
      const x = dayStats(p, d);
      return [{uid:`${d.id}@cinema-spoglio`, date:d.date, summary:`${p.title} · ${tr(`Giorno ${i + 1}`)}`, location:[...new Set(x.sc.map(s => s.loc || s.set).filter(Boolean))].join(' · '),
        desc:[x.sc.length ? tr(`Scene ${x.sc.map(s => s.num).join(', ')}`) : '', `${tr('Inizio riprese')} ${hhmm(x.start)}`, ...x.sc.map(s => `${s.num}. ${head(s)}`), d.note].filter(Boolean).join('\n')}];
    });
    if (!evs.length) return toast(tr('Aggiungi prima una giornata'));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics(evs, 'Breakdown')], {type:'text/calendar'})); a.download = `Spoglio_${p.title.replace(/[^\w]+/g, '_')}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  lang: () => switchLang($('#lang').value)
};
function download(name, obj) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], {type:'application/json'})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
document.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a && a.tagName !== 'SELECT' && A[a.dataset.a]) A[a.dataset.a](a, e); });
$('#lang').addEventListener('change', A.lang);
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !e.target.closest('input,textarea') && document.body.dataset.screen === 'proj') { e.preventDefault(); undo(); } });
$('#impf').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'spoglio' || !(d.projects || d.project)) throw 0;
    const list = d.projects ? Object.values(d.projects) : [d.project];
    list.forEach(p => { if (!Array.isArray(p.scenes)) throw 0; if (d.project) p.id = uid(); S.projects[p.id] = fixP(p); });
    save(); renderHome(); toast(tr(`${list.length} progetti importati`));
  } catch (err) { alert(tr('File non valido: serve un JSON scaricato da Breakdown & Stripboard.')); }
});
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

$('#lang').innerHTML = LANGS.map(([k, l]) => `<option value="${k}" lang="${k}">${l}</option>`).join('');
setLang(localStorage.getItem('cinema-lang') || localStorage.getItem('sp.lang') || localStorage.getItem('cs.lang') || autoLang());
document.body.dataset.tab = sessionStorage.getItem('sp.tab') || 'scene';
go(sessionStorage.getItem('sp.screen') || 'home');
// progetto scelto nella home di Cinema (?progetto=Titolo): apre quello con lo stesso titolo; se manca, propone di crearlo col titolo già scritto.
// Il progetto d'esempio di Cinema invece si costruisce da solo, prendendo i dati dalle altre app come farebbe chi lo usa
function fromHub(openIt, create, demo) {
  const t = new URLSearchParams(location.search).get('progetto'), n = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t?.trim()) return; history.replaceState(history.state, '', location.pathname);
  const same = x => n(x) === n(t);
  if (!openIt(same)) (demo && same('Esempio · I pomodori della nonna') ? demo : create)(t.trim(), same);
}
fromHub(same => { const p = Object.values(S.projects).find(x => same(x.title)); if (p) open(p.id); return p; }, t => { go('home'); A.newp(); $('#np_t').value = t; }, (t, same) => { const p = example(); p.title = t; S.projects[p.id] = p; save(); callSheetFrom(p, p.days.map(d => d.id), true); open(p.id); });
// un'altra scheda ha scritto questi progetti, o qui è cambiato il titolo: vedi ../assets/progetti.js
Progetti.sync('spoglio', s => { const cur = S.cur; S = s?.projects ? s : {cur:null, projects:{}}; Object.values(S.projects).forEach(fixP); S.cur = S.projects[cur] ? cur : null; curScene = null; hist.length = 0; $('#undo').disabled = true; if ($('#dlg').open) $('#dlg').close(); go(document.body.dataset.screen); }, () => P() && [P().id, P().title]);
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// self-check: copione d'esempio → 6 scene con set, momento e cast giusti; ottavi di pagina; piano dell'esempio coerente
console.assert((() => { const sc = parseScript(SAMPLE); return sc.length === 6 && sc[0].set === 'CUCINA DELLA NONNA' && sc[0].ie === 'INT' && sc[3].dn === 'ALBA' && sc[2].dn === 'SERA'
  && sc[0].el.cast.join() === 'NONNA ROSA,LUCA' && sc[4].el.cast.join() === 'PAPÀ' && !sc[1].el.cast.length && sc[0].desc.startsWith('Una cucina'); })(), 'spoglio parse self-check failed');
console.assert(fmtE(11) === '1 3/8' && fmtE(8) === '1' && fmtE(3) === '3/8' && parseE('1 3/8') === 11 && parseE('3/8') === 3 && parseE('1.5') === 12 && parseE('2') === 16, 'spoglio eighths self-check failed');
console.assert((() => { const p = example(); return p.pool.length === 1 && p.cast['NONNA ROSA'].id === 1 && dayStats(p, p.days[0]).sc.length === 3 && kind(p.scenes[3]) === 'em'; })(), 'spoglio example self-check failed');
console.assert(parseScript('SCENA 12A. INT./EST. AUTO – NOTTE\nGUIDO (CONT\'D)\nAndiamo.')[0]?.num === '12A' && parseScript('INT. CAR - NIGHT\n\nJOHN (V.O.)\nGo.')[0].el.cast[0] === 'JOHN', 'spoglio heading self-check failed');
// indisponibilità: nel piano d'esempio nessun avviso; la scena 5 (Papà) nel giorno 2 sì. PDF: righe, rientri, righe vuote, via numeri di pagina e CONTINUED
console.assert((() => { const p = example(), [a, b] = p.days, s5 = p.scenes.find(s => s.num === '5'); return p.days.every(d => d.ids.every(i => !clash(p, d, byId(p)[i]).length)) && clash(p, b, s5).join() === 'PAPÀ' && !clash(p, a, s5).length && !offOn(p, 'PAPÀ', ''); })(), 'spoglio availability self-check failed');
console.assert((() => { const it = (str, x, y) => ({str, x, y, w:str.length * 7.2, h:12}), t = pdfText([[it('2.', 504, 756), it('CONTINUED:', 108, 732), it('1 INT. CASA - NOTTE', 108, 708), it('Piove.', 108, 684), it('ADA', 252, 660), it('Chi', 180, 648), it('è?', 209, 648), it('(MORE)', 252, 600)]]);
  return t === '1 INT. CASA - NOTTE\n\nPiove.\n\n                    ADA\n          Chi è?' && parseScript(t)[0].el.cast.join() === 'ADA'; })(), 'spoglio pdf self-check failed');
// export: l'esempio dà 6 scene, 2 giornate più quelle da programmare, 3 personaggi; un progetto vuoto non si rompe
console.assert((() => { const t = tables(example()), e = tables(fixP({})); return t[0].rows.length === 7 && t[0].rows.every(r => r.length === t[0].rows[0].length) && t[1].rows.length === 4 && t[1].rows[1][4] === '1, 3, 6' && t[2].rows.length === 4 && t[2].rows[1][0] === 1 && e.every(x => x.rows.length === 1); })(), 'spoglio export self-check failed');
