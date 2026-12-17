// Progetti condivisi fra le app Cinema. Tutte le app stanno sulla stessa origine, quindi leggono lo stesso localStorage:
// qui c'è l'elenco unico dei progetti ('cinema.progetti.v1'). Ogni app tiene ancora i suoi dati; per ora l'elenco
// riconosce un progetto nelle app dal titolo (stesso titolo, maiuscole e accenti a parte).
(() => {
  const KEY = 'cinema.progetti.v1';
  // [cartella dell'app, chiave in localStorage, raccolta dei suoi progetti: oggetto per id o array]
  const SOURCES = [
    ['spoglio', 'spoglio.v1', 'projects'], ['budget', 'budget.v1', 'projects'], ['location', 'location.v1', 'projects'], ['shotlist', 'shotlist.v1', 'projects'],
    ['callsheet', 'callsheet.v1', 'sheets'], ['supervisor', 'ciak.v1', 'projects'], ['camera', 'camera.v1', 'projects'], ['sound', 'sound.v1', 'projects'],
    ['continuity', 'continuity.v1', 'projects'], ['marker', 'marker.v1', 'sessions'], ['report', 'report.v1', 'projects'],
  ];
  // dove sta il titolo di una voce: nel Call Sheet dentro meta, nelle altre app in cima
  const at = x => x?.meta && typeof x.meta === 'object' ? x.meta : x;
  const entries = (s, coll) => Object.values(s?.[coll] && typeof s[coll] === 'object' ? s[coll] : {}).filter(x => x && typeof x === 'object');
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
    for (const [app, key, coll] of SOURCES) {
      const s = json(key); if (!s) continue;
      for (const t of new Set(entries(s, coll).map(x => String(at(x).title ?? '').trim()))) {
        const n = norm(t); if (PLACEHOLDER.has(n)) continue;
        if (!by.has(n)) by.set(n, {title: t, apps: []});
        const e = by.get(n); if (!e.apps.includes(app)) e.apps.push(app);
      }
    }
    return by;
  }

  // il titolo è il legame fra le app: chi lo cambia lo cambia ovunque (voci delle app, troupe, liberatorie). Restituisce le scritture [chiave, testo].
  // skip: l'app che ha già cambiato il suo titolo da sola
  function relabel(from, to, skip) {
    const a = norm(from), b = norm(to), out = [];
    if (PLACEHOLDER.has(a) || PLACEHOLDER.has(b)) return out;
    for (const [app, key, coll] of SOURCES) {
      if (app === skip) continue;
      const s = json(key), hits = entries(s, coll).map(at).filter(x => norm(x.title) === a);
      if (hits.length) { hits.forEach(x => { x.title = to; }); out.push([key, JSON.stringify(s)]); }
    }
    if (a !== b) for (const key of ['cinema.troupe.v1', 'cinema.liberatorie.v1']) {
      const s = json(key); if (!Array.isArray(s?.proj?.[a])) continue;
      s.proj[b] = [...new Set([...(s.proj[b] || []), ...s.proj[a]])]; delete s.proj[a]; out.push([key, JSON.stringify(s)]);
    }
    return out;
  }
  // tutte le scritture o nessuna: se la memoria finisce a metà si rimette com'era
  function commit(writes) {
    const old = writes.map(([k]) => [k, localStorage.getItem(k)]);
    try { writes.forEach(([k, v]) => localStorage.setItem(k, v)); return true; } catch (e) {
      writes.forEach(([k]) => localStorage.removeItem(k)); old.forEach(([k, v]) => v === null || localStorage.setItem(k, v)); return false;
    }
  }

  const P = {
    list: () => load().projects.slice().sort((a, b) => b.upd - a.upd),
    get: id => load().projects.find(p => p.id === id) || null,
    current: () => { const s = load(); return s.projects.find(p => p.id === s.cur) || null; },
    setCurrent: id => { const s = load(); if (id === null || s.projects.some(p => p.id === id)) { s.cur = id; store(s); } },
    // il titolo è già di un altro progetto? Rinominando (id) anche quando finirebbe sopra i dati di un progetto che sta solo nelle app
    taken(title, id) {
      const n = norm(title), by = scan(), me = norm(P.get(id)?.title);
      return load().projects.some(p => p.id !== id && norm(p.title) === n) || (!!id && n !== me && by.has(n) && by.has(me));
    },
    create(o) {
      const p = {id: uid(), ...clean(o), upd: Date.now()};
      if (!p.title || P.taken(p.title)) return null;
      const s = load(); s.projects.push(p); s.cur ||= p.id; return store(s) ? p : null;
    },
    update(id, o) {
      const s = load(), p = s.projects.find(x => x.id === id); if (!p) return null;
      const c = clean({...p, ...o}); if (!c.title || P.taken(c.title, id)) return null;
      const moved = c.title === p.title ? [] : relabel(p.title, c.title);
      Object.assign(p, c, {upd: Date.now()}); return commit([...moved, [KEY, JSON.stringify(s)]]) ? p : null;
    },
    // per le app: tengono i progetti in memoria e salvano tutto insieme. Se un'altra scheda (o la home di Cinema) scrive la stessa chiave,
    // adopt(dati) li ricarica, così il salvataggio dopo non li cancella. now() = [id, titolo] del progetto aperto: se il titolo cambia
    // (anche con Annulla) lo seguono le altre app, l'elenco, la troupe e le liberatorie; renamed(da, a) avvisa l'app
    sync(app, adopt, now, renamed) {
      const key = SOURCES.find(x => x[0] === app)[1], raw = () => localStorage.getItem(key);
      let seen = raw(), was = now();
      const pull = () => { seen = raw(); adopt(json(key)); was = now(); };
      addEventListener('storage', e => { if (e.key === key || e.key === null) pull(); });
      // una scheda sospesa può perdere l'avviso: al ritorno si confronta con quello che c'era quando è uscita
      const leave = () => { seen = raw(); }, back = () => { if (raw() !== seen) pull(); };
      addEventListener('visibilitychange', () => document.visibilityState === 'hidden' ? leave() : back());
      addEventListener('pagehide', leave); addEventListener('pageshow', e => { if (e.persisted) back(); });
      const title = () => {
        const t = now();
        if (!t || !was || t[0] !== was[0]) { was = t; return; }
        if (t[1] === was[1] || PLACEHOLDER.has(norm(t[1]))) return; // titolo svuotato mentre si riscrive: si aspetta quello nuovo
        const from = was[1], to = t[1], a = norm(from), b = norm(to); was = t;
        if (PLACEHOLDER.has(a)) return;
        renamed?.(from, to);
        const s = load(), mine = s.projects.find(p => norm(p.title) === a);
        // il titolo nuovo è già di un altro progetto: questa voce passa a quello, le altre app non si toccano
        if (a !== b && (s.projects.some(p => p !== mine && norm(p.title) === b) || scan().get(b)?.apps.some(x => x !== app))) return;
        if (entries(json(key), SOURCES.find(x => x[0] === app)[2]).some(x => (x.pid || x.id) !== t[0] && norm(at(x).title) === a)) return; // un altro progetto dell'app tiene il titolo vecchio
        if (mine) Object.assign(mine, {title: to, upd: Date.now()});
        commit([...relabel(from, to, app), ...(mine ? [[KEY, JSON.stringify(s)]] : [])]);
      };
      for (const ev of ['change', 'click', 'keyup']) document.addEventListener(ev, e => { if (ev !== 'keyup' || !e.target.closest?.('input,textarea')) setTimeout(title); });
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

  // esempi delle versioni precedenti: resta solo il demo completo «Esempio · I pomodori della nonna» Solo nella home: dentro le app cancellerebbe i loro esempi a ogni apertura
  if (/\/app\//.test(location.pathname)) {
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
  }
  // i dati stanno solo su questo dispositivo: quando ce ne sono, si chiede al browser di non cancellarli se manca spazio
  if (load().projects.length || scan().size) navigator.storage?.persist?.().catch(() => {});

  // autoverifica minima con ?selftest (non tocca i dati veri: lavora su una copia e la rimette)
  if (/[?&]selftest\b/.test(location.search)) {
    const K = [KEY, 'cinema.troupe.v1', 'cinema.liberatorie.v1', ...SOURCES.map(x => x[1])], backup = K.map(k => [k, localStorage.getItem(k)]);
    const ok = (c, m) => { if (!c) throw new Error('selftest progetti: ' + m); };
    try {
      K.forEach(k => localStorage.removeItem(k));
      const a = P.create({title: '  Il gatto del faro ', prod: 'Prova'});
      ok(a && a.title === 'Il gatto del faro' && P.current().id === a.id, 'create/current');
      ok(P.create({title: '   '}) === null, 'titolo vuoto rifiutato');
      ok(P.create({title: 'il gatto  del FARO'}) === null, 'doppione rifiutato');
      localStorage.setItem('spoglio.v1', JSON.stringify({projects: {x: {title: 'Il gatto del faro'}, y: {title: 'Altro film'}}}));
      localStorage.setItem('callsheet.v1', JSON.stringify({sheets: {x: {meta: {title: 'Il Gatto del faro'}}}}));
      localStorage.setItem('ciak.v1', JSON.stringify({projects: [{title: 'Il gatto del faro'}]}));
      localStorage.setItem('cinema.troupe.v1', JSON.stringify({people: [{id: 'p1'}], proj: {'il gatto del faro': ['p1']}}));
      ok(P.update(a.id, {title: 'Altro film'}) === null && P.get(a.id).title === 'Il gatto del faro', 'non finisce sopra un altro progetto');
      ok(P.update(a.id, {title: 'La gatta'}).title === 'La gatta', 'update');
      ok(P.apps(P.get(a.id)).join() === 'spoglio,callsheet,supervisor' && json('spoglio.v1').projects.y.title === 'Altro film', 'le app seguono il titolo');
      ok(json('cinema.troupe.v1').proj['la gatta'].join() === 'p1' && !json('cinema.troupe.v1').proj['il gatto del faro'], 'la troupe segue il titolo');
      P.setCurrent(null); ok(P.current() === null, 'setCurrent null'); P.setCurrent(a.id);
      P.remove(a.id); ok(P.list().length === 0 && P.current() === null, 'remove');
      console.info('Progetti: selftest ok');
    } finally { backup.forEach(([k, v]) => v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v)); }
  }
})();
