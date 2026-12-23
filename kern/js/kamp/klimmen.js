/* Proefpagina, tafereel "Klauteren": een rotswand van een meter of vier hoog. Mensen gaan er met handen en voeten op, af en dwars over; een hond zoekt zijn weg over het lagere deel. */
import * as THREE from 'three';
import { figuur, gangMens } from './figuur.js';
import { dier, gangVan } from './viervoeter.js';
import { maakLevend } from '../jaar1/levend.js';
import { fbm } from '../land.js';
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glad = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function maakKlimmen(Fi, Di, sc) {
  let H = 1; const top = 3.6, zachteTrap = v => { const b = .35; return Math.log1p(Math.exp(v / b)) * b; };
  const g = (x, z) => { const h = H * (1 - .35 * glad(2.2, 3.6, z)), v = (x + 2.4) * h, y = zachteTrap(v) - zachteTrap(v - top); return y + (fbm(x * .9 + 7, z * .9 + 3, 3) - .5) * .5 * glad(.1, .8, y) * glad(top + .1, top - .7, y); };
  const N = 150, geo = new THREE.PlaneGeometry(11, 9, N, N).rotateX(-Math.PI / 2), P = geo.attributes.position, K = new Float32Array(P.count * 3); geo.setAttribute('color', new THREE.BufferAttribute(K, 3)); const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); mesh.receiveShadow = mesh.castShadow = true; mesh.visible = false; sc.add(mesh);
  const C = new THREE.Color(), D = new THREE.Color(); function land(h) { H = h; for (let i = 0; i < P.count; i++) P.setY(i, g(P.getX(i), P.getZ(i))); geo.computeVertexNormals(); const G = geo.attributes.normal; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), n = fbm(x * 2.2, z * 2.2, 3); C.set('#8d8258').lerp(D.set('#a5927a'), glad(.94, .84, G.getY(i))).multiplyScalar(.75 + .5 * n); K.set([C.r, C.g, C.b], i * 3); } P.needsUpdate = geo.attributes.color.needsUpdate = true; }
  const M = (o, id, z, t0, dwars) => { const f = figuur(o, id); return { f, z, t0, dwars, gang: maakLevend(g, gangMens(f)) }; }, wie = [M({ rol: 'verkenner', leeftijd: 26, vrouw: 0 }, 13, -1.9, 0), M({ rol: 'verkenner', leeftijd: 24, vrouw: 1 }, 14, -.5, .5), M({ rol: 'houthakker', leeftijd: 27, vrouw: 0 }, 11, 1, 0, true)], d = dier('hond', 8), hond = { d, z: 3.6, t0: .3, gang: maakLevend(g, gangVan('hond', d.s)) }; let t = 0;
  for (const w of [...wie, hond]) { w.x = w.dwars ? -1 : w.t0 ? 2.6 : -3.6; w.heen = !w.t0; w.a = 0; w.wacht = 0; w.dz = 1; w.z0 = w.z; if (w === hond) w.x = -3.6; }
  return { mesh, land, g, wie, hond, stap(dt) { t += dt; for (const w of [...wie, hond]) { const eind = w === hond ? 3 : 2.7;
        if (w.dwars) { const h = .34; w.z += w.dz * h * dt; if (w.z > 2 || w.z < .4) { w.dz *= -1; w.z = klem(w.z, .4, 2); } w.a = Math.atan2(w.dz, 0); }
        else if (w.wacht > 0) { w.wacht -= dt; if (w.wacht <= 0) w.heen = !w.heen; } else { const s = w.heen ? 1 : -1, st = Math.abs(g(w.x + .25, w.z) - g(w.x - .25, w.z)) / .5, v = (w === hond ? 1.1 * (1 - .45 * klem(st)) : st > .65 ? .42 : 1.15 * (1 - .5 * klem(st))) / Math.hypot(1, st * .7); w.x += s * v * dt; w.a = s > 0 ? 0 : Math.PI; if (w.x * s > eind - (s < 0 ? -.9 : 0)) w.wacht = 1.6; }
        const p = { x: w.x, z: w.z, a: w.a }, st = w.gang.stap(p, dt); if (w === hond) Di.teken(d, st, { t }); else Fi.teken(w.f, { gang: st, dist: 1, t: t + w.f.id }); } } }; }
