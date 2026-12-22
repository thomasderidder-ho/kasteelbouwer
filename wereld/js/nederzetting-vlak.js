/* Kasteelbouwer – van onderdelen (nederzetting.js) naar vlakken, zonder three.js.
   vul(geo, onderdelen, K, stand): geo heeft tri/quad/ref/smoothNext (V.Geo of Vlakken), K(onderdeel) → { c: kleur, m: materiaalnummer }, stand = hoe ver het bouwen is. */
const lerp = (a, b, t) => a + (b - a) * t, G = [0, 99];
let K = null;
// kleine verzamelaar: vierhoeken met de buitenkant tegen de klok in, per groep (c = groepsnaam)
export class Vlakken {
  constructor() { this.groep = {}; this.data = null; this.ref = null; this.zacht = 0; }
  smoothNext(v) { this.zacht = v; }
  quad(A, B, C, D, c) { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const R = this.ref; if (R) { const q = n[0] * ((A[0] + C[0]) / 2 - R[0]) + n[1] * ((A[1] + C[1]) / 2 - R[1]) + n[2] * ((A[2] + C[2]) / 2 - R[2]); if (q < 0) [B, D] = [D, B]; }
    (this.groep[c] ||= []).push([A, B, C, D, this.zacht === 3 ? { ...this.data, zacht: 1 } : this.data]); }
}
function balk(geo, s) {
  const [a, b] = [s.a, s.b], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, f = d.map(v => v / l);
  let zij = Math.abs(f[1]) > .95 ? (s.dwars || [1, 0, 0]) : [-f[2], 0, f[0]]; const zl = Math.hypot(...zij); zij = zij.map(v => v / zl);
  const op = [zij[1] * f[2] - zij[2] * f[1], zij[2] * f[0] - zij[0] * f[2], zij[0] * f[1] - zij[1] * f[0]].map(v => -v), hw = s.w / 2, hh = s.h / 2;
  const q = (p, i, j) => [0, 1, 2].map(k => p[k] + zij[k] * hw * i + op[k] * hh * j), S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], { c, m } = K(s);
  const ref = geo.ref, A = S.map(([i, j]) => q(a, i, j)), B = S.map(([i, j]) => q(b, i, j)); geo.ref = [0, 1, 2].map(k => (a[k] + b[k]) / 2); const by = Math.min(a[1], b[1]) - 9;
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; geo.quad(A[k], A[n], B[n], B[k], c, m, G, c, by); } geo.quad(A[0], A[1], A[2], A[3], c, m, G, c, by); geo.quad(B[0], B[1], B[2], B[3], c, m, G, c, by); geo.ref = ref;
}
const opLijn = (L, t) => { if (t <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (t <= L[i][0]) { const a = L[i - 1], b = L[i]; return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0] || 1)); } return L[L.length - 1][1]; };
function paneel(geo, s, tot = 1) {
  const { a, b, d } = s, l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-f[1], f[0]], { c, m } = K(s);
  const P = (t, k, y) => [a[0] + f[0] * t + n[0] * k * d / 2, y, a[1] + f[1] * t + n[1] * k * d / 2];
  const ts = [...new Set([...s.onder.map(p => p[0]), ...s.boven.map(p => p[0]), ...s.gaten.flatMap(g => [g.t0, g.t1])].map(t => +Math.max(0, Math.min(l, t)).toFixed(4)))].sort((p, q) => p - q);
  const strook = (t0, t1, y00, y01, y10, y11, kanten) => { // y0x onder, y1x boven
    const mid = P((t0 + t1) / 2, 0, (y00 + y11) / 2), ref = geo.ref; geo.ref = mid; const by = Math.min(y00, y01);
    for (const k of [-1, 1]) geo.quad(P(t0, k, y00), P(t1, k, y01), P(t1, k, y11), P(t0, k, y10), c, m, G, c, by);
    if (kanten.b) geo.quad(P(t0, -1, y10), P(t1, -1, y11), P(t1, 1, y11), P(t0, 1, y10), c, m, G, c, by);
    if (kanten.o) geo.quad(P(t0, -1, y00), P(t1, -1, y01), P(t1, 1, y01), P(t0, 1, y00), c, m, G, c, by);
    if (kanten.l) geo.quad(P(t0, -1, y00), P(t0, 1, y00), P(t0, 1, y10), P(t0, -1, y10), c, m, G, c, by);
    if (kanten.r) geo.quad(P(t1, -1, y01), P(t1, 1, y01), P(t1, 1, y11), P(t1, -1, y11), c, m, G, c, by); geo.ref = ref; };
  for (let i = 0; i + 1 < ts.length; i++) { const t0 = ts[i], t1 = ts[i + 1], tm = (t0 + t1) / 2; if (t1 - t0 < .002) continue;
    let o0 = opLijn(s.onder, t0), o1 = opLijn(s.onder, t1), b0 = opLijn(s.boven, t0), b1 = opLijn(s.boven, t1); if (tot < 1) { b0 = lerp(o0, b0, tot); b1 = lerp(o1, b1, tot); }
    const gt = s.gaten.filter(g => g.t0 < tm && g.t1 > tm).sort((p, q) => p.y0 - q.y0), rij = []; let y0 = o0, y1 = o1;
    for (const g of gt) { if (g.y0 > Math.max(y0, y1) + .01) rij.push([y0, y1, Math.min(g.y0, b0), Math.min(g.y0, b1), 0]); y0 = y1 = g.y1; } if (y0 < b0 - .01 || y1 < b1 - .01) rij.push([y0, y1, b0, b1, 1]);
    for (const [p0, p1, q0, q1] of rij) strook(t0, t1, p0, p1, Math.max(p0, q0), Math.max(p1, q1), { b: 1, o: gt.length > 0, l: i === 0 || s.gaten.some(g => Math.abs(g.t1 - t0) < .003), r: i + 2 === ts.length || s.gaten.some(g => Math.abs(g.t0 - t1) < .003) }); }
}
// het riet: één gesloten pakket. Buitenhuid, onderkant en een schuin afgesneden rand met een zachte lip.
function dak(geo, s, tot = 1) {
  const { g, dak: D } = s, Y = g.vloer, { c, m } = K(s), uit = [], cs = Math.cos(g.hoek), sn = Math.sin(g.hoek);
  const as = (a, b, st, vast = []) => { const n = Math.max(2, Math.round((b - a) / st)), o = [a, a + .1, b - .1, b]; for (let k = 1; k < n; k++) o.push(lerp(a, b, k / n)); for (const v of vast) o.push(v); return o.filter(v => v >= a && v <= b).sort((p, q) => p - q).filter((v, i, arr) => !i || v - arr[i - 1] > .07 || i === arr.length - 1); };
  const U = as(D.u0, D.u1, .42, [D.u0 + .25, D.u0 + .55, D.nokU0]), R = as(0, 1, .075, []), kn = (D.nokV - D.v0) / (D.v1 - D.v0);
  const T = [...R.map(t => t * kn), ...R.map(t => kn + t * (1 - kn))].filter((v, i, a) => !i || v - a[i - 1] > 1e-4);
  const W3 = (u, v, y) => [g.x + u * cs - v * sn, Y + y, g.z + u * sn + v * cs];
  const zak = (u) => { const t = (u - D.nokU0) / (D.nokU1 - D.nokU0); return t > 0 && t < 1 ? -.07 * Math.sin(Math.PI * t) : 0; };
  const ruis = (u, v) => .018 * Math.sin(u * 2.3 + g.zaad) * Math.sin(v * 1.9 + g.zaad * .7);
  const boven = [], onder = [];
  U.forEach((u, i) => { const [a, b] = D.rand(u), rb = [], ro = []; const hoekR = (a - D.v0) > .001;
    T.forEach((t, j) => { let v = t < kn ? lerp(a, D.nokV, t / kn) : lerp(D.nokV, b, (t - kn) / (1 - kn)); const ed = Math.min(i, U.length - 1 - i, j, T.length - 1 - j), uu = u;
      let yb = D.boven(uu, v) + ruis(u, v) + zak(u) * Math.max(0, 1 - Math.abs(v - D.nokV) / 2) - (ed === 0 ? .09 : 0);
      // onderkant: iets naar binnen, zodat de rand schuin onder de buitenhuid wijkt
      const uo = Math.max(D.u0 + .13, Math.min(D.u1 - .1, u)), vo = lerp(v, D.nokV, .13 / Math.max(.6, Math.abs((t < kn ? a : b) - D.nokV)) * (Math.abs(v - D.nokV) / Math.abs((t < kn ? a : b) - D.nokV)));
      rb.push(W3(uu, v, yb)); ro.push(W3(uo, vo, D.onder(uo, vo))); });
    boven.push(rb); onder.push(ro); });
  const lo = Math.min(...boven.flat().map(p => p[1])), hi = Math.max(...boven.flat().map(p => p[1])), grens = lo + (hi - lo + .01) * tot, uitk = [Math.sign(1), 0];
  const nI = U.length - 1, nJ = T.length - 1, by = Y - 9, op = q => tot >= 1 || (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4 < grens;
  const naar = (A, B, C, D4, dir) => { if (dir[1] > .5 && A[1] + C[1] < B[1] + D4[1]) [A, B, C, D4] = [B, C, D4, A]; const ux = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], vx = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [ux[1] * vx[2] - ux[2] * vx[1], ux[2] * vx[0] - ux[0] * vx[2], ux[0] * vx[1] - ux[1] * vx[0]]; const s2 = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2]; if (s2 >= 0) geo.quad(A, B, C, D4, c, m, G, c, by); else geo.quad(A, D4, C, B, c, m, G, c, by); };
  const aan = (i, j) => i >= 0 && j >= 0 && i < nI && j < nJ && op([boven[i][j], boven[i + 1][j], boven[i + 1][j + 1], boven[i][j + 1]]);
  geo.smoothNext(3); for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) if (aan(i, j)) naar(boven[i][j], boven[i + 1][j], boven[i + 1][j + 1], boven[i][j + 1], [0, 1, 0]); geo.smoothNext(0);
  for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) if (aan(i, j)) naar(onder[i][j], onder[i + 1][j], onder[i + 1][j + 1], onder[i][j + 1], [0, -1, 0]);
  const M0 = W3((D.u0 + D.u1) / 2, D.nokV, 1), rand = (p, q, po, qo) => naar(p, q, qo, po, [(p[0] + q[0]) / 2 - M0[0], 0, (p[2] + q[2]) / 2 - M0[2]]);
  for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) { if (!aan(i, j)) continue;
    if (!aan(i - 1, j)) rand(boven[i][j], boven[i][j + 1], onder[i][j], onder[i][j + 1]); if (!aan(i + 1, j)) rand(boven[i + 1][j], boven[i + 1][j + 1], onder[i + 1][j], onder[i + 1][j + 1]);
    if (!aan(i, j - 1)) rand(boven[i][j], boven[i + 1][j], onder[i][j], onder[i + 1][j]); if (!aan(i, j + 1)) rand(boven[i][j + 1], boven[i + 1][j + 1], onder[i][j + 1], onder[i + 1][j + 1]); }
}
// dun vel tussen vier punten (tentdoek): twee kanten, dikte d
function vel(geo, s) { const [A, B, C, D] = s.p, u = [0, 1, 2].map(k => C[k] - A[k]), w = [0, 1, 2].map(k => D[k] - B[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, { c, m } = K(s), sch = (p, k) => p.map((q, i) => q + n[i] / l * s.d / 2 * k), ref = geo.ref;
  geo.ref = [0, 1, 2].map(k => (A[k] + B[k] + C[k] + D[k]) / 4); for (const k of [-1, 1]) geo.quad(sch(A, k), sch(B, k), sch(C, k), sch(D, k), c, m, G, c, -99); geo.ref = ref; }
export function vul(geo, lijst, kleurVan, stand = 99) { K = kleurVan;
  for (const s of lijst) { const v = stand - s.fase; if (v <= 0 || (v < 1 && s.t !== 'dak' && s.orde > v)) continue; if (s.dek && stand >= 5) continue;
    if (s.t === 'balk') balk(geo, s); else if (s.t === 'paneel') paneel(geo, s, v < 1 ? Math.min(1, (v - s.orde) * 4 + .25) : 1); else if (s.t === 'vlak') vel(geo, s); else if (s.t === 'dak') dak(geo, s, Math.min(1, v)); } }
