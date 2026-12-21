/* Stijlproeven: dezelfde bouwplaats in drie stijlen, met schuiven en een promptknop. */
import { parseLevel, newState, place } from './core.js';
import { SITE } from './site.js';
import { World3D } from './render3d.js';
import { Diorama } from './render2d.js';
import { Foreground } from './overlay.js';

const $ = id => document.getElementById(id);
const lv = parseLevel(SITE), st = newState(lv);
for (const [t, x, y, r] of SITE.build) place(st, t, x, y, r || 0);

const P = { vBouw: 12, vTerrein: 10, vBomen: 10, helling: 70, stenen: 50, style: 'illu', mist: 55, licht: 45, parallax: 60, angle: 38, night: 20, season: 'herfst', rain: false, cut: false, az: -0.62, zoom: 1.3 };
try { Object.assign(P, JSON.parse(localStorage.getItem('kb-proef') || '{}')); } catch (e) {}
const q = new URLSearchParams(location.search); for (const k of ['style', 'season']) if (q.get(k)) P[k] = q.get(k); for (const k of ['mist', 'licht', 'parallax', 'angle', 'night', 'az', 'vBouw', 'vTerrein', 'vBomen', 'helling', 'stenen']) if (q.get(k)) P[k] = +q.get(k);

const c3 = $('c3'), c2 = $('c2');
let w3 = null, w2 = null, cur = null; const fg = new Foreground($('fg'));
const NOTES = {
  illu: 'Losse stenen in metselverband, kantelen aan de buitenkant, leien kegeldaken, echte schaduwen van de maan en flakkerende fakkels.',
  voxel: 'Alles uit blokjes met zachte hoekschaduw, zoals het Voxelkamer-prototype. Gebouwen, terrein en bomen hebben elk hun eigen blokgrootte; hellingen kunnen glad. Muren aan de kant van de camera worden afgesneden zodat je binnen kijkt.',
  paint: 'Getekend zoals Bliksem op het grasveld: geschilderde grond, lichtkaart op lage resolutie, mistbanken en losse achtergrondlagen voor diepte.',
};
function params3() { return { mist: P.mist, licht: P.licht, parallax: P.parallax, angle: P.angle, az: P.az, zoom: P.zoom, night: P.night / 100, season: P.season, rain: P.rain ? 1 : 0, snow: P.season === 'winter' && P.rain ? 1 : 0, cut: P.style === 'voxel' ? (P.cut || true) : P.cut, vBouw: P.vBouw, vTerrein: P.vTerrein, vBomen: P.vBomen, helling: P.helling, stenen: P.stenen }; }
function setStyle(s) {
  P.style = s; save();
  for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-pressed', b.dataset.s === s);
  $('note').textContent = NOTES[s]; $('voxset').hidden = s !== 'voxel';
  if (s === 'paint') {
    c3.hidden = true; c2.hidden = false;
    if (!w2) w2 = new Diorama(c2);
    w2.build(lv, st, params3()); cur = w2;
  } else {
    c2.hidden = true; c3.hidden = false;
    if (w3) { w3.dispose(); w3 = null; }
    w3 = new World3D(c3, { style: s, preserve: true }); w3.params.season = P.season;
    sizeAll(); w3.build(lv, st, params3()); cur = w3;
  }
  sizeAll();
  window.__proef = { world: cur, P };
}
function sizeAll() { const r = $('stage').getBoundingClientRect(); fg.resize(r.width, r.height); if (w3) w3.resize(r.width, r.height); if (w2) w2.resize(r.width, r.height); }
addEventListener('resize', sizeAll);
function save() { try { localStorage.setItem('kb-proef', JSON.stringify(P)); } catch (e) {} }

