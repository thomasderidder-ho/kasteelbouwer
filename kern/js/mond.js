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
/* toestand nu, uit mondregels.js: dam 1 = dichtgegooid, mond = breedte van de doorbraak (m), wal = hoeveel er van de zandbank ligt (0 weggespoeld, 1 vol), kam = hoogte boven zee, dik = van zee tot kam, open = de lagune ligt open naar zee.
   Storm zet de zee hoger en slaat de wal open (breuk) */
const st_ = (v, s) => Math.round(v / s) * s;
export function mondStand(r, storm = 0, breuk = 0) { const dicht = r.dicht * (1 - breuk), wal = Math.max(0, r.wal - .22 * breuk); return { dam: st_(dicht, .05), mond: st_(Math.max(r.mond, 6 * breuk), .25), wal: st_(wal, .025), kam: st_(r.kam, .025), dik: st_(r.dik, .1), open: glad(.55, .25, wal), peil: Math.max(PEIL + r.lagune - .1 * breuk * r.dicht, PEIL + .62 * storm * storm * (3 - 2 * storm) + .04) }; }
/* de rivier voert zelf zand en grind aan: aan de monding ligt de waterlijn enkele meters verder in zee; hoe minder wal er ligt, hoe verder ze terugwijkt. De lijn zelf slingert */
const kust = (x, z, wal = 1, zd = 1) => { const q = strand(x, z), bij = glad(184, 197, q.A) * glad(226, 212, q.A); return { s: q.s + bij * (3.2 * mix(.55, 1, wal) + 2.6 * (ruis(q.A * .12 + zd * 7.3, 1.7) - .5) + .9 * (ruis(q.A * .37 + zd * 3.1, 8.2) - .5)), A: q.A }; };
/* hoogte in de monding; oud(x, z) = het land zoals het was */
const MIN = { dam: 0, mond: 5, wal: 1, kam: 1, dik: 7, zaad: 1, uit: 0 };
export function mondHoogte(x, z, oud, st) { const { dam, mond, wal, kam, dik, zaad, uit } = { ...MIN, ...st }, h0 = oud(x, z); if (x < VAKMOND.x0 || x > VAKMOND.x1 || z < VAKMOND.z0 || z > VAKMOND.z1) return h0; const { s, A } = kust(x, z, wal, zaad), a = (216 - A) * .56, zn = zaad * 5.7;   // a = meter langs de bank: 0 bij de doorbraak, 18 waar ze aan het strand vastzit
  /* de bank: steiler dan de rest van het strand, want bij een monding ligt grover zand; landinwaarts een zachte rug. Nergens even breed of even hoog: brede koppen, smalle halzen, en lage plekken waar bij ruw weer het water over spoelt */
  const breedte = .62 + .85 * ruis(a * .17 + zn, 3.3), hals = glad(.52, .74, ruis(a * .23 + zn + 31, 5.1)), bult = ruis(x * .19 + 4, z * .19) - .5, top = klem(dik * 1.15 * breedte * (1 - .28 * hals), 2.6, 9.4), hk = PEIL + kam * (.86 + .34 * (ruis(a * .13 + zn + 9, 7) - .3)) * (1 - .42 * hals) + .06, steil = klem(s / top);
  const v = s < 0 ? profiel(s) : s < top ? PEIL + (hk - PEIL) * (1 - (1 - steil) ** 1.6) * mix(1, steil, .3) : hk - (.05 + .035 * hals) * (s - top), w = glad(176, 188, A) * glad(232, 222, A) * glad(19, 13, s) * glad(-16, -8, s);
  let b = mix(h0, Math.max(h0, v + bult * .2 * glad(1, 5, s)), w);
  const q = langs(GEUL, x, z), g = GEUL[q.k], c = GEUL[q.k + 1], rechts = (c[0] - g[0]) * (z - g[1]) - (c[1] - g[1]) * (x - g[0]) > 0, [bodem, hb] = q.v, mk = glad(88, 92.5, x), ha = Math.min(mond, 5.2) / 2, ruw = (fbm(x * .23, z * .23, 2) - .5) * 1.5, half = mix(hb + ruw, ha + ruw * klem(ha * .3, .12, .5), mk * glad(108, 100, x)), u = q.d - half, rand = .56;
  const dal = glad(9, 3, u) * glad(63, 66, x) * glad(96, 90, x) * glad(4, 8, s); if (dal > 0) { b = mix(b, Math.max(b, .7 + .05 * Math.max(0, u)), dal); }   // de oude, te diepe geul wordt gedicht
  { const r = glad(64.5, 69, z + 3 * (ruis(x * .13, 4.4) - .5)) * glad(77, 72.5, z) * glad(66, 72, x) * glad(3, 7, s) * glad(1, 4, u); if (r > 0) b = mix(b, Math.max(b, 1.42 + .3 * (fbm(x * .2, z * .2 + 5, 2) - .5)), r); }   // achter het strand een lage oude duinrug: ook bij hoog water loopt de lagune niet het strand op
  /* grindbanken waar de rivier de lagune in komt: ze verliest daar haar kracht en laat het grofste vallen */
  const bank = .75 * glad(.5, .66, fbm(x * .16 + 9, z * .27 + 2, 2)) * glad(65, 68, x) * glad(82, 72, x + 9 * (fbm(x * .2, z * .34 + 6, 2) - .5));
  const bd = mix(bodem, Math.max(bodem, PEIL - .12 - .1 * ha), mk * glad(104, 98, x));   // een smalle geul is ook ondiep
  let h; if (u < 0) { const r = rechts ? glad(-Math.min(1.1, half * .8), 0, u) : glad(-half * .92, 0, u); h = mix(Math.min(bd + bank, b), Math.min(rand, b), r); } else { const slump = rechts ? .16 * (ruis(q.s * .8, u * 1.5) - .5) : 0, oever = rechts ? rand + u * mix(.75, 2.1, glad(.42, .56, ruis(q.s * .26, 9))) + slump * 1.5 : rand + .1 * u + .09 * Math.max(0, u - 1.6) ** 2; const k = rechts ? .07 : .16, t = klem(.5 + .5 * (b - oever) / k); h = mix(b, oever, t) - k * t * (1 - t); }
  /* hoog water: de rivier gaat niet meer door een geul maar neemt de bank zelf mee, te beginnen bij de doorbraak. Wat blijft liggen zijn een paar ondiepten en een afgekalfde stomp aan het strand */
  if (mond > 5.2) { const lang = mond - 3 + 3.2 * (ruis(s * .24 + zn, 2.4) - .5) + 1.4 * (ruis(x * .5, z * .5) - .5), weg = glad(lang + .7, lang - .7, a) * glad(-4.5, -2, a) * glad(-13, -7, s) * glad(17, 12, s); if (weg > 0) { const plaat = glad(.5, .72, fbm(x * .15 + zn, z * .2 + 3, 2)), diep = mix(-.58, -.2, glad(-7, 9, s)) + plaat * mix(.26, .47, glad(-9, -1, s)); h = mix(h, Math.min(h, diep), weg); } }
  /* het zand dat de rivier uitspoelt, blijft vlak voor de monding liggen: een ondiepe boog waar de golven al verder in zee op breken */
  const boog = (1 - wal) * glad(10, 3, Math.abs(Math.hypot(x - 90, z - 60) - 15.5) * 1.6 + 3 * (ruis(x * .2, z * .2) - .5)) * glad(-3, -6, s) * glad(-24, -15, s); if (boog > 0) h = Math.max(h, mix(h, -.42 + .22 * (ruis(x * .3, z * .3) - .5), boog));
  h = mix(h0, h, glad(63, 66.5, x) * glad(112, 104, x));
  /* dicht: de golven leggen de bank ook over de geul, een beetje lager dan ernaast */
  if (dam > 0) { const d = v - .14 + (fbm(x * .33 + 2, z * .33, 2) - .5) * .5 * glad(6, 9, s) - .2 * glad(3.6, 0, q.d), t = dam * glad(-6, -1, s) * glad(14, 9.5, s) * glad(176, 188, A) * glad(9, 4, u); if (d > h) h = mix(h, d, t); }
  return h + (ruis(x * 1.7, z * 1.7) - .5) * .035 * glad(0, .4, h); }
