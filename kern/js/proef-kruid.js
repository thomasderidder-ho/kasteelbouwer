/* Bediening van de proefpagina voor de kruidlaag: vergelijken met de vorige begroeiing, standpunten van dichtbij en het maaien. Hoort niet bij de kern. */
import { K } from './kern.js';
const NIEUW = !!globalThis.__kruid, $ = s => document.querySelector(s), J = K.J, SEIZOEN = ['zaai', 'regen', 'bloei', 'groei', 'oogst', 'droog'], BEWAAR = 'kruid-stand';
/* standpunt: x, z, afstand, richting, hoogte van de camera, en het seizoen waarin het iets te tonen heeft */
const PLEK = { hooi: [-58, 77, 30, 226, 11, 'groei'], tapijt: [76, 0, 13, 40, 16, 'bloei'], brem: [-26, -22, 16, 30, 14, 'groei'], herfst: [-20, -19, 14, 60, 14, 'zaai'] };
const BLIK = { zaai: 'Blikvangers: rode en roestkleurige struiken tussen grijs en groen.', regen: 'Blikvanger: de aardbeiboom.', bloei: 'Blikvangers: witte boomheide en geelgroene boomwolfsmelk.', groei: 'Blikvangers: gele brem en roze cistus. Het gras groeit tot 1 m.', oogst: 'Blikvanger: gele strobloem. Het hooi is gemaaid.', droog: 'Blikvanger: hier en daar een witte zeeajuin.' };
const naar = ([x, z, r, az, el]) => { Object.assign(K.D, { x, z, r, az: K.C.az + ((az - K.C.az + 540) % 360 - 180), el }); K.vuil = true; };
const tekst = () => { $('#blik').textContent = NIEUW ? BLIK[SEIZOEN[J.a]] : 'Vorige begroeiing, ter vergelijking.'; };
new MutationObserver(tekst).observe($('#titel'), { childList: true }); tekst();

document.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { const p = PLEK[b.dataset.p]; naar(p); if (SEIZOEN[J.a] !== p[5] || J.t > 0) K.zetSfeer(p[5]); }; });

/* maaien: het laatste deel van de Groeitijd, versneld; daarna krijgt de keuze bij Duur weer voorrang */
$('#maai').onclick = () => { naar(PLEK.hooi); K.zetSfeer('groei'); while (!K.volgt()) K.bereid(50); K.zetT(.5); J.duur = 30; J.speelt = 1; const w = setInterval(() => { if (J.speelt) return; clearInterval(w); J.duur = +$('#duur').value; }, 300); };

/* één uitklapvenster tegelijk */
const vensters = document.querySelectorAll('details'); vensters.forEach(d => { d.ontoggle = () => { if (d.open) vensters.forEach(e => { if (e !== d) e.open = false; }); }; });

/* wisselen herlaadt de pagina; seizoen en standpunt blijven bewaard */
document.querySelectorAll('[data-versie]').forEach(b => { const nieuw = b.dataset.versie === 'nieuw'; b.setAttribute('aria-pressed', nieuw === NIEUW); b.onclick = () => { if (nieuw === NIEUW) return; const { x, z, r, az, el } = K.D; try { sessionStorage.setItem('kruid-versie', b.dataset.versie); sessionStorage.setItem(BEWAAR, JSON.stringify({ a: J.a, t: J.t, x, z, r, az, el })); } catch {} location.reload(); }; });
try { const s = JSON.parse(sessionStorage.getItem(BEWAAR)); sessionStorage.removeItem(BEWAAR); if (s) { const { a, t, ...stand } = s; Object.assign(K.D, stand); Object.assign(K.C, stand); K.zetSfeer(SEIZOEN[a]); if (t > 0) { while (!K.volgt()) K.bereid(50); K.zetT(t); } K.vuil = true; } } catch {}
