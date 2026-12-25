/* Het verloop van de proef met het pad: alles volgt uit één klok (seconden) */
import { klem, zacht, DUUR } from './plek.js';
export const T = { val: 8, ligt: 19.5, plank: 24, brug: 37.5, dek: 38.4, later: 57, einde: 65 };
export const DELEN = [
  { k: 'water', cam: [-.5, .3, 8.2, -.7, .3], t: 0, naam: 'Water op het pad', tekst: 'Het regent al dagen. Het water uit de laagte loopt over het pad. Een kind merkt het en wijst.' },
  { k: 'val', cam: [.2, .42, 7.6, 0, .4], t: T.val, naam: 'Wegspoelen', tekst: 'Het water vreet aan de lage kant een trede uit. Die kruipt door het pad heen, en dan kalven de oevers af. In het echt duurt dat minuten tot uren.' },
  { k: 'ligt', cam: [.5, .36, 8.4], t: T.ligt, naam: 'Zo blijft het', tekst: 'Het pad is onderbroken. Wie het niet zag gebeuren, staat hier plots voor een geul.' },
  { k: 'plank', cam: [-.32, .3, 8, 0, .2], t: T.plank, naam: 'Een loopplank', tekst: 'Eerst iets dat meteen werkt: een halve stam op vier platte stenen.' },
  { k: 'brug', cam: [.45, .34, 6.6, 0, .1], t: T.brug, naam: 'Een brugje', tekst: 'Weken later komt er een tweede stam naast, met een dek van halve palen en een leuning. De eerste plank blijft erin zitten.' },
  { k: 'later', cam: [-.3, .36, 10], t: T.later + 1, van: T.later, naam: 'Een jaar later', tekst: 'Er groeit weer gras op de oevers. De geul en het brugje blijven: zo krijgt een plek haar verhaal.' }];
/* tijdsprongen: het beeld gaat even dicht */
const SPRONG = [[T.plank, 'De volgende dag'], [T.brug, 'Enkele weken later'], [T.later, 'Een jaar later']];
export const sluier = t => { const s = SPRONG.find(([u]) => Math.abs(t - u) < 1); return s ? { dicht: 1 - zacht(.35, 1, Math.abs(t - s[0])), tekst: s[1] } : null; };
/* hoeveel water er loopt: de vloed komt op, zakt na de bui, en later loopt er nog een straaltje */
export const water = t => t < T.plank ? zacht(-3, 6, t) * (.55 + .45 * zacht(5, 10, t)) * (1 - .62 * zacht(17, 23, t)) : t < T.brug ? .36 : t < T.later ? .26 : .34;
export const helder = t => t < T.plank ? .12 * zacht(18, 23, t) : t < T.brug ? .45 : .85;
export const grondStand = t => ({ nat: t < T.brug ? zacht(-2, 5, t) : .5, uit: klem((t - T.val) / DUUR), plank: 0, oud: t < T.brug ? 0 : t < T.later ? .25 : 1 });
