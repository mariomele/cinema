'use strict';
// Sound Report (rapporto del fonico): progetti → giornate (un roll del registratore ciascuna) → take con file, timecode e tracce.
// Dati in localStorage 'sound.v1' = {v:1, projects:[…]}: un'altra app legge questa forma, non cambiarla. Progetto aperto e giornata scelta stanno a parte in 'sound.ui'.
// Legge (senza mai scriverci) i ciak di Script Supervisor.
const KEY = 'sound.v1', UI_KEY = 'sound.ui', CIAK_KEY = 'ciak.v1', DEMO = 'Esempio · I pomodori della nonna';
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pad = (n, w = 3) => String(n).padStart(w, '0');

// ---------- lingue: l'interfaccia è scritta in italiano; i18n.js traduce ogni testo (o modello con {0}…), come in Camera Report ----------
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
  document.title = tr('Sound Report · Rapporto del fonico');
  $('#lang').value = LANG;
}
function switchLang(l) {
  localStorage.setItem('cinema-lang', l); // una lingua per la home e tutte le app
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (trOrig.has(n) && trDone.get(n) === n.nodeValue) { n.nodeValue = trOrig.get(n); trOrig.delete(n); trDone.delete(n); }
  for (const el of document.body.querySelectorAll('[placeholder],[aria-label],[title]')) { const o = trOrig.get(el); if (o) { for (const a in o) el.setAttribute(a, o[a]); trOrig.delete(el); } }
  setLang(l); render();
}
const autoLang = () => (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase()).find(x => LOCALE[x]) || 'en';
const dateFmt = (iso, opt = {weekday:'short', day:'numeric', month:'short'}) => { const d = new Date(iso + 'T12:00'); return iso && !isNaN(d) ? d.toLocaleDateString(LOCALE[LANG], opt) : ''; };

// ---------- modello ----------
// progetto {id, title, prod, mixer, recorder, fps, sr, bits, tcMode:'free run'|'rec run', tracks:[{n, name}], days:[giornata]}
// giornata {id, date, label, roll:'S001', takes:[take]}
// take {id, scene, shot, take, file:'S001T012.WAV', tcIn:'HH:MM:SS:FF', tcOut, tracks (solo se diverse dal progetto), good:true|false|null, kind:'sync'|'wild'|'roomtone', note}
const KINDS = {sync:'Sincrono', wild:'Wild track', roomtone:'Room tone'};
const DEF_TRACKS = () => [{n:1, name:'MIX'}, {n:2, name:'BOOM'}];
const newDay = (roll, date = new Date().toLocaleDateString('sv')) => ({id:uid(), date, label:'', roll, takes:[]});
function fixP(p) {
  for (const k of ['title', 'prod', 'mixer', 'recorder']) p[k] = String(p[k] ?? '');
  for (const [k, v] of Object.entries({fps:'25', sr:'48 kHz', bits:'24'})) p[k] = String(p[k] || v);
  if (p.tcMode !== 'rec run') p.tcMode = 'free run';
  if (!Array.isArray(p.tracks) || !p.tracks.length) p.tracks = DEF_TRACKS();
  if (!Array.isArray(p.days)) p.days = [];
  p.days.forEach(d => { d.id ||= uid(); d.label ??= ''; d.roll ||= 'S001'; if (!Array.isArray(d.takes)) d.takes = [];
    d.takes.forEach(t => { t.id ||= uid(); for (const k of ['scene', 'shot', 'take', 'file', 'tcIn', 'tcOut', 'tracks', 'note']) t[k] = String(t[k] ?? ''); if (t.good !== true && t.good !== false) t.good = null; if (!KINDS[t.kind]) t.kind = 'sync'; }); });
  if (!p.days.length) p.days.push(newDay('S001'));
  return p;
}
// prossimo roll del progetto: S001, S002… (stessa lettera dell'ultimo)
const nextRoll = p => { const rs = p.days.map(d => /^(\D*)(\d+)/.exec(d.roll)).filter(Boolean); return (rs.at(-1)?.[1] || 'S') + pad(1 + Math.max(0, ...rs.map(m => +m[2]))); };
// file suggerito: roll + numero progressivo nella giornata, S001T012.WAV
const fileFor = d => d.roll + 'T' + pad(1 + Math.max(0, ...d.takes.map(t => +(/T(\d+)(?:\.\w+)?$/i.exec(t.file)?.[1] || 0)))) + '.WAV';
const nextShot = v => { v = String(v || '').trim(); if (/^\d+$/.test(v)) return String(+v + 1); const m = /^(.*?)([A-Y])$/i.exec(v); return m ? m[1] + String.fromCharCode(m[2].charCodeAt(0) + 1) : v ? v + 'A' : 'A'; };
// timecode: 8 cifre diventano HH:MM:SS:FF; somma di secondi a un TC (non drop frame)
const tcNorm = v => { v = String(v ?? '').trim(); const d = v.replace(/\D/g, ''); return d.length === 8 && /^[\d:;.\s]+$/.test(v) ? d.match(/../g).join(':') : v; };
const tcAdd = (tc, sec, fps) => { const m = /^(\d\d):(\d\d):(\d\d)[:;](\d\d)$/.exec(tc), f = Math.round(parseFloat(String(fps).replace(',', '.'))) || 25; if (!m) return '';
  let n = ((+m[1] * 60 + +m[2]) * 60 + +m[3]) * f + +m[4] + Math.round(sec * f); n = ((n % (86400 * f)) + 86400 * f) % (86400 * f);
  return [Math.floor(n / f / 3600), Math.floor(n / f / 60) % 60, Math.floor(n / f) % 60, n % f].map(x => pad(x, 2)).join(':'); };
