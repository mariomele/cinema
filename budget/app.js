'use strict';
// Budget: preventivo per categorie (sopra/sotto la linea, post, altro), oneri e imprevisti, top sheet e consuntivo.
// Giornate di ripresa e cast si leggono dal Breakdown (spoglio.v1), le giornate reali e gli straordinari da Production Report (report.v1),
// senza mai scriverci. Dati nel localStorage.
const KEY = 'budget.v1', SP_KEY = 'spoglio.v1', REP_KEY = 'report.v1';
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const natCmp = (a, b) => String(a).localeCompare(String(b), undefined, {numeric:true});
const num = (v, d = 0) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : d; };
const today = () => new Date().toLocaleDateString('sv');

// ---------- ricevute e fatture: file in IndexedDB (il localStorage è troppo piccolo), foto ridotte a 1600 px JPEG, PDF così come sono ----------
// la riga tiene l.rc = [{id, f:id del file o null, pdf, amt, date, note}]; i file si leggono con l'id, come le foto di Location
const idb = new Promise((ok, ko) => { const r = indexedDB.open('budget', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const fst = (mode, fn) => idb.then(db => new Promise((ok, ko) => { const t = db.transaction('files', mode), r = fn(t.objectStore('files')); t.oncomplete = () => ok(r.result); t.onerror = () => ko(t.error); }));
const fPut = (id, b) => fst('readwrite', s => s.put(b, id)), fGet = id => fst('readonly', s => s.get(id));
const URLS = {};
const fDel = id => { URL.revokeObjectURL(URLS[id] || ''); delete URLS[id]; return fst('readwrite', s => s.delete(id)).catch(() => {}); };
async function fillRc(root) {
  for (const el of $$('[data-rf]', root)) {
    const id = el.dataset.rf;
    if (!(id in URLS)) { const b = await fGet(id).catch(() => null); URLS[id] = b ? URL.createObjectURL(b) : ''; }
    if (URLS[id]) el[el.tagName === 'IMG' ? 'src' : 'href'] = URLS[id]; else el.classList.add('miss');
  }
}
async function shrink(file) {
  const bm = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bm.width, bm.height));
  const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); bm.close?.();
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85));
}
const toData = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
const rcFiles = ls => ls.flatMap(l => (l.rc || []).map(r => r.f).filter(Boolean));
const rcSum = l => Math.round(sum((l.rc || []).map(r => num(r.amt))) * 100) / 100;
const rcAmt = l => (l.rc || []).some(r => r.amt != null);
// lo speso segue la somma delle ricevute finché non lo scrivi a mano (rs, come «ar» per Production Report); le ricevute prendono il posto dello speso stimato dal rapporto
function rcSync(l) {
  if (l.act != null && !l.ar && !l.rs) return; // scritto a mano: non si tocca
  if (rcAmt(l)) { l.act = rcSum(l); l.rs = 1; delete l.ar; } else if (l.rs) { l.act = null; delete l.rs; }
}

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
  document.title = tr('Budget · Preventivo e consuntivo di produzione');
  $('#lang').value = LANG;
}
function switchLang(l) {
  localStorage.setItem('bg.lang', l); localStorage.setItem('cinema-lang', l); // una lingua per la home e tutte le app
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (trOrig.has(n) && trDone.get(n) === n.nodeValue) { n.nodeValue = trOrig.get(n); trOrig.delete(n); trDone.delete(n); }
  for (const el of document.body.querySelectorAll('[placeholder],[aria-label],[title]')) { const o = trOrig.get(el); if (o) { for (const a in o) el.setAttribute(a, o[a]); trOrig.delete(el); } }
  setLang(l); render();
}
const autoLang = () => (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase()).find(x => LOCALE[x]) || 'en';
const dateFmt = (t, opt = {day:'numeric', month:'long', year:'numeric'}) => new Date(t).toLocaleDateString(LOCALE[LANG], opt);

// ---------- importi: numeri nei dati, formato della lingua solo a schermo ----------
const CURS = ['EUR', 'USD', 'GBP', 'CHF'];
const fmts = {};
const nf = (k, o) => fmts[k + LANG] ||= new Intl.NumberFormat(LOCALE[LANG], o);
const money = (n, cur = P().cur) => nf(cur, {style:'currency', currency:cur}).format(n || 0);
const smoney = n => nf('s' + P().cur, {style:'currency', currency:P().cur, signDisplay:'exceptZero'}).format(n || 0);
const pct = n => nf('%', {style:'percent', maximumFractionDigits:1}).format(isFinite(n) ? n : 0);

// ---------- conti standard ----------
const GROUPS = [['atl', 'Sopra la linea'], ['btl', 'Sotto la linea'], ['post', 'Post-produzione'], ['oth', 'Altro']];
const UNITS = [['gg', 'giorni'], ['sett', 'settimane'], ['forf', 'forfait'], ['pz', 'pezzi'], ['km', 'km'], ['ore', 'ore']];
// [codice, gruppo, nome, righe [descrizione, unità, persone, 1 = assunzione con contributi, 0 = fattura]]; il cast si riempie dal Breakdown
const TEMPLATE = [
  [1100, 'atl', 'Sceneggiatura e diritti', [['Sceneggiatura', 'forf', 1, 0], ['Diritti', 'forf', 1, 0]]],
  [1200, 'atl', 'Regia', [['Regista', 'forf', 1, 1], ['Aiuto regia', 'gg', 1, 1]]],
  [1300, 'atl', 'Cast', [], 'cast'],
  [2100, 'btl', 'Produzione', [['Direttore di produzione', 'gg', 1, 1], ['Ispettore di produzione', 'gg', 1, 1], ['Segretaria di edizione', 'gg', 1, 1], ['Runner', 'gg', 1, 1]]],
  [2200, 'btl', 'Camera', [['Direttore della fotografia', 'gg', 1, 1], ['Operatore di macchina', 'gg', 1, 1], ['Aiuto operatore', 'gg', 1, 1], ['Noleggio camera e ottiche', 'gg', 1, 0]]],
  [2300, 'btl', 'Luci e macchinisti', [['Capo elettricista', 'gg', 1, 1], ['Elettricisti', 'gg', 2, 1], ['Capo macchinista', 'gg', 1, 1], ['Noleggio luci', 'gg', 1, 0]]],
  [2400, 'btl', 'Suono', [['Fonico di presa diretta', 'gg', 1, 1], ['Microfonista', 'gg', 1, 1], ['Noleggio audio', 'gg', 1, 0]]],
  [2500, 'btl', 'Scenografia', [['Scenografo', 'sett', 1, 1], ['Arredatore', 'sett', 1, 1], ['Materiali e costruzioni', 'forf', 1, 0]]],
  [2600, 'btl', 'Costumi', [['Costumista', 'sett', 1, 1], ['Sarta di set', 'gg', 1, 1], ['Noleggio costumi', 'forf', 1, 0]]],
  [2700, 'btl', 'Trucco e capelli', [['Truccatore', 'gg', 1, 1], ['Parrucchiere', 'gg', 1, 1], ['Materiali di trucco', 'forf', 1, 0]]],
  [2800, 'btl', 'Location', [['Location manager', 'sett', 1, 1], ['Affitto location', 'gg', 1, 0], ['Permessi e occupazione suolo', 'forf', 1, 0]]],
  [2900, 'btl', 'Trasporti', [['Furgone attrezzatura', 'gg', 1, 0], ['Autista', 'gg', 1, 1], ['Carburante', 'km', 1, 0]]],
  [3000, 'btl', 'Catering', [['Pasti', 'gg', 25, 0], ['Acqua e caffè', 'gg', 1, 0]]],
  [3100, 'btl', 'Assicurazioni', [['Assicurazione di produzione', 'forf', 1, 0]]],
  [4100, 'post', 'Montaggio', [['Montatore', 'sett', 1, 1], ['Sala di montaggio', 'sett', 1, 0]]],
  [4200, 'post', 'Color', [['Colorist', 'gg', 1, 1], ['Sala color', 'gg', 1, 0]]],
  [4300, 'post', 'Mix audio', [['Montaggio del suono', 'sett', 1, 1], ['Mix', 'gg', 1, 0]]],
  [4400, 'post', 'Musica', [['Compositore', 'forf', 1, 0], ['Diritti musicali', 'forf', 1, 0]]],
  [5100, 'oth', 'Varie', [['Spese bancarie', 'forf', 1, 0], ['Cancelleria e telefoni', 'forf', 1, 0]]]];
// i nomi entrano nei dati nella lingua del momento: da lì in poi sono testo dell'utente
// come si paga la riga: assunzione (contributi del datore sopra il lordo), ritenuta d'acconto (trattenuta dal lordo e versata con F24), fattura (IVA esclusa, si detrae)
// [chiave, nome, mercato, campo del progetto con la percentuale dei contributi/fringes]; «fat» vale per tutti e due
const PAYS = [['dip', 'Assunzione', 'it', 'fringe'], ['ra', "Ritenuta d'acconto (lordo)", 'it'], ['ran', "Ritenuta d'acconto (netto concordato)", 'it'], ['fat', 'Fattura', ''], ['fen', 'Fattura + ex ENPALS', 'it', 'enp'],
  ['pay', 'Payroll', 'us', 'uf'], ['uni', 'Payroll sindacale', 'us', 'un'], ['lo', 'Loan-out', 'us']];
const MKTS = [['it', 'Italia'], ['us', 'Internazionale (USA, UK)']];
const frKey = l => PAYS.find(x => x[0] === l.pay)?.[3];
// costo per la produzione: il lordo più contributi/fringes del suo metodo di pagamento (IVA esclusa)
const frRate = (l, p) => { const k = frKey(l); return k ? num(p[k]) / 100 : 0; };
const cost = (l, p) => est(l, p) * (1 + frRate(l, p)), acost = (l, p) => num(l.act) * (1 + frRate(l, p));
// netto a pagare: quanto arriva a chi lavora o al fornitore (IVA esclusa); per gli assunti dipende da IRPEF e detrazioni, quindi non si calcola
const lnet = (l, p) => ['dip', 'pay', 'uni'].includes(l.pay) ? null : l.pay === 'ra' || l.pay === 'ran' ? est(l, p) * (1 - num(p.ra) / 100) : est(l, p);
// le quattro colonne di una riga: netto a pagare, lordo, contributi/fringes, costo
const cols = (l, p) => { const g = est(l, p), f = g * frRate(l, p); return {n:lnet(l, p), g, f, e:g + f}; };
const frLbl = p => p.mkt === 'us' ? 'Fringes' : 'Contributi';
const line = (desc, unit = 'gg', mult = 1, fr = false, more) => ({id:uid(), desc, qty:0, unit, rate:0, mult, act:null, pay:fr ? 'dip' : 'fat', ...more});
const template = () => TEMPLATE.map(([code, g, name, ls, k]) => ({id:uid(), code, g, name:tr(name), k, lines:ls.map(([d, u, m, f]) => line(tr(d), u, m, f))}));

