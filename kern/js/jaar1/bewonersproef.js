/* Proefpagina bewoners.html: vier klaargezette momenten uit jaar 1 (kern/data/bewoners.json, plek bij de den), zodat je niet een heel jaar moet spelen om te zien hoe gezinnen met elkaar omgaan. Het is het gewone spel; enkel het begin is anders. */
import { GEZINSKLEUR, STAM, KINDVAN, LEEFTIJD } from '../../../ronde/js/gezin.js';
try { localStorage.removeItem(window.__sleutel); } catch { /* geen opslag */ }
await import('../kern.js'); await import('../../../ronde/js/scherm.js');
const P = window.PROEF, $ = id => document.getElementById(id), maak = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
const standen = await (await fetch('./kern/data/bewoners.json')).json();
export const MOMENT = [
  ['samen', 'Samen op weg', 'Wie dezelfde kant uit moet, wacht even en stapt samen. Onderweg praten ze.', 9],
  ['mee', 'Mee met papa of mama', 'Twee kinderen gaan mee met iemand van hun gezin. Ze doen na wat ze zien.', 7.5],
  ['klaar', 'Er is iets af', 'Na enkele seconden is een slaapzeil klaar. Wie dichtbij staat, kijkt op. Eén iemand zwaait.', 11],
  ['avond', 'Avond bij het vuur', 'Eerst praat elk gezin onder elkaar. Daarna vertelt één iemand en luistert de rest.', 8.5],
];
const GEZIN = [['Het vissersgezin', 0], ['Het herdersgezin', 1], ['Het bouwersgezin', 2], ['De zoekers', 3]], css = maak('style', { textContent: `
#voorin .moment{display:block;width:100%;text-align:left;margin:0;padding:.65rem .9rem;line-height:1.3}#voorin .moment b{display:block;font-weight:600}#voorin .moment small{display:block;font-size:.92em;opacity:.85}
#voorin .stam{list-style:none;margin:.6rem 0 0;padding:0;font-size:.95em}#voorin .stam li{display:flex;gap:.6rem;align-items:baseline;margin:.25rem 0}#voorin .stam i{flex:none;width:.85rem;height:.85rem;border-radius:50%;border:1px solid #0005}
#onder{position:fixed;left:16px;bottom:max(14px,env(safe-area-inset-bottom));z-index:30;display:flex;gap:.5rem;align-items:center}#onder [hidden]{display:none}#rustig{padding:.5rem .8rem}@media(max-width:900px){#onder{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 70px)}}#voorin{gap:.4rem}` });
document.head.append(css);
const anders = maak('button', { id: 'anders', className: 'groot', textContent: 'Ander moment', hidden: true, onclick: () => kies() }), rustig = maak('button', { id: 'rustig', hidden: true, onclick() { P.WANDEL.aan = !P.WANDEL.aan; zegRustig(); } }); document.body.append(maak('div', { id: 'onder' }, anders, rustig));

const zegRustig = () => { rustig.textContent = P.WANDEL.aan ? 'Trager van dichtbij: aan' : 'Trager van dichtbij: uit'; }; zegRustig();
export function begin(id) {
  const M = MOMENT.find(m => m[0] === id), o = standen[id]; P.begin({ R: structuredClone(o.R) }); const R = P.R, K = P.beeld.K; P.geluid.start(); anders.hidden = false; rustig.hidden = id === 'avond';
  if (id === 'mee' && R.speur?.[1]) Object.assign(R.speur[1], { fase: 'thuis', wasMee: false, wacht: 1 });
  if (id === 'klaar') for (let i = 0; i < 53; i++) P.Q.stap(R, .1); /* tot vlak voor het eerste zeil af is: van dichtbij loopt de klok trager */
  if (id === 'avond') { P.stap(.001); /* het landschap zegt eerst waar struiken staan */ for (let i = 0; i < 330; i++) P.Q.stap(R, .1); if (R.samen?.plan) Object.assign(R.samen.plan, { modus: 'gezin', s: 24, brengT: 9 }); /* eerst praat elk gezin, daarna begint het verhaal */ $('blad').hidden = true; } // iedereen zit al
  const plek = (k, i, a) => k[a] + (P.beeld.wezens.get('mens' + i)?.kd?.[a === 'x' ? 0 : 1] || 0), samen = a => (plek(R.kinderen[3], 15, a) + plek(R.wie[1], 1, a)) / 2; /* bij "mee" kijkt de camera tussen kind en ouder, ook als die in het water staat */
  const w = id === 'mee' ? { get x() { return samen('x'); }, get z() { return samen('z'); } } : o.wie != null ? R.wie[o.wie] : null, q = w || { x: o.plek[0], z: o.plek[1] };
  const kijk = () => { K.volg = null; P.beeld.kijk(R, q.x, q.z, M[3], 0, id === 'avond' ? .62 : .6); K.volg = w; if (id === 'klaar') { K.dyaw += .8; K.dafst = 11; K.dx = 69.4 + Math.sin(K.dyaw) * 2.2; K.dz = 120.6 + Math.cos(K.dyaw) * 2.2; /* bij het zeil dat als eerste af is: daar staan de bouwers en komen de kinderen kijken */ } if (id === 'avond') K.dyaw = 1.25; /* vanwaar geen struik of zeil voor de kring hangt */ for (const k of ['x', 'z', 'afst', 'yaw', 'kantel', 'hoog']) K[k] = K['d' + k]; }; kijk();
  if (id === 'avond') { let n = 0; const later = () => { if (P.R !== R) return; if (++n < 4) return requestAnimationFrame(later); kijk(); }; requestAnimationFrame(later); } // het spel kiest 's avonds eerst zelf een blik van ver
}
function kies() {
  const kind = g => KINDVAN.flatMap((h, i) => h === g ? [LEEFTIJD[12 + i]] : []).sort((a, b) => a - b);
  $('voorin').replaceChildren(maak('h1', { textContent: 'Bewoners van jaar 1' }), maak('p', { textContent: 'Vier momenten uit het gewone spel. Je kan rondkijken en iemand aantikken.' }),
    ...MOMENT.map(([id, naam, zin]) => { const b = maak('button', { className: 'moment', onclick: () => begin(id) }, maak('b', { textContent: naam }), maak('small', { textContent: zin })); b.dataset.id = id; return b; }),
    maak('p', { textContent: 'Je herkent een gezin aan de kleur van de gordel, de hoofddoek en de schouderdoek:' }),
    maak('ul', { className: 'stam' }, ...GEZIN.map(([naam, g]) => { const i = maak('i'); i.style.background = '#' + GEZINSKLEUR[g].toString(16).padStart(6, '0'); const l = kind(g); return maak('li', {}, i, maak('span', { textContent: `${naam}: ${STAM.slice(g * 3, g * 3 + 3).join(', ')}${l.length ? ` en ${l.length > 1 ? 'kinderen' : 'een kind'} van ${l.join(' en ')} jaar` : ''}` })); })));
  $('voor').hidden = false; anders.hidden = rustig.hidden = true;
}
kies(); window.BEWONERS = { begin, kies };
