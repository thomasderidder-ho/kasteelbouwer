/* Waterloop: de basisregels voor zoet water. Zuivere data, zonder tekenwerk.
   Regen valt, een deel verdampt, een deel vult de bodem, een deel zakt weg naar het grondwater en de rest loopt meteen af.
   Het grondwater geeft zijn water traag terug aan bron, beek en rivier. Daardoor stroomt er nog water als het al weken droog is, en hoeveel hangt af van het gesteente.
   Alles hier volgt uit STEEN (leefwereld.js) en de regen per seizoen; het spel kan er later een droog of een nat jaar mee doorrekenen.

   Bronnen (geraadpleegd 23 december 2026): regen in Ajaccio per maand (climatsetvoyages.com); een mediterrane rivier valt droog in stappen: stromend, een draad water,
   losse poelen, droge bedding (PMC8068964); een put in of naast de bedding vult zich uit het grondwater, moet onder de laagste stand gegraven worden en wordt bij
   droogte dieper gemaakt (akvopedia.org, Riverbed hand-dug wells). Verdamping en berging zijn schattingen. */
import { STEEN } from './leefwereld.js';
export const SEIZ = ['zaai', 'regen', 'bloei', 'groei', 'oogst', 'droog'];
/* regen en mogelijke verdamping per seizoen van twee maanden, in mm; in de regentijd blijft een deel als sneeuw liggen tot de bloeitijd */
export const REGEN = [185, 130, 110, 105, 35, 75], DAMP = [75, 45, 55, 95, 200, 205], SNEEUW = .22;
/* berging: hoeveel mm er in de grond kan voor hij overloopt; traag: welk deel van het grondwater per seizoen wegvloeit */
const BERG = { graniet: [70, .62], kalk: [35, .3], klei: [130, .5] };
export function waterjaar(steen = 'graniet', { nat = 1 } = {}) { const [berg, weg] = BERG[steen], door = STEEN[steen].door, regen = REGEN.map(r => r * nat); regen[2] += regen[1] * SNEEUW; regen[1] *= 1 - SNEEUW; let b = berg / 2, g = 60; const af = [], grond = [];
  for (let j = 0; j < 8; j++) for (let s = 0; s < 6; s++) { b += regen[s] - DAMP[s] * Math.min(1, .25 + .75 * b / berg); b = Math.max(0, b); const over = Math.max(0, b - berg); b -= over; g += over * door; const uit = g * weg; g -= uit; af[s] = over * (1 - door) + uit; grond[s] = g + uit / 2; }
  const M = Math.max(...af), G = Math.max(...grond); return SEIZ.map((naam, s) => ({ naam, afvoer: af[s] / M, grondwater: grond[s] / G, mm: af[s] })); }
/* diepte van de stroom volgt uit de afvoer: tien keer minder water geeft ongeveer 2,5 keer minder diepte */
export const DIEP = .7, diepte = q => DIEP * Math.pow(q, .4);
/* peil: verschil met de getekende waterlijn (m); laag: 0 = volle stroom, 1 = op zijn laagst; bron: hoe hoog het grondwater staat */
export const peilen = (steen, o) => Object.fromEntries(waterjaar(steen, o).map(w => [w.naam, { peil: diepte(w.afvoer) - .48, laag: Math.max(0, Math.min(1, 1 - w.afvoer * 3.2)), grw: w.grondwater }]));
/* hoe diep het grondwater zit naast de rivier: het vlak loopt vanaf de waterlijn zacht op, en zakt in de droge tijd verder weg naarmate je verder van het water zit */
export const grondwater = (afstand, lijn, peil, grw) => lijn + peil + afstand * .012 - (1 - grw) * Math.min(1.1, .1 + afstand * .025);
/* een pas gegraven kuil loopt van onderuit vol: eerst snel, dan trager naarmate het verschil kleiner wordt */
export const vulling = (bodem, stand, t, duur = 6) => bodem + Math.max(0, stand - bodem) * (1 - Math.exp(-t / duur));
/* bronnen: water zakt weg op de helling en komt boven waar een holte in de helling plots vlakker wordt. Hoe hoger de holte ingesloten ligt, hoe meer grond erop afwatert. */
export function zoekBronnen(op, { half, vrij = () => true, hoog = [12, 60], uit = 70, max = 3 }) { const K = []; for (let z = -half + 20; z < half - 20; z += 4) for (let x = -half + 20; x < half - 20; x += 4) { const h = op(x, z); if (h < hoog[0] || h > hoog[1] || !vrij(x, z)) continue; let om = 0, boven = 0, onder = 1e9; for (let a = 0; a < 12; a++) { const c = Math.cos(a * .5236), s = Math.sin(a * .5236), r = op(x + c * 12, z + s * 12); om += r / 12; boven = Math.max(boven, op(x + c * 26, z + s * 26) - h); onder = Math.min(onder, r); } const val = h - onder; if (om - h < .4 || boven < 7 || val > 4.5 || val < .5) continue; K.push([x, z, (om - h) * 2 + boven * .25 - val * .5]); }
  K.sort((a, b) => b[2] - a[2]); const B = []; for (const k of K) if (B.length < max && B.every(b => Math.hypot(b[0] - k[0], b[1] - k[1]) > uit)) B.push([k[0], k[1]]); return B; }
