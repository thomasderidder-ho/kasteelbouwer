/* De riviermonding: waar de rivier de baai raakt. Zuivere data, zonder three.js, zodat looproutes en proefspelers er ook mee rekenen.
   Waarom ze er zo uitziet: de golven duwen zand en grind tot een wal evenwijdig met de waterlijn. De rivier is te klein om daar altijd dwars doorheen te breken. Ze buigt dus af,
   loopt achter de wal door en breekt uit waar de wal het zwakst is: tegen de rotsen aan het einde van het strand. Achter de wal staat het water bijna stil (een lagune).
   In de buitenbocht snijdt de stroom een steil kantje in de wal, in de binnenbocht blijft zand liggen. Bij veel water is de doorbraak breed, in de zomer gooien de golven ze dicht.
   Bekeken: foto's van de monding van de Regino (Lozari) en de Fango (Galéria), Corsica (Wikimedia Commons). Bronnen: doi 10.3390/jmse10121817 (La Franqui: wal 1 tot 1,5 m hoog,
   geul 0,6 tot 0,8 m diep, dicht van eind juli tot eind oktober) en doi 10.3390/w14162463 (Têt: wal 20 m breed en 1 tot 2 m hoog, breekt door bij hoog water na storm). */
import { langs, zacht, klem, mix, glad, fbm, ruis, h2, N, HALF, RIVIER } from './land.js';
import { strand, profiel, BAAI, PEIL } from './kust/baai.js';
/* x, z, bodem, halve breedte */
export const GEUL = zacht([[62.5, 59, .92, 3.4], [68, 61.6, .34, 4.4], [74, 63.6, -.12, 5.4], [80, 63, -.3, 5.5], [85.6, 59.6, -.3, 4.1], [90, 56, -.12, 2.7], [94.6, 54.2, .02, 2.1], [99.5, 54, -.18, 2.7], [105, 55.6, -.75, 4.6], [112, 58, -1.5, 7]], 5);
export const VAKMOND = { x0: 63, x1: 112, z0: 44, z1: 77 };
/* waar het zoete water staat en waar de rekenzee begint: naad dwars over de geul, en nooit voorbij de kam van de wal. Zelfde regel in GLSL (zoet.js) */
export const NAAD = { x: 87.2, z: 58.4, nx: .78, nz: -.62 };
/* toestand per seizoen, uit de afvoer van waterloop.js. dam: 1 = dichtgegooid; breed: 0 tot 1; peil: waterstand van de lagune; storm zet de zee hoger en slaat de dam open */
export function mondStand({ peil = 0, laag = 0 }, storm = 0, breuk = 0) { const dicht = glad(.45, .8, laag); return { dam: Math.round(dicht * (1 - breuk) * 20) / 20, breed: Math.round(glad(-.12, .2, peil) * 10) / 10 + (breuk > .5 ? .5 : 0), peil: Math.max(.56 + .55 * peil + .22 * Math.max(0, peil) - .24 * laag * laag - .1 * breuk * dicht, PEIL + .62 * storm * storm * (3 - 2 * storm) + .04) }; }
/* de rivier voert zelf zand en grind aan: aan de monding ligt de waterlijn enkele meters verder in zee */
const kust = (x, z) => { const q = strand(x, z); return { s: q.s + 3.2 * glad(184, 197, q.A) * glad(226, 212, q.A), A: q.A }; };
/* hoogte in de monding; oud(x, z) = het land zoals het was */
export function mondHoogte(x, z, oud, { dam = 0, breed = .5 } = {}) { const h0 = oud(x, z); if (x < VAKMOND.x0 || x > VAKMOND.x1 || z < VAKMOND.z0 || z > VAKMOND.z1) return h0; const { s, A } = kust(x, z);
  /* de wal: steiler dan de rest van het strand, want bij een monding ligt grover zand; kam op 1,1 tot 1,3 m; landinwaarts een zachte rug */
  const bult = ruis(x * .19 + 4, z * .19) - .5, top = 7.6 + 1.2 * (ruis(A * .11, 3) - .5), wal = s < 0 ? profiel(s) : s < top ? .12 + .1 * s + .0052 * s * s : .12 + .1 * top + .0052 * top * top - .045 * (s - top), w = glad(176, 188, A) * glad(232, 222, A) * glad(19, 13, s) * glad(-16, -8, s);
  let b = mix(h0, Math.max(h0, wal + bult * .16 * glad(1, 5, s)), w);
  const q = langs(GEUL, x, z), a = GEUL[q.k], c = GEUL[q.k + 1], rechts = (c[0] - a[0]) * (z - a[1]) - (c[1] - a[1]) * (x - a[0]) > 0, [bodem, hb] = q.v, mond = glad(88, 93, x), half = hb * (1 + mond * (breed - .45) * .75) + (fbm(x * .23, z * .23, 2) - .5) * 1.5 * (1 - .5 * mond), u = q.d - half, rand = .56;
  const dal = glad(9, 3, u) * glad(63, 66, x) * glad(96, 90, x) * glad(4, 8, s); if (dal > 0) { b = mix(b, Math.max(b, .7 + .05 * Math.max(0, u)), dal); }   // de oude, te diepe geul wordt gedicht
  /* grindbanken waar de rivier de lagune in komt: ze verliest daar haar kracht en laat het grofste vallen */
  const bank = .75 * glad(.5, .66, fbm(x * .16 + 9, z * .27 + 2, 2)) * glad(65, 68, x) * glad(82, 72, x + 9 * (fbm(x * .2, z * .34 + 6, 2) - .5));
  let h; if (u < 0) { const r = rechts ? glad(-1.1, 0, u) : glad(-half * .92, 0, u); h = mix(Math.min(bodem + bank, b), Math.min(rand, b), r); } else { const slump = rechts ? .16 * (ruis(q.s * .8, u * 1.5) - .5) : 0, oever = rechts ? rand + u * mix(.75, 2.1, glad(.42, .56, ruis(q.s * .26, 9))) + slump * 1.5 : rand + .1 * u + .09 * Math.max(0, u - 1.6) ** 2; const k = rechts ? .07 : .16, t = klem(.5 + .5 * (b - oever) / k); h = mix(b, oever, t) - k * t * (1 - t); }
  h = mix(h0, h, glad(63, 66.5, x) * glad(112, 104, x));
  /* dicht: de golven leggen de wal ook over de geul, een beetje lager dan ernaast */
  if (dam > 0) { const d = wal - .14 + (fbm(x * .33 + 2, z * .33, 2) - .5) * .5 * glad(6, 9, s) - .2 * glad(3.6, 0, q.d), v = dam * glad(-6, -1, s) * glad(14, 9.5, s) * glad(176, 188, A) * glad(9, 4, u); if (d > h) h = mix(h, d, v); }
  return h + (ruis(x * 1.7, z * 1.7) - .5) * .035 * glad(0, .4, h); }
