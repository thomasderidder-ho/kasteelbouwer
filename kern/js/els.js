/* Corsicaanse els, Alnus cordata (keuze van Thomas, 25 december 2026, in plaats van Alnus firma). Neemt de naam, plaats, hoogte en straal over van de vroegere els (els1 in kroon.js), dus de plantenlijsten blijven geldig.
   Vorm: smalle kegel rond één doorgaande stam, takken schuin omhoog, glanzend hartvormig blad aan lange stelen. In de Bloeitijd hangt de kale kroon vol lange gele katjes; de zwarte kegeltjes van het vorige jaar blijven de hele winter zitten.
   Bronnen (geraadpleegd 25 december 2026): Trees and Shrubs Online (kegelvormig, blad 2-11 cm met hartvormige voet, katjes 10 cm in februari en maart, kegeltjes 1,5-4 cm, vaak op kalkgrond en ver van water);
   fiche van het Franse landbouwministerie (Corsica: van de kust tot 1300 m, laag vooral langs water, hoger op koele noordhellingen, koloniseert open plekken na kap); EUNIS (zuiver of met kastanje op steile hellingen).
   Dat het blad lang groen blijft en laat valt, is algemene kennis. Vergeleken met veldfoto's (iNaturalist Open Data; er zit geen foto in het spel). Katjes en kegeltjes zijn ongeveer 1,5 tot 2 keer de echte maat. */
import { h2 } from './land.js';
import { V, tel, jaar } from './kruidkaart.js';
import { TOOI, OP } from './struiktooi.js';
import { eigenKroon, KROON } from './kroon.js';
import { TINT, LEVEN } from './kruidlaag.js';
import { BLADRIJK } from './bladeren.js';
/* houdt haar eigen hout in de winter, met katjes en kegeltjes eraan; krijgt dus geen aparte kale vorm in planten.js */
export const ELS = !!(BLADRIJK && KROON);
if (ELS) { eigenKroon({ els1: ['els', 5.8, 1.7, 83, [40, 70, 27], y => y < 1.6 ? [82, 78, 70] : [96, 90, 80], .195, 1.3, 'elstak'] });
  TINT.els = { zaai: [1.02, 1, .74], regen: [.95, .9, .7], bloei: [1.3, 1.42, .74], groei: [1.12, 1.26, .8], oogst: [.92, 1.02, .82], droog: [.92, .98, .78] };
  LEVEN.els = { zaai: [.96], regen: [0], bloei: [0] };
  TOOI.els = { delen: [
    /* mannelijke katjes: in de herfst kort en groen, in de winter bruin, in de Bloeitijd lang en geel */ jaar([128, 130, 72, .4], [122, 98, 62, .5], [255, 204, 62, 1, 238, 176, 54], null, null, [120, 134, 64, .3]),
    /* kegeltjes: groen in de zomer, vanaf de herfst zwartbruin */ jaar([104, 74, 48, 1, 128, 116, 62], [88, 62, 42, 1], [86, 60, 40, 1], [84, 60, 40, .9], [128, 156, 70, .9, 92, 66, 44], [132, 150, 68, 1, 98, 70, 46])],
    bouw(b, uit, m) { uit.forEach((q, k) => { const P = q.p.clone().addScaledVector(q.d, m * .5);
      if (h2(k, 981) < tel(.85, .7)) for (let i = 0; i < tel(2 + k % 2, 1); i++) { const a = k * 2.4 + i * 2, l = .17 * (.75 + .5 * h2(k, 982 + i)); b.twijg('elskat', P.clone().add(V(Math.cos(a) * .03 * i, 0, Math.sin(a) * .03 * i)), V(Math.cos(a) * .12, -1, Math.sin(a) * .12).normalize(), l, l * .068, OP, 0, .9 + .24 * h2(k, 984 + i), 2, k + i); }
      if (h2(k, 986) < tel(.4, .3)) { const Q = q.p.clone().addScaledVector(q.d, m * 1.15).addScaledVector(q.n, m * .35), n = 1 + k % 3; b.stengel(q.p, Q, .0032, .0024, 1); for (let i = 0; i < tel(n, 1); i++) { const a = k * 2.4 + i * 2.2, d = V(Math.cos(a) * .6, 1, Math.sin(a) * .6).normalize(); b.twijg('elsprop', Q.clone().add(V(Math.cos(a) * .022, -.012 * i, Math.sin(a) * .022)), d, .05, .0165, OP, 1, .86 + .3 * h2(k, 987 + i), 2, k + i); } } }); } }; }
