// Lopen over het land: goedkoopste weg naar een doel, slijtage door gebruik, aangelegde paden.
import { ernaast, schuif } from './ruimte.js';
import * as LAND from './land.js';
import { STAP, X0, Z0, NX, NZ, rasterHoogte as H, hoogte, zeeCel, beekCel, klem } from './land.js';

const N = NX * NZ;
export const celVan = (x, z) => klem(Math.round((z - Z0) / STAP), 0, NZ - 1) * NX + klem(Math.round((x - X0) / STAP), 0, NX - 1);
export const celX = c => X0 + (c % NX) * STAP, celZ = c => Z0 + ((c / NX) | 0) * STAP;
const BUUR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

// Hoe steil het mag zijn (1 = 45 graden). Mensen lopen om een rotswand heen; een hond en een geit kunnen meer, elk tot een grens.
export const KLIM = { mens: .85, hond: 1, geit: 1.7 };
const KLAUTER = .78; // vanaf dit deel van de grens gaat het traag
let dicht = null, nat = null, steil = null; // één keer opzoeken: waar niemand loopt, waar je door de beek stapt en hoe steil het is
let ruig = null; // waar een struik staat: daar loopt niemand door als het anders kan
export function herzien() { ruig = new Uint8Array(N); for (const p of LAND.STRUIKEN || []) { const c = celVan(p.x, p.z); if (Math.hypot(celX(c) - p.x, celZ(c) - p.z) < 1.15) ruig[c] = 1; } dicht = Uint8Array.from({ length: N }, (_, k) => zeeCel(k)); nat = Float32Array.from({ length: N }, (_, k) => beekCel(k)); steil = Float32Array.from({ length: N }, (_, k) => { const x = celX(k), z = celZ(k); let m = 0; for (const [a, b] of [[0, 0], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) m = Math.max(m, Math.hypot(hoogte(x + a + .5, z + b) - hoogte(x + a - .5, z + b), hoogte(x + a, z + b + .5) - hoogte(x + a, z + b - .5))); return m; }); }
herzien();
export function nieuwNet() {
  return { pad: new Uint8Array(N), blok: new Uint8Array(N), vol: new Uint8Array(N), muren: [], slijt: new Float32Array(N), velden: new Map() };
}
export const vergeet = net => net.velden.clear();

function maakVeld(net, doel, klim) { // vanuit het doel naar buiten rekenen: elke cel weet dan haar volgende stap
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
      if (s > klim || steil[n] > klim) w += d * STAP * (30 + 60 * (Math.max(s, steil[n]) - klim)); // enkel als er echt geen andere weg is
      else if (steil[n] > KLAUTER * klim) w += d * STAP * 1.6; // klauteren: traag, dus enkel als het een flinke omweg spaart
      w *= net.pad[n] ? .62 : net.slijt[n] > .5 ? .85 : 1;
      if (net.blok[n]) w *= 9; // binnen de omheining: enkel wie er moet zijn
      if (ruig[n] && !net.pad[n]) w *= 2.6;
      if (net.vol[n]) w *= 12; // hier staat iets: eromheen
      w += nat[n];
      if (k + w < kost[n]) { kost[n] = k + w; volg[n] = c; op([k + w, n]); }
    }
  }
  return volg;
}
export function veldNaar(net, x, z, klim = KLIM.mens) {
  const c = celVan(x, z), sl = c + klim * 1e6; let v = net.velden.get(sl);
  if (!v) { if (net.velden.size > 70) net.velden.delete(net.velden.keys().next().value); net.velden.set(sl, v = maakVeld(net, c, klim)); }
  return v;
}
export function route(net, ax, az, bx, bz) { // punten van a naar b
  const v = veldNaar(net, bx, bz), uit = [[ax, az]]; let c = celVan(ax, az), n = 0;
  while (v[c] >= 0 && n++ < 400) { c = v[c]; uit.push([celX(c), celZ(c)]); }
  if (n) uit.pop(); uit.push([bx, bz]); return uit;
}
export const lengte = p => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);

const TEMPO = 3.3; // m/s in speltijd: een seizoen duurt maar twee minuten
export const snelheid = (net, c, s, last, modder) => TEMPO * (net.pad[c] ? 1.4 : (net.slijt[c] > .5 ? 1.1 : 1) * (modder ? .7 : 1)) * (1 - klem(s * .7, 0, .55)) * (last ? .85 : 1);

