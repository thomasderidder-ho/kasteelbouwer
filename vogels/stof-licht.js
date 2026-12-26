/* Vervangt kern/js/stof.js op deze pagina: enkel wat de vogels ervan gebruiken (ruis en wolkenschaduw), zonder het hele eiland te laden. */
import * as THREE from 'three';
export const U = { uTijd: { value: 0 }, uRuis: { value: null }, uZon: { value: new THREE.Vector3(0, 1, 0) }, uWolk: { value: new THREE.Vector4(.5, .5, 0, 0) } };
export const WOLK = 'uniform sampler2D uRuis; uniform float uTijd; float wolk(vec3 p) { return 1.; }';
const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
export function maakRuis() { const n = 256, d = new Uint8Array(n * n * 4), R = [8, 16, 32, 64, 128], w = (m, x, y, s) => { const X = x / n * m, Y = y / n * m, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = (p, q) => h2(p % m + s * 131, q % m + s * 57); return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) { let t = 0, s = 0; for (let k = 0; k < 4; k++) { const g = .5 ** k; t += w(R[Math.min(4, k + (c > 1 ? 1 : 0))], x, y, c * 7 + k) * g; s += g; } d[(y * n + x) * 4 + c] = t / s * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
U.uRuis.value = maakRuis();