const trackLine = ts => ts.map(t => `${t.n} ${t.name}`).join(' · ');
const parseTracks = s => String(s).split(/\n|·/).map(x => x.trim()).filter(Boolean).map((x, i) => { const m = /^(\d+)[\s.:)-]*(.*)$/.exec(x); return m ? {n:+m[1], name:m[2].trim()} : {n:i + 1, name:x}; });

let S, U;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S || !Array.isArray(S.projects)) S = {v:1, projects:[]};
S.v = 1; S.projects = S.projects.filter(p => p && typeof p === 'object').map(fixP);
try { U = JSON.parse(localStorage.getItem(UI_KEY)); } catch (e) {}
if (!U || typeof U !== 'object') U = {}; U.day ||= {};
const P = () => S.projects.find(p => p.id === U.cur);
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(UI_KEY, JSON.stringify(U)); } catch (e) { alert(tr('Memoria del browser piena: scarica un backup e togli i progetti vecchi.')); }
}
// annulla: istantanee del progetto aperto
const hist = []; let lastSnap = 0;
function snap() { const t = Date.now(); if (t - lastSnap > 800) { hist.push(JSON.stringify(P())); if (hist.length > 60) hist.shift(); } lastSnap = t; $('#undo').disabled = false; }
function undo() {
  if (!hist.length) return;
  const p = JSON.parse(hist.pop()), i = S.projects.findIndex(x => x.id === p.id); if (i < 0) S.projects.push(p); else S.projects[i] = p;
  U.cur = p.id; lastSnap = 0; save();
  if ($('#dlg').open) $('#dlg').close();
  render(); $('#undo').disabled = !hist.length; toast(tr('Modifica annullata'));
}
const D = () => { const p = P(); return p.days.find(d => d.id === U.day[p.id]) || p.days[0]; };
const dayN = d => P().days.indexOf(d) + 1;
const dayLabel = d => [tr(`Giorno ${dayN(d)}`), dateFmt(d.date), d.label].filter(Boolean).join(' · ');
const allTakes = p => p.days.flatMap(d => d.takes);

// ---------- schermate ----------
function go(screen, tab) {
  if (screen === 'proj' && !P()) screen = 'home';
  document.body.dataset.screen = screen;
  if (tab) document.body.dataset.tab = tab;
  sessionStorage.setItem('sr.screen', screen); sessionStorage.setItem('sr.tab', document.body.dataset.tab);
  render(); $('main .screen:not([hidden])')?.scrollTo(0, 0);
}
function render() {
  const sc = document.body.dataset.screen, tab = document.body.dataset.tab, p = P();
  $('#ttl').textContent = sc === 'proj' ? p.title : 'Sound Report';
  $$('.tabs [data-v]').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === tab));
  $$('main .screen').forEach(s => { s.hidden = sc !== 'proj' || s.id !== tab; });
  if (sc === 'home') return renderHome();
  renderDaybar();
  ({take:renderTakes, rep:renderRep})[tab]();
}
const parts = (...a) => a.filter(Boolean).map(x => `<span>${x}</span>`).join(' · '); // un pezzo per nodo, così ogni pezzo si traduce da solo
const nt = v => `<span class="notr">${esc(v)}</span>`;

// ---------- home ----------
function renderHome() {
  const list = S.projects.slice().reverse();
  $('#plist').innerHTML = list.length ? list.map(p => {
    const ts = allTakes(p), rolls = p.days.map(d => d.roll);
    return `<article class="proj"><button class="open" data-a="open" data-id="${esc(p.id)}"><span class="ver">${parts(`${ts.length} take`, `${ts.filter(t => t.good).length} buone`)}</span><h3 class="notr">${esc(p.title)}</h3>
      <span class="meta">${parts(p.days.length === 1 ? "1 giornata" : `${p.days.length} giornate`, rolls.length ? nt([...new Set([rolls[0], rolls.at(-1)])].join(' – ')) : '', p.recorder ? nt(p.recorder) : '')}</span></button>
      <div class="pops"><button data-a="pjson" data-id="${esc(p.id)}">JSON</button><button data-a="pdel" data-id="${esc(p.id)}">Elimina</button></div></article>`;
  }).join('') : `<div class="empty"><p>Nessun progetto. Creane uno nuovo, oppure guarda come funziona con un esempio.</p><div class="dbtns start"><button class="pri" data-a="newp">+ Nuovo progetto</button><button data-a="example">Apri l'esempio</button></div></div>`;
}

