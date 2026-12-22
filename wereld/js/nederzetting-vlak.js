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
  const op = [zij[1] * f[2] - zij[2] * f[1], zij[2] * f[0] - zij[0] * f[2], zij[0] * f[1] - zij[1] * f[0]].map(v => -v), hw = s.w / 2, hh = s.h / 2, zes = s.rond === 2;
  const q = (p, i, j) => [0, 1, 2].map(k => p[k] + zij[k] * hw * i + op[k] * hh * j), S = zes ? [0, 1, 2, 3, 4, 5].map(k => [Math.cos(k * Math.PI / 3), Math.sin(k * Math.PI / 3)]) : [[-1, -1], [1, -1], [1, 1], [-1, 1]], { c, m } = K(s);
  const ref = geo.ref, A = S.map(([i, j]) => q(a, i, j)), B = S.map(([i, j]) => q(b, i, j)); geo.ref = [0, 1, 2].map(k => (a[k] + b[k]) / 2); const by = Math.min(a[1], b[1]) - 9;
  for (let k = 0; k < S.length; k++) { const n = (k + 1) % S.length; geo.quad(A[k], A[n], B[n], B[k], c, m, G, c, by); } if (zes) for (const Q of [A, B]) geo.quad(Q[0], Q[3], Q[4], Q[5], c, m, G, c, by); geo.quad(A[0], A[1], A[2], A[3], c, m, G, c, by); geo.quad(B[0], B[1], B[2], B[3], c, m, G, c, by); geo.ref = ref;
}
const opLijn = (L, t) => { if (t <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (t <= L[i][0]) { const a = L[i - 1], b = L[i]; return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0] || 1)); } return L[L.length - 1][1]; };
function paneel(geo, s, tot = 1) {
  const { a, b, d } = s, l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-f[1], f[0]], { c, m } = K(s);
  const P = (t, k, y) => [a[0] + f[0] * t + n[0] * k * d / 2, y, a[1] + f[1] * t + n[1] * k * d / 2];
  const ts = [...new Set([...s.onder.map(p => p[0]), ...s.boven.map(p => p[0]), ...s.gaten.flatMap(g => [g.t0, g.t1]), ...(s.traag && tot < 1 ? Array.from({ length: Math.floor(l / .55) }, (_, i) => (i + .5) * .55) : [])].map(t => +Math.max(0, Math.min(l, t)).toFixed(4)))].sort((p, q) => p - q);
  const strook = (t0, t1, y00, y01, y10, y11, kanten) => { // y0x onder, y1x boven
    const mid = P((t0 + t1) / 2, 0, (y00 + y11) / 2), ref = geo.ref; geo.ref = mid; const by = Math.min(y00, y01);
    for (const k of [-1, 1]) geo.quad(P(t0, k, y00), P(t1, k, y01), P(t1, k, y11), P(t0, k, y10), c, m, G, c, by);
    if (kanten.b) geo.quad(P(t0, -1, y10), P(t1, -1, y11), P(t1, 1, y11), P(t0, 1, y10), c, m, G, c, by);
    if (kanten.o) geo.quad(P(t0, -1, y00), P(t1, -1, y01), P(t1, 1, y01), P(t0, 1, y00), c, m, G, c, by);
    if (kanten.l) geo.quad(P(t0, -1, y00), P(t0, 1, y00), P(t0, 1, y10), P(t0, -1, y10), c, m, G, c, by);
    if (kanten.r) geo.quad(P(t1, -1, y01), P(t1, 1, y01), P(t1, 1, y11), P(t1, -1, y11), c, m, G, c, by); geo.ref = ref; };
  for (let i = 0; i + 1 < ts.length; i++) { const t0 = ts[i], t1 = ts[i + 1], tm = (t0 + t1) / 2; if (t1 - t0 < .002) continue;
    let o0 = opLijn(s.onder, t0), o1 = opLijn(s.onder, t1), b0 = opLijn(s.boven, t0), b1 = opLijn(s.boven, t1); if (tot < 1) { b0 = lerp(o0, b0, tot); b1 = lerp(o1, b1, tot); if (s.traag) { const k = Math.round(Math.sin((a[0] + a[1] + tm) * 37.7) * 1.3) * .13; b0 = b1 = Math.max(o0, o1, Math.min(b0, b1) + k); } }   /* een muur in opbouw heeft een getrapte kruin, laag per laag */
    const gt = s.gaten.filter(g => g.t0 < tm && g.t1 > tm).sort((p, q) => p.y0 - q.y0), rij = []; let y0 = o0, y1 = o1;
    for (const g of gt) { if (g.y0 > Math.max(y0, y1) + .01) rij.push([y0, y1, Math.min(g.y0, b0), Math.min(g.y0, b1), 0]); y0 = y1 = g.y1; } if (y0 < b0 - .01 || y1 < b1 - .01) rij.push([y0, y1, b0, b1, 1]);
    for (const [p0, p1, q0, q1] of rij) strook(t0, t1, p0, p1, Math.max(p0, q0), Math.max(p1, q1), { b: 1, o: gt.length > 0, l: i === 0 || s.gaten.some(g => Math.abs(g.t1 - t0) < .003), r: i + 2 === ts.length || s.gaten.some(g => Math.abs(g.t0 - t1) < .003) }); }
}
// het riet: één gesloten pakket. Buitenhuid, onderkant en een schuin afgesneden rand met een zachte lip.
const RT = D => D.boven((D.u0 + D.u1) / 2, D.rug ? D.lagen[0] - .03 : D.lagen[0] + .03) - D.onder(0, D.rug ? D.lagen[0] - .03 : D.lagen[0] + .03) - .0;   // dikte van het pakket net onder de bovenrand van een laag
function dak(geo, s, tot = 1) {
  const { g, dak: D } = s, Y = g.vloer, { c, m } = K(s), uit = [], cs = Math.cos(g.hoek), sn = Math.sin(g.hoek);
  const as = (a, b, st, vast = []) => { const n = Math.max(2, Math.round((b - a) / st)), o = [a, a + .1, b - .1, b]; for (let k = 1; k < n; k++) o.push(lerp(a, b, k / n)); for (const v of vast) o.push(v); return o.filter(v => v >= a && v <= b).sort((p, q) => p - q).filter((v, i, arr) => !i || i === arr.length - 1 || (v - arr[i - 1] > .07 && b - v > .07)); };
  const U = as(D.u0, D.u1, .42, [D.u0 + .25, D.u0 + .55, D.nokU0, -g.m.L / 2, g.m.L / 2, D.nokU1]), R = as(0, 1, .075, []), kn = (D.nokV - D.v0) / (D.v1 - D.v0), kB = (g.m.B / 2 + D.nokV) / (D.nokV - D.v0), kC = (g.m.B / 2 - D.nokV) / (D.v1 - D.nokV);   // roosterlijnen precies op de knik boven de wandplaten
  const met = (k) => !(k > .02 && k < .98) ? R : [...R.filter(t => Math.abs(t - k) > .03), k].sort((a, b) => a - b), T = [...met(1 - kB).map(t => t * kn), ...met(kC).map(t => kn + t * (1 - kn))].filter((v, i, a) => !i || v - a[i - 1] > 1e-4);
  // lagen riet: aan elke laagrand twee roosterlijnen vlak bij elkaar, zodat de sprong scherp blijft
  if (D.lagen) { const w = v => (v - D.v0) / (D.v1 - D.v0), e = .02 / (D.v1 - D.v0); for (const v of D.lagen) { for (let i = T.length - 2; i > 0; i--) if (Math.abs(T[i] - w(v)) < .02) T.splice(i, 1); T.push(w(v) - e, w(v) + e); } T.sort((a, b) => a - b); }
  const W3 = (u, v, y) => [g.x + u * cs - v * sn, Y + y, g.z + u * sn + v * cs];
  const zak = (u) => { const t = (u - D.nokU0) / (D.nokU1 - D.nokU0); return t > 0 && t < 1 ? -.07 * Math.sin(Math.PI * t) : 0; };
  const ruis = (u, v) => .018 * Math.sin(u * 2.3 + g.zaad) * Math.sin(v * 1.9 + g.zaad * .7);
  const boven = [], onder = [];
  U.forEach((u, i) => { const [a, b] = D.rand(u), rb = [], ro = []; const hoekR = (a - D.v0) > .001;
    T.forEach((t, j) => { let v = t < kn ? lerp(a, D.nokV, t / kn) : lerp(D.nokV, b, (t - kn) / (1 - kn)); const ed = Math.min(D.naad?.[0] ? 9 : i, D.naad?.[1] ? 9 : U.length - 1 - i, j, T.length - 1 - j), uu = u;
      let yb = D.boven(uu, v) + ruis(u, v) + zak(u) * 1 - (ed === 0 ? .1 + .04 * Math.sin(u * 5.1 + v * 7.7 + g.zaad) : 0);
      // onderkant: iets naar binnen, zodat de rand schuin onder de buitenhuid wijkt
      const uo = Math.max(D.u0 + .17, Math.min(D.u1 - .14, u)), vo = lerp(v, D.nokV, .17 / Math.max(.6, Math.abs((t < kn ? a : b) - D.nokV)) * (Math.abs(v - D.nokV) / Math.abs((t < kn ? a : b) - D.nokV)));
      rb.push(W3(uu, v, yb)); ro.push(W3(uo, vo, D.onder(uo, vo))); });
    boven.push(rb); onder.push(ro); });
  const lo = Math.min(...boven.flat().map(p => p[1])), hi = Math.max(...boven.flat().map(p => p[1])), grens = lo + (hi - lo + .01) * tot, uitk = [Math.sign(1), 0];
  const nI = U.length - 1, nJ = T.length - 1, by = Y - 9, op = q => tot >= 1 || (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4 < grens;
  const naar = (A, B, C, D4, dir) => { if (dir[1] > .5 && A[1] + C[1] < B[1] + D4[1]) [A, B, C, D4] = [B, C, D4, A]; const ux = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], vx = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [ux[1] * vx[2] - ux[2] * vx[1], ux[2] * vx[0] - ux[0] * vx[2], ux[0] * vx[1] - ux[1] * vx[0]]; const s2 = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2]; if (s2 >= 0) geo.quad(A, B, C, D4, c, m, G, c, by); else geo.quad(A, D4, C, B, c, m, G, c, by); };
  const aan = (i, j) => i >= 0 && j >= 0 && i < nI && j < nJ && op([boven[i][j], boven[i + 1][j], boven[i + 1][j + 1], boven[i][j + 1]]);
  geo.smoothNext(3); for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) if (aan(i, j)) naar(boven[i][j], boven[i + 1][j], boven[i + 1][j + 1], boven[i][j + 1], [0, 1, 0]); geo.smoothNext(0);
  for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) if (aan(i, j)) naar(onder[i][j], onder[i + 1][j], onder[i + 1][j + 1], onder[i][j + 1], [0, -1, 0]);
  const M0 = W3((D.u0 + D.u1) / 2, D.nokV, 1), rand = (p, q, po, qo) => { const uit_ = [(p[0] + q[0]) / 2 - M0[0], 0, (p[2] + q[2]) / 2 - M0[2]]; naar(p, q, qo, po, uit_); if (tot < 1) return;
    // rafels: losse plukken halmen die over de snijrand hangen
    let nx = q[2] - p[2], nz = p[0] - q[0]; const l = Math.hypot(nx, nz) || 1; if (nx * uit_[0] + nz * uit_[2] < 0) { nx = -nx; nz = -nz; } nx /= l; nz /= l; const n = Math.max(1, Math.round(Math.hypot(l, p[1] - q[1]) / (D.lagen ? .085 : .17))), M = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    for (let k = 0; k < n; k++) { const h = Math.abs(Math.sin((p[0] + k * .37) * 91.7 + p[2] * 47.3)), h2 = Math.abs(Math.sin((p[2] + k * .71) * 63.1 + p[0] * 29.9)), t0 = (k - .15) / n, t1 = (k + 1.15) / n, tm = (k + .2 + .6 * h2) / n, fijn = !!D.lagen, z = fijn ? .84 + .3 * h : .55 + .62 * h, br = fijn ? .52 : .22, o = (w, d) => [w[0] + nx * d, w[1], w[2] + nz * d], top = [M(p, q, t0), M(p, q, t1)], bo = [M(po, qo, tm - br / n), M(po, qo, tm + br / n)]; naar(o(top[0], .004), o(top[1], .004), o(M(top[1], bo[1], z), (fijn ? .012 : .035) + .03 * h2), o(M(top[0], bo[0], z), (fijn ? .012 : .035) + .03 * h2), uit_); } };
  // losse plukken over de onderrand van elke laag riet
  if (D.lagen && tot >= 1) for (const v of D.lagen) { const e = .02, zin = D.rug ? -1 : 1; for (let u = D.u0 + .1, k = 0; u < D.u1 - .2; k++) { const h = Math.abs(Math.sin(k * 91.7 + v * 47.3 + g.zaad)), b = .13 + .12 * Math.abs(Math.sin(k * 37.1 + v * 11)), va = v - zin * e * 1.2, vb = v + zin * (.03 + .1 * h), ya = D.boven(u, va) + zak(u) + .012, yb = D.onder(u, vb) + RT(D) + .012 + zak(u); naar(W3(u, va, ya), W3(u + b, va, ya), W3(u + b * .72, vb, yb), W3(u + b * .28, vb, yb), [0, 1, 0]); u += b * (.85 + .9 * h); } }
  for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) { if (!aan(i, j)) continue;
    if (!aan(i - 1, j)) rand(boven[i][j], boven[i][j + 1], onder[i][j], onder[i][j + 1]); if (!aan(i + 1, j)) rand(boven[i + 1][j], boven[i + 1][j + 1], onder[i + 1][j], onder[i + 1][j + 1]);
    if (!aan(i, j - 1)) rand(boven[i][j], boven[i + 1][j], onder[i][j], onder[i + 1][j]); if (!aan(i, j + 1)) rand(boven[i][j + 1], boven[i + 1][j + 1], onder[i][j + 1], onder[i + 1][j + 1]); }
}
// afgeronde rechthoek in plan: punten met de klok mee door u en v, met extra punten waar een opening begint
export function ronde({ u0, u1, v0, v1 }, r, ex = 0, knip = {}) { const a = u0 - ex, b = u1 + ex, c = v0 - ex, d = v1 + ex, R = r + Math.max(0, ex), uit = [], n = 4, boog = (x, y, h) => { for (let k = 0; k <= n; k++) { const t = h + k / n * Math.PI / 2; uit.push([x + Math.cos(t) * R, y + Math.sin(t) * R]); } }, zij = (p, q, L, i) => { const s = L.slice().filter(w => (w - p[i]) * (w - q[i]) < -.001).sort((g, h) => (g - h) * Math.sign(q[i] - p[i])); const m = Math.max(1, Math.round(Math.abs(q[i] - p[i]) / 1)); const alle = [...s]; for (let k = 1; k < m; k++) alle.push(lerp(p[i], q[i], k / m)); alle.sort((g, h) => (g - h) * Math.sign(q[i] - p[i])); for (const w of alle) uit.push(i ? [p[0], w] : [w, p[1]]); };
  boog(b - R, d - R, 0); zij([b - R, d], [a + R, d], knip.u || [], 0); boog(a + R, d - R, Math.PI / 2); zij([a, d - R], [a, c + R], knip.v || [], 1); boog(a + R, c + R, Math.PI); zij([a + R, c], [b - R, c], knip.u || [], 0); boog(b - R, c + R, Math.PI * 1.5); zij([b, c + R], [b, d - R], knip.v || [], 1); return uit; }
