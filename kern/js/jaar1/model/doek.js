/* Doek: hoe het hangt (berekend) en hoe het gemaakt is: banen en stukken oud zeil, met grove steken aan elkaar genaaid. Voor het slaapzeil, het schaduwzeil en alles wat van doek is. */
import { V, meng, lot } from './bouw.js';
const { plus, min, een } = V;
/* doek als net van draden met gewicht: hangt, botst tegen de balk en de grond, en zit vast waar het vastgebonden is */
/* wat al eens gevallen is, valt niet opnieuw: het lichte en het grove model hebben hetzelfde doek, en een zeil waar enkel iets náást verandert ook */
const GEVALLEN = new Map();
export function* val({ nu, nv, start, vast, stap = null, los = 1.01, balk = null, grond, rug, rondes = 120, zwaar = .0002 }) {
  const P = [], Q = [], id = (i, j) => j * (nu + 1) + i; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = start(i / nu, j / nv); P.push(p.slice()); Q.push(p.slice()); }
  let top = -1e9; const hoogtes = []; { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }  for (let a = 0; a <= 12; a++) for (let c = 0; c <= 12; c++) hoogtes.push(grond(x0 - .4 + (x1 - x0 + .8) * a / 12, z0 - .4 + (z1 - z0 + .8) * c / 12)); top = Math.max(...hoogtes) + .25; }   // hoger dan dit komt de grond onder het doek niet
  const sleutel = JSON.stringify([nu, nv, P, vast, stap, los, balk && [balk.x0, balk.x1, balk.r, balk.z, balk.y(balk.x0), balk.y((balk.x0 + balk.x1) / 2), balk.y(balk.x1)], rug, rondes, zwaar, hoogtes]), oud = GEVALLEN.get(sleutel); if (oud) return (u, v, i, j) => oud[j * (nu + 1) + i];
  const vs = new Map(vast.map(([i, j, p]) => [id(i, j), p])), D = []; const [du, dv] = stap ?? [0, 0]; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { if (i < nu) D.push([id(i, j), id(i + 1, j), du, 1]); if (j < nv) D.push([id(i, j), id(i, j + 1), dv, 1]); if (i < nu && j < nv) { const d = Math.hypot(du, dv); D.push([id(i, j), id(i + 1, j + 1), d, .35], [id(i + 1, j), id(i, j + 1), d, .35]); } if (i + 1 < nu) D.push([id(i, j), id(i + 2, j), du * 2, .06]); if (j + 1 < nv) D.push([id(i, j), id(i, j + 2), dv * 2, .06]); }
  if (!stap) for (const d of D) d[2] = Math.hypot(...P[d[0]].map((q, k) => q - P[d[1]][k])) * los;   // zonder vaste maat: het doek is zo groot als het gespannen ligt, plus een beetje speling
  /* dezelfde som als vroeger, maar met platte rijen getallen; de hoogte van de grond wordt enkel gevraagd voor wie er dicht bij komt: dat was driekwart van de tijd */
  const n = P.length, m = D.length, X = new Float64Array(n * 3), O = new Float64Array(n * 3), DA = new Int32Array(m), DB = new Int32Array(m), DL = new Float64Array(m), DS = new Float64Array(m), sq = Math.sqrt; P.forEach((p, i) => { X.set(p, i * 3); O.set(p, i * 3); }); D.forEach(([a, b, l, q], i) => { DA[i] = a * 3; DB[i] = b * 3; DL[i] = l; DS[i] = q * .5; });
  const vi = [...vs], bi = balk ? Array.from({ length: nu + 1 }, (_, i) => id(i, rug) * 3) : [];
  for (let t = 0; t < rondes; t++) { if (t % 2 === 0) yield; for (let i = 0; i < n * 3; i++) { const v = (X[i] - O[i]) * .9; O[i] = X[i]; X[i] += v; if (i % 3 === 1) X[i] -= zwaar; }
    for (let h = 0; h < 7; h++) { for (let i = 0; i < m; i++) { const a = DA[i], b = DB[i], l = DL[i], x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], d = sq(x * x + y * y + z * z) || 1e-6, f = (d - l) / d * DS[i] * (d < l ? .5 : 1); X[a] += x * f; X[a + 1] += y * f; X[a + 2] += z * f; X[b] -= x * f; X[b + 1] -= y * f; X[b + 2] -= z * f; } for (const [i, p] of vi) { X[i * 3] = p[0]; X[i * 3 + 1] = p[1]; X[i * 3 + 2] = p[2]; }
      for (const i of bi) { X[i + 1] = balk.y(X[i]) + balk.r + .012; X[i + 2] = balk.z; } // op de balk blijft het doek liggen: het is te ruw om te glijden
      for (let i = 0; i < n * 3; i += 3) { if (balk && X[i] > balk.x0 - .02 && X[i] < balk.x1 + .02) { const y = balk.y(X[i]), dy = X[i + 1] - y, dz = X[i + 2] - balk.z, d = Math.hypot(dy, dz), r = balk.r + .012; if (d < r) { const e = d || 1; X[i + 1] = y + dy / e * r; X[i + 2] = balk.z + dz / e * r; } } if (X[i + 1] < top) { const g = grond(X[i], X[i + 2]) + .015; if (X[i + 1] < g) X[i + 1] = g; } } } }
  for (let i = 0; i < n; i++) P[i] = [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]];
  GEVALLEN.set(sleutel, P); if (GEVALLEN.size > 12) GEVALLEN.delete(GEVALLEN.keys().next().value);
  return (u, v, i, j) => P[id(i, j)];
}


