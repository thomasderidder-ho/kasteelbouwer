// Scherm en gebaren van het eerste jaar. Verbindt jaar.js (regels) met beeld.js (maquette).
import { eersteKind } from './gezin.js';
import * as Q from './jaar.js';
import { OP, mensen as aantalMensen } from './welzijn.js';
import * as W from './woorden.js';
const { belofteZin, extraZin, ZELF } = W;
import { maakBeeld } from './beeld.js';
import { maakGeluid } from './geluid.js';
import { maakTijd, maakKluis } from './tijd.js';
import { stukkeZeilen, SOORTEN, HET, plekFout, buren, isLijn, erin, midden, langs, lokaal } from './kamp.js';
import { hoogte, helling, klem, BOMEN, STRAND, DAGMARS, KIJK } from './land.js';
import { VERZAMEL, GEWASSEN, verzamelNu, gewassenVan, armeGrond } from './eten.js';
import { AARD } from './aard.js';
import { VONDSTEN, vondst } from './vondsten.js';
import { VINDEN, vindplaats } from './vinden.js';
import { maakFeed, KEUZE, NIEUWS } from './feed.js';
import { beginRitme, vraagt, antwoord, nodigUit } from './ritme.js';
import { tekenTaken } from './taken.js';
import { maakWerken } from './werken.js';
import { goedePlekken } from './kiesplek.js';
import { schat, stukPlek } from './schatten.js';
import { naam as BUITNAAM } from './buit.js';
import { nodigNu } from './noodzaak.js';
import { stuurKinderen, groepVan, plekVan, raap, HULP } from './speuren.js';
import { maakWijs } from './wijs.js';
import { maakBallon } from './ballon.js';
import { maakRaadkring } from './raadkring.js';
import { maakBelang } from './belang.js';
import { wieTeken } from './spraak.js';
import { rij, rijen } from './rijen.js';
import { maakLijnwerk, lengte as lijnlengte } from '../../kern/js/jaar1/lijnwerk.js';

const $ = id => document.getElementById(id), url = new URLSearchParams(window.__q ?? location.search), SLEUTEL = window.__sleutel ?? 'eerste-jaar-grijs-3',  VORIG = window.__sleutel ? '' : 'eerste-jaar-grijs-1', VERSIE = 3, test = url.has('test');
const WANDEL = { aan: true, tempo: .55, vlakbij: .35 }; // trager van dichtbij: voorlopig aan (Thomas, 24-12-2026), later te evalueren
const TEMPI = [.5, .7, 1, 1.4, 2], RUST = 3 /* sneller dan deze stand gaat het enkel zolang je de schuif vasthoudt */, tempoVan = v => { const i = Math.min(TEMPI.length - 2, Math.floor(v)), f = v - i; return TEMPI[i] * (1 - f) + TEMPI[i + 1] * f; }, doek = $('doek'), gsm = matchMedia('(pointer:coarse)').matches;
const lees = () => { try { return JSON.parse(localStorage.getItem(SLEUTEL)); } catch { return null; } }, schrijf = v => { try { localStorage.setItem(SLEUTEL, JSON.stringify(v)); } catch { /* geen opslag: het spel loopt gewoon door */ } };
let R, beeld, tijd, S = { schetsen: {}, film: [], tempo: 2 }; const geluid = maakGeluid(), kluis = maakKluis();
const smal = () => innerWidth < 600 || innerHeight < 480, feed = maakFeed($('feed'), { naar: p => { losVolgen(); kijkNaar(p.x, p.z, 22); }, max: () => smal() ? 1 : 2, kop: () => R?.boom ? Q.SEIZOENEN[R.sz].naam : '', open: () => tijd.tel('dagboek'), boven: () => R?.fase === 'uitvoeren' && !R.zoek ? ['Ga mee met de kinderen', () => { tijd.tel('mee met de kinderen'); volgen(eersteKind(R)); }] : null });
const el = (naam, tekst, klas) => { const e = document.createElement(naam); if (tekst) e.textContent = tekst; if (klas) e.className = klas; return e; };
const knop = (tekst, doe, klas) => { const b = el('button', tekst, klas); b.onclick = doe; return b; };

// ---- bewaren: op elk moment, ook midden in een seizoen ----
let lokaalT = 0, kluisT = 0, begonnen = false;
function bewaar(ook) { // het spel en de speeltijd per stap
  if (test || !begonnen) return; S.boek = feed.boek; const o = { R: Q.inpakken(R), S, T: { ...tijd.netjes(), versie: VERSIE } }; schrijf(o); lokaalT = 5;
  if (ook) { kluisT = 20; kluis.schrijf('tijd/' + tijd.T.id, o.T); kluis.schrijf('spel/' + tijd.T.id, { R: JSON.stringify(o.R), T: JSON.stringify(o.T), laatst: Date.now(), versie: VERSIE, waar: tijd.T.stappen.at(-1)?.naam || '' }); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) bewaar(true); }); addEventListener('pagehide', () => bewaar(true));

// ---- gebaren op de maquette ----
let ghost = null, gebaar = null; const vingers = new Map();
const px = e => { const r = doek.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const kijkNaar = (x, z, afst, hoog) => beeld.kijk ? beeld.kijk(R, x, z, afst, hoog) : beeld.naar(x, z, afst, undefined, hoog); // een klik brengt het onderwerp altijd vrij in beeld
/* Iemand volgen gaat door tot de speler zelf op 'Stop met volgen' tikt, of tot het moment voorbij is. Slepen draait dan het beeld rond wie je volgt. Gaat de blik naar iets anders (een melding, een vondst, een venster),
   dan is dat een uitstapje: enkele tellen na de laatste aanraking gaat de camera vanzelf terug. volgt = wie de speler volgt, ook tijdens zo'n uitstapje. */
let volgt = null, volgAfst = 15, kijkTot = 0; const VOLGSTOP = 'Stop met volgen';
function losVolgen() { beeld.K.volg = null; }
function stopVolgen() { const w = volgt; volgt = beeld.K.volg = null; ontdek.mee = null; tijd.tel('stop volgen'); $('volg').hidden = true; if (R.fase === 'dagmars') $('volg').textContent = 'Verkenners volgen'; else if (R.zoek && w === R.wie[3]) { $('volg').textContent = 'Ga mee geiten zoeken'; volgen.wie = w; } else return; $('volg').hidden = false; }
function volgStap() { const K = beeld.K, k = $('volg'), venster = !$('schets').hidden || !$('blad').hidden || !$('brief').hidden || !!plekGevonden.tot || !!wachtSchets;
  if (K.volg) { volgt = K.volg; volgAfst = K.dafst; kijkTot = klok + 7; } else if (volgt?.uit) volgt = null; else if (volgt) { if (venster) kijkTot = Math.max(kijkTot, klok + 1.5); else if (klok > kijkTot) { K.volg = volgt; K.dafst = volgAfst; K.dhoog = 0; K.traag = true; } }
  if (volgt) { if (k.textContent !== VOLGSTOP) { k.textContent = VOLGSTOP; volgStap.sinds = klok; } k.hidden = venster || R.fase === 'raad'; } else if (k.textContent === VOLGSTOP) k.hidden = true; }
/* Thomas 24-12: het beeld volgt altijd de vinger of de muis. Schuiven, knijpen en draaien houden het vastgenomen punt van het land onder de vinger (beeld.houd). Draaien om iemand of om het midden werkt als een draaitafel:
   wie voor het midden vastneemt, duwt de voorkant opzij, wie erachter vastneemt de achterkant. */
function draaiBeeld(dx, dy) { const K = beeld.K, k = gebaar?.achter ? -1 : 1; K.dyaw -= dx * .006 * k; K.dkantel += dy * .004 * k; }
const achter = y => { const K = beeld.K, m = beeld.scherm(K.x, Math.max(0, hoogte(K.x, K.z)) + 1.2 + (K.hoog || 0), K.z); return y < m.y; };
function neemVast(x, y) { const K = beeld.K; if (!beeld.grijp || K.volg) return null; const W = beeld.grijp(x, y); if (W && K.traag) { K.traag = false; for (const k of ['x', 'z', 'afst', 'kantel', 'yaw', 'hoog']) K['d' + k] = K[k]; } return W; }
function sleep(x, y, dx, dy) { const K = beeld.K; if (K.volg) return draaiBeeld(dx, dy); if (gebaar.W === undefined) gebaar.W = neemVast(gebaar.x ?? x, gebaar.y ?? y); if (!gebaar.W) return schuif(dx, dy); if (volgt) kijkTot = klok + 5; K.traag = false; beeld.houd(x, y, gebaar.W); }
function schuif(dx, dy) { const K = beeld.K; if (K.volg) return draaiBeeld(dx, dy); if (volgt) kijkTot = klok + 5; K.traag = false; K.dhoog = 0; const m = K.afst / doek.clientHeight * 1.05, s = Math.sin(K.yaw), c = Math.cos(K.yaw), u = -dx * m, v = -dy * m * 1.5; K.dx += u * c + v * s; K.dz += -u * s + v * c; }
const zoom = f => { if (beeld.film) return beeld.film.zoom?.(f); /* in de aankomst kijkt de speler zelf rond */ beeld.K.dafst *= f; beeld.K.traag = false; if (volgt) kijkTot = klok + 5; tijd.tel('zoom'); };
doek.addEventListener('pointerdown', e => {
  geluid.start(); doek.setPointerCapture(e.pointerId); const [x, y] = px(e); vingers.set(e.pointerId, [x, y]);
  if (vingers.size === 1) { gebaar = { x, y, achter: achter(y), ver: 0, t: performance.now(), knop: e.button, wat: e.button !== 1 && soort && SOORTEN[soort] && SOORTEN[soort].gebaar !== 'direct' && R.fase === 'plannen' && e.button === 0 ? 'teken' : e.button > 0 || e.shiftKey ? 'draai' : 'schuif' }; if (gebaar.wat === 'teken') { const p = beeld.raak(x, y); if (werken && !(p && opGhost(p, x, y))) Object.assign(gebaar, { wat: 'schuif', leg: true }); else if (p) pakGhost(p); } }
  else if (vingers.size === 2) { if (gebaar?.wat === 'teken' && werken && ghost?.pak) eindGhost(); else if (gebaar?.wat === 'teken' && gebaar.ver < 30) { stopGhost(); werken?.ververs(); } const t = twee(); gebaar = { wat: 'twee', ver: 99, ...t, achter: achter(t.my), W: neemVast(t.mx, t.my) }; }
});
// met het werkbord: slepen aan de voorvertoning verschuift ze, tikken legt ze daar, slepen naast haar verschuift gewoon het beeld
function opGhost(p, x, y) { const v = ghost?.vorm; if (!v) return false; if (v.punten) return !!lijnwerk.dicht(v, p.x, p.z); const s = beeld.scherm(v.x, hoogte(v.x, v.z) + .6, v.z); return Math.hypot(s.x - x, s.y - y) < 40 || !!ghost.p && erin(ghost.p, p.x, p.z, .6); }
const twee = () => { const [a, b] = [...vingers.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), h: Math.atan2(b[1] - a[1], b[0] - a[0]), mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; };
doek.addEventListener('pointermove', e => {
  if (!gebaar && ghost?.zweeft && e.pointerType === 'mouse') { const p = beeld.raak(...px(e)); if (p) { ghost.a = p; Object.assign(ghost.vorm, { x: p.x, z: p.z }); if (!ghost.gedraaid) ghost.vorm.hoek = stand(p); toonGhost(); } return; }
  if (!vingers.has(e.pointerId) || !gebaar) return; const [x, y] = px(e), [ox, oy] = vingers.get(e.pointerId); vingers.set(e.pointerId, [x, y]); const dx = x - ox, dy = y - oy; gebaar.ver += Math.hypot(dx, dy);
  if (gebaar.wat === 'twee' && vingers.size === 2) { const n = twee(), K = beeld.K; zoom(gebaar.d / Math.max(20, n.d)); let dh = n.h - gebaar.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); K.dyaw += dh; sleep(n.mx, n.my, n.mx - gebaar.mx, n.my - gebaar.my); Object.assign(gebaar, n); }
  else if (gebaar.wat === 'draai') draaiBeeld(dx, dy);
  else if (gebaar.wat === 'teken') { const p = beeld.raak(x, y); if (p) sleepGhost(p, gebaar.ver > 10); }
  else if (gebaar.ver > 7) sleep(x, y, dx, dy);
});
/* Twee keer snel tikken op dezelfde plek: de camera gaat vloeiend naar wat eronder ligt. Nog eens dubbel tikken brengt de vorige blik terug. De eerste tik werkt meteen, zoals altijd; enkel de tweede wordt opgevangen.
   Ringen en bordjes vangen hun eigen tik en komen hier niet. Bij het tekenen van een bouwwerk en in de raad blijft een tik een tik. */
let vorigeTik = null, voorZoom = null;
function dubbelTik(x, y, e) { const nu = performance.now(), v = vorigeTik; vorigeTik = { x, y, t: nu, p: null, K: null }; if (soort || beeld.film || kring && R.fase === 'raad') return false; const K = beeld.K;
  if (!v || nu - v.t > 340 || Math.hypot(v.x - x, v.y - y) > 34) { vorigeTik.p = beeld.raak(x, y); vorigeTik.K = { x: K.dx, z: K.dz, afst: K.dafst, kantel: K.dkantel, hoog: K.dhoog }; return false; }
  vorigeTik = null; if (!v.p) return true; tijd.tel('dubbel getikt'); if (volgt) kijkTot = klok + 9;
  const terug = voorZoom && v.K.afst < voorZoom.afst * .7 && Math.hypot(v.p.x - voorZoom.px, v.p.z - voorZoom.pz) < voorZoom.straal; if (terug) { const z = voorZoom; voorZoom = null; beeld.naar(z.x, z.z, z.afst, undefined, z.hoog); K.dkantel = z.kantel; return true; }
  const afst = Math.max(7, v.K.afst * .38); voorZoom = v.K.afst > 9 ? { ...v.K, px: v.p.x, pz: v.p.z, straal: Math.max(6, afst) } : null; beeld.naar(v.p.x, v.p.z, afst); return true; }
const los = e => {
  if (!vingers.has(e.pointerId)) return; const [x, y] = px(e); vingers.delete(e.pointerId); const g = gebaar; if (vingers.size) { gebaar = { wat: 'niets', ver: 99 }; return; } gebaar = null; if (!g || e.type === 'pointercancel') return;
  if (g.wat === 'teken') eindGhost(); else if (g.leg) { const p = g.ver < 9 && beeld.raak(x, y); if (p) { startGhost(p); eindGhost(); } } else if (g.ver < 9 && g.knop === 0 && performance.now() - g.t < 500 && !dubbelTik(x, y, e)) tik(x, y);
};
doek.addEventListener('pointerup', los); doek.addEventListener('pointercancel', los); doek.addEventListener('contextmenu', e => e.preventDefault()); for (const g of ['mousedown', 'auxclick']) doek.addEventListener(g, e => { if (e.button === 1) e.preventDefault(); }); /* ingedrukt scrollwiel draait het beeld; de browser opent zijn eigen scrollstand niet */
doek.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) { const [x, y] = px(e), W = beeld.film ? null : neemVast(x, y); zoom(Math.exp(klem(e.deltaY, -120, 120) * (e.ctrlKey ? .008 : .0016))); if (W) beeld.houd(x, y, W); /* het punt onder de muis blijft liggen */ } else beeld.K.dyaw += e.deltaX * .003; }, { passive: false });
/* Knijpen of draaien aan het wiel boven een bordje of paneel: het spel zoomt, niet de pagina. iPhone luistert niet naar maximum-scale, dus houden we het gebaar zelf tegen. */
{ let was = 0; const d = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  addEventListener('touchstart', e => { was = e.touches.length === 2 ? d(e) : 0; if (was && e.cancelable) e.preventDefault(); }, { passive: false }); addEventListener('touchend', () => { was = 0; });
  addEventListener('touchmove', e => { if (e.touches.length < 2) return; if (e.cancelable) e.preventDefault(); if (vingers.size > 1 || !was || !beeld) return; const nu = d(e); zoom(was / Math.max(20, nu)); was = nu; }, { passive: false });
  for (const g of ['gesturestart', 'gesturechange', 'gestureend']) addEventListener(g, e => e.preventDefault(), { passive: false }); addEventListener('dblclick', e => { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); });
  addEventListener('wheel', e => { if (e.target === doek) return; if (e.ctrlKey) { e.preventDefault(); if (beeld) zoom(Math.exp(klem(e.deltaY, -120, 120) * .008)); } }, { passive: false }); }
/* eerste verkenning: de camera loopt achter de verkenners en kijkt vooruit, zodat het nieuwe land midden in beeld ligt. Wie zelf draait, houdt acht seconden zijn eigen richting. */
let marsYaw = null, marsVrij = 0; function marsKijk(dt) { const K = beeld.K, M = R.mars, w = R.wie[11], doel = R.fase === 'dagmars' && K.volg === w && (M?.naar || (M?.kijk && BOMEN.find(b => b.id === M.kijk))); if (!doel) { K.voorX = (K.voorX || 0) * Math.exp(-dt * 2); K.voorZ = (K.voorZ || 0) * Math.exp(-dt * 2); marsYaw = null; return; }
  const dx = doel.x - w.x, dz = doel.z - w.z, d = Math.hypot(dx, dz); if (marsYaw !== null && Math.abs(K.dyaw - marsYaw) > .01) marsVrij = klok + 8; if (d < 6) { marsYaw = K.dyaw; return; } const e = 1 - Math.exp(-dt * 1.2), ver = Math.min(16, d * .6); K.voorX = (K.voorX || 0) + (dx / d * ver - (K.voorX || 0)) * e; K.voorZ = (K.voorZ || 0) + (dz / d * ver - (K.voorZ || 0)) * e;
  if (klok > marsVrij) { const h = Math.atan2(-dx, -dz) - K.dyaw, q = Math.atan2(Math.sin(h), Math.cos(h)); K.dyaw += klem(q, -1, 1) * Math.min(1, dt * .9); } marsYaw = K.dyaw; }
const toets = new Set(); addEventListener('keydown', e => { if (e.target.tagName === 'TEXTAREA' || e.target.type === 'range') return; toets.add(e.key.toLowerCase()); if (e.key.toLowerCase() === 'r') draaiGhost(Math.PI / 12); if (e.key === 'Escape') { if (!$('blad').hidden && blad.sluit) blad.sluit(); else if (!$('schets').hidden) sluitSchets(); else if (!$('brief').hidden) sluitBrief(); else kies(null); } }); addEventListener('keyup', e => toets.delete(e.key.toLowerCase())); addEventListener('blur', () => toets.clear());
function toetsen(dt) { const h = k => k.some(q => toets.has(q)) ? 1 : 0, v = 620 * dt, dx = h(['a', 'q', 'arrowleft']) - h(['d', 'arrowright']), dy = h(['w', 'z', 'arrowup']) - h(['s', 'arrowdown']); if (dx || dy) schuif(dx * v, dy * v); }

