/* Jaar 1: een teken boven het hoofd van wie klaar is met zijn werk (vraag van Thomas, 24-12). Hamer met plus = helpt mee, bundel = haalt klein materiaal, zz = rust uit.
   De regel zelf staat in ronde/js/meehelp.js (doetVrij). Het teken komt enkel als er iets verandert, een paar tellen, en hoogstens twee tegelijk: zo zie je wat er gebeurt zonder een zwerm tekens. */
import { doetVrij } from '../../../ronde/js/jaar.js';
import { hoogte } from '../../../ronde/js/land.js';
const I = { mee: '<path d="M4 8.500 9 3.500l4 2-1.500 1.500L19 14.500 16.500 17 9 9.500 7.500 11zM18 3v6M15 6h6"/>', klein: '<path d="M5 20 9 4M9.500 20.500 11.500 3M14 20.500 14 3.500M18.500 20 16.500 4M6 13h12.500"/>', rust: '<path d="M4 12h7l-7 8h7M13 4h6l-6 7h6"/>' }, UITLEG = { mee: 'Klaar met zijn werk, helpt nu mee', klein: 'Klaar met zijn werk, haalt klein materiaal', rust: 'Klaar met zijn werk, rust uit' };
const DUUR = 4.5, WACHT = 6, SAMEN = 2, VER = 75;
export function maakVrijteken({ beeld, tik, host = document.body }) {
  const laag = document.createElement('div'); laag.className = 'vt-laag'; host.append(laag); const was = new Map(); let rij = [], aan = [], t = 0, jaar = null;
  const plek = w => beeld.kop?.(w) ? beeld.scherm(...beeld.kop(w)) : beeld.scherm(w.x, hoogte(w.x, w.z) + 1.9, w.z), inBeeld = s => s.voor && s.d < VER && s.x > 20 && s.x < innerWidth - 20 && s.y > 70 && s.y < innerHeight - 90;
  const weg = q => { q.e.remove(); aan = aan.filter(a => a !== q); };
  function toon(w, wat) { const e = document.createElement('button'); e.className = 'vt vt-' + wat; e.title = UITLEG[wat]; e.setAttribute('aria-label', UITLEG[wat]); e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${I[wat]}</svg>`; laag.append(e); const q = { w, wat, e, t: DUUR }; e.onclick = () => { weg(q); tik(w); }; aan.push(q); }
  function stap(R, dt) {
    if (R.fase !== 'uitvoeren' || beeld.film || jaar !== R) { for (const q of aan) q.e.remove(); aan = []; rij = []; was.clear(); jaar = R; if (R.fase !== 'uitvoeren' || beeld.film) return; for (const w of R.wie) was.set(w, doetVrij(R, w)?.wat); }
    const volg = beeld.K.volg; if ((t -= dt) < 0) { t = .3; for (const w of R.wie) { const wat = doetVrij(R, w)?.wat; if (wat === was.get(w)) continue; was.set(w, wat); rij = rij.filter(q => q.w !== w); for (const q of aan) if (q.w === w) weg(q); if (wat) rij.push({ w, wat, t: WACHT }); } }
    for (const q of rij) q.t -= dt; rij = rij.filter(q => q.t > 0);
    while (aan.length < SAMEN) { const i = rij.findIndex(q => (!volg || volg === q.w) && inBeeld(plek(q.w))); if (i < 0) break; const [q] = rij.splice(i, 1); toon(q.w, q.wat); }
    for (const q of [...aan]) { if ((q.t -= dt) < 0) { weg(q); continue; } const s = plek(q.w); q.e.hidden = !inBeeld(s); q.e.style.opacity = Math.min(1, q.t / .4, (DUUR - q.t) / .25 + .05).toFixed(2); q.e.style.transform = `translate(${s.x.toFixed(1)}px,${(s.y - 8).toFixed(1)}px) translate(-50%,-100%)`; }
  }
  return { stap, get aan() { return aan; } };
}
