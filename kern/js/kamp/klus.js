/* Kamp: dagelijkse werkjes (vissen, plukken, water, hout, melken, koken). Hier staat enkel hoe het lijf beweegt; wie wat waar doet en welk gerei erbij hoort, staat in kern/js/jaar1/klussen.js.
   Een beweging is een rij sleutels [tijd, { kanaal: waarde }]; daartussen loopt elk kanaal vloeiend door. Alles volgt enkel uit de tijd, dus terugspoelen kan.
   Kanalen van het lijf heten zoals in figuur.js (buig, draai, bdraai, zij, zak, hoofdK, hoofdD ...); draai > 0 is naar links. l en r zijn de handen in de ruimte van de romp
   (oorsprong = heup, x vooruit, y omhoog, z naar rechts; borst .3, schouder .5), gl en gr hoe vast ze knijpen. Lengtes voor iemand van 1,70 m. */
const zacht = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export { zacht };
/* kubische kromme door de sleutels, zonder doorschieten (Fritsch en Carlson 1980): een hand die stilstaat, blijft ook echt staan */
function kromme(T, W, t) { const n = T.length; if (t <= T[0]) return W[0]; if (t >= T[n - 1]) return W[n - 1]; let i = 0; while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], d = k => (W[k + 1] - W[k]) / (T[k + 1] - T[k]), m = k => { if (k === 0 || k === n - 1) return 0; const a = d(k - 1), b = d(k); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, u = (t - T[i]) / h, a = m(i) * h, b = m(i + 1) * h, u2 = u * u, u3 = u2 * u; return W[i] * (2 * u3 - 3 * u2 + 1) + a * (u3 - 2 * u2 + u) + W[i + 1] * (3 * u2 - 2 * u3) + b * (u3 - u2); }
export function rij(sleutels) {
  const K = {}; for (const [t, w] of sleutels) for (const k in w) { const v = w[k]; if (Array.isArray(v)) v.forEach((q, i) => (K[k + i] ??= [[], []], K[k + i][0].push(t), K[k + i][1].push(q))); else { K[k] ??= [[], []]; K[k][0].push(t); K[k][1].push(v); } }
  return t => { const o = {}; for (const k in K) o[k] = kromme(K[k][0], K[k][1], t); return o; };
}
const LIJF = ['buig', 'draai', 'bdraai', 'zij', 'zak', 'hoofdK', 'hoofdD', 'inspan', 'zijd'];
/* van kanalen naar wat figuur.js vraagt: h = het lijf, doel = de handen */
export function stand(o, { m = 'r', pool, fd, pd } = {}) {
  const h = {}, doel = []; for (const k of LIJF) if (o[k] !== undefined) h[k] = o[k];
  for (const [k, n, z] of [[0, 'l', -1], [1, 'r', 1]]) if (o[n + '0'] !== undefined) doel.push([k, { m, w: o['w' + n] ?? 1, c: [o[n + '0'], o[n + '1'], o[n + '2']], fd: fd?.[k] ?? [.85, .12, -z * .35], pd: pd?.[k] ?? [.1, -.75, -z * .6], pool: pool?.[k] ?? [-.3, -.85, z * .55], g: o['g' + n] ?? .9 }]);
  return { h, doel };
}
/* in teken() van figuur.js */
export function klusRomp(h, K) { const w = K.w ?? 1; for (const k in K.h) h[k] = mix(h[k] ?? 0, K.h[k], w); }
export function klusHanden(K, RU, bijDoel) { const w = K.w ?? 1; for (const [k, d] of K.doel || []) { let c = d.c; if (d.m === 'w') { const e = RU.i.elements, [x, y, z] = c; c = [0, 1, 2].map(q => e[q] * x + e[4 + q] * y + e[8 + q] * z + e[12 + q]); } bijDoel(k, { ...d, c, m: d.m === 'r' ? RU.r : d.m === 'h' ? RU.h : d.m === 'b' ? RU.b : null, w: (d.w ?? 1) * w }); } }   // 'w' = een punt in de wereld

