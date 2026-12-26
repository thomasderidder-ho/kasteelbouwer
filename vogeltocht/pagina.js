/* Proef "vogeltocht": het echte landschap door de ogen van de speler. Petru (de vogelkenner) en Lena staan naast je.
   Drie spelvormen in dezelfde scène: Lena noemt een vogel en jij zoekt hem; je hoort een vogel en zoekt wie zingt; Petru wijst een vogel aan en jij zegt wie het is.
   Het niveau volgt wat je herkent, niet je leeftijd: een vogel die je meteen vindt, ken je. Ken je alle vogels van nu, dan komen er twee nieuwe bij, in de volgorde van ORDE.
   Wie hem niet vindt, krijgt hem getoond, en moet hem later nog eens zelf vinden. Geen punten, geen tijd die telt. Petru zegt nooit "fout", wel "Kijk nog eens".
   Meting (enkel om bij te sturen): per vraag de spelvorm, gevraagde en aangetikte vogels, hoe lang zoeken, hulp, en of de tocht uitgespeeld of gestopt werd. In de databank van de pagina (tochten/ en spelers/). */
import * as THREE from 'three';
import { K as KERN } from '../kern/js/kern.js';
import { maakLod } from '../kern/js/lod.js';
import { maakBeeld } from '../ronde/js/beeld.js';
import { hoogte } from '../ronde/js/land.js';
import * as Q from '../ronde/js/jaar.js';
import { maakVogels } from '../kern/js/jaar1/vogels/index.js';
import { SOORT2 } from '../kern/js/jaar1/vogels/soorten2.js';
import { KENNER } from '../kern/js/jaar1/vogels/kenner.js';
import { BRON, opnames } from '../ronde/js/plugin/lessen/bron.js';
const $ = id => document.getElementById(id), klem = (v, a, b) => Math.max(a, Math.min(b, v)), canvas = $('doek'), rnd = L => L[Math.floor(Math.random() * L.length)], schud = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
KERN.lod ??= maakLod(KERN.kwal ?? 'vol');

/* ---- de vogels, van makkelijk naar moeilijk. Enkel wie op een tak, de grond of in de lucht zit: stam, water en rots kent de vlucht nog niet ---- */
const ORDE = ['merel', 'kraai', 'mus', 'roodborst', 'koolmees', 'houtduif', 'zwaluw', 'meeuw', 'vink', 'putter', 'hop', 'gaai', 'pimpelmees', 'kwik', 'gierzwaluw', 'koekoek', 'vinkv', 'roodborsttapuit', 'zwartkop', 'tortel', 'torenvalk', 'klauwier', 'bijeneter', 'grasmus', 'winterkoning', 'nachtegaal', 'patrijs', 'kraanvogel'].filter(k => SOORT2[k] && KENNER[k]);
const NAAM = { roodborst: 'het roodborstje', mus: 'de mus', kraai: 'de kraai', meeuw: 'de meeuw', zwaluw: 'de zwaluw', vinkv: 'de vink (vrouwtje)', klauwier: 'de klauwier', kwik: 'de kwikstaart', tortel: 'de tortelduif', patrijs: 'de patrijs', grasmus: 'de kleine zwartkop' };
const naam = k => NAAM[k] ?? 'de ' + KENNER[k].naam.replace(/ \(.*\)/, '').toLowerCase(), kort = k => naam(k).replace(/^(de|het) /, ''), Naam = k => naam(k)[0].toUpperCase() + naam(k).slice(1);
const punt = t => /[.!?]$/.test(t) ? t : t + '.', kijk = (k, n = 1) => KENNER[k].kijk.slice(0, n).map(punt).join(' ');
const groep = k => k.endsWith('v') && KENNER[k.slice(0, -1)] ? k.slice(0, -1) : k, zelfde = (a, b) => groep(a) === groep(b);
const VLIEGT = new Set(['gierzwaluw', 'zwaluw']), zitVan = k => VLIEGT.has(k) ? 'lucht' : k === 'kraanvogel' ? 'ver' : SOORT2[k].zit === 'grond' || SOORT2[k].zit === 'rots' ? 'grond' : 'tak';
const zingt = k => opnames(k).length > 0;

