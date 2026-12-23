/* Proefpagina, tafereel "Kledij": de twaalf bewoners en de vijf kinderen van jaar 1 naast elkaar, terwijl het jaar voorbijgaat. In het spel beslist het echte seizoen, het weer en het werk (kledij.js). */
import { figuur, gangMens } from './figuur.js';
import { maakLevend } from '../jaar1/levend.js';
import { maakKleerkast, warmte } from './kledij.js';
export const SEIZOENEN = ['Grastijd', 'Oogsttijd', 'Droge tijd', 'Zaaitijd', 'Wintertijd', 'Bloeitijd'];
const ROL = [['visser', 34, 0], ['visser', 31, 1], ['visser', 58, 0], ['herder', 41, 0], ['herder', 37, 1], ['boer', 22, 1], ['bouwer', 45, 0], ['stapelaar', 39, 1], ['houthakker', 27, 0], ['drager', 33, 1], ['verkenner', 26, 0], ['verkenner', 24, 1]], KIND = [8, 9, 11, 6, 10];
export function maakKleren(Fi) {
  let t = 0; const zet = (f, k, n, rij) => { const a = (k - (n - 1) / 2) * (rij ? .2 : .17), r = rij ? 5.4 : 6.6; return { f, kast: maakKleerkast(f), gang: maakLevend(() => 0, gangMens(f)), x: Math.sin(a) * r, z: Math.cos(a) * r - 6, a: Math.PI / 2 - a * .6 }; };
  const wie = [...ROL.map(([rol, leeftijd, vrouw], i) => zet(figuur({ rol, leeftijd, vrouw }, i + 3), i, 12, 0)), ...KIND.map((leeftijd, i) => zet(figuur({ rol: 'kind', leeftijd }, i + 52), i, 5, 1))];
  return { sz: 0, stap(dt) { t += dt; this.sz = (this.sz + dt / 9) % 6; const T = warmte(Math.floor(this.sz), this.sz % 1); for (const w of wie) { const st = w.gang.stap({ x: w.x, z: w.z, a: w.a }, dt), f = w.kast(T, {}, dt * 5); Fi.teken(f, { gang: st, dist: 1, t: t + f.id * 1.7, werk: 'staan', meng: 1 }); } } }; }