// ---------- barra della giornata (comune alle due schede) ----------
function renderDaybar() {
  const p = P(), d = D();
  $('#daybar').innerHTML = `<div class="dwrap"><label class="sr" for="dsel">Giornata</label><select id="dsel" class="notr">${p.days.map(x => `<option value="${esc(x.id)}" ${x === d ? 'selected' : ''}>${esc(dayLabel(x))} · ${esc(x.roll)}</option>`).join('')}</select>
    <button data-a="dayedit" title="Data, roll e note della giornata">Giornata</button><button data-a="addday" title="Nuova giornata con il roll successivo">+ Giornata</button></div>`;
}

// ---------- take ----------
function renderTakes() {
  const p = P(), d = D(), good = d.takes.filter(t => t.good).length;
  let h = `<div class="camline"><span>${parts(`Roll ${nt(d.roll)}`, `${d.takes.length} take`, `${good} buone`, p.recorder ? nt(p.recorder) : '')}</span><button data-a="dayedit">Roll</button></div>`;
  h += d.takes.length ? `<div class="tlist">${d.takes.map(takeRow).join('')}</div>` : `<p class="hint">Nessun take in questo roll. «+ Take» crea il primo; i successivi copiano scena e inquadratura e propongono il nome del file.</p>`;
  h += `<div class="addbar"><button class="pri big" data-a="addtake">+ Take</button><button data-a="addshot" title="Inquadratura successiva, take 1">+ Inquadratura</button></div>`;
  h += `<p class="hint imp"><button data-a="ciakimp" title="Scene, inquadrature e take registrati in Script Supervisor">Importa da Script Supervisor</button></p>`;
  $('#take').innerHTML = h;
}
const goodLbl = g => g === true ? 'Buona' : g === false ? 'NG' : 'Da valutare';
const takeRow = t => `<div class="tk ${t.good === true ? 'ok' : t.good === false ? 'ng' : ''}"><button class="circ" data-a="good" data-id="${esc(t.id)}" title="Buona, NG o da valutare" aria-label="${esc(tr(goodLbl(t.good)))}"><span class="notr">${esc(t.kind === 'sync' ? t.take || '–' : t.kind === 'wild' ? 'WT' : 'RT')}</span></button>
  <button class="tb" data-a="tedit" data-id="${esc(t.id)}"><span class="l1"><b>${t.kind === 'roomtone' ? '<span>Room tone</span>' : parts(`Sc. ${nt(t.scene || '–')}`, t.shot || t.kind === 'sync' ? `Inq. ${nt(t.shot || '–')}` : '', t.kind === 'wild' ? 'Wild track' : '')}</b><span class="clip notr">${esc(t.file)}</span></span>
  ${t.tcIn || t.tcOut || t.tracks ? `<span class="l2">${parts(t.tcIn || t.tcOut ? nt(`${t.tcIn || '…'} – ${t.tcOut || '…'}`) : '', t.tracks ? nt(t.tracks) : '')}</span>` : ''}${t.note ? `<span class="l3 notr">${esc(t.note)}</span>` : ''}${t.good === false ? '<span class="l3 bad">NG</span>' : ''}</span></button></div>`;