// ---------- conti: stima = quantità × tariffa × persone; oneri sulle righe che li hanno; imprevisti su tutto ----------
const raw = l => num(l.qty) * num(l.rate) * num(l.mult, 1);
// lordo della riga: con «ritenuta, netto concordato» la tariffa è quanto riceve il collaboratore, il lordo si ricava (netto ÷ (1 − ritenuta))
const est = (l, p) => l.pay === 'ran' ? raw(l) / (1 - Math.min(99, num(p?.ra, 20)) / 100) : raw(l);
const sum = a => a.reduce((x, y) => x + y, 0);
// straordinari da Production Report: ore × tariffa oraria della riga × persone (con la stessa regola di pagamento della riga)
const otCost = (l, p) => l.ot && num(l.otr) ? est({...l, qty:l.ot, rate:l.otr}, p) : 0;
const repAct = (l, p) => Math.round((est({...l, qty:l.rd}, p) + otCost(l, p)) * 100) / 100;
const realDays = n => n === 1 ? "1 giornata reale" : `${n} giornate reali`;
function piHTML(p, l) {
  const x = cols(l, p), c = (k, v) => `<span><small>${tr(k)}</small><b>${v}</b></span>`;
  return c('Netto a pagare', x.n == null ? '—' : money(x.n)) + c('Lordo', money(x.g)) + c(frLbl(p), money(x.f)) + c('Costo', money(x.e)) + `<em class="notr">${esc(payInfo(p, l))}</em>`;
}
// cosa vuol dire il lordo di una riga secondo come si paga: costo per la produzione e netto per chi la riceve
function payInfo(p, l) {
  const g = est(l, p), rit = g * p.ra / 100, enp = g * num(p.enp) / 100;
  if (l.pay === 'pay' || l.pay === 'uni') { const r = num(p[frKey(l)]); return r ? tr(`Lordo ${money(g)} + fringes ${r}% ${money(g * r / 100)} = costo ${money(g * (1 + r / 100))}`) : tr(`Lordo ${money(g)} · fringes a 0%: imposta la percentuale in Impostazioni`); }
  if (l.pay === 'lo') return tr(`Loan-out: niente fringes · costo ${money(g)}`);
  if (l.pay === 'dip' && !p.fringe) return tr(`Lordo ${money(g)} · contributi a 0%: imposta la percentuale in Impostazioni`);
  if (l.pay === 'dip') return tr(`Lordo ${money(g)} + contributi ${p.fringe}% ${money(g * p.fringe / 100)} = costo ${money(g * (1 + p.fringe / 100))}`);
  if (l.pay === 'ran') return tr(`Netto concordato ${money(raw(l))} → lordo ${money(g)} (ritenuta ${p.ra}% ${money(rit)}) = costo ${money(g)}`);
  if (l.pay === 'fen') return num(p.enp) ? tr(`Imponibile ${money(g)} + ex ENPALS ${p.enp}% ${money(enp)} = costo ${money(g + enp)}`) : tr(`Imponibile ${money(g)} · ex ENPALS a 0%: imposta la percentuale in Impostazioni`);
  if (l.pay === 'ra') return tr(`Lordo ${money(g)} − ritenuta ${p.ra}% ${money(g * p.ra / 100)} = netto al collaboratore ${money(g * (1 - p.ra / 100))} · costo ${money(g)}`);
  return tr(`Imponibile ${money(g)}, IVA esclusa · costo ${money(g)}`);
}
function totals(p) {
  // tutte le cifre sono costi per la produzione (contributi compresi); «fr» dice quanto ne sono contributi, «gross» il lordo
  const cat = {}, grp = Object.fromEntries(GROUPS.map(([g]) => [g, {e:0, a:0}])); let sub = 0, subA = 0, fr = 0, frA = 0, raB = 0, gross = 0;
  for (const c of p.cats) {
    const e = sum(c.lines.map(l => cost(l, p))), a = sum(c.lines.map(l => acost(l, p))), spent = c.lines.some(l => l.act != null);
    const k = c.lines.map(l => cols(l, p)), g = sum(k.map(x => x.g)), f = sum(k.map(x => x.f)), n = sum(k.map(x => x.n ?? 0)), nx = k.some(x => x.n == null && x.g);
    cat[c.id] = {e, a, spent, g, f, n, nx}; const G = grp[c.g]; G.e += e; G.a += a; G.g = (G.g || 0) + g; G.f = (G.f || 0) + f; G.n = (G.n || 0) + n; G.nx ||= nx; sub += e; subA += a;
    for (const l of c.lines) { const r = frRate(l, p); gross += est(l, p); fr += est(l, p) * r; frA += num(l.act) * r; if (l.pay === 'ra' || l.pay === 'ran') raB += est(l, p); }
  }
  const cont = sub * p.cont / 100, tot = sub + cont, mk = tot * num(p.mk) / 100;
  // budget del cliente: tolto il markup dell'agenzia resta il netto per la produzione
  // rate del cliente: «50+30+20» → tre rate sul totale al cliente; se la somma non fa 100 lo si dice
  const parts_ = String(p.split || '').split(/[+,;\s]+/).map(x => num(x)).filter(x => x > 0), price = tot + mk;
  const split = parts_.length ? {r:parts_.map(x => x * price / 100), pc:parts_, ok:Math.abs(sum(parts_) - 100) < 0.01, paid:parts_.map((_, i) => !!p.paid?.[i])} : null;
  if (split) { split.inc = sum(split.r.filter((_, i) => split.paid[i])); split.due = price - split.inc; }
  const net = p.client ? p.client / (1 + num(p.mk) / 100) : null;
  const net0 = sum(Object.values(grp).map(x => x.n || 0)), nx = Object.values(grp).some(x => x.nx);
  return {cat, grp, sub, gross, fr, netPay:net0, nx, cont, tot, subA, frA, totA:subA, spent:p.cats.some(c => cat[c.id].spent),
    rit:raB * num(p.ra) / 100, split, mk, price:tot + mk, net, margin:net == null ? null : net - tot};
}

// ---------- stato ----------
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S || !S.projects) S = {cur:null, projects:{}};
const P = () => S.projects[S.cur];
// i dati arrivano anche da file importati: numeri sempre numeri, testi sempre testi
function fixP(p) {
  p.id ||= uid(); p.title = String(p.title ?? ''); p.cur = CURS.includes(p.cur) ? p.cur : 'EUR';
  p.fringe = num(p.fringe); p.cont = num(p.cont, 10); p.ra = num(p.ra, 20); p.enp = num(p.enp); p.uf = num(p.uf); p.un = num(p.un);
  // valori indicativi (una volta sola, solo dove la percentuale è ancora a zero): si cambiano in Impostazioni
  if (!p.rates2) { p.fringe ||= 33; p.enp ||= 23.81; p.uf ||= 20; p.un ||= 35; p.rates2 = 1; } p.mkt = p.mkt === 'us' ? 'us' : 'it'; p.split = String(p.split ?? ''); p.mk = num(p.mk); p.client = num(p.client) || null; p.upd ||= Date.now();
  p.cats = (Array.isArray(p.cats) ? p.cats : []).map(c => ({...c, id:c.id || uid(), code:num(c.code), g:GROUPS.some(([g]) => g === c.g) ? c.g : 'oth', name:String(c.name ?? ''),
    lines:(Array.isArray(c.lines) ? c.lines : []).map(l => ({...l, id:l.id || uid(), desc:String(l.desc ?? ''), qty:num(l.qty), unit:UNITS.some(([u]) => u === l.unit) ? l.unit : 'forf',
      rate:num(l.rate), mult:num(l.mult, 1), act:l.act == null || l.act === '' ? null : num(l.act),
      pay:PAYS.some(([k]) => k === l.pay) ? l.pay : l.fr ? 'dip' : 'fat', fr:undefined,
      rc:Array.isArray(l.rc) && l.rc.length ? l.rc.filter(r => r && typeof r === 'object').map(r => ({id:String(r.id || uid()), f:typeof r.f === 'string' && r.f ? r.f : null, pdf:!!r.pdf,
        amt:r.amt == null || r.amt === '' ? null : num(r.amt), date:/^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : '', note:String(r.note ?? '')})) : undefined}))}));
  sortCats(p); return p;
}
const sortCats = p => p.cats.sort((a, b) => GROUPS.findIndex(([g]) => g === a.g) - GROUPS.findIndex(([g]) => g === b.g) || a.code - b.code);
Object.values(S.projects).forEach(fixP);
if (S.cur && !S.projects[S.cur]) S.cur = null;
function save() {
  if (P()) P().upd = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert(tr('Memoria del browser piena: scarica un backup e togli i progetti vecchi.')); }
}
// annulla: istantanee del progetto aperto. Aggiungere o togliere un file di ricevuta svuota la storia (come le foto in Location),
// così un'istantanea non può mai citare un file già eliminato
const hist = []; let lastSnap = 0;
const noUndo = () => { hist.length = 0; $('#undo').disabled = true; };
function snap() { const t = Date.now(); if (t - lastSnap > 800) { hist.push(JSON.stringify(P())); if (hist.length > 60) hist.shift(); } lastSnap = t; $('#undo').disabled = false; }
function undo() {
  if (!hist.length) return;
  const p = JSON.parse(hist.pop()); S.projects[p.id] = p; S.cur = p.id; lastSnap = 0; save();
  if ($('#dlg').open) $('#dlg').close();
  render(); $('#undo').disabled = !hist.length; toast(tr('Modifica annullata'));
}
const mut = fn => { snap(); fn(P()); save(); render(); };
const findLine = (p, id) => { for (const c of p.cats) { const l = c.lines.find(x => x.id === id); if (l) return [l, c]; } return []; };

// ---------- schermate ----------
function go(screen, tab) {
  if (screen === 'proj' && !P()) screen = 'home';
  document.body.dataset.screen = screen;
  if (tab) document.body.dataset.tab = tab;
  sessionStorage.setItem('bg.screen', screen); sessionStorage.setItem('bg.tab', document.body.dataset.tab);
  render(); $('main .screen:not([hidden])')?.scrollTo(0, 0);
}
function render() {
  const sc = document.body.dataset.screen, tab = document.body.dataset.tab, p = P();
  $('#ttl').textContent = sc === 'proj' ? p.title : 'Budget';
  $$('.tabs [data-v]').forEach(b => b.toggleAttribute('aria-current', b.dataset.v === tab));
  $$('main .screen').forEach(s => { s.hidden = sc !== 'proj' || s.id !== tab; });
  if (sc === 'home') return renderHome();
  if (tab === 'top') renderTop(); else if (tab === 'det') renderDet(); else renderCons();
}
const parts = (...a) => a.filter(Boolean).map(x => `<span>${x}</span>`).join(' · '); // un pezzo per nodo, così ogni pezzo si traduce da solo
const unitSel = u => UNITS.map(([k, n]) => `<option value="${k}"${k === u ? ' selected' : ''}>${n}</option>`).join('');
const grpName = g => GROUPS.find(x => x[0] === g)[1];
const printHead = what => { const p = P(); return `<div class="phead"><b class="notr">${esc(p.title)}</b> <span>${what}</span> <span class="notr">${esc(dateFmt(Date.now()))}</span></div>`; };

// ---------- home ----------
function renderHome() {
  const list = Object.values(S.projects).sort((a, b) => b.upd - a.upd);
  $('#plist').innerHTML = list.length ? list.map(p => {
    const T = totals(p), n = sum(p.cats.map(c => c.lines.length));
    return `<article class="proj"><button class="open" data-a="open" data-id="${p.id}"><span class="ver">${parts(`${n} righe`, p.cur)}</span><h3 class="notr">${esc(p.title)}</h3>
      <span class="meta">${parts(`Totale ${money(T.tot, p.cur)}`, T.spent ? `Speso ${money(T.totA, p.cur)}` : '', p.from ? `Da Breakdown: ${p.from.days} giornate` : '')}</span></button>
      <div class="pops"><button data-a="pjson" data-id="${p.id}">JSON</button><button data-a="pdup" data-id="${p.id}">Duplica</button><button data-a="pdel" data-id="${p.id}">Elimina</button></div></article>`;
  }).join('') : `<div class="empty"><p>Nessun progetto. Creane uno: parte già con i conti standard di un film. Oppure guarda come funziona con un esempio.</p><div class="dbtns start"><button class="pri" data-a="newp">+ Nuovo progetto</button><button data-a="example">Apri l'esempio</button></div></div>`;
}