/* ---- werpnet: klaarleggen, uithalen, werpen met een draai uit de heup, laten zinken, hand over hand binnenhalen, uitschudden ----
   Tijden in seconden vanaf het ogenblik dat hij stilstaat in het water. Volgorde afgekeken van een reeks van elf foto's van één worp (Wikimedia, Sarasota 2017). */
export const WERP = { los: 3.62, vlucht: .85, zonk: 5.6, haal: 5.7, halen: 3.3, op: 9.0, klaar: 10.2 };
const WERPEN = rij([
  [0, { buig: .12, draai: 0, bdraai: 0, zak: .03, hoofdK: .3, hoofdD: .1, l: [.3, .33, -.1], r: [.28, .3, .1], gl: 1, gr: .9 }],
  [.7, { buig: .4, r: [.36, -.12, .16], l: [.3, .34, -.12], gr: .5, hoofdK: .4 }],                 // de rand grijpen
  [1.35, { buig: .1, r: [.26, .42, .2], gr: 1 }], [1.95, { buig: .34, r: [.36, -.06, .24], gr: .5 }], // en nog een plooi
  [2.55, { buig: .06, draai: 0, bdraai: 0, r: [.24, .34, .32], l: [.32, .34, -.06], gr: 1, hoofdK: .1, hoofdD: 0, zak: .03 }],
  [3.2, { buig: .16, draai: -.95, bdraai: -.42, zak: .13, r: [.1, .12, .46], l: [.28, .16, .1], hoofdD: .75, hoofdK: 0, zij: .05 }], // uithalen naar rechts achter
  [3.62, { buig: .2, draai: .15, bdraai: .1, zak: .07, r: [.52, .56, .2], l: [.5, .5, -.08], gr: .6, hoofdD: -.05, zij: 0 }],     // los
  [3.95, { buig: .26, draai: .55, bdraai: .28, zak: .08, r: [.52, .6, -.02], gr: .05, l: [.54, .46, -.12], gl: 1, hoofdD: -.45 }],
  [4.7, { buig: .16, draai: .05, bdraai: .02, zak: .04, r: [.36, .12, .12], l: [.42, .16, -.08], gr: .5, hoofdD: 0, hoofdK: .1 }],
  [5.7, { buig: .2, draai: 0, bdraai: 0, zak: .06, r: [.44, .1, .08], l: [.44, .12, -.07], gr: .9, hoofdK: .14 }],
  [9.0, { buig: .3, draai: 0, bdraai: 0, zak: .1, hoofdK: .3, r: [.42, .02, .1], l: [.4, .06, -.09], gr: 1 }],
  [9.35, { buig: .52, zak: .12, r: [.42, -.12, .11], l: [.42, -.06, -.1], hoofdK: .35 }],
  [10.2, { buig: .02, zak: .02, r: [.32, .34, .1], l: [.31, .38, -.09], hoofdK: .34, hoofdD: .1 }],
]);
export function werpnet(t) { const o = WERPEN(t); /* hand over hand: de ene reikt, de andere trekt */
  const w = zacht(5.7, 6.0, t) * (1 - zacht(8.7, 9.0, t)); if (w) { const f = (t - WERP.haal) / 1.1; for (const [n, z, p] of [['l', -1, 0], ['r', 1, .5]]) { const u = f + p - Math.floor(f + p), trek = u < .62 ? zacht(0, .62, u) : 1 - zacht(.62, 1, u), hf = u > .62 ? Math.sin((u - .62) / .38 * Math.PI) * .1 : 0; o[n + '0'] = mix(o[n + '0'], mix(.58, .2, trek), w); o[n + '1'] = mix(o[n + '1'], mix(.16, .06, trek) + hf, w); o[n + '2'] = mix(o[n + '2'], z * mix(.05, .17, trek), w); o['g' + n] = mix(o['g' + n], u < .62 ? 1 : .35, w); } const d = Math.cos(f * 6.283); o.draai += -.16 * d * w; o.bdraai += -.06 * d * w; o.buig += .05 * Math.cos(f * 12.57) * w; }
  return stand(o); }
