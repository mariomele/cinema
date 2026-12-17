'use strict';
// Call Sheet: editor a moduli + anteprima. Dati nel localStorage, un oggetto per foglio.
const KEY = 'callsheet.v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const url = u => /^https?:\/\//i.test(u || '') ? esc(u) : '';
const col = (c, d) => /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : d;
const maps = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);

// ---------- lingue: l'interfaccia è scritta in italiano; i18n.js traduce ogni testo (o modello con {0}…) ----------
const LANGS = [['it','Italiano'],['en','English'],['es','Español'],['fr','Français'],['de','Deutsch'],['pt','Português'],['zh','中文']];
const LOCALE = {it:'it-IT', en:'en-GB', es:'es-ES', fr:'fr-FR', de:'de-DE', pt:'pt-PT', zh:'zh-CN'};
let LANG = 'it', DICT = null;
const compile = d => d && {d, pats: Object.keys(d).filter(k => /\{\d\}/.test(k)).map(k => {
  const ids = [...k.matchAll(/\{(\d)\}/g)].map(m => +m[1]);
  return [new RegExp('^' + k.split(/\{\d\}/).map(x => x.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('(.*?)') + '$'), k, ids, k.split('{')[0]]; }).sort((x, y) => y[1].replace(/\{\d\}/g, '').length - x[1].replace(/\{\d\}/g, '').length)}; // vince il modello più specifico
const trWith = (D, s) => {
  if (!D || typeof s !== 'string') return s; const core = s.trim(); if (!core) return s;
  let o = D.d[core];
  if (o == null) for (const [re, k, ids, pre] of D.pats) { if (!core.startsWith(pre)) continue; const m = re.exec(core); if (m) { o = D.d[k].replace(/\{(\d)\}/g, (_, i) => { const c = m[ids.indexOf(+i) + 1] ?? ''; return D.d[c.trim()] ?? c.split(' · ').map(x => D.d[x.trim()] ?? x).join(' · '); }); break; } }
  if (o == null && core.includes(' · ')) { const parts = core.split(' · '), t = parts.map(x => trWith(D, x)); if (t.some((x, i) => x !== parts[i])) o = t.join(' · '); } // righe fatte di pezzi
  return o == null ? s : s.replace(core, o);
};
const tr = s => trWith(DICT, s);
const SKIP_TR = 'textarea,script,style,.notr';
const trDone = new WeakMap(); // nodo di testo → valore scritto da noi, per non tradurlo due volte
const trOrig = new WeakMap(); // nodo o elemento → testo/attributi italiani, per cambiare lingua al volo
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
  document.title = tr('Call Sheet · Foglio di convocazione');
  $('#lang').value = LANG;
  $('#roles').innerHTML = ROLES.map(([n]) => `<option value="${esc(tr(n))}">`).join('');
}
function switchLang(l) {
  localStorage.setItem('cs.lang', l); localStorage.setItem('cinema-lang', l); // una lingua per la home e tutte le app
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; // torna all'italiano, poi traduce di nuovo
  while ((n = w.nextNode())) if (trOrig.has(n) && trDone.get(n) === n.nodeValue) { n.nodeValue = trOrig.get(n); trOrig.delete(n); trDone.delete(n); }
  for (const el of document.body.querySelectorAll('[placeholder],[aria-label],[title]')) { const o = trOrig.get(el); if (o) { for (const a in o) el.setAttribute(a, o[a]); trOrig.delete(el); } }
  setLang(l); go(document.body.dataset.screen);
}
const autoLang = () => (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase()).find(x => LOCALE[x]) || 'en';
// testi d'esempio nella lingua scelta (le chiavi tecniche restano come sono)
const RAW = new Set(['dept', 'kind', 'type', 'lang', 'accent', 'accent2', 'url', 'photo', 'date']);
const localize = (o, D = DICT) => typeof o === 'string' ? trWith(D, o) : Array.isArray(o) ? o.map(x => localize(x, D)) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, RAW.has(k) ? v : localize(v, D)])) : o;
const sheetDict = d => LOCALE[d.meta.lang] && d.meta.lang !== 'it' ? compile(self.L10N?.[d.meta.lang]) : null;

const DEPTS = {regia:['Regia','#e8513a'], camera:['Camera','#f4a53a'], elettricisti:['Elettricisti','#f2cc3a'], macchinisti:['Macchinisti','#7bb5a8'],
  produzione:['Produzione / AD','#e8513a'], backstage:['Backstage','#15110f'], scenografia:['Scenografia / props','#b48ee0'], trucco:['Trucco / costumi','#e48bb0'],
  suono:['Suono','#5d9be0'], cast:['Cast','#9a8f88'], agenzia:['Agenzia / cliente','#9a8f88']};
const ROLES = [['Regia','regia'],['Aiuto regia','regia'],['1st AD','produzione'],['Assistente regia (2nd AD)','produzione'],['Segretaria di edizione','regia'],
  ['Direttore della fotografia','camera'],['Operatore camera','camera'],['1° Assistente operatore (1st AC)','camera'],['2° Assistente operatore','camera'],['DIT','camera'],['Video assist','camera'],
  ['Gaffer','elettricisti'],['Elettricista','elettricisti'],['Macchinista','macchinisti'],['Aiuto macchinista','macchinisti'],['Fonico','suono'],['Microfonista','suono'],
  ['Scenografa','scenografia'],['Arredatrice','scenografia'],['Attrezzista (props)','scenografia'],['Food stylist','scenografia'],['Costumista','trucco'],['Truccatrice','trucco'],['Parrucchiera','trucco'],['HMU','trucco'],
  ['Direttore di produzione','produzione'],['Organizzatore','produzione'],['Location manager','produzione'],['Runner','produzione'],['Autista','produzione'],['Catering','produzione'],
  ['Backstage','backstage'],['Fotografo di scena','backstage'],['Cast','cast'],['Agenzia','agenzia'],['Cliente','agenzia']];
const SHOTS = {'':'—', CU:'CU · primo piano', ECU:'ECU · dettaglio', MCU:'MCU · primo piano largo', MS:'MS · piano americano', LS:'LS · campo lungo', WS:'WS · totale', OTS:'OTS · quinta', POV:'POV · soggettiva', INS:'Insert', MACRO:'Macro', PACK:'Packshot', DRONE:'Drone'};
const KINDS = {work:'Lavoro (colore 1)', work2:'Lavoro (colore 2)', brk:'Pausa', wrap:'Wrap'};
// emergenza e sicurezza, per foglio; numero di emergenza precompilato dalla lingua del foglio (112 in Europa; in Cina 120 è l'ambulanza)
const SOS = {zh:'120'};
const safe0 = lg => ({hosp:'', addr:'', tel:'', url:'', sos:SOS[lg] || '112', police:'', fire:'', who:'', role:'', phone:'', aid:''});

let SL = 'it-IT', SD = null; // lingua del foglio in costruzione: locale delle date e dizionario delle etichette
const T = s => trWith(SD, s);
const day = (iso, opt, loc = SL) => { const d = new Date((iso || '2026-01-01') + 'T12:00'); return isNaN(d) ? '' : d.toLocaleDateString(loc, opt).toUpperCase().replace(/\./g, ''); };
const mins = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };

// ---------- modello vuoto / esempio ----------
const crewRow = (dept, role, call, n = 1, who = '') => ({dept, role, who, tel:'', email:'', diet:'', call, n});
function example() {
  const crew = c => [crewRow('regia','Regia',c), crewRow('camera','Direttore della fotografia',c), crewRow('camera','Operatore camera',c), crewRow('camera','1° Assistente operatore',c),
    crewRow('elettricisti','Gaffer',c), crewRow('macchinisti','Macchinista',c), crewRow('produzione','1st AD',c), crewRow('scenografia','Scenografa',c),
    crewRow('cast','Cast',c,2,'Attore 1, Attore 2'), crewRow('agenzia','Agenzia',c,1)];
  return {
    meta:{producer:'LOGO.STUDIO', header:'Call sheet · Spot TV 30"', kicker:'Spot TV 30" · Call sheet', title:'Titolo progetto', subtitle:'Produzione … · Agenzia …', footer:'… · indirizzo · email', version:1, lang:'it', accent:'#e8513a', accent2:'#f4a53a'},
    where:{city:'Località (PR)', pins:[{letter:'A', label:'Ingresso principale', name:'Piazza … · persone e auto', url:''}, {letter:'B', label:'Ingresso mezzi pesanti', name:'Cortile …', url:''}]},
    contacts:[{role:'Produzione', name:'', tel:'', email:''}],
    brief:[{k:'Giorno 1', v:'troupe 09:00 · cast 15:00'}, {k:'Pausa', v:'13:00 – 14:00'}, {k:'Luce', v:'alba ~07:00 · tramonto ~16:35'}],
    story:{show:true, kicker:'Lo spot · 30"', title:'La scena', setting:'**Cucina, giorno.** Dove e come si gira.', beats:[{title:'Apertura.', text:'Cosa succede.'}, {title:'La chiusa.', text:'Packshot e claim.'}],
      characters:[{name:'Personaggio 1', role:'', text:'Chi è.', hl:false}], source:''},
    script:{show:true, title:'Sceneggiatura', text:'INT. CUCINA - GIORNO\n\nUn tavolo apparecchiato, il sugo fuma nel piatto.\n\nGIUSEPPE\n(assaggiando)\nQuesta pummarola è speciale.\n\nPIETRO\nGenuina. Ma non è mia.'},
    days:[
      {label:'Giorno 01', date:'2026-11-30', tag:'Setup · prove', title:'Titolo progetto', subtitle:'Setup · prove camera · test luci', start:'09:00', end:'18:30', callNote:'Call 09:00 troupe · 15:00 cast', hl:false,
        blocks:[{from:'09:00', to:'13:00', label:'Allestimento · prove', kind:'work'}, {from:'13:00', to:'14:00', label:'Pausa', kind:'brk'}, {from:'14:00', to:'18:30', label:'Test luci · look', kind:'work2'}],
        crew:crew('09:00'), shots:[], totalNote:'', notes:[{title:'Colazione', text:'Buffet al mattino.', dark:false}, {title:'Pranzo · 13:00 – 14:00', text:'**Primo, secondo e dolce**', dark:true}]},
      {label:'Giorno 02', date:'2026-12-01', tag:'Riprese', title:'Titolo progetto', subtitle:'Giornata di riprese', start:'08:00', end:'18:00', callNote:'Call generale 08:00 · inizio riprese 09:00', hl:true,
        blocks:[{from:'08:00', to:'09:00', label:'Trucco', kind:'work2'}, {from:'09:00', to:'13:00', label:'Riprese · matt.', kind:'work'}, {from:'13:00', to:'14:00', label:'Pausa', kind:'brk'}, {from:'14:00', to:'16:00', label:'Riprese · pom.', kind:'work'}, {from:'16:00', to:'18:00', label:'Wrap', kind:'wrap'}],
        crew:crew('08:00'), shots:[{time:'09:00', scene:'1', shot:'1A', type:'MACRO', desc:'Piatto di pasta fumante', cast:'', notes:''}, {time:'09:45', scene:'1', shot:'1B', type:'CU', desc:'Giuseppe assaggia', cast:'Giuseppe', notes:''}, {time:'11:00', scene:'2', shot:'2A', type:'WS', desc:'Totale del tavolo', cast:'Tutti', notes:'Whip pan'}], totalNote:'', notes:[{title:'Meteo & luce', text:'Tramonto 16:35: dopo, solo luce artificiale.', dark:false}]}],
    set:{show:true, kicker:'Set · cliente · logistica', title:'Località (PR)', photo:'', caption:'Set principale',
      cards:[{title:'Luce & sole', text:'Alba ~07:00 · tramonto ~16:35.', dark:false}, {title:'Come arrivare', text:'**Consigliata:** strada per …', dark:false}],
      clientTitle:'Cliente · …', clientText:'Chi è il cliente.', links:[{label:'Sito ufficiale', sub:'', url:''}],
      logCards:[{title:'Alloggio', text:'Hotel … · notti …', dark:false}], pins:[{letter:'H', label:'Alloggio', name:'Hotel …', url:''}]},
    safety:{...safe0('it'), hosp:'Ospedale San Fiorenzo · Pronto soccorso', addr:'Via dei Tigli 12 · Località (PR)', tel:'+39 000 000 0000', who:'Laura Neri', role:'1st AD', phone:'+39 000 000 0001', aid:'Cassetta di pronto soccorso nel furgone di produzione'}
  };
}

