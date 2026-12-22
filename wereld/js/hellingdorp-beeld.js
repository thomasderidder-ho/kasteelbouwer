/* Kasteelbouwer – hellingdorp in beeld: van raster (hellingdorp.js) naar driehoeken. Geen three.js nodig: er komt een lijst
   vlakken uit in vier groepen (massa, vloer, land, hout …), die de proefpagina of de wereld in een mesh zet. */
import { MOD, VAK, S, LOOP } from './hellingdorp.js';

import { gevels } from './hellingdorp-gevel.js';

export const DIK = .36;                                             // dikte van borstwering en tuinmuur (m)
export function maakVlakken() { const G = {}; return { G, vier(groep, A, B, C, D, o) { (G[groep] = G[groep] || []).push([A, B, C, D, o || null]); } }; }

export function bouwVlakken(D, V = maakVlakken()) {
  const { nu, nv, punt } = D.plan, { niv, soort, vol, rand } = D, ix = (u, v) => v * nu + u, P = (u, v, y) => { const [x, z] = punt(u, v); return [x, y, z, u, v]; };
  const GR = s => s === S.DAK ? 'dak' : s === S.TUIN ? 'aarde' : 'vloer';
  if (!D.openingen) gevels(D); const gaten = new Map(); for (const o of D.openingen) { const k = o.as + o.a; (gaten.get(k) || gaten.set(k, []).get(k)).push(o); }
  // bovenvlakken: rechthoeken binnen een vak van 8 × 8 modules, waar hoogte en eigenaar gelijk zijn
  const klaar = new Uint8Array(nu * nv);
  for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const i = ix(u, v); if (klaar[i] || soort[i] === S.LAND) continue; const zelfde = j => !klaar[j] && soort[j] === soort[i] && niv[j] === niv[i] && vol[j] === vol[i];
    const uM = Math.min(nu, (Math.floor(u / VAK) + 1) * VAK), vM = Math.min(nv, (Math.floor(v / VAK) + 1) * VAK); let u1 = u + 1; while (u1 < uM && zelfde(ix(u1, v))) u1++; let v1 = v + 1; lus: while (v1 < vM) { for (let q = u; q < u1; q++) if (!zelfde(ix(q, v1))) break lus; v1++; }
    for (let b = v; b < v1; b++) for (let a = u; a < u1; a++) klaar[ix(a, b)] = 1; const y = niv[i];
    V.vier(GR(soort[i]), P(u, v, y), P(u, v1, y), P(u1, v1, y), P(u1, v, y), { soort: soort[i], i, h: D.huis[i] }); }
  // het land: zachte hoogtes per roosterpunt
  const hp = (u, v) => { let s = 0, n = 0; for (const [a, b] of [[u - 1, v - 1], [u, v - 1], [u - 1, v], [u, v]]) { if (a < 0 || b < 0 || a >= nu || b >= nv) continue; const i = ix(a, b); if (soort[i] === S.LAND) { s += niv[i]; n++; } } return n ? s / n : 0; };
  D.landHoogte = hp;
  for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) if (soort[ix(u, v)] === S.LAND) V.vier('land', P(u, v, hp(u, v)), P(u, v + 1, hp(u, v + 1)), P(u + 1, v + 1, hp(u + 1, v + 1)), P(u + 1, v, hp(u + 1, v)));
  // gevels: het verschil tussen twee buurmodules
  const wand = (i, j) => { const a = niv[i], b = niv[j], li = soort[i] === S.LAND, lj = soort[j] === S.LAND; if (li && lj) return null; if (!li && !lj && Math.abs(a - b) < .005) return null; const hi = a >= b ? i : j, lo = hi === i ? j : i;
    let y1 = niv[hi], y0 = niv[lo]; if (soort[lo] === S.LAND) y0 -= 1.1; if (soort[hi] === S.LAND && soort[lo] === S.DAK) return null;
    return { y0, y1, kant: hi === i ? 1 : -1, hi, lo, sleutel: y0.toFixed(2) + y1.toFixed(2) + (hi === i) + vol[hi] + soort[hi] + (soort[lo] === S.LAND), land: soort[hi] === S.LAND }; };
  const strook = (vert) => { const A = vert ? nu : nv, B = vert ? nv : nu;
    for (let a = 1; a < A; a++) { let st = -1, w0 = null; for (let b = 0; b <= B; b++) { const i = b < B ? (vert ? ix(a, b) : ix(b, a)) : -1, w = i < 0 ? null : wand(i, vert ? i - 1 : i - nu);
      const y0L = w && (soort[w.lo] === S.LAND); if (w0 && (!w || w.land || w.sleutel !== w0.sleutel || b % VAK === 0)) { vlak(a, st, b, w0, vert); w0 = null; } if (w && !w0) { w0 = w; st = b; } } } };
  const vlak = (a, b0, b1, w, vert) => { const Q = (b, y) => vert ? P(a, b, y) : P(b, a, y), om = vert ? w.kant > 0 : w.kant < 0; const T = w.land ? b => Math.max(w.y0 + .05, (vert ? hp(a, b) : hp(b, a)) + .22) : () => w.y1;
    // een gevel met openingen: de muur wordt rond elk gat verdeeld in stroken
    const gat = w.land ? null : (gaten.get((vert ? 'u' : 'v') + a) || []).filter(o => o.b0 < b1 && o.b1 > b0 && o.y0 < w.y1 && o.y1 > w.y0 && o.kant === w.kant);
    if (gat?.length) { const info = { h: D.huis[w.hi], vol: vol[w.hi] }, X = [...new Set([b0, b1, ...gat.flatMap(o => [Math.max(b0, o.b0), Math.min(b1, o.b1)])])].sort((x, y) => x - y);
      for (let q = 0; q + 1 < X.length; q++) { const x0 = X[q], x1 = X[q + 1]; if (x1 - x0 < 1e-4) continue; let y = w.y0; for (const o of [...gat.filter(o2 => o2.b0 < x1 - 1e-4 && o2.b1 > x0 + 1e-4).sort((m, n) => m.y0 - n.y0), { y0: w.y1, y1: w.y1 }]) { const t = Math.min(o.y0, w.y1); if (t - y > .005) { const f = [Q(x0, y), Q(x1, y), Q(x1, t), Q(x0, t)]; if (!om) f.reverse(); V.vier('massa', ...f, info); } y = Math.max(y, o.y1); } } return; }
    const p = [Q(b0, w.y0), Q(b1, w.y0), Q(b1, T(b1)), Q(b0, T(b0))]; if (!om) p.reverse();
    if (w.land) { const e = w.kant * .7, R2 = (b, y) => vert ? P(a + e, b, y) : P(b, a + e, y), k = [Q(b0, T(b0)), Q(b1, T(b1)), R2(b1, T(b1)), R2(b0, T(b0))], m = [R2(b0, T(b0)), R2(b1, T(b1)), R2(b1, T(b1) - .6), R2(b0, T(b0) - .6)]; if (!om) { k.reverse(); m.reverse(); } V.vier('keermuur', ...k); V.vier('keermuur', ...m); }
    V.vier(soort[w.hi] === S.LAND || soort[w.hi] === S.TUIN ? 'keermuur' : 'massa', ...p, { h: soort[w.hi] === S.LAND ? D.huis[w.lo] : D.huis[w.hi], vol: vol[w.hi], a, b0, b1, vert, y0: niv[w.lo], y1: w.y1 }); };
  strook(true); strook(false);
  randVlakken(D, V, P);
  // de dag van elke opening: 25 cm diep in de muur, met een blad erachter
  for (const o of D.openingen) { const vert = o.as === 'u', d = .25 / MOD, p = (b, in2, y) => { const c = o.a + in2 * o.kant; return vert ? P(c, b, y) : P(b, c, y); }, om = vert ? o.kant > 0 : o.kant < 0, h = { h: o.huis, opening: o.soort }, f = (g, ...q) => { if (!om) q.reverse(); V.vier(g, ...q, h); };
    f('massa', p(o.b0, 0, o.y0), p(o.b0, d, o.y0), p(o.b0, d, o.y1), p(o.b0, 0, o.y1)); f('massa', p(o.b1, d, o.y0), p(o.b1, 0, o.y0), p(o.b1, 0, o.y1), p(o.b1, d, o.y1)); f('massa', p(o.b0, d, o.y1), p(o.b1, d, o.y1), p(o.b1, 0, o.y1), p(o.b0, 0, o.y1)); f('massa', p(o.b0, 0, o.y0), p(o.b1, 0, o.y0), p(o.b1, d, o.y0), p(o.b0, d, o.y0));
    f(o.soort === 'deur' ? 'hout' : 'donker', p(o.b0, d, o.y0), p(o.b1, d, o.y0), p(o.b1, d, o.y1), p(o.b0, d, o.y1)); }
  for (const p of D.poorten) { const i = ix(p.u0, p.v), kant = D.rand.kv[ix(p.u0 - 1, p.v)] || 1, a = p.v, b = p.v + kant * DIK / MOD; doos(V, P, p.u0 - .02, p.u1 + .02, Math.min(a, b), Math.max(a, b), p.y + 2.02, p.y + 2.35, 'massa', { h: p.huis }); }
  return V.G;
}

