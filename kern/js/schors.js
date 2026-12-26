/* Schors die de tak volgt, in plaats van strepen die dwars door de boom lopen (enkel met de vlag __kruid).
   Elk punt van het hout kent zijn plaats op de tak: langs de tak in meter, rond de tak van 0 tot 1, en de straal waar de tak begint. Daarop tekent de shader per soort:
     1 kurk     hoge, brokkelige ribbels met diepe spleten (kurkeik)
     2 ribbel   lange, smalle ribbels die licht rond de stam draaien (kastanje, eik, amandel, olijf)
     3 platen   grote platen met donkere voegen (dennen)
     4 fijn     kleine schubben met ondiepe spleten (els, esdoorn, steeneik, johannesbrood)
   De spleten zijn een cellenpatroon dat rond de tak sluit, dus zonder naad. Het geeft ook reliëf in het licht. Van ver vloeit het uit tot een rustige kleur. De maten zijn naar het oog gekozen, niet gemeten. */
import * as THREE from 'three';
import { SOBER } from './stand.js';
import { KARAKTER, WINDKANT } from './karakter.js';
const KRUIDRIJK = !!globalThis.__kruid;   // niet uit kruidlaag.js halen: die laadt in een gebundelde pagina soms later, en dan valt de schors weg en tekent de boom van dichtbij niet
const SOORT = naam => /^kurk/.test(naam) ? 1 : /den|laricio|parasol/.test(naam) ? 3 : /^(els|ahorn|steeneik|johannes|vijg)/.test(naam) ? 4 : 2;

/* hout: vier getallen per punt van het hout (langs, rond, straal, vrij); de verbrede voet van stamvoet.js staat achteraan in de vorm en wordt hier bijgerekend, met dezelfde richting als de stam */
export function zetSchors(s, hout, { maat = 1, w } = {}) { if (!KRUIDRIJK || !s) return s; const N = s.geo.attributes.position.count, A = new Float32Array(N * 4), type = SOORT(s.naam), n = hout.length / 4; A.set(hout); for (let i = 0; i < n; i++) A[i * 4 + 3] = type;
  if (s.voet) { const p = s.geo.attributes.position.array, straal = w || hout[2] || .2, v0 = N - s.voet; for (let i = v0; i < N; i += 3) { const R = [0, 1, 2].map(j => { const a = Math.atan2(-p[(i + j) * 3 + 2], p[(i + j) * 3]) / 6.28318; return a < 0 ? a + 1 : a; }), hi = Math.max(...R); for (let j = 0; j < 3; j++) A.set([p[(i + j) * 3 + 1] + .3 / maat, hi - R[j] > .5 ? R[j] + 1 : R[j], straal, type], (i + j) * 4); } }
  s.schors = hout; s.geo.setAttribute('sb', new THREE.BufferAttribute(A, 4)); return s; }

