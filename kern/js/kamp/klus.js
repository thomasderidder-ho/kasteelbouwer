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
export function klusHanden(K, RU, bijDoel) { const w = K.w ?? 1; for (const [k, d] of K.doel || []) bijDoel(k, { ...d, m: d.m === 'r' ? RU.r : d.m === 'h' ? RU.h : d.m === 'b' ? RU.b : null, w: (d.w ?? 1) * w }); }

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