// een doos in roosterruimte (u0..u1, v0..v1, hoogte y0..y1)
export function doos(V, P, u0, u1, v0, v1, y0, y1, g, o) { const q = y => [P(u0, v0, y), P(u1, v0, y), P(u1, v1, y), P(u0, v1, y)], a = q(y0), b = q(y1);
  V.vier(g, a[0], b[0], b[1], a[1], o); V.vier(g, a[1], b[1], b[2], a[2], o); V.vier(g, a[2], b[2], b[3], a[3], o); V.vier(g, a[3], b[3], b[0], a[0], o); V.vier(g, b[0], b[3], b[2], b[1], o); V.vier(g, a[0], a[1], a[2], a[3], o); }

/* borstweringen en tuinmuren: een doorlopende muur van 0,3 m op de rand van de hoogste module. Buurstukken met weinig verschil lopen
   schuin in elkaar over (langs een trap daalt de muur mee), zoals met de hand gepleisterd. */
function randVlakken(D, V, P) { const { nu, nv } = D.plan, { niv, rand, soort } = D, ix = (u, v) => v * nu + u, d = DIK / MOD;
  for (const vert of [true, false]) { const H = vert ? rand.u : rand.v, K = vert ? rand.ku : rand.kv, stap = vert ? nu : 1, buur = vert ? 1 : nu;
    const top = i => niv[K[i] > 0 ? i : i - buur] + H[i], basis = i => niv[K[i] > 0 ? i : i - buur];
    const A = vert ? nu : nv, B = vert ? nv : nu;
    for (let a = 1; a < A; a++) { let st = null; const af = b => { if (!st) return; const j = b < B ? (vert ? ix(a, b) : ix(b, a)) : -1; st.c1 = j < 0 || !(H[j] && K[j] === st.k && Math.abs(top(j) - st.t) < .45); stuk(a, st.b, b, st, vert); st = null; };
      for (let b = 0; b <= B; b++) { const i = b < B ? (vert ? ix(a, b) : ix(b, a)) : -1; if (i < 0 || !H[i]) { af(b); continue; }
        const t = top(i), v0 = b > 0 && H[i - stap] && K[i - stap] === K[i] ? top(i - stap) : null, v1 = b < B - 1 && H[i + stap] && K[i + stap] === K[i] ? top(i + stap) : null;
        const y0 = v0 != null && Math.abs(v0 - t) < .45 ? (v0 + t) / 2 : t, y1 = v1 != null && Math.abs(v1 - t) < .45 ? (v1 + t) / 2 : t, bs = basis(i), vlakS = y0 === t && y1 === t;
        if (st && !(vlakS && st.plat && st.t === t && st.bs === bs && st.k === K[i] && b % VAK)) af(b);
        if (!st) st = { b, t, c0: b === 0 || !(H[i - stap] && K[i - stap] === K[i] && Math.abs(top(i - stap) - t) < .45), i, bs, k: K[i], y0, y1, plat: vlakS, open0: v0 == null || Math.abs(v0 - t) >= .45 || true, soort: soort[K[i] > 0 ? i : i - buur], h: D.huis[K[i] > 0 ? i : i - buur] }; else st.y1 = y1; }
      af(B); } }
  function stuk(a, b0, b1, s, vert) { const Q = (b, uit, y) => { const p = a + uit * d * s.k; return vert ? P(p, b, y) : P(b, p, y); }, g = s.soort === S.LAND ? 'keermuur' : 'massa', lo = s.bs - .02;
    const A0 = Q(b0, 0, lo), A1 = Q(b1, 0, lo), B0 = Q(b0, 1, lo), B1 = Q(b1, 1, lo), a0 = Q(b0, 0, s.y0), a1 = Q(b1, 0, s.y1), c0 = Q(b0, 1, s.y0), c1 = Q(b1, 1, s.y1), om = vert ? s.k > 0 : s.k < 0, o = { rand: 1, h: s.h };
    const f = (x, y, z, w) => om ? V.vier(g, x, y, z, w, o) : V.vier(g, w, z, y, x, o);
    f(A0, A1, a1, a0); f(B1, B0, c0, c1); f(a0, a1, c1, c0); if (s.c0) f(B0, A0, a0, c0); if (s.c1) f(A1, B1, c1, a1); } }

