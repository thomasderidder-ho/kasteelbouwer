/* De grond onder en rond een ruïne. Een huis staat nooit zomaar op een helling: de vloer is achteraan ingegraven en vooraan opgehoogd, achter het huis loopt een geul voor het hellingwater.
   Daarna begint het verval: de muur valt, het puin ligt aan haar voet, aarde en blad vullen de gaten en er groeit gras over. Daarom hoort het puin bij het land en ligt het er niet los op.
   Alles staat in de eigen assen van de ruïne (ruineplan.js) en boven haar peil. Zuivere data, zonder tekenwerk. */
import { RUINES } from './ruineplan.js';
import { X0, Z0, NX, NZ } from '../maat.js';
import { fbm, klem, glad, mix } from '../land.js';
const naarLijn = (d, u, v) => { const [a, b] = d.a, x = d.b[0] - a, y = d.b[1] - b, l = Math.hypot(x, y), t = ((u - a) * x + (v - b) * y) / l, s = ((v - b) * x - (u - a) * y) / l; return [t, s, l]; };
const VORM = {
  /* een vlak op vaste hoogte, met zachte rand */
  vlakte(d, u, v, h, p) { const e = Math.max(d.a[0] - u, u - d.b[0], d.a[1] - v, v - d.b[1]); return mix(h, p + d.y + (d.vu ?? 0) * u + (d.vv ?? 0) * v, glad(d.rand ?? 1, 0, e)); },
  /* een hoop puin onder de aarde: onregelmatig, met een steile kant tegen de muur als die erlangs loopt */
  bult(d, u, v, h) { const c = Math.cos((d.draai ?? 0) * Math.PI / 180), s = Math.sin((d.draai ?? 0) * Math.PI / 180), a = u - d.u, b = v - d.v, q = Math.hypot((a * c + b * s) / d.ru, (b * c - a * s) / d.rv) + (fbm(u * .9 + d.u, v * .9, 3) - .5) * .7; return h + d.h * glad(1.05, .1, q) * (.75 + .5 * fbm(u * 1.7 + 9, v * 1.7 + d.v, 2)); },
  geul(d, u, v, h) { const [t, s, l] = naarLijn(d, u, v); return h - d.diep * glad(d.br, d.br * .25, Math.abs(s + (fbm(t * .4, d.a[1], 2) - .5) * .5)) * glad(-.6, .6, t) * glad(l + .6, l - .6, t); },
  /* een ovale kom op vaste hoogte, voor water */
  kom(d, u, v, h, p) { const q = Math.hypot((u - d.u) / d.ru, (v - d.v) / d.rv) + (fbm(u * .8, v * .8 + 3, 2) - .5) * .35; return mix(h, p + d.y - .22 * glad(1, .2, q), glad(1.9, 1, q)); },
  /* een putje onder een bak: de grond mag er niet in staan */
  kuil(d, u, v, h) { return h - d.diep * glad(d.r + .35, d.r, Math.hypot(u - d.u, v - d.v)); },
  /* een recht hellend vlak, voor een uitgehakte trap */
  helling(d, u, v, h, p) { const [t, s0, l] = naarLijn(d, u, v), s = s0 - (d.bocht ?? 0) * Math.sin(klem(t / l) * 6.28), rr = (d.rand ?? .7) * (.5 + 1.6 * fbm(t * .5, s > 0 ? 3 : 9, 2)), k = glad(d.br / 2 + rr, d.br / 2 + .05, Math.abs(s)) * glad(-.7, 0, t) * glad(l + .7, l, t); return mix(h, p + mix(d.y0, d.y1, klem(t / l)) - .2, k); } };
