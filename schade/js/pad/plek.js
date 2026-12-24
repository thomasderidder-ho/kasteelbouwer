/* Proef pad: een uitgelopen pad kruist een laagte waar bij zware regen water door loopt. Zuivere data en rekenwerk.
   Eigen assen: x langs het pad, z naar beneden met het water mee, y omhoog, met de nul op de grond in het midden van de laagte. */
import { ruis3, meng, zacht, klem } from '../../../kern/js/jaar1/model/bouw.js';
import { hoogte } from '../../../ronde/js/land.js';
export { meng, zacht, klem, ruis3 };
export const PLEK = { x: -20, z: -49, hoek: .51 }, VAK = { x: 7.2, z0: -7.2, z1: 7.2, stap: .12 }, GAT = { x: 0, z: 0, r: 6 };
const c = Math.cos(PLEK.hoek), s = Math.sin(PLEK.hoek), H0 = hoogte(PLEK.x, PLEK.z);
export const wereld = (x, z) => [PLEK.x + x * c + z * s, PLEK.z - x * s + z * c], lokaal = (X, Z) => [(X - PLEK.x) * c - (Z - PLEK.z) * s, (X - PLEK.x) * s + (Z - PLEK.z) * c];
/* het land zoals het was, één keer opgemeten */
const RA = -11, RS = .25, RN = 89, OUD = Float32Array.from({ length: RN * RN }, (_, k) => hoogte(...wereld(RA + (k % RN) * RS, RA + ((k / RN) | 0) * RS)) - H0);
export const Y0 = H0, land = (x, z) => { const a = klem((x - RA) / RS, 0, RN - 1.001), b = klem((z - RA) / RS, 0, RN - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * RN + i; return (OUD[k] * (1 - u) + OUD[k + 1] * u) * (1 - v) + (OUD[k + RN] * (1 - u) + OUD[k + RN + 1] * u) * v; };
/* het pad volgt ongeveer de hoogtelijn en slingert licht; het midden van het water ook */
export const padZ = x => .3 * Math.sin(x * .42 + .3) - .009 * x * x, geulX = z => .2 * Math.sin(z * .62 + .4) + .1 * Math.sin(z * 1.9);
const breed = x => .5 + .16 * ruis3(x * .7, 3, 41);
/* het land met het pad erin: een smalle bank, uitgelopen in het midden */
export function basis(x, z) { const d = Math.abs(z - padZ(x)), h = land(x, z), b = breed(x), m = 1 - zacht(b, b + .75, d); return meng(h, land(x, padZ(x)) + .1 * (h - land(x, padZ(x))), m) - .05 * (1 - zacht(b - .25, b + .05, d)); }

/* De geul. Water dat over een pad stroomt, vreet eerst aan de lage kant een trede uit; die trede kruipt stroomop door het pad heen. Daarna kalven de oevers af, in blokken.
   Elk blok: kant (-1 links, 1 rechts), z, halve lengte, dikte, tijd in seconden na het begin */
export const DUUR = 11, BLOK = [[1, 1.5, .62, .3, 2.7], [-1, 1.0, .7, .34, 3.9], [1, .3, .66, .36, 5], [-1, -.3, .6, .32, 5.9], [1, -.85, .62, .3, 6.9], [-1, 2.1, .7, .3, 7.5], [1, 1.1, .55, .24, 8.5], [-1, .45, .62, .26, 9.7]].map(([kant, z, l, w, t]) => ({ kant, z, l, w, t }));
const vorm = (b, z) => 1 - zacht(b.l * .55, b.l * 1.15, Math.abs(z - b.z));
/* halve breedte aan één kant, op tijd t */
export function half(kant, z, t) { let w = .27 + .05 * ruis3(z * 1.7, kant * 5, 33); for (const b of BLOK) if (b.kant === kant && t > b.t) w += b.w * vorm(b, z) * zacht(b.t, b.t + .22, t); return Math.min(w, .98 + .1 * ruis3(z * 1.3, kant, 8)); }
export function diep(z, t) { if (t <= 0) return 0; const front = meng(2.7, -2.5, zacht(0, 6.4, t)) , top = .92 * (1 - .5 * zacht(1.7, 3.8, z)) * (1 - .92 * zacht(3.6, 5.3, z)) * (1 - .25 * zacht(-1, -2.4, z)); return top * zacht(front - .22, front + .3, z) * meng(.55, 1, zacht(1.5, 9.5, t)) + .13 * zacht(1, 6, t) * zacht(-5.6, -4.2, z) * (1 - zacht(front - .3, front + .2, z)); }
export function grond(x, z, { nat = 0, uit = 0, plank = 0, oud = 0 } = {}) {
  const t = uit * DUUR, h = land(x, z); let y = basis(x, z), d = Math.abs(z - padZ(x)), b = breed(x), n = ruis3(x * 2.4, z * 2.4, 19), kaal = .92 * (1 - .75 * zacht(4.2, 5.7, Math.abs(x) + .5 * ruis3(z * 2, x, 12))) * (1 - zacht(b - .28, b + .34, d + .3 * n + .14 * ruis3(x * 6.1, z * 6.1, 27))), vocht = .35 * kaal, plas = 0, diepte = 0; const X = x - geulX(z), kant = X < 0 ? -1 : 1, a = Math.abs(X);
  /* waar het water loopt, is de grond nat en het gras plat */
  const spoor = nat * (1 - zacht(.35, 1.15, a + .55 * n)) * zacht(-6.4, -4.4, z); vocht = Math.max(vocht, spoor); kaal = Math.max(kaal, spoor * .34 * (1 - oud));
  const D = diep(z, t); if (D > .004) { const w = half(kant, z, t) + .05 * ruis3(z * 5, x * 3, 6), steil = meng(.1, .3, oud), f = 1 - zacht(w - steil, w + .05 + .22 * oud, a); diepte = D * f; y -= D * f * (1 - .16 * zacht(0, w, a)) - f * .06 * ruis3(x * 3.3, z * 2.6, 71); const kr = (1 - zacht(w + .02, w + .14, a + .07 * n)) * zacht(.03, .2, D);
    kaal = Math.max(kaal, kr * (1 - oud * klem(.62 + .6 * n) * zacht(.16, .55, a + .2 * n))); vocht = Math.max(vocht, f * (1 - .35 * oud)); }
  /* wat wegspoelt, blijft lager liggen: een waaier van aarde */
  const waaier = zacht(3, 9.5, t) * zacht(2.9, 4, z) * (1 - zacht(5.2, 5.9, z)) * (1 - zacht(.75, 1.7, a + .35 * n)) * zacht(.12, .42, a); y += waaier * (.13 + .05 * n); kaal = Math.max(kaal, waaier * .9 * (1 - oud * (.55 + .4 * n)));
  const rand = zacht(5.95, 5.4, Math.hypot(x, z)); return [h + (y - h) * rand, klem(kaal) * meng(1, rand, d > b + .3 ? 1 : 0), klem(vocht), klem(plas), diepte * rand];
}
/* de waterspiegel op één plek langs de geul: laagste punt plus diepte. q = hoeveel water er loopt */
export const bodem = (z, st) => Math.min(grond(geulX(z), z, st)[0], grond(geulX(z) - .1, z, st)[0], grond(geulX(z) + .1, z, st)[0]);
export const spiegel = (z, st, q) => bodem(z, st) + .012 + .035 * zacht(.1, .5, diep(z, st.uit * DUUR)) + q * meng(.085, .2, zacht(.1, .5, diep(z, st.uit * DUUR)));
export const bereik = (eerst, groot) => eerst ? [99, -99, 99] : groot ? [2.4, -6, 6] : [1.9, -4.6, 6];