// ---- tikken: kijken van dichtbij, meelopen, vragen ----
function raapStuk(i) { const af = raap(R, i); geluid.tik(3, true); tijd.tel('geholpen'); if (af) { geluid.toon([523, 659]); zeg(eersteKind(R, 1), HULP[R.nu].klaar); beeld.vuil.delen = 1; } }
function tik(x, y) {
  if (kring && R.fase === 'raad') return kring.tik(x, y);
  tijd.tel('tik'); if (volgt) kijkTot = klok + 7; const g = beeld.raak(x, y);
  if (R.fase === 'dagmars') { const v = BOMEN.find(b => b.id === R.mars.ver), s = v && beeld.scherm(v.x, hoogte(v.x, v.z) + 9, v.z), bij = s?.voor && Math.hypot(s.x - x, s.y - y) < 70 ? v : null; if (!g && !bij) return; const u = Q.stuur(R, (bij || g).x, (bij || g).z); tijd.tel('sturen'); geluid.tik(5, true); return zeg(R.wie[11], u === 'eerst' ? 'We gaan eerst bij die grote boom kijken. Daarna gaan we weer waar jij wil.' : u === 'zee' ? 'We kunnen niet over zee.' : u ? 'Dat is te ver voor vandaag. We gaan wel die kant op.' : ['Goed. We gaan die kant op.', 'We gaan daar kijken.', 'Goed, we zijn onderweg.'][Math.floor(klok) % 3]); }
  if (R.fase === 'kiezen') { const b = g && BOMEN.map(b => { const s = beeld.scherm(b.x, hoogte(b.x, b.z) + 4, b.z); return { b, d: Math.min(Math.hypot(b.x - g.x, b.z - g.z) * 6, Math.hypot(s.x - x, s.y - y)) }; }).sort((a, b) => a.d - b.d)[0]; if (b && b.d < 90) toonPlek(b.b.id); return; }
  if (soort === 'verkenners') return void (g && (werken?.tocht?.bezig ? (geluid.tik(5, true), werken.tocht.tik(g)) : zetTocht(g)));
  if (R.fase === 'uitvoeren' && R.hulp && !R.hulp.klaar) { const i = R.hulp.stuk.map(([a, b, op], i) => { const s = beeld.scherm(a, hoogte(a, b) + .3, b); return { i, op, d: s.voor && s.d < 60 ? Math.hypot(s.x - x, s.y - y) : 999 }; }).filter(q => !q.op && q.d < 42).sort((a, b) => a.d - b.d)[0]; if (i) return raapStuk(i.i); }
  let best = null; for (const [id, v] of R.actief) { const s = beeld.scherm(v.x, v.y + .6, v.z); if (!s.voor) continue; const o = v.h > 3 ? beeld.scherm(v.x, v.y - v.h + 1, v.z) : s, d = Math.min(Math.hypot(s.x - x, s.y - y), Math.hypot(o.x - x, o.y - y)), m = klem(1100 / s.d, 30, 90); if (d < m && (!best || d < best.d)) best = { id, v, d, ver: s.d }; }
  let wie = null; [...R.wie, ...R.kinderen].forEach(w => { const s = beeld.scherm(w.x, hoogte(w.x, w.z) + 1, w.z), d = Math.hypot(s.x - x, s.y - y); if (s.voor && d < klem(700 / s.d, 22, 60) && (!wie || d < wie.d)) wie = { w, d }; });
  if (best && (R.gevonden[best.id] == null || !wie)) { if (best.ver > 75) { kijkNaar(best.v.x, best.v.z, 18); return; } return R.gevonden[best.id] == null ? ontdek(best.id) : toonSchets(best.id); }
  if (R.schatten?.length && R.schatplek) { // de verzameling van de kinderen: eerst erheen, dan elk stuk apart
    const l = R.schatten.map(({ id }, i) => { const q = stukPlek(R, i), s = beeld.scherm(q.x, q.y + .1, q.z); return { id, q, d: s.voor ? Math.hypot(s.x - x, s.y - y) : 999 }; }).sort((a, b) => a.d - b.d)[0], dicht = beeld.K.afst < 11 && Math.hypot(R.schatplek.x - beeld.K.x, R.schatplek.z - beeld.K.z) < 4;
    if (dicht && l.d < 44) { const v = schat(l.id); tijd.tel('schat bekeken'); return zeg({ x: l.q.x, z: l.q.z, h: .9 }, `${v.naam}. ${v.zin}`); } if (!dicht && l.d < 30 && (!wie || l.d < wie.d)) { losVolgen(); tijd.tel('verzameling'); const S_ = R.schatplek; return beeld.naar(S_.x, S_.z, 5.5, S_.hoek); }
  }
  if (wie && volgt && wie.w !== volgt && R.fase !== 'dagmars') { tijd.tel('aangesproken'); return zeg(wie.w, W.bezigheid(R, wie.w)); } /* wie iemand volgt, blijft die volgen */
  if (wie) { if (!volgt && wie.w.kind && wie.w.doel && wie.w.bij && beeld.K.afst > 40) return beeld.naar(wie.w.x, wie.w.z, 16); volgen(wie.w); return; }
  if (g && R.fase === 'uitvoeren' && beeld.K.volg?.kind && groepVan(R, beeld.K.volg) === 0) { const u = stuurKinderen(R, g.x, g.z); tijd.tel('kinderen gestuurd'); if (!u) geluid.tik(5, true); return zeg(eersteKind(R), u || ['Goed, we gaan daar kijken!', 'Kom, die kant op!', 'Wie er eerst is!'][Math.floor(klok) % 3]); }
  if (!g) return; const p = R.plannen.find(p => !p.vernield && p.soort !== 'schaduw' && (p.klaar == null || !SOORTEN[p.soort].op) && (isLijn(p) ? langs(p.vorm.punten, 1).some(q => Math.hypot(q[0] - g.x, q[1] - g.z) < 1.4) : erin(p, g.x, g.z, .8)));
  if (p && p.klaar == null && R.fase === 'plannen') return toonPlan(p); if (p && p.klaar != null) { if (!volgt && beeld.K.afst > 45) beeld.naar(g.x, g.z, 26); const [x, z] = midden(p); tijd.tel('bouwwerk'); return zeg({ x, z }, W.overBouw(R, p, p.soort === 'rek' ? planken(R.eten) : p.soort === 'kuil' ? kuiltekst() : ''), R.fase === 'plannen' && Object.keys(SOORTEN).some(k => SOORTEN[k].op === p.soort && Q.kanSoort(R, k)) ? () => { spreker = null; $('zegt').hidden = true; werken ? werken.lijst() : kies('beter'); } : null, 'Beter maken'); } if (!volgt && beeld.K.afst > 45) beeld.naar(g.x, g.z, 26);
}
const planken = (e, kort) => `${e < .15 ? 'Het eten is op.' : e < .95 ? 'We hebben minder dan één plank eten.' : `We hebben ${['', 'één plank', 'twee planken', 'drie planken', 'vier planken', 'vijf planken', 'zes planken'][Math.min(6, Math.round(e))]} eten.`}${kort ? '' : ' Van één volle plank eten we met zijn allen één seizoen.'}`;
const kuiltekst = () => { const q = Q.kuilPeil(R); return q > .7 ? 'De waterkuil is vol.' : q > .4 ? 'Er staat genoeg water in de kuil.' : q > .14 ? 'Er staat nog maar weinig water in de kuil.' : 'De kuil is leeg. Er ligt alleen modder.'; };
let spreker = null, ballon = null, belang = null; const hoofd = w => beeld.kop?.(w) ? beeld.scherm(...beeld.kop(w)) : beeld.scherm(w.x, hoogte(w.x, w.z) + (w.kind ? 1.35 : 1.9), w.z);
function zeg(w, tekst, vraag, knopt = 'Wat stel je voor?') { spreker = { w, tot: klok + (vraag ? 9 : 5) }; $('zegtT').textContent = tekst; /* wie iets zegt krijgt een ballon met naam; uitleg over een ding is een bordje */ const naam = w.kind ? 'Een kind' : Q.GEZINNEN[w.gezin]?.een || ''; $('zegt').classList.toggle('ding', !naam); $('zegtW').replaceChildren(...naam ? [wieTeken(naam), naam] : []); $('vraag').hidden = !vraag; $('vraag').textContent = knopt; $('vraag').onclick = vraag || null; }
function volgen(w) { const K = beeld.K; if (R.fase === 'dagmars') { K.volg = R.wie[11]; K.dafst = Math.min(K.dafst, 48); K.traag = true; $('volg').hidden = true; return; } K.volg = w; volgen.laatst = w; if (beeld.schuin) K.dkantel = beeld.schuin(w.kind ? 24 : 15, .45); K.dafst = w.kind && R.fase === 'uitvoeren' ? klem(K.dafst, 20, 28) : Math.min(K.dafst, 15); K.traag = true; $('volg').hidden = true; tijd.tel('volg'); zeg(w, W.bezigheid(R, w), !w.kind && R.fase === 'plannen' ? () => vraagTip(w.gezin) : null /* raad vragen kan enkel als je er nu iets mee kan doen, niet terwijl je met iemand meegaat */); }
$('volg').onclick = () => { if (volgt && klok - (volgStap.sinds ?? 0) < 1 && $('volg').textContent === VOLGSTOP) return; /* de knop verscheen net onder de vinger */ if (volgt) return stopVolgen(); const w = R.fase === 'dagmars' ? R.wie[11] : volgen.wie || volgen.laatst; if (w) { volgen(w); volgen.wie = null; if (R.zoek) R.zoek.wacht = Math.min(R.zoek.wacht || 0, 1.5); } };
function vraagTip(gezin) { const t = W.tipVan(R, gezin); tijd.tel('tip'); spreker = null; $('zegt').hidden = true; const k = [knop('Goed', sluitBrief)]; if (t.wat && R.fase === 'plannen') k.unshift(knop('Dat doen we', () => { sluitBrief(); kies(SOORTEN[t.wat]?.op ? 'beter' : t.wat); }, 'groot')); brief({ boven: Q.GEZINNEN[t.gezin]?.een || Q.GEZINNEN[gezin].een, titel: `“${t.zin}”`, stappen: t.stappen, knoppen: k }); }

// ---- een kaartje onderaan: verslag, tip, keuze ----
let briefWeg = null;
function brief({ boven, titel, zinnen = [], stappen = [], fotos = [], knoppen = [], extra, weg, smal }) { // smal: op een laag scherm aan de kant in plaats van onderaan
  $('brief').classList.toggle('smal', !!smal);
  const f = el('div', '', 'fotos'); for (const b of fotos) { const i = new Image(); i.src = b; i.alt = ''; f.append(i); } const o = el('ol'); for (const s of stappen) o.append(el('li', s)); const r = el('div', '', 'rij'); r.append(...knoppen);
  $('brief').replaceChildren(...[boven && el('p', boven, 'klein'), titel && el('h2', titel), fotos.length && f, ...zinnen.map(z => el('p', z)), stappen.length && o, extra, r].filter(Boolean)); $('brief').hidden = false; briefWeg = weg; margeBij();
}
function sluitBrief() { if ($('brief').hidden) return; $('brief').hidden = true; const w = briefWeg; briefWeg = null; margeBij(); w?.(); }

// ---- ontdekken ----
let wachtSchets = null;
const KLEINVOND = new Set(['schildpad', 'hand', 'scherf', 'kruik', 'zwaluw', 'schelp', 'paddenstoel', 'uitzicht', 'winterbron', 'ringen']); // klein: de camera komt dichterbij
function ontdek(id) {
  const v = R.actief.get(id), mee = beeld.K.volg?.kind ? beeld.K.volg : null; if (!Q.vind(R, id)) return; ontdek.mee = mee; if (wachtSchets) { beeld.teken(R, 0, klok); neemSchets(wachtSchets.id); } geluid.toon(); tijd.tel('vondst');
  const af = v.zee ? 22 : v.lijn || v.l ? 11 : 7.5; if (v.h > 2 || v.zee || !beeld.kijk) beeld.naar(v.x, v.z, af, beeld.vrijeHoek(R, v.x, v.z, af, v.yaw ?? beeld.K.yaw), v.h ? v.h * .7 : 0); else kijkNaar(v.x, v.z, KLEINVOND.has(id) ? 6 : Math.max(af, 9), v.h ? v.h * .7 : .3); if (v.h > 2 && v.h < 3) beeld.K.dkantel = -.3; wachtSchets = { id, t: klok + 1.8 };
}
function neemSchets(id) { const s = document.createElement('canvas'); s.width = s.height = 200; const x = s.getContext('2d'), z = Math.min(doek.width, doek.height) * .62; x.filter = 'contrast(1.15) sepia(.18)'; x.drawImage(doek, (doek.width - z) / 2, (doek.height - z) / 2 + z * .06, z, z, 0, 0, 200, 200); S.schetsen[id] = s.toDataURL('image/jpeg', .72); }
function toonSchets(id) { const v = vondst(id); $('schetsB').src = S.schetsen[id] || ''; $('schetsT').textContent = v.titel; $('schetsZ').textContent = v.zin; $('schetsG').textContent = nut(v); $('schetsG').className = v.gevolg ? '' : 'mooi'; $('schets').hidden = false; margeBij(); }
const nut = v => v.gevolg ? `Nut: ${v.gevolg[0].toLowerCase()}${v.gevolg.slice(1)}` : v.weet || '', sluitSchets = () => { $('schets').hidden = true; margeBij(); const mee = ontdek.mee; ontdek.mee = null; if (mee && R.fase === 'uitvoeren') return volgen(mee); if (beeld.K.dafst < 12) { beeld.K.dafst = 20; beeld.K.traag = true; } }; $('schetsX').onclick = sluitSchets;

// ---- de eerste verkenning, en dan de plek kiezen ----
function toonMars() {
  klaarzetten('dagmars'); kop(); margeBij(); $('volg').textContent = 'Verkenners volgen'; tijd.stap(...stapNaam()); beeld.K.dafst = 48; volgen(R.wie[11]);
  if (!R.ontdekt.length) { const uit = () => stem('Een verkenner', 'Tik op het land. Dan gaan we daar kijken. We zoeken drie plekken.'); brief({ boven: 'Een verkenner', titel: 'Wijs jij ons de weg?', zinnen: ['We zoeken een plek voor ons kamp: met water, gras voor de geiten en een grote oude boom.', 'Tik op het land. Dan gaan we daar kijken. Er zijn drie goede plekken, ver uit elkaar. Als we ze alle drie gevonden hebben, mag jij kiezen.', 'Doe je niets, dan zoeken we zelf.'], knoppen: [knop('Goed', sluitBrief, 'groot')], weg: uit }); } bewaar(true);
}
function plekGevonden(b) { tijd.tel(b.id + ' gevonden', Math.round(tijd.T.stappen.at(-1)?.s || 0)); geluid.toon(); stem('Een verkenner', `${AARD[b.id].vond} ${['', 'Nu nog twee plekken.', 'Nu nog één plek.', 'We hebben ze alle drie gevonden.'][R.ontdekt.length]}`); { const s = beeld.stand?.(R, b.x, b.z, { d: [26, 34], el: [.2, .28, .38], u: .32, v: -.3, lucht: .24, diep: .36 }); if (s) { beeld.naar(s.x, s.z, s.afst, s.camYaw, s.hoog); beeld.K.dkantel = s.kantel; } else beeld.naar(b.x, b.z, 38); } plekGevonden.b = b; plekGevonden.tot = klok + 6; } // eerst de boom zelf goed in beeld, dan weer mee met de verkenners
const klein = t => t[0].toLowerCase() + t.slice(1);
function plekkeuze() { klaarzetten('kiezen'); kop(); const r = el('div', '', 'keuzes'); for (const b of BOMEN) r.append(knop(b.naam, () => toonPlek(b.id))); const laag = innerHeight <= 480, [x, z, staand, breed, yaw] = KIJK.keuze, S0 = innerWidth < innerHeight && KIJK.keuzeStaand; if (S0) { beeld.K.verst = 340; beeld.naar(...S0); } else beeld.naar(x - (laag ? 20 : 0), z, innerWidth < innerHeight ? staand : breed, yaw); beeld.K.dkantel = .15; /* alle drie de bomen samen in beeld, naast de knoppen en boven de kaart */ brief({ smal: true, boven: 'Een bewoner', titel: 'Waar maken we ons kamp?', zinnen: ['We hebben drie goede plekken gevonden. Elke plek heeft een oude boom. Daar slapen we onder.', 'Tik op een plek om ze te bekijken.'], extra: r }); bewaar(true); }
function toonPlek(id) {
  const b = BOMEN.find(q => q.id === id), f = Q.plekFeiten(R, id); beeld.naar(b.x, b.z, 38); tijd.tel(id);
  brief({ boven: 'Een verkenner', titel: b.naam, zinnen: [`Goed: ${klein(AARD[id].goed)}`, `Minder goed: ${klein(AARD[id].slecht)}`, `Zo ver is het lopen: water ${f.water} m, hout ${f.hout} m, strand ${f.strand} m.`], knoppen: [knop('Andere plek', plekkeuze), knop('Hier komt het kamp', () => { Q.kiesKamp(R, id); beeld.K.verst = 0; geluid.toon([330, 440]); sluitBrief(); naarPlannen(); }, 'groot')] });
}

