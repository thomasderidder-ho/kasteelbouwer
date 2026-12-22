/* Kasteelbouwer – de weergave van het eiland als bibliotheek (spoor 1). Eén weergave voor de wereld (main.js) en het spel.
   maakWereldBeeld({ canvas, seed, natuur, mobile, ui, opFrame, dagDuur }) → { klaar, W, terr, scene, camera, controls, renderer, V,
     herbouw(delen), herbouwCellen(lijst?) → { cellen, tegels, paden, rivieren, bomen, ms }, K, celXYZ(i), kiesCel(x, y), zetTijd({ uur, seizoen, yt }), zetWeer(dag, landState), stilstand(aan), lopers, bouw(seed), naar(cel, afstand) }
   Zonder ui: false zoekt ze de bedieningselementen van index.html (id's); ontbreken ze, dan doet ze gewoon niets met de bediening. */
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { generateWorld, describe, describePerson, K, CELL, GESTEENTE, resourceMap, T } from './world.js';
import * as V from './render.js';
import { createAudio } from './audio.js';
import * as WX from './weer.js';
import { maakBoot } from './boot.js';
import { maakBouwplaatsen, maakDorpsboom, maakKramen, maakBossen, maakVersiering, maakBoomgaarden, maakSeizoenswerk } from './bouwplaats.js';
import { maakIngrepen } from './ingreep.js';
import { maakGroei } from './groei.js';

const MESH = {};
let gaardM = null, seizM = null, kramen = null, versiering = null, versierSl = '', versierT = 0, bossen = null, groei = null, lopers = null, plaatsen = null, dorpsboom = null, SPEL = null, verkeerV = -1, ingrepen = null, tijdT = 0, schipB = null, KEN = null, tekenG = null;
function rngVoor(seed, deel) { let a = (seed * 2654435761 + deel * 97531) >>> 0; const R = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; R.int = (x, y) => x + Math.floor(R() * (y - x + 1)); R.pick = l => l[Math.floor(R() * l.length)]; return R; }
export function maakWereldBeeld(opts = {}) {
const STUB = new Map();
const $ = id => (opts.ui === false ? null : document.getElementById(id)) || STUB.get(id) || (STUB.set(id, document.createElement('div')), STUB.get(id));
const mobile = opts.mobile ?? (matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600);
// mobile = bediening (aanraken, klein scherm); zwak = beeldkwaliteit. Een sterke gsm (iPhone 17 Pro) krijgt alles; zakt de beeldsnelheid
// toch blijvend, dan gaat eerst de resolutie omlaag en daarna gaan de duurste effecten uit (zie het vangnet in frame). ?zwak=1 forceert het.
let zwak = opts.zwak ?? /[?&]zwak=1/.test(location.search);
const hot = opts.ui === false ? null : window.claude?.hot;
const SEASONS = ['lente', 'zomer', 'herfst', 'winter'];
const state = { stilstand: false, seed: opts.seed ?? 3, hour: 15.8, season: 1, gen: 16, haze: 35, detail: 100 };

const renderer = new THREE.WebGLRenderer({ canvas: opts.canvas || $('c'), antialias: true, powerPreference: 'high-performance' });   // ook op gsm: randen gladden (MSAA) kost op Apple-chips weinig
renderer.setPixelRatio(Math.min(devicePixelRatio, zwak ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xdcd2bf, .002);
const camera = new THREE.PerspectiveCamera(38, 1, .5, 12000);
const controls = new MapControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, dampingFactor: .08, zoomToCursor: true, screenSpacePanning: false, maxPolarAngle: 1.42, minDistance: 4, maxDistance: 1500, zoomSpeed: 1.1 });
const hemi = new THREE.HemisphereLight(0xd8dde0, 0x857462, 1);
const sun = new THREE.DirectionalLight(0xfff0da, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(zwak ? 1024 : 2048, zwak ? 1024 : 2048); sun.shadow.bias = -.0004;
scene.add(hemi, sun, sun.target);
const sky = V.buildSky(); scene.add(sky);

let hemiBase = 1, BEDWET = 0, FLASH = 0, nextBolt = 0, seasonT = 0, seasonal = null, lanterns = null, RAIN = 0, rainFx = null, sunBase = 1, wheels = null, riversRef = null, motes = null, fauna = null, fortLife = null, sealife = null, composer = null, sndPts = null, people = null, lastChron = 99, W = null, terr = null, world = new THREE.Group(), herds = null, glow = null, mist = null, props = [], trees = [], picks = [], sea = null, audio = null, riverPts = [], herdPts = [];
scene.add(world);

function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); } camera.aspect = w / h; camera.updateProjectionMatrix(); if (glow) glow.material.uniforms.uScale.value = h * .9; if (fortLife) fortLife.smokeMat.uniforms.uScale.value = h * .9; }
addEventListener('resize', resize); resize();

const status = t => { $('load').textContent = t; };
const tick = () => new Promise(r => setTimeout(r, 30));
async function build(seed) {
  $('load').hidden = false; window.__ready = false; LS = null; WD = null; VERLOOP = null;
  status('Het land wordt gevormd…'); await tick();
  for (const o of [...world.children]) { world.remove(o); o.traverse?.(m => { m.geometry?.dispose(); }); }
  const R = rngVoor(seed, 0); W = generateWorld(seed, (opts.natuur ?? new URLSearchParams(location.search).get("natuur")) ? { natuur: true } : undefined);
  V.setIslandPalette(GESTEENTE[W.karakter.gesteente].kleur);
  { const r = resourceMap(W); W.schat = r.schat; W.schatSoort = r.schatSoort;
    // barstgevoeligheid per cel: klei en diepe aarde barsten bij droogte, zand, grind en rots niet
    W.barst = new Float32Array(W.N); for (let i = 0; i < W.N; i++) { const k = W.kind[i]; W.barst[i] = k === K.ZEE || k === K.STRAND || k === K.ROTS || k === K.RIVIER || k === K.ZOUT || k === K.GROEVE ? 0 : Math.min(1, r.klei[i] * .7 + r.grond[i] * .5 + (k === K.AKKER || k === K.TUIN || k === K.DORS ? .25 : 0)); } }
  UITS = opts.uitsnede ? kiesUitsnede(W, opts.uitsnede) : null; W.uitsnede = UITS ? UITS.in : null;
  if (UITS) { const [a, b, c, d] = UITS.box; V.U.uKlem.value.set(a, b, c, d); V.U.uKlemOn.value = 1; W.trees = W.trees.filter(t => t.x > a - 3 && t.x < b + 3 && t.z > c - 3 && t.z < d + 3); delete W.bomenVol; } else V.U.uKlemOn.value = 0;
  status(`Zestien generaties bouwen ${W.houses.length} huizen in ${W.villages.length} dorpen…`); await tick();
  terr = V.buildTerrain(W, V.zaadRng(seed * 7 + 1));
  const tMat = V.patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { terrain: true, ao: true });
  const tMesh = MESH.t = tegelGroep(tMat, 'cell', true); zetTegels(tMesh, terr.tegels);
  const pMat = V.patch(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), { terrain: true, ao: true });
  const pathMesh = MESH.p = new THREE.Mesh(V.buildPaths(W, terr), pMat); pathMesh.receiveShadow = true; pathMesh.userData.pick = 'cell';
  const wMat = new THREE.MeshPhongMaterial({ color: 0x9fb8b0, specular: 0xfff2dc, shininess: 70, transparent: true, opacity: .82 });
  const works = V.buildWorks(W, terr, V.zaadRng(seed * 7 + 2), UITS ? UITS.tegels : null);
  const rivers = V.buildRivers(W, terr); riversRef = rivers; const wMesh = rivers.group;
  const houses = V.buildHouses(W, terr, V.zaadRng(seed * 7 + 3), UITS ? UITS.tegels : null);
  if (UITS) { for (const [t, m] of [...tMesh.userData.tegels]) if (!UITS.tegels.has(t)) { tMesh.remove(m); m.geometry.dispose(); tMesh.userData.tegels.delete(t); }
    world.add(V.buildDoorsnede(W, terr, UITS.box)); }
  const hMat = V.patch(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const hMesh = MESH.h = tegelGroep(hMat, 'house'); zetTegels(hMesh, houses.tegels);
  const fort = V.buildFort(W, terr, R);
  const fMesh = MESH.f = new THREE.Mesh(fort.geo, hMat); fMesh.castShadow = fMesh.receiveShadow = true; fMesh.userData.pick = 'fort';
  wheels = V.buildWheels(works.wheels); world.add(wheels.group);
  const wkMesh = MESH.wk = tegelGroep(hMat, 'cell'); zetTegels(wkMesh, works.tegels);
  window.__hside = s => { hMat.side = s; hMat.needsUpdate = true; };
  world.add(tMesh, pathMesh, wMesh, hMesh, fMesh, wkMesh); picks = [hMesh, fMesh, wkMesh];   // het terrein zelf: grondRaak
  TEGELCEL = V.tegelCellen(W); SNAP = momentopname();
  status('Bomen groeien, kuddes trekken de weide in…'); await tick();
  trees = V.buildTrees(W, terr); world.add(...trees); trees.update(camera, true);
  props = V.buildProps(W, terr, R, zwak); world.add(...props);
  herds = V.buildHerds(W, terr); world.add(herds.mesh);
  if (!motes) { motes = V.buildMotes(zwak ? 300 : 500); scene.add(motes); }
  seasonal = V.buildSeasonal(W, terr, R); world.add(seasonal.group);
  if (!lanterns) { lanterns = V.buildLanterns(zwak ? 80 : 140); scene.add(lanterns.pts); }
  if (!rainFx) { rainFx = V.buildRain(zwak ? 2200 : 4200); scene.add(rainFx.mesh); rainFx.mesh.visible = false; }
  lopers = V.buildLopers(W, terr, opts.lopers || 200); world.add(lopers.group);
  if (schipB) schipB.group.removeFromParent(); schipB = maakBoot({ THREE, V, W, terr, scene: world });
  plaatsen = maakBouwplaatsen({ THREE, V, W, terr, scene: world, mat: hMat });
  gaardM = maakBoomgaarden({ THREE, V, W, terr, scene: world, mat: hMat, T, plaatsen, verfris: () => groeiAPI.verfris() });
  seizM = maakSeizoenswerk({ THREE, V, W, terr, scene: world, mat: hMat, plaatsen });
  dorpsboom = maakDorpsboom({ THREE, V, W, terr, scene: world, mat: hMat });
  kramen = maakKramen({ THREE, V, W, terr, scene: world, mat: hMat });
  bossen = maakBossen({ THREE, V, W, terr, scene: world, mat: hMat });
  versiering = maakVersiering({ THREE, V, W, terr, scene: world, mat: hMat, plaatsen, boom: () => dorpsboom?.info }); versierSl = '';
  if (W.grotten?.length) { const gm = V.buildGrotten(W, terr, hMat); world.add(gm); }
  SPEL = V.makeSpelTex(W); verkeerV = -1; spelTex(); EROS = V.makeErosTex(W); JR = 0; JTS = null; W.erosie = null; W.afzet = null;
  ingrepen = maakIngrepen({ THREE, V, wereld: { get W() { return W; }, get terr() { return terr; } }, scene: world, herbouwCellen: l => herbouwCellen(l), bomen: () => trees, geluid: () => audio, camera, props: () => props, meld: (wat, t) => groei?.meld(wat, t) });
  if (plaatsen) plaatsen.ruineHook = ids => ingrepen?.ruineBebouwd(ids);
  groei = maakGroei(W);
  ingrepen.ruinesTekenen(); if (W.propsWeg?.size) ingrepen.propsWeg([...W.propsWeg]);   // gras en steentjes die al weg waren, blijven weg
  V.makeMistTex(W, terr.top); TOPY = 10; for (let i = 0; i < W.N; i++) if (terr.top[i] > TOPY) TOPY = terr.top[i];
  KEN = V.makeKenTex(W); V.U.uKenOn.value = 0; if (tekenG) { tekenG.removeFromParent(); tekenG = null; }
  fauna = V.buildFauna(W, terr, R); world.add(fauna.group); window.__fauna = fauna;
  people = V.buildPeople(W, terr, fort); world.add(...people.meshes); picks.push(people.meshes[0]); window.__people = people;
  fortLife = V.buildFortLife(W, fort); world.add(fortLife.group);
  const lamps = [...houses.lights, ...fort.torches].filter(l => !UITS || binnen(l.x, l.z)); if (W.beacon) lamps.push({ x: W.beacon[0], y: W.beacon[1], z: W.beacon[2], gen: 9, until: 99, torch: 1 }, { x: W.beacon[0], y: W.beacon[1] + .4, z: W.beacon[2], gen: 9, until: 99, torch: 1 });
  glow = V.buildGlow(lamps); world.add(glow); resize();
  const bd = V.buildBackdrop(W, R); sea = bd.sea; world.add(bd.sea); if (!UITS) world.add(bd.mesh);
  sealife = V.buildSeaLife(W, terr, R); world.add(sealife.group);
  if (!UITS) { const ap = V.buildApron(W, terr, R, 5, 170, 0), ap2 = V.buildApron(W, terr, R, 22, 1700, 170); world.add(ap.mesh, ap.trees, ap2.mesh, ap2.trees); }
  mist = UITS ? null : V.buildMist(W, terr, R); if (mist) world.add(mist);
  if (UITS && W.fort && !UITS.in[W.fort.top]) fortLife.group.visible = false;
  riverPts = []; for (let i = 0; i < W.N; i += 2) if (W.kind[i] === K.RIVIER) riverPts.push([W.cx(i), W.cz(i), W.vel[i] || .2]);
  herdPts = W.herds.map(h => [W.cx(h.home), W.cz(h.home)]);
  const P = (list) => list.map(i => [W.cx(i), W.cz(i)]);
  sndPts = {
    village: P([...W.plazas.flatMap(p => p.cells), ...(W.fort ? [...(W.fort.yard || []).filter((c, k) => k % 3 === 0), ...(W.fort.stalls || [])] : [])]),
    smithy: P([...W.works.filter(o => o.type === 'smidse').map(o => o.cell), ...(W.fort && W.fort.bailey && W.fort.bailey.length ? [W.fort.bailey[(W.fort.bailey.length / 3) | 0]] : [])]),
    quarry: P(W.quarries.flatMap(q => q.yard >= 0 ? [q.yard, q.cells[0]] : [q.cells[0]])), chapel: P(W.works.filter(o => o.type === 'kapel').map(o => o.cell)),
    sea: P([...Array(W.N).keys()].filter(i => W.kind[i] === K.STRAND && i % 3 === 0)),
    fall: P([...Array(W.N).keys()].filter(i => W.fall[i])),
    town: P(W.villages.filter(v => v.town).map(v => v.well)), dorp: P(W.villages.filter(v => !v.town && !v.decline).map(v => v.well)), fort: W.fort ? P([W.fort.top]) : [],
  };
  $('title').textContent = `Het eiland ${W.naam}`;
  if ($('title').parentNode) { let d = document.getElementById('karakter'); if (!d) { d = document.createElement('p'); d.id = 'karakter'; d.style.cssText = 'margin:.35em 0 0;font-style:italic;max-width:34em;color:#f3e7d2;text-shadow:0 1px 3px rgba(0,0,0,.55)'; $('title').parentNode.appendChild(d); } d.textContent = W.karakter.beschrijving; }
  $('hudw').textContent = `${W.villages.length} dorpen · ${W.houses.length} huizen · ${W.people.length} bewoners · ${W.trees.length.toLocaleString('nl')} bomen en struiken`;
  weerStart();
  applySeason(); applyTime(); applyGen();
  if (UITS) { const [a, b, c, d] = UITS.box, x = (a + b) / 2, z = (c + d) / 2; window.__view(x, z, Math.max(b - a, d - c) * 1.6, .6, 1.15); controls.maxDistance = Math.max(b - a, d - c) * 3; } else { controls.maxDistance = 1500; goto('start', true); }
  $('load').hidden = true;
  if (opts.ui !== false && !document.getElementById('vignet')) { const d = document.createElement('div'); d.id = 'vignet'; d.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(40,22,8,.28) 100%)'; renderer.domElement.after(d); }
  window.__W = W; window.__ready = true;
  opts.naBouw?.(API);
}