const nextDay = iso => { const t = new Date((iso || tomorrow()) + 'T12:00'); t.setDate(t.getDate() + 1); return t.toLocaleDateString('sv'); };
const tomorrow = () => { const t = new Date(); t.setDate(t.getDate() + 1); return t.toLocaleDateString('sv'); }; // AAAA-MM-GG, ora locale
// nuovo progetto: la struttura dell'esempio (una giornata, fasce, figure) senza i suoi testi, che restano come suggerimenti grigi nei campi
function blank() {
  const d = example(), x = d.days[1];
  Object.assign(d.meta, {title:'', kicker:'', subtitle:'', header:'', footer:'', producer:''});
  d.where = {city:'', pins:[{letter:'A', label:'', name:'', url:''}]};
  d.brief = [];
  Object.assign(d.story, {kicker:'', title:'', setting:'', beats:[], characters:[]});
  d.script.text = '';
  Object.assign(d.set, {kicker:'', title:'', caption:'', cards:[], clientTitle:'', clientText:'', links:[], logCards:[], pins:[]});
  d.safety = safe0('it');
  Object.assign(x, {label:d.days[0].label, date:tomorrow(), tag:'', title:'', subtitle:'', callNote:'', shots:[], notes:[]});
  x.crew.forEach(c => c.who = '');
  d.days = [x];
  return d;
}
// testi d'esempio rimasti in un foglio: quelli che il nuovo progetto lascia vuoti, nella lingua del foglio
const STRUCT = /^(label|kind|dept|role|call|from|to|date|start|end|letter|lang|accent2?|version|n|k|producer|header|time|scene|shot|type|url|photo|tel|email|sos|police|fire|phone)$/;
const leaves = (o, f, p = '') => { for (const [k, v] of Object.entries(o || {})) { const q = p ? p + '.' + k : k; v && typeof v === 'object' ? leaves(v, f, q) : f(q, k, v); } };
const exCache = {};
function exText(d) {
  const lg = d.meta.lang || 'it';
  if (exCache[lg]) return exCache[lg];
  const keep = new Set(), s = new Set(), dict = sheetDict(d);
  leaves(blank(), (p, k, v) => keep.add(v));
  leaves(example(), (p, k, v) => { if (typeof v === 'string' && v.length > 2 && !STRUCT.test(k) && !keep.has(v)) s.add(v).add(trWith(dict, v)); });
  return exCache[lg] = s;
}
const isEx = (d, k, v) => typeof v === 'string' && !STRUCT.test(k) && (v.includes('…') || exText(d).has(v.trim()));
const EX = example();
const hint = p => { const v = p.split('.').reduce((a, k) => Array.isArray(a) ? a[k] ?? a[0] : a?.[k], EX); return typeof v === 'string' ? v : ''; };

// nome del posto da un link lungo di Google Maps (/place/Nome/… oppure ?q= / ?query=); i link corti maps.app.goo.gl non lo contengono
function mapsName(u) {
  try {
    const x = new URL(String(u).trim()), m = x.pathname.match(/\/place\/([^/]+)/);
    const n = m ? m[1] : x.searchParams.get('q') || x.searchParams.get('query') || '';
    return /google\.|goo\.gl/.test(x.hostname) ? decodeURIComponent(n.replace(/\+/g, ' ')).trim() : '';
  } catch (e) { return ''; }
}
// ---------- schema dell'editor ----------
const tel = t => esc(String(t || '').replace(/[^\d+]/g, ''));
const contact = c => [c.tel && `<a href="tel:${tel(c.tel)}">${esc(c.tel)}</a>`, c.email && /^[^\s@<>"]+@[^\s@<>"]+$/.test(c.email) && `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`].filter(Boolean).join(' · ');
const NOTE = [['title','Titolo'], ['text','Testo (**grassetto**)','area'], ['dark','Card scura','check']];
const PIN = [['letter','Lettera'], ['label','Etichetta'], ['name','Nome / indirizzo','place'], ['url','Link Google Maps (vuoto = cerca il nome)']];
const SCHEMA = [
  ['Intestazione', [['meta.title','Titolo'], ['meta.kicker','Sopratitolo copertina'], ['meta.subtitle','Sottotitolo'], ['meta.producer','Logo produzione (il primo «.» prende il colore)'],
    ['meta.header','Testata delle pagine'], ['meta.footer','Piè di copertina'], ['meta.version','Versione','num'], ['meta.lang','Lingua del foglio','sel',Object.fromEntries(LANGS)], ['meta.accent','Colore 1','color'], ['meta.accent2','Colore 2','color']]],
  ['Dove', [['where.city','Località'], ['where.pins','Punti','list',PIN,{letter:'C',label:'',name:'',url:''},'name'],
    ['safety','Emergenza e sicurezza','sub'], ['safety.sos','Numero di emergenza','tel'], ['safety.police','Polizia (facoltativo)','tel'], ['safety.fire','Vigili del fuoco (facoltativo)','tel'],
    ['safety.hosp','Ospedale più vicino (pronto soccorso)'], ['safety.addr',"Indirizzo dell'ospedale"], ['safety.tel',"Telefono dell'ospedale",'tel'], ['safety.url','Link Google Maps (vuoto = cerca il nome)'],
    ['safety.who','Referente sicurezza sul set','person'], ['safety.role','Ruolo','role'], ['safety.phone','Telefono','tel'], ['safety.aid','Primo soccorso: addetto e cassetta (dove si trova)','area']]],
  ['Contatti', [['contacts','Contatti (in copertina)','list',[['role','Ruolo','role'],['name','Nome','person'],['tel','Telefono','tel'],['email','Email','email']],{role:'',name:'',tel:'',email:''},'name']]],
  ['In breve', [['brief','Righe','list',[['k','Chiave'],['v','Testo','area']],{k:'',v:''},'k']]],
  ['La scena', [['story.show','Mostra pagina','check'], ['story.kicker','Sopratitolo'], ['story.title','Titolo'], ['story.setting','Dove e come','area'],
    ['story.beats','Come si svolge','list',[['title','Titolo'],['text','Testo','area']],{title:'',text:''},'title'],
    ['story.characters','Personaggi','list',[['name','Nome'],['role','Ruolo'],['text','Descrizione','area'],['hl','In evidenza','check']],{name:'',role:'',text:'',hl:false},'name'],
    ['story.source','Fonte / nota','area']]],
  ['Sceneggiatura', [['script.show','Mostra pagina','check'], ['script.title','Titolo'], ['script.text','Testo: «INT./EST.» = scena, NOME IN MAIUSCOLO = personaggio, (tra parentesi) = indicazione','script']]],
  ['Giornate', [['days','Giornate','list',[
    ['label','Etichetta (es. Giorno 01)'], ['date','Data','date'], ['tag','Riassunto in copertina'], ['hl','Evidenzia in copertina','check'], ['title','Titolo pagina'], ['subtitle','Sottotitolo'],
    ['start','Inizio','time'], ['end','Fine','time'], ['callNote','Nota orari'],
    ['blocks','Fasce orarie','list',[['from','Da','time'],['to','A','time'],['label','Etichetta'],['kind','Tipo','sel',KINDS]],{from:'09:00',to:'10:00',label:'',kind:'work'},'label'],
    ['crew','Convocati','list',[['dept','Reparto','sel',Object.fromEntries(Object.entries(DEPTS).map(([k,v]) => [k,v[0]]))],['role','Figura','role'],['who','Nome e cognome','person'],['tel','Telefono','tel'],['email','Email','email'],['diet','Allergie e intolleranze (solo per il catering, non va sul foglio)'],['call','Call','time'],['n','N. persone','num']],crewRow('camera','','09:00'),'role'],
    ['shots','Shot list · orari previsti','list',[['time','Orario previsto','time'],['scene','Scena'],['shot','Inquadratura n.'],['type','Taglio','sel',SHOTS],['desc','Descrizione','area'],['cast','Chi è in scena'],['notes','Note (ottica, movimento…)']],{time:'09:00',scene:'',shot:'',type:'',desc:'',cast:'',notes:''},'desc'],
    ['totalNote','Nota sotto il totale persone'],
    ['notes','Card','list',NOTE,{title:'',text:'',dark:false},'title']],
    null,'label']]],
  ['Set e logistica', [['set.show','Mostra pagina','check'], ['set.kicker','Sopratitolo'], ['set.title','Titolo'], ['set.photo','Foto location','img'], ['set.caption','Didascalia'],
    ['set.cards','Card location','list',NOTE,{title:'',text:'',dark:false},'title'], ['set.clientTitle','Titolo cliente'], ['set.clientText','Testo cliente','area'],
    ['set.links','Link','list',[['label','Nome'],['sub','Sottotitolo'],['url','URL']],{label:'',sub:'',url:''},'label'],
    ['set.logCards','Card logistica','list',NOTE,{title:'',text:'',dark:false},'title'], ['set.pins','Punti logistica','list',PIN,{letter:'H',label:'',name:'',url:''},'name']]]
];

// ---------- stato ----------
let st;
try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!st || !st.sheets) { const id = Date.now().toString(36); st = {cur:id, sheets:{[id]:example()}}; }
// completa i campi mancanti di fogli salvati con versioni precedenti dell'app
function fix(d) {
  const ex = example();
  d.safety ||= safe0(d.meta?.lang); // fogli salvati prima del blocco sicurezza: vuoto, non l'ospedale dell'esempio
  for (const k of Object.keys(ex)) d[k] = Array.isArray(ex[k]) ? (d[k] || []) : {...ex[k], ...(d[k] || {})};
  d.days.forEach(x => { for (const k of ['blocks', 'crew', 'shots', 'notes']) x[k] ||= []; });
  return d;
}
Object.values(st.sheets).forEach(fix);
for (const [id, d] of Object.entries(st.sheets)) { d.pid ||= id; d.upd ||= Date.now(); }
if (!st.sheets[st.cur]) st.cur = Object.keys(st.sheets)[0];
st.mem ||= {people:{}, places:{}};
const D = () => st.sheets[st.cur];
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(st)); }
  catch (e) { alert(tr('Memoria del browser piena: riduci o togli la foto, oppure esporta il JSON.')); }
}
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
function set(o, p, v) { const ks = p.split('.'), last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; }

// ---------- foglio ----------
const logo = p => { const s = esc(p), i = s.indexOf('.'); return `<span class="logo">${i < 0 ? s : s.slice(0, i) + '<i>.</i>' + s.slice(i + 1)}</span>`; };
const card = n => `<div class="card${n.dark ? ' dk' : ''}">${n.title ? `<p class="lbl">${esc(n.title)}</p>` : ''}<p>${md(n.text)}</p></div>`;
const pin = (p, city) => `<a class="pin" href="${url(p.url) || esc(maps(p.name + ' ' + (city || '')))}"><span class="l">${esc(p.letter)}</span><span><span class="k">${esc(p.label)}</span><span class="n" style="display:block">${esc(p.name)}</span><span class="go">${T('Apri in Google Maps ↗')}</span></span></a>`;
const hours = x => `${esc(x.start)} – ${esc(x.end)}`;

