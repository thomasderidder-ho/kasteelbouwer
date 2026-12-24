/* De plekken van de proef. De weide is de goedgekeurde aardverschuiving; de andere zijn dezelfde code met een andere helling en ondergrond.
   Enkel de plaats en de ondergrond staan hier: vorm, uitloop en herstel komen uit regel.js. */
import { maakPlek } from './plek.js';
import { beoordeel, WORTEL } from './regel.js';
import { hoogte } from '../../../ronde/js/land.js';
export const PLEKKEN = {
  weide: { x: -47, z: 118, grond: 'graniet', vast: { hoek: 2.02, lang: 7.4, breed: 6.4, diep: .82, ver: 6.4 } },
  klei: { x: -20, z: 112, grond: 'klei' }, graniet: { x: -98, z: 169, grond: 'graniet' }, leisteen: { x: -47, z: 148, grond: 'leisteen' }, as: { x: -74, z: 100, grond: 'vulkaan' } };
/* elke plek krijgt haar eigen grillen: het zaad volgt uit de plaats */
export function bouwPlek(naam) { const p = PLEKKEN[naam] || PLEKKEN.weide, o = beoordeel(hoogte, p.x, p.z, { grond: p.grond, nat: 1, wortel: WORTEL.gras }); if (p.vast) return { ...maakPlek({ x: p.x, z: p.z, grond: p.grond, vorm: 'plaat', ...p.vast }), oordeel: o };
  if (!o.lang) throw new Error(`${naam}: deze helling schuift niet (veiligheid ${o.fs.toFixed(2)})`); return { ...maakPlek({ ...o, zaad: 1 + (Math.abs(p.x * 7 + p.z * 13) % 97) / 10 }), oordeel: o }; }
