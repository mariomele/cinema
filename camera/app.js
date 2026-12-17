'use strict';
// Camera Report (rapporto di macchina + scarico DIT): giornate → macchine → card → ciak con i dati di camera; ogni card ha il suo scarico.
// Dati nel localStorage; legge (senza mai scriverci) i ciak di Script Supervisor.
const KEY = 'camera.v1', CIAK_KEY = 'ciak.v1';
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const natCmp = (a, b) => String(a).localeCompare(String(b), undefined, {numeric:true});
const pad3 = n => String(n).padStart(3, '0');
const nowHM = () => new Date().toTimeString().slice(0, 5);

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
  document.title = tr('Camera Report · Rapporto di macchina');
  $('#lang').value = LANG;
}
function switchLang(l) {
  localStorage.setItem('cr.lang', l); localStorage.setItem('cinema-lang', l); // una lingua per la home e tutte le app
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (trOrig.has(n) && trDone.get(n) === n.nodeValue) { n.nodeValue = trOrig.get(n); trOrig.delete(n); trDone.delete(n); }
  for (const el of document.body.querySelectorAll('[placeholder],[aria-label],[title]')) { const o = trOrig.get(el); if (o) { for (const a in o) el.setAttribute(a, o[a]); trOrig.delete(el); } }
  setLang(l); render();
}
const autoLang = () => (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase()).find(x => LOCALE[x]) || 'en';
const dateFmt = (iso, opt = {weekday:'short', day:'numeric', month:'short'}) => { const d = new Date(iso + 'T12:00'); return iso && !isNaN(d) ? d.toLocaleDateString(LOCALE[LANG], opt) : ''; };

// ---------- modello ----------
// progetto {id, title, prod, dop, dit, fps, upd, ui:{day,cam,card}, days:[{id, date, note, cams:[{id, cam:'A', body, op, cards:[card]}]}]}
// card {id, roll:'A001', media, takes:[take], dl:{drv, gb, n (copie), ok (checksum), at (ora), fmt (formattata)}}
// take {id, sc, shot, tk, clip, mm, t, iso, sh, wb, nd, fps, ok (cerchiata), note}
const SET = ['mm', 't', 'iso', 'sh', 'wb', 'nd', 'fps']; // dati camera che un nuovo take copia dal precedente
const DEF = {mm:'35', t:'2.8', iso:'800', sh:'180', wb:'5600', nd:'', fps:''};
const newCard = (roll, media = '') => ({id:uid(), roll, media, takes:[], dl:{drv:'', gb:'', n:0, ok:false, at:'', fmt:false}});
const safe = k => k.dl.n >= 2 && k.dl.ok; // si può formattare solo con 2 copie verificate
// prossimo roll di una macchina in tutto il progetto: A001, A002… (ogni card formattata e rimessa in macchina è un roll nuovo)
const nextRoll = (p, cam) => cam + pad3(1 + Math.max(0, ...p.days.flatMap(d => d.cams).filter(c => c.cam === cam).flatMap(c => c.cards).map(k => parseInt(k.roll.slice(cam.length)) || 0)));
// clip successiva: A001C007 → A001C008 (aumenta l'ultimo numero, stessa larghezza)
const incClip = v => /\d/.test(v) ? v.replace(/(\d+)(?!.*\d)/, m => String(+m + 1).padStart(m.length, '0')) : v;
const nextShot = v => { v = String(v || '').trim(); if (/^\d+$/.test(v)) return String(+v + 1); const m = /^(.*?)([A-Y])$/i.exec(v); return m ? m[1] + String.fromCharCode(m[2].charCodeAt(0) + 1) : v ? v + 'A' : 'A'; };
const setLine = t => [t.mm && t.mm + 'mm', t.t && 'T' + t.t, t.iso && 'ISO ' + t.iso, t.sh && t.sh + '°', t.wb && t.wb + 'K', t.nd, t.fps && t.fps + 'fps'].filter(Boolean).join(' · ');