/* ---------- tijd van de dag ---------- */
const KEYS = [ // elevatie in graden → kleuren
  { e: -12, top: '#0b1222', hor: '#212536', fog: '#1a1d2b', hs: '#43527a', hg: '#17140f', hi: .32, sc: '#9fb2d6', si: .38, n: 1 },
  { e: -7, top: '#1c2a52', hor: '#5d6a96', fog: '#4a5476', hs: '#5a6a9c', hg: '#22222c', hi: .45, sc: '#8aa0d8', si: .45, n: .92 },   // het blauwe uur
  { e: -2, top: '#3a4766', hor: '#b98273', fog: '#8a7470', hs: '#8a7f98', hg: '#3a2e28', hi: .55, sc: '#ff9a68', si: .7, n: .75 },
  { e: 4, top: '#6c7ea0', hor: '#e8ae86', fog: '#d4ab8e', hs: '#c2b0b0', hg: '#6a5444', hi: 1.0, sc: '#ffae70', si: 1.9, n: .3 },
  { e: 14, top: '#8aa2bc', hor: '#efd3ae', fog: '#e2cdb0', hs: '#d8ccbc', hg: '#8a725c', hi: 1.35, sc: '#ffd6a4', si: 2.5, n: 0 },
  { e: 45, top: '#93adc5', hor: '#ece2d0', fog: '#e4dccb', hs: '#e2e4e4', hg: '#9a8670', hi: 1.5, sc: '#fff4e2', si: 2.7, n: 0 },
];
const tmpA = new THREE.Color(), tmpB = new THREE.Color();
const lerpC = (a, b, t) => tmpA.set(a).lerp(tmpB.set(b), t).clone();
const KOEL = new THREE.Color('#9fb7d8');
const ZON6 = { z: ['#ffdcb4', '#e6edf6', '#fff7ea', '#fff0d4', '#ffe2ae', '#fff0d8'].map(c => new THREE.Color(c)), h: ['#e6d8c4', '#c4ced8', '#dde9e2', '#e4e6d6', '#eadcc0', '#eadfca'].map(c => new THREE.Color(c)), a: new THREE.Color(), b: new THREE.Color(), hc: null };
let MIST = 0, BANK = 0, TOPY = 40, SHADOW_DIRTY = true, NIGHT = 0, MOON = { ph: 0, up: false, lit: 0 };
function applyTime() {
  // de zon volgt het seizoen: hoog en lang in de zomer, laag en kort in de winter
  const SD = SDcur || SEASON_DATA[state.season], h0 = 12 - SD.day / 2, h = state.hour, az = (h - h0) / SD.day * Math.PI, el = Math.sin(Math.PI * (h - h0) / SD.day) * SD.el * Math.PI / 180;
  const elDeg = el * 180 / Math.PI;
  let a = KEYS[0], b = KEYS[0], t = 0;
  if (elDeg >= KEYS[KEYS.length - 1].e) { a = b = KEYS[KEYS.length - 1]; } else if (elDeg > KEYS[0].e) { for (let k = 0; k < KEYS.length - 1; k++) if (elDeg >= KEYS[k].e && elDeg < KEYS[k + 1].e) { a = KEYS[k]; b = KEYS[k + 1]; t = (elDeg - a.e) / (b.e - a.e); } }
  const L = (p) => lerpC(a[p], b[p], t), N = (p) => a[p] + (b[p] - a[p]) * t;
  const night = N('n'); NIGHT = night;
  const dir = elDeg > -3 ? new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.max(.06, Math.sin(el)), Math.cos(el) * Math.sin(az)) : new THREE.Vector3(-.35, .8, .45);
  sun.userData.dir = dir.normalize(); sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, 900); SHADOW_DIRTY = true;   // de zon is verschoven: de schaduwkaart moet in hetzelfde beeld mee, anders flikkert het
  sun.color.copy(L('sc')).lerp(new THREE.Color(['#fff6e4', '#fff0cc', '#ffe6c8', '#e6eef8'][state.season]), .35 * (1 - night)); sun.intensity = N('si') * [1, 1.08, .95, .88][state.season]; sunBase = sun.intensity; sun.intensity = sunBase * dimmer();   // regen en wolken meteen meerekenen, anders licht het eiland even op
  { // de grondtoon van elk van de zes seizoenen, traag in elkaar overlopend: Zaaitijd zacht amber, Regentijd koel en grijs,
    // Bloeitijd helder en fris, Groeitijd warm en klaar, Oogsttijd goud, Droge tijd wit-heet en stoffig
    const f = (V.SEASON.zesF ?? 0) + 5.5, a = Math.floor(f) % 6, b = (a + 1) % 6, t = f - Math.floor(f), dg = 1 - night;
    ZON6.a.copy(ZON6.z[a]).lerp(ZON6.z[b], t); ZON6.b.copy(ZON6.h[a]).lerp(ZON6.h[b], t);
    sun.color.lerp(ZON6.a, .3 * dg); ZON6.hc = ZON6.b; }
  hemi.color.copy(L('hs')); hemi.groundColor.copy(L('hg')).lerp(new THREE.Color(['#7d8a5a', '#a08a62', '#8a7a5a', '#6f7d5e'][state.season]), .3); hemi.intensity = N('hi'); hemiBase = hemi.intensity; if (ZON6.hc) hemi.color.lerp(ZON6.hc, .3 * (1 - night));
  { // diepte: het hemellicht in de schaduw koeler en zwakker, de zon iets sterker; warm licht tegenover koele schaduw geeft reliëf
    const dp = V.U.uDiepte.value * (1 - night); if (dp > 0) { hemi.color.lerp(KOEL, .35 * dp); hemiBase = hemi.intensity *= 1 - .33 * dp; sunBase *= 1 + .16 * dp; sun.intensity = sunBase * dimmer(); } }
  const fog = L('fog').lerp(new THREE.Color(SD.fog), .45 * (1 - night)); scene.fog.color.copy(fog);
  V.U.uSunDir.value.copy(dir); V.U.uBounce.value.copy(L('sc')).multiplyScalar(N('si') * .09).multiply(new THREE.Color('#d8bf98')); BOUNCE0.copy(V.U.uBounce.value); V.U.uSkyTop.value.copy(L('top')).lerp(L('hor'), .25); V.U.uSunHaze.value.copy(L('sc'));
  sky.material.uniforms.uTop.value.copy(L('top')); sky.material.uniforms.uHor.value.copy(L('hor')); sky.material.uniforms.uSun.value.copy(dir); sky.material.uniforms.uSunCol.value.copy(L('sc')); sky.material.uniforms.uNight.value = night;
  { // de maan: een cyclus van 29,5 dagen; ze komt elke dag ongeveer 50 minuten later op, dus staat ze 'fase × 24 uur' achter de zon
    const day = ((state.yt ?? (state.season + .5)) * 91.3) + state.hour / 24, ph = ((day / 29.53) % 1 + 1) % 1, mh = state.hour - ph * 24.8;
    const mm = (((mh - 6) % 24) + 24) % 24, maz = mm / 12 * Math.PI, mel = Math.sin(Math.PI * mm / 12) * 58 * Math.PI / 180;
    sky.material.uniforms.uMoon.value.set(Math.cos(mel) * Math.cos(maz), Math.sin(mel), Math.cos(mel) * Math.sin(maz)).normalize(); sky.material.uniforms.uPhase.value = ph;
    MOON = { ph, up: mel > 0, lit: .5 - .5 * Math.cos(2 * Math.PI * ph) };
    if (night > .5 && MOON.up) hemi.intensity *= .85 + .35 * MOON.lit, hemiBase = hemi.intensity; }
  if (glow) glow.material.uniforms.uNight.value = Math.min(1, night * 1.3);
  if (lanterns) { lanterns.mat.uniforms.uNight.value = Math.min(1, night * 1.4); lanterns.mat.uniforms.uScale.value = renderer.domElement.height * .9; }
  if (mist) mist.userData.mat.color.copy(fog.clone().lerp(new THREE.Color('#ffffff'), .25));
  if (sea) { const u = sea.material.uniforms; u.uFogCol.value.copy(fog); u.uHor.value.copy(L('hor')); u.uNight.value = night; }
  if (riversRef) { const u = riversRef.mat.uniforms; u.uFogCol.value.copy(fog); u.uHor.value.copy(L('hor')); u.uNight.value = night; riversRef.smat.uniforms.uNight.value = night; }
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60 / 5) * 5;
  $('o-tijd').textContent = `${WX.ZES[V.SEASON.zes ?? 5]} · ${MAAND[Math.floor(V.SEASON.mo ?? 7)]} · ${String(hh).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')} · ${night > .8 ? 'nacht' : night > .2 ? 'schemer' : elDeg < 16 ? (h < 12 ? 'ochtend' : 'avondlicht') : 'dag'}`;
  if (night > .5) { const p = MOON.ph; $('o-tijd').textContent += ' · ' + (p < .04 || p > .96 ? 'nieuwe maan' : p < .21 ? 'wassende sikkel' : p < .29 ? 'eerste kwartier' : p < .46 ? 'wassende maan' : p < .54 ? 'volle maan' : p < .71 ? 'afnemende maan' : p < .79 ? 'laatste kwartier' : 'afnemende sikkel') + (MOON.up ? '' : ' (onder)'); }
}
/* ---------- seizoen ---------- */
const SEASON_DATA = [
  // lente: het land is groen, de beddingen lopen nog, bloementapijten, zwaluwen terug, klare lucht
  { droog: 0, grass: '#93a85c', bloomL: 1, bloomZ: 0, fall: 0, bare: 0, wet: .06, flowers: 1, crop: '#8fa862', cover: .95, greenUp: .75, leaf: [.95, 1.05, .9], flow: 1.25, bed: .55, el: 60, day: 13.2, haze: .8, fog: '#dfe0d4', mist: .6, rain: 0 },
  // zomer: goudgeel en stoffig, het water op zijn laagst, hitte-waas, cicaden
  { droog: .6, grass: '#d9c085', bloomL: 0, bloomZ: 1, fall: 0, bare: 0, wet: 0, flowers: .0, crop: '#dcc48a', cover: .8, greenUp: 0, leaf: [1.02, .97, .86], flow: .55, bed: 0, el: 72, day: 14.6, haze: 1.45, fog: '#e8d6b4', mist: .15, rain: 0 },
  // herfst: eerste regens, groen schiet op tussen het verdorde, populieren en platanen kleuren, er wordt geploegd
  { droog: .3, grass: '#bea779', bloomL: 0, bloomZ: 0, fall: 1, bare: 0, wet: .1, flowers: .18, crop: '#a9805e', cover: .05, greenUp: .4, leaf: [1, .98, .9], flow: .85, bed: .25, el: 46, day: 11.3, haze: 1, fog: '#ddd2c0', mist: 1.2, rain: .25 },
  // winter: groen en nat, sneeuw op de toppen, kale bomen, volle beken, lage zon en koele lucht
  { droog: 0, grass: '#7f9a58', bloomL: 0, bloomZ: 0, fall: .3, bare: .85, wet: .3, flowers: .08, crop: '#8aa465', cover: .45, greenUp: 1, leaf: [.9, .96, .95], flow: 1.35, bed: 1, el: 30, day: 9.9, haze: .65, fog: '#cdd3d4', mist: 1.5, rain: .5 },
];
// het jaar als doorlopende waarde: 0 lente, 1 zomer, 2 herfst, 3 winter (midden van elk seizoen); maand = (4 + 3·jaar) mod 12
const MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
function blendSeason(yt) {
  const a = SEASON_DATA[Math.floor(yt) % 4], b = SEASON_DATA[(Math.floor(yt) + 1) % 4], f = yt - Math.floor(yt), o = {};
  for (const k in a) { const x = a[k], y = b[k]; o[k] = typeof x === 'number' ? x + (y - x) * f : Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * f) : typeof x === 'string' && x[0] === '#' ? '#' + new THREE.Color(x).lerp(new THREE.Color(y), f).getHexString() : x; }
  return o;
}
let SDcur = null;
function applySeason() {
  if (state.yt === undefined || Math.round(state.yt) % 4 !== state.season && !state.year) state.yt = state.season;
  const s = blendSeason(state.yt); SDcur = s; V.SEASON.i = state.season; V.SEASON.mo = (4 + state.yt * 3) % 12; V.SEASON.zesF = WX.zesFrac(V.SEASON.mo); V.SEASON.zes = WX.zesVan(V.SEASON.mo);
  V.U.uGrass.value.set(s.grass); if (W && W.karakter) { const r = W.karakter.regen; V.U.uGrass.value.lerp(new THREE.Color(r < 1 ? '#CDB98A' : '#8FA266'), Math.min(.55, Math.abs(1 - r) * .9)); V.U.uGreenUp.value = (V.U.uGreenUp.value || 0) * Math.min(1.4, r); } V.U.uBloomL.value = s.bloomL; V.U.uBloomZ.value = s.bloomZ; V.U.uFall.value = s.fall; V.U.uBare.value = s.bare; V.U.uWet.value = s.wet + RAIN * .35; V.U.uCrop.value.set(s.crop); V.U.uCropCover.value = s.cover;
  dorpsboom?.seizoen?.();
  if (trees) V.fenologie(trees, V.SEASON.mo, s);
  { const b = V.bodemBloei(V.SEASON.mo); V.U.uBloeiA.value.set(b[0], b[1], b[2], b[3]); V.U.uBloeiB.value.set(b[4], b[5], b[6], b[7]); }   // bodembloei volgt de maand   // plantenkalender: elke soort op haar eigen moment in bloei, blad en herfstkleur
  V.U.uFlowers.value = 1 - (s.droog || 0) * .3;   // wanneer: de plantenkalender (uBloeiA/B); droogte maakt de bloei wat schraler V.U.uGreenUp.value = s.greenUp; V.U.uLeaf.value.set(...s.leaf); riverWater(s);   // buien en natte beddingen meerekenen: anders springen ze om de kwartseconde terug
  V.U.uSnow.value = 999;   // sneeuw komt nu uit het weer (weer.js), per cel
  DROOG0 = (s.droog || 0) * Math.max(.5, Math.min(1.5, 1.6 - .6 * (W?.karakter?.regen ?? 1)));   // droge eilanden barsten eerder
  if (LS && !EXTERN) weerNaarDag(dagVanJaar());
  props.forEach(m => { if (m.userData.kind === 'bloem') m.userData.season = Math.max(...V.U.uBloeiA.value.toArray(), ...V.U.uBloeiB.value.toArray()) > .01; });   // bloemen groeien en verwelken in de shader
  document.querySelectorAll('#seasons button').forEach((b, k) => b.setAttribute('aria-pressed', k === state.season)); if ($('jaar')) { $('jaar').setAttribute('aria-pressed', !!state.year); $('jaar').textContent = state.year ? 'Het jaar loopt' : 'Laat het jaar lopen'; }
  applyTime();
}
function applyGen() {
  V.U.uGen.value = state.gen;
  $('o-gen').textContent = `jaar ${Math.round(800 + state.gen * 25)}`;
  $('gen').value = state.gen;
}

