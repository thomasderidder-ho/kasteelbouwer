/* De twee plaatsen van de proef: een wal langs de rivier en een muurtje op een winderige rand boven zee. Zuivere maten, zonder tekenwerk.
   Elke plaats heeft een lijn; s = meter langs de lijn, d = meter ernaast (plus = de kant die beschermd wordt). */
import { langs as opLijn, RIVIER } from '../../kern/js/land.js';
const boog = (x, z, a, n, l, krul) => Array.from({ length: n }, (_, i) => { const q = i / (n - 1) - .5, b = a + q * krul; return [x + Math.cos(b) * l * q, z + Math.sin(b) * l * q]; });
/* de wal volgt de rivier op 5,6 m van haar midden, met een kleine eigen bocht */
const wal = Array.from({ length: 27 }, (_, i) => { const x0 = 21 + i * .75, g = opLijn(RIVIER, x0, 50), a = RIVIER[g.k], b = RIVIER[g.k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, w = 5.7 + .35 * Math.sin(i * .37); return [x0 - dz * w, a[1] + dz * ((x0 - a[0]) / dx) + dx * w]; });
export const PLAATS = {
  oever: { naam: 'Wal aan de oever', lijn: wal, hoog: 1, breed: 1.6, cam: [31, 57.5, 15, 28, 11], soorten: ['wilg', 'els'] },
  muur: { naam: 'Muurtje aan zee', lijn: boog(121, -36, 55 * Math.PI / 180, 15, 11, .35), cam: [120, -35.2, 14, 262, 8], wind: 235 * Math.PI / 180, soorten: ['tamarisk', 'tamariskboom', 'filaria'] } };
export function maatlat(lijn) { const S = [0]; for (let i = 1; i < lijn.length; i++) S.push(S[i - 1] + Math.hypot(lijn[i][0] - lijn[i - 1][0], lijn[i][1] - lijn[i - 1][1])); const T = S.at(-1);
  return { T, op(s, d = 0) { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const f = (s - S[i - 1]) / (S[i] - S[i - 1]), a = lijn[i - 1], b = lijn[i], l = S[i] - S[i - 1], dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * f - dz * d, a[1] + (b[1] - a[1]) * f + dx * d]; },
    /* waar ligt een punt: [s, d] */ bij(x, z) { let m = 1e9, r = [0, 0]; for (let i = 1; i < lijn.length; i++) { const [ax, az] = lijn[i - 1], [bx, bz] = lijn[i], l = S[i] - S[i - 1], dx = (bx - ax) / l, dz = (bz - az) / l, t = Math.max(0, Math.min(l, (x - ax) * dx + (z - az) * dz)), q = Math.hypot(x - ax - dx * t, z - az - dz * t); if (q < m) { m = q; r = [S[i - 1] + t, ((z - az) * dx - (x - ax) * dz < 0 ? -1 : 1) * q]; } } return r; } }; }
/* wie waar staat. [soort, s, d, zaad, later geplant (jaren), groeikracht]. Nooit op gelijke afstand: groepjes met gaten ertussen, zodat de plek herkenbaar blijft */
export const PLANTEN = {
  oever: [['wilg', 1.2, .5, 11], ['wilg', 2.9, -.3, 12, 0, .9], ['wilg', 4.1, .7, 13, .5], ['els', 5.7, 1.1, 21], ['wilg', 7.1, -.1, 14, 0, 1.1], ['wilg', 8.5, .6, 15, 0, .8], ['wilg', 11.6, .2, 16], ['els', 12.9, 1.3, 22, 0, .8], ['wilg', 13.8, -.35, 17, .5], ['wilg', 15.4, .55, 18, 0, 1.05], ['wilg', 18.1, .1, 19, 0, .9]],
  muur: [['tamarisk', .5, 1.2, 31], ['filaria', 1.9, 1.5, 41], ['tamarisk', 3.1, 1.1, 32, 0, 1.1], ['tamariskboom', 4.6, 1.75, 51], ['filaria', 5.9, 1.35, 42, 0, 1.2], ['tamarisk', 6.9, 1.2, 33, .5, .9], ['tamarisk', 9.3, 1.3, 34], ['filaria', 10.6, 1.5, 43, 0, .9]] };
