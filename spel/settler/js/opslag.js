/* Opslag van een bewaard spel: in de browser zelf (localStorage) en, waar de pagina dat mag, in de eigen
   bewaarplaats van de speler (db, privé per persoon, ook op een ander toestel). Beide krijgen dezelfde inhoud:
   JSON, gecomprimeerd (gzip) en als tekst geschreven. lees() geeft de jongste van de twee. */
const LS = 'kasteelbouwer-settler-';

async function inpak(obj) {
  const json = JSON.stringify(obj);
  if (typeof CompressionStream === 'undefined') return 'j' + json;
  const buf = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  const u = new Uint8Array(buf); let t = ''; for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return 'g' + btoa(t);
}
async function uitpak(tekst) {
  if (!tekst) return null;
  if (tekst[0] === 'j') return JSON.parse(tekst.slice(1));
  const t = atob(tekst.slice(1)), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i);
  return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}

export function maakOpslag(naam) {
  let db = null, pad = null, laatsteDb = 0, bezig = false, wacht = null;
  // de bewaarplaats van de pagina komt later binnen (of nooit): het spel wacht er niet op
  const dbKlaar = (async () => {
    try {
      const use = window.claude?.use; if (!use) return null;
      const [d, u] = await Promise.all([use('db'), use('user')]); if (!d || !u) return null;
      const id = await u.id(); if (!id) return null;
      db = d; pad = `data/users/${id}/${naam}`; return db;
    } catch { return null; }
  })();
  const lokaal = () => { try { return localStorage.getItem(LS + naam); } catch { return null; } };
  return {
    // het jongste bewaarde spel, of null
    async lees({ wachtOpDb = 0 } = {}) {
      let best = null;
      try { best = await uitpak(lokaal()); } catch { best = null; }
      const d = wachtOpDb ? await Promise.race([dbKlaar, new Promise(r => setTimeout(() => r(null), wachtOpDb))]) : db;
      if (d) try { const snap = await d.doc(pad).get(); if (snap.exists) { const o = await uitpak(snap.data().spel); if (o && (!best || o.t > best.t)) best = o; } } catch {}
      return best;
    },
    dbKlaar,
    // lokaal bij elke oproep; naar de bewaarplaats hoogstens om de 30 s, of meteen met { nu: true }
    async schrijf(obj, { nu = false } = {}) {
      const tekst = await inpak(obj);
      try { localStorage.setItem(LS + naam, tekst); } catch {}
      if (!db) return;
      if (!nu && performance.now() - laatsteDb < 30000) { wacht = tekst; return; }
      if (bezig) { wacht = tekst; return; }
      bezig = true; laatsteDb = performance.now(); wacht = null;
      try { await db.doc(pad).set({ spel: tekst, t: obj.t, jaar: obj.jaar ?? null }); } catch (e) { console.warn('bewaren', e); }
      bezig = false;
      if (wacht && nu) { const w = wacht; wacht = null; bezig = true; try { await db.doc(pad).set({ spel: w, t: Date.now() }); } catch {} bezig = false; }
    },
    // wat nog wacht, nu wegschrijven (bij het sluiten of verbergen van de pagina)
    async spoel() { if (db && wacht && !bezig) { const w = wacht; wacht = null; bezig = true; laatsteDb = performance.now(); try { await db.doc(pad).set({ spel: w, t: Date.now() }); } catch {} bezig = false; } },
    async wis() { try { localStorage.removeItem(LS + naam); } catch {} if (db) try { await db.doc(pad).delete(); } catch {} },
  };
}
