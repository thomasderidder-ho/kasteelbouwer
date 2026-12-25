/* Stromend water in een geul: een strook van vakjes die de bodem volgt. Per punt gaat de echte diepte mee, dus de oever klopt vanzelf en waar het steil valt, schuimt het. */
import * as THREE from 'three';
import { maakWaterStof } from '../water.js';
import { geulX, grond, spiegel, klem, zacht, ruis3 } from './plek.js';
const NX = 26, NZ = 104, B = 1.7, Z0 = -5.6, Z1 = 5.9;
export function maakWater() {
  const n = (NX + 1) * (NZ + 1), pos = new Float32Array(n * 3), aW = new Float32Array(n * 4), ix = [], g = new THREE.BufferGeometry(); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, c = a + NX + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
  g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aW', new THREE.BufferAttribute(aW, 4));
  const m = maakWaterStof();
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 2; let was = '';
  return { M, zet(t, st, q, helder, regen) { m.uniforms.uT.value = t; m.uniforms.uSlib.value = 1 - helder; m.uniforms.uRegen.value = regen; const sl = [st.uit.toFixed(3), st.nat.toFixed(2), st.oud, q.toFixed(3)].join(); if (sl === was) return; was = sl; const L = Array.from({ length: NZ + 1 }, (_, j) => spiegel(Z0 + (Z1 - Z0) * j / NZ, st, q)); for (let j = NZ - 1; j >= 0; j--) L[j] = Math.max(L[j], L[j + 1] + .002);   /* water loopt nooit omhoog: waar de bodem een drempel heeft, staat het ervoor stil en loopt het over */ let weg = 0;
      for (let j = 0; j <= NZ; j++) { const z = Z0 + (Z1 - Z0) * j / NZ, dz = (Z1 - Z0) / NZ, v = klem((L[Math.max(0, j - 1)] - L[Math.min(NZ, j + 1)]) / 2 / dz / 1.6); if (j) weg += Math.hypot(dz, L[j] - L[j - 1]); const eind = klem((z - Z0 - .3) / 3) ** .7 * klem((Z1 - z) / 2);
        for (let i = 0; i <= NX; i++) { const k = j * (NX + 1) + i, x = geulX(z) + (i / NX - .5) * 2 * B; pos[k * 3] = x; pos[k * 3 + 1] = L[j]; pos[k * 3 + 2] = z; aW[k * 4] = Math.max(L[j] - grond(x, z, st)[0], -.03) * eind - (.045 + .02 * (1 - Math.min(1, q * 1.5))) * zacht(.12, .95, Math.abs(i / NX - .5) * 2 + .5 * ruis3(x * 1.3, z * .9, 91) + .22 * ruis3(x * 4, z * 2.6, 17)); aW[k * 4 + 1] = v; aW[k * 4 + 2] = weg; aW[k * 4 + 3] = x - geulX(z); } }
      g.attributes.position.needsUpdate = g.attributes.aW.needsUpdate = true; } };
}