export const SCHORS_VERTEX = KRUIDRIJK ? 'attribute vec4 sb; varying vec2 vSb; flat varying vec2 vSr;' : '';
export const SCHORS_ZET = KRUIDRIJK ? 'vSb = sb.xy; vSr = sb.zw;' : '';
/* geeft hoogte 0 (spleet) tot 1 (rug) in x en een toon per schub in y */
export const SCHORS_KOP = KRUIDRIJK ? `varying vec2 vSb; flat varying vec2 vSr; float hSch = 0., aSch = 0., bSch = 0.; vec4 qSch = vec4(0.); vec2 qdx = vec2(0.), qdy = vec2(0.);
vec2 sHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
${SOBER === 'licht' ? '' : `/* cellen rond de tak: x = afstand tot de spleet, y = eigen getal van de schub */
vec2 schub(vec2 q, float n, float type) { vec2 g = floor(q), f = fract(q); float d1 = 9., d2 = 9., id = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), k = g + o, h = sHash(vec2(mod(k.x, n), k.y) + type * 17.); vec2 e = o + .15 + .7 * h - f; float d = dot(e, e); if (d < d1) { d2 = d1; d1 = d; id = h.x; } else if (d < d2) d2 = d; } return vec2(sqrt(d2) - sqrt(d1), id); }
float rug(float s, float br) { float t = clamp(s / br, 0., 1.); return t * (2. - t); }`}
vec3 schors(vec2 sb, float r, float type) { float om = 6.283 * r; bool a = type < 1.5, b = type < 2.5, c = type < 3.5; vec2 cel = a ? vec2(.085, .2) : b ? vec2(.036, .3) : c ? vec2(.1, .19) : vec2(.028, .06);
  cel *= mix(.45, 1., smoothstep(.03, .16, r)); float n = max(4., floor(om / cel.x)); vec2 q = vec2(sb.y * n + (b && !a ? sb.x * 2.6 : 0.), sb.x / cel.y);
  float kr = max(2., floor(om * 2.) + 1.); vec4 w = texture2D(uRuis, vec2(sb.y * kr, sb.x * .9), c && !b ? 2. : 0.), v = texture2D(uRuis, vec2(sb.y * kr * 3., sb.x * 1.3), c && !b ? 2. : 0.); float vaag = max(length(vec2(dFdx(q.x), dFdy(q.x))), length(vec2(dFdx(q.y), dFdy(q.y)))), toon = .74 + .36 * smoothstep(.3, .7, w.g) + .16 * (v.b - .5); aSch = 0.;
  ${SOBER === 'licht' ? 'float ri = 1. - abs(v.g * 2. - 1.); hSch = ri; return vec3(toon * (.62 + .5 * ri), .5, ri);' : `if (vaag > .6) { hSch = 1.; return vec3(toon * .93, .5, 1.); }
  q += (w.rg - .5) * vec2(1.5, .8) + (v.gb - .5) * vec2(.7, .35) * (type > 2.5 && type < 3.5 ? .45 : 1.); vec2 s = schub(q, n, type); float id = s.y, br = a ? .85 : b ? .6 : c ? .36 : .4, h = rug(s.x, br) * (.88 + .24 * (v.r - .5)); aSch = 1. - smoothstep(.2, .6, vaag); bSch = 1. - smoothstep(.06, .22, vaag); hSch = h; qSch = vec4(q, n, br); qdx = dFdx(q); qdy = dFdy(q);
  float diep = a ? .24 : b ? .5 : c ? .42 : .66, draad = 1. + bSch * .34 * (texture2D(uRuis, vec2(sb.y * kr * 5., sb.x * (c && !b ? 7. : 2.6))).r - .5); return vec3(toon * mix(.93, mix(diep, 1.08, h) * (.84 + .3 * id) * draad, aSch), id, h);`} }` : '';
/* reliëf: helling van de hoogte op het oppervlak, in meter; dieper op een dikke stam */
export const SCHORS_NORMAAL = KRUIDRIJK && SOBER !== 'licht' ? `if (bSch > .01) { vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1), diep = min(vSr.y < 1.5 ? .034 : .012, (vSr.y < 1.5 ? .14 : .05) * vSr.x) * (vSr.y > 3.5 ? .45 : 1.) * bSch, h0 = rug(schub(qSch.xy, qSch.z, vSr.y).x, qSch.w), hx = rug(schub(qSch.xy + qdx, qSch.z, vSr.y).x, qSch.w) - h0, hy = rug(schub(qSch.xy + qdy, qSch.z, vSr.y).x, qSch.w) - h0; vec3 gr = sign(det) * (hx * r1 + hy * r2) * -diep; normal = normalize(abs(det) * normal - gr); }` : '';
/* kleur per soort: warm bruin in de spleet; dennen met oranje, roze en grijze platen door elkaar */
export const SCHORS_KLEUR = KRUIDRIJK ? `vec3 schorskleur(vec3 kn, vec3 sr, float type) { vec3 k = mix(vec3(1.), vec3(1.1, .98, .88), (sr.y - .5) * .7 + .2); ${SOBER === 'licht' ? '' : 'float na = aSch * (1. - sr.z); k *= mix(vec3(1.), vec3(1.2, .97, .78), na); if (type > 2.5 && type < 3.5) k *= mix(vec3(1.), sr.y < .4 ? vec3(1.14, .98, .82) : sr.y < .72 ? vec3(1.02, .96, .98) : vec3(.9, .98, 1.1), aSch * sr.z);'} return kn * sr.x * k; }` : '';

/* Ouderdom en weer op het hout. kl = kleur, sb = plaats op de tak, r = straal van de tak, wn = richting van het oppervlak, w = plek in de wereld, hh = hoogte in de boom (0 tot 1), h = rug of spleet.
   Jonge twijgen zijn glad en grijsgroen; dik hout heeft diepe, donkere spleten. Mos groeit op de vochtige kant (noord en waar de regen vandaan komt), het dichtst aan de voet en boven op liggende takken.
   Korstmos: bleke vlekken met een scherpe rand, vooral hoger en op oud hout, een enkele okergele aan de lichtkant. De regenkant spoelt donker en grijs uit, de luwe kant blijft warmer. Hoeveel waar: geschat, niet gemeten. */