/* ---------- camera: naar een plek ---------- */
let fly = null;
function viewFor(kind) {
  const c = new THREE.Vector3(W.W * CELL / 2, 0, W.H * CELL * .43);
  const at = i => new THREE.Vector3(W.cx(i), terr.top[i], W.cz(i));
  if ((kind === 'start' || kind === 'fort') && !W.fort) { const l = W.landing >= 0 ? W.landing : 0; return { target: kind === 'start' ? c : at(l), dist: kind === 'start' ? 520 : 90, pitch: .7, yaw: 1.25 }; }
  if ((kind === 'dorp' || kind === 'straat') && !W.villages.length) return viewFor('kust');
  if (kind === 'start' || kind === 'fort') { const p = at(W.fort.top); return { target: p, dist: kind === 'start' ? 240 : 95, pitch: kind === 'start' ? .5 : .45, yaw: kind === 'start' ? 1.25 : 1.9 }; }
  if (kind === 'ver') return { target: c, dist: 900, pitch: .95, yaw: -1.57 };
  if (kind === 'dorp') { villageIx = (villageIx + 1) % W.villages.length; return { target: at(W.villages[villageIx].well), dist: 58, pitch: .62, yaw: 1.1 + villageIx * .35 }; }
  if (kind === 'rivier') { const rs = []; for (let i = 0; i < W.N; i++) if (W.kind[i] === K.RIVIER && W.zone[i] > .05) rs.push(i); const i = rs[Math.floor(rs.length * (.3 + Math.random() * .4))] ?? 0; return { target: at(i), dist: 45, pitch: .4, yaw: Math.random() * 6 }; }
  if (kind === 'straat') { const v = W.villages[Math.max(0, villageIx)], pl = W.plazas.find(p => p.village === v.id); const c = pl.cells[pl.cells.length - 1]; return { target: at(pl.well), dist: 9, pitch: .14, yaw: Math.atan2(W.cz(c) - W.cz(pl.well), W.cx(c) - W.cx(pl.well)) }; }
  if (kind === 'kust') { let best = 0; for (let i = 0; i < W.N; i++) if (W.kind[i] === K.STRAND) { best = i; if (Math.random() < .02) break; } return { target: at(best), dist: 120, pitch: .4, yaw: -1.57 }; }
}
let villageIx = -1;
function goto(kind, instant) {
  const v = viewFor(kind); if (!v) return;
  const to = v.target.clone().add(new THREE.Vector3(Math.cos(v.yaw) * Math.cos(v.pitch) * v.dist, Math.sin(v.pitch) * v.dist, Math.sin(v.yaw) * Math.cos(v.pitch) * v.dist));
  if (instant) { controls.target.copy(v.target); camera.position.copy(to); controls.update(); return; }
  fly = { t: 0, dur: 2.2, p0: camera.position.clone(), t0: controls.target.clone(), p1: to, t1: v.target };
}
let tour = null;
function startTour() {
  const stops = ['fort', 'dorp', 'rivier', 'dorp', 'kust', 'dorp', 'fort', 'ver'];
  tour = { k: 0, wait: 0, stops }; goto(stops[0]);
  $('tour').setAttribute('aria-pressed', 'true');
}
function stopTour() { tour = null; $('tour').setAttribute('aria-pressed', 'false'); }
renderer.domElement.addEventListener('pointerdown', () => { fly = null; if (tour) stopTour(); });
addEventListener('wheel', () => { fly = null; if (tour) stopTour(); }, { passive: true });

/* ---------- klikken: wat is dit? ---------- */
const ray = new THREE.Raycaster(); let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now()]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || performance.now() - down[2] > 450 || !W) return;
  const m = new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(m, camera);
  const gr = grondRaak(ray.ray), h0 = ray.intersectObjects(picks, true)[0], hit = h0 && (!gr || h0.distance < gr.afstand) ? h0 : null; if (!hit && !gr) return;
  const tag = hit ? hit.object.geometry.userData.tag?.[hit.faceIndex] : gr.cel;
  let info;
  if (!hit) info = describe(W, gr.cel); else
  if (hit.object.userData.pick === 'person') info = describePerson(W, people.personAt(hit.instanceId));
  else if (hit.object.userData.pick === 'house') info = describe(W, W.houses[tag].rooms[0].cell, true);
  else if (hit.object.userData.pick === 'fort') info = describe(W, W.fort.top);
  else info = describe(W, tag);
  if (!info?.title) return;
  { const pk = hit?.object.userData.pick, cel = pk === 'house' ? W.houses[tag].rooms[0].cell : pk === 'fort' ? W.fort.top : pk === 'person' ? null : tag;   // tik op de grond: geen object
    if (cel != null) info = { ...info, lines: [...info.lines, ...weerRegels(cel)] }; }
  $('info-t').textContent = info.title; $('info-s').textContent = info.sub || ''; $('info-s').hidden = !info.sub;
  $('info-l').replaceChildren(...info.lines.filter(Boolean).map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
  $('info').hidden = false;
});
$('info-x').addEventListener('click', () => { $('info').hidden = true; });

/* ---------- bediening ---------- */
const bind = (id, fn) => { const el = $(id); el.addEventListener('input', () => { fn(+el.value); save(); }); };
bind('tijd', v => { state.hour = v / 10; applyTime(); });
bind('muziek', v => { state.muziek = v; $('o-muziek').textContent = v + ' %'; audio?.muziekVolume(v / 60); });
bind('haze', v => { state.haze = v; $('o-haze').textContent = v + ' %'; });
bind('detail', v => { state.detail = v; V.U.uDetail.value = 100 / v; $('o-detail').textContent = v + ' %'; });
bind('gen', v => { state.gen = v; playing = false; $('play').textContent = 'Speel af'; applyGen(); });
$('seasons').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.season = +b.dataset.s; state.yt = state.season; applySeason(); save(); });
$('dag').addEventListener('click', () => volgendeDagKnop());
$('toon').addEventListener('click', e => { const b = e.target.closest('button'); if (b && WD) toonWeer(b.dataset.w); });
$('weer').addEventListener('click', () => { const r = $('weer').querySelector('.r3'); if (!r.hidden && r.dataset.uitleg) { const u = $('weer').querySelector('.r4'); u.hidden = !u.hidden; u.textContent = r.dataset.uitleg; } });
$('jaar').addEventListener('click', () => { state.year = !state.year; $('jaar').setAttribute('aria-pressed', !!state.year); $('jaar').textContent = state.year ? 'Het jaar loopt' : 'Laat het jaar lopen'; save(); });
document.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { stopTour(); goto(b.dataset.g); }));
$('tour').addEventListener('click', () => tour ? stopTour() : startTour());
$('seed').addEventListener('click', () => { state.seed = (state.seed % 97) + 1; build(state.seed); save(); });
let playing = false;
$('play').addEventListener('click', () => { playing = !playing; if (playing && state.gen >= 16) state.gen = 0; $('play').textContent = playing ? 'Pauze' : 'Speel af'; });
$('gear').addEventListener('click', () => { const p = $('panel'); p.hidden = !p.hidden; $('gear').setAttribute('aria-expanded', String(!p.hidden)); });
if (mobile) { $('panel').hidden = true; $('gear').setAttribute('aria-expanded', 'false'); }
// geluid aan of uit (de eerste keer maakt het de audio; moet in een tik of klik gebeuren, zo wil de browser het)
async function geluid(aan) {
  if (aan === undefined) aan = !(audio && audio.ac.state === 'running');
  if (aan) {
    if (!audio) { try { audio = createAudio(); await audio.resume(); audio.hello(); audio.muziekVolume((state.muziek ?? 60) / 60); } catch { $('snd').textContent = 'Geen geluid'; return false; } }
    else { await audio.resume(); }
    $('snd').setAttribute('aria-pressed', 'true'); $('snd').textContent = 'Geluid uit'; return true;
  }
  if (audio) await audio.suspend(); $('snd').setAttribute('aria-pressed', 'false'); $('snd').textContent = 'Geluid aan'; return false;
}
$('snd').addEventListener('click', () => geluid());
// volledig scherm: waar de browser het toelaat (Safari op de iPhone laat het niet toe voor een gewone pagina: dan via 'Zet op beginscherm')
{ const el = document.documentElement, kan = el.requestFullscreen || el.webkitRequestFullscreen, vol = () => document.fullscreenElement || document.webkitFullscreenElement;
  $('vol')?.addEventListener('click', async () => {
    try { if (vol()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else if (kan) await kan.call(el, { navigationUI: 'hide' }); else throw 0; }
    catch { $('info-t').textContent = 'Volledig scherm'; $('info-s').textContent = 'Deze browser laat geen volledig scherm toe. Op de iPhone: deel → Zet op beginscherm, en open de wereld van daar.'; $('info-l').innerHTML = ''; $('info').hidden = false; }
  });
  const zet = () => { if ($('vol')) $('vol').textContent = vol() ? '⤡' : '⛶'; };
  document.addEventListener('fullscreenchange', zet); document.addEventListener('webkitfullscreenchange', zet); }
const keys = new Set();
addEventListener('keydown', e => { if (e.target.closest('input,button')) return; keys.add(e.key.toLowerCase()); });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
function heightAtTarget() { if (!W) return 0; const tg = controls.target; let best = 0, bd = 1e9; const cx = Math.round(tg.x / 3), cz = Math.round(tg.z / 2.6); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const r = cz + dy, c = cx + dx; if (r < 0 || c < 0 || r >= W.H || c >= W.W) continue; const i = r * W.W + c, d = (W.cx(i) - tg.x) ** 2 + (W.cz(i) - tg.z) ** 2; if (d < bd) { bd = d; best = W.zone[i]; } } return best; }
function save() { hot?.snapshot?.(() => ({ ...state })); }


/* ---------- het weer (weer.js): een dag per twaalfde seizoen, het land reageert ---------- */
let KL = null, LS = null, WD = null, VERLOOP = null, EXTERN = false, EROS = null, JR = 0, JTS = null;
// regen en zware bewolking: de zon verdwijnt (geen schaduw meer), het licht komt van de hele hemel (diffuus)
const dimmer = () => 1 - Math.max(Math.min(1, RAIN * 1.4) * .95, VERLOOP ? Math.max(0, VERLOOP.wolk - .35) / .65 * .85 : 0);
// de spellaag op de grond: R verkeer (W.verkeer, vertrapt gras), G nat rond levende bronnen en hun beek, B vers werk (W.vers, ingreep.jaar)
/* ---------- uitsnede (proefscène): een representatief stuk eiland, als een maquette met doorsnede ----------
   o = { soort: 'dorp' | 'akkers' | 'kust' | 'kliffen' | 'rivier' | 'bos', breed (cellen, 56), diep (cellen, 48), cel (optioneel: het midden) } */
let UITS = null, DROOG0 = 0, OVR = {}; const BOUNCE0 = new THREE.Color();
const binnen = (x, z) => { const [a, b, c, d] = UITS.box; return x >= a && x <= b && z >= c && z <= d; };
function kiesUitsnede(W, o) {
  const B = o.breed || 56, D = o.diep || 48, hb = B >> 1, hd = D >> 1, { W: CW, H: CH, N } = W;
  const f = (i, s) => { const k = W.kind[i];
    if (s === 'dorp') return (k === K.HUIS ? 3 : 0) + (k === K.PLEIN ? 3 : 0) + (k === K.AKKER || k === K.TUIN ? 1 : 0) + (k === K.STRAND ? .3 : 0) + (k === K.ZEE ? -.15 : 0);
    if (s === 'akkers') return (k === K.AKKER ? 2 : 0) + (k === K.WEIDE || k === K.BOOMGAARD ? 1 : 0) + (k === K.HUIS ? .6 : 0) + (k === K.ZEE ? -.5 : 0);
    if (s === 'kust') return (k === K.STRAND ? 2.5 : 0) + (k === K.ZEE ? .35 : 0) + (k === K.HUIS ? .6 : 0) + (W.karst?.[i] ? .8 : 0);
    if (s === 'kliffen') return (W.kloof?.[i] ? 3 : 0) + (W.cliff?.[i] ? 1.2 : 0) + (k === K.ZEE ? .25 : 0) + (W.fall?.[i] ? 4 : 0);
    if (s === 'rivier') return (k === K.RIVIER ? 2 : 0) + (k === K.AKKER ? .6 : 0) + (k === K.HUIS ? .5 : 0) + (k === K.ZEE ? -.6 : 0) + (W.fall?.[i] ? 2 : 0);
    if (s === 'bouwgrond') { if (k !== K.NAT && k !== K.WEIDE) return k === K.ZEE ? -.4 : -.2; const d = Math.max(...W.nb[i].map(j => Math.abs(W.lev[j] - W.lev[i]))); return d === 0 ? 1.4 : d === 1 ? .7 : 0; }   // proefdorp: ruim, zacht glooiend land
    if (s === 'bos') return (W.maquis?.[i] || 0) * 2 + (k === K.ZEE ? -1 : 0) + (k === K.NAT ? .2 : 0);
    return 0; };
  const s = o.soort || 'dorp', P = new Float32Array((CW + 1) * (CH + 1));   // somtabel: elk venster in één keer opgeteld
  for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) P[(r + 1) * (CW + 1) + c + 1] = f(r * CW + c, s) + P[r * (CW + 1) + c + 1] + P[(r + 1) * (CW + 1) + c] - P[r * (CW + 1) + c];
  const som = (r0, c0, r1, c1) => P[r1 * (CW + 1) + c1] - P[r0 * (CW + 1) + c1] - P[r1 * (CW + 1) + c0] + P[r0 * (CW + 1) + c0];
  let best = o.cel ?? (s === 'burcht' && W.fort ? W.fort.top : -1), bs = -Infinity;
  if (best < 0) for (let r = hd; r < CH - hd; r += 2) for (let c = hb; c < CW - hb; c += 2) { const i = r * CW + c; if (W.kind[i] === K.ZEE) continue;
    const v = som(r - hd, c - hb, r + hd, c + hb) + som(r - (hd >> 1), c - (hb >> 1), r + (hd >> 1), c + (hb >> 1)) * .8; if (v > bs) { bs = v; best = i; } }
  const x = W.cx(best), z = W.cz(best), hx = B * CELL / 2, hz = D * CELL * Math.sqrt(3) / 4, box = [x - hx, x + hx, z - hz, z + hz];
  const inn = new Uint8Array(N), tegels = new Set();
  for (let i = 0; i < N; i++) { const cx = W.cx(i), cz = W.cz(i); if (cx > box[0] - CELL * 1.5 && cx < box[1] + CELL * 1.5 && cz > box[2] - CELL * 1.5 && cz < box[3] + CELL * 1.5) { inn[i] = 1; tegels.add(V.tegelVan(W, i)); } }
  return { soort: s, cel: best, box, in: inn, tegels };
}
// vaste waarden die het seizoen, het weer en de tijd overschrijven (proefscène); null of weg = de wereld beslist
function forceer() { const o = OVR, U = V.U; if (!o || !W) return;
  const zet = (k, u) => { if (o[k] != null) U[u].value = o[k]; };
  zet('droog', 'uDroog'); zet('nat', 'uWet'); zet('groen', 'uGreenUp'); zet('bloemen', 'uFlowers'); zet('herfst', 'uFall'); zet('kaal', 'uBare'); zet('gewas', 'uCropCover');
  zet('wolk', 'uCloud'); zet('wind', 'uWind'); zet('ao', 'uAOStr'); U.uOuder.value = (o.ouder ?? 0) + JR / 25;   /* de jaren van tijd.naar verweren de muren mee */ zet('beken', 'uZomerDroog'); zet('bloeiL', 'uBloomL');
  if (trees && (o.herfst != null || o.kaal != null || o.bloeiL != null)) V.fenologie(trees, null, null, o);   // de proefschuiven gaan voor op de plantenkalender
  if (o.sneeuw != null) U.uSnow.value = o.sneeuw > .01 ? TOPY * (1.05 - o.sneeuw) : 999;
  if (o.zon != null) sun.intensity *= o.zon; if (o.hemel != null) hemi.intensity *= o.hemel;
  if (o.kaats != null) U.uBounce.value.copy(BOUNCE0).multiplyScalar(o.kaats);
}
// wat niet door de eigen shaders loopt (figuren, dieren, rook, lichtjes): de gewone snijvlakken van three.js
const KLEMVLAK = [new THREE.Plane(), new THREE.Plane(), new THREE.Plane(), new THREE.Plane()];
function klemAlles() { const [a, b, c, d] = UITS.box; KLEMVLAK[0].set(new THREE.Vector3(1, 0, 0), -a); KLEMVLAK[1].set(new THREE.Vector3(-1, 0, 0), b); KLEMVLAK[2].set(new THREE.Vector3(0, 0, 1), -c); KLEMVLAK[3].set(new THREE.Vector3(0, 0, -1), d);
  renderer.localClippingEnabled = true;
  world.traverse(o => { if (!o.material || o.userData.kind === 'doorsnede') return; for (const m of [].concat(o.material)) if (m.clippingPlanes !== KLEMVLAK && !m.isShaderMaterial) { m.clippingPlanes = KLEMVLAK; m.clipShadows = true; m.needsUpdate = true; } }); }
const hashT = k => (Math.imul(k + 1, 2654435761) >>> 0) / 4294967296;
function bomenOpnieuw() { for (const m of trees) world.remove(m); trees = V.buildTrees(W, terr); world.add(...trees); trees.update(camera, true); SHADOW_DIRTY = true; }
function dichtheid(f) { if (!W.bomenVol) W.bomenVol = W.trees; const vol = W.bomenVol; W.trees = f >= .999 ? vol : vol.filter((t, k) => hashT(k) < f); W.dicht = f; bomenOpnieuw(); return W.trees.length; }
function volBomen() { if (W.bomenVol) { W.trees = W.bomenVol; delete W.bomenVol; } }
function afstandTot(kinds, max) { const d = new Uint8Array(W.N).fill(255); let fr = []; for (let i = 0; i < W.N; i++) if (kinds.has(W.kind[i]) && (!W.uitsnede || W.uitsnede[i])) { d[i] = 0; fr.push(i); }
  for (let k = 1; k <= max && fr.length; k++) { const nx = []; for (const c of fr) for (const j of W.nb[c]) if (d[j] > k) { d[j] = k; nx.push(j); } fr = nx; } return d; }
