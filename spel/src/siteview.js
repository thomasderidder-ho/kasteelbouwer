/* Kasteelbouwer – SiteView: de bouwplaats in voxels, met de muren van de speler, spookbeelden, lopers en lichtjes.
   Eenvoudige eigen weergave voor spoor 2; de wereld van spoor 1 kan dit later vervangen (zie GRENS.md). */
import * as THREE from 'three';
import { rng, SQ3, nb6, neighbor, isTower, gateAxisOf, waterMap, LIGHT_R } from './core.js';
import { CELL_M, LEVEL_M, GROUND0, makeGround, buildRegion, Voxels, PALETTE as C } from './voxelize.js';
import { describeHouse } from './worldgen.js';

const PAD = 6, LAYER_M = 2.0, DW = 12; // decor rond de bouwplaats (even!), hoogte van een steenlaag, blokjes per cel voor muren
export const WEATHER = { age: 0 }; // 0 nieuw – 1 eeuwen oud: meer korstmos, donkerder, afgesleten kantelen
const ZANDSTEEN = [214, 160, 98], ZANDSTEEN_LICHT = [232, 190, 128];
const hsh = (a, b, c) => { const h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return h - Math.floor(h); };

/* ---------- van bouwplaats naar een kleine wereld (met decor rondom) ---------- */
export function siteWorld(lv) {
  const W = lv.W + PAD * 2, H = lv.H + PAD * 2, N = W * H, R = rng(lv.seed * 13 + 1);
  const w = { W, H, N, lev: new Int16Array(N), kind: new Uint8Array(N), geo: new Uint8Array(N), use: new Uint8Array(N), owner: new Int32Array(N).fill(-1), path: new Uint16Array(N), terraceWall: new Uint8Array(N), tree: new Uint8Array(N), treeAge: new Uint8Array(N), dug: new Uint8Array(N), houses: [], plazas: [], nb: [] };
  for (let i = 0; i < N; i++) { const x = i % W, y = i / W | 0, odd = y & 1, o = []; for (const [dx, dy] of (odd ? [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]] : [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]])) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < W && b < H) o.push(b * W + a); } w.nb.push(o); }
  const S = (x, y) => (y + PAD) * W + x + PAD;
  w.siteIndex = i => S(i % lv.W, i / lv.W | 0);
  // binnen de bouwplaats
  for (let i = 0; i < lv.N; i++) {
    const j = w.siteIndex(i), t = lv.terrain[i];
    w.lev[j] = lv.lev[i];
    w.kind[j] = t === 'rots' ? 1 : t === 'rivier' ? 2 : t === 'moeras' ? 10 : t === 'weg' ? 4 : t === 'blok' ? 1 : 0;
    if (t === 'weg') w.path[j] = 20;
    if (lv.marks.V.includes(i)) w.kind[j] = 6;
    if (t === 'bos') { w.tree[j] = R.pick([1, 1, 3, 4, 5, 2]); w.treeAge[j] = R.int(60, 220); }
    if (t === 'blok') { w.tree[j] = 7; }
    if (t === 'gras' && R() < .06 && lv.zone[i] === 0 && !Object.values(lv.marks).some(m => m.includes(i))) { w.tree[j] = 6; w.treeAge[j] = 20; }
  }
  // decor: de dichtstbijzijnde randcel, glooiend opwaarts met ruis; rivieren lopen door
  const noise = (x, y) => Math.sin(x * .7 + lv.seed) * .5 + Math.sin(y * .9 + lv.seed * 2) * .5 + Math.sin((x + y) * .37) * .6;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sx = x - PAD, sy = y - PAD; if (sx >= 0 && sy >= 0 && sx < lv.W && sy < lv.H) continue;
    const cx = Math.max(0, Math.min(lv.W - 1, sx)), cy = Math.max(0, Math.min(lv.H - 1, sy)), src = cy * lv.W + cx, j = y * W + x;
    const d = Math.max(Math.abs(sx - cx), Math.abs(sy - cy)), t = lv.terrain[src];
    if (t === 'rivier' && (cx === sx || cy === sy)) { w.kind[j] = 2; w.lev[j] = 0; continue; }
    w.lev[j] = Math.max(0, lv.lev[src] + Math.round(Math.max(0, d - 1) * (.45 + noise(x, y) * .35)));
    w.kind[j] = t === 'weg' && (cx === sx || cy === sy) ? 4 : R() < .25 ? 1 : R() < .4 ? 3 : 0;
    if (w.kind[j] === 4) w.path[j] = 20;
    const r = R(); if (w.kind[j] !== 4 && d >= 2 && r < (t === 'bos' ? .45 : .08) * Math.min(1, (d - 1) / 3)) { w.tree[j] = w.lev[j] > 6 ? 4 : R.pick([3, 4, 5, 6, 6, 6]); w.treeAge[j] = R.int(40, 230); }
  }
  // klif waar 2 niveaus verschil: rots
  for (let i = 0; i < N; i++) if (w.kind[i] === 0 && w.nb[i].some(j => Math.abs(w.lev[j] - w.lev[i]) >= 2)) w.kind[i] = 1;
  // huizen van de bouwplaats
  for (const i of lv.marks.H) { const j = w.siteIndex(i), h = { id: w.houses.length, cells: [j], gen: 0, seed: lv.seed * 97 + i, ruin: false, phases: [] }; w.use[j] = 7; w.owner[j] = h.id; w.houses.push(h); describeHouse(w, h, R); h.storeys = 1; h.crown = 2.9; h.stairOut = false; }
  return w;
}

