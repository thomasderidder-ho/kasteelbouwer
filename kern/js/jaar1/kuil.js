/* Jaar 1: de waterkuil als deel van het land. Het terrein zelf krijgt een andere vorm: een vlakke bodem, een oever die geleidelijk in de helling overgaat,
   een flauwe inloop aan de kant van het kamp en een lage wal van uitgegraven aarde aan de lage kant. Rond de kuil tekent het land niet;
   een fijn net met dezelfde grondstof komt in de plaats, zodat kleur, sneeuw, schaduw en sporen gewoon doorlopen.
   maakKuil({ KERN, hoogte }) geeft { zet(vorm | null), zak(x, z), straal, M }. vorm = { x, z, r, f, naar }: r = straal van de kuil, f = hoe ver ze gegraven is (0 tot 1), naar = punt waar het pad vandaan komt */
import * as THREE from 'three';
import { KUILGAT } from '../stof.js';
import { h2 } from '../land.js';
import { KUIL, inloop } from '../../../ronde/js/kamp.js';
const zacht = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, meng = (a, b, t) => a + (b - a) * t, dhoek = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const VLAK = KUIL.put + .5, WAL = .34, INLOOP = 1.45, RIJ = 34, STRAAL = 72;   // rond de put ligt een vlakke strook van een halve meter om op te staan

export function maakKuil({ KERN, hoogte }) {
  let V = null;
  const g = new THREE.BufferGeometry(), n = (RIJ + 1) * STRAAL, pos = new Float32Array(n * 3), aA = new Float32Array(n * 2), ix = [];
  for (let i = 0; i < RIJ; i++) for (let j = 0; j < STRAAL; j++) { const a = i * STRAAL + j, b = i * STRAAL + (j + 1) % STRAAL; ix.push(a, b, a + STRAAL, b, b + STRAAL, a + STRAAL); }
  g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aA', new THREE.BufferAttribute(aA, 2));   // aA: hoeveel open aarde, hoe nat
  const mat = KERN.grond.mat.clone(), basis = KERN.grond.mat.onBeforeCompile; mat.customProgramCacheKey = () => 'waterkuil'; mat.onBeforeCompile = (sh, ren) => { basis(sh, ren);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aA; varying vec2 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vA;').replace('distance(vW.xz, uGat.xy) < uGat.z || ', '').replace('vec3 g = gk.rgb * gk.rgb;', `vec3 g = gk.rgb * gk.rgb;
      { vec3 r1 = texture2D(uRuis, vW.xz * .16).rgb, r2 = texture2D(uRuis, vW.xz * .9 + vW.y * .3).rgb; float a = smoothstep(.3, .62, vA.x + (r1.r - .5) * .5 + (r2.g - .5) * .3); vec3 aarde = mix(vec3(.17, .115, .07), vec3(.26, .19, .115), r2.b) * mix(1., .5, vA.y); g = mix(g, mix(aarde, g, uSneeuw * (1. - vA.y) * .8), a); }`)
      .replace('normal = normalize(mix(normal, dot(fl', 'if (false) normal = normalize(mix(normal, dot(fl').replace('float st = smoothstep(.7, .56, nn.z) * step(-1., vW.y);', 'float st = smoothstep(.7, .56, nn.z) * step(-1., vW.y) * (1. - smoothstep(.1, .5, vA.x));'); };
  const M = new THREE.Mesh(g, mat); M.receiveShadow = true; M.castShadow = false; M.frustumCulled = false; M.visible = false;
  /* rand van de kuil in deze richting: onregelmatig, en verder uitgetrokken waar je binnenkomt */
  const rand = a => V.r * (1 + .07 * Math.sin(3 * a + V.x) + .05 * Math.sin(5 * a + V.z)) * (1 + (INLOOP - 1) * V.ruim * zacht(.95, 0, Math.abs(dhoek(a, V.in))));
  function zak(x, z) { if (!V) return 0; const dx = x - V.x, dz = z - V.z, d = Math.hypot(dx, dz); if (d > V.uit) return 0; const a = Math.atan2(dz, dx), R = rand(a), h = hoogte(x, z), q = (d - VLAK) / (R - VLAK);
    let y = meng(V.y0 - KUIL.diep, h, zacht(0, 1, q)); { const k = zacht(1.15, .35, Math.abs(dhoek(a, V.laag))) * (1 - zacht(.9, .4, Math.abs(dhoek(a, V.in)))); y += WAL * k * zacht(.72, 1.02, q) * (1 - zacht(1.05, 1.5, q)) * (.8 + .2 * Math.sin(a * 9)); }
    return (y - h) * V.f; }
  let was = '';
  function zet(v) { const s = v && v.f > 0 ? [v.x, v.z, v.r, v.f].map(q => q.toFixed(2)).join() : ''; if (s === was) return false; was = s; M.visible = !!s; if (!s) { V = null; KUILGAT.uGat.value.set(0, 0, 0, 0); return true; }
    const e = 2.5, gx = hoogte(v.x + e, v.z) - hoogte(v.x - e, v.z), gz = hoogte(v.x, v.z + e) - hoogte(v.x, v.z - e); V = { ...v, y0: hoogte(v.x, v.z), laag: Math.atan2(-gz, -gx), in: inloop(v, v.naar), ruim: v.r >= KUIL.rand - .3 ? 1 : .5 };
    V.uit = V.r * 1.12 * (1 + (INLOOP - 1) * V.ruim) * 1.12 + 1.2; const B = V.uit + .35; KUILGAT.uGat.value.set(V.x, V.z, B - .45, V.r + .5);
    for (let i = 0; i <= RIJ; i++) for (let j = 0; j < STRAAL; j++) { const a = j / STRAAL * Math.PI * 2, R = rand(a), k = i * STRAAL + j, d = i === 0 ? .01 : i === 1 ? KUIL.put * .97 : i < 26 ? meng(KUIL.put, R, (i - 2) / 22) : meng(R * 1.045, B, ((i - 25) / (RIJ - 25)) ** 1.2), x = V.x + Math.cos(a) * d, z = V.z + Math.sin(a) * d, q = (d - VLAK) / (R - VLAK), bin = Math.abs(dhoek(a, V.in));
      const ruw = q > 0 && q < 1.1 ? (h2(i * 7, j) - .5) * .07 * V.f : 0; pos[k * 3] = x; pos[k * 3 + 1] = hoogte(x, z) + zak(x, z) + ruw - (i < 2 ? .9 * V.f : 0) - (i === RIJ ? .12 : 0); pos[k * 3 + 2] = z;
      const pad = zacht(.42, .12, bin) * zacht(1.9, 1.2, q), wal = zacht(1.1, .4, Math.abs(dhoek(a, V.laag))) * zacht(1.55, 1.1, q); aA[k * 2] = Math.max(1 - zacht(.72, 1.08, q), pad * .85, wal * .7) * Math.min(1, V.f * 2); aA[k * 2 + 1] = 1 - zacht(-.1, .55, q); }
    g.attributes.position.needsUpdate = g.attributes.aA.needsUpdate = true; g.computeVertexNormals(); return true; }
  return { zet, zak, M, get V() { return V; } };
}
