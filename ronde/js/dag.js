// Eén seizoen is één dag: het plannen gebeurt bij het gloren, het werk overdag, en de avond sluit af. Zuivere regels, zonder beeld: licht, geluid en gedrag lezen hier hetzelfde uur.
// ZON    zonsopgang en zonsondergang in zonnetijd, op 42 graden noord (Corsica), halverwege elk seizoen; berekend uit de stand van de zon. Bastia op 21 december: 9 u 02 daglicht, op 21 juni 15 u 19 (calendriersolaire.com).
// GLOOR  deel van het seizoen dat het duurt tot het volle dag is; SCHEMER deel dat de avond inneemt. In de winter samen een derde, in de zomer een zevende: dat zie je als lange, donkere randen.
// BLIJFT hoever het landschap 's avonds al onderweg is naar het volgende seizoen. De rest gebeurt in de nacht, zodat elke avond nog bij zijn eigen seizoen hoort: de winteravond ligt in de sneeuw.
import { klem, zacht } from './land.js';
export const ZON = [[5.1, 18.9], [4.4, 19.6], [5.5, 18.5], [6.8, 17.2], [7.4, 16.6], [6.4, 17.6]], GLOOR = [.08, .07, .08, .11, .15, .12], SCHEMER = [.1, .07, .1, .13, .18, .13], BLIJFT = [.62, .62, .62, .35, .25, .6];
const DECL = [15, 23.1, 8.4, -14.3, -23, -7.7], RAD = Math.PI / 180, BREED = 42 * RAD, VOOR = .7; // hoogte van de zon in het jaar; het gloren begint 40 minuten voor zonsopgang
/* waar in de dag zijn we? dag: 0 = begin van het gloren, 1 = laatste licht; uur = zonnetijd; op en onder = zonsopgang en zonsondergang */
export function dagVan(R) { const sz = R.sz, dag = R.fase === 'uitvoeren' || R.fase === 'storm' ? klem(R.t, 0, 1) : ['avond', 'raad', 'einde'].includes(R.fase) ? 1 : R.boom ? 0 : .3; return { sz, dag, uur: uurVan(sz, dag), op: ZON[sz][0], onder: ZON[sz][1] }; }
export function uurVan(sz, dag) { const [op, onder] = ZON[sz], g = GLOOR[sz], s = 1 - SCHEMER[sz], a = op - VOOR, b = op + 1, c = onder - 1, d = onder + VOOR * .4; return dag < g ? a + (b - a) * dag / g : dag < s ? b + (c - b) * (dag - g) / (s - g) : c + (d - c) * (dag - s) / (1 - s); }
/* de zon aan de hemel: hoogte en richting in graden, richting vanaf het noorden met de klok mee */
export function zonnestand(sz, uur) { const d = DECL[sz] * RAD, h = (uur - 12) * 15 * RAD, sh = Math.sin(BREED) * Math.sin(d) + Math.cos(BREED) * Math.cos(d) * Math.cos(h), hoog = Math.asin(klem(sh, -1, 1)); return [hoog / RAD, 180 + Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(BREED) - Math.tan(d) * Math.cos(BREED)) / RAD]; }
/* hoe sterk het begin en het einde van de dag meetellen, 0 tot 1 */
export const ochtend = (sz, dag) => 1 - zacht(.1, 1, dag / GLOOR[sz]), avondval = (sz, dag) => zacht(0, .9, (dag - 1 + SCHEMER[sz]) / SCHEMER[sz]);
export const verloop = (sz, dag) => BLIJFT[sz] * dag; // hoever het landschap naar het volgende seizoen is
