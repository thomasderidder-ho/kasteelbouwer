/* Rijkere kruid- en struiklaag voor Corsica (proef, enkel actief met de vlag __kruid op corsica-kruid.html; zonder vlag verandert er niets aan de kern).
   Wat hier staat:
     1. PALET: wat er per seizoen bloeit. Vuistregel: hoogstens twee of drie blikvangers per seizoen, al de rest blijft in groen, grijs en stro.
     2. nieuwe struiken en kruiden, elk met één regel plaatsregels (zelfde schrijfwijze als leefwereld.js) en één plantvorm.
     3. TAPIJT: bloementapijten en bodembedekkers op vier soorten plekken, geschilderd in de grond en dichtbij als losse bloemen.
     4. GRAS: hooiland tot 1 m dat in stroken gemaaid wordt, en ruig gras waar niemand maait of graast.

   Bronnen (geraadpleegd 23 december 2026):
   - natte weiden op Corsica: soorten, drie lagen van 0-10, 15-30 en 40-70 cm, kleur in april en mei door boterbloem, echte koekoeksbloem en moerasorchis, nood aan maaien of begrazen
     (INPN, Cahiers d'habitats, 6420-5)
   - maquis en kastanjebos: soorten en hoogtegordels, onder meer aardbeiboom, boomheide, steenlinde, mirte, mastiek, cistus, doornbrem; nieskruid en vingerhoedskruid in open bos
     (Société botanique de France, sessie 133, Haute-Corse)
   - steeneikenbos in de heuvels: laurierachtige sneeuwbal, nieskruid, Cyclamen repandum (EUNIS G2.1216)
   - hoogtes van struiken: cistus 50-150 cm, Cytisus villosus 50-200, Genista corsica 30-100, strobloem 20-60 (gids OEC en Conservatoire botanique, 2019)
   - boomwolfsmelk tot 2 m op rotsige kust (Cahiers d'habitats 5330); affodil bloeit februari tot mei, talrijk bij zware begrazing, blad giftig voor schapen en geiten (Wikipedia,
     Asphodelus ramosus); Crocus corsicus bloeit januari tot april (Wikipedia); Cyclamen repandum maart tot mei (Cyclamen Society); C. hederifolium en herfsttijloos in de herfst
     (blog Nature of Corsica); Genista corsica mei en juni (Wikipedia); glanshaver tot 1,8 m, gebruikt als hooi (Wikipedia)
   Kleuren, precieze bloei-aandelen en de grenzen per soort zijn schattingen of algemene kennis. */
import * as THREE from 'three';
import { N, HALF, h2, klem, glad, mix, fbm, langs, RIVIER, KLOOF, perceel } from './land.js';
import { U, WOLK } from './stof.js';
import { GANG, JAAR } from './seizoen.js';
export const KRUIDRIJK = !!globalThis.__kruid;

/* ---------- 1. palet: aandeel van de bloemvlakjes dat open is ---------- */
export const BLIKVANGER = { zaai: ['vlam', 'vuur', 'varen'], regen: ['arbousier'], bloei: ['boomheide', 'wolfsmelk'], groei: ['brem', 'cistusr', 'cytisus'], oogst: ['immortelle'], droog: ['zeeajuin'] };
export const BLOEI_RIJK = {
  arbousier: { zaai: .3, regen: .5 }, boomheide: { bloei: .95, groei: .12 }, brem: { bloei: .2, groei: 1 }, cytisus: { bloei: .12, groei: .55 }, cistus: { groei: .24, oogst: .04 }, cistusr: { groei: .5, oogst: .06 },
  lavendel: { groei: .3, oogst: .08 }, immortelle: { groei: .06, oogst: .85, droog: .22 }, genista: { groei: .35, oogst: .15 }, sneeuwbal: { regen: .12, bloei: .3 }, wolfsmelk: { bloei: .75, groei: .4 },
  mirte: { oogst: .2 }, braam: { oogst: .22 }, affodil: { bloei: .75, groei: .3 }, nieskruid: { regen: .25, bloei: .8, groei: .3 }, vingerhoed: { groei: .2, oogst: .9 }, zeeajuin: { droog: 1 }, rus: {}, polgras: {}, filaria: {},
  pkussen: { groei: .12 }, pkussenb: { groei: .12 }, kussen: {}, jeneverbes: {} };
