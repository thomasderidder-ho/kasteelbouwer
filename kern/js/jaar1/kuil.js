/* Jaar 1: de waterkuil als deel van het land. Het terrein zelf krijgt een andere vorm: een vlakke bodem, een oever die geleidelijk in de helling overgaat,
   een flauwe inloop aan de kant van het kamp en een lage wal van uitgegraven aarde aan de lage kant. Rond de kuil tekent het land niet;
   een fijn net met dezelfde grondstof komt in de plaats, zodat kleur, sneeuw, schaduw en sporen gewoon doorlopen.
   maakKuil({ KERN, hoogte }) geeft { zet(vorm | null), zak(x, z), straal, M }. vorm = { x, z, r, f, naar }: r = straal van de kuil, f = hoe ver ze gegraven is (0 tot 1), naar = punt waar het pad vandaan komt */
import * as THREE from 'three';
import { KUILGAT } from '../stof.js';
import { h2 } from '../land.js';
import { KUIL, inloop } from '../../../ronde/js/kamp.js';
const zacht = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, meng = (a, b, t) => a + (b - a) * t, dhoek = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const VLAK = KUIL.put + .5, WAL = .34, INLOOP = 1.45, RIJ = 46, STRAAL = 128, BIN = 28;   // rond de put ligt een vlakke strook van een halve meter om op te staan

/* hoe ver de plek op afstand e (0 = midden, 1 = rand) gegraven is als het geheel op f staat: het gat begint klein in het midden en wordt breder én dieper. De wal erbuiten groeit hoop na hoop, niet overal tegelijk */
const diepte = (e, f, a = 0) => e > 1.03 ? Math.min(1, Math.max(0, f * 1.8 - .8 * (.5 + .3 * Math.sin(a * 2 + 1) + .2 * Math.sin(a * 5)))) : zacht(0, 1, f * 3.1 - 2.1 * e * (1 + .05 * Math.sin(a * 3) * (1 - f)));   // zachte lip bovenaan, geen knik
export const kuilBreed = f => Math.min(1, f * 1.45);