const W3 = (g, u, v, y) => { const c = Math.cos(g.hoek), s = Math.sin(g.hoek); return [g.x + u * c - v * s, y, g.z + u * s + v * c]; };
// de voet: verzamelde steen, licht hellend naar buiten, ronde hoeken; bovenop een rand van platte stenen en een vloer van aangestampte aarde
function voet(geo, s, tot) { const { g, o, r } = s, { c, m } = K(s), cv = K({ rol: 'vloer', t: 'balk' }).c, los = (u, v) => .075 + .032 * Math.sin(u * 2.9 + v * 2.1 + g.zaad) + .022 * Math.sin(u * 6.7 - v * 5.3 + g.zaad * 2), A = ronde(o, r).map(([u, v]) => { const e = los(u, v), mu = (o.u0 + o.u1) / 2, mv = (o.v0 + o.v1) / 2, bu = (o.u1 - o.u0) / 2, bv = (o.v1 - o.v0) / 2; return [u + (Math.abs(u - mu) > bu - r ? Math.sign(u - mu) * e : 0), v + (Math.abs(v - mv) > bv - r ? Math.sign(v - mv) * e : 0)]; }), n = A.length, mu = (o.u0 + o.u1) / 2, mv = (o.v0 + o.v1) / 2, bol = Math.tan(8 * Math.PI / 180), ref = geo.ref, naar = A.map(([u, v], i) => { const p = A[(i + n - 1) % n], q = A[(i + 1) % n]; let nu = q[1] - p[1], nv = p[0] - q[0]; const l = Math.hypot(nu, nv) || 1; nu /= l; nv /= l; if (nu * (u - mu) + nv * (v - mv) < 0) { nu = -nu; nv = -nv; } return [nu, nv]; });
  const top = A.map(([u, v]) => lerp(s.onder(u, v) + .3, s.top, tot)), by = s.top - 9, P = (i, e, y) => W3(g, A[i][0] + naar[i][0] * e, A[i][1] + naar[i][1] * e, y); geo.ref = W3(g, mu, mv, s.top - 1);
  geo.smoothNext(3); for (let i = 0; i < n; i++) { const k = (i + 1) % n, lo = Math.min(s.onder(...A[i]), s.onder(...A[k])), h = q => (top[q] - lo) * bol; geo.quad(P(i, 0, top[i] - .04), P(k, 0, top[k] - .04), P(k, h(k), lo), P(i, h(i), lo), c, m, G, c, by); geo.quad(P(i, 0, top[i] - .04), P(k, 0, top[k] - .04), P(k, -.05, top[k]), P(i, -.05, top[i]), c, m, G, c, by); } geo.smoothNext(0);
  geo.ref = W3(g, mu, mv, s.top - 3); for (let i = 0; i < n; i++) { const k = (i + 1) % n; geo.quad(P(i, -.05, top[i]), P(k, -.05, top[k]), P(k, -.42, top[k]), P(i, -.42, top[i]), c, m, G, c, by); const t = tot < 1 ? Math.min(...top) : s.top; geo.quad(P(i, -.42, t), P(k, -.42, t), W3(g, lerp(A[k][0], mu, .5), lerp(A[k][1], mv, .5), t), W3(g, lerp(A[i][0], mu, .5), lerp(A[i][1], mv, .5), t), cv, m, G, cv, by); geo.quad(W3(g, lerp(A[i][0], mu, .5), lerp(A[i][1], mv, .5), t), W3(g, lerp(A[k][0], mu, .5), lerp(A[k][1], mv, .5), t), W3(g, mu, mv, t), W3(g, mu + .001, mv, t), cv, m, G, cv, by); } geo.ref = ref; }
