/* Kasteelbouwer – het eerste speelbare settler-scherm.
   Aankomst per schip → een plek kiezen → het dorp leeft per seizoen van 12 dagen. Plannen gaat meteen, bouwen niet:
   de bewoners zetten uit, dragen aan en bouwen; jij ziet het gebeuren. De bewoners zorgen zelf voor eten en hout. */
import { maakWereldBeeld } from './wereld/beeld.js';
import { resourceMap, plekScore, growHouse, K, spelLaag, applySpelLaag, CELL, GESTEENTE } from './wereld/world.js';
import * as WR from './wereld/weer.js';
import * as E from './eco/eco.js';
import * as BW from './eco/bouw.js';
import * as WG from './eco/wegen.js';
import { bewoners } from './eco/bots.js';
import * as SP from './eco/spel.js';
import * as BV from './eco/bewaar.js';
import * as QS from './eco/queesten.js';
import * as HD from './eco/handel.js';
import * as WP from './eco/werkplaats.js';
import * as KL from './eco/kalender.js';
import * as GA from './eco/gaard.js';
import * as DB from './eco/dorpsbouw.js';
import * as UP from './eco/upgrades.js';
import * as GZ from './eco/gezinnen.js';
import * as HA from './eco/handen.js';
import { maakOpslag } from './opslag.js';
import { verrijk } from './eco/plekken.js';
import { maakWerf } from './werf.js';
import * as BK from './boek.js';
import { maakKaart, VIND_ICOON } from './kaart.js';
import * as THREE from 'three';

const Q = new URLSearchParams(location.search);
// een speldag duurt 15 s, een seizoen van 8 dagen dus 2 minuten (Thomas 22 dec); aankomst, kamp en trek houden hun eigen, korte dagen
const SEED = +(Q.get('eiland') || 11), DAG_S0 = +(Q.get('dag') || 15), KAMP_S0 = 4;
let SNEL = 1; const dagS = () => (G.fase === 'spel' ? DAG_S0 : KAMP_S0) / SNEL;
const TEMPI = [.5, .75, 1, 1.5, 2, 3, 4];   // de schuif: van 4 minuten tot 30 seconden per seizoen
const $ = id => document.getElementById(id);
const SEIZ = ['Herfst', 'Winter', 'Lente', 'Zomer'];
const NAMEN = ['Kaena', 'Lithos', 'Rasira', 'Mianos', 'Thera', 'Kalymna', 'Ostria', 'Nisyra'];
const DORPNAMEN = ['Agia Lena', 'Kato Vrisi', 'Petra', 'Ano Mylos', 'Livadi', 'Elies'];

let W = null, R = null, LOOPT = false;
const B = maakWereldBeeld({ canvas: $('cv'), seed: SEED, natuur: true, ui: false, lopers: 160, opFrame });
window.B = B;
await B.klaar;
W = B.W; R = verrijk(W, resourceMap(W));
const eilandNaam = NAMEN[SEED % NAMEN.length];
const kar = GESTEENTE[W.karakter?.gesteente]?.kleur || {};
const werf = maakWerf(B, { steen: kar.rots || '#cfc5b0', steenDonker: kar.rotsDonker || '#a99f8c' });

/* ---------- toestand van het spel ---------- */
const G = { fase: 'aankomst', s: null, dorp: null, dag: 0, loopt: false, t: 0, vrij: 0, dagen: null, Svis: WR.landState(W), klim: WR.klimaat(W),
  plekken: [], kies: -1, zicht: new Set(), wegZicht: new Set(), ruines: [], feest: 0, plaatsen: null, eigenHuizen: 0, meldingen: [], gezien: 0, schip: null };
window.KS = { G, B, W, R, E, BW, SP, gezin: c => gezinKaart(c) };
const OPSLAG = maakOpslag('eiland-' + SEED);
const BOMEN0 = W.trees.slice();   // de bomen bij het begin: wat er bij het bewaren ontbreekt, is geveld, uitgetrokken of geruimd

