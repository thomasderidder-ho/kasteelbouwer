/* Jaar 1: wanneer je iemand hoort. De regels (ronde/js/gezin.js, klink) zeggen wie wanneer praat, lacht, roept of neuriet; hier wordt gekozen wat daarvan te horen is.
   STEM is de lege plaats voor de opnames: per soort een lijst namen voor man, vrouw en kind. De namen moeten bestaan in kern/js/geluid.js (KLANK). Een lege lijst = stilte, niets breekt.
   ver = tot hoeveel meter van de camera, tussen = minstens zoveel seconden tussen twee van dezelfde soort, v = sterkte. Afstanden en tussentijden: eigen keuze, op het gehoor bij te stellen. */
import { VROUW, LEEFTIJD } from '../../../ronde/js/gezin.js';
const leeg = () => ({ man: [], vrouw: [], kind: [] });
export const STEM = {
  praat:  { ...leeg(), ver: 22, tussen: 5,  v: .5 },   // twee mensen aan de praat; duur = zolang de een aan het woord is
  vertel: { ...leeg(), ver: 26, tussen: 9,  v: .6 },   // 's avonds: één verteller, de kring luistert
  raad:   { ...leeg(), ver: 26, tussen: 6,  v: .55 },  // op de raad en bij het einde
  spel:   { ...leeg(), ver: 40, tussen: 6,  v: .5 },   // kinderen onder elkaar
  lach:   { ...leeg(), ver: 30, tussen: 14, v: .45 },
  groet:  { ...leeg(), ver: 26, tussen: 12, v: .5 },   // iemand komt geladen thuis
  roep:   { ...leeg(), ver: 60, tussen: 10, v: .7 },   // een bouwwerk is af, de verkenners komen terug
  schrik: { ...leeg(), ver: 60, tussen: 20, v: .8 },   // de storm begint
  neurie: { ...leeg(), ver: 14, tussen: 40, v: .35 },  // alleen aan het werk of met een klusje bij het vuur
};
/* zeg(naam, plek) laat een opname horen. Hoogstens één stem per 0,8 s begint, zodat het nooit een gewirwar wordt; dezelfde opname komt nooit twee keer na elkaar */
export function maakStemmen(zeg, hoogte, kies = Math.random) {
  const vrij = {}, vorige = {}; let los = 0; const gehoord = []; // gehoord: voor tests en de proefpagina
  return { gehoord, stap(R, t, oog) {
    const l = R.samen?.stem; if (!l?.length) return; if (t < los - 30) { los = 0; for (const k in vrij) delete vrij[k]; } // de klok is teruggezet: een nieuw spel
    for (const m of l.splice(0)) { const S = STEM[m.soort]; if (!S || t < los || t < (vrij[m.soort] ?? 0)) continue; const y = Math.max(0, hoogte(m.w.x, m.w.z)) + (m.wie < 12 ? 1.5 : 1.1), ver = Math.hypot(m.w.x - oog.x, y - oog.y, m.w.z - oog.z); if (ver > S.ver) continue;
      const wie = m.wie > 11 ? 'kind' : VROUW[m.wie] ? 'vrouw' : 'man'; los = t + .8; vrij[m.soort] = t + S.tussen; gehoord.push({ t, soort: m.soort, wie: m.wie, stem: wie, ver }); if (gehoord.length > 200) gehoord.shift();
      const L = S[wie].filter(n => S[wie].length < 2 || n !== vorige[m.soort + wie]); if (!L.length) continue; const naam = vorige[m.soort + wie] = L[Math.floor(kies() * L.length)]; zeg(naam, { x: m.w.x, y, z: m.w.z, v: S.v, wie: m.wie, duur: m.duur, leeftijd: LEEFTIJD[m.wie] }); }
  } };
}