// de opstand onder de wanden: een lage ring met ronde buitenhoeken, open waar gat(u, v) het zegt
function opstand(geo, s, tot) { const { g, o, r, d, gat } = s, { c, m } = K(s), A = ronde(o, r, 0, s.knip), n = A.length, mu = (o.u0 + o.u1) / 2, mv = (o.v0 + o.v1) / 2, ref = geo.ref, y1 = lerp(s.y0 + .05, s.top, tot), by = s.y0 - 9;
  const bin = A.map(([u, v]) => [Math.max(o.u0 + d, Math.min(o.u1 - d, u)), Math.max(o.v0 + d, Math.min(o.v1 - d, v))]), dicht = i => { const k = (i + 1) % n; return !gat((A[i][0] + A[k][0]) / 2, (A[i][1] + A[k][1]) / 2); }, p = (L, i, y) => W3(g, L[i][0], L[i][1], y);
  for (let i = 0; i < n; i++) { if (!dicht(i)) continue; const k = (i + 1) % n; geo.ref = W3(g, (A[i][0] + A[k][0] + bin[i][0] + bin[k][0]) / 4, (A[i][1] + A[k][1] + bin[i][1] + bin[k][1]) / 4, (s.y0 + y1) / 2);
    geo.smoothNext(3); geo.quad(p(A, i, s.y0), p(A, k, s.y0), p(A, k, y1), p(A, i, y1), c, m, G, c, by); geo.smoothNext(0); geo.quad(p(A, i, y1), p(A, k, y1), p(bin, k, y1), p(bin, i, y1), c, m, G, c, by); if (Math.hypot(bin[i][0] - bin[k][0], bin[i][1] - bin[k][1]) > .01) geo.quad(p(bin, i, s.y0), p(bin, k, s.y0), p(bin, k, y1), p(bin, i, y1), c, m, G, c, by);
    if (!dicht((i + n - 1) % n)) geo.quad(p(A, i, s.y0), p(A, i, y1), p(bin, i, y1), p(bin, i, s.y0), c, m, G, c, by); if (!dicht(k)) geo.quad(p(A, k, s.y0), p(A, k, y1), p(bin, k, y1), p(bin, k, s.y0), c, m, G, c, by); } geo.ref = ref; }
