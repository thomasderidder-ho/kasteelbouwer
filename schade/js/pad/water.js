/* Stromend water in een geul: een strook van vakjes die de bodem volgt. Per punt gaat de echte diepte mee, dus de oever klopt vanzelf en waar het steil valt, schuimt het. */
import * as THREE from 'three';
import { U } from '../../../kern/js/stof.js';
import { NATTE, WEERKAATS } from '../grondlap.js';
import { geulX, grond, spiegel, klem, zacht, ruis3 } from './plek.js';
const NX = 26, NZ = 104, B = 1.7, Z0 = -5.6, Z1 = 5.9;
export function maakWater() {
  const n = (NX + 1) * (NZ + 1), pos = new Float32Array(n * 3), aW = new Float32Array(n * 3), ix = [], g = new THREE.BufferGeometry(); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, c = a + NX + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
  g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aW', new THREE.BufferAttribute(aW, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...NATTE, uRuis: U.uRuis, uT: { value: 0 }, uHelder: { value: 0 }, uDag: { value: 1 } },
    vertexShader: 'attribute vec3 aW; varying vec3 vA, vP, vW; void main() { vA = aW; vP = position; vec4 q = modelMatrix * vec4(position, 1.); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `varying vec3 vA, vP, vW; uniform sampler2D uRuis; uniform vec3 uLuchtk; uniform float uT, uHelder, uDag, uNatte; ${WEERKAATS}
      /* twee lagen strepen die met het water meelopen en elkaar afwisselen, zodat ze nooit uitrekken */
      vec2 streep(float f) { float a = fract(f), v = mix(1.1, 2.4, vA.y); vec2 p = vec2(vP.x * .55, vA.z * .16 - a * v * .16) + floor(f) * vec2(.37, .61); vec3 r = texture2D(uRuis, p).rgb, q = texture2D(uRuis, p * vec2(2.6, 2.1) + .3).rgb; return vec2(r.g * .55 + q.g * .45, q.b); }
      void main() { if (vA.x < .002) discard; float d = vA.x, f = uT * .9, w = abs(fract(f) * 2. - 1.); vec2 s = mix(streep(f), streep(f + .5), w); float val = smoothstep(.22, .75, vA.y);
        vec3 dx = dFdx(vW), dy = dFdy(vW), n = normalize(cross(dx, dy)); n *= sign(n.y); n = normalize(n + vec3((s.x - .5) * 1.1, 0., (s.y - .5) * 1.1) * mix(.5, 1., val)); vec3 k = normalize(cameraPosition - vW);
        float fr = .05 + mix(.1, .26, uHelder) * smoothstep(.45, .75, s.x) + .9 * pow(1. - clamp(dot(n, k), 0., 1.), 3.), troebel = 1. - uHelder;
        vec3 bruin = mix(vec3(.075, .048, .028), vec3(.15, .1, .06), s.x), c = mix(vec3(.03, .042, .036), bruin, troebel);
        float schuim = smoothstep(.62 - .27 * val, .84 - .14 * val, s.x * .7 + s.y * .3 + .18 * (1. - smoothstep(.0, .035, d))) * mix(.16, .72, val);
        c = mix(c, weerkaats(normalize(n * vec3(1., 2.2, 1.)), k), clamp(fr * 1.15, 0., 1.) * mix(.9, .45, val)); c = mix(c, mix(vec3(.44, .37, .28), vec3(.52, .54, .52), uHelder), schuim);
        float a = smoothstep(0., mix(.075, .03, smoothstep(.02, .1, vA.y)), d) * mix(mix(mix(.62, .3, uHelder), .93, smoothstep(.01, .12, d)), 1., schuim) * mix(1., .72 + .28 * fr, uHelder);
        gl_FragColor = vec4(c * uDag, a);
        #include <colorspace_fragment>
      }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 2; let was = '';
  return { M, zet(t, st, q, helder) { m.uniforms.uT.value = t; m.uniforms.uHelder.value = helder; const sl = [st.uit.toFixed(3), st.nat.toFixed(2), st.oud, q.toFixed(3)].join(); if (sl === was) return; was = sl; const L = Array.from({ length: NZ + 1 }, (_, j) => spiegel(Z0 + (Z1 - Z0) * j / NZ, st, q)); for (let j = NZ - 1; j >= 0; j--) L[j] = Math.max(L[j], L[j + 1] + .002);   /* water loopt nooit omhoog: waar de bodem een drempel heeft, staat het ervoor stil en loopt het over */ let weg = 0;
      for (let j = 0; j <= NZ; j++) { const z = Z0 + (Z1 - Z0) * j / NZ, dz = (Z1 - Z0) / NZ, v = klem((L[Math.max(0, j - 1)] - L[Math.min(NZ, j + 1)]) / 2 / dz / 1.6); if (j) weg += Math.hypot(dz, L[j] - L[j - 1]); const eind = klem((z - Z0 - .3) / 3) ** .7 * klem((Z1 - z) / 2);
        for (let i = 0; i <= NX; i++) { const k = j * (NX + 1) + i, x = geulX(z) + (i / NX - .5) * 2 * B; pos[k * 3] = x; pos[k * 3 + 1] = L[j]; pos[k * 3 + 2] = z; aW[k * 3] = Math.max(L[j] - grond(x, z, st)[0], -.03) * eind - (.045 + .02 * (1 - Math.min(1, q * 1.5))) * zacht(.12, .95, Math.abs(i / NX - .5) * 2 + .5 * ruis3(x * 1.3, z * .9, 91) + .22 * ruis3(x * 4, z * 2.6, 17)); aW[k * 3 + 1] = v; aW[k * 3 + 2] = weg; } }
      g.attributes.position.needsUpdate = g.attributes.aW.needsUpdate = true; } };
}