// ---- plannen ----
let soort = null, werken = null; const mensen = n => `${n} ${n === 1 ? 'mens' : 'mensen'}`;
const plannenVan = k => R.plannen.filter(p => p.soort === k && !p.vernield), openVan = k => plannenVan(k).filter(p => p.klaar == null);
function bouwSoorten() { // één kaart per taak: beeld, en plaatsen voor de mensen
  if (werken) return werken.ververs();
  const V = VERZAMEL[R.wijze], l = [
    { k: 'eten', naam: 'Eten zoeken', staat: V.naam, plaatsen: Math.max(R.eters, V.vol), vol: R.eters, gepland: R.eters > 0 },
    { k: 'hout', naam: 'Hout halen', staat: houtStaat(), plaatsen: Math.max(houtMensen() + (houtMensen() < 6 ? 1 : 0), 2), vol: houtMensen(), gepland: houtMensen() > 0 },
    { k: 'verkenners', naam: 'Verkenners', staat: R.tochtDoel ? 'Ze gaan waar jij koos' : 'Kies waarheen', plaatsen: 2, vol: 2, vast: true, gepland: !!R.tochtDoel }];
  { const o = beterOpen(), kan = Object.keys(SOORTEN).filter(k => SOORTEN[k].op && Q.kanSoort(R, k)).length, vol = o.reduce((s, p) => s + (p.ploeg || 0), 0); if (o.length || kan) l.push({ k: 'beter', naam: 'Beter maken', gepland: o.length > 0, plaatsen: o.reduce((s, p) => s + Math.max(p.ploeg || 0, Q.nodig(R, p)), 0), vol, staat: !o.length ? 'Kies wat er beter kan' : !vol ? 'Wacht op mensen' : `${o.length} gekozen` }); }
  for (const [k, S] of Object.entries(SOORTEN)) { if (S.op) continue;
    const o = openVan(k), n = plannenVan(k).length, kan = Q.kanSoort(R, k) && (S.max > n || k === soort); if (!kan && !o.length) continue; const vol = o.reduce((s, p) => s + (p.ploeg || 0), 0);
    l.push({ k, naam: S.naam, gepland: o.length > 0, plaatsen: o.reduce((s, p) => s + Math.max(p.ploeg || 0, Q.nodig(R, p)), 0), vol, staat: !o.length ? n ? 'Nog één bouwen?' : 'Kies een plek' : o.some(p => Q.wachtOpBalken(R, p)) ? 'Wacht op balken' : !vol ? 'Wacht op mensen' : o.length === 1 && !Q.belofte(R, o[0]).ok ? belofteZin(R, o[0]).kort : o.length > 1 || (n < S.max && S.max > 1 && kan) ? `${o.length} gekozen${kan && n < S.max ? ', meer kan' : ''}` : 'Plek gekozen' });
  }
  l.sort((a, b) => (b.k === 'weide' && !b.gepland) - (a.k === 'weide' && !a.gepland)); for (const q of l) q.gekozen = q.k === soort; tekenTaken($('soorten'), l, { kies: tikTaak, mens: zetMens });
}
// ---- beter maken: wat er al staat, krijgt er iets bij ----
const beterOpen = () => R.plannen.filter(p => SOORTEN[p.soort].op && p.klaar == null && !p.vernield);
function beterBij() {
  const l = Object.entries(SOORTEN).filter(([k, S]) => S.op && (Q.kanSoort(R, k) || openVan(k).length)); $('beterR').replaceChildren(...l.map(([k, S]) => {
    const o = openVan(k), r = el('div', '', 'houtrij'), t = el('p'), w = Q.raming(R, o[0] || Q.maakPlan(R, k)), werk = el('small', '', 'werk'); werk.innerHTML = werkIn(w.handen); t.append(el('b', S.een), el('small', S.nut), werk);
    const tel = el('div', '', 'tel'), min = knop('−', () => zetBeter(k, -1)), plus = knop('+', () => zetBeter(k, 1)); min.disabled = !o.some(p => p.begonnen == null); plus.disabled = !Q.kanSoort(R, k); min.id = 'b-' + k; plus.id = 'B-' + k; min.setAttribute('aria-label', `Niet doen: ${S.een}`); plus.setAttribute('aria-label', `Wel doen: ${S.een}`); tel.append(min, el('b', String(o.length)), plus); r.append(t, tel); return r;
  })); margeBij();
}
function zetBeter(k, d) {
  if (d > 0) { const u = Q.plan(R, k); if (u.fout) return; const [x, z] = midden(u.plan); beeld.naar(x, z, 26); tijd.tel('beter ' + k); $('beterT').textContent = u.plan.ploeg ? '' : 'Iedereen heeft al werk. Dit gebeurt enkel als er tijd over is.'; }
  else { const p = openVan(k).reverse().find(p => p.begonnen == null); if (p) Q.schrap(R, p.id); $('beterT').textContent = ''; } geluid.tik(5, true); beeld.vuil.planten = beeld.vuil.delen = 1; beterBij(); handenBij();
}
$('beterKlaar').onclick = () => { geluid.tik(5, true); kies(null); };
// ---- wat het werkbord vraagt (bordjes en werklijst, als maakWerken er een geeft) ----
const WERK = {
  klaar(naam) { tijd.tel(naam); geluid.tik(5, true); Object.assign(beeld.vuil, { planten: 1, delen: 1 }); handenBij(); },
  eten(d, w) { R.eters = klem(R.eters + d, 0, 6); if (w) R.wijze = w; Q.verdeel(R); if (w) toonGroei(w); this.klaar(w || 'eten'); },
  hout(k, d) { Q.zetHaal(R, k, d); this.klaar('hout ' + k); },
  meehelp(aan) { Q.zetMeehelp(R, aan); this.klaar('verkenners'); },
  ploeg(p, d) { Q.zetPloeg(R, p, d); this.klaar(d > 0 ? 'mens erbij' : 'mens weg'); },
  schrap(p) { Q.schrap(R, p.id); this.klaar('geschrapt'); },
  eerst(p) { R.eerst = p ? p.id : null; if (p && R.fase === 'uitvoeren') Q.voorrang(R, p.id); if (p && R.fase === 'plannen' && !p.ploeg && !Q.wachtOpBalken(R, p) && (Q.ploegVrij(R) >= 1 || Q.maakVrij(R))) p.ploeg = 1; this.klaar(p ? 'eerst dit' : 'vlag weg'); }, // wie de vlag krijgt, heeft minstens één mens
  beter(k) { const u = Q.plan(R, k); if (u.fout) return; const [x, z] = midden(u.plan); this.klaar('beter ' + k); beeld.naar(x, z, 26); werken.open('p' + u.plan.id); },
  plaats(k) { geluid.tik(5, true); werken.sluit(); kies(k); },
  ruimte() { margeBij(); },
  /* vrij bouwen: de voorvertoning staat in de wereld, het werkbord toont of het kan en waar het goed kan */
  vorm: k => { const g = GROOT[k]; return { x: R.kamp.x + 8, z: R.kamp.z + 6, hoek: 0, ...(g ? { b: g[0], d: g[1] } : {}) }; }, plekken: [],
  stand() {
    const S = SOORTEN[soort]; if (!S) return null; const g = ghost?.soort === soort ? ghost : null, lijn = S.gebaar === 'lijn', n = plannenVan(soort).length, naam = lijn && g ? `${S.naam}, ${Math.round(lijnlengte(g.vorm.punten))} m` : S.max > 1 ? `${S.naam} ${n + 1} van ${S.max}` : S.naam;
    if (!g) return { naam, kan: false, reden: '', wacht: lijn ? S.uitleg : 'Tik op het land.', draai: false, plekken: [] };
    const kies = (l, aan, doe) => l.map(k => ({ naam: k.naam, mens: k.mens, aan: aan(k), doe: () => doe(k) })), M = MATEN[soort], G = gewassenVan(soort);
    return { naam, soort, mist: g.fout || !g.p ? [] : Q.raming(R, g.p).mist.filter(m => m !== 'balk'), kan: !g.fout && !!g.p, maar: !g.fout && g.over > 0 ? `${g.over} ${g.over > 1 ? 'werkers' : 'werker'} te weinig` : '', reden: g.fout || g.zin || '', draai: soort === 'bank', mens: g.fout || !g.p ? 0 : g.gewas ? 1 : Math.max(1, Q.nodig(R, g.p)), knop: S.gebaar === 'direct' ? 'Doen' : 'Hier bouwen',
      keuzes: [M && kies(M.map(m => ({ ...m, mens: WERK.maatMens?.[m.naam] })), m => m.b === GROOT[soort][0], m => { GROOT[soort] = [m.b, m.d]; Object.assign(ghost.vorm, { b: m.b, d: m.d }); WERK.zoekPlekken(); toonGhost(true); eindGhost(); }), G.length > 1 && kies(G.map(k => ({ ...GEWASSEN[k], k })), q => q.k === g.gewas, q => { ghost.gewas = q.k; tijd.tel(q.k); toonGhost(true); keur(); })].filter(Boolean),
      plekken: lijn && !g.pak ? lijnwerk.plekken.map(q => ({ plek: [q.x, q.z, .4], tekst: q.tekst, let: false, hier: lijnwerk.dicht(g.vorm, q.x, q.z) })) : g.pak || S.op || S.gebaar === 'direct' ? [] : this.plekken.map(q => ({ plek: [q.x, q.z, .4], tekst: q.tekst, let: q.let, vondst: q.vondst, hier: Math.hypot(q.x - g.vorm.x, q.z - g.vorm.z) < 2.5 })) };
  },
  zoekPlekken() { this.plekken = goedePlekken(R, soort, vormOp); const M = MATEN[soort]; this.maatMens = {}; if (M) for (const m of M) try { this.maatMens[m.naam] = Math.max(1, Q.nodig(R, Q.maakPlan(R, soort, { ...this.vorm(soort), ...(ghost?.vorm ?? {}), b: m.b, d: m.d }))); } catch { /* dan staat er geen aantal bij */ } },
  zet(q) { if (q.punten) { ghost.vorm.punten = lijnwerk.op(q.punten); toonGhost(true); return keur(); } Object.assign(ghost.vorm, { x: q.x, z: q.z, hoek: q.hoek }); ghost.hoek = q.hoek; ghost.gedraaid = false; toonGhost(true); keur(); },
  /* alle voorgestelde plekken samen in beeld */
  overzicht() { const L = [...this.plekken, R.kamp], x = L.map(q => q.x), z = L.map(q => q.z), a = Math.min(...x), b = Math.max(...x), c = Math.min(...z), d = Math.max(...z); beeld.naar((a + b) / 2, (c + d) / 2, klem(Math.hypot(b - a, d - c) * (innerWidth < innerHeight ? 1.9 : 1.25), 32, 90)); },
  bouw: { kies: k => WERK.plaats(k), naar: i => { geluid.tik(5, true); WERK.zet((SOORTEN[soort]?.gebaar === 'lijn' ? lijnwerk : WERK).plekken[i]); }, draai: () => draaiGhost(Math.PI / 4), bevestig: () => $('ja').onclick(), stop: () => { geluid.tik(5, true); kies(null); } },
};
const MATEN = { weide: [{ naam: 'Klein', b: 7.8, d: 7.6 }, { naam: 'Gewoon', b: 9, d: 8 }, { naam: 'Groot', b: 12, d: 10 }], akker: [{ naam: 'Klein', b: 4.5, d: 3.6 }, { naam: 'Gewoon', b: 6, d: 4.5 }, { naam: 'Groot', b: 7.6, d: 5.7 }] }; MATEN.moes = [{ naam: 'Gewoon', b: 10.5, d: 8 }, { naam: 'Groot', b: 12.5, d: 9 }, { naam: 'Heel groot', b: 14, d: 10.5 }]; // drie stroken naast elkaar
// ---- hout halen: vier soorten, met wat er ligt en wat de gekozen plannen nog vragen ----
const houtMensen = () => Object.values(R.haal).reduce((a, b) => a + b, 0), KORT = W.seizoenen;
const teKort = () => { const n = Q.houtNodig(R); return Object.fromEntries(Object.keys(n).map(k => [k, Math.max(0, n[k] - Q.ligt(R, k))])); };
function houtStaat() { const t = teKort(); return t.balk && !R.haal.balk ? `Nog ${t.balk} balken nodig` : houtMensen() ? Object.keys(R.haal).filter(k => R.haal[k]).map(k => Q.HOUT[k].naam).join(', ') : R.hout < Q.brandt(R, R.sz) ? 'Te weinig brandhout' : 'Kies welk hout'; }
const houtKeuze = d => { const t = teKort(); return d > 0 ? t.balk ? 'balk' : R.hout < Q.brandt(R, R.sz) + Q.brandt(R, R.sz + 1) ? 'brand' : 'balk' : ['twijg', 'knot', 'brand', 'balk'].find(k => R.haal[k]); }; // waar iemand bij komt of weg gaat als je op de kaart zelf tikt
const HOUTBEELD = { brand: '<path d="M4 28h15M23 28h15M9 20h15M27 20h11M15 12h15" stroke-width="7"/>', twijg: '<path d="M4 31C14 21 28 13 40 5M5 26c10-6 22-14 34-14M9 33c10-10 20-12 31-13M6 30C16 16 24 9 33 3" stroke-width="2"/>', knot: '<path d="M3 27h38M4 20h36M2 13h38M5 6h34" stroke-width="3.5"/>', balk: '<path d="M2 25h40M4 11h38" stroke-width="10"/>' };
function houtBij() {
  const t = teKort(); $('houtR').replaceChildren(...Object.entries(Q.HOUT).map(([k, H]) => {
    const n = R.haal[k], r = el('div', '', 'houtrij'), p = el('p'), q = Q.houtSchatting(R, k, n), tel = el('div', '', 'tel'); r.innerHTML = `<svg viewBox="0 0 44 34" fill="none" stroke="currentColor" stroke-linecap="round">${HOUTBEELD[k]}</svg>`;
    const komt = n ? k === 'brand' ? ` Er komt ongeveer ${KORT(q)} bij.` : ` Er komen er ongeveer ${Math.round(q)} bij.` : ''; p.append(el('b', H.naam), el('small', (k === 'brand' ? R.hout <= 0 ? 'Er is geen brandhout meer.' : `Het vuur heeft genoeg voor ${KORT(R.hout)}.` : `${Q.ligt(R, k) ? `Er liggen er ${Math.round(Q.ligt(R, k))}.` : 'Er liggen er geen.'}${t[k] ? k === 'balk' ? ` Je plannen vragen er nog ${t[k]}.` : ' De bouwers halen ze dan zelf.' : ''}`) + komt), el('small', H.voor));
    const min = knop('−', () => zetHout(k, -1)), plus = knop('+', () => zetHout(k, 1)); min.disabled = !n; min.id = 'h-' + k; plus.id = 'H-' + k; min.setAttribute('aria-label', `Eén minder voor ${H.naam}`); plus.setAttribute('aria-label', `Eén meer voor ${H.naam}`); tel.append(min, el('b', String(n)), plus); r.append(p, tel); return r;
  })); const e = ['balk', 'brand', 'knot', 'twijg'].find(k => R.haal[k]); $('houtT').textContent = e ? `De ezel gaat mee voor ${{ balk: 'de balken', brand: 'het brandhout', knot: 'de dunne palen', twijg: 'de twijgen' }[e]}. Hij draagt veel meer dan één mens.` : 'De ezel gaat mee met wie het zwaarste hout haalt.'; margeBij();
}
function zetHout(k, d) { const van = d > 0 && Q.ploegVrij(R) < 1 && Q.maakVrij(R); if (!Q.zetHaal(R, k, d)) { geluid.tik(8, false); return void ($('houtT').textContent = 'Iedereen heeft al werk. Haal eerst iemand weg bij een andere taak.'); } geluid.tik(5, true); tijd.tel('hout ' + k); houtBij(); handenBij(); if (van) tipBij(weg(van)); }
$('houtKlaar').onclick = () => { geluid.tik(5, true); kies(null); };
function tikTaak(k) { // het beeld: een plek kiezen, of kijken naar wat er al staat
  if (soort === k) return kies(null); const o = SOORTEN[k] && openVan(k); if (o?.length && !(Q.kanSoort(R, k) && SOORTEN[k].max > plannenVan(k).length)) { toonPlan(o[0]); const [x, z] = midden(o[0]); return beeld.naar(x, z, 30); } kies(k);
}
const weg = p => `Die mens komt van ${HET[p.soort]}.`;
function zetMens(k, d) {
  tijd.tel(d > 0 ? 'mens erbij' : 'mens weg'); const van = d > 0 && ['eten', 'hout'].includes(k) && Q.ploegVrij(R) < 1 && Q.maakVrij(R); if (d > 0 && Q.ploegVrij(R) < 1) { geluid.tik(8, false); return tipBij('Iedereen heeft al werk. Haal eerst iemand weg bij een andere taak.'); }
  geluid.tik(5, true); if (k === 'eten') { R.eters = klem(R.eters + d, 0, 6); Q.verdeel(R); if (soort === 'eten') etenBij(); } else if (k === 'hout') { const h = houtKeuze(d); if (h) Q.zetHaal(R, h, d); if (soort === 'hout') houtBij(); } else { const o = k === 'beter' ? beterOpen() : openVan(k), p = d > 0 ? o.find(p => (p.ploeg || 0) < Q.nodig(R, p)) : o.reverse().find(p => p.ploeg > 0); if (p) Q.zetPloeg(R, p, d); }
  handenBij(); tipBij(van && weg(van));
}
function kies(k) {
  if (lijnNu()) beeld.K.dkantel = 0; soort = k; stopGhost(); $('eten').hidden = k !== 'eten'; $('hout').hidden = k !== 'hout'; $('beter').hidden = k !== 'beter'; if (k) { $('brief').hidden = true; briefWeg = null; } bouwSoorten(); document.body.classList.toggle('tekent', !!k); doek.style.cursor = k ? 'crosshair' : '';
  if (k === 'eten') etenBij(); else if (k === 'hout') houtBij(); else if (k === 'beter') { $('beterT').textContent = ''; beterBij(); } else if (k === 'verkenners') { const D = beeld.K; if (D.dafst < 110) beeld.naar(R.kamp.x, R.kamp.z - 14, 150); } else if (k && SOORTEN[k].gebaar === 'direct') { ghost = { soort: k, vorm: {} }; toonGhost(true); if (ghost.p) beeld.naar(ghost.p.vorm.x, ghost.p.vorm.z, 26); keur(); } else if (k) { if (beeld.K.dafst > 70 || beeld.tafereel) /* het openingsbeeld van de ochtend kijkt laag: om te bouwen gaat de camera omhoog */ beeld.naar(R.kamp.x, R.kamp.z, 46); if (werken || SOORTEN[k].gebaar !== 'lijn') voorstel(); }
  tipBij(); requestAnimationFrame(margeBij);
}
const tipBij = t => { $('tip').textContent = t || (soort === 'verkenners' ? 'Waar gaan de verkenners kijken? Tik op de kaart. Ze zoeken eten, bouwmateriaal en een plek voor het dorp.' : soort === 'eten' ? 'Hoeveel mensen gaan eten zoeken? Zij kunnen dan niet bouwen.' : soort === 'hout' ? 'Welk hout halen we, en met hoeveel mensen?' : soort === 'beter' ? 'Wat er al staat, kan beter worden. Wat kiezen we?' : soort ? SOORTEN[soort].uitleg : !Q.open(R).some(p => p.soort === 'weide') && R.nu === 0 ? 'Maak eerst een geitenweide.' : Q.open(R).length ? 'Kies nog iets, of begin het seizoen. Tik op een blauw plan om het te veranderen.' : 'Wat gaan we dit seizoen maken? Kies hieronder.'); };
function zetTocht(g) { const d = Math.hypot(g.x - R.kamp.x, g.z - R.kamp.z); if (d > 135) return tipBij('Dat is te ver. Kies een plek dichter bij het kamp.'); if (hoogte(g.x, g.z) < .3) return tipBij('Dat is zee. Kies een plek op het land.'); R.tochtDoel = { x: g.x, z: g.z }; geluid.tik(5, true); tijd.tel('tochtdoel'); kies(null); tipBij('De verkenners gaan daar kijken. Volgend seizoen vertellen ze wat ze vonden.'); }
function etenBij() {
  const q = Q.opbrengst(R), k = W.planken, V = VERZAMEL[R.wijze];
  $('etenK').replaceChildren(...verzamelNu(R).map(w => { const b = knop(VERZAMEL[w].naam, () => { tijd.tel(w); zetEten(0, w); toonGroei(w); }); b.setAttribute('aria-pressed', w === R.wijze); b.id = 'w-' + w; return b; }));
  $('etenZ').textContent = V.zin; $('etenN').textContent = R.eters; $('etenT').textContent = `${R.eters ? `${mensen(R.eters)} ${R.eters > 1 ? 'gaan' : 'gaat'} ${V.bezig}. Dat geeft ${k(q)} eten.` : 'Niemand zoekt eten.'}${R.eters > V.vol ? ` Meer dan ${mensen(V.vol)} sturen helpt niet.` : ''} We hebben nu ${(Math.round(R.eten * 2) / 2).toString().replace('.', ',')} planken. Elk seizoen eten we één plank op.`; margeBij();
}
$('etenKlaar').onclick = () => { geluid.tik(5, true); kies(null); tipBij(R.eters ? `Afgesproken: ${mensen(R.eters)} ${R.eters > 1 ? 'gaan' : 'gaat'} ${VERZAMEL[R.wijze].bezig}.` : 'Afgesproken: niemand zoekt eten.'); };
function toonGroei(w) { const q = w === 'vissen' ? null : w === 'kaas' ? R.plannen.find(p => p.soort === 'weide')?.vorm : R.oogst[w]; if (q) beeld.naar(q.x, q.z, 22, beeld.vrijeHoek(R, q.x, q.z, 24, beeld.K.yaw)); }
function zetEten(n, w) { const van = n > 0 && R.eters < 6 && Q.ploegVrij(R) < 1 && Q.maakVrij(R); if (n > 0 && Q.ploegVrij(R) < 1) return void ($('etenT').textContent = 'Iedereen heeft al werk. Haal eerst iemand weg bij een andere taak.'); R.eters = klem(R.eters + n, 0, 6); if (w) R.wijze = w; Q.verdeel(R); etenBij(); handenBij(); if (van) tipBij(weg(van)); } $('etenMin').onclick = () => zetEten(-1); $('etenPlus').onclick = () => zetEten(1);
const GROOT = { weide: [9, 8], akker: [6, 4.5], moes: [10.5, 8] }, stand = p => ({ vlak: hoogtelijn, gebouw: richting })[SOORTEN[soort].gebaar]?.(p) ?? (soort === 'bank' ? richting(p) : 0);
const lijnwerk = maakLijnwerk({ R: () => R, get beeld() { return beeld; }, vorm: () => ghost?.vorm, bij: () => toonGhost(), klaar: () => { toonGhost(true); keur(); kaderLijn(); }, px: e => px(e) });
const lijnNu = () => !!werken && !!ghost && !ghost.bestaand && SOORTEN[ghost.soort]?.gebaar === 'lijn';
/* een lijn plaats je van bovenaf, met de hele zone in beeld; valt een uiteinde weg, dan schuift het beeld mee */
function kaderLijn(altijd) {
  const L = ghost.vorm.punten, onder = document.querySelector('.wb-plaats')?.getBoundingClientRect().top || innerHeight - 200, weg = q => { const s = beeld.scherm(q[0], hoogte(...q), q[1]); return !s.voor || s.x < 44 || s.x > innerWidth - 44 || s.y < 90 || s.y > onder - 34; }; if (!altijd && !weg(L[0]) && !weg(L.at(-1))) return;
  const P = [...L, ...(altijd ? lijnwerk.plekken[0]?.punten ?? [] : [])], x = P.map(q => q[0]), z = P.map(q => q[1]), b = Math.max(...x) - Math.min(...x), d = Math.max(...z) - Math.min(...z), c = document.querySelector('.wb-plaats') && !altijd ? 1.15 : 1;
  beeld.naar((Math.max(...x) + Math.min(...x)) / 2, (Math.max(...z) + Math.min(...z)) / 2, klem(Math.hypot(b, d) * (innerWidth < innerHeight ? 2.6 : 1.9) * c, 24, 60)); beeld.K.dkantel = .7;
}
function voorstelLijn() {
  ghost = { soort, vorm: { punten: lijnwerk.begin(soort) } }; kaderLijn(true); toonGhost(true); keur();
}
function voorstel() {
  if (werken && SOORTEN[soort].gebaar === 'lijn') return voorstelLijn();
  if (werken) { WERK.zoekPlekken(); const q = WERK.plekken[0], v = q ? vormOp(q) : vormOp({ x: R.kamp.x + 6, z: R.kamp.z + 4 }); ghost = { soort, vorm: v, hoek: v.hoek, a: { x: v.x, z: v.z }, gewas: gewassenVan(soort)[0] }; toonGhost(true); WERK.overzicht(); return keur(); }
  // meteen iets tonen: de dichtste plek bij het kamp waar het kan. Met de muis volgt de voorvertoning daarna de wijzer.
  const o = soort === 'weide' ? buren(R)[0] || R.kamp : R.kamp; let v = null; for (let r = 3; r < 32 && !v; r += 1.5) for (let a = 0; a < 6.28; a += .4) { const p = { x: o.x + Math.sin(a) * r, z: o.z + Math.cos(a) * r }, q = vormOp(p); if (!plekFout(soort, q, R)) { v = q; break; } }
  ghost = { soort, vorm: v || vormOp({ x: o.x + 6, z: o.z + 4 }), gewas: gewassenVan(soort)[0], zweeft: !gsm }; ghost.a = { x: ghost.vorm.x, z: ghost.vorm.z }; ghost.hoek = ghost.vorm.hoek; toonGhost(true); const s = beeld.scherm(ghost.vorm.x, hoogte(ghost.vorm.x, ghost.vorm.z), ghost.vorm.z); if (gsm || !s.voor || s.x < 60 || s.x > innerWidth - 90 || s.y < 120 || s.y > innerHeight - 230) beeld.naar(ghost.vorm.x, ghost.vorm.z, Math.min(beeld.K.dafst, 40)); if (gsm) keur();
}
const vormOp = (p, hoek) => { const v = { x: p.x, z: p.z, hoek: hoek ?? stand(p) }, g = GROOT[soort]; if (g) [v.b, v.d] = g; return v; };
function pakGhost(p) { // druk je op de voorvertoning zelf, dan schuif je ze; druk je ernaast, dan komt ze daar
  if (lijnNu()) { ghost.pak = [p.x, p.z]; ghost.rust = false; return; }
  const g = ghost; if (g?.vorm && !g.zweeft && !g.vorm.punten && g.p && (werken || erin(g.p, p.x, p.z, .4))) { g.pak = [g.vorm.x - p.x, g.vorm.z - p.z]; $('keur').hidden = true; g.rust = false; return; } startGhost(p);
}
function startGhost(p) {
  if (lijnNu()) { const m = ghost.vorm.punten[ghost.vorm.punten.length >> 1]; return lijnwerk.schuif(ghost.vorm, p.x - m[0], p.z - m[1]); } /* een tik legt de hele lijn daar */
  const oud = ghost?.soort === soort ? ghost : null, hoek = oud?.gedraaid ? oud.vorm.hoek : undefined; ghost = { soort, a: p, gewas: oud?.gewas || gewassenVan(soort)[0], gedraaid: !!oud?.gedraaid }; $('keur').hidden = true;
  ghost.vorm = SOORTEN[soort].gebaar === 'lijn' ? { punten: [[p.x, p.z]] } : vormOp(p, hoek); ghost.hoek = ghost.vorm.hoek; toonGhost();
}
function draaiGhost(d, vast) { if (!ghost?.vorm || ghost.vorm.punten || ghost.bestaand || SOORTEN[ghost.soort].gebaar === 'direct') return; ghost.vorm.hoek = ghost.hoek = vast ?? ghost.vorm.hoek + d; ghost.gedraaid = true; toonGhost(vast == null); if (rustig() && vast == null) keur(); }
const rustig = () => werken ? !!ghost?.rust : !$('keur').hidden; // de voorvertoning ligt stil en is gekeurd
const hoogtelijn = p => { const h = helling(p.x, p.z, 4); let a = Math.atan2(-h.gx, -h.gz) || 0; return h.s < .02 ? 0 : a; }; // gevel evenwijdig met de helling, front naar het dal
function richting(p) { const q = R.plannen.filter(q => ['hut', 'afdak'].includes(q.soort) && !q.vernield).map(q => ({ q, d: Math.hypot(q.vorm.x - p.x, q.vorm.z - p.z) })).sort((a, b) => a.d - b.d)[0]; return q && q.d < 13 ? q.q.vorm.hoek : hoogtelijn(p); }
function sleepGhost(p, echt) {
  if (!ghost) return; const g = SOORTEN[ghost.soort].gebaar, a = ghost.a, v = ghost.vorm; if (ghost.pak) { if (v.punten) { lijnwerk.schuif(v, p.x - ghost.pak[0], p.z - ghost.pak[1]); ghost.pak = [p.x, p.z]; } else { v.x = p.x + ghost.pak[0]; v.z = p.z + ghost.pak[1]; } return toonGhost(); }
  if (g === 'lijn' && werken) return;
  if (g === 'lijn') { const q = v.punten.at(-1); if (Math.hypot(q[0] - p.x, q[1] - p.z) > 1.3) v.punten.push([p.x, p.z]); }
  else if (g === 'vlak') { if (!echt) return; const [u, w] = lokaal({ x: a.x, z: a.z, hoek: ghost.hoek }, p.x, p.z), b = klem(Math.abs(u), ghost.soort === 'weide' ? 7.6 : 3.6, ghost.soort === 'weide' ? 14 : 9), d = klem(Math.abs(w), ghost.soort === 'weide' ? 7.6 : 3.6, ghost.soort === 'weide' ? 12 : 7), c = Math.cos(ghost.hoek), s = Math.sin(ghost.hoek), mu = (Math.sign(u) || 1) * b / 2, mw = (Math.sign(w) || 1) * d / 2; Object.assign(v, { x: a.x + mu * c + mw * s, z: a.z - mu * s + mw * c, b, d }); }
  else { v.x = p.x; v.z = p.z; if (!ghost.gedraaid) v.hoek = stand(p); }
  toonGhost();
}
let ghostT = 0;
function toonGhost(nu) { if (!ghost) return; if (!nu && performance.now() - ghostT < 45) return; ghostT = performance.now(); ghost.fout = plekFout(ghost.soort, ghost.vorm, R) || (lijnNu() ? lijnwerk.fout(ghost.vorm.punten) : ''); try { ghost.p = Q.maakPlan(R, ghost.soort, ghost.vorm, ghost.gewas); } catch { ghost.p = null; } beeld.proef(ghost.p, ghost.fout); if (werken && !ghost.bestaand) { ghost.rust = false; ghost.zin = ''; werken.ververs(); } }
function eindGhost() {
  if (!ghost) return; ghost.pak = null; const v = ghost.vorm; if (!werken && v.punten && v.punten.length > 3) { const u = [v.punten[0]]; for (let i = 1; i < v.punten.length - 1; i++) u.push([(v.punten[i - 1][0] + v.punten[i][0] * 2 + v.punten[i + 1][0]) / 4, (v.punten[i - 1][1] + v.punten[i][1] * 2 + v.punten[i + 1][1]) / 4]); u.push(v.punten.at(-1)); v.punten = u; }
  toonGhost(true); if (ghost.fout && !v.punten) for (const d of [.8, 1.6, ...(ghost.soort === 'weide' ? [2.6, 3.8, 5] : [])]) { let ok = false; for (let a = 0; a < 6.28 && !ok; a += .52) { const q = { ...v, x: v.x + Math.sin(a) * d, z: v.z + Math.cos(a) * d }; if (!plekFout(ghost.soort, q, R)) { ghost.vorm = q; ok = true; } } if (ok) { toonGhost(true); break; } } // net ernaast? schuif het naar de dichtste plek die wel kan
  keur();
}
const werkZin = n => n < .35 ? 'Klein werk voor 1 mens' : n < .75 ? '1 mens, een half seizoen' : `${mensen(Math.max(1, Math.ceil(n - .15)))}, een heel seizoen`, werkIn = n => `<span class="wie">${PEG.replace('K', 'vol').repeat(Math.max(1, Math.ceil(n - .15)))}</span>${werkZin(n)}`, keurvak = (t, n) => { $('keurtekst').replaceChildren(); if (n != null) { const w = el('span', '', 'werk'); w.innerHTML = werkIn(n); $('keurtekst').append(w); } $('keurtekst').append(t); };
function gewasKnoppen() { const l = ghost && !ghost.bestaand && !ghost.fout ? gewassenVan(ghost.soort) : []; $('gewas').hidden = l.length < 2; $('gewas').replaceChildren(...l.map(k => { const b = knop(GEWASSEN[k].naam, () => { ghost.gewas = k; tijd.tel(k); toonGhost(true); keur(); }); b.setAttribute('aria-pressed', k === ghost.gewas); return b; })); }
const keurzin = (t, n) => { if (werken) { if (ghost) ghost.zin = t /* hoeveel mensen het kost, staat ernaast in poppetjes */; return werken.ververs(); } keurvak(t, n); };
function keur() {
  if (werken) { ghost.rust = true; ghost.zin = ''; } else { gewasKnoppen(); $('keur').hidden = false; }
  $('draai').hidden = true; $('neen').textContent = 'Annuleer'; $('ja').hidden = false; $('ja').disabled = !!ghost.fout; $('ja').textContent = 'Zet hier'; $('keur').classList.toggle('fout', !!ghost.fout);
  if (ghost.fout || !ghost.p) return void keurzin(ghost.fout || 'Hier kan het niet.'); const r = Q.raming(R, ghost.p), over = (ghost.gewas ? 1 : Q.nodig(R, ghost.p)) - Q.ploegVrij(R), l = []; if (ghost.gewas) l.push(GEWASSEN[ghost.gewas].zin, armeGrond(R) && GEWASSEN[ghost.gewas].arm < .7 ? 'Op deze zandgrond groeit het minder goed.' : '');
  if (ghost.soort === 'kuil') l.push(waterwoord(ghost.p)); if (ghost.soort === 'akker') { const o = ghost.vorm.b * ghost.vorm.d; l.push(o > 38 ? 'Je zaait al het zaad.' : o > 20 ? 'Je zaait ongeveer de helft van het zaad.' : 'Je zaait een klein deel van het zaad.'); }
  const b = r.bronnen.filter(b => b.mat !== 'zeil' && b.mat !== 'stam').sort((a, c) => c.d - a.d)[0]; if (b && (!werken || b.d > 60)) l.push(`${{ knot: 'De dunne palen', twijg: 'De twijgen', gras: 'Het gras', balk: 'De balken', steen: 'De stenen', riet: 'Het riet', leem: 'De leem' }[b.mat]} ${['riet', 'leem', 'gras'].includes(b.mat) ? 'komt' : 'komen'} van ${Math.round(b.d)} m ver.`); { const m = r.mist.filter(m => m !== 'balk'); if (m.length) l.push(`We hebben nog geen ${m.join(' en ')} gevonden.`); const n = ghost.p.delen.filter(d => d.mat === 'balk').length, vrij = Math.max(0, Q.ligt(R, 'balk') - Q.houtNodig(R).balk); if (n) l.push(vrij >= n ? `Hier zijn ${n} balken voor nodig. Die liggen klaar.` : `Hier zijn ${n} balken voor nodig. ${vrij ? `Er liggen er maar ${Math.round(vrij)}` : 'Die liggen er nog niet'}: laat mensen hout halen.`); } if (lijnNu()) l.splice(0, l.length, lijnwerk.zin(ghost.vorm.punten)); if (over > 0) l.splice(lijnNu() ? 1 : 0, l.length, 'Kies na het bouwen wie er komt helpen.'); if (werken && !lijnNu() && over <= 0 && SOORTEN[ghost.soort].gebaar !== 'direct') { const w = WERK.plekken.find(q => Math.hypot(q.x - ghost.vorm.x, q.z - ghost.vorm.z) < 2.5); if (w) l.unshift(w.tekst + '.'); l.push('Sleep het vlak, of tik een andere plek aan.'); } ghost.over = Math.max(0, over); keurzin(l.filter(Boolean).join(' '), r.handen);
}
const waterwoord = p => { const n = p.delen.filter(d => !d.mat).length; return n < 11 ? 'Goede plek: het water zit hier niet diep.' : n < 15 ? 'In de zomer staat er hier weinig water in.' : 'Het water zit hier diep. In de zomer is de kuil leeg.'; };
function toonPlan(p) { kies(null); if (werken) return werken.open('p' + p.id); ghost = { bestaand: p }; gewasKnoppen(); $('keur').hidden = false; const r = Q.raming(R, p); $('keur').classList.remove('fout'); keurzin(`${SOORTEN[p.soort].naam}${p.gewas ? `: ${GEWASSEN[p.gewas].naam.toLowerCase()}` : ''}.${p.begonnen != null ? ' Hier zijn we al aan begonnen.' : ` ${belofteZin(R, p).zin}`}`, r.handen); $('neen').textContent = 'Schrap'; $('neen').disabled = p.begonnen != null; $('draai').hidden = false; $('draai').textContent = 'Eerst dit'; $('ja').hidden = false; $('ja').disabled = false; $('ja').textContent = 'Goed'; }
$('ja').onclick = () => { if (!ghost) return; if (!ghost.bestaand) { const k = ghost.soort, u = Q.plan(R, k, ghost.vorm, ghost.gewas); if (u.fout) return void keurzin(u.fout); beeld.vuil.planten = beeld.vuil.delen = 1; geluid.tik(5, true); tijd.tel('plan'); stopGhost(); const nog = SOORTEN[k].max > R.plannen.filter(p => p.soort === k && !p.vernield).length && (k === 'afdak' || k === 'hut') && nodigNu(R).some(q => q.soort === k && !q.klaar); /* enkel verder zolang er nog een nodig is */ kies(nog ? k : null); if (werken && !nog && u.plan) { handenBij(); { const [mx, mz] = midden(u.plan); beeld.naar(mx, mz, 30); } return werken.open('p' + u.plan.id); } } else stopGhost(); handenBij(); };
$('neen').onclick = () => { if (ghost?.bestaand) { Q.schrap(R, ghost.bestaand.id); beeld.vuil.planten = 1; } kies(null); handenBij(); tipBij(); };
$('draai').onclick = () => { if (ghost.bestaand) { Q.voorrang(R, ghost.bestaand.id); const n = SOORTEN[ghost.bestaand.soort].naam; stopGhost(); handenBij(); tipBij(`${n}: daar beginnen ze mee.`); } };
// het ronde handvat: slepen draait de voorvertoning, een tik draait ze een stap
let draaiTik = null;
$('handvat').onpointerdown = e => { e.preventDefault(); draaiTik = [e.clientX, e.clientY]; $('handvat').setPointerCapture(e.pointerId); $('handvat').onpointermove = q => { const p = beeld.raak(...px(q)); if (p && ghost?.vorm) draaiGhost(0, Math.atan2(p.x - ghost.vorm.x, p.z - ghost.vorm.z) + (ghost.achter ? Math.PI : 0)); }; };
$('handvat').onpointerup = $('handvat').onpointercancel = e => { $('handvat').onpointermove = null; if (e.type === 'pointerup' && draaiTik && Math.hypot(e.clientX - draaiTik[0], e.clientY - draaiTik[1]) < 6) return draaiGhost(Math.PI / 4); /* een tik is een kwartslag van 45 graden */ if (ghost) { toonGhost(true); keur(); } };
function handvatBij() { // aan de kant die naar de speler wijst, zodat het kaartje erboven het niet bedekt
  const v = ghost?.vorm, toon = v && !v.punten && !ghost.bestaand && !ghost.zweeft && !ghost.pak && rustig() && (['vlak', 'gebouw'].includes(SOORTEN[ghost.soort].gebaar) || ghost.soort === 'bank'); $('handvat').hidden = !toon; if (!toon) return;
  const l = (v.d || SOORTEN[ghost.soort].l || 2) / 2 + 1.3, plek = k => { const x = v.x + Math.sin(v.hoek) * l * k, z = v.z + Math.cos(v.hoek) * l * k; return beeld.scherm(x, hoogte(x, z) + .2, z); }, a = plek(1), b = plek(-1); if (!$('handvat').onpointermove) ghost.achter = b.y > a.y; const s = ghost.achter ? b : a; $('handvat').style.left = s.x + 'px'; $('handvat').style.top = s.y + 'px';
}
function stopGhost() { ghost = null; $('handvat').hidden = true; $('neen').disabled = false; $('keur').hidden = true; beeld?.proef(null); }
const gepland = () => Q.open(R).reduce((s, p) => s + Q.raming(R, p).handen, 0);
const PEG = '<svg class="peg K" viewBox="0 0 13 25" aria-hidden="true"><path d="M6.5 1.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 24V13a4.5 4.5 0 0 1 9 0v11z"/></svg>';
const weideEerst = () => R.nu === 0 && !R.plannen.some(p => p.soort === 'weide');
function handenBij() {
  const h = R.handen, vrij = Math.max(0, Q.ploegVrij(R)), post = h.posten.filter(p => !['verken', 'eten', 'haal'].includes(p.rol)), n = post.reduce((s, p) => s + p.n, 0); $('pegs').innerHTML = Array.from({ length: h.totaal }, (_, i) => PEG.replace('K', i < h.totaal - n - vrij ? 'vol' : i < h.totaal - n ? 'vrij' : 'bezet')).join('');
  $('handtekst').textContent = `${h.ziek ? `${H(mensen(h.ziek))} ${h.ziek > 1 ? 'zijn' : 'is'} ziek. ` : ''}${vrij ? `${mensen(vrij)} ${vrij > 1 ? 'zijn' : 'is'} nog vrij.` : 'Iedereen heeft werk.'}${wachtNog()}${post.length ? ` Elke dag nodig: ${post.map(p => `${p.n} om ${{ 'water halen': 'water te halen', 'geiten vasthouden': 'de geiten vast te houden', 'geiten zoeken': 'de geiten te zoeken', 'natte kleren drogen': 'natte kleren te drogen', 'brandhout zoeken': 'brandhout te zoeken', 'water wegscheppen': 'water weg te scheppen' }[p.tekst] || p.tekst}`).join(', ')}.` : ''}`;
  const eerst = weideEerst(); $('begin').classList.toggle('eerst', eerst); $('begin').textContent = eerst ? 'Eerst de weide' : `Begin de ${Q.SEIZOENEN[R.sz].naam}`; tijd.zet('handen', { vrij: h.vrij, gepland: +gepland().toFixed(1), eten: +R.eten.toFixed(1), eters: R.eters }); bouwSoorten();
}
const wachtNog = () => { // wat er bij Begin niet start, en waar wie vrij is zelf aan begint
  const zelf = Q.zelfBezig(R).map(q => q[0]), noem = l => som([...new Set(l.map(p => HET[p.soort]))]), l = Q.open(R).filter(p => !zelf.includes(p) && !Q.belofte(R, p).ok);
  return `${zelf.length ? ` Wie vrij is, begint zelf aan ${noem(zelf)}.` : ''}${l.length ? ` Voor ${noem(l)} zijn er te weinig mensen of materiaal. Dat werk wacht.` : ''}`;
};
const lid = g => R.wie.find(w => w.gezin === g && !R.welzijn.weg.includes(g)) || R.wie.find(w => !R.welzijn.weg.includes(w.gezin)) || R.wie[0];
// Enkel wat op de speler wacht, komt in beeld, met een klein teken boven het hoofd. De rest gaat naar het dagboek.
function stem(wie, zin, gezin) {
  const plan = R.fase === 'plannen', w = wie === 'Een verkenner' ? R.wie[11] : lid(gezin ?? 3);
  feed.meld({ id: plan ? 'zorg' : R.fase === 'dagmars' ? 'mars' : 'w' + zin, rang: plan || R.fase === 'dagmars' ? KEUZE : NIEUWS, wie, tekst: zin, plek: () => w, roept: plan ? w : null, knop: plan ? ['Wat stel je voor?', () => vraagTip(gezin)] : null });
}
// Een waarschuwing over eten, water of vuur blijft staan tot de speler ze gezien heeft, en brengt hem bij het werk. Heeft het spel er al een vraag over gesteld, dan niet nog eens.
const WERKVAN = { eten1: ['eten', 'eten'], hout: ['hout', 'h-brand'], balk: ['balk', 'h-balk'], kuil: ['', 'water'] };
function dringendBij(w) {
  const [k, naar] = Object.entries(WERKVAN).find(([k]) => w.id.endsWith(k))?.[1] || []; if (!naar || vraagId || R.ritme?.gehad.includes(k)) return; const weg = () => { geluid.tik(5, true); feed.weg('belang'); };
  feed.meld({ id: 'belang', rang: KEUZE, ballon: true, wie: w.wie, tekst: w.zin, roept: lid(gezinVan(w.wie)), knoppen: [['Toon me waar', () => { weg(); tijd.tel('belangrijk bekeken'); losVolgen(); werken?.toonWerk?.(naar); }], ['Ik weet het', weg]] });
}
const gezinVan = wie => ({ 'Een visser': 0, 'Een herder': 1, 'Een bouwer': 2, 'Een zoeker': 3 })[wie] ?? 3;