/* met het natte net over de arm naar de kant, dan boven de korf uitschudden (t = seconden bij de korf) */
export const netDragen = t => stand({ buig: .05, l0: .31, l1: .36, l2: -.1, r0: .3, r1: .33 + .01 * Math.sin(t * 5), r2: .1, gl: 1, gr: .95, hoofdK: .12 });
const SCHUD = rij([[0, { buig: .06, zak: 0, hoofdK: .2, l: [.31, .36, -.1], r: [.3, .33, .1] }], [.7, { buig: .42, zak: .1, hoofdK: .35, l: [.44, .3, -.13], r: [.44, .28, .14] }], [2.2, { buig: .42, zak: .1, hoofdK: .35, l: [.42, .32, -.13], r: [.42, .3, .14] }], [3, { buig: .06, zak: 0, hoofdK: .1, l: [.3, .34, -.1], r: [.28, .3, .1] }]]);
export const netSchudden = t => { const o = SCHUD(t), w = zacht(.6, .8, t) * (1 - zacht(1.9, 2.2, t)), s = Math.sin(t * 15) * .05 * w; o.l1 += s; o.r1 += s * .9; o.gl = o.gr = 1; return stand(o); };

/* ---- drietand: stil staan, de tanden net boven het water, traag volgen, dan toesteken ---- */
export const STEEK = [3.6, 8.1], SPEERDUUR = 10.2;
const SPEREN = rij([
  [0, { buig: .14, draai: -.25, bdraai: -.12, zak: .06, hoofdK: .2, hoofdD: .2, r: [-.12, .56, .3], l: [.38, .34, .02], gl: .8, gr: 1 }],
  [2.6, { buig: .22, draai: -.3, zak: .1, hoofdK: .26, r: [-.14, .62, .3], l: [.4, .3, .04] }], [3.42, { buig: .2, draai: -.42, bdraai: -.2, zak: .1, r: [-.24, .68, .32], l: [.36, .34, .05] }],
  [3.6, { buig: .5, draai: .22, bdraai: .1, zak: .16, r: [.12, .42, .2], l: [.54, .33, .02], hoofdK: .2, hoofdD: -.1 }], [4.3, { buig: .48, draai: .2, zak: .16, r: [.13, .4, .2], l: [.54, .31, .02] }],
  [5.3, { buig: .16, draai: -.22, bdraai: -.1, zak: .06, hoofdK: .22, hoofdD: .2, r: [-.1, .56, .3], l: [.4, .34, .02] }], [7.1, { buig: .24, draai: -.32, zak: .12, r: [-.14, .62, .3], l: [.4, .3, .04], hoofdK: .28 }], [7.92, { buig: .22, draai: -.44, bdraai: -.2, r: [-.25, .69, .32], l: [.36, .34, .05] }],
  [8.1, { buig: .56, draai: .24, bdraai: .1, zak: .19, r: [.14, .4, .2], l: [.55, .3, .02], hoofdK: .2, hoofdD: -.1 }], [8.9, { buig: .54, draai: .22, zak: .19, r: [.15, .38, .2], l: [.55, .28, .02] }],
  [10.2, { buig: .03, draai: 0, bdraai: 0, zak: .02, hoofdK: -.05, hoofdD: 0, r: [.18, .22, .24], l: [.36, .42, -.1] }],
]);
export const speer = t => { const o = SPEREN(t), w = zacht(.3, 1, t) * (1 - zacht(3, 3.3, t)) + zacht(5.4, 6, t) * (1 - zacht(7.5, 7.8, t)); o.r1 += .02 * Math.sin(t * 1.3) * w; o.l1 += .015 * Math.sin(t * 1.3 + .4) * w; o.hoofdD += .25 * Math.sin(t * .9) * w; return stand(o, { fd: [[.7, .2, .5], [.6, .35, -.6]], pd: [[.1, -.8, .5], [.2, -.7, -.6]] }); };
/* de speer schuin voor het lijf dragen; de vis aan de tanden boven de korf afnemen */
export const speerDragen = t => stand({ buig: .05, l0: .33, l1: .36, l2: -.12, r0: .2, r1: .12, r2: .24, gl: 1, gr: 1, hoofdK: .1 + .02 * Math.sin(t) });
const AFNEMEN = rij([[0, { buig: .06, zak: 0, hoofdK: .15, r: [.2, .12, .24], l: [.33, .36, -.12] }], [.7, { buig: .3, zak: .06, hoofdK: .4, r: [.1, .16, .27], l: [.44, .16, -.04] }], [1.3, { buig: .36, zak: .08, l: [.52, .0, -.02] }], [1.7, { buig: .5, zak: .12, l: [.4, -.16, -.2] }], [2.3, { buig: .1, zak: .02, hoofdK: .1, r: [.18, .14, .24], l: [.33, .34, -.12] }]]);
export const speerAf = t => { const o = AFNEMEN(t); o.gl = .9; o.gr = 1; return stand(o); };