/* past het land aan; geeft de functie terug waarmee de monding later van vorm verandert */
export function pasMond(land, grof = false) { const H0 = land.H.slice(), oud = (x, z) => { const X = klem(x + HALF, 0, N - 1.001), Z = klem(z + HALF, 0, N - 1.001), i = X | 0, j = Z | 0, f = X - i, g = Z - j; return mix(mix(H0[j * N + i], H0[j * N + i + 1], f), mix(H0[(j + 1) * N + i], H0[(j + 1) * N + i + 1], f), g); }, V = VAKMOND, M = land.mond = { stand: { dam: 0, breed: .5, peil: .6 }, op: (x, z) => mondHoogte(x, z, oud, M.stand) };
  const in_ = (x, z, m = 0) => x > V.x0 - m && x < V.x1 + m && z > V.z0 - m && z < V.z1 + m, f0 = land.fijn ?? land.op, n0 = land.nabij ?? (() => false); land.fijn = (x, z) => in_(x, z) ? M.op(x, z) : f0(x, z); land.nabij = (x, z, m) => n0(x, z, m) || (in_(x, z, m - 1) && mondWerk(x, z, m)) || (grof && x > -75 && (q => q.d < q.v[1] + 2.5 + m)(langs(RIVIER, x, z))); land.rivierfijn = grof;   // op de Mac is het net grof: langs de rivier wordt het verfijnd, zodat de oever klopt met het water
  M.zet = st => { Object.assign(M.stand, st); for (let z = V.z0; z <= V.z1; z++) for (let x = V.x0; x <= V.x1; x++) land.H[(z + HALF) * N + x + HALF] = M.op(x, z); for (let z = V.z0; z <= V.z1; z++) for (let x = V.x0; x <= V.x1; x++) { const k = (z + HALF) * N + x + HALF, nx = land.H[k - 1] - land.H[k + 1], nz = land.H[k - N] - land.H[k + N], l = Math.hypot(nx, 2, nz); land.nor[k * 4] = (nx / l * .5 + .5) * 255; land.nor[k * 4 + 1] = (nz / l * .5 + .5) * 255; land.nor[k * 4 + 2] = 2 / l * 255; } };
  M.zet({}); for (let z = V.z0; z <= V.z1; z++) for (let x = V.x0; x <= V.x1; x++) { const k = (z + HALF) * N + x + HALF, q = langs(GEUL, x, z), u = q.d - q.v[1], { s, A } = kust(x, z); if (u < 5 && x < 92) { land.vak[k * 4] = Math.max(land.vak[k * 4], 255 * glad(5, .5, u)); land.nor[k * 4 + 3] = Math.max(land.nor[k * 4 + 3], 225); } if (A > 182 && s > -4 && s < 13) { land.vak[k * 4] *= .3 + .7 * glad(1.5, -1, u) * glad(92, 86, x); } }
  return M; }
/* fijn net: wal, geul en oevers */
export const mondWerk = (x, z, m = 0) => { const q = langs(GEUL, x, z), { s, A } = kust(x, z); return q.d < q.v[1] + 4 + m || (A > 178 && A < 232 && s > -5 - m && s < 13 + m); };
/* hier groeit niets: water, natte rand en kaal zand van de wal */
export const mondKaal = (x, z, m = 0) => { if (x < 63 || x > 106 || z < 46 || z > 74) return false; const q = langs(GEUL, x, z), { s, A } = kust(x, z); return q.d < q.v[1] + .7 + m || (A > 183 && s < 12.5 + m && s > -20); };