function cover(d) {
  return {dark:true, h:`<div class="hero"><p class="lbl kick">${esc(d.meta.kicker)}</p><h1>${esc(d.meta.title)}</h1><p class="sub">${esc(d.meta.subtitle)}</p>
  <div class="dcards">${d.days.map(x => `<div class="dc${x.hl ? ' hl' : ''}"><p class="lbl">${esc(x.label)}</p><p class="dd">${day(x.date,{weekday:'short',day:'numeric',month:'short'}).replace(',', '')}</p><p class="hh">${hours(x)}</p><p class="ds">${esc(x.tag)}</p></div>`).join('')}</div></div>
  <div class="sec"><p class="lbl">${T('Dove')}</p><h2>${esc(d.where.city)}</h2>${d.where.pins.map(p => pin(p, d.where.city)).join('')}</div>
  ${sosBox(d.safety)}
  ${d.brief.length ? `<div class="sec"><p class="lbl">${T('In breve')}</p><div class="brief">${d.brief.map(b => `<div><b>${esc(b.k)}</b>${md(b.v)}</div>`).join('')}</div></div>` : ''}
  ${d.contacts?.length ? `<div class="sec"><p class="lbl">${T('Contatti')}</p><div class="brief">${d.contacts.map(c => `<div><b>${esc(c.role)}</b>${esc(c.name)}${contact(c) ? `<span class="ctc">${contact(c)}</span>` : ''}</div>`).join('')}</div></div>` : ''}
  <p class="ft">${esc(d.meta.footer)}</p>`};
}

// riquadro emergenza in copertina: campi vuoti nascosti, nessun riquadro se è tutto vuoto
const telA = n => `<a href="tel:${tel(n)}">${esc(n)}</a>`;
const sosRows = (s, L, plain = x => x) => [['Emergenza', s?.sos], ['Polizia', s?.police], ['Vigili del fuoco', s?.fire], ['Ospedale più vicino', [s?.hosp, s?.addr, s?.tel].filter(Boolean).join(' · ')],
  ['Sicurezza sul set', [s?.who, s?.role, s?.phone].filter(Boolean).join(' · ')], ['Primo soccorso', plain(s?.aid || '')]].filter(([, v]) => String(v ?? '').trim()).map(([k, v]) => [L(k), String(v).trim()]);
function sosBox(s = {}) {
  if (!sosRows(s, x => x).length) return '';
  const nums = [['Emergenza', s.sos], ['Polizia', s.police], ['Vigili del fuoco', s.fire]].filter(([, n]) => String(n || '').trim());
  const r = (k, h) => `<div class="r"><span class="k">${T(k)}</span>${h}</div>`;
  return `<div class="sec"><div class="sos"><p class="lbl">${T('Emergenza e sicurezza')}</p>${nums.length ? `<div class="nums">${nums.map(([k, n]) => `<a href="tel:${tel(n)}"><span>${T(k)}</span><b>${esc(n)}</b></a>`).join('')}</div>` : ''}
  ${s.hosp || s.addr ? r('Ospedale più vicino', `<a class="hosp" href="${url(s.url) || esc(maps([s.hosp, s.addr].filter(Boolean).join(' ')))}"><b>${esc(s.hosp)}</b>${s.addr ? `<span>${esc(s.addr)}</span>` : ''}<span class="go">${T('Apri in Google Maps ↗')}</span></a>${s.tel ? telA(s.tel) : ''}`) : s.tel ? r('Ospedale più vicino', telA(s.tel)) : ''}
  ${s.who || s.role || s.phone ? r('Sicurezza sul set', [esc(s.who), esc(s.role), s.phone && telA(s.phone)].filter(Boolean).join(' · ')) : ''}
  ${s.aid ? r('Primo soccorso', md(s.aid)) : ''}</div></div>`;
}

function story(d) {
  const s = d.story;
  return {h:`<div class="hero or"><p class="lbl kick">${esc(s.kicker)}</p><h1>${esc(s.title)}</h1></div><div class="body">
  ${s.setting ? `<p class="lbl">${T('Dove e come')}</p><p>${md(s.setting)}</p>` : ''}
  ${s.beats.length ? `<p class="lbl">${T('Come si svolge')}</p><ul class="beats">${s.beats.map((b, i) => `<li><span class="i">${i + 1}</span><span><b>${esc(b.title)}</b> ${md(b.text)}</span></li>`).join('')}</ul>` : ''}
  ${s.characters.length ? `<p class="lbl">${T('Personaggi')}</p>${s.characters.map(c => card({title:c.name + (c.role ? ' · ' + c.role : ''), text:c.text, dark:c.hl})).join('')}` : ''}
  ${s.source ? `<p class="src">${md(s.source)}</p>` : ''}</div>`};
}

function screenplay(t) {
  let out = '', dlg = false;
  for (const raw of String(t || '').split('\n')) {
    const l = raw.trim();
    if (!l) { dlg = false; continue; }
    if (/^(INT|EST|EXT|I\/E|INT\/EST)[.\s]/i.test(l)) { out += `<p class="sc-h">${esc(l)}</p>`; dlg = false; }
    else if (dlg && /^\(.*\)$/.test(l)) out += `<p class="sc-p">${esc(l)}</p>`;
    else if (!dlg && l.length < 40 && l === l.toUpperCase() && /\p{Lu}/u.test(l)) { out += `<p class="sc-c">${esc(l)}</p>`; dlg = true; }
    else out += `<p class="${dlg ? 'sc-d' : 'sc-a'}">${md(l)}</p>`;
  }
  return out;
}
const scriptPage = d => ({h:`<div class="hero or"><p class="lbl kick">${esc(d.meta.kicker)}</p><h1>${esc(d.script.title)}</h1></div><div class="body sp">${screenplay(d.script.text)}</div>`});
function shotList(x) {
  const sh = [...(x.shots || [])].sort((a, b) => mins(a.time) - mins(b.time));
  if (!sh.length) return '';
  return `<p class="lbl">${T(`Shot list · ${sh.length} inquadrature · orari previsti`)}</p><ul class="shots">${sh.map(s => `<li><span class="tm">${esc(s.time)}</span><span class="sh"><span class="tg">${s.scene ? T('Sc.') + ' ' + esc(s.scene) : ''}${s.shot ? ' · ' + esc(s.shot) : ''}${s.type ? ` <em>${esc(s.type)}</em>` : ''}</span>${md(s.desc)}${s.cast || s.notes ? `<small>${[esc(s.cast), esc(s.notes)].filter(Boolean).join(' · ')}</small>` : ''}</span></li>`).join('')}</ul>`;
}
function timeline(x) {
  const all = [x.start, x.end, ...x.blocks.flatMap(b => [b.from, b.to])].map(mins);
  const lo = Math.min(7, Math.floor(Math.min(...all) / 60)), hi = Math.max(20, Math.ceil(Math.max(...all) / 60)), span = (hi - lo) * 60;
  const pos = t => ((mins(t) - lo * 60) / span * 100).toFixed(2) + '%';
  let h = '';
  for (let i = lo; i <= hi; i++) h += `<span class="tk" style="left:${((i - lo) / (hi - lo) * 100).toFixed(2)}%"><span>${String(i).padStart(2, '0')}</span></span>`;
  const k = b => KINDS[b.kind] ? b.kind : 'work';
  h += x.blocks.map(b => `<span class="bk ${k(b)}" style="left:${pos(b.from)};width:calc(${pos(b.to)} - ${pos(b.from)})" title="${esc(b.label)}"></span>`).join('');
  // la barra dà la forma della giornata, l'elenco sotto la rende leggibile
  return `<div class="tl">${h}</div><ul class="slots">${[...x.blocks].sort((a, b) => mins(a.from) - mins(b.from)).map(b => `<li><span class="bk ${k(b)}"></span><b>${esc(b.from)} – ${esc(b.to)}</b>${esc(b.label)}</li>`).join('')}</ul>`;
}

function dayPage(x, i) {
  const n = g => x.crew.filter(g).reduce((a, c) => a + (Number(c.n) || 0), 0);
  const cast = n(c => c.dept === 'cast'), ag = n(c => c.dept === 'agenzia'), tot = n(() => true), troupe = tot - cast - ag;
  const parts = [troupe && `${troupe} ${T('troupe')}`, cast && `${cast} ${T('cast')}`, ag && `${ag} ${T('agenzia')}`].filter(Boolean).join(' + ');
  const num = String(i + 1).padStart(2, '0');
  return {h:`<div class="hero"><div class="dn"><span class="num">${num}</span><span class="lbl">${esc(x.label)}<br><span>${day(x.date,{weekday:'long'})}</span></span></div>
  <h1 class="date">${day(x.date,{day:'numeric',month:'long',year:'numeric'})}</h1><p class="t2">${esc(x.title)}</p><p class="sub">${esc(x.subtitle)}</p>
  <div class="hours"><p class="lbl">${T('Giornata lavorativa')}</p><p class="big">${hours(x)}</p><p class="sub">${esc(x.callNote)}</p></div>${x.blocks.length ? timeline(x) : ''}</div>
  <div class="body">${shotList(x)}<p class="lbl">${T('Reparto · ruolo · call')}</p><ul class="crew">${x.crew.map(c => `<li><span class="d" style="background:${(DEPTS[c.dept] || DEPTS.cast)[1]}"></span><span class="r">${esc(c.role)}${c.who || contact(c) ? `<small>${[esc(c.who), contact(c)].filter(Boolean).join(' · ')}</small>` : ''}</span><span class="c">${esc(c.call)}</span></li>`).join('')}</ul>
  ${card({title:T('Totale persone'), text:`**${T(`${tot} convocati`)}** · ${parts}${x.totalNote ? '\n' + x.totalNote : ''}`})}${x.notes.map(card).join('')}</div>`};
}

function setPage(d) {
  const s = d.set, first = d.where.pins[0];
  return {h:`<div class="hero or"><p class="lbl kick">${esc(s.kicker)}</p><h1>${esc(s.title)}</h1></div><div class="body">
  ${s.photo ? `<p class="lbl">${T('La location')}</p><figure><img src="${s.photo.startsWith('data:image/') ? s.photo : ''}" alt=""><figcaption>${esc(s.caption)}</figcaption></figure>` : ''}
  ${s.cards.map(card).join('')}
  ${d.where.pins.length ? `<p class="lbl">${T('Come trovarci')}</p>${d.where.pins.map(p => pin(p, d.where.city)).join('')}<a class="dir" href="https://www.google.com/maps/dir/?api=1&amp;destination=${esc(encodeURIComponent(first.name + ' ' + d.where.city))}">${esc(T(`Indicazioni per ${first.label.toLowerCase() || first.name} ↗`))}</a>` : ''}
  ${s.clientTitle || s.clientText ? `<p class="lbl">${esc(s.clientTitle)}</p><p>${md(s.clientText)}</p>` : ''}
  ${s.links.length ? `<div class="links">${s.links.map(l => `<a href="${url(l.url)}"><span>${esc(l.label)}<small>${esc(l.sub)}</small></span><i>↗</i></a>`).join('')}</div>` : ''}
  ${s.logCards.length || s.pins.length ? `<p class="lbl">${T('Logistica')}</p>${s.logCards.map(card).join('')}${s.pins.map(p => pin(p, d.where.city)).join('')}` : ''}</div>`};
}