/* ---------- helpers ---------- */
const hexD = (a, b) => { const ax = a % W.W, ay = a / W.W | 0, bx = b % W.W, by = b / W.W | 0, q1 = ax - (ay - (ay & 1)) / 2, q2 = bx - (by - (by & 1)) / 2, dq = q1 - q2, dr = ay - by; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
const cellAt = (x, z) => { const r = Math.round(z / (CELL * Math.sqrt(3) / 2)), c = Math.round(x / CELL - .5 * (r & 1)); return r < 0 || c < 0 || r >= W.H || c >= W.W ? -1 : r * W.W + c; };
const tekst = (el, html) => { el.innerHTML = html; el.hidden = false; };
const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const muziek = () => B.muziek?.() || window.__muziek;
const cue = (n, o = {}) => { try { muziek()?.cue(n, o); } catch {} };
const v3 = new THREE.Vector3();
function scherm(cel, dy = 0) { const [x, y, z] = B.celXYZ(cel); v3.set(x, y + dy, z).project(B.camera); if (v3.z > 1) return null; const r = B.renderer.domElement.getBoundingClientRect(); return [(v3.x + 1) / 2 * r.width, (1 - v3.y) / 2 * r.height]; }

/* waarom iets niet mag, ook in een tekening: voor wie (nog) niet alles leest */
const IC = {
  water: '<path d="M3 13c3-3 5 3 8 0s5 3 8 0 5 3 8 0M3 20c3-3 5 3 8 0s5 3 8 0 5 3 8 0"/>',
  steil: '<path d="M3 25L25 5v20z"/><path d="M10 22l4-4"/>',
  bezet: '<path d="M5 14L15 5l10 9v11H5z"/><path d="M12 25v-6h6v6"/>',
  ver: '<circle cx="7" cy="20" r="2.5"/><circle cx="14" cy="14" r="2.5"/><circle cx="21" cy="8" r="2.5"/><path d="M24 22h-6m3-3l3 3-3 3"/>',
  boom: '<path d="M15 26v-8"/><circle cx="15" cy="11" r="7"/>',
  struik: '<path d="M4 24c0-5 4-8 7-8 1-4 7-4 8 0 3 0 7 3 7 8z"/>',
  nevel: '<path d="M7 21a5 5 0 010-10 7 7 0 0113-1 5 5 0 012 11z"/>',
  ruine: '<path d="M4 25V11h5v4h4V8h5v7h3v-3h5v13z"/>',
  grond: '<path d="M3 24h24"/><path d="M15 24v-7c0-3 3-5 6-5 0 3-3 5-6 5m0 0c0-3-3-5-6-5 0 3 3 5 6 5"/>',
  steen: '<path d="M5 22l3-6 6-2 6 3 4 5z"/>',
  nee: '<circle cx="15" cy="15" r="10"/><path d="M8 8l14 14"/>' };
function weigerIcoon(t) {
  const k = /water|nat\b/i.test(t) ? 'water' : /steil|klif/i.test(t) ? 'steil' : /te ver|dichter bij/i.test(t) ? 'ver' : /kennen de bewoners nog niet|verkenners/i.test(t) ? 'nevel' : /oude muren/i.test(t) ? 'ruine' : /struiken/i.test(t) ? 'struik' : /bomen|dorpsboom/i.test(t) ? 'boom' : /stenen/i.test(t) ? 'steen' : /grond|gras|mager/i.test(t) ? 'grond' : /staat al|gebouwd|werkplek|plein/i.test(t) ? 'bezet' : 'nee';
  return `<svg class="icoon" viewBox="0 0 30 30" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
}
function weiger(t) { melding({ html: `<span class="weiger">${weigerIcoon(t)}<span>${esc(t)}</span></span>` }); }
/* meldingen: hoogstens 3 in de rij; leestijd volgt de lengte (lange zinnen blijven langer staan).
   nu: true (het begin van een seizoen) gaat voor: wat nu te doen is, mag niet achter oude meldingen wachten (testreeks 21 dec) */
let meldKlok = 0;
function melding(t, opt = {}) {
  if (opt.nu) { clearTimeout(meldKlok); G.meldingen = [t]; toonMelding(); return; }
  if (G.meldingen.length >= 3) G.meldingen.splice(1, 1); G.meldingen.push(t); if (G.meldingen.length === 1) toonMelding(); }
function toonMelding() { const m = $('melding'); if (!G.meldingen.length) { m.classList.add('weg'); return; } const t0 = G.meldingen[0]; if (typeof t0 === 'object') m.innerHTML = t0.html; else m.textContent = t0; m.classList.remove('weg');
  const lang = (typeof t0 === 'object' ? m.textContent : t0).length, duur = Math.min(12000, 2600 + lang * 55);
  clearTimeout(meldKlok); meldKlok = setTimeout(() => { G.meldingen.shift(); m.classList.add('weg'); meldKlok = setTimeout(toonMelding, 600); }, duur); }
function kaart(html, plaats = 'midden') { const k = $('kaart'); k.id = 'kaart'; k.className = 'kaart glas'; k.style.cssText = ''; k.classList.add(plaats); if (plaats === 'midden') Object.assign(k.style, { left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }); else Object.assign(k.style, { right: innerWidth < 600 ? '16px' : '76px', top: innerWidth < 600 ? 'auto' : '104px', bottom: innerWidth < 600 ? '96px' : 'auto', left: innerWidth < 600 ? '16px' : 'auto', width: innerWidth < 600 ? 'auto' : '' }); tekst(k, html); return k; }
const sluitKaart = () => { $('kaart').hidden = true; };

/* ---------- het schip ---------- */
function maakSchip() {
  const g = new THREE.Group(), hout = new THREE.MeshLambertMaterial({ color: '#6e4b30' }), zeil = new THREE.MeshLambertMaterial({ color: '#efe4cc', side: THREE.DoubleSide });
  const romp = new THREE.Mesh(new THREE.CylinderGeometry(1.4, .9, 9, 8, 1, false), hout); romp.rotation.z = Math.PI / 2; romp.scale.set(1, 1, .7); romp.position.y = .4; g.add(romp);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, 8, 6), hout); mast.position.y = 4.4; g.add(mast);
  const z = new THREE.Mesh(new THREE.PlaneGeometry(5, 5.2, 4, 4), zeil); z.position.set(.4, 5, 0); z.rotation.y = Math.PI / 2; g.add(z);
  const ra = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 5.6, 5), hout); ra.rotation.x = Math.PI / 2; ra.position.y = 7.5; g.add(ra);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); B.scene.add(g); return g;
}
// aanleggen kan alleen op een strand met een zachte helling landinwaarts: een pad van minstens 4 stappen zonder grote sprongen
function zachtLand(cel) { const q = [cel], d = new Map([[cel, 0]]); for (let k = 0; k < q.length; k++) { const i = q[k], di = d.get(i); if (di >= 4 && R.bouwbaar[i] && R.helling[i] <= 1) return true; if (di > 8) continue; for (const j of W.nb[i]) if (!d.has(j) && W.kind[j] !== K.ZEE && W.kind[j] !== K.RIVIER && Math.abs(W.lev[j] - W.lev[i]) <= 1) { d.set(j, di + 1); q.push(j); } } return false; }
// hoeveel land je te voet bereikt vanaf een aanlegplaats (geen klif, geen rots waar je niet over kan): een baai tussen kliffen telt niet
function achterland(cel, max = 1500) { const q = [cel], gezien = new Set(q); for (let k = 0; k < q.length && gezien.size < max; k++) { const i = q[k];
  for (const j of W.nb[i]) if (!gezien.has(j) && W.kind[j] !== K.ZEE && W.kind[j] !== K.RIVIER && Math.abs(W.lev[j] - W.lev[i]) <= 1 && (!B.begaanbaar || B.begaanbaar(j, { water: true }))) { gezien.add(j); q.push(j); } } return gezien.size; }
const landing = (() => { const kand = [];
  for (const l of R.landingen) if (W.kind[l.cel] === K.STRAND && zachtLand(l.cel)) kand.push(l.cel);
  for (let i = 0; i < W.N && kand.length < 40; i++) if (W.kind[i] === K.STRAND && W.nb[i].some(j => W.kind[j] === K.ZEE) && zachtLand(i) && !kand.includes(i)) kand.push(i);
  let best = kand[0], bn = -1; for (const c of kand) { const n = achterland(c); if (n >= 1500) return c; if (n > bn) { bn = n; best = c; } }
  return best ?? (R.landingen[0]?.cel ?? R.uitgang?.[0]) ?? 0; })();
function zeeVoor(cel, stappen = 4) { // een zeecel een paar stappen uit de kust, weg van het land
  let c = cel; for (let k = 0; k < stappen; k++) { const n = W.nb[c].filter(j => W.kind[j] === K.ZEE); if (!n.length) break; c = n.sort((a, b) => (W.shore[b] || 0) - (W.shore[a] || 0))[0]; } return c;
}
const BOOT = B.boot || null;
const schip = maakSchip(); if (BOOT) schip.visible = false; G.schip = { g: schip, van: null, naar: null, t: 1 };
function zetSchip(cel, naarCel = null, duur = 0) {
  if (BOOT) return;
  const [x, , z] = B.celXYZ(cel), p = new THREE.Vector3(x, -.05, z);
  if (!naarCel) { schip.position.copy(p); G.schip.t = 1; schip.visible = true; return; }
  const [x2, , z2] = B.celXYZ(naarCel); G.schip = { g: schip, van: p, naar: new THREE.Vector3(x2, -.05, z2), t: 0, duur }; schip.visible = true;
}

/* ---------- elke beeldfrequentie ---------- */
function opFrame(dt) {
  if (!LOOPT) return;
  const S = G.schip; if (S?.naar && S.t < 1) { S.t = Math.min(1, S.t + dt / S.duur); const e = S.t * S.t * (3 - 2 * S.t); schip.position.lerpVectors(S.van, S.naar, e); schip.lookAt(S.naar.x, schip.position.y, S.naar.z); schip.rotateY(Math.PI / 2); if (S.t >= 1 && S.verdwijn) schip.visible = false; }
  if (schip.visible && !BOOT) schip.position.y = -.05 + Math.sin(performance.now() / 900) * .12;
  if (tekenGroep.children.length) tekenStap();
  if (G.fase === 'kamp') { verkennerStap(dt); kampStapCheck(); } else if (G.fase === 'spel' && G.verkenners.length) verkennerStap(dt);
  if (G.loopt) { G.t += dt; if (G.t >= dagS()) { G.t = 0; dagTik(); } }
  else if (G.fase === 'spel' && G.ritme === 'voorbereiden' && G.s) { G.tw = (G.tw || 0) + dt; if (G.tw >= dagS()) { G.tw = 0; wachtAanvoer(); } }
  if (G.volg != null) volgStap(dt);
  labels(); plaatsAdvies();
}

/* op een smal scherm staan advies en melding allebei onderaan: het advies schuift boven de melding (testreeks 21 dec) */
function plaatsAdvies() { const a = $('advies'), m = $('melding'); if (innerWidth > 900 || a.classList.contains('weg')) return;
  const mb = m.classList.contains('weg') ? null : m.getBoundingClientRect(), dock = $('dock').getBoundingClientRect();
  const onder = mb ? innerHeight - mb.top + 8 : innerHeight - dock.top + 8; a.style.bottom = Math.max(160, onder) + 'px'; }
/* ---------- de eilandkaart en het volgen van de verkenners ---------- */
const VNAAM = { bron: 'Een bron', rivier: 'Een rivier', steen: 'Goede bouwsteen', klei: 'Klei', bos: 'Dicht bos', ruine: 'Een ruïne', grot: 'Een grot', burcht: 'De oude burcht' };
function vindLijst() {
  const l = [...G.vondsten].map(v => { const [k, c] = v.split('@'); return { sleutel: v, soort: k, cel: +c, naam: VNAAM[k] || k }; });
  for (const r of G.ruines) if (G.ontdekt[r.cel] >= 2) l.push({ sleutel: 'r@' + r.cel, soort: r.soort === 'kasteel' ? 'burcht' : 'ruine', cel: r.cel, naam: r.soort === 'kasteel' ? VNAAM.burcht : VNAAM.ruine });
  for (const g of GROTTEN) if (g.gevonden) l.push({ sleutel: 'g@' + g.cel, soort: 'grot', cel: g.cel, naam: VNAAM.grot });
  return l;
}
const KAART = maakKaart({ W, R, K,
  data: () => ({ ontdekt: G.ontdekt, fase: G.fase, kamp, landing, plekken: G.fase === 'kamp' ? G.plekken || [] : [], verkenners: G.verkenners.filter(v => !v.klaar),
    vind: vindLijst(), dorp: G.s ? [...G.s.cellen].map(([i, u]) => [i, GA.isGaard?.(u) ? 'gaard' : u]) : [],
    werven: G.s ? G.s.projecten.filter(p => p.werf >= 0 && BP.has(p.soort)).map(p => ({ cel: p.werf, naam: p.naam, klaar: p.fase === 'klaar' })) : [],
    dorpCel: G.s?.c, dorpNaam: G.s ? 'Het dorp' : null }),
  naar: c => B.naar(c, 50), volg: id => startVolg(id), wereldAan: () => G.toonVind,
  toonInWereld: () => { G.toonVind = !G.toonVind; try { localStorage.setItem('kasteelbouwer-vind', G.toonVind ? '1' : '0'); } catch {} } });
function startVolg(id) { G.volg = id; $('volgStop').hidden = false; melding('Je volgt de verkenners. Draaien en zoomen mag; tik op ✕ om te stoppen.'); }
function stopVolg() { G.volg = null; $('volgStop').hidden = true; }
// de camera schuift mee met de echte positie van de verkenner in de wereld (zelfde hoek en afstand)
function volgStap(dt) {
  const v = G.verkenners.find(x => x.id === G.volg); if (!v || v.klaar) { stopVolg(); return; }
  const l = B.lopers?.lijst?.find(x => x.route === v.pad && x.pts?.length > 1); let p;
  if (l) { const a = l.acc; let i = 1; while (i < a.length - 1 && a[i] < l.d) i++; const t = Math.max(0, Math.min(1, (l.d - a[i - 1]) / Math.max(1e-3, a[i] - a[i - 1]))), A = l.pts[i - 1], Bp = l.pts[i]; p = [A[0] + (Bp[0] - A[0]) * t, A[1] + (Bp[1] - A[1]) * t, A[2] + (Bp[2] - A[2]) * t]; }
  else p = B.celXYZ(v.pad[Math.floor(v.pos)]);
  const C = B.controls, k = Math.min(1, dt * 2.5), dx = (p[0] - C.target.x) * k, dy = (p[1] - C.target.y) * k, dz = (p[2] - C.target.z) * k;
  C.target.x += dx; C.target.y += dy; C.target.z += dz; B.camera.position.x += dx; B.camera.position.y += dy; B.camera.position.z += dz;
}

/* ---------- labels boven bouwplaatsen en plekken ---------- */
const LAB = new Map();
function labels() {
  const box = $('labels'), zicht = new Set();
  const zet = (key, cel, dy, html, cls = 'label', klik) => { let el = LAB.get(key); if (!el) { el = document.createElement('div'); el.className = cls; if (klik) { el.style.pointerEvents = 'auto'; el.addEventListener('click', klik); } box.append(el); LAB.set(key, el); } if (el._h !== html) { el.innerHTML = html; el._h = html; } const p = scherm(cel, dy); if (!p) { el.hidden = true; } else { el.hidden = false; el.style.left = p[0] + 'px'; el.style.top = p[1] + 'px'; } zicht.add(key); };
  if (G.fase === 'kamp') G.plekken.forEach((c, k) => zet('p' + c, c, 3, '⚑', 'plek', () => kiesPlek(c)));
  // vindplaatsen: kort in de wereld (8 s na de vondst), daarna op de kaart; met V of de kaartknop blijven ze in de wereld
  { const nu = performance.now(); for (const f of vindLijst()) if (G.toonVind || nu - (G.vondstT.get(f.sleutel) ?? -1e9) < 8000) zet('v' + f.sleutel, f.cel, 3, `${VIND_ICOON[f.soort] || '•'}`, 'vind', () => melding(f.naam)); }
  if (G.s?.handel && G.fase === 'spel') zet('handel', landing, 3, `⚖ ${G.s.handel.lijst.length === 1 ? 'Een handelaar' : G.s.handel.lijst.length + ' handelaars'}`, 'ballon k3', () => toonHandel());
  if (G.fase === 'kamp' || G.fase === 'trek') for (const b of G.ballonnen) zet('b' + b.cel, b.cel, 2, esc(b.waarom), 'ballon k' + b.k, () => kiesPlek(b.cel));
  if (G.s) for (const pr of G.s.projecten) {
    if (pr.fase === 'klaar' && G.s.jaar * 4 + G.s.seizoen - (pr.afT ?? 0) > 1) continue;
    const f = voortgang(pr);
    const fase = { uitzetten: 'wordt uitgezet', aanvoer: 'materiaal wordt aangesleept', bouwen: `laag ${pr.laag} van ${pr.lagen}`, klaar: 'klaar' }[pr.fase];
    zet('w' + pr.id, pr.werf, pr.soort === 'kapel' ? 6 : 4, `<b>${esc(pr.naam)}</b>${fase}<div class="balk"><span style="width:${Math.round(f * 100)}%"></span></div>${pr.wacht && pr.fase !== 'klaar' ? `<div class="wacht">${esc(pr.wacht.waarom)}</div>` : ''}`);
  }
  for (const [k, el] of LAB) if (!zicht.has(k)) { el.remove(); LAB.delete(k); }
  // hoogstens 8 werflabels: de dichtst bij het midden van het scherm; de rest verdwijnt tot je er dichterbij kijkt
  { const mx = innerWidth / 2, my = innerHeight / 2, l = [...LAB.values()].filter(el => el.className === 'label' && !el.hidden).sort((a, b) => Math.hypot(parseFloat(a.style.left) - mx, parseFloat(a.style.top) - my) - Math.hypot(parseFloat(b.style.left) - mx, parseFloat(b.style.top) - my));
    l.forEach((el, k) => { el.style.visibility = k < 8 ? '' : 'hidden'; }); }
  // labels die elkaar raken: de latere schuift omhoog
  const vak = []; for (const [k, el] of LAB) { if (el.hidden || el.className !== 'label' || el.style.visibility === 'hidden') continue; let x = parseFloat(el.style.left), y = parseFloat(el.style.top); const w = el.offsetWidth, h = el.offsetHeight;
    for (let n = 0; n < 6; n++) { const raak = vak.find(b => Math.abs(b[0] - x) < (b[2] + w) / 2 && Math.abs(b[1] - y) < (b[3] + h) / 2 + 2); if (!raak) break; y = raak[1] - (raak[3] + h) / 2 - 4; }
    el.style.top = y + 'px'; if (y - h < 90) el.style.visibility = 'hidden'; vak.push([x, y, w, h]); }
}

/* ---------- 1. aankomst: aanmeren en uitladen ---------- */
$('laden').style.opacity = 0; setTimeout(() => $('laden').hidden = true, 900);
const ankerplaats = zeeVoor(landing, 6);
zetSchip(zeeVoor(landing, 14)); zetSchip(zeeVoor(landing, 14), ankerplaats, 9); BOOT?.zet({ fase: 'nadert', plek: landing });
window.KS.landing = landing; window.KS.zacht = zachtLand;
B.naar(landing, 90, true); B.zetTijd({ uur: 9.5, seizoen: WR.SEIZOEN_SPEL[2] });
// het kamp: de eerste droge, vlakke cel landinwaarts van het strand
const LAND = (() => { const l = []; for (let i = 0; i < W.N; i++) if (W.kind[i] !== K.ZEE) l.push(i); return l; })();
G.ontdekt = new Uint8Array(W.N); G.vondsten = new Set(); G.vondstT = new Map(); G.toonVind = (() => { try { return localStorage.getItem('kasteelbouwer-vind') === '1'; } catch { return false; } })(); G.verkenners = []; G.vaart = null; G.kampDag = 0;
/* routes voor figuren: te voet, hoogstens 1 niveau per stap (2 is een klif), niet door huizen, muren of dicht bos.
   Een geblokkeerde cel mag wel het doel zijn (je loopt er naartoe), maar je loopt er niet doorheen. */
const BEZET = new Set();
function vrijeCel(i) { return !BEZET.has(i) && (B.begaanbaar ? B.begaanbaar(i, { water: true }) : true); }
function loopveld(bron, maxD = 900, staat = WG.wegenStaat(R)) {
  const d = new Float64Array(R.N).fill(Infinity), prev = new Int32Array(R.N).fill(-1), h = [[0, bron]]; d[bron] = 0;
  const push = (k, i) => { h.push([k, i]); let n = h.length - 1; while (n) { const q = (n - 1) >> 1; if (h[q][0] <= h[n][0]) break; [h[q], h[n]] = [h[n], h[q]]; n = q; } };
  const pop = () => { const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let n = 0; for (;;) { const a = 2 * n + 1, b = a + 1; let m = n; if (a < h.length && h[a][0] < h[m][0]) m = a; if (b < h.length && h[b][0] < h[m][0]) m = b; if (m === n) break; [h[m], h[n]] = [h[n], h[m]]; n = m; } } return top; };
  while (h.length) { const [k, i] = pop(); if (k > d[i] || k > maxD) continue; if (i !== bron && !vrijeCel(i)) continue;
    for (const j of W.nb[i]) { if (Math.abs(R.lev[j] - R.lev[i]) > 1) continue; const c = WG.stap(R, staat, i, j, 'voet'); if (c === Infinity) continue; const nk = k + c; if (nk < d[j]) { d[j] = nk; prev[j] = i; push(nk, j); } } }
  return { d, prev };
}
/* het kamp: op vaste grond vlak bij de aanlegplaats, te voet bereikbaar (geen sprongen van meer dan één niveau) en met een open
   achterland: een kamp op een rotspunt waar je niet weg kan, liet de verkenners nergens heen gaan (testreeks 21 dec, eiland 23) */
const kamp = (() => { const q = [landing], d = new Map([[landing, 0]]), kand = [];
  for (let k = 0; k < q.length && kand.length < 12; k++) { const i = q[k]; if (W.kind[i] !== K.STRAND && W.kind[i] !== K.ZEE && R.bouwbaar[i] && R.helling[i] <= 1 && d.get(i) >= 2) kand.push(i); if (d.get(i) > 10) continue;
    for (const j of W.nb[i]) if (!d.has(j) && W.kind[j] !== K.ZEE && W.kind[j] !== K.RIVIER && Math.abs(W.lev[j] - W.lev[i]) <= 1) { d.set(j, d.get(i) + 1); q.push(j); } }
  let best = kand[0] ?? landing, bn = -1;
  for (const c of kand) { const v = loopveld(c, 300).d; let n = 0; for (let x = 0; x < v.length; x++) n += v[x] < Infinity; if (n >= 1500) return c; if (n > bn) { bn = n; best = c; } }
  return best; })();
const reisKamp = loopveld(kamp);
// de beste woonplekken van het eiland (verborgen tot ze ontdekt zijn)
const TOP = (() => { const c = []; for (const i of LAND) { const p = plekScore(W, R, i); if (p.score > -1e9) c.push([i, p.score]); } c.sort((a, b) => b[1] - a[1]); const o = []; for (const [i] of c) { if (o.length >= 10) break; if (o.every(j => hexD(i, j) > 14)) o.push(i); } return o; })();
/* oude ruïnes: resten van wie hier vroeger woonde. Ze verschijnen als het land gezien is; wie ze vindt, krijgt een verhaal en stenen. */
const RUIN_VERHAAL = [
  'Tussen de struiken staan de resten van oude muren. De stenen zijn netjes gekapt: wie hier woonde, kon goed bouwen. Waar zijn ze heen?',
  'De verkenners vinden een ingestorte toren. In een hoek ligt een gebroken kruik met een vreemd teken. De stenen liggen klaar om mee te bouwen.',
  'Een oude dorsvloer en de voet van een huis. Hier werd ooit graan gedorst. Het land eromheen is goed.',
];
const RUIN_SOORT = { muren: 'Een paar oude muren, half begroeid. Wie hier woonde, koos de plek niet zomaar: kijk eens rond naar water en goede grond.', half: 'Een half ingestort huis met puin errond. De stenen zijn goed gekapt en liggen klaar om mee te bouwen.', kasteel: 'Een vervallen burcht hoog op de rots. De poort ligt vol puin. Om ze vrij te maken zijn er meer mensen nodig: minstens 30, en een stapelaar die weet hoe je zware stenen verplaatst.' };
const WERELD_RUINES = !!W.ruines?.length;
G.ruines = WERELD_RUINES ? W.ruines.map(r => ({ cel: r.cel, soort: r.soort || 'muren', verhaal: RUIN_SOORT[r.soort] || RUIN_SOORT.muren, steen: r.steen ?? 30, gevonden: false })) : (() => { const o = [], h = i => ((i * 2654435761) >>> 0) / 4294967296;
  // bij een paar van de beste woonplekken: daar woonde vroeger al iemand
  for (const t of TOP.slice(1, 6)) { if (o.length >= 3) break; const c = LAND.filter(i => hexD(i, t) >= 2 && hexD(i, t) <= 4 && R.bouwbaar[i] && R.helling[i] <= 1 && W.kind[i] !== K.STRAND).sort((a, b) => h(a + SEED) - h(b + SEED))[0]; if (c != null && hexD(c, landing) > 10) o.push({ cel: c, soort: o.length === 1 ? 'half' : 'muren', verhaal: RUIN_VERHAAL[o.length], steen: o.length === 1 ? 40 : 25, gevonden: false }); }
  return o; })();
const ruinGroep = new THREE.Group(); B.scene.add(ruinGroep);
(() => { const m = new THREE.MeshLambertMaterial({ color: kar.rots || '#cfc5b0' }), md = new THREE.MeshLambertMaterial({ color: kar.rotsDonker || '#a99f8c' }), bx = new THREE.BoxGeometry(1, 1, 1);
  for (const r of WERELD_RUINES ? [] : G.ruines) { const g = new THREE.Group(), [x, y, z] = B.celXYZ(r.cel); let a = r.cel * 9301 % 233280 / 233280; const rnd = () => (a = (a * 9301 + 49297) % 233280 / 233280);
    const muur = (x0, z0, dx, dz, n, hmax) => { for (let k = 0; k < n; k++) { const h = Math.max(1, Math.round(hmax * (1 - k / n) * (.5 + rnd()))); for (let l = 0; l < h; l++) { const o = new THREE.Mesh(bx, rnd() < .3 ? md : m); o.scale.set(.75, .32, .5); o.position.set(x + x0 + dx * k * .78, y + .16 + l * .33, z + z0 + dz * k * .78); o.rotation.y = (dz ? Math.PI / 2 : 0) + (rnd() - .5) * .2; o.castShadow = o.receiveShadow = true; g.add(o); } } };
    muur(-1.6, -1.4, 1, 0, 5, 5); muur(-1.6, -1.4, 0, 1, 4, 4); muur(1.6, .2, 0, 1, 2, 2);
    for (let k = 0; k < 9; k++) { const o = new THREE.Mesh(bx, rnd() < .5 ? md : m); o.scale.set(.5 + rnd() * .3, .25, .4); o.position.set(x + (rnd() - .3) * 3, y + .12, z + (rnd() - .3) * 3); o.rotation.set(rnd(), rnd() * 3, rnd() * .4); o.castShadow = true; g.add(o); }
    g.visible = false; r.g = g; ruinGroep.add(g); } })();
kaart(`<h2>Land in zicht</h2><p>Na een lange tocht ziet de schipper een eiland: <b>${eilandNaam}</b>. ${esc(W.karakter?.zin || '')}</p>
<p>Aan boord zijn vier gezinnen, een ezel, zakken zaad en gereedschap. En jij: jij helpt hen een goede plek te vinden en een goed leven op te bouwen.</p>
<div class="rij"><button class="knop hoofd" id="aanLand">Aanmeren</button></div>`);
$('aanLand').onclick = () => { B.geluid?.(true).catch(() => {}); G.geluidAan = true; sluitKaart(); uitladen(); };
// een bewaard dorp op dit eiland? dan bieden we aan om verder te spelen (de eigen bewaarplaats kan even op zich laten wachten)
function biedVerderAan(o) {
  if (!o || o.eiland !== SEED || G.fase !== 'aankomst' || !$('aanLand') || $('verder')) return;
  const rij = $('aanLand').parentElement, p = document.createElement('p');
  p.innerHTML = `<b>Je bewaarde dorp:</b> ${esc(o.dorp || '')}, ${(o.zes != null ? KL.ZES[o.zes].naam : SEIZ[o.seizoen]).toLowerCase()} van jaar ${o.jaar + 1}, ${o.mensen} mensen.`; rij.before(p);
  const b = document.createElement('button'); b.className = 'knop hoofd'; b.id = 'verder'; b.textContent = 'Verder spelen'; rij.prepend(b);
  $('aanLand').className = 'knop licht'; $('aanLand').textContent = 'Opnieuw beginnen';
  b.onclick = () => { B.geluid?.(true).catch(() => {}); G.geluidAan = true; sluitKaart(); try { herstelSpel(o); } catch (e) { console.error('laden', e); G.herstelt = false; melding('Het bewaarde dorp kon niet geladen worden. Je begint opnieuw.'); uitladen(); } };
}
if (!Q.has('nieuw')) OPSLAG.lees({ wachtOpDb: 12000 }).then(biedVerderAan).catch(() => {});

/* de ontdekkingslaag: wat de gezinnen van het eiland weten. 0 onbekend, 1 van ver gezien, 2 goed gekend */
const nevel = (() => {
  const geo = new THREE.CircleGeometry(CELL / Math.sqrt(3) + .02, 6).rotateX(-Math.PI / 2).rotateY(Math.PI / 6), mat = new THREE.MeshBasicMaterial({ color: '#ecebe6', transparent: true, opacity: .45, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.InstancedMesh(geo, mat, LAND.length); m.frustumCulled = false; m.renderOrder = 3;
  const o = new THREE.Object3D(); LAND.forEach((i, k) => { const [x, y, z] = B.celXYZ(i); o.position.set(x, y + 6, z); o.updateMatrix(); m.setMatrixAt(k, o.matrix); });
  B.scene.add(m); return m;
})();
function toonOntdekt() {
  for (const r of G.ruines) if (r.g) r.g.visible = G.ontdekt[r.cel] > 0;
  if (B.ontdekt) { const TS = { bron: 'water', rivier: 'water', steen: 'steen', bos: 'hout', klei: 'klei' }; B.ontdekt(G.ontdekt, [...G.vondsten].map(v => { const [k, c] = v.split('@'); return { soort: TS[k], cel: +c }; }).filter(t => t.soort)); nevel.visible = false; return; }
  const o = new THREE.Object3D();
  LAND.forEach((i, k) => { const v = G.ontdekt[i]; const [x, y, z] = B.celXYZ(i); o.position.set(x, y + (v ? -50 : 6), z); o.scale.setScalar(v ? .0001 : 1); o.updateMatrix(); nevel.setMatrixAt(k, o.matrix); });
  nevel.instanceMatrix.needsUpdate = true;
}
function ontdek(cel, r2 = 4, r1 = 9) {
  const q = [cel], seen = new Set(q);
  for (let k = 0; k < q.length; k++) { const i = q[k], d = hexD(i, cel); if (d <= r2) { if (G.ontdekt[i] < 2) { G.ontdekt[i] = 2; vondst(i); } } else if (G.ontdekt[i] < 1) G.ontdekt[i] = 1; if (d < r1) for (const j of W.nb[i]) if (!seen.has(j)) { seen.add(j); q.push(j); } }
}
// wie een route loopt (dragers, bouwers, ezels), leert het land errond kennen: telt mee voor de ontdekking
function ontdekLangs(lijst) {
  let nieuw = false; const gezien = new Set();
  for (const l of lijst) for (const c of l.route || []) { if (gezien.has(c)) continue; gezien.add(c); if (G.ontdekt[c] < 2 || W.nb[c].some(j => G.ontdekt[j] < 1)) { ontdek(c, 2, 4); nieuw = true; } }
  if (nieuw) toonOntdekt();
}
/* grotten (wereld w.grotten, alleen in kalksteen): de verkenners vinden ze; bewoners kunnen ze verkennen (stenen, kalk, soms water);
   een droge grot dicht bij de plek kan bij het begin de eerste woning van één gezin zijn. De grot vanbinnen tekenen we niet. */
const GROTTEN = (W.grotten || []).map(g => ({ ...g, gevonden: false }));
function grotTekst(g) { return `${g.soort === 'kust' ? 'Een grot in de kustrots' : 'Een grot in de kalkrotsen'}${g.grootte > 1.3 ? ', groot en diep' : ''}.${g.water ? ' Binnen druppelt water.' : ''}${g.bewoonbaar ? ' Ze is droog: je zou er kunnen wonen.' : g.toegang === 'zee' ? ' Je komt er alleen met een boot in.' : ''}`; }
function grotVondst(i) { const g = GROTTEN.find(x => !x.gevonden && (x.cel === i || x.voor === i)); if (!g) return; g.gevonden = true;
  melding(`${G.fase === 'spel' ? 'Herders' : 'De verkenners'} vinden een grot. Tik erop om meer te weten.`); cue('ontdekking', { sterkte: .6, cel: g.voor }); }
function toonGrot(g) {
  const s = G.s, kl = s?.grotKlaar?.includes(g.id), kan = G.fase === 'spel' && !kl && !s.grotTocht && g.toegang === 'land' && s.dist[g.voor] < 40;
  kaart(`<div class="tag">EEN GROT</div><h2>${g.soort === 'kust' ? 'Grot aan de kust' : 'Grot in de rotsen'}</h2><p>${esc(grotTekst(g))}</p>${s?.grotWoning === g.id ? '<p>Hier woont een gezin.</p>' : ''}${kl ? '<p>De bewoners hebben ze al verkend.</p>' : ''}<div class="rij">${kan ? '<button class="knop hoofd" id="gja">Verken de grot</button>' : ''}<button class="knop licht" id="gok">Sluiten</button></div>`, 'zij');
  $('gok').onclick = sluitKaart;
  if (kan) $('gja').onclick = () => { s.grotTocht = { id: g.id, terug: dagNr() + 3 }; G.vrij = Math.max(0, G.vrij - 2); sluitKaart(); melding('Twee bewoners gaan met fakkels de grot in.'); };
}
function grotDag() {
  const s = G.s, t = s.grotTocht; if (!t || dagNr() < t.terug) return; s.grotTocht = null;
  const g = GROTTEN.find(x => x.id === t.id); if (!g) return; (s.grotKlaar ||= []).push(g.id);
  const v = s.voorraad, st = Math.round(4 + g.grootte * 4), ka = g.soort === 'land' ? 3 : 1; v.steen += st; v.kalk = (v.kalk || 0) + ka;
  const zin = `De bewoners zijn terug uit de grot. Ze brengen ${st} stenen en wat kalksteen mee${g.water ? ', en ze vonden een plas helder water' : ''}.`;
  s.kroniek.push({ jaar: s.jaar, wat: zin }); melding(zin); cue('ontdekking', { sterkte: .5, cel: g.voor });
}
// wat de verkenners vinden, meldt het spel één keer per soort en plek
function vondst(i) {
  const zeg = (sleutel, tekst) => { if (G.fase === 'spel' && !G.verkenners.length) return; if ([...G.vondsten].some(v => v.startsWith(sleutel.split('@')[0] + '@') && hexD(+v.split('@')[1], i) < (sleutel.startsWith('bos') || sleutel.startsWith('steen') ? 22 : 12))) return; G.vondsten.add(sleutel.split('@')[0] + '@' + i); G.vondstT.set(sleutel.split('@')[0] + '@' + i, performance.now()); melding(tekst); };
  const b = R.bronnen.find(b => b.cel === i); if (b) zeg('bron@', b.zeker > .6 ? 'De verkenners vinden een bron die ook in de zomer loopt.' : 'De verkenners vinden een kleine bron. In droge zomers geeft ze weinig.');
  if (W.kind[i] === K.RIVIER && R.stroom[i] > .2) zeg('rivier@', 'De verkenners volgen een rivier: water, het hele jaar.');
  if (R.steenKwaliteit[i] > .9) zeg('steen@', 'De verkenners zien goede bouwsteen in de rotsen.');
  if (R.klei[i] > .7) zeg('klei@', 'De verkenners vinden klei: goed voor potten en leem.');
  if (R.hout[i] > .8) zeg('bos@', 'De verkenners lopen door een dicht bos: hout genoeg.');
  if (W.lakes?.some(l => l.cells?.includes(i))) zeg('meer@', 'Hoog in de bergen ligt een meer.');
  const ru = G.ruines.find(r => r.cel === i); if (ru && !ru.gevonden) { ru.gevonden = true; if (G.s?.ruines && ru.soort !== 'kasteel') G.s.ruines.add(ru.cel); G.ruinMeld = (G.ruinMeld || 0) + 1; if (G.ruinMeld <= 2) melding(G.ruinMeld === 2 ? 'Nog een ruïne gevonden. Op de kaart (🗺) zie je alle vindplaatsen.' : G.fase === 'spel' ? 'Herders vinden in de heuvels oude ruïnes. Tik erop om meer te weten.' : 'De verkenners vinden oude ruïnes. Tik erop om meer te weten.'); else G.s?.kroniek.push({ jaar: G.s.jaar, wat: 'Weer een oude ruïne gevonden' }); cue('ontdekking', { sterkte: .7, cel: i }); }
  grotVondst(i);
  if (TOP.includes(i)) zeg('plek@', 'De verkenners vinden een plek waar het goed wonen lijkt. Ze zetten er een teken.');
}
ontdek(landing, 4, 10);

function uitladen() {
  G.fase = 'kamp';
  if (!G.snelZelf) zetSnel(2, false);   // het kamp en het verkennen lopen standaard op 2×
  ['top', 'dock', 'rechts'].forEach(id => $(id).hidden = false); $('plannen').hidden = false; $('plannen').innerHTML = '⚑<span class="lang"> Verkennen</span>'; $('naam').textContent = eilandNaam;
  // de lading gaat van het strand naar het kamp; de gezinnen zetten tenten op
  const rt = WG.pad(reisKamp.prev, landing).reverse();
  B.lopers.zet(hashIds(G.los = [0, 1, 2, 3, 4, 5].map(k => ({ id: 'los' + k, soort: k === 2 ? 'ezel' : 'mens', route: rt.length > 1 ? rt : [landing, kamp], last: ['graan', 'hout', 'steen', 'graan', 'klei', 'water'][k], heenEnTerug: true, snelheid: .8 + k * .07 }))));
  BOOT?.zet({ fase: 'uitladen', plek: landing, lading: [{ soort: 'kist', n: 6 }, { soort: 'zak', n: 8 }, { soort: 'vat', n: 3 }, { soort: 'ezel', n: 2 }, { soort: 'mens', n: 12 }], tempo: +(Q.get('boottempo') || 3), klaar: () => { G.uitgeladen = true; melding('Alles is aan land. Het schip ligt klaar om te varen.'); } });
  if (!BOOT) G.uitgeladen = true;
  tenten(true); ontdekLangs(G.los); toonOntdekt(); B.naar(kamp, 70);
  hud();
  kaart(`<h2>Op het strand</h2><p>De gezinnen laden kisten en zakken uit en zetten een kamp op. Waar zullen ze wonen? Eerst moeten ze het eiland leren kennen.</p>
  <ul><li><b>Verkenners uitsturen:</b> tik waar ze heen moeten. Onderweg leren ze het land kennen.</li><li><b>Rond het eiland varen:</b> het schip ziet de hele kust, maar niet het binnenland.</li></ul><p>Laat daarna de dagen lopen.</p>
  <div class="rij"><button class="knop hoofd" id="kv">Verkenners uitsturen</button><button class="knop licht" id="kz">Rond het eiland varen</button></div>`, 'zij');
  bindKamp();
}
function kampKaart() { kaart(`<h2>Het kamp</h2><p>Wat doen we? Verkenners lopen rustig over het eiland; het schip ziet de kust.</p><div class="rij"><button class="knop hoofd" id="kv">Verkenners uitsturen</button><button class="knop licht" id="kz">Rond het eiland varen</button></div>`, 'zij'); bindKamp(); }
function bindKamp() { if ($('kv')) $('kv').onclick = () => startVerkennen(); if ($('kz')) $('kz').onclick = () => startVaart(); }
const tentGroep = new THREE.Group(); B.scene.add(tentGroep);
/* ---------- het kamp op het strand: het wordt zichtbaar opgebouwd, stap voor stap (16 stappen over ~4 dagen) ---------- */
const KAMP_STAP = ['lading', 'vuur', 'paal1', 'tent1', 'tent2', 'tent3', 'tent4', 'afdak', 'kraal', 'kruiken', 'zitstenen', 'houtstapel', 'droogrek', 'uitkijk', 'tent5', 'pad'];
const KAMP_WERK = { vuur: 'stapelen', paal1: 'hameren', tent1: 'hameren', tent2: 'hameren', tent3: 'hameren', tent4: 'hameren', afdak: 'hameren', kraal: 'hameren', kruiken: 'dragen', zitstenen: 'stapelen', houtstapel: 'stapelen', droogrek: 'vlechten', uitkijk: 'hameren', tent5: 'hameren', pad: 'rapen' };
G.kampStap = -1;
const kampCellen = (() => { const o = [kamp], seen = new Set(o); for (let k = 0; k < o.length && o.length < 9; k++) for (const j of W.nb[o[k]]) if (!seen.has(j) && W.kind[j] !== K.ZEE && W.kind[j] !== K.RIVIER && Math.abs(R.lev[j] - R.lev[kamp]) <= 1) { seen.add(j); o.push(j); } return o; })();
function kampVoortgang() { return G.fase === 'kamp' ? Math.min(KAMP_STAP.length - 1, Math.floor((G.kampDag + (G.loopt ? G.t / dagS() : 0)) * 4) + 1) : -1; }
function kampPlek(k) { const c = kampCellen[k % kampCellen.length], [x, y, z] = B.celXYZ(c), a = k * 2.4; const px = x + Math.cos(a) * (k ? 1.1 : 0), pz = z + Math.sin(a) * (k ? 1.1 : 0); return [px, B.hoogteOp ? B.hoogteOp(px, pz) : y, pz]; }
function tenten(aan) {
  tentGroep.clear(); if (!aan) { G.kampStap = -1; return; }
  const n = Math.max(0, kampVoortgang()); G.kampStap = n;
  const M = c => new THREE.MeshLambertMaterial({ color: c }), doek = M('#e9dcc0'), doek2 = M('#c9a77c'), kist = M('#7a5a3a'), paal = M('#8b5a3c'), st = M('#cfc5b0'), vuur = new THREE.MeshBasicMaterial({ color: '#f4a261' }), aarde = M('#b07a4f'), riet = M('#d9b45a'), rood = M('#c1543a');
  const add = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; tentGroep.add(o); return o; };
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(.5, .5, 1, 6);
  const [kx, ky, kz] = kampPlek(0);
  for (let k = 0; k <= n; k++) { const w = KAMP_STAP[k];
    if (w === 'lading') { const af = n >= 7; const [x, y, z] = af ? kampPlek(5) : [kx + 1.6, ky, kz + 1.2]; for (let j = 0; j < 7; j++) add(BOX, j % 3 ? kist : doek2, x + (j % 3) * .8 - .8, y + .25 + (j > 3) * .5, z + (j % 2) * .6, j * .3).scale.set(.7, .5, .5); }
    else if (w === 'vuur') { for (let j = 0; j < 8; j++) { const a = j / 8 * 6.28; add(BOX, st, kx + Math.cos(a) * .55, ky + .1, kz + Math.sin(a) * .55, a).scale.set(.3, .2, .22); } add(new THREE.ConeGeometry(.22, .5, 5), vuur, kx, ky + .3, kz); }
    else if (w === 'paal1' || /^tent\d/.test(w)) { const i = w === 'paal1' ? 1 : +w.slice(4); const [x, y, z] = kampPlek(i); const klaar = w !== 'paal1' && !(k === n && n < KAMP_STAP.length - 1 && w === 'tent1' && false);
      if (w === 'paal1') { if (n === 1 + KAMP_STAP.indexOf('vuur')) add(CYL, paal, x, y + .9, z).scale.set(.12, 1.8, .12); continue; }
      const groot = i === 5, t = add(new THREE.ConeGeometry(groot ? 1.7 : 1.3, groot ? 2.2 : 1.8, groot ? 6 : 4), i % 2 ? doek : doek2, x, y + (groot ? 1.1 : .9), z, i); if (k === n) t.scale.set(1, .55, 1); if (groot) add(CYL, rood, x, y + 2.4, z).scale.set(.05, .5, .05); }
    else if (w === 'afdak') { const [x, y, z] = kampPlek(5); for (const [dx, dz] of [[-1.2, -.8], [1.2, -.8], [-1.2, .8], [1.2, .8]]) add(CYL, paal, x + dx, y + .8, z + dz).scale.set(.1, 1.6, .1); if (k < n) add(BOX, riet, x, y + 1.65, z).scale.set(2.8, .12, 2); }
    else if (w === 'kraal') { const [x, y, z] = kampPlek(6); for (let j = 0; j < 8; j++) { const a = j / 8 * 6.28; add(CYL, paal, x + Math.cos(a) * 1.5, y + .45, z + Math.sin(a) * 1.5).scale.set(.07, .9, .07); } if (k < n) add(new THREE.TorusGeometry(1.5, .03, 4, 16), paal, x, y + .7, z).rotation.x = Math.PI / 2; }
    else if (w === 'kruiken') for (let j = 0; j < 4; j++) add(new THREE.SphereGeometry(.2, 6, 5), aarde, kx + 1 + j * .35, ky + .2, kz - .9);
    else if (w === 'zitstenen') for (let j = 0; j < 5; j++) { const a = j / 5 * 6.28 + .3; add(BOX, st, kx + Math.cos(a) * 1.4, ky + .15, kz + Math.sin(a) * 1.4, a).scale.set(.5, .3, .35); }
    else if (w === 'houtstapel') { const [x, y, z] = kampPlek(7); for (let j = 0; j < 6; j++) { const o = add(CYL, paal, x, y + .15 + Math.floor(j / 3) * .28, z + (j % 3) * .3 - .3); o.scale.set(.13, 1.4, .13); o.rotation.z = Math.PI / 2; } }
    else if (w === 'droogrek') { const [x, y, z] = kampPlek(8); add(CYL, paal, x - .8, y + .6, z).scale.set(.06, 1.2, .06); add(CYL, paal, x + .8, y + .6, z).scale.set(.06, 1.2, .06); const o = add(CYL, paal, x, y + 1.15, z); o.scale.set(.05, 1.6, .05); o.rotation.z = Math.PI / 2; if (k < n) for (let j = 0; j < 4; j++) add(BOX, j % 2 ? doek2 : doek, x - .6 + j * .4, y + .85, z).scale.set(.3, .5, .03); }
    else if (w === 'uitkijk') { const [x, y, z] = kampPlek(3); const [ux, uz] = [x + 2, z + 1]; const uy = B.hoogteOp ? B.hoogteOp(ux, uz) : y; add(CYL, paal, ux, uy + 2, uz).scale.set(.1, 4, .1); if (k < n) add(BOX, rood, ux + .4, uy + 3.7, uz).scale.set(.8, .45, .03); }
    else if (w === 'pad') { const r = WG.pad(reisKamp.prev, landing); for (let j = 1; j < r.length - 1; j += 2) { const [x, y, z] = B.celXYZ(r[j]); add(BOX, st, x + .4, (B.hoogteOp ? B.hoogteOp(x + .4, z) : y) + .05, z, j).scale.set(.45, .12, .35); } }
  }
}
// wie in het kamp werkt: bij wat nu gebouwd wordt, plus wie lading draagt van het strand
function kampWerkers() {
  const n = G.kampStap, w = KAMP_STAP[n], o = []; if (n < 0) return o;
  const plekIdx = { vuur: 0, paal1: 1, tent1: 1, tent2: 2, tent3: 3, tent4: 4, afdak: 5, kraal: 6, kruiken: 0, zitstenen: 0, houtstapel: 7, droogrek: 8, uitkijk: 3, tent5: 5, pad: 2 }[w] ?? 0;
  if (KAMP_WERK[w]) { const [x, , z] = kampPlek(plekIdx); for (let k = 0; k < 3; k++) o.push({ id: 'kw' + k, soort: 'mens', wie: wie(k === 2 ? 'kind' : 'boer', 'kw' + k), route: [kampCellen[plekIdx % kampCellen.length]], werk: { x: x + Math.cos(k * 2.1) * 1.3, z: z + Math.sin(k * 2.1) * 1.3, hoek: k * 2.1 + Math.PI, soort: k === 2 ? 'spelen' : KAMP_WERK[w] } }); }
  // de anderen rond het vuur, de ezels in de kraal
  const [vx, , vz] = kampPlek(0); for (let k = 0; k < 3; k++) o.push({ id: 'kv' + k, soort: 'mens', wie: wie(k === 1 ? 'oudste' : 'boer', 'kv' + k), route: [kamp], werk: { x: vx + Math.cos(k * 2.3 + .5) * 1.4, z: vz + Math.sin(k * 2.3 + .5) * 1.4, hoek: k * 2.3 + .5 + Math.PI, soort: k === 1 ? 'zitten' : 'praten' } });
  if (n >= KAMP_STAP.indexOf('kraal')) { const [x, , z] = kampPlek(6); for (let k = 0; k < 2; k++) o.push({ id: 'ke' + k, soort: 'ezel', route: [kampCellen[6 % kampCellen.length], kampCellen[(6 + k + 1) % kampCellen.length]], heenEnTerug: true, snelheid: .1 }); }
  return o;
}
function kampStapCheck() { if (G.fase !== 'kamp') return; const n = kampVoortgang(); if (n !== G.kampStap) { tenten(true); G.kampWerk = kampWerkers(); zetVerkenners(); if (n === KAMP_STAP.length - 1 && !G.kampAfGezegd) { G.kampAfGezegd = true; melding('Het kamp staat. Van hieruit trekken de verkenners het eiland in.'); } } }
window.KS.kamp = () => [G.kampStap, KAMP_STAP[G.kampStap], kamp];

/* verkenners: twee mensen lopen naar een plek die je kiest, en weer terug. Per dag een stuk. */
const STAP = 40, STAP_TREK = 25;  // cellen per dag: verkenners lopen licht, de trek met ezels en bagage trager
const LOOP = 1.4; // m/s: verkenners lopen rustig, in echte tijd (los van de dagen)
const LOOP_OPEN = 2.2; // m/s op open, vlak terrein (geen dicht struikgewas, geen steile helling)
const loopHier = c => c >= 0 && (R.dekking?.[c] ?? 0) < .45 && R.helling[c] <= 1 ? LOOP_OPEN : LOOP;
function startVerkennen(bij = null) {
  sluitKaart(); G.kiesDoel = 'verkenners'; G.kiesGroep = bij;
  tekst($('banner'), `<span>${bij ? 'Tik nog een punt voor dit groepje.' : 'Tik waar de verkenners heen moeten. Daarna kun je nog punten toevoegen.'}</span><button class="knop licht" id="ps">Klaar</button>`); $('ps').onclick = () => { G.kiesDoel = null; G.kiesGroep = null; $('banner').hidden = true; };
  B.naar(kamp, 220);
}
// waar de verkenners vertrekken: het kamp, of later het dorp (kleine tochten tijdens het voorbereiden van een seizoen)
const thuis = () => G.fase === 'spel' && G.s ? G.s.c : kamp;
function reis() { if (thuis() === kamp) return reisKamp; if (G.reisDorp?.van !== G.s.c || G.reisDorp.jaar !== G.s.jaar) G.reisDorp = { van: G.s.c, jaar: G.s.jaar, ...loopveld(G.s.c) }; return G.reisDorp; }
// het pad tussen twee cellen te voet
// WG.pad(prev, x) geeft het pad van de bron naar x; padTussen(a, b) loopt van a naar b
function padTussen(a, b) { if (a === thuis()) return WG.pad(reis().prev, b); const rv = loopveld(b); return rv.d[a] < Infinity ? WG.pad(rv.prev, a).reverse() : []; }
function stuurVerkenners(doel) {
  if (!(reis().d[doel] < Infinity)) { melding('Daar kunnen ze niet komen.'); return; }
  let v = G.kiesGroep || (G.verkenners.length >= 2 ? G.verkenners[0] : null);
  if (!v) { v = { id: (G.vkTel = (G.vkTel || 0) + 1), pad: [thuis()], pos: 0, eind: thuis(), doelen: [], terug: false }; G.verkenners.push(v);
    melding('Twee verkenners vertrekken. Ze lopen rustig; onderweg leren ze het land kennen. Tik gerust nog meer punten.'); }
  else melding('De verkenners gaan daarna ook naar dat punt.');
  if (v.terug) { v.pad = v.pad.slice(0, Math.floor(v.pos) + 1); v.eind = v.pad.at(-1); v.terug = false; }
  const stuk = padTussen(v.eind, doel); if (stuk.length < 2) { melding('Van daar raken ze niet tot dat punt.'); return; }
  v.pad.push(...stuk.slice(1)); v.eind = doel; v.doelen.push(doel);
  G.kiesGroep = v; tekst($('banner'), '<span>Tik nog een punt voor dit groepje, of Klaar.</span><button class="knop licht" id="ps">Klaar</button>'); $('ps').onclick = () => { G.kiesDoel = null; G.kiesGroep = null; $('banner').hidden = true; };
  G.kiesDoel = 'verkenners'; zetVerkenners();
}
/* de wereld onthoudt hoe ver een loper al liep op zijn route; daarom krijgt ze altijd het volledige pad (anders sprong de loper
   bij elke nieuwe opdracht vooruit: 'teleporteren', Thomas 21 dec 22:02). Spel en wereld lopen met dezelfde snelheid v.sp. */
function vkLopers() { const o = []; for (const v of G.verkenners) { if (v.pos >= v.pad.length - 1) continue; v.sp = loopHier(v.pad[Math.floor(v.pos)]) * SNEL; v.snel = SNEL; v.zetD = v.pos;
  for (let k = 0; k < 2; k++) o.push({ id: `vk${v.id}#${k}`, soort: 'mens', wie: wie('verkenner', `vk${v.id}#${k}`), route: v.pad, blijf: true, snelheid: v.sp * (1 - k * .03), last: k ? undefined : 'bagage', kleur: k ? '#3e5a6e' : '#6e3e3e' }); } return o; }
function zetVerkenners() { if (G.fase === 'spel') { B.lopers.zet([...(G.dorpLopers || []), ...hashIds(vkLopers())], { stemming: G.stem ?? .6 }); return; }
  ontdekLangs([...(G.kampLopers || []), ...(G.los || [])]); B.lopers.zet(hashIds([...vkLopers(), ...(G.kampLopers || []), ...(G.kampWerk || [])])); }
// elke beeldfrequentie: de verkenners schuiven op, het land achter hen wordt bekend
/* de verkenners vertellen onderweg wat ze van een plek vinden: een kleine ballon met een kleur (groen goed, oranje matig, rood slecht) */
G.ballonnen = [];
function ballon(c) {
  if (G.fase !== 'kamp' && G.fase !== 'trek') return;
  const kl = SP.plekKlasse(R, c); if (!kl.k) return;
  const dicht = G.ballonnen.find(b => hexD(b.cel, c) < (b.k === kl.k ? 9 : 5)); if (dicht) { if (kl.k > dicht.k && hexD(dicht.cel, c) < 4) Object.assign(dicht, { cel: c, ...kl }); return; }
  G.ballonnen.push({ cel: c, ...kl }); if (G.ballonnen.length > 16) G.ballonnen.shift();
}
// schuif op langs het pad in echte meters per stuk, zoals de wereld haar lopers laat lopen (anders liepen spel en beeld uit elkaar)
function loopLangs(v, m) { const n = v.pad.length - 1;
  while (m > 0 && v.pos < n) { const k = Math.floor(v.pos), a = v.pad[k], b = v.pad[k + 1], L = Math.max(.1, Math.hypot(W.cx(a) - W.cx(b), W.cz(a) - W.cz(b))), rest = (k + 1 - v.pos) * L;
    if (m < rest) { v.pos += m / L; m = 0; } else { v.pos = k + 1; m -= rest; } } }
function verkennerStap(dt) {
  if (!G.verkenners.length) return; let nieuw = false, wissel = false, nieuwZet = false;
  for (const v of G.verkenners) {
    const p0 = Math.floor(v.pos); if (v.snel !== SNEL) { v.snel = SNEL; nieuwZet = true; } loopLangs(v, (v.sp ?? loopHier(v.pad[p0]) * SNEL) * dt);
    for (let k = p0 + 1; k <= Math.floor(v.pos); k++) { ontdek(v.pad[k], 5, 11); nieuw = true; ballon(v.pad[k]); }
    if (v.pos >= v.pad.length - 1) {
      if (!v.terug && v.eind !== thuis()) { const t = padTussen(thuis(), v.eind).reverse(); v.pad.push(...t.slice(1)); v.eind = thuis(); v.terug = true; wissel = true; melding(`De verkenners hebben alles bekeken en keren terug naar ${G.fase === 'spel' ? 'het dorp' : 'het kamp'}.`); }
      else { v.klaar = true; wissel = true; if (G.fase === 'spel' && G.s) G.s.verkendNa = G.s.jaar * 4 + G.s.seizoen; melding(`De verkenners zijn terug in ${G.fase === 'spel' ? 'het dorp' : 'het kamp'} en vertellen wat ze zagen.`); }
    }
  }
  if (wissel || nieuwZet) { G.verkenners = G.verkenners.filter(v => !v.klaar); if (G.kiesGroep?.klaar) G.kiesGroep = null; zetVerkenners(); }
  if (nieuw && performance.now() - (G.ontdektT || 0) > 500) { G.ontdektT = performance.now(); toonOntdekt(); G.plekken = TOP.filter(i => G.ontdekt[i] === 2); }
}
/* rond het eiland varen: de zeecellen op een paar stappen van de kust, in volgorde rond het eiland */
function vaarRoute() {
  let cx = 0, cz = 0; for (const i of LAND) { cx += W.cx(i); cz += W.cz(i); } cx /= LAND.length; cz /= LAND.length;
  const ring = []; for (let i = 0; i < W.N; i++) if (W.kind[i] === K.ZEE && (W.shore[i] | 0) === 4) ring.push([i, Math.atan2(W.cz(i) - cz, W.cx(i) - cx)]);
  ring.sort((a, b) => a[1] - b[1]); const a0 = Math.atan2(W.cz(ankerplaats) - cz, W.cx(ankerplaats) - cx);
  const k0 = ring.findIndex(r => r[1] >= a0); const r = [...ring.slice(k0), ...ring.slice(0, k0)].map(r => r[0]);
  const o = []; for (let k = 0; k < r.length; k += 3) o.push(r[k]); return o;
}
function startVaart() {
  if (G.vaart) return; if (!G.uitgeladen) { melding('Het schip wordt nog uitgeladen. Daarna kan het varen.'); return; } sluitKaart();
  const route = vaarRoute(); G.vaart = { route, pos: 0, perDag: Math.ceil(route.length / 3) };
  if (BOOT) { let L = 0; for (let k = 1; k < route.length; k++) { const a = B.celXYZ(route[k - 1]), b = B.celXYZ(route[k]); L += Math.hypot(a[0] - b[0], a[2] - b[2]); } BOOT.zet({ fase: 'vaart', route, snelheid: L / (3 * dagS()) }); }
  melding('Het schip vaart rond het eiland. Over ongeveer drie dagen is het terug.');
  if (!G.loopt) { G.loopt = true; G.t = 0; speelKnop(); }
}
function kampDag() {
  G.kampDag++;
  const lijst = [];
  if (G.vaart) {
    const V = G.vaart, van = V.route[V.pos], naar = V.route[Math.min(V.route.length - 1, V.pos + V.perDag)];
    for (let k = V.pos; k <= Math.min(V.route.length - 1, V.pos + V.perDag); k++) { const c = V.route[k]; const q = [c], seen = new Set(q); for (let j = 0; j < q.length; j++) { const i = q[j]; if (hexD(i, c) > 9) continue; if (W.kind[i] !== K.ZEE && G.ontdekt[i] < 1) G.ontdekt[i] = (W.kind[i] === K.STRAND ? 2 : 1); for (const n of W.nb[i]) if (!seen.has(n)) { seen.add(n); q.push(n); } } }
    zetSchip(van, naar, dagS() * .95); G.schip.verdwijn = false;
    V.pos = Math.min(V.route.length - 1, V.pos + V.perDag);
    if (V.pos >= V.route.length - 1) { zetSchip(naar, ankerplaats, dagS()); BOOT?.zet({ fase: 'nadert', plek: landing }); G.vaart = null; melding('Het schip is rond het eiland gevaren. Nu kennen jullie de hele kust.'); }
  }
  if (BOOT) { const op = BOOT.status?.op || {}; for (const [m, n] of [['mens', 6], ['ezel', 2], ['kist', 2], ['zak', 3], ['vat', 1]]) if (op[m]) BOOT.strand.neem(m, Math.min(n, op[m])); }
  // in het kamp: wat volk rond de tenten
  const rk = [kamp, ...W.nb[kamp].filter(j => W.kind[j] !== K.ZEE)];
  for (let k = 0; k < 4; k++) lijst.push({ id: 'kamp' + k, soort: k === 3 ? 'ezel' : 'mens', route: [rk[k % rk.length], rk[(k + 2) % rk.length]], heenEnTerug: true, snelheid: .3 });
  G.kampLopers = lijst; zetVerkenners();
  toonOntdekt();
  G.plekken = TOP.filter(i => G.ontdekt[i] === 2);
  hud();
}

/* ---------- 2. een plek kiezen ---------- */
function plekUitleg(cel) {
  const ps = plekScore(W, R, cel); if (!(ps.score > -1e9)) return null;
  if (G.ontdekt[cel] === 0) return { r: ['Hier is nog niemand geweest. Stuur eerst verkenners.'], onbekend: true };
  if (G.ontdekt[cel] === 1) return { r: ['Van ver gezien. ' + (R.water[cel] > .5 ? 'Er lijkt water in de buurt.' : 'Water zie je van hier niet.') + ' ' + (R.grond[cel] > .45 ? 'Het land is groen.' : 'Het land is droog en stenig.'), 'Wil je het zeker weten? Stuur verkenners.'], vaag: true };
  const s = E.sticht(W, R, cel, SEED), o = s.profiel, b = s.bron, r = [];
  r.push(b.soort === 3 ? 'Een rivier vlak bij: water, het hele jaar.' : b.soort === 2 ? (b.zeker < .5 ? `Een bron op ${b.d} stappen. In droge zomers geeft ze weinig.` : `Een bron op ${b.d} stappen die bijna altijd loopt.`) : b.soort === 1 ? 'Een beek die in de zomer droogvalt. Jullie zullen water moeten opvangen.' : 'Geen water dichtbij. Dat wordt elke dag ver lopen.');
  r.push(o.grond > 120 ? 'Veel goede grond voor akkers.' : o.grond > 50 ? 'Genoeg goede grond voor een paar akkers.' : 'Weinig goede grond: akkers zullen klein blijven.');
  r.push(o.steen > .5 ? 'Goede bouwsteen in de rotsen.' : 'Losse stenen uit de weide; geen goede groeve.');
  r.push(o.hout > 40 ? 'Bos dichtbij: hout genoeg.' : o.hout > 10 ? 'Wat bomen voor hout.' : 'Bijna geen bomen: hout wordt schaars.');
  if (o.zee) r.push('De zee is dichtbij: er is vis.');
  const d = Math.ceil(reisKamp.d[cel] / 10); if (d < Infinity) r.push(`Vanaf het kamp is het ongeveer ${Math.max(1, d)} ${d > 1 ? 'dagen' : 'dag'} lopen met de ezels.`);
  return { s, r };
}
function kiesPlek(cel) {
  if (G.fase !== 'kamp' || cel < 0) return;
  const u = plekUitleg(cel);
  if (!u) { melding('Hier kun je niet wonen: te steil, te nat of geen vaste grond.'); return; }
  G.kies = cel; B.naar(cel, 80);
  const kl = SP.plekKlasse(R, cel), raad = u.onbekend || u.vaag ? '' : kl.k === 1 ? `<p class="raad k1"><b>De verkenners waarschuwen:</b> ${kl.waarom.toLowerCase()}. Hier wonen wordt zwaar. Het kan wel: later kan het dorp naar beter land groeien.</p>` : kl.k === 2 ? `<p class="raad k2"><b>De verkenners twijfelen:</b> ${kl.waarom.toLowerCase()}.</p>` : kl.k === 3 ? '<p class="raad k3"><b>De verkenners vinden dit een goede plek.</b></p>' : '';
  kaart(`<h2>Deze plek</h2>${raad}<ul>${u.r.map(t => `<li>${t}</li>`).join('')}</ul><div class="rij">${u.onbekend ? '' : `<button class="knop hoofd" id="hier">Hier gaan we wonen</button>`}${u.onbekend || u.vaag ? '<button class="knop licht" id="kv">Verkenners erheen</button>' : ''}<button class="knop licht" id="verder">Verder kijken</button></div>`, 'zij');
  if ($('hier')) $('hier').onclick = () => { sluitKaart(); startTrek(cel); };
  if ($('kv')) $('kv').onclick = () => { sluitKaart(); G.kiesGroep = null; stuurVerkenners(cel); };
  $('verder').onclick = sluitKaart;
}

/* ---------- 3. de trek: de gezinnen trekken met hun ezels en bagage naar de plek ---------- */
function startTrek(cel) {
  const heen = WG.pad(reisKamp.prev, cel); if (heen.length < 2) { melding('Daar raken ze niet.'); return; }
  G.fase = 'trek'; G.trek = { route: heen, pos: 0, doel: cel }; G.plekken = [];
  G.verkenners = []; G.kiesDoel = null; G.vaart = null; $('banner').hidden = true;
  melding('De gezinnen breken het kamp op en trekken met de ezels en hun bagage het land in.');
  tenten(false); BOOT?.strand.wis();
  if (!G.loopt) { G.loopt = true; G.t = 0; speelKnop(); }
  B.naar(heen[Math.min(heen.length - 1, 6)], 70);
}
function trekDag() {
  const T = G.trek, tot = Math.min(T.route.length - 1, T.pos + STAP_TREK), stuk = T.route.slice(T.pos, tot + 1);
  for (const c of stuk) ontdek(c, 3, 7); toonOntdekt();
  const lijst = [], soorten = ['ezel', 'mens', 'mens', 'mens', 'ezel', 'mens', 'mens', 'mens', 'mens', 'mens'], last = ['graan', 'hout', undefined, 'water', 'steen', undefined, 'graan', undefined, 'klei', undefined];
  if (stuk.length > 1) { if (B.lopers.kent?.('groep') !== false) lijst.push({ id: 'trek', soort: 'groep', leden: soorten.map((x, k) => ({ soort: x, id: 'trek' + k, wie: x === 'mens' ? wie(k === 1 ? 'begeleider' : k === 6 || k === 9 ? 'kind' : k === 8 ? 'oudste' : 'boer', 'trek' + k) : undefined, last: last[k] || (x === 'ezel' ? 'bagage' : undefined) })), route: stuk, snelheid: stuk.length * CELL / dagS() * .95 }); }
  B.lopers.zet(hashIds(lijst));
  B.naar(stuk.at(-1), 70);
  T.pos = tot; G.kampDag++;
  if (T.pos >= T.route.length - 1) { G.loopt = false; speelKnop(); aangekomen(T.doel); }
  hud();
}

/* ---------- 4. aangekomen: jij kiest waar de hutten komen ---------- */
function aangekomen(cel) {
  const s = G.s = SP.nieuwDorp(W, R, cel, SEED);
  // de dagen op het strand en onderweg tellen mee in de lente
  const naam = DORPNAMEN[SEED % DORPNAMEN.length];
  G.dorp = { id: 0, well: cel, houses: [], founded: 1, name: naam }; W.villages.push(G.dorp); W.kind[cel] = K.PLEIN;
  G.fase = 'hutten'; $('naam').textContent = naam;
  ontdek(cel, 10, 16); toonOntdekt();
  syncLand(true);
  B.lopers.zet(hashIds([0, 1, 2, 3, 4, 5].map(k => ({ id: 'wacht' + k, soort: k % 3 ? 'mens' : 'ezel', route: [cel, W.nb[cel][k % 6]], heenEnTerug: true, snelheid: .2 }))));
  B.naar(cel, 45);
  cue('nieuwDorp', { sterkte: .8, cel });
  startVariant(s);
  melding(`Aangekomen. Het plein van ${naam} ligt bij de ${s.bron.soort === 3 ? 'rivier' : s.bron.soort === 2 ? 'bron' : 'plek die je koos'}.`);
  startKeuze();
}
function hashIds(l) { for (const x of l) { if (typeof x.id === 'number') continue; let h = 7; for (const ch of String(x.id)) h = (h * 31 + ch.charCodeAt(0)) % 1000003; x.id = h; } return l; }
// de spellaag: velden, weiden, wegen en oversteken van de bewoners, getekend door de wereld
const GM = { akker: 1, tuin: 2, hooi: 4, ...Object.fromEntries(GA.SOORTEN.map(k => [k, 3])), weide: 4, bos: 5, groeve: 6, kleiput: 7, gespaard: 5 };
const VAST = new Set([K.HUIS, K.HOF, K.PLEIN]);
/* dorpsgrond (wereldthread 22 dec): rond afgewerkte huizen is de grond verhard tot tegen de gevel, in de kern meer dan aan de rand;
   het erf van een randhuis blijft gras. Alleen beeld: het blokkeert niets en volgt de huizen als die veranderen. */
function dorpsgrond(s, L) {
  const nb = s.w.nb, nat = j => W.kind[j] === K.ZEE || W.kind[j] === K.RIVIER;
  if (!L.verkeer) L.verkeer = new Float32Array(W.N); const v = L.verkeer, op = (j, x) => { if (!nat(j) && v[j] < x) v[j] = x; }, grond = new Set();
  for (const pr of s.projecten) { if ((pr.soort !== 'huis' && pr.soort !== 'hut') || pr.fase !== 'klaar') continue;
    const kern = SP.zone(s, pr.werf) === 'kern', erf = kern ? new Set() : new Set(SP.erf(s, pr)), ring1 = nb[pr.werf];
    for (const c of pr.cellen || [pr.werf]) { op(c, kern ? .985 : .975); grond.add(c); }
    for (const j of ring1) { if (erf.has(j)) { op(j, .8); continue; } op(j, kern ? .985 : .975); grond.add(j); }
    for (const j of ring1) for (const k of nb[j]) if (!grond.has(k) && !erf.has(k)) op(k, kern ? .97 : .93); }
  // een kerncel tussen twee of meer stukken dorpsgrond wordt mee verhard
  for (let i = 0; i < W.N; i++) if (!grond.has(i) && v[i] < .97 && hexD(i, s.c) <= 12 && SP.zone(s, i) === 'kern' && nb[i].filter(j => grond.has(j)).length >= 2) op(i, .97);
}
function syncLand(eerste = false) {
  const s = G.s, L = spelLaag(W);
  for (const [i, u] of s.cellen) if (GM[u] && G.zicht.has(i)) L.gebruik[i] = GM[u];
  for (const i of s.terras) if (!L.gebruik[i]) L.gebruik[i] = 8;
  for (let i = 0; i < W.N; i++) { L.weg[i] = G.wegZicht.has(i) || s.W.weg[i] > 1 || s.W.dek?.[i] ? s.W.weg[i] : 0; L.oversteek[i] = s.W.over[i]; }
  // zigzag (Thomas 21 dec 21:48): een weg of bergpad op een steile helling loopt in lussen over terrasjes; bergpaden blijven onverhard
  L.zig = new Uint8Array(W.N); for (let i = 0; i < W.N; i++) if (L.weg[i] && (R.helling?.[i] || 0) >= 2) L.zig[i] = 1;
  if (W.kindNat) for (let i = 0; i < W.N; i++) if (VAST.has(W.kind[i])) W.kindNat[i] = W.kind[i];
  for (let i = 0; i < W.N; i++) if (VAST.has(W.kind[i])) { L.gebruik[i] = 0; L.weg[i] = 0; }
  if (s.W.verkeer) { const D = WG.WEGP.pad.drempel; L.verkeer = new Float32Array(W.N); for (let i = 0; i < W.N; i++) L.verkeer[i] = Math.min(1, s.W.verkeer[i] / D); }
  dorpsgrond(s, L);
  applySpelLaag(W, L);
  // bomen weg op wat bebouwd of bewerkt is (bos, weide en olijven laten we staan)
  const weg = new Set([K.HUIS, K.HOF, K.PLEIN, K.AKKER, K.TUIN, K.TERRAS]);
  for (const pr of s.projecten) if (pr.soort !== 'bosrust') for (const c of [...pr.cellen, pr.werf]) weg.add(-1 - c);
  // rond het plein ruimen de bewoners het bos (brandhout en plaats om te wonen)
  if (eerste) for (let i = 0; i < W.N; i++) if (hexD(i, s.c) <= 3) weg.add(-1 - i);
  for (let i = 0; i < W.N; i++) if (VAST.has(W.kind[i])) for (const j of W.nb[i]) weg.add(-1 - j);
  const n0 = W.trees.length;
  W.trees = W.trees.filter(t => { const c = cellAt(t.x, t.z); return c < 0 || !(weg.has(W.kind[c]) || weg.has(-1 - c)); });
  B.herbouw(['velden', ...(W.trees.length !== n0 || eerste ? ['bomen'] : [])]);
}

/* ---------- 4. het seizoen: 12 dagen ---------- */
function startSeizoen() {
  const s = G.s; G.dag = 0; G.vrij = Math.max(0, E.vrijeArbeid(s));
  const ES = E.eilandWeer(W, s.weerSeed, s.opgelegd); G.dagen = ES.dagen(s.jaar, s.seizoen);
  zetDagWeer(0); hud();
  try { const wz = E.welzijn(s); muziek()?.stemming({ welzijn: wz.totaal, spanning: Math.min(1, (s.honger || 0) * 3 + (s.dorst || 0) * 2 + (s.koud || 0)) }); } catch {}
}
/* de jaartijd schuift per speldag mee (0 = lente); de wereld laat kleine stappen traag verlopen, zonder sprong per seizoen */
function zetJaartijd(d, meteen = false) { B.zetTijd({ uur: 10.5, yt: KL.yt(KL.jdag(G.s)), meteen }); }
function zetDagWeer(d) { const dag = G.dagen?.[d]; if (!dag) return; if (G.s) zetJaartijd(d); WR.stap(G.Svis, dag, G.klim); B.zetWeer(dag, G.Svis); G.weer = dag; }
function dagTik() { if (G.fase === 'kamp') kampDag(); else if (G.fase === 'trek') trekDag(); else if (G.fase === 'spel') volgendeDag(); else { G.loopt = false; speelKnop(); } }
/* het land groeit zichtbaar: per dag leggen de bewoners een paar velden aan en slijten een stuk pad uit */
function groeiLand() {
  const s = G.s, nieuw = [];
  for (const i of G.zicht) if (!s.cellen.has(i)) G.zicht.delete(i);
  const wacht = [...s.cellen.keys()].filter(i => !G.zicht.has(i) && GM[s.cellen.get(i)]).sort((a, b) => s.dist[a] - s.dist[b]);
  for (const i of wacht.slice(0, s.seizoen === 1 ? 1 : 3)) { G.zicht.add(i); nieuw.push(i); }
  const pad = []; for (let i = 0; i < W.N; i++) if (s.W.weg[i] === 1 && !G.wegZicht.has(i)) pad.push(i);
  pad.sort((a, b) => s.dist[a] - s.dist[b]).slice(0, 6).forEach(i => G.wegZicht.add(i));
  for (const i of G.wegZicht) if (s.W.weg[i] === 0) G.wegZicht.delete(i);
  if (nieuw.length || pad.length) syncLand();
  return nieuw;
}
function volgendeDag() {
  const s = G.s, { hand, gebeurt } = SP.speeldag(s, G.vrij);   // de regels: eco/spel.js
  for (const g of gebeurt) if (g.soort === 'klaar') { afgewerkt(g.pr); if (g.water) { melding(g.water.soort === 3 ? 'De nieuwe huizen staan bij de rivier: het dorp heeft nu water, het hele jaar.' : 'De nieuwe huizen staan bij de bron: het water is nu dichtbij.'); cue('herstel', { sterkte: .6, cel: g.water.cel }); } }
  const nieuw = groeiLand();
  tekenWerven(s); loopNet(); lopers(hand, nieuw); ingrepen(hand);
  verwerk(gebeurt.filter(g => g.soort !== 'klaar' && g.soort !== 'uitgeput'));
  for (const g of gebeurt) if (g.soort === 'uitgeput') verhuisWin(g.winSoort, g.cel, g.mat === 'raapsteen' ? 'Het veld bij de raapplek is schoongeraapt. Het land is er nu beter voor een akker.' : 'De leemput is uitgeput.'); wachtWerk(s); if (G.padSync) { G.padSync = false; syncLand(); } toonTekens(); kundeNieuws(s); weerAdvies();
  { const qk = QS.kijkQueeste(s); if (qk) { melding(qk.q.klaarZin); cue('herstel', { sterkte: .6 }); G.feest = 1; versier(s); } }
  if (!s.queeste && !G.queesteKaart && dagNr() - (G.laatstePlan ?? dagNr()) >= 10 && G.dag % 4 === 2) { const q = QS.aanbod(s); if (q) toonQueeste(q); }
  burchtDag(); grotDag(); burchtWerk();
  G.dag++;
  if (G.dag >= BW.DAGEN) { eindeSeizoen(); return; }
  zetDagWeer(G.dag); hud(); bewaarSpel();
}
/* tijdens het voorbereiden staat de kalender stil, maar de dragers slepen nog materiaal aan naar de werven: alleen wat de werven nog nodig hebben, dus wachten geeft geen voorraad */
function wachtAanvoer() {
  const s = G.s; if (!s.projecten.some(p => p.fase !== 'klaar' && !p.later)) return;
  const hand = BW.dag(s, G.vrij, true); if (!hand.length) return;
  s.wachtAanvoer = (s.wachtAanvoer || 0) + 1; tekenWerven(s); lopers(hand, []);
}
const dagNr = () => G.s ? (G.s.jaar * 4 + G.s.seizoen) * BW.DAGEN + G.dag : 0;
/* een kleine vraag van een bewoner: helpen kan, moet niet */
function toonQueeste(q, poging = 0) {
  if (!$('kaart').hidden && !G.snelTest) { if (poging < 10) setTimeout(() => toonQueeste(q, poging + 1), 5000); return; }   // geen andere kaart wegduwen (bv. de bouwraad)
  const naam = q.wie || RAADNAMEN[(SEED * 3 + QS.QUEESTEN.indexOf(q) * 7) % RAADNAMEN.length]; G.queesteKaart = q.id;
  kaart(`<div class="tag">EEN VRAAG VAN ${naam.toUpperCase()}</div><h2>${esc(q.vraag)}</h2><div class="rij"><button class="knop hoofd" id="qja">Ja, we helpen</button><button class="knop licht" id="qlater">Later</button></div>`, 'zij');
  $('qja').onclick = () => { QS.aanvaard(G.s, q.id); G.s.queeste.naam = naam; G.queesteKaart = null; sluitKaart(); G.laatstePlan = dagNr(); if (q.plan === 'verken') startVerkennen(); else startPlaatsen(q.plan); };
  $('qlater').onclick = () => { QS.later(G.s, q.id); G.queesteKaart = null; G.laatstePlan = dagNr(); sluitKaart(); };
}
/* de dorpsraad: in de lente, vanaf genoeg mensen, kiest het dorp één opdracht */
/* de bouwraad (Thomas 22 dec): één bouwkeuze per jaar, in de Zaaitijd (dorpsbouw.js) */
function toonBouwRaad(v, poging = 0) {
  const s = G.s; if (!v) return; if (!$('kaart').hidden || G.plaatsen) { if (poging < 20) setTimeout(() => toonBouwRaad(v, poging + 1), 4000); return; }   // wacht tot de open kaart weg is
  const SOORT = { behouden: 'Zo blijven bouwen', verbeteren: 'Een stap verder', anders: 'Een andere manier' };
  const deel = (k, d) => DB.DEELNAAM[d][k[d]];
  kaart(`<div class="tag">DE DORPSRAAD · BOUWEN</div><h2>Hoe bouwen we de komende jaren?</h2><p>${v.reden} De keuze geldt voor nieuwe huizen en herstellingen. Wat er staat, blijft staan, en geen twee huizen worden gelijk.</p><div class="lijst">${v.voorstellen.map((o, i) => `<button class="optie${i === 0 ? ' gevraagd' : ''}" data-bv="${i}"><span><b>${SOORT[o.soort] || 'Voorstel'}</b><small>${['muur', 'dak', 'afwerking', 'schikking'].map(d => deel(o.keuze, d)).join(' · ')}<br>${esc(o.reden)}${o.nadelen?.length ? '<br>Nadeel: ' + esc(o.nadelen.map(n => n.replace(/^[a-z]+: /, '')).join('; ')) : ''}</small></span>${i === 0 ? '<span class="tag">RAAD</span>' : ''}</button>`).join('')}</div><div class="rij"><button class="knop licht" id="bkLater">Volgend jaar</button></div>`);
  { const k = $('kaart'); k.style.maxHeight = 'calc(100% - 24px)'; k.style.overflowY = 'auto'; }   // lang op een gsm: scrollen
  document.querySelectorAll('[data-bv]').forEach(b => b.onclick = () => { const keuze = v.voorstellen[+b.dataset.bv].keuze, zin = DB.kiesBouw(s, keuze); sluitKaart(); melding(zin + '.'); tekenWerven(s); hud(); toonBouwExtra(keuze); });
  $('bkLater').onclick = () => { DB.slaBouwOver(s); sluitKaart(); };
}
/* tweede vraag van de raad, alleen als er iets is: mengvormen (hoogstens 2) en uitzonderlijke gebouwen als kans */
function toonBouwExtra(keuze) {
  const s = G.s, x = DB.extraVoor(s, keuze); if (!x.meng.length && !x.tref.length) return;
  const gekozen = new Set();
  kaart(`<div class="tag">DE DORPSRAAD · NOG IETS</div><h2>Mag het hier en daar anders?</h2><p>Het gros van de huizen volgt de keuze. Hoogstens twee afwijkingen, telkens met een reden. Niets kiezen is ook goed.</p>
    ${x.meng.length ? `<div class="lijst">${x.meng.map(m => `<button class="optie" data-mg="${m.id}"><span><b>${esc(m.naam)}</b><small>${esc(m.reden)}</small></span></button>`).join('')}</div>` : ''}
    ${x.tref.length ? `<p><b>Iets bijzonders proberen?</b> Dit past hier uitzonderlijk goed. Het wordt het eerstvolgende gebouw van die soort.</p><div class="lijst">${x.tref.map(t => `<button class="optie" data-tf="${t.id}"><span><b>${esc(t.naam)}</b><small>${esc(t.waarom)}</small></span></button>`).join('')}</div>` : ''}
    <div class="rij"><button class="knop hoofd" id="bxOk">Zo doen we het</button></div>`, 'zij');
  { const k = $('kaart'); k.style.maxHeight = 'calc(100% - 24px)'; k.style.overflowY = 'auto'; }
  document.querySelectorAll('[data-mg],[data-tf]').forEach(b => b.onclick = () => { const id = b.dataset.mg || b.dataset.tf, mg = !!b.dataset.mg;
    if (gekozen.has(id)) gekozen.delete(id); else if (!mg || [...gekozen].filter(g => x.meng.some(m => m.id === g)).length < 2) gekozen.add(id); b.classList.toggle('gevraagd', gekozen.has(id)); });
  $('bxOk').onclick = () => { const neven = x.meng.map(m => m.id).filter(id => gekozen.has(id)), tref = x.tref.map(t => t.id).filter(id => gekozen.has(id)); DB.kiesExtra(s, neven, tref); sluitKaart();
    if (neven.length || tref.length) melding(`De raad kiest ook: ${[...x.meng.filter(m => neven.includes(m.id)), ...x.tref.filter(t => tref.includes(t.id))].map(o => o.naam.toLowerCase()).join(', ')}.`); };
}
window.KS.bouwExtra = k => { const x = DB.extraVoor(G.s, k || G.s.bouwKeus?.combo); return { meng: x.meng.map(m => m.id), tref: x.tref.map(t => t.id) }; };
window.KS.bouwRaad = () => { sluitKaart(); const v = DB.bouwVraag(G.s, { altijd: true }); toonBouwRaad(v); return v; };
function toonRaad(keuzes) {
  const s = G.s;
  kaart(`<div class="tag">DE DORPSRAAD</div><h2>Wat wordt dit jaar onze opdracht?</h2><p>De raad kwam samen onder de dorpsboom. Kies mee. Wat bij de opdracht past, krijgt de steun van iedereen. Iets anders bouwen mag ook.</p><div class="lijst">${keuzes.map(k => `<button class="optie" data-op="${k}"><b>${QS.OPDRACHT[k]}</b><small>${esc(E.WENS[k]?.tekst || '')}</small></button>`).join('')}</div>`, 'zij');
  document.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { QS.kiesOpdracht(s, b.dataset.op); sluitKaart(); melding(`De opdracht van de raad: ${QS.OPDRACHT[b.dataset.op].toLowerCase()}.`); hud(); });
}
/* de oude burcht: eerst een verkenning door twee bewoners, later een tweede verhaal. Het kasteel wordt op termijn een verhaallaag. */
const BURCHT_VERHAAL = [
  ['Boven de poort zit een stenen wapen, half afgebroken. Je ziet nog een toren en een golf.', 'In het puin vinden ze een scherf van een blauwe schaal. Zo een maakt hier niemand.'],
  ['In de muur zijn treden uitgehakt die nergens meer naartoe leiden.', 'Achter de poort ruist water: misschien een oude regenbak, diep onder het puin.'],
  ['Op een steen staan krassen: streepjes in groepjes van vijf. Iemand telde hier dagen.', 'Uit een spleet groeit een vijgenboom, zo oud dat zijn wortels de muur optillen.'],
];
function burchtCel() { const r = W.ruines?.find(x => x.soort === 'kasteel'); return r?.poort ?? W.fort?.gate ?? G.ruines.find(x => x.soort === 'kasteel')?.cel ?? -1; }
function burchtKijk() {
  const s = G.s, b = s.burcht, poort = burchtCel(); if (poort < 0) return;
  if (burchtKan()) advies('burchtpuin', 'We zijn nu met genoeg om het puin voor de burchtpoort te ruimen. Kies het bij Plannen.', poort);
  if ((!b || (b.fase === 'later' && dagNr() >= b.vanaf)) && (s.stand || 0) >= 2) setTimeout(toonBurcht, 3500);
  else if (b?.fase === 'bezocht' && (s.stand || 0) >= 3) { b.fase = 'verhaal'; const v = BURCHT_VERHAAL[SEED % BURCHT_VERHAAL.length][1];
    setTimeout(() => kaart(`<div class="tag">DE OUDE BURCHT</div><h2>Een tweede verhaal</h2><p>${esc(v)}</p><p>De oudsten zeggen: met dertig mensen en een stapelaar die zware stenen kan verplaatsen, krijgen we de poort vrij.</p><div class="rij"><button class="knop hoofd" id="bok">Onthouden</button><button class="knop licht" id="bkijk">Toon de burcht</button></div>`, 'zij'), 3500);
    setTimeout(() => { if ($('bok')) { $('bok').onclick = sluitKaart; $('bkijk').onclick = () => { sluitKaart(); B.naar(poort, 45); }; } }, 3600);
    s.kroniek.push({ jaar: s.jaar, wat: 'De oudsten vertellen over de burcht: met genoeg handen krijgen we de poort vrij.' }); }
}
const burchtKan = () => { const s = G.s, f = s?.burcht?.fase; return (f === 'bezocht' || f === 'verhaal') && s.mensen >= 30 && !s.projecten.some(p => p.soort === 'burchtpuin'); };
/* het puin ruimen: zichtbaar met de dag, en een melding als de poort vrij is */
function burchtWerk() { const s = G.s, pr = s.projecten.find(p => p.soort === 'burchtpuin'); if (!pr) return;
  const v = pr.fase === 'klaar' ? 1 : Math.min(1, (pr.gedaan || 0) / pr.arbeid); if (Math.abs((G.puinV ?? -1) - v) > .02) { G.puinV = v; try { B.puin?.(0, v); } catch {} }
  if (pr.fase === 'klaar' && !G.burchtGemeld && s.burcht?.fase === 'open') { G.burchtGemeld = true; melding('De poort van de oude burcht is vrij. Het puin was goede steen voor het dorp.'); cue('bouwKlaar', { sterkte: .9, cel: burchtCel() }); G.feest = 2; } }
/* na het eerste bezoek van de pottenbakkers kiest het dorp: elk jaar terug, of één blijft als vaste meester */
/* ploegen en seizoensarbeiders (eco/handen.js) */
const ploegNu = s => ({ pl: HA.ploegen(s, E.werkers(s), E.vraag(s, s.seizoen)), b: HA.bezet(s, BW.PLAN) });
function ploegZin(s) { const { pl, b } = ploegNu(s), o = HA.overzicht(s, E.werkers(s), E.vraag(s, s.seizoen)), vrij = Math.max(0, Math.floor(pl - b + 1e-6));
  return `Dit seizoen zijn er ${pl} ploegen voor groot werk (een ${o.woord === 'kalm' ? 'kalm' : o.woord === 'gewoon' ? 'gewoon' : o.woord === 'het drukst' ? 'heel druk' : 'druk'} seizoen)${b > 0 ? `; ${vrij ? `${vrij} ${vrij === 1 ? 'is' : 'zijn'} nog vrij` : 'ze hebben allemaal al werk'}` : ''}.`; }
function toonArbeiders() { const s = G.s, a = s.arbeidersAanbod; if (!a) return; if (!$('kaart').hidden) { setTimeout(toonArbeiders, 6000); return; }
  const kan = s.munten >= a.munten;
  kaart(`<div class="tag">MET HET SCHIP</div><h2>Seizoensarbeiders</h2><p>Op het schip zitten ${a.n} mannen en vrouwen van de overkant die werk zoeken. Ze willen helpen tot na de oogst, voor ${a.munten} munten en hun eten. Met hen zijn er meer handen voor het grote werk.</p>${kan ? '' : `<p>Daar hebben we nu niet genoeg munten voor (${Math.floor(s.munten)}).</p>`}<div class="rij">${kan ? '<button class="knop hoofd" id="arbJa">Ze mogen meehelpen</button>' : ''}<button class="knop licht" id="arbNee">Dit jaar niet</button></div>`, 'zij');
  if ($('arbJa')) $('arbJa').onclick = () => { HA.neemArbeiders(s, a); s.arbeidersAanbod = null; sluitKaart(); melding(`${a.n} seizoensarbeiders helpen mee tot na de oogst. ${ploegZin(s)}`); hud(); bewaarSpel(true); };
  $('arbNee').onclick = () => { s.arbeidersAanbod = null; sluitKaart(); }; }
window.KS.arbeiders = () => { G.s.arbeidersAanbod ||= { n: 4, munten: 8, eten: 4 }; toonArbeiders(); return G.s.arbeidersAanbod; };
/* seizoenstaferelen (wereld: B.seizoenswerk): wat de bewoners dit seizoen buiten doen, op de echte velden */
function taferelen(s, fase) { if (!B.seizoenswerk?.zet) return;
  const velden = { akkers: [], gaarden: [], weiden: [], moestuinen: [] };
  for (const [i, u] of s.cellen) { if (u === 'akker') velden.akkers.push(i); else if (u === 'hooi') (velden.hooiland ||= []).push(i); else if (u === 'tuin') velden.moestuinen.push(i); else if (u === 'weide') velden.weiden.push(i); else if (GA.isGaard(u)) velden.gaarden.push(i); }
  const rook = s.projecten.filter(p => p.fase === 'klaar' && p.soort === 'meiler').map(p => p.werf), k = KL.zesde(KL.jdag(s));
  try { B.seizoenswerk.zet({ zes: k, fase, velden, gemaaid: s.gemaaid === s.jaar && k >= 3, rook, intensiteit: Math.min(1, .25 + HA.RITME[k] / .13 * .75) }); } catch (e) { console.warn('seizoenswerk', e); } }
function toonPloeg() { const s = G.s; if (!$('kaart').hidden) { setTimeout(toonPloeg, 6000); return; }
  kaart(`<div class="tag">DE POTTENBAKKERS</div><h2>Hoe gaan we verder met de pottenbakkers?</h2><p>De ploeg van de overkant heeft een seizoen bij ons gewerkt. Wat spreken we af?</p><div class="lijst"><button class="optie" data-ploeg="jaarlijks"><b>Elk jaar terugkomen</b><small>Ze komen elke lente en werken tot de herfst. Ze brengen nieuws en kunde mee.</small></button><button class="optie" data-ploeg="vast"><b>Eén van hen blijft</b><small>Een vaste pottenbakker het hele jaar. Hij heeft een huis nodig.</small></button></div>`, 'zij');
  document.querySelectorAll('[data-ploeg]').forEach(b => b.onclick = () => { WP.kiesPloeg(s, b.dataset.ploeg); sluitKaart(); melding(b.dataset.ploeg === 'vast' ? 'Eén pottenbakker blijft in het dorp.' : 'Volgende lente komen de pottenbakkers terug.'); bewaarSpel(); }); }
window.KS.ploeg = () => { toonPloeg(); return G.s.ploeg; };
function toonBurcht() {
  const s = G.s, poort = burchtCel(); if (!$('kaart').hidden || G.queesteKaart) { s.burcht = { fase: 'later', vanaf: dagNr() + BW.DAGEN }; return; }
  s.burcht = { fase: 'gevraagd' };
  kaart(`<div class="tag">DE OUDE BURCHT</div><h2>Gaan we kijken bij de burcht?</h2><p>Hoog op de rots staat een vervallen burcht. Niemand weet nog wie er woonde. Twee bewoners willen gaan kijken. Ze zijn een paar dagen weg.</p><div class="rij"><button class="knop hoofd" id="bja">Stuur er twee</button><button class="knop licht" id="blater">Later</button></div>`, 'zij');
  $('bja').onclick = () => { s.burcht = { fase: 'onderweg', terug: dagNr() + 4 }; G.vrij = Math.max(0, G.vrij - 2); sluitKaart(); melding('Twee bewoners trekken naar de oude burcht.'); B.naar(poort, 60); };
  $('blater').onclick = () => { s.burcht = { fase: 'later', vanaf: dagNr() + BW.DAGEN * 4 }; sluitKaart(); };
}
function burchtDag() {
  const s = G.s, b = s.burcht; if (b?.fase !== 'onderweg' || dagNr() < b.terug) return;
  const poort = burchtCel(); b.fase = 'bezocht'; ontdek(poort, 6, 12); toonOntdekt();
  const v = BURCHT_VERHAAL[SEED % BURCHT_VERHAAL.length][0];
  s.kroniek.push({ jaar: s.jaar, wat: 'Twee bewoners waren bij de oude burcht. ' + v });
  kaart(`<div class="tag">DE OUDE BURCHT</div><h2>Ze zijn terug</h2><p>De poort ligt vol puin, ze konden er niet in. ${esc(v)}</p><p>Iedereen wil het verhaal horen. Misschien weten we later meer.</p><div class="rij"><button class="knop hoofd" id="bok">Mooi</button></div>`, 'zij');
  $('bok').onclick = sluitKaart; cue('ontdekking', { sterkte: .7, cel: poort });
}
/* kleur in het dorp na queesten en gekochte stof (wereld B.versiering): akkers en paden geven we zelf mee */
function versier(s) { if (!s.kleur?.length || !B.versiering?.zet) return; const akkers = [], pad = [];
  for (const [i, u] of s.cellen) if (u === 'akker' || u === 'tuin') akkers.push(i); for (let i = 0; i < W.N; i++) if (s.W.weg[i] > 0) pad.push(i);
  const stapel = [...(s.win?.keys() || [])][0];
  try { B.versiering.zet(s.kleur, { akkers, pad, stapel }); } catch (e) { console.warn('versiering', e); } }
/* de kramen van de handelaars in beeld: aan de kade en op het plein; weg als het schip in de zomer vertrekt */
const WAREN = { ijzer: 'gereedschap', kalk: 'manden', zaad: 'zaad', stof: 'stof', ezel: 'koren', nieuws: 'kruiden', zout: 'zout', graan: 'koren' };
function zetKramen(s) {
  const K2 = B.kraam; if (!K2?.zet) return; for (const id of G.kramen || []) try { K2.weg(id); } catch {} G.kramen = [];
  if (!s.handel) return; const kade = [landing, ...W.nb[landing]].filter(i => W.kind[i] !== K.ZEE && W.kind[i] !== K.RIVIER), plein = (s.pleinVrij || []).filter(i => s.boom == null || hexD(i, s.boom) >= 2);
  s.handel.lijst.forEach((h, k) => { if (h.waar === 'ambacht') return; const cel = h.waar === 'dorp' && plein.length ? plein[k % plein.length] : kade[(k + 1) % kade.length]; if (cel == null) return;
    const waren = [...new Set([...h.aanbod.map(a => WAREN[a]).filter(Boolean), 'kruiken', 'manden'])].slice(0, 4), id = 'kraam' + k;
    try { K2.zet(id, { cel, kleur: h.kleur, waren, soort: h.waar === 'dorp' && k % 2 ? 'kleed' : 'kraam' }); G.kramen.push(id); } catch (e) { console.warn('kraam', e); } });
}
/* de handelaars: ruilen (hoogstens één per handelaar) en een bijzonder product verkopen */
function toonHandel() {
  const s = G.s, H = s.handel; if (!H) return;
  const goed = m => m === 'munten' ? 'munten' : HD.GOEDNAAM[m] || m;
  kaart(`<h2>Aan de kade</h2><p>Het schip ligt voor anker. De handelaars blijven tot de zomer. Jullie hebben ${Math.floor(s.munten)} munten.</p>${H.lijst.map(h => `<div class="handelaar"><b style="border-left:5px solid ${h.kleur};padding-left:8px">${esc(h.naam)}</b><small>${h.waar === 'kade' ? 'aan de kade' : h.waar === 'dorp' ? 'in het dorp' : 'bij de ambachtslui'}</small>
    ${h.gedaan ? '<p><i>Jullie hebben al met haar of hem geruild.</i></p>' : h.aanbod.map(id => { const r = HD.RUIL[id], ok = HD.kanRuil(s, h, id); return `<button class="optie" data-ruil="${h.id}:${id}" ${ok ? '' : 'disabled'}><b>${r.naam}</b><small>${r.tekst} · ${Object.entries(r.kost).map(([m, n]) => n + ' ' + goed(m)).join(', ')}</small></button>`; }).join('')}
    ${h.koopt && !h.verkocht && (s.voorraad[h.koopt] || 0) >= 1 ? `<button class="optie" data-verkoop="${h.id}"><b>Verkoop ${HD.GOEDNAAM[h.koopt]}</b><small>${esc(h.naam.split(' ')[0])} wil graag ${HD.GOEDNAAM[h.koopt]} van jullie.</small></button>` : ''}</div>`).join('')}
  <div class="rij"><button class="knop licht" id="hdicht">Sluiten</button></div>`, 'zij');
  document.querySelectorAll('[data-ruil]').forEach(b => b.onclick = () => { const [hid, id] = b.dataset.ruil.split(':'); const g = HD.ruil(s, +hid, id); if (g) { melding(g.effect === 'nieuws' ? 'De handelaar vertelt over terrassen met kanaaltjes aan de overkant. De bewoners onthouden het.' : g.effect === 'stof' ? 'Gekleurde stof! Er komen luifels en vlaggen.' : `Geruild: ${HD.RUIL[id].naam.toLowerCase()}.`); if (g.effect === 'stof') versier(s); cue('handel', { sterkte: .5 }); } toonHandel(); hud(); });
  document.querySelectorAll('[data-verkoop]').forEach(b => b.onclick = () => { const m = HD.verkoopAan(s, +b.dataset.verkoop); if (m) melding(`Verkocht voor ${Math.round(m)} munten.`); toonHandel(); });
  $('hdicht').onclick = sluitKaart;
}
function afgewerkt(pr) {
  const s = G.s;
  if (pr.soort === 'huis') G.eigenHuizen++;
  if (pr.soort === 'terras') G.moetSync = true;
  if (BW.PLAN[pr.soort].win) { melding(`De ${pr.naam.toLowerCase()} is ingericht. Vanaf nu halen de bewoners er ${BW.WIN[BW.PLAN[pr.soort].win].geeft.map(m => MATNAAM[m]).join(' en ')}.`); return; }
  if (pr.soort === 'bosrust') { const cel = pr.cellen.filter(c => s.cellen.get(c) === 'gespaard'), id = 'bos' + pr.id; if (cel.length) { (s.bossen ||= []).push({ id, cellen: cel }); try { B.bos?.zet?.(id, cel); } catch (e) { console.warn('bos', e); } } }
  if (BW.PLAN[pr.soort].land) { for (const c of pr.cellen) if (s.cellen.has(c)) G.zicht.add(c); if (pr.boom) plantGaard(s, pr); syncLand(); tekenWerven(s); melding(`${pr.naam} ${pr.boom ? 'zijn geplant' : 'is aangelegd'}${pr.aangelegd < pr.cellen.length ? ` (${pr.aangelegd} van ${pr.cellen.length} vlakken; de rest bleek ongeschikt)` : ''}.${pr.boom ? ` Jonge bomen dragen pas na ongeveer ${GA.GAARD[pr.boom].rijp} jaar.` : ''}`); return; }
  const P = BW.PLAN[pr.soort]; if (pr.gevraagd && G.wensKaart === P.wens) { sluitKaart(); G.wensKaart = null; }
  melding(`${pr.naam} is klaar${pr.gevraagd ? ', zoals de bewoners vroegen' : ''}. Er wordt gevierd.`);
  cue('bouwKlaar', { sterkte: .7, cel: pr.werf });
}
/* wat de regels melden (eco/spel.js): per dag en aan het einde van een kwartaal */
function verwerk(gebeurt) {
  const s = G.s;
  for (const g of gebeurt) {
    if (g.soort === 'zesde') { zesdeBegin(g.k); continue; }
    if (g.soort === 'ambacht') { const wk = WP.WERK_VAN[g.amb]; advies('amb' + g.amb, `Er komt een ${BW.AMBACHT[g.amb].naam.toLowerCase()} wonen. Die kan ${BW.AMBACHT[g.amb].geeft}.${wk ? ` Richt een ${WP.WERK[wk].naam.toLowerCase()} in, ${WP.WERK[wk].waar}: kies het bij Plannen.` : ''}`, s.c); }
    else if (g.soort === 'werk') melding(g.zin);
    else if (g.soort === 'arbeiders') setTimeout(toonArbeiders, 4000);
    else if (g.soort === 'herdekt' || g.soort === 'aanbouw') tekenWerven(s);
    else if (g.soort === 'ontdekking') { advies('ont' + g.id, g.zin, s.c, 3000); cue('herstel', { sterkte: .6 }); }
    else if (g.soort === 'ploeg') { melding(g.zin); if (g.vraag) setTimeout(toonPloeg, 2500); }
    else if (g.soort === 'kroniek') { if (/met het schip komen/i.test(g.wat)) continue; melding(g.wat); cue(g.aard, { sterkte: .6 }); }
    else if (g.soort === 'oogst') { cue('oogst', { sterkte: .7 }); G.feest = 2; melding('De oogst is binnen. Op het plein wordt gedanst.'); }
    else if (g.soort === 'groei') melding(`${g.n === 1 ? 'Er komt iemand' : `Er komen ${g.n} mensen`} bij in het dorp.`);
    else if (g.soort === 'geenPlaats') melding(`${g.n === 1 ? 'Iemand wilde' : `${g.n} mensen wilden`} komen wonen, maar er is geen plaats. Bouw hutten of huizen.`);
    else if (g.soort === 'schip') { zetSchip(zeeVoor(landing, 40), ankerplaats, 20); G.schip.verdwijn = false; G.bootTerug = true; BOOT?.zet({ fase: 'nadert', plek: landing }); cue('schip', { sterkte: .8 });
      const nh = g.handel?.lijst.length || 1, wieH = nh === 1 ? 'een handelaar' : `${nh} handelaars`;
      melding(g.n ? `Het schip is terug, met nieuws, ${wieH} en ${g.n} nieuwe mensen.` : `Het schip is terug. Het brengt nieuws van de overkant en ${wieH}.`);
      zetKramen(s); advies('handel', 'De handelaars staan aan de kade. Tik op ⚖ om te ruilen of iets te verkopen.', landing); }
    else if (g.soort === 'vertrek') { G.vertrek = { n: g.n, dagen: 4 }; melding(`${g.n === 1 ? 'Eén bewoner neemt' : `${g.n} bewoners nemen`} afscheid en ${g.n === 1 ? 'vaart' : 'varen'} mee terug naar de overkant.`); }
  }
}
/* een nieuw van de zes seizoenen: even stil, zeggen wat er nu te doen is, en dan plannen */
/* vogels (wereld B.vogels): stoppel op gedorste akkers in Oogsttijd en Droge tijd (één plek per veld), fruit in rijpe boomgaarden en gevelvijgen in hun oogstmaanden.
   Opslag (graanschuur, pakhuis, dorsvloer) doet de wereld zelf. */
const FRUIT_ZESDE = { 0: [5, 0], 1: [1], 3: [4, 5] };   // eco-oogstkwartier van de soort → zesden met rijp fruit
function vogelsZet(s, k = KL.zesde(KL.jdag(s))) {
  if (!B.vogels?.zet) return; const lijst = [];
  if (k === 4 || k === 5) { const gezien = new Set(); for (const [i, u] of s.cellen) { if (u !== 'akker' || gezien.has(i) || lijst.length >= 8) continue;
    const veld = [i], q = [i]; gezien.add(i); while (q.length) { const c = q.pop(); for (const j of W.nb[c]) if (!gezien.has(j) && s.cellen.get(j) === 'akker') { gezien.add(j); veld.push(j); q.push(j); } }
    lijst.push({ cel: veld[veld.length >> 1], soort: 'stoppel', n: Math.min(14, 4 + veld.length) }); } }
  let f = 0; for (const [i, u] of s.cellen) { const G2 = GA.GAARD[u]; if (!G2 || f >= 6 || !(FRUIT_ZESDE[G2.oogst] || []).includes(k) || !GA.stand(s, i).f) continue; lijst.push({ cel: i, soort: 'fruit', kruin: true }); f++; }
  if (k === 4 || k === 5) for (const [c, j] of Object.entries(s.vijgen || {})) { if (f >= 9) break; if (s.jaar - j >= 3) { lijst.push({ cel: +c, soort: 'fruit', kruin: true, n: 3 }); f++; } }
  B.vogels.zet(lijst); return lijst;
}
window.KS.vogels = k => vogelsZet(G.s, k);
function zesdeBegin(k) {
  const s = G.s, Z = KL.ZES[k];
  G.loopt = false; G.ritme = G.s.ritme = 'voorbereiden'; G.s.wachtAanvoer = 0; G.tw = 0; for (const pr of s.projecten) delete pr.later; tekenWerven(s); speelKnop();
  melding(`${Z.naam} begint (${Z.maanden}). ${Z.tekst} ${ploegZin(s)} Bereid het seizoen voor: plan wat de bewoners moeten doen, en tik dan op ▶ Begin het seizoen.`, { nu: true }); taferelen(s, 'voorbereiden'); cue(k === 3 ? 'schip' : 'herstel', { sterkte: .4 });
  if (k === 4 && G.bootTerug) { G.bootTerug = false; BOOT?.zet({ fase: 'vertrekt' }); }
  if (k === 4 && !BOOT && schip.visible && G.schip.t >= 1 && !G.schip.verdwijn) { zetSchip(ankerplaats, zeeVoor(landing, 40), 30); G.schip.verdwijn = true; }
  if (!s.handel && G.kramen?.length) zetKramen(s);
  vogelsZet(s, k);
  { let n = 0; for (const i of LAND) n += G.ontdekt[i] < 2; s.onbekend = n / LAND.length; }
  { const qa = QS.aanbod(s, { alleenAltijd: true }); if (qa && !G.queesteKaart) setTimeout(() => toonQueeste(qa), 2500); }
  burchtKijk();
  if (s.boom == null && !G.boomPlek) setTimeout(() => { if ($('kaart').hidden) boomKeuze(); }, 5000);
  { const bv = DB.bouwVraag(s); if (bv && (k === 0 || bv.reden.startsWith('De bewoners kennen'))) setTimeout(() => toonBouwRaad(bv), 3000); }   // eens per 5 jaar in de Zaaitijd, of meteen na een nieuwe techniek
  if (k === 3) { const rk = QS.raadKeuzes(s); if (rk) setTimeout(() => toonRaad(rk), 1500); else if (s.mensen >= QS.RAAD_VANAF - 3 && !s.raadGezegd) { s.raadGezegd = true; advies('raad', `Als we met ${QS.RAAD_VANAF} zijn, komt er een dorpsraad. Die kiest elke Groeitijd één opdracht voor het dorp.`, s.c); }
    if (s.wensen.length && s.mensen < QS.RAAD_VANAF) setTimeout(toonWens, 800); }   // met een dorpsraad kiest de raad
  hud(); bewaarSpel(true);
}
function eindeSeizoen() {
  const s = G.s;
  const { gebeurt } = SP.seizoenEinde(s, { bewoners: true });   // het kwartaal van de landbouw is om; het spel loopt door tot het volgende van de zes seizoenen   // de regels: eco/spel.js
  if (s.boom != null) B.dorpsboom?.groei?.(jarenBoom());
  if (s.seizoen === 2) { B.ingreep?.jaar?.(s.jaar); plantengroei(s); gaardBeeldJaar(s); }
  if (s.seizoen === 1 && Object.keys(s.vijgen || {}).length !== G.vijgZicht) { G.vijgZicht = Object.keys(s.vijgen || {}).length; gaardBeeldJaar(s); }
  syncLand(); G.moetSync = false;
  verwerk(gebeurt);
  if (s.wilWeg > .5 && s.seizoen !== 2 && gebeurt.some(g => g.soort === 'kroniek' && g.wat.includes('willen vertrekken'))) melding(`${Math.round(s.wilWeg) === 1 ? 'Iemand wil' : `${Math.round(s.wilWeg)} mensen willen`} vertrekken: er was te weinig ${s.wegReden === 'dorst' ? 'water' : s.wegReden === 'kou' ? 'hout' : 'eten'}. Ze wachten op het schip van de lente.`);
  G.kenStraal = Math.min(40, (G.kenStraal || 16) + 3); ontdek(s.c, G.kenStraal, G.kenStraal + 6); toonOntdekt();
  { const z = SP.betereZone(s); if (z >= 0 && s.jaar >= 1) advies('zone' + (s.jaar >> 1), `Hier is het water onzeker. Bij de plek die ik je toon is er zeker water: bouw de volgende huizen daar, dan groeit het dorp naar het water. Een put helpt ook, en de eerste jaren gaat die sneller.`, z); }
  { const rk = QS.kijkRaad(s); if (rk) { melding(`De opdracht van de raad is volbracht: ${QS.OPDRACHT[rk.opdracht].toLowerCase()}. Iedereen is trots.`); cue('herstel', { sterkte: .8 }); G.feest = 2; } }
  if (!G.kloofAdvies && s.huizen >= 4 && !s.projecten.some(p => p.soort === 'brug')) { const m = s.boom ?? s.c; let k = -1; for (let i = 0; i < W.N && k < 0; i++) if (W.kloof?.[i] && hexD(i, m) <= 7) k = i; if (k >= 0) { G.kloofAdvies = true; advies('kloof', 'Naast het dorp loopt een kloof. Met een brug van rand tot rand is de overkant vlakbij. Kies Brug over de kloof en trek een lijn.', k); } }
  { const R = SP.kernStraal(s); if (R > 0 && !(G.kernR > 0)) advies('kern', 'Rond het plein wordt het een echte dorpskern. Daar mogen huizen voortaan tegen elkaar staan, met gedeelde muren en gevels aan het plein. Aan de rand blijven erven en tuinen.', s.boom ?? s.c, 2000); if (R !== G.kernR) { G.kernR = R; tekenWerven(s); } }
  startSeizoen(); bewaarSpel(true);
}

/* ---------- ingrepen in het landschap: wat de bewoners wegnemen. Winplaatsen raken uitgeput. ---------- */
function ingrepen(hand) {
  const I = B.ingreep, s = G.s;
  for (const h of hand) if ((h.wie === 'drager' || h.wie === 'ezel') && s.ruines?.has(h.van)) { const r = G.ruines.find(x => x.cel === h.van); r.gehaald = (r.gehaald || 0) + 1; B.ruineAf?.(r.cel, Math.min(1, r.gehaald / r.steen)); if (r.gehaald >= r.steen) { s.ruines.delete(r.cel); melding('Van de oude muren is niets bruikbaars meer over. Alleen de fundering blijft.'); } }
  if (!I || !s.win) return;
  const bezig = new Map(); for (const h of hand) if ((h.wie === 'drager' || h.wie === 'ezel') && s.win.has(h.van)) bezig.set(h.van, h.last);
  // wat gisteren viel: vandaag snoeien, morgen wegdragen
  // een gevallen boom wordt in stukken gezaagd en weggedragen; grote bomen vragen veel handen
  const handen = Math.max(2, Math.min(8, Math.round(s.mensen / 3)));
  for (const v of (G.gevallen ||= [])) { v.d++;
    if (!v.zaagt && v.d >= 1 && v.d < 3 && v.t.zaag && (v.t.fase === 'ligt' || v.t.fase === 'stam')) { v.zaagt = true; v.t.zaag({ naar: v.naar, helpers: handen }).then(() => { v.af = true; }); }
    else if (!v.zaagt && v.d === 1 && !v.t.zaag) v.t.snoei?.();
    if (v.zaagt) { v.t.helpers?.(handen); v.wacht = (v.t.hulp || 0) > handen ? (v.wacht || 0) + 1 : 0; } // grote bomen: de ploeg wacht tot er genoeg handen zijn
    else if (v.d === 3) v.t.weg?.(); }
  G.gevallen = G.gevallen.filter(v => v.zaagt ? !v.af && v.d < 40 : v.d < 3);
  // wat de bewoners ruimen voor een veld of een bouwwerk: struiken uittrekken, bomen vellen, gras weg
  for (const pr of s.projecten) if (!pr.geruimd && pr.fase !== 'uitzetten' && !BW.PLAN[pr.soort]?.win && pr.soort !== 'bosrust' && I.ruim) { pr.geruimd = true; const cel = pr.cellen?.length ? pr.cellen : [pr.werf]; try { I.ruim(cel, { naar: s.c, helpers: Math.min(4, handen), stronken: !BW.PLAN[pr.soort]?.land || pr.soort !== 'weide' }); } catch (e) { console.warn('ruim', e); } }
  for (const [cel, m] of bezig) {
    const n = SP.winTeller(s, cel);
    if (m === 'hout') { // elke dag met houtvervoer valt er een boom in de buurt
      const bomen = (I.bomenBij(cel, 5) || []).filter(t => { const c = cellAt(t.x, t.z); return c < 0 || s.cellen.get(c) !== 'gespaard'; });   // gespaard bos blijft staan
      if (bomen.length) { const t = I.vel(bomen[n % bomen.length]); if (t) G.gevallen.push({ t, d: 0, naar: cel }); }
      if (bomen.length <= 1) { SP.winOp(s, cel, 'hout'); verhuisWin('houthakker', cel, 'Rond de houthakkersplek zijn de bomen op; hier groeit het langzaam terug.'); cue('herstel', { sterkte: .4, cel }); }
    } else if (m === 'leem') { hakLog('leem' + cel, [cel], { voortgang: Math.min(1, n / SP.UIT.leem), diepte: 1 }); }
  }
  // een groeve die de bewoners zelf openen: zichtbaar, en ze groeit dag na dag (vroeger stond ze alleen in de cijfers)
  for (const [cel, u] of s.cellen) if (u === 'groeve') { G.groeve ||= {}; const g = G.groeve[cel] ||= { d: 0 };
    if (!g.d) { melding('De bewoners openen een groeve in de rotsen. Daar komen later de groevewerker en de steenkapper.'); advies('groeve', 'We hakken blokken uit de rots. Tik hier om de groeve te zien.', cel); }
    g.d++; hakLog('groeve' + cel, [cel], { voortgang: Math.min(1, g.d / 60), diepte: 2 }); }
  // effenen voor een huis of een groot gebouw, in twee dagen, voor er gebouwd wordt
  for (const pr of s.projecten) if (EFFEN.has(pr.soort) && pr.fase !== 'uitzetten' && !(pr.effen >= 1)) { pr.effen = Math.min(1, (pr.effen || 0) + .5); effenLog('e' + pr.id, [pr.werf], { voortgang: pr.effen }); if (pr.effen >= 1) setTimeout(() => I.klaar?.('e' + pr.id), 4000); }
}
/* een uitgeputte winplaats: de bewoners trekken zelf verder naar de dichtste goede plek (geen klusje voor de speler) */
function verhuisWin(soort, oud, zin) { const s = G.s, mat = BW.WIN[soort].geeft[0];
  if ([...s.win].some(([c, g]) => c !== oud && g.includes(mat))) { melding(zin); return; } // er is nog een andere plek
  const b = SP.dichtstePlek(s, soort, { ontdekt: G.ontdekt, ruines: G.ruines.map(r => r.cel), bomenBij: B.ingreep?.bomenBij }, oud);
  if (b < 0) { melding(zin + ' De bewoners vinden in de buurt geen nieuwe plek. Stuur verkenners of kies zelf.'); return; }
  const r = BW.plan(s, soort, [b], { toch: true, zelf: true }); if (!r.ok) { melding(zin); return; }
  tekenWerven(s); melding(zin + ` De bewoners trekken zelf verder, ${Math.round(s.reis.d[b] / 2)} stappen van het dorp.`); advies('verhuis-' + soort, 'Onze werkplek was op: we zijn verder getrokken. Tik om te kijken.', b); }
// wat de bewoners in het land hakken en effenen, onthouden we om het na het laden terug te zetten
function hakLog(id, cellen, opt) { (G.hakLog ||= {})[id] = [cellen, opt]; B.ingreep?.hak?.(id, cellen, opt); }
function effenLog(id, cellen, opt) { (G.effenLog ||= {})[id] = [cellen, opt]; B.ingreep?.effen?.(id, cellen, opt); }
const EFFEN = new Set(['huis', 'graanschuur', 'kalkoven', 'kapel', 'plein', 'stortbak']);
/* ---------- bouwplaatsen: de wereld tekent wat ze kent (met eigen werkers), werf.js de rest ---------- */
const BP = B.bouwplaats ? new Set(['hut', 'huis', 'veldmuur', 'omheining', 'put', 'terras', 'graanschuur', 'stortbak', 'kalkoven', 'uitkijk', 'brug', 'windmolen', 'haag']) : null;
const MAT_BP = { raapsteen: 'steen', steen: 'steen', leem: 'leem', hout: 'hout', takken: 'takken', zand: 'zand', kalk: 'kalk', riet: 'takken' };
const LIJN = new Set(['veldmuur', 'omheining', 'terras', 'brug', 'haag']);
/* tenten in het dorp: zolang een gezin geen hut heeft, woont het in een tent naast de bouwplaats (wereld: bouwplaats soort 'tent') */
function woonTenten(s) { const o = []; if (G.fase !== 'spel') return o;
  for (const pr of s.projecten) { if (pr.soort !== 'hut' || pr.fase === 'klaar' || pr.later) continue;
    const c = W.nb[pr.werf].find(j => !s.projecten.some(q => q.werf === j || q.cellen.includes(j)) && W.kind[j] !== K.ZEE && W.kind[j] !== K.RIVIER) ?? pr.werf;
    o.push({ id: 'tent' + pr.id, soort: 'tent', cel: c, hoek: pr.id * 1.7 % 6.28, voortgang: 1, fase: 'klaar' }); }
  return o; }
function tekenWerven(s) {
  werf.update(s, BP);
  if (!BP) return;
  const lijst = [];
  for (const pr of s.projecten) { const soortB = pr.molen === 'wind' ? 'windmolen' : pr.soort; if (!BP.has(soortB)) continue;
    const f = Math.min(1, pr.gedaan / pr.arbeid), materiaal = {};
    for (const [m, n] of Object.entries(pr.nodig)) { const k = MAT_BP[m]; if (!k || !n) continue; materiaal[k] = Math.max(materiaal[k] || 0, Math.max(0, pr.aanwezig[m] / n - f)); }
    if (pr.soort === 'hut' && materiaal.takken != null) materiaal.riet = materiaal.takken;
    const lijn = BW.KU.PLAN_LIJN[pr.soort], o = { id: pr.id, soort: soortB, kunde: +BW.KU.kunde(s, lijn).toFixed(2), richting: s.kunde?.keuze?.[lijn] || null, fase: pr.fase, voortgang: pr.fase === 'klaar' ? 1 : f, materiaal, wacht: pr.wacht ? MAT_BP[pr.wacht.mat] || pr.wacht.mat : null };
    if (LIJN.has(pr.soort)) o.cellen = pr.cellen; else { o.cel = pr.werf; o.hoek = pr.hoek ?? (pr.id * 1.3) % (Math.PI / 3); if (pr.cellen.length > 1) o.cellen = pr.cellen; }
    if (BW.PLAN[pr.soort].stadia) o.stadium = BW.stadium(pr); if (pr.ruine != null) o.ruine = pr.ruine; if (pr.soort === 'huis' || pr.soort === 'hut') { if (pr.fase === 'klaar' && !pr.vast) pr.vast = { lagenMax: pr.soort === 'huis' ? SP.lagenMax(s, pr.werf) : 1 };   // een af huis houdt zijn regels: bijgestelde regels verschuiven het niet
      o.zone = SP.zone(s, pr.werf); /* de zone schuift mee met het dorp */ { const gz = GZ.vanHuis(s, pr); if (gz) o.huishouden = gz; if (pr.wit) { o.wit = +pr.wit.toFixed(2); o.witOud = +Math.min(1, (s.jaar - (pr.gewit ?? s.jaar)) / 3).toFixed(2); } } if (pr.soort === 'huis') { { const up = UP.lijst(pr); if (up.length) o.upgrades = up; if (up.includes('rietmat') || up.includes('zonnedoek')) { o.zomer = KL.zesde(KL.jdag(s)) >= 3; o.zonnedak = up.includes('zonnedoek') ? 'doek' : 'riet'; } } o.kamers = pr.kamers ?? 2; if (pr.aanbouw?.length) o.aanbouw = pr.aanbouw.map(a => ({ soort: a.soort, jaar: a.jaar, cel: a.cel, klein: a.klein || false, instant: !!(a.verplaatst != null || a.klein) })); o.erf = SP.erf(s, pr); o.lagenMax = pr.vast?.lagenMax ?? SP.lagenMax(s, pr.werf); o.lagen = Math.min(o.lagenMax, pr.lagen || 1); } } if (pr.buren?.length) o.buren = pr.buren; if (pr.bovenOp != null) o.bovenOp = pr.bovenOp; if (pr.soort === 'haag') { o.groei = +E.haagGroei(s, pr).toFixed(2); o.jaar = pr.af?.jaar ?? pr.gestart?.jaar ?? s.jaar; o.nu = s.jaar; } if (pr.riet) { o.bouw = 'riet'; o.rietOud = +Math.min(1, (s.jaar - (pr.af?.jaar ?? s.jaar)) / BW.RIET_SLIJT).toFixed(2); } if (pr.molen) o.molen = pr.molen; if (pr.dakvorm) { o.dakvorm = pr.dakvorm; o.dak = pr.dak; o.gewelf = pr.dakvorm === 'gewelf'; } if (pr.bouw && pr.soort !== 'brug') o.bouw = pr.bouw; if (pr.schouw) o.schouw = pr.schouw; if (pr.deurKleur) o.deurKleur = pr.deurKleur; o.rang = DB.rang(pr.soort); if (DB.dorp(s).hellingdorp) o.hellingdorp = true; if (pr.afwerking) o.afwerking = pr.afwerking; if (pr.schikking) o.schikking = pr.schikking; if (pr.neven) o.neven = pr.neven; if (pr.treffer) { o.soort = 'treffer'; o.treffer = pr.treffer; if (o.cel != null) o.hoek = SP.uitzicht(s, pr.werf).hoek; }   // voorkant naar het dal of het water
    if (pr.wit && pr.soort !== 'huis' && pr.soort !== 'hut' && pr.soort !== 'uitkijk') { o.wit = 1; o.witOud = +Math.min(1, (s.jaar - (pr.gewit ?? s.jaar)) / 3).toFixed(2); }
    if (pr.soort === 'hut') { o.bouw = 'houtskelet'; o.dak = 'riet'; }
    if (pr.soort === 'brug') { pr.bouw ??= s.ambacht.steenkapper && (s.voorraad.kalk || 0) >= 2 ? 'steen' : 'hout'; o.over = 'kloof'; o.dek = pr.dek; o.bouw = pr.bouw; }
    if (pr.soort === 'uitkijk') { o.hoek = SP.uitzicht(s, pr.werf).hoek; o.wit = (s.gebouwen.kalkoven || (s.voorraad.kalk || 0) >= 2) && pr.id % 3 ? 1 : 0; if (!o.cellen) o.cellen = pr.cellen; }   // borstwering gewit als er kalk is (niet elk terras)   // hout en leem met een rieten dak
    lijst.push(o); }
  lijst.push(...woonTenten(s));
  for (const v of s.verbindingen || []) if (SP.verbindOk(s, v)) lijst.push({ id: v.id, soort: 'tuinmuur', tussen: v.tussen, fase: 'klaar', voortgang: 1 });   // tuinmuren tussen buren, door de bewoners
  B.bouwplaats.thema?.(DB.thema(s, W.geo?.[s.c] ?? 0, SEED));
  B.bouwplaats.zet(lijst);
}
/* ---------- lopers: wat de bewoners vandaag doen ---------- */
const LAST = { raapsteen: 'steen', steen: 'steen', hout: 'hout', takken: 'hout', zand: 'zand', leem: 'klei', kalk: 'zand', riet: 'hout' };
function loopNet() { const s = G.s; BEZET.clear(); for (const pr of s.projecten) if (BW.PLAN[pr.soort]?.vast && !BW.PLAN[pr.soort]?.land) for (const c of pr.cellen || [pr.werf]) BEZET.add(c); for (const c of s.huisCellen || []) BEZET.add(c); G.loop = loopveld(s.c, 250, s.W); }
function route(van, naar) { if (!G.loop) loopNet(); const pv = G.loop.prev; const a = WG.pad(pv, van).reverse(), b = WG.pad(pv, naar); if (a[a.length - 1] !== G.s.c) return null; return [...a, ...b.slice(1)].slice(0, 90); }
/* uiterlijk per figuur (wereld figuur.js): rol, leeftijd, man/vrouw, bouw; vast per id zodat iemand er morgen hetzelfde uitziet */
function wie(rol, id, opt = {}) { let h = 7; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 1000003; const r = k => ((h * (k * 2654435761 % 97 + 13)) % 1000) / 1000;
  return { rol, leeftijd: opt.leeftijd ?? Math.round(rol === 'kind' ? 5 + r(1) * 8 : rol === 'oudste' ? 60 + r(1) * 15 : 17 + r(1) * 38), vrouw: opt.vrouw ?? (r(2) < (rol === 'houthakker' || rol === 'steenraper' ? .25 : .5) ? 1 : 0), bouw: +r(3).toFixed(2) }; }
const DRAAGROL = { hout: 'houthakker', takken: 'houthakker', leem: 'leemsteker', raapsteen: 'steenraper' };
function lopers(hand, nieuw = []) {
  const s = G.s, lijst = [], tel = new Map();
  // wie vandaag een veld aanlegt: twee mensen en soms een ezel met ploeg
  nieuw.forEach((c, k) => { const rt = route(s.c, c), nb = W.nb[c].filter(j => W.kind[j] !== K.ZEE); if (rt) lijst.push({ id: 'aanleg' + k, soort: 'mens', wie: wie('boer', 'aanleg' + k), route: rt, snelheid: 1.1 }); lijst.push({ id: 'ploeg' + k, soort: k % 2 ? 'mens' : 'ezel', route: [c, nb[0] ?? c, nb[3] ?? c], heenEnTerug: true, snelheid: .35 }); });
  if (G.feest > 0) { const rk = s.pleinVrij?.length ? s.pleinVrij : [s.c, ...W.nb[s.c]]; for (let k = 0; k < 12; k++) lijst.push({ id: 'feest' + k, soort: 'mens', wie: wie(k % 4 === 3 ? 'kind' : k === 5 ? 'oudste' : 'boer', 'feest' + k), route: [rk[k % rk.length], rk[(k + 3) % rk.length], rk[(k + 1) % rk.length]], heenEnTerug: true, snelheid: .5 + (k % 3) * .2, kleur: ['#b5462f', '#2f6db5', '#d8a32a', '#3f8a4a'][k % 4] }); G.feest--; }
  for (const h of hand) {
    if (h.wie === 'drager' || h.wie === 'ezel') {
      const key = `${h.project}|${h.last}|${h.van}`, n = tel.get(key) || 0; if (n >= 3) continue; tel.set(key, n + 1);
      const rt = route(h.van, h.naar); if (!rt || rt.length < 2) continue;
      lijst.push({ id: 'd' + key + '#' + n, soort: h.wie === 'ezel' && n === 0 ? 'ezel' : 'mens', wie: wie(n === 0 && DRAAGROL[h.last] ? DRAAGROL[h.last] : 'drager', 'd' + key + '#' + n), route: rt, last: LAST[h.last] || 'steen', heenEnTerug: true, snelheid: .9 + n * .15 });
    } else if (h.wie === 'bouwer') {
      if (BP?.has(s.projecten.find(p => p.id === h.project)?.soort)) continue;
      const nb = W.nb[h.cel].filter(j => W.kind[j] !== K.ZEE);
      for (let k = 0; k < Math.min(3, h.n); k++) lijst.push({ id: `b${h.project}#${k}`, soort: 'mens', wie: wie(s.ambacht?.stapelaar && k === 0 ? 'stapelaar' : 'bouwer', `b${h.project}#${k}`), route: [h.cel, nb[k % nb.length] ?? h.cel], heenEnTerug: true, snelheid: .25 });
    } else if (h.wie === 'uitzetter' && h.cellen.length) lijst.push({ id: `u${h.project}`, soort: 'mens', wie: wie('uitzetter', `u${h.project}`), route: h.cellen.length > 1 ? h.cellen : [h.cellen[0], W.nb[h.cellen[0]][0]], heenEnTerug: true, snelheid: .5 });
  }
  // op de winplaatsen waar vandaag materiaal vandaan kwam: iemand hakt of graaft
  const bezig = new Map(); for (const h of hand) if ((h.wie === 'drager' || h.wie === 'ezel') && s.win?.has(h.van)) bezig.set(h.van, h.last);
  for (const [c, m] of bezig) { const [x, , z] = B.celXYZ(c); for (let k = 0; k < (m === 'hout' ? 2 : 1); k++) lijst.push({ id: 'win' + c + '#' + k, soort: 'mens', wie: wie(DRAAGROL[m] || 'drager', 'win' + c + '#' + k), route: [c], werk: { x: x + (k ? -1.1 : .9), z: z + (k ? .6 : -.4), hoek: k * 2.4, soort: m === 'hout' ? 'hakken' : m === 'takken' ? 'vlechten' : m === 'raapsteen' ? 'rapen' : k ? 'kneden' : 'graven', metKind: !k && s.mensen > 14 && (c + G.dag) % 3 === 0 ? 1 : 0 } }); }
  // het gewone leven: een paar mensen naar de akkers en de bron
  const velden = [...s.cellen].filter(([, u]) => u === 'akker' || u === 'tuin' || u === 'weide').map(([i]) => i);
  for (let k = 0; k < Math.min(4, velden.length); k++) { const v = velden[(k * 7 + G.dag) % velden.length], rt = route(s.c, v); if (rt) lijst.push({ id: 'v' + k, soort: 'mens', wie: wie(k === 3 && s.mensen > 15 ? 'herder' : 'boer', 'v' + k), route: rt, heenEnTerug: true, last: s.seizoen === 3 && k % 2 ? 'graan' : undefined }); }
  if (s.bron.cel >= 0 && !s.gebouwen.put) { const rt = route(s.c, s.bron.cel); if (rt) lijst.push({ id: 'water', soort: 'mens', wie: wie('boer', 'water', { vrouw: 1 }), route: rt, heenEnTerug: true, last: 'water' }); }
  if (s.wilWeg > .5) { const kade = [landing, ...W.nb[landing]].filter(i => W.kind[i] !== K.ZEE); for (let k = 0; k < Math.min(8, Math.round(s.wilWeg)); k++) { const c = kade[k % kade.length], [x, , z] = B.celXYZ(c); lijst.push({ id: 'kade' + k, soort: 'mens', wie: wie(k % 4 === 3 ? 'kind' : 'boer', 'kade' + k), route: [c], last: k % 3 ? 'bagage' : undefined, werk: { x: x + Math.cos(k * 2.1) * 1.2, z: z + Math.sin(k * 2.1) * 1.2, hoek: k * 1.7, soort: k % 2 ? 'zitten' : 'wachten' } }); } }
  // de handelaars van het schip: een kraam aan de kade, een loopt door het dorp, een zoekt de ambachtslui op (winplaatsen)
  if (s.handel) { const wp = [...(s.win?.keys() || [])]; s.handel.lijst.forEach((h, k) => { const van = landing, naar = h.waar === 'kade' ? W.nb[landing].find(i => W.kind[i] !== K.ZEE) ?? landing : h.waar === 'dorp' ? s.c : (wp[k % Math.max(1, wp.length)] ?? s.c); const rt = route(van, naar) || [van, naar];
    lijst.push({ id: 'handel' + k, soort: 'mens', wie: wie('handelaar', 'handel' + k), route: rt, heenEnTerug: true, snelheid: .5, last: k % 2 ? 'kist' : 'baal', kleur: h.kleur }); if (k < 2) lijst.push({ id: 'handelEzel' + k, soort: 'ezel', route: rt, heenEnTerug: true, snelheid: .45, last: 'baal' }); }); }
  for (const pr of s.projecten) { const Wk = WP.WERK[pr.soort]; if (!Wk || pr.fase !== 'klaar' || !Wk.seizoen.includes(s.seizoen)) continue; const [x, , z] = B.celXYZ(pr.werf); lijst.push({ id: 'meester' + pr.id, soort: 'mens', wie: wie('bouwer', 'meester' + pr.id), route: [pr.werf], werk: { x: x + .9, z: z - .4, hoek: pr.id, soort: pr.soort === 'meiler' ? 'hakken' : 'rapen' } }); }
  if (s.grotTocht) { const g = GROTTEN.find(x => x.id === s.grotTocht.id), rt = g && route(s.c, g.voor); if (rt) for (let k = 0; k < 2; k++) lijst.push({ id: 'grot' + k, soort: 'mens', wie: wie('verkenner', 'grot' + k), route: rt, heenEnTerug: true, snelheid: .8 }); }
  if (s.burcht?.fase === 'onderweg') { const p = burchtCel(), rt = p >= 0 && route(s.c, p); if (rt) for (let k = 0; k < 2; k++) lijst.push({ id: 'burcht' + k, soort: 'mens', wie: wie(k ? 'oudste' : 'boer', 'burcht' + k), route: rt, heenEnTerug: true, snelheid: .7 + k * .1, last: k ? undefined : 'bagage' }); }
  if (G.vertrek?.dagen > 0) { const rt = route(s.c, landing); if (rt) for (let k = 0; k < Math.min(6, G.vertrek.n); k++) lijst.push({ id: 'vertrek' + k, soort: 'mens', wie: wie(k === 2 ? 'kind' : 'boer', 'vertrek' + k), route: rt, last: k % 2 ? 'bagage' : undefined, snelheid: .8 + k * .07 }); G.vertrek.dagen--; }
  slijt(lijst); ontdekLangs(lijst);
  for (const l of lijst) { let h = 7; for (const ch of String(l.id)) h = (h * 31 + ch.charCodeAt(0)) % 1000003; l.id = h; }
  let stem = .6; try { stem = E.welzijn(s).totaal; } catch {} G.stem = Math.max(0, Math.min(1, stem - ((s.honger || 0) + (s.dorst || 0)) * 2)); G.dorpLopers = lijst;
  B.lopers.zet([...lijst, ...hashIds(vkLopers())], { stemming: G.stem });
}


/* ---------- tekens boven problemen: aard (pictogram) en urgentie (kleur). Hoogstens 3 tegelijk. Tik voor uitleg. ---------- */
const TEKENKLEUR = ['#e9c46a', '#f4a261', '#d1495b'];
const tekenTex = new Map();
function tekenTextuur(aard, urg) {
  const key = aard + urg; if (tekenTex.has(key)) return tekenTex.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.arc(66, 68, 50, 0, 7); x.fill();
  x.fillStyle = TEKENKLEUR[urg - 1]; x.beginPath(); x.arc(64, 62, 50, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#fffaf0'; x.stroke();
  x.fillStyle = x.strokeStyle = '#3b2f2a'; x.lineWidth = 7; x.lineCap = x.lineJoin = 'round';
  const P = () => x.beginPath();
  if (aard === 'water') { P(); x.moveTo(64, 28); x.bezierCurveTo(88, 60, 90, 70, 88, 76); x.arc(64, 76, 24, 0, Math.PI); x.bezierCurveTo(38, 70, 40, 60, 64, 28); x.fill(); }
  else if (aard === 'eten') { P(); x.moveTo(64, 96); x.lineTo(64, 34); x.stroke(); for (let k = 0; k < 4; k++) { const y = 40 + k * 13; x.beginPath(); x.ellipse(54, y + 4, 6, 11, -.6, 0, 7); x.fill(); x.beginPath(); x.ellipse(74, y + 4, 6, 11, .6, 0, 7); x.fill(); } }
  else if (aard === 'hout') { P(); x.moveTo(64, 26); x.bezierCurveTo(92, 56, 90, 96, 64, 96); x.bezierCurveTo(38, 96, 36, 64, 52, 50); x.bezierCurveTo(54, 64, 60, 66, 62, 60); x.bezierCurveTo(56, 46, 60, 36, 64, 26); x.fill(); }
  else if (aard === 'bouw') { for (const [bx, by] of [[36, 72], [66, 72], [50, 46]]) x.fillRect(bx, by, 26, 20); }
  else if (aard === 'plaats') { P(); x.moveTo(34, 60); x.lineTo(64, 34); x.lineTo(94, 60); x.stroke(); x.fillRect(44, 60, 40, 32); }
  else if (aard === 'vertrek') { P(); x.moveTo(30, 80); x.lineTo(98, 80); x.lineTo(86, 94); x.lineTo(42, 94); x.closePath(); x.fill(); P(); x.moveTo(66, 30); x.lineTo(66, 76); x.lineTo(90, 76); x.closePath(); x.fill(); x.fillRect(62, 28, 5, 52); }
  else { x.font = 'bold 76px sans-serif'; x.textAlign = 'center'; x.fillText('!', 64, 90); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tekenTex.set(key, tx); return tx;
}
const tekenGroep = new THREE.Group(); tekenGroep.name = 'tekens'; B.scene.add(tekenGroep);
G.tekens = [];
/* de plantengroei van de wereld, één stap per lente: niets schiet op in velden, huizen en paden; kudden grazen de weide kort */
/* boomgaard en gevelvijgen in beeld (wereld: B.boomgaard, B.vijg in bouwplaats.js). De wereld bewaart ze niet: na herstel zetten we ze opnieuw.
   Elke lente groeien de bomen een stap: leeftijd 0..1 = jaren tot volgroeid. Zonder die API: gewone jonge bomen via B.groei.plant. */
const gaardZicht = new Map();
function gaardLeeftijd(s, pr) { const c0 = pr.cellen.find(c => s.cellen.get(c) === pr.boom); if (c0 == null) return null; const st = GA.stand(s, c0); return Math.min(1, st.jaren / st.vol); }
function plantGaard(s, pr) {
  const G0 = GA.GAARD[pr.boom], cellen = pr.cellen.filter(c => s.cellen.get(c) === pr.boom); if (!cellen.length) return;
  try { if (B.boomgaard?.zet) { B.boomgaard.zet('g' + pr.id, { cellen, soort: G0.wereld, leeftijd: 0 }); gaardZicht.set(pr.id, 0); return; }
    for (const c of cellen) B.groei?.plant?.(c, G0.wereld, 2); } catch (e) { console.warn('boomgaard', e); }
}
function gaardBeeldJaar(s, alles = false) {
  try {
    if (B.boomgaard?.zet) for (const pr of s.projecten) { if (!pr.boom || pr.fase !== 'klaar') continue; const L = gaardLeeftijd(s, pr); if (L == null) continue;
      const was = gaardZicht.get(pr.id); if (!alles && was != null && Math.abs(L - was) < .04) continue; gaardZicht.set(pr.id, L);
      B.boomgaard.zet('g' + pr.id, { cellen: pr.cellen.filter(c => s.cellen.get(c) === pr.boom), soort: GA.GAARD[pr.boom].wereld, leeftijd: L }); }
    if (B.vijg?.zet) for (const [c, j] of Object.entries(s.vijgen || {})) { const pr = s.projecten.find(q => q.soort === 'huis' && q.werf === +c);
      B.vijg.zet('v' + c, { huis: pr ? pr.id : undefined, cel: +c, leeftijd: Math.min(1, (s.jaar - j + .5) / 8), kant: pr && pr.id % 2 ? 'links' : 'rechts' }); }
  } catch (e) { console.warn('boomgaard', e); }
}
window.KS.gaardBeeld = () => gaardBeeldJaar(G.s, true);
window.KS.gaard = () => [...G.s.cellen].filter(([, u]) => GA.isGaard(u)).map(([i]) => GA.stand(G.s, i));
function plantengroei(s) { const Gr = B.groei; if (!Gr?.jaar) return;
  const blok = new Uint8Array(W.N), graas = new Float32Array(W.N);
  for (const [i, u] of s.cellen) { if (u === 'weide') { graas[i] = Math.max(graas[i], .9); for (const j of W.nb[i]) graas[j] = Math.max(graas[j], .4); } else if (u !== 'bos' && u !== 'jacht' && u !== 'gespaard') blok[i] = 1; }
  for (let i = 0; i < W.N; i++) if (VAST.has(W.kind[i]) || s.W.weg[i] > 0 || BEZET?.has?.(i)) blok[i] = 1;
  for (const pr of s.projecten) if (pr.soort !== 'bosrust') for (const c of pr.cellen || []) blok[c] = 1;
  const gespaard = [...s.cellen].filter(([, u]) => u === 'gespaard').map(([i]) => i);
  try { Gr.blok(blok); if (gespaard.length) Gr.bescherm?.(gespaard, true); Gr.jaar({ regen: s.groeiRegen ?? 1, begrazing: graas }); } catch (e) { console.warn('groei', e); } }
/* werk dat lang stilligt: het teken wordt dringender en een bewoner zegt een keer wat er ontbreekt */
function wachtWerk(s) { for (const pr of s.projecten) { if (pr.fase === 'klaar') continue; pr.wd = pr.wacht ? (pr.wd || 0) + 1 : 0;
  if (pr.wd === 8) advies('wacht-' + (pr.wacht.mat || pr.soort), `${BW.PLAN[pr.soort]?.naam || pr.soort} ligt stil. ${pr.wacht.waarom}`, pr.werf); } }
function problemen(s) {
  const o = [], hw = [...(s.win || [])].find(([, g]) => g.includes('hout'))?.[0];
  if ((s.dorst || 0) > .02) o.push({ aard: 'water', urg: s.dorst > .1 ? 3 : 2, cel: s.bron.cel >= 0 ? s.bron.cel : s.c, titel: 'Er is te weinig water', tekst: 'In de zomer was er niet genoeg water voor iedereen. Een put of een stortbak helpt, of een plek dichter bij een zekere bron.' });
  else if (!E.waterOk(s)) o.push({ aard: 'water', urg: 1, cel: s.bron.cel >= 0 ? s.bron.cel : s.c, titel: 'Water wordt krap', tekst: 'Er komen mensen bij, maar de bron geeft in de zomer niet meer water. Denk aan een put of een stortbak.' });
  if ((s.honger || 0) > .02) o.push({ aard: 'eten', urg: s.honger > .1 ? 3 : 2, cel: [...s.cellen].find(([, u]) => u === 'akker')?.[0] ?? s.c, titel: 'Er is honger', tekst: 'De voorraad raakte op. Meer akkers, een moestuin of een graanschuur helpen het dorp door de winter.' });
  else if (s.seizoen <= 1 && (s.voorraad.graan || 0) < s.mensen * .3) o.push({ aard: 'eten', urg: 1, cel: [...s.cellen].find(([, u]) => u === 'akker')?.[0] ?? s.c, titel: 'De voorraad is klein', tekst: 'Er ligt weinig graan voor de winter. Volgend jaar meer akkers?' });
  if ((s.koud || 0) > .1) o.push({ aard: 'hout', urg: s.koud > .3 ? 3 : 2, cel: hw ?? s.c, titel: 'Het was koud', tekst: 'Er was niet genoeg brandhout voor de winter. Een houthakker dichtbij het bos helpt.' });
  if (s.wilWeg > .5) o.push({ aard: 'vertrek', urg: 2, cel: landing, titel: 'Mensen willen vertrekken', tekst: `${Math.round(s.wilWeg)} ${Math.round(s.wilWeg) === 1 ? 'bewoner wacht' : 'bewoners wachten'} aan de kade op het schip van de lente. Gaat het tegen dan beter, dan blijft een deel.` });
  { const w = (G.gevallen || []).find(v => v.wacht > 1); if (w) o.push({ aard: 'handen', urg: 1, cel: w.naar, titel: 'Te weinig handen', tekst: 'Een grote boom ligt klaar om weg te dragen, maar er zijn te weinig mensen vrij voor elk stuk. Als het dorp groeit, lukt het wel.' }); }
  if (s.huizen * s.p.huis.plaats < s.mensen) o.push({ aard: 'plaats', urg: 1, cel: s.c, titel: 'Te weinig plaats', tekst: 'Er wonen meer mensen dan de huizen kunnen bergen. Bouw hutten of huizen.' });
  for (const pr of s.projecten) if (pr.wacht && pr.fase !== 'klaar') { o.push({ aard: 'bouw', urg: pr.wd > 30 ? 3 : pr.wd > 10 ? 2 : 1, cel: pr.werf, titel: `${BW.PLAN[pr.soort]?.naam || pr.soort} wacht`, tekst: pr.wacht.waarom }); }
  return o.sort((a, b) => b.urg - a.urg).slice(0, 3);
}
function toonTekens() {
  const s = G.s; if (!s) return; G.tekens = problemen(s);
  while (tekenGroep.children.length) { const o = tekenGroep.children[0]; o.material?.dispose(); tekenGroep.remove(o); }
  for (const t of G.tekens) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tekenTextuur(t.aard, t.urg), depthTest: false, transparent: true })); const [x, y, z] = B.celXYZ(t.cel); sp.position.set(x, y + 6, z); sp.userData.y = y + 6; sp.scale.setScalar(2 + t.urg * .25); sp.renderOrder = 999; tekenGroep.add(sp); }
}
function tekenStap() { const n = performance.now() / 600; tekenGroep.children.forEach((sp, k) => { sp.position.y = sp.userData.y + Math.sin(n + k) * .25; }); }
window.KS.tekens = () => (toonTekens(), G.tekens.map(t => [t.aard, t.urg, t.titel]));