// kappen rond de bewoning: wat binnen 'straal' cellen van huis, erf, plein of akker staat (behalve het kleine kruid) gaat om; de groei meldt de stronken
function kapRond(straal = 6) { volBomen(); const d = afstandTot(new Set([K.HUIS, K.HOF, K.PLEIN, K.AKKER, K.TUIN, K.DORS]), straal), weg = new Set();
  for (const t of W.trees) { if (KLEIN.has(t.type)) continue; const i = V.heightAt(W, terr, t.x, t.z).i; if (i >= 0 && d[i] <= straal) { weg.add(t); groei?.meld('vel', t); } }
  W.trees = W.trees.filter(t => !weg.has(t)); if (W.dicht != null && W.dicht < .999) dichtheid(W.dicht); else bomenOpnieuw(); return weg.size; }
function groeiJaren(n = 1, o = {}) { if (!groei) return null; volBomen(); const t0 = performance.now(); let r = null; for (let k = 0; k < n; k++) r = groei.jaar(o);
  if (W.dicht != null && W.dicht < .999) dichtheid(W.dicht); else bomenOpnieuw(); return { ...r, ms: +(performance.now() - t0).toFixed(0), bomen: W.trees.length }; }
/* ---------- de lange termijn: jaren laten verstrijken (proefscène; het spel kan het ook gebruiken) ----------
   tijd.verder(o)   één jaar: het jaartype (nat, normaal, droog, droogte) komt uit het weer van het eiland en verschilt van jaar tot jaar;
                    de planten groeien naar dat jaar (groei.jaar), kale hellingen spoelen af (erosie), vers werk verweert (ingreep.jaar)
   tijd.naar(j, o)  tot jaar j (enkel vooruit; terug kan alleen door het eiland opnieuw te bouwen). o.begrazing: Float32Array N 0..1
   tijd.jaar, tijd.type(j) → 'nat' | 'normaal' | 'droog' | 'droogte'. Het weer van elke dag volgt het jaar (weerJaar). */
function jaarTypeVan(j) { if (!KL) return 'normaal'; if (!JTS) JTS = [WX.jaarType(KL, W.seed, -1)]; while (JTS.length <= j + 1) JTS.push(WX.jaarType(KL, W.seed, JTS.length - 1, JTS[JTS.length - 1])); return JTS[j + 1]; }
function erosieJaar(regen, graas) {
  const N = W.N; if (!W.erosie) { W.erosie = new Float32Array(N); W.afzet = new Float32Array(N); }
  const E = W.erosie, A = W.afzet, dek = new Float32Array(N);
  for (const t of W.trees) { if (t.dood === 2) continue; const i = V.heightAt(W, terr, t.x, t.z).i; if (i >= 0) dek[i] += (KLEIN.has(t.type) ? .12 : .45) * Math.min(1.4, t.s) * (t.dood ? .4 : 1); }
  const rf = Math.pow(regen, 1.6);
  for (let i = 0; i < N; i++) {
    const k = W.kind[i]; if (k === K.ZEE || k === K.ROTS || k === K.HUIS || k === K.HOF || k === K.PLEIN || k === K.RIVIER || k === K.BEDDING || k === K.STRAND) continue;
    let st = 0, laag = -1, lv = W.lev[i]; for (const j of W.nb[i]) { const d = W.lev[i] - W.lev[j]; if (d > st) st = d; if (W.lev[j] < lv) { lv = W.lev[j]; laag = j; } }
    const kruid = k === K.AKKER ? (W.crop[i] === 1 ? .35 : .05) : k === K.PAD ? 0 : k === K.TERRAS ? .9 : k === K.NAT && W.zone[i] > .82 ? .3 : .72;   // gras, kruiden en phryganakussens houden de grond ook vast
    const druk = Math.min(1, (graas ? graas[i] : 0) + (W.graze?.[i] ? .3 : 0) + (W.verkeer ? W.verkeer[i] * .7 : 0) + (W.vers ? W.vers[i] * .6 : 0));
    const kaal = Math.max(0, 1 - Math.min(1, dek[i]) * .85 - kruid * (1 - druk * .7));
    const kk = Math.max(0, (kaal - .35) / .65), r = .06 * rf * Math.min(1, st / 2) * (.01 + kk * kk) * (1 + druk) * (k === K.TERRAS ? .1 : 1);   // pas echt kaal land spoelt af
    E[i] = Math.max(0, Math.min(1, E[i] + r - (kaal < .35 ? .012 : 0)));
    if (laag >= 0 && r > 0) A[laag] = Math.min(1, A[laag] + r * .8); A[i] = Math.max(0, A[i] - .006);
  }
  erosTex();
}
function erosTex() { if (!EROS || !W.erosie) return; const d = EROS.image.data; for (let i = 0; i < W.N; i++) { d[i * 4] = Math.round(Math.min(1, W.erosie[i] * 1.6) * 255); d[i * 4 + 1] = Math.round(Math.min(1, W.afzet[i] * 1.6) * 255); } EROS.needsUpdate = true; V.U.uErosOn.value = 1; }
function weerJaar(j) { if (!WD || EXTERN) return; const doel = dagVanJaar(); WD.jaar = doel === 0 ? j - 1 : j; WD.jt = jaarTypeVan(WD.jaar); WD.d = (doel + 47) % 48; WD.dagen = null; weerNaarDag(doel); }
function jaarVerder(o = {}) { JR++; const jt = jaarTypeVan(JR), regen = WX.JAARTYPE.regen[jt] ?? 1; groei?.jaar({ regen, begrazing: o.begrazing }); if (W.uitsnede) W.trees = W.trees.filter(t => { const c = V.heightAt(W, terr, t.x, t.z).i; return c >= 0 && W.uitsnede[c]; });   /* proefscène: wat buiten de uitsnede opschiet, niet meenemen */ erosieJaar(regen, o.begrazing); ingrepen?.jaar(JR); return { jaar: JR, type: jt, regen }; }
function naarJaar(j, o = {}) { if (j <= JR) return { jaar: JR, terug: j < JR }; const t0 = performance.now(); volBomen(); let r; while (JR < j) r = jaarVerder(o);
  if (W.dicht != null && W.dicht < .999) dichtheid(W.dicht); else bomenOpnieuw(); applySeason(); weerJaar(JR); return { ...r, ms: Math.round(performance.now() - t0), bomen: W.trees.length }; }
const tijdAPI = { get jaar() { return JR; }, type: j => jaarTypeVan(j ?? JR), verder: o => naarJaar(JR + 1, o), naar: naarJaar };
// vertrapt gras rond de bewoning: sterkte 0..1, het sterkst op paden en pleinen, uitlopend over 4 cellen
function verkeerRond(sterk) { const d = afstandTot(new Set([K.HUIS, K.HOF, K.PLEIN, K.PAD, K.DORS]), 4), a = new Float32Array(W.N);
  for (let i = 0; i < W.N; i++) if (d[i] <= 4) { const k = W.kind[i]; a[i] = Math.min(1, sterk * (k === K.PAD || k === K.PLEIN ? 1.1 : 1 - d[i] / 4.5)); }
  W.verkeer = a; W.verkeerV = (W.verkeerV || 0) + 1; spelTex(); }
function spelTex() {
  if (!SPEL || !W) return; const d = SPEL.image.data, N = W.N, vk = W.verkeer;
  const vs = W.vers; for (let i = 0; i < N; i++) { d[i * 4] = vk ? Math.max(0, Math.min(255, vk[i] * 255)) : 0; d[i * 4 + 1] = 0; d[i * 4 + 2] = vs ? Math.max(0, Math.min(255, vs[i] * 255)) : 0; }
  const droog = new Set(W.drySprings || []);
  for (const sp of W.springs || []) { if (droog.has(sp)) continue; d[sp * 4 + 1] = 255;
    for (const j of W.nb[sp]) d[j * 4 + 1] = Math.max(d[j * 4 + 1], 170);
    let c = W.down[sp]; for (let k = 0; k < 5 && c >= 0; k++) { d[c * 4 + 1] = Math.max(d[c * 4 + 1], 200 - k * 30); for (const j of W.nb[c]) d[j * 4 + 1] = Math.max(d[j * 4 + 1], 110 - k * 18); c = W.down[c]; } }
  if (W.barst) for (let i = 0; i < N; i++) d[i * 4 + 3] = Math.round(W.barst[i] * 255);
  SPEL.needsUpdate = true; verkeerV = W.verkeerV || 0;
}
function riverWater(s) {   // rivieren zwellen bij hoogwater, droge beddingen lopen na zware regen of smeltwater
  const hw = LS ? LS.hoogwater : 0, bd = LS ? LS.beddingen : 0;
  V.U.uFlowMul.value = s.flow + BEDWET * .5 + hw * 1.6;
  V.U.uBedWater.value = Math.min(1, (LS ? s.bed * .35 + bd : s.bed) + BEDWET * .6);
  // klein water valt droog in de zomer (en half in de vroege herfst); regen en smeltwater vullen het weer
  V.U.uZomerDroog.value = Math.max(0, Math.min(1, 1 - s.bed * 2.2 - bd * 2 - BEDWET * 1.5 - hw));
}
// state.yt loopt van 0 tot 4; elk seizoen ligt rond zijn getal (winter = 3 ± .5). Dag 0..47 in het jaar.
function dagVanJaar() { const f = ((state.yt ?? state.season) + .5) % 4; return Math.min(47, Math.floor(f * 12)); }
function weerStart() {
  KL = WX.klimaat(W); LS = WX.landState(W); V.makeWeerTex(W);
  WD = { jaar: -1, d: -1, jt: 'normaal', dagen: null, dag: null, som: null, mud: new Float32Array(W.N), pending: [] };
  WD.jt = WX.jaarType(KL, W.seed, -1);
  const t0 = performance.now(); while (!(WD.jaar === 0 && WD.d === 47)) volgendeDag(true);   // een jaar inlopen: grondwater, vocht, sneeuw op de toppen
  weerNaarDag(dagVanJaar()); window.__weerMs = Math.round(performance.now() - t0);
}
function weerNaarDag(doel) { let n = 0; while (WD.d !== doel && n++ < 60) volgendeDag(n < 47 && WD.d !== doel - 1); weerTex(); weerKaart(); }
function volgendeDag(stil) {
  WD.d++; if (WD.d >= 48) { WD.d = 0; WD.jaar++; WD.jt = WX.jaarType(KL, W.seed, WD.jaar, WD.jt); }
  const s = Math.floor(WD.d / 12), nr = WD.d % 12;
  if (nr === 0 || !WD.dagen || WD.dagen[0].seizoen !== s) WD.dagen = WX.seizoenDagen(KL, W.seed, WD.jaar, s, WD.jt, WD.dag);
  let dag = WD.dagen[nr];
  if (WD.pending.length) { dag = { ...dag, ...WD.pending.shift(), dag: nr }; WD.dagen[nr] = dag; }
  WD.dag = dag; WX.stap(LS, dag, KL);
  for (let i = 0; i < W.N; i++) WD.mud[i] = Math.max(WD.mud[i] * .72, LS.water[i]);
  if (nr === 11) WD.som = WX.seizoenSom(LS, KL, s);
  if (!stil) { SHADOW_DIRTY = true; }
}
function weerTex() {
  const t = V.U.uWeer.value; if (!t) return; const d = t.image.data;
  for (let i = 0; i < W.N; i++) { const o = i * 4;
    d[o] = Math.min(255, LS.sneeuw[i] * 1.2 * 255); d[o + 1] = LS.water[i] * 255; d[o + 2] = Math.min(255, WD.mud[i] * 1.2 * 255);
    d[o + 3] = Math.max(0, Math.min(255, (.5 + (LS.vocht[i] - .45) * .9 + LS.slib[i] * .35) * 255)); }
  t.needsUpdate = true;
}
// een weer laten zien (knoppen): de volgende dagen worden zo, daarna gaat de wereld een dag verder
const TONEN = {
  storm: s => [{ type: 'storm', naam: 'storm', regen: 42, wind: { richting: 225, kracht: .95, bft: 10 } }, { type: 'wind', naam: 'harde wind', regen: 0, wind: { richting: 300, kracht: .7, bft: 8 } }],
  stortregen: s => [{ type: 'stortregen', naam: 'stortregen', regen: 70, wind: { richting: 210, kracht: .55, bft: 6 } }],
  onweer: s => [{ type: 'onweer', naam: 'onweer', regen: 35, wind: { richting: 240, kracht: .5, bft: 5 } }],
  koudegolf: s => { const t = KL.kustT[s] - 9, sg = Math.max(0, (t - 1.5) / (14 * KL.koud)); return [{ type: 'sneeuw', naam: 'sneeuw', regen: 20, temp: t, sneeuwgrens: +sg.toFixed(2), vorst: true, wind: { richting: 10, kracht: .5, bft: 5 } }, { type: 'sneeuw', naam: 'sneeuw', regen: 16, temp: t - 1, sneeuwgrens: +Math.max(0, sg - .07).toFixed(2), vorst: true, wind: { richting: 350, kracht: .4, bft: 4 } }, { type: 'vorst', naam: 'vorst', regen: 0, temp: t, sneeuwgrens: +sg.toFixed(2), vorst: true, wind: { richting: 20, kracht: .2, bft: 2 } }]; },
  hitte: s => [{ type: 'hitte', naam: 'hitte', regen: 0, temp: KL.kustT[s] + 9, sneeuwgrens: 1.2, vorst: false, wind: { richting: 170, kracht: .35, bft: 4 } }],
  mist: s => [{ type: 'mist', naam: 'mist in de dalen', regen: .2, mist: 1, wind: { richting: 200, kracht: .05, bft: 0 } }],
};
function volgendeDagKnop() { state.yt = ((state.yt ?? state.season) + 1 / 12) % 4; state.season = Math.round(state.yt) % 4; applySeason(); save(); }
function toonWeer(k) { const s = Math.floor(((WD.d + 1) % 48) / 12), lijst = TONEN[k](s); WD.pending = lijst.map(o => { const temp = o.temp ?? +(KL.kustT[s] + WX.T_DAG[o.type]).toFixed(1); return { tekens: [], mist: 0, vorst: temp < 3, ...o, temp, sneeuwgrens: o.sneeuwgrens ?? +Math.max(0, Math.min(1.2, (temp - 1.5) / (14 * KL.koud))).toFixed(2), seizoen: s }; }); volgendeDagKnop(); }
const RICHTING = ['noorden', 'noordoosten', 'oosten', 'zuidoosten', 'zuiden', 'zuidwesten', 'westen', 'noordwesten'];
function sneeuwgrensTekst(sg, s) { return sg >= 1 ? 'geen sneeuw' : sg > .75 ? 'sneeuw alleen op de top' : sg > .45 ? 'sneeuw tot halfweg de berg' : sg > .2 ? 'sneeuw tot in de lage dalen' : 'sneeuw tot bijna aan de kust'; }
function weerKaart() {
  const el = $('weer'); if (!el || !WD?.dag || !el.querySelector('b')) return; const d = WD.dag, s = Math.floor(WD.d / 12);
  const kop = `${WX.ZES[V.SEASON.zes ?? 0]}, ${MAAND[Math.floor(V.SEASON.mo ?? 0)]}${WD.jt !== 'normaal' ? ` · een ${WD.jt === 'nat' ? 'nat' : WD.jt === 'droog' ? 'droog' : 'erg droog'} jaar` : ''}`;
  const regel = `${d.naam[0].toUpperCase() + d.naam.slice(1)} · ${Math.round(d.temp)} °C aan de kust · wind ${d.wind.bft} Bft uit het ${RICHTING[Math.round(d.wind.richting / 45) % 8]}${d.regen >= 1 ? ` · ${Math.round(d.regen)} mm` : ''}`;
  const lopen = LS.bronnen.filter(b => b.loopt).length, land = [];
  if (d.sneeuwgrens < 1 && (s === 3 || s === 0 || d.type === 'sneeuw')) land.push(sneeuwgrensTekst(d.sneeuwgrens, s));
  if (LS.hoogwater > .25) land.push('de rivieren treden buiten hun oevers'); else if (LS.hoogwater > .02) land.push('de rivieren staan hoog');
  if (LS.beddingen > .35) land.push('de droge beddingen lopen');
  land.push(`${lopen} van ${LS.bronnen.length} bronnen lopen`);
  land.push(`grondwater ${LS.grondwater > .7 ? 'hoog' : LS.grondwater > .4 ? 'gewoon' : LS.grondwater > .2 ? 'laag' : 'erg laag'}`);
  el.querySelector('b').textContent = kop; el.querySelector('.r1').textContent = regel; el.querySelector('.r2').textContent = land.join(' · ');
  const tk = d.tekens && d.tekens[0], r3 = el.querySelector('.r3');
  r3.hidden = !tk; if (tk) { r3.textContent = `Vanavond: ${tk.teken.toLowerCase()}.`; r3.title = tk.betekent; r3.dataset.uitleg = tk.betekent; }
}
// wat het weer met één plek doet (bij klikken)
function weerRegels(i) {
  if (!LS || i == null || i < 0) return [];
  const out = [], sn = LS.sneeuw[i], k = LS.keren[i], v = LS.vocht[i];
  if (sn > .02) out.push(`Sneeuw: ongeveer ${Math.round(sn * 50)} cm${LS.vi[i] > .35 ? ', opgewaaid in het dal' : ''}.`);
  else if (LS.geruimd[i] && WD.dag.type === 'sneeuw') out.push('De bewoners hebben dit pad sneeuwvrij gemaakt.');
  if (LS.water[i] > .2) out.push('Hier staat nu water: de rivier is buiten haar oevers getreden.');
  if (k > 0) out.push(`Overstroomd: ${k} keer sinds het begin. Het water brengt vruchtbaar slib op de akkers, maar wie hier bouwt, krijgt natte voeten.`);
  else if (LS.boven[i] < .6 && W.kind[i] !== K.RIVIER && W.kind[i] !== K.BEDDING) out.push('Laag naast het water: bij zware regen kan het hier onderlopen.');
  if (W.kind[i] !== K.RIVIER && W.kind[i] !== K.BEDDING && W.kind[i] !== K.ZEE) out.push(v > .7 ? 'De bodem is nat.' : v > .4 ? 'De bodem houdt vocht vast.' : v > .2 ? 'De bodem droogt uit.' : 'De bodem is kurkdroog.');
  if (LS.vi[i] > .45) out.push('Een ingesneden dal: hier blijft de grond langer vochtig, en hier hoopt de sneeuw zich op.');
  return out;
}
// muziek: gebeurtenissen uit de kroniek en uit het spel (eco.js levert {naam, sterkte, cel}) worden zachte cues
function kroniekCue(c) { const t = (c.title + ' ' + c.text).toLowerCase(); const n = /aardbeving/.test(t) ? 'aardbeving' : /droogte|droog/.test(t) ? 'droogte' : /honger|misoogst/.test(t) ? 'honger' : /overstro|vloed|hoog water/.test(t) ? 'overstroming' : /markt|karavaan|handel/.test(t) ? 'feest' : null; if (n) audio?.cue(n, { sterkte: .7 }); }
window.__muziek = { cue: (naam, o = {}) => audio?.cue(naam, { ...o, plaats: o.plaats || (o.cel != null && W ? [W.cx(o.cel), W.cz(o.cel)] : null) }), stemming: o => audio?.stemming(o), get log() { return audio?.muziek.M.log; } };
window.__U = V.U; window.__weer = { get KL() { return KL; }, get LS() { return LS; }, get WD() { return WD; }, toon: k => toonWeer(k), volgende: () => volgendeDagKnop(), WX };