// ---------- top sheet: una pagina, categorie per gruppo, oneri, imprevisti, totale ----------
function renderTop() {
  const p = P(), T = totals(p), A = T.spent, pc = v => T.tot ? pct(v / T.tot) : '—';
  // netto a pagare (con * se ci sono assunti, il cui netto non si calcola), lordo, contributi, costo, %, consuntivo
  const nv = x => x ? `${money(x.n)}${x.nx ? '<sup title="Senza il netto degli assunti: dipende da IRPEF e detrazioni">*</sup>' : ''}` : '';
  const cell = (e, a, x) => `<td class="n mu">${nv(x)}</td><td class="n mu">${x ? money(x.g) : ''}</td><td class="n mu">${x ? money(x.f) : ''}</td><td class="n">${money(e)}</td><td class="n pc">${pc(e)}</td>${A ? `<td class="n">${money(a)}</td>` : ''}`;
  const rows = GROUPS.map(([g, gn]) => {
    const cs = p.cats.filter(c => c.g === g); if (!cs.length) return '';
    return `<tr class="gh"><th colspan="${A ? 8 : 7}">${gn}</th></tr>` + cs.map(c => `<tr><td class="cd">${c.code}</td><td class="notr">${esc(c.name)}</td>${cell(T.cat[c.id].e, T.cat[c.id].a, T.cat[c.id])}</tr>`).join('')
      + `<tr class="gs"><td></td><td>Totale ${gn}</td>${cell(T.grp[g].e, T.grp[g].a, T.grp[g])}</tr>`;
  }).join('');
  const tot = (lbl, e, a, cls = '', x) => `<tr class="${cls}"><td></td><td>${lbl}</td>${cell(e, a, x)}</tr>`;
  $('#topv').innerHTML = `<article class="sheet">
    <header><div><p class="kick">Top sheet</p><h2 class="notr">${esc(p.title)}</h2></div><p class="meta">${parts(p.cur, frLbl(p), `Imprevisti ${p.cont}%`, p.mk ? `Markup ${p.mk}%` : '')}<br>${parts(p.from ? `Da Breakdown: ${p.from.days} giornate` : '', `<span class="notr">${esc(dateFmt(Date.now()))}</span>`)}</p></header>
    <div class="tw"><table class="ts"><thead><tr><th>Conto</th><th>Categoria</th><th class="n">Netto a pagare</th><th class="n">Lordo</th><th class="n">${frLbl(p)}</th><th class="n">Costo</th><th class="n">%</th>${A ? '<th class="n">Consuntivo</th>' : ''}</tr></thead><tbody>${rows}</tbody>
    <tfoot>${tot('Subtotale', T.sub, T.subA, '', {n:T.netPay, nx:T.nx, g:T.gross, f:T.fr})}${tot(`Imprevisti ${p.cont}%`, T.cont, 0)}${tot('Totale generale', T.tot, T.totA, 'gt')}${p.mk ? tot(`Markup agenzia ${p.mk}%`, T.mk, 0) + tot('Totale al cliente', T.price, 0, 'gt') : ''}</tfoot></table></div>
    <div class="big"><span>${p.mk ? 'Totale al cliente' : 'Totale generale'}</span><b>${money(p.mk ? T.price : T.tot)}</b></div>
    ${T.net != null ? `<div class="stats nets"><div class="stat"><b>${money(p.client)}</b><span>Budget del cliente</span></div><div class="stat"><b>${money(T.net)}</b><span>Netto per la produzione</span></div><div class="stat"><b class="${T.margin < -0.005 ? 'over' : 'ok'}">${smoney(T.margin)}</b><span>Netto − totale generale</span></div></div>` : ''}
    ${T.split ? `<div class="stats nets">${T.split.r.map((v, i) => `<div class="stat"><b>${money(v)}</b><span>${tr(`Rata ${i + 1} · ${T.split.pc[i]}%`)}</span></div>`).join('')}</div>${T.split.ok ? '' : `<p class="meta over">${tr(`Le rate fanno ${sum(T.split.pc)}%, non 100%`)}</p>`}` : ''}
    ${T.rit ? `<p class="meta">${parts(`Ritenute d'acconto ${p.ra}%: ${money(T.rit)}`, 'già nel lordo, da versare con F24')}</p>` : ''}</article>
    <p class="hint np">Ogni cifra è il costo per la produzione: il lordo più i contributi del suo metodo di pagamento, IVA esclusa. La ritenuta d'acconto si trattiene dal lordo e non cambia il costo. Lordo e netto di ogni riga sono in Dettaglio.</p>`;
}

// ---------- dettaglio: tutte le righe per categoria, ripiegabili ----------
const opened = new Set(); let openDefault = matchMedia('(min-width:701px)').matches; // sul telefono le categorie partono chiuse
const isOpen = id => opened.has(id) !== openDefault; // «opened» tiene le eccezioni al default
function renderDet() {
  const p = P(), T = totals(p);
  $('#detv').innerHTML = printHead('Dettaglio') + (p.cats.length ? GROUPS.map(([g, gn]) => {
    const cs = p.cats.filter(c => c.g === g); if (!cs.length) return '';
    return `<h3 class="gt3"><span>${gn}</span><b data-o="g:${g}">${money(T.grp[g].e)}</b></h3>` + cs.map(c => `<details class="cat" data-c="${c.id}"${isOpen(c.id) ? ' open' : ''}>
      <summary><span class="cd">${c.code}</span><span class="nm notr">${esc(c.name)}</span><span class="cnt">${c.lines.length} righe</span><b data-o="ce:${c.id}">${money(T.cat[c.id].e)}</b></summary>
      <div class="cbody">
        <div class="lh" aria-hidden="true"><span>Descrizione</span><span>Quantità</span><span>Unità</span><span></span><span>Tariffa</span><span></span><span>Persone</span><span>Pagamento</span><span>Costo</span><span></span></div>
        ${c.lines.map(l => `<div class="ln${l.src ? ' auto' : ''}" data-l="${l.id}">
          <input class="d notr" data-k="desc" value="${esc(l.desc)}" placeholder="Descrizione" aria-label="Descrizione">
          <input class="q" type="number" inputmode="decimal" step="any" min="0" data-k="qty" value="${l.qty}" aria-label="Quantità">
          <select class="u" data-k="unit" aria-label="Unità">${unitSel(l.unit)}</select><span class="x">×</span>
          <input class="r" type="number" inputmode="decimal" step="any" min="0" data-k="rate" value="${l.rate}" aria-label="Tariffa">
          <span class="x">×</span><input class="m" type="number" inputmode="decimal" step="any" min="0" data-k="mult" value="${l.mult}" aria-label="Persone" title="Persone o moltiplicatore">
          <select class="fr" data-k="pay" aria-label="Pagamento" title="Come si paga: assunzione con contributi, ritenuta d'acconto o fattura">${PAYS.filter(([k, , m]) => !m || m === p.mkt || k === l.pay).map(([k, n]) => `<option value="${k}"${k === l.pay ? ' selected' : ''}>${n}</option>`).join('')}</select>
          <b class="t" data-o="le:${l.id}">${money(cost(l, p))}</b>
          <button class="del" data-a="ldel" data-l="${l.id}" aria-label="Elimina riga">✕</button>
          <div class="pi" data-o="pi:${l.id}" title="${esc(payInfo(p, l))}">${piHTML(p, l)}</div></div>`).join('')}
        <div class="cfoot"><button data-a="ladd" data-c="${c.id}">+ Riga</button><span class="sp"></span>
          <input class="cname notr" data-ck="name" value="${esc(c.name)}" aria-label="Nome della categoria">
          <input class="ccode" type="number" step="1" data-ck="code" value="${c.code}" aria-label="Conto" title="Conto">
          <button class="dl" data-a="catdel" data-c="${c.id}">Elimina categoria</button></div>
      </div></details>`).join('');
  }).join('') + `<div class="dtot dsm"><span>Lordo</span><b data-o="gross">${money(T.gross)}</b></div>
    <div class="dtot dsm"><span>+ ${frLbl(p)}</span><b data-o="fr">${money(T.fr)}</b></div>
    <div class="dtot"><span>Costo per la produzione</span><b data-o="sub">${money(T.sub)}</b></div>
    ${T.rit ? `<p class="hint">${parts(`Ritenute d'acconto ${p.ra}%: ${money(T.rit)}`, 'già nel lordo, da versare con F24')}</p>` : ''}<p class="hint">Le righe con il bordo verde acqua arrivano da Breakdown: se ne cambi quantità, unità o descrizione, Breakdown non le tocca più.</p>`
    : '<div class="empty"><p>Nessuna categoria.</p></div>');
}

// ---------- consuntivo: preventivo contro speso, scostamento colorato ----------
const vcls = (e, a) => a > e + 0.005 ? 'over' : 'ok';
function renderCons() {
  const p = P(), T = totals(p), base = T.sub;
  $('#consv').innerHTML = printHead('Consuntivo') + `<div class="stats">
      <div class="stat"><b data-o="cbase">${money(base)}</b><span>Preventivo senza imprevisti</span></div>
      <div class="stat"><b data-o="ctot">${money(T.totA)}</b><span>Speso, con oneri</span></div>
      <div class="stat"><b data-o="cvar" class="${vcls(base, T.totA)}">${smoney(base - T.totA)}</b><span>Scostamento</span></div>
      <div class="stat"><b data-o="cpct">${pct(base ? T.totA / base : 0)}</b><span>Speso sul preventivo</span></div></div>
    ${T.split ? (() => { const paid = T.split.paid, inc = T.split.inc;
      return `<h3 class="gt3"><span>Rate del cliente</span></h3><div class="stats">${T.split.r.map((v, i) => `<label class="stat rata${paid[i] ? ' on' : ''}"><b>${money(v)}</b><span><input type="checkbox" data-rata="${i}"${paid[i] ? ' checked' : ''}> ${tr(`Rata ${i + 1} · ${T.split.pc[i]}%`)} · ${paid[i] ? tr('incassata') : tr('da incassare')}</span></label>`).join('')}</div>
      <div class="stats"><div class="stat"><b>${money(inc)}</b><span>Incassato</span></div><div class="stat"><b>${money(T.split.due)}</b><span>Da incassare</span></div><div class="stat"><b class="${inc - T.totA < -0.005 ? 'over' : 'ok'}">${smoney(inc - T.totA)}</b><span>Incassato − speso</span></div></div>`; })() : ''}
    <div class="tool"><button data-a="rep" title="Giornate reali e straordinari da un progetto di Production Report">Da Production Report</button></div>
    <p class="hint">Scrivi lo speso di ogni riga quando arriva la fattura. Scostamento = preventivo − speso: rosso quando sfori.</p>
    ${p.rep ? `<p class="hint">${parts(`<span>Da Production Report:</span> <span class="notr">${esc(p.rep.title)}</span>`, realDays(p.rep.days), `straordinari oltre ${p.rep.std} h al giorno, pranzo escluso`)}</p>` : ''}
    <div class="sh" aria-hidden="true"><span></span><span></span><span>Preventivo</span><span>Speso</span><span>Scostamento</span></div>` +
    GROUPS.map(([g, gn]) => {
      const cs = p.cats.filter(c => c.g === g && c.lines.length); if (!cs.length) return '';
      return `<h3 class="gt3"><span>${gn}</span></h3>` + cs.map(c => { const t = T.cat[c.id]; return `<details class="cat" data-c="${c.id}"${isOpen(c.id) ? ' open' : ''}>
        <summary class="cs"><span class="cd">${c.code}</span><span class="nm notr">${esc(c.name)}</span><span class="n">${money(t.e)}</span><span class="n" data-o="ca:${c.id}">${money(t.a)}</span><b class="n ${t.spent ? vcls(t.e, t.a) : ''}" data-o="cv:${c.id}">${t.spent ? smoney(t.e - t.a) : '—'}</b></summary>
        <div class="cbody"><div class="ch" aria-hidden="true"><span>Descrizione</span><span>Preventivo</span><span>Speso</span><span>Scostamento</span></div>
        ${c.lines.map(l => `<div class="cl" data-l="${l.id}"><span class="d"><span class="notr">${esc(l.desc) || '—'}</span>${l.rd != null ? `<small>${parts(realDays(l.rd), l.ot ? `<span class="notr">${hrs(l.ot)}</span> h di straordinario` : '')}</small>` : ''}${l.ot ? `<label class="otr"><span>€/h straordinario</span><input type="number" inputmode="decimal" step="any" min="0" data-k="otr" value="${l.otr ?? ''}" placeholder="—"><b data-o="lo:${l.id}">${money(otCost(l, p))}</b></label>` : ''}${rcChip(l)}</span><span class="e">${money(cost(l, p))}</span>
          <input class="a" type="number" inputmode="decimal" step="any" data-k="act" value="${l.act ?? ''}" placeholder="—" aria-label="Speso">
          <b class="v ${l.act != null ? vcls(cost(l, p), acost(l, p)) : ''}" data-o="lv:${l.id}">${l.act != null ? smoney(cost(l, p) - acost(l, p)) : '—'}</b></div>`).join('')}</div></details>`; }).join('');
    }).join('');
}

