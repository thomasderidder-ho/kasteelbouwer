/* Kijkpagina voor de dieren van jaar 1: het echte landschap, de echte modellen en de echte beweging uit het spel. Hier wordt enkel gekozen wie er staat en wat hij doet. */
import * as THREE from 'three';
import { K as KERN } from '../kern/js/kern.js';
import { maakLod } from '../kern/js/lod.js';
import { maakBeeld } from '../ronde/js/beeld.js';
import { hoogte } from '../ronde/js/land.js';
import * as Q from '../ronde/js/jaar.js';
import { maakAanwezig } from '../kern/js/jaar1/vogels/aanwezig.js';
import { maakLevend, maakWissel } from '../kern/js/jaar1/levend.js';
import { maakDieren, gangVan, dier } from '../kern/js/kamp/viervoeter.js';
const $ = id => document.getElementById(id), klem = (v, a, b) => Math.max(a, Math.min(b, v)), canvas = $('doek');
KERN.lod ??= maakLod(KERN.kwal ?? 'vol');

/* ---- het landschap zonder mensen ---- */
const B = maakBeeld(canvas), R = Q.nieuw(1), cam = KERN.cam; Q.kiesKamp(R, 'eik'); Object.assign(R, { fase: 'uitvoeren', sz: 0, t: .35, honden: [], geiten: [] }); R.zicht.fill(1); R.zichtV++;
for (const w of [...R.wie, ...R.kinderen]) w.uit = true; R.ezel.x = 0; R.ezel.z = -30; Object.assign(B.vuil, { planten: 1, delen: 1, plannen: 1, grond: 1, gewas: 1 }); KERN.mist = .3;
if (B.vogels) B.vogels.stil = true;
const OPEN = { x: -12.6, z: -28 };                               // een open plek in het gras, met zon
{ const P = KERN.planten, v = P?.verberg?.bind(P); if (v) P.verberg = f => v(p => f(p) || Math.hypot(p.x - OPEN.x, p.z - OPEN.z) < 4.2 && P.S[p.s].h * p.sy < 3); }

/* ---- vogels: nieuw ---- */
const V = maakAanwezig(KERN); V.stil = true; KERN.sc.add(V.groep);
const op = (x, z, meer) => ({ x, z, y: hoogte(x, z), ruim: 1.2, ...meer });
const rots = () => (V.W.plekken('meeuw').filter(p => p.rots && p.y > 1).sort((a, b) => Math.hypot(a.x - 101, a.z - 105) - Math.hypot(b.x - 101, b.z - 105)))[0] ?? op(OPEN.x, OPEN.z);
let thuis = null; V.W.plek = () => thuis;

/* ---- vogels: vorige versie, twee vleugels en een lijf uit blokken ---- */
const oud = new THREE.Group(); oud.visible = false; KERN.sc.add(oud); const doos = new THREE.BoxGeometry(1, 1, 1), bol = new THREE.SphereGeometry(1, 8, 6), stof = k => new THREE.MeshStandardMaterial({ color: k, roughness: .9 });
const deel = (g, m, x, y, z, a, b, c) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.scale.set(a, b, c); q.castShadow = true; return q; };
const vlieger = (s, k) => { const G = new THREE.Group(), m = stof(k), W = [-1, 1].map(i => deel(doos, m, i * .3 * s, 0, 0, .62 * s, .04 * s, .14 * s)); G.add(...W, deel(doos, m, 0, 0, 0, .1 * s, .1 * s, .42 * s)); G.slag = t => { const f = Math.sin(t * 7) * .6; W.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * f; w.position.y = Math.abs(f) * .1 * s; }); }; return G; };
const OUD = { meeuw: vlieger(1, '#efece4'), zwaluw: vlieger(.55, '#2c2824'), kraanvogel: (() => { const G = new THREE.Group(), d = stof('#5c574e'), l = stof('#b7b2a6'); for (const k of [-.06, .06]) G.add(deel(doos, d, k, .4, 0, .04, .8, .04)); G.add(deel(bol, l, 0, .95, 0, .26, .26, .26), deel(doos, l, 0, 1.25, .25, .06, .7, .06), deel(bol, l, 0, 1.6, .36, .09, .09, .09)); G.staat = true; return G; })() };
for (const s in OUD) oud.add(OUD[s]);

