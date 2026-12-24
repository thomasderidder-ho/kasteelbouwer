/* Proef schade: de plek, de muur en de grond die gaat schuiven. Zuivere data en rekenwerk, zodat hulp/bak.mjs (in node) en de pagina precies hetzelfde maken.
   Eigen assen: x langs de muur, z naar beneden de helling af, y omhoog, met de nul op de voet van de muur. */
import { ruis3, meng, zacht, klem } from '../../kern/js/jaar1/model/bouw.js';
import { hoogte } from '../../ronde/js/land.js';
export const PLEK = { x: -28, z: -47, hoek: 1.08 }, LANG = 7.6, ZAAD = 21, LOS = [1.55, 6.05], VAK = { x: 7.5, z0: -9.2, z1: 5.8, stap: .18 };
const c = Math.cos(PLEK.hoek), s = Math.sin(PLEK.hoek), H0 = hoogte(PLEK.x, PLEK.z);
export const wereld = (x, z) => [PLEK.x + x * c + z * s, PLEK.z - x * s + z * c], lokaal = (X, Z) => [(X - PLEK.x) * c - (Z - PLEK.z) * s, (X - PLEK.x) * s + (Z - PLEK.z) * c];
/* het land zoals het was: één keer opgemeten, want de proef verandert de hoogtekaart zelf */
const RX = -9, RZ = -10, RS = .25, RN = 73, OUD = Float32Array.from({ length: RN * RN }, (_, k) => hoogte(...wereld(RX + (k % RN) * RS, RZ + ((k / RN) | 0) * RS)) - H0);
export const Y0 = H0, land = (x, z) => { const a = klem((x - RX) / RS, 0, RN - 1.001), b = klem((z - RZ) / RS, 0, RN - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * RN + i; return (OUD[k] * (1 - u) + OUD[k + 1] * u) * (1 - v) + (OUD[k + RN] * (1 - u) + OUD[k + RN + 1] * u) * v; };
export const LIJN = Array.from({ length: 20 }, (_, i) => { const x = (i / 19 - .5) * LANG; return [x, .1 * Math.sin(x * .55 + .4)]; });

/* De grond. Drie standen, elk van 0 tot 1:
   duw  = de natte grond boven de muur zakt af en kruipt tegen de muur (weken, in de winter)
   door = de muur is weg: de grond schuift door de bres (een paar seconden)
   werk = de bewoners halen de grond weg bij de muur, effenen de rand en graven erboven een geul die het water rond de muur leidt */
export const RAND = [-4.35, 2.5];                                                                   // waar de grond afscheurt, en hoe ver ze half zo breed is
const scheur = x => RAND[0] + .55 * (x / RAND[1]) ** 2 + .16 * ruis3(x * 1.3, 4, 1), GEUL = x => -5.35 + .1 * x + .012 * x * x + .12 * ruis3(x * .9, 8, 2);
export const POELBODEM = Math.min(land(-1.2, -2.45), land(0, -2.45), land(1.2, -2.45)) - .16;
const bult = (a, b, v) => zacht(0, 1, (v - a) / (b - a));
/* de muur houdt grond tegen: erachter ligt een bijna vlak stuk, en aan de voet zit de onderste laag in de aarde */
const AAN = (x, z) => z > -.05 ? 0 : Math.max(0, .56 - .245 * Math.max(0, -z - .3)) * (1 - zacht(-.3, -.05, z)) * (1 - zacht(3.1, 4.7, Math.abs(x) + .25 * ruis3(z, x, 13)));
const VOET = (x, z) => { const d = Math.hypot(Math.max(0, Math.abs(x) - LANG / 2), Math.max(0, Math.abs(z - .1 * Math.sin(x * .55 + .4)) - .27)); return zacht(.42, 0, d) * (.085 + .05 * ruis3(x * 2.3, z * 2.3, 12)); };
export function grond(x, z, { duw = 0, door = 0, werk = 0, oud: later = 0 } = {}) {
  const h = land(x, z), br = 1 - zacht(.55, 1.12, Math.abs(x) / RAND[1] + .1 * ruis3(z * 1.1, 3, 7)), t = z - scheur(x); const aan = AAN(x, z), voet = VOET(x, z); let y = 0, kaal = 0, nat = 0;
  /* boven: een steile scheurrand, daaronder is de grond gezakt; beneden komt hij omhoog tegen de muur */
  const zak = bult(-.05, .3, t) * (1 - zacht(1.2, 1.9, t)), toe = bult(1.5, 3.4, t) * (1 - zacht(-.36, -.1, z)), kluit = .05 * ruis3(x * 2.1, z * 2.1, 5) + .035 * ruis3(x * 4.6, z * 4.6, 2);
  y += br * duw * (-.52 * zak + .2 * toe + kluit * zacht(0, .5, t) * (1 - zacht(-.4, -.1, z)));
  { const kom = br * zacht(.1, .4, t) * (1 - zacht(1.25, 1.75, t)) * (1 - zacht(1.5, 2.3, Math.abs(x))); y = meng(y, POELBODEM + .05 * ruis3(x * 1.7, z * 1.7, 23) - h, kom * duw); }   /* de kom waar het water blijft staan: vlak */
  kaal = Math.max(kaal, br * duw * bult(-.1, .06, t) * (1 - zacht(.45, .95, t + .3 * ruis3(x * 2, 1, 1)))); nat = kaal;
  /* de tong die door de bres loopt: breed waar ze stopt, met een bolle voorrand */
  if (door > 0) { const vr = meng(-.4, 2.35, door) + .28 * ruis3(x * 1.4, 2, 9) + .16 * ruis3(x * 4.1, z * 2, 10), w = meng(1.25, 1.75, zacht(-.2, 2, z)), q = 1 - zacht(.5, 1, Math.abs(x + .1) / w + .16 * ruis3(z * 1.7, x, 6) + .1 * ruis3(z * 5, x * 4, 14)), tong = q * zacht(vr + .15, vr - 1.5, z) * zacht(-2.6, -.6, z); y += tong * (.3 * zacht(-.7, .2, z) + kluit * 2.3) - door * (1 - zacht(.75, 1.5, Math.abs(x + .1) + .2 * ruis3(z * 2, x, 15))) * (.75 * aan + .2 * br * bult(1.2, 3.2, t) * (1 - zacht(-.5, .1, z))); kaal = Math.max(kaal, zacht(.12, .5, tong) * (z > -.7 ? 1 : zacht(-2, -.7, z)) * (.75 + .3 * ruis3(x * 1.7, z * 1.7, 3))); nat = Math.max(nat, tong); const rx = Math.abs(x + .1), slib = zacht(meng(-.4, 3.5, door) + .5 * ruis3(x * 1.5, 7, 9), meng(-.8, 2.2, door), z) * zacht(-.4, .1, z) * (1 - zacht(1.5, 2.6, rx + .5 * ruis3(z * 1.4, x * 1.4, 18))); kaal = Math.max(kaal, slib * (.6 + .5 * ruis3(x * 2.1, z * 2.1, 29)) * door); nat = Math.max(nat, .9 * slib); }   /* rond het puin blijft slib achter, het gras ligt plat */
  if (werk > 0) { const g = Math.abs(z - GEUL(x)), lengte = 1 - zacht(4.3, 5.1, Math.abs(x)), oud = y; y = meng(y, oud * zacht(-1.4, -3, z) * .55, werk); const kuil = zacht(.5, .12, g), wal = zacht(.3, .5, z - GEUL(x)) * zacht(1, .6, z - GEUL(x)); y += werk * lengte * (-.4 * kuil + .17 * wal * (1 + .4 * ruis3(x * 3, z * 3, 4)));
    kaal = Math.max(kaal * (1 - .45 * werk), werk * lengte * Math.max(kuil, wal * .8)); nat = meng(nat, .7 * kuil * lengte, werk); }
  kaal *= 1 - later * (.62 + .3 * ruis3(x * 1.1, z * 1.1, 11)) * (Math.abs(z - GEUL(x)) < .34 ? .55 : 1); nat *= 1 - .6 * later;   // gras en kruid komen terug, eerst in plekken
  /* waar de muur weg is, staat de grond bloot: een ruwe aarden wand in de plaats van gras */
  { const los = br * door * zacht(-1.15, -.55, z + .3 * ruis3(x * 2.6, z * 2.6, 16)) * (1 - zacht(-.1, .1, z)); kaal = Math.max(kaal, los * (1 - .6 * zacht(.75, 1, werk))); y -= los * (.12 + .1 * ruis3(x * 3.1, z * 3.1, 17)) + door * br * duw * .2 * toe; }
  y += aan + voet; kaal = Math.max(kaal, zacht(.02, .1, voet) * .5);
  /* water: het staat in de kom onder de scheur en sijpelt onder de muur door; na het herstel loopt het door de geul */
  const plas = br * duw * (1 - zacht(.15, .7, werk)) * .8 * .55 * (zacht(.3, .5, z) * (1 - zacht(1, 2.4, z)) * zacht(.2, .5, ruis3(x * 2.2, z * .5, 22) + .1) * (1 - .8 * door)) + br * door * (1 - zacht(0, .5, werk)) * .42 * zacht(.3, .05, Math.abs(x + .35 - .3 * Math.sin(z * 1.1) - .25 * ruis3(z * 1.3, 2, 31))) * zacht(-2.4, -1.8, z) * zacht(4, 2.6, z) + werk * (1 - .55 * later) * zacht(.3, .1, Math.abs(z - GEUL(x))) * (1 - zacht(4.3, 5, Math.abs(x)));
  nat = Math.max(nat, .8 * plas); kaal = Math.max(kaal, plas * .55);
  const rand = zacht(6.2, 5.5, Math.abs(x)) * zacht(-7.9, -7.4, z) * zacht(4.6, 4.1, z); return [h + y * rand, klem(kaal) * rand, klem(nat), klem(plas) * rand];
}
/* voor grondlap.js */
export const GAT = { x: 0, z: -1.7, r: 6.3 }, voet = (x, z) => .85 * klem(1 - Math.hypot(Math.max(0, Math.abs(x) - LANG / 2), Math.max(0, Math.abs(z - .1 * Math.sin(x * .55 + .4)) - .22)) / .38), bereik = (eerst, groot) => eerst ? [99, -99, 99] : groot ? [5.4, -6.3, 3.4] : [3.5, -5.1, 3.4];
