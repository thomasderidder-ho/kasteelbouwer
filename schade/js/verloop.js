/* Het verloop van de proef als functie van één klok (seconden). Zuiver rekenwerk: terugspoelen kan altijd. */
import { klem, meng, zacht } from '../../kern/js/jaar1/model/bouw.js';
import { FPS, DUW, DOOR, BEELDEN, NR, KLAP, BAAN } from './baan.js';
export const T = { duw: 1.2, val: 1.2 + DUW, ligt: 1.2 + DUW + 5.5, werk: 16.5, af: 40, later: 43, einde: 47 };
export const DELEN = [
  { k: 'heel', cam: [-.62, .24, 9.6], t: 0, naam: 'Heel', tekst: 'Een muurtje op een helling, 28 meter van het kamp. Erboven ligt een dikke laag grond.' },
  { k: 'teken', cam: [-1.15, .18, 6.2], t: 5.4, van: T.duw, naam: 'Voorteken', tekst: 'Na een natte winter zakt de grond. Boven de muur komt een scheur en de muur krijgt een buik. Dit is het moment om iets te doen.' },
  { k: 'val', cam: [-.45, .2, 8.6], t: T.val - .4, van: T.val - .15, naam: 'Instorten', tekst: 'De buik is te groot. De stenen in het midden verliezen hun steun, de rest volgt en de grond schuift erachteraan.' },
  { k: 'ligt', cam: [.25, .3, 9], t: T.ligt + 1.2, van: T.ligt, naam: 'Zo blijft het', tekst: 'Alles blijft liggen waar het viel, ook in het volgende seizoen. Elke steen is nog bruikbaar.' },
  { k: 'werk', cam: [1.05, .3, 7.6], t: T.werk, van: T.werk, naam: 'Herstellen', tekst: 'Twee mensen stapelen dezelfde stenen terug. De derde graaft een geul, zodat het water voortaan rond de muur loopt.' },
  { k: 'later', cam: [.35, .42, 12.5], t: T.later + 2.4, van: T.af, naam: 'Een jaar later', tekst: 'Het gras groeit terug. De herstelde plek en de geul blijven zichtbaar.' }];
export const lees = async (tekst = BAAN) => { const b = Uint8Array.from(atob(tekst), c => c.charCodeAt(0)), D = new Int16Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), n = NR.length, F = BEELDEN; for (let k = 0; k < 7 * n; k++) for (let f = 1; f < F; f++) D[k * F + f] += D[k * F + f - 1];
  return (i, t) => { const u = klem(t * FPS, 0, F - 1.001), f = u | 0, e = u - f, L = k => { const o = (k * n + i) * F + f; return D[o] + (D[o + 1] - D[o]) * e; }, q = [L(3), L(4), L(5), L(6)], l = Math.hypot(...q) || 1; return [[L(0) / 2000, L(1) / 2000, L(2) / 2000], q.map(v => v / l)]; }; };
export const baanT = t => klem(t - T.duw, 0, (BEELDEN - 1) / FPS);
export const grondStand = t => ({ duw: klem((t - T.duw) / DUW) * .4 + .6 * zacht(0, DUW, t - T.duw), door: zacht(DUW - .35, DUW + DOOR, t - T.duw), werk: zacht(T.werk + .5, T.werk + 10, t), oud: zacht(T.af + .6, T.later + 2, t) });
export { NR, KLAP, DUW, klem, meng, zacht };
