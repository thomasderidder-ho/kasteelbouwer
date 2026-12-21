/* Kasteelbouwer – 3D-weergave (three.js). Twee stijlen: 'illu' (illustratief-realistisch) en 'voxel' (blokjes, afgesneden muren).
   Alles met code getekend: geen beeldbestanden. */
import * as THREE from 'three';
import { PIECES, MAXZ, nb4, waterMap, rng, isWater } from './core.js';
import { treeSprite, mk, glowSprite, flameSprite, mistTile, mistSprite, stoneTex, plankTex, slateTex, thatchTex, barkTex, paintGround, outer, SEASON } from './sprites.js';

export const LAYER = 0.8, ESC = 0.6, WATER_Y = -0.2;
const TAU = Math.PI * 2;

/* ---------- gedeelde texturen (één keer) ---------- */
let TX = null;
function textures() {
  if (TX) return TX;
  const ct = (c, rep, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = 4; return t; };
  TX = {
    glowWarm: ct(glowSprite(255, 190, 120, 1.7)), glowFire: ct(glowSprite(255, 150, 50, 1.6)), glowWhite: ct(glowSprite(235, 242, 255, 2.6)),
    glowMoon: ct(glowSprite(200, 215, 255, 1.4)), glowWin: ct(glowSprite(255, 200, 120, 2.2)), glowCyan: ct(glowSprite(120, 240, 220, 2)),
    flame: ct(flameSprite()), mist: ct(mistTile(5), true), mistBank: ct(mistSprite(3)),
    stone: ct(stoneTex(11), true), plank: ct(plankTex(21), true), slate: ct(slateTex(31), true), thatch: ct(thatchTex(41), true), bark: ct(barkTex(51), true),
    tuft: ct(tuftSprite(), false), waterN: waterNormal(),
  };
  return TX;
}
function tuftSprite() {
  const R = rng(9), s = mk(128, 128), x = s.getContext('2d'); x.translate(64, 126); x.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const t = i / 25, bx = R.range(-20, 20), tip = bx * 1.8 + R.range(-12, 12), hh = R.range(50, 110) * (1 - Math.abs(bx) / 60), lt = 18 + t * 30 + R.range(-4, 4);
    x.fillStyle = `hsl(${R.int(60, 105)},${R.int(28, 48)}%,${lt | 0}%)`; x.beginPath(); x.moveTo(bx - 3, 0); x.quadraticCurveTo(bx + (tip - bx) * .15 - 2, -hh * .6, tip, -hh); x.quadraticCurveTo(bx + (tip - bx) * .3 + 2, -hh * .5, bx + 3, 0); x.fill(); }
  return s;
}
function waterNormal() {
  const n = 256, s = mk(n), x = s.getContext('2d'), R = rng(77), img = x.createImageData(n, n);
  const hgt = new Float32Array(n * n);
  for (let k = 0; k < 40; k++) { const cx = R.range(0, n), cy = R.range(0, n), r = R.range(10, 50), a = R.range(.2, 1); for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) { let dx = Math.abs(xx - cx), dy = Math.abs(y - cy); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); const d = Math.hypot(dx * .7, dy * 1.6) / r; if (d < 1) hgt[y * n + xx] += a * (1 - d * d); } }
  for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) { const i = y * n + xx, dx = hgt[y * n + (xx + 1) % n] - hgt[y * n + (xx - 1 + n) % n], dy = hgt[((y + 1) % n) * n + xx] - hgt[((y - 1 + n) % n) * n + xx]; const v = new THREE.Vector3(-dx * 2, -dy * 2, 1).normalize(); img.data[i * 4] = (v.x * .5 + .5) * 255; img.data[i * 4 + 1] = (v.y * .5 + .5) * 255; img.data[i * 4 + 2] = (v.z * .5 + .5) * 255; img.data[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(s); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* ---------- hoogtes ---------- */
export function groundFn(lv, pad) {
  const R = rng((lv.seed || 1) * 31 + 7), ph = [R.range(0, 9), R.range(0, 9), R.range(0, 9)];
  const cell = (gx, gy) => {
    if (gx >= 0 && gy >= 0 && gx < lv.W && gy < lv.H) { const i = gy * lv.W + gx; return lv.terrain[i] === 'rivier' ? -0.75 : lv.elev[i] * ESC; }
    const d = Math.max(-gx, -gy, gx - lv.W + 1, gy - lv.H + 1), t = outer(lv, gx, gy);
    if (t === 'rivier') return -0.75;
    return Math.min(2.4, d * d * 0.018 + d * 0.05) + (Math.sin(gx * .55 + ph[0]) + Math.sin(gy * .47 + ph[1]) + Math.sin((gx + gy) * .31 + ph[2])) * .12 * Math.min(1, d / 3);
  };
  // bilineair tussen celcentra
  return (wx, wz) => {
    const fx = wx + lv.W / 2 - .5, fz = wz + lv.H / 2 - .5, x0 = Math.floor(fx), z0 = Math.floor(fz), tx = fx - x0, tz = fz - z0;
    const s = v => v * v * (3 - 2 * v), a = s(tx), b = s(tz);
    return (cell(x0, z0) * (1 - a) + cell(x0 + 1, z0) * a) * (1 - b) + (cell(x0, z0 + 1) * (1 - a) + cell(x0 + 1, z0 + 1) * a) * b;
  };
}

/* ---------- de wereld ---------- */
export class World3D {
  constructor(canvas, opt = {}) {
    this.canvas = canvas; this.style = opt.style || 'illu';
    this.mobile = /iPhone|iPad|Android/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.mobile, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.preserve });
    this.renderer.setPixelRatio(Math.min(this.mobile ? 2 : 1.75, window.devicePixelRatio || 1));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, .5, 400);
    this.params = { mist: 55, licht: 45, parallax: 60, angle: 38, az: -0.62, zoom: 1, cut: this.style === 'voxel', season: 'herfst', night: 0, rain: 0, snow: 0, vBouw: 10, vTerrein: 8, vBomen: 8, helling: 60, stenen: 50 };
    this.t = 0; this.dyn = []; this.torches = [];
    this.tx = textures();
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.pieceGroup = new THREE.Group(); this.root.add(this.pieceGroup);
    this.fxGroup = new THREE.Group(); this.root.add(this.fxGroup);
  }
  resize(w, h) { this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.w = w; this.h = h; }

  build(lv, state, params = {}) {
    Object.assign(this.params, params);
    this.lv = lv; this.state = state; this.pad = this.style === 'voxel' ? 7 : 10;
    this.gh = groundFn(lv, this.pad);
    for (const c of [...this.root.children]) if (c !== this.pieceGroup && c !== this.fxGroup) { this.root.remove(c); disposeDeep(c); }
    this.buildEnv();
    if (this.style === 'voxel') this.buildVoxelTerrain(); else this.buildTerrain();
    this.buildWater();
    this.buildPieces();
    this.applyParams();
  }
  cellPos(i, yOff = 0) { const lv = this.lv, x = i % lv.W, z = i / lv.W | 0; return new THREE.Vector3(x + .5 - lv.W / 2, this.baseY(i) + yOff, z + .5 - lv.H / 2); }
  baseY(i) { return this.lv.elev[i] * ESC; }

  /* ---------- hemel, licht, mist, achtergrondlagen ---------- */
  buildEnv() {
    const sc = this.scene, P = this.params, lv = this.lv, ext = Math.max(lv.W, lv.H);
    if (!this.envBuilt) {
      this.hemi = new THREE.HemisphereLight(0x7a8cb4, 0x3a3020, .9); sc.add(this.hemi);
      this.moon = new THREE.DirectionalLight(0xa8bce6, 1.1); this.moon.castShadow = true;
      this.moon.shadow.mapSize.set(this.mobile ? 1024 : 2048, this.mobile ? 1024 : 2048); this.moon.shadow.bias = -0.0006; this.moon.shadow.normalBias = 0.03;
      sc.add(this.moon); sc.add(this.moon.target);
      this.fog = new THREE.FogExp2(0x1c2433, .02); sc.fog = this.fog;
      this.envBuilt = true;
    }
    const s = this.moon.shadow.camera, e = ext * .75 + 4; s.left = -e; s.right = e; s.top = e; s.bottom = -e; s.near = 1; s.far = 120; s.updateProjectionMatrix();
    this.moon.position.set(-ext * 1.1, ext * 1.15, -ext * .7); this.moon.target.position.set(0, 0, 0);
    // hemelkoepel met verloop
    const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color(0x0a1022) }, mid: { value: new THREE.Color(0x2a3450) }, hor: { value: new THREE.Color(0x6a5a5a) }, moonDir: { value: new THREE.Vector3(-.55, .45, -.7).normalize() } },
      vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 top,mid,hor,moonDir;varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){float y=vP.y;vec3 c=mix(hor,mid,smoothstep(-.05,.22,y));c=mix(c,top,smoothstep(.2,.7,y));float m=max(0.,dot(vP,moonDir));c+=vec3(.55,.6,.75)*pow(m,60.)*.6+vec3(.25,.28,.4)*pow(m,6.)*.25;c+=vec3(1.)*pow(m,2400.)*1.8;vec2 g=floor(vP.xz/(abs(vP.y)+.2)*220.);float st=step(.9975,h(g))*smoothstep(.15,.6,y);c+=vec3(.8,.85,1.)*st*.6;gl_FragColor=vec4(c,1.);}' });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 16), skyM); sky.renderOrder = -10; this.root.add(sky); this.sky = sky;
    // achtergrondlagen (parallax): bos, heuvels, bergen
    this.layers = [];
    const mkBand = (seed, rad, hgt, col, rough, kind) => {
      const R = rng(seed), cw = 2048, ch = 256, c = mk(cw, ch), x = c.getContext('2d');
      x.fillStyle = col; x.beginPath(); x.moveTo(0, ch);
      if (kind === 'bos') { for (let px = 0; px <= cw; px += 6) { const t = px / cw * TAU; const base = .45 + .12 * Math.sin(t * 3 + seed) + .06 * Math.sin(t * 11); x.lineTo(px, ch * (1 - base) - (R() < .5 ? R.range(0, 30) : 0) - Math.abs(Math.sin(px * .21)) * 26); } }
      else { for (let px = 0; px <= cw; px += 8) { const t = px / cw * TAU; const base = .5 + rough * (.25 * Math.sin(t * 2 + seed) + .15 * Math.sin(t * 5 + seed * 2) + .08 * Math.sin(t * 13)); x.lineTo(px, ch * (1 - base)); } }
      x.lineTo(cw, ch); x.fill();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
      const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.BackSide, fog: false });
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, hgt, 64, 1, true), m); mesh.renderOrder = -9 + this.layers.length;
      mesh.userData = { rad, hgt, kind }; this.root.add(mesh); this.layers.push(mesh);
    };
    mkBand(5, 160, 70, '#1c2232', 1.2, 'berg');
    mkBand(9, 110, 34, '#161c22', .8, 'heuvel');
    mkBand(13, 70, 16, '#0c120e', 0, 'bos');
    // maan als sprite
    const moonS = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tx.glowMoon, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: .9 }));
    moonS.position.set(-.55, .45, -.7).normalize().multiplyScalar(240); moonS.scale.set(60, 60, 1); this.root.add(moonS);
    // mistlagen: drie liggende vlakken en enkele driftende banken
    this.mistPlanes = [];
    for (let k = 0; k < 3; k++) {
      const t = this.tx.mist.clone(); t.needsUpdate = true; t.repeat.set(3 + k, 3 + k);
      const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: 0xb8c6d8, fog: true });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(lv.W + 40, lv.H + 40), m); pl.rotation.x = -Math.PI / 2; pl.position.y = .25 + k * .45; pl.renderOrder = 5 + k;
      pl.userData = { sp: [.004 + k * .002, .0025 - k * .0015] }; this.root.add(pl); this.mistPlanes.push(pl);
    }
    this.mistBanks = [];
    const R = rng(lv.seed * 3 + 1);
    for (let k = 0; k < 9; k++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tx.mistBank, transparent: true, depthWrite: false, color: 0xc0ccdc, opacity: .3 }));
      sp.scale.set(R.range(9, 15), R.range(2.4, 4), 1); sp.position.set(R.range(-lv.W, lv.W) * .6, R.range(.5, 1.3), R.range(-lv.H, lv.H) * .6);
      sp.userData = { v: R.range(.15, .35), base: sp.position.clone() }; sp.renderOrder = 8; this.root.add(sp); this.mistBanks.push(sp);
    }
    // regen en sneeuw (deeltjes)
    const n = this.mobile ? 900 : 1800, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = R.range(-lv.W * .8, lv.W * .8); pos[i * 3 + 1] = R.range(0, 14); pos[i * 3 + 2] = R.range(-lv.H * .8, lv.H * .8); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.precip = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xa8b8cc, size: .06, transparent: true, opacity: 0, depthWrite: false }));
    this.root.add(this.precip);
  }

  /* ---------- grond (illustratief) ---------- */
  buildTerrain() {
    const lv = this.lv, pad = this.pad, W = lv.W + pad * 2, H = lv.H + pad * 2, SEG = this.mobile ? 3 : 4;
    const paint = paintGround(lv, { ppc: this.mobile ? 36 : 48, pad, season: this.params.season });
    this.groundPaint = paint;
    const tex = new THREE.CanvasTexture(paint.canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; this.groundTex = tex;
    const geo = new THREE.PlaneGeometry(W, H, W * SEG, H * SEG); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, R = rng(lv.seed * 5 + 3);
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k); p.setY(k, this.gh(x, z) + (R() - .5) * .03); }
    geo.computeVertexNormals();
    this.groundGeo = geo; this.groundBase = Float32Array.from(p.array);
    const m = new THREE.MeshLambertMaterial({ map: tex });
    const g = new THREE.Mesh(geo, m); g.receiveShadow = true; this.root.add(g); this.ground = g;
    // bos rondom en op 'T'-cellen, rotsen en graspollen
    this.buildFlora();
  }
  buildFlora() {
    const lv = this.lv, pad = this.pad, R = rng(lv.seed * 13 + 5), season = SEASON[this.params.season] || SEASON.herfst;
    const trunks = [], crowns = [], cones = [], rocks = [], tufts = [];
    const tAt = (gx, gy) => (gx >= 0 && gy >= 0 && gx < lv.W && gy < lv.H) ? lv.terrain[gy * lv.W + gx] : outer(lv, gx, gy);
    for (let gy = -pad; gy < lv.H + pad; gy++) for (let gx = -pad; gx < lv.W + pad; gx++) {
      const t = tAt(gx, gy), wx = gx + .5 - lv.W / 2, wz = gy + .5 - lv.H / 2;
      const inside = gx >= 0 && gy >= 0 && gx < lv.W && gy < lv.H;
      if (t === 'bos') {
        const d = Math.max(-gx, -gy, gx - lv.W + 1, gy - lv.H + 1); const n = inside ? 2 : (d > 2 ? 2 : 1);
        for (let k = 0; k < n; k++) {
          const x = wx + R.range(-.45, .45), z = wz + R.range(-.45, .45), y = this.gh(x, z), s = R.range(.9, 1.3) * (inside ? 1 : 1.2);
          if (R() < .55) cones.push([x, y, z, s]); else { trunks.push([x, y, z, s]); const pal = R.pick(season.leaf); for (let b = 0; b < 5; b++) { const a = R.range(0, TAU), d = R.range(0, .35) * s; crowns.push([x + Math.cos(a) * d, y + s * (1.15 + R.range(0, .5)), z + Math.sin(a) * d, s * R.range(.38, .55), pal]); } }
        }
      } else if (t === 'gras' && inside && R() < .55) {
        for (let k = 0; k < 2; k++) { const x = wx + R.range(-.5, .5), z = wz + R.range(-.5, .5); tufts.push([x, this.gh(x, z), z, R.range(.25, .45), R.range(0, TAU)]); }
      } else if (t === 'gras' && !inside && R() < .3) { const x = wx + R.range(-.5, .5), z = wz + R.range(-.5, .5); tufts.push([x, this.gh(x, z), z, R.range(.3, .5), R.range(0, TAU)]); }
      if ((t === 'rots' && R() < .5) || t === 'blok') { const x = wx + R.range(-.3, .3), z = wz + R.range(-.3, .3); rocks.push([x, this.gh(x, z), z, t === 'blok' ? R.range(.45, .6) : R.range(.15, .35), R.range(0, TAU)]); }
    }
    const dummy = new THREE.Object3D(), col = new THREE.Color();
    // bomen: geschilderde kaarten die naar de camera draaien (zelfde tekenwijze als Bliksem)
    const all = [...trunks.map(([x, y, z, s]) => [x, y, z, s, 0]), ...cones.map(([x, y, z, s]) => [x, y, z, s, 1])];
    this.buildTreeCards(all, season, R);
    // schaduwen van de bomen in de grondtekening
    if (this.groundPaint) { const gp = this.groundPaint, x = gp.canvas.getContext('2d'); for (const [tx, , tz, s] of all) { const px = (tx + lv.W / 2 + pad) * gp.ppc, pz = (tz + lv.H / 2 + pad) * gp.ppc; const g = x.createRadialGradient(px + gp.ppc * .5, pz + gp.ppc * .35, 0, px + gp.ppc * .5, pz + gp.ppc * .35, gp.ppc * .9 * s); g.addColorStop(0, 'rgba(4,8,6,.55)'); g.addColorStop(1, 'rgba(4,8,6,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(px + gp.ppc * .5, pz + gp.ppc * .35, gp.ppc * 1.1 * s, gp.ppc * .7 * s, .5, 0, TAU); x.fill(); } this.groundTex.needsUpdate = true; }
    // rotsen
    const roG = new THREE.DodecahedronGeometry(1, 1); jitter(roG, .18, 3); tintTop(roG, .7, 1.1, [0.42, 0.42, 0.4], [0.34, 0.4, 0.26]);
    const roM = new THREE.InstancedMesh(roG, new THREE.MeshLambertMaterial({ vertexColors: true }), rocks.length);
    rocks.forEach(([x, y, z, s, a], i) => { dummy.position.set(x, y + s * .3, z); dummy.scale.set(s * 1.2, s * .8, s); dummy.rotation.set(0, a, 0); dummy.updateMatrix(); roM.setMatrixAt(i, dummy.matrix); });
    roM.castShadow = true; roM.receiveShadow = true; this.root.add(roM);
    // graspollen die wiegen in de wind
    const tg = new THREE.PlaneGeometry(1, 1); tg.translate(0, .5, 0);
    const tg2 = tg.clone().rotateY(Math.PI / 2); const tgm = mergeGeo([tg, tg2]);
    const tm = new THREE.MeshLambertMaterial({ map: this.tx.tuft, alphaTest: .5, side: THREE.DoubleSide, color: season.snow ? 0x9aa0a0 : 0xc8c0a0 });
    tm.onBeforeCompile = sh => { sh.uniforms.uT = this.windU = this.windU || { value: 0 }; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);float sw=sin(uT*1.3+wp.x*.7+wp.z*.4)*.12+sin(uT*2.9+wp.x*2.1)*.04;transformed.x+=sw*position.y;transformed.z+=sw*.5*position.y;'); };
    const tuM = new THREE.InstancedMesh(tgm, tm, tufts.length);
    tufts.forEach(([x, y, z, s, a], i) => { dummy.position.set(x, y - .02, z); dummy.scale.set(s, s * .8, s); dummy.rotation.set(0, a, 0); dummy.updateMatrix(); tuM.setMatrixAt(i, dummy.matrix); });
    tuM.receiveShadow = true; this.root.add(tuM);
  }

  buildTreeCards(list, season, R) {
    const V = 8, cw = 160, chh = 200, atlas = mk(cw * 4, chh * 2), ax = atlas.getContext('2d');
    for (let k = 0; k < V; k++) { const conif = k >= 5; const img = treeSprite(conif ? null : season.leaf[k % season.leaf.length], 300 + k, conif); ax.drawImage(img, (k % 4) * cw, (k / 4 | 0) * chh); }
    const tex = new THREE.CanvasTexture(atlas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1.25); q.translate(0, .625 - .06, 0);
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const ip = new Float32Array(list.length * 4), iv = new Float32Array(list.length * 2);
    list.forEach(([x, y, z, s, conif], k) => { ip.set([x, y - .35, z, s * (conif ? 1.6 : 2.2)], k * 4); iv.set([conif ? R.int(5, 7) : R.int(0, 4), R.range(.8, 1.05)], k * 2); });
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(ip, 4)); g.setAttribute('iV', new THREE.InstancedBufferAttribute(iv, 2)); g.instanceCount = list.length;
    const m = new THREE.ShaderMaterial({ fog: true, transparent: false, side: THREE.DoubleSide,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMap: { value: null }, uLight: { value: 1 }, uT: { value: 0 } }]),
      vertexShader: `attribute vec4 iP; attribute vec2 iV; varying vec2 vUv; varying float vT;
        uniform float uT;
        #include <fog_pars_vertex>
        void main(){ vec3 right = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]));
          float sw = sin(uT*.9 + iP.x*.6 + iP.z*.3) * .03 * position.y;
          vec3 wp = iP.xyz + right * (position.x * iP.w + sw) + vec3(0., position.y * iP.w, 0.);
          float id = iV.x; vUv = vec2((mod(id, 4.) + uv.x) / 4., (uv.y - floor(id / 4.)) * .5 + .5); vT = iV.y;
          vec4 mvPosition = viewMatrix * vec4(wp,1.); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uLight; varying vec2 vUv; varying float vT;
        #include <fog_pars_fragment>
        void main(){ vec4 c = texture2D(uMap, vUv); if (c.a < .5) discard; float l = dot(c.rgb, vec3(.3,.59,.11)); vec3 d = mix(c.rgb, vec3(l), .38) * vec3(.86,.94,1.); gl_FragColor = vec4(d * uLight * vT, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }` });
    m.uniforms.uMap.value = tex; this.treeU = m.uniforms;
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; this.root.add(mesh);
  }

  /* ---------- water ---------- */
  buildWater() {
    if (this.water) { this.root.remove(this.water); disposeDeep(this.water); }
    const lv = this.lv, pad = this.pad, wm = waterMap(this.state).w, quads = [];
    for (let gy = -pad; gy < lv.H + pad; gy++) for (let gx = -pad; gx < lv.W + pad; gx++) {
      const inside = gx >= 0 && gy >= 0 && gx < lv.W && gy < lv.H;
      const wet = inside ? wm[gy * lv.W + gx] : outer(lv, gx, gy) === 'rivier';
      if (wet) quads.push([gx + .5 - lv.W / 2, gy + .5 - lv.H / 2]);
    }
    const g = new THREE.BufferGeometry(), pos = [], uv = [], ix = [];
    quads.forEach(([x, z], k) => { const e = .62; pos.push(x - e, WATER_Y, z - e, x + e, WATER_Y, z - e, x + e, WATER_Y, z + e, x - e, WATER_Y, z + e); uv.push((x - e) / 4, (z - e) / 4, (x + e) / 4, (z - e) / 4, (x + e) / 4, (z + e) / 4, (x - e) / 4, (z + e) / 4); const b = k * 4; ix.push(b, b + 2, b + 1, b, b + 3, b + 2); });
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const m = waterMaterial(this.tx.waterN);
    this.waterU = m.uniforms;
    this.water = new THREE.Mesh(g, m); this.water.receiveShadow = true; this.water.renderOrder = 2; this.root.add(this.water);
  }

  /* ---------- bouwwerken ---------- */
  buildPieces() {
    for (const c of [...this.pieceGroup.children]) { this.pieceGroup.remove(c); disposeDeep(c); }
    for (const t of this.torches) if (t.light) this.scene.remove(t.light);
    this.torches = []; this.dyn = [];
    if (this.style === 'voxel') this.buildVoxelPieces(); else this.buildIlluPieces();
    this.buildMarkers();
    this.refreshGroundDug();
  }
  refreshGroundDug() {
    if (!this.ground || !this.groundBase) return;
    const lv = this.lv, s = this.state, p = this.ground.geometry.attributes.position, base = this.groundBase;
    for (let k = 0; k < p.count; k++) {
      const x = base[k * 3], z = base[k * 3 + 2];
      const fx = x + lv.W / 2, fz = z + lv.H / 2, cx = Math.floor(fx), cz = Math.floor(fz);
      let y = base[k * 3 + 1];
      if (cx >= 0 && cz >= 0 && cx < lv.W && cz < lv.H && s.dug[cz * lv.W + cx]) {
        const ex = Math.min(fx - cx, 1 - (fx - cx)), ez = Math.min(fz - cz, 1 - (fz - cz));
        // de rand mee laten zakken als de buurcel ook gegraven of water is
        const i = cz * lv.W + cx, wet = j => j >= 0 && (s.dug[j] || lv.terrain[j] === 'rivier');
        const lx = fx - cx < .5 ? wet(cx > 0 ? i - 1 : -1) : wet(cx < lv.W - 1 ? i + 1 : -1), lz = fz - cz < .5 ? wet(cz > 0 ? i - lv.W : -1) : wet(cz < lv.H - 1 ? i + lv.W : -1);
        const dx = lx ? 1 : Math.min(1, ex / .2), dz = lz ? 1 : Math.min(1, ez / .2);
        y = Math.min(y, y - (y + .7) * Math.min(dx, dz));
      }
      p.setY(k, y);
    }
    p.needsUpdate = true; this.ground.geometry.computeVertexNormals();
  }

  buildIlluPieces() {
    const lv = this.lv, s = this.state, R = rng(lv.seed * 101 + 1), outside = outsideMap(s);
    const stones = [], dark = [], wood = [], roofs = [], col = new THREE.Color();
    const stoneTone = () => { const l = R.range(.78, 1.1); return [.62 * l, .6 * l, .55 * l]; };
    const block = (x, y, z, sx, sy, sz, ry = 0, tone) => stones.push([x, y, z, sx, sy, sz, ry, tone || stoneTone()]);
    const H = (i) => s.height[i];
    const kindAt = (i, z) => { const id = s.occ[z]?.[i]; if (!id) return null; return s.pieces.find(p => p.id === id).type; };
    const conn = (i, j, z) => { if (j < 0) return false; const k = kindAt(j, z); return !!k && PIECES[k].blocks; };
    const TH = .62, CO = LAYER / 4;
    // masonry over een rechthoek: courses op hoogte y0..y1, lengte langs as
    const wallBox = (cx, cz, along, len, thick, y0, y1, axisX) => {
      const courses = Math.round((y1 - y0) / CO);
      for (let c = 0; c < courses; c++) {
        let u = -len / 2 + (c % 2 ? R.range(-.12, 0) : 0);
        while (u < len / 2 - .01) {
          const w = Math.min(R.range(.2, .36), len / 2 - u); if (w < .06) break;
          const mid = u + w / 2, cy = y0 + c * CO + CO / 2, ins = R.range(-.012, .018);
          if (axisX) block(cx + mid, cy, cz, w - .03, CO - .03, thick + ins, 0); else block(cx, cy, cz + mid, thick + ins, CO - .03, w - .03, 0);
          u += w;
        }
      }
      if (axisX) dark.push([cx, (y0 + y1) / 2, cz, len - .02, y1 - y0 - .01, thick - .06]); else dark.push([cx, (y0 + y1) / 2, cz, thick - .06, y1 - y0 - .01, len - .02]);
    };
    for (let i = 0; i < lv.N; i++) {
      for (let z = 0; z < MAXZ; z++) {
        const k = kindAt(i, z); if (!k || !PIECES[k].stack) continue;
        const c = this.cellPos(i), x0 = i % lv.W, y0r = i / lv.W | 0;
        const yb = c.y + z * LAYER - (z === 0 ? .25 : 0), yt = c.y + (z + 1) * LAYER;
        const L = conn(i, x0 > 0 ? i - 1 : -1, z), Rr = conn(i, x0 < lv.W - 1 ? i + 1 : -1, z), U = conn(i, y0r > 0 ? i - lv.W : -1, z), D = conn(i, y0r < lv.H - 1 ? i + lv.W : -1, z);
        const half = (1 - TH) / 2;
        if (L && Rr && !U && !D) wallBox(c.x, c.z, 0, 1, TH, yb, yt, true);
        else if (U && D && !L && !Rr) wallBox(c.x, c.z, 0, 1, TH, yb, yt, false);
        else {
          wallBox(c.x, c.z, 0, TH, TH, yb, yt, true);
          if (L) wallBox(c.x - .5 + half / 2, c.z, 0, half, TH, yb, yt, true);
          if (Rr) wallBox(c.x + .5 - half / 2, c.z, 0, half, TH, yb, yt, true);
          if (U) wallBox(c.x, c.z - .5 + half / 2, 0, half, TH, yb, yt, false);
          if (D) wallBox(c.x, c.z + .5 - half / 2, 0, half, TH, yb, yt, false);
        }
        // kantelen op de bovenste laag, aan de buitenkant
        if (H(i) === z + 1) {
          const out = nb4(lv, i).filter(j => outside[j] && !s.height[j]);
          const sides = [];
          if (L || Rr || (!U && !D)) { if (out.includes(i - lv.W) || !out.length) sides.push([0, -1]); if (out.includes(i + lv.W) || !out.length) sides.push([0, 1]); }
          if (U || D) { if (out.includes(i - 1) || !out.length) sides.push([-1, 0]); if (out.includes(i + 1) || !out.length) sides.push([1, 0]); }
          for (const [sx, sz] of sides) {
            const along = sx === 0; // kantelen lopen langs x
            const len = along ? (L && Rr ? 1 : TH + (L ? half : 0) + (Rr ? half : 0)) : (U && D ? 1 : TH + (U ? half : 0) + (D ? half : 0));
            const off = along ? ((Rr ? half : 0) - (L ? half : 0)) / 2 : ((D ? half : 0) - (U ? half : 0)) / 2;
            const n = Math.max(1, Math.round(len / .26));
            for (let m = 0; m < n; m++) { if (m % 2) continue; const u = -len / 2 + (m + .5) * len / n + off; const px = along ? c.x + u : c.x + sx * (TH / 2 - .07), pz = along ? c.z + sz * (TH / 2 - .07) : c.z + u; block(px, yt + .13, pz, along ? len / n - .02 : .14, .26, along ? .14 : len / n - .02); }
            // borstwering laag
            if (along) block(c.x + off, yt + .04, c.z + sz * (TH / 2 - .07), len - .01, .08, .15); else block(c.x + sx * (TH / 2 - .07), yt + .04, c.z + off, .15, .08, len - .01);
          }
        }
      }
    }
    // torens, poorten, steunberen, bruggen, palen, fakkels
    for (const p of s.pieces) {
      const i = p.cells[0], c = this.cellPos(i);
      if (p.type === 'toren') {
        const r = .58, courses = Math.round(3 * LAYER / CO) + 1, y0 = c.y - .25;
        for (let k = 0; k < courses; k++) { const n = 12, off = k % 2 ? Math.PI / n : 0, yy = y0 + k * CO + CO / 2; for (let j = 0; j < n; j++) { const a = j / n * TAU + off, w = TAU * r / n; block(c.x + Math.cos(a) * r * .93, yy, c.z + Math.sin(a) * r * .93, w * 1.02, CO - .03, .16, -a + Math.PI / 2); } }
        dark.push([c.x, y0 + courses * CO / 2, c.z, r * 1.75, courses * CO, r * 1.75, 'cyl']);
        // uitkragende rand en kegeldak
        const top = y0 + courses * CO;
        for (let j = 0; j < 14; j++) { const a = j / 14 * TAU; block(c.x + Math.cos(a) * (r + .05), top + .06, c.z + Math.sin(a) * (r + .05), .3, .12, .14, -a + Math.PI / 2); }
        roofs.push([c.x, top + .12, c.z, r + .14, 1.25]);
        // schietgaten
        for (let k = 0; k < 2; k++) { const a = R.range(0, TAU), yy = y0 + .9 + k * .8; wood.push(['slit', c.x + Math.cos(a) * (r + .005), yy, c.z + Math.sin(a) * (r + .005), a]); }
        this.addLight(c.x, top + .3, c.z, 'win', .5);
      } else if (p.type === 'poort') {
        const ax = p.rot === 0; // as van de muur langs x
        const yb = c.y - .25, hh = 2 * LAYER + .25;
        const pier = (o) => { if (ax) wallBox(c.x + o, c.z, 0, .26, TH + .08, yb, yb + hh, true); else wallBox(c.x, c.z + o, 0, .26, TH + .08, yb, yb + hh, false); };
        pier(-.37); pier(.37);
        // boog van gewelfstenen
        const ar = .25, acy = yb + 1.0;
        for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8, ox = Math.cos(a) * (ar + .07), oy = Math.sin(a) * (ar + .07); if (ax) block(c.x + ox, acy + oy, c.z, .11, .1, TH + .1, 0); else block(c.x, acy + oy, c.z + ox, TH + .1, .1, .11, 0); }
        // muur boven de boog
        if (ax) wallBox(c.x, c.z, 0, .5, TH + .08, acy + .34, yb + hh, true); else wallBox(c.x, c.z, 0, .5, TH + .08, acy + .34, yb + hh, false);
        // kantelen
        for (let k = -2; k <= 2; k += 2) { if (ax) { block(c.x + k * .2, yb + hh + .13, c.z - TH / 2, .16, .26, .14); block(c.x + k * .2, yb + hh + .13, c.z + TH / 2, .16, .26, .14); } else { block(c.x - TH / 2, yb + hh + .13, c.z + k * .2, .14, .26, .16); block(c.x + TH / 2, yb + hh + .13, c.z + k * .2, .14, .26, .16); } }
        wood.push(['door', c.x, acy - .25, c.z, ax ? 0 : Math.PI / 2, ar]);
        this.addLight(c.x, acy - .3, c.z, 'gate', .0);
      } else if (p.type === 'steunbeer') {
        // schuine steunbeer naar de dichtstbijzijnde muur
        let dir = [0, 0]; for (const j of nb4(lv, i)) if (s.height[j] >= 1 && j !== i) { dir = [(j % lv.W) - (i % lv.W), ((j / lv.W) | 0) - ((i / lv.W) | 0)]; break; }
        const n = 6;
        for (let k = 0; k < n; k++) { const t = k / n, hgt = (1 - t) * 1.9 + .2, w = .38; const ox = -dir[0] * (t - .3) * .9, oz = -dir[1] * (t - .3) * .9; block(c.x + ox, c.y - .25 + hgt / 2, c.z + oz, dir[0] ? .16 : w, hgt, dir[1] ? .16 : w); }
      } else if (p.type === 'brug') {
        wood.push(['bridge', c.x, WATER_Y + .22, c.z, p.rot ? Math.PI / 2 : 0]);
      } else if (p.type === 'fundering') {
        for (let k = 0; k < 7; k++) wood.push(['pile', c.x + R.range(-.35, .35), c.y + .02, c.z + R.range(-.35, .35), 0]);
      } else if (p.type === 'fakkel') {
        const y = c.y + s.height[i] * LAYER + (this.isTower(i) ? .5 : .12);
        wood.push(['torch', c.x, y, c.z, 0]); this.addTorch(c.x, y + .38, c.z);
      }
    }
    // stenen als één InstancedMesh
    const bG = new THREE.BoxGeometry(1, 1, 1);
    const sm = new THREE.MeshLambertMaterial({ map: this.tx.stone, color: 0xffffff });
    sm.onBeforeCompile = sh => { this.cutShader(sh); };
    const sI = new THREE.InstancedMesh(bG, sm, Math.max(1, stones.length)); sI.count = stones.length;
    const dm = new THREE.Object3D();
    stones.forEach(([x, y, z, sx, sy, sz, ry, t], k) => { dm.position.set(x, y, z); dm.scale.set(sx, sy, sz); dm.rotation.set(0, ry, 0); dm.updateMatrix(); sI.setMatrixAt(k, dm.matrix); sI.setColorAt(k, col.setRGB(t[0] * 1.9, t[1] * 1.9, t[2] * 1.9)); });
    sI.castShadow = true; sI.receiveShadow = true; this.pieceGroup.add(sI); this.stoneMesh = sI;
    const dmat = new THREE.MeshLambertMaterial({ color: 0x1a1814 }); dmat.onBeforeCompile = sh => this.cutShader(sh);
    for (const d of dark) { const g = d[6] === 'cyl' ? new THREE.CylinderGeometry(d[3] / 2, d[3] / 2, d[4], 16) : bG; const m = new THREE.Mesh(g, dmat); m.position.set(d[0], d[1], d[2]); if (d[6] !== 'cyl') m.scale.set(d[3], d[4], d[5]); m.receiveShadow = true; this.pieceGroup.add(m); }
    // daken
    const rm = new THREE.MeshLambertMaterial({ map: this.tx.slate, color: 0xb0b8c8 });
    for (const [x, y, z, r, h] of roofs) { const g = new THREE.ConeGeometry(r, h, 18, 1, true); g.translate(0, h / 2, 0); const t = this.tx.slate; t.repeat.set(4, 2); const m = new THREE.Mesh(g, rm); m.position.set(x, y, z); m.castShadow = true; this.pieceGroup.add(m); const fin = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .4, 4), new THREE.MeshLambertMaterial({ color: 0x3a3a3a })); fin.position.set(x, y + h + .1, z); this.pieceGroup.add(fin); }
    // hout en ijzer
    const wm = new THREE.MeshLambertMaterial({ map: this.tx.plank, color: 0xd8c0a0 }), iron = new THREE.MeshLambertMaterial({ color: 0x2a2a2c });
    for (const w of wood) {
      const [k, x, y, z, a, extra] = w;
      if (k === 'door') { const g = new THREE.Group(); const d = new THREE.Mesh(new THREE.BoxGeometry(.5, .78, .08), wm); d.position.y = .02; g.add(d); const top = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .08, 12, 1, false, 0, Math.PI), wm); top.rotation.x = Math.PI / 2; top.rotation.y = Math.PI / 2; top.rotation.z = Math.PI / 2; top.position.y = .41; g.add(top); for (const yy of [-.2, .15]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.52, .04, .1), iron); b.position.y = yy; g.add(b); } g.position.set(x, y, z); g.rotation.y = a; this.pieceGroup.add(g); }
      else if (k === 'bridge') { const g = new THREE.Group(); const d = new THREE.Mesh(new THREE.BoxGeometry(.8, .07, 1.3), wm); g.add(d); for (const sx of [-.42, .42]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, 1.3), wm); rail.position.set(sx, .28, 0); g.add(rail); for (const sz of [-.6, 0, .6]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.06, .55, .06), wm); post.position.set(sx, .05, sz); g.add(post); } } for (const sz of [-.55, .55]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .7, 5), wm); pl.position.set(0, -.3, sz); g.add(pl); } g.position.set(x, y, z); g.rotation.y = a; g.traverse(o => { o.castShadow = true; o.receiveShadow = true; }); this.pieceGroup.add(g); }
      else if (k === 'pile') { const m = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .2, 6), wm); m.position.set(x, y + .05, z); this.pieceGroup.add(m); }
      else if (k === 'torch') { const m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .02, .32, 5), wm); m.position.set(x, y + .16, z); this.pieceGroup.add(m); const cup = new THREE.Mesh(new THREE.CylinderGeometry(.06, .03, .08, 6), iron); cup.position.set(x, y + .33, z); this.pieceGroup.add(cup); }
      else if (k === 'slit') { const m = new THREE.Mesh(new THREE.PlaneGeometry(.05, .22), new THREE.MeshBasicMaterial({ color: 0x0a0806 })); m.position.set(x, y, z); m.rotation.y = -a + Math.PI / 2; this.pieceGroup.add(m); }
    }
  }
  isTower(i) { const id = this.state.occ[0][i]; return id && this.state.pieces.find(p => p.id === id)?.type === 'toren'; }

  /* afgesneden muren: alles wat voor het binnenplein staat en hoger dan 'cutY' komt, wordt platgedrukt */
  cutShader(sh) {
    Object.assign(sh.uniforms, cutUniforms()); this.cutU = cutUniforms();
    sh.vertexShader = 'uniform vec2 camDir;uniform float cutY;uniform float cutOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 cutW = vec4(transformed,1.), cutC = vec4(0.,0.,0.,1.);
      #ifdef USE_INSTANCING
        cutW = instanceMatrix * cutW; cutC = instanceMatrix * cutC;
      #endif
      cutW = modelMatrix * cutW; cutC = modelMatrix * cutC;
      if (cutOn > .5 && dot(cutC.xz, camDir) > 1.2 && cutW.y > cutY) {
        #ifdef USE_INSTANCING
          vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          transformed.y -= (cutW.y - cutY) / max(sc.y, 1e-4);
        #else
          transformed.y -= cutW.y - cutY;
        #endif
      }`);
  }

  addTorch(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const fl = []; for (let k = 0; k < 3; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tx.flame, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .85, fog: false })); sp.center.set(.5, .1); sp.scale.set(.16, .32, 1); sp.position.set((k - 1) * .03, 0, 0); g.add(sp); fl.push(sp); }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tx.glowWarm, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55, fog: false })); glow.scale.set(2.2, 2.2, 1); g.add(glow);
    this.pieceGroup.add(g);
    const t = { g, fl, glow, x, y, z, ph: Math.random() * 9 };
    this.torches.push(t);
  }
  addLight(x, y, z, kind, a) { if (kind === 'win') { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tx.glowWin, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .0, fog: false })); sp.position.set(x, y, z); sp.scale.set(.9, .9, 1); sp.userData.win = true; this.pieceGroup.add(sp); this.dyn.push(sp); } }

  /* ---------- binnenplein, huizen, dorpelingen, vaandel ---------- */
  buildMarkers() {
    const lv = this.lv, R = rng(lv.seed * 17 + 2);
    const plaster = new THREE.MeshLambertMaterial({ color: 0xb8a888 }), timber = new THREE.MeshLambertMaterial({ color: 0x3a2818 }), thatch = new THREE.MeshLambertMaterial({ map: this.tx.thatch, color: 0xc8b890 });
    for (const i of (this.style === 'voxel' ? [] : lv.marks.H)) {
      const c = this.cellPos(i), g = new THREE.Group(), w = .72, d = .6, h = .55, rot = R.int(0, 1) * Math.PI / 2;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plaster); body.position.y = h / 2; g.add(body);
      for (const sx of [-w / 2, 0, w / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.05, h, d + .01), timber); b.position.set(sx * .98, h / 2, 0); g.add(b); }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(w + .02, .05, d + .02), timber); beam.position.y = h * .55; g.add(beam);
      const roof = new THREE.Mesh(prismGeo(w + .16, .5, d + .14), thatch); roof.position.y = h; g.add(roof);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(.12, .12), new THREE.MeshBasicMaterial({ color: 0xffb860 })); win.position.set(.18, h * .45, d / 2 + .006); g.add(win);
      const chim = new THREE.Mesh(new THREE.BoxGeometry(.1, .3, .1), new THREE.MeshLambertMaterial({ color: 0x5a524a })); chim.position.set(-.2, h + .35, 0); g.add(chim);
      g.position.copy(c); g.rotation.y = rot; g.traverse(o => { o.castShadow = true; o.receiveShadow = true; });
      this.pieceGroup.add(g);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tx.glowWin, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5, fog: false })); sp.position.copy(c).add(new THREE.Vector3(0, .3, 0)); sp.scale.set(1.2, 1.2, 1); this.pieceGroup.add(sp);
    }
    for (const i of (this.style === 'voxel' ? [] : lv.marks.V)) {
      const c = this.cellPos(i), g = new THREE.Group();
      const well = new THREE.Mesh(new THREE.CylinderGeometry(.22, .24, .25, 12), new THREE.MeshLambertMaterial({ map: this.tx.stone, color: 0xd0c8b8 })); well.position.y = .12; g.add(well);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.02, .025, 1.6, 6), timber); pole.position.set(.3, .8, .1); g.add(pole);
      const flagG = new THREE.PlaneGeometry(.5, .32, 8, 2); flagG.translate(.25, 0, 0);
      const flag = new THREE.Mesh(flagG, new THREE.MeshLambertMaterial({ color: 0x7a1e1a, side: THREE.DoubleSide })); flag.position.set(.31, 1.42, .1); g.add(flag); this.flag = flag; this.flagBase = Float32Array.from(flagG.attributes.position.array);
      g.position.copy(c); g.traverse(o => { o.castShadow = true; }); this.pieceGroup.add(g);
    }
    // dorpelingen met een lantaarn
    const cloaks = [0x4a4232, 0x3a3a44, 0x5a3a2a, 0x3a4a3a];
    this.people = [];
    for (const i of lv.marks.p) {
      for (let k = 0; k < 2; k++) {
        const c = this.cellPos(i).add(new THREE.Vector3(R.range(-.3, .3), 0, R.range(-.3, .3))), g = personMesh(R.pick(cloaks), k === 0);
        g.position.copy(c); g.rotation.y = R.range(0, TAU); this.pieceGroup.add(g); this.people.push(g);
        if (k === 0) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tx.glowWarm, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5, fog: false })); sp.scale.set(1.3, 1.3, 1); sp.position.set(.12, .32, .05); g.add(sp); }
      }
    }
    // uitkijkpunt op de weg: een wegwijzer
    for (const i of lv.marks.W) { const c = this.cellPos(i), g = new THREE.Group(); const post = new THREE.Mesh(new THREE.BoxGeometry(.06, .7, .06), timber); post.position.y = .35; g.add(post); const sign = new THREE.Mesh(new THREE.BoxGeometry(.34, .1, .03), new THREE.MeshLambertMaterial({ map: this.tx.plank })); sign.position.set(.1, .58, 0); g.add(sign); g.position.copy(c); this.pieceGroup.add(g); }
  }

  /* ---------- voxelstijl ----------
     Drie schalen: terrein (P.vTerrein blokjes per cel), bomen en rotsen (P.vBomen), gebouwen (P.vBouw).
     P.helling (0-100) maakt van de trapjes in het terrein schuine vlakken; P.stenen (0-100) varieert de steengrootte. */
  buildVoxelTerrain() {
    const lv = this.lv, pad = this.pad, P = this.params, D = P.vTerrein || 8, VS = 1 / D, W = (lv.W + pad * 2), H = (lv.H + pad * 2);
    const sl = (P.helling ?? 60) / 100;
    const paint = paintGround(lv, { ppc: 12, pad, season: P.season, blades: 40 });
    const NX = W * D, NZ = H * D, small = mk(NX, NZ), sx = small.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(paint.canvas, 0, 0, NX, NZ);
    const px = sx.getImageData(0, 0, NX, NZ).data, R = rng(lv.seed * 7 + 9), x0 = -W / 2, z0 = -H / 2, Y0 = -1.2;
    // trapjeshoogte per kolom en gladde hoogte per hoekpunt
    const step = new Float32Array(NX * NZ), smooth = new Float32Array((NX + 1) * (NZ + 1));
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) step[z * NX + x] = Y0 + Math.max(1, Math.round((this.gh(x0 + (x + .5) * VS, z0 + (z + .5) * VS) - Y0) / VS)) * VS;
    for (let z = 0; z <= NZ; z++) for (let x = 0; x <= NX; x++) {
      // gemiddelde van de omliggende kolommen: zo raken de schuine vlakken elkaar naadloos
      let s = 0, n = 0; for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const cx = x + a, cz = z + b; if (cx >= 0 && cz >= 0 && cx < NX && cz < NZ) { s += step[cz * NX + cx]; n++; } }
      smooth[z * (NX + 1) + x] = s / n;
    }
    const cornerH = (x, z, cx, cz) => { const t = step[z * NX + x]; return t + (smooth[(z + cz) * (NX + 1) + x + cx] - t) * sl; };
    const pos = [], col = [], nor = [];
    const quad = (a, b, c, d, r, g, bl, shs) => { // a,b,c,d tegen de klok in, shs = schaduw per hoek
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
      for (const [p, s] of [[a, shs[0]], [b, shs[1]], [c, shs[2]], [a, shs[0]], [c, shs[2]], [d, shs[3]]]) { pos.push(p[0], p[1], p[2]); nor.push(nx, ny, nz); col.push(r * s, g * s, bl * s); }
    };
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
      const i = z * NX + x, pi = i * 4, n = R.range(.93, 1.05), r = px[pi] / 255 * n, g = px[pi + 1] / 255 * n, b = px[pi + 2] / 255 * n;
      const X0 = x0 + x * VS, X1 = X0 + VS, Z0 = z0 + z * VS, Z1 = Z0 + VS, t = step[i];
      const h00 = cornerH(x, z, 0, 0), h10 = cornerH(x, z, 1, 0), h11 = cornerH(x, z, 1, 1), h01 = cornerH(x, z, 0, 1);
      // hoekschaduw: hoger buurland rond het hoekpunt maakt het donkerder
      const ao = (cx, cz) => { let o = 0; for (const [a, bb] of [[cx - 1, cz - 1], [cx, cz - 1], [cx - 1, cz], [cx, cz]]) { const qx = x + a, qz = z + bb; if (qx >= 0 && qz >= 0 && qx < NX && qz < NZ && step[qz * NX + qx] > t + 1e-4) o++; } return 1 - o * .14 * (1 - sl * .7); };
      quad([X0, h00, Z0], [X0, h01, Z1], [X1, h11, Z1], [X1, h10, Z0], r, g, b, [ao(0, 0), ao(0, 1), ao(1, 1), ao(1, 0)]);
      // zijvlakken naar lagere buren (bij volle helling vallen ze weg)
      const side = (nxC, nzC, e0, e1, ne0, ne1, A, B, f) => {
        if (nxC < 0 || nzC < 0 || nxC >= NX || nzC >= NZ) return;
        if (e0 - ne0 < 1e-4 && e1 - ne1 < 1e-4) return;
        const d = .72 * f; quad([A[0], e0, A[1]], [A[0], Math.min(ne0, e0), A[1]], [B[0], Math.min(ne1, e1), B[1]], [B[0], e1, B[1]], r, g, b, [d * 1.15, d * .75, d * .75, d * 1.15]);
      };
      side(x + 1, z, h10, h11, cornerH(x + 1, z, 0, 0), cornerH(x + 1, z, 0, 1), [X1, Z0], [X1, Z1], .82);
      side(x - 1, z, h01, h00, cornerH(x - 1, z, 1, 1), cornerH(x - 1, z, 1, 0), [X0, Z1], [X0, Z0], .78);
      side(x, z + 1, h11, h01, cornerH(x, z + 1, 1, 0), cornerH(x, z + 1, 0, 0), [X1, Z1], [X0, Z1], .9);
      side(x, z - 1, h00, h10, cornerH(x, z - 1, 0, 1), cornerH(x, z - 1, 1, 1), [X0, Z0], [X1, Z0], .72);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const tm = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); tm.receiveShadow = true; this.root.add(tm); this.voxTerrainMesh = tm;
    // bomen en rotsen als voxelvormen, op hun eigen schaal
    // bomen en rotsen: dichtbij op hun eigen fijne schaal, verder weg (in de mist) grover
    const season = SEASON[P.season] || SEASON.herfst, tAt = (gx, gy) => (gx >= 0 && gy >= 0 && gx < lv.W && gy < lv.H) ? lv.terrain[gy * lv.W + gx] : outer(lv, gx, gy);
    const near = (gx, gy) => gx >= -2 && gy >= -2 && gx < lv.W + 2 && gy < lv.H + 2;
    const DN = P.vBomen || 8, DF = Math.max(4, Math.round(DN / 2 / 2) * 2);
    for (const [DT, isNear] of [[DN, true], [DF, false]]) {
      const k = DT / 6, VT = 1 / DT, NXT = W * DT, NZT = H * DT, R = rng(lv.seed * 13 + 5);
      const fl = new Voxels(NXT, Math.ceil(40 * k), NZT, x0, Y0, z0, VT);
      for (let gy = -pad; gy < lv.H + pad; gy++) for (let gx = -pad; gx < lv.W + pad; gx++) {
        const t = tAt(gx, gy), rk = R(), j1 = R.range(-.18, .18), j2 = R.range(-.18, .18), sd = R.int(1, 1e6);
        if (near(gx, gy) !== isNear) continue;
        if (t !== 'bos' && t !== 'blok' && !(t === 'rots' && rk < .4)) continue;
        const Rt = rng(sd);
        const cx = Math.round(((gx + pad) + .5 + j1) * DT), cz = Math.round(((gy + pad) + .5 + j2) * DT);
        const by = Math.round((this.gh(x0 + (cx + .5) * VT, z0 + (cz + .5) * VT) - Y0) / VT) - 1;
        this.voxTree(fl, t, cx, cz, by, k, Rt, season);
      }
      const fm = fl.mesh(this.root, false); fm.castShadow = isNear; fm.receiveShadow = true;
    }
  }
  voxTree(fl, t, cx, cz, by, k, R, season) {
      if (t === 'bos') {
        const conif = R() < .45, s = R.range(.85, 1.3), pal = R.pick(season.leaf).map(hex), tw = Math.max(1, Math.round(k * .8));
        for (let y = 0; y < 6 * s * k; y++) for (let a = 0; a < tw; a++) for (let c = 0; c < tw; c++) fl.set(cx + a, by + y, cz + c, 60, 42, 28);
        if (conif) { const hgt = Math.round(14 * s * k), R4 = Math.ceil(4 * k); for (let y = 0; y < hgt; y++) { const rr = (1 - y / hgt) * 3.4 * s * k; for (let dz = -R4; dz <= R4; dz++) for (let dx = -R4; dx <= R4; dx++) if (dx * dx + dz * dz <= rr * rr) { const l = .7 + .5 * (y / hgt) + R.range(-.08, .08); fl.set(cx + dx, by + Math.round(3 * k) + y, cz + dz, 30 * l, 52 * l, 38 * l); } } }
        else { const R4 = Math.ceil(4 * k); for (let bb = 0; bb < 4; bb++) { const ox = Math.round(R.int(-2, 2) * k), oz = Math.round(R.int(-2, 2) * k), oy = Math.round((7 * s + R.int(0, 3)) * k), rr = R.range(2.2, 3.4) * s * k; for (let dy = -R4; dy <= R4; dy++) for (let dz = -R4; dz <= R4; dz++) for (let dx = -R4; dx <= R4; dx++) if (dx * dx + dy * dy * 1.4 + dz * dz <= rr * rr) { const c = dy > k ? pal[2] : dy > -k ? pal[1] : pal[0]; const l = R.range(.9, 1.08); fl.set(cx + ox + dx, by + oy + dy, cz + oz + dz, c[0] * l, c[1] * l, c[2] * l); } } }
      } else { const rr = (t === 'blok' ? 3 : 1.6) * k, R3 = Math.ceil(3 * k); for (let dy = 0; dy <= R3; dy++) for (let dz = -R3; dz <= R3; dz++) for (let dx = -R3; dx <= R3; dx++) if (dx * dx + dy * dy * 2 + dz * dz <= rr * rr) { const l = R.range(.8, 1.1) * (dy > k ? 1.15 : 1); fl.set(cx + dx, by + dy, cz + dz, 104 * l, 102 * l, 96 * l); } }
    }
  buildVoxelPieces() {
    const lv = this.lv, s = this.state, pad = this.pad, P = this.params, D = P.vBouw || 10, VS = 1 / D, W = lv.W + pad * 2, H = lv.H + pad * 2, R = rng(lv.seed * 101 + 1);
    const LV = Math.round(LAYER * D), Y0 = -1.2; // blokjes per laag
    const vox = new Voxels(W * D, Math.ceil(6.5 * D), H * D, -W / 2, Y0, -H / 2, VS);
    const vari = (P.stenen ?? 50) / 100;
    // metselverband in wereldmaat: lagen van ~0.16, stenen 0.2 tot 0.5 lang; voegen worden zichtbaar zodra de blokjes klein genoeg zijn
    const courseH = Math.max(1, Math.round(.16 * D)), hsh = (a, b, c) => { const h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return h - Math.floor(h); };
    const brickAt = (u, row) => { // u in blokjes langs de rij; stenen met wisselende lengte
      let p = Math.floor(hsh(row, 1, 2) * 3), id = 0;
      for (let n = 0; n < 64; n++) { const len = Math.max(2, Math.round((.3 + (hsh(row, id, 5) - .5) * .4 * vari * 2) * D)); if (u < p + len) return [id, u - p, len]; p += len; id++; }
      return [id, 0, 1];
    };
    const stone = (x, y, z, axis) => {
      const row = Math.floor(y / courseH), u = (axis === 'z' ? z : x) + row * 7, [id, off, len] = brickAt(((u % 4096) + 4096) % 4096, row);
      const f = .76 + hsh(id, row, axis === 'z' ? 3 : 4) * (.22 + vari * .14);
      const joint = D >= 9 && ((y % courseH === courseH - 1 && courseH > 1) || off === 0) ? .72 : 1;
      const big = hsh(id, row, 9) < .08 * vari ? .88 : 1; // af en toe een donkerder, verweerde steen
      vox.set(x, y, z, 118 * f * joint * big, 112 * f * joint * big, 100 * f * joint);
    };
    const cellBase = i => Math.round((this.cellPos(i).y - Y0) / VS);
    const ox = i => (i % lv.W + pad) * D, oz = i => ((i / lv.W | 0) + pad) * D;
    const fr = d => (d + .5) / D; // positie binnen de cel, 0..1
    const kindAt = (i, z) => { const id = s.occ[z]?.[i]; if (!id) return null; return s.pieces.find(p => p.id === id).type; };
    const conn = (j, z) => j >= 0 && !!kindAt(j, z) && PIECES[kindAt(j, z)].blocks;
    const A = 1 / 6, B = 5 / 6; // muurdikte: van 1/6 tot 5/6 van de cel
    for (let i = 0; i < lv.N; i++) for (let z = 0; z < MAXZ; z++) {
      const kd = kindAt(i, z); if (!kd || !PIECES[kd].stack) continue;
      const x0 = i % lv.W, y0 = i / lv.W | 0, b = cellBase(i);
      const L = conn(x0 > 0 ? i - 1 : -1, z), Rr = conn(x0 < lv.W - 1 ? i + 1 : -1, z), U = conn(y0 > 0 ? i - lv.W : -1, z), Dn = conn(y0 < lv.H - 1 ? i + lv.W : -1, z);
      const inW = (u, v) => (u >= A && u < B && v >= A && v < B) || (L && u < A && v >= A && v < B) || (Rr && u >= B && v >= A && v < B) || (U && v < A && u >= A && u < B) || (Dn && v >= B && u >= A && u < B);
      const axis = (L || Rr) && !(U || Dn) ? 'x' : (U || Dn) && !(L || Rr) ? 'z' : 'x';
      for (let dz = 0; dz < D; dz++) for (let dx = 0; dx < D; dx++) {
        const u = fr(dx), v = fr(dz); if (!inW(u, v)) continue;
        for (let y = (z === 0 ? -2 : 0); y < LV; y++) stone(ox(i) + dx, b + z * LV + y, oz(i) + dz, axis);
      }
      if (s.height[i] === z + 1) { // kantelen langs de buitenrand van de weergang
        const mh = Math.max(1, Math.round(.22 * D)), period = Math.max(2, Math.round(D / 3));
        for (let dz = 0; dz < D; dz++) for (let dx = 0; dx < D; dx++) {
          const u = fr(dx), v = fr(dz); if (!inW(u, v)) continue;
          const rim = u < A + 1.2 / D || u > B - 1.2 / D || v < A + 1.2 / D || v > B - 1.2 / D;
          const alongX = (U || Dn) && !(L || Rr) ? dz : dx;
          const edgeRim = (L || Rr) && !(U || Dn) ? (v < A + 1.2 / D || v > B - 1.2 / D) : (U || Dn) && !(L || Rr) ? (u < A + 1.2 / D || u > B - 1.2 / D) : rim;
          if (!edgeRim) continue;
          if (Math.floor((ox(i) + oz(i) + alongX) / period) % 2 === 0) for (let y = 0; y < mh; y++) stone(ox(i) + dx, b + (z + 1) * LV + y, oz(i) + dz, axis);
        }
      }
    }
    for (const p of s.pieces) {
      const i = p.cells[0], b = cellBase(i), X = ox(i), Z = oz(i);
      if (p.type === 'toren') {
        const top = 3 * LV + Math.round(.33 * D), rad = .6 * D, c0 = D / 2 - .5;
        for (let y = -2; y < top; y++) for (let dz = -D; dz < 2 * D; dz++) for (let dx = -D; dx < 2 * D; dx++) { const r = Math.hypot(dx - c0, dz - c0); if (r <= rad) stone(X + dx, b + y, Z + dz, Math.abs(dx - c0) > Math.abs(dz - c0) ? 'z' : 'x'); }
        // ring van kantelen
        const ring = Math.max(1, Math.round(.2 * D));
        for (let dz = -D; dz < 2 * D; dz++) for (let dx = -D; dx < 2 * D; dx++) { const r = Math.hypot(dx - c0, dz - c0); if (r <= rad + .3 && r > rad - 1.3 && Math.floor((Math.atan2(dz - c0, dx - c0) + 4) * D / 2.2) % 2 === 0) for (let y = 0; y < ring; y++) stone(X + dx, b + top + y, Z + dz, 'x'); }
        // kegeldak met leien: rijen en kleurvariatie
        const rh = Math.round(1.25 * D), rr0 = .78 * D;
        for (let y = 0; y < rh; y++) { const rr = rr0 * (1 - y / rh); for (let dz = -D; dz < 2 * D; dz++) for (let dx = -D; dx < 2 * D; dx++) if (Math.hypot(dx - c0, dz - c0) <= rr) { const row = Math.floor(y / Math.max(1, Math.round(.09 * D))); const l = .78 + hsh(dx + row * 3, dz, row) * .22 * (.5 + vari) - (row % 2) * .04; vox.set(X + dx, b + top + Math.round(.12 * D) + y, Z + dz, 54 * l, 60 * l, 76 * l); } }
        this.addLight(this.cellPos(i).x, this.cellPos(i).y + 3 * LAYER, this.cellPos(i).z, 'win', .5);
      } else if (p.type === 'poort') {
        const ax = p.rot === 0, gh2 = 2 * LV + Math.round(.15 * D);
        for (let y = -2; y < gh2; y++) for (let a = 0; a < D; a++) for (let t = 0; t < D; t++) {
          const u = fr(a) - .5, w = fr(t); if (w < A || w >= B) continue;
          const yy = (y + .5) / D; // hoogte in celmaat
          const arch = Math.abs(u) < .27 && (yy < .85 || (u * u) / (.27 * .27) + ((yy - .85) * (yy - .85)) / (.3 * .3) < 1);
          const dx = ax ? a : t, dz = ax ? t : a;
          if (arch) { if (Math.abs(w - .5) < .12) { const plank = Math.floor((u + .27) * D * 1.5) % 2 ? .9 : 1; vox.set(X + dx, b + y, Z + dz, 74 * plank, 50 * plank, 30 * plank); } continue; }
          stone(X + dx, b + y, Z + dz, ax ? 'x' : 'z');
        }
      } else if (p.type === 'steunbeer') {
        let dir = [1, 0]; for (const j of nb4(lv, i)) if (s.height[j] >= 1) { dir = [(j % lv.W) - (i % lv.W), ((j / lv.W) | 0) - ((i / lv.W) | 0)]; break; }
        // een schuine steunbeer: het schuine vlak volgt de fijne blokjes
        for (let t = 0; t < D; t++) { const tt = dir[0] + dir[1] > 0 ? t : D - 1 - t; const hgt = Math.round((t + 1) / D * LV * 1.25); for (let a = 0; a < D; a++) { const w = fr(a); if (w < .3 || w >= .7) continue; for (let y = -2; y < hgt; y++) stone(X + (dir[0] ? tt : a), b + y, Z + (dir[1] ? tt : a), dir[0] ? 'x' : 'z'); } }
      } else if (p.type === 'brug') {
        const wy = Math.round((WATER_Y - Y0) / VS) + 1, pl = Math.max(1, Math.round(.14 * D));
        for (let a = -Math.round(D / 6); a < D + Math.round(D / 6); a++) for (let t = 0; t < D; t++) { const w = fr(t); if (w < A || w >= B) continue; const dx = p.rot ? t : a, dz = p.rot ? a : t; const l = .85 + (Math.floor(a / pl) % 2 ? .1 : 0); vox.set(X + dx, wy, Z + dz, 100 * l, 70 * l, 42 * l); }
      } else if (p.type === 'fakkel') {
        const c = this.cellPos(i), y = c.y + s.height[i] * LAYER + (this.isTower(i) ? .6 : .2);
        vox.set(X + Math.floor(D / 2), Math.round((y - Y0) / VS), Z + Math.floor(D / 2), 50, 34, 20); this.addTorch(c.x, y + .2, c.z);
      } else if (p.type === 'fundering') {
        for (let k = 0; k < 7; k++) { const px = R.int(1, D - 2), pz = R.int(1, D - 2); for (let y = 0; y < Math.round(.15 * D); y++) vox.set(X + px, b + y, Z + pz, 80, 60, 40); }
      }
    }
    // huizen: vakwerk en schuin rieten dak
    for (const i of lv.marks.H) {
      const b = cellBase(i), X = ox(i), Z = oz(i), wh = Math.round(.62 * D), rh = Math.round(.5 * D);
      // gevels: witte leem met donker vakwerk, dichte muren
      for (let y = -1; y < wh; y++) for (let dz = 0; dz < D; dz++) for (let dx = 0; dx < D; dx++) { const u = fr(dx), v = fr(dz); if (v < .14 || v >= .86 || u < .06 || u >= .94) continue; const tim = u < .14 || u > .86 || y === Math.round(wh / 2) || y === wh - 1 || y < 1 || (Math.abs(u - .5) < .05 && y < wh / 2); const l = .92 + hsh(dx, y, dz) * .1; vox.set(X + dx, b + y, Z + dz, (tim ? 62 : 182) * l, (tim ? 44 : 168) * l, (tim ? 28 : 136) * l); }
      // zadeldak (schuine vlakken in fijne trapjes) met puntgevels
      for (let y = 0; y < rh; y++) for (let dz = 0; dz < D; dz++) for (let dx = 0; dx < D; dx++) { const u = fr(dx), v = fr(dz), half = .5 * (1 - (y + .5) / rh); if (Math.abs(v - .5) > half + .06) continue; const gable = u >= .06 && u < .94 && Math.abs(v - .5) <= half - .02; const roofU = u >= -.02 && u < 1.02; if (!roofU) continue; const surf = Math.abs(v - .5) > half - 1.5 / D; if (surf || gable) { const l = .84 + hsh(dx, y, dz) * .18; if (surf) vox.set(X + dx, b + wh + y, Z + dz, (142 - y * 4) * l, (112 - y * 3) * l, 64 * l); else vox.set(X + dx, b + wh + y, Z + dz, 170 * l, 156 * l, 126 * l); } }
      for (let y = 0; y < Math.round(.25 * D); y++) vox.set(X + Math.round(.25 * D), b + wh + Math.round(.25 * D) + y, Z + Math.round(.4 * D), 86, 80, 74);
      vox.set(X + Math.round(D * .7), b + Math.round(wh * .45), Z + Math.round(D * .83), 255, 190, 110);
    }
    for (const i of lv.marks.V) { const b = cellBase(i), X = ox(i), Z = oz(i); for (let y = 0; y < Math.round(.3 * D); y++) for (let dz = 0; dz < D; dz++) for (let dx = 0; dx < D; dx++) { const u = fr(dx), v = fr(dz); const r = Math.hypot(u - .5, v - .5); if (r < .3 && r > .2) stone(X + dx, b + y, Z + dz, 'x'); } }
    if (false) for (const i of lv.marks.p) { const b = cellBase(i), X = ox(i), Z = oz(i); for (const [u, v] of [[.35, .35], [.65, .55]]) { const dx = Math.floor(u * D), dz = Math.floor(v * D), hh = Math.round(.45 * D); for (let y = 0; y < hh; y++) vox.set(X + dx, b + y, Z + dz, 80, 70, 52); vox.set(X + dx, b + hh, Z + dz, 200, 160, 130); } }
    const m = vox.mesh(this.pieceGroup, true); m.castShadow = true; m.receiveShadow = true;
    this.voxMat = m.material;
  }

  /* ---------- parameters ---------- */
  applyParams() {
    const P = this.params, mist = P.mist / 100, lic = P.licht / 100, night = P.night;
    this.fog.density = .004 + mist * .045;
    const fogCol = new THREE.Color().setHSL(.6, .25, .09 + lic * .1 - night * .05); this.fog.color.copy(fogCol);
    this.hemi.intensity = (.55 + lic * 1.1) * (1 - night * .45);
    this.moon.intensity = (1.1 + lic * 1.4) * (1 - night * .3);
    this.renderer.toneMappingExposure = 1.0 + lic * .6;
    for (const pl of this.mistPlanes) pl.material.opacity = mist * .32;
    for (const b of this.mistBanks) b.material.opacity = mist * .55;
    // parallax: achtergrondlagen verder uit elkaar
    const par = P.parallax / 100;
    this.layers.forEach((m, k) => { const base = [26, 22, 18][k], spread = [140, 90, 50][k]; const r = base + spread * par; m.scale.set(r / m.userData.rad, 1, r / m.userData.rad); m.position.y = m.userData.hgt / 2 - 3 - (1 - par) * k * 2; });
    cutUniforms().cutOn.value = P.cut ? 1 : 0;
  }
  setParams(p) { const reb = ['season', 'vBouw', 'vTerrein', 'vBomen', 'helling', 'stenen'].some(k => p[k] != null && p[k] !== this.params[k]); Object.assign(this.params, p); if (reb && this.lv) this.build(this.lv, this.state); else this.applyParams(); }

  updateCamera() {
    const P = this.params, lv = this.lv, ext = Math.max(lv.W, lv.H * 1.2);
    const el = P.angle * Math.PI / 180, vh = this.camera.fov * Math.PI / 360, hh = Math.atan(Math.tan(vh) * this.camera.aspect);
    const r = this.camera.aspect < 1 ? lv.W * .4 : Math.hypot(lv.W, lv.H) * .5, rV = r * Math.sin(el) + 1.6 * Math.cos(el);
    const dist = Math.max(r / Math.tan(hh), rV / Math.tan(vh)) * 1.02 / P.zoom + r * Math.cos(el) * .35;
    this.camera.position.set(Math.sin(P.az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(P.az) * Math.cos(el) * dist);
    this.camera.lookAt(0, 0, 0);
    { const u = cutUniforms(); u.camDir.value.set(Math.sin(P.az), Math.cos(P.az)); u.cutY.value = LAYER * 1.02; }
    for (const m of this.layers) m.position.x = m.position.z = 0;
  }
  baseLevelY() { return 0; }

  frame(dt) {
    this.t += dt; const t = this.t, P = this.params;
    this.updateCamera();
    if (this.windU) this.windU.value = t;
    if (this.treeU) { this.treeU.uT.value = t; this.treeU.uLight.value = (.2 + P.licht / 100 * .38) * (1 - P.night * .35); }
    for (const pl of this.mistPlanes) { pl.material.map.offset.x += pl.userData.sp[0] * dt * 10; pl.material.map.offset.y += pl.userData.sp[1] * dt * 10; }
    const lv = this.lv;
    for (const b of this.mistBanks) { b.position.x = ((b.userData.base.x + t * b.userData.v + lv.W) % (lv.W * 2)) - lv.W; }
    if (this.waterU) { this.waterU.uT.value = t; this.waterU.uLight.value = .5 + P.licht / 100; }
    // fakkels flakkeren; enkel de dichtstbijzijnde krijgen een echt puntlicht
    const night = P.night, tw = .65 + P.licht / 100 * .2;
    for (const tc of this.torches) {
      const f = .8 + Math.sin(t * 11 + tc.ph) * .08 + Math.sin(t * 23 + tc.ph * 2) * .06 + Math.sin(t * 5.3 + tc.ph) * .05;
      tc.fl.forEach((sp, k) => { sp.scale.set(.15 + k % 2 * .03, (.28 + Math.sin(t * 17 + k * 2 + tc.ph) * .06) * (1 + night * .2), 1); sp.material.rotation = Math.sin(t * 7 + k) * .1; });
      tc.glow.material.opacity = (.35 + night * .3) * f; tc.glow.scale.setScalar(2.2 * f);
      tc.f = f;
    }
    this.updateTorchLights(f => f);
    for (const d of this.dyn) if (d.userData.win) d.material.opacity = .25 + .2 * Math.sin(t * .7 + d.position.x);
    if (this.flag) { const p = this.flag.geometry.attributes.position, b = this.flagBase; for (let k = 0; k < p.count; k++) { const x = b[k * 3]; p.setZ(k, Math.sin(t * 3 + x * 8) * .05 * x * 2); } p.needsUpdate = true; }
    if (this.people) this.people.forEach((g, k) => { g.rotation.y += Math.sin(t * .4 + k) * .002; g.children[0] && (g.children[0].rotation.z = Math.sin(t * 1.3 + k) * .03); });
    // neerslag
    const pr = this.precip, rain = P.rain, snow = P.snow;
    pr.material.opacity = Math.max(rain * .55, snow * .85); pr.material.size = snow ? .07 : .035;
    if (rain || snow) { const a = pr.geometry.attributes.position; for (let k = 0; k < a.count; k++) { let y = a.getY(k) - dt * (snow ? 1.2 : 11); if (y < 0) y += 14; a.setY(k, y); if (snow) a.setX(k, a.getX(k) + Math.sin(t + k) * dt * .2); } a.needsUpdate = true; }
    this.renderer.render(this.scene, this.camera);
  }
  updateTorchLights() {
    const max = this.mobile ? 3 : 6;
    if (!this.pl) { this.pl = []; for (let k = 0; k < 6; k++) { const l = new THREE.PointLight(0xffa050, 0, 6, 1.6); this.scene.add(l); this.pl.push(l); } }
    const cam = this.camera.position, list = this.torches.slice().sort((a, b) => (a.x - cam.x) ** 2 + (a.z - cam.z) ** 2 - ((b.x - cam.x) ** 2 + (b.z - cam.z) ** 2));
    const k0 = this.params.licht / 100, night = this.params.night;
    this.pl.forEach((l, k) => { const tc = k < max ? list[k] : null; if (!tc) { l.intensity = 0; return; } l.position.set(tc.x, tc.y + .15, tc.z); l.intensity = (2.2 + (1 - k0) * 2.5 + night * 2) * tc.f; });
  }
  render() { this.renderer.render(this.scene, this.camera); }
  pickCell(cx, cy) {
    const r = this.canvas.getBoundingClientRect(), v = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(v, this.camera);
    // snij met vlak y=0 en verfijn met hoogte
    const o = rc.ray.origin, d = rc.ray.direction; if (d.y >= 0) return -1;
    let t = (0 - o.y) / d.y, p = o.clone().addScaledVector(d, t);
    for (let k = 0; k < 3; k++) { const gy = this.gh(p.x, p.z); t = (gy - o.y) / d.y; p = o.clone().addScaledVector(d, t); }
    const gx = Math.floor(p.x + this.lv.W / 2), gz = Math.floor(p.z + this.lv.H / 2);
    if (gx < 0 || gz < 0 || gx >= this.lv.W || gz >= this.lv.H) return -1;
    return gz * this.lv.W + gx;
  }
  dispose() { disposeDeep(this.scene); this.renderer.dispose(); }
}

/* ---------- voxelmesher met hoek-occlusie ---------- */
class Voxels {
  constructor(nx, ny, nz, ox, oy, oz, s) { this.nx = nx; this.ny = ny; this.nz = nz; this.o = [ox, oy, oz]; this.s = s; this.c = new Uint32Array(nx * ny * nz); }
  i(x, y, z) { return (y * this.nz + z) * this.nx + x; }
  set(x, y, z, r, g, b) { x |= 0; y |= 0; z |= 0; if (x < 0 || y < 0 || z < 0 || x >= this.nx || y >= this.ny || z >= this.nz) return; this.c[this.i(x, y, z)] = 1 << 24 | (Math.max(0, Math.min(255, r | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, b | 0)); }
  get(x, y, z) { if (x < 0 || y < 0 || z < 0 || x >= this.nx || y >= this.ny || z >= this.nz) return 0; return this.c[this.i(x, y, z)]; }
  mesh(parent, cut) {
    const pos = [], nor = [], col = [], cen = [], { nx, ny, nz, s } = this, [ox, oy, oz] = this.o;
    const F = [[1, 0, 0, [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [-1, 0, 0, [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]], [0, 1, 0, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [0, -1, 0, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]], [0, 0, 1, [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]], [0, 0, -1, [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]];
    const shade = [.82, .78, 1, .5, .9, .72];
    for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
      const v = this.c[(y * nz + z) * nx + x]; if (!v) continue;
      const r = (v >> 16 & 255) / 255, g = (v >> 8 & 255) / 255, b = (v & 255) / 255;
      F.forEach(([dx, dy, dz, corners], f) => {
        if (this.get(x + dx, y + dy, z + dz)) return;
        const base = pos.length / 3;
        for (const [cx, cy, cz] of corners) {
          // hoek-occlusie: tel buren rond de hoek aan de buitenkant van het vlak
          const sx = cx ? 1 : -1, sy = cy ? 1 : -1, sz = cz ? 1 : -1;
          let occ = 0;
          if (dx) occ = (this.get(x + dx, y + sy, z) ? 1 : 0) + (this.get(x + dx, y, z + sz) ? 1 : 0) + (this.get(x + dx, y + sy, z + sz) ? 1 : 0);
          else if (dy) occ = (this.get(x + sx, y + dy, z) ? 1 : 0) + (this.get(x, y + dy, z + sz) ? 1 : 0) + (this.get(x + sx, y + dy, z + sz) ? 1 : 0);
          else occ = (this.get(x + sx, y, z + dz) ? 1 : 0) + (this.get(x, y + sy, z + dz) ? 1 : 0) + (this.get(x + sx, y + sy, z + dz) ? 1 : 0);
          const ao = 1 - occ * .17, sh = shade[f] * ao;
          pos.push(ox + (x + cx) * s, oy + (y + cy) * s, oz + (z + cz) * s); nor.push(dx, dy, dz); col.push(r * sh, g * sh, b * sh);
          cen.push(ox + (x + .5) * s, oz + (z + .5) * s);
        }
      });
    }
    const n = pos.length / 3, idx = new Uint32Array(n / 4 * 6);
    for (let q = 0, k = 0; q < n; q += 4) { idx[k++] = q; idx[k++] = q + 1; idx[k++] = q + 2; idx[k++] = q; idx[k++] = q + 2; idx[k++] = q + 3; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    if (cut) geo.setAttribute('aC', new THREE.Float32BufferAttribute(cen, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.MeshLambertMaterial({ vertexColors: true });
    if (cut) { const w = this._world; m.onBeforeCompile = sh => cutVoxShader(sh); }
    const mesh = new THREE.Mesh(geo, m); parent.add(mesh); return mesh;
  }
}
let CUTV = null;
export function cutUniforms() { return CUTV || (CUTV = { camDir: { value: new THREE.Vector2(0, 1) }, cutY: { value: 99 }, cutOn: { value: 0 } }); }
function cutVoxShader(sh) {
  Object.assign(sh.uniforms, cutUniforms());
  sh.vertexShader = 'uniform vec2 camDir;uniform float cutY;uniform float cutOn;attribute vec2 aC;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nif(cutOn>.5 && dot(aC,camDir)>1.0 && transformed.y>cutY){transformed.y=cutY;}');
}

/* ---------- water: donker, met hemelweerschijn en glinsteringen van de maan ---------- */
function waterMaterial(nTex) {
  const m = new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uN: { value: null }, uT: { value: 0 }, uLight: { value: 1 }, uMoon: { value: new THREE.Vector3(-.55, .5, -.65).normalize() } }]),
    vertexShader: `varying vec3 vW; varying vec2 vUv;
      #include <fog_pars_vertex>
      void main(){ vec4 wp = modelMatrix*vec4(position,1.); vW = wp.xyz; vUv = uv; vec4 mvPosition = viewMatrix*wp; gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D uN; uniform float uT, uLight; uniform vec3 uMoon; varying vec3 vW; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main(){
        vec3 n1 = texture2D(uN, vW.xz*.18 + vec2(uT*.018, uT*.011)).xyz*2.-1.;
        vec3 n2 = texture2D(uN, vW.xz*.31 - vec2(uT*.013, -uT*.02)).xyz*2.-1.;
        vec3 n = normalize(vec3((n1.x+n2.x)*.35, 1., (n1.y+n2.y)*.35));
        vec3 V = normalize(cameraPosition - vW);
        float fr = pow(1. - max(dot(n, V), 0.), 3.);
        vec3 deep = vec3(.01,.03,.04), sky = vec3(.09,.12,.19);
        vec3 c = mix(deep, sky, .1 + fr*.45) * uLight;
        vec3 R = reflect(-V, n); float sp = pow(max(dot(R, uMoon), 0.), 180.);
        c += vec3(.75,.82,1.) * sp * 1.6;
        float gl = smoothstep(.965, 1., n1.x*n2.y*.5+.5) * .35; c += vec3(.5,.6,.8) * gl * uLight;
        gl_FragColor = vec4(c, .9);
        #include <fog_fragment>
      }`,
  });
  m.uniforms.uN.value = nTex; return m;
}

/* ---------- kleine hulpjes ---------- */
function hex(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function tintTop(g, lo, hi, cA, cB) {
  const p = g.attributes.position, c = []; for (let k = 0; k < p.count; k++) { const y = p.getY(k), t = (y + 1) / 2, f = lo + (hi - lo) * t; if (cA) { const m = Math.max(0, t - .6) * 2.5; c.push((cA[0] * (1 - m) + cB[0] * m) * f, (cA[1] * (1 - m) + cB[1] * m) * f, (cA[2] * (1 - m) + cB[2] * m) * f); } else c.push(f, f, f); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
}
function jitter(g, a, seed) { const R = rng(seed), p = g.attributes.position, m = new Map(); for (let k = 0; k < p.count; k++) { const key = p.getX(k).toFixed(3) + p.getY(k).toFixed(3) + p.getZ(k).toFixed(3); if (!m.has(key)) m.set(key, 1 + R.range(-a, a)); const f = m.get(key); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f, p.getZ(k) * f); } g.computeVertexNormals(); }
function mergeGeo(list) {
  const pos = [], nor = [], uv = [], col = [], ix = []; let off = 0;
  for (const g0 of list) { const g = g0.index ? g0 : g0; const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color; for (let k = 0; k < p.count; k++) { pos.push(p.getX(k), p.getY(k), p.getZ(k)); nor.push(n.getX(k), n.getY(k), n.getZ(k)); if (u) uv.push(u.getX(k), u.getY(k)); else uv.push(0, 0); if (c) col.push(c.getX(k), c.getY(k), c.getZ(k)); else col.push(1, 1, 1); } if (g.index) for (let k = 0; k < g.index.count; k++) ix.push(g.index.getX(k) + off); else for (let k = 0; k < p.count; k++) ix.push(k + off); off += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); return g;
}
function mergeCones() {
  const parts = [];
  const tr = new THREE.CylinderGeometry(.05, .07, .5, 5); tr.translate(0, .25, 0); colorGeo(tr, [.24, .17, .11]); parts.push(tr);
  for (let k = 0; k < 4; k++) { const r = .55 - k * .11, h = .7 - k * .08; const c = new THREE.ConeGeometry(r, h, 8); c.translate(0, .45 + k * .36 + h / 2, 0); const p = c.attributes.position, col = []; for (let j = 0; j < p.count; j++) { const t = (p.getY(j) - .45 - k * .36) / h; const f = .55 + t * .6 + k * .06; col.push(.11 * f, .2 * f, .15 * f); } c.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); parts.push(c); }
  return mergeGeo(parts);
}
function colorGeo(g, c) { const n = g.attributes.position.count, a = []; for (let k = 0; k < n; k++) a.push(...c); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); }
function prismGeo(w, h, d) {
  const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, h); sh.lineTo(-d / 2, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
  const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 2, uv.getY(k) * 2); return g;
}
function personMesh(cloak, lantern) {
  const g = new THREE.Group(), cm = new THREE.MeshLambertMaterial({ color: cloak }), skin = new THREE.MeshLambertMaterial({ color: 0xb08868 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(.12, .42, 8), cm); body.position.y = .21; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), skin); head.position.y = .47; g.add(head);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6, 0, TAU, 0, Math.PI * .6), cm); hood.position.y = .49; hood.rotation.x = -.3; g.add(hood);
  if (lantern) { const l = new THREE.Mesh(new THREE.BoxGeometry(.05, .07, .05), new THREE.MeshBasicMaterial({ color: 0xffc070 })); l.position.set(.12, .26, .05); g.add(l); }
  g.traverse(o => { o.castShadow = true; });
  return g;
}
export function outsideMap(s) {
  const lv = s.lv, o = new Uint8Array(lv.N), q = [];
  for (let i = 0; i < lv.N; i++) { const x = i % lv.W, y = i / lv.W | 0; if ((x === 0 || y === 0 || x === lv.W - 1 || y === lv.H - 1) && !s.height[i]) { o[i] = 1; q.push(i); } }
  while (q.length) { const i = q.pop(); for (const j of nb4(lv, i)) if (!o[j] && !s.height[j]) { o[j] = 1; q.push(j); } }
  return o;
}
function disposeDeep(o) { o.traverse?.(c => { c.geometry?.dispose?.(); const m = c.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => x.dispose?.()); }); }
