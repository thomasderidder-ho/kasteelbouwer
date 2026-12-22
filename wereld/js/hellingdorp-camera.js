/* Vaste camera's voor het hellingdorp: overzicht, silhouet vanaf zee, steeg en trap op ooghoogte, dichtbij, van boven. */
import { MOD, S, LOOP } from './hellingdorp.js';
export function cameras(D, hoogte) { const { plan } = D, { punt, cu, cv, as, midden, L0 } = plan, h = as[as.length >> 1].h, op = [Math.cos(h), Math.sin(h)], la = [Math.sin(h), -Math.cos(h)];
  const W = (b, l, y) => [midden[0] + op[0] * b + la[0] * l, y, midden[1] + op[1] * b + la[1] * l];
  // op ooghoogte: de dichtstbijzijnde plek waar men echt loopt, met een halve meter vrij rondom
  const loopt = (u, v) => LOOP.has(D.soort[v * plan.nu + u]), oog = (u, v) => { u = Math.round(u); v = Math.round(v); let b = null, bs = 1e9; for (let dv = -8; dv <= 8; dv++) for (let du = -5; du <= 5; du++) { const a = u + du, c = v + dv; if (!loopt(a, c)) continue; const s = Math.hypot(du, dv) + (loopt(a, c - 1) && loopt(a, c + 1) ? 0 : 2.5) + (loopt(a - 1, c) && loopt(a + 1, c) ? 0 : 2.5); if (s < bs) { bs = s; b = [a, c]; } } if (b) [u, v] = b;
    const [x, z] = punt(u + .5, v + .5), i = v * plan.nu + u; return [x, D.niv[i] + 1.65, z]; };
  // de langste bebouwde steeg en de trap met de meeste huizen ernaast
  const huisBij = (u, v) => D.soort[v * plan.nu + u] === S.DAK; let bs = null, st = null;
  for (const t of D.trappen) { if (t.eigen != null && D.trappen.some(q => q.eigen == null)) continue; let s = 0; for (let v = t.v0; v < t.v1; v++) s += huisBij(t.u0 - 1, v) + huisBij(t.u1, v); s -= Math.abs(t.u0 - cu) * .02; if (!st || s > st.s) st = { ...t, s }; }
  for (const p of plan.kavels) { if (!D.nodig.has(p.id) || p.trap || p.plein) continue; let s = 0; const st2 = plan.stroken.get(p.k).kav, r = [-3, -2, -1, 0, 1, 2, 3].map(q => st2[p.i + q]).filter(o => o && D.huizen.some(H => H.id === o.id)); s = r.length + (plan.kavels.filter(o => o.k === p.k - 1 && Math.abs(o.u0 - p.u0) < 30 && D.huizen.some(H => H.id === o.id)).length); s -= Math.abs(p.k) * .1; if (!bs || s > bs.s) bs = { p, s }; }
  const sv = u => { for (const p of plan.stroken.get(bs.p.k).kav) if (u >= p.u0 && u < p.u1) return p.v0 + p.breed / 2; return bs.p.v0 + 2; };
  if (!bs) { const p = plan.plein[0]; bs = { p, s: 0 }; }
  if (!st) st = { u0: bs.p.u0 + 3, u1: bs.p.u0 + 5, v0: bs.p.v0 + 3, v1: bs.p.v0 + 9 };
  const su = Math.round((bs.p.u0 + bs.p.u1) / 2), um = Math.floor((st.u0 + st.u1) / 2), mk = (a, b, o) => ({ van: oog(...a), naar: (p => [p[0], p[1] - .35, p[2]])(oog(...b)), fov: 68, ...o }), C = {};
  C.overzicht = { van: W(-52, 44, L0 + 34), naar: W(2, 0, L0), fov: 40 };
  C.zee = { van: W(-78, -14, 6), naar: W(0, 0, L0 + 1), fov: 36 };
  C.dichtbij = { van: W(-24, -20, L0 + 11), naar: W(3, 3, L0 + 1), fov: 45 };
  C.neer = { van: W(26, 22, L0 + 26), naar: W(-6, -4, L0 - 2), fov: 48 };
  // de steeg: de plek op ooghoogte met een lange vrije blik, wat ruimte opzij en deuren langs de weg
  { const { nu, nv } = plan, hoog = (u, v, y) => { const i = Math.floor(v) * nu + Math.floor(u); return u < 1 || v < 1 || u >= nu - 1 || v >= nv - 1 || D.niv[i] > y - .25; }, deuren = (D.openingen || []).filter(o => o.soort === 'deur' && o.as === 'v'); let b = null;
    for (const p of plan.kavels) { if (!D.nodig.has(p.id) || p.trap) continue; for (let u = p.u0; u < p.u1; u += 2) for (let v = p.v0; v < p.v0 + p.breed; v++) { const i = v * nu + u; if (!loopt(u, v) || !loopt(u, v + 1) || !loopt(u, v - 1)) continue; const y = D.niv[i] + 1.65; for (const h2 of [-.12, 0, .12, Math.PI - .12, Math.PI, Math.PI + .12]) { const a = [Math.cos(h2), Math.sin(h2)], vrij = (x, z) => { let d = 0; while (d < 34 && !hoog(u + .5 + x * d, v + .5 + z * d, y)) d++; return d; }; const f = Math.min(vrij(...a), vrij(Math.cos(h2 + .16), Math.sin(h2 + .16)), vrij(Math.cos(h2 - .16), Math.sin(h2 - .16))); if (f < 10) continue; const zij = [.5, -.5, .8, -.8].map(k => vrij(Math.cos(h2 + k), Math.sin(h2 + k))), ruim = Math.min(...zij); if (ruim < 2) continue;   // niet met de neus tegen een muur
      let wand = 0; for (let d = 2; d < 22; d += 2) { const w = Math.round(u + a[0] * d), w2 = Math.round(v + a[1] * d); for (const t of [1, -1]) for (let q = 1; q < 6; q++) if (hoog(w, w2 + t * q, y + .8)) { wand++; break; } } const de = deuren.filter(o => { const d = (o.b0 - u) * a[0]; return d > 3 && d < 20 && o.a > v && o.a - v < 7; }).length, s = wand + Math.min(de, 4) * 1.5 + Math.min(f, 24) * .12 + Math.min(ruim, 5) * 1.2 + Math.min(Math.max(...zij), 12) * .15; if (!b || s > b.s) b = { s, u, v, a, y }; } } }
    if (b) { const x = punt(b.u + .5, b.v + .5), n = punt(b.u + .5 + b.a[0] * 14, b.v + .5 + b.a[1] * 14); C.steeg = { van: [x[0], b.y, x[1]], naar: [n[0], b.y - .25, n[1]], fov: 62 }; } else C.steeg = mk([su - 11, sv(su - 11)], [su + 8, sv(su + 8)]); }
  C.trap = mk([um, st.v0 - 3], [um, st.v0 + 10], {}); C.trap.naar[1] += .5;
  C.trapaf = mk([um, st.v1 + 1], [um, st.v0 - 4]);
  C.boven = { van: W(-1, 0, L0 + 105), naar: W(0, 0, L0), fov: 42 };
  return C; }