/* hemellicht per hoekpunt: hoeveel van de hemel een punt ziet boven de massa's eromheen (0..1). Goedkoop: een horizon in 8 richtingen
   over het raster. Geeft stegen, hoven en de voet van een muur hun diepte, zonder dure schermeffecten. */
const RI = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4 + .2), Math.sin(k * Math.PI / 4 + .2)]), AF = [.8, 1.6, 3, 5, 8, 13, 20];
export function hemel(D, A, B, C, E) { const { nu, nv } = D.plan, niv = D.niv, e1 = [(B[3] - A[3]) * MOD, B[1] - A[1], (B[4] - A[4]) * MOD], e2 = [(E[3] - A[3]) * MOD, E[1] - A[1], (E[4] - A[4]) * MOD], e3 = [(C[3] - A[3]) * MOD, C[1] - A[1], (C[4] - A[4]) * MOD];
  let n = [e1[1] * e3[2] - e1[2] * e3[1], e1[2] * e3[0] - e1[0] * e3[2], e1[0] * e3[1] - e1[1] * e3[0]]; if (Math.hypot(...n) < 1e-6) n = [e3[1] * e2[2] - e3[2] * e2[1], e3[2] * e2[0] - e3[0] * e2[2], e3[0] * e2[1] - e3[1] * e2[0]];
  const l = Math.hypot(...n) || 1, nx = n[0] / l, ny = n[1] / l, nz = n[2] / l, mu = (A[3] + B[3] + C[3] + E[3]) / 4, mv = (A[4] + B[4] + C[4] + E[4]) / 4;
  return [A, B, C, E].map(p => { const u = p[3] + nx * .6 + (mu - p[3]) * .04, v = p[4] + nz * .6 + (mv - p[4]) * .04, y = p[1] + .05; let s = 0, w = 0;
    for (const [dx, dz] of RI) { const vlak = Math.max(0, ny) * .6 + Math.max(0, nx * dx + nz * dz); if (vlak < .02) continue; let h = 0; for (const a of AF) { const a2 = Math.floor(u + dx * a), b2 = Math.floor(v + dz * a); if (a2 < 0 || b2 < 0 || a2 >= nu || b2 >= nv) break; const t = (niv[b2 * nu + a2] - y) / (a * MOD); if (t > h) h = t; } s += (1 - h / Math.sqrt(1 + h * h)) * vlak; w += vlak; }
    return w ? s / w : .5; }); }
