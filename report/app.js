'use strict';
// Production Report (rapporto di produzione): un rapporto per ogni giornata di ripresa, con orari reali, scene e pagine girate,
// cast, ritardi e incidenti. Il piano si legge da Breakdown (spoglio.v1), i ciak da Script Supervisor (ciak.v1), gli orari previsti da Call Sheet
// (callsheet.v1), card e clip da Camera Report (camera.v1). Dati nel localStorage.
const KEY = 'report.v1', SP_KEY = 'spoglio.v1', CK_KEY = 'ciak.v1', CS_KEY = 'callsheet.v1', CAM_KEY = 'camera.v1';
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const natCmp = (a, b) => String(a).localeCompare(String(b), undefined, {numeric:true});
const mins = t => { const [h, m] = String(t || '').split(':').map(Number); return isNaN(h) ? null : h * 60 + (m || 0); };
const span = (a, b) => { a = mins(a); b = mins(b); return a == null || b == null ? null : (b - a + 1440) % 1440; }; // anche oltre la mezzanotte
const dur = m => m == null ? '—' : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
// pagine in ottavi, come sui piani di lavorazione: 11 → «1 3/8»
const fmtE = e => { e = Math.max(0, Math.round(e || 0)); const p = Math.floor(e / 8), r = e % 8; return [p || '', r ? r + '/8' : ''].filter(Boolean).join(' ') || '0'; };
const parseE = s => { s = String(s || '').trim().replace(',', '.'); if (!s) return 0; const m = s.match(/^(\d+)?\s*(?:(\d+)\/8)?$/); if (m && (m[1] || m[2])) return (+m[1] || 0) * 8 + (+m[2] || 0); const f = parseFloat(s); return isNaN(f) ? null : Math.round(f * 8); };
const secs = v => { v = String(v || '').trim(); if (!v) return 0; if (v.includes(':')) { const [m, s] = v.split(':').map(Number); return (m || 0) * 60 + (s || 0); } const n = Number(v.replace(',', '.')); return isNaN(n) ? 0 : Math.round(n * 60); };
const mss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const nums = s => String(s || '').split(/[,;]+|\s{2,}|\s(?=\d)/).map(x => x.trim()).filter(Boolean); // «1, 2, 12A» → numeri di scena
const numKey = n => String(n).trim().toUpperCase();
const norm = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); // come assets/progetti.js: stesso titolo = stesso progetto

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
  document.title = tr('Production Report · Rapporto di produzione');
  $('#lang').value = LANG;
}
function switchLang(l) {
  localStorage.setItem('pr.lang', l); localStorage.setItem('cinema-lang', l); // una lingua per la home e tutte le app
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (trOrig.has(n) && trDone.get(n) === n.nodeValue) { n.nodeValue = trOrig.get(n); trOrig.delete(n); trDone.delete(n); }
  for (const el of document.body.querySelectorAll('[placeholder],[aria-label],[title]')) { const o = trOrig.get(el); if (o) { for (const a in o) el.setAttribute(a, o[a]); trOrig.delete(el); } }
  setLang(l); render();
}
const autoLang = () => (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase()).find(x => LOCALE[x]) || 'en';
const dateFmt = (iso, opt = {weekday:'short', day:'numeric', month:'short'}) => { const d = new Date(iso + 'T12:00'); return iso && !isNaN(d) ? d.toLocaleDateString(LOCALE[LANG], opt) : ''; };
const num1 = v => v.toLocaleString(LOCALE[LANG], {maximumFractionDigits:1});

// ---------- dati ----------
const newDay = date => ({id:uid(), date:date || new Date().toLocaleDateString('sv'), loc:'', call:'', first:'', lunchIn:'', lunchOut:'', camWrap:'', wrap:'',
  planned:'', shot:'', partial:'', added:'', pgPlan:0, pgShot:0, setups:'', takes:'', screen:'', firstTake:'', lastTake:'',
  cast:[], crew:[], extras:'', delays:[], incidents:'', equip:'', notes:'', plan:null, cam:null}); // plan: orari previsti da Call Sheet; cam: card e clip da Camera Report
// crew: la troupe della giornata, {pid (id nella rubrica ../assets/troupe.js), name, role, call, wrap, meal (minuti)}; vuoto = gli orari della giornata
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S || !S.projects) S = {cur:null, day:null, projects:{}};
const P = () => S.projects[S.cur];
function fixP(p) {
  p.days ||= []; p.totScenes ||= 0; p.totPages ||= 0; p.totDays ||= 0; p.ad ??= ''; p.pm ??= ''; p.prod ??= ''; p.std ??= 10; // std: giornata standard in ore, oltre è straordinario
  p.days = p.days.map(d => Object.assign(newDay(d.date), d));
  p.days.sort((a, b) => natCmp(a.date, b.date));
  return p;
}
Object.values(S.projects).forEach(fixP);
if (S.cur && !S.projects[S.cur]) S.cur = null;
const D = () => { const p = P(); return p?.days.find(d => d.id === S.day) || p?.days[0]; };
function save() {
  if (P()) P().upd = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert(tr('Memoria del browser piena: scarica un backup e togli i progetti vecchi.')); }
}
// annulla: istantanee del progetto aperto, come in Budget
const hist = []; let lastSnap = 0;
function snap() { const t = Date.now(); if (t - lastSnap > 800) { hist.push(JSON.stringify(P())); if (hist.length > 60) hist.shift(); } lastSnap = t; $('#undo').disabled = false; }
function undo() {
  if (!hist.length) return;
  const p = JSON.parse(hist.pop()); S.projects[p.id] = fixP(p); S.cur = p.id; lastSnap = 0; save();
  if ($('#dlg').open) $('#dlg').close();
  render(); $('#undo').disabled = !hist.length; toast(tr('Modifica annullata'));
}
const mut = fn => { snap(); fn(P()); fixP(P()); save(); render(); };

// avanzamento fino alla giornata i (compresa): scene e pagine girate a oggi, giornate di anticipo (+) o ritardo (−) sul ritmo del piano
function progress(p, i = p.days.length - 1) {
  const upto = p.days.slice(0, i + 1), shot = new Set(upto.flatMap(d => nums(d.shot).map(numKey)));
  const pages = upto.reduce((a, d) => a + (d.pgShot || 0), 0);
  const pace = p.totPages && p.totDays ? p.totPages / p.totDays : 0;
  return {scenes:shot.size, pages, day:i + 1, ahead:pace && upto.length ? pages / pace - upto.length : null,
    setups:upto.reduce((a, d) => a + (+d.setups || 0), 0), takes:upto.reduce((a, d) => a + (+d.takes || 0), 0),
    screen:upto.reduce((a, d) => a + secs(d.screen), 0), delay:upto.reduce((a, d) => a + delayMin(d), 0)};
}
const delayMin = d => d.delays.reduce((a, x) => a + (+x.min || 0), 0);
// troupe: orari di una persona (vuoto = quelli della giornata); ore lavorate e straordinario in minuti,
// tra convocazione e fine, pranzo escluso, oltre la giornata standard (la stessa regola di otH() in Budget)
const lunchM = d => span(d.lunchIn, d.lunchOut) || 0;
const crewT = (c, d) => ({call:c.call || d.call, wrap:c.wrap || d.wrap, meal:c.meal === '' || c.meal == null ? lunchM(d) : Math.max(0, +c.meal || 0)});
const crewH = (c, d, std) => { const t = crewT(c, d), w = span(t.call, t.wrap); if (w == null) return {work:null, ot:null}; const work = Math.max(0, w - t.meal); return {work, ot:Math.max(0, work - std * 60)}; };
function crewTot(p) {
  const by = {};
  p.days.forEach(d => d.crew.forEach(c => { const x = by[c.pid || c.name] ||= {name:c.name, role:c.role, days:0, work:0, ot:0}, h = crewH(c, d, p.std); x.days++; x.work += h.work || 0; x.ot += h.ot || 0; }));
  return Object.values(by).sort((a, b) => natCmp(a.name, b.name));
}
const hr = m => m == null ? '' : Math.round(m / 6) / 10; // minuti → ore con un decimale
// un giorno al singolare: «1 giorno di ritardo»
const aheadTxt = a => a == null ? '—' : Math.abs(a) < .05 ? 'In linea col piano' : num1(Math.abs(a)) === num1(1) ? (a > 0 ? `${num1(a)} giorno in anticipo` : `${num1(-a)} giorno di ritardo`) : a > 0 ? `${num1(a)} giorni in anticipo` : `${num1(-a)} giorni di ritardo`;
const dayN = (p, d) => p.days.indexOf(d) + 1;
const dayOfM = (p, d) => p.totDays ? `Giorno ${dayN(p, d)} di ${p.totDays}` : `Giorno ${dayN(p, d)}`;

