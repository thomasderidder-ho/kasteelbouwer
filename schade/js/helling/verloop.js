/* Proef aardverschuiving: de tijdlijn. In het echt gaat de scheur dagen vooraf open; het schuiven zelf duurt seconden. */
import { zacht, klem, meng, S0, SMAX, RIJ } from './plek.js';
export const T = { val: 10, ligt: 17.5, werk: 22, af: 47, later: 48, einde: 57 };
export const DELEN = [
  { k: 'scheur', cam: [.6, .3, 8.5, 1, -5], t: 0, naam: 'Een scheur', tekst: 'Na dagen regen is de grond verzadigd. Bovenaan de steile weide gaat een scheur open. Een kind ziet ze en waarschuwt.' },
  { k: 'val', cam: [.5, .26, 19, 0, .4], t: T.val, naam: 'Schuiven', tekst: 'De natte laag komt los en schuift weg over de vastere grond eronder. Dat duurt zes seconden. De zoden drijven mee en breken uit elkaar.' },
  { k: 'ligt', cam: [-.35, .34, 18, 0, .6], t: T.ligt, naam: 'Zo blijft het', tekst: 'Een kale plek bovenaan, een tong van aarde en zoden onderaan. Wie het niet zag gebeuren, vindt dit later.' },
  { k: 'werk', cam: [-.62, .32, 12, 0, .3], t: T.werk, naam: 'Vastzetten', tekst: 'Voor het blad uitkomt, groeien afgesneden wilgentakken gewoon verder. Van onder naar boven duwen bewoners wilgenstaken in de grond en vlechten er takken tussen. De rijen houden de aarde vast.' },
  { k: 'later', cam: [-.4, .36, 16, 0, .4], t: T.later + 1, van: T.later, naam: 'Een jaar later', tekst: 'De staken zijn uitgelopen tot jonge struiken. In de losse aarde onderaan groeit het gras het hoogst.' }];
const SPRONG = [[T.werk, 'In het vroege voorjaar'], [T.later, 'Een jaar later']];
export const sluier = t => { const s = SPRONG.find(([u]) => Math.abs(t - u) < 1); return s ? { dicht: 1 - zacht(.35, 1, Math.abs(t - s[0])), tekst: s[1] } : null; };
/* hoe ver de voet geschoven is (0 tot 1): eerst kruipen, dan versnellen, en uitlopen */
export const uit = t => { const kruip = S0 / SMAX * zacht(-1, 8.5, t), u = klem((t - T.val) / 6.4), v = u < .42 ? u * u / .42 : 1 - (1 - u) ** 2 / .58; return meng(kruip, 1, v); };
export const grondStand = t => ({ nat: 1 - zacht(T.ligt, T.werk, t), uit: uit(t), rij: klem((t - T.werk - 1) / 24), oud: t < T.later ? 0 : 1 });