// ricevute della riga: il chip apre il dialogo con miniature, importo, data, nota
const rcN = n => n === 1 ? '1 ricevuta' : `${n} ricevute`;
const rcChip = l => { const n = (l.rc || []).length;
  return `<button class="rcb${n ? ' on' : ' np'}" data-a="rc" data-l="${l.id}" title="Ricevute e fatture">${n ? parts(rcN(n), rcAmt(l) ? money(rcSum(l)) : '') : '<span>+ Ricevuta</span>'}</button>`; };
const rcFoot = l => { const off = rcAmt(l) && !l.rs && Math.abs(num(l.act) - rcSum(l)) > 0.005;
  return (l.rc || []).length ? `<p class="rcs">${parts(`Somma ${money(rcSum(l))}`, l.rs ? 'lo speso segue le ricevute' : '')}</p>${off ? `<div class="dbtns start"><button data-a="rcuse" data-l="${l.id}">Usa la somma come speso</button></div>` : ''}`
    : '<p class="hint">Nessuna ricevuta. Scatta una foto o scegli un\'immagine o un PDF.</p>'; };
function rcDlg(id) {
  const [l] = findLine(P(), id); if (!l) return;
  dialog(`<div class="dh"><h2>Ricevute e fatture</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p class="notr">${esc(l.desc) || '—'}</p>
    <div class="rcl" data-l="${l.id}">${(l.rc || []).map(r => `<div class="rc" data-r="${r.id}">
      ${!r.f ? '<span class="rth">—</span>' : r.pdf ? `<a class="rth" data-rf="${r.f}" target="_blank" rel="noopener">PDF</a>` : `<button class="rth" data-a="rcview" data-f="${r.f}" aria-label="Vedi la ricevuta"><img data-rf="${r.f}" alt=""></button>`}
      <div class="rcf"><label>Importo<input type="number" inputmode="decimal" step="any" data-rk="amt" value="${r.amt ?? ''}" placeholder="—"></label>
        <label>Data<input type="date" data-rk="date" value="${esc(r.date)}"></label>
        <label class="w">Fornitore o nota<input class="notr" data-rk="note" value="${esc(r.note)}"></label></div>
      <button class="del" data-a="rcdel" data-r="${r.id}" aria-label="Elimina la ricevuta">✕</button></div>`).join('')}</div>
    <div id="rcfoot">${rcFoot(l)}</div>
    <p class="hint">Importi IVA esclusa, come lo speso. Finché non scrivi lo speso a mano, lo speso della riga è la somma delle ricevute.</p>
    <div class="dbtns"><label class="btn">Scatta foto<input type="file" accept="image/*" capture="environment" data-rcadd="${l.id}" hidden></label><label class="btn">Scegli file<input type="file" accept="image/*,application/pdf" multiple data-rcadd="${l.id}" hidden></label>
      <button data-a="rcnew" data-l="${l.id}">+ Solo importo</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`, 'rcd');
  fillRc($('#dlg'));
}
const rcOf = el => { const [l] = findLine(P(), el.closest('[data-l]')?.dataset.l); return [l, l?.rc?.find(x => x.id === el.closest('[data-r]')?.dataset.r)]; };
$('#dlg').addEventListener('input', e => {
  const el = e.target, k = el.dataset.rk; if (!k) return;
  const [l, r] = rcOf(el); if (!r) return;
  snap(); r[k] = k === 'amt' ? (el.value === '' ? null : num(el.value)) : el.value; rcSync(l); save(); $('#rcfoot').innerHTML = rcFoot(l);
});
$('#dlg').addEventListener('change', async e => {
  const id = e.target.dataset.rcadd; if (!id) return;
  const fs = [...e.target.files], [l] = findLine(P(), id); e.target.value = ''; if (!fs.length || !l) return;
  toast(tr('Salvo i file…'));
  for (const f of fs) {
    try {
      const pdf = f.type === 'application/pdf'; if (!pdf && !f.type.startsWith('image/')) throw 0;
      const fid = uid(); await fPut(fid, pdf ? f : await shrink(f)); (l.rc ||= []).push({id:uid(), f:fid, pdf, amt:null, date:today(), note:''});
    } catch (err) { toast(tr('Questo file non si legge: prova un JPEG, un PNG o un PDF.')); }
  }
  noUndo(); save(); rcDlg(id);
});

// aggiorna solo i numeri mentre si scrive, così il campo non perde il fuoco
function paint() {
  const p = P(), T = totals(p), base = T.sub;
  for (const el of $$('[data-o]')) {
    const [k, id] = el.dataset.o.split(':'); let v, c = null;
    if (k === 'le') v = money(cost(findLine(p, id)[0], p));
    else if (k === 'lo') v = money(otCost(findLine(p, id)[0], p));
    else if (k === 'lv') { const l = findLine(p, id)[0]; v = l.act != null ? smoney(cost(l, p) - acost(l, p)) : '—'; c = l.act != null ? vcls(cost(l, p), acost(l, p)) : ''; }
    else if (k === 'ce') v = money(T.cat[id].e);
    else if (k === 'ca') v = money(T.cat[id].a);
    else if (k === 'cv') { const t = T.cat[id]; v = t.spent ? smoney(t.e - t.a) : '—'; c = t.spent ? vcls(t.e, t.a) : ''; }
    else if (k === 'g') v = money(T.grp[id].e);
    else if (k === 'sub') v = money(T.sub);
    else if (k === 'fr') v = money(T.fr);
    else if (k === 'gross') v = money(T.gross);
    else if (k === 'pi') { const l = findLine(p, id)[0], h = piHTML(p, l); if (el.innerHTML !== h) el.innerHTML = h; el.title = payInfo(p, l); continue; }
    else if (k === 'cbase') v = money(base);
    else if (k === 'ctot') v = money(T.totA);
    else if (k === 'cvar') { v = smoney(base - T.totA); c = vcls(base, T.totA); }
    else if (k === 'cpct') v = pct(base ? T.totA / base : 0);
    if (v != null && el.textContent !== v) el.textContent = v;
    if (c != null) { el.classList.toggle('over', c === 'over'); el.classList.toggle('ok', c === 'ok'); }
  }
}
function onEdit(e) {
  const el = e.target, row = el.closest('[data-l]'), p = P();
  if (row && el.dataset.k) {
    const [l] = findLine(p, row.dataset.l), k = el.dataset.k; if (!l) return;
    snap();
    if (k === 'desc' || k === 'unit' || k === 'pay') l[k] = el.value;
    else if (k === 'act') l.act = el.value === '' ? null : num(el.value);
    else l[k] = k === 'mult' ? num(el.value, el.value === '' ? 1 : 0) : num(el.value);
    if (k === 'act') { delete l.ar; delete l.rs; } // speso scritto a mano: né Production Report né le ricevute lo riscrivono più
    if (k === 'otr' && l.ar && l.rd != null && num(l.rate)) { l.act = repAct(l, p); const a = row.querySelector('[data-k="act"]'); if (a) a.value = l.act; } // speso arrivato dal rapporto: si aggiorna con gli straordinari
    if (['qty', 'unit', 'desc'].includes(k)) l.ed = true; // il Breakdown non riscrive più quantità e nome di questa riga
    save(); paint(); return;
  }
  const det = el.closest('details[data-c]');
  if (det && el.dataset.ck) {
    const c = p.cats.find(x => x.id === det.dataset.c); snap();
    if (el.dataset.ck === 'name') { c.name = el.value; det.querySelector('summary .nm').textContent = el.value; }
    else c.code = num(el.value);
    save();
  }
}
$('main').addEventListener('input', onEdit);
// rata del cliente incassata sì/no, dal consuntivo
$('main').addEventListener('change', e => { const i = e.target.dataset?.rata; if (i == null) return; mut(p => { p.paid = Array.isArray(p.paid) ? p.paid : []; p.paid[+i] = e.target.checked; }); });
$('main').addEventListener('change', e => { if (e.target.dataset.ck === 'code') { sortCats(P()); save(); render(); } });
document.addEventListener('toggle', e => { const d = e.target; if (d.matches?.('details[data-c]') && d.open !== isOpen(d.dataset.c)) opened[opened.has(d.dataset.c) ? 'delete' : 'add'](d.dataset.c); }, true);
// in stampa il dettaglio esce tutto aperto
let printOpen = [];
addEventListener('beforeprint', () => { printOpen = $$('main details:not([open])'); printOpen.forEach(d => { d.open = true; }); });
addEventListener('afterprint', () => { printOpen.forEach(d => { d.open = false; }); printOpen = []; });

// ---------- dal Breakdown: giornate di ripresa e cast; aggiunge righe, non riscrive quelle toccate a mano ----------
function spProjects() { try { return Object.values(JSON.parse(localStorage.getItem(SP_KEY))?.projects || {}).filter(x => Array.isArray(x.scenes) && Array.isArray(x.days)); } catch (e) { return []; } }
function fillFrom(p, sp) {
  const days = sp.days.filter(d => d.ids?.length), nDays = days.length || sp.days.length, sc = {};
  sp.scenes.forEach(s => { sc[s.id] = s; });
  const work = {}; // personaggio → giornate in cui compare (come il day out of days del Breakdown)
  sp.scenes.forEach(s => (s.el?.cast || []).forEach(n => { work[n] ||= new Set(); }));
  days.forEach((d, i) => d.ids.forEach(id => (sc[id]?.el?.cast || []).forEach(n => work[n].add(i))));
  let cast = p.cats.find(c => c.k === 'cast');
  if (!cast) { cast = {id:uid(), code:1300, g:'atl', name:tr('Cast'), k:'cast', lines:[]}; p.cats.push(cast); sortCats(p); }
  const r = {add:0, upd:0, crew:0}, cid = n => sp.cast?.[n]?.id ?? 999;
  Object.keys(work).sort((a, b) => cid(a) - cid(b) || natCmp(a, b)).forEach(n => {
    const src = 'cast:' + n, actor = sp.cast?.[n]?.actor, desc = actor ? `${n} · ${actor}` : n, qty = work[n].size;
    const l = cast.lines.find(x => x.src === src);
    if (!l) { cast.lines.push(line(desc, 'gg', 1, true, {qty, src})); r.add++; }
    else if (!l.ed && (l.qty !== qty || l.desc !== desc)) { l.qty = qty; l.desc = desc; r.upd++; }
  });
  p.cats.filter(c => c.g === 'btl').forEach(c => c.lines.forEach(l => { if (l.unit === 'gg' && !l.ed && !l.src && l.qty !== nDays) { l.qty = nDays; r.crew++; } }));
  p.from = {id:sp.id, title:sp.title, days:nDays};
  return r;
}

