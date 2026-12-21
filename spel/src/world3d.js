/* Kasteelbouwer – de wereld tekenen. Brokken met detailniveaus die ongemerkt wisselen:
   elk brok kiest zijn blokgrootte zo dat één blokje ongeveer even groot op het scherm staat,
   en een wissel vervaagt in een korte 'dither'-overgang (oud en nieuw lopen even door elkaar). */
import * as THREE from 'three';
import { SQ3 } from './core.js';
import { CELL_M, CH, WATER_Y, makeGround, buildChunk } from './voxelize.js';

const LODS = [24, 12, 6, 3, 2];          // blokjes per cel
const FADE_S = 0.45;

export class WorldView {
  constructor(canvas, world, opt = {}) {
    this.canvas = canvas; this.w = world; this.G = makeGround(world);
    this.mobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.mobile, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.preserve, logarithmicDepthBuffer: false });
    r.setPixelRatio(Math.min(this.mobile ? 2 : 1.5, devicePixelRatio || 1));
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = !this.mobile || true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, .3, 4000);
    this.params = { detail: 1, haze: 50, licht: 55, tijd: 0.78, ...opt.params };  // tijd: 0 middag – 1 nacht
    this.cam = { tx: 0, tz: 0, dist: 140, az: -0.7, el: 0.62 };
    this.frustum = new THREE.Frustum(); this.box = new THREE.Box3();
    this.chunks = new Map(); this.queue = []; this.stats = { built: 0, tris: 0 };
    this.worldW = (world.W + .5) * CELL_M; this.worldD = world.H * SQ3 / 2 * CELL_M;
    this.cam.tx = this.worldW / 2; this.cam.tz = this.worldD / 2;
    this.buildSky(); this.buildLights(); this.buildWater(); this.buildBackdrop();
    this.t = 0;
  }
  resize(w, h) { this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.vw = w; this.vh = h; }

  /* ---------- materiaal met vervaging ---------- */
  makeMaterial() {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }), uFade = { value: 1 };
    m.userData.uFade = uFade; m.customProgramCacheKey = () => 'kb-fade';
    m.onBeforeCompile = sh => {
      sh.uniforms.uFade = uFade;
      sh.fragmentShader = 'uniform float uFade;\n' + sh.fragmentShader.replace('void main() {', `void main() {
        { float hsh = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (uFade < 0.0) { if (hsh < 1.0 + uFade) discard; } else if (hsh > uFade) discard; }`);
    };
    return m;
  }

  /* ---------- hemel, zon, stofnevel ---------- */
  buildSky() {
    const g = new THREE.SphereGeometry(3000, 32, 16);
    this.skyU = { uSun: { value: new THREE.Vector3() }, uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() } };
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 uSun, uTop, uHor, uSunCol; varying vec3 vD;
        void main(){ float h = clamp(vD.y, -.2, 1.); vec3 c = mix(uHor, uTop, pow(max(h,0.), .55));
          float sd = max(dot(normalize(vD), normalize(uSun)), 0.); c += uSunCol * (pow(sd, 6.) * .35 + pow(sd, 400.) * 2.5);
          c = mix(c, uHor * .9, smoothstep(.06, -.12, vD.y)); gl_FragColor = vec4(c, 1.); }`,
    });
    this.sky = new THREE.Mesh(g, m); this.scene.add(this.sky);
    this.fog = new THREE.FogExp2(0xc8a882, .002); this.scene.fog = this.fog;
  }
  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xd8c8b0, 0x6a5440, .9); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffd6a0, 2.2); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(this.mobile ? 1024 : 2048, this.mobile ? 1024 : 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun); this.scene.add(this.sun.target);
  }
  buildWater() {
    const g = new THREE.PlaneGeometry(this.worldW + 2000, this.worldD + 2000); g.rotateX(-Math.PI / 2);
    this.waterU = { uT: { value: 0 }, uCol: { value: new THREE.Color(0x4a6a6a) }, uSky: { value: new THREE.Color(0xd0b090) } };
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, this.waterU]),
      vertexShader: `varying vec3 vW;
        #include <fog_pars_vertex>
        void main(){ vec4 wp = modelMatrix*vec4(position,1.); vW = wp.xyz; vec4 mvPosition = viewMatrix*wp; gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `uniform float uT; uniform vec3 uCol, uSky; varying vec3 vW;
        #include <fog_pars_fragment>
        void main(){ vec3 V = normalize(cameraPosition - vW); float fr = pow(1. - max(V.y, 0.), 4.);
          float rip = sin(vW.x*1.7 + uT*1.3)*sin(vW.z*1.3 - uT*1.1)*.5+.5;
          vec3 c = mix(uCol, uSky, .25 + fr*.6) * (.9 + rip*.12);
          gl_FragColor = vec4(c, .86);
          #include <fog_fragment>
        }`,
    });
    this.waterMat = m; m.uniforms.uT = this.waterU.uT; m.uniforms.uCol = this.waterU.uCol; m.uniforms.uSky = this.waterU.uSky;
    const water = new THREE.Mesh(g, m); water.position.set(this.worldW / 2, WATER_Y, this.worldD / 2); water.renderOrder = 2; this.scene.add(water); this.water = water;
  }
  /* bergen rondom, als grove ringen in de nevel: zo houdt de wereld bij ver uitzoomen geen rand */
  buildBackdrop() {
    const grp = new THREE.Group(), cx = this.worldW / 2, cz = this.worldD / 2;
    for (let k = 0; k < 3; k++) {
      const rad = 320 + k * 260, seg = 160, pos = [], col = [], idx = [];
      for (let a = 0; a <= seg; a++) {
        const t = a / seg * Math.PI * 2, n = Math.sin(t * 7 + k * 3) * .5 + Math.sin(t * 13 + k) * .3 + Math.sin(t * 29 + k * 5) * .15;
        const hgt = 40 + k * 35 + n * (30 + k * 25);
        const x = cx + Math.cos(t) * rad, z = cz + Math.sin(t) * rad * .9;
        pos.push(x, -5, z, x, hgt, z);
        const f = 1 - k * .18; col.push(.62 * f, .5 * f, .38 * f, .74 * f, .62 * f, .48 * f);
        if (a < seg) { const q = a * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      grp.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    }
    this.scene.add(grp); this.backdrop = grp;
  }

  /* ---------- camera ---------- */
  updateCamera() {
    const c = this.cam, gy = this.groundAt(c.tx, c.tz);
    const el = c.el, x = c.tx + Math.sin(c.az) * Math.cos(el) * c.dist, z = c.tz + Math.cos(c.az) * Math.cos(el) * c.dist, y = gy + Math.sin(el) * c.dist;
    this.camera.position.set(x, Math.max(y, this.groundAt(x, z) + 1.5), z); this.camera.lookAt(c.tx, gy, c.tz);
    this.camera.near = Math.max(.2, c.dist * .01); this.camera.far = 4000; this.camera.updateProjectionMatrix();
  }
  groundAt(x, z) { return this.G.height(x / CELL_M, z / CELL_M); }

  /* ---------- licht en sfeer volgens tijd en nevel ---------- */
  applyAtmosphere() {
    const P = this.params, t = P.tijd, haze = P.haze / 100, lic = P.licht / 100;
    // zon van hoog-zuidwest (middag) naar laag-west (schemer) en onder (nacht)
    const elev = 0.9 - t * 1.05, azS = -2.2 + t * .5;
    const sunDir = new THREE.Vector3(Math.sin(azS) * Math.cos(elev), Math.sin(elev), Math.cos(azS) * Math.cos(elev)).normalize();
    this.skyU.uSun.value.copy(sunDir);
    const dusk = Math.min(1, Math.max(0, (t - .45) / .4)), night = Math.max(0, (t - .85) / .15);
    const hor = new THREE.Color().setRGB(.86, .74, .58).lerp(new THREE.Color(.84, .52, .34), dusk).lerp(new THREE.Color(.12, .12, .18), night);
    const top = new THREE.Color().setRGB(.52, .62, .74).lerp(new THREE.Color(.34, .36, .5), dusk).lerp(new THREE.Color(.03, .04, .09), night);
    this.skyU.uHor.value.copy(hor); this.skyU.uTop.value.copy(top);
    this.skyU.uSunCol.value.setRGB(1, .78, .5).multiplyScalar(1 - night);
    const sunCol = new THREE.Color(1, .93, .82).lerp(new THREE.Color(1, .62, .36), dusk);
    this.sun.color.copy(sunCol); this.sun.intensity = (1.2 + lic * 1.8) * Math.max(0, Math.min(1, elev * 4 + .1)) * (1 - night);
    this.hemi.color.copy(top).lerp(new THREE.Color(1, 1, 1), .35); this.hemi.groundColor.setRGB(.42, .32, .24).multiplyScalar(1 - night * .7);
    this.hemi.intensity = (.55 + lic * .7) * (1 - night * .6) + .08;
    this.fog.color.copy(hor).lerp(new THREE.Color(.8, .66, .5), .3 * (1 - night));
    // nevel: dichter dichtbij de grond; bij ver uitzoomen dunner zodat de vallei leesbaar blijft
    this.fog.density = (.0008 + haze * .006) * Math.min(1.6, Math.max(.25, 90 / this.cam.dist));
    this.waterU.uSky.value.copy(hor); this.renderer.toneMappingExposure = .95 + lic * .35;
    this.sunDir = sunDir;
  }
  placeShadow() {
    const c = this.cam, d = Math.min(220, Math.max(30, c.dist * 1.1)), sh = this.sun.shadow.camera;
    sh.left = -d; sh.right = d; sh.top = d; sh.bottom = -d; sh.near = 1; sh.far = d * 6; sh.updateProjectionMatrix();
    const gy = this.groundAt(c.tx, c.tz);
    this.sun.target.position.set(c.tx, gy, c.tz); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, d * 3);
    this.sun.shadow.bias = -0.0002 * d / 30;
  }

  /* ---------- brokken: welk detail waar ---------- */
  wantedLod(cx, cy) {
    const x = (cx + .5) * CH * CELL_M, z = (cy + .5) * CH * SQ3 / 2 * CELL_M, y = this.groundAt(x, z);
    const half = CH * CELL_M * .5, p = this.camera.position;
    const dx = Math.max(0, Math.abs(p.x - x) - half), dz = Math.max(0, Math.abs(p.z - z) - half * .87), dy = p.y - y;
    const dist = Math.max(1, Math.hypot(dx, dy, dz));
    // blokje van s meter op afstand dist: pixels = s / (2 dist tan(fov/2)) * hoogte
    const pxPerM = this.vh / (2 * dist * Math.tan(this.camera.fov * Math.PI / 360));
    const want = 2.2 / this.params.detail; // gewenst aantal pixels per blokje
    for (let k = LODS.length - 1; k >= 0; k--) { const s = CELL_M / LODS[k]; if (s * pxPerM <= want) return LODS[k]; }
    return LODS[0];
  }
  inView(cx, cy) {
    const x0 = cx * CH * CELL_M - 2, z0 = cy * CH * SQ3 / 2 * CELL_M - 2, x1 = x0 + CH * CELL_M + 4, z1 = z0 + CH * SQ3 / 2 * CELL_M + 4;
    this.box.min.set(x0, -2, z0); this.box.max.set(x1, 60, z1); return this.frustum.intersectsBox(this.box);
  }
  updateChunks(budgetMs = 10) {
    const w = this.w, ncx = Math.ceil(w.W / CH), ncy = Math.ceil(w.H / CH);
    this.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    const jobs = [];
    for (let cy = 0; cy < ncy; cy++) for (let cx = 0; cx < ncx; cx++) {
      const key = cx + ',' + cy, ch = this.chunks.get(key) || { cx, cy, meshes: new Map(), cur: null };
      this.chunks.set(key, ch);
      const vis = this.inView(cx, cy), lod = this.wantedLod(cx, cy);
      ch.vis = vis; ch.want = lod;
      if (!ch.meshes.has(lod)) jobs.push([vis ? 0 : 1, lod, Math.hypot(cx - this.cam.tx / (CH * CELL_M), cy - this.cam.tz / (CH * SQ3 / 2 * CELL_M)), ch]);
    }
    jobs.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
    const t0 = performance.now();
    for (const [, lod, , ch] of jobs) {
      if (performance.now() - t0 > budgetMs) break;
      this.buildChunkMesh(ch, lod);
    }
    // overgangen: de gewenste resolutie vervaagt in, de vorige uit
    for (const ch of this.chunks.values()) {
      const target = ch.meshes.has(ch.want) ? ch.want : ch.cur;
      if (target !== ch.cur && target != null) { if (ch.cur != null) ch.prev = ch.cur; ch.cur = target; ch.fadeT = 0; }
      for (const [lod, m] of ch.meshes) {
        m.visible = ch.vis && (lod === ch.cur || (lod === ch.prev && ch.fadeT < FADE_S));
      }
      // ver weg en lang ongebruikt: geheugen vrijmaken
      for (const [lod, m] of ch.meshes) if (lod !== ch.cur && lod !== ch.prev && Math.abs(LODS.indexOf(lod) - LODS.indexOf(ch.want)) > 1) { m.geometry.dispose(); m.material.dispose(); this.scene.remove(m); ch.meshes.delete(lod); }
    }
  }
  buildChunkMesh(ch, lod) {
    const V = buildChunk(this.w, this.G, ch.cx, ch.cy, lod), M = V.mesh();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(M.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M.nor, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(M.col, 3, true));
    g.setIndex(new THREE.BufferAttribute(M.idx, 1)); g.computeBoundingSphere();
    const mat = this.makeMaterial(), m = new THREE.Mesh(g, mat); m.castShadow = lod >= 6; m.receiveShadow = true;
    m.userData = { ch, lod };
    m.onBeforeRender = () => { const f = ch.fadeT < FADE_S ? ch.fadeT / FADE_S : 1; mat.userData.uFade.value = lod === ch.cur ? Math.max(.001, f) : -(1 - f); };
    this.scene.add(m); ch.meshes.set(lod, m); this.stats.built++;
  }

  frame(dt) {
    this.t += dt; this.updateCamera(); this.applyAtmosphere(); this.placeShadow();
    this.camera.updateMatrixWorld();
    for (const ch of this.chunks.values()) if (ch.fadeT != null) ch.fadeT += dt;
    this.updateChunks(this.mobile ? 8 : 12);
    this.waterU.uT.value = this.t;
    this.sky.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
    this.stats.tris = this.renderer.info.render.triangles;
  }
  /* is alles op het gewenste detail? (voor tests en de trailer) */
  settled() { for (const ch of this.chunks.values()) if (ch.vis && !ch.meshes.has(ch.want)) return false; return true; }
}