// ---------- da Breakdown: una giornata del piano → data, scene pianificate, pagine, cast ----------
function spDay(sp, day) {
  const B = Object.fromEntries((sp.scenes || []).map(s => [s.id, s])), sc = (day.ids || []).map(i => B[i]).filter(Boolean);
  const cast = [...new Set(sc.flatMap(s => s.el?.cast || []))].sort((a, b) => (sp.cast?.[a]?.id ?? 99) - (sp.cast?.[b]?.id ?? 99));
  return {date:day.date || '', loc:[...new Set(sc.map(s => s.loc || s.set).filter(Boolean))].join(' · '), planned:sc.map(s => s.num).join(', '),
    pgPlan:sc.reduce((a, s) => a + (s.pg || 0), 0), cast:cast.map(n => ({role:n, actor:sp.cast?.[n]?.actor || '', call:'', set:'', wrap:''}))};
}
function applySp(d, x) {
  Object.assign(d, {date:x.date || d.date, planned:x.planned, pgPlan:x.pgPlan});
  if (x.loc && !d.loc) d.loc = x.loc;
  const have = Object.fromEntries(d.cast.map(c => [numKey(c.role), c]));
  d.cast = [...x.cast.map(c => Object.assign(c, have[numKey(c.role)] || {}, {actor:have[numKey(c.role)]?.actor || c.actor})), ...d.cast.filter(c => !x.cast.some(y => numKey(y.role) === numKey(c.role)))];
}
// ---------- da Script Supervisor: una giornata di ciak → scene girate e parziali, pagine, setup, ciak, orari ----------
function ckDay(ck, dayId) {
  const day = ck.days.find(d => d.id === dayId) || {}, ts = (ck.takes || []).filter(t => t.kind !== 'void' && t.dayId === dayId);
  const done = (ck.scenes || []).filter(s => s.done && s.doneDay === dayId), doneK = new Set(done.map(s => numKey(s.num)));
  const partial = [...new Set(ts.map(t => String(t.scene).trim()))].filter(n => !doneK.has(numKey(n)));
  const pe = v => { const m = String(v || '').trim().match(/^(?:(\d+)\s*)?(?:(\d+)\/8)?$/); return m ? (+m[1] || 0) * 8 + (+m[2] || 0) : 0; };
  // minuti utili: la buona più lunga di ogni scena finita, altrimenti la sua stima (come il rapporto di Supervisor)
  const cred = s => { const ok = ts.filter(t => numKey(t.scene) === numKey(s.num) && (t.rating === 'ok' || t.fav) && t.dur); return ok.length ? Math.max(...ok.map(t => t.dur)) : Number(s.est) || 0; };
  const times = ts.map(t => t.time).filter(Boolean).sort();
  return {date:day.date || '', loc:day.location || '', call:day.call || '', first:day.first || times[0] || '', lunchIn:day.lunchIn || '', lunchOut:day.lunchOut || '', camWrap:day.wrap || '',
    shot:done.map(s => s.num).sort(natCmp).join(', '), partial:partial.sort(natCmp).join(', '), pgShot:done.reduce((a, s) => a + pe(s.pages), 0),
    setups:String(new Set(ts.map(t => numKey(t.scene) + '/' + numKey(t.shot))).size), takes:String(ts.length), firstTake:times[0] || '', lastTake:times.at(-1) || '',
    screen:done.length ? mss(done.reduce((a, s) => a + cred(s), 0)) : ''};
}
function applyCk(d, x) {
  for (const k of ['call', 'first', 'lunchIn', 'lunchOut', 'camWrap', 'firstTake', 'lastTake', 'screen']) if (x[k]) d[k] = x[k];
  Object.assign(d, {shot:x.shot, partial:x.partial, pgShot:x.pgShot, setups:x.setups, takes:x.takes});
  if (!d.loc) d.loc = x.loc; if (!d.date) d.date = x.date;
  const plan = new Set(nums(d.planned).map(numKey));
  if (plan.size) d.added = [...nums(x.shot), ...nums(x.partial)].filter(n => !plan.has(numKey(n))).join(', ');
}
const readOther = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
const spProjects = () => Object.values(readOther(SP_KEY)?.projects || {}).filter(p => p.days?.length).sort((a, b) => (b.upd || 0) - (a.upd || 0));
const ckProjects = () => (readOther(CK_KEY)?.projects || []).filter(p => p.days?.length);
// ---------- da Call Sheet: gli orari previsti di una giornata del foglio (l'ultima versione di ogni progetto) ----------
const hm = t => /^\d{1,2}:\d{2}$/.test(String(t || '').trim()) ? String(t).trim().padStart(5, '0') : '';
function csProjects() {
  const by = {};
  for (const [id, d] of Object.entries(readOther(CS_KEY)?.sheets || {})) { const k = d?.pid || id, o = by[k]; if (d?.days?.length && (!o || (+d.meta?.version || 0) > (+o.meta?.version || 0) || ((+d.meta?.version || 0) === (+o.meta?.version || 0) && (d.upd || 0) > (o.upd || 0)))) by[k] = d; }
  return Object.entries(by).map(([id, d]) => ({id, title:d.meta?.title || '', days:d.days})).sort((a, b) => natCmp(a.title, b.title));
}
function csDay(day) {
  const first = a => a.map(hm).filter(Boolean).sort()[0] || '', crew = day.crew || [], bl = day.blocks || [], brk = bl.find(b => b.kind === 'brk');
  return {date:day.date || '', call:first(crew.filter(c => c.dept !== 'cast').map(c => c.call)) || hm(day.start), cast:first(crew.filter(c => c.dept === 'cast').map(c => c.call)),
    first:first((day.shots || []).map(s => s.time)) || hm(bl.find(b => b.kind === 'work')?.from), lunchIn:hm(brk?.from), lunchOut:hm(brk?.to), wrap:hm(day.end) || hm(bl.at(-1)?.to)};
}
const applyCs = (d, x) => { d.plan = {call:x.call, cast:x.cast, first:x.first, lunchIn:x.lunchIn, lunchOut:x.lunchOut, wrap:x.wrap}; }; // si riscrive: niente doppioni
// scarto reale − previsto in minuti, anche oltre la mezzanotte: «+15′»
const dlt = (pl, ac) => { if (!pl || !ac) return ''; const x = ((mins(ac) - mins(pl)) % 1440 + 2160) % 1440 - 720; return x ? (x > 0 ? '+' : '−') + Math.abs(x) + '′' : '0′'; };
const PL = [['call', 'Convocazione troupe'], ['cast', 'Convocazione cast'], ['first', 'Primo ciak'], ['lunchIn', 'Inizio pranzo'], ['lunchOut', 'Fine pranzo'], ['wrap', 'Fine troupe']];
// ---------- da Camera Report: card (roll), clip e buone di una giornata ----------
const camProjects = () => Object.values(readOther(CAM_KEY)?.projects || {}).filter(p => p.days?.length).sort((a, b) => (b.upd || 0) - (a.upd || 0));
function camDay(cp, dayId) {
  const day = cp.days.find(d => d.id === dayId) || {}, ks = (day.cams || []).flatMap(c => c.cards || []), ts = ks.flatMap(k => k.takes || []);
  return {date:day.date || '', rolls:ks.map(k => k.roll).filter(Boolean).sort(natCmp).join(', '), cards:ks.length, clips:ts.length, ok:ts.filter(t => t.ok).length,
    gb:Math.round(ks.reduce((a, k) => a + (parseFloat(String(k.dl?.gb || '').replace(',', '.')) || 0), 0) * 10) / 10};
}
const applyCam = (d, x) => { d.cam = {rolls:x.rolls, cards:x.cards, clips:x.clips, ok:x.ok, gb:x.gb}; };

// ---------- schermate ----------
function go(screen, tab) {
  if (screen === 'proj' && !P()) screen = 'home';
  document.body.dataset.screen = screen;
  if (tab) document.body.dataset.tab = tab;
  sessionStorage.setItem('pr.screen', screen); sessionStorage.setItem('pr.tab', document.body.dataset.tab);
  render(); $('main .screen:not([hidden])')?.scrollTo(0, 0);
}
function render() {
  const sc = document.body.dataset.screen, tab = document.body.dataset.tab, p = P();
  $('#ttl').textContent = sc === 'proj' ? p.title : 'Production Report';
  $$('.tabs [data-v]').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === tab));
  $$('main .screen').forEach(s => { s.hidden = sc !== 'proj' || s.id !== tab; });
  if (sc === 'home') return renderHome();
  if (tab === 'giorni') renderDays(); else if (tab === 'rapporto') renderForm(); else renderTot();
}
const parts = (...a) => a.filter(Boolean).map(x => `<span>${x}</span>`).join(' · '); // un pezzo per nodo, così ogni pezzo si traduce da solo
const stat = (v, l, cls = '') => `<div class="stat ${cls}"><b${cls ? '' : ' class="notr"'}>${v}</b><span>${l}</span></div>`; // il valore di anticipo/ritardo è una frase da tradurre
const of = (a, b) => b ? `${a} / ${b}` : String(a); // «10 5/8 / 23 2/8»: gli spazi separano i due ottavi
const aheadCls = a => a == null ? 'na' : a < -.05 ? 'bad' : 'good';

