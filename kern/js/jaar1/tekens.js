/* Jaar 1: vaste tekens in de wereld. Water, vuur en voorraad staan er altijd, net als wat de verkenners al vonden. Ze roepen niet en veranderen niet van vorm:
   een vierkantje met een tekening, met de punt naar de plek. (Rond met ? of ! is van een bewoner die iets vraagt.)
   Water heeft als enige een naam en blijft tijdens het plannen aan de rand van het beeld staan als het erbuiten ligt. */
import * as Q from '../../../ronde/js/jaar.js';
import { hoogte, BRONNEN, DIEP } from '../../../ronde/js/land.js';
import { VINDEN } from '../../../ronde/js/vinden.js';
const T = { water: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>', vuur: '<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 1-10z"/>', hout: '<path d="M3 17h18M3 12h18M6 7h12" class="lijn dik"/>', eten: '<path d="M5 3v18M19 3v18M5 8h14M5 13h14M5 18h14" class="lijn"/>',
  bos: '<path d="M12 2l6 9h-3l4 6h-6v4h-2v-4H5l4-6H6z"/>', riet: '<path d="M8 21C8 14 7 9 5 4M12 21V3M16 21c0-7 1-12 3-17" class="lijn"/>', steen: '<path d="M3 18l3-8 6-4 6 3 3 9z"/>', leem: '<path d="M4 17c0-5 4-8 8-8s8 3 8 8zM9 6h6" class="lijn"/>', boom: '<path d="M12 21v-7M12 14c-5 0-7-2.500-7-5s3-6 7-6 7 3 7 6-2 5-7 5z" class="lijn"/>', vis: '<path d="M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8z"/>', plek: '<path d="M4 12l8-7 8 7v8H4z"/>', grot: '<path d="M3 20c0-9 4-15 9-15s9 6 9 15h-5c0-5-1-8-4-8s-4 3-4 8z"/>' };
