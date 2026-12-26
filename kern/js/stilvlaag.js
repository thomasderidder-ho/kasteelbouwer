/* Proef "stil kijken": de vlaag die over het land trekt terwijl de voorvertoning stil ligt (jaar1/stilkijk.js zet de waarden).
   Dit is een licht bestand zonder land of regels, zodat gras en planten het kunnen inladen. Staat de proef uit, dan zijn alle stukjes leeg en blijven de shaders zoals ze waren. */
import * as THREE from 'three';
/* DE SCHAKELAAR: bij welke spelers uit ronde/js/wie.js de proef aanstaat. Leegmaken = proef uit voor iedereen. Een bewaard spel verandert er niet door: de regels en de stand blijven dezelfde.
   Het eigen adres ?stil dient om te testen */
const AAN = ['klaus'];
export const STIL = AAN.includes(globalThis.__spelers?.speler) || new URLSearchParams(globalThis.__q ?? globalThis.location?.search ?? '').has('stil');
export const RAAM = 15, N = 33, SNEL = 11; // halve breedte van het bekeken stuk land, meetpunten per zijde, meter per seconde
const leeg = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); leeg.needsUpdate = true;
/* stC = midden en hoogte van de plek, stNaar = waar de wind heen waait, stT = seconden in de blik, stPlek = per plaats: wind, nat, hoogte */
export const ST = { stC: { value: new THREE.Vector4() }, stNaar: { value: new THREE.Vector2(1, 0) }, stT: { value: -9 }, stAan: { value: 0 }, stWaait: { value: 0 }, stPlek: { value: leeg } };
const f = v => v.toFixed(5);
export const VLAAG = !STIL ? '' : `uniform vec4 stC; uniform vec2 stNaar; uniform float stT, stAan, stWaait; uniform sampler2D stPlek;
vec4 stplek(vec2 p) { return texture2D(stPlek, ((p - stC.xz) / ${f(2 * RAAM)} + .5) * ${f((N - 1) / N)} + ${f(.5 / N)}); }
float stgolf(float d, float br) { return d > 0. ? exp(-d * d / (br * .6)) : exp(-d * d / (br * 5.)); }
float stvlaag(vec2 p) { vec2 q = p - stC.xz; float l = dot(q, vec2(-stNaar.y, stNaar.x)), s = dot(q, stNaar) + sin(l * .42 + stC.x) * 1.3 + sin(l * .93 + 2.) * .6, v = stT * ${f(SNEL)} - ${f(RAAM + 2)}; return stWaait * (stgolf(s - v, 2.4) + .8 * stgolf(s - v + 15., 2.) + .55 * stgolf(s - v + 27., 1.6)); }
/* hoe ver iets hier doorbuigt: 0 = niet, 1 = helemaal mee met de vlaag */
float stbuig(vec2 p) { if (stAan < .01) return 0.; float r = distance(p, stC.xz); if (r > ${f(RAAM)}) return 0.; return min(1.15, stvlaag(p) * stplek(p).r * 1.25) * stAan * (1. - smoothstep(${f(RAAM * .75)}, ${f(RAAM)}, r)) * (1. + .14 * sin(stT * 11. + p.x * 2.3 + p.y * 1.7)); }`;
/* een regel om achter het gewone wiegen te zetten: p = plaats, h = hoe hoog dit punt boven de voet zit, in meter */
export const buig = (p, h) => !STIL ? '' : ` { float sb = stbuig(${p}); if (sb > .002) { float sh = ${h}; transformed.xz += stNaar * sh * sin(sb * 1.2); transformed.y -= sh * (1. - cos(sb * 1.2)); } }`;