/* ---- het landschap zonder mensen ---- */
const B = maakBeeld(canvas), R = Q.nieuw(1), cam = KERN.cam; Q.kiesKamp(R, 'eik'); Object.assign(R, { fase: 'uitvoeren', sz: 0, t: .42, honden: [], geiten: [] }); R.zicht.fill(1); R.zichtV++;
for (const w of [...R.wie, ...R.kinderen]) w.uit = true; R.ezel.x = 0; R.ezel.z = -30; Object.assign(B.vuil, { planten: 1, delen: 1, plannen: 1, grond: 1, gewas: 1 }); KERN.mist = .3;
if (B.vogels) B.vogels.stil = true;
const STA = { x: -12.6, z: -28 }; STA.y = hoogte(STA.x, STA.z) + 1.55;
{ const P = KERN.planten, v = P?.verberg?.bind(P); if (v) P.verberg = f => v(p => f(p) || Math.hypot(p.x - STA.x, p.z - STA.z) < 3.5 && P.S[p.s].h * p.sy < 3); }

/* ---- zitplaatsen: zo dat er geen struik tussen jou en de vogel staat ---- */
const PL = KERN.planten?.P ?? [], PS = KERN.planten?.S ?? [], hoog = p => PS[p.s] ? PS[p.s].h * p.sy : 0, straal = p => PS[p.s] ? PS[p.s].r * p.sx : 1;
const afst = (x, z) => Math.hypot(x - STA.x, z - STA.z);
function zichtbaar(x, z, y) {
  const dx = x - STA.x, dz = z - STA.z, L = Math.hypot(dx, dz);
  for (const p of PL) { if (p.weg) continue; const px = p.x - STA.x, pz = p.z - STA.z, f = (px * dx + pz * dz) / (L * L); if (f < .05 || f > .97) continue; const d = Math.abs(px * dz - pz * dx) / L, h = hoog(p) * .92 + p.y; if (d < straal(p) + .35 && h > STA.y + (y - STA.y) * f - .2) return false; }
  return true;
}
const plaats = (x, z) => ({ x, z, y: hoogte(x, z), ruim: 1.2, vrij: true });
const vrijVanPlant = (x, z, r) => !PL.some(p => !p.weg && Math.abs(p.x - x) < 6 && Math.abs(p.z - z) < 6 && Math.hypot(p.x - x, p.z - z) < straal(p) + r && hoog(p) > .35);
function ring(r0, r1, n, toets) { const L = []; for (let i = 0; i < n * 12 && L.length < n; i++) { const a = i * 2.39996, r = r0 + (r1 - r0) * ((i * .618) % 1), x = STA.x + Math.cos(a) * r, z = STA.z + Math.sin(a) * r, y = hoogte(x, z); if (y < .4 || !toets(x, z, y)) continue; L.push(plaats(x, z)); } return L; }
const top = (h0, h1, r0, r1, n) => PL.filter(p => !p.weg && hoog(p) > h0 && hoog(p) < h1 && afst(p.x, p.z) > r0 && afst(p.x, p.z) < r1).map(p => { const a = Math.atan2(STA.z - p.z, STA.x - p.x), r = straal(p) * .3, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; return { x, z, y: p.y + hoog(p) * .97, ruim: .6, vrij: true, tak: true }; }).filter(q => zichtbaar(q.x, q.z, q.y + .3)).slice(0, n);
const PLEK = { tak: top(.5, 3, 5, 24, 40), grond: ring(6, 30, 40, (x, z, y) => vrijVanPlant(x, z, 1) && zichtbaar(x, z, y + .2)), ver: ring(24, 50, 8, (x, z, y) => vrijVanPlant(x, z, .6) && zichtbaar(x, z, y + 1.1)) };
/* waar een vogel op de grond zoekt, is het gras kort of platgetrapt (dezelfde slijtplekken als in het spel): anders verdwijnt een mus helemaal in de halmen */
R.slijt = [...PLEK.grond.map(p => [p.x, p.z, .9, .8]), ...PLEK.ver.map(p => [p.x, p.z, 1.6, .6])]; B.vuil.grond = 1;

