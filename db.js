// Strato dati: le stesse chiamate del database di claude.ai (collection().get e doc().set), ma tutto resta in localStorage.
const DB = (() => {
  const KEY = 'ripasso-ckrt.v1', STUDIO = ['progress', 'log', 'note', 'config'];
  const leggi = () => JSON.parse(localStorage.getItem(KEY) || '{}');
  const scrivi = t => localStorage.setItem(KEY, JSON.stringify(t));
  const oggetto = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const n = x => Object.keys(x || {}).length;

  // Una collezione può arrivare come {id: dati}, come [{id, data: dati}] o come {docs: [...]}: diventa sempre {id: dati}.
  function mappa(v) {
    const righe = Array.isArray(v) ? v : Array.isArray(v?.docs) ? v.docs
      : oggetto(v) ? Object.entries(v).map(([id, d]) => ({id, data: oggetto(d?.data) ? d.data : d})) : null;
    if (!righe) throw new Error('collezione non leggibile');
    const r = {};
    for (const x of righe) {
      const {id, data, ...resto} = x || {}, d = data ?? resto;
      if (typeof id !== 'string' || !id || !oggetto(d)) throw new Error('scheda non leggibile');
      r[id] = d;
    }
    return r;
  }

  return {
    collection: c => ({get: async () => ({docs: Object.entries(leggi()[c] || {}).map(([id, d]) => ({id, data: () => structuredClone(d)}))})}),
    doc: path => ({set: async d => { const [c, id] = path.split('/'), t = leggi(); (t[c] ??= {})[id] = d; scrivi(t); }}),

    vuoto: () => { const t = leggi(); return STUDIO.every(c => !n(t[c])); },
    conta: (t = leggi()) => ({carte: n(t.progress), giorni: n(t.log), note: n(t.note), private: Object.values(t.decks || {}).reduce((a, d) => a + d.cards.length, 0)}),
    esporta() {
      const t = leggi(), out = {};
      for (const c of STUDIO) out[c] = t[c] || {};
      if (n(t.decks)) out.decks = t.decks; // carte private, se ce ne sono: stanno solo sul telefono
      return JSON.stringify(out, null, 1);
    },
    // Controlla tutto il file prima di toccare i dati: se qualcosa non torna lancia un errore e non cambia nulla.
    leggiFile(testo) {
      const j = JSON.parse(testo), nomi = [...STUDIO, 'decks'];
      const k = [j, j?.collezioni, j?.collections, j?.dati, j?.data].find(x => oggetto(x) && nomi.some(c => x[c]));
      if (!k) throw new Error('nessuna collezione');
      const out = {};
      if (STUDIO.some(c => k[c])) for (const c of STUDIO) out[c] = mappa(k[c] || {});
      if (k.decks) { out.decks = mappa(k.decks); if (Object.values(out.decks).some(d => !Array.isArray(d.cards))) throw new Error('mazzo senza carte'); if (!n(out.decks)) delete out.decks; }
      if (Object.values(out.progress || {}).some(p => typeof p.reps !== 'number' && !p.pz)) throw new Error('progressi non riconosciuti');
      if (!Object.values(out).some(n)) throw new Error('file vuoto');
      return out;
    },
    importa: dati => scrivi({...leggi(), ...dati})
  };
})();