// un take nuovo copia scena e inquadratura del precedente, aumenta il numero e propone il file successivo del roll
function addTake(shot) {
  const p = P(), d = D(), prev = [...d.takes].reverse().find(t => t.kind === 'sync') || allTakes(p).filter(t => t.kind === 'sync').at(-1);
  const t = {id:uid(), scene:prev?.scene || '1', shot:prev?.shot || 'A', take:prev ? String((parseInt(prev.take) || 0) + 1) : '1', file:fileFor(d), tcIn:'', tcOut:'', tracks:'', good:null, kind:'sync', note:''};
  if (shot && prev) { t.shot = nextShot(prev.shot); t.take = '1'; }
  snap(); d.takes.push(t); save(); renderTakes();
  $('.tlist')?.lastElementChild?.scrollIntoView({block:'nearest'});
}
const findTake = id => { for (const d of P().days) { const t = d.takes.find(x => x.id === id); if (t) return [t, d]; } return []; };
function takeDlg(id) {
  const [t] = findTake(id); if (!t) return;
  const f = (k, l, ph = '', im = 'text', x = '') => `<label${x}>${l}<input data-tf="${k}" class="notr" value="${esc(t[k])}" placeholder="${esc(ph)}" inputmode="${im}" autocomplete="off" spellcheck="false"></label>`;
  dialog(`<div class="dh"><h2><span class="notr">${esc(t.file || '')}</span></h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div><input type="hidden" id="tid" value="${esc(t.id)}">
    <div class="seg" role="group" aria-label="Tipo">${Object.entries(KINDS).map(([k, l]) => `<button data-a="kind" data-v="${k}" aria-pressed="${t.kind === k}">${l}</button>`).join('')}</div>
    <div class="g3">${f('scene', 'Scena', '12')}${f('shot', 'Inquadratura', 'A')}${f('take', 'Take', '1', 'numeric')}</div>
    ${f('file', 'File', 'S001T001.WAV')}
    <div class="g2">${f('tcIn', 'TC in', 'HH:MM:SS:FF', 'numeric')}${f('tcOut', 'TC out', 'HH:MM:SS:FF', 'numeric')}</div>
    ${f('tracks', 'Tracce (se diverse dal progetto)', trackLine(P().tracks))}
    <div class="seg" role="group" aria-label="Valutazione">${[[true, 'Buona'], [false, 'NG'], [null, 'Da valutare']].map(([v, l]) => `<button data-a="setgood" data-v="${v}" aria-pressed="${t.good === v}">${l}</button>`).join('')}</div>
    <label>Note<textarea data-tf="note" rows="2" placeholder="Aereo, vento, fruscio del radiomicrofono…">${esc(t.note)}</textarea></label>
    <div class="dbtns"><button class="dl" data-a="tdel">Elimina take</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`);
}

// ---------- rapporto stampabile: il foglio della giornata ----------
function renderRep() {
  const p = P(), d = D(), ts = d.takes;
  const row = t => `<tr class="${t.good === false ? 'ngr' : ''}"><td>${esc(t.file)}</td><td>${esc(t.scene)}</td><td>${esc(t.shot)}</td><td>${t.good && t.take ? `<span class="ring">${esc(t.take || '–')}</span>` : esc(t.take)}</td><td>${esc(t.tcIn)}</td><td>${esc(t.tcOut)}</td><td>${esc(t.tracks)}</td>
    <td class="tr">${t.kind === 'sync' ? (t.good === false ? 'NG' : '') : esc(tr(KINDS[t.kind]))}</td><td class="nt">${esc(t.note)}</td></tr>`;
  $('#rep').innerHTML = `<div class="pills noprint"><button class="pill" data-a="print">Stampa</button></div>
    <article class="sheet"><header class="shd"><div><span class="lbl">Rapporto del fonico</span><h2 class="notr">${esc(p.title)}</h2>
      <p>${parts(p.prod ? nt(p.prod) : '', esc(dayLabel(d)))}</p></div><div class="camb"><small>Roll</small><b class="notr">${esc(d.roll)}</b></div></header>
    <dl class="smeta"><div><dt>Fonico</dt><dd class="notr">${esc(p.mixer || '—')}</dd></div><div><dt>Registratore</dt><dd class="notr">${esc(p.recorder || '—')}</dd></div>
      <div><dt>Campionamento</dt><dd class="notr">${esc([p.sr, p.bits && p.bits + ' bit'].filter(Boolean).join(' / ') || '—')}</dd></div><div><dt>FPS</dt><dd class="notr">${esc(p.fps || '—')}</dd></div>
      <div><dt>Timecode</dt><dd>${esc(p.tcMode === 'rec run' ? 'Rec run' : 'Free run')}</dd></div></dl>
    <div class="trk"><span class="tk-l">Tracce</span>${p.tracks.map(x => `<span class="tk-c notr"><b>${esc(x.n)}</b> ${esc(x.name)}</span>`).join('')}</div>
    <div class="tw"><table><thead><tr><th>File</th><th>Sc.</th><th>Inq.</th><th>Take</th><th>TC in</th><th>TC out</th><th>Tracce</th><th>Tipo</th><th>Note</th></tr></thead><tbody class="notr">
      ${ts.map(row).join('') || '<tr><td colspan="9">—</td></tr>'}</tbody></table></div>
    <p class="foot">${parts(`${ts.length} take`, `${ts.filter(t => t.good).length} buone`, 'Sound Report')}</p></article>`;
}

// ---------- esporta: le tabelle per ../assets/export.js; la prima (il CSV) ha colonne fisse, in inglese, per il montaggio ----------
const CSV_HEAD = ['date', 'roll', 'file', 'scene', 'shot', 'take', 'tcIn', 'tcOut', 'tracks', 'good', 'kind', 'note'];
const takeRows = p => [CSV_HEAD, ...p.days.flatMap(d => d.takes.map(t => [d.date, d.roll, t.file, t.scene, t.shot, t.take, t.tcIn, t.tcOut, t.tracks || trackLine(p.tracks), t.good === true ? 'yes' : t.good === false ? 'no' : '', t.kind, t.note]))];
const dayRows = p => [['Giornata', 'Data', 'Roll', 'Note', 'Take', 'Buone', 'NG'].map(tr), ...p.days.map((d, i) => [i + 1, d.date, d.roll, d.label, d.takes.length, d.takes.filter(t => t.good).length, d.takes.filter(t => t.good === false).length])];

