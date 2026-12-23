// Lopen over het land: goedkoopste weg naar een doel, slijtage door gebruik, aangelegde paden.
import { STAP, X0, Z0, NX, NZ, rasterHoogte as H, zeeCel, beekCel, klem } from './land.js';

const N = NX * NZ;
export const celVan = (x, z) => klem(Math.round((z - Z0) / STAP), 0, NZ - 1) * NX + klem(Math.round((x - X0) / STAP), 0, NX - 1);
export const celX = c => X0 + (c % NX) * STAP, celZ = c => Z0 + ((c / NX) | 0) * STAP;
const BUUR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

let dicht = null, nat = null; // één keer opzoeken: waar niemand loopt, en waar je door de beek stapt
export function herzien() { dicht = Uint8Array.from({ length: N }, (_, k) => zeeCel(k)); nat = Float32Array.from({ length: N }, (_, k) => beekCel(k)); }
herzien();
export function nieuwNet() {
  return { pad: new Uint8Array(N), blok: new Uint8Array(N), slijt: new Float32Array(N), velden: new Map() };
}
export const vergeet = net => net.velden.clear();

function maakVeld(net, doel) { // vanuit het doel naar buiten rekenen: elke cel weet dan haar volgende stap
  const kost = new Float64Array(N).fill(1e9), volg = new Int32Array(N).fill(-1), hoop = [[0, doel]];
  kost[doel] = 0;
  const op = e => { let i = hoop.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (hoop[p][0] <= e[0]) break; hoop[i] = hoop[p]; i = p; } hoop[i] = e; };
  const af = () => { const top = hoop[0], e = hoop.pop(); if (hoop.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= hoop.length) break; if (k + 1 < hoop.length && hoop[k + 1][0] < hoop[k][0]) k++; if (hoop[k][0] >= e[0]) break; hoop[i] = hoop[k]; i = k; } hoop[i] = e; } return top; };
  while (hoop.length) {
    const [k, c] = af(); if (k > kost[c]) continue;
    const i = c % NX, j = (c / NX) | 0;
    for (const [di, dj, d] of BUUR) {
      const a = i + di, b = j + dj; if (a < 1 || b < 1 || a >= NX - 1 || b >= NZ - 1) continue;
      const n = b * NX + a, h = H[n]; if (dicht[n]) continue;
      const s = Math.abs(h - H[c]) / (d * STAP);
      let w = d * STAP * (1 + s * 3.5 + (s > .55 ? 14 : 0));
      w *= net.pad[n] ? .62 : net.slijt[n] > .5 ? .85 : 1;
      if (net.blok[n]) w *= 9; // binnen de omheining: enkel wie er moet zijn
      w += nat[n];
      if (k + w < kost[n]) { kost[n] = k + w; volg[n] = c; op([k + w, n]); }
    }
  }
  return volg;
}
export function veldNaar(net, x, z) {
  const c = celVan(x, z); let v = net.velden.get(c);
  if (!v) { if (net.velden.size > 70) net.velden.delete(net.velden.keys().next().value); net.velden.set(c, v = maakVeld(net, c)); }
  return v;
}
export function route(net, ax, az, bx, bz) { // punten van a naar b
  const v = veldNaar(net, bx, bz), uit = [[ax, az]]; let c = celVan(ax, az), n = 0;
  while (v[c] >= 0 && n++ < 400) { c = v[c]; uit.push([celX(c), celZ(c)]); }
  if (n) uit.pop(); uit.push([bx, bz]); return uit;
}
export const lengte = p => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);

const TEMPO = 3.3; // m/s in speltijd: een seizoen duurt maar twee minuten
// te steil om te lopen: mensen klauteren met handen en voeten, dus traag; dieren (dier) stappen gewoon door
export const snelheid = (net, c, s, last, modder, dier) => TEMPO * (net.pad[c] ? 1.4 : (net.slijt[c] > .5 ? 1.1 : 1) * (modder ? .7 : 1)) * (1 - klem(s * .7, 0, .55)) * (s > .7 && !dier ? .4 : 1) * (last ? .85 : 1);

// één stap naar het doel; geeft true bij aankomst
export function loop(net, w, x, z, dt, modder, traag = 1) {
  const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz);
  if (d < .25) { w.x = x; w.z = z; return true; }
  let tx = x, tz = z; const c = celVan(w.x, w.z);
  if (d > 4) {
    const v = veldNaar(net, x, z); let n = v[c];
    if (n >= 0) { if (Math.hypot(celX(n) - w.x, celZ(n) - w.z) < 1.3 && v[n] >= 0) n = v[n]; if (v[n] >= 0) n = v[n]; tx = celX(n) + (w.dx || 0); tz = celZ(n) + (w.dz || 0); }
  }
  const ex = tx - w.x, ez = tz - w.z, e = Math.hypot(ex, ez) || 1, m = celVan(w.x + ex / e * 2, w.z + ez / e * 2);
  const st = Math.min(e, snelheid(net, c, Math.abs(H[m] - H[c]) / STAP, w.last, modder, w.gezin == null && !w.kind) * traag * dt);
  w.x += ex / e * st; w.z += ez / e * st; w.hoek = Math.atan2(ex, ez);
  if (w.cel !== c) { w.cel = c; if (!w.kind) net.slijt[c] = Math.min(1.6, net.slijt[c] + .022); }
  return d < .5;
}