let CSS = '';
const has = o => Object.entries(o).some(([k, v]) => k !== 'show' && (Array.isArray(v) ? v.length : typeof v === 'string' && v.trim())); // pagina con qualcosa dentro
const useSheet = d => { const lg = LOCALE[d.meta.lang] ? d.meta.lang : 'it'; SL = LOCALE[lg]; SD = sheetDict(d); return lg; };
function buildHTML(d, fonts) {
  const lg = useSheet(d);
  const pages = [{...cover(d), k:'cover'}];
  if (d.story.show && has(d.story)) pages.push({...story(d), k:'story'});
  if (d.script?.show && d.script.text) pages.push({...scriptPage(d), k:'script'});
  d.days.forEach((x, i) => pages.push({...dayPage(x, i), k:'day'}));
  if (d.set.show && has(d.set)) pages.push({...setPage(d), k:'set'});
  const body = pages.map((p, i) => `<section class="pg${p.dark ? ' dark' : ''}" data-k="${p.k}"><header class="tp">${logo(d.meta.producer)}<span>${[esc(d.meta.header), `${i + 1}/${pages.length}`].filter(Boolean).join(' · ')}</span></header>${p.h}</section>`).join('\n');
  return `<!DOCTYPE html><html lang="${lg}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.meta.title)} – Call Sheet</title>
<style>${fonts}${CSS}</style></head><body style="--a:${col(d.meta.accent,'#e8513a')};--b:${col(d.meta.accent2,'#f4a53a')}">${body}</body></html>`;
}
const FONTS_REL = [600, 700].map(w => `@font-face{font-family:BC;src:url(../assets/bc-${w}.woff2) format("woff2");font-weight:${w}}`).join('');
async function fontsInline() {
  const out = [];
  for (const w of [600, 700]) {
    const b = await (await fetch(`../assets/bc-${w}.woff2`)).blob();
    const data = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
    out.push(`@font-face{font-family:BC;src:url(${data}) format("woff2");font-weight:${w}}`);
  }
  return out.join('');
}

