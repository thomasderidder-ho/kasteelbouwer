/* Doek: hoe het hangt (berekend) en hoe het gemaakt is: banen en stukken oud zeil, met grove steken aan elkaar genaaid. Voor het slaapzeil, het schaduwzeil en alles wat van doek is. */
import { V, meng, lot } from './bouw.js';
const { plus, min, een } = V;
/* doek als net van draden met gewicht: hangt, botst tegen de balk en de grond, en zit vast waar het vastgebonden is */
export function val({ nu, nv, start, vast, stap = null, los = 1.01, balk = null, grond, rug, rondes = 120, zwaar = .0002 }) {
  const P = [], Q = [], id = (i, j) => j * (nu + 1) + i; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = start(i / nu, j / nv); P.push(p.slice()); Q.push(p.slice()); }
  const vs = new Map(vast.map(([i, j, p]) => [id(i, j), p])), D = []; const [du, dv] = stap ?? [0, 0]; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { if (i < nu) D.push([id(i, j), id(i + 1, j), du, 1]); if (j < nv) D.push([id(i, j), id(i, j + 1), dv, 1]); if (i < nu && j < nv) { const d = Math.hypot(du, dv); D.push([id(i, j), id(i + 1, j + 1), d, .35], [id(i + 1, j), id(i, j + 1), d, .35]); } if (i + 1 < nu) D.push([id(i, j), id(i + 2, j), du * 2, .06]); if (j + 1 < nv) D.push([id(i, j), id(i, j + 2), dv * 2, .06]); }
  if (!stap) for (const d of D) d[2] = Math.hypot(...P[d[0]].map((q, k) => q - P[d[1]][k])) * los;   // zonder vaste maat: het doek is zo groot als het gespannen ligt, plus een beetje speling
  for (let t = 0; t < rondes; t++) { for (let i = 0; i < P.length; i++) { const p = P[i], q = Q[i]; for (let k = 0; k < 3; k++) { const v = (p[k] - q[k]) * .9; q[k] = p[k]; p[k] += v; } p[1] -= zwaar; }
    for (let h = 0; h < 7; h++) { for (const [a, b, l, s] of D) { const A = P[a], C = P[b], x = C[0] - A[0], y = C[1] - A[1], z = C[2] - A[2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, f = (d - l) / d * .5 * s * (d < l ? .5 : 1); A[0] += x * f; A[1] += y * f; A[2] += z * f; C[0] -= x * f; C[1] -= y * f; C[2] -= z * f; } for (const [i, p] of vs) { P[i][0] = p[0]; P[i][1] = p[1]; P[i][2] = p[2]; }
      if (balk) for (let i = 0; i <= nu; i++) { const p = P[id(i, rug)]; p[1] = balk.y(p[0]) + balk.r + .012; p[2] = balk.z; } // op de balk blijft het doek liggen: het is te ruw om te glijden
      for (const p of P) { if (balk && p[0] > balk.x0 - .02 && p[0] < balk.x1 + .02) { const y = balk.y(p[0]), dy = p[1] - y, dz = p[2] - balk.z, d = Math.hypot(dy, dz), r = balk.r + .012; if (d < r) { const e = d || 1; p[1] = y + dy / e * r; p[2] = balk.z + dz / e * r; } } const g = grond(p[0], p[2]) + .015; if (p[1] < g) p[1] = g; } } }
  return (u, v, i, j) => P[id(i, j)];
}


/* punt op het doek tussen de draden in; uit = zoveel boven het doek */
export const opDoek = (vlak, nu, nv) => (u, v, uit = 0) => { const a = u * nu, c = v * nv, i = Math.max(0, Math.min(nu - 1, a | 0)), j = Math.max(0, Math.min(nv - 1, c | 0)), p = (q, w) => vlak(q / nu, w / nv, q, w), A = p(i, j), C = p(i + 1, j), D = p(i, j + 1), E = p(i + 1, j + 1), f = a - i, g = c - j, m = [0, 1, 2].map(k => meng(meng(A[k], C[k], f), meng(D[k], E[k], f), g)); if (!uit) return m; let n = een(V.kruis(min(D, A), min(C, A))); if (n[1] < 0) n = plus([0, 0, 0], n, -1); return plus(m, n, uit); };

