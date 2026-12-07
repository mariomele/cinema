// Rubrica della troupe condivisa fra le app Cinema ('cinema.troupe.v1', stesso localStorage per tutte).
// Le persone stanno in un elenco unico, così chi lavora su più film si scrive una volta sola;
// ogni progetto (riconosciuto dal titolo, come in progetti.js) tiene l'elenco degli id della sua troupe.
// Persona: {id, name, role, dept, phone, email, diet (allergie, intolleranze, dieta), rate (€/giorno), otr (€/ora di straordinario), note, upd}
(() => {
  const KEY = 'cinema.troupe.v1';
  const FIELDS = ['name', 'role', 'dept', 'phone', 'email', 'diet', 'note'], NUMS = ['rate', 'otr'];
  const norm = t => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const load = () => {
    let s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch { s = null; }
    return s && Array.isArray(s.people) && s.proj && typeof s.proj === 'object' ? s : {v: 1, people: [], proj: {}};
  };
  const store = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
  const clean = o => {
    const p = {};
    FIELDS.forEach(k => { p[k] = String(o?.[k] ?? '').trim(); });
    NUMS.forEach(k => { const n = parseFloat(String(o?.[k] ?? '').replace(',', '.')); p[k] = isFinite(n) && n >= 0 ? n : null; });
    return p;
  };
  const byName = (a, b) => a.name.localeCompare(b.name);

  self.Troupe = {
    KEY, norm,
    all: () => load().people.slice().sort(byName),
    get: id => load().people.find(p => p.id === id) || null,
    // persone della troupe di un progetto, in ordine di nome
    forProject(title) { const s = load(), ids = new Set(s.proj[norm(title)] || []); return s.people.filter(p => ids.has(p.id)).sort(byName); },
    // crea (senza id) o aggiorna una persona; con title la aggiunge anche alla troupe di quel progetto
    save(o, title) {
      const s = load(); let p = o?.id && s.people.find(x => x.id === o.id);
      if (p) Object.assign(p, clean(o), {upd: Date.now()});
      else { p = {id: uid(), ...clean(o), upd: Date.now()}; s.people.push(p); }
      if (title != null) { const k = norm(title), l = s.proj[k] ||= []; if (!l.includes(p.id)) l.push(p.id); }
      return store(s) ? p : null;
    },
    add(title, id) { const s = load(); if (!s.people.some(p => p.id === id)) return false; const l = s.proj[norm(title)] ||= []; if (!l.includes(id)) l.push(id); return store(s); },
    drop(title, id) { const s = load(), k = norm(title); s.proj[k] = (s.proj[k] || []).filter(x => x !== id); if (!s.proj[k].length) delete s.proj[k]; return store(s); },
    // elimina la persona dalla rubrica e da tutti i progetti
    remove(id) { const s = load(); s.people = s.people.filter(p => p.id !== id); for (const k in s.proj) { s.proj[k] = s.proj[k].filter(x => x !== id); if (!s.proj[k].length) delete s.proj[k]; } return store(s); },
  };
})();