/* ---------- de wens van de bewoners (hoogstens één kaart tegelijk) ---------- */
const WENS_KIND = { water: 'Wij willen water dichtbij, ook in de zomer.', voorraad: 'Wij willen een volle schuur voor slechte jaren.', rust: 'Wij werken te hard. Kan het werk lichter?', samen: 'Wij willen een plek om samen te komen.', verbonden: 'Wij willen een betere weg naar de haven.', warmte: 'Wij hadden het koud deze winter.', werk: 'Wij willen iets maken om te verkopen.', aanzien: 'Laat zien dat wij een echte stad zijn.', wonen: 'Wij hebben meer huizen nodig.' };
function toonWens() {
  const s = G.s, w = s.wensen.find(x => Object.values(BW.PLAN).some(P => P.wens === x)) || s.wensen[0]; if (!w) return;
  const best = E.WENS[w]?.projecten || [], opties = Object.entries(BW.PLAN).filter(([, P]) => P.wens === w).sort(([a, A], [b, B2]) => (best.includes(B2.eco || b) ? 1 : 0) - (best.includes(A.eco || a) ? 1 : 0));   // wat het meest helpt eerst
  kaart(`<div class="tag">DE BEWONERS VRAGEN</div><h2>${WENS_KIND[w] || E.WENS[w]?.tekst}</h2>${opties.length ? '<p>Wat zullen we bouwen? Jij kiest waar en hoe groot.</p><div class="lijst">' + opties.map(([k, P]) => optieHtml(k, P, best.includes(P.eco || k) ? 'best' : 'wens')).join('') + '</div>' : '<p>Daar kunnen we nu nog niets voor bouwen.</p>'}<div class="rij"><button class="knop licht" id="later">Later</button></div>`, 'zij');
  G.wensKaart = w; bindOpties(); $('later').onclick = () => { G.wensKaart = null; sluitKaart(); };
}

