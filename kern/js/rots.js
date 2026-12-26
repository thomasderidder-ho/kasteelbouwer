/* Losse rotsen per gesteente. Elke steensoort breekt en verweert op haar eigen manier, dus de vorm begint telkens bij de breuk en niet bij een bol:
   graniet   barst langs rechte naden, de hoeken ronden daarna af; vaak een open barst, korstmos, grove korrel
   kalk      dikke, bijna vlakke banken met rechtopstaande naden; de zachte laag ertussen wijkt terug, bovenaan uitgeloogde putten
   zand      dunnere banken, zacht afgerond, onderaan uitgehold door de wind
   lei       platen die schuin uit de grond steken, scherp gespleten
   lava      hoekig gebroken, vol gasblazen
   tuf       zachte, gele as met donkere brokken erin
   Een andere of nog onbekende soort krijgt de vorm van graniet. Alle maten in de vorm lopen van -1 tot 1; de steen zelf geeft de schaal. */
import { UV } from './maat.js';
import * as THREE from 'three';
import { EILAND } from './eilanden/nu.js';
import { LAGEN } from './eilanden/lagen.js';
import { h2, fbm, klem } from './land.js';
import { U, WOLK } from './stof.js';

/* het gesteente van een losse steen op een plaats */
export const gesteenteOp = (x, z) => LAGEN ? 'kalk' /* los op de klei liggen brokken uit de kap */ : EILAND?.gesteente ?? 'graniet';
/* n = hoe rond het blok begint (2 = bol, 8 = kist); vl = aantal breukvlakken; scherp = hoe hoekig de ribben blijven; lagen = banken over de hoogte; wijk = hoe ver de zachte lagen terugwijken; h = hoogte t.o.v. breedte;
   rond = grove onregelmatigheid; diep = welk deel in de grond zit */
const AARD = {
  graniet: { n: 3.1, vl: 10, scherp: 24, lagen: 0, wijk: 0, h: .8, rond: .16, diep: .3 },
  kalk: { n: 5.5, vl: 6, scherp: 30, lagen: 3.2, wijk: .13, h: .78, rond: .1, diep: .34 },
  zand: { n: 3.6, vl: 5, scherp: 13, lagen: 6, wijk: .07, h: .7, rond: .14, diep: .32 },
  lei: { n: 6, vl: 7, scherp: 44, lagen: 7, wijk: .1, h: .42, rond: .07, diep: .3 },
  lava: { n: 2.5, vl: 15, scherp: 46, lagen: 0, wijk: 0, h: .82, rond: .14, diep: .28 },
  tuf: { n: 2.8, vl: 5, scherp: 9, lagen: 2.2, wijk: .05, h: .75, rond: .22, diep: .34 } };
/* rondgerold in de rivier: zachter en ronder, uit welk gesteente ook */
export const ROL = { n: 2.2, vl: 4, scherp: 8, lagen: 0, wijk: 0, h: .72, rond: .24 };
/* mergel: zachte klei met dunne hardere kalkbankjes die uitsteken; regen snijdt er geultjes in, onderaan een voet van kruimels.
   klei: geen echte rots maar een taaie bult, rond afgespoeld, met krimpbarsten. Naar foto's van gelaagde kleihellingen; de maten zijn een schatting */
AARD.kalkklei = { n: 3.4, vl: 4, scherp: 12, lagen: 6.5, wijk: .15, h: .64, rond: .24, diep: .34, geul: .13, voet: .3 };
AARD.klei = { n: 2.2, vl: 2, scherp: 6, lagen: 0, wijk: 0, h: .46, rond: .34, diep: .34, geul: .26, voet: .5, barst: 0 };
export const aard = s => AARD[s] ?? AARD.graniet;
const beeld = s => AARD[s] ? s : 'graniet';
/* de banken golven een beetje. Dezelfde formule staat in de stof hieronder, zodat de getekende voeg precies in de groef ligt */
const golf = (x, y, z) => y + .045 * Math.sin(x * 2.3 + 1) * Math.cos(z * 1.9) + .02 * Math.sin(x * 6 + z * 5);

