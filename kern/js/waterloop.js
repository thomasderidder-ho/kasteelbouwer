/* Waterloop: de basisregels voor zoet water. Zuivere data, zonder tekenwerk.
   Regen valt, een deel verdampt, een deel vult de bodem, een deel zakt weg naar het grondwater en de rest loopt meteen af.
   Het grondwater geeft zijn water traag terug aan bron, beek en rivier. Daardoor stroomt er nog water als het al weken droog is, en hoeveel hangt af van het gesteente.
   Alles hier volgt uit STEEN (leefwereld.js) en de regen per seizoen; het spel kan er later een droog of een nat jaar mee doorrekenen.

   Bronnen (geraadpleegd 23 december 2026): regen in Ajaccio per maand (climatsetvoyages.com); een mediterrane rivier valt droog in stappen: stromend, een draad water,
   losse poelen, droge bedding (PMC8068964); een put in of naast de bedding vult zich uit het grondwater, moet onder de laagste stand gegraven worden en wordt bij
   droogte dieper gemaakt (akvopedia.org, Riverbed hand-dug wells). Verdamping en berging zijn schattingen. */
import { STEEN } from './leefwereld.js';
export const SEIZ = ['zaai', 'regen', 'bloei', 'groei', 'oogst', 'droog'];
/* regen en mogelijke verdamping per seizoen van twee maanden, in mm. In de bergen blijft in de regentijd een deel als sneeuw liggen; die smelt voor het grootste deel in de bloeitijd en voor de rest in de groeitijd.
   Zo staat de rivier het langst hoog in de lente, zoals de Tavignano (maandgemiddelden 13,9 tot 19,4 m3/s van december tot mei, 1,3 in augustus; fr-academic.com 1607476). De kortste en felste vloedgolven vallen in de herfst */
export const REGEN = [185, 130, 110, 105, 35, 75], DAMP = [75, 45, 55, 95, 200, 205], SNEEUW = .35, SMELT = .65;
/* hoeveel water er op een gewone hoogwaterdag door de rivier gaat, in keren het gemiddelde van het seizoen (STAND: dagenlang), en in een korte vloedgolf (VLOED: enkele uren). Schattingen:
   in de herfst felle buien met lage dagen ertussen, in de lente wekenlang smelt en regen, in de zomer bijna niets */
export const STAND = [3.4, 4, 5, 3.5, 1.2, 1], VLOED = [16, 8, 8, 5, 1.6, 1.2];
/* berging: hoeveel mm er in de grond kan voor hij overloopt; traag: welk deel van het grondwater per seizoen wegvloeit */
const BERG = { graniet: [70, .62], kalk: [35, .3], klei: [130, .5], lei: [60, .75], lava: [90, .25] };
export function waterjaar(steen = 'graniet', { nat = 1, sneeuw = SNEEUW } = {}) { const [berg, weg] = BERG[steen], door = STEEN[steen].door, regen = REGEN.map(r => r * nat), sn_ = regen[1] * sneeuw; regen[1] -= sn_; regen[2] += sn_ * SMELT; regen[3] += sn_ * (1 - SMELT); let b = berg / 2, g = 60; const af = [], grond = [];
  for (let j = 0; j < 8; j++) for (let s = 0; s < 6; s++) { b += regen[s] - DAMP[s] * Math.min(1, .25 + .75 * b / berg); b = Math.max(0, b); const over = Math.max(0, b - berg); b -= over; g += over * door; const uit = g * weg; g -= uit; af[s] = over * (1 - door) + uit; grond[s] = g + uit / 2; }
  const M = Math.max(...af), G = Math.max(...grond); return SEIZ.map((naam, s) => ({ naam, afvoer: af[s] / M, grondwater: grond[s] / G, mm: af[s] })); }