// ---------- import clip: ALE (Resolve, Silverstack, ARRI) o CSV di metadati; si riconosce dal contenuto, non dall'estensione ----------
// colonne → campo, per nome normalizzato (minuscolo, solo lettere e cifre): «White Point (Kelvin)» → whitepointkelvin
const CLIP_COLS = {
  clip:['clipname', 'filename', 'name', 'sourcefile', 'clip', 'file', 'sourcename'],
  roll:['reelname', 'reel', 'tape', 'tapename', 'cameraroll', 'camroll', 'roll', 'reelnumber', 'card', 'magazine'],
  cam:['camera', 'cameraid', 'cameraindex', 'cameraletter', 'cam', 'cameraunit'],
  body:['cameratype', 'cameramodel', 'cameramanufacturermodel', 'cameramodelname'],
  sc:['scene', 'scn', 'sc', 'scenenumber'], shot:['shot', 'shotnumber', 'slate'], tk:['take', 'tk', 'takenumber'],
  mm:['focalpointmm', 'focallength', 'focallengthmm', 'lensfocallength', 'focalpoint', 'focal', 'lensmm'],
  lens:['lenstype', 'lens', 'lensmodel', 'lensname'],
  t:['tstop', 'iris', 'aperture', 'fstop', 'lensiris', 'stop'], iso:['iso', 'ei', 'exposureindex', 'asa', 'isoei', 'sensitivity'],
  sh:['shutter', 'shutterangle', 'shutterdeg', 'shutterangledeg'], wb:['whitepointkelvin', 'whitebalance', 'wb', 'colortemp', 'colortemperature', 'kelvin', 'whitepoint', 'wbkelvin'],
  nd:['nd', 'ndfilter', 'filter', 'filters', 'ndfilterdensity'], fps:['camerafps', 'fps', 'sensorfps', 'shootingframerate', 'framerate', 'shootingfps'],
  note:['comments', 'comment', 'notes', 'note', 'description']
};
const CLIP_LBL = {clip:'Clip', roll:'Roll', cam:'Macchina', body:'Corpo macchina', sc:'Scena', shot:'Inquadratura', tk:'Take', mm:'Ottica (mm)', lens:'Ottica (mm)', t:'T-stop', iso:'ISO / EI', sh:'Otturatore (°)', wb:'WB (K)', nd:'ND / filtri', fps:'FPS', note:'Note'};
const colKey = h => String(h).toLowerCase().replace(/[^a-z0-9]/g, '');
const CLIP_ALIAS = Object.fromEntries(Object.entries(CLIP_COLS).flatMap(([f, a]) => a.map(x => [x, f])));
// CSV con virgolette; separatore scelto dalla riga di intestazione (virgola, punto e virgola o tab)
function csvRows(txt) {
  const first = txt.split(/\r?\n/, 1)[0], sep = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = [[]]; let f = '', q = false;
  for (let i = 0; i < txt.length; i++) { const ch = txt[i];
    if (q) { if (ch === '"' && txt[i + 1] === '"') { f += '"'; i++; } else if (ch === '"') q = false; else f += ch; }
    else if (ch === '"') q = true; else if (ch === sep) { rows.at(-1).push(f); f = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; rows.at(-1).push(f); f = ''; rows.push([]); }
    else f += ch; }
  rows.at(-1).push(f);
  return rows.filter(r => r.some(x => x.trim()));
}
// ALE: Heading (chiave TAB valore), Column (nomi), Data (righe), tutto separato da tab
function aleRows(txt) {
  const ls = txt.split(/\r?\n/), at = w => ls.findIndex(l => l.trim().toLowerCase() === w);
  const h = at('heading'), c = at('column'), d = at('data'), head = {};
  ls.slice(h + 1, c).forEach(l => { const [k, v] = l.split('\t'); if (k?.trim()) head[colKey(k)] = (v || '').trim(); });
  return {head, rows:[(ls.slice(c + 1, d).find(l => l.trim()) || '').split('\t'), ...ls.slice(d + 1).filter(l => l.trim()).map(l => l.split('\t'))]};
}
const num = v => String(v ?? '').trim().replace(/^[Tf]\/?\s*(?=\d)|\s*(mm|°|deg|k)$/gi, '').replace(',', '.'); // «T2.8», «f/4», «35mm», «180°», «5600K» → il numero
// testo del file → {fmt, rows:[{clip, roll, cam, body, sc, shot, tk, mm, t, iso, sh, wb, nd, fps, note}], known:[campi], ignored:[colonne]} oppure {err}
function parseClips(txt) {
  txt = String(txt || '').replace(/^﻿/, '');
  let fmt, head = {}, grid;
  if (/^\s*</.test(txt)) return {err:/NonRealTimeMeta/i.test(txt) ? 'sony' : 'bad'};
  if (/^\s*heading\s*$/im.test(txt) && /^\s*column\s*$/im.test(txt) && /^\s*data\s*$/im.test(txt)) { fmt = 'ALE'; ({head, rows:grid} = aleRows(txt)); }
  else { fmt = 'CSV'; grid = csvRows(txt); }
  const cols = (grid[0] || []).map(h => h.trim()), map = cols.map(h => CLIP_ALIAS[colKey(h)]);
  map.forEach((f, i) => { if (f && map.indexOf(f) !== i) map[i] = undefined; }); // con due colonne per lo stesso campo vale la prima (es. «File Name» prima di «Clip Name»)
  if (!map.includes('clip')) return {err:'bad'};
  const fps = num(head.fps);
  const rows = grid.slice(1).map(r => {
    const o = {}; map.forEach((f, i) => { if (f) o[f] = String(r[i] ?? '').trim(); });
    const name = o.clip.replace(/\.[a-z0-9]{2,4}$/i, ''), m = /^([A-Z])(\d{3})_?C(\d{3,4})/i.exec(name), rm = /^([A-Z])(\d{3})/i.exec(o.roll || '');
    const roll = rm ? rm[0].toUpperCase() : m ? (m[1] + m[2]).toUpperCase() : '';
    const cam = /^[A-Z]$/i.test(o.cam || '') ? o.cam.toUpperCase() : roll ? roll[0] : '';
    return {clip:m ? (m[1] + m[2] + 'C' + m[3]).toUpperCase() : name, roll, cam, body:o.body || '', sc:o.sc || '', shot:o.shot || '', tk:o.tk || '',
      mm:num(o.mm) || (/(\d+(?:[.,]\d+)?)\s*mm\b/i.exec(o.lens || '')?.[1] || '').replace(',', '.'), t:num(o.t), iso:num(o.iso), sh:num(o.sh), wb:num(o.wb), nd:o.nd || '', fps:num(o.fps) || fps, note:o.note || ''};
  }).filter(r => r.clip);
  return {fmt, rows, known:[...new Set(map.filter(Boolean).map(f => CLIP_LBL[f]))], ignored:cols.filter((h, i) => h && !map[i])};
}
const TAKE_F = ['sc', 'shot', 'tk', 'mm', 't', 'iso', 'sh', 'wb', 'nd', 'fps', 'note'];
// porta le clip nella giornata d: la clip con lo stesso nome (in tutto il progetto) si completa solo nei campi vuoti, mai sovrascritta; le altre vanno sulla loro macchina e card
function mergeClips(p, d, rows) {
  const r = {added:0, filled:0, same:0, cards:new Map()}, all = p.days.flatMap(x => x.cams.flatMap(c => c.cards.flatMap(k => k.takes))), free = {};
  rows.forEach(x => {
    const t = all.find(y => String(y.clip ?? '').toUpperCase() === x.clip.toUpperCase());
    if (t) { const e = TAKE_F.filter(f => x[f] && !String(t[f] ?? '').trim()); e.forEach(f => { t[f] = x[f]; }); e.length ? r.filled++ : r.same++; return; }
    const cam = x.cam || 'A';
    let c = d.cams.find(y => y.cam === cam); if (!c) d.cams.push(c = {id:uid(), cam, body:'', op:'', cards:[]});
    if (!c.body && x.body) c.body = x.body;
    const roll = x.roll || (free[cam] ||= nextRoll(p, cam)); // senza roll nel file: una card nuova per macchina
    let k = c.cards.find(y => y.roll === roll); if (!k) { c.cards.push(k = newCard(roll)); r.cards.set(roll, {n:0, isNew:true}); }
    const t2 = {id:uid(), clip:x.clip, ok:false, ...Object.fromEntries(TAKE_F.map(f => [f, x[f] || '']))};
    k.takes.push(t2); all.push(t2); r.added++;
    const cr = r.cards.get(roll) || {n:0, isNew:false}; cr.n++; r.cards.set(roll, cr);
  });
  d.cams.forEach(c => c.cards.forEach(k => k.takes.sort((a, b) => natCmp(a.clip, b.clip))));
  return r;
}
// self-check dell'import clip: gira anche in node, tutto quel che serve sta sopra «stato» (vedi in fondo al file)
console.assert((() => {
  const ale = 'Heading\nFIELD_DELIM\tTABS\nVIDEO_FORMAT\t1080\nFPS\t25\n\nColumn\nName\tTape\tStart\tScene\tTake\tLens Type\tShutter Angle\tExposure Index\n\nData\nA001C005_261207_R1AB.mxf\tA001\t10:00:00:00\t12\t3\tSignature Prime 35mm\t172.8°\t800\nA001C006_261207_R1AB.mxf\tA001\t10:02:00:00\t12\t4\tSignature Prime 50 mm\t180\t800\n';
  const a = parseClips(ale), [x] = a.rows;
  return a.fmt === 'ALE' && a.rows.length === 2 && x.clip === 'A001C005' && x.roll === 'A001' && x.cam === 'A' && x.sc === '12' && x.tk === '3' && x.mm === '35' && x.sh === '172.8' && x.iso === '800' && x.fps === '25'
    && a.rows[1].mm === '50' && a.ignored.join() === 'Start' && a.known.includes('Ottica (mm)');
})(), 'camera ALE self-check failed');
console.assert((() => {
  const csv = '﻿File Name,Clip Name,Reel Name,Start TC,End TC,Duration,Camera #,ISO,White Point (Kelvin),Shutter,Lens Type,Focal Point (mm),Camera FPS,Scene,Shot,Take,Comments\n'
    + 'B002C011_261207_R2CD.mov,"B002C011, copia",B002,11:00:00:00,11:00:20:00,00:00:20:00,B,1250,3200K,180°,Cooke S4 75mm,75,25,"4",B,2,"Buona, ""voce"""\n'
    + 'C0042.MP4,C0042.MP4,,,,,,640,5600,1/50,,24mm,50,7,A,1,\n';
  const c = parseClips(csv), [x, y] = c.rows;
  return c.fmt === 'CSV' && x.clip === 'B002C011' && x.roll === 'B002' && x.cam === 'B' && x.iso === '1250' && x.wb === '3200' && x.sh === '180' && x.mm === '75' && x.sc === '4' && x.shot === 'B' && x.tk === '2' && x.note === 'Buona, "voce"'
    && y.clip === 'C0042' && y.roll === '' && y.cam === '' && y.mm === '24' && y.fps === '50' && y.sh === '1/50' && c.ignored.join() === 'Clip Name,Start TC,End TC,Duration'
    && parseClips('Nome;ISO\nx;1').err === 'bad' && parseClips('<?xml version="1.0"?><NonRealTimeMeta/>').err === 'sony'
    && parseClips('CLIP NAME;Reel;Cam;wb\nA003C001;;;5600').rows[0].roll === 'A003' && parseClips('clip_name\tcamera_roll\nX1\tB004').rows[0].cam === 'B'; // alias senza maiuscole, spazi o trattini bassi
})(), 'camera CSV self-check failed');
console.assert((() => {
  const t0 = {id:'t0', clip:'A001C005', sc:'12', shot:'', tk:'9', mm:'40', t:'', iso:'', sh:'', wb:'', nd:'', fps:'', ok:true, note:'Mia nota'};
  const p = {days:[{id:'d', cams:[{id:'c', cam:'A', body:'', op:'', cards:[{id:'k', roll:'A001', media:'', takes:[t0], dl:{}}]}]}]}, d = p.days[0];
  const r = mergeClips(p, d, [{clip:'A001C005', roll:'A001', cam:'A', sc:'13', shot:'B', tk:'3', mm:'35', t:'2.8', iso:'800', sh:'', wb:'', nd:'', fps:'25', note:'dal file'},
    {clip:'A001C006', roll:'A001', cam:'A', sc:'13', shot:'B', tk:'4', mm:'35'}, {clip:'B002C001', roll:'B002', cam:'B', body:'Sony Venice 2'}, {clip:'C0042', roll:'', cam:''}]);
  const again = mergeClips(p, d, [{clip:'A001C006', roll:'A001', cam:'A', tk:'4'}]);
  return r.added === 3 && r.filled === 1 && t0.sc === '12' && t0.tk === '9' && t0.mm === '40' && t0.note === 'Mia nota' && t0.ok && t0.shot === 'B' && t0.t === '2.8' && t0.iso === '800'
    && d.cams[0].cards[0].takes.length === 2 && d.cams[1].cam === 'B' && d.cams[1].body === 'Sony Venice 2' && d.cams[1].cards[0].roll === 'B002' && d.cams[0].cards[1].roll === 'A002' && r.cards.get('A002').isNew && !r.cards.get('A001').isNew
    && again.added === 0 && again.same === 1;
})(), 'camera clip merge self-check failed');