/* ---- je eigen ogen ---- */
const WIJD = 62, ENG = 11, oog = { yaw: 0, pitch: .04, fov: WIJD, doel: null }; { const z = KERN.zon.position.clone().sub(KERN.zon.target.position); oog.yaw = Math.atan2(-z.x, -z.z) + 2.2; }
const kijkRicht = () => new THREE.Vector3(-Math.sin(oog.yaw) * Math.cos(oog.pitch), Math.sin(oog.pitch), -Math.cos(oog.yaw) * Math.cos(oog.pitch));
const eigen = cam.updateMatrixWorld.bind(cam); cam.updateMatrixWorld = f => { cam.near = .1; cam.fov = oog.fov; cam.aspect = innerWidth / innerHeight; cam.position.set(STA.x, STA.y, STA.z); const d = kijkRicht(); cam.lookAt(STA.x + d.x, STA.y + d.y, STA.z + d.z); cam.updateProjectionMatrix(); eigen(f); };
const zoom = () => klem((WIJD - oog.fov) / (WIJD - ENG), 0, 1);
// Zoomgrens (vogelthread 26-12): een vogel in beeld hoogstens een derde van de beeldhoogte, uilen tot de helft.
function minFov() { if (!V) return 5; const r = kijkRicht(); let m = 5; for (const b of V.lijst) { const dx = b.x - STA.x, dy = b.y - STA.y, dz = b.z - STA.z, d = Math.hypot(dx, dy, dz); if (d < .5) continue; const hoek = Math.acos(klem((dx * r.x + dy * r.y + dz * r.z) / d, -1, 1)) * 180 / Math.PI; if (hoek > oog.fov * .6) continue; const ang = 2 * Math.atan((b.P.maat ?? 1) * .47 / 2 / d) * 180 / Math.PI; m = Math.max(m, ang * (/uil/.test(b.soort) ? 2 : 3)); } return Math.min(m, WIJD); }
function zetFov(f) { oog.fov = klem(f, f < oog.fov ? Math.min(oog.fov, minFov()) : 5, WIJD); $('kijk').setAttribute('aria-pressed', zoom() > .5); $('koker').style.opacity = (zoom() * .9).toFixed(2); }
function richtOp(x, y, z, fov = null, snel = 1.6) { const dx = x - STA.x, dy = y - STA.y, dz = z - STA.z; oog.doel = { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), fov: fov ?? oog.fov, snel }; }
function naarScherm(x, y, z) { const v = new THREE.Vector3(x, y, z).project(cam), voor = new THREE.Vector3(x - STA.x, y - STA.y, z - STA.z).dot(kijkRicht()) > 0; return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, voor }; }
function straalNaar(px, py) { const v = new THREE.Vector3(px / innerWidth * 2 - 1, -(py / innerHeight * 2 - 1), .5).unproject(cam).sub(cam.position).normalize(); return { yaw: Math.atan2(-v.x, -v.z), pitch: Math.asin(klem(v.y, -1, 1)) }; }

/* ---- de vogels: de modellen en beweging van het spel. Wie ingezoomd kijkt, ziet hem fijner: de afstand voor het detail deelt door de zoom ---- */
const LODZ = Object.create(KERN.lod); LODZ.afstand = (x, y, z) => KERN.lod.afstand(x, y, z) * oog.fov / WIJD;
const KV = Object.create(KERN); Object.defineProperty(KV, 'lod', { value: LODZ });
let V = null, nu = []; // nu = de soorten in de scène
const plekVoor = b => (PLEK[zitVan(b.soort)] ?? []).filter(p => p.vrij && !V.lijst.some(o => o !== b && o.staat === 'zit' && Math.hypot(o.x - p.x, o.z - p.z) < 1.2));
function scène(soorten) {
  if (V) { KERN.sc.remove(V.groep); for (const p of [...PLEK.tak, ...PLEK.grond, ...PLEK.ver]) p.vrij = true; }
  const S = Object.fromEntries(soorten.map(k => [k, SOORT2[k]])), pl = Object.fromEntries(soorten.map(k => [k, b => plekVoor(b)]));
  V = maakVogels({ KERN: KV, hoogte: (x, z) => Math.max(0, hoogte(x, z)), plekken: pl, soorten: S }); V.groep.name = 'vogeltocht'; KERN.sc.add(V.groep);
  V.W.plek = b => { const L = plekVoor(b); return L.length ? rnd(L) : null; };
  nu = soorten; const aantal = k => VLIEGT.has(k) ? 3 : soorten.length > 10 ? 1 : 2;
  for (const s of soorten) for (let i = 0; i < aantal(s); i++) {
    if (VLIEGT.has(s)) { const b = V.bij(s, { x: STA.x, z: STA.z, r: s === 'zwaluw' ? 22 : 45 }, false); if (b) { const a = Math.random() * 6.28, r = s === 'zwaluw' ? 12 : 25; b.inLucht(STA.x + Math.cos(a) * r, STA.y + (s === 'zwaluw' ? 2.5 : 22), STA.z + Math.sin(a) * r, Math.random() * 6.28); } continue; }
    const p = V.W.plek({ soort: s }); if (!p) continue; const b = V.bij(s, { x: p.x, z: p.z, r: 20 }, false); if (!b) continue; p.vrij = false; b.zet(p); b.yaw = Math.random() * 6.28; b.rust = 25 + Math.random() * 50;
  }
}
const vogels = () => V ? V.lijst.filter(b => KENNER[b.soort]) : [];