/* de bedding past zich aan het gewone hoogwater aan: hoe meer water, hoe breder en dieper, en op een steile helling ondieper maar sneller. Bij minder water zakt vooral de diepte en de snelheid, de breedte het minst.
   Machten van Leopold en Maddock (uit algemene kennis): langs rivieren .5 / .4 / .1, op een vaste plek .26 / .40 / .34. km2 = stroomgebied, helling = verval van de benedenloop in m per m */
export function rivier(steen = 'graniet', { km2 = 200, helling = .012, ...o } = {}) { const J = waterjaar(steen, o), T = 5.26e6, q = J.map((w, i) => w.mm * km2 * 1000 / T * STAND[i]), top = Math.max(...q), hel = (helling / .012) ** .2, B = 2.8 * top ** .5, D = .43 * top ** .4 / hel, V = top / (B * D);
  return J.map((w, i) => { const f = (r, m) => r ** m, r = q[i] / top, v = w.mm * km2 * 1000 / T * VLOED[i] / top, uit = r => ({ q: r * top, breed: B * f(r, .26), diep: D * f(r, .4), snel: V * f(r, .34) }), s = uit(r); return { ...w, ...s, vloed: uit(Math.max(v, r)), gemiddeld: uit(r / STAND[i]), waad: s.diep * s.snel < .4 ? 'kind' : s.diep * s.snel < .6 && s.diep < 1 ? 'volwassene' : '' }; }); }   // waad: wie er op een hoogwaterdag te voet over kan; diepte x snelheid tot 0,4 m2/s voor een kind en 0,6 voor een volwassene (Australian Rainfall and Runoff, project 10, opgezocht door de thread over water oversteken)
/* peil: verschil met de getekende waterlijn (m), die hoort bij een halve meter water; laag: 0 = volle stroom, 1 = op zijn laagst; grw: hoe hoog het grondwater staat */
export const GEWOON = .5, stand = w => ({ peil: w.diep - GEWOON, laag: Math.max(0, Math.min(1, 1 - w.afvoer * 3.2)), grw: w.grondwater }), peilen = (steen, o) => Object.fromEntries(rivier(steen, o).map(w => [w.naam, stand(w)]));
/* hoe diep het grondwater zit naast de rivier: het vlak loopt vanaf de waterlijn zacht op, en zakt in de droge tijd verder weg naarmate je verder van het water zit */
export const grondwater = (afstand, lijn, peil, grw) => lijn + peil + afstand * .012 - (1 - grw) * Math.min(1.1, .1 + afstand * .025);
/* een pas gegraven kuil loopt van onderuit vol: eerst snel, dan trager naarmate het verschil kleiner wordt */
export const vulling = (bodem, stand, t, duur = 6) => bodem + Math.max(0, stand - bodem) * (1 - Math.exp(-t / duur));
/* bronnen: water zakt weg op de helling en komt boven waar een holte in de helling plots vlakker wordt. Hoe hoger de holte ingesloten ligt, hoe meer grond erop afwatert. */
export function zoekBronnen(op, { half, vrij = () => true, hoog = [12, 60], uit = 70, max = 3 }) { const K = []; for (let z = -half + 20; z < half - 20; z += 4) for (let x = -half + 20; x < half - 20; x += 4) { const h = op(x, z); if (h < hoog[0] || h > hoog[1] || !vrij(x, z)) continue; let om = 0, boven = 0, onder = 1e9; for (let a = 0; a < 12; a++) { const c = Math.cos(a * .5236), s = Math.sin(a * .5236), r = op(x + c * 12, z + s * 12); om += r / 12; boven = Math.max(boven, op(x + c * 26, z + s * 26) - h); onder = Math.min(onder, r); } const val = h - onder; if (om - h < .4 || boven < 7 || val > 4.5 || val < .5) continue; K.push([x, z, (om - h) * 2 + boven * .25 - val * .5]); }
  K.sort((a, b) => b[2] - a[2]); const B = []; for (const k of K) if (B.length < max && B.every(b => Math.hypot(b[0] - k[0], b[1] - k[1]) > uit)) B.push([k[0], k[1]]); return B; }