// ---------- da Production Report: giornate reali e straordinari → speso delle righe a giorni (cast e sotto la linea) ----------
// Lo speso è giornate reali × tariffa × persone, con la tariffa già scritta nella riga; gli straordinari si contano in ore
// e si mostrano accanto alla riga, ma non si pagano qui: la loro tariffa non è nel budget.
function repProjects() { try { return Object.values(JSON.parse(localStorage.getItem(REP_KEY))?.projects || {}).filter(x => Array.isArray(x.days) && x.days.length); } catch (e) { return []; } }
const hmin = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim()); return m ? +m[1] * 60 + +m[2] : null; };
const spanM = (a, b) => { a = hmin(a); b = hmin(b); return a == null || b == null ? null : (b - a + 1440) % 1440; };
const hrs = h => (Math.round(h * 10) / 10).toLocaleString(LOCALE[LANG]);
// ore oltre la giornata standard tra convocazione e fine, tolto il pranzo; null se il rapporto non ha gli orari
const otH = (a, b, d, std) => { const w = spanM(a, b); return w == null ? null : Math.max(0, w - (spanM(d.lunchIn, d.lunchOut) || 0) - std * 60) / 60; };
function repData(rp, std) {
  const cast = {}, crew = {}, perDay = rp.days.map(d => {
    (d.cast || []).forEach(c => { const k = String(c.role || '').trim().toUpperCase(); if (!k) return; const x = cast[k] ||= {days:0, ot:0}; x.days++; x.ot += otH(c.call, c.wrap, d, std) || 0; });
    // troupe persona per persona: orari vuoti = quelli della giornata, il pranzo suo o quello della giornata (come in Production Report)
    (d.crew || []).forEach(c => { const k = c.pid || c.name; if (!k) return; const x = crew[k] ||= {key:k, pid:c.pid || '', name:c.name || '', role:c.role || '', days:0, ot:0};
      const w = spanM(c.call || d.call, c.wrap || d.wrap), meal = c.meal === '' || c.meal == null ? spanM(d.lunchIn, d.lunchOut) || 0 : num(c.meal);
      x.days++; x.ot += w == null ? 0 : Math.max(0, w - meal - std * 60) / 60; });
    return {date:d.date, ot:otH(d.call, d.wrap, d, std)};
  });
  // nome, ruolo e tariffe dalla rubrica della troupe (../assets/troupe.js), se la persona c'è ancora
  Object.values(crew).forEach(x => { const t = x.pid && self.Troupe?.get(x.pid); Object.assign(x, {name:t?.name || x.name, role:t?.role || x.role, rate:t?.rate ?? null, otr:t?.otr ?? null}); });
  return {days:rp.days.length, perDay, crewOt:perDay.reduce((a, x) => a + (x.ot || 0), 0), cast, crew};
}
// righe che una persona della troupe può pagare: a giorni, non del cast del Breakdown
const crewLines = p => p.cats.flatMap(c => c.lines.filter(l => l.unit === 'gg' && !l.src?.startsWith('cast:')).map(l => [l, c]));
// confronto senza accenti né maiuscole, a parole intere; l'ultima lettera non conta («Elettricista» = «Elettricisti»)
const stem = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2).map(w => w.length > 4 ? w.slice(0, -1) : w).join(' ');
const hasW = (a, b) => !!b && (' ' + a + ' ').includes(' ' + b + ' ');
// persona → id della riga ('' = nessuna): prima la scelta già fatta, poi il nome nella descrizione, poi il ruolo (uguale, contenuto, o che la contiene)
function repMatch(p, R, saved = {}) {
  const ls = crewLines(p).map(([l]) => [l.id, stem(l.desc)]), m = {};
  for (const [k, x] of Object.entries(R.crew)) {
    if (k in saved && (saved[k] === '' || ls.some(([id]) => id === saved[k]))) { m[k] = saved[k]; continue; }
    const n = stem(x.name), r = stem(x.role);
    const hit = ls.find(([, d]) => hasW(d, n)) || ls.find(([, d]) => r && d === r) || ls.find(([, d]) => hasW(d, r)) || ls.find(([, d]) => d.length > 3 && hasW(r, d));
    m[k] = hit ? hit[0] : '';
  }
  return m;
}
// map: persona → riga (da repMatch); useRate: persone di cui usare la tariffa della troupe nelle righe che non ne hanno
function fillRep(p, rp, std, map, useRate = {}) {
  const R = repData(rp, std), r = {act:0, kept:0, nor:0}, per = {};
  map ||= repMatch(p, R, p.rep?.id === rp.id ? p.rep.map : undefined);
  for (const [k, id] of Object.entries(map)) if (id && R.crew[k]) (per[id] ||= []).push(R.crew[k]);
  const set = (l, rd, ot) => {
    l.rd = rd; l.ot = Math.round(ot * 10) / 10;
    if (!num(l.rate)) r.nor++; // senza tariffa lo speso resta vuoto: non si inventa
    else if (l.act == null || l.ar) { l.act = repAct(l, p); l.ar = 1; r.act++; }
    else r.kept++;
  };
  p.cats.forEach(c => c.lines.forEach(l => {
    if (l.unit !== 'gg') return;
    const xs = per[l.id];
    if (xs) { // persone abbinate: le loro giornate e i loro straordinari, divisi fra le persone della riga (× persone torna il totale)
      const m = num(l.mult, 1) || 1, rt = xs.find(x => useRate[x.key] && x.rate), ot = xs.find(x => x.otr);
      if (rt && !num(l.rate)) l.rate = rt.rate;
      if (ot && !num(l.otr)) l.otr = ot.otr;
      set(l, Math.round(sum(xs.map(x => x.days)) / m * 100) / 100, sum(xs.map(x => x.ot)) / m);
    }
    else if (c.k === 'cast' && l.src?.startsWith('cast:')) { const x = R.cast[l.src.slice(5).trim().toUpperCase()]; if (x) set(l, x.days, x.ot); }
    else if (c.g === 'btl' && !l.src) set(l, R.days, R.crewOt);
  }));
  p.rep = {id:rp.id, title:rp.title, days:R.days, std, map};
  return r;
}
let repStd = 10, repPick = {id:null}; // scelte dell'anteprima: persona → riga, e di chi usare la tariffa
function repSee(id) {
  const rp = repProjects().find(x => x.id === id); if (!rp) return;
  const R = repData(rp, repStd), dd = iso => iso ? dateFmt(iso + 'T12:00', {weekday:'short', day:'numeric', month:'short'}) : '—';
  if (repPick.id !== id) repPick = {id, map:repMatch(P(), R, P().rep?.id === id ? P().rep.map : undefined), rate:{}};
  const r = fillRep(structuredClone(P()), rp, repStd, repPick.map, repPick.rate), cast = Object.entries(R.cast), crew = Object.entries(R.crew), ls = crewLines(P()), lineOf = id => ls.find(([l]) => l.id === id)?.[0];
  dialog(`<div class="dh"><h2>Da Production Report</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p>${parts(`<span class="notr">${esc(rp.title)}</span>`, realDays(R.days))}</p>
    <label>Giornata standard, ore<input id="rp_std" type="number" min="1" max="24" step="0.5" inputmode="decimal" value="${repStd}" data-id="${esc(rp.id)}"></label>
    <p class="hint">Straordinario = ore tra convocazione e fine troupe, pranzo escluso, oltre la giornata standard. La giornata standard dipende dal contratto: controllala.</p>
    <div class="mvl">${R.perDay.map((x, i) => `<div class="pv"><span>Giorno ${i + 1}</span> <small class="notr">${esc(dd(x.date))}</small> <small>${x.ot == null ? 'senza orari' : `<span class="notr">${hrs(x.ot)}</span> h di straordinario`}</small></div>`).join('')}</div>
    ${cast.length ? `<p class="lbl">Cast</p><div class="mvl">${cast.map(([k, x]) => `<div class="pv"><span class="notr">${esc(k)}</span> <small>${parts(realDays(x.days), x.ot ? `<span class="notr">${hrs(x.ot)}</span> h di straordinario` : '')}</small></div>`).join('')}</div>` : ''}
    ${crew.length ? `<p class="lbl">Troupe</p><div class="mvl">${crew.map(([k, x]) => { const l = lineOf(repPick.map[k]);
      return `<div class="pv"><span class="notr">${esc(x.name)}</span> <small>${parts(x.role ? `<span class="notr">${esc(x.role)}</span>` : '', realDays(x.days), x.ot ? `<span class="notr">${hrs(x.ot)}</span> h di straordinario` : '')}</small>
        <label>Riga del budget<select data-rpk="${esc(k)}"><option value="">Nessuna riga</option>${ls.map(([y, c]) => `<option class="notr" value="${y.id}"${y === l ? ' selected' : ''}>${esc(`${c.code} · ${y.desc || '—'}`)}</option>`).join('')}</select></label>
        ${l && !num(l.rate) && x.rate ? `<label class="rpr"><input type="checkbox" data-rpr="${esc(k)}"${repPick.rate[k] ? ' checked' : ''}> <span>Usa la tariffa della troupe:</span> <b class="notr">${money(x.rate)}</b> <span>al giorno</span></label>` : ''}</div>`; }).join('')}</div>
      <p class="hint">Le righe abbinate prendono giornate e straordinari di quella persona e, se non l'hanno, la sua tariffa oraria di straordinario dalla troupe. Le altre righe a giorni sotto la linea restano con quelli di tutta la troupe.</p>` : ''}
    <p class="hint">${parts(`${r.act} righe ricevono lo speso: giornate reali × tariffa × persone`, r.kept ? `${r.kept} con lo speso scritto a mano restano come sono` : '', r.nor ? `${r.nor} senza tariffa restano vuote` : '')}</p>
    <p class="hint">Gli straordinari si pagano con la tariffa oraria scritta in ogni riga del Consuntivo («€/h straordinario»): ore × tariffa × persone. Senza tariffa restano in ore.</p>
    <div class="dbtns"><button data-a="rep">Indietro</button><span class="sp"></span><button data-a="close">Annulla</button><button class="pri" data-a="repdo" data-id="${esc(rp.id)}">Applica</button></div>`);
}

// ---------- esporta: le tabelle per ../assets/export.js (numeri come numeri, il formato lo fa il modulo) ----------
const cents = v => Math.round(v * 100) / 100;
function lineRows(p) {
  const T = totals(p), rows = [['Gruppo', 'Conto', 'Categoria', 'Descrizione', 'Quantità', 'Unità', 'Tariffa', 'Persone', 'Pagamento', 'Netto a pagare', 'Lordo', 'Contributi', 'Preventivo', 'Speso', 'Scostamento', 'Ricevute', 'Somma ricevute'].map(tr)];
  p.cats.forEach(c => c.lines.forEach(l => rows.push([tr(grpName(c.g)), c.code, c.name, l.desc, l.qty, tr(UNITS.find(u => u[0] === l.unit)[1]), l.rate, l.mult, tr(PAYS.find(x => x[0] === l.pay)[1]), lnet(l, p) == null ? '' : cents(lnet(l, p)), cents(est(l, p)), cents(est(l, p) * frRate(l, p)), cents(cost(l, p)), l.act != null ? cents(acost(l, p)) : '', l.act != null ? cents(cost(l, p) - acost(l, p)) : '', (l.rc || []).length || '', rcAmt(l) ? rcSum(l) : ''])));
  const L = (lbl, v, a = '') => ['', '', '', lbl, '', '', '', '', '', '', '', '', v, a];
  rows.push([], ['', '', '', tr('Subtotale'), '', '', '', '', '', cents(T.netPay), cents(T.gross), cents(T.fr), cents(T.sub), cents(T.subA)],
    L(tr(`Imprevisti ${p.cont}%`), cents(T.cont)), L(tr('Totale generale'), cents(T.tot), cents(T.totA)), ...extraRows(p, T, r => L(r[0], r[1])), ['', '', '', tr('Valuta'), p.cur]);
  return rows;
}
// ricevute: una riga per ricevuta, solo quando ci sono
function rcRows(p) {
  const rows = []; p.cats.forEach(c => c.lines.forEach(l => (l.rc || []).forEach(r => rows.push([c.code, c.name, l.desc, r.date, r.amt ?? '', r.note, r.f ? (r.pdf ? 'PDF' : tr('Foto')) : '']))));
  return rows.length ? {name:tr('Ricevute'), rows:[['Conto', 'Categoria', 'Descrizione', 'Data', 'Importo', 'Fornitore o nota', 'File'].map(tr), ...rows]} : null;
}
// markup, netto e ritenute, solo quando ci sono
const extraRows = (p, T, f) => [p.mk && [tr(`Markup agenzia ${p.mk}%`), cents(T.mk)], p.mk && [tr('Totale al cliente'), cents(T.price)],
  ...(T.split ? T.split.r.map((v, i) => [`${tr(`Rata ${i + 1} · ${T.split.pc[i]}%`)} · ${tr(T.split.paid[i] ? 'incassata' : 'da incassare')}`, cents(v)]) : []), T.split && [tr('Incassato'), cents(T.split.inc)], T.split && [tr('Da incassare'), cents(T.split.due)], T.net != null && [tr('Budget del cliente'), cents(p.client)], T.net != null && [tr('Netto per la produzione'), cents(T.net)],
  T.rit && [tr(`Ritenute d'acconto ${p.ra}%`), cents(T.rit)]].filter(Boolean).map(f);
// rate del cliente: una tabella a parte, con lo stato di ogni rata e il confronto con lo speso
function splitRows(p) {
  const T = totals(p), x = T.split; if (!x) return null;
  return {name:tr('Rate del cliente'), rows:[['Rata', '%', 'Importo', 'Stato'].map(tr), ...x.r.map((v, i) => [i + 1, x.pc[i], cents(v), tr(x.paid[i] ? 'incassata' : 'da incassare')]),
    [], [tr('Totale al cliente'), sum(x.pc), cents(T.price), x.ok ? '' : tr(`Le rate fanno ${sum(x.pc)}%, non 100%`)], [tr('Incassato'), '', cents(x.inc), ''], [tr('Da incassare'), '', cents(x.due), ''], [tr('Incassato − speso'), '', cents(x.inc - T.totA), '']]};
}
// top sheet: una riga per categoria, preventivo, % sul totale e consuntivo
function topRows(p) {
  const T = totals(p), share = v => T.tot ? Math.round(v / T.tot * 1000) / 10 : '', rows = [['Gruppo', 'Conto', 'Categoria', 'Preventivo', '%', 'Speso', 'Scostamento'].map(tr)];
  p.cats.forEach(c => { const t = T.cat[c.id]; rows.push([tr(grpName(c.g)), c.code, c.name, cents(t.e), share(t.e), t.spent ? cents(t.a) : '', t.spent ? cents(t.e - t.a) : '']); });
  GROUPS.forEach(([g, gn]) => { if (p.cats.some(c => c.g === g)) rows.push([tr(grpName(g)), '', tr(`Totale ${gn}`), cents(T.grp[g].e), share(T.grp[g].e), T.spent ? cents(T.grp[g].a) : '', '']); });
  rows.push(['', '', tr('Subtotale (costo)'), cents(T.sub), share(T.sub), T.spent ? cents(T.subA) : '', ''], ['', '', tr(`di cui ${frLbl(p).toLowerCase()}`), cents(T.fr), share(T.fr), T.spent ? cents(T.frA) : '', ''],
    ['', '', tr(`Imprevisti ${p.cont}%`), cents(T.cont), share(T.cont), '', ''], ['', '', tr('Totale generale'), cents(T.tot), 100, T.spent ? cents(T.totA) : '', ''], ...extraRows(p, T, r => ['', '', r[0], r[1]]));
  return rows;
}
function exportP() {
  const p = P();
  CinemaExport.open({name:`Budget_${p.title}`, title:`Budget · ${p.title}`, pdf:A.print,
    tables:() => [{name:tr('Dettaglio'), rows:lineRows(p)}, {name:tr('Top sheet'), rows:topRows(p)}, splitRows(p), rcRows(p)].filter(Boolean),
    extra:[{label:'JSON', note:tr('Backup del progetto, da riaprire su un altro telefono'), run:() => A.pjson()}]});
}

// ---------- esempio: dati inventati ----------
function example(id = uid()) {
  const p = fixP({id, title:tr('Esempio · I pomodori della nonna'), upd:Date.now(), cur:'EUR', fringe:28, cont:10, cats:template()});
  // per conto: [quantità, tariffa, persone, speso] nell'ordine delle righe del modello
  const V = {1100:[[1, 6000, 1, 6000], [1, 1500, 1, 1500]], 1200:[[1, 9000, 1, 4500], [6, 220, 1, 1320]],
    2100:[[6, 300, 1, 1800], [6, 200, 1, 1200], [6, 180, 1, 1080], [6, 120, 1, 840]], 2200:[[6, 650, 1, 3900], [6, 350, 1, 2100], [6, 250, 1, 1500], [6, 900, 1, 6100]],
    2300:[[6, 300, 1, 1800], [6, 220, 2, 2640], [6, 280, 1, 1680], [6, 700, 1, 4400]], 2400:[[6, 350, 1, 2100], [6, 220, 1, 1320], [6, 150, 1, 900]],
    2500:[[3, 1800, 1, 5400], [3, 1200, 1, 3600], [1, 4000, 1, 4850]], 2600:[[3, 1500, 1, 4500], [6, 180, 1, 1080], [1, 2500, 1, 2200]],
    2700:[[6, 280, 1, 1680], [6, 260, 1, 1560], [1, 600, 1, 540]], 2800:[[2, 1200, 1, 2400], [6, 500, 1, 3500], [1, 800, 1, 950]],
    2900:[[6, 140, 1, 840], [6, 160, 1, 960], [900, 0.25, 1, 260]], 3000:[[6, 18, 25, 2900], [6, 40, 1, 210]], 3100:[[1, 2400, 1, 2400]],
    4100:[[5, 1600, 1, null], [5, 500, 1, null]], 4200:[[3, 600, 1, null], [3, 400, 1, null]], 4300:[[2, 1400, 1, null], [2, 600, 1, null]],
    4400:[[1, 3500, 1, null], [1, 1200, 1, null]], 5100:[[1, 300, 1, 120], [1, 400, 1, 260]]};
  p.cats.forEach(c => (V[c.code] || []).forEach(([qty, rate, mult, act], i) => Object.assign(c.lines[i], {qty, rate, mult, act})));
  // cast come lo darebbe «Da Breakdown» sull'esempio del Breakdown
  p.cats.find(c => c.k === 'cast').lines = [['NONNA ROSA · Ada Esempio', 2, 900, 1800], ['LUCA · Bruno Finto', 2, 600, 1200], ['PAPÀ · Carlo Prova', 1, 600, 600]]
    .map(([d, qty, rate, act]) => line(d, 'gg', 1, true, {qty, rate, act, src:'cast:' + d.split(' · ')[0]}));
  p.from = {id:null, title:tr('Esempio · I pomodori della nonna'), days:6};
  return p;
}
// cambio di mercato: le righe con l'equivalente dell'altro mercato passano a quello (assunzione ↔ payroll, ritenuta ↔ loan-out)
const SWAP = {it:{pay:'dip', uni:'dip', lo:'ra'}, us:{dip:'pay', ra:'lo', ran:'lo', fen:'fat'}};
function swapMkt(p) { p.cats.forEach(c => c.lines.forEach(l => { l.pay = SWAP[p.mkt][l.pay] || l.pay; })); }
function newProject(title, cur) {
  const p = fixP({id:uid(), title:title.trim() || tr('Senza titolo'), upd:Date.now(), cur, fringe:0, cont:10, mkt:LANG === 'it' ? 'it' : 'us', cats:template()});
  if (p.mkt === 'us') swapMkt(p);
  S.projects[p.id] = p; open(p.id);
}
function open(id) { S.cur = id; hist.length = 0; $('#undo').disabled = true; save(); go('proj', 'top'); }

// ---------- dialoghi ----------
function dialog(html, cls = '') { const g = $('#dlg'); g.className = cls; g.innerHTML = `<div class="db">${html}</div>`; if (!g.open) { g.showModal(); (g.querySelector('[autofocus]') || g).focus(); } }
const curSel = c => CURS.map(k => `<option${k === c ? ' selected' : ''}>${k}</option>`).join('');
$('#dlg').addEventListener('input', e => {
  const el = e.target; if (!el.dataset.pf) return;
  snap(); const p = P(), f = el.dataset.pf;
  p[f] = ['title', 'cur', 'mkt', 'split'].includes(f) ? el.value : Math.max(0, num(el.value));
  if (f === 'mkt') { swapMkt(p); save(); render(); A.settings(); return; }
  save(); $('#ttl').textContent = p.title;
});
$('#dlg').addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'rp_std') { repStd = Math.min(24, Math.max(1, num(el.value, 10))); repSee(el.dataset.id); }
  if (el.dataset.rpk != null) { repPick.map[el.dataset.rpk] = el.value; repSee(repPick.id); }
  if (el.dataset.rpr != null) { repPick.rate[el.dataset.rpr] = el.checked; repSee(repPick.id); }
});
$('#dlg').addEventListener('close', () => { if (document.body.dataset.screen === 'proj') render(); });
$('#dlg').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.id === 'np_t') { e.preventDefault(); A.create(); } });

