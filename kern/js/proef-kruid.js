/* Bediening van de proefpagina voor de kruidlaag: vergelijken met de vorige begroeiing, standpunten van dichtbij en het maaien. Hoort niet bij de kern. */
import { K } from './kern.js';
const NIEUW = !!globalThis.__kruid, $ = s => document.querySelector(s), J = K.J, SEIZOEN = ['zaai', 'regen', 'bloei', 'groei', 'oogst', 'droog'], BEWAAR = 'kruid-stand';
/* standpunt: x, z, afstand, richting, hoogte van de camera, en het seizoen waarin het iets te tonen heeft */
const PLEK = { hooi: [-58, 77, 30, 226, 11, 'groei'], tapijt: [76, 0, 13, 40, 16, 'bloei'], brem: [-26, -22, 16, 30, 14, 'groei'], herfst: [-20, -19, 14, 60, 14, 'zaai'] };
/* de planten staan per kwaliteit ergens anders: zoek zelf de grootste groep van een soort die niet achter struiken zit */
const groep = (soort, ...rest) => { const S = K.planten.S, P = K.planten.P, A = P.filter(q => S[q.s].naam === soort); let beste = -1e9, plek = [0, 0]; for (const a of A) { const B = A.filter(q => Math.hypot(q.x - a.x, q.z - a.z) < 4), n = B.length - P.filter(q => S[q.s].naam !== soort && S[q.s].R * q.sy > .9 && Math.hypot(q.x - a.x, q.z - a.z) < 7).length; if (n > beste) { beste = n; plek = [B.reduce((t, q) => t + q.x, 0) / B.length, B.reduce((t, q) => t + q.z, 0) / B.length]; } } const [r, az] = rest, w = az * Math.PI / 180; /* iets naar de camera toe, zodat de groep boven de knoppen staat */ return [plek[0] + Math.sin(w) * r * .28, plek[1] - Math.cos(w) * r * .28, ...rest]; };
if (NIEUW) { PLEK.kolonie = groep('affodil1', 10, 60, 20, 'bloei'); PLEK.dor = groep('toorts1', 5, 60, 8, 'zaai'); } else { PLEK.kolonie = [48, -56, 10, 60, 20, 'bloei']; PLEK.dor = [40, -71, 5, 60, 8, 'zaai']; }
const BLIK = { zaai: 'Blikvangers: rode en roestkleurige struiken tussen grijs en groen.', regen: 'Blikvanger: de aardbeiboom.', bloei: 'Blikvangers: witte boomheide en geelgroene boomwolfsmelk.', groei: 'Blikvangers: gele brem en roze cistus. Het gras groeit tot 1 m.', oogst: 'Blikvanger: gele strobloem. Het hooi is gemaaid.', droog: 'Blikvanger: hier en daar een witte zeeajuin.' };
const naar = ([x, z, r, az, el]) => { Object.assign(K.D, { x, z, r, az: K.C.az + ((az - K.C.az + 540) % 360 - 180), el }); K.vuil = true; };
let klok = 0; const stop = () => clearInterval(klok); let melding = ''; const tekst = () => { $('#blik').textContent = melding && NIEUW ? melding : NIEUW ? BLIK[SEIZOEN[J.a]] : 'Vorige begroeiing, ter vergelijking.'; };
new MutationObserver(tekst).observe($('#titel'), { childList: true }); tekst();

document.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { melding = ''; tekst(); }));
document.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { stop(); melding = ''; K.kruid?.zetZomerstorm(0); const p = PLEK[b.dataset.p]; naar(p); if (SEIZOEN[J.a] !== p[5] || J.t > 0) K.zetSfeer(p[5]); tekst(); }; });

/* laat een stuk van een seizoen versneld verlopen en stopt daar; daarna geldt de keuze bij Duur weer */
const speel = (seizoen, van, tot, duur) => { K.zetSfeer(seizoen); while (!K.volgt()) K.bereid(50); if (van > 0) K.zetT(van); J.duur = duur; J.speelt = 1; const a = J.a; klok = setInterval(() => { if (J.speelt && J.a === a && J.t < tot) return; stop(); J.speelt = 0; J.duur = +$('#duur').value; }, 100); };
const veld = (gemaaid, m = '') => { stop(); melding = m; tekst(); naar(PLEK.hooi); K.kruid?.zetGemaaid(gemaaid); K.kruid?.zetZomerstorm(0); };
$('#maai').onclick = () => { veld(true); speel('groei', .5, 1, 30); };
$('#najaar').onclick = () => { veld(false, 'Het gras is niet gemaaid: de herfststorm legt het plat.'); speel('zaai', .02, .4, 30); };
$('#zomer').onclick = () => { veld(true, 'Een zomerstorm legt een deel van het gras en het graan plat.'); K.zetSfeer('groei'); while (!K.volgt()) K.bereid(50); K.zetT(.5); const t0 = performance.now(); klok = setInterval(() => { const q = Math.min(1, (performance.now() - t0) / 5000); K.kruid?.zetZomerstorm(.5 * q * q * (3 - 2 * q), Math.sin(Math.PI * q)); K.vuil = true; if (q >= 1) stop(); }, 40); };

/* één uitklapvenster tegelijk */
const vensters = document.querySelectorAll('details'); vensters.forEach(d => { d.ontoggle = () => { if (d.open) vensters.forEach(e => { if (e !== d) e.open = false; }); }; });

/* wisselen herlaadt de pagina; seizoen en standpunt blijven bewaard */
document.querySelectorAll('[data-versie]').forEach(b => { const nieuw = b.dataset.versie === 'nieuw'; b.setAttribute('aria-pressed', nieuw === NIEUW); b.onclick = () => { if (nieuw === NIEUW) return; const { x, z, r, az, el } = K.D; try { sessionStorage.setItem('kruid-versie', b.dataset.versie); sessionStorage.setItem(BEWAAR, JSON.stringify({ a: J.a, t: J.t, x, z, r, az, el })); } catch {} location.reload(); }; });
try { const s = JSON.parse(sessionStorage.getItem(BEWAAR)); sessionStorage.removeItem(BEWAAR); if (s) { const { a, t, ...stand } = s; Object.assign(K.D, stand); Object.assign(K.C, stand); K.zetSfeer(SEIZOEN[a]); if (t > 0) { while (!K.volgt()) K.bereid(50); K.zetT(t); } K.vuil = true; } } catch {}