/* ---- handlijn vanaf de rots: het lood rondzwaaien, wegwerpen, met de vinger aan de lijn wachten, aanslaan, hand over hand binnenhalen ---- */
export const LIJN = { zwaai: .9, los: 2.75, plons: 3.6, beet: 9.2, binnen: 12.4, af: 14.2, klaar: 16.2 };
const LIJNEN = rij([
  [0, { buig: .1, zak: .02, hoofdK: .3, draai: 0, bdraai: 0, r: [.32, .2, .1], l: [.32, .24, -.1], gl: .9, gr: .9 }], [.7, { buig: .04, r: [.2, .3, .36], hoofdK: .05 }],
  [2.4, { buig: .06, draai: -.4, bdraai: -.15, zak: .05, r: [.02, .52, .42], l: [.36, .28, -.12] }], [2.75, { buig: .2, draai: .3, bdraai: .12, zak: .03, r: [.5, .62, .16], gr: .15 }], [3.3, { buig: .16, draai: .35, r: [.52, .3, .0], gr: .1 }],
  [4.2, { buig: .1, draai: .05, bdraai: 0, zak: .06, r: [.44, .24, .06], l: [.3, .1, -.14], gr: .7, hoofdK: .12 }], [9.1, { buig: .12, zak: .08, r: [.46, .2, .06], hoofdK: .14 }], [9.32, { buig: -.06, zak: .04, r: [.24, .56, .2], gr: 1, hoofdK: .02 }], [9.8, { buig: .12, zak: .09, r: [.42, .24, .08], l: [.42, .2, -.08] }],
  [12.2, { buig: .2, zak: .1, r: [.4, .2, .1], l: [.4, .2, -.1], hoofdK: .3 }], [12.9, { buig: .02, zak: .02, r: [.36, .66, .08], l: [.34, .3, -.12], hoofdK: 0 }], [13.5, { buig: .08, r: [.3, .56, .06], l: [.32, .26, -.02], hoofdK: .22 }],
  [14.2, { buig: .3, zak: .08, r: [.3, .3, .12], l: [.34, .22, .0], hoofdK: .34 }], [14.9, { buig: .85, zak: .2, r: [.34, -.05, .2], l: [.34, .06, -.06], hoofdK: .3 }], [15.3, { buig: .85, zak: .2, r: [.36, -.1, .22], gr: .4 }], [16.2, { buig: .12, zak: .03, r: [.32, .2, .1], l: [.32, .24, -.1], hoofdK: .3, gr: .9 }],
]);
export function handlijn(t) { const o = LIJNEN(t), z = zacht(.7, 1.1, t) * (1 - zacht(2.3, 2.5, t)); { const a = (t - LIJN.zwaai) * 7.6; o.r0 += .05 * Math.cos(a) * z; o.r1 += .05 * Math.sin(a) * z; }
  { const w = zacht(4.4, 5, t) * (1 - zacht(8.8, 9.1, t)), tik = Math.max(0, Math.sin(t * 1.9)) ** 8; o.r1 += .05 * tik * w; o.hoofdD = Math.sin(t * .6) * .35 * w; }
  const w = zacht(9.7, 10, t) * (1 - zacht(12.1, 12.4, t)); if (w) { const f = (t - 9.7) / .85; for (const [n, zz, p] of [['l', -1, 0], ['r', 1, .5]]) { const u = f + p - Math.floor(f + p), trek = u < .62 ? zacht(0, .62, u) : 1 - zacht(.62, 1, u); o[n + '0'] = mix(o[n + '0'], mix(.54, .22, trek), w); o[n + '1'] = mix(o[n + '1'], mix(.2, .12, trek) + (u > .62 ? Math.sin((u - .62) / .38 * 3.1416) * .09 : 0), w); o[n + '2'] = mix(o[n + '2'], zz * mix(.04, .16, trek), w); o['g' + n] = u < .62 ? 1 : .4; } }
  return stand(o); }

