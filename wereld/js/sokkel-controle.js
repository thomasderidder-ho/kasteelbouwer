/* Regels waaraan elke dorpssokkel voldoet: alles bereikbaar te voet, geen overlap, geen voet in kloof of overstromingsgebied. */
import { S, LOOP, MOD } from './hellingdorp.js';
export function keur(SP, D) { const F = [], { nu, nv } = D.plan, { niv, soort, rand } = D, ix = (u, v) => v * nu + u, Z = new Uint8Array(nu * nv), P = D.pleinR, st = [ix(P.u0 + 2, P.v0 + 2)]; Z[st[0]] = 1;
  const br = D.brug, stap = (i, j) => { if (Z[j] || !LOOP.has(soort[j]) || Math.abs(niv[i] - niv[j]) > .31 || (Math.abs(i - j) === 1 ? rand.u : rand.v)[Math.max(i, j)]) return; Z[j] = 1; st.push(j); };
  while (st.length) { const i = st.pop(); for (const j of [i - 1, i + 1, i - nu, i + nu]) stap(i, j); if (br) { const u = i % nu, v = i / nu | 0; if (v >= br.v0 && v < br.v1) { if (u === br.u0 - 1) stap(i, ix(br.u1, v)); if (u === br.u1) stap(i, ix(br.u0 - 1, v)); } } }
  if (br) for (const u of [br.u0 - 1, br.u1]) { const y = niv[ix(u, br.v0 + 1)]; if (soort[ix(u, br.v0 + 1)] !== S.STEEG || Math.abs(y - br.y) > .31) F.push('brugSluitNietAan'); }
  for (const e of D.erven) if (!Z[ix(e.poort.u, e.poort.v)]) F.push('erfOnbereikbaar ' + e.id);
  const R = D.voeten.map(g => ({ g, d: SP.delen(g) }));
  for (const { g, d } of R) { const u = g.u0 + (g.du >> 1), v = g.v0 + (g.dv >> 1); if (!Z[ix(u, v)]) F.push('voetOnbereikbaar ' + g.id); const [x, z] = D.plan.punt(u, v), [l, b] = SP.lokaal(x, z); if (g.vloer < SP.waterpeil(l) + 1.6) F.push('overstroming ' + g.id); if (SP.kloofDiep(x, z) > .3) F.push('voetInKloof ' + g.id);
    for (const o of R) if (o.g.id > g.id) for (const a of d) for (const c of o.d) if (a.r[0] < c.r[1] && a.r[1] > c.r[0] && a.r[2] < c.r[3] && a.r[3] > c.r[2]) F.push('overlap ' + g.id + ' ' + o.g.id);
    for (const { r } of d) for (let b2 = r[2]; b2 < r[3]; b2++) for (let a = r[0]; a < r[1]; a++) if (soort[ix(a, b2)] !== S.SOKKEL) { F.push('voetGeknipt ' + g.id); b2 = 1e9; break; }
    if (g.kant === 'v0' && g.dv && soort[ix(u, g.v0 + g.dv)] === S.LAND && niv[ix(u, g.v0 + g.dv)] < g.vloer) F.push('geenRug ' + g.id); }
  for (const t of D.trappen) if ((t.tred > .2 ? t.tred / 2 : t.tred) > .2 || (t.y1 - t.y0) / ((t.v1 - t.v0 + 1) * MOD) > .62) F.push('trapTeSteil ' + t.id + ' ' + t.tred.toFixed(2));
  // geen val van meer dan 1,2 m zonder rand langs een pad
  let val = 0; for (let v = 1; v < nv; v++) for (let u = 1; u < nu; u++) { const i = ix(u, v); for (const [j, a] of [[i - 1, rand.u], [i - nu, rand.v]]) { const h = niv[i] > niv[j] ? i : j, l = h === i ? j : i; if (LOOP.has(soort[h]) && LOOP.has(soort[l]) && niv[h] - niv[l] > 1.2 && !a[i] && soort[h] !== S.TRAP && !(D.zaal && Math.abs(v - D.zaal.voor.v0) < 2)) val++; } } if (val) F.push('valZonderRand×' + val);
  return F; }
