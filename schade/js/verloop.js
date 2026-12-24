/* Het verloop van de proef als functie van één klok (seconden). Zuiver rekenwerk: terugspoelen kan altijd. */
import { klem, meng, zacht } from '../../kern/js/jaar1/model/bouw.js';
import { FPS, DUW, DOOR, BEELDEN, NR, KLAP, BAAN } from './baan.js';
/* val = de eerste steentjes rollen; een echte stapelmuur geeft lang op voorhand mee en gaat dan in enkele tellen, eerst het midden, dan de zijkanten (Mundell 2009, Camera 2014) */
export const T = { val: 9, ligt: 20.5, werk: 24, af: 47.5, later: 50.5, einde: 54.5 };
export const DELEN = [
  { k: 'teken', cam: [-1.12, .17, 7.2, .2, 1.1], t: 0, naam: 'Overhellen', tekst: 'De winter was nat. Achter de muur staat water en de muur helt over. Een kind dat voorbijkomt, merkt het als eerste.' },
  { k: 'val', cam: [-.72, .24, 9.8, -.7, 1.9], t: T.val, naam: 'Inzakken', tekst: 'Eerst rollen er steentjes. Dan kantelt het midden, en de zijkanten volgen. Dat duurt ongeveer tien seconden.' },
  { k: 'ligt', cam: [.25, .3, 9], t: T.ligt, naam: 'Zo blijft het', tekst: 'Alles blijft liggen waar het viel. Wie het niet zag gebeuren, vindt het later zo terug.' },
  { k: 'werk', cam: [1.05, .3, 7.6], t: T.werk, naam: 'Herstellen', tekst: 'Twee mensen stapelen dezelfde stenen terug. De derde graaft een geul, zodat het water voortaan rond de muur loopt.' },
  { k: 'later', cam: [.35, .42, 12.5], t: T.later + 2.4, van: T.af, naam: 'Een jaar later', tekst: 'Het gras groeit terug. De herstelde plek en de geul blijven zichtbaar.' }];
export const lees = async (tekst = BAAN) => { const b = Uint8Array.from(atob(tekst), c => c.charCodeAt(0)), D = new Int16Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), n = NR.length, F = BEELDEN; for (let k = 0; k < 7 * n; k++) for (let f = 1; f < F; f++) D[k * F + f] += D[k * F + f - 1];
  return (i, t) => { const u = klem(t * FPS, 0, F - 1.001), f = u | 0, e = u - f, L = k => { const o = (k * n + i) * F + f; return D[o] + (D[o + 1] - D[o]) * e; }, q = [L(3), L(4), L(5), L(6)], l = Math.hypot(...q) || 1; return [[L(0) / 2000, L(1) / 2000, L(2) / 2000], q.map(v => v / l)]; }; };
export const baanT = t => klem(t - T.val, 0, (BEELDEN - 1) / FPS);
export const grondStand = t => ({ duw: 1, door: zacht(DUW + .4, DUW + DOOR + 1, t - T.val), werk: zacht(T.werk + .5, T.werk + 13, t), oud: zacht(T.af + .6, T.later + 2, t) });
export { NR, KLAP, DUW, klem, meng, zacht };
