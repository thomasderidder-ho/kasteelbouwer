/* Terrassen op een helling: wanneer hebben ze zin, hoe breed en hoe hoog? Zuiver rekenwerk, dus op elk toestel dezelfde uitkomst.
   Gelezen bij de FAO (handleiding terrassen, ad083e07): met de hand gemaakte terrassen passen op 7 tot 25 graden en zijn 2,5 tot 5 m breed; men begint onderaan als men de teelaarde wil bewaren; een man verzet 3 tot 4 m3 per dag.
   Keuze van de maker: een muurtje wordt hoogstens 1,1 m hoog (zoals de goedgekeurde terrasmuurtjes langs de paden) en 45 cm dik. */
import { ONDERGROND, lees } from '../helling/regel.js';
const RAD = Math.PI / 180, klem = (v, a, b) => v < a ? a : v > b ? b : v;
export const HOOGST = 1.1, DIK = .45, VOET = 1.55;
/* hoe ver een muurtje kan doorlopen: volg vanuit het midden de hoogtelijn naar links en rechts, tot het land te vlak, te steil of te grillig wordt of de lijn te ver afbuigt */
function volg(h, x, z, kant, W, aantal, ver) { const y0 = h(x, z), r = 1.6; let X = x, Z = z, a0 = null, uit = [[x, z]]; const af = (X, Z) => { const gx = (h(X + r, Z) - h(X - r, Z)) / (2 * r), gz = (h(X, Z + r) - h(X, Z - r)) / (2 * r), g = Math.hypot(gx, gz) || 1e-6; return [-gx / g, -gz / g, g]; };
  for (let n = 0; n < ver; n++) { let [dx, dz, g] = af(X, Z); a0 ??= [dx, dz]; if (dx * a0[0] + dz * a0[1] < .82) break; for (let i = 0; i < aantal * 2; i++) { const b = (i / 2 + .25 - aantal / 2) * W, val = h(X + dx * (b - W / 2), Z + dz * (b - W / 2)) - h(X + dx * (b + W / 2), Z + dz * (b + W / 2)); if (val > HOOGST * 1.3 || val < .25 * W * Math.tan(7 * RAD)) return uit; } if (n) uit.push([X, Z]); X += dz * kant; Z -= dx * kant; for (let k = 0; k < 3; k++) { [dx, dz, g] = af(X, Z); const e = klem((h(X, Z) - y0) / Math.max(.08, g), -.6, .6); X += dx * e; Z += dz * e; } }
  return uit; }
export const KORTST = 6, LANGST = 20;
/* h(x, z) = hoogte van het land; geeft staat: 'vlak' (gewoon omspitten), 'terras', 'steil' (laat er bos of weide), 'grillig'. lang = de langste muur die men wil; is er minder plaats, dan wordt hij korter */
export function terrassen(h, x, z, { grond, lang = LANGST, aantal = 2, breed = 3.4 }) {
  let L = lees(h, x, z, 5); const uit = { x, z, hoek: L.hoek, helling: L.helling, grond, aantal }; if (L.helling < 7) return { ...uit, staat: 'vlak' };
  let t = Math.tan(L.helling * RAD), W = klem(Math.min(breed, HOOGST / t), 0, 5); if (L.helling > 25 || W < 2.3) return { ...uit, staat: 'steil' };
  /* links en rechts even ver als het kan; het midden schuift mee naar het midden van de lijn */
  const A = volg(h, x, z, 1, W, aantal, lang), C = volg(h, x, z, -1, W, aantal, lang), lijn = [...A.slice(1).reverse(), ...C], k = A.length - 1, van = Math.max(0, Math.min(k - Math.floor(lang / 2), lijn.length - 1 - Math.floor(lang))), stuk = lijn.slice(van, van + Math.floor(lang) + 1); lang = Math.min(lang, stuk.length - 1); if (lang < KORTST) return { ...uit, staat: 'grillig' };
  { const [p, q] = [stuk[0], stuk.at(-1)], m = stuk[stuk.length >> 1], hoek0 = Math.atan2(p[1] - q[1], -(p[0] - q[0])), beter = Math.cos(hoek0 - L.hoek) > 0 ? hoek0 : hoek0 + Math.PI; [x, z] = m; const M = lees(h, x, z, 5); t = Math.tan(klem(M.helling, 7, 25) * RAD); W = klem(Math.min(breed, HOOGST / t), 2.3, 5); L = { ...M, hoek: beter }; }
  /* de helft van de breedte wordt afgegraven, de andere helft daarmee opgehoogd: er moet geen aarde bij of weg */
  const hoog = W * t, aarde = aantal * lang * W * hoog / 8, steen = lang * DIK * (hoog / 2 + (aantal - 1) * hoog + aantal * .25), uitGrond = aarde * (ONDERGROND[grond]?.steen ?? .1) * 1.4;
  /* een trap om de 7 m: dan loopt niemand meer dan een paar stappen om */
  return { ...uit, x, z, hoek: L.hoek, helling: L.helling, lang, staat: 'terras', breed: W, hoog, trappen: Math.max(1, Math.round(lang / 7)), aarde, steen, dagen: Math.round(aarde / 3.5 + steen / .4 /* gelezen: een muur vordert 0,8 tot 0,9 m2 zicht per man per dag */), wand: (ONDERGROND[grond]?.steen ?? 0) < .06 ? 'hout' : 'steen', uitGrond }; }
