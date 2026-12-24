/* Proef aardverschuiving: na lange regen komt een laag grond van een steile weide los. Zuivere data en rekenwerk.
   Eigen assen: x langs de helling, z naar beneden, y omhoog, met de nul op de grond midden in de plek.
   De grond wordt niet gesimuleerd: elk stukje weet waar het vandaan komt. Wie onderaan ligt, schuift het verst, dus de laag rekt uit, wordt dunner en breekt in zoden. */
import { ruis3, meng, zacht, klem } from '../../../kern/js/jaar1/model/bouw.js';
import { hoogte } from '../../../ronde/js/land.js';
export { meng, zacht, klem, ruis3 };
export const PLEK = { x: -47, z: 118, hoek: 2.02 }, VAK = { x: 10.6, z0: -9.8, z1: 11.4, stap: .2 }, GAT = { x: 0, z: .8, r: 9.4 };
const c = Math.cos(PLEK.hoek), s = Math.sin(PLEK.hoek), H0 = hoogte(PLEK.x, PLEK.z);
export const wereld = (x, z) => [PLEK.x + x * c + z * s, PLEK.z - x * s + z * c], lokaal = (X, Z) => [(X - PLEK.x) * c - (Z - PLEK.z) * s, (X - PLEK.x) * s + (Z - PLEK.z) * c];
const RA = -15, RS = .25, RN = 121, OUD = Float32Array.from({ length: RN * RN }, (_, k) => hoogte(...wereld(RA + (k % RN) * RS, RA + ((k / RN) | 0) * RS)) - H0);
export const Y0 = H0, land = (x, z) => { const a = klem((x - RA) / RS, 0, RN - 1.001), b = klem((z - RA) / RS, 0, RN - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * RN + i; return (OUD[k] * (1 - u) + OUD[k + 1] * u) * (1 - v) + (OUD[k + RN] * (1 - u) + OUD[k + RN + 1] * u) * v; };
/* de scheur: een boog bovenaan. Daaronder is de laag tot DIEP dik; onderaan loopt ze dun uit */
export const KOP = -5.9, LEN = 7.4, DIEP = .82, S0 = .22, SMAX = 6.4, kop = x => KOP + .13 * x * x + .22 * ruis3(x * .8, 2, 51) + .08 * ruis3(x * 3.1, 5, 52), breed = (z, x = 1) => 3.2 - .7 * zacht(-3, 1.5, z) + .5 * ruis3(z * .45, x > 0 ? 9 : 31, 53) + .16 * ruis3(z * 1.9, x > 0 ? 3 : 17, 55);
export function laag(x, z) { const t = z - kop(x); if (t <= 0 || t > LEN + 2) return 0; const w = breed(z, x), a = Math.abs(x + .15 * Math.sin(z * .6)); return a > w ? 0 : DIEP * zacht(0, .62, t) * (1 - zacht(4.2, LEN + .3, t)) * zacht(w, w - meng(.7, 1.6, zacht(1, 5, t)), a) * (1 - .45 * zacht(1.5, 5, t) * zacht(.8, 2.8, a)) * (1 + .18 * ruis3(x * .8, z * .8, 54)); }
/* waar komt de grond vandaan die nu op (x, z) ligt? S = hoe ver de voet al geschoven is; de bovenkant volgt voor een derde */
const A = .36, BB = 1 - A;
export const bron = (x, z, S) => { const r = 1 + S * BB / LEN, z0 = (z - S * A + S * BB * KOP / LEN) / r; return [x / (1 + .3 * zacht(0, 6, S) * zacht(-1, 6, z)), z0, r]; };
export const heen = (x0, z0, S) => { const z = z0 + S * (A + BB * (z0 - KOP) / LEN); return [x0 * (1 + .3 * zacht(0, 6, S) * zacht(-1, 6, z)), z]; };
/* een bank per rij vlechtwerk: daar is de helling wat vlakker gemaakt */
export const RIJ = [2.4, -.4, -3.1];
export function grond(x, z, { nat = 0, uit = 0, rij = 0, oud = 0 } = {}) {
  const S = uit * SMAX, h = land(x, z); let y = h, kaal = 0, vocht = .25 * nat, diepte = 0;
  if (S > .002) { const D = laag(x, z), [x0, z0, r] = bron(x, z, S), T = laag(x0, z0) / r, los = zacht(.3, 2.4, S), n1 = ruis3(x0 * .85, z0 * .85, 61), n2 = ruis3(x0 * 2.3, z0 * 2.3, 62), n3 = ruis3(x0 * 5.2, z0 * 5.2, 63), diep = zacht(.03, .16, T);
    /* zoden: grillige plakken die uit elkaar drijven; onderaan is alles omgewoeld */
    const naad = Math.abs(n1 + .35 * n2 + .16 * n3), wijd = .02 + .3 * los * (.35 + .65 * zacht(KOP + 1, KOP + LEN - 1, z0)), scheur = 1 - zacht(wijd, wijd + .1, naad); y = h - D + T * (1 + .16 * los) + los * diep * ((.1 * n2 + .05 * n3) + .17 * (1 - scheur) * (.7 + .5 * n1) - .08 + .045 * ruis3(x0 * 11, z0 * 11, 66));
    diepte = D * (1 - zacht(.02, .25, T)); kaal = Math.max(zacht(.02, .12, D) * (1 - diep), scheur * diep * zacht(.1, .9, S), zacht(.05, .3, los) * diep * (1 - zacht(.0, .22, T)));
    kaal = Math.max(kaal, diep * los * zacht(-.1, .75, n2 + .5 * n3) * .75);   /* geschaafd en besmeurd gras */ if (D < .02 && T < .03) kaal = Math.max(kaal, zacht(.005, .03, T)); vocht = Math.max(vocht, kaal * (.75 - .3 * zacht(.6, 1, uit) * (1 - nat))); }
  /* de scheur die eerst opengaat: een donkere lijn met een kleine trede */
  { const t = z - kop(x), a = zacht(3.1, 2.3, Math.abs(x)), w = zacht(0, .7, S / S0); const lijn = a * w * zacht(.26, .1, Math.abs(t - .08 + .05 * ruis3(x * 4, 1, 57))); kaal = Math.max(kaal, lijn); if (S < 1) y -= .3 * lijn + .16 * a * w * zacht(0, .15, t) * (1 - zacht(.4, 3, t)) * (1 - zacht(.3, 1, S)); }
  if (rij > 0) RIJ.forEach((zr, i) => { const k = klem(rij * 3 - i), d = z - zr - .06 * Math.sin(x * 1.7 + i), a = zacht(2.9, 2.2, Math.abs(x)); if (k <= 0) return; const op = .3 * zacht(-1.5, -.05, d) * (1 - zacht(0, .12, d)) * a * k; y += op; kaal = Math.max(kaal, a * k * zacht(-1.4, -.6, d) * (1 - zacht(.3, .7, d)) * .9); });
  if (oud > 0) { const g = ruis3(x * 1.1, z * 1.1, 64) * .6 + ruis3(x * 3.3, z * 3.3, 65) * .4; kaal *= 1 - oud * klem(.72 + .55 * g); vocht *= 1 - .6 * oud; }
  const rand = zacht(9.3, 8.5, Math.hypot(x - GAT.x, z - GAT.z)); return [h + (y - h) * rand, klem(kaal) * rand, klem(vocht), 0, diepte * rand];
}
export const bereik = (eerst, groot) => eerst ? [99, -99, 99] : [4.9, -7.2, 9.6];