// ---------- Script Supervisor (ciak.v1): solo lettura ----------
const ciakProjects = () => { try { const s = JSON.parse(localStorage.getItem(CIAK_KEY))?.projects; return Array.isArray(s) ? s : []; } catch (e) { return []; } };
// porta in una giornata i ciak di una giornata di Supervisor: niente take a vuoto né MOS (senza audio), niente doppioni (stessa scena+inquadratura+take)
function importCiak(p, d, cp, dayId) {
  let n = 0;
  const key = t => [t.scene, t.shot, t.take].map(x => String(x ?? '').trim().toUpperCase()).join('|');
  const have = new Set(d.takes.map(key));
  (cp.takes || []).filter(t => t && t.dayId === dayId && t.kind !== 'void' && !(t.tags || []).includes('MOS')).forEach(t => {
    const x = {scene:String(t.scene ?? ''), shot:String(t.shot ?? ''), take:String(t.take ?? '')};
    if (have.has(key(x))) return; have.add(key(x));
    const tcIn = /^\d\d:\d\d:\d\d[:;]\d\d$/.test(t.tc || '') ? t.tc : '';
    d.takes.push({id:uid(), ...x, file:fileFor(d), tcIn, tcOut:tcIn && t.dur ? tcAdd(tcIn, +t.dur, t.fps || p.fps) : '', tracks:'', good:t.rating === 'ok' || t.fav ? true : t.rating === 'ng' ? false : null,
      kind:(t.tags || []).includes('Wild track') ? 'wild' : 'sync', note:String(t.notes || '')});
    n++;
  });
  return n;
}
function ciakDlg() {
  const ps = ciakProjects();
  if (!ps.length) return dialog(`<div class="dh"><h2>Script Supervisor</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div><p class="hint">Nessun progetto di Script Supervisor su questo dispositivo. Apri Script Supervisor in questo stesso browser e registra i ciak: poi li ritrovi qui.</p><div class="dbtns"><button class="pri" data-a="close">Chiudi</button></div>`);
  const same = ps.find(cp => normT(cp.title) === normT(P().title));
  const opts = ps.map(cp => `<optgroup label="${esc(cp.title)}">${(cp.days || []).map((d, i) => `<option value="${esc(cp.id)}|${esc(d.id)}" ${cp === same && d.date === D().date ? 'selected' : ''}>${esc([tr(`Giorno ${d.n || i + 1}`), dateFmt(d.date)].filter(Boolean).join(' · '))} (${(cp.takes || []).filter(t => t.dayId === d.id && t.kind !== 'void').length})</option>`).join('')}</optgroup>`).join('');
  dialog(`<div class="dh"><h2>Importa da Script Supervisor</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p class="hint">Porta nel roll di questa giornata scene, inquadrature e take, con buone e NG. Il nome del file segue il roll; i take già presenti non si duplicano.</p>
    <label>Giornata di Script Supervisor<select id="cksel" class="notr">${opts}</select></label>
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="ciakdo">Importa</button></div>`);
}
const normT = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// ---------- esempio (dati inventati): «Esempio · I pomodori della nonna», con i ciak di Script Supervisor se ci sono ----------
function example(title = DEMO, cp) {
  const p = ({id:uid(), title, prod:'Produzioni Immaginarie', mixer:'Carla Origano', recorder:'Sound Devices 833', fps:'25', sr:'48 kHz', bits:'24', tcMode:'free run',
    tracks:[{n:1, name:'MIX'}, {n:2, name:'BOOM'}, {n:3, name:'LAV Nonna Rosa'}, {n:4, name:'LAV Luca'}, {n:5, name:'LAV Papà'}], days:[]});
  if (cp?.days?.length) cp.days.forEach(cd => { const d = newDay(p.days.length ? nextRoll(p) : 'S001', cd.date || undefined); p.days.push(d); importCiak(p, d, cp, cd.id); });
  else {
    const d = newDay('S001'); p.days.push(d);
    [['1', 'A', '1', false, 'Aereo in lontananza'], ['1', 'A', '2', true], ['1', 'B', '1', true], ['2', 'A', '1', false, 'Fruscio sul radio di Luca'], ['2', 'A', '2', true], ['2', 'B', '1', true]]
      .forEach(([scene, shot, take, good, note = '']) => d.takes.push({id:uid(), scene, shot, take, file:fileFor(d), tcIn:'', tcOut:'', tracks:'', good, kind:'sync', note}));
  }
  const d1 = p.days[0];
  // timecode free run inventato (ora del giorno) per i take che non l'hanno, poi un wild track e il room tone della cucina
  let sec = 8 * 3600 + 39 * 60;
  const tc = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, 0].map(x => pad(x, 2)).join(':');
  d1.takes.forEach(t => { if (!t.tcIn) { t.tcIn = tc(sec); t.tcOut = tcAdd(t.tcIn, 41, p.fps); } sec += 9 * 60; });
  d1.takes.push({id:uid(), scene:d1.takes[0]?.scene || '1', shot:'', take:'', file:fileFor(d1), tcIn:tc(sec), tcOut:tcAdd(tc(sec), 30, p.fps), tracks:'2 BOOM', good:true, kind:'wild', note:'La nonna canticchia mentre mescola il sugo'});
  d1.takes.push({id:uid(), scene:'', shot:'', take:'', file:fileFor(d1), tcIn:tc(sec + 120), tcOut:tcAdd(tc(sec + 120), 60, p.fps), tracks:'1 MIX · 2 BOOM', good:true, kind:'roomtone', note:'Cucina, frigorifero spento'});
  return fixP(p);
}

