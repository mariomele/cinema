'use strict';
// Call Sheet: editor a moduli + anteprima. Dati nel localStorage, un oggetto per foglio.
const KEY = 'callsheet.v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const url = u => /^https?:\/\//i.test(u || '') ? esc(u) : '';
const col = (c, d) => /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : d;
const maps = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);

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

const day = (iso, opt) => { const d = new Date((iso || '2026-01-01') + 'T12:00'); return isNaN(d) ? '' : d.toLocaleDateString('it-IT', opt).toUpperCase().replace(/\./g, ''); };
const mins = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };

// ---------- modello vuoto / esempio ----------
const crewRow = (dept, role, call, n = 1, who = '') => ({dept, role, who, tel:'', email:'', call, n});
function example() {
  const crew = c => [crewRow('regia','Regia',c), crewRow('camera','Direttore della fotografia',c), crewRow('camera','Operatore camera',c), crewRow('camera','1° Assistente operatore',c),
    crewRow('elettricisti','Gaffer',c), crewRow('macchinisti','Macchinista',c), crewRow('produzione','1st AD',c), crewRow('scenografia','Scenografa',c),
    crewRow('cast','Cast',c,2,'Attore 1, Attore 2'), crewRow('agenzia','Agenzia',c,1)];
  return {
    meta:{producer:'NOOR.STUDIO', header:'Call sheet · Spot TV 30"', kicker:'Spot TV 30" · Call sheet', title:'Titolo progetto', subtitle:'Produzione NOOR · Agenzia …', footer:'NOOR · indirizzo · email', version:1, accent:'#e8513a', accent2:'#f4a53a'},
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
      logCards:[{title:'Alloggio', text:'Hotel … · notti …', dark:false}], pins:[{letter:'H', label:'Alloggio', name:'Hotel …', url:''}]}
  };
}

// ---------- schema dell'editor ----------
const tel = t => esc(String(t || '').replace(/[^\d+]/g, ''));
const contact = c => [c.tel && `<a href="tel:${tel(c.tel)}">${esc(c.tel)}</a>`, c.email && /^[^\s@<>"]+@[^\s@<>"]+$/.test(c.email) && `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`].filter(Boolean).join(' · ');
const NOTE = [['title','Titolo'], ['text','Testo (**grassetto**)','area'], ['dark','Card scura','check']];
const PIN = [['letter','Lettera'], ['label','Etichetta'], ['name','Nome / indirizzo','place'], ['url','Link Google Maps (vuoto = cerca il nome)']];
const SCHEMA = [
  ['Intestazione', [['meta.title','Titolo'], ['meta.kicker','Sopratitolo copertina'], ['meta.subtitle','Sottotitolo'], ['meta.producer','Logo produzione (il primo «.» prende il colore)'],
    ['meta.header','Testata delle pagine'], ['meta.footer','Piè di copertina'], ['meta.version','Versione','num'], ['meta.accent','Colore 1','color'], ['meta.accent2','Colore 2','color']]],
  ['Dove', [['where.city','Località'], ['where.pins','Punti','list',PIN,{letter:'C',label:'',name:'',url:''},'name']]],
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
    ['crew','Convocati','list',[['dept','Reparto','sel',Object.fromEntries(Object.entries(DEPTS).map(([k,v]) => [k,v[0]]))],['role','Figura','role'],['who','Nome e cognome','person'],['tel','Telefono','tel'],['email','Email','email'],['call','Call','time'],['n','Persone','num']],crewRow('camera','','09:00'),'role'],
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
  catch (e) { alert('Memoria del browser piena: riduci o togli la foto, oppure esporta il JSON.'); }
}
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
function set(o, p, v) { const ks = p.split('.'), last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; }