// ---- fasen ----
function stapNaam() { const s = Q.SEIZOENEN[R.sz].naam; return { aankomst: ['a', 'Aankomst'], dagmars: ['m', 'Eerste verkenning'], kiezen: ['k', 'Plek kiezen'], plannen: [R.nu + 'p', `${s}: plannen`], uitvoeren: [R.nu + (R.zoek ? 'z' : R.nu === 2 && R.stormGeweest ? 'v' : 'u'), R.zoek ? 'Na de storm: geiten zoeken' : `${s}: kijken`], storm: ['s', 'De storm'], avond: [R.nu + 'n', `${s}: avond`], raad: ['r', 'De raad'], einde: ['e', 'Na de raad'] }[R.fase]; }
const klaarzetten = f => { feed.wis(); for (const [id, l] of Object.entries({ plan: ['plannen'], tempo: ['uitvoeren'], werven: ['uitvoeren'], raad: ['raad'] })) $(id).hidden = !l.includes(f); $('blad').hidden = $('volg').hidden = $('brief').hidden = $('eten').hidden = $('hout').hidden = $('beter').hidden = $('rond').hidden = true; briefWeg = null; volgt = beeld.K.volg = null; };
$('terug').onclick = () => kies(null);
function naarPlannen() {
  klaarzetten('plannen'); $('soorten').scrollLeft = 0; Object.assign(beeld.vuil, { planten: 1, delen: 1, plannen: 1, grond: 1, gewas: 1 }); kies(null); handenBij(); kop(); tijd.stap(...stapNaam()); beeld.naar(R.kamp.x, R.kamp.z - 2, 52); if (!werken?.raad) { const [wie, zin] = W.zorg(R); stem(wie, zin, gezinVan(wie)); } requestAnimationFrame(margeBij);
  if (R.nu && !R.gezegd['v' + R.nu]) { R.gezegd['v' + R.nu] = 1; for (const id of R.gemeld || []) { const q = vindplaats(id), r = id === 'riet' && beeld.rietBij?.(q.x, q.z) || q; S.schetsen['p-' + id] = beeld.foto(R, klok, r.x, r.z, q.dorp ? 46 : r === q ? 17 : 9, .5); } } // wat ze vonden, staat in het dagboek en op de kaart van de avond
  begins.zet(); bewaar(true);
}
const margeBij = () => { const h = id => $(id).hidden ? 0 : $(id).offsetHeight; beeld.marge(Math.round(Math.min(innerHeight * .62, !$('schets').hidden ? h('schets') + 60 : h('raad') || h('rond') || (werken?.hoog || 0) + h('plan') + h('eten') + h('hout') + h('beter') + (h('brief') && !(innerHeight <= 480 && $('brief').classList.contains('smal')) ? h('brief') + 10 : 0)))); document.body.style.setProperty('--plan', h('plan') + 'px'); }; addEventListener('resize', () => requestAnimationFrame(margeBij));
$('begin').onclick = () => { if (weideEerst()) return kies('weide'); geluid.start(); kies(null); beginRitme(R); Q.begin(R); geluid.toon([330, 440]); toonUitvoeren(); bewaar(true); };
function toonUitvoeren() { klaarzetten('uitvoeren'); /* bij het plannen hangt de camera hoog boven het kamp; nu het werk begint, zakt ze tot je de mensen ziet */ if (!volgt && !beeld.K.volg && beeld.K.dafst > 36) kijkNaar(R.vuur.x, R.vuur.z, 27); kop(); margeBij(); beeld.vuil.plannen = 1; wervenT = 0; tempoBij(); tijd.stap(...stapNaam()); }
let wervenT = 0;
function wervenBij() {
  const l = R.plannen.filter(p => p.klaar == null && !p.later && !p.vernield).slice(0, 5), u = $('werven'); while (u.children.length > l.length) u.lastChild.remove();
  l.forEach((p, i) => { let li = u.children[i]; if (!li) { li = el('li'); li.innerHTML = '<button><span></span><i></i></button>'; u.append(li); } const b = li.firstChild; b.firstChild.textContent = SOORTEN[p.soort].naam; b.lastChild.style.setProperty('--v', Math.round(p.gezet.filter(Boolean).length / p.gezet.length * 100) + '%'); b.onclick = () => { const [x, z] = midden(p); losVolgen(); beeld.naar(x, z, 20); }; });
}
function kop() { const s = Q.SEIZOENEN[R.sz], v = !R.boom; $('seizoen').textContent = v ? { aankomst: 'Aan land', dagmars: 'Eerste verkenning', kiezen: 'Drie plekken' }[R.fase] : R.fase === 'storm' ? 'De storm' : R.fase === 'raad' ? 'De raad' : R.fase === 'einde' ? R.welzijn.mislukt ? 'Terug naar huis' : 'Eén jaar later' : s.naam; $('maand').textContent = v ? 'begin april' : R.fase === 'storm' ? 'begin september' : R.fase === 'raad' || R.fase === 'einde' ? 'eind maart' : s.maand; ringBij(); }
function ringBij() { const t = ['uitvoeren', 'storm', 'avond'].includes(R.fase) ? R.t : 0; let u = ''; for (let i = 0; i < 6; i++) { const boog = (a, b, k, w) => { const p = q => `${(Math.sin(q) * 38).toFixed(2)} ${(-Math.cos(q) * 38).toFixed(2)}`; return `<path d="M${p(a)}A38 38 0 0 1 ${p(b)}" fill="none" stroke="${k}" stroke-width="${w}"/>`; }, a = i * 1.0472 + .05, b = a + .947; u += boog(a, b, i < R.sz || R.fase === 'raad' || R.fase === 'einde' ? document.body.classList.contains('stemmen') ? '#a09a8c' : '#55524c' : '#fff', i === R.sz && R.boom ? 15 : 9); if (i === R.sz && t > .01) u += boog(a, a + .947 * t, '#c43c26', 15); } $('ring').innerHTML = u; }
const STORMZIN = [[.6, 'De honden zijn bang. Er komt een storm!'], [22.2, 'Die boom gaat vallen!'], [37, 'Iedereen is veilig. Maar de omheining is kapot en de geiten zijn weg.']];
function stormBegint() { klaarzetten('storm'); $('schets').hidden = true; margeBij(); tijd.stap(...stapNaam()); kop(); const x = R.valboom.x + Math.sin(R.val) * 4, z = R.valboom.z + Math.cos(R.val) * 4; const s = beeld.stand?.(R, (x + R.vuur.x) / 2, (z + R.vuur.z) / 2, 'storm', null, { ook: [[R.valboom.x, R.valboom.z, 3], [x, z, 1], [R.vuur.x, R.vuur.z, .6]] }); /* het kamp en de boom die valt samen in beeld */ if (s && s.mis < .8) { beeld.naar(s.x, s.z, s.afst, s.camYaw, s.hoog); beeld.K.dkantel = s.kantel; } else beeld.naar(x, z, 27, beeld.vrijeHoek(R, x, z, 27, R.val + 1.25)); bewaar(true); }
function stormVoorbij() { toonUitvoeren(); if (R.zoek && !R.zoek.geheel) R.zoek.wacht = 14; // de herder wacht even of je meekomt
  $('volg').textContent = 'Ga mee geiten zoeken'; $('volg').hidden = false; volgen.wie = R.wie[3]; bewaar(true); }