// ---------- azioni ----------
const A = {
  back: () => document.body.dataset.screen === 'home' ? location.href = '../app/' : go('home'),
  tab: b => go('proj', b.dataset.v),
  open: b => open(b.dataset.id),
  example: () => { location.href = '../app/?esempio=budget'; }, // il demo completo, uguale in tutte le app
  newp: () => dialog(`<div class="dh"><h2>Nuovo progetto</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input id="np_t" class="notr" autofocus placeholder="Titolo del film, dello spot o della serie"></label>
    <label>Valuta<select id="np_c" class="notr">${curSel('EUR')}</select></label>
    <p class="hint">Il progetto parte con i conti standard di un film. Le giornate di ripresa e il cast si prendono poi da Breakdown.</p>
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="create">Crea</button></div>`),
  create: () => { const t = $('#np_t').value, c = $('#np_c').value; $('#dlg').close(); newProject(t, c); },
  pdup: async b => { const c = structuredClone(S.projects[b.dataset.id]); c.id = uid();
    for (const r of c.cats.flatMap(x => x.lines).flatMap(l => l.rc || [])) if (r.f) { const old = r.f; r.f = uid(); await fGet(old).then(x => x && fPut(r.f, x)).catch(() => {}); } // la copia ha i suoi file
    c.title += ' ' + tr('(copia)'); c.upd = Date.now(); S.projects[c.id] = c; save(); renderHome(); },
  pdel: b => { const p = S.projects[b.dataset.id]; if (!confirm(tr(`Eliminare «${p.title}»? Non si può annullare.`))) return; rcFiles(p.cats.flatMap(c => c.lines)).forEach(fDel); delete S.projects[p.id]; if (S.cur === p.id) S.cur = null; save(); renderHome(); },
  pjson: async b => { const p = b?.dataset.id ? S.projects[b.dataset.id] : P(); download(`Budget_${p.title.replace(/[^\w]+/g, '_')}.json`, {app:'budget', project:await withFiles(p)}); },
  backup: async () => download(`Budget_backup_${new Date().toLocaleDateString('sv')}.json`, {app:'budget', projects:Object.fromEntries(await Promise.all(Object.entries(S.projects).map(async ([k, p]) => [k, await withFiles(p)])))}),
  imp: () => $('#impf').click(),
  settings: () => { const p = P(); dialog(`<div class="dh"><h2>Impostazioni</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Titolo<input data-pf="title" class="notr" value="${esc(p.title)}"></label>
    <div class="g3"><label>Valuta<select data-pf="cur" class="notr">${curSel(p.cur)}</select></label>
      <label>Imprevisti %<input type="number" min="0" step="any" inputmode="decimal" data-pf="cont" value="${p.cont}"></label></div>
    <label>Mercato<select data-pf="mkt">${MKTS.map(([k, n]) => `<option value="${k}"${k === p.mkt ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    ${p.mkt === 'us' ? `<div class="g3"><label>Fringes payroll %<input type="number" min="0" step="any" inputmode="decimal" data-pf="uf" value="${p.uf}"></label>
      <label>Fringes sindacali %<input type="number" min="0" step="any" inputmode="decimal" data-pf="un" value="${p.un}"></label></div>
    <p class="hint">Fringes payroll: tasse e contributi del datore sul lordo (negli USA FICA, disoccupazione federale e statale, workers' comp; nel Regno Unito National Insurance e ferie). Fringes sindacali: in più pension &amp; health dei sindacati (SAG-AFTRA, DGA, IATSE…). Loan-out e fatture: niente fringes. 20% e 35% sono valori indicativi: le percentuali cambiano per stato, sindacato e anno, chiedile al payroll service. Imprevisti: una riserva sul subtotale più i fringes, di solito il 10%.</p>`
    : `<div class="g3"><label>Contributi datore %<input type="number" min="0" step="any" inputmode="decimal" data-pf="fringe" value="${p.fringe}"></label>
      <label>Ritenuta d'acconto %<input type="number" min="0" step="any" inputmode="decimal" data-pf="ra" value="${p.ra}"></label>
      <label>Ex ENPALS su fattura %<input type="number" min="0" step="any" inputmode="decimal" data-pf="enp" value="${p.enp}"></label></div>
    <p class="hint">Contributi: quanto costa al datore un lavoratore assunto oltre al lordo (INPS ex ENPALS per i lavoratori dello spettacolo, INAIL, TFR); 33% è un valore indicativo, la percentuale giusta la dà il consulente del lavoro. Ritenuta d'acconto: di solito il 20% per prestazioni occasionali e professionisti; con «netto concordato» scrivi nella tariffa quanto riceve il collaboratore e l'app ricava il lordo. Ex ENPALS su fattura: la quota dei contributi dei lavoratori autonomi dello spettacolo a carico della produzione (indicativo 23,81%). Imprevisti: una riserva sul subtotale più i contributi, di solito il 10%.</p>`}
    <div class="g3"><label>Markup agenzia %<input type="number" min="0" step="any" inputmode="decimal" data-pf="mk" value="${p.mk}"></label>
      <label>Budget del cliente<input type="number" min="0" step="any" inputmode="decimal" data-pf="client" value="${p.client ?? ''}" placeholder="—"></label></div>
    <label>Pagamento del cliente, in rate %<input data-pf="split" class="notr" value="${esc(p.split)}" placeholder="50+30+20" inputmode="text"></label>
    <p class="hint">Il markup dell'agenzia si aggiunge al totale generale. Se scrivi il budget del cliente, il top sheet mostra il netto per la produzione: il budget tolto il markup.</p>
    <p class="hint">Rate del cliente: scrivi le percentuali separate da +, per esempio 50+30+20. Si calcolano sul totale al cliente.</p>
    <div class="dbtns"><button data-a="pjson">Scarica JSON del progetto</button><span class="sp"></span><button class="pri" data-a="close">Fatto</button></div>`); },
  fill: () => {
    const list = spProjects();
    if (!list.length) return dialog(`<div class="dh"><h2>Da Breakdown</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
      <p>In questo browser non c'è ancora nessun progetto di Breakdown. Crea lo spoglio e il piano lì, poi torna qui.</p><div class="dbtns"><a class="btn" href="../spoglio/">Apri Breakdown</a><button class="pri" data-a="close">Chiudi</button></div>`);
    const cur = P().from?.id;
    dialog(`<div class="dh"><h2>Da Breakdown</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
      <p class="hint">Scegli il piano di lavorazione. Il Cast riceve una riga per attore con le giornate in cui compare; le righe a giorni sotto la linea prendono il numero di giornate di ripresa. Le righe che hai cambiato a mano restano come sono.</p>
      <div class="mvl">${list.sort((a, b) => (b.upd || 0) - (a.upd || 0)).map(sp => { const d = sp.days.filter(x => x.ids?.length).length || sp.days.length;
        return `<button data-a="filldo" data-id="${esc(sp.id)}"${sp.id === cur ? ' aria-current="true"' : ''}><span class="notr">${esc(sp.title)}</span> <small>${parts(`${d} giornate`, `${sp.scenes.length} scene`)}</small></button>`; }).join('')}</div>`);
  },
  filldo: b => {
    const sp = spProjects().find(x => x.id === b.dataset.id); if (!sp) return;
    $('#dlg').close(); let r; mut(p => { r = fillFrom(p, sp); });
    toast(tr(`Cast: ${r.add} righe nuove, ${r.upd} aggiornate`) + ' · ' + tr(`${r.crew} righe a ${P().from.days} giornate`));
  },
  rep: () => {
    const n = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(), list = repProjects(), t = n(P().title); // stesso titolo = stesso progetto, come assets/progetti.js
    if (!list.length) return dialog(`<div class="dh"><h2>Da Production Report</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
      <p>In questo browser non c'è ancora nessun progetto di Production Report. Scrivi lì i rapporti delle giornate, poi torna qui.</p><div class="dbtns"><a class="btn" href="../report/">Apri Production Report</a><button class="pri" data-a="close">Chiudi</button></div>`);
    repStd = P().rep?.std || repStd; repPick = {id:null};
    dialog(`<div class="dh"><h2>Da Production Report</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
      <p class="hint">Scegli il progetto. Le righe a giorni del Cast e sotto la linea ricevono lo speso: giornate reali × tariffa. Prima di applicare vedi cosa cambia.</p>
      <div class="mvl">${list.sort((a, b) => (b.upd || 0) - (a.upd || 0)).map(rp => `<button data-a="repsee" data-id="${esc(rp.id)}"${rp.id === P().rep?.id || (!P().rep && n(rp.title) === t) ? ' aria-current="true"' : ''}><span class="notr">${esc(rp.title)}</span> <small>${rp.days.length} giornate reali</small></button>`).join('')}</div>`);
  },
  repsee: b => { if (P().rep?.id !== b.dataset.id) repStd = repProjects().find(x => x.id === b.dataset.id)?.std || repStd; repSee(b.dataset.id); }, // la giornata standard scritta nel rapporto
  repdo: b => {
    const rp = repProjects().find(x => x.id === b.dataset.id); if (!rp) return;
    $('#dlg').close(); let r; mut(p => { r = fillRep(p, rp, repStd, repPick.id === rp.id ? repPick.map : undefined, repPick.rate); });
    toast(tr(`Speso da Production Report: ${r.act} righe`));
  },
  ladd: b => { mut(p => p.cats.find(c => c.id === b.dataset.c).lines.push(line('', 'gg', 1, false, {ed:true}))); $$(`details[data-c="${b.dataset.c}"] .ln .d`).at(-1)?.focus(); },
  ldel: b => { const [l] = findLine(P(), b.dataset.l), n = (l.rc || []).length, fl = rcFiles([l]); if (n && !confirm(tr(`Eliminare la riga? Si eliminano anche le ricevute: ${n}.`))) return;
    mut(p => { const [x, c] = findLine(p, l.id); c.lines.splice(c.lines.indexOf(x), 1); }); if (fl.length) { noUndo(); fl.forEach(fDel); } },
  catdel: b => { const c = P().cats.find(x => x.id === b.dataset.c), fl = rcFiles(c.lines); if (c.lines.length && !confirm(tr(`Eliminare la categoria «${c.name}» e le sue ${c.lines.length} righe?`))) return; mut(p => { p.cats = p.cats.filter(x => x !== c); }); if (fl.length) { noUndo(); fl.forEach(fDel); } },
  rc: b => rcDlg(b.dataset.l),
  rcview: b => { const id = b.closest('[data-l]').dataset.l; dialog(`<div class="dh"><h2>Ricevuta</h2><button class="x" data-a="rc" data-l="${id}" aria-label="Indietro">✕</button></div><img class="rcbig" data-rf="${esc(b.dataset.f)}" alt="">`, 'rcd'); fillRc($('#dlg')); },
  rcnew: b => { const [l] = findLine(P(), b.dataset.l); snap(); (l.rc ||= []).push({id:uid(), f:null, pdf:false, amt:null, date:today(), note:''}); save(); rcDlg(l.id); $$('#dlg .rc [data-rk="amt"]').at(-1)?.focus(); },
  rcdel: b => {
    const [l, r] = rcOf(b); if (!r || !confirm(tr('Eliminare la ricevuta?'))) return;
    if (!r.f) snap(); l.rc.splice(l.rc.indexOf(r), 1); if (!l.rc.length) delete l.rc; rcSync(l); save(); if (r.f) { noUndo(); fDel(r.f); } rcDlg(l.id);
  },
  rcuse: b => { const [l] = findLine(P(), b.dataset.l); snap(); l.act = rcSum(l); l.rs = 1; delete l.ar; save(); rcDlg(l.id); },
  addcat: () => dialog(`<div class="dh"><h2>Nuova categoria</h2><button class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <label>Nome<input id="nc_n" class="notr" autofocus placeholder="Per esempio: Effetti visivi"></label>
    <label>Gruppo<select id="nc_g">${GROUPS.map(([g, n]) => `<option value="${g}">${n}</option>`).join('')}</select></label>
    <div class="dbtns"><button data-a="close">Annulla</button><button class="pri" data-a="catmk">Aggiungi</button></div>`),
  catmk: () => {
    const name = $('#nc_n').value.trim() || tr('Nuova categoria'), g = $('#nc_g').value; $('#dlg').close();
    const id = uid(); mut(p => { const code = Math.max({atl:1000, btl:2000, post:4000, oth:5000}[g], ...p.cats.filter(c => c.g === g).map(c => c.code)) + 100; p.cats.push({id, code, g, name, lines:[line('', 'gg', 1, false, {ed:true})]}); sortCats(p); });
    opened[openDefault ? 'delete' : 'add'](id); render();
  },
  openall: () => { opened.clear(); openDefault = true; render(); },
  closeall: () => { opened.clear(); openDefault = false; render(); },
  export: exportP, close: () => $('#dlg').close(),
  undo, print: () => window.print(),
  lang: () => switchLang($('#lang').value)
};
// JSON del progetto: i file delle ricevute viaggiano dentro come data URL, come le foto di Location
const withFiles = async p => { const c = structuredClone(p); for (const l of c.cats.flatMap(x => x.lines)) for (const r of l.rc || []) if (r.f) { const b = await fGet(r.f).catch(() => null); if (b) r.data = await toData(b); } return c; };
function download(name, obj) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], {type:'application/json'})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
document.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a && a.tagName !== 'SELECT' && A[a.dataset.a]) A[a.dataset.a](a, e); });
$('#lang').addEventListener('change', A.lang);
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !e.target.closest('input,textarea') && document.body.dataset.screen === 'proj') { e.preventDefault(); undo(); } });
$('#impf').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'budget' || !(d.projects || d.project)) throw 0;
    const list = d.projects ? Object.values(d.projects) : [d.project];
    list.forEach(p => { if (!p || !Array.isArray(p.cats)) throw 0; });
    for (let p of list) {
      if (d.project) p.id = uid();
      for (const r of p.cats.flatMap(c => Array.isArray(c?.lines) ? c.lines : []).flatMap(l => Array.isArray(l?.rc) ? l.rc : [])) { // id nuovi: due copie non condividono i file
        if (r && typeof r.data === 'string' && /^data:(image\/[\w.+-]+|application\/pdf);base64,/.test(r.data)) { r.f = uid(); r.pdf = r.data.startsWith('data:application/pdf'); await fPut(r.f, await (await fetch(r.data)).blob()); }
        if (r) delete r.data;
      }
      p = fixP(p); S.projects[p.id] = p;
    }
    save(); renderHome(); toast(tr(`${list.length} progetti importati`));
  } catch (err) { alert(tr('File non valido: serve un JSON scaricato da Budget.')); }
});
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }

