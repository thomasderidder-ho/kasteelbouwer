/* Regen op daken en zeilen. Het water volgt de vorm van het dak zelf: elk stukje dak loopt af naar zijn laagste rand, en waar veel water samenkomt (de lage hoek van een zeil, een plooi) druipt het hard,
   langs de zijkanten bijna niet. Na de bui druipt het nog een tijd na. Ligt er sneeuw op, dan schuift er af en toe een brok af en drupt het smeltwater traag. */
import * as THREE from 'three';
import { K as KERN } from '../../kern.js';
import { U } from '../../stof.js';
import { NAT, zacht } from './bouw.js';
const CEL = .14, MAX = 700, LAAG = .1;                       // vakje van het raster (m), hoogste aantal druppelplaatsen in beeld, lager dan dit boven de grond telt niet mee
/* o = het net met zijn punten in eigen richting; g(x, z) = hoogte van de grond in dezelfde richting; straal = halve maat. Geeft [x, y, z, y van de grond, aandeel van het water (1 = het meest)] */
export function randen(P, I, n, g, R0) {
  const N = Math.ceil(2 * R0 / CEL), H = new Float32Array(N * N).fill(-1e9), Z = new Float32Array(N * N).fill(1e9), B = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) B[j * N + i] = g((i + .5) * CEL - R0, (j + .5) * CEL - R0);
  for (const keer of [0, 1]) for (let t = 0; t < n; t += 3) { /* eerst de bovenkant van elk vakje, dan hoe laag het dak daar hangt: van die onderkant vallen de druppels */ const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, dx = Math.max(P[a], P[b], P[c]) - Math.min(P[a], P[b], P[c]), dz = Math.max(P[a + 2], P[b + 2], P[c + 2]) - Math.min(P[a + 2], P[b + 2], P[c + 2]), m = Math.min(24, Math.ceil(Math.max(dx, dz) / (CEL * .7)));
    for (let u = 0; u <= m; u++) for (let w = 0; w <= m - u; w++) { const e = m ? u / m : 0, f = m ? w / m : 0, d = 1 - e - f, x = P[a] * d + P[b] * e + P[c] * f, y = P[a + 1] * d + P[b + 1] * e + P[c + 1] * f, z = P[a + 2] * d + P[b + 2] * e + P[c + 2] * f, i = Math.floor((x + R0) / CEL), j = Math.floor((z + R0) / CEL); if (i < 0 || j < 0 || i >= N || j >= N) continue; const k = j * N + i; if (keer) { if (y > H[k] - .32 && y < Z[k]) Z[k] = y; } else if (y > H[k] && y > B[k] + LAAG) H[k] = y; } }
  /* losse palen, touwen en uitstekende stokken zijn geen dak: een dakvakje heeft minstens vijf buren die ook dak zijn */
  const buur = [-1, 1, -N, N, -N - 1, -N + 1, N - 1, N + 1], dak = new Uint8Array(N * N); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; if (H[k] < -1e8) continue; let q = 0; for (const d of buur) if (H[k + d] > -1e8 && Math.abs(H[k + d] - H[k]) < .5) q++; dak[k] = q > 4 ? 1 : 0; }
  /* van de laagste rand naar boven: elk vakje onthoudt waar zijn water naartoe loopt. Zo raakt een kuil in het dak ook zijn water kwijt, over de laagste kant */
  const naar = new Int32Array(N * N).fill(-2), orde = [], rij = []; const duw = (k, y) => { let i = rij.push([y, k]) - 1; while (i) { const o = (i - 1) >> 1; if (rij[o][0] <= rij[i][0]) break; [rij[o], rij[i]] = [rij[i], rij[o]]; i = o; } }, pak = () => { const a = rij[0], z = rij.pop(); if (rij.length) { rij[0] = z; let i = 0; for (;;) { let k = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < rij.length && rij[c][0] < rij[k][0]) k = c; if (k === i) break; [rij[k], rij[i]] = [rij[i], rij[k]]; i = k; } } return a; };
  for (let k = 0; k < N * N; k++) if (dak[k] && buur.some(d => H[k + d] < H[k] - (dak[k + d] ? .5 : .02))) { naar[k] = -1; duw(k, H[k]); }
  while (rij.length) { const [y, k] = pak(); orde.push(k); for (const d of buur) { const q = k + d; if (dak[q] && naar[q] === -2 && H[q] - H[k] < .5) { naar[q] = k; duw(q, Math.max(y, H[q])); } } }
  const op = new Float32Array(N * N); for (let i = orde.length - 1; i >= 0; i--) { const k = orde[i]; op[k] += 1; if (naar[k] >= 0) op[naar[k]] += op[k]; }
  /* water loopt verder langs de rand: hard naar beneden langs de zijkant van een overstek, tot in de onderste hoek; op een vlakke dakrand trekt het samen op de laagste plek in de buurt */
  const rand = orde.filter(k => naar[k] === -1).sort((a, b) => H[b] - H[a]), isRand = new Uint8Array(N * N); for (const k of rand) isRand[k] = 1;
  for (const k of rand) { let q = -1, laag = H[k] - .004; for (const d of buur) if (isRand[k + d] && H[k + d] < laag) { laag = H[k + d]; q = k + d; } if (q < 0) continue; const f = zacht(.004, .07, H[k] - laag) * .55 + .4; op[q] += op[k] * f; op[k] *= 1 - f; }
  let top = 1; for (const k of rand) top = Math.max(top, op[k]); rand.sort((a, b) => op[b] - op[a]);
  return rand.filter(k => op[k] > 1.2 && H[k] - B[k] > .3).slice(0, 110).map(k => [(k % N + .5) * CEL - R0, Math.min(H[k], Z[k]), ((k / N | 0) + .5) * CEL - R0, B[k], Math.min(1, (op[k] / Math.max(12, top)) ** .62)]);
}
/* één tekenbeurt voor alles: soort 0 = druppel, 1 = spat op de grond, 2 = brok sneeuw */
export function maakDruip(groep) {
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); const A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 12), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 12), 4); geo.setAttribute('aP', A); geo.setAttribute('aQ', C); geo.instanceCount = 0;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTijd: U.uTijd, uZonK: U.uZonK, uHemel: U.uHemel, uNat: { value: 0 }, uSmelt: { value: 0 }, uBrok: { value: 0 } },
    vertexShader: `attribute vec4 aP, aQ; uniform float uTijd, uNat, uSmelt, uBrok; varying vec3 vD; varying vec2 vP;
      /* aP = plaats en hoogte van de rand, w = hoogte van de grond; aQ = fase, sterkte, soort, drempel */
      void main() { float h = max(.1, aP.y - aP.w), val = sqrt(h / 4.9), soort = aQ.z, kracht = max(uNat * aQ.y, uSmelt * .12), per = soort > 1.5 ? 9. + 14. * aQ.x : val + .1 + (soort > .5 ? .1 : 0.) + mix(2.6, .02, clamp(kracht * 1.15, 0., 1.)) * (.6 + .8 * aQ.x);
        float ronde = floor(uTijd / per + aQ.x * 7.), t = fract(uTijd / per + aQ.x * 7.) * per, g = fract(sin(ronde * 12.9 + aQ.x * 78.2) * 43758.5); float nu_ = soort < .5 ? step(val, t) : 0.; g = fract(sin((ronde + nu_) * 12.9 + aQ.x * 78.2) * 43758.5); /* na de val zwelt op de rand al de volgende druppel */ vec3 p = aP.xyz + vec3(g - .5, 0., fract(g * 7.3) - .5) * mix(.13, .025, aQ.y); float zien = step(aQ.w, soort > 1.5 ? uBrok : max(uNat, uSmelt * .3)); vP = position.xy; vec3 zij = normalize(cross(vec3(0., 1., 0.), cameraPosition - p)); float ver = distance(cameraPosition, p);
        if (soort < .5) { float br = max(.0019, ver * .00055), v = 9.8 * t, l = .008 + v * .017; if (nu_ > .5) { float z = (t - val) / max(.001, per - val); br = max(.0032 * z, ver * .0004); l = .009 * z; p.y -= l; } else p.y -= 4.9 * t * t; p += zij * position.x * br; p.y += position.y * l; vD = vec3((.42 + .36 * aQ.y) * min(1., .0019 / br + .4), 0., 0.); }
        else if (soort < 1.5) { float s = (t - val) / .34; zien *= step(0., s) * step(s, 1.); /* een kring die plat op de natte grond uitloopt */ p = vec3(p.x, aP.w + .025, p.z); float r = .012 + .07 * s; p.xz += vec2(position.x, position.y * 2. - 1.) * r; vD = vec3(.5 * (1. - s), 1., 0.); }
        else { p.y -= 4.9 * t * t; zien *= step(t, val); float r = .035 + .05 * g; p += zij * position.x * r; p.y += (position.y - .5) * r * 1.7; vD = vec3(1., 2., 0.); }
        gl_Position = zien > .5 ? projectionMatrix * viewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.); }`,
    fragmentShader: `uniform vec3 uZonK, uHemel; varying vec3 vD; varying vec2 vP; void main() { float a = vD.x; vec3 k = min(uHemel * 1. + uZonK * .2, vec3(.9)); if (vD.y > 1.5) { vec2 q = vec2(vP.x, vP.y * 2. - 1.); float d = length(q) + .18 * sin(atan(q.y, q.x) * 5.); if (d > .85) discard; k = uHemel * .8 + uZonK * .25 * (.6 + .4 * q.y); } else if (vD.y > .5) { float d = abs(length(vec2(vP.x, vP.y * 2. - 1.)) - .8); a *= smoothstep(.2, .03, d); } else a *= 1. - vP.x * vP.x * .6; if (a < .02) discard; gl_FragColor = vec4(k, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 3; groep.add(mesh); let sl = '', nat = 0;
  return { mesh, uniforms: m.uniforms,
    /* L = lijst van [x, y, z, grond, sterkte] in de wereld */
    vul(L, sleutel) { if (sleutel === sl) return; sl = sleutel; let n = 0; const zet = (p, q) => { if (n >= MAX * 3) return; A.array.set(p, n * 4); C.array.set(q, n * 4); n++; }; let zaad = 1; const r = () => (zaad = zaad * 16807 % 2147483647) / 2147483647; for (const [x, y, z, g, s] of L.sort((a, b) => b[4] - a[4]).slice(0, MAX / 2 | 0)) for (let k = 0, m_ = 1 + Math.round(26 * s * s); k < m_; k++) { const f = r(), w = r() * (.75 - .45 * s); zet([x, y - .02, z, g], [f, s, 0, w]); zet([x, y - .02, z, g], [f, s, 1, w]); if (!k && s > .25) zet([x, y, z, g], [r(), s, 2, r()]); } geo.instanceCount = n; A.needsUpdate = C.needsUpdate = true; },
    /* regen van 0 tot 1; wit = hoeveel sneeuw er op de daken ligt; vriest = het sneeuwt nu */
    zet(regen, wit, vriest, dt) { nat = regen > nat ? Math.min(regen, nat + dt * .35) : Math.max(regen, nat - dt * .035); NAT.value = nat; const u = m.uniforms; u.uNat.value = nat; u.uSmelt.value = vriest ? 0 : wit; u.uBrok.value = wit; mesh.visible = geo.instanceCount > 0 && (nat > .01 || wit > .05); return mesh.visible; } };
}
