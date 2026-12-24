/* Losse stenen en riet: dichtbij volledig, verder weg eenvoudiger of weg. Wat telt is niet de afstand maar hoe groot een steen in beeld staat (straal / afstand):
   een kei van een meter blijft lang rond, een vuistdikke rolsteen verdwijnt al vroeg. Wat buiten beeld ligt, wordt overgeslagen. Kleine stenen krimpen weg in plaats van te verspringen;
   de grond eronder heeft zelf een getekend grindlaagje, dus er valt geen gat. De schaduw van de grote keien komt van een aparte, vaste vorm: de bewaarde schaduwkaart blijft daardoor geldig. */
import * as THREE from 'three';
import { klem } from './land.js';
const soortVan = S => S.raster > 2 ? 'licht' : S.raster > 1.2 ? 'midden' : 'vol';
/* [weg onder, middelste vorm boven, fijnste vorm boven], als straal / afstand bij een normale lens. .01 = 30 beeldpunten breed op een scherm van 900 hoog */
const GROOT = { vol: { grind: [.0014, .008, .03], kei: [.001, .008, .03] }, midden: { grind: [.0026, .011, .045], kei: [.0016, .011, .045] }, licht: { grind: [.0036, .013, 9], kei: [.0024, .013, 9] } };
/* tot hier staat al het riet er, in meter; verder weg staan er minder en bredere halmen */
const RIETVOL = { vol: 34, midden: 17, licht: 10 };
export const rietVol = S => RIETVOL[soortVan(S)];
const lens = cam => Math.tan((cam.fov || 34) * Math.PI / 360) / Math.tan(17 * Math.PI / 180) / (cam.zoom || 1);

/* vorm(fijn) geeft de steen met 20 x (fijn + 1)² driehoeken; matrix en kleur per steen */
export function maakStrooi({ S, soort, vorm, mat, matrices, kleuren, schaduw = false }) {
  const n = matrices.length, G = GROOT[soortVan(S)][soort], fijn = S.raster > 2 ? [0, 1] : S.raster > 1.2 ? [0, 1, 2] : [0, 1, 3], groep = new THREE.Group(), M = fijn.map(f => { const m = new THREE.InstancedMesh(vorm(f), mat, n); m.name = soort; m.setColorAt(0, new THREE.Color()); m.receiveShadow = true; m.frustumCulled = false; m.count = 0; groep.add(m); return m; });
  const bol = matrices.map(m => { const e = m.elements; return [e[12], e[13], e[14], Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[8], e[9], e[10]))]; }), fr = new THREE.Frustum(), pv = new THREE.Matrix4(), b = new THREE.Sphere(), oud = new Float64Array(8).fill(1e9);
  let sch = null, weg = null; if (schaduw) { const wie = matrices.filter((m, i) => bol[i][3] > .4), s = new THREE.InstancedMesh(vorm(S.raster > 1.2 ? 0 : 1), new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.); }' }), wie.length); wie.forEach((m, i) => s.setMatrixAt(i, m)); s.castShadow = true; s.computeBoundingSphere(); s.name = 'keischaduw'; groep.add(s); sch = [s, wie]; }
  /* stenen weglaten waar iemand werkt: moet(x, z, straal) zegt waar */
  groep.userData.verberg = moet => { weg = bol.map(b => moet(b[0], b[2], b[3])); oud.fill(1e9); if (sch) { const nul = new THREE.Matrix4().makeScale(0, 0, 0); let t = 0; bol.forEach((b, i) => { if (b[3] > .4) { sch[0].setMatrixAt(t, weg[i] ? nul : sch[1][t]); t++; } }); sch[0].instanceMatrix.needsUpdate = true; } };
  groep.userData.kies = (cam, druk = 0) => { const e = cam.matrixWorld.elements, nu = [e[12], e[13], e[14], e[8], e[9], e[10], cam.fov / cam.zoom, druk], stil = Math.hypot(nu[0] - oud[0], nu[1] - oud[1], nu[2] - oud[2]) < .4 && Math.hypot(nu[3] - oud[3], nu[4] - oud[4], nu[5] - oud[5]) < .025 && Math.abs(nu[6] - oud[6]) < .2 && nu[7] === oud[7]; if (stil) return; oud.set(nu);
    fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const l = lens(cam), k = 1 + 1.2 * druk, c = M.map(() => 0);
    for (let i = 0; i < n; i++) { if (weg?.[i]) continue; const [x, y, z, s] = bol[i], d = Math.hypot(x - e[12], y - e[13], z - e[14]) * l, p = s / Math.max(d, .1) / k; if (p < G[0]) continue; b.center.set(x, y, z); b.radius = s * 1.3 + .4 + d * .04; if (!fr.intersectsSphere(b)) continue; const v = Math.min(M.length - 1, p < G[1] ? 0 : p < G[2] ? 1 : 2), m = M[v], j = c[v]++, a = m.instanceMatrix.array, q = matrices[i].elements, f = klem((p / G[0] - 1) / .4); for (let t = 0; t < 16; t++) a[j * 16 + t] = t < 12 ? q[t] * f : q[t]; m.instanceColor.array.set(kleuren[i], j * 3); }
    M.forEach((m, v) => { m.count = c[v]; m.visible = c[v] > 0; for (const a of [m.instanceMatrix, m.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, c[v] * a.itemSize); a.needsUpdate = true; } }); };
  return groep; }

/* riet in vakken: elke halm is een stukje van de index, door elkaar geschud, zodat de eerste helft overal even dicht staat */
export const RIETDEEL = (S, d, druk = 0) => klem(rietVol(S) * (1 - .4 * druk) / Math.max(d, 1), .22, 1);
export function rietVakken(S, geo, halmen, index, mat, maat = 9) { const vak = new Map(), groep = new THREE.Group(); for (const h of halmen) { const k = Math.floor(h.x / maat) + ',' + Math.floor(h.z / maat); if (!vak.has(k)) vak.set(k, []); vak.get(k).push(h); }
  const delen = []; for (const H of vak.values()) { H.sort((a, b) => a.lot - b.lot); const ix = [], eind = [0]; for (const h of H) { for (let i = h.van; i < h.tot; i++) ix.push(index[i]); eind.push(ix.length); } const g = new THREE.BufferGeometry(); for (const n in geo) g.setAttribute(n, geo[n]); g.setIndex(ix); const c = new THREE.Vector3(); for (const h of H) c.add(new THREE.Vector3(h.x, h.y + .8, h.z)); c.divideScalar(H.length); g.boundingSphere = new THREE.Sphere(c, Math.max(...H.map(h => Math.hypot(h.x - c.x, h.z - c.z))) + 2.6); const m = new THREE.Mesh(g, mat); m.name = 'riet'; m.castShadow = S.raster < 1.2; m.receiveShadow = true; groep.add(m); delen.push([m, c, eind]); }
  groep.userData.kies = (cam, druk = 0) => { const e = cam.matrixWorld.elements, l = lens(cam); for (const [m, c, eind] of delen) { const d = Math.max(1, Math.hypot(c.x - e[12], c.y - e[13], c.z - e[14]) - maat * .5) * l, f = Math.ceil(RIETDEEL(S, d, druk) * 12) / 12, tot = eind[Math.round((eind.length - 1) * f)]; if (m.geometry.drawRange.count !== tot) m.geometry.setDrawRange(0, tot); } };
  return groep; }