/* ---------- plannen ---------- */
const MATNAAM = { raapsteen: 'raapsteen', steen: 'groevesteen', hout: 'hout', takken: 'takken', zand: 'zand', leem: 'leem', kalk: 'kalk', riet: 'riet' };
function optieHtml(k, P, gevraagd) {
  const ok = !P.ambacht || G.s.ambacht[P.ambacht], mats = Object.keys({ ...(P.per || {}), ...(P.vast || {}) }).map(m => MATNAAM[m]).join(', ');
  const wens = gevraagd ? gevraagd === 'best' : G.s.wensen.includes(P.wens), tag = gevraagd ? 'HELPT HET MEEST' : 'GEVRAAGD';   // op de wenskaart is alles gevraagd: daar toont de tag wat het meest helpt
  return `<button class="optie${wens ? ' gevraagd' : ''}" data-plan="${k}" ${ok ? '' : 'disabled'}><span><b>${P.naam}</b><small>${P.per ? 'Teken de lijn of de vlakken' : 'Kies de plek'}${mats ? ' · ' + mats : ''}${ok ? '' : ` · eerst een ${BW.AMBACHT[P.ambacht].naam.toLowerCase()} nodig`}</small></span>${wens ? `<span class="tag">${tag}</span>` : ''}</button>`;
}
function bindOpties() { document.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => startPlaatsen(b.dataset.plan)); }
$('plannen').onclick = () => {
  if (G.fase === 'kamp') { kampKaart(); return; }
  if (G.plaatsen) return;
  kaart(`<h2>Wat wil je plannen?</h2><p>Plannen gaat meteen. Bouwen doen de bewoners, en dat duurt even.</p><div class="lijst">${Object.entries(BW.PLAN).filter(([k, P]) => (k !== 'burchtpuin' || burchtKan()) && (!P.ontdek || G.s.ontdekking?.[P.ontdek] != null) && (!P.werk || G.s.ambacht[P.ambacht])).map(([k, P]) => optieHtml(k, P)).join('')}</div><div class="rij">${G.ritme === 'voorbereiden' && G.verkenners.length < 2 ? '<button class="knop licht" id="pverken">⚑ Verkenners uitsturen</button>' : ''}<button class="knop licht" id="sluit">Sluiten</button></div>`, 'zij');
  if ($('pverken')) $('pverken').onclick = () => startVerkennen();
  bindOpties(); $('sluit').onclick = sluitKaart;
};
const markers = new THREE.Group(); B.scene.add(markers);
const markGeo = new THREE.CylinderGeometry(1.5, 1.5, .15, 6), markOk = new THREE.MeshBasicMaterial({ color: '#2fd0c0', transparent: true, opacity: .55, depthWrite: false }), markNee = new THREE.MeshBasicMaterial({ color: '#e0604a', transparent: true, opacity: .5, depthWrite: false });
const WINNEE = SP.WINNEE, LANDNEE = SP.LANDNEE;
const MUURRUINE = new Set(['muren', 'half', 'grond', 'toren', 'kapel', 'muurlijn']);   // waar een huis op verder kan bouwen (geen terras, dorsvloer of stortbak)
function geldig(soort, i) { return SP.plekFout(G.s, soort, i, { ontdekt: G.ontdekt, ruines: G.ruines.map(r => r.cel), start: !!G.plaatsen?.start, onteigen: !!G.plaatsen?.onteigen, bomenBij: B.ingreep?.bomenBij, poort: burchtCel(), ruinesKlein: G.ruines.filter(r => r.gevonden && MUURRUINE.has(r.soort)).map(r => r.cel) }); }
const kanGeo = new THREE.RingGeometry(CELL * .3, CELL * .4, 24).rotateX(-Math.PI / 2), kanMat = new THREE.MeshBasicMaterial({ color: '#5fd07a', transparent: true, opacity: .8, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
const ringMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthTest: false });
function bereikRing(cel, kleur) { const pts = [], [x, y, z] = B.celXYZ(cel); for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2, px = x + Math.cos(a) * BW.BEREIK, pz = z + Math.sin(a) * BW.BEREIK, c = cellAt(px, pz); pts.push(new THREE.Vector3(px, (c >= 0 ? B.celXYZ(c)[1] : y) + 1.5, pz)); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), kleur ? new THREE.LineBasicMaterial({ color: kleur, transparent: true, opacity: .55, depthTest: false }) : ringMat); l.renderOrder = 6; markers.add(l); }
function tekenMarkers() {
  markers.clear(); if (!G.plaatsen) return;
  const Pl = BW.PLAN[G.plaatsen.soort];
  if (Pl.win) for (const c of G.plaatsen.cellen) bereikRing(c);
  // bij elk plan: de bestaande winplaatsen en hun bereik, zodat je ziet waar het materiaal vandaan kan komen
  if (G.s?.win) for (const [c, g] of G.s.win) bereikRing(c, g.includes('hout') ? '#7fae5a' : g.includes('leem') ? '#c9875a' : '#d9d2c0');
  // zachte groene cirkels: hier mag het (de dichtste plekken, zodat het kind ziet waar het kan)
  if (!G.plaatsen.cellen.length || Pl.per) for (const i of G.plaatsen.kan || []) { const m = new THREE.Mesh(kanGeo, kanMat); m.position.set(...B.celXYZ(i)); m.position.y += .3; m.renderOrder = 7; markers.add(m); }
  if (B.voorvertoning) return;
  for (const i of G.plaatsen.cellen) { const m = new THREE.Mesh(markGeo, markOk); m.position.set(...B.celXYZ(i)); m.position.y += .15; markers.add(m); }
}
const STARTVRAAG = { houthakker: 'Waar halen jullie hout en takken? Tik in een bos dat de verkenners kennen.', leemput: 'Waar steken jullie leem voor de muren? Tik op klei of vette aarde bij water.', raapplaats: 'Waar rapen jullie stenen? Tik in een stenig veld of bij rotsen.' };
function startPlaatsen(soort, opt = {}) {
  sluitKaart(); const P = BW.PLAN[soort];
  G.plaatsen = { soort, cellen: [], start: !!opt.start }; G.loopt = false; speelKnop();
  G.plaatsen.kan = kanPlekken(soort);
  const n = G.hutGepland || 0, wat = opt.start ? (STARTVRAAG[soort] || `Tik waar hut ${n + 1} van ${G.hutNodig} moet komen, dicht bij het plein.`) : P.per ? `Veeg of tik de cellen voor de ${P.naam.toLowerCase()}.` : P.contour ? `Tik 1 tot ${P.contour} vlakken naast elkaar: zo groot wordt het huis. Op oude muren bouwen ze verder met de stenen die er liggen.` : `Tik waar de ${P.naam.toLowerCase()} moet komen.`;
  tekst($('banner'), `<span>${wat}</span>${P.per || (P.contour && !opt.start) ? '<button class="knop hoofd" id="pk">Klaar</button>' : ''}${opt.start ? '' : '<button class="knop licht" id="ps">Stop</button>'}`);
  if ($('pk')) $('pk').onclick = () => G.plaatsen.cellen.length ? raming() : melding('Tik eerst minstens één cel aan.');
  if ($('ps')) $('ps').onclick = stopPlaatsen;
  tekenMarkers();
  if (!opt.start || !n) B.naar(G.s.c, BW.PLAN[soort].win ? 90 : opt.start ? 40 : 60);
}
function kanPlekken(soort, max = 40) {
  const s = G.s; if (!s) return []; const P = BW.PLAN[soort], o = [];
  const kand = LAND.filter(i => P.win ? s.reis.d[i] < 120 && G.ontdekt[i] === 2 : s.dist[i] <= 12).sort((a, b) => (P.win ? s.reis.d[a] - s.reis.d[b] : s.dist[a] - s.dist[b])).slice(0, 300);
  for (const i of kand) { if (o.length >= max) break; if (!geldig(soort, i)) o.push(i); }
  return o;
}
function stopPlaatsen() { G.plaatsen = null; $('banner').hidden = true; tekenMarkers(); werf.spook(null); B.voorvertoning?.(null); sluitKaart(); }
/* na de eerste hutten begint het gewone leven: velden, seizoenen, wensen */
function beginSpel() {
  const s = G.s; G.fase = 'spel';
  zetSnel(1, false);   // in het dorp begint elk spel op 2 minuten per seizoen
  bewoners(s, { start: true }); s.wensen = E.wensen(s); syncLand(true); $('werk').hidden = false; ontdek(s.c, 16, 24); toonOntdekt(); s.ruines = new Set(G.ruines.filter(r => r.gevonden && r.soort !== 'kasteel').map(r => r.cel));
  ['top', 'dock', 'ring', 'rechts'].forEach(id => $(id).hidden = false); $('plannen').hidden = false; $('plannen').innerHTML = '＋<span class="lang"> Plannen</span>';
  zetSchip(ankerplaats, zeeVoor(landing, 40), 30); G.schip.verdwijn = true; BOOT?.zet({ fase: 'vertrekt' });
  if (G.grotKeuze != null) { s.huizen += 1; s.grotWoning = G.grotKeuze; s.kroniek.push({ jaar: s.jaar, wat: 'Eén gezin trekt in de droge grot bij de rotsen. Het vuur brandt aan de ingang.' }); G.grotKeuze = null; }
  advies('rapen', 'Steen halen we eerst zelf: rapen uit de weide en dragen naar de bouwplaats. Wie het vaak doet, wordt er beter in.', s.c, 4000);
  G.ritme = s.ritme = 'uitvoeren'; setTimeout(() => taferelen(s, 'uitvoeren'), 500);   // het eerste seizoen: de hutten en akkers zijn al gepland
  startSeizoen(); G.dag = KL.dagInKwartaal(KL.jdag(s), s.seizoen); zetDagWeer(G.dag); zetJaartijd(G.dag, true); hud(); tekenWerven(s);
  melding(`De gezinnen beginnen aan hun hutten en zetten de eerste akkers uit. Het schip vaart terug; volgende lente komt het weer.`);
  G.loopt = true; G.t = 0; speelKnop();
  setTimeout(() => boomKeuze(() => { if (s.wensen.length) setTimeout(() => toonWens(), 2500); }), 1500);
}
/* ---------- bewaren en verder spelen ----------
   Na elke speldag bewaart het spel het dorp (de regels in eco/bewaar.js) en wat het scherm erbij onthoudt:
   wat ontdekt is, welke velden en paden al zichtbaar zijn, gevonden ruïnes, gevelde bomen, gehakte en geëffende plekken.
   Alleen vanaf het stichten; wie tijdens het verkennen stopt, begint opnieuw bij het schip. */