// ---------- foglio ----------
const logo = p => { const s = esc(p), i = s.indexOf('.'); return `<span class="logo">${i < 0 ? s : s.slice(0, i) + '<i>.</i>' + s.slice(i + 1)}</span>`; };
const card = n => `<div class="card${n.dark ? ' dk' : ''}">${n.title ? `<p class="lbl">${esc(n.title)}</p>` : ''}<p>${md(n.text)}</p></div>`;
const pin = (p, city) => `<a class="pin" href="${url(p.url) || esc(maps(p.name + ' ' + (city || '')))}"><span class="l">${esc(p.letter)}</span><span><span class="k">${esc(p.label)}</span><span class="n" style="display:block">${esc(p.name)}</span><span class="go">Apri in Google Maps ↗</span></span></a>`;
const hours = x => `${esc(x.start)} – ${esc(x.end)}`;

function cover(d) {
  return {dark:true, h:`<div class="hero"><p class="lbl kick">${esc(d.meta.kicker)}</p><h1>${esc(d.meta.title)}</h1><p class="sub">${esc(d.meta.subtitle)}</p>
  <div class="dcards">${d.days.map(x => `<div class="dc${x.hl ? ' hl' : ''}"><p class="lbl">${esc(x.label)}</p><p class="dd">${day(x.date,{weekday:'short',day:'numeric',month:'short'}).replace(',', '')}</p><p class="hh">${hours(x)}</p><p class="ds">${esc(x.tag)}</p></div>`).join('')}</div></div>
  <div class="sec"><p class="lbl">Dove</p><h2>${esc(d.where.city)}</h2>${d.where.pins.map(p => pin(p, d.where.city)).join('')}</div>
  ${d.brief.length ? `<div class="sec"><p class="lbl">In breve</p><div class="brief">${d.brief.map(b => `<div><b>${esc(b.k)}</b>${md(b.v)}</div>`).join('')}</div></div>` : ''}
  ${d.contacts?.length ? `<div class="sec"><p class="lbl">Contatti</p><div class="brief">${d.contacts.map(c => `<div><b>${esc(c.role)}</b>${esc(c.name)}${contact(c) ? `<span class="ctc">${contact(c)}</span>` : ''}</div>`).join('')}</div></div>` : ''}
  <p class="ft">${esc(d.meta.footer)}</p>`};
}