/* ---- rondkijken: slepen, twee vingers of het wieltje zoomen, dubbel tikken zoomt naar die plek of terug, tikken wijst aan ---- */
const vingers = new Map(); let sleep = null, knijp = null, vorigeTik = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); vingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); oog.doel = null; if (vingers.size === 1) sleep = { x: e.clientX, y: e.clientY, t: performance.now(), weg: 0 }; else { sleep = null; const [a, b] = [...vingers.values()]; knijp = { d: Math.hypot(a.x - b.x, a.y - b.y), fov: oog.fov }; } });
canvas.addEventListener('pointermove', e => { const v = vingers.get(e.pointerId); if (!v) return; const dx = e.clientX - v.x, dy = e.clientY - v.y; v.x = e.clientX; v.y = e.clientY;
  if (knijp && vingers.size === 2) { const [a, b] = [...vingers.values()]; zetFov(knijp.fov * knijp.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))); return; }
  if (!sleep) return; sleep.weg += Math.abs(dx) + Math.abs(dy); const k = (oog.fov * Math.PI / 180) / innerHeight; oog.yaw += dx * k; oog.pitch = klem(oog.pitch + dy * k, -.6, 1.2); });
const los = e => { vingers.delete(e.pointerId); if (vingers.size < 2) knijp = null; if (!sleep || e.type === 'pointercancel') return; const s = sleep; sleep = null; if (s.weg > 8 || performance.now() - s.t > 450) return; const t = performance.now();
  if (t - vorigeTik < 320) { vorigeTik = 0; clearTimeout(los.wacht); const r = straalNaar(e.clientX, e.clientY); oog.doel = zoom() > .5 ? { yaw: oog.yaw, pitch: oog.pitch, fov: WIJD, snel: 2.4 } : { ...r, fov: ENG * 1.4, snel: 2.4 }; return; }
  vorigeTik = t; const x = e.clientX, y = e.clientY; los.wacht = setTimeout(() => tik(x, y), 240); };
canvas.addEventListener('pointerup', los); canvas.addEventListener('pointercancel', los);
canvas.addEventListener('wheel', e => { e.preventDefault(); oog.doel = null; zetFov(oog.fov * Math.exp(e.deltaY * .0012)); }, { passive: false });
$('kijk').onclick = () => { oog.doel = { yaw: oog.yaw, pitch: oog.pitch, fov: zoom() > .5 ? WIJD : ENG * 1.4, snel: 2.4 }; };
$('info').onclick = () => { const b = $('bron'); b.hidden = !b.hidden; b.textContent = 'Opnames: ' + Object.values(BRON).filter((q, i, L) => L.findIndex(o => o.maker === q.maker) === i).map(q => `${q.maker} (${q.licentie})`).join(', ') + '. Vogels en landschap: het spel zelf.'; };
addEventListener('keydown', e => { if (e.key === ' ' && e.target === document.body) { e.preventDefault(); $('kijk').onclick(); } });
function welke(px, py) { let best = null, bd = 1e9; for (const b of vogels()) { const m = (b.P.maat ?? .5), s = naarScherm(b.x, b.y + .2 * m, b.z); if (!s.voor) continue; const d = Math.hypot(s.x - px, s.y - py), grootte = innerHeight * .6 * m / (2 * Math.tan(oog.fov * Math.PI / 360) * Math.max(1, afst(b.x, b.z))); if (d < Math.max(34, grootte * 1.6) && d < bd) { bd = d; best = b; } } return best; }
function tikTeken(x, y) { const e = document.createElement('div'); e.className = 'tik'; e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.append(e); setTimeout(() => e.remove(), 600); }

