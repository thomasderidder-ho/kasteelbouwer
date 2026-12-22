/* Kasteelbouwer – automatische controle van een hellingdorp: telt wat niet mag, per soort, met de plaats (module u, v). */
import { S, LOOP, MOD } from './hellingdorp.js';
import { gevels, bereik } from './hellingdorp-gevel.js';
export function controle(D) { const { nu, nv } = D.plan, { niv, soort, rand, huis, vol } = D, N = nu * nv, F = { onbereikbaar: [], huisZonderDeur: [], deurNietBereikbaar: [], trapTeSteil: [], valZonderRand: [], smalleSpleet: [], restruimte: [], hogeWand: [], kamerTeLaag: [], zwevend: [], blindeGevel: [], openingFout: [], celZonderDeur: [], bovenOnbereikbaar: [] };
  const buur = i => [i - 1, i + 1, i - nu, i + nu], loop = i => LOOP.has(soort[i]), uv = i => [i % nu, i / nu | 0];
  const muur = (i, j) => { const h = Math.max(i, j), u = Math.abs(i - j) === 1; return (u ? rand.u : rand.v)[h]; };
  // 1. alles waar men loopt is te voet bereikbaar vanaf het plein (stap ≤ 0,31 m, niet door een muur)
  const Z = bereik(D);
  const eiland = new Uint8Array(N); for (let i = 0; i < N; i++) if (loop(i) && !Z[i] && !eiland[i]) { const l = [i]; eiland[i] = 1; for (let k = 0; k < l.length; k++) for (const j of buur(l[k])) if (loop(j) && !Z[j] && !eiland[j]) { eiland[j] = 1; l.push(j); } if (!l.some(a => buur(a).some(b => soort[b] === S.LAND && Math.abs(niv[a] - niv[b]) < 1.2))) F.onbereikbaar.push([...uv(i), l.length, soort[i]]); }   // de steeg erboven bestaat nog niet: men komt van het land
  D.bereikt = Z;
  for (const H of D.huizen) { if (!H.deuren.length) F.huisZonderDeur.push([H.id, H.vorm]); for (const d of H.deuren) for (let u = d.u0; u < d.u1; u++) { const i = (d.v - 1) * nu + u; if (!Z[i] || Math.abs(niv[i] - d.y) > .21) { F.deurNietBereikbaar.push([H.id, H.vorm, u, d.v]); break; } } }
  for (const t of D.trappen) if (Math.abs(t.tred) > .3) F.trapTeSteil.push([t.u0, t.v0, +t.tred.toFixed(2)]);
  for (let i = nu; i < N - nu; i++) { if (soort[i] === S.LAND) continue; const [u, v] = uv(i); if (!u || u === nu - 1) continue;
    for (const j of buur(i)) { const val = niv[i] - niv[j]; if (loop(i) && val > .75 && !muur(i, j)) F.valZonderRand.push([u, v, +val.toFixed(1), soort[i], soort[j]]);
      if (soort[i] === S.LAND && val < 0) continue; }
    // een spleet: één module breed tussen twee hogere wanden
    if (soort[i] !== S.DAK) { const hg = j => niv[j] - niv[i] > .5; if ((hg(i - 1) && hg(i + 1)) || (hg(i - nu) && hg(i + nu))) F.smalleSpleet.push([u, v, soort[i]]); } }
  // land dat door gebouwen ingesloten is
  const B = new Uint8Array(N); let q = []; for (let i = 0; i < N; i++) { const [u, v] = uv(i); if ((!u || !v || u === nu - 1 || v === nv - 1) && soort[i] === S.LAND) { B[i] = 1; q.push(i); } } while (q.length) { const i = q.pop(); for (const j of buur(i)) if (j >= 0 && j < N && !B[j] && soort[j] === S.LAND) { B[j] = 1; q.push(j); } }
  for (let i = 0; i < N; i++) if (soort[i] === S.LAND && !B[i]) { const l = [i]; B[i] = 1; for (let k = 0; k < l.length; k++) for (const j of buur(l[k])) if (soort[j] === S.LAND && !B[j]) { B[j] = 1; l.push(j); } F.restruimte.push([...uv(i), l.length]); }
  for (const V of D.volumes) { if (V.top - V.vloer < (V.rol === 'half' ? 1.7 : 2.1)) F.kamerTeLaag.push([V.huis, V.rol, +(V.top - V.vloer).toFixed(1)]); }
  // 3. gevels: geen vlak van meer dan 9 m² boven het vloerpeil zonder opening; elke cel een deur; geen opening buiten de muur
  if (!D.openingen) gevels(D);
  for (const g of D.gevelstukken) { const V = D.volumes[g.vol]; if (V.rol === 'half') continue; let m2 = 0; for (const n of g.buiten) m2 += (V.top - Math.max(n, V.vloer)) * MOD; if (m2 > 9 && !g.o.length) F.blindeGevel.push([V.huis, g.as, g.a, g.b0, g.b1, +m2.toFixed(0)]);
    for (const o of g.o) { if (o.y1 > V.top - .2 || o.b0 < g.b0 || o.b1 > g.b1) F.openingFout.push([V.huis, o.soort]); } }
  // een cel zonder eigen buitendeur mag enkel achter een andere cel van hetzelfde huis op (bijna) hetzelfde peil liggen: men gaat er dan door
  const doorloop = V => D.volumes.some(W => W !== V && W.huis === V.huis && W.deur && Math.abs(W.vloer - V.vloer) < .5 && W.u0 <= V.u1 && W.u1 >= V.u0 && W.v0 <= V.v1 && W.v1 >= V.v0);
  for (const V of D.volumes) if (V.laag && V.deur && !V.bereikbaar) F.bovenOnbereikbaar.push([V.huis, V.u1 - V.u0]);
  for (const V of D.volumes) if (!V.deur && !doorloop(V) && (V.rol === 'kamer' || V.rol === 'boven')) F.celZonderDeur.push([V.huis, V.rol, V.u1 - V.u0]);
  return { fout: F }; }
