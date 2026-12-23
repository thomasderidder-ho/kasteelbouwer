/* Staat via de importmap in de plaats van kern/js/plantdata.js: haalt de vaste planten van de proefhelling weg en legt er plekken klaar.
   Een plek is een plaats waar iets kan groeien. Welke soort er staat en hoe groot ze is, beslist helling.js telkens opnieuw. */
import { pakPlanten as echt } from 'kern/plantdata.js';
import { h2 } from 'kern/land.js';
import { inWei, inHak, hakVak, inStrook } from './geheugen.js';
/* voorlopige soort per laag (volgnummer in planten.js) en rooster in meter */
const LAAG = [{ laag: 'boom', s: 14, stap: 4.3, g: 0 }, { laag: 'heester', s: 41, stap: 1.75, g: 1 }, { laag: 'kruid', s: 41, stap: 1.05, g: 2 }];
export const plekken = [];
export async function pakPlanten(dicht) { const D = await echt(dicht); if (!D) return D; D.P = D.P.filter(p => inWei(p.x, p.z) < 0 && inHak(p.x, p.z) < 0 && !inStrook(p.x, p.z)); let n = 0; const R = () => h2(n++, 431);
  const zet = (laag, s, g, x, z, vak) => { plekken.push({ laag, i: D.P.length, x, z, vak, r: R(), e: R(), v: R(), m: R() }); D.P.push({ s, x, y: 0, z, d: R() * 6.283, sx: 1, sy: 1, l: 1 + (.32 * R() - .16) * (g ? 1.4 : 1), g: 2, m: 1 }); };   // g: 2, want de schaduw op de grond rekent helling.js zelf
  for (const L of LAAG) { const st = L.stap * (dicht || L.laag === 'boom' ? 1 : 1.3); for (let z = 17; z < 92; z += st) for (let x = -190; x < -111; x += st) { const X = x + (R() - .5) * st * .85, Z = z + (R() - .5) * st * .85; if (inWei(X, Z) > 0 || inStrook(X, Z)) zet(L.laag, L.s, L.g, X, Z, -1); else if (inHak(X, Z) > (L.laag === 'boom' ? 1.4 : .3)) zet(L.laag, L.s, L.g, X, Z, hakVak(X)); } }
  for (let z = 71; z < 86; z += 4.1) for (let x = -163; x < -121; x += 4.2) { const X = x + (R() - .5) * 1.4 + (z / 4.1 % 2 | 0) * 1.6, Z = z + (R() - .5) * 1.4; if (inHak(X, Z) < .8) continue; const a = R() * 6.283; for (let k = 0; k < 3; k++) { zet('stronk', (x + k & 1) ? 23 : 24, 0, X + .5 * Math.cos(a + k * 2.1), Z + .5 * Math.sin(a + k * 2.1), hakVak(X)); const q = plekken[plekken.length - 1]; q.nr = k; if (!k) q.stam = [X, Z]; } }   // kapbos: drie stammen uit één stronk
  return D; }
