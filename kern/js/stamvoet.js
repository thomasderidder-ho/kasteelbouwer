/* Stamvoet: grote bomen worden onderaan breder en gaan met wortelaanzetten de grond in, en de grond komt de stam tegemoet (enkel met de vlag __kruid).
   Drie delen die op elkaar aansluiten:
   1. metVoet: hangt aan de stam van elke boomsoort een uitlopende voet met ribben, volgens soort en leeftijd (tabel VOET). De voet loopt door tot onder de grond, zodat hij ook op een helling nergens zweeft.
   2. maakVoetkaart: één beeld van bovenaf met een zachte vlek rond elke stam en elk groot rotsblok. De grond leest dat bij het bakken van de seizoenskaart: humus, afgevallen blad, mos en gras rond de voet.
      Waar gelopen wordt slijt de grond tussen de wortels niet mee, want daar zet niemand zijn voet. Dit kost dus niets per beeld; enkel het gras leest de kaart opnieuw, om daar pollen te laten staan.
   3. metStamvoet: het onderste stuk stam neemt de kleur van de grond ernaast over, met een rafelige rand en wat mos.
   De maten in VOET zijn naar het oog gekozen bij het algemene beeld van de soort, niet gemeten. */
import * as THREE from 'three';
import { h2, klem } from './land.js';
import { U } from './stof.js';
import { G } from './seizoen.js';
import { X0, Z0, BX, UV, UVV, kaartmaat } from './maat.js';
import { KRUIDRIJK } from './kruidlaag.js';

/* breed = straal op de grond t.o.v. de stam; hoog = begin van de verbreding, in stamstralen; n = aantal wortels; rib = hoe diep de groeven ertussen; w = stamstraal, waar die niet uit de vorm af te lezen is */
const VOET = {
  oudkast1: { breed: 2.05, hoog: 2.1, n: 8, rib: .62, w: .74 }, oudkast2: { breed: 2, hoog: 2, n: 9, rib: .62, w: .86 }, oudkast3: { breed: 2.1, hoog: 2.2, n: 7, rib: .66, w: .63 },
  taxus1: { breed: 1.75, hoog: 1.15, n: 9, rib: .6, w: .78 }, taxus2: { breed: 1.75, hoog: 1.15, n: 8, rib: .6, w: .7 },
  kurkeik1: { breed: 2.5, hoog: 5, n: 6, rib: .55 }, kurkeik2: { breed: 2.5, hoog: 4.6, n: 7, rib: .55 }, eik1: { breed: 2.5, hoog: 5, n: 6, rib: .55 }, eik2: { breed: 2.6, hoog: 5, n: 7, rib: .55 }, steeneik1: { breed: 2.4, hoog: 4.5, n: 6, rib: .5 },
  olijf5: { breed: 1.6, hoog: 2, n: 7, rib: .75 }, olijf1: { breed: 1.7, hoog: 2.4, n: 6, rib: .6 }, olijf2: { breed: 1.7, hoog: 2.4, n: 5, rib: .6 },
  kastanje1: { breed: 2.1, hoog: 4.6, n: 6, rib: .45 }, kastanje2: { breed: 2, hoog: 4.4, n: 5, rib: .45 }, ahorn1: { breed: 1.9, hoog: 3.6, n: 5, rib: .4 }, linde1: { breed: 2, hoog: 4, n: 6, rib: .45 }, els1: { breed: 1.8, hoog: 3.2, n: 6, rib: .5 },
  zeeden1: { breed: 1.6, hoog: 3.2, n: 5, rib: .28 }, parasolden2: { breed: 1.65, hoog: 3, n: 6, rib: .3 }, laricio1: { breed: 1.75, hoog: 3.4, n: 6, rib: .35 }, laricio2: { breed: 1.65, hoog: 3.2, n: 5, rib: .3 } };
export const zetVoet = (naam, o) => { VOET[naam] = { breed: 2, hoog: 3, n: 6, rib: .5, ...VOET[naam], ...o }; };   // bomen uit kroon.js geven hun stamstraal zelf op
export const voetVan = naam => KRUIDRIJK && VOET[naam.replace(/k$/, '')];

