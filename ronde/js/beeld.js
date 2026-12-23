// De grijze maquette: tekent wat jaar.js zegt en weet zelf niets van de regels.
import * as THREE from 'three';
import { HULP } from './speuren.js';
import { X0, Z0, NX, NZ, STAP, rasterHoogte as H, hoogte, helling, beekX, kust, PLANTEN, BOMEN, BUREN, DAGMARS, RUINE, STRAND, BRONNEN, KASTANJES, klem, zacht, toeval } from './land.js';
import { weggehaald, beekPeil, kuilPeil, voorraadplek, STORM } from './jaar.js';
import { isLijn, maat, wereld, erin } from './kamp.js';
import { VINDEN } from './vinden.js';
import { VERZAMEL } from './eten.js';
import { vondst } from './vondsten.js';

export const ROOD = 0xd2432c, BLAUW = 0x2f6ea6, GROEN = 0x4f8f4a; // rood = kan niet, groen = kan, blauw = gepland
const grijs = (c, g) => c.setRGB(g, g * .985, g * .955, THREE.SRGBColorSpace);
const meng = (a, b, t) => a + (b - a) * t;

export function maakBeeld(canvas, licht) {
  const ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.toneMapping = THREE.NoToneMapping;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .3, 700), lucht = new THREE.Color();
  sc.background = lucht; sc.fog = new THREE.Fog(0xcccccc, 90, 420);
  const zon = new THREE.DirectionalLight(0xffffff, 2.4), hemel = new THREE.HemisphereLight(0xffffff, 0x8f8b84, 1.5); zon.castShadow = true;
  zon.shadow.mapSize.set(licht ? 1024 : 2048, licht ? 1024 : 2048); zon.shadow.bias = -.0006; zon.shadow.normalBias = .12; sc.add(zon, zon.target, hemel);
  const vuur = new THREE.PointLight(0xffb27a, 0, 34, 1.6); sc.add(vuur);

  // ---- grond ----
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(NX * NZ * 3), kl = new Float32Array(NX * NZ * 3), ix = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; pos.set([X0 + i * STAP, H[k], Z0 + j * STAP], k * 3); if (i < NX - 1 && j < NZ - 1) ix.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(kl, 3)); geo.setIndex(ix); geo.computeVertexNormals();
  const grondMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  grondMat.onBeforeCompile = s => { // hoogtelijnen om de meter, zoals op een maquette
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHg = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHg;').replace('#include <color_fragment>', `#include <color_fragment>
      float br = fwidth(vHg), li = 1. - smoothstep(0., 1.3, abs(fract(vHg - .5) - .5) / max(br, 1e-4)); li *= 1. - smoothstep(.12, .4, br);
      float dk = 1. - smoothstep(0., 1.5, abs(fract(vHg / 5. - .5) - .5) * 5. / max(br, 1e-4)); diffuseColor.rgb *= 1. - .1 * li * step(.3, vHg) - .1 * dk * step(.3, vHg);`);
  };
  const grond = new THREE.Mesh(geo, grondMat); grond.receiveShadow = true; grond.castShadow = !licht; sc.add(grond);
  // rand van de maquette
  { const v = [], id = []; const kant = []; for (let i = 0; i < NX; i++) kant.push([i, 0]); for (let j = 0; j < NZ; j++) kant.push([NX - 1, j]); for (let i = NX - 1; i >= 0; i--) kant.push([i, NZ - 1]); for (let j = NZ - 1; j >= 0; j--) kant.push([0, j]);
    kant.forEach(([i, j], n) => { v.push(X0 + i * STAP, H[j * NX + i], Z0 + j * STAP, X0 + i * STAP, -7, Z0 + j * STAP); if (n) id.push(2 * n - 2, 2 * n, 2 * n - 1, 2 * n - 1, 2 * n, 2 * n + 1); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeVertexNormals(); sc.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xa8a49c, side: THREE.DoubleSide }))); }
  const zee = new THREE.Mesh(new THREE.PlaneGeometry(1500, 700, 1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xb4b9bb })); zee.position.set(0, .12, 390); sc.add(zee);
  // branding: trage witte lijnen langs de kust
  const golven = []; for (let g = 0; g < 3; g++) { const v = []; for (let x = -128; x <= 128; x += 3) { const z = kust(x) + 1; v.push(x, .2, z, x, .2, z + .7); } const id = []; for (let i = 0; i < v.length / 6 - 1; i++) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.setIndex(id); const m = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ color: 0xf4f3ef, transparent: true, opacity: .5, depthWrite: false })); golven.push(m); sc.add(m); }
  const beekMat = new THREE.MeshLambertMaterial({ color: 0xc3cacc, transparent: true, opacity: .95 }), BZ = []; for (let z = -96; z < 72; z += 2) BZ.push(z);
  const beekG = new THREE.BufferGeometry(), beekP = new Float32Array(BZ.length * 6); { const id = []; for (let n = 1; n < BZ.length; n++) id.push(2 * n - 2, 2 * n, 2 * n - 1, 2 * n - 1, 2 * n, 2 * n + 1); beekG.setAttribute('position', new THREE.BufferAttribute(beekP, 3)); beekG.setIndex(id); const m = new THREE.Mesh(beekG, beekMat); m.frustumCulled = false; m.receiveShadow = true; sc.add(m); }
  let beekOud = -1; function beekBij(peil) { // de beek krimpt zichtbaar; onder een kwart blijven er enkel poelen over
    if (Math.abs(peil - beekOud) < .01) return; beekOud = peil; BZ.forEach((z, n) => { const x = beekX(z), poel = Math.max(0, Math.sin(z * .55 + Math.sin(z * .21) * 2)), br = peil < .3 ? meng(1.1 * Math.max(0, poel - .45) * 1.9, .55, zacht(.12, .3, peil)) : .25 + peil * 1.55, y = hoogte(x, z) + .1 + peil * .24; beekP.set([x - br, y, z, x + br, y, z], n * 6); }); beekG.attributes.position.needsUpdate = true; beekG.computeVertexNormals();
  }
  // nevel over het onbekende land: trekt weg waar iemand geweest is
  const nevG = new THREE.BufferGeometry(), nevP = new Float32Array(NX * NZ * 3), nevK = new Float32Array(NX * NZ * 4), dicht = new Float32Array(NX * NZ).fill(1); let nevV = -1, nevDoel = null, nevKl = '';
  { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let h = 0, n = 0; for (let b = -4; b <= 4; b += 2) for (let a = -4; a <= 4; a += 2) { const u = klem(i + a, 0, NX - 1), v = klem(j + b, 0, NZ - 1); h += Math.max(0, H[v * NX + u]); n++; } const k = j * NX + i; nevP.set([X0 + i * STAP, Math.max(H[k] + 2.2, h / n + 3.6) + Math.sin(i * .31) * Math.cos(j * .27) * 1.1, Z0 + j * STAP], k * 3); } nevG.setAttribute('position', new THREE.BufferAttribute(nevP, 3)); nevG.setAttribute('color', new THREE.BufferAttribute(nevK, 4)); nevG.setIndex(ix); }
  const nevel = new THREE.Mesh(nevG, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); nevel.frustumCulled = false; nevel.renderOrder = 5; sc.add(nevel);
  function nevelBij(R, dt) {
    if (R.zichtV !== nevV) { nevV = R.zichtV; let q = Float32Array.from(R.zicht, v => v ? 0 : 1); for (let r = 0; r < 2; r++) { const u = new Float32Array(q.length); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let s = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) s += q[klem(j + b, 0, NZ - 1) * NX + klem(i + a, 0, NX - 1)]; u[j * NX + i] = s / 9; } q = u; } nevDoel = q.map(v => zacht(.3, .85, v)); vuil.grond = vuil.planten = 1; }
    let weg = 0; const e = dt ? 1 - Math.exp(-dt * 1.6) : 1; if (nevDoel) for (let k = 0; k < dicht.length; k++) { const d = nevDoel[k] - dicht[k]; if (Math.abs(d) > .004) { dicht[k] += d * e; weg = 1; } } if (!weg) nevDoel = null;
    const mars = R.fase === 'dagmars' || R.fase === 'aankomst', l = Math.round(lucht.r * 40) + (mars ? 'm' : ''); if (weg || l !== nevKl) { nevKl = l; const L = Math.min(1, lucht.r * 1.06); for (let k = 0; k < dicht.length; k++) { const M = L * (mars ? 1 - .17 * zacht(DAGMARS - 2, DAGMARS + 5, Math.hypot(X0 + (k % NX) * STAP - STRAND.x, Z0 + ((k / NX) | 0) * STAP - STRAND.z)) : 1); nevK.set([M, M, M, dicht[k] * .93 * (1 - .8 * zacht(24, 48, H[k])) * zacht(-1.5, -.2, H[k])], k * 4); } nevG.attributes.color.needsUpdate = true; }
  }

  // ---- instanties ----
  const doos = new THREE.BoxGeometry(1, 1, 1), bolG = new THREE.IcosahedronGeometry(1, 1), wit = () => new THREE.MeshLambertMaterial({ color: 0xffffff });
  const veel = (g, n, m = wit(), s = true) => { const q = new THREE.InstancedMesh(g, m, n); q.count = 0; q.frustumCulled = false; q.castShadow = s; q.receiveShadow = s; q.setColorAt(0, new THREE.Color(1, 1, 1)); sc.add(q); return q; };
  const vast = veel(doos, 9000), los = veel(doos, 4200), bol = veel(bolG, 2000), stamM = veel(new THREE.CylinderGeometry(.13, .2, 1, 6).translate(0, .5, 0), 800), kroon = veel(bolG, 1900), gewas = veel(new THREE.ConeGeometry(.3, 1, 5).translate(0, .5, 0), 5000);
  const spook = veel(doos, 1600, new THREE.MeshBasicMaterial({ color: BLAUW, transparent: true, opacity: .32, depthWrite: false }), false), schim = veel(doos, 700, new THREE.MeshBasicMaterial({ color: GROEN, transparent: true, opacity: .45, depthWrite: false }), false);
  const o = new THREE.Object3D(), c = new THREE.Color(); o.rotation.order = 'YXZ';
  const zetIn = (m, i, x, y, z, ry, rx, rz, sx, sy, sz, g) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (g != null) m.setColorAt(i, g > 1 ? c.setHex(g) : grijs(c, g)); };
  const af = m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  let nl = 0, nb = 0;
  const blok = (x, y, z, ry, sx, sy, sz, g, rx = 0, rz = 0) => { if (nl < 4200) zetIn(los, nl++, x, y, z, ry, rx, rz, sx, sy, sz, g); };
  const rond = (x, y, z, r, g, sy = r) => { if (nb < 2000) zetIn(bol, nb++, x, y, z, 0, 0, 0, r, sy, r, g); };

  // ---- planten ----
  const PLT = PLANTEN.map((p, i) => ({ ...p, y: hoogte(p.x, p.z), i })), omval = new Map();
  function plantenBij(R) {
    const weg = weggehaald(R), droog = R.sz === 2, kaal = R.sz === 4; let s = 0, k = 0;
    for (const p of PLT) {
      if (p.soort && !R.gezien(p.x, p.z)) continue; const val = omval.get(p.i); if (weg.has(p.i) && !val) { if (!p.soort) { zetIn(stamM, s++, p.x, p.y - .1, p.z, p.hoek, 0, 0, 1.5, .45, 1.5, .66); } continue; }
      if (p.soort) { zetIn(kroon, k++, p.x, p.y + .28 * p.m, p.z, p.hoek, 0, 0, .95 * p.m, .6 * p.m, .85 * p.m, (droog ? .52 : .44) + (p.i % 7) * .012); continue; }
      const h = 3.1 * p.m, kn = val ? Math.min(1, (klokNu - val) / 1.6) ** 2 * 1.5 : 0;
      zetIn(stamM, s++, p.x, p.y - .15, p.z, p.hoek, kn, 0, 1.2, h * .6, 1.2, .4); const u = h * .72;
      zetIn(kroon, k++, p.x + Math.sin(p.hoek) * Math.sin(kn) * u, p.y + Math.cos(kn) * u, p.z + Math.cos(p.hoek) * Math.sin(kn) * u, p.hoek, 0, 0, 1.45 * p.m * (kaal ? .85 : 1), 1.5 * p.m, 1.4 * p.m, (R.sz === 5 && p.i % 5 === 0 ? .86 : .36) + (p.i % 9) * .012);
      if (val && klokNu - val > 2.2) omval.delete(p.i);
    }
    if (R.bekend('kastanjes')) for (const [a, b, m] of [[0, 0, 2.3], [7, 3, 1.9], [-6, 5, 2]]) { const x = KASTANJES.x + a, z = KASTANJES.z + b, y = hoogte(x, z); zetIn(stamM, s++, x, y - .2, z, a, 0, 0, 3.4, 3.6, 3.4, .4); for (const [i, j, l] of [[0, 2.2, 0], [1, 1.5, .6], [-.9, 1.6, -.5]]) zetIn(kroon, k++, x + i * m, y + 2.4 + j * m * .9, z + l * m, a, 0, 0, m * 1.15, m, m * 1.15, kaal ? .5 : R.sz === 3 ? .7 : .42); }
    stamM.count = s; kroon.count = k; af(stamM); af(kroon);
  }

  // ---- gebouwde delen ----
  let val = []; const VAL = .32;
  function delenBij(R) {
    let n = 0; val = val.filter(v => klokNu - v.t < VAL); const bez = new Map(val.map(v => [v.d, v.t]));
    for (const [x, y, z, ry, sx, sy, sz, g, rx] of ruine) zetIn(vast, n++, x, y, z, ry, rx || 0, 0, sx, sy, sz, g);
    for (const p of R.plannen) for (let i = 0; i < p.delen.length; i++) { const d = p.delen[i]; if (!p.gezet[i] || n > 8990 || (p.soort === 'klieven' && p.klaar != null && i / p.delen.length > R.hout / 3)) continue; let y = d.y; const t = bez.get(d); if (t != null) y += (1 - (klokNu - t) / VAL) ** 2 * .7; zetIn(vast, n++, d.x, y, d.z, d.ry, d.rx, d.rz, d.sx, d.sy, d.sz, d.t); }
    vast.count = n; af(vast);
  }
  const ruine = []; { const r = toeval(5); const { x, z } = RUINE, y = hoogte(x, z) - .3; for (let l = 0; l < 13; l++) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, top = 5 + 6 * Math.max(0, Math.cos(a - 3.6)) + r() * 1.4; if (l > top || (i === 3 && l < 4)) continue; ruine.push([x + Math.cos(a) * 3.2, y + .35 + l * .66, z + Math.sin(a) * 3.2, -a, .9, .65, 1.42, .6 + r() * .12]); } for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 4 + r() * 5, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; ruine.push([px, hoogte(px, pz) + .15, pz, r() * 6, .5 + r() * .7, .4 + r() * .3, .5 + r() * .4, .58 + r() * .12, r() * .5]); } for (let i = 0; i < 9; i++) for (let l = 0; l < 3 - (i > 4 ? 1 : 0) - (i > 7 ? 1 : 0); l++) { const px = x + 5 + i * 1.25, pz = z - 6 + i * .3; ruine.push([px, hoogte(px, pz) + .2 + l * .5, pz, -.25, 1.2, .5, .8, .6 + r() * .1]); }
    for (let i = 0; i < 34; i++) { const b = BRONNEN[0], a = r() * 6.28, d = 1.5 + r() * 5, px = b.x + Math.cos(a) * d, pz = b.z - 2 + Math.sin(a) * d * .7, m = .5 + r(); ruine.push([px, hoogte(px, pz) + .1, pz, r() * 6, m, m * .7, m * .9, .62 + r() * .12, r() * .6]); } }

  function gewasBij(R) { // de halmen: hoogte en grijswaarde verschillen per gewas
    let n = 0; const oogst = R.plannen.find(q => q.soort === 'oogst'), u = R.sz + R.t, S = { gierst: [.35, .95, 1.25, .5], gerst: [3.6, .3, .62, .66], tarwe: [3.6, .3, .7, .42] }; for (const p of R.plannen) { const G = S[p.gewas]; if (!G || p.soort === 'oogst' || p.klaar == null || p.vernield) continue; const h = klem((u - G[0]) * G[1], 0, G[2]) * (p.gewas === 'tarwe' && R.boom === 'den' ? .55 : 1);
      p.delen.forEach((d, i) => { if (!h || !p.gezet[i] || oogst?.gezet[i]) return; const m = p.gewas === 'gierst' ? 4 : 6; for (let k = 0; k < m && n < 5000; k++) { const v = ((k + .5) / m - .5) * d.sx, cs = Math.cos(d.ry), sn = Math.sin(d.ry), q = ((i * 31 + k * 17) % 10) / 10; zetIn(gewas, n++, d.x + v * cs, d.y + .08 + v * Math.sin(d.rz), d.z - v * sn, q * 6, 0, 0, p.gewas === 'gierst' ? .3 + q * .2 : .75 + q * .4, h * (.85 + q * .3), (p.gewas === 'gierst' ? .3 : .75) + q * .4, G[3] + q * .05); } }); }
    gewas.count = n; af(gewas);
  }
  const KN = new Float32Array(NX * NZ); { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) KN[j * NX + i] = helling(X0 + i * STAP, Z0 + j * STAP, 2).s; }
  function grondBij(R) {
    const na = (R.sz + 1) % 6, T = zacht(.55, 1, R.t), GR = [.72, .76, .85, .75, .68, .7], SN = [99, 99, 99, 80, 36, 60], gr = meng(GR[R.sz], GR[na], T), sn = meng(SN[R.sz], SN[na], T);
    for (let k = 0; k < NX * NZ; k++) {
      const x = X0 + (k % NX) * STAP, z = Z0 + ((k / NX) | 0) * STAP, h = H[k], s = KN[k]; let g = gr + (((k * 7919) % 13) / 13 - .5) * .025;
      g = meng(g, .57, zacht(.55, 1.1, s)); if (z > 40) g = meng(g, .84, 1 - zacht(.7, 1.6, h)); if (h < .1) g = .66;
      const b = Math.abs(x - beekX(z)); if (b < 4 && z < kust(x)) g = meng(g, .72, 1 - zacht(1.5, 4, b));
      g = meng(g, .96, zacht(sn - 3, sn + 6, h + (k * 31 % 7) * .4) * (1 - zacht(.9, 1.5, s) * .7)); g = meng(g, R.sz === 4 ? .5 : .87, Math.min(1, R.net.slijt[k] * .75));
      g = meng(g, .82, dicht[k]); grijs(c, g); kl[k * 3] = c.r; kl[k * 3 + 1] = c.g; kl[k * 3 + 2] = c.b;
    }
    geo.attributes.color.needsUpdate = true;
  }

  // ---- figuren ----
  const MAAT = 1.18;
  function mens(w, t, o2 = {}) {
    const m = (w.m || 1) * MAAT, y = w.y ?? hoogte(w.x, w.z), h = w.hoek || 0, sn = Math.sin(h), cs = Math.cos(h), st = w.stil ? 0 : Math.sin(t * 9 + (w.dx || 0) * 20) * .6, zit = o2.zit ? .42 : 0, g = o2.g || .3 + ((w.m || 1) * 50 % 5) * .05;
    const lokaal = (a, b) => [w.x + (a * cs + b * sn) * m, w.z + (-a * sn + b * cs) * m], buk = w.doet === 'graven' ? .5 + Math.sin(t * 5) * .3 : w.doet === 'bukken' || w.doet === 'laden' ? .7 : 0, op = Math.abs(st) * .05;
    for (const k of [-1, 1]) { const [lx, lz] = lokaal(k * .12, Math.sin(st * k) * .3 + zit * .5); blok(lx, y + (zit ? .3 : .37) * m, lz, h, .16 * m, .76 * m, .18 * m, g * .8, -st * k - zit * 3, 0); }
    const [bx, bz] = lokaal(0, Math.sin(buk) * .3); blok(bx, y + (1.02 - zit - buk * .12 + op) * m, bz, h, .46 * m, .68 * m, .28 * m, g, buk);
    const [hx, hz] = lokaal(0, Math.sin(buk) * .72); rond(hx, y + (1.54 - zit - buk * .3 + op) * m, hz, .17 * m, .72);
    const hef = w.doet === 'hakken' ? 1.4 + Math.sin(t * 6) * 1.1 : w.doet === 'vissen' ? 1.2 + Math.sin(t * .9) * .1 : w.doet === 'bouwen' ? 1.5 + Math.sin(t * 7) * .5 : w.last || w.draagt ? 1.35 : o2.zwaai ? 2.7 + Math.sin(t * 9) * .3 : null;
    for (const k of [-1, 1]) { const a = hef ?? -st * k * .9 + buk, [ax, az] = lokaal(k * .3, Math.sin(a) * .24 + Math.sin(buk) * .2); blok(ax, y + (1.27 - zit - Math.cos(a) * .24 - buk * .12) * m, az, h, .11 * m, .56 * m, .12 * m, g * .92, -a); }
    if (w.doet === 'vissen') { const [vx, vz] = lokaal(0, 1.6); blok(vx, y + 1.75 * m, vz, h, .05, .05, 2.9, .3, -.5); } if (o2.stok) { const [vx, vz] = lokaal(.42, .25); blok(vx, y + .95 * m, vz, h, .06, 2, .06, .3, st * .2); } if (w.doet === 'hakken') { const [vx, vz] = lokaal(.15, .75); blok(vx, y + (1.2 + Math.sin(t * 6) * .5) * m, vz, h, .07, .07, .8, .3, -.4 - Math.sin(t * 6)); }
    if (w.last || w.draagt) { let q; const [lx, lz] = lokaal(0, .48); q = w.last?.mat || w.draagMat; if (q === 'vissen') q = 'vis'; if (q === 'hout' || q === 'stam') blok(...[w.x], y + 1.62 * m, w.z, h, .16, .16, 2.3, .45); else if (q === 'water') { rond(lx, y + 1.1 * m, lz, .2 * m, .8, .26 * m); } else if (q === 'vis') { blok(lx, y + 1 * m, lz, h, .12, .5, .2, .9); blok(lx + .12, y + .96 * m, lz, h, .1, .46, .18, .82); } else if (q === 'riet') blok(w.x, y + 1.6 * m, w.z, h, .34, .32, 2, .74); else if (q === 'zeil') blok(lx, y + 1.08 * m, lz, h, .6, .3, .4, .95); else if (q === 'eten' || VERZAMEL[q]) rond(lx, y + 1.05 * m, lz, .22 * m, .55, .16 * m); else blok(lx, y + 1.08 * m, lz, h, .46 * m, .3 * m, .32 * m, .8); }
  }
  function geit(x, y, z, h, t, s = 1, g = .82) { const sn = Math.sin(h), cs = Math.cos(h), L = (a, b) => [x + (a * cs + b * sn) * s, z + (-a * sn + b * cs) * s]; blok(x, y + .55 * s, z, h, .3 * s, .36 * s, .8 * s, g); for (const [a, b] of [[-.1, .3], [.1, .3], [-.1, -.3], [.1, -.3]]) { const [lx, lz] = L(a, b); blok(lx, y + .2 * s, lz, h, .08 * s, .42 * s, .08 * s, g * .8); } const k = Math.max(0, Math.sin(t * .7)) * .35, [hx, hz] = L(0, .52); blok(hx, y + (.82 - k) * s, hz, h, .18 * s, .22 * s, .32 * s, g * .95, .3); const [qx, qz] = L(0, .42); blok(qx, y + (1 - k) * s, qz, h, .16 * s, .22 * s, .05 * s, .4, -.5); }
  function hond(w, t) { const h = w.hoek || 0, y = hoogte(w.x, w.z), sn = Math.sin(h), cs = Math.cos(h), L = (a, b) => [w.x + a * cs + b * sn, w.z - a * sn + b * cs], p = w.stil ? 0 : Math.abs(Math.sin(t * 11)) * .06; blok(w.x, y + .42 + p, w.z, h, .22, .24, .66, .3); for (const [a, b] of [[-.08, .24], [.08, .24], [-.08, -.24], [.08, -.24]]) { const [x, z] = L(a, b); blok(x, y + .16, z, h, .07, .32, .07, .28, w.stil ? 0 : Math.sin(t * 11 + b * 9) * .5); } const [hx, hz] = L(w.snuffel ? Math.sin(t * 5) * .1 : 0, w.snuffel ? .5 : .42); blok(hx, y + (w.snuffel ? .2 + Math.abs(Math.sin(t * 8)) * .05 : .62) + p, hz, h, .18, .18, .3, .32); const [sx, sz] = L(Math.sin(t * 9) * .08, -.42); blok(sx, y + .58 + p, sz, h, .05, .05, .3, .3, .6); }
  function ezel(w, t) { // met een last: takken op de rug, of stammen aan een touw erachter; bergop buigt hij voorover en gaat hij traag
    const zwoegt = w.last ? klem((w.op || 0) * 2.2, 0, .45) : 0, h = w.hoek || 0, y = hoogte(w.x, w.z) - zwoegt * .12 + (w.stil ? 0 : Math.abs(Math.sin(t * (w.last ? 4 : 7))) * .04), sn = Math.sin(h), cs = Math.cos(h), L = (a, b) => [w.x + a * cs + b * sn, w.z - a * sn + b * cs], drinkt = w.stil && !w.last && w.kant !== false && !w.duur, st = w.last ? 4 : 7; blok(w.x, y + 1, w.z, h, .5, .55, 1.4, .5, zwoegt * .3); for (const [a, b] of [[-.17, .5], [.17, .5], [-.17, -.5], [.17, -.5]]) { const [x, z] = L(a, b); blok(x, y + .4, z, h, .13, .8, .13, .45, w.stil ? 0 : Math.sin(t * st + b * 9 + a * 5) * .35 + zwoegt * .4); } const k = drinkt ? .75 : zwoegt, [nx, nz] = L(0, .85); blok(nx, y + 1.35 - k * .5, nz, h, .22, .7, .26, .48, .6 + k); const [hx, hz] = L(0, 1.12 + k * .1); blok(hx, y + 1.66 - k * 1.3, hz, h, .24, .26, .56, .5, .35 + k * .5); for (const q of [-.08, .08]) { const [ox, oz] = L(q, .95); blok(ox, y + 1.95 - k * 1.2, oz, h, .06, .36, .08, .42); } for (const q of [-.36, .36]) { const [ox, oz] = L(q, 0); blok(ox, y + 1.05, oz, h, .26, .42, .6, .72); }
    if (w.last && !w.sleept) for (const [a, b] of [[-.42, 0], [-.38, .22], [.42, 0], [.38, .22], [-.44, -.2], [.44, -.2]]) { const [x, z] = L(a, 0); blok(x, y + 1.32 + b * .7, z, h, .13, .13, 1.7, .44); }
    if (w.last && w.sleept) for (const [a, l] of [[-.2, 3.2], [.2, 3.5], [0, 3]]) { const [x, z] = L(a, -1.3 - l / 2), [x1, z1] = L(a, -1.2), [x2, z2] = L(a, -1.2 - l), g1 = hoogte(x1, z1), g2 = hoogte(x2, z2), o = a ? 0 : .2; blok(x, (g1 + g2) / 2 + .16 + o, z, h, .22, .22, l, .46 + a * .1, -Math.atan2(g1 - g2, l)); const [tx, tz] = L(a * 1.2, -.75); blok(tx, y + .62, tz, h, .04, .04, 1.2, .3, -.55); }
  }
  const vogel = (x, y, z, h, t, s = 1, g = .3) => { const f = Math.sin(t * 7) * .6; for (const k of [-1, 1]) blok(x + Math.cos(h) * k * .3 * s, y + Math.abs(f) * .1 * s, z - Math.sin(h) * k * .3 * s, h, .62 * s, .04 * s, .14 * s, g, 0, k * f); };

  // ---- details ----
  const V = {
    schelp(v, t) { for (let i = 0; i < 6; i++) { const a = i * 1.1; blok(v.x + Math.cos(a) * .5, v.y + .35, v.z + Math.sin(a) * .4, a, 1, .8, .7, .6 + i * .02, .2); } for (let i = 0; i < 7; i++) rond(v.x - .3 + (i % 4) * .28, v.y + .8 - (i % 3) * .02, v.z + .3 + (i >> 2) * .3, .13, .96, .05); },
    geit(v, t) { geit(v.x, v.y, v.z, 1 + Math.sin(t * .3) * .8, t, 1.1, .92); },
    paal(v, t) { blok(v.x, .7, v.z, .3, .5, 1.9, .5, .55, 0, .12); blok(v.x + .05, 1.25, v.z, .3, .56, .12, .56, .34, 0, .12); },
    puin(v, t) { for (let i = 0; i < 16; i++) { const a = i * 2.4, d = .35 * Math.sqrt(i) * 1.1, x = v.x + Math.cos(a) * d * 1.6, z = v.z + Math.sin(a) * d; blok(x, hoogte(x, z) + .2 + (i < 5 ? .35 : 0), z, i, .75, .4, .5, .7 + (i % 5) * .03, i % 3 * .15); } },
    molensteen(v, t) { for (let i = 0; i < 10; i++) { const a = i * .628; blok(v.x + Math.cos(a) * .5, v.y + .28, v.z + Math.sin(a) * .5, -a, .45, .24, .36, .88, 0, .1); } },
    vogels(v, t) { for (let i = 0; i < 7; i++) { const x = v.x + Math.sin(i * 2.3) * 4, z = v.z + Math.cos(i * 1.7) * 3, y = hoogte(x, z), p = Math.max(0, Math.sin(t * .8 + i * 2)) > .8 ? .5 : 0; for (const k of [-.06, .06]) blok(x + k, y + .4, z, 0, .04, .8, .04, .35); rond(x, y + .95, z, .26, .72, .2); blok(x, y + 1.25 - p * .5, z + .25 + p * .3, 0, .06, .7, .06, .8, .3 + p); rond(x, y + 1.6 - p, z + .36 + p * .4, .09, .3); } },
    paddenstoel(v, t) { for (let i = 0; i < 9; i++) { const a = i * .7, x = v.x + Math.cos(a) * .9, z = v.z + Math.sin(a) * .9, y = hoogte(x, z), m = .8 + (i % 3) * .25; blok(x, y + .12 * m, z, 0, .08 * m, .28 * m, .08 * m, .9); rond(x, y + .28 * m, z, .17 * m, .8, .1 * m); } },
    lichtvlek(v, t) { const h = v.yaw, q = Math.cos(h), n = Math.sin(h), b = (a, y, w, k, rz = 0) => blok(v.x + a * q + .02 * n, v.y + y, v.z - a * n + .02 * q, h, w, k, .05, .99, 0, rz); b(-.32, .3, .07, .5); b(-.32, .52, .32, .13); b(.3, .3, .36, .18); b(.52, .36, .16, .05, .7); b(.52, .24, .16, .05, -.7); b(.18, .33, .05, .05); },
    bron(v, t) { for (let i = 0; i < 9; i++) { const a = i * .7; blok(v.x + Math.cos(a) * 1.1, v.y + .12, v.z + Math.sin(a) * .9, a, .5, .34, .4, .5); } rond(v.x, v.y + .02, v.z, .95, .93, .1); for (let i = 0; i < 16; i++) { const z = v.z + .8 + i * .4, x = v.x + Math.sin(i * .5) * .35; blok(x, hoogte(x, z) + .04, z, Math.cos(i * .5) * .4, .42 - i * .018, .05, .5, .93 + Math.sin(t * 4 - i) * .05); } },
    sporen(v, t) { for (let i = 0; i < 16; i++) { const x = v.x - 6 + i * .75, z = v.z + Math.sin(i * .4) * 1 + (i % 2) * .22; blok(x, hoogte(x, z) + .02, z, .2, .16, .05, .2, .3); } const x = v.x + 6.4, z = v.z; for (let i = 0; i < 5; i++) rond(x + Math.cos(i * 1.2) * .7, hoogte(x, z) + .15 + Math.sin(i * .8) * .3, z + Math.sin(i * 1.2) * .5, .45, .5); if (Math.sin(t * .6) > .1) { rond(x - .2, hoogte(x, z) + .3, z, .2, .34); blok(x - .35, hoogte(x, z) + .52, z, 0, .07, .16, .07, .3); blok(x - .1, hoogte(x, z) + .52, z, 0, .07, .16, .07, .3); } },
    olijf(v, t) { blok(v.x, v.y + .8, v.z, .3, .55, 1.8, .5, .45, .2, .15); blok(v.x + .3, v.y + 1.7, v.z + .1, .3, .3, 1.1, .3, .45, .1, -.5); for (const [a, b, e] of [[.8, 2.5, .2], [-.5, 2.6, -.3], [.1, 3, .5], [.2, 2.4, -.8]]) rond(v.x + a, v.y + b, v.z + e, .95, .68, .7); for (let i = 0; i < 18; i++) rond(v.x + .1 + Math.cos(i * 2.4) * 1.1, v.y + 2.6 + Math.sin(i * 1.7) * .6, v.z + Math.sin(i * 2.4) * 1.1, .07, .99); },
    zwerm(v, t) { rond(v.x + .5, v.y - .3, v.z + .9, .3, .2, .5); for (let i = 0; i < 26; i++) { const a = t * (1.6 + (i % 5) * .3) + i, r = .5 + (i % 4) * .22; blok(v.x + .5 + Math.cos(a) * r, v.y - .3 + Math.sin(a * 1.3 + i) * .7, v.z + .9 + Math.sin(a) * r, a, .07, .07, .07, .12); } },
    dolfijn(v, t) { for (let i = 0; i < 3; i++) { const q = (t * .22 + i * .23) % 1, x = v.x - 14 + ((t * 1.4 + i * 3) % 30), y = Math.sin(q * 6.28) * 1; if (y > -.2) { blok(x, y * .9, v.z + i * 1.6, 0, 1.9, .5, .45, .4, 0, Math.cos(q * 6.28) * .6); const k = Math.cos(q * 6.28) * .6; blok(x - .1, y * .9 + .4, v.z + i * 1.6, 0, .4, .4, .1, .36, 0, .5); blok(x + 1.15, y * .9 + k * .75, v.z + i * 1.6, 0, .5, .2, .2, .45, 0, k); blok(x - 1.1, y * .9 - k * .8, v.z + i * 1.6, 0, .4, .08, .7, .36, 0, k); } } },
    schildpad(v, t) { const x = v.x + Math.sin(t * .02) * 5, z = v.z + Math.cos(t * .02) * 2, y = hoogte(x, z), h = Math.cos(t * .02) > 0 ? 1.57 : -1.57, s = Math.sin(h); rond(x, y + .16, z, .42, .4, .3); rond(x, y + .2, z, .34, .5, .32); rond(x + s * .5, y + .2, z, .11, .6); for (const [a, b] of [[.28, .32], [.28, -.32], [-.28, .32], [-.28, -.32]]) blok(x + a, y + .07, z + b, h, .12, .14, .2, .55, Math.sin(t * 2 + a * 9 + b * 5) * .4); },
    vuurvlieg(v, t) { for (let i = 0; i < 26; i++) { const a = i * 2.4 + t * .12 * (i % 3 - 1), d = .8 + (i % 7) * .6, x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d, g = Math.sin(t * 1.7 + i * 1.9); if (g > -.2) rond(x, hoogte(x, z) + .6 + Math.sin(t * .6 + i) * .5 + (i % 4) * .25, z, .05 + .05 * Math.max(0, g), 0xfff2b0); } },
    zitter(v, t) { mens({ x: v.x, z: v.z, hoek: .1, stil: true, m: 1 }, t, { zit: 1 }); blok(v.x, v.y + .15, v.z - .1, .1, .9, .4, .6, .55); },
    scherf(v, t) { for (let i = 0; i < 6; i++) blok(v.x + Math.cos(i * 1.05) * .5, v.y + .1, v.z + Math.sin(i * 1.05) * .4, i, .5, .2, .4, .36); blok(v.x, v.y + .32, v.z, .5, .5, .4, .1, .92, -.5); blok(v.x + .01, v.y + .34, v.z + .06, .5, .4, .07, .06, .2, -.5); },
    zeil(v, t) { for (let i = 0; i < 5; i++) blok(v.x - 1.6 + i * .8, v.y + .1 + Math.sin(t * 1.5 + i) * .07, v.z + Math.sin(i * 1.7) * .3, .2, .84, .08, 2.2 - (i % 2) * .5, .97, Math.sin(t + i) * .06, Math.sin(i * 2) * .2); },
    ringen(v, t) { for (let i = 6; i > 0; i--) rond(v.x, v.y + .52 + (6 - i) * .012, v.z, i * .125, i % 2 ? .82 : .58, .05); },
    hand(v, t) { const s = Math.sin(v.hoek), q = Math.cos(v.hoek), b = (a, y, w, h) => blok(v.x + a * q + .06 * s, v.y - .25 + y, v.z - a * s + .06 * q, v.hoek, w, h, .06, .22); blok(v.x, v.y - .15, v.z, v.hoek, .9, .8, .06, .92); b(0, 0, .22, .22); for (let i = 0; i < 4; i++) b(-.1 + i * .066, .2 - Math.abs(i - 1.4) * .02, .045, .2); b(.17, .04, .14, .05); },
    nest(v, t) { rond(v.x, v.y - .1, v.z, .24, .35, .16); for (let i = 0; i < 2; i++) { const a = t * (1.1 + i * .3) + i * 3; vogel(v.x + Math.cos(a) * 3, v.y + .6 + Math.sin(a * 2) * .8, v.z + 2 + Math.sin(a) * 2.5, -a, t * 2 + i, .55, .15); } },
    spoor(v, t) { for (let i = 0; i < 7; i++) blok(v.x + Math.sin(i * 2.2) * 1.2, hoogte(v.x + Math.sin(i * 2.2) * 1.2, v.z + i * .5 - 1.5) + .03, v.z + i * .5 - 1.5, .2, .13, .05, .28, .45); },
    kruik(v, t) { rond(v.x, v.y + .4, v.z, .34, .5, .42); blok(v.x, v.y + .85, v.z, 0, .26, .16, .26, .5); for (let i = 0; i < 4; i++) { const q = (t * 1.3 + i / 4) % 1; blok(v.x, v.y + 2.2 - q * 1.4, v.z, 0, .05, .2, .05, .98); } },
    vogelschrik(v, t) { blok(v.x, v.y + .9, v.z, .3, .1, 1.9, .1, .4); blok(v.x, v.y + 1.35, v.z, .3 + Math.sin(t) * .05, 1.5, .28, .16, .8); blok(v.x, v.y + 1.05, v.z, .3, .5, .7, .25, .75); rond(v.x, v.y + 1.75, v.z, .2, .9); blok(v.x, v.y + 1.92, v.z, .3, .62, .06, .62, .25); blok(v.x, v.y + 2.03, v.z, .3, .3, .2, .3, .25); if (Math.sin(t * .4) > 0) { rond(v.x + .65, v.y + 1.62, v.z + .2, .12, .15); } },
    vlieger(v, t) { const x = v.x + Math.sin(t * .7) * 2.2, y = v.y + Math.sin(t * 1.1) * 1.2, z = v.z + Math.cos(t * .5) * 1.5; blok(x, y, z, .4, .95, .95, .05, .99, .5, .785 + Math.sin(t) * .2); for (let i = 1; i < 6; i++) blok(x - Math.sin(t * 2 - i * .5) * .2, y - .5 - i * .32, z + .15 * i, 0, .14, .1, .03, .35); const gx = v.x - 6, gz = v.z + 2, gy = hoogte(gx, gz); for (let i = 1; i < 26; i++) { const q = i / 26; blok(meng(gx, x, q), meng(gy + 1.2, y, q) - Math.sin(q * 3.14) * .8, meng(gz, z, q), 0, .04, .04, .04, .25); } mens({ x: gx, z: gz, m: .7, hoek: 1.6, stil: true }, t, { zwaai: 1 }); },
    verteller(v, t) { blok(v.x, v.y + .25, v.z, .3, .7, .5, .6, .55); mens({ x: v.x, z: v.z, hoek: -2.2, stil: true, m: 1 }, t, { zit: 1, g: .7, zwaai: Math.sin(t * .5) > .3 }); for (const k of [0, 1]) mens({ x: v.x - 1.7 + k * .9, z: v.z + 1.2 + k * .3, hoek: 2.4, stil: true, m: .6 }, t, { zit: 1 }); },
  };

  // ---- plannen tonen ----
  const lijn = kleur => { const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: kleur, transparent: true, opacity: .9 })); l.frustumCulled = false; sc.add(l); return l; }, lijnen = lijn(BLAUW), rand = lijn(GROEN), vulLijn = (l, pts) => { l.geometry.dispose(); l.geometry = new THREE.BufferGeometry(); l.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts.length ? pts : [0, -9, 0, 0, -9, 0], 3)); };
  function omtrek(p, uit) { const q = isLijn(p) ? p.vorm.punten : (() => { const [a, b] = maat(p); return [[1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]].map(([i, j]) => wereld(p.vorm, i * a / 2, j * b / 2)); })(); for (let i = 1; i < q.length; i++) { const n = Math.max(1, Math.round(Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) / 1.2)); for (let k = 0; k < n; k++) for (const u of [k / n, (k + 1) / n]) { const x = meng(q[i - 1][0], q[i][0], u), z = meng(q[i - 1][1], q[i][1], u); uit.push(x, hoogte(x, z) + .14, z); } } }
  let proef = null, proefFout = false;
  function plannenBij(R) {
    let n = 0; const pts = []; for (const p of R.plannen) if (p.klaar == null && !p.vernield) { omtrek(p, pts); if (R.fase === 'plannen') p.delen.forEach((d, i) => { if (p.gezet[i] || n > 1590) return; zetIn(spook, n++, d.x, d.y, d.z, d.ry, d.rx, d.rz, d.sx, d.sy, d.sz); }); }
    spook.count = n; spook.instanceMatrix.needsUpdate = true; vulLijn(lijnen, pts);
    let m = 0; const q = []; if (proef) { omtrek(proef, q); for (const d of proef.delen) if (m < 690) zetIn(schim, m++, d.x, d.y, d.z, d.ry, d.rx, d.rz, d.sx, d.sy, d.sz); } schim.count = m; schim.instanceMatrix.needsUpdate = true; for (const w of [schim, rand]) w.material.color.setHex(proefFout ? ROOD : GROEN); vulLijn(rand, q);
  }
  const regenG = new THREE.BufferGeometry(), RN = 900, rp = new Float32Array(RN * 6), rz = toeval(3), rs = Array.from({ length: RN }, () => [rz() * 50 - 25, rz() * 24, rz() * 50 - 25]); regenG.setAttribute('position', new THREE.BufferAttribute(rp, 3)); const regen = new THREE.LineSegments(regenG, new THREE.LineBasicMaterial({ color: 0xf2f2f0, transparent: true, opacity: .42 })); regen.frustumCulled = false; sc.add(regen);

  // ---- camera ----
  const K = { x: STRAND.x, z: STRAND.z, yaw: .35, afst: 62, kantel: 0, dx: 0, dz: 0, dyaw: 0, dafst: 62, dkantel: 0, hoog: 0, dhoog: 0, volg: null }; K.dx = K.x; K.dz = K.z; K.dyaw = K.yaw;
  const basis = a => meng(.2, .82, zacht(5, 95, a));
  function camera(dt, t) {
    if (K.volg) { K.dx = K.volg.x; K.dz = K.volg.z; }
    K.dafst = klem(K.dafst, 4.5, 170); K.dx = klem(K.dx, X0 + 10, X0 + (NX - 6) * STAP); K.dz = klem(K.dz, Z0 + 14, 92); K.dkantel = klem(K.dkantel, -.45, .7);
    const e = 1 - Math.exp(-dt * (K.volg ? 4 : K.traag ? 3.4 : 11)); for (const k of ['x', 'z', 'afst', 'kantel', 'yaw', 'hoog']) K[k] += (K['d' + k] - K[k]) * e; if (K.traag && Math.abs(K.dafst - K.afst) + Math.hypot(K.dx - K.x, K.dz - K.z) < .5) K.traag = false;
    const h = klem(basis(K.afst) + K.kantel, .07, 1.45), ty = Math.max(.2, hoogte(K.x, K.z)) + meng(1.1, 0, zacht(6, 50, K.afst)) + K.hoog, cx = K.x + Math.sin(K.yaw) * Math.cos(h) * K.afst, cz = K.z + Math.cos(K.yaw) * Math.cos(h) * K.afst; let cy = ty + Math.sin(h) * K.afst;
    for (const q of [1, .8, .6]) { const px = meng(K.x, cx, q), pz = meng(K.z, cz, q), n = Math.max(.3, hoogte(px, pz)) + 1.1; if (meng(ty, cy, q) < n) cy = ty + (n - ty) / q; }
    cam.position.set(cx, cy, cz); cam.lookAt(K.x, ty, K.z); cam.updateMatrixWorld();
  }
  function licht_(R, t) {
    const st = R.fase === 'storm' ? R.st : null, s = st != null ? meng(.55, .16, zacht(34, 44, st)) : R.fase === 'aankomst' ? .16 : R.fase === 'dagmars' ? .22 + .4 * (R.ontdekt.length / 3) : R.fase === 'kiezen' ? .66 : R.fase === 'plannen' ? .3 : R.zoek && R.t < .6 ? .2 : meng(.1, 1, R.t), av = R.fase === 'avond' ? 1 : R.fase === 'raad' ? .7 : R.fase === 'einde' ? .45 : zacht(.82, 1, s), oc = 1 - zacht(.1, .3, s), HG = [1, 1.12, 1.05, .8, .55, .75][R.sz], a = meng(-1.25, 1.35, s), el = Math.max(.16, Math.sin(meng(.42, 2.92, s)) * 1.02 * HG);
    const r = klem(K.afst * .95, 26, 120); zon.target.position.set(K.x, 0, K.z); zon.position.set(K.x - Math.sin(a) * 90, Math.tan(Math.min(1.2, el)) * 90, K.z + Math.cos(a) * 52); const q = zon.shadow.camera; if (Math.abs((q.r || 0) - r) > r * .12) { q.r = r; q.left = q.bottom = -r; q.right = q.top = r; q.near = 1; q.far = 330; q.updateProjectionMatrix(); }
    const don = storm = st == null ? 0 : zacht(1, 12, st) * (1 - zacht(31, 43, st)), flits = don > .6 && (Math.sin(t * 1.9) > .985 || Math.sin(t * 3.1 + 2) > .993) ? 1 : 0, grauw = don > 0 ? don : R.sz === 4 ? .55 + .25 * Math.sin(R.t * 17) : R.sz === 3 ? .25 : 0; zon.intensity = meng(meng(2.5, 1.5, oc), 1.1, av) * (1 - grauw * .55) * (1 - don * .55) + flits * 3; hemel.intensity = meng(1.45, .75, av) + grauw * .25 * (1 - don) - don * .62 + flits;
    zon.color.setRGB(1, meng(.985, .84, Math.max(av, oc * .4)), meng(.96, .7, Math.max(av, oc * .4))); const L = meng(meng(.86, .8, oc), .5, av) - grauw * .06 * (1 - don) - don * .4 + flits * .3; lucht.setRGB(L * meng(1, 1.03, av), L, L * meng(1.005, .97, av), THREE.SRGBColorSpace); sc.fog.color.copy(lucht); zee.material.color.setRGB(L * .84, L * .87, L * .89, THREE.SRGBColorSpace);
    const mist = don > .3 ? .3 : R.sz === 4 ? .5 : R.sz === 3 ? .72 : R.sz === 5 ? .85 : 1; sc.fog.near = meng(60, 110, mist) * meng(1, .7, oc) + K.afst * .8; sc.fog.far = meng(150, 430, mist) + K.afst * 1.3;
    vuur.position.set(R.vuur.x, hoogte(R.vuur.x, R.vuur.z) + 1.4, R.vuur.z); vuur.intensity = !R.boom ? 0 : (st != null ? .5 * (1 - don) : av) * (46 + Math.sin(t * 11) * 6 + Math.sin(t * 17) * 5);
    regen.visible = don > .35 || (R.sz === 4 && grauw > .5 && R.fase === 'uitvoeren'); const wd = don * .55 + .16; if (regen.visible) { rs.forEach(([x, y, z], i) => { const yy = ((y - t * (17 + don * 12)) % 24 + 24) % 24, X = K.x + x - yy * wd, Z = K.z + z, Y = Math.max(0, hoogte(K.x, K.z)) + yy - 2; rp.set([X, Y, Z, X - .75 * wd, Y + .75, Z], i * 6); }); regenG.attributes.position.needsUpdate = true; }
    beekBij(klem(beekPeil(R), 0, 1));
    golven.forEach((g, i) => { const q = (t * .055 + i / 3) % 1; g.position.z = 7 * (1 - q) - 1.5; g.material.opacity = Math.sin(q * 3.14) * .5; });
  }
  // ---- de grote bomen, het kamp, de storm ----
  const KRUIN = { eik: [[0, 6.6, 0, 2.7], [2.4, 5.6, .9, 2.1], [-2.3, 5.7, .4, 2.2], [.3, 5.4, -2.4, 2.1], [-.4, 5.2, 2.4, 2], [1.4, 7, -1.2, 1.7]], den: [[0, 8, 0, 2.7], [2.2, 7.6, .6, 1.9], [-2, 7.7, -.4, 2], [.2, 7.5, 2, 1.8], [.4, 7.4, -2, 1.8]], kurk: [[.8, 5.8, 0, 2.5], [-2.6, 5.2, .8, 2.1], [3, 4.9, -.8, 1.9], [0, 5, -2.6, 2], [-.8, 4.9, 2.5, 1.9]] }, PLAT = { eik: .82, den: .5, kurk: .7 };
  function groteBoom(R, b, t, s = 1) { // s = schaal: de oude boom is 1, de bomen ernaast zijn lager. Enkel zo'n buur kan omvallen.
    const mijn = R.valboom?.id === b.id, om = mijn && R.omgevallen, st = mijn && R.fase === 'storm' ? R.st : 99, y0 = hoogte(b.x, b.z), kl = om && R.plannen.find(p => p.soort === 'klieven'), weg = kl ? kl.gezet.filter(Boolean).length / kl.gezet.length : 0, vm = b.soort || b.id;
    const wieg = Math.sin(t * (1 + storm * 1.6) + b.x) * (.012 + storm * .05), kn = om ? (st < 90 ? 1.5 - Math.exp(-(st - 25.4) * 5) * .12 * Math.cos((st - 25.4) * 14) : 1.5) : st < 90 ? wieg + storm * .07 + zacht(22, 23.4, st) * .12 + Math.max(0, (st - 23.4) / 2) ** 3 * 1.3 : wieg;
    const ri = mijn ? R.val : 1.2 + b.x, sn = Math.sin(ri), cs = Math.cos(ri), S = Math.sin(kn), C = Math.cos(kn), L = (a, h, z) => { const l = (a * C + h * S) * s; return [b.x + l * sn + z * s * cs, y0 + (h * C - a * S) * s + (om ? .45 : 0), b.z + l * cs - z * s * sn]; };
    if (om) { blok(b.x, y0 + .22, b.z, .3, .95 * s, .5, .9 * s, .4); if (weg < 1) for (let i = 0; i < 9; i++) { const a = i * .7, [x, y, z] = L(Math.cos(a) * 1.1, -.2, Math.sin(a) * 1.1); blok(x, y, z, a, .2, .2, .9 * s, .32, a, .5); } }
    const lang = KRUIN[vm][0][1] - .6, dik = s < 1 ? .72 : 1.12; for (let i = 0; i < 6; i++) { if (om && 1 - i / 6 <= weg) continue; const [x, y, z] = L(Math.sin(i) * .14, (i + .5) / 6 * lang, 0), d = (1.05 - i * .1) * dik; blok(x, y, z, ri, d, (lang / 6 + .15) * s, d, .38 + (i % 2) * .03, kn); }
    if (s === 1) for (let i = 0; i < 6; i++) { const a = i * 1.05 + b.x, d = .75; blok(b.x + Math.cos(a) * d, y0 + .14, b.z + Math.sin(a) * d, -a, 1.1, .34, .36, .36, 0, -.32); } // zware wortels: deze boom is oud
    const m = b.m * (s < 1 ? 1.25 * s / .7 : 1); if (weg < .12) for (const [a, h, z, q0] of KRUIN[vm]) { const q1 = q0 * (s < 1 ? s : 1) * (s < 1 ? 1.02 : m), [x, y, q] = L(a, h, z); rond(x, om ? Math.max(hoogte(x, q) + q1 * .45, y) : y, q, q1, (R.sz === 5 ? .44 : s < 1 ? .41 : .33) + Math.abs(a) * .02, q1 * (om ? .6 : PLAT[vm])); } else if (weg < 1) for (let i = 0; i < 9; i++) { const [x, , q] = L(Math.sin(i * 3) * 2, 5 + i * .3, Math.cos(i * 2) * 2); blok(x, hoogte(x, q) + .15, q, i, .1, .1, 1.6, .35); }
  }
  // ---- wat er groeit om te plukken: elke soort heeft een eigen vorm, en raakt leeg als je er mensen heen stuurt ----
  const rijp = (R, k) => { const q = VERZAMEL[k].q[R.sz]; if (!q) return 0; const t = R.fase === 'plannen' ? 0 : R.t; return R.wijze === k && R.eters ? 1 - .85 * zacht(.1, .9, t) : 1; };
  function groei(R, t) {
    const O = R.oogst, tak = (q, h, g = .4, a = .1) => blok(q.x, hoogte(q.x, q.z) + h / 2, q.z, 1, .24, h, .24, g, a, a), dot = (q, n, rx, y0, y1, g, m, f, d = .8) => { const y = hoogte(q.x, q.z); for (let i = 0; i < n * f; i++) { const a = i * 2.4, k = y0 + (y1 - y0) * ((i * 7) % n) / n; rond(q.x + Math.cos(a) * rx * (d + .25 * Math.sin(i * 3)), y + k, q.z + Math.sin(a) * rx * (d + .25 * Math.sin(i * 3)), m, g); } };
    for (const k in O) { const q = O[k]; if (k === 'kastanjes' || !R.gezien(q.x, q.z)) continue; const y = hoogte(q.x, q.z), f = rijp(R, k);
      if (k === 'vijgen') { tak(q, 1.6); const kaal = R.sz === 4 ? .55 : 1; for (const [a, h, b, m] of [[0, 2.1, 0, 1.3], [1.3, 1.6, .3, 1], [-1.2, 1.7, .5, 1.05], [.1, 1.5, -1.3, 1]]) rond(q.x + a, y + h, q.z + b, m * kaal, .5, m * .7 * kaal); if (f) dot(q, 26, 2, 1.1, 2.6, .16, .13, f, .95); }
      if (k === 'bramen') { for (let i = 0; i < 6; i++) { const a = i * 1.05; rond(q.x + Math.cos(a) * 1.1, hoogte(q.x + Math.cos(a) * 1.1, q.z) + .35, q.z + Math.sin(a) * .8, .85, .44 + i % 2 * .04, .6); } if (f) dot(q, 34, 1.5, .5, 1.1, .12, .1, f, .85); }
      if (k === 'aardbeiboom') { tak(q, 1.9, .5, -.12); rond(q.x, y + 2.5, q.z, 1.25, .38, 1.15); rond(q.x + .8, y + 2, q.z + .4, .85, .4, .7); if (f) { dot(q, 20, 1.5, 1.7, 3.2, 0xc25a45, .13, f, .8); dot({ x: q.x + .1, z: q.z - .1 }, 14, 1.45, 1.9, 3.1, .97, .08, 1, .85); } }
      if (k === 'mirte') { for (let i = 0; i < 4; i++) rond(q.x + Math.cos(i * 1.6) * .7, y + .55 + i % 2 * .2, q.z + Math.sin(i * 1.6) * .7, .75, .34, .7); if (R.sz === 1) dot(q, 22, 1.25, .5, 1.3, .98, .07, 1); if (f) dot(q, 30, 1.25, .4, 1.3, .13, .08, f); }
      if (k === 'blad' && f) for (let i = 0; i < 30 * f; i++) { const a = i * 2.4, d = .45 * Math.sqrt(i), x = q.x + Math.cos(a) * d * 1.3, z = q.z + Math.sin(a) * d; for (const b of [0, 1.05, 2.1]) blok(x, hoogte(x, z) + .1, z, a + b, .62, .05, .16, .93, 0, .25); }
      if (k === 'asperges' && f) for (let i = 0; i < 26 * f; i++) { const a = i * 2.4, d = .5 * Math.sqrt(i), x = q.x + Math.cos(a) * d * 1.3, z = q.z + Math.sin(a) * d; blok(x, hoogte(x, z) + .4, z, a, .06, .8 + i % 4 * .12, .06, .3, .08 * Math.sin(i)); blok(x, hoogte(x, z) + .86 + i % 4 * .06, z, a, .1, .2, .1, .22); }
      if (k === 'schelpen' && f) for (let i = 0; i < 46 * f; i++) { const x = q.x + Math.sin(i * 2.7) * 5.5, z = kust(x) - 1.2 - (i * 7 % 10) * .2; if (i % 4 === 0) rond(x, hoogte(x, z) + .1, z, .42, .4, .22); rond(x + .3, hoogte(x + .3, z) + .1, z, .12, .97, .08); }
      if (k === 'honing' && f) { rond(q.x + .5, y + 2.1, q.z + .5, .3, .62, .42); for (let i = 0; i < 12; i++) { const a = t * (1.4 + i % 4 * .3) + i; blok(q.x + .5 + Math.cos(a) * .8, y + 2.1 + Math.sin(a * 1.3 + i) * .5, q.z + .5 + Math.sin(a) * .8, a, .07, .07, .07, .12); } }
    }
  }
  // ---- gewassen op het veld ----
  function veld(R, t) { // de aren, pluimen, peulen en bloemen: wat een gewas van ver herkenbaar maakt
    for (const p of R.plannen) { if (!p.gewas || p.soort === 'oogst' || p.klaar == null || p.vernield) continue; const oogst = R.plannen.find(q => q.soort === 'oogst'), u = R.sz + R.t;
      p.delen.forEach((d, i) => { if (!p.gezet[i] || oogst?.gezet[i]) return; for (let k = 0; k < 4; k++) { const a = ((k + .5) / 4 - .5) * d.sx, x = d.x + a * Math.cos(d.ry), z = d.z - a * Math.sin(d.ry), y = hoogte(x, z), w = Math.sin(t * 1.3 + x) * (.06 + storm * .5);
        if (p.gewas === 'gierst' && u > 1.4) { const h = 1.25; blok(x + w, y + h, z + .16, i, .13, .42, .13, u > 1.8 ? .88 : .6, 1.1, w); } if (p.gewas === 'kikkererwt' && u > .5) { const m = Math.min(1, (u - .4) * 1.2); rond(x, y + .3 * m, z, .36 * m, .6, .26 * m); if (u > 1.6) for (const e of [0, 2, 4]) rond(x + Math.cos(e) * .3, y + .36, z + Math.sin(e) * .3, .08, .95); }
        if (p.gewas === 'tuinboon' && u > 4.2) { const m = Math.min(1, (u - 4) * .8); blok(x, y + .5 * m, z, i, .26, 1 * m, .26, .52); if (u > 4.9) for (const e of [.45, .75]) for (const c of [0, 2.1, 4.2]) rond(x + Math.cos(c + e * 3) * .17, y + e + c * .03, z + Math.sin(c + e * 3) * .17, .065, .99); }
      } }); }
  }
  const DING = { riet: [.74, .12, .12, 1.6], steen: [.66, .5, .34, .42], vis: [.9, .7, .1, .2], leem: [.6, .5, .28, .4], boom: [.36, .16, .16, .16], grot: [.2, .4, .12, .3], plek: [.45, .1, .1, 1.3] };
  function kampBij(R, t) {
    const V0 = R.vuur, y = hoogte(V0.x, V0.z), brandt = R.fase === 'avond' || R.fase === 'raad' || R.fase === 'einde' ? 1 : R.fase === 'storm' ? Math.max(0, .5 - storm) : R.fase === 'uitvoeren' ? Math.max(R.sz > 3 ? .7 : .35, zacht(.86, .95, R.t)) : .4; for (let i = 0; i < 9; i++) blok(V0.x + Math.cos(i * .7) * .8, y + .12, V0.z + Math.sin(i * .7) * .8, i, .38, .28, .32, .52); for (const k of [0, 1, 2]) blok(V0.x, y + .16, V0.z, k * 1.05, .14, .14, 1.1, .25);
    if (brandt > .02) for (let i = 0; i < 6; i++) { const q = (t * .8 + i / 6) % 1; rond(V0.x + Math.sin(i * 2 + t) * .2, y + .2 + q * 1.4 * brandt, V0.z + Math.cos(i * 2) * .2, (.3 - q * .24) * brandt, 0xffc58a); } if (storm < .3) for (let i = 0; i < 5; i++) { const q = (t * .12 + i / 5) % 1; rond(V0.x + q * 1.8, y + 1 + q * 6, V0.z - q, .22 * Math.sin(q * 3.14) + .02, .92); }
    // kisten van het schip onder de boom
    if (R.nu < 3) { const x = R.kamp.x - 1.6, z = R.kamp.z + 1.2, h = hoogte(x, z); blok(x, h + .35, z, .4, 1, .7, .7, .56); blok(x + .9, h + .28, z - .5, 1.1, .8, .55, .6, .5); if (R.nu < 2) blok(x + .1, h + .9, z, .7, .7, .45, .5, .6); }
    // voorraad: elke volle plank is één seizoen eten voor iedereen; acht stuks per plank
    const rek = R.plannen.find(p => p.soort === 'rek' && p.klaar != null), n = Math.round(R.eten * 8), P = voorraadplek(R), rij = Object.entries(R.mand || { schip: 1 }), tot = rij.reduce((q, m) => q + m[1], 0) || 1, wat = i => { let q = (i + .5) / Math.max(1, n) * tot; for (const [k, v] of rij) if ((q -= v) <= 0) return k; return rij[0]?.[0]; }, bol3 = (x, y, z, g, m = .1) => { for (const [a, b, h] of [[-.09, -.07, 0], [.09, -.06, 0], [0, .08, 0], [0, 0, .13]]) rond(x + a, y + m + h, z + b, m, g); }, soort = (i, x, y, z) => { // elke soort eten heeft een eigen vorm op de plank
      const k = wat(i); if (k === 'vissen') for (const a of [-.09, .02, .13]) blok(x + a, y + .16, z, 0, .07, .28, .42, .92); else if (k === 'kaas') { rond(x, y + .1, z, .19, .97, .1); if (i % 2) rond(x, y + .26, z, .16, .94, .08); } else if (k === 'honing') { rond(x, y + .17, z, .17, .62, .18); blok(x, y + .35, z, 0, .16, .06, .16, .95); } else if (k === 'schelpen') bol3(x, y, z, .55, .11); else if (k === 'vijgen') bol3(x, y, z, .2, .11); else if (k === 'bramen' || k === 'mirte') { blok(x, y + .1, z, 0, .32, .2, .34, .66); bol3(x, y + .14, z, .14, .08); } else if (k === 'aardbeiboom') bol3(x, y, z, 0xc25a45, .1); else if (k === 'kastanjes') bol3(x, y, z, .3, .12); else if (k === 'blad') for (const a of [0, 1, 2]) blok(x, y + .1 + a * .07, z, a, .36, .06, .36, .5 + a * .04); else if (k === 'asperges') for (const a of [-.08, 0, .08]) blok(x + a, y + .1 + Math.abs(a), z, 0, .06, .07, .5, .34); else if (k === 'schip') { if (i % 3) { rond(x, y + .19, z, .19, .78, .2); } else { blok(x, y + .17, z, 0, .3, .32, .4, .52); rond(x, y + .34, z, .15, .34, .08); } } else { rond(x, y + .18, z, .18, k === 'kikkererwt' ? .9 : .72, .2); rond(x, y + .38, z, .08, .6); } };
    for (let i = 0; i < n; i++) { if (rek) { const l = Math.floor(i / 8), [x, z] = wereld(rek.vorm, -1.4 + (i % 8) * .4, 0); soort(i, x, hoogte(rek.vorm.x, rek.vorm.z) + .5 + l * .52, z); } else { const a = i % 7, l = Math.floor(i / 14), x = P.x + (a - 3) * .38, z = P.z - .8 + (Math.floor(i / 7) % 2) * .42; soort(i, x, hoogte(P.x, P.z) + .05 + l * .4, z); } }
    // water in de kuil: het peil zakt langs de houten wand
    const kuil = R.plannen.find(p => p.soort === 'kuil' && p.klaar != null); if (kuil) { const v = kuil.vorm, h = hoogte(v.x, v.z), q = kuilPeil(R), top = R.plannen.some(p => p.soort === 'dieper' && p.klaar != null) ? 1.1 : .82; blok(v.x, h + .06, v.z, 0, 1.5, .08, 1.5, .2); if (q > .03) blok(v.x, h + .08 + q * (top - .16), v.z, 0, 1.46, .05, 1.46, .8 + Math.sin(t * 2) * .02); if (R.sz === 4 && R.fase === 'uitvoeren' && q < .97) for (let i = 0; i < 5; i++) { const e = (t * .5 + i / 5) % 1, m = .06 + e * .3; for (let a = 0; a < 6; a++) blok(v.x + Math.sin(i * 2.1) * .35 + Math.cos(a * 1.05) * m, h + .12 + q * (top - .16), v.z + Math.cos(i * 1.7) * .35 + Math.sin(a * 1.05) * m, -a * 1.05, .04, .02, .16, .98 - e * .16); } }
    const dr = R.plannen.find(p => p.soort === 'droogrek' && p.klaar != null); if (dr) for (let i = 0; i < 9; i++) { const [x, z] = wereld(dr.vorm, -1.7 + i * .42, i % 2 ? 0 : .3); blok(x, hoogte(dr.vorm.x, dr.vorm.z) + (i % 2 ? 1.6 : .95), z, dr.vorm.hoek, .1, .44, .2, i % 3 ? .88 : .5, Math.sin(t * 2 + i) * .1); }
    if (R.plannen.some(p => p.soort === 'rookrek' && p.klaar != null)) for (let i = 0; i < 16; i++) rond(V0.x - .9 + (i % 6) * .36, y + 2.55, V0.z - .6 + (i / 6 | 0) * .5, .12, .3);
    // wat de verkenners bij het vuur neerlegden
    if (R.fase === 'plannen') (R.gemeld || []).forEach((id, i) => { const v = VINDEN.find(q => q.id === id), [g, a, b, d] = DING[v.teken], x = V0.x + 1.7 + i * 1.1, z = V0.z + 1.6; blok(x, y + .05, z, .2, 1, .05, 1, .96); for (let k = 0; k < 3; k++) blok(x - .22 + k * .22, y + .14 + (k % 2) * .06, z, .2 + k * .3, a, b, d, g + k * .04); });
  }
  function schip(R, t) { const af = R.fase === 'aankomst' ? zacht(0, 7, R.st) : R.fase === 'dagmars' || R.fase === 'kiezen' ? 1 : R.fase === 'einde' ? 1 : R.nu === 0 ? 1 - (R.fase === 'plannen' ? 0 : zacht(.2, .7, R.t)) : -1; if (af < 0) return; const x = 15 + (1 - af) * 46, z = 82 + (1 - af) * 22, y = .3 + Math.sin(t * .8) * .12; blok(x, y + .4, z, .2, 9, 1.2, 2.6, .5); blok(x - 4.6, y + 1, z + .9, .2, 1.4, 1, 2, .5); blok(x + 4.5, y + 1, z - .9, .2, 1.4, 1, 1.4, .5); blok(x, y + 4.4, z, .2, .2, 7.6, .2, .4); blok(x + .3, y + 4.9, z + .1, .2, .1, 4.4, 5, .95); }
  function vliegBij(R, t) { for (let i = los_.length - 1; i >= 0; i--) { const { d, t: t0, r } = los_[i], q = t - t0; if (q > 7) { los_.splice(i, 1); continue; } if (q < 0) { blok(d.x, d.y, d.z, d.ry, d.sx, d.sy, d.sz, d.t, d.rx + Math.sin(t * 20) * .1, d.rz); continue; } const w = 1 - Math.exp(-q); blok(d.x + q * q * 1.3 + q * 2, d.y + w * 6 + Math.sin(q * 3 + r) * 1.2, d.z + q * 3.5 + Math.sin(q * 2 + r), d.ry + q * 1.4, d.sx, d.sy, d.sz * (.7 + .3 * Math.sin(q * 6)), .95, d.rx + q * 2.3 + r, q * 1.7); } }
  function kringen(R, t) { // een kring in het zand per plek, een steen per gezin
    const l = R.plekken || ['kamp']; l.forEach((pl, i) => { const [x, z] = kringPlek(R, i, l.length), g = R.stenen || [], n = g.map((q, k) => q === pl ? k : -1).filter(k => k >= 0), kies = R.wijs === pl; for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283, px = x + Math.cos(a) * 1.25, pz = z + Math.sin(a) * 1.25; blok(px, hoogte(px, pz) + .03, pz, -a, .16, .05, .46, kies ? ROOD : .93); } n.forEach((k, m) => { const a = m * 1.57 + .5, px = x + Math.cos(a) * .55, pz = z + Math.sin(a) * .55; rond(px, hoogte(px, pz) + .2, pz, .3, [.25, .5, .72, .9][k], .22); }); });
  }
  const kringPlek = (R, i, n) => { const a = K.yaw, u = (i - (n - 1) / 2) * 3, v = 3.1; return [R.vuur.x + Math.cos(a) * u + Math.sin(a) * v, R.vuur.z - Math.sin(a) * u + Math.cos(a) * v]; };
  let storm = 0, klokNu = 0, vuil = { planten: 1, delen: 1, plannen: 1, grond: 1, gewas: 1 }, tg = 0;
  function maat_() { const b = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio || 1, licht ? 1.5 : 2)); ren.setSize(b, h, false); cam.aspect = b / h; cam.fov = b < h ? 54 : 42; if (marge) cam.setViewOffset(b, h, 0, marge / 2, b, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
  let marge = 0; const los_ = []; // zeilen die wegvliegen
  const T3 = new THREE.Vector3();
  const B = {
    K, V, cam, ren, vuil, kringPlek, maat: maat_, omval,
    marge(px) { if (px !== marge) { marge = px; maat_(); } }, // houdt het midden vrij boven een paneel onderaan
    foto(R, t, x, z, afst, yaw, b = 240, h = 180) { // los kiekje van een plek, zonder de camera van de speler te verzetten
      const oud = { ...K }, m0 = marge; if (m0) { marge = 0; maat_(); } Object.assign(K, { x, z, dx: x, dz: z, yaw, dyaw: yaw, afst, dafst: afst, kantel: 0, dkantel: 0, hoog: 0, dhoog: 0, volg: null }); B.teken(R, 0, t); const s = document.createElement('canvas'), q = Math.min(canvas.width, canvas.height * b / h), v = q * h / b; s.width = b; s.height = h; s.getContext('2d').drawImage(canvas, (canvas.width - q) / 2, (canvas.height - v) / 2, q, v, 0, 0, b, h); Object.assign(K, oud); if (m0) { marge = m0; maat_(); } return s.toDataURL('image/jpeg', .7);
    },
    val(d) { val.push({ d, t: klokNu }); },
    vlieg(delen) { delen.forEach((d, i) => los_.push({ d, t: klokNu + i * .12, r: i * 1.7 })); vuil.delen = 1; },
    kap(i) { omval.set(i, klokNu); vuil.planten = 1; },
    proef(p, fout) { proef = p; proefFout = !!fout; vuil.plannen = 1; },
    scherm(x, y, z) { T3.set(x, y, z).project(cam); return { x: (T3.x + 1) / 2 * canvas.clientWidth, y: (1 - T3.y) / 2 * canvas.clientHeight, voor: T3.z < 1, d: cam.position.distanceTo(new THREE.Vector3(x, y, z)) }; },
    raak(px, py) { // punt op de grond onder de vinger
      T3.set(px / canvas.clientWidth * 2 - 1, 1 - py / canvas.clientHeight * 2, .5).unproject(cam).sub(cam.position).normalize(); const p = cam.position; let v = 0; for (let s = .5; s < 520; s += Math.max(.25, s * .012)) { const x = p.x + T3.x * s, y = p.y + T3.y * s, z = p.z + T3.z * s; if (y <= Math.max(0, hoogte(x, z))) { let a = v, b = s; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (p.y + T3.y * m <= Math.max(0, hoogte(p.x + T3.x * m, p.z + T3.z * m))) b = m; else a = m; } return { x: p.x + T3.x * b, z: p.z + T3.z * b }; } v = s; } return null;
    },
    naar(x, z, afst, yaw, hoog = 0) { K.volg = null; K.dhoog = hoog; K.dx = x; K.dz = z; if (afst) K.dafst = afst; if (yaw != null) { let d = yaw - K.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); K.dyaw = K.yaw + d; } K.dkantel = 0; K.traag = true; },
    vrijeHoek(R, x, z, afst, yaw) { // draai tot er geen boom of huis tussen camera en detail staat
      const weg = weggehaald(R), h = R.plannen.filter(p => p.soort === 'hut' && Math.hypot(p.vorm.x - x, p.vorm.z - z) < afst + 9), last = y => { let n = Math.abs(y - yaw) * .3; const dx = Math.sin(y), dz = Math.cos(y); for (const p of PLT) { if (p.soort || weg.has(p.i)) continue; const a = (p.x - x) * dx + (p.z - z) * dz; if (a > 2 && a < afst + 2 && Math.abs((p.x - x) * dz - (p.z - z) * dx) < (afst > 18 ? 3.6 : 2.6)) n += 2; } for (const p of [...BOMEN, ...BUREN]) { if (p.id === R.valboom?.id) continue; const a = (p.x - x) * dx + (p.z - z) * dz; if (a > -2 && a < afst + 4 && Math.abs((p.x - x) * dz - (p.z - z) * dx) < 5) n += 3; } for (const p of h) for (let a = 2.4; a < afst + 1; a += 1.2) if (erin(p, x + dx * a, z + dz * a, .6)) { n += 3; break; } return n; };
      let best = yaw, m = 1e9; for (let i = 0; i < 12; i++) { const y = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .52, n = last(y); if (n < m) { m = n; best = y; } } return best;
    },
    teken(R, dt, t) {
      klokNu = t; tg -= dt; if (tg < 0) { tg = 1.5; vuil.grond = vuil.gewas = 1; }
      camera(dt, t); licht_(R, t); if (omval.size) vuil.planten = 1; if (val.length) vuil.delen = 1;
      if (vuil.planten) plantenBij(R); if (vuil.delen) delenBij(R); if (vuil.plannen) plannenBij(R); if (vuil.grond) grondBij(R); if (vuil.gewas) gewasBij(R); vuil.planten = vuil.delen = vuil.plannen = vuil.grond = vuil.gewas = 0;
      nl = nb = 0; nevelBij(R, dt);
      R.wie.forEach((w, i) => mens(w, t, { g: [.3, .38, .46, .34][w.gezin], stok: i > 9 || i === 3 })); R.kinderen.forEach((k, i) => { const spring = k.bij && Math.sin(t * 2 + i * 2) > .2; mens({ ...k, y: hoogte(k.x, k.z) + (spring ? Math.abs(Math.sin(t * 7)) * .3 : 0) }, t, { zwaai: k.bij, g: .55 }); });
      R.geiten.forEach((g, i) => geit(g.x, hoogte(g.x, g.z) + (g.stil ? 0 : Math.abs(Math.sin(t * 9 + i)) * .1), g.z, g.hoek, t + i * 2, g.m, .78 + i * .045)); for (const h of R.honden) hond(h, t); ezel(R.ezel, t);
      for (const b of BOMEN) groteBoom(R, b, t); for (const b of BUREN) if (R.boom === b.bij || R.gezien(b.x, b.z)) groteBoom(R, b, t, b.m); if (R.boom) { groei(R, t); veld(R, t); } if (R.boom) kampBij(R, t); schip(R, t); vliegBij(R, t); if (R.fase === 'raad' || R.fase === 'einde') kringen(R, t);
      { const h = R.extra.find(q => q.id === 'stapel'); if (h?.rest > 0) { const y = hoogte(h.x, h.z), n = Math.min(60, Math.ceil(h.rest / 2)); let i = 0; for (let l = 0; i < n; l++) for (let k = 0; k < 12 - l && i < n; k++, i++) blok(h.x, y + .12 + l * .2, h.z + (k + l * .5 - 5.5) * .23, Math.PI / 2, .2, .19, 2.2, .46); } }
      { const g = R.extra.find(q => q.id === 'gras'); if (g && (R.sz === 1 || R.sz === 2 && !R.stormGeweest)) for (let i = 0; i < 150; i++) { const a = i * 2.4, q = .36 * Math.sqrt(i), x = g.x + Math.cos(a) * q, z = g.z + Math.sin(a) * q, m = i / 150 > (g.rest - 36) / 24 ? .12 : .75 + (i % 5) * .08; blok(x, hoogte(x, z) + m / 2, z, i, .1, m, .1, .76 + (i % 4) * .03, Math.sin(t * 1.4 + x) * .1); } } // het lange gras: wat gemaaid is, staat kort
      for (const p of R.plannen) if (p.klaar == null && !p.vernield) { let k = 0; const y = hoogte(...p.werf); for (const m in p.voorraad) { const n = Math.min(24, p.voorraad[m]), x = p.werf[0] + k * 1.1, z = p.werf[1]; if (n > 0) k++; for (let i = 0; i < n; i++) m === 'steen' || m === 'leem' ? blok(x - .5 + (i % 3) * .5, y + .16 + ((i / 6) | 0) * .3, z - .3 + ((i / 3 | 0) % 2) * .5, i * .1, .46, .3, .42, m === 'leem' ? .66 : .7) : m === 'zeil' ? blok(x, y + .12 + i * .1, z, .2, 1, .1, .7, .95) : blok(x - .4 + (i % 4) * .22, y + .12 + ((i / 4) | 0) * .2, z, .2, .19, .18, m === 'gras' ? 1.2 : m === 'riet' ? 1.9 : 2.3, m === 'gras' ? .78 : m === 'riet' ? .74 : .46); } }
      for (let i = 0; i < 5; i++) { const a = t * .13 + i * 1.3; vogel(20 + Math.cos(a) * (40 + i * 9), 17 + i * 2 + Math.sin(a * 2) * 3, 62 + Math.sin(a) * 22, -a, t + i, 1, .97); }
      for (const v of VINDEN) if (R.bekend(v.id)) { if (v.id === 'riet') for (let i = 0; i < 46; i++) { const a = i * 2.4, q = .7 * Math.sqrt(i), x = v.x + Math.cos(a) * q * 1.3, z = v.z + Math.sin(a) * q; blok(x, hoogte(x, z) + .9, z, i, .09, 1.7 + (i % 5) * .2, .09, .62 + (i % 4) * .05, Math.sin(t * 1.3 + i * .3) * (.06 + storm * .4)); } if (v.id === 'leem') for (let i = 0; i < 10; i++) { const z = v.z - 2.2 + i * .5, x = v.x + Math.sin(i) * .3; blok(x, hoogte(x, z) + .1, z, i * .3, 1.3, .5, .7, .9, 0, -.3); } if (v.id === 'grot') { rond(v.x, hoogte(v.x, v.z) + .9, v.z - 1.8, 2.4, .56, 1.9); rond(v.x + 2, hoogte(v.x + 2, v.z) + .5, v.z - 1.2, 1.5, .62, 1.2); blok(v.x - .1, hoogte(v.x, v.z) + .6, v.z + .1, .1, 1.7, 1.2, .5, .14); } if (v.dorp && R.fase !== 'storm') for (let i = 0; i < 8; i++) { const q = (t * .07 + i / 8) % 1; rond(v.x + q * 3, hoogte(v.x, v.z) + .5 + q * 13, v.z, (.25 + q * 1.1) * Math.sin(q * 3.14), .93); } }
      if (R.hulp && !R.hulp.klaar && R.fase === 'uitvoeren') R.hulp.stuk.forEach(([x, z, op], i) => { if (op) return; const y = hoogte(x, z), w = HULP[R.nu].wat, l = 1 + Math.sin(t * 3 + i) * .06; if (w === 'takken') { blok(x, y + .12, z, i * 1.7, .14 * l, .14 * l, 1.5 * l, .42); blok(x + .2, y + .16, z + .1, i * 1.7 + .7, .09, .09, .7, .46); } else if (w === 'asperges') for (let k = 0; k < 4; k++) blok(x + (k - 1.5) * .12, y + .35 * l, z + (k % 2) * .12, k, .06, .7 * l, .06, .5 + k * .05); else { const g = { schelpen: .95, vijgen: .34, kastanjes: .28 }[w]; for (let k = 0; k < 3; k++) rond(x + Math.cos(k * 2.1) * .2, y + .14, z + Math.sin(k * 2.1) * .2, .18 * l, g, (w === 'schelpen' ? .09 : .17) * l); } }); if (R.hulp && R.fase === 'uitvoeren' && HULP[R.nu].wat !== 'takken' && R.hulp.klaar !== 'zelf') { const { x, z } = R.hulp, y = hoogte(x, z), n = R.hulp.stuk.filter(s => s[2]).length; rond(x, y + .28, z, .5, .6, .3); for (let k = 0; k < n * 2; k++) rond(x + Math.cos(k * 2.4) * .26, y + .5, z + Math.sin(k * 2.4) * .26, .14, .85, .1); }
      for (const [id, v] of R.actief) V[vondst(id).beeld](v, t);
      los.count = nl; bol.count = nb; af(los); af(bol); ren.render(sc, cam);
    },
  };
  maat_(); return B;
}