export function maakTekens({ beeld, naar, host = document.body }) {
  const laag = document.createElement('div'), E = new Map(); laag.className = 'tk-laag'; host.append(laag); let L = [], t = 0;
  const stapels = R => { const u = []; for (const b of R.extra) if (b.stapel && b.rest > 0) { const g = u.find(q => Math.hypot(q.x - b.x, q.z - b.z) < 9); g ? (g.n++, g.namen.push(b.naam)) : u.push({ x: b.x, z: b.z, n: 1, namen: [b.naam] }); } return u; };
  /* welke tekens er zijn; een paar keer per seconde is genoeg */
  function lijst(R) { const l = []; if (!R.boom || !R.handen) return l; const w = R.bron ?? Q.waterBron(R), kuil = R.plannen.find(p => p.soort === 'kuil' && p.klaar != null && !p.vernield), m = Math.max(5, Math.round(w.d / 5) * 5), peil = kuil ? Q.kuilPeil(R) : 1;
    l.push({ id: 'water', t: 'water', x: w.id === 'kuil' ? kuil.vorm.x : w.x, z: w.id === 'kuil' ? kuil.vorm.z : w.z, naam: `Water, ${m} m`, uitleg: `Hier halen we water: ${w.id === 'kuil' ? 'de waterkuil' : BRONNEN[2].naam}`, vast: true });
    if (kuil && w.id !== 'kuil') l.push({ id: 'kuil', t: 'water', x: kuil.vorm.x, z: kuil.vorm.z, naam: 'Waterkuil: leeg', uitleg: 'De waterkuil is leeg', dof: true }); else if (kuil && peil < .4) l[0].naam = `Water, ${m} m, bijna op`;
    l.push({ id: 'vuur', t: 'vuur', x: R.vuur.x, z: R.vuur.z, naam: 'Vuur', kamp: true }); const rek = R.plannen.find(p => p.soort === 'rek' && p.klaar != null && !p.vernield); if (rek) l.push({ id: 'rek', t: 'eten', x: rek.vorm.x, z: rek.vorm.z, naam: 'Voorraad eten', kamp: true });
    stapels(R).forEach((s, i) => l.push({ id: 's' + i, t: 'hout', x: s.x, z: s.z, naam: 'Voorraad hout', kamp: true, uitleg: 'Hier liggen ' + s.namen.join(' en ') }));
    l.push({ id: 'bos', t: 'bos', x: BRONNEN[1].x, z: BRONNEN[1].z, naam: 'Dunne palen', uitleg: 'Hier halen we dunne palen' }); if (Math.hypot(DIEP.x - BRONNEN[1].x, DIEP.z - BRONNEN[1].z) > 8) l.push({ id: 'balk', t: 'bos', x: DIEP.x, z: DIEP.z, naam: 'Balken', uitleg: 'Hier halen we balken' }); else l.at(-1).naam = 'Palen en balken';
    for (const v of VINDEN) if (R.bekend(v.id)) l.push({ id: v.id, t: v.teken, x: v.x, z: v.z, naam: v.titel, titel: true });   // van ver zet het spel zelf de naam op die plek, en dan valt dit teken weg
    return l; }
  let bezet = [], bezetT = 0;
  function stap(R, dt) { const stil = ['storm', 'raad', 'einde', 'avond'].includes(R.fase) || !!beeld.film; laag.hidden = stil; if (stil) return; const loopt = R.fase !== 'plannen', ver = beeld.K.afst > 95; laag.classList.toggle('loopt', loopt); laag.classList.toggle('ver', ver);
    if ((t -= dt) < 0) { t = .5; L = lijst(R); const er = new Set(L.map(q => q.id)); for (const [id, e] of E) if (!er.has(id)) { e.remove(); E.delete(id); } for (const q of L) { let e = E.get(q.id); if (!e) { e = document.createElement('button'); e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${T[q.t] ?? T.plek}</svg><span></span>`; e.onclick = () => { const v = e.q; naar(v.x, v.z, 24); }; laag.append(e); E.set(q.id, e); } e.q = q; e.className = `tk tk-${q.t} ${q.vast ? 'vast' : ''} ${q.dof ? 'dof' : ''} ${q.titel ? 'titel' : ''}`; if (e.lastChild.textContent !== q.naam) { e.lastChild.textContent = q.naam; e.b = 0; } e.title = q.uitleg || q.naam; e.setAttribute('aria-label', q.uitleg || q.naam); } }
    const kn = document.getElementById('knoppen')?.getBoundingClientRect(), zuil = kn && kn.height > kn.width ? kn : null;
    /* van ver liggen de namen dicht opeen: een teken dat over een bordje of een plaatsnaam valt, gaat even weg */
    if (ver && (bezetT -= dt) < 0) { bezetT = .25; bezet = [...document.querySelectorAll('.wb-bord>button,#labels span')].map(e => e.getBoundingClientRect()).filter(r => r.width > 4); }
    const zij = 14, lijstR = document.body.classList.contains('wb-lijstaan') && innerWidth >= 760 ? 344 : 0; for (const q of L) { const e = E.get(q.id); if (!e) continue; const s = beeld.scherm(q.x, hoogte(q.x, q.z) + .4, q.z), b = e.b ||= e.offsetWidth; let { x, y } = s, rand = false; const uit = !s.voor || x < 0 || x > innerWidth - lijstR || y < 60 || y > innerHeight - 70;
      if (uit && q.vast && !loopt && !ver) { if (!s.voor) { x = innerWidth - x; y = innerHeight; } rand = true; x = Math.max(b / 2 + zij, Math.min(innerWidth - lijstR - b / 2 - zij, x)); y = Math.max(110, Math.min(innerHeight - 130, y)); } else if (uit || ver && (q.titel || q.kamp)) { e.hidden = true; continue; }
      if (!e.b) e.b = e.offsetWidth; const half = e.b / 2 + 4, re = zuil && y - 30 < zuil.bottom ? zuil.left : innerWidth; if (!loopt) x = Math.max(half, Math.min(re - half, x));   // nooit half buiten beeld of onder de knoppen
      if (ver && bezet.some(r => x - half < r.right && x + half > r.left && y - 34 < r.bottom && y > r.top)) { e.style.visibility = 'hidden'; } else e.style.visibility = '';
      e.hidden = false; e.classList.toggle('rand', rand); if (rand) e.style.setProperty('--h', Math.atan2(s.voor ? s.y - y : 1, (s.voor ? s.x - x : 0)).toFixed(2) + 'rad'); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } }
  return { stap, get lijst() { return L; } };
}
