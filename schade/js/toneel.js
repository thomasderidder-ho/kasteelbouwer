/* Proef schade: het echte landschap van jaar 1 met één muurtje, de grond erachter en drie bewoners. */
import * as THREE from 'three';
import '../../modellen/js/toneel.js';
import { maakMuur } from '../../kern/js/jaar1/model/muur.js';
import { maakLijven } from './lijven.js';
import { maakLap, NATTE } from './grondlap.js';
import { PLEK, LIJN, ZAAD, LOS, LANG, Y0, POELBODEM, land, wereld, grond } from './plek.js';
import { T, lees, baanT, grondStand, NR, KLAP, DUW, klem, meng, zacht } from './verloop.js';
const { T: TT, O, R, B, KERN, beeld: teken } = window.TONEEL, sc = KERN.sc;
const [cx, cz] = wereld(0, 0); TT.q = { x: cx, z: cz, r: 3.2, h: 1.2 }; TT.model = { id: 'schade' }; TT.plan = null; KERN.planten.verberg(() => false);
Object.assign(R, { plannen: [], extra: [], eten: 0, hout: 0, mand: {}, fase: 'uitvoeren', t: +(new URLSearchParams(location.search).get("t") ?? .4), sz: 5, nu: 5 }); R.actief.clear(); B.vuil.planten = B.vuil.delen = B.vuil.plannen = B.vuil.grond = 1;
export const METING = {}; let t0 = performance.now();
/* ---- de muur: de stenen die kunnen vallen, en dezelfde stenen nog eens voor het herstel ---- */
const o = maakMuur({ grond: land, zaad: ZAAD, fijn: 1, lijn: LIJN, deel: () => 0, los: LOS, kaal: true }), baan = await lees(), n = NR.length, L = NR.map(k => ({ van: o.dingen[k].van, tot: o.dingen[k].van + 216, c: o.dingen[k].c }));
METING.muur = performance.now() - t0; const EIND = L.map((_, i) => baan(i, 1e3)), weg = L.map((l, i) => Math.hypot(...EIND[i][0].map((v, k) => v - l.c[k])) > .035), geenSteun = (() => { const V = L.map((l, i) => i).sort((a, b) => L[a].c[1] - L[b].c[1]); for (const i of V) if (!weg[i]) { const c = L[i].c, S = V.filter(j => { const d = L[j].c, y = c[1] - d[1]; return y > .06 && y < .3 && Math.abs(d[0] - c[0]) < .28 && Math.abs(d[2] - c[2]) < .26; }); if (S.length && S.filter(j => weg[j]).length >= S.length * .5) weg[i] = true; } })(), geo2 = o.geo.clone(), uitM = new Uint8Array(geo2.attributes.position.count); L.forEach((l, i) => weg[i] && uitM.fill(1, l.van, l.tot)); geo2.setIndex([...o.geo.index.array].filter((v, i, A) => uitM[A[i - i % 3]]));
const oud = maakLijven(o.geo, L), nieuw = maakLijven(geo2, L), plaats = m => { m.position.set(cx, Y0, cz); m.rotation.y = PLEK.hoek; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; sc.add(m); return m; };
const eindGrond = { duw: 1, door: 1 }; t0 = performance.now(); oud.eindlicht(i => EIND[i], (x, z) => grond(x, z, eindGrond)[0], o.st); METING.licht = performance.now() - t0;
const mOud = plaats(new THREE.Mesh(o.geo, oud.stof)), mNieuw = plaats(new THREE.Mesh(geo2, nieuw.stof)); mOud.customDepthMaterial = oud.diep; mNieuw.customDepthMaterial = nieuw.diep; METING.lijven = n; METING.driehoeken = o.driehoeken;
const lap = maakLap(KERN); sc.add(lap.M); METING.punten = lap.punten; METING.vakjes = lap.vakjes;
/* ---- losse kluiten die meekomen: elk volgt zijn eigen worp vanaf een harde klap ---- */
const KL = (() => { const g = new THREE.IcosahedronGeometry(1, 0), m = new THREE.MeshLambertMaterial({ color: new THREE.Color(.085, .063, .044) }), N = 220, M = new THREE.InstancedMesh(g, m, N), h = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, P = Array.from({ length: N }, (_, i) => { const w = KLAP[Math.floor(h(i, 0) * KLAP.length * .8)], x = w[2] + (h(i, 1) - .5) * .7, z = .1 + h(i, 2) * 1.3; return { t: w[0] + h(i, 3) * .3, x, z, y: .35 * h(i, 4), v: [(h(i, 5) - .5) * 1.3, .5 + 1.3 * h(i, 6), .5 + 1.5 * h(i, 7)], s: .009 + .05 * h(i, 8) ** 3 }; }), d = new THREE.Object3D(); M.castShadow = M.receiveShadow = true; plaats(M);
  return (bt, ruim) => { P.forEach((p, i) => { const u = bt - p.t; if (u < 0 || h(i, 9) < ruim) d.scale.setScalar(0); else { const g0 = q => grond(p.x + p.v[0] * q, p.z + p.v[2] * q, eindGrond)[0]; let q = u; const y = q => g0(0) + p.y + p.v[1] * q - 4.9 * q * q; let lo = 0; for (let k = 0; k < 24 && lo < u; k++) { const e = k * .04; if (y(e) < g0(e)) break; lo = e; } q = Math.min(u, lo + .04); const x = p.x + p.v[0] * q, z = p.z + p.v[2] * q; d.position.set(x, Math.max(y(q), g0(q)) + p.s * .4, z); d.rotation.set(q * 9 + i, i, q * 7); d.scale.set(p.s * 1.3, p.s, p.s); } d.updateMatrix(); M.setMatrixAt(i, d.matrix); }); M.instanceMatrix.needsUpdate = true; M.visible = bt >= DUW - .2; }; })();