/* eigen kleurverloop, boven op de klasse: in de herfst grijs en groen in plaats van geel, zodat roest en rood van enkele soorten eruit springen */
export const TINT = {
  cistus: { zaai: [.98, .96, .86], regen: [.84, .84, .8], droog: [1.08, .94, .78] }, cistusr: { zaai: [1, .93, .84], regen: [.86, .82, .78], droog: [1.12, .92, .76] },
  lavendel: { zaai: [.92, .96, .96], droog: [1.02, .96, .86] }, immortelle: { zaai: [.98, 1, .98], regen: [.9, .92, .9], droog: [1.12, 1.02, .84] }, genista: { zaai: [.9, .96, .84], droog: [1.04, .96, .74] }, pkussen: { zaai: [1.02, .98, .84] },
  braam: { zaai: [1.25, .82, .62], regen: [1.12, .7, .62], bloei: [.95, .82, .66] }, wolfsmelk: { zaai: [.86, 1, .72], regen: [.92, 1.08, .74], bloei: [1.02, 1.12, .7], groei: [1.22, .96, .62], oogst: [1.5, .66, .46], droog: [1.2, .74, .56] },   // verliest in de zomer zijn blad: eerst roestrood
  polgras: { zaai: [1.16, 1, .8], regen: [1.02, .92, .76], bloei: [.92, .94, .7], groei: [.86, 1.06, .66], oogst: [1.28, 1.12, .8], droog: [1.5, 1.2, .82] }, rus: { zaai: [1.02, .94, .8], regen: [.95, .88, .78], groei: [.95, 1.1, .8], droog: [1.2, 1.04, .78] },
  affodil: { zaai: [.75, .9, .7], regen: [.8, 1, .8], bloei: [.9, 1.08, .85], groei: [1.05, 1.02, .75], oogst: [1.5, 1.15, .8], droog: [1.45, 1.05, .8] } };
/* rust in de kruidlaag: lage planten schuiven op naar de kleur van gras en grond in dat seizoen, zodat enkel de blikvangers afsteken. Waarde = hoe ver (0 niet, 1 geheel) */
const RUST = { pkussen: .78, pkussenb: .78, pkussenc: .75, kussen: .6, lavendel: .62, immortelle: .7, varen: .5, affodil: .6, nieskruid: .55, zeeajuin: .6, vingerhoed: .6, rus: .5, polgras: .6, genista: .55, cistus: .4, cistusr: .4, braam: .6, mastiek: .15 }, DROOGSTAAND = /pkussen|lavendel|immortelle|zeeajuin|genista|cistus/;
const gem = L => { const c = new THREE.Color(), r = [0, 0, 0]; for (const h of L) { c.set(h); r[0] += c.r / L.length; r[1] += c.g / L.length; r[2] += c.b / L.length; } return r; };
/* geeft [doelkleur, aandeel blad, aandeel bloem]; 285 = iets meer dan 255, want een plant heeft ook eigen schaduw */
export function rust(naam, s) { const w = RUST[naam]; if (!w) return null; const top = BLIKVANGER[s.sleutel]?.includes(naam), g = gem(s.gras), d = gem(s.droog), q = DROOGSTAAND.test(naam) ? .4 : .1; return [g.map((v, a) => 285 * mix(v, d[a], q)), w * (top ? .6 : 1), top ? 0 : w * .8]; }
export const KLASSE_K = { filaria: 'altijd', sneeuwbal: 'altijd', cytisus: 'struik', genista: 'struik', cistusr: 'struik', braam: 'struik', wolfsmelk: 'struik', affodil: 'struik', nieskruid: 'altijd', zeeajuin: 'struik', vingerhoed: 'struik', rus: 'struik', polgras: 'struik' };

