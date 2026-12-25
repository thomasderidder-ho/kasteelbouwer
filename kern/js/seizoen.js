/* Kern, laag 1: de overgang tussen twee seizoenen. Er staan altijd hoogstens twee seizoenen klaar in het geheugen van de grafische kaart (plaats 0 en 1).
   Tijdens de planning staat het beeld stil in het ene en wordt het volgende in kleine stukjes klaargezet; tijdens de seizoensfase kiest elke plek en elke plant zelf
   wanneer ze overgaat. Daardoor is er tijdens de overgang niets meer te berekenen of te laden. */
import { CORSICA, WILD, PROEF, JAAR1 } from './land.js';
import { mondjaar, KUSTEN, MAAT } from './mondregels.js';
import * as THREE from 'three';
import { h2 } from './land.js';
export const JAAR = ['zaai', 'regen', 'bloei', 'groei', 'oogst', 'droog'], NAAM = { zaai: 'Zaaitijd', regen: 'Wintertijd', bloei: 'Bloeitijd', groei: 'Grastijd', oogst: 'Oogsttijd', droog: 'Droge tijd' };
/* waar begint de overgang naar het volgende seizoen? [gewicht van de hoogte, gewicht van de zonzijde]: positief = daar later, negatief = daar eerder */
const VOLGORDE = { zaai: [-.7, -.15], regen: [.55, -.4], bloei: [.75, -.35], groei: [.45, -.6], oogst: [.2, -.65], droog: [-.45, .5] };
/* waterpeil van de beek in meter tegenover het gemiddelde: hoog na de smelt, laag in de droge tijd */
const PEIL = { zaai: 0, regen: .06, bloei: .2, groei: .08, oogst: -.06, droog: -.2 };
/* Corsica: het peil volgt uit regen, verdamping en gesteente (waterloop.js) */
const LOOP = CORSICA && (!PROEF || globalThis.__kust) ? mondjaar(KUSTEN[globalThis.__mondkust ?? 'thuis'], globalThis.__mondjaar ?? 1) : null;
/* hoog water na een harde bui: zoveel meter staat de beek hoger dan gewoon (jaar1/beeld.js zet dit) */
export const HOOGWATER = { v: 0 };
export const G = { uLaag: { value: 0 }, uGang: { value: new THREE.Vector4() }, uKaal: { value: new THREE.Vector4() }, uPeil: { value: 0 }, uLijn: { value: 149 } };   // uGang: voortgang, hoogte, zon, omgekeerd; uKaal: kaal op plaats 0 en 1, bladval ja of nee
/* geeft 0 waar plaats 0 te zien is en 1 waar plaats 1 te zien is; e = eigen verschuiving van de plant, tussen -.5 en .5 */
export const GANG = `uniform vec4 uGang, uKaal; uniform float uLijn;
float gang(vec3 p, float zuid, float e) { float w = 0.; if (uGang.x >= 1.) w = 1.; else if (uGang.x > 0.) { vec2 n = texture2D(uRuis, p.xz * .017).rg, m = texture2D(uRuis, p.xz * .083).ba; float o = clamp(.5 + uGang.y * (clamp(p.y / 90., 0., 1.) - .35) + uGang.z * (zuid - .5) + (n.x - .5) * .5 + (m.x - .5) * .3 + e, 0., 1.); w = clamp((uGang.x * 1.35 - o) / .35, 0., 1.); w = w * w * (3. - 2. * w); } return uGang.w > .5 ? 1. - w : w; }`;
const klem = (v, a, b) => Math.max(a, Math.min(b, v)), glad = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const lijn = s => mix(74, globalThis.__jaar1 ? -36 : -14, s) + 75 * (1 - glad(0, .15, s));   // hoogte van de sneeuwgrens; zonder sneeuw ligt ze boven de top
const KL = ['zonK', 'hemel', 'onder', 'top', 'kim', 'wolkA', 'wolkB', 'nevel', 'tintA', 'tintB'], GE = ['zonS', 'hemelS', 'wolk0', 'wolk1', 'mist0', 'mist1', 'mist2', 'mist3', 'stralen', 'sneeuw', 'verz', 'licht', 'koud', 'peil', 'laag', 'grw', ...MAAT, 'hoog', 'richting', 'blad0', 'blad1', 'blad2', 'blad3'];
const lees = (s, zon) => { const k = c => new THREE.Color(c), b = s.bladval || [0, 0, 0, 0]; return { zonK: k(s.zonK), hemel: k(s.hemel), onder: k(s.onder), top: k(s.top), kim: k(s.kim), wolkA: k(s.wolk[2]), wolkB: k(s.wolk[3]), nevel: k(s.nevel), tintA: k(s.tint[0]), tintB: k(s.tint[1]), zonS: s.zonS, hemelS: s.hemelS, wolk0: s.wolk[0], wolk1: s.wolk[1], mist0: s.mist[0], mist1: s.mist[1], mist2: s.mist[2], mist3: s.mist[3], stralen: s.stralen, sneeuw: s.sneeuw, verz: s.verz, licht: s.licht, koud: s.kaal ? .8 : 0, peil: LOOP ? LOOP[s.sleutel].peil : PEIL[s.sleutel], laag: LOOP?.[s.sleutel].laag ?? 0, grw: LOOP?.[s.sleutel].grw ?? 1, ...Object.fromEntries(MAAT.map(m => [m, LOOP?.[s.sleutel][m] ?? 0])), hoog: zon[0], richting: zon[1], blad0: b[0], blad1: b[1], blad2: b[2], blad3: b[3] }; };
export function maakMenger(SFEREN, ZON = {}) { for (const n of JAAR) SFEREN[n].sleutel = n; SFEREN.regen.bladvan = SFEREN.zaai; SFEREN.bloei.bladvan = SFEREN.groei; const V = Object.fromEntries(JAAR.map(n => [n, lees(SFEREN[n], ZON[n] ?? SFEREN[n].zon)])), uit = lees(SFEREN.zaai, [0, 0]);
  /* één beeldinstelling tussen seizoen a en het volgende */
  const f = (a, t) => { const A = V[JAAR[a]], B = V[JAAR[(a + 1) % 6]], q = t * t * (3 - 2 * t); for (const k of KL) uit[k].copy(A[k]).lerp(B[k], q); for (const k of GE) uit[k] = mix(A[k], B[k], q);
    uit.sneeuw = B.sneeuw > A.sneeuw ? mix(A.sneeuw, B.sneeuw, glad(.25, 1, t)) : mix(A.sneeuw, B.sneeuw, glad(0, .9, t)); uit.hoog += Math.sin(t * Math.PI) * Math.abs(B.richting - A.richting) / 180 * 16; uit.blad3 = mix(A.blad3, B.blad3, B.blad3 > A.blad3 ? glad(.35, 1, t) : t); return uit; }; /* enkel het water van een ander seizoen */ f.water = (s, n, k) => { for (const m of ['peil', 'laag', ...MAAT]) s[m] = mix(s[m], V[n][m], k); }; return f; }