function story(d) {
  const s = d.story;
  return {h:`<div class="hero or"><p class="lbl kick">${esc(s.kicker)}</p><h1>${esc(s.title)}</h1></div><div class="body">
  ${s.setting ? `<p class="lbl">Dove e come</p><p>${md(s.setting)}</p>` : ''}
  ${s.beats.length ? `<p class="lbl">Come si svolge</p><ul class="beats">${s.beats.map((b, i) => `<li><span class="i">${i + 1}</span><span><b>${esc(b.title)}</b> ${md(b.text)}</span></li>`).join('')}</ul>` : ''}
  ${s.characters.length ? `<p class="lbl">Personaggi</p>${s.characters.map(c => card({title:c.name + (c.role ? ' · ' + c.role : ''), text:c.text, dark:c.hl})).join('')}` : ''}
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
  return `<p class="lbl">Shot list · ${sh.length} inquadrature · orari previsti</p><ul class="shots">${sh.map(s => `<li><span class="tm">${esc(s.time)}</span><span class="sh"><span class="tg">${s.scene ? 'Sc. ' + esc(s.scene) : ''}${s.shot ? ' · ' + esc(s.shot) : ''}${s.type ? ` <em>${esc(s.type)}</em>` : ''}</span>${md(s.desc)}${s.cast || s.notes ? `<small>${[esc(s.cast), esc(s.notes)].filter(Boolean).join(' · ')}</small>` : ''}</span></li>`).join('')}</ul>`;
}
function timeline(x) {
  const all = [x.start, x.end, ...x.blocks.flatMap(b => [b.from, b.to])].map(mins);
  const lo = Math.min(7, Math.floor(Math.min(...all) / 60)), hi = Math.max(20, Math.ceil(Math.max(...all) / 60)), span = (hi - lo) * 60;
  const pos = t => ((mins(t) - lo * 60) / span * 100).toFixed(2) + '%';
  let h = '';
  for (let i = lo; i <= hi; i++) h += `<span class="tk" style="left:${((i - lo) / (hi - lo) * 100).toFixed(2)}%"><span>${String(i).padStart(2, '0')}</span></span>`;
  h += x.blocks.map(b => `<span class="bk ${KINDS[b.kind] ? b.kind : 'work'}" style="left:${pos(b.from)};width:calc(${pos(b.to)} - ${pos(b.from)})">${esc(b.label)}</span>`).join('');
  return `<div class="tl">${h}</div>`;
}

function dayPage(x, i) {
  const n = g => x.crew.filter(g).reduce((a, c) => a + (Number(c.n) || 0), 0);
  const cast = n(c => c.dept === 'cast'), ag = n(c => c.dept === 'agenzia'), tot = n(() => true), troupe = tot - cast - ag;
  const parts = [troupe && `${troupe} troupe`, cast && `${cast} cast`, ag && `${ag} agenzia`].filter(Boolean).join(' + ');
  const num = String(i + 1).padStart(2, '0');
  return {h:`<div class="hero"><div class="dn"><span class="num">${num}</span><span class="lbl">${esc(x.label)}<br><span>${day(x.date,{weekday:'long'})}</span></span></div>
  <h1 class="date">${day(x.date,{day:'numeric',month:'long',year:'numeric'})}</h1><p class="t2">${esc(x.title)}</p><p class="sub">${esc(x.subtitle)}</p>
  <div class="hours"><p class="lbl">Giornata lavorativa</p><p class="big">${hours(x)}</p><p class="sub">${esc(x.callNote)}</p></div>${x.blocks.length ? timeline(x) : ''}</div>
  <div class="body">${shotList(x)}<p class="lbl">Reparto · ruolo · call</p><ul class="crew">${x.crew.map(c => `<li><span class="d" style="background:${(DEPTS[c.dept] || DEPTS.cast)[1]}"></span><span class="r">${esc(c.role)}${c.who || contact(c) ? `<small>${[esc(c.who), contact(c)].filter(Boolean).join(' · ')}</small>` : ''}</span><span class="c">${esc(c.call)}</span></li>`).join('')}</ul>
  ${card({title:'Totale persone', text:`**${tot} convocati** · ${parts}${x.totalNote ? '\n' + x.totalNote : ''}`})}${x.notes.map(card).join('')}</div>`};
}

function setPage(d) {
  const s = d.set, first = d.where.pins[0];
  return {h:`<div class="hero or"><p class="lbl kick">${esc(s.kicker)}</p><h1>${esc(s.title)}</h1></div><div class="body">
  ${s.photo ? `<p class="lbl">La location</p><figure><img src="${s.photo.startsWith('data:image/') ? s.photo : ''}" alt=""><figcaption>${esc(s.caption)}</figcaption></figure>` : ''}
  ${s.cards.map(card).join('')}
  ${d.where.pins.length ? `<p class="lbl">Come trovarci</p>${d.where.pins.map(p => pin(p, d.where.city)).join('')}<a class="dir" href="https://www.google.com/maps/dir/?api=1&amp;destination=${esc(encodeURIComponent(first.name + ' ' + d.where.city))}">Indicazioni per ${esc(first.label.toLowerCase() || first.name)} ↗</a>` : ''}
  ${s.clientTitle || s.clientText ? `<p class="lbl">${esc(s.clientTitle)}</p><p>${md(s.clientText)}</p>` : ''}
  ${s.links.length ? `<div class="links">${s.links.map(l => `<a href="${url(l.url)}"><span>${esc(l.label)}<small>${esc(l.sub)}</small></span><i>↗</i></a>`).join('')}</div>` : ''}
  ${s.logCards.length || s.pins.length ? `<p class="lbl">Logistica</p>${s.logCards.map(card).join('')}${s.pins.map(p => pin(p, d.where.city)).join('')}` : ''}</div>`};
}

let CSS = '';
function buildHTML(d, fonts) {
  const pages = [{...cover(d), k:'cover'}];
  if (d.story.show) pages.push({...story(d), k:'story'});
  if (d.script?.show && d.script.text) pages.push({...scriptPage(d), k:'script'});
  d.days.forEach((x, i) => pages.push({...dayPage(x, i), k:'day'}));
  if (d.set.show) pages.push({...setPage(d), k:'set'});
  const body = pages.map((p, i) => `<section class="pg${p.dark ? ' dark' : ''}" data-k="${p.k}"><header class="tp">${logo(d.meta.producer)}<span>${esc(d.meta.header)} · ${i + 1}/${pages.length}</span></header>${p.h}</section>`).join('\n');
  return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.meta.title)} – Call Sheet</title>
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
      const ip = p + '.' + i, sum = esc(it[titleKey] || '') || `#${i + 1}`;
      const inner = a.map(sf => field(sf, ip)).join('');
      return `<details data-o="${ip}"${open.has(ip) ? ' open' : ''}><summary><span>${sum}</span><span class="ops"><button data-act="up" data-p="${p}" data-i="${i}" title="Sposta su" aria-label="Sposta su">↑</button><button data-act="dup" data-p="${p}" data-i="${i}" title="Duplica" aria-label="Duplica">⧉</button><button data-act="del" data-p="${p}" data-i="${i}" title="Elimina" aria-label="Elimina">✕</button></span></summary><div class="in">${inner}</div></details>`;
    }).join('');
    return `<fieldset class="list"><legend>${esc(label)}</legend>${items}<button class="add" data-act="add" data-p="${p}">+ Aggiungi</button></fieldset>`;
  }
  const id = 'f_' + p.replace(/\./g, '_');
  if (t === 'check') return `<label class="ck"><input type="checkbox" data-p="${p}" ${v ? 'checked' : ''}> ${esc(label)}</label>`;
  if (t === 'script') return `<label for="${id}">${esc(label)}</label><textarea id="${id}" data-p="${p}" rows="16" class="mono">${esc(v)}</textarea>`;
  if (t === 'area') return `<label for="${id}">${esc(label)}</label><textarea id="${id}" data-p="${p}" rows="3">${esc(v)}</textarea>`;
  if (t === 'sel') return `<label for="${id}">${esc(label)}</label><select id="${id}" data-p="${p}">${Object.entries(a).map(([o, n]) => `<option value="${o}"${o === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  if (t === 'img') return `<label for="${id}">${esc(label)}</label><div class="img">${v ? `<img src="${esc(v)}" alt=""><button data-act="noimg" data-p="${p}">Togli foto</button>` : ''}<input id="${id}" type="file" accept="image/*" data-img="${p}"></div>`;
  const type = {num:'number', color:'color', date:'date', time:'time', tel:'tel', email:'email'}[t] || 'text';
  return `<label for="${id}">${esc(label)}</label><input id="${id}" type="${type}" data-p="${p}" value="${esc(v ?? '')}"${t === 'num' ? ' data-num' : ''}${LISTS[t] ? ` list="${LISTS[t]}" autocomplete="off"` : ''}>`;
}