/* ---------- lus ---------- */
const clock = new THREE.Clock(); let audioT = 0;
const v3 = new THREE.Vector3();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
  V.U.uTime.value = t;
  if (!W || !window.__ready) { renderer.render(scene, camera); return; }
  if (state.stilstand) { state.hour = (state.hour + dt * 24 / (opts.dagDuur || 240)) % 24; tijdT -= dt; if (tijdT <= 0) { tijdT = .25; applyTime(); } }
  if (playing) { const g0 = state.gen; state.gen = Math.min(16, state.gen + dt * .7); applyGen();
    // de kroniek: wat er gebeurde en wat de bewoners bouwden
    for (const c of W.chronicleSorted || []) if (c.gen > g0 && c.gen <= state.gen) { $('kr-t').textContent = c.title; $('kr-l').textContent = `${c.text} ${c.fix}`; $('kroniek').hidden = false; lastChron = t; kroniekCue(c); } if (state.gen >= 16) { playing = false; $('play').textContent = 'Speel af'; } }
  if (fly) {
    fly.t += dt / fly.dur; const e = fly.t >= 1 ? 1 : .5 - .5 * Math.cos(Math.PI * fly.t);
    camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e);
    // een lichte boog bij lange vluchten
    camera.position.y += Math.sin(Math.PI * e) * fly.p0.distanceTo(fly.p1) * .18;
    if (fly.t >= 1) fly = null;
  } else if (tour) {
    tour.wait += dt;
    // rustig rond het doel draaien
    const off = camera.position.clone().sub(controls.target); off.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * .06); camera.position.copy(controls.target).add(off);
    if (tour.wait > 9) { tour.wait = 0; tour.k = (tour.k + 1) % tour.stops.length; goto(tour.stops[tour.k]); }
  }
  // toetsen: WASD of pijlen om te zwerven, Q/E draaien
  if (keys.size) {
    const dist = camera.position.distanceTo(controls.target), sp = dt * Math.max(8, dist * .8);
    const fw = new THREE.Vector3().subVectors(controls.target, camera.position).setY(0).normalize(), rt = new THREE.Vector3(-fw.z, 0, fw.x);
    const mv = new THREE.Vector3();
    if (keys.has('w') || keys.has('arrowup')) mv.add(fw); if (keys.has('s') || keys.has('arrowdown')) mv.sub(fw);
    if (keys.has('d') || keys.has('arrowright')) mv.add(rt); if (keys.has('a') || keys.has('arrowleft')) mv.sub(rt);
    mv.multiplyScalar(sp); camera.position.add(mv); controls.target.add(mv);
    if (keys.has('q') || keys.has('e')) { const off = camera.position.clone().sub(controls.target); off.applyAxisAngle(new THREE.Vector3(0, 1, 0), (keys.has('q') ? 1 : -1) * dt * 1.2); camera.position.copy(controls.target).add(off); }
  }
  // doel blijft binnen de wereld en volgt de grond; camera nooit onder de grond
  const tg = controls.target; tg.x = Math.max(-40, Math.min(W.W * CELL + 40, tg.x)); tg.z = Math.max(-40, Math.min(W.H * CELL * .87 + 40, tg.z));
  const gy = V.heightAt(W, terr, tg.x, tg.z).y; if (!fly) tg.y += (gy - tg.y) * Math.min(1, dt * 4);
  controls.update();
  if (lastChron < 99 && t - lastChron > 7) { $('kroniek').hidden = true; lastChron = 99; }
  if (trees && trees.update) trees.update(camera);
  if (people) { const near = camera.position.distanceTo(controls.target) < 420; people.update(near ? state.hour : -1, t, near ? state.gen : 0, { mo: V.SEASON.mo, cam: camera.position.distanceTo(controls.target) < 90 ? [controls.target.x, controls.target.z] : null, doel: [controls.target.x, controls.target.z, camera.position.distanceTo(controls.target)], dt }); if (lanterns) lanterns.update(near ? W.people : [], NIGHT); }
  const cg = V.heightAt(W, terr, camera.position.x, camera.position.z).y; if (camera.position.y < cg + 1.6) camera.position.y = cg + 1.6;
  const dist = camera.position.distanceTo(tg);
  camera.near = Math.max(.15, Math.min(6, dist * .012)); camera.far = 12000; camera.updateProjectionMatrix();
  // nevel schaalt mee met de afstand: dichtbij zie je de stofnevel in de verte, van ver zie je het hele land
  const SDf = SDcur || SEASON_DATA[state.season], hz = SDf.haze * (1 + RAIN * 1.8 + (VERLOOP ? VERLOOP.mist * 2.6 : 0) + BANK * 1.2);
  scene.fog.density = (state.haze / 100) * 2.2 * hz / (dist * 1.1 + 520);
  V.U.uAP.value = (.4 + state.haze / 60) * hz / (dist * 2.2 + 650);
  // buien: in de herfst en de winter trekken ze af en aan over het land
  const VL = WD && WD.dag ? WX.dagVerloop(WD.dag, state.hour) : null; VERLOOP = VL;
  { const want = window.__rainForce ?? (VL ? VL.regen : 0);
    RAIN += (want - RAIN) * (window.__snap ? 1 : Math.min(1, dt * (window.__rainForce != null ? 50 : .25))); V.U.uRain.value = RAIN; V.U.uWet.value = SDf.wet + RAIN * .35;
    // na een bui gaan de droge beddingen even lopen, daarna zakt het water weer weg
    BEDWET = Math.max(0, Math.min(1, BEDWET + (RAIN * .12 - .012) * dt)); riverWater(SDf);
    // grondmist: bij mistweer in de dalen; in lente, herfst en winter ook 's ochtends vroeg, tot de zon ze wegbrandt; wat in de regen
    { const hr = state.hour, ochtend = Math.max(0, 1 - Math.abs(hr - 6.8) / 2.6) * (SDf.mist || 0) * (state.season === 1 ? .25 : 1);
      const weer = VL ? VL.mist : 0, want = Math.min(1, weer * (hr > 10 && hr < 17 ? .6 : 1) + ochtend * .8 + RAIN * .3 + (window.__mistForce || 0));
      MIST += (want - MIST) * Math.min(1, window.__snap ? 1 : dt * .3);
      V.U.uMist.value = MIST; V.U.uMistTop.value = 3 + MIST * 11 + Math.max(0, hr - 7) * (weer > .5 ? .3 : 1.6);
      // mistbank: bij echt mistweer (niet de ochtendmist in de dalen) een dikke laag tot ongeveer halverwege het eiland
      const bankWil = Math.min(1, Math.max(weer, window.__mistForce || 0)); BANK += (bankWil - BANK) * Math.min(1, window.__snap ? 1 : dt * .2);
      V.U.uMistBank.value = BANK > .05 ? TOPY * (.18 + .34 * Math.min(1, BANK * 1.3)) * (hr > 11 && hr < 16 ? .8 : 1) : 0;
      V.U.uMistCol.value.copy(scene.fog.color).lerp(new THREE.Color(NIGHT > .5 ? '#6f7680' : '#e9e8e3'), .55 + .3 * BANK); }
    // onweer: in de nazomer en de herfst, als het hard regent; bliksem en daarna de donder
    const stormy = VL ? VL.onweer && RAIN > .3 : false;
    if (stormy && t > nextBolt) { FLASH = 1; audio?.thunder?.(1.5 + Math.random() * 4); nextBolt = t + 6 + Math.random() * 14; }
    FLASH = Math.max(0, FLASH - dt * 5); hemi.intensity = hemiBase * (1 + (1 - dimmer()) * .7) + FLASH * (Math.random() < .5 ? 2.5 : .8);
    if (rainFx) { const u = rainFx.mat.uniforms; u.uCam.value.copy(tg); rainFx.mesh.visible = RAIN > .02;
      // sneeuw valt alleen boven de sneeuwgrens: lager regent het
      const flake = VL && VL.sneeuwt && heightAtTarget() > WD.dag.sneeuwgrens - .06 ? 1 : 0; u.uFlake.value += (flake - u.uFlake.value) * (window.__snap ? 1 : Math.min(1, dt * 2));
      const r = (WD?.dag?.wind.richting ?? 300) * Math.PI / 180, k = .08 + (VL ? VL.wind : .2) * .45; u.uWindV.value.set(-Math.sin(r) * k, Math.cos(r) * k); }
    // wind: bomen buigen mee, de zee wordt wild
    const wk = VL ? VL.wind : .25; V.U.uWind.value += (.7 + wk * wk * 3.2 - V.U.uWind.value) * (window.__snap ? 1 : Math.min(1, dt));
    const st = WD?.dag ? (WD.dag.type === 'storm' ? .55 + wk * .45 : Math.max(0, wk - .55) * 1.3) : 0; V.U.uStorm.value += (st - V.U.uStorm.value) * (window.__snap ? 1 : Math.min(1, dt * .5));
    const fr = WD?.dag?.vorst ? (state.hour < 7 || state.hour > 20 ? 1 : Math.max(0, 1 - (state.hour - 7) / 3.5)) : 0; V.U.uFrost.value = fr;
    sun.intensity = sunBase * dimmer();
    // droogte: het seizoen (laat in de zomer het droogst), hitte maakt het erger, regen en natte beddingen maken de grond weer zacht
    V.U.uDroog.value = Math.max(0, Math.min(1, DROOG0 + (WD?.dag?.type === 'hitte' ? .25 : 0) - RAIN * .6 - BEDWET * .3)); }
  if (UITS && frameN % 60 === 0) klemAlles();
  if (UITS) { const [a, b, c, d] = UITS.box; controls.target.x = Math.max(a, Math.min(b, controls.target.x)); controls.target.z = Math.max(c, Math.min(d, controls.target.z)); }
  // schaduw volgt het gezichtsveld
  // in sprongen van 25 %: een vloeiend meegroeiend schaduwvlak laat bij elk zoomen de schaduwranden kruipen en flikkeren
  const s = Math.min(520, 28 * 1.25 ** Math.max(0, Math.ceil(Math.log(dist * .8 / 28) / Math.log(1.25)))), sc = sun.shadow.camera, texel = 2 * s / sun.shadow.mapSize.x;
  sun.target.position.set(Math.round(tg.x / texel) * texel, tg.y, Math.round(tg.z / texel) * texel);
  sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir || v3.set(0, 1, 0), 900);
  if (sc.right !== s) { sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s; sc.near = 300; sc.far = 1600; sc.updateProjectionMatrix(); sun.shadow.normalBias = .02 + s * .0025; }
  // klein detail: brokken ver weg niet tekenen
  for (const m of props) { const c = m.userData.center; const d = Math.hypot(c.x - camera.position.x, c.z - camera.position.z) - 20; m.visible = d < m.userData.fadeFar && m.userData.season !== false; }
  if (versiering?.lijst.length && (versierT -= dt) < 0) { versierT = 2; const k = versierSleutel(); if (k !== versierSl) { versierSl = k; versiering.opnieuw(); SHADOW_DIRTY = true; } }
  V.fenoStap(trees, dt);   // plantenkalender: kleuren verlopen traag, geen sprongen per dag
  herds.update(dt, t, V.SEASON.mo ?? 7);
  if (seasonal) seasonal.update(V.SEASON.mo ?? 7, t, state.hour);
  if (glow) glow.material.uniforms.uHour.value = state.hour;
  // het jaar loopt: drie minuten voor een heel jaar
  if (state.ytDoel != null && !state.year) { const d = ((state.ytDoel - state.yt) % 4 + 6) % 4 - 2;   // de jaartijd schuift traag naar de nieuwe dag
    if (Math.abs(d) < .002) { state.yt = state.ytDoel; state.ytDoel = null; } else state.yt = ((state.yt + d * (1 - Math.exp(-Math.min(dt, .2) / 1.5))) % 4 + 4) % 4;
    state.season = Math.round(state.yt) % 4; seasonT -= dt; if (seasonT <= 0 || state.ytDoel == null) { seasonT = .25; applySeason(); } }
  if (state.year) { state.yt = (state.yt + dt / 45) % 4; state.season = Math.round(state.yt) % 4; seasonT -= dt; if (seasonT <= 0) { seasonT = .25; applySeason(); } }
  if (LS && WD && !EXTERN && dagVanJaar() !== WD.d) weerNaarDag(dagVanJaar());
  if (wheels) wheels.update(dt);
  if (lopers) lopers.update(dt, t);
  if (schipB) schipB.update(dt, t);
  if (plaatsen) plaatsen.update(dt, t);
  if (seizM) seizM.update(dt, t);
  if (ingrepen) ingrepen.update(dt, t);
  if (SPEL && W && (W.verkeerV || 0) !== verkeerV) spelTex();
  if (spook) { const a = .34 + .14 * Math.sin(t * 3); spook.traverse(m => { if (m.material && m.material.opacity !== undefined && m.isMesh) m.material.opacity = a; }); }
  opts.opFrame?.(dt, t);
  if (fauna?.vogels) { vogelT -= dt; if (vogelT <= 0) { vogelT = 3; vogelsBijwerken(); } }
  if (fauna) fauna.update(dt, t, state.hour, camera.position);
  if (motes) { const u = motes.material.uniforms; u.uCam.value.copy(camera.position); u.uAmt.value = (1 - NIGHT) * Math.max(0, 1 - dist / 90) * .9; u.uScale.value = renderer.domElement.height * .9; }
  V.U.uCloud.value = (1 - NIGHT) * Math.min(1.4, (VERLOOP ? VERLOOP.wolk * 1.25 : .6) + RAIN * .3);
  if (sealife) sealife.update(dt, t, state.hour);
  if (sea) { sea.material.uniforms.uFogDen.value = scene.fog.density;
    // de zee volgt het weer van de dag: de golven lopen met de wind mee, hoogte uit windkracht en storm
    const r = (WD?.dag?.wind?.richting ?? 300) * Math.PI / 180, wk = VERLOOP ? VERLOOP.wind : (WD?.dag?.wind?.kracht ?? .3), Z = V.ZEE, f = window.__snap ? 1 : Math.min(1, .005);
    const tx = -Math.sin(r), tz = Math.cos(r); Z.dx += (tx - Z.dx) * f; Z.dz += (tz - Z.dz) * f; const l = Math.hypot(Z.dx, Z.dz) || 1; Z.dx /= l; Z.dz /= l;
    Z.s += (wk - Z.s) * f; Z.storm = V.U.uStorm.value; sea.userData.volg?.(camera.position); }
  if (riversRef) { const u = riversRef.mat.uniforms; u.uFogDen.value = scene.fog.density; riversRef.smat.uniforms.uScale.value = renderer.domElement.height * .9; }
  if (mist) { const vis = Math.min(1, (NIGHT > .2 ? .7 : .25 + .4 * Math.max(0, 1 - Math.abs(state.hour - 7.5) / 2.5)) * state.haze / 60 * (SDcur || SEASON_DATA[state.season]).mist + RAIN * .3 + (VERLOOP ? VERLOOP.mist * .9 : 0)); mist.children.forEach(m => { m.position.y = m.userData.y0 + Math.max(0, state.hour - 7) * 3.5; }); mist.userData.mat.opacity = vis * Math.min(1, .45 + dist / 120); mist.children.forEach((m, k) => { m.position.x += Math.sin(t * .05 + m.userData.drift) * dt * .6; }); }
  audioT -= dt;
  if (audio && audioT <= 0) {
    audioT = .2;
    let wd = 1e9, flow = .3; for (const [x, z, v] of riverPts) { const d = (x - tg.x) ** 2 + (z - tg.z) ** 2; if (d < wd) { wd = d; flow = v; } }
    let hd = 1e9, goat = 0; for (const h of W.herds) { const x = h._cx ?? W.cx(h.home), z = h._cz ?? W.cz(h.home), d = (x - tg.x) ** 2 + (z - tg.z) ** 2; if (d < hd) { hd = d; goat = h.kind === 'geit' ? 1 : 0; } }
    const md = pts => { let m = 1e9; for (const [x, z] of pts) { const d = (x - tg.x) ** 2 + (z - tg.z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
    const near = Math.max(0, Math.min(1, 1 - (dist - 25) / 320)), cl = (d, r) => Math.max(0, 1 - d / r);
    const work = (state.hour > 7 && state.hour < 12.5) || (state.hour > 15 && state.hour < 18.5);
    let cd = 1e9; if (people) for (const p of W.people) if (p.caravan && p._doing === 'loop' && p._pos) cd = Math.min(cd, Math.hypot(p._pos[0] - tg.x, p._pos[2] - tg.z));
    const dv = md(sndPts.village);
    const hi = heightAtTarget(), place = { stad: cl(md(sndPts.town), 110), dorp: cl(dv, 90) * .8, zee: Math.max(cl(md(sndPts.sea), 120), 0), berg: Math.max(0, Math.min(1, (hi - .5) * 3)), fort: cl(md(sndPts.fort), 120) };
    audio.update({ near, work: work ? 1 : 0, goat, place, uur: state.hour, seizoen: state.season, zes: V.SEASON.zes, zesF: V.SEASON.zesF, weer: WD?.dag?.type, cam: [tg.x, tg.z],
      village: Math.max(cl(dv, 70) * cl(dist, 260), cl(dv, 320) * .35 * (1 - near)),
      smithy: cl(md(sndPts.smithy), 45) * cl(dist, 180), quarry: cl(md(sndPts.quarry), 60) * cl(dist, 220),
      chapel: cl(md(sndPts.chapel), 260), sea: Math.max(cl(md(sndPts.sea), 140), cl(md(sndPts.sea), 600) * .35),
      caravan: cl(cd, 40) * cl(dist, 150), gulls: W.landing >= 0 ? cl(Math.hypot(W.cx(W.landing) - tg.x, W.cz(W.landing) - tg.z), 120) * cl(dist, 300) : 0, wind: Math.min(1, Math.max(dist / 500 + (camera.position.y - cg) / 300, VERLOOP ? VERLOOP.wind ** 1.5 : 0)), water: Math.max(0, 1 - Math.sqrt(wd) / 50) * Math.max(0, 1 - dist / 260), flow: Math.min(1, flow), fall: Math.max(cl(md(sndPts.fall), 80), cl(md(sndPts.fall), 260) * .3) * cl(dist, 320), night: NIGHT, day: 1 - NIGHT, summer: state.season === 1 ? 1 : state.season === 0 ? .5 : .2, rain: RAIN * Math.max(.3, 1 - dist / 400), cicada: state.season === 1 && state.hour > 9 && state.hour < 19.5 ? Math.max(0, 1 - dist / 260) * (1 - cl(dv, 40) * .7) : 0, frogs: state.season === 0 && (state.hour > 19 || state.hour < 5) ? Math.max(0, 1 - Math.sqrt(wd) / 60) * Math.max(0, 1 - dist / 200) : 0, herds: Math.max(0, 1 - Math.sqrt(hd) / 55) * Math.max(0, 1 - dist / 220) * .8, height: dist });
  }
  $('hudy').textContent = `jaar ${Math.round(800 + state.gen * 25)} · zicht ${Math.round(dist)} m`;
  // schaduwkaart niet elke beeldbuis opnieuw: bij stilstand om de drie beelden (bewegende mensen en vlaggen: 20 keer per seconde),
  // bij elke merkbare beweging van camera of zon meteen. Scheelt bijna de helft van het tekenwerk, zonder zichtbaar verschil.
  frameN++;
  const moved = Math.abs(sun.target.position.x - lastSh.x) + Math.abs(sun.target.position.z - lastSh.z) + Math.abs(dist - lastSh.d) * .2 > texel * 2 || lastSh.h !== state.hour || lastSh.g !== state.gen;
  if (moved || SHADOW_DIRTY || frameN % 3 === 0) { SHADOW_DIRTY = false; renderer.shadowMap.needsUpdate = true; lastSh.x = sun.target.position.x; lastSh.z = sun.target.position.z; lastSh.d = dist; lastSh.h = state.hour; lastSh.g = state.gen; }
  // vangnet: zakt de beeldsnelheid lang onder 45 per seconde, dan iets minder pixels; komt ze terug, dan weer scherp
  ftAvg = ftAvg * .97 + dt * .03;
  if (++prCheck > 120) { prCheck = 0; const pr = renderer.getPixelRatio(), max = Math.min(devicePixelRatio, zwak ? 1.5 : 2);
    if (ftAvg > 1 / 42 && pr > 1) { renderer.setPixelRatio(Math.max(1, pr - .25)); resize(); }
    else if (ftAvg > 1 / 26 && pr <= 1 && !zwak && t > 20 && !/[?&]vast=1/.test(location.search)) { zwak = true; beeldTechniek({ gloed: 0, bundels: 0 }); V.zetBoomDetail(.7); console.info('beeld: zwak toestel, gloed en lichtbundels uit'); } else if (ftAvg < 1 / 56 && pr < max) { renderer.setPixelRatio(Math.min(max, pr + .25)); resize(); } }
  forceer();
  oplaadStap();
  if (composer) { renderer.info.autoReset = false; renderer.info.reset(); composer.render(); } else { renderer.info.autoReset = true; renderer.render(scene, camera); }   // tellers over de hele keten, niet enkel de laatste stap
}
let frameN = 0, ftAvg = 1 / 60, prCheck = 0; const lastSh = { x: 0, z: 0, d: 0, h: -1, g: -1 };
requestAnimationFrame(frame);

// test- en bijsturingshaken
window.__set = o => { Object.assign(state, o); if ('hour' in o) { $('tijd').value = state.hour * 10; applyTime(); } if ('season' in o) applySeason(); if ('gen' in o) applyGen(); if ('detail' in o) V.U.uDetail.value = 100 / state.detail; };
window.__go = (k, instant = true) => goto(k, instant);
window.__naar = (cel, afstand = 40, yaw = null, pitch = .55) => { const p = new THREE.Vector3(...celXYZ(cel)); const y = yaw ?? Math.atan2(camera.position.z - controls.target.z, camera.position.x - controls.target.x); controls.target.copy(p); camera.position.copy(p.clone().add(new THREE.Vector3(Math.cos(y) * Math.cos(pitch) * afstand, Math.sin(pitch) * afstand, Math.sin(y) * Math.cos(pitch) * afstand))); controls.update(); };
window.__seed = s => { state.seed = s; return build(s); };
window.__maquis = () => { const z = W.maquisZones.slice().sort((a, b) => b.dicht - a.dicht)[0]; if (!z) return 0; const c = z.cells[Math.floor(z.cells.length / 2)]; __view(W.cx(c), W.cz(c), 90, .6, 1.2); return z.dicht; };
window.__lake = () => { const l = W.lakes[0]; if (!l) return 0; __view(W.cx(l.cell), W.cz(l.cell), 70, .55, 2.2); return l.cells.length; };
window.__moon = () => { const m = sky.material.uniforms.uMoon.value, h = Math.hypot(m.x, m.z); controls.target.set(camera.position.x + m.x / h * 60, camera.position.y - 10, camera.position.z + m.z / h * 60); controls.update(); return MOON; };
window.__view = (tx, tz, dist, pitch, yaw) => { const y = V.heightAt(W, terr, tx, tz).y; controls.target.set(tx, y, tz); camera.position.set(tx + Math.cos(yaw) * Math.cos(pitch) * dist, y + Math.sin(pitch) * dist, tz + Math.sin(yaw) * Math.cos(pitch) * dist); controls.update(); };
window.__meshStats = () => { const out = {}; world.traverse(o => { if (!o.geometry || !o.visible) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3, c = o.isInstancedMesh ? o.count : 1; const k = (o.userData.pick || o.userData.type || o.userData.kind || o.type) + (o.isInstancedMesh ? "I" : ""); out[k] = (out[k] || 0) + Math.round(n * c); }); return out; };
window.__info = () => ({ tris: renderer.info.render.triangles, calls: renderer.info.render.calls, W });

const boot = d => { Object.assign(state, d || {}); if (opts.seed != null) state.seed = opts.seed; $('tijd').value = state.hour * 10; $('haze').value = state.haze; $('o-haze').textContent = state.haze + ' %'; $('detail').value = state.detail; $('o-detail').textContent = state.detail + ' %'; V.U.uDetail.value = 100 / state.detail; const q = new URLSearchParams(location.search); if (q.get('seed')) state.seed = +q.get('seed'); build(state.seed); };
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
window.__tris = () => { const o = {}; scene.traverse(m => { if (!m.isMesh || !m.visible) return; const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); const k = m.userData.kind || m.userData.type || m.userData.pick || (m.isInstancedMesh ? 'inst' : 'mesh'); o[k] = (o[k] || 0) + Math.round(n); }); return o; };
// iOS zet het geluid stil als de pagina even weg was ('interrupted'): bij terugkeer weer aanzetten
document.addEventListener('visibilitychange', () => { if (!document.hidden && audio && $('snd').getAttribute('aria-pressed') === 'true' && audio.ac.state !== 'running') audio.resume(); });

/* ---------- nabewerking: gloed (bloom), randen gladden (SMAA) en licht in hoeken (GTAO) ----------
   Alles staat in één keten die enkel bestaat als er iets aan staat. Gloed: lichte delen (zon op witte kalk, lantaarns, vuur,
   zonlicht op het water) stralen zacht uit; berekend op halve resolutie. SMAA: een extra rand-gladder bovenop de MSAA van de
   kaart, vooral voor dunne lijnen (takken, touwen, gras). GTAO: zwaar, enkel op krachtige toestellen. */
if (zwak) V.zetBoomDetail(.7);   // gsm: volle boomvorm minder ver
const NABEW = { gloed: zwak ? 0 : .3, smaa: false, ao: false };
// lichtbundels in de nevel (8 tikken in de schaduwkaart per beeldpunt: op de gsm standaard uit) en doorschijnend blad (goedkoop, overal aan)
V.U.uSchMat.value = sun.shadow.matrix; V.U.uVolum.value = zwak ? 0 : .6; V.U.uTrans.value = .4;
let nabewBouw = 0;
async function bouwNabewerking() {
  const k = ++nabewBouw, aan = NABEW.gloed > 0 || NABEW.smaa || NABEW.ao;
  if (!aan) { composer?.dispose?.(); composer = null; return; }
  const [{ EffectComposer }, { RenderPass }, { GTAOPass }, { UnrealBloomPass }, { ShaderPass }, { CopyShader }, { SMAAPass }] = await Promise.all([
    import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'), import('three/addons/postprocessing/GTAOPass.js'),
    import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/ShaderPass.js'), import('three/addons/shaders/CopyShader.js'), import('three/addons/postprocessing/SMAAPass.js')]);
  if (k !== nabewBouw) return;
  const pr = renderer.getPixelRatio(), w = innerWidth, h = innerHeight;
  const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 });   // de keten verliest anders de MSAA van het scherm
  // de eigen shaders (zee, hemel, rook) schrijven schermkleuren; daarom rekent de keten in schermkleuren, net als zonder nabewerking:
  // de doelen gedragen zich als 'XR-doel' met sRGB, zodat three.js de omzetting doet zoals voor het scherm (anders wordt alles bleek)
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const c = new EffectComposer(renderer, rt); c.setPixelRatio(pr); c.setSize(w, h);
  for (const t of [c.renderTarget1, c.renderTarget2]) { t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; }
  c.addPass(new RenderPass(scene, camera));
  // vangnet: een ongeldige kleur (NaN, oneindig of negatief) uit één shader wordt in een float-doel door de gloed uitgesmeerd tot
  // zwarte vlekken die flikkeren bij elke camerabeweging; hier wordt elke beeldpunt eerst begrensd
  c.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); bool ok = c.r >= 0. && c.g >= 0. && c.b >= 0. && c.r < 1e4 && c.g < 1e4 && c.b < 1e4; gl_FragColor = vec4(ok ? min(c.rgb, vec3(4.)) : vec3(0.), 1.); }' }));
  if (NABEW.ao) { const ao = new GTAOPass(scene, camera, w, h); ao.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.4, thickness: 1.5, scale: 1, samples: 12 }); ao.blendIntensity = .8; c.addPass(ao); }
  if (NABEW.gloed > 0) { const b = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), NABEW.gloed * .55, .55, .8); c.addPass(b); c.gloed = b; }
  c.addPass(new ShaderPass(CopyShader));   // geen tweede kleuromzetting
  if (NABEW.smaa) c.addPass(new SMAAPass());
  composer?.dispose?.(); composer = c;
}
function beeldTechniek(o = {}) {   // { gloed 0..1, smaa, ao, bundels 0..1, blad 0..1 }: alleen sterktes wijzigen vraagt geen nieuwe keten
  if (o.diepte != null) { V.U.uDiepte.value = +o.diepte; applyTime(); } if (o.bundels != null) V.U.uVolum.value = +o.bundels; if (o.blad != null) V.U.uTrans.value = +o.blad; o = { ...o }; delete o.bundels; delete o.blad; delete o.diepte; if (!Object.keys(o).length) return { ...NABEW, bundels: V.U.uVolum.value, blad: V.U.uTrans.value, diepte: V.U.uDiepte.value };
  const oud = { ...NABEW }; Object.assign(NABEW, o);
  if (composer?.gloed && oud.gloed > 0 && NABEW.gloed > 0 && oud.smaa === NABEW.smaa && oud.ao === NABEW.ao) { composer.gloed.strength = NABEW.gloed * .55; return { ...NABEW }; }
  bouwNabewerking(); return { ...NABEW };
}
if (!opts.zonderNabewerking) bouwNabewerking();
$('ssao')?.addEventListener('click', () => {
  const on = $('ssao').getAttribute('aria-pressed') !== 'true';
  $('ssao').setAttribute('aria-pressed', String(on)); beeldTechniek({ ao: on });
});

