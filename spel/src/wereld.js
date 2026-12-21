/* Wereldproef: de vallei vrij verkennen. Sleep = zwerven, twee vingers of rechts slepen = draaien, knijpen of scroll = zoomen. */
import { generateWorld } from './worldgen.js';
import { WorldView } from './world3d.js';
import { CELL_M } from './voxelize.js';
import { SQ3 } from './core.js';

const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search);
let seed = +(q.get('seed') || 1);
let world = generateWorld(seed), view = new WorldView($('c'), world, { preserve: q.has('shot') });
const P = view.params;
const fmt = { tijd: v => (v < 35 ? 'middag' : v < 62 ? 'namiddag' : v < 85 ? 'schemer' : 'nacht'), haze: v => v + '%', licht: v => v + '%', detail: v => v + '%' };
function bind() {
  for (const k of ['tijd', 'haze', 'licht', 'detail']) {
    const el = $(k); if (q.get(k)) el.value = q.get(k);
    const apply = () => { const v = +el.value; $('o-' + k).textContent = fmt[k](v); if (k === 'tijd') P.tijd = v / 100; else if (k === 'detail') P.detail = v / 100; else P[k] = v; };
    el.oninput = apply; apply();
  }
}
bind();
function size() { const r = $('stage').getBoundingClientRect(); view.resize(r.width, r.height); }
addEventListener('resize', size); size();

const cellPos = i => [((i % world.W) + .5 * ((i / world.W | 0) & 1)) * CELL_M, (i / world.W | 0) * SQ3 / 2 * CELL_M];
function goTo(g) {
  const c = view.cam;
  if (g === 'fort') { [c.tx, c.tz] = cellPos(world.fort.cell); c.dist = 70; c.el = .55; }
  if (g === 'dorp') { const v = world.villages[(goTo.k = ((goTo.k || 0) + 1) % world.villages.length)]; [c.tx, c.tz] = cellPos(v.seedCell); c.dist = 45; c.el = .5; }
  if (g === 'ver') { c.tx = view.worldW / 2; c.tz = view.worldD / 2; c.dist = 520; c.el = .75; }
  if (g === 'straat') { c.dist = 9; c.el = .22; }
}
for (const b of document.querySelectorAll('#goto button')) b.onclick = () => goTo(b.dataset.g);
$('seed').onclick = () => { seed++; location.search = '?seed=' + seed; };
$('gear').onclick = () => { const p = $('panel'); p.hidden = !p.hidden; $('gear').setAttribute('aria-expanded', !p.hidden); };
if (innerWidth < 700) { $('panel').hidden = true; $('gear').setAttribute('aria-expanded', false); }
if (q.get('go')) goTo(q.get('go'));
for (const k of ['tx', 'tz', 'dist', 'az', 'el']) if (q.get(k)) view.cam[k] = +q.get(k);

// zwerven, draaien, zoomen
const ptr = new Map(); let pinch0 = 0, dist0 = 0, ang0 = 0, az0 = 0, mode = 'pan';
const stage = $('stage');
stage.addEventListener('contextmenu', e => e.preventDefault());
stage.addEventListener('pointerdown', e => { ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); stage.setPointerCapture(e.pointerId); mode = e.button === 2 || e.shiftKey ? 'rot' : 'pan'; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = view.cam.dist; ang0 = Math.atan2(b.y - a.y, b.x - a.x); az0 = view.cam.az; } });
stage.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  const c = view.cam;
  if (ptr.size === 1) {
    if (mode === 'rot') { c.az -= dx * .006; c.el = Math.max(.08, Math.min(1.45, c.el + dy * .005)); }
    else { const k = c.dist / view.vh * 1.6, s = Math.sin(c.az), co = Math.cos(c.az); c.tx -= (dx * co + dy * s / Math.max(.35, Math.sin(c.el))) * k; c.tz -= (-dx * s + dy * co / Math.max(.35, Math.sin(c.el))) * k; clampTarget(); }
  } else if (ptr.size === 2) {
    const [a, b] = [...ptr.values()]; c.dist = Math.max(4, Math.min(900, dist0 * pinch0 / Math.max(10, Math.hypot(a.x - b.x, a.y - b.y))));
    c.az = az0 - (Math.atan2(b.y - a.y, b.x - a.x) - ang0); c.el = Math.max(.08, Math.min(1.45, c.el + dy * .002));
  }
});
const up = e => ptr.delete(e.pointerId); stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
stage.addEventListener('wheel', e => { e.preventDefault(); view.cam.dist = Math.max(4, Math.min(900, view.cam.dist * Math.exp(e.deltaY * .0012))); }, { passive: false });
addEventListener('keydown', e => { const c = view.cam, k = c.dist * .05; if (e.key === 'q') c.az += .1; if (e.key === 'e') c.az -= .1; if (e.key === 'w') { c.tx -= Math.sin(c.az) * k; c.tz -= Math.cos(c.az) * k; } if (e.key === 's') { c.tx += Math.sin(c.az) * k; c.tz += Math.cos(c.az) * k; } clampTarget(); });
function clampTarget() { const c = view.cam; c.tx = Math.max(0, Math.min(view.worldW, c.tx)); c.tz = Math.max(0, Math.min(view.worldD, c.tz)); }

let last = performance.now(), fr = 0, ft = 0, fps = 0;
window.__view = view; window.__world = world; window.__stop = false;
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!window.__stop) view.frame(dt);
  fr++; ft += dt; if (ft > 1) { fps = Math.round(fr / ft); fr = 0; ft = 0; }
  $('hud').textContent = `${fps} beelden/s · ${(view.stats.tris / 1000).toFixed(0)}k driehoeken · zicht ${Math.round(view.cam.dist)} m · ${world.houses.length} huizen in ${world.villages.length} dorpen`;
  requestAnimationFrame(loop);
}
window.__step = (dt = 1 / 30, n = 1) => { for (let k = 0; k < n; k++) view.frame(dt); };
window.__settle = (max = 200) => { let k = 0; while (k++ < max) { view.frame(1 / 30); if (view.settled()) { for (let j = 0; j < 20; j++) view.frame(1 / 30); return k; } } return -1; };
requestAnimationFrame(loop);