function renderHome() {
  const list = Object.values(S.projects).sort((a, b) => b.upd - a.upd);
  $('#plist').innerHTML = list.length ? list.map(p => {
    const x = progress(p);
    return `<article class="proj"><button class="open" data-a="open" data-id="${p.id}"><span class="ver">${parts(`${p.days.length} rapporti`, p.totDays ? `${p.totDays} giornate in piano` : '')}</span><h3 class="notr">${esc(p.title)}</h3>
      <span class="meta">${parts(`${of(x.scenes, p.totScenes)} scene`, `${of(fmtE(x.pages), p.totPages && fmtE(p.totPages))} pag.`, p.days.length && p.totDays ? aheadTxt(x.ahead) : '')}</span></button>
      <div class="pops"><button data-a="pjson" data-id="${p.id}">JSON</button><button data-a="pdel" data-id="${p.id}">Elimina</button></div></article>`;
  }).join('') : `<div class="empty"><p>Nessun progetto. Creane uno e importa le giornate dal piano di Breakdown, oppure guarda come funziona con un esempio.</p><div class="dbtns start"><button class="pri" data-a="newp">+ Nuovo progetto</button><button data-a="example">Apri l'esempio</button></div></div>`;
}

function renderDays() {
  const p = P(), x = progress(p);
  $('#dsum').innerHTML = p.days.length ? `<div class="stats">${stat(of(x.scenes, p.totScenes), 'scene girate')}${stat(of(fmtE(x.pages), p.totPages && fmtE(p.totPages)), 'pagine girate')}${stat(of(p.days.length, p.totDays), 'giornate')}${stat(aheadTxt(x.ahead), 'rispetto al piano', aheadCls(x.ahead))}</div>` : '';
  $('#dlist').innerHTML = p.days.map((d, i) => {
    const pl = nums(d.planned).length, sh = nums(d.shot).length, dl = delayMin(d);
    return `<button class="dcard" data-a="openday" data-id="${d.id}"><span class="dn"><b>${i + 1}</b></span><span class="db2">
      <span class="h"><span>${dayOfM(p, d)}</span> · <span class="notr">${esc(dateFmt(d.date, {weekday:'long', day:'numeric', month:'long'}))}</span></span>
      ${d.loc ? `<span class="notr loc">${esc(d.loc)}</span>` : ''}
      <span class="m">${parts(d.call || d.wrap ? `<span class="notr">${esc(d.call || '—')} → ${esc(d.wrap || d.camWrap || '—')}</span>` : '', pl || sh ? `${of(sh, pl)} scene` : '', `<span class="notr">${of(fmtE(d.pgShot), d.pgPlan && fmtE(d.pgPlan))}</span> pag.`, d.setups ? `${d.setups} setup` : '', dl ? `<span class="warn">${dl} min di ritardo</span>` : '')}</span></span><span class="go" aria-hidden="true">›</span></button>`;
  }).join('') || `<div class="empty"><p>Nessuna giornata. Aggiungine una, oppure importa le giornate dal piano di Breakdown.</p></div>`;
}

