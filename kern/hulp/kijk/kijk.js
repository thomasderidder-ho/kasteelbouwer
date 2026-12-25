/* Kijkpagina: het eiland van het spel, zonder spel. De gebaren zitten in de kern (kern/js/gebaren.js, dezelfde als in het spel); hier enkel de knoppen en de standpunten. */
import { K } from '../../js/kern.js';
import { NAAM, JAAR } from '../../js/seizoen.js';
import { uitleg } from '../../js/gebaren.js';
const $ = id => document.getElementById(id), staand = () => innerWidth < innerHeight;
/* x, z, afstand, richting, hoogte boven de horizon; daarna eventueel afstand, richting en hoogte op een scherm rechtop */
const PLEKKEN = [['Hele eiland', -60, 40, 980, 200, 33, 1360, 285, 44], ['De klif', -300, 250, 200, 215, 12, 270],
  ['Landing west: keienstrand', -470, 60, 130, 285, 11], ['Landing oost: smalle kreek', 340, -4, 150, 105, 17], ['Landing zuid: zandbaai', 66, 190, 140, 190, 13], ['De beek', -60, 60, 170, 170, 16],
  ['Te ontdekken'], ['Het bos in de luwte', -70, 50, 150, 185, 28], ['De meertjes', -277, 155, 135, 188, 40], ['Aan het water', -311, 136, 44, 130, 24], ['Het droge dal', -190, -88, 120, 250, 20], ['De ingestorte kom', 104, -36, 62, 215, 34], ['De gescheurde rand', 50, -184, 75, 215, 30], ['De gevallen blokken', 24, -172, 60, 235, 32], ['Kaal plaveisel', 226, -186, 60, 200, 24],
  ['Kampen west'], ['Johannesbroodboom', -432, -8, 45, 220, 12], ['Scheve den', -326, 58, 45, 220, 12], ['Oude olijf', -226, 38, 45, 220, 12],
  ['Kampen oost'], ['Den op de rots', 316, -74, 45, 200, 13], ['Steeneik', 254, 138, 45, 200, 13], ['Oude olijf', 120, -198, 45, 200, 13],
  ['Kampen zuid'], ['Eik aan de beek', 26, 116, 40, 200, 14], ['Oude olijf', 30, 10, 40, 200, 14], ['Oude den', -6, -72, 40, 200, 14]];
const naar = (p, meteen) => { const [, x, z, r, az0, el0, rs, azs, els] = p, az = staand() ? azs ?? az0 : az0, el = staand() ? els ?? el0 : el0; Object.assign(K.D, { x, z, r: staand() ? rs ?? r * 1.25 : r, az: K.C.az + ((az - K.C.az + 540) % 360 - 180), el }); if (meteen) Object.assign(K.C, K.D); K.vuil = true; };
const druk = b => { for (const q of $('plekken').querySelectorAll('button')) q.setAttribute('aria-pressed', q === b); };
for (const p of PLEKKEN) { if (p.length === 1) { const i = document.createElement('i'); i.textContent = p[0]; $('plekken').append(i); continue; } const b = document.createElement('button'); b.textContent = p[0]; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { naar(p); druk(b); dicht(); b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }; $('plekken').append(b); }
for (const s of JAAR) { const b = document.createElement('button'); b.textContent = NAAM[s]; b.setAttribute('aria-pressed', s === (window.__begin ?? 'zaai')); b.onclick = () => { K.zetSfeer(s); for (const q of $('seizoenen').children) q.setAttribute('aria-pressed', q === b); }; $('seizoenen').append(b); }
$('weg').onclick = () => { const leeg = document.body.classList.toggle('leeg'); $('weg').textContent = leeg ? 'Knoppen' : 'Knoppen weg'; };
$('uitleg').textContent = uitleg('land');
const dicht = () => $('uitleg').classList.add('uit');
$('cv').addEventListener('pointerdown', () => { druk(null); setTimeout(dicht, 2500); }); $('cv').addEventListener('wheel', () => { druk(null); dicht(); }, { passive: true });
$('cv').addEventListener('webglcontextlost', e => { e.preventDefault(); mis('Het toestel heeft het beeld gestopt, wellicht door te weinig geheugen. Herlaad de pagina.'); });
for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());   // geen paginazoom op iPhone
K.mist = .3; naar(PLEKKEN[0], true); $('plekken').querySelector('button').setAttribute('aria-pressed', 'true');
await new Promise(r => setTimeout(r)); { const o = K.ren.getRenderTarget(); K.ren.setRenderTarget(K.beeld.doel); const klaar = K.ren.compileAsync(K.sc, K.cam); K.ren.setRenderTarget(o); await klaar; }
K.stap(performance.now()); document.body.classList.add('klaar'); $('laden').classList.add('uit'); if (!window.__stil) K.ren.setAnimationLoop(K.stap); window.__kijkklaar = true;