/* past het land aan; geeft de functie terug waarmee de monding later van vorm verandert */
export function pasMond(land, grof = false) { const H0 = land.H.slice(), oud = (x, z) => { const X = klem(x + HALF, 0, N - 1.001), Z = klem(z + HALF, 0, N - 1.001), i = X | 0, j = Z | 0, f = X - i, g = Z - j; return mix(mix(H0[j * N + i], H0[j * N + i + 1], f), mix(H0[(j + 1) * N + i], H0[(j + 1) * N + i + 1], f), g); }, V = VAKMOND, M = land.mond = { stand: { ...MIN, zaad: globalThis.__mondjaar ?? 1 }, op: (x, z) => mondHoogte(x, z, oud, M.stand) };
  const in_ = (x, z, m = 0) => x > V.x0 - m && x < V.x1 + m && z > V.z0 - m && z < V.z1 + m, f0 = land.fijn ?? land.op, n0 = land.nabij ?? (() => false); land.fijn = (x, z) => in_(x, z) ? M.op(x, z) : f0(x, z); land.nabij = (x, z, m) => n0(x, z, m) || (in_(x, z, m - 1) && mondWerk(x, z, m)) || (grof && x > -75 && (q => q.d < q.v[1] + 2.5 + m)(langs(RIVIER, x, z))); land.rivierfijn = grof;   // op de Mac is het net grof: langs de rivier wordt het verfijnd, zodat de oever klopt met het water
  M.zet = st => { Object.assign(M.stand, st); for (let z = V.z0; z <= V.z1; z++) for (let x = V.x0; x <= V.x1; x++) land.H[(z + HALF) * N + x + HALF] = M.op(x, z); for (let z = V.z0; z <= V.z1; z++) for (let x = V.x0; x <= V.x1; x++) { const k = (z + HALF) * N + x + HALF, nx = land.H[k - 1] - land.H[k + 1], nz = land.H[k - N] - land.H[k + N], l = Math.hypot(nx, 2, nz); land.nor[k * 4] = (nx / l * .5 + .5) * 255; land.nor[k * 4 + 1] = (nz / l * .5 + .5) * 255; land.nor[k * 4 + 2] = 2 / l * 255; } };
  M.zet({}); for (let z = V.z0; z <= V.z1; z++) for (let x = V.x0; x <= V.x1; x++) { const k = (z + HALF) * N + x + HALF, q = langs(GEUL, x, z), u = q.d - q.v[1], { s, A } = kust(x, z); if (u < 5 && x < 92) { land.vak[k * 4] = Math.max(land.vak[k * 4], 255 * glad(5, .5, u)); land.nor[k * 4 + 3] = Math.max(land.nor[k * 4 + 3], 225); } if (A > 182 && s > -4 && s < 13) { land.vak[k * 4] *= .3 + .7 * glad(1.5, -1, u) * glad(92, 86, x); } }
  return M; }
/* fijn net: wal, geul en oevers */
export const mondWerk = (x, z, m = 0) => { const q = langs(GEUL, x, z), { s, A } = kust(x, z); return q.d < q.v[1] + 4 + m || (A > 178 && A < 232 && s > -5 - m && s < 13 + m); };
/* hier groeit niets: water, natte rand en kaal zand van de wal */
export const mondKaal = (x, z, m = 0) => { if (x < 63 || x > 106 || z < 46 || z > 74) return false; const q = langs(GEUL, x, z), { s, A } = kust(x, z); return q.d < q.v[1] + .7 + m || (A > 183 && s < 12.5 + m && s > -20); };
