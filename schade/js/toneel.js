/* Proef schade: het echte landschap van jaar 1 met één muurtje, de grond erachter en drie bewoners. */
import * as THREE from 'three';
import { U } from '../../kern/js/stof.js';
import '../../modellen/js/toneel.js';
import { maakMuur } from '../../kern/js/jaar1/model/muur.js';
import { maakLijven } from './lijven.js';
import { rapen, dragen, leggen, TIL, ONDER } from './metsel.js';
import { maakLap, NATTE, WEERKAATS } from './grondlap.js';
import * as WAAR from './plek.js';
import { PLEK, lokaal, LIJN, ZAAD, LOS, LANG, Y0, POELBODEM, land, wereld, grond } from './plek.js';
import { T, DELEN, lees, baanT, grondStand, NR, KLAP, DUW, klem, meng, zacht } from './verloop.js';
const { T: TT, O, R, B, KERN, beeld: teken } = window.TONEEL, sc = KERN.sc;
const [cx, cz] = wereld(0, 0); TT.q = { x: cx, z: cz, r: 3.2, h: 1.2 }; TT.model = { id: 'schade' }; TT.plan = null; { /* waar gegraven wordt, staan geen hoge stengels */ const v = KERN.planten.verberg, S = KERN.planten.S, hier = p => { const [x, z] = lokaal(p.x, p.z); return Math.abs(x) < 7.5 && z > -15 && z < 4 && S[p.s].h * p.sy < 4; }; KERN.planten.verberg = f => v(p => f(p) || hier(p)); KERN.planten.verberg(() => false); }
Object.assign(R, { oogst: {}, plannen: [], extra: [], eten: 0, hout: 0, mand: {}, fase: 'uitvoeren', t: +(new URLSearchParams(location.search).get("t") ?? .4), sz: 5, nu: 5 }); R.actief.clear(); B.vuil.planten = B.vuil.delen = B.vuil.plannen = B.vuil.grond = 1;
export const METING = {}; let t0 = performance.now();
/* ---- de muur: de stenen die kunnen vallen, en dezelfde stenen nog eens voor het herstel ---- */
const o = maakMuur({ grond: land, zaad: ZAAD, fijn: 1, lijn: LIJN, deel: () => 0, los: LOS, kaal: true }), baan = await lees(), n = NR.length, L = NR.map(k => ({ van: o.dingen[k].van, tot: o.dingen[k].van + 216, c: o.dingen[k].c }));
METING.muur = performance.now() - t0; const EIND = L.map((_, i) => baan(i, 1e3)), weg = L.map((l, i) => Math.hypot(...EIND[i][0].map((v, k) => v - l.c[k])) > .035), geenSteun = (() => { const V = L.map((l, i) => i).sort((a, b) => L[a].c[1] - L[b].c[1]); for (const i of V) if (!weg[i]) { const c = L[i].c, S = V.filter(j => { const d = L[j].c, y = c[1] - d[1]; return y > .06 && y < .3 && Math.abs(d[0] - c[0]) < .28 && Math.abs(d[2] - c[2]) < .26; }); if (S.length && S.filter(j => weg[j]).length >= S.length * .5) weg[i] = true; } })(), geo2 = o.geo.clone(), uitM = new Uint8Array(geo2.attributes.position.count); L.forEach((l, i) => weg[i] && uitM.fill(1, l.van, l.tot)); geo2.setIndex([...o.geo.index.array].filter((v, i, A) => uitM[A[i - i % 3]]));
const oud = maakLijven(o.geo, L), nieuw = maakLijven(geo2, L), plaats = m => { m.position.set(cx, Y0, cz); m.rotation.y = PLEK.hoek; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; sc.add(m); return m; };
const eindGrond = { duw: 1, door: 1 }; t0 = performance.now(); oud.eindlicht(i => EIND[i], (x, z) => grond(x, z, eindGrond)[0], o.st); METING.licht = performance.now() - t0;
const mOud = plaats(new THREE.Mesh(o.geo, oud.stof)), mNieuw = plaats(new THREE.Mesh(geo2, nieuw.stof)); mOud.customDepthMaterial = oud.diep; mNieuw.customDepthMaterial = nieuw.diep; METING.lijven = n; METING.driehoeken = o.driehoeken;
const lap = maakLap(KERN, WAAR); sc.add(lap.M); METING.punten = lap.punten; METING.vakjes = lap.vakjes;
/* ---- losse kluiten die meekomen: elk volgt zijn eigen worp vanaf een harde klap ---- */
const KL = (() => { const g = new THREE.IcosahedronGeometry(1, 0), m = new THREE.MeshLambertMaterial({ color: new THREE.Color(.085, .063, .044) }), N = 220, M = new THREE.InstancedMesh(g, m, N), h = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, P = Array.from({ length: N }, (_, i) => { const w = KLAP[Math.floor(h(i, 0) * KLAP.length * .8)], x = w[2] + (h(i, 1) - .5) * .7, z = .1 + h(i, 2) * 1.3; return { t: w[0] + h(i, 3) * .3, x, z, y: .35 * h(i, 4), v: [(h(i, 5) - .5) * 1.3, .5 + 1.3 * h(i, 6), .5 + 1.5 * h(i, 7)], s: .009 + .05 * h(i, 8) ** 3 }; }), d = new THREE.Object3D(); M.castShadow = M.receiveShadow = true; plaats(M);
  return (bt, ruim, nu) => { P.forEach((p, i) => { const u = bt - p.t; if (u < 0 || h(i, 9) < ruim) d.scale.setScalar(0); else { const g0 = q => grond(p.x + p.v[0] * q, p.z + p.v[2] * q, eindGrond)[0]; let q = u; const y = q => g0(0) + p.y + p.v[1] * q - 4.9 * q * q; let lo = 0; for (let k = 0; k < 24 && lo < u; k++) { const e = k * .04; if (y(e) < g0(e)) break; lo = e; } q = Math.min(u, lo + .04); const x = p.x + p.v[0] * q, z = p.z + p.v[2] * q; d.position.set(x, Math.max(y(q), g0(q)) + p.s * .4 + (nu.werk ? grond(x, z, nu)[0] - g0(q) : 0), z); d.rotation.set(q * 9 + i, i, q * 7); d.scale.set(p.s * 1.3, p.s, p.s); } d.updateMatrix(); M.setMatrixAt(i, d.matrix); }); M.instanceMatrix.needsUpdate = true; M.visible = bt >= DUW - .2; }; })();
