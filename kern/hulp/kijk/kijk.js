/* Kijkpagina: het eiland van het spel, zonder spel. De gebaren zitten in de kern (kern/js/gebaren.js, dezelfde als in het spel); hier enkel de knoppen en de standpunten. */
import { K } from '../../js/kern.js';
import { NAAM, JAAR } from '../../js/seizoen.js';
import { NAAM as NAAM_E, EILAND } from '../../js/eilanden/nu.js';
import { plekken } from './eilanden.js';
import { RUINES } from '../../js/eilanden/ruineplan.js';
import { uitleg } from '../../js/gebaren.js';
const $ = id => document.getElementById(id), staand = () => innerWidth < innerHeight;
const { heel, groepen: G } = plekken(NAAM_E, EILAND);
/* de ruïnes, de grote eerst; het laatste veld is de zin die een bewoner er in het spel bij kan zeggen */
const groepen = { ...RUINES.length && { 'Ruïnes': [...RUINES].sort((a, b) => (b.soort === 'groot') - (a.soort === 'groot')).map(r => Object.assign([r.naam, r.x, r.z, ...r.zicht], { zin: r.zin })) }, ...G };
const naar = (p, meteen) => { const [, x, z, r, az0, el0, rs, azs, els] = p, az = staand() ? azs ?? az0 : az0, el = staand() ? els ?? el0 : el0; Object.assign(K.D, { x, z, r: staand() ? rs ?? r * 1.25 : r, az: K.C.az + ((az - K.C.az + 540) % 360 - 180), el }); if (meteen) Object.assign(K.C, K.D); K.vuil = true; };
const zeg = t => { $('zin').hidden = !t; $('zin').textContent = t ? '“' + t + '”' : ''; };
const druk = b => { for (const q of document.querySelectorAll('#plekken button, #heel')) q.setAttribute('aria-pressed', q === b); };
const knop = (p, id) => { const b = document.createElement('button'); b.textContent = p[0]; if (id) b.id = id; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { naar(p); druk(b); zeg(p.zin); dicht(); b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }; return b; };
/* bovenste rij: hele eiland en de groepen; daaronder de plekken van de open groep. Nog eens tikken sluit de groep */
const toon = g => { zeg(); for (const q of $('groepen').querySelectorAll('[aria-expanded]')) q.setAttribute('aria-expanded', q.textContent === g); $('plekken').hidden = !g; $('plekken').replaceChildren(...(groepen[g] || []).map(p => { if (p.length > 1) return knop(p); const i = document.createElement('i'); i.textContent = p[0]; return i; })); $('plekken').scrollLeft = 0; };
$('groepen').append(knop(heel, 'heel')); for (const g in groepen) { const b = document.createElement('button'); b.textContent = g; b.setAttribute('aria-expanded', 'false'); b.onclick = () => toon(b.getAttribute('aria-expanded') === 'true' ? null : g); $('groepen').append(b); } toon('Te ontdekken');
for (const s of JAAR) { const b = document.createElement('button'); b.textContent = NAAM[s]; b.setAttribute('aria-pressed', s === (window.__begin ?? 'zaai')); b.onclick = () => { K.zetSfeer(s); for (const q of $('seizoenen').children) q.setAttribute('aria-pressed', q === b); }; $('seizoenen').append(b); }
$('weg').onclick = () => { const leeg = document.body.classList.toggle('leeg'); $('weg').textContent = leeg ? 'Knoppen' : 'Knoppen weg'; };
$('uitleg').textContent = uitleg('land');
const dicht = () => $('uitleg').classList.add('uit');
$('cv').addEventListener('pointerdown', () => { druk(null); setTimeout(dicht, 2500); }); $('cv').addEventListener('wheel', () => { druk(null); dicht(); }, { passive: true });
$('cv').addEventListener('webglcontextlost', e => { e.preventDefault(); mis('Het toestel heeft het beeld gestopt, wellicht door te weinig geheugen. Herlaad de pagina.'); });
for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());   // geen paginazoom op iPhone
K.mist = .3; naar(heel, true); druk($('heel'));
await new Promise(r => setTimeout(r)); { const o = K.ren.getRenderTarget(); K.ren.setRenderTarget(K.beeld.doel); const klaar = K.ren.compileAsync(K.sc, K.cam); K.ren.setRenderTarget(o); await klaar; }
K.stap(performance.now()); document.body.classList.add('klaar'); $('laden').classList.add('uit'); if (!window.__stil) K.ren.setAnimationLoop(K.stap); window.__kijkklaar = true;