const MATS = new Map(); const sharedMat = (k, make) => MATS.get(k) || (MATS.set(k, make()), MATS.get(k));
let GLOW = null;
function glowTex() {
  if (GLOW) return GLOW;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,235,200,.75)'); r.addColorStop(.6, 'rgba(255,180,110,.18)'); r.addColorStop(1, 'rgba(255,160,90,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); GLOW = new THREE.CanvasTexture(c); GLOW.colorSpace = THREE.SRGBColorSpace; return GLOW;
}
/* ---------- SiteView ---------- */
export class SiteView {
  constructor(canvas, opt = {}) {
    this.canvas = canvas;
    this.mobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1; // iPad meldt zich als Mac, maar heeft aanraakpunten
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.preserve });
    r.setPixelRatio(Math.min(this.mobile ? 1.5 : 1.6, devicePixelRatio || 1));
    if (this.mobile) r.shadowMap.type = THREE.PCFShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .92;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(36, 1, .5, 900);
    this.cam = { az: -0.55, el: 0.78, dist: 60, tx: 0, tz: 0, ty: 0 };
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.terrMat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.season = 'zomer'; this.rain = 0; this.rainTarget = 0; this.fp = null;
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.walls = new Map(); this.fx = new THREE.Group(); this.scene.add(this.fx);
    this.walkerGroup = new THREE.Group(); this.scene.add(this.walkerGroup);
    this.torches = []; this.walkersList = [];
    this.peopleGroup = new THREE.Group(); this.scene.add(this.peopleGroup); this.grown = { huizen: new Set(), plein: [], kraam: -1 };
    this.env(); this.t = 0; this.night = 0; this.nightTarget = 0;
  }
  resize(w, h) { this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.vw = w; this.vh = h; }

  env() {
    const g = new THREE.SphereGeometry(600, 32, 16);
    this.skyU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(-.8, .18, -.4).normalize() }, uSunCol: { value: new THREE.Color(1, .7, .45) } };
    this.sky = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 uTop,uHor,uSun,uSunCol; varying vec3 vD; void main(){ float h=clamp(vD.y,0.,1.); vec3 c=mix(uHor,uTop,pow(h,.5)); float sd=max(dot(normalize(vD),uSun),0.); c+=uSunCol*(pow(sd,5.)*.4+pow(sd,300.)*2.); gl_FragColor=vec4(c,1.); }' }));
    this.scene.add(this.sky);
    this.fog = new THREE.FogExp2(0xc9a27c, .008); this.scene.fog = this.fog;
    this.hemi = new THREE.HemisphereLight(0xe6d4b8, 0x6a5038, 1.0); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffcf98, 2.4); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = .04; this.scene.add(this.sun); this.scene.add(this.sun.target);
    // water: één vlak voor de rivier
    this.waterU = { uT: { value: 0 }, uSky: { value: new THREE.Color(.85, .66, .48) }, uNight: { value: 0 } };
    this.waterMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, this.waterU]),
      vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 wp=modelMatrix*vec4(position,1.); vW=wp.xyz; vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'uniform float uT,uNight; uniform vec3 uSky; varying vec3 vW;\n#include <fog_pars_fragment>\nvoid main(){ vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-max(V.y,0.),3.); float rip=sin(vW.x*2.1+uT*1.4)*sin(vW.z*1.7-uT)*.5+.5; vec3 deep=vec3(.22,.33,.32); vec3 c=mix(deep,uSky,.2+fr*.55)*(.88+rip*.14)*(1.-uNight*.7); gl_FragColor=vec4(c,.88);\n#include <fog_fragment>\n}' });
    this.waterMat.uniforms.uT = this.waterU.uT; this.waterMat.uniforms.uSky = this.waterU.uSky; this.waterMat.uniforms.uNight = this.waterU.uNight;
    this.setTime(.58);
  }
  setTime(t) { // 0 middag – 1 nacht
    this.time = t; const dusk = Math.min(1, Math.max(0, (t - .45) / .4)), night = Math.max(0, (t - .85) / .15);
    const hor = new THREE.Color(.88, .76, .6).lerp(new THREE.Color(.86, .55, .36), dusk).lerp(new THREE.Color(.1, .1, .16), night);
    const top = new THREE.Color(.55, .64, .76).lerp(new THREE.Color(.36, .36, .52), dusk).lerp(new THREE.Color(.02, .03, .08), night);
    this.skyU.uHor.value.copy(hor); this.skyU.uTop.value.copy(top); this.skyU.uSunCol.value.setRGB(1, .72, .44).multiplyScalar(1 - night);
    const el = .9 - t * 1.0, az = -2.25 + t * .4; this.sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.max(.05, Math.sin(el)), Math.cos(az) * Math.cos(el)).normalize(); this.skyU.uSun.value.copy(this.sunDir);
    this.sun.color.setRGB(1, .93, .82).lerp(new THREE.Color(1, .62, .38), dusk); this.sun.intensity = 2.6 * (1 - night) * Math.min(1, el * 3 + .3);
    this.hemi.color.copy(top).lerp(new THREE.Color(1, 1, 1), .4); this.hemi.intensity = (.8 - night * .55);
    this.fog.color.copy(hor).lerp(new THREE.Color(.78, .62, .46), .35 * (1 - night)); this.waterU.uSky.value.copy(hor); this.waterU.uNight.value = night;
    this.renderer.toneMappingExposure = .92 - night * .08;
    this.night = night;
  }

  /* ---------- seizoen en weer ---------- */
  setSeason(name) {
    this.season = name;
    const T = { lente: [0.97, 1.04, 0.92], zomer: [1, 1, 1], herfst: [1.06, .95, .82], winter: [.93, .96, 1.04] }[name] || [1, 1, 1];
    this.terrMat.color.setRGB(...T); this.seasonTint = T;
  }
  setRain(on) { this.rainTarget = on ? 1 : 0; if (on && !this.rainMesh) this.makeRain(); }
  makeRain() {
    const n = this.mobile ? 900 : 1800, pos = new Float32Array(n * 6); this.rainSeed = [];
    for (let k = 0; k < n; k++) this.rainSeed.push([Math.random() * 80 - 40, Math.random() * 30, Math.random() * 80 - 40, .7 + Math.random() * .6]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xd8dde6, transparent: true, opacity: 0, depthWrite: false }));
    this.rainMesh.frustumCulled = false; this.scene.add(this.rainMesh);
  }
  stepRain(dt) {
    this.rain += (this.rainTarget - this.rain) * Math.min(1, dt * .8);
    if (!this.rainMesh) return; this.rainMesh.visible = this.rain > .02; if (!this.rainMesh.visible) return;
    const p = this.rainMesh.geometry.attributes.position.array, c = this.cam, t = this.t;
    this.rainSeed.forEach(([x, y0, z, sp], k) => { const y = ((y0 - t * 22 * sp) % 30 + 30) % 30 + c.ty - 4, X = c.tx + x + (y - c.ty) * .12, Z = c.tz + z; p.set([X, y, Z, X + .12, y + 1.4, Z], k * 6); });
    this.rainMesh.geometry.attributes.position.needsUpdate = true; this.rainMesh.material.opacity = .7 * this.rain;
    // nat: donkerder grond, grijzere lucht
    const T = this.seasonTint || [1, 1, 1], d = 1 - this.rain * .2; this.terrMat.color.setRGB(T[0] * d, T[1] * d, T[2] * d * 1.02);
    this.fog.density *= 1 + this.rain * .8;
  }

  /* ---------- bouwplaats tonen ---------- */
  showSite(lv, state, opt = {}) {
    this.lv = lv; this.state = state; this.opt = opt;
    for (const c of [...this.root.children]) { this.root.remove(c); c.geometry?.dispose(); }
    for (const m of this.walls.values()) { this.root.remove(m); } this.walls.clear();
    this.w = siteWorld(lv); this.G = makeGround(this.w); this.grown = { huizen: new Set(), plein: [], kraam: -1 };
    if (this.kraamGrp) { this.root.remove(this.kraamGrp); this.kraamGrp = null; }
    this.off = [0, 0]; // bouwplaatscel (0,0) ligt op wereldcel (PAD, PAD)
    this.buildTerrain();
    const [cx, cz] = this.cellXZ(Math.floor(lv.H / 2) * lv.W + Math.floor(lv.W / 2));
    this.cam.tx = cx; this.cam.tz = cz; this.cam.ty = this.groundY(Math.floor(lv.H / 2) * lv.W + Math.floor(lv.W / 2));
    this.fitCamera();
    this.markers(); this.grid();
    this.update(state);
    this.setTime(opt.night ? .9 : opt.time ?? .58);
  }
  /* camera zo kiezen dat de hele bouwplaats in beeld past; staand scherm: draai zodat de lange kant in de diepte ligt */
  fitCamera() {
    const lv = this.lv, c = this.cam, pts = [];
    for (const i of [0, lv.W - 1, (lv.H - 1) * lv.W, lv.N - 1]) { const [x, z] = this.cellXZ(i); pts.push(new THREE.Vector3(x, this.groundY(i), z), new THREE.Vector3(x, this.groundY(i) + 4, z)); }
    const fits = () => { this.updateCamera(); this.camera.updateMatrixWorld(); return pts.every(p => { const v = p.clone().project(this.camera); return Math.abs(v.x) < .86 && v.y < .62 && v.y > -.7; }); };
    let best = null;
    for (const az of this.vw < this.vh ? [-0.5, -0.5 + Math.PI / 2, -0.5 - Math.PI / 2] : [-0.5]) {
      c.az = az; c.el = this.vw < this.vh ? 1.0 : .92; let lo = 8, hi = 300;
      for (let k = 0; k < 22; k++) { c.dist = (lo + hi) / 2; if (fits()) hi = c.dist; else lo = c.dist; }
      if (!best || hi < best[1]) best = [az, hi];
    }
    c.az = best[0]; c.dist = best[1]; this.homeCam = { ...c };
  }
  cellXZ(i) { const lv = this.lv, x = i % lv.W + PAD, y = (i / lv.W | 0) + PAD; return [(x + .5 * (y & 1)) * CELL_M, y * SQ3 / 2 * CELL_M]; }
  groundY(i) { return this.G.baseY(this.w.siteIndex(i)); }
  buildTerrain() {
    if (this.terrain) { this.root.remove(this.terrain); this.terrain.geometry.dispose(); }
    const D = this.mobile ? 6 : 8, V = buildRegion(this.w, this.G, 0, 0, this.w.W, this.w.H, D, { headroom: 10 }), M = V.mesh();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(M.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M.nor, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(M.col, 3, true));
    g.setIndex(new THREE.BufferAttribute(M.idx, 1)); g.computeBoundingSphere();
    this.terrain = new THREE.Mesh(g, this.terrMat); this.terrain.receiveShadow = true; this.terrain.castShadow = true; this.root.add(this.terrain);
    // rivierwater
    const needWater = this.lv.terrain.includes('rivier') || (this.lv.inv.gracht > 0);
    if (this.water && this.water.userData.lv !== this.lv) { this.scene.remove(this.water); this.water.geometry.dispose(); this.water = null; }
    if (!this.water && needWater) { const pg = new THREE.PlaneGeometry(this.w.W * CELL_M - 2, this.w.H * CELL_M * SQ3 / 2 - 2); pg.rotateX(-Math.PI / 2); this.water = new THREE.Mesh(pg, this.waterMat); this.water.renderOrder = 3; this.water.userData.lv = this.lv; this.scene.add(this.water); }
    if (this.water) this.water.position.set(this.w.W * CELL_M / 2, .15, this.w.H * SQ3 / 2 * CELL_M / 2);
  }

  /* een fijn raster op de cellen waar je mag bouwen: zo zie je waar je gebaar landt */
  grid() {
    if (this.gridLines) { this.root.remove(this.gridLines); this.gridLines.geometry.dispose(); }
    const lv = this.lv, pts = [], r = CELL_M / SQ3 * .97;
    for (let i = 0; i < lv.N; i++) if (lv.zone[i]) {
      const [x, z] = this.cellXZ(i), y = this.groundY(i) + .06;
      for (let k = 0; k < 6; k++) { const a0 = Math.PI / 6 + k * Math.PI / 3, a1 = a0 + Math.PI / 3; pts.push(x + Math.cos(a0) * r, y, z + Math.sin(a0) * r, x + Math.cos(a1) * r, y, z + Math.sin(a1) * r); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.gridLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xfff2d8, transparent: true, opacity: .22, depthWrite: false }));
    this.gridLines.renderOrder = 2; this.root.add(this.gridLines);
  }
  /* markeringen: vaandel op het binnenplein, kamp van de rovers, wegwijzer, rode vaandel, lantaarnpaal */
  markers() {
    const lv = this.lv, R = rng(lv.seed + 5), grp = new THREE.Group(); this.root.add(grp); this.markerGroup = grp;
    const box = (w, h, d, col, x, y, z, parent = grp) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col })); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    // binnenplein: banier in het midden
    if (lv.marks.V.length) {
      let sx = 0, sz = 0; for (const i of lv.marks.V) { const [x, z] = this.cellXZ(i); sx += x; sz += z; }
      const i0 = lv.marks.V[0], x = sx / lv.marks.V.length, z = sz / lv.marks.V.length, y = this.groundY(i0);
      box(.12, 5, .12, 0x5a4232, x, y + 2.5, z); this.flag = box(1.4, .9, .05, 0x8a2a1e, x + .72, y + 4.4, z); this.vCentre = [x, y, z];
    }
    // rovers: tentjes en een vuurtje bij de ingang
    for (const i of lv.marks.E) { const [x, z] = this.cellXZ(i), y = this.groundY(i); const tent = new THREE.Mesh(new THREE.ConeGeometry(1, 1.4, 4), new THREE.MeshLambertMaterial({ color: 0x5a4a3a })); tent.position.set(x + .6, y + .7, z - .4); tent.rotation.y = R() * 3; tent.castShadow = true; grp.add(tent); this.addFire(x - .5, y + .15, z + .3); }
    for (const i of lv.marks.W) { const [x, z] = this.cellXZ(i), y = this.groundY(i); box(.14, 1.8, .14, 0x5a4232, x, y + .9, z); box(.9, .25, .06, 0x7a6048, x + .3, y + 1.55, z); }
    const mill = lv.goals.some(g => g.t === 'gracht');
    for (const i of lv.marks.X) { const [x, z] = this.cellXZ(i), y = this.groundY(i);
      if (mill) { // watermolen: een molensteen op zijn kant en een houten rad
        const st = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .35, 18), new THREE.MeshLambertMaterial({ color: 0x9a9284 })); st.rotation.z = Math.PI / 2; st.position.set(x, y + .9, z); st.castShadow = true; grp.add(st);
        box(1.6, .3, 1.2, 0x7a6048, x, y + .15, z); for (let k = 0; k < 6; k++) { const sp = box(.12, 1.9, .14, 0x6a5038, x + .3, y + .95, z); sp.rotation.x = k * Math.PI / 6; }
      } else { box(.1, 3.4, .1, 0x5a4232, x, y + 1.7, z); box(1.1, .7, .04, 0xa02a1e, x + .56, y + 3, z); } }
    for (const i of lv.marks.L) { const [x, z] = this.cellXZ(i), y = this.groundY(i); box(.6, .5, .6, 0xb8a07a, x, y + .25, z); const ring = this.hexRing(i, 0xffd08a, .5); ring.userData.L = i; grp.add(ring); }
    // dorpelingen
    this.villagers = [];
    for (const i of lv.marks.p) for (let k = 0; k < 3; k++) { const [x, z] = this.cellXZ(i), f = this.figure(R.pick([0xd8c8a8, 0xb89870, 0x9a7a5a, 0xc8b49a]), k === 0); f.position.set(x + R.range(-.8, .8), this.groundY(i), z + R.range(-.8, .8)); f.rotation.y = R() * 6; grp.add(f); this.villagers.push(f); }
  }
  figure(col, lantern = false, rover = false) {
    const g = new THREE.Group(), m = c => new THREE.MeshLambertMaterial({ color: c });
    const body = new THREE.Mesh(new THREE.BoxGeometry(.42, .9, .32), m(col)); body.position.y = .55; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.28, .3, .28), m(rover ? 0x3a3028 : 0xb48a68)); head.position.y = 1.15; g.add(head);
    if (rover) { const hood = new THREE.Mesh(new THREE.BoxGeometry(.34, .2, .34), m(0x2a2420)); hood.position.y = 1.3; g.add(hood); }
    else { const scarf = new THREE.Mesh(new THREE.BoxGeometry(.32, .1, .32), m(0xe8e0d0)); scarf.position.y = 1.32; g.add(scarf); }
    if (lantern) { const l = new THREE.Mesh(new THREE.BoxGeometry(.12, .16, .12), new THREE.MeshBasicMaterial({ color: 0xffc070 })); l.position.set(.3, .6, .1); g.add(l); g.userData.lamp = l; }
    g.traverse(o => { o.castShadow = true; }); g.scale.setScalar(1.8);
    return g;
  }
  addFire(x, y, z) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8 }));
    s.position.set(x, y + .3, z); s.scale.set(1.4, 1.6, 1); this.markerGroup.add(s);
    this.torches.push({ sprite: s, x, y: y + .4, z, ph: Math.random() * 6, fire: true });
  }
  hexRing(i, col, y0 = .05, r = 1.45) {
    const [x, z] = this.cellXZ(i), y = this.groundY(i) + y0, pts = [];
    for (let k = 0; k <= 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; pts.push(new THREE.Vector3(x + Math.cos(a) * r, y, z + Math.sin(a) * r)); }
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), sharedMat('ring' + col, () => new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .9 })));
  }

  /* ---------- de bouw van de speler ---------- */
  update(state, cells) {
    this.state = state; const lv = this.lv;
    // grachten veranderen het terrein: herbouw het terrein als de gegraven cellen veranderd zijn
    let dugChanged = false;
    for (let i = 0; i < lv.N; i++) { const j = this.w.siteIndex(i); if (this.w.dug[j] !== state.dug[i]) { this.w.dug[j] = state.dug[i]; dugChanged = true; } }
    if (dugChanged) this.buildTerrain();
    const todo = new Set();
    if (!cells) for (let i = 0; i < lv.N; i++) todo.add(i);
    else for (const i of cells) { todo.add(i); for (const j of nb6(lv, i)) todo.add(j); }
    for (const i of todo) this.buildCell(i);
    this.refreshTorches(); this.refreshWater();
  }
  buildCell(i) {
    const old = this.walls.get(i); if (old) { this.root.remove(old); old.geometry.dispose(); this.walls.delete(i); }
    const s = this.state, lv = this.lv;
    if (!s.h[i] && !s.bridge[i] && !s.fund[i]) return;
    const D = this.mobile ? 10 : DW, vs = CELL_M / D, [cx, cz] = this.cellXZ(i), base = this.groundY(i);
    const ox = Math.floor((cx - CELL_M * .75) / vs), oz = Math.floor((cz - CELL_M * .75) / vs), nx = Math.ceil(CELL_M * 1.5 / vs) + 2, nz = nx;
    const lowNb = Math.min(base, ...nb6(lv, i).map(j => this.groundY(j))), oy = Math.floor((lowNb - .6) / vs);
    const top = base + Math.max(s.h[i], 1) * LAYER_M + 2, ny = Math.ceil(top / vs) - oy + 2;
    const V = new Voxels(nx, ny, nz, [ox * vs, oy * vs, oz * vs], vs);
    voxWall(V, this, i, D, ox, oy, oz);
    const M = V.mesh();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(M.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M.nor, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(M.col, 3, true));
    g.setIndex(new THREE.BufferAttribute(M.idx, 1));
    const m = new THREE.Mesh(g, this.mat); m.castShadow = true; m.receiveShadow = true; m.userData.cell = i;
    this.root.add(m); this.walls.set(i, m);
  }
  refreshTorches() {
    for (const t of this.torches.filter(t => !t.fire)) { this.root.remove(t.sprite); t.sprite.material.dispose(); }
    this.torches = this.torches.filter(t => t.fire);
    const s = this.state, lv = this.lv;
    for (let i = 0; i < lv.N; i++) if (s.torch[i] || isTower(s, i)) {
      const [x, z] = this.cellXZ(i), y = this.groundY(i) + s.h[i] * LAYER_M + (s.torch[i] ? .5 : -.6);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: s.torch[i] ? 0xffa850 : 0xffc880, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .9 }));
      sp.position.set(x + (s.torch[i] ? 0 : .9), y, z); sp.scale.set(s.torch[i] ? 1.3 : .9, s.torch[i] ? 1.5 : 1, 1); this.root.add(sp);
      this.torches.push({ sprite: sp, x, y, z, ph: i, fire: false, torch: !!s.torch[i], r: s.torch[i] ? LIGHT_R.fakkel : LIGHT_R.toren, cell: i });
    }
    // echte puntlichten voor de eerste 6 (genoeg op iPhone)
    if (!this.pl) { this.pl = []; for (let k = 0; k < (this.mobile ? 4 : 6); k++) { const l = new THREE.PointLight(0xffa860, 0, 12, 1.4); this.scene.add(l); this.pl.push(l); } }
    for (const l of this.pl) l.visible = this.torches.length > 0; // geen licht: geen kosten in de shaders
  }
  refreshWater() {
    // gevulde grachten: een waterplaat per cel
    if (this.moatGroup) { this.root.remove(this.moatGroup); this.moatGroup.traverse(o => o.geometry?.dispose()); }
    const g = new THREE.Group(), s = this.state, lv = this.lv, { w } = waterMap(s);
    for (let i = 0; i < lv.N; i++) if (s.dug[i] && w[i]) { const [x, z] = this.cellXZ(i), hex = new THREE.CircleGeometry(1.74, 6); hex.rotateX(-Math.PI / 2); hex.rotateY(Math.PI / 6); const m = new THREE.Mesh(hex, this.waterMat); m.position.set(x, this.groundY(i) + 1.3 - .45, z); m.renderOrder = 3; g.add(m); }
    this.moatGroup = g; this.root.add(g);
  }

  /* ---------- kiezen ---------- */
  pick(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect(), v = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(v, this.camera);
    const hits = rc.intersectObjects([this.terrain, ...this.walls.values()], false);
    if (!hits.length) return -1;
    const h = hits[0], m = h.object.userData.cell;
    if (m != null && h.face && h.face.normal.y > .5) return m; // op een muur: die cel
    const p = h.point.clone(); if (h.face) p.addScaledVector(h.face.normal, -.05);
    return this.cellAt(p.x, p.z);
  }
  cellAt(x, z) {
    const wx = x / CELL_M, wz = z / CELL_M, j = this.G.cellAt(wx, wz); if (j < 0) return -1;
    const X = j % this.w.W - PAD, Y = (j / this.w.W | 0) - PAD; if (X < 0 || Y < 0 || X >= this.lv.W || Y >= this.lv.H) return -1;
    return Y * this.lv.W + X;
  }
  cellToScreen(i, yOff = 0) { const [x, z] = this.cellXZ(i), v = new THREE.Vector3(x, this.groundY(i) + yOff, z).project(this.camera); return { x: (v.x + 1) / 2 * this.vw, y: (1 - v.y) / 2 * this.vh, behind: v.z > 1 }; }

  /* ---------- spookbeeld en markeringen ---------- */
  preview(cells, op, ok = true) {
    this.clearFx('ghost');
    if (!cells || !cells.length) return;
    const col = !ok ? 0xc0503a : op === 'afbreken' || op === 'dichten' ? 0xe0b070 : 0xf4e2c0;
    const s = this.state;
    for (const i of cells) {
      const [x, z] = this.cellXZ(i), h = s.h[i], y = this.groundY(i) + h * LAYER_M;
      const geo = new THREE.CylinderGeometry(1.55, 1.55, op === 'optrekken' ? LAYER_M : .2, 6); geo.rotateY(Math.PI / 6);
      const m = new THREE.Mesh(geo, sharedMat('ghost' + col, () => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .38, depthWrite: false })));
      m.position.set(x, y + (op === 'optrekken' ? LAYER_M / 2 : .1), z); m.userData.fx = 'ghost'; this.fx.add(m);
    }
  }
  highlight(cells, kind) {
    this.clearFx(kind); if (!cells) return;
    const col = { gevaar: 0xc0503a, hint: 0xffe08a, zicht: 0x9ad0ff, licht: 0xffd08a, doel: 0xf0e0c0 }[kind] || 0xffffff;
    for (const i of cells) { const r = this.hexRing(i, col, .12 + (this.state.h[i] || 0) * LAYER_M, kind === 'hint' ? 1.3 : 1.45); r.userData.fx = kind; this.fx.add(r); }
  }
  lightRings(on) { this.clearFx('lichtcirkel'); if (!on) return; for (const t of this.torches) if (!t.fire) { const pts = []; const R = t.r * CELL_M; for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2; pts.push(new THREE.Vector3(t.x + Math.cos(a) * R, this.groundY(t.cell) + .3, t.z + Math.sin(a) * R)); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffd08a, transparent: true, opacity: .7 })); l.userData.fx = 'lichtcirkel'; this.fx.add(l); } }
  sightLine(a, b, ok) { // a: [x,y,z] van, b: [x,y,z] naar
    this.clearFx('zichtlijn'); if (!a) return;
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]), new THREE.LineDashedMaterial({ color: ok ? 0x9ad0ff : 0xc0503a, dashSize: .6, gapSize: .3 }));
    l.computeLineDistances(); l.userData.fx = 'zichtlijn'; this.fx.add(l);
  }
  clearFx(kind) { for (const c of [...this.fx.children]) if (!kind || c.userData.fx === kind) { this.fx.remove(c); c.geometry?.dispose(); if (!c.material?.userData?.shared && ![...MATS.values()].includes(c.material)) c.material?.dispose(); } }

  /* ---------- lopers voor de test ---------- */
  /* ---------- het leven rond de burcht (zie leven.js) ---------- */
  person(job) {
    const col = { boer: 0xb89870, waterhaler: 0xc8b49a, herder: 0x9a7a5a, reiziger: 0x7a6a8a, drager: 0x8a6a4a, dorpeling: 0xd8c8a8 }[job] || 0xd8c8a8;
    const f = this.figure(col, true); f.userData.lamp.visible = false; f.scale.setScalar(1.55);
    const m = c => sharedMat('p' + c, () => new THREE.MeshLambertMaterial({ color: c }));
    if (job === 'drager') { const st = new THREE.Mesh(new THREE.BoxGeometry(.5, .32, .36), m(0xd6a062)); st.position.set(0, 1.42, 0); st.castShadow = true; f.add(st); f.userData.load = st; }
    if (job === 'waterhaler') { const k = new THREE.Mesh(new THREE.BoxGeometry(.2, .3, .2), m(0xa0603a)); k.position.set(-.3, .55, 0); f.add(k); }
    if (job === 'herder') { const s = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.4, .05), m(0x5a4232)); s.position.set(.32, .7, .12); f.add(s); }
    if (job === 'reiziger') { const b = new THREE.Mesh(new THREE.BoxGeometry(.36, .4, .2), m(0x6a5038)); b.position.set(0, .75, -.24); f.add(b); }
    this.peopleGroup.add(f); return f;
  }
  sheep() {
    const g = new THREE.Group(), m = c => sharedMat('p' + c, () => new THREE.MeshLambertMaterial({ color: c }));
    const b = new THREE.Mesh(new THREE.BoxGeometry(.5, .42, .85), m(0xe8e0cc)); b.position.y = .42; g.add(b);
    const h = new THREE.Mesh(new THREE.BoxGeometry(.24, .26, .3), m(0x3a3028)); h.position.set(0, .55, .5); g.add(h); g.userData.head = h;
    for (const [x, z] of [[-.16, -.28], [.16, -.28], [-.16, .28], [.16, .28]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.08, .24, .08), m(0x3a3028)); l.position.set(x, .12, z); g.add(l); }
    g.traverse(o => { o.castShadow = true; }); g.scale.setScalar(1.5); this.peopleGroup.add(g); return g;
  }
  clearPeople() { for (const c of [...this.peopleGroup.children]) this.peopleGroup.remove(c); }
  /* gegroeide huizen, het plein en de kraam: de kleine wereld bijwerken en het terrein één keer herbouwen */
  setGrowth({ huizen = [], plein = [], kraam = -1 }) {
    const w = this.w, lv = this.lv, want = new Set(huizen.filter(i => !lv.marks.H.includes(i))), g = this.grown;
    const same = want.size === g.huizen.size && [...want].every(i => g.huizen.has(i)) && plein.join() === g.plein.join();
    if (!same) {
      // weg wat niet meer staat
      const drop = new Set([...g.huizen].filter(i => !want.has(i)).map(i => w.siteIndex(i)));
      if (drop.size) { w.houses = w.houses.filter(h => !drop.has(h.cells[0])); for (const j of drop) { w.use[j] = 0; w.owner[j] = -1; } w.houses.forEach((h, k) => { h.id = k; for (const c of h.cells) w.owner[c] = k; }); }
      for (const i of want) {
        if (g.huizen.has(i)) continue; const j = w.siteIndex(i);
        const h = { id: w.houses.length, cells: [j], gen: 1, seed: lv.seed * 97 + i * 7 + 3, ruin: false, phases: [] };
        w.use[j] = 7; w.owner[j] = h.id; w.tree[j] = 0; w.houses.push(h); describeHouse(w, h, rng(h.seed));
        // laag en warm: een huis tegen de burcht mag de muur niet overtroeven
        const R2 = rng(h.seed + 1); h.storeys = 1; h.tower = false; h.roofRoom = false; h.stairOut = false; h.crown = 2.6 + R2() * .5; if (h.mat === 'kalk' && R2() < .7) h.mat = 'leem';
      }
      for (const i of g.plein) w.path[w.siteIndex(i)] = lv.terrain[i] === 'weg' ? 20 : 0;
      for (const i of plein) w.path[w.siteIndex(i)] = 16;
      w.plazas = plein.length ? [{ cells: plein.map(i => w.siteIndex(i)), well: plein.length >= 3 }] : [];
      g.huizen = want; g.plein = [...plein];
      this.buildTerrain();
    }
    if (kraam !== g.kraam) { if (this.kraamGrp) { this.root.remove(this.kraamGrp); this.kraamGrp = null; } g.kraam = kraam; if (kraam >= 0) this.makeKraam(kraam); }
    return !same;
  }
  makeKraam(i) {
    const grp = new THREE.Group(), [x, z] = this.cellXZ(i), y = this.groundY(i), m = c => sharedMat('p' + c, () => new THREE.MeshLambertMaterial({ color: c }));
    const box = (w, h, d, c, px, py, pz) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(c)); b.position.set(px, py, pz); b.castShadow = true; grp.add(b); return b; };
    for (const [a, b] of [[-1, -.6], [1, -.6], [-1, .6], [1, .6]]) box(.1, 2.1, .1, 0x5a4232, a, 1.05, b);
    for (let k = 0; k < 5; k++) { const s = box(.44, .06, 1.5, k % 2 ? 0xe8dcc0 : 0xa0452c, -.88 + k * .44, 2.12 + (k % 2) * .02, 0); s.rotation.x = .18; }
    box(2, .12, 1.1, 0x7a6048, 0, .85, 0);
    for (let k = 0; k < 5; k++) box(.26, .22, .26, [0xd8a040, 0x8a5a9a, 0x6a8a3a, 0xc86a3a, 0xe8c070][k], -.7 + k * .35, 1.02, (k % 2 - .5) * .3);
    grp.position.set(x, y, z); grp.rotation.y = rng(i)() * 6; this.root.add(grp); this.kraamGrp = grp;
  }
  /* een stofwolkje waar iets nieuws verschijnt */
  puff(i) {
    const [x, z] = this.cellXZ(i), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xd8c0a0, transparent: true, depthWrite: false, opacity: .7 }));
    s.position.set(x, this.groundY(i) + 1.2, z); s.scale.set(3, 3, 1); s.userData.fx = 'stof'; s.userData.born = this.t; this.fx.add(s);
  }
  walkers(paths, kind, opt = {}) {
    // paths: lijsten van cellen; kind 'rover' of 'dorpeling'. Geeft de duur in seconden terug.
    const speed = opt.speed || 3.2; let longest = 0;
    paths.forEach((p, k) => {
      if (!p || p.length < 1) return;
      const f = this.figure(kind === 'rover' ? 0x3a3430 : 0xd8c8a8, kind !== 'rover', kind === 'rover');
      const pts = p.map(i => { const [x, z] = this.cellXZ(i); return [x, this.groundY(i) + (this.state.gate[i] || this.state.h[i] <= (opt.klim || 0) ? this.state.h[i] * (this.state.gate[i] ? 0 : LAYER_M) : 0), z]; });
      const dur = Math.max(.6, (p.length - 1) / speed);
      this.walkersList.push({ f, pts, t: -k * .35, dur, kind, blocked: !!opt.blocked?.[k] });
      f.position.set(...pts[0]); this.walkerGroup.add(f); longest = Math.max(longest, dur + k * .35);
    });
    return longest + .6;
  }
  clearWalkers() { for (const w of this.walkersList) this.walkerGroup.remove(w.f); this.walkersList = []; }

  /* ---------- camera ---------- */
  updateCamera() {
    if (this.fp) { const f = this.fp, y = this.G.height(f.x / CELL_M, f.z / CELL_M) + 1.65; f.y = f.y == null ? y : f.y + (y - f.y) * .25;
      this.camera.position.set(f.x, f.y + Math.abs(Math.sin(f.walk || 0)) * .05, f.z); this.camera.lookAt(f.x + Math.sin(f.yaw) * Math.cos(f.pitch), f.y + Math.sin(f.pitch), f.z + Math.cos(f.yaw) * Math.cos(f.pitch)); this.sky.position.copy(this.camera.position);
      const d = 40, sh = this.sun.shadow.camera; sh.left = -d; sh.right = d; sh.top = d; sh.bottom = -d; sh.near = 1; sh.far = d * 6; sh.updateProjectionMatrix();
      this.sun.target.position.set(f.x, f.y, f.z); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, d * 3); this.fog.density = .006; return; }
    const c = this.cam, x = c.tx + Math.sin(c.az) * Math.cos(c.el) * c.dist, z = c.tz + Math.cos(c.az) * Math.cos(c.el) * c.dist, y = c.ty + Math.sin(c.el) * c.dist;
    this.camera.position.set(x, y, z); this.camera.lookAt(c.tx, c.ty, c.tz); this.sky.position.copy(this.camera.position);
    const d = Math.max(this.lv ? this.lv.W : 10, 10) * CELL_M * 1.1, sh = this.sun.shadow.camera;
    sh.left = -d; sh.right = d; sh.top = d; sh.bottom = -d; sh.near = 1; sh.far = d * 6; sh.updateProjectionMatrix();
    this.sun.target.position.set(c.tx, c.ty, c.tz); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, d * 3);
    this.fog.density = .0045 * Math.min(1.6, Math.max(.4, 60 / c.dist));
  }
  frame(dt, render = true) {
    this.t += dt; const t = this.t;
    // nacht vloeit
    if (Math.abs(this.nightTarget - this.night) > .001) { const cur = this.time ?? .58, tgt = this.nightTarget ? .95 : (this.opt?.night ? .9 : this.opt?.time ?? .72); this.setTime(cur + (tgt - cur) * Math.min(1, dt * 2)); }
    this.updateCamera(); this.stepRain(dt);
    if (this.flag) this.flag.rotation.y = Math.sin(t * 1.3) * .15;
    for (const tc of this.torches) { const f = .85 + Math.sin(t * 11 + tc.ph) * .08 + Math.sin(t * 23 + tc.ph * 2) * .06; tc.sprite.material.opacity = (.55 + this.night * .4) * f; tc.f = f; }
    const cam = this.camera.position, list = this.torches.slice().sort((a, b) => (a.x - cam.x) ** 2 + (a.z - cam.z) ** 2 - ((b.x - cam.x) ** 2 + (b.z - cam.z) ** 2));
    if (this.pl) this.pl.forEach((l, k) => { const tc = list[k]; if (!tc) { l.intensity = 0; return; } l.position.set(tc.x, tc.y + .3, tc.z); l.intensity = (6 + this.night * 22) * (tc.f || 1); l.distance = tc.r ? tc.r * CELL_M * 1.3 : 8; });
    for (const v of this.villagers || []) v.rotation.y += Math.sin(t * .5 + v.position.x) * .004;
    // lopers
    for (const w of this.walkersList) {
      w.t += dt; const u = Math.max(0, Math.min(1, w.t / w.dur)), n = w.pts.length - 1, fseg = u * n, k = Math.min(n - 1, Math.floor(fseg)), a = w.pts[Math.max(0, k)], b = w.pts[Math.min(n, k + 1)], e = fseg - k;
      if (n === 0) { w.f.position.set(...w.pts[0]); continue; }
      w.f.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.abs(Math.sin(w.t * 9)) * .12, a[2] + (b[2] - a[2]) * e);
      w.f.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]);
      if (u >= 1 && w.blocked) w.f.rotation.y += Math.sin(w.t * 6) * .4; // schudt het hoofd
    }
    for (const c of [...this.fx.children]) if (c.userData.fx === 'stof') { const a = (t - c.userData.born) / 1.4; if (a >= 1) { this.fx.remove(c); c.material.dispose(); } else { c.material.opacity = .7 * (1 - a); c.scale.setScalar(3 + a * 3); c.position.y += dt * .8; } }
    this.waterU.uT.value = t;
    if (render) this.renderer.render(this.scene, this.camera);
  }
}