/* ---- het water in de kom onder de scheur: een echt vlak water, zodat de oever vanzelf klopt ---- */
const POEL = (() => { const g = new THREE.PlaneGeometry(5.4, 2.6, 54, 30).rotateX(-Math.PI / 2).translate(0, 0, -3.35), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...NATTE, uRuis: U.uRuis, uK: { value: 0 }, uT: { value: 0 } }, vertexShader: 'attribute float aB; varying float vB; varying vec3 vW; void main() { vB = aB; vec4 q = modelMatrix * vec4(position, 1.); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
  fragmentShader: `varying vec3 vW; varying float vB; uniform sampler2D uRuis; uniform vec3 uLuchtk; uniform float uK, uT, uNatte; ${WEERKAATS}
    void main() { float d = vW.y - vB; vec3 k = normalize(cameraPosition - vW), r1 = texture2D(uRuis, vW.xz * .55 + uT * .021).rgb, r2 = texture2D(uRuis, vW.xz * 1.3 - uT * .034).rgb, n = normalize(vec3((r1.r + r2.g - 1.) * mix(.028, .12, uNatte), 1., (r1.b + r2.r - 1.) * mix(.028, .12, uNatte)));
      float f = .05 + .95 * pow(1. - clamp(dot(n, k), 0., 1.), 3.2); vec3 diep = mix(vec3(.1, .068, .04), vec3(.04, .034, .022), smoothstep(.02, .16, d)); gl_FragColor = vec4(mix(diep, weerkaats(n, k), clamp(f * 1.25, 0., 1.)), uK * smoothstep(0., .035, d) * mix(.62, .97, max(f, smoothstep(.03, .14, d))));
      #include <colorspace_fragment>
    }` }), M = plaats(new THREE.Mesh(g, m)); M.castShadow = M.receiveShadow = false; M.frustumCulled = true; { const P = g.attributes.position; g.setAttribute('aB', new THREE.BufferAttribute(Float32Array.from({ length: P.count }, (_, i) => Y0 + grond(P.getX(i), P.getZ(i), { duw: 1 })[0]), 1)); }
  return (t, g) => { const u = zacht(.35, 1, g.duw), weg = zacht(.05, .6, g.werk); M.visible = u > 0 && weg < 1; M.position.y = Y0 + POELBODEM - .08 + .19 * u - .05 * g.door - .2 * weg; m.uniforms.uK.value = zacht(0, .3, u) * (1 - zacht(.6, 1, weg)); m.uniforms.uT.value = t; }; })();