// schuiven
const fmt = { mist: v => v + '%', licht: v => v + '%', parallax: v => v + '%', angle: v => v + '°', night: v => v + '%' };
for (const k of ['mist', 'licht', 'parallax', 'angle', 'night']) {
  const el = $(k); el.value = P[k]; $('o-' + k).textContent = fmt[k](P[k]);
  el.addEventListener('input', () => { P[k] = +el.value; $('o-' + k).textContent = fmt[k](P[k]); cur?.setParams(params3()); save(); });
}
const VK = { vBouw: v => v + '', vTerrein: v => v + '', vBomen: v => v + '', helling: v => v + '%', stenen: v => v + '%' };
for (const k in VK) {
  const el = $(k); el.value = P[k]; $('o-' + k).textContent = VK[k](P[k]);
  el.addEventListener('input', () => { P[k] = +el.value; $('o-' + k).textContent = VK[k](P[k]); });
  el.addEventListener('change', () => { save(); if (P.style === 'voxel') cur?.setParams(params3()); });
}
$('season').value = P.season; $('season').addEventListener('change', e => { P.season = e.target.value; save(); cur?.setParams(params3()); });
$('rain').checked = P.rain; $('rain').addEventListener('change', e => { P.rain = e.target.checked; save(); cur?.setParams(params3()); });
$('cut').checked = P.cut; $('cut').addEventListener('change', e => { P.cut = e.target.checked; save(); cur?.setParams(params3()); });
$('gear').addEventListener('click', () => { const p = $('panel'); p.hidden = !p.hidden; $('gear').setAttribute('aria-expanded', !p.hidden); });
for (const b of document.querySelectorAll('#tabs button')) b.addEventListener('click', () => setStyle(b.dataset.s));

// promptknop
const NAMES = { illu: 'A · Illustratief 3D', voxel: 'B · Voxel 35° met afgesneden muren', paint: 'C · Geschilderde 2,5D-diorama' };
$('copy').addEventListener('click', async () => {
  const txt = `Kasteelbouwer, mijn stijlkeuze: ${NAMES[P.style]}. Mist ${P.mist}%, licht ${P.licht}%, parallax ${P.parallax}%, camerahoek ${P.angle}°, nacht ${P.night}%, seizoen ${P.season}${P.rain ? ', met regen' : ''}${P.cut ? ', afgesneden muren aan' : ''}. ${P.style === 'voxel' ? `Voxels per vak: gebouwen ${P.vBouw}, terrein ${P.vTerrein}, bomen ${P.vBomen}; hellingen glad ${P.helling}%, variatie in stenen ${P.stenen}%. ` : ''}Kijkrichting ${Math.round(((P.az * 180 / Math.PI) % 360 + 360) % 360)}°, zoom ${P.zoom.toFixed(2)}.`;
  let ok = false; try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {}
  if (!ok) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); }
  toast(ok ? 'Gekopieerd. Plak het in de thread.' : txt);
});
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }

// draaien en zoomen
const ptr = new Map(); let pinch0 = 0, zoom0 = 1;
$('stage').addEventListener('pointerdown', e => { ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); $('stage').setPointerCapture(e.pointerId); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = P.zoom; } });
$('stage').addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return;
  if (ptr.size === 1) { P.az -= (e.clientX - p.x) * .006; P.angle = Math.max(22, Math.min(65, P.angle + (e.clientY - p.y) * .12)); $('angle').value = Math.round(P.angle); $('o-angle').textContent = Math.round(P.angle) + '°'; cur?.setParams(params3()); }
  p.x = e.clientX; p.y = e.clientY;
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; P.zoom = Math.max(.6, Math.min(2.6, zoom0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch0)); cur?.setParams(params3()); }
});
const up = e => { ptr.delete(e.pointerId); save(); };
$('stage').addEventListener('pointerup', up); $('stage').addEventListener('pointercancel', up);
$('stage').addEventListener('wheel', e => { e.preventDefault(); P.zoom = Math.max(.6, Math.min(2.6, P.zoom * Math.exp(-e.deltaY * .001))); cur?.setParams(params3()); }, { passive: false });

// korrel
{ const g = $('grain'), x = g.getContext('2d'); g.width = 256; g.height = 256; const d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); g.style.imageRendering = 'pixelated'; }

// lus
let last = performance.now(), fpsT = 0, frames = 0;
window.__stop = false;
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!window.__stop && cur) { cur.frame(dt); fg.draw(dt, P.az, P.parallax, P.zoom); }
  frames++; fpsT += dt; if (fpsT > 1) { $('fps').textContent = Math.round(frames / fpsT) + ' beelden/s'; frames = 0; fpsT = 0; }
  requestAnimationFrame(loop);
}
window.__step = (dt = 1 / 30, n = 1) => { for (let k = 0; k < n; k++) { cur.frame(dt); fg.draw(dt, P.az, P.parallax, P.zoom); } };
if (innerWidth < 700) { $('panel').hidden = true; $('gear').setAttribute('aria-expanded', false); }
setStyle(P.style);
requestAnimationFrame(loop);
