/* Jaar 1: de drie plekken waar het kamp kan komen, met hun oude boom, buurbomen en bronnen. Zuivere data, gebruikt door het land, de planten en de speelregels.
   De plekken zijn gezocht op het echte land: natuurlijke vlakke stukken van minstens 22 m breed. Enkel de oneffenheden zijn afgevlakt. */
export const PLEKKEN = [
  { id: 'eik', soort: 'kurkeik', naam: 'De oude kurkeik', x: -22, z: -20 },     // vallei: water en bos vlakbij, ver van zee
  { id: 'den', soort: 'den', naam: 'De oude den', x: 66, z: 120 },              // zuidheuvel: arme zandgrond, dicht bij het strand
  { id: 'kurk', soort: 'steeneik', naam: 'De oude steeneik', x: 98, z: 8 },     // kaap: boven zee, wind en vis
];
const R1 = 12, R2 = 24;
/* vlakt een plek af: binnen 12 m bijna vlak met een lichte helling, naar 24 m toe over in het land zoals het was */
export function vlakPlek(h, x, z, vlak) { PLEKKEN.forEach((p, i) => { const d = Math.hypot(x - p.x, z - p.z); if (d > R2) return; const t = Math.min(1, Math.max(0, (d - R1) / (R2 - R1))), w = .85 * (1 - t * t * (3 - 2 * t)), v = vlak[i]; h += (v[0] + v[1] * (x - p.x) + v[2] * (z - p.z) - h) * w; }); return h; }
/* het vlak dat het best bij het bestaande land past, met hoogstens 1 op 33 helling zodat iedereen vlak slaapt */
export function pasVlak(f) { return PLEKKEN.map(p => { let n = 0, m = 0, a = 0, b = 0, q = 0; const L = []; for (let j = -14; j <= 14; j += 2) for (let i = -14; i <= 14; i += 2) if (i * i + j * j < 200) { const h = f(p.x + i, p.z + j); L.push([i, j, h]); m += h; n++; } m /= n; for (const [i, j, h] of L) { a += i * (h - m); b += j * (h - m); q += i * i; } a /= q; b /= q; const s = Math.hypot(a, b), k = s > .03 ? .03 / s : 1; return [m, a * k, b * k]; }); }
/* de lagere bomen naast de oude boom: langs één ervan loopt de geitenweide, en die valt in de zomerstorm */
const BIJ = { eik: [[10, 5.5], [-10.5, 4.5], [-4, -11.5]], den: [[4, -11.5], [-10.5, -5.5], [-9, 8]], kurk: [[-10.5, -5], [-3, 11.5], [6, -11]] };
export const BUREN = PLEKKEN.flatMap(p => BIJ[p.id].map(([x, z], i) => ({ id: p.id + i, bij: p.id, soort: p.id, x: p.x + x, z: p.z + z, m: .7 + i * .02 })));
/* zoals de planten ze tekenen: [soort, x, z, maat], altijd vooraan in de lijst */
const VORM = { eik: ['kurkeik1', 1.75, 'kurkeik2', 1.05], den: ['zeeden1', 1.35, 'zeeden1', .85], kurk: ['steeneik1', 1.8, 'steeneik1', 1.1] };
export const VASTE = [...PLEKKEN.map(p => [VORM[p.id][0], p.x, p.z, VORM[p.id][1]]), ...BUREN.map((b, i) => [VORM[b.bij][2], b.x, b.z, VORM[b.bij][3] * (1 + (i % 3 - 1) * .06)])];
