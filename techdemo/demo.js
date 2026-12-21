/* Techdemo grafische opties (thread "Grafische upgrades afwegen tegen kost", 21 dec 2026).
   Een proefopstelling BOVENOP de wereld: wereld/js wordt niet gewijzigd. Alles wat hier staat, wordt van buitenaf ingehaakt:
   - een eigen nabewerkingsketen (renderer.render wordt omwikkeld voor het hoofdbeeld),
   - extra regels in de bestaande shaders via onBeforeCompile (alles met een schakel-uniform, dus aan/uit zonder hercompileren),
   - eigen lagen (deeltjes, zwerm, vuurschijnsel, lichten), lichtkleur en schaduwinstellingen.
   Wat de wereld zelf moet leren (gebakken hoekschaduw, texturen, grond veraf lichter…) staat in het paneel als 'nog niet in de demo'. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { maakWereldBeeld } from '../wereld/js/beeld.js';
import { boomVorm } from '../wereld/js/render.js';
import { TREES, T } from '../wereld/js/world.js';

// het vangnet van de wereld mag geen eigen nabewerking bouwen (dan loopt het beeld buiten onze keten om en lijken effecten niets te doen)
if (!/[?&]vast=1/.test(location.search)) try { history.replaceState(null, '', location.pathname + (location.search ? location.search + '&' : '?') + 'vast=1' + location.hash); } catch {}
const q = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
const B = maakWereldBeeld({ canvas: $('c'), ui: false, seed: +(q.get('seed') || 3), zonderNabewerking: true, opFrame: (dt, t) => perBeeld(dt, t) });
const R = B.renderer, scene = B.scene, camera = B.camera;
// shaderfouten opvangen en tonen (op de iPhone zie je de console niet)
const fouten = []; R.debug.onShaderError = (gl, prog, vs, fs) => { const l = (gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(prog) || '').trim().split('\n')[0]; fouten.push(l); console.error('demo shaderfout', l); };
const zon = scene.children.find(o => o.isDirectionalLight), hemi = scene.children.find(o => o.isHemisphereLight);

/* ---------- pixelverhouding: de demo beslist, het vangnet van de wereld niet ---------- */
const setPR = R.setPixelRatio.bind(R); let PR = Math.min(devicePixelRatio, 2);
R.setPixelRatio = () => {};   // het vangnet in beeld.js mag niet meer zakken: anders meet je niets
function zetPR(v) { PR = v; setPR(v); R.setSize(innerWidth, innerHeight, false); kettingMaat(); }
addEventListener('resize', () => setTimeout(() => { setPR(PR); R.setSize(innerWidth, innerHeight, false); kettingMaat(); }, 0));

/* ---------- eigen uniforms ---------- */
const D = {
  uTijd: { value: 0 }, uStreek: { value: 0 }, uGolf: { value: 0 }, uPlas: { value: 0 }, uWindLaag: { value: 0 },
  uDun: { value: 0 }, uDunA: { value: 35 }, uDunB: { value: 140 },
  uAOh: { value: 0 }, uHoog: { value: null }, uVer: { value: 0 }, uVerD: { value: 140 }, uTex: { value: 0 }, uTexK: { value: null },
  uKom: { value: 0 }, uCel: { value: 0 }, uImp: { value: 0 }, uImpD: { value: 170 },
};
const DEC = 'uniform float uTijd, uStreek, uGolf, uPlas, uWindLaag, uDun, uDunA, uDunB, uAOh, uVer, uVerD, uTex, uKom, uCel, uImp, uImpD; uniform sampler2D uHoog, uTexK;\n';