// ?lang=xx e ?demo servono alle prove e alle anteprime: l'esempio si apre sempre con lo stesso id
const Q = new URLSearchParams(location.search);
if (LOCALE[Q.get('lang')]) localStorage.setItem('cinema-lang', Q.get('lang'));
$('#lang').innerHTML = LANGS.map(([k, l]) => `<option value="${k}" lang="${k}">${l}</option>`).join('');
setLang(localStorage.getItem('cinema-lang') || localStorage.getItem('bg.lang') || autoLang());
document.body.dataset.tab = Q.get('tab') || sessionStorage.getItem('bg.tab') || 'top';
if (Q.has('demo')) { S.projects.demo = example('demo'); S.cur = 'demo'; save(); go('proj'); } else go(sessionStorage.getItem('bg.screen') || 'home');
// progetto scelto nella home di Cinema (?progetto=Titolo): apre quello con lo stesso titolo; se manca, propone di crearlo col titolo già scritto.
// Il progetto d'esempio di Cinema invece si costruisce da solo, prendendo i dati dalle altre app come farebbe chi lo usa
function fromHub(openIt, create, demo) {
  const t = new URLSearchParams(location.search).get('progetto'), n = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t?.trim()) return; history.replaceState(history.state, '', location.pathname);
  const same = x => n(x) === n(t);
  if (!openIt(same)) (demo && same('Esempio · I pomodori della nonna') ? demo : create)(t.trim(), same);
}
fromHub(same => { const p = Object.values(S.projects).find(x => same(x.title)); if (p) open(p.id); return p; }, t => { go('home'); A.newp(); $('#np_t').value = t; }, (t, same) => { const p = example(); p.title = t; const sp = spProjects().find(x => same(x.title)); if (sp) fillFrom(p, sp); S.projects[p.id] = p; open(p.id); });
// un'altra scheda ha scritto questi progetti, o qui è cambiato il titolo: vedi ../assets/progetti.js
Progetti.sync('budget', s => { const cur = S.cur; S = s?.projects ? s : {cur:null, projects:{}}; Object.values(S.projects).forEach(fixP); S.cur = S.projects[cur] ? cur : null; hist.length = 0; $('#undo').disabled = true; if ($('#dlg').open) $('#dlg').close(); go(document.body.dataset.screen); }, () => P() && [P().id, P().title]);
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// self-check dei conti: 2×100×3 con oneri + 50 senza + 4×25 in post; oneri 20% → 120, imprevisti 10% di 870 → 87, totale 957
console.assert((() => { const near = (a, b) => Math.abs(a - b) < 1e-9;
  const T = totals({fringe:20, cont:10, cats:[{id:'a', g:'atl', lines:[{qty:2, rate:100, mult:3, pay:'dip', act:500}, {qty:1, rate:50, mult:1, pay:'ra', act:null}]}, {id:'b', g:'post', lines:[{qty:4, rate:25, mult:1, fr:false, act:120}]}]});
  return T.sub === 870 && T.gross === 750 && T.cat.a.e === 770 && T.grp.post.e === 100 && T.grp.btl.e === 0 && near(T.fr, 120) && near(T.cont, 87) && near(T.tot, 957)
    && T.subA === 720 && near(T.frA, 100) && near(T.totA, 720) && T.cat.a.spent && T.spent && T.rit === 0 && T.net === null; })(), 'budget totals self-check failed');
