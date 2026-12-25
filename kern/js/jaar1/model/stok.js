/* De maatstok van het kamp: 1,80 m, de afstand tussen twee stijlen. Alle palen worden één of twee stok lang gezaagd, zodat ze later in een ander bouwwerk passen. Enkel beeld. */
import { V } from './bouw.js';
const { plus, min } = V;
export const STOK = 1.8;
/* een geschilde stok rechtop in de grond, met een inkeping per kwart en een rood touwtje in het midden */
export function maatstok(b, voet, F = true) {
  const top = plus(voet, [.05, STOK, .03]), d = min(top, voet), P = u => plus(voet, d, u); b.kleur(1.6, 1.46, 1.2); b.paal(plus(voet, [0, -.2, 0]), top, .03, .026, { m: F ? 8 : 5, n: 3, krom: 0, laag: 'hout', kop: 'hout' }); if (!F) return;
  for (const u of [.25, .5, .75]) { b.kleur(.42, .34, .26); b.buis([P(u - .004), P(u + .004)], .0305, { m: 8, laag: 'hout' }); } b.kleur(1.1, .42, .3); b.winding(P(.53), d, .033, { n: 4, d: .006, br: .011, schuin: .1 });
}
