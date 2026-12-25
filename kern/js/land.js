/* Kern, laag 1: het land van de uitsnede. Zuivere data, zonder three.js. Maten in meter, x naar het oosten, z naar het zuiden.
   Compositie: de kijker staat op een donkere heuvel (zuidwest) en kijkt over een dalende helling naar de vallei met rivier en dorp,
   met de berg links achter en de zee rechts achter. Alles volgt uit h(x, z), dus er zijn geen losse stukken die moeten aansluiten. */
/* WILD: hetzelfde land vóór er iemand woont, dus zonder dorp, akkers, terrassen en wegen (enkel op de proefpagina van het kamp) */
export const PROEF = !!globalThis.__wild, JAAR1 = !!globalThis.__jaar1, WILD = PROEF || JAAR1;   // PROEF: het proefmodel van het kamp; JAAR1: het eerste jaar in het echte landschap (jaar1/)
/* CORSICA: dezelfde compositie in graniet, met maquis en dennen (enkel op corsica.html) */
export const CORSICA = !!globalThis.__corsica;
import { vlakPlek, pasVlak } from './jaar1/plekken.js';
import { X0, Z0, NX, NZ } from './maat.js';
import { EILAND, EIGENMOND } from './eilanden/nu.js';   // een ander eiland (?eiland=naam): eigen rivier, kloof en voorden
export { HALF, X0, Z0, X1, Z1, NX, NZ, BX, BZ, TX, TZ, UV, UVV, RANDG, buiten, kaartmaat } from './maat.js';
export const STAP = 1;           // hoogteraster van 1 m; hoe groot de kaart is staat in maat.js
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, glad = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const h2 = (i, j) => { let n = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const ruis = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
export const fbm = (x, z, n = 4) => { let s = 0, a = .5, w = 0; for (let k = 0; k < n; k++) { s += a * ruis(x, z); w += a; a *= .5; const t = x * 1.6 - z * 1.2 + 17.3; z = x * 1.2 + z * 1.6 + 5.1; x = t; } return s / w; };
const zachtMin = (a, b, k) => { const t = klem(.5 + .5 * (b - a) / k); return mix(b, a, t) - k * t * (1 - t); };
// loodrechte afstand tot een lijn van punten [x, z, waarde...]; geeft afstand, waarde op dat punt en weg langs de lijn
/* wordt bij het laden honderdduizenden keren gevraagd: de lengtes van de stukken worden onthouden, en een stuk dat duidelijk verder ligt dan het beste tot nu, wordt niet volledig uitgerekend. De uitkomst is tot op de laatste decimaal dezelfde */
const LENGTES = new WeakMap(); const lengtes = L => { const l = new Float64Array(L.length * 4); let s = 0; for (let k = 0; k + 1 < L.length; k++) { const dx = L[k + 1][0] - L[k][0], dz = L[k + 1][1] - L[k][1], q = Math.hypot(dx, dz); l.set([dx, dz, q, s], k * 4); s += q; } LENGTES.set(L, l); return l; };
export function langs(L, x, z) { let l = LENGTES.get(L); if (l?.length !== L.length * 4) l = lengtes(L); let d = 1e9, dd = 1e18, K = -1, T = 0; for (let k = 0, i = 0; k + 1 < L.length; k++, i += 4) { const a = L[k], dx = l[i], dz = l[i + 1], n = l[i + 2], px = x - a[0], pz = z - a[1], t = klem((px * dx + pz * dz) / (n * n)), ex = px - dx * t, ez = pz - dz * t; if (ex * ex + ez * ez > dd) continue; const q = Math.hypot(ex, ez); if (q < d) { d = q; dd = q * q * 1.000001; K = k; T = t; } }
  if (K < 0) return null; const a = L[K], b = L[K + 1], v = []; for (let i = 2; i < a.length; i++) v.push(mix(a[i], b[i], T)); return { d, t: T, k: K, v, s: l[K * 4 + 3] + l[K * 4 + 2] * T }; }
export const zacht = (P, n = 7) => { const uit = []; for (let k = 0; k + 1 < P.length; k++) { const a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)]; for (let i = 0; i < n; i++) { const t = i / n; uit.push(b.map((_, q) => q < 2 ? .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) : mix(b[q], c[q], t))); } } uit.push(P[P.length - 1]); return uit; };
//                 x     z   bodem breedte steil
/* de laatste meters bij de uitgewerkte kust: achter de strandwal naar het noorden en dan langs de rotsen naar zee (zie mond.js) */
const MONDLOOP = [[68, 61.6, .98, 4.4, .2], [74, 63.6, .98, 5.4, .2], [80, 63, .98, 5.4, .2], [85.6, 59.6, .98, 4, .2], [90, 56, .98, 2.8, .2], [94.6, 54.2, .8, 2.3, .2], [99.5, 54, .5, 3, .2]];
export const RIVIER = EIGENMOND ? zacht(EILAND.rivier) : EILAND ? zacht([...EILAND.rivier, ...MONDLOOP]) : zacht([[-158, -132, 104, .8, 1], [-128, -116, 74, 1.2, 1.7], [-104, -92, 50, 1.5, 3], [-88, -74, 21, 2.2, 4.4], [-70, -46, 14.5, 2.8, 4.2], [-52, -26, 12.2, 3, 3], [-40, 2, 10.4, 3, .8], [-18, 26, 8, 3.4, .32], [8, 46, 5.4, 3.6, .22], [34, 50, 3.6, 4, .22], [60, 58, 1.8, 4.6, .24], ...JAAR1 || globalThis.__kust ? MONDLOOP : [[88, 70, .2, 6, .2], [116, 78, -1.6, 9, .16]]]);
export const KLOOF = EILAND ? zacht(EILAND.kloof ?? [[4000, 4000, -20, 3, 1], [4020, 4000, -20, 3, 1]]) : zacht([[-84, -146, 82, .8, 1.2], [-62, -130, 50, 1.2, 2.4], [-36, -113, 15, 2.2, 4.4], [2, -98, 5.5, 3, 4.6], [40, -92, 1.4, 4, 4.6], [70, -89, -1.4, 5, 4], [116, -84, -5, 8, 2.4]]);
export const DORP = { x: 34, z: 4, as: zacht([[64, 47], [58, 36], [48, 27], [37, 18], [30, 6], [26, -8], [18, -20], [8, -30]]), plein: [31, 8] };
export const PAD = zacht([[-118, 128], [-92, 112], [-66, 98], [-44, 78], [-20, 62], [4, 53], [14, 40], [30, 30], [37, 19]]);   // van de heuvel naar de brug en het dorp
export const BRUG = { x: 9, z: 46.6 };
/* voorden: waar de rivier breed en ondiep over een grindbank loopt en de oevers zacht aflopen. Hier steekt iedereen over. De eerste ligt op de weg van het strand naar de vallei, de tweede waar de rivier de lagune in loopt en haar grind laat vallen */
export const VOORDEN = EIGENMOND ? EILAND.voorden : [EILAND ? EILAND.voorde : { x: 25, z: 48.2, r: 3.4 }, { x: 60.5, z: 58.3, r: 3.6 }];
export const bijVoorde = (x, z, m = 0) => VOORDEN.some(v => Math.hypot(v.x - x, v.z - z) < v.r + m);
/* percelen: elk punt is een akker; het dichtste punt wint. soort: 0 weide, 1 koren, 2 hooi, 3 geploegd, 4 boomgaard, 5 wijngaard */
export const PERCELEN = [[-70, 70, 2, .5], [-46, 52, 1, .42], [-24, 74, 1, .7], [-62, 36, 0, .2], [-2, 82, 2, .1], [22, 74, 3, .15], [-96, 60, 0, .9], [-34, 98, 3, .6], [48, 80, 0, .2], [-88, 28, 4, .5], [20, 100, 1, -.1], [-8, 108, 0, .3], [70, 100, 5, -.2], [46, 112, 2, -.3], [-20, 40, 0, .5]];
export const perceel = (x, z) => { const X = x + (ruis(x * .06, z * .06) - .5) * 9, Z = z + (ruis(x * .06 + 9, z * .06) - .5) * 9; let a = 1e9, b = 1e9, k = 0; PERCELEN.forEach((p, i) => { const d = Math.hypot(X - p[0], Z - p[1]); if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; }); return { k, soort: PERCELEN[k][2], hoek: PERCELEN[k][3], rand: (b - a) / 2 }; };
// afstand tot de kust: positief op het land; een baai bij de monding, een landtong met toren in het noordoosten
export function kust(x, z) { const oost = 118 + 16 * Math.sin(z * .021 + .6) + 9 * Math.sin(z * .057 + 1) + (fbm(x * .03, z * .03, 3) - .5) * 26 - 34 * Math.exp(-(((z - 74) / 30) ** 2)) + 42 * Math.exp(-(((z + 34) / 20) ** 2)) - 22 * Math.exp(-(((z + 86) / 16) ** 2)) + (CORSICA ? (Math.abs(2 * fbm(x * .05 + 3, z * .05 + 40, 2) - 1) - .28) * 26 * (1 - Math.exp(-(((z + 34) / 14) ** 2))) * (1 - Math.exp(-(((z - 74) / 26) ** 2))) : 0) - x, noord = z + 172 + 14 * Math.sin(x * .03) + (fbm(x * .04 + 7, z * .04, 3) - .5) * 24; return zachtMin(oost, noord, 26); }
export const klif = (x, z) => klem(1 - 1.25 * Math.exp(-(((z - 78) / 38) ** 2)) - .7 * Math.exp(-(((z + 86) / 10) ** 2)));
const dorpZone = (x, z) => { if (WILD) return 0; const q = langs(DORP.as, x, z).d; return 1 - glad(16, 34, q); };
export const akkerZone = (x, z) => WILD ? 0 : glad(0, 14, (fbm(x * .035, z * .035 + 4, 3) - .5) * 30 + Math.min(z - 22 - Math.max(0, x + 40) * .12, 124 - z + Math.max(0, -x - 40) * -.5, x + 108, 92 - x)) ;
export function hoogte(x, z) {
  const K = kust(x, z), C = klif(x, z), land = Math.max(0, K); let h = 5 + 13 * (1 - Math.exp(-land / 70)) + (fbm(x * .013 + 4, z * .013, 4) - .5) * 15;
  h += 40 * Math.exp(-((Math.hypot((x + 122) * .85, z - 150) / 66) ** 2)) + 9 * Math.exp(-(((x + 60) / 50) ** 2) - (((z - 128) / 34) ** 2));                       // de heuvel vooraan
  h += 13 * Math.exp(-((Math.hypot(x - 26, (z + 12) * .8) / 34) ** 2)) + 12 * Math.exp(-((Math.hypot(x - 128, z + 34) / 32) ** 2));                                 // de rug onder het dorp en de landtong
  h += 9 * Math.exp(-((langs(KLOOF, x, z).d / 34) ** 2)) * glad(120, 80, x) + 8 * Math.exp(-(((x + 62) / 26) ** 2) - (((z + 40) / 30) ** 2));       // hoogvlakte waar de kloven in snijden
  // berg: een kam met graten, naar het westen en noorden oplopend
  let berg = 0; { const g = langs([[-225, -20], [-176, -62], [-138, -112], [-86, -160], [-50, -200]], x, z), graat = 1 - Math.abs(2 * fbm(x * .017 + 2, z * .017 + 8, 4) - 1), top = [52, 82, 104, 80, 46], T = mix(top[g.k], top[g.k + 1], g.t); berg = Math.exp(-((g.d / 60) ** 1.55)); h += T * berg * (.62 + .52 * graat) + 10 * glad(80, 20, g.d) * (graat - .5); }
  // graniet verweert tot naalden op de kam
  if (CORSICA) { const naald = 1 - Math.abs(2 * fbm(x * .043 + 61, z * .043 + 12, 3) - 1); h += 34 * Math.pow(naald, 3) * glad(.55, .95, berg) + 7 * (naald - .5) * glad(.2, .6, berg); }
  // gesteente in hellende lagen: hoe steiler en hoger, hoe duidelijker de banken
  const vlek = glad(.36, .62, fbm(x * .028 + 31, z * .028, 3)), rots = klem(glad(.16, .42, berg) * (.35 + .65 * vlek) + glad(16, 3, land) * C * .6 + .55 * glad(24, 8, langs(KLOOF, x, z).d) * vlek), helt = x * .1 - z * .06 + (fbm(x * .018, z * .018, 3) - .5) * 26;
  if (CORSICA) { const bol = (s, o) => Math.abs(2 * fbm(x * s + o, z * s + o * 2, 2) - 1); h += rots * (13 * (bol(.034, 5) - .28) + 4.4 * (bol(.11, 17) - .28)); }   // graniet: bolle koppen met diepe naden ertussen, geen lagen
  else { const q = (h + helt) / 7.4, i = Math.floor(q), g = .5 + .3 * (h2(i, 5) - .5), f = q - i, e = f < g ? f * .5 : mix(g * .5, 1, glad(g, Math.min(1, g + .3), f) * .8 + .2 * (f - g) / (1 - g)); h = mix(h, (i + e) * 7.4 - helt, rots * .8); }
  // terrassen: akkers met lage muurtjes, het dorp in brede treden
  const wd = dorpZone(x, z), wa = akkerZone(x, z) * (1 - wd); { const s = wa > wd ? 1.7 : 2.6, w = Math.max(wa * .78, wd * .9), q = h / s, f = q - Math.floor(q); h = mix(h, (Math.floor(q) + f * .22 + .78 * glad(.8, .98, f)) * s, w); }
  // rivier en kloof snijden in
  for (const L of [RIVIER, KLOOF]) { const g = langs(L, x, z), [bodem, br, st] = g.v, u = g.d + (fbm(x * .07, z * .07, 2) - .5) * Math.min(5, g.d * .5), wand = bodem - .9 + .9 * glad(br * .5, br, u) + Math.max(0, u - br) * st * (.75 + .5 * glad(0, 14, u)) + Math.max(0, u - br - 22) ** 1.35 * .5; h = zachtMin(h, wand, st > 1 ? 2.5 : 4.5); }
  // kust: strand in de baai, klif elders
  const zee = -1.2 - 11 * glad(0, 55, -K) - 3 * glad(0, 6, -K); const br = mix(30, 4, C), t = glad(-1, br, K); return K < -1 ? zee : mix(zee, h, C > .5 ? Math.pow(t, .7) : t);
}
let vlak = null; const metPlek = (x, z) => JAAR1 ? vlakPlek(hoogte(x, z), x, z, vlak ??= pasVlak(hoogte)) : hoogte(x, z);
export function reken(hoogte_ = metPlek) { const H = new Float32Array(NX * NZ), vak = new Uint8Array(NX * NZ * 4); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, x = i + X0, z = j + Z0, h = H[k] = Math.round(hoogte_(x, z) * 200) / 200;
    const r = langs(RIVIER, x, z), kl = langs(KLOOF, x, z), nat = klem(Math.max(1 - (r.d - r.v[1]) / 26, .7 * (1 - kl.d / 14), glad(6, 1.5, h) * .5)), pad = WILD ? 0 : Math.max(CORSICA ? glad(1.9, 1, langs(PAD.slice(35), x, z).d) : glad(2.3, 1.2, langs(PAD, x, z).d), glad(2.8, 1.9, langs(DORP.as, x, z).d), glad(8, 6.8, Math.hypot(x - DORP.plein[0], (z - DORP.plein[1]) * 1.2)));
    vak.set([nat * 255, akkerZone(x, z) * (1 - dorpZone(x, z)) * 255, pad * 255, dorpZone(x, z) * 255], k * 4); } return { H, vak }; }