const LISTS = {role:'roles', person:'people', place:'places'};
let step = Math.min(Number(sessionStorage.getItem('cs.step')) || 0, SCHEMA.length - 1);
const STEP_PAGE = ['cover', 'cover', 'cover', 'cover', 'story', 'script', 'day', 'set'];
function jump() { const d = $('#prev').contentDocument, el = d?.querySelector(`[data-k="${STEP_PAGE[step]}"]`) || d?.querySelector('.pg'); if (el) $('#prev').contentWindow.scrollTo({top:el.offsetTop, behavior:'smooth'}); }
function renderForm() {
  const sc = $('#form').scrollTop;
  const n = SCHEMA.length, [g, fs] = SCHEMA[step];
  $('#form').innerHTML = `<nav class="steps" aria-label="Passaggi">${SCHEMA.map(([t], i) => `<button data-step="${i}"${i === step ? ' aria-current="step"' : ''}><span>${i + 1}</span>${esc(t)}</button>`).join('')}</nav>
  <section><h2>${step + 1}. ${esc(g)}</h2>${fs.map(f => field(f)).join('')}</section>
  <div class="stepnav"><button data-step="${step - 1}"${step ? '' : ' disabled'}>← Indietro</button><span>${step + 1} / ${n}</span>${step < n - 1 ? `<button class="pri" data-step="${step + 1}">Avanti: ${esc(SCHEMA[step + 1][0])} →</button>` : `<button class="pri" data-bar="pdf">Crea PDF</button>`}</div>`;
  $('#form').scrollTop = sc;
  $('#sheets').innerHTML = versions(D().pid).map(([id, d]) => `<option value="${id}"${id === st.cur ? ' selected' : ''}>v${esc(d.meta.version)} · ${when(d.upd)}</option>`).join('');
  $('#ttl').textContent = D().meta.title || 'Senza titolo';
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
const changed = (form) => { D().upd = Date.now(); save(); if (form) renderForm(); renderPreview(); };

$('#form').addEventListener('input', e => {
  const el = e.target, p = el.dataset.p;
  if (!p) return;
  set(D(), p, el.type === 'checkbox' ? el.checked : el.dataset.num !== undefined ? Number(el.value) : el.value);
  const hit = p.endsWith('.role') && p.includes('.crew.') && ROLES.find(([n]) => n.toLowerCase() === el.value.trim().toLowerCase());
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
  if (b.dataset.act === 'add') { arr.push(structuredClone(listDefault(p))); open.add(p + '.' + (arr.length - 1)); }
  if (b.dataset.act === 'del' && confirm('Eliminare questa voce?')) arr.splice(i, 1);
  if (b.dataset.act === 'dup') arr.splice(i + 1, 0, structuredClone(arr[i]));
  if (b.dataset.act === 'up' && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
  if (b.dataset.act === 'noimg') set(D(), p, '');
  changed(true);
});
// memoria: impara persone e luoghi dai fogli, li ripropone mentre scrivi
const norm = v => String(v || '').trim().toLowerCase();
function remember(o, k, v) {
  if (!norm(k)) return;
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
  if (hit?.[0] === 'days') { const last = D().days.at(-1); return last ? {...structuredClone(last), label:'Giorno ' + String(D().days.length + 1).padStart(2, '0')} : example().days[0]; }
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
    set(D(), p, c.toDataURL('image/jpeg', .8)); URL.revokeObjectURL(img.src); changed(true);
  };
  img.src = URL.createObjectURL(f);
});