/* het oppervlak van steen nr: geeft bij een richting het punt. Zo kan ook een schelp of kristal precies op de steen gezet worden */
export function oppervlak(soort, nr, o = {}) { const A = { ...aard(soort), ...o }, R = k => h2(nr * 13 + 5, k + 300), e = A.n + 1.2 * R(1), recht = A.lagen > 0, sx = 1 + .35 * R(2), sz = .82 + .25 * R(3);
  const vl = Array.from({ length: A.vl }, (_, k) => { const op = recht ? .16 : .8, w = new THREE.Vector3(R(k + 10) - .5, (R(k + 20) - (recht ? .5 : .25)) * op, R(k + 30) - .5).normalize(); return [w, .64 + .28 * R(k + 40)]; }), bn = new THREE.Vector3(R(50) - .5, (R(51) - .5) * .25, R(52) - .5).normalize(), bd = (R(53) - .5) * .5, barst = !recht && soort !== 'lava' && A.barst !== 0 && R(54) > .35;
  return (v, uit = new THREE.Vector3()) => { let t = Math.pow(Math.abs(v.x) ** e + Math.abs(v.y) ** e + Math.abs(v.z) ** e, -1 / e) * .86; for (const [w, d] of vl) { const c = v.x * w.x + v.y * w.y + v.z * w.z; if (c > 0) t = -Math.log(Math.exp(-t * A.scherp) + Math.exp(-d / c * A.scherp)) / A.scherp; } uit.copy(v).multiplyScalar(t);
    uit.multiplyScalar(1 + A.rond * (fbm(uit.x * 1.5 + nr * 9 + uit.y, uit.z * 1.5 + uit.y * 1.3, 2) - .5) + .04 * (fbm(uit.x * 6 + nr * 5, uit.z * 6 + uit.y * 5, 2) - .5) - (A.ruig ? A.ruig * Math.abs(fbm(uit.x * 3.4 + nr * 3 + uit.y * 2.1, uit.z * 3.4 - uit.y * 2.7, 3) - .5) * 2 : 0));
    if (barst) { const d = uit.dot(bn) - bd + .05 * Math.sin(uit.y * 5 + nr) + .03 * Math.sin(uit.x * 9); uit.multiplyScalar(1 - .15 * Math.exp(-((d / .045) ** 2)) - (d > 0 ? .025 : 0)); }
    if (recht) { const l = (golf(uit.x, uit.y, uit.z) + 1) * A.lagen, i = Math.floor(l), f = l - i, zijw = Math.hypot(uit.x, uit.z), mengel = (a, b, q) => a + (b - a) * q * q * (3 - 2 * q), H = k => h2(k + 40, nr + 7), k = 1 - A.wijk * mengel(H(i), H(i + 1), klem((f - .78) / .22)) - .055 * Math.exp(-((Math.min(f, 1 - f) / .09) ** 2)); if (zijw > .15) { uit.x *= k; uit.z *= k; }
      if (uit.y > .3 && !A.vlak) uit.y -= .07 * klem((fbm(uit.x * 4 + nr, uit.z * 4 + 3, 3) - .5) * 5) * klem((uit.y - .3) * 4); /* uitgeloogde putten bovenaan */ }
    if (A.geul) { /* geultjes: enkel op de flanken, naar onderen toe dieper; de voet loopt breed uit */ const l = Math.hypot(uit.x, uit.z) || 1, c = uit.x / l, d = uit.z / l, z = klem((.75 - uit.y) * 1.2) * klem(l * 2), g = Math.abs(fbm(c * 4.2 + nr * 3 + uit.y * .25, d * 4.2 + nr, 2) - .5) * 2, k = (1 - A.geul * z * klem(1 - g * 3.4)) * (1 + A.voet * klem(-uit.y * 1.3 + .1) ** 2); uit.x *= k; uit.z *= k; }
    uit.x *= sx; uit.y *= A.h; uit.z *= sz; return uit; }; }

