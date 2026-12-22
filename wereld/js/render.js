/* Kasteelbouwer – wereldweergave (spoor 1). Maakt three.js-meshes van de data uit world.js.
   Detail dat meeschaalt: stenen, voegen, korstmos en grond worden in de shader getekend vanuit wereldcoördinaten
   en vervagen naar hun gemiddelde kleur zodra een steen kleiner wordt dan een paar pixels (fwidth). Kleine
   dingen (grasplukken, steentjes, bloemen) lossen met een dither op in de verte, zonder doorzichtigheid. */
import * as THREE from 'three';
import { K, FLAT, T, TREES, CELL, LEVEL, RAD, groundY, isKiezel } from './world.js';
import { figuur, maakFiguren, vacht, zetNevel } from './figuur.js';

const C = s => new THREE.Color(s);
export const PAL = {
  kalk: C('#D9CBB0'), kalkSchaduw: C('#A89A86'), wit: C('#EEE8DB'), leem: C('#D7B98E'), basalt: C('#6E6863'),
  aarde: C('#B98E6A'), stro: C('#CDBB8A'), phrygana: C('#A4A07E'), olijf: C('#8F9A7A'), den: C('#5F6E4E'),
  ceder: C('#7F9488'), donker: C('#434E3D'), grind: C('#C9BFAE'), water: C('#9FB8B0'), verte: C('#A7B0B6'),
  zandsteen: C('#B98E6C'), mergel: C('#C8B590'), rots: C('#BDAE96'), rotsDonker: C('#8E8272'), zand: C('#D8C7A2'), dak: C('#B9A07A'), hout: C('#6B5440'), gat: C('#2A2018'),
  gras: C('#B8B07E'), weide: C('#A3A874'), pad: C('#D2C2A0'), plein: C('#D6C9AE'),
};
// materiaalnummers voor de shader
export const M = { GRAS: 0, PHRY: 1, ROTSTOP: 2, AARDE: 3, PAD: 4, PLAVEI: 5, GRIND: 6, ZAND: 7, HOFVLOER: 8, ROTSWAND: 10, DROOG: 11, BERM: 12, METSEL: 13, BOSSAGE: 14, BASALT: 15, PLEISTER: 16, KALKWIT: 17, LEEMDAK: 18, HOUT: 19, GAT: 20, AKKER: 9, GROEF: 21, BRAAK: 22, TUIN: 23, ZOUT: 24, WEIDE: 25, GAARD: 26, HOOI: 27, KUSSEN: 36, LOOF: 30, STAM: 31, BLOEI_Z: 32, BLOEI_L: 33, BLAD_VAL: 35 };

/* ---------- gedeelde uniforms en shaderpatch ---------- */
const PAL0 = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, v.clone()]));
// het gesteente van het eiland kleurt rots, grind, zand en dus ook de huizen
export function setIslandPalette(kleur = {}) { for (const k in PAL0) PAL[k].copy(PAL0[k]); for (const [k, v] of Object.entries(kleur)) if (PAL[k]) PAL[k].set(v); }
export const SEASON = { i: 1 };
export const U = {
  uGen: { value: 16 }, uTime: { value: 0 }, uDetail: { value: 1 }, uSnow: { value: 999 }, uWet: { value: 0 },
  uGrass: { value: C('#CDBB8A') }, uBloomL: { value: 0 }, uBloomZ: { value: 0 }, uFall: { value: 0 }, uBare: { value: 0 }, uJong: { value: 0 },
  uWind: { value: 1 }, uCrop: { value: C('#9aa86a') }, uCropCover: { value: .6 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSkyTop: { value: C('#93adc5') }, uSunHaze: { value: C('#ffe2b8') }, uAP: { value: 1 / 1500 }, uMist: { value: 0 }, uMistTop: { value: 6 }, uMistBank: { value: 0 }, uMistMap: { value: null }, uMistCol: { value: C('#dcd8d0') }, uBounce: { value: C('#000000') }, uAOStr: { value: 1 }, uDiepte: { value: 1 }, uCloud: { value: 0 },
  uFlowers: { value: 0 }, uBloeiA: { value: new THREE.Vector4() }, uBloeiKl: { value: new THREE.Color(1, 1, 1) }, uBloeiDek: { value: 0 }, uBloeiB: { value: new THREE.Vector4() }, uGreenUp: { value: 0 }, uLeaf: { value: new THREE.Vector3(1, 1, 1) }, uFlowMul: { value: 1 }, uBedWater: { value: 0 }, uRain: { value: 0 },
  // het weer op het land (weer.js): R sneeuw, G overstroomd water, B verse modder, A groen (bodemvocht + slib); per cel, één texel per cel
  uWeer: { value: null }, uWeerMap: { value: new THREE.Vector2(1, 1) }, uWeerOn: { value: 0 }, uFrost: { value: 0 }, uStorm: { value: 0 },
  // wat de bewoners van het eiland kennen (spel): R 0 onbekend, 128 gezien, 255 goed gekend; één texel per cel
  uKen: { value: null }, uKenOn: { value: 0 }, uKenKleur: { value: .5 },
  // het spel op de grond: R verkeer (vertrapt gras, 0..1), G nat rond een bron (blijft groen, ook in de zomer), B vers werk dat verweert (ingreep.jaar)
  uSpel: { value: null }, uSpelOn: { value: 0 }, uZomerDroog: { value: 0 },
  // de grond van het dorp (samenhang): waar het verkeer ≥ .9 is (gewone paden blijven daaronder), is de grond tegen en tussen de gebouwen aangestampt of geplaveid in de
  // kleur van het dorpsthema (bestrating); wit gekalkte voegen als het dorp kalkt
  uErfKl: { value: new THREE.Color(.62, .55, .45) }, uErfVoeg: { value: 0 }, uErfSteen: { value: 1 },
  // droogte 0..1: de grond verdort en barst open (klei en aarde, uSpel A = barstgevoeligheid per cel); uOuder = extra ouderdom (generaties) voor de verwering
  uDroog: { value: 0 }, uOuder: { value: 0 },
  // uitsnede (proefscène): alleen wat binnen x0..x1, z0..z1 ligt wordt getekend
  uKlem: { value: new THREE.Vector4(-1e9, 1e9, -1e9, 1e9) }, uKlemOn: { value: 0 },
  uEros: { value: null }, uErosOn: { value: 0 },
  // sfeer: uVolum = lichtbundels in de nevel (zonlicht dat door bomen en langs kliffen valt; 0 = uit), uSchMat = schaduwmatrix van de zon,
  // uTrans = licht dat door blad en kussens schijnt als je tegen de zon in kijkt
  uVolum: { value: 0 }, uVolumD: { value: 160 }, uRook: { value: new THREE.Vector4(0, 0, 0, 0) }, uRookY: { value: 0 }, uSchMat: { value: new THREE.Matrix4() }, uTrans: { value: .5 },   // afspoeling per cel: R = geulen op de helling, G = afgezette grond aan de voet (zie erosieLaag)
};
export function makeErosTex(w) {
  const t = new THREE.DataTexture(new Uint8Array(w.W * w.H * 4), w.W, w.H, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  if (U.uEros.value) U.uEros.value.dispose(); U.uEros.value = t; U.uErosOn.value = 0;
  if (!U.uWeer.value) U.uWeerMap.value.set(w.W * CELL, w.H * CELL * Math.sqrt(3) / 2);
  return t;
}
export function makeSpelTex(w) {
  const data = new Uint8Array(w.W * w.H * 4);
  const t = new THREE.DataTexture(data, w.W, w.H, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  if (U.uSpel.value) U.uSpel.value.dispose(); U.uSpel.value = t; U.uSpelOn.value = 1;
  if (!U.uWeer.value) U.uWeerMap.value.set(w.W * CELL, w.H * CELL * Math.sqrt(3) / 2);
  return t;
}
// maakt de weertextuur voor een wereld; main.js vult de bytes na elke weerdag en zet needsUpdate
export function makeKenTex(w) {
  const data = new Uint8Array(w.W * w.H * 4).fill(255);
  const t = new THREE.DataTexture(data, w.W, w.H, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  U.uKen.value = t; if (!U.uWeer.value) U.uWeerMap.value.set(w.W * CELL, w.H * CELL * Math.sqrt(3) / 2);
  return t;
}
// mist ligt in de dalen: per cel de laagste grond in de buurt (vier ringen), uitgevlakt; de shader legt er de mistlaag bovenop
export function makeMistTex(w, top) {
  const { N, nb } = w, lo = new Float32Array(N), seen = new Int32Array(N).fill(-1);
  for (let i = 0; i < N; i++) { let m = w.kind[i] === K.ZEE ? 0 : top[i], fr = [i]; seen[i] = i;
    for (let r = 0; r < 4; r++) { const nx = []; for (const c of fr) for (const j of nb[c]) if (seen[j] !== i) { seen[j] = i; nx.push(j); m = Math.min(m, w.kind[j] === K.ZEE ? 0 : top[j]); } fr = nx; }
    lo[i] = m; }
  for (let pass = 0; pass < 3; pass++) { const b = lo.slice(); for (let i = 0; i < N; i++) { let s2 = b[i] * 2, n = 2; for (const j of nb[i]) { s2 += b[j]; n++; } lo[i] = s2 / n; } }
  const data = new Uint8Array(w.W * w.H * 4); for (let i = 0; i < N; i++) data[i * 4] = Math.max(0, Math.min(255, Math.round((lo[i] + 10) / .75)));
  const t = new THREE.DataTexture(data, w.W, w.H, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  if (U.uMistMap.value) U.uMistMap.value.dispose(); U.uMistMap.value = t; return t;
}
export function makeWeerTex(w) {
  const data = new Uint8Array(w.W * w.H * 4); for (let i = 0; i < w.N; i++) data[i * 4 + 3] = 128;
  const t = new THREE.DataTexture(data, w.W, w.H, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  U.uWeer.value = t; U.uWeerMap.value.set(w.W * CELL, w.H * CELL * Math.sqrt(3) / 2); U.uWeerOn.value = 1;
  return t;
}
const GLSL_COMMON = /* glsl */`
varying vec3 vWP; varying vec3 vWN; varying float vMat; varying vec2 vGR; varying vec3 vAlt; varying float vBase; varying float vAO; varying vec3 vIp;
uniform float uGen, uTime, uDetail, uSnow, uWet, uBloomL, uBloomZ, uFall, uBare, uJong, uFadeNear, uFadeFar, uWind;
uniform vec3 uGrass, uCrop, uSunDir, uSkyTop, uSunHaze, uBounce, uLeaf; uniform float uCropCover, uAP, uAOStr, uDiepte, uCloud, uFlowers, uGreenUp; uniform vec4 uBloeiA, uBloeiB; uniform vec3 uBloeiKl; uniform float uBloeiDek;
// bodembloei: 8 soorten (zie BODEM in render.js); kleur, hoogste bedekking, korrel (m) en hoe sterk ze veraf kleurt
const vec3 BK[8] = vec3[8](vec3(.78,.10,.12), vec3(.95,.80,.18), vec3(.86,.18,.08), vec3(.42,.36,.72), vec3(.94,.93,.8), vec3(.86,.55,.70), vec3(.94,.93,.88), vec3(.72,.55,.80));
const float BMAX[8] = float[8](.7, 1., .8, .7, .9, .55, .2, .15);
const float BKOR[8] = float[8](.32, .22, .36, .34, .22, .6, 1.1, .45);
const float BVER[8] = float[8](.55, .75, .6, .55, .3, .4, .15, .25);
const int BVOLG[8] = int[8](1, 4, 2, 0, 3, 5, 7, 6); const int BBRAAK[3] = int[3](2, 1, 4);
const float BHGRAS[8] = float[8](1., 1., 1., 1., 1., .15, .4, 1.); const float BHPHRY[8] = float[8](.6, .35, .3, .7, .4, 1., 1., 1.);
uniform sampler2D uWeer; uniform vec2 uWeerMap; uniform float uWeerOn, uFrost;
uniform sampler2D uKen; uniform float uKenOn, uKenKleur;
uniform sampler2D uEros; uniform float uErosOn; uniform float uVolum, uVolumD, uTrans; uniform mat4 uSchMat; uniform vec3 uErfKl; uniform float uErfVoeg, uErfSteen; uniform sampler2D uSpel; uniform float uSpelOn, uDroog, uOuder, uKlemOn; uniform vec4 uKlem;
uniform float uMist, uMistTop, uMistBank; uniform vec3 uMistCol; uniform vec4 uRook; uniform float uRookY; uniform sampler2D uMistMap;
float gAge = 1.; float gOcc = 1.;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float h11(float x){ return fract(sin(x*127.1)*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float b2(vec2 a){ a=floor(a); return fract(dot(a, vec2(.5, a.y*.75))); }
float bayer(vec2 a){ return b2(.25*a)*.0625 + b2(.5*a)*.25 + b2(a); }
`;
const GLSL_SURF = /* glsl */`
vec3 courses(vec3 c, float u, float v, float ch, float len, float jw, float m, float fw, float bossage){
  float fade = 1. - smoothstep(.05, .22, fw/ch);
  if (fade <= 0.) return c;
  float row = floor(v/ch); float rr = h11(row*1.7 + m*13.);
  float l = len*(.65 + .7*rr);
  float uu = u/l + rr*7.31; float col = floor(uu);
  float s = h21(vec2(row, col) + m);
  float fx = fract(uu)*l, fy = fract(v/ch)*ch;
  float ex = min(fx, l-fx), ey = min(fy, ch-fy);
  float joint = 1. - smoothstep(jw*.35, jw*(.8 + .5*vn(vec2(u, v)*6.)), min(ex, ey));
  float shade = .86 + .24*s + .05*(vn(vec2(u*3., v*5.)) - .5);
  if (bossage > 0.) { float core = smoothstep(.08, .2, min(ex, ey)); shade *= mix(.92, 1.08, core); shade += .05*core*(vn(vec2(u,v)*14.)-.5); }
  return c * mix(1., mix(shade, .5, joint), fade);
}
vec3 rubble(vec3 c, vec2 q, float sz, float m, float fw, float stretch){
  float fade = 1. - smoothstep(.05, .22, fw/sz);
  if (fade <= 0.) return c;
  vec2 g = q/sz; g.y *= stretch; vec2 i = floor(g), f = fract(g);
  float d1 = 8., d2 = 8.; vec2 id = i;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y)); vec2 r = o + vec2(h21(i + o), h21(i + o + 17.)) - f; r.y *= stretch;
    float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; id = i + o; } else if (d < d2) d2 = d; }
  float edge = sqrt(d2) - sqrt(d1);
  float joint = 1. - smoothstep(.025, .085, edge);
  float s = h21(id + m*3.1);
  float shade = .8 + .3*s + .07*(vn(q*11.) - .5);
  shade *= .94 + .1*smoothstep(.1, .5, edge);
  return c * mix(1., mix(shade, .64, joint), fade);
}
// lage massa (phrygana, droog grasland): geen losse sprieten maar kussens en pollen die tegen elkaar aan groeien, met kale grond
// en grind ertussen. Zoals in de garrigue en de tuinen van Olivier Filippi: een mozaïek van bolle vormen in grijsgroen, olijf en brons,
// dicht in de holtes en op de noordflank, open op de ruggen. Van ver blijft de afwisseling over als een gevlekte textuur.
vec3 kussens(vec3 c, vec3 p, vec3 n, float m, float fw){
  bool ph = m > .5;
  float S = ph ? 1.1 : .5;
  float D = clamp((ph ? .62 : .7) + (vn(p.xz * .045 + 4.) - .5) * 1.1 + (vn(p.xz * .21 + 8.) - .5) * .4 + max(0., -n.z) * .18 - max(0., n.z) * .12 - (1. - n.y) * .25, .08, .95);
  float zomer = 1. - uGreenUp;
  vec3 grond = (ph ? mix(c, vec3(.43, .37, .26), .7) : c * vec3(.9, .86, .8)) * (.92 + .16 * vn(p.xz * .9 + 2.));   // kale grond: grijsbruin met grind, in het gras wat donkerder
  vec3 kGem = ph ? mix(vec3(.17, .20, .10), vec3(.24, .22, .14), zomer) : c * vec3(1.02, 1.03, .96);
  float bedekt = D * (ph ? .78 : .85);
  vec3 ver = mix(grond, kGem * .9, bedekt);                                 // gemiddelde: wat er veraf overblijft
  float fd = 1. - smoothstep(.12, .45, fw / S);
  if (fd <= 0.) return mix(c, ver, ph ? .9 : .5);
  vec2 g = p.xz / S, i = floor(g), f = fract(g);
  vec2 zon = normalize(uSunDir.xz + 1e-4); float sch = .45 / max(uSunDir.y, .35);
  float top = -1., inS = 0.; vec2 rel = vec2(0.); float hid = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y)), id = i + o; float h = h21(id + 5.3);
    if (h > D + .12) continue;                                              // hier groeit niets: open plek
    vec2 cc = o + .15 + .7 * vec2(h21(id + 1.7), h21(id + 9.1)) - f;
    float r = (.48 + .4 * h21(id + 3.3) * h21(id + 6.1)) * mix(.8, 1.3, D);
    vec2 q = -cc / r; float t = 1. - dot(q, q) + (vn(p.xz * 2.6 / S + h * 30.) - .5) * .7;   // grillige rand: kussens groeien in elkaar over
    if (t > top) { top = t; rel = q; hid = h21(id + 7.7); }
    vec2 qs = (-cc + zon * sch * r) / r; inS = max(inS, smoothstep(.15, -.1, dot(qs, qs) - 1.));   // slagschaduw op de grond, weg van de zon
  }
  vec3 uit = grond * (1. - (ph ? .3 : .12) * inS);
  if (ph) uit *= .9 + .16 * step(.72, h21(floor(p.xz * 5.)));             // grind: lichte steentjes
  vec3 kc;
  if (ph) { kc = hid < .3 ? vec3(.25, .30, .19) : hid < .55 ? vec3(.16, .19, .08) : hid < .75 ? vec3(.09, .12, .05) : hid < .9 ? vec3(.26, .20, .10) : vec3(.32, .33, .26);   // lineaire kleur (sRGB #8a957a, #6f7849, #545f3b, #8c7b57, #9a9c8c)   // salie-grijs, olijf, donker, brons, zilver
    kc = mix(kc, vec3(dot(kc, vec3(.33))) * vec3(1.12, 1., .8), zomer * .35); }
  else kc = c * mix(vec3(.94, .97, .9), vec3(1.05, 1.03, .97), hid);
  vec3 nn = normalize(vec3(rel.x, sqrt(max(0., top)) * 1.4 + .05, rel.y));
  float licht = ph ? .7 + .3 * max(0., dot(nn, normalize(uSunDir))) : .86 + .2 * max(0., dot(nn, normalize(uSunDir)));
  float fijn = vn(p.xz * 9. + hid * 40.) * .55 + vn(p.xz * 23. - hid * 17.) * .45;   // takjes en blad: geen gladde koepel maar een korrelige, donker gespikkelde massa
  kc *= licht * (.72 + .28 * smoothstep(0., .45, top)) * mix(.95, .62 + .62 * fijn, 1. - smoothstep(.015, .07, fw));   // takjes en blad van dichtbij
  vec3 dicht = mix(uit, kc, ph ? smoothstep(-.06, .06, top) : smoothstep(-.35, .35, top));
  return mix(c, mix(ver, dicht, fd), ph ? .9 : .5);
}
vec3 surf(vec3 base, float m, vec3 p, vec3 n, float baseY){
  vec3 dp = fwidth(p); float fw = max(max(dp.x, dp.y), dp.z) * uDetail;
  vec3 c = base;
  float big = vn(p.xz*.045 + p.y*.03) * .6 + vn(p.xz*.17) * .4;
  // wilde bodem (baseY > 999: de gladde helling zit erin) is nooit 'wand': anders sprong de textuur op een harde lijn waar de helling
  // steiler werd dan 57° (donkere, gladde vlekken met een scherpe rand); de steilte loopt daar zacht in via de steenkleur (nyS)
  bool vert = abs(n.y) < .55 && baseY < 999.;
  if (m < .5 || (m > .5 && m < 1.5)) { // gras en phrygana volgen het seizoen
    c = mix(c, uGrass * (m > .5 ? .86 : 1.), m > .5 ? .62 : .78);
    // na de eerste regens schiet het groen op, eerst in de holtes en op de noordflanken
    float gu = uGreenUp * smoothstep(.3, .7, vn(p.xz*.07) * .7 + vn(p.xz*.5) * .3 + max(0., -n.z) * .2);
    c = mix(c, vec3(.50, .62, .32) * (.9 + .2*vn(p.xz*2.3)), gu * (m > .5 ? .45 : .7));
  }
  c *= .84 + .3*big;
  if (!vert && m < 1.5) c = kussens(c, p, n, m, fw);
  // bodembloei: geen gemengde stippen maar vlekken van één soort (tientallen meters), dicht in de kern en dunner naar de rand.
  // Welke soort waar groeit, hangt af van de plek (grasland, phrygana, braakliggende akker); wanneer, van de plantenkalender.
  // Dichtbij losse bloemen in de kleur van die soort, veraf een zachte waas: de grond blijft groen of grijs, de kleur ligt erover.
  bool braak = m > 21.5 && m < 22.5;
  if (!vert && (m < 1.5 || braak) && uFlowers > 0.) {
    vec2 wq = p.xz * .016 + vec2(vn(p.xz * .05), vn(p.zx * .05 + 3.)) * .8;
    float sel = clamp((vn(wq + 21.) - .2) * 1.65, 0., .999);
    int sp = braak ? BBRAAK[int(sel * 3.)] : BVOLG[int(sel * 8.)];   // overal dezelfde vlekken; de plek (gras of phrygana) bepaalt hoe dicht
    float A = sp < 4 ? uBloeiA[sp] : uBloeiB[sp - 4];
    float fz2 = vn(p.xz * .03 + 9.) * .25; A = smoothstep(fz2, fz2 + .4, A);   // warme hoekjes eerst, niet overal tegelijk
    if (A > .002) {
      float dk = smoothstep(.25, .62, vn(p.xz * .07 + float(sp) * 13.)) * .8 + .2 * vn(p.xz * .4 + 5.);
      float cov = A * dk * BMAX[sp] * uFlowers * (braak ? 1.3 : m > .5 ? BHPHRY[sp] : BHGRAS[sp]);
      vec3 fc = BK[sp]; float vr = vn(p.xz * .05 + 31.);
      if (sp == 0) fc = vr < .45 ? fc : vr < .7 ? vec3(.45, .22, .6) : vec3(.93, .9, .92);   // anemonen: per vlek rood, paars of wit
      if (sp == 1 && vr > .6) fc = vec3(.95, .92, .72);                                         // ganzenbloem: ook de bleke vorm
      if (sp == 5 && vr > .55) fc = vec3(.94, .92, .88);                                        // cistus: roze of wit
      if (sp == 7 && vr > .6) fc = vec3(.95, .82, .2);                                          // herfst: krokus lila of sternbergia geel
      float G = BKOR[sp]; vec2 cl = floor(p.xz / G); vec2 f2 = fract(p.xz / G) - .5 - (vec2(h21(cl + 3.1), h21(cl + 7.7)) - .5) * .5;
      float on = step(1. - cov, h21(cl + float(sp) * 1.7)), rad = .13 + .1 * h21(cl + 9.3);
      float dot1 = (1. - smoothstep(rad * .6, rad, length(f2))) * on;
      float nr = 1. - smoothstep(.12 * G * 4., .5 * G * 4., fw), heelDicht = smoothstep(.003, .012, fw);   // van heel dichtbij nemen de echte bloemetjes het over
      vec3 fk = fc * (.82 + .3 * h21(cl + 5.)); fk = mix(fk, vec3(dot(fk, vec3(.33))), .1);
      c = mix(c, fk, dot1 * nr * heelDicht * .9);
      c = mix(c, fc, cov * BVER[sp] * (1. - nr * .7));   // veraf: de waas; dichtbij een vleugje tussen de bloemen
    }
  }
  if (vert && m >= 9.5 && m < 21.5) {
    vec2 t = normalize(vec2(-n.z, n.x) + 1e-5); float u = dot(p.xz, t), v = p.y;
    if (m < 10.5) { // rotswand: lagen en spleten; u loopt door over de vlakken heen (geen zuilen met elk een eigen patroon)
      u = p.x * .73 + p.z * .68 + vn(p.xz * .21) * 3.;
      float f = 1. - smoothstep(.05, .4, fw);
      float st = vn(vec2(u*.35, v*2.2)); float cr = smoothstep(.64, .72, vn(vec2(u*1.3, v*.5)));
      c *= mix(1., (.86 + .24*st) * (1. - .2*cr), f);
      c *= .85 + .15*smoothstep(0., 1.4, v - baseY);
      // begroeiing op de rotswand naar de ligging: op de zonkant korstmos in oranje-gele en grijze vlekken, op de schaduwkant
      // groen mos onderaan en donkere sijpelstrepen waar water langs de wand loopt
      float zonK = smoothstep(-.1, .6, n.z), f3 = 1. - smoothstep(.05, .5, fw);
      float lic = smoothstep(.62, .7, vn(vec2(u, v) * 7.3 + 11.)) * smoothstep(.5, .8, vn(vec2(u, v) * .35 + 3.)) * f3;
      c = mix(c, mix(vec3(.74, .58, .34), vec3(.70, .70, .65), smoothstep(.4, .6, vn(vec2(u, v) * .6))), lic * (.08 + .2 * zonK));
      float strk = smoothstep(.6, .8, vn(vec2(u * 2.2, v * .12))) * smoothstep(0., 3., v - baseY);
      c *= 1. - strk * (.08 + .26 * (1. - zonK));
      float mos = smoothstep(.42, .72, vn(vec2(u, v) * .9 + 4.)) * (1. - zonK) * (1. - smoothstep(0., 2.6, v - baseY - vn(vec2(u * .5, 1.)) * 1.5));
      c = mix(c, vec3(.36, .44, .24) * (.8 + .3 * vn(vec2(u, v) * 4.)), mos * .55 * (.45 + uGreenUp * .55));
    } else if (m < 11.5) { c = rubble(c, vec2(u, v), .42, m, fw, 1.7); }
    else if (m < 12.5) { c *= .9 + .2*vn(vec2(u*2., v*3.)); }
    else if (m < 13.5) { c = courses(c, u, v, .32, .7, .045, m, fw, 0.); }
    else if (m < 14.5) { c = courses(c, u, v, .52, 1.15, .06, m, fw, 1.); }
    else if (m < 15.5) { c = rubble(c, vec2(u, v), .36, m, fw, 1.4); }
    else if (m > 16.5 && m < 17.5) { // kalk (gewit): proper, de bewoners witten geregeld opnieuw; alleen onderaan wat opspattend vuil
      float hB = v - baseY, f = 1. - smoothstep(.05, .3, fw);
      float vuil = (1. - smoothstep(.05, .55 + .25 * vn(vec2(u * .7, 3.1)), hB)) * f;
      c *= .975 + .035 * vn(vec2(u, v) * 3.);
      c = mix(c, c * vec3(.86, .84, .8), vuil * .7);
      // oude kalk schilfert in vlekken: de steen komt door, het meest bovenaan de muur (Santorini-referentie, Thomas 22 dec)
      float oudK = vAlt.r > 1.5 ? clamp(vAlt.r - 2., 0., 1.) : 0.;
      if (oudK > .05) { float sch = smoothstep(.84 - .22 * oudK, .87 - .22 * oudK, vn(vec2(u, v) * 1.4) * .75 + vn(vec2(u, v) * 6.) * .25 + clamp(hB - 1.5, 0., 2.) * .05) * f;
        c = mix(c, rubble(vec3(.56, .5, .42), vec2(u, v), .3, 11., fw, 1.3), sch * .85); }
    }
    else if (m < 17.5) { // pleister en kalk: vlekken waar de pleister loskomt
      float f = 1. - smoothstep(.05, .3, fw);
      float pch = smoothstep(.87 - .12*gAge, .91 - .12*gAge, vn(vec2(u, v)*1.6) + (1.6 - (v - baseY))*.08);
      vec3 stone = rubble(c*.8, vec2(u, v), .34, m, fw, 1.5);
      c *= .94 + .1*vn(vec2(u, v)*5.);
      c = mix(c, stone, pch*f);
    } else if (m < 19.5) { c *= .88 + .2*vn(vec2(u*12., v*.8)); }
    else if (m > 20.5) { // vers gehakt front: uitgenomen blokken en houwsporen
      c = courses(c, u, v, .6, 1.3, .035, m, fw, 0.);
      float f = 1. - smoothstep(.02, .12, fw);
      c *= 1. - .07*step(.55, fract((u*.7 + v)*7.)) * f;
    }
    // strepen onder de dakrand, vochtband onderaan, korstmos op het noorden
    float f2 = 1. - smoothstep(.05, .5, fw);
    // verwering groeit met de leeftijd van de muur (gAge 0 = net gebouwd, 1 = eeuwen oud)
    float ag = (m > 16.5 && m < 17.5) ? gAge * .12 : gAge;   // kalk wordt geregeld opnieuw gewit: nauwelijks verwering
    if (m > 10.5 && m < 19.5) c *= 1. + .06*(1. - smoothstep(0., .15, ag));
    c *= 1. - (.03 + .15*ag)*smoothstep(.55, .9, vn(vec2(u*2.5, v*.25))) * f2;
    float hb = p.y - baseY;
    if (m > 10.5) c *= mix(.92 - .2*ag, 1., smoothstep(0., .4 + .6*ag, hb + .25*(vn(vec2(u*3., 0.)) - .5)));
    if (n.z < -.35) { float l = smoothstep(.62 - .1*ag, .78 - .1*ag, vn(p.xy*2.3 + p.z)) * f2; c = mix(c, vec3(.78, .62, .3)*c.g*1.6, l*(.08 + .45*ag)); }
    if (n.z > .35 && m > 10.5 && m < 19.5) { float lum = dot(c, vec3(.333)); c = mix(c, vec3(lum)*1.07, .25*ag); }
    if (m > 12.5 && m < 19.5) { float cr = smoothstep(.7, .74, vn(vec2(u, v)*3.3)) * f2 * ag; c *= 1. - .25*cr; }
  } else if (!vert) {
    float f = 1. - smoothstep(.03, .25, fw);
    if (m < 1.5) { c *= mix(1., .84 + .3*vn(p.xz*3.1), f); if (m > .5) c *= mix(1., .8 + .25*smoothstep(.5, .8, vn(p.xz*1.7)), f); }
    else if (m < 2.5) { c *= mix(1., .8 + .3*vn(p.xz*1.3) - .2*smoothstep(.68, .72, vn(p.xz*.9)), f);
      // korstmos op kale rots: rozetten in grijs en oranje-geel, meer op de zonkant; mos in de holtes van de schaduwkant
      vec2 gq = p.xz * 1.7; vec2 gid = floor(gq); float gr = h21(gid), gd = length(fract(gq) - .5 - (vec2(h21(gid + 3.), h21(gid + 7.)) - .5) * .7);
      float on = step(.86, gr) * smoothstep(.45, .7, vn(p.xz * .4 + 9.)) * (1. - smoothstep(.06, .2 + .14 * h21(gid + 5.), gd)) * f;
      c = mix(c, gr > .92 ? vec3(.78, .6, .34) : vec3(.74, .73, .68), on * .32);
      c = mix(c, vec3(.4, .47, .27), smoothstep(.55, .8, vn(p.xz * .6 + 2.)) * smoothstep(.1, .5, -n.z) * .4 * f); }
    else if (m < 3.5) { c *= mix(1., .86 + .14*sin((p.x*.8 + p.z*.6)*7.), f); c *= .92 + .1*vn(p.xz*4.); }
    else if (m < 4.5) { c *= mix(1., .9 + .16*vn(p.xz*6.) - .12*step(.85, h21(floor(p.xz*5.))), f); }
    else if (m < 5.5 || (m > 7.5 && m < 8.5)) { c = rubble(c, p.xz, m > 7.5 ? .55 : .7, m, fw, 1.); }
    else if (m < 6.5) { vec2 g = p.xz*3.5; vec2 id = floor(g); float s = h21(id); float d = length(fract(g) - .5 - (vec2(h21(id+7.), h21(id+3.)) - .5)*.4); c *= mix(1., mix(.78, 1.12, s) * mix(1., .75, smoothstep(.28, .42, d)), f); }
    else if (m < 7.5) { c *= mix(1., .92 + .1*vn(p.xz*7.), f); }
    else if (m > 8.5 && m < 9.5) { // akker: voren langs de hoogtelijn, gewas volgens het seizoen
      vec2 d = vec2(cos(baseY), sin(baseY)); float s = dot(p.xz, vec2(-d.y, d.x));
      float fu = 1. - smoothstep(.04, .25, fw), furrow = .5 + .5*sin(s * 6.2832 / .75);
      vec3 soil = c * (.84 + .22*furrow*fu);
      vec3 crop = uCrop * (.9 + .15*vn(p.xz*.6)) * (.93 + .1*furrow*fu);
      float cov = clamp(uCropCover + .2*(vn(p.xz*.35) - .5), 0., 1.);
      c = mix(soil, crop, cov);
    }
    else if (m > 24.5 && m < 25.5) { // weide: kort afgegraasd gras, egaal van ver; veepaadjes langs de hoogtelijn, donkere pollen (biezen, distels), groenere mestplekken
      c = mix(c, uGrass, .5);
      c = mix(c, vec3(.16, .3, .07) * (.9 + .2 * vn(p.xz * 1.9)), uGreenUp * (.45 + .25 * vn(p.xz * .08)));
      vec2 d = vec2(cos(baseY), sin(baseY)); float s = dot(p.xz, vec2(-d.y, d.x));
      float pad = smoothstep(.86, .97, sin(s * 6.2832 / 2.4 + vn(p.xz * .25) * 5.)) * smoothstep(.35, .65, vn(p.xz * .1 + 5.));
      c = mix(c, c * vec3(1.12, 1., .78) + vec3(.03, .025, .01), pad * .6 * f);
      float pol = smoothstep(.66, .72, vn(p.xz * 1.3 + 3.)) * smoothstep(.4, .6, vn(p.xz * .2 + 9.)); c *= mix(1., .78, pol * f);
      float mest = smoothstep(.76, .8, vn(p.xz * .45 + 17.)); c = mix(c, c * vec3(.86, 1.1, .78), mest * .45);
      c *= .96 + .08 * vn(p.xz * 4.7);
    }
    else if (m > 25.5 && m < 26.5) { // boomgaard: de grond tussen de rijen wordt bewerkt; in het natte seizoen groeit er kruid en groenbemester, in de zomer ligt ze kaal en geploegd
      vec2 d = vec2(cos(baseY), sin(baseY)); float s = dot(p.xz, vec2(-d.y, d.x));
      float voor = .5 + .5 * sin(s * 6.2832 / .8 + vn(p.xz * .3) * 2.);
      vec3 grond = c * (.86 + .14 * vn(p.xz * 1.3)) * (.88 + .2 * voor * f);
      float groen = clamp(uGreenUp * 1.15 - .15 + (vn(p.xz * .35) - .5) * .5 + (1. - voor) * .15, 0., 1.);
      vec3 kruid = mix(uGrass, vec3(.16, .3, .07), uGreenUp * .6) * (.85 + .3 * vn(p.xz * 3.3));
      c = mix(grond, kruid, groen * .85);
      c = mix(c, c * vec3(1.05, .98, .88), smoothstep(.6, .8, vn(p.xz * .9 + 4.)) * .3 * (1. - groen));   // stoppels en droog kruid
    }
    else if (m > 23.5 && m < 24.5) { // zoutpannen: rechthoekige bekkens, water of witte korst, lage dammetjes
      vec2 g = p.xz / vec2(2.3, 1.7); vec2 id = floor(g), f = fract(g); float r = h21(id);
      float dam = 1. - smoothstep(.0, .06, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)));
      float crust = smoothstep(.35, .75, r + .35*uCropCover - .2 + .15*vn(p.xz*2.));
      vec3 brine = mix(vec3(.62, .72, .74), vec3(.78, .66, .66), step(.8, r)) * (.9 + .1*vn(p.xz*3.));
      vec3 salt = vec3(.95, .94, .9) * (.93 + .07*vn(p.xz*9.));
      c = mix(mix(brine, salt, crust), c * .8, dam);
    }
    else if (m > 22.5 && m < 23.5) { // moestuin: bedden met gewas en paadjes, altijd wat groen (er wordt water gedragen)
      vec2 d = vec2(cos(baseY), sin(baseY)); float s = dot(p.xz, vec2(-d.y, d.x)), t = dot(p.xz, d);
      float bed = step(.28, fract(s / 1.1));
      float plant = smoothstep(.45, .7, vn(vec2(s * 3.1, t * 3.1)) + .25*bed) * bed;
      vec3 green = mix(vec3(.42, .52, .30), vec3(.55, .6, .36), vn(p.xz*1.7)) * (.85 + .3*vn(p.xz*6.));
      c = mix(c * (.85 + .15*bed), green, plant * mix(1., .9, fw));
    }
    else if (m > 21.5 && m < 22.5) { c = mix(c, uGrass*.95, .45 + .3*vn(p.xz*.5)); c *= mix(1., .85 + .3*vn(p.xz*3.), f); }
    else if (m > 17.5 && m < 18.5) { c *= mix(1., .9 + .12*vn(p.xz*4.) - .1*smoothstep(.7, .73, vn(p.xz*2.)), f); }
    else if (m > 16.5 && m < 17.5 && vAlt.r > 1.5) {   // gewelf en dakranden: daar schilfert oude kalk het eerst (regen, zon)
      float oudK = clamp(vAlt.r - 2., 0., 1.), sch = smoothstep(.8 - .26 * oudK, .83 - .26 * oudK, vn(p.xz * 1.4) * .75 + vn(p.xz * 6.) * .25) * f;
      c = mix(c, rubble(vec3(.56, .5, .42), p.xz, .3, 11., fw, 1.3), sch * .85 * step(.05, oudK)); }
    else if (m > 26.5 && m < 27.5) {   // hooi: overlappende lagen (elke laag werpt een smalle schaduw op de volgende), fijne halmen schuin naar beneden
      float hs = p.y * 3.6 + .35*vn(p.xz*2.3) + .2*vn(p.xz*7.1), lg = fract(hs), ri = floor(hs);
      float halm = vn(vec2((p.x - p.z) * 23. + p.y * 4., (p.x + p.z) * 3.1)) * .6 + vn(vec2((p.x + p.z) * 41., p.y * 9.)) * .4;
      c *= (.76 + .3 * smoothstep(.0, .55, lg) - .06 * smoothstep(.85, 1., lg)) * (.86 + .26 * halm) * (.93 + .14 * h11(ri + 7.));
      c = mix(c, c * vec3(.9, .95, .78), .35 * vn(p.xz * .9 + ri));   // hier en daar wat groener of vergrijsd hooi
    }
    if (m > 12.5 && m < 19.5) c *= mix(1., .84 + .2*vn(p.xz*2.7), f*gAge);
    float nyS = baseY > 999. ? baseY - 1000. : n.y;
    if (m < 2.5) { float st = smoothstep(.95, .35, nyS + .12*(vn(p.xz*.5) - .5));   // steil: kale steen in de kleur van de eigen rots, wat lichter; zacht verloop, geen harde grens
      c = mix(c, mix(c * 1.3 + vec3(.03), vec3(.74, .68, .58), .3) * (.88 + .2*vn(p.xz*2.1 + p.y)), st * .7); }
    if (n.z < -.3 && m < 3.) { float l = smoothstep(.7, .8, vn(p.xz*2.6)) * f; c = mix(c, vec3(.82, .66, .32), l*.35); }
    // sneeuw op vlakke delen boven de sneeuwgrens
    float sn = smoothstep(uSnow, uSnow + 6., p.y + 4.*vn(p.xz*.2)) * smoothstep(.55, .85, nyS);
    c = mix(c, vec3(.93, .93, .95), sn);
  }
  c *= 1. - uWet*.22;
  return c;
}
// onbekend land: ontkleurd en in een zachte, trage nevel (geen zwarte rand); gezien land half; goed gekend land gewoon
vec3 kenLaag(vec3 c, vec3 p){
  if (uKenOn < .5) return c;
  vec2 ts = vec2(textureSize(uKen, 0)); float rowf = p.z / uWeerMap.y * ts.y, colf = p.x / uWeerMap.x * ts.x - .5 * mod(floor(rowf + .5), 2.);
  float k = texture2D(uKen, (vec2(colf, rowf) + .5) / ts).r;
  float n = vn(p.xz * .035 + uTime * vec2(.006, .003)) * .6 + vn(p.xz * .11 - uTime * .01) * .4;
  float u = clamp(1. - k * 1.15 + (n - .5) * .35, 0., 1.);
  vec3 g = vec3(dot(c, vec3(.3, .55, .15)));
  vec3 mist = vec3(.86, .84, .79) * (.75 + .25 * max(uSunDir.y, 0.));
  // uKenKleur 0 = grijswit (zoals vroeger), .5 = de kleur van begroeiing en gesteente schemert door, 1 = bijna volle kleur onder een lichte sluier
  c = mix(c, g * vec3(1.03, 1., .95), smoothstep(.15, .6, u) * max(.05, .85 - uKenKleur));
  return mix(c, mist, smoothstep(.45, 1., u) * (max(.08, .55 - .6 * uKenKleur) + (.25 - .2 * uKenKleur) * n));
}
// het weer op elk oppervlak: sneeuw op wat naar boven kijkt (ook daken en kruinen), rijp in de ochtend, water en modder na een overstroming,
// en het land dat groener blijft waar de bodem vocht houdt (dalen, slib) en verdort op de kammen
vec3 weerLaag(vec3 c, vec3 p, vec3 n, float m, float isTerr, float fw){
  if (uWeerOn < .5) return c;
  // het raster is odd-r: oneven rijen liggen een halve cel opzij; de textuur volgt de rijen, dus schuif x mee
  vec2 ts = vec2(textureSize(uWeer, 0)); float rowf = p.z / uWeerMap.y * ts.y, colf = p.x / uWeerMap.x * ts.x - .5 * mod(floor(rowf + .5), 2.);
  vec2 uv = (vec2(colf, rowf) + .5) / ts;
  vec4 wx = texture2D(uWeer, uv);
  float up = smoothstep(.35, .75, n.y), nz = vn(p.xz * .9) * .6 + vn(p.xz * 3.7) * .4;
  // groen en droog (alleen bodem: gras, akker, kale grond; niet op steen of muren)
  if (isTerr > .5 && m < 2.5) { float g = wx.a * 2. - 1.;
    c = mix(c, c * vec3(1.1, 1.02, .78) + vec3(.04, .03, 0.), clamp(-g, 0., 1.) * .55);
    c = mix(c, c * vec3(.82, 1.02, .74), clamp(g, 0., 1.) * .45 * up); }
  // modder en slib: grijsbruin, glanzend nat, met opgedroogde barsten als het water weg is
  float mud = wx.b * isTerr * smoothstep(.2, .6, wx.b + (nz - .5) * .5);
  c = mix(c, vec3(.44, .38, .30) * (.8 + .3 * nz), mud * .85);
  // overstromingswater: bruin, troebel; het vult eerst de laagste plekken
  float wat = wx.g * isTerr * smoothstep(.15, .3, wx.g + (nz - .5) * .2) * smoothstep(.6, .85, n.y);
  float rip = vn(p.xz * 1.6 + uTime * vec2(.35, .12)) * .6 + vn(p.xz * 4.3 - uTime * .4) * .4;
  vec3 wc = mix(vec3(.46, .41, .32), mix(uSkyTop, vec3(.92, .9, .84), .45), .42 + .3 * smoothstep(.55, .8, rip));   // troebel, de lucht spiegelt erin
  c = mix(c, wc, wat * .95);
  // rijp: een fijne witte waas op gras en daken, alleen 's ochtends (uFrost)
  c = mix(c, vec3(.86, .89, .92), uFrost * up * smoothstep(.45, .75, nz) * .6);
  // sneeuw: dun = vlekkerig (het gras en de stenen steken erdoor), dik = alles wit; aan de randen van een cel loopt het zacht over
  float sd = wx.r, cov = smoothstep(.03, .4, sd + (nz - .5) * .35 * (1. - smoothstep(.4, .8, sd)));
  if (m > 29.5) cov *= smoothstep(.45, .7, nz + min(sd, 1.) * .2) * .8;   // kruinen: sneeuw blijft op de bovenkant liggen, niet overal
  float sn = cov * smoothstep(.3, .7, n.y + sd * .4);
  vec3 sc = vec3(.88, .89, .92) * (.94 + .06 * vn(p.xz * 6.)); sc = mix(sc, sc * vec3(.86, .9, 1.02), 1. - up);   // blauwig in de schaduwkanten
  return mix(c, sc, sn);
}
// droogte: kale, bleke korst en krimpscheuren in klei en aarde (akkers, braak, weide, vlakke grond); veelhoeken van 30 tot 90 cm,
// bij grote droogte bredere spleten en een tweede, fijner net; opgekrulde randen vangen licht. Nat land barst niet.
float barstNet(vec2 q){ vec2 i = floor(q), f = fract(q); float d1 = 8., d2 = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); vec2 r = o + .15 + .7*vec2(h21(i + o), h21(i + o + 17.)) - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return sqrt(d2) - sqrt(d1); }
vec3 droogLaag(vec3 c, vec3 p, vec3 n, float m){
  if (uDroog < .01 || uSpelOn < .5) return c;
  float gv = m < .5 ? .6 : (m > 2.5 && m < 3.5) ? 1. : (m > 3.5 && m < 4.5) ? .45 : (m > 8.5 && m < 9.5) ? (1. - uCropCover * .6) : (m > 21.5 && m < 22.5) ? .9 : (m > 22.5 && m < 23.5) ? .25 : (m > 11.5 && m < 12.5) ? .5 : (m > 24.5 && m < 25.5) ? .6 : (m > 25.5 && m < 26.5) ? .85 : 0.;
  if (gv <= 0.) return c;
  vec2 ts = vec2(textureSize(uSpel, 0)); float rowf = p.z / uWeerMap.y * ts.y, colf = p.x / uWeerMap.x * ts.x - .5 * mod(floor(rowf + .5), 2.);
  vec4 sp = texture2D(uSpel, (vec2(colf, rowf) + .5) / ts);
  float up = smoothstep(.78, .95, n.y), d = uDroog * gv * up * (.2 + .8 * sp.a) * (1. - clamp(uWet * 2.5, 0., 1.)) * (1. - sp.g);
  if (uWeerOn > .5) { vec2 ws = vec2(textureSize(uWeer, 0)); float wr = p.z / uWeerMap.y * ws.y, wc = p.x / uWeerMap.x * ws.x - .5 * mod(floor(wr + .5), 2.); vec4 wx = texture2D(uWeer, (vec2(wc, wr) + .5) / ws);
    d *= 1. - clamp(wx.a * 2. - 1., 0., 1.) * .7 - min(wx.g * 3., 1.) * .3; d = max(d, wx.b * up * uDroog * 1.3); }
  // in de weide alleen op de kale plekken, die groeien mee met de droogte
  if (m < .5) { float pat = vn(p.xz * .16 + 3.) * .65 + vn(p.xz * .7) * .35; d *= smoothstep(.72 - .4 * d, .8 - .4 * d, pat); }
  if (d < .02) return c;
  vec3 dp = fwidth(p); float fw = max(max(dp.x, dp.z), dp.y) * uDetail, near = 1. - smoothstep(.03, .22, fw);
  float nz = vn(p.xz * 1.9);
  vec3 korst = mix(vec3(.74, .62, .46), vec3(.66, .55, .42), vn(p.xz * .35)) * (.92 + .16 * nz);   // bleke, stoffige korst; klei iets roder
  c = mix(c, mix(c, korst, .55 + .2 * sp.a), smoothstep(.05, .55, d));
  vec2 warp = vec2(vn(p.xz * .7), vn(p.zx * .7 + 5.)) * .7 + vec2(vn(p.xz * 2.3), vn(p.zx * 2.3 + 3.)) * .18;
  float sz = mix(.95, .42, smoothstep(.2, 1., d)) , e1 = barstNet(p.xz / sz + warp), w1 = (.02 + .09 * d) * (.55 + .9 * vn(p.xz * 1.7 + 2.));
  float sc = 1. - smoothstep(w1, w1 + .035, e1);
  float lip = smoothstep(w1, w1 + .03, e1) * (1. - smoothstep(w1 + .03, w1 + .12, e1));
  float e2 = barstNet(p.xz / (sz * .38) + warp * 2. + 9.), fijn = (1. - smoothstep(.03, .06, e2)) * smoothstep(.45, .85, d) * .7;
  float sp2 = max(sc, fijn) * near * smoothstep(.08, .35, d);
  c *= 1. + .1 * lip * near * smoothstep(.2, .6, d);
  c = mix(c, c * vec3(.34, .28, .23), sp2);
  c *= 1. - .08 * d * (1. - near);   // veraf: de spleten worden een fijne, donkere korrel
  return c;
}
// het spel op de grond: vertrapt gras (verkeer) en het natte groen rond een bron; alleen op de bodem
// afspoeling over de jaren: waar een helling kaal ligt (gekapt, begraasd, betreden, geploegd) spoelt de regen de grond weg.
// Eerst fijne geultjes die de helling af lopen, dan bloot rood-bruine grond en steen ertussen; aan de voet een lichte waaier van
// afgezette grond. Begroeiing en terrassen houden de grond vast; waar het land weer dichtgroeit, verdwijnen de sporen langzaam.
vec2 erosOp(vec2 q){ vec2 ts = vec2(textureSize(uEros, 0)); float rowf = q.y / uWeerMap.y * ts.y, colf = q.x / uWeerMap.x * ts.x - .5 * mod(floor(rowf + .5), 2.);
  return texture2D(uEros, (vec2(colf, rowf) + .5) / ts).rg; }
vec3 erosieLaag(vec3 c, vec3 p, vec3 n, float m){
  if (uErosOn < .5) return c;
  // enkel op grond (gras, maquis, aarde, velden), niet op kale rots: daar valt niets af te spoelen
  if (!((m < 1.5) || (m > 2.5 && m < 9.5) || (m > 21.5 && m < 23.5) || (m > 24.5 && m < 26.5))) return c;
  // zacht bemonsterd: vijf tikken rond het punt met wat ruis, zodat de afspoeling niet de zeshoeken en rijen van het raster toont
  vec2 j = (vec2(vn(p.xz * .3), vn(p.zx * .3 + 5.)) - .5) * 3.;
  vec2 e = (erosOp(p.xz + j) * 2. + erosOp(p.xz + j + vec2(2.2, 0.)) + erosOp(p.xz + j - vec2(2.2, 0.)) + erosOp(p.xz + j + vec2(0., 2.2)) + erosOp(p.xz + j - vec2(0., 2.2))) / 6.;
  if (e.r + e.g < .01 || n.y < .45) return c;   // niet op wanden en de snede van de maquette
  float hel = smoothstep(.02, .14, 1. - n.y);
  vec2 neer = normalize(n.xz + 1e-5), dw = vec2(-neer.y, neer.x);
  float u = dot(p.xz, dw), v = dot(p.xz, neer), wr = vn(vec2(u, v) * .25) * 2.4;
  float lijn = abs(vn(vec2(u * .7 + wr, v * .08)) - .5), geul = 1. - smoothstep(.03, .07 + .12 * e.r, lijn);
  float rs = e.r * hel;
  // kleuren uit de eigen grond: kaal wordt de bodem iets lichter en warmer (de humus is weg), de geultjes iets donkerder; niet zwart of roestrood
  vec3 kaal = mix(c, vec3(dot(c, vec3(.33))) * vec3(1.15, 1., .82) + vec3(.03, .02, 0.), .7) * (.9 + .2 * vn(p.xz * 3.1));
  c = mix(c, kaal, smoothstep(0., .6, rs) * .65 * smoothstep(.25, .6, vn(p.xz * .35 + 11.) * .7 + e.r * .5));
  c = mix(c, c * vec3(.8, .74, .68), geul * smoothstep(.08, .45, rs) * .6);
  c = mix(c, mix(c, vec3(.54, .42, .26), .5) * (.9 + .2 * vn(p.xz * .8)), e.g * .45 * smoothstep(.85, .97, n.y));   // afgezette grond aan de voet
  return c;
}
vec3 spelLaag(vec3 c, vec3 p, vec3 n, float m){
  if (uSpelOn < .5) return c;
  bool bodem = m < 2.5 || (m > 24.5 && m < 26.5), wand = m > 9.5 && m < 10.5 || m > 20.5 && m < 21.5;
  if (!bodem && !wand) return c;
  vec2 ts = vec2(textureSize(uSpel, 0)); float rowf = p.z / uWeerMap.y * ts.y, colf = p.x / uWeerMap.x * ts.x - .5 * mod(floor(rowf + .5), 2.);
  vec4 sp = texture2D(uSpel, (vec2(colf, rowf) + .5) / ts);
  float nz = vn(p.xz * 1.3) * .6 + vn(p.xz * 5.1) * .4, up = smoothstep(.5, .8, n.y);
  // vers werk: een pas gehakte rotswand is licht en schoon en vergrijst met de jaren; omgewoelde grond is kaal en bruin tot het gras terugkomt
  float vs = sp.b;
  if (m > 20.5) return mix(c * vec3(.7, .69, .66), min(c * 1.12 + vec3(.05), vec3(.97)), vs);   // groevewand: oud = vergrijsd, vers = wit
  if (wand || (m > 1.5 && m < 24.5)) { c = mix(c, min(c * 1.22 + vec3(.1, .09, .07), vec3(.97)), vs * .75); if (wand) return c; }   // vers breukvlak in rots
  else
  c = mix(c, vec3(.56, .45, .33) * (.85 + .3 * vn(p.xz * 2.7)), vs * smoothstep(.15, .5, vs + (nz - .5) * .5) * .85);
  // nat: donker, vol groen, met plekjes mos en biezen; het water houdt het groen ook in de zomer
  float nat = sp.g * smoothstep(.1, .5, sp.g + (nz - .5) * .6) * up;
  c = mix(c, vec3(.25, .43, .17) * (.8 + .4 * nz), nat * .9);
  // vertrapt: het gras wordt korter en geler, dan verschijnt kale, aangestampte grond in vlekken die samen een spoor vormen
  float vt = sp.r * up, kaal = smoothstep(.3, .7, vt + (nz - .5) * .5);
  c = mix(c, c * vec3(1.08, 1., .76) + vec3(.04, .03, 0.), smoothstep(.04, .3, vt) * .7);
  c = mix(c, vec3(.55, .46, .35) * (.85 + .3 * vn(p.xz * 3.3)), kaal * .92);
  // dorpsgrond: een rafelige rand (ruis), binnenin vlakken van aangestampte grond of platte stenen met lichte voegen
  float erf = smoothstep(.86, .95, sp.r + (nz - .5) * .1) * up * (.55 + .45 * smoothstep(.9, .99, sp.r));   // loopt uit in de grond: aan de rand dun en onderbroken
  if (erf > .001) { vec2 q = p.xz * vec2(.8, 1.15); q.x += floor(q.y) * .5 + vn(vec2(floor(q.y) * 3.1, 7.)) * .7; vec2 f = fract(q) - .5; f += (vec2(vn(q * 2.3), vn(q.yx * 2.3)) - .5) * .12;   // platte stenen in verspringende rijen, ongelijk
    float voeg = smoothstep(.41, .49, max(abs(f.x), abs(f.y)));
    vec3 ek = uErfKl * (.9 + .2 * vn(floor(q) * 1.7)); ek = mix(ek, mix(ek * .8, vec3(.9, .89, .86), uErfVoeg), voeg * .55 * step(.001, uErfVoeg + uErfSteen));
    c = mix(c, ek, erf * .9); }
  return c;
}
`;
// luchtperspectief: nevel die in de dalen hangt, verre dingen verliezen contrast en kleur en worden blauwer,
// tegen de zon in wordt de nevel lichter en warmer (strooiing)
const FOG_AP = /* glsl */`
#ifdef USE_FOG
{ vec3 V = vWP - cameraPosition; float d = length(V); vec3 dir = V / max(d, 1e-3);
  float H = 42., y0 = max(cameraPosition.y, 0.), y1 = max(vWP.y, 0.);
  float k0 = exp(-y0 / H), k1 = exp(-y1 / H);
  float hf = abs(y1 - y0) > .5 ? (k0 - k1) * H / (y1 - y0) : k1;
  hf = .4 + 1.25*hf;
  float od = fogDensity * d * hf;
  float fogF = 1. - exp(-od*od);
  // luchtperspectief per kleur: blauw licht wordt het sterkst verstrooid, dus verre dingen worden blauwer en vlakker (Rayleigh);
  // rond de zon een warme gloed van stof en vocht (Mie, sterk voorwaarts). Laag in de dalen hangt meer waas dan op de toppen (hf).
  { vec3 T = exp(-d * uAP * hf * vec3(.62, .86, 1.3));
    float mu = dot(dir, uSunDir), g = .7, mie = (1. - g*g) / pow(1. + g*g - 2.*g*mu, 1.5);
    float zon = smoothstep(-.05, .15, uSunDir.y);
    vec3 inS = uSkyTop * .75 * (1. + .35 * mu * mu) + uSunHaze * mie * .06 * zon;
    float lum = dot(gl_FragColor.rgb, vec3(.299, .587, .114));
    vec3 ver = mix(gl_FragColor.rgb, vec3(lum), .25 * (1. - T.g));   // verre kleuren verbleken iets
    gl_FragColor.rgb = mix(gl_FragColor.rgb, ver * T + inS * (1. - T), .62); }
  // lichtbundels: langs de kijklijn wordt de schaduwkaart van de zon afgetast; waar de lucht in de zon ligt, licht het stof op,
  // waar een kruin of klif schaduw werpt, blijft het donker: zo vallen bundels door de bomen en langs de rotsen
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  if (uVolum > 0.) {
    float L = min(d, uVolumD), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), lit = 0.;
    for (int k = 0; k < 8; k++) { vec3 q = cameraPosition + dir * L * (float(k) + j) / 8.; vec4 sc = uSchMat * vec4(q, 1.);
      lit += (sc.x > 0. && sc.x < 1. && sc.y > 0. && sc.y < 1. && sc.z < 1.) ? texture(directionalShadowMap[0], vec3(sc.xy, sc.z - .0015)) : 1.; }
    lit /= 8.;
    float mu2 = dot(dir, uSunDir), g2 = .55, ph = (1. - g2*g2) / pow(1. + g2*g2 - 2.*g2*mu2, 1.5);
    // bij regen en onweer is er geen zon voor bundels (uWet); het dimmen in de schaduw is één factor voor alle kleuren, anders gaf de
    // ruis van de aftasting (j) per kanaal een andere afkapping: gekleurde spikkels (Thomas 21 dec, onweer op de iPhone)
    float dens = (1. - exp(-L * .006 * hf * (1. + uMist * 2.5 + uRook.w * 1.5))) * smoothstep(-.02, .12, uSunDir.y) * (1. - clamp(uWet * 2.2, 0., 1.));
    float kv = uVolum * min(dens * ph, 3.) * .22;
    gl_FragColor.rgb = gl_FragColor.rgb * (1. - min(.25, kv * max(0., .35 - lit) * 1.2)) + uSunHaze * kv * max(0., lit - .35);   // de schaduw in de nevel dimt hoogstens een kwart
  }
  #endif
  // rookwaas: boven een dorp waar gestookt wordt hangt een lage, warme grijze waas (Bruegel): het stuk van de kijklijn binnen
  // de kring rond het dorp en onder de rooklaag telt; tegen de zon in licht de waas op
  if (uRook.w > 0.) {
    vec2 o = cameraPosition.xz - uRook.xy; vec2 dx = dir.xz; float a2 = max(dot(dx, dx), 1e-4), tm = -dot(o, dx) / a2;
    float dm2 = dot(o + dx * tm, o + dx * tm), half_ = sqrt(max(0., uRook.z * uRook.z - dm2) / a2);
    float t0 = clamp(tm - half_, 0., d), t1 = clamp(tm + half_, 0., d), ym = cameraPosition.y + dir.y * (t0 + t1) * .5;
    float laag = exp(-max(0., ym - uRookY) / 14.), hoeveel = (t1 - t0) * laag * (1. - dm2 / max(uRook.z * uRook.z, 1.) * .6);
    float rk = (1. - exp(-hoeveel * .005 * uRook.w)) * .42;
    vec3 rc = mix(vec3(.55, .54, .52), uSunHaze * .8 + vec3(.25, .22, .18), pow(max(dot(dir, uSunDir), 0.), 3.) * .7);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, rc * (.25 + .75 * smoothstep(-.12, .15, uSunDir.y)), rk);
  }
  float sunF = pow(max(dot(dir, uSunDir), 0.), 4.);
  vec3 haze = mix(fogColor, fogColor * .85 + uSunHaze * .3, sunF);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, fogF);
  // grondmist: het stuk van de kijklijn dat onder de mistlaag ligt, wordt melkwit; de bovenkant golft (ruis die traag drijft)
  if (uMist > 0.) {
    vec2 ts = vec2(textureSize(uMistMap, 0)); float rowf = vWP.z / uWeerMap.y * ts.y, colf = vWP.x / uWeerMap.x * ts.x - .5 * mod(floor(rowf + .5), 2.);
    float floorY = texture2D(uMistMap, (vec2(colf, rowf) + .5) / ts).r * 255. * .75 - 10.;
    float golf = (vn(vWP.xz * .018 + uTime * vec2(.004, .002)) - .5) * 5. + (vn(vWP.xz * .06 - uTime * .006) - .5) * 1.6;
    // mistbank: bij mistweer ligt een dikke laag over zee en het lage land, met een golvende bovenkant; alleen de toppen steken erboven
    float bank = uMistBank > 0. ? uMistBank + (vn(vWP.xz * .006 + uTime * vec2(.002, .001)) - .5) * uMistBank * .35 + golf * 1.5 : -99.;
    float top = max(floorY + uMistTop + golf, bank);
    float ya = cameraPosition.y, yb = vWP.y, lo = min(ya, yb), hi = max(ya, yb);
    float inside = hi - lo > .01 ? clamp((top - lo) / (hi - lo), 0., 1.) : step(lo, top);
    float dm = d * inside, depth = clamp((top - yb) / 6., 0., 1.);
    float mf = (1. - exp(-dm * (.035 + step(0., bank - floorY - uMistTop) * .025) * uMist)) * (.35 + .65 * depth);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, uMistCol, clamp(mf, 0., .96));
  }
  gl_FragColor.rgb = max(gl_FragColor.rgb, vec3(0.));
}
#endif
`;
export function patch(material, { terrain = false, fade = null, tree = false, instGen = false, ao = false, ken = true, eigen = null, bloei = false } = {}) {
  material.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uFadeNear: { value: fade ? fade[0] : 1e6 }, uFadeFar: { value: fade ? fade[1] : 2e6 } }, eigen || {});   // eigen: uniforms per materiaal (bv. de plantenkalender per soort)
    material.userData.shader = sh;
    if (bloei) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `vColor = vec4(1.);
        #ifdef USE_COLOR
        vColor.rgb *= color.rgb;
        #endif
        #ifdef USE_INSTANCING_COLOR
        if (color.r > .95 && color.g > .95) vColor.rgb *= instanceColor.rgb;   // alleen de kroonblaadjes krijgen de kleur van de soort
        #endif`);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float mat; attribute vec2 gr; attribute vec3 alt; attribute float baseY;
        ${ao ? 'attribute float ao;' : ''}
        ${terrain ? 'attribute vec3 col2; attribute vec2 bl; varying vec3 vCol2; varying vec2 vBl;' : ''}
        ${instGen ? 'attribute vec2 igr;' : ''}
        ${bloei ? 'attribute float aSoort;' : ''}
        ${GLSL_COMMON}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${tree ? `{ float sway = max(0., position.y - .6) * .022 * uWind;
          #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
          #else
          vec3 ip = vec3(0.);
          #endif
          if (mat > 29.5 && mat < 31.) { transformed.x += sin(uTime*1.3 + ip.x*.3 + ip.z*.2) * sway; transformed.z += cos(uTime*1.1 + ip.z*.3) * sway*.6; }
          if (uBare > 0. && mat > 34.5) transformed = mix(transformed, vec3(0., transformed.y*.85, 0.), uBare*.75); }` : ''}
        ${bloei ? `{ int sp = int(aSoort + .5); float A = sp < 4 ? uBloeiA[sp] : uBloeiB[sp - 4];
          #ifdef USE_INSTANCING
          vec2 ipb = instanceMatrix[3].xz;
          #else
          vec2 ipb = vec2(0.);
          #endif
          float fz2 = vn(ipb * .03 + 9.) * .25, st = fract(sin(dot(ipb, vec2(12.9898, 78.233))) * 43758.5453) * .2;
          A = smoothstep(fz2 + st, fz2 + st + .3, A * uFlowers); transformed *= A; }` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wp4 = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
          wp4 = instanceMatrix * wp4;
          #endif
          wp4 = modelMatrix * wp4; vWP = wp4.xyz;
          vec3 on = objectNormal;
          #ifdef USE_INSTANCING
          on = mat3(instanceMatrix) * on;
          #endif
          vec4 ip4 = vec4(0., 0., 0., 1.);
          #ifdef USE_INSTANCING
          ip4 = instanceMatrix * ip4;
          #endif
          vIp = (modelMatrix * ip4).xyz;
          vWN = normalize(mat3(modelMatrix) * on); vMat = mat; vAlt = alt; vBase = baseY; vAO = ${ao ? 'ao' : '1.'};
          vGR = ${instGen ? 'igr' : 'gr'}; ${terrain ? 'vCol2 = col2; vBl = bl;' : ''} }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_COMMON}\n${terrain ? 'varying vec3 vCol2; varying vec2 vBl;' : ''}\n${GLSL_SURF}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uKlemOn > .5 && (vWP.x < uKlem.x || vWP.x > uKlem.y || vWP.z < uKlem.z || vWP.z > uKlem.w)) discard;
        { float vis = clamp(uGen - (vGR.x - 1.), 0., 1.);
          if (uGen >= vGR.y) vis = 0.;
          ${terrain ? '' : 'vis *= 1. - smoothstep(uFadeNear, uFadeFar, length(vWP - cameraPosition));'}
          ${terrain ? '' : 'if (vis < .999 && bayer(gl_FragCoord.xy) >= vis) discard;'} }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 base = diffuseColor.rgb; gAge = clamp((uGen - vGR.x + uOuder) / 10., 0., 1.);
          float m = vMat;
          ${terrain ? `if (vBl.x < -.5) { float e = abs(vCol2.r); if (e > .7 + .3 * vn(vWP.xz * 1.4)) discard; }
            else if (vBl.y != 0.) { float sB = abs(vBl.y) * 2.;
            vec2 q = vWP.xz * .5 + vec2(vn(vWP.xz * .23), vn(vWP.zx * .23 + 7.)) * 1.6;
            float nB = vn(q) * .62 + vn(vWP.xz * 1.7) * .26 + vn(vWP.xz * 5.1) * .12; if (m < 2.5 && vBl.x < 2.5) nB = mix(nB, vn(vWP.xz * 2.3), .4);   // kale rots en begroeiing: fijner verweven
            float thr = .5 * smoothstep(-.7, 1., sB);   // de tongen van de buur reiken tot ver in de cel
            // zachte overgang: de kleur van de buur loopt geleidelijk in (grillig, met tongen die over de andere laag schuiven),
            // alleen het materiaal wisselt op de grens zelf
            float e = vBl.y > 0. ? thr - nB : nB - (1. - thr), wS = smoothstep(-.3, .3, e + .12 * (vn(vWP.xz * .37) - .5));
            base = mix(base, vCol2, wS); if (e > 0.) m = vBl.x; }` : ''}
          ${terrain ? 'if (uGen < vGR.x - .5 + bayer(gl_FragCoord.xy)) base = vAlt;' : ''}
          ${terrain ? 'if (uGen < vGR.x - .5 + bayer(gl_FragCoord.xy)) m = (vWN.y > .55) ? 1. : 12.;' : ''}
          // plantenkalender: niet elke plant op dezelfde dag; een trage ruis per plek verschuift bloei, uitlopen en verkleuren
          float fz = vn(vWP.xz * .045 + 3.7) * .55, fasZ = smoothstep(fz, fz + .45, uBloomZ), fasL = smoothstep(fz, fz + .45, uBloomL), fasF = smoothstep(fz * .8, fz * .8 + .4, uFall);
          if (m > 31.5 && m < 32.5) base = mix(vec3(.43,.5,.34), base, fasZ);
          if (m > 32.5 && m < 33.5) base = mix(vec3(.56,.57,.43), base, fasL);
          if (m > 34.5 && m < 35.5) { vec3 fc = mix(vec3(.88, .66, .16), vec3(.74, .32, .10), smoothstep(.3, .7, vn(vWP.xz * .21))); base = mix(base, fc * (.78 + .4 * vn(vWP.xz * 2.7 + vWP.y * 1.3)), fasF * .9); }
          if ((m > 29.5 && m < 30.5) || (m > 34.5 && m < 35.5)) base = mix(base, base * vec3(1.08, 1.2, .8), smoothstep(fz, fz + .45, uJong) * .55);   // jong blad: licht geelgroen
          // bloei op de kruin: de struik kleurt in trossen (brem geel, tamarisk roze, amandel wit), niet als losse stippen
          if (uBloeiDek > 0. && ((m > 29.5 && m < 30.5) || (m > 34.5 && m < 35.5))) { float tros = smoothstep(.38, .62, vn(vWP.xz * 2.2 + vWP.y * 1.9) * .6 + vn(vWP.xz * 6.1 - vWP.y * 5.3) * .4);
            base = mix(base, uBloeiKl * (.84 + .3 * vn(vWP.xz * 9. + vWP.y * 7.)), uBloeiDek * fasL * tros); }
          if (m > 35.5 && m < 36.5) base = mix(base, vec3(dot(base, vec3(.33))) * vec3(1.12, 1., .8), (1. - uGreenUp) * .3);   // kussens: in de zomer grijzer en bruiner (zomerrust), na de regens weer groen
          if ((m > 29.5 && m < 30.5) || (m > 31.5 && m < 33.5) || (m > 34.5 && m < 35.5)) base *= uLeaf;
          // occlusie: ingebakken per hoekpunt, plus de donkere voet van elke wand (de hoek met de grond)
          float occ = vAO;
          if (m < 29.5 && abs(vWN.y) < .55 && vBase < 999.) occ *= mix(.6, 1., smoothstep(0., 1.5, vWP.y - vBase));
          // diepte zonder GTAO: wat de hemel minder ziet, krijgt minder licht. Gebouwen: wanden lichten op naar boven toe, onderkanten
          // (dakoversteek, balken, bogen) liggen in de schaduw. Bomen: de onderkant en de binnenkant van de kruin zijn donkerder dan de buitenhuid
          if (uDiepte > 0.) { vec3 nn = normalize(vWN);
            ${terrain ? '' : 'if (m < 29.5) { if (abs(nn.y) < .55) occ *= mix(1., mix(.7, 1., smoothstep(0., 3.6, vWP.y - vBase)), uDiepte); if (nn.y < -.25) occ *= 1. - .42 * uDiepte * min(1., -nn.y * 1.6); }'}
            ${tree ? `if ((m > 29.5 && m < 30.5) || (m > 31.5 && m < 33.5) || (m > 34.5 && m < 35.5)) { vec2 rd = vWP.xz - vIp.xz; float rl = length(rd); vec2 rn = rl > .01 ? rd / rl : vec2(0.);
              float buiten = smoothstep(-.5, .55, dot(nn.xz, rn)) * min(1., rl * .8 + .2);
              occ *= mix(1., (.58 + .42 * smoothstep(-.65, .7, nn.y)) * (.74 + .26 * buiten), uDiepte); }
            if (m > 30.5 && m < 31.5) occ *= mix(1., .72, uDiepte);` : ''} }
          occ = mix(1., occ, uAOStr); gOcc = occ;
          diffuseColor.rgb = m < 29.5 ? surf(base, m, vWP, normalize(vWN), vBase) : base * (m > 35.5 && m < 36.5 ? (.66 + .5*smoothstep(.25, .75, vn(vWP.xz*11. + vWP.y*9.)*.55 + vn(vWP.xz*27. - vWP.y*23.)*.45)) * (.8 + .25*smoothstep(-.2, .8, vWN.y)) : (m > 29.5 && m < 30.5) || (m > 34.5 && m < 35.5) ? .8 + .28*smoothstep(.2, .8, vn(vWP.xz*2.3 + vWP.y*1.7)*.6 + vn(vWP.xz*6.5 - vWP.y*4.1)*.4) + .08*max(vWN.y, 0.) : m > 30.5 && m < 31.5 ? .82 + .3*vn(vec2((vWP.x + vWP.z)*7., vWP.y*1.3)) : 1.);   // blad: klompjes licht en schaduw; schors: lengtegroeven
          ${terrain ? 'diffuseColor.rgb = spelLaag(diffuseColor.rgb, vWP, normalize(vWN), m); diffuseColor.rgb = droogLaag(diffuseColor.rgb, vWP, normalize(vWN), m); diffuseColor.rgb = erosieLaag(diffuseColor.rgb, vWP, normalize(vWN), m);' : ''}
          diffuseColor.rgb = weerLaag(diffuseColor.rgb, vWP, normalize(vWN), m, ${terrain ? '1.' : '0.'}, 0.);
          diffuseColor.rgb *= occ;
          ${ken ? 'diffuseColor.rgb = kenLaag(diffuseColor.rgb, vWP);' : ''}
          // wolkenschaduw: grote, trage vlekken die over het land schuiven (alleen overdag)
          if (uCloud > 0.) { vec2 cq = vWP.xz * .0045 + uTime * vec2(.0035, .0012); float cl = vn(cq) * .65 + vn(cq * 2.3 + 4.1) * .35; diffuseColor.rgb *= 1. - uCloud * .26 * smoothstep(.5, .72, cl); }
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { // teruggekaatst zonlicht van de warme grond: vooral op wanden en onderkanten, het meest aan de schaduwkant
          vec3 n = normalize(vWN); vec2 sx = normalize(uSunDir.xz + 1e-4), nx = n.xz / max(length(n.xz), 1e-3);
          float side = .45 + .55*max(0., -dot(nx, sx));
          float facing = (1. - max(n.y, 0.)) * side + max(-n.y, 0.)*.6;
          totalEmissiveRadiance += diffuseColor.rgb * uBounce * facing * gOcc;
        }
        ${terrain ? `if (uTrans > 0. && (vMat < 1.5 || (vMat > 24.5 && vMat < 26.5) || (vMat > 21.5 && vMat < 22.5))) {   // tegenlicht in het gras: kijk je tegen een lage zon in, dan lichten de halmen op, het sterkst scherend
          vec3 Vc = normalize(cameraPosition - vWP);
          float t = pow(max(0., dot(Vc, -uSunDir)), 3.) * pow(1. - max(0., dot(normalize(vWN), Vc)), 2.) * smoothstep(-.02, .15, uSunDir.y);
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.15, 1.2, .7) * uSunHaze * t * uTrans * .7 * (.5 + .8 * vn(vWP.xz * 1.9));
        }` : ''}
        ${tree ? `if (uTrans > 0. && vMat > 29.5 && vMat < 36.5 && !(vMat > 30.5 && vMat < 31.5)) {   // doorschijnend blad: tegen de zon in licht het blad geelgroen op, het sterkst aan de randen
          vec3 Vc = normalize(cameraPosition - vWP), n = normalize(vWN);
          float t = pow(max(0., dot(Vc, -normalize(uSunDir + n * .35))), 4.) * smoothstep(-.02, .2, uSunDir.y);
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.05, 1.25, .55) * uSunHaze * t * uTrans * (.35 + .65 * (1. - abs(dot(n, Vc)))) * (.3 + .9 * smoothstep(.3, .75, vn(vWP.xz * 2.7 + vWP.y * 2.1)));   // vlekkerig: dunne plekken in de kruin lichten op
        }` : ''}`);
  };
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = sh => { prev(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', FOG_AP); };
  material.customProgramCacheKey = () => (terrain ? 't' : 'o') + (ao ? 'ao' : '') + (fade ? fade.join() : '') + (tree ? 'tr' : '') + (instGen ? 'ig' : '') + (ken ? '' : 'nk');
  return material;
}

// nevel en grondmist ook op gewone materialen (figuren, dieren): enkel de wereldpositie en het nevelblok, geen wereldshader
export function nevelPatch(material) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (sh, r) => { prev?.(sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wq = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
        wq = instanceMatrix * wq;
        #endif
        vWP = (modelMatrix * wq).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_COMMON).replace('#include <fog_fragment>', FOG_AP); };
  material.customProgramCacheKey = () => 'nevel';
  return material;
}
zetNevel(nevelPatch);

/* ---------- geometriebouwer (niet geïndexeerd, vlakke normalen) ---------- */
export class Geo {
  constructor() { this.p = []; this.c = []; this.m = []; this.g = []; this.a = []; this.b = []; this.tag = []; this.sm = []; }
  smoothNext(on) { this.smooth = on; }
  tri(A, B, Cc, col, mat, gr = [0, 99], alt = col, baseY = -99, tag = -1) {
    if (this.ref) { // naar buiten richten: normaal weg van het referentiepunt
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Cc[0] - A[0], vy = Cc[1] - A[1], vz = Cc[2] - A[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, R = this.ref;
      const d = nx * ((A[0] + B[0] + Cc[0]) / 3 - R[0]) + ny * ((A[1] + B[1] + Cc[1]) / 3 - R[1]) + nz * ((A[2] + B[2] + Cc[2]) / 3 - R[2]);
      if (d < 0) { const t = B; B = Cc; Cc = t; }
    }
    if (mat === 17 && this.kalkOud != null) alt = { r: 2 + Math.max(0, Math.min(1, this.kalkOud)), g: 0, b: 0 };   // gewit: de ouderdom van de kalk gaat via alt naar de shader (schilfers)
    const p = this.p, c = this.c, m = this.m, g = this.g, a = this.a, b = this.b;
    p.push(A[0], A[1], A[2], B[0], B[1], B[2], Cc[0], Cc[1], Cc[2]);
    const r = col.r, gg = col.g, bb = col.b, ar = alt.r, ag = alt.g, ab = alt.b, g0 = gr[0], g1 = gr[1];
    c.push(r, gg, bb, r, gg, bb, r, gg, bb); m.push(mat, mat, mat); g.push(g0, g1, g0, g1, g0, g1); a.push(ar, ag, ab, ar, ag, ab, ar, ag, ab); b.push(baseY, baseY, baseY);
    this.tag.push(tag); this.sm.push(this.smooth === 2 ? 2 : this.smooth ? 1 : 0);
  }
  quad(A, B, Cc, D, col, mat, gr, alt, baseY, tag) { this.tri(A, B, Cc, col, mat, gr, alt, baseY, tag); this.tri(A, Cc, D, col, mat, gr, alt, baseY, tag); }
  // doos: middelpunt x,z, van y0 tot y1, maten sx (langs hoek) en sz, draaiing ang
  // tegen flikkeren: twee blokken die elkaar overlappen hebben vaak een vlak precies gemeen (zelfde dak, zelfde gevel) en vechten
  // dan om de diepte. Elk blok en prisma groeit daarom met een eigen, telkens iets andere marge (6 tot 30 mm): onzichtbaar, maar geen
  // twee vlakken liggen nog in hetzelfde vlak. De voet blijft op zijn plaats.
  eps(a = 0, b = 0, c = 0, d = 0) { this._e = ((this._e || 0) + 1) % 7; const h = Math.sin(a * 12.9898 + b * 78.233 + c * 3.719 + d * 5.137 + this._e * .61) * 43758.5453; return .006 + .024 * (h - Math.floor(h)); }
  box(x, z, y0, y1, sx, sz, ang, col, mat, gr, opt = {}) {
    const e = opt.exact ? 0 : this.eps(x, z, y0 + sx, y1 + sz); sx += 2 * e; sz += 2 * e; y1 += e;
    const c = Math.cos(ang), s = Math.sin(ang), hx = sx / 2, hz = sz / 2;
    const P = (lx, lz, y) => [x + lx * c - lz * s, y, z + lx * s + lz * c];
    const q = [P(-hx, -hz, 0), P(hx, -hz, 0), P(hx, hz, 0), P(-hx, hz, 0)];
    const lo = q.map(v => [v[0], y0, v[2]]), hi = q.map(v => [v[0], y1, v[2]]);
    const by = opt.baseY ?? y0, tag = opt.tag ?? -1, shade = opt.shade ?? 1;
    const top = opt.topCol || col, tm = opt.topMat ?? mat, oldRef = this.ref; this.ref = [x, (y0 + y1) / 2, z];
    if (!opt.noTop) this.quad(hi[0], hi[3], hi[2], hi[1], top, tm, gr, top, by, tag);
    if (opt.bottom) this.quad(lo[0], lo[1], lo[2], lo[3], col, mat, gr, col, by, tag);
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; const f = k % 2 ? shade : 1; const cc = f === 1 ? col : col.clone().multiplyScalar(f); this.quad(lo[k], lo[k2], hi[k2], hi[k], cc, mat, gr, cc, by, tag); }
    this.ref = oldRef;
  }
  // prisma uit een veelhoek (punten [x,z]), van y0 tot y1
  prism(pts, y0, y1, col, mat, gr, opt = {}) {
    const n = pts.length, by = opt.baseY ?? y0, tag = opt.tag ?? -1;
    let cx = 0, cz = 0; for (const [x, z] of pts) { cx += x; cz += z; } cx /= n; cz /= n;
    if (!opt.exact) { const e = this.eps(cx, cz, y0, y1 + n); y1 += e; pts = pts.map(([x, z]) => { const dx = x - cx, dz = z - cz, L = Math.hypot(dx, dz) || 1; return [x + dx / L * e, z + dz / L * e]; }); }
    const oldRef = this.ref; this.ref = [cx, (y0 + y1) / 2, cz];
    for (let k = 0; k < n; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[(k + 1) % n];
      this.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], col, mat, gr, col, by, tag);
      if (!opt.noTop) this.tri([cx, y1, cz], [bx, y1, bz], [ax, y1, az], opt.topCol || col, opt.topMat ?? mat, gr, col, by, tag);
    }
    this.ref = oldRef;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = a => new THREE.Float32BufferAttribute(a, a === this.p ? 3 : 1);
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('alt', new THREE.Float32BufferAttribute(this.a, 3));
    g.setAttribute('mat', new THREE.Float32BufferAttribute(this.m, 1));
    g.setAttribute('gr', new THREE.Float32BufferAttribute(this.g, 2));
    g.setAttribute('baseY', new THREE.Float32BufferAttribute(this.b, 1));
    g.computeVertexNormals();
    if (this.sm.some(v => v === 2)) { // rotswanden: normalen gemiddeld over de gedeelde hoekpunten van buurwanden (enkel wanden onderling)
      const nrm = g.attributes.normal.array, P = this.p, acc = new Map(), key = k => Math.round(P[k] * 20) + ',' + Math.round(P[k + 1] * 20) + ',' + Math.round(P[k + 2] * 20);
      for (let t = 0; t < this.sm.length; t++) if (this.sm[t] === 2) for (let v = 0; v < 3; v++) { const k = (t * 3 + v) * 3, kk = key(k); let a = acc.get(kk); if (!a) acc.set(kk, a = [0, 0, 0]); a[0] += nrm[k]; a[1] += nrm[k + 1]; a[2] += nrm[k + 2]; }
      for (let t = 0; t < this.sm.length; t++) if (this.sm[t] === 2) for (let v = 0; v < 3; v++) { const k = (t * 3 + v) * 3, a = acc.get(key(k)), l = Math.hypot(a[0], a[1], a[2]) || 1; nrm[k] = a[0] / l; nrm[k + 1] = a[1] / l; nrm[k + 2] = a[2] / l; }
    }
    if (this.sm.some(v => v === 1)) { // zachte normalen voor natuurlijke hellingen
      const nrm = g.attributes.normal.array, P = this.p, acc = new Map(), key = k => Math.round(P[k] * 20) * 1048576 + Math.round(P[k + 2] * 20);
      for (let t = 0; t < this.sm.length; t++) if (this.sm[t] === 1) for (let v = 0; v < 3; v++) { const k = (t * 3 + v) * 3, kk = key(k); let a = acc.get(kk); if (!a) acc.set(kk, a = [0, 0, 0]); a[0] += nrm[k]; a[1] += nrm[k + 1]; a[2] += nrm[k + 2]; }
      for (let t = 0; t < this.sm.length; t++) if (this.sm[t] === 1) for (let v = 0; v < 3; v++) { const k = (t * 3 + v) * 3, a = acc.get(key(k)), l = Math.hypot(a[0], a[1], a[2]) || 1; nrm[k] = a[0] / l; nrm[k + 1] = a[1] / l; nrm[k + 2] = a[2] / l; }
    }
    g.computeBoundingSphere();
    g.userData.tag = Int32Array.from(this.tag);
    return g;
  }
}
// draai elke driehoek zo dat de normaal naar 'dir' wijst (voor wanden tussen cellen)
function faceToward(A, B, Cc, dx, dz) {
  const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Cc[0] - A[0], vy = Cc[1] - A[1], vz = Cc[2] - A[2];
  const nx = uy * vz - uz * vy, nz = ux * vy - uy * vx;
  return nx * dx + nz * dz >= 0 ? [A, B, Cc] : [A, Cc, B];
}

/* ---------- terrein ---------- */
const ANG = Array.from({ length: 6 }, (_, k) => (30 + 60 * k) * Math.PI / 180);
// hoekpunten van het raster licht verschoven (zelfde verschuiving voor alle cellen die een hoek delen): geen strakke zeshoeken meer
// Rechtgetrokken hoeken (zie richtHoeken): waar mensen een grens trekken (akker, boomgaard, tuin, terras, erf) volgt
// de grens geen zeshoekig zigzag maar een rechte lijn met echte hoeken. Sleutel = roosterpositie van de hoek.
let HOEK = null;
const hoekSleutel = (x, z) => Math.round(x / 1.5) * 131072 + Math.round(z / (RAD / 2));
export function cornerXZ(x, z) {
  if (HOEK) { const v = HOEK.get(hoekSleutel(x, z)); if (v) return v; }
  const ix = Math.round(x / 1.5), iz = Math.round(z / (RAD / 2));   // hoeken liggen op een rooster van 1,5 m bij RAD/2
  let h = (Math.imul(ix, 73856093) ^ Math.imul(iz, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  const a = (h & 1023) / 1023 * 6.2832, r = .62 * (((h >>> 10) & 1023) / 1023) ** .7;
  return [x + Math.cos(a) * r, z + Math.sin(a) * r];
}
const CXZ = (x, z, k) => cornerXZ(x + RAD * Math.cos(ANG[k]), z + RAD * Math.sin(ANG[k]));

/* Grenzen van percelen rechttrekken. Elke cel krijgt een groep (perceel, terras op een niveau, huiserf, of 'natuur').
   Een rand tussen twee groepen (niet natuur-natuur) is een grens. Grenzen worden ketens van hoeken tussen knopen
   (drie grenzen samen, of een vaste hoek aan water/fort). Elke keten wordt vereenvoudigd (Douglas-Peucker): de
   tussenliggende hoeken schuiven op de rechte lijn tussen de overblijvende knikpunten. Zo verdwijnt het zigzag van
   het raster, maar een echte hoek van het perceel blijft staan. Natuur onderling blijft grillig. */
// stappen (cellen) tot het dichtste levende dorp, tot 10
export function dorpAfstand(w) {
  if (w._vd) return w._vd;
  const vd = new Int16Array(w.N).fill(99); let fr = [];
  for (const v of w.villages || []) if (!v.ruin) { vd[v.well] = 0; fr.push(v.well); }
  for (let d = 1; d <= 10 && fr.length; d++) { const nx = []; for (const c of fr) for (const j of w.nb[c]) if (vd[j] > d) { vd[j] = d; nx.push(j); } fr = nx; }
  return (w._vd = vd);
}
// een kade: bewoonde, vlakke grond die aan zee of rivier grenst, niet hoog boven het water
const KADE_LAND = new Set([K.HUIS, K.PLEIN, K.HOF, K.TERRAS, K.DORS, K.WERF, K.PAD]);
export function isKade(w, top, i, j) {
  if (!KADE_LAND.has(w.kind[i]) || dorpAfstand(w)[i] > 7) return false;
  const kj = w.kind[j]; if (kj !== K.ZEE && kj !== K.RIVIER) return false;
  const dh = top[i] - (kj === K.ZEE ? 0 : top[j] + .55); return dh > -.2 && dh < 3.2;
}
export function richtHoeken(w, regio = null, d = null, geraakt = null) {
  // regio (Set van cellen): enkel daar opnieuw rechttrekken; hoeken die aan een cel buiten de regio raken blijven staan
  if (!HOEK) regio = null;
  if (!regio) { HOEK = null; w._vd = null; } else if (w._vdN !== (w.villages || []).length) w._vd = null;
  w._vdN = (w.villages || []).length;
  const lijst = regio ? [...regio] : null, inR = regio ? (j => regio.has(j)) : (() => true);
  const { N } = w, LOCK = new Set([K.RIVIER, K.ZEE, K.BEDDING, K.STRAND, K.FORT, K.GRACHT]);
  const grp = i => { const k = w.kind[i];
    if (LOCK.has(k)) return 'x';
    if (w.field[i] >= 0) return 'f' + w.field[i] + (w.leveled[i] ? ':' + w.lev[i] : '');
    if (k === K.HUIS) return 'h' + w.owner[i];
    if (k === K.PAD || k === K.NAT || k === K.ROTS) return 'n';
    if (FLAT.has(k) || w.leveled[i]) return 'l' + k + ':' + w.lev[i];
    return 'n'; };
  const G = regio ? new Map(lijst.map(i => [i, grp(i)])) : Array.from({ length: N }, (_, i) => grp(i)), Gi = regio ? (i => G.get(i)) : (i => G[i]);
  const pos = new Map(), adj = new Map(), lock = new Set(), cells = new Map(), lockBy = new Map(), kadeK = new Set();
  const tops = d ? d.top : Float32Array.from({ length: N }, (_, i) => cellTop(w, i));
  const node = (x, z) => { const key = hoekSleutel(x, z); if (!pos.has(key)) { pos.set(key, [x, z]); adj.set(key, new Set()); cells.set(key, []); } return key; };
  for (let n = 0, L = lijst ? lijst.length : N; n < L; n++) {
    const i = lijst ? lijst[n] : n, X = w.cx(i), Z = w.cz(i);
    const ks = ANG.map(a => node(X + RAD * Math.cos(a), Z + RAD * Math.sin(a)));
    for (const key of ks) { cells.get(key).push(i); if (Gi(i) === 'x') (lockBy.get(key) || lockBy.set(key, []).get(key)).push(i); }
    for (const j of w.nb[i]) { if (j < i || !inR(j)) continue;
      if (Gi(i) === Gi(j) || (Gi(i) === 'n' && Gi(j) === 'n')) continue;
      // de gedeelde rand van i en j: de twee hoeken van i die het dichtst bij j liggen
      const m = ((Math.round(Math.atan2(w.cz(j) - Z, w.cx(j) - X) / (Math.PI / 3)) % 6) + 6) % 6, a = ks[(m + 5) % 6], b = ks[m];
      adj.get(a).add(b); adj.get(b).add(a); }
  }
  // kades: de rand tussen kade en water wordt ook een rechte lijn; die hoeken liggen dan niet vast aan het water
  for (let n = 0, L = lijst ? lijst.length : N; n < L; n++) { const i = lijst ? lijst[n] : n; if (!KADE_LAND.has(w.kind[i])) continue; const X = w.cx(i), Z = w.cz(i);
    for (const j of w.nb[i]) { if (!inR(j) || !isKade(w, tops, i, j)) continue;
      const m = ((Math.round(Math.atan2(w.cz(j) - Z, w.cx(j) - X) / (Math.PI / 3)) % 6) + 6) % 6;
      const a = hoekSleutel(X + RAD * Math.cos(ANG[(m + 5) % 6]), Z + RAD * Math.sin(ANG[(m + 5) % 6])), b = hoekSleutel(X + RAD * Math.cos(ANG[m]), Z + RAD * Math.sin(ANG[m]));
      if (adj.has(a) && adj.has(b)) { adj.get(a).add(b); adj.get(b).add(a); kadeK.add(a); kadeK.add(b); } } }
  for (const [key, l] of lockBy) if (!kadeK.has(key)) lock.add(key);
  // de stadsmuur loopt waar het dorp ophoudt: ook die lijn wordt rechtgetrokken
  for (const o of w.works || []) if (o.type === 'stadsmuur') for (const [i, j] of o.edges) { if (j < 0 || !inR(i) || !inR(j)) continue;
    const X = w.cx(i), Z = w.cz(i), m = ((Math.round(Math.atan2(w.cz(j) - Z, w.cx(j) - X) / (Math.PI / 3)) % 6) + 6) % 6;
    const a = hoekSleutel(X + RAD * Math.cos(ANG[(m + 5) % 6]), Z + RAD * Math.sin(ANG[(m + 5) % 6])), b = hoekSleutel(X + RAD * Math.cos(ANG[m]), Z + RAD * Math.sin(ANG[m]));
    if (adj.has(a) && adj.has(b)) { adj.get(a).add(b); adj.get(b).add(a); } }
  // de rand van de kaart ligt ook vast
  for (const [key, cs] of cells) if (cs.length < 3) lock.add(key);
  const anchor = key => lock.has(key) || adj.get(key).size !== 2;
  const done = new Set(), out = new Map(), ek = (a, b) => a < b ? a + ':' + b : b + ':' + a;
  const keten = (start, next) => { const ch = [start]; let prev = start, cur = next;
    while (true) { done.add(ek(prev, cur)); ch.push(cur); if (anchor(cur) || cur === start) break;
      const nx = [...adj.get(cur)].find(v => v !== prev); if (nx === undefined || done.has(ek(cur, nx))) break; prev = cur; cur = nx; }
    return ch; };
  const ketens = [];
  for (const [key, nb] of adj) if (nb.size && anchor(key)) for (const n of nb) if (!done.has(ek(key, n))) ketens.push(keten(key, n));
  for (const [key, nb] of adj) for (const n of nb) if (!done.has(ek(key, n))) ketens.push(keten(key, n));   // gesloten lussen
  const TOL = 1.25, MAXV = 1.05;
  const dp = (P, a, b, keep) => { let md = 0, mi = -1; const [ax, az] = P[a], [bx, bz] = P[b], L = Math.hypot(bx - ax, bz - az) || 1e-6;
    for (let k = a + 1; k < b; k++) { const d = Math.abs((bx - ax) * (az - P[k][1]) - (ax - P[k][0]) * (bz - az)) / L; if (d > md) { md = d; mi = k; } }
    if (md > TOL) { keep[mi] = 1; dp(P, a, mi, keep); dp(P, mi, b, keep); } };
  // in een regio: enkel ketens die een gewijzigde cel raken opnieuw rechttrekken; de rest houdt zijn hoeken
  const raak = new Set(), herzien = new Set();
  if (regio && geraakt) for (const i of rondom(w, geraakt, 1)) for (const a of ANG) raak.add(hoekSleutel(w.cx(i) + RAD * Math.cos(a), w.cz(i) + RAD * Math.sin(a)));
  for (const ch of ketens) {
    if (regio && geraakt && !ch.some(k => raak.has(k))) continue;
    for (const k of ch) herzien.add(k);
    if (ch.length < 3) continue;
    const closed = ch[0] === ch[ch.length - 1];
    // in een regio: een vastgezette hoek aan de rand staat waar hij nu getekend is (zo loopt de lijn door naar buiten)
    const P = ch.map(k => (regio && cells.get(k).length < 3 && HOEK.get(k)) || pos.get(k)), keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1;
    if (closed) { // lus: begin op het verste punt, zodat de lus twee echte knikpunten krijgt
      let far = 0, fd = 0; for (let k = 1; k < P.length - 1; k++) { const d = Math.hypot(P[k][0] - P[0][0], P[k][1] - P[0][1]); if (d > fd) { fd = d; far = k; } }
      keep[far] = 1; dp(P, 0, far, keep); dp(P, far, P.length - 1, keep);
    } else dp(P, 0, P.length - 1, keep);
    let a = 0;
    for (let b = 1; b < P.length; b++) { if (!keep[b]) continue;
      const [ax, az] = P[a], [bx, bz] = P[b], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-6, L = Math.sqrt(L2);
      for (let k = a + 1; k < b; k++) { const key = ch[k]; if (anchor(key)) continue;
        const t = Math.max(0, Math.min(1, ((P[k][0] - ax) * dx + (P[k][1] - az) * dz) / L2));
        // een licht golvende lijn: met de hand gezet, niet met de lat
        const wob = Math.sin(t * L * .9 + ax * .37) * .07;
        let qx = ax + dx * t - dz / L * wob, qz = az + dz * t + dx / L * wob;
        const vx = qx - P[k][0], vz = qz - P[k][1], v = Math.hypot(vx, vz); if (v > MAXV) { qx = P[k][0] + vx / v * MAXV; qz = P[k][1] + vz / v * MAXV; }
        out.set(key, [qx, qz]); }
      a = b; }
    // knikpunten en knopen: zonder ruis, anders knikt de rechte lijn er net voor
    for (let k = 0; k < P.length; k++) if (keep[k] && !lock.has(ch[k]) && !out.has(ch[k])) out.set(ch[k], P[k].slice());
  }
  if (regio) { for (const [key, cs] of cells) if (cs.length >= 3 && (!geraakt || herzien.has(key) || !adj.get(key).size || raak.has(key))) HOEK.delete(key); for (const [key, v] of out) HOEK.set(key, v); }
  else HOEK = out;
  return { ketens: ketens.length, verschoven: out.size };
}
export function cellTop(w, i) {
  const k = w.kind[i];
  if (k === K.ZEE) return -.7 - Math.min(9, (w.shore ? w.shore[i] - 1 : 1) * .9); // de zeebodem zakt weg van de kust
  if (k === K.RIVIER) return groundY(w.lev[i]) - .7;
  if (FLAT.has(k) || k === K.GRACHT || w.leveled[i]) return groundY(w.lev[i]);
  const h = Math.min(Math.max(w.hm[i], w.lev[i] * LEVEL), w.lev[i] * LEVEL + LEVEL);
  // een strand loopt zacht af naar zee: de eerste rij net boven het water, de tweede iets hoger
  if (k === K.STRAND) { let zee = false; for (const j of w.nb[i]) if (w.kind[j] === K.ZEE) { zee = true; break; } return Math.min(h, zee ? .3 : .95); }
  return h;
}
function dirIndex(w, i, j) { const a = Math.atan2(w.cz(j) - w.cz(i), w.cx(j) - w.cx(i)); return ((Math.round(a / (Math.PI / 3)) % 6) + 6) % 6; }

// de kleur van de rots volgt de laag die aan de oppervlakte komt
// basalt: donker maar niet zwart, warm grijs met wat aarde erin (Thomas 21 dec: de donkerste rotsen minder hard)
export const rockCol = g => g === 1 ? PAL.basalt.clone().lerp(PAL.rots, .55).lerp(PAL.aarde, .14).multiplyScalar(1.16) : g === 3 ? PAL.zandsteen.clone() : g === 2 ? PAL.mergel.clone() : PAL.rots.clone();
const SCHAT_KLEUR = { marmer: '#F1EFE9', ijzer: '#9A4A2E', oker: '#C8873A', zwavel: '#D9C24A', koper: '#5E9A86', obsidiaan: '#2E2C31', puimsteen: '#DCD6CA', klei: '#B9764E', 'lood en zilver': '#8A8D95' };
function topStyle(w, i, R) {
  const st = topStyle0(w, i, R);
  if (w.maquis && w.maquis[i] >= .45 && (w.kind[i] === K.NAT || w.kind[i] === K.ROTS)) st[0] = st[0].clone().lerp(PAL.donker.clone().lerp(PAL.olijf, .35), .35 + w.maquis[i] * .35);   // onder het struikgewas: donkere strooisellaag
  if (w.schat && w.schat[i] && (w.kind[i] === K.ROTS || w.kind[i] === K.NAT)) { const c = SCHAT_KLEUR[w.schatSoort[w.schat[i]]]; if (c) st[0] = st[0].clone().lerp(C(c), .5); }   // vlekken in de rots verraden wat erin zit
  return st;
}
function topStyle0(w, i, R) {
  const k = w.kind[i], z = w.zone[i], g = w.geo[i];
  const jit = (c, a = .025) => c.clone().multiplyScalar(1 - a + R() * 2 * a);
  const nat = () => {
    if (z > .82) return [jit(PAL.rots), M.ROTSTOP];
    const dry = w.moist[i] < .25 && z < .45;
    const c = z < .3 ? (dry ? PAL.stro : PAL.gras) : z < .6 ? PAL.phrygana.clone().lerp(PAL.olijf, .25) : PAL.olijf.clone().lerp(PAL.rots, .35);
    return [jit(c), dry || z < .3 ? M.GRAS : M.PHRY];
  };
  const rock = rockCol(g);
  switch (k) {
    case K.ROTS: return [jit(rock), M.ROTSTOP];
    case K.RIVIER: return [jit(PAL.grind.clone().multiplyScalar(.75)), M.GRIND];
    case K.BEDDING: return [jit(PAL.grind), M.GRIND];
    case K.ZEE: return [jit(PAL.zand.clone().multiplyScalar(.8)), M.ZAND];
    case K.STRAND: return isKiezel(w, i) ? [jit((g === 1 ? PAL.basalt.clone().lerp(PAL.rots, .4) : PAL.wit.clone().lerp(PAL.rots, .45))), M.GRIND] : [jit(PAL.zand), M.ZAND];   // klein baaitje: kiezels
    case K.TERRAS: return [jit(PAL.aarde.clone().lerp(PAL.stro, .35)), M.AARDE];
    case K.HUIS: case K.HOF: return [jit(PAL.pad.clone().multiplyScalar(.95)), M.HOFVLOER];
    case K.PAD: { const [c0, m0] = nat(); return [jit(c0.clone().lerp(PAL.pad, .35)), m0 === M.ROTSTOP ? M.ROTSTOP : M.GRAS]; } // het pad zelf is een lint (buildPaths)
    case K.PLEIN: return [jit(PAL.plein), M.PLAVEI];
    case K.DORS: return [jit(PAL.wit.clone().lerp(PAL.kalk, .5)), M.PLAVEI];
    case K.FORT: if (w.fort && w.fort.vervallen && ((i * 2654435761 >>> 0) % 100) < 62) { const [c2, m2] = nat(); return [c2.lerp(PAL.plein, .25), m2]; } return [jit(PAL.plein.clone().lerp(PAL.kalk, .3)), M.HOFVLOER];   // vervallen: het hof groeit dicht
    case K.GRACHT: return [jit(rock.clone().multiplyScalar(.85)), M.ROTSTOP];
    case K.WEIDE: return [jit(PAL.weide), M.WEIDE];
    case K.AKKER: return [jit(w.crop[i] === 1 ? PAL.stro.clone().lerp(PAL.gras, .4) : PAL.aarde), w.crop[i] === 1 ? M.BRAAK : M.AKKER];
    case K.BOOMGAARD: return [jit(PAL.aarde.clone().lerp(PAL.weide, .2)), M.GAARD];
    case K.TUIN: return [jit(PAL.aarde.clone().multiplyScalar(.92)), M.TUIN];
    case K.ZOUT: return [jit(PAL.zand.clone().lerp(PAL.wit, .4)), M.ZOUT];
    case K.GROEVE: return [jit(g === 1 ? PAL.basalt : g === 3 ? PAL.zandsteen.clone().lerp(PAL.wit, .2) : PAL.wit.clone().lerp(PAL.kalk, .5)), M.ROTSTOP];
    case K.WERF: return [jit(PAL.wit.clone().lerp(PAL.grind, .5)), M.GRIND];
    default: return nat();
  }
}

/* ---------- terrein in tegels ----------
   De wereld wordt in tegels van TEGEL × TEGEL cellen getekend. Alle gegevens per cel (hoogte, hoekhoogtes, kleur,
   occlusie) staan in één tabel (terreinData); een tegel is enkel de geometrie van zijn cellen. Verandert er iets,
   dan worden de gegevens alleen rond de gewijzigde cellen bijgewerkt en alleen de tegels eromheen opnieuw getekend.
   Toeval hangt aan de cel (zaadRng.at), niet aan de volgorde: een herbouwde tegel ziet er precies zo uit als voorheen. */
export const TEGEL = 16;
export const tegelVan = (w, i) => (((i / w.W) | 0) / TEGEL | 0) * Math.ceil(w.W / TEGEL) + ((i % w.W) / TEGEL | 0);
export function tegelCellen(w) {
  const out = new Map();
  for (let i = 0; i < w.N; i++) { const t = tegelVan(w, i); let l = out.get(t); if (!l) out.set(t, l = []); l.push(i); }
  return out;
}
const h01 = k => { let h = Math.imul(k ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
// toevalsgenerator die per sleutel (cel, huis, werk) opnieuw kan beginnen
export function zaadRng(seed) {
  seed = seed >>> 0; let a = seed;
  const R = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  R.at = k => { a = (Math.imul(seed ^ 0x5bd1e995, 31) + Math.imul((k | 0) + 1, 0x9E3779B1)) | 0; R(); return R; };
  R.int = (x, y) => x + Math.floor(R() * (y - x + 1)); R.pick = l => l[Math.floor(R() * l.length)]; R.range = (x, y) => x + R() * (y - x);
  return R;
}
const metAt = R => R && R.at ? R : zaadRng(R ? (R() * 4294967296) >>> 0 : 1);
// een Geo die driehoeken per tegel verzamelt; geo.at(cel) kiest de tegel (en zet het toeval op die cel), false = overslaan
export class TegelGeo {
  constructor(w, R, alleen = null, zout = 0) { this.w = w; this.R = R; this.alleen = alleen; this.zout = zout; this.geos = new Map(); this.cur = null; }
  at(i, sleutel = i) {
    const t = tegelVan(this.w, Math.max(0, i | 0));
    if (this.alleen && !this.alleen.has(t)) return false;
    let g = this.geos.get(t); if (!g) this.geos.set(t, g = new Geo()); this.cur = g;
    if (this.R && this.R.at) this.R.at(sleutel * 977 + this.zout);
    return true;
  }
  get ref() { return this.cur ? this.cur.ref : null; } set ref(v) { if (this.cur) this.cur.ref = v; }
  smoothNext(on) { this.cur.smoothNext(on); }
  tri(...a) { this.cur.tri(...a); } quad(...a) { this.cur.quad(...a); } box(...a) { this.cur.box(...a); } prism(...a) { this.cur.prism(...a); }
  geometries() { const out = new Map(); for (const [t, g] of this.geos) if (g.p.length) out.set(t, g.geometry()); return out; }
}

const natuurlijk = (w, i) => !FLAT.has(w.kind[i]) && w.kind[i] !== K.GRACHT && !w.leveled[i];
// alle gegevens per cel; cellen = null → alles
export function terreinData(w, R) {
  const { N, nb } = w, R2 = metAt(R);
  const d = { R: R2, top: new Float32Array(N), dirN: new Int32Array(N * 6).fill(-1), corner: new Float32Array(N * 6), cy: new Float32Array(N),
    col: new Float32Array(N * 3), alt: new Float32Array(N * 3), mat: new Float32Array(N), ao: new Float32Array(N), canopy: new Uint8Array(N) };
  for (let i = 0; i < N; i++) for (const j of nb[i]) d.dirN[i * 6 + dirIndex(w, i, j)] = j;
  const all = { length: N, [Symbol.iterator]: function* () { for (let i = 0; i < N; i++) yield i; } };
  vulTop(w, d, all);
  w._hoeken = richtHoeken(w, null, d);
  vulHoek(w, d, all); vulStijl(w, d, all); vulCanopy(w, d); vulAO(w, d, all);
  return d;
}
function vulTop(w, d, cellen) { for (const i of cellen) d.top[i] = cellTop(w, i); }
function joinsD(w, d, i, j) {
  const top = d.top, dd = Math.abs(top[j] - top[i]);
  if (w.kind[i] === K.STRAND && w.kind[j] === K.ZEE) return true;   // het strand duikt onder water
  if (!natuurlijk(w, j)) return dd < .7;
  const cliffy = (w.band[i] && w.kind[i] === K.ROTS) || (w.band[j] && w.kind[j] === K.ROTS);
  // midden in een steile rotshelling (hogere én lagere buur) wordt de sprong een steile schuine wand: anders lagen er rijen
  // gelijke treden met vlakke richels, wat als terrassen met zaagtand las. Een losse klif tussen vlakker land blijft een wand.
  return dd < (cliffy && !(midHelling(w, d, i) && midHelling(w, d, j)) ? 2.6 : 9);
}
function midHelling(w, d, i) {
  const top = d.top; let hi = false, lo = false;
  for (let m = 0; m < 6; m++) { const j = d.dirN[i * 6 + m]; if (j < 0 || !natuurlijk(w, j)) continue; const dh = top[j] - top[i]; if (dh > 1.9) hi = true; else if (dh < -1.9) lo = true; }
  return hi && lo;
}
// gladde hoogte voor wilde hellingen (gras, maquis, rots): het gemiddelde met de aansluitende buren. Op een steile helling liggen de
// cellen in rijen met grote sprongen; met de ruwe hoogtes gaf het hoekgemiddelde een zaagtand langs elke rij, met deze niet meer.
const HELLING = new Set([K.NAT, K.ROTS]);
function glad(w, d, i) {
  const top = d.top; if (!HELLING.has(w.kind[i]) || !natuurlijk(w, i)) return top[i];
  let s = top[i] * 2, n = 2; for (let m = 0; m < 6; m++) { const j = d.dirN[i * 6 + m]; if (j < 0 || !HELLING.has(w.kind[j]) || !natuurlijk(w, j) || !joinsD(w, d, i, j)) continue; s += top[j]; n++; }
  return s / n;
}
// op een steile wilde helling volstaat één ring niet: de rijen gelijke hoogte bleven als golving zichtbaar (lichte en donkere
// tanden in de steenkleur). Daar middelen we nog een ring verder; elders blijft het bij glad().
const _lm = new THREE.Color();
// de laagkleur gemengd over een stuk rots (hoogte en een paar meter opzij, met wat toeval per plek): de grens tussen twee gesteenten
// wordt zo een zachte, grillige overgang waar de ene laag hier en daar over de andere schuift, geen harde lijn
const LM = [[0, 0, 0], [0, 0, -1.6], [0, 0, 1.6], [3, 0, 0], [-3, 0, 0], [0, 3, 0], [0, -3, 0], [2.2, 2.2, .8], [-2.2, -2.2, -.8], [2.2, -2.2, 2.4], [-2.2, 2.2, -2.4]];
function laagMix(w, x, z, y) { const c = new THREE.Color(0, 0, 0), j = Math.sin(x * 1.7 + z * 2.3) * 1.4, k = Math.cos(x * 2.1 - z * 1.3) * 1.4;
  for (const [dx, dz, dy] of LM) { _lm.copy(rockCol(w.layerAt(x + dx * 1.3 + j, z + dz * 1.3 + k, y + dy).type)); c.r += _lm.r / LM.length; c.g += _lm.g / LM.length; c.b += _lm.b / LM.length; } return c; }
function steil(w, d, i) { const top = d.top; for (let m = 0; m < 6; m++) { const j = d.dirN[i * 6 + m]; if (j >= 0 && Math.abs(top[j] - top[i]) > 2.2 && natuurlijk(w, j)) return true; } return false; }
function glad2(w, d, i) {
  const g = glad(w, d, i); if (!HELLING.has(w.kind[i]) || !natuurlijk(w, i) || !steil(w, d, i)) return g;
  let s = g * 2, n = 2; for (let m = 0; m < 6; m++) { const j = d.dirN[i * 6 + m]; if (j < 0 || !HELLING.has(w.kind[j]) || !natuurlijk(w, j) || !joinsD(w, d, i, j)) continue; s += glad(w, d, j); n++; }
  return s / n;
}
// nog een ring verder (drie in totaal) op steile wilde hellingen: daar liggen de rijen in ongelijke treden (afwisselend een grote en een
// kleine sprong), en met twee ringen bleef de zigzag van de zeshoekrand als rijen driehoekige tanden in het licht zichtbaar
function glad3(w, d, i) {
  const g = glad2(w, d, i); if (!HELLING.has(w.kind[i]) || !natuurlijk(w, i) || !steil(w, d, i)) return g;
  let s = g * 2, n = 2; for (let m = 0; m < 6; m++) { const j = d.dirN[i * 6 + m]; if (j < 0 || !HELLING.has(w.kind[j]) || !natuurlijk(w, j) || !joinsD(w, d, i, j)) continue; s += glad2(w, d, j); n++; }
  return s / n;
}
function vulHoek(w, d, cellen) {
  const { top, corner, dirN, cy } = d;
  for (const i of cellen) {
    const nat = natuurlijk(w, i), gi = nat ? glad3(w, d, i) : top[i];
    for (let k = 0; k < 6; k++) {
      if (!nat) { corner[i * 6 + k] = top[i]; continue; }
      let s = gi, n = 1; const P = [[w.cx(i), w.cz(i), gi]];
      for (const m of [k, (k + 1) % 6]) { const j = dirN[i * 6 + m]; if (j < 0) continue; if (joinsD(w, d, i, j)) { const g = glad3(w, d, j); s += g; n++; P.push([w.cx(j), w.cz(j), g]); } }
      corner[i * 6 + k] = s / n;
      // het hoekpunt ligt niet op het zwaartepunt van de drie cellen (de hoeken zijn verschoven): op een steile helling gaf het
      // gemiddelde dan een knik per vlak, een zaagtand langs elke rij. Daar nemen we de hoogte op het vlak door de drie middens.
      if (n === 3 && Math.max(Math.abs(P[1][2] - gi), Math.abs(P[2][2] - gi)) > .3) {
        const [cxk, czk] = CXZ(P[0][0], P[0][1], k), ux = P[1][0] - P[0][0], uz = P[1][1] - P[0][1], uh = P[1][2] - gi, vx = P[2][0] - P[0][0], vz = P[2][1] - P[0][1], vh = P[2][2] - gi;
        const det = ux * vz - uz * vx;
        if (Math.abs(det) > 1e-6) { const qx = cxk - P[0][0], qz = czk - P[0][1], a = (qx * vz - qz * vx) / det, b = (ux * qz - uz * qx) / det;
          if (a > -.5 && b > -.5 && a + b < 1.5) corner[i * 6 + k] = gi + a * uh + b * vh; }
      }
    }
    cy[i] = nat ? (corner[i * 6] + corner[i * 6 + 1] + corner[i * 6 + 2] + corner[i * 6 + 3] + corner[i * 6 + 4] + corner[i * 6 + 5]) / 6 * .8 + gi * .2 : top[i];
  }
}
function vulStijl(w, d, cellen) {
  const R = d.R;
  for (const i of cellen) {
    R.at(i); const [col, mat] = topStyle(w, i, R);
    const alt = (w.gen[i] || 0) ? PAL.phrygana.clone().lerp(PAL.stro, .4).multiplyScalar(.95 + R() * .1) : col;
    d.col[i * 3] = col.r; d.col[i * 3 + 1] = col.g; d.col[i * 3 + 2] = col.b; d.alt[i * 3] = alt.r; d.alt[i * 3 + 1] = alt.g; d.alt[i * 3 + 2] = alt.b; d.mat[i] = mat;
  }
}
const SCHADUWBOOM = t => !(t.type === T.kussen || t.type === T.struik || t.type === T.wijnrank || t.type >= T.brem && t.type !== T.steeneik && t.type !== T.aleppoden);
function vulCanopy(w, d) {
  const canopy = d.canopy; canopy.fill(0);
  for (const t of w.trees) { if (!SCHADUWBOOM(t)) continue; const y = Math.round(t.z / (Math.sqrt(3) / 2 * CELL)), x = Math.round(t.x / CELL - .5 * (y & 1)); if (x >= 0 && y >= 0 && x < w.W && y < w.H) canopy[y * w.W + x] = Math.min(3, canopy[y * w.W + x] + 1); }
}
/* ingebakken occlusie: per cel hoeveel van de hemel de omgeving (hellingen, huizen, werken) wegneemt;
   per hoekpunt gemiddeld in de tegel; onder bladerdak iets donkerder */
const hoogteMetBouw = (w, d, j) => {
  let h = d.top[j];
  if (w.kind[j] === K.HUIS) { const hs = w.houses[w.owner[j]]; h += hs && !hs.ruin ? 3 + (hs.floors > 1 ? 2.4 : 0) : 1.2; }
  else if (w.busy[j]) h += 2.2;
  return h;
};
function vulAO(w, d, cellen) {
  const { nb, cx, cz } = w, top = d.top;
  const seen = d._seen || (d._seen = new Int32Array(w.N).fill(-1));
  for (const i of cellen) {
    let ring = [i], occ = 0, n = 0; seen[i] = i;
    const xi = cx(i), zi = cz(i);
    // op een wilde helling telt de helling zelf niet als beschutting: enkel wat boven het vlak van de helling uitsteekt (dalwand, huis, rotskop).
    // Anders werd een gelijkmatige steile helling donker, met een zaagtand langs elke rij cellen.
    let gx = 0, gz = 0;
    if (HELLING.has(w.kind[i]) && natuurlijk(w, i)) { let sxx = 0, szz = 0, sxz = 0, sxh = 0, szh = 0;
      for (const j of nb[i]) { if (!HELLING.has(w.kind[j]) || !natuurlijk(w, j)) continue; const ux = cx(j) - xi, uz = cz(j) - zi, dh = top[j] - top[i]; sxx += ux * ux; szz += uz * uz; sxz += ux * uz; sxh += ux * dh; szh += uz * dh; }
      const det = sxx * szz - sxz * sxz; if (Math.abs(det) > 1e-6) { gx = (sxh * szz - szh * sxz) / det; gz = (szh * sxx - sxh * sxz) / det; } }
    for (let r = 1; r <= 3; r++) {
      const nx = []; for (const c of ring) for (const j of nb[c]) if (seen[j] !== i) { seen[j] = i; nx.push(j); }
      const wt = r === 1 ? 1.2 : 1;
      for (const j of nx) { const dd = Math.hypot(cx(j) - xi, cz(j) - zi), e = (hoogteMetBouw(w, d, j) - top[i] - gx * (cx(j) - xi) - gz * (cz(j) - zi)) / dd; occ += Math.max(0, Math.min(1, e * 1.1)) * wt; n += wt; }
      ring = nx;
    }
    d.ao[i] = (1 - .62 * occ / Math.max(1, n)) * (1 - d.canopy[i] * .2);   // onder bladerdak: duidelijk donkerder grond
    seen[i] = -1;   // vrijgeven: de volgende ronde voor dezelfde cel begint schoon
  }
  seen.fill(-1);
}
// cellen binnen 'r' stappen van een verzameling
export function rondom(w, cellen, r) {
  const seen = new Uint8Array(w.N); let fr = [];
  for (const i of cellen) if (!seen[i]) { seen[i] = 1; fr.push(i); }
  const out = fr.slice();
  for (let s = 0; s < r && fr.length; s++) { const nx = []; for (const c of fr) for (const j of w.nb[c]) if (!seen[j]) { seen[j] = 1; nx.push(j); out.push(j); } fr = nx; }
  return out;
}
// de gegevens bijwerken na een wijziging in 'veranderd' (cellen); geeft de cellen terug waarvan de geometrie verandert
export function terreinBijwerken(w, d, veranderd) {
  const r1 = rondom(w, veranderd, 1), r3 = rondom(w, veranderd, 3);
  // de grenzen opnieuw rechttrekken in een ruime kring; de hoeken aan de rand van die kring blijven staan
  const kring = rondom(w, veranderd, 5);
  vulTop(w, d, veranderd);
  richtHoeken(w, new Set(kring), d, veranderd);
  vulHoek(w, d, r1); vulStijl(w, d, veranderd);
  // bladerdak: bomen kunnen weg zijn; elke cel die verandert telt mee voor de occlusie
  const oud = d.canopy.slice(); vulCanopy(w, d); const extra = [];
  for (let i = 0; i < w.N; i++) if (oud[i] !== d.canopy[i]) extra.push(i);
  vulAO(w, d, extra.length ? rondom(w, [...veranderd, ...extra], 3) : r3);
  return rondom(w, [...veranderd, ...extra], 6);   // kring 5 + één cel voor wanden en zachte normalen
}
// de helling van een cel uit zijn zes hoeken, en gemiddeld met de buren: de steilte die de shader voor kale steen en sneeuw gebruikt.
// Met de normaal per vlakje wisselde die van rij tot rij (de rijen van een steile helling liggen in ongelijke treden) en gaf ze
// rijen lichte en donkere driehoeken; deze gladde waarde gaat via baseY (1000 + n.y) naar de shader.
function gradCel(d, i) { let gx = 0, gz = 0; const c = d.corner; for (let k = 0; k < 6; k++) { gx += c[i * 6 + k] * Math.cos(ANG[k]); gz += c[i * 6 + k] * Math.sin(ANG[k]); } return [gx / (3 * RAD), gz / (3 * RAD)]; }
function nyGlad(w, d, i) { let [gx, gz] = gradCel(d, i), n = 1; gx *= 2; gz *= 2; n = 2;
  for (let m = 0; m < 6; m++) { const j = d.dirN[i * 6 + m]; if (j < 0 || !natuurlijk(w, j) || !joinsD(w, d, i, j)) continue; const [a, b] = gradCel(d, j); gx += a; gz += b; n++; }
  gx /= n; gz /= n; return Math.min(.999, 1 / Math.sqrt(1 + gx * gx + gz * gz)); }
// geometrie van één tegel
export function terreinTegel(w, d, cellen) {
  const { N, nb } = w, { top, dirN, corner, cy: cyA } = d;
  const binnen = new Set(cellen), geo = new Geo(), topStart = new Map();
  const C3 = (a, i) => ({ r: a[i * 3], g: a[i * 3 + 1], b: a[i * 3 + 2] });
  const topTris = (i, tag) => {
    const x = w.cx(i), z = w.cz(i), col = C3(d.col, i), alt = C3(d.alt, i), mat = d.mat[i], cy = cyA[i], gen = w.gen[i] || 0, gr = [gen, 99];
    const Cn = [x, cy, z]; geo.smoothNext(natuurlijk(w, i));
    const bY = mat === M.AKKER || mat === M.BRAAK || mat === M.TUIN || mat === M.ZOUT || mat === M.WEIDE || mat === M.GAARD ? (w.fieldAng[i] || 0) : natuurlijk(w, i) && mat <= M.AARDE ? 1000 + nyGlad(w, d, i) : cy - 2;
    for (let k = 0; k < 6; k++) {
      const k2 = (k + 1) % 6, [ax, az] = CXZ(x, z, k), [bx, bz] = CXZ(x, z, k2);
      geo.tri(Cn, [bx, corner[i * 6 + k2], bz], [ax, corner[i * 6 + k], az], col, mat, gr, alt, bY, tag);
      // kale rots: de kleur volgt per hoekpunt de gesteentelaag op die hoogte, zodat de lagen als zachte banden langs de hoogtelijn
      // lopen en niet per cel (dat gaf zeshoekige vlekken en tanden tussen de rijen van een steile helling)
      if (mat === M.ROTSTOP && w.layerAt && w.kind[i] === K.ROTS) { const cc = geo.c, ca = geo.a, n0 = cc.length - 9, P = geo.p, eig = new THREE.Color(col.r, col.g, col.b);
        // gemiddeld over een paar meter hoogte: met één staal per hoekpunt sprong de laaggrens tussen de hoekpunten van rij naar
        // rij heen en weer en las ze als een zaagtand van lichte en donkere tanden
        for (let q = 0; q < 3; q++) { const o = n0 + q * 3, lc = laagMix(w, P[o], P[o + 2], P[o + 1] - .4).lerp(eig, .5); if (w.geo[i] === 1) lc.lerp(PAL.phrygana, .22);   // kale basalt: minder hard tegen de begroeide grond
          cc[o] = ca[o] = lc.r; cc[o + 1] = ca[o + 1] = lc.g; cc[o + 2] = ca[o + 2] = lc.b; } }
    }
    geo.smoothNext(false);
  };
  for (const i of cellen) {
    const x = w.cx(i), z = w.cz(i);
    topStart.set(i, geo.tag.length); topTris(i, i);
    // wanden naar lagere buren (en de rand); een wand hoort bij de cel met het hoogste nummer
    for (let m = 0; m < 6; m++) {
      const j = dirN[i * 6 + m];
      if (j >= 0 && j < i) continue;
      const ka = (m + 5) % 6, kb = m;
      const [Ax, Az] = CXZ(x, z, ka), [Bx, Bz] = CXZ(x, z, kb);
      const hiA = corner[i * 6 + ka], hiB = corner[i * 6 + kb];
      const hjA = j >= 0 ? corner[j * 6 + (m + 3) % 6] : Math.min(hiA, hiB) - 1.5, hjB = j >= 0 ? corner[j * 6 + (m + 2) % 6] : Math.min(hiA, hiB) - 1.5;
      if (Math.abs(hiA - hjA) < .03 && Math.abs(hiB - hjB) < .03) continue;
      const iHigh = (hiA + hiB) > (hjA + hjB), hc = iHigh ? i : j;
      const dx = (iHigh ? 1 : -1) * Math.cos(m * Math.PI / 3), dz = (iHigh ? 1 : -1) * Math.sin(m * Math.PI / 3);
      const diff = Math.abs((hiA + hiB) - (hjA + hjB)) / 2;
      const hk = hc >= 0 ? w.kind[hc] : K.NAT, lowK = iHigh ? (j >= 0 ? w.kind[j] : -1) : w.kind[i];
      let wm = M.BERM, wc = PAL.aarde.clone().lerp(PAL.stro, .3);
      if (hk === K.ZOUT) { wm = M.DROOG; wc = PAL.rots.clone().multiplyScalar(.85); }
      else if (hk === K.TERRAS || (hc >= 0 && w.leveled[hc]) || hk === K.HUIS || hk === K.HOF || hk === K.PLEIN || hk === K.DORS) { wm = M.DROOG; wc = (w.geo[hc] === 1 ? PAL.basalt.clone().lerp(PAL.kalk, .2) : PAL.kalk.clone().lerp(PAL.kalkSchaduw, .35)); }
      else if (hk === K.FORT) { wm = M.METSEL; wc = PAL.kalk.clone(); }
      else if (lowK === K.GROEVE) { wm = M.GROEF; wc = (w.geo[iHigh ? j : i] === 1 ? PAL.basalt : PAL.wit.clone().lerp(PAL.kalk, .55)).clone(); }
      else if (hk === K.ROTS || hk === K.GRACHT || diff > 1.1 || j < 0 || (hk !== K.STRAND && lowK === K.ZEE)) { wm = M.ROTSWAND; const lt = w.layerAt ? w.layerAt((Ax + Bx) / 2, (Az + Bz) / 2, (Math.max(hiA, hiB, hjA, hjB) + Math.min(hiA, hiB, hjA, hjB)) / 2 - .6).type : w.geo[hc]; wc = rockCol(lt).multiplyScalar(.92); }
      if (wm !== M.ROTSWAND) wc.multiplyScalar(.94 + h01(i * 6 + m) * .12);   // rotswand: geen toeval per vlak (dat gaf een lappendeken)
      const lowC = iHigh ? j : i, gen = wm === M.GROEF && lowC >= 0 ? w.gen[lowC] : hc >= 0 ? w.gen[hc] || 0 : 0, alt = wm === M.GROEF ? PAL.rots.clone().multiplyScalar(.9) : PAL.aarde.clone().lerp(PAL.stro, .3);
      const baseY = Math.min(hiA, hiB, hjA, hjB);
      const P1 = [Ax, hiA, Az], P2 = [Bx, hiB, Bz], P3 = [Bx, hjB, Bz], P4 = [Ax, hjA, Az];
      const t1 = faceToward(P1, P2, P3, dx, dz), t2 = faceToward(P1, P3, P4, dx, dz);
      if (wm === M.ROTSWAND) geo.smoothNext(2);
      geo.tri(...t1, wc, wm, [gen, 99], wm === M.DROOG || wm === M.GROEF ? alt : wc, baseY, hc);
      geo.tri(...t2, wc, wm, [gen, 99], wm === M.DROOG || wm === M.GROEF ? alt : wc, baseY, hc);
      geo.smoothNext(false);
      if (wm === M.ROTSWAND && w.layerAt) {
        // de gesteentelagen liggen horizontaal: elke hoek krijgt de kleur van de laag op zijn eigen hoogte, zodat buurvlakken
        // op dezelfde hoogte dezelfde kleur hebben en de lagen als banden doorlopen; het contrast tussen de lagen gaat wat omlaag
        const hoofd = rockCol(w.geo[hc]), cc = geo.c, ca = geo.a, n0 = cc.length - 18;
        for (let q = 0; q < 6; q++) { const P = (q < 3 ? t1 : t2)[q % 3], lc = rockCol(w.layerAt(P[0], P[2], P[1] - .3).type).lerp(hoofd, .45).multiplyScalar(.92);
          cc[n0 + q * 3] = ca[n0 + q * 3] = lc.r; cc[n0 + q * 3 + 1] = ca[n0 + q * 3 + 1] = lc.g; cc[n0 + q * 3 + 2] = ca[n0 + q * 3 + 2] = lc.b; }
      }
    }
  }
  const nT = geo.tag.length;
  // de rand: bovenvlakken van de buurcellen tellen mee voor de zachte normalen en vallen daarna weg (geen naad tussen tegels)
  const rand = new Set(); for (const i of cellen) for (const j of nb[i]) if (!binnen.has(j) && !rand.has(j) && natuurlijk(w, j)) { rand.add(j); topTris(j, -2); }
  let g = geo.geometry();
  if (geo.tag.length > nT) g = knip(g, nT * 3);
  // overgangen tussen cellen: elke bovendriehoek kent de buur aan zijn buitenrand; de shader mengt met ruis
  { const nV = g.attributes.position.count, c2 = new Float32Array(nV * 3), bl = new Float32Array(nV * 2), M0 = g.attributes.mat.array;
    for (let v = 0; v < nV; v++) bl[v * 2] = M0[v];
    const flatOK = (i, j) => !natuurlijk(w, i) && !natuurlijk(w, j) && Math.abs(top[i] - top[j]) < .05;
    for (const [i, ts] of topStart) for (let k = 0; k < 6; k++) {
      const j = dirN[i * 6 + (k + 1) % 6], t = ts + k; if (j < 0) continue;
      const ok = ((natuurlijk(w, i) && natuurlijk(w, j) && joinsD(w, d, i, j) && joinsD(w, d, j, i)) || flatOK(i, j)) && !(w.kind[i] === K.ROTS && w.kind[j] === K.ROTS && d.mat[i] === M.ROTSTOP && d.mat[j] === M.ROTSTOP && w.geo[i] === w.geo[j]); if (!ok) continue;   // tussen twee gesteenten (basalt naast kalk) wel mengen: geen harde lijn
      const sg = j > i ? .5 : -.5;
      for (let v = 0; v < 3; v++) { const q = t * 3 + v; c2[q * 3] = d.col[j * 3]; c2[q * 3 + 1] = d.col[j * 3 + 1]; c2[q * 3 + 2] = d.col[j * 3 + 2]; bl[q * 2] = d.mat[j]; bl[q * 2 + 1] = v === 0 ? 0 : sg; }
    }
    g.setAttribute('col2', new THREE.Float32BufferAttribute(c2, 3)); g.setAttribute('bl', new THREE.Float32BufferAttribute(bl, 2)); }
  // occlusie per hoekpunt: gewogen over de cel en haar buren
  { const P = g.attributes.position.array, tag = g.userData.tag, nV = P.length / 3, out = new Float32Array(nV), { cx, cz } = w;
    for (let v = 0; v < nV; v++) {
      const i = tag[(v / 3) | 0]; if (i < 0) { out[v] = 1; continue; }
      const x = P[v * 3], z = P[v * 3 + 2]; let s = 0, ws = 0;
      let ex = cx(i) - x, ez = cz(i) - z, q = ex * ex + ez * ez; if (q < 5.76) { const wgt = 2.4 - Math.sqrt(q); s += d.ao[i] * wgt; ws += wgt; }
      for (const j of nb[i]) { ex = cx(j) - x; ez = cz(j) - z; q = ex * ex + ez * ez; if (q < 5.76) { const wgt = 2.4 - Math.sqrt(q); s += d.ao[j] * wgt; ws += wgt; } }
      out[v] = ws ? s / ws : d.ao[i];
    }
    g.setAttribute('ao', new THREE.Float32BufferAttribute(out, 1)); }
  return g;
}
// de eerste nV hoekpunten van een geometrie houden
function knip(g, nV) {
  const out = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) out.setAttribute(k, new THREE.BufferAttribute(a.array.slice(0, nV * a.itemSize), a.itemSize));
  out.userData.tag = g.userData.tag.slice(0, nV / 3); out.computeBoundingSphere(); g.dispose();
  return out;
}
// het water van brede rivieren en meren (smalle rivieren zijn linten, zie buildRivers)
export function terreinWater(w, d) {
  const water = new Geo(), { top, dirN } = d;
  for (let i = 0; i < w.N; i++) {
    if (w.kind[i] !== K.RIVIER) continue;
    const x = w.cx(i), z = w.cz(i);
    const wy = k => { let s = top[i] + .55, n = 1; for (const m of [k, (k + 1) % 6]) { const j = dirN[i * 6 + m]; if (j >= 0 && w.kind[j] === K.RIVIER) { s += top[j] + .55; n++; } } return s / n; };
    const yc = top[i] + .55;
    for (let k = 0; k < 6; k++) { const k2 = (k + 1) % 6, [bx, bz] = CXZ(x, z, k2), [ax, az] = CXZ(x, z, k); water.tri([x, yc, z], [bx, wy(k2), bz], [ax, wy(k), az], PAL.water, 0, [0, 99], PAL.water, 0, i); }
  }
  return water.geometry();
}
export function buildTerrain(w, R) {
  const d = terreinData(w, R), tegels = new Map();
  for (const [t, cellen] of tegelCellen(w)) tegels.set(t, terreinTegel(w, d, cellen));
  return { data: d, tegels, water: terreinWater(w, d), top: d.top, corner: d.corner, dirN: d.dirN, cy: d.cy };
}
export function heightAt(w, terr, x, z) {
  // hoogte van het terrein onder een punt (benadering: celcentrum en hoeken)
  const y = Math.round(z / (Math.sqrt(3) / 2 * CELL)), yy = Math.max(0, Math.min(w.H - 1, y));
  const xx = Math.max(0, Math.min(w.W - 1, Math.round(x / CELL - .5 * (yy & 1))));
  let best = yy * w.W + xx, bd = 1e9;
  for (const j of [best, ...w.nb[best]]) { const d = (w.cx(j) - x) ** 2 + (w.cz(j) - z) ** 2; if (d < bd) { bd = d; best = j; } }
  return { i: best, y: terr.top[best] };
}


/* ---------- werken van mensen: bruggen, groeves, werven, ovens, kapellen, veldmuren (E1-E4) ---------- */
export function buildWorks(w, terr, R, alleen = null) {
  R = metAt(R); const geo = new TegelGeo(w, R, alleen, 2), { cx, cz, nb } = w, top = terr.top;
  const stone = PAL.kalk.clone().multiplyScalar(.95), dark = PAL.kalkSchaduw, wood = PAL.hout, fresh = PAL.wit.clone().lerp(PAL.kalk, .45);
  const box = (x, z, y0, y1, sx, sz, ang, col, mat, gr, tag) => geo.box(x, z, y0, y1, sx, sz, ang, col, mat, gr, { tag, baseY: y0 });
  const ground = (x, z) => heightAt(w, terr, x, z).y;
  const wallC0 = PAL.kalk.clone().multiplyScalar(.93);
  // bronnen: water dat uit de rotswand sijpelt, in een kommetje van stenen; natte, bemoste stenen, een geultje stroomaf.
  // Een opgedroogde bron: dezelfde stenen, licht en droog, de kom vol zand.
  for (const b of bronPlekken(w, terr)) {
    if (!geo.at(b.cel, b.cel * 16 + 7)) continue;
    const { x, z, y, dx, dz } = b, g = [0, 99], nat = !b.droog;
    const mos = PAL.rots.clone().multiplyScalar(nat ? .5 : .9).lerp(C('#4f6a33'), nat ? .35 : 0);
    // een kei: een veelhoekig blok met afgeronde kop (zes tot acht hoeken, elk een beetje anders)
    const box = (px, pz, y0, y1, sx, sz, ang, col, mat, gr, tag) => { const n = 6 + Math.floor(R() * 3), pts = [];
      for (let q = 0; q < n; q++) { const a = ang + q / n * 6.283, f = .8 + R() * .3; pts.push([px + Math.cos(a) * sx * .55 * f, pz + Math.sin(a) * sz * .55 * f]); }
      geo.prism(pts, y0, y1 - (y1 - y0) * .18, col, mat, gr, { tag, baseY: y0 });
      geo.prism(pts.map(([qx, qz]) => [px + (qx - px) * .7, pz + (qz - pz) * .7]), y1 - (y1 - y0) * .2, y1, col.clone().multiplyScalar(1.05), mat, gr, { tag, baseY: y0 }); };
    for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283 + R() * .3, r = .95 + R() * .15, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      box(px, pz, y - .2, y + .3 + R() * .14, .42 + R() * .2, .34 + R() * .1, a + Math.PI / 2, (R() < .5 ? mos : PAL.rots.clone().multiplyScalar(nat ? .62 : .95)).clone().multiplyScalar(.9 + R() * .2), M.ROTSTOP, g, b.cel); }
    // tegen de wand: een paar grote natte stenen waar het water tussenuit komt
    for (let k = 0; k < 4; k++) { const s2 = (k - 1.5) * .55, px = x + dx * 1.15 - dz * s2, pz = z + dz * 1.15 + dx * s2;
      box(px, pz, y - .1, y + .55 + R() * .5, .6 + R() * .3, .5, Math.atan2(dz, dx) + R() * .4, mos.clone().multiplyScalar(.85 + R() * .2), M.ROTSTOP, g, b.cel); }
    if (!nat) geo.prism(Array.from({ length: 8 }, (_, q) => [x + Math.cos(q * .785) * .75, z + Math.sin(q * .785) * .75]), y - .1, y + .22, PAL.zand.clone().multiplyScalar(.95), M.ZAND, g, { tag: b.cel, baseY: y - .1 });
    // het geultje: twee rijen stenen van de kom naar beneden
    for (let k = 1; k < 4; k++) for (const sd of [-1, 1]) { const px = x - dx * (1 + k * .5) - dz * sd * .32, pz = z - dz * (1 + k * .5) + dx * sd * .32, gy2 = ground(px, pz);
      box(px, pz, gy2 - .15, gy2 + .12, .34, .26, Math.atan2(dz, dx), mos.clone().multiplyScalar(.95 + R() * .15), M.ROTSTOP, g, b.cel); }
  }
  // bruggen en oversteken: wat er staat volgt het belang van de weg en de kracht van het water
  const wheels = [];
  for (const b of w.bridges) {
    if (!geo.at(b.cell, b.cell * 16 + 1)) continue;
    const i = b.cell, A = [cx(b.a), cz(b.a)], B = [cx(b.b), cz(b.b)], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
    const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, dry = j => w.kind[j] !== K.RIVIER && w.kind[j] !== K.BEDDING;
    const wetTop = Math.min(...(b.cells || [i]).map(c => top[c]));
    const ends = [b.a, b.b].filter(dry).map(j => top[j]);
    const at = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    const side = (x, z, d) => [x - Math.sin(ang) * d, z + Math.cos(ang) * d];
    // het dek sluit aan op het pad: aan elk landhoofd op de hoogte van de grond daar (het padlint ligt op die grond), in het midden
    // zo hoog als het water vraagt; een te lage oever geeft een gebogen rug, zoals een ezelsbrug (Thomas 21 dec: pad en brug sluiten aan)
    const eA = dry(b.a) ? ground(A[0], A[1]) : wetTop + .5, eB = dry(b.b) ? ground(B[0], B[1]) : wetTop + .5;
    const dek = need => { const m = (eA + eB) / 2, h = Math.max(0, need - m); return t => eA + (eB - eA) * t + h * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), .55); };
    const stepStones = (gr, n) => { for (let k = 1; k < n; k++) { const [x, z] = at(k / n); box(x + (R() - .5) * .3, z + (R() - .5) * .3, wetTop - .1, wetTop + .75, .7, .6, R() * 3, PAL.rots, M.ROTSTOP, gr, i); } };
    if (b.type === 'boog' || b.type === 'boog3') {
      const na = b.type === 'boog3' ? 3 : 1, yLow = wetTop - .1;
      const yd = dek(wetTop + (na > 1 ? 3.2 : 2.6)), yMid = yd(.5);
      const g = [b.gen, 99], col = stone.clone().multiplyScalar(.9 + R() * .1), n = 12 * na, wd = b.route ? 2.8 : 2.2;
      const rise = Math.max(1.2, yMid - yLow - .6), pier = na > 1 ? .09 : 0;
      for (let k = 0; k < n; k++) {
        const t = (k + .5) / n, [x, z] = at(t), f = (t * na) % 1, yDeck = yd(t);
        const u = Math.min(1, Math.abs(2 * f - 1) / (1 - pier * na * 2));
        const yA = u >= 1 ? yLow - .3 : yLow + rise * Math.sqrt(Math.max(0, 1 - u * u * 1.25));
        box(x, z, Math.min(yA, yDeck - .5), yDeck, L / n + .02, wd, ang, col, M.METSEL, g, i);
        for (const s of [1, -1]) { const [px, pz] = side(x, z, s * (wd / 2 - .15)); geo.box(px, pz, yDeck, yDeck + .55, L / n + .02, .3, ang, col, M.METSEL, g, { tag: i, baseY: yDeck }); }
      }
      // pijlers met een scherpe kop tegen de stroom
      for (let k = 1; k < na; k++) { const [x, z] = at(k / na); for (const s of [1, -1]) { const [px, pz] = side(x, z, s * (wd / 2 + .45)); box(px, pz, yLow - .3, yLow + 1.6, .9, .9, ang + Math.PI / 4, col.clone().multiplyScalar(.93), M.METSEL, g, i); } }
      for (const t of [0, 1]) { const [x, z] = at(t); box(x, z, ground(x, z) - .4, yd(t) + .02, 1.4, wd + .3, ang, col, M.METSEL, g, i); }
      if (!b.kloof) stepStones([b.ford, b.gen], 6 * na);                       // vóór de brug: de oude voorde (niet in een kloof)
    } else if (b.type === 'plank') {
      // houten brug op schragen: palen in de bedding, een dek van planken, een leuning
      const g = [b.gen, 99], yd = dek(wetTop + 1.1), n = Math.max(2, Math.round(L / 2.6));
      for (let k = 0; k <= n; k++) { const [x, z] = at(k / n); for (const s of [1, -1]) { const [px, pz] = side(x, z, s * .75); box(px, pz, Math.min(wetTop, ground(px, pz)) - .4, yd(k / n) + (k % n ? 0 : 1), .18, .18, ang, wood, M.HOUT, g, i); } }
      for (let k = 0; k < n * 3; k++) { const t = (k + .5) / (n * 3), [x, z] = at(t), y = yd(t) - .06; box(x, z, y, y + .12, L / (n * 3) - .06, 1.8, ang + (R() - .5) * .04, wood.clone().multiplyScalar(.85 + R() * .3), M.HOUT, g, i); }
      for (let k = 0; k < n * 2; k++) for (const s of [1, -1]) { const t = (k + .5) / (n * 2), [x0, z0] = at(t), [px, pz] = side(x0, z0, s * .8); box(px, pz, yd(t) + .85, yd(t) + .97, L / (n * 2) + .02, .1, ang, wood, M.HOUT, g, i); }
      for (let k = 1; k < n; k++) { const [x, z] = at(k / n); for (const s of [1, -1]) { const [px, pz] = side(x, z, s * .8); box(px, pz, yd(k / n), yd(k / n) + .9, .1, .1, ang, wood, M.HOUT, g, i); } }
    } else if (b.type === 'voorde') {
      // een bedding van platte stenen net onder water, en twee palen die de ondiepte aanwijzen
      const g = [b.gen, 99];
      for (let k = 0; k < 7; k++) for (const s of [-.7, 0, .7]) { const [x0, z0] = at((k + .5) / 7), [x, z] = side(x0, z0, s + (R() - .5) * .3); box(x, z, wetTop - .1, wetTop + .32, .8, .7, R() * 3, PAL.rots.clone().multiplyScalar(.85 + R() * .2), M.ROTSTOP, g, i); }
      for (const t of [0, 1]) { const [x0, z0] = at(t), [x, z] = side(x0, z0, 1.3); box(x, z, ground(x, z) - .2, ground(x, z) + 1.6, .16, .16, 0, wood, M.HOUT, g, i); }
    } else if (b.type === 'stenen') {
      stepStones([b.gen, 99], 6);
    } else {
      box(mx, mz, top[i] - .2, top[i] + .28, L * .75, 2.2, ang, PAL.plein.clone().multiplyScalar(.95), M.PLAVEI, [b.gen, 99], i);
    }
  }
  // stroomversnellingen: rotsblokken die het water breken; onder elke val een paar afgevallen blokken
  for (let i = 0; i < w.N; i++) {
    if (w.kind[i] !== K.RIVIER || (w.lake && w.lake[i]) || !(w.rapid[i] || w.fall[i] || w.pool[i])) continue;
    if (!geo.at(i, i * 16 + 2)) continue;
    const n = w.fall[i] ? 2 : w.pool[i] ? 1 : 1 + ((i * 7) % 2), y = top[i];
    for (let k = 0; k < n; k++) {   // afgeronde keien: een lage, onregelmatige veelhoek, deels onder water
      const a = R() * 6.28, r = .3 + R() * 1.1, s = .3 + R() * .45, bx = cx(i) + Math.cos(a) * r, bz = cz(i) + Math.sin(a) * r, a0 = R() * 6;
      const pts = Array.from({ length: 6 }, (_, q) => [bx + Math.cos(a0 + q * 1.047) * s * (.75 + R() * .4), bz + Math.sin(a0 + q * 1.047) * s * (.75 + R() * .4)]);
      const col = rockCol(w.geo[i]).multiplyScalar(.7 + R() * .15);
      geo.prism(pts, y - .2, y + .6 + s * .5, col, M.ROTSTOP, [0, 99], { tag: i, baseY: y - .2 });
      geo.prism(pts.map(([px, pz]) => [bx + (px - bx) * .6, bz + (pz - bz) * .6]), y + .6 + s * .5, y + .75 + s * .7, col, M.ROTSTOP, [0, 99], { tag: i, baseY: y - .2 });
    }
  }
  // het water aan het werk: molens, noria's, sluisjes, bekkens en de stenen goten van de kanalen
  const flowA = i => { const j = w.flowTo[i] >= 0 ? w.flowTo[i] : w.down[i]; return j >= 0 ? Math.atan2(cz(j) - cz(i), cx(j) - cx(i)) : 0; };
  for (const o of w.works) {
    const c = o.cell, x = cx(c), z = cz(c), y = top[c], g = [o.gen, 99];
    if (!geo.at(c, c * 16 + 3)) continue;
    if (o.type === 'molen' || o.type === 'noria') {
      const rv = o.river, rx = cx(rv), rz = cz(rv), wy = top[rv] + .55, a = Math.atan2(rz - z, rx - x), fa = flowA(rv);
      const big = o.type === 'noria', tgt = big && o.to >= 0 ? o.to : -1;
      const r = big ? Math.min(6, Math.max(3, (tgt >= 0 ? Math.max(top[tgt], y) - wy : 3) / 2 + 1.2)) : 1.5;
      const dd = Math.hypot(rx - x, rz - z) || 1, hy = wy + r - (big ? .5 : .55);
      // het rad moet vrij draaien: geen grond of rots binnen de velg (in het vlak van het rad, langs de stroom); anders verder het water in
      const vrij = (px, pz) => { for (let q = -1; q <= 1.001; q += .2) { const gx = px + Math.cos(fa) * q * r, gz = pz + Math.sin(fa) * q * r; for (const s2 of [-1, 1]) { const g2 = ground(gx - Math.sin(fa) * s2 * .4, gz + Math.cos(fa) * s2 * .4); if (g2 > hy - Math.sqrt(Math.max(0, 1 - q * q)) * r + .05) return false; } } return true; };
      let off = big ? Math.min(dd * .62, 2.2) : 2.7, hx = x + (rx - x) / dd * off, hz = z + (rz - z) / dd * off;
      for (let t = 0; t < 4 && !vrij(hx, hz); t++) { off += .6; hx = x + (rx - x) / dd * off; hz = z + (rz - z) / dd * off; }
      if (!vrij(hx, hz)) { o.geenRad = true; continue; }
      const vel = Math.max(.12, w.vel[rv] || .2), spd = (.6 + vel * 2.6) / r;
      wheels.push({ x: hx, y: hy, z: hz, fa, r, wd: big ? .9 : .7, spd, gen: o.gen, big });
      // as op twee stenen pijlers, aan weerszijden van het rad
      for (const s of [-1, 1]) { const px = hx - Math.sin(fa) * s * (big ? .85 : .65), pz = hz + Math.cos(fa) * s * (big ? .85 : .65); box(px, pz, wy - .6, hy + .15, .45, .45, fa, stone, M.METSEL, g, c); }
      if (!big) {
        // het molenhuis: zwaar, weinig ramen, een uitstekende houten luifel boven het rad
        const ma = a + Math.PI / 2, my = Math.min(y, wy + 1.2), x2 = x - Math.cos(a) * .4, z2 = z - Math.sin(a) * .4;
        box(x2, z2, my - .6, y + 3.4, 3.6, 3, ma, PAL.kalk.clone().lerp(PAL.leem, .3), M.DROOG, g, c);
        box(x2, z2, y + 3.4, y + 3.6, 4, 3.4, ma, PAL.dak, M.LEEMDAK, g, c);
        box(x2 - Math.cos(a) * 1.52, z2 - Math.sin(a) * 1.52, y, y + 1.7, .06, .8, a, PAL.gat, M.GAT, g, c);
        box(x2 + Math.cos(a) * 1.52, z2 + Math.sin(a) * 1.52, y + 1.9, y + 2.5, .06, .6, a, PAL.gat, M.GAT, g, c);     // het luik naar het rad
        // de molengoot: een houten trog die het water op het rad stuurt
      } else if (tgt >= 0) {
        // aquaduct: een goot op bogen van de top van het rad naar de akker
        // de goot begint naast de top van het rad (de kruiken gieten erin) en daalt dan gelijkmatig naar het veld
        const tx0 = cx(tgt), tz0 = cz(tgt), sd = Math.sign(-Math.sin(fa) * (tx0 - hx) + Math.cos(fa) * (tz0 - hz)) || 1, gx0 = hx - Math.sin(fa) * sd * .95, gz0 = hz + Math.cos(fa) * sd * .95;
        const tx = tx0, tz = tz0, Lq = Math.hypot(tx - gx0, tz - gz0), qa = Math.atan2(tz - gz0, tx - gx0), y0 = hy + r - .55, y1 = Math.min(y0 - Lq * .012, Math.max(top[tgt] + .3, y0 - Lq * .04)), n = Math.max(3, Math.round(Lq / 2.2));
        const hx2 = gx0, hz2 = gz0;
        for (let k = 0; k < n; k++) {
          const t = (k + .5) / n, qx = hx2 + (tx - hx2) * t, qz = hz2 + (tz - hz2) * t, qy = y0 + (y1 - y0) * t, gy = ground(qx, qz), f = (t * n) % 1;
          const u = Math.abs(2 * f - 1), soff = qy - .5 - Math.max(0, (qy - .5 - gy) * .55) * Math.sqrt(Math.max(0, 1 - u * u * 1.4));
          box(qx, qz, Math.max(gy - .3, Math.min(soff, qy - .5)), qy, Lq / n + .02, .9, qa, wallC0, M.METSEL, g, c);
          for (const s of [1, -1]) geo.box(qx - Math.sin(qa) * s * .38, qz + Math.cos(qa) * s * .38, qy, qy + .3, Lq / n + .02, .14, qa, wallC0, M.METSEL, g, { tag: c, baseY: qy });
        }
        o.aq = { x0: hx2, z0: hz2, x1: tx, z1: tz, y0: y0 + .22, y1: y1 + .22 };
      }
    } else if (o.type === 'sluis') {
      const nx = (w.channels || []).find(ch => ch.cells.includes(c)), k = nx ? nx.cells.indexOf(c) : -1, n2 = nx && nx.cells[Math.max(0, k - 1)];
      const a = n2 !== undefined && n2 !== c ? Math.atan2(cz(c) - cz(n2), cx(c) - cx(n2)) : 0, gy = Math.max(ground(x, z), groundY(w.lev[c]));
      for (const s of [-1, 1]) box(x - Math.sin(a) * s * .45, z + Math.cos(a) * s * .45, gy - .2, gy + .95, .3, .3, a, stone, M.METSEL, g, c);
      box(x, z, gy + .3, gy + .8, .1, .66, a, wood, M.HOUT, g, c);
      box(x, z, gy + .95, gy + 1.05, .14, .14, a + Math.PI / 2, wood, M.HOUT, g, c);
    } else if (o.type === 'bekken') {
      const pts = Array.from({ length: 10 }, (_, k) => [x + Math.cos(k / 10 * 6.283) * 1.9, z + Math.sin(k / 10 * 6.283) * 1.9]);
      const ring = (rr, y0, y1) => { for (let k = 0; k < 10; k++) { const a0 = k / 10 * 6.283, a1 = (k + 1) / 10 * 6.283, am = (a0 + a1) / 2; box(x + Math.cos(am) * rr, z + Math.sin(am) * rr, y0, y1, 2 * rr * Math.sin(Math.PI / 10) + .08, .38, am + Math.PI / 2, stone.clone().multiplyScalar(.9 + R() * .08), M.METSEL, g, c); } };
      ring(1.95, y - .3, y + .7);
      geo.prism(pts, y - .3, y + .05, PAL.rots.clone().multiplyScalar(.6), M.ROTSTOP, g, { tag: c, baseY: y - .3 });
      o.basin = { x, z, y: y + .5, r: 1.8 };
    }
  }
  for (const ch of w.channels || []) {
    if (!ch.cells.length || !geo.at(ch.cells[0], ch.cells[0] * 16 + 8)) continue;
    const g = [ch.gen, 99];
    for (let k = 0; k + 1 < ch.cells.length; k++) {
      const ca = ch.cells[k], cb = ch.cells[k + 1], ax = cx(ca), az = cz(ca), bx = cx(cb), bz = cz(cb), Lc = Math.hypot(bx - ax, bz - az), an = Math.atan2(bz - az, bx - ax);
      const ya = Math.max(terrainY(w, terr, ax, az), groundY(w.lev[ca])) + .42, yb = Math.min(ya, Math.max(terrainY(w, terr, bx, bz), groundY(w.lev[cb])) + .42);
      const mx2 = (ax + bx) / 2, mz2 = (az + bz) / 2, ym = (ya + yb) / 2, gy = Math.min(terrainY(w, terr, mx2, mz2), ym - .3);
      for (const s of [1, -1]) geo.box(mx2 - Math.sin(an) * s * .36, mz2 + Math.cos(an) * s * .36, gy - .15, ym + .12, Lc + .1, .16, an, wallC0, M.METSEL, g, { tag: ca, baseY: gy - .15 });
      geo.box(mx2, mz2, gy - .15, ym - .12, Lc + .1, .6, an, wallC0.clone().multiplyScalar(.85), M.METSEL, g, { tag: ca, baseY: gy - .15 });
    }
  }
  // groeves: losgehakte blokken, een hijsbok; op de werf een hut en stapels maatsteen
  for (const q of w.quarries) {
    const q0 = q.cells.length ? q.cells[0] : q.yard; if (q0 < 0 || q0 === undefined || !geo.at(q0, q0 * 16 + 9)) continue;
    const g = [q.gen, 99], col = (q.stone === 1 ? PAL.basalt : q.stone === 3 ? PAL.zandsteen : fresh).clone();
    for (const c of q.cells) {
      const n = R.int(1, 3);
      for (let k = 0; k < n; k++) { const x = cx(c) + (R() - .5) * 1.8, z = cz(c) + (R() - .5) * 1.8, y = top[c], s = .5 + R() * .6; box(x, z, y, y + s * .7, s * 1.4, s, R() * .4, col.clone().multiplyScalar(.92 + R() * .12), M.METSEL, g, c); }
    }
    if (q.yard >= 0) {
      const c = q.yard, x = cx(c), z = cz(c), y = top[c], a = R() * 3;
      box(x - .6, z - .4, y, y + 2.1, 2.2, 1.8, a, PAL.kalk.clone().lerp(PAL.leem, .4), M.DROOG, g, c);
      box(x - .6, z - .4, y + 2.1, y + 2.25, 2.6, 2.2, a, PAL.dak, M.LEEMDAK, g, c);
      box(x - .6 + Math.cos(a) * 1.12, z - .4 + Math.sin(a) * 1.12, y, y + 1.4, .05, .7, a, PAL.gat, M.GAT, g, c);
      for (let k = 0; k < 4; k++) { const bx = x + .9 + (k % 2) * .75, bz = z + .7 - (k >> 1) * .7; box(bx, bz, y, y + .45 + (k % 3) * .45, .65, .55, a, col.clone().multiplyScalar(.95 + R() * .08), M.BOSSAGE, g, c); }
      box(x + .2, z + 1.2, y, y + .75, 1.1, .5, a, wood, M.HOUT, g, c);                                   // werkbank
      // hijsbok: twee palen en een balk
      const c0 = q.cells[0], hx = cx(c0), hz = cz(c0), hy = top[c0];
      for (const s of [-1, 1]) box(hx + s * .9, hz, hy, hy + 3.6, .16, .16, 0, wood, M.HOUT, [q.gen, q.until], c0);
      box(hx, hz, hy + 3.5, hy + 3.7, 2.1, .18, 0, wood, M.HOUT, [q.gen, q.until], c0);
    }
  }
  for (const o of w.works) {
    const c = o.cell, x = cx(c), z = cz(c), y = top[c], g = [o.gen, 99];
    if (!geo.at(c, c * 16 + 4)) continue;
    if (o.type === 'puin') for (let k = 0; k < 14; k++) { const r = R() * 1.3, a = R() * 6.3, s = .25 + R() * .4; box(x + Math.cos(a) * r, z + Math.sin(a) * r, y - .1, y + s * (1.4 - r * .6), s, s * .8, R() * 3, fresh.clone().multiplyScalar(.85 + R() * .2), M.ROTSTOP, g, c); }
    else if (o.type === 'steenhoop') for (let k = 0; k < 9; k++) { const r = R() * .6, a = R() * 6.3, s = .3 + R() * .25; box(x + Math.cos(a) * r, z + Math.sin(a) * r, y - .1, y + .2 + (1 - r) * .7 * R(), s, s * .8, R() * 3, PAL.rots.clone().multiplyScalar(.85 + R() * .2), M.ROTSTOP, g, c); }
    else if (o.type === 'kalkoven') {
      const pts = Array.from({ length: 9 }, (_, k) => [x + Math.cos(k / 9 * 6.283) * 1.5, z + Math.sin(k / 9 * 6.283) * 1.5]);
      geo.prism(pts, y - .3, y + 2.4, PAL.kalk.clone().multiplyScalar(.9), M.DROOG, g, { tag: c, topCol: PAL.basalt.clone().multiplyScalar(.7), topMat: M.GAT, baseY: y - .3 });
      box(x + 1.45, z, y, y + 1.1, .2, .8, 0, PAL.gat, M.GAT, g, c);
    } else if (o.type === 'kapel') {
      const a = R() * 3;
      box(x, z, y - .3, y + 2.4, 2.4, 3.2, a, PAL.wit, M.KALKWIT, g, c);
      box(x, z, y + 2.4, y + 2.6, 2.6, 3.4, a, PAL.wit.clone().multiplyScalar(.95), M.KALKWIT, g, c);
      box(x + Math.cos(a) * .9, z + Math.sin(a) * .9, y + 2.6, y + 3.4, .5, .9, a, PAL.wit, M.KALKWIT, g, c);
      box(x - Math.cos(a) * 1.22, z - Math.sin(a) * 1.22, y, y + 1.6, .05, .8, a, PAL.gat, M.GAT, g, c);
    } else if (o.type === 'aanlegplaats') {
      let sea = nb[c].find(j => w.kind[j] === K.ZEE) ?? c; const a = Math.atan2(cz(sea) - z, cx(sea) - x);
      for (let k = 0; k < 6; k++) { const t = k * .9; box(x + Math.cos(a) * t, z + Math.sin(a) * t, -.6, .45, .85, 1.6, a, wood, M.HOUT, g, c); }
      for (let k = 0; k < 2; k++) { const bx = x + Math.cos(a) * 3 - Math.sin(a) * (k ? 2 : -2), bz = z + Math.sin(a) * 3 + Math.cos(a) * (k ? 2 : -2); box(bx, bz, -.2, .35, 3.4, 1.1, a + .1, wood.clone().multiplyScalar(1.2), M.HOUT, g, c); }
    }
  }
  // oplossingen van de bewoners (S1)
  const plaster = PAL.wit.clone().lerp(PAL.kalk, .3), wallC = PAL.kalk.clone().multiplyScalar(.93);
  for (const o of w.works) {
    const c = o.cell, x = cx(c), z = cz(c), y = top[c], g = [o.gen, 99];
    if (!geo.at(c, c * 16 + 5)) continue;
    if (o.type === 'steunbeer') {
      const h = w.houses[o.house], r = h.rooms[o.room]; if (!r) continue;
      const a = h.angle, y0 = groundY(r.lev), d = r.w / 2 + .3, side = (o.room % 2 ? -1 : 1);
      const bx = x + Math.cos(a) * d * side, bz = z + Math.sin(a) * d * side, ru = h.ruin || 99;
      geo.box(bx, bz, y0 - .2, y0 + 1.1, .75, .6, a, PAL.kalk.clone().multiplyScalar(.88), M.DROOG, [o.gen, ru], { tag: c, baseY: y0 - .2 });
      geo.box(bx - Math.cos(a) * .15 * side, bz - Math.sin(a) * .15 * side, y0 + 1.1, y0 + 2.2, .45, .55, a, PAL.kalk.clone().multiplyScalar(.88), M.DROOG, [o.gen, ru], { tag: c, baseY: y0 - .2 });
    } else if (o.type === 'stortbak') {
      const pts = Array.from({ length: 8 }, (_, k) => [x + .6 + Math.cos(k / 8 * 6.283) * .8, z + .5 + Math.sin(k / 8 * 6.283) * .8]);
      geo.prism(pts, y - .1, y + .55, plaster, M.KALKWIT, g, { tag: c, baseY: y - .1 });
      box(x + .6, z + .5, y + .55, y + .75, .7, .7, 0, plaster.clone().multiplyScalar(.95), M.KALKWIT, g, c);
    } else if (o.type === 'leiding') {
      // een smalle stenen goot; waar het terrein wegzakt, op pijlertjes
      for (let k = 0; k + 1 < o.cells.length; k++) {
        const a = o.cells[k], b = o.cells[k + 1], ax = cx(a), az = cz(a), bx2 = cx(b), bz2 = cz(b);
        const ya = Math.max(top[a], top[b]) + .35, L = Math.hypot(bx2 - ax, bz2 - az), an = Math.atan2(bz2 - az, bx2 - ax), mx = (ax + bx2) / 2, mz = (az + bz2) / 2;
        const gy = Math.min(top[a], top[b]);
        geo.box(mx + Math.sin(an) * 1.1, mz - Math.cos(an) * 1.1, ya, ya + .3, L + .05, .4, an, wallC, M.METSEL, g, { tag: c, baseY: gy });
        if (ya - gy > .6) geo.box(mx + Math.sin(an) * 1.1, mz - Math.cos(an) * 1.1, gy - .2, ya, .35, .4, an, wallC, M.METSEL, g, { tag: c, baseY: gy - .2 });
      }
    } else if (o.type === 'stadsmuur') {
      // Vernaculaire dorpsmuur (Thomas 19 dec: 'bescheidener, een verstevigde muur volstaat, een eenvoudige poort').
      // Voorbeeld: de mastiekdorpen van Chios, waar de achtergevels van de buitenste huizen samen de muur vormen.
      // Fase 1 (elk dorp): een verstevigde droge muur van breuksteen, ±2,2 m, iets taps, met steunberen aan de buitenkant
      // en een eenvoudige poort: twee stenen wangen, een houten latei en een deur. Waar een huis op de rand staat, is zijn muur de dorpsmuur.
      // Fase 2 (een groter stadje, drie generaties later): dezelfde lijn opgehoogd en bepleisterd (±3 m), de hoofdpoort wordt een
      // laag poortgebouw met een rondboog, en op de scherpste hoek één vierkante uitkijktoren met een plat dak. Geen kantelen.
      const dN = terr.dirN, wc = (w.geo[c] === 1 ? PAL.basalt.clone().lerp(PAL.rots, .35) : PAL.kalk.clone().lerp(PAL.rots, .45)), pk2 = (x, z) => Math.round(x * 4) + ',' + Math.round(z * 4);
      const v = w.villages[o.village], nLive = v ? v.houses.filter(id => !w.houses[id].ruin).length : 0, groot = nLive >= 35, g2 = o.gen + 3;
      const ph1 = groot ? [o.gen, g2] : g, ph2 = [g2, 99];
      // poorten: hoogstens drie, op de drukste wegen; de andere worden een smalle doorgang voor voetgangers
      const gl = o.gates.map(k => o.edges[k]).map(([i, j], q) => ({ k: o.gates[q], s: (w.route[j] ? 10 : 0) + (w.path[j] || 0) })).sort((a, b) => b.s - a.s);
      const hoofd = new Set(gl.slice(0, 3).map(x => x.k)), doorgang = new Set(gl.slice(3).map(x => x.k)), eerste = gl.length ? gl[0].k : -1;
      const E = [], at = new Map();
      o.edges.forEach(([i, j], k) => {
        const m = dN.slice(i * 6, i * 6 + 6).indexOf(j); if (m < 0) return;
        const [Ax, Az] = CXZ(cx(i), cz(i), (m + 5) % 6), [Bx, Bz] = CXZ(cx(i), cz(i), m);
        const ix = (cx(i) - (Ax + Bx) / 2) * .18, iz = (cz(i) - (Az + Bz) / 2) * .18;
        const e = { k, i, j, A: [Ax + ix, Az + iz], B: [Bx + ix, Bz + iz], a: pk2(Ax, Az), b: pk2(Bx, Bz), gate: hoofd.has(k) || doorgang.has(k), huis: w.kind[i] === K.HUIS && !(w.houses[w.owner[i]] || {}).ruin };
        E.push(e); for (const q of [e.a, e.b]) { const l = at.get(q) || []; l.push(e); at.set(q, l); }
      });
      const gy = (x, z) => terrainY(w, terr, x, z), wood2 = PAL.hout.clone().multiplyScalar(.8);
      for (const e of E) if (e.gate) { const [Ax, Az] = e.A, [Bx, Bz] = e.B, L = Math.hypot(Bx - Ax, Bz - Az), an = Math.atan2(Bz - Az, Bx - Ax), mx = (Ax + Bx) / 2, mz = (Az + Bz) / 2, i = e.i;
        const y0 = Math.min(top[i], e.j >= 0 ? top[e.j] : top[i]) - .3, yb = top[i], col = wc.clone().multiplyScalar(.97);
        if (doorgang.has(e.k)) {   // smalle doorgang: de muur eindigt in twee rechte koppen
          for (const s2 of [-1, 1]) box(mx + Math.cos(an) * s2 * (L / 2 - .25), mz + Math.sin(an) * s2 * (L / 2 - .25), y0, yb + 2.3, .6, 1, an, col, M.DROOG, ph1, i);
          if (groot) for (const s2 of [-1, 1]) box(mx + Math.cos(an) * s2 * (L / 2 - .25), mz + Math.sin(an) * s2 * (L / 2 - .25), y0, yb + 3.1, .6, 1, an, col.clone().lerp(PAL.wit, .25), M.PLEISTER, ph2, i);
          continue; }
        // fase 1: twee wangen van grotere stenen, een houten latei, een deur met twee vleugels die openstaan
        for (const s2 of [-1, 1]) {
          const wx = mx + Math.cos(an) * s2 * (L / 2 - .35), wz = mz + Math.sin(an) * s2 * (L / 2 - .35);
          box(wx, wz, y0, yb + 2.7, .9, 1.25, an, col.clone().multiplyScalar(1.04), M.METSEL, ph1, i);
          // deurvleugel, open naar binnen gedraaid
          const ox = -Math.sin(an), oz = Math.cos(an), sgn = ((cx(i) - mx) * ox + (cz(i) - mz) * oz) > 0 ? 1 : -1;
          box(wx - Math.cos(an) * s2 * .9 + ox * sgn * .75, wz - Math.sin(an) * s2 * .9 + oz * sgn * .75, yb, yb + 2.1, .08, 1.15, an + s2 * sgn * .25, wood2, M.HOUT, ph1, i);
        }
        box(mx, mz, yb + 2.3, yb + 2.55, L - .2, .5, an, PAL.hout, M.HOUT, ph1, i);                       // latei
        box(mx, mz, yb + 2.55, yb + 2.85, L - .1, 1.15, an, col, M.DROOG, ph1, i);                       // stenen erboven
        if (!groot) continue;
        // fase 2: een laag poortgebouw met rondboog (de boog als trapjes van blokken), bepleisterd, met een plat dak
        const pc = PAL.wit.clone().lerp(PAL.kalk, .45);
        for (const s2 of [-1, 1]) box(mx + Math.cos(an) * s2 * (L / 2 + .2), mz + Math.sin(an) * s2 * (L / 2 + .2), y0, yb + 4.2, 1.5, e.k === eerste ? 3.2 : 1.6, an, pc, M.PLEISTER, ph2, i);
        const nb2 = 7, span = L - .8;
        for (let q = 0; q < nb2; q++) { const t = (q + .5) / nb2 - .5, u = Math.abs(2 * t), yA = yb + 2.6 + Math.sqrt(Math.max(0, 1 - u * u)) * .9; box(mx + Math.cos(an) * t * span, mz + Math.sin(an) * t * span, yA, yb + 4.2, span / nb2 + .02, e.k === eerste ? 3.2 : 1.6, an, pc, M.PLEISTER, ph2, i); }
        box(mx, mz, yb + 4.2, yb + 4.4, L + 3.4, e.k === eerste ? 3.5 : 1.9, an, pc.clone().multiplyScalar(.95), M.PLEISTER, ph2, i);
      }
      // ketens van muurranden zonder poort
      const used = new Set(), runs = [];
      const other = (e, q) => (at.get(q) || []).find(f => f !== e && !f.gate && !used.has(f));
      for (const e0 of E) { if (e0.gate || used.has(e0)) continue;
        let e = e0, q = e0.a, seen = new Set([e0]); for (;;) { const f = other(e, q); if (!f || seen.has(f)) break; seen.add(f); q = f.a === q ? f.b : f.a; e = f; }
        const pts = [], cells = [], huis = []; let cur = e, from = q; used.add(cur);
        pts.push(cur.a === from ? cur.A : cur.B); for (;;) { const toK = cur.a === from ? cur.b : cur.a; pts.push(cur.a === from ? cur.B : cur.A); cells.push(cur.i); huis.push(cur.huis); const f = other(cur, toK); if (!f) break; used.add(f); from = toK; cur = f; }
        runs.push({ pts, cells, huis });
      }
      let toren = null;
      for (const { pts, cells, huis } of runs) {
        const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
        const dp = (a, b) => { let md = 0, mi = -1; const [ax, az] = pts[a], [bx, bz] = pts[b], L = Math.hypot(bx - ax, bz - az) || 1e-6;
          for (let k = a + 1; k < b; k++) { const d = Math.abs((bx - ax) * (az - pts[k][1]) - (ax - pts[k][0]) * (bz - az)) / L; if (d > md) { md = d; mi = k; } }
          if (md > 1.6) { keep[mi] = 1; dp(a, mi); dp(mi, b); } };
        dp(0, pts.length - 1);
        const V = []; for (let k = 0; k < pts.length; k++) if (keep[k]) V.push([...pts[k], cells[Math.min(k, cells.length - 1)], huis[Math.min(k, huis.length - 1)]]);
        let sb = 0;
        for (let s = 0; s + 1 < V.length; s++) {
          const [ax, az, ci, isH] = V[s], [bx, bz] = V[s + 1], L = Math.hypot(bx - ax, bz - az), an = Math.atan2(bz - az, bx - ax), n = Math.max(1, Math.round(L / 1.4)), col = wc.clone().multiplyScalar(.92 + ((s * 7 + ci) % 5) * .025);
          if (isH) continue;   // hier is de achtergevel van een huis de muur
          const ox = -Math.sin(an), oz = Math.cos(an), sgn = ((cx(ci) - (ax + bx) / 2) * ox + (cz(ci) - (az + bz) / 2) * oz) > 0 ? -1 : 1;   // sgn * (ox, oz) = naar buiten
          for (let q = 0; q < n; q++) { const t0 = q / n, t1 = (q + 1) / n, x = ax + (bx - ax) * (t0 + t1) / 2, z = az + (bz - az) * (t0 + t1) / 2;
            const y1 = gy(ax + (bx - ax) * t0, az + (bz - az) * t0), y2 = gy(ax + (bx - ax) * t1, az + (bz - az) * t1), ylo = Math.min(y1, y2), yhi = Math.max(y1, y2);
            const h1 = Math.round((yhi + 2.2) / .35) * .35, seg = L / n + .04;
            // verstevigde droge muur: brede voet, smallere bovenkant, deklaag van platte stenen
            box(x, z, ylo - .4, ylo + .9, seg, 1.0, an, col.clone().multiplyScalar(.95), M.DROOG, ph1, ci);
            box(x, z, ylo + .9, h1, seg, .78, an, col, M.DROOG, ph1, ci);
            box(x, z, h1, h1 + .16, seg, .92, an + ((q * 5 + ci) % 3 - 1) * .02, col.clone().multiplyScalar(1.08), M.DROOG, ph1, ci);
            sb += seg; if (sb > 6) { sb = 0;   // steunbeer aan de buitenkant
              box(x + ox * sgn * .75, z + oz * sgn * .75, ylo - .3, h1 - .5, .7, .8, an, col.clone().multiplyScalar(.93), M.DROOG, ph1, ci); }
            if (groot) {   // fase 2: opgehoogd en bepleisterd
              const h2 = Math.round((yhi + 3.1) / .35) * .35, pc = PAL.wit.clone().lerp(PAL.kalk, .55).multiplyScalar(.96 + ((q + ci) % 3) * .015);
              box(x, z, ylo - .4, h2, seg, .9, an, pc, M.PLEISTER, ph2, ci);
              box(x, z, h2, h2 + .14, seg, 1.0, an, pc.clone().multiplyScalar(1.04), M.PLEISTER, ph2, ci); }
          }
          if (groot && s > 0) { const [px, pz] = V[s - 1], a0 = Math.atan2(az - pz, ax - px); let d = Math.abs(an - a0) % (2 * Math.PI); d = Math.min(d, 2 * Math.PI - d);
            if (!toren || d > toren[5]) toren = [ax, az, (an + a0) / 2, ci, col, d]; }
        }
      }
      if (toren && toren[5] > .5) { const [X, Z, an, i] = toren, y = gy(X, Z), pc = PAL.wit.clone().lerp(PAL.kalk, .45);
        box(X, Z, y - .6, y + 5.6, 3, 3, an, pc, M.PLEISTER, ph2, i);
        box(X, Z, y + 5.6, y + 5.8, 3.3, 3.3, an, pc.clone().multiplyScalar(.95), M.PLEISTER, ph2, i);
        box(X, Z, y + 5.8, y + 6.5, 3.3, 3.3, an, pc, M.PLEISTER, ph2, i);
        for (const k of [0, 1, 2, 3]) { const a2 = an + k * Math.PI / 2; box(X + Math.cos(a2) * 1.52, Z + Math.sin(a2) * 1.52, y + 4.2, y + 4.9, .06, .35, a2, PAL.gat, M.GAT, ph2, i); } }
    } else if (o.type === 'mijlpaal') {
      box(x, z, y - .2, y + .25, 1, 1, .3, PAL.rots, M.METSEL, [0, 99], c);
      const pts = Array.from({ length: 10 }, (_, k) => [x + Math.cos(k * .628) * .32, z + Math.sin(k * .628) * .32]);
      geo.prism(pts, y + .25, y + 1.9, PAL.kalk.clone().multiplyScalar(.85), M.METSEL, [0, 99], { tag: c, baseY: y + .25 });
    } else if (o.type === 'fontein') {
      const pts = Array.from({ length: 8 }, (_, k) => [x + Math.cos(k / 8 * 6.283 + .39) * 1.3, z + Math.sin(k / 8 * 6.283 + .39) * 1.3]);
      geo.prism(pts, y - .2, y + .25, PAL.rots.clone().multiplyScalar(.6), M.ROTSTOP, g, { tag: c, baseY: y - .2 });
      for (let k = 0; k < 8; k++) { const am = (k + .5) / 8 * 6.283 + .39; box(x + Math.cos(am) * 1.25, z + Math.sin(am) * 1.25, y - .2, y + .7, 1.05, .28, am + Math.PI / 2, plaster, M.KALKWIT, g, c); }
      box(x, z, y, y + 1.6, .45, .45, .39, plaster, M.KALKWIT, g, c); box(x, z, y + 1.6, y + 1.75, .8, .8, .39, plaster, M.KALKWIT, g, c);
      box(x + 1.9, z, y - .1, y + .5, 1.6, .6, 0, wallC, M.METSEL, g, c);     // drinkbak voor de lastdieren
      o.basin = { x, z, y: y + .55, r: 1.15 };
    } else if (o.type === 'keermuur') {
      for (const [i, j] of o.edges) {
        const mx = (cx(i) + cx(j)) / 2, mz = (cz(i) + cz(j)) / 2, an = Math.atan2(cz(j) - cz(i), cx(j) - cx(i)) + Math.PI / 2, yy = Math.min(top[i], top[j]);
        geo.box(mx, mz, yy - .3, top[i] + .7, RAD + .1, .6, an, PAL.rots.clone().multiplyScalar(.9 + R() * .1), M.DROOG, g, { tag: i, baseY: yy - .3 });
      }
    } else if (o.type === 'wachttoren') {
      const a = R() * 1.5;
      box(x, z, y - .5, y + 8.5, 3, 3, a, wallC, M.METSEL, g, c);
      for (let k = 0; k < 4; k++) { const ca = Math.cos(a), sa = Math.sin(a), u = (k % 2 ? 1 : -1) * 1.15, v = (k < 2 ? 1 : -1) * 1.15; box(x + u * ca - v * sa, z + u * sa + v * ca, y + 8.5, y + 9.3, .6, .6, a, wallC, M.METSEL, g, c); }
      box(x + Math.cos(a) * 1.52, z + Math.sin(a) * 1.52, y + 3.5, y + 4.4, .05, .35, a, PAL.gat, M.GAT, g, c);
      box(x, z, y + 9.3, y + 9.45, .5, .5, 0, PAL.basalt.clone().multiplyScalar(.6), M.GAT, g, c); // vuurplaats
    } else if (o.type === 'poort') {
      const a = (o.dir || 0) + Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      for (const sd of [-1, 1]) box(x + ca * 1.5 * sd, z + sa * 1.5 * sd, y - .3, y + 3, .8, 1.2, a, wallC, M.METSEL, g, c);
      box(x, z, y + 3, y + 3.8, 3.8, 1.2, a, wallC, M.METSEL, g, c);
    } else if (o.type === 'graanschuur') {
      const a = R() * 3;
      box(x, z, y - .4, y + 3.6, 6.2, 3.6, a, wallC.clone().multiplyScalar(1.02), M.METSEL, g, c);
      box(x, z, y + 3.6, y + 3.85, 6.5, 3.9, a, PAL.dak, M.LEEMDAK, g, c);
      for (const u of [-2, 0, 2]) box(x + Math.cos(a) * u - Math.sin(a) * 1.82, z + Math.sin(a) * u + Math.cos(a) * 1.82, y + 2.6, y + 3, .3, .05, a, PAL.gat, M.GAT, g, c);
      box(x + Math.cos(a) * 3.12, z + Math.sin(a) * 3.12, y, y + 1.9, .05, 1, a, PAL.hout, M.HOUT, g, c);
    } else if (o.type === 'smidse') {
      const a = R() * 3;
      box(x, z, y - .3, y + 2.3, 3, 2.6, a, PAL.kalk.clone().lerp(PAL.basalt, .25), M.DROOG, g, c);
      box(x, z, y + 2.3, y + 2.45, 3.3, 2.9, a, PAL.dak, M.LEEMDAK, g, c);
      box(x + Math.cos(a) * .9, z + Math.sin(a) * .9, y + 2.45, y + 3.6, .6, .6, a, PAL.basalt.clone().multiplyScalar(.8), M.BASALT, g, c);
      box(x - Math.sin(a) * 1.32, z + Math.cos(a) * 1.32, y, y + 1.9, 1.3, .05, a, PAL.gat, M.GAT, g, c);
    } else if (o.type === 'kraam') {
      const a = R() * 3, cloth = [C('#B5654A'), C('#C9A65E'), C('#7E8FA8'), C('#E8DCC4')][R.int(0, 3)];
      for (const [u, v] of [[-.9, -.6], [.9, -.6], [-.9, .6], [.9, .6]]) box(x + Math.cos(a) * u - Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v, y, y + 2.1, .1, .1, a, PAL.hout, M.HOUT, g, c);
      box(x, z, y + 2.1, y + 2.16, 2.3, 1.7, a, cloth, M.HOUT, g, c);
      box(x, z, y + .7, y + .85, 2, 1.2, a, PAL.hout.clone().multiplyScalar(1.2), M.HOUT, g, c);
      for (let k = 0; k < 4; k++) box(x + Math.cos(a) * (k - 1.5) * .45, z + Math.sin(a) * (k - 1.5) * .45, y + .85, y + 1.15, .3, .3, 0, [PAL.aarde, PAL.stro, C('#9c6b4e'), PAL.olijf][k], M.HOUT, g, c);
    } else if (o.type === 'karavanserai') {
      // binnenplaats met een ring van gewelfde ruimtes, één poort
      const a = R() * 1.2, S = 9, T2 = 2.6, ca = Math.cos(a), sa = Math.sin(a);
      const P2 = (u, v) => [x + u * ca - v * sa, z + u * sa + v * ca];
      for (const [u, v, L, D] of [[0, -S / 2 + T2 / 2, S, T2], [0, S / 2 - T2 / 2, S, T2], [-S / 2 + T2 / 2, 0, T2, S - 2 * T2], [S / 2 - T2 / 2, -2.2, T2, S - 2 * T2 - 3.2 + .8]]) { const [px, pz] = P2(u, v); box(px, pz, y - .6, y + 3.4, L, D, a, wallC, M.METSEL, g, c); }
      { const [px, pz] = P2(S / 2 - T2 / 2, 2.4); box(px, pz, y - .6, y + 3.4, T2, 1.2, a, wallC, M.METSEL, g, c); const [qx, qz] = P2(S / 2 - T2 / 2, 1.2); box(qx, qz, y + 2.6, y + 3.4, T2, 1.4, a, wallC, M.METSEL, g, c); }
      { const [px, pz] = P2(0, 0); box(px, pz, y - .1, y + .05, S - 2 * T2, S - 2 * T2, a, PAL.plein, M.PLAVEI, g, c); box(px, pz, y, y + .8, 1, 1, a, plaster, M.KALKWIT, g, c); }
    }
  }
  // de kust: boten op het strand, netten op palen, een visrek, een zouthoop
  for (const o of w.works) {
    const c = o.cell, x = cx(c), z = cz(c), y = top[c], g = [o.gen, 99];
    if (!geo.at(c, c * 16 + 6)) continue;
    if (o.type === 'boot') {
      const sea = nb[c].find(j => w.kind[j] === K.ZEE) ?? c, a = Math.atan2(cz(sea) - z, cx(sea) - x) + (R() - .5) * .4;
      boatGeo(geo, x, y + .05, z, a, R() < .5 ? C('#7a5a42') : C('#5f6f7a'), g, c, .9, true);
    } else if (o.type === 'netten') {
      for (let k = 0; k < 3; k++) { const px = x - 1.3 + k * 1.3, pz = z + (R() - .5) * .3; box(px, pz, y, y + 1.9, .1, .1, 0, PAL.hout, M.HOUT, g, c); }
      box(x - .65, z, y + .6, y + 1.8, 1.25, .04, 0, C('#5c5248'), M.HOUT, g, c); box(x + .65, z, y + .7, y + 1.8, 1.25, .04, 0, C('#6b5e4e'), M.HOUT, g, c);
      for (let k = 0; k < 4; k++) box(x + (R() - .5) * 2, z + .8 + R() * .3, y, y + .3, .7, .5, R() * 3, C('#5c5248'), M.HOUT, g, c); // netten op de grond
    } else if (o.type === 'visrek') {
      for (const u of [-1, 1]) box(x + u, z, y, y + 1.5, .08, .08, 0, PAL.hout, M.HOUT, g, c);
      for (const h of [.9, 1.3]) { box(x, z, y + h, y + h + .05, 2.1, .05, 0, PAL.hout, M.HOUT, g, c); for (let k = 0; k < 7; k++) box(x - .9 + k * .3, z, y + h - .32, y + h, .1, .04, 0, C('#a8a49a'), M.HOUT, g, c); }
    } else if (o.type === 'havenhoofd') {
      // stenen havenhoofd: recht de zee in, dan een knik die de ligplaats beschut; op de kop een vuurbaken
      const sea = nb[c].find(j => w.kind[j] === K.ZEE) ?? c; let a = Math.atan2(cz(sea) - z, cx(sea) - x) + .35 * o.bend;
      let px = x + Math.cos(a) * 2, pz = z + Math.sin(a) * 2; const col = stone.clone().multiplyScalar(.82), seg = 2.2;
      for (let k = 0; k < 17; k++) {
        if (k === 10) a -= 1.0 * o.bend;
        const wd = 3.4, yb = -4.5, yt = .9;
        box(px, pz, yb, yt, seg + .15, wd, a, col.clone().multiplyScalar(.92 + R() * .12), M.METSEL, g, c);
        const ox = -Math.sin(a) * (wd / 2 - .25), oz = Math.cos(a) * (wd / 2 - .25);
        box(px + ox * o.bend, pz + oz * o.bend, yt, yt + .7, seg + .15, .5, a, col, M.METSEL, g, c);    // borstwering aan de zeekant
        if (k % 3 === 1) box(px - ox * o.bend * 1.05, pz - oz * o.bend * 1.05, yt, yt + .45, .3, .3, a, dark, M.ROTSTOP, g, c); // meerpaal
        // breekstenen tegen de voet
        for (let q = 0; q < 2; q++) { const s2 = (R() < .5 ? 1 : -1), d = wd / 2 + .6 + R() * .6; box(px - Math.sin(a) * d * s2 + (R() - .5), pz + Math.cos(a) * d * s2 + (R() - .5), -2.5, -.2 + R() * .5, 1.1 + R() * .5, 1 + R() * .5, R() * 3, PAL.rots, M.ROTSTOP, g, c); }
        px += Math.cos(a) * seg; pz += Math.sin(a) * seg;
      }
      // vuurbaken
      box(px, pz, -4.5, 1, 4.2, 4.2, a, col, M.METSEL, g, c);
      box(px, pz, 1, 6.5, 2.2, 2.2, a, plaster, M.KALKWIT, [o.gen + 2, 99], c);
      box(px, pz, 6.5, 6.8, 2.7, 2.7, a, col, M.METSEL, [o.gen + 2, 99], c);
      box(px, pz, 6.8, 7.4, .9, .9, a, C('#5a3a22'), M.HOUT, [o.gen + 2, 99], c);
      w.beacon = [px, 7.6, pz];
    } else if (o.type === 'zouthoop') {
      for (let k = 0; k < 3; k++) { const pts = Array.from({ length: 7 }, (_, q) => [x - 1 + k + Math.cos(q / 7 * 6.283) * .7, z + (k - 1) * .4 + Math.sin(q / 7 * 6.283) * .7]); geo.prism(pts, y - .1, y + .2, C('#f2efe8'), M.KALKWIT, g, { tag: c, topCol: C('#f4f1ea') }); geo.prism(pts.map(([px, pz]) => [x - 1 + k + (px - (x - 1 + k)) * .5, z + (k - 1) * .4 + (pz - z - (k - 1) * .4) * .5]), y + .2, y + .75, C('#f4f1ea'), M.KALKWIT, g, { tag: c }); }
    }
  }
  // veldmuren: lage droge-steenmuren rond akkers, boomgaarden en tuinen. De grenzen zijn rechtgetrokken (richtHoeken);
  // hier wordt elke rand een stuk doorlopende muur: brede voet, smallere kruin, een deklaag van rechtop gezette stenen,
  // een hoeksteen waar de muur knikt en twee hogere posten waar ze ophoudt (een doorgang naar pad of erf).
  const ANG6 = Array.from({ length: 6 }, (_, k) => (30 + 60 * k) * Math.PI / 180);
  const edges = [], ends = new Map(), pk = (x, z) => Math.round(x * 4) + ',' + Math.round(z * 4);
  // een kleine moestuin (1-3 cellen) krijgt geen volle veldmuur maar een lage rij stenen (rand), zonder deklaag of posten
  const veldMaat = new Map(); for (let i = 0; i < w.N; i++) if (w.field[i] >= 0) veldMaat.set(w.field[i], (veldMaat.get(w.field[i]) || 0) + 1);
  for (let i = 0; i < w.N; i++) {
    const k = w.kind[i]; if (k !== K.AKKER && k !== K.BOOMGAARD && k !== K.TUIN && !(k === K.WEIDE && w.field[i] >= 0)) continue;
    for (let m = 0; m < 6; m++) {
      const j = terr.dirN[i * 6 + m]; if (j < 0 || w.field[j] === w.field[i] || w.kind[j] === K.PAD || w.kind[j] === K.HUIS) continue;
      if (w.field[j] >= 0 && j < i) continue;
      // twee percelen van dezelfde soort naast elkaar: geen muur ertussen (de grens is een voor of een rij stenen), anders wordt het een doolhof
      if (w.field[j] >= 0 && w.kind[j] === k) continue;
      const ka = (m + 5) % 6, kb = m;
      const [Ax, Az] = cornerXZ(cx(i) + RAD * Math.cos(ANG6[ka]), cz(i) + RAD * Math.sin(ANG6[ka])), [Bx, Bz] = cornerXZ(cx(i) + RAD * Math.cos(ANG6[kb]), cz(i) + RAD * Math.sin(ANG6[kb]));
      // iets naar binnen in het perceel: de muur staat op het perceel, niet half over de rand
      const L = Math.hypot(Bx - Ax, Bz - Az) || 1e-6, nx = -(Bz - Az) / L, nz = (Bx - Ax) / L, sg = ((cx(i) - Ax) * nx + (cz(i) - Az) * nz) > 0 ? .18 : -.18;
      const e = { i, ax: Ax + nx * sg, az: Az + nz * sg, bx: Bx + nx * sg, bz: Bz + nz * sg, ya: terr.corner[i * 6 + ka], yb: terr.corner[i * 6 + kb], ka: pk(Ax, Az), kb: pk(Bx, Bz), laag: k === K.TUIN && (veldMaat.get(w.field[i]) || 0) <= 3 };
      edges.push(e);
      for (const q of [e.ka, e.kb]) { const l = ends.get(q) || []; l.push(e); ends.set(q, l); }
    }
  }
  const wallCol = i => (w.geo[i] === 1 ? PAL.basalt.clone().lerp(PAL.rots, .35) : PAL.kalk.clone().lerp(PAL.rots, .5));
  const H0 = .62, BW = .3, TW = .2;
  for (const e of edges) {
    if (!geo.at(e.i, e.i * 16 + 10)) continue;
    const i = e.i, g = [w.gen[i], 99], col = wallCol(i).multiplyScalar(.92 + ((i * 7919) % 97) / 97 * .1), cap = col.clone().multiplyScalar(1.07);
    const dx = e.bx - e.ax, dz = e.bz - e.az, L = Math.hypot(dx, dz) || 1e-6, ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    const ext = .1, ax = e.ax - ux * ext, az = e.az - uz * ext, bx = e.bx + ux * ext, bz = e.bz + uz * ext;
    // hoogte per hoek uit de plek zelf: twee muurstukken die een hoek delen, krijgen daar dezelfde kruin
    let hA = H0 + (((e.ka.length * 31 + e.ka.charCodeAt(1) * 17) % 13) / 13 - .5) * .12;
    let hB = H0 + (((e.kb.length * 31 + e.kb.charCodeAt(1) * 17) % 13) / 13 - .5) * .12;
    const yA = e.ya, yB = e.yb, base = Math.min(yA, yB) - .25;
    if (e.laag) { hA *= .42; hB *= .42; }
    const P = (x, z, y, o) => [x + nx * o, y, z + nz * o];
    geo.ref = [(ax + bx) / 2, (yA + yB) / 2 + .3, (az + bz) / 2];
    for (const s of [1, -1]) geo.quad(P(ax, az, yA - .25, BW * s), P(bx, bz, yB - .25, BW * s), P(bx, bz, yB + hB, TW * s), P(ax, az, yA + hA, TW * s), col, M.DROOG, g, col, base, i);
    geo.quad(P(ax, az, yA + hA, -TW), P(bx, bz, yB + hB, -TW), P(bx, bz, yB + hB, TW), P(ax, az, yA + hA, TW), cap, M.DROOG, g, cap, base, i);
    geo.ref = null;
    // deklaag: rechtop gezette platte stenen, dicht tegen elkaar
    if (e.laag) continue;
    const n = Math.max(2, Math.round(L / .38));
    for (let q = 0; q < n; q++) { const t = (q + .5) / n, x = e.ax + dx * t, z = e.az + dz * t, y = yA + (yB - yA) * t + hA + (hB - hA) * t, hh = .09 + ((q * 13 + i) % 5) * .012;
      geo.box(x, z, y - .02, y + hh, L / n * .96, TW * 2 + .04 - ((q * 7 + i) % 3) * .03, Math.atan2(dz, dx), cap, M.DROOG, g, { tag: i, baseY: base }); }
  }
  // knopen: hoeksteen waar muren samenkomen, posten waar een muur ophoudt
  for (const [q, l] of ends) {
    if (!geo.at(l[0].i, l[0].i * 16 + 11)) continue;
    if (l.every(e => e.laag)) continue;   // een lage tuinrand heeft geen posten of hoekstenen
    const e = l[0], atA = e.ka === q, x = atA ? e.ax : e.bx, z = atA ? e.az : e.bz, y = atA ? e.ya : e.yb, col = wallCol(e.i).multiplyScalar(.95), g = [w.gen[e.i], 99];
    const a = Math.atan2(e.bz - e.az, e.bx - e.ax);
    if (l.length === 1) { geo.box(x, z, y - .25, y + H0 + .38, .62, .62, a, col, M.DROOG, g, { tag: e.i, baseY: y - .25 }); geo.box(x, z, y + H0 + .38, y + H0 + .5, .7, .7, a, col.clone().multiplyScalar(1.08), M.DROOG, g, { tag: e.i, baseY: y - .25 }); }
    else { const l2 = l[1], b2 = Math.atan2(l2.bz - l2.az, l2.bx - l2.ax), turn = Math.abs(Math.sin(a - b2)); if (turn > .25 || l.length > 2) geo.box(x, z, y - .25, y + H0 + .16, .64, .64, (a + b2) / 2, col, M.DROOG, g, { tag: e.i, baseY: y - .25 }); }
  }
  // aansluitingen in het dorp. Per rand tussen twee cellen:
  // - kade: waar dorp en water elkaar raken een gemetselde kademuur tot onder water, een deklaag van grote platen,
  //   meerpalen en om de zoveel meter een trap naar het water (zee) of een wasplaats (rivier)
  // - terras: de keermuur krijgt een deksteen, zodat de rand af is
  // - plein: een lage zitrand (de bank langs het plein) waar het plein niet aan een huis of straat grenst
  { const ANG6b = Array.from({ length: 6 }, (_, k) => (30 + 60 * k) * Math.PI / 180), vd = dorpAfstand(w);
    let kn = 0;
    for (let i = 0; i < w.N; i++) {
      const k = w.kind[i]; if (vd[i] > 8) continue;
      if (!geo.at(i, i * 16 + 12)) continue;
      for (let m = 0; m < 6; m++) {
        const j = terr.dirN[i * 6 + m]; if (j < 0) continue;
        const ka = (m + 5) % 6, kb = m;
        const [Ax, Az] = cornerXZ(cx(i) + RAD * Math.cos(ANG6b[ka]), cz(i) + RAD * Math.sin(ANG6b[ka])), [Bx, Bz] = cornerXZ(cx(i) + RAD * Math.cos(ANG6b[kb]), cz(i) + RAD * Math.sin(ANG6b[kb]));
        const L = Math.hypot(Bx - Ax, Bz - Az) || 1e-6, an = Math.atan2(Bz - Az, Bx - Ax), mx = (Ax + Bx) / 2, mz = (Az + Bz) / 2;
        const ox = cx(j) - mx, oz = cz(j) - mz, ol = Math.hypot(ox, oz) || 1, ux = ox / ol, uz = oz / ol;   // naar buiten (naar j)
        const g = [w.gen[i] || 0, 99], ti = top[i];
        if (isKade(w, top, i, j)) {
          const sea = w.kind[j] === K.ZEE, wl = sea ? 0 : top[j] + .55, col = (w.geo[i] === 1 ? PAL.basalt.clone().lerp(PAL.kalk, .25) : PAL.kalk.clone().lerp(PAL.rots, .2)).multiplyScalar(.9 + ((i * 13) % 7) * .02);
          const foot = sea ? Math.min(top[j], -2.2) : top[j] - .2;
          box(mx + ux * .25, mz + uz * .25, foot, ti + .02, L + .12, .9, an, col, M.METSEL, g, i);
          // deklaag van grote platen, net buiten de muur
          const n = Math.max(2, Math.round(L / .9));
          for (let q = 0; q < n; q++) { const t = (q + .5) / n - .5; geo.box(mx + Math.cos(an) * t * L + ux * .32, mz + Math.sin(an) * t * L + uz * .32, ti - .05, ti + .14 + (q % 2) * .02, L / n * .95, 1.05, an, col.clone().multiplyScalar(1.1), M.METSEL, g, { tag: i, baseY: foot }); }
          // natte rand en algen net boven de waterlijn
          box(mx + ux * .72, mz + uz * .72, wl - .25, wl + .28, L + .1, .04, an, col.clone().multiplyScalar(.55), M.METSEL, g, i);
          kn = (Math.imul(i * 6 + m, 2654435761) >>> 0) % 210 + 1;   // vast per rand: een herbouw verplaatst geen trap
          if (kn % 5 === 0 && ti - wl > .5) {   // trap naar het water, langs de muur
            const st = Math.max(2, Math.ceil((ti - wl) / .25));
            for (let q = 0; q < st; q++) { const t = (q + .5) / st - .5, yy = ti - (q + 1) * (ti - wl + .1) / st; box(mx + Math.cos(an) * t * L * .9 + ux * 1.0, mz + Math.sin(an) * t * L * .9 + uz * 1.0, foot, yy, L * .9 / st + .02, .7, an, col, M.METSEL, g, i); }
          } else if (kn % 3 === 0) {   // meerpaal
            const px = mx + ux * .45, pz = mz + uz * .45;
            geo.prism(Array.from({ length: 6 }, (_, q) => [px + Math.cos(q * 1.047) * .16, pz + Math.sin(q * 1.047) * .16]), ti + .1, ti + .6, sea ? C('#6a6460') : PAL.hout, sea ? M.METSEL : M.HOUT, g, { tag: i, baseY: ti });
          }
          if (!sea && kn % 7 === 3) {   // wasplaats aan de rivier: schuine wasstenen in het water
            for (const t of [-.25, .25]) geo.box(mx + Math.cos(an) * t * L + ux * 1.1, mz + Math.sin(an) * t * L + uz * 1.1, wl - .4, wl + .12, .7, .55, an, col.clone().multiplyScalar(1.05), M.METSEL, g, { tag: i, baseY: wl - .4 });
          }
          continue;
        }
        if ((k === K.TERRAS || k === K.TUIN || (w.leveled[i] && (k === K.BOOMGAARD || k === K.AKKER))) && ti - top[j] > .45 && w.kind[j] !== K.HUIS && !isKade(w, top, i, j)) {
          const col = (w.geo[i] === 1 ? PAL.basalt.clone().lerp(PAL.kalk, .3) : PAL.kalk.clone().lerp(PAL.kalkSchaduw, .2)).multiplyScalar(1.02);
          geo.box(mx + ux * .1, mz + uz * .1, ti - .14, ti + .1, L + .08, .5, an, col, M.DROOG, g, { tag: i, baseY: top[j] });
          continue;
        }
        if (k === K.PLEIN && w.kind[j] !== K.PLEIN && w.kind[j] !== K.HUIS && w.kind[j] !== K.PAD && w.kind[j] !== K.HOF && Math.abs(ti - top[j]) < 1.6 && ((i + m) % 4)) {
          const col = PAL.kalk.clone().lerp(PAL.wit, .25);
          geo.box(mx - ux * .3, mz - uz * .3, ti - .1, ti + .42, L * .86, .5, an, col, M.METSEL, g, { tag: i, baseY: ti - .1 });
          geo.box(mx - ux * .3, mz - uz * .3, ti + .42, ti + .5, L * .9, .58, an, col.clone().multiplyScalar(1.06), M.METSEL, g, { tag: i, baseY: ti - .1 });
        }
      }
    } }
  // De kust zoals ze rond de Egeïsche en Ionische eilanden werkelijk is (zie BRONNEN.md, 'Kusttypes'):
  // - rotskust van kalksteen: net boven de waterlijn een donkere, ruwe band (biokarst: blauwalgen en
  //   grazers vreten de steen aan) met eronder een uitgeholde getijdennis; aan de voet van hoge kliffen soms een vlakke
  //   rotsbank (brandingsplatform) die net boven het water ligt
  // - zandstrand: aan de waterlijn platen strandrots (beachrock, verkit zand, licht hellend naar zee) en hoger op het strand
  //   een donkerbruine wal van aangespoeld zeegras (Posidonia), vooral na de winterstormen
  // - kiezelstrand (kalksteen): bleke ronde kiezels, de golven schuiven ze in een rug op
  { const isZee = j => j >= 0 && w.kind[j] === K.ZEE, h = k => ((Math.imul(k, 2654435761) >>> 0) % 1000) / 1000;
    const bio = PAL.rots.clone().lerp(C('#4a4741'), .5), nis = C('#2c2a27'), alg = C('#5b6b45');
    for (let i = 0; i < w.N; i++) {
      const k = w.kind[i]; if (k !== K.ROTS && k !== K.STRAND) continue;
      let zee = false; for (let m = 0; m < 6; m++) if (isZee(terr.dirN[i * 6 + m])) { zee = true; break; } if (!zee) continue;
      if (!geo.at(i, i * 16 + 13)) continue;
      const X = cx(i), Z = cz(i), ti = top[i];
      for (let m = 0; m < 6; m++) {
        const j = terr.dirN[i * 6 + m]; if (!isZee(j)) continue;
        const ka = (m + 5) % 6, kb = m, [Ax, Az] = CXZ(X, Z, ka), [Bx, Bz] = CXZ(X, Z, kb);
        const L = Math.hypot(Bx - Ax, Bz - Az) || 1e-6, an = Math.atan2(Bz - Az, Bx - Ax), mx = (Ax + Bx) / 2, mz = (Az + Bz) / 2;
        const ox = cx(j) - mx, oz = cz(j) - mz, ol = Math.hypot(ox, oz) || 1, ux = ox / ol, uz = oz / ol, r = h(i * 6 + m);
        if (k === K.ROTS && ti > 1.2) {
          // donkere band en nis op de rotswand (iets voor de wand, zodat ze er niet in verdwijnt)
          geo.ref = [X, ti * .5, Z];
          const P = (x, z, y, d) => [x + ux * d, y, z + uz * d];
          geo.quad(P(Ax, Az, .15, .05), P(Bx, Bz, .15, .05), P(Bx, Bz, Math.min(ti - .1, 1.9 + r * .9), .05), P(Ax, Az, Math.min(ti - .1, 1.9 + r * .9), .05), bio, M.ROTSWAND, [0, 99], bio, -1, i);
          geo.quad(P(Ax, Az, -.35, .06), P(Bx, Bz, -.35, .06), P(Bx, Bz, .15, .06), P(Ax, Az, .15, .06), nis, M.ROTSWAND, [0, 99], nis, -1, i);
          geo.quad(P(Ax, Az, -.6, .07), P(Bx, Bz, -.6, .07), P(Bx, Bz, -.35, .07), P(Ax, Az, -.35, .07), alg, M.ROTSWAND, [0, 99], alg, -1, i);
          geo.ref = null;
          // brandingsplatform aan de voet van hoge kliffen
          if (ti > 3.5 && r < .3) {
            const n = 7, pts = []; for (let q = 0; q < n; q++) { const a = an + Math.PI + q / (n - 1) * Math.PI, rr = (L / 2) * (.9 + h(i * 31 + q) * .35); pts.push([mx + Math.cos(a) * rr * .2 + ux * (Math.sin(q / (n - 1) * Math.PI) * (1.2 + r * 3)) + Math.cos(an) * (q / (n - 1) - .5) * L, mz + Math.sin(a) * rr * .2 + uz * (Math.sin(q / (n - 1) * Math.PI) * (1.2 + r * 3)) + Math.sin(an) * (q / (n - 1) - .5) * L]); }
            geo.prism(pts, -1.2, .18, rockCol(w.geo[i]).multiplyScalar(.72), M.ROTSTOP, [0, 99], { tag: i, baseY: -1.2 });
          }
        } else if (k === K.STRAND) {
          const kiezel = isKiezel(w, i);
          if (!kiezel && r < .45) {   // strandrots: twee of drie platen op de waterlijn, licht hellend naar zee
            const n = 2 + (r < .2 ? 1 : 0);
            for (let q = 0; q < n; q++) { const t = (q + .5) / n - .5, px = mx + Math.cos(an) * t * L * .9 + ux * (.2 + h(i * 7 + q) * .6), pz = mz + Math.sin(an) * t * L * .9 + uz * (.2 + h(i * 7 + q) * .6);
              const pts = Array.from({ length: 5 }, (_, s2) => { const a = an + s2 * 1.2566 + h(i * 13 + q * 5 + s2) * .5, rr = .55 + h(i * 17 + q * 5 + s2) * .35; return [px + Math.cos(a) * rr * 1.3, pz + Math.sin(a) * rr * .8]; });
              geo.prism(pts, -.35, .05 + h(i + q) * .08, PAL.zand.clone().lerp(PAL.rots, .55).multiplyScalar(.85), M.ROTSTOP, [0, 99], { tag: i, baseY: -.35 }); }
          }
          if (r > .35) {   // zeegraswal: een lage donkere rug, evenwijdig met de waterlijn, wat hoger op het strand
            const d = 1.1 + h(i * 3 + m) * .5, nseg = 3;
            for (let q = 0; q < nseg; q++) { const t = (q + .5) / nseg - .5, px = mx + Math.cos(an) * t * L - ux * d, pz = mz + Math.sin(an) * t * L - uz * d, y = ground(px, pz);
              box(px, pz, y - .1, y + .06 + h(i * 11 + q) * .1, L / nseg * (.8 + h(i * 19 + q) * .4), .55 + h(i * 23 + q) * .3, an + (h(i * 29 + q) - .5) * .2, C('#6a5640').multiplyScalar(.85 + h(i + q * 7) * .3), M.AARDE, [0, 99], i); }
          }
          if (kiezel) {   // kiezelrug: bleke ronde stenen, dicht bij de waterlijn
            for (let q = 0; q < 7; q++) { const t = h(i * 37 + q) - .5, d = .3 + h(i * 41 + q) * 1.1, px = mx + Math.cos(an) * t * L - ux * d, pz = mz + Math.sin(an) * t * L - uz * d, y = ground(px, pz), s = .12 + h(i * 43 + q) * .16;
              geo.prism(Array.from({ length: 5 }, (_, s2) => [px + Math.cos(s2 * 1.2566 + q) * s, pz + Math.sin(s2 * 1.2566 + q) * s * .8]), y - .05, y + s * .7, (w.geo[i] === 1 ? PAL.basalt : PAL.wit).clone().lerp(PAL.rots, .35 + h(i * 47 + q) * .3), M.ROTSTOP, [0, 99], { tag: i, baseY: y - .05 }); }
          }
        }
      }
    }
    // losse rotsen in zee (w.zeeRots): een brok of twee, ruw en getrapt; onderaan de donkere biokarstband en een groene algenzoom
    // op de waterlijn, bovenaan bleker (zout en vogels). Gesteente zoals het land ernaast.
    if (w.zeeRots) for (let i = 0; i < w.N; i++) {
      const hr = w.zeeRots[i]; if (!hr || !geo.at(i, i * 16 + 14)) continue;
      const X = cx(i) + (h(i * 5) - .5) * 1.6, Z = cz(i) + (h(i * 7) - .5) * 1.6, top0 = hr / 10, n = 1 + (h(i * 9) < .45 ? 1 : 0) + (h(i * 11) < .15 ? 1 : 0);
      let g = 0; for (const j of w.nb[i]) if (w.kind[j] !== K.ZEE) { g = w.geo[j]; break; }
      const base = rockCol(g);
      for (let q = 0; q < n; q++) {
        const a0 = h(i * 13 + q) * 6.28, d0 = q ? .9 + h(i * 17 + q) * .8 : 0, px = X + Math.cos(a0) * d0, pz = Z + Math.sin(a0) * d0;
        const H = q ? top0 * (.3 + h(i * 19 + q) * .5) : top0, R = .55 + Math.min(1.4, H * .35) + h(i * 23 + q) * .4;
        // een ruwe kegel: ringen op enkele hoogtes, elke hoek eigen straal en hoogte, de top scheef en gekarteld
        const nv = 8, hs = [-2.2, .02, .6, Math.max(.9, H * .55), Math.max(1.1, H * .82)], fs = [1.2, 1.1, 1, .78, .45], top = Math.max(hs[4] + .25, H);
        const pt = (r, v) => { const a = v / nv * 6.2832 + (h(i * 29 + q * 7 + v) - .5) * .5, rr = R * fs[r] * (.72 + h(i * 31 + q * 11 + v * 3 + r) * .56), dy = r >= 3 ? (h(i * 37 + v + r * 5) - .5) * H * .25 : 0;
          return [px + Math.cos(a) * rr, hs[r] + dy, pz + Math.sin(a) * rr * .85]; };
        const P = hs.map((_, r) => Array.from({ length: nv }, (_, v) => pt(r, v)));
        const apex = [px + (h(i * 41 + q) - .5) * R * .6, top, pz + (h(i * 43 + q) - .5) * R * .6];
        const kleur = y => (y < .02 ? alg : y < .6 ? bio : y < H * .6 ? base.clone().multiplyScalar(.66) : base.clone().multiplyScalar(.85).lerp(PAL.wit, .15)).clone().multiplyScalar(.9 + h(i + q * 3 + Math.round(y * 3)) * .16);
        geo.ref = [px, H * .5, pz];
        for (let r = 0; r + 1 < P.length; r++) for (let v = 0; v < nv; v++) { const A = P[r][v], B = P[r][(v + 1) % nv], Cc = P[r + 1][(v + 1) % nv], D = P[r + 1][v], col = kleur((A[1] + D[1]) / 2);
          geo.tri(A, Cc, B, col, M.ROTSWAND, [0, 99], col, -2.2, i); geo.tri(A, D, Cc, col, M.ROTSWAND, [0, 99], col, -2.2, i); }
        for (let v = 0; v < nv; v++) { const A = P[P.length - 1][v], B = P[P.length - 1][(v + 1) % nv], col = kleur(top); geo.tri(A, apex, B, col, M.ROTSTOP, [0, 99], col, -2.2, i); }
        geo.ref = null;
      }
    }
  }
  return { tegels: geo.geometries(), wheels };
}

/* ---------- boten: romp in lagen, steven, mast en latijnzeil ---------- */
/* een kleine middellandse boot (kaïki / trechantiri): spitse boeg en spiegel, opgaande zeeg, overnaadse gangen in een eigen verf
   met een kleurband onder het berghout, rood-bruin onder de waterlijn, een binnenkant met vloerdelen en doften, een hoge voorsteven,
   ogen op de boeg, een roer, en volgens het soort riemen, een net met kurken of balen vracht. Elke boot kiest zijn kleuren uit zijn plek.
   hull: basiskleur (bepaalt mee de keuze), s: schaal (1 = 4,8 m), beached: op het strand (op stutten, zonder zeil),
   opt: { soort: 'visser' | 'sloep' | 'vracht', riemen, net, id } */
export function boatGeo(geo, x, y, z, a, hull, g, tag, s = 1, beached = false, sail = true, opt = {}) {
  const ca = Math.cos(a), sa = Math.sin(a), P3 = (u, h, v) => [x + u * ca - v * sa, y + h, z + u * sa + v * ca], P = (u, v) => [x + u * ca - v * sa, z + u * sa + v * ca];
  let sd = ((opt.id ?? (Math.round(x * 13) * 7919 + Math.round(z * 17) * 104729)) ^ Math.round(hull.r * 255) * 31) >>> 0;
  const Rb = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const soort = opt.soort || (s > 1.6 ? 'vracht' : 'visser');
  const L = 4.8 * s, B = 1.7 * s, D = .8 * s, keel = beached ? .02 : -.2 * s, NS = 14, NH = 5;   // diepgang klein: de vloer blijft boven het zeevlak
  // verf: wit met blauw, blauw met wit, oker met rood, groen met wit, of geteerd hout met een okerband
  const SCH = [['#e9e4d8', '#3d6a8a'], ['#3f6c8c', '#ece6d6'], ['#c9a25a', '#9a3e2c'], ['#4f7a5e', '#e6dfcf'], ['#e6e0d2', '#9a3e2c'], [null, '#c9a25a']];
  const [vk, bk] = SCH[Math.floor(Rb() * SCH.length)], verf = vk ? C(vk) : hull.clone().multiplyScalar(.75), band = C(bk), onder = C('#6e3a2c'), hout = C('#8a6c4c'), donker = C('#4a3526');
  const ou = verf.clone().lerp(C('#bdb5a4'), Rb() * .35);   // verbleekt door zon en zout
  const sheer = u => D * (1 + .42 * Math.pow(Math.abs(2 * u / L), 2.3) * (u > 0 ? 1.15 : .8));
  const hb = u => B / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u / L), u > 0 ? 2.1 : 2.8)), .55) + .03 * s;
  const pt = (u, k, side, inw = 1) => { const t = k / NH, h = keel + sheer(u) * t, b = hb(u) * (.2 + .8 * Math.pow(t, .5)) * inw; return P3(u, h, side * b); };
  for (let i = 0; i < NS; i++) {
    const u0 = -L / 2 + L * i / NS, u1 = -L / 2 + L * (i + 1) / NS;
    for (const side of [-1, 1]) for (let k = 0; k < NH; k++) {
      const c = (k === 0 ? onder : k === NH - 1 ? band : ou.clone().multiplyScalar(.95 + ((k + i) % 2) * .05)).clone();
      geo.ref = P3((u0 + u1) / 2, keel + D * .4, 0);   // buitenhuid: naar buiten
      geo.quad(pt(u0, k, side), pt(u1, k, side), pt(u1, k + 1, side), pt(u0, k + 1, side), c, M.HOUT, g, c, y + keel, tag);
      geo.ref = P3((u0 + u1) / 2, keel + D * .6, side * 30);   // binnenkant: naar het midden
      const ci = hout.clone().multiplyScalar(.75 + k * .05); geo.quad(pt(u0, k, side, .94), pt(u1, k, side, .94), pt(u1, k + 1, side, .94), pt(u0, k + 1, side, .94), ci, M.HOUT, g, ci, y + keel, tag);
    }
    // kiel en vloerdelen
    geo.ref = P3((u0 + u1) / 2, keel + 3, 0); geo.quad(pt(u0, 0, -1), pt(u1, 0, -1), pt(u1, 0, 1), pt(u0, 0, 1), donker, M.HOUT, g, donker, y + keel, tag);
    geo.ref = P3((u0 + u1) / 2, keel - 3, 0); { const fy = keel + .26 * s, f = hout.clone().multiplyScalar(.95 + (i % 2) * .06), w0 = hb(u0) * .55, w1 = hb(u1) * .55; geo.quad(P3(u0, fy, -w0), P3(u1, fy, -w1), P3(u1, fy, w1), P3(u0, fy, w0), f, M.HOUT, g, f, y + keel, tag); }
    // berghout bovenop: een smalle donkere rand
    for (const side of [-1, 1]) { const A = pt(u0, NH, side), Bq = pt(u1, NH, side), Ai = pt(u0, NH, side, .86), Bi = pt(u1, NH, side, .86); geo.ref = P3((u0 + u1) / 2, keel - 5, 0); geo.quad(A, Bq, [Bi[0], Bi[1] + .02, Bi[2]], [Ai[0], Ai[1] + .02, Ai[2]], donker, M.HOUT, g, donker, y + keel, tag); }
  }
  geo.ref = null;
  const top = u => keel + sheer(u);
  // voorsteven (hoog, iets naar voren) en achtersteven met roer
  geo.box(...P(L / 2 + .05 * s, 0), y + keel, y + top(L / 2) + .38 * s, .16 * s, .1 * s, a, donker, M.HOUT, g, { tag });
  geo.box(...P(-L / 2 - .02 * s, 0), y + keel, y + top(-L / 2) + .12 * s, .14 * s, .1 * s, a, donker, M.HOUT, g, { tag });
  geo.box(...P(-L / 2 - .14 * s, 0), y + keel - (beached ? 0 : .12 * s), y + top(-L / 2) - .05 * s, .22 * s, .05 * s, a, hout.clone().multiplyScalar(.8), M.HOUT, g, { tag });
  geo.box(...P(-L / 2 - .1 * s, 0), y + top(-L / 2) + .05 * s, y + top(-L / 2) + .1 * s, .7 * s, .06 * s, a, hout, M.HOUT, g, { tag });   // helmstok
  // ogen op de boeg (wit met een donkere pupil), beide kanten
  for (const side of [-1, 1]) { const u = L / 2 - .55 * s, b = hb(u) + .015 * s, yy = keel + sheer(u) * .72; geo.box(...P(u, side * b), y + yy, y + yy + .12 * s, .26 * s, .02 * s, a, C('#f1ece0'), M.HOUT, g, { tag }); geo.box(...P(u + .02 * s, side * (b + .012 * s)), y + yy + .02 * s, y + yy + .1 * s, .1 * s, .02 * s, a, C('#1e2a36'), M.HOUT, g, { tag }); }
  // doften
  for (const u of soort === 'sloep' ? [-.22, .14] : [-.28, .02, .26]) { const uu = u * L; geo.box(...P(uu, 0), y + keel + D * .52, y + keel + D * .52 + .05 * s, .24 * s, hb(uu) * 1.85, a, hout.clone().multiplyScalar(1.05), M.HOUT, g, { tag }); }
  // riemen: op de doften gelegd (of in de dollen bij een sloep, die roeit zelf)
  if ((opt.riemen ?? soort === 'visser') && soort !== 'sloep') for (const side of [-1, 1]) geo.box(...P(.05 * L, side * .28 * B), y + keel + D * .6, y + keel + D * .6 + .05 * s, L * .8, .07 * s, a + side * .04, hout.clone().multiplyScalar(.9), M.HOUT, g, { tag });
  // het net: een donkere hoop achterin met witte en gele kurken
  if (soort === 'visser' && (opt.net ?? Rb() < .7)) { const [nx, nz] = P(-.3 * L, .05 * B), ny = y + keel + .26 * s, r = .42 * s, nc = C(Rb() < .5 ? '#6a5f52' : '#7a4a3a');
    geo.prism(Array.from({ length: 7 }, (_, q) => [nx + Math.cos(q * .9) * r * (.8 + Rb() * .3), nz + Math.sin(q * .9) * r * (.8 + Rb() * .3)]), ny, ny + .32 * s, nc, M.HOUT, g, { tag, baseY: ny });
    for (let k = 0; k < 6; k++) { const an = Rb() * 6.28, rr = Rb() * r; geo.box(nx + Math.cos(an) * rr, nz + Math.sin(an) * rr, ny + .3 * s, ny + .37 * s, .08 * s, .05 * s, an, C(k % 2 ? '#e9dfc4' : '#d8b04a'), M.HOUT, g, { tag }); } }
  // vracht: balen en kruiken onder een zeil
  if (soort === 'vracht') for (const [u, v, f] of [[.12, -.15, 1], [-.08, .18, .85], [.25, .12, .7], [-.22, -.1, .9]]) geo.box(...P(u * L, v * B), y + keel + .26 * s, y + keel + .26 * s + .32 * s * f, .5 * s * f, .42 * s * f, a + u, C('#b9a27a').multiplyScalar(.9 + Rb() * .2), M.HOUT, g, { tag });
  if (beached) { for (const u of [-.22, .22]) geo.box(...P(u * L, -B * .55), y - .05, y + .15, .2, .2, a + 1.57, PAL.hout, M.HOUT, g, { tag }); }
  if (sail && !beached && soort !== 'sloep') {
    const um = L * .16, mh = 3.6 * s;
    geo.box(...P(um, 0), y + keel + .1 * s, y + mh, .11 * s, .11 * s, a, PAL.hout, M.HOUT, g, { tag });
    // latijnzeil: een ra schuin over de mast, het doek in banen, iets bol, aan beide kanten getekend
    const ra0 = [L * .62, 1.25 * s], ra1 = [-L * .5, 4.6 * s], voet = [um + .05 * s, keel + D + .35 * s], bol = .32 * s * (opt.wind ?? 1);
    const Pz = (uu, v) => { const tp = [ra0[0] + (ra1[0] - ra0[0]) * uu, ra0[1] + (ra1[1] - ra0[1]) * uu], bt = [ra0[0] + (voet[0] - ra0[0]) * uu * .55 + (voet[0] - ra0[0]) * .0, ra0[1] + (voet[1] - ra0[1]) * uu * .9];
      const uq = tp[0] + (bt[0] - tp[0]) * v, hq = tp[1] + (bt[1] - tp[1]) * v; return P3(uq, hq, bol * Math.sin(Math.PI * v) * Math.sin(Math.PI * uu)); };
    for (let i = 0; i < 2; i++) { const A = P3(ra0[0] + (ra1[0] - ra0[0]) * i * .5, ra0[1] + (ra1[1] - ra0[1]) * i * .5, 0), Bq = P3(ra0[0] + (ra1[0] - ra0[0]) * (i + 1) * .5, ra0[1] + (ra1[1] - ra0[1]) * (i + 1) * .5, 0); geo.ref = null; geo.quad([A[0], A[1] - .04, A[2]], [Bq[0], Bq[1] - .04, Bq[2]], [Bq[0], Bq[1] + .04, Bq[2]], [A[0], A[1] + .04, A[2]], donker, M.HOUT, g, donker, y, tag); }
    const doek = C(Rb() < .8 ? '#efe6d2' : '#d9b98a');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const c = doek.clone().multiplyScalar(i % 2 ? .95 : 1);
      geo.ref = null; geo.quad(Pz(i / 4, j / 3), Pz((i + 1) / 4, j / 3), Pz((i + 1) / 4, (j + 1) / 3), Pz(i / 4, (j + 1) / 3), c, M.HOUT, g, c, y, tag); geo.quad(Pz(i / 4, j / 3), Pz(i / 4, (j + 1) / 3), Pz((i + 1) / 4, (j + 1) / 3), Pz((i + 1) / 4, j / 3), c, M.HOUT, g, c, y, tag); }
  }
}

/* ---------- de zee: ondiep turkoois naar diep blauw, branding die ademt, glinstering ---------- */
/* de golven: een som van vijf lopende golven rond de windrichting (diepwater: hoeksnelheid √(g·k)); de wind (ZEE.s 0..1) en storm
   bepalen de hoogte, de kust dempt ze (minder diep = lager). Dezelfde formule in de shader en hier, zodat boten op de golven drijven.
   ZEE.dx, ZEE.dz: richting waarin de golven lopen (met de wind mee); beeld.js zet ze uit het weer van de dag. */
export const ZEE = { dx: .8, dz: .6, s: .3, storm: 0 };
const GOLF = [[38, 0, .48], [21, .42, .3], [13, -.55, .2], [8.5, .9, .13], [6, -.25, .09]];   // golflengte (m), hoek t.o.v. de wind, deel van de hoogte
export const zeeHoogte = (s, storm) => .05 + .5 * s * s + .9 * storm;
// de kust dempt de golven: zelfde regel als de shader (ondiep = lager)
export function zeeDemp(w, terr, x, z) { const i = heightAt(w, terr, x, z).i; if (i < 0 || i >= w.N) return 1; const d = w.kind[i] === K.ZEE ? Math.min(12, w.shore[i]) : 0, u = Math.max(0, Math.min(1, (d - .15) / 3.35)); return u * u * (3 - 2 * u); }
export function zeeGolf(x, z, t, demp = 1) {
  const A = zeeHoogte(ZEE.s, ZEE.storm) * demp; let y = 0, gx = 0, gz = 0;
  for (const [L, off, f] of GOLF) { const c = Math.cos(off), sn = Math.sin(off), dx = ZEE.dx * c - ZEE.dz * sn, dz = ZEE.dx * sn + ZEE.dz * c, k = 6.2832 / L, om = Math.sqrt(9.81 * k);
    const th = k * (dx * x + dz * z) - om * t + off * 7, a = A * f; y += a * Math.sin(th); gx += a * k * dx * Math.cos(th); gz += a * k * dz * Math.cos(th); }
  return { y, gx, gz };
}
const GOLF_GLSL = /* glsl */`
vec3 golf(vec2 p, float t, float A){   // hoogte, en de helling in x en z
  vec3 r = vec3(0.); vec2 wd = normalize(uGolf.xy + 1e-4);
  ${GOLF.map(([L, off, f]) => `{ float c = ${Math.cos(off).toFixed(5)}, sn = ${Math.sin(off).toFixed(5)}; vec2 d = vec2(wd.x * c - wd.y * sn, wd.x * sn + wd.y * c); float k = ${(6.2832 / L).toFixed(5)}, om = ${Math.sqrt(9.81 * 6.2832 / L).toFixed(5)};
    float th = k * dot(d, p) - om * t + ${(off * 7).toFixed(4)}, a = A * ${f.toFixed(3)}; r.x += a * sin(th); r.yz += a * k * d * cos(th); }`).join('\n  ')}
  return r;
}`;
export function buildSea(w) {
  const tex = new Float32Array(w.W * w.H);
  for (let i = 0; i < w.N; i++) tex[i] = w.kind[i] === K.ZEE ? Math.min(12, w.shore[i]) / 12 : 0;
  const dt = new THREE.DataTexture(tex, w.W, w.H, THREE.RedFormat, THREE.FloatType); dt.magFilter = dt.minFilter = THREE.LinearFilter; dt.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uShore: { value: dt }, uMap: { value: new THREE.Vector2(w.W * CELL, w.H * CELL * Math.sqrt(3) / 2) }, uTime: U.uTime, uSunDir: U.uSunDir, uSkyTop: U.uSkyTop, uSunHaze: U.uSunHaze, uFogCol: { value: C('#ddd') }, uFogDen: { value: .002 }, uMist: U.uMist, uMistBank: U.uMistBank, uMistCol: U.uMistCol, uNight: { value: 0 }, uHor: { value: C('#ece2d0') }, uStorm: U.uStorm, uRain: U.uRain,
      uGolf: { value: new THREE.Vector4(.8, .6, .3, 0) }, uKlem: U.uKlem, uKlemOn: U.uKlemOn },
    vertexShader: `uniform sampler2D uShore; uniform vec2 uMap; uniform float uTime; uniform vec4 uGolf; varying vec3 vP; varying vec3 vN; varying float vH; varying float vA;
      ${GOLF_GLSL}
      void main(){ vec4 p = modelMatrix * vec4(position, 1.);
        vec2 uv = vec2(p.x / uMap.x, p.z / uMap.y); float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
        float d = mix(12., texture(uShore, clamp(uv, 0., 1.)).r * 12., inside);
        float A = (.05 + .5 * uGolf.z * uGolf.z + .9 * uGolf.w) * smoothstep(.15, 3.5, d) * (1. - smoothstep(1400., 2600., length(p.xz - cameraPosition.xz)));
        vec3 g = golf(p.xz, uTime, A); p.y += g.x; vH = g.x / max(A, .01); vA = A;
        vN = normalize(vec3(-g.y, 1., -g.z)); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `
      uniform float uKlemOn; uniform vec4 uKlem;
      uniform sampler2D uShore; uniform vec2 uMap; uniform float uTime, uFogDen, uNight, uStorm, uMist, uMistBank, uRain; uniform vec3 uMistCol; uniform vec3 uSunDir, uSkyTop, uSunHaze, uFogCol, uHor; uniform vec4 uGolf; varying vec3 vP; varying vec3 vN; varying float vH; varying float vA;
      float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      void main(){
        if (uKlemOn > .5 && (vP.x < uKlem.x || vP.x > uKlem.y || vP.z < uKlem.z || vP.z > uKlem.w)) discard;
        vec2 uv = vec2(vP.x / uMap.x, vP.z / uMap.y);
        float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
        float d = mix(12., texture2D(uShore, uv).r * 12., inside);       // cellen uit de kust
        if (inside > .5 && d < .02) d = .02;
        // golven: de grote uit de vertex (vN), de rimpels erop uit ruis die met de wind meetrekt; hoe harder de wind, hoe ruwer
        vec2 wd = normalize(uGolf.xy + 1e-4); vec2 q = vP.xz * .35; float t = uTime, ws = uGolf.z;
        float n1 = vn(q + wd * t * (.25 + ws * .6)), n2 = vn(q * 2.3 + wd * t * (.4 + ws) + vec2(t * .07, -t * .05)), n3 = vn(q * 6.1 + wd * t * 1.2), n4 = vn(q * 15. + wd * t * 2.1 + vec2(-t * .3, t * .2));
        float camD = length(vP - cameraPosition), ver = 1. / (1. + camD * .012);   // veraf: de rimpels vervagen tot een gladde spiegel (geen ruisvlekken)
        float ru = (.45 + ws * 1.1 + uStorm * 1.1 + uRain * .4);
        vec2 rp = vec2((n1 - .5) * .35 * ver + (n2 - .5) * .3 * ver + (n3 - .5) * .22 * min(ver * 1.6, 1.) + (n4 - .5) * .16 * smoothstep(.15, .6, ver),
                       (n2 - .5) * .35 * ver + (n1 - .5) * .2 * ver + (n4 - .5) * .14 * smoothstep(.15, .6, ver) - (n3 - .5) * .12);
        vec3 N = normalize(vN + vec3(rp.x, 0., rp.y) * ru * .6);
        vec3 V = normalize(cameraPosition - vP), Ld = normalize(uSunDir);
        // kleur naar diepte
        vec3 c = mix(vec3(.55, .80, .74), vec3(.30, .62, .64), smoothstep(.2, 2.5, d));
        c = mix(c, vec3(.17, .40, .50), smoothstep(2., 8., d));
        c = mix(c, vec3(.30, .38, .38), uStorm * .55);                    // bij storm: grijsgroen, opgewoeld
        c += vec3(.03, .12, .10) * smoothstep(.2, 1., vH) * (.4 + ws) * smoothstep(1.5, 5., d);   // licht door de kam van een golf
        c *= 1. - .12 * smoothstep(-.2, -1., vH) * smoothstep(1.5, 5., d);                           // donkere dalen
        float fres = pow(1. - max(dot(N, V), 0.), 4.);
        vec3 Rf = reflect(-V, N); vec3 lucht = mix(mix(uHor, vec3(.70, .80, .86), .55), uSkyTop, smoothstep(-.05, .3, Rf.y));          // weerspiegelde hemel: lichte horizon, blauwer naar boven
        c = mix(c, lucht, .08 + .7 * fres);
        float lit = .55 + .45 * max(Ld.y, 0.); c *= lit * (1. - uNight * .75);
        // glinstering van de zon
        float rl = max(dot(reflect(-Ld, N), V), 0.); float sp = (pow(rl, 400.) * 2.2 + pow(rl, 40.) * .18) * smoothstep(-.05, .15, Ld.y);
        c += uSunHaze * sp * 1.6 * (1. - uNight) * (1. - uStorm * .9);
        // branding: banden die naar het strand lopen en breken
        float wave = sin((d * 2.2 - t * .55) * 6.283 + vn(vP.xz * .15) * 4.);
        float foam = smoothstep(.75, 1., wave) * (1. - smoothstep(.2, 1.4, d)) * (.5 + .5 * vn(vP.xz * 1.3 + t * .2));
        foam += (1. - smoothstep(.02, .3, d)) * (.55 + .45 * vn(vP.xz * 2. - t * .3)) * inside;
        // storm: de branding wordt breed en wit, verder op zee schuimkoppen die met de wind meetrekken
        foam += uStorm * smoothstep(.55, 1., wave) * (1. - smoothstep(.5, 4.5, d)) * (.6 + .4 * vn(vP.xz * .8 + t * .4));
        vec2 wq = vec2(vP.x * .09 + vP.z * .05, vP.z * .3 - vP.x * .12) + vec2(t * .3, t * .1);   // langgerekte schuimstrepen
        foam += uStorm * smoothstep(.74, .9, vn(wq) * .65 + vn(vP.xz * .9 - t * .4) * .35) * .55;
        // schuimkoppen vanaf een stevige bries (~4 Bft): wit op de kammen, dat achter de kam uitwaaiert
        float wk = smoothstep(.4, .85, ws + uStorm * .5);
        foam += wk * smoothstep(.55, .95, vH + (vn(vP.xz * .7 + wd * t * 1.5) - .5) * .5) * smoothstep(2., 5., d) * (.5 + .5 * vn(vP.xz * 2.2 - wd * t));
        // helder ondiep water: lichtnet (caustiek) van de golfjes op de bodem, turkoois waar het ondiep is
        float ond = 1. - smoothstep(.15, 1.6, d);
        float k1 = abs(vn(vP.xz * .9 + vec2(t * .25, t * .17)) - .5), k2 = abs(vn(vP.xz * 1.3 - vec2(t * .2, -t * .23) + 5.) - .5);
        float caus = (1. - smoothstep(.0, .09, min(k1, k2))) * ond * smoothstep(-.05, .2, Ld.y) * (1. - uStorm);
        c = mix(c, vec3(.42, .78, .74) * lit, ond * .25) + vec3(.9, .95, .8) * caus * .22 * lit;
        c = mix(c, vec3(.96, .96, .93) * lit, clamp(foam, 0., 1.) * .85);
        float a = mix(.44, .97, smoothstep(.1, 1.9, d)) + caus * .12;   // niet helderder: dan tekent de getrapte bodem zich af   // ondiep helder, al snel troebel genoeg dat de getrapte bodem wegvalt a = max(a, foam * .9);
        // nevel zoals op het land
        float dist = length(vP - cameraPosition), od = uFogDen * dist; float fog = 1. - exp(-od * od);
        c = mix(c, uFogCol, fog);
        // de mistbank ligt op het water: het stuk van de kijklijn onder de bovenkant wordt melkwit
        if (uMistBank > 0.) { float top = uMistBank + (vn(vP.xz * .006 + uTime * vec2(.002, .001)) - .5) * uMistBank * .35, ya = cameraPosition.y;
          float ins = ya > top ? clamp(top / max(ya, .01), 0., 1.) : 1.; float mf = (1. - exp(-dist * ins * .06 * uMist)) ;
          c = mix(c, uMistCol, clamp(mf, 0., .96)); fog = max(fog, mf); }
        gl_FragColor = vec4(c, mix(a, 1., fog));
      }`,
  });
  // een ringraster rond de camera: fijn dichtbij (golven van enkele meters), grof ver weg, tot 4,5 km; beeld.js zet het onder de camera
  const NR = 120, NA = 200, pos = [], idx = [];
  pos.push(0, 0, 0);
  for (let i = 1; i <= NR; i++) { const r = 1.2 * (Math.pow(1.047, i) - 1) / .047; for (let j = 0; j < NA; j++) { const a = j / NA * 6.2832; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let j = 0; j < NA; j++) idx.push(0, 1 + (j + 1) % NA, 1 + j);
  for (let i = 1; i < NR; i++) for (let j = 0; j < NA; j++) { const a0 = 1 + (i - 1) * NA + j, a1 = 1 + (i - 1) * NA + (j + 1) % NA, b0 = a0 + NA, b1 = a1 + NA; idx.push(a0, a1, b1, a0, b1, b0); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(w.W * CELL / 2, -.05, w.H * CELL * .433); mesh.renderOrder = 2; mesh.frustumCulled = false;
  mesh.userData.volg = cam => { mesh.position.x = Math.round(cam.x / 2) * 2; mesh.position.z = Math.round(cam.z / 2) * 2; const u = mat.uniforms.uGolf.value; u.set(ZEE.dx, ZEE.dz, ZEE.s, ZEE.storm); };
  return mesh;
}

/* ---------- leven op zee: vissersboten met latijnzeil, een handelsschip voor anker, meeuwen ---------- */
export function buildSeaLife(w, terr, R) {
  const group = new THREE.Group(), mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), {});
  const deep = []; for (let i = 0; i < w.N; i++) if (w.kind[i] === K.ZEE && w.shore[i] >= 3 && w.shore[i] <= 9) deep.push(i);
  const boats = [];
  if (deep.length) for (let k = 0; k < 4; k++) {
    const g = new Geo(); boatGeo(g, 0, 0, 0, 0, [C('#6e5644'), C('#4f6170'), C('#7a6a52')][k % 3], [0, 99], -1, 1, false, true, { id: w.seed * 31 + k });
    const m = new THREE.Mesh(g.geometry(), mat); m.castShadow = true; group.add(m);
    const c = R.pick(deep); boats.push({ m, x: w.cx(c), z: w.cz(c), a: R() * 6.28, turn: (R() - .5) * .08, sp: .9 + R() * .6 });
  }
  // het handelsschip: groter, voor anker voor de landing
  let ship = null;
  if (w.landing >= 0) {
    let best = -1, bd = 1e9; for (const i of deep) { const d = Math.abs(w.shore[i] - 4) * 10 + w.hexDist(i, w.landing); if (d < bd) { bd = d; best = i; } }
    if (best >= 0) { const g = new Geo(); boatGeo(g, 0, 0, 0, 0, C('#5a4636'), [2, 99], -1, 2.3, false, true, { soort: 'vracht', id: w.seed * 7 }); const m = new THREE.Mesh(g.geometry(), mat); m.castShadow = true; group.add(m); ship = { m, x: w.cx(best), z: w.cz(best), a: R() * 6.28 }; }
  }
  // meeuwen: een V die klapt, cirkelend boven de landing en achter de boten
  const gull = new Geo(), wc = C('#f4f2ec');
  gull.tri([0, 0, 0], [-.1, 0, -.6], [.15, .05, -.05], wc, M.HOUT); gull.tri([0, 0, 0], [.15, .05, .05], [-.1, 0, .6], wc, M.HOUT);
  const gm = new THREE.InstancedMesh(gull.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 14); group.add(gm); gm.frustumCulled = false;
  const gulls = Array.from({ length: 14 }, (_, k) => ({ r: 6 + R() * 14, h: 6 + R() * 10, sp: .25 + R() * .3, ph: R() * 6.28, home: k < 8 || !boats.length ? -1 : k % boats.length }));
  const lx = w.landing >= 0 ? w.cx(w.landing) : 0, lz = w.landing >= 0 ? w.cz(w.landing) : 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const inSea = (x, z) => { const h = heightAt(w, terr, x, z); return w.kind[h.i] === K.ZEE && w.shore[h.i] >= 2.5; };
  const demp = (x, z) => zeeDemp(w, terr, x, z);
  function update(dt, t, hour) {
    const day = hour > 6.5 && hour < 19.5;
    for (const b of boats) {
      b.m.visible = day;
      if (!day) continue;
      b.a += b.turn * dt; const nx = b.x + Math.cos(b.a) * dt * b.sp, nz = b.z + Math.sin(b.a) * dt * b.sp;
      if (inSea(nx + Math.cos(b.a) * 6, nz + Math.sin(b.a) * 6)) { b.x = nx; b.z = nz; } else b.a += dt * 1.2;
      { const gw = zeeGolf(b.x, b.z, t, demp(b.x, b.z)), ca = Math.cos(b.a), sa = Math.sin(b.a), lang = gw.gx * ca + gw.gz * sa, dwars = -gw.gx * sa + gw.gz * ca;   // drijft op de golf: stampen en slingeren volgen de helling
        b.m.position.set(b.x, -.02 + gw.y, b.z); b.m.rotation.set(Math.atan(dwars) * .8, -b.a, Math.atan(lang) * .8, 'YXZ'); }
    }
    if (ship) { const gw = zeeGolf(ship.x, ship.z, t, demp(ship.x, ship.z)); ship.m.position.set(ship.x, -.02 + gw.y * .8, ship.z); ship.m.rotation.set(Math.atan(gw.gz) * .4, -ship.a - Math.sin(t * .05) * .3, Math.atan(gw.gx) * .4, 'YXZ'); }
    gulls.forEach((g, k) => {
      const cxp = g.home >= 0 ? boats[g.home].x : lx, czp = g.home >= 0 ? boats[g.home].z : lz, a = t * g.sp + g.ph;
      const x = cxp + Math.cos(a) * g.r, z = czp + Math.sin(a) * g.r, y = g.h + Math.sin(t * .7 + k) * 1.5, flap = .35 + .65 * Math.abs(Math.sin(t * 5 + k));
      e.set(0, -a, 0); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, sc.set(1, flap, 1)); gm.setMatrixAt(k, m4);
    });
    gm.count = day ? 14 : 0; gm.instanceMatrix.needsUpdate = true;
  }
  return { group, update, gulls: () => [lx, lz] };
}

/* ---------- bewoners: figuren die wonen, werken en over de paden lopen (S2) ---------- */
const CLOTH = ['#d8ccb4', '#b9a88a', '#6d7f99', '#a75f4a', '#8b7a5a', '#c7b28a', '#5f6b7d', '#9a8b72', '#e4dccb', '#7a5d4a'].map(C);
const SCARF = ['#e8e0d0', '#3f4a5e', '#8c4a3c', '#d9cdb5', '#5d4d40'].map(C), SKIN = C('#b98a6a');
const WERK_VAN = { boer: 'hakken', herder: 'hoeden', steenkapper: 'hameren', smid: 'hameren', bakker: 'kneden', pottenbakker: 'kneden', wever: 'vlechten', koopman: 'praten', visser: 'vlechten', netboeter: 'vlechten', visverkoper: 'praten',
  wachter: 'hoeden', poortwachter: 'hoeden', priester: 'praten', kapelaan: 'praten', wasvrouw: 'kneden', houthakker: 'hakken', zoutwerker: 'rapen', molenaar: 'dragen', waterwachter: 'hoeden', oudste: 'praten', kok: 'kneden', dienstmeid: 'kneden', stalknecht: 'dragen', rentmeester: 'praten', heer: 'praten', vrouwe: 'praten', ezeldrijver: 'dragen', drager: 'dragen', kind: 'spelen' };
// draai een hoek zacht naar een doelhoek langs de kortste kant
export function draaiNaar(a, doel, f) { let d = doel - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * f; }
export function buildPeople(w, terr, fort) {
  const P = w.people, n = P.length;
  const mule = shape(ANIMAL.ezel()), horse = shape(ANIMAL.paard());
  const dog = shape([{ s: [.62, .26, .2], t: [0, .42, 0], c: '#ffffff' }, { s: [.22, .2, .17], t: [.38, .58, 0], c: '#ffffff' }, { s: [.18, .06, .05], t: [-.38, .5, 0], rot: .6, c: '#ffffff' }, ...[[-.22, -.07], [-.22, .07], [.22, -.07], [.22, .07]].map(([u, v]) => ({ s: [.06, .3, .06], t: [u, .15, v], c: '#ffffff' }))]);
  const mat = pootMat(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const nd = P.filter(p => p.dog).length, md = new THREE.InstancedMesh(dog, mat, Math.max(1, nd));
  P.filter(p => p.dog).forEach((p, k) => md.setColorAt(k, [C('#3a2f28'), C('#c9b89a'), C('#8a6a4e')][k % 3]));
  const FG = maakFiguren({ max: n + 8 });
  const nm = P.reduce((a, p) => a + (p.caravan || 0) + (p.job === 'ezeldrijver' ? 1 : 0) + (p.mule || 0) + (p.horse ? 1 : 0), 0), mm = new THREE.InstancedMesh(mule, mat, Math.max(1, nm)), nhr = P.filter(p => p.horse).length, mr = new THREE.InstancedMesh(horse, mat, Math.max(1, nhr));
  P.forEach((p, k) => {
    const h = (p.id * 2654435761) >>> 0;
    p._fig = figuur({ rol: p.job, leeftijd: p.age, vrouw: p.f ? 1 : 0 }, p.id * 7 + (w.seed || 0) * 131);
    // de weg als punten met hoogte
    const pts = []; if (p.wall && fort && fort.walks && fort.walks[p.wall]) pts.push(...fort.walks[p.wall]); else for (const c of p.route) pts.push([w.cx(c), (w.kind[c] === K.RIVIER ? terr.top[c] + .6 : terrainY(w, terr, w.cx(c), w.cz(c))), w.cz(c)]);
    let L = 0; const acc = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); acc.push(L); }
    p._pts = pts; p._acc = acc; p._len = L; p._h = h; p._sc = p.age < 12 ? .55 + p.age * .03 : p.age > 64 ? .95 : 1;
  });
  const Gmu = gang(mm), Ghr = gang(mr);
  for (const m of [mm, md, mr]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.frustumCulled = false; m.count = 0; }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const along = (p, d) => {
    const a = p._acc, pts = p._pts; if (pts.length === 1 || p._len === 0) return [pts[0][0], pts[0][1], pts[0][2], 0];
    d = Math.max(0, Math.min(p._len, d)); let i = 1; while (i < a.length - 1 && a[i] < d) i++;
    const t = (d - a[i - 1]) / Math.max(1e-3, a[i] - a[i - 1]), A = pts[i - 1], B = pts[i];
    return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t, Math.atan2(B[2] - A[2], B[0] - A[0])];
  };
  const sh = (p, x) => ((p._h >>> x) & 255) / 255 - .5; // persoonlijke verschuiving
  // wat iemand nu doet, uit het uur van de dag
  // seizoenswerk: olijven plukken in de late herfst, dorsen in de zomer
  for (const p of P) {
    p._olive = -1; p._dors = -1;
    if (p.job !== 'boer' && !(p.job === 'kind' && (p._h & 1))) continue;
    let bd = 13; for (const t2 of w.trees) { if (t2.type !== 0) continue; const d = Math.hypot(t2.x - w.cx(p.home), t2.z - w.cz(p.home)); if (d < bd * 3 && d < 40) { bd = d / 3; p._olive = [t2.x, t2.z]; } }
    const v2 = w.villages[p.v]; if (v2 && v2.threshing >= 0 && p.job === 'boer' && (p._h & 1)) p._dors = v2.threshing;
  }
  let MO = 7;
  const doing = (p, hr) => {
    const o = sh(p, 3) * 1.2, j = p.job;
    if (hr > 7.5 + o && hr < 17 + o && (j === 'boer' || j === 'kind')) {
      if (MO > 10.3 && MO < 12.4 && p._olive !== -1) return 'oogst';
      if (MO > 6 && MO < 8.2 && p._dors >= 0) return 'dorsen';
    }
    if (j === 'wachter') return p.wall ? 'loop' : 'loop';
    if (j === 'poortwachter') return 'werk';
    if (j === 'drager') return hr > 6 + o && hr < 18.5 + o ? 'loop' : 'thuis';
    if (j === 'ruiter') return hr > 6.5 + o && hr < 20 + o ? 'loop' : 'thuis';
    if (p.home === p.work && p.route.length === 1) return hr > 7 + o && hr < 19.5 + o ? 'werk' : 'thuis';
    if (p.herd !== undefined) return hr < 5.5 + o || hr > 21 + o ? 'thuis' : 'hoeden';
    if (p.caravan) return hr > 5.5 + o && hr < 20.5 + o ? 'loop' : 'rust';
    if (hr < 5.8 + o || hr > 21.8 + o) return 'thuis';
    if (j === 'kind') return (hr > 7.5 && hr < 12.5) || (hr > 15.5 + o && hr < 20.5) ? 'spelen' : 'thuis';
    if (j === 'oudste' || j === 'priester') return hr > 8 && hr < 12 ? 'werk' : hr > 16 + o || (hr > 12.5 && hr < 14 && (p._h & 1)) ? 'plein' : 'thuis';
    if (hr > 6.2 + o && hr < 7 + o) return 'heen';
    if (hr > 12.4 + o && hr < 12.9 + o) return 'terug';
    if (hr > 12.9 + o && hr < 14.6 + o) return (p._h & 3) === 1 ? 'plein' : 'thuis'; // siësta: een deel zit in de schaduw op het plein
    if (hr > 14.6 + o && hr < 15.1 + o) return 'heen';
    if (hr > 18.4 + o && hr < 18.9 + o) return 'terug';
    if (hr > 18.9 + o) return (p._h & 3) === 0 ? 'plein' : 'thuis';
    return p.loop ? 'loop' : 'werk';
  };
  const plazaOf = new Map(w.plazas.map(pl => [pl.village, pl]));
  if (w.fort && w.fort.yard && w.fort.yard.length) plazaOf.set(-1, { cells: w.fort.yard });
  const near = [];
  function update(hr, t, gen, ctx = {}) {
    let nb = 0, nmu = 0, ndg = 0, nhs = 0; MO = ctx.mo ?? 7; const cxz = ctx.cam, dt = ctx.dt || 0, ver = ctx.doel ? [ctx.doel[0], ctx.doel[1], Math.max(140, ctx.doel[2] * 2.2)] : null;
    // van dichtbij: wie elkaar kruist, blijft even staan om te groeten
    near.length = 0;
    if (cxz) for (const p of P) if (p._doing === 'loop' && p._pos && Math.hypot(p._pos[0] - cxz[0], p._pos[2] - cxz[1]) < 70) near.push(p);
    for (let i = 0; i < near.length; i++) for (let k = i + 1; k < near.length; k++) { const A = near[i], B = near[k];
      if ((A._greet || 0) > t - 25 || (B._greet || 0) > t - 25 || A.caravan || B.caravan || A.horse || B.horse) continue;
      if (Math.hypot(A._pos[0] - B._pos[0], A._pos[2] - B._pos[2]) < 1.7) { A._greet = B._greet = t; A._other = B; B._other = A; } }
    if (gen < 15.5) { FG.begin(); FG.eind(); mm.count = md.count = mr.count = 0; return; }
    FG.begin();
    for (const p of P) {
      const st = doing(p, hr); p._doing = st;
      if (st === 'thuis' || st === 'rust') continue;
      let x, y, z, a = 0, walking = false;
      const speed = p.horse ? 3.6 : p.caravan || p.mule ? .9 : p.job === 'kind' ? 1.6 : 1.15;
      if (st === 'hoeden') {
        // de herder blijft aan de rand van de kudde, de hond cirkelt eromheen
        const hd = w.herds[p.herd], hx = hd._cx ?? w.cx(hd.home), hz = hd._cz ?? w.cz(hd.home), ph = t * .05 + (p._h % 50);
        x = hx + Math.cos(ph) * 4.5; z = hz + Math.sin(ph) * 4.5; y = terrainY(w, terr, x, z); a = ph + Math.PI / 2; walking = true;
        if (p.dog && ndg < md.instanceMatrix.count) {
          const dp = t * .35 + (p._h % 7), dx = hx + Math.cos(dp) * 7, dz = hz + Math.sin(dp * 1.3) * 6, dy = terrainY(w, terr, dx, dz);
          const hdx = -Math.sin(dp) * 7, hdz = Math.cos(dp * 1.3) * 1.3 * 6;   // de hond kijkt waar hij heen rent (de afgeleide van zijn baan)
          e.set(0, -Math.atan2(hdz, hdx), 0); q.setFromEuler(e); m4.compose(v.set(dx, dy + Math.abs(Math.sin(t * 11)) * .04, dz), q, sc.set(1, 1, 1)); md.setColorAt(ndg, p._vd ||= vacht('hond', p.id).kleur); md.setMatrixAt(ndg++, m4);
        }
      } else if (st === 'loop' || st === 'heen' || st === 'terug') {
        let d;
        const greeting = st === 'loop' && p._greet && t - p._greet < 2.6;
        if (greeting) p._lag = (p._lag || 0) + dt;
        const tt = t - (p._lag || 0);
        if (st === 'loop') { const per = p._len * 2 + 24, u = ((tt * speed + (p.phase || 0) * per + (p._h % 997)) % per); d = u < p._len + 12 ? Math.max(0, u - 6) : Math.max(0, p._len - (u - p._len - 18)); }
        else { const o = sh(p, 3) * 1.2, t0 = st === 'heen' ? (hr < 10 ? 6.2 : 14.6) + o : (hr < 15 ? 12.4 : 18.4) + o, f = (hr - t0) / .5; d = (st === 'heen' ? f : 1 - f) * p._len; }
        [x, y, z, a] = along(p, d); walking = true;
        // op de terugweg kijkt iedereen (en het paard en de ezels) de andere kant op
        const perL = p._len * 2 + 24, terugL = st === 'terug' || (st === 'loop' && p.route.length > 1 && ((tt * speed + (p.phase || 0) * perL + (p._h % 997)) % perL) > p._len + 12);
        if (terugL) a += Math.PI;
        if (p.horse && nhs < mr.instanceMatrix.count) { e.set(0, -a, 0); q.setFromEuler(e); m4.compose(v.set(x, y + Math.abs(Math.sin(t * 9)) * .08, z), q, sc.set(1, 1, 1)); mr.setColorAt(nhs, p._vp ||= vacht('paard', p.id).kleur); Ghr.zet(nhs, p._dist || 0, 1.6, .45); mr.setMatrixAt(nhs++, m4); y += 1.15; }
        if (p.caravan || p.job === 'ezeldrijver' || p.mule) {
          const back = terugL;
          for (let k = 0; k < (p.caravan || p.mule || 1) && nmu < mm.instanceMatrix.count; k++) {
            const [mx, my, mz, ma] = along(p, d + (back ? 2.2 : -2.2) * (k + 1));
            e.set(0, -(ma + (back ? Math.PI : 0)), 0); q.setFromEuler(e); m4.compose(v.set(mx, my + Math.abs(Math.sin(t * 6 + k)) * .05, mz), q, sc.set(1, 1, 1)); mm.setColorAt(nmu, (p._vz ||= []).length > k ? p._vz[k] : (p._vz[k] = vacht('ezel', p.id * 5 + k).kleur)); Gmu.zet(nmu, (p._dist || 0) + k * .4, .95, .5); mm.setMatrixAt(nmu++, m4);
          }
        }
        if (greeting && p._other && p._other._pos) { a = Math.atan2(p._other._pos[2] - z, p._other._pos[0] - x); walking = false; }
      } else if (st === 'oogst' || st === 'dorsen') {
        // onder de olijfboom (netten op de grond, met stokken de takken slaan) of rond de dorsvloer
        const [cx0, cz0] = st === 'oogst' ? p._olive : [w.cx(p._dors), w.cz(p._dors)], ph = t * (st === 'dorsen' ? .35 : .08) + (p._h % 100);
        const r = st === 'dorsen' ? 1.6 + (p._h % 3) * .3 : 1.4 + (p._h % 5) * .2;
        x = cx0 + Math.cos(ph) * r; z = cz0 + Math.sin(ph) * r; y = terrainY(w, terr, x, z); a = ph + Math.PI / 2 + (st === 'oogst' ? Math.PI / 2 : 0); walking = st === 'dorsen';
      } else {
        const cell = st === 'plein' ? (plazaOf.get(p.v)?.cells[p._h % (plazaOf.get(p.v)?.cells.length || 1)] ?? p.home) : p.work;
        const r = st === 'spelen' ? 3.2 : st === 'plein' ? 1.6 : 1.1, sp = st === 'spelen' ? .5 : .12;
        const ph = t * sp + (p._h % 100);
        if (st === 'spelen') { x = w.cx(cell) + Math.cos(ph + sh(p, 5) * 6) * r * (.5 + .5 * Math.sin(ph * .7)); z = w.cz(cell) + Math.sin(ph * 1.3 + sh(p, 9) * 6) * r * .8; a = Math.atan2(Math.cos(ph * 1.3 + sh(p, 9) * 6) * 1.3 * .8, -Math.sin(ph + sh(p, 5) * 6)); walking = true; }
        else { const hk = sh(p, 5) * 6.28, rr = r * (.55 + (sh(p, 9) + .5) * .45); x = w.cx(cell) + Math.cos(hk) * rr; z = w.cz(cell) + Math.sin(hk) * rr; a = st === 'plein' ? hk + Math.PI : sh(p, 11) * 6.28; }   // vaste plek; op het plein naar het midden gekeerd
        y = terrainY(w, terr, x, z);
      }
      // de kijkrichting: wie loopt, kijkt waar hij heen gaat (uit de echte verplaatsing, zacht bijgedraaid); wie stilstaat, zoals gegeven
      if (walking && p._pos && !(p._greet && t - p._greet < 2.6)) { const mx = x - p._pos[0], mz = z - p._pos[2]; if (mx * mx + mz * mz > 1e-5 && mx * mx + mz * mz < 9) a = draaiNaar(p._ha ?? a, Math.atan2(mz, mx), Math.min(1, dt * 7)); }
      p._ha = a;
      // de figuur: lopen volgt uit de afgelegde weg; staan en werken met een houding die bij het beroep past
      if (p._pos) { const dd = Math.hypot(x - p._pos[0], z - p._pos[2]); if (dd < 3) { p._dist = (p._dist || 0) + dd; if (dd > .005) p._hl = (p._hl || 0) * .85 + ((y - p._pos[1]) / dd) * .15; } }
      const greet = p._greet && t - p._greet < 2.6 && p._doing === 'loop';
      let werk = null, last = p.job === 'waterdrager' || p.job === 'waterhalen' ? 'water' : null;
      if (!walking) werk = st === 'oogst' ? 'slaan' : st === 'plein' ? ((p._h >>> 6) & 1 ? 'zitten' : 'praten') : st === 'werk' ? (WERK_VAN[p.job] || 'praten') : null;
      if (p.horse) werk = 'rijden';
      const isVer = ver && Math.abs(x - ver[0]) + Math.abs(z - ver[1]) > ver[2];   // ver van de camera: een paar pixels groot, dus eenvoudig getekend
      FG.teken(p._fig, { ver: isVer, helling: p._hl || 0, x, y, z, ang: a, t, dist: walking && !p.horse ? p._dist || 0 : undefined, werk: werk || (st === 'spelen' ? null : null), last: walking ? last : null, groet: greet ? 1 : 0 });
      p._slot = nb; p._pos = [x, y, z];
      slot[nb] = p.id; nb++;
    }
    FG.eind();
    Gmu.klaar(); Ghr.klaar(); mm.count = nmu; md.count = ndg; mr.count = nhs;
    for (const m of [mm, md, mr]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  const slot = new Int32Array(n);
  return { meshes: [FG.romp, ...FG.meshes.filter(m => m !== FG.romp), mm, md, mr], update, personAt: inst => P[slot[inst]] };
}

/* ---------- huizen (R3-R6) ---------- */
export function buildHouses(w, terr, R, alleen = null) {
  R = metAt(R); const geo = new TegelGeo(w, R, alleen, 3), lights = [], jars = [];
  const { cx, cz, nb } = w;
  for (const h of w.houses) {
    if (!h.rooms || !h.rooms.length || !geo.at(h.rooms[0].cell, h.id)) continue;
    const tint = .92 + R() * .14;
    const wallCol = (h.white ? PAL.wit : h.geo === 1 ? PAL.basalt.clone().lerp(PAL.rots, .45).lerp(PAL.leem, .12) : h.geo === 2 ? PAL.leem : h.geo === 3 ? PAL.zandsteen.clone().lerp(PAL.kalk, .35) : PAL.kalk).clone().multiplyScalar(tint);
    const wallMat = h.white ? M.KALKWIT : h.geo === 1 ? M.BASALT : h.geo === 2 ? M.PLEISTER : M.METSEL;
    const roofCol = h.white ? PAL.wit.clone().multiplyScalar(.97) : PAL.dak.clone().multiplyScalar(.95 + R() * .1);
    const until = h.ruin || 99, born = h.born;
    const tag = h.id;
    const ang = h.angle;
    for (const r of h.rooms) {
      const x = cx(r.cell), z = cz(r.cell), y0 = groundY(r.lev), gr = [r.gen, until];
      let low = y0; for (const j of nb[r.cell]) low = Math.min(low, terr.top[j]);
      const fw = r.w, fd = r.d, hgt = 3.05 + R() * .45, rh = h.geo === 1 && !h.white ? .12 : .32;   // gepleisterd of gekalkt: zachte hoeken; ruwe basalt iets scherper
      // plint en onderbouw (stal) op de helling
      // sokkel: het huis staat op een voet die in de grond zakt, iets breder en donkerder dan de muur (geen zwevende doos)
      rblok(geo, x, z, Math.min(low, y0) - .35, y0 + (low < y0 - .1 ? .35 : .28), fw + .16, fd + .16, ang, wallCol.clone().multiplyScalar(h.white ? .86 : .88), h.geo === 1 ? M.BASALT : M.METSEL, gr, { baseY: Math.min(low, y0) - .35, tag }, rh + .08);
      const top = y0 + hgt;
      rblok(geo, x, z, y0, top, fw, fd, ang, wallCol, wallMat, gr, { baseY: Math.min(low, y0), tag, topCol: roofCol, topMat: M.LEEMDAK }, rh);
      let roofY = top;
      if (r.floors === 2) {
        const g2 = [r.upGen || r.gen, until], uw = fw * (.7 + R() * .3), ud = fd * (.75 + R() * .25), ox = (fw - uw) / 2 * (R() < .5 ? -1 : 1);
        const ux = x + Math.cos(ang) * ox, uz = z + Math.sin(ang) * ox;
        rblok(geo, ux, uz, top, top + 2.8, uw, ud, ang, wallCol.clone().multiplyScalar(.98), wallMat, g2, { baseY: y0, tag, topCol: roofCol, topMat: M.LEEMDAK }, rh);
        roofDetail(geo, ux, uz, top + 2.8, uw, ud, ang, h, roofCol, wallCol, g2, R, tag, lights, jars);
        openings(geo, ux, uz, top, uw, ud, ang, g2, R, tag, lights, 1, -1);
      }
      roofDetail(geo, x, z, roofY, fw, fd, ang, h, roofCol, wallCol, gr, R, tag, lights, jars);
      // deur naar de deurcel, ramen en rookgaten (R5)
      let doorSide = -1;
      if (h.door >= 0 && r === h.rooms[0]) { const a = Math.atan2(cz(h.door) - z, cx(h.door) - x) - ang; doorSide = ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4; }
      openings(geo, x, z, y0, fw, fd, ang, gr, R, tag, lights, 0, doorSide);
      if (doorSide >= 0) { // drempel en treden naar de straat of het erf: de deur sluit aan op de grond ervoor
        const da = ang + doorSide * Math.PI / 2, half = (doorSide % 2 ? fd : fw) / 2 + .08, ux = Math.cos(da), uz = Math.sin(da), yd = terr.top[h.door];
        const stepCol = wallCol.clone().lerp(PAL.kalk, .5).multiplyScalar(.95);
        geo.box(x + ux * (half + .2), z + uz * (half + .2), Math.min(yd, y0) - .2, y0 + .1, .45, 1.35, da, stepCol, M.METSEL, gr, { tag, baseY: Math.min(yd, y0) - .2 });
        const n = Math.min(6, Math.floor((y0 - yd) / .22));
        for (let k = 1; k <= n; k++) { const yy = y0 + .1 - k * (y0 + .1 - yd) / (n + 1); geo.box(x + ux * (half + .2 + k * .34), z + uz * (half + .2 + k * .34), yd - .2, yy, .36, 1.2, da, stepCol, M.METSEL, gr, { tag, baseY: yd - .2 }); }
      }
      if (h.ruin) ruin(geo, x, z, y0, fw, fd, ang, wallCol, wallMat, [h.ruin, 99], R, tag);
    }
    const c0 = h.rooms[0];
    // buitentrap
    if (h.stair) {
      const x = cx(c0.cell), z = cz(c0.cell), y0 = groundY(c0.lev), side = (c0.d / 2 + .45);
      for (let s = 0; s < 8; s++) { const t = (s - 3.5) / 8 * c0.w * .9, yy = y0 + (s + 1) * .41; geo.box(x + Math.cos(ang) * t - Math.sin(ang) * side, z + Math.sin(ang) * t + Math.cos(ang) * side, y0, yy, c0.w * .9 / 8 + .02, .8, ang, wallCol.clone().multiplyScalar(.9), M.METSEL, [h.stair, until], { baseY: y0, tag }); }
    }
    // dakkamer met ladder
    if (h.roofRoom) {
      const x = cx(c0.cell), z = cz(c0.cell), y = groundY(c0.lev) + 3.3 + (c0.floors === 2 ? 2.8 : 0), g = [h.roofRoom, until];
      const ox = c0.w * .22, rx = x + Math.cos(ang) * ox, rz = z + Math.sin(ang) * ox;
      rblok(geo, rx, rz, y, y + 2.3, 2.3, 2.4, ang, wallCol.clone().multiplyScalar(.97), wallMat, g, { baseY: y, tag, topCol: roofCol, topMat: M.LEEMDAK }, .35);
      geo.box(rx - Math.sin(ang) * 1.12, rz + Math.cos(ang) * 1.12, y, y + 1.7, .8, .06, ang, PAL.gat, M.GAT, g, { tag });
      lights.push({ x: rx - Math.sin(ang) * 1.2, y: y + 1, z: rz + Math.cos(ang) * 1.2, gen: h.roofRoom, until });
    }
    // toren (R3 fase toren): smal, hoog, gelijkvloers blind
    if (h.tower) {
      const x = cx(c0.cell) - Math.sin(ang) * 1.2, z = cz(c0.cell) + Math.cos(ang) * 1.2, y0 = groundY(c0.lev), g = [h.tower, until];
      geo.box(x, z, y0 - .3, y0 + 9.5, 3.4, 3.4, ang, wallCol.clone().multiplyScalar(.95), h.white ? M.KALKWIT : M.METSEL, g, { baseY: y0, tag, topCol: roofCol, topMat: M.LEEMDAK });
      merlons(geo, x, z, y0 + 9.5, 3.4, 3.4, ang, wallCol, g, tag);
      for (let f = 1; f < 4; f++) geo.box(x + Math.cos(ang + f) * 1.72, z + Math.sin(ang + f) * 1.72, y0 + f * 2.6, y0 + f * 2.6 + .8, .18, .06, ang + f, PAL.gat, M.GAT, g, { tag });
    }
    // hof met lage muur, oven en bank (O/N: hof aan de zonzijde)
    if (h.court >= 0) {
      const g = [h.phases.find(p => p[0] === 'hof')?.[1] ?? born, until], x = cx(h.court), z = cz(h.court), y0 = terr.top[h.court];
      for (let m = 0; m < 6; m++) {
        const j = terr.dirN[h.court * 6 + m]; if (j >= 0 && w.owner[j] === h.id) continue;
        const a1 = (30 + 60 * ((m + 5) % 6)) * Math.PI / 180, a2 = (30 + 60 * m) * Math.PI / 180;
        const mx = x + RAD * .93 * (Math.cos(a1) + Math.cos(a2)) / 2, mz = z + RAD * .93 * (Math.sin(a1) + Math.sin(a2)) / 2;
        if (R() < .12) continue; // opening
        geo.box(mx, mz, y0 - .2, y0 + .85 + R() * .2, RAD * .95, .42, m * Math.PI / 3 + Math.PI / 2, wallCol.clone().multiplyScalar(.9), h.white ? M.KALKWIT : M.DROOG, g, { baseY: y0, tag });
      }
      // oven (taboun): kleine koepel
      const ox = x + (R() - .5) * 1.4, oz = z + (R() - .5) * 1.4;
      geo.box(ox, oz, y0, y0 + .55, 1.0, 1.0, R(), PAL.leem.clone().multiplyScalar(.9), M.PLEISTER, g, { tag });
      geo.box(ox, oz, y0 + .55, y0 + .8, .65, .65, R(), PAL.leem.clone().multiplyScalar(.85), M.PLEISTER, g, { tag });
    }
  }
  return { tegels: geo.geometries(), lights, jars };
}
function merlons(geo, x, z, y, sx, sz, ang, col, gr, tag) {
  const c = Math.cos(ang), s = Math.sin(ang);
  for (const [lx0, lz0, lx1, lz1] of [[-sx / 2, -sz / 2, sx / 2, -sz / 2], [sx / 2, -sz / 2, sx / 2, sz / 2], [sx / 2, sz / 2, -sx / 2, sz / 2], [-sx / 2, sz / 2, -sx / 2, -sz / 2]]) {
    const L = Math.hypot(lx1 - lx0, lz1 - lz0), n = Math.max(2, Math.round(L / 1.1));
    for (let k = 0; k < n; k += 2) { const t = (k + .5) / n, lx = lx0 + (lx1 - lx0) * t, lz = lz0 + (lz1 - lz0) * t; geo.box(x + lx * c - lz * s, z + lx * s + lz * c, y, y + .8, .55, .55, ang, col, M.METSEL, gr, { baseY: y - 3, tag }); }
  }
}
// afgeronde vormen (vernaculair rond de Middellandse Zee): gepleisterde en gekalkte huizen hebben zachte hoeken en randen,
// de pleister loopt rond over de hoek en de borstwering is een afgeronde band, geen scherpe doos
function rondHoek(fw, fd, r, n = 3) { r = Math.max(.02, Math.min(r, fw / 2 - .05, fd / 2 - .05)); const pts = [];
  for (const [ux, uz, q] of [[fw / 2 - r, fd / 2 - r, 0], [-(fw / 2 - r), fd / 2 - r, 1], [-(fw / 2 - r), -(fd / 2 - r), 2], [fw / 2 - r, -(fd / 2 - r), 3]])
    for (let k = 0; k <= n; k++) { const a = (q + k / n) * Math.PI / 2; pts.push([ux + Math.cos(a) * r, uz + Math.sin(a) * r]); }
  return pts; }
function rblok(geo, x, z, y0, y1, fw, fd, ang, col, mat, gr, opt = {}, r = .3) { const c = Math.cos(ang), s = Math.sin(ang);
  geo.prism(rondHoek(fw, fd, r).map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]), y0, y1, col, mat, gr, opt); }
// afgeronde borstwering: buitenwand, bolle bovenkant, binnenwand
function rrand(geo, x, z, y, h, fw, fd, t, ang, col, mat, gr, tag, r = .3) {
  const c = Math.cos(ang), s = Math.sin(ang), T = ([u, v]) => [x + u * c - v * s, z + u * s + v * c];
  const O = rondHoek(fw, fd, r).map(T), I = rondHoek(fw - 2 * t, fd - 2 * t, Math.max(.04, r - t)).map(T), n = O.length, oud = geo.ref;
  const vlak = (A, B, Cc, D, dir) => { const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Cc[0] - A[0], vy = Cc[1] - A[1], vz = Cc[2] - A[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * dir[0] + ny * dir[1] + nz * dir[2] >= 0) geo.quad(A, B, Cc, D, col, mat, gr, col, y, tag); else geo.quad(A, D, Cc, B, col, mat, gr, col, y, tag); };
  geo.ref = null;
  for (let k = 0; k < n; k++) { const k2 = (k + 1) % n, o1 = O[k], o2 = O[k2], i1 = I[k], i2 = I[k2];
    const mo = [(o1[0] + o2[0]) / 2 - x, 0, (o1[1] + o2[1]) / 2 - z], mi = [x - (i1[0] + i2[0]) / 2, 0, z - (i1[1] + i2[1]) / 2];
    vlak([o1[0], y, o1[1]], [o2[0], y, o2[1]], [o2[0], y + h, o2[1]], [o1[0], y + h, o1[1]], mo);
    vlak([i1[0], y, i1[1]], [i2[0], y, i2[1]], [i2[0], y + h - .04, i2[1]], [i1[0], y + h - .04, i1[1]], mi);
    vlak([o1[0], y + h, o1[1]], [o2[0], y + h, o2[1]], [i2[0], y + h - .04, i2[1]], [i1[0], y + h - .04, i1[1]], [0, 1, 0]); }
  geo.ref = oud;
}
function roofDetail(geo, x, z, y, fw, fd, ang, h, roofCol, wallCol, gr, R, tag, lights, jars) {
  if (h.ruin && gr[1] === h.ruin && false) return;
  if (h.roof === 1) { // tongewelf: een lage ronde rug over de korte overspanning, met een rand rondom
    const c = Math.cos(ang), s = Math.sin(ang), P = (lx, ly, lz) => [x + lx * c - lz * s, y + ly, z + lx * s + lz * c];
    const span = Math.min(fw, fd), along = fw >= fd, L = (along ? fw : fd) / 2 - .2, Hh = .62, n = 6, B = span / 2 - .2;
    const pt = (u, k) => { const t = -1 + 2 * k / n, v = t * B, hgt = .14 + Hh * Math.sqrt(Math.max(0, 1 - t * t)); return along ? P(u, hgt, v) : P(v, hgt, u); };
    geo.ref = [x, y - 2, z];
    for (let k = 0; k < n; k++) { geo.quad(pt(-L, k), pt(L, k), pt(L, k + 1), pt(-L, k + 1), roofCol, M.LEEMDAK, gr, roofCol, y, tag);
      for (const u of [-L, L]) geo.tri(pt(u, k), pt(u, k + 1), along ? P(u, .14, 0) : P(0, .14, u), roofCol.clone().multiplyScalar(.93), M.LEEMDAK, gr, roofCol, y, tag); }
    geo.ref = null;
    geo.box(x, z, y, y + .16, fw + .06, fd + .06, ang, roofCol.clone().multiplyScalar(.96), M.LEEMDAK, gr, { baseY: y, tag });
  } else if (h.roof === 2 || h.white) { // borstwering
    rrand(geo, x, z, y - .02, .46, fw, fd, .22, ang, wallCol, h.white ? M.KALKWIT : M.METSEL, gr, tag, h.geo === 1 && !h.white ? .12 : .32);
  } else { // plat leemdak met afgeronde rand
    geo.box(x, z, y, y + .14, fw - .25, fd - .25, ang, roofCol, M.LEEMDAK, gr, { baseY: y, tag });
  }
  // spuwer
  const sx = x - Math.sin(ang) * (fd / 2 + .25), sz = z + Math.cos(ang) * (fd / 2 + .25);
  geo.box(sx, sz, y - .25, y - .1, .14, .55, ang, PAL.hout, M.HOUT, gr, { tag });
  // dingen op het platte dak (R4): kruik, stro, rolsteen
  if (h.roof !== 1) for (let k = 0, n = R.int(0, 3); k < n; k++) {
    const lx = (R() - .5) * (fw - 1), lz = (R() - .5) * (fd - 1), px = x + lx * Math.cos(ang) - lz * Math.sin(ang), pz = z + lx * Math.sin(ang) + lz * Math.cos(ang);
    const t = R();
    if (t < .4) geo.box(px, pz, y + .1, y + .65, .38, .38, R(), PAL.aarde.clone().multiplyScalar(.95), M.PLEISTER, gr, { tag });
    else if (t < .75) geo.box(px, pz, y + .1, y + .5, 1.1, .7, R(), PAL.stro.clone().multiplyScalar(1.05), M.GRAS, gr, { tag });
    else geo.box(px, pz, y + .1, y + .4, .7, .3, R(), PAL.rots, M.METSEL, gr, { tag });
  }
}
// verbleekte verf (zon en zout): geen donkere vlakken in de gevel; de nis is schaduw in een dikke muur, geen zwart gat
const VERF = ['#7f9fb2', '#8ca6ab', '#8d9c74', '#ad7658', '#a68f6f', '#9a8a70'].map(C), NIS = C('#6b5a48'), LIJST = C('#e6dfd0');
function openings(geo, x, z, y0, fw, fd, ang, gr, R, tag, lights, upper, doorSide) {
  const c = Math.cos(ang), s = Math.sin(ang), hk = ((Math.imul((tag | 0) + 7, 2654435761) >>> 0) % 1000) / 1000;
  const verf = VERF[Math.floor(hk * VERF.length)].clone().multiplyScalar(.92 + hk * .12), open = hk > .62;   // één kleur per huis, zoals de deuren en luiken in een dorp
  const sides = [[0, -fd / 2, fw, 0], [fw / 2, 0, fd, Math.PI / 2], [0, fd / 2, fw, Math.PI], [-fw / 2, 0, fd, -Math.PI / 2]];
  // zijde-indeling: 0 = -z lokaal (noord), 1 = +x, 2 = +z, 3 = -x; deurzijde volgt de richting naar de deurcel
  const map = [1, 2, 3, 0];
  sides.forEach(([lx, lz, len, a], k) => {
    const isDoor = doorSide >= 0 && map[doorSide] === k;
    const nx = lx * 1.0, nz = lz * 1.0, out = .03;
    const px = x + (nx + Math.sign(nx) * out) * c - (nz + Math.sign(nz) * out) * s, pz = z + (nx + Math.sign(nx) * out) * s + (nz + Math.sign(nz) * out) * c;
    // naar buiten (weg van het midden van het huis) en langs de gevel
    const ox = Math.cos(ang + a - Math.PI / 2), oz = Math.sin(ang + a - Math.PI / 2), tx = Math.cos(ang + a), tz = Math.sin(ang + a);
    const uit = (q, d) => [q[0] + ox * d, q[1] + oz * d];
    if (isDoor && !upper) {
      // deur: een omlijsting in kalk, een houten latei, en een deurblad in de kleur van het huis; soms staat ze open (een donkere, warme nis)
      geo.box(px, pz, y0, y0 + 2.12, 1.32, .05, ang + a, LIJST, M.KALKWIT, gr, { tag, baseY: y0 - (upper ? 3 : 0) });
      const [dx, dz] = uit([px, pz], .02);
      if (open) geo.box(dx, dz, y0, y0 + 1.95, 1.0, .06, ang + a, NIS, M.GAT, gr, { tag, baseY: y0 - (upper ? 3 : 0) });
      else { geo.box(dx, dz, y0, y0 + 1.95, 1.0, .07, ang + a, verf, M.HOUT, gr, { tag, baseY: y0 - (upper ? 3 : 0) }); geo.box(dx + ox * .03, dz + oz * .03, y0 + .05, y0 + 1.9, .05, .04, ang + a, verf.clone().multiplyScalar(.78), M.HOUT, gr, { tag, baseY: y0 - (upper ? 3 : 0) }); }
      geo.box(dx + ox * .02, dz + oz * .02, y0 + 1.95, y0 + 2.12, 1.4, .1, ang + a, PAL.hout.clone().lerp(PAL.rots, .25), M.HOUT, gr, { tag, baseY: y0 - (upper ? 3 : 0) });
      lights.push({ x: px, y: y0 + 1, z: pz, gen: gr[0], until: gr[1], door: 1 });
    } else if (R() < (upper ? .6 : .38)) {
      // raam: klein en diep, met een kalken omlijsting en luiken die openstaan of dicht zijn
      const t = (R() - .5) * (len - 1.6), wx = px + tx * t, wz = pz + tz * t, wy = y0 + (upper ? 1.05 : 1.6), dicht = R() < .25, luik = R() < .7;
      geo.box(wx, wz, wy - .1, wy + .74, .7, .05, ang + a, LIJST, M.KALKWIT, gr, { tag, baseY: y0 - (upper ? 3 : 0) });
      const [vx, vz] = uit([wx, wz], .02);
      if (dicht) geo.box(vx, vz, wy, wy + .64, .5, .07, ang + a, verf, M.HOUT, gr, { tag, baseY: y0 - (upper ? 3 : 0) });
      else { geo.box(vx, vz, wy, wy + .64, .5, .06, ang + a, NIS, M.GAT, gr, { tag, baseY: y0 - (upper ? 3 : 0) });
        if (luik) for (const sg of [-1, 1]) { const [lx, lz] = uit([wx + tx * sg * .52, wz + tz * sg * .52], .05); geo.box(lx, lz, wy, wy + .64, .25, .04, ang + a, verf, M.HOUT, gr, { tag, baseY: y0 - (upper ? 3 : 0) }); } }
      if (!dicht && R() < .55) lights.push({ x: wx, y: wy + .3, z: wz, gen: gr[0], until: gr[1] });
    }
    // balkkoppen: de dakbalken steken een handbreed uit de gevel (hout, geen gaten)
    if (!upper && R() < .3) for (let q = 0; q < 3; q++) { const t = (q - 1) * .9, [bx, bz] = uit([px + tx * t, pz + tz * t], .07); geo.box(bx, bz, y0 + 2.78, y0 + 2.92, .13, .16, ang + a, PAL.hout.clone().lerp(PAL.kalk, .3), M.HOUT, gr, { tag, baseY: y0 - (upper ? 3 : 0) }); }
  });
}
function ruin(geo, x, z, y0, fw, fd, ang, col, mat, gr, R, tag) {
  const c = Math.cos(ang), s = Math.sin(ang), t = .5;
  for (const [lx, lz, sx, sz] of [[0, -fd / 2 + t / 2, fw, t], [0, fd / 2 - t / 2, fw, t], [-fw / 2 + t / 2, 0, t, fd], [fw / 2 - t / 2, 0, t, fd]]) {
    const n = 3; for (let k = 0; k < n; k++) {
      const f = (k + .5) / n - .5, px = x + (lx + (sx > t ? f * sx : 0)) * c - (lz + (sz > t ? f * sz : 0)) * s, pz = z + (lx + (sx > t ? f * sx : 0)) * s + (lz + (sz > t ? f * sz : 0)) * c;
      geo.box(px, pz, y0, y0 + .5 + R() * 1.9, sx > t ? sx / n + .02 : t, sz > t ? sz / n + .02 : t, ang, col.clone().multiplyScalar(.92), mat === M.KALKWIT ? M.METSEL : mat, gr, { baseY: y0, tag });
    }
  }
  for (let k = 0; k < 5; k++) geo.box(x + (R() - .5) * fw, z + (R() - .5) * fd, y0, y0 + .2 + R() * .3, .5 + R() * .5, .4 + R() * .4, R() * 3, col.clone().multiplyScalar(.85), M.METSEL, gr, { tag });
}

/* ---------- het fort ---------- */
function hull(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function simplify(poly, minLen) { let out = poly.slice(), changed = true; while (changed && out.length > 5) { changed = false; for (let k = 0; k < out.length; k++) { const a = out[k], b = out[(k + 1) % out.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < minLen) { out.splice((k + 1) % out.length, 1); changed = true; break; } } } return out; }
export function buildFort(w, terr, R) {
  const f = w.fort, geo = new Geo(), torches = [];
  if (!f) return { geo: geo.geometry(), torches };
  const yF = groundY(f.Lf), tagF = -10;
  const stone = PAL.kalk.clone().multiplyScalar(.97), boss = PAL.kalk.clone().multiplyScalar(1.04);
  const sample = (x, z) => heightAt(w, terr, x, z).y;
  // vervallen (spelwereld): dezelfde burcht, maar eeuwen verlaten. Elk stuk muur breekt af op een hoogte die van plek tot plek
  // verschilt (ruis): soms een stomp van een meter, soms een hoge flank; de donjon staat nog half overeind; daken, kantelen en
  // weergangen zijn weg. Wat afbrak, ligt als puin aan de voet (zie verder). Geen fakkels, vlaggen of wachten.
  if (f.vervallen) {
    const vh = (x, z) => { const h = (a, b) => { const t = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return t - Math.floor(t); };
      const n = (x2, z2) => { const ix = Math.floor(x2), iz = Math.floor(z2), fx = x2 - ix, fz = z2 - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
        return (h(ix, iz) * (1 - sx) + h(ix + 1, iz) * sx) * (1 - sz) + (h(ix, iz + 1) * (1 - sx) + h(ix + 1, iz + 1) * sx) * sz; };
      return n(x / 6, z / 6) * .7 + n(x / 1.8, z / 1.8) * .3; };
    const tx0 = w.cx(f.top), tz0 = w.cz(f.top), hR = (k) => { const t = Math.sin(k * 127.1 + f.top * .37) * 43758.5453; return t - Math.floor(t); };
    // bressen: waar een stuk muur in één keer bezweek (aardbeving, een uitgespoelde voet op de steile kant) zakt de breuk V-vormig tot op
    // de voet; aan de kant van de bewoning (dorpen, aanlegplaats) is de muur het laagst: daar werden eeuwenlang stenen weggehaald
    const ad = (p, q) => { let d = Math.abs(p - q) % 6.2832; return d > 3.1416 ? 6.2832 - d : d; };
    const BRES = Array.from({ length: 3 + Math.floor(hR(1) * 3) }, (_, k) => [hR(k * 7 + 2) * 6.2832, .16 + hR(k * 7 + 3) * .22]);
    let roofA = null; { let sx = 0, sz = 0, n = 0; for (const v of w.villages || []) if (!v.ruin) { sx += w.cx(v.well) - tx0; sz += w.cz(v.well) - tz0; n++; } if (!n && w.landing >= 0) { sx = w.cx(w.landing) - tx0; sz = w.cz(w.landing) - tz0; n = 1; } if (n) roofA = Math.atan2(sz, sx); }
    // de poort was het zwakste punt (houten latei, vleugels, de weg erdoor): daar is altijd een bres tot op de voet
    if (f.gate >= 0) BRES.push([Math.atan2(w.cz(f.gate) - tz0, w.cx(f.gate) - tx0), .13]);
    f.bressen = BRES; f.roofA = roofA;
    // vervalsimulatie (wereld/sim/verval.mjs, 300-500 jaar): water zakt vanaf de kroon in de kern; hoeken en torens (meer massa,
    // hoekstenen in verband) staan na eeuwen nog bijna op volle hoogte, het midden van een muurvak zakt tot 40-60 %, met hier en
    // daar een hogere tand. HOEK = de hoekpunten van beide ringen (gevuld zodra de ringen gekend zijn).
    const HOEK = []; f._hoek = HOEK;
    const breuk = (x, z) => { const d2 = (x - tx0) ** 2 + (z - tz0) ** 2, v = vh(x, z), an = Math.atan2(z - tz0, x - tx0);
      let dh = 99; for (const [hx, hz] of HOEK) dh = Math.min(dh, (x - hx) ** 2 + (z - hz) ** 2);
      let h = 1.2 + Math.pow(v, 1.3) * 6.5 + 9 * Math.exp(-d2 / 40) * (.55 + v * .5) + 6.5 * Math.exp(-dh / 14) * (.7 + v * .4);
      for (const [ba, bw] of BRES) { const d = ad(an, ba); if (d < bw && d2 > 30) h = .35 + (h - .35) * Math.pow(d / bw, 1.6); }
      if (roofA != null) { const d = ad(an, roofA); if (d < 1) h *= .5 + .5 * d; }
      return sample(x, z) + Math.max(.3, Math.round(h / .42) * .42 + (vh(x * 3.1, z * 3.1) - .5) * .12); };
    const kernC = stone.clone().multiplyScalar(.72).lerp(new THREE.Color('#8a7458'), .3), grasC = new THREE.Color('#9a9468');
    const geroofd = (x, z, y0) => { if (roofA == null) return false; const an = Math.atan2(z - tz0, x - tx0); return ad(an, roofA) < .8 && y0 < sample(x, z) + 1.4 && vh(x * 2, z * 2) > .35; };
    const box0 = geo.box.bind(geo), tri0 = geo.tri.bind(geo), prism0 = geo.prism.bind(geo); f._tri0 = tri0; f._breuk = breuk; f._vh = vh;
    geo.box = (x, z, y0, y1, sx, sz, ang, col, mat, gr, opt = {}) => { if (mat === M.GAT && y0 > breuk(x, z) - 1) return; const top = breuk(x, z); if (y0 >= top) return;
      if ((opt.topMat === M.HOFVLOER || opt.topMat === M.PLAVEI || mat === M.HOFVLOER) && y1 < sample(x, z) + 1 && vh(x * .45 + 3, z * .45) > .38) opt = { ...opt, topMat: M.GRAS, topCol: grasC };
      // gebroken kroon: blote rommelkern of een kam van gras en kruid
      if (y1 > top) { y1 = top; const gr2 = vh(x * 4.3 + 7, z * 4.3) > .55; opt = { ...opt, topCol: gr2 ? grasC : kernC.clone().multiplyScalar(.95 + vh(x * 9, z * 9) * .12), topMat: gr2 ? M.GRAS : M.DROOG }; }
      // de deklaag weggeroofd tot borsthoogte: daar staat de kern bloot
      if (geroofd(x, z, y0) && (mat === M.METSEL || mat === M.BOSSAGE)) { box0(x, z, y0, Math.min(y1, sample(x, z) + 1.4), sx, sz * .86, ang, kernC, M.DROOG, gr, { ...opt, noTop: y1 > sample(x, z) + 1.4 }); if (y1 <= sample(x, z) + 1.4) return; y0 = sample(x, z) + 1.4; }
      box0(x, z, y0, y1, sx, sz, ang, col.clone().multiplyScalar(.93), mat, gr, opt); };
    geo.tri = (A, B, Cc, col, mat, gr, alt, baseY, tag) => { const x = (A[0] + B[0] + Cc[0]) / 3, z = (A[2] + B[2] + Cc[2]) / 3; if (Math.max(A[1], B[1], Cc[1]) > Math.min(breuk(x, z) + .2, sample(x, z) + .8)) return;   /* daken, gevels en kegels zijn weg; vloeren blijven */ if ((mat === M.HOFVLOER || mat === M.PLAVEI || mat === M.PAD) && vh(x * .45 + 3, z * .45) > .38) { mat = vh(x * 1.3, z * 1.3) > .5 ? M.GRAS : M.PHRY; col = grasC; }   /* het hof is dichtgegroeid: gras en struikjes tussen de vloerstenen */
      tri0(A, B, Cc, col, mat, gr, alt, baseY, tag); };
    geo.prism = (pts, y0, y1, col, mat, gr, opt = {}) => { const x = pts.reduce((a, p) => a + p[0], 0) / pts.length, z = pts.reduce((a, p) => a + p[1], 0) / pts.length, top = breuk(x, z); if (y0 >= top) return; prism0(pts, y0, Math.min(y1, top), col, mat, gr, opt); };
  }
  const wall = (A, B, crown, thick, g, talus) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
    // fundering zakt mee met het terrein (R/gebaar 'trek een muur'): stukken van ~3 m
    const n = Math.max(1, Math.round(L / (f.vervallen ? 1.1 : 3)));   // vervallen: fijner, zodat elke meter zijn eigen breuk heeft
    for (let k = 0; k < n; k++) {
      const t = (k + .5) / n, x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t;
      let low = Math.min(sample(x, z), sample(x - Math.sin(ang) * thick, z + Math.cos(ang) * thick), sample(x + Math.sin(ang) * thick, z - Math.cos(ang) * thick));
      low = Math.min(low, crown - 3);
      geo.box(x, z, low - .6, crown, L / n + .05, thick, ang, stone.clone().multiplyScalar(.95 + R() * .08), M.METSEL, g, { baseY: low, tag: tagF });
      if (talus && crown - low > 4) { // schuine voet aan de buitenkant
        const ox = Math.sin(ang), oz = -Math.cos(ang);
        for (let s = 0; s < 3; s++) { const hh = (crown - low) * (.45 - s * .13), off = thick / 2 + (3 - s) * .45; geo.box(x + ox * off * .5, z + oz * off * .5, low - .6, low + hh, L / n + .05, thick + off, ang, stone.clone().multiplyScalar(.9), M.BOSSAGE, g, { baseY: low, tag: tagF }); }
      }
      // kordonlijst onder de weergang, schietgaten en steigergaten in het buitenvlak: het muurvlak krijgt maat en schaduw
      geo.box(x, z, crown - 1.25, crown - 1.0, L / n + .06, thick + .32, ang, boss.clone().multiplyScalar(.97), M.METSEL, g, { baseY: crown - 2, tag: tagF });
      { const ox = Math.sin(ang), oz = -Math.cos(ang), off = thick / 2 + .01;
        if ((k + (talus ? 1 : 0)) % 2 === 0) geo.box(x + ox * off, z + oz * off, crown - 3.4, crown - 1.7, .16, .05, ang, PAL.gat, M.GAT, g, { tag: tagF });
        for (const tt of [-.3, .3]) geo.box(x + ox * off + Math.cos(ang) * tt * L / n, z + oz * off + Math.sin(ang) * tt * L / n, crown - 4.6 + (k % 3) * .3, crown - 4.4 + (k % 3) * .3, .18, .05, ang, PAL.gat.clone().lerp(stone, .4), M.GAT, g, { tag: tagF }); }
      // kantelen aan de buitenrand
      for (let q = 0; q < 2; q++) { const tt = (k + (q + .5) / 2) / n, mx = A[0] + (B[0] - A[0]) * tt + Math.sin(ang) * (thick / 2 - .3), mz = A[1] + (B[1] - A[1]) * tt - Math.cos(ang) * (thick / 2 - .3); geo.box(mx, mz, crown, crown + 1.05, .85, .55, ang, stone, M.METSEL, g, { baseY: crown - 2, tag: tagF }); }
    }
  };
  const roundTower = (x, z, r, y1, g) => {
    const low = Math.min(sample(x, z), sample(x + r, z), sample(x - r, z), sample(x, z + r), sample(x, z - r));
    const pts = Array.from({ length: 14 }, (_, k) => [x + Math.cos(k / 14 * 6.283) * r, z + Math.sin(k / 14 * 6.283) * r]);
    const ptsT = pts.map(([px, pz]) => [x + (px - x) * 1.22, z + (pz - z) * 1.22]);
    geo.prism(ptsT, low - .6, low + (y1 - low) * .35, stone.clone().multiplyScalar(.92), M.BOSSAGE, g, { baseY: low, tag: tagF });
    geo.prism(pts, low - .6, y1, stone, M.BOSSAGE, g, { baseY: low, tag: tagF, topMat: M.PLAVEI });
    for (let k = 0; k < 14; k += 2) geo.box(pts[k][0] * .93 + x * .07, pts[k][1] * .93 + z * .07, y1, y1 + 1.05, .9, .5, k / 14 * 6.283 + Math.PI / 2, stone, M.METSEL, g, { tag: tagF });
    // spleten in de toren en een rij kraagstenen onder de kantelen
    for (let k = 0; k < 14; k += 3) { const a = k / 14 * 6.283; geo.box(x + Math.cos(a) * (r + .02), z + Math.sin(a) * (r + .02), y1 - 5 + (k % 2) * 1.4, y1 - 3.4 + (k % 2) * 1.4, .16, .05, a + Math.PI / 2, PAL.gat, M.GAT, g, { tag: tagF }); }
    for (let k = 0; k < 14; k++) { const a = (k + .5) / 14 * 6.283; geo.box(x + Math.cos(a) * (r + .15), z + Math.sin(a) * (r + .15), y1 - .7, y1 - .1, .35, .35, a, boss, M.METSEL, g, { tag: tagF }); }
    torches.push({ x: pts[3][0], y: y1 + 1.4, z: pts[3][1], gen: g[0], until: 99, torch: 1 });
  };
  const squareTower = (x, z, s, y1, ang, g) => {
    const low = Math.min(sample(x, z), sample(x + s / 2, z), sample(x - s / 2, z), sample(x, z + s / 2), sample(x, z - s / 2));
    geo.box(x, z, low - .6, y1, s, s, ang, stone, M.METSEL, g, { baseY: low, tag: tagF, topMat: M.PLAVEI });
    // bossage op de hoeken
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) geo.box(x + (a * Math.cos(ang) - b * Math.sin(ang)) * s / 2, z + (a * Math.sin(ang) + b * Math.cos(ang)) * s / 2, low - .6, y1, 1.1, 1.1, ang, boss, M.BOSSAGE, g, { baseY: low, tag: tagF });
    merlons(geo, x, z, y1, s, s, ang, stone, g, tagF);
    // schietspleten op twee hoogtes en een kordon
    for (let f = 0; f < 4; f++) { const a = ang + f * Math.PI / 2, ox = Math.cos(a) * (s / 2 + .02), oz = Math.sin(a) * (s / 2 + .02); for (const hh of [-6, -2.8]) geo.box(x + ox, z + oz, y1 + hh, y1 + hh + 1.5, .16, .05, a + Math.PI / 2, PAL.gat, M.GAT, g, { tag: tagF }); }
    geo.box(x, z, y1 - 1.0, y1 - .75, s + .3, s + .3, ang, boss.clone().multiplyScalar(.97), M.METSEL, g, { tag: tagF });
    torches.push({ x, y: y1 + 1.4, z, gen: g[0], until: 99, torch: 1 });
  };
  // binnenring (gen 3, Byzantijns: rechthoekige torens); versterkt in gen 6
  const ptsIn = f.inner.map(i => [w.cx(i), w.cz(i)]);
  const cIn = ptsIn.reduce((a, p) => [a[0] + p[0] / ptsIn.length, a[1] + p[1] / ptsIn.length], [0, 0]);
  const hullIn = simplify(hull(ptsIn).map(([x, z]) => [x + (x - cIn[0]) * .04, z + (z - cIn[1]) * .04]), 7);
  const crownIn = yF + 7.5;
  if (f._hoek) { f._hoek.push(...hullIn); if (f.outer.length) { const po = [...f.outer, ...f.inner].map(i => [w.cx(i), w.cz(i)]); f._hoek.push(...simplify(hull(po).map(([x, z]) => [x + (x - cIn[0]) * .03, z + (z - cIn[1]) * .03]), 9)); } }
  hullIn.forEach((A, k) => { const B = hullIn[(k + 1) % hullIn.length]; wall(A, B, crownIn, 2.4, [3, 99], false); });
  // rechthoekige en ronde torens wisselen af (Thomas 22 dec): de oudste hoektorens hoekig, latere versterkingen rond
  hullIn.forEach(([x, z], k) => (k % 3 === 1 ? roundTower(x, z, 3.2, crownIn + 2.6, [6, 99]) : squareTower(x, z, 5, crownIn + 2.6, Math.atan2(z - cIn[1], x - cIn[0]), [k % 2 ? 6 : 3, 99])));
  // buitenring (gen 10, ronde torens en talus, zoals Krak) – lager dan de binnenring
  let hullOutG = null, crownOutG = 0;
  if (f.outer.length) {
    const ptsOut = [...f.outer, ...f.inner].map(i => [w.cx(i), w.cz(i)]);
    const hullOut = simplify(hull(ptsOut).map(([x, z]) => [x + (x - cIn[0]) * .03, z + (z - cIn[1]) * .03]), 9);
    const crownOut = groundY(f.Lf - 2) + 5.2;
    hullOut.forEach((A, k) => { const B = hullOut[(k + 1) % hullOut.length]; wall(A, B, crownOut, 2.1, [10, 99], true); });
    hullOut.forEach(([x, z], k) => (k % 2 ? squareTower(x, z, 4.6, crownOut + 2.4, Math.atan2(z - cIn[1], x - cIn[0]), [10, 99]) : roundTower(x, z, 3.1, crownOut + 2.4, [10, 99])));
    hullOutG = hullOut; crownOutG = crownOut;
    // poortgebouw aan de kant van het dorp
    if (f.gate >= 0) {
      const gx = w.cx(f.gate), gz = w.cz(f.gate); let best = 0, bd = 1e9;
      hullOut.forEach((A, k) => { const B = hullOut[(k + 1) % hullOut.length], mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, d = (mx - gx) ** 2 + (mz - gz) ** 2; if (d < bd) { bd = d; best = k; } });
      const A = hullOut[best], B = hullOut[(best + 1) % hullOut.length], mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
      const low = sample(mx, mz);
      geo.box(mx, mz, low - .6, crownOut + 3.4, 7.5, 5.2, ang, stone, M.METSEL, [10, 99], { baseY: low, tag: tagF });
      merlons(geo, mx, mz, crownOut + 3.4, 7.5, 5.2, ang, stone, [10, 99], tagF);
      for (const sgn of [1, -1]) { geo.box(mx + Math.sin(ang) * 2.62 * sgn, mz - Math.cos(ang) * 2.62 * sgn, low, low + 3.6, 2.4, .1, ang, PAL.gat, M.GAT, [10, 99], { tag: tagF }); geo.box(mx + Math.sin(ang) * 2.66 * sgn, mz - Math.cos(ang) * 2.66 * sgn, low + 3.6, low + 4.3, 3.4, .1, ang, boss, M.BOSSAGE, [10, 99], { tag: tagF }); }
      torches.push({ x: mx + Math.sin(ang) * 3, y: low + 4.6, z: mz - Math.cos(ang) * 3, gen: 10, until: 99, torch: 1 });
    }
  }
  // donjon op het hoogste punt
  const tx = w.cx(f.top), tz = w.cz(f.top), ka = Math.atan2(tz - cIn[1], tx - cIn[0]);
  geo.box(tx, tz, yF - .5, yF + 18, 10.5, 10.5, ka, stone, M.METSEL, [3, 99], { baseY: yF, tag: tagF, topMat: M.PLAVEI });
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) geo.box(tx + (a * Math.cos(ka) - b * Math.sin(ka)) * 5.25, tz + (a * Math.sin(ka) + b * Math.cos(ka)) * 5.25, yF - .5, yF + 18, 1.4, 1.4, ka, boss, M.BOSSAGE, [6, 99], { baseY: yF, tag: tagF });
  merlons(geo, tx, tz, yF + 18, 10.5, 10.5, ka, stone, [3, 99], tagF);
  for (let f2 = 1; f2 < 6; f2++) for (let s = 0; s < 4; s++) { const a = ka + s * Math.PI / 2; geo.box(tx + Math.cos(a) * 5.27, tz + Math.sin(a) * 5.27, yF + f2 * 3, yF + f2 * 3 + 1.3, .2, .08, a + Math.PI / 2, PAL.gat, M.GAT, [3, 99], { tag: tagF }); }
  torches.push({ x: tx, y: yF + 19.5, z: tz, gen: 3, until: 99, torch: 1 });
  // grote zaal (gen 12) met keuken en schouw, kapel met koepel (gen 6); elk op zijn eigen trede van de binnenhof
  const flags = [], smoke = [];
  if (f.hall !== undefined) {
    const hi = f.hall, hx = w.cx(hi), hz = w.cz(hi), ha = Math.atan2(hz - tz, hx - tx) + Math.PI / 2, yH = groundY(w.lev[hi]);
    const lowH = Math.min(yH, ...[-7, 7].map(d => sample(hx + Math.cos(ha) * d, hz + Math.sin(ha) * d)));
    geo.box(hx, hz, lowH - 1, yH + 6, 16, 7.5, ha, stone, M.METSEL, [12, 99], { baseY: lowH, tag: tagF, topMat: M.LEEMDAK, topCol: PAL.dak });
    for (let k = -2; k <= 2; k++) geo.box(hx + Math.cos(ha) * k * 3.1, hz + Math.sin(ha) * k * 3.1, yH + 6, yH + 6.7, 2.6, 6.6, ha, PAL.dak, M.LEEMDAK, [12, 99], { tag: tagF });
    for (let k = -2; k <= 2; k++) for (const sg of [1, -1]) geo.box(hx + Math.cos(ha) * k * 3.1 - Math.sin(ha) * 3.77 * sg, hz + Math.sin(ha) * k * 3.1 + Math.cos(ha) * 3.77 * sg, yH + 2.2, yH + 4.4, .7, .06, ha, PAL.gat, M.GAT, [12, 99], { tag: tagF }); // hoge vensters
    const kx = hx + Math.cos(ha) * 7.2, kz = hz + Math.sin(ha) * 7.2;                       // schouw van de keuken
    geo.box(kx, kz, yH + 5, yH + 9, 1.2, 1.2, ha, stone.clone().multiplyScalar(.9), M.METSEL, [12, 99], { tag: tagF });
    smoke.push({ x: kx, y: yH + 9.2, z: kz, gen: 12, k: 1.3 });
  }
  if (f.chapel !== undefined) {
    const ci = f.chapel, kx = w.cx(ci), kz = w.cz(ci), ha = Math.atan2(kz - tz, kx - tx), yC = groundY(w.lev[ci]), lowC = Math.min(yC, sample(kx, kz));
    geo.box(kx, kz, lowC - 1, yC + 5, 5, 7, ha, PAL.wit.clone().lerp(PAL.kalk, .5), M.METSEL, [6, 99], { baseY: lowC, tag: tagF });
    geo.box(kx, kz, yC + 5, yC + 6.2, 3.6, 3.6, ha, PAL.kalk, M.METSEL, [6, 99], { tag: tagF });
    geo.box(kx, kz, yC + 6.2, yC + 7.1, 2.6, 2.6, ha, PAL.kalk, M.METSEL, [6, 99], { tag: tagF });
    geo.box(kx, kz, yC + 7.1, yC + 7.6, 1.5, 1.5, ha, PAL.kalk, M.METSEL, [6, 99], { tag: tagF });
    geo.box(kx, kz, yC + 7.6, yC + 8.4, .2, .2, 0, PAL.hout, M.HOUT, [6, 99], { tag: tagF });
  }
  // brug over de gracht, op de hoogte van de rand
  if (f.ditch.length) { const d = f.ditch[0], x = w.cx(d), z = w.cz(d), yb = Math.max(...w.nb[d].filter(j => w.kind[j] !== K.GRACHT).map(j => terr.top[j]), groundY(w.lev[d]) + 1); geo.box(x, z, yb - .35, yb, 3, 9, Math.atan2(z - tz, x - tx) + Math.PI / 2, PAL.hout, M.HOUT, [6, 99], { tag: tagF }); }
  // vlaggen: op de donjon en de torens van de binnenring; de rook van de smidse in de buitenhof
  flags.push({ x: tx, y: yF + 19, z: tz, big: 1, gen: 3 });
  hullIn.forEach(([x, z], k) => { if (k % 2 === 0) flags.push({ x, z, y: crownIn + 3.6, gen: 6 }); });
  if (f.bailey && f.bailey.length) { const b = f.bailey[(f.bailey.length / 3) | 0]; smoke.push({ x: w.cx(b), y: terr.top[b] + 3, z: w.cz(b), gen: 10, k: .8 }); }
  // weergangen voor de wacht: een lus op de kroon van elke ring, iets naar binnen
  const walkLoop = (hl, y) => { const pts = []; for (const [x, z] of hl) pts.push([x + (cIn[0] - x) * .05, y, z + (cIn[1] - z) * .05]); pts.push(pts[0]); return pts; };
  const walks = { in: walkLoop(hullIn, crownIn), out: hullOutG ? walkLoop(hullOutG, crownOutG) : null };
  if (f.vervallen) {
    // voor elke bres: een puinwaaier naar buiten en grote, gekantelde stukken muur die nog in verband liggen (zoals na een aardbeving)
    const kantel = (cx, cy, cz, sx, sy, sz, yaw, rx, rz, col, m) => { const c1 = Math.cos(yaw), s1 = Math.sin(yaw), cxr = Math.cos(rx), sxr = Math.sin(rx), czr = Math.cos(rz), szr = Math.sin(rz);
      const T = (u, v, q) => { const X = u * czr - v * szr, Y = u * szr + v * czr, Y2 = Y * cxr - q * sxr, Z2 = Y * sxr + q * cxr; return [cx + X * c1 - Z2 * s1, cy + Y2, cz + X * s1 + Z2 * c1]; };
      const hx = sx / 2, hy = sy / 2, hz = sz / 2, P8 = [T(-hx, -hy, -hz), T(hx, -hy, -hz), T(hx, -hy, hz), T(-hx, -hy, hz), T(-hx, hy, -hz), T(hx, hy, -hz), T(hx, hy, hz), T(-hx, hy, hz)];
      const ref = geo.ref; geo.ref = [cx, cy, cz]; for (const [a1, b1, c2, d1] of [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]) geo.quad(P8[a1], P8[b1], P8[c2], P8[d1], col, m, [0, 99], col, -99, tagF); geo.ref = ref; };
    const breuk = f._breuk, vh = f._vh; geo.tri = f._tri0;   // vanaf hier geen afknotten meer: puin en planten liggen op en tegen de stompen
    // puin (vervalsimulatie): wat afbrak ligt niet als losse platen over het hof, maar als een doorlopende puinkegel tegen de voet,
    // onder ~35°, hoger waar meer muur verloren ging; ongeveer twee derde naar buiten. De helft is al lang weggehaald als bouwsteen.
    // Op de kegel groeit ruigte (brandnetel, malva, vlier: stikstofrijk puin), op de muren kapper en vijg in de voegen, in het
    // hof een paar vijgen en wat losse blokken. Dennen en eiken blijven buiten de muren.
    const rg = geo, rc = stone.clone().multiplyScalar(.85), aardeC = new THREE.Color('#8f7d5e'), ruigC = new THREE.Color('#5f6b3a'), vijgC = new THREE.Color('#4f5e2e'), kapC = new THREE.Color('#7d8a62');
    const hR2 = (k) => { const t = Math.sin(k * 91.7 + f.top * .13) * 43758.5453; return t - Math.floor(t); };
    const tx0b = w.cx(f.top), tz0b = w.cz(f.top);
    // bosje: een afgeplatte twintigvlakbol met zachte normalen (geen piramide), twee of drie samen
    const ICO = (() => { const g = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(); return g.attributes.position.array; })();
    const bosje = (x, y, z, r, ry, col) => { const ref = rg.ref; rg.ref = [x, y, z];
      for (let k = 0; k < ICO.length; k += 9) { const V = q => [x + ICO[k + q] * r, y + ICO[k + q + 1] * ry, z + ICO[k + q + 2] * r * .9];
        rg.tri(V(0), V(3), V(6), col.clone().multiplyScalar(.9 + ((k / 9) % 5) * .04), M.LOOF, [0, 99], undefined, -99, tagF); } rg.ref = ref; };
    const kegels = [[hullIn, crownIn, 2.4], ...(hullOutG ? [[hullOutG, crownOutG, 2.1]] : [])];
    let nk = 0;
    for (const [hl, cr, dik] of kegels) hl.forEach((A, k) => { const B = hl[(k + 1) % hl.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L;
      let nx = -uz, nz = ux; if ((A[0] + B[0]) / 2 * 0 + ((A[0] + B[0]) / 2 - cIn[0]) * nx + ((A[1] + B[1]) / 2 - cIn[1]) * nz < 0) { nx = -nx; nz = -nz; }   // n wijst naar buiten
      const n = Math.max(2, Math.ceil(L / 1.4));
      for (const zij of [1, -1]) {   // buiten (1) en binnen (-1)
        const prof = []; for (let q = 0; q <= n; q++) { const t = q / n, x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t;
          const verloren = Math.max(0, cr - breuk(x, z)), v = vh(x * .6 + 5, z * .6);
          const staat = breuk(x, z) - sample(x, z), hk = Math.min(1.9, .3 + staat * .4, Math.max(.25, Math.sqrt(2 * (zij > 0 ? .62 : .38) * .35 * verloren * dik * .7))) * (.85 + v * .3) * (q === 0 || q === n ? .8 : 1);   // de kegel komt nooit tot de breuk: de helft van het puin is weggehaald
          const o = dik / 2 - .05, lp = hk / .7 * (zij > 0 ? 1.15 : .95), pt = (d, hh) => { const px = x + nx * zij * (o + d), pz = z + nz * zij * (o + d); return [px, sample(px, pz) + hh, pz]; };
          prof.push([pt(0, hk), pt(lp * .42, hk * .55), pt(lp, -.05)]); }
        for (let q = 0; q < n; q++) { const P0 = prof[q], P1 = prof[q + 1], mx = (P0[0][0] + P1[0][0]) / 2, mz = (P0[0][2] + P1[0][2]) / 2, ref = rg.ref; rg.ref = [mx, sample(mx, mz) - 6, mz];
          const v = vh(mx * 2.3, mz * 2.3), boven = rc.clone().lerp(aardeC, .35 + v * .2), onder = aardeC.clone().lerp(ruigC, .35 + v * .35);
          rg.quad(P0[0], P1[0], P1[1], P0[1], boven, M.DROOG, [0, 99], boven, -99, tagF); rg.quad(P0[1], P1[1], P1[2], P0[2], onder, M.PHRY, [0, 99], onder, -99, tagF); rg.ref = ref;
          // ruigte op de kegel, een blok dat nog in verband ligt
          const r1 = hR2(nk++); if (r1 < .5) { const [bx, by, bz] = P0[1]; bosje(bx + ux * .7, by + .05, bz + uz * .7, .45 + r1 * .7, .5 + r1 * .6, ruigC.clone().lerp(vijgC, r1)); }
          if (r1 > .82) { const [bx, by, bz] = P0[2]; kantel(bx - nx * zij * .4, by + .3, bz - nz * zij * .4, .7 + r1 * .6, .45, .5 + r1 * .4, Math.atan2(uz, ux) + r1 * 2, (r1 - .9) * 2, .2, stone.clone().multiplyScalar(.82), M.METSEL); }
        } }
      // kapper en vijg in de voegen van het muurvlak (meest op oost- en westvlakken, waar het vocht langer blijft), half hoog
      for (let q = 0; q < Math.floor(L / 4); q++) { const r1 = hR2(nk++ * 3 + 1); if (r1 > .45 + Math.abs(nz) * .3) continue; const t = (q + .5) / Math.floor(L / 4), x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t, top = breuk(x, z), g0 = sample(x, z);
        if (top - g0 < 2) continue; const yy = g0 + 1.2 + (top - g0 - 1.6) * hR2(nk * 5), zz = r1 < .15 ? 1 : -1;
        bosje(x + nx * zz * (dik / 2 + .2), yy, z + nz * zz * (dik / 2 + .2), r1 < .2 ? .8 : .45, r1 < .2 ? .7 : .35, r1 < .2 ? vijgC : kapC); }
    });
    // het hof: enkele losse blokken en een paar vijgen; geen veld van stenen
    for (const c of f.inner) { const r1 = hR2(c), x = w.cx(c) + (r1 - .5) * 2, z = w.cz(c) + (hR2(c + 7) - .5) * 2, y = sample(x, z);
      if (r1 < .12) { bosje(x, y + .9, z, 1 + r1 * 4, .9 + r1 * 2, vijgC); bosje(x + .9, y + .5, z + .4, .7, .6, vijgC.clone().multiplyScalar(1.1)); } else if (r1 > .9) kantel(x, y + .2, z, .6 + r1 * .4, .4, .5, r1 * 5, .1, .15, rc.clone().multiplyScalar(.9), M.METSEL); }
    const tx0 = w.cx(f.top), tz0 = w.cz(f.top), ad = (p, q) => { let d = Math.abs(p - q) % 6.2832; return d > 3.1416 ? 6.2832 - d : d; };
    const ringen = [hullIn, ...(hullOutG ? [hullOutG] : [])];
    for (const [ba, bw] of f.bressen || []) for (const hl of ringen) {
      // het muurpunt van deze ring in de richting van de bres
      let best = null, bd = 9; for (let q = 0; q < hl.length; q++) { const A = hl[q], B = hl[(q + 1) % hl.length]; for (let t = 0; t <= 1; t += .1) { const x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t, d = ad(Math.atan2(z - tz0, x - tx0), ba); if (d < bd) { bd = d; best = [x, z]; } } }
      if (!best || bd > bw) continue; const ox = Math.cos(ba), oz = Math.sin(ba);
      for (let q = 0; q < 12; q++) { const hq = Math.sin((q + ba * 13) * 91.7) * 43758.5, r1 = hq - Math.floor(hq), r2 = (r1 * 7.31) % 1, r3 = (r1 * 13.7) % 1, d = 1 + r1 * 7, sp = (r2 - .5) * (3 + d * .8);
        const x = best[0] + ox * d - oz * sp, z = best[1] + oz * d + ox * sp, y = sample(x, z), s2 = .3 + r3 * .55 * (1 - d / 10);
        rg.prism(Array.from({ length: 5 }, (_, v) => [x + Math.cos(v * 1.26 + r1 * 6) * s2, z + Math.sin(v * 1.26 + r1 * 6) * s2 * .8]), y - .1, y + s2 * .7, rc.clone().multiplyScalar(.86 + r2 * .15), M.ROTSTOP, [0, 99], { tag: tagF }); }
      for (let q = 0; q < 3; q++) { const r1 = (Math.sin((q + 1) * ba * 77.7) * 43758.5) % 1, u = Math.abs(r1), d = 2 + q * 1.8 + u * 1.5, sp = (u - .5) * 4, x = best[0] + ox * d - oz * sp, z = best[1] + oz * d + ox * sp;
        kantel(x, sample(x, z) + .5, z, 2.2 + u * 1.6, 1.2, 1.6 + u, ba + Math.PI / 2 + (u - .5), (u - .5) * .9, .25 + u * .5, stone.clone().multiplyScalar(.88), M.METSEL); }
    }
    return { geo: geo.geometry(), torches: [], flags: [], smoke: [], walks: [] };
  }
  return { geo: geo.geometry(), torches, flags, smoke, walks };
}

/* ---------- bomen ---------- */
export function shape(parts) {
  const geo = new Geo(), soft = [];
  for (const p of parts) {
    const g = (p.oct ? new THREE.OctahedronGeometry(1, 0) : p.ico ? new THREE.IcosahedronGeometry(1, p.det || 0) : p.cyl ? new THREE.CylinderGeometry(p.rt ?? 1, 1, 1, p.seg || 6) : new THREE.BoxGeometry(1, 1, 1)).toNonIndexed();
    g.scale(...p.s); if (p.rot) g.rotateZ(p.rot); if (p.ry) g.rotateY(p.ry); g.translate(...p.t);
    const pos = g.attributes.position.array, col = C(p.c), v0 = geo.p.length / 3;
    for (let k = 0; k < pos.length; k += 9) {
      const f = .9 + ((k * 7919) % 97) / 97 * .2;
      geo.tri([pos[k], pos[k + 1], pos[k + 2]], [pos[k + 3], pos[k + 4], pos[k + 5]], [pos[k + 6], pos[k + 7], pos[k + 8]], col.clone().multiplyScalar(f), p.m ?? M.LOOF);
    }
    // bladerkronen: zachte, bolle normalen (licht valt als op een kruin, niet als op facetten)
    if ((p.ico || p.oct) && !p.hard) soft.push([v0, geo.p.length / 3, p.t, p.s]);
  }
  const out = geo.geometry();
  if (soft.length) { const P = out.attributes.position.array, Nn = out.attributes.normal.array;
    for (const [a, b, t, sc] of soft) for (let v = a; v < b; v++) { let nx = (P[v * 3] - t[0]) / (sc[0] * sc[0]), ny = (P[v * 3 + 1] - t[1]) / (sc[1] * sc[1]) + .25 / sc[1], nz = (P[v * 3 + 2] - t[2]) / (sc[2] * sc[2]); const l = Math.hypot(nx, ny, nz) || 1; const fx = Nn[v * 3], fy = Nn[v * 3 + 1], fz = Nn[v * 3 + 2]; Nn[v * 3] = nx / l * .8 + fx * .2; Nn[v * 3 + 1] = ny / l * .8 + fy * .2; Nn[v * 3 + 2] = nz / l * .8 + fz * .2; } }
  out.userData.parts = parts;
  pootAttr(out, parts);
  return out;
}
// poten: elke verticale cilinder die op de grond staat is een poot. Per hoekpunt: groep (diagonaal paar +1/-1), heuphoogte, heup-x.
// De vertexshader (pootMat) draait die hoekpunten rond de heup met de fase uit het instance-attribuut iGang (fase, uitslag).
function pootAttr(geo, parts) {
  const poten = parts.filter(p => p.cyl && !p.rot && Math.abs(p.t[1] - p.s[1] / 2) < .03 && (Math.abs(p.t[0]) > .02 || Math.abs(p.t[2]) > .02));
  if (!poten.length) return;
  const P = geo.attributes.position.array, A = new Float32Array(P.length);
  for (let v = 0; v < P.length / 3; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    for (const p of poten) { const r = Math.max(p.s[0], p.s[2]) * 1.25 + .01; if (y <= p.t[1] + p.s[1] / 2 + .01 && Math.abs(x - p.t[0]) < r && Math.abs(z - p.t[2]) < r) {
      const g = Math.abs(p.t[0]) > .02 ? Math.sign(p.t[0]) * Math.sign(p.t[2] || 1) : Math.sign(p.t[2]); A[v * 3] = g; A[v * 3 + 1] = p.t[1] + p.s[1] / 2; A[v * 3 + 2] = p.t[0]; break; } } }
  geo.setAttribute('aPoot', new THREE.BufferAttribute(A, 3));
}
export function pootMat(mat) {
  const vorige = mat.onBeforeCompile, sleutel = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  mat.onBeforeCompile = (sh, r) => { if (vorige) vorige(sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aPoot; attribute vec2 iGang;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (aPoot.x != 0.) { float th = aPoot.x * iGang.y * sin(iGang.x); vec2 dd = transformed.xy - vec2(aPoot.z, aPoot.y); float c = cos(th), s = sin(th); transformed.x = aPoot.z + dd.x * c - dd.y * s; transformed.y = aPoot.y + dd.x * s + dd.y * c; }`); };
  mat.customProgramCacheKey = () => sleutel() + '|poot';
  return mat;
}
// geeft een instanced mesh een gang-attribuut; zet(i, afstand, stap, uitslag) per instance
export function gang(mesh, n = mesh.instanceMatrix.count) {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); a.setUsage(THREE.DynamicDrawUsage); mesh.geometry.setAttribute('iGang', a);
  return { zet: (i, d, stap, uit) => { a.array[i * 2] = d / stap * Math.PI * 2; a.array[i * 2 + 1] = uit; }, klaar: () => { a.needsUpdate = true; } };
}
// eenvoudige versie voor veraf: dezelfde kruinen, maar grover (icosaëder zonder onderverdeling) en een stam met vier zijden;
// bloesem en vruchten vallen weg (op die afstand minder dan een pixel). Met de zachte normalen ziet het silhouet er hetzelfde uit.
function shapeLo(parts) {
  const lo = [];
  // gegroeide bomen (veel klompen): veraf alleen de stammen en de vier grootste kruinklompen, wat groter, zodat het silhouet blijft
  const kl = parts.length > 6 ? parts.filter(p => (p.ico || p.oct) && p.m !== M.BLOEI_L && p.m !== M.BLOEI_Z && (p.klomp || !parts.some(q => q.klomp))) : parts.filter(p => p.ico && p.klomp);
  if (parts.length > 6) for (const p of kl) p.klomp = 1;
  const groot = kl.length > 4 ? new Set([...kl].sort((a, b) => b.s[0] * b.s[1] * b.s[2] - a.s[0] * a.s[1] * a.s[2]).slice(0, 4)) : null;
  for (const p of parts) {
    if (p.ico && (p.m === M.BLOEI_L || p.m === M.BLOEI_Z) && p.s[0] < .4) continue;
    if (p.tak || (p.cyl && parts.length > 6 && p.s[0] < .04 && p.s[1] < 1.5)) continue;
    if (parts.length > 6 && (p.m === M.BLOEI_L || p.m === M.BLOEI_Z)) continue;
    if (groot && p.klomp) { if (!groot.has(p)) continue; lo.push({ ...p, det: 0, s: p.s.map(v => v * 1.22) }); continue; }
    lo.push(p.ico ? { ...p, det: 0 } : { ...p, seg: Math.min(4, p.seg || 6) });
  }
  return shape(lo);
}
const trunk = (h, r = .16, c = '#6b5a48') => ({ cyl: 1, rt: .7, seg: 5, s: [r, h, r], t: [0, h / 2, 0], c, m: M.STAM });
export const TREE_SHAPES = {
  [T.olijf]: () => shape([{ cyl: 1, rt: .8, seg: 5, s: [.26, 1.6, .26], t: [0, .8, 0], rot: .2, c: '#7a6a58', m: M.STAM }, { ico: 1, s: [1.5, .9, 1.3], t: [-.3, 2.1, 0], c: '#8F9A7A' }, { ico: 1, s: [1.2, .8, 1.2], t: [.6, 2.5, .3], c: '#97a283' }, { ico: 1, s: [.9, .7, 1], t: [.1, 2.9, -.5], c: '#8a957a' }]),
  [T.vijg]: () => shape([trunk(1.4, .2, '#8a8476'), { ico: 1, det: 1, s: [2, 1.4, 2], t: [0, 2.6, 0], c: '#7b8c55' }]),
  [T.cipres]: () => shape([trunk(.8, .12), { ico: 1, det: 1, s: [.75, 4.4, .75], t: [0, 4.6, 0], c: '#434E3D' }]),
  [T.den]: () => shape([trunk(4.6, .17, '#6e5a4a'), { ico: 1, s: [1.8, .8, 1.7], t: [0, 4.9, 0], c: '#6a7856' }, { ico: 1, s: [1.3, .7, 1.2], t: [.8, 5.5, .4], c: '#72805d' }, { ico: 1, s: [1.1, .6, 1.1], t: [-.7, 4.4, -.3], c: '#647250' }]),
  [T.parasolden]: () => shape([{ cyl: 1, rt: .8, seg: 5, s: [.22, 7, .22], t: [0, 3.5, 0], rot: .12, c: '#6e5a4a', m: M.STAM }, { ico: 1, det: 1, s: [3.8, 1.1, 3.6], t: [.4, 7.4, 0], c: '#647350' }]),
  [T.ceder]: () => shape([trunk(5.2, .32, '#5e4f44'), ...[[0, 0, 3.4, 3.6], [1.1, .4, 2.4, 5.1], [-.9, -.3, 2.6, 6.3], [.2, .1, 2.9, 7.4]].map(([x, z, r, y], k) => ({ cyl: 1, rt: .92, seg: 7, s: [r, .5, r * .9], t: [x, y, z], c: k % 2 ? '#7F9488' : '#76897d' }))]),
  [T.taxus]: () => shape([trunk(1, .22, '#5c3f35'), { ico: 1, det: 1, s: [1.7, 2.6, 1.7], t: [0, 2.7, 0], c: '#3c4836' }]),
  [T.eik]: () => shape([trunk(1.2, .18), { ico: 1, det: 1, s: [1.7, 1.4, 1.7], t: [0, 2.2, 0], c: '#6c7552' }]),
  [T.johannesbrood]: () => shape([trunk(1.3, .22), { ico: 1, det: 1, s: [2.1, 1.6, 2.1], t: [0, 2.6, 0], c: '#5d6b47' }]),
  [T.esdoorn]: () => shape([trunk(2.4, .2), { ico: 1, det: 1, s: [2.2, 2, 2.2], t: [0, 3.9, 0], c: '#8a9460', m: M.BLAD_VAL }]),
  [T.plataan]: () => shape([trunk(4, .38, '#a39a86'), { ico: 1, det: 1, s: [3.4, 2.6, 3.4], t: [0, 6, 0], c: '#7d8c5c', m: M.BLAD_VAL }, { ico: 1, s: [2.2, 1.8, 2.2], t: [1.8, 5.2, .9], c: '#76855a', m: M.BLAD_VAL }]),
  [T.populier]: () => shape([trunk(1.5, .18, '#a8a290'), { ico: 1, det: 1, s: [1.3, 5, 1.3], t: [0, 5.8, 0], c: '#9aa86f', m: M.BLAD_VAL }]),
  [T.oleander]: () => shape([{ ico: 1, det: 1, s: [1.2, 1, 1.2], t: [0, .9, 0], c: '#5f6e4a' }, ...[0, 1, 2, 3, 4].map(k => ({ ico: 1, s: [.32, .25, .32], t: [Math.cos(k * 1.3) * .9, 1.2 + (k % 2) * .4, Math.sin(k * 1.3) * .9], c: '#E3B2B5', m: M.BLOEI_Z }))]),
  [T.tamarisk]: () => shape([trunk(.9, .1), { ico: 1, s: [1.5, 1.4, 1.5], t: [0, 2, 0], c: '#9a9a86' }, { ico: 1, s: [.6, .5, .6], t: [.6, 2.6, .2], c: '#c9b2ad', m: M.BLOEI_L }]),
  [T.struik]: () => shape([{ ico: 1, s: [1, .7, .9], t: [0, .55, 0], c: '#6f7656' }, { ico: 1, s: [.7, .55, .7], t: [.55, .45, .3], c: '#666e50' }]),
  [T.kussen]: () => shape([{ ico: 1, s: [.6, .35, .6], t: [0, .18, 0], c: '#A4A07E' }, { ico: 1, s: [.16, .1, .16], t: [.25, .4, .05], c: '#E9C9CF', m: M.BLOEI_L }]),
  [T.wijnrank]: () => shape([{ cyl: 1, seg: 4, s: [.06, 1, .06], t: [0, .5, 0], c: '#6b5440', m: M.STAM }, { ico: 1, s: [.55, .5, .45], t: [0, 1.05, 0], c: '#7b8a4f', m: M.BLAD_VAL }]),
  [T.amandel]: () => shape([trunk(1.1, .14, '#5a4c44'), { ico: 1, s: [1.5, 1, 1.4], t: [0, 2, 0], c: '#8d9a6c', m: M.BLAD_VAL }, { ico: 1, s: [1.2, .7, 1.1], t: [.3, 2.4, .2], c: '#EFE0E2', m: M.BLOEI_L }]),
  [T.granaat]: () => shape([{ ico: 1, det: 1, s: [1.1, 1.1, 1.1], t: [0, 1.25, 0], c: '#6e7d4c' }, ...[0, 1, 2, 3].map(k => ({ ico: 1, s: [.18, .16, .18], t: [Math.cos(k * 1.6) * .8, 1.3 + (k % 2) * .4, Math.sin(k * 1.6) * .8], c: '#C8553F', m: M.BLOEI_Z }))]),
  [T.brem]: () => shape([...[[0, 0, 0], [.35, .1, .25], [-.3, 0, .2]].map(([x, y, z]) => ({ ico: 1, s: [.45, .75, .45], t: [x, .75 + y, z], c: '#6c7842' })), ...[0, 1, 2, 3, 4, 5].map(k => ({ ico: 1, s: [.22, .18, .22], t: [Math.cos(k * 1.1) * .4, 1.25 + (k % 3) * .15, Math.sin(k * 1.1) * .4], c: '#E8C53A', m: M.BLOEI_L }))]),
  [T.tijm]: () => shape([{ ico: 1, s: [.42, .22, .42], t: [0, .12, 0], c: '#8b8c6c' }, { ico: 1, s: [.3, .12, .3], t: [.05, .28, .02], c: '#9B7FB4', m: M.BLOEI_L }]),
  [T.asfodel]: () => shape([{ ico: 1, s: [.28, .14, .28], t: [0, .1, 0], c: '#7d8a5a' }, { cyl: 1, seg: 3, s: [.02, .8, .02], t: [0, .45, 0], c: '#8a9468', m: M.STAM }, { ico: 1, s: [.07, .22, .07], t: [0, .85, 0], c: '#F2EEE4', m: M.BLOEI_L }]),
  [T.riet]: () => shape([...[[0, 0], [.25, .15], [-.2, .2], [.1, -.25], [-.25, -.1]].flatMap(([x, z], k) => [{ cyl: 1, seg: 3, rt: .5, s: [.04, 2.6 + k * .15, .04], t: [x, 1.3 + k * .07, z], c: '#9da06c', m: M.STAM }, { ico: 1, s: [.1, .32, .1], t: [x, 2.7 + k * .15, z], c: '#C2B395' }]), { ico: 1, s: [.55, .5, .55], t: [0, .45, 0], c: '#7f8c52' }]),
  [T.mastiek]: () => shape([{ ico: 1, det: 1, s: [1.25, .85, 1.15], t: [0, .8, 0], c: '#55623f' }, { ico: 1, s: [.8, .6, .8], t: [.7, .65, .35], c: '#5b6845' }]),
  [T.steeneik]: () => shape([trunk(1.5, .22, '#5a5048'), { ico: 1, det: 1, s: [2.1, 1.8, 2.1], t: [0, 3, 0], c: '#4b5739' }, { ico: 1, s: [1.3, 1.1, 1.3], t: [1.2, 2.6, .5], c: '#47533a' }]),
  [T.aleppoden]: () => shape([{ cyl: 1, rt: .75, seg: 5, s: [.18, 5.2, .18], t: [.2, 2.6, 0], rot: -.16, c: '#7a6656', m: M.STAM }, { ico: 1, s: [1.5, .7, 1.4], t: [.9, 5.3, 0], c: '#7d8c5f' }, { ico: 1, s: [1.1, .6, 1.1], t: [.1, 4.5, .6], c: '#76855a' }, { ico: 1, s: [.9, .5, .9], t: [1.4, 4.4, -.6], c: '#83916a' }]),
  [T.kapper]: () => shape([{ ico: 1, s: [.75, .3, .6], t: [0, .2, 0], c: '#6f8a5a' }, ...[0, 1, 2].map(k => ({ ico: 1, s: [.11, .08, .11], t: [Math.cos(k * 2.1) * .5, .45, Math.sin(k * 2.1) * .4], c: '#F1DDE6', m: M.BLOEI_Z }))]),
  [T.jeneverbes]: () => shape([trunk(.6, .12), { ico: 1, det: 1, s: [.9, 1.7, .9], t: [0, 1.9, 0], c: '#5c6a50' }]),
  [T.ferula]: () => shape([{ ico: 1, s: [.45, .22, .45], t: [0, .18, 0], c: '#8fa456' }, { cyl: 1, seg: 3, s: [.05, 2.4, .05], t: [0, 1.2, 0], c: '#9aa060', m: M.STAM }, { ico: 1, s: [.35, .1, .35], t: [0, 2.4, 0], c: '#d9b83a', m: M.BLOEI_L }]),
  [T.wegedoorn]: () => shape([{ ico: 1, s: [.8, .75, .8], t: [0, .75, 0], c: '#3f5232' }, { ico: 1, s: [.5, .45, .5], t: [.4, .55, .25], c: '#44582f' }]),
  [T.steenlinde]: () => shape([trunk(.8, .1, '#6a6258'), { ico: 1, s: [1.1, .95, 1.05], t: [0, 1.6, 0], c: '#4a5a3a' }, { ico: 1, s: [.7, .6, .7], t: [.55, 1.3, .3], c: '#506041' }]),
  [T.mirte]: () => shape([{ ico: 1, s: [.75, .7, .75], t: [0, .65, 0], c: '#4f6338' }, { ico: 1, s: [.45, .42, .45], t: [.45, .5, -.2], c: '#55693c' }]),
};
/* ---------- bomen die groeien zoals hun soort: stam(men), gesplitste takken, kruin uit klompen; drie varianten per soort ----------
   variant 0 is de oude boom (meer stammen, krommer, breder), 1 en 2 gewone exemplaren. Elke boom kiest zijn variant uit zijn plek. */
const VARIANTEN = 3;
function boomRng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
const tak = (a, b, r, c, tk = 1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || .01;
  return { cyl: 1, rt: .62, seg: tk ? 4 : 5, s: [r, L, r], rot: -Math.acos(Math.max(-1, Math.min(1, dy / L))) || -.001, ry: -Math.atan2(dz, dx), t: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], c, m: M.STAM, tak: tk }; };
const SOORT = {
  // vorm: 'tak' = stam die zich splitst in takken met klompen; 'zuil' = gestapelde klompen; 'laag' = horizontale schijven; 'struik' = klompen vanaf de grond
  olijf: { kleur: '#e6e0b8', dek: 0.12, vorm: 'tak', st: [1, 2], st0: [2, 3], h: [1.1, 1.6], r: .2, krom: .45, tk: [3, 5], tL: [.8, 1.4], hk: [.65, 1.15], kl: [.55, .8], plat: .62, sub: 2, top: .8, bark: ['#7a6a58', '#6f6253'], blad: ['#8F9A7A', '#97a283', '#8a957a', '#9aa38a'] },
  vijg: { vorm: 'tak', st: [2, 3], st0: [3, 4], h: [.7, 1.1], r: .15, krom: .5, tk: [4, 5], tL: [1, 1.5], hk: [.8, 1.2], kl: [.75, 1], plat: .72, sub: 2, top: 1.1, bark: ['#8a8476', '#938d7f'], blad: ['#7b8c55', '#74854f', '#82925b'] },
  cipres: { vorm: 'zuil', h: [7.5, 9.5], r: [.62, .82], n: 6, bark: ['#6b5a48'], blad: ['#434E3D', '#3f4a39', '#48533f'] },
  den: { vorm: 'tak', st: [1, 1], st0: [1, 1], h: [3.8, 4.8], r: .17, krom: .3, knik: 1, tk: [3, 4], tL: [.6, 1.2], hk: [.95, 1.35], kl: [.6, .85], plat: .45, sub: 2, top: .9, dood: 1, bark: ['#6e5a4a', '#75604e'], blad: ['#6a7856', '#72805d', '#647250'] },
  parasolden: { vorm: 'tak', st: [1, 1], st0: [1, 1], h: [6, 7.2], r: .21, krom: .14, tk: [3, 5], tL: [1.3, 2], hk: [.75, 1.05], kl: [1.1, 1.45], plat: .3, sub: 2, top: 1.3, topPlat: .32, bark: ['#6e5a4a', '#7a5f4b'], blad: ['#647350', '#6a7a55', '#5f6d4b'] },
  aleppoden: { vorm: 'tak', st: [1, 1], st0: [1, 2], h: [4.2, 5.2], r: .17, krom: .55, knik: 1, tk: [2, 4], tL: [.8, 1.4], hk: [.85, 1.3], kl: [.6, .95], plat: .5, sub: 1, top: .8, dood: 1, bark: ['#7a6656', '#806b5a'], blad: ['#7d8c5f', '#76855a', '#83916a'] },
  ceder: { vorm: 'laag', h: [5, 6], r: .3, lagen: [4, 5], bark: ['#5e4f44'], blad: ['#7F9488', '#76897d', '#7a8f83'] },
  taxus: { vorm: 'tak', st: [1, 2], st0: [2, 3], h: [.8, 1.1], r: .2, krom: .2, tk: [3, 4], tL: [.5, .8], hk: [.3, .6], kl: [.95, 1.2], plat: 1.3, sub: 2, top: 1.2, bark: ['#5c3f35'], blad: ['#3c4836', '#38432f', '#414d3a'] },
  eik: { vorm: 'tak', st: [1, 1], st0: [1, 2], h: [1, 1.4], r: .17, krom: .25, tk: [3, 4], tL: [.9, 1.3], hk: [.55, .95], kl: [.75, 1], plat: .82, sub: 2, top: 1, bark: ['#6b5a48', '#62574a'], blad: ['#6c7552', '#66704d', '#737c58'] },
  johannesbrood: { kleur: '#c8a050', dek: 0.1, vorm: 'tak', st: [1, 2], st0: [2, 3], h: [1.1, 1.4], r: .2, krom: .3, tk: [3, 5], tL: [1, 1.5], hk: [.7, 1.1], kl: [.8, 1.05], plat: .75, sub: 2, top: 1.1, bark: ['#6b5a48'], blad: ['#5d6b47', '#57653f', '#63724c'] },
  steeneik: { vorm: 'tak', st: [1, 1], st0: [1, 2], h: [1.3, 1.7], r: .2, krom: .3, tk: [3, 5], tL: [1, 1.4], hk: [.55, 1], kl: [.85, 1.1], plat: .8, sub: 2, top: 1.2, bark: ['#5a5048', '#544a42'], blad: ['#4b5739', '#47533a', '#505c3e'] },
  esdoorn: { vorm: 'tak', st: [1, 1], st0: [1, 1], h: [2.1, 2.6], r: .18, krom: .15, tk: [3, 4], tL: [1, 1.4], hk: [.45, .8], kl: [.85, 1.1], plat: .85, sub: 2, top: 1.2, m: M.BLAD_VAL, bark: ['#6b5a48'], blad: ['#8a9460', '#838d5a', '#909a66'] },
  plataan: { vorm: 'tak', st: [1, 1], st0: [1, 1], h: [3.4, 4.2], r: .34, krom: .12, tk: [3, 5], tL: [1.5, 2.2], hk: [.5, .9], kl: [1.2, 1.6], plat: .78, sub: 2, top: 1.7, m: M.BLAD_VAL, bark: ['#a39a86', '#b0a892'], blad: ['#7d8c5c', '#76855a', '#829160'] },
  populier: { vorm: 'zuil', h: [8, 10.5], r: [.9, 1.2], n: 6, stam: 1.5, m: M.BLAD_VAL, bark: ['#a8a290'], blad: ['#9aa86f', '#93a168', '#a0ae74'] },
  amandel: { kleur: '#f4e6ec', dek: 0.75, vorm: 'tak', st: [1, 1], st0: [1, 2], h: [.9, 1.2], r: .13, krom: .3, tk: [3, 5], tL: [.9, 1.3], hk: [.45, .85], kl: [.5, .7], plat: .7, sub: 1, top: 0, m: M.BLAD_VAL, bloei: ['#EFE0E2', M.BLOEI_L, 4], bark: ['#5a4c44'], blad: ['#8d9a6c', '#879465'] },
  tamarisk: { kleur: '#e8b2c6', dek: 0.6, vorm: 'tak', st: [1, 2], st0: [2, 3], h: [.7, 1], r: .09, krom: .5, tk: [3, 4], tL: [.7, 1.1], hk: [.5, .9], kl: [.55, .75], plat: .8, sub: 1, top: .6, bloei: ['#c9b2ad', M.BLOEI_L, 3], bark: ['#6b5a48'], blad: ['#9a9a86', '#a1a08c'] },
  jeneverbes: { vorm: 'tak', st: [1, 2], st0: [2, 2], h: [.5, .8], r: .11, krom: .6, knik: 1, tk: [2, 3], tL: [.4, .7], hk: [.2, .5], kl: [.5, .65], plat: 1.5, sub: 1, top: .7, bark: ['#6b5a48'], blad: ['#5c6a50', '#56644a'] },
  struik: { vorm: 'struik', n: [3, 5], kl: [.5, .8], plat: .7, blad: ['#6f7656', '#666e50', '#737a5a'] },
  mastiek: { vorm: 'struik', n: [3, 5], kl: [.6, .95], plat: .7, blad: ['#55623f', '#5b6845', '#506039'] },
  oleander: { kleur: '#e48aa8', dek: 0.4, vorm: 'struik', n: [3, 5], kl: [.5, .7], plat: 1.1, hoog: .9, bloei: ['#E3B2B5', M.BLOEI_Z, 6], blad: ['#5f6e4a', '#5a6946'] },
  granaat: { kleur: '#d8402a', dek: 0.2, vorm: 'struik', n: [3, 4], kl: [.55, .75], plat: 1, hoog: 1.1, stammetjes: 1, bloei: ['#C8553F', M.BLOEI_Z, 5, .18], blad: ['#6e7d4c', '#687746'] },
  // matorral en garrigue: reuzenvenkel (Ferula communis), wegedoorn (Rhamnus alaternus), steenlinde (Phillyrea latifolia), mirte (Myrtus communis)
  ferula: { kleur: '#e8c83a', dek: 0.35, vorm: 'ferula', blad: ['#8fa456', '#97ab5c', '#86994f'] },
  wegedoorn: { vorm: 'tak', st: [2, 3], st0: [3, 4], h: [.35, .6], r: .06, krom: .5, tk: [2, 3], tL: [.35, .6], hk: [.4, .9], kl: [.38, .52], plat: .9, sub: 2, top: .5, bark: ['#5a4a3e'], blad: ['#3f5232', '#44582f', '#3b4c30'] },
  steenlinde: { vorm: 'tak', st: [1, 3], st0: [2, 4], h: [.6, 1.1], r: .09, krom: .4, tk: [3, 4], tL: [.6, 1], hk: [.5, 1], kl: [.55, .75], plat: .85, sub: 2, top: .75, bark: ['#6a6258', '#5e574e'], blad: ['#4a5a3a', '#506041', '#46553a'] },
  mirte: { kleur: '#f4f2ea', dek: 0.3, vorm: 'struik', n: [4, 6], kl: [.38, .5], plat: 1.1, hoog: .75, stammetjes: 1, bloei: ['#f4efe4', M.BLOEI_L, 7, .07], blad: ['#4f6338', '#55693c', '#4a5c35'] },
  kussen: { kleur: '#d0a8a8', dek: 0.12, vorm: 'kussen', blad: ['#A4A07E', '#9c9876', '#aaa684'], bloei: '#E9C9CF' },
  tijm: { kleur: '#b07ab8', dek: 0.55, vorm: 'mat', blad: ['#8b8c6c', '#83846a', '#92937a'], bloei: '#9B7FB4' },
  asfodel: { vorm: 'asfodel', blad: ['#7d8a5a', '#768352'] },
  riet: { kleur: '#c8b090', dek: 0.35, vorm: 'riet', blad: ['#9da06c', '#a5a876', '#93965f'] },
  kapper: { kleur: '#f4f0f0', dek: 0.15, vorm: 'kapper', blad: ['#6f8a5a', '#698452'] },
  wijnrank: { vorm: 'rank', blad: ['#7b8a4f', '#748349'] },
  brem: { kleur: '#f2cc2a', dek: 0.75, vorm: 'struik', n: [4, 6], kl: [.35, .45], plat: 1.8, hoog: .7, bloei: ['#E8C53A', M.BLOEI_L, 7, .2], blad: ['#6c7842', '#667240'] },
};
function groeiBoom(soort, v) {
  const S = SOORT[soort], R = boomRng(TREES.indexOf(soort) * 97 + v * 13 + 5), rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length) % a.length];
  const oud = v === 0, P = [], bark = pick(S.bark || ['#6b5a48']), m = S.m ?? M.LOOF, eind = [];
  const klomp = (p, r, plat, c, det = S.det || 0) => { const sx = r * rr(.85, 1.15), sz = r * rr(.85, 1.15); P.push({ ico: 1, det, s: [sx, r * plat * rr(.85, 1.15), sz], t: p, c, m, klomp: 1 }); eind.push([p, r]); };
  if (S.vorm === 'tak') {
    const nS = Math.round(rr(...(oud ? S.st0 : S.st))), krom = S.krom * (oud ? 1.4 : 1);
    for (let k = 0; k < nS; k++) {
      const a0 = R() * 6.28, off = nS > 1 ? rr(.08, .22) : 0, b = [Math.cos(a0) * off, 0, Math.sin(a0) * off];
      const h = rr(...S.h) * (oud ? 1.08 : 1) * (nS > 1 ? rr(.75, 1) : 1), la = nS > 1 ? a0 + rr(-.4, .4) : R() * 6.28, lt = krom * rr(.3, 1) * (nS > 1 ? 1.4 : 1);
      let top = [b[0] + Math.cos(la) * Math.sin(lt) * h, h * Math.cos(lt * .6), b[2] + Math.sin(la) * Math.sin(lt) * h];
      const rs = S.r * (oud ? 1.35 : 1) / Math.sqrt(nS) * 1.15;
      if (S.knik) { const mid = [(b[0] + top[0]) / 2 + rr(-.25, .25) * h * .25, h * .5, (b[2] + top[2]) / 2 + rr(-.25, .25) * h * .25]; P.push({ ...tak(b, mid, rs, bark, 0) }); P.push({ ...tak(mid, top, rs * .8, bark, 0) }); }
      else P.push({ ...tak(b, top, rs, bark, 0) });
      const nT = Math.max(1, Math.round(rr(...S.tk) / (nS > 1 ? 1.5 : 1)));
      for (let j = 0; j < nT; j++) {
        const az = (j / nT) * 6.28 + rr(-.4, .4) + la * .3, hk = rr(...S.hk), L = rr(...S.tL) * (oud ? 1.15 : 1);
        const e = [top[0] + Math.cos(az) * Math.sin(hk) * L, top[1] + Math.cos(hk) * L, top[2] + Math.sin(az) * Math.sin(hk) * L];
        P.push(tak(top, e, rs * .55, bark));
        const r0 = rr(...S.kl) * (oud ? 1.1 : 1), c = pick(S.blad); klomp(e, r0, S.plat, c);
        for (let q = 1; q < S.sub; q++) { const a2 = az + rr(-1.4, 1.4), d2 = r0 * rr(.5, .8); klomp([e[0] + Math.cos(a2) * d2, e[1] + rr(-.25, .3) * r0, e[2] + Math.sin(a2) * d2], r0 * rr(.55, .75), S.plat, pick(S.blad)); }
      }
      if (S.top && k === 0) klomp([top[0], top[1] + S.top * .55, top[2]], S.top * rr(.85, 1.1), S.topPlat || S.plat, pick(S.blad));
      if (S.dood && R() < .7) { const az = R() * 6.28, y = h * rr(.35, .6); P.push(tak([b[0], y, b[2]], [b[0] + Math.cos(az) * .7, y + .25, b[2] + Math.sin(az) * .7], rs * .35, '#6a5d52')); }   // dode zijtak: dennen snoeien zichzelf
    }
  } else if (S.vorm === 'zuil') {
    const H = rr(...S.h) * (oud ? 1.1 : 1), r = rr(...S.r) * (oud ? 1.12 : 1), st = S.stam || .8, n = S.n;
    P.push(tak([0, 0, 0], [rr(-.05, .05), st + .2, rr(-.05, .05)], .13 * (oud ? 1.4 : 1), bark, 0));
    const sx = rr(-.15, .15), sz = rr(-.15, .15);
    for (let k = 0; k < n; k++) { const f = k / (n - 1), y = st + (H - st) * (.08 + f * .84), rk = r * (1 - f * .72) * (k === 0 ? .85 : 1) * rr(.9, 1.1), hk = (H - st) / n * 1.45;
      P.push({ ico: 1, det: 0, s: [rk, hk, rk * rr(.85, 1.1)], t: [sx * f * f + rr(-.06, .06), y, sz * f * f + rr(-.06, .06)], c: pick(S.blad), m, klomp: 1 }); }
    P.push({ ico: 1, s: [r * .22, .5, r * .22], t: [sx, H + .1, sz], c: pick(S.blad), m, klomp: 1 });
  } else if (S.vorm === 'laag') {
    const H = rr(...S.h), nl = Math.round(rr(...S.lagen)) + (oud ? 1 : 0);
    P.push(tak([0, 0, 0], [rr(-.1, .1), H + 2, rr(-.1, .1)], S.r * (oud ? 1.3 : 1), bark, 0));
    for (let k = 0; k < nl; k++) { const f = k / Math.max(1, nl - 1), y = H * .6 + f * (H * .5 + 1.4), rk = (3.6 - f * 2.2) * rr(.85, 1.1) * (oud ? 1.15 : 1), a = R() * 6.28, o = rr(.2, .9) * (1 - f * .5);
      P.push({ cyl: 1, rt: rr(.85, .95), seg: 7, s: [rk, rr(.4, .6), rk * rr(.8, .95)], t: [Math.cos(a) * o, y, Math.sin(a) * o], c: pick(S.blad), m, klomp: 1 }); }
  } else if (S.vorm === 'ferula') {   // reuzenvenkel: een pol fijn, veerachtig blad en (vanaf een paar jaar) een stengel van 2-3 m met gele schermen
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28 + rr(-.3, .3), d = rr(.12, .35); P.push({ ico: 1, s: [.26, .14, .26], t: [Math.cos(a) * d, .16, Math.sin(a) * d], c: pick(S.blad), m }); }
    if (v !== 2) { const h = rr(2, 2.8), top = [rr(-.1, .1), h, rr(-.1, .1)]; P.push({ ...tak([0, 0, 0], top, .05, '#9aa060', 0), seg: 4, rt: .5 });
      for (let k = 0; k < 5; k++) { const a = k * 1.26 + rr(-.2, .2), d = k ? rr(.2, .38) : 0, y = h - (k ? rr(.15, .5) : -.05); P.push({ ...tak([top[0] * y / h, y - .3, top[2] * y / h], [top[0] + Math.cos(a) * d, y, top[2] + Math.sin(a) * d], .015, '#9aa060'), seg: 3 });
        P.push({ ico: 1, s: [.2, .05, .2], t: [top[0] + Math.cos(a) * d, y + .03, top[2] + Math.sin(a) * d], c: '#d9b83a', m: M.BLOEI_L }); } }
  } else if (S.vorm === 'kussen') {   // doornig kussen: dicht opeen, plat bol, bloempjes erop
    const n = 5 + Math.floor(R() * 3) + (oud ? 2 : 0), r = .55 * (oud ? 1.2 : 1);
    for (let k = 0; k < n; k++) { const a = k / n * 6.28 + rr(-.3, .3), d = k ? r * rr(.35, .6) : 0, rk = r * (k ? rr(.45, .6) : .7);
      P.push({ ico: 1, s: [rk, rk * .55, rk], t: [Math.cos(a) * d, rk * .4, Math.sin(a) * d], c: pick(S.blad), m, klomp: 1 }); }
    for (let k = 0; k < 5; k++) { const a = R() * 6.28, d = r * rr(0, .55); P.push({ ico: 1, s: [.07, .05, .07], t: [Math.cos(a) * d, .3 + (.55 - d) * .2, Math.sin(a) * d], c: S.bloei, m: M.BLOEI_L }); }
  } else if (S.vorm === 'mat') {   // tijm en andere kruiden: lage mat uit kleine pollen, bloei bovenop
    const n = 5 + Math.floor(R() * 4);
    for (let k = 0; k < n; k++) { const a = R() * 6.28, d = rr(0, .38), rk = rr(.14, .22); P.push({ ico: 1, s: [rk, rk * .6, rk], t: [Math.cos(a) * d, rk * .45, Math.sin(a) * d], c: pick(S.blad), m });
      if (R() < .7) P.push({ ico: 1, s: [rk * .55, rk * .35, rk * .55], t: [Math.cos(a) * d, rk * .9, Math.sin(a) * d], c: S.bloei, m: M.BLOEI_L }); }
  } else if (S.vorm === 'asfodel') {   // rozet van smalle bladeren, één tot drie stengels met een witte aar
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28 + rr(-.2, .2), L = rr(.35, .55); P.push({ ...tak([0, .02, 0], [Math.cos(a) * L, rr(.12, .3), Math.sin(a) * L], .035, pick(S.blad)), m, tak: 0, seg: 3, rt: .3 }); }
    const ns = 1 + Math.floor(R() * 3);
    for (let k = 0; k < ns; k++) { const a = R() * 6.28, h = rr(.7, 1.05), top = [Math.cos(a) * .12, h, Math.sin(a) * .12];
      P.push({ ...tak([0, 0, 0], top, .02, '#8a9468', 0), seg: 3 });
      for (let j = 0; j < 5; j++) P.push({ ico: 1, s: [.045, .05, .045], t: [top[0] * (1 - j * .05), h - .05 - j * .07, top[2] * (1 - j * .05)], c: j < 2 ? '#e8e0cf' : '#F2EEE4', m: M.BLOEI_L }); }
  } else if (S.vorm === 'riet') {   // pol riet: veel halmen, elk eigen hoogte en helling, pluimen bovenaan
    const n = 9 + Math.floor(R() * 5);
    for (let k = 0; k < n; k++) { const a = R() * 6.28, d = rr(0, .35), h = rr(2, 3.1), lt = rr(0, .2), b = [Math.cos(a) * d, 0, Math.sin(a) * d], top = [b[0] + Math.cos(a) * h * lt, h, b[2] + Math.sin(a) * h * lt];
      P.push({ ...tak(b, top, .025, pick(S.blad), 0), seg: 3, rt: .5 });
      if (R() < .75) P.push({ ico: 1, s: [.08, .3, .08], t: [top[0] + Math.cos(a) * .06, h + .12, top[2] + Math.sin(a) * .06], c: R() < .5 ? '#C2B395' : '#b5a47f', m: M.BLOEI_L }); }
    P.push({ ico: 1, s: [.5, .4, .5], t: [0, .3, 0], c: pick(S.blad), m });
  } else if (S.vorm === 'kapper') {   // kapper: hangt en kruipt over rotsen, ranken liggen uitgewaaierd, witte bloemen met paarse meeldraden
    const n = 4 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) { const a = k / n * 6.28 + rr(-.3, .3), L = rr(.45, .8); for (let j = 0; j < 3; j++) { const d = L * (j + 1) / 3;
      P.push({ ico: 1, s: [.2 - j * .03, .12, .2 - j * .03], t: [Math.cos(a) * d, .12 - j * .02, Math.sin(a) * d], c: pick(S.blad), m }); }
      if (R() < .8) { const d = L * rr(.5, 1); P.push({ ico: 1, s: [.1, .05, .1], t: [Math.cos(a) * d, .24, Math.sin(a) * d], c: '#F1DDE6', m: M.BLOEI_Z }); P.push({ ico: 1, s: [.04, .06, .04], t: [Math.cos(a) * d, .29, Math.sin(a) * d], c: '#9a5a9a', m: M.BLOEI_Z }); } }
  } else if (S.vorm === 'rank') {   // wijnstok: kronkelige stam, enkele bladklompen, trossen
    const mid = [rr(-.1, .1), .55, rr(-.1, .1)], top = [rr(-.12, .12), 1, rr(-.12, .12)];
    P.push({ ...tak([0, 0, 0], mid, .07, '#6b5440', 0) }, { ...tak(mid, top, .055, '#6b5440', 0) });
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + rr(-.4, .4); P.push({ ico: 1, s: [.32, .26, .3], t: [top[0] + Math.cos(a) * .25, 1.02 + rr(-.08, .1), top[2] + Math.sin(a) * .25], c: pick(S.blad), m: M.BLAD_VAL, klomp: 1 }); }
    for (let k = 0; k < 2; k++) { const a = R() * 6.28; P.push({ ico: 1, s: [.07, .13, .07], t: [top[0] + Math.cos(a) * .3, .8, top[2] + Math.sin(a) * .3], c: '#5a3a5a', m: M.BLOEI_Z }); }
  } else {   // struik: klompen rond de voet, de grootste in het midden
    const n = Math.round(rr(...S.n)) + (oud ? 1 : 0), hoog = S.hoog || .55;
    for (let k = 0; k < n; k++) { const a = k / n * 6.28 + rr(-.5, .5), d = k ? rr(.35, .75) : 0, r0 = rr(...S.kl) * (k ? .85 : 1.15);
      const p = [Math.cos(a) * d, hoog * (k ? rr(.6, 1) : 1.1) * Math.max(.5, r0 * S.plat), Math.sin(a) * d];
      if (S.stammetjes) P.push(tak([p[0] * .3, 0, p[2] * .3], p, .05, '#6b5440'));
      klomp(p, r0, S.plat, pick(S.blad)); }
  }
  if (Array.isArray(S.bloei)) { const [c, bm, nB, sz] = S.bloei; for (let k = 0; k < nB + (oud ? 2 : 0); k++) { const [p, r] = eind[Math.floor(R() * eind.length) % eind.length], a = R() * 6.28, b = rr(-.2, .9);
    P.push({ ico: 1, s: [sz || r * .45, (sz || r * .45) * .8, sz || r * .45], t: [p[0] + Math.cos(a) * r * .8 * Math.cos(b), p[1] + r * .5 * Math.sin(b) * S.plat + .1, p[2] + Math.sin(a) * r * .8 * Math.cos(b)], c, m: bm }); } }
  // kleine onderdelen (bloempjes, pollen, pluimen) als achtvlak: op die maat even rond, een derde van de driehoeken
  for (const p of P) if (p.ico && Math.max(...p.s) < .24) { delete p.ico; p.oct = 1; }
  return P;
}
const BOOM_VORM = new Map();
export function boomVorm(type, v = 1) {
  const naam = TREES[type]; if (!SOORT[naam]) return null; const k = type * 8 + v;
  if (!BOOM_VORM.has(k)) BOOM_VORM.set(k, groeiBoom(naam, v)); return BOOM_VORM.get(k);
}
// verdord (1): ijl, bruin blad, donkere stam; skelet (2): geen blad meer, de stam en takken zilvergrijs gebleekt door zon en wind
export function verdor(parts, d) {
  if (!d) return parts;
  const stam = p => p.m === M.STAM || (p.cyl && !p.ico && !p.oct), heeftStam = parts.some(stam), bruin = ['#8b7a55', '#7a6748', '#9b8b63'];
  return parts.flatMap((p, k) => {
    if (stam(p)) return [{ ...p, c: d === 2 ? '#a7a095' : '#6b5846', m: M.STAM }];
    if (!heeftStam) return [{ ...p, s: p.s.map(v => v * .8), c: d === 2 ? '#a49a86' : bruin[k % 3] }];   // kussen of kruid: verdroogd tot een grijsbruine pol
    if (d === 2 || k % 2) return [];
    return [{ ...p, s: p.s.map(v => v * .72), c: bruin[k % 3] }];
  });
}
/* plantenkalender: per soort wanneer ze bloeit, blad krijgt, jong blad toont en verkleurt. Maand 0 = begin januari, kommagetallen
   lopen door (4,5 = half mei). Elke kromme is een rij [maand, waarde] die over de jaarwisseling terugloopt naar het begin.
   Bronnen: algemene kennis van mediterrane fenologie (amandel bloeit feb, asfodel van winter tot april, johannesbrood in de herfst,
   oleander de hele zomer, platanen en populieren verkleuren op verschillende momenten). Soorten zonder regel volgen het seizoen. */
const FENO = {
  amandel: { bloei: [[.3, 0], [1, 1], [1.8, 1], [2.6, 0]], blad: [[1.6, 0], [2.4, 1], [10.4, 1], [11.2, 0]], val: [[9.3, 0], [10.2, 1], [11.5, 1], [12.2, 0]] },
  vijg: { blad: [[2.8, 0], [3.6, 1], [10.6, 1], [11.4, 0]], val: [[9.8, 0], [10.6, 1], [11.4, 1], [11.9, 0]] },
  plataan: { blad: [[2.8, 0], [3.6, 1], [11.4, 1], [12.3, 0]], val: [[9.8, 0], [10.6, 1], [12.3, 1], [12.8, 0]], jong: [[3.4, 0], [4, 1], [4.8, 1], [5.5, 0]] },
  populier: { blad: [[2.4, 0], [3, 1], [10.2, 1], [10.9, 0]], val: [[9.2, 0], [9.6, 1], [10.9, 1], [11.4, 0]], jong: [[2.8, 0], [3.3, 1], [4, 1], [4.6, 0]] },
  esdoorn: { blad: [[2.8, 0], [3.4, 1], [10, 1], [10.8, 0]], val: [[8.9, 0], [9.5, 1], [10.8, 1], [11.3, 0]] },
  wijnrank: { blad: [[3, 0], [3.8, 1], [10.6, 1], [11.2, 0]], val: [[9.4, 0], [10.2, 1], [11.2, 1], [11.7, 0]] },
  granaat: { bloei: [[4.3, 0], [5, 1], [6.5, 1], [7.3, 0]], blad: [[2.6, 0], [3.3, 1], [10.4, 1], [11.2, 0]], val: [[9.6, 0], [10.3, 1], [11.2, 1], [11.7, 0]] },
  eik: { blad: [[0, 1], [6, 1]], val: [[9.6, 0], [10.6, 1], [14.6, 1], [15.4, 0]], jong: [[3.2, 0], [3.8, 1], [4.6, 1], [5.2, 0]] },   // houdt zijn bruine blad tot de nieuwe knoppen openen
  olijf: { bloei: [[4.2, 0], [4.7, 1], [5.1, 1], [5.5, 0]], jong: [[3.5, 0], [4.2, 1], [5.2, 1], [6, 0]] },
  oleander: { bloei: [[4.5, 0], [5.2, 1], [8.5, 1], [9.5, 0]] },
  tamarisk: { bloei: [[2.5, 0], [3.2, 1], [4.2, 1], [4.8, 0]] },
  brem: { bloei: [[2.7, 0], [3.3, 1], [4.2, 1], [4.8, 0]] },
  tijm: { bloei: [[3, 0], [3.6, 1], [5, 1], [5.5, 0]] },
  asfodel: { bloei: [[1, 0], [1.8, 1], [3.6, 1], [4.3, 0]] },   // winterbloeier
  ferula: { bloei: [[2.6, 0], [3.2, 1], [4, 1], [4.6, 0]] },
  kapper: { bloei: [[4.5, 0], [5.2, 1], [7.6, 1], [8.3, 0]] },
  kussen: { bloei: [[2.3, 0], [2.8, 1], [3.7, 1], [4.2, 0]] },
  mirte: { bloei: [[5, 0], [5.6, 1], [6.7, 1], [7.2, 0]], jong: [[3.6, 0], [4.2, .7], [5, .7], [5.6, 0]] },
  johannesbrood: { bloei: [[8.5, 0], [9.2, 1], [10.2, 1], [10.8, 0]], jong: [[3.6, 0], [4.2, .7], [5, .7], [5.6, 0]] },   // bloeit in de herfst
  riet: { bloei: [[7.2, 0], [8, 1], [11.5, 1], [12.5, 0]] },   // pluimen van zomer tot in de winter
  den: { jong: [[3.3, 0], [3.9, 1], [4.8, 1], [5.5, 0]] }, aleppoden: { jong: [[3.3, 0], [3.9, 1], [4.8, 1], [5.5, 0]] }, parasolden: { jong: [[3.5, 0], [4.1, 1], [5, 1], [5.7, 0]] },
  steeneik: { jong: [[3.8, 0], [4.4, 1], [5.4, 1], [6, 0]] }, mastiek: { jong: [[3.6, 0], [4.2, .7], [5, .7], [5.6, 0]] }, steenlinde: { jong: [[3.4, 0], [4, .8], [4.8, .8], [5.4, 0]] },
};
/* bodembloei per maand (0 = begin januari), dezelfde volgorde als BK/BMAX in de shader. Bron: veldgidsen en reisverslagen over Kreta
   en de Egeïsche phrygana (zie BRONNEN.md 'Bloei'); de data zijn bij benadering. Oxalis (geel tapijt in olijfgaarden) bewust niet:
   die kwam pas in de 19e eeuw uit Zuid-Afrika. */
const BODEM = [
  ['anemoon', [[.8, 0], [1.6, 1], [2.8, 1], [3.5, 0]]],        // Anemone coronaria: rood, paars, wit; olijfgaarden en hellingen
  ['ganzenbloem', [[2.3, 0], [3.2, 1], [4.4, 1], [5.1, 0]]],   // Glebionis coronaria: geel (en bleek) tapijt op akkerranden en braak
  ['klaproos', [[3, 0], [3.7, 1], [4.6, 1], [5.2, 0]]],        // Papaver rhoeas: rood, in braak en langs akkers
  ['lupine', [[2.2, 0], [2.9, 1], [3.7, 1], [4.3, 0]]],        // Lupinus pilosus: paarsblauw, stenige velden
  ['kamille', [[2.5, 0], [3.2, 1], [4.5, 1], [5.2, 0]]],       // Anthemis: wit, weides
  ['cistus', [[3, 0], [3.6, 1], [4.8, 1], [5.5, 0]]],          // Cistus creticus / salviifolius: roze en wit in de phrygana
  ['zeeui', [[7.5, 0], [8, 1], [8.9, 1], [9.5, 0]]],           // Drimia maritima: witte aren eind zomer, op droge grond
  ['herfstbol', [[9.2, 0], [9.8, 1], [11, 1], [11.8, 0]]],     // krokus, cyclaam, sternbergia na de eerste regen
];
const frJ = x => x - Math.floor(x);
function h21J(x, y) { let px = frJ(x * 123.34), py = frJ(y * 456.21); const d = px * (px + 45.32) + py * (py + 45.32); px += d; py += d; return frJ(px * py); }
function vnJ(x, y) { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = h21J(ix, iy), b = h21J(ix + 1, iy), c = h21J(ix, iy + 1), d = h21J(ix + 1, iy + 1); return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy; }
const BK_J = ['#c71a1f', '#f2cc2e', '#db2e14', '#6b5cb8', '#f2f0e0', '#db8cb3', '#f0eee0', '#b88ccc'];
/* welke bodembloeier staat op (x, z)? zelfde rekenwerk als de shader, zodat losse bloemen in dezelfde vlekken staan als de waas.
   habitat: 0 grasland, 1 phrygana, 2 braak. → { soort, dicht, kleur } */
export function bloeiSoortOp(x, z, habitat = 0) {
  const wx = x * .016 + vnJ(x * .05, z * .05) * .8, wz = z * .016 + vnJ(z * .05 + 3, x * .05 + 3) * .8;
  const sel = Math.min(.999, Math.max(0, (vnJ(wx + 21, wz + 21) - .2) * 1.65));
  const sp = habitat === 2 ? [2, 1, 4][Math.floor(sel * 3)] : [1, 4, 2, 0, 3, 5, 7, 6][Math.floor(sel * 8)], hm = habitat === 2 ? 1 : (habitat === 1 ? [.6, .35, .3, .7, .4, 1, 1, 1] : [1, 1, 1, 1, 1, .15, .4, 1])[sp];
  const dicht = Math.min(1, Math.max(0, (vnJ(x * .07 + sp * 13, z * .07 + sp * 13) - .25) / .37));
  const vr = vnJ(x * .05 + 31, z * .05 + 31);
  let kleur = BK_J[sp];
  if (sp === 0) kleur = vr < .45 ? kleur : vr < .7 ? '#733899' : '#ede6eb'; if (sp === 1 && vr > .6) kleur = '#f2ebb8'; if (sp === 5 && vr > .55) kleur = '#f0ebe0'; if (sp === 7 && vr > .6) kleur = '#f2d133';
  return { soort: sp, dicht: dicht * hm, kleur };
}
export function bodemBloei(m) { return BODEM.map(([, P]) => kromme(P, m)); }
export function kromme(P, m) {   // lineair tussen de punten, rond het jaar
  const a = P[0][0]; let x = ((m - a) % 12 + 12) % 12 + a;
  for (let k = 0; k < P.length; k++) { const p = P[k], q = P[k + 1] || [P[0][0] + 12, P[0][1]]; if (x >= p[0] && x <= q[0]) return q[0] > p[0] ? p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]) : p[1]; }
  return P[0][1];
}
export function fenoWaarden(soort, m, g = {}) {   // { bloei, val, kaal, jong } voor een soort in maand m; g = de seizoenswaarden als terugval
  const f = FENO[soort] || {};
  return { bloeiL: f.bloei ? kromme(f.bloei, m) : g.bloomL ?? 0, bloeiZ: f.bloei ? kromme(f.bloei, m) : g.bloomZ ?? 0, val: f.val ? kromme(f.val, m) : g.fall ?? 0,
    kaal: f.blad ? 1 - kromme(f.blad, m) : g.bare ?? 0, jong: f.jong ? kromme(f.jong, m) : 0 };
}
export { FENO };
let FENO_NU = null;   // laatste maand en seizoenswaarden: nieuw gebouwde bomen nemen ze meteen over
export function fenologie(meshes, m, g, ovr) {
  if (m != null) FENO_NU = { m, g }; if (!FENO_NU || !meshes) return;
  const memo = {};
  for (const me of meshes) { const u = me.userData.feno; if (!u) continue; const s = me.userData.type;
    const v = memo[s] || (memo[s] = fenoWaarden(s, FENO_NU.m, FENO_NU.g));
    const doel = { uBloomL: ovr?.bloeiL ?? v.bloeiL, uBloomZ: ovr?.bloeiL ?? v.bloeiZ, uFall: ovr?.herfst ?? v.val, uBare: ovr?.kaal ?? v.kaal, uJong: v.jong };
    // geen sprongen: de waarden schuiven traag naar hun doel (fenoStap); alleen de eerste keer en bij proefschuiven meteen
    const meteen = ovr || !u._doel; u._doel = doel; if (meteen) for (const k in doel) u[k].value = doel[k]; }
}
export function fenoStap(meshes, dt) {   // per beeld: elke kleur schuift met een tijdconstante van ~6 s naar haar doel (een speldag duurt ~4 s)
  if (!meshes) return; const f = 1 - Math.exp(-Math.min(dt, .2) / 6);
  for (const me of meshes) { const u = me.userData.feno; if (!u?._doel || u._tik === FENO_TIK) continue; u._tik = FENO_TIK; for (const k in u._doel) u[k].value += (u._doel[k] - u[k].value) * f; }
  FENO_TIK++;
}
let FENO_TIK = 0;
const DETAIL = { f: 1 };   // 1 = volle vorm tot de gewone afstand; op gsm kleiner
export function zetBoomDetail(f) { DETAIL.f = f; }
const LOD_D = 150;
export function buildTrees(w, terr) {
  // twee detailniveaus per soort: dichtbij de volle vorm, veraf één bol per kruin. Wissel gebeurt ver genoeg (LOD_D) dat je het niet ziet,
  // en alleen als de camera een stuk verschoven is. Wat veraf staat, kost zo een kwart tot een tiende van de driehoeken.
  const groups = new Map();
  // variant: oude of uitzonderlijk grote bomen groeien als variant 0 (knoestig, meer stammen), de rest kiest 1 of 2 uit zijn plek
  const EEN = new Set([T.kussen, T.tijm, T.asfodel, T.kapper, T.wijnrank, T.ferula, T.struik, T.brem, T.mirte, T.wegedoorn, T.mastiek, T.riet]);   // kleine soorten: één vorm (het verschil zit in maat, stand en kleur)
  const variant = t => { if (!SOORT[TREES[t.type]] || EEN.has(t.type)) return 1; if (t.old || t.hak || t.s > 1.32) return 0; const h = Math.sin(t.x * 7.13 + t.z * 3.71) * 9631.7; return 1 + ((h - Math.floor(h)) < .5 ? 0 : 1); };
  for (const t of w.trees) { const key = t.type * 32 + (t.dood || 0) * 8 + variant(t); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(t); }
  const meshes = [], sets = [], REF = new Map();
  for (const [key, list] of groups) {
    const type = key >> 5, dd = (key >> 3) & 3, small = [T.kussen, T.wijnrank, T.struik, T.tijm, T.asfodel, T.kapper, T.ferula].includes(type);
    const parts = verdor(boomVorm(type, key & 7) || TREE_SHAPES[type]().userData.parts, dd);
    const gHi = shape(parts), gLo = small ? shapeLo(verdor(TREE_SHAPES[type]().userData.parts, dd)) : shapeLo(parts);   // kleine planten veraf: de eenvoudige oude vorm (ze vervagen daar toch)
    const fade = [T.kussen, T.wijnrank, T.tijm, T.asfodel].includes(type) ? [140, 260] : [T.struik, T.brem, T.kapper, T.riet, T.mastiek, T.mirte, T.wegedoorn, T.ferula].includes(type) ? [260, 420] : null;
    const F0 = FENO[TREES[type]] || {}, feno = { uBloomL: { value: 0 }, uBloomZ: { value: 0 }, uFall: { value: 0 }, uBare: { value: 0 }, uJong: { value: 0 }, uBloeiKl: { value: new THREE.Color(F0.kleur || '#ffffff') }, uBloeiDek: { value: F0.dek || 0 } };   // plantenkalender: elke soort eigen bloei, bladval en jong blad
    const mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { tree: true, instGen: true, fade, eigen: feno }); mat.userData.feno = feno;
    const n = list.length, M16 = new Float32Array(n * 16), COL = new Float32Array(n * 3), IGR = new Float32Array(n * 2), POS = new Float32Array(n * 2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach((t, k) => {
      const y = terrainY(w, terr, t.x, t.z) - .1;
      e.set(t.lean, t.rot, t.lean * .5); q.setFromEuler(e);
      const sc = t.s * (t.old ? 1.2 : 1);
      // elk exemplaar eigen verhoudingen (breder of slanker, hoger of gedrongen) en een eigen tint groen
      const hA = Math.sin(t.x * 12.9898 + t.z * 78.233) * 43758.5453, u1 = hA - Math.floor(hA), hB = Math.sin(t.x * 39.346 + t.z * 11.135) * 24634.6345, u2 = hB - Math.floor(hB);
      const br = (.86 + u1 * .28) * (t.wind ? 1.25 : 1), ho = (.88 + u2 * .26) * (t.browse ? 1.1 : 1) * (t.wind ? .58 : 1);   // aan de kust drukken wind en zout het struikgewas plat tot plooien
      m4.compose(new THREE.Vector3(t.x, y, t.z), q, new THREE.Vector3(sc * br, sc * ho, sc * (br * .9 + u2 * .2))); m4.toArray(M16, k * 16);
      const v = .86 + t.var * .26, gl = (u1 - .5) * .1; COL.set([v * (1 + gl), v * (.97 + t.var * .05), v * (.96 - gl * .8)], k * 3);
      IGR[k * 2] = t.gen || 0; IGR[k * 2 + 1] = 99; POS[k * 2] = t.x; POS[k * 2 + 1] = t.z;
    });
    const mk = g => { const m = new THREE.InstancedMesh(g, mat, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); const ig = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); ig.setUsage(THREE.DynamicDrawUsage); g.setAttribute('igr', ig); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = !small && !(fade && DETAIL.f < 1); m.receiveShadow = true; m.frustumCulled = false; m.userData.type = TREES[type]; m.count = 0; return m; };
    const hi = mk(gHi), lo = mk(gLo);
    hi.userData.feno = lo.userData.feno = feno;
    // tot waar de volle vorm, en waar niets meer: kleine planten zie je veraf toch niet (ze vervagen vanaf fade[0])
    const hiD = small ? 55 : fade ? 95 : LOD_D, uitD = fade ? fade[1] + 10 : 1e9;
    meshes.push(hi, lo); const S = { hi, lo, n, M16, COL, IGR, POS, small, gHi, mat, list, hiD, uitD }; sets.push(S);
    list.forEach((t, k) => { REF.set(t, [S, k]); });
  }
  let last = null, lastF = null;
  const update = (camOf, force) => {
    // camOf: de camera (dan ook alleen wat in beeld kan komen) of enkel een positie (dan alles)
    const kam = camOf.isCamera ? camOf : null, cam = kam ? kam.position : camOf;
    let fx = 0, fz = 0, tanH = 0;
    if (kam) { const f = kam.getWorldDirection(new THREE.Vector3()), h = Math.hypot(f.x, f.z); if (h > .45) { fx = f.x / h; fz = f.z / h; tanH = Math.tan(kam.fov * Math.PI / 360) * kam.aspect * 1.25 + .15; } }
    const draai = lastF && (fx * lastF[0] + fz * lastF[1] < .985 || (fx === 0) !== (lastF[0] === 0 && lastF[1] === 0));
    if (!force && !draai && last && Math.hypot(cam.x - last.x, cam.y - last.y, cam.z - last.z) < 8) return;
    last = cam.clone(); lastF = [fx, fz];
    const yy = cam.y * cam.y * .15;
    for (const S of sets) {
      const d2 = (S.hiD * DETAIL.f) ** 2, u2 = S.uitD * S.uitD;
      let a = 0, b = 0; const hm = S.hi.instanceMatrix.array, lm = S.lo.instanceMatrix.array, hc = S.hi.instanceColor.array, lc = S.lo.instanceColor.array, hg = S.hi.geometry.attributes.igr.array, lg = S.lo.geometry.attributes.igr.array;
      for (let k = 0; k < S.n; k++) {
        const dx = S.POS[k * 2] - cam.x, dz = S.POS[k * 2 + 1] - cam.z, r2 = dx * dx + dz * dz + yy;
        if (r2 > u2) continue;
        if (tanH) { const v = dx * fx + dz * fz; if (v < -35) continue; const z = Math.abs(dx * fz - dz * fx); if (z > (v + 45) * tanH + 20) continue; }   // achter of ver naast de camera: niet tekenen (ruime marge voor schaduwen)
        const near = r2 < d2;
        if (near) { hm.set(S.M16.subarray(k * 16, k * 16 + 16), a * 16); hc.set(S.COL.subarray(k * 3, k * 3 + 3), a * 3); hg[a * 2] = S.IGR[k * 2]; hg[a * 2 + 1] = 99; a++; }
        else { lm.set(S.M16.subarray(k * 16, k * 16 + 16), b * 16); lc.set(S.COL.subarray(k * 3, k * 3 + 3), b * 3); lg[b * 2] = S.IGR[k * 2]; lg[b * 2 + 1] = 99; b++; }
      }
      S.hi.count = a; S.lo.count = b;
      for (const m of [S.hi, S.lo]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.geometry.attributes.igr.needsUpdate = true; }
    }
  };
  meshes.update = update;
  // één boom uit de massa halen (bv. om hem te vellen): zijn plek wordt een lege matrix; boom(t) geeft vorm, stof, kleur en stand
  meshes.verberg = t => { const r = REF.get(t); if (!r) return false; r[0].M16.fill(0, r[1] * 16, r[1] * 16 + 16); update(last || new THREE.Vector3(), true); return true; };
  meshes.boom = t => { const r = REF.get(t); if (!r) return null; const [S, k] = r; return { geo: S.gHi, mat: S.mat, col: S.COL.slice(k * 3, k * 3 + 3), m: new THREE.Matrix4().fromArray(S.M16, k * 16) }; };
  fenologie(meshes);   // nieuwe bomen meteen in de juiste maand
  return meshes;
}

/* ---------- klein detail dat oplost in de verte (grasplukken, steentjes, bloemen) ---------- */
export function buildProps(w, terr, R, mobile) {
  const out = [];
  const CH = 6, cw = Math.ceil(w.W / CH), chh = Math.ceil(w.H / CH);
  const kinds = {
    // lage massa in plaats van losse sprieten: een kussen (phrygana: tijm, doornige pimpernel, salie) is een platte bol uit een paar
    // samengegroeide klompen, in groepjes tegen elkaar aan. Grasland krijgt geen losse vormen meer, enkel textuur in de grond.
    kussen: { geo: () => shape([{ ico: 1, det: 1, s: [.5, .3, .48], t: [0, .04, 0], c: '#ffffff', m: M.KUSSEN }, { ico: 1, s: [.34, .24, .32], t: [.3, .02, .14], c: '#f2f2f2', m: M.KUSSEN }, { ico: 1, s: [.28, .2, .3], t: [-.24, .01, -.2], c: '#e8e8e8', m: M.KUSSEN }]), fade: [55, 115] },
    steen: { geo: () => shape([{ oct: 1, s: [.55, .3, .45], t: [0, .08, 0], c: '#ffffff', m: M.LOOF }]), fade: [45, 110] },
    // karst: uitgevreten kalk, een tros scherpe pieken op een gekloofde voet (hoekig: harde normalen)
    // karst: uitgevreten kalk als een groep afgeronde, gekloofde knobbels op een brede voet (geen spitse pieken: die lazen als witte driehoeken)
    karst: { geo: () => shape([{ oct: 1, s: [.95, .32, .8], t: [0, .08, 0], c: '#ffffff', m: M.LOOF }, { ico: 1, s: [.42, .5, .36], t: [.18, .32, .05], c: '#f2f0ea', m: M.LOOF },
      { ico: 1, s: [.34, .4, .38], t: [-.36, .26, .2], c: '#e6e3da', m: M.LOOF }, { ico: 1, s: [.3, .32, .26], t: [.3, .2, -.36], c: '#ffffff', m: M.LOOF }, { ico: 1, s: [.28, .36, .24], t: [-.12, .3, -.3], c: '#ebe8e0', m: M.LOOF }]), fade: [160, 320] },   // acht vlakken met bolle normalen: op deze maat niet te onderscheiden van twintig
    bloem: { geo: () => { const g = new Geo(), wc = C('#ffffff'), hart = C('#e8c45a'), groen = C('#7d8a5a');   // stengel, twee blaadjes, vijf kroonblaadjes rond een geel hart
      g.tri([-.012, 0, 0], [.012, 0, 0], [0, .34, .01], groen, M.LOOF); g.tri([0, 0, -.012], [0, 0, .012], [.01, .34, 0], groen, M.LOOF);
      g.tri([0, .06, 0], [.1, .12, .03], [.02, .14, 0], groen, M.LOOF); g.tri([0, .1, 0], [-.09, .17, -.04], [-.01, .18, 0], groen, M.LOOF);
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, b2 = a + .55, c2 = a - .55; g.tri([0, .34, 0], [Math.cos(c2) * .07, .35, Math.sin(c2) * .07], [Math.cos(a) * .1, .37, Math.sin(a) * .1], wc, M.LOOF); g.tri([0, .34, 0], [Math.cos(a) * .1, .37, Math.sin(a) * .1], [Math.cos(b2) * .07, .35, Math.sin(b2) * .07], wc, M.LOOF); }
      g.tri([-.02, .375, -.02], [.02, .375, -.02], [0, .39, .025], hart, M.LOOF); return g.geometry(); }, fade: [18, 40], double: 1 },
  };
  // pol: een graspol of lage struik als laag reliëf in het wilde grasland (één twintigvlak: goedkoop, enkel dichtbij)
  kinds.pol = { geo: () => shape([{ ico: 1, s: [.42, .24, .4], t: [0, .06, 0], c: '#ffffff', m: M.KUSSEN }]), fade: [32, 62] };
  const per = { kussen: [], pol: [], steen: [], bloem: [], karst: [] };
  const dens = mobile ? .6 : 1;
  // rond de dorpen zijn de losse stenen al lang opgeraapt: ze zitten in de veldmuren en de huizen
  const vd = new Int16Array(w.N).fill(99); { let fr = []; for (const v of w.villages) if (!v.ruin) { vd[v.well] = 0; fr.push(v.well); }
    for (let d = 1; d <= 9 && fr.length; d++) { const nx = []; for (const c of fr) for (const j of w.nb[c]) if (vd[j] > d) { vd[j] = d; nx.push(j); } fr = nx; } }
  for (let i = 0; i < w.N; i++) {
    if (w.uitsnede && !w.uitsnede[i]) continue;   // proefscène: alleen binnen de uitsnede
    if (w.verkeer && w.verkeer[i] >= .9) continue;   // dorpsgrond (stoep, hof): aangestampt of geplaveid, geen kussens of pollen
    const k = w.kind[i], x0 = w.cx(i), z0 = w.cz(i), top = terr.top[i];
    if (vd[i] <= 6 && k !== K.BEDDING && k !== K.STRAND && R() < .85 - vd[i] * .08) { if (k === K.NAT || k === K.WEIDE) { /* enkel gras */ } else continue; }
    const put = (t, n, col, s0, s1) => { for (let q = 0; q < n; q++) { if (R() > dens) continue; const x = x0 + (R() - .5) * 2.6, z = z0 + (R() - .5) * 2.6; per[t].push({ x, z, y: terrainY(w, terr, x, z), col, s: s0 + R() * (s1 - s0), cell: i }); } };
    if (k === K.NAT && w.zone[i] >= .3 && w.zone[i] <= .82 && !(w.moist[i] < .25 && w.zone[i] < .45)) {   // phrygana (zelfde grens als de grondsoort): groepjes kussens; gras is enkel textuur
      const D = Math.max(.08, Math.min(.95, .62 + (vnJ(x0 * .045 + 4, z0 * .045 + 4) - .5) * 1.1 + (vnJ(x0 * .21 + 8, z0 * .21 + 8) - .5) * .4)), ng = w.zone[i] > .7 ? 1 : Math.round(D * 3.6);
      for (let gq = 0; gq < ng; gq++) { if (R() > dens) continue; const gx = x0 + (R() - .5) * 2.2, gz = z0 + (R() - .5) * 2.2, n = 2 + Math.floor(R() * 4), groot = .7 + R() * .6;
        for (let q = 0; q < n; q++) { const a = R() * 6.283, d = q ? .55 + R() * .6 : 0, x = gx + Math.cos(a) * d, z = gz + Math.sin(a) * d, sc = groot * (q ? .6 + R() * .45 : 1), h = R();
          per.kussen.push({ x, z, y: terrainY(w, terr, x, z), col: h < .3 ? '#7f8f66' : h < .55 ? '#6b7a45' : h < .75 ? '#55663c' : h < .9 ? '#8f8158' : '#949684', s: sc * .8, sy: sc * .8 * (.8 + R() * .4), cell: i }); } }
    }
    else if (k === K.NAT && w.zone[i] < .3 && vd[i] > 2) {   // wild grasland: pollen in groepjes, dicht in de holtes, open op de ruggen; de textuur ertussen blijft
      const D = vnJ(x0 * .06 + 2, z0 * .06 + 7), ng = Math.round(D * D * 2.6);
      for (let gq = 0; gq < ng; gq++) { if (R() > dens) continue; const gx = x0 + (R() - .5) * 2.4, gz = z0 + (R() - .5) * 2.4, n = 3 + Math.floor(R() * 4), tint = R();
        for (let q = 0; q < n; q++) { const a = R() * 6.283, dd = q ? .3 + R() * .5 : 0, x = gx + Math.cos(a) * dd, z = gz + Math.sin(a) * dd, sc = (q ? .7 : 1.1) * (.8 + R() * .5), h = tint * .6 + R() * .4;
          per.pol.push({ x, z, y: terrainY(w, terr, x, z), col: h < .35 ? '#869656' : h < .65 ? '#7b8c4c' : h < .85 ? '#979a62' : '#6f8044', s: sc, sy: sc * (.55 + R() * .45), cell: i }); } }
    }
    if (k === K.ROTS || k === K.BEDDING || k === K.GRACHT || k === K.STRAND || w.cliff[i]) put('steen', k === K.BEDDING ? 6 : 2, k === K.BEDDING ? '#c9bfae' : w.geo[i] === 1 ? '#7a736b' : '#b3a68e', .35, 1.1);   // minder en kleinere losse stenen: anders een veld witte platen
    if (w.karst && w.karst[i]) put('karst', w.karst[i] === 2 ? 3 : 1, w.geo[i] === 3 ? '#b89c80' : '#a9a397', .7, w.karst[i] === 2 ? 2.2 : 1.4);   // grijs verweerd, niet het verse wit
    if ((k === K.NAT || k === K.WEIDE || (k === K.AKKER && w.crop[i] === 1)) && w.zone[i] < .75) {   // losse bloemen enkel in de kern van een bloeivlek, in de kleur van die soort
      const hab = k === K.AKKER ? 2 : w.zone[i] >= .3 ? 1 : 0;
      for (let q = 0; q < 6; q++) { if (R() > dens) continue; const x = x0 + (R() - .5) * 2.6, z = z0 + (R() - .5) * 2.6, b = bloeiSoortOp(x, z, hab);
        if (R() < b.dicht * b.dicht * 1.2) per.bloem.push({ x, z, y: terrainY(w, terr, x, z), col: b.kleur, s: (b.soort === 6 ? 2.4 : b.soort === 3 ? 1.6 : 1) * (.8 + R() * .5), cell: i, soort: b.soort }); } }
  }
  for (const name in per) {
    const list = per[name], base = kinds[name].geo();
    const chunks = new Map();
    const CK = name === 'karst' ? 24 : CH, cwk = Math.ceil(w.W / CK);   // karst is ver zichtbaar: grote brokken, weinig tekenbeurten
    for (const p of list) { const ci = Math.floor((p.cell % w.W) / CK) + Math.floor((p.cell / w.W | 0) / CK) * cwk; if (!chunks.has(ci)) chunks.set(ci, []); chunks.get(ci).push(p); }
    const mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: kinds[name].double ? THREE.DoubleSide : THREE.FrontSide }), { fade: kinds[name].fade, instGen: true, tree: name === 'kussen' || name === 'pol' });
    if (name === 'bloem') { mat.userData.bloom = 1; mat.onBeforeCompile = null; patch(mat, { fade: kinds[name].fade, instGen: true, bloei: true }); }
    for (const [, ps] of chunks) {
      const mesh = new THREE.InstancedMesh(base, mat, ps.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      let sx = 0, sz = 0;
      ps.forEach((p, k) => { e.set((R() - .5) * .3, R() * 6.28, (R() - .5) * .3); q.setFromEuler(e); m4.compose(new THREE.Vector3(p.x, p.y - .05, p.z), q, new THREE.Vector3(p.s, p.sy ?? p.s, p.s)); mesh.setMatrixAt(k, m4); const c = C(p.col).multiplyScalar(.9 + R() * .2); mesh.setColorAt(k, c); sx += p.x; sz += p.z; });
      base.setAttribute('igr', new THREE.InstancedBufferAttribute(new Float32Array(ps.length * 2).map((_, k) => k % 2 ? 99 : 0), 2));
      mesh.geometry = base.clone(); mesh.geometry.setAttribute('igr', new THREE.InstancedBufferAttribute(new Float32Array(ps.length * 2).map((_, k) => k % 2 ? 99 : 0), 2));
      if (name === 'bloem') mesh.geometry.setAttribute('aSoort', new THREE.InstancedBufferAttribute(Float32Array.from(ps, p => p.soort ?? 1), 1));
      mesh.computeBoundingSphere();
      mesh.userData.center = new THREE.Vector3(sx / ps.length, 0, sz / ps.length); mesh.userData.fadeFar = kinds[name].fade[1]; mesh.userData.kind = name; mesh.userData.cel = Int32Array.from(ps, p => p.cell);   // per exemplaar zijn cel: om gras, bloemen en stenen weg te nemen waar geruimd wordt
      mesh.receiveShadow = true; mesh.castShadow = false;
      out.push(mesh);
    }
  }
  return out;
}

/* ---------- dieren: vormen (x = voorwaarts, y = omhoog) ---------- */
const legs4 = (L, W, h, r, c) => [[-L, -W], [-L, W], [L, -W], [L, W]].map(([x, z]) => ({ cyl: 1, seg: 4, rt: .8, s: [r, h, r], t: [x, h / 2, z], c, m: M.STAM }));
export const ANIMAL = {
  schaap: () => [{ ico: 1, det: 1, s: [.48, .3, .27], t: [0, .62, 0], c: '#ffffff' }, { ico: 1, s: [.16, .14, .12], t: [.46, .74, 0], c: '#3a3430' }, { ico: 1, s: [.05, .03, .1], t: [.44, .82, 0], c: '#3a3430' }, ...legs4(.25, .12, .42, .05, '#3a3430')],
  geit: () => [{ ico: 1, det: 1, s: [.45, .24, .2], t: [0, .66, 0], c: '#ffffff' }, { ico: 1, s: [.15, .13, .1], t: [.47, .86, 0], c: '#ffffff' }, { cyl: 1, seg: 3, s: [.025, .26, .025], t: [.42, 1.02, .05], rot: .6, c: '#5a4c40', m: M.STAM }, { cyl: 1, seg: 3, s: [.025, .26, .025], t: [.42, 1.02, -.05], rot: .6, c: '#5a4c40', m: M.STAM }, ...legs4(.25, .1, .5, .045, '#4a3e34')],
  ezel: () => [{ ico: 1, det: 1, s: [.62, .32, .25], t: [0, 1.0, 0], c: '#7a6a5c' }, { cyl: 1, seg: 5, rt: .7, s: [.13, .5, .13], t: [.6, 1.25, 0], rot: -.7, c: '#76675a' }, { ico: 1, s: [.26, .13, .12], t: [.86, 1.42, 0], rot: -.4, c: '#6e5f52' }, { ico: 1, s: [.04, .17, .05], t: [.74, 1.62, .06], c: '#5e5046' }, { ico: 1, s: [.04, .17, .05], t: [.74, 1.62, -.06], c: '#5e5046' }, { cyl: 1, seg: 3, s: [.03, .4, .03], t: [-.62, .85, 0], rot: -.3, c: '#5e5046', m: M.STAM }, ...legs4(.38, .14, .78, .06, '#5e5046'),
    { s: [.55, .16, .6], t: [-.02, 1.36, 0], c: '#8a6c48', m: M.HOUT, hard: 1 }, { cyl: 1, seg: 6, s: [.22, .38, .22], t: [0, 1.1, .38], c: '#b49a6a', m: M.HOUT }, { cyl: 1, seg: 6, s: [.22, .38, .22], t: [0, 1.1, -.38], c: '#b49a6a', m: M.HOUT }],
  paard: () => [{ ico: 1, det: 1, s: [.8, .38, .3], t: [0, 1.25, 0], c: '#6a4a36' }, { cyl: 1, seg: 5, rt: .65, s: [.17, .75, .17], t: [.78, 1.62, 0], rot: -.75, c: '#654634' }, { ico: 1, s: [.32, .14, .13], t: [1.1, 1.92, 0], rot: -.5, c: '#5e4232' }, { s: [.5, .12, .05], t: [.72, 1.8, 0], rot: -.75, c: '#2c2420' }, { cyl: 1, seg: 3, s: [.05, .6, .05], t: [-.8, 1.05, 0], rot: -.35, c: '#2c2420', m: M.STAM }, ...legs4(.5, .16, 1.0, .07, '#4a3428'), { s: [.5, .08, .66], t: [-.05, 1.62, 0], c: '#8a2a22', m: M.HOUT, hard: 1 }],
  steenbok: () => [{ ico: 1, det: 1, s: [.5, .26, .22], t: [0, .72, 0], c: '#a7875f' }, { ico: 1, s: [.17, .14, .11], t: [.52, .95, 0], c: '#9a7a54' }, ...[.06, -.06].map(z => ({ cyl: 1, seg: 4, rt: .4, s: [.04, .55, .04], t: [.38, 1.25, z], rot: .9, c: '#6b5a48', m: M.STAM })), ...legs4(.27, .11, .55, .05, '#7a6048')],
  reiger: () => [{ ico: 1, s: [.22, .14, .12], t: [0, .62, 0], rot: .25, c: '#f4f2ec' }, { cyl: 1, seg: 4, s: [.03, .38, .03], t: [.17, .86, 0], rot: -.3, c: '#f4f2ec' }, { ico: 1, s: [.06, .05, .05], t: [.24, 1.05, 0], c: '#f4f2ec' }, { cyl: 1, seg: 3, s: [.012, .16, .012], t: [.34, 1.04, 0], rot: 1.5, c: '#2a2a2a', m: M.STAM }, { cyl: 1, seg: 3, s: [.015, .52, .015], t: [0, .26, .03], c: '#3a3a30', m: M.STAM }, { cyl: 1, seg: 3, s: [.015, .52, .015], t: [0, .26, -.03], c: '#3a3a30', m: M.STAM }],
  patrijs: () => [{ ico: 1, det: 1, s: [.16, .11, .1], t: [0, .14, 0], c: '#9b8f84' }, { ico: 1, s: [.06, .06, .055], t: [.13, .23, 0], c: '#8e8478' }, { ico: 1, s: [.03, .02, .02], t: [.19, .22, 0], c: '#c23a2a' }, { ico: 1, s: [.05, .04, .1], t: [-.02, .14, 0], c: '#c9b79a' }],
  schildpad: () => [{ ico: 1, det: 1, s: [.2, .11, .15], t: [0, .08, 0], c: '#7a6a3e' }, { ico: 1, s: [.06, .05, .05], t: [.21, .06, 0], c: '#8a8050' }, ...[[-.11, -.1], [-.11, .1], [.11, -.1], [.11, .1]].map(([x, z]) => ({ ico: 1, s: [.04, .03, .04], t: [x, .02, z], c: '#8a8050' }))],
  haas: () => [{ ico: 1, det: 1, s: [.22, .13, .1], t: [0, .2, 0], c: '#9b8466' }, { ico: 1, s: [.08, .07, .06], t: [.2, .28, 0], c: '#8e785c' }, ...[.03, -.03].map(z => ({ ico: 1, s: [.025, .11, .02], t: [.17, .41, z], c: '#7e6a52' })), { ico: 1, s: [.04, .04, .04], t: [-.22, .22, 0], c: '#efe8dc' }, ...legs4(.12, .06, .1, .025, '#8e785c')],
  moeflon: () => [{ ico: 1, det: 1, s: [.5, .27, .22], t: [0, .68, 0], c: '#7a4e32' }, { ico: 1, s: [.16, .1, .225], t: [-.05, .74, 0], c: '#e2d8c6' }, { ico: 1, s: [.16, .13, .1], t: [.5, .9, 0], c: '#6a432e' }, ...[.09, -.09].map(z => ({ ico: 1, s: [.1, .1, .045], t: [.4, 1.0, z], c: '#9a8a6a' })), ...legs4(.27, .11, .55, .05, '#d9cfbf')],
  everzwijn: () => [{ ico: 1, det: 1, s: [.55, .3, .24], t: [0, .58, 0], c: '#3e342c' }, { ico: 1, s: [.3, .16, .13], t: [.52, .5, 0], rot: -.3, c: '#463a30' }, { ico: 1, s: [.06, .06, .06], t: [.8, .4, 0], c: '#5a4c40' }, ...[.06, -.06].map(z => ({ ico: 1, s: [.04, .08, .03], t: [.42, .7, z], c: '#2e2620' })), ...legs4(.3, .12, .32, .06, '#2e2620')],
  os: () => [{ ico: 1, det: 1, s: [.85, .45, .38], t: [0, 1.05, 0], c: '#a39584' }, { ico: 1, s: [.3, .24, .2], t: [.85, 1.1, 0], c: '#9a8a78' }, { s: [.12, .2, .26], t: [1.08, 1.02, 0], c: '#6e6258' },
    ...[.16, -.16].map(z => ({ cyl: 1, seg: 4, rt: .4, s: [.05, .3, .05], t: [.82, 1.38, z * 1.6], rot: z > 0 ? -.6 : .6, c: '#e8e0d0' })),
    ...[[.55, .2], [.55, -.2], [-.55, .2], [-.55, -.2]].map(([x, z]) => ({ cyl: 1, seg: 5, s: [.1, .75, .1], t: [x, .38, z], c: '#8e8070' })), { s: [.12, .14, .8], t: [.62, 1.5, 0], c: '#6b5240', m: M.HOUT }],
  kip: () => [{ ico: 1, det: 1, s: [.15, .12, .1], t: [0, .2, 0], c: '#ffffff' }, { ico: 1, s: [.06, .06, .05], t: [.12, .32, 0], c: '#ffffff' }, { ico: 1, s: [.02, .04, .01], t: [.12, .39, 0], c: '#c2302a' }, { cyl: 1, seg: 3, s: [.01, .12, .01], t: [0, .06, .03], c: '#c9a040', m: M.STAM }, { cyl: 1, seg: 3, s: [.01, .12, .01], t: [0, .06, -.03], c: '#c9a040', m: M.STAM }],
};
// vogels met vleugels: lijf + twee vlakke vleugels; de vleugels slaan door de y-schaal (tippen op y = 0)
function birdGeo(span, body, col, wingCol) {
  const geo = new Geo(), c = C(col), wc = C(wingCol);
  const b = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(); b.scale(body, body * .35, body * .35); const P = b.attributes.position.array;
  for (let k = 0; k < P.length; k += 9) geo.tri([P[k], P[k + 1], P[k + 2]], [P[k + 3], P[k + 4], P[k + 5]], [P[k + 6], P[k + 7], P[k + 8]], c, M.LOOF);
  for (const sg of [1, -1]) { const A = [body * .4, 0, 0], B = [-body * .3, 0, 0], T2 = [-body * .1, .001, sg * span], T3 = [-body * .5, .001, sg * span * .8]; geo.tri(A, T2, B, wc, M.LOOF); geo.tri(A, B, T2, wc, M.LOOF); geo.tri(B, T2, T3, wc, M.LOOF); geo.tri(B, T3, T2, wc, M.LOOF); }
  return geo.geometry();
}

/* ---------- wilde dieren, elk waar het hoort (ecologie): steenbokken op de hoge rotsen, reigers in het water,
   patrijzen in de garrigue, landschildpadden in de struiken, gieren boven de kliffen, zwaluwen rond de dorpen, kippen bij de huizen ---------- */
export function buildFauna(w, terr, R) {
  const group = new THREE.Group(), list = [];
  const mat = pootMat(patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { fade: [200, 320], instGen: true }));
  const mk = (geo, n, cast = true) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); geo.setAttribute('igr', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 2).map((_, k) => k % 2 ? 99 : 0), 2)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; group.add(m); return m; };
  const cells = f => { const o = []; for (let i = 0; i < w.N; i++) if (f(i)) o.push(i); return o; };
  const Y = (x, z) => terrainY(w, terr, x, z);
  // groepen: [soort, standplaats-cellen, aantal groepen, dieren per groep, straal, snelheid, actief(uur)]
  const spec = [
    ['steenbok', cells(i => w.kind[i] === K.ROTS && w.zone[i] > .5 && !w.stack[i] && w.fortDist[i] > 6), 5, [3, 5], 5, .25, h => h > 5.5 && h < 20],
    ['reiger', cells(i => w.kind[i] === K.RIVIER || (w.kind[i] === K.WEIDE && w.flood[i])), 7, [1, 2], 3, .08, h => h > 5 && h < 20.5],
    ['patrijs', cells(i => (w.kind[i] === K.NAT || w.kind[i] === K.AKKER) && w.zone[i] > .1 && w.zone[i] < .5 && !w.busy[i]), 9, [4, 7], 2.5, .9, h => h > 5.5 && h < 19.5],
    ['schildpad', cells(i => w.kind[i] === K.NAT && w.zone[i] > .08 && w.zone[i] < .4 && w.aspectN[i] < 0), 14, [1, 1], 3, .05, h => h > 8 && h < 18],
    ['kip', cells(i => w.kind[i] === K.HOF), 22, [3, 5], 1.6, .5, h => h > 6 && h < 19.5],
  ];
  // wild in de maquis: het houdt zich schuil in het struikgewas en komt in de schemering naar de open plekken
  { const zs = (w.maquisZones || []).filter(z => z.dicht >= 12), dusk = h => (h > 5 && h < 10) || (h > 16.5 && h < 21);
    // één groep per soort (minder tekenwerk); de dieren blijven elk in hun eigen zone, rond de plek waar ze beginnen
    const P = { haas: [[], 0], moeflon: [[], 0], everzwijn: [[], 0] }; const zoneOf = new Map();
    for (const z of zs) { for (const c of z.cells) zoneOf.set(c, z.id); const open = z.cells.filter(c => w.maquis[c] < .3), dense = z.cells.filter(c => w.maquis[c] >= .45), pool = open.length >= 3 ? open : dense;
      for (let k = 0; k < Math.max(1, Math.round(z.dicht / 40)); k++) P.haas[0].push(pool[R.int(0, pool.length - 1)]);
      if (z.dicht >= 25) for (let k = 0; k < Math.max(1, Math.round(z.dicht / 90)); k++) P.moeflon[0].push(pool[R.int(0, pool.length - 1)]);
      if (z.dicht > 80 && (w.karakter ? w.karakter.bos > .8 : true)) for (let k = 0; k < Math.max(1, Math.round(z.dicht / 120)); k++) P.everzwijn[0].push(dense[R.int(0, dense.length - 1)]); }
    spec.zoneOf = zoneOf;
    if (P.haas[0].length) spec.push(['haas', P.haas[0], P.haas[0].length, [1, 2], 4, .7, h => dusk(h) || (h > 10 && h < 16.5 && Math.sin(h * 3) > .6), 1]);
    if (P.moeflon[0].length) spec.push(['moeflon', P.moeflon[0], P.moeflon[0].length, [2, 5], 6, .22, dusk, 1]);
    if (P.everzwijn[0].length) spec.push(['everzwijn', P.everzwijn[0], P.everzwijn[0].length, [2, 4], 5, .3, h => h > 17 || h < 7, 1]); }
  for (const [kind, pool, nG, [a, b], rad, sp, act, seq] of spec) {
    if (!pool.length) continue;
    const g = shape(ANIMAL[kind]()), anim = [];
    for (let k = 0; k < nG; k++) { const c = seq ? pool[k] : pool[R.int(0, pool.length - 1)], n = R.int(a, b); for (let q = 0; q < n; q++) anim.push({ zone: seq && spec.zoneOf ? spec.zoneOf.get(c) : undefined, rk: R(), hx: w.cx(c), hz: w.cz(c), x: w.cx(c) + (R() - .5) * rad, z: w.cz(c) + (R() - .5) * rad, dir: R() * 6.28, ph: R() * 100, col: R() }); }
    const m = mk(g, anim.length, kind !== 'patrijs' && kind !== 'schildpad' && kind !== 'kip');
    anim.forEach((an, k) => { const vv = vacht(kind, k * 17 + Math.round((an.col || 0) * 1e4)); an._sc = vv.schaal; m.setColorAt(k, vv.kleur); });
    list.push({ kind, m, G: gang(m), anim, rad, sp, act, ok: i => pool.includes(i) || kind === 'patrijs' || kind === 'kip' || kind === 'schildpad' });
  }
  // vogels in de lucht
  const fly = [];
  { const cl = cells(i => w.kind[i] === K.ROTS && w.cliff[i] && w.zone[i] > .45); const g = birdGeo(1.3, .5, '#4a3c30', '#3c3028');
    const m = mk(g, 7, true); const anim = []; for (let k = 0; k < (cl.length ? 7 : 0); k++) { const c = cl[(k * 977) % cl.length]; anim.push({ cx: w.cx(c), cz: w.cz(c), cy: terr.top[c] + 35 + R() * 40, r: 25 + R() * 30, ph: R() * 6.28, sp: .09 + R() * .05 }); }
    fly.push({ kind: 'gier', m, anim, act: h => h > 8.5 && h < 18 }); }
  { const g = birdGeo(.22, .1, '#1e2230', '#1e2230'); const anim = [];
    for (const v of w.villages) for (let k = 0; k < 8; k++) anim.push({ cx: w.cx(v.well), cz: w.cz(v.well), cy: terr.top[v.well] + 6 + R() * 10, r: 6 + R() * 18, ph: R() * 6.28, sp: .6 + R() * .5, swal: 1 });
    const m = mk(g, anim.length, false); fly.push({ kind: 'zwaluw', m, anim, act: h => (h > 6 && h < 10) || (h > 16.5 && h < 20.3) }); }
  // zangvogels: korte vluchtjes van boom naar boom (meesjes, vinken, putters)
  { const trees = w.trees.filter(tr => tr.s > .8 && [T.eik, T.steeneik, T.olijf, T.den, T.aleppoden, T.plataan, T.vijg, T.amandel].includes(tr.type));
    const g = birdGeo(.13, .07, '#6b5a44', '#4c4236'), anim = [];
    for (let k = 0; k < Math.min(90, trees.length / 25); k++) { const t0 = trees[R.int(0, trees.length - 1)];
      const pts = [t0, ...trees.filter(o => o !== t0 && Math.hypot(o.x - t0.x, o.z - t0.z) < 16).slice(0, 4)]; if (pts.length < 2) continue;
      anim.push({ pts: pts.map(o => [o.x, Y(o.x, o.z) + 2.4 * o.s + .4, o.z]), ph: R() * 50, sp: .5 + R() * .4, song: 1 }); }
    const m = mk(g, anim.length, false); fly.push({ kind: 'zang', m, anim, act: h => h > 5.5 && h < 20 }); }
  // zwermen die eten zoeken (mussen, spreeuwen, vinken): bij opslag (graanschuur, dorsvloer, pakhuis), in fruitbomen en op gedorste
  // stoppelvelden. Ze pikken op de grond of zitten in de kruin; komt er iemand aan (mens, ezel, kar), dan vliegen ze samen op,
  // draaien een paar rondjes en strijken weer neer als het rustig is. voer = [{ x, z, soort: 'opslag'|'fruit'|'stoppel', n?, y? }]
  const ZW = { g: birdGeo(.17, .085, '#7a6650', '#5a4a3a'), max: 360, plekken: [], mensen: null };
  ZW.m = mk(ZW.g, ZW.max, false);
  const zetVoer = lijst => { const oud = new Map(ZW.plekken.map(p => [p.sl, p]));
    ZW.plekken = (lijst || []).slice(0, 40).map((v, k) => { const sl = Math.round(v.x * 2) + ',' + Math.round(v.z * 2) + v.soort, o = oud.get(sl); if (o) return o;
      const n = Math.max(3, Math.min(18, v.n ?? (v.soort === 'stoppel' ? 14 : v.soort === 'fruit' ? 7 : 10))), yg = v.y ?? Y(v.x, v.z);
      return { sl, x: v.x, z: v.z, yg, soort: v.soort, op: 0, rust: 0, r: v.soort === 'stoppel' ? 5 : v.soort === 'fruit' ? 1.6 : 2.6, kruin: v.soort === 'fruit' ? (v.kruin ?? 2.4) : 0,
        vg: Array.from({ length: n }, (_, q) => ({ a: R() * 6.28, d: R(), ph: R() * 6.28, sp: .7 + R() * .6, kl: R() })) }; }); };
  fly.push({ kind: 'zwerm', m: ZW.m, anim: [], act: h => h > 6 && h < 19.5 });
  // steenarenden: één paar, hoog boven het eiland, cirkelend op de thermiek boven de bergrug
  { let top = 0; for (let i = 0; i < w.N; i++) if (w.hm[i] > w.hm[top]) top = i;
    const g = birdGeo(1.05, .45, '#4a3624', '#3a2a1c'), anim = [];
    for (let k = 0; k < 2; k++) anim.push({ cx: w.cx(top) + (R() - .5) * 60, cz: w.cz(top) + (R() - .5) * 60, cy: terr.top[top] + 70 + k * 25 + R() * 20, r: 110 + R() * 80, ph: R() * 6.28 + k * 2, sp: .045 + R() * .02, eagle: 1 });
    const m = mk(g, 2, true); fly.push({ kind: 'arend', m, anim, act: h => h > 8 && h < 18.5 }); }
  let WILD = null;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const update = (dt, t, hour, cam) => {
    const near = (x, z, r) => (x - cam.x) ** 2 + (z - cam.z) ** 2 < r * r;
    for (const S of list) {
      let n = 0;
      if (S.act(hour)) for (const an of S.anim) {
        if (!near(an.x, an.z, 330)) continue;
        if (WILD && an.zone !== undefined && WILD[an.zone] !== undefined && an.rk >= WILD[an.zone]) continue;   // de wildstand uit het spel: bij overbejaging verdwijnen de dieren
        // lopen in korte stukjes, dan stilstaan, grazen of pikken
        const go = Math.sin(t * (S.kind === 'patrijs' ? 1.6 : .35) + an.ph) > (S.kind === 'reiger' ? .7 : .25);
        if (go) { an.dir += Math.sin(t * .9 + an.ph) * dt * .8; const nx = an.x + Math.cos(an.dir) * dt * S.sp, nz = an.z + Math.sin(an.dir) * dt * S.sp;
          const kk = w.kind[heightAt(w, terr, nx, nz).i], nat = kk === K.ZEE || (kk === K.RIVIER && S.kind !== 'reiger') || kk === K.HUIS || kk === K.FORT;   // nooit over zee of door een huis
          if (!nat && Math.hypot(nx - an.hx, nz - an.hz) < S.rad * 1.6) { an.x = nx; an.z = nz; an._d = (an._d || 0) + dt * S.sp; } else an.dir += 2.4 * dt * 10; }
        const bob = go ? Math.abs(Math.sin(t * 9 + an.ph)) * .02 : 0, peck = !go && (S.kind === 'kip' || S.kind === 'patrijs' || S.kind === 'steenbok') ? Math.max(0, Math.sin(t * 3 + an.ph)) * .35 : 0;
        an._ha = draaiNaar(an._ha ?? an.dir, an.dir, Math.min(1, dt * 5)); e.set(0, -an._ha, -peck); q.setFromEuler(e); m4.compose(v.set(an.x, Y(an.x, an.z) - .02 + bob, an.z), q, an._sc ? sc.set(...an._sc) : sc.set(1, 1, 1)); S.G.zet(n, an._d || 0, S.kind === 'haas' || S.kind === 'patrijs' || S.kind === 'kip' ? .25 : .7, go ? .5 : 0); S.m.setMatrixAt(n++, m4);
      }
      S.m.count = n; S.m.instanceMatrix.needsUpdate = true; S.G.klaar();
    }
    for (const F of fly) {
      let n = 0;
      if (F.kind === 'zwerm') { if (F.act(hour) && ZW.plekken.length) { const mens = ZW.mensen ? ZW.mensen() : [];
          for (const P of ZW.plekken) { if (!near(P.x, P.z, 220)) continue;
            // verstoord? iemand binnen 7 m doet ze opvliegen; ze strijken neer als er 4 s niemand binnen 10 m was
            let dm = 1e9; for (const q of mens) { const d = (q[0] - P.x) ** 2 + (q[1] - P.z) ** 2; if (d < dm) dm = d; }
            if (dm < 49) { P.op = Math.min(1, P.op + dt * 2.5); P.rust = 0; } else { P.rust += dt; if (dm > 100 && P.rust > 4) P.op = Math.max(0, P.op - dt * .45); }
            for (const b of P.vg) { if (n >= ZW.max) break;
              // op de grond (of in de kruin): korte hupjes en pikken; in de lucht: samen een ronde boven de plek
              const hop = Math.max(0, Math.sin(t * 3.1 * b.sp + b.ph)) ** 6, aG = b.a + Math.sin(t * .23 + b.ph) * .8, rG = P.r * (.25 + b.d * .75);
              const gx = P.x + Math.cos(aG) * rG, gz = P.z + Math.sin(aG) * rG, gy = (P.kruin ? P.yg + P.kruin + b.d * .8 : Y(gx, gz)) + .05 + hop * .12;
              const aL = t * (1.3 + b.sp * .3) + b.ph * .4, rL = 3 + b.d * 3.5, lx = P.x + Math.cos(aL) * rL, lz = P.z + Math.sin(aL) * rL, ly = P.yg + 5 + b.kl * 3 + Math.sin(t * 2 + b.ph) * .8;
              const f = P.op * P.op * (3 - 2 * P.op), x = gx + (lx - gx) * f, z = gz + (lz - gz) * f, y = gy + (ly - gy) * f;
              const head = f > .05 ? aL + Math.PI / 2 : aG + b.ph, flap = f > .05 ? Math.sin(t * 26 + b.ph) : hop > .3 ? Math.sin(t * 30) * .6 : .12;
              e.set(f > .05 ? 0 : -.3 * Math.max(0, Math.sin(t * 2.3 + b.ph)), -head, 0); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, sc.set(1.2, flap, 1.2)); F.m.setMatrixAt(n++, m4); } } }
        F.m.count = n; F.m.instanceMatrix.needsUpdate = true; continue; }
      if (F.kind === 'zang') { if (F.act(hour)) for (const a of F.anim) {
          const n0 = a.pts.length, u = t * a.sp * .25 + a.ph, k = Math.floor(u) % n0, f = u - Math.floor(u), P0 = a.pts[k], P1 = a.pts[(k + 1) % n0];
          if (!near(P0[0], P0[2], 160)) continue;
          const fl = f > .7 ? (f - .7) / .3 : 0, x = P0[0] + (P1[0] - P0[0]) * fl, z = P0[2] + (P1[2] - P0[2]) * fl, y = P0[1] + (P1[1] - P0[1]) * fl + Math.sin(fl * Math.PI) * 1.6;
          e.set(0, -Math.atan2(P1[2] - P0[2], P1[0] - P0[0]), 0); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, sc.set(1.3, fl > 0 ? Math.sin(t * 30 + a.ph) : .15, 1.3)); F.m.setMatrixAt(n++, m4); }
        F.m.count = n; F.m.instanceMatrix.needsUpdate = true; continue; }
      if (F.act(hour) && !(F.kind === 'zwaluw' && SEASON.i >= 2)) for (const a of F.anim) {
        const ang = a.ph + t * a.sp * (a.swal ? 1.4 : 1), r = a.r * (a.swal ? 1 + .35 * Math.sin(t * 1.3 + a.ph) : 1);
        const x = a.cx + Math.cos(ang) * r, z = a.cz + Math.sin(ang) * r, y = a.cy + (a.swal ? Math.sin(t * 2.1 + a.ph) * 3 : Math.sin(t * .2 + a.ph) * 4);
        if (!near(x, z, a.swal ? 260 : a.eagle ? 1500 : 900)) continue;
        const flap = a.swal ? Math.sin(t * 22 + a.ph) : (Math.sin(t * .4 + a.ph) > .85 ? Math.sin(t * 6 + a.ph) : .25);
        e.set(a.swal ? 0 : .25, -(ang + Math.PI / 2), 0); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, sc.set(1, flap, 1)); F.m.setMatrixAt(n++, m4);
      }
      F.m.count = n; F.m.instanceMatrix.needsUpdate = true;
    }
  };
  // wildstand per maquiszone uit het spel: { zone-id: 0..1 } (0 = verdwenen); zonder laag: volle stand
  const setWild = laag => { WILD = laag || null; };
  return { group, update, list, fly, setWild, vogels: { zet: zetVoer, mensen: fn => { ZW.mensen = fn; }, get plekken() { return ZW.plekken.map(p => ({ x: p.x, z: p.z, soort: p.soort, op: +p.op.toFixed(2) })); } } };
}

/* ---------- kuddes ---------- */
export function buildHerds(w, terr) {
  const animals = w.herds.flatMap(h => h.animals.map(a => ({ ...a, herd: h })));
  const g = shape(ANIMAL.schaap());
  const mat = pootMat(patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { fade: [180, 300], instGen: true }));
  const mesh = new THREE.InstancedMesh(g, mat, Math.max(1, animals.length)), G = gang(mesh);
  const magOp = (x, z) => { const k = w.kind[heightAt(w, terr, x, z).i]; return k !== K.ZEE && k !== K.RIVIER && k !== K.HUIS && k !== K.FORT && k !== K.GRACHT && k !== K.HOF; };
  // een stap die niet in zee, een rivier of een huis eindigt: anders iets bijdraaien
  const stap = (a, dir, len) => { for (const dd of [0, .6, -.6, 1.2, -1.2, 2, -2]) { const d2 = dir + dd, nx = a.x + Math.cos(d2) * len, nz = a.z + Math.sin(d2) * len; if (magOp(nx, nz)) { a.x = nx; a.z = nz; a.dir = d2; return true; } } return false; };
  g.setAttribute('igr', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, animals.length) * 2).map((_, k) => k % 2 ? 99 : 0), 2));
  animals.forEach((a, k) => { const vv = vacht(a.herd.kind === 'geit' ? 'geit' : 'schaap', k * 31 + Math.round(a.col * 1e4)); a._sc = vv.schaal; mesh.setColorAt(k, vv.kleur); });
  mesh.castShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  // transhumance: in de zomer trekken de kuddes naar de bergweide, in de herfst komen ze terug
  for (const h of w.herds) { h._hx = w.cx(h.home); h._hz = w.cz(h.home); }
  const update = (dt, t, mo = 7) => {
    for (const h of w.herds) { const up = h.summer >= 0 && h.summer !== undefined && mo > 5.6 && mo < 9.2, tc = up ? h.summer : h.home, tx = w.cx(tc), tz = w.cz(tc), d = Math.hypot(tx - h._hx, tz - h._hz);
      h._moving = d > 2; if (h._moving) { const st = Math.min(d, dt * 2.2); h._hx += (tx - h._hx) / d * st; h._hz += (tz - h._hz) / d * st; } }
    animals.forEach((a, k) => {
      const hc0 = a.herd; if (hc0._moving || Math.hypot(a.x - hc0._hx, a.z - hc0._hz) > 16) { const dx = hc0._hx + Math.cos(k * 2.4) * 3 - a.x, dz = hc0._hz + Math.sin(k * 1.7) * 3 - a.z, dd = Math.hypot(dx, dz); a._go = 0; if (dd > .5) { const st = Math.min(dd, dt * 2.4); if (stap(a, Math.atan2(dz, dx), st)) { a._d = (a._d || 0) + st; a._go = 1.4; } } }
      else
      if (Math.sin(t * .3 + k * 1.7) > .2) { a.dir += (Math.sin(t * .7 + k) * .6) * dt; const nx = a.x + Math.cos(a.dir) * dt * .35, nz = a.z + Math.sin(a.dir) * dt * .35; const hc = heightAt(w, terr, nx, nz); const kk = w.kind[hc.i]; if ((kk === K.WEIDE || kk === K.BEDDING || kk === K.NAT) && Math.hypot(nx - a.herd._hx, nz - a.herd._hz) < 14) { a.x = nx; a.z = nz; a._d = (a._d || 0) + dt * .35; a._go = 1; } else a.dir += 2.5; }
      const y = terrainY(w, terr, a.x, a.z) - .05;
      a._u = (a._u || 0) + ((a._go ? .5 : 0) - (a._u || 0)) * Math.min(1, dt * 6); a._go = 0; G.zet(k, a._d || 0, .7, a._u);
      a._ha = draaiNaar(a._ha ?? a.dir, a.dir, Math.min(1, dt * 4)); q.setFromAxisAngle(up, -a._ha); m4.compose(v.set(a.x, y, a.z), q, a._sc ? sc.set(...a._sc) : sc.set(1, 1, 1)); mesh.setMatrixAt(k, m4);
    });
    G.klaar();
    for (const h of w.herds) { let sx = 0, sz = 0; for (const a of h.animals) { sx += a.x; sz += a.z; } h._cx = sx / h.animals.length; h._cz = sz / h.animals.length; }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0, 0); mesh.computeBoundingSphere();
  return { mesh, update, animals };
}

/* ---------- licht in de nacht: ramen, deuren, fakkels ---------- */
export function buildGlow(lights) {
  const n = lights.length, pos = new Float32Array(n * 3), gr = new Float32Array(n * 2), seed = new Float32Array(n), kind = new Float32Array(n);
  lights.forEach((l, k) => { pos.set([l.x, l.y, l.z], k * 3); gr[k * 2] = l.gen; gr[k * 2 + 1] = l.until; seed[k] = Math.random(); kind[k] = l.torch ? 1 : 0; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('gr', new THREE.BufferAttribute(gr, 2)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1)); g.setAttribute('kind', new THREE.BufferAttribute(kind, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uNight: { value: 0 }, uTime: U.uTime, uGen: U.uGen, uScale: { value: 800 }, uHour: { value: 20 } },
    vertexShader: `attribute vec2 gr; attribute float seed; attribute float kind; uniform float uNight, uTime, uGen, uScale, uHour; varying float vA; varying float vK;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
        float on = step(gr.x, uGen + .01) * step(uGen + .01, gr.y);
        // kaarslicht: 's avonds gaan de ramen een voor een aan, rond middernacht een voor een uit; voor dag en dauw weer enkele
        float hh = uHour < 12. ? uHour + 24. : uHour;
        if (kind < .5) on *= step(hh, 21.2 + seed * 4.) * step(seed, .85) + step(28.6 + seed * .8, hh) * step(seed, .3);
        float fl = kind > .5 ? .75 + .25*sin(uTime*11. + seed*40.) * sin(uTime*7.3 + seed*13.) : .8 + .12*sin(uTime*9. + seed*20.) * sin(uTime*5.3 + seed*7.) + .08*sin(uTime*1.3 + seed*3.);
        vA = uNight * on * fl; vK = kind;
        gl_PointSize = (kind > .5 ? 2.6 : 1.5) * uScale / max(1., -mv.z) * (.9 + .1*fl); }`,
    fragmentShader: `varying float vA; varying float vK; void main(){ vec2 d = gl_PointCoord - .5; float r = length(d)*2.; float a = exp(-r*r*4.) * vA; if (a < .01) discard; vec3 c = vK > .5 ? vec3(1., .62, .25) : vec3(1., .74, .42); gl_FragColor = vec4(c * a * 1.4, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false;
  return pts;
}

/* ---------- hemel, zee, verre bergen, mist ---------- */
export function buildSky() {
  const g = new THREE.SphereGeometry(5000, 32, 16);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTop: { value: C('#9db3c6') }, uHor: { value: C('#e9dcc4') }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: C('#fff1d8') }, uNight: { value: 0 }, uMoon: { value: new THREE.Vector3(0, -1, 0) }, uPhase: { value: .5 } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 uTop, uHor, uSunCol, uSun, uMoon; uniform float uNight, uPhase; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719)))*43758.5453); }
      void main(){ float y = max(vD.y, 0.); vec3 c = mix(uHor, uTop, pow(y, .55));
        float s = max(dot(vD, normalize(uSun)), 0.); c += uSunCol * (pow(s, 600.)*2. + pow(s, 12.)*.25) * (1. - uNight*.8);
        if (uNight > .3) { vec3 q = floor(vD*420.); float st = step(.9985, h(q)) * smoothstep(.05, .3, vD.y); c += vec3(st) * (uNight - .3) * 1.2; }
        // de maan: het verlichte deel kijkt altijd naar de zon; fase 0 nieuw, .5 vol
        vec3 m = normalize(uMoon); float r = .021; vec3 d = vD - m * dot(vD, m);
        if (dot(vD, m) > 0. && length(d) < r && m.y > -.02) { vec3 sx = normalize(uSun - m * dot(uSun, m)); vec3 sy = cross(m, sx);
          float x = dot(d, sx) / r, yy = dot(d, sy) / r, rim = sqrt(max(0., 1. - yy*yy)); float lit = smoothstep(-.06, .06, x - cos(6.2832 * uPhase) * rim);
          float edge = smoothstep(1., .9, length(vec2(x, yy))); float spot = .85 + .15 * h(floor(vec3(x, yy, 0.) * 6.));
          c = mix(c, mix(c * 1.05 + vec3(.02, .025, .04) * uNight, vec3(.93, .91, .84) * spot, lit * (.35 + .65 * uNight)), edge); }
        else { float gm = max(dot(vD, m), 0.); c += vec3(.5, .55, .65) * pow(gm, 90.) * .25 * uNight * (1. - abs(cos(3.1416 * uPhase))); }
        if (vD.y < 0.) c = uHor;
        gl_FragColor = vec4(c, 1.); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const m = new THREE.Mesh(g, mat); m.renderOrder = -1; m.frustumCulled = false;
  return m;
}
export function buildBackdrop(w, R) {
  // rondom open zee: aan de horizon een paar buureilanden en, in het noorden, de lange kust van het vasteland
  const geo = new Geo(), cxm = w.W * CELL / 2, czm = w.H * CELL * .433;
  const isl = []; for (let k = 0; k < 5; k++) isl.push({ a: R() * 6.283, wd: .04 + R() * .09, h: 35 + R() * 90, r: 2600 + R() * 1200, ph: R() * 50 });
  w.neighbours = isl;
  const n = 360;
  for (const ring of [{ r: 4200, col: '#9aa6b0', main: 1 }, ...isl.map(o => ({ ...o, col: '#8f9ba2' }))]) {
    const c = C(ring.col);
    const f = a => { if (ring.main) { const s = -Math.sin(a); return s < .25 ? 0 : 190 * Math.min(1, (s - .25) / .3) * (.4 + .4 * Math.abs(Math.sin(a * 5 + 1) * Math.sin(a * 11)) + .2 * Math.abs(Math.sin(a * 37))); }
      let d = Math.abs(((a - ring.a + 9.4248) % 6.2832) - 3.1416) / ring.wd; return d > 1 ? 0 : ring.h * Math.pow(1 - d * d, 1.2) * (.62 + .22 * Math.sin(a * 47 + ring.ph) + .16 * Math.sin(a * 131 + ring.ph * 2)); };
    for (let k = 0; k < n; k++) {
      const a1 = k / n * 6.283, a2 = (k + 1) / n * 6.283, h1 = f(a1), h2 = f(a2); if (h1 < 1 && h2 < 1) continue;
      const r = ring.r, A = [cxm + Math.cos(a1) * r, -5, czm + Math.sin(a1) * r], B = [cxm + Math.cos(a2) * r, -5, czm + Math.sin(a2) * r];
      geo.quad(A, B, [B[0], h2, B[2]], [A[0], h1, A[2]], c, M.ROTSWAND, [0, 99], c, -5);
    }
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo.geometry(), mat);
  // zee
  return { mesh, sea: buildSea(w) };
}
export function buildMist(w, terr, R) {
  // mistbanken: zachte vlakken in de dalen, met een getekende textuur
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!cv) return null;
  cv.width = cv.height = 128; const x = cv.getContext('2d');
  // geen ronde vlek maar een wolkje uit vele zachte bollen, dun aan de rand
  for (let k = 0; k < 26; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * 34, px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r * .8, rr = 14 + R() * 22, al = .1 + R() * .14;
    const gd = x.createRadialGradient(px, py, 1, px, py, rr); gd.addColorStop(0, `rgba(255,255,255,${al})`); gd.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gd; x.fillRect(0, 0, 128, 128); }
  const tex = new THREE.CanvasTexture(cv);
  const grp = new THREE.Group();
  const cells = []; for (let i = 0; i < w.N; i += 7) if ((w.kind[i] === K.BEDDING || w.kind[i] === K.RIVIER || w.kind[i] === K.WEIDE) && R() < .25) cells.push(i);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: .5, color: C('#efe4d2'), fog: true });
  // van opzij gezien zou het vlak een streep worden, van dichtbij een muur: dan valt het zacht weg
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'varying float vGraz; varying float vNear;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec3 wp = (modelMatrix * vec4(transformed, 1.)).xyz, wn = normalize(mat3(modelMatrix) * vec3(0., 1., 0.)); vec3 vv = cameraPosition - wp; vNear = length(vv); vGraz = abs(dot(wn, vv / max(vNear, .001))); }`);
    sh.fragmentShader = 'varying float vGraz; varying float vNear;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `diffuseColor.a *= smoothstep(.04, .3, vGraz) * smoothstep(3., 22., vNear);
      #include <opaque_fragment>`);
  };
  for (const i of cells.slice(0, 160)) {
    const s = 30 + R() * 50, m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * .7).rotateX(-Math.PI / 2), mat);
    m.position.set(w.cx(i), terr.top[i] + 2.5 + R() * 4, w.cz(i)); m.rotation.y = R() * 6; m.userData.drift = R() * 6; m.userData.y0 = m.position.y;
    grp.add(m);
  }
  grp.userData.mat = mat;
  return grp;
}

/* ---------- het land voorbij de rand: zelfde hoogtefunctie, grover, zodat de wereld niet ophoudt ---------- */
export function buildApron(w, terr, R, step = 5, ext = 170, hole = 0) {
  const XM = w.W * CELL, ZM = w.H * CELL * Math.sqrt(3) / 2;
  const nx = Math.ceil((XM + 2 * ext) / step), nz = Math.ceil((ZM + 2 * ext) / step);
  const H = new Float32Array((nx + 1) * (nz + 1)), inside = new Uint8Array((nx + 1) * (nz + 1));
  const clampTop = (x, z) => heightAt(w, terr, Math.max(1, Math.min(XM - 2, x)), Math.max(1, Math.min(ZM - 2, z))).y;
  for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) {
    const x = -ext + a * step, z = -ext + b * step, k = b * (nx + 1) + a;
    const out = Math.max(-x, x - XM, -z, z - ZM);
    let h = w.baseH(x, z);
    if (out < 4) { h = clampTop(x, z) - .4; inside[k] = 1; }
    else if (hole && out < hole) h -= 2.5 * (1 - (out - hole + step * 2) / (step * 2)) * (out > hole - step * 2 ? 1 : 1);
    else if (out < 60) { const t = (out - 4) / 56, s = t * t * (3 - 2 * t); h = clampTop(x, z) * (1 - s) + h * s; }
    H[k] = h;
  }
  const geo = new Geo(), far = []; geo.smoothNext(true);   // zachte normalen: de verre bergen ogen als bergen, niet als gekreukt papier
  const colAt = (h, x, z) => {
    const zz = h / 125, n = (Math.sin(x * .021 + z * .013) + Math.sin(x * .007 - z * .019)) * .25 + .5;
    if (h < .3) return [PAL.zand.clone().multiplyScalar(.85), M.ZAND];
    if (zz > .8) return [PAL.rots.clone(), M.ROTSTOP];
    const c = zz < .3 ? PAL.stro.clone().lerp(PAL.phrygana, n) : zz < .6 ? PAL.phrygana.clone().lerp(PAL.den, n * .55) : PAL.olijf.clone().lerp(PAL.rots, .4 + n * .2);
    return [c.multiplyScalar(.92 + R() * .12), zz < .3 ? M.GRAS : M.PHRY];
  };
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
    const k = b * (nx + 1) + a; if (inside[k] && inside[k + 1] && inside[k + nx + 1] && inside[k + nx + 2]) continue;
    const x0 = -ext + a * step, z0 = -ext + b * step;
    if (hole && Math.max(-x0, x0 - XM, -z0, z0 - ZM) < hole - step) { continue; }
    const A = [x0, H[k], z0], B = [x0 + step, H[k + 1], z0], Cc = [x0 + step, H[k + nx + 2], z0 + step], D = [x0, H[k + nx + 1], z0 + step];
    if (Math.max(A[1], B[1], Cc[1], D[1]) < -6) continue;   // diepe zeebodem: onzichtbaar onder het water
    const [c1, m1] = colAt((A[1] + B[1] + Cc[1]) / 3, x0, z0), [c2, m2] = colAt((A[1] + Cc[1] + D[1]) / 3, x0 + 3, z0 + 5);
    geo.tri(A, Cc, B, c1, m1); geo.tri(A, D, Cc, c2, m2);
    const hm = (A[1] + Cc[1]) / 2, out = Math.max(-x0, x0 - XM, -z0, z0 - ZM);
    if (hm > 2 && hm < 100 && out > 2 && out < 700) for (let q = 0, n = Math.max(1, Math.round(step * step / 40)); q < n; q++) if (R() < (out < 200 ? .16 : .1) * (Math.sin(x0 * .03 + z0 * .02) * .5 + .6)) far.push([x0 + R() * step, z0 + R() * step, hm, R()]);
  }
  const mesh = new THREE.Mesh(geo.geometry(), patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {}));
  mesh.receiveShadow = true;
  // verre bomen: eenvoudige kegels
  const tg = shape([{ ico: 1, s: [1.6, 3.2, 1.6], t: [0, 3.4, 0], c: '#5F6E4E' }, { cyl: 1, seg: 4, s: [.25, 1.6, .25], t: [0, .8, 0], c: '#6b5a48', m: M.STAM }]);
  const tm = new THREE.InstancedMesh(tg, patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { instGen: true }), far.length);
  tg.setAttribute('igr', new THREE.InstancedBufferAttribute(new Float32Array(far.length * 2).map((_, k) => k % 2 ? 99 : 0), 2));
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion();
  far.forEach(([x, z, y, v], k) => { const s = .8 + v * .7; m4.compose(new THREE.Vector3(x, y - .3, z), q4, new THREE.Vector3(s, s * (y > 50 ? 1.5 : 1), s)); tm.setMatrixAt(k, m4); tm.setColorAt(k, new THREE.Color(.85 + v * .3, .85 + v * .3, .85 + v * .25)); });
  tm.computeBoundingSphere();
  return { mesh, trees: tm };
}

/* ---------- leven rond het fort: wapperende vlaggen en rook uit schouwen, smidsen en kalkovens ---------- */
export function buildFortLife(w, fort) {
  const group = new THREE.Group();
  // vlaggen: een paal en een doek dat in de wind golft (in de vertex shader)
  const fg = new Geo(), pg = new Geo();
  const red = C('#8e2a22'), pale = C('#e8dcc0');
  for (const f of fort.flags || []) {
    const s = f.big ? 1.25 : .85, ph = f.y * .37;
    pg.box(f.x, f.z, f.y - .2, f.y + 3.4 * s, .12, .12, 0, PAL.hout, M.HOUT, [f.gen, 99], { tag: -10 });
    const L = 2.4 * s, Hh = 1.5 * s, nx = 8, top = f.y + 3.3 * s;
    for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) {
      const x0 = i / nx * L, x1 = (i + 1) / nx * L, y0 = top - (j + 1) / 2 * Hh, y1 = top - j / 2 * Hh;
      const col = i === 0 || (i === 4 && j === 0) || (i === 4 && j === 1) ? pale : red;   // een lichte zoom aan de paal en een kruisbalk
      const A = [f.x + x0, y0, f.z], B = [f.x + x1, y0, f.z], Cc = [f.x + x1, y1, f.z], D = [f.x + x0, y1, f.z];
      fg.tri(A, B, Cc, col, M.HOUT); fg.tri(A, Cc, D, col, M.HOUT); fg.tri(A, Cc, B, col, M.HOUT); fg.tri(A, D, Cc, col, M.HOUT);
    }
  }
  const flagGeo = fg.geometry();
  // per hoekpunt: afstand tot de paal, zodat de shader weet hoe ver het doek uitzwaait
  { const p = flagGeo.attributes.position.array, u = new Float32Array(p.length / 3);
    const poles = (fort.flags || []).map(f => [f.x, f.z]);
    for (let k = 0; k < u.length; k++) { let best = 1e9; for (const [x, z] of poles) best = Math.min(best, Math.hypot(p[k * 3] - x, p[k * 3 + 2] - z)); u[k] = best; }
    flagGeo.setAttribute('aU', new THREE.BufferAttribute(u, 1)); }
  const fm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  fm.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aU; uniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n float wv = sin(uTime*5. - aU*2.3 + position.y*.2) * .22 * aU + sin(uTime*8.3 - aU*4.) * .06 * aU; transformed.z += wv; transformed.x -= abs(wv) * .25;'); };
  const flagMesh = new THREE.Mesh(flagGeo, fm); flagMesh.castShadow = true;
  const poleMesh = new THREE.Mesh(pg.geometry(), patch(new THREE.MeshLambertMaterial({ vertexColors: true })));
  group.add(flagMesh, poleMesh);
  // rook
  const src = [...(fort.smoke || [])];
  for (const o of w.works) if (o.type === 'smidse') src.push({ x: w.cx(o.cell), y: heightAtCell(w, o.cell) + 3.2, z: w.cz(o.cell), gen: o.gen, k: .7 });
    else if (o.type === 'kalkoven') src.push({ x: w.cx(o.cell), y: heightAtCell(w, o.cell) + 3.4, z: w.cz(o.cell), gen: o.gen, k: 1.1, lime: 1 });
  // een op de vijf huizen: de haard brandt
  for (const h of w.houses) if (!h.ruin && (h.id * 7) % 5 === 0 && h.rooms.length) { const r = h.rooms[0]; src.push({ x: w.cx(r.cell), y: groundY(r.lev) + 3.2 * (h.floors || 1) + .6, z: w.cz(r.cell), gen: h.born, k: .45 }); }
  const NP = 12, n = src.length * NP, pos = new Float32Array(n * 3), at = new Float32Array(n * 4);
  src.forEach((s, i) => { for (let k = 0; k < NP; k++) { const q = i * NP + k; pos.set([s.x, s.y, s.z], q * 3); at.set([k / NP + Math.random() * .05, s.k, s.gen, s.lime ? 1 : 0], q * 4); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(at, 4));
  const sm = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uGen: U.uGen, uScale: { value: 800 }, uCol: { value: C('#cfc6b8') }, uWindDir: { value: new THREE.Vector2(.8, .35) } },
    vertexShader: `attribute vec4 aS; uniform float uTime, uGen, uScale; uniform vec2 uWindDir; varying float vA; varying float vL;
      void main(){ float life = fract(uTime * .045 / max(.4, aS.y) + aS.x); float k = aS.y;
        vec3 p = position + vec3(uWindDir.x * life * life * 14. * k, life * 13. * k, uWindDir.y * life * life * 14. * k);
        p.x += sin(uTime * .7 + aS.x * 30.) * life * 1.2;
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        float on = step(aS.z, uGen + .01);
        float d = -mv.z; vA = on * smoothstep(0., .08, life) * (1. - life) * .42 * (1. - smoothstep(350., 700., d)); vL = aS.w;
        gl_PointSize = (1.2 + life * 4.5) * k * uScale / max(1., d); }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; varying float vL; void main(){ vec2 d = gl_PointCoord - .5; float r = length(d) * 2.; float a = (1. - smoothstep(.2, 1., r)) * vA; if (a < .01) discard; gl_FragColor = vec4(mix(uCol, vec3(.93, .92, .9), vL * .6), a); }`,
    transparent: true, depthWrite: false,
  });
  const smoke = new THREE.Points(g, sm); smoke.frustumCulled = false; smoke.renderOrder = 2;
  group.add(smoke);
  return { group, smokeMat: sm, flags: fort.flags || [] };
}
function heightAtCell(w, c) { return groundY(w.lev[c]); }

/* ---------- exacte terreinhoogte (volgt de verschoven hoekpunten) ---------- */
export function terrainY(w, terr, x, z) {
  const { i } = heightAt(w, terr, x, z), cxi = w.cx(i), czi = w.cz(i);
  for (const c of [i, ...w.nb[i]]) {
    const X = w.cx(c), Z = w.cz(c);
    for (let k = 0; k < 6; k++) {
      const k2 = (k + 1) % 6, [ax, az] = CXZ(X, Z, k), [bx, bz] = CXZ(X, Z, k2);
      const d = (az - bz) * (X - bx) + (bx - ax) * (Z - bz); if (Math.abs(d) < 1e-9) continue;
      const l1 = ((az - bz) * (x - bx) + (bx - ax) * (z - bz)) / d, l2 = ((bz - Z) * (x - bx) + (X - bx) * (z - bz)) / d, l3 = 1 - l1 - l2;
      if (l1 >= -1e-4 && l2 >= -1e-4 && l3 >= -1e-4) return l1 * terr.cy[c] + l2 * terr.corner[c * 6 + k] + l3 * terr.corner[c * 6 + k2];
    }
  }
  return terr.top[i];
}

/* ---------- paden als vloeiende linten: door de celmiddens, afgerond, breedte volgens gebruik ---------- */
export function buildPaths(w, terr) {
  const { N, nb, cx, cz } = w, geo = new Geo(), xg = new Geo();   // xg: muurtjes, groen en tekens (eigen hoekpunten, geen randwaarde)
  const isP = i => w.kind[i] === K.PAD;
  const wet = i => w.kind[i] === K.RIVIER || w.kind[i] === K.BEDDING;
  const deg = i => nb[i].filter(isP).length;
  const used = new Set(), key = (a, b) => a < b ? a * N + b : b * N + a;
  const lines = [], top = terr.top, steil = new Set(), dorps = i => nb[i].some(j => w.kind[j] === K.HUIS || w.kind[j] === K.PLEIN || w.kind[j] === K.HOF);
  const hR = (k, q) => { const x = Math.sin(k * 127.1 + q * 311.7) * 43758.5453; return x - Math.floor(x); };
  // ketens: start bij eindpunten en kruisingen, daarna bij overgebleven lussen
  const walkFrom = (a, b) => { const L = [a, b]; used.add(key(a, b)); let prev = a, cur = b;
    while (deg(cur) === 2) { const nx = nb[cur].find(j => isP(j) && j !== prev && !used.has(key(cur, j))); if (nx === undefined) break; used.add(key(cur, nx)); L.push(nx); prev = cur; cur = nx; }
    return L; };
  for (let i = 0; i < N; i++) if (isP(i) && deg(i) !== 2) for (const j of nb[i]) if (isP(j) && !used.has(key(i, j))) lines.push(walkFrom(i, j));
  for (let i = 0; i < N; i++) if (isP(i)) for (const j of nb[i]) if (isP(j) && !used.has(key(i, j))) lines.push(walkFrom(i, j));
  // een pad loopt ook het plein, het huis of de brug in: verleng elk eindpunt een halve cel naar die buur
  const ends = c => nb[c].find(j => !isP(j) && (w.kind[j] === K.PLEIN || w.kind[j] === K.HOF || w.kind[j] === K.DORS || w.path[j] > 0) && !wet(j));
  for (const L of lines) {
    let pts = L.map(c => [cx(c), cz(c), c]);
    for (const [e, at] of [[L[0], 0], [L[L.length - 1], 1]]) if (deg(e) <= 1) { const j = ends(e); if (j !== undefined) { const p = [(cx(e) + cx(j)) / 2, (cz(e) + cz(j)) / 2, e]; if (at) pts.push(p); else pts.unshift(p); } }
    // steil: geen pad recht de helling op (Thomas 21 dec). Tussen twee padcellen die meer dan ~0,9 m verschillen, slingert het pad in
    // haarspeldbochten (2-6 benen, elk ±20 %), op een smalle bank (terras) met een droog muurtje aan de lage kant; ezels en mensen
    // nemen vanzelf die zigzag. Eenmaal gladgestreken (Chaikin) worden de bochten zacht.
    { const o = [pts[0]]; let kant = 1;
      for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], dy = Math.abs(top[a[2]] - top[b[2]]), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (dy > .9 && d > 1.5 && a[2] !== b[2]) { const m = Math.max(2, Math.min(6, Math.round(dy / .55))), nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d, A = Math.min(1.7, .9 + dy * .35);
          steil.add(a[2]); steil.add(b[2]);
          for (let j = 1; j < m; j++) { const f = j / m; o.push([a[0] + (b[0] - a[0]) * f + nx * A * kant, a[1] + (b[1] - a[1]) * f + nz * A * kant, f < .5 ? a[2] : b[2]]); kant = -kant; } }
        o.push(b); }
      pts = o; }
    // Chaikin, twee keer, eindpunten vast
    for (let it = 0; it < 2; it++) { if (pts.length < 3) break; const o = [pts[0]]; for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25, a[2]], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75, b[2]]); } o.push(pts[pts.length - 1]); pts = o; }
    // fijner bemonsteren (elke ~1,2 m) zodat het lint het terrein volgt
    const S = []; for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2)); for (let q = 0; q < n; q++) S.push([a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n, q / n < .5 ? a[2] : b[2]]); } S.push(pts[pts.length - 1]);
    const side = [];
    for (let k = 0; k < S.length; k++) {
      const a = S[Math.max(0, k - 1)], b = S[Math.min(S.length - 1, k + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1, c = S[k][2];
      const wd = (w.route[c] ? 2.5 : Math.min(2.4, 1.05 + w.path[c] * .06)) * (w.paved[c] ? 1.05 : 1) * (.92 + .16 * Math.sin(k * .7 + c));
      const nx = -tz / l * wd / 2, nz = tx / l * wd / 2;
      const L2 = [S[k][0] + nx * 1.25, S[k][1] + nz * 1.25], R2 = [S[k][0] - nx * 1.25, S[k][1] - nz * 1.25];   // iets breder: de rand rafelt in de shader
      const yL = terrainY(w, terr, L2[0], L2[1]), yM = terrainY(w, terr, S[k][0], S[k][1]), yR = terrainY(w, terr, R2[0], R2[1]);
      if (steil.has(c) && !wet(c)) { // op een terras: het pad ligt dwars vlak; de lage kant krijgt een muurtje van droge steen tot op de grond
        const yb = Math.max(yM, Math.min(yL, yR) + .1), lo = yL < yR ? L2 : R2, ylo = Math.min(yL, yR);
        side.push([[...L2, yb + .05], [S[k][0], S[k][1], yb + .05], [...R2, yb + .05], c]);
        if (yb - ylo > .12) { const ex = lo[0] + (lo[0] - S[k][0]) * .12, ez = lo[1] + (lo[1] - S[k][1]) * .12, sc = rockCol(w.geo[c]).lerp(PAL.pad, .25).multiplyScalar(.9 + hR(k, c) * .15);
          xg.box(ex, ez, ylo - .25, yb + .12, 1.35, .38, Math.atan2(tz, tx), sc, M.DROOG, [Math.max(w.gen[c] || 1, 1), 99], { tag: c, baseY: ylo - .25 }); } }
      else side.push([[...L2, yL + .05], [S[k][0], S[k][1], yM + .05], [...R2, yR + .05], c]);
      // hier en daar wat groen langs de rand (buiten het dorp): lage kussens en struikjes die het pad inbedden
      if (!wet(c) && !dorps(c) && hR(k, c * 3) < .22) { const sd = hR(k, c) < .5 ? 1 : -1, f = 1.25 + .35 + hR(c, k) * .6, gx = S[k][0] + nx * f * sd * 1.0, gz = S[k][1] + nz * f * sd, gy0 = terrainY(w, terr, gx, gz), r0 = .22 + hR(k + 7, c) * .3;
        const gc = new THREE.Color(['#6b7448', '#7d7e52', '#5f6a40', '#8a8458'][Math.floor(hR(c, k + 3) * 4)]).multiplyScalar(.85 + hR(k, c + 5) * .2);
        xg.prism(Array.from({ length: 6 }, (_, q) => [gx + Math.cos(q * 1.047 + k) * r0 * (.8 + hR(q, k) * .4), gz + Math.sin(q * 1.047 + k) * r0 * (.8 + hR(k, q) * .4)]), gy0 - .1, gy0 + r0 * (.8 + hR(c, k + 9) * .6), gc, M.LOOF, [Math.max(w.gen[c] || 1, 1), 99], { tag: c, baseY: gy0 - .1 }); }
    }
    for (let k = 0; k < side.length - 1; k++) {
      const [l0, m0, r0, c0] = side[k], [l1, m1, r1, c1] = side[k + 1];
      if (wet(c0) || wet(c1)) continue;
      const paved = w.paved[c0] || w.paved[c1], col = paved ? PAL.plein.clone().multiplyScalar(.97) : (w.route[c0] ? PAL.pad.clone().multiplyScalar(1.03) : PAL.pad), mat = paved ? M.PLAVEI : M.PAD;
      const g = [Math.max(w.gen[c0] || 1, 1), 99];
      const P = (p, e) => ({ p: [p[0], p[2], p[1]], e });
      const quads = [[P(l0, 1), P(m0, 0), P(m1, 0), P(l1, 1)], [P(m0, 0), P(r0, 1), P(r1, 1), P(m1, 0)]];
      for (const [A, B, Cc, D] of quads) for (const [a, b, c] of [[A, B, Cc], [A, Cc, D]]) {
        const t0 = geo.tag.length; geo.tri(a.p, b.p, c.p, col, mat, g, col, Math.min(a.p[1], b.p[1], c.p[1]) - 2, c0);
        const ux = b.p[0] - a.p[0], uz = b.p[2] - a.p[2], vx = c.p[0] - a.p[0], vz = c.p[2] - a.p[2]; if (ux * vz - uz * vx > 0) { const P9 = geo.p, o = t0 * 9; for (let q = 0; q < 3; q++) { const tmp = P9[o + 3 + q]; P9[o + 3 + q] = P9[o + 6 + q]; P9[o + 6 + q] = tmp; } geo._pe = geo._pe || []; geo._pe.push(a.e, c.e, b.e); } else { geo._pe = geo._pe || []; geo._pe.push(a.e, b.e, c.e); }
      }
    }
  }
  // kruispunten en afslagen buiten het dorp krijgen een teken: een stenen zuil, een blok, of een steenmannetje iets hoger op de helling
  for (let i = 0; i < N; i++) { if (!isP(i) || deg(i) < 3 || dorps(i) || wet(i)) continue;
    let up = -1, uy = -1e9; for (const j of nb[i]) if (!isP(j) && !wet(j) && w.kind[j] !== K.ZEE && top[j] > uy) { uy = top[j]; up = j; } if (up < 0) continue;
    const soort = hR(i, 1) < .35 ? 'zuil' : hR(i, 1) < .6 ? 'blok' : 'hoop', dx = cx(up) - cx(i), dz = cz(up) - cz(i), dl = Math.hypot(dx, dz) || 1, f = soort === 'hoop' ? 2.6 : 1.7;
    const x = cx(i) + dx / dl * f, z = cz(i) + dz / dl * f, y = terrainY(w, terr, x, z), sc = rockCol(w.geo[i]).lerp(new THREE.Color('#cdb790'), .35), gr = [Math.max(w.gen[i] || 1, 1), 99], an = hR(i, 2) * 3;
    if (soort === 'zuil') { xg.box(x, z, y - .3, y + 1.25, .34, .34, an, sc.clone().multiplyScalar(.95), M.DROOG, gr, { tag: i, baseY: y - .3 }); xg.box(x, z, y + 1.25, y + 1.36, .44, .44, an, sc, M.DROOG, gr, { tag: i, baseY: y - .3 }); }
    else if (soort === 'blok') xg.box(x, z, y - .25, y + .55, .75, .5, an, sc.clone().multiplyScalar(.9), M.DROOG, gr, { tag: i, baseY: y - .25 });
    else { let yy = y - .05; for (let q = 0; q < 5; q++) { const r = .42 - q * .07, h = .2 + hR(i, q) * .06; xg.box(x + (hR(q, i) - .5) * .08, z + (hR(i + q, 3) - .5) * .08, yy, yy + h, r * 2, r * 1.6, an + q * .7, sc.clone().multiplyScalar(.85 + hR(q, i + 1) * .2), M.DROOG, gr, { tag: i, baseY: y - .1 }); yy += h; } } }
    { const nP = geo.p.length / 3; geo._pe = geo._pe || []; while (geo._pe.length < nP) geo._pe.push(0);
    for (const k of ['p', 'c', 'm', 'g', 'a', 'b', 'tag', 'sm']) { const A = geo[k], B = xg[k]; for (let q = 0; q < B.length; q++) A.push(B[q]); }
    for (let q = 0; q < xg.p.length / 3; q++) geo._pe.push(0); }
  const g = geo.geometry(), nV = g.attributes.position.count, c2 = new Float32Array(nV * 3), bl = new Float32Array(nV * 2), ao = new Float32Array(nV).fill(.9);
  for (let v = 0; v < nV; v++) { c2[v * 3] = geo._pe ? geo._pe[v] : 0; bl[v * 2] = -1; }
  g.setAttribute('col2', new THREE.Float32BufferAttribute(c2, 3)); g.setAttribute('bl', new THREE.Float32BufferAttribute(bl, 2)); g.setAttribute('ao', new THREE.Float32BufferAttribute(ao, 1));
  return g;
}

/* ---------- stof en pollen in het licht: alleen dichtbij, overdag, rond de camera ---------- */
export function buildMotes(n = 500) {
  const pos = new Float32Array(n * 3), sd = new Float32Array(n);
  for (let k = 0; k < n; k++) { pos.set([Math.random(), Math.random(), Math.random()], k * 3); sd[k] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uCam: { value: new THREE.Vector3() }, uSize: { value: 26 }, uAmt: { value: 0 }, uScale: { value: 800 }, uCol: { value: C('#fff0d0') } },
    vertexShader: `attribute float sd; uniform float uTime, uSize, uScale, uAmt; uniform vec3 uCam; varying float vA;
      void main(){ vec3 p = position * uSize; p += vec3(sin(uTime*.13 + sd*30.)*1.5 + uTime*.25, sin(uTime*.21 + sd*17.)*.8, cos(uTime*.11 + sd*11.)*1.5);
        p = mod(p - uCam + uSize*.5, uSize) + uCam - uSize*.5;   // altijd rond de camera
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; float d = -mv.z;
        vA = uAmt * smoothstep(.5, 3., d) * (1. - smoothstep(uSize*.3, uSize*.5, d)) * (.5 + .5*sin(uTime*1.7 + sd*40.));
        gl_PointSize = (.05 + sd*.05) * uScale / max(.5, d); }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ float r = length(gl_PointCoord - .5)*2.; float a = (1. - r*r) * vA; if (a < .01) discard; gl_FragColor = vec4(uCol*a, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 3;
  return pts;
}

/* ---------- stromend water: rivieren, watervallen, stroomversnellingen, kommen, kanalen ----------
   Elk hoekpunt draagt de stroomrichting en de snelheid van zijn cel; de shader laat het patroon met die snelheid meelopen.
   Snel water krijgt witte strepen en schuim, traag water is glad en spiegelt, een val is een vallend gordijn met nevel onderaan. */
/* bronnen en klein water. bronKlein: per cel 0 (groot water, loopt altijd) .. 1 (kleinste beek, valt in de zomer droog).
   Een levende bron houdt de beek eronder nat: tot 10 cellen stroomaf droogt ze minder. bronPlekken: waar het kommetje ligt,
   aan de voet van de hoogste buurcel (de rotswand waar het water uit komt). */
export function bronKlein(w) {
  if (w._klein) return w._klein;
  const N = w.N, out = new Float32Array(N); let lo = 1e9;
  for (let i = 0; i < N; i++) if (w.kind[i] === K.RIVIER) lo = Math.min(lo, w.acc[i] || 1e9);
  for (let i = 0; i < N; i++) if (w.kind[i] === K.RIVIER && !(w.lake && w.lake[i])) out[i] = Math.max(0, Math.min(1, 1 - Math.log((w.acc[i] || lo) / lo) / Math.log(6)));
  const droog = new Set(w.drySprings || []);
  for (const s of w.springs || []) { if (droog.has(s)) continue; let c = s; for (let k = 0; k < 10 && c >= 0; k++) { out[c] *= .25 + k * .06; c = w.down[c]; } }
  return (w._klein = out);
}
export function bronPlekken(w, terr) {
  const droog = new Set(w.drySprings || []), top = terr.top;
  return (w.springs || []).map(s => { let hi = -1, hy = -1e9; for (const j of w.nb[s]) if (top[j] > hy) { hy = top[j]; hi = j; }
    let dx = 0, dz = 0; if (hi >= 0) { dx = w.cx(hi) - w.cx(s); dz = w.cz(hi) - w.cz(s); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
    const x = w.cx(s) + dx * 1.05, z = w.cz(s) + dz * 1.05; return { cel: s, x, z, y: terrainY(w, terr, x, z), dx, dz, droog: droog.has(s) }; });
}
export function buildRivers(w, terr) {
  const { N, nb, cx, cz } = w, top = terr.top, dirN = terr.dirN;
  const P = [], F = [], X = [];   // positie, stroming (dx, dz, snelheid), effecten (schuim, val, kom/voorde)
  const ford = new Uint8Array(N); for (const b of w.bridges) if (b.type === 'voorde' || b.type === 'stenen') for (const c of b.cells || [b.cell]) ford[c] = 1;
  const flowDir = i => { const j = w.flowTo[i] >= 0 ? w.flowTo[i] : w.down[i]; if (j < 0) return [1, 0]; let dx = cx(j) - cx(i), dz = cz(j) - cz(i); if (w.chan[i] >= 0) { const m = w.chan[i], d2 = w.down[m]; if (d2 >= 0) { dx = cx(d2) - cx(m); dz = cz(d2) - cz(m); } } const l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  const lvl = i => top[i] + .66 - (ford[i] ? .3 : 0);
  const push = (p, f, x) => { P.push(...p); F.push(...f); X.push(...x); };
  const isR = i => i >= 0 && w.kind[i] === K.RIVIER, dn = i => w.flowTo[i] >= 0 ? w.flowTo[i] : w.down[i];
  const narrow = i => !(w.lake && w.lake[i]) && nb[i].filter(isR).length <= 2;
  // klein water valt in de zomer droog: hoe minder water er van boven komt, hoe eerder; een bron houdt de beek eronder nat
  const KL = bronKlein(w), kl3 = i => KL[i] * .38;
  // schuim onder elke val: kolkend wit in de kom, uitdovend over de volgende cellen stroomaf
  const foamC = new Float32Array(N);
  for (let i = 0; i < N; i++) if (w.fall[i]) { let c = w.down[i]; for (let k = 0; k < 4 && isR(c); k++) { foamC[c] = Math.max(foamC[c], 1.5 - k * .38); for (const j of nb[c]) if (isR(j)) foamC[j] = Math.max(foamC[j], 1.1 - k * .38); c = dn(c); } }
  for (let i = 0; i < N; i++) {
    if (w.kind[i] !== K.RIVIER) continue;
    const x = cx(i), z = cz(i), [dx, dz] = flowDir(i), v = w.vel[i] || .15;
    // één doorlopend wateroppervlak: elk hoekpunt krijgt het gemiddelde van alle riviercellen die er samenkomen (behalve over een val)
    const wy = k => { let s = lvl(i), n = 1; for (const m of [k, (k + 1) % 6]) { const j = dirN[i * 6 + m]; if (j >= 0 && w.kind[j] === K.RIVIER && !((w.fall[i] && w.down[i] === j) || (w.fall[j] && w.down[j] === i))) { s += lvl(j); n++; } } return s / n; };
    let cY = 0; for (let k = 0; k < 6; k++) cY += wy(k); cY /= 6;
    const fx = [Math.max(foamC[i], w.rapid[i] ? 1 : w.fall[i] ? .8 : 0), 0, (w.pool[i] || foamC[i] > 1.2 ? 1 : ford[i] ? 2 : 0) + kl3(i)];
    if (narrow(i)) { /* smalle rivier: een doorlopend lint (hieronder) in plaats van een rij zeshoeken */ } else
    for (let k = 0; k < 6; k++) {
      const k2 = (k + 1) % 6, [ax, az] = CXZ(x, z, k), [bx, bz] = CXZ(x, z, k2);
      push([x, cY, z, bx, wy(k2), bz, ax, wy(k), az], [dx, dz, v, dx, dz, v, dx, dz, v], [...fx, ...fx, ...fx]);
    }
    // de val: een gordijn van water over de rand naar de kom
    if (w.fall[i]) {
      const d = w.down[i]; if (d < 0) continue; const m = dirN.slice(i * 6, i * 6 + 6).indexOf(d); if (m < 0) continue;
      const [Ax, Az] = CXZ(x, z, (m + 5) % 6), [Bx, Bz] = CXZ(x, z, m), y0 = lvl(i), y1 = lvl(d) - .2;
      const sx = [1, 1, 0], ax2 = (Ax + Bx) / 2, az2 = (Az + Bz) / 2, ox = (cx(d) - x) * .08, oz = (cz(d) - z) * .08;
      // twee lagen: de rand buigt eerst iets naar voren
      const Ax2 = Ax + ox, Az2 = Az + oz, Bx2 = Bx + ox, Bz2 = Bz + oz;
      for (const [p, q] of [[[Ax, y0, Az, Bx, y0, Bz, Bx2, y1, Bz2], 0], [[Ax, y0, Az, Bx2, y1, Bz2, Ax2, y1, Az2], 0]]) { push(p, [ox, oz, 1, ox, oz, 1, ox, oz, 1], [...sx, ...sx, ...sx]); push([p[0], p[1], p[2], p[6], p[7], p[8], p[3], p[4], p[5]], [ox, oz, 1, ox, oz, 1, ox, oz, 1], [...sx, ...sx, ...sx]); }
    }
  }
  // De rivier als lint: elke tak loopt van zijn bovenste cel door de celmiddens tot in zee of tot hij in een andere tak
  // uitkomt. Het lint wordt afgerond (Chaikin), is breder waar meer water komt en daalt mee met de bedding. Bij een val
  // breekt het lint aan de rand; onderaan begint het opnieuw, wit van schuim dat over een paar cellen uitdooft.
  { const seen = new Uint8Array(N), wid = i => Math.min(3.6, 1.5 + 1.1 * Math.sqrt((w.acc[i] || 1) / 2000));
    for (let s0 = 0; s0 < N; s0++) {
      if (!isR(s0) || (w.lake && w.lake[s0]) || seen[s0]) continue;
      if (nb[s0].some(j => isR(j) && dn(j) === s0 && !(w.lake && w.lake[j]))) continue;
      const cells = [s0]; seen[s0] = 1; let c = dn(s0);
      for (let q = 0; q < 600 && c >= 0; q++) { cells.push(c); if (!isR(c) || seen[c]) break; seen[c] = 1; c = dn(c); }
      // punten: [x, y, z, breedte, snelheid, schuim, smal, klein]
      const segs = []; let cur = [], foamFrom = -1;
      const pt = (i, y) => [cx(i), y, cz(i), wid(i), w.vel[i] || .15, 0, narrow(i) ? 1 : 0, kl3(i)];
      for (let k = 0; k < cells.length; k++) {
        const i = cells[k];
        if (!isR(i)) { const last = cur[cur.length - 1]; if (last) { const sea = w.kind[i] === K.ZEE; cur.push([(last[0] + cx(i)) / 2 * .5 + cx(i) * .5, sea ? .03 : last[1], (last[2] + cz(i)) / 2 * .5 + cz(i) * .5, last[3] * 1.2, last[4], 0, 1, last[7]]); } break; }
        const p = pt(i, lvl(i)); if (foamFrom >= 0) { p[5] = Math.max(0, 1.3 - (k - foamFrom) * .38); }
        cur.push(p);
        const j = cells[k + 1];
        if (j !== undefined && w.fall[i] && w.down[i] === j && isR(j)) {   // de val: lint stopt aan de rand en begint onderaan opnieuw
          const ex = (cx(i) + cx(j)) / 2, ez = (cz(i) + cz(j)) / 2;
          cur.push([ex, lvl(i), ez, wid(i), 1, .3, 1, kl3(i)]); segs.push(cur);
          cur = [[ex + (cx(j) - cx(i)) * .06, lvl(j), ez + (cz(j) - cz(i)) * .06, wid(j) * 1.15, 1, 1.5, 1, kl3(j)]]; foamFrom = k + 1;
        } else if (k + 1 < cells.length && isR(j) && seen[j] && k + 1 === cells.length - 1) { cur.push(pt(j, lvl(j))); }
      }
      if (cur.length) segs.push(cur);
      for (let sg of segs) {
        if (sg.length < 2) continue;
        for (let it = 0; it < 2; it++) { const o = [sg[0]]; for (let k = 0; k + 1 < sg.length; k++) { const a = sg[k], b = sg[k + 1]; o.push(a.map((v, q) => v * .75 + b[q] * .25), a.map((v, q) => v * .25 + b[q] * .75)); } o.push(sg[sg.length - 1]); sg = o; }
        for (let k = 0; k + 1 < sg.length; k++) {
          const a = sg[k], b = sg[k + 1]; if (a[6] < .5 && b[6] < .5) continue;   // in brede stukken liggen de zeshoeken al
          const tan = (q) => { const p0 = sg[Math.max(0, q - 1)], p1 = sg[Math.min(sg.length - 1, q + 1)]; let dx = p1[0] - p0[0], dz = p1[2] - p0[2]; const l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
          const [tax, taz] = tan(k), [tbx, tbz] = tan(k + 1);
          const La = [a[0] - taz * a[3] / 2, a[1], a[2] + tax * a[3] / 2], Ra = [a[0] + taz * a[3] / 2, a[1], a[2] - tax * a[3] / 2];
          const Lb = [b[0] - tbz * b[3] / 2, b[1], b[2] + tbx * b[3] / 2], Rb = [b[0] + tbz * b[3] / 2, b[1], b[2] - tbx * b[3] / 2];
          const fa = [tax, taz, a[4]], fb = [tbx, tbz, b[4]], xa = [Math.min(1.5, a[5] + (a[4] > .5 ? .6 : 0)), 0, (a[5] > .9 ? 1 : 0) + a[7]], xb = [Math.min(1.5, b[5] + (b[4] > .5 ? .6 : 0)), 0, (b[5] > .9 ? 1 : 0) + b[7]];
          push([...La, ...Ra, ...Rb], [...fa, ...fa, ...fb], [...xa, ...xa, ...xb]);
          push([...La, ...Rb, ...Lb], [...fa, ...fb, ...fb], [...xa, ...xb, ...xb]);
        }
      }
    } }
  // de pluim: troebel rivierwater dat zich voor de monding in zee uitspreidt
  for (const m of w.mouths || []) {
    if (m.cliff) continue; const mx = cx(m.cell), mz = cz(m.cell);
    for (let i = 0; i < N; i++) { if (w.kind[i] !== K.ZEE) continue; const d = w.hexDist(i, m.sea); if (d > 4) continue;
      const x = cx(i), z = cz(i); let dx = x - mx, dz = z - mz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const fade = Math.max(0, 1 - d / 4.5), f = [dx, dz, .15], e = [fade, 0, 5];
      for (let k = 0; k < 6; k++) { const [ax, az] = CXZ(x, z, k), [bx, bz] = CXZ(x, z, (k + 1) % 6); push([x, .02, z, bx, .02, bz, ax, .02, az], [...f, ...f, ...f], [...e, ...e, ...e]); } }
  }
  // seizoensbeken: in de winter en de lente loopt er water door de droge beddingen
  for (let i = 0; i < N; i++) {
    if (w.kind[i] !== K.BEDDING) continue;
    const x = cx(i), z = cz(i), j = w.down[i]; let dx = 1, dz = 0; if (j >= 0) { dx = cx(j) - x; dz = cz(j) - z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
    const yb = top[i] + .22, f = [dx, dz, .35], e = [.4, 0, 4], r = .82;
    for (let k = 0; k < 6; k++) { const [ax, az] = CXZ(x, z, k), [bx, bz] = CXZ(x, z, (k + 1) % 6); push([x, yb, z, x + (bx - x) * r, yb, z + (bz - z) * r, x + (ax - x) * r, yb, z + (az - z) * r], [...f, ...f, ...f], [...e, ...e, ...e]); }
  }
  // kanalen: een smal lint water in een stenen goot
  for (const ch of w.channels || []) {
    const pts = ch.cells.map(c => [cx(c), cz(c), c]);
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, az, ca] = pts[k], [bx, bz, cb] = pts[k + 1], L = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz * .28, nz = dx * .28;
      const ya = Math.max(terrainY(w, terr, ax, az), groundY(w.lev[ca])) + .42, yb = Math.max(terrainY(w, terr, bx, bz), groundY(w.lev[cb])) + .42;
      const yb2 = Math.min(ya, yb);   // water loopt nooit bergop
      const f = [dx, dz, .45], e = [0, 0, 3];
      push([ax + nx, ya, az + nz, ax - nx, ya, az - nz, bx - nx, yb2, bz - nz], [...f, ...f, ...f], [...e, ...e, ...e]);
      push([ax + nx, ya, az + nz, bx - nx, yb2, bz - nz, bx + nx, yb2, bz + nz], [...f, ...f, ...f], [...e, ...e, ...e]);
    }
  }
  // bronnen: een klein stil kommetje aan de voet van de rotswand (een opgedroogde bron heeft geen water)
  for (const b of bronPlekken(w, terr)) if (!b.droog) { const f = [1, 0, .03], e = [0, 0, 1]; for (let k = 0; k < 10; k++) { const a0 = k / 10 * 6.283, a1 = (k + 1) / 10 * 6.283; push([b.x, b.y + .3, b.z, b.x + Math.cos(a1) * .72, b.y + .3, b.z + Math.sin(a1) * .72, b.x + Math.cos(a0) * .72, b.y + .3, b.z + Math.sin(a0) * .72], [...f, ...f, ...f], [...e, ...e, ...e]); } }
  // bekkens (stil water) en de goot op het aquaduct van de noria
  for (const o of w.works) {
    if (o.basin) { const { x, z, y, r } = o.basin, f = [1, 0, .03], e = [0, 0, 1]; for (let k = 0; k < 10; k++) { const a0 = k / 10 * 6.283, a1 = (k + 1) / 10 * 6.283; push([x, y, z, x + Math.cos(a1) * r, y, z + Math.sin(a1) * r, x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], [...f, ...f, ...f], [...e, ...e, ...e]); } }
    if (o.aq) { const { x0, z0, x1, z1, y0, y1 } = o.aq, L = Math.hypot(x1 - x0, z1 - z0) || 1, dx = (x1 - x0) / L, dz = (z1 - z0) / L, nx = -dz * .3, nz = dx * .3, f = [dx, dz, .5], e = [0, 0, 3];
      push([x0 + nx, y0, z0 + nz, x0 - nx, y0, z0 - nz, x1 - nx, y1, z1 - nz], [...f, ...f, ...f], [...e, ...e, ...e]); push([x0 + nx, y0, z0 + nz, x1 - nx, y1, z1 - nz, x1 + nx, y1, z1 + nz], [...f, ...f, ...f], [...e, ...e, ...e]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(F, 3)); g.setAttribute('aFx', new THREE.Float32BufferAttribute(X, 3));
  g.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: U.uTime, uFlowMul: U.uFlowMul, uBedWater: U.uBedWater, uZomerDroog: U.uZomerDroog, uKlem: U.uKlem, uKlemOn: U.uKlemOn, uRain: U.uRain, uSunDir: U.uSunDir, uSkyTop: U.uSkyTop, uSunHaze: U.uSunHaze, uFogCol: { value: C('#ddd') }, uFogDen: { value: .002 }, uNight: { value: 0 }, uHor: { value: C('#ece2d0') } },
    vertexShader: `attribute vec3 aFlow; attribute vec3 aFx; varying vec3 vP; varying vec3 vF; varying vec3 vX;
      void main(){ vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vF = aFlow; vX = aFx; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `
      uniform float uTime, uFogDen, uNight, uFlowMul, uBedWater, uRain, uZomerDroog, uKlemOn; uniform vec4 uKlem; uniform vec3 uSunDir, uSkyTop, uSunHaze, uFogCol, uHor; varying vec3 vP; varying vec3 vF; varying vec3 vX;
      float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      void main(){
        if (uKlemOn > .5 && (vP.x < uKlem.x || vP.x > uKlem.y || vP.z < uKlem.z || vP.z > uKlem.w)) discard;
        if (vX.z > 3.5 && uBedWater < .02) discard;
        float kl = vX.z < 3.5 ? clamp((vX.z - floor(vX.z + .5)) / .38, 0., 1.) : 0., droog = uZomerDroog * kl;
        if (droog > .97) discard;
        float t = uTime, vel = clamp(vF.z * uFlowMul, 0., 1.) * (1. - droog * .85);
        vec3 V = normalize(cameraPosition - vP), Ld = normalize(uSunDir);
        float lit = (.55 + .45 * max(Ld.y, 0.)) * (1. - uNight * .75);
        vec3 c; float a;
        if (vX.z > 4.5) {   // pluim voor de monding: zand en slib kleuren het zeewater
          float n1 = vn(vP.xz * .12 - vF.xy * t * .3), n2 = vn(vP.xz * .5 + 3.);
          c = mix(vec3(.62, .66, .55), vec3(.70, .64, .48), n2) * lit;
          a = vX.x * (.35 + .25 * n1) * (.45 + .4 * uFlowMul) * smoothstep(.15, .5, n1 * .7 + vX.x * .6);
        } else if (vX.y > .5) {   // vallend water: strepen die naar beneden schieten, wit waar het breekt
          vec2 d = normalize(vF.xy + 1e-4); float u = dot(vP.xz, vec2(-d.y, d.x));
          float s1 = vn(vec2(u * 3.1, vP.y * .9 + t * 5.5)), s2 = vn(vec2(u * 7.3 + 3., vP.y * 1.7 + t * 7.));
          float streak = smoothstep(.35, .8, s1 * .6 + s2 * .4);
          c = mix(vec3(.62, .78, .80), vec3(.97, .98, .97), .45 + .5 * streak) * lit;
          float zij = 1. - pow(abs(fract(u * .35) - .5) * 2., 6.) * .6;   // de gordijnen dunnen uit naar de randen
          a = (.28 + .66 * streak) * zij * (1. - droog * .9);   // tussen de strepen zie je de rots erdoor
        } else {
          vec2 d = normalize(vF.xy + 1e-4), pp = vec2(-d.y, d.x); vec2 uv = vec2(dot(vP.xz, d), dot(vP.xz, pp));
          float sp = .35 + vel * 3.2;
          float n1 = vn(vec2(uv.x * .55 - t * sp, uv.y * 1.4)), n2 = vn(vec2(uv.x * 1.6 - t * sp * 1.25, uv.y * 3.)), n3 = vn(vec2(uv.x * 4.2 - t * sp * 1.5, uv.y * 6.));
          float rough = .15 + vel * .9;
          vec3 N = normalize(vec3(((n1 - .5) * .6 + (n2 - .5) * .35 + (n3 - .5) * .2) * rough, 1., ((n2 - .5) * .5 + (n3 - .5) * .3) * rough));
          N.xz = N.x * d + N.z * pp;
          float shallow = vX.z > 1.5 && vX.z < 2.5 ? 1. : 0., canal = vX.z > 2.5 ? 1. : 0., pool = vX.z > .5 && vX.z < 1.5 ? 1. : 0.;
          c = mix(vec3(.42, .62, .58), vec3(.24, .46, .50), pool * .8);
          c = mix(c, vec3(.62, .70, .60), shallow * .6);
          c = mix(c, vec3(.45, .58, .55), canal);
          float fres = pow(1. - max(dot(N, V), 0.), 4.);
          c = mix(c, mix(uHor, uSkyTop, .4), .12 + .5 * fres) * lit;
          float spec = pow(max(dot(reflect(-Ld, N), V), 0.), mix(220., 60., vel)) * smoothstep(-.05, .15, Ld.y);
          c += uSunHaze * spec * (1.2 + vel) * (1. - uNight);
          // schuim: strepen en vlokken die met de stroom meegaan, waar het water snel is of uit een val komt
          float foamA = vX.x * smoothstep(.55, .85, n2 * .6 + n3 * .5) + pool * smoothstep(.5, .8, vn(vec2(uv.x * 2. - t * .8, uv.y * 2.)) ) * .7;
          foamA += smoothstep(.62, .9, n3) * vel * .35;
          foamA += clamp(vX.x - .7, 0., .8) * (.55 + .45 * smoothstep(.3, .7, n1 * .5 + n2 * .5));   // kolkend wit onder een val
          c = mix(c, vec3(.95, .96, .94) * lit, clamp(foamA, 0., 1.) * .85);
          a = mix(.74, .92, pool) - shallow * .32 + foamA * .25;   // helder: de bedding schemert erdoor, kommen dieper en donkerder
          if (droog > 0.) { a *= smoothstep(0., .22, vn(vP.xz * .35) - droog * .8 + .18); c = mix(c, vec3(.5, .52, .42) * lit, droog * .4); }   // zomer: enkel plassen in de kommen
          if (vX.z > 3.5) { float lace = smoothstep(.25, .6, vn(vP.xz * .4) + uBedWater * .6 - .3); a *= uBedWater * lace; c = mix(c, vec3(.62, .58, .48) * lit, .35); }   // troebel en ondiep
          c *= 1. - uRain * .15; float ring = uRain * smoothstep(.93, .99, vn(vP.xz * 3. + floor(t * 6.) * 7.1)); c = mix(c, vec3(.9) * lit, ring * .5);
        }
        float dist = length(vP - cameraPosition), od = uFogDen * dist; float fog = 1. - exp(-od * od);
        gl_FragColor = vec4(mix(c, uFogCol, fog), clamp(a, 0., 1.));
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 3;
  // nevel onderaan de vallen
  const sp = [];
  for (let i = 0; i < N; i++) if (w.fall[i]) { const d = w.down[i]; if (d < 0) continue; for (let k = 0; k < 60; k++) { const t = Math.random() * .9; sp.push((cx(i) + cx(d)) / 2 + (cx(d) - cx(i)) * t * .5 + (Math.random() - .5) * 2.4, lvl(d), (cz(i) + cz(d)) / 2 + (cz(d) - cz(i)) * t * .5 + (Math.random() - .5) * 2.4, Math.random(), w.fall[i]); } }
  const sg = new THREE.BufferGeometry(), arr = new Float32Array(sp.length / 5 * 3), sd = new Float32Array(sp.length / 5 * 2);
  for (let k = 0; k < sp.length / 5; k++) { arr.set(sp.slice(k * 5, k * 5 + 3), k * 3); sd[k * 2] = sp[k * 5 + 3]; sd[k * 2 + 1] = sp[k * 5 + 4]; }
  sg.setAttribute('position', new THREE.BufferAttribute(arr, 3)); sg.setAttribute('sd', new THREE.BufferAttribute(sd, 2));
  const smat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uScale: { value: 800 }, uNight: { value: 0 } },
    vertexShader: `attribute vec2 sd; uniform float uTime, uScale; varying float vA; void main(){ float l = fract(uTime * .35 + sd.x); vec3 p = position + vec3(sin(sd.x*40.)*l*1.5, l * (1.2 + sd.y * .35), cos(sd.x*31.)*l*1.5);
      vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; float d = -mv.z; vA = (1. - l) * smoothstep(0., .15, l) * .45 * (1. - smoothstep(150., 300., d)); gl_PointSize = (1.2 + l * 2.5) * uScale / max(1., d); }`,
    fragmentShader: `uniform float uNight; varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = (1. - smoothstep(.2, 1., r)) * vA; if (a < .01) discard; gl_FragColor = vec4(vec3(.96, .97, .97) * (1. - uNight * .7), a); }` });
  const spray = new THREE.Points(sg, smat); spray.frustumCulled = false; spray.renderOrder = 2;
  const group = new THREE.Group(); group.add(mesh, spray);
  return { group, mat, smat };
}

/* ---------- schepradwielen: draaien met de stroom (molen) of tillen water op (noria) ---------- */
export function buildWheels(wheels) {
  const group = new THREE.Group(), mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true })), list = [];
  for (const wh of wheels) {
    const g = new Geo(), r = wh.r, n = wh.big ? 16 : 10, wood = PAL.hout.clone(), dark = PAL.hout.clone().multiplyScalar(.7), gr = [wh.gen, 99];
    // plat opgebouwd in het xz-vlak, daarna rechtop gezet; de as is dan de lokale z
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.283, am = (k + .5) / n * 6.283, seg = 2 * r * Math.sin(Math.PI / n) + .05;
      for (const s of [-1, 1]) g.box(Math.cos(am) * r * .96, Math.sin(am) * r * .96, s * wh.wd / 2 - .06, s * wh.wd / 2 + .06, seg, .16, am + Math.PI / 2, wood, M.HOUT, gr, { tag: -10 });
      g.box(Math.cos(a) * r, Math.sin(a) * r, -wh.wd / 2, wh.wd / 2, .5, .1, a, dark, M.HOUT, gr, { tag: -10 });                       // schoep
      if (wh.big) g.box(Math.cos(am) * (r - .1), Math.sin(am) * (r - .1), -.18, .18, .3, .3, 0, PAL.klei || C('#a86a46'), M.HOUT, gr, { tag: -10 });   // kruik
      if (k % (wh.big ? 2 : 1) === 0) for (const s of [-1, 1]) g.box(Math.cos(a) * r * .48, Math.sin(a) * r * .48, s * wh.wd / 2 - .05, s * wh.wd / 2 + .05, r * .96, .1, a, wood, M.HOUT, gr, { tag: -10 });
    }
    g.box(0, 0, -wh.wd / 2 - .5, wh.wd / 2 + .5, .3, .3, 0, dark, M.HOUT, gr, { tag: -10 });   // as
    const geo = g.geometry(); geo.rotateX(Math.PI / 2);   // wiel in het xy-vlak, as langs z
    const m = new THREE.Mesh(geo, mat); m.castShadow = true;
    const pivot = new THREE.Group(); pivot.position.set(wh.x, wh.y, wh.z); pivot.rotation.y = -wh.fa; pivot.add(m); group.add(pivot);
    list.push({ m, spd: wh.spd });
  }
  return { group, update(dt) { for (const it of list) it.m.rotation.z -= dt * it.spd; } };
}

/* ---------- regen: strepen rond de camera ---------- */
export function buildRain(n = 2600) {
  const pos = new Float32Array(n * 2 * 3), sd = new Float32Array(n * 2 * 2);
  for (let k = 0; k < n; k++) { const x = (Math.random() - .5) * 70, z = (Math.random() - .5) * 70, y = Math.random() * 40, r = Math.random();
    pos.set([x, y, z, x, y, z], k * 6); sd.set([r, 0, r, 1], k * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 2));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uRain: U.uRain, uCam: { value: new THREE.Vector3() }, uCol: { value: C('#c9ccd0') }, uFlake: { value: 0 }, uWindV: { value: new THREE.Vector2(.12, 0) } },
    vertexShader: `attribute vec2 sd; uniform float uTime, uFlake; uniform vec2 uWindV; uniform vec3 uCam; varying float vA; uniform float uRain;
      void main(){ vec3 p = position; float sp = mix(22., 2.2, uFlake); p.y = mod(p.y - uTime * sp * (.8 + sd.x * .4), 40.) - 6.; p.xz += p.y * uWindV * mix(1., 4., uFlake); p.x += uFlake * sin(uTime * 1.3 + sd.x * 40.) * .6; p.y += sd.y * mix(3., .09, uFlake);
        vec3 q = p; q.xz = uCam.xz + mod(p.xz - uCam.xz + 35., 70.) - 35.; q.y += uCam.y;
        vec4 mv = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mv; vA = uRain * step(sd.x, uRain * 1.1) * mix(.55, .9, uFlake) * (1. - smoothstep(60., 160., -mv.z)); }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ if (vA < .01) discard; gl_FragColor = vec4(uCol, vA); }` });
  const m = new THREE.LineSegments(g, mat); m.frustumCulled = false; m.renderOrder = 3;
  return { mesh: m, mat };
}

/* ---------- het werk van het jaar: schoven op de akker, stro op de dorsvloer, netten onder de olijfbomen, ploegen in de herfst ---------- */
export function buildSeasonal(w, terr, R) {
  const group = new THREE.Group(), mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true })), sets = [];
  const mk = (win, fill) => { const g = new Geo(); fill(g); const m = new THREE.Mesh(g.geometry(), mat); m.castShadow = m.receiveShadow = true; m.visible = false; group.add(m); sets.push({ m, win }); };
  const Y = (x, z) => terrainY(w, terr, x, z);
  const straw = C('#d6b56c'), strawD = C('#b8954e'), net = C('#3d3a32'), basket = C('#8a6a44');
  // graanoogst (eind mei tot begin juli): schoven in rijen, langs de voren
  mk([4.7, 6.6], g => { for (const f of w.fields) for (const c of f.cells) { if (w.kind[c] !== K.AKKER || w.crop[c] === 1 || R() < .4) continue; const a = w.fieldAng[c];
    for (let k = 0; k < 4; k++) { const u = (k - 1.5) * .7, x = w.cx(c) + Math.cos(a) * u + (R() - .5) * .3, z = w.cz(c) + Math.sin(a) * u + (R() - .5) * .3, y = Y(x, z);
      g.prism(Array.from({ length: 5 }, (_, q) => [x + Math.cos(q * 1.257) * .22, z + Math.sin(q * 1.257) * .22]), y - .05, y + .75, (k & 1 ? straw : strawD).clone().multiplyScalar(.9 + R() * .15), M.HOUT, [f.gen || 1, 99], { tag: -10 }); } } });
  // dorsen (juni tot augustus): een stapel stro naast de vloer, een hoop graan in het midden
  mk([5.8, 8.4], g => { for (const v of w.villages) { const c = v.threshing; if (c === undefined || c < 0) continue; const x = w.cx(c), z = w.cz(c), y = Y(x, z);
    g.prism(Array.from({ length: 7 }, (_, q) => [x + 2.1 + Math.cos(q * .9) * 1.1, z + Math.sin(q * .9) * 1.1]), y - .1, y + 1.5, straw, M.HOUT, [v.founded + 1, 99], { tag: -10 });
    g.prism(Array.from({ length: 7 }, (_, q) => [x + 2.1 + Math.cos(q * .9) * .6, z + Math.sin(q * .9) * .6]), y + 1.5, y + 2.1, strawD, M.HOUT, [v.founded + 1, 99], { tag: -10 });
    g.prism(Array.from({ length: 8 }, (_, q) => [x + Math.cos(q * .785) * .7, z + Math.sin(q * .785) * .7]), y - .05, y + .35, C('#c9a860'), M.HOUT, [v.founded + 1, 99], { tag: -10 }); } });
  // olijfoogst (november, december): donkere netten onder de bomen, manden ernaast
  mk([10.3, 12.5], g => { let n = 0; for (const t2 of w.trees) { if (t2.type !== 0 || n > 400 || R() < .45) continue; n++; const r = 2.1 * t2.s;
    const pts = Array.from({ length: 8 }, (_, q) => [t2.x + Math.cos(q * .785) * r * (.85 + R() * .25), t2.z + Math.sin(q * .785) * r * (.85 + R() * .25)]), y = Y(t2.x, t2.z);
    g.prism(pts, y - .05, y + .06, net.clone().multiplyScalar(.9 + R() * .2), M.HOUT, [t2.gen || 0, 99], { tag: -10 });
    if (R() < .5) { const bx = t2.x + r + .3, bz = t2.z; g.prism(Array.from({ length: 6 }, (_, q) => [bx + Math.cos(q * 1.05) * .28, bz + Math.sin(q * 1.05) * .28]), Y(bx, bz) - .05, Y(bx, bz) + .45, basket, M.HOUT, [t2.gen || 0, 99], { tag: -10 }); } } });
  // ploegen (oktober, november): een span ossen met de boer erachter, heen en weer langs de voren
  const teams = [];
  { const ox = shape([{ ico: 1, det: 1, s: [.75, .42, .34], t: [0, .95, 0], c: '#ffffff' }, { ico: 1, s: [.22, .2, .17], t: [.78, 1.0, 0], c: '#ffffff' }, ...[[-.45, -.18], [-.45, .18], [.45, -.18], [.45, .18]].map(([a, b]) => ({ cyl: 1, seg: 4, s: [.07, .62, .07], t: [a, .3, b], c: '#ffffff' })), { s: [.06, .06, .9], t: [.9, 1.25, .32], c: '#4a3a2a' }]);
    const man = shape([{ cyl: 1, rt: .55, seg: 6, s: [.28, 1.25, .28], t: [0, .62, 0], c: '#8a7356' }, { ico: 1, s: [.14, .17, .14], t: [0, 1.42, 0], c: '#c8946c' }, { s: [1.2, .06, .06], t: [.7, .6, 0], rot: -.3, c: '#4a3a2a' }]);
    const fields = w.fields.filter(f => f.cells.some(c => w.kind[c] === K.AKKER && w.crop[c] !== 1));
    const pick = []; for (const v of w.villages) { const f = fields.find(f => f.village === v.id && !w.villages[v.id].decline); if (f) pick.push(f); }
    const oxM = new THREE.InstancedMesh(ox, mat, Math.max(1, pick.length * 2)), manM = new THREE.InstancedMesh(man, mat, Math.max(1, pick.length));
    for (let k = 0; k < pick.length * 2; k++) oxM.setColorAt(k, [C('#8a6a4e'), C('#6e5440'), C('#a08060')][k % 3]); for (let k = 0; k < pick.length; k++) manM.setColorAt(k, C('#ffffff'));
    oxM.castShadow = manM.castShadow = true; oxM.frustumCulled = manM.frustumCulled = false; oxM.visible = manM.visible = false; group.add(oxM, manM);
    for (const f of pick) { const cs = f.cells.filter(c => w.kind[c] === K.AKKER); const a = w.fieldAng[cs[0]]; let cx0 = 0, cz0 = 0; for (const c of cs) { cx0 += w.cx(c); cz0 += w.cz(c); } teams.push({ x: cx0 / cs.length, z: cz0 / cs.length, a, L: Math.min(9, 2 + Math.sqrt(cs.length) * 2.2), gen: f.gen || 1 }); }
    sets.push({ m: oxM, win: [9.4, 11.6] }); sets.push({ m: manM, win: [9.4, 11.6] });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
    group.userData.plough = (t, hr) => {
      if (!oxM.visible) return; let n = 0, nm = 0;
      teams.forEach((tm, k) => { if (hr < 7 || hr > 17.5) return; const per = tm.L * 2 / .7, u = ((t + k * 13) % per) / per, back = u > .5, s = back ? 1 - (u - .5) * 2 : u * 2, row = Math.floor((t + k * 13) / per) % 5 - 2;
        const along = (s - .5) * tm.L, side = row * 1.1, dir = tm.a + (back ? Math.PI : 0);
        const bx = tm.x + Math.cos(tm.a) * along - Math.sin(tm.a) * side, bz = tm.z + Math.sin(tm.a) * along + Math.cos(tm.a) * side;
        for (const o of [-.45, .45]) { const x = bx - Math.sin(tm.a) * o, z = bz + Math.cos(tm.a) * o; e.set(0, -dir, 0); q.setFromEuler(e); m4.compose(v.set(x, Y(x, z) + Math.abs(Math.sin(t * 4 + o)) * .03, z), q, sc); oxM.setMatrixAt(n++, m4); }
        const mx = bx - Math.cos(dir) * 2.2, mz = bz - Math.sin(dir) * 2.2; e.set(.12, -dir, 0); q.setFromEuler(e); m4.compose(v.set(mx, Y(mx, mz), mz), q, sc); manM.setMatrixAt(nm++, m4); });
      oxM.count = n; manM.count = nm; oxM.instanceMatrix.needsUpdate = manM.instanceMatrix.needsUpdate = true; };
  }
  const inWin = (mo, [a, b]) => a <= b ? mo >= a && mo < b : mo >= a || mo < b;
  return { group, update(mo, t, hr) { for (const s2 of sets) s2.m.visible = inWin(mo, s2.win); group.userData.plough(t, hr); } };
}

/* ---------- lantaarns: wie na het donker onderweg is, draagt licht ---------- */
export function buildLanterns(max = 120) {
  const pos = new Float32Array(max * 3), seed = new Float32Array(max).map(() => Math.random());
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1)); g.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uNight: { value: 0 }, uScale: { value: 800 } },
    vertexShader: `attribute float seed; uniform float uTime, uNight, uScale; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
      float fl = .75 + .25 * sin(uTime * 13. + seed * 50.) * sin(uTime * 7.1 + seed * 9.); vA = uNight * fl; gl_PointSize = 1.6 * uScale / max(1., -mv.z) * (.85 + .15 * fl); }`,
    fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = (exp(-r * r * 5.) + .5 * exp(-r * r * 40.)) * vA; if (a < .01) discard; gl_FragColor = vec4(vec3(1., .66, .3) * a, a); }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 4;
  return { pts, mat, update(people, night) { let n = 0; if (night > .15) for (const p of people) { if (n >= max) break; if (!p._pos || !['loop', 'heen', 'terug', 'hoeden'].includes(p._doing)) continue; if ((p._h & 3) === 3) continue; pos.set([p._pos[0] + .3, p._pos[1] + 1.05 * (p._sc || 1), p._pos[2]], n * 3); n++; }
    g.setDrawRange(0, n); g.attributes.position.needsUpdate = true; } };
}

/* ---------- lopers voor het spel: mensen en ezels die een route volgen, met een last (steen, hout, zand, water) ---------- */
// lopers.zet(lijst): lijst van { id, soort: 'mens'|'ezel', route: [cellen], last, snelheid (m/s), heenEnTerug, kleur }; update(dt) laat ze lopen
// wie loopt waar in een trekkende groep: geeft per lid een plaats in de rij (0 = voorop), of 'kind' / 'apart'
function loopOrde(leden) {
  const rang = m => { const wie = m.wie || {}, r = wie.rol, lt = wie.leeftijd ?? 30;
    if (m.soort === 'ezel') return 1.5;
    if (r === 'begeleider') return 'apart';
    if (r === 'kind' || lt < 11) return 'kind';
    if (r === 'oudste' || lt >= 60) return 9 + lt / 100;
    if (!wie.vrouw && (r === 'houthakker' || r === 'verkenner' || m.last === 'hout')) return 0 + (wie.bouw ? 1 - wie.bouw : .5);
    if (!wie.vrouw) return 2 + (m.last ? .5 : 0);
    return 4 + (m.last ? 0 : .5); };
  const r = leden.map((m, k) => [k, rang(m)]), rij = r.filter(([, v]) => typeof v === 'number').sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const plaats = []; r.forEach(([k, v]) => { if (typeof v !== 'number') plaats[k] = v; }); rij.forEach(([k], i) => { plaats[k] = i; });
  return { plaats, rij: Math.max(1, rij.length) };
}
export function buildLopers(w, terr, max = 200) {
  /* Lopers: mensen, ezels, karren en groepen die een route volgen.
     { id, soort: 'mens'|'ezel'|'kar'|'groep', route: [cellen], snelheid, heenEnTerug, last, kleur,
       trek: 'ezel'|'os' (kar), leden: [{ soort, last, kleur }] (groep: in een rij achter elkaar, bij aankomst verspreid),
       werk: { x, z, hoek, soort: 'hakken'|'metselen'|'dragen'|'vlechten'|'graven' } (staat stil en werkt) } */
  const mat = pootMat(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const mule = shape(ANIMAL.ezel()), ox = shape(ANIMAL.os());
  const box = shape([{ s: [.42, .3, .42], t: [0, .15, 0], c: '#ffffff' }]);
  // de kar: een bak op een as, twee lange disselbomen naar voren
  const kar = shape([{ s: [1.9, .14, 1.25], t: [0, .78, 0], c: '#7a5a3a', m: M.HOUT }, { s: [1.9, .32, .07], t: [0, 1.0, .6], c: '#6d5034', m: M.HOUT }, { s: [1.9, .32, .07], t: [0, 1.0, -.6], c: '#6d5034', m: M.HOUT },
    { s: [.07, .32, 1.25], t: [-.95, 1.0, 0], c: '#6d5034', m: M.HOUT }, { s: [2.2, .08, .08], t: [1.95, .78, .45], c: '#7a5a3a', m: M.HOUT }, { s: [2.2, .08, .08], t: [1.95, .78, -.45], c: '#7a5a3a', m: M.HOUT },
    { s: [.1, .1, 1.5], t: [0, .55, 0], c: '#5d4630', m: M.HOUT }]);
  const wiel = shape([{ cyl: 1, seg: 10, s: [.55, .1, .55], t: [0, 0, 0], rot2: 1, c: '#6a4e34', m: M.HOUT }]);
  wiel.rotateX(Math.PI / 2);
  const tool = shape([{ s: [.04, .04, .8], t: [0, 0, .4], c: '#6b5a48', m: M.HOUT }, { s: [.18, .06, .07], t: [0, 0, .8], c: '#8a8680' }]);
  const FG = maakFiguren({ max: max * 3 }), figs = new Map(), spoor = new Map();
  const mm = new THREE.InstancedMesh(mule, mat, max), ml = new THREE.InstancedMesh(box, mat, max * 3);
  const mo = new THREE.InstancedMesh(ox, mat, Math.max(8, max >> 2)), mk = new THREE.InstancedMesh(kar, mat, Math.max(8, max >> 2)), mw = new THREE.InstancedMesh(wiel, mat, Math.max(16, max >> 1)), mt = new THREE.InstancedMesh(tool, mat, max);
  const alle = [mm, ml, mo, mk, mw, mt], Gm = gang(mm), Go = gang(mo), dierSpoor = new Map();
  const dierD = (key, x, z) => { let s2 = dierSpoor.get(key); if (!s2) { s2 = { x, z, d: 0, u: 0 }; dierSpoor.set(key, s2); } const dd = Math.hypot(x - s2.x, z - s2.z); if (dd < 3) s2.d += dd; s2.u += ((dd > .001 ? .5 : 0) - s2.u) * .2; s2.x = x; s2.z = z; return s2; };
  for (const m of alle) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.frustumCulled = false; m.count = 0; }
  const group = new THREE.Group(); group.add(...alle, FG.group);
  const LAST = { steen: C('#c9bda6'), hout: C('#7a5a3a'), zand: C('#d8c49a'), water: C('#6f8fa0'), graan: C('#d6b45a'), klei: C('#a8603e'), riet: C('#c2a865'), kalk: C('#efebe2'), takken: C('#8a6a44'), bagage: C('#9a8468') };
  const KLEED = ['#8a6a4e', '#6e5a46', '#9a7a50', '#5d4d40', '#7d6f5e'].map(C), WIT = C('#ffffff');
  let lijst = [];
  const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  const hsh = k => ((Math.imul(k | 0, 2654435761) >>> 0) % 10000) / 10000;
  function zet(nieuw, opt = {}) {
    if (opt.stemming != null) stemming = opt.stemming;
    const oud = new Map(lijst.map(l => [l.id, l]));
    lijst = nieuw.slice(0, max).map((o, k) => {
      const p = oud.get(o.id) || { d: 0, dir: 1 };
      const route = (o.route || []).filter(c => Number.isInteger(c) && c >= 0 && c < w.N); if (!route.length && !o.werk) route.push(0);
      const pts = route.map(c => [w.cx(c), terrainY(w, terr, w.cx(c), w.cz(c)), w.cz(c)]);
      let L = 0; const acc = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); acc.push(L); }
      const sp = o.snelheid || (o.soort === 'kar' ? (o.trek === 'os' ? .7 : .85) : o.soort === 'ezel' ? .9 : 1.1);
      return { ...p, ...o, _orde: null, pts, acc, len: L, d: Math.min(p.d || 0, L), dir: p.dir || 1, sp, rol: p.rol || 0 };
    });
  }
  function plek(l, d = l.d) {
    if (l.pts.length < 2 || !l.len) { const P = l.pts[0] || [0, 0, 0]; return [P[0], P[1], P[2], 0]; }
    d = Math.max(0, Math.min(l.len, d));
    const a = l.acc; let i = 1; while (i < a.length - 1 && a[i] < d) i++;
    const t = (d - a[i - 1]) / Math.max(1e-3, a[i] - a[i - 1]), A = l.pts[i - 1], B = l.pts[i];
    const x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t;
    return [x, terrainY(w, terr, x, z), z, Math.atan2(B[2] - A[2], B[0] - A[0]) + (l.dir > 0 ? 0 : Math.PI)];
  }
  let nb = 0, nm = 0, nl = 0, no = 0, nk = 0, nw = 0, nt = 0;
  // een mens: de figuur volgt uit wie (rol, leeftijd, vrouw, bouw) en het id; zonder wie een drager. Lopen volgt uit de afgelegde weg.
  function mens(x, y, z, ang, kleur, id, last, t, werk, wie) {
    const sleutel = id + '|' + (wie ? `${wie.rol}|${wie.leeftijd}|${wie.vrouw}|${wie.nieuw ? 1 : 0}` : '') + '|' + (kleur || '');
    let f = figs.get(sleutel);
    if (!f) { f = figuur(wie || { rol: 'drager' }, Math.abs(id | 0) * 7 + 3); if (kleur) f = { ...f, kleur: { ...f.kleur, romp: C(kleur), rok: C(kleur).multiplyScalar(.95) } }; figs.set(sleutel, f); if (figs.size > max * 8) figs.clear(); }
    let sp = spoor.get(id); if (!sp) { sp = { x, y, z, d: 0, hl: 0 }; spoor.set(id, sp); }
    const dd = Math.hypot(x - sp.x, z - sp.z); if (dd < 3) { sp.d += dd; if (dd > .005) sp.hl = sp.hl * .85 + ((y - sp.y) / dd) * .15; }
    const soort = werk ? werk.soort : null;
    // wie loopt, kijkt in de richting waarin hij werkelijk beweegt (zacht bijgedraaid); wie werkt of staat, zoals gegeven
    if (!soort && dd > .003 && dd < 3) ang = draaiNaar(sp.a ?? ang, Math.atan2(z - sp.z, x - sp.x), Math.min(1, LDT * 7)); else if (!soort && sp.a != null && dd <= .003) ang = sp.a;
    sp.a = ang; sp.x = x; sp.y = y; sp.z = z;
    FG.teken(f, { x, y, z, ang, t, helling: sp.hl, dist: soort ? undefined : sp.d, werk: soort, last: soort && soort !== 'dragen' ? null : last, tool: werk?.tool, stemming: wie?.stemming ?? stemming });
    // een kind naast de werker doet het na (wat lichter werk, een tel later); naast iemand die loopt, loopt het mee
    const mk = werk?.metKind ?? (soort ? null : wie?.metKind);
    if (mk) {
      const kid = typeof mk === 'object' ? mk : { rol: 'kind', leeftijd: 5 + (Math.abs(id * 7) % 6), vrouw: (id & 1) };
      const ox = Math.cos(ang + Math.PI / 2) * .85, oz = Math.sin(ang + Math.PI / 2) * .85, kx = x - ox + Math.cos(ang) * .25, kz = z - oz + Math.sin(ang) * .25;
      const LICHT = { hakken: 'rapen', graven: 'rapen', metselen: 'stapelen', slaan: 'rapen', hameren: 'kneden', maaien: 'rapen' };
      mens(kx, terrainY(w, terr, kx, kz), kz, ang, null, -(Math.abs(id) * 31 + 5), null, t - .6, soort ? { soort: LICHT[soort] || soort } : null, { ...kid, stemming: wie?.stemming ?? stemming });
    }
  }
  let LDT = .016, stemming = .6;   // LDT: de laatste beeldtijd; de stemming van het dorp (zet(lijst, { stemming })): houding van iedereen zonder eigen wie.stemming
  let ezelId = 0; const vachtC = new Map();
  function ezel(x, y, z, ang, last) {
    if (nm >= max) return;
    let vv = vachtC.get(ezelId); if (!vv) { vv = vacht('ezel', (ezelId | 0) + 7); vachtC.set(ezelId, vv); } q.setFromEuler(e.set(0, -ang, 0)); m4.compose(v.set(x, y, z), q, sc.set(...vv.schaal)); mm.setMatrixAt(nm, m4); mm.setColorAt(nm, vv.kleur); { const ds = dierD(ezelId, x, z); Gm.zet(nm, ds.d, .95, ds.u); } nm++; sc.set(1, 1, 1);
    if (last && LAST[last]) for (const s of [-1, 1]) { const ox2 = Math.sin(ang) * .38 * s, oz = -Math.cos(ang) * .38 * s; m4.compose(v.set(x + ox2, y + .95, z + oz), q, sc.set(.9, 1.1, .9)); ml.setMatrixAt(nl, m4); ml.setColorAt(nl, LAST[last]); nl++; }
  }
  function update(dt, t) {
    LDT = Math.min(.1, dt || .016); nm = nl = no = nk = nw = nt = 0; FG.begin();
    for (const l of lijst) {
      ezelId = l.id * 13;
      if (l.werk) { const W2 = l.werk; mens(W2.x, terrainY(w, terr, W2.x, W2.z), W2.z, W2.hoek || 0, l.kleur, l.id, l.last, t, W2, l.wie); continue; }
      const vooruit = l.dir * l.sp * dt; l.d += vooruit;
      const groep = l.soort === 'groep', aan = l.d >= l.len;
      if (l.d >= l.len) { if (l.heenEnTerug) { l.d = l.len; l.dir = -1; } else if (groep || l.blijf) l.d = l.len; else l.d = 0; } else if (l.d <= 0 && l.dir < 0) { l.d = 0; l.dir = 1; }
      const [x, y, z, ang] = plek(l); l._xz = [x, z];   // voor de vogels: wie er voorbij komt
      if (l.soort === 'ezel') ezel(x, y, z, ang, l.last);
      else if (l.soort === 'kar') {
        // trekdier voorop, kar erachter; de wielen draaien met de afgelegde weg
        const [ax, ay, az, aa] = plek(l, l.d + 2.6 * l.dir); l.rol += Math.abs(vooruit) / .55;
        if (l.trek === 'os') { if (no < mo.instanceMatrix.count) { q.setFromEuler(e.set(0, -aa, 0)); m4.compose(v.set(ax, ay, az), q, sc.set(1, 1, 1)); { const ds = dierD(-1e6 - l.id, ax, az); Go.zet(no, ds.d, 1.2, ds.u); } mo.setMatrixAt(no, m4); { const kk = -1 - l.id; let vv = vachtC.get(kk); if (!vv) { vv = vacht('os', l.id); vachtC.set(kk, vv); } mo.setColorAt(no, vv.kleur); } no++; } }
        else ezel(ax, ay, az, aa);
        if (nk < mk.instanceMatrix.count) {
          const pitch = Math.atan2(ay - y, 2.6) * .8; q.setFromEuler(e.set(0, -ang, pitch)); m4.compose(v.set(x, y, z), q, sc.set(1, 1, 1)); mk.setMatrixAt(nk, m4); mk.setColorAt(nk, WIT); nk++;
          for (const s of [-1, 1]) if (nw < mw.instanceMatrix.count) { const qw = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -l.rol))); m4.compose(v.set(x + Math.sin(ang) * .72 * s, y + .55, z - Math.cos(ang) * .72 * s), qw, sc.set(1, 1, 1)); mw.setMatrixAt(nw, m4); mw.setColorAt(nw, WIT); nw++; }
          if (l.last && LAST[l.last]) for (let k = 0; k < 3; k++) { const u = (k - 1) * .55; m4.compose(v.set(x + Math.cos(ang) * u, y + .95, z + Math.sin(ang) * u), q, sc.set(1.1, k === 1 ? 1.4 : 1.1, 1.6)); if (nl < ml.instanceMatrix.count) { ml.setMatrixAt(nl, m4); ml.setColorAt(nl, LAST[l.last]); nl++; } }
        }
        // de voerman loopt naast het dier
        mens(ax + Math.sin(aa) * .9, ay, az - Math.cos(aa) * .9, aa, l.kleur, l.id, null, t, null, l.wie || { rol: 'ezeldrijver' });
      } else if (groep) {
        // een trekkende groep: in een rij achter elkaar op de route; aangekomen verspreiden ze zich rond het eindpunt
        const leden = l.leden || [], gap = 1.7;
        leden.forEach((m, k) => {
          let px, py, pz, pa;
          if (aan) { const r = 2.2 + (k % 3) * 1.6 + hsh(l.id * 31 + k) * 1.2, a = k * 2.4 + hsh(l.id + k) * .8, E2 = l.pts[l.pts.length - 1];
            const tx = E2[0] + Math.cos(a) * r, tz = E2[2] + Math.sin(a) * r; m.vx = m.vx ?? x; m.vz = m.vz ?? z;
            m.vx += (tx - m.vx) * Math.min(1, dt * .8); m.vz += (tz - m.vz) * Math.min(1, dt * .8); px = m.vx; pz = m.vz; py = terrainY(w, terr, px, pz); pa = Math.atan2(E2[2] - pz, E2[0] - px); }
          else {
            // looporde (uit de verhalen): sterksten met bijlen voorop, de ezel vroeg, vrouwen met hoofdlasten in het midden, ouden achteraan;
            // kinderen lopen niet in de rij maar in rondjes erlangs, de begeleider loopt apart naast de kop of de staart
            const O = l._orde || (l._orde = Object.assign(loopOrde(leden), { paren: leden.filter(m => m.wie?.nieuw).length > leden.length / 2 })), plaats = O.plaats[k];
            if (plaats === 'kind') { const ank = Math.min(O.rij - 1, Math.floor(hsh(l.id * 7 + k) * O.rij)), u = t * (.5 + hsh(k + 3) * .4) + k * 2.1, rr = 1.4 + hsh(l.id + k * 5) * 1.6;
              const [ax, ay, az, aa] = plek(l, l.d - ank * gap * l.dir); px = ax + Math.cos(u) * rr; pz = az + Math.sin(u) * rr * .8; py = terrainY(w, terr, px, pz); pa = u + Math.PI / 2; }
            else if (plaats === 'apart') { const [ax, ay, az, aa] = plek(l, l.d - (k & 1 ? (O.rij - 1) * gap : 0) * l.dir + 1.2 * l.dir); px = ax - Math.sin(aa) * 1.9; pz = az + Math.cos(aa) * 1.9; py = terrainY(w, terr, px, pz); pa = aa; }
            else if (O.paren) { const rij = Math.floor(plaats / 2), zij = (plaats & 1 ? 1 : -1) * .55; const [ax, ay, az, aa] = plek(l, l.d - rij * gap * l.dir); px = ax - Math.sin(aa) * zij; pz = az + Math.cos(aa) * zij; py = terrainY(w, terr, px, pz); pa = aa; }   // nieuwkomers: twee aan twee, dicht bij elkaar
            else [px, py, pz, pa] = plek(l, l.d - plaats * gap * l.dir);
            m.vx = px; m.vz = pz;
          }
          if (m.soort === 'ezel') { ezelId = l.id * 13 + k; ezel(px, py, pz, pa, m.last || 'bagage'); } else mens(px, py, pz, pa, m.kleur, l.id * 17 + k, m.last, t, aan ? { soort: m.aanWerk || (k % 3 === 1 ? 'wachten' : 'praten') } : null, m.wie);
        });
      } else mens(x, y, z, ang, l.kleur, l.id, l.last, t, null, l.wie);
    }
    FG.eind(); Gm.klaar(); Go.klaar(); mm.count = nm; ml.count = nl; mo.count = no; mk.count = nk; mw.count = nw; mt.count = nt;
    for (const m of alle) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  return { group, zet, update, get lijst() { return lijst; } };
}

/* ---------- doorsnede: de zijwanden van een uitsnede (proefscène), als een maquette ----------
   langs de vier randen van het kader een wand van de grond tot onder de zeebodem, gekleurd met de gesteentelagen
   (layerAt, schuin zoals de lagen hellen), bovenaan een band teelaarde; waar zee is een doorschijnende waterstrook */
export function buildDoorsnede(w, terr, [x0, x1, z0, z1]) {
  const stap = .6, P = [], Cc = [], N = [], WP = [], WN = [];
  const zijden = [[x0, z1, x1, z1, 0, 1], [x1, z1, x1, z0, 1, 0], [x1, z0, x0, z0, 0, -1], [x0, z0, x0, z1, -1, 0]];
  let lo = 0; const yv = (x, z) => { const y = terrainY(w, terr, x, z); return Number.isFinite(y) ? y : -6; };
  for (const [ax, az, bx, bz] of zijden) { const L = Math.hypot(bx - ax, bz - az); for (let s = 0; s <= L; s += stap) { const f = s / L; lo = Math.min(lo, yv(ax + (bx - ax) * f, az + (bz - az) * f)); } }
  const bodem = lo - 8, teel = PAL.aarde ? PAL.aarde.clone().multiplyScalar(.7) : new THREE.Color('#6b5440'), c = new THREE.Color();
  // de lagen zoals in een groeve of een wegsnede: elk gesteente zijn eigen kleur (kalksteen roomgrijs, mergel blauwgrijs, zandsteen oker,
  // basalt donker), elke laag een iets andere tint, donkere voegen tussen de lagen en fijne banken binnenin; bovenaan de bodem:
  // donkere teelaarde, daaronder lichtere ondergrond die in verweerde rots overgaat
  const LK = { 0: new THREE.Color('#d6ccb4'), 1: new THREE.Color('#4b4846'), 2: new THREE.Color('#a3a596'), 3: new THREE.Color('#c99a5e') }, ond = new THREE.Color('#9c7a56');
  const kleur = (x, y, z, yt) => {
    const d = yt - y, ruis = Math.sin(x * 2.3 + z * 1.7) * .05;
    let ly = w.layerAt ? w.layerAt(x, z, y) : { type: 0, L: 0, f: .5 };
    // de lavakap (basalt boven ~30 m) is een gestolde stroom op het oude land: in de snede een lens onder het maaiveld die naar de randen
    // dunner wordt, met de gewone lagen eronder (in de wereld zelf telt alleen wat aan de oppervlakte komt)
    if (ly.type === 1 && ly.laag != null && ly.laag !== 1) { let n = 0; for (const [ox, oz] of [[5, 0], [-5, 0], [0, 5], [0, -5], [10, 0], [-10, 0], [0, 10], [0, -10]]) if (w.layerAt(x + ox, z + oz, yt).type === 1) n++;
      if (yt - y > .8 + n * .9 + .6 * Math.sin(x * .21 + z * .17)) ly = { ...ly, type: ly.laag }; }
    const h = Math.sin(ly.L * 12.9898) * 43758.5453, var1 = h - Math.floor(h);
    c.copy(LK[ly.type] || rockCol(ly.type)).multiplyScalar(.86 + .22 * var1);
    const bank = Math.abs(Math.sin(ly.f * Math.PI * (3 + Math.floor(var1 * 4)))); c.multiplyScalar(.9 + .1 * bank);   // fijne banken
    if (ly.f < .05 || ly.f > .97) c.multiplyScalar(.62);                                                                    // voeg tussen twee lagen
    if (yt > .2) { if (d < .35 + ruis) return c.copy(teel).multiplyScalar(.95 + ruis); if (d < 1.3 + ruis * 4) return c.lerp(ond, Math.max(0, 1 - (d - .35) / 1.1) * .85); }
    return c; };
  // per zijde één strook (een kolom per .6 m, boven het maaiveld) met de lagen als textuur: weinig driehoeken, toch fijne banken
  const PXM = 5, grp = new THREE.Group(), mats = [];
  for (const [ax, az, bx, bz, nx, nz] of zijden) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(L / stap)), tops = [];
    let hoog = bodem + 1; for (let k = 0; k <= n; k++) { const f = k / n, y = yv(ax + (bx - ax) * f, az + (bz - az) * f) + .02; tops.push(y); hoog = Math.max(hoog, y); }
    const H = hoog - bodem, cw = Math.min(2048, Math.ceil(L * PXM)), ch = Math.min(1024, Math.ceil(H * PXM));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d'), im = cx.createImageData(cw, ch), d = im.data;
    for (let i = 0; i < cw; i++) {
      const f = (i + .5) / cw, x = ax + (bx - ax) * f, z = az + (bz - az) * f, kf = f * n, k0 = Math.min(n - 1, Math.floor(kf)), yt = tops[k0] + (tops[k0 + 1] - tops[k0]) * (kf - k0);
      for (let j = 0; j < ch; j++) { const y = Math.min(yt, hoog - (j + .5) / ch * H);
        const cl = kleur(x, y, z, yt).clone().convertLinearToSRGB(), o = (j * cw + i) * 4; d[o] = cl.r * 255; d[o + 1] = cl.g * 255; d[o + 2] = cl.b * 255; d[o + 3] = 255; } }
    cx.putImageData(im, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const SP = [], SN = [], SU = [];
    for (let k = 0; k < n; k++) {
      const fa = k / n, fb = (k + 1) / n, xa = ax + (bx - ax) * fa, za = az + (bz - az) * fa, xb = ax + (bx - ax) * fb, zb = az + (bz - az) * fb, ya = tops[k], yb = tops[k + 1];
      const q = [[xa, bodem, za, fa, 0], [xb, bodem, zb, fb, 0], [xb, yb, zb, fb, (yb - bodem) / H], [xa, ya, za, fa, (ya - bodem) / H]];
      for (const v of [0, 1, 2, 0, 2, 3]) { const [x, y, z, u, w2] = q[v]; SP.push(x, y, z); SN.push(nx, 0, nz); SU.push(u, w2); }
      // water: van de zeebodem tot het zeeniveau
      if (ya < 0 || yb < 0) { const qw = [[xa, Math.min(ya, 0), za], [xb, Math.min(yb, 0), zb], [xb, 0, zb], [xa, 0, za]];
        for (const v of [0, 1, 2, 0, 2, 3]) { WP.push(...qw[v]); WN.push(nx, 0, nz); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(SN, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(SU, 2));
    const mt = new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide }); mats.push(mt);
    const m = new THREE.Mesh(g, mt); m.receiveShadow = true; m.userData.kind = 'doorsnede'; grp.add(m);
  }
  // de onderkant, zodat de maquette nergens hol oogt
  for (const v of [[x0, z0], [x1, z0], [x1, z1], [x0, z0], [x1, z1], [x0, z1]]) { P.push(v[0], bodem, v[1]); N.push(0, -1, 0); Cc.push(.25, .21, .18); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.userData.kind = 'doorsnede'; grp.add(m);
  if (WP.length) { const gw = new THREE.BufferGeometry(); gw.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); gw.setAttribute('normal', new THREE.Float32BufferAttribute(WN, 3));
    const mw = new THREE.Mesh(gw, new THREE.MeshLambertMaterial({ color: 0x3f7480, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide })); mw.userData.kind = 'doorsnede'; grp.add(mw); }
  grp.userData.bodem = bodem; return grp;
}

/* ---------- grotten: de ingang in de rotswand ----------
   Een boog in de wand, naar binnen toe donkerder (er valt minder licht), met een ruwe rotsrand die iets uit de wand steekt, een
   donkere achterkant, een vloer van gruis en een paar gevallen brokken voor de ingang. Een zeegrot heeft water tot in de opening. */
export function buildGrotten(w, terr, mat) {
  const g = new Geo(), lijst = w.grotten || [];
  for (const gr of lijst) {
    let s = (gr.id * 7919 + 17) >>> 0; const R = () => { s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9E3779B9 >>> 0; return (s >>> 8) / 16777216; };
    const nx = Math.cos(gr.richting), nz = Math.sin(gr.richting), tx = -nz, tz = nx, rots = rockCol(w.geo[gr.cel]), B = gr.breed / 2, H = gr.hoog, y0 = gr.y - (gr.toegang === 'zee' ? .3 : .05);
    // de wand ligt ongeveer op de celgrens; het binnenste van de grot zit een stuk de rots in
    const P = (u, h, d) => [gr.x + tx * u - nx * d, y0 + h, gr.z + tz * u - nz * d];
    const N = 12, rand = Array.from({ length: N + 1 }, (_, k) => .9 + R() * .22);
    const omtrek = (sch, d, ruw = 1) => Array.from({ length: N + 1 }, (_, k) => { const t = k / N * Math.PI, f = ruw === 1 ? rand[k] : 1; return P(-Math.cos(t) * B * sch * f, Math.pow(Math.sin(t), .8) * H * sch * f, d); });
    const twee = (A, Bp, Cp, D, col) => { g.quad(A, Bp, Cp, D, col, M.ROTSWAND, [0, 99], col); g.quad(A, D, Cp, Bp, col, M.ROTSWAND, [0, 99], col); };
    // de wand kan iets voor of achter de celgrens liggen: de ingang staat daarom een stuk vóór de grens, als een uitspringende rotskap
    // met binnenin een donkere holte die naar achter dieper wordt (lagen van licht naar bijna zwart), en buitenom rots.
    const diep = [-1.9, -1.2, -.5, .2], lagen = diep.map((d, k) => omtrek(1 - k * .08, d)), schil = diep.map((d, k) => omtrek(1.32 - k * .06, d + .15));
    for (let k = 0; k + 1 < lagen.length; k++) { const col = rots.clone().multiplyScalar([.5, .3, .16][k]); for (let q = 0; q < N; q++) twee(lagen[k][q], lagen[k][q + 1], lagen[k + 1][q + 1], lagen[k + 1][q], col); }
    for (let k = 0; k + 1 < schil.length; k++) for (let q = 0; q < N; q++) twee(schil[k][q], schil[k][q + 1], schil[k + 1][q + 1], schil[k + 1][q], rots.clone().multiplyScalar(.84 + R() * .16));
    // achterwand: bijna zwart
    { const L = lagen[lagen.length - 1], m = P(0, H * .3, .3), col = new THREE.Color('#14100d'); for (let q = 0; q < N; q++) { g.tri(m, L[q], L[q + 1], col, M.ROTSWAND, [0, 99], col); g.tri(m, L[q + 1], L[q], col, M.ROTSWAND, [0, 99], col); } }
    // de rand van de opening: van de holte naar de schil, ruw
    { const binnen = lagen[0], buiten = schil[0].map(p => [p[0] + nx * .08, p[1], p[2] + nz * .08]);
      for (let q = 0; q < N; q++) twee(binnen[q], binnen[q + 1], buiten[q + 1], buiten[q], rots.clone().multiplyScalar(.78 + R() * .15)); }
    // de kap boven de schil sluit aan op de wand: een paar brokken bovenop zodat het een stuk rots wordt en geen schelp
    for (let k = 0; k < 4; k++) { const u = (R() - .5) * B * 1.6, [px, py, pz] = P(u, H * 1.25 + R() * .3, -.6 - R() * .9), r = .35 + R() * .4;
      g.prism(Array.from({ length: 6 }, (_, q) => [px + Math.cos(q * 1.047 + R()) * r, pz + Math.sin(q * 1.047 + R()) * r]), py - r * 1.2, py + r * .3, rots.clone().multiplyScalar(.85 + R() * .18), M.ROTSTOP, [0, 99], {}); }
    // vloer: gruis, of water bij een zeegrot
    { const fl = gr.toegang === 'zee' ? new THREE.Color('#2d4a52') : rots.clone().multiplyScalar(.45), a = P(-B * .92, .03, -1.9), b = P(B * .92, .03, -1.9), c = P(B * .7, .03, .3), d = P(-B * .7, .03, .3); twee(a, b, c, d, fl); }
    // gevallen brokken voor de ingang
    if (gr.toegang !== 'zee') for (let k = 0; k < 3 + Math.floor(R() * 3); k++) { const u = (R() - .5) * B * 2.6, d = -(2.3 + R() * 1.6), [px, py, pz] = P(u, 0, d), r = .18 + R() * .35, gy0 = Math.min(py, terrainY(w, terr, px, pz));
      g.prism(Array.from({ length: 5 }, (_, q) => [px + Math.cos(q * 1.257 + R()) * r, pz + Math.sin(q * 1.257 + R()) * r]), gy0 - .1, gy0 + r * .9, rots.clone().multiplyScalar(.85 + R() * .2), M.ROTSTOP, [0, 99], {}); }
  }
  const m = new THREE.Mesh(g.geometry(), mat || patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {}));
  m.castShadow = false; m.receiveShadow = true; m.name = 'grotten'; m.userData.pick = 'grot'; return m;
}
