/* Jaar 1: de uitgewerkte modellen. De bouwregels (kamp.js) blijven bepalen wat er staat en hoeveel werk het is; hier staat hoe het eruitziet.
   Van dichtbij het volle net, van ver een lichter. Een model wordt gemaakt als het eerste stuk gezet is, en weggegooid als het bouwwerk verdwijnt. */
import * as THREE from 'three';
import { maakModelstof } from './bouw.js';
import { K as KERN } from '../../kern.js';
import { maakHut } from './hut.js';
import { maakZeil } from './zeil.js';
import { maakMuur } from './muur.js';
import { wereld, langs } from '../../../../ronde/js/kamp.js';
export const NIEUW = { aan: true };                              // de kijkpagina kan de vorige versie tonen
const MODEL = { hut: 1, afdak: 1, muur: 1, vast: 2 };            // 2 = zit in het model van een ander bouwwerk
export const heeftModel = p => NIEUW.aan && !!MODEL[p.soort];
const krap = KERN.kwal === 'licht' ? .6 : 1, VER = { hut: 26 * krap, afdak: 24 * krap, muur: 24 * krap };
export function maakModellen(groep, g, cam) {
  const er = new Map(), stof = maakModelstof(), schaduwM = new THREE.MeshBasicMaterial({ color: 0x120d08, transparent: true, vertexColors: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2 });
  schaduwM.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.a *= vColor.r;'); };
  const nummer = (p) => { const pl = langs(p.vorm.punten, .9), n = pl.length; return (s, l) => { const i = Math.max(0, Math.min(n - 1, Math.floor(s / .9 + .5))), blok = Math.floor(i / 5) * 5, m = Math.min(5, n - blok); return blok * 3 + l * m + (i - blok); }; };
  function net(p, fijn, R) { const v = p.vorm, zaad = p.id * 31 + 7; let o; if (p.soort === 'muur') { const [ox, oz] = v.punten[0], oy = g(ox, oz), grond = (x, z) => g(ox + x, oz + z) - oy, luw = (() => { const a = v.punten[0], c = v.punten.at(-1), dx = c[0] - a[0], dz = c[1] - a[1]; return (R.vuur.x - ox) * -dz + (R.vuur.z - oz) * dx > 0 ? 1 : -1; })(); o = maakMuur({ grond, zaad, fijn, lijn: v.punten.map(q => [q[0] - ox, q[1] - oz]), deel: nummer(p), luw }); o.plaats = [ox, oy, oz, 0]; }
    else { const oy = g(v.x, v.z), grond = (x, z) => g(...wereld(v, x, z)) - oy; o = (p.soort === 'hut' ? maakHut : maakZeil)({ grond, zaad, fijn }); o.plaats = [v.x, oy, v.z, v.hoek || 0]; }
    const m = o.mesh = new THREE.Mesh(o.geo, stof); m.position.set(...o.plaats.slice(0, 3)); m.rotation.y = o.plaats[3]; m.castShadow = m.receiveShadow = true; m.visible = false; m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); groep.add(m); return o; }
  /* zachte donkere rand op de grond rond de voet: zo staat het bouwwerk in het land en niet erop */
  function voet(p) { if (p.soort === 'afdak') return null; if (p.soort === 'muur') { const P = [], K = [], I = [], pl = langs(p.vorm.punten, .5), D = [-.85, -.45, 0, .45, .85]; pl.forEach(([x, z, a], i) => D.forEach((d, j) => { const e = i === 0 || i === pl.length - 1 ? 0 : [0, .5, .6, .5, 0][j], X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; P.push(X, g(X, Z) + .02, Z); K.push(e, e, e); if (i && j) { const q = i * 5 + j; I.push(q, q - 1, q - 6, q, q - 6, q - 5); } })); return vlek(P, K, I); } const v = p.vorm, P = [], K = [], I = [], oy = 0, n = 40, ring = [[.0, .62], [1, .55], [1.18, .25], [1.42, 0]]; for (const [q, a] of ring) for (let i = 0; i <= n; i++) { const h = i / n * 6.28318, c = Math.cos(h), s = Math.sin(h), e = 1 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** .2, [x, z] = wereld(v, c * e * 2.35 * q, s * e * 2.05 * q); P.push(x, g(x, z) + .025, z); K.push(a, a, a); } for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b + 1, a, b + 1, b); } return vlek(P, K, I); }
  function vlek(P, K, I) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); geo.setIndex(I); const m = new THREE.Mesh(geo, schaduwM); m.renderOrder = 1; groep.add(m); return m; }
  const weg = q => { for (const o of [q.dicht, q.ver]) if (o) { groep.remove(o.mesh); o.geo.dispose(); } if (q.voet) { groep.remove(q.voet); q.voet.geometry.dispose(); } };
  const T = { er,
    vooraf(groep_) { const net = (...namen) => { const geo = new THREE.BufferGeometry(); for (const n of namen) geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array(9), 3)); return geo; }; const m = new THREE.Mesh(net('position', 'normal', 'color'), stof); m.castShadow = m.receiveShadow = true; groep_.add(m, new THREE.Mesh(net('position', 'color'), schaduwM)); },
    bij(R) { const nog = new Set(); if (NIEUW.aan) for (const p of R.plannen) { if (MODEL[p.soort] !== 1 || !p.gezet.some(Boolean)) continue; nog.add(p.id); const sl = JSON.stringify(p.vorm); let q = er.get(p.id); if (q && q.sl !== sl) { weg(q); q = null; } if (!q) er.set(p.id, q = { sl, p, voet: voet(p) }); q.p = p; const vast = p.soort === 'afdak' ? R.plannen.find(o => o.soort === 'vast' && o.op === p.id && !o.vernield) : null; q.stand = [p.gezet, p.klaar != null && !p.vernield, { vast: vast?.gezet }]; q.nieuw = true; }
      for (const [id, q] of er) if (!nog.has(id)) { weg(q); er.delete(id); } T.kies(R); },
    /* dichtbij of ver: met wat speling, zodat het niet heen en weer springt */
    kies(R) { let anders = false; for (const q of er.values()) { const v = q.p.vorm, [x, z] = v.punten ? v.punten[v.punten.length >> 1] : [v.x, v.z], d = Math.hypot(cam.position.x - x, cam.position.y - g(x, z), cam.position.z - z), was = q.nabij, w = VER[q.p.soort] * (v.punten ? 1.2 : 1); q.nabij = d < w * (was ? 1.12 : 1); const verder = d > (q.verder ? 14 : 16); if (q.nabij === was && verder === q.verder && !q.nieuw) continue; q.verder = q.stand[2].verder = verder; /* wat binnen staat, zie je enkel van dichtbij */ anders = true; q.nieuw = false; const k = q.nabij ? 'dicht' : 'ver', o = q[k] ??= net(q.p, q.nabij ? 1 : .5, R); o.toon(...q.stand); for (const e of [q.dicht, q.ver]) if (e) e.mesh.visible = e === o; } return anders; },
    aantal() { let n = 0; for (const q of er.values()) for (const o of [q.dicht, q.ver]) if (o?.mesh.visible) n += o.geo.drawRange.count / 3; return n; } };
  return T;
}
