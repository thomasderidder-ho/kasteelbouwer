/* Meten hoe er gespeeld wordt, voor plugins die willen vergelijken. Eén document per keer dat de pagina opengaat, via m.meting (zie ../plugins.js).
   Enkel spelgedrag: hoe lang een tekst openstaat voor de tik, hoe een zeil of hut geplaatst wordt, welke spelen begonnen worden. Raakt spel/ en tijd/ niet aan.
   beurt = de hoeveelste speelbeurt (0 = eerste). Een nieuwe beurt telt pas als er in de vorige iets geplaatst is en die meer dan drie uur geleden stopte: even herladen verandert dus niets. */
const LOKAAL = 'kasteel-meting', PAUZE = 3 * 36e5, HOOGST = 400;
const lokaal = () => { try { return JSON.parse(localStorage.getItem(LOKAAL)) || []; } catch { return []; } }, r1 = v => Math.round(v * 10) / 10;
export const volgendeBeurt = (L, nu) => { if (!L.length) return 0; const n = Math.max(...L.map(d => d.beurt)), B = L.filter(d => d.beurt === n), geplaatst = B.some(d => d.plaatsen?.length), laatst = Math.max(...B.map(d => d.laatst)); return geplaatst && nu - laatst > PAUZE ? n + 1 : n; };
/* wat er al gemeten is: dit toestel en de databank samen. Antwoordt de databank niet op tijd, dan enkel dit toestel */
export async function vorige(m, wachttijd = 3000) {
  const M = new Map(lokaal().filter(d => d.speler === m.speler).map(d => [d.id, d])), L = await Promise.race([m.meting.lees(), new Promise(r => setTimeout(() => r([]), wachttijd))]);
  for (const d of L) if (d.beurt >= 0 && d.laatst) M.set(d.id, d); return [...M.values()];
}
export function maakMeting(m, beurt, soort) {
  const t0 = Date.now(), id = 'm' + t0.toString(36) + Math.floor(Math.random() * 1e4), doc = { beurt, soort, begonnen: new Date(t0).toISOString(), laatst: t0, s: 0, teksten: [], plaatsen: [], spellen: {} };
  let vuil = false, bezig = false, nog = false, opT = 0, kijkT = 0, G = null; const T = {};
  async function bewaar() {
    if (!vuil) return; if (bezig) { nog = true; return; } vuil = nog = false; bezig = true; doc.laatst = Date.now(); const d = JSON.parse(JSON.stringify({ ...doc, s: Math.round(doc.s) }));
    try { localStorage.setItem(LOKAAL, JSON.stringify([...lokaal().filter(q => q.id !== id), { id, speler: m.speler, beurt: d.beurt, laatst: d.laatst, plaatsen: d.plaatsen.map(() => 1) }].slice(-40))); } catch { /* geen opslag */ }
    await m.meting.schrijf(id, d); bezig = false; if (nog) bewaar();
  }
  const open = p => { const e = document.getElementById(p); return e && !e.hidden && e.offsetParent !== null ? e : null; };
  /* een tekst of vraag: van het moment dat ze er staat tot de eerste tik op een knop erin */
  function teksten() { for (const p of ['brief', 'blad', 'schets']) { const e = open(p), t = e ? e.textContent.trim() : ''; if (!t) delete T[p]; else if (T[p]?.t !== t) T[p] = { t, van: performance.now() }; } }
  addEventListener('pointerdown', e => { const k = e.target?.closest?.('button'); if (!k) return; for (const p in T) if (document.getElementById(p)?.contains(k)) { if (doc.teksten.length < HOOGST && !T[p].getikt) { doc.teksten.push({ waar: p, woorden: T[p].t.split(/\s+/).length, s: r1((performance.now() - T[p].van) / 1000) }); vuil = true; } T[p].getikt = true; } }, { capture: true, passive: true });
  return { doc, bewaar,
    /* v = { soort, x, z } van de voorvertoning, of null */
    stap(dt, v, spel, seizoen) { doc.s += dt; if (spel && !((doc.spellen[spel] ?? -1) >= seizoen)) { doc.spellen[spel] = seizoen; vuil = true; } if ((kijkT -= dt) < 0) { kijkT = .2; teksten(); } if ((opT -= dt) < 0) { opT = 30; bewaar(); }
      if (!v) { G = null; return; } if (G?.soort !== v.soort) G = { soort: v.soort, s: 0, x: v.x, z: v.z, stil: 0, langst: 0, plekken: 1 }; G.s += dt;
      if (Math.hypot(v.x - G.x, v.z - G.z) > .25) { G.x = v.x; G.z = v.z; G.nieuw = true; G.stil = 0; } else { G.stil += dt; G.langst = Math.max(G.langst, G.stil); if (G.nieuw && G.stil > .5) { G.nieuw = false; G.plekken++; } } },
    /* o = wat het spel over de plek weet: { wind, water, gezien, seizoen } */
    geplaatst(o) { if (!G) return; doc.plaatsen.push({ soort: G.soort, s: r1(G.s), stil: r1(G.stil), langst: r1(G.langst), plekken: G.plekken, ...o }); G = null; vuil = true; bewaar(); } };
}