/* ---------- shaders van de wereld uitbreiden ---------- */
// fragment: vlak voor de nevel (de nevel van de wereld legt zich er nog over). vWP, vWN, vMat, vn(), uSchMat en uWeerMap bestaan in elke gepatchte shader.
const FRAG = /* glsl */`
{ vec3 dN = normalize(vWN); float dD = length(vWP - cameraPosition);
  float dh1 = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  // hoekschaduw uit de hoogtekaart: hoeveel hoger land rondom ligt (dalbodem, voet van een terras of klif) bepaalt hoeveel hemel je ziet
  if (uAOh > 0. && dD < 400.) {
    vec2 ts = vec2(textureSize(uHoog, 0)); float occ = 0.;
    for (int k = 0; k < 8; k++) { float a = float(k) * .785 + dh1 * .785; vec2 d = vec2(cos(a), sin(a));
      for (int j = 0; j < 2; j++) { float r = j == 0 ? 3. : 9.; vec2 q = vWP.xz + d * r;
        float rowf = q.y / uWeerMap.y * ts.y, colf = q.x / uWeerMap.x * ts.x - .5 * mod(floor(rowf + .5), 2.);
        float h = texture2D(uHoog, (vec2(colf, rowf) + .5) / ts).r; occ += clamp((h - vWP.y - .4) / r, 0., 1.); } }
    gl_FragColor.rgb *= 1. - uAOh * .6 * occ / 16.; }
  // geschilderde textuur zonder herhaling: twee monsters per beeldpunt, elk met een andere draaiing en verschuiving per tegel, gemengd met ruis
  if (uTex > 0. && dD < 150. && (abs(vMat - 13.) < .5 || abs(vMat - 14.) < .5 || abs(vMat - 16.) < .5 || abs(vMat - 17.) < .5 || abs(vMat - 19.) < .5 || abs(vMat - 10.) < .5 || abs(vMat - 15.) < .5)) {
    vec3 an = abs(dN); vec2 uv = an.y > .7 ? vWP.xz : an.x > an.z ? vWP.zy : vWP.xy; uv *= abs(vMat - 19.) < .5 ? .9 : .45;
    vec2 t1 = floor(uv), t2 = floor(uv + .5);
    float r1 = fract(sin(dot(t1, vec2(41.3, 289.1))) * 43758.5) * 6.283, r2 = fract(sin(dot(t2, vec2(17.7, 113.5))) * 43758.5) * 6.283;
    mat2 R1 = mat2(cos(r1), -sin(r1), sin(r1), cos(r1)), R2 = mat2(cos(r2), -sin(r2), sin(r2), cos(r2));
    float s1 = texture2D(uTexK, R1 * uv + r1).r, s2 = texture2D(uTexK, R2 * (uv + .5) + r2).r;
    vec2 f = abs(fract(uv) - .5), f2 = abs(fract(uv + .5) - .5); float w = smoothstep(.0, .5, max(f.x, f.y) - max(f2.x, f2.y) + .25);
    float s = mix(s1, s2, clamp(w, 0., 1.));
    gl_FragColor.rgb *= clamp(1. + (s - .5) * 2.8 * uTex * smoothstep(150., 50., dD), .45, 1.6); }
  // zonvlekken door het bladerdak: op grond die in de schaduw ligt, ronde vlekjes zon die zacht bewegen
  #ifdef DEMO_TERR
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0 && defined( SHADOWMAP_TYPE_PCF )
  if (uKom > 0. && dD < 140. && (vMat < 1.5 || abs(vMat - 3.) < .5 || abs(vMat - 4.) < .5 || abs(vMat - 25.) < .5 || abs(vMat - 26.) < .5)) {
    vec4 sc = uSchMat * vec4(vWP, 1.);
    float lit = (sc.x > 0. && sc.x < 1. && sc.y > 0. && sc.y < 1. && sc.z < 1.) ? texture(directionalShadowMap[0], vec3(sc.xy, sc.z - .002)) : 1.;
    if (lit < .5) { vec2 w = vWP.xz * 1.5 + vec2(sin(uTijd * .9), cos(uTijd * .7)) * .2 * uWind;
      float s = smoothstep(.5, .56, vn(w) * .6 + vn(w * 2.3 + 5.) * .4);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.9, 1.75, 1.45), s * .8 * uKom * smoothstep(-.02, .2, uSunDir.y)); } }
  #endif
  #endif
  // wind door gras en akkers: brede lichte golven die met de wind meeschuiven (Ghibli)
  if (uGolf > 0. && (vMat < .5 || abs(vMat - 9.) < .5 || abs(vMat - 25.) < .5 || abs(vMat - 22.) < .5)) {
    vec2 wq = vWP.xz * .045 + vec2(uTijd * .32, uTijd * .11);
    float g = smoothstep(.55, .95, vn(wq) * .7 + vn(wq * 2.7 + 3.1) * .3);
    gl_FragColor.rgb *= 1. + g * .16 * uGolf * smoothstep(260., 60., dD); }
  // plassen na regen: in de laagtes van paden, aarde en plein, donker en spiegelend, met een natte rand
  if (uPlas > 0. && dN.y > .985 && (abs(vMat - 3.) < .5 || abs(vMat - 4.) < .5 || abs(vMat - 5.) < .5 || abs(vMat - 6.) < .5 || abs(vMat - 8.) < .5)) {
    float nz = vn(vWP.xz * .55) * .7 + vn(vWP.xz * 1.9 + 7.) * .3;
    float m = smoothstep(.58, .6, nz) * uPlas, rand = smoothstep(.52, .58, nz) * (1. - m) * uPlas;
    vec3 V = normalize(cameraPosition - vWP); float fr = .2 + .8 * pow(1. - max(V.y, 0.), 3.);
    vec3 Rf = reflect(-V, vec3(0., 1., 0.)); float sp = pow(max(dot(Rf, uSunDir), 0.), 300.) * 3.;
    vec2 golfje = vec2(vn(vWP.xz * 6. + uTijd * .5), vn(vWP.zx * 6. - uTijd * .4)) - .5;
    vec3 spiegel = mix(uSkyTop * .8, uSkyTop * 1.15 + vec3(.05), smoothstep(0., .6, Rf.y + golfje.x * .05)) + uSunHaze * sp;
    gl_FragColor.rgb *= 1. - rand * .38;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(gl_FragColor.rgb * .35, spiegel, fr), m); }
  // penseelstreken vast op het oppervlak: op wanden langs de hoogtelijnen, op vlakke grond in een trage wervelende richting (zoals een schilder
  // die met de vorm meegaat); elke streek iets eigen van tint, met de ribbels van het penseel
  if (uStreek > 0.) {
    vec3 tg; if (abs(dN.y) > .85) { float a = (vn(vWP.xz * .035) * .7 + vn(vWP.xz * .11) * .3) * 9.; tg = vec3(cos(a), 0., sin(a)); }
    else tg = cross(dN, vec3(0., 1., 0.));
    tg = tg - dN * dot(tg, dN); tg = dot(tg, tg) < 1e-4 ? vec3(1., 0., 0.) : normalize(tg); vec3 bt = cross(dN, tg);
    float sc = 1. / max(1., dD / 30.);
    vec2 sq = vec2(dot(vWP, tg), dot(vWP, bt)) * sc;
    vec2 st = sq * vec2(1.5, 5.5); float rij = floor(st.y); st.x += rij * .37 + fract(sin(rij * 7.1) * 91.3) * .8;
    vec2 sid = vec2(floor(st.x), rij); float h = fract(sin(dot(sid, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(h * 13.7 + .31), h3 = fract(h * 7.9 + .67);
    vec2 inS = fract(st) - .5; float kop = smoothstep(.5, .38, abs(inS.x)) * smoothstep(.5, .3, abs(inS.y));   // streek dunner aan begin en einde
    float rib = vn(vec2(sq.x * 1.3, sq.y * 38.)) - .5;
    float lum = dot(gl_FragColor.rgb, vec3(.3, .59, .11));
    vec3 tint = vec3(1. + (h - .5) * .16, 1. + (h2 - .5) * .1, 1. + (h3 - .5) * .16);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * tint * (1. + (h - .5) * .22 + rib * .16 * kop), uStreek);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(lum), gl_FragColor.rgb, 1.12), uStreek * .5); }
}
`;
// vertex: wind in de lage planten, minder kussens op afstand, verre bomen weg (de beeldjes nemen over). Vlak voor de projectie.
const VERT = (wind, dun, boom) => /* glsl */`
{
  #ifdef USE_INSTANCING
  vec3 ip = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
  #else
  vec3 ip = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
  #endif
  ${wind ? `if (uWindLaag > 0.) { float hh = max(transformed.y, 0.); float f = sin(uTijd * 1.7 + ip.x * .35 + ip.z * .21) + .5 * sin(uTijd * 3.1 + ip.z * .6);
    transformed.xz += vec2(.06, .035) * hh * f * uWindLaag * uWind; }` : ''}
  ${dun ? `if (uDun > 0.) { float dd = distance(ip, cameraPosition); float hs = fract(sin(dot(ip.xz, vec2(12.9898, 78.233))) * 43758.5453);
    if (hs < uDun * smoothstep(uDunA, uDunB, dd)) transformed *= 0.; }` : ''}
  ${boom ? `if (uImp > 0. && distance(ip.xz, cameraPosition.xz) > uImpD) transformed *= 0.;` : ''}
}
`;
// grond veraf lichter: in de grondshader van de wereld de duurste lagen (kussenpatroon, droogtebarsten, afspoeling) overslaan voorbij uVerD,
// met een gerafelde grens (bayer) zodat er geen harde ring komt
const VERAF = [
  ['if (!vert && m < 1.5) c = kussens(c, p, n, m, fw);', 'if (!vert && m < 1.5 && (uVer < .5 || length(p - cameraPosition) < uVerD + 30. * bayer(gl_FragCoord.xy))) c = kussens(c, p, n, m, fw);'],
  ['diffuseColor.rgb = droogLaag(diffuseColor.rgb, vWP, normalize(vWN), m);', 'if (uVer < .5 || length(vWP - cameraPosition) < uVerD + 30. * bayer(gl_FragCoord.xy)) diffuseColor.rgb = droogLaag(diffuseColor.rgb, vWP, normalize(vWN), m);'],
  ['diffuseColor.rgb = erosieLaag(diffuseColor.rgb, vWP, normalize(vWN), m);', 'if (uVer < .5 || length(vWP - cameraPosition) < uVerD * 1.5 + 30. * bayer(gl_FragCoord.xy)) diffuseColor.rgb = erosieLaag(diffuseColor.rgb, vWP, normalize(vWN), m);'],
];
const WIND = new Set(['kussen', 'pol', 'tijm', 'asfodel', 'riet', 'struik', 'kapper', 'ferula', 'bloem', 'brem', 'mirte']);
const DUN = new Set(['kussen', 'pol', 'tijm', 'asfodel', 'steen']);
const BOOM = new Set(['parasolden', 'tamarisk', 'steenlinde', 'aleppoden', 'mastiek', 'oleander', 'johannesbrood', 'eik', 'jeneverbes', 'olijf', 'populier', 'plataan', 'den', 'amandel', 'steeneik', 'ceder', 'esdoorn', 'cipres', 'granaat', 'vijg', 'wegedoorn']);
const gepatcht = new WeakSet(); let verafGevonden = 0;
function patchMat(mat, kind) {
  if (!mat || gepatcht.has(mat)) return 0;
  if (kind === 'person') return patchFiguur(mat);
  if (!mat.onBeforeCompile || mat.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) return 0;
  gepatcht.add(mat);
  const vorige = mat.onBeforeCompile, sleutel = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  const wind = WIND.has(kind), dun = DUN.has(kind), boom = BOOM.has(kind), terr = kind === 'cell';
  mat.onBeforeCompile = (sh, r) => { vorige.call(mat, sh, r);
    if (!sh.fragmentShader.includes('#ifdef USE_FOG\n{ vec3 V = vWP')) return;   // niet de gewone patch van de wereld: niets doen
    Object.assign(sh.uniforms, D);
    let f = sh.fragmentShader.replace('#ifdef USE_FOG\n{ vec3 V = vWP', FRAG + '#ifdef USE_FOG\n{ vec3 V = vWP');
    if (terr) for (const [a, b] of VERAF) if (f.includes(a)) { f = f.replace(a, b); verafGevonden++; }
    sh.fragmentShader = (terr ? '#define DEMO_TERR\n' : '') + DEC + f;
    if (wind || dun || boom) sh.vertexShader = DEC + sh.vertexShader.replace('#include <project_vertex>', VERT(wind, dun, boom) + '#include <project_vertex>');
  };
  mat.customProgramCacheKey = () => sleutel() + '|demo' + (wind ? 'w' : '') + (dun ? 'd' : '') + (boom ? 'b' : '') + (terr ? 't' : '');
  mat.needsUpdate = true; return 1;
}
// figuren: vlakke tinten (drie lichtbanden) en een donkere rand aan de omtrek, zoals getekende figuren voor een geschilderde achtergrond
function patchFiguur(mat) {
  gepatcht.add(mat);
  const vorige = mat.onBeforeCompile && mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ? mat.onBeforeCompile : null, sleutel = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  mat.onBeforeCompile = (sh, r) => { if (vorige) vorige.call(mat, sh, r); sh.uniforms.uCel = D.uCel;
    sh.fragmentShader = 'uniform float uCel;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      if (uCel > 0.) { vec3 c = gl_FragColor.rgb; float l = dot(c, vec3(.3, .59, .11)), b = l < .18 ? .62 : l < .42 ? .82 : 1.;
        vec3 vlak = c / max(l, 1e-3) * mix(l, .36 * b + .08, .75);
        float rim = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition)));
        vlak *= 1. - smoothstep(.62, .8, rim) * .65;
        gl_FragColor.rgb = mix(c, vlak, uCel); }`); };
  mat.customProgramCacheKey = () => sleutel() + '|demofig'; mat.needsUpdate = true; return 1;
}
function patchAlles() { let n = 0; scene.traverse(o => { if (!o.material) return; const k = (o.userData.kind || o.userData.pick || '') + ''; for (const m of [].concat(o.material)) n += patchMat(m, k); }); return n; }

/* ---------- hoogtekaart, textuur, streek ---------- */
function maakHoogte() {
  const W = B.W, top = B.terr.top, n = W.W * W.H, a = new Uint16Array(n);
  for (let i = 0; i < n; i++) a[i] = THREE.DataUtils.toHalfFloat(top[i] ?? 0);
  const t = new THREE.DataTexture(a, W.W, W.H, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; D.uHoog.value = t;
}
function maakSteen() {   // een korrelige, geschilderde steen- en pleistertextuur: vegen, vlekjes en fijne barstjes
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, S, S); let z = 7; const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { const g = 40 + r() * 175 | 0; x.fillStyle = `rgba(${g},${g},${g},${.1 + r() * .22})`; x.save(); x.translate(r() * S, r() * S); x.rotate(r() * 6.283);
    x.beginPath(); x.ellipse(0, 0, 4 + r() * 26, 2 + r() * 7, 0, 0, 6.283); x.fill(); x.restore(); }
  x.strokeStyle = 'rgba(40,40,40,.35)'; x.lineWidth = 1;
  for (let i = 0; i < 40; i++) { let px = r() * S, py = r() * S; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (r() - .5) * 30; py += (r() - .5) * 30; x.lineTo(px, py); } x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; D.uTexK.value = t;
}
function maakStreekTextuur() {   // één penseelstreek: dichter in het midden, haren als lijnen, gerafelde uiteinden
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const x = cv.getContext('2d'); let z = 3; const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const y = 10 + r() * 44, l = 10 + r() * 18, e = 128 - 8 - r() * 22; x.strokeStyle = `rgba(255,255,255,${.35 + r() * .6})`; x.lineWidth = 1.5 + r() * 3;
    x.beginPath(); x.moveTo(l, y); x.bezierCurveTo(40, y + (r() - .5) * 8, 90, y + (r() - .5) * 8, e, y + (r() - .5) * 6); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); return t;
}

/* ---------- wolken aan de hemel ---------- */
const sky = scene.children.find(o => o.material?.uniforms?.uTop);
const skyOud = sky?.material.fragmentShader;
const skyNieuw = skyOud && skyOud.replace('varying vec3 vD;', `varying vec3 vD; uniform float uWolk, uWT;
  float hS(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float nS(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hS(i), hS(i+vec2(1,0)), f.x), mix(hS(i+vec2(0,1)), hS(i+1.), f.x), f.y); }
  float fS(vec2 p){ float f = 0., a = .5; for (int i = 0; i < 5; i++) { f += a * nS(p); p = p * 2.03 + 1.7; a *= .5; } return f; }`)
  .replace('if (vD.y < 0.) c = uHor;', `if (uWolk > 0. && vD.y > 0.) {
      vec2 q = vD.xz / (vD.y + .1) * 1.3 + vec2(uWT * .004, uWT * .0015); q.x *= .55;
      float f = fS(q), f2 = fS(q + normalize(uSun.xz + 1e-4) * .12);
      float d = smoothstep(.5, .74, f) * smoothstep(0., .2, vD.y);
      float lit = clamp((f - f2) * 5. + .55, .2, 1.);
      vec3 cc = mix(mix(uHor, vec3(.55, .57, .6), .6), mix(vec3(1., .97, .9), uSunCol, .5) * 1.04, lit); cc = mix(cc, uHor, smoothstep(.25, 0., vD.y) * .55);
      c = mix(c, cc, d * .9 * (1. - uNight * .75) * uWolk); }
    if (vD.y < 0.) c = uHor;`);
if (sky && skyNieuw) { sky.material.uniforms.uWolk = { value: 0 }; sky.material.uniforms.uWT = D.uTijd; sky.material.fragmentShader = skyNieuw; sky.material.needsUpdate = true; }

/* ---------- nabewerking: eigen keten ---------- */
const AF = { uGrade: { value: 0 }, uDoek: { value: 0 }, uHitte: { value: 0 }, uScherp: { value: 0 }, uTijd: D.uTijd, px: { value: new THREE.Vector2() } };
const AFWERK = {
  uniforms: { tDiffuse: { value: null }, ...AF },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uGrade, uDoek, uHitte, uScherp, uTijd; uniform vec2 px; varying vec2 vUv;
    float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+1.), f.x), f.y); }
    float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
    vec3 bruegel(vec3 c){ c = pow(max(c, 0.), vec3(2.2)); c *= 1.08; c = c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c = pow(clamp(c, 0., 1.), vec3(1./2.2));
      float l = lum(c); c = mix(vec3(l), c, .88); c = mix(c, c * vec3(1.05, 1., .86), .6); return mix(c, vec3(l) * vec3(1.02, .98, .88), smoothstep(.7, 1., l) * .15); }
    vec3 ghibli(vec3 c){ float l = lum(c); c = mix(vec3(l), c, 1.28); c *= mix(vec3(.80, .90, 1.12), vec3(1.06, 1.01, .90), smoothstep(.25, .7, l));
      c = mix(c, c + vec3(.03, .05, .10), (1. - smoothstep(0., .35, l)) * .6); return pow(max(c, 0.), vec3(.94)); }
    void main(){
      vec2 uv = vUv;
      if (uHitte > 0.) { vec2 o = vec2(n2(uv * vec2(60., 30.) + vec2(0., uTijd * 1.3)), n2(uv * vec2(60., 30.) - vec2(uTijd * .9, uTijd * 1.1))) - .5; uv += o * px * 3. * uHitte * smoothstep(.7, .25, uv.y); }
      vec3 c = texture2D(tDiffuse, uv).rgb;
      if (uScherp > 0.) { vec3 n = texture2D(tDiffuse, uv + vec2(0., px.y)).rgb + texture2D(tDiffuse, uv - vec2(0., px.y)).rgb + texture2D(tDiffuse, uv + vec2(px.x, 0.)).rgb + texture2D(tDiffuse, uv - vec2(px.x, 0.)).rgb;
        c = max(c + (c - n * .25) * .45 * uScherp, 0.); }
      if (uGrade > 1.5) c = ghibli(c); else if (uGrade > .5) c = bruegel(c);
      if (uDoek > 0.) { vec2 fp = gl_FragCoord.xy; float weef = (sin(fp.x * 1.9) * sin(fp.y * 1.7)) * .5 + .5; float g = h2(fp + fract(uTijd) * 37.);
        c *= 1. + ((weef - .5) * .035 + (g - .5) * .05) * uDoek; vec2 d = vUv - .5; c *= 1. - dot(d, d) * .55 * uDoek; }
      c += (h2(gl_FragCoord.xy + 17.) - .5) / 255.;   // tegen trapjes in zachte verlopen
      gl_FragColor = vec4(c, 1.); }`
};
const STREEKPAS = {
  uniforms: { tDiffuse: { value: null }, px: AF.px },
  vertexShader: AFWERK.vertexShader,
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform vec2 px; varying vec2 vUv;
    float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); } float hS(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){ vec2 g = vec2(0.); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { float l = lum(texture2D(tDiffuse, vUv + vec2(i, j) * px * 2.).rgb); g += vec2(float(i), float(j)) * l; }
      vec2 d = length(g) > 1e-4 ? normalize(vec2(-g.y, g.x)) : vec2(.7, .7); float a = hS(floor(gl_FragCoord.xy / 6.)) * 6.283; d = normalize(mix(d, vec2(cos(a), sin(a)), .35));
      vec3 s = vec3(0.); float w = 0.; for (int k = -6; k <= 6; k++) { float f = 1. - abs(float(k)) / 7.; s += texture2D(tDiffuse, vUv + d * px * float(k) * 1.4).rgb * f; w += f; }
      s /= w; vec2 qq = vec2(dot(gl_FragCoord.xy, d), dot(gl_FragCoord.xy, vec2(-d.y, d.x))); float rib = .94 + .06 * sin(qq.y * 1.9 + hS(floor(qq / vec2(14., 4.))) * 6.);
      gl_FragColor = vec4(s * rib, 1.); }`
};
const KLEM = { uniforms: { tDiffuse: { value: null } }, vertexShader: AFWERK.vertexShader,
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); bool ok = c.r >= 0. && c.g >= 0. && c.b >= 0. && c.r < 1e4 && c.g < 1e4 && c.b < 1e4; gl_FragColor = vec4(ok ? min(c.rgb, vec3(4.)) : vec3(0.), 1.); }' };
let keten = null, pasStreek = null, pasGloed = null, pasAf = null;
function bouwKeten() {
  const w = innerWidth, h = innerHeight;
  const rt = new THREE.WebGLRenderTarget(w * PR, h * PR, { type: THREE.HalfFloatType, samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const c = new EffectComposer(R, rt); c.setPixelRatio(PR); c.setSize(w, h);
  for (const t of [c.renderTarget1, c.renderTarget2]) { t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; }   // zoals beeld.js: rekenen in schermkleuren
  c.addPass(new RenderPass(scene, camera)); c.addPass(new ShaderPass(KLEM));
  pasStreek = new ShaderPass(STREEKPAS); pasStreek.enabled = false; c.addPass(pasStreek);
  pasGloed = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .3 * .55, .55, .8); c.addPass(pasGloed);
  pasAf = new ShaderPass(AFWERK); c.addPass(pasAf);
  keten?.dispose(); keten = c; kettingMaat();
}
function kettingMaat() { if (!keten) return; keten.setPixelRatio(PR); keten.setSize(innerWidth, innerHeight); AF.px.value.set(1 / (innerWidth * PR), 1 / (innerHeight * PR)); }
const ketenNodig = () => pasStreek?.enabled || pasGloed?.enabled || AF.uGrade.value || AF.uDoek.value || AF.uHitte.value || AF.uScherp.value;
// het hoofdbeeld omleiden: beeld.js roept renderer.render(scene, camera) op het scherm; wij tekenen het door de keten
const render0 = R.render.bind(R); let inKeten = false;
let tq = null; const ext = R.getContext().getExtension('EXT_disjoint_timer_query_webgl2'); const gl = R.getContext(); let gpuMs = null, lopend = [];
R.render = (sc, cam) => {
  if (sc !== scene || inKeten || R.getRenderTarget() !== null) return render0(sc, cam);
  let qq = null; if (ext && lopend.length < 3) { qq = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, qq); }
  if (keten && ketenNodig()) { inKeten = true; R.info.autoReset = false; R.info.reset(); keten.render(); inKeten = false; } else { R.info.autoReset = true; render0(sc, cam); }
  if (qq) { gl.endQuery(ext.TIME_ELAPSED_EXT); lopend.push(qq); }
};
function leesGpu() {
  if (!ext) return; const disj = gl.getParameter(ext.GPU_DISJOINT_EXT);
  while (lopend.length && gl.getQueryParameter(lopend[0], gl.QUERY_RESULT_AVAILABLE)) { const qq = lopend.shift(); const ns = gl.getQueryParameter(qq, gl.QUERY_RESULT); gl.deleteQuery(qq); if (!disj) gpuMs = gpuMs == null ? ns / 1e6 : gpuMs * .9 + ns / 1e6 * .1; }
}

/* ---------- eigen lagen ---------- */
const laag = new THREE.Group(); scene.add(laag);
// deeltjes rond de camera: bladeren (herfst), pluis (zomer), vuurvliegjes ('s nachts in de zomer)
const NP = 700, pg = new THREE.BufferGeometry(); { const p = new Float32Array(NP * 3), s = new Float32Array(NP); for (let i = 0; i < NP; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); s[i] = Math.random(); }
  pg.setAttribute('position', new THREE.BufferAttribute(p, 3)); pg.setAttribute('sd', new THREE.BufferAttribute(s, 1)); }
const DU = { uTijd: D.uTijd, uMid: { value: new THREE.Vector3() }, uSoort: { value: 0 }, uSchaal: { value: 600 }, uAmt: { value: 0 } };
const deeltjes = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: DU, transparent: true, depthWrite: false,
  vertexShader: `attribute float sd; uniform float uTijd, uSoort, uSchaal; uniform vec3 uMid; varying float vS; varying float vA;
    void main(){ float B = 70.; vec3 p = position * B; float val = uSoort < 1.5 ? (uSoort < .5 ? 1.6 : .35) : 0.;
      p.y = mod(p.y - uTijd * val * (.6 + sd * .8), 22.); p.x += sin(uTijd * (.7 + sd) + sd * 20.) * (uSoort > 1.5 ? 1.5 : 1.) + uTijd * (uSoort < 1.5 ? 1.2 : .1);
      p.z += cos(uTijd * (.5 + sd) + sd * 13.) * 1.2; p.xz = mod(p.xz - uMid.xz + B * .5, B) + uMid.xz - B * .5; p.y += uMid.y - 2.;
      vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; vS = sd;
      gl_PointSize = (uSoort < .5 ? .22 : uSoort < 1.5 ? .14 : .12) * uSchaal / -mv.z; vA = smoothstep(80., 10., -mv.z); }`,
  fragmentShader: `uniform float uSoort, uTijd, uAmt; varying float vS; varying float vA;
    void main(){ vec2 q = gl_PointCoord - .5; float r = length(q); if (r > .5) discard;
      vec3 c = uSoort < .5 ? mix(vec3(.62, .36, .12), vec3(.78, .58, .2), vS) : uSoort < 1.5 ? vec3(.97, .95, .9) : vec3(1., .92, .45) * 1.6;
      float a = uSoort < 1.5 ? smoothstep(.5, .3, r) * .9 : smoothstep(.5, 0., r) * (.5 + .5 * sin(uTijd * (2. + vS * 3.) + vS * 30.));
      gl_FragColor = vec4(c, a * vA * uAmt); }` }));
deeltjes.frustumCulled = false; deeltjes.visible = false; laag.add(deeltjes);
// vogelzwerm (spreeuwen): een wolk die vervormt en draait boven de akkers
const NZ = 420, vogel = new THREE.BufferGeometry(); vogel.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .18, -.32, 0, -.06, 0, .02, -.08, 0, 0, .18, .32, 0, -.06, 0, .02, -.08]), 3)); vogel.computeVertexNormals();
const zwerm = new THREE.InstancedMesh(vogel, new THREE.MeshBasicMaterial({ color: 0x241f1c, side: THREE.DoubleSide, fog: true }), NZ); zwerm.frustumCulled = false; zwerm.visible = false; laag.add(zwerm);
const ZB = Array.from({ length: NZ }, () => { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.cbrt(Math.random()); return [Math.sqrt(1 - u * u) * Math.cos(a) * r, u * r, Math.sqrt(1 - u * u) * Math.sin(a) * r, Math.random() * 6.283]; });
let zwermMid = null; const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), ev = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
function zwermStap(t) {
  if (!zwermMid) return; const [cx, cy, cz] = zwermMid;
  const mx = cx + Math.sin(t * .05) * 60, mz = cz + Math.sin(t * .037 + 1) * 45, my = cy + 32 + Math.sin(t * .11) * 6;
  const sx = 14 + 9 * Math.sin(t * .23), sy = 4 + 2.5 * Math.sin(t * .31 + 1), sz = 9 + 7 * Math.sin(t * .19 + 2), rot = t * .07 + Math.sin(t * .13) * .8;
  const kr = Math.cos(rot), sr = Math.sin(rot);
  for (let i = 0; i < NZ; i++) { const b = ZB[i]; const w = Math.sin(t * 1.3 + b[3]) * .12;
    let x = b[0] * sx * (1 + w), y = b[1] * sy + Math.sin(t * .9 + b[0] * 3) * 2.2, z = b[2] * sz * (1 - w);
    const X = x * kr - z * sr, Z = x * sr + z * kr; ev.set(Math.sin(t * 11 + b[3] * 5) * .9, rot + 1.57, 0); qt.setFromEuler(ev);
    m4.compose(v3.set(mx + X, my + y, mz + Z), qt, s3.setScalar(1.3)); zwerm.setMatrixAt(i, m4); }
  zwerm.instanceMatrix.needsUpdate = true;
}
// vuur: schijnsel op de grond (goedkoop) en echte lichtbronnen (duurder); op de pleinen van de dorpen
const vuren = [], gloedMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4,
  uniforms: { uSterk: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float uSterk; varying vec2 vUv; void main(){ float r = length(vUv - .5) * 2.; float a = pow(max(1. - r, 0.), 2.2); gl_FragColor = vec4(vec3(1., .55, .22) * a * uSterk, 1.); }' });
const lichten = [];
function maakVuren() {
  const W = B.W; const plekken = (W.plazas || []).map(p => p.well).filter(c => c != null).slice(0, 4);
  for (const c of plekken) { const [x, y, z] = B.celXYZ(c); const px = x + 2.5, pz = z + 1.5, py = B.hoogteOp ? B.hoogteOp(px, pz) ?? y : y;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), gloedMat); m.rotation.x = -Math.PI / 2; m.position.set(px, py + .25, pz); m.visible = false; laag.add(m);
    const l = new THREE.PointLight(0xff9a50, 0, 22, 2); l.position.set(px, py + 1.6, pz); vuren.push({ m, l, p: [px, py, pz] }); }
  if (plekken.length) { const [x, y, z] = B.celXYZ(plekken[0]); zwermMid = [x, y, z]; }
}

/* ---------- bomen: kruinvormen, verre beeldjes, kruinen uit streken ---------- */
// dezelfde vormregels als de wereld (boomVorm): per soort en variant de bladklompen (middelpunt, straal, kleur)
const KLEIN = new Set(['kussen', 'tijm', 'asfodel', 'kapper', 'wijnrank', 'ferula', 'struik', 'brem', 'mirte', 'wegedoorn', 'mastiek', 'riet']);
const variantVan = t => { const n = TREES[t.type]; if (KLEIN.has(n)) return 1; if (t.old || t.hak || t.s > 1.32) return 0; const h = Math.sin(t.x * 7.13 + t.z * 3.71) * 9631.7; return 1 + ((h - Math.floor(h)) < .5 ? 0 : 1); };
const KLOMP = new Map();
function klompen(t) { const k = t.type * 8 + variantVan(t); if (!KLOMP.has(k)) { const v = boomVorm(t.type, k & 7); KLOMP.set(k, v ? v.filter(p => p.klomp || (p.ico && p.m !== 31)) : []); } return KLOMP.get(k); }
// verre bomen als één schijfje (beeldje) met de gemiddelde kruinkleur: vanaf uImpD neemt dit de plaats in van de echte boom
let imp = null;
function maakImpostors() {
  const L = B.W.trees.filter(t => !t.dood && !KLEIN.has(TREES[t.type]));
  const pos = new Float32Array(L.length * 3), col = new Float32Array(L.length * 3), sz = new Float32Array(L.length), c = new THREE.Color(), som = new THREE.Color();
  L.forEach((t, i) => { const ks = klompen(t); const sc = t.s * (t.old ? 1.2 : 1); let hy = 0, r = 0; som.setRGB(0, 0, 0);
    for (const p of ks) { hy += p.t[1]; r = Math.max(r, Math.hypot(p.t[0], p.t[2]) + p.s[0]); som.add(c.set(p.c)); }
    const n = Math.max(1, ks.length); const y = (B.hoogteOp?.(t.x, t.z) ?? 0) + hy / n * sc;
    pos.set([t.x, y, t.z], i * 3); som.multiplyScalar(.82 / n); col.set([som.r, som.g, som.b], i * 3); sz[i] = Math.max(1.5, r * 2 * sc); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); const gr = x.createRadialGradient(32, 36, 4, 32, 32, 31);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.75, '#ddd'); gr.addColorStop(1, 'rgba(160,160,160,0)'); x.fillStyle = gr; x.beginPath(); x.arc(32, 32, 31, 0, 6.283); x.fill();
  const m = new THREE.PointsMaterial({ size: 1, vertexColors: true, map: new THREE.CanvasTexture(cv), alphaTest: .5, sizeAttenuation: true, fog: true });
  m.onBeforeCompile = sh => { sh.uniforms.uImpD = D.uImpD; sh.vertexShader = 'attribute float sz; uniform float uImpD;\n' + sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * sz;')
    .replace('#include <project_vertex>', '#include <project_vertex>\n if (distance((modelMatrix * vec4(position, 1.)).xz, cameraPosition.xz) < uImpD) gl_Position = vec4(2., 2., 2., 1.);'); };
  imp = new THREE.Points(g, m); imp.frustumCulled = false; imp.visible = false; laag.add(imp);
}
// kruinen uit streken: rond elke bladklomp van de bomen bij het dorp kaartjes met een penseelstreek, schuin op het oppervlak van de kruin
let kaart = null;
function maakKaarten() {
  const tg = B.controls.target, L = B.W.trees.filter(t => !t.dood && Math.hypot(t.x - tg.x, t.z - tg.z) < 130);
  const rij = []; let z = 11; const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for (const t of L) { const sc = t.s * (t.old ? 1.2 : 1), y0 = B.hoogteOp?.(t.x, t.z) ?? 0, cr = Math.cos(t.rot), sr = Math.sin(t.rot);
    for (const p of klompen(t)) { const rr = Math.max(p.s[0], p.s[2]) * sc, n = Math.min(40, Math.max(4, Math.round(rr * rr * 3.2)));
      const cx = t.x + (p.t[0] * cr + p.t[2] * sr) * sc, cz = t.z + (-p.t[0] * sr + p.t[2] * cr) * sc, cy = y0 + p.t[1] * sc;
      for (let k = 0; k < n; k++) { const u = r() * 2 - 1, a = r() * 6.283, w = Math.sqrt(1 - u * u); const nx = w * Math.cos(a), ny = u * .8 + .2, nz = w * Math.sin(a);
        const f = sc * (1.02 + r() * .12); rij.push([cx + nx * p.s[0] * f, cy + ny * p.s[1] * f, cz + nz * p.s[2] * f, nx, ny, nz, rr * (.9 + r() * .5), p.c, r()]); } } }
  const pg = new THREE.PlaneGeometry(1, .5); const tex = maakStreekTextuur();
  const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: .35, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(pg, mat, Math.max(1, rij.length)); const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), qr = new THREE.Quaternion(), nrm = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), c = new THREE.Color();
  rij.forEach((d, i) => { nrm.set(d[3], d[4], d[5]).normalize(); qq.setFromUnitVectors(Z, nrm); qr.setFromAxisAngle(Z, d[8] * 6.283); qq.multiply(qr);
    m4.compose(new THREE.Vector3(d[0], d[1], d[2]), qq, new THREE.Vector3(d[6], d[6], 1)); mesh.setMatrixAt(i, m4);
    c.set(d[7]).multiplyScalar(.7 + d[8] * .6).offsetHSL((d[8] - .5) * .05, 0, 0); if (d[4] > .5) c.multiplyScalar(1.12); mesh.setColorAt(i, c); });
  mesh.count = rij.length; mesh.receiveShadow = true; mesh.castShadow = false; mesh.visible = false; mesh.userData.kind = 'kaart'; laag.add(mesh); kaart = mesh;
  console.info('demo: streekkaartjes', rij.length, 'op', L.length, 'bomen');
}

/* ---------- lichtkleur: gekleurde schaduw ---------- */
// schaduw krijgt alleen hemellicht; maak je dat koeler en de zon warmer, dan worden schaduwen blauw en helder i.p.v. grijs (Ghibli)
const KOEL = new THREE.Color('#8fb0e8'), WARM = new THREE.Color('#ffd2a0');
const basis = { hc: new THREE.Color(), hi: 1, zc: new THREE.Color(), gezet: { hc: new THREE.Color(-1, 0, 0), hi: -1, zc: new THREE.Color(-1, 0, 0) } };
let schaduwKleur = 0;
function lichtKleur() {
  const g = basis.gezet;
  if (!hemi.color.equals(g.hc) || hemi.intensity !== g.hi) { basis.hc.copy(hemi.color); basis.hi = hemi.intensity; }
  if (!zon.color.equals(g.zc)) basis.zc.copy(zon.color);
  // bij regen (bewolkt) geen zonlicht meer, dus geen schaduw: het licht komt van de hele hemel. De wereld dimt de zon nu maar tot 40 %.
  const rg = Math.min(1, B.V.U.uRain.value * 1.4); zon.intensity *= (1 - rg * .95) / (1 - Math.min(1, B.V.U.uRain.value) * .6);
  hemi.color.copy(basis.hc).lerp(KOEL, .45 * schaduwKleur); hemi.intensity = basis.hi * (1 + .35 * schaduwKleur) * (1 + .7 * rg); zon.color.copy(basis.zc).lerp(WARM, .25 * schaduwKleur);
  g.hc.copy(hemi.color); g.hi = hemi.intensity; g.zc.copy(zon.color);
}

/* ---------- op tweeën: figuren 12 houdingen per seconde ---------- */
let opTweeen = false;
function haakTweeen() {
  const p = window.__people; if (p && !p.__demo) { const u = p.update.bind(p); let last = -1; p.update = (h, t, ...r) => { if (opTweeen && t - last < 1 / 12) return; last = t; return u(h, t, ...r); }; p.__demo = 1; }
  const l = B.lopers; if (l && !l.__demo) { const u = l.update.bind(l); let acc = 0; l.update = (dt, t, ...r) => { if (!opTweeen) return u(dt, t, ...r); acc += dt; if (acc < 1 / 12) return; const d = acc; acc = 0; return u(d, t, ...r); }; l.__demo = 1; }
}

/* ---------- elk beeld ---------- */
let elkBeeldSchaduw = false, nacht = 0;
function perBeeld(dt, t) {
  D.uTijd.value = t; lichtKleur(); leesGpu();
  if (elkBeeldSchaduw) R.shadowMap.needsUpdate = true;
  const tg = B.controls.target, afst = camera.position.distanceTo(tg), uur = B.state.hour, sz = B.state.season;
  nacht = uur < 6 || uur > 20.5 ? 1 : uur < 7 ? 7 - uur : uur > 19.5 ? uur - 19.5 : 0;
  if (deeltjes.visible) { DU.uMid.value.copy(tg); DU.uSchaal.value = R.domElement.height * .9;
    DU.uSoort.value = nacht > .5 && sz === 1 ? 2 : sz === 2 ? 0 : 1; DU.uAmt.value = (nacht > .5 && sz !== 1 ? 0 : 1) * (sz === 3 ? 0 : 1) * Math.max(0, 1 - afst / 220); }
  if (zwerm.visible) zwermStap(t);
  for (const v of vuren) { const fl = .8 + .2 * Math.sin(t * 13 + v.p[0]) * Math.sin(t * 7.3 + v.p[2]); gloedMat.uniforms.uSterk.value = (.35 + .9 * nacht); v.m.scale.setScalar(.95 + .08 * fl);
    v.l.intensity = lichtAan ? (40 + 80 * nacht) * fl : 0; }
}
let lichtAan = false;

/* ---------- de opties ---------- */
// kost: geschat deel van een beeld op de iPhone (meting in testbrowser, zie de afweeglijst); adv: advies [iPhone, pc]; th: jouw keuze in de lijst
const kg = { winst: 'Ruimte maken', gratis: 'Quasi gratis', middel: 'Middelmatig', zwaar: 'Zwaar (enkel pc)', niet: 'Nog niet in de demo (vraagt werk in de wereldcode)' };
let zwaarGeheugen = null;
const O = [
  { id: 'pr', k: 'winst', naam: 'Pixelverhouding', kost: '−30 % bij 1,5 i.p.v. 2', adv: ['1,5 + verscherpen', '2'], th: 'ja', soort: 'keuze', waarden: [[1, '1'], [1.25, '1,25'], [1.5, '1,5'], [1.75, '1,75'], [2, '2']], standaard: () => PR, zet: v => zetPR(v), meer: 'Hoeveel beeldpunten per schermpunt. De wereld zakt dit zelf bij traagheid; in de demo staat dat vangnet uit, zodat je eerlijk kan meten.' },
  { id: 'scherp', k: 'winst', naam: 'Verscherpen', kost: '≈ 2 %', adv: ['aan', 'uit'], th: 'ja', zet: v => { AF.uScherp.value = v ? 1 : 0; }, meer: 'Maakt een lagere pixelverhouding bijna onzichtbaar.' },
  { id: 'dun', k: 'winst', naam: 'Minder kussens op afstand', kost: 'winst', adv: ['aan', 'aan'], th: 'ja', zet: v => { D.uDun.value = v ? .8 : 0; }, meer: 'Vanaf 35 m vallen geleidelijk kussens, pollen en stenen weg (tot 80 % op 140 m). Ze worden niet getekend; de grondtextuur blijft. Echte culling (ze ook niet meer aanleveren) is de stap daarna in de wereldcode.' },
  { id: 'boom', k: 'winst', naam: 'Volle boomvorm tot', kost: '±', adv: ['0,7', '1,5'], th: 'ja', soort: 'keuze', waarden: [[.7, '0,7×'], [1, '1×'], [1.5, '1,5×']], standaard: () => 1, zet: v => B.V.zetBoomDetail(v), meer: 'Hoe ver de volle boomvorm getoond wordt voor de eenvoudige kruin. Platte beeldjes voor verre bomen (impostors) zitten nog niet in de demo.' },
  { id: 'ver', k: 'winst', naam: 'Grondshader veraf lichter', kost: 'winst ≈ 5-10 %', adv: ['aan', 'aan'], th: 'ja', zet: v => { D.uVer.value = v ? 1 : 0; }, meer: 'Voorbij 140 m slaat de grond het kussenpatroon, de droogtebarsten en de afspoeling over (met een gerafelde grens). Daar zie je ze door de nevel toch amper. In de wereld zelf kan het nog verder: een aparte, korte grondshader voor veraf.' },
  { id: 'imp', k: 'winst', naam: 'Verre bomen als beeldjes', kost: 'winst', adv: ['aan', 'twijfel'], th: 'ja', zet: v => { D.uImp.value = v ? 1 : 0; if (imp) imp.visible = v; }, meer: 'Voorbij 170 m wordt elke boom één rond schijfje in zijn kruinkleur. Zoom uit (Eiland) om het te zien en te vergelijken. Eerste versie: nog zonder licht en schaduwkant; in de wereld zou dat een klein vooraf getekend beeldje per soort worden.' },
  { id: 'twee', k: 'winst', naam: 'Figuren op tweeën', kost: '−0,1 ms', adv: ['twijfel', 'twijfel'], th: 'testen', zet: v => { opTweeen = v; }, meer: 'Mensen bewegen met 12 houdingen per seconde, zoals handgetekende animatie. De camera blijft vloeiend.' },
  { id: 'doek', k: 'gratis', naam: 'Doekkorrel en vignet', kost: '≈ 0,5 %', adv: ['aan', 'aan'], th: 'ja (twijfel)', zet: v => { AF.uDoek.value = v ? 1 : 0; }, meer: 'Fijne weefselkorrel en donkerder randen. Bekijk het op een groot scherm.' },
  { id: 'grade', k: 'gratis', naam: 'Kleurgradering', kost: '≈ 1 %', adv: ['Bruegel', 'Bruegel'], th: 'ja / Ghibli testen', soort: 'keuze', waarden: [[0, 'Uit'], [1, 'Bruegel'], [2, 'Ghibli']], standaard: () => 0, zet: v => { AF.uGrade.value = v; }, meer: 'Bruegel: warme aardetinten, zachte hooglichten. Ghibli: voller, koele heldere schaduwen. Later per seizoen een eigen palet.' },
  { id: 'schkleur', k: 'gratis', naam: 'Gekleurde schaduwen', kost: '≈ 0', adv: ['aan', 'aan'], th: 'testen', zet: v => { schaduwKleur = v ? 1 : 0; }, meer: 'Hemellicht koeler, zon warmer: schaduwen worden helder blauw i.p.v. grijs. Hier via de lichtkleur; in de wereld kan het fijner per materiaal.' },
  { id: 'wind', k: 'gratis', naam: 'Wind in lage planten en velden', kost: '≈ 1 %', adv: ['aan', 'aan'], th: 'ja', zet: v => { D.uWindLaag.value = v ? 1 : 0; D.uGolf.value = v ? 1 : 0; }, meer: 'Kussens, gras en struiken wiegen mee met de wind van het weer; over gras en akkers trekken lichte golven.' },
  { id: 'deeltjes', k: 'gratis', naam: 'Deeltjes per seizoen', kost: '≈ 0,5 %', adv: ['aan', 'aan'], th: 'ja', zet: v => { deeltjes.visible = v; }, meer: 'Herfst: vallende bladeren. Lente en zomer: pluis. Zomernacht: vuurvliegjes. Alleen dichtbij. Kies het seizoen hieronder.' },
  { id: 'zwerm', k: 'gratis', naam: 'Vogelzwerm', kost: '≈ 0,5 %', adv: ['aan', 'aan'], th: 'ja (zeker)', zet: v => { zwerm.visible = v; }, meer: 'Een zwerm spreeuwen boven het eerste dorp, die draait en vervormt. Zoom uit om hem te zien.' },
  { id: 'hitte', k: 'gratis', naam: 'Hittetrilling', kost: '≈ 1,3 %', adv: ['aan in de zomer', 'aan in de zomer'], th: 'ja', zet: v => { AF.uHitte.value = v ? 1 : 0; }, meer: 'De lucht trilt boven het land, sterker onderaan het beeld. Later alleen bij hitte en boven ovens.' },
  { id: 'plas', k: 'gratis', naam: 'Plassen na regen', kost: '≈ 1,5 %', adv: ['aan na regen', 'aan na regen'], th: 'ja', zet: v => { D.uPlas.value = v ? 1 : 0; }, meer: 'Natte vlekken op vlakke grond die de hemel spiegelen. Hier altijd aan om te bekijken; later alleen na een bui, en ze drogen op.' },
  { id: 'vuur', k: 'gratis', naam: 'Schijnsel van vuur', kost: '≈ 0,5 %', adv: ['aan', 'aan'], th: 'ja', zet: v => { for (const f of vuren) f.m.visible = v; }, meer: 'Warme vlek op de grond rond een vuur op de pleinen, sterker bij avond. Geen echt licht. Zet de tijd op avond.' },
  { id: 'wolk', k: 'gratis', naam: 'Wolken aan de hemel', kost: '≈ 0,5 %', adv: ['aan', 'aan'], th: 'ja', zet: v => { if (sky) sky.material.uniforms.uWolk.value = v ? 1 : 0; }, meer: 'Alleen zichtbaar als de camera laag staat en de horizon toont: kies het standpunt Horizon.' },
  { id: 'kom', k: 'gratis', naam: 'Zonvlekken door het bladerdak', kost: '≈ 0,5 %', adv: ['aan', 'aan'], th: 'testen', zet: v => { D.uKom.value = v ? 1 : 0; }, meer: 'Op grond in de schaduw van bomen verschijnen ronde vlekjes zon die zacht bewegen (komorebi). Kijk in de straat of onder de bomen bij het plein.' },
  { id: 'cel', k: 'gratis', naam: 'Figuren vlak geschilderd met rand', kost: '≈ 0,5 %', adv: ['twijfel', 'twijfel'], th: 'testen', zet: v => { D.uCel.value = v ? 1 : 0; }, meer: 'Mensen in drie vlakke lichttinten met een donkere omtrek, zoals getekende figuren voor een geschilderde achtergrond. Kijk in de straat.' },
  { id: 'gloed', k: 'gratis', naam: 'Gloed (bestaat al)', kost: '≈ 3 %', adv: ['aan', 'aan'], th: '—', standaard: () => true, zet: v => { if (pasGloed) pasGloed.enabled = v; }, meer: 'Ter vergelijking: de gloed die de wereld nu al heeft.' },
  { id: 'streek', k: 'middel', naam: 'Penseelstreken op de oppervlakken', kost: '≈ 3 %', adv: ['twijfel', 'aan'], th: 'testen', zet: v => { D.uStreek.value = v ? 1 : 0; }, meer: 'Streken vast op muren, rotsen, grond en kruinen, langs de hoogtelijnen; ze draaien mee met de camera. Eerste versie, nog grof.' },
  { id: 'aoh', k: 'middel', naam: 'Hoekschaduw uit de hoogtekaart', kost: '≈ 3 %', adv: ['aan', 'aan'], th: 'ja', zet: v => { D.uAOh.value = v ? 1 : 0; }, meer: 'Dalbodems, de voet van terrassen en kliffen en alles wat in een kom ligt, krijgt minder hemellicht. Hier live berekend (16 metingen per beeldpunt); in de wereld kan het één keer gebakken worden bij het opbouwen van de tegels, en dan kost het niets.' },
  { id: 'tex', k: 'middel', naam: 'Geschilderde texturen zonder herhaling', kost: '≈ 2 %', adv: ['aan', 'aan'], th: 'ja', zet: v => { D.uTex.value = v ? 1 : 0; }, meer: 'Muren, pleister, kalk, hout en rots krijgen een korrelige, geschilderde textuur. Elk stuk wordt twee keer opgezocht in een andere draaiing en verschuiving, en die twee worden gemengd: zo zie je geen herhaling. Alleen dichtbij (tot 120 m). Kijk in de straat.' },
  { id: 'licht', k: 'middel', naam: 'Echte lichtbronnen bij het vuur (4)', kost: '≈ 5 %', adv: ['twijfel', 'aan'], th: 'ja (voorkeur)', zet: v => { lichtAan = v; if (v) for (const f of vuren) if (!f.l.parent) laag.add(f.l); }, meer: 'Het vuur verlicht echt muren en figuren. De eerste keer aanzetten laat alle shaders opnieuw bouwen (even haperen).' },
  { id: 'zacht', k: 'gratis', naam: 'Zachte schaduwranden', kost: '≈ 0 tot 1 %', adv: ['twijfel', 'aan'], th: 'testen', zet: v => { zon.shadow.radius = v ? 3.5 : 1; R.shadowMap.needsUpdate = true; }, meer: 'De schaduwproef tast dezelfde punten af, maar wijder uit elkaar: zachtere randen voor bijna niets. Bij grote waarden kan de rand korrelig worden.' },
  { id: 'k4096', k: 'middel', naam: 'Schaduwkaart 4096', kost: '≈ 4 %, +48 MB', adv: ['uit', 'aan'], th: 'testen', zet: v => { const n = v ? 4096 : 2048; if (zon.shadow.mapSize.x !== n) { zon.shadow.map?.dispose(); zon.shadow.map = null; zon.shadow.mapSize.set(n, n); R.shadowMap.needsUpdate = true; } }, meer: 'Scherpere schaduwranden van takken, luifels en figuren.' },
  { id: 'elk', k: 'middel', naam: 'Schaduw elk beeld vernieuwen', kost: '≈ 11 %', adv: ['uit', 'aan'], th: '—', zet: v => { elkBeeldSchaduw = v; }, meer: 'Schaduwen van lopende figuren schuiven vloeiend mee in plaats van om de drie beelden.' },
  { id: 'kaart', k: 'zwaar', naam: 'Kruinen uit penseelstreken', kost: '≈ 8-20 %', adv: ['uit', 'twijfel'], th: 'testen op bomen en struiken', zet: v => { if (kaart) kaart.visible = v; }, meer: 'Rond elke bladklomp van de bomen en struiken bij het dorp liggen schuine kaartjes met een penseelstreek, zodat de kruin uit streken bestaat en de rand rafelt. Alleen rond het eerste dorp (130 m). Eerste versie.' },
  { id: 'filter', k: 'zwaar', naam: 'Penseelstreken als schermfilter', kost: '≈ 9 %', adv: ['uit', 'twijfel'], th: 'testen', zet: v => { if (pasStreek) pasStreek.enabled = v; }, meer: 'Het hele beeld uitgesmeerd langs de vormen. Ter vergelijking met de streken op de oppervlakken.' },
  { id: 'n-fig', k: 'niet', naam: 'Meer detail in figuren dichtbij', kost: '≈ 2 %', adv: ['aan', 'aan'], th: 'ja', meer: '' },
  { id: 'n-rook', k: 'niet', naam: 'Zachte rook en mist aan de grond', kost: '≈ 4 %', adv: ['uit', 'aan'], th: 'testen (desktop)', meer: '' },
];
const AAN = new Set(['aan', 'Bruegel', '1,5 + verscherpen', '2', '1,5', 'aan in de zomer', 'aan na regen']);
const advKlas = a => AAN.has(a) ? 'aan' : a === 'uit' ? 'uit' : a === 'twijfel' ? 'twijfel' : 'aan';
const staat = {};
function teken() {
  const groepen = Object.keys(kg);
  $('opts').innerHTML = `
    <div class="rij"><button data-prof="gsm">Advies iPhone</button><button data-prof="pc">Advies pc (RTX 3090)</button><button data-prof="uit">Alles uit</button></div>
    <div class="rij"><button id="vgl" style="flex:1">Vergelijk: houd ingedrukt = alles uit</button></div>
    <div class="rij"><button data-zicht="dorp">Dorp</button><button data-zicht="straat">Straat</button><button data-zicht="start">Eiland</button><button data-zicht="horizon">Horizon</button></div>
    <div class="rij">${['lente', 'zomer', 'herfst', 'winter'].map((s, i) => `<button data-sz="${i}">${s}</button>`).join('')}</div>
    <label class="uitleg" for="uur">Tijd van de dag <output id="uuro"></output></label><input id="uur" type="range" min="5" max="22.5" step=".1" value="${B.state.hour}" style="width:100%;accent-color:var(--ac)">
    <div class="rij"><button data-regen="1">Regen</button><button data-regen="0">Droog</button></div>
    ${groepen.map(g => `<h2>${kg[g]}</h2>${O.filter(o => o.k === g).map(o => `
    <div class="opt${g === 'niet' ? ' niet' : ''}" data-id="${o.id}">
      <div class="kop">${g === 'niet' ? '<span></span>' : o.soort === 'keuze' ? '<span></span>' : `<button class="schak" aria-pressed="false" data-schak="${o.id}">uit</button>`}
        <span class="naam">${o.naam}</span><span class="kost">${o.kost}</span></div>
      ${o.soort === 'keuze' ? `<div class="rij">${o.waarden.map(([v, t]) => `<button data-keuze="${o.id}" data-v="${v}" aria-pressed="false">${t}</button>`).join('')}</div>` : ''}
      <div class="labels"><span class="lb ${advKlas(o.adv[0])}">iPhone: ${o.adv[0]}</span><span class="lb ${advKlas(o.adv[1])}">pc: ${o.adv[1]}</span><span class="lb th">jij: ${o.th}</span>
        ${g !== 'niet' ? `<button data-meet="${o.id}" style="min-height:24px;padding:0 8px;font-size:12px">Meet</button><span class="meetuit" id="m-${o.id}"></span>` : ''}</div>
      ${o.meer ? `<p class="meer">${o.meer}</p>` : ''}</div>`).join('')}`).join('')}
    <p class="uitleg" style="margin-top:14px">Kost: geschat deel van een beeld op de iPhone, uit metingen in een testbrowser (zie de afweeglijst). Op de pc is alles veel goedkoper. Meet geeft de echte kost op dit toestel: ${ext ? 'hier met de tijdmeting van de grafische kaart' : 'hier via de beeldtijd (op een snel toestel kan het verschil wegvallen tegen de schermverversing)'}.</p>`;
  for (const o of O) toonOpt(o);
}
function toonOpt(o) {
  const v = staat[o.id];
  const b = document.querySelector(`[data-schak="${o.id}"]`); if (b) { b.setAttribute('aria-pressed', String(!!v)); b.textContent = v ? 'aan' : 'uit'; }
  for (const k of document.querySelectorAll(`[data-keuze="${o.id}"]`)) k.setAttribute('aria-pressed', String(+k.dataset.v === +v));
}
function zet(o, v) { if (!o.zet) return; staat[o.id] = v; o.zet(v); toonOpt(o); }
const PROF = {
  gsm: { pr: 1.5, scherp: 1, dun: 1, boom: .7, twee: 0, doek: 1, grade: 1, schkleur: 1, wind: 1, deeltjes: 1, zwerm: 1, hitte: 0, plas: 0, vuur: 1, wolk: 1, gloed: 1, streek: 0, licht: 0, zacht: 0, k4096: 0, elk: 0, filter: 0, ver: 1, imp: 1, kom: 1, cel: 0, aoh: 1, tex: 1, kaart: 0 },
  pc: { pr: 2, scherp: 0, dun: 1, boom: 1.5, twee: 0, doek: 1, grade: 1, schkleur: 1, wind: 1, deeltjes: 1, zwerm: 1, hitte: 0, plas: 0, vuur: 1, wolk: 1, gloed: 1, streek: 1, licht: 1, zacht: 1, k4096: 1, elk: 1, filter: 0, ver: 1, imp: 0, kom: 1, cel: 0, aoh: 1, tex: 1, kaart: 0 },
  uit: { pr: Math.min(devicePixelRatio, 2), scherp: 0, dun: 0, boom: 1, twee: 0, doek: 0, grade: 0, schkleur: 0, wind: 0, deeltjes: 0, zwerm: 0, hitte: 0, plas: 0, vuur: 0, wolk: 0, gloed: 1, streek: 0, licht: 0, zacht: 0, k4096: 0, elk: 0, filter: 0, ver: 0, imp: 0, kom: 0, cel: 0, aoh: 0, tex: 0, kaart: 0 },
};
const ZICHT = { dorp: () => window.__go('dorp'), straat: () => { window.__go('dorp'); window.__go('straat'); }, start: () => window.__go('start'),
  horizon: () => { const c = B.controls.target.clone(); camera.position.set(c.x + 60, c.y + 8, c.z + 60); B.controls.update(); } };
$('opts').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
  if (d.schak) { const o = O.find(x => x.id === d.schak); zet(o, !staat[o.id]); }
  else if (d.keuze) { const o = O.find(x => x.id === d.keuze); zet(o, +d.v); }
  else if (d.prof) { for (const [k, v] of Object.entries(PROF[d.prof])) { const o = O.find(x => x.id === k); const w = o.soort === 'keuze' ? v : !!v; if (staat[k] !== w) zet(o, w); } }
  else if (d.zicht) ZICHT[d.zicht]();
  else if (d.sz) B.zetJaar(+d.sz);
  else if (d.regen) window.__rainForce = +d.regen ? 1 : 0;
  else if (d.meet) meet(O.find(x => x.id === d.meet));
});
$('opts').addEventListener('input', e => { if (e.target.id === 'uur') { window.__set({ hour: +e.target.value }); $('uuro').textContent = (+e.target.value).toFixed(1) + ' u'; } });
// vergelijken: zolang je de knop vasthoudt, staat alles uit (behalve de pixelverhouding); loslaten zet je keuzes terug
let vglOud = null;
const vglAan = e => { if (e.target.id !== 'vgl' || vglOud) return; e.preventDefault(); vglOud = { ...staat }; for (const [k, v] of Object.entries(PROF.uit)) { if (k === 'pr') continue; const o = O.find(x => x.id === k); const w = o.soort === 'keuze' ? v : !!v; if (staat[k] !== w) { o.zet(w); staat[k] = w; } } };
const vglUit = () => { if (!vglOud) return; for (const o of O) if (o.zet && o.id !== 'pr' && staat[o.id] !== vglOud[o.id]) { o.zet(vglOud[o.id]); staat[o.id] = vglOud[o.id]; } vglOud = null; };
$('opts').addEventListener('pointerdown', vglAan); addEventListener('pointerup', vglUit); addEventListener('pointercancel', vglUit);
$('toggle').addEventListener('click', () => { const p = $('paneel'), open = p.hidden; p.hidden = !open; $('toggle').setAttribute('aria-expanded', String(open)); });

/* ---------- meten ---------- */
let gepatchtN = 0;
let ft = 1 / 60, vorig = performance.now(), fpsGem = 60; const ftLijst = [];
function hud(now) { const dt = (now - vorig) / 1000; vorig = now; ft = ft * .95 + dt * .05; ftLijst.push(dt * 1000); if (ftLijst.length > 600) ftLijst.shift();
  const i = R.info.render; $('hud').textContent = `${(1 / ft).toFixed(0)} beelden/s · ${(ft * 1000).toFixed(1)} ms${gpuMs != null ? ` · grafische kaart ${gpuMs.toFixed(1)} ms` : ''} · ${(i.triangles / 1e6).toFixed(2)} M driehoeken · ${i.calls} opdrachten · px ${PR} · keten ${keten && ketenNodig() ? 'aan' : 'uit'} · ${gepatchtN} shaders${fouten.length ? ` · SHADERFOUT: ${fouten[0].slice(0, 80)}` : ''}`;
  requestAnimationFrame(hud); }
const wacht = ms => new Promise(r => setTimeout(r, ms));
async function venster(ms) { await wacht(700); const n0 = ftLijst.length, g0 = []; const t0 = performance.now(); let gs = [];
  const iv = setInterval(() => { if (gpuMs != null) gs.push(gpuMs); }, 100); await wacht(ms); clearInterval(iv);
  const a = ftLijst.slice(-Math.max(1, ftLijst.length - n0 + 0)).slice(-Math.round(ms / 8)); const gem = a.reduce((s, x) => s + x, 0) / a.length;
  return { beeld: gem, gpu: gs.length ? gs.reduce((s, x) => s + x, 0) / gs.length : null }; }
async function meet(o) {
  const uit = $('m-' + o.id); uit.textContent = ' meten…'; const oud = staat[o.id];
  const aanW = o.soort === 'keuze' ? (oud ?? o.standaard()) : true, uitW = o.soort === 'keuze' ? o.waarden[0][0] : false;
  zet(o, uitW); const a = await venster(3000); zet(o, aanW); const b = await venster(3000); zet(o, oud ?? (o.soort === 'keuze' ? o.standaard() : false));
  const f = x => x.toFixed(2).replace('.', ',');
  uit.textContent = b.gpu != null && a.gpu != null ? ` grafische kaart ${f(a.gpu)} → ${f(b.gpu)} ms (${b.gpu - a.gpu >= 0 ? '+' : ''}${f(b.gpu - a.gpu)})` : ` beeld ${f(a.beeld)} → ${f(b.beeld)} ms (${b.beeld - a.beeld >= 0 ? '+' : ''}${f(b.beeld - a.beeld)})`;
}

/* ---------- start ---------- */
B.klaar.then(async () => {
  zetPR(PR); bouwKeten(); maakVuren(); haakTweeen(); maakHoogte(); maakSteen(); maakImpostors(); window.__go('dorp'); maakKaarten();
  const n = patchAlles(); gepatchtN = n; console.info('demo: shaders uitgebreid', n);
  window.__go('dorp'); $('load').hidden = true;
  for (const o of O) if (o.standaard) staat[o.id] = o.standaard(); else staat[o.id] = false;
  staat.gloed = true; teken(); requestAnimationFrame(hud);
  // later opgebouwde delen (bouwplaatsen, nieuwe tegels) ook uitbreiden
  setInterval(() => { gepatchtN += patchAlles(); }, 3000);
  window.__demo = { B, O, staat, zet: (id, v) => zet(O.find(o => o.id === id), v), D, AF, meet: id => meet(O.find(o => o.id === id)) };
});