// ---------- progetti ----------
const fname = (ext) => `CallSheet_${(D().meta.title || 'progetto').replace(/[^\w]+/g, '_')}_v${D().meta.version || 1}.${ext}`;
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const when = t => t ? new Date(t).toLocaleString('it-IT', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'}) : '';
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
  $('#ttl').textContent = s === 'mem' ? 'Memoria' : 'Call Sheet';
  if (s === 'edit') { renderForm(); renderPreview(); } else if (s === 'home') renderHome(); else renderMem();
}
function renderHome() {
  const q = norm($('#homeq').value), list = projects().filter(([[, d]]) => !q || norm(d.meta.title + ' ' + d.where.city + ' ' + d.meta.subtitle).includes(q));
  const span = d => { const ds = d.days.map(x => x.date).filter(Boolean).sort(); return ds.length ? [ds[0], ds.at(-1)].filter((v, i, a) => a.indexOf(v) === i).map(x => day(x, {day:'numeric', month:'short'})).join(' → ') : ''; };
  $('#plist').innerHTML = list.map(v => { const [id, d] = v[0]; return `<article class="proj">
    <button class="open" data-open="${id}"><span class="ver">${v.length} ${v.length > 1 ? 'versioni' : 'versione'} · ultima v${esc(d.meta.version)}</span><h3>${esc(d.meta.title || 'Senza titolo')}</h3>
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
  if (o) { st.cur = o.dataset.open; open.clear(); step = 0; save(); go('edit'); }
  if (!b) return;
  const d = st.sheets[b.dataset.id], all = versions(d.pid);
  if (b.dataset.pact === 'dup') { const c = structuredClone(d), id = newId(); c.pid = id; c.meta.title += ' (copia)'; c.meta.version = 1; c.upd = Date.now(); st.sheets[id] = c; }
  if (b.dataset.pact === 'del') {
    if (!confirm(`Eliminare il progetto «${d.meta.title}» e ${all.length > 1 ? `le sue ${all.length} versioni` : 'la sua versione'}? Non si può annullare: se ti serve, fai prima un Backup.`)) return;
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
  if (b && confirm('Togliere questa voce dalla memoria? I fogli già fatti non cambiano.')) { delete st.mem[b.dataset.mdel][b.dataset.k]; save(); renderMem(); }
});

const acts = {
  back: () => document.body.dataset.screen === 'home' ? location.href = '../' : go('home'),
  newp: () => { const id = newId(), d = example(); d.pid = id; d.upd = Date.now(); st.sheets[id] = d; st.cur = id; save(); open.clear(); step = 0; go('edit'); },
  mem: () => go('mem'),
  addp: () => { const n = prompt('Nome e cognome'); if (norm(n)) { remember(st.mem.people, n, {who:n.trim()}); save(); renderMem(); } },
  addl: () => { const n = prompt('Nome o indirizzo del luogo'); if (norm(n)) { remember(st.mem.places, n, {name:n.trim()}); save(); renderMem(); } },
  backup: () => download(`CallSheet_backup_${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify({app:'callsheet', v:1, sheets:st.sheets, mem:st.mem})], {type:'application/json'})),
  sheets: () => { st.cur = $('#sheets').value; open.clear(); save(); renderForm(); renderPreview(); },
  dup: () => { const id = newId(), c = structuredClone(D()); c.meta.version = Math.max(...versions(c.pid).map(([, d]) => Number(d.meta.version) || 1)) + 1; st.sheets[id] = c; st.cur = id; changed(true); },
  del: () => {
    if (!confirm(`Eliminare la versione v${D().meta.version} di «${D().meta.title}»? Non si può annullare.`)) return;
    const pid = D().pid; delete st.sheets[st.cur];
    const rest = versions(pid);
    if (rest.length) { st.cur = rest[0][0]; save(); renderForm(); renderPreview(); } else { save(); go('home'); }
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
  imp: () => $('#impf').click(),
  tab: e => document.body.dataset.view = e.target.dataset.v
};
document.addEventListener('click', e => { const a = e.target.closest('[data-bar]'); if (a) acts[a.dataset.bar](e); });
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
      save(); go('home'); alert(`Backup ripristinato: ${n} fogli e la memoria.`);
      return;
    }
    if (!d.meta || !Array.isArray(d.days)) throw 0;
    fix(d);
    const id = newId(); d.pid = id; d.upd = Date.now(); st.sheets[id] = d; st.cur = id; learn(d); save(); go('edit');
  } catch (err) { alert('File non valido: serve un JSON o un backup esportato da Call Sheet.'); }
});

document.body.insertAdjacentHTML('beforeend', `<datalist id="roles">${ROLES.map(([n]) => `<option value="${esc(n)}">`).join('')}</datalist><datalist id="people"></datalist><datalist id="places"></datalist>`);
if (!Object.keys(st.mem.people).length) Object.values(st.sheets).forEach(learn);
fetch('sheet.css').then(r => r.text()).then(t => { CSS = t; go(sessionStorage.getItem('cs.screen') || 'home'); });

// self-check: il foglio d'esempio produce tutte le pagine e il totale persone corretto
console.assert((() => { const h = buildHTML(example(), ''); return (h.match(/class="pg/g) || []).length === 6 && h.includes('11 convocati') && h.includes('3 inquadrature') && h.includes('sc-c') && h.includes('8 troupe + 2 cast + 1 agenzia'); })(), 'callsheet self-check failed');
