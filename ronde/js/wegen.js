// Lopen over het land: goedkoopste weg naar een doel, slijtage door gebruik, aangelegde paden.
import { ernaast, schuif } from './ruimte.js';
import * as LAND from './land.js';
import { STAP, X0, Z0, NX, NZ, rasterHoogte as H, hoogte, zeeCel, beekCel, klem } from './land.js';

const N = NX * NZ;
export const celVan = (x, z) => klem(Math.round((z - Z0) / STAP), 0, NZ - 1) * NX + klem(Math.round((x - X0) / STAP), 0, NX - 1);
export const celX = c => X0 + (c % NX) * STAP, celZ = c => Z0 + ((c / NX) | 0) * STAP;
const BUUR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

// Hoe steil het mag zijn (1 = 45 graden). Mensen lopen om een rotswand heen; een hond en een geit kunnen meer, elk tot een grens.
export const KLIM = { mens: .85, hond: 1, klimmer: 1.5, geit: 1.7 }; // klimmer = een verkenner die met handen en voeten naar boven gaat, enkel als er geen gewone weg is
const KLAUTER = .78; // vanaf dit deel van de grens gaat het traag
const traagVanaf = klim => klim === KLIM.klimmer ? KLIM.mens : KLAUTER * klim, traagheid = klim => klim === KLIM.klimmer ? .3 : .6;
let dicht = null, nat = null, steil = null; // één keer opzoeken: waar niemand loopt, waar je door de beek stapt en hoe steil het is
let ruig = null; // waar een struik staat: daar loopt niemand door als het anders kan
export function herzien() { ruig = new Uint8Array(N); for (const p of LAND.STRUIKEN || []) { const c = celVan(p.x, p.z); if (Math.hypot(celX(c) - p.x, celZ(c) - p.z) < 1.15) ruig[c] = 1; } dicht = Uint8Array.from({ length: N }, (_, k) => zeeCel(k)); nat = Float32Array.from({ length: N }, (_, k) => beekCel(k)); steil = Float32Array.from({ length: N }, (_, k) => { const x = celX(k), z = celZ(k); let m = 0; for (const [a, b] of [[0, 0], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) m = Math.max(m, Math.hypot(hoogte(x + a + .5, z + b) - hoogte(x + a - .5, z + b), hoogte(x + a, z + b + .5) - hoogte(x + a, z + b - .5))); return m; }); }
herzien();
export function nieuwNet() {
  return { pad: new Uint8Array(N), blok: new Uint8Array(N), vol: new Uint8Array(N), muren: [], slijt: new Float32Array(N), velden: new Map() };
}
export const steilOp = w => steil[celVan(w.x, w.z)];
export const vergeet = net => net.velden.clear();

/* Vanuit het doel naar buiten rekenen: elke cel weet dan haar volgende stap. Het rekent maar zover als nodig is: tot de plaats waar iemand staat.
   Komt er later iemand van verder, dan gaat het verder waar het gestopt was. Op een groot eiland scheelt dat een haper van meer dan 100 ms per nieuw doel. */
function maakVeld(net, doel, klim) {
  const kost = new Float32Array(N).fill(1e9), volg = new Int32Array(N).fill(-1), klaar = new Uint8Array(N), hoop = [[0, doel]];
  kost[doel] = 0;
  const op = e => { let i = hoop.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (hoop[p][0] <= e[0]) break; hoop[i] = hoop[p]; i = p; } hoop[i] = e; };
  const af = () => { const top = hoop[0], e = hoop.pop(); if (hoop.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= hoop.length) break; if (k + 1 < hoop.length && hoop[k + 1][0] < hoop[k][0]) k++; if (hoop[k][0] >= e[0]) break; hoop[i] = hoop[k]; i = k; } hoop[i] = e; } return top; };
  const tot = (van, extra = 0) => { let grens = klaar[van] ? kost[van] + extra : 1e9; if (klaar[van] && !extra) return; while (hoop.length && hoop[0][0] <= grens) {
    const [k, c] = af(); if (k > kost[c]) continue; klaar[c] = 1; if (c === van) grens = k + extra;
    const i = c % NX, j = (c / NX) | 0;
    for (const [di, dj, d] of BUUR) {
      const a = i + di, b = j + dj; if (a < 1 || b < 1 || a >= NX - 1 || b >= NZ - 1) continue;
      const n = b * NX + a, h = H[n]; if (dicht[n]) continue;
      const s = Math.abs(h - H[c]) / (d * STAP);
      let w = d * STAP * (1 + s * 3.5 + (s > .55 ? 14 : 0));
      if (s > klim || steil[n] > klim) w += d * STAP * (30 + 60 * (Math.max(s, steil[n]) - klim)); // enkel als er echt geen andere weg is
      else if (steil[n] > traagVanaf(klim)) w += d * STAP * (klim === KLIM.klimmer ? 4 : 1.6); // klauteren: traag, dus enkel als het een flinke omweg spaart
      w *= net.pad[n] ? .62 : net.slijt[n] > .5 ? .85 : 1;
      if (net.blok[n]) w *= 9; // binnen de omheining: enkel wie er moet zijn
      if (ruig[n] && !net.pad[n]) w *= 2.6;
      if (net.vol[n]) w *= 12; // hier staat iets: eromheen
      w += nat[n];
      { const som = Math.fround(k + w); if (som < kost[n]) { kost[n] = som; volg[n] = c; op([som, n]); } }
    }
  } };
  return { volg, tot };
}
const BEWAAR = Math.round(klem(3.6e6 / N, 24, 70)); // zoveel doelen blijven onthouden; op een groot eiland minder, want elk doel kost geheugen
function vasteGrond(c) { if (!dicht[c]) return c; const i = c % NX, j = (c / NX) | 0; for (let r = 1; r < 9; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = i + di, b = j + dj; if (a < 1 || b < 1 || a >= NX - 1 || b >= NZ - 1) continue; const n = b * NX + a; if (!dicht[n]) return n; } return c; }
export function veldNaar(net, x, z, klim = KLIM.mens, van = -1) { // van = de cel van wie op weg gaat
  const c = celVan(x, z), sl = c + klim * 1e7; let v = net.velden.get(sl);
  if (!v) { if (net.velden.size >= BEWAAR) net.velden.delete(net.velden.keys().next().value); v = maakVeld(net, c, klim); } else net.velden.delete(sl); net.velden.set(sl, v); // wat het langst niet gebruikt is, valt eerst weg
  if (van < 0) v.tot(-1); else if (dicht[van]) v.tot(vasteGrond(van), 40); else v.tot(van); return v.volg;
}
export function route(net, ax, az, bx, bz) { // punten van a naar b
  const v = veldNaar(net, bx, bz, KLIM.mens, celVan(ax, az)), uit = [[ax, az]]; let c = celVan(ax, az), n = 0;
  while (v[c] >= 0 && n++ < 400) { c = v[c]; uit.push([celX(c), celZ(c)]); }
  if (n) uit.pop(); uit.push([bx, bz]); return uit;
}
/* hoe raak je van a naar b? hoe: 'route' (gewoon te voet), 'klim' (een stuk met handen en voeten) of 'niet'. meter = de lengte van de weg, steil = hoeveel meter daarvan geklommen wordt */
export function bereik(net, ax, az, bx, bz) {
  for (const [hoe, klim] of [['route', KLIM.mens], ['klim', KLIM.klimmer]]) {
    const [x, z] = staplek(bx, bz, klim); if (Math.hypot(x - bx, z - bz) > 8) continue; // op die manier kan je er niet staan
    const v = veldNaar(net, x, z, klim, celVan(ax, az)), doel = celVan(x, z); let c = celVan(ax, az), m = 0, st = 0, goed = true, n = 0;
    while (c !== doel && n++ < N) { const q = v[c]; if (q < 0) { goed = false; break; } const d = Math.hypot(celX(q) - celX(c), celZ(q) - celZ(c)), s = Math.abs(H[q] - H[c]) / d; if (n > 2 && Math.max(s, steil[q]) > klim) { goed = false; break; } m += d; if (steil[q] > KLIM.mens) st += d; c = q; }
    if (goed && c === doel) return { hoe, meter: Math.round(m), steil: Math.round(st) };
  }
  return { hoe: 'niet', meter: 0, steil: 0 };
}
/* vlakke stukken land, van groot naar klein: [{ x, z, y, m2 }]. Voor de keuring: elk ervan moet te verkennen zijn */
export function vlakten(m2 = 400, vlak = .3) {
  const gezien = new Uint8Array(N), uit = [];
  for (let k = 0; k < N; k++) {
    if (gezien[k] || dicht[k] || nat[k] || steil[k] > vlak) continue; const rij = [k]; gezien[k] = 1;
    for (let r = 0; r < rij.length; r++) for (const [di, dj, d] of BUUR) { const c = rij[r], i = c % NX + di, j = ((c / NX) | 0) + dj; if (d > 1 || i < 1 || j < 1 || i >= NX - 1 || j >= NZ - 1) continue; const n = j * NX + i; if (gezien[n] || dicht[n] || nat[n] || steil[n] > vlak) continue; gezien[n] = 1; rij.push(n); }
    if (rij.length * STAP * STAP < m2) continue; let mx = 0, mz = 0; for (const c of rij) { mx += celX(c); mz += celZ(c); } mx /= rij.length; mz /= rij.length;
    const m = rij.reduce((b, c) => { const d = Math.hypot(celX(c) - mx, celZ(c) - mz); return d < b[0] ? [d, c] : b; }, [1e9, k])[1]; uit.push({ x: celX(m), z: celZ(m), y: +H[m].toFixed(1), m2: rij.length * STAP * STAP });
  }
  return uit.sort((a, b) => b.m2 - a.m2);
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
// loopt de weg hier meteen door het water naar de overkant? Wie enkel aan de oever moet zijn, zoals een waterhaler, telt niet
function steektOver(v, c) { if (nat[c]) return false; let q = c, in_ = false; for (let i = 0; i < 14; i++) { q = v[q]; if (q < 0) return false; if (nat[q]) in_ = true; else if (in_) return true; else if (i > 1) return false; } return false; }
// één stap naar het doel; geeft true bij aankomst
export function loop(net, w, x, z, dt, modder, traag = 1) {
  const klim = w.klim || KLIM.mens; [x, z] = staplek(x, z, klim); [x, z] = ernaast(net.muren, w, x, z);
  const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); w.heen = w.heen?.[0] === x && w.heen[1] === z ? w.heen : [x, z]; // waar hij heen gaat: het beeld kijkt daarmee vooruit
  if (d < .25) { if (d > .01) w.hoek = Math.atan2(dx, dz); w.x = x; w.z = z; return true; } // wie een ander volgt, komt elke stap aan: ook dan kijkt hij waar hij heen gaat
  let tx = x, tz = z; const c = celVan(w.x, w.z); w.oever = false;
  if (d > 4) {
    const v = veldNaar(net, x, z, klim, c); let n = v[c]; if (net.hoog && steektOver(v, c)) { w.oever = true; w.stil = true; return false; } // hoog water: wachten op de oever tot het zakt
    if (n < 0 && dicht[c]) { const t = droog(v, w.x, w.z); if (t >= 0) { tx = celX(t); tz = celZ(t); } } // met de voeten in het water: eerst terug naar het droge, niet recht door de baai
    if (n >= 0) { if (Math.hypot(celX(n) - w.x, celZ(n) - w.z) < 1.3 && v[n] >= 0) n = v[n]; if (v[n] >= 0) n = v[n]; for (let i = 0; i < 4 && net.vol[n] && v[n] >= 0; i++) n = v[n]; tx = celX(n) + (w.dx || 0); tz = celZ(n) + (w.dz || 0); }
  }
  const ex = tx - w.x, ez = tz - w.z, e = Math.hypot(ex, ez) || 1, m = celVan(w.x + ex / e * 2, w.z + ez / e * 2);
  const st = Math.min(e, snelheid(net, c, Math.abs(H[m] - H[c]) / STAP, w.last, modder) * (steil[c] > traagVanaf(klim) ? traagheid(klim) : 1) * traag * dt);
  const [px, pz] = schuif(net.muren, w, w.x + ex / e * st, w.z + ez / e * st, tx, tz), qx = px - w.x, qz = pz - w.z; w.x = px; w.z = pz; if (Math.hypot(qx, qz) > .003) w.hoek = Math.atan2(qx, qz);
  if (w.cel !== c) { w.cel = c; if (!w.kind) net.slijt[c] = Math.min(1.6, net.slijt[c] + .022); }
  return d < .5;
}