function avond() {
  if (wachtSchets) neemSchets(wachtSchets.id); $('schets').hidden = true; wachtSchets = null; S.film.push({ nu: R.nu, b: (() => { const f = R.fase; R.fase = 'uitvoeren'; R.t = .45; const b = beeld.foto(R, klok, R.kamp.x, R.kamp.z, 46, .3); R.fase = f; R.t = 1; return b; })() }); const K = beeld.K, mee = K.volg; klaarzetten('avond'); tijd.stap(...stapNaam()); margeBij(); geluid.toon([523, 440, 330]); if (mee) K.volg = mee; else beeld.naar(R.vuur.x + Math.sin(K.yaw) * 4, R.vuur.z + Math.cos(K.yaw) * 4, 24, K.yaw); bewaar(true); rondkijken();
}
// Het seizoen is voorbij. De speler kijkt rond zolang hij wil, en gaat zelf verder.
document.body.append(Object.assign(el('p', 'De storm gaat vanzelf voorbij. Je hoeft niets te doen.'), { id: 'stormregel', hidden: true }));
function rondkijken() { $('blad').hidden = true; blad.sluit = null; $('rondZ').textContent = `De ${Q.SEIZOENEN[R.sz].naam} is voorbij. Kijk rond zolang je wil.`; $('rond').hidden = false; margeBij(); }
{ const r = el('div'), z = el('p'), b = knop('Hoe ging het?', () => { tijd.tel('avondkaart'); avondkaart(); }, 'groot'); r.id = 'rond'; z.id = 'rondZ'; b.id = 'rondK'; r.hidden = true; r.append(z, b); $('volg').before(r); const m = knop('Ga mee met de kinderen', () => { tijd.tel('mee met de kinderen'); volgen(eersteKind(R)); }); m.id = 'metkind'; m.hidden = true; $('volg').before(m); }
const MEER = { afdak: 'slaapzeilen', hut: 'hutten', geul: 'geulen', muur: 'stenen muurtjes', bank: 'zitbanken', vast: 'zeilen vastgezet met stenen' }, som = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a.at(-1), H = t => t[0].toUpperCase() + t.slice(1);
const namen = ids => { const t = new Map(); for (const i of ids) { const p = R.plannen.find(p => p.id === i); if (p) t.set(p.soort, (t.get(p.soort) || 0) + 1); } return [...t].map(([k, n]) => n > 1 ? `${['', '', 'twee', 'drie', 'vier'][n] || n} ${MEER[k]}` : HET[k]); };
function rekje(nu, voor) { let u = ''; for (let l = 0; l < 6; l++) { const y = 62 - l * 11, b = klem(nu - l, 0, 1), a = klem(voor - l, 0, 1); if (a > b) u += `<rect x="${5 + b * 70}" y="${y - 7}" width="${(a - b) * 70}" height="7" fill="#d9d4ca"/>`; if (b) u += `<rect x="5" y="${y - 7}" width="${b * 70}" height="7" fill="#55524c"/>`; u += `<path d="M2 ${y}h76" stroke="#2b2a28" stroke-width="1.6"/>`; } const d = el('div', '', 'rekje'); d.innerHTML = `<svg viewBox="0 0 80 68" aria-hidden="true"><path d="M3 0v68M77 0v68" stroke="#2b2a28" stroke-width="2"/>${u}</svg>`; return d; }
function hoeGaatHet() { // wie vertrokken is, wie weg wil en wie ziek is (welzijn.js): het ergste eerst
  const Z = R.welzijn, naam = g => Q.GEZINNEN[g].naam, l = [], zin = z => z.split('. ').slice(1).join('. '), nu = Z.kroniek.find(k => k.nu === R.nu && k.wat === 'weg'); if (nu) l.push(rij('boot', 'moet', `${naam(nu.gezin)} zijn vertrokken`, zin(W.wegZin(naam(nu.gezin), nu.reden)))); if (Z.honger) l.push(rij('boot', 'moet', 'Iedereen wil naar huis', 'Er is al een seizoen geen eten meer.')); if (Z.mislukt) return l;
  if (Z.dreigt.length && R.nu < 5) { const g = Z.dreigt.at(-1); l.push(rij('roep', 'moet', `${naam(g)} willen weg`, Z.reden[g] === 'honger' ? 'Komt er geen eten, dan nemen ze de boot.' : 'Krijgen ze geen dak, dan nemen ze de boot.')); }
  if (Z.ziek.length) l.push(rij('ziek', 'moet', `${Z.ziek.length} ${Z.ziek.length > 1 ? 'mensen zijn' : 'mens is'} ziek`, zin(W.ziekZin(Z.ziek.length, Z.reden)))); return l;
}
function avondkaart() { // in één blik: eerst wat misloopt, dan wat goed is, dan wat nieuw is
  if (R.fase !== 'avond' || !$('blad').hidden) return; $('rond').hidden = true; margeBij(); const V = R.verslag, e = [el('h2', `De ${Q.SEIZOENEN[R.sz].naam} is voorbij`)], M = aantalMensen(R), n = M - Q.slaapplaats(R), L0 = R.plannen.filter(p => p.klaar == null && !p.vernield && p.soort !== 'klieven'), wacht = namen(L0.map(p => p.id)), weinig = L0.some(p => Q.vraagtBalk(p) > Q.ligt(R, 'balk')) ? 'balken' : 'mensen', los = R.sz === 2 ? stukkeZeilen(R).length : 0, op = V.eten < .15, vol = Math.round(V.eten), klein = t => t[0].toLowerCase() + t.slice(1), v2 = [...R.gemeld].sort((a, b) => !!vindplaats(a).dorp - !!vindplaats(b).dorp).map(id => { const v = vindplaats(id); return v.dorp ? 'een plek voor een dorp' : klein(v.titel); }), k2 = (R.buit || []).filter(b => b.nu === R.nu && !(b.soort === 'spoor' && R.gemeld.includes(b.wat))).map(b => BUITNAAM(b));
  const eten = rij('eten', V.eten < 1 ? 'moet' : 'goed', op ? 'Het eten is op' : V.eten < .95 ? 'Bijna geen eten meer' : `Eten voor ${vol === 1 ? 'één seizoen' : vol + ' seizoenen'}`, op ? R.nu === 4 ? 'Vind eten in de Bloeitijd, of iedereen vertrekt.' : 'Iedereen heeft honger en werkt trager.' : V.eten < V.etenVoor - .05 ? 'De voorraad werd kleiner.' : V.eten > V.etenVoor + .05 ? 'De voorraad groeide.' : ''), dak = n > 0 && los ? rij('dak', 'moet', `De storm nam ${los > 1 ? los + ' slaapzeilen' : '1 slaapzeil'} mee`, `In de Zaaitijd hangen we ${los > 1 ? 'ze' : 'het'} weer op.`) : rij('dak', n > 0 ? R.nu ? 'moet' : 'stil' : 'goed', n > 0 ? n >= M ? 'Niemand heeft een dak' : `${n} ${n > 1 ? 'mensen slapen' : 'mens slaapt'} zonder dak` : 'Iedereen heeft een dak');
  const af = V.klaar.length ? rij('klaar', 'goed', `Klaar: ${som(namen(V.klaar))}`) : null, rest = wacht.length ? rij('wacht', 'stil', `Nog niet begonnen: ${som(wacht)}`, `Er waren te weinig ${weinig}.`) : null, nieuw = [...v2, ...k2].length ? rij('kijk', 'weet', `Gevonden: ${som([...k2, ...v2])}`, R.tocht?.helpt === 2 && v2.length ? '' : v2.length && k2.length ? 'Door de verkenners en de kinderen.' : v2.length ? 'Door de verkenners.' : 'Door de kinderen.') : null;
  const ziekDoorDak = n > 0 && !los && !R.welzijn.mislukt && R.welzijn.ziek.length && R.welzijn.reden.includes('dak'), H1 = hoeGaatHet(); if (ziekDoorDak) H1.at(-1).querySelector('span').textContent = `${n} ${n > 1 ? 'mensen slapen' : 'mens slaapt'} nog zonder dak.`;
  const L = [...H1, eten, !ziekDoorDak && dak, af, R.sz === 2 && rij('geit', 'goed', 'De geiten zijn terug', Q.open(R).some(p => p.soort === 'weide') ? '' : 'De omheining is hersteld.'), R.sz === 3 && rij('zaad', R.gezaaid > .7 ? 'goed' : 'stil', R.gezaaid > .7 ? `Gezaaid: ${GEWASSEN[R.gewas].naam.toLowerCase()}` : R.gezaaid ? `Half gezaaid: ${GEWASSEN[R.gewas].naam.toLowerCase()}` : 'Niet gezaaid', R.gezaaid > .7 ? '' : 'De rest van het zaad eten we op.'), rest, nieuw].filter(Boolean), rang = { moet: 0, goed: 1, stil: 2, weet: 3 }; if (op) L.unshift(...L.splice(L.indexOf(eten), 1)); { const t = R.sz === 5 || R.welzijn.mislukt ? '' : op ? R.sz === 4 ? 'zoek eten, anders vertrekt iedereen.' : 'zoek eten.' : R.welzijn.ziek.length || R.welzijn.dreigt.length ? n > 0 ? `geef ${n > 1 ? `${n} mensen` : '1 mens'} een dak.` : '' : ''; if (t) { const p = el('p', '', 'les'); p.append(el('b', `Eerst in de ${Q.SEIZOENEN[R.sz + 1].naam}: `), t); e.push(p); } } /* de les in één zin, boven de rest */ e.push(rijen(L.sort((a, b) => rang[a.classList[1]] - rang[b.classList[1]])));
  if (V.vondsten.length) { const met = V.vondsten.filter(id => S.schetsen[id] || S.schetsen['p-' + id]), q = el('div', '', 'reeks'); /* zonder schets is een rij genoeg */ for (const id of V.vondsten) if (!met.includes(id)) e.at(-1).append(rij('kijk', 'weet', (vondst(id) || vindplaats(id)).titel, vondst(id) ? nut(vondst(id)) : '')); for (const id of met) q.append(figuur(id)); if (met.length) e.push(q); }
  { const u = e.find(q => q.classList?.contains('rijen')), rest = [...u.children].slice(6); if (rest.length > 1) { const m = el('details', '', 'uitleg'), s = el('summary', `Nog ${rest.length} berichten`); m.append(s, rijen(rest)); u.after(m); } } /* zes rijen lees je in één blik */
  const k = el('div', '', 'rij'), v = knop(R.welzijn.mislukt ? 'Hoe nu verder?' : R.sz === 5 ? 'Naar de raad' : `Naar de ${Q.SEIZOENEN[R.sz + 1].naam}`, () => { Q.verder(R); R.fase === 'einde' ? toonEinde() : R.fase === 'raad' ? toonRaad() : naarPlannen(); }, 'groot'); v.id = 'verder'; k.append(knop('Nog even rondkijken', rondkijken), v); e.push(k); blad.sluit = null; $('bladin').replaceChildren(...e); $('blad').className = ''; $('blad').hidden = false;
}