/* ---------- 2. waar groeit wat: v vocht, b bodem, h hoogte, z zon, l licht, k kalk, g begrazing en kap (zie leefwereld.js) ---------- */
const S = (w, zout, o) => ({ w, zout, ...o }), ZUUR = [-1, -1, .15, .45], OPEN = [.55, .82, 2, 2];
export function verrijk({ HEESTER, KRUID, BLOEI, KLASSE }) { if (!KRUIDRIJK) return;
  Object.assign(HEESTER, {
    filaria1: S(1, .6, { v: [.12, .24, .6, .78], b: [.08, .2, 9, 9], h: [-9, 0, 45, 65], g: [-1, -1, .55, 1] }),
    sneeuwbal1: S(1.2, .15, { v: [.32, .46, .82, .98], b: [.2, .35, 9, 9], h: [-9, 0, 55, 80], l: [-1, -1, .75, 1.25], g: [-1, -1, .3, .7] }),
    cytisus1: S(1, .1, { v: [.33, .45, .8, .95], b: [.2, .35, 9, 9], h: [6, 16, 80, 105], l: [.1, .35, .95, 1.6], k: ZUUR, g: [-1, -1, .5, .9] }),
    genista1: S(1.2, .5, { v: [-1, .06, .42, .56], b: [-1, .04, .55, .9], h: [6, 20, 118, 135], l: OPEN, k: ZUUR, g: [-1, .05, 1.4, 2] }),
    cistusr1: S(1, .6, { v: [.06, .16, .44, .58], b: [.06, .16, .8, 1.3], h: [-9, 0, 45, 65], l: OPEN, z: [.3, .46, 2, 2], g: [-1, .06, 1.2, 2] }),
    braam1: S(.9, .2, { v: [.36, .5, .98, 1.2], b: [.3, .45, 9, 9], h: [-9, 0, 58, 80], l: [.25, .5, 2, 2], g: [-1, -1, .6, 1.1] }),
    wolfsmelk1: S(1.3, 1, { v: [-1, 0, .34, .48], b: [-1, 0, .42, .7], h: [-9, 0, 28, 44], l: [.6, .85, 2, 2], z: [.42, .56, 2, 2], g: [-1, -1, 1, 1.6] }) });
  Object.assign(HEESTER.cistus1, { w: 1.1 }); HEESTER.brem2 = { ...HEESTER.brem1, w: 1.35 }; delete HEESTER.brem1; HEESTER.mastiek1.w = HEESTER.mastiek2.w = 1; delete KRUID.asfodel1;
  Object.assign(KRUID, {
    affodil1: S(.55, .5, { v: [.12, .22, .6, .8], b: [.18, .32, 9, 9], l: OPEN, g: [.5, .78, 2, 2] }),   // enkel waar te veel geiten lopen, dus als aanwijzing te lezen
    nieskruid1: S(1.1, 0, { v: [.36, .48, .9, 1.1], b: [.15, .3, 9, 9], h: [7, 15, 95, 120], l: [-1, -1, .7, 1.05], g: [-1, -1, .9, 1.5] }),
    zeeajuin1: S(.09, 1, { v: [-1, 0, .36, .5], b: [-1, .05, .7, 1.1], h: [-9, 0, 30, 45], l: OPEN, g: [-1, 0, 2, 2] }),
    vingerhoed1: S(.45, 0, { v: [.32, .44, .85, 1], b: [.12, .25, 9, 9], h: [38, 54, 112, 128], l: [.25, .5, 2, 2], k: ZUUR, g: [-1, -1, 1, 1.6] }),
    rus1: S(3, .5, { v: [.7, .84, 3, 3], h: [-1, 0, 70, 100], l: [.3, .55, 2, 2], g: [-1, -1, 1, 1.8] }),
    polgras1: S(1, .5, { v: [.2, .32, .74, .92], b: [.14, .3, 9, 9], h: [-9, 0, 72, 95], l: [.3, .55, 2, 2], g: [-1, -1, .4, .75] }) });
  KRUID.cistus2.w = .8; KRUID.lavendel1.w = 1.3; KRUID.immortelle1.w = 1.1; KRUID.pkussen.w = .8; Object.assign(BLOEI, BLOEI_RIJK); Object.assign(KLASSE, KLASSE_K); }