function bewaarSpel(nu = false) {
  if (G.fase !== 'spel' || !G.s || G.herstelt) return;
  if (G.bewaarBezig) { G.bewaarOpnieuw = true; return G.bewaarBezig; }   // het vorige bewaren loopt nog: daarna één keer opnieuw, met de jongste toestand
  try {
    const o = { versie: 1, eiland: SEED, t: Date.now(), jaar: G.s.jaar, seizoen: G.s.seizoen, zes: KL.zesde(KL.jdag(G.s)), mensen: Math.round(G.s.mensen), dorp: G.dorp.name,
      s: BV.inpakken(G.s), wereld: B.staat ? B.staat() : null,
      g: { dag: G.dag, vrij: G.vrij, ontdekt: Array.from(G.ontdekt), vondsten: [...G.vondsten], zicht: [...G.zicht], wegZicht: [...G.wegZicht],
        ruines: G.ruines.map(r => [r.gevonden ? 1 : 0, r.gehaald || 0]), eigenHuizen: G.eigenHuizen, groeve: G.groeve || null, geveld: B.staat ? [] : (() => { const nu = new Set(W.trees); return BOMEN0.filter(t => !nu.has(t)).map(t => [+t.x.toFixed(2), +t.z.toFixed(2)]); })(),
        hak: G.hakLog || {}, effen: G.effenLog || {}, advies: [...G.adviesGezien], padGezien: !!G.padGezien, kenStraal: G.kenStraal || 16, hutNodig: G.hutNodig, grotten: GROTTEN.filter(g => g.gevonden).map(g => g.id) } };
    return G.bewaarBezig = OPSLAG.schrijf(o, { nu }).catch(e => console.warn('bewaren', e)).finally(() => { G.bewaarBezig = null; if (G.bewaarOpnieuw) { G.bewaarOpnieuw = false; bewaarSpel(nu); } });
  } catch (e) { console.warn('bewaren', e); }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { bewaarSpel(true); OPSLAG.spoel(); } });