// ---------- editor ----------
const open = new Set();
function field(f, base) {
  const [k, label, t = 'text', a, def, titleKey] = f, p = base ? base + '.' + k : k, v = get(D(), p);
  if (t === 'list') {
    const items = v.map((it, i) => {
      const ip = p + '.' + i, crew = p.endsWith('.crew'), sum = esc(crew ? [it.role, it.who].filter(Boolean).join(' · ') : it[titleKey] || '') || `#${i + 1}`; // dato dell'utente: non si traduce
      const call = crew ? `<input type="time" class="scall" data-p="${ip}.call" value="${esc(it.call)}" aria-label="Call">` : '';
      const inner = a.map(sf => field(sf, ip)).join('') + (self.Troupe && (crew || p === 'contacts') ? `<div class="dbtns start"><button data-act="tsave" data-p="${p}" data-i="${i}">Salva nella troupe</button></div>` : '');
      return `<details data-o="${ip}"${open.has(ip) ? ' open' : ''}><summary><span class="notr">${sum}</span>${call}<span class="ops"><button data-act="up" data-p="${p}" data-i="${i}" title="Sposta su" aria-label="Sposta su">↑</button><button data-act="down" data-p="${p}" data-i="${i}" title="Sposta giù" aria-label="Sposta giù">↓</button><button data-act="dup" data-p="${p}" data-i="${i}" title="Duplica" aria-label="Duplica">⧉</button><button data-act="del" data-p="${p}" data-i="${i}" title="Elimina" aria-label="Elimina">✕</button></span></summary><div class="in">${inner}</div></details>`;
    }).join('');
    return `<fieldset class="list"><legend>${esc(label)}</legend>${items}<button class="add" data-act="add" data-p="${p}">+ Aggiungi</button>${p === 'set.pins' ? `<div class="dbtns start">${[['H', 'Alloggio'], ['R', 'Ristorante'], ['P', 'Parcheggio']].map(([l, t]) => `<button data-act="addpin" data-p="${p}" data-l="${l}" data-t="${t}">+ ${t}</button>`).join('')}</div>` : ''}${p.endsWith('.crew') ? `<div class="dbtns start"><button data-act="paste" data-p="${p}">Incolla un elenco</button><button data-act="shift" data-p="${p}">Sposta tutte le call</button>${self.Troupe ? `<button data-act="troupe" data-p="${p}">Dalla troupe</button>` : ''}<button data-act="cater" data-p="${p}">Per il catering</button></div>` : ''}${p === 'contacts' && self.Troupe ? `<div class="dbtns start"><button data-act="troupe" data-p="${p}">Dalla troupe</button></div>` : ''}</fieldset>`;
  }
  const id = 'f_' + p.replace(/\./g, '_');
  if (t === 'sub') return `<h3 class="fsub">${esc(label)}</h3>`;
  if (t === 'check') return `<label class="ck"><input type="checkbox" data-p="${p}" ${v ? 'checked' : ''}> ${esc(label)}</label>`;
  const ph = hint(p) ? ` placeholder="${esc(hint(p))}"` : '', ex = isEx(D(), k, v) ? ' ex' : ''; // suggerimento grigio dall'esempio; «ex» = testo d'esempio rimasto
  if (t === 'script') return `<label for="${id}">${esc(label)}</label><textarea id="${id}" data-p="${p}" rows="16" class="mono${ex}"${ph}>${esc(v)}</textarea>`;
  if (t === 'area') return `<label for="${id}">${esc(label)}</label><textarea id="${id}" data-p="${p}" rows="3" class="${ex}"${ph}>${esc(v)}</textarea>`;
  if (t === 'sel') return `<label for="${id}">${esc(label)}</label><select id="${id}" data-p="${p}">${Object.entries(a).map(([o, n]) => `<option value="${o}"${o === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  if (t === 'img') return `<label for="${id}">${esc(label)}</label><div class="img">${v ? `<img src="${esc(v)}" alt=""><button data-act="noimg" data-p="${p}">Togli foto</button>` : ''}<input id="${id}" type="file" accept="image/*" data-img="${p}"></div>`;
  const type = {num:'number', color:'color', date:'date', time:'time', tel:'tel', email:'email'}[t] || 'text';
  return `<label for="${id}">${esc(label)}</label><input id="${id}" type="${type}" data-p="${p}" value="${esc(v ?? '')}"${type === 'text' || type === 'tel' || type === 'email' ? ph + ` class="${ex}"` : ''}${t === 'num' ? ' data-num' : ''}${LISTS[t] ? ` list="${LISTS[t]}" autocomplete="off"` : ''}>`;
}

const LISTS = {role:'roles', person:'people', place:'places'};
let step = Math.min(Number(sessionStorage.getItem('cs.step')) || 0, SCHEMA.length - 1);
const STEP_PAGE = ['cover', 'cover', 'cover', 'cover', 'story', 'script', 'day', 'set'];
function jump() { const d = $('#prev').contentDocument, el = d?.querySelector(`[data-k="${STEP_PAGE[step]}"]`) || d?.querySelector('.pg'); if (el) $('#prev').contentWindow.scrollTo({top:el.offsetTop, behavior:'smooth'}); }
function renderForm() {
  const sc = $('#form').scrollTop;
  const n = SCHEMA.length, [g, fs] = SCHEMA[step];
  $('#form').innerHTML = `<nav class="steps" aria-label="Passaggi">${SCHEMA.map(([t], i) => `<button data-step="${i}"${i === step ? ' aria-current="step"' : ''}><span>${i + 1}</span>${esc(t)}</button>`).join('')}</nav>
  <section><h2><span>${step + 1}.</span> ${esc(g)}</h2>${fs.map(f => field(f)).join('')}</section>
  <div class="stepnav"><button data-step="${step - 1}"${step ? '' : ' disabled'}>← Indietro</button><span>${step + 1} / ${n}</span>${step < n - 1 ? `<button class="pri" data-step="${step + 1}">Avanti: ${esc(SCHEMA[step + 1][0])} →</button>` : `<button class="pri" data-bar="send">Invia a tutti</button>`}</div>`;
  $('#form').scrollTop = sc;
  $('.steps [aria-current]')?.scrollIntoView({inline:'center', block:'nearest'}); // il passo attivo resta visibile nella barra dei passi
  $('#sheets').innerHTML = versions(D().pid).map(([id, d]) => `<option value="${id}"${id === st.cur ? ' selected' : ''}>v${esc(d.meta.version)} · ${when(d.upd)}</option>`).join('');
  $('#ttl').textContent = D().meta.title || tr('Senza titolo');
  badge();
  $('#people').innerHTML = Object.values(st.mem.people).map(o => `<option value="${esc(o.who)}">${esc([o.role, o.tel].filter(Boolean).join(' · '))}</option>`).join('');
  $('#places').innerHTML = Object.values(st.mem.places).map(o => `<option value="${esc(o.name)}">${esc(o.label || '')}</option>`).join('');
}
let tm;
function renderPreview() {
  clearTimeout(tm);
  tm = setTimeout(() => {
    const fr = $('#prev'), y = fr.contentWindow?.scrollY || 0;
    fr.onload = () => fr.contentWindow.scrollTo(0, y);
    fr.srcdoc = buildHTML(D(), FONTS_REL);
  }, 250);
}
const changed = (form) => { D().upd = Date.now(); save(); if (form) renderForm(); renderPreview(); hbtn(); badge(); };
// annulla / ripeti: un'istantanea del foglio prima di ogni gruppo di modifiche (le battute ravvicinate contano come una)
const hist = {u:[], r:[]};
let lastSnap = 0;
function snap() { const t = Date.now(); if (t - lastSnap > 800) { hist.u.push(JSON.stringify(D())); if (hist.u.length > 50) hist.u.shift(); hist.r.length = 0; } lastSnap = t; }
function undo(redo) {
  const [from, to] = redo ? [hist.r, hist.u] : [hist.u, hist.r];
  if (!from.length) return;
  to.push(JSON.stringify(D())); st.sheets[st.cur] = JSON.parse(from.pop()); lastSnap = 0; changed(true);
  toast(redo ? 'Ripristinato' : 'Annullato');
}
const hbtn = () => { $('#undo').disabled = !hist.u.length; $('#redo').disabled = !hist.r.length; };
// apre un foglio: la cronologia annulla/ripeti riparte da zero
const use = id => { st.cur = id; open.clear(); hist.u = []; hist.r = []; };

$('#form').addEventListener('input', e => {
  const el = e.target, p = el.dataset.p;
  if (!p) return;
  snap();
  set(D(), p, el.type === 'checkbox' ? el.checked : el.dataset.num !== undefined ? Number(el.value) : el.value);
  const pl = /pins\.\d+\.url$/.test(p) && mapsName(el.value), row = pl && get(D(), p.replace(/\.url$/, ''));
  if (pl && !row.name) { row.name = pl; changed(true); return; } // link di Maps incollato: il nome del posto si compila da solo
  el.classList.toggle('ex', isEx(D(), p.split('.').pop(), el.value));
  const hit = p.endsWith('.role') && p.includes('.crew.') && ROLES.find(([n]) => [n, tr(n)].some(x => x.toLowerCase() === el.value.trim().toLowerCase()));
  if (hit) set(D(), p.replace(/role$/, 'dept'), hit[1]);
  changed(!!hit || recall(p, el.value));
});
$('#form').addEventListener('toggle', e => { const o = e.target.dataset?.o; if (o) e.target.open ? open.add(o) : open.delete(o); }, true);
$('#form').addEventListener('click', e => {
  const sb = e.target.closest('button[data-step]');
  if (sb) { step = Number(sb.dataset.step); sessionStorage.setItem('cs.step', step); renderForm(); $('#form').scrollTop = 0; jump(); return; }
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  e.preventDefault();
  const p = b.dataset.p, i = Number(b.dataset.i), arr = get(D(), p);
  if (b.dataset.act === 'troupe') return troupeDialog(p);
  if (b.dataset.act === 'cater') return caterDialog(p);
  if (b.dataset.act === 'tsave') { const r = arr[i], name = (r.who ?? r.name ?? '').trim();
    if (!name || /[,+&]/.test(name)) return toast(tr('Serve un nome solo, senza virgole'));
    const old = Troupe.all().find(x => sameP(x.name, x.phone, name, r.tel)), o = {name, role:r.role, phone:r.tel, email:r.email, diet:r.diet};
    for (const k in o) if (!o[k]) delete o[k];
    return toast(Troupe.save(old ? {...old, ...o} : o, D().meta.title) ? tr(`${name} salvato nella troupe`) : tr('Memoria piena: non salvato')); }
  if (b.dataset.act === 'del' && !confirm(tr('Eliminare questa voce?'))) return;
  snap();
  if (b.dataset.act === 'add') { arr.push(structuredClone(listDefault(p))); open.add(p + '.' + (arr.length - 1)); }
  if (b.dataset.act === 'del') arr.splice(i, 1);
  if (b.dataset.act === 'dup') arr.splice(i + 1, 0, structuredClone(arr[i]));
  if (b.dataset.act === 'up' && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
  if (b.dataset.act === 'addpin') { arr.push({letter:b.dataset.l, label:T(b.dataset.t), name:'', url:''}); open.add(p + '.' + (arr.length - 1)); }
  if (b.dataset.act === 'down' && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
  if (b.dataset.act === 'paste') return dialog(`<h2>Incolla un elenco</h2><p class="hint">Una persona per riga, copiata da un foglio di calcolo, da WhatsApp o da un'email. In qualsiasi ordine: figura, nome, telefono, email, orario di call, separati da virgola, punto e virgola o tabulazione.</p>
    <textarea id="pastet" rows="10" placeholder="Gaffer, Marco Bianchi, 333 1234567, 07:30"></textarea><div class="dbtns"><button value="x">Chiudi</button><button type="button" class="pri" data-bar="pastego" data-p="${p}">Aggiungi i convocati</button></div>`);
  if (b.dataset.act === 'shift') {
    const n = parseInt(prompt(tr('Di quanti minuti spostare tutte le call di questa giornata? Esempio: 30 per posticipare, -15 per anticipare.')), 10);
    if (!n) return;
    arr.forEach(c => { if (c.call) { const m = ((mins(c.call) + n) % 1440 + 1440) % 1440; c.call = String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); } });
    toast(tr(`Call spostate di ${n} minuti`));
  }
  if (b.dataset.act === 'noimg') set(D(), p, '');
  changed(true);
});
// memoria: impara persone e luoghi dai fogli, li ripropone mentre scrivi
const norm = v => String(v || '').trim().toLowerCase();
function remember(o, k, v) {
  if (!norm(k) || String(k).includes('…')) return; // i segnaposto dell'esempio non vanno in memoria
  const cur = o[norm(k)] || {};
  for (const [a, b] of Object.entries(v)) if (b !== '' && b != null) cur[a] = b;
  o[norm(k)] = cur;
}
function learn(d) {
  const P = st.mem.people, L = st.mem.places;
  d.days.forEach(x => x.crew.forEach(c => { if (!/[,+&]/.test(c.who || '')) remember(P, c.who, {who:(c.who || '').trim(), role:c.role, dept:c.dept, tel:c.tel, email:c.email}); }));
  d.contacts.forEach(c => remember(P, c.name, {who:(c.name || '').trim(), role:c.role, tel:c.tel, email:c.email}));
  [...d.where.pins, ...d.set.pins].forEach(p => remember(L, p.name, {name:(p.name || '').trim(), label:p.label, url:p.url}));
}
function recall(p, v) {
  const row = get(D(), p.replace(/\.[^.]+$/, ''));
  if (/\.(who|name)$/.test(p) && /(\.crew\.|^contacts\.)/.test(p)) {
    const m = st.mem.people[norm(v)];
    if (!m) return false;
    for (const k of ['tel', 'email', 'role']) if (!row[k] && m[k]) row[k] = m[k];
    if (m.dept && 'dept' in row && row.role === m.role) row.dept = m.dept;
    return true;
  }
  if (/pins\.\d+\.name$/.test(p)) {
    const m = st.mem.places[norm(v)];
    if (!m) return false;
    for (const k of ['url', 'label']) if (!row[k] && m[k]) row[k] = m[k];
    return true;
  }
  return false;
}
$('#form').addEventListener('change', e => { if (e.target.dataset.p) { learn(D()); save(); } });
function listDefault(p) {
  const all = [];
  const walk = (fs, pre) => fs.forEach(f => { if (f[2] === 'list') { all.push([pre + f[0], f[4]]); if (f[3]) walk(f[3], pre + f[0] + '.'); } });
  SCHEMA.forEach(([, fs]) => walk(fs, ''));
  const hit = all.find(([k]) => k === p.replace(/\.\d+/g, ''));
  if (hit?.[0] === 'days.shots') { const last = get(D(), p).at(-1); return {...hit[1], time:last?.time || hit[1].time, scene:last?.scene || ''}; }
  if (hit?.[0] === 'days') { const last = D().days.at(-1); return last ? {...structuredClone(last), date:nextDay(last.date), hl:false, label:trWith(sheetDict(D()), 'Giorno ' + String(D().days.length + 1).padStart(2, '0'))} : example().days[0]; }
  return hit[1];
}
$('#form').addEventListener('change', e => {
  const p = e.target.dataset.img, f = e.target.files?.[0];
  if (!p || !f) return;
  const img = new Image();
  img.onload = () => {
    const s = Math.min(1, 1100 / img.width), c = document.createElement('canvas');
    c.width = img.width * s; c.height = img.height * s;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    snap(); set(D(), p, c.toDataURL('image/jpeg', .8)); URL.revokeObjectURL(img.src); changed(true);
  };
  img.src = URL.createObjectURL(f);
});

// ---------- progetti ----------
// ---------- esporta: le tabelle del foglio aperto per CinemaExport (../assets/export.js); testi nella lingua del foglio, intestazioni in quella dell'app ----------
function tables(src = D()) {
  const d = localize(src, sheetDict(src)), plain = s => String(s ?? '').replace(/\*\*/g, '');
  const per = (k, f) => d.days.flatMap(x => x[k].map(r => [x.label, ...f(r)]));
  return [
    {name:tr('Giornate'), rows:[[tr('Giorno'), tr('Data'), tr('Inizio'), tr('Fine'), tr('Sottotitolo'), tr('Nota orari')], ...d.days.map(x => [x.label, x.date, x.start, x.end, x.subtitle, x.callNote])]},
    {name:tr('Fasce orarie'), rows:[[tr('Giorno'), tr('Da'), tr('A'), tr('Etichetta')], ...per('blocks', b => [b.from, b.to, b.label])]},
    {name:tr('Convocati'), rows:[[tr('Giorno'), tr('Reparto'), tr('Figura'), tr('Nome e cognome'), tr('Telefono'), tr('Email'), tr('Call'), tr('N. persone')],
      ...per('crew', c => [tr(DEPTS[c.dept]?.[0] || c.dept), c.role, c.who, c.tel, c.email, c.call, Number(c.n) || ''])]},
    {name:tr('Shot list · orari previsti'), rows:[[tr('Giorno'), tr('Orario previsto'), tr('Scena'), tr('Inquadratura n.'), tr('Taglio'), tr('Descrizione'), tr('Chi è in scena'), tr('Note (ottica, movimento…)')],
      ...per('shots', s => [s.time, s.scene, s.shot, s.type, s.desc, s.cast, s.notes])]},
    {name:tr('Contatti'), rows:[[tr('Ruolo'), tr('Nome'), tr('Telefono'), tr('Email')], ...d.contacts.map(c => [c.role, c.name, c.tel, c.email])]},
    {name:tr('Dove'), rows:[[tr('Lettera'), tr('Etichetta'), tr('Nome / indirizzo'), tr('URL')], ...[...d.where.pins, ...d.set.pins].map(p => [p.letter, p.label, p.name, p.url])]},
    {name:tr('In breve'), rows:[[tr('Chiave'), tr('Testo')], ...d.brief.map(b => [b.k, plain(b.v)])]},
    {name:tr('Card'), rows:[[tr('Giorno'), tr('Titolo'), tr('Testo')], ...per('notes', n => [n.title, plain(n.text)]), ...[...d.set.cards, ...d.set.logCards].map(n => [tr('Set e logistica'), n.title, plain(n.text)])]},
    {name:tr('Emergenza e sicurezza'), rows:[[tr('Chiave'), tr('Testo')], ...sosRows(d.safety, tr, plain)]},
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
const fname = (ext) => `CallSheet_${(D().meta.title || 'progetto').replace(/[^\w]+/g, '_')}_v${D().meta.version || 1}.${ext}`;
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const when = t => t ? new Date(t).toLocaleString(LOCALE[LANG], {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'}) : '';
const versions = pid => Object.entries(st.sheets).filter(([, d]) => d.pid === pid).sort((a, b) => (Number(b[1].meta.version) || 0) - (Number(a[1].meta.version) || 0) || b[1].upd - a[1].upd);
function projects() {
  const by = {};
  for (const [id, d] of Object.entries(st.sheets)) (by[d.pid] ||= []).push([id, d]);
  return Object.values(by).map(v => v.sort((a, b) => b[1].upd - a[1].upd)).sort((a, b) => b[0][1].upd - a[0][1].upd);
}
function go(s) {
  if (s === 'edit' && !D()) s = 'home';
  document.body.dataset.screen = s;
  sessionStorage.setItem('cs.screen', s);
  $('#ttl').textContent = s === 'mem' ? tr('Memoria') : 'Call Sheet';
  if (s === 'edit') { renderForm(); renderPreview(); } else if (s === 'home') renderHome(); else renderMem();
}
function renderHome() {
  const q = norm($('#homeq').value), list = projects().filter(([[, d]]) => !q || norm(d.meta.title + ' ' + d.where.city + ' ' + d.meta.subtitle).includes(q));
  const span = d => { const ds = d.days.map(x => x.date).filter(Boolean).sort(); return ds.length ? [ds[0], ds.at(-1)].filter((v, i, a) => a.indexOf(v) === i).map(x => day(x, {day:'numeric', month:'short'}, LOCALE[LANG])).join(' → ') : ''; };
  $('#plist').innerHTML = list.map(v => { const [id, d] = v[0]; return `<article class="proj">
    <button class="open" data-open="${id}"><span class="ver">${v.length} ${v.length > 1 ? 'versioni' : 'versione'} · ultima v${esc(d.meta.version)}</span><h3 class="notr">${esc(d.meta.title || tr('Senza titolo'))}</h3>
    <span class="meta">${[esc(span(d)), esc(d.where.city), `${d.days.length} ${d.days.length === 1 ? 'giornata' : 'giornate'}`].filter(Boolean).join(' · ')}</span><span class="meta">Modificato ${when(d.upd)}</span></button>
    <div class="pops"><button data-pact="dup" data-id="${id}">Duplica</button><button data-pact="del" data-id="${id}">Elimina</button></div></article>`; }).join('')
    || `<p class="empty">${q ? 'Nessun progetto trovato.' : 'Nessun progetto. Crea il primo con «+ Nuovo progetto».'}</p>`;
}
function renderMem() {
  const q = norm($('#memq').value), M = st.mem;
  const rows = (kind, fs) => Object.entries(M[kind]).filter(([, o]) => !q || norm(Object.values(o).join(' ')).includes(q)).sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, o]) => `<div class="mrow">${fs.map(([f, l, t]) => `<label>${l}<input type="${t || 'text'}" data-m="${kind}" data-k="${esc(k)}" data-f="${f}" value="${esc(o[f] || '')}"${f === 'role' ? ' list="roles"' : ''}></label>`).join('')}<button data-mdel="${kind}" data-k="${esc(k)}" aria-label="Elimina">✕</button></div>`).join('');
  $('#mlist').innerHTML = `<h2>Persone · ${Object.keys(M.people).length}</h2><p class="hint">Si salvano da sole dai convocati e dai contatti. Quando in un foglio scrivi un nome già salvato, figura, telefono ed email si compilano da soli.</p>${rows('people', [['who', 'Nome e cognome'], ['role', 'Figura'], ['tel', 'Telefono', 'tel'], ['email', 'Email', 'email']]) || '<p class="empty">Ancora nessuna persona.</p>'}
    <h2>Luoghi · ${Object.keys(M.places).length}</h2>${rows('places', [['name', 'Nome / indirizzo'], ['label', 'Etichetta'], ['url', 'Link Google Maps', 'url']]) || '<p class="empty">Ancora nessun luogo.</p>'}`;
}
$('#homeq').addEventListener('input', renderHome);
$('#memq').addEventListener('input', renderMem);
$('#home').addEventListener('click', e => {
  const o = e.target.closest('[data-open]'), b = e.target.closest('[data-pact]');
  if (o) { use(o.dataset.open); step = 0; save(); go('edit'); }
  if (!b) return;
  const d = st.sheets[b.dataset.id], all = versions(d.pid);
  if (b.dataset.pact === 'dup') { const c = structuredClone(d), id = newId(); c.pid = id; c.meta.title += ' (copia)'; c.meta.version = 1; c.upd = Date.now(); st.sheets[id] = c; }
  if (b.dataset.pact === 'del') {
    if (!confirm(tr(`Eliminare il progetto «${d.meta.title}» e ${all.length > 1 ? `le sue ${all.length} versioni` : 'la sua versione'}? Non si può annullare: se ti serve, fai prima un Backup.`))) return;
    all.forEach(([id]) => delete st.sheets[id]);
  }
  save(); renderHome();
});
$('#mem').addEventListener('input', e => { const el = e.target; if (el.dataset.m) { st.mem[el.dataset.m][el.dataset.k][el.dataset.f] = el.value; save(); } });
$('#mem').addEventListener('change', e => { // cambiando il nome si aggiorna la chiave
  const el = e.target, {m, k, f} = el.dataset;
  if (!m || !['who', 'name'].includes(f) || norm(el.value) === k) return;
  const o = st.mem[m][k]; delete st.mem[m][k];
  if (norm(el.value)) st.mem[m][norm(el.value)] = o;
  save(); renderMem();
});
$('#mem').addEventListener('click', e => {
  const b = e.target.closest('[data-mdel]');
  if (b && confirm(tr('Togliere questa voce dalla memoria? I fogli già fatti non cambiano.'))) { delete st.mem[b.dataset.mdel][b.dataset.k]; save(); renderMem(); }
});

const acts = {
  back: () => document.body.dataset.screen === 'home' ? location.href = '../app/' : go('home'),
  newp: () => dialog(`<h2>Nuovo progetto</h2><p class="hint">Il resto lo compili passo per passo: i campi mostrano in grigio un esempio di cosa scrivere.</p>
    <label for="np_t">Titolo</label><input id="np_t" required autofocus autocomplete="off" placeholder="${esc(tr('Titolo progetto'))}">
    <label for="np_d">Giorni di riprese (anche non consecutivi)</label><div id="np_days"><input id="np_d" name="np_d" type="date" value="${tomorrow()}"></div><button type="button" class="add" data-bar="npday">+ Aggiungi un giorno</button>
    <label for="np_c">Località</label><input id="np_c" autocomplete="off" placeholder="${esc(tr('Località (PR)'))}">
    <div class="dbtns"><button type="button" data-bar="close">Chiudi</button><button class="pri">Crea il progetto</button></div>`),
  close: () => $('#dlg').close(),
  troupego: (e, a) => {
    const p = a.dataset.p, arr = get(D(), p), day = p.endsWith('.crew') && get(D(), p.replace(/\.crew$/, ''));
    const rows = [...$('#dlg').querySelectorAll('[name=tp]:checked')].map(c => Troupe.get(c.value)).filter(x => x && !arr.some(r => sameP(r.who ?? r.name, r.tel, x.name, x.phone))).map(x => {
      if (!day) return {role:x.role, name:x.name, tel:x.phone, email:x.email};
      const k = ROLES.find(([n]) => [n, tr(n)].some(y => norm(y) === norm(x.role)))?.[1] || Object.keys(DEPTS).find(k => [k, DEPTS[k][0], tr(DEPTS[k][0])].some(y => norm(y) === norm(x.dept)));
      return {...crewRow(k || 'camera', x.role, day.start, 1, x.name), tel:x.phone, email:x.email, diet:x.diet || ''};
    });
    $('#dlg').close(); if (!rows.length) return;
    snap(); arr.push(...rows); changed(true); learn(D()); save(); toast(tr(`Persone aggiunte dalla troupe: ${rows.length}`));
  },
  pastego: (e, a) => { const arr = get(D(), a.dataset.p), rows = pasteRows($('#pastet').value), x = get(D(), a.dataset.p.replace(/\.crew$/, '')); rows.forEach(r => r.call ||= x.start); snap(); arr.push(...rows); $('#dlg').close(); changed(true); toast(tr(`Aggiunti ${rows.length} convocati`)); },
  npday: () => { const ds = $('#np_days'), last = [...ds.children].at(-1); ds.insertAdjacentHTML('beforeend', `<input name="np_d" type="date" aria-label="${esc(tr('Giorno'))}" value="${nextDay(last.value)}">`); ds.lastElementChild.focus(); },
  mem: () => go('mem'),
  addp: () => { const n = prompt(tr('Nome e cognome')); if (norm(n)) { remember(st.mem.people, n, {who:n.trim()}); save(); renderMem(); } },
  addl: () => { const n = prompt(tr('Nome o indirizzo del luogo')); if (norm(n)) { remember(st.mem.places, n, {name:n.trim()}); save(); renderMem(); } },
  backup: () => download(`CallSheet_backup_${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify({app:'callsheet', v:1, sheets:st.sheets, mem:st.mem})], {type:'application/json'})),
  sheets: () => { use($('#sheets').value); save(); renderForm(); renderPreview(); hbtn(); },
  dup: () => { const id = newId(), c = structuredClone(D()); c.meta.version = Math.max(...versions(c.pid).map(([, d]) => Number(d.meta.version) || 1)) + 1; c.sent = {}; st.sheets[id] = c; use(id); changed(true); toast(`Nuova versione v${c.meta.version}`); },
  del: () => {
    if (!confirm(tr(`Eliminare la versione v${D().meta.version} di «${D().meta.title}»? Non si può annullare.`))) return;
    const pid = D().pid; delete st.sheets[st.cur];
    const rest = versions(pid);
    if (rest.length) { use(rest[0][0]); save(); renderForm(); renderPreview(); } else { save(); go('home'); }
  },
  json: () => download(fname('json'), new Blob([JSON.stringify(D(), null, 1)], {type:'application/json'})),
  html: async () => download(fname('html'), new Blob([buildHTML(D(), await fontsInline())], {type:'text/html'})),
  pdf: async () => {
    document.body.dataset.view = 'prev'; // l'iframe deve essere visibile per misurare le pagine
    const w = $('#prev').contentWindow, doc = w.document;
    await doc.fonts.ready;
    // ogni pagina PDF alta quanto il suo contenuto (minimo 305 mm): misura alla larghezza di stampa
    const css = doc.head.appendChild(doc.createElement('style'));
    css.textContent = 'body{width:90mm;max-width:none}.pg+.pg{margin-top:0}';
    css.textContent += [...doc.querySelectorAll('.pg')].map((p, i) => { const h = Math.max(305, Math.ceil(p.offsetHeight * 25.4 / 96) + 1); return `@page p${i}{size:90mm ${h}mm;margin:0}.pg:nth-of-type(${i + 1}){page:p${i};min-height:${h}mm}`; }).join('');
    doc.title = fname('pdf').replace(/\.pdf$/, '');
    w.focus(); w.print(); css.remove();
  },
  export: () => CinemaExport.open({name:fname('').slice(0, -1), title:`Call Sheet · ${D().meta.title} · v${D().meta.version || 1}`, tables, pdf:acts.pdf,
    extra:[{label:'JSON', note:tr('Backup del progetto, da riaprire su un altro telefono'), run:acts.json}, {label:'HTML', note:tr('Il foglio come pagina web, si apre anche offline'), run:acts.html},
      {label:tr('Condividi'), note:tr('Manda il foglio con le app del telefono'), run:acts.share},
      {label:tr('Calendario (.ics)'), note:tr('Le giornate del foglio nel calendario del telefono'), run:acts.ics}]}),
  imp: () => $('#impf').click(),
  tab: (e, a) => document.body.dataset.view = a.dataset.v,
  lang: () => switchLang($('#lang').value),
  undo: () => undo(false),
  redo: () => undo(true),
  share: async () => {
    const f = new File([buildHTML(D(), await fontsInline())], fname('html'), {type:'text/html'});
    if (navigator.canShare?.({files:[f]})) { try { await navigator.share({files:[f], title:D().meta.title}); } catch (e) {} }
    else { download(f.name, f); toast('Condivisione non disponibile qui: file HTML scaricato'); }
  },
  // un evento per giornata: call generale → fine, inizio riprese, scene, luogo; nella lingua del foglio
  ics: async () => {
    const src = D(), sd = sheetDict(src), d = localize(src, sd), L = s => trWith(sd, s), plain = s => String(s ?? '').replace(/\*\*/g, '');
    const place = [d.where.pins.find(p => p.name)?.name, d.where.city].filter(Boolean).join(', '), s = d.safety || {};
    const sosLine = [s.sos && `${L('Emergenza')} ${s.sos}`, s.hosp && `${L('Ospedale più vicino')}: ${[s.hosp, s.addr, s.tel].filter(Boolean).join(', ')}`].filter(Boolean).join(' · '); // una riga sola: niente note libere
    const evs = d.days.flatMap((x, i) => {
      if (!isoDay(x.date)) return [];
      const shots = x.shots || [], shoot = shots.map(s => s.time).filter(Boolean).sort()[0] || x.blocks?.find(b => b.kind === 'work')?.from || '', sc = [...new Set(shots.map(s => s.scene).filter(Boolean))];
      return [{uid:`${src.pid}-${i}@cinema-callsheet`, date:x.date, from:x.start, to:x.end, summary:[d.meta.title || tr('Senza titolo'), x.label].filter(Boolean).join(' · '), location:place,
        desc:[[x.start && `${L('Call')} ${x.start}`, shoot && `${L('Inizio riprese')} ${shoot}`, x.end && `${L('Wrap')} ${x.end}`].filter(Boolean).join(' · '), sc.length ? L(`Scene ${sc.join(', ')}`) : '', plain(x.subtitle), plain(x.callNote), sosLine].filter(Boolean).join('\n')}];
    });
    if (!evs.length) return toast(tr('Nessuna giornata con la data'));
    const f = new File([ics(evs, 'Call Sheet')], fname('ics'), {type:'text/calendar'});
    if (navigator.canShare?.({files:[f]})) { try { await navigator.share({files:[f], title:src.meta.title}); } catch (e) {} } else download(f.name, f);
  },
  send: () => {
    const d = D(), rs = recipients(d), pref = localStorage.getItem('cs.pref') || '39';
    d.sent ||= {};
    const mails = rs.filter(r => r.email), done = rs.filter(r => d.sent[r.k]).length;
    const subj = `Call sheet · ${d.meta.title} · v${d.meta.version}`;
    const mailto = (to, body, bcc) => `mailto:${bcc ? '' : encodeURIComponent(to)}?${bcc ? 'bcc=' + encodeURIComponent(to) + '&' : ''}subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
    const nIss = issues(d).length;
    dialog(`<h2>Invia il foglio · v${esc(d.meta.version)}</h2>${nIss ? `<p class="warnl"><button type="button" data-bar="checks">${esc(tr(`Da controllare prima di inviare: ${nIss} →`))}</button></p>` : ''}<p class="hint">Ogni persona riceve un messaggio con le sue call e il riepilogo del foglio. Il PDF o l'HTML si allegano con «Condividi il file».</p>
      ${rs.length ? `<div class="dbtns start">${mails.length ? `<a class="btn${mails.length === rs.length ? ' pri' : ''}" data-sent="${esc(mails.map(r => r.k).join(' '))}" href="${esc(mailto(mails.map(r => r.email).join(','), waText(d), true))}">Email a tutti (${mails.length})</a>` : ''}<button type="button" data-bar="wa">Testo per il gruppo WhatsApp</button><button type="button" data-bar="share">Condividi il file</button></div>
      <p class="prog">Inviato a ${done} su ${rs.length}</p>
      <label class="pref">Prefisso per i numeri senza + <input id="pref" inputmode="numeric" value="${esc(pref)}"></label>
      <ul class="rcp">${rs.map(r => { const msg = personal(d, r), n = intl(r.tel, pref); return `<li${d.sent[r.k] ? ' class="done"' : ''}><span class="who notr"><b>${esc(r.name || r.tel || r.email)}</b><small>${esc([r.role, r.tel, r.email].filter(Boolean).join(' · '))}</small>${r.calls.length ? `<small>${esc(r.calls.join(' · '))}</small>` : ''}</span>
        <span class="go">${n ? `<a class="btn" data-sent="${esc(r.k)}" target="_blank" rel="noopener" href="https://wa.me/${n}?text=${encodeURIComponent(msg)}">WhatsApp</a><a class="btn" data-sent="${esc(r.k)}" href="sms:+${n}?&body=${encodeURIComponent(msg)}">SMS</a>` : ''}${r.email ? `<a class="btn" data-sent="${esc(r.k)}" href="${esc(mailto(r.email, msg))}">Email</a>` : ''}<i>✓</i></span></li>`; }).join('')}</ul>`
      : '<p class="warnl">Nessun telefono o email nel foglio: aggiungili nei Contatti o tra i Convocati.</p><div class="dbtns start"><button type="button" data-bar="fix" data-s="2">Contatti →</button><button type="button" data-bar="fix" data-s="6">Convocati →</button></div>'}<div class="dbtns"><button value="x">Chiudi</button></div>`);
  },
  wa: () => {
    const t = waText(D());
    dialog(`<h2>Testo per WhatsApp</h2><p class="hint">Il riepilogo del foglio da incollare nel gruppo della troupe.</p><textarea readonly rows="14">${esc(t)}</textarea>
      <div class="dbtns"><button value="x">Chiudi</button><button type="button" data-bar="copy">Copia</button><a class="pri btn" href="https://wa.me/?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">Apri WhatsApp</a></div>`);
  },
  copy: async () => { try { await navigator.clipboard.writeText($('#dlg textarea').value); toast('Copiato'); } catch (e) { $('#dlg textarea').select(); } },
  checks: () => {
    const all = issues(D());
    dialog(`<h2>Controlli</h2>${all.length ? `<p class="hint">Cose da sistemare prima di mandare il foglio. Tocca una riga per andarci.</p><ul class="iss">${all.map(([s, m]) => `<li><button type="button" data-bar="fix" data-s="${s}"><span>${esc(m)}</span><small>${esc(SCHEMA[s][0])} →</small></button></li>`).join('')}</ul>` : '<p class="ok">Tutto in ordine: il foglio è pronto.</p>'}<div class="dbtns"><button value="x">Chiudi</button></div>`);
  },
  fix: (e, a) => { $('#dlg').close(); step = Number(a.dataset.s); sessionStorage.setItem('cs.step', step); document.body.dataset.view = 'edit'; renderForm(); $('#form').scrollTop = 0; jump(); }
};
function create(title, dates, city) {
  const id = newId(), last = projects()[0]?.[0][1], d = localize(blank());
  const real = last && last.meta.title && !isEx(last, 'title', last.meta.title); // l'ultimo progetto vero, non l'esempio
  for (const k of ['producer', 'footer', 'accent', 'accent2']) if (real && !isEx(last, k, last.meta[k])) d.meta[k] = last.meta[k]; // lo studio resta quello dell'ultimo progetto
  d.meta.title = d.days[0].title = title.trim(); d.where.city = city.trim(); d.meta.lang = LANG; d.safety.sos = safe0(LANG).sos;
  const x = d.days[0], ds = [...new Set(dates.filter(Boolean))].sort();
  d.days = (ds.length ? ds : [tomorrow()]).map((dt, i) => ({...structuredClone(x), date:dt, hl:!i, label:trWith(sheetDict(d), 'Giorno ' + String(i + 1).padStart(2, '0'))})); d.pid = id; d.upd = Date.now();
  st.sheets[id] = d; use(id); save(); step = 0; go('edit');
}
$('#dlg').addEventListener('submit', e => { const f = e.target.elements; if (f.np_t) create(f.np_t.value, [...e.target.querySelectorAll('[name=np_d]')].map(i => i.value), f.np_c.value); });
// elenco incollato → convocati: ogni pezzo della riga riconosciuto da com'è fatto (email, telefono, orario, figura nota, altrimenti nome)
function pasteRows(t) {
  return String(t).split('\n').map(l => l.split(/\t|;|,/).map(x => x.trim()).filter(Boolean)).filter(c => c.length).map(cs => {
    const r = crewRow('camera', '', '', 1);
    for (const c of cs) {
      const role = ROLES.find(([n]) => [n, tr(n)].some(x => x.toLowerCase() === c.toLowerCase()));
      if (/@/.test(c)) r.email = c; else if (/^\d{1,2}[:.]\d{2}$/.test(c)) r.call = c.replace('.', ':').padStart(5, '0'); else if (/^\+?[\d\s/-]{6,}$/.test(c)) r.tel = c;
      else if (role && !r.role) { r.role = c; r.dept = role[1]; } else if (!r.who) r.who = c; else if (!r.role) r.role = c;
    }
    const m = st.mem.people[norm(r.who)];
    if (m) for (const k of ['tel', 'email', 'role', 'dept']) if (!r[k] && m[k]) r[k] = m[k];
    return r;
  });
}
// troupe del progetto (assets/troupe.js, la stessa dell'app Cinema): si scelgono le persone e diventano righe del foglio, senza doppioni per nome + telefono
const sameP = (n1, t1, n2, t2) => norm(n1).replace(/\s+/g, ' ') === norm(n2).replace(/\s+/g, ' ') && String(t1 || '').replace(/[^\d+]/g, '') === String(t2 || '').replace(/[^\d+]/g, '');
function troupeDialog(p) {
  const arr = get(D(), p), title = D().meta.title, ppl = Troupe.forProject(title).filter(x => !arr.some(r => sameP(r.who ?? r.name, r.tel, x.name, x.phone)));
  dialog(`<h2>Dalla troupe</h2>${ppl.length ? `<p class="hint">Scegli chi aggiungere. Nome, figura, telefono ed email arrivano dalla troupe del progetto nell'app Cinema.</p>
    <ul class="rcp">${ppl.map(x => `<li><label class="ck notr"><input type="checkbox" name="tp" value="${esc(x.id)}" checked> <span class="who"><b>${esc(x.name)}</b><small>${esc([x.role, x.phone].filter(Boolean).join(' · '))}</small></span></label></li>`).join('')}</ul>
    <div class="dbtns"><button value="x">Chiudi</button><button type="button" class="pri" data-bar="troupego" data-p="${p}">Aggiungi</button></div>`
    : `<p class="hint">Nessuno da aggiungere: la troupe di questo progetto è vuota o è già tutta nel foglio. Le persone si aggiungono nell'app Cinema, scheda Progetto.</p><div class="dbtns"><button value="x">Chiudi</button></div>`}`);
}
// catering: pasti del giorno e allergie dei convocati, in un testo da mandare al catering (le allergie non vanno sul foglio per tutti)
function caterText(d, x) {
  const n = x.crew.reduce((a, c) => a + (Number(c.n) || 0), 0), al = x.crew.filter(c => (c.diet || '').trim());
  return [tr(`Catering · ${d.meta.title}`), [x.label, x.date && new Date(x.date + 'T12:00').toLocaleDateString(document.documentElement.lang, {weekday:'long', day:'numeric', month:'long'})].filter(Boolean).join(' · '),
    tr(`Pasti: ${n}`), '', tr('Allergie e intolleranze:'), ...(al.length ? al.map(c => `- ${[c.who, c.role].filter(Boolean).join(', ') || '?'}: ${c.diet.trim()}`) : [tr('nessuna segnalata')])].filter(v => v !== undefined && v !== false).join('\n');
}
function caterDialog(p) {
  const x = get(D(), p.replace(/\.crew$/, '')), t = caterText(D(), x);
  dialog(`<h2>Per il catering</h2><p class="hint">Quanti pasti e chi ha allergie o intolleranze, da mandare a chi prepara da mangiare. Le allergie si scrivono in ogni convocato (o nella troupe) e non compaiono sul foglio mandato a tutti.</p><textarea readonly rows="12">${esc(t)}</textarea>
    <div class="dbtns"><button value="x">Chiudi</button><button type="button" data-bar="copy">Copia</button><a class="pri btn" href="https://wa.me/?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">WhatsApp</a></div>`);
}
function dialog(html) { const g = $('#dlg'); g.innerHTML = `<form method="dialog">${html}</form>`; if (!g.open) g.showModal(); }
// invio: chi ha un telefono o un'email nel foglio, una volta sola, con le sue call
function recipients(d) {
  useSheet(d);
  const by = new Map();
  const add = (name, role, tel, email, call) => {
    const t = String(tel || '').replace(/[^\d+]/g, ''), m = /^[^\s@<>"]+@[^\s@<>"]+$/.test(email || '') ? email.trim() : '', k = t || norm(m);
    if (!k) return;
    const r = by.get(k) || {k, name:'', role:'', tel:t, email:'', calls:[]};
    r.name ||= String(name || '').trim(); r.role ||= role || ''; r.email ||= m;
    if (call && !r.calls.includes(call)) r.calls.push(call);
    by.set(k, r);
  };
  d.contacts.forEach(c => add(c.name, c.role, c.tel, c.email));
  d.days.forEach(x => x.crew.forEach(c => { if (!/[,+&]/.test(c.who || '')) add(c.who, c.role, c.tel, c.email, `${x.label} ${c.call}`.trim()); }));
  return [...by.values()];
}
// numero per wa.me / sms: solo cifre col prefisso internazionale
const intl = (t, pref) => !t ? '' : t.startsWith('+') ? t.slice(1).replace(/\D/g, '') : t.startsWith('00') ? t.slice(2).replace(/\D/g, '') : String(pref).replace(/\D/g, '') + t.replace(/\D/g, '');
function personal(d, r) {
  const body = waText(d), first = r.name.split(/\s+/)[0];
  return [first ? T(`Ciao ${first},`) : T('Ciao,'), r.calls.length ? `${T('La tua call')}: ${r.calls.join(' · ')}` : '', '', body].filter((x, i) => x || i === 2).join('\n');
}
$('#dlg').addEventListener('click', e => { // segna chi ha ricevuto il foglio (per questa versione)
  const a = e.target.closest('[data-sent]'); if (!a) return;
  const d = D(); d.sent ||= {};
  a.dataset.sent.split(' ').forEach(k => d.sent[k] = Date.now()); save();
  setTimeout(acts.send, 300);
});
$('#dlg').addEventListener('change', e => { if (e.target.id === 'pref') { localStorage.setItem('cs.pref', e.target.value.replace(/\D/g, '') || '39'); acts.send(); } });
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
// controlli: cosa manca o non torna prima di mandare il foglio → [passaggio, messaggio]
function issues(d) {
  const out = [], add = (s, m) => out.push([s, m]);
  if (!d.meta.title.trim()) add(0, 'Manca il titolo del progetto');
  if (!d.where.pins.some(p => p.name)) add(1, 'Nessun punto sulla mappa: scrivi dove si gira');
  if (!d.contacts.some(c => c.tel)) add(2, 'Nessun telefono tra i contatti della copertina');
  if (!d.days.length) add(6, 'Nessuna giornata');
  d.days.forEach((x, i) => {
    const n = x.label || '#' + (i + 1), seen = {};
    if (!x.date) add(6, `${n}: manca la data`);
    if (x.start && x.end && mins(x.end) <= mins(x.start)) add(6, `${n}: la fine è prima dell'inizio`);
    if (!x.crew.length) add(6, `${n}: nessun convocato`);
    x.crew.forEach(c => {
      if (!c.call) add(6, `${n} · ${c.role || c.who || '?'}: manca l'orario di call`);
      if (c.who && !/[,+&]/.test(c.who) && !c.tel && !c.email) add(6, `${n} · ${c.who}: manca il telefono`);
    });
    x.blocks.forEach(b => { if (mins(b.to) <= mins(b.from)) add(6, `${n} · ${b.label || b.from}: la fascia finisce prima di iniziare`); });
    x.shots.forEach(s => {
      if (!s.time) return;
      if (mins(s.time) < mins(x.start) || mins(s.time) > mins(x.end)) add(6, `${n} · ${s.time}: inquadratura fuori dall'orario della giornata`);
      if (seen[s.time]) add(6, `${n} · ${s.time}: due inquadrature alla stessa ora`);
      seen[s.time] = 1;
    });
  });
  const STEP = {meta:0, where:1, safety:1, contacts:2, brief:3, story:4, script:5, days:6, set:7}, ex = {};
  leaves(d, (p, k, v) => { const top = p.split('.')[0], s = STEP[top]; if (s != null && d[top].show !== false && isEx(d, k, v)) ex[s] = (ex[s] || 0) + 1; });
  for (const s in ex) add(Number(s), `Testi d'esempio da sostituire: ${ex[s]}`);
  return out;
}
function badge() { const n = issues(D()).length, b = $('#chk'); b.querySelector('b').textContent = n || '✓'; b.classList.toggle('warn', n > 0); }
// riepilogo in testo semplice per WhatsApp, nella lingua del foglio
function waText(d) {
  useSheet(d);
  const v = Number(d.meta.version) || 1, L = [`*${d.meta.title}* · v${v}${v > 1 ? ' · ' + T('AGGIORNATO') : ''}`, d.meta.subtitle].filter(Boolean);
  d.days.forEach(x => {
    L.push('', `*${x.label} · ${day(x.date, {weekday:'long', day:'numeric', month:'long'})}*`, `${x.start} – ${x.end}${x.callNote ? ' · ' + x.callNote : ''}`);
    const by = {};
    x.crew.forEach(c => (by[c.call || '—'] ||= []).push(c.who && !/[,+&]/.test(c.who) ? `${c.role} (${c.who})` : c.role || c.who));
    Object.keys(by).sort((a, b) => mins(a) - mins(b)).forEach(t => L.push(`${t} · ${by[t].join(', ')}`));
  });
  if (d.where.pins.length) L.push('', `*${T('Dove')} · ${d.where.city}*`, ...d.where.pins.map(p => `${p.letter} · ${p.label}: ${p.name}\n${p.url || maps(p.name + ' ' + d.where.city)}`));
  const cs = d.contacts.filter(c => c.name || c.tel);
  if (cs.length) L.push('', `*${T('Contatti')}*`, ...cs.map(c => [c.role, c.name, c.tel].filter(Boolean).join(' · ')));
  const sf = sosRows(d.safety, T, x => x.replace(/\*\*/g, '')), s = d.safety || {};
  if (sf.length) L.push('', `*${T('Emergenza e sicurezza')}*`, ...sf.map(([k, v]) => `${k}: ${v}`), ...(s.hosp || s.addr ? [s.url || maps([s.hosp, s.addr].filter(Boolean).join(' '))] : []));
  return L.join('\n').trim();
}
document.addEventListener('click', e => { if (!e.target.closest('details.more')) $('details.more')?.removeAttribute('open'); }); // «Altro» si chiude toccando fuori
document.addEventListener('click', e => { const a = e.target.closest('[data-bar]'); if (a && a.tagName !== 'SELECT') { a.closest('details.more')?.removeAttribute('open'); acts[a.dataset.bar](e, a); } });
$('#lang').addEventListener('change', acts.lang);
document.addEventListener('keydown', e => { // ⌘Z / ⌘⇧Z fuori dai campi (dentro un campo vale l'annulla del campo)
  if (document.body.dataset.screen !== 'edit' || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || e.target.closest('input,textarea,select,dialog')) return;
  e.preventDefault(); undo(e.shiftKey);
});
$('#sheets').addEventListener('change', acts.sheets);
// importa un foglio (JSON) come nuovo progetto, oppure ripristina un backup completo
$('#impf').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app === 'callsheet' && d.sheets) {
      let n = 0;
      for (const [id, x] of Object.entries(d.sheets)) { if (!x?.meta || !Array.isArray(x.days)) continue; fix(x); x.pid ||= id; x.upd ||= Date.now(); st.sheets[id] = x; n++; }
      for (const k of ['people', 'places']) Object.assign(st.mem[k], d.mem?.[k] || {});
      save(); go('home'); toast(`Backup ripristinato: ${n} fogli e la memoria`);
      return;
    }
    if (!d.meta || !Array.isArray(d.days)) throw 0;
    fix(d);
    const id = newId(); d.pid = id; d.upd = Date.now(); st.sheets[id] = d; use(id); learn(d); save(); go('edit');
  } catch (err) { alert(tr('File non valido: serve un JSON o un backup esportato da Call Sheet.')); }
});