/* plantvormen. t: 0 hout, 50 halm of smal blad (kleurt mee met het seizoen, valt niet uiteen), 100 bloem, 255 blad */
export function kruidsoorten({ klaar, buis, heester, kussen, kus, af, massa }) { const V = (...a) => new THREE.Vector3(...a);
  heester('filaria1', 2.1, .85, 203, 5, .22, [54, 68, 42], [80, 70, 58]); heester('sneeuwbal1', 1.9, 1.15, 211, 5, .24, [46, 64, 34], [74, 58, 46], [224, 212, 204], .3); heester('cytisus1', 1.6, .95, 223, 4, .28, [72, 90, 44], [84, 78, 46], [214, 178, 66], .42);
  heester('brem2', 1.5, .95, 233, 4, .34, [70, 86, 38], [78, 76, 44], [226, 184, 52], .6); heester('cistusr1', .95, .85, 229, 3, .4, [86, 98, 70], [72, 58, 46], [190, 104, 136], .22); heester('wolfsmelk1', 1.25, 1, 241, 4, .3, [100, 122, 68], [112, 92, 76], [176, 180, 74], .5); kussen('genista1', kus, [88, 100, 60], [210, 174, 62], .45, 17);
  { const P = [], T = []; for (let k = 0; k < 5; k++) { const a = k * 1.26 + .3, r = .85 * (.5 + .5 * h2(k, 251)), m = V(Math.cos(a) * r, .3 + .22 * h2(k, 252), Math.sin(a) * r); massa(P, T, m, .55 + .2 * h2(k, 253), .28, 251 + k); } for (let k = 0; k < 5; k++) { const a = k * 1.26 + .9, b = V(Math.cos(a) * .7, .95, Math.sin(a) * .7), e = V(Math.cos(a) * 1.5, .1, Math.sin(a) * 1.5); buis(P, T, V(Math.cos(a) * .2, .1, Math.sin(a) * .2), b, .018, .014, 3); buis(P, T, b, e, .014, .008, 3); } for (let d = 0; d < T.length / 3; d++) if (T[d * 3] && h2(d, 254) < .16) T[d * 3] = T[d * 3 + 1] = T[d * 3 + 2] = 100; af('braam1', P, T, [64, 80, 44], [104, 62, 52], [214, 196, 200]); }
  /* halm: een gebogen smal blad van twee stukken, van beide kanten zichtbaar */
  const halm = (P, T, a, r0, l, h, b, bocht) => { const c = Math.cos(a), s = Math.sin(a), p = (t, w) => { const u = r0 + l * t ** bocht; return [V(c * u - s * w, h * (t - .35 * t * t * t), s * u + c * w), V(c * u + s * w, h * (t - .35 * t * t * t), s * u - c * w)]; }, [A, B] = p(0, b), [C, D] = p(.55, b * .8), E = p(1, 0)[0]; for (const q of [[A, B, C], [B, D, C], [C, D, E]]) for (const o of [q, [q[0], q[2], q[1]]]) for (const v of o) { P.push(v.x, v.y, v.z); T.push(50); } };
  const bos = (naam, n, r0, l, h, b, bocht, blad, zaad, extra, bloem) => { const P = [], T = []; for (let k = 0; k < n; k++) { const q = h2(k, zaad); halm(P, T, k * 2.4 + q, r0 * h2(k, zaad + 1), l * (.5 + .6 * h2(k, zaad + 2)), h * (.65 + .4 * h2(k, zaad + 3)), b, bocht); } extra?.(P, T); af(naam, P, T, blad, [122, 112, 74], bloem); };
  /* tros: een dunne stengel met bloemen langs de top */
  const tros = (P, T, x, z, h, van, dik, n, zaad, los = 0) => { buis(P, T, V(x * .3, 0, z * .3), V(x, h, z), .011, .006, 3); for (let k = 0; k < n; k++) { const t = van + (1 - van) * (k + .5) / n, v = T.length, w = dik * (1.15 - .75 * (t - van) / (1 - van)), a = k * 2.4 + zaad; massa(P, T, V(x * (.3 + .7 * t) + Math.cos(a) * los * (1 - t), h * t, z * (.3 + .7 * t) + Math.sin(a) * los * (1 - t)), w, h * (1 - van) / n * .5, zaad + k); T.fill(100, v); } };
  bos('affodil1', 16, .06, .34, .42, .013, 1.4, [84, 104, 72], 301, (P, T) => { tros(P, T, .05, .02, .9, .68, .026, 4, 303); tros(P, T, .17, -.09, .7, .74, .02, 2, 309); tros(P, T, -.13, .14, .64, .76, .02, 2, 312); }, [208, 192, 182]);
  bos('zeeajuin1', 7, .04, .2, .1, .02, 1.1, [110, 104, 70], 321, (P, T) => tros(P, T, .04, .03, 1.05, .45, .032, 6, 323), [226, 220, 206]);
  bos('vingerhoed1', 14, .05, .3, .2, .035, 1, [84, 100, 62], 331, (P, T) => { tros(P, T, .06, .03, 1.05, .4, .055, 6, 333); tros(P, T, -.18, .12, .75, .45, .045, 4, 341); }, [172, 92, 134]);
  bos('rus1', 34, .16, .2, .82, .009, 1.8, [66, 88, 48], 351); bos('polgras1', 46, .16, .62, 1.12, .012, 1.9, [122, 126, 74], 361, (P, T) => { for (let k = 0; k < 4; k++) { const a = k * 1.7, h = 1.12 + .2 * h2(k, 363), m = V(Math.cos(a) * .14, h * .62, Math.sin(a) * .14); buis(P, T, V(0, 0, 0), m, .005, .004, 3); buis(P, T, m, V(Math.cos(a) * .42, h, Math.sin(a) * .42), .011, .003, 3); } });
  { const P = [], T = []; for (let k = 0; k < 5; k++) { const a = k * 1.26, r = k ? .2 : 0; massa(P, T, V(Math.cos(a) * r, .26 + .05 * h2(k, 371), Math.sin(a) * r), .24, .12, 371 + k); } for (let k = 0; k < 4; k++) { const a = k * 1.6 + .4, v = T.length; massa(P, T, V(Math.cos(a) * .13, .5 + .06 * h2(k, 375), Math.sin(a) * .13), .1, .07, 381 + k); T.fill(100, v); } af('nieskruid1', P, T, [52, 80, 48], [90, 100, 60], [150, 174, 98]); } }

/* ---------- 3. tapijten: vier soorten plekken; per seizoen [bodemkleur, sterkte, bloem 1, bloem 2, dichtheid] ----------
   weide: kort gegraasd en vrij vochtig (madelief, kamille, klaver); nat: hooiland en oever (boterbloem, koekoeksbloem, moerasorchis); schaduw: onder bomen (mos, cyclaam); droog: schrale grond en bergweide (krokus, zonneroosje, herfsttijloos) */