/* ---- geluid: de zang komt uit de richting van de vogel ---- */
let AC = null; const buf = {}, spelen = new Set();
function geluidAan() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); } catch { AC = null; } }
async function laad(n) { if (buf[n]) return buf[n]; const r = await fetch(new URL(`ronde/lessen/geluid/${n}.mp3`, document.baseURI)); return buf[n] = await AC.decodeAudioData(await r.arrayBuffer()); }
async function zing(b, luid = 1) {
  if (!AC || !zingt(b.soort)) return null; let bf; const n = rnd(opnames(b.soort)); try { bf = await laad(n); } catch { return null; }
  const bron = AC.createBufferSource(), p = AC.createPanner(), g = AC.createGain(); bron.buffer = bf; Object.assign(p, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 6, rolloffFactor: .9 }); g.gain.value = luid;
  bron.connect(g).connect(p).connect(AC.destination); const z = { b, p }; spelen.add(z); bron.onended = () => spelen.delete(z); bron.start(); b.zang = 7; return z;
}
function oorStap() { if (!AC) return; const l = AC.listener, d = kijkRicht(), t = AC.currentTime, zet = (o, k, v) => o[k]?.setValueAtTime(v, t);
  if (l.positionX) { zet(l, 'positionX', STA.x); zet(l, 'positionY', STA.y); zet(l, 'positionZ', STA.z); zet(l, 'forwardX', d.x); zet(l, 'forwardY', d.y); zet(l, 'forwardZ', d.z); zet(l, 'upX', 0); zet(l, 'upY', 1); zet(l, 'upZ', 0); } else { l.setPosition(STA.x, STA.y, STA.z); l.setOrientation(d.x, d.y, d.z, 0, 1, 0); }
  for (const z of spelen) { if (z.p.positionX) { zet(z.p, 'positionX', z.b.x); zet(z.p, 'positionY', z.b.y + .1); zet(z.p, 'positionZ', z.b.z); } else z.p.setPosition(z.b.x, z.b.y + .1, z.b.z); } }

