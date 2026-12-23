// De grijze maquette: tekent wat ronde.js zegt en weet zelf niets van de regels.
import * as THREE from 'three';
import { X0, Z0, NX, NZ, STAP, rasterHoogte as H, hoogte, helling, beekX, kust, PLANTEN, DORP, RUINE, WEIDE, STRAND, BRONNEN, klem, zacht, toeval } from './land.js';
import { celVan } from './wegen.js';
import { VUUR, bedTotaal, weggehaald } from './ronde.js';
import { SOORTEN, isLijn, maat, wereld, midden, erin } from './plannen.js';
import { vondst } from './vondsten.js';

export const ROOD = 0xd2432c;
const grijs = (c, g) => c.setRGB(g, g * .985, g * .955, THREE.SRGBColorSpace);
const meng = (a, b, t) => a + (b - a) * t;

export function maakBeeld(canvas, licht) {
  const ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.toneMapping = THREE.NoToneMapping;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .3, 700), lucht = new THREE.Color();
  sc.background = lucht; sc.fog = new THREE.Fog(0xcccccc, 90, 420);
  const zon = new THREE.DirectionalLight(0xffffff, 2.4), hemel = new THREE.HemisphereLight(0xffffff, 0x8f8b84, 1.5); zon.castShadow = true;
  zon.shadow.mapSize.set(licht ? 1024 : 2048, licht ? 1024 : 2048); zon.shadow.bias = -.0006; zon.shadow.normalBias = .12; sc.add(zon, zon.target, hemel);
  const vuur = new THREE.PointLight(0xffb27a, 0, 34, 1.6); vuur.position.set(VUUR.x, hoogte(VUUR.x, VUUR.z) + 1.4, VUUR.z); sc.add(vuur);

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
  const beekMat = new THREE.MeshLambertMaterial({ color: 0xc3cacc, transparent: true, opacity: .95 }), beekB = [];
  function maakBeek(br) { const v = [], id = []; let n = 0; for (let z = -96; z < 72; z += 2) { const x = beekX(z), y = hoogte(x, z) + .28; v.push(x - br, y, z, x + br, y, z); if (n) id.push(2 * n - 2, 2 * n, 2 * n - 1, 2 * n - 1, 2 * n, 2 * n + 1); n++; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeVertexNormals(); const m = new THREE.Mesh(g, beekMat); m.receiveShadow = true; sc.add(m); return m; }
  beekB.push(maakBeek(.45), maakBeek(1.15), maakBeek(1.9));

  // ---- instanties ----
  const doos = new THREE.BoxGeometry(1, 1, 1), bolG = new THREE.IcosahedronGeometry(1, 1), wit = () => new THREE.MeshLambertMaterial({ color: 0xffffff });
  const veel = (g, n, m = wit(), s = true) => { const q = new THREE.InstancedMesh(g, m, n); q.count = 0; q.frustumCulled = false; q.castShadow = s; q.receiveShadow = s; q.setColorAt(0, new THREE.Color(1, 1, 1)); sc.add(q); return q; };
  const vast = veel(doos, 9000), los = veel(doos, 2600), bol = veel(bolG, 900), stamM = veel(new THREE.CylinderGeometry(.13, .2, 1, 6).translate(0, .5, 0), 800), kroon = veel(bolG, 1900), gewas = veel(new THREE.ConeGeometry(.3, 1, 5).translate(0, .5, 0), 5000);
  const spook = veel(doos, 1600, new THREE.MeshBasicMaterial({ color: ROOD, transparent: true, opacity: .3, depthWrite: false }), false);
  const o = new THREE.Object3D(), c = new THREE.Color(); o.rotation.order = 'YXZ';
  const zetIn = (m, i, x, y, z, ry, rx, rz, sx, sy, sz, g) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (g != null) m.setColorAt(i, g > 1 ? c.setHex(g) : grijs(c, g)); };
  const af = m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  let nl = 0, nb = 0;
  const blok = (x, y, z, ry, sx, sy, sz, g, rx = 0, rz = 0) => { if (nl < 2600) zetIn(los, nl++, x, y, z, ry, rx, rz, sx, sy, sz, g); };
  const rond = (x, y, z, r, g, sy = r) => { if (nb < 900) zetIn(bol, nb++, x, y, z, 0, 0, 0, r, sy, r, g); };

  // ---- planten ----
  const PLT = PLANTEN.map((p, i) => ({ ...p, y: hoogte(p.x, p.z), i })), omval = new Map();
  function plantenBij(R) {
    const weg = weggehaald(R), droog = R.sz === 2, kaal = R.sz === 4; let s = 0, k = 0;
    for (const p of PLT) {
      const val = omval.get(p.i); if (weg.has(p.i) && !val) { if (!p.soort) { zetIn(stamM, s++, p.x, p.y - .1, p.z, p.hoek, 0, 0, 1.5, .45, 1.5, .66); } continue; }
      if (p.soort) { zetIn(kroon, k++, p.x, p.y + .28 * p.m, p.z, p.hoek, 0, 0, .95 * p.m, .6 * p.m, .85 * p.m, (droog ? .52 : .44) + (p.i % 7) * .012); continue; }
      const h = 3.1 * p.m, kn = val ? Math.min(1, (klokNu - val) / 1.6) ** 2 * 1.5 : 0;
      zetIn(stamM, s++, p.x, p.y - .15, p.z, p.hoek, kn, 0, 1.2, h * .6, 1.2, .4); const u = h * .72;
      zetIn(kroon, k++, p.x + Math.sin(p.hoek) * Math.sin(kn) * u, p.y + Math.cos(kn) * u, p.z + Math.cos(p.hoek) * Math.sin(kn) * u, p.hoek, 0, 0, 1.45 * p.m * (kaal ? .85 : 1), 1.5 * p.m, 1.4 * p.m, (R.sz === 5 && p.i % 5 === 0 ? .86 : .36) + (p.i % 9) * .012);
      if (val && klokNu - val > 2.2) omval.delete(p.i);
    }
    for (const p of R.plannen) p.delen.forEach((d, i) => { if (!d.plant || !p.gezet[i]) return; const g = d.plant * Math.min(1, .3 + .13 * (p.klaar == null ? 0 : R.nu + R.t - p.klaar)); zetIn(stamM, s++, d.x, d.y - .1, d.z, d.ry, 0, 0, 1.1 * g + .3, 2.6 * g, 1.1 * g + .3, .42); zetIn(kroon, k++, d.x, d.y + 3 * g, d.z, d.ry, 0, 0, 1.8 * g, 1.7 * g, 1.8 * g, .4); });
    // dorpsboom
    const y = hoogte(DORP.x, DORP.z); zetIn(stamM, s++, DORP.x, y - .2, DORP.z, 0, 0, .05, 3.4, 3.4, 3.4, .4);
    for (const [a, b, e, r] of [[0, 5, 0, 2.5], [1.8, 4.3, .8, 1.9], [-1.7, 4.4, .5, 2], [.2, 4.2, -1.9, 1.9], [-.3, 4, 1.9, 1.7]]) zetIn(kroon, k++, DORP.x + a, y + b, DORP.z + e, a, 0, 0, r, r * .82, r, .37 + Math.abs(a) * .02);
    stamM.count = s; kroon.count = k; af(stamM); af(kroon);
  }

  // ---- gebouwde delen ----
  let val = []; const VAL = .32;
  function delenBij(R) {
    let n = 0; val = val.filter(v => klokNu - v.t < VAL); const bez = new Map(val.map(v => [v.d, v.t]));
    for (const [x, y, z, ry, sx, sy, sz, g, rx] of ruine) zetIn(vast, n++, x, y, z, ry, rx || 0, 0, sx, sy, sz, g);
    for (const p of R.plannen) for (let i = 0; i < p.delen.length; i++) { const d = p.delen[i]; if (!p.gezet[i] || d.plant || n > 8990) continue; let y = d.y; const t = bez.get(d); if (t != null) y += (1 - (klokNu - t) / VAL) ** 2 * .7; zetIn(vast, n++, d.x, y, d.z, d.ry, d.rx, d.rz, d.sx, d.sy, d.sz, d.t); }
    vast.count = n; af(vast);
  }
  const ruine = []; { const r = toeval(5); const { x, z } = RUINE, y = hoogte(x, z) - .3; for (let l = 0; l < 13; l++) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, top = 5 + 6 * Math.max(0, Math.cos(a - 3.6)) + r() * 1.4; if (l > top || (i === 3 && l < 4)) continue; ruine.push([x + Math.cos(a) * 3.2, y + .35 + l * .66, z + Math.sin(a) * 3.2, -a, .9, .65, 1.42, .6 + r() * .12]); } for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 4 + r() * 5, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; ruine.push([px, hoogte(px, pz) + .15, pz, r() * 6, .5 + r() * .7, .4 + r() * .3, .5 + r() * .4, .58 + r() * .12, r() * .5]); } for (let i = 0; i < 9; i++) for (let l = 0; l < 3 - (i > 4 ? 1 : 0) - (i > 7 ? 1 : 0); l++) { const px = x + 5 + i * 1.25, pz = z - 6 + i * .3; ruine.push([px, hoogte(px, pz) + .2 + l * .5, pz, -.25, 1.2, .5, .8, .6 + r() * .1]); }
    for (let i = 0; i < 34; i++) { const b = BRONNEN[0], a = r() * 6.28, d = 1.5 + r() * 5, px = b.x + Math.cos(a) * d, pz = b.z - 2 + Math.sin(a) * d * .7, m = .5 + r(); ruine.push([px, hoogte(px, pz) + .1, pz, r() * 6, m, m * .7, m * .9, .62 + r() * .12, r() * .6]); } }

  function gewasBij(R) {
    let n = 0; for (const p of R.plannen) { if (p.soort !== 'akker' || p.klaar == null) continue; const t = R.sz + R.t; let h, g = .62;
      if (p.graan) { const q = (t - 3 + 6) % 6; h = q < .3 ? 0 : q < 3 ? .12 + q * .12 : q < 4.15 ? .5 + (q - 3) * .45 : q < 4.9 ? 1 : 0; g = q > 3.8 ? .84 : .5; } else { h = .22 + .2 * Math.min(1, R.nu + R.t - p.klaar); g = .46; }
      const maai = p.graan && (t - 3 + 6) % 6 >= 4 && (t - 3 + 6) % 6 < 5 ? R.t : -1;
      p.delen.forEach((d, i) => { if (!h || (maai >= 0 && i / p.delen.length < maai * 1.1)) return; const m = 5; for (let k = 0; k < m && n < 5000; k++) { const u = ((k + .5) / m - .5) * d.sx, cs = Math.cos(d.ry), sn = Math.sin(d.ry), q = ((i * 31 + k * 17) % 10) / 10; zetIn(gewas, n++, d.x + u * cs, d.y + .08 + u * Math.sin(d.rz), d.z - u * sn, q * 6, 0, 0, .75 + q * .4, h * (.85 + q * .3), .75 + q * .4, g + q * .05); } }); }
    gewas.count = n; af(gewas);
  }
  const KN = new Float32Array(NX * NZ); { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) KN[j * NX + i] = helling(X0 + i * STAP, Z0 + j * STAP, 2).s; }
  function grondBij(R) {
    const u = R.sz + R.t, na = (R.sz + 1) % 6, T = zacht(.55, 1, R.t), GR = [.72, .76, .85, .75, .68, .7], SN = [99, 99, 99, 60, 21, 38], gr = meng(GR[R.sz], GR[na], T), sn = meng(SN[R.sz], SN[na], T);
    for (let k = 0; k < NX * NZ; k++) {
      const x = X0 + (k % NX) * STAP, z = Z0 + ((k / NX) | 0) * STAP, h = H[k], s = KN[k]; let g = gr + (((k * 7919) % 13) / 13 - .5) * .025;
      g = meng(g, .57, zacht(.55, 1.1, s)); if (z > 40) g = meng(g, .84, 1 - zacht(.7, 1.6, h)); if (h < .1) g = .66;
      const b = Math.abs(x - beekX(z)); if (b < 4 && z < kust(x)) g = meng(g, .72, 1 - zacht(1.5, 4, b));
      g = meng(g, .96, zacht(sn - 3, sn + 6, h + (k * 31 % 7) * .4) * (1 - zacht(.9, 1.5, s) * .7)); g = meng(g, R.sz === 4 ? .5 : .87, Math.min(1, R.net.slijt[k] * .75));
      grijs(c, g); kl[k * 3] = c.r; kl[k * 3 + 1] = c.g; kl[k * 3 + 2] = c.b;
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
    const hef = w.doet === 'bouwen' ? 1.5 + Math.sin(t * 7) * .5 : w.last || w.draagt ? 1.35 : o2.zwaai ? 2.7 + Math.sin(t * 9) * .3 : null;
    for (const k of [-1, 1]) { const a = hef ?? -st * k * .9 + buk, [ax, az] = lokaal(k * .3, Math.sin(a) * .24 + Math.sin(buk) * .2); blok(ax, y + (1.27 - zit - Math.cos(a) * .24 - buk * .12) * m, az, h, .11 * m, .56 * m, .12 * m, g * .92, -a); }
    if (w.last || w.draagt) { const [lx, lz] = lokaal(0, .48), q = w.last?.mat; if (q === 'hout') blok(...[w.x], y + 1.62 * m, w.z, h, .16, .16, 2.3, .45); else if (q === 'water') { rond(lx, y + 1.1 * m, lz, .2 * m, .8, .26 * m); } else if (q === 'eten') rond(lx, y + 1.05 * m, lz, .22 * m, .55, .16 * m); else blok(lx, y + 1.08 * m, lz, h, .46 * m, .3 * m, .32 * m, .8); }
  }
  function geit(x, y, z, h, t, s = 1, g = .82) { const sn = Math.sin(h), cs = Math.cos(h), L = (a, b) => [x + (a * cs + b * sn) * s, z + (-a * sn + b * cs) * s]; blok(x, y + .55 * s, z, h, .3 * s, .36 * s, .8 * s, g); for (const [a, b] of [[-.1, .3], [.1, .3], [-.1, -.3], [.1, -.3]]) { const [lx, lz] = L(a, b); blok(lx, y + .2 * s, lz, h, .08 * s, .42 * s, .08 * s, g * .8); } const k = Math.max(0, Math.sin(t * .7)) * .35, [hx, hz] = L(0, .52); blok(hx, y + (.82 - k) * s, hz, h, .18 * s, .22 * s, .32 * s, g * .95, .3); const [qx, qz] = L(0, .42); blok(qx, y + (1 - k) * s, qz, h, .16 * s, .22 * s, .05 * s, .4, -.5); }
  const vogel = (x, y, z, h, t, s = 1, g = .3) => { const f = Math.sin(t * 7) * .6; for (const k of [-1, 1]) blok(x + Math.cos(h) * k * .3 * s, y + Math.abs(f) * .1 * s, z - Math.sin(h) * k * .3 * s, h, .62 * s, .04 * s, .14 * s, g, 0, k * f); };

  // ---- details ----
  const V = {
    schelp(v, t) { for (let i = 0; i < 6; i++) { const a = i * 1.1; blok(v.x + Math.cos(a) * .5, v.y + .35, v.z + Math.sin(a) * .4, a, 1, .8, .7, .6 + i * .02, .2); } for (let i = 0; i < 7; i++) rond(v.x - .3 + (i % 4) * .28, v.y + .8 - (i % 3) * .02, v.z + .3 + (i >> 2) * .3, .13, .96, .05); },
    geit(v, t) { geit(v.x, v.y, v.z, 1 + Math.sin(t * .3) * .8, t, 1.1, .92); },
    paal(v, t) { blok(v.x, .7, v.z, .3, .5, 1.9, .5, .55, 0, .12); blok(v.x + .05, 1.25, v.z, .3, .56, .12, .56, .34, 0, .12); },
    fundering(v, t) { const s = Math.sin(v.hoek), q = Math.cos(v.hoek), L = (a, b, ry, l) => { const n = Math.ceil(l / 1.2); for (let i = 0; i < n; i++) { const u = (i + .5) / n * l - l / 2, la = a + (ry ? 0 : u), lb = b + (ry ? u : 0), x = v.x + la * q + lb * s, z = v.z - la * s + lb * q; blok(x, hoogte(x, z) + .03, z, v.hoek, ry ? .4 : 1.05, .07, ry ? 1.05 : .4, .95); } }; L(0, 2.3, 0, 9); L(0, -2.3, 0, 9); L(-4.4, 0, 1, 4.4); L(4.4, 0, 1, 4.4); L(0, 0, 1, 4.4); },
    puin(v, t) { for (let i = 0; i < 16; i++) { const a = i * 2.4, d = .35 * Math.sqrt(i) * 1.1, x = v.x + Math.cos(a) * d * 1.6, z = v.z + Math.sin(a) * d; blok(x, hoogte(x, z) + .2 + (i < 5 ? .35 : 0), z, i, .75, .4, .5, .7 + (i % 5) * .03, i % 3 * .15); } },
    molensteen(v, t) { for (let i = 0; i < 10; i++) { const a = i * .628; blok(v.x + Math.cos(a) * .5, v.y + .28, v.z + Math.sin(a) * .5, -a, .45, .24, .36, .88, 0, .1); } },
    vogels(v, t) { for (let i = 0; i < 7; i++) { const x = v.x + Math.sin(i * 2.3) * 4, z = v.z + Math.cos(i * 1.7) * 3, y = hoogte(x, z), p = Math.max(0, Math.sin(t * .8 + i * 2)) > .8 ? .5 : 0; for (const k of [-.06, .06]) blok(x + k, y + .4, z, 0, .04, .8, .04, .35); rond(x, y + .95, z, .26, .72, .2); blok(x, y + 1.25 - p * .5, z + .25 + p * .3, 0, .06, .7, .06, .8, .3 + p); rond(x, y + 1.6 - p, z + .36 + p * .4, .09, .3); } },
    paddenstoel(v, t) { for (let i = 0; i < 9; i++) { const a = i * .7, x = v.x + Math.cos(a) * .9, z = v.z + Math.sin(a) * .9, y = hoogte(x, z), m = .8 + (i % 3) * .25; blok(x, y + .12 * m, z, 0, .08 * m, .28 * m, .08 * m, .9); rond(x, y + .28 * m, z, .17 * m, .8, .1 * m); } },
    lichtvlek(v, t) { const h = v.yaw, q = Math.cos(h), n = Math.sin(h), b = (a, y, w, k, rz = 0) => blok(v.x + a * q + .02 * n, v.y + y, v.z - a * n + .02 * q, h, w, k, .05, .99, 0, rz); b(-.32, .3, .07, .5); b(-.32, .52, .32, .13); b(.3, .3, .36, .18); b(.52, .36, .16, .05, .7); b(.52, .24, .16, .05, -.7); b(.18, .33, .05, .05); },
    bron(v, t) { for (let i = 0; i < 9; i++) { const a = i * .7; blok(v.x + Math.cos(a) * 1.1, v.y + .12, v.z + Math.sin(a) * .9, a, .5, .34, .4, .5); } rond(v.x, v.y + .02, v.z, .95, .93, .1); for (let i = 0; i < 16; i++) { const z = v.z + .8 + i * .4, x = v.x + Math.sin(i * .5) * .35; blok(x, hoogte(x, z) + .04, z, Math.cos(i * .5) * .4, .42 - i * .018, .05, .5, .93 + Math.sin(t * 4 - i) * .05); } },
    stam(v, t) { blok(v.x, v.y + .5, v.z, .7, .55, .55, 5.4, .38); for (let i = 0; i < 8; i++) { const a = i * .8; blok(v.x - Math.sin(.7) * 2.8, v.y + .6 + Math.sin(a) * .6, v.z - Math.cos(.7) * 2.8, .7, .12, .8, .5, .3, a); } for (let i = 0; i < 4; i++) rond(v.x + Math.sin(.7) * (2 + i * .5), v.y + .6 + (i % 2) * .5, v.z + Math.cos(.7) * (2 + i * .5), .8, .42); },
    sporen(v, t) { for (let i = 0; i < 16; i++) { const x = v.x - 6 + i * .75, z = v.z + Math.sin(i * .4) * 1 + (i % 2) * .22; blok(x, hoogte(x, z) + .02, z, .2, .16, .05, .2, .3); } const x = v.x + 6.4, z = v.z; for (let i = 0; i < 5; i++) rond(x + Math.cos(i * 1.2) * .7, hoogte(x, z) + .15 + Math.sin(i * .8) * .3, z + Math.sin(i * 1.2) * .5, .45, .5); if (Math.sin(t * .6) > .1) { rond(x - .2, hoogte(x, z) + .3, z, .2, .34); blok(x - .35, hoogte(x, z) + .52, z, 0, .07, .16, .07, .3); blok(x - .1, hoogte(x, z) + .52, z, 0, .07, .16, .07, .3); } },
    leem(v, t) { for (let i = 0; i < 10; i++) { const z = v.z - 2.2 + i * .5, x = v.x + Math.sin(i) * .3; blok(x, hoogte(x, z) + .1, z, i * .3, 1.3, .5, .7, .9, 0, -.3); } },
    olijf(v, t) { blok(v.x, v.y + .8, v.z, .3, .55, 1.8, .5, .45, .2, .15); blok(v.x + .3, v.y + 1.7, v.z + .1, .3, .3, 1.1, .3, .45, .1, -.5); for (const [a, b, e] of [[.8, 2.5, .2], [-.5, 2.6, -.3], [.1, 3, .5], [.2, 2.4, -.8]]) rond(v.x + a, v.y + b, v.z + e, .95, .68, .7); for (let i = 0; i < 18; i++) rond(v.x + .1 + Math.cos(i * 2.4) * 1.1, v.y + 2.6 + Math.sin(i * 1.7) * .6, v.z + Math.sin(i * 2.4) * 1.1, .07, .99); },
    zwerm(v, t) { rond(v.x + .5, v.y - .3, v.z + .9, .3, .2, .5); for (let i = 0; i < 26; i++) { const a = t * (1.6 + (i % 5) * .3) + i, r = .5 + (i % 4) * .22; blok(v.x + .5 + Math.cos(a) * r, v.y - .3 + Math.sin(a * 1.3 + i) * .7, v.z + .9 + Math.sin(a) * r, a, .07, .07, .07, .12); } },
    lam(v, t) { const h = Math.abs(Math.sin(t * 3)) * (Math.sin(t * .5) > 0 ? .35 : 0); geit(v.x, v.y, v.z, .6, t * .2, 1.1, .7); geit(v.x + 1.2, v.y + h, v.z + .5, -.9 + Math.sin(t * .5), t, .55, .98); },
    dolfijn(v, t) { for (let i = 0; i < 3; i++) { const q = (t * .22 + i * .23) % 1, x = v.x - 14 + ((t * 1.4 + i * 3) % 30), y = Math.sin(q * 6.28) * 1; if (y > -.2) { blok(x, y * .9, v.z + i * 1.6, 0, 1.9, .5, .45, .4, 0, Math.cos(q * 6.28) * .6); const k = Math.cos(q * 6.28) * .6; blok(x - .1, y * .9 + .4, v.z + i * 1.6, 0, .4, .4, .1, .36, 0, .5); blok(x + 1.15, y * .9 + k * .75, v.z + i * 1.6, 0, .5, .2, .2, .45, 0, k); blok(x - 1.1, y * .9 - k * .8, v.z + i * 1.6, 0, .4, .08, .7, .36, 0, k); } } },
    schildpad(v, t) { const x = v.x + Math.sin(t * .02) * 5, z = v.z + Math.cos(t * .02) * 2, y = hoogte(x, z), h = Math.cos(t * .02) > 0 ? 1.57 : -1.57, s = Math.sin(h); rond(x, y + .16, z, .42, .4, .3); rond(x, y + .2, z, .34, .5, .32); rond(x + s * .5, y + .2, z, .11, .6); for (const [a, b] of [[.28, .32], [.28, -.32], [-.28, .32], [-.28, -.32]]) blok(x + a, y + .07, z + b, h, .12, .14, .2, .55, Math.sin(t * 2 + a * 9 + b * 5) * .4); },
    vuurvlieg(v, t) { for (let i = 0; i < 26; i++) { const a = i * 2.4 + t * .12 * (i % 3 - 1), d = .8 + (i % 7) * .6, x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d, g = Math.sin(t * 1.7 + i * 1.9); if (g > -.2) rond(x, hoogte(x, z) + .6 + Math.sin(t * .6 + i) * .5 + (i % 4) * .25, z, .05 + .05 * Math.max(0, g), 0xfff2b0); } },
    zitter(v, t) { mens({ x: v.x, z: v.z, hoek: .1, stil: true, m: 1 }, t, { zit: 1 }); blok(v.x, v.y + .15, v.z - .1, .1, .9, .4, .6, .55); },
    scherf(v, t) { for (let i = 0; i < 6; i++) blok(v.x + Math.cos(i * 1.05) * .5, v.y + .1, v.z + Math.sin(i * 1.05) * .4, i, .5, .2, .4, .36); blok(v.x, v.y + .32, v.z, .5, .5, .4, .1, .92, -.5); blok(v.x + .01, v.y + .34, v.z + .06, .5, .4, .07, .06, .2, -.5); },
    hand(v, t) { const s = Math.sin(v.hoek), q = Math.cos(v.hoek), b = (a, y, w, h) => blok(v.x + a * q + .06 * s, v.y - .25 + y, v.z - a * s + .06 * q, v.hoek, w, h, .06, .22); blok(v.x, v.y - .15, v.z, v.hoek, .9, .8, .06, .92); b(0, 0, .22, .22); for (let i = 0; i < 4; i++) b(-.1 + i * .066, .2 - Math.abs(i - 1.4) * .02, .045, .2); b(.17, .04, .14, .05); },
    nest(v, t) { rond(v.x, v.y - .1, v.z, .24, .35, .16); for (let i = 0; i < 2; i++) { const a = t * (1.1 + i * .3) + i * 3; vogel(v.x + Math.cos(a) * 3, v.y + .6 + Math.sin(a * 2) * .8, v.z + 2 + Math.sin(a) * 2.5, -a, t * 2 + i, .55, .15); } },
    kat(v, t) { blok(v.x, v.y + .14, v.z, .5, .24, .24, .62, .2); rond(v.x + .2, v.y + .28, v.z + .3, .14, .2); blok(v.x + .15, v.y + .44, v.z + .28, .5, .06, .1, .05, .2); blok(v.x + .27, v.y + .44, v.z + .32, .5, .06, .1, .05, .2); blok(v.x - .22, v.y + .16 + Math.max(0, Math.sin(t * 1.4)) * .1, v.z - .42, .9, .07, .07, .5, .2, Math.sin(t * 1.4) * .3); },
    kindmuur(v, t) { const p = v.lijn, n = p.length - 1, q = Math.abs(((t * .05) % 2) - 1) * n, i = Math.min(n - 1, q | 0), u = q - i, x = p[i][0] + (p[i + 1][0] - p[i][0]) * u, z = p[i][1] + (p[i + 1][1] - p[i][1]) * u; v.x = x; v.z = z; v.y = hoogte(x, z) + 1; const y = v.y; mens({ x, z, y, m: .65, hoek: Math.atan2(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) + ((t * .05) % 2 > 1 ? 0 : Math.PI) }, t * .5); blok(x, y + .85, z, Math.atan2(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), 1.7, .07, .07, .5, 0, Math.sin(t * 2) * .2); },
    was(v, t) { const s = Math.sin(v.hoek), q = Math.cos(v.hoek); blok(v.x, v.y + .1, v.z, v.hoek, v.l, .04, .04, .3); const n = Math.min(6, Math.floor(v.l / .9)); for (let i = 0; i < n; i++) { const a = (i + .5) / n * v.l - v.l / 2; blok(v.x + a * q, v.y - .35, v.z - a * s, v.hoek, .55, .85 - (i % 2) * .25, .04, .97 - (i % 3) * .12, Math.sin(t * 2 + i * .8) * .25); } },
    spoor(v, t) { for (let i = 0; i < 7; i++) blok(v.x + Math.sin(i * 2.2) * 1.2, hoogte(v.x + Math.sin(i * 2.2) * 1.2, v.z + i * .5 - 1.5) + .03, v.z + i * .5 - 1.5, .2, .13, .05, .28, .45); },
    kruik(v, t) { rond(v.x, v.y + .4, v.z, .34, .5, .42); blok(v.x, v.y + .85, v.z, 0, .26, .16, .26, .5); for (let i = 0; i < 4; i++) { const q = (t * 1.3 + i / 4) % 1; blok(v.x, v.y + 2.2 - q * 1.4, v.z, 0, .05, .2, .05, .98); } },
    schommel(v, t) { const a = Math.sin(t * 1.8) * .6, y = v.y; for (const k of [-.7, .7]) blok(v.x, y + 1.1, v.z + k, 0, .1, 2.3, .1, .4); blok(v.x, y + 2.2, v.z, 0, .1, .1, 1.6, .4); for (const k of [-.22, .22]) blok(v.x + Math.sin(a) * .8, y + 2.2 - Math.cos(a) * .8, v.z + k, 0, .03, 1.6, .03, .3, 0, a); mens({ x: v.x + Math.sin(a) * 1.5, z: v.z, y: y + 2 - Math.cos(a) * 1.5 - .1, m: .55, hoek: 1.57, stil: true }, t, { zit: 1 }); },
    vogelschrik(v, t) { blok(v.x, v.y + .9, v.z, .3, .1, 1.9, .1, .4); blok(v.x, v.y + 1.35, v.z, .3 + Math.sin(t) * .05, 1.5, .28, .16, .8); blok(v.x, v.y + 1.05, v.z, .3, .5, .7, .25, .75); rond(v.x, v.y + 1.75, v.z, .2, .9); blok(v.x, v.y + 1.92, v.z, .3, .62, .06, .62, .25); blok(v.x, v.y + 2.03, v.z, .3, .3, .2, .3, .25); if (Math.sin(t * .4) > 0) { rond(v.x + .65, v.y + 1.62, v.z + .2, .12, .15); } },
    vlieger(v, t) { const x = v.x + Math.sin(t * .7) * 2.2, y = v.y + Math.sin(t * 1.1) * 1.2, z = v.z + Math.cos(t * .5) * 1.5; blok(x, y, z, .4, .95, .95, .05, .99, .5, .785 + Math.sin(t) * .2); for (let i = 1; i < 6; i++) blok(x - Math.sin(t * 2 - i * .5) * .2, y - .5 - i * .32, z + .15 * i, 0, .14, .1, .03, .35); const gx = v.x - 6, gz = v.z + 2, gy = hoogte(gx, gz); for (let i = 1; i < 26; i++) { const q = i / 26; blok(meng(gx, x, q), meng(gy + 1.2, y, q) - Math.sin(q * 3.14) * .8, meng(gz, z, q), 0, .04, .04, .04, .25); } mens({ x: gx, z: gz, m: .7, hoek: 1.6, stil: true }, t, { zwaai: 1 }); },
    verteller(v, t) { blok(v.x, v.y + .25, v.z, .3, .7, .5, .6, .55); mens({ x: v.x, z: v.z, hoek: -2.2, stil: true, m: 1 }, t, { zit: 1, g: .7, zwaai: Math.sin(t * .5) > .3 }); for (const k of [0, 1]) mens({ x: v.x - 1.7 + k * .9, z: v.z + 1.2 + k * .3, hoek: 2.4, stil: true, m: .6 }, t, { zit: 1 }); },
  };

  // ---- plannen tonen ----
  const lijnMat = new THREE.LineBasicMaterial({ color: ROOD, transparent: true, opacity: .9 }), lijnen = new THREE.LineSegments(new THREE.BufferGeometry(), lijnMat); lijnen.frustumCulled = false; sc.add(lijnen);
  function omtrek(p, uit) { const q = isLijn(p) ? p.vorm.punten : (() => { const [a, b] = maat(p); return [[1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]].map(([i, j]) => wereld(p.vorm, i * a / 2, j * b / 2)); })(); for (let i = 1; i < q.length; i++) { const n = Math.max(1, Math.round(Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) / 1.2)); for (let k = 0; k < n; k++) for (const u of [k / n, (k + 1) / n]) { const x = meng(q[i - 1][0], q[i][0], u), z = meng(q[i - 1][1], q[i][1], u); uit.push(x, hoogte(x, z) + .14, z); } } }
  let proef = null, proefFout = false;
  function plannenBij(R) {
    let n = 0; const pts = [], doe = p => { omtrek(p, pts); if (R.fase === 'plannen' || p === proef) p.delen.forEach((d, i) => { if (p.gezet[i] || n > 1590) return; if (d.plant) { zetIn(spook, n++, d.x, d.y + 1.5, d.z, 0, 0, 0, 1.2, 3, 1.2); return; } zetIn(spook, n++, d.x, d.y, d.z, d.ry, d.rx, d.rz, d.sx, d.sy, d.sz); }); };
    for (const p of R.plannen) if (p.klaar == null) doe(p); if (proef) doe(proef); spook.count = n; spook.instanceMatrix.needsUpdate = true; spook.material.opacity = proefFout ? .16 : .3;
    lijnen.geometry.dispose(); lijnen.geometry = new THREE.BufferGeometry(); lijnen.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts.length ? pts : [0, -9, 0, 0, -9, 0], 3));
  }
  const regenG = new THREE.BufferGeometry(), RN = 900, rp = new Float32Array(RN * 6), rz = toeval(3), rs = Array.from({ length: RN }, () => [rz() * 50 - 25, rz() * 24, rz() * 50 - 25]); regenG.setAttribute('position', new THREE.BufferAttribute(rp, 3)); const regen = new THREE.LineSegments(regenG, new THREE.LineBasicMaterial({ color: 0xf2f2f0, transparent: true, opacity: .42 })); regen.frustumCulled = false; sc.add(regen);

  // ---- camera ----
  const K = { x: DORP.x + 4, z: DORP.z - 2, yaw: .35, afst: 62, kantel: 0, dx: 0, dz: 0, dyaw: 0, dafst: 62, dkantel: 0, hoog: 0, dhoog: 0, volg: null }; K.dx = K.x; K.dz = K.z; K.dyaw = K.yaw;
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
    const s = R.fase === 'plannen' ? .3 : meng(.1, 1, R.t), av = R.fase === 'avond' ? 1 : zacht(.82, 1, s), oc = 1 - zacht(.1, .3, s), HG = [1, 1.12, 1.05, .8, .55, .75][R.sz], a = meng(-1.25, 1.35, s), el = Math.max(.16, Math.sin(meng(.42, 2.92, s)) * 1.02 * HG);
    const r = klem(K.afst * .95, 26, 120); zon.target.position.set(K.x, 0, K.z); zon.position.set(K.x - Math.sin(a) * 90, Math.tan(Math.min(1.2, el)) * 90, K.z + Math.cos(a) * 52); const q = zon.shadow.camera; if (Math.abs((q.r || 0) - r) > r * .12) { q.r = r; q.left = q.bottom = -r; q.right = q.top = r; q.near = 1; q.far = 330; q.updateProjectionMatrix(); }
    const grauw = R.sz === 4 ? .55 + .25 * Math.sin(R.t * 17) : R.sz === 3 ? .25 : 0; zon.intensity = meng(meng(2.5, 1.5, oc), 1.1, av) * (1 - grauw * .55); hemel.intensity = meng(1.45, .75, av) + grauw * .25;
    zon.color.setRGB(1, meng(.985, .84, Math.max(av, oc * .4)), meng(.96, .7, Math.max(av, oc * .4))); const L = meng(meng(.86, .8, oc), .5, av) - grauw * .06; lucht.setRGB(L * meng(1, 1.03, av), L, L * meng(1.005, .97, av), THREE.SRGBColorSpace); sc.fog.color.copy(lucht); zee.material.color.setRGB(L * .84, L * .87, L * .89, THREE.SRGBColorSpace);
    const mist = R.sz === 4 ? .5 : R.sz === 3 ? .72 : R.sz === 5 ? .85 : 1; sc.fog.near = meng(60, 110, mist) * meng(1, .7, oc) + K.afst * .8; sc.fog.far = meng(150, 430, mist) + K.afst * 1.3;
    vuur.intensity = av * (46 + Math.sin(t * 11) * 6 + Math.sin(t * 17) * 5);
    regen.visible = R.sz === 4 && grauw > .5 && R.fase === 'uitvoeren'; if (regen.visible) { rs.forEach(([x, y, z], i) => { const yy = ((y - t * 17) % 24 + 24) % 24, X = K.x + x, Z = K.z + z, Y = Math.max(0, hoogte(K.x, K.z)) + yy - 2; rp.set([X, Y, Z, X + .12, Y + .75, Z], i * 6); }); regenG.attributes.position.needsUpdate = true; }
    beekB[0].visible = R.sz === 2; beekB[1].visible = [0, 1, 3].includes(R.sz); beekB[2].visible = R.sz > 3;
    golven.forEach((g, i) => { const q = (t * .055 + i / 3) % 1; g.position.z = 7 * (1 - q) - 1.5; g.material.opacity = Math.sin(q * 3.14) * .5; });
  }
  let klokNu = 0, vuil = { planten: 1, delen: 1, plannen: 1, grond: 1, gewas: 1 }, tg = 0;
  function maat_() { const b = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio || 1, licht ? 1.5 : 2)); ren.setSize(b, h, false); cam.aspect = b / h; cam.fov = b < h ? 54 : 42; if (marge) cam.setViewOffset(b, h, 0, marge / 2, b, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
  let marge = 0;
  const T3 = new THREE.Vector3();
  const B = {
    K, V, cam, ren, vuil, maat: maat_, omval,
    marge(px) { if (px !== marge) { marge = px; maat_(); } }, // houdt het midden vrij boven een paneel onderaan
    val(d) { val.push({ d, t: klokNu }); },
    kap(i) { omval.set(i, klokNu); vuil.planten = 1; },
    proef(p, fout) { proef = p; proefFout = !!fout; vuil.plannen = 1; },
    scherm(x, y, z) { T3.set(x, y, z).project(cam); return { x: (T3.x + 1) / 2 * canvas.clientWidth, y: (1 - T3.y) / 2 * canvas.clientHeight, voor: T3.z < 1, d: cam.position.distanceTo(new THREE.Vector3(x, y, z)) }; },
    raak(px, py) { // punt op de grond onder de vinger
      T3.set(px / canvas.clientWidth * 2 - 1, 1 - py / canvas.clientHeight * 2, .5).unproject(cam).sub(cam.position).normalize(); const p = cam.position; let v = 0; for (let s = .5; s < 520; s += Math.max(.25, s * .012)) { const x = p.x + T3.x * s, y = p.y + T3.y * s, z = p.z + T3.z * s; if (y <= Math.max(0, hoogte(x, z))) { let a = v, b = s; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (p.y + T3.y * m <= Math.max(0, hoogte(p.x + T3.x * m, p.z + T3.z * m))) b = m; else a = m; } return { x: p.x + T3.x * b, z: p.z + T3.z * b }; } v = s; } return null;
    },
    naar(x, z, afst, yaw, hoog = 0) { K.volg = null; K.dhoog = hoog; K.dx = x; K.dz = z; if (afst) K.dafst = afst; if (yaw != null) { let d = yaw - K.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); K.dyaw = K.yaw + d; } K.dkantel = 0; K.traag = true; },
    vrijeHoek(R, x, z, afst, yaw) { // draai tot er geen boom of huis tussen camera en detail staat
      const weg = weggehaald(R), h = R.plannen.filter(p => ['hut', 'huis'].includes(p.soort) && Math.hypot(p.vorm.x - x, p.vorm.z - z) < afst + 9), last = y => { let n = Math.abs(y - yaw) * .3; const dx = Math.sin(y), dz = Math.cos(y); for (const p of PLT) { if (p.soort || weg.has(p.i)) continue; const a = (p.x - x) * dx + (p.z - z) * dz; if (a > 2 && a < afst + 2 && Math.abs((p.x - x) * dz - (p.z - z) * dx) < 2.6) n += 2; } for (const p of h) for (let a = 2.4; a < afst + 1; a += 1.2) if (erin(p, x + dx * a, z + dz * a, .6)) { n += 3; break; } return n; };
      let best = yaw, m = 1e9; for (let i = 0; i < 12; i++) { const y = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .52, n = last(y); if (n < m) { m = n; best = y; } } return best;
    },
    teken(R, dt, t) {
      klokNu = t; tg -= dt; if (tg < 0) { tg = 1.5; vuil.grond = vuil.gewas = 1; }
      camera(dt, t); licht_(R, t); if (omval.size) vuil.planten = 1; if (val.length) vuil.delen = 1;
      if (vuil.planten) plantenBij(R); if (vuil.delen) delenBij(R); if (vuil.plannen) plannenBij(R); if (vuil.grond) grondBij(R); if (vuil.gewas) gewasBij(R); vuil.planten = vuil.delen = vuil.plannen = vuil.grond = vuil.gewas = 0;
      nl = nb = 0;
      for (const w of R.wie) mens(w, t); R.kinderen.forEach((k, i) => { const spring = k.bij && Math.sin(t * 2 + i * 2) > .2; mens({ ...k, y: hoogte(k.x, k.z) + (spring ? Math.abs(Math.sin(t * 7)) * .3 : 0) }, t, { zwaai: k.bij, g: .55 }); });
      for (let i = 0; i < 7; i++) { const a = i * 2.4 + t * .02, x = WEIDE.x - 6 + Math.cos(a) * (4 + i * 1.6), z = WEIDE.z + Math.sin(a) * (3 + i); geit(x, hoogte(x, z), z, a + i, t + i * 2, .9); }
      const nt = Math.ceil(Math.max(0, R.mensen - bedTotaal(R)) / 4); for (let i = 0; i < nt; i++) { const x = DORP.x - 13 + (i % 2) * 5.4, z = DORP.z + 6 + (i >> 1) * 4.6, y = hoogte(x, z); for (const k of [-1, 1]) blok(x, y + 1, z + k * .75, .15, 3.6, .07, 2.5, .93, k * .95); blok(x, y + 1.95, z, .15, 3.9, .1, .1, .4); }
      { const y = hoogte(VUUR.x, VUUR.z); for (let i = 0; i < 7; i++) blok(VUUR.x + Math.cos(i * .9) * .7, y + .1, VUUR.z + Math.sin(i * .9) * .7, i, .35, .25, .3, .5); const av = R.fase === 'avond' ? 1 : zacht(.86, .95, R.fase === 'uitvoeren' ? R.t : 0); if (av > 0) for (let i = 0; i < 6; i++) { const q = (t * .8 + i / 6) % 1; rond(VUUR.x + Math.sin(i * 2 + t) * .2, y + .2 + q * 1.3 * av, VUUR.z + Math.cos(i * 2) * .2, (.3 - q * .24) * av, 0xffc58a); } for (let i = 0; i < 5; i++) { const q = (t * .12 + i / 5) % 1; rond(VUUR.x + q * 1.8, y + 1 + q * 6, VUUR.z - q, .22 * Math.sin(q * 3.14) + .02, .92); } }
      if (R.sz === 0) { const q = R.fase === 'plannen' ? 0 : zacht(.35, .9, R.t), x = 14 + q * 90, z = 86 + q * 40, y = .3 + Math.sin(t * .8) * .12; blok(x, y + .4, z, .2, 9, 1.2, 2.6, .5); blok(x - 4.6, y + 1, z + .9, .2, 1.4, 1, 2, .5); blok(x + 4.5, y + 1, z - .9, .2, 1.4, 1, 1.4, .5); blok(x, y + 4.4, z, .2, .2, 7.6, .2, .4); blok(x + .3, y + 4.9, z + .1, .2, .1, 4.4, 5, .95); }
      for (const p of R.plannen) if (p.klaar == null && p.voorraad > 0) { const hout = SOORTEN[p.soort].mat === 'hout', n = Math.min(24, p.voorraad), y = hoogte(...p.werf); for (let i = 0; i < n; i++) hout ? blok(p.werf[0] - .5 + (i % 5) * .24, y + .12 + ((i / 5) | 0) * .22, p.werf[1], .3, .2, .2, 2.4, .46) : blok(p.werf[0] - .6 + (i % 3) * .55, y + .16 + ((i / 6) | 0) * .32, p.werf[1] - .3 + ((i / 3 | 0) % 2) * .5, i * .1, .5, .3, .42, .72); }
      for (let i = 0; i < 5; i++) { const a = t * .13 + i * 1.3; vogel(20 + Math.cos(a) * (40 + i * 9), 17 + i * 2 + Math.sin(a * 2) * 3, 62 + Math.sin(a) * 22, -a, t + i, 1, .97); }
      for (const [id, v] of R.actief) V[vondst(id).beeld](v, t);
      los.count = nl; bol.count = nb; af(los); af(bol); ren.render(sc, cam);
    },
  };
  maat_(); return B;
}