document.body.insertAdjacentHTML('beforeend', '<datalist id="roles"></datalist><datalist id="people"></datalist><datalist id="places"></datalist>');
$('#lang').innerHTML = LANGS.map(([k, l]) => `<option value="${k}" lang="${k}">${l}</option>`).join('');
setLang(localStorage.getItem('cinema-lang') || localStorage.getItem('cs.lang') || autoLang());
if (!Object.keys(st.mem.people).length) Object.values(st.sheets).forEach(learn);
fetch('sheet.css').then(r => r.text()).then(t => { CSS = t; go(sessionStorage.getItem('cs.screen') || 'home'); hbtn();
  // un'altra scheda ha scritto questi progetti, o qui è cambiato il titolo: vedi ../assets/progetti.js
  Progetti.sync('callsheet', s => { const cur = st.cur; st = s?.sheets ? s : {sheets:{}}; Object.values(st.sheets).forEach(fix); for (const [id, d] of Object.entries(st.sheets)) d.pid ||= id; st.mem ||= {people:{}, places:{}}; const gone = !st.sheets[cur]; use(gone ? Object.keys(st.sheets)[0] : cur); if ($('#dlg').open) $('#dlg').close(); hbtn(); go(gone ? 'home' : document.body.dataset.screen); }, () => D() && [D().pid, D().meta.title],
    (from, to) => { versions(D().pid).forEach(([, d]) => { if (norm(d.meta.title) === norm(from)) d.meta.title = to; }); save(); });
  fromHub(same => { const g = projects().find(v => same(v[0][1].meta.title)); if (g) { use(g[0][0]); step = 0; save(); go('edit'); } return g; }, t => { go('home'); acts.newp(); $('#np_t').value = t; }); });