// streng riet: een ronde rol langs een lijn
function rol(geo, s) { const { g, as, r } = s, { c, m } = K(s), n = 8, ref = geo.ref, R = as.map(([u, v, y], i) => { const q = r * (i === 0 || i === as.length - 1 ? .72 : 1 + .06 * Math.sin(i * 2.1 + g.zaad)); return Array.from({ length: n }, (_, k) => { const h = k / n * Math.PI * 2; return W3(g, u, v + Math.cos(h) * q * 1.15, y + Math.sin(h) * q); }); });
  geo.smoothNext(3); for (let i = 0; i + 1 < as.length; i++) { geo.ref = W3(g, (as[i][0] + as[i + 1][0]) / 2, as[i][1], (as[i][2] + as[i + 1][2]) / 2); for (let k = 0; k < n; k++) { if (k > 4 && k < 7) continue; const q = (k + 1) % n; geo.quad(R[i][k], R[i + 1][k], R[i + 1][q], R[i][q], c, m, G, c, as[0][2] - 9); } } geo.smoothNext(0);
  for (const i of [0, as.length - 1]) { geo.ref = W3(g, ...as[i ? i - 1 : 1]); for (const [a, b, d, e] of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) geo.quad(R[i][a], R[i][b], R[i][d], R[i][e], c, m, G, c, as[0][2] - 9); } geo.ref = ref; }
