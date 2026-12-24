/* Stenen oprapen, dragen en leggen, en met de hand aan de muur voelen. De handen gaan naar echte punten in de wereld, en de steen volgt de handen. */
import { rij, zacht } from '../../kern/js/kamp/klus.js';
/* de handen zitten onder de onderrand van de steen, op dit deel van zijn halve breedte */
export const ONDER = .5;
export const TIL = { pak: .8, op: 1.7, neer: .85, klaar: 1.6 };
const RAAP = rij([[0, { buig: .08, zak: .02, hoofdK: .3 }], [.7, { buig: .98, zak: .4, hoofdK: .1 }], [.95, { buig: .96, zak: .41, hoofdK: .1 }], [1.7, { buig: -.04, zak: .05, hoofdK: .25 }]]);
const LEG = rij([[0, { buig: -.04, zak: .05, hoofdK: .3 }], [.75, { buig: 1, zak: 1, hoofdK: .2 }], [1, { buig: 1, zak: 1, hoofdK: .2 }], [1.6, { buig: .08, zak: .02, hoofdK: .25 }]]);
const om = (p, a, r) => { const c = -Math.sin(a) * r * .9, s = Math.cos(a) * r * .9, y = p[1] - r * ONDER; return [[p[0] - c, y, p[2] - s], [p[0] + c, y, p[2] + s]]; };   // links en rechts van de steen
const buik = r => ({ l: [.32, -.03, -r * .8], r: [.32, -.03, r * .8] });
const handen = (wereld, r, w, greep) => { const b = buik(r); return [0, 1].flatMap(k => { const z = k ? 1 : -1, g = { fd: [.75, -.25, -z * .3], pd: [.05, .6, -z * .8], pool: [-.5, -.75, z * .3], g: greep }; return w >= .999 ? [[k, { m: 'w', c: wereld[k], ...g }]] : w <= .001 ? [[k, { m: 'r', c: k ? b.r : b.l, ...g }]] : [[k, { m: 'r', c: k ? b.r : b.l, ...g, w: 1 }], [k, { m: 'w', c: wereld[k], ...g, w }]]; }); };
/* t = seconden sinds het bukken begint; p = de steen (wereld), a = kijkrichting, r = halve breedte van de steen */
export const rapen = (t, p, a, r) => ({ h: RAAP(t), doel: handen(om(p, a, r), r, zacht(.15, .7, t) * (1 - zacht(.95, 1.5, t)), t > .65 ? .75 : .2) });
export const dragen = (t, r) => ({ h: { buig: -.13, zak: .08, hoofdK: .12, inspan: .5 }, doel: handen([], r, 0, .75) });
/* diep = hoe ver hij moet bukken, volgt uit de hoogte van de laag */
export const leggen = (t, p, a, r, diep) => { const h = LEG(t); h.buig = h.buig > 0 ? h.buig * (.35 + .6 * diep) : h.buig; h.zak = .05 + (h.zak - .05) * .4 * diep; return { h, doel: handen(om(p, a, r), r, zacht(.1, .75, t) * (1 - zacht(1, 1.5, t)), t < .95 ? .75 : .15) }; };
/* voelen: één hand op de muur, het hoofd erbij, daarna een tikje opzij kijken */
export const voelen = (t, p) => ({ h: { buig: .55, zak: .16, hoofdK: .12 + .06 * Math.sin(t * 1.3), hoofdD: .2 * Math.sin(t * .9), draai: -.12 }, doel: [[0, { m: 'w', c: [p[0], p[1] + .02 * Math.sin(t * 2.2), p[2]], fd: [.6, .75, 0], pd: [.95, .1, 0], pool: [-.2, -.8, -.5], g: .08 }], [1, { m: 'r', c: [.22, -.2, .2], fd: [.5, -.8, -.1], pd: [-.3, -.4, -.8], pool: [-.5, -.5, .6], g: .4 }]] });
