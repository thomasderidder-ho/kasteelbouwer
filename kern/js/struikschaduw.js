/* Schaduw van bomen en struiken op de grond, zonder echt berekende schaduw (enkel met de vlag __kruid).
   Waarom: planten staan als platte beelden in het land en die kwamen nooit in de schaduwkaart van de zon terecht. Zelfs als dat hersteld wordt, verdwijnt de schaduw van lage struiken in de veiligheidsmarge
   die zo'n kaart nodig heeft, en worden planten zelf te donker bij lage zon. De schaduwkaart blijft dus voor huizen, rotsen en bergen.
   Hoe: van bovenaf wordt één beeld van het hele land getekend met per plant een zachte vlek. De kroon telt als een ellipsoïde; de vlek is daarvan de schaduw op de helling, dus ze schuift weg en rekt uit als de zon laag staat.
   Rood = hoeveel zonlicht wegvalt, groen = hoeveel hemellicht wegvalt vlak onder een lage struik. Grond en gras lezen dat beeld af: één aflezing per beeldpunt.
   Het beeld wordt enkel hertekend als de zon merkbaar verschoven is, als bomen kaal worden of als er planten geruimd worden. Is het bewolkt, dan is er weinig zonlicht om weg te nemen en vervaagt de vlek vanzelf. */
import * as THREE from 'three';
import { N, HALF } from './land.js';
import { U } from './stof.js';
import { KRUIDRIJK, LEVEN } from './kruidlaag.js';
export const STRUIKSCHADUW = KRUIDRIJK && !globalThis.__geenstruikschaduw;
const leeg = new THREE.DataTexture(new Uint8Array(4), 1, 1); leeg.needsUpdate = true;
const uni = { tStruik: { value: leeg }, uStruik: { value: 1 } }, LEES = `uniform sampler2D tStruik; uniform float uStruik; vec2 struikschaduw(vec2 w) { return texture2D(tStruik, w / ${2 * HALF}. + .5).rg * uStruik; }`;
/* kruiden die een deel van het jaar inzakken doen niet mee: hun vlek zou blijven liggen */
const blijft = naam => { const L = LEVEN[naam.replace(/\d$/, '')]; return !L || Object.values(L).every(v => v[0] > .7); };

/* waar het blad zit: onderkant en bovenkant van de kroon, en de straal */
const kroon = s => { const p = s.geo.attributes.position.array, Y = []; for (let i = 0; i < s.t.length; i++) if (s.t[i]) Y.push(p[i * 3 + 1]); if (!Y.length) return [0, s.h]; Y.sort((a, b) => a - b); const o = Y[Y.length * .06 | 0]; return [o < .5 ? 0 : o, Y[Math.min(Y.length - 1, Y.length * .985 | 0)]]; };