export const VERWEER_KOP = KRUIDRIJK && KARAKTER ? `vec3 verweer(vec3 kl, vec2 sb, float r, float type, vec3 wn, vec3 w, float hh, float h) { const vec3 RG = ${`vec3(${WINDKANT.map(v => v.toFixed(3)).join(', .25, ')})`}, NAT = normalize(vec3(RG.x * .7, .3, RG.z * .7 - .8));
  float om = 6.283 * r, oud = smoothstep(.03, .17, r), kr = max(1., floor(om * 1.2) + 1.), boom = texture2D(uRuis, w.xz * .013).g; ${SOBER ? 'vec4 a = texture2D(uRuis, vec2(sb.y * kr, sb.x * .3), 3.), b = texture2D(uRuis, vec2(sb.y * kr * 2., sb.x * .8) + .37, 2.5);' : /* game-pc: vlekken volgen de plek en niet de tak, zodat ze over een vork doorlopen */ 'float zk = smoothstep(.35, .65, abs(wn.x) / (abs(wn.x) + abs(wn.z) + .001)); vec4 a = mix(texture2D(uRuis, w.xy * vec2(.9, .5), 2.), texture2D(uRuis, w.zy * vec2(.9, .5) + .4, 2.), zk), b = mix(texture2D(uRuis, w.xy * vec2(2., 1.2) + .37, 2.), texture2D(uRuis, w.zy * vec2(2., 1.2) + .7, 2.), zk);'}
  float lum = dot(kl, vec3(.3, .55, .15)), regen = dot(wn, RG), nat = dot(wn, NAT); kl = mix(kl, vec3(.95, 1., .78) * lum * 1.12, .55 * (1. - oud)); kl *= mix(1., .6 + .5 * h, .6 * oud);
  kl = mix(kl, vec3(lum) * vec3(.98, 1., .98) * .82, .55 * smoothstep(-.1, .8, regen + (a.b - .5) * .9)); kl *= mix(vec3(1.), vec3(1.12, 1.02, .9), smoothstep(.1, .9, -regen));
  /* korstmos: ronde vlekken van 2 tot 6 cm, in groepjes, elk met een eigen maat; van ver een lichte waas */
  { float n = max(3., floor(om / .075)); vec2 q = vec2(sb.y * n, sb.x / .075), g = floor(q); float vaag = max(length(vec2(dFdx(q.x), dFdy(q.x))), length(vec2(dFdx(q.y), dFdy(q.y)))), dicht = smoothstep(.47, .64, a.g * .6 + b.r * .4 + .05 * hh) * (.25 + .75 * oud) * .75, k = 0., okr = 0.; if (vaag < .8) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 e = g + vec2(float(i), float(j)), u = sHash(vec2(mod(e.x, n), e.y) + 5.), v = sHash(vec2(mod(e.x, n), e.y) + 91.); if (v.x < dicht) { float d = length((q - e - .2 - .6 * u) * vec2(1., .8)) + (b.g - .5) * .35, R = .2 + .36 * v.y, z = smoothstep(R, R - .1 - vaag, d); if (z > k) { k = z; okr = step(.9, u.x) * step(nat, -.05); } } }
    k = mix(k * (.72 + .28 * h), dicht * .4, smoothstep(.3, .8, vaag)); kl = mix(kl, mix(vec3(.4, .43, .36), vec3(.5, .36, .13), okr) * (.8 + .4 * b.b), .62 * k); }
  float voet = smoothstep(.34, .0, hh), m = nat * .34 + a.g * .55 + b.r * .45 + .26 * voet * (.4 + nat) + .12 * smoothstep(.4, .9, wn.y) + (boom - .5) * .9 - (type > 2.5 && type < 3.5 ? .2 : 0.); m = smoothstep(.76, 1.02, m + (a.r - .5) * .7 + (h - .5) * .16) * oud; kl = mix(kl, mix(vec3(.085, .115, .045), vec3(.18, .215, .09), b.g * .7 + .3 * h) * (.7 + .5 * h), .82 * m); return kl; }` : '';