/* ---- hond: nieuw en vorige ---- */
const Dn = maakDieren({ max: { hond: 1 } }), Do = maakDieren({ max: { hond: 1 }, oud: true }); KERN.sc.add(Dn.groep, Do.groep);
const hond = { d: dier('hond', 0), gang: null, lig: maakWissel(1), zit: maakWissel(.7), fi: 0, v: 0 }; hond.gang = maakLevend(hoogte, gangVan('hond', hond.d.s));

/* ---- wie, wat en waarom ---- */
const HD = { staan: 'Staan', stap: 'Stappen', draf: 'Draven', zit: 'Zitten', lig: 'Liggen' }, VD = { zit: 'Laten landen', op: 'Opschrikken' };
const D = {
  hond: ['Hond', 'Corsicaans type: reekleurig, getijgerd, wit aan borst en poten.', HD],
  meeuw: ['Geelpootmeeuw', 'Zit op de keien van de baai en vliegt op als iemand te dicht komt. Heel het jaar.', VD],
  kraai: ['Bonte kraai', 'Zoekt eten op open grond rond het kamp en op de akker.', VD],
  merel: ['Merel', 'Blijft laag, in de schaduw van bomen en struiken.', VD],
  roodborst: ['Roodborst', 'Komt vlak bij wie de grond opengraaft. Winter en vroege lente.', VD],
  gierzwaluw: ['Gierzwaluw', 'Jaagt hoog boven het land en landt nooit. Zomer.', { vlieg: 'Vliegen' }],
  zwaluw: ['Boerenzwaluw', 'Vliegt af en aan bij haar nest. Verschijnt met de vondst van het nest.', VD],
  kraanvogel: ['Kraanvogel', 'Rust uit tijdens de trek. Verschijnt met de vondst van de kraanvogels.', VD],
}, MAAT = { hond: [2.6, .3], meeuw: [1.7, .16], kraai: [1.5, .14], merel: [.95, .08], roodborst: [.6, .05], gierzwaluw: [2, 0], zwaluw: [.8, .05], kraanvogel: [3.4, .55] };
const st = { wie: 'hond', oud: false, doe: 'staan', traag: false }; let b = null, t = 0;
const oogO = { az: 0, el: .16, r: 2.6, wijd: 1, x: 0, y: 0, z: 0 }; { const z = KERN.zon.position.clone().sub(KERN.zon.target.position); oogO.az = Math.atan2(z.x, z.z) + .5; }
const knop = (rij, L, aan, f) => $(rij).replaceChildren(...L.map(([k, n, uit]) => { const e = document.createElement('button'); e.textContent = n; e.dataset.k = k; e.disabled = !!uit; if (aan !== null) e.setAttribute('aria-pressed', aan === k); e.onclick = () => f(k); return e; }));
const heeftOud = w => w === 'hond' || !!OUD[w];
function toon() {
  const [n, u, doen] = D[st.wie]; $('naam').textContent = n; $('uitleg').textContent = st.oud && OUD[st.wie] ? 'Vorige versie: enkele blokken, zonder zitten, opvliegen of landen.' : u + (heeftOud(st.wie) ? '' : ' Vroeger enkel te horen, niet te zien.');
  knop('soorten', Object.keys(D).map(k => [k, D[k][0]]), st.wie, k => kies(k)); knop('versie', [['oud', 'Vorige', !heeftOud(st.wie)], ['nieuw', 'Nieuw']], st.oud ? 'oud' : 'nieuw', k => { st.oud = k === 'oud'; const f = OUD[st.wie] && !OUD[st.wie].staat ? 3 : 1; oogO.r = MAAT[st.wie][0] * (st.oud ? (st.wie === 'kraanvogel' ? 1.5 : f) : 1); toon(); });
  knop('doen', [...(st.oud && OUD[st.wie] ? [] : Object.entries(doen)), ['traag', st.traag ? 'Gewoon tempo' : 'Vertragen']], st.wie === 'hond' || st.wie === 'gierzwaluw' ? st.doe : null, doe); KERN.vuil = true;
}
function kies(w) {
  st.wie = w; if (!heeftOud(w)) st.oud = false; for (const q of [...V.lijst]) V.weg(q); b = null; const [r, h] = MAAT[w]; oogO.r = r; oogO.el = w === 'hond' ? .3 : .16;
  if (w === 'hond') { st.doe = 'staan'; hond.x = OPEN.x; hond.z = OPEN.z; hond.a = 0; hond.fi = -Math.PI / 2; }
  else { thuis = { ...(w === 'kraanvogel' ? op(OPEN.x, OPEN.z) : rots()), vrij: true }; st.doe = w === 'gierzwaluw' ? 'vlieg' : 'zit'; b = V.bij(w, { x: thuis.x, z: thuis.z, r: w === 'gierzwaluw' ? 26 : 13 }); if (w === 'gierzwaluw') b.inLucht(thuis.x, V.ruim(thuis.x, thuis.z) + 9, thuis.z, 1); else { b.zet(thuis); b.yaw = oogO.az - Math.PI / 2 + 1; b.rust = 25; } if (OUD[w]) OUD[w].position.set(thuis.x, thuis.y, thuis.z); }
  volg(1); toon();
}
function doe(k) {
  if (k === 'traag') { st.traag = !st.traag; return toon(); }
  if (st.wie === 'hond') { st.doe = k; return toon(); } if (!b) return;
  if (k === 'op' && b.staat === 'zit') { b.opvliegen({ x: b.x - Math.cos(oogO.az) * 3, z: b.z + Math.sin(oogO.az) * 3 }, .05); b.naar = 9; } if (k === 'zit' && b.staat === 'vlieg') { b.lucht = -1; b.t = Math.max(b.t, 5); }
}

