/* Proef "stil kijken": wie een slaapzeil of een hut even stil houdt, ziet wat de plek doet. Een windvlaag trekt over het gras en regenwater zoekt zijn weg.
   Wie het ziet, staat in ../stilvlaag.js; bij alle anderen gebeurt hier niets en blijft het spel zoals het was.
   Alles volgt uit ronde/js/elementen.js: buigt het gras rond de voorvertoning, dan rekenen de spelregels die plek ook als winderig. Muurtjes en geulen tellen mee.
   Er is geen balk en geen aftelling, en elke blik toont iets: een vlaag trekt altijd voorbij, op een droge plek zakt het water in de grond. */
import * as THREE from 'three';
import { U, WOLK } from '../stof.js';
import { ST, VLAAG as KOP, RAAM, N, SNEL } from '../stilvlaag.js';
import { polBeeld, polVorm } from '../fijngrond.js';
import { h2 } from '../land.js';
import { WIND, GRENS, wind, nat, hoger, inWind, inWater } from '../../../ronde/js/elementen.js';
export const WACHT = 2; // zo lang moet de voorvertoning stil liggen
const STAPJE = RAAM * 2 / (N - 1), POL = 1500, BLAD = 30, DROP = 110, LIJNEN = 12, PUNTEN = 44;
const klem = (v, a, b) => Math.min(b, Math.max(a, v)), zacht = (a, b, v) => { const q = klem((v - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
/* per seizoen de voet en de top van een pol */
const GRAS = [['#66783a', '#aebf6c'], ['#66783a', '#b6c06a'], ['#807a42', '#c8ba78'], ['#7a7344', '#bbad70'], ['#74704a', '#aea26e'], ['#6a7142', '#a6aa6a']];
const VLAAG = `${KOP} uniform float stNat, stVer; uniform sampler2D uRuis;`;
const RAND = `float rond(vec2 p) { return 1. - smoothstep(${(RAAM * .72).toFixed(2)}, ${(RAAM * .98).toFixed(2)}, distance(p, stC.xz)); }`;

export function maakStilkijk({ groep, g, schim }) {
  const data = new Uint16Array(N * N * 4), half = THREE.DataUtils.toHalfFloat, tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter;
  ST.stNaar.value.set(-WIND[0], -WIND[1]); const stNat = { value: -9 }, stVer = { value: 0 } /* 0 = de camera is dichtbij, 1 = op 45 m: dan worden de tekens groter, zodat ze leesbaar blijven */, stC = ST.stC; ST.stPlek.value = tex; const u = { ...ST, stNat, stVer, uRuis: U.uRuis, uTijd: U.uTijd };
  const doos = new THREE.Group(); doos.name = 'stilkijk'; doos.visible = false; groep.add(doos);
  const erbij = (geo, mat, orde) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = orde; doos.add(m); return m; }, dun = o => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, ...o });

  // ---- het land: de glans van de vlaag en natte grond ----
  const vlak = new THREE.PlaneGeometry(RAAM * 2, RAAM * 2, 60, 60).rotateX(-Math.PI / 2);
  erbij(vlak, dun({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: `${VLAAG} varying vec2 vP; void main() { vP = position.xz + stC.xz; gl_Position = projectionMatrix * viewMatrix * vec4(vP.x, stplek(vP).b + stC.y + .07, vP.y, 1.); }`,
    fragmentShader: `${VLAAG} ${RAND} varying vec2 vP; void main() { vec4 q = stplek(vP); vec2 l = vec2(dot(vP, stNaar), dot(vP, vec2(-stNaar.y, stNaar.x))); float streep = texture2D(uRuis, vec2(l.x * .05 - stT * .16, l.y * .21)).g, r = rond(vP) * stAan;
      float licht = stvlaag(vP) * q.r * smoothstep(.25, .7, streep) * (.26 + .22 * stVer), vocht = q.g * smoothstep(0., 2.2, stNat) * (.75 + .5 * (texture2D(uRuis, vP * .13).r - .5)) * .5; float a = clamp(licht + vocht * (1. - licht), 0., .75) * r; if (a < .004) discard;
      gl_FragColor = vec4(mix(vec3(.05, .075, .085), vec3(.6, .66, .34), licht / max(licht + vocht, .001)), a); }` }), 3);

  // ---- pollen die meebuigen ----
  const { P, T, UV } = polVorm(2), pg = new THREE.InstancedBufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pg.setAttribute('top', new THREE.Float32BufferAttribute(T, 1)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  const iP = new THREE.InstancedBufferAttribute(new Float32Array(POL * 4), 4); pg.setAttribute('iP', iP); const uV = { value: new THREE.Color() }, uK = { value: new THREE.Color() };
  let pol = null; const maakPol = () => { if (pol) return; pg.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, u, { uV, uK, tPol: { value: polBeeld() } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VLAAG} uniform float uTijd; attribute vec4 iP; attribute float top; varying vec2 vU; varying vec3 vI, vW;`).replace('#include <begin_vertex>', `float d = distance(iP.xz, stC.xz), c = cos(iP.w * 61.), s = sin(iP.w * 61.), h = (.26 + .3 * fract(iP.w * 7.)) * smoothstep(0., .6, stAan * 1.6 - d * .06) * (1. + .5 * stVer), b = stbuig(iP.xz) + .07 * sin(uTijd * 1.4 + iP.x * .3 + iP.z * .2);
      vec3 transformed = vec3(position.x * c - position.z * s, 0., position.x * s + position.z * c) * min(.85, h * 2.) * (1. + .5 * stVer); float hoek = b * top * 1.25; transformed.y = h * top * cos(hoek); transformed.xz += stNaar * h * top * sin(hoek); vU = uv; vI = vec3(top, fract(iP.w * 13.), max(0., b)); transformed += iP.xyz; vW = transformed;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tPol; uniform vec3 uV, uK; varying vec2 vU; varying vec3 vI, vW; ${WOLK}`).replace('#include <color_fragment>', 'vec4 po = texture2D(tPol, vU); if (po.a < .3) discard; po.rgb /= po.a; diffuseColor.rgb = mix(uV, uK, smoothstep(.05, .9, vI.x) * (.55 + .45 * vI.z)) * (.75 + .4 * vI.y) * (.5 + .7 * po.r);')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(mat3(viewMatrix) * vec3(0., 1., 0.)), nonPerturbedNormal = normal;').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= wolk(vW);'); }; pol = erbij(pg, mat, 0); pol.receiveShadow = true; };

  // ---- blaadjes op de wind ----
  const bg = new THREE.InstancedBufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, .45, 0, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, -.45, 0], 3)); bg.setAttribute('iB', new THREE.InstancedBufferAttribute(Float32Array.from({ length: BLAD * 4 }, (_, k) => h2(k, 77)), 4)); bg.instanceCount = BLAD;
  erbij(bg, dun({ vertexShader: `${VLAAG} attribute vec4 iB; varying float vA; void main() { float s = stT * ${SNEL.toFixed(1)} - ${(RAAM + 3).toFixed(1)} - iB.y * 22.; vec2 p = stC.xz + stNaar * s + vec2(-stNaar.y, stNaar.x) * ((iB.x - .5) * ${(RAAM * 1.7).toFixed(1)} + sin(s * .5 + iB.z * 9.) * .8); vec4 q = stplek(p); float a = stT * 9. * (.6 + iB.z) + iB.w * 9., m = .17 * (1. + .9 * stVer) * smoothstep(.15, .55, q.r) * step(abs(s), ${(RAAM - 1).toFixed(1)}) * stWaait;
      vA = stAan * step(.001, m); vec3 o = vec3(position.x * cos(a), position.x * sin(a) * .7 + position.y, position.y * cos(a * 1.3) + position.x * sin(a * .7) * .5) * m; gl_Position = projectionMatrix * viewMatrix * vec4(p.x + o.x, q.b + stC.y + .5 + .5 * iB.w + .35 * sin(s * .8 + iB.x * 20.) + o.y, p.y + o.z, 1.); }`, fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(.8, .62, .22, vA * .95); }' }), 7);

  // ---- een korte bui ----
  const dg = new THREE.BufferGeometry(); { const p = [], z = []; for (let i = 0; i < DROP; i++) for (const e of [0, 1]) { p.push((h2(i, 5) - .5) * RAAM * 1.6, e, (h2(i, 6) - .5) * RAAM * 1.6); z.push(h2(i, 7)); } dg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); dg.setAttribute('z', new THREE.Float32BufferAttribute(z, 1)); }
  const bui = new THREE.LineSegments(dg, dun({ vertexShader: `${VLAAG} attribute float z; varying float vA; void main() { vec2 p = position.xz + stC.xz; float f = fract(stNat * 1.5 + z), y = (1. - f) * 8. + position.y * .75; p += stNaar * .12 * y; vA = stAan * smoothstep(-.2, .3, stNat) * (1. - smoothstep(2.4, 3.2, stNat)) * (.3 + .3 * stVer); gl_Position = projectionMatrix * viewMatrix * vec4(p.x, stplek(position.xz + stC.xz).b + stC.y + y, p.y, 1.); }`, fragmentShader: 'varying float vA; void main() { if (vA < .01) discard; gl_FragColor = vec4(.8, .88, .95, vA); }' })); bui.frustumCulled = false; bui.renderOrder = 8; doos.add(bui);

  // ---- beekjes: linten die bergaf lopen. l = meters vanaf het begin, k = hoeveel water er loopt ----
  const wg = new THREE.BufferGeometry(), wP = new THREE.BufferAttribute(new Float32Array(LIJNEN * PUNTEN * 6), 3), wL = new THREE.BufferAttribute(new Float32Array(LIJNEN * PUNTEN * 6), 3), wO = new THREE.BufferAttribute(new Float32Array(LIJNEN * PUNTEN * 4), 2); wg.setAttribute('position', wP); wg.setAttribute('no', wO); wg.setAttribute('lk', wL);
  { const ix = []; for (let i = 0; i < LIJNEN; i++) for (let k = 0; k < PUNTEN - 1; k++) { const a = (i * PUNTEN + k) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } wg.setIndex(ix); }
  erbij(wg, dun({ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute vec3 lk; attribute vec2 no; uniform float stVer; varying vec3 vL; varying vec2 vP; void main() { vL = lk; vec3 p = position + vec3(no.x * .75, .3, no.y * .75) * stVer; vP = p.xz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
    fragmentShader: `${VLAAG} ${RAND} varying vec3 vL; varying vec2 vP; void main() { float t = stNat - .4, kop = t * 4.2 - vL.x, a = smoothstep(0., .5, kop) * vL.y * (1. - pow(abs(vL.z), 3.)) * stAan * rond(vP); if (a < .01) discard; float r = texture2D(uRuis, vec2(vL.x * .22 - t * .55, vL.z * .16 + .3)).g, glans = smoothstep(.5, .72, r) + .8 * exp(-kop * kop * 3.);
      gl_FragColor = vec4(mix(mix(vec3(.11, .2, .26), vec3(.13, .25, .32), stVer), vec3(.34, .47, .53), clamp(glans, 0., 1.) * .6), a * .8); }` }), 4);

  /* het zeil van de voorvertoning klappert mee: hoe hoger boven de grond, hoe meer */
  const sm = schim.van('paal').material; sm.onBeforeCompile = sh => { Object.assign(sh.uniforms, u, { uKlap }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uKlap, uTijd; uniform vec4 stC; uniform vec2 stNaar;').replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.);
#ifdef USE_INSTANCING
mvPosition = instanceMatrix * mvPosition;
#endif
{ float k = uKlap * clamp(mvPosition.y - stC.y - .25, 0., 2.); mvPosition.xz += stNaar * k * (.22 + .2 * sin(uTijd * 13. + mvPosition.x * 2.1 + mvPosition.z * 1.7)); mvPosition.y += k * .12 * sin(uTijd * 17. + mvPosition.x * 3.); }
mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`); }; const uKlap = { value: 0 }; sm.needsUpdate = true;

  /* langs de helling naar beneden (richting 1) of naar boven (-1) */
  const loop = (x, z, m, kant) => { const L = [[x, z]]; const x0 = x, z0 = z; let vx = 0, vz = 0; for (let k = 0; k < m; k++) { const [a, b] = hoger(x, z); vx = vx * .55 - a * kant; vz = vz * .55 - b * kant; const l = Math.hypot(vx, vz); if (l < .12) break; const kr = kant > 0 ? .5 * Math.sin(k * .55 + x0 * 3) + .3 * Math.sin(k * 1.27 + z0) : 0 /* water slingert om polletjes en stenen heen */, nx = x + (vx / l - vz / l * kr) * .55, nz = z + (vz / l + vx / l * kr) * .55; if (kant > 0 && g(nx, nz) > g(x, z) + .03) break; L.push([x = nx, z = nz]); if (g(x, z) < .15) break; } return L; };
  function beekjes(R, c, hierNat) {
    const start = [], [hx, hz] = hoger(c.x, c.z), nt = (x, z) => { const n = nat(x, z); return zacht(GRENS.nat - .9, GRENS.nat + .15, n) * (n > GRENS.nat && !inWater(R, x, z) ? 0 : 1); };
    if (hierNat) for (const o of [0, -.9, 1]) { const L = loop(c.x - hz * o, c.z + hx * o, 15, -1); start.push(L.at(-1)); } else for (const o of [-4.5, 0, 4.5]) start.push([c.x + hx * 9 - hz * o, c.z + hz * 9 + hx * o]);
    /* wat er in het raam nog nat is: begin bovenaan, en hou de beekjes uit elkaar */
    const K = []; for (let j = 1; j < N - 1; j += 2) for (let i = 1; i < N - 1; i += 2) { const x = c.x - RAAM + i * STAPJE, z = c.z - RAAM + j * STAPJE; if (Math.hypot(x - c.x, z - c.z) < RAAM * .85 && nt(x, z) > .6) K.push([x, z, g(x, z)]); } K.sort((a, b) => b[2] - a[2]);
    for (const [x, z] of K) if (start.length < LIJNEN && start.every(s => Math.hypot(s[0] - x, s[1] - z) > 4.3)) start.push([x + h2(x | 0, 8) * 1.4 - .7, z + h2(z | 0, 9) * 1.4 - .7]);
    const al = []; wP.array.fill(0); wL.array.fill(0);
    start.forEach(([sx, sz], i) => { let L = loop(sx, sz, PUNTEN - 1, 1); const samen = L.findIndex(([x, z], k) => k > 3 && al.some(q => Math.hypot(q[0] - x, q[1] - z) < .4)); if (samen > 0) L = L.slice(0, samen + 1); if (L.length < 5) return; al.push(...L); let vol = .85, l = i * .35;
      for (let k = 0; k < PUNTEN; k++) { const m = Math.min(k, L.length - 1), [x, z] = L[m], [ax, az] = L[Math.max(0, m - 1)], [bx, bz] = L[Math.min(L.length - 1, m + 1)], d = Math.hypot(bx - ax, bz - az) || 1, n = nt(x, z); if (k && k < L.length) l += .55; vol = klem(vol + (n > .55 ? .12 : -.085), 0, 1); // op droge grond zakt het water weg
        const br = (.13 + .3 * n) * (.6 + .8 * h2(i * 50 + (k >> 1), 3)) * (.35 + .65 * Math.min(1, m / 5, (L.length - 1 - m) / 5)), eind = Math.min(1, m / 5, (L.length - 1 - m) / 5), nx = -(bz - az) / d * br, nz = (bx - ax) / d * br, q = (i * PUNTEN + k) * 2; for (const [e, s] of [[0, 1], [1, -1]]) { const px = x + nx * s, pz = z + nz * s; wP.setXYZ(q + e, px, Math.max(g(px, pz), g(x, z) - .05) + .1, pz); wL.setXYZ(q + e, l, vol * eind, s); wO.setXY(q + e, nx * s, nz * s); } } });
    wP.needsUpdate = wL.needsUpdate = wO.needsUpdate = true;
  }
  let S = null; const pt = (R, c, soort) => { // één keer per blik: de plek opmeten
    const y0 = g(c.x, c.z); stC.value.set(c.x, y0, c.z, 0); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = c.x - RAAM + i * STAPJE, z = c.z - RAAM + j * STAPJE, k = (j * N + i) * 4, w = wind(x, z), n = nat(x, z);
      data[k] = half(w > GRENS.wind && !inWind(R, x, z) ? .12 : zacht(GRENS.wind - .22, GRENS.wind + .12, w)); data[k + 1] = half(n > GRENS.nat && !inWater(R, x, z) ? 0 : zacht(GRENS.nat - .7, GRENS.nat + .3, n)); data[k + 2] = half(Math.max(-1, g(x, z)) - y0); data[k + 3] = half(1); }
    tex.needsUpdate = true; beekjes(R, c, inWater(R, c.x, c.z)); maakPol(); const [a, b] = GRAS[R.sz] ?? GRAS[0]; uV.value.set(a); uK.value.set(b); let n = 0;
    for (let i = 0; i < 4000 && n < POL; i++) { const r = Math.sqrt(h2(i, 21)) * RAAM * .92, a = h2(i, 22) * 6.283, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (r < 2 || g(x, z) < .6 || Math.hypot(g(x + .8, z) - g(x - .8, z), g(x, z + .8) - g(x, z - .8)) > .55 /* rots */ || Math.hypot(x - R.vuur.x, z - R.vuur.z) < 3.5 || R.plannen.some(p => !p.vernield && p.vorm?.x != null && Math.hypot(p.vorm.x - x, p.vorm.z - z) < 2.6)) continue; iP.setXYZW(n++, x, g(x, z) - .02, z, h2(i, 23)); } pg.instanceCount = n; iP.needsUpdate = true;
    S.wind = soort === 'afdak' && inWind(R, c.x, c.z); S.nat = inWater(R, c.x, c.z);
  };
  /* o = { R, soort, x, z } zolang de voorvertoning ligt waar het kan, anders null. Geeft terug wat er tot nu toe te zien was: { T, wind, nat } in seconden sinds het begin van de blik */
  let stil = 0, oud = null, aan = 0;
  return { get T() { return S ? S.T : -1; }, stap(o, dt, ver) { stVer.value = klem((ver - 15) / 30, 0, 1.4);
    const zelfde = o && oud && o.soort === oud.soort && Math.hypot(o.x - oud.x, o.z - oud.z) < .25; if (!zelfde) { stil = 0; S = null; oud = o && { ...o }; } else stil += dt;
    if (o && !S && stil >= WACHT) { S = { T: 0, soort: o.soort }; ST.stT.value = -1; aan = 0; pt(o.R, o, o.soort); }
    if (S) { S.T += dt; const bij = S.soort === 'afdak', ronde = bij ? 11 : 8.5, t = S.T % ronde; ST.stT.value = t; ST.stWaait.value = bij ? 1 : .22 /* een hut heeft geen last van de wind: het gras beweegt enkel zacht */; stNat.value = S.T - (bij ? 1.4 : .1); /* de vlaag keert rustig terug, de bui valt één keer en het water blijft lopen */ }
    aan = klem(aan + (S ? dt * 1.5 : -dt * 5), 0, 1); ST.stAan.value = aan; doos.visible = aan > 0; { const v = ST.stT.value * SNEL - RAAM - 2, q = b => Math.exp(-(((v + b) / 5) ** 2)); uKlap.value = S?.wind ? aan * (1 + .5 * stVer.value) * Math.min(1, q(-1) + .8 * q(-15) + .6 * q(-27)) : 0; }
    return S && { T: S.T, wind: S.wind, nat: S.nat, zagWind: S.soort !== 'afdak' || S.T > 2, zagNat: S.T > (S.soort === 'afdak' ? 4.4 : 3) };
  } };
}