/* ---------- de ingang voor het spel ---------- */
/* De wereld staat in tegels (16 × 16 cellen). herbouwCellen(lijst) tekent enkel de tegels rond de gewijzigde cellen opnieuw;
   zonder lijst zoekt ze zelf wat er veranderde sinds de vorige keer (soort, niveau, perceel, huizen, werken, bomen).
   herbouw(['velden']) doet hetzelfde; herbouw(['terrein']) tekent alles opnieuw. */
// na het opladen naar de grafische kaart is enkel 'position' en 'normal' nog nodig (aanwijzen met de muis); de rest mag uit het geheugen
/* tegels die (nog) niet in beeld kwamen, gaan nooit naar de grafische kaart en houden hun kopie in het werkgeheugen.
   Daarom: elke nieuwe tegel één keer tekenen in een doel van 1 × 1 pixel, een paar per beeld; daarna is de kopie weg. */
const OPLAAD = [], OPDOEL = new THREE.WebGLRenderTarget(1, 1), OPCAM = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
function oplaadStap() {
  if (!OPLAAD.length) return; const nu = renderer.shadowMap.needsUpdate, oudDoel = renderer.getRenderTarget(); renderer.shadowMap.needsUpdate = false;
  for (let k = 0; k < 16 && OPLAAD.length; k++) { const m = OPLAAD.shift(); if (!m.parent) continue; const fc = m.frustumCulled; m.frustumCulled = false; renderer.setRenderTarget(OPDOEL); renderer.render(m, OPCAM); m.frustumCulled = fc; }
  renderer.setRenderTarget(oudDoel); renderer.shadowMap.needsUpdate = nu;
}
function vrijNaUpload(g, alles) {   // alles: ook positie, normaal en index (het terrein: aanwijzen gaat via grondRaak, niet via de driehoeken)
  if (alles) { g.computeBoundingSphere(); g.computeBoundingBox(); if (g.index) g.index.onUpload(function () { this.array = null; }); g.userData.tag = null; }
  for (const [k, a] of Object.entries(g.attributes)) if (alles || (k !== 'position' && k !== 'normal')) a.onUpload(function () { this.array = null; }); return g; }