const fld = (k, l, v, attr = '') => `<label>${l}<input data-f="${k}" class="notr" value="${esc(v)}" ${attr}></label>`;
const tm = (k, l, d) => fld(k, l, d[k], 'type="time"');
function renderForm() {
  const p = P(), d = D();
  if (!d) { $('#form').innerHTML = `<div class="empty"><p>Nessuna giornata. Aggiungine una, oppure importa le giornate dal piano di Breakdown.</p><div class="dbtns start"><button class="pri" data-a="addday">+ Giornata</button><button data-a="fromsp">Importa da Breakdown</button></div></div>`; return; }
  const i = p.days.indexOf(d);
  $('#form').innerHTML = `<div class="tool daynav"><button data-a="dnav" data-d="-1" aria-label="Giornata precedente"${i ? '' : ' disabled'}>←</button>
      <label class="sr" for="dsel">Giornata</label><select id="dsel" class="notr">${p.days.map((x, j) => `<option value="${x.id}"${x === d ? ' selected' : ''}>${j + 1} · ${esc(dateFmt(x.date))}</option>`).join('')}</select>
      <button data-a="dnav" data-d="1" aria-label="Giornata successiva"${i < p.days.length - 1 ? '' : ' disabled'}>→</button>
      <span class="sp"></span><button data-a="fromsp">Importa da Breakdown</button><button data-a="fromck">Importa da Supervisor</button><button data-a="fromcs">Importa da Call Sheet</button><button data-a="fromcam">Importa da Camera Report</button></div>
    <h2 class="dt"><span>${dayOfM(p, d)}</span></h2>
    <div class="card"><h3>Giornata</h3><div class="g3"><label>Data<input type="date" data-f="date" value="${esc(d.date)}"></label><label class="w2">Location<input data-f="loc" class="notr" value="${esc(d.loc)}" placeholder="Set e indirizzo"></label></div></div>
    <div class="card"><h3>Orari reali</h3><div class="g3">${tm('call', 'Convocazione troupe', d)}${tm('first', 'Primo ciak', d)}${tm('lunchIn', 'Inizio pranzo', d)}${tm('lunchOut', 'Fine pranzo', d)}${tm('camWrap', 'Fine riprese', d)}${tm('wrap', 'Fine troupe', d)}</div><p id="tsum" class="hint"></p>${d.plan ? '<p id="plan" class="hint"></p>' : ''}</div>
    <div class="card"><h3>Scene</h3><div class="g2">${fld('planned', 'Pianificate', d.planned, 'placeholder="1, 2, 5"')}${fld('shot', 'Girate', d.shot, 'placeholder="1, 2"')}${fld('partial', 'Girate in parte', d.partial)}${fld('added', 'Aggiunte', d.added)}</div>
      <div class="g3">${fld('pgPlan', 'Pagine pianificate', fmtE(d.pgPlan), 'inputmode="decimal" placeholder="3 4/8"')}${fld('pgShot', 'Pagine girate', fmtE(d.pgShot), 'inputmode="decimal" placeholder="3 4/8"')}${fld('screen', 'Minuti di girato utile', d.screen, 'inputmode="decimal" placeholder="4:30"')}
      ${fld('setups', 'Setup', d.setups, 'type="number" min="0" inputmode="numeric"')}${fld('takes', 'Ciak', d.takes, 'type="number" min="0" inputmode="numeric"')}${fld('extras', 'Comparse', d.extras, 'type="number" min="0" inputmode="numeric"')}
      ${tm('firstTake', 'Primo ciak buono', d)}${tm('lastTake', 'Ultimo ciak', d)}</div><p id="psum" class="hint"></p></div>
    ${d.cam ? `<div class="card"><h3>Camera</h3><p class="hint">${parts(`${d.cam.cards} card`, `${d.cam.clips} clip`, `${d.cam.ok} buone`, d.cam.gb ? `<span class="notr">${num1(d.cam.gb)}</span> GB` : '')}</p>${d.cam.rolls ? `<p class="hint"><span>Roll</span> <b class="notr">${esc(d.cam.rolls)}</b></p>` : ''}</div>` : ''}
    <div class="card"><h3>Cast</h3>${d.cast.length ? `<div class="rows">${d.cast.map((c, j) => `<div class="crow"><input data-c="${j}" data-k="role" class="notr" value="${esc(c.role)}" placeholder="Personaggio" aria-label="Personaggio"><input data-c="${j}" data-k="actor" class="notr" value="${esc(c.actor)}" placeholder="Attore / attrice" aria-label="Attore / attrice">
        <label>Convocazione<input type="time" data-c="${j}" data-k="call" value="${esc(c.call)}"></label><label>Sul set<input type="time" data-c="${j}" data-k="set" value="${esc(c.set)}"></label><label>Fine<input type="time" data-c="${j}" data-k="wrap" value="${esc(c.wrap)}"></label>
        <button class="x" data-a="castx" data-i="${j}" aria-label="Togli dal cast">✕</button></div>`).join('')}</div>` : '<p class="hint">Nessun attore: importali da Breakdown o aggiungili qui.</p>'}
      <div class="dbtns start"><button data-a="castadd">+ Attore</button></div></div>
    <div class="card"><h3>Troupe</h3>${d.crew.length ? `<div class="rows">${d.crew.map((c, j) => `<div class="trow"><span class="tn"><b class="notr">${esc(c.name)}</b>${c.role ? ` <small class="notr">${esc(c.role)}</small>` : ''}</span>
        <label>Convocazione<input type="time" data-cr="${j}" data-k="call" value="${esc(c.call || d.call)}"></label><label>Fine<input type="time" data-cr="${j}" data-k="wrap" value="${esc(c.wrap || d.wrap)}"></label><label>Pranzo, min<input type="number" min="0" step="5" inputmode="numeric" data-cr="${j}" data-k="meal" value="${esc(c.meal)}" placeholder="${lunchM(d)}"></label>
        <button class="x" data-a="crewx" data-i="${j}" aria-label="Togli dalla giornata">✕</button><span class="th" data-crh="${j}"></span></div>`).join('')}</div>` : `<p class="hint">Nessuna persona: importa la troupe del progetto, che si scrive nell'app Cinema.</p>`}
      <p class="hint">Straordinario oltre ${num1(p.std)} h al giorno, pranzo escluso. La giornata standard si cambia in Progetto.</p>
      <div class="dbtns start"><button data-a="troupe">Importa dalla troupe</button></div></div>
    <div class="card"><h3>Ritardi</h3>${d.delays.map((x, j) => `<div class="drow"><label>Minuti<input type="number" min="0" inputmode="numeric" data-dl="${j}" data-k="min" value="${esc(x.min)}"></label><label>Causa<input data-dl="${j}" data-k="cause" class="notr" value="${esc(x.cause)}" placeholder="Pioggia, attesa luce, attrezzatura…"></label><button class="x" data-a="delx" data-i="${j}" aria-label="Togli il ritardo">✕</button></div>`).join('')}
      <div class="dbtns start"><button data-a="deladd">+ Ritardo</button></div></div>
    <div class="card"><h3>Note della giornata</h3><label>Incidenti e infortuni<textarea data-f="incidents" rows="2" placeholder="Nessuno">${esc(d.incidents)}</textarea></label>
      <label>Attrezzatura<textarea data-f="equip" rows="2" placeholder="Guasti, sostituzioni, noleggi extra">${esc(d.equip)}</textarea></label>
      <label>Note generali<textarea data-f="notes" rows="3">${esc(d.notes)}</textarea></label></div>
    <div class="dbtns"><button class="dl" data-a="daydel">Elimina giornata</button><span class="sp"></span><button class="pri" data-a="print">Stampa il rapporto</button></div>`;
  renderFSum();
}
// solo i conti sotto ai campi, così mentre si scrive il fuoco resta dov'è
function renderFSum() {
  const p = P(), d = D(); if (!d || !$('#tsum')) return;
  const x = progress(p, p.days.indexOf(d)), lunch = span(d.lunchIn, d.lunchOut), dl = delayMin(d);
  $('#tsum').innerHTML = parts(`<span>Giornata della troupe</span> <b class="notr">${dur(span(d.call, d.wrap))}</b>`, `<span>Prima del primo ciak</span> <b class="notr">${dur(span(d.call, d.first))}</b>`, lunch != null ? `<span>Pranzo</span> <b class="notr">${dur(lunch)}</b>` : '', dl ? `<span class="warn">${dl} min di ritardo</span>` : '');
  if (d.plan && $('#plan')) $('#plan').innerHTML = `<span>Previsto da Call Sheet</span> · ` + parts(...PL.filter(([k]) => d.plan[k]).map(([k, l]) => `<span>${l}</span> <b class="notr">${esc(d.plan[k])}</b>${k !== 'cast' && d[k] ? ` <span class="notr">(${dlt(d.plan[k], d[k])})</span>` : ''}`));
  $$('[data-crh]').forEach(el => { const h = crewH(d.crew[+el.dataset.crh], d, p.std); el.innerHTML = h.work == null ? '' : parts(`<span>Ore lavorate</span> <b class="notr">${dur(h.work)}</b>`, h.ot ? `<span class="warn">Straordinario</span> <b class="notr">${dur(h.ot)}</b>` : ''); });
  // gli orari lasciati vuoti seguono quelli della giornata anche mentre li scrivi
  $$('[data-cr]').forEach(el => { const c = d.crew[+el.dataset.cr], k = el.dataset.k; if (el === document.activeElement || c[k] !== '') return; if (k === 'meal') el.placeholder = lunchM(d); else el.value = d[k]; });
  $('#psum').innerHTML = parts(`<span>A oggi</span> <b class="notr">${of(x.scenes, p.totScenes)}</b> <span>scene</span>`, `<b class="notr">${of(fmtE(x.pages), p.totPages && fmtE(p.totPages))}</b> <span>pag.</span>`, `<span>${aheadTxt(x.ahead)}</span>`);
}

function renderTot() {
  const p = P(), x = progress(p), ct = crewTot(p);
  $('#tot').innerHTML = `<div class="stats">${stat(of(x.scenes, p.totScenes), 'scene girate')}${stat(of(fmtE(x.pages), p.totPages && fmtE(p.totPages)), 'pagine girate')}${stat(of(p.days.length, p.totDays), 'giornate')}
      ${stat(aheadTxt(x.ahead), 'rispetto al piano', aheadCls(x.ahead))}${stat(x.setups, 'setup')}${stat(x.takes, 'ciak')}${stat(mss(x.screen), 'minuti di girato utile')}${stat(x.delay, 'minuti di ritardo')}</div>
    ${p.totPages && p.totDays ? `<p class="hint"><span>Il piano chiede</span> <b class="notr">${fmtE(Math.round(p.totPages / p.totDays))}</b> <span>pagine al giorno.</span></p>` : '<p class="hint">Scrivi scene, pagine e giornate totali in Progetto (o importale da Breakdown) per vedere anticipo e ritardo.</p>'}
    <div class="tool"><button data-a="export" class="pri" title="PDF, Excel, Word, CSV, Markdown o JSON">Esporta</button></div>
    ${p.days.length ? `<div class="tw"><table><thead><tr><th>#</th><th>Data</th><th>Convocazione</th><th>Fine troupe</th><th>Scene girate</th><th>Pagine</th><th>A oggi</th><th>Setup</th><th>Ciak</th><th>Ritardi</th><th>Piano</th></tr></thead><tbody>${p.days.map((d, i) => {
      const y = progress(p, i);
      return `<tr data-a="openday" data-id="${d.id}"><td><b>${i + 1}</b></td><td class="notr">${esc(dateFmt(d.date))}</td><td class="notr">${esc(d.call)}</td><td class="notr">${esc(d.wrap)}</td><td class="notr">${esc(d.shot)}</td><td class="notr">${of(fmtE(d.pgShot), d.pgPlan && fmtE(d.pgPlan))}</td><td class="notr">${fmtE(y.pages)}</td><td class="notr">${esc(d.setups)}</td><td class="notr">${esc(d.takes)}</td><td class="notr">${delayMin(d) || ''}</td><td class="${aheadCls(y.ahead)}">${y.ahead == null ? '—' : `<span class="notr">${Math.abs(y.ahead) < .05 ? '0' : (y.ahead > 0 ? '+' : '−') + num1(Math.abs(y.ahead))}</span>`}</td></tr>`; }).join('')}</tbody></table></div>` : ''}
    ${ct.length ? `<p class="lbl"><span>Troupe</span> · <span>Straordinario oltre ${num1(p.std)} h al giorno, pranzo escluso.</span></p><div class="tw"><table><thead><tr><th>Nome</th><th>Ruolo</th><th>Giornate</th><th>Ore lavorate</th><th>Straordinario</th></tr></thead><tbody>${ct.map(x => `<tr class="notr"><td><b>${esc(x.name)}</b></td><td>${esc(x.role)}</td><td>${x.days}</td><td>${dur(x.work)}</td><td>${x.ot ? dur(x.ot) : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
}

// ---------- foglio stampato: una giornata in una pagina, carta chiara ----------
function renderSheet() {
  const p = P(), d = D(); if (!d) return $('#sheet').innerHTML = '';
  const x = progress(p, p.days.indexOf(d)), v = s => `<b class="notr">${esc(s || '—')}</b>`;
  const cell = (l, val) => `<div><span>${l}</span>${val}</div>`, pv = k => d.plan?.[k] ? `<small><span>Previsto</span> <span class="notr">${esc(d.plan[k])}${d[k] ? ' · ' + dlt(d.plan[k], d[k]) : ''}</span></small>` : '';
  $('#sheet').innerHTML = `<header><div><p class="k">Rapporto di produzione</p><h1 class="notr">${esc(p.title)}</h1>${p.prod ? `<p class="notr">${esc(p.prod)}</p>` : ''}</div>
      <div class="r"><p class="big">${dayOfM(p, d)}</p><p class="notr">${esc(dateFmt(d.date, {weekday:'long', day:'numeric', month:'long', year:'numeric'}))}</p>${d.loc ? `<p class="notr">${esc(d.loc)}</p>` : ''}</div></header>
    <section><h2>Orari reali</h2><div class="grid6">${cell('Convocazione troupe', v(d.call) + pv('call'))}${cell('Primo ciak', v(d.first) + pv('first'))}${cell('Inizio pranzo', v(d.lunchIn) + pv('lunchIn'))}${cell('Fine pranzo', v(d.lunchOut) + pv('lunchOut'))}${cell('Fine riprese', v(d.camWrap))}${cell('Fine troupe', v(d.wrap) + pv('wrap'))}</div>
      ${d.plan?.cast ? `<p class="pl"><span>Convocazione cast</span> · <span>Previsto</span> <b class="notr">${esc(d.plan.cast)}</b></p>` : ''}</section>
    <section><h2>Scene</h2><table><tbody><tr><th>Pianificate</th><td class="notr">${esc(d.planned || '—')}</td></tr><tr><th>Girate</th><td class="notr">${esc(d.shot || '—')}</td></tr><tr><th>Girate in parte</th><td class="notr">${esc(d.partial || '—')}</td></tr><tr><th>Aggiunte</th><td class="notr">${esc(d.added || '—')}</td></tr></tbody></table>
      <div class="grid6">${cell('Pagine pianificate', v(fmtE(d.pgPlan)))}${cell('Pagine girate', v(fmtE(d.pgShot)))}${cell('Setup', v(d.setups))}${cell('Ciak', v(d.takes))}${cell('Minuti di girato utile', v(d.screen))}${cell('Comparse', v(d.extras))}</div></section>
    <section><h2>Avanzamento</h2><div class="grid6">${cell('Scene girate a oggi', v(of(x.scenes, p.totScenes)))}${cell('Pagine girate a oggi', v(of(fmtE(x.pages), p.totPages && fmtE(p.totPages))))}${cell('Rispetto al piano', `<b>${aheadTxt(x.ahead)}</b>`)}${cell('Primo ciak buono', v(d.firstTake))}${cell('Ultimo ciak', v(d.lastTake))}${cell('Minuti di ritardo', v(String(delayMin(d))))}</div></section>
    ${d.cam ? `<section><h2>Camera</h2><div class="grid6">${cell('Card', v(String(d.cam.cards)))}${cell('Clip', v(String(d.cam.clips)))}${cell('Buone', v(String(d.cam.ok)))}${cell('GB', v(d.cam.gb ? num1(d.cam.gb) : ''))}</div>${d.cam.rolls ? `<table><tbody><tr><th>Roll</th><td class="notr">${esc(d.cam.rolls)}</td></tr></tbody></table>` : ''}</section>` : ''}
    ${d.cast.length ? `<section><h2>Cast</h2><table><thead><tr><th>Personaggio</th><th>Attore / attrice</th><th>Convocazione</th><th>Sul set</th><th>Fine</th></tr></thead><tbody>${d.cast.map(c => `<tr class="notr"><td>${esc(c.role)}</td><td>${esc(c.actor)}</td><td>${esc(c.call)}</td><td>${esc(c.set)}</td><td>${esc(c.wrap)}</td></tr>`).join('')}</tbody></table></section>` : ''}
    ${d.crew.length ? `<section><h2>Troupe</h2><table><thead><tr><th>Nome</th><th>Ruolo</th><th>Convocazione</th><th>Fine</th><th>Pranzo</th><th>Ore lavorate</th><th>Straordinario</th></tr></thead><tbody>${d.crew.map(c => { const t = crewT(c, d), h = crewH(c, d, p.std);
      return `<tr class="notr"><td>${esc(c.name)}</td><td>${esc(c.role)}</td><td>${esc(t.call)}</td><td>${esc(t.wrap)}</td><td>${dur(t.meal)}</td><td>${dur(h.work)}</td><td>${h.ot ? dur(h.ot) : ''}</td></tr>`; }).join('')}</tbody></table></section>` : ''}
    ${d.delays.length ? `<section><h2>Ritardi</h2><table><tbody>${d.delays.map(r => `<tr class="notr"><td class="n">${esc(r.min)}′</td><td>${esc(r.cause)}</td></tr>`).join('')}</tbody></table></section>` : ''}
    <section class="txt">${[['Incidenti e infortuni', d.incidents || '—'], ['Attrezzatura', d.equip], ['Note generali', d.notes]].filter(r => r[1]).map(([l, t]) => `<div><h2>${l}</h2><p class="notr">${esc(t)}</p></div>`).join('')}</section>
    <footer><div><span>Aiuto regista</span><b class="notr">${esc(p.ad)}</b></div><div><span>Direttore di produzione</span><b class="notr">${esc(p.pm)}</b></div></footer>`;
}

// ---------- esporta: le tabelle per ../assets/export.js (numeri come numeri) ----------
const nOr = v => { const n = +String(v ?? '').replace(',', '.'); return v === '' || v == null || !isFinite(n) ? v ?? '' : n; };
// una riga per giornata
function dayRows(p) {
  const head = ['Giorno', 'Data', 'Location', 'Convocazione troupe', 'Primo ciak', 'Inizio pranzo', 'Fine pranzo', 'Fine riprese', 'Fine troupe', 'Pianificate', 'Girate', 'Girate in parte', 'Aggiunte',
    'Pagine pianificate', 'Pagine girate', 'Setup', 'Ciak', 'Minuti di girato utile', 'Comparse', 'Minuti di ritardo', 'Ritardi', 'Incidenti e infortuni', 'Attrezzatura', 'Note generali'].map(tr);
  return [head, ...p.days.map((d, i) => [i + 1, d.date, d.loc, d.call, d.first, d.lunchIn, d.lunchOut, d.camWrap, d.wrap, d.planned, d.shot, d.partial, d.added, fmtE(d.pgPlan), fmtE(d.pgShot),
    nOr(d.setups), nOr(d.takes), nOr(d.screen), nOr(d.extras), delayMin(d), d.delays.map(x => `${x.min}′ ${x.cause}`).join(' | '), d.incidents, d.equip, d.notes])];
}
// orari del cast e ritardi, una riga per voce con la sua giornata
const castRows = p => [['Giorno', 'Data', 'Personaggio', 'Attore / attrice', 'Convocazione', 'Sul set', 'Fine'].map(tr), ...p.days.flatMap((d, i) => d.cast.map(c => [i + 1, d.date, c.role, c.actor, c.call, c.set, c.wrap]))];
// ore della troupe, una riga per persona e giornata, e i totali per persona
const crewRows = p => [['Giorno', 'Data', 'Nome', 'Ruolo', 'Convocazione', 'Fine', 'Pranzo, min', 'Ore lavorate', 'Straordinario, ore'].map(tr), ...p.days.flatMap((d, i) => d.crew.map(c => { const t = crewT(c, d), h = crewH(c, d, p.std); return [i + 1, d.date, c.name, c.role, t.call, t.wrap, t.meal, hr(h.work), hr(h.ot)]; }))];
const crewTotRows = p => [['Nome', 'Ruolo', 'Giornate', 'Ore lavorate', 'Straordinario, ore'].map(tr), ...crewTot(p).map(x => [x.name, x.role, x.days, hr(x.work), hr(x.ot)])];
const delayRows = p => [['Giorno', 'Data', 'Minuti', 'Causa'].map(tr), ...p.days.flatMap((d, i) => d.delays.map(x => [i + 1, d.date, nOr(x.min), x.cause]))];
function openExport() {
  const p = P();
  CinemaExport.open({name:`Report_${p.title}`, title:`Report · ${p.title}`, pdf:A.print,
    tables:() => [{name:tr('Giornate'), rows:dayRows(p)}, {name:tr('Cast'), rows:castRows(p)}, ...(p.days.some(d => d.crew.length) ? [{name:tr('Troupe'), rows:crewRows(p)}, {name:tr('Troupe, totali'), rows:crewTotRows(p)}] : []), {name:tr('Ritardi'), rows:delayRows(p)}],
    extra:[{label:'JSON', note:tr('Backup del progetto, da riaprire su un altro telefono'), run:() => A.pjson({dataset:{id:p.id}})}]});
}

// ---------- esempio (dati inventati) ----------
function example() {
  const t = new Date(), iso = k => { const x = new Date(t); x.setDate(x.getDate() + k); return x.toLocaleDateString('sv'); };
  const c = (role, actor, call, set, wrap) => ({role, actor, call, set, wrap});
  const days = [
    Object.assign(newDay(iso(-2)), {loc:'Faro di Capo Finto · Via dei Ciliegi 12', call:'07:00', first:'08:10', lunchIn:'13:00', lunchOut:'14:00', camWrap:'18:40', wrap:'19:30',
      planned:'1, 2, 3, 5', shot:'1, 2, 3', partial:'5', pgPlan:30, pgShot:25, setups:'14', takes:'41', screen:'4:20', firstTake:'08:22', lastTake:'18:35', extras:'0',
      cast:[c('MARTA', 'Lia Prova', '06:45', '08:00', '18:45'), c('IL GUARDIANO', 'Teo Demo', '09:30', '10:30', '17:00')],
      delays:[{min:30, cause:'Pioggia: esterni sospesi'}, {min:15, cause:'Generatore arrivato tardi'}], equip:'Un monitor da 7" non si accende: sostituito dal noleggio.', notes:'Scena 5 da finire domani: manca il controcampo di Marta.'}),
    Object.assign(newDay(iso(-1)), {loc:'Faro di Capo Finto · Via dei Ciliegi 12', call:'07:00', first:'07:50', lunchIn:'13:15', lunchOut:'14:15', camWrap:'18:10', wrap:'19:00',
      planned:'5, 6, 7, 8', shot:'5, 6, 7, 8, 9', added:'9', pgPlan:32, pgShot:38, setups:'19', takes:'52', screen:'5:45', firstTake:'07:58', lastTake:'18:02', extras:'6',
      cast:[c('MARTA', 'Lia Prova', '06:45', '07:40', '18:15'), c('IL GUARDIANO', 'Teo Demo', '06:45', '07:40', '18:15'), c('PESCATORE', 'Ugo Finto', '11:00', '12:00', '16:30')],
      delays:[], notes:'Anticipata la 9 (breve, stesso set) per sfruttare la luce.'}),
    Object.assign(newDay(iso(0)), {loc:'Porto vecchio · Molo 3', call:'06:00', first:'07:20', lunchIn:'12:30', lunchOut:'13:30', camWrap:'17:30', wrap:'18:30',
      planned:'10, 11, 12, 4', shot:'10, 11', partial:'12', pgPlan:34, pgShot:22, setups:'12', takes:'38', screen:'3:10', firstTake:'07:31', lastTake:'17:22', extras:'14',
      cast:[c('MARTA', 'Lia Prova', '05:45', '07:00', '17:40'), c('PESCATORE', 'Ugo Finto', '05:45', '07:00', '17:40')],
      delays:[{min:40, cause:'Attesa della barca a motore'}, {min:20, cause:'Cambio batterie della gru'}], incidents:'Un elettricista scivola sul molo bagnato: nessuna conseguenza, aggiunti tappeti antiscivolo.'})];
  return fixP({id:uid(), demo:true, title:'Esempio · Il faro d’inverno', prod:'Produzioni Immaginarie', ad:'Nora Esempio', pm:'Dario Prova', upd:Date.now(), totScenes:24, totPages:186, totDays:6, days});
}
function newProject(title) {
  const p = fixP({id:uid(), title:title.trim() || tr('Senza titolo'), upd:Date.now(), days:[]});
  S.projects[p.id] = p; open(p.id, 'giorni');
}
function open(id, tab) { S.cur = id; S.day = null; hist.length = 0; $('#undo').disabled = true; save(); go('proj', tab || 'giorni'); }

// ---------- dialoghi ----------
function dialog(html, cls = '') { const g = $('#dlg'); g.className = cls; g.innerHTML = `<div class="db">${html}</div>`; if (!g.open) { g.showModal(); (g.querySelector('[autofocus]') || g).focus(); } }
const dh = t => `<div class="dh"><h2>${t}</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>`;
let pickFor = null; // 'cur' = nella giornata aperta; altrimenti nella giornata con la stessa data, o in una nuova
function spDlg(pid) {
  const list = spProjects();
  if (!list.length) return dialog(`${dh('Importa da Breakdown')}<p>Nessun piano di lavorazione trovato. Apri Breakdown & Stripboard su questo dispositivo, crea le giornate, poi torna qui.</p><div class="dbtns"><a class="btn" href="../spoglio/">Apri Breakdown</a><button class="pri" data-a="close">Ok</button></div>`);
  const sp = list.find(x => x.id === pid) || list[0];
  dialog(`${dh('Importa da Breakdown')}<label>Progetto<select id="spsel" class="notr">${list.map(x => `<option value="${x.id}"${x === sp ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
    <p class="lbl">${pickFor === 'cur' ? 'Quale giornata del piano va in questo rapporto?' : 'Quale giornata del piano?'}</p><div class="mvl">${sp.days.map((d, i) => { const x = spDay(sp, d); return `<button data-a="spgo" data-i="${i}"><span>Giorno ${i + 1}</span> <small class="notr">${esc(dateFmt(d.date))}</small> <small>${parts(x.planned ? `<span>Scene</span> <span class="notr">${esc(x.planned)}</span>` : '', `<span class="notr">${fmtE(x.pgPlan)}</span> pag.`)}</small></button>`; }).join('')}</div>
    <p class="hint">Porta data, scene pianificate, pagine e cast, e aggiorna scene, pagine e giornate totali del progetto.</p>
    <div class="dbtns">${pickFor === 'cur' ? '' : '<button data-a="spall">Tutte le giornate</button>'}<span class="sp"></span><button data-a="close">Annulla</button></div>`);
}
function ckDlg(pid) {
  const list = ckProjects();
  if (!list.length) return dialog(`${dh('Importa da Supervisor')}<p>Nessun progetto di Script Supervisor trovato su questo dispositivo.</p><div class="dbtns"><a class="btn" href="../supervisor/">Apri Supervisor</a><button class="pri" data-a="close">Ok</button></div>`);
  const ck = list.find(x => x.id === pid) || list.find(x => x.title === P().title) || list[0];
  dialog(`${dh('Importa da Supervisor')}<label>Progetto<select id="cksel" class="notr">${list.map(x => `<option value="${x.id}"${x === ck ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
    <p class="lbl">Quale giornata di ciak?</p><div class="mvl">${[...ck.days].sort((a, b) => natCmp(a.date, b.date)).map(d => { const x = ckDay(ck, d.id); return `<button data-a="ckgo" data-id="${d.id}"${d.date === D()?.date ? ' aria-current="true"' : ''}><span>Giorno ${esc(d.n)}</span> <small class="notr">${esc(dateFmt(d.date))}</small> <small>${parts(`${x.takes} ciak`, x.shot ? `<span>Girate</span> <span class="notr">${esc(x.shot)}</span>` : '')}</small></button>`; }).join('')}</div>
    <p class="hint">Porta scene girate e in parte, pagine, setup, ciak, primo e ultimo ciak, minuti utili e gli orari scritti in Supervisor.</p>
    <div class="dbtns"><button data-a="close">Annulla</button></div>`);
}
function csDlg(pid) {
  const list = csProjects();
  if (!list.length) return dialog(`${dh('Importa da Call Sheet')}<p>Nessun foglio di Call Sheet trovato su questo dispositivo.</p><div class="dbtns"><a class="btn" href="../callsheet/">Apri Call Sheet</a><button class="pri" data-a="close">Ok</button></div>`);
  const cs = list.find(x => x.id === pid) || list.find(x => norm(x.title) === norm(P().title)) || list[0];
  dialog(`${dh('Importa da Call Sheet')}<label>Progetto<select id="cssel" class="notr">${list.map(x => `<option value="${esc(x.id)}"${x === cs ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
    <p class="lbl">Quale giornata del foglio?</p><div class="mvl">${cs.days.map((d, i) => { const x = csDay(d); return `<button data-a="csgo" data-i="${i}"${x.date && x.date === D()?.date ? ' aria-current="true"' : ''}><span>Giorno ${i + 1}</span> <small class="notr">${esc(dateFmt(d.date))}</small> <small>${parts(x.call ? `<span>Convocazione</span> <span class="notr">${esc(x.call)}</span>` : '', x.wrap ? `<span>Fine</span> <span class="notr">${esc(x.wrap)}</span>` : '')}</small></button>`; }).join('')}</div>
    <p class="hint">Porta gli orari previsti: convocazione di troupe e cast, primo ciak, pranzo e fine. Nel rapporto si confrontano con quelli reali.</p>
    <div class="dbtns"><button data-a="close">Annulla</button></div>`);
}
function camDlg(pid) {
  const list = camProjects();
  if (!list.length) return dialog(`${dh('Importa da Camera Report')}<p>Nessun progetto di Camera Report trovato su questo dispositivo.</p><div class="dbtns"><a class="btn" href="../camera/">Apri Camera Report</a><button class="pri" data-a="close">Ok</button></div>`);
  const cp = list.find(x => x.id === pid) || list.find(x => norm(x.title) === norm(P().title)) || list[0];
  dialog(`${dh('Importa da Camera Report')}<label>Progetto<select id="camsel" class="notr">${list.map(x => `<option value="${esc(x.id)}"${x === cp ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
    <p class="lbl">Quale giornata di riprese?</p><div class="mvl">${cp.days.map((d, i) => { const x = camDay(cp, d.id); return `<button data-a="camgo" data-id="${esc(d.id)}"${x.date && x.date === D()?.date ? ' aria-current="true"' : ''}><span>Giorno ${i + 1}</span> <small class="notr">${esc(dateFmt(d.date))}</small> <small>${parts(`${x.cards} card`, `${x.clips} clip`)}</small></button>`; }).join('')}</div>
    <p class="hint">Porta card (roll), clip, buone e GB della giornata.</p>
    <div class="dbtns"><button data-a="close">Annulla</button></div>`);
}
// giornata di destinazione di un'importazione
function target(p, date) {
  if (pickFor === 'cur' && D()) return D();
  let d = p.days.find(x => x.date && x.date === date);
  if (!d) { d = newDay(date); p.days.push(d); }
  return d;
}
$('#dlg').addEventListener('change', e => {
  if (e.target.id === 'spsel') spDlg(e.target.value);
  if (e.target.id === 'cksel') ckDlg(e.target.value);
  if (e.target.id === 'cssel') csDlg(e.target.value);
  if (e.target.id === 'camsel') camDlg(e.target.value);
});
$('#dlg').addEventListener('input', e => {
  const el = e.target, p = P(), std = parseFloat(el.value.replace(',', '.')); if (!el.dataset.pf || (el.dataset.pf === 'std' && !(std >= 1 && std <= 24))) return;
  snap();
  p[el.dataset.pf] = el.dataset.pf === 'std' ? std : el.dataset.pf === 'totPages' ? (parseE(el.value) ?? p.totPages) : /^tot/.test(el.dataset.pf) ? Math.max(0, +el.value || 0) : el.value;
  save(); $('#ttl').textContent = p.title;
});
$('#dlg').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'np_t') { e.preventDefault(); A.create(); } });
$('#dlg').addEventListener('close', () => { if (document.body.dataset.screen === 'proj') render(); });

// campi del rapporto: si salva a ogni tasto, si ridisegnano solo i conti
$('#form').addEventListener('input', e => {
  const el = e.target, d = D(), f = el.dataset.f; if (!d || !(f || el.dataset.c || el.dataset.dl || el.dataset.cr)) return;
  const pg = f === 'pgPlan' || f === 'pgShot' ? parseE(el.value) : 0; if (pg == null) return;
  snap();
  if (f) d[f] = /^pg/.test(f) ? pg : el.value;
  else if (el.dataset.c) d.cast[+el.dataset.c][el.dataset.k] = el.value;
  else if (el.dataset.cr) d.crew[+el.dataset.cr][el.dataset.k] = el.value;
  else d.delays[+el.dataset.dl][el.dataset.k] = el.value;
  save(); renderFSum();
});
$('#form').addEventListener('change', e => {
  if (e.target.id === 'dsel') { S.day = e.target.value; save(); render(); return; }
  if (e.target.dataset.f === 'date') { fixP(P()); save(); render(); } // l'ordine delle giornate segue la data
  if (/^pg/.test(e.target.dataset.f || '')) e.target.value = fmtE(D()[e.target.dataset.f]);
});

// ---------- azioni ----------
const A = {
  back: () => document.body.dataset.screen === 'home' ? location.href = '../app/' : go('home'),
  tab: b => go('proj', b.dataset.v),
  open: b => open(b.dataset.id),
  example: () => { location.href = '../app/?esempio=report'; }, // il demo completo, uguale in tutte le app
  newp: () => dialog(`${dh('Nuovo progetto')}<label>Titolo<input id="np_t" class="notr" autofocus placeholder="Titolo del film, dello spot o della serie"></label>
    <p class="hint">Dopo puoi importare le giornate dal piano di Breakdown, oppure scriverle a mano.</p><div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="create">Crea</button></div>`),
  create: () => { const t = $('#np_t').value; $('#dlg').close(); newProject(t); },
  pdel: b => { const p = S.projects[b.dataset.id]; if (!confirm(tr(`Eliminare «${p.title}»? Non si può annullare.`))) return; delete S.projects[p.id]; if (S.cur === p.id) S.cur = null; save(); renderHome(); },
  openday: b => { S.day = b.dataset.id; save(); go('proj', 'rapporto'); },
  dnav: b => { const p = P(), i = p.days.indexOf(D()) + +b.dataset.d; if (p.days[i]) { S.day = p.days[i].id; save(); render(); } },
  addday: () => { const p = P(), last = p.days.at(-1)?.date, t = last ? new Date(last + 'T12:00') : new Date(); if (last) t.setDate(t.getDate() + 1); const d = newDay(t.toLocaleDateString('sv')); mut(p => p.days.push(d)); S.day = d.id; save(); go('proj', 'rapporto'); },
  daydel: () => { const d = D(); if (!confirm(tr('Eliminare il rapporto di questa giornata?'))) return; S.day = null; mut(p => { p.days = p.days.filter(x => x !== d); }); },
  castadd: () => mut(() => D().cast.push({role:'', actor:'', call:'', set:'', wrap:''})),
  castx: b => mut(() => D().cast.splice(+b.dataset.i, 1)),
  troupe: () => {
    const ps = self.Troupe?.forProject(P().title) || []; if (!ps.length) return toast(tr("Nessuna persona nella troupe del progetto: scrivila nell'app Cinema"));
    let n = 0; mut(() => { const d = D(); ps.forEach(t => { const c = d.crew.find(x => x.pid === t.id); if (c) Object.assign(c, {name:t.name, role:t.role}); else { d.crew.push({pid:t.id, name:t.name, role:t.role, call:'', wrap:'', meal:''}); n++; } }); });
    toast(tr(`${n} persone aggiunte dalla troupe`));
  },
  crewx: b => mut(() => D().crew.splice(+b.dataset.i, 1)),
  deladd: () => { mut(() => D().delays.push({min:'', cause:''})); $$('[data-dl][data-k=min]').at(-1)?.focus(); },
  delx: b => mut(() => D().delays.splice(+b.dataset.i, 1)),
  fromsp: () => { pickFor = document.body.dataset.tab === 'rapporto' && D() ? 'cur' : null; spDlg(); },
  spgo: b => {
    const sp = spProjects().find(x => x.id === $('#spsel').value), day = sp.days[+b.dataset.i], x = spDay(sp, day);
    $('#dlg').close();
    mut(p => { spTotals(p, sp); const d = target(p, x.date); applySp(d, x); S.day = d.id; });
    toast(tr('Giornata importata da Breakdown')); go('proj', 'rapporto');
  },
  spall: () => {
    const sp = spProjects().find(x => x.id === $('#spsel').value); $('#dlg').close();
    mut(p => { spTotals(p, sp); sp.days.forEach(day => { const x = spDay(sp, day); applySp(target(p, x.date), x); }); });
    toast(tr(`${sp.days.length} giornate importate`));
  },
  fromck: () => { pickFor = 'cur'; ckDlg(); },
  ckgo: b => {
    const ck = ckProjects().find(x => x.id === $('#cksel').value), x = ckDay(ck, b.dataset.id);
    $('#dlg').close(); mut(p => applyCk(target(p, x.date), x)); toast(tr('Ciak importati da Supervisor'));
  },
  fromcs: () => { pickFor = 'cur'; csDlg(); },
  csgo: b => {
    const cs = csProjects().find(x => x.id === $('#cssel').value), x = csDay(cs.days[+b.dataset.i]);
    $('#dlg').close(); mut(p => applyCs(target(p, x.date), x)); toast(tr('Orari previsti importati da Call Sheet'));
  },
  fromcam: () => { pickFor = 'cur'; camDlg(); },
  camgo: b => {
    const cp = camProjects().find(x => x.id === $('#camsel').value), x = camDay(cp, b.dataset.id);
    $('#dlg').close(); mut(p => applyCam(target(p, x.date), x)); toast(tr('Card e clip importati da Camera Report'));
  },
  undo,
  settings: () => { const p = P(); dialog(`${dh('Progetto')}<label>Titolo<input data-pf="title" class="notr" value="${esc(p.title)}"></label><label>Produzione<input data-pf="prod" class="notr" value="${esc(p.prod)}"></label>
    <div class="g3"><label>Scene totali<input type="number" min="0" data-pf="totScenes" value="${p.totScenes || ''}"></label><label>Pagine totali<input data-pf="totPages" class="notr" inputmode="decimal" value="${p.totPages ? fmtE(p.totPages) : ''}" placeholder="92 3/8"></label><label>Giornate in piano<input type="number" min="0" data-pf="totDays" value="${p.totDays || ''}"></label></div>
    <p class="hint">Servono per i totali a oggi e per sapere se sei in anticipo o in ritardo. Importando da Breakdown si compilano da soli.</p>
    <div class="g2"><label>Aiuto regista<input data-pf="ad" class="notr" value="${esc(p.ad)}" placeholder="Nome e cognome"></label><label>Direttore di produzione<input data-pf="pm" class="notr" value="${esc(p.pm)}" placeholder="Nome e cognome"></label></div>
    <p class="hint">I due nomi firmano il rapporto stampato.</p>
    <label>Giornata standard, ore<input type="number" min="1" max="24" step="0.5" inputmode="decimal" data-pf="std" value="${p.std}"></label>
    <p class="hint">Le ore della troupe oltre la giornata standard, pranzo escluso, sono straordinario. Dipende dal contratto: controllala.</p>
    <div class="dbtns"><button data-a="pjson" data-id="${p.id}">Scarica JSON del progetto</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`); },
  pjson: b => { const p = S.projects[b.dataset.id]; download(`Report_${p.title.replace(/[^\w]+/g, '_')}.json`, {app:'report', project:p}); },
  backup: () => download(`Report_backup_${new Date().toLocaleDateString('sv')}.json`, {app:'report', projects:S.projects}),
  imp: () => $('#impf').click(),
  export: openExport, close: () => $('#dlg').close(),
  print: () => { if (!D()) return toast(tr('Aggiungi prima una giornata')); renderSheet(); window.print(); },
  lang: () => switchLang($('#lang').value)
};
const spTotals = (p, sp) => { p.totScenes = sp.scenes?.length || p.totScenes; p.totPages = (sp.scenes || []).reduce((a, s) => a + (s.pg || 0), 0) || p.totPages; p.totDays = sp.days.length || p.totDays; p.sp = sp.id; };
function download(name, obj) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], {type:'application/json'})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
document.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a && a.tagName !== 'SELECT' && A[a.dataset.a]) A[a.dataset.a](a, e); });
$('#lang').addEventListener('change', A.lang);
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !e.target.closest('input,textarea') && document.body.dataset.screen === 'proj') { e.preventDefault(); undo(); } });
addEventListener('beforeprint', renderSheet); // anche ⌘P stampa il rapporto della giornata aperta
$('#impf').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'report' || !(d.projects || d.project)) throw 0;
    const list = d.projects ? Object.values(d.projects) : [d.project];
    list.forEach(p => { if (!Array.isArray(p.days)) throw 0; if (d.project) p.id = uid(); S.projects[p.id] = fixP(p); });
    save(); renderHome(); toast(tr(`${list.length} progetti importati`));
  } catch (err) { alert(tr('File non valido: serve un JSON scaricato da Production Report.')); }
});
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