export function maakStruikschaduw({ ren, land, P, S, maat = 2048 }) {
  const L = P.filter(p => p.g < 3 && p.sx > .05 && S[p.s].h * p.sy > .22 && blijft(S[p.s].naam)), n = L.length, KR = S.map(kroon), iA = new Float32Array(n * 4), iB = new Float32Array(n * 4), iK = new Float32Array(n * 2);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  L.forEach((p, i) => { const s = S[p.s], k = (Math.max(0, Math.min(N - 1, Math.round(p.z + HALF))) * N + Math.max(0, Math.min(N - 1, Math.round(p.x + HALF)))) * 4, nx = land.nor[k] / 127.5 - 1, nz = land.nor[k + 1] / 127.5 - 1, ny = Math.max(.3, land.nor[k + 2] / 255); iA.set([p.x, p.z, s.r * p.sx, (KR[p.s][1] - KR[p.s][0]) * p.sy * .5], i * 4); iK.set([(KR[p.s][1] + KR[p.s][0]) * p.sy * .5, s.kaal !== undefined ? 1 : 0], i * 2); iB.set([nx, ny, nz, 1], i * 4); });
  const aA = new THREE.InstancedBufferAttribute(iA, 4), aB = new THREE.InstancedBufferAttribute(iB, 4); g.setAttribute('iA', aA); g.setAttribute('iB', aB); g.setAttribute('iK', new THREE.InstancedBufferAttribute(iK, 2)); g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({ uniforms: { uZon: U.uZon, uRuis: U.uRuis, uKaalNu: { value: 0 } }, depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    /* q = plaats in meter, langs de zon en dwars erop, gemeten vanaf de voet van de struik */
    vertexShader: `attribute vec4 iA, iB; attribute vec2 iK; uniform float uKaalNu; uniform vec3 uZon; varying vec2 vQ, vW; varying vec4 vV; varying float vK; void main() { float r = iA.z, h = iA.w, d = dot(iB.xyz, uZon), l = max(length(uZon.xz), 1e-3), k = min(l * iB.y / max(d, .05), 2.8); vec2 a = -uZon.xz / l, b = vec2(-a.y, a.x); float m = iK.x * k, u = h * k, lang = sqrt(r * r + u * u), boom = smoothstep(.3, 1.2, iK.x - h); vK = smoothstep(.02, .14, d) * iB.w * mix(1., .8, boom) * (1. - .55 * uKaalNu * iK.y); vV = vec4(m, lang, r, boom); float R = r * 1.3; vQ = vec2(mix(-R, m + lang * 1.2, position.x), position.y * R); vW = iA.xy + a * vQ.x + b * vQ.y; if (iB.w < .5) vW = vec2(1e5); gl_Position = vec4(vW / ${HALF}., 0., 1.); }`,
    fragmentShader: `varying vec2 vQ, vW; varying vec4 vV; varying float vK; uniform sampler2D uRuis; void main() { float ra = (texture2D(uRuis, vW * .23).g - .5) * mix(.5, .8, vV.w), d = length(vec2((vQ.x - vV.x) / vV.y, vQ.y / vV.z)) + ra, e = length(vQ) / vV.z + ra; float stam = vV.w * step(0., vQ.x) * step(vQ.x, vV.x) * smoothstep(.09, .03, abs(vQ.y) / vV.z); gl_FragColor = vec4(.88 * max(smoothstep(1.08, .58, d), stam) * vK, smoothstep(1.25, .3, e) * (1. - vV.w), 0., 1.); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; const sc = new THREE.Scene(); sc.add(m); const kam = new THREE.Camera(), rt = new THREE.WebGLRenderTarget(maat, maat, { format: THREE.RGFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }); uni.tStruik.value = rt.texture;
  const zon = new THREE.Vector3(), zwart = new THREE.Color(0), was = new THREE.Color(); let vuil = true;
  return { aantal: n, uni, get keer() { return m.userData.keer || 0; },
    /* na het ruimen of tonen van planten */
    lees() { for (let i = 0; i < n; i++) { const p = L[i]; iB[i * 4 + 3] = p.weg ? 0 : 1; if (iA[i * 4] !== p.x || iA[i * 4 + 1] !== p.z) iA.set([p.x, p.z, S[p.s].r * p.sx, (KR[p.s][1] - KR[p.s][0]) * p.sy * .5], i * 4); /* een plant die met de grond meeschoof */ } aA.needsUpdate = aB.needsUpdate = true; vuil = true; },
    kaal(v) { mat.uniforms.uKaalNu.value = v ? 1 : 0; vuil = true; },
    teken() { if (!vuil && zon.distanceTo(U.uZon.value) < .008) return; vuil = false; zon.copy(U.uZon.value); m.userData.keer = (m.userData.keer || 0) + 1; const o = ren.getRenderTarget(), ac = ren.autoClear, a = ren.getClearAlpha(), su = ren.shadowMap.needsUpdate; ren.getClearColor(was); ren.shadowMap.needsUpdate = false; ren.autoClear = true; ren.setClearColor(zwart, 0); ren.setRenderTarget(rt); ren.render(sc, kam); ren.setRenderTarget(o); ren.setClearColor(was, a); ren.autoClear = ac; ren.shadowMap.needsUpdate = su; } }; }

/* laat een stof de vlekken aflezen: de grond per beeldpunt, gras en halmen één keer per hoekpunt */
export function metStruikschaduw(mat, naam, perPunt = false) { const o = mat.onBeforeCompile; mat.customProgramCacheKey = () => 'struikschaduw-' + naam; mat.onBeforeCompile = (sh, r) => { o.call(mat, sh, r); Object.assign(sh.uniforms, uni); const som = 'vec3 outgoingLight = ', kop = perPunt ? LEES : 'varying vec2 vStruik;';
    if (!sh.fragmentShader.includes(som)) return console.warn('struikschaduw: stof niet herkend', naam);
    if (!perPunt) sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vStruik; ${LEES}`).replace('#include <fog_vertex>', '#include <fog_vertex>\nvStruik = struikschaduw(vW.xz);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${kop}`).replace(som, `{ vec2 ss = ${perPunt ? 'struikschaduw(vW.xz)' : 'vStruik'}; ${naam === 'grond' ? `ss.r *= 1. - .8 * smoothstep(0., .4, texture2D(tKroon, vW.xz / ${2 * HALF}. + .5).g);   /* onder kastanjes tekent de grond zelf al zonnevlekken */` : ''} reflectedLight.directDiffuse *= 1. - ss.r; reflectedLight.indirectDiffuse *= 1. - .42 * ss.g; }\n${som}`); }; mat.needsUpdate = true; }