export const PLEK = ['weide', 'nat', 'schaduw', 'droog'];
export const TAPIJT = {
  zaai: { weide: ['#66743f', .25, '#dcd6c6', '#cbb7c4', .06], nat: ['#5c7040', .2, '#c9c2a0', '#c9c2a0', 0], schaduw: ['#4c5c34', .4, '#b98299', '#cfa9b8', .34], droog: ['#7f7a52', .2, '#a8919f', '#bba9b2', .18] },
  regen: { weide: ['#5d6f40', .25, '#dcd8ca', '#dcd8ca', .02], nat: ['#54683c', .2, '#dcd8ca', '#dcd8ca', 0], schaduw: ['#4a6232', .62, '#dcd8ca', '#dcd8ca', 0], droog: ['#6f7550', .25, '#9d8fa4', '#b0a3b4', .04] },
  bloei: { weide: ['#5f7a40', .3, '#d2cdb9', '#cbb9ba', .38], nat: ['#527238', .3, '#cdb24e', '#dcd8c4', .16], schaduw: ['#4b6a32', .62, '#b8738f', '#d4ccd0', .2], droog: ['#6c7448', .25, '#9786a0', '#b0a2b4', .32] },
  groei: { weide: ['#6f8c48', .3, '#d0cbb4', '#b8959a', .38], nat: ['#5f8642', .3, '#cfb04a', '#c48a9c', .62], schaduw: ['#54743a', .4, '#b8738f', '#d4ccd0', .24], droog: ['#8a8c50', .3, '#cdb35c', '#ded6be', .38] },
  oogst: { weide: ['#858450', .2, '#d6cfb4', '#b99a90', .12], nat: ['#74844a', .2, '#c4ae58', '#c9b7a6', .08], schaduw: ['#5b6e3a', .2, '#d6cfb4', '#d6cfb4', 0], droog: ['#a08e58', .3, '#c7ae66', '#c7ae66', .06] },
  droog: { weide: ['#a08c58', .25, '#cbb98c', '#cbb98c', 0], nat: ['#7f8448', .2, '#c3a8ae', '#cbbf9c', .05], schaduw: ['#6a6c40', .15, '#cbb98c', '#cbb98c', 0], droog: ['#ae935c', .3, '#cbb98c', '#cbb98c', 0] } };

