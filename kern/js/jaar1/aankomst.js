/* Jaar 1: de aankomst als korte film voor het spel begint. Alles komt uit kust/landing.js, waar elk beeld een functie van de tijd is: de film toont enkel de mooiste stukken
   (ongeveer anderhalve minuut in plaats van acht) en kan altijd overgeslagen worden. Dezelfde mensen en dieren stappen daarna verder in het spel.
   maakAankomst({ K, Fi, Di, F, G, hond, ezel }) geeft { loopt, start(R, klaar), stap(dt), teken(), stop(), sloeg }. Vervangbaar: zonder dit bestand begint het spel op het strand. */
import { maakLanding } from '../kust/landing.js';
import { maakLicht } from '../kust/licht.js';
import { RICHTING } from '../kust/baai.js';
const mix = (a, b, t) => a + (b - a) * t, glad = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/* welke bewoner uit de speelregels speelt welke rol in de landing: 0-9 en 11 volwassenen, 8 en 9 zijn daar de kinderen (hier 12 en hoger) */
export const ROLLEN = [6, 8, 1, 9, 3, 7, 4, 0, 12, 13, 5, 2];
export function maakAankomst(o) {
  const { K } = o, L = maakLanding(o), LI = maakLicht(K), { RIT, T, TIJD } = L; K.sc.add(L.groep); L.groep.visible = false;
  const schip = (r, az, el, dx = 0, dz = 0) => t => { const p = L.schipOp(t); return [p.x + dx, p.z + dz, r, az, el]; }, sloep = (r, az, el, f = 0) => t => { const p = L.sloepOp(t); return [p.x + RICHTING[0] * f, p.z + RICHTING[1] * f, r, az, el]; }, vast = (...q) => () => q, van = (a, b) => (t, u) => { const p = a(t), q = b(t), w = glad(0, 1, u); return p.map((v, i) => mix(v, q[i], w)); };
  /* stukken: van, tot (tijd in de landing), snelheid, standpunt, wat er verteld wordt */
  const FILM = [
    [3, 19, 1.4, van(schip(54, 34, 5), schip(36, 54, 8)), 'De nevel hangt nog op zee. Twaalf mensen zoeken een nieuwe plek om te wonen.'],
    [36, 52, 1.4, van(schip(30, 74, 9), schip(25, 124, 12)), 'Een baai met zand! Hier kunnen we aan land.'],
    [RIT[0].weg + 5, RIT[0].aan - 5, 1.4, van(sloep(11, 256, 13), sloep(8.5, 335, 14)), 'Het schip blijft in diep water. Met de sloep roeien we naar het strand.'],
    [RIT[0].aan - 2, RIT[0].aan + 12, 1.2, vast(95.2, 91.4, 14, 352, 13), 'De sloep schuift op het zand. Door het water aan land!'],
    [RIT[1].aan - 1, RIT[1].aan + 11, 1.2, vast(94.2, 92, 13, 24, 13), 'De sloep vaart drie keer. Nu komen de kinderen en de geiten.'],
    [TIJD.HIJS[0] - 1, TIJD.HIJS[1] + 1, 1.4, van(schip(13, 228, 19, -2.6, 1.4), schip(12, 248, 13, -3, 3.2)), 'De ezel is te groot voor de sloep. Een brede band onder zijn buik, en over boord.'],
    [RIT[2].aan - 12, RIT[2].aan + 6, 1.4, van(sloep(12, 300, 13, -2.4), vast(94.6, 91, 15, 338, 14)), 'Hij zwemt mee aan een touw.'],
    [TIJD.UIT + 1, TIJD.UIT + 21, 1.5, van(vast(130, 69, 54, 241, 4.5), vast(112, 80, 46, 243, 8)), 'Het schip vertrekt. Volgend jaar komt het terug.']];
  const el = document.createElement('div'); el.id = 'film'; el.hidden = true; const tekst = document.createElement('p'), knop = document.createElement('button'); knop.textContent = 'Overslaan'; knop.id = 'filmweg'; tekst.setAttribute('aria-live', 'polite'); const verder = document.createElement('button'), rij = document.createElement('div'); verder.textContent = 'Volgende'; verder.id = 'filmverder'; rij.append(verder, knop); el.append(tekst, rij); document.body.append(el);
  verder.onclick = () => A.volgende(); addEventListener('keydown', e => { if (!A.loopt || e.repeat || e.key !== ' ' && e.key !== 'ArrowRight') return; e.preventDefault(); A.volgende(); });   // spatie of pijl: naar het volgende stuk
  let nr = 0, t = 0, klaar = null, spel = null; const A = {
    volgende() { if (!A.loopt) return; if (++nr >= FILM.length) return A.stop(); t = FILM[nr][0]; tekst.textContent = FILM[nr][4]; },
    loopt: false, L, FILM, get t() { return t; }, get nr() { return nr; },
    start(R, na) { spel = R; klaar = na; nr = 0; t = FILM[0][0]; A.loopt = true; el.hidden = false; document.body.classList.add('film'); tekst.textContent = FILM[0][4]; knop.onclick = () => A.stop(true); },
    /* klok vooruit; na het laatste stuk begint het spel */
    stap(dt) { if (!A.loopt) return; const f = FILM[nr]; t += dt * f[2]; if (t >= f[1]) { A.volgende(); } },
    /* na weer(): zonsopgang over het seizoen heen, camera, boten en mensen */
    teken() { const f = FILM[nr], [x, z, r, az, h] = f[3](t, (t - f[0]) / (f[1] - f[0])), smal = innerWidth < innerHeight ? 1.35 : 1; for (const c of [K.C, K.D]) Object.assign(c, { x, z, r: r * smal, az, el: h, hoog: 0 }); LI.zet(glad(6, TIJD.VAREN + 34, t)); L.toon(t, { beroer: true }); K.vuil = true; },
    /* iedereen staat waar de film eindigt */
    stop(sla) { if (!A.loopt) return; A.loopt = false; A.sloeg = !!sla; el.hidden = true; document.body.classList.remove('film'); L.groep.visible = false; const zet = (w, b) => { if (!w || !b) return; const p = b.L.at(-1).l.op(T); w.x = p.x; w.z = p.z; w.stil = true; }; ROLLEN.forEach((q, i) => zet(q < 12 ? spel.wie[q] : spel.kinderen[q - 12], L.bewoner[i])); K.vuil = true; K.ren.shadowMap.needsUpdate = true; klaar?.(); },
  }; return A; }