/* hart, helling en straal van het onderste stuk stam: de eerste buis in de vorm */
function stam(p, V, naam) { if (V.w) return { a: [0, 0, 0], b: [0, 1, 0], w: V.w, v: V.w * .86 }; let lo = 1e9, hi = -1e9; const n = /^(parasol|alep)?den|^parasol/.test(naam) ? 48 : 42; for (let i = 0; i < n; i++) { lo = Math.min(lo, p[i * 3 + 1]); hi = Math.max(hi, p[i * 3 + 1]); } const m = (lo + hi) / 2, S = [[0, 0, 0, 0], [0, 0, 0, 0]]; for (let i = 0; i < n; i++) { const s = S[p[i * 3 + 1] > m ? 1 : 0]; for (let q = 0; q < 3; q++) s[q] += p[i * 3 + q]; s[3]++; }
  const [a, b] = S.map(s => s.slice(0, 3).map(v => v / s[3])); let w = 0, v = 0; for (let i = 0; i < n; i++) if (p[i * 3 + 1] <= m) w = Math.max(w, Math.hypot(p[i * 3] - a[0], p[i * 3 + 2] - a[2])); else v = Math.max(v, Math.hypot(p[i * 3] - b[0], p[i * 3 + 2] - b[2])); return { a, b, w, v }; }

/* geeft punten, normalen en kleuren van de voet; r = straal op de grond */
export function maakVoet(naam, p, k) { const V = voetVan(naam); if (!V) return null; const zaad = naam.charCodeAt(0) * 7 + naam.charCodeAt(3) * 3 + naam.charCodeAt(naam.replace(/k$/, '').length - 1), { a, b, w, v } = stam(p, V, naam), H = V.hoog * w, top = (w + (v - w) * Math.min(1, (H - a[1]) / (b[1] - a[1]))) / w * .8,   /* bovenaan verdwijnt de voet in de stam */
    m = V.n * 3, diep = Math.min(.6, .25 + w), Y = [H, H * .6, H * .34, H * .16, H * .04, -.12, -diep], as = y => { const t = (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; };
  const W = Array.from({ length: V.n }, (_, i) => [(i + .7 * (h2(zaad, i) - .5)) / V.n * 6.2832, .62 + .6 * h2(zaad, i + 20)]);   // wortels: richting en kracht, nooit twee gelijk
  const rib = t => { let v = 0; for (const [q, s] of W) { let d = Math.abs(t - q) % 6.2832; if (d > Math.PI) d = 6.2832 - d; v = Math.max(v, s * Math.max(0, 1 - d * V.n / 3.6) ** 1.1); } return v; };
  const P = Y.map((y, j) => { const u = 1 - y / H, g = u <= 1 ? u ** 2.4 : 1 + (u - 1) * .9, [cx, cz] = as(y); return Array.from({ length: m }, (_, i) => { const t = i / m * 6.2832, R = rib(t), r = w * (top + (V.breed - top) * g * (1 - V.rib + V.rib * 1.45 * R)) * (1 + .07 * (h2(i + zaad, j) - .5)); return [cx + Math.cos(t) * r, y, cz + Math.sin(t) * r]; }); });
  const no = (j, i) => { const A = P[j][(i + 1) % m], B = P[j][(i + m - 1) % m], C = P[Math.max(0, j - 1)][i], D = P[Math.min(P.length - 1, j + 1)][i], e = A.map((v, q) => v - B[q]), f = C.map((v, q) => v - D[q]), n = [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]], s = n[0] * (P[j][i][0]) + n[2] * (P[j][i][2]) < 0 ? -1 : 1, l = Math.hypot(...n) * s || 1; return n.map(v => v / l); };
  const kl = [0, 0, 0]; for (let i = 0; i < 42; i++) for (let q = 0; q < 3; q++) kl[q] += k[i * 3 + q] / 42; const uit = { p: [], n: [], k: [], r: w * V.breed, w, rond: V.w ? 0 : 42, as }; for (let j = 0; j + 1 < Y.length; j++) for (let i = 0; i < m; i++) { const q = (i + 1) % m; for (const [J, I] of [[j, i], [j, q], [j + 1, q], [j, i], [j + 1, q], [j + 1, i]]) { uit.p.push(...P[J][I]); uit.n.push(...no(J, I)); const f = Math.min(1, J / 3), s = 1 + f * (.36 * Math.min(1, rib(I / m * 6.2832)) - .3); uit.k.push(...kl.map(v => Math.min(255, v * s))); } } return uit; }