// opgehoogde aarde die het maaiveld volgt
function bult(geo, s) { const { c, m } = K(s), R = s.rij, ref = geo.ref, q = R[3][2]; geo.ref = [q[0], q[1] - 9, q[2]]; geo.smoothNext(3); for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < 4; j++) geo.quad(R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1], c, m, G, c, q[1] - 9); geo.smoothNext(0); geo.ref = ref; }
// bladmassa: een ruwe bol
function kruin(geo, s) { const { c: C, r } = s, { c, m } = K(s), ref = geo.ref, [n, l] = s.klein ? [6, 3] : [9, 5], P = (i, j) => { const i2 = i % n, a = (i2 + (j % 2) * .5) / n * Math.PI * 2, h = -1.3 + j / l * 2.87, q = r * (1 + (j > 0 && j < l ? .2 * Math.sin(i2 * 2.4 + j * 3.7 + C[0] * 9 + C[2] * 5) : 0)); return [C[0] + Math.cos(a) * Math.cos(h) * q, C[1] + Math.sin(h) * q * (s.plat || .8), C[2] + Math.sin(a) * Math.cos(h) * q]; };
  geo.ref = C; geo.smoothNext(3); for (let i = 0; i < n; i++) for (let j = 0; j < l; j++) geo.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), c, m, G, c, C[1] - 9); geo.smoothNext(0); geo.ref = ref; }