// ---- de raad ----
// Elk gezin heeft één wens. Tik op een plek: je vliegt erheen en ziet wat elk gezin ervan vindt.
let kring = null; // de raad in de wereld (raadkring.js); zonder het echte landschap blijft de lijst hieronder
function toonRaad() { klaarzetten('raad'); kop(); tijd.stap(...stapNaam()); R.wijs ||= 'kamp'; if (window.__jaar1) { (kring ??= maakRaadkring({ beeld, geluid, tel: k => tijd.tel(k), vlieg: p => kijkNaar(vindplaats(p).x, vindplaats(p).z, 58), bewaar: () => bewaar(true), klaar: pl => { R.uitslag = Q.kiesPlek(R, pl); (window.__naRaad || toonEinde)(R); } })).open(R); bewaar(true); return; } raadKijk(); raadBij(); if (!R.gezegd.raad) { R.gezegd.raad = 1; brief({ titel: 'Waar bouwen we ons dorp?', zinnen: ['Straks komt het schip terug, met nieuwe mensen. Blijven we hier, of verhuizen we?', `Er zijn ${4 - R.welzijn.weg.length === 4 ? 'vier' : 'nog drie'} gezinnen. Elk gezin vindt iets anders belangrijk. Tik op een plek om ze te bekijken en te horen wat de gezinnen ervan vinden.`, 'Is een gezin niet tevreden? Dan kan je iets beloven. Je mag twee dingen beloven. Dat werk doen we volgend jaar eerst. Jij beslist.'], knoppen: [knop('Goed', sluitBrief, 'groot')] }); } bewaar(true); }
const raadKijk = () => R.wijs === 'kamp' ? beeld.naar(R.vuur.x + 2, R.vuur.z + 2, 30, beeld.K.yaw) : beeld.naar(vindplaats(R.wijs).x, vindplaats(R.wijs).z, 58);
function raadBij() {
  R.stenen = [0, 1, 2, 3].map(g => Q.steen(R, g)); const pl = R.wijs, tabs = el('div', '', 'keuzes'), vindt = (g, p) => R.beloftes.some(b => b.gezin === g && b.plek === p) ? 2 : Q.past(R, p, R.zorgen[g]);
  for (const p of R.plekken) { const n = [0, 1, 2, 3].filter(g => !R.welzijn.weg.includes(g) && vindt(g, p) === 2).length, b = knop('', () => { zekerPlek = null; R.wijs = p; tijd.tel(p); raadKijk(); raadBij(); }); b.setAttribute('aria-pressed', p === pl); b.append(el('span', Q.PLEKKEN[p].naam), el('small', n ? `goed voor ${n} ${n > 1 ? 'gezinnen' : 'gezin'}` : 'nog geen gezin tevreden')); tabs.append(b); }
  const l = el('div', '', 'gezinnen'); for (let g = 0; g < 4; g++) { if (R.welzijn.weg.includes(g)) continue;
    const z = R.zorgen[g], v = Q.past(R, pl, z), bel = R.beloftes.find(b => b.gezin === g && b.plek === pl), rij = el('div', '', 'gezin'), t = el('p'), o = vindt(g, pl); t.append(el('b', `${Q.GEZINNEN[g].naam} willen ${W.ZORG[z].kort}`), el('span', bel ? `Beloofd: ${W.ZORG[z].belofte}` : W.PLEKZIN[pl][z][v] || W.ZORG[z].zin)); rij.append(el('span', W.OORDEEL[o], 'oordeel o' + o), t);
    if (Q.kanBeloven(R, g, pl)) { const b = knop(bel ? 'Niet beloven' : 'Beloof', () => { Q.beloof(R, g, pl); tijd.tel('belofte'); raadBij(); }); b.disabled = !bel && Q.opPlek(R, pl).length >= Q.MAXBELOFTE; rij.append(b); if (!bel && !b.disabled) t.append(el('small', `Je kan beloven: ${W.ZORG[z].belofte[0].toLowerCase()}${W.ZORG[z].belofte.slice(1)}`)); } l.append(rij);
  }
  const O = Q.raadOordeel(R, pl); if (O.nee) l.append(el('p', O.kan ? 'De raad zegt nee: hier willen te veel gezinnen niet wonen. Beloof iets, of kies een andere plek.' : 'De raad zegt nee: hier willen te veel gezinnen niet wonen. Kies een andere plek.')); else for (const g of O.boot) l.append(el('p', `${Q.GEZINNEN[g].naam} hadden al een slecht jaar. Kies je deze plek zonder belofte, dan vertrekken ze met de boot.`));
  const k = el('div', '', 'rij'); k.append(knop(pl === 'kamp' ? 'We blijven hier' : `We verhuizen naar ${Q.PLEKKEN[pl].naam.toLowerCase()}`, () => beslis(pl), 'groot')); k.lastChild.id = 'beslis'; k.lastChild.disabled = O.nee; $('raad').replaceChildren(tabs, l, k); margeBij();
}
let zekerPlek = null, zekerT = 0;
function beslis(pl) { if (zekerPlek !== pl) { zekerPlek = pl; zekerT = performance.now(); $('beslis').textContent = 'Zeker? Tik nog eens'; return; } if (performance.now() - zekerT < 600) return; /* dubbel getikt telt niet als ja */ const u = Q.kiesPlek(R, pl); if (!u) return raadBij(); R.uitslag = u; geluid.toon(); toonEinde(); }
// Een jaar kan mislukken. Dan zie je waarom, en kan je terug naar het begin van het seizoen waarin het fout begon te lopen.
const begins = (() => { let M = {}; try { M = JSON.parse(localStorage.getItem(SLEUTEL + '-begins')) || {}; } catch { /* geen opslag */ } return { zet() { if (test || !begonnen) return; if (M.zaad !== R.zaad || R.nu === 0) M = { zaad: R.zaad }; M[R.nu] = Q.inpakken(R); try { localStorage.setItem(SLEUTEL + '-begins', JSON.stringify(M)); } catch { /* enkel in het geheugen */ } }, geef: nu => { if (M.zaad !== R.zaad) return null; for (let n = nu; n < 6; n++) if (M[n]) return [n, M[n]]; return null; } }; })();
function toonMislukt() {
  klaarzetten('einde'); kop(); tijd.stap(...stapNaam()); beeld.kijkTerug ? beeld.kijkTerug(R) : beeld.naar(STRAND.x, STRAND.z, 60); margeBij(); const K = R.welzijn.kroniek, weg = K.filter(k => k.wat === 'weg'), e = [el('h2', 'Dit jaar is niet gelukt'), el('p', R.welzijn.honger ? `${W.leegZin} Iedereen vaart samen terug.` : `${som(weg.map(k => Q.GEZINNEN[k.gezin].naam)).replace(' en De', ' en de')} zijn vertrokken. Met zes mensen kan je geen dorp beginnen. Iedereen vaart samen terug.`)];
  const waarom = k => k.reden === 'honger' ? 'te weinig eten' : k.reden === 'nat' ? 'nat onder een los zeil' : 'geen dak', L = K.filter(k => k.wat === 'weg' || !K.some(q => q.wat === 'weg' && q.nu === k.nu)); if (R.welzijn.honger) L.sort((a, b) => (b.reden === 'honger' || b.wat === 'eten') - (a.reden === 'honger' || a.wat === 'eten')); /* waaraan het lag, staat bovenaan */
  e.push(rijen([K.some(k => k.reden === 'honger') || R.welzijn.honger ? rij('dak', 'goed', 'Dit helpt de volgende keer', 'Regel elk seizoen eerst eten, en een dak voor elk gezin.') : rij('dak', 'goed', 'Dit helpt de volgende keer', 'Hang voor de herfst vier slaapzeilen op, één per gezin. Bouw daarna een hut.')]));
  e.push(rijen(L.map(k => k.wat === 'weg' ? rij('boot', 'moet', `${Q.GEZINNEN[k.gezin].naam} vertrokken`, `${Q.SEIZOENEN[k.nu].naam}: ${waarom(k)}`) : k.wat === 'ziek' ? rij('ziek', 'moet', k.n > 1 ? `${k.n} mensen ziek` : '1 mens ziek', `${Q.SEIZOENEN[k.nu].naam}: ${waarom(k)}`) : rij('eten', 'moet', 'Het eten bleef op', Q.SEIZOENEN[k.nu].naam))));
  const k = el('div', '', 'rij'), b = begins.geef(Math.max(0, (K[0]?.nu ?? 3) - (K[0]?.reden === 'honger' ? 1 : 0))); k.append(knop('Helemaal opnieuw', () => k.replaceChildren(...zekerRij(() => { begonnen = false; try { localStorage.removeItem(SLEUTEL); } catch { /* niets te wissen */ } location.search = '?nieuw'; }, toonMislukt)), b ? '' : 'groot'));
  if (b) k.append(knop(`Terug naar de ${Q.SEIZOENEN[b[0]].naam}`, () => { tijd.tel('opnieuw vanaf ' + Q.SEIZOENEN[b[0]].naam); $('blad').hidden = true; R = Q.uitpakken(b[1]); S.film = S.film.filter(f => f.nu < R.nu); window.PROEF.R = R; Object.assign(beeld.vuil, { planten: 1, delen: 1, plannen: 1, grond: 1, gewas: 1 }); toonFase(); }, 'groot'));
  e.push(k); toonEinde.blad = () => { blad.sluit = null; $('bladin').replaceChildren(...e); $('blad').className = ''; $('blad').hidden = false; };
  /* eerst zie je het schip vertrekken, dan pas het verslag */ if (beeld.kijkTerug && !toonMislukt.gezien) { toonMislukt.gezien = true; brief({ boven: 'Een bewoner', titel: 'We varen samen terug.', zinnen: [], knoppen: [knop('Hoe kwam dat?', () => { sluitBrief(); toonEinde.blad(); }, 'groot')] }); } else toonEinde.blad(); bewaar(true);
}
function toonEinde() {
  if (R.welzijn.mislukt) return toonMislukt();
  klaarzetten('einde'); kop(); tijd.stap(...stapNaam()); const pl = R.keuze, q = pl === 'kamp' ? R.kamp : vindplaats(pl), u = R.uitslag || [], nee = u.filter(x => !x.mee && !x.boot), boot = u.filter(x => x.boot); beeld.naar(q.x, q.z, 60); margeBij();
  const e = [el('h2', pl === 'kamp' ? 'We blijven hier. Het kamp wordt een dorp' : `We verhuizen naar ${Q.PLEKKEN[pl].naam.toLowerCase()}`), el('p', nee.length ? `${som(nee.map(x => Q.GEZINNEN[x.g].naam)).replace(/, De/g, ', de').replace(' en De', ' en de')} hadden liever een andere plek gehad. Ze gaan toch mee.` : boot.length ? `${som(boot.map(x => Q.GEZINNEN[x.g].naam))} wilden hier niet wonen. Ze zijn vertrokken met de boot. De anderen gaan mee.` : `${[0, 1, 2, 3].every(g => R.welzijn.weg.includes(g) || R.beloftes.some(b => b.gezin === g) || Q.past(R, pl, R.zorgen[g]) === 2) ? 'Alle gezinnen zijn het ermee eens.' : 'De gezinnen gaan mee. Niet iedereen kreeg wat hij wilde.'} Op deze plek planten we de boom van ons dorp.`)];
  if (R.beloftes.length) { e.push(el('p', 'Dit heb je beloofd. We doen het volgend jaar eerst:')); e.push(rijen(R.beloftes.map(b => rij('klaar', 'weet', W.ZORG[b.zorg].belofte.replace(/\.$/, ''), `Beloofd aan ${Q.GEZINNEN[b.gezin].naam.toLowerCase()}.`)))); } { const n = Q.aantal(R, 'palen'); if (n) e.push(el('p', n > 1 ? 'We hebben palen voor twee huizen. Die kunnen we meteen bouwen.' : 'We hebben palen voor één huis. Dat kunnen we meteen bouwen.')); } if (R.gezaaid) e.push(el('p', pl === 'kamp' ? `In ${R.gewas === 'tuinboon' ? 'april' : 'juni'} oogsten we ${GEWASSEN[R.gewas || 'gerst'].het} naast het kamp.` : `In ${R.gewas === 'tuinboon' ? 'april' : 'juni'} gaan we terug om ${GEWASSEN[R.gewas || 'gerst'].het} te oogsten.`));
  const f = el('div', '', 'film'); for (const x of S.film) { const g = el('figure'), i = new Image(); i.src = x.b; i.alt = ''; g.append(i, Q.SEIZOENEN[x.nu].naam); f.append(g); } if (S.film.length) e.push(el('p', 'Zo zag ons jaar eruit:'), f); e.push(el('p', 'Hier stopt deze proef.', 'klein')); const k = el('div', '', 'rij'); k.append(knop('Hoe lang duurde het?', tijden), knop('Schrijf iets op', notitie), knop('Rondkijken', () => $('blad').hidden = true, 'groot')); e.push(k); toonEinde.blad = () => { blad.sluit = null; $('bladin').replaceChildren(...e); $('blad').className = ''; $('blad').hidden = false; }; setTimeout(() => { if ($('blad').hidden) toonEinde.blad(); }, test ? 50 : 1800); bewaar(true);
}

