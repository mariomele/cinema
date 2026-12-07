// barra delle app sul telefono: una riga sola con Cinema, titolo, annulla e menu «⋯»; l'azione principale sotto a tutta larghezza;
// le azioni secondarie e la lingua vanno nel menu (gli elementi si spostano, non si copiano: id e clic delle app restano validi)
(() => {
  const bar = document.querySelector('header.bar'); if (!bar) return;
  const mq = matchMedia('(max-width:700px)');
  const LBL = {it: 'Altre azioni', en: 'More actions', es: 'Más acciones', fr: "Plus d'actions", de: 'Weitere Aktionen', pt: 'Mais ações', zh: '更多操作'};
  const st = document.createElement('style');
  st.textContent = `.barmore{position:relative;order:3;margin-left:auto}
.barmore>summary{list-style:none;width:44px;height:44px;padding:0;background:none;display:grid;place-items:center;border-radius:999px;border:1px solid var(--line);cursor:pointer;color:var(--ink)}
.barmore>summary::-webkit-details-marker{display:none}
.barmore[open]>summary{background:var(--s1)}
.barmenu{position:absolute;right:0;top:50px;z-index:30;min-width:210px;display:flex;flex-direction:column;gap:4px;padding:8px;border-radius:14px;background:var(--s1);border:1px solid var(--line);box-shadow:0 14px 36px #000a}
.barmenu .btns{display:flex;flex-direction:column;gap:4px;margin:0}
.barmenu .btns:empty{display:none!important}
.barmenu button{width:100%;text-align:left;justify-content:flex-start;min-height:44px}
.barmenu .lng{width:100%;min-height:44px;margin-top:4px}
@media (max-width:700px){
  .bar{flex-wrap:wrap;row-gap:10px}
  .bar>.home{order:0}
  .bar>span{order:4;flex:1 0 100%}.bar>span select{width:100%;max-width:none}
  .bar>h1{order:1;flex:1 1 0;min-width:0;max-width:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bar>.btns:not(:has(details)){display:contents}
  .bar>.btns>#undo,.bar>.btns>.undo,.bar>.btns>.hist{order:2}
  .bar>.btns>.pri{order:4;flex:1 0 100%;justify-content:center;min-height:44px}
}`;
  document.head.append(st);
  const menu = document.createElement('details'); menu.className = 'barmore';
  menu.innerHTML = '<summary><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></summary><div class="barmenu"></div>';
  const box = menu.lastChild, moved = [];
  const label = () => menu.firstChild.setAttribute('aria-label', LBL[document.documentElement.lang] || LBL.en);
  // per ogni gruppo di pulsanti (visibile solo in una schermata) un gemello nel menu con lo stesso data-on
  bar.querySelectorAll(':scope>.btns').forEach(g => {
    if (g.querySelector('details')) return; // Call Sheet: il gruppo del foglio ha già il suo menu
    const twin = document.createElement('div'); twin.className = 'btns'; if (g.dataset.on) twin.dataset.on = g.dataset.on; box.append(twin);
    [...g.children].filter(b => !b.matches('.pri,#undo,.undo,.hist')).forEach(b => moved.push([b, twin]));
  });
  const lang = bar.querySelector('#lang'); if (lang) moved.push([lang, box]);
  const marks = moved.map(([el]) => { const c = document.createComment(''); el.before(c); return c; });
  const place = () => {
    const m = mq.matches; menu.hidden = !m; menu.open = false;
    moved.forEach(([el, to], i) => m ? to.append(el) : marks[i].after(el));
  };
  bar.append(menu); place(); label();
  mq.addEventListener('change', place);
  new MutationObserver(label).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  // chiudi dopo un'azione, toccando fuori o con Esc
  box.addEventListener('click', e => { if (e.target.closest('button')) setTimeout(() => { menu.open = false; }); });
  addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.firstChild.focus(); } });
})();