export function maakLand({ H, vak }) {
  const nor = new Uint8Array(NX * NZ * 4);
  const at = (i, j) => H[klem(j, 0, NZ - 1) * NX + klem(i, 0, NX - 1)];
  // hemelzicht: vergelijk met het gemiddelde van de omgeving (twee stralen)
  const S = new Float64Array((NX + 1) * (NZ + 1)); for (let j = 0; j < NZ; j++) { let r = 0; for (let i = 0; i < NX; i++) { r += H[j * NX + i]; S[(j + 1) * (NX + 1) + i + 1] = S[j * (NX + 1) + i + 1] + r; } } const gem = (i, j, r) => { const a = Math.max(0, i - r), b = Math.min(NX, i + r + 1), c = Math.max(0, j - r), d = Math.min(NZ, j + r + 1); return (S[d * (NX + 1) + b] - S[c * (NX + 1) + b] - S[d * (NX + 1) + a] + S[c * (NX + 1) + a]) / (b - a) / (d - c); };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, h = H[k], nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1), l = Math.hypot(nx, 2, nz), ao = klem(1 - Math.max(0, gem(i, j, 3) - h) * .22 - Math.max(0, gem(i, j, 14) - h) * .035, .25);
    nor.set([(nx / l * .5 + .5) * 255, (nz / l * .5 + .5) * 255, 2 / l * 255, ao * 255], k * 4); }
  const op = (x, z) => { const X = klem(x - X0, 0, NX - 1.001), Z = klem(z - Z0, 0, NZ - 1.001), i = X | 0, j = Z | 0, f = X - i, g = Z - j; return mix(mix(H[j * NX + i], H[j * NX + i + 1], f), mix(H[(j + 1) * NX + i], H[(j + 1) * NX + i + 1], f), g); };
  const helling = (x, z) => { const i = Math.round(klem(x - X0, 0, NX - 1)), j = Math.round(klem(z - Z0, 0, NZ - 1)); return nor[(j * NX + i) * 4 + 2] / 255; }, van = (x, z, c) => vak[(Math.round(klem(z - Z0, 0, NZ - 1)) * NX + Math.round(klem(x - X0, 0, NX - 1))) * 4 + c] / 255;
  return { H, nor, vak, op, helling, van };
}
export { klem, mix, glad, h2 };

/* percelen als beeld: R soort, G hoek, B afstand tot de rand (0..12 m), A nummer */
export function perceelkaart() { const P = new Uint8Array(NX * NZ * 4); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const q = perceel(i + X0, j + Z0); P.set([q.soort * 40, (q.hoek + 2) / 4 * 255, Math.min(255, q.rand / 12 * 255), q.k * 16], (j * NX + i) * 4); } return P; }
export async function pakUit(tekst) { const b = Uint8Array.from(atob(tekst), c => c.charCodeAt(0)), r = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), D = new Int16Array(r.buffer, 0, NX * NZ), H = new Float32Array(NX * NZ), vak = new Uint8Array(NX * NZ * 4), o = NX * NZ * 2; for (let j = 0; j < NZ; j++) for (let i = 0, v = 0; i < NX; i++) { v += D[j * NX + i]; H[j * NX + i] = v / 200; } for (let c = 0; c < 4; c++) for (let k = 0; k < NX * NZ; k++) vak[k * 4 + c] = r[o + c * NX * NZ + k]; return { H, vak }; }