// ---------- stato (sopra: solo funzioni pure, così i self-check dell'import girano in node) ----------
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S || !S.projects) S = {cur:null, projects:{}};
const P = () => S.projects[S.cur];
function fixP(p) {
  p.days ||= []; p.ui ||= {}; p.fps ||= '25'; p.upd ||= Date.now();
  p.days.forEach(d => { d.id ||= uid(); d.cams ||= []; d.cams.forEach(c => { c.id ||= uid(); c.cards ||= []; c.cards.forEach(k => { k.id ||= uid(); k.takes ||= []; k.dl = Object.assign({drv:'', gb:'', n:0, ok:false, at:'', fmt:false}, k.dl); k.takes.forEach(t => { t.id ||= uid(); }); }); }); });
  if (!p.days.length) p.days.push({id:uid(), date:new Date().toLocaleDateString('sv'), note:'', cams:[]});
  return p;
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
  const p = JSON.parse(hist.pop()); S.projects[p.id] = p; S.cur = p.id; lastSnap = 0; save();
  if ($('#dlg').open) $('#dlg').close();
  render(); $('#undo').disabled = !hist.length; toast(tr('Modifica annullata'));
}
// selezione corrente: giornata, macchina, card (restano valide anche dopo eliminazioni)
const D = () => { const p = P(); return p.days.find(d => d.id === p.ui.day) || p.days[0]; };
const C = () => { const d = D(); return d.cams.find(c => c.id === P().ui.cam) || d.cams[0]; };
const K = () => { const c = C(); return c && (c.cards.find(k => k.id === P().ui.card) || c.cards.at(-1)); };
const dayN = d => P().days.indexOf(d) + 1;
const dayLabel = d => [tr(`Giorno ${dayN(d)}`), dateFmt(d.date)].filter(Boolean).join(' · '); // pezzi tradotti a parte: «Giorno {0}» altrimenti si mangia la data

// ---------- schermate ----------
function go(screen, tab) {
  if (screen === 'proj' && !P()) screen = 'home';
  document.body.dataset.screen = screen;
  if (tab) document.body.dataset.tab = tab;
  sessionStorage.setItem('cr.screen', screen); sessionStorage.setItem('cr.tab', document.body.dataset.tab);
  render(); $('main .screen:not([hidden])')?.scrollTo(0, 0);
}
function render() {
  const sc = document.body.dataset.screen, tab = document.body.dataset.tab, p = P();
  $('#ttl').textContent = sc === 'proj' ? p.title : 'Camera Report';
  $$('.tabs [data-v]').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === tab));
  $$('main .screen').forEach(s => { s.hidden = sc !== 'proj' || s.id !== tab; });
  if (sc === 'home') return renderHome();
  renderDaybar();
  ({ciak:renderCiak, dit:renderDit, rep:renderRep})[tab]();
}
const parts = (...a) => a.filter(Boolean).map(x => `<span>${x}</span>`).join(' · '); // un pezzo per nodo, così ogni pezzo si traduce da solo
const allCards = p => p.days.flatMap(d => d.cams.flatMap(c => c.cards));

// ---------- home ----------
function renderHome() {
  const list = Object.values(S.projects).sort((a, b) => b.upd - a.upd);
  $('#plist').innerHTML = list.length ? list.map(p => {
    const ks = allCards(p), tk = ks.reduce((a, k) => a + k.takes.length, 0), cams = new Set(p.days.flatMap(d => d.cams.map(c => c.cam)));
    return `<article class="proj"><button class="open" data-a="open" data-id="${p.id}"><span class="ver">${parts(`${tk} ciak`, `${ks.length} card`)}</span><h3 class="notr">${esc(p.title)}</h3>
      <span class="meta">${parts(`${p.days.length} giornate`, cams.size ? `macchine ${esc([...cams].sort().join(' '))}` : '', `${ks.filter(k => !safe(k)).length} card da mettere al sicuro`)}</span></button>
      <div class="pops"><button data-a="pjson" data-id="${p.id}">JSON</button><button data-a="pdel" data-id="${p.id}">Elimina</button></div></article>`;
  }).join('') : `<div class="empty"><p>Nessun progetto. Creane uno nuovo, oppure guarda come funziona con un esempio.</p><div class="dbtns start"><button class="pri" data-a="newp">+ Nuovo progetto</button><button data-a="example">Apri l'esempio</button></div></div>`;
}

// ---------- barra della giornata (comune alle tre schede) ----------
function renderDaybar() {
  const p = P(), d = D();
  $('#daybar').innerHTML = `<div class="dwrap"><label class="sr" for="dsel">Giornata</label><select id="dsel">${p.days.map(x => `<option value="${x.id}" ${x === d ? 'selected' : ''}>${esc(dayLabel(x))}</option>`).join('')}</select>
    <button data-a="dayedit" title="Data e note della giornata">Giornata</button><button data-a="addday" title="Nuova giornata con le stesse macchine">+ Giornata</button></div>`;
}

// ---------- ciak ----------
function renderCiak() {
  const d = D(), c = C(), k = K();
  const camPills = d.cams.map(x => `<button class="pill" data-a="selcam" data-id="${x.id}" ${x === c ? 'aria-current="true"' : ''}><b class="notr">${esc(x.cam)}</b>${x.body ? ` <small class="notr">${esc(x.body)}</small>` : ''}</button>`).join('');
  let h = `<div class="pills" aria-label="Macchine">${camPills}<button class="pill add" data-a="addcam">+ Macchina</button></div>`;
  if (!c) return $('#ciak').innerHTML = h + `<div class="empty"><p>Nessuna macchina in questa giornata. Aggiungi la macchina A con il suo corpo macchina, poi le card.</p></div><p class="hint imp">${clipBtn}</p>`;
  h += `<div class="camline"><span>${parts(c.body ? `<span class="notr">${esc(c.body)}</span>` : 'Corpo macchina da segnare', c.op ? `<span class="notr">${esc(c.op)}</span>` : '')}</span><button data-a="camedit">Macchina</button></div>`;
  h += `<div class="pills" aria-label="Card">${c.cards.map(x => `<button class="pill card ${safe(x) ? 'safe' : ''}" data-a="selcard" data-id="${x.id}" ${x === k ? 'aria-current="true"' : ''}><b class="notr">${esc(x.roll)}</b> <small>${x.takes.length}</small></button>`).join('')}<button class="pill add" data-a="addcard">+ Card</button></div>`;
  if (!k) return $('#ciak').innerHTML = h + `<div class="empty"><p>Nessuna card per questa macchina. Aggiungi la prima: il roll si numera da solo (A001, A002…).</p></div>${impBtn()}`;
  h += `<div class="camline"><span>${parts(k.media ? `<span class="notr">${esc(k.media)}</span>` : '', `${k.takes.length} ciak`, stLabel(k))}</span><button data-a="cardedit">Card</button></div>`;
  h += k.takes.length ? `<div class="tlist">${k.takes.map(t => takeRow(t)).join('')}</div>` : `<p class="hint">Nessun ciak su questa card. «+ Take» crea il primo; i successivi copiano ottica e dati del precedente.</p>`;
  h += `<div class="addbar"><button class="pri big" data-a="addtake">+ Take</button><button data-a="addshot" title="Inquadratura successiva, take 1">+ Inquadratura</button></div>${impBtn()}`;
  $('#ciak').innerHTML = h;
}
const clipBtn = `<button data-a="clipimp" title="Elenco clip della macchina o dello scarico: ALE da DaVinci Resolve, Silverstack o ARRI, oppure CSV di metadati">Importa clip (ALE, CSV)</button>`;
const impBtn = () => `<p class="hint imp">${clipBtn} <button data-a="ciakimp" title="Scene, inquadrature, take e nomi clip registrati in Script Supervisor">Importa da Script Supervisor</button>${slLenses(P()).size ? ` <button data-a="slfill" title="Segna l’ottica dei ciak che non ce l’hanno, presa dalla Shot List con lo stesso titolo">Ottiche da Shot List</button>` : ''}</p>`;
const takeRow = t => `<div class="tk ${t.ok ? 'ok' : ''}"><button class="circ" data-a="circ" data-id="${t.id}" aria-pressed="${!!t.ok}" title="Buona (cerchiata)"><span class="notr">${esc(t.tk || '–')}</span></button>
  <button class="tb" data-a="tedit" data-id="${t.id}"><span class="l1"><b>${parts(`Sc. ${esc(t.sc || '–')}`, `Inq. ${esc(t.shot || '–')}`)}</b><span class="clip notr">${esc(t.clip)}</span></span>
  <span class="l2 notr">${esc(setLine(t))}</span>${t.note ? `<span class="l3 notr">${esc(t.note)}</span>` : ''}</span></button></div>`;
