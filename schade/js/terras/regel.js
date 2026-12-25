/* Terrassen op een helling: wanneer hebben ze zin, hoe breed en hoe hoog? Zuiver rekenwerk, dus op elk toestel dezelfde uitkomst.
   Gelezen bij de FAO (handleiding terrassen, ad083e07): met de hand gemaakte terrassen passen op 7 tot 25 graden en zijn 2,5 tot 5 m breed; men begint onderaan als men de teelaarde wil bewaren; een man verzet 3 tot 4 m3 per dag.
   Keuze van de maker: een muurtje wordt hoogstens 1,1 m hoog (zoals de goedgekeurde terrasmuurtjes langs de paden) en 45 cm dik. */
import { ONDERGROND, lees } from '../helling/regel.js';
const RAD = Math.PI / 180, klem = (v, a, b) => v < a ? a : v > b ? b : v;
export const HOOGST = 1.1, DIK = .45, VOET = 1.55;
/* h(x, z) = hoogte van het land; geeft staat: 'vlak' (gewoon omspitten), 'terras' of 'steil' (laat er bos of weide), 'grillig' */
export function terrassen(h, x, z, { grond, lang = 9, aantal = 2, breed = 3.4 }) {
  const L = lees(h, x, z, 5), t = Math.tan(L.helling * RAD), uit = { x, z, hoek: L.hoek, helling: L.helling, grond, lang, aantal }; if (L.helling < 7) return { ...uit, staat: 'vlak' };
  const W = klem(Math.min(breed, HOOGST / t), 0, 5); if (L.helling > 25 || W < 2.3) return { ...uit, staat: 'steil' };
  /* te grillig (een geul, een klif, een bult): een recht muurtje zou er ergens veel te hoog worden */
  { const c = Math.cos(L.hoek), s = Math.sin(L.hoek), op = (a, b) => h(x + a * c + b * s, z - a * s + b * c); for (let a = -lang / 2; a <= lang / 2; a += 1) for (let i = 0; i < aantal * 2; i++) { const b = (i / 2 + .25 - aantal / 2) * W, val = op(a, b - W / 2) - op(a, b + W / 2); if (val > HOOGST * 1.3 || val < .25 * W * t || Math.abs(op(a + 1, b) - op(a - 1, b)) > .75) return { ...uit, staat: 'grillig' }; } }
  /* de helft van de breedte wordt afgegraven, de andere helft daarmee opgehoogd: er moet geen aarde bij of weg */
  const hoog = W * t, aarde = aantal * lang * W * hoog / 8, steen = lang * DIK * (hoog / 2 + (aantal - 1) * hoog + aantal * .25), uitGrond = aarde * (ONDERGROND[grond]?.steen ?? .1) * 1.4;
  return { ...uit, staat: 'terras', breed: W, hoog, aarde, steen, dagen: Math.round(aarde / 3.5 + steen / .4 /* gelezen: een muur vordert 0,8 tot 0,9 m2 zicht per man per dag */), wand: (ONDERGROND[grond]?.steen ?? 0) < .06 ? 'hout' : 'steen', uitGrond }; }