/* ---------- 4. gras: hoogte in meter bij het begin van elk seizoen ---------- */
export const HOOG = { hooi: { zaai: .12, regen: .12, bloei: .24, groei: .8, oogst: .07, droog: .08 }, ruig: { zaai: .5, regen: .32, bloei: .42, groei: .75, oogst: .95, droog: .78 } };
export const MAAI = [.55, .95], TOP = 1.02;   // wanneer in de Groeitijd het maaien loopt, en hoe hoog het gras dan staat
const GRASKL = { zaai: ['#8a8650', '#a8986a'], regen: ['#8b8058', '#a5946c'], bloei: ['#74864a', '#98985a'], groei: ['#7c9a4c', '#b0a56c'], oogst: ['#a89a58', '#c6ac6c'], droog: ['#b89c5e', '#cdb074'] };   // halm en aar
/* hooiland blijft tot het maaien vrij van geiten; ruig gras staat op randen, oevers en bosranden waar weinig gegraasd wordt */
export const UK = { tWei: { value: null }, tTap: { value: null }, uHooi: { value: new THREE.Vector4(.1, .4, 0, 0) }, uGrA: { value: new THREE.Color() }, uGrB: { value: new THREE.Color() }, uBl0: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uBl1: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uBm0: { value: Array.from({ length: 4 }, () => new THREE.Color()) }, uBm1: { value: Array.from({ length: 4 }, () => new THREE.Color()) } };
export const GRASVELD = `uniform sampler2D tWei; uniform vec4 uHooi; float strookNr(vec2 w) { return fract((w.x * .6 + w.y * .8) / 46.) * .97; }
float grashoog(vec2 w, vec4 wei) { float hooi = strookNr(w) < uHooi.z ? .07 : uHooi.x; return wei.r * mix(uHooi.y, hooi, smoothstep(.4, .6, wei.g)); }`;
const kaart = (d, f = THREE.RGBAFormat) => { const t = new THREE.DataTexture(d, N, N, f, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
/* rekent uit waar hoog gras staat en welke plek het is, uit vocht, gebruik, schaduw en percelen */
export function maakVelden(land, K) { const W = land.leef, Q = new Uint8Array(N * N * 4), T = new Uint8Array(N * N * 4);
  for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const k = j * N + i, x = i - HALF, z = j - HALF, h = land.H[k], ny = land.nor[k * 4 + 2] / 255; if (h < 1.4 || ny < .62) continue; const v = W.lees(W.vocht, x, z), d = W.lees(W.druk, x, z), kr = K[k * 4] / 255, ak = land.vak[k * 4 + 1] / 255, pad = land.vak[k * 4 + 2] / 255, dorp = land.vak[k * 4 + 3] / 255, q = ak > .3 ? perceel(x, z) : null, vlak = glad(.7, .88, ny) * (1 - glad(.15, .5, pad)) * (1 - glad(.15, .6, dorp)), open = 1 - glad(.15, .6, kr), a = langs(RIVIER, x, z), oever = a.d - a.v[1];
    let hoog = 0, hooi = 0, akker = 0; if (q && ak > .6) { if (q.soort === 2 && q.rand > .9) { hoog = 1; hooi = 1; } else if (q.rand < 1.3) hoog = .8; if ((q.soort === 1 || q.soort === 3) && q.rand > .8) akker = 1; }
    const grp = glad(.44, .6, fbm(x * .07 + 15, z * .07 + 40, 3)); if (!hooi && ak < .5) hoog = Math.max(glad(.48, .7, v) * glad(.62, .3, d), glad(.03, .2, kr) * glad(.75, .4, kr) * glad(.55, .2, d) * .8) * grp * glad(95, 60, h); if (oever < a.v[1] * .7 + 1.4 || langs(KLOOF, x, z).d < 3) hoog = 0;
    Q[k * 4] = 255 * hoog * vlak * (hooi ? 1 : open); Q[k * 4 + 1] = 255 * hooi; if (akker) continue; const nat = hooi ? .9 : glad(.6, .82, v) * open, wei = q && q.soort !== 2 ? .9 : glad(.3, .62, d) * glad(.24, .4, v);
    T[k * 4] = 255 * klem(wei * open * (1 - nat) * vlak); T[k * 4 + 1] = 255 * nat * vlak; T[k * 4 + 2] = 255 * glad(.2, .6, kr) * glad(.28, .45, v) * glad(.62, .8, ny); T[k * 4 + 3] = 255 * klem(Math.max(glad(.42, .28, v), glad(44, 62, h) * .9) * open * (1 - nat) * (1 - wei * .7)) * vlak; }
  UK.tWei.value = kaart(Q); UK.tTap.value = kaart(T); land.wei = Q; land.tap = T; }

/* de grond: bodembedekkers als zachte vlekken, bloemen als stippen. Komt in de grondkaart die per seizoen één keer geschilderd wordt, dus kost niets tijdens het spelen */
export const GROND_KOP = 'uniform sampler2D tTap; uniform vec4 kBo[4], kBl[4]; uniform vec3 kBm[4];';
export const GROND_VERF = `{ vec4 tp = texture2D(tTap, uv); vec3 ce = cellen(vP * 4.3 + g4.rg * .6); for (int k = 0; k < 4; k++) { float d = tp[k], q = float(k); if (d < .02) continue; vec4 gr = texture2D(uRuis, vP * .037 + q * .37); float pl = smoothstep(.47, .6, gr.g * .6 + g3.b * .4);
  c = mix(c, kBo[k].rgb * (.72 + .5 * g4.g), d * kBo[k].a * smoothstep(.36, .6, g3.a * .6 + gr.r * .4)); float aan = kBl[k].a * d * pl; c = mix(c, mix(kBl[k].rgb, kBm[k], step(.62, fract(ce.z * 17.3))), smoothstep(.34, .16, ce.x) * step(1. - aan, ce.z) * .42); } }`;
export const grondU = () => ({ tTap: UK.tTap, kBo: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, kBl: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, kBm: { value: Array.from({ length: 4 }, () => new THREE.Color()) } });
const c0 = new THREE.Color(), v4 = (v, hex, a) => { c0.set(hex); v.set(c0.r, c0.g, c0.b, a); };
export const grondKleur = (ub, s) => PLEK.forEach((n, k) => { const [bo, st, b1, b2, d] = TAPIJT[s.sleutel][n]; v4(ub.kBo.value[k], bo, st); v4(ub.kBl.value[k], b1, d); ub.kBm.value[k].set(b2); });
/* maaien is te zien tot in de verte: op het hooiland volgt de grondkleur de zeis, niet het gewone verloop van het seizoen */
export const GROND_MAAI = '{ vec4 wei = texture2D(tWei, uv); if (wei.g > .5 && uHooi.w > .5) { float w = smoothstep(-.004, .004, uHooi.z - strookNr(vW.xz)); gw = uGang.w > .5 ? 1. - w : w; } }';

/* bloemen dichtbij: groepjes van vijf bloemen die net als het gras meeschuiven met de camera */
function maakBloemen(grond, Q) { const n = Q.gras > 40000 ? 15000 : Q.gras > 10000 ? 5000 : 1500, g = new THREE.InstancedBufferGeometry(), P = [], A = []; for (let b = 0; b < 5; b++) { const a = b * 2.4 + h2(b, 1), r = .08 + .4 * h2(b, 2), x = Math.cos(a) * r, z = Math.sin(a) * r, s = .026 + .016 * h2(b, 3), t = (h2(b, 4) - .5) * .7, y = .02 + .08 * h2(b, 5), q = [[-s, 0], [0, -s], [s, 0], [0, s]].map(([u, v]) => [x + u, y + u * t + s * .3, z + v]); for (const i of [0, 2, 1, 0, 3, 2]) { P.push(...q[i]); A.push(b); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('nr', new THREE.BufferAttribute(new Float32Array(A), 1)); const iG = new Float32Array(n * 4); for (let i = 0; i < n; i++) iG.set([h2(i, 31), h2(i, 32), h2(i, 33), h2(i, 34)], i * 4); g.setAttribute('iG', new THREE.InstancedBufferAttribute(iG, 4)); g.instanceCount = n;
  const uC = { value: new THREE.Vector3(0, 0, Q.grasM * .85) }, mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, UK, { uC, tNor: { value: grond.tNor } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float nr; attribute vec4 iG; uniform vec3 uC; uniform sampler2D uHoogte, tNor, tTap, uRuis; uniform vec4 uBl0[4], uBl1[4]; uniform vec3 uBm0[4], uBm1[4]; uniform float uSneeuw, uTijd; varying vec3 vK, vW; ${GANG} ${GRASVELD}`).replace('#include <begin_vertex>', `vec2 q = (fract(iG.xy - uC.xy / uC.z + .5) - .5) * uC.z, w = uC.xy + q, uv = (w + ${HALF}. + .5) / ${N}.; vec4 tp = texture2D(tTap, uv); float h = texture2D(uHoogte, uv).r, s = 0., gw = gang(vec3(w.x, h, w.y), clamp(texture2D(tNor, uv).y * 1.6 - .3, 0., 1.), iG.w * .3 - .15); vec3 kl = vec3(0.);
      for (int k = 0; k < 4; k++) { float pl = smoothstep(.47, .6, texture2D(uRuis, w * .037 + float(k) * .37).g * .6 + texture2D(uRuis, w * .09).b * .4), d = mix(uBl0[k].a, uBl1[k].a, gw) * tp[k] * pl, t = step(1. - d, fract(iG.z + float(k) * .618)); if (t > s) { s = t; float m = step(.62, fract(iG.w * 7.3 + nr * .31)); kl = mix(mix(uBl0[k].rgb, uBm0[k], m), mix(uBl1[k].rgb, uBm1[k], m), step(.5, gw)); } }
      vec4 wei = texture2D(tWei, uv); float gh = grashoog(w, wei); bool kort = strookNr(w) < uHooi.z && wei.g > .5; s *= (1. - smoothstep(.36, .5, max(abs(q.x), abs(q.y)) / uC.z)) * (.7 + .6 * iG.w) * (kort ? .0 : 1.) * step(uSneeuw, .7);
      vec3 transformed = position * s + vec3(w.x, h + .05 + gh * (.62 + .3 * fract(iG.w * 3.7 + nr * .27)), w.y); { float wi = sin(uTijd * 1.3 + w.x * .35 + w.y * .22) + .5 * sin(uTijd * 2.9 + w.x * 1.1); transformed.xz += vec2(.05, .03) * wi * (.3 + 1.6 * gh); } if (s < .05) transformed = vec3(0., -50., 0.); vW = transformed; vK = kl;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vK, vW; ${WOLK}`).replace('#include <color_fragment>', 'diffuseColor.rgb = vK;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(mat3(viewMatrix) * vec3(0., 1., 0.)), nonPerturbedNormal = normal;').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= wolk(vW);'); };
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData.uC = uC; return m; }

/* hoog gras: gekruiste kaartjes met halmen en aren, op vaste plaatsen; de shader bepaalt de hoogte uit seizoen en zeis. Kort gras wordt niet getekend */
function halmBeeld() { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.lineCap = 'round'; for (let k = 0; k < 95; k++) { const X = 6 + 244 * h2(k, 1), aar = k % 3 === 0, t = aar ? 8 + 60 * h2(k, 2) : 50 + 130 * h2(k, 2) ** .8, b = (h2(k, 4) - .5) * 46, v = 120 + 110 * h2(k, 3) | 0; x.strokeStyle = `rgb(${v},0,0)`; x.lineWidth = aar ? 2 : 3.2; x.beginPath(); x.moveTo(X, n); x.quadraticCurveTo(X, n * .55, X + b, t); x.stroke(); if (aar) { x.fillStyle = `rgb(${v},255,0)`; const q = k % 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(X + b * (1 - i * .018) + (h2(k, i + 9) - .5) * (q ? 9 : 4), t + i * (q ? 3.4 : 2.8), 2.4, 3.6, b * .02, 0, 7); x.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; }
function maakHalmen(land, grond, Q) { const st = Q.gras > 40000 ? .5 : Q.gras > 10000 ? .78 : 1, L = [], W = land.wei; for (let z = -HALF + 6; z < HALF - 6; z += st) for (let x = -HALF + 6; x < HALF - 6; x += st) { const i = Math.round(x / st), j = Math.round(z / st), X = x + (h2(i, j + 7) - .5) * st, Z = z + (h2(i + 9, j) - .5) * st, k = (Math.round(Z + HALF) * N + Math.round(X + HALF)) * 4; if (W[k] < 70 || (W[k + 1] < 128 && h2(i + 5, j + 3) > W[k] / 255 * .75)) continue; L.push(X, land.op(X, Z) - .04, Z, h2(i, j)); }
  const n = L.length / 4, g = new THREE.InstancedBufferGeometry(), P = [], uv = [], br = st * .95; for (const a of [.3, 1.87]) { const c = Math.cos(a) * br, s = Math.sin(a) * br; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(c * u, v, s * u); uv.push(u * .5 + .5, v); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('iG', new THREE.InstancedBufferAttribute(new Float32Array(L), 4)); g.instanceCount = n;
  const uVer = { value: Q.dicht < 15 ? 95 : Q.dicht < 25 ? 130 : 260 }, uOog = { value: new THREE.Vector3() }, mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, UK, { uVer, uOog, tHalm: { value: halmBeeld() } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 iG; uniform float uTijd, uVer; uniform vec3 uOog; varying vec3 vW; varying vec2 vH; varying vec4 vI; ${GRASVELD}`).replace('#include <begin_vertex>', `vec4 wei = texture2D(tWei, (iG.xz + ${HALF}. + .5) / ${N}.); float gh = grashoog(iG.xz, wei) * (.82 + .36 * iG.w), af = distance(uOog, iG.xyz); gh *= smoothstep(.16, .3, gh) * (1. - smoothstep(uVer * .8, uVer, af)); float dr = iG.w * 40., c = cos(dr), sn = sin(dr); vec3 transformed = vec3(position.x * c - position.z * sn, position.y * gh, position.x * sn + position.z * c);
      { float golf = sin(uTijd * .9 - iG.x * .22 - iG.z * .13) * .6 + .4 * sin(uTijd * 2.1 - iG.x * .7 + iG.z * .4); transformed.xz += vec2(.16, .09) * (golf + .5) * position.y * position.y * gh; } transformed += iG.xyz; if (gh < .1) transformed = vec3(0., -60., 0.); vW = transformed; vH = uv; vI = vec4(iG.w, wei.g, position.y, gh);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec2 vH; varying vec4 vI; uniform sampler2D tHalm; uniform vec3 uGrA, uGrB, uZonK; ${WOLK}`).replace('#include <map_fragment>', `{ vec4 t = texture2D(tHalm, vH); if (t.a < .4) discard; vec4 r = texture2D(uRuis, vW.xz * .05); vec3 bl = uGrA * (.8 + .5 * r.g), ar = mix(uGrB, uGrB * vec3(.92, .72, .72), smoothstep(.45, .6, r.b)); diffuseColor.rgb = mix(bl, ar, clamp(t.g / max(t.a, .4), 0., 1.) * .8 + .25 * vI.z * r.r) * (.55 + .6 * t.r) * mix(.5, 1.12, smoothstep(0., .8, vI.z)); }`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(mat3(viewMatrix) * vec3(0., 1., 0.)), nonPerturbedNormal = normal;').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= wolk(vW); reflectedLight.directDiffuse += diffuseColor.rgb * uZonK * .3 * smoothstep(0., 1., dot(normalize(vW - cameraPosition), uZon)) * vI.z * wolk(vW);'); };
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData = { uOog, n }; return m; }

export function maakKruid({ land, grond, S: Q }) { const bloemen = maakBloemen(grond, Q), halmen = maakHalmen(land, grond, Q), groep = new THREE.Group(), v = new THREE.Vector3(), ca = new THREE.Color(), cb = new THREE.Color(); groep.add(bloemen, halmen);
  const zetBl = (pl, s) => PLEK.forEach((n, k) => { const [, , b1, b2, d] = TAPIJT[s][n]; v4((pl ? UK.uBl1 : UK.uBl0).value[k], b1, d); (pl ? UK.uBm1 : UK.uBm0).value[k].set(b2); });
  /* seizoen a op plaats pl, t onderweg naar het volgende */
  const zet = (a, t, pl) => { const s = JAAR[a], n = JAAR[(a + 1) % 6], q = t * t * (3 - 2 * t); zetBl(pl, s); zetBl(1 - pl, n); let hooi = mix(HOOG.hooi[s], HOOG.hooi[n], q), maai = 0; if (s === 'groei') { hooi = mix(HOOG.hooi.groei, TOP, glad(0, MAAI[0] - .1, t)); maai = klem((t - MAAI[0]) / (MAAI[1] - MAAI[0]), 0, 1); }
    UK.uHooi.value.set(hooi, mix(HOOG.ruig[s], HOOG.ruig[n], q), maai, s === 'groei' && t > 0 ? 1 : 0); UK.uGrA.value.set(GRASKL[s][0]).lerp(ca.set(GRASKL[n][0]), q); UK.uGrB.value.set(GRASKL[s][1]).lerp(cb.set(GRASKL[n][1]), q); };
  const volg = cam => { cam.getWorldDirection(v); const l = Math.hypot(v.x, v.z) || 1, u = bloemen.userData.uC.value, d = u.z * .4; u.x = cam.position.x + v.x / l * d; u.y = cam.position.z + v.z / l * d; bloemen.visible = !groep.userData.uit && cam.position.y - land.op(u.x, u.y) < 18; halmen.userData.uOog.value.copy(cam.position); };
  return { groep, zet, volg, bloemen, halmen }; }
