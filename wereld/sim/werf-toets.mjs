// node wereld/sim/werf-toets.mjs [zaden] : bouwplaatsen (steiger, voorraad, werkers, aanvoer) en huizen die een deel van het riet houden, op elk erf en in elke stand
import { hoogte } from '../js/terrein.js'; import { maakDorp } from '../js/dorp.js'; import { hout, bouwsels, huisWerf } from '../js/hout-op-sokkel.js'; import { toetsHuis } from '../js/riethuis-toets.js'; import { bouwplan } from '../js/bouwvolk.js'; import { deelVan } from '../js/gezin.js'; import { werkvloer } from '../js/werf.js';
const T = {}, fout = q => { const k = q.replace(/-?\d+(\.\d+)?/g, 'n'); (T[k] ||= [0, q])[0]++; }, eindig = p => p.slice(0, 3).every(Number.isFinite), tel = { gebouwen: 0, werven: 0, deels: 0, geenEzel: 0, geenVoorraad: 0 };
for (let zaad = 1; zaad <= (+process.argv[2] || 3); zaad++) { const D = maakDorp({ hoogte, zaad, hout }), SP = D.SP;
  for (const fase of [1, 2, 3]) { const o = { modus: 'dorp', fase, dichtheid: .5, aanbouw: 1, steen: [0, .2, .55][fase - 1] }, st = D.voorstel(), W = SP.wereld(st, o), R = SP.raster(st, o);
    const binnen = (x, z, g, rand) => { const dx = x - g.x, dz = z - g.z, c = Math.cos(g.hoek), s = Math.sin(g.hoek); return Math.abs(dx * c + dz * s) < g.L / 2 - rand && Math.abs(-dx * s + dz * c) < g.B / 2 - rand; };
    for (const g of W.voeten) { tel.gebouwen++; const deel = deelVan(g), wie = `z${zaad} f${fase} ${g.soort} ${g.id}`;
      // de weg van het materiaal
      const weg = bouwplan(SP, st, { ...o, bouw: { id: g.id, stand: 3 } })?.weg; if (!weg) { fout(`${wie}: geen weg voor materiaal`); continue; } if (!weg.ezel) tel.geenEzel++; if (weg.trede > .45) fout(`${wie}: trede ${weg.trede}`);
      for (const [x, y, z] of [...weg.kar, ...weg.dragen]) { if (!eindig([x, y, z])) fout(`${wie}: ongeldig punt in de weg`); for (const q of W.voeten) if (binnen(x, z, q, .1)) fout(`${wie}: weg door gebouw ${q.id}`); }
      // elke stand, hout en steen, en gedeeltelijk
      for (const omzet of [0, 2, ...(deel ? [1.5] : [])]) for (let stand = omzet ? 10 : 2; stand < (omzet ? 16 : 6); stand++) { const b = bouwplan(SP, st, { ...o, bouw: { id: g.id, stand, omzet } }); tel.werven++; if (!b.geleverd.length && !Object.keys(b.naar).length) tel.geenVoorraad++;
        if (!b.werkers.length) fout(`${wie} stand ${stand}: niemand aan het werk`); for (const w of b.werkers) { if (!eindig([w.x, w.y, w.z])) fout(`${wie}: werker zonder plaats`); for (const q of W.voeten) if ((q.id !== g.id || stand >= 10) && binnen(w.x, w.z, q, .05) && w.y < q.vloer + 2) fout(`${wie} stand ${stand}: ${w.werk} staat in gebouw ${q.id}`); }
        for (const s in b.naar) { const [x, , z] = b.naar[s]; for (const q of W.voeten) if (binnen(x, z, q, 0)) fout(`${wie}: ${s} ligt in gebouw ${q.id}`); } } }
    // alle huizen die mogen, tegelijk half in steen: het rietdeel blijft een kloppend huis en alles is te tekenen
    const s2 = { ...st, omzet: { ...st.omzet } }; for (const g of W.voeten) if (deelVan(g)) { s2.omzet[g.id] = 1.5; tel.deels++; } const W2 = SP.wereld(s2, o);
    for (const b of bouwsels(W2, o)) if (b.h) for (const q of toetsHuis(b.h, { peil: b.g.peil })) fout(`${b.g.soort} ${b.g.id} deels: ${q}`);
    for (const stand of [3, 12, 14]) { const g = W.voeten[(zaad + stand) % W.voeten.length], G = D.vlakken(s2, { ...o, bouw: { id: g.id, stand, omzet: stand < 10 ? 0 : 1.5 } }); for (const k in G) for (const q of G[k]) if (!q.slice(0, 4).every(eindig)) { fout(`ongeldig punt in ${k}`); break; } } } }
for (const k in T) console.log(T[k][0], T[k][1]); console.log(tel, { soortenFouten: Object.keys(T).length }); process.exitCode = Object.keys(T).length ? 1 : 0;
