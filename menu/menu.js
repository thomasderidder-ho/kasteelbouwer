/* Proefpagina: menu en wachtscherm bij het kampvuur. Ze raakt geen spelen en geen databank; de spelen hieronder zijn voorbeelden. */
const $ = s => document.querySelector(s), scene = $('#scene'), film = $('#scene video'), paneel = $('#paneel');
const LIGT = matchMedia('(orientation:landscape)'), RUSTIG = matchMedia('(prefers-reduced-motion:reduce)'), LAADTIJD = 10;
const VOORBEELD = { klaus: [['Schuine lagen, de baai', 'vandaag, 13.16 uur'], ['Granieteiland', 'gisteren, 17.40 uur']], oliver: [['Granieteiland', 'gisteren, 18.05 uur']], thomas: [] };
const NAAM = { klaus: 'Klaus', oliver: 'Oliver', thomas: 'Thomas' };

/* de film komt pas in beeld als hij echt loopt; tot dan staat de foto er, met hetzelfde eerste beeld */
let bij = '';
function kiesFilm() {
  const naam = RUSTIG.matches ? '' : LIGT.matches ? 'liggend' : 'staand';
  if (naam === bij) return;
  bij = naam; scene.classList.remove('film');
  if (!naam) { film.removeAttribute('src'); film.load(); return; }
  film.src = naam + '.mp4'; speel();
}
const speel = () => film.play().catch(() => { /* spaarstand: de foto met drijvende mist blijft staan */ });
film.addEventListener('playing', () => scene.classList.add('film'));
document.addEventListener('visibilitychange', () => { if (!document.hidden && bij) speel(); });
document.addEventListener('pointerdown', () => { if (bij && film.paused) speel(); });
LIGT.addEventListener('change', kiesFilm); RUSTIG.addEventListener('change', kiesFilm); kiesFilm();

const el = (soort, tekst = '', klas = '') => { const e = document.createElement(soort); e.textContent = tekst; e.className = klas; return e; };
const knop = (vet, klein, doe, klas = '') => { const b = el('button', '', klas); b.type = 'button'; b.append(klein ? el('b', vet) : vet); if (klein) b.append(el('small', klein)); b.onclick = doe; return b; };

function wie() {
  const rij = el('div', '', 'spelers');
  for (const id in NAAM) { const n = VOORBEELD[id].length; rij.append(knop(NAAM[id], n ? n === 1 ? '1 spel' : `${n} spelen` : 'nog geen spel', () => spelen(id))); }
  paneel.replaceChildren(el('h2', 'Wie speelt er?'), rij);
}
function spelen(id) {
  const lijst = el('div', '', 'spelen'), rij = el('div', '', 'rij'), L = VOORBEELD[id];
  L.forEach(([waar, wanneer], i) => lijst.append(knop((i ? '' : 'Verder: ') + waar, wanneer, () => laden('Hier begint het spel.'), i ? '' : 'verder')));
  rij.append(knop('Iemand anders', '', wie), knop('Nieuw spel', '', () => mist('Hier kiest de speler een eiland.'), L.length ? '' : 'verder'));
  paneel.replaceChildren(el('h2', `Dag ${NAAM[id]}`), ...(L.length ? [lijst] : []), rij, el('p', L.length ? 'Voorbeeldspelen, enkel voor deze proef.' : 'Je hebt nog geen spel.', 'noot'));
}

/* Nagebootst laden: het script houdt de pagina telkens bijna een seconde vast, zoals het echte laden doet. Zo is te zien of het beeld blijft lopen. */
const adem = () => new Promise(r => setTimeout(r, 30));
async function laden(waarheen) {
  const w = $('#wacht'); w.style.setProperty('--T', LAADTIJD + 's'); w.className = ''; w.hidden = false; $('#menu').classList.add('weg');
  await new Promise(r => setTimeout(r, 700));
  const eind = performance.now() + (LAADTIJD - .7) * 1000;
  while (performance.now() < eind) { const t = Math.min(eind, performance.now() + 900); while (performance.now() < t); await adem(); }
  w.classList.add('klaar'); mist(waarheen);
}
function mist(waarheen) { $('#menu').classList.add('weg'); $('#waarheen').textContent = waarheen; $('#wit').hidden = false; }
$('#terug').onclick = () => { $('#wit').hidden = true; $('#wacht').hidden = true; $('#menu').classList.remove('weg'); wie(); };
wie();
