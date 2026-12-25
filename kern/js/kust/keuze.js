/* Kust: vanaf het schip kiezen waar de boot aan land gaat (Thomas, 24-12-2026). Heeft een eiland meer dan één aanlegplaats (aanleg in eilanden/<naam>/plek.js), dan vaart de blik eerst langs die plaatsen:
   de speler ziet elke kust vanaf zee, met wat je vanaf een schip kan weten, en kiest. Aan een aanlegplaats hangen kampplekken, planten en looproutes vast, dus een andere plaats laadt de pagina opnieuw (even wachten in de nevel).
   maakKeuze({ el, klaar }) geeft { nodig, open(), stap(dt), blik(), dicht() }. */
import { EILAND, NAAM, KANT, VASTE_KADE } from '../eilanden/nu.js';
import { vanOpZee } from '../../../ronde/js/aanleg.js';
const HEET = { zand: 'De zandbaai', baai: 'De brede baai', kreek: 'De smalle kreek', kiezel: 'Het keienstrand', rots: 'De rotskust', plaat: 'De platte rotsen', monding: 'De monding van de beek' }, LUW = { kreek: 'goed beschut', kiezel: 'open voor de wind' };
const PLAATSEN = Object.entries(KANT && !VASTE_KADE ? EILAND.aanleg ?? {} : {}).map(([id, p]) => ({ id, p, naam: p.naam ?? HEET[p.soort] ?? HEET.zand, ...vanOpZee({ luwte: LUW[p.soort], ...p }) }));
/* onthoud de plaats en laad opnieuw; het spel begint dan meteen met de vaart naar die plaats */
export function herlaad(id, meteen = true) { try { localStorage.setItem('eerste-jaar-aanleg-' + NAAM, id); } catch { /* dan via de naam van het venster */ } window.name = `eiland:${NAAM}:${id}${meteen ? ':nu' : ''}`; const q = new URLSearchParams(location.search); if (q.has('aanleg')) { q.delete('aanleg'); location.search = `${q}`; } else location.reload(); }
export function maakKeuze({ el, klaar }) {
  let nu = 0, t = 0; const bord = document.createElement('div'), rij = document.createElement('div'), zin = document.createElement('p'), ga = document.createElement('button'), kop = document.createElement('h2'); bord.id = 'aanlegkeuze'; bord.hidden = true; bord.setAttribute('role', 'group'); bord.setAttribute('aria-label', 'Kies waar de boot aan land gaat'); kop.textContent = 'Waar gaan we aan land?'; zin.setAttribute('aria-live', 'polite'); rij.className = 'plaatsen'; ga.className = 'groot'; ga.textContent = 'Hier gaan we aan land';
  const knoppen = PLAATSEN.map((q, i) => { const b = document.createElement('button'); b.textContent = q.naam; b.onclick = () => toon(i); rij.append(b); return b; }); bord.append(kop, rij, zin, ga); el.append(bord);
  const toon = i => { nu = i; t = 0; knoppen.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); const q = PLAATSEN[i]; zin.textContent = `${q.kust} ${q.wind} ${q.vraag}`; };
  ga.onclick = () => { const { id } = PLAATSEN[nu]; if (id === KANT) { C.dicht(); return klaar(); } ga.disabled = true; ga.textContent = 'We varen erheen'; document.body.classList.add('varen'); setTimeout(() => herlaad(id), 700); };
  const C = { nodig: PLAATSEN.length > 1, loopt: false, get nr() { return nu; }, get wissel() { return Math.max(0, 1 - t / .5); },
    open() { C.loopt = true; bord.hidden = false; toon(Math.max(0, PLAATSEN.findIndex(q => q.id === KANT))); }, dicht() { C.loopt = false; bord.hidden = true; }, stap(dt) { t += dt; },
    /* aan dek, op weg langs de kust: [x, z, afstand, richting, hoogte] zoals de standpunten van film.js */
    blik() { const { p } = PLAATSEN[nu], [nx, nz] = p.naar, zij = 9 * Math.sin(t * .07); return [p.x + nx * 8 - nz * zij, p.z + nz * 8 + nx * zij, 96 - Math.min(18, t * .6), Math.atan2(-nx, nz) * 180 / Math.PI + 7 * Math.sin(t * .05 + .4), 5.2 + .22 * Math.sin(t * .9)]; } };
  return C; }