export const zetGang = (a, t, plaats, kaal) => { const [h, z] = VOLGORDE[JAAR[a]]; G.uGang.value.set(t, h, z, plaats); G.uKaal.value.set(kaal[0], kaal[1], kaal[1 - plaats] > kaal[plaats] ? 1 : 0, 0); };   // plaats = waar seizoen a staat
/* akkers: jong graan groeit op, kleurt geel en wordt in stroken gemaaid; stro, schoven en hooi verschijnen waar gemaaid is */
export const strook = (x, z) => { const f = (x * .6 + z * .8) / 46; return (f - Math.floor(f)) * .97; };
export const HALM = `uniform vec4 uHalm; float halm(vec3 o) { float r = fract(sin(dot(o.xz, vec2(12.9898, 78.233))) * 43758.5453), f = fract((o.x * .6 + o.z * .8) / 46.) * .97; return step(uHalm.y, f) * step(f, uHalm.w) * smoothstep(r * .4, r * .4 + .6, uHalm.x) * uHalm.z; }`;   // groei, gemaaid tot, hoogte, verschenen tot
export function maakAkkers(O) { const groen = new THREE.Color('#a3b862'), geel = new THREE.Color('#d9ac58'), n = Object.fromEntries(['hooi', 'schoof'].map(k => [k, Array.from({ length: O[k].count }, (_, i) => strook(O[k].instanceMatrix.array[i * 16 + 12], O[k].instanceMatrix.array[i * 16 + 14]))])), H = m => m.material.userData.uHalm.value;
  const zet = (m, g, maai, hoog, sinds) => { m.visible = g > 0 && maai < 1 && sinds > 0; H(m).set(g, maai, hoog, sinds); }, tel = (k, f) => { let c = 0; while (c < n[k].length && n[k][c] < f) c++; O[k].count = c; O[k].visible = O[k].count > 0; };
  return (a, t) => { const s = JAAR[a]; let jong = [0, 0, 1, 0], koren = [0, 0, 1, 0], sch = 0, hooi = 0, rijp = 0;
    if (s === 'bloei') jong = [glad(.2, 1, t), 0, 1, 1]; else if (s === 'groei') { rijp = glad(.25, .7, t); jong = [1, klem((t - .72) / .26, 0, 1), 1 + 1.25 * glad(.05, .6, t), 1]; koren = [glad(.1, .65, t), 0, 1, 1]; if (t <= 0) koren[3] = 0; sch = klem((t - .78) / .21, 0, 1); hooi = klem((t - .6) / .38, 0, 1); }
    else if (s === 'oogst') { rijp = 1; jong[0] = 0; koren = [1, klem((t - .08) / .5, 0, 1), 1, 1]; sch = 1 - klem((t - .3) / .55, 0, 1); hooi = 1 - klem((t - .4) / .58, 0, 1); }
    zet(O.jong, ...jong); zet(O.koren, ...koren); O.koren.castShadow = koren[0] > .6; O.jong.material.color.copy(groen).lerp(geel, rijp); O.koren.material.color.copy(groen).lerp(geel, rijp); zet(O.stro, hooi > 0 ? 1 : 0, 0, 1, hooi); tel('schoof', sch); tel('hooi', hooi); }; }