export function maakKuil({ KERN, hoogte }) {
  let V = null;
  const g = new THREE.BufferGeometry(), n = (RIJ + 1) * STRAAL, pos = new Float32Array(n * 3), aA = new Float32Array(n * 2), ix = [];
  for (let i = 0; i < RIJ; i++) for (let j = 0; j < STRAAL; j++) { const a = i * STRAAL + j, b = i * STRAAL + (j + 1) % STRAAL; ix.push(a, b, a + STRAAL, b, b + STRAAL, a + STRAAL); }
  g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aA', new THREE.BufferAttribute(aA, 2));   // aA: hoeveel open aarde, hoe nat
  const mat = KERN.grond.mat.clone(), basis = KERN.grond.mat.onBeforeCompile; mat.customProgramCacheKey = () => 'waterkuil'; mat.onBeforeCompile = (sh, ren) => { basis(sh, ren);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aA; varying vec2 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vA;').replace('distance(vW.xz, uGat.xy) < uGat.z || ', '').replace('vec3 g = gk.rgb * gk.rgb;', `vec3 g = gk.rgb * gk.rgb;
      { vec3 r1 = texture2D(uRuis, vW.xz * .16).rgb, r2 = texture2D(uRuis, vW.xz * .9 + vW.y * .3).rgb; float a = smoothstep(.3, .62, vA.x + (r1.r - .5) * .5 + (r2.g - .5) * .3); vec2 fp = vW.xz + vec2(vW.y * .8, -vW.y * .6); vec3 r3 = texture2D(uRuis, mat2(.8, .6, -.6, .8) * fp * .71 + (r1.rg - .5) * .2).rgb, r4 = texture2D(uRuis, mat2(.28, .96, -.96, .28) * fp * 1.93 + (r2.gb - .5) * .12).rgb; float kl = r3.g * .62 + r4.r * .38; vec3 aarde = mix(vec3(.15, .1, .06), vec3(.27, .195, .12), r2.b) * (.66 + .68 * smoothstep(.25, .75, kl)) * mix(vec3(1.), vec3(1.25, 1.2, 1.1), smoothstep(.68, .8, r4.b)) * mix(1., .5, vA.y); g = mix(g, mix(aarde, g, uSneeuw * (1. - vA.y) * .8), a); }`)
      .replace('normal = normalize(mix(normal, dot(fl', 'if (false) normal = normalize(mix(normal, dot(fl').replace('float st = smoothstep(.7, .56, nn.z) * step(-1., vW.y);', 'float st = smoothstep(.7, .56, nn.z) * step(-1., vW.y) * (1. - smoothstep(.1, .5, vA.x));'); };
  const M = new THREE.Mesh(g, mat); M.receiveShadow = true; M.castShadow = false; M.frustumCulled = false; M.visible = false;
  /* rand van de kuil in deze richting: onregelmatig, en verder uitgetrokken waar je binnenkomt */
  const rand = a => V.r * (1 + .07 * Math.sin(3 * a + V.x) + .05 * Math.sin(5 * a + V.z)) * (1 + (INLOOP - 1) * V.ruim * zacht(.95, 0, Math.abs(dhoek(a, V.in))));
  /* de weggegooide aarde: worp naast worp, elke hoop met een eigen top en flank. Waar je binnenkomt ligt er geen */
  function hoop(x, z) { let h = 0; for (const [hx, hz, r, t] of V.hopen) { const d = Math.hypot(x - hx, z - hz) / r; if (d < 1) h = Math.max(h, t * (1 - d) ** 1.15 * (1 + .25 * Math.sin(x * 9 + z * 5) * d)) + Math.min(h, t * (1 - d)) * .25; } return h; }
  function zak(x, z) { if (!V) return 0; const dx = x - V.x, dz = z - V.z, d = Math.hypot(dx, dz); if (d > V.uit) return 0; const a = Math.atan2(dz, dx), R = rand(a), h = hoogte(x, z), q = (d - VLAK) / (R - VLAK);
    let y = meng(V.y0 - KUIL.diep, h, zacht(0, 1, q)); y += hoop(x, z);
    return (y - h) * diepte(d / R, V.f, a); }
  let was = '', vast = '', H = null, D = null, A = null, E = new Float32Array(n); /* enkel dieper of breder: geen nieuwe hoogtes nodig */ function dieper(f) { V.f = f; for (let k = 0; k < n; k++) { let q = diepte(E[k], f, k % STRAAL / STRAAL * Math.PI * 2); if (k < STRAAL * 2) q = (q * (D[k] + .9) - .9 * zacht(.45, 1, f)) / D[k]; /* de put zelf komt als laatste */ pos[k * 3 + 1] = H[k] + D[k] * q; aA[k * 2] = A[k] * Math.min(1, q * 3.5); } g.attributes.position.needsUpdate = g.attributes.aA.needsUpdate = true; g.computeVertexNormals(); }
  function zet(v) { const s = v && v.f > 0 ? [v.x, v.z, v.r, v.f].map(q => q.toFixed(3)).join() : ''; if (s === was) return false; was = s; const s0 = s && [v.x, v.z, v.r].map(q => q.toFixed(2)).join(); if (s && s0 === vast && V) { dieper(v.f); return false; } vast = s0; const f_ = v?.f; if (s) v = { ...v, f: 1 }; M.visible = !!s; if (!s) { V = null; KUILGAT.uGat.value.set(0, 0, 0, 0); return true; }
    const e = 2.5, gx = hoogte(v.x + e, v.z) - hoogte(v.x - e, v.z), gz = hoogte(v.x, v.z + e) - hoogte(v.x, v.z - e); V = { ...v, y0: hoogte(v.x, v.z), laag: Math.atan2(-gz, -gx), in: inloop(v, v.naar), ruim: v.r >= KUIL.rand - .3 ? 1 : .5 };
    V.hopen = V.ruim < 1 ? [] : Array.from({ length: 13 }, (_, i) => { const a = V.laag + (i / 12 - .5) * 2.7, d = rand(a) + .9 + .4 * h2(i, 3), r = .85 + .5 * h2(i, 7); return [V.x + Math.cos(a) * d, V.z + Math.sin(a) * d, r, (.62 + .42 * h2(i, 11)) * zacht(.45, .95, Math.abs(dhoek(a, V.in)))]; }); V.uit = V.r * 1.12 * (1 + (INLOOP - 1) * V.ruim) * 1.12 + 1.5; const B = V.uit + .35; KUILGAT.uGat.value.set(V.x, V.z, B - .45, V.r + .5);
    for (let i = 0; i <= RIJ; i++) for (let j = 0; j < STRAAL; j++) { const a = j / STRAAL * Math.PI * 2, R = rand(a), k = i * STRAAL + j, d = E[k] = i === 0 ? .01 : i === 1 ? KUIL.put * (.84 + .06 * h2(j >> 2, 5)) : i < BIN ? meng(KUIL.put * (1 + .05 * Math.sin(a * 3 + V.x) + .035 * Math.sin(a * 7 + V.z) + .03 * (h2(j, 9) - .5)), R, (i - 2) / (BIN - 4)) : meng(R * 1.045, B, ((i - BIN + 1) / (RIJ - BIN + 1)) ** 1.1), x = V.x + Math.cos(a) * d, z = V.z + Math.sin(a) * d, q = (d - VLAK) / (R - VLAK), bin = Math.abs(dhoek(a, V.in)); E[k] /= R;
      const ruw = q > 0 && q < 1.1 ? (h2(i * 7, j) - .5) * .07 * V.f : hoop(x, z) > .03 ? (h2(i * 7, j) - .5) * .09 * V.f : 0; pos[k * 3] = x; pos[k * 3 + 1] = hoogte(x, z) + zak(x, z) + ruw - (i < 2 ? .9 * V.f : 0) - (i === RIJ ? .12 : 0); pos[k * 3 + 2] = z;
      const pad = zacht(.42, .12, bin) * zacht(1.9, 1.2, q), wal = zacht(.02, .1, hoop(x, z)); aA[k * 2] = Math.max(1 - zacht(.72, 1.08, q), pad * .85, wal) * Math.min(1, V.f * 2); aA[k * 2 + 1] = 1 - zacht(-.1, .55, q); }
    H ??= new Float32Array(n); D ??= new Float32Array(n); A ??= new Float32Array(n); for (let k = 0; k < n; k++) { H[k] = hoogte(pos[k * 3], pos[k * 3 + 2]) - (k >= RIJ * STRAAL ? .12 : 0); D[k] = pos[k * 3 + 1] - H[k]; A[k] = aA[k * 2]; } dieper(f_); return true; }
  return { zet, zak, M, rand: a => V ? rand(a) : KUIL.rand, get V() { return V; } };
}