/* puin langs een muur: aan weerszijden zoveel meter hoog tegen de steen, uitlopend over ongeveer twee keer die hoogte plus een halve meter */
function voetpuin(d, u, v) { const [t, s, l] = naarLijn(d, u, v); if (t < -1.5 || t > l + 1.5) return 0; const P = d.puin[s < 0 ? 0 : 1], hoog = P.length ? P[Math.round(klem(t / l) * (P.length - 1))] : P, ver = Math.abs(s) - (d.dik ?? .56) / 2 + Math.max(0, -t, t - l) + (fbm(u * 1.1, v * 1.1 + 4, 3) - .5) * .7; return hoog * glad(.4 + 1.9 * hoog, 0, ver); }
/* hoe ver een punt van een onderdeel ligt; enkel daar wordt het raster fijn */
const ver = (d, u, v) => { if (d.wat === 'vlakte') return Math.hypot(Math.max(0, d.a[0] - u, u - d.b[0]), Math.max(0, d.a[1] - v, v - d.b[1])); if (d.a && d.b) { const [t, s, l] = naarLijn(d, u, v); return Math.hypot(s, Math.max(0, -t, t - l)); } return Math.max(0, Math.hypot(u - (d.u ?? 0), v - (d.v ?? 0)) - (d.ru ? Math.max(d.ru, d.rv) : d.r ?? 0)); };
/* een ruïne die met de grond mee kantelt (r.helt): alles wordt eerst recht gebouwd en dan samen schuin gezet */
const schuin = r => r.helt ? r.delen.map(d => d.wat === 'vlakte' && !d.los ? { ...d, vu: r.helt[0], vv: r.helt[1] } : d) : r.delen;
const G = RUINES.filter(r => r.peil !== undefined).map(r => ({ r, P: schuin(r).filter(d => VORM[d.wat]), M: r.delen.filter(d => d.wat === 'muur' && d.puin), N: r.delen.filter(d => VORM[d.wat] || d.wat === 'muur'), R: r.straal + 5 }));
export const RUINEGROND = G.length > 0;
const eigen = (r, x, z) => { const a = r.hoek * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), X = x - r.x, Z = z - r.z; return [X * c + Z * s, Z * c - X * s]; };
function vorm(h, x, z) { for (const { r, P, M, R } of G) { if (Math.abs(x - r.x) > R || Math.abs(z - r.z) > R) continue; const [u, v] = eigen(r, x, z); for (const d of P) h = VORM[d.wat](d, u, v, h, r.peil); let e = 0; for (const d of M) e = Math.max(e, voetpuin(d, u, v)); h += e; } return h; }
let HEEL = null;
/* de grove kaart (1 m), voor het land gemaakt wordt: zo kloppen licht, gras en looproutes vanzelf */
export function metRuines(kaart) { if (!RUINEGROND) return kaart; const { H } = kaart; HEEL = new Float32Array(H); for (const { r, R } of G) for (let j = Math.max(0, Math.floor(r.z - R - Z0)); j <= Math.min(NZ - 1, r.z + R - Z0); j++) for (let i = Math.max(0, Math.floor(r.x - R - X0)); i <= Math.min(NX - 1, r.x + R - X0); i++) { const k = j * NX + i; H[k] = vorm(HEEL[k], i + X0, j + Z0); } return kaart; }
/* vlakbij de muren een fijner raster (wand.js): daar is een puinhelling van een meter breed echt een helling */
export function fijneGrond(land) { if (!RUINEGROND || !HEEL) return; const H = HEEL, oud = land.fijn, na = land.nabij; HEEL = null;
  const op0 = (x, z) => { const X = klem(x - X0, 0, NX - 1.001), Z = klem(z - Z0, 0, NZ - 1.001), i = X | 0, j = Z | 0, f = X - i, g = Z - j, k = j * NX + i; return mix(mix(H[k], H[k + 1], f), mix(H[k + NX], H[k + NX + 1], f), g); };
  const bij = (x, z, m) => G.some(({ r, R, N }) => Math.abs(x - r.x) < R - 1 + m && Math.abs(z - r.z) < R - 1 + m && N.some(d => ver(d, ...eigen(r, x, z)) < (d.wat === 'vlakte' ? 3.2 : 2) + m));
  land.fijn = (x, z) => bij(x, z, 0) ? vorm(op0(x, z), x, z) : oud(x, z); land.nabij = (x, z, m = 0) => na(x, z, m) || bij(x, z, m); }
