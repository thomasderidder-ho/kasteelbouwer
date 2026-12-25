/* Kern: het kampvuur als echte lichtbron voor wie eromheen zit of staat (Thomas 24-12: de belichting van de figuren rond het vuur viel door de mand).
   Vroeger kreeg alles zijn vuurlicht in de laatste beeldstap (lucht.js), waar enkel de diepte bekend is. Voor grond en muren volstaat dat, maar een lijf met plooien, een neus en handen werd er één vlakke, bleke vorm van.
   Nu rekent de stof van mensen, dieren en gerei zelf: warm en van onderuit aan de kant van het vuur, donker en koel aan de rug.
   1. metVuur(stof): elke gewone stof van three krijgt het vuur erbij. Het beeldpunt krijgt alfa 0 mee, zodat lucht.js het vuur daar niet nog eens optelt.
   2. werper(...): wie bij het vuur zit, meldt elk beeld zijn plaats, hoogte en dikte. Daaruit volgt een zachte schaduw op de grond en op wie erachter zit, zonder schaduwkaart: hoogstens TAL paaltjes per beeldpunt, op elk toestel.
   Geen lampen van three: die zouden alle stoffen in het spel zwaarder maken. */
import * as THREE from 'three';
export const TAL = 10;
const V = { vlV: { value: new THREE.Vector4(0, -99, 0, 0) }, vlK: { value: new THREE.Color() }, vlH: { value: 0 }, vlW: { value: Array.from({ length: TAL }, () => new THREE.Vector4()) }, vlR: { value: new Float32Array(TAL) }, vlN: { value: 0 }, vlNat: { value: 0 }, vlLucht: { value: new THREE.Color() } };
/* regen: wol en linnen worden donker en zwaar, eerst op schouders en hoofd; vacht en huid glanzen aan de rand. nat 0 tot 1, lucht = kleur van de hemel */
export const zetNat = (nat, lucht) => { V.vlNat.value = nat; V.vlLucht.value.copy(lucht); };
export const VUURU = V;
/* vlV = plaats en kracht, vlK = kleur, vlH = hoeveel licht er zonder vuur is (het oog went aan het donker, dus het vuur staat daar altijd tegenover), vlW = x, voet, z, kruin van wie in de weg zit, vlR = zijn straal */
export const VUURGL = `uniform vec4 vlV, vlW[${TAL}]; uniform vec3 vlK; uniform float vlH, vlR[${TAL}]; uniform int vlN;
/* hoeveel van het vuur dit punt nog ziet. eigen = 1: het punt ligt zelf op een lijf, dan telt dat lijf niet mee. Het vuur is geen punt maar een halve meter breed: hoe verder achter een lijf, hoe zachter de rand */
float vuurzicht(vec3 p, float eigen) { vec2 a = p.xz - vlV.xz; float l2 = max(dot(a, a), 1e-3), z = 1.; for (int i = 0; i < ${TAL}; i++) { if (i >= vlN) break; vec4 w = vlW[i]; vec2 b = w.xz - vlV.xz; float t = dot(b, a) / l2; if (t < .04 || t > 1.) continue; float r = vlR[i], pen = .05 + .26 * (1. - t) / t, d = length(b - a * t), k = smoothstep(r + pen, max(r - pen, 0.) * .8, d) * min(1., 1.5 * r / pen); if (k <= 0.) continue; k *= smoothstep(w.w + pen, w.w - pen * .6 - .08, mix(vlV.y, p.y, t)) * mix(1., smoothstep(r + .2, r + .5, distance(w.xz, p.xz)), eigen); z *= 1. - .86 * k; } return z; }`;
/* huid = 1 waar het licht onder de huid doorloopt: de overgang naar de schaduw wordt er zachter en roder */
const STOF = `uniform float vlNat; uniform vec3 vlLucht; vec3 natOp(vec3 c, vec3 kl, vec3 n, vec3 v, float huid) { if (vlNat < .01 || !(dot(n, n) > .5 && dot(n, n) < 2.)) return c; float o = vlNat * mix(.5, 1., smoothstep(-.3, .7, n.y)), f = pow(1. - clamp(dot(n, v), 0., 1.), 4.); return c * mix(1., mix(.62, .9, huid), o) + vlLucht * o * f * mix(.07, .2, huid) * smoothstep(-.4, .5, n.y); }
vec3 vuurOp(vec3 c, vec3 kl, vec3 n, vec3 p, float huid, float holte) {
  /* op een naad van het vel (ezel) heeft één beeldpunt soms geen stand en dus een onmogelijke waarde: dan enkel het licht van de hemel */
  if (!(dot(n, n) > .5 && dot(n, n) < 2.)) n = vec3(0., 1., 0.); if (!(min(c.r, min(c.g, c.b)) >= 0. && max(c.r, max(c.g, c.b)) < 64.)) c = kl * vlH;
  if (vlV.w < .001) return c; vec3 d = vlV.xyz - p; float a = dot(d, d); if (a > 900.) return c; d /= sqrt(a); float nl = dot(n, d), l0 = dot(c, vec3(.3, .55, .15));
  c *= 1. - .72 * min(1., vlV.w * .6) * smoothstep(.08, .32, l0) * (1. - smoothstep(.95, 1.5, l0)) * smoothstep(900., 300., a); /* zoals in lucht.js: wit doek wint het in de schemer niet van het vuur */
  vec3 w = mix(vec3(.10), vec3(.24, .09, .05), huid), f = max(vec3(0.), (nl + w) / (1. + w)); f = mix(f, f * (.35 + .65 * f), huid); /* huid: neus, oogkas en kaak moeten zich in het vuur blijven aftekenen */ float zicht = vuurzicht(p, 1.);
  /* de verlichte grond kaatst een beetje warm licht terug, vooral op wat naar onder en naar het vuur kijkt */
  vec3 e = vlK * vlV.w * vlH * 5.2 / (1. + a * .2) * smoothstep(900., 200., a) * (f * zicht * mix(mix(.45, .12, huid), 1., holte) + .05 * (1. - .7 * n.y) * (.6 + .4 * nl) * holte);
  vec3 v = kl * e; float h = dot(v, vec3(.3, .55, .15)); return c + v / (1. + .8 * h) * mix(vec3(1.), vec3(1.06, .98, .84), min(1., h)); }`;