/* punt op het doek tussen de draden in; uit = zoveel boven het doek */
export const opDoek = (vlak, nu, nv) => (u, v, uit = 0) => { const a = u * nu, c = v * nv, i = Math.max(0, Math.min(nu - 1, a | 0)), j = Math.max(0, Math.min(nv - 1, c | 0)), p = (q, w) => vlak(q / nu, w / nv, q, w), A = p(i, j), C = p(i + 1, j), D = p(i, j + 1), E = p(i + 1, j + 1), f = a - i, g = c - j, m = [0, 1, 2].map(k => meng(meng(A[k], C[k], f), meng(D[k], E[k], f), g)); if (!uit) return m; let n = een(V.kruis(min(D, A), min(C, A))); if (n[1] < 0) n = plus([0, 0, 0], n, -1); return plus(m, n, uit); };

/* het doek zelf: banen van ongelijke breedte, elk uit een paar stukken van ander, verweerd linnen. Een naad is een dubbele rand met steken. */
const LINNEN = [[1.12, 1.08, 1], [1, .87, .68], [.8, .8, .79], [1.06, .98, .84], [.86, .73, .56], [.93, .9, .86]], BONT = [[.66, .7, .74], [.74, .5, .38], [.7, .64, .46]];
export function doekDelen(b, { nu, nv, vlak, BR, LANG, zaad, banen = 4, k = () => 1, wap = () => 0, fijn = true, bont = 1, kleuren = LINNEN, accenten = BONT, banden = [] }) {
  const r = lot(zaad * 13 + 5), knip = (n, m) => { const w = Array.from({ length: n }, () => .7 + r() * .6), t = w.reduce((a, c) => a + c), uit = [0]; let q = 0; for (const x of w) { q += x / t; uit.push(Math.round(q * m)); } uit[n] = m; return [...new Set(uit)]; };
  const X = knip(banen, nu), op = opDoek(vlak, nu, nv), naden = []; let vorig = -1, accent = bont;
  for (let i = 0; i + 1 < X.length; i++) { const Y = knip(1 + Math.round(r() * 1.6 + .3), nv); if (i) naden.push([0, X[i] / nu, 0, 1]);
    for (let j = 0; j + 1 < Y.length; j++) { let q; do q = r() * kleuren.length | 0; while (q === vorig); vorig = q; let kl = kleuren[q]; if (accent && r() < .22) { kl = accenten[r() * accenten.length | 0]; accent--; } const [i0, i1, j0, j1] = [X[i], X[i + 1], Y[j], Y[j + 1]], dwars = r() < .35, u0 = r() * 3, w = (.94 + r() * .1);
      /* ingeweven of opgenaaide banden: het stuk valt daar in kleinere stukken uiteen, elk met zijn kleur */ const Bn = banden.map(([a, c, e, f, q]) => { const x = Math.round(a * nu), y = Math.round(e * nv); return [x, Math.max(x + 1, Math.round(c * nu)), y, Math.max(y + 1, Math.round(f * nv)), q]; }), snij = (a, c, h) => [...new Set([a, c, ...Bn.flatMap(q => [q[h], q[h + 1]]).filter(q => q > a && q < c)])].sort((a, c) => a - c), Sx = snij(i0, i1, 0), Sy = snij(j0, j1, 2);
      for (let s = 0; s + 1 < Sx.length; s++) for (let t = 0; t + 1 < Sy.length; t++) { const [x0, x1, y0, y1] = [Sx[s], Sx[s + 1], Sy[t], Sy[t + 1]], q = Bn.find(q => x0 >= q[0] && x1 <= q[1] && y0 >= q[2] && y1 <= q[3]); b.kleur(...(q ? q[4] : kl).map(c => c * w)); b.net(x1 - x0, y1 - y0, (u, v, a, c) => vlak((x0 + a) / nu, (y0 + c) / nv, x0 + a, y0 + c), 'doek', { om: true, uv: (u, v) => { const x = meng(x0, x1, u) / nu * BR + u0, y = meng(y0, y1, v) / nv * LANG; return dwars ? [y, x] : [x, y]; }, k: (u, v) => k(meng(x0, x1, u) / nu, meng(y0, y1, v) / nv), wap: (u, v) => wap(meng(x0, x1, u) / nu, meng(y0, y1, v) / nv) }); } if (j) naden.push([1, j0 / nv, i0 / nu, i1 / nu]); } }
  if (!fijn) return op;
  for (const [as, w, van, tot] of naden) { const p = (t, q, uit) => { const l = meng(van, tot, t); return as ? op(l, Math.max(0, Math.min(1, w + q / LANG)), uit) : op(Math.max(0, Math.min(1, w + q / BR)), l, uit); }, lang = (tot - van) * (as ? BR : LANG), N = Math.max(2, Math.round(lang * 8));
    b.kleur(.8, .75, .66); b.net(1, N, (u, v) => p(v, (u - .5) * .034, .007), 'doek', { uv: (u, v) => [u * .05, v * lang], om: !as, wap: (u, v) => { const l = meng(van, tot, v); return as ? wap(l, w) : wap(w, l); } });
    b.kleur(.5, .42, .32); for (let s = .05; s < lang; s += .085) { const t = s / lang, e = .021 + r() * .006, A = p(t, -e, .011), C = p(Math.min(1, t + .03 / lang), e, .011), d = een(min(p(Math.min(1, t + .01), 0, .011), p(Math.max(0, t - .01), 0, .011))), n = [0, 1, 0], id = [plus(A, d, -.005), plus(A, d, .005), plus(C, d, .005), plus(C, d, -.005)].map((q, i) => b.punt(q, n, i * .01, i > 1 ? .05 : 0, 'touw')); b.vier(...id); } }
  return op;
}
/* zoom: het touw dat in de rand genaaid zit */
export function zoom(b, op, n = 30, d = .011) { b.kleur(1); for (const f of [u => op(u, 0), u => op(u, 1), v => op(0, v), v => op(1, v)]) b.buis(Array.from({ length: n + 1 }, (_, i) => f(i / n)), d, { m: 4, laag: 'touw' }); }