/* ---- het herstel: twee mensen, elk vier ritten. Elke rit brengt één steen van de hoop naar zijn eigen plaats terug; de stenen eromheen volgen terwijl hij legt ---- */
const h = (i, k) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return s - Math.floor(s) - .5; };
const I = L.map((_, i) => i).filter(i => weg[i]), pak = new Float32Array(n).fill(1e9), leg = new Float32Array(n).fill(1e9), RIT = 5, RITTEN = 4, HALF = (() => { const P = o.geo.attributes.position.array; return L.map(l => { let m = 0; for (let v = l.van; v < l.tot; v++) m = Math.max(m, Math.abs(P[v * 3] - l.c[0])); return klem(m, .09, .2); }); })(), kantVan = i => L[i].c[0] < -.1 ? 0 : 1; METING.stenen = I.length;
const ritten = [0, 1].map(w => { const V = I.filter(i => kantVan(i) === w).sort((a, b) => L[a].c[1] - L[b].c[1]), vrij = new Set(V), uit = [];
  for (let k = 0; k < RITTEN; k++) { const van = Math.floor(V.length * k / RITTEN), tot = Math.floor(V.length * (k + 1) / RITTEN), t0 = T.werk + .9 + k * RIT + w * 2.3, G = V.slice(van, tot);
    const straf = i => { const e = EIND[i][0], c = L[i].c; return (c[2] < .02 ? 3 : 0) + Math.abs(e[0] - c[0]) * 1.2 + Math.abs(e[2] - 1.35) * .8 + Math.abs(HALF[i] - .13) * 20 + (e[1] - land(e[0], e[2]) < .05 ? .4 : 0) + (uit.length ? Math.max(0, .4 - Math.abs(c[0] - L[uit.at(-1).i].c[0])) : 0); }, i = G.reduce((a, b) => straf(b) < straf(a) ? b : a), e = EIND[i][0], c = L[i].c;
    const q = { i, w, t0, op: t0 + TIL.pak, leg: t0 + TIL.op + .85, bij: [e[0], e[2] + .5], muur: [c[0], c[2] + .62], r: HALF[i] }; q.neer = q.leg + TIL.neer; uit.push(q); pak[i] = 1e9; leg[i] = q.neer; vrij.delete(i);
    G.filter(j => j !== i).sort((a, b) => L[a].c[1] - L[b].c[1]).forEach((j, m, A) => { leg[j] = q.leg - 1.5 + (m + 1) / A.length * 3.6; if (Math.abs(leg[j] - q.neer) < .1) leg[j] += .15; }); }
  return uit; });
{ const vanBoven = I.filter(i => leg[i] < 1e8 && !ritten.flat().some(q => q.i === i)).sort((a, b) => EIND[b][0][1] - land(EIND[b][0][0], EIND[b][0][2]) - EIND[a][0][1] + land(EIND[a][0][0], EIND[a][0][2])), op = vanBoven.map(i => leg[i]).sort((a, b) => a - b); vanBoven.forEach((i, k) => { pak[i] = op[k] - .9; }); }
/* ---- de mensen: plaats en houding als functie van de klok ---- */
const [A1, A2, A3] = R.wie, KIND = { x: -400, z: -400, stil: true, hoek: 0 }; R.kinderen = [KIND]; for (const w of R.wie.slice(3)) Object.assign(w, { x: -400, z: -400, stil: true, taak: null });
const lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * zacht(0, 1, u)), inWereld = p => { const [X, Z] = wereld(p[0], p[2]); return [X, Y0 + p[1], Z]; }, gedragen = new Map();
/* de steen die nu onderweg is, zit tussen de twee handen */
const houd = (i, pl, pr) => C => { const a = pl(C), b = pr(C), [x, z] = lokaal((a[0] + b[0]) / 2, (a[2] + b[2]) / 2); gedragen.set(i, [x, (a[1] + b[1]) / 2 - Y0 + HALF[i] * ONDER, z]); };
const steenNu = Array.from({ length: n }, () => [0, 0, 0]);
function mensen(t) {
  const zet0 = (w, p, naar, x = {}) => { const [X, Z] = wereld(...p), [NX, NZ] = wereld(...naar); Object.assign(w, { x: X, z: Z, hoek: Math.atan2(NX - X, NZ - Z), stil: true, doet: null, last: null, taak: null, zit: false, rol: 'kijk', eigen: null, zwaar: false, ...x }); }, zet = zet0, werk = (w, f) => { w.eigen = (l, r) => { const q = f(l, r); return { dx: 0, dz: 0, a: kijk(w), ...q, na: q.klus.na }; }; }, kijk = w => Math.PI / 2 - w.hoek;
  /* een kind loopt voorop, blijft staan en wijst; de volwassene achter hem kijkt mee. Als de eerste stenen vallen, gaan ze achteruit */
  if (t < T.werk) { const V = T.val, loop = (P, t) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < t) i++; const [a, x, z] = P[i], [b, X, Z] = P[i + 1], u = klem((t - a) / (b - a)), stap = Math.hypot(X - x, Z - z) > .05 && u < 1 && t >= a; return { p: [meng(x, X, u), meng(z, Z, u)], naar: stap ? [X + (X - x) * 3, Z + (Z - z) * 3] : [0, .2] }; };
    const k = loop([[-1, -7.4, 3.4], [3.6, -1.6, 2.3], [V + 1.9, -1.6, 2.3], [V + 3.9, -4, 4.3]], t), a = loop([[-1, -6.6, 4.3], [4.9, .7, 3.4], [V + 1.3, .7, 3.4], [V + 4.4, -3.1, 5.2]], t), wijs = zacht(4, 4.6, t) * (1 - zacht(V - .6, V + .2, t));
    zet(KIND, k.p, k.naar); zet(A1, a.p, a.naar); if (wijs > 0) werk(KIND, () => ({ klus: { h: { hoofdK: -.05, hoofdD: t > 5.4 && t < 7 ? .9 : 0 }, doel: [[1, { m: 'r', c: [.62, .5, .1], fd: [1, .05, -.05], pd: [0, -1, .1], pool: [-.2, -.8, .5], g: .55 }]], w: wijs, na() { } } }));
    zet(A2, [-60, -60], [0, 0]); zet(A3, [-61, -60], [0, 0]); return; }
  zet(KIND, [-62, -60], [0, 0]);
  if (t > T.af - .4) { const u = (t - T.af + .4) / 2.2; zet(A1, lerp(ritten[1].at(-1).muur, [4.2, 2.4], u), [0, 0], { zwaar: true }); zet(A3, lerp(ritten[0].at(-1).muur, [3.3, 2.9], u * .7), [0, 0], { zwaar: true }); zet(A2, lerp([2.4, -5], [4.9, 1.6], u * .7), [0, 0], { zwaar: true }); if (t > T.later) { zet(A2, [-60, -60], [0, 0], { zwaar: true }); zet(A3, [-61, -60], [0, 0], { zwaar: true }); } return; }
  [A3, A1].forEach((w, k) => { const zet = (w, p, naar) => zet0(w, p, naar, { doet: 'dragen', zwaar: true }), r = ritten[k];   /* wie werkt, legt de mantel af */ let j = r.findIndex(q => t < q.leg + TIL.klaar); if (j < 0) { zet(w, r.at(-1).muur, [r.at(-1).muur[0], -1]); return; } const q = r[j], S = L[q.i].c, voor = p => [p[0], p[1] - 1];
    if (t < q.t0) { const van = j ? r[j - 1].muur : [k ? 3.4 : -3.6, 2.6], t1 = j ? r[j - 1].leg + TIL.klaar : T.werk, u = klem((t - t1) / (q.t0 - .1 - t1)), p = lerp(van, q.bij, u); zet(w, p, u > .02 && u < .8 && Math.hypot(van[0] - q.bij[0], van[1] - q.bij[1]) > .5 ? [q.bij[0] + (q.bij[0] - van[0]) * .3, q.bij[1] + (q.bij[1] - van[1]) * .3] : voor(q.bij)); return; }
    if (t < q.t0 + TIL.op) { zet(w, q.bij, voor(q.bij)); const s = steenNu[q.i].slice(); werk(w, (l, rr) => ({ klus: { ...rapen(t - q.t0, inWereld(s), kijk(w), q.r), w: zacht(0, .3, t - q.t0), na: t > q.op ? houd(q.i, l, rr) : () => { } } })); return; }
    if (t < q.leg) { zet(w, lerp(q.bij, q.muur, (t - q.t0 - TIL.op) / (q.leg - q.t0 - TIL.op)), voor(q.muur)); werk(w, (l, rr) => ({ klus: { ...dragen(t, q.r), w: 1, na: houd(q.i, l, rr) } })); return; }
    zet(w, q.muur, voor(q.muur)); const y = S[1] - grond(q.muur[0], q.muur[1], grondStand(t))[0], u = t - q.leg; werk(w, (l, rr) => ({ klus: { ...leggen(u, inWereld(S), kijk(w), q.r, klem(1.15 - y)), w: 1 - zacht(TIL.klaar - .3, TIL.klaar, u), na: t < q.neer ? houd(q.i, l, rr) : () => { } } })); });
  const st = klem((t - T.werk) / (T.af - T.werk - 3)) * 5, u = (Math.floor(st) + zacht(.78, 1, st % 1)) / 5, x = meng(-4.2, 3.4, klem(u));   /* graven, dan een stap opzij */ zet(A2, [x, -4.45 + .1 * x], [x + .5, -5.35 + .1 * x], { doet: 'graven', zwaar: true });
}
/* wat een mens in de handen heeft, volgt pas als die mens getekend is */
{ const doe = B.teken; B.teken = function (...a) { gedragen.clear(); const uit = doe.apply(this, a); for (const [i, p] of gedragen) { const q = ritten[0].concat(ritten[1]).find(q => q.i === i), e = EIND[i][1], u = 1 - zacht(q.op, q.neer, was), v = [e[0] * u, e[1] * u, e[2] * u, e[3] < 0 ? -1 + u * (1 + e[3]) : 1 - u * (1 - e[3])], m = Math.hypot(...v) || 1; oud.zet(i, p, v.map(c => c / m), 1.1, 1); } return uit; }; }
/* ---- alles op de klok ---- */
let was = -1; const WEER = [[0, .4], [T.val, .42], [T.ligt, .44], [T.werk, .5], [T.af, .62], [T.later, .76], [T.einde, .8]];
export function zet(t) { if (t === was) return; { let i = 0; while (i < WEER.length - 2 && WEER[i + 1][0] < t) i++; const [a, x] = WEER[i], [b, y] = WEER[i + 1]; R.t = x + (y - x) * klem((t - a) / (b - a)); }
  if (Math.abs(t - was) > .5) { for (const w of [A1, A2, A3, KIND]) Object.assign(w, { x: -400, z: -400, stil: true, doet: null, last: null, eigen: null }); B.teken(R, 0, performance.now() / 1000); }   // sprong in de tijd: meteen op de nieuwe plaats staan in plaats van erheen te rennen
   const j0 = performance.now(), bt = baanT(t), g = grondStand(t); was = t; const lig = zacht(DUW + .2, DUW + 2.4, bt);
  if (lap.zet(g, t)) KERN.vuil = true; lap.bij(g, t); const hersteld = t > T.werk;
  for (let i = 0; i < n; i++) { const [p, q] = baan(i, bt); if (weg[i] && g.door > .05 && p[2] > .3) p[1] += Math.max(0, grond(p[0], p[2], g)[0] - land(p[0], p[2])) * .5 * zacht(.3, .7, p[2]);   /* stenen liggen op de aarde, een stukje in de modder */
    if (weg[i] && p[2] > .4) p[1] -= .09 * g.door * zacht(.4, .9, p[2]); steenNu[i] = p;
    const d = Math.hypot(p[0] - L[i].c[0], p[1] - L[i].c[1], p[2] - L[i].c[2]); oud.zet(i, hersteld && t > Math.min(pak[i], leg[i]) ? [0, -60, 0] : p, q, 1, Math.max(lig * (weg[i] ? 1 : .6) * (hersteld && !weg[i] ? 1 - zacht(T.werk, T.af - 3, t) : 1), zacht(.05, .4, d)));
    if (weg[i]) { const aan = t > leg[i], c = L[i].c, a = [h(i, 1) * .1, h(i, 2) * .12, h(i, 3) * .1]; nieuw.zet(i, aan ? [c[0] + h(i, 4) * .02, c[1] + h(i, 5) * .008 + .2 * (1 - klem((t - leg[i]) / .16)) ** 2, c[2] + h(i, 6) * .035] : [0, -60, 0], [a[0] / 2, a[1] / 2, a[2] / 2, 1], meng(1.24, 1.14, g.oud), 0); } }
  { const S = []; if (g.door > 0) for (let i = 0; i < n; i++) if (weg[i] && oud.D[i * 12 + 2] > .3 && oud.D[i * 12 + 1] > -50) S.push([oud.D[i * 12], oud.D[i * 12 + 1], oud.D[i * 12 + 2], .16 + 1.1 * Math.cbrt(o.dingen[NR[i]].m) * .75]); lap.lig(S); NATTE.uNatte.value = (1 - zacht(T.werk - 1, T.werk + 4, t)); }
  POEL(t, g); mNieuw.visible = hersteld; KL(bt, g.werk * .75 + g.oud, g); if (hersteld) lap.schoon = true; mensen(t); KERN.ren.shadowMap.needsUpdate = true; METING.stap = performance.now() - j0; METING.lap = lap.T.ms; }
export const LEGT = ritten.flat().map(q => q.neer);
/* wie iets zegt, en waar dat op het scherm staat */
export const zegt = t => { const w = t > 4.4 && t < 8.4 ? [KIND, 'Kijk! De muur helt over.'] : t > T.val - .3 && t < T.val + 2.2 ? [A1, 'Kom weg daar!'] : null, k = w && B.kop(w[0]); return k ? { tekst: w[1], ...B.scherm(...k) } : null; };
export { O, KERN, teken, THREE, T, sc, R, DELEN, PLEK, Y0, wereld };
export const KLANK = { nul: T.val, bestand: './schade/geluid/val.mp3', leg: './schade/geluid/leg.mp3' };