function herstelSpel(o) {
  G.herstelt = true;
  // eerst de wereld (bomen, groeves, effeningen, ruïnes, verkeer, groei): die zet ze zelf terug, zonder animatie
  const wereldTerug = !!(o.wereld && B.herstel); if (wereldTerug) { const r = B.herstel(o.wereld); if (r !== true) console.warn('wereld herstel', JSON.stringify(r)); G.herstelProps = B.ingreep?.staat?.()?.props?.length; }
  const s = G.s = BV.uitpakken(W, R, o.s), g = o.g; if (s.jdag == null) s.jdag = (KL.QSTART[s.seizoen] + (g.dag || 0)) % KL.JAAR;   // bewaard voor de zes seizoenen
  G.dorp = { id: 0, well: s.c, houses: [], founded: 1, name: o.dorp || DORPNAMEN[SEED % DORPNAMEN.length] }; W.villages.push(G.dorp); W.kind[s.c] = K.PLEIN;
  G.ontdekt.set(g.ontdekt); G.vondsten = new Set(g.vondsten); G.kenStraal = g.kenStraal; G.hutNodig = g.hutNodig; for (const g of GROTTEN) g.gevonden = (o.g?.grotten || []).includes(g.id) || g.gevonden;
  g.ruines.forEach(([gev, geh], k) => { const r = G.ruines[k]; if (!r) return; r.gevonden = !!gev; r.gehaald = geh; if (geh && !wereldTerug) B.ruineAf?.(r.cel, Math.min(1, geh / r.steen)); });
  G.zicht = new Set(g.zicht); G.wegZicht = new Set(g.wegZicht); G.eigenHuizen = g.eigenHuizen; G.groeve = g.groeve || undefined; G.geveld = g.geveld;
  G.adviesGezien = new Set(g.advies); G.padGezien = g.padGezien; G.hakLog = g.hak; G.effenLog = g.effen; G.gevallen = [];
  // de bomen die de houthakkers velden, staan er niet meer
  if (!wereldTerug && g.geveld.length) { const weg = new Set(g.geveld.map(([x, z]) => Math.round(x * 10) + ',' + Math.round(z * 10))); W.trees = W.trees.filter(t => !weg.has(Math.round(t.x * 10) + ',' + Math.round(t.z * 10))); }
  toonOntdekt();
  G.fase = 'spel'; zetSnel(SNEL, false); $('naam').textContent = G.dorp.name;
  ['top', 'dock', 'ring', 'rechts'].forEach(id => $(id).hidden = false); $('werk').hidden = false; $('plannen').hidden = false; $('plannen').innerHTML = '＋<span class="lang"> Plannen</span>';
  schip.visible = false; BOOT?.zet({ fase: 'vertrekt' }); G.schip.verdwijn = true;
  syncLand(true);
  const I = B.ingreep;
  if (!wereldTerug) for (const [id, [cellen, opt]] of Object.entries(G.hakLog)) try { I?.hak?.(id, cellen, opt); } catch (e) { console.warn('hak', e); }
  if (!wereldTerug) for (const [id, [cellen, opt]] of Object.entries(G.effenLog)) try { I?.effen?.(id, cellen, opt); if (opt.voortgang >= 1) I?.klaar?.(id); } catch (e) { console.warn('effen', e); }
  if (s.boom != null) { B.dorpsboom?.zet?.({ cel: s.boom, soort: s.boomSoort, geplant: 0, leeftijd: 0 }); B.dorpsboom?.groei?.(jarenBoom()); }
  if (!wereldTerug) I?.jaar?.(s.jaar);
  startSeizoen(); G.vrij = g.vrij; for (let d = 1; d <= g.dag; d++) zetDagWeer(d); G.dag = g.dag; zetJaartijd(G.dag, true);
  for (const b of s.bossen || []) try { B.bos?.zet?.(b.id, b.cellen); } catch {}
  zetKramen(s); vogelsZet(s);
  versier(s);
  gaardZicht.clear(); gaardBeeldJaar(s, true);
  G.burchtGemeld = s.burcht?.fase === 'open'; burchtWerk();
  tekenWerven(s); loopNet(); toonTekens(); hud();
  B.naar(s.c, 45);
  G.herstelt = false; G.loopt = false; G.ritme = s.ritme || 'voorbereiden'; speelKnop(); taferelen(s, G.ritme);
  melding(`Welkom terug in ${G.dorp.name}. ${KL.ZES[KL.zesde(KL.jdag(s))].naam} van jaar ${KL.jaarToon(s)}, dag ${KL.dagIn(KL.jdag(s)) + 1}. Tik op ▶ om verder te spelen.`);
  if (G.s.wensen?.length) setTimeout(() => toonWens(), 3000);
}
window.KS.bewaar = async () => { bewaarSpel(true); while (G.bewaarBezig) await G.bewaarBezig; };
window.KS.burchtCel = burchtCel; window.KS.burcht = () => { toonBurcht(); return G.s.burcht; }; window.KS.burchtDag = () => { burchtDag(); return G.s.burcht; };
window.KS.raad = () => { const k = QS.raadKeuzes(G.s); if (k) toonRaad(k); return k; }; window.KS.handel = () => { toonHandel(); return G.s.handel; }; window.KS.queeste = () => { const q = QS.aanbod(G.s); if (q) toonQueeste(q); return q?.id; };
window.KS.herstel = o => herstelSpel(o);
window.KS.inpak = () => BV.inpakken(G.s);

let veeg = false;
const cv = $('cv');
function celOnder(e) { const r = cv.getBoundingClientRect(); return B.kiesCel(e.clientX - r.left, e.clientY - r.top); }
/* onteigenen: de speler neemt een stuk erf voor iets van het dorp; de familie bouwt meteen ergens anders (Thomas 21 dec 18:32) */
function geldig2(soort, i) { const P = G.plaatsen, o = P.onteigen; P.onteigen = true; const f = geldig(soort, i); P.onteigen = o; return f; }
function vraagOnteigen(fout, cel, e) {
  kaart(`<div class="tag">EEN STUK ERF</div><h2>Onteigenen?</h2><p>${esc(fout)}</p><p>Het gezin krijgt meteen een ander bouwvolume op zijn erf. Ze zijn er niet blij mee, maar het dorp gaat voor.</p><div class="rij"><button class="knop hoofd" id="ont">Onteigenen</button><button class="knop licht" id="ontNee">Laat maar</button></div>`, 'zij');
  $('ont').onclick = () => { sluitKaart(); G.plaatsen.onteigen = true; voegToe(e); };
  $('ontNee').onclick = () => { sluitKaart(); toonSpook(); };
}
function voegToe(e) {
  const P = G.plaatsen, cel = celOnder(e); if (cel < 0 || P.cellen.includes(cel)) return;
  const fout = geldig(P.soort, cel); if (fout && !veeg && SP.onteigenbaar(G.s, P.soort, cel) && !geldig2(P.soort, cel)) { vraagOnteigen(fout, cel, e); return; }
  if (fout) { if (!veeg) { weiger(fout); B.voorvertoning?.({ soort: 'vlak', cellen: [cel], ok: false, hoogte: .1 }); setTimeout(toonSpook, 1200); } return; }
  if (BW.PLAN[P.soort].contour && !P.start) { const Pl = BW.PLAN[P.soort]; // een stenen huis: tik of veeg tot 3 aansluitende vlakken; de contour kies je zelf
    if (P.cellen.length >= Pl.contour || (P.cellen.length && !P.cellen.some(c => W.nb[c].includes(cel)))) return; P.cellen.push(cel); tekenMarkers(); toonSpook(); if (P.cellen.length >= Pl.contour) raming(); return; }
  if (BW.PLAN[P.soort].vast) { P.cellen = [cel]; tekenMarkers(); toonSpook(); raming(); return; }
  if (P.cellen.length && !W.nb[P.cellen.at(-1)].includes(cel) && veeg) return; // vegen: alleen aansluitende cellen
  if (P.cellen.length >= 30) return; P.cellen.push(cel); tekenMarkers(); toonSpook();
}
function toonSpook() { const P = G.plaatsen; if (!P) return; tekenMarkers(); const Pl = BW.PLAN[P.soort]; werf.spook(P.soort, P.cellen, Pl.lagen); B.voorvertoning?.({ soort: 'vlak', cellen: P.cellen, ok: true, hoogte: .1 }); }
cv.addEventListener('pointerdown', e => { if (!G.plaatsen || e.button > 0) return; e.stopImmediatePropagation(); veeg = false; voegToe(e); veeg = true; try { cv.setPointerCapture(e.pointerId); } catch {} }, { capture: true });
cv.addEventListener('pointermove', e => { if (G.plaatsen && veeg) { e.stopImmediatePropagation(); voegToe(e); } }, { capture: true });
cv.addEventListener('pointerup', e => { if (G.plaatsen && veeg) { e.stopImmediatePropagation(); veeg = false; } }, { capture: true });
// in de kiesfase: tik op het land om een plek te bekijken
let neer = null;
cv.addEventListener('pointerdown', e => { neer = [e.clientX, e.clientY, performance.now()]; });
cv.addEventListener('pointerup', e => { if (!neer || G.plaatsen) return; const kort = Math.hypot(e.clientX - neer[0], e.clientY - neer[1]) < 6 && performance.now() - neer[2] < 400; neer = null; if (!kort) return; const c = celOnder(e); const tk = G.fase === 'spel' && c >= 0 && G.tekens.find(t => hexD(t.cel, c) <= 2); if (tk && !G.kiesDoel) { kaart(`<h2>${tk.titel}</h2><p>${tk.tekst}</p><div class="rij"><button class="knop licht" id="tok">Sluiten</button></div>`, 'zij'); $('tok').onclick = sluitKaart; return; } if (G.fase === 'spel' && c >= 0 && !G.kiesDoel && gezinKaart(c)) return; const gr = GROTTEN.find(g => g.gevonden && c >= 0 && (hexD(g.cel, c) <= 1 || hexD(g.voor, c) <= 1)); if (gr && !G.kiesDoel) { toonGrot(gr); return; } const ru = G.ruines.find(r => r.gevonden && c >= 0 && hexD(r.cel, c) <= 1); if (ru && !G.kiesDoel) { kaart(`<h2>Oude ruïnes</h2><p>${ru.verhaal}</p>${G.s ? `<p>${G.s.dist[ru.cel] < 40 ? 'De bewoners halen hier stenen om mee te bouwen.' : 'Het is ver van het dorp.'}</p>` : ''}<div class="rij"><button class="knop licht" id="rok">Sluiten</button></div>`, 'zij'); $('rok').onclick = sluitKaart; return; } if (G.kiesDoel === 'verkenners') { if (c >= 0) stuurVerkenners(c); } else if (G.fase === 'kamp') kiesPlek(c); });

/* wie woont hier? een tik op een afgewerkt huis of een hut toont het gezin en wat het aan zijn huis bouwde */
const BEROEPNAAM = { herder: 'herder', visser: 'visser' };
function gezinKaart(c) { const s = G.s, pr = s.projecten.find(p => (p.soort === 'huis' || p.soort === 'hut') && p.fase === 'klaar' && (p.werf === c || p.cellen.includes(c))); if (!pr) return false;
  const g = (s.gezinnen || []).find(x => x.huis === pr.id); if (!g) return false;
  const tel = (n, een, meer) => n ? `${n} ${n === 1 ? een : meer}` : '', wie = [tel(g.volw, 'volwassene', 'volwassenen'), tel(g.kind, 'kind', 'kinderen'), tel(g.oud, 'grootouder', 'grootouders')].filter(Boolean).join(', ');
  const a = pr.aanbouw || [], vgl = GZ.volgende(s, g, pr, SP.lagenMax(s, pr.werf));
  kaart(`<div class="tag">${pr.soort === 'hut' ? 'EEN HUT' : 'EEN HUIS'}</div><h2>De familie ${esc(g.naam)}</h2><p>${esc(wie)}.${g.beroep ? ` Hier woont de ${esc(BEROEPNAAM[g.beroep] || g.beroep)}.` : ' Ze werken op het land.'} ${g.karakter.tuin > .6 ? 'Ze houden van hun tuin.' : ''} ${g.karakter.netjes > .6 ? 'Alles staat netjes op zijn plaats.' : g.karakter.netjes < .3 ? 'Het erf is een beetje rommelig.' : ''}</p>${pr.soort === 'huis' ? `<p>${pr.kamers ?? 2} ${(pr.kamers ?? 2) === 1 ? 'kamer' : 'kamers'}.${a.length ? ' Ze bouwden zelf: ' + a.map(x => esc(x.soort)).join(', ') + '.' : ''}${vgl ? ` Ze willen nog ${esc(vgl.wat)}${vgl.waarom === 'kinderen' ? ' voor de kinderen' : vgl.waarom === 'grootouders' ? ' voor de grootouders' : ''}.` : ''}</p>` : '<p>Ze dromen van een stenen huis.</p>'}<div class="rij"><button class="knop licht" id="tok">Sluiten</button></div>`, 'zij');
  $('tok').onclick = sluitKaart; return true; }
const WINVOOR = { raapsteen: 'raapplaats', hout: 'houthakker', takken: 'houthakker', leem: 'leemput' };
function duur(seiz) { const d = Math.max(1, Math.round(seiz * BW.DAGEN)), z = KL.DAGEN6; return d < z ? `ongeveer ${d} ${d === 1 ? 'dag' : 'dagen'}` : `ongeveer ${Math.round(d / z * 2) / 2} seizoen${d >= z * 1.5 ? 'en' : ''}`; }
/* boomgaard: welke soort? de ondergrond van de getekende vlakken bepaalt hoe goed elke soort aanslaat */
const GKLEUR = { groen: '#5fae5a', geel: '#c9b23a', oranje: '#d98a3a', rood: '#c05040' };
// riet of het gewone materiaal (Thomas 22 dec): alleen als er riet groeit in de buurt
function rietKeus(s, P) {
  if (!BW.RIET.has(P.soort) || P.start || !BW.rietBij(s, P.cellen)) return '';
  const gewoon = P.soort === 'omheining' ? 'Takken' : 'Stenen';
  return `<div class="rij"><button class="knop ${P.riet ? 'licht' : 'hoofd'}" data-riet="0">${gewoon}</button><button class="knop ${P.riet ? 'hoofd' : 'licht'}" data-riet="1">Riet</button></div><p><small>${P.riet ? 'Riet langs het water: snel gezet, maar na een jaar of acht is het verweerd.' : 'Er groeit riet in de buurt: daarmee gaat het twee keer zo snel, maar het houdt minder lang.'}</small></p>`;
}
function gaardKeus(s, P) {
  const G0 = GA.GAARD[P.boom], st = GA.score(s, P.cellen, P.boom);
  const knoppen = GA.SOORTEN.map(k => { const sc = GA.score(s, P.cellen, k); return `<button class="knop ${k === P.boom ? 'hoofd' : 'licht'}" data-boom="${k}" style="border-left:6px solid ${GKLEUR[sc.kleur]}">${GA.GAARD[k].naam}<small style="display:block">${sc.woord}</small></button>`; }).join('');
  return `<p>Welke bomen planten ze? De kleur zegt hoe goed de soort hier aanslaat.</p><div class="rij" style="flex-wrap:wrap">${knoppen}</div>
  <p><b>${G0.naam}</b>: ${G0.waarom} Hier: <b>${st.woord}</b>. Jonge bomen dragen na ongeveer ${G0.rijp} jaar, volop na ${G0.vol} jaar. Ze leveren ${GA.PRODNAAM[G0.product]}${G0.eten ? ' (om te eten en te ruilen)' : ' om te ruilen'}.</p>`;
}
function raming() {
  const s = G.s, P = G.plaatsen, Pl = BW.PLAN[P.soort];
  if (P.soort === 'burchtpuin') P.cellen = [burchtCel()];
  if (P.soort === 'plein' && s.boom != null && s.pleinVrij?.length) P.cellen = [s.boom, ...s.pleinVrij];   // het plein is de vrije ruimte rond de dorpsboom
  // proefplan: zelfde berekening als het echte, zonder het toe te voegen
  if (Pl.gebruik === 'gaard' && !P.boom) P.boom = GA.besteSoort(s, P.cellen);
  const r = BW.plan(s, P.soort, P.cellen, { toch: true, proef: true, boom: P.boom, riet: P.riet }); if (!r.ok) { melding(r.waarom); return; }
  s.projecten.pop(); const pr = r.project, ram = r.raming;
  const bron = Object.entries(pr.bronnen).map(([m, b]) => `<li>${Math.ceil(pr.nodig[m])} ${MATNAAM[m]}${b ? (BW.MAT[m].voorraad ? ' uit de voorraad' : b.d < 3 ? ' van vlak bij het dorp' : ` van ${Math.round(b.d / 2)} stappen ver`) : BW.MAT[m].plek ? ` <b>(eerst een ${BW.MAT[m].plek})</b>` : ' <b>(niet te vinden)</b>'}</li>`).join('');
  const st = E.steun(s, Pl.eco || P.soort), gevraagd = P.start || s.wensen.includes(Pl.wens), steunt = gevraagd || Pl.altijd || st.waarde >= st.nodig;
  const vrijNu = E.vrijeArbeid(s), druk = vrijNu < .5, dr = P.start ? { niveau: 0 } : BW.drukte(s), vol = dr.niveau === 2;
  tekst($('banner'), '<span>Kijk of het plan goed is.</span>');
  kaart(`<h2>${Pl.gebruik === 'gaard' ? GA.GAARD[P.boom].naam : Pl.naam}</h2>${Pl.gebruik === 'gaard' ? gaardKeus(s, P) : ''}${rietKeus(s, P)}<ul>${bron}</ul><p>Dragen en bouwen: ${duur(ram.seizoenen)}${druk ? ', maar in dit seizoen hebben de bewoners weinig tijd. In de winter gaat het sneller.' : '.'}</p>
  ${(() => { if (P.start) return ''; const { pl, b } = ploegNu(s), g = HA.gewicht({ soort: P.soort, arbeid: pr.arbeid }, Pl); if (!g) return ''; const vol2 = b + g > pl + 1e-6; return `<p${vol2 ? ' class="teken-rood"' : ''}>${g === 1 ? 'Dit vraagt een ploeg' : 'Een kleine klus: drie delen een ploeg'}. ${vol2 ? `<b>Alle ${pl} ploegen hebben al werk.</b> Wacht tot er iets af is, of blaas iets af.` : `Bezet: ${Math.round(b * 10) / 10} van ${pl} ploegen.`}</p>`; })()}
  ${pr.zigzag ? `<p>Het is hier steil. De weg wordt geen rechte, steile strook maar een <b>zigzagpad op terrasjes</b>: meer werk en steen, maar wie er loopt, raakt minder buiten adem.</p>` : ''}${pr.buren?.length ? `<p>Het huis deelt ${pr.buren.length === 1 ? 'een muur' : 'muren'} met de buren: minder steen en werk.</p>` : ''}${pr.ruine != null ? '<p>Ze bouwen verder op de <b>oude muren</b>: de helft minder steen, en het gaat sneller. De oude stenen blijven zichtbaar in de muur.</p>' : ''}${Pl.minDagen && !P.start ? `<p>Dit laat zich niet haasten: ${Pl.stadia ? 'fundering, muren, dakgebinte, dak en afwerking komen na elkaar' : 'de bewoners wonen intussen in een tent'}.</p>` : ''}
  ${ram.ontbreekt.length ? `<p><b>Er ontbreekt iets:</b> ${ram.ontbreekt.map(m => m === 'kalk' ? 'kalk (bouw een kalkoven of koop kalk bij de handelaar)' : MATNAAM[m]).join(', ')}. Ze beginnen wel, en wachten dan.</p>` : ''}
  ${steunt ? (gevraagd ? '<p>Dit is wat de bewoners vroegen.</p>' : '<p>De bewoners willen meehelpen.</p>') : `<p>De bewoners zien het nut nog niet.${s.wensen.length ? ` Ze vragen nu: ${s.wensen.map(w => E.WENS[w]?.tekst.replace(/^Wij willen /, '').replace(/\.$/, '')).join('; ')}.` : ''} Bouw eerst wat ze vragen; dan vertrouwen ze je meer. Je kan het toch vragen, maar dan vertrouwen ze je wat minder.</p>`}
  ${(() => { const mis = [...new Set(Object.entries(pr.bronnen).filter(([m, b]) => !b && WINVOOR[m]).map(([m]) => WINVOOR[m]))]; return mis.length && !P.start ? `<p>Zonder die plek wacht dit werk. Richt ze eerst in:</p><div class="rij">${mis.map(w => `<button class="knop licht" data-eerstwin="${w}">${BW.PLAN[w].naam}</button>`).join('')}</div>` : ''; })()}
  ${vol ? `<p class="teken-rood"><b>Er zijn geen handen meer vrij.</b> Er ligt al werk voor ${dr.tekst}. Laat eerst iets afwerken, of blaas iets af in het werkpaneel.</p>` : dr.niveau === 1 ? `<p><b>Dat wordt veel.</b> Er ligt al werk voor ${dr.tekst}. De bewoners doen het, maar alles komt trager.</p>` : ''}
  <div class="rij">${vol ? '<button class="knop licht" id="naarWerk">Naar het werk</button>' : steunt ? `<button class="knop hoofd" id="bouw">${P.start ? 'Hier komt de hut' : 'Laat bouwen'}</button>` : '<button class="knop" id="toch">Vraag het toch</button>'}<button class="knop licht" id="anders">Anders</button>${P.start ? '' : '<button class="knop licht" id="stop2">Stop</button>'}</div>`, 'zij');
  if ($('bouw')) $('bouw').onclick = () => bevestig();
  document.querySelectorAll('[data-boom]').forEach(k => k.onclick = () => { P.boom = k.dataset.boom; raming(); });
  document.querySelectorAll('[data-riet]').forEach(k => k.onclick = () => { P.riet = k.dataset.riet === '1'; raming(); });
  if ($('naarWerk')) $('naarWerk').onclick = () => { stopPlaatsen(); toonWerk(); };
  if ($('toch')) $('toch').onclick = () => bevestig(true);
  document.querySelectorAll('[data-eerstwin]').forEach(k => k.onclick = () => { stopPlaatsen(); startPlaatsen(k.dataset.eerstwin); });
  function bevestig(toch) { G.laatstePlan = dagNr(); const r2 = BW.plan(s, P.soort, P.cellen, { toch: P.start || toch, boom: P.boom, riet: P.riet }); if (r2.ok && toch) { s.vertrouwen = Math.max(.1, s.vertrouwen - .06); r2.project.toch = true; } if (!r2.ok) { melding(r2.waarom); return; } if (!P.start && G.ritme === 'uitvoeren' && G.fase === 'spel') { r2.project.later = true; r2.waarschuwing = `Het seizoen loopt al. De ${Pl.naam.toLowerCase()} staat klaar voor het volgende seizoen.`; } const start = P.start; const ont = P.onteigen ? SP.onteigen(s, P.cellen) : []; if (ont.length) { s.vertrouwen = Math.max(.1, s.vertrouwen - .03); r2.waarschuwing = `De familie ${ont[0].naam || ''} geeft het stuk af en bouwt meteen opnieuw: ${ont.map(u => u.soort + ' ' + u.hoe).join(', ')}.`; } stopPlaatsen(); tekenWerven(s);
    if (start) { if (P.soort === 'hut') G.hutGepland = (G.hutGepland || 0) + 1; G.startRij.shift(); if (G.startRij.length) startPlaatsen(G.startRij[0], { start: true }); else beginSpel(); return; }
    syncLand(); melding(r2.waarschuwing || `De bewoners zetten de ${Pl.naam.toLowerCase()} uit. Laat de dagen lopen om ze te zien werken.`); }
  G.bevestig = bevestig;
  $('anders').onclick = () => { P.cellen = []; tekenMarkers(); sluitKaart(); startPlaatsen(P.soort); };
  if ($('stop2')) $('stop2').onclick = stopPlaatsen;
}

