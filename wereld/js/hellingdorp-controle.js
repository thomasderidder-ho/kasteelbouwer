/* Kasteelbouwer – automatische controle van een hellingdorp: telt wat niet mag, per soort, met de plaats (module u, v). */
import { S, LOOP, MOD } from './hellingdorp.js';
export function controle(D) { const { nu, nv } = D.plan, { niv, soort, rand, huis, vol } = D, N = nu * nv, F = { onbereikbaar: [], huisZonderDeur: [], deurNietBereikbaar: [], trapTeSteil: [], valZonderRand: [], smalleSpleet: [], restruimte: [], hogeWand: [], kamerTeLaag: [], zwevend: [], blindeGevel: [], openingFout: [] };
  const buur = i => [i - 1, i + 1, i - nu, i + nu], loop = i => LOOP.has(soort[i]), uv = i => [i % nu, i / nu | 0];
  const muur = (i, j) => { const h = Math.max(i, j), u = Math.abs(i - j) === 1; return (u ? rand.u : rand.v)[h]; };
  // 1. alles waar men loopt is te voet bereikbaar vanaf het plein (stap ≤ 0,31 m, niet door een muur)
  const Z = new Uint8Array(N); let st = []; for (let i = 0; i < N && !st.length; i++) if (soort[i] === S.PLEIN) st = [i]; if (!st.length) for (let i = 0; i < N && !st.length; i++) if (soort[i] === S.STEEG) st = [i]; for (const i of st) Z[i] = 1;
  while (st.length) { const i = st.pop(); for (const j of buur(i)) if (!Z[j] && (loop(j) || soort[j] === S.DAK) && Math.abs(niv[i] - niv[j]) <= .31 && !muur(i, j)) { Z[j] = 1; st.push(j); } }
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
  return { fout: F }; }