// ---------- dialoghi ----------
function dialog(html, cls = '') { const g = $('#dlg'); g.className = cls; g.innerHTML = `<div class="db">${html}</div>`; if (!g.open) { g.showModal(); (g.querySelector('[autofocus]') || g).focus(); } }
function open(id) { U.cur = id; hist.length = 0; $('#undo').disabled = true; save(); go('proj', 'take'); }
const fld = (attr, k, l, v, extra = '') => `<label>${l}<input data-${attr}="${k}" class="notr" value="${esc(v)}" ${extra}></label>`;

// campi: take (tf), giornata (df), progetto (pf)
function onField(e) {
  const el = e.target, v = el.type === 'checkbox' ? el.checked : el.value, live = e.type === 'input';
  if (el.dataset.tf) { const [t] = findTake($('#tid').value); if (!t) return; const k = el.dataset.tf;
    snap(); t[k] = k === 'note' ? v : k === 'tcIn' || k === 'tcOut' ? (live ? v.trim() : tcNorm(v)) : v.trim(); save();
    if (!live) { if (el.value !== t[k]) el.value = t[k]; renderTakes(); } if (k === 'file') $('#dlg h2 span').textContent = t.file; }
  if (el.dataset.df) { snap(); D()[el.dataset.df] = el.dataset.df === 'roll' ? v.trim().toUpperCase() : v; if (el.dataset.df === 'date') P().days.sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1); save(); if (!live) render(); }
  if (el.dataset.pf) { snap(); const k = el.dataset.pf; P()[k] = k === 'tracks' ? parseTracks(v) : v; if (k === 'tracks' && !P().tracks.length) P().tracks = DEF_TRACKS(); save(); $('#ttl').textContent = P().title; }
}
document.addEventListener('input', onField);
document.addEventListener('change', e => { if (e.target.id === 'dsel') { U.day[P().id] = e.target.value; save(); return render(); } onField(e); });
$('#dlg').addEventListener('close', () => { if (document.body.dataset.screen === 'proj') render(); });