const copies = n => n === 1 ? '1 copia' : `${n} copie`;
const stLabel = k => k.dl.fmt ? (safe(k) ? 'Formattata' : '<b class="warn">Formattata senza 2 copie verificate</b>') : safe(k) ? 'Al sicuro' : k.dl.n ? copies(k.dl.n) : 'Da scaricare';

// un take nuovo copia il precedente (stessa card, o l'ultimo della macchina) e cambia solo take e clip
function addTake(shot) {
  const p = P(), c = C(), k = K(), prev = k.takes.at(-1) || c.cards.flatMap(x => x.takes).at(-1) || D().cams.flatMap(x => x.cards.flatMap(y => y.takes)).at(-1);
  const t = {id:uid(), sc:prev?.sc || '1', shot:prev?.shot || 'A', tk:prev ? String((parseInt(prev.tk) || 0) + 1) : '1', clip:k.takes.length ? incClip(k.takes.at(-1).clip || '') : k.roll + 'C001', ok:false, note:'',
    ...Object.fromEntries(SET.map(f => [f, prev ? prev[f] : f === 'fps' ? p.fps : DEF[f]]))};
  if (shot && prev) { t.shot = nextShot(prev.shot); t.tk = '1'; }
  snap(); k.takes.push(t); save(); renderCiak();
  $('.tlist')?.lastElementChild?.scrollIntoView({block:'nearest'});
}
const findTake = id => { for (const k of allCards(P())) { const t = k.takes.find(x => x.id === id); if (t) return [t, k]; } return []; };
function takeDlg(id) {
  const [t] = findTake(id); if (!t) return;
  const f = (k, l, ph = '', im = 'decimal') => `<label>${l}<input data-tf="${k}" class="notr" value="${esc(t[k])}" placeholder="${ph}" inputmode="${im}" autocomplete="off"></label>`;
  dialog(`<div class="dh"><h2><span class="notr">${esc(t.clip || '')}</span></h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div><input type="hidden" id="tid" value="${t.id}">
    <div class="g3">${f('sc', 'Scena', '12', 'text')}${f('shot', 'Inquadratura', 'A', 'text')}${f('tk', 'Take', '1', 'numeric')}</div>
    <div class="g3">${f('clip', 'Clip', 'A001C001', 'text')}${f('mm', 'Ottica (mm)', '35')}${f('t', 'T-stop', '2.8')}${f('iso', 'ISO / EI', '800', 'numeric')}${f('sh', 'Otturatore (°)', '180')}${f('wb', 'WB (K)', '5600', 'numeric')}${f('nd', 'ND / filtri', 'ND0.6', 'text')}${f('fps', 'FPS', '25')}
    <label class="ck"><input type="checkbox" data-tf="ok" ${t.ok ? 'checked' : ''}> Buona (cerchiata)</label></div>
    <label>Note<textarea data-tf="note" rows="2" placeholder="Fuori fuoco, flare, ripetere…">${esc(t.note)}</textarea></label>
    <div class="dbtns"><button class="dl" data-a="tdel">Elimina take</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`);
}

// ---------- scarico DIT ----------
function renderDit() {
  const d = D(), ks = d.cams.flatMap(c => c.cards.map(k => [c, k]));
  if (!ks.length) return $('#dit').innerHTML = `<div class="empty"><p>Nessuna card in questa giornata. Aggiungile nella scheda Ciak.</p></div><p class="hint imp">${clipBtn}</p>`;
  const gb = ks.reduce((a, [, k]) => a + (parseFloat(String(k.dl.gb).replace(',', '.')) || 0), 0);
  let h = `<div class="stats"><div class="stat"><b>${ks.length}</b><span>card</span></div><div class="stat"><b>${ks.filter(([, k]) => safe(k)).length}</b><span>al sicuro</span></div>
    <div class="stat"><b>${ks.filter(([, k]) => !k.dl.n).length}</b><span>da scaricare</span></div><div class="stat"><b>${Math.round(gb * 10) / 10}</b><span>GB</span></div></div>
    <p class="hint">Una card si formatta solo dopo almeno 2 copie su dischi diversi con il checksum verificato.</p><p class="hint imp">${clipBtn}</p>`;
  h += ks.map(([c, k]) => { const r = k.takes.length ? [k.takes[0].clip, k.takes.at(-1).clip].filter(Boolean) : [];
    return `<article class="dcard ${safe(k) ? 'safe' : ''} ${k.dl.fmt && !safe(k) ? 'bad' : ''}" data-k="${k.id}"><header><h3><span class="notr">${esc(k.roll)}</span></h3>
      <span class="meta">${parts(`Cam <span class="notr">${esc(c.cam)}</span>`, k.media ? `<span class="notr">${esc(k.media)}</span>` : '', `${k.takes.length} ciak`, r.length ? `<span class="notr">${esc([...new Set(r)].join(' – '))}</span>` : '')}</span><span class="st">${stLabel(k)}</span></header>
      <div class="g4"><label class="w2">Copiato su (dischi)<input data-of="drv" class="notr" value="${esc(k.dl.drv)}" placeholder="RAID-01, SHUTTLE-A"></label>
      <label>GB<input data-of="gb" inputmode="decimal" value="${esc(k.dl.gb)}" placeholder="0"></label><label>Copie<input data-of="n" type="number" min="0" max="9" inputmode="numeric" value="${k.dl.n || ''}" placeholder="0"></label>
      <label>Ora<input data-of="at" type="time" value="${esc(k.dl.at)}"></label>
      <label class="ck"><input type="checkbox" data-of="ok" ${k.dl.ok ? 'checked' : ''}> Checksum verificato</label>
      <label class="ck"><input type="checkbox" data-of="fmt" ${k.dl.fmt ? 'checked' : ''}> Card formattata</label></div></article>`; }).join('');
  $('#dit').innerHTML = h;
}