// ?lang=xx e ?demo servono a provare l'app (e alle anteprime)
const Q = new URLSearchParams(location.search);
if (LOCALE[Q.get('lang')]) localStorage.setItem('cinema-lang', Q.get('lang'));
$('#lang').innerHTML = LANGS.map(([k, l]) => `<option value="${k}" lang="${k}">${l}</option>`).join('');
setLang(localStorage.getItem('cinema-lang') || localStorage.getItem('pr.lang') || autoLang());
document.body.dataset.tab = sessionStorage.getItem('pr.tab') || 'giorni';
if (Q.has('demo')) { let p = Object.values(S.projects).find(x => x.demo); if (!p) { p = example(); S.projects[p.id] = p; } const n = +Q.get('demo'); S.cur = p.id; S.day = n ? p.days[n - 1]?.id : null; save(); go('proj', Q.get('tab') || (n ? 'rapporto' : 'giorni')); }
else go(sessionStorage.getItem('pr.screen') || 'home');
// progetto scelto nella home di Cinema (?progetto=Titolo): apre quello con lo stesso titolo; se manca, propone di crearlo col titolo già scritto.
// Il progetto d'esempio di Cinema invece si costruisce da solo, prendendo i dati dalle altre app come farebbe chi lo usa
function fromHub(openIt, create, demo) {
  const t = new URLSearchParams(location.search).get('progetto'), n = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t?.trim()) return; history.replaceState(history.state, '', location.pathname);
  const same = x => n(x) === n(t);
  if (!openIt(same)) (demo && same('Esempio · I pomodori della nonna') ? demo : create)(t.trim(), same);
}
fromHub(same => { const p = Object.values(S.projects).find(x => same(x.title)); if (p) open(p.id); return p; }, t => { go('home'); A.newp(); $('#np_t').value = t; }, (t, same) => { const p = fixP({id:uid(), title:t, upd:Date.now(), days:[]}), sp = spProjects().find(x => same(x.title)), ck = ckProjects().find(x => same(x.title));
  if (sp) { spTotals(p, sp); sp.days.forEach(day => { const x = spDay(sp, day); applySp(target(p, x.date), x); }); }
  if (ck) ck.days.forEach(cd => { if (ck.takes.some(k => k.dayId === cd.id)) { const x = ckDay(ck, cd.id); applyCk(target(p, x.date), x); } });
  S.projects[p.id] = p; open(p.id, 'giorni'); });