/* ---- fuik: optillen, laten uitlekken, dragen, boven de korf leegschudden, terugleggen ---- */
const TIL = rij([[0, { buig: .1, zak: .02, hoofdK: .3, r: [.3, .05, .2], l: [.3, .05, -.2], g: 1 }], [.7, { buig: .95, zak: .26, r: [.4, -.16, .24], l: [.4, -.16, -.24], hoofdK: .1 }], [1.0, { buig: .95, zak: .26, r: [.4, -.18, .24], l: [.4, -.18, -.24] }], [1.35, { buig: .62, zak: .24, r: [.4, -.1, .24], l: [.4, -.07, -.24] }], [1.8, { buig: -.08, zak: .07, r: [.4, .06, .25], l: [.4, .1, -.25], hoofdK: .3 }]]);
export const fuikTil = t => { const o = TIL(t); o.gl = o.gr = .95; o.inspan = zacht(.9, 1.2, t) * (1 - zacht(1.7, 2, t)); return stand(o, { fd: [[.85, -.35, .12], [.85, -.35, -.12]], pd: [[-.35, -.9, .1], [-.35, -.9, -.1]] }); };
export const fuikDragen = t => { const o = { buig: -.11, zak: .05, hoofdK: .22, r0: .4, r1: .06 + .012 * Math.sin(t * 5), r2: .25, l0: .4, l1: .1 + .012 * Math.sin(t * 5 + 1.2), l2: -.25, gl: .95, gr: .95 }; return stand(o, { fd: [[.85, -.35, .12], [.85, -.35, -.12]], pd: [[-.35, -.9, .1], [-.35, -.9, -.1]] }); };
const LEEG = rij([[0, { buig: 0, zak: .03, hoofdK: .15, r: [.44, .12, .25], l: [.44, .16, -.25] }], [.6, { buig: .12, zak: .06, hoofdK: .35, r: [.46, .04, .2], l: [.46, .44, -.2] }], [1.8, { buig: .14, zak: .06, r: [.46, .06, .2], l: [.46, .46, -.2] }], [2.4, { buig: 0, zak: .03, hoofdK: .15, r: [.44, .12, .25], l: [.44, .16, -.25] }]]);
export const fuikLeeg = t => { const o = LEEG(t), s = zacht(.6, .7, t) * (1 - zacht(1.6, 1.8, t)) * Math.sin(t * 17) * .045; o.r1 += s; o.l1 += s; o.gl = o.gr = .95; return stand(o, { fd: [[.85, -.35, .12], [.85, -.35, -.12]], pd: [[-.35, -.9, .1], [-.35, -.9, -.1]] }); };