// ---------- rapporto stampabile: un foglio per macchina ----------
function renderRep() {
  const p = P(), d = D(), f = p.ui.rcam || '', cams = d.cams.filter(c => !f || c.cam === f);
  let h = `<div class="pills noprint"><button class="pill" data-a="rcam" data-v="" ${!f ? 'aria-current="true"' : ''}>Tutte</button>${d.cams.map(c => `<button class="pill" data-a="rcam" data-v="${esc(c.cam)}" ${f === c.cam ? 'aria-current="true"' : ''}>Cam <b class="notr">${esc(c.cam)}</b></button>`).join('')}<button class="pill" data-a="print">Stampa</button></div>`;
  if (!cams.length) return $('#rep').innerHTML = h + `<div class="empty"><p>Nessuna macchina in questa giornata.</p></div>`;
  h += cams.map(c => `<article class="sheet"><header class="shd"><div><span class="lbl">Rapporto di macchina</span><h2 class="notr">${esc(p.title)}</h2>
      <p>${parts(p.prod ? `<span class="notr">${esc(p.prod)}</span>` : '', esc(dayLabel(d)), d.note ? `<span class="notr">${esc(d.note)}</span>` : '')}</p></div><div class="camb notr">${esc(c.cam)}</div></header>
    <dl class="smeta"><div><dt>Corpo macchina</dt><dd class="notr">${esc(c.body || '—')}</dd></div><div><dt>Operatore</dt><dd class="notr">${esc(c.op || '—')}</dd></div>
      <div><dt>Direttore della fotografia</dt><dd class="notr">${esc(p.dop || '—')}</dd></div><div><dt>DIT</dt><dd class="notr">${esc(p.dit || '—')}</dd></div></dl>
    ${c.cards.map(k => `<h3><span class="notr">${esc(k.roll)}</span> <small>${parts(k.media ? `<span class="notr">${esc(k.media)}</span>` : '', `${k.takes.length} ciak`, k.dl.gb ? `<span class="notr">${esc(k.dl.gb)}</span> GB` : '', copies(k.dl.n || 0), k.dl.ok ? 'checksum ✓' : '', k.dl.fmt ? 'Formattata' : '')}</small></h3>
      <div class="tw"><table><thead><tr><th>Clip</th><th>Sc.</th><th>Inq.</th><th>Take</th><th>mm</th><th>T</th><th>ISO</th><th>°</th><th>K</th><th>ND / filtri</th><th>fps</th><th>Note</th></tr></thead><tbody class="notr">
      ${k.takes.map(t => `<tr><td>${esc(t.clip)}</td><td>${esc(t.sc)}</td><td>${esc(t.shot)}</td><td>${t.ok ? `<span class="ring">${esc(t.tk)}</span>` : esc(t.tk)}</td><td>${esc(t.mm)}</td><td>${esc(t.t)}</td><td>${esc(t.iso)}</td><td>${esc(t.sh)}</td><td>${esc(t.wb)}</td><td>${esc(t.nd)}</td><td>${esc(t.fps)}</td><td class="nt">${esc(t.note)}</td></tr>`).join('') || '<tr><td colspan="12">—</td></tr>'}
      </tbody></table></div>`).join('') || '<p class="hint">Nessuna card.</p>'}
    <p class="foot">${parts(`${c.cards.reduce((a, k) => a + k.takes.length, 0)} ciak`, `${c.cards.reduce((a, k) => a + k.takes.filter(t => t.ok).length, 0)} buone`, 'Camera Report')}</p></article>`).join('');
  $('#rep').innerHTML = h;
}

// ---------- esporta: le tabelle per ../assets/export.js (numeri come numeri) ----------
const nOr = v => { const n = +String(v ?? '').replace(',', '.'); return v === '' || v == null || !isFinite(n) ? v ?? '' : n; };
// tutti i ciak del progetto, una riga per take
function takeRows(p) {
  const yes = v => tr(v ? 'sì' : 'no');
  const head = ['Giornata', 'Data', 'Macchina', 'Corpo macchina', 'Card', 'Clip', 'Scena', 'Inquadratura', 'Take', 'Ottica (mm)', 'T-stop', 'ISO / EI', 'Otturatore (°)', 'WB (K)', 'ND / filtri', 'FPS', 'Buona', 'Note', 'Copiato su (dischi)', 'GB', 'Copie', 'Checksum verificato', 'Card formattata'].map(tr);
  const rows = p.days.flatMap((d, i) => d.cams.flatMap(c => c.cards.flatMap(k => k.takes.map(t => [i + 1, d.date, c.cam, c.body, k.roll, t.clip, t.sc, t.shot, nOr(t.tk), nOr(t.mm), nOr(t.t), nOr(t.iso), nOr(t.sh), nOr(t.wb), t.nd, nOr(t.fps), yes(t.ok), t.note, k.dl.drv, nOr(k.dl.gb), k.dl.n, yes(k.dl.ok), yes(k.dl.fmt)]))));
  return [head, ...rows];
}
// una riga per giornata: macchine, card, ciak, buone, GB e card ancora da scaricare
const dayRows = p => [['Giornata', 'Data', 'Note', 'Macchine', 'Card', 'Ciak', 'Buone', 'GB', 'Da scaricare'].map(tr), ...p.days.map((d, i) => {
  const ks = d.cams.flatMap(c => c.cards), ts = ks.flatMap(k => k.takes);
  return [i + 1, d.date, d.note, d.cams.map(c => c.cam).join(', '), ks.length, ts.length, ts.filter(t => t.ok).length, Math.round(ks.reduce((a, k) => a + (+nOr(k.dl.gb) || 0), 0) * 10) / 10, ks.filter(k => !k.dl.n).length];
})];

// ---------- Script Supervisor (ciak.v1): solo lettura ----------
const ciakProjects = () => { try { return JSON.parse(localStorage.getItem(CIAK_KEY))?.projects || []; } catch (e) { return []; } };
const ciakCams = t => [...new Set([t.cam, ...(t.cams || [])].filter(Boolean))];
function importCiak(p, d, cp, dayId) {
  let n = 0; const added = [];
  (cp.takes || []).filter(t => t.dayId === dayId && t.kind !== 'void').forEach(t => ciakCams(t).forEach(cam => {
    const main = cam === t.cam, roll = String((main ? t.card : t.xcards?.[cam]) || '').trim() || nextRoll(p, cam), clip = String((main ? t.clip : t.xclips?.[cam]) || '').trim();
    let c = d.cams.find(x => x.cam === cam); if (!c) d.cams.push(c = {id:uid(), cam, body:main ? t.body || '' : '', op:'', cards:[]});
    let k = c.cards.find(x => x.roll === roll); if (!k) c.cards.push(k = newCard(roll));
    const dup = k.takes.some(x => clip ? x.clip === clip : x.sc === String(t.scene) && x.shot === String(t.shot) && x.tk === String(t.take));
    if (dup) return;
    const num = v => String(v || '').replace(/^T|mm$|°$|K$/gi, '').trim(); // «T2.8», «35mm», «180°» → solo il numero
    k.takes.push(added[n] = {id:uid(), sc:String(t.scene ?? ''), shot:String(t.shot ?? ''), tk:String(t.take ?? ''), clip, mm:num(t.lens), t:num(t.stop), iso:num(t.iso), sh:num(t.shutter), wb:num(t.wb),
      nd:[t.nd && t.nd !== 'Clear' ? 'ND' + String(t.nd).replace(/^ND/i, '') : '', t.filter].filter(Boolean).join(' '), fps:String(t.fps || ''), ok:t.rating === 'ok' || !!t.fav, note:t.notes || ''});
    n++;
  }));
  slFill(p, added).forEach(([t, v]) => { t.mm = v; }); // ottica vuota → quella della Shot List
  d.cams.forEach(c => c.cards.forEach(k => k.takes.sort((a, b) => natCmp(a.clip, b.clip))));
  return n;
}