function tegelGroep(mat, pick, vrij) { const g = new THREE.Group(); g.userData = { mat, pick, vrij, tegels: new Map() }; return g; }
function zetTegels(groep, kaart, alleen = null) {
  const T = groep.userData.tegels;
  for (const [t, m] of T) if (!alleen || alleen.has(t)) { if (!kaart.has(t)) { groep.remove(m); m.geometry.dispose(); T.delete(t); } }
  for (const [t, g] of kaart) {
    const oud = T.get(t);
    vrijNaUpload(g, groep.userData.vrij);
    if (oud) { oud.geometry.dispose(); oud.geometry = g; OPLAAD.push(oud); continue; }
    const m = new THREE.Mesh(g, groep.userData.mat); m.castShadow = m.receiveShadow = true; m.userData.pick = groep.userData.pick; m.userData.tegel = t;
    groep.add(m); T.set(t, m); OPLAAD.push(m);
  }
}
let SNAP = null, TEGELCEL = null;
const sigHuis = h => h.rooms.map(r => r.cell + ':' + r.floors + ':' + (r.upGen || 0)).join(',') + '|' + (h.ruin || 0) + (h.stair || 0) + (h.roofRoom || 0) + (h.tower || 0) + (h.court ?? -1) + h.angle.toFixed(2);
function momentopname() {
  const A = k => W[k] ? W[k].slice() : null;
  return { kind: A('kind'), lev: A('lev'), leveled: A('leveled'), field: A('field'), owner: A('owner'), crop: A('crop'), gen: A('gen'), busy: A('busy'),
    huizen: W.houses.map(sigHuis), werken: W.works.map(o => o.type + ':' + o.cell + ':' + o.gen), bomen: W.trees.length, dorpen: (W.villages || []).length };
}
function verschil() {
  const S = SNAP, out = new Set(); if (!S) return { cellen: [], bomen: true };
  for (const k of ['kind', 'lev', 'leveled', 'field', 'owner', 'crop', 'gen', 'busy']) { const a = S[k], b = W[k]; if (!a || !b) continue; for (let i = 0; i < W.N; i++) if (a[i] !== b[i]) out.add(i); }
  const nh = Math.max(S.huizen.length, W.houses.length);
  for (let k = 0; k < nh; k++) { const h = W.houses[k]; if (h && S.huizen[k] === sigHuis(h)) continue; if (h) for (const r of h.rooms) out.add(r.cell); }
  const oudW = new Set(S.werken); for (const o of W.works) if (!oudW.has(o.type + ':' + o.cell + ':' + o.gen)) out.add(o.cell);
  const nuW = new Set(W.works.map(o => o.type + ':' + o.cell + ':' + o.gen)); for (const s of S.werken) if (!nuW.has(s)) out.add(+s.split(':')[1]);
  return { cellen: [...out], bomen: S.bomen !== W.trees.length };
}
function herbouwCellen(lijst = null, opt = {}) {
  const t0 = performance.now(), seed = state.seed, oud = SNAP, v = verschil();
  const cellen = lijst ? [...new Set([...lijst, ...v.cellen])] : v.cellen;
  const uit = { cellen: cellen.length, tegels: 0, paden: false, rivieren: false, bomen: false, ms: 0 };
  if (cellen.length) {
    const geraakt = V.terreinBijwerken(W, terr.data, cellen), tegels = new Set(geraakt.map(i => V.tegelVan(W, i))), kaart = new Map();
    for (const t of tegels) kaart.set(t, V.terreinTegel(W, terr.data, TEGELCEL.get(t)));
    zetTegels(MESH.t, kaart, tegels);
    zetTegels(MESH.wk, V.buildWorks(W, terr, V.zaadRng(seed * 7 + 2), tegels).tegels, tegels);
    zetTegels(MESH.h, V.buildHouses(W, terr, V.zaadRng(seed * 7 + 3), tegels).tegels, tegels);
    uit.tegels = tegels.size;
    // bewerkte grond (akker, tuin, gaard, erf, plein, pad, terras): de wilde kussens, pollen en losse stenen zijn geruimd; een weide houdt haar pollen en bloemen
    { const bew = cellen.filter(i => W.kind[i] !== K.NAT && W.kind[i] !== K.WEIDE && (!oud || oud.kind[i] === K.NAT || oud.kind[i] === K.WEIDE)); if (bew.length) ingrepen?.propsWeg(bew); }
    // paden en rivieren zijn doorlopende linten: enkel opnieuw als ze geraakt worden
    const isPad = (a, i) => a && a[i] === K.PAD, natW = k => k === K.RIVIER || k === K.BEDDING;
    if (cellen.some(i => W.kind[i] === K.PAD || isPad(oud?.kind, i) || (oud && oud.lev[i] !== W.lev[i] && W.nb[i].some(j => W.kind[j] === K.PAD)))) { MESH.p.geometry.dispose(); MESH.p.geometry = V.buildPaths(W, terr); uit.paden = true; }
    if (cellen.some(i => natW(W.kind[i]) || (oud && natW(oud.kind[i])))) { world.remove(riversRef.group); riversRef = V.buildRivers(W, terr); world.add(riversRef.group); uit.rivieren = true; }
  }
  if (v.bomen || opt.bomen) { for (const m of trees) world.remove(m); trees = V.buildTrees(W, terr); world.add(...trees); trees.update(camera, true); uit.bomen = true; }
  SNAP = momentopname();
  if (lopers) lopers.zet(lopers.lijst);
  SHADOW_DIRTY = true; applyTime();
  uit.ms = +(performance.now() - t0).toFixed(1);
  return uit;
}
function herbouw(delen = ['terrein']) {
  const D = new Set(delen), seed = state.seed;
  if (!D.has('terrein') && (D.has('velden') || D.has('cellen'))) { const r = herbouwCellen(null, { bomen: D.has('bomen') }); D.delete('bomen'); if (!['paden', 'huizen', 'werken', 'bruggen', 'rivieren'].some(d => D.has(d))) return r; }
  if (D.has('terrein')) { terr = V.buildTerrain(W, V.zaadRng(seed * 7 + 1)); zetTegels(MESH.t, terr.tegels, new Set(MESH.t.userData.tegels.keys())); for (const d of ['paden', 'huizen', 'werken', 'rivieren']) D.add(d); }
  if (D.has('paden')) { MESH.p.geometry.dispose(); MESH.p.geometry = V.buildPaths(W, terr); }
  if (D.has('huizen')) { const h = V.buildHouses(W, terr, V.zaadRng(seed * 7 + 3)); zetTegels(MESH.h, h.tegels, new Set(MESH.h.userData.tegels.keys())); }
  if (D.has('werken') || D.has('bruggen')) { const wk = V.buildWorks(W, terr, V.zaadRng(seed * 7 + 2)); zetTegels(MESH.wk, wk.tegels, new Set(MESH.wk.userData.tegels.keys())); if (wheels) world.remove(wheels.group); wheels = V.buildWheels(wk.wheels); world.add(wheels.group); }
  if (D.has('rivieren')) { world.remove(riversRef.group); riversRef = V.buildRivers(W, terr); world.add(riversRef.group); }
  if (D.has('props')) { for (const m of props) { world.remove(m); m.geometry?.dispose(); } props = V.buildProps(W, terr, V.zaadRng(seed * 7 + 5), zwak); world.add(...props); }   // kussens en pollen opnieuw (bv. na dorpsgrond)
  if (D.has('bomen')) { for (const m of trees) world.remove(m); trees = V.buildTrees(W, terr); world.add(...trees); trees.update(camera, true); }
  if (lopers) lopers.zet(lopers.lijst);
  SNAP = momentopname();
  SHADOW_DIRTY = true; applyTime();
}
const celXYZ = i => [W.cx(i), terr.top[i], W.cz(i)];
function kiesCel(x, y) {   // x, y in pixels binnen het canvas
  const r = renderer.domElement.getBoundingClientRect(), m = new THREE.Vector2((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1);
  camera.updateMatrixWorld(); ray.setFromCamera(m, camera); const gr = grondRaak(ray.ray), h0 = ray.intersectObjects(picks, true)[0];
  if (h0 && (!gr || h0.distance < gr.afstand)) return V.heightAt(W, terr, h0.point.x, h0.point.z).i;
  return gr ? gr.cel : -1;
}
// waar raakt een straal het terrein? stappen langs de straal tot onder de grond, dan halveren; zee telt als vlak op zeeniveau
function grondRaak(r) {
  const o = r.origin, d = r.direction, onder = t => { const x = o.x + d.x * t, z = o.z + d.z * t; return o.y + d.y * t - Math.max(V.terrainY(W, terr, x, z), V.SEA_Y ?? -1e9); };
  let a = 0, st = 1.5, t = st; if (onder(0) < 0) return null;
  for (let k = 0; k < 4000 && t < 5000; k++, t += st) { if (onder(t) < 0) { let b = t; for (let q = 0; q < 14; q++) { const m = (a + b) / 2; if (onder(m) < 0) b = m; else a = m; } const x = o.x + d.x * b, z = o.z + d.z * b; if (x < -50 || z < -50 || x > W.W * CELL + 50 || z > W.H * CELL + 50) return null; return { afstand: b, punt: [x, o.y + d.y * b, z], cel: V.heightAt(W, terr, x, z).i }; } a = t; st = Math.min(12, 1.5 + t * .01); }
  return null;
}
function zetTijd(o = {}) { if (o.uur != null) state.hour = o.uur;
  if (o.yt != null && o.seizoen == null) { const yt = ((o.yt % 4) + 4) % 4, d = ((yt - (state.yt ?? yt)) % 4 + 6) % 4 - 2;
    // kleine stap (een dag): traag laten verlopen in opFrame, zodat kleuren niet verspringen; grote sprong: meteen
    if (!o.meteen && state.yt != null && Math.abs(d) < .35) { state.ytDoel = yt; if (o.uur != null) applyTime(); return; }
    state.ytDoel = null; state.yt = yt; state.season = Math.round(yt) % 4; applySeason(); if (o.uur != null) applyTime(); return; }
  if (o.yt != null) { state.yt = o.yt; state.ytDoel = null; } if (o.seizoen != null) { state.season = o.seizoen; if (o.yt == null) state.yt = o.seizoen; } if (o.seizoen != null || o.yt != null) applySeason(); else applyTime(); }
function zetWeer(dag, S) { EXTERN = true; if (S) LS = S; if (!WD) return; WD.dag = dag; weerTex(); weerKaart(); }
// wat de bewoners kennen: 0 onbekend (nevel), 1 gezien, 2 goed gekend; null zet de laag uit.
// tekens: [{ cel, soort: 'water'|'steen'|'hout'|'klei' }] kleine merktekens op goed gekende plekken
const TEKEN = { water: [{ ico: 1, det: 1, s: [.32, .42, .32], t: [0, .45, 0], c: '#4f8fb0', hard: 1 }, { cyl: 1, rt: .1, seg: 6, s: [.22, .35, .22], t: [0, .95, 0], c: '#4f8fb0' }],
  steen: [{ s: [.6, .35, .5], t: [0, .18, 0], c: '#cfc6b4' }, { s: [.45, .3, .4], t: [.05, .5, 0], c: '#bdb3a0' }, { s: [.3, .22, .3], t: [-.05, .76, 0], c: '#d8cfbd' }],
  hout: [{ cyl: 1, seg: 6, s: [.16, 1.1, .16], t: [0, .2, -.17], rot: 1.5708, c: '#7a5a3a' }, { cyl: 1, seg: 6, s: [.16, 1.1, .16], t: [0, .2, .17], rot: 1.5708, c: '#6e5034' }, { cyl: 1, seg: 6, s: [.16, 1.1, .16], t: [0, .46, 0], rot: 1.5708, c: '#86643f' }],
  klei: [{ ico: 1, det: 1, s: [.42, .3, .42], t: [0, .22, 0], c: '#a8603e', hard: 1 }, { cyl: 1, rt: .7, seg: 8, s: [.2, .4, .2], t: [0, .62, 0], c: '#b8704a' }] };
function ontdekt(arr, tekens = []) {
  if (!KEN) return;
  if (!arr) { V.U.uKenOn.value = 0; } else { const d = KEN.image.data; for (let i = 0; i < W.N; i++) d[i * 4] = arr[i] >= 2 ? 255 : arr[i] >= 1 ? 128 : 0; KEN.needsUpdate = true; V.U.uKenOn.value = 1; }
  if (tekenG) tekenG.removeFromParent(); tekenG = new THREE.Group(); world.add(tekenG);
  const per = {}; for (const t of tekens || []) (per[t.soort] = per[t.soort] || []).push(t.cel);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const [soort, cellen] of Object.entries(per)) { if (!TEKEN[soort]) continue;
    const m = new THREE.InstancedMesh(V.shape(TEKEN[soort]), mat, cellen.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    cellen.forEach((c, k) => { const [x, y, z] = celXYZ(c); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (c * 1.37) % 6.28); m4.compose(new THREE.Vector3(x + .6, y + .05, z + .4), q, new THREE.Vector3(1.4, 1.4, 1.4)); m.setMatrixAt(k, m4); });
    m.castShadow = true; tekenG.add(m); }
}
// voorvertoning: een doorschijnend spookbeeld van wat de speler wil bouwen, groen als het kan en rood als het niet kan.
// { soort, cellen | lijn, hoek, ok, hoogte } ; null wist. Vlakken: per cel een lage zeshoek; lijnen: een muur langs de cellen;
// huizen en hutten: een blok met dak per cel. De sim beslist of het kan; hier alleen het beeld.
let spook = null;
const SPOOKH = { hut: 2.4, huis: 3.2, toren: 8, stadsmuur: 4.2, tuinmuur: 1.1, veldmuur: .8, omheining: 1, put: .9, terras: .6, kade: .6, graanschuur: 3.4, stortbak: 1.2, kalkoven: 2.6 };
function voorvertoning(o) {
  if (spook) { spook.removeFromParent(); spook.traverse(m => { m.geometry?.dispose(); }); spook = null; }
  if (!o) return;
  const col = new THREE.Color(o.ok === false ? '#e0503c' : '#7fd07a'), h = o.hoogte ?? SPOOKH[o.soort] ?? 1.5;
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .42, depthWrite: false, depthTest: false });   // ook zichtbaar achter bomen
  const lijnMat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .9, depthTest: false });
  spook = new THREE.Group(); spook.renderOrder = 5; world.add(spook);
  const cellen = o.cellen || o.lijn || [];
  const lijnSoort = !!o.lijn || /muur|omheining|kade/.test(o.soort || '');
  if (lijnSoort && cellen.length) {
    const pts = cellen.map(c => celXYZ(c));
    for (let k = 0; k < pts.length; k++) { const A = pts[k], B = pts[k + 1] || null;
      if (B) { const L = Math.hypot(B[0] - A[0], B[2] - A[2]), m = new THREE.Mesh(new THREE.BoxGeometry(L + .5, h, .6), mat); m.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + h / 2, (A[2] + B[2]) / 2); m.rotation.y = -Math.atan2(B[2] - A[2], B[0] - A[0]); spook.add(m); }
      const p = new THREE.Mesh(new THREE.BoxGeometry(.8, h + .2, .8), mat); p.position.set(A[0], A[1] + (h + .2) / 2, A[2]); spook.add(p); }
  } else for (const c of cellen) {
    const [x, y, z] = celXYZ(c), gebouw = /hut|huis|toren|schuur|oven/.test(o.soort || '');
    const shape = new THREE.Shape(); for (let k = 0; k < 6; k++) { const a = (30 + 60 * k) * Math.PI / 180, r = CELL / Math.sqrt(3) * .96; k ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const vl = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat); vl.rotation.x = -Math.PI / 2; vl.position.set(x, y + .08, z); spook.add(vl);
    const rand = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(shape.getPoints().map(p => new THREE.Vector3(p.x, 0, -p.y))), lijnMat); rand.position.set(x, y + .12, z); spook.add(rand);
    if (gebouw) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, h, 2.2), mat); b.position.set(x, y + h / 2, z); b.rotation.y = -(o.hoek || 0); spook.add(b); }
    else if (h > .7) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, h, 6), mat); b.position.set(x, y + h / 2, z); b.rotation.y = Math.PI / 6; spook.add(b); }
  }
  spook.userData.t0 = performance.now();
}
function naar(cel, afstand = 60, instant = false) { const p = new THREE.Vector3(...celXYZ(cel)), yaw = Math.atan2(camera.position.z - controls.target.z, camera.position.x - controls.target.x), to = p.clone().add(new THREE.Vector3(Math.cos(yaw) * .7 * afstand, .7 * afstand, Math.sin(yaw) * .7 * afstand)); if (instant) { controls.target.copy(p); camera.position.copy(to); controls.update(); } else fly = { t: 0, dur: 2, p0: camera.position.clone(), t0: controls.target.clone(), p1: to, t1: p }; }
// plaatsen en routes voor het spel: echte terreinhoogte, laagste grond onder een voetafdruk, en of een cel te voet begaanbaar is
const KLEIN = new Set([T.kussen, T.wijnrank, T.struik, T.tijm, T.asfodel, T.kapper, T.brem, T.riet, T.oleander, T.mastiek, T.ferula, T.mirte, T.wegedoorn].filter(x => x !== undefined));
let boomCel = null, boomN = -1;
function bomenPerCel() { if (boomCel && boomN === W.trees.length) return boomCel; boomCel = new Uint8Array(W.N); boomN = W.trees.length;
  for (const t of W.trees) { if (t.weg || KLEIN.has(t.type)) continue; const i = V.heightAt(W, terr, t.x, t.z).i; if (boomCel[i] < 255) boomCel[i]++; } return boomCel; }