// un'altra scheda ha scritto questi progetti, o qui è cambiato il titolo: vedi ../assets/progetti.js
Progetti.sync('report', s => { const {cur, day} = S; S = s?.projects ? s : {projects:{}}; Object.values(S.projects).forEach(fixP); S.cur = S.projects[cur] ? cur : null; S.day = day; hist.length = 0; $('#undo').disabled = true; if ($('#dlg').open) $('#dlg').close(); go(document.body.dataset.screen); }, () => P() && [P().id, P().title]);
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// self-check: ottavi, numeri di scena, avanzamento sul ritmo del piano, lettura di Breakdown e di Supervisor
console.assert(fmtE(11) === '1 3/8' && parseE('1 3/8') === 11 && parseE('3/8') === 3 && parseE('') === 0 && nums('1, 2;12A 13').join() === '1,2,12A,13' && span('23:00', '01:30') === 150, 'report helpers self-check failed');
console.assert((() => { const p = example(), x = progress(p); return x.scenes === 10 && x.pages === 85 && Math.abs(x.ahead - (85 / 31 - 3)) < 1e-9 && progress(p, 0).scenes === 3; })(), 'report progress self-check failed');
console.assert((() => { const sp = {scenes:[{id:'a', num:'1', pg:3, set:'CUCINA', el:{cast:['B', 'A']}}, {id:'b', num:'2', pg:5, loc:'Casa', el:{cast:['A']}}], cast:{A:{id:1, actor:'X'}, B:{id:2, actor:''}}};
  const x = spDay(sp, {date:'2026-01-02', ids:['b', 'a']}); return x.planned === '2, 1' && x.pgPlan === 8 && x.cast.map(c => c.role).join() === 'A,B' && x.cast[0].actor === 'X' && x.loc === 'Casa · CUCINA'; })(), 'report breakdown self-check failed');