/* het doek zelf: banen van ongelijke breedte, elk uit een paar stukken van ander, verweerd linnen. Een naad is een dubbele rand met steken. */
const LINNEN = [[1.12, 1.08, 1], [1, .87, .68], [.8, .8, .79], [1.06, .98, .84], [.86, .73, .56], [.93, .9, .86]], BONT = [[.66, .7, .74], [.74, .5, .38], [.7, .64, .46]];
export function doekDelen(b, { nu, nv, vlak, BR, LANG, zaad, banen = 4, k = () => 1, wap = () => 0, fijn = true, bont = 1 }) {
  const r = lot(zaad * 13 + 5), knip = (n, m) => { const w = Array.from({ length: n }, () => .7 + r() * .6), t = w.reduce((a, c) => a + c), uit = [0]; let q = 0; for (const x of w) { q += x / t; uit.push(Math.round(q * m)); } uit[n] = m; return [...new Set(uit)]; };
  const X = knip(banen, nu), op = opDoek(vlak, nu, nv), naden = []; let vorig = -1, accent = bont;
  for (let i = 0; i + 1 < X.length; i++) { const Y = knip(1 + Math.round(r() * 1.6 + .3), nv); if (i) naden.push([0, X[i] / nu, 0, 1]);
    for (let j = 0; j + 1 < Y.length; j++) { let q; do q = r() * LINNEN.length | 0; while (q === vorig); vorig = q; let kl = LINNEN[q]; if (accent && r() < .22) { kl = BONT[r() * BONT.length | 0]; accent--; } const [i0, i1, j0, j1] = [X[i], X[i + 1], Y[j], Y[j + 1]], dwars = r() < .35, u0 = r() * 3, w = (.94 + r() * .1);
      b.kleur(...kl.map(c => c * w)); b.net(i1 - i0, j1 - j0, (u, v, a, c) => vlak((i0 + a) / nu, (j0 + c) / nv, i0 + a, j0 + c), 'doek', { om: true, uv: (u, v) => { const x = meng(i0, i1, u) / nu * BR + u0, y = meng(j0, j1, v) / nv * LANG; return dwars ? [y, x] : [x, y]; }, k: (u, v) => k(meng(i0, i1, u) / nu, meng(j0, j1, v) / nv), wap: (u, v) => wap(meng(i0, i1, u) / nu, meng(j0, j1, v) / nv) }); if (j) naden.push([1, j0 / nv, i0 / nu, i1 / nu]); } }
  if (!fijn) return op;
  for (const [as, w, van, tot] of naden) { const p = (t, q, uit) => { const l = meng(van, tot, t); return as ? op(l, Math.max(0, Math.min(1, w + q / LANG)), uit) : op(Math.max(0, Math.min(1, w + q / BR)), l, uit); }, lang = (tot - van) * (as ? BR : LANG), N = Math.max(2, Math.round(lang * 8));
    b.kleur(.8, .75, .66); b.net(1, N, (u, v) => p(v, (u - .5) * .034, .007), 'doek', { uv: (u, v) => [u * .05, v * lang], om: !as, wap: (u, v) => { const l = meng(van, tot, v); return as ? wap(l, w) : wap(w, l); } });
    b.kleur(.5, .42, .32); for (let s = .05; s < lang; s += .085) { const t = s / lang, e = .021 + r() * .006, A = p(t, -e, .011), C = p(Math.min(1, t + .03 / lang), e, .011), d = een(min(p(Math.min(1, t + .01), 0, .011), p(Math.max(0, t - .01), 0, .011))), n = [0, 1, 0], id = [plus(A, d, -.005), plus(A, d, .005), plus(C, d, .005), plus(C, d, -.005)].map((q, i) => b.punt(q, n, i * .01, i > 1 ? .05 : 0, 'touw')); b.vier(...id); } }
  return op;
}
/* zoom: het touw dat in de rand genaaid zit */
export function zoom(b, op, n = 30, d = .011) { b.kleur(1); for (const f of [u => op(u, 0), u => op(u, 1), v => op(0, v), v => op(1, v)]) b.buis(Array.from({ length: n + 1 }, (_, i) => f(i / n)), d, { m: 4, laag: 'touw' }); }