/* ---- laag werk: geknield of gehurkt snijden en rapen. Links houdt vast, rechts snijdt; links brengt het naar de mand. plant en mand zijn punten in de wereld; u = hoever de greep is (0-1) ---- */
export function snijden(t, u, plant, mand, { kant = 0, mes = true } = {}) { const weg = zacht(.5, .72, u) * (1 - zacht(.84, 1, u)), zaag = Math.sin(t * 14) * .022 * zacht(.2, .27, u) * (1 - zacht(.44, .5, u)) * mes, los = zacht(.7, .76, u) * (1 - zacht(.9, 1, u)), l = plant.map((v, i) => mix(v + (i === 1 ? .07 : 0), mand[i] + (i === 1 ? .24 : 0), weg)), r = [plant[0], plant[1] + mix(.045, .2, weg), plant[2]]; l[1] += Math.sin(Math.PI * weg) * .1 * (u < .8 ? 1 : .6);
  return { h: { hoofdK: .34 - .12 * weg, hoofdD: .55 * weg - kant * .5 * (1 - weg), buig: .62 - .16 * weg, draai: .25 * weg - kant * .2 * (1 - weg), bdraai: .08 * weg }, doel: [[0, { m: 'w', c: l, fd: [.72, -.62, .1], pd: [-.45, -.75, .45], pool: [-.2, -.4, -.9], g: u > .12 && los < .5 ? .9 : .25 }], [1, { m: 'w', c: r, schuif: zaag, fd: [.75, -.45, -.4], pd: [-.1, -.75, -.6], pool: [-.2, -.4, .9], g: mes ? 1 : .3 }]], zaag }; }
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/* staand plukken: rechts plukt, links houdt de mand of buigt een tak omlaag. hoog = hoogte boven de heup */
export function plukken(t, { hoog = .4, id = 0, D = 1.9 } = {}) { const k = Math.floor(t / D), u = t / D - k, h = q => { const s = Math.sin(q * 91.3 + id * 17.3) * 43758.5; return s - Math.floor(s); }, a = q => [.5 + .06 * h(q), hoog + (h(q + 3) - .5) * .34, (h(q + 9) - .35) * .42], A = a(k), B = a(k + 1), uitR = zacht(0, .3, u) * (1 - zacht(.5, .78, u)), M = [.28, .04, -.08], trek = zacht(.36, .46, u) * (1 - zacht(.46, .56, u)) * .05, r = A.map((v, i) => mix(M[i] + (i === 1 ? .08 : 0), v, uitR)); r[1] += Math.sin(Math.PI * uitR) * .04 - trek; r[0] -= trek; void B;
  const o = { buig: .06 + Math.max(0, .3 - hoog) * .7 * (.4 + .6 * uitR), zak: Math.max(0, .25 - hoog) * .2, draai: A[2] * -.5 * uitR, hoofdK: mix(.3, .12 - hoog * .5, uitR), hoofdD: -A[2] * uitR, r0: r[0], r1: r[1], r2: r[2], l0: .27, l1: -.02, l2: -.17, gl: .9, gr: u > .33 && u < .72 ? .85 : .25 }; const uit = stand(o, { fd: [[.6, .1, .8], [.8, .35, -.25]], pd: [[0, 1, .1], [.15, -.4, -.85]] }); uit.u = u; uit.greep = k; uit.uit = uitR; uit.trek = trek; return uit; }

