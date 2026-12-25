/* Jaar 1: de drie plekken waar het kamp kan komen, met hun oude boom, buurbomen en bronnen. Zuivere data, gebruikt door het land, de planten en de speelregels.
   De plekken zijn gezocht op het echte land: natuurlijke vlakke stukken van minstens 22 m breed. Enkel de oneffenheden zijn afgevlakt. */
import { EILAND as E } from '../eilanden/nu.js';
import { NOOT } from '../eilanden/voedsel.js';
import { waterlijn } from '../kust/baai.js';
import { AANLEG, DRAAI, plaats, richt } from '../kust/aanleg.js';
export const PLEKKEN = E ? E.plekken : [
  { id: 'eik', soort: 'kurkeik', naam: 'De oude kurkeik', x: -22, z: -20 },     // vallei: water en bos vlakbij, ver van zee
  { id: 'den', soort: 'den', naam: 'De oude den', x: 66, z: 120 },              // zuidheuvel: arme zandgrond, dicht bij het strand
  { id: 'kurk', soort: 'steeneik', naam: 'De oude steeneik', x: 98, z: 8 },     // kaap: boven zee, wind en vis
];
/* op de heuvel en de kaap komt grondwater boven waar de helling vlak wordt: een kleine bron bij het kamp */
export const BRON1 = E ? E.bron1 : [[48, 114], [80, -6]];
const R1 = 12, R2 = 24;
/* vlakt een plek af: binnen 12 m bijna vlak met een lichte helling, naar 24 m toe over in het land zoals het was */
export function vlakPlek(h, x, z, vlak) { PLEKKEN.forEach((p, i) => { const d = Math.hypot(x - p.x, z - p.z); if (d > R2) return; const t = Math.min(1, Math.max(0, (d - R1) / (R2 - R1))), w = .95 * (1 - t * t * (3 - 2 * t)), v = vlak[i]; h += (v[0] + v[1] * (x - p.x) + v[2] * (z - p.z) - h) * w; }); return h; }
/* het vlak dat het best bij het bestaande land past, met hoogstens 1 op 33 helling zodat iedereen vlak slaapt */
export function pasVlak(f) { return PLEKKEN.map(p => { let n = 0, m = 0, a = 0, b = 0, q = 0; const L = []; for (let j = -14; j <= 14; j += 2) for (let i = -14; i <= 14; i += 2) if (i * i + j * j < 200) { const h = f(p.x + i, p.z + j); L.push([i, j, h]); m += h; n++; } m /= n; for (const [i, j, h] of L) { a += i * (h - m); b += j * (h - m); q += i * i; } a /= q; b /= q; const s = Math.hypot(a, b), k = s > .03 ? .03 / s : 1; return [m, a * k, b * k]; }); }
/* de lagere bomen naast de oude boom: langs één ervan loopt de geitenweide, en die valt in de zomerstorm */
const BIJ = { eik: [[10, 5.5], [-10.5, 4.5], [-4, -11.5]], den: [[4, -11.5], [-10.5, -5.5], [-9, 8]], kurk: [[-10.5, -5], [-3, 11.5], [6, -11]] };
export const BUREN = PLEKKEN.flatMap(p => BIJ[p.id].map(([x, z], i) => ({ id: p.id + i, bij: p.id, soort: p.id, x: p.x + x, z: p.z + z, m: .7 + i * .02 })));
/* rond de oude boom ligt een grazige open plek met een grillige rand, zoals onder oude bomen waar lang wild gegraasd heeft: hoge bomen pas voorbij 25 tot 37 m, hier en daar een struik. ho = hoogte, r = straal van de plant */
const h2 = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
export function nietOpen(x, z, ho, r) { for (const p of PLEKKEN) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) - r * .6; if (d > 38) continue; const a = Math.atan2(dx, dz), rand = 31 + 3.5 * Math.sin(a * 3 + p.x) + 2.5 * Math.sin(a * 5 + p.z), los = h2(Math.floor(x / 3.5) + 91, Math.floor(z / 3.5) + 17); if (ho > 3 ? d < rand : d < 13 || (d < rand - 5 && los > .16)) return true; } return false; }
/* zoals de planten ze tekenen: [soort, x, z, maat], altijd vooraan in de lijst */
const VORM = E ? E.vorm : { eik: ['kurkeik1', 1.75, 'kurkeik2', 1.05], den: ['zeeden1', 1.35, 'zeeden1', .85], kurk: ['steeneik1', 1.8, 'steeneik1', 1.1] };
export const VASTE = [...PLEKKEN.map(p => [VORM[p.id][0], p.x, p.z, VORM[p.id][1]]), ...BUREN.map((b, i) => [VORM[b.bij][2], b.x, b.z, VORM[b.bij][3] * (1 + (i % 3 - 1) * .06)])];
/* het stuk land waar de regels mee rekenen: x van, z van, x tot, z tot */
export const DOMEIN = E?.domein ?? [-150, -112, 134, 170];
export const STRAND = (([x, z]) => ({ x, z }))(plaats(86.5, 95.5));   // verzamelpunt op droog zand, zelfde punt als in kust/baai.js
/* waterlijn van de baai van zuid naar noord, elk met de afstand langs het water vanaf het strand */
const K = [[111.3, 109], [104.3, 103], [99.3, 100], [96.3, 97], [93.8, 94], [93.2, 91], [92.7, 88], [92.2, 83.7], [91.2, 79.7], [90.8, 75.5], [90.6, 71], [91.4, 66.5], [92.8, 62], [94.8, 58], [97.5, 54.5], [99.5, 51.5], [101.8, 49], [106, 45.4], [112, 43], [119, 41]]; const NUL = AANLEG?.lijn ? AANLEG.lijn.reduce((b, p, i, L) => Math.hypot(p[0] - AANLEG.x, p[1] - AANLEG.z) < Math.hypot(L[b][0] - AANLEG.x, L[b][1] - AANLEG.z) ? i : b, 0) : 4; if (E?.baai) [116, 126, 135, 143].forEach((A, i) => { K[i] = waterlijn(A).map(v => Math.round(v * 10) / 10); }); if (AANLEG?.lijn) { K.length = 0; AANLEG.lijn.forEach(p => K.push([...p])); } else if (AANLEG) { K.length = 13; K.forEach((p, i) => { K[i] = plaats(...p); }); }   // op een ander eiland buigt het strand anders
{ let s = 0; K[NUL][2] = 0; for (let i = NUL - 1; i >= 0; i--) { s -= Math.hypot(K[i][0] - K[i + 1][0], K[i][1] - K[i + 1][1]); K[i][2] = s; } s = 0; for (let i = NUL + 1; i < K.length; i++) { s += Math.hypot(K[i][0] - K[i - 1][0], K[i][1] - K[i - 1][1]); K[i][2] = s; } }
export const PUNTEN = {
  kust: K, ruine: [122, -36], weide: [44, 60], dal: [-46, 44], rug: [112, -30], grot: [-54.5, -28], verder: [20, -20], dolfijn: [128, 84],
  inham: [101, 47], visser: [100, 48.5], uitzicht: [72, 100, -2.2],
  kijk: { keuze: [27, 16, 235, 200, -.55], keuzeStaand: [43, 20, 330, .8], kaart: [28, 20, 300, -.55], aankomst: [6, -2, 62, -.9], begin: [8, -4, 74] },
  ...E?.punten,
};
/* de camera kijkt bij de aankomst mee met de draaiing van het strand */
if (AANLEG) { const k = PUNTEN.kijk = { ...PUNTEN.kijk }; for (const n of ['aankomst', 'begin']) { const [x, z, afst, yaw] = k[n]; k[n] = [...richt(x, z), afst, ...(yaw === undefined ? [] : [yaw - DRAAI])]; } }
/* de grot: een groepje holtes in de granietwand van de rivierkloof, 35 m ten westen van de kurkeik. Uit = richting waarin de wand kijkt.
   holtes: [opzij, hoogte, halve breedte, halve hoogte, diepte, vorm, 1 = de grote]; blokken: [opzij, afstand tot de wand, straal, platheid]; muur: [van, tot, hoogte] */