// dun vel tussen vier punten (tentdoek): twee kanten, dikte d
function vel(geo, s) { const [A, B, C, D] = s.p, u = [0, 1, 2].map(k => C[k] - A[k]), w = [0, 1, 2].map(k => D[k] - B[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, { c, m } = K(s), sch = (p, k) => p.map((q, i) => q + n[i] / l * s.d / 2 * k), ref = geo.ref;
  geo.ref = null; geo.quad(sch(A, 1), sch(B, 1), sch(C, 1), sch(D, 1), c, m, G, c, -99); geo.quad(sch(A, -1), sch(D, -1), sch(C, -1), sch(B, -1), c, m, G, c, -99); geo.ref = ref; }
// kant-en-klare vlakken (pannen, steenplaten): buitenkant weg van ref
function huid(geo, s) { const { c, m } = K(s), ref = geo.ref; geo.ref = s.ref; const data = geo.data; for (const [A, B, C, D, kleur] of s.q) { if (kleur && data) geo.data = { ...data, kleur }; geo.quad(A, B, C, D, c, m, G, c, s.ref[1]); } geo.data = data; geo.ref = ref; }
export function vul(geo, lijst, kleurVan, stand = 99) { K = kleurVan;
  for (const s of lijst) { const v = stand - s.fase; if (v <= 0 || (v < 1 && s.t !== 'dak' && s.orde > v)) continue; if (s.dek && stand >= 5) continue;
    if (s.t === 'balk') balk(geo, s); else if (s.t === 'paneel') paneel(geo, s, v < 1 ? s.traag ? (v - s.orde) / (1 - s.orde) : Math.min(1, (v - s.orde) * 4 + .25) : 1); else if (s.t === 'vlak') vel(geo, s); else if (s.t === 'huid') huid(geo, s); else if (s.t === 'bult') bult(geo, s); else if (s.t === 'kruin') kruin(geo, s); else if (s.t === 'rol') { if (v >= .95) rol(geo, s); } else if (s.t === 'voet') voet(geo, s, v < 1 ? Math.min(1, v * 1.6) : 1); else if (s.t === 'opstand') opstand(geo, s, v < 1 ? Math.min(1, (v - s.orde) * 4 + .2) : 1); else if (s.t === 'dak') dak(geo, s, Math.min(1, v)); } }