/* gedeelde hoeken, zodat het licht vloeiend over de steen loopt */
export function bolnet(det) { const g = new THREE.IcosahedronGeometry(1, det), P = g.attributes.position.array, ix = new Map(), V = [], I = []; for (let i = 0; i < P.length; i += 3) { const k = Math.round(P[i] * 2e4) + ',' + Math.round(P[i + 1] * 2e4) + ',' + Math.round(P[i + 2] * 2e4); let j = ix.get(k); if (j === undefined) { ix.set(k, j = V.length / 3); V.push(P[i], P[i + 1], P[i + 2]); } I.push(j); } return { V, I }; }
export function vorm(soort, nr, det, o) { const { V, I } = bolnet(det), f = oppervlak(soort, nr, o), v = new THREE.Vector3(), p = new THREE.Vector3(), P = new Float32Array(V.length); for (let i = 0; i < V.length; i += 3) { f(v.set(V[i], V[i + 1], V[i + 2]), p); p.toArray(P, i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }

/* ---- de stof: kleur, korrel, barsten en korstmos per gesteente, en de voet die in de grond overgaat ---- */
const KLEUR = {
  graniet: `c = mix(vec3(.44, .4, .355), vec3(.53, .44, .36), vR.x); c = mix(c, c * vec3(1.1, .9, .74), smoothstep(.5, .72, g0.g) * .8); c *= .7 + .6 * g0.r; c *= .66 + .68 * g1.g; float k1 = abs(g0.a - .5 + (g1.a - .5) * .03); c *= 1. - .55 * smoothstep(.014, 0., k1) * smoothstep(.45, .6, g0.g); c = mix(c, vec3(.7, .63, .55), dk * smoothstep(.62, .7, g2.g) * .6); c = mix(c, vec3(.13, .12, .11), dk * smoothstep(.61, .69, g2.b) * .6);`,
  kalk: `c = mix(vec3(.5, .485, .43), vec3(.6, .565, .485), h1(laag + vR.x * 9.)); c *= .72 + .56 * g0.r; c *= .74 + .5 * g1.g; c = mix(c, vec3(.2, .195, .175), smoothstep(.5, .68, texture2D(uRuis, vec2((p.x + p.z) * .5, p.y * .07)).g) * (1. - smoothstep(.3, .75, n.y)) * .6); c = mix(c, vec3(.5, .36, .22), smoothstep(.6, .75, g0.b) * .35); c = mix(c, vec3(.3, .29, .25), smoothstep(.6, .72, g1.b) * smoothstep(.4, .8, n.y) * .7); c *= 1. - .5 * dk * smoothstep(.64, .72, g2.r);`,
  zand: `c = mix(vec3(.5, .365, .225), vec3(.62, .48, .31), h1(laag + vR.x * 9.)); c *= .74 + .5 * g0.r; c *= .76 + .46 * g1.g; float s = fract((vQ.y + vQ.x * (h1(laag) - .5) * .7) * 26. + (g1.r - .5) * .8); c *= 1. - .16 * smoothstep(.35, .5, abs(s - .5)); c = mix(c, vec3(.4, .2, .11), smoothstep(.55, .75, g0.g) * .45); c *= .82 + .36 * mix(.5, g2.g, dk);`,
  lei: `c = mix(vec3(.19, .21, .235), vec3(.31, .325, .335), h1(laag + vR.x * 9.)); c *= .74 + .5 * g0.r; c *= .72 + .56 * g1.g; float s = fract(vQ.y * 41. + (g1.r - .5) * 1.2); c *= 1. - .3 * smoothstep(.3, .5, abs(s - .5)) * (1. - smoothstep(.75, .95, abs(vL.y))); c = mix(c, vec3(.36, .25, .16), smoothstep(.56, .74, g0.b * .6 + g1.b * .4) * .55); c += .05 * dk * smoothstep(.6, .7, g2.g);`,
  lava: `c = mix(vec3(.125, .115, .112), vec3(.205, .185, .175), vR.x); c = mix(c, vec3(.25, .12, .08), smoothstep(.6, .75, g0.g) * .4); c *= .7 + .6 * g1.g; c *= 1. - .75 * dk * smoothstep(.56, .64, g2.g) - .4 * smoothstep(.58, .68, g1.b);`,
  tuf: `c = mix(vec3(.55, .45, .27), vec3(.64, .55, .36), vR.x); c *= .76 + .48 * g0.r; c *= .82 + .36 * g1.g; c = mix(c, vec3(.17, .145, .13), smoothstep(.635, .66, g1.b * .55 + g3.b * .45)); c = mix(c, vec3(.75, .69, .55), smoothstep(.66, .7, g3.a) * .7); c *= .86 + .28 * mix(.5, g2.g, dk);`,
  kalkklei: `c = mix(vec3(.37, .33, .255), vec3(.5, .42, .29), h1(laag + vR.x * 9.)); c = mix(c, vec3(.6, .565, .47), step(.62, h1(laag * 3.1 + vR.y * 5.)) * .8); c *= .76 + .48 * g0.r; c *= .74 + .5 * g1.g; c = mix(c, c * vec3(1.12, .86, .62), smoothstep(.55, .72, g0.b) * .5); c *= .84 + .32 * mix(.5, g2.g, dk); c *= 1. - .35 * dk * smoothstep(.6, .7, g2.r) * (1. - smoothstep(.5, .9, n.y));`,
  klei: `c = mix(vec3(.36, .27, .17), vec3(.46, .345, .21), vR.x); c = mix(c, vec3(.35, .325, .27), smoothstep(.5, .7, g0.g) * .6); c *= .78 + .44 * g0.r; c *= .82 + .36 * g1.g; { /* krimpbarsten: een net van fijne naden, waar het oppervlak naar de zon ligt */ float b1 = abs(g1.a - .5 + (g3.r - .5) * .3), b2 = abs(g3.g - .5 + (g2.b - .5) * .2); c *= 1. - .5 * dk * max(smoothstep(.035, .005, b1), .7 * smoothstep(.03, .0, b2)) * smoothstep(-.2, .5, n.y); } c *= .88 + .24 * mix(.5, g2.g, dk);` };
/* korstmos: [grijs of geelgroen, oranje of zwart, hoeveel] */
const MOS = { graniet: ['.43, .45, .38', '.52, .38, .12', 1], kalk: ['.62, .62, .56', '.55, .36, .1', .8], zand: ['.45, .46, .36', '.5, .36, .14', .6], lei: ['.42, .47, .33', '.55, .52, .2', .9], lava: ['.36, .37, .33', '.4, .29, .12', .75], tuf: ['.5, .5, .38', '.32, .29, .2', .5], kalkklei: ['.5, .5, .42', '.5, .36, .14', .25], klei: ['.4, .42, .26', '.3, .33, .16', .3] };
const BULT = { graniet: .012, kalk: .016, zand: .01, lei: .008, lava: .022, tuf: .012, kalkklei: .009, klei: .0035 };
const STOF = {};
/* extra kleur per punt (aK = kleur, w = hoe sterk): voor schelpen, een kwartsader of kristallen in de steen */
export function rotsStof(soort, { extra = false } = {}) { const s = beeld(soort), naam = s + extra; if (STOF[naam]) return STOF[naam]; const A = aard(s), M = MOS[s], m = STOF[naam] = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vN2, vQ, vL; varying vec2 vR; ${extra ? 'attribute vec4 aK; varying vec4 vK;' : ''}`).replace('#include <project_vertex>', `mat4 mr = modelMatrix;\n#ifdef USE_INSTANCING\nmr = modelMatrix * instanceMatrix;\n#endif\nvW = (mr * vec4(transformed, 1.)).xyz; vN2 = mat3(mr) * (objectNormal / vec3(dot(mr[0].xyz, mr[0].xyz), dot(mr[1].xyz, mr[1].xyz), dot(mr[2].xyz, mr[2].xyz))); vQ = transformed / vec3(1., ${A.h.toFixed(3)}, 1.); vL = objectNormal; vR = fract(sin(vec2(dot(mr[3].xz, vec2(12.9, 78.2)), dot(mr[3].xz, vec2(39.3, 11.1)))) * 437.5); ${extra ? 'vK = aK;' : ''}\n#include <project_vertex>`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vN2, vQ, vL; varying vec2 vR; ${extra ? 'varying vec4 vK;' : ''} uniform float uLijn; uniform highp sampler2D uHoogte; ${WOLK}
float h1(float x) { return fract(sin(x * 12.9) * 437.5); }
vec4 drie(vec3 p, vec3 a, float s) { return texture2D(uRuis, p.zy * s) * a.x + texture2D(uRuis, p.xz * s + .37) * a.y + texture2D(uRuis, p.xy * s + .71) * a.z; }
float bank(vec3 q) { return (q.y + .045 * sin(q.x * 2.3 + 1.) * cos(q.z * 1.9) + .02 * sin(q.x * 6. + q.z * 5.) + 1.) * ${A.lagen.toFixed(2)}; }
float bult(vec3 p, vec3 a) { vec4 u = drie(p, a, .9), w = drie(p, a, 3.4); return u.r * .9 + u.g * .5 + w.g * .35${s === 'lava' ? ' - .7 * smoothstep(.5, .7, w.g)' : ''}; }`)
      .replace('#include <color_fragment>', `float gr = vW.y - texture2D(uHoogte, (vW.xz${UV}).r; vec4 g1; { vec3 n = normalize(vN2), p = vW + vec3(vR.x * 7., 0., vR.y * 7.), c; float dk = 1. - smoothstep(7., 26., distance(cameraPosition, vW)); vec3 a3 = pow(abs(n), vec3(3.)); a3 /= a3.x + a3.y + a3.z; vec4 g0 = drie(p, a3, .13), g2 = drie(p, a3, 3.1); g1 = drie(p, a3, .62); vec4 g3 = drie(p + 3.7, a3, 1.45); float ln = bank(vQ), laag = floor(ln + .5);
${KLEUR[s]} ${A.lagen ? 'c *= 1. - .5 * smoothstep(.1, 0., abs(ln - laag)) * (1. - smoothstep(.6, .9, abs(vL.y))) * smoothstep(.3, .5, g1.r + .1);' : ''} ${extra ? 'c = mix(c, vK.rgb * (.75 + .5 * g2.g), vK.a);' : ''}
/* korstmos groeit in ronde vlekken, vooral op de bovenkant en nooit vlak bij de grond */ { float o = smoothstep(-.1, .6, n.y) * smoothstep(.12, .4, gr) * ${M[2].toFixed(1)}${extra ? ' * (1. - vK.a)' : ''}, ra = mix(.05, .022, dk), a = smoothstep(.567 - ra, .567 + ra, g3.a * .5 + g1.a * .3 + g0.b * .2), b = smoothstep(.62 - ra, .62 + ra, g3.b * .6 + g1.b * .4); c = mix(c, vec3(${M[0]}) * (.7 + .6 * g2.g), a * o * .6); c = mix(c, vec3(${M[1]}) * (.7 + .5 * g2.g), b * o * .45); }
/* de voet: spatranden van aarde, en vlak bij de grond gaat de steen in de aarde over; bij een ruïne blijft de bovenkant van platte stenen schoon */ { float ru = (g1.r - .5) * .3 + (g2.g - .5) * .12, vuil = smoothstep(.34, .02, gr + ru), rand = smoothstep(.075, .0, gr + ru * .35);${extra ? ' { float plat = 1. - .85 * smoothstep(.3, .8, n.y); vuil *= plat; rand *= plat; }' : ''} c = mix(c, c * vec3(.62, .55, .45), vuil * .75); c = mix(c, vec3(.17, .15, .09) * (.6 + .8 * g2.g), rand * .85); }
diffuseColor.rgb = c; float sn = smoothstep(uLijn - 6., uLijn + 5., vW.y + g1.r * 6. - 3.) * smoothstep(.4, .75, n.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .82, .84), sn * .9); }`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n{ float d = 1. - smoothstep(5., 24., distance(cameraPosition, vW)); if (d > 0.) { vec3 p = vW + vec3(vR.x * 7., 0., vR.y * 7.), a3 = pow(abs(normalize(vN2)), vec3(3.)); a3 /= a3.x + a3.y + a3.z; vec3 px = dFdx(vW), py = dFdy(vW), dx = -dFdx(vViewPosition), dy = -dFdy(vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float h0 = bult(p, a3), dt = dot(dx, r1), hx = (bult(p + px, a3) - h0) * ${(BULT[s] * 4).toFixed(3)}, hy = (bult(p + py, a3) - h0) * ${(BULT[s] * 4).toFixed(3)}; vec3 q = abs(dt) * normal - sign(dt) * (hx * r1 + hy * r2) * ${extra ? '(1. - .6 * vK.a)' : '1.'}; if (dot(q, q) > 0.) normal = normalize(mix(normal, normalize(q), d)); } }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= wolk(vW); { float o = mix(.4, 1., smoothstep(-.04, .5, gr)); reflectedLight.indirectDiffuse *= mix(o, 1., .25 + .35 * clamp(normalize(vN2).y, 0., 1.)); reflectedLight.directDiffuse *= mix(.7, 1., smoothstep(-.02, .16, gr)); }'); };
  m.customProgramCacheKey = () => 'rots ' + naam; return m; }

/* ---- het veld: alle losse rotsen samen. Elke steen kiest een van enkele vormen; hoe groot hij in beeld staat, bepaalt hoe fijn die is ---- */
const NIVEAU = S => S.raster > 2 ? { det: [1, 3, 7], af: [.0024, .016, .06] } : S.raster > 1.2 ? { det: [1, 3, 9], af: [.0016, .013, .05] } : { det: [1, 4, 13], af: [.001, .011, .04] };
const VORMEN = 4;
/* stenen = [{ x, y, z, s, nr, soort }], matrices in dezelfde volgorde. Geeft een groep met kies(cam, druk) en verberg(moet), zoals strooi.js */
export function maakRotsveld({ S, stenen, matrices }) { const groep = new THREE.Group(), N = NIVEAU(S), n = stenen.length, soorten = [...new Set(stenen.map(q => q.soort))], per = new Map(), leeg = new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.); }' });
  const wie = stenen.map(q => q.soort + (q.rol ? 'r' : '') + (q.nr % VORMEN)); for (const s of soorten) for (let w = 0; w < VORMEN * 2; w++) { const v = w % VORMEN, rol = w >= VORMEN, k = s + (rol ? 'r' : '') + v, aantal = wie.filter(q => q === k).length; if (!aantal) continue; const G = N.det.map(d => vorm(s, v * 7 + 3, d, rol ? ROL : null)); const M = G.map(g => { const m = new THREE.InstancedMesh(g, rotsStof(s), aantal); m.name = 'rots'; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; groep.add(m); return m; });
    const L = []; wie.forEach((q, i) => { if (q === k) L.push(i); }); const sch = new THREE.InstancedMesh(G[S.raster > 1.2 ? 0 : 1], leeg, aantal); L.forEach((i, j) => sch.setMatrixAt(j, matrices[i])); sch.name = 'rotsschaduw'; sch.castShadow = true; sch.computeBoundingSphere(); groep.add(sch); per.set(k, { M, G, L, sch }); }
  const fr = new THREE.Frustum(), pv = new THREE.Matrix4(), b = new THREE.Sphere(), oud = new Float64Array(8).fill(1e9); let weg = null, aan = n;
  const lens = cam => Math.tan((cam.fov || 34) * Math.PI / 360) / Math.tan(17 * Math.PI / 180) / (cam.zoom || 1), nul = new THREE.Matrix4().makeScale(0, 0, 0);
  const schaduw = () => { for (const { L, sch } of per.values()) { L.forEach((i, j) => sch.setMatrixAt(j, weg?.[i] || i >= aan ? nul : matrices[i])); sch.instanceMatrix.needsUpdate = true; } };
  groep.userData.verberg = moet => { weg = stenen.map(q => moet(q.x, q.z, q.s)); oud.fill(1e9); schaduw(); };
  /* enkel de eerste k stenen (de grootste) tonen */ groep.userData.toon = k => { if (k === aan) return; aan = k; oud.fill(1e9); schaduw(); };
  groep.userData.vormVan = i => { const q = per.get(wie[i]); return q.G[1]; };
  groep.userData.kies = (cam, druk = 0) => { const e = cam.matrixWorld.elements, nu = [e[12], e[13], e[14], e[8], e[9], e[10], cam.fov / cam.zoom, druk]; if (Math.hypot(nu[0] - oud[0], nu[1] - oud[1], nu[2] - oud[2]) < .4 && Math.hypot(nu[3] - oud[3], nu[4] - oud[4], nu[5] - oud[5]) < .025 && Math.abs(nu[6] - oud[6]) < .2 && nu[7] === oud[7]) return; oud.set(nu);
    fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const l = lens(cam), K = 1 + 1.2 * druk; for (const { M, L } of per.values()) { const c = [0, 0, 0]; for (const i of L) { if (weg?.[i] || i >= aan) continue; const q = stenen[i], d = Math.hypot(q.x - e[12], q.y - e[13], q.z - e[14]) * l, p = q.s / Math.max(d, .1) / K; if (p < N.af[0]) continue; b.center.set(q.x, q.y, q.z); b.radius = q.s * 1.5 + .4 + d * .04; if (!fr.intersectsSphere(b)) continue; const v = p < N.af[1] ? 0 : p < N.af[2] ? 1 : 2, a = M[v].instanceMatrix.array, j = c[v]++ * 16, w = matrices[i].elements, f = klem((p / N.af[0] - 1) / .4); for (let t = 0; t < 16; t++) a[j + t] = t < 12 ? w[t] * f : w[t]; }
      M.forEach((m, v) => { m.count = c[v]; m.visible = c[v] > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, c[v] * 16); m.instanceMatrix.needsUpdate = true; }); } };
  return groep; }

/* zet een rots op zijn plaats: diep genoeg in de grond, ook aan de lage kant van een helling. Gesteente met banken blijft bijna vlak liggen, lei steekt schuin omhoog, de rest ligt zoals het viel */
export function legRots(land, x, z, s, soort, i) { const A = aard(soort), g = land.raster.grof, R = k => h2(i, k + 620), h = g(x, z), e = new THREE.Euler(), q = new THREE.Quaternion(); let lo = h; for (let k = 0; k < 8; k++) lo = Math.min(lo, g(x + Math.cos(k * .785) * s * .8, z + Math.sin(k * .785) * s * .8)); const top = s * A.h * .84, onder = h * .4 + lo * .6;
  if (soort === 'lei') e.set(.42 + .3 * R(1), .6 + .5 * (R(2) - .5), .16 * (R(3) - .5), 'YXZ'); else if (A.lagen) e.set(.12 * (R(1) - .5), R(2) * 6.28, .12 * (R(3) - .5), 'YXZ'); else e.set(.5 * (R(1) - .5), R(2) * 6.28, .5 * (R(3) - .5), 'YXZ');
  const hf = .85 + .4 * R(5), y = onder + top * hf * (1 - 2 * A.diep) * (soort === 'lei' ? 1.5 : 1); return { y, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e), new THREE.Vector3(s * (.9 + .35 * R(4)), s * hf, s * (.85 + .25 * R(6)))) }; }