// ---------- Shot List (shotlist.v1): solo lettura, l'ottica pensata per ogni inquadratura ----------
const SL_KEY = 'shotlist.v1', SL_LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // lettere come in Shot List: niente I e O
const slLetter = i => i < SL_LET.length ? SL_LET[i] : SL_LET[Math.floor(i / SL_LET.length) - 1] + SL_LET[i % SL_LET.length];
const normT = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const up = v => String(v ?? '').trim().toUpperCase();
// «scena|inquadratura» → mm, dal progetto di Shot List con lo stesso titolo; l'inquadratura vale come lettera (B), scena+lettera (12B) o numero (2)
function slLenses(p, src) {
  let s = src; if (!s) try { s = JSON.parse(localStorage.getItem(SL_KEY)); } catch (e) {}
  const sp = Object.values(s?.projects || {}).find(x => normT(x?.title) === normT(p.title)), m = new Map();
  (sp?.scenes || []).forEach(sc => (sc.shots || []).forEach((x, i) => { if (+x.lens > 0) [slLetter(i), up(sc.num) + slLetter(i), String(i + 1)].forEach(k => m.set(up(sc.num) + '|' + k, String(+x.lens))); }));
  return m;
}
// [take, mm] per i ciak senza ottica che hanno una corrispondenza: non tocca mai un'ottica già scritta
const slFill = (p, takes, src) => { const m = slLenses(p, src); return takes.map(t => [t, !String(t.mm ?? '').trim() && m.get(up(t.sc) + '|' + up(t.shot))]).filter(x => x[1]); };
function ciakDlg() {
  const ps = ciakProjects();
  if (!ps.length) return dialog(`<div class="dh"><h2>Script Supervisor</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div><p class="hint">Nessun progetto di Script Supervisor su questo dispositivo. Apri Script Supervisor in questo stesso browser e registra i ciak: poi li ritrovi qui.</p><div class="dbtns"><button class="pri" data-a="close">Chiudi</button></div>`);
  const opts = ps.map(cp => `<optgroup label="${esc(cp.title)}">${(cp.days || []).map(d => `<option value="${esc(cp.id)}|${esc(d.id)}">${esc([tr(`Giorno ${d.n}`), dateFmt(d.date)].filter(Boolean).join(' · '))} (${(cp.takes || []).filter(t => t.dayId === d.id && t.kind !== 'void').length})</option>`).join('')}</optgroup>`).join('');
  dialog(`<div class="dh"><h2>Importa da Script Supervisor</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p class="hint">Porta in questa giornata scene, inquadrature, take e nomi clip, con i dati camera quando ci sono. Ogni macchina e ogni roll vanno al loro posto; i ciak già presenti non si duplicano.</p>
    <label>Giornata di Script Supervisor<select id="cksel">${opts}</select></label>
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="ciakdo">Importa</button></div>`);
}

// ---------- import clip: anteprima (prova su una copia del progetto), poi «Importa» come un solo passo di Annulla ----------
let clipPend = null;
async function clipFile(f) {
  const b = new Uint8Array(await f.arrayBuffer()), le = b[0] === 0xFF && b[1] === 0xFE, be = b[0] === 0xFE && b[1] === 0xFF; // Resolve a volte scrive in UTF-16
  const r = parseClips(new TextDecoder(le ? 'utf-16le' : be ? 'utf-16be' : 'utf-8').decode(b));
  if (r.err) return alert(tr(r.err === 'sony' ? 'Il file XML di Sony non è ancora supportato: dalla macchina o dal software di scarico esporta un ALE o un CSV.' : 'File non riconosciuto: serve un ALE o un CSV con una colonna per il nome delle clip.'));
  if (!r.rows.length) return alert(tr('Nessuna clip nel file.'));
  const q = JSON.parse(JSON.stringify(P())), m = mergeClips(q, q.days.find(x => x.id === D().id), r.rows);
  clipPend = r.rows;
  dialog(`<div class="dh"><h2>Importa clip</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p class="cimp-n">${parts(`<span class="notr">${esc(f.name)}</span>`, r.fmt, `${r.rows.length} clip nel file`)}</p>
    <div class="stats"><div class="stat"><b>${m.added}</b><span>nuove</span></div><div class="stat"><b>${m.filled}</b><span>da completare</span></div><div class="stat"><b>${m.same}</b><span>già presenti</span></div></div>
    <p class="hint">Le clip con lo stesso nome già presenti si completano solo nei campi vuoti: quello che hai scritto non si tocca.</p>
    ${m.cards.size ? `<h3 class="cimp-h">Card</h3><ul class="cimp-l">${[...m.cards].map(([roll, x]) => `<li><b class="notr">${esc(roll)}</b> <span>${x.n} clip</span>${x.isNew ? ' <span class="new">nuova</span>' : ''}</li>`).join('')}</ul>` : ''}
    <h3 class="cimp-h">Campi riconosciuti</h3><p class="cimp-f">${r.known.map(x => `<span>${x}</span>`).join(' · ')}</p>
    ${r.ignored.length ? `<h3 class="cimp-h">Colonne ignorate</h3><p class="cimp-f mute notr">${esc(r.ignored.join(' · '))}</p>` : ''}
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="clipdo" ${m.added + m.filled ? '' : 'disabled'}>Importa</button></div>`, 'cimp');
}

// ---------- esempio (dati inventati) ----------
function example() {
  const p = {id:uid(), title:'Il Faro di Ponente', prod:'Produzioni Immaginarie', dop:'Lia Moretti', dit:'Sam Rinaldi', fps:'25', days:[], upd:Date.now()};
  const day = (date, note) => { const d = {id:uid(), date, note, cams:[]}; p.days.push(d); return d; };
  const cam = (d, l, body, op) => { const c = {id:uid(), cam:l, body, op, cards:[]}; d.cams.push(c); return c; };
  const card = (c, media, dl, rows) => { const k = newCard(nextRoll(p, c.cam), media); Object.assign(k.dl, dl); c.cards.push(k);
    rows.forEach(([sc, shot, tk, mm, t, ok, note = '']) => k.takes.push({id:uid(), sc, shot, tk, clip:k.roll + 'C' + pad3(k.takes.length + 1), mm, t, iso:c.cam === 'A' ? '800' : '1250', sh:'180', wb:/N/.test(sc) ? '3200' : '5600', nd:c.cam === 'A' ? 'ND0.6' : 'ND0.9', fps:'25', ok, note})); };
  const t = new Date(), iso = n => { const x = new Date(t); x.setDate(t.getDate() + n); return x.toLocaleDateString('sv'); };
  const d1 = day(iso(-1), 'Faro, scogliera'), a = cam(d1, 'A', 'ARRI Alexa 35', 'Dario Conti'), b = cam(d1, 'B', 'Sony Venice 2', 'Noemi Galli');
  card(a, 'Codex 1TB', {drv:'RAID-01, SHUTTLE-A', gb:'412', n:2, ok:true, at:'11:40', fmt:true},
    [['4', 'A', '1', '32', '4', false, 'Gabbiano in campo'], ['4', 'A', '2', '32', '4', true], ['4', 'B', '1', '75', '2.8', false], ['4', 'B', '2', '75', '2.8', true, 'Buona per la voce'], ['5', 'A', '1', '25', '5.6', true]]);
  card(a, 'Codex 1TB', {drv:'RAID-01', gb:'288', n:1, ok:true, at:'16:05'}, [['5', 'B', '1', '50', '2.8', false, 'Fuori fuoco a metà'], ['5', 'B', '2', '50', '2.8', true], ['6', 'A', '1', '18', '8', true]]);
  card(b, 'CFexpress 512GB', {}, [['4', 'A', '1', '85', '2', false], ['4', 'A', '2', '85', '2', true], ['4', 'B', '1', '135', '2.8', true, 'Primo piano del guardiano'], ['5', 'A', '1', '85', '2.8', true]]);
  const d2 = day(iso(0), 'Interni casa del guardiano'), a2 = cam(d2, 'A', 'ARRI Alexa 35', 'Dario Conti');
  card(a2, 'Codex 1TB', {}, [['12N', 'A', '1', '40', '1.8', false, 'Lampada che sfarfalla'], ['12N', 'A', '2', '40', '1.8', true]]);
  p.ui = {day:d1.id};
  return fixP(p);
}

// ---------- dialoghi ----------
function dialog(html, cls = '') { const g = $('#dlg'); g.className = cls; g.innerHTML = `<div class="db">${html}</div>`; if (!g.open) { g.showModal(); (g.querySelector('[autofocus]') || g).focus(); } }
function open(id) { S.cur = id; hist.length = 0; $('#undo').disabled = true; save(); go('proj', 'ciak'); }
const fld = (attr, k, l, v, extra = '') => `<label>${l}<input data-${attr}="${k}" class="notr" value="${esc(v)}" ${extra}></label>`;