/* ---------- een muurcel in blokjes: kern en armen naar muurburen, toren, poort, brug, palen ---------- */
function voxWall(V, view, i, D, ox, oy, oz) {
  const s = view.state, lv = view.lv, vs = CELL_M / D, [cx, cz] = view.cellXZ(i), base = view.groundY(i), h = s.h[i];
  const isWall = j => j >= 0 && s.h[j] > 0;
  const dirs = []; for (let d = 0; d < 6; d++) { const j = neighbor(lv, i, d); if (isWall(j)) { const [jx, jz] = view.cellXZ(j); dirs.push([(jx - cx) / CELL_M, (jz - cz) / CELL_M, j]); } }
  // buitenkant: weg van het binnenplein
  const vc = view.vCentre || [cx, 0, cz], outX = cx - vc[0], outZ = cz - vc[2], outL = Math.hypot(outX, outZ) || 1;
  const tower = isTower(s, i), gate = s.gate[i], R = rng(i * 131 + h);
  const thick = .95, coreR = tower ? 1.45 : 1.05;   // halve muurdikte in meter
  const topY = base + h * LAYER_M, foot = Math.min(base, ...nb6(lv, i).map(j => view.groundY(j))) - .3;
  const gAx = gate ? gateAxisOf(s, i) : -1;
  let axX = 1, axZ = 0; if (gate) { const d = gAx >= 0 ? gAx : 0, j = neighbor(lv, i, d); if (j >= 0) { const [jx, jz] = view.cellXZ(j); axX = (jx - cx) / CELL_M; axZ = (jz - cz) / CELL_M; } }
  for (let z = 0; z < V.nz; z++) for (let x = 0; x < V.nx; x++) {
    const px = (ox + x + .5) * vs - cx, pz = (oz + z + .5) * vs - cz;
    // binnen de muur? kern of arm richting een buur (tot op de celrand)
    let inside = false, along = 0, side = 0;
    const r = Math.hypot(px, pz), wob = (hsh(Math.floor(Math.atan2(pz, px) * 4), i, 1) - .5) * .12;
    if (h > 0 && r <= coreR + wob) inside = true;
    if (h > 0) for (const [ux, uz] of dirs) { const t = px * ux + pz * uz, q = Math.abs(-px * uz + pz * ux); if (t > 0 && t <= CELL_M * .5 + .02 && q <= thick + wob) { inside = true; along = t; side = q; } }
    if (gate) { const t = px * axX + pz * axZ, q = Math.abs(-px * axZ + pz * axX); inside = Math.abs(t) <= CELL_M * .5 + .02 && q <= thick + .15; along = t; side = q; }
    // brug en palen liggen op de grond of het water
    if (!inside) {
      if (s.bridge[i]) { const t = px * axX + pz * axZ, q = Math.abs(-px * axZ + pz * axX); const bdir = bridgeDir(view, i); const tb = px * bdir[0] + pz * bdir[1], qb = Math.abs(-px * bdir[1] + pz * bdir[0]); if (Math.abs(tb) <= CELL_M * .56 && qb <= .85) { const y = Math.round((base + (s.dug[i] ? 1.3 : .75) - .1) / vs) - oy; const plank = Math.floor((tb + 2) / .3) % 2 ? .9 : 1.05; V.set(x, y, z, 120 * plank, 88 * plank, 58 * plank); if (qb > .7) V.set(x, y + 1, z, 90, 66, 44); } }
      if (s.fund[i] && !h && (x + z) % 4 === 0 && r < 1.2) for (let y = Math.round(base / vs) - oy - 1; y < Math.round((base + .3) / vs) - oy; y++) V.set(x, y, z, 100, 76, 52);
      continue;
    }
    const wallTop = topY + (tower ? .5 : 0);
    const y0 = Math.round(foot / vs) - oy, y1 = Math.round(wallTop / vs) - oy;
    for (let y = Math.max(0, y0); y < y1; y++) {
      const wy = (y + oy + .5) * vs - base;
      // poortboog
      if (gate) { const u = along, archW = .95, archTop = 1.75; if (Math.abs(-px * axZ + pz * axX) < thick + .2 && Math.abs(u) <= CELL_M * .5 + .1) { const inArch = Math.abs(-px * axZ + pz * axX) < archW && (wy < archTop - .3 || (Math.abs(-px * axZ + pz * axX) / archW) ** 2 + ((wy - (archTop - .3)) / .55) ** 2 < 1); if (inArch && wy > -0.05) { if (Math.abs(u) < .18) { const pl = Math.floor((-px * axZ + pz * axX + 1) / .25) % 2 ? .88 : 1; V.set(x, y, z, 86 * pl, 60 * pl, 40 * pl); } continue; } } }
      stone(V, x, y, z, px, pz, wy, i, h, tower || gate, R, along, side, vs);
    }
    // kantelen en borstwering bovenop
    const edge = tower ? r > coreR - .45 : side > thick - .4 || (r > coreR - .4 && !dirs.length);
    const outward = (px * outX + pz * outZ) / outL > 0;
    if (edge && (outward || tower)) {
      const per = tower ? .55 : .7, ang = tower ? Math.atan2(pz, px) * 3 : (along + r * .3) / per;
      const merlon = Math.floor(tower ? ang : ang) % 2 === 0;
      const extra = merlon ? .55 : .2;
      for (let y = y1; y < Math.round((wallTop + extra) / vs) - oy; y++) stone(V, x, y, z, px, pz, (y + oy) * vs - base, i, h, true, R, along, side, vs);
    } else if (edge) for (let y = y1; y < Math.round((wallTop + .2) / vs) - oy; y++) stone(V, x, y, z, px, pz, (y + oy) * vs - base, i, h, false, R, along, side, vs);
    // loopvlak: aangestampte leem
    if (!edge && !gate) V.set(x, y1 - 1, z, 150, 116, 80);
  }
}
function bridgeDir(view, i) {
  const lv = view.lv, s = view.state, [cx, cz] = view.cellXZ(i);
  for (let d = 0; d < 3; d++) { const a = neighbor(lv, i, d), b = neighbor(lv, i, d + 3); if (a >= 0 && b >= 0 && !s.dug[a] && !s.dug[b] && lv.terrain[a] !== 'rivier' && lv.terrain[b] !== 'rivier') { const [ax, az] = view.cellXZ(a); return [(ax - cx) / CELL_M, (az - cz) / CELL_M]; } }
  const a = neighbor(lv, i, 1) >= 0 ? neighbor(lv, i, 1) : neighbor(lv, i, 0); const [ax, az] = view.cellXZ(a); return [(ax - cx) / CELL_M, (az - cz) / CELL_M];
}
// steen: lagen van 30 cm, stenen van wisselende lengte, bossage op hoeken en poorten, vochtband onderaan
function stone(V, x, y, z, px, pz, wy, i, h, boss, R, along, side, vs) {
  const course = boss ? .42 : .3, row = Math.floor((wy + 5) / course);
  const u = (Math.abs(along) > 0 ? along : Math.atan2(pz, px) * 1.6) + row * .37;
  const len = boss ? .8 : .45 + hsh(row, i, 3) * .35, id = Math.floor(u / len);
  let f = .8 + hsh(id, row, i) * .24;
  const joint = vs < .3 && ((wy + 5) % course < vs * .9 || ((u % len) + len) % len < vs * .9);
  if (joint) f *= .78;
  if (boss && !joint) f *= 1.06;
  if (wy < .45) f *= .82;                               // vochtband
  const age = WEATHER.age, young = age < .3 && wy > (h - 1) * LAYER_M;   // de bovenste laag is nog vers
  f *= 1 - age * .18 * (1 - Math.min(1, wy / 3)) - age * .06;
  const c = young ? ZANDSTEEN_LICHT : ZANDSTEEN;
  if (!young && hsh(id, row, 77) < .05 + age * .22) { V.set(x, y, z, C.korstmos[0] * f, C.korstmos[1] * f, C.korstmos[2] * f); return; }
  V.set(x, y, z, c[0] * f, c[1] * f, c[2] * f);
}