/* ---------- de kaart van bovenaf: rood = hoe dicht bij de voet, groen = hoeveel afgevallen blad erbij hoort ---------- */
const [M, MZ] = kaartmaat(2048), leeg = new THREE.DataTexture(new Uint8Array(4), 1, 1); leeg.needsUpdate = true;
export const VOETKAART = { tVoet: { value: leeg } };
/* lijst = [x, z, straal op de grond, aandeel blad]; later bijkomende voeten (palen, stapels) kunnen met zet() */
export function maakVoetkaart(lijst) { const d = new Uint8Array(M * MZ * 2), px = BX / M, t = new THREE.DataTexture(d, M, MZ, THREE.RGFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1;
  const zet = L => { for (const [x, z, r, blad] of L) { const ring = .6 + 1.3 * r, R = r + ring, a = (x - X0) / px - .5, b = (z - Z0) / px - .5, e = R / px; for (let j = Math.max(0, Math.ceil(b - e)); j <= Math.min(MZ - 1, b + e); j++) for (let i = Math.max(0, Math.ceil(a - e)); i <= Math.min(M - 1, a + e); i++) { const v = klem((R - Math.hypot(i - a, j - b) * px) / ring), k = (j * M + i) * 2; if (v * 255 > d[k]) { d[k] = v * 255; d[k + 1] = blad * 255; } } } t.needsUpdate = true; };
  zet(lijst); VOETKAART.tVoet.value = t; return { zet, tex: t }; }
/* voeten van alle bomen, en van rotsblokken vanaf een halve meter */
export function voetlijst(planten, rotsen) { const L = []; for (const p of planten.P) { const s = planten.S[p.s]; if (s.voet) L.push([p.x, p.z, s.voetR * p.sx, 1]); } if (rotsen) { const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); for (let i = 0; i < rotsen.count; i++) { rotsen.getMatrixAt(i, m); m.decompose(p, q, s); if (s.y > .5) L.push([p.x, p.z, s.y * .85, .35]); } } return L; }

/* ---------- in de shader die de grond bakt (na het blad en de sporen) ---------- */
export const VOET_KOP = `uniform sampler2D tVoet; vec2 voetkaart(vec2 w) { return texture2D(tVoet, w${UVV}).rg; }`;
/* vo = hoeveel van de vlek hier geldt, met een rafelige rand */
export const VOET_BEGIN = 'vec2 vt = voetkaart(vP); vec4 v5 = texture2D(uRuis, vP * 1.13 + .4), v6 = texture2D(uRuis, vP * 2.9); vec4 v7 = texture2D(uRuis, vP * .27 + .7); vt.r *= smoothstep(.3, .56, v7.g + .34 * vt.r); float vo = smoothstep(.22, .7, vt.r + ((v5.r - .5) * .9 + (g4.g - .5) * .6) * step(.004, vt.r)) * step(.5, h);';
export const VOET_VERF = `if (vt.r > .004) { kr = max(kr, vo); vec3 ce = cellen(vP * 7.3 + v5.rg * .5), cf = cellen(vP * 5.1 + 9.); float gras = smoothstep(.44, .58, v5.b * .55 + g4.a * .45), mos = smoothstep(.5, .62, v6.g * .4 + g4.b * .6);
        vec3 hu = mix(c, vec3(.155, .115, .07), .62) * (.8 + .4 * v6.r); c = mix(c, hu, vo * smoothstep(.35, .95, vt.r) * .8);
        c = mix(c, mix(kGras[2], kNat, .4) * (.62 + .5 * v6.b), vo * gras * .72); c = mix(c, vec3(.17, .185, .075) * (.75 + .6 * v6.r), vo * mos * smoothstep(.5, .9, vt.r) * .7);
        vec3 bl = mix(vec3(.36, .25, .13), vec3(.24, .17, .1), ce.z) * (.7 + .6 * cf.z); c = mix(c, bl, vo * vt.g * step(.52, ce.z * .5 + v5.g * .55) * smoothstep(.02, .1, ce.y) * .75); }`;