const hoogteOp = (x, z) => V.terrainY(W, terr, x, z);
const grondOnder = cellen => { let lo = Infinity; for (const c of [].concat(cellen)) { lo = Math.min(lo, terr.cy ? terr.cy[c] : terr.top[c]); if (terr.corner) for (let k = 0; k < 6; k++) lo = Math.min(lo, terr.corner[c * 6 + k]); } return lo; };
const begaanbaar = (c, opt = {}) => { const k = W.kind[c]; if (k === K.ZEE || k === K.GRACHT || k === K.HUIS || k === K.FORT) return false; if (k === K.RIVIER && !opt.water) return false; if (W.wall && W.wall[c] && !opt.muur) return false; return bomenPerCel()[c] < (opt.bomen ?? 2); };
// voorvertoning van de dorpsboom: een los beeldje (dataURL) van één soort op één leeftijd, met dezelfde materialen en hetzelfde licht als
// de wereld, tegen een lichte achtergrond. Voor de keuze bij het stichten: bv. [5, 15, 50].map(j => B.dorpsboom.voorvertoning('plataan', j)).
let VV = null;
function boomBeeld(soort, jaren, o = {}) {
  if (!dorpsboom) return null; const b = o.breed || 256, h = o.hoog || 256;
  if (!VV) { const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff4e2, 0xb09a72, 2.6)); const zon = new THREE.DirectionalLight(0xfff0d8, 2.8); zon.position.set(-6, 10, 7); sc.add(zon);
    VV = { sc, cam: new THREE.PerspectiveCamera(30, 1, .1, 200), rt: null }; }
  if (!VV.rt || VV.rt.width !== b || VV.rt.height !== h) { VV.rt?.dispose(); VV.rt = new THREE.WebGLRenderTarget(b, h, { samples: 4 }); }
  const m = dorpsboom.voorbeeld(soort, jaren, o.seizoen ?? 1, o.zaad ?? 1), { H, rc } = m.userData.maat, schaal = o.schaal ?? Math.max(H * 1.2, rc * 2.7, 4.5);
  m.material = VV.mat || (VV.mat = new THREE.MeshLambertMaterial({ vertexColors: true }));   // gewoon licht: de wereldshader hoort bij het eiland
  // een mens van 1,7 m naast de boom, voor de maat
  const mens = VV.mens || (VV.mens = (() => { const g = new THREE.Group(), mt = new THREE.MeshLambertMaterial({ color: 0x8a6a4a }), hd = new THREE.MeshLambertMaterial({ color: 0xc9a27e });
    const lijf = new THREE.Mesh(new THREE.CylinderGeometry(.17, .22, 1.35, 8), mt); lijf.position.y = .68; const kop = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), hd); kop.position.y = 1.55; g.add(lijf, kop); return g; })());
  { const md = Math.min(rc + 1.1, schaal * .36); mens.position.set(.6 * md - .78 * rc * .5, 0, -.78 * md - .6 * rc * .5); }   // naast de boom, dwars op de kijkrichting
  // een grondschijf, zodat je de maat leest
  const grond = new THREE.Mesh(new THREE.CircleGeometry(Math.max(rc * 1.25, 1.6) + 1, 40), new THREE.MeshLambertMaterial({ color: 0xb8a67e })); grond.rotation.x = -Math.PI / 2;
  VV.sc.add(m, grond, mens); VV.cam.aspect = b / h; VV.cam.updateProjectionMatrix();
  const D = schaal / (2 * Math.tan(15 * Math.PI / 180)); VV.cam.position.set(D * .78, H * .5 + D * .2, D * .6); VV.cam.lookAt(0, H * .45, 0);
  const oudRT = renderer.getRenderTarget(), oudC = renderer.getClearColor(new THREE.Color()), oudA = renderer.getClearAlpha();
  renderer.setRenderTarget(VV.rt); renderer.setClearColor(o.achter ?? 0xf3ead8, 1); renderer.clear(); renderer.render(VV.sc, VV.cam);
  const px = new Uint8Array(b * h * 4); renderer.readRenderTargetPixels(VV.rt, 0, 0, b, h, px);
  renderer.setRenderTarget(oudRT); renderer.setClearColor(oudC, oudA);
  VV.sc.remove(m, grond, mens); m.geometry.dispose(); grond.geometry.dispose(); grond.material.dispose();
  const cv = document.createElement('canvas'); cv.width = b; cv.height = h; const cx = cv.getContext('2d'), id = cx.createImageData(b, h);
  for (let y = 0; y < h; y++) id.data.set(px.subarray((h - 1 - y) * b * 4, (h - y) * b * 4), y * b * 4);   // WebGL leest van onder naar boven
  cx.putImageData(id, 0, 0); return cv.toDataURL('image/png');
}
const dorpsboomAPI = { voorvertoning: (soort, jaren, o) => boomBeeld(soort, jaren, o), get soorten() { return dorpsboom?.soorten || {}; }, plein: (c, n) => dorpsboom?.plein(c, n) || [],
  zet: o => { const r = dorpsboom?.zet(o); SHADOW_DIRTY = true; return r; }, groei: a => { const r = dorpsboom?.groei(a); SHADOW_DIRTY = true; return r; }, weg: () => { dorpsboom?.weg(); SHADOW_DIRTY = true; }, get info() { return dorpsboom?.info || null; } };
// plantengroei: één stap per jaar (het spel roept het op, bv. bij de lente); daarna worden de bomen opnieuw opgebouwd
const groeiAPI = {
  jaar: (o = {}) => { if (!groei) return null; const r = groei.jaar(o); const t0 = performance.now(); for (const m of trees) world.remove(m); trees = V.buildTrees(W, terr); world.add(...trees); trees.update(camera, true); SHADOW_DIRTY = true; r.bouwMs = +(performance.now() - t0).toFixed(1); return r; },
  doodHout: () => groei?.doodHout(), dood: c => groei?.dood(c) || [], raap: t => { const h = groei?.raap(t) || 0; if (h) groeiAPI.verfris(); return h; },
    blok: a => groei?.blok(a), bescherm: (c, a) => groei?.bescherm(c, a), hakhout: (c, a) => groei?.hakhout(c, a), toestand: c => groei?.toestand(c), hout: () => groei?.hout(), get draag() { return groei?.draag; },
  plant: (c, s, n) => { const k = groei?.plant(c, s, n); if (k) groeiAPI.verfris(); return k; },
  staat: () => groei?.staat() || null, herstel: st => { const ok = groei?.herstel(st); if (ok) groeiAPI.verfris(); return !!ok; },
  verfris: () => { for (const m of trees) world.remove(m); trees = V.buildTrees(W, terr); world.add(...trees); trees.update(camera, true); SHADOW_DIRTY = true; },
};
// bewaren: B.staat() → { groei, ingreep } (gewone data, JSON-baar); B.herstel(staat) zet beide meteen terug, eerst de planten, dan de ingrepen
function wereldStaat() { return { v: 1, seed: W?.seed, groei: groei?.staat() || null, ingreep: ingrepen?.staat() || null }; }
function wereldHerstel(st) { if (!st) return false; if (st.groei) groeiAPI.herstel(st.groei); const r = st.ingreep ? ingrepen?.herstel(st.ingreep) : true; SHADOW_DIRTY = true; return r === true ? true : r; }   // bij een fout: { ok: false, fouten: ['stapels: …'] } (de rest is wel hersteld)
// versiering: kleur in het dorp; tekent zich opnieuw als er huizen afgewerkt worden of de dorpsboom verplaatst
const versierSleutel = () => (plaatsen?.lijst || []).filter(p => p.fase === 'klaar').map(p => p.id + ':' + p.cel).join(',') + '|' + (dorpsboom?.info?.cel ?? '');
const versieringAPI = { zet: (lijst, o) => { const r = versiering?.zet(lijst, o); versierSl = versierSleutel(); SHADOW_DIRTY = true; return r; }, weg: () => { versiering?.weg(); SHADOW_DIRTY = true; }, get lijst() { return versiering?.lijst || []; } };
const kraamAPI = { zet: (id, o) => { const r = kramen?.zet(id, o); SHADOW_DIRTY = true; return r; }, weg: id => { kramen?.weg(id); SHADOW_DIRTY = true; }, alle: () => kramen?.alle() || [], info: id => kramen?.info(id) };
// beschermd bos: de groei laat de bomen oud worden (api.groei.bos) en het bos krijgt een rand, een pad en een kapelletje
const bosAPI = { zet: (id, cellen) => { const n = groei?.bos(cellen, true) || 0; const r = bossen?.zet(id, cellen); if (n) groeiAPI.verfris(); SHADOW_DIRTY = true; return r; },
  weg: (id, ookGroei = true) => { const c = bossen?.cellen(id); if (c && ookGroei) groei?.bos(c, false); bossen?.weg(id); SHADOW_DIRTY = true; }, alle: () => bossen?.alle() || [], info: id => bossen?.info(id) };
const API = { get versiering() { return versieringAPI; }, get bos() { return bosAPI; }, get kraam() { return kraamAPI; }, staat: wereldStaat, herstel: wereldHerstel, get groei() { return groeiAPI; }, get W() { return W; }, hoogteOp, grondOnder, begaanbaar, celOp: (x, z) => V.heightAt(W, terr, x, z).i, get terr() { return terr; }, scene, camera, controls, renderer, V, state, get lopers() { return lopers; }, get boot() { return schipB; }, get bouwplaats() { return plaatsen; }, get boomgaard() { return gaardM?.boomgaard; }, get vijg() { return gaardM?.vijg; }, get seizoenswerk() { return seizM; }, get ingreep() { return ingrepen; }, get dorpsboom() { return dorpsboomAPI; }, verkeer: arr => { W.verkeer = Float32Array.from(arr); W.verkeerV = (W.verkeerV || 0) + 1; spelTex(); }, puin: (id, v) => ingrepen?.puin(id, v), ruineAf: (c, v) => ingrepen?.ruineAf(c, v), ontdekt, voorvertoning,
  get uitsnede() { return UITS; }, zetUitsnede: o => { opts.uitsnede = o; }, forceer: o => { for (const k in o) { if (o[k] == null) delete OVR[k]; else OVR[k] = o[k]; } return { ...OVR }; },
  beeldTechniek, get tijd() { return tijdAPI; },
  nevelKleur: v => { if (v != null) V.U.uKenKleur.value = Math.max(0, Math.min(1, +v)); return V.U.uKenKleur.value; },   // kleur in de nevel van het onbekende land: 0 grijswit, .5 standaard, 1 bijna volle kleur
  zetJaar: yt => { state.year = false; state.yt = ((yt % 4) + 4) % 4; state.season = Math.round(state.yt) % 4; applySeason(); }, dichtheid, kapRond, groeiJaren, verkeerRond,
  K, herbouw, herbouwCellen, celXYZ, kiesCel, zetTijd, zetWeer, naar, geluid, muziek: () => window.__muziek, get audio() { return audio; }, stilstand: aan => { state.stilstand = !!aan; }, bouw: s => { state.seed = s; return build(s); }, klaar: null };
// vogels die eten zoeken: vanzelf bij afgewerkte opslag (graanschuur, pakhuis, dorsvloer); het spel voegt fruitbomen en gedorste
// velden toe met API.vogels.zet([{ x, z, soort: 'fruit'|'stoppel'|'opslag', n?, kruin? }]) (cel mag ook: { cel, soort })
let vogelSpel = [], vogelT = 0;
function vogelsBijwerken() {
  if (!fauna?.vogels || !W) return;
  if (!fauna._mensen) { fauna._mensen = 1; fauna.vogels.mensen(() => { const o = []; for (const l of lopers?.lijst || []) if (l._xz) o.push(l._xz); for (const p of W.people || []) if (p._pos) o.push([p._pos[0], p._pos[2]]); return o; }); }
  const auto = []; for (const p of plaatsen?.lijst || []) if (p.fase === 'klaar' && p.cel != null && ['graanschuur', 'pakhuis', 'dorsvloer'].includes(p.soort)) { const a = (p.hoek || 0) + 1.2; auto.push({ x: W.cx(p.cel) + Math.cos(a) * 4.2, z: W.cz(p.cel) + Math.sin(a) * 4.2, soort: 'opslag' }); }
  fauna.vogels.zet([...auto, ...vogelSpel.map(v => v.cel != null ? { ...v, x: W.cx(v.cel), z: W.cz(v.cel) } : v)]);
}
API.vogels = { zet: l => { vogelSpel = l || []; vogelsBijwerken(); }, get plekken() { return fauna?.vogels.plekken || []; } };
window.__beeld = API;
API.klaar = new Promise(res => { const c = () => window.__ready && W ? res(API) : setTimeout(c, 50); c(); });
return API;
}