// ---- bladen ----
const blad = { sluit: null }; blad.toon = (e, midden = true) => { const terug = !['avond', 'einde'].includes(R.fase) || $('blad').hidden ? null : blad.sluit ? blad.terug : [...$('bladin').childNodes]; blad.terug = terug; blad.sluit = () => { blad.terug = null; if (terug) { $('bladin').replaceChildren(...terug); $('blad').className = ''; blad.sluit = null; } else { $('blad').hidden = true; if (R.fase === 'avond') { blad.sluit = null; rondkijken(); } } blad.sluit = null; }; $('bladin').replaceChildren(...e, knop('Sluit', () => blad.sluit?.())); $('blad').className = midden ? 'midden' : ''; $('blad').hidden = false; };
function figuur(id) { const v = vondst(id) || vindplaats(id), f = el('figure'), b = el('button'), i = new Image(), src = S.schetsen[id] || S.schetsen['p-' + id]; if (src) i.src = src; else i.hidden = true; i.alt = ''; b.append(i, el('b', v.titel)); b.onclick = () => { const p = R.actief.get(id) || (vindplaats(id) && v); if (!p) return; $('blad').hidden = true; blad.sluit = null; if (R.fase === 'avond') rondkijken(); kijkNaar(p.x, p.z, 18); }; f.append(b, el('div', vondst(id) ? nut(v) : v.gevolg || '')); return f; }
$('bBoek').onclick = () => { tijd.tel('schetsboek'); const ids = Object.keys(R.gevonden).sort((a, b) => R.gevonden[b] - R.gevonden[a]), al = VINDEN.filter(v => R.bekend(v.id) && S.schetsen['p-' + v.id]), q = al.filter(v => v.dorp).map(v => v.id), pl = al.filter(v => !v.dorp).map(v => v.id), rij = l => { const r = el('div', '', 'reeks'); r.append(...l.map(figuur)); return r; }; blad.toon([el('h2', 'Schetsboek'), ...(q.length ? [el('p', 'Plekken voor een dorp'), rij(q)] : []), ...(pl.length ? [el('p', 'Gevonden door de verkenners'), rij(pl)] : []), ...(ids.length ? [el('p', 'Zelf ontdekt'), rij(ids)] : [el('p', 'Zie je iets bijzonders? Tik erop. Dan komt er hier een tekening van.')])]); };
$('bKaart').onclick = () => { tijd.tel('kaart'); losVolgen(); beeld.naar(...KIJK.kaart); beeld.K.dkantel = .5; }; $('bKamp').onclick = () => { losVolgen(); const q = R.boom ? R.kamp : STRAND; beeld.naar(q.x, q.z, 46); };
/* volledig scherm, waar de browser het toelaat; anders zegt het spel wat er wel kan */
if ($('bVol')) { const el = document.documentElement, kan = el.requestFullscreen || el.webkitRequestFullscreen, vol = () => document.fullscreenElement || document.webkitFullscreenElement, toon = () => { $('bVol').setAttribute('aria-pressed', !!vol()); $('bVol').lastElementChild.textContent = vol() ? 'Klein' : 'Groot'; };
  $('bVol').hidden = !kan;   // de iPhone kent dit niet voor een pagina: geen knop die niets doet
  $('bVol').onclick = async () => { tijd.tel('volledig scherm'); try { if (vol()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else await kan.call(el, { navigationUI: 'hide' }); } catch { brief({ titel: 'Volledig scherm kan hier niet', zinnen: ['Dit toestel of deze app laat het niet toe.', gsm ? 'Draai je telefoon, dan zie je meer van het eiland.' : 'Open het spel in een gewone browser, zoals Chrome of Safari. Daar lukt het wel.'], knoppen: [knop('Goed', sluitBrief, 'groot')] }); } toon(); };
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, toon); }
$('bGeluid').onclick = e => { const b = e.currentTarget, v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); geluid.aan(v); };
function notitie() { const t = el('textarea'); t.placeholder = 'Schrijf hier'; const b = knop('Bewaar', () => { if (t.value.trim()) { tijd.T.notities.push({ bij: tijd.T.stappen.at(-1)?.naam, t: +R.t.toFixed(2), tekst: t.value.trim() }); bewaar(true); } blad.sluit?.(); }, 'groot'); blad.toon([el('h2', 'Notitie bij het spel'), el('p', 'Wat vond je leuk, moeilijk of vreemd? Het moment in het spel wordt mee bewaard.'), t, b]); setTimeout(() => t.focus(), 50); } $('bNota').onclick = notitie;
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
function tijden() { const T = tijd.netjes(), t = el('table'); for (const s of T.stappen) { const r = el('tr'); r.append(el('td', s.naam), el('td', mmss(s.s))); t.append(r); } const r = el('tr', '', 'som'); r.append(el('td', 'Samen'), el('td', mmss(T.totaal))); t.append(r); blad.toon([el('h2', 'Speeltijd per stap'), el('p', 'Enkel de tijd dat het spel in beeld was.', 'klein'), t]); }
function uitleg() {
  const d = el('div', '', 'uitleg'); d.append(el('h2', 'Hoe het werkt'), rijen([
    rij('bouw', 'weet', 'Maak een plan', werken ? 'Tik onderaan op werkers, verzamelaars of verkenners.' : 'Kies een taak en tik op een leeg poppetje.'),
    rij('roep', 'moet', 'Rood moet, blauw mag', 'Regel eerst wat rood is. De rest kies je zelf.'),
    rij('dak', 'goed', 'Zorg voor eten en een dak', 'Anders worden mensen ziek. Vertrekken er twee gezinnen, dan is het jaar mislukt.'),
    rij('kijk', 'weet', 'Begin en kijk rond', 'Tik op iemand om mee te lopen, of op iets dat opvalt.'),
    rij('hand', 'stil', gsm ? 'Schuif met één vinger' : 'Sleep om te schuiven', gsm || matchMedia('(pointer: coarse)').matches ? 'Zoom en draai met twee vingers.' : 'Zoom met het wieltje. Draai met de rechtermuisknop of met het wieltje ingedrukt.'),
    rij('wacht', 'stil', 'Stop wanneer je wil', 'Het spel onthoudt waar je was.')]));
  if ($('makers')) { const m = el('details'), c = $('makers').content.cloneNode(true); m.append(el('summary', c.querySelector('h3')?.textContent || 'Met dank aan')); c.querySelector('h3')?.remove(); m.append(c); d.append(m); } // wie de opnames en modellen maakte, enkel op pagina's die ze gebruiken
  const k = el('div', '', 'rij'); const n = knop('Opnieuw beginnen', () => k.replaceChildren(...zekerRij(() => { begonnen = false; try { localStorage.removeItem(SLEUTEL); } catch { /* niets te wissen */ } location.search = '?nieuw'; }, () => $('bHulp').onclick()))); k.append(knop('Speeltijd per stap', tijden), n); blad.toon([d, k]);
}
$('bHulp').onclick = uitleg;

// ---- tempo ----
function tempoBij() { S.tempo = klem(S.tempo, 0, TEMPI.length - 1); const nu = tempoVan(S.tempo), s = Q.SEIZOEN / nu; $('tempoS').value = S.tempo; $('tempoT').textContent = beeldStap.traag && nu > 1 ? 'nu trager' : s >= 100 ? `duurt ${(s / 60).toFixed(1).replace('.0', '').replace('.', ',')} min` : `duurt ${Math.round(s)} s`; tijd.zet('tempo', Math.round(nu * 10) / 10); } let tempoVast = false; { const e = $('tempoS'), los = () => { tempoVast = false; }; e.oninput = () => { S.tempo = +e.value; if (Math.abs(S.tempo - Math.round(S.tempo)) < .12) S.tempo = Math.round(S.tempo); tempoBij(); }; e.addEventListener('pointerdown', () => { tempoVast = true; }); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, los, true); e.addEventListener('keydown', q => { if (/Arrow|Page|End|Home/.test(q.key)) { tempoVast = true; if (q.key !== 'End' && q.key !== 'Home') { q.preventDefault(); S.tempo = klem(S.tempo + (/Right|Up/.test(q.key) ? .25 : -.25), 0, TEMPI.length - 1); tempoBij(); } } }); e.addEventListener('keyup', los); }
/* losgelaten boven de ruststand: de tijd zakt in ongeveer twee seconden vloeiend terug */
function tempoZakt(dt) { if (tempoVast || S.tempo <= RUST) return; S.tempo = Math.max(RUST, RUST + (S.tempo - RUST) * Math.exp(-dt * 1.6) - dt * .04); tempoBij(); }

// ---- namen in het land: de drie bomen, en wat de verkenners vonden (20 seconden in beeld, daarna enkel van ver) ----
const labels = new Map(), nieuwTeken = new Map();
function labelsBij(dt) {
  const toon = new Map(), zet = (id, tekst, x, y, z) => { const s = beeld.scherm(x, y, z); if (s.voor && s.y > 60 && s.y < innerHeight - 40 && s.x > 40 && s.x < innerWidth - 90) toon.set(id, { s, tekst }); };
  if (R.fase === 'kiezen' || R.fase === 'dagmars') for (const b of BOMEN) if (R.ontdekt.includes(b.id)) zet(b.id, b.naam, b.x, hoogte(b.x, b.z) + 11, b.z); else if (R.mars?.ver === b.id) zet(b.id, 'Een grote boom?', b.x, hoogte(b.x, b.z) + 9, b.z); if (R.fase === 'dagmars' && R.mars.gestuurd && R.mars.naar) zet('doel', '', R.mars.naar.x, hoogte(R.mars.naar.x, R.mars.naar.z) + 5, R.mars.naar.z);
  if (soort === 'weide' && !werken) for (const b of buren(R)) zet(b.id, 'Schaduw', b.x, hoogte(b.x, b.z) + 7.5, b.z); if (soort === 'eten') for (const w of verzamelNu(R)) { const q = R.oogst[w]; if (q && w !== 'kastanjes') zet('w' + w, VERZAMEL[w].naam, q.x, hoogte(q.x, q.z) + 3, q.z); } if (R.tochtDoel && R.fase === 'plannen') zet('doel', '', R.tochtDoel.x, hoogte(R.tochtDoel.x, R.tochtDoel.z) + 6, R.tochtDoel.z);
  if (R.boom && R.fase !== 'storm') for (const v of VINDEN) if (R.bekend(v.id)) { const n = nieuwTeken.get(v.id); if (n > 0 || beeld.K.afst > 95) { zet(v.id, v.titel, v.x, hoogte(v.x, v.z) + 4, v.z); if (n > 0 && toon.has(v.id)) nieuwTeken.set(v.id, n - dt); } }
  if (R.fase !== 'storm' && !soort && $('blad').hidden) for (const o of feed.zichtbaar()) if (o.roept && !o.ballon) { const w = o.roept; zet('roep' + o.id, o.id === 'vraag' ? '!' : '?', w.x, hoogte(w.x, w.z) + 3, w.z); }
  for (const o of feed.zichtbaar()) for (const [woord, , p] of o.kanten || []) zet('kant' + woord, woord, p.x, hoogte(p.x, p.z) + 2, p.z);
  if (teken && $('blad').hidden) zet('kom', '?', teken.wie.x, hoogte(teken.wie.x, teken.wie.z) + 2.4, teken.wie.z);
  for (const [id, e] of labels) if (!toon.has(id)) { e.remove(); labels.delete(id); } for (const [id, { s, tekst }] of toon) { let e = labels.get(id); if (!e) { e = el('span', tekst, id === 'kom' ? 'roep kom' : id.startsWith('kant') ? 'kant' : id.startsWith('roep') ? 'roep' + (tekst === '!' ? ' nood' : '') : id === 'doel' ? 'doel' : VINDEN.some(v => v.id === id && v.dorp) ? 'dorp' : ''); if (id === 'kom') { e.setAttribute('role', 'button'); e.setAttribute('aria-label', 'Ga kijken'); e.onclick = () => teken?.doe(); } else if (id.startsWith('roep')) { /* wie roept, kan je aantikken: dat doet hetzelfde als zijn melding */ e.setAttribute('role', 'button'); e.setAttribute('aria-label', 'Luister'); e.onclick = () => { const o = feed.zichtbaar().find(o => 'roep' + o.id === id); if (!o) return; if (o.doe) return o.doe(); const p = typeof o.plek === 'function' ? o.plek() : o.plek ?? o.roept; if (p) { losVolgen(); kijkNaar(p.x, p.z, 22); } }; } $('labels').append(e); labels.set(id, e); } if (e.textContent !== tekst) e.textContent = tekst; e.style.left = s.x + 'px'; e.style.top = s.y + 'px'; }
}