// campi: take (tf), macchina (cf), card (kf), giornata (df), progetto (pf), scarico (of)
function onField(e) {
  const el = e.target, v = el.type === 'checkbox' ? el.checked : el.value, live = e.type === 'input';
  if (el.dataset.tf) { const [t] = findTake($('#tid').value); if (!t) return; snap(); t[el.dataset.tf] = typeof v === 'string' ? v.trim() : v; save(); if (!live) renderCiak(); if (el.dataset.tf === 'clip') $('#dlg h2 span').textContent = t.clip; }
  if (el.dataset.cf) { snap(); C()[el.dataset.cf] = el.dataset.cf === 'cam' ? v.trim().toUpperCase() : v; save(); if (!live) render(); }
  if (el.dataset.kf) { snap(); K()[el.dataset.kf] = el.dataset.kf === 'roll' ? v.trim().toUpperCase() : v; save(); if (!live) render(); }
  if (el.dataset.df) { snap(); D()[el.dataset.df] = v; if (el.dataset.df === 'date') P().days.sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1); save(); if (!live) render(); }
  if (el.dataset.pf) { snap(); P()[el.dataset.pf] = v; save(); $('#ttl').textContent = P().title; }
  if (el.dataset.of && !live) {
    const k = allCards(P()).find(x => x.id === el.closest('[data-k]').dataset.k), f = el.dataset.of;
    if (f === 'fmt' && v && !(k.dl.n >= 2 && k.dl.ok) && !confirm(tr('Servono almeno 2 copie con il checksum verificato prima di formattare. Segnarla formattata lo stesso?'))) { el.checked = false; return; }
    snap(); k.dl[f] = f === 'n' ? Math.max(0, parseInt(v) || 0) : v;
    if (!k.dl.at && (f === 'n' || f === 'ok') && v) k.dl.at = nowHM(); // ora dello scarico, se non segnata
    save(); renderDit();
  }
}
document.addEventListener('input', onField);
document.addEventListener('change', e => { if (e.target.id === 'dsel') { P().ui.day = e.target.value; save(); return render(); } onField(e); });
$('#dlg').addEventListener('close', () => { if (document.body.dataset.screen === 'proj') render(); });

// ---------- azioni ----------
const A = {
  back: () => document.body.dataset.screen === 'home' ? location.href = '../app/' : go('home'),
  tab: b => go('proj', b.dataset.v),
  open: b => open(b.dataset.id),
  example: () => { location.href = '../app/?esempio=camera'; }, // il demo completo, uguale in tutte le app
  newp: () => dialog(`<div class="dh"><h2>Nuovo progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input id="np_t" class="notr" autofocus placeholder="Titolo del film, dello spot o della serie"></label>
    <div class="g3"><label>Macchina A<input id="np_b" class="notr" placeholder="Corpo macchina, es. ARRI Alexa 35"></label><label>FPS<input id="np_f" value="25" inputmode="decimal"></label></div>
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="create">Crea</button></div>`),
  create: () => { const p = fixP({id:uid(), title:$('#np_t').value.trim() || tr('Senza titolo'), prod:'', dop:'', dit:'', fps:$('#np_f').value.trim() || '25', days:[]});
    p.days[0].cams.push({id:uid(), cam:'A', body:$('#np_b').value.trim(), op:'', cards:[]}); S.projects[p.id] = p; $('#dlg').close(); open(p.id); },
  pdel: b => { const p = S.projects[b.dataset.id]; if (!confirm(tr(`Eliminare «${p.title}»? Non si può annullare.`))) return; delete S.projects[p.id]; if (S.cur === p.id) S.cur = null; save(); renderHome(); },
  pjson: b => { const p = b.dataset.id ? S.projects[b.dataset.id] : P(); download(`CameraReport_${p.title.replace(/[^\w]+/g, '_')}.json`, {app:'camera', project:p}); },
  backup: () => download(`CameraReport_backup_${new Date().toLocaleDateString('sv')}.json`, {app:'camera', projects:S.projects}),
  imp: () => $('#impf').click(),
  settings: () => { const p = P(); dialog(`<div class="dh"><h2>Progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    ${fld('pf', 'title', 'Titolo', p.title)}${fld('pf', 'prod', 'Produzione', p.prod)}
    <div class="g3">${fld('pf', 'dop', 'Direttore della fotografia', p.dop)}${fld('pf', 'dit', 'DIT', p.dit)}${fld('pf', 'fps', 'FPS di progetto', p.fps, 'inputmode="decimal"')}</div>
    <div class="dbtns"><button data-a="pjson">Scarica JSON del progetto</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`); },
  export: () => { const p = P(); CinemaExport.open({name:`CameraReport_${p.title}`, title:`Camera Report · ${p.title}`, pdf:A.print,
    tables:() => [{name:tr('Ciak'), rows:takeRows(p)}, {name:tr('Giornate'), rows:dayRows(p)}],
    extra:[{label:'JSON', note:tr('Backup del progetto, da riaprire su un altro telefono'), run:() => A.pjson({dataset:{}})}]}); },
  print: () => { if (document.body.dataset.tab !== 'rep') go('proj', 'rep'); setTimeout(() => window.print(), 50); },
  // giornate
  addday: () => { const p = P(), last = p.days.at(-1), t = last?.date ? new Date(last.date + 'T12:00') : new Date(); t.setDate(t.getDate() + 1);
    const d = {id:uid(), date:t.toLocaleDateString('sv'), note:'', cams:(last?.cams || []).map(c => ({id:uid(), cam:c.cam, body:c.body, op:c.op, cards:[]}))};
    snap(); p.days.push(d); p.ui.day = d.id; save(); render(); toast(tr('Giornata aggiunta con le stesse macchine')); },
  dayedit: () => { const d = D(); dialog(`<div class="dh"><h2>${esc(dayLabel(d))}</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Data<input type="date" data-df="date" value="${esc(d.date)}"></label>${fld('df', 'note', 'Location e note', d.note, 'placeholder="Es. faro, scogliera"')}
    <div class="dbtns">${P().days.length > 1 ? '<button class="dl" data-a="daydel">Elimina giornata</button>' : ''}<span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`); },
  daydel: () => { const p = P(), d = D(), n = d.cams.reduce((a, c) => a + c.cards.reduce((x, k) => x + k.takes.length, 0), 0);
    if (!confirm(tr(`Eliminare la giornata e i suoi ${n} ciak?`))) return; snap(); p.days = p.days.filter(x => x !== d); p.ui.day = p.days[0].id; save(); $('#dlg').close(); },
  // macchine
  selcam: b => { P().ui.cam = b.dataset.id; P().ui.card = null; save(); renderCiak(); },
  addcam: () => { const d = D(), used = new Set(d.cams.map(c => c.cam)), l = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(x => !used.has(x));
    const c = {id:uid(), cam:l, body:'', op:'', cards:[]}; snap(); d.cams.push(c); P().ui.cam = c.id; save(); renderCiak(); A.camedit(); },
  camedit: () => { const c = C(); dialog(`<div class="dh"><h2>Cam <span class="notr">${esc(c.cam)}</span></h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="g3">${fld('cf', 'cam', 'Lettera', c.cam, 'maxlength="2" autocapitalize="characters"')}<label class="w2">Corpo macchina<input data-cf="body" class="notr" value="${esc(c.body)}" placeholder="ARRI Alexa 35, Sony Venice 2, RED V-Raptor…" autofocus></label></div>
    ${fld('cf', 'op', 'Operatore', c.op)}
    <div class="dbtns"><button class="dl" data-a="camdel">Elimina macchina</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`); },
  camdel: () => { const d = D(), c = C(), n = c.cards.reduce((a, k) => a + k.takes.length, 0); if (!confirm(tr(`Eliminare la macchina ${c.cam} con le sue card e ${n} ciak?`))) return; snap(); d.cams = d.cams.filter(x => x !== c); save(); $('#dlg').close(); },
  // card
  selcard: b => { P().ui.card = b.dataset.id; save(); renderCiak(); },
  addcard: () => { const c = C(), k = newCard(nextRoll(P(), c.cam), c.cards.at(-1)?.media || ''); snap(); c.cards.push(k); P().ui.card = k.id; save(); renderCiak(); toast(tr(`Nuova card ${k.roll}`)); },
  cardedit: () => { const k = K(); dialog(`<div class="dh"><h2>Card <span class="notr">${esc(k.roll)}</span></h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="g3">${fld('kf', 'roll', 'Roll', k.roll, 'autocapitalize="characters"')}<label class="w2">Supporto<input data-kf="media" class="notr" value="${esc(k.media)}" placeholder="Codex 1TB, CFexpress 512GB…"></label></div>
    <p class="hint">Lo scarico, le copie e il checksum di questa card si segnano nella scheda Scarico DIT.</p>
    <div class="dbtns"><button class="dl" data-a="carddel">Elimina card</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`); },
  carddel: () => { const c = C(), k = K(); if (!confirm(tr(`Eliminare la card ${k.roll} e i suoi ${k.takes.length} ciak?`))) return; snap(); c.cards = c.cards.filter(x => x !== k); P().ui.card = null; save(); $('#dlg').close(); },
  // ciak
  addtake: () => addTake(false),
  addshot: () => addTake(true),
  circ: b => { const [t] = findTake(b.dataset.id); snap(); t.ok = !t.ok; save(); renderCiak(); },
  tedit: b => takeDlg(b.dataset.id),
  tdel: () => { const [t, k] = findTake($('#tid').value); snap(); k.takes = k.takes.filter(x => x !== t); save(); $('#dlg').close(); toast(tr('Take eliminato')); },
  ciakimp: ciakDlg,
  clipimp: () => $('#clipf').click(),
  clipdo: () => { if (!clipPend) return; lastSnap = 0; snap(); const m = mergeClips(P(), D(), clipPend); clipPend = null; save(); $('#dlg').close(); toast(tr(`${m.added} clip importate, ${m.filled} completate`)); },
  ciakdo: () => { const [pid, did] = $('#cksel').value.split('|'), cp = ciakProjects().find(x => x.id === pid); if (!cp) return;
    snap(); const n = importCiak(P(), D(), cp, did); save(); $('#dlg').close(); toast(tr(`${n} ciak importati`)); },
  slfill: () => { const f = slFill(P(), allCards(P()).flatMap(k => k.takes)); if (f.length) { snap(); f.forEach(([t, v]) => { t.mm = v; }); save(); renderCiak(); }
    toast(f.length ? tr(`Ottica segnata su ${f.length} ciak`) : tr('Nessun ciak senza ottica da completare')); },
  undo,
  rcam: b => { P().ui.rcam = b.dataset.v; save(); renderRep(); },
  close: () => $('#dlg').close(),
  lang: () => switchLang($('#lang').value)
};
function download(name, data, type = 'application/json') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 1)], {type})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
document.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a && a.tagName !== 'SELECT' && A[a.dataset.a]) A[a.dataset.a](a, e); });
$('#lang').addEventListener('change', A.lang);
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !e.target.closest('input,textarea') && document.body.dataset.screen === 'proj') { e.preventDefault(); undo(); } });
$('#dlg').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'np_t') { e.preventDefault(); A.create(); } });
$('#impf').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'camera' || !(d.projects || d.project)) throw 0;
    const list = d.projects ? Object.values(d.projects) : [d.project];
    list.forEach(p => { if (!Array.isArray(p.days)) throw 0; if (d.project) p.id = uid(); S.projects[p.id] = fixP(p); });
    save(); renderHome(); toast(tr(`${list.length} progetti importati`));
  } catch (err) { alert(tr('File non valido: serve un JSON scaricato da Camera Report.')); }
});
$('#clipf').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) clipFile(f).catch(() => alert(tr('File non riconosciuto: serve un ALE o un CSV con una colonna per il nome delle clip.'))); });
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