/* ---------- de dagen laten lopen ---------- */
function speelKnop() { $('speel').innerHTML = G.loopt ? '❚❚<span class="lang"> Even stil</span>' : G.ritme === 'voorbereiden' && G.fase === 'spel' ? '▶<span class="lang"> Begin het seizoen</span>' : '▶<span class="lang"> Laat de dagen lopen</span>'; }
/* het ritme van een seizoen: eerst voorbereiden (de wereld leeft, de speldag staat stil, je plant), dan uitvoeren (8 dagen werk).
   Wat je tijdens de uitvoering plant, zetten de bewoners klaar voor het volgende seizoen (Thomas 21 dec). */
function beginSeizoen() {
  G.ritme = G.s.ritme = 'uitvoeren'; G.loopt = true; G.t = 0; sluitKaart(); speelKnop(); hud(); taferelen(G.s, 'uitvoeren');
  const n = G.s.projecten.filter(p => p.fase !== 'klaar').length, Z = KL.ZES[KL.zesde(KL.jdag(G.s))];
  melding(`De ${Z.naam.toLowerCase()} begint. ${n ? `De bewoners gaan aan het werk: ${n === 1 ? 'één klus' : n + ' klussen'}.` : 'Er is geen groot werk gepland; de bewoners doen hun dagelijkse taken.'}`); cue('herstel', { sterkte: .5 });
}
function zetSnel(x, zelf = true) {
  SNEL = x; if (zelf) G.snelZelf = true; const r = $('tempo'); if (r) r.value = TEMPI.indexOf(x) >= 0 ? TEMPI.indexOf(x) : 2;
  const sz = 8 * DAG_S0 / x; $('tempoTxt').textContent = G.fase === 'spel' ? (sz >= 60 ? `${+(sz / 60).toFixed(1)} min` : `${Math.round(sz)} s`) : x + '×';
  $('snel').title = G.fase === 'spel' ? 'Hoe lang duurt een seizoen?' : 'Hoe snel gaan de dagen?';
  if (zelf && x >= 4 && G.fase === 'spel' && !G.snelGezegd) { G.snelGezegd = true; melding('Zo snel groeit het dorp sneller dan je alles kan volgen. Schuif terug als je meer wil zien.'); }
}
/* 'Meld aan Claude' (proef, Thomas 22 dec): alleen wie het spel mag bewerken ziet de knop. De melding gaat als commentaar naar Claude,
   met eiland, jaar, seizoen, plek en de bouwregels erbij, zodat de regels in een lopend spel bijgestuurd kunnen worden. */
let COM = null;
(async () => { try { const c = await window.claude?.use?.('comments'); if (c && await c.canSendToClaude() === 'available') { COM = c; $('meld').hidden = false; } } catch {} })();
function meldContext() {
  const s = G.s, t = B.controls?.target, cel = t ? cellAt(t.x, t.z) : -1;
  if (!s) return `[eiland ${SEED}, fase ${G.fase}, cel ${cel}]`;
  return `[eiland ${SEED}, ${KL.ZES[KL.zesde(KL.jdag(s))].naam}, jaar ${KL.jaarToon(s)}, ${G.ritme}, dag ${G.dag + 1}, ${Math.round(s.mensen)} mensen, ${s.huizen} huizen, camera bij cel ${cel}, tempo ${SNEL}×, bouwregels ${JSON.stringify(s.bouwKeus || null)}]`;
}
$('meld').onclick = () => {
  kaart(`<div class="tag">MELD AAN CLAUDE</div><h2>Wat valt je op?</h2><p>Claude krijgt je tekst, met het eiland, het jaar en de plek waar je kijkt.</p><textarea id="meldTxt" rows="4" style="width:100%;box-sizing:border-box;font:inherit;padding:8px;border-radius:10px;border:1px solid #0002"></textarea><div class="rij"><button class="knop hoofd" id="meldStuur">Stuur naar Claude</button><button class="knop licht" id="meldNee">Sluit</button></div>`, 'zij');
  const ta = $('meldTxt'); ta.value = G.meldKlad || ''; ta.oninput = () => { G.meldKlad = ta.value; }; ta.focus();
  $('meldNee').onclick = sluitKaart;
  $('meldStuur').onclick = async () => {
    const txt = ta.value.trim(); if (!txt || !COM) return; $('meldStuur').disabled = true;
    try { const anchor = await COM.anchorFor($('meld')); await COM.sendToClaude({ anchor, text: `${txt}\n\n${meldContext()}`.slice(0, 4000) }); G.meldKlad = ''; sluitKaart(); melding('Je melding is bij Claude. Het antwoord komt in de commentaren.'); }
    catch (e) { $('meldStuur').disabled = false; melding(e?.code === 'consent_required' ? 'Niet verstuurd: het spel mag nog geen commentaar plaatsen. Sta het toe en probeer opnieuw.' : 'Niet verstuurd (' + (e?.code || 'fout') + '). Je tekst blijft bewaard.'); }
  };
};
window.KS.meldContext = () => meldContext();
$('tempo').oninput = () => zetSnel(TEMPI[+$('tempo').value]);
$('tempo').onchange = () => { if (G.fase === 'spel' && innerWidth <= 480) melding(`Een seizoen duurt nu ${$('tempoTxt').textContent}.`); };
$('werk').onclick = () => toonWerk();
/* het werk: de lopende projecten, in de volgorde waarin de bewoners eraan werken. Jij kiest wat eerst komt. */
function toonWerk() {
  const s = G.s; if (!s) return; const open = s.projecten.filter(p => p.fase !== 'klaar');
  const fase = { uitzetten: 'wordt uitgezet', aanvoer: 'materiaal wordt aangesleept', bouwen: 'wordt gebouwd' };
  const dr = BW.drukte(s), vul = Math.min(1, dr.seizoenen / BW.DRUK.vol);
  const qa = s.queeste ? QS.QUEESTEN.find(q => q.id === s.queeste.id) : null;
  const kop = `${s.raad && !s.raad.klaar ? `<p class="raad k3"><b>Opdracht van de raad:</b> ${QS.OPDRACHT[s.raad.opdracht].toLowerCase()}</p>` : ''}${qa ? `<p class="raad k2"><b>Vraag van ${esc(s.queeste.naam || 'een bewoner')}:</b> ${esc(qa.vraag)}</p>` : ''}`;
  kaart(`<h2>Het werk</h2>${kop}<p>De bewoners werken van boven naar beneden. Wat bovenaan staat, krijgt eerst handen.</p><div class="last"><small>Werk voor ${dr.tekst}${dr.niveau === 2 ? ': geen handen meer vrij' : dr.niveau === 1 ? ': dat is veel' : ''}</small><div class="balk"><span style="width:${Math.round(vul * 100)}%;background:${dr.niveau === 2 ? '#b5562f' : dr.niveau === 1 ? '#e2a65e' : '#0a6763'}"></span></div></div>${open.length ? open.map((p, k) => `<div class="werkrij"><span><b>${esc(p.naam)}</b><small>${(p.later ? 'wacht op het volgende seizoen' : fase[p.fase] || '')}${p.wacht ? ' · ' + esc(p.wacht.waarom) : ''}</small></span>${k ? `<button class="mini" data-eerst="${p.id}">↑ Eerst</button>` : '<span></span>'}<button class="mini" data-af="${p.id}">Afblazen</button><div class="balk"><span style="width:${Math.round(voortgang(p) * 100)}%"></span></div></div>`).join('') : '<p><i>Er loopt nu geen werk. Plan iets met ＋.</i></p>'}<div class="rij"><button class="knop licht" id="sluitW">Sluiten</button></div>`, 'zij');
  document.querySelectorAll('[data-eerst]').forEach(b => b.onclick = () => { const k = s.projecten.findIndex(p => p.id === +b.dataset.eerst), [p] = s.projecten.splice(k, 1), eerste = s.projecten.findIndex(q => q.fase !== 'klaar'); s.projecten.splice(eerste < 0 ? s.projecten.length : eerste, 0, p); melding(`${p.naam} komt eerst.`); toonWerk(); });
  document.querySelectorAll('[data-af]').forEach(b => b.onclick = () => { const k = s.projecten.findIndex(p => p.id === +b.dataset.af), [p] = s.projecten.splice(k, 1); werf.weg(p.id); melding(`${p.naam} wordt afgeblazen. Wat al is aangesleept, blijft liggen voor later.`); for (const [m, a] of Object.entries(p.aanwezig)) if (BW.MAT[m]?.voorraad) s.voorraad[m] = (s.voorraad[m] || 0) + a; toonWerk(); syncLand(); });
  $('sluitW').onclick = sluitKaart;
}
function voortgang(pr) { return pr.fase === 'klaar' ? 1 : (pr.gedaan / pr.arbeid) * .7 + .3 * Math.min(1, Object.entries(pr.nodig).reduce((a, [m, n]) => a + (n ? Math.min(1, pr.aanwezig[m] / n) : 1), 0) / Math.max(1, Object.keys(pr.nodig).length)); }
$('speel').onclick = () => { if (G.plaatsen) return; if (!G.loopt && G.ritme === 'voorbereiden' && G.fase === 'spel') { beginSeizoen(); return; } G.loopt = !G.loopt; G.t = 0; if (G.loopt) sluitKaart(); speelKnop(); };

/* ---------- bovenaan: tijd, weer, toestand ---------- */
const DEEL = [['voedsel', 'Eten'], ['water', 'Water'], ['wonen', 'Wonen'], ['rust', 'Rust'], ['samen', 'Samen'], ['verbonden', 'Verbonden']];
const ZIN = {
  voedsel: v => v > .7 ? 'De schuur is goed gevuld.' : v > .4 ? 'Er is eten, maar niet veel over.' : 'Het eten raakt op.',
  water: v => v > .7 ? 'Er is water, ook in de zomer.' : v > .4 ? 'Water is er, maar het is ver of onzeker.' : 'Er is te weinig water.',
  wonen: v => v > .9 ? 'Iedereen heeft een dak.' : 'Sommige gezinnen wonen te krap.',
  rust: v => v > .6 ? 'Het werk is te doen.' : 'De bewoners werken te hard.',
  samen: v => v > .55 ? 'Er is een plek om samen te komen.' : 'Er is nog geen plek om samen te komen.',
  verbonden: v => v > .6 ? 'De weg naar de haven is goed.' : 'De weg naar de haven is lang en moeilijk.',
};
/* de stand van het dorp: eenvoudig en merkbaar. Het gaat om een goed leven, niet om rijkdom. */
function stand(s, wz) { const r = SP.standVan(s, wz); if (r.gestegen) { melding(r.gestegen.zin); cue('herstel', { sterkte: .8 }); G.feest = 2; } return r.naam; }
function hud() {
  if (G.s) $('boekKnop')?.classList.toggle('nieuw', Object.keys(BW.KU.KUNDE).some(l => BW.KU.kanKiezen(G.s, l)));
  const s = G.s; if (!s || G.fase === 'hutten') { $('tijd').textContent = `Groeitijd, dag ${G.kampDag + 1} · ${G.fase === 'trek' ? 'onderweg' : G.fase === 'hutten' ? 'aangekomen' : 'op het strand'} · 12 mensen`; $('dagen').innerHTML = ''; $('weer').textContent = ''; return; }
  const j = KL.jdag(s), dz = KL.dagIn(j);
  $('tijd').textContent = `${KL.ZES[KL.zesde(j)].naam}, jaar ${KL.jaarToon(s)}, ${G.ritme === 'voorbereiden' ? 'voorbereiden' : `dag ${dz + 1} van ${KL.DAGEN6}`} · ${Math.round(s.mensen)} mensen`;
  $('weer').textContent = G.weer ? `${WR.TYPE_NAAM[G.weer.type] || G.weer.type}${G.weer.temp != null ? ', ' + Math.round(G.weer.temp) + '°' : ''}` : '';
  $('dagen').innerHTML = Array.from({ length: KL.DAGEN6 }, (_, k) => `<i class="${k < dz ? 'af' : k === dz ? 'nu' : ''}"></i>`).join('');
  const wz = E.welzijn(s); G.wz = wz; $('naam').textContent = `${G.dorp.name} · ${stand(s, wz.totaal)}`;
  const arcs = DEEL.map(([k], j) => { const a0 = j / 6 * Math.PI * 2 - Math.PI / 2 + .06, a1 = a0 + (Math.PI * 2 / 6 - .12) * Math.max(.04, Math.min(1, wz[k])), rr = 26, p = a => `${32 + rr * Math.cos(a)} ${32 + rr * Math.sin(a)}`; const aE = a0 + Math.PI * 2 / 6 - .12;
    return `<path d="M${p(a0)} A${rr} ${rr} 0 0 1 ${p(aE)}" stroke="rgba(0,0,0,.1)" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M${p(a0)} A${rr} ${rr} 0 0 1 ${p(a1)}" stroke="var(--${k})" stroke-width="7" fill="none" stroke-linecap="round"/>`; }).join('');
  $('ring').innerHTML = `<svg viewBox="0 0 64 64" width="100%" height="100%">${arcs}<text x="32" y="37" text-anchor="middle" font-size="15" font-weight="700" fill="#1d2328">${Math.round(s.mensen)}</text></svg>`;
}
$('ring').onclick = () => { const wz = G.wz || E.welzijn(G.s); kaart(`<h2>Hoe gaat het in ${esc(G.dorp.name)}?</h2><div class="toest">${DEEL.map(([k, n]) => `<b>${n}</b><div class="b"><span style="width:${Math.round(Math.max(.03, Math.min(1, wz[k])) * 100)}%;background:var(--${k})"></span></div><span></span><small>${ZIN[k](wz[k])}</small>`).join('')}</div><div class="rij"><button class="knop licht" id="ok">Sluiten</button></div>`, 'zij'); $('ok').onclick = sluitKaart; };
/* het boek: wat kun je maken, wat heb je ervoor nodig, en wie moet je daarvoor in het dorp hebben (een receptenboek) */
const GEEFT = { houthakker: 'Hout en takken uit het bos. Eerst het bos ontdekken.', raapplaats: 'Losse stenen uit een veld of van de rotsen.', leemput: 'Leem uit klei of vette aarde, voor muren van hutten en huizen.', omheining: 'Houdt de schapen bij elkaar en de geiten uit de tuin.', veldmuur: 'Stenen uit de akker op een rij: beter land en een grens.', terras: 'Maakt van een helling vlak land dat de regen vasthoudt.',
  put: 'Water dichtbij, ook in de zomer: minder lopen.', stortbak: 'Vangt regenwater op voor droge zomers.', graanschuur: 'Een voorraad voor slechte jaren.', akker: 'Graan: brood voor iedereen.', tuin: 'Groenten. Heeft water dichtbij nodig.',
  weide: 'Gras voor schapen en geiten: melk, kaas, wol.', plein: 'Een plek om samen te komen, met schaduw.', hut: 'Een eerste dak voor een gezin. Snel gebouwd.', huis: 'Een stevig huis van steen: warmer en droger dan een hut.',
  weg: 'Een gelegde weg: sneller lopen, ook met de ezel.', kalkoven: 'Brandt kalksteen tot kalk: voor mortel en witsel.', kapel: 'Een plek voor feesten en stilte.', brug: 'Een brug over een kloof, van rand tot rand: de overkant komt dichtbij.', uitkijk: 'Een terras aan de dorpsrand met een wijd uitzicht: banken, een borstwering en een schaduwboom.' };
for (const [k, W] of Object.entries(WP.WERK)) GEEFT[k] = `De werkplaats van de ${BW.AMBACHT[W.amb].naam.toLowerCase()}: ${BW.AMBACHT[W.amb].geeft}. Staat ${W.waar}.`;
const MATBRON = { raapsteen: 'een plek om stenen te rapen, of oude ruïnes', steen: 'blokken uit een groeve', hout: 'een houthakkersplek in het bos', takken: 'een houthakkersplek', leem: 'een leemput bij klei of vette aarde', zand: 'van het strand of uit de bedding', kalk: 'uit de kalkoven of van de handelaar', riet: 'langs de rivier of in natte grond' };
const AMBWANNEER = { visser: 'vanaf het tweede jaar, met 16 mensen', zoutwinner: 'als er een visser is en 22 mensen', molenaar: 'met 26 mensen en vijf akkers', olieperser: 'met 28 mensen', imker: 'vanaf het derde jaar, met 20 mensen', weefster: 'met 24 mensen en drie weides', houtskoolbrander: 'met 32 mensen en bos op het eiland', groevewerker: 'als er een groeve is en het dorp 18 mensen telt', steenkapper: 'met een groeve en 24 mensen', kalkbrander: 'zodra er een kalkoven staat', metselaar: 'met een kalkbrander en 26 mensen', pleisteraar: 'zodra er een metselaar is',
  timmerman: 'met 20 mensen en bos in de buurt', pottenbakker: 'zodra er een oven is', smid: 'met 40 mensen en ijzer van de handelaar', waterbouwer: 'met een metselaar en een kanaal', beeldhouwer: 'met een steenkapper, 70 mensen en een gelukkig dorp', houtsnijder: 'met een timmerman, 60 mensen en een gelukkig dorp', schrijver: 'met een kapel en 80 mensen' };
function ketens() {
  const gebruikt = m => Object.entries(BW.PLAN).filter(([, P]) => (P.per && m in P.per) || (P.vast && m in P.vast)).map(([, P]) => P.naam.toLowerCase());
  const rij = (van, via, geeft) => `<div class="recept"><small><b>${van}</b> → ${via} → <b>${geeft.map(m => MATNAAM[m]).join(', ')}</b> → ${[...new Set(geeft.flatMap(gebruikt))].join(', ')}</small></div>`;
  return rij('Bos', 'houthakkersplek', ['hout', 'takken']) + rij('Stenig veld of rotsen', 'stenen rapen', ['raapsteen']) + rij('Klei of vette aarde', 'leemput', ['leem']) + rij('Raapsteen', 'kalkoven en kalkbrander', ['kalk']) + `<div class="recept"><small>Een winplaats bedient alleen bouwplaatsen binnen ${BW.BEREIK} m. Bij het plannen zie je haar bereik als een kring.</small></div>`;
}

/* ---------- startvariatie: elk eiland begint een beetje anders, en je kiest de volgorde ---------- */
function startVariant(s) {
  const o = s.profiel || {}, houtArm = (o.hout ?? 20) < 12, steenRijk = (o.steen ?? 0) > .6;
  G.hutNodig = s.mensen > 13 ? 4 : 3;
  G.varianten = [
    { id: 'onderdak', naam: 'Eerst onderdak', uitleg: `Eerst ${houtArm ? 'leem en daarna hout' : 'hout en daarna leem'}, dan ${G.hutNodig} hutten. Het snelste dak boven het hoofd.`, rij: houtArm ? ['leemput', 'houthakker'] : ['houthakker', 'leemput'] },
    { id: 'stenen', naam: 'Eerst een raapplaats', uitleg: `Ook meteen een plek om stenen te rapen${steenRijk ? ': op dit eiland liggen er veel' : ''}. De hutten komen iets later, maar de put en de muren kunnen sneller.`, rij: ['raapplaats', ...(houtArm ? ['leemput', 'houthakker'] : ['houthakker', 'leemput'])] }];
  if (houtArm) G.varianten[0].uitleg += ' Hout is hier schaars.';
  const gw = GROTTEN.find(g => g.gevonden && g.bewoonbaar && g.toegang === 'land' && hexD(g.voor, s.c) <= 8);
  if (gw) G.varianten.push({ id: 'grot', naam: 'Eén gezin woont in de grot', uitleg: `De verkenners vonden een droge grot vlakbij. Eén gezin trekt erin, dus er zijn maar ${G.hutNodig - 1} hutten nodig. De rest van het dorp woont buiten.`, rij: G.varianten[0].rij, grot: gw.id });
}
function startKeuze() {
  kaart(`<h2>Waar beginnen we?</h2><p>De bewoners willen weten wat eerst komt.</p><div class="lijst">${G.varianten.map((v, k) => `<button class="optie" data-v="${k}"><b>${v.naam}</b><small>${v.uitleg}</small></button>`).join('')}</div>`, 'zij');
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => kiesVariant(G.varianten[+b.dataset.v]));
}
function kiesVariant(v) { sluitKaart(); G.grotKeuze = v.grot ?? null; if (v.grot != null) G.hutNodig--; G.startRij = [...v.rij, ...Array(G.hutNodig).fill('hut')]; startPlaatsen(G.startRij[0], { start: true }); return G.startRij; }
window.KS.startKies = (k = 0) => kiesVariant(G.varianten[k]);
window.KS.grotten = () => GROTTEN.map(g => ({ id: g.id, cel: g.cel, voor: g.voor, soort: g.soort, bewoonbaar: g.bewoonbaar, gevonden: g.gevonden, d: G.s ? hexD(g.voor, G.s.c) : null }));
window.KS.grot = id => { const g = GROTTEN.find(x => x.id === id); if (g) { g.gevonden = true; toonGrot(g); } return g; };

/* ---------- de dorpsboom: bij het stichten plant het dorp een eikje dat uitgroeit tot schaduwboom ---------- */
function boomPlek(s) {
  const kand = LAND.filter(i => hexD(i, s.c) >= 2 && hexD(i, s.c) <= 6 && R.bouwbaar[i] && R.helling[i] <= 1 && !VAST.has(W.kind[i]) && !s.cellen.has(i) && !s.projecten.some(p => (p.cellen || [p.werf]).includes(i))).sort((a, b) => R.helling[a] - R.helling[b] || hexD(a, s.c) - hexD(b, s.c) || a - b).slice(0, 24);
  let best = null; for (const c of kand) { const pl = B.dorpsboom?.plein?.(c, 32)?.filter(j => hexD(j, c) <= 5 && !s.projecten.some(p => (p.cellen || [p.werf]).includes(j))) || []; const sc = pl.filter(j => hexD(j, c) <= 3).length * 1.5 + pl.length * .5 - hexD(c, s.c) * .5; if (!best || sc > best.sc) best = { c, pl, sc }; }   // samenhangend rond de boom, geen smalle strook
  return best;
}
function plantBoom(s, soort = 'steeneik') {
  const b = G.boomPlek || boomPlek(s); if (!b) return; G.boomPlek = null;
  s.boom = b.c; s.boomSoort = soort; s.boomJaar = s.jaar + (s.seizoen - 2) / 4; s.pleinVrij = b.pl.filter(j => j !== b.c);
  B.dorpsboom?.zet?.({ cel: b.c, soort, geplant: 0, leeftijd: 0 });
  s.kroniek.push({ jaar: s.jaar, wat: `Bij het plein wordt een jonge ${B.dorpsboom?.soorten?.[soort]?.naam || soort} geplant: de dorpsboom. Errond blijft plaats voor het plein.` });
}
/* de keuze van de dorpsboom: drie soorten, elk met een beeld op 5, 15 en 50 jaar en wat hij het dorp geeft */
function boomKeuze(klaar) {
  const s = G.s, alle = Object.keys(B.dorpsboom?.soorten || {}); if (s.boom != null) { klaar?.(); return; } if (!alle.length) { plantBoom(s); klaar?.(); return; }
  G.boomPlek = boomPlek(s);
  const nat = s.bron?.cel >= 0 && G.boomPlek && hexD(s.bron.cel, G.boomPlek.c) <= 5;
  const pas = alle.filter(k => E.BOOM[k] && (!E.BOOM[k].water || nat)), r = SEED * 7;
  const drie = ['steeneik', ...pas.filter(k => k !== 'steeneik').sort((a, b) => ((a.length * 13 + r) % 11) - ((b.length * 13 + r) % 11))].filter(k => pas.includes(k)).slice(0, 3);
  const beeld = (k, j) => { try { return B.dorpsboom.voorvertoning(k, j, { breed: 120, hoog: 120 }); } catch { return ''; } };
  kaart(`<div class="tag">DE DORPSBOOM</div><h2>Welke boom planten we bij het plein?</h2><p>De boom groeit met het dorp mee. Errond blijft plaats vrij voor het plein en later de jaarmarkt.</p><div class="lijst">${drie.map(k => { const S = B.dorpsboom.soorten[k];
    return `<button class="optie boomkeus" data-boom="${k}"><b>${S.naam[0].toUpperCase() + S.naam.slice(1)}</b><span class="boomrij">${[5, 15, 50].map(j => `<figure><img src="${beeld(k, j)}" alt=""><figcaption>${j} jaar</figcaption></figure>`).join('')}</span><small>${esc(E.BOOM[k].gunst)}</small></button>`; }).join('')}</div>`, 'zij');
  document.querySelectorAll('[data-boom]').forEach(b => b.onclick = () => { sluitKaart(); plantBoom(s, b.dataset.boom); melding(`De ${B.dorpsboom.soorten[b.dataset.boom].naam} is geplant.`); if (G.boomPlek == null && s.boom != null) B.naar(s.boom, 40); klaar?.(); bewaarSpel(); });
}
const jarenBoom = () => Math.max(0, G.s.jaar + (G.s.seizoen - 2) / 4 - G.s.boomJaar);
window.KS.boom = k => { if (k) { sluitKaart(); plantBoom(G.s, k); } return [G.s.boom, G.s.boomSoort, jarenBoom(), G.s.pleinVrij?.length]; };

/* ---------- paden die uitslijten: elke dag tellen de echte routes van de lopers ---------- */
function slijt(lijst) {
  const s = G.s, V = s.W.verkeer; if (!V) return; let nieuw = 0;
  for (const l of lijst) if (l.soort === 'mens' && l.route?.length > 1) for (const c of l.route) V[c] += l.heenEnTerug ? .02 : .01;
  for (const l of lijst) if (l.route?.length > 1) for (const c of l.route) if (s.W.weg[c] === 0 && V[c] > WG.WEGP.pad.drempel && !R.rivier[c] && !VAST.has(W.kind[c])) { s.W.weg[c] = 1; G.wegZicht.add(c); nieuw++; }
  if (nieuw) { G.padSync = true; if (!G.padGezien) { G.padGezien = true; advies('pad', 'Waar we elke dag lopen, ontstaat een pad. Daar loont het later om een echte weg te leggen.', [...G.wegZicht].pop()); } }
}