console.assert((() => { const ck = {days:[{id:'d', n:1, date:'2026-01-02', call:'07:00', wrap:'18:00'}], scenes:[{num:'1', pages:'1 2/8', done:true, doneDay:'d', est:60}, {num:'2', pages:'1', done:false}],
  takes:[{dayId:'d', scene:'1', shot:'A', time:'08:10', rating:'ok', dur:42}, {dayId:'d', scene:'1', shot:'B', time:'09:00', rating:'ng'}, {dayId:'d', scene:'2', shot:'A', time:'11:30'}, {dayId:'d', scene:'2', shot:'A', time:'11:40', kind:'void'}]};
  const x = ckDay(ck, 'd'), d = Object.assign(newDay(), {planned:'1, 3'}); applyCk(d, x);
  return x.shot === '1' && x.partial === '2' && x.pgShot === 10 && x.setups === '3' && x.takes === '3' && x.firstTake === '08:10' && x.lastTake === '11:30' && x.screen === '0:42' && d.camWrap === '18:00' && d.added === '2'; })(), 'report supervisor self-check failed');
// self-check di Call Sheet (orari previsti, scarto oltre la mezzanotte) e di Camera Report (card, clip, buone, GB)
console.assert((() => { const x = csDay({date:'2026-01-02', start:'08:00', end:'18:00', crew:[{dept:'camera', call:'7:30'}, {dept:'cast', call:'09:00'}, {dept:'cast', call:'08:45'}], shots:[{time:'09:10'}, {time:'08:50'}], blocks:[{kind:'work', from:'08:00'}, {kind:'brk', from:'13:00', to:'14:00'}]});
  return x.call === '07:30' && x.cast === '08:45' && x.first === '08:50' && x.lunchIn === '13:00' && x.lunchOut === '14:00' && x.wrap === '18:00' && dlt('23:50', '00:05') === '+15′' && dlt('08:00', '07:50') === '−10′' && dlt('08:00', '') === ''; })(), 'report call sheet self-check failed');