// ---- lus ----
let klok = 0, vorige = 0, teller = 0, ringT = 0;
function meldKlaar(p) { const l = R.plannen.filter(q => q.soort === p.soort && q.klaar === R.nu), t = p.soort === 'oogst' ? 'De oogst is binnen.' : p.soort === 'herstel' ? 'De slaapzeilen hangen weer op.' : `${H(namen(l.map(q => q.id))[0])} ${l.length > 1 || ['vast', 'net', 'kring', 'palen'].includes(p.soort) ? 'zijn' : 'is'} klaar.`; feed.meld({ id: 'klaar' + p.soort, rang: NIEUWS, wie: 'De bouwers', tekst: t, plek: () => { const [x, z] = midden(p); return { x, z }; } }); }
function gebeurtenissen() {
  let delen = 0; for (const n of R.nieuws) {
    const ver = d => Math.hypot(d.x - beeld.cam.position.x, d.y - beeld.cam.position.y, d.z - beeld.cam.position.z); if (n.soort === 'deel') { beeld.val(n.d); beeld.vuil.delen = 1; if (delen++ < 3) geluid.tik(ver(n.d), n.d.mat !== 'steen', n.d); } if (n.soort === 'kap') beeld.kap(n.i); if (n.soort === 'klaar') { beeld.vuil.plannen = beeld.vuil.gewas = beeld.vuil.grond = 1; meldKlaar(n.p); }
    if (n.soort === 'zelfwerk') feed.noteer({ id: 'zelfwerk' + R.nu, wie: 'De bouwers', tekst: `Wij waren nog vrij. We zijn begonnen aan ${som([...new Set(n.wat.map(k => HET[k]))])}.` });
    if (ZELF[n.soort] || n.soort === 'extra') { const t = ZELF[n.soort] || extraZin(n.moed); feed.noteer({ id: n.soort + R.nu, wie: 'De bouwers', tekst: t }); if (!opTocht() && (!spreker || n.soort !== 'extra')) zeg(n.soort === 'zelfeten' ? lid(0) : R.wie[7], t); }
    if (n.soort === 'ver') stem('Een verkenner', 'In de verte zien we een grote oude boom. We gaan daar kijken.');
    if (n.soort === 'vind') { nieuwTeken.set(n.v.id, 20); beeld.vuil.planten = 1; feed.noteer({ id: 'vind' + n.v.id, wie: R.zoek ? 'De herder' : R.buit?.some(b => b.soort === 'spoor' && b.wat === n.v.id) ? 'De kinderen' : 'De verkenners', tekst: n.v.zin, plek: () => n.v }); } if (n.soort === 'schat' && R.schatten.length === 1) feed.noteer({ id: 'schat', wie: 'De kinderen', tekst: 'We bewaren wat we vinden. Het ligt op een plank bij het vuur.', plek: R.schatplek }); if (n.soort === 'buit' && n.b.soort !== 'spoor') feed.noteer({ id: 'buit' + R.nu + n.b.soort + (n.b.wat || ''), wie: 'De kinderen', tekst: n.b.zin, plek: { x: n.b.x, z: n.b.z } }); if (n.soort === 'plek') plekGevonden(n.b); if (n.soort === 'zegt' && beeld.K.volg?.kind) zeg(n.wie, n.tekst); if (n.soort === 'snuffel') { if (beeld.K.volg?.kind) zeg(R.kinderen[n.groep ? 3 : 0], n.groep ? 'Kijk hier eens! Tik op de ring.' : 'De hond heeft iets gevonden! Tik op de ring.'); } if (n.soort === 'schade') { beeld.vuil.delen = beeld.vuil.gewas = 1; const h = n.weg.includes('hooi'), o = n.weg.includes('oogst'); feed.noteer({ id: 'schade', plek: R.kamp, wie: 'Een herder', tekst: h && o ? 'De wind heeft een deel van het hooi weggeblazen. En wat nog op het veld stond, ligt plat. De helft daarvan zijn we kwijt.' : h ? 'De wind heeft een deel van het hooi weggeblazen.' : 'Wat nog op het veld stond, ligt plat. De helft daarvan zijn we kwijt.' }); } if (n.soort === 'storm') stormBegint(); if (n.soort === 'zeil') { beeld.vlieg(n.delen); } if (n.soort === 'krak' || n.soort === 'valt') { geluid.krak(n.soort === 'valt'); beeld.vuil.delen = beeld.vuil.plannen = 1; } } R.nieuws.length = 0;
}
// Loop je mee met de kinderen of sta je bij iets dat ze vonden, dan gaat het spel nooit sneller dan gewoon: anders is het voorbij voor je kijkt.
const dichtbij = () => beeld.K.afst < 45 && ((R.speur || []).some(g => { const p = g.fase === 'kijk' && plekVan(R, g); return p && Math.hypot(p.x - beeld.K.x, p.z - beeld.K.z) < 14; }) || (R.hulp && !R.hulp.klaar && Math.hypot(R.hulp.x - beeld.K.x, R.hulp.z - beeld.K.z) < 12));
// Een uitnodiging is enkel een teken in de wereld: tik erop en je bent er. Wat je laat liggen, staat in het dagboek.
let teken = null;
function meeBij(dt) {
  const mee = volgt?.kind ? groepVan(R, volgt) : -1, [a, b] = R.speur || [], kan = [], bezig = opTocht() || !$('volg').hidden || !$('schets').hidden || !$('blad').hidden; teken = null; if (R.fase !== 'uitvoeren' || !a) return;
  const erbij = (soort, wie, tekst, doe, plek) => kan.push({ soort, wie, tekst, doe, plek }); if (mee !== 0 && a.fase === 'kijk' && a.doel) erbij('hond', R.honden[1], 'De hond heeft iets gevonden.', () => naarVondst(a, eersteKind(R), 'De hond heeft iets gevonden! Tik op de ring.'), plekVan(R, a)); if (b.fase === 'hulp' && R.hulp?.wacht) erbij('hulp', eersteKind(R, 1), `${HULP[R.nu].knop}. Het hoeft niet.`, naarHulp, R.hulp); if (mee !== 1 && b.fase === 'kijk' && b.doel) erbij('kinderen', eersteKind(R, 1), 'De kinderen hebben iets gevonden.', () => naarVondst(b, eersteKind(R, 1), 'Kijk hier eens! Tik op de ring.'), plekVan(R, b));
  const q = nodigUit(R, kan, dt, bezig); if (q) { if (!feed.boek.some(o => o.id === q.soort && o.plek?.x === +q.plek.x.toFixed(1))) feed.noteer({ id: q.soort, wie: 'De kinderen', tekst: q.tekst, plek: q.plek }); teken = { ...q, doe: () => { tijd.tel('op teken getikt'); R.ritme.uit = null; teken = null; q.doe(); } }; }
}
// Een vraag: de tijd staat stil tot er een antwoord is. Rondkijken mag intussen gewoon.
let vraagId = null;
const opTocht = () => !!volgt || dichtbij() || !!R.zoek;
function vraagBij() {
  if (!R.wacht && opTocht() && !(R.sz === 2 && !R.stormGeweest && R.t > Q.STORMUUR - .03)) return; // wie iemand volgt of helpt, wordt niet onderbroken: enkel de storm kan niet wachten
  const v = $('schets').hidden && $('blad').hidden && !wachtSchets || R.wacht ? vraagt(R) : null; if (v?.id === vraagId && (!v || feed.heeft('vraag'))) return; const oud = vraagId; vraagId = v?.id || null; feed.weg('vraag'); document.body.classList.toggle('wacht', !!v); if (!v) { if (oud) bewaar(); return; }
  if (oud !== v.id) { geluid.toon([392, 494]); tijd.tel('vraag ' + v.id); } const w = R.wie[v.wie].uit ? lid(1) : R.wie[v.wie];
  feed.weg('belang'); feed.meld({ id: 'vraag', rang: KEUZE, ballon: true, wie: v.naam, tekst: v.tekst, plek: () => w, roept: w, kanten: v.keuzes.filter(k => k[2]), knoppen: v.keuzes.map(([woord], i) => [woord, () => { const a = antwoord(R, i); feed.weg('vraag'); vraagId = null; document.body.classList.remove('wacht'); /* ook wie net iemand volgt, is de vraag nu kwijt */ if (!a) return; feed.noteer({ id: 'vraag' + v.id, wie: v.naam, tekst: `${v.tekst} Jij koos: ${a[0].toLowerCase()}${a.slice(1)}.`, plek: w }); tijd.tel('antwoord'); geluid.tik(5, true); vraagBij(); }]) });
}
let wijs; // gemaakt in begin(), als er een beeld is
function naarVondst(g, wie, zin) { const v = plekVan(R, g); g.s = 0; losVolgen(); $('volg').hidden = true; kijkNaar(v.x, v.z, 12, .3); zeg(wie, zin); } // de camera gaat naar de vondst zelf, niet naar wie ernaast staat
function naarHulp() { const H = R.hulp; kijkNaar(H.x, H.z, 15); zeg(eersteKind(R, 1), HULP[R.nu].vraag); }
function beeldStap(dt) {
  klok += dt; tempoZakt(dt); const voor = R.fase, rustig = !$('schets').hidden ? .3 : 1; const traag = R.fase === 'uitvoeren' && (!!beeld.K.volg?.kind || dichtbij()); R.tempo = traag ? Math.min(1, tempoVan(S.tempo)) : tempoVan(S.tempo); if (WANDEL.aan && R.fase === 'uitvoeren' && beeld.K.afst < 14) R.tempo = Math.min(WANDEL.vlakbij + (WANDEL.tempo - WANDEL.vlakbij) * Math.max(0, Math.min(1, (beeld.K.afst - 9.5) / 4)), R.tempo); /* van heel dichtbij wandelen ze in plaats van te hollen */ if (traag !== beeldStap.traag) { beeldStap.traag = traag; tempoBij(); } let d = dt * (R.fase === 'uitvoeren' ? R.tempo : R.fase === 'dagmars' && !R.mars?.kijk ? 1.35 : 1) * rustig; marsKijk(dt); if (!$('blad').hidden && $('blad').className === 'midden' && ['uitvoeren', 'storm', 'aankomst'].includes(R.fase)) d = 0; if (!$('brief').hidden && R.fase === 'uitvoeren') d *= .3; if (!begonnen || beeld.film || (!$('brief').hidden && R.fase === 'dagmars')) d = 0;
  const st0 = R.st, z0 = !!R.zoek; while (d > 1e-6) { const s = Math.min(.1, d); Q.stap(R, s); d -= s; if (R.fase !== voor) break; } gebeurtenissen(); toetsen(dt); wijs?.stap(R, R.fase === 'uitvoeren' && begonnen && !beeld.film && $('schets').hidden && $('blad').hidden && !belang?.nu); $('stormregel').hidden = R.fase !== 'storm'; geluid.stap(beeld.K, klok, Q.regent(R) > .3, R.fase === 'storm' ? klem(R.st / 10, 0, 1) * klem((42 - R.st) / 10, 0, 1) : 0, R, beeld);
  beeld.teken(R, dt, klok); if (wachtSchets && klok > wachtSchets.t) { neemSchets(wachtSchets.id); toonSchets(wachtSchets.id); wachtSchets = null; }
  if (begonnen) { tijd.deel(R.fase === 'avond' ? ($('blad').hidden ? 'rondkijken' : 'terugblik') : R.fase === 'uitvoeren' && R.wacht ? 'vraag beantwoorden' : R.fase !== 'plannen' ? null : !$('blad').hidden ? 'schetsboek of uitleg' : !$('brief').hidden ? 'verslag of tip lezen' : ghost?.bestaand ? 'plan aanpassen' : soort ? SOORTEN[soort]?.naam || H(soort) : 'rondkijken'); if (!test) tijd.tik(); if ((lokaalT -= dt) < 0) bewaar((kluisT -= 5) < 0); }
  if (R.fase !== 'uitvoeren' && vraagId) { vraagId = null; document.body.classList.remove('wacht'); }
  if ((ringT -= dt) < 0) { ringT = .4; ringBij(); if (R.fase === 'uitvoeren') vraagBij(); meeBij(.4); if (R.fase === 'uitvoeren') { wervenBij(); const w = W.waarschuwing(R); if (w) { R.gezegd[w.id] = 1; stem(w.wie, w.zin, gezinVan(w.wie)); if (w.dringend) dringendBij(w); } } }
  if (ghost && !$('keur').hidden && (ghost.p || ghost.bestaand)) { const [x, z] = midden(ghost.p || ghost.bestaand), s = beeld.scherm(x, hoogte(x, z) + 3, z); const kh = $('keur').offsetHeight, kb = $('keur').offsetWidth / 2 + 8; $('keur').style.left = klem(s.x, kb, Math.max(kb, innerWidth - kb - 58)) + 'px'; $('keur').style.top = klem(s.y, kh + 34, innerHeight - $('plan').offsetHeight + 10) + 'px'; }
  werken?.stap((teller = (teller + 1) % 20) === 0); handvatBij(); lijnwerk.stap(lijnNu()); if (R.fase === 'storm') for (const [s, z] of STORMZIN) if (st0 < s && R.st >= s) zeg(R.wie[s < 1 ? 3 : 4], z);
  if (spreker && klok < spreker.tot) { $('zegt').hidden = false; (ballon ??= maakBallon($('zegt')))(hoofd(spreker.w)); } else if (spreker) { spreker = null; $('zegt').hidden = true; }
  { const o = feed.zichtbaar().find(o => o.ballon) || null; if (o && spreker) { spreker = null; $('zegt').hidden = true; } (belang ??= maakBelang(hoofd)).stap(o, !$('schets').hidden || !$('blad').hidden); }
  if (plekGevonden.tot && klok > plekGevonden.tot) { plekGevonden.tot = 0; if (R.fase === 'dagmars' && !beeld.K.volg && Math.hypot(beeld.K.dx - plekGevonden.b.x, beeld.K.dz - plekGevonden.b.z) < 2) volgen(R.wie[11]); }
  volgStap(); { /* meelopen met de kinderen is het leukste deel, dus dat staat in beeld en niet enkel in het dagboek */ const k = $('metkind'), g = R.speur?.[0], aan = begonnen && R.fase === 'uitvoeren' && !R.zoek && !volgt && !beeld.film && $('volg').hidden && $('schets').hidden && $('blad').hidden && $('brief').hidden && $('zegt').hidden && !!g && g.fase !== 'thuis'; if (k.hidden === aan) k.hidden = !aan; } kring?.stap(dt); feed.stap(); labelsBij(dt); if (R.fase === 'dagmars' && voor === 'aankomst') toonMars(); if (R.fase === 'kiezen' && voor === 'dagmars') { tijd.stap(...stapNaam()); plekkeuze(); } if (voor === 'storm' && R.fase === 'uitvoeren') stormVoorbij(); if (z0 && !R.zoek && R.fase === 'uitvoeren') { tijd.stap(...stapNaam()); $('volg').textContent = 'Terug volgen'; $('volg').hidden = true; if (volgt === R.wie[3]) { zeg(R.wie[3], 'Alle geiten zijn weer thuis. Bedankt om mee te zoeken!'); volgt = beeld.K.volg = null; } } if (voor === 'uitvoeren' && R.fase === 'avond') avond();
}
function toonFase() { // na het openen: verder waar je was
  kop(); tempoBij(); tijd.stap(...stapNaam()); const f = R.fase; if (f === 'dagmars') toonMars(); if (f === 'kiezen') plekkeuze(); if (f === 'aankomst') { klaarzetten(f); if (beeld.toonAankomst && !S.geland) { beeld.toonAankomst(R, () => { S.geland = 1; R.st = 9.5; tijd.tel('aankomst ' + (beeld.sloeg ? 'overgeslagen' : 'bekeken')); }); return; } beeld.naar(STRAND.x + KIJK.aankomst[0], STRAND.z + KIJK.aankomst[1], KIJK.aankomst[2], KIJK.aankomst[3]); } if (f === 'plannen') naarPlannen(); if (f === 'uitvoeren') { toonUitvoeren(); beeld.naar(R.kamp.x, R.kamp.z, 46); if (R.zoek) stormVoorbij(); } if (f === 'storm') stormBegint(); if (f === 'avond') { klaarzetten(f); beeld.naar(R.vuur.x, R.vuur.z, 24, beeld.vrijeHoek(R, R.vuur.x, R.vuur.z, 24, beeld.K.yaw)); rondkijken(); } if (f === 'raad') toonRaad(); if (f === 'einde') toonEinde();
}
function laad(o) { R = Q.uitpakken(o.R); Object.assign(S, o.S || {}); feed.boek = S.boek; tijd = maakTijd(o.T); }
function zekerRij(ja, nee) { const j = knop('Ja, opnieuw beginnen', ja); j.disabled = true; setTimeout(() => { j.disabled = false; }, 700); return [el('p', 'Zeker? Dan ben je dit spel kwijt.'), j, knop('Nee, dit spel houden', nee, 'groot')]; } // even wachten: wie dubbel tikt, mag zijn spel niet verliezen
function voorblad(o, vorig) { // begin, of ga verder
  const e = [el('h1', 'Het eerste jaar'), el('p', 'Twaalf mensen komen met een schip aan op een eiland. Ze hebben vijf geiten, twee honden en een ezel bij, en eten voor drie seizoenen. Jij helpt hen om een jaar te overleven. Dat kan ook mislukken. Daarna kies je waar hun dorp komt.'), el('p', 'Neem je tijd. Je kan altijd stoppen en later verder spelen. Het spel meet hoe lang elke stap duurt.', 'klein'), ...(vorig && !o ? [el('p', 'Dit is een nieuwe versie. Het spel begint opnieuw. Je vorige speeltijden en notities zijn bewaard.', 'klein')] : [])], r = el('div', '', 'rij'), start = verder => { geluid.start(); $('voor').hidden = true; if (verder) { laad(verder); Object.assign(beeld.vuil, { planten: 1, delen: 1, plannen: 1, grond: 1, gewas: 1 }); } begonnen = true; window.PROEF.R = R; toonFase(); };
  const snel = knop('Meteen naar het eerste plan', () => { // zonder aankomst en verkenning, onder de oude eik
    if (o && !snel.zeker) return r.replaceChildren(...zekerRij(() => { snel.zeker = true; snel.onclick(); }, () => voorblad(o, vorig)));
    R.ontdekt = BOMEN.map(b => b.id); Q.kiesKamp(R, 'eik'); [...R.wie, ...R.kinderen, ...R.geiten, ...R.honden, R.ezel].forEach((w, i) => { w.x = R.vuur.x + Math.cos(i * 2.4) * (2 + i * .25); w.z = R.vuur.z + Math.sin(i * 2.4) * (2 + i * .25); }); start(); });
  const nieuw = knop(o ? 'Opnieuw beginnen' : 'Aan land', () => { if (o) return r.replaceChildren(...zekerRij(() => start(), () => voorblad(o, vorig))); start(); }, o ? '' : 'groot'); nieuw.id = 'start'; r.append(nieuw, snel); if (window.__begin) { const b = knop(window.__begin.naam, () => start({ R: structuredClone(window.__begin.R) }), 'groot'); b.id = 'proef'; nieuw.className = ''; r.prepend(b); } /* een proef opent op een klaargezet moment */ if (o) { const v = knop(`Verder: ${o.waar || o.T?.stappen?.at(-1)?.naam || 'waar je was'}`, () => start(o), 'groot'); v.id = 'verderspelen'; r.append(v); } e.push(r); $('voorin').replaceChildren(...e); $('voor').hidden = false;
}
function vorigeProef() { // een spel van de vorige versie past niet meer: de speeltijden en notities ervan gaan wel mee naar de databank
  try { const o = JSON.parse(localStorage.getItem(VORIG)); if (o?.T?.id && !o.bewaard) kluis.klaar.then(db => { if (!db) return; kluis.schrijf('tijd/' + o.T.id, { ...o.T, versie: 1 }); localStorage.setItem(VORIG, JSON.stringify({ ...o, bewaard: 1 })); }); return !!o?.T; } catch { return false; }
}
async function begin() {
  if (url.has('nieuw')) try { url.delete('nieuw'); history.replaceState(null, '', location.pathname + (`${url}` ? '?' + url : '')); url.set('nieuw', ''); } catch { /* wie later herlaadt, vindt zo zijn nieuwe spel terug */ }
  let o = test || url.has('nieuw') ? null : lees(); const vorig = !test && vorigeProef(); if (o?.R) { try { Q.uitpakken(o.R); } catch (e) { console.warn('bewaard spel niet leesbaar', e); o = null; } } else o = null;
  R = Q.nieuw(+url.get('zaad') || 1 + Math.floor(Math.random() * 9999)); tijd = maakTijd(); beeld = maakBeeld(doek, url.has('licht')); wijs = maakWijs({ beeld, pak: (w, n) => { if (w.doel != null) { if (beeld.K.afst > 40) { const v = R.actief.get(w.doel); if (v) return kijkNaar(v.x, v.z, 18); } return ontdek(w.doel); } raapStuk(w.hulp); if (n > 1 && beeld.K.dafst > 18 && R.hulp && !R.hulp.klaar) { losVolgen(); kijkNaar(R.hulp.x, R.hulp.z, 15); } /* van ver liggen ze op elkaar: dan komt de camera dichterbij */ }, stop: () => { if (R.hulp) R.hulp.klaar = 'zelf'; tijd.tel('niet geholpen'); } }); addEventListener('resize', beeld.maat); werken = maakWerken({ R: () => R, beeld, doe: WERK, voet: $('begin') }); Object.assign(beeld.K, { x: STRAND.x + KIJK.begin[0], dx: STRAND.x + KIJK.begin[0], z: STRAND.z + KIJK.begin[1], dz: STRAND.z + KIJK.begin[1], afst: 80, dafst: 80 }); klaarzetten('aankomst'); kop(); voorblad(o, vorig);
  if (!o && !test && !url.has('nieuw')) kluis.laatste().then(d => { if (!d || begonnen) return; try { if (d.versie !== VERSIE) return; const q = { R: JSON.parse(d.R), T: JSON.parse(d.T), waar: d.waar }; Q.uitpakken(q.R); voorblad(q); } catch { /* onleesbaar: gewoon nieuw */ } });
  window.PROEF = { R, S, WANDEL, werken, naarPlannen, geluid, Q, W, beeld, get tijd() { return tijd; }, stap: beeldStap, get kring() { return kring; }, begin(o) { laad(o); Object.assign(beeld.vuil, { planten: 1, delen: 1, plannen: 1, grond: 1, gewas: 1 }); begonnen = true; window.PROEF.R = R; $('voor').hidden = true; toonFase(); }, get boek() { return feed.boek; }, ontdek, tik, volgen, kies, bewaar, naarVondst, zeg }; await beeld.vooraf?.(); beeldStap(.016); $('laden').style.opacity = 0; setTimeout(() => $('laden').remove(), 800); requestAnimationFrame(lus); setTimeout(() => { if (!begonnen) beeld.aankomstVooraf?.(R); }, 400);
}
// ---- vangnet: er is altijd een volgende stap. Staat er geen enkele knop of kaart die verder leidt, dan komt er een knop die dat wel doet ----
const VERDER = { kiezen: ['Kies een plek voor het kamp', () => plekkeuze()], plannen: ['Verder met plannen', () => naarPlannen()], avond: ['Verder', () => rondkijken()], raad: ['Naar de raad', () => toonRaad()], einde: ['Terug naar het overzicht', () => toonEinde.blad ? toonEinde.blad() : toonEinde()] };
const net = { leeg: 0, merk: '', stil: 0, fouten: 0, doe: null };
function vangnet(dt) {
  if (!begonnen || !R) return; const open = id => !$(id).hidden, vrij = !open('blad') && !open('schets') && !open('brief') && !open('voor') && !wachtSchets, eigen = { plannen: 'plan', raad: 'raad', avond: 'rond' }[R.fase];
  net.leeg = VERDER[R.fase] && vrij && !(eigen && open(eigen)) ? net.leeg + dt : 0; const merk = [R.fase, R.nu, R.t, R.st, R.ontdekt.length].join(); net.stil = !VERDER[R.fase] && vrij && merk === net.merk && R.fase !== 'dagmars' && !R.wacht ? net.stil + dt : 0; net.merk = merk;
  if (beeld.film) net.stil = 0; /* tijdens de aankomst staat de spelklok stil: dat is geen fout */ const k = net.fouten > 20 || net.stil > 12 ? ['Er loopt iets vast. Tik om verder te gaan', () => { try { bewaar(true); } catch { /* de vorige stand blijft */ } location.reload(); }] : net.leeg > 3.5 ? VERDER[R.fase] : null;
  net.doe = k?.[1]; if (k) $('verderop').textContent = k[0]; $('verderop').hidden = !k;
}
$('verderop').onclick = () => { const f = net.doe; net.leeg = net.stil = 0; $('verderop').hidden = true; f?.(); };
function lus(t) { // eerst de volgende beurt vastleggen: een fout in één beeld mag het spel nooit stilzetten
  requestAnimationFrame(lus); const dt = Math.min(.1, (t - vorige) / 1000 || .016); vorige = t; if (test) return;
  try { beeldStap(dt); net.fouten = 0; } catch (e) { if (!net.fouten++) console.error(e); } vangnet(dt);
}
begin();