/* ---------- advies van de bewoners: één regel tegelijk, met naam; alleen de eerste keer dat iets nieuw is ---------- */
const RAADNAMEN = ['Eleni', 'Nikos', 'Maria', 'Yannis', 'Sofia', 'Kostas', 'Anna', 'Petros', 'Irini', 'Dimitra', 'Stavros', 'Katerina', 'Manolis', 'Despina'];
G.advies = []; G.adviesGezien = new Set();
/* ---------- het eerste jaar als begeleid hoofdstuk (Thomas 22 dec) ----------
   Eén knop licht op, met één zin erbij. Knoppen die je nog niet nodig hebt, komen pas als ze nodig worden.
   Wat gezien is, staat in s.gids (wordt bewaard). Overslaan: de knop 'Ik weet het al' of ?gids=0. */
const GIDS = [
  { id: 'plan', knop: 'plannen', als: s => G.ritme === 'voorbereiden' && !G.plaatsen, klaar: () => G.gidsKlik === 'plannen' || !!G.plaatsen,
    tekst: 'Het nieuwe seizoen moet nog beginnen. Tik op Plannen en kies wat de bewoners gaan doen. Een akker of een moestuin is een goed begin.' },
  { id: 'begin', knop: 'speel', als: s => G.ritme === 'voorbereiden' && !G.plaatsen && s.gids.includes('plan'), klaar: () => G.ritme === 'uitvoeren',
    tekst: 'Klaar met plannen? Tik op ▶. Dan begint het seizoen en gaan de bewoners aan het werk.' },
  { id: 'werk', knop: 'werk', als: s => G.ritme === 'uitvoeren' && s.projecten.some(p => p.fase !== 'klaar'), klaar: () => G.gidsKlik === 'werk',
    tekst: 'Bij ⚒ Werk zie je wat de bewoners bouwen en wat eerst komt.' },
  { id: 'snel', knop: 'snel', toon: true, als: s => G.ritme === 'uitvoeren' && s.gids.includes('werk') && G.dag >= 3, klaar: () => SNEL !== 1 || G.gidsKlik === 'snel',
    tekst: 'Met deze schuif kies je hoe lang een seizoen duurt. Naar rechts gaat het sneller, naar links trager.' },
  { id: 'kaart', knop: 'kaartKnop', toon: true, als: () => G.vondsten.size > 0 || G.ruines.some(r => r.gevonden), klaar: () => G.gidsKlik === 'kaartKnop',
    tekst: 'Alles wat de verkenners vonden, staat op de kaart van het eiland.' },
  { id: 'ring', knop: 'ring', als: s => s.gids.includes('snel') && G.ritme === 'voorbereiden', klaar: () => G.gidsKlik === 'ring',
    tekst: 'De ring toont hoe het met het dorp gaat: eten, water, werk, wonen. Tik erop als je wil weten wat er ontbreekt.' },
];
const VERBORGEN = ['snel', 'kaartKnop', 'minKnop', 'meterKnop'];   // pas als de gids ze toont, of na het eerste jaar
const gidsUit = () => { try { return /[?&]gids=0/.test(location.search) || localStorage.getItem('kasteelbouwer-gids') === 'klaar'; } catch { return false; } };
function gidsKlaar(s) { s.gids = GIDS.map(g => g.id); G.gidsNu = null; $('gids').hidden = true; document.querySelectorAll('.gids-puls').forEach(e => e.classList.remove('gids-puls')); for (const id of VERBORGEN) if ($(id)) $(id).hidden = false; }
function gidsStap() {
  const s = G.s; if (!s || G.fase !== 'spel') return; s.gids ||= [];
  if (s.gids.length >= GIDS.length || s.jaar >= 1 || gidsUit()) { if (!G.gidsAf) { G.gidsAf = true; gidsKlaar(s); } return; }
  for (const id of VERBORGEN) { const g = GIDS.find(x => x.knop === id); if ($(id)) $(id).hidden = !(g && (s.gids.includes(g.id) || G.gidsNu === g)); }
  const nu = G.gidsNu;
  if (nu && nu.klaar(s)) { s.gids.push(nu.id); G.gidsNu = null; $('gids').hidden = true; $(nu.knop)?.classList.remove('gids-puls'); return; }
  if (nu) { gidsPlaats(); return; }
  if (!$('kaart').hidden || $('eilandkaart')?.hidden === false || !$('dock') || $('dock').hidden) return;   // eerst de open kaart afhandelen
  const g = GIDS.find(x => !s.gids.includes(x.id) && x.als(s)); if (!g) return;
  if (g.klaar(s)) { s.gids.push(g.id); return; }
  G.gidsNu = g; G.gidsKlik = null; const el = $(g.knop); if (!el) return; el.hidden = false; el.classList.add('gids-puls');
  $('gids').innerHTML = `<p>${g.tekst}</p><button class="knop licht klein" id="gidsWeg">Ik weet het al</button>`; $('gids').hidden = false;
  $('gidsWeg').onclick = () => { try { localStorage.setItem('kasteelbouwer-gids', 'klaar'); } catch {} gidsKlaar(s); };
  gidsPlaats();
}
function gidsPlaats() { const g = G.gidsNu, el = g && $(g.knop), b = $('gids'); if (!el || b.hidden) return; b.style.visibility = $('kaart').hidden && $('eilandkaart')?.hidden !== false ? '' : 'hidden'; const r = el.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight;
  const boven = r.top > h + 24, x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  b.style.left = x + 'px'; b.style.top = (boven ? r.top - h - 14 : Math.min(innerHeight - h - 8, r.bottom + 14)) + 'px';
  if (el.closest('#rechts') || el.id === 'ring') { b.style.left = Math.max(8, r.left - w - 14) + 'px'; b.style.top = Math.max(8, r.top + r.height / 2 - h / 2) + 'px'; }
  b.style.setProperty('--pijl', (r.left + r.width / 2 - x) + 'px'); }
setInterval(gidsStap, 600); document.addEventListener('click', e => { const g = G.gidsNu; if (g && e.target.closest?.('#' + g.knop)) { G.gidsKlik = g.knop; setTimeout(gidsStap, 0); } }, true); addEventListener('resize', gidsPlaats);
window.KS.gids = () => ({ gezien: G.s?.gids, nu: G.gidsNu?.id });

function advies(sleutel, tekst, cel, wacht = 0) {
  if (sleutel && G.adviesGezien.has(sleutel)) return; if (sleutel) G.adviesGezien.add(sleutel);
  const naam = RAADNAMEN[(SEED + G.adviesGezien.size * 5) % RAADNAMEN.length];
  G.advies.push({ naam, tekst, cel, t: performance.now() + wacht }); if (G.advies.length > 3) G.advies.splice(1, 1); if (G.advies.length === 1) setTimeout(toonAdvies, wacht);
}
function toonAdvies() {
  while (G.advies.length > 1 && performance.now() - G.advies[0].t > 45000) G.advies.shift(); // verouderde raad overslaan
  const a = G.advies[0], el = $('advies'); if (!a) { el.classList.add('weg'); return; }
  el.innerHTML = `<span class="gezicht">${a.naam[0]}</span><span><b>${a.naam}:</b> ${a.tekst}</span>`; el.classList.remove('weg');
  el.onclick = () => { if (a.kies) toonBoek('kunde'); else if (a.cel != null) B.naar(a.cel, 45); };
  G.s?.kroniek.push({ jaar: G.s.jaar, wat: `${a.naam}: ${a.tekst}` });
  setTimeout(() => { G.advies.shift(); el.classList.add('weg'); setTimeout(toonAdvies, 700); }, G.advies.length > 1 ? 6000 : 9000);
}
window.KS.advies = () => [...G.adviesGezien];
function kundeNieuws(s) {
  for (const n of BW.KU.nieuw(s)) { const L = BW.KU.KUNDE[n.lijn];
    if (n.kiezen) { G.advies.push({ naam: RAADNAMEN[(SEED + 3) % RAADNAMEN.length], tekst: `Met ${L.naam.toLowerCase()} kunnen we nu een richting kiezen. Tik hier.`, kies: true }); if (G.advies.length === 1) toonAdvies(); }
    else if (n.trap >= 1 && n.trap <= 3) advies('k' + n.lijn + n.trap, n.trap === 1 ? `We beginnen met ${L.trappen[0].toLowerCase()}. In het boek zie je wat het dorp al kan.` : `We worden beter: ${L.trappen[n.trap - 1].toLowerCase()} lukt nu. Het werk gaat vlotter.`, s.c); }
}
// weertekens: in de eerste jaren wijst een bewoner er soms op, hoogstens één keer per seizoen
function weerAdvies() {
  const s = G.s, d = G.dagen?.[G.dag], t = d?.tekens?.[0]; if (!t || s.jaar > 2 || (G.weerAdv || 0) >= 5) return;
  const sl = 'weer' + s.jaar + '-' + s.seizoen; if (G.adviesGezien.has(sl) || ((s.jaar * 7 + s.seizoen * 13 + SEED) % 10) < 7) return; G.weerAdv = (G.weerAdv || 0) + 1;
  advies(sl, `${t.teken[0].toUpperCase() + t.teken.slice(1)}. ${t.betekent ? 'Dat betekent meestal ' + t.betekent + '.' : ''}`, s.c);
}

/* ---------- het boek: kunde van het dorp als boom ---------- */
function kundeSvg(s) {
  const K = BW.KU, lijnen = Object.keys(K.KUNDE).filter(l => K.trap(s, l) > 0);
  if (!lijnen.length) return '<p class="klein">Het dorp heeft nog niets geleerd. Wat de bewoners doen, maken ze zich eigen.</p>';
  const RH = 64, W0 = 360, xs = [96, 176, 256], xb = 326, H = lijnen.length * RH + 8;
  const lab = (x, y, txt, cls = 'tn') => { const w = txt.split(' '); if (txt.length <= 11 || w.length < 2) return `<text x="${x}" y="${y}" class="${cls}">${txt}</text>`; const m = Math.ceil(w.length / 2); return `<text x="${x}" y="${y}" class="${cls}"><tspan x="${x}">${w.slice(0, m).join(' ')}</tspan><tspan x="${x}" dy="11">${w.slice(m).join(' ')}</tspan></text>`; };
  let g = '';
  lijnen.forEach((l, i) => { const L = K.KUNDE[l], t = K.trap(s, l), v = K.voortgang(s, l), y = i * RH + 24, kies = K.kanKiezen(s, l), keuze = s.kunde.keuze[l];
    const zicht = k => k <= t || (k === t + 1 && v >= .5) || (k === 4 && (kies || keuze || (t >= 3 && v >= .5)));
    g += `<text x="8" y="${y + 5}" class="kl">${L.naam}</text>`;
    for (let k = 1; k <= 3; k++) { if (!zicht(k)) continue; const x = xs[k - 1];
      if (k > 1) g += `<line x1="${xs[k - 2] + 15}" y1="${y}" x2="${x - 15}" y2="${y}" class="${k <= t ? 'ln' : 'ln open'}"/>`;
      g += `<circle cx="${x}" cy="${y}" r="14" class="${k <= t ? 'kn' : 'kn open'}"/>`;
      if (k === t && t < 3) g += `<circle cx="${x}" cy="${y}" r="19" class="ring" stroke-dasharray="${(v * 119).toFixed(0)} 200" transform="rotate(-90 ${x} ${y})"/>`;
      g += `<text x="${x}" y="${y + 4}" class="nr${k <= t ? '' : ' op'}">${k <= t ? '✓' : '?'}</text>` + (k <= t ? lab(x, y + 28, L.trappen[k - 1]) : ''); }
    if (L.keuze && zicht(4)) Object.entries(L.keuze).forEach(([tk, C], j) => { const yy = y + (j ? 15 : -15);
      g += `<line x1="${xs[2] + 14}" y1="${y}" x2="${xb - 10}" y2="${yy}" class="${keuze === tk ? 'ln' : 'ln open'}"/><circle cx="${xb}" cy="${yy}" r="9" class="${keuze === tk ? 'kn' : keuze ? 'kn dicht' : 'kn open'}${kies ? ' kies' : ''}" data-lijn="${l}" data-tak="${tk}"><title>${C.naam}: ${C.uitleg}</title></circle>`; });
    if (keuze) g += lab(xb, y + 40, L.keuze[keuze].naam, 'tn'); else if (kies) g += `<text x="${xb}" y="${y + 40}" class="tn">kies!</text>`;
  });
  return `<svg class="kunde" viewBox="0 0 ${W0} ${H}" width="100%">${g}</svg>`;
}
function kundeLijst(s, alleen) { const K = BW.KU; return Object.entries(K.KUNDE).filter(([l]) => K.trap(s, l) > 0 && (!alleen || l === alleen)).map(([l, L]) => { const t = K.trap(s, l), k = s.kunde.keuze[l];
  return `<div class="recept"><b>${L.naam}: ${t >= 4 ? L.keuze[k].naam : L.trappen[t - 1]}</b><small>${t >= 4 ? L.keuze[k].uitleg : L.uitleg[t - 1]}</small><small>Het werk gaat ${Math.round((1 - K.factor(s, l)) * 100)} % vlotter dan in het begin.${t < 3 ? ` Volgende trap: ${Math.round(K.voortgang(s, l) * 100)} %.` : ''}</small>${K.kanKiezen(s, l) ? `<div class="rij">${Object.entries(L.keuze).map(([tk, C]) => `<button class="knop licht" data-lijn="${l}" data-tak="${tk}" title="${C.uitleg}">${C.naam}</button>`).join('')}</div><small>${Object.values(L.keuze).map(C => `<b>${C.naam}</b>: ${C.uitleg}`).join(' ')}</small>` : ''}</div>`; }).join(''); }

function toonBoek(deel = G.boekDeel || 'kunde', open = null) {
  const s = G.s, heb = k => !!s?.ambacht?.[k]; G.boekDeel = deel;
  const matChips = P => { const ms = Object.keys({ ...(P.per || {}), ...(P.vast || {}) }); return ms.length ? ms.map(m => `<i title="${MATNAAM[m]}">${BK.MAT_ILL[m] || ''}<em>${MATNAAM[m]}</em></i>`).join('') : '<i><em>alleen handen</em></i>'; };
  const plan = ([k, P]) => { const ms = Object.keys({ ...(P.per || {}), ...(P.vast || {}) }), ok = !P.ambacht || !!s?.ambacht?.[P.ambacht], lijn = BW.KU.PLAN_LIJN[k];
    return { k, naam: P.naam, ill: BK.ILL[k] || BK.ILL.hut, ok, status: !s ? '' : ok ? 'kan nu' : 'nog niet', kort: (GEEFT[k] || '').split('. ')[0].replace(/\.$/, '') + '.', mats: matChips(P),
      lang: `<p>${GEEFT[k] || ''}</p><p><b>Nodig:</b> ${ms.length ? ms.map(m => `${MATNAAM[m]} (${MATBRON[m]})`).join('; ') : 'alleen handen'}.</p>${P.ambacht ? `<p><b>Wie:</b> een ${BW.AMBACHT[P.ambacht].naam.toLowerCase()}${heb(P.ambacht) ? ', die woont al in het dorp' : ' (nog niet in het dorp)'}.</p>` : ''}${lijn ? `<p><b>Kunde:</b> hoort bij ${BW.KU.KUNDE[lijn].naam.toLowerCase()}. Hoe beter het dorp daarin is, hoe vlotter en mooier het werk.</p>` : ''}` }; };
  const land = Object.entries(BW.PLAN).filter(([, P]) => P.land || P.win).map(plan), bouw = Object.entries(BW.PLAN).filter(([, P]) => !P.land && !P.win).map(plan);
  const ambachten = Object.entries(BW.AMBACHT).map(([k, A]) => ({ k, naam: A.naam, ill: BK.AMB_ILL[k] || BK.AMB_ILL.stapelaar, ok: heb(k), status: !s ? '' : heb(k) ? 'woont hier' : 'nog niet', kort: A.geeft[0].toUpperCase() + A.geeft.slice(1) + '.',
    lang: `<p><b>Kan:</b> ${A.geeft}.</p><p>${AMBWANNEER[k] ? `Komt ${AMBWANNEER[k]}.` : 'Is er van in het begin.'}</p><p>Ambachten komen vanzelf wonen als het dorp eraan toe is, hoogstens één per jaar, met het schip in de lente.</p>` }));
  const kunde = () => !s ? '<p class="klein">Zodra het dorp gesticht is, zie je hier wat de bewoners samen leren.</p>' : `<p class="klein">Het dorp leert door te doen. Elke trap maakt het werk vlotter en mooier. Na drie trappen kies je een richting.</p>${kundeSvg(s)}<div class="bkaarten">${Object.entries(BW.KU.KUNDE).filter(([l]) => BW.KU.trap(s, l) > 0).map(([l]) => `<div class="bkaart breed">${BK.KUNDE_ILL[l]}${kundeLijst(s, l)}</div>`).join('')}</div>`;
  const ketenRij = (bron, via, geeft) => { const gebr = [...new Set(geeft.flatMap(m => Object.entries(BW.PLAN).filter(([, P]) => (P.per && m in P.per) || (P.vast && m in P.vast)).map(([k]) => k)))];
    return `<div class="keten"><div class="kstap">${BK.ILL[via] || BK.AMB_ILL.kalkbrander}<small>${bron}</small></div><span class="pijl">→</span><div class="kstap">${geeft.map(m => BK.MAT_ILL[m]).join('')}<small>${geeft.map(m => MATNAAM[m]).join(', ')}</small></div><span class="pijl">→</span><div class="kstap meer">${gebr.slice(0, 5).map(k => `<span title="${BW.PLAN[k].naam}">${BK.ILL[k] || ''}</span>`).join('')}<small>${gebr.map(k => BW.PLAN[k].naam.toLowerCase()).join(', ')}</small></div></div>`; };
  const ketensH = () => `<p class="klein">Van het land naar wat je bouwt. Een winplaats bedient alleen bouwplaatsen binnen ${BW.BEREIK} m; bij het plannen zie je haar bereik als kring.</p>` + ketenRij('Bos → houthakkersplek', 'houthakker', ['hout', 'takken']) + ketenRij('Stenig veld of ruïne → stenen rapen', 'raapplaats', ['raapsteen']) + ketenRij('Klei bij water → leemput', 'leemput', ['leem']) + ketenRij('Raapsteen → kalkoven', 'kalkoven', ['kalk']);
  const el = $('boek'); el.hidden = false;
  el.innerHTML = BK.boekHtml({ land, bouw, ambachten, kunde, ketens: ketensH }, deel, open);
  $('boekDicht').onclick = () => { el.hidden = true; };
  el.querySelectorAll('[data-h]').forEach(b => b.onclick = () => toonBoek(b.dataset.h));
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { toonBoek(deel, open === b.dataset.k ? null : b.dataset.k); el.querySelector('.binhoud').scrollTo(0, 0); });
  el.querySelectorAll('[data-tak]').forEach(b => b.onclick = () => { if (BW.KU.kies(G.s, b.dataset.lijn, b.dataset.tak)) { melding(`Het dorp legt zich toe op ${BW.KU.KUNDE[b.dataset.lijn].keuze[b.dataset.tak].naam.toLowerCase()}.`); toonBoek('kunde'); } });
}
$('boekKnop').onclick = () => toonBoek();
/* volledig scherm: waar de browser het toelaat (iPhone-Safari laat het niet toe voor een pagina) */
{ const el = document.documentElement, kan = el.requestFullscreen || el.webkitRequestFullscreen, vol = () => document.fullscreenElement || document.webkitFullscreenElement;
  $('volKnop').onclick = async () => {
    try { if (vol()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else if (kan) await kan.call(el, { navigationUI: 'hide' }); else throw 0; }
    catch { melding('Deze browser laat geen volledig scherm toe. Op de iPhone: deel → Zet op beginscherm, en open het spel van daar.'); }
  };
  document.addEventListener('fullscreenchange', () => { $('volKnop').textContent = vol() ? '⤡' : '⛶'; });
}
$('kroniekKnop').onclick = () => { const k = G.s.kroniek.slice(-12).reverse(); kaart(`<h2>Kroniek</h2>${k.length ? `<ul>${k.map(x => `<li>Jaar ${x.jaar + 1}: ${esc(x.wat)}</li>`).join('')}</ul>` : '<p>Nog niets opgeschreven.</p>'}<div class="rij"><button class="knop licht" id="ok">Sluiten</button></div>`, 'zij'); $('ok').onclick = sluitKaart; };
$('geluid').onclick = async () => { G.geluidAan = !G.geluidAan; try { await B.geluid?.(G.geluidAan); } catch {} $('geluid').style.opacity = G.geluidAan ? 1 : .5; };

/* ---------- testhaken ---------- */
window.KS.kies = () => { if (G.fase === 'aankomst') { sluitKaart(); uitladen(); } return TOP; };
window.KS.verken = c => stuurVerkenners(c ?? TOP[0]);
// testhaak: snel n jaar doorspelen zonder te wachten (voor beeldtests van dorpen van 10-20 jaar). Een eenvoudige speler volgt de wensen, zoals 'braaf' in eco/speel.mjs.
window.KS.speelJaren = async (n = 10, opt = {}) => {
  if (!G.s || G.fase !== 'spel') return 'eerst stichten (fase spel)';
  const WP = { wonen: 'hut', water: 'put', voorraad: 'graanschuur', samen: 'plein', warmte: 'houthakker' }, doel = G.s.jaar + n, extra = opt.extra || ['akker', 'tuin', 'weide'];
  const dichtst = soort => { let b = -1; for (let i = 0; i < W.N; i++) if (G.s.dist[i] <= 26 && !geldig(soort, i) && (b < 0 || G.s.reis.d[i] < G.s.reis.d[b])) b = i; return b; };
  const zet = soort => { const P = BW.PLAN[soort]; if (!P || (P.ambacht && !G.s.ambacht[P.ambacht] && !P.altijd)) return; const c = dichtst(soort); if (c >= 0) BW.plan(G.s, soort, [c], { toch: true }); };
  let veilig = 0; const SNEL0 = SNEL; G.snelTest = true;
  while (G.s.jaar < doel && veilig++ < n * 80) {
    sluitKaart(); G.wensKaart = null; G.queesteKaart = null;
    if (G.ritme === 'voorbereiden') {
      const s = G.s;
      for (const w of s.wensen.slice(0, 2)) { let soort = WP[w]; if (soort === 'hut' && s.mensen > 18) soort = 'huis'; if (soort) zet(soort); }
      if (s.huizen * s.p.huis.plaats < s.mensen + 2) zet(s.mensen > 18 ? 'huis' : 'hut');
      if ((veilig & 3) === 0) zet(extra[veilig % extra.length]);
      beginSeizoen();
    }
    volgendeDag();
    if (veilig % 6 === 0) await new Promise(r => setTimeout(r, 0));
  }
  SNEL = SNEL0; G.snelTest = false; sluitKaart(); syncLand(); hud();
  return { jaar: G.s.jaar, mensen: Math.round(G.s.mensen), huizen: G.s.huizen, projecten: G.s.projecten.length };
};
window.KS.loop = sec => { for (let t = 0; t < sec; t += .1) verkennerStap(.1); return G.verkenners.map(v => [Math.round(v.pos), v.pad.length, v.terug]); };
window.KS.vaar = () => startVaart();
window.KS.tik = n => { for (let k = 0; k < n; k++) dagTik(); return { fase: G.fase, dag: G.kampDag, ontdekt: G.ontdekt.reduce((a, v) => a + (v > 0), 0), plekken: G.plekken.length }; };
window.KS.trek = c => { startTrek(c ?? TOP[0]); G.loopt = false; return G.trek?.route.length; };
window.KS.hut = c => { const P = G.plaatsen; if (!P?.start) return 'geen'; c = c ?? (BW.PLAN[P.soort].win ? (() => { const s = G.s; let b = -1; for (let i = 0; i < W.N; i++) if (!geldig(P.soort, i) && (b < 0 || s.reis.d[i] < s.reis.d[b])) b = i; return b; })() : window.KS.vrij('hut', 1)); P.cellen = [c]; tekenMarkers(); toonSpook(); raming(); G.bevestig?.(); return c; };
window.KS.sticht = c => { if (G.fase === 'aankomst') window.KS.kies(); aangekomen(c ?? TOP[0]); window.KS.startKies(0); for (let k = 0; k < 5; k++) window.KS.hut(); G.loopt = false; return G.fase; };
window.KS.TOP = TOP; window.KS.kaart = KAART; window.KS.volg = id => startVolg(id ?? G.verkenners[0]?.id);
window.KS.dagen = n => { for (let k = 0; k < n; k++) volgendeDag(); hud(); return { seizoen: G.s.seizoen, zes: KL.ZES[KL.zesde(KL.jdag(G.s))].naam, jdag: G.s.jdag, jaar: G.s.jaar, dag: G.dag }; };
window.KS.plan = (soort, cellen, toch = true) => { const r = BW.plan(G.s, soort, cellen, { toch }); tekenWerven(G.s); return r.ok ? r.raming : r.waarom; };
window.KS.kijk = (cel, d = 40) => { const P = G.plaatsen; G.plaatsen = null; try { cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: 1, clientY: 1, pointerId: 1 })); } catch {} try { cv.dispatchEvent(new PointerEvent('pointerup', { clientX: 300, clientY: 300, pointerId: 1 })); } catch {} G.plaatsen = P; B.naar(cel, d, true); };
window.KS.vrij = (soort, min = 2) => { for (let i = 0; i < W.N; i++) if (hexD(i, G.s.c) >= min && G.s.dist[i] <= 5 && !geldig(soort, i)) return i; return -1; };
window.KS.verhuis = (soort, cel) => (verhuisWin(soort, cel, 'Test.'), [...G.s.win].map(([c, g]) => c + ':' + g.join('/')));
LOOPT = true; window.__klaar = true;
window.KS.geldig = geldig; window.KS.weiger = weiger;
// testhaak: schermpositie van een cel (na B.naar met direct=true)
window.KS.scherm = cel => { B.camera.updateMatrixWorld(); const [x, y, z] = B.celXYZ(cel), v = new THREE.Vector3(x, y + .3, z).project(B.camera), r = cv.getBoundingClientRect(); return v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1 ? null : [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; };
window.KS.hexD = hexD; window.KS.reisKamp = reisKamp; window.KS.LAND = LAND; window.KS.SNEL = () => SNEL; window.KS.zetSnel = x => zetSnel(x); window.KS.wachtAanvoer = () => wachtAanvoer(); window.KS.dagS = () => dagS(); window.KS.landingCel = landing; window.KS.kampCel = kamp;

/* ---------- meter (?meter): om op een iPhone te zien hoe zwaar het spel is. Safari geeft geen JS-geheugen;
   daarom tellen we wat op de grafische kaart staat (geometrie en texturen, geschat in MB) en de beelden per seconde. ---------- */
function startMeter() {
  if ($('meter')) { $('meter').hidden = !$('meter').hidden; return; }
  const el = document.createElement('div'); el.id = 'meter'; el.style.cssText = 'position:fixed;left:8px;top:calc(env(safe-area-inset-top) + 92px);z-index:4;font:10px/1.3 ui-monospace,monospace;background:rgba(0,0,0,.62);color:#fff;padding:6px 8px;border-radius:8px;pointer-events:none;white-space:pre';
  document.body.appendChild(el);
  let n = 0, t0 = performance.now(), fps = 0, gpu = 0, piek = { fps: 99, gpu: 0, heap: 0 }, tel = 0;
  const schat = () => { const gezien = new Set(); let b = 0; B.scene.traverse(o => { const g = o.geometry; if (g && !gezien.has(g)) { gezien.add(g); for (const a of Object.values(g.attributes || {})) b += a.array?.byteLength || 0; if (g.index) b += g.index.array.byteLength; }
    const m = o.material; for (const mm of Array.isArray(m) ? m : m ? [m] : []) for (const v of Object.values(mm)) if (v?.isTexture && !gezien.has(v) && v.image) { gezien.add(v); b += (v.image.width || 0) * (v.image.height || 0) * 4 * 1.33; } }); return b / 1048576; };
  const tik = () => { n++; const t = performance.now(); if (t - t0 >= 1000) { fps = n * 1000 / (t - t0); n = 0; t0 = t; if (tel++ % 5 === 0) gpu = schat();
      const inf = B.renderer?.info, heap = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null;
      if (tel > 3) { piek.fps = Math.min(piek.fps, fps); piek.gpu = Math.max(piek.gpu, gpu); if (heap) piek.heap = Math.max(piek.heap, heap); }
      el.textContent = `${fps.toFixed(0)} beelden/s (laagste ${piek.fps.toFixed(0)})\n${inf ? `${window.__tris ? (Object.values(window.__tris()).reduce((x, y) => x + y, 0) / 1e6).toFixed(2) : (inf.render.triangles / 1e6).toFixed(2)} M driehoeken in beeld\n${inf.memory.geometries} geometrieën · ${inf.memory.textures} texturen\n` : ''}grafisch ≈ ${gpu.toFixed(0)} MB (hoogste ${piek.gpu.toFixed(0)})\n${heap ? `JS-geheugen ${heap.toFixed(0)} MB (hoogste ${piek.heap.toFixed(0)})` : 'JS-geheugen: niet zichtbaar in Safari'}${G.s ? `\n${G.s.mensen | 0} mensen · jaar ${G.s.jaar + 1}` : ''}`; }
    requestAnimationFrame(tik); };
  requestAnimationFrame(tik);
}
if (/[?&]meter\b/.test(location.search) || localStorage.getItem('kasteelbouwer-meter') === '1') startMeter();
$('kaartKnop').onclick = () => KAART.wissel(); $('volgStop').onclick = () => stopVolg();
addEventListener('keydown', e => { if (e.target.closest?.('input,textarea')) return; const t = e.key.toLowerCase();
  if (t === 'm') KAART.wissel(); else if (t === 'v') { G.toonVind = !G.toonVind; try { localStorage.setItem('kasteelbouwer-vind', G.toonVind ? '1' : '0'); } catch {} melding(G.toonVind ? 'De vindplaatsen staan in de wereld (V om te verbergen).' : 'Vindplaatsen verborgen; je vindt ze op de kaart (M).'); } else if (t === 'escape' && KAART.isOpen) KAART.sluit(); });
$('meterKnop').onclick = () => { startMeter(); try { localStorage.setItem('kasteelbouwer-meter', $('meter').hidden ? '0' : '1'); } catch {} };
/* interface maximaal of minimaal (knop ◧), onthouden */
function zetMinimaal(aan) { document.body.classList.toggle('minimaal', aan); $('minKnop').textContent = aan ? '◨' : '◧'; try { localStorage.setItem('kasteelbouwer-minimaal', aan ? '1' : '0'); } catch {} }
$('minKnop').onclick = () => { zetMinimaal(!document.body.classList.contains('minimaal')); melding(document.body.classList.contains('minimaal') ? 'Minder op het scherm. Tik op ◨ voor alles.' : 'Alles op het scherm.'); };
try { if (localStorage.getItem('kasteelbouwer-minimaal') === '1') zetMinimaal(true); } catch {}
