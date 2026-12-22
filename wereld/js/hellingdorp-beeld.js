/* Kasteelbouwer – hellingdorp in beeld: van raster (hellingdorp.js) naar driehoeken. Geen three.js nodig: er komt een lijst
   vlakken uit in vier groepen (massa, vloer, land, hout …), die de proefpagina of de wereld in een mesh zet. */
import { MOD, VAK, S, LOOP } from './hellingdorp.js';
import { gevels } from './hellingdorp-gevel.js';

const HR = .5;                                                      // straal van een afgeronde hoek (modules)
export const DIK = .36;                                             // dikte van borstwering en tuinmuur (m)
export function maakVlakken() { const G = {}; return { G, vier(groep, A, B, C, D, o) { (G[groep] = G[groep] || []).push([A, B, C, D, o ? { ...o } : null]); } }; }

export function bouwVlakken(D, V = maakVlakken()) {
  const { nu, nv, punt } = D.plan, { niv, soort, vol, rand } = D, ix = (u, v) => v * nu + u, P = (u, v, y) => { const [x, z] = punt(u, v); return [x, y, z, u, v]; };
  const GR = s => s === S.DAK ? 'dak' : s === S.TUIN ? 'aarde' : 'vloer';
  if (!D.openingen) gevels(D); const gaten = new Map(); for (const o of D.openingen) { const k = o.as + o.a; (gaten.get(k) || gaten.set(k, []).get(k)).push(o); }
  // afgeronde hoeken: waar twee gevels van een volume samenkomen, wordt de hoek met een straal van 25 cm rondgepleisterd (kalklaag op kalklaag)
  const hoeken = D.hoeken = new Map(); for (let v = 1; v < nv - 1; v++) for (let u = 1; u < nu - 1; u++) { const i = ix(u, v); if (soort[i] !== S.DAK) continue; for (const [su, sv] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const du = su ? 1 : -1, dv = sv ? nu : -nu, b = j => niv[j] - (soort[j] === S.LAND ? 1.1 : 0), m = Math.max(b(i + du), b(i + dv), b(i + du + dv)); if (niv[i] - m > 1.05) hoeken.set(i * 4 + su + sv * 2, { u: u + su, v: v + sv, du: -du, dv: sv ? -1 : 1, m, y: niv[i], i }); } }
  // bovenvlakken: rechthoeken binnen een vak van 8 × 8 modules, waar hoogte en eigenaar gelijk zijn
  const klaar = new Uint8Array(nu * nv);
  for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const i = ix(u, v); if (klaar[i] || soort[i] === S.LAND) continue; const zelfde = j => !klaar[j] && soort[j] === soort[i] && niv[j] === niv[i] && vol[j] === vol[i];
    const uM = Math.min(nu, (Math.floor(u / VAK) + 1) * VAK), vM = Math.min(nv, (Math.floor(v / VAK) + 1) * VAK); let u1 = u + 1; while (u1 < uM && zelfde(ix(u1, v))) u1++; let v1 = v + 1; lus: while (v1 < vM) { for (let q = u; q < u1; q++) if (!zelfde(ix(q, v1))) break lus; v1++; }
    for (let b = v; b < v1; b++) for (let a = u; a < u1; a++) klaar[ix(a, b)] = 1; const y = niv[i];
    const c = (a, b, su, sv) => { const k = hoeken.get(ix(a - su, b - sv) * 4 + su + sv * 2), e = k ? HR * .3 : 0; return P(a + (su ? -e : e), b + (sv ? -e : e), y); };
    V.vier(GR(soort[i]), c(u, v, 0, 0), c(u, v1, 0, 1), c(u1, v1, 1, 1), c(u1, v, 1, 0), { soort: soort[i], i, h: D.huis[i] }); }
  // het land: zachte hoogtes per roosterpunt
  const hp = (u, v) => { let s = 0, n = 0; for (const [a, b] of [[u - 1, v - 1], [u, v - 1], [u - 1, v], [u, v]]) { if (a < 0 || b < 0 || a >= nu || b >= nv) continue; const i = ix(a, b); if (soort[i] === S.LAND) { s += niv[i]; n++; } } return n ? s / n : 0; };
  D.landHoogte = hp;
  // rots: waar de helling vrij ligt, breekt de ondergrond in banken door het gras; vlak bij muren blijft de grond glad
  const ver = new Uint8Array(nu * nv).fill(9); { let Q = []; for (let i = 0; i < nu * nv; i++) if (soort[i] !== S.LAND || D.pad?.[i]) { ver[i] = 0; Q.push(i); } for (let d = 1; d < 9; d++) { const N2 = []; for (const i of Q) for (const j of [i - 1, i + 1, i - nu, i + nu]) if (j >= 0 && j < nu * nv && ver[j] > d) { ver[j] = d; N2.push(j); } Q = N2; } }
  const h2 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, ruis = (x, y) => { const a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g); return (h2(a, b) * (1 - s) + h2(a + 1, b) * s) * (1 - t) + (h2(a, b + 1) * (1 - s) + h2(a + 1, b + 1) * s) * t; };
  const rotsOp = (u, v) => { const i = ix(Math.min(u, nu - 1), Math.min(v, nv - 1)), d = Math.min(ver[i], ver[ix(Math.max(0, u - 1), Math.max(0, v - 1))]), rand2 = Math.min(u, v, nu - u, nv - v); if (d < 2 || rand2 < 6) return 0; const f = Math.min(1, (d - 1) / 3) * Math.min(1, (rand2 - 5) / 8), m = ruis(u * .045 + 3, v * .1 + D.plan.seed) * .62 + ruis(u * .16 + v * .05, v * .24) * .38; return Math.max(0, Math.min(1, (m - .6) / .14)) * f; };
  const padOp = (u, v) => { if (!D.pad) return 0; let s = 0; for (const [a, b] of [[u - 1, v - 1], [u, v - 1], [u - 1, v], [u, v]]) if (a >= 0 && b >= 0 && a < nu && b < nv) s += D.pad[ix(a, b)]; return s / 4; };
  const rh = (u, v) => { const r = rotsOp(u, v); if (!r) return hp(u, v); const y = hp(u, v), b = 1.5, w = ruis(u * .1, v * .1) * 1.6 + ruis(u * .3, v * .3) * .3, t = y / b + w, k = Math.floor(t), e = t - k, trap = (k + Math.min(1, Math.max(0, (e - .5) / .35)) - w) * b; return y + (trap - y + .45 + (ruis(u * .55, v * .55) - .5) * .5) * r; };
  for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) if (soort[ix(u, v)] === S.LAND) V.vier('land', P(u, v, rh(u, v)), P(u, v + 1, rh(u, v + 1)), P(u + 1, v + 1, rh(u + 1, v + 1)), P(u + 1, v, rh(u + 1, v)), { pads: [[u, v], [u, v + 1], [u + 1, v + 1], [u + 1, v]].map(([a, b]) => padOp(a, b) || -rotsOp(a, b)) });
  // gevels: het verschil tussen twee buurmodules
  const wand = (i, j) => { const a = niv[i], b = niv[j], li = soort[i] === S.LAND, lj = soort[j] === S.LAND; if (li && lj) return null; if (!li && !lj && Math.abs(a - b) < .005) return null; const hi = a >= b ? i : j, lo = hi === i ? j : i;
    let y1 = niv[hi], y0 = niv[lo]; if (soort[lo] === S.LAND) y0 -= 1.1; if (soort[hi] === S.LAND && soort[lo] === S.DAK) return null;
    return { y0, y1, kant: hi === i ? 1 : -1, hi, lo, sleutel: y0.toFixed(2) + y1.toFixed(2) + (hi === i) + vol[hi] + soort[hi] + (soort[lo] === S.LAND), land: soort[hi] === S.LAND }; };
  const strook = (vert) => { const A = vert ? nu : nv, B = vert ? nv : nu;
    for (let a = 1; a < A; a++) { let st = -1, w0 = null; for (let b = 0; b <= B; b++) { const i = b < B ? (vert ? ix(a, b) : ix(b, a)) : -1, w = i < 0 ? null : wand(i, vert ? i - 1 : i - nu);
      const y0L = w && (soort[w.lo] === S.LAND); if (w0 && (!w || w.land || w.sleutel !== w0.sleutel || b % VAK === 0)) { vlak(a, st, b, w0, vert); w0 = null; } if (w && !w0) { w0 = w; st = b; } } } };
  const vlak = (a, b0, b1, w, vert) => { const Q = (b, y) => vert ? P(a, b, y) : P(b, a, y), om = vert ? w.kant > 0 : w.kant < 0; const T = w.land ? b => Math.max(w.y0 + .05, (vert ? hp(a, b) : hp(b, a)) + .22) : () => w.y1;
    const hi = b => { const c = w.kant > 0 ? a : a - 1; return vert ? ix(c, b) : ix(b, c); }, hk = (b, eind) => hoeken.get(hi(eind ? b - 1 : b) * 4 + (vert ? (w.kant > 0 ? 0 : 1) + eind * 2 : eind + (w.kant > 0 ? 0 : 2))), h0 = hk(b0, 0), h1 = hk(b1, 1);
    const info = { h: soort[w.hi] === S.LAND ? D.huis[w.lo] : D.huis[w.hi], vol: vol[w.hi], a, b0, b1, vert, y0: niv[w.lo], y1: w.y1 }, groep = soort[w.hi] === S.LAND || soort[w.hi] === S.TUIN ? 'keermuur' : 'massa';
    const paneel = (x0, x1, ya, yb) => { const Y = [ya, ...[h0 && x0 === b0 ? h0.m : null, h1 && x1 === b1 ? h1.m : null].filter(m => m != null && m > ya + .01 && m < yb - .01).sort((m, n) => m - n), yb]; for (let q = 0; q + 1 < Y.length; q++) { const l = h0 && x0 === b0 && Y[q] > h0.m - .02 ? x0 + HR : x0 > b0 ? x0 - .006 : x0, r = h1 && x1 === b1 && Y[q] > h1.m - .02 ? x1 - HR : x1 < b1 ? x1 + .006 : x1, yo = Y[q] - .004, f = [Q(l, yo), Q(r, yo), Q(r, Y[q + 1]), Q(l, Y[q + 1])]; if (!om) f.reverse(); V.vier(groep, ...f, info); } };
    // een gevel met openingen: de muur wordt rond elk gat verdeeld in stroken
    const gat = w.land ? null : (gaten.get((vert ? 'u' : 'v') + a) || []).filter(o => o.b0 < b1 && o.b1 > b0 && o.y0 < w.y1 && o.y1 > w.y0 && o.kant === w.kant);
    if (gat?.length) { const X = [...new Set([b0, b1, ...gat.flatMap(o => [Math.max(b0, o.b0), Math.min(b1, o.b1)])])].sort((x, y) => x - y);
      for (let q = 0; q + 1 < X.length; q++) { const x0 = X[q], x1 = X[q + 1]; if (x1 - x0 < 1e-4) continue; let y = w.y0; for (const o of [...gat.filter(o2 => o2.b0 < x1 - 1e-4 && o2.b1 > x0 + 1e-4).sort((m, n) => m.y0 - n.y0), { y0: w.y1, y1: w.y1 }]) { const t = Math.min(o.y0, w.y1); if (t - y > .005) paneel(x0, x1, y, t); y = Math.max(y, o.y1); } } return; }
    if (!w.land) { paneel(b0, b1, w.y0, w.y1); return; }
    const p = [Q(b0, w.y0), Q(b1, w.y0), Q(b1, T(b1)), Q(b0, T(b0))]; if (!om) p.reverse();
    { const e = w.kant * .7, R2 = (b, y) => vert ? P(a + e, b, y) : P(b, a + e, y), k = [Q(b0, T(b0)), Q(b1, T(b1)), R2(b1, T(b1)), R2(b0, T(b0))], m = [R2(b0, T(b0)), R2(b1, T(b1)), R2(b1, T(b1) - .6), R2(b0, T(b0) - .6)]; if (!om) { k.reverse(); m.reverse(); } V.vier('keermuur', ...k); V.vier('keermuur', ...m); }
    V.vier('keermuur', ...p, info); };
  strook(true); strook(false);
  randVlakken(D, V, P);
  for (const k of hoeken.values()) { const kr = D.volumes[vol[k.i]].kruin || 0, p = (t, y) => { const h = t * Math.PI / 4, x = HR * (1 - Math.sin(h)), z = HR * (1 - Math.cos(h)); return P(k.u + k.du * x, k.v + k.dv * z, y); }, top = k.y + kr, om = k.du * k.dv < 0, o = { h: D.huis[k.i], vol: vol[k.i] }, d = DIK / MOD, f = (g, ...q) => V.vier(g, ...(om ? q : q.reverse()), o);
    for (let t = 0; t < 2; t++) for (const [a, b] of [[top - .07, k.y], [k.y, k.m]]) f('massa', p(t, a), p(t + 1, a), p(t + 1, b), p(t, b));
    { const e = .2 * d, p2 = t => { const h = t * Math.PI / 4, r = HR - e; return P(k.u + k.du * (HR - r * Math.sin(h)), k.v + k.dv * (HR - r * Math.cos(h)), top); }, z = (...q) => V.vier('massa', ...(om ? q : q.reverse()), { ...o, zacht: 1 }); for (let t = 0; t < 2; t++) z(p2(t), p2(t + 1), p(t + 1, top - .07), p(t, top - .07)); z(P(k.u + k.du * d, k.v + k.dv * d, top), p2(2), p2(1), p2(0)); }
    f('vloer', P(k.u, k.v, k.m + .004), p(0, k.m + .004), p(1, k.m + .004), p(2, k.m + .004)); }
  // de dag van elke opening: 25 cm diep in de muur, met een blad erachter
  for (const o of D.openingen) { const vert = o.as === 'u', d = (o.boog ? .45 : .25) / MOD, p = (b, in2, y) => { const c = o.a + in2 * o.kant; return vert ? P(c, b, y) : P(b, c, y); }, om = vert ? o.kant > 0 : o.kant < 0, h = { h: o.huis, opening: o.soort }, f = (g, ...q) => { if (!om) q.reverse(); V.vier(g, ...q, h); };
    f('massa', p(o.b0, 0, o.y0), p(o.b0, d, o.y0), p(o.b0, d, o.y1), p(o.b0, 0, o.y1)); f('massa', p(o.b1, d, o.y0), p(o.b1, 0, o.y0), p(o.b1, 0, o.y1), p(o.b1, d, o.y1)); if (o.boog) { const n = 8, r = (o.b1 - o.b0) / 2, pt = q => { const t = Math.PI * (1 - q / n); return [o.b0 + r + r * Math.cos(t), o.boog + r * MOD * Math.sin(t)]; }; for (let q = 0; q < n; q++) { const [a, ya] = pt(q), [b, yb] = pt(q + 1); f('massa', p(a, 0, ya), p(b, 0, yb), p(b, 0, o.y1), p(a, 0, o.y1)); f('massa', p(a, d, ya), p(b, d, yb), p(b, 0, yb), p(a, 0, ya)); } }
    else f('massa', p(o.b0, d, o.y1), p(o.b1, d, o.y1), p(o.b1, 0, o.y1), p(o.b0, 0, o.y1)); f('massa', p(o.b0, 0, o.y0), p(o.b1, 0, o.y0), p(o.b1, d, o.y0), p(o.b0, d, o.y0));
    f(o.soort === 'deur' || o.dicht ? 'hout' : 'donker', p(o.b0, d, o.y0), p(o.b1, d, o.y0), p(o.b1, d, o.y1), p(o.b0, d, o.y1)); }
  for (const l of D.ladders || []) { const uit = -l.kant * 1.5, p = (b, t, y) => { const c = l.a + uit * t; return l.as === 'u' ? P(c, b, y) : P(b, c, y); }, h = l.y1 - l.y0 + .7, o = { h: l.huis }, balk = (b0, t0, y0, b1, t1, y1, d, e) => { const A = [p(b0, t0, y0), p(b0 + d, t0, y0), p(b0 + d, t0 - e, y0), p(b0, t0 - e, y0)], B = [p(b1, t1, y1), p(b1 + d, t1, y1), p(b1 + d, t1 - e, y1), p(b1, t1 - e, y1)]; for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; V.vier('hout', A[q], A[r], B[r], B[q], o); V.vier('hout', B[q], B[r], A[r], A[q], o); } };
    for (const s of [-.45, .35]) balk(l.b + s, 1, l.y0, l.b + s, .06 - .1, l.y0 + h, .13, .06); for (let q = 1; q * .32 < h - .1; q++) { const f = q * .32 / h, t = 1 - f * 1.04, y = l.y0 + q * .32, R = [p(l.b - .4, t, y), p(l.b + .45, t, y), p(l.b + .45, t, y + .06), p(l.b - .4, t, y + .06)], R2 = [p(l.b - .4, t - .06, y + .06), p(l.b + .45, t - .06, y + .06)]; V.vier('hout', ...R, o); V.vier('hout', ...[...R].reverse(), o); V.vier('hout', R[3], R[2], R2[1], R2[0], o); V.vier('hout', R2[0], R2[1], R[2], R[3], o); } }
  // één schouw per huis: rechte schacht met een platte steen, op de kop van de keuken of tegen de achterwand van de oudste kamer
  for (const H of D.huizen) { if (H.stadium < 1) continue; const L = H.vols.map(q => D.volumes[q]), W = L.find(q => q.rol === 'keuken') || L[0], s = H.id % 2, hoog = L.some(q => q.laag); let a = s ? W.u0 + 1 : W.u1 - 2, b = W.v1 - 2; if (soort[ix(a, b)] !== S.DAK || vol[ix(a, b)] !== W.id) { b = W.v0 + 1; if (soort[ix(a, b)] !== S.DAK) continue; } const y = niv[ix(a, b)], t = y + W.kruin + [.35, .5, .7, .9][H.id % 4], sm = H.id % 3 === 0 ? .2 : 0, o = { h: H.id, schouw: 1 };
    doos(V, P, a - .02 + sm, a + 1.02 - sm, b, b + 1, y - .05, t, 'massa', o); doos(V, P, a + .1, a + .4, b + .1, b + .9, t, t + .16, 'massa', o); doos(V, P, a + .65, a + .95, b + .1, b + .9, t, t + .16, 'massa', o); doos(V, P, a - .04, a + 1.04, b - .04, b + 1.04, t + .16, t + .21, 'massa', o); }
  for (const b of D.over || []) { const n = 6, zo = b.vloer + 1.95, kr = b.vloer + 2.42, o = { h: b.huis, vol: b.vol, licht: 1 }, bi = { ...o, licht: .78 }, a = b.v0 + 1, L = b.v1 - a, pt = q => [a + L * q / n, zo + (kr - zo) * Math.sin(Math.PI * q / n)];   // van de voet op het lagere dak tot de gevel
    const u0 = b.u0, u1 = b.u1, T = b.top; V.vier('massa', P(u0, b.v0, b.laag - .05), P(u0, b.v0, T), P(u1, b.v0, T), P(u1, b.v0, b.laag - .05), o); V.vier('massa', P(u1, a, b.laag - .3), P(u1, a, zo), P(u0, a, zo), P(u0, a, b.laag - .3), bi);
    for (const [u, k] of [[u0, 0], [u1, 1]]) { const f = (...q) => V.vier('massa', ...(k ? q : q.reverse()), o); f(P(u, a, b.laag - .3), P(u, b.v0, b.laag - .3), P(u, b.v0, T), P(u, a, T)); for (let q = 0; q < n; q++) { const [v, y] = pt(q), [w, z] = pt(q + 1); f(P(u, w, z), P(u, v, y), P(u, v, T), P(u, w, T)); } }
    for (let q = 0; q < n; q++) { const [v, y] = pt(q), [w, z] = pt(q + 1); V.vier('massa', P(u0, v, y), P(u1, v, y), P(u1, w, z), P(u0, w, z), bi); } V.vier('dak', P(u0, b.v0, T), P(u0, b.v1, T), P(u1, b.v1, T), P(u1, b.v0, T), o);
    doos(V, P, u0, u1, b.v0, b.v0 + .7, T - .02, T + .5, 'massa', o); for (const u of [u0, u1 - .7]) doos(V, P, u, u + .7, b.v0 + .7, b.v1, T - .02, T + .5, 'massa', o); }
  for (const p of D.poorten) { if (!p.hoog) continue; const i = ix(p.u0, p.v), kant = D.rand.kv[ix(p.u0 - 1, p.v)] || 1, a = p.v, b = p.v + kant * DIK / MOD; doos(V, P, p.u0 - .02, p.u1 + .02, Math.min(a, b), Math.max(a, b), p.y + 1.95, p.y + 2.2, 'massa', { h: p.huis }); }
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
    for (let a = 1; a < A; a++) { let st = null; const af = b => { if (!st) return; const j = b < B ? (vert ? ix(a, b) : ix(b, a)) : -1; st.r1 = hoekBij(a, b - 1, 1, st.k, vert); st.c1 = !st.r1 && (j < 0 || !(H[j] && K[j] === st.k && Math.abs(top(j) - st.t) < .45)); stuk(a, st.b, b, st, vert); st = null; };
      for (let b = 0; b <= B; b++) { const i = b < B ? (vert ? ix(a, b) : ix(b, a)) : -1; if (i < 0 || !H[i]) { af(b); continue; }
        const t = top(i), v0 = b > 0 && H[i - stap] && K[i - stap] === K[i] ? top(i - stap) : null, v1 = b < B - 1 && H[i + stap] && K[i + stap] === K[i] ? top(i + stap) : null;
        const y0 = v0 != null && Math.abs(v0 - t) < .45 ? (v0 + t) / 2 : t, y1 = v1 != null && Math.abs(v1 - t) < .45 ? (v1 + t) / 2 : t, bs = basis(i), vlakS = y0 === t && y1 === t;
        if (st && !(vlakS && st.plat && st.t === t && st.bs === bs && st.k === K[i] && b % VAK)) af(b);
        if (!st) st = { b, t, r0: hoekBij(a, b, 0, K[i], vert), c0: !hoekBij(a, b, 0, K[i], vert) && (b === 0 || !(H[i - stap] && K[i - stap] === K[i] && Math.abs(top(i - stap) - t) < .45)), i, bs, k: K[i], y0, y1, plat: vlakS, open0: v0 == null || Math.abs(v0 - t) >= .45 || true, soort: soort[K[i] > 0 ? i : i - buur], h: D.huis[K[i] > 0 ? i : i - buur] }; else st.y1 = y1; }
      af(B); } }
  function hoekBij(a, b, eind, k, vert) { const c = k > 0 ? a : a - 1, i = vert ? ix(c, b) : ix(b, c); return D.hoeken.has(i * 4 + (vert ? (k > 0 ? 0 : 1) + eind * 2 : eind + (k > 0 ? 0 : 2))); }
  function stuk(a, b0, b1, s, vert) { const Q = (b, uit, y) => { const p = a + uit * d * s.k; return vert ? P(p, b, y) : P(b, p, y); }, g = s.soort === S.LAND ? 'keermuur' : 'massa', lo = s.bs - .02;
    const e0 = b0 + (s.r0 ? HR : s.c0 ? -.012 : 0), e1 = b1 - (s.r1 ? HR : s.c1 ? -.012 : 0), A0 = Q(e0, 0, lo), A1 = Q(e1, 0, lo), B0 = Q(b0, 1, lo), B1 = Q(b1, 1, lo), a0 = Q(e0, 0, s.y0), a1 = Q(e1, 0, s.y1), c0 = Q(b0, 1, s.y0), c1 = Q(b1, 1, s.y1), om = vert ? s.k > 0 : s.k < 0, o = { rand: 1, h: s.h };
    const f = (x, y, z, w) => om ? V.vier(g, x, y, z, w, o) : V.vier(g, w, z, y, x, o);
    // de bovenkant is rondgestreken: aan weerszijden een schuin vlakje van 7 cm, met doorlopende schaduw
    const e = .2, zk = .07, z = { ...o, zacht: 1 }, g2 = (x, y, z2, w) => om ? V.vier(g, x, y, z2, w, z) : V.vier(g, w, z2, y, x, z), ia0 = Q(e0, e, s.y0), ia1 = Q(e1, e, s.y1), ic0 = Q(e0, 1 - e, s.y0), ic1 = Q(e1, 1 - e, s.y1); a0[1] -= zk; a1[1] -= zk; c0[1] -= zk; c1[1] -= zk;
    f(A0, A1, a1, a0); f(B1, B0, c0, c1); g2(ia0, ia1, ic1, ic0); g2(a0, a1, ia1, ia0); g2(ic0, ic1, c1, c0); if (s.c0) f(a0, ia0, ic0, c0); if (s.c1) f(c1, ic1, ia1, a1); if (s.c0) f(B0, A0, a0, c0); if (s.c1) f(A1, B1, c1, a1); } }