// ---------- azioni ----------
const A = {
  back: () => document.body.dataset.screen === 'home' ? location.href = '../app/' : go('home'),
  tab: b => go('proj', b.dataset.v),
  open: b => open(b.dataset.id),
  example: () => { location.href = '../app/?esempio=sound'; }, // il demo completo, uguale in tutte le app
  newp: () => dialog(`<div class="dh"><h2>Nuovo progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input id="np_t" class="notr" autofocus placeholder="Titolo del film, dello spot o della serie"></label>
    <div class="g2"><label>Registratore<input id="np_r" class="notr" placeholder="Es. Sound Devices 833"></label><label>FPS<input id="np_f" value="25" inputmode="decimal"></label></div>
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="create">Crea</button></div>`),
  create: () => { const p = fixP({id:uid(), title:$('#np_t').value.trim() || tr('Senza titolo'), recorder:$('#np_r').value.trim(), fps:$('#np_f').value.trim() || '25', days:[]});
    S.projects.push(p); $('#dlg').close(); open(p.id); },
  pdel: b => { const p = S.projects.find(x => x.id === b.dataset.id); if (!p || !confirm(tr(`Eliminare «${p.title}»? Non si può annullare.`))) return; S.projects = S.projects.filter(x => x !== p); if (U.cur === p.id) U.cur = null; delete U.day[p.id]; save(); renderHome(); },
  pjson: b => { const p = b.dataset.id ? S.projects.find(x => x.id === b.dataset.id) : P(); download(`SoundReport_${p.title.replace(/[^\w]+/g, '_')}.json`, {app:'sound', project:p}); },
  backup: () => download(`SoundReport_backup_${new Date().toLocaleDateString('sv')}.json`, {app:'sound', projects:S.projects}),
  imp: () => $('#impf').click(),
  settings: () => { const p = P(); dialog(`<div class="dh"><h2>Progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    ${fld('pf', 'title', 'Titolo', p.title)}${fld('pf', 'prod', 'Produzione', p.prod)}
    <div class="g2">${fld('pf', 'mixer', 'Fonico', p.mixer)}${fld('pf', 'recorder', 'Registratore', p.recorder, 'placeholder="Sound Devices 833, Zoom F8n…"')}</div>
    <div class="g3">${fld('pf', 'sr', 'Campionamento', p.sr, 'placeholder="48 kHz"')}${fld('pf', 'bits', 'Bit', p.bits, 'inputmode="numeric" placeholder="24"')}${fld('pf', 'fps', 'FPS', p.fps, 'inputmode="decimal"')}</div>
    <label>Timecode<select data-pf="tcMode"><option value="free run" ${p.tcMode !== 'rec run' ? 'selected' : ''}>Free run</option><option value="rec run" ${p.tcMode === 'rec run' ? 'selected' : ''}>Rec run</option></select></label>
    <label>Tracce, una per riga<textarea data-pf="tracks" class="notr" rows="5" placeholder="1 MIX&#10;2 BOOM&#10;3 LAV">${esc(p.tracks.map(t => `${t.n} ${t.name}`).join('\n'))}</textarea></label>
    <div class="dbtns"><button data-a="pjson">Scarica JSON del progetto</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`); },
  export: () => { const p = P(); CinemaExport.open({name:`SoundReport_${p.title}`, title:`Sound Report · ${p.title}`, pdf:A.print,
    tables:() => [{name:'Take', rows:takeRows(p)}, {name:tr('Giornate'), rows:dayRows(p)}],
    extra:[{label:'JSON', note:tr('Backup del progetto, da riaprire su un altro telefono'), run:() => A.pjson({dataset:{}})}]}); },
  print: () => { if (document.body.dataset.tab !== 'rep') go('proj', 'rep'); setTimeout(() => window.print(), 50); },
  // giornate: ognuna è un roll del registratore
  addday: () => { const p = P(), last = p.days.at(-1), t = last?.date ? new Date(last.date + 'T12:00') : new Date(); t.setDate(t.getDate() + 1);
    const d = newDay(nextRoll(p), t.toLocaleDateString('sv')); snap(); p.days.push(d); U.day[p.id] = d.id; save(); render(); toast(tr(`Nuovo roll ${d.roll}`)); },
  dayedit: () => { const d = D(); dialog(`<div class="dh"><h2>${esc(dayLabel(d))}</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="g2"><label>Data<input type="date" data-df="date" value="${esc(d.date)}"></label>${fld('df', 'roll', 'Roll', d.roll, 'autocapitalize="characters"')}</div>${fld('df', 'label', 'Location e note', d.label, 'placeholder="Es. cucina della nonna"')}
    <div class="dbtns">${P().days.length > 1 ? '<button class="dl" data-a="daydel">Elimina giornata</button>' : ''}<span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`); },
  daydel: () => { const p = P(), d = D(); if (!confirm(tr(`Eliminare la giornata e i suoi ${d.takes.length} take?`))) return; snap(); p.days = p.days.filter(x => x !== d); U.day[p.id] = p.days[0].id; save(); $('#dlg').close(); },
  // take
  addtake: () => addTake(false),
  addshot: () => addTake(true),
  good: b => { const [t] = findTake(b.dataset.id); snap(); t.good = t.good === null ? true : t.good ? false : null; save(); renderTakes(); toast(tr(goodLbl(t.good))); },
  setgood: b => { const [t] = findTake($('#tid').value); snap(); t.good = JSON.parse(b.dataset.v); save(); $$('#dlg [data-a=setgood]').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  kind: b => { const [t] = findTake($('#tid').value); snap(); t.kind = b.dataset.v; save(); $$('#dlg [data-a=kind]').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  tedit: b => takeDlg(b.dataset.id),
  tdel: () => { const [t, d] = findTake($('#tid').value); snap(); d.takes = d.takes.filter(x => x !== t); save(); $('#dlg').close(); toast(tr('Take eliminato')); },
  ciakimp: ciakDlg,
  ciakdo: () => { const [pid, did] = $('#cksel').value.split('|'), cp = ciakProjects().find(x => x.id === pid); if (!cp) return;
    snap(); const n = importCiak(P(), D(), cp, did); save(); $('#dlg').close(); toast(tr(`${n} take importati`)); },
  undo,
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
    if (d.app !== 'sound' || !(d.projects || d.project)) throw 0;
    const list = d.projects ? Object.values(d.projects) : [d.project];
    list.forEach(p => { if (!p || typeof p !== 'object' || !Array.isArray(p.days) || typeof p.title !== 'string') throw 0; });
    list.forEach(p => { if (d.project || typeof p.id !== 'string') p.id = uid(); S.projects = S.projects.filter(x => x.id !== p.id); S.projects.push(fixP(p)); });
    save(); renderHome(); toast(tr(`${list.length} progetti importati`));
  } catch (err) { alert(tr('File non valido: serve un JSON scaricato da Sound Report.')); }
});
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

