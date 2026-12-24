/* Het land onder het dorp voor één jaar: straten, vloeren, erven en terrassen als vlakken in de helling. Een sprong in hoogte valt altijd binnen de dikte van een muur. */
import { klem, meng, glad, inVeelhoek, naarRand } from './meet.js';
export const VAK = [22, -60, 100, 36], STAP = .25;
export function maakTerrein(D, basis, jaar = D.tot) {
  const [x0, z0, x1, z1] = VAK, B = Math.round((x1 - x0) / STAP) + 1, H = Math.round((z1 - z0) / STAP) + 1, G = new Float32Array(B * H), soort = new Uint8Array(B * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < B; i++) G[j * B + i] = basis(x0 + i * STAP, z0 + j * STAP);
  const N = G.slice(), doos = (V, r, doe) => { const xs = V.map(p => p[0]), zs = V.map(p => p[1]), a = Math.max(0, Math.floor((Math.min(...xs) - r - x0) / STAP)), b = Math.min(B - 1, Math.ceil((Math.max(...xs) + r - x0) / STAP)), c = Math.max(0, Math.floor((Math.min(...zs) - r - z0) / STAP)), d = Math.min(H - 1, Math.ceil((Math.max(...zs) + r - z0) / STAP)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) doe(x0 + i * STAP, z0 + j * STAP, j * B + i); };
  /* straten: dwars vlak, langs mee met de helling, met een zachte berm. Waar er twee samenkomen, telt elke straat mee naar hoe dicht ze is */
  const W = new Float32Array(B * H), T = new Float32Array(B * H), Y = new Float32Array(B * H);
  for (const s of D.net.straten) { if (s.jaar > jaar) continue; doos(s.lat.P, s.br / 2 + 1.6, (x, z, k) => { const [q, d, af] = s.lat.plaats(x, z); if (af > s.br / 2 + 1.6) return; const muur = s.steen <= jaar && s.soort !== 'pad' ? glad(.4, .6, Math.abs(s.hoogte(q) - N[k])) : 0, w = 1 - glad(s.br / 2 + .05 + .16 * muur, s.br / 2 + (s.soort === 'pad' ? 1.5 : 1.15 - .72 * muur), af); /* waar een bestrate straat ver boven of onder de helling ligt, komt een keermuur in de plaats van een berm */ if (w <= 0) return; const e = w * w * w; W[k] = Math.max(W[k], w); Y[k] += e * s.hoogte(q); T[k] += e; if (w > .5) soort[k] = 1; }); }
  for (let k = 0; k < G.length; k++) if (W[k] > 0) G[k] = meng(N[k], Y[k] / T[k], W[k]);
  const P = D.net.pleinV; doos(P.rand, 1.6, (x, z, k) => { const in_ = inVeelhoek(P.rand, x, z), d = in_ ? 0 : naarRand(P.rand, x, z); if (d > 1.7) return; const h = P.h - ((x - P.m[0]) * P.u[0] + (z - P.m[1]) * P.u[1]) * .035, lager = h > N[k] + .1, w = 1 - glad(0, lager ? .3 : 1.7, d); if (lager && d > .3) return; G[k] = meng(G[k], h, W[k] > 0 && !in_ ? w * (1 - W[k]) : W[k] > 0 ? meng(1, glad(0, .3, naarRand(P.rand, x, z)), W[k]) : w); if (in_) soort[k] = 2; });
  for (const t of D.tuinen) if (t.jaar <= jaar && !(t.weg <= jaar)) doos(t.hoek, 0, (x, z, k) => { if (inVeelhoek(t.hoek, x, z) && naarRand(t.hoek, x, z) > .19) { G[k] = t.vloer; soort[k] = t.soort === 'moes' ? 4 : 3; } });
  /* een erf loopt door tot tegen de gevel van het huis, zonder randje aarde ertussen */
  for (const t of D.tuinen) if (t.jaar <= jaar && !(t.weg <= jaar)) { const C = D.cellen.filter(c => c.jaar <= jaar && Math.abs(c.hoek[0][0] - t.hoek[0][0]) < 16 && Math.abs(c.hoek[0][1] - t.hoek[0][1]) < 16); doos(t.hoek, .35, (x, z, k) => { if ((inVeelhoek(t.hoek, x, z) || naarRand(t.hoek, x, z) < .3) && C.some(c => (inVeelhoek(c.hoek, x, z) || naarRand(c.hoek, x, z) < .45))) { G[k] = t.vloer; if (!soort[k]) soort[k] = 3; } }); }
  for (const c of D.cellen) if (c.jaar <= jaar) doos(c.hoek, 0, (x, z, k) => { if (inVeelhoek(c.hoek, x, z) && naarRand(c.hoek, x, z) > .27) { G[k] = vloerOnder(c, jaar); soort[k] = 5; } });
  const op = (x, z) => { const X = (x - x0) / STAP, Z = (z - z0) / STAP; if (X < 0 || Z < 0 || X > B - 1 || Z > H - 1) return basis(x, z); const i = Math.min(B - 2, X | 0), j = Math.min(H - 2, Z | 0), f = X - i, g = Z - j, k = j * B + i; return meng(meng(G[k], G[k + 1], f), meng(G[k + B], G[k + B + 1], f), g); };
  return { op, G, B, H, soort, wat: (x, z) => soort[klem(Math.round((z - z0) / STAP), 0, H - 1) * B + klem(Math.round((x - x0) / STAP), 0, B - 1)] };
}
/* hoogte van een lage stal onder de kamer: 2,05 m vrij plus de balklaag */
export const ONDER = 2.3; export const vloerOnder = (c, jaar) => c.onder && c.onder.jaar <= jaar ? c.vloer - ONDER : c.vloer - .02;