/* hemellicht per hoekpunt: hoeveel van de hemel een punt ziet boven de massa's eromheen (0..1). Goedkoop: een horizon in 8 richtingen
   over het raster. Geeft stegen, hoven en de voet van een muur hun diepte, zonder dure schermeffecten. */
const RI = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4 + .2), Math.sin(k * Math.PI / 4 + .2)]), AF = [.8, 1.6, 3, 5, 8, 13, 20];
export function hemel(D, A, B, C, E) { const { nu, nv } = D.plan, niv = D.niv, e1 = [(B[3] - A[3]) * MOD, B[1] - A[1], (B[4] - A[4]) * MOD], e2 = [(E[3] - A[3]) * MOD, E[1] - A[1], (E[4] - A[4]) * MOD], e3 = [(C[3] - A[3]) * MOD, C[1] - A[1], (C[4] - A[4]) * MOD];
  let n = [e1[1] * e3[2] - e1[2] * e3[1], e1[2] * e3[0] - e1[0] * e3[2], e1[0] * e3[1] - e1[1] * e3[0]]; if (Math.hypot(...n) < 1e-6) n = [e3[1] * e2[2] - e3[2] * e2[1], e3[2] * e2[0] - e3[0] * e2[2], e3[0] * e2[1] - e3[1] * e2[0]];
  const l = Math.hypot(...n) || 1, nx = n[0] / l, ny = n[1] / l, nz = n[2] / l, mu = (A[3] + B[3] + C[3] + E[3]) / 4, mv = (A[4] + B[4] + C[4] + E[4]) / 4;
  return [A, B, C, E].map(p => { const u = p[3] + nx * .6 + (mu - p[3]) * .04, v = p[4] + nz * .6 + (mv - p[4]) * .04, y = p[1] + .05; let s = 0, w = 0;
    for (const [dx, dz] of RI) { const vlak = Math.max(0, ny) * .6 + Math.max(0, nx * dx + nz * dz); if (vlak < .02) continue; let h = 0; for (const a of AF) { const a2 = Math.floor(u + dx * a), b2 = Math.floor(v + dz * a); if (a2 < 0 || b2 < 0 || a2 >= nu || b2 >= nv) break; const t = (niv[b2 * nu + a2] - y) / (a * MOD); if (t > h) h = t; } s += (1 - h / Math.sqrt(1 + h * h)) * vlak; w += vlak; }
    return w ? s / w : .5; }); }
