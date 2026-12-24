/* Jaar 1: zichtbare adem als het koud is. Eén tekenopdracht voor iedereen samen; wie verder dan 32 m van de camera staat, telt niet mee. */
import * as THREE from 'three';
import { U } from '../stof.js';
const MAX = 20;
export function maakAdem(groep) {
  const G = new THREE.InstancedBufferGeometry(), a = new Float32Array(MAX * 4), b = new Float32Array(MAX * 3); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); G.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new THREE.InstancedBufferAttribute(a, 4), R = new THREE.InstancedBufferAttribute(b, 3); G.setAttribute('iP', A); G.setAttribute('iR', R); const u = { uKoude: { value: 0 }, uHemel: U.uHemel, uZonK: U.uZonK, uRuis: U.uRuis, uBij: U.uBij };
  /* iP: mond en tijd in de ademhaling (0 tot 1); iR: kijkrichting en of iemand praat */
  const m = new THREE.Mesh(G, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 iP; attribute vec3 iR; varying vec2 vU; varying float vF; void main() { float f = iP.w; vec3 p = iP.xyz + vec3(iR.x, 0., iR.y) * (.1 + .34 * sqrt(f)) + vec3(0., .16 * f * f, 0.); float s = .05 + .17 * sqrt(f); vec4 q = viewMatrix * vec4(p, 1.); q.xy += position.xy * s; gl_Position = projectionMatrix * q; vU = position.xy; vF = f; }',
    fragmentShader: 'varying vec2 vU; varying float vF; uniform float uKoude, uBij; uniform vec3 uHemel, uZonK; uniform sampler2D uRuis; void main() { float n = texture2D(uRuis, vU * .11 + vF * .2).r, a = smoothstep(1., .15, length(vU) + (n - .5) * .7) * smoothstep(0., .12, vF) * (1. - vF) * (1. - vF); gl_FragColor = vec4(uHemel * mix(.36, .62, uBij) + uZonK * mix(.12, .3, uBij), a * .42 * uKoude); }' })); m.frustumCulled = false; m.renderOrder = 8; groep.add(m); let n = 0;
  return { begin(koude) { n = 0; u.uKoude.value = koude; }, van(i, x, y, z, hoek, praat, t, cam) { if (n >= MAX || !u.uKoude.value || Math.hypot(cam.x - x, cam.z - z) > 32) return; const duur = praat ? 1.7 : 3.3 + (i * .37) % .9, f = ((t + i * 1.31) % duur) / duur / .55; if (f >= 1) return; a.set([x, y, z, f], n * 4); b.set([Math.sin(hoek), Math.cos(hoek), 0], n * 3); n++; }, eind() { G.instanceCount = n; m.visible = n > 0; A.needsUpdate = R.needsUpdate = true; } };
}