// ritenuta 20% su 50 = 10 (non cambia il totale); markup 10% su 957; cliente 1100 → netto 1000
console.assert((() => { const near = (a, b) => Math.abs(a - b) < 1e-9;
  const T = totals({fringe:20, cont:10, ra:20, mk:10, client:1100, cats:[{id:'a', g:'atl', lines:[{qty:2, rate:100, mult:3, pay:'dip'}, {qty:1, rate:50, mult:1, pay:'ra'}]}, {id:'b', g:'post', lines:[{qty:4, rate:25, mult:1, pay:'fat'}]}]});
  return near(T.tot, 957) && near(T.rit, 10) && near(T.mk, 95.7) && near(T.price, 1052.7) && near(T.net, 1000) && near(T.margin, 43); })(), 'budget markup self-check failed');
// netto concordato 400 con ritenuta 20% → lordo 500; fattura 1000 con ex ENPALS 10% → 100 di contributi
console.assert((() => { const T = totals({fringe:0, cont:0, ra:20, enp:10, cats:[{id:'a', g:'atl', lines:[{qty:1, rate:400, mult:1, pay:'ran'}, {qty:1, rate:1000, mult:1, pay:'fen'}]}]});
  return Math.abs(T.sub - 1600) < 1e-9 && Math.abs(T.gross - 1500) < 1e-9 && Math.abs(T.fr - 100) < 1e-9 && Math.abs(T.rit - 100) < 1e-9; })(), 'budget net/enpals self-check failed');
// assunzione 1000 al 33% → 1330, +10% imprevisti, +10% markup = 1609,30; rate 50+30+20, la prima incassata
console.assert((() => { const near = (a, b) => Math.abs(a - b) < 1e-6;
  const T = totals({fringe:33, cont:10, mk:10, split:'50+30+20', paid:[true], cats:[{id:'a', g:'atl', lines:[{qty:1, rate:1000, mult:1, pay:'dip'}]}]});
  return near(T.sub, 1330) && near(T.price, 1609.3) && near(T.split.r[0], 804.65) && near(T.split.inc, 804.65) && near(T.split.due, 804.65) && T.split.ok
    && near(sum(T.split.r), T.price) && !totals({fringe:0, cont:0, split:'50+30', cats:[]}).split.ok; })(), 'budget instalments self-check failed');
// self-check del Breakdown: cast per giornata, righe a giorni sotto la linea, e una riga toccata a mano non cambia
console.assert((() => {
  const sp = {id:'s', title:'t', cast:{A:{id:1, actor:'X'}, B:{id:2}}, scenes:[{id:'1', el:{cast:['A', 'B']}}, {id:'2', el:{cast:['A']}}, {id:'3', el:{cast:['B']}}],
    days:[{id:'d1', ids:['1']}, {id:'d2', ids:['2']}, {id:'d3', ids:[]}]};
  const p = fixP({cats:template()}), cam = p.cats.find(c => c.code === 2200), mont = p.cats.find(c => c.code === 4100);
  cam.lines[1].ed = true; cam.lines[1].qty = 9;
  const r = fillFrom(p, sp), cast = p.cats.find(c => c.k === 'cast').lines;
  const r2 = fillFrom(p, sp);
  return r.add === 2 && cast[0].desc === 'A · X' && cast[0].qty === 2 && cast[1].qty === 1 && cam.lines[0].qty === 2 && cam.lines[1].qty === 9
    && cam.lines[3].qty === 2 && mont.lines[0].qty === 0 && r2.add === 0 && r2.upd === 0 && cast.length === 2; })(), 'budget breakdown self-check failed');
// self-check di Production Report: speso = giornate reali × tariffa, straordinari in ore, speso scritto a mano e righe senza tariffa intatti, niente doppioni
console.assert((() => {
  const rp = {id:'r', title:'t', days:[{date:'2026-01-02', call:'07:00', wrap:'19:00', lunchIn:'13:00', lunchOut:'14:00', cast:[{role:'Anna', call:'08:00', wrap:'20:00'}]}, {date:'2026-01-03', call:'07:00', wrap:'17:00', cast:[]}, {date:'2026-01-04', cast:[{role:'ANNA'}]}]};
  const p = fixP({fringe:0, cats:template()}), cam = p.cats.find(c => c.code === 2200).lines, cast = p.cats.find(c => c.k === 'cast').lines;
  Object.assign(cam[0], {rate:500, mult:1}); Object.assign(cam[1], {rate:300, act:777}); cast.push(line('ANNA', 'gg', 1, true, {rate:1000, src:'cast:ANNA'}));
  const r = fillRep(p, rp, 10), act0 = cam[0].act, r2 = fillRep(p, rp, 10);
  return act0 === 1500 && cam[0].act === 1500 && cam[0].rd === 3 && cam[0].ot === 1 && cam[1].act === 777 && cam[2].act == null && cast[0].act === 2000 && cast[0].rd === 2 && cast[0].ot === 1
    && r.act === 2 && r.kept === 1 && r2.act === 2 && p.rep.days === 3
    && (cam[0].otr = 50, fillRep(p, rp, 10), cam[0].act === 1550) && otCost(cast[0], p) === 0; })(), 'budget production report self-check failed');
// self-check della troupe dal rapporto: abbinamento per nome o ruolo, giornate e straordinari della persona, €/h dalla troupe, le altre righe con tutta la troupe
console.assert((() => {
  const crew = [{pid:'x', name:'Ada Neri', role:'Direttore della fotografia', call:'', wrap:'', meal:''}, {pid:'y', name:'Bo', role:'Elettricista', call:'', wrap:'21:00', meal:''}];
  const rp = {id:'r2', title:'t', days:[{date:'2026-01-02', call:'07:00', wrap:'19:00', lunchIn:'13:00', lunchOut:'14:00', crew}, {date:'2026-01-03', call:'07:00', wrap:'17:00', crew:[{...crew[1], wrap:''}]}]};
  const p = fixP({fringe:0, cats:template()}), cam = p.cats.find(c => c.code === 2200).lines, lu = p.cats.find(c => c.code === 2300).lines;
  Object.assign(cam[0], {rate:500}); Object.assign(cam[1], {rate:300}); Object.assign(lu[1], {rate:200, mult:2}); cam[2].desc = 'Aiuto operatore · Ada Neri';
  const R = repData(rp, 10), m = repMatch(p, R), auto = m.x === cam[2].id && m.y === lu[1].id; m.x = cam[0].id;
  const kept = repMatch(p, R, {x:cam[0].id, y:''}), r = fillRep(p, rp, 10, m, {});
  return auto && kept.x === cam[0].id && kept.y === '' && R.crew.y.days === 2 && R.crew.y.ot === 3 && cam[0].rd === 1 && cam[0].ot === 1 && cam[0].act === 500
    && lu[1].rd === 1 && lu[1].ot === 1.5 && lu[1].act === 400 && cam[1].rd === 2 && cam[1].ot === 1 && p.rep.map.x === cam[0].id && r.act >= 3
    && stem('Elettricista') === stem('ELETTRICISTI') && !hasW(stem('Capo elettricista'), stem('Ada')); })(), 'budget troupe self-check failed');
// self-check delle ricevute: lo speso segue la somma finché non è scritto a mano, prende il posto di quello da Production Report, senza importi torna vuoto
console.assert((() => {
  const l = {act:null, rc:[{amt:10}, {amt:2.5}, {amt:null}]}, h = {act:99, rc:[{amt:1}]}, r = {act:50, ar:1, rc:[{amt:7}]};
  rcSync(l); const a = l.act === 12.5 && l.rs === 1; rcSync(h); rcSync(r); l.rc = [{amt:null}]; rcSync(l);
  return a && h.act === 99 && !h.rs && r.act === 7 && r.rs === 1 && !r.ar && l.act === null && !l.rs; })(), 'budget receipts self-check failed');