let nr = 0; const klaar = new WeakSet();
/* stof: een Lambert- of Standard-stof van three. huid en holte zijn stukjes shader voor wie meer weet over zijn oppervlak */
export function metVuur(m, { huid = '0.', holte = '1.' } = {}) { if (klaar.has(m)) return m; klaar.add(m); const oud = m.onBeforeCompile, sleutel = m.customProgramCacheKey, eigen = Object.hasOwn(m, 'customProgramCacheKey') ? null : oud.toString(), dekt = () => !m.transparent && !m.alphaToCoverage;
  m.onBeforeCompile = function (sh, r) { oud.call(m, sh, r); Object.assign(sh.uniforms, V); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${VUURGL}\n${STOF}`).replace('#include <opaque_fragment>', `outgoingLight = natOp(outgoingLight, diffuseColor.rgb, normalize(normal * mat3(viewMatrix)), normalize(vViewPosition * mat3(viewMatrix)), ${huid}); outgoingLight = vuurOp(outgoingLight, diffuseColor.rgb, normalize(normal * mat3(viewMatrix)), cameraPosition - vViewPosition * mat3(viewMatrix), ${huid}, ${holte});\n#include <opaque_fragment>${dekt() ? '\nif (vlV.w > .001) gl_FragColor.a = 0.;' : m.alphaToCoverage ? '\nif (vlV.w > .001) { if (gl_FragColor.a < .5) discard; gl_FragColor.a = 64.; } /* zachte randen gebruiken alfa als dekking, dus 0 zou het haar wissen: boven 1 betekent in lucht.js hetzelfde */' : ''}`); };
  m.customProgramCacheKey = () => (eigen ?? sleutel.call(m)) + '|vuur' + huid + holte + (dekt() ? 1 : 0); return m; }

/* ---------- wie in de weg zit ---------- */
const L = []; let n = 0; export const vuurBegin = () => { n = 0; };
/* x, z = midden van het lijf; voet en kruin in meter hoogte; r = halve dikte */
export function werper(x, z, voet, kruin, r) { const q = L[n] ??= {}; q.x = x; q.z = z; q.v = voet; q.k = kruin; q.r = r; q.d = Math.hypot(x - V.vlV.value.x, z - V.vlV.value.z); n++; }
/* elk beeld, uit lucht.js: het vuur beweegt een paar centimeter, zo leven de schaduwen */
export function zetVuur(vuur, kleur, hemel, t) { const v = V.vlV.value; v.set(vuur.x + .05 * Math.sin(t * 7.3) + .03 * Math.sin(t * 12.1 + 2), vuur.y + .05 * Math.sin(t * 9.7 + 1), vuur.z + .05 * Math.sin(t * 8.1 + 4) + .03 * Math.sin(t * 13.7), vuur.w); V.vlK.value.copy(kleur); V.vlH.value = hemel.r * .3 + hemel.g * .55 + hemel.b * .15; let k = 0; if (vuur.w > .001) { const b = L.slice(0, n).filter(q => q.d > .45 && q.d < 9).sort((a, c) => a.d - c.d); for (const q of b) { if (k >= TAL) break; V.vlW.value[k].set(q.x, q.v, q.z, q.k); V.vlR.value[k++] = q.r; } } V.vlN.value = k; }