// progetto scelto nella home di Cinema (?progetto=Titolo): apre quello con lo stesso titolo; se manca, propone di crearlo col titolo già scritto.
// Il progetto d'esempio di Cinema invece si costruisce da solo, prendendo i dati dalle altre app come farebbe chi lo usa
function fromHub(openIt, create, demo) {
  const t = new URLSearchParams(location.search).get('progetto'), n = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t?.trim()) return; history.replaceState(history.state, '', location.pathname);
  const same = x => n(x) === n(t);
  if (!openIt(same)) (demo && same('Esempio · I pomodori della nonna') ? demo : create)(t.trim(), same);
}
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// self-check: il foglio d'esempio produce tutte le pagine e il totale persone corretto
console.assert((() => { const h = buildHTML(example(), ''); return (h.match(/class="pg/g) || []).length === 6 && h.includes('11 convocati') && h.includes('3 inquadrature') && h.includes('sc-c') && h.includes('8 troupe + 2 cast + 1 agenzia'); })(), 'callsheet self-check failed');
console.assert((([r]) => r.role === 'Gaffer' && r.dept === 'elettricisti' && r.who === 'Marco Bianchi' && r.tel === '333 1234567' && r.call === '07:30')(pasteRows('Marco Bianchi; Gaffer; 333 1234567; 7.30')), 'callsheet paste self-check failed');
console.assert(mapsName('https://www.google.com/maps/place/Trattoria+da+Mario,+Via+Roma+1,+Parma/@44.8,10.3,17z') === 'Trattoria da Mario, Via Roma 1, Parma' && mapsName('https://maps.app.goo.gl/abc') === '', 'callsheet maps self-check failed');
// nuovo progetto: solo copertina e giornata, nessun testo d'esempio; l'esempio invece li ha
console.assert((buildHTML(blank(), '').match(/class="pg/g) || []).length === 2 && !issues(blank()).some(([, m]) => m.startsWith('Testi')) && issues(example()).some(([, m]) => m.startsWith('Testi')), 'callsheet blank self-check failed');
// sicurezza: l'esempio mostra il riquadro, un foglio vecchio prende solo il 112 (nessun ospedale d'esempio), un blocco vuoto non si vede
console.assert(buildHTML(example(), '').includes('class="sos"') && fix({meta:{}, days:[]}).safety.hosp === '' && fix({meta:{lang:'zh'}, days:[]}).safety.sos === '120' && sosBox({}) === '' && tables(example()).at(-1).rows.length === 5, 'callsheet safety self-check failed');
// export: il foglio d'esempio dà 2 giornate, 20 convocati con il numero di persone come numero, 3 inquadrature; un foglio vuoto non si rompe
console.assert((() => { const t = tables(example()), e = tables(fix({days:[]})); return t[0].rows.length === 3 && t[2].rows.length === 21 && t[2].rows.at(-1)[7] === 1 && t[3].rows.length === 4 && t[7].rows.length === 7 && !t[7].rows.some(r => r.join().includes('**')) && e[0].rows.length === 1 && e[2].rows.length === 1; })(), 'callsheet export self-check failed');