export const GROT = E ? E.grot : { x: -57.5, y: 17, z: -27, uit: [.866, -.5],
  holtes: [[0, 0, 3, 2.15, 5.2, 4.2, 1], [5.1, .9, 1.05, .75, 1.5, .4], [7.1, 2, .5, .4, .8, 2.1], [4.2, 2.9, .66, .42, .9, 3.3], [8.3, 1, .32, .27, .5, 5], [-4.9, 1.6, .55, .5, .8, 4.1], [6, 3.7, .3, .24, .45, 1]],
  blokken: [[-1.7, .9, 1.25, .8], [1.4, .6, 1.3, .85], [-.2, 1.5, .95, .7], [3, 1, 1.3, .8], [-3.8, .7, .8, .7], [.6, 2.4, .7, .6], [4.7, 1.7, .55, .65], [-2.9, 2.2, .6, .6], [2.4, 2.4, .5, .6], [-1.2, 2.9, .4, .6], [5.6, .9, .7, .7], [1.9, 3.3, .35, .6]], muur: [-2.75, .5, .95] };
/* bronnen per kampplek, gezocht op het echte land (plantenlijst, puin en oevers). balk = zware bomen, wilgen = twijgen aan het water */
export const BRONPLEK = E ? E.bronplek : {
  eik: { steen: [-36, -62], hout: [0, -20], beek: [-29, 9], riet: [-25, 10], leem: [-24, 4], balk: [-26, -57], kastanjes: [-27, -48], wilgen: [[-24, 9], [-21, 12]] },
  den: { steen: [44, 84], hout: [30, 138], beek: [49.6, 114.6], riet: [30, 58], leem: [71, 80], balk: [38, 146], kastanjes: [27, 126], wilgen: [[60, 72], [57, 72], [63, 69]] },
  kurk: { steen: [66, 22], hout: [93, -12], beek: [81.6, -5], riet: [40, 42], leem: [79, 52], balk: [97, -15], kastanjes: [-9, -48], wilgen: [[66, 45], [63, 45]] },
};
/* andere woorden waar het land anders ligt dan in de grijze proef */
export const TEKST = E ? { grond: E.gesteente, ...E.tekst, ...E.noot && { noot: NOOT[E.noot], kastanjes: NOOT[E.noot].vind } } : {
  riet: { zin: 'Aan de beek groeit veel riet. Daar maken we daken van.', waar: 'aan de beek' }, steen: { waar: 'onder de rotsen' }, inham: { waar: 'aan de noordkant van de baai, onder de klif' },
  dal: { waar: 'in het westen, over de beek' }, rug: { waar: 'in het noordoosten, boven op de kaap' }, grot: { zin: 'Een holte in de rotswand. Het dak is zwart van oude rook. Hier hebben al eens mensen geslapen.', waar: 'in het westen, in de rotswand boven de rivier' }, kastanjes: { waar: 'in het koele bos' },
};