/* ---- het water in de kom onder de scheur: een echt vlak water, zodat de oever vanzelf klopt ---- */
const POEL = (() => { const g = new THREE.PlaneGeometry(5.4, 2.6).rotateX(-Math.PI / 2).translate(0, 0, -3.35), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...NATTE, uK: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec3 vW; void main() { vec4 q = modelMatrix * vec4(position, 1.); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
  fragmentShader: 'varying vec3 vW; uniform vec3 uLuchtk; uniform float uK, uT; void main() { vec3 k = normalize(cameraPosition - vW); vec2 p = vW.xz * 9.; float r = sin(p.x + uT * 2.) * sin(p.y * 1.3 - uT * 1.6) * .5 + sin(p.x * 2.3 - p.y * 1.9 + uT * 3.) * .5, f = .04 + .96 * pow(1. - clamp(k.y + r * .05, 0., 1.), 3.); gl_FragColor = vec4(mix(vec3(.045, .036, .024), uLuchtk * uLuchtk * .75, f), uK * mix(.72, .96, f)); }' }), M = plaats(new THREE.Mesh(g, m)); M.castShadow = M.receiveShadow = false; M.frustumCulled = true; 
  return (t, g) => { const u = zacht(.35, 1, g.duw), weg = zacht(.05, .6, g.werk); M.visible = u > 0 && weg < 1; M.position.y = Y0 + POELBODEM - .08 + .19 * u - .05 * g.door - .2 * weg; m.uniforms.uK.value = zacht(0, .3, u) * (1 - zacht(.6, 1, weg)); m.uniforms.uT.value = t; }; })();