/* ---- camera: volgt het dier, de kijker draait en komt dichterbij ---- */
const eigen = cam.updateMatrixWorld.bind(cam); cam.updateMatrixWorld = f => { const c = Math.cos(oogO.el), l = oogO.r * oogO.wijd * (innerWidth < innerHeight ? 1.25 : 1), x = oogO.x + Math.sin(oogO.az) * c * l, z = oogO.z + Math.cos(oogO.az) * c * l; cam.near = .08; cam.fov = innerWidth < innerHeight ? 44 : 30; cam.aspect = innerWidth / innerHeight; cam.position.set(x, Math.max(oogO.y + Math.sin(oogO.el) * l, hoogte(x, z) + .12), z); cam.lookAt(oogO.x, oogO.y, oogO.z); cam.updateProjectionMatrix(); eigen(f); };
function volg(k) { const [, h] = MAAT[st.wie], q = st.wie === 'hond' ? hond.gang.u : st.oud ? OUD[st.wie].position : b; if (st.wie === 'hond' && !q.x && !q.z) return; const m = [q.x, (q.y ?? 0) + (st.oud && !OUD[st.wie]?.staat && st.wie !== 'hond' ? 0 : h), q.z]; oogO.x += (m[0] - oogO.x) * k; oogO.y += (m[1] - oogO.y) * k; oogO.z += (m[2] - oogO.z) * k; Object.assign(B.K, { x: oogO.x, z: oogO.z, dx: oogO.x, dz: oogO.z, afst: 12, dafst: 12 }); }
const vinger = new Map(); let knijp = 0; const zoom = f => { oogO.r = klem(oogO.r * f, MAAT[st.wie][0] * .45, MAAT[st.wie][0] * 14); };
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); vinger.set(e.pointerId, [e.clientX, e.clientY]); knijp = 0; }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { vinger.delete(e.pointerId); knijp = 0; });
canvas.addEventListener('pointermove', e => { const v = vinger.get(e.pointerId); if (!v) return; const dx = e.clientX - v[0], dy = e.clientY - v[1]; v[0] = e.clientX; v[1] = e.clientY; if (vinger.size === 1) { oogO.az -= dx * .008; oogO.el = klem(oogO.el + dy * .006, -.25, 1.4); } else if (vinger.size === 2) { const [p, q] = [...vinger.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (knijp) zoom(knijp / d); knijp = d; } });
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(klem(e.deltaY, -120, 120) * .0016)); }, { passive: false });

