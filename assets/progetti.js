// Progetti condivisi fra le app Cinema. Tutte le app stanno sulla stessa origine, quindi leggono lo stesso localStorage:
// qui c'è l'elenco unico dei progetti ('cinema.progetti.v1'). Ogni app tiene ancora i suoi dati; per ora l'elenco
// riconosce un progetto nelle app dal titolo (stesso titolo, maiuscole e accenti a parte).
(() => {
  const KEY = 'cinema.progetti.v1';
  // [cartella dell'app, chiave in localStorage, come estrarre i titoli dei suoi progetti]
  const objTitles = (s, f = 'projects') => Object.values(s?.[f] || {}).map(p => p?.title);
  const SOURCES = [
    ['spoglio', 'spoglio.v1', s => objTitles(s)],
    ['budget', 'budget.v1', s => objTitles(s)],
    ['location', 'location.v1', s => objTitles(s)],
    ['shotlist', 'shotlist.v1', s => objTitles(s)],
    ['callsheet', 'callsheet.v1', s => Object.values(s?.sheets || {}).map(d => d?.meta?.title)],
    ['supervisor', 'ciak.v1', s => (Array.isArray(s?.projects) ? s.projects : []).map(p => p?.title)],
    ['camera', 'camera.v1', s => objTitles(s)],
    ['sound', 'sound.v1', s => (Array.isArray(s?.projects) ? s.projects : []).map(p => p?.title)],
    ['continuity', 'continuity.v1', s => objTitles(s)],
    ['marker', 'marker.v1', s => objTitles(s, 'sessions')],
    ['report', 'report.v1', s => objTitles(s)],
  ];
  // titoli che le app danno da sole a un progetto senza nome: non indicano un progetto vero
  const PLACEHOLDER = new Set(['', 'senza titolo', 'nuovo progetto', 'continuity', 'untitled']);
  const norm = t => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const json = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

  const load = () => { const s = json(KEY); return s && Array.isArray(s.projects) ? s : {v: 1, cur: null, projects: []}; };
  const store = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const clean = o => ({title: String(o.title ?? '').trim(), prod: String(o.prod ?? '').trim(), start: String(o.start ?? ''), end: String(o.end ?? '')});

  // per ogni titolo trovato nelle app: in quali app compare
  function scan() {
    const by = new Map();
    for (const [app, key, titles] of SOURCES) {
      const s = json(key); if (!s) continue;
      for (const t of new Set(titles(s).map(x => String(x ?? '').trim()))) {
        const n = norm(t); if (PLACEHOLDER.has(n)) continue;
        if (!by.has(n)) by.set(n, {title: t, apps: []});
        const e = by.get(n); if (!e.apps.includes(app)) e.apps.push(app);
      }
    }
    return by;
  }

  const P = {
    list: () => load().projects.slice().sort((a, b) => b.upd - a.upd),
    get: id => load().projects.find(p => p.id === id) || null,
    current: () => { const s = load(); return s.projects.find(p => p.id === s.cur) || null; },
    setCurrent: id => { const s = load(); if (id === null || s.projects.some(p => p.id === id)) { s.cur = id; store(s); } },
    create(o) {
      const p = {id: uid(), ...clean(o), upd: Date.now()};
      if (!p.title) return null;
      const s = load(); s.projects.push(p); s.cur ||= p.id; return store(s) ? p : null;
    },
    update(id, o) {
      const s = load(), p = s.projects.find(x => x.id === id); if (!p) return null;
      const c = clean({...p, ...o}); if (!c.title) return null;
      Object.assign(p, c, {upd: Date.now()}); return store(s) ? p : null;
    },
    // toglie il progetto solo dall'elenco condiviso: i dati dentro le app non vengono toccati
    remove(id) { const s = load(); s.projects = s.projects.filter(p => p.id !== id); if (s.cur === id) s.cur = s.projects[0]?.id || null; store(s); },
    // app in cui c'è già un progetto con questo titolo
    apps: p => scan().get(norm(p?.title))?.apps || [],
    // progetti presenti nelle app ma non ancora nell'elenco condiviso
    found() { const have = new Set(load().projects.map(p => norm(p.title))); return [...scan()].filter(([n]) => !have.has(n)).map(([, e]) => e); },
    norm,
  };
  self.Progetti = P;

  // esempi delle versioni precedenti: resta solo il demo completo «Esempio · I pomodori della nonna»
  const OLD = new Set(['Il Faro di Ponente', 'Esempio · Il ciliegio', 'Esempio · Il faro d’inverno', 'La casa sul lago', 'Corto · Il gatto del faro'].map(norm));
  for (const [, key] of SOURCES) {
    const s = json(key); if (!s) continue; let hit = false;
    for (const f of ['projects', 'sessions']) {
      const c = s[f]; if (!c || Array.isArray(c)) continue;
      for (const [k, p] of Object.entries(c)) if (OLD.has(norm(p?.title))) { delete c[k]; hit = true; if (s.cur === k) s.cur = null; }
    }
    if (hit) try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) {}
  }
  { const s = load(), keep = s.projects.filter(p => !OLD.has(norm(p.title))); if (keep.length < s.projects.length) { s.projects = keep; if (!keep.some(p => p.id === s.cur)) s.cur = keep[0]?.id || null; store(s); } }

  // autoverifica minima con ?selftest (non tocca i dati veri: lavora su una copia e la rimette)
  if (/[?&]selftest\b/.test(location.search)) {
    const backup = localStorage.getItem(KEY);
    try {
      localStorage.removeItem(KEY);
      const a = P.create({title: '  Il gatto del faro ', prod: 'Prova'});
      console.assert(a && a.title === 'Il gatto del faro' && P.current().id === a.id, 'create/current');
      console.assert(P.create({title: '   '}) === null, 'titolo vuoto rifiutato');
      console.assert(P.update(a.id, {title: 'Il Gàtto del Faro'}).title === 'Il Gàtto del Faro', 'update');
      console.assert(norm('Il Gàtto  del Faro') === norm('il gatto del faro'), 'norm');
      P.setCurrent(null); console.assert(P.current() === null, 'setCurrent null'); P.setCurrent(a.id);
      P.remove(a.id); console.assert(P.list().length === 0 && P.current() === null, 'remove');
      console.info('Progetti: selftest ok');
    } finally { backup === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, backup); }
  }
})();
