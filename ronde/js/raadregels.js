// De raad in de wereld: waar de kringen liggen, wie spreekt en wie een steen verlegt. Zuivere regels, zonder beeld.
// R.raadHoek  = de kant van waar de speler kijkt. Daar blijft de kring van mensen open: de speler zit mee rond het vuur.
// In het zand ligt één kring: de plek die de speler nu voorstelt. Een gezin dat meedoet, legt zijn steen erin. Wie niet meedoet, houdt de steen bij zich.
// R.raadSteen = per gezin { x, z, op, hand }: waar de steen ligt ('in' de kring of 'thuis' bij het gezin) en of iemand hem draagt.
// R.stenen    = per gezin waar de steen hoort, null als het gezin al vertrokken is. Klopt die niet met 'op', dan staat iemand op en verlegt de steen.
// R.spreekt   = wie aan het woord is (nummer in R.wie), of null. R.oog = waar de speler zit: daar kijkt de spreker naar.
import { loop } from './wegen.js';
import { omheen, staOp, HOU } from './samen.js';

export const STEENKLEUR = [0x74879a, 0xe9e2d0, 0x35332f, 0xc08a3a]; // vissers leisteen, herders krijt, bouwers roet, zoekers oker
const naarSpeler = R => Math.PI / 2 - R.raadHoek, HALF = 1.12;
/* de hoek waar de eerste familie begint en hoeveel plaats elke familie krijgt; null zolang niemand kijkt (automatische spelers) */
export const opening = R => R.raadHoek == null ? null : { a: naarSpeler(R) + HALF - .5, breed: (Math.PI * 2 - HALF * 2) / 4 };
export function ringPlek(R, i, n) { const a = R.raadHoek, u = (i - (n - 1) / 2) * 2.9, v = 3.5 - Math.abs(u) * .12; return [R.vuur.x + Math.cos(a) * u + Math.sin(a) * v, R.vuur.z - Math.sin(a) * u + Math.cos(a) * v]; }
export function steenPlek(R, g, op) { if (op !== 'in') { const o = opening(R), h = o.a + .5 + (g + .5) * o.breed; return { x: R.vuur.x + Math.cos(h) * 2.2, z: R.vuur.z + Math.sin(h) * 2.2 }; } const [x, z] = ringPlek(R, 0, 1), a = g * 1.57 + .6; return { x: x + Math.cos(a) * .58, z: z + Math.sin(a) * .58 }; }
export function legStenen(R) { R.raadSteen = R.stenen.map((op, g) => op && { ...steenPlek(R, g, op), op, hand: false }); }
/* wie van een gezin spreekt en wie de steen draagt: de twee die vooraan zitten */
export const vooraan = (R, g) => { const P = R.samen?.plan, l = P?.raad ? P.stoel.filter(q => q.f === g && !q.achter && q.wie != null && q.wie < 12).map(q => q.wie) : []; return l.length ? l : [g * 3 + 1, g * 3 + 2]; };

export function steenDrager(R, w, dt, V) {
  const D = w.av.draag, q = R.raadSteen?.[D.g]; if (!q) { w.av.draag = null; return; } w.av.t += dt; w.last = q.hand ? { mat: 'steen', n: 1 } : null; const doel = R.stenen[D.g], naar = D.fase === 'haal' ? q : steenPlek(R, D.g, doel);
  if (D.buk > 0) { w.zit = true; w.houding = HOU.hurken; w.stil = true; if ((D.buk -= dt) > 0) return;
    if (D.fase === 'haal') { q.hand = true; w.last = { mat: 'steen', n: 1 }; D.fase = 'breng'; } else { q.hand = false; q.op = D.op; Object.assign(q, steenPlek(R, D.g, D.op)); w.last = null; if (q.op !== doel) { D.fase = 'haal'; } else { w.av.draag = null; w.av.buiten = true; } } return; }
  if (staOp(w, dt)) return; const dx = naar.x - w.x, dz = naar.z - w.z, d = Math.hypot(dx, dz); if (d < .62) { w.hoek = Math.atan2(dx, dz); w.stil = true; D.op = doel; D.buk = .75; return; }
  const p = omheen(w, V, 1.7, naar); w.stil = loop(R.net, w, p.x, p.z, dt, false, .75);
}
export function wieSpreekt(R, P, hier, dt) {
  if (R.raadSteen) for (let g = 0; g < 4; g++) { const q = R.raadSteen[g]; if (!q || q.op === R.stenen[g] || R.wie.some(w => w.av?.draag?.g === g)) continue; const i = vooraan(R, g).at(-1), w = R.wie[i]; if (!hier.includes(i) || w.av.vuur > 0) continue; w.av.draag = { g, fase: 'haal', buk: 0 }; w.av.buiten = true; w.avond = false; w.praat = 0; w.kijk = null; }
  if (R.spreekt == null) { if (P.stem) { P.stem = false; P.al.s = 0; } return; } P.modus = 'al'; P.s = 6; if (!hier.includes(R.spreekt)) return; P.stem = true; P.al.verteller = R.spreekt; P.al.s = 3; P.al.u = P.al.u % 5.5;
}
/* de kant met de vrijste blik op het vuur: geen stapels, hutten of akkers tussen de speler en de kring. boom(hoek) telt de bomen die in de weg staan; wens = de mooiste blik, die beslist bij gelijke stand */
export function vrijeKant(R, wens, boom = () => 0) {
  const l = [...R.extra.map(b => ({ x: b.x, z: b.z, r: b.stapel ? 2 : 1 })), ...R.plannen.filter(p => p.vorm.x != null && !p.vernield && (p.klaar != null || p.gezet.some(Boolean)) && !['schaduw', 'vast', 'klieven'].includes(p.soort)).map(p => ({ x: p.vorm.x, z: p.vorm.z, r: { hut: 3.4, afdak: 2.4, weide: 5, akker: 1.5, moes: 1.5, mijt: 2.2 }[p.soort] ?? 1.6 }))];
  let best = wens, m = 1e9; for (let i = 0; i < 48; i++) { const y = wens + i / 48 * Math.PI * 2, s = Math.sin(y), c = Math.cos(y); let n = boom(y) * 1.5 + (1 - Math.cos(y - wens)) * .8;
    for (const b of l) { const dx = b.x - R.vuur.x, dz = b.z - R.vuur.z, v = dx * s + dz * c, u = Math.abs(dx * c - dz * s) - b.r; if (v > -1 && v < 15) n += Math.max(0, Math.min(1, (5 - v * .12 - u) / 3)) * (v < 6 ? 6 : 3); } if (n < m) { m = n; best = y; } }
  return Math.atan2(Math.sin(best), Math.cos(best));
}