// avvio: ?lang=xx sceglie la lingua, ?demo apre l'esempio (per le anteprime)
const Q = new URLSearchParams(location.search);
if (LOCALE[Q.get('lang')]) { localStorage.setItem('cr.lang', Q.get('lang')); localStorage.setItem('cinema-lang', Q.get('lang')); }
$('#lang').innerHTML = LANGS.map(([k, l]) => `<option value="${k}" lang="${k}">${l}</option>`).join('');
setLang(localStorage.getItem('cinema-lang') || localStorage.getItem('cr.lang') || autoLang());
document.body.dataset.tab = Q.get('tab') || sessionStorage.getItem('cr.tab') || 'ciak';
if (Q.has('demo')) { let p = Object.values(S.projects).find(x => x.title === 'Il Faro di Ponente'); if (!p) { p = example(); S.projects[p.id] = p; } S.cur = p.id; save(); go('proj'); }
else go(sessionStorage.getItem('cr.screen') || 'home');
// progetto scelto nella home di Cinema (?progetto=Titolo): apre quello con lo stesso titolo; se manca, propone di crearlo col titolo già scritto.
// Il progetto d'esempio di Cinema invece si costruisce da solo, prendendo i dati dalle altre app come farebbe chi lo usa
function fromHub(openIt, create, demo) {
  const t = new URLSearchParams(location.search).get('progetto'), n = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t?.trim()) return; history.replaceState(history.state, '', location.pathname);
  const same = x => n(x) === n(t);
  if (!openIt(same)) (demo && same('Esempio · I pomodori della nonna') ? demo : create)(t.trim(), same);
}
fromHub(same => { const p = Object.values(S.projects).find(x => same(x.title)); if (p) open(p.id); return p; }, t => { go('home'); A.newp(); $('#np_t').value = t; }, (t, same) => { const cp = ciakProjects().find(x => same(x.title)), p = {id:uid(), title:t, prod:'Produzioni Immaginarie', dop:'', dit:'', fps:'25', days:[], upd:Date.now()};
  (cp?.days || []).forEach(cd => { const d = {id:uid(), date:cd.date, note:'', cams:[]}; p.days.push(d); importCiak(p, d, cp, cd.id); });
  S.projects[p.id] = fixP(p); open(p.id); });
// un'altra scheda ha scritto questi progetti, o qui è cambiato il titolo: vedi ../assets/progetti.js
Progetti.sync('camera', s => { const cur = S.cur; S = s?.projects ? s : {cur:null, projects:{}}; Object.values(S.projects).forEach(fixP); S.cur = S.projects[cur] ? cur : null; hist.length = 0; $('#undo').disabled = true; if ($('#dlg').open) $('#dlg').close(); go(document.body.dataset.screen); }, () => P() && [P().id, P().title]);
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// i self-check dell'import clip (sopra «stato») girano anche in node, dalla cartella camera/:
// node -e "globalThis.MutationObserver=class{};console.assert=(c,m)=>{if(!c)throw Error(m)};eval(require('fs').readFileSync('app.js','utf8').split('// ---------- stato (sopra')[0]);console.log('ok')"
// self-check: numerazione di roll, clip e inquadrature; esempio coerente; import da Supervisor senza doppioni; righe dell'export
console.assert(incClip('A001C009') === 'A001C010' && incClip('C0099') === 'C0100' && nextShot('A') === 'B' && nextShot('3') === '4' && nextShot('12B') === '12C', 'camera numbering self-check failed');
console.assert((() => { const p = example(); return nextRoll(p, 'A') === 'A004' && nextRoll(p, 'B') === 'B002' && nextRoll(p, 'C') === 'C001' && p.days[0].cams[0].cards[0].takes[4].clip === 'A001C005' && safe(p.days[0].cams[0].cards[0]) && !safe(p.days[0].cams[0].cards[1]); })(), 'camera example self-check failed');
console.assert((() => { const p = example(), d = p.days[1], cp = {takes:[{dayId:'x', scene:'7', shot:'A', take:1, cam:'A', cams:['A', 'B'], card:'A003', clip:'A003C003', xcards:{B:'B002'}, xclips:{B:'B002C001'}, lens:'35mm', stop:'T2', rating:'ok'}]};
  const n1 = importCiak(p, d, cp, 'x'), n2 = importCiak(p, d, cp, 'x'), b = d.cams.find(c => c.cam === 'B'), t = d.cams[0].cards[0].takes.at(-1);
  return n1 === 2 && n2 === 0 && b.cards[0].roll === 'B002' && t.mm === '35' && t.t === '2' && t.ok && takeRows(p).length === 1 + allCards(p).reduce((a, k) => a + k.takes.length, 0); })(), 'camera import self-check failed');
console.assert((() => { const src = {projects:{x:{title:'Prova  Ottiche', scenes:[{num:'3', shots:[{lens:''}, {lens:'50'}]}]}}}, ts = [{sc:'3', shot:'B', mm:''}, {sc:'3', shot:'3b', mm:''}, {sc:'3', shot:'2', mm:'85'}, {sc:'3', shot:'A', mm:''}, {sc:'4', shot:'B', mm:''}];
  const f = slFill({title:'Prova Ottiche'}, ts, src); return f.length === 2 && f[0][0] === ts[0] && f[0][1] === '50' && f[1][0] === ts[1]; })(), 'camera shot list lens self-check failed');
