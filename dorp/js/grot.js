/* Komt op de dorpspagina in de plaats van kern/js/jaar1/grot.js: zelfde grot, maar de plantenlijst krijgt er de bomen van het dorp bij. */
export * from '../../kern/js/jaar1/grot.js?oud';
import { ruim as oud } from '../../kern/js/jaar1/grot.js?oud';
import { STAAT, bebouwd } from './staat.js'; import { lot } from './meet.js';
/* soort, plaats, grootte als alles volgroeid is, jaar van planten */
export const BOMEN = [];
const NR = { olijf: 0, olijf2: 1, vijg: 2, amandel: 8, kastanje: 22, kastanje2: 23, varen: 41 };
import { ELDERS } from './elders.js';
export function ruim(P) { oud(P); if (ELDERS) for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.y = ELDERS.hoog(p.x, p.z) - .05; if (p.y < .5) P.splice(i, 1); } const D = STAAT.D, r = lot(12), van = {}; for (const p of P) van[p.s] ??= p; const zet = (soort, x, z, maat, jaar, tuin = null) => { const s = NR[soort], v = van[s] ?? P[0], p = { ...v, s, x, z, y: STAAT.T.op(x, z) - .05, d: r() * 6.28, sx: maat, sy: maat, g: 0 }; p.dorp = { maat, jaar, tuin }; P.push(p); BOMEN.push(p); };
  for (const t of D.gaard.bomen) zet(t.oud || t.id % 3 ? 'kastanje' : 'kastanje2', ...t.p, t.oud ? 1.2 + r() * .15 : .78 + r() * .34, t.jaar);
  for (const v of D.gaard.varens) zet('varen', ...v.p, .8 + r() * .7, v.jaar - 14);
  /* de boom op het plein heeft een eigen model, zie boom.js */
  for (const t of D.tuinen) { const f = (a, b) => [0, 1].map(i => (t.hoek[0][i] * (1 - a) + t.hoek[1][i] * a) * (1 - b) + (t.hoek[3][i] * (1 - a) + t.hoek[2][i] * a) * b); const k = r(), diep = t.d1 - t.d0, br = t.s1 - t.s0; if (diep < 2.4 || br < 2.6) continue; if (t.soort === 'erf' && k < .72) zet(k < .36 ? 'amandel' : 'olijf' /* geen vijg: zijn bladeren zijn in de kern veel te groot voor een klein erf */, ...f(.28 + r() * .1, .62), .62 + r() * .2, t.jaar + 1, t); if (t.soort === 'moes' && k < .55) zet(k < .25 ? 'olijf2' : 'amandel', ...f(.86, .75), .75 + r() * .2, t.jaar + 1, t); }
}
export function groeiBomen(jaar) { for (const p of BOMEN) { const q = jaar - p.dorp.jaar, af = STAAT.jaar < 1 || q < 0 || p.dorp.tuin?.weg <= jaar, g = af ? .001 : p.dorp.maat * Math.min(1, .3 + .7 * Math.pow(Math.min(1, q / 24), .7)); p.sx = p.sy = g; p.y = STAAT.T.op(p.x, p.z) - .05; p.dorp.af = af; } }
export const magWeg = p => !p.dorp && bebouwd(p.x, p.z, .6);