// ligt een doel op een steile wand, dan is het dichtste punt goed waar je wel kunt staan
export function staplek(x, z, klim = KLIM.mens) {
  const c = celVan(x, z); if (steil[c] <= klim && !dicht[c]) return [x, z];
  const i = c % NX, j = (c / NX) | 0; let b = null;
  for (let dj = -7; dj <= 7; dj++) for (let di = -7; di <= 7; di++) { const a = i + di, k = j + dj; if (a < 1 || k < 1 || a >= NX - 1 || k >= NZ - 1) continue; const n = k * NX + a; if (steil[n] > klim || dicht[n]) continue; const d = Math.hypot(celX(n) - x, celZ(n) - z) + Math.abs(H[n] - H[c]) * .8; if (!b || d < b[0]) b = [d, celX(n), celZ(n)]; }
  return b ? [b[1], b[2]] : [x, z];
}
// de plek op het droge vanwaar het samen met de rest van de weg het kortst is
function droog(v, x, z) {
  const c = celVan(x, z), i = c % NX, j = (c / NX) | 0; let b = -1, bd = 1e9;
  for (let dj = -8; dj <= 8; dj++) for (let di = -8; di <= 8; di++) { const a = i + di, k = j + dj; if (a < 1 || k < 1 || a >= NX - 1 || k >= NZ - 1) continue; const n = k * NX + a; if (dicht[n] || v[n] < 0) continue; let d = Math.hypot(celX(n) - x, celZ(n) - z) * 1.5; if (d >= bd) continue; for (let q = n, r = 0; v[q] >= 0 && r++ < 400 && d < bd; q = v[q]) d += STAP; if (d < bd) { bd = d; b = n; } }
  return b;
}
// één stap naar het doel; geeft true bij aankomst
export function loop(net, w, x, z, dt, modder, traag = 1) {
  const klim = w.klim || KLIM.mens; [x, z] = staplek(x, z, klim); [x, z] = ernaast(net.muren, w, x, z);
  const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); w.heen = w.heen?.[0] === x && w.heen[1] === z ? w.heen : [x, z]; // waar hij heen gaat: het beeld kijkt daarmee vooruit
  if (d < .25) { if (d > .01) w.hoek = Math.atan2(dx, dz); w.x = x; w.z = z; return true; } // wie een ander volgt, komt elke stap aan: ook dan kijkt hij waar hij heen gaat
  let tx = x, tz = z; const c = celVan(w.x, w.z);
  if (d > 4) {
    const v = veldNaar(net, x, z, klim); let n = v[c];
    if (n < 0 && dicht[c]) { const t = droog(v, w.x, w.z); if (t >= 0) { tx = celX(t); tz = celZ(t); } } // met de voeten in het water: eerst terug naar het droge, niet recht door de baai
    if (n >= 0) { if (Math.hypot(celX(n) - w.x, celZ(n) - w.z) < 1.3 && v[n] >= 0) n = v[n]; if (v[n] >= 0) n = v[n]; for (let i = 0; i < 4 && net.vol[n] && v[n] >= 0; i++) n = v[n]; tx = celX(n) + (w.dx || 0); tz = celZ(n) + (w.dz || 0); }
  }
  const ex = tx - w.x, ez = tz - w.z, e = Math.hypot(ex, ez) || 1, m = celVan(w.x + ex / e * 2, w.z + ez / e * 2);
  const st = Math.min(e, snelheid(net, c, Math.abs(H[m] - H[c]) / STAP, w.last, modder) * (steil[c] > KLAUTER * klim ? .6 : 1) * traag * dt);
  const [px, pz] = schuif(net.muren, w, w.x + ex / e * st, w.z + ez / e * st, tx, tz), qx = px - w.x, qz = pz - w.z; w.x = px; w.z = pz; if (Math.hypot(qx, qz) > .003) w.hoek = Math.atan2(qx, qz);
  if (w.cel !== c) { w.cel = c; if (!w.kind) net.slijt[c] = Math.min(1.6, net.slijt[c] + .022); }
  return d < .5;
}