/* ---------- gras: tussen de wortels en tegen een rotsblok blijven pollen staan ---------- */
export const metVoetgras = mat => { const o = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { o.call(mat, sh, r); sh.uniforms.tVoet = VOETKAART.tVoet; const merk = 'float dr = iG.z * 6.283'; if (!sh.vertexShader.includes(merk)) return console.warn('stamvoet: gras niet herkend'); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VOET_KOP}`).replace(merk, `{ float vt = voetkaart(w).r; if (vt > .1) vt *= smoothstep(.3, .56, texture2D(uRuis, w * .27 + .7).g + .34 * vt); if (vt > .1) s = max(s, rand * uLaag * smoothstep(.15, .75, vt + (iG.z - .5) * .4) * smoothstep(.6, .8, ny) * step(1.2, h) * (.3 + .6 * iG.w * iG.w) * mix(1., .5, uSneeuw) * smoothstep(.36, .5, texture2D(uRuis, w * .31).g + (iG.w - .5) * .2)); } ${merk}`); }; };

/* ---------- hout: het onderste stuk stam neemt de grondkleur over ---------- */
export function metStamvoet(mat, uN) { const o = mat.onBeforeCompile; mat.customProgramCacheKey = () => 'stamvoet'; mat.onBeforeCompile = (sh, r) => { o.call(mat, sh, r); for (const k of ['uKaart', 'uFijn', 'uKaart2', 'uFijn2', 'uFc', 'uFc2']) sh.uniforms[k] = uN[k]; Object.assign(sh.uniforms, { uHoogte: U.uHoogte }, G); const sleutel = 'vG = gang(instanceMatrix[3].xyz, iL.z, iL.w);'; if (!sh.vertexShader.includes(sleutel)) return console.warn('stamvoet: stof niet herkend');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec4 vVoet; uniform sampler2D uHoogte, uKaart, uFijn, uKaart2, uFijn2; uniform vec3 uFc, uFc2; vec4 grondkleur(sampler2D K, sampler2D F, vec3 fc, vec2 w) { vec2 f = (w - fc.xy) / fc.z; vec4 c = max(abs(f.x), abs(f.y)) < .9 ? texture2D(F, f * .5 + .5) : texture2D(K, w${UVV}); return vec4(c.rgb * c.rgb, c.a); }`)
      .replace(sleutel, `${sleutel} vVoet = vec4(vK.rgb, 9.); if (kl.a < .1 && iL.y > 1.6 && position.y < 2.2) { vVoet.a = vW.y - texture2D(uHoogte, (vW.xz${UV}).r; vec2 w = vW.xz + normalize(vWn.xz + 1e-4) * .12; vec4 g = vG < 1. ? grondkleur(uKaart, uFijn, uFc, w) : vec4(0.); if (vG > 0.) g = mix(g, grondkleur(uKaart2, uFijn2, uFc2, w), vG); if (uLijn < 148.) g.rgb = mix(g.rgb, vec3(.79, .81, .79), clamp(smoothstep(0., 26., vW.y - uLijn - (iL.z - .5) * uKaal.w + (texture2D(uRuis, w * .021).r - .5) * 46. + (texture2D(uRuis, w * .09).g - .5) * 22.) * g.a, 0., .94)); vVoet.rgb = g.rgb; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vVoet;').replace('#include <normal_fragment_begin>', `float voetOp = 0.; if (vK.a <= .1 && vVoet.a < 1.2) { float ra = texture2D(uRuis, vec2(vW.x + vW.z, vW.y * .7) * .83).g - .5, rb = texture2D(uRuis, vec2(vW.x - vW.z, vW.y) * 2.6).r - .5, hg = vVoet.a + ra * .5 + rb * .2; diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * vec3(.62, .72, .42), vec3(.13, .145, .055), .5), smoothstep(.75, .12, hg) * smoothstep(.42, .6, ra + .5 + .1 * vWn.y) * .7); diffuseColor.rgb = mix(diffuseColor.rgb, vVoet.rgb, voetOp = smoothstep(.34, .0, vVoet.a + ra * .42 + rb * .2)); diffuseColor.rgb /= mix(1., vAo, voetOp * .85); }\n#include <normal_fragment_begin>\nnormal = normalize(mix(normal, mat3(viewMatrix) * vec3(0., 1., 0.), voetOp * .75));`); }; mat.needsUpdate = true; }