/* ---- het herstel: twee dragers, elke rit een armvol; de hoop slinkt van boven, de muur groeit van onder ---- */
const RIT = 4.5, W0 = T.werk + .8, ritten = []; for (let k = 0; k < 3; k++) for (const w of [0, 1]) ritten.push({ w, op: W0 + k * RIT + w * 2.1, neer: W0 + k * RIT + w * 2.1 + 2.1 }); ritten.sort((a, b) => a.op - b.op);
const I = L.map((_, i) => i).filter(i => weg[i]), vanBoven = [...I].sort((a, b) => EIND[b][0][1] - land(EIND[b][0][0], EIND[b][0][2]) - EIND[a][0][1] + land(EIND[a][0][0], EIND[a][0][2])), vanOnder = [...I].sort((a, b) => L[a].c[1] - L[b].c[1]), pak = new Float32Array(n).fill(1e9), leg = new Float32Array(n).fill(1e9); I.forEach((_, k) => { const r = ritten[Math.floor(k / I.length * ritten.length)], e = (k / I.length * ritten.length) % 1; pak[vanBoven[k]] = r.op + e * 1.2; leg[vanOnder[k]] = r.neer + .2 + e * 1.3; });
const h = (i, k) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return s - Math.floor(s) - .5; }; METING.stenen = I.length;
/* ---- de mensen: plaats en houding als functie van de klok ---- */
const [A1, A2, A3] = R.wie; for (const w of R.wie.slice(3)) Object.assign(w, { x: -400, z: -400, stil: true, taak: null });
const lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * zacht(0, 1, u));
function mensen(t) {
  const zet = (w, p, naar, x = {}) => { const [X, Z] = wereld(...p), [NX, NZ] = wereld(...naar); Object.assign(w, { x: X, z: Z, hoek: Math.atan2(NX - X, NZ - Z), stil: true, doet: null, last: null, taak: null, zit: false, rol: 'kijk', ...x }); };
  /* de eerste ziet de buik, en stapt achteruit als het begint te schuiven */
  const terug = zacht(T.val - .9, T.val + .7, t);
  if (t < T.werk) { { const u = klem((t - 1.2) / 2.6), k = t > 4 && t < 6.6; zet(A1, terug > 0 ? [2.5 + 1 * terug, 1.35 + 1.5 * terug] : lerp([3.9, 2.4], [2.5, 1.35], u), terug > .02 && terug < .93 ? [9, 7] : u > 0 && u < .95 ? [-3, .1] : [1.2, 0], { doet: k ? 'bukken' : null }); } zet(A2, [-60, -60], [0, 0]); zet(A3, [-61, -60], [0, 0]); return; }
  if (t > T.af - .8) { const u = (t - T.af + .8) / 2.2; zet(A1, lerp([2.6, 1.2], [4.2, 2.4], u), [0, 0]); zet(A2, lerp([-1.6, 1.5], [3.3, 2.9], u * .7), [0, 0]); zet(A3, lerp([2.4, -5], [4.9, 1.6], u * .7), [0, 0]); if (t > T.later) { zet(A2, [-60, -60], [0, 0]); zet(A3, [-61, -60], [0, 0]); } return; }
  [A1, A2].forEach((w, k) => { const r = ritten.filter(q => q.w === k), kant = k ? -1 : 1, hoop = i => [kant * (1.5 - .15 * i), 1.75 + .3 * i], muur = i => [kant * (.35 + .95 * ((i * 2) % 3) / 2), .78]; let i = r.findIndex(q => t < q.neer + 1.6); if (i < 0) i = r.length - 1; const q = r[i];
    if (t < q.op - .1) { const van = i ? muur(i - 1) : [kant * 3.4, 2.6], u = (t - (i ? r[i - 1].neer + 1.6 : T.werk)) / Math.max(.3, q.op - .1 - (i ? r[i - 1].neer + 1.6 : T.werk)), p = lerp(van, hoop(i), u); zet(w, p, u < .95 ? hoop(i).map((v, a) => v + (hoop(i)[a] - van[a]) * .2) : [0, 1.6]); }
    else if (t < q.op + 1.3) zet(w, hoop(i), [0, 1.6], { doet: 'bukken' });
    else if (t < q.neer) zet(w, lerp(hoop(i), muur(i), (t - q.op - 1.3) / (q.neer - q.op - 1.3)), [muur(i)[0], -.6], { last: { mat: 'steen' } });
    else zet(w, muur(i), [muur(i)[0], -1], { doet: 'bouwen' }); });
  const st = klem((t - T.werk) / 12) * 5, u = (Math.floor(st) + zacht(.78, 1, st % 1)) / 5, x = meng(-4.2, 3.4, klem(u));   /* graven, dan een stap opzij */ zet(A3, [x, -4.45 + .1 * x], [x + .5, -5.35 + .1 * x], { doet: 'graven' });
}
/* ---- alles op de klok ---- */
let was = -1; const WEER = [[0, .3], [T.duw, .31], [T.val, .37], [T.ligt, .4], [T.werk, .5], [T.af, .62], [T.later, .76], [T.einde, .8]];
export function zet(t) { if (t === was) return; { let i = 0; while (i < WEER.length - 2 && WEER[i + 1][0] < t) i++; const [a, x] = WEER[i], [b, y] = WEER[i + 1]; R.t = x + (y - x) * klem((t - a) / (b - a)); }
  if (Math.abs(t - was) > .5) { for (const w of [A1, A2, A3]) Object.assign(w, { x: -400, z: -400, stil: true, doet: null, last: null }); B.teken(R, 0, performance.now() / 1000); }   // sprong in de tijd: meteen op de nieuwe plaats staan in plaats van erheen te rennen
   const j0 = performance.now(), bt = baanT(t), g = grondStand(t); was = t; const lig = zacht(DUW + .2, DUW + 2.4, bt);
  if (lap.zet(g, t)) KERN.vuil = true; lap.bij(g, t); const hersteld = t > T.werk;
  for (let i = 0; i < n; i++) { const [p, q] = baan(i, bt); if (weg[i] && g.door > .05 && p[2] > .3) p[1] += Math.max(0, grond(p[0], p[2], g)[0] - land(p[0], p[2])) * .5 * zacht(.3, .7, p[2]);   /* stenen liggen op de aarde, niet erin */
    const d = Math.hypot(p[0] - L[i].c[0], p[1] - L[i].c[1], p[2] - L[i].c[2]); oud.zet(i, hersteld && t > pak[i] ? [0, -60, 0] : p, q, 1, Math.max(lig * (weg[i] ? 1 : .6) * (hersteld && !weg[i] ? 1 - zacht(T.werk, T.af - 3, t) : 1), zacht(.05, .4, d)));
    if (weg[i]) { const aan = t > leg[i], c = L[i].c, a = [h(i, 1) * .1, h(i, 2) * .12, h(i, 3) * .1]; nieuw.zet(i, aan ? [c[0] + h(i, 4) * .02, c[1] + h(i, 5) * .008 + .2 * (1 - klem((t - leg[i]) / .16)) ** 2, c[2] + h(i, 6) * .035] : [0, -60, 0], [a[0] / 2, a[1] / 2, a[2] / 2, 1], meng(1.24, 1.14, g.oud), 0); } }
  { const S = []; if (g.door > 0) for (let i = 0; i < n; i++) if (weg[i] && oud.D[i * 12 + 2] > .3 && oud.D[i * 12 + 1] > -50) S.push([oud.D[i * 12], oud.D[i * 12 + 1], oud.D[i * 12 + 2], .16 + 1.1 * Math.cbrt(o.dingen[NR[i]].m) * .75]); lap.lig(S); NATTE.uNatte.value = zacht(T.duw, 4, t) * (1 - zacht(T.werk - 1, T.werk + 4, t)); }
  POEL(t, g); mNieuw.visible = hersteld; KL(bt, g.werk * .75 + g.oud); if (hersteld) lap.schoon = true; mensen(t); KERN.ren.shadowMap.needsUpdate = true; METING.stap = performance.now() - j0; METING.lap = lap.T.ms; }
export { O, KERN, teken, THREE, T, sc, R };
