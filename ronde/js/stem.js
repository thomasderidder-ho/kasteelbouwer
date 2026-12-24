// Stemmen: het ogenblik waarop iemand te horen is. Zuivere regels, zonder geluid. Overgenomen uit gezin.js (threads bewoners en stemmen), zonder het gezinsgedrag.
// R.samen.stem = [{ soort, wie, w, duur }]: wie geluid maakt, leest de lijst en maakt ze leeg (kern/js/jaar1/stemmen.js). Deze regels veranderen niets aan wat iemand doet:
// ze hebben hun eigen toeval, dus een spel verloopt met en zonder stemmen gelijk.
import { toeval } from './land.js';
import { samen } from './samen.js';
const ver = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function klink(R, soort, w, duur = 2) { const l = samen(R).stem ||= [], i = R.wie.indexOf(w); if (!w || w.uit || l.length > 12) return; l.push({ soort, wie: i >= 0 ? i : 12 + R.kinderen.indexOf(w), w, duur }); }
export function stemmen(R, e) { // e = seconden op de klok van de kijker
  const S = samen(R), V = S.stemmen ||= { r: toeval(R.zaad * 31 + 9), neurie: 20, sprak: new Set(), klaar: null, fase: R.fase }, avond = R.fase === 'avond';
  for (const w of [...R.wie, ...R.kinderen]) {
    const p = w.praat > 0 && !w.uit, was = V.sprak.has(w);
    if (p && !was) klink(R, R.kinderen.includes(w) && !w.zit && !w.praatje ? 'spel' : avond && S.plan?.modus === 'al' ? 'vertel' : ['raad', 'einde'].includes(R.fase) ? 'raad' : 'praat', w, w.praatje ? w.praatje.half : 4);
    if (!p && was && w.zit && V.r() < .16) { const l = [...R.wie, ...R.kinderen].filter(q => q !== w && q.zit && !q.uit && q.bezig !== 'dutten' && q.rol !== 'ziek' && ver(q, w) < 5); if (l.length > 1) klink(R, 'lach', l[Math.floor(V.r() * l.length)], 1.5); }
    if (p) V.sprak.add(w); else V.sprak.delete(w);
  }
  if ((V.neurie -= e) < 0) { V.neurie = 35 + V.r() * 40; const l = R.wie.filter(w => !w.uit && w.rol !== 'ziek' && !w.praat && !w.praatje && (w.zit && ['kleren', 'snijden', 'vlechten'].includes(w.bezig) || w.stil && w.doet === 'bukken')); if (l.length) klink(R, 'neurie', l[Math.floor(V.r() * l.length)], 7); }
  /* een bouwwerk is af, de verkenners komen thuis, de storm breekt los: wie het dichtst staat, roept */
  const bij = (q, soort) => { const w = R.wie.filter(w => !w.uit && w.rol !== 'ziek').sort((a, b) => ver(a, q) - ver(b, q))[0]; if (w && ver(w, q) < 24) klink(R, soort, w, 1.2); };
  const klaar = R.plannen.filter(p => p.klaar != null && !p.vernield), n = klaar.length; if (V.klaar != null && n > V.klaar && R.fase === 'uitvoeren') { const v = klaar.at(-1).vorm; bij(v.punten ? { x: v.punten[0][0], z: v.punten[0][1] } : v, 'roep'); } V.klaar = n;
  const T = R.tocht?.fase === 'terug' ? R.tocht : null, kop = R.wie[11]; if (T && V.tocht !== T && R.vuur && !kop.uit && ver(kop, R.vuur) < 24) { V.tocht = T; klink(R, 'roep', kop, 1.2); }
  if (R.fase !== V.fase) { if (R.fase === 'storm' && R.vuur) bij(R.vuur, 'schrik'); V.fase = R.fase; }
}
