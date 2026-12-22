/* Vaste camera's voor het hellingdorp: overzicht, silhouet vanaf zee, steeg en trap op ooghoogte, dichtbij, van boven. */
import { MOD, S } from './hellingdorp.js';
export function cameras(D, hoogte) { const { plan } = D, { punt, cu, cv, as, midden, L0 } = plan, h = as[as.length >> 1].h, op = [Math.cos(h), Math.sin(h)], la = [Math.sin(h), -Math.cos(h)];
  const W = (b, l, y) => [midden[0] + op[0] * b + la[0] * l, y, midden[1] + op[1] * b + la[1] * l];
  const oog = (u, v) => { const [x, z] = punt(u + .5, v + .5), i = Math.round(v) * plan.nu + Math.round(u); return [x, D.niv[i] + 1.65, z]; };
  // de langste bebouwde steeg en de trap met de meeste huizen ernaast
  const huisBij = (u, v) => D.soort[v * plan.nu + u] === S.DAK; let bs = null, st = null;
  for (const t of D.trappen) { let s = 0; for (let v = t.v0; v < t.v1; v++) s += huisBij(t.u0 - 1, v) + huisBij(t.u1, v); s -= Math.abs(t.u0 - cu) * .02; if (!st || s > st.s) st = { ...t, s }; }
  for (const p of plan.kavels) { if (!D.nodig.has(p.id) || p.trap || p.plein) continue; let s = 0; const st2 = plan.stroken.get(p.k).kav, r = [-3, -2, -1, 0, 1, 2, 3].map(q => st2[p.i + q]).filter(o => o && D.huizen.some(H => H.id === o.id)); s = r.length + (plan.kavels.filter(o => o.k === p.k - 1 && Math.abs(o.u0 - p.u0) < 30 && D.huizen.some(H => H.id === o.id)).length); s -= Math.abs(p.k) * .1; if (!bs || s > bs.s) bs = { p, s }; }
  const sv = u => { for (const p of plan.stroken.get(bs.p.k).kav) if (u >= p.u0 && u < p.u1) return p.v0 + p.breed / 2; return bs.p.v0 + 2; };
  if (!bs) { const p = plan.plein[0]; bs = { p, s: 0 }; }
  if (!st) st = { u0: bs.p.u0 + 3, u1: bs.p.u0 + 5, v0: bs.p.v0 + 3, v1: bs.p.v0 + 9 };
  const su = Math.round((bs.p.u0 + bs.p.u1) / 2), um = Math.floor((st.u0 + st.u1) / 2), mk = (a, b, o) => ({ van: oog(...a), naar: (p => [p[0], p[1] - .35, p[2]])(oog(...b)), fov: 68, ...o }), C = {};
  C.overzicht = { van: W(-52, 44, L0 + 34), naar: W(2, 0, L0), fov: 40 };
  C.zee = { van: W(-78, -14, 6), naar: W(0, 0, L0 + 1), fov: 36 };
  C.dichtbij = { van: W(-24, -20, L0 + 11), naar: W(3, 3, L0 + 1), fov: 45 };
  C.neer = { van: W(26, 22, L0 + 26), naar: W(-6, -4, L0 - 2), fov: 48 };
  C.steeg = mk([su - 11, sv(su - 11)], [su + 8, sv(su + 8)]);
  C.trap = mk([um, st.v0 - 3], [um, st.v0 + 10], {}); C.trap.naar[1] += 1.2;
  C.trapaf = mk([um, st.v1 + 1], [um, st.v0 - 4]);
  C.boven = { van: W(-1, 0, L0 + 105), naar: W(0, 0, L0), fov: 42 };
  return C; }