/* ---- wie speelt, wat hij al kent, en de meting ---- */
const wacht = ms => new Promise(r => setTimeout(r, ms));
let db = null; const wie = { naam: 'oliver' };
window.claude?.use?.('db').then(d => { db = d; }).catch(() => {});
const leeg = () => ({ gekend: [], getoond: [], keer: {}, n: 4, tochten: 0 });
let P = leeg();
const sleutel = () => 'vogeltocht-' + wie.naam;
async function leesProfiel() {
  try { P = { ...leeg(), ...JSON.parse(localStorage.getItem(sleutel())) }; } catch { P = leeg(); }
  if (db) try { const s = await Promise.race([db.doc('spelers/' + wie.naam).get(), wacht(4000).then(() => null)]); if (s?.exists && (s.data().op ?? 0) > (P.op ?? 0)) P = { ...leeg(), ...JSON.parse(JSON.stringify(s.data())) }; } catch { /* enkel dit toestel */ }
}
function bewaarProfiel() { P.op = Date.now(); try { localStorage.setItem(sleutel(), JSON.stringify(P)); } catch { /* geen opslag */ } db?.doc('spelers/' + wie.naam).set(JSON.parse(JSON.stringify(P))).catch(() => {}); }
let tochtDoc = null;
function meet() { if (!tochtDoc) return; tochtDoc.op = Date.now(); const d = JSON.parse(JSON.stringify(tochtDoc)); try { const L = JSON.parse(localStorage.getItem('vogeltocht-meting') || '[]').filter(q => q.id !== d.id); localStorage.setItem('vogeltocht-meting', JSON.stringify([...L, d].slice(-30))); } catch { /* geen opslag */ } db?.doc('tochten/' + d.id).set(d).catch(() => {}); }
addEventListener('pagehide', () => { if (tochtDoc && !tochtDoc.einde) { tochtDoc.einde = 'gestopt'; meet(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && tochtDoc && !tochtDoc.einde) { tochtDoc.weg = (tochtDoc.weg ?? 0) + 1; meet(); } });
const gekend = k => P.gekend.includes(k), getoond = k => P.getoond.includes(k);
function kent(k) { if (!gekend(k)) P.gekend.push(k); P.getoond = P.getoond.filter(q => q !== k); P.keer[k] = (P.keer[k] ?? 0) + 1; }
function toonde(k) { if (!getoond(k) && !gekend(k)) P.getoond.push(k); }
/* ken je alle vogels van nu, dan komen er twee bij. Een vogel die getoond werd, telt pas als je hem later zelf vond */
function groei() { const actief = ORDE.slice(0, P.n); if (actief.every(gekend) && P.n < ORDE.length) { P.n = Math.min(ORDE.length, P.n + 2); return ORDE.slice(P.n - 2, P.n); } return []; }
/* de vogels van deze tocht: wat je nog niet kent (hoogstens vier) en daarbij wat je al kent, samen hoogstens twaalf soorten */
function kiesScène() { const actief = ORDE.slice(0, P.n), nieuw = actief.filter(k => !gekend(k)).slice(0, 4), oud = schud(actief.filter(k => gekend(k))); return [...nieuw, ...oud].slice(0, 12); }

/* ---- wat er gezegd wordt ---- */
function zeg(w, zin, knoppen = []) { $('kaart').hidden = false; $('wie').textContent = w + ':'; $('zin').textContent = zin; $('knoppen').replaceChildren(...knoppen.map(([t, doe]) => { const k = document.createElement('button'); k.textContent = t; k.onclick = doe; return k; })); }
const zoekBalk = t => { $('zoek').hidden = !t; $('zoek').textContent = t ?? ''; };
let aangewezen = null, tikVraag = null;
function tik(x, y) { tikTeken(x, y); const b = welke(x, y); tikVraag?.(b); }
const opTik = () => new Promise(r => { tikVraag = b => { tikVraag = null; r(b); }; });
function richting(b) { const s = naarScherm(b.x, b.y, b.z); if (s.voor && s.x > 0 && s.x < innerWidth && s.y > 0 && s.y < innerHeight) return 'voor je'; const a = Math.atan2(-(b.x - STA.x), -(b.z - STA.z)), d = ((a - oog.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return Math.abs(d) > 2.3 ? 'achter je' : d > 0 ? 'links' : 'rechts'; }
const dichtste = soort => vogels().filter(o => zelfde(o.soort, soort)).sort((a, c) => afst(a.x, a.z) - afst(c.x, c.z))[0];
async function toon(b, tekst) { aangewezen = b; richtOp(b.x, b.y + .1, b.z, klem(ENG * afst(b.x, b.z) / 14, 6, 30)); zeg('Petru', tekst); await wacht(3400); }

/* vorm 1: Lena noemt een vogel, jij zoekt hem */
async function zoekNaam(soort, v) {
  zeg('Lena', `Waar is ${naam(soort)}?`); zoekBalk(`Zoek ${naam(soort)}`); let hulp = 0;
  for (;;) {
    const b = await Promise.race([opTik(), wacht(15000).then(() => 'tijd')]);
    if (b === 'tijd') { tikVraag = null; const doel = dichtste(soort); if (!doel) return 'weg'; hulp++; v.hulp = hulp;
      if (hulp === 1) { zeg('Petru', `${kijk(soort)} Kijk ${richting(doel)}.`); if (zingt(soort)) zing(doel, 1.2); continue; }
      zoekBalk(null); await toon(doel, `Daar. ${Naam(soort)}. ${kijk(soort, 2)}`); toonde(soort); return 'getoond'; }
    if (!b) { v.leeg = (v.leeg ?? 0) + 1; continue; }
    v.tik.push(b.soort);
    if (zelfde(b.soort, soort)) { zoekBalk(null); aangewezen = b; const zelf = !hulp && v.tik.length === 1, eerst = !gekend(soort); if (zelf) kent(soort);
      zeg('Lena', rnd(['Ja! Daar zit hij.', 'Gevonden!', 'Ik zie hem ook!'])); await wacht(1500); zeg('Petru', zelf && eerst ? `Die ken je al. ${kijk(soort)}` : rnd(['Goed gekeken.', 'Ja.', kijk(soort)])); await wacht(2400); return zelf ? 'zelf' : 'gevonden'; }
    aangewezen = b; zeg('Petru', `Dat is ${naam(b.soort)}. ${v.tik.length > 1 ? kijk(soort) : 'Kijk nog eens.'}`);
  }
}
/* vorm 2: een vogel zingt, jij zoekt wie */
async function zoekZang(v) {
  const kan = vogels().filter(b => zingt(b.soort) && afst(b.x, b.z) < 35 && b.staat === 'zit'); if (!kan.length) return 'geen';
  const doel = rnd(kan); v.gevraagd = doel.soort; zeg('Lena', 'Luister! Wie zingt daar?'); zoekBalk('Zoek wie zingt'); await zing(doel); let keer = 1;
  for (;;) {
    const b = await Promise.race([opTik(), wacht(10000).then(() => 'tijd')]);
    if (b === 'tijd') { tikVraag = null; if (keer < 3) { keer++; v.hulp = keer - 1; zeg('Petru', keer === 2 ? 'Luister nog eens. Draai tot het van voor komt.' : `Hij zit ${richting(doel)}.`); zing(doel, 1.3); continue; } zoekBalk(null); await toon(doel, `Daar. ${Naam(doel.soort)}. ${kijk(doel.soort)}`); toonde(doel.soort); return 'getoond'; }
    if (!b) { v.leeg = (v.leeg ?? 0) + 1; continue; }
    v.tik.push(b.soort);
    if (zelfde(b.soort, doel.soort)) { zoekBalk(null); aangewezen = b; const wist = gekend(doel.soort), zelf = !v.hulp && v.tik.length === 1; if (zelf) kent(doel.soort); zeg('Lena', 'Hij is het!'); await wacht(1300);
      zeg('Petru', wist ? `${Naam(doel.soort)}. Je kent hem aan zijn stem.` : `Dat is ${naam(doel.soort)}. ${kijk(doel.soort)}`); await wacht(2600); return zelf ? 'zelf' : 'gevonden'; }
    aangewezen = b; zeg('Petru', v.tik.length === 1 ? 'Die is stil. Luister nog eens.' : `Dat is ${naam(b.soort)}. Die zingt niet zo.`); zing(doel, 1.2);
  }
}
/* vorm 3: Petru wijst een vogel aan, jij zegt wie het is. Een van de andere knoppen is een vogel die erop lijkt */
async function zegNaam(soort, v) {
  const doel = dichtste(soort); if (!doel) return 'weg';
  aangewezen = doel; richtOp(doel.x, doel.y + .1, doel.z, klem(ENG * afst(doel.x, doel.z) / 12, 6, 28)); zoekBalk(null);
  const lijkt = KENNER[soort].lijkt.filter(k => KENNER[k] && !zelfde(k, soort) && ORDE.includes(k)), rest = schud(ORDE.slice(0, Math.max(P.n, 6)).filter(k => !zelfde(k, soort) && !lijkt.includes(k)));
  const keus = schud([soort, ...[...schud(lijkt).slice(0, 1), ...rest].slice(0, 2)]); let poging = 0;
  for (;;) {
    const k = await new Promise(r => zeg('Petru', poging ? `Kijk nog eens. ${kijk(soort)}` : 'Kijk. Wie is dat?', keus.map(s => [kort(s), () => r(s)])));
    v.tik.push(k);
    if (k === soort) { if (!poging) kent(soort); zeg('Petru', poging ? `Ja. ${Naam(soort)}.` : rnd(['Ja.', `Ja. ${kijk(soort)}`])); await wacht(2200); return poging ? 'gevonden' : 'zelf'; }
    if (++poging >= 2) { zeg('Petru', `Dat is ${naam(soort)}. ${kijk(soort, 2)}`); toonde(soort); await wacht(3400); return 'getoond'; }
  }
}

/* ---- de tocht: tien vragen, de spelvormen wisselen af. Eerst wat nog niet gekend is, daarna wat het minst gevonden werd ---- */
let vorige = null;
function volgende(vorm) { const er = new Set(vogels().map(b => groep(b.soort))), alle = nu.filter(k => er.has(groep(k)) && (vorm !== 'wijs' || gekend(k) || getoond(k))), kan = alle.length > 1 ? alle.filter(k => k !== vorige) : alle; if (!kan.length) return rnd([...er].filter(k => KENNER[k]));
  const nieuw = kan.filter(k => !gekend(k)), min = Math.min(...kan.map(k => P.keer[k] ?? 0)); return vorige = nieuw.length && Math.random() < .65 ? rnd(nieuw) : rnd(kan.filter(k => (P.keer[k] ?? 0) === min)); }
async function tocht() {
  await leesProfiel(); P.tochten++; scène(kiesScène());
  tochtDoc = { id: `${wie.naam}-${Date.now().toString(36)}`, speler: wie.naam, begon: new Date().toISOString(), scherm: `${innerWidth}x${innerHeight}`, reeks: P.n, scène: nu, vragen: [], einde: null };
  meet(); zeg('Petru', P.tochten === 1 ? 'Stil. Kijk eerst rond.' : 'We gaan weer kijken. Stil.'); await wacht(3000);
  const vormen = ['naam', 'naam', 'zang', 'naam', 'wijs', 'naam', 'zang', 'wijs', 'naam', 'naam'];
  for (const vorm of vormen) {
    aangewezen = null; const s = volgende(vorm), t0 = performance.now(), v = { vorm, gevraagd: s, tik: [], hulp: 0 };
    v.uit = vorm === 'zang' ? await zoekZang(v) : vorm === 'wijs' ? await zegNaam(s, v) : await zoekNaam(s, v);
    v.s = Math.round((performance.now() - t0) / 100) / 10; v.zoom = Math.round(zoom() * 100) / 100; tochtDoc.vragen.push(v);
    const erbij = groei(); if (erbij.length) { v.erbij = erbij; zeg('Petru', 'Die ken je allemaal. Kijk, daar komen er nieuwe.'); scène([...new Set([...erbij, ...nu])].slice(0, 12)); await wacht(2600); }
    bewaarProfiel(); meet(); aangewezen = null; oog.doel = { yaw: oog.yaw, pitch: oog.pitch, fov: WIJD, snel: 1.2 }; await wacht(900);
  }
  zoekBalk(null); tochtDoc.einde = 'klaar'; tochtDoc.gekend = P.gekend.slice(); meet();
  zeg('Petru', `Genoeg voor vandaag. Je kent nu ${P.gekend.length} vogels.`, [['Nog een tocht', () => { tochtDoc.nog = true; meet(); tocht(); }]]);
}

/* ---- elk beeld ---- */
let t = 0, zangT = 8;
function stap(dt) {
  t += dt; if (oog.doel) { const d = oog.doel, k = 1 - Math.exp(-dt * d.snel * 2.2), dy = ((d.yaw - oog.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; oog.yaw += dy * k; oog.pitch += (d.pitch - oog.pitch) * k; zetFov(oog.fov + (d.fov - oog.fov) * k); if (Math.abs(dy) < .002 && Math.abs(d.fov - oog.fov) < .05) oog.doel = null; }
  if (V) { for (const b of V.lijst) if (b.zang > 0) { b.zang -= dt; b.h.bek = b.zang > 0 ? .5 + .5 * Math.sin(t * 18) ** 2 : 0; } V.stap(Math.min(dt, .05), []); }
  if (AC && (zangT -= dt) < 0) { zangT = 9 + Math.random() * 12; const k = vogels().filter(b => zingt(b.soort) && b.staat === 'zit'); if (k.length && !spelen.size) zing(rnd(k), .55); }
  oorStap();
  const r = $('ring'); if (aangewezen && V?.lijst.includes(aangewezen)) { const s = naarScherm(aangewezen.x, aangewezen.y + .2 * (aangewezen.P.maat ?? .5), aangewezen.z); r.hidden = !s.voor; r.style.left = s.x + 'px'; r.style.top = s.y + 'px'; } else r.hidden = true;
  KERN.lod.begin?.(cam); Object.assign(B.K, { x: STA.x, z: STA.z, dx: STA.x, dz: STA.z }); KERN.vuil = true; B.teken(R, dt, t);
}
window.__tocht = { get zingt() { return [...spelen].map(z => z.b); }, get V() { return V; }, get P() { return P; }, get doc() { return tochtDoc; }, oog, STA, PLEK, tik, welke, naarScherm, stap, ORDE, naam };
{ const r = KERN.ren.render; KERN.ren.render = () => {}; for (let i = 0; i < 30; i++) stap(.05); KERN.ren.render = r; } stap(.02);
$('laden').hidden = true; $('start').hidden = false;
for (const k of document.querySelectorAll('#spelers button')) k.onclick = () => { wie.naam = k.dataset.wie; geluidAan(); $('start').hidden = true; tocht(); };
let w = 0; if (!window.__vast) requestAnimationFrame(function lus(n) { const dt = Math.min(.05, (n - w) / 1000 || .016); w = n; stap(dt); requestAnimationFrame(lus); });