console.assert((() => { const x = camDay({days:[{id:'d', date:'2026-01-02', cams:[{cards:[{roll:'B001', takes:[{ok:true}], dl:{gb:'12,5'}}, {roll:'A002', takes:[{}, {ok:true}], dl:{gb:'30'}}]}]}]}, 'd'), d = newDay(); applyCam(d, x); applyCam(d, x);
  return x.rolls === 'A002, B001' && x.cards === 2 && x.clips === 3 && x.ok === 2 && x.gb === 42.5 && d.cam.clips === 3; })(), 'report camera self-check failed');
// self-check della troupe: orari vuoti = quelli della giornata, pranzo escluso, straordinario oltre la giornata standard, totali per persona
console.assert((() => { const d = Object.assign(newDay('2026-01-02'), {call:'07:00', wrap:'19:00', lunchIn:'13:00', lunchOut:'14:00', crew:[{pid:'a', name:'Ada', call:'', wrap:'20:00', meal:''}, {pid:'b', name:'Bo', call:'', wrap:'', meal:'30'}, {pid:'c', name:'Cy', call:'', wrap:'', meal:''}]});
  const d2 = Object.assign(newDay('2026-01-03'), {crew:[{pid:'a', name:'Ada', call:'22:00', wrap:'09:00', meal:'60'}]}), p = fixP({title:'t', days:[d, d2]}), h = d.crew.map(c => crewH(c, d, 10)), t = crewTot(p);
  return p.std === 10 && h[0].work === 720 && h[0].ot === 120 && h[1].work === 690 && h[1].ot === 90 && h[2].ot === 60 && t[0].name === 'Ada' && t[0].days === 2 && t[0].ot === 120 && t[0].work === 720 + 600 && hr(90) === 1.5 && crewRows(p).length === 5; })(), 'report troupe self-check failed');