/* ---- elk beeld ---- */
function stapHond(dt) {
  const v = { stap: 1.15, draf: 2.3 }[st.doe] ?? 0, r = st.doe === 'draf' ? 3 : 2.2; hond.v += klem(v - hond.v, -dt * 2.5, dt * 2.5); if (hond.v > .02) { hond.a = hond.fi + Math.PI / 2; hond.x += Math.cos(hond.a) * hond.v * dt; hond.z += Math.sin(hond.a) * hond.v * dt; hond.fi += hond.v / r * dt; }
  const s = hond.gang.stap({ x: hond.x, z: hond.z, a: hond.fi + Math.PI / 2 }, dt), stil = s.v < .2, ja = (w, k) => w(stil && st.doe === k ? 1 : null, dt).reduce((a, c) => a ? c : 0), p = { t, lig: ja(hond.lig, 'lig'), zit: ja(hond.zit, 'zit'), blij: st.doe === 'lig' ? .12 : .6 };
  const D_ = st.oud ? Do : Dn; for (const q of [Dn, Do]) { q.groep.visible = q === D_ && st.wie === 'hond'; q.begin(); if (q === D_ && st.wie === 'hond') q.teken(hond.d, s, p); q.eind(); }
}
function stap(dt) {
  dt *= st.traag ? .25 : 1; t += dt; stapHond(dt); oud.visible = st.oud && !!OUD[st.wie]; for (const s in OUD) OUD[s].visible = s === st.wie;
  if (oud.visible && !OUD[st.wie].staat) { const G = OUD[st.wie], a = t * .5, r = 4; G.position.set(thuis.x + Math.cos(a) * r, thuis.y + 3.6 + Math.sin(a * 2) * .3, thuis.z + Math.sin(a) * r); G.rotation.y = -a; G.slag(t); }
  V.groep.visible = !st.oud && !!b; if (b) { if (b.naar && b.staat === 'vlieg') { b.lucht = Math.min(b.lucht, b.naar); b.naar = 0; } if (b.staat === 'zit') { thuis.vrij = false; } else if (!b.plek) thuis.vrij = true; for (let d = dt; d > 0; d -= .02) V.los(Math.min(.02, d), []); }
  volg(1 - Math.exp(-dt / (st.traag ? .25 : 1) * (b && b.staat !== 'zit' ? 26 : 12))); { const vliegt = !st.oud && b && b.staat !== 'zit' && st.wie !== 'gierzwaluw'; oogO.wijd += ((vliegt ? 2 : 1) - oogO.wijd) * (1 - Math.exp(-dt * 2.2)); } KERN.lod.begin?.(cam); KERN.vuil = true; B.teken(R, dt, t);
}
kies(location.hash.slice(1) in D ? location.hash.slice(1) : 'hond'); hond.gang.stap({ x: hond.x, z: hond.z, a: 0 }, .02); volg(1);
/* wachten tot de vacht van de hond geladen is, en nevel en licht tot rust laten komen */
for (let i = 0; i < 300 && !Dn.beesten.hond.klaar; i++) await new Promise(k => setTimeout(k, 50));
{ const r = KERN.ren.render; KERN.ren.render = () => {}; for (let i = 0; i < 40; i++) stap(.05); KERN.ren.render = r; } stap(.02);
$('laden').hidden = true; $('boven').hidden = $('onder').hidden = false; window.__dieren = { KERN, st, stap, kies, doe, toon, oogO, V, hond, get b() { return b; } };
let w = 0; if (!window.__vast) requestAnimationFrame(function lus(nu) { const dt = Math.min(.05, (nu - w) / 1000 || .016); w = nu; stap(dt); requestAnimationFrame(lus); });