/* ---- water scheppen: diep buigen, de kruik schuin onder water, vol weer omhoog (2,5 s) ---- */
const SCHEP = rij([[0, { buig: .1, zak: .02, hoofdK: .25, r: [.3, .06, .13], l: [.3, .1, -.13], kant: 0 }], [.75, { buig: 1.08, zak: .42, r: [.52, .16, .12], l: [.51, .22, -.12], kant: 1.25, hoofdK: 0 }], [1.55, { buig: 1.12, zak: .45, r: [.54, .13, .12], l: [.53, .19, -.12], kant: .9 }], [2.35, { buig: .12, zak: .04, r: [.29, .12, .13], l: [.29, .16, -.13], kant: 0, hoofdK: .2 }]]);
export const scheppen = t => { const o = SCHEP(t); o.gl = o.gr = .4; o.inspan = zacht(1.5, 1.8, t) * (1 - zacht(2.2, 2.4, t)) * .6; const uit = stand(o, { fd: [[.8, -.1, .6], [.8, -.1, -.6]], pd: [[.1, .1, 1], [.1, .1, -1]] }); uit.kant = o.kant; return uit; };
/* ---- brandhout: twee keer bukken, de tak op de linkerarm leggen (4 s) ---- */
const RAAP = rij([[0, { buig: .1, zak: .02, r: [.25, .05, .22], w: 0, hoofdK: .2 }], [.65, { buig: 1.02, zak: .36, r: [.46, -.2, .16], hoofdK: .12 }], [.85, { buig: 1.02, zak: .37, r: [.46, -.24, .16] }], [1.55, { buig: .08, zak: .02, r: [.32, .26, .0], hoofdK: .3 }], [1.85, { r: [.3, .2, .05], buig: .06 }], [2.5, { buig: 1.04, zak: .37, r: [.47, -.2, .08], hoofdK: .12 }], [2.7, { buig: 1.04, zak: .38, r: [.47, -.24, .08] }], [3.4, { buig: .06, zak: .02, r: [.32, .28, .0], hoofdK: .3 }], [4, { buig: .05, zak: .02, r: [.3, .22, .06], hoofdK: .15 }]]);
export const sprokkelen = t => { const o = RAAP(t); const bk = zacht(.3, .9, o.buig); Object.assign(o, { l0: .36 + .1 * bk, l1: .1 + .2 * bk, l2: -.13, gl: .8, gr: t > .75 && t < 1.7 || t > 2.6 && t < 3.6 ? 1 : .3 }); return stand(o, { fd: [[.72, .55, .4], [.8, -.3, -.4]], pd: [[-.55, .75, .1], [0, -.8, -.5]], pool: [[-.5, -.8, -.35], [-.3, -.6, .7]] }); };
/* ---- melken: gehurkt tegen de flank, links en rechts om de beurt van boven naar onder knijpen. uier = punt in de wereld, dwars = richting van de linker- naar de rechterhand ---- */
export function melken(t, uier, dwars) { const f = t * 1.55, doel = []; let straal = null; for (const [k, z] of [[0, -1], [1, 1]]) { const u = f + k * .5 - Math.floor(f + k * .5), kn = zacht(0, .22, u) * (1 - zacht(.45, .7, u)); doel.push([k, { m: 'w', c: [uier[0] + dwars[0] * z * .035, uier[1] - .05 - .03 * kn, uier[2] + dwars[1] * z * .035], fd: [.75, .15, -z * .55], pd: [.15, -.1, -z], pool: [-.1, -.5, z], g: .35 + .6 * kn }]); if (kn > .5) straal = k; } return { h: { hoofdK: .42, hoofdD: .06 * Math.sin(t * .4), buig: .5, zij: .02 * Math.sin(f * 6.28) }, doel, straal }; }
/* roeren boven een hangende pot: de lepel maakt trage kringen, af en toe kloppen of proeven. mond = punt in de wereld boven de pot, c en n = kijkrichting */
export function roeren(t, mond, c, n) { const a = t * 2.1, proef = zacht(.8, .86, t / 13 % 1) * (1 - zacht(.93, .98, t / 13 % 1)), x = .07 * Math.cos(a), z = .07 * Math.sin(a), hand = [mond[0] - c * (.5 - x) - n * (.06 + z), mond[1] + .3, mond[2] - n * (.5 - x) + c * (.06 + z)];
  return { h: { buig: .2 - .1 * proef, hoofdK: .3 - .2 * proef, hoofdD: 0, draai: .04 * Math.sin(a), zak: 0 }, proef, doel: [[1, { m: 'w', c: hand, w: 1 - proef, fd: [.8, -.45, -.3], pd: [-.1, -.8, -.6], pool: [-.2, -.6, .8], g: 1 }], [1, { m: 'h', c: [.26, .05, .1], w: proef, fd: [.1, .4, -.9], pd: [-.9, 0, 0], pool: [-.1, -.8, .6], g: 1 }], [0, { m: 'r', c: [.2, .02, -.24], fd: [.7, -.5, .4], pd: [-.6, -.6, .4], pool: [-.4, -.5, -.8], g: .4 }]] }; }
/* links en rechts verwisselen */
export const spiegel = k => ({ ...k, h: { ...k.h, draai: -(k.h.draai || 0), bdraai: -(k.h.bdraai || 0), zij: -(k.h.zij || 0), hoofdD: -(k.h.hoofdD || 0) }, doel: k.doel.map(([n, d]) => [1 - n, { ...d, c: [d.c[0], d.c[1], -d.c[2]], fd: [d.fd[0], d.fd[1], -d.fd[2]], pd: [d.pd[0], d.pd[1], -d.pd[2]], pool: [d.pool[0], d.pool[1], -d.pool[2]] }]) });
