// Wat belangrijk is (eten, water, onderdak, vuur), of een vraag waar het seizoen op wacht: een grote tekstballon bij wie het zegt. Hoogstens één tegelijk.
// Ze blijft staan tot de speler iets kiest, en ze blijft in beeld als de spreker dat niet is: de staart wijst dan naar hem.
import { maakBallon } from './ballon.js';
import { wieTeken } from './spraak.js';
export function maakBelang(scherm) {
  const el = document.createElement('div'); el.id = 'belang'; el.hidden = true; el.setAttribute('role', 'status'); const wie = document.createElement('small'), zin = document.createElement('p'), rij = document.createElement('div'); el.append(wie, zin, rij); document.body.append(el); const plaats = maakBallon(el); let nu = null;
  return { get nu() { return nu; }, stap(o, uit) { // o = { wie, tekst, roept, knoppen: [[woord, doe]] }
    if (o !== nu) { nu = o; if (o) { wie.replaceChildren(wieTeken(o.wie), o.wie); zin.textContent = o.tekst; rij.replaceChildren(...(o.knoppen || []).map(([woord, doe], i) => { const b = document.createElement('button'); b.textContent = woord; if (!i && o.id !== 'vraag') b.className = 'eerst' /* bij een vraag is geen antwoord het juiste */; b.onclick = doe; return b; })); } } el.hidden = !o || uit; if (!el.hidden) plaats(scherm(o.roept)); } };
}
