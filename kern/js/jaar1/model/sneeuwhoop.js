/* Sneeuw die zich ophoopt (Thomas, 25-12): tegen een rand, in een kuil, aan de voet van planten. Een los net dat onder de grond zit en omhoog komt naarmate er meer sneeuw ligt.
   rooster(nu, nv, f): f(u, v) = [x, y van de grond, z, hoogste dikte van de sneeuw hier]. Waar de dikte 0 is, blijft het net onder de grond en zie je de grond zelf. */
import * as THREE from 'three';
import { U } from '../../stof.js';
import { G } from '../../seizoen.js';
let STOF = null;
const stof = () => { if (STOF) return STOF; STOF = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }); STOF.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, { uLijn: G.uLijn });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; uniform float uLijn; varying vec3 vW; varying float vS;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { float s = smoothstep(uLijn - 6., uLijn + 5., (modelMatrix * vec4(position, 1.)).y); vS = s; transformed.y += aS * s - .035 * (1. - min(1., aS * 12.)) - .2 * step(s, .02); vW = (modelMatrix * vec4(transformed, 1.)).xyz; }`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vS; uniform sampler2D uRuis;').replace('#include <color_fragment>', `if (vS < .02) discard;
    { float a = texture2D(uRuis, vW.xz * .37).r, b = texture2D(uRuis, vW.xz * 2.3 + .4).g; diffuseColor.rgb = vec3(.8, .82, .84) * (.9 + .12 * a + .08 * b); }`)
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal); /* altijd de bovenkant */').replace('#include <normal_fragment_maps>', '{ float a = texture2D(uRuis, vW.xz * 1.3).r, b = texture2D(uRuis, vW.xz * 1.3 + vec2(.02, 0.)).r, c = texture2D(uRuis, vW.xz * 1.3 + vec2(0., .02)).r; normal = normalize(normal + (viewMatrix * vec4(a - b, 0., a - c, 0.)).xyz * 1.6); }'); };
  STOF.customProgramCacheKey = () => 'sneeuwhoop'; return STOF; };
export function rooster(nu, nv, f) { const P = [], S = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z, s] = f(i / nu, j / nv); P.push(x, y, z); S.push(s); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  /* de normaal volgt het bolle oppervlak zoals het er bij volle sneeuw ligt */ const geo = new THREE.BufferGeometry(), y0 = P.slice(); for (let i = 0; i < S.length; i++) P[i * 3 + 1] += S[i]; geo.setIndex(I); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals(); const N = geo.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); geo.setAttribute('position', new THREE.Float32BufferAttribute(y0, 3)); geo.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1));
  return { geo, stof: stof(), toon() {}, driehoeken: I.length / 3 }; }