// avvio: ?lang=xx sceglie la lingua, ?demo apre l'esempio (per le anteprime)
const Q = new URLSearchParams(location.search);
if (LOCALE[Q.get('lang')]) localStorage.setItem('cinema-lang', Q.get('lang'));
$('#lang').innerHTML = LANGS.map(([k, l]) => `<option value="${k}" lang="${k}">${l}</option>`).join('');
setLang(localStorage.getItem('cinema-lang') || autoLang());
document.body.dataset.tab = Q.get('tab') || sessionStorage.getItem('sr.tab') || 'take';
if (!['take', 'rep'].includes(document.body.dataset.tab)) document.body.dataset.tab = 'take';
const makeDemo = t => { const p = example(t, ciakProjects().find(x => normT(x.title) === normT(t))); S.projects.push(p); open(p.id); };
if (Q.has('demo')) { const p = S.projects.find(x => normT(x.title) === normT(DEMO)); p ? open(p.id) : makeDemo(DEMO); }
else go(sessionStorage.getItem('sr.screen') || 'home');
// progetto scelto nella home di Cinema (?progetto=Titolo): apre quello con lo stesso titolo; se manca, propone di crearlo col titolo già scritto.
// Il progetto d'esempio di Cinema invece si costruisce da solo, prendendo i ciak da Script Supervisor come farebbe chi lo usa
function fromHub(openIt, create, demo) {
  const t = new URLSearchParams(location.search).get('progetto');
  if (!t?.trim()) return; history.replaceState(history.state, '', location.pathname);
  const same = x => normT(x) === normT(t);
  if (!openIt(same)) (demo && same(DEMO) ? demo : create)(t.trim(), same);
}
fromHub(same => { const p = S.projects.find(x => same(x.title)); if (p) open(p.id); return p; }, t => { go('home'); A.newp(); $('#np_t').value = t; }, makeDemo);
// un'altra scheda ha scritto questi progetti, o qui è cambiato il titolo: vedi ../assets/progetti.js
Progetti.sync('sound', s => { S = Array.isArray(s?.projects) ? s : {v:1, projects:[]}; S.projects = S.projects.filter(p => p && typeof p === 'object').map(fixP); hist.length = 0; $('#undo').disabled = true; if ($('#dlg').open) $('#dlg').close(); go(document.body.dataset.screen); }, () => P() && [P().id, P().title]);
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// self-check: numerazione di roll, file e timecode; esempio coerente; import da Supervisor senza doppioni e senza MOS; righe del CSV
console.assert(nextShot('A') === 'B' && nextShot('3') === '4' && tcNorm('10120300') === '10:12:03:00' && tcNorm('10:12') === '10:12' && tcAdd('10:00:59:20', 1.2, '25') === '10:01:01:00' && tcAdd('23:59:59:24', 1, 25) === '00:00:00:24', 'sound timecode self-check failed');
console.assert((() => { const p = example(); const d = p.days[0]; return d.roll === 'S001' && d.takes[0].file === 'S001T001.WAV' && d.takes.at(-1).file === 'S001T008.WAV' && fileFor(d) === 'S001T009.WAV' && nextRoll(p) === 'S002' && parseTracks('1 MIX\n2 BOOM\nLAV').at(-1).n === 3; })(), 'sound numbering self-check failed');
console.assert((() => { const p = example(), d = newDay('S002'), cp = {takes:[{dayId:'x', scene:'7', shot:'A', take:'1', tc:'09:00:00:00', dur:10, rating:'ok'}, {dayId:'x', scene:'7', shot:'A', take:'2', rating:'ng', tags:['Wild track']}, {dayId:'x', scene:'7', shot:'B', take:'1', tags:['MOS']}, {dayId:'x', kind:'void', scene:'7'}, {dayId:'y', scene:'8'}]};
  const n1 = importCiak(p, d, cp, 'x'), n2 = importCiak(p, d, cp, 'x'); p.days.push(d);
  return n1 === 2 && n2 === 0 && d.takes[0].tcOut === '09:00:10:00' && d.takes[0].good === true && d.takes[1].good === false && d.takes[1].kind === 'wild' && d.takes[1].file === 'S002T002.WAV' && takeRows(p).length === 1 + allTakes(p).length && takeRows(p)[0].join() === CSV_HEAD.join(); })(), 'sound import self-check failed');
