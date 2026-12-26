/* Rijkere kruid- en struiklaag voor Corsica (proef, enkel actief met de vlag __kruid op corsica-kruid.html; zonder vlag verandert er niets aan de kern).
   Wat hier staat:
     1. PALET: wat er per seizoen bloeit. Vuistregel: hoogstens twee of drie blikvangers per seizoen, al de rest blijft in groen, grijs en stro.
     2. nieuwe struiken en kruiden, elk met één regel plaatsregels (zelfde schrijfwijze als leefwereld.js) en één plantvorm.
     3. TAPIJT: bloementapijten en bodembedekkers op vier soorten plekken, geschilderd in de grond en dichtbij als losse bloemen.
     4. GRAS: hooiland tot 1 m dat in banen gemaaid wordt, en ruig gras waar niemand maait of graast. Wat niet gemaaid wordt, waait plat in de herfststorm.
     5. SPREID: planten staan in clusters rond een moederplant; hoe ver het zaad komt, verschilt per soort.
     6. LEVEN: wanneer blad verdort en verdwijnt, en welke stengels als donker silhouet blijven staan.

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
   - zaadverspreiding: kuiflavendel, 90 % binnen 30 cm en hoogstens 1 m, verder enkel via schapen (Seed Science Research, Lavandula stoechas subsp. pedunculata); toorts, helft binnen 1 m,
     hoogstens 11 m, stengel blijft vaak de winter door staan, verdwijnt enkele jaren na verstoring (USDA Forest Service, FEIS, Verbascum thapsus)
   - platgewaaid hooi: door regen, wind, hagel en uitgesteld maaien; nieuwe scheuten groeien door de liggende massa (Iowa State University Extension, 2008)
   Kleuren, precieze bloei-aandelen en de grenzen per soort zijn schattingen of algemene kennis. */
import { VLAAG, buig } from './stilvlaag.js';
import { inKuil } from './kuilen.js';
import { kruidvormen } from './habitus.js';
import * as THREE from 'three';
import { JAAR1, h2, klem, glad, mix, fbm, langs, RIVIER, KLOOF, perceel } from './land.js';
import { PLEKKEN } from './jaar1/plekken.js';
import { U, WOLK, KUILGAT, GEULGAT, GEULEN } from './stof.js';
import { X0, Z0, X1, Z1, NX, NZ, UV } from './maat.js';
import { GANG, JAAR } from './seizoen.js';
export const KRUIDRIJK = !!globalThis.__kruid;

/* ---------- 1. palet: aandeel van de bloemvlakjes dat open is ---------- */
export const BLIKVANGER = { zaai: ['vlam', 'vuur', 'varen'], regen: ['arbousier'], bloei: ['boomheide', 'wolfsmelk'], groei: ['brem', 'cistusr', 'cytisus'], oogst: ['immortelle'], droog: ['zeeajuin'] };
export const BLOEI_RIJK = {
  taxus: { zaai: .8, regen: .3 },
  arbousier: { zaai: .3, regen: .5 }, boomheide: { bloei: .95, groei: .12 }, brem: { bloei: .2, groei: 1 }, cytisus: { bloei: .12, groei: .55 }, cistus: { groei: .24, oogst: .04 }, cistusr: { groei: .5, oogst: .06 },
  lavendel: { bloei: .15, groei: .6, oogst: .1 }, immortelle: { groei: .06, oogst: .85, droog: .22 }, genista: { groei: .35, oogst: .15 }, sneeuwbal: { regen: .12, bloei: .3 }, wolfsmelk: { bloei: .75, groei: .4 },
  mirte: { oogst: .2 }, braam: { oogst: .22 }, affodil: { bloei: .75, groei: .3 }, nieskruid: { regen: .25, bloei: .8, groei: .3 }, vingerhoed: { groei: .2, oogst: .9 }, zeeajuin: { droog: 1 }, rus: {}, polgras: {}, filaria: {}, toorts: { groei: .15, oogst: .8, droog: .1 }, distel: { groei: .1, oogst: .75 }, kardoen: { groei: .3, oogst: .9 },
  pkussen: { groei: .12 }, pkussenb: { groei: .12 }, kussen: {}, jeneverbes: {} };
/* eigen kleurverloop, boven op de klasse: in de herfst grijs en groen in plaats van geel, zodat roest en rood van enkele soorten eruit springen */
export const TINT = {
  /* wintergroene struiken en bomen: ze houden hun blad, maar lopen in de Bloeitijd en Grastijd licht uit en worden in de winter dof. Zonder dat zijn ze het hele jaar gelijk (nagekeken op 25 december 2026, alle soorten in zes seizoenen).
     Kermeseik, mastiek, johannesbrood en aardbeiboom lopen brons tot rossig uit; het blad van sneeuwbal en mirte kleurt in de kou wat rood. Algemene plantenkennis, de getallen zijn op het oog */
  kermeseik: { zaai: [.98, 1, .86], regen: [.88, .94, .84], bloei: [1.08, 1.04, .82], groei: [1.16, 1.2, .84], oogst: [1.06, 1.08, .84], droog: [1.04, .98, .8] }, filaria: { regen: [.86, .92, .86], bloei: [1, 1.08, .82], groei: [1.2, 1.3, .82], oogst: [1.02, 1.06, .84], droog: [1.02, .98, .8] },
  sneeuwbal: { zaai: [1, .98, .84], regen: [1.04, .9, .8], bloei: [.94, .98, .82], groei: [1.08, 1.17, .82], oogst: [1.02, 1.06, .84] }, jeneverbes: { regen: [.86, .92, .96], bloei: [.92, .98, .9], groei: [1.08, 1.14, .88], droog: [1.02, .98, .84] },
  mastiek: { zaai: [1.06, .96, .78], regen: [.98, .86, .78], bloei: [1.14, .96, .74], groei: [1.22, 1.26, .8], oogst: [1.02, 1.06, .82] }, mirte: { zaai: [.98, .98, .82], regen: [1, .88, .78], bloei: [.98, .98, .8], groei: [1.18, 1.26, .8], oogst: [1.02, 1.06, .84] },
  steeneik: { regen: [.88, .92, .88], bloei: [.98, .98, .84], groei: [1.28, 1.26, .94], oogst: [1, 1.02, .88], droog: [1.02, .98, .86] }, johannesbrood: { bloei: [.96, .98, .82], groei: [1.12, 1.18, .8], oogst: [1.02, 1.04, .82], zaai: [1.16, .96, .72] }, laurier: { regen: [.88, .92, .84], groei: [1.2, 1.32, .78], oogst: [1.02, 1.08, .82] },
  arbousier: { bloei: [1.02, 1, .8], groei: [1.14, 1.1, .8], oogst: [1.04, 1.06, .82] }, aleppoden: { regen: [.9, .96, .9], groei: [1.16, 1.24, .8], oogst: [1.02, 1.06, .82], droog: [1.06, 1, .8] },
  taxus: { zaai: [.92, 1, .88], regen: [.86, .94, .86], bloei: [.94, 1.02, .86], groei: [1.05, 1.14, .9], oogst: [.98, 1.04, .88], droog: [.94, 1, .86] },   // blijft het hele jaar groen; in de winter het donkerst

  cistus: { zaai: [.98, .96, .86], regen: [.84, .84, .8], droog: [1.08, .94, .78] }, cistusr: { zaai: [1, .93, .84], regen: [.86, .82, .78], droog: [1.12, .92, .76] },
  lavendel: { zaai: [.92, .96, .96], droog: [1.02, .96, .86] }, immortelle: { zaai: [.98, 1, .98], regen: [.9, .92, .9], droog: [1.12, 1.02, .84] }, genista: { zaai: [.9, .96, .84], droog: [1.04, .96, .74] }, pkussen: { zaai: [1.02, .98, .84] },
  braam: { zaai: [1.25, .82, .62], regen: [1.12, .7, .62], bloei: [.95, .82, .66] }, wolfsmelk: { zaai: [.86, 1, .72], regen: [.92, 1.08, .74], bloei: [1, 1.12, .72], groei: [1, 1.04, .68], oogst: [1.5, .66, .46], droog: [1.2, .74, .56] },   // verliest in de zomer zijn blad: eerst roestrood
  polgras: { zaai: [1.16, 1, .8], regen: [1.02, .92, .76], bloei: [.92, .94, .7], groei: [.86, 1.06, .66], oogst: [1.28, 1.12, .8], droog: [1.5, 1.2, .82] }, rus: { zaai: [1.02, .94, .8], regen: [.95, .88, .78], groei: [.95, 1.1, .8], droog: [1.2, 1.04, .78] },
  affodil: { zaai: [.75, .9, .7], regen: [.8, 1, .8], bloei: [.9, 1.08, .85], groei: [1.05, 1.02, .75], oogst: [1.5, 1.15, .8], droog: [1.45, 1.05, .8] } };
/* rust in de kruidlaag: lage planten schuiven op naar de kleur van gras en grond in dat seizoen, zodat enkel de blikvangers afsteken. Waarde = hoe ver (0 niet, 1 geheel) */
const RUST = { pkussen: .78, pkussenb: .78, pkussenc: .75, kussen: .6, lavendel: .62, immortelle: .7, varen: .5, affodil: .6, nieskruid: .55, zeeajuin: .6, vingerhoed: .6, rus: .5, polgras: .6, toorts: .5, distel: .5, kardoen: .6, genista: .55, cistus: .4, cistusr: .4, braam: .6, mastiek: .15 }, DROOGSTAAND = /pkussen|lavendel|immortelle|zeeajuin|genista|cistus/;
const gem = L => { const c = new THREE.Color(), r = [0, 0, 0]; for (const h of L) { c.set(h); r[0] += c.r / L.length; r[1] += c.g / L.length; r[2] += c.b / L.length; } return r; };
/* geeft [doelkleur, aandeel blad, aandeel bloem]; 285 = iets meer dan 255, want een plant heeft ook eigen schaduw */
export function rust(naam, s) { const w = RUST[naam]; if (!w) return null; const top = BLIKVANGER[s.sleutel]?.includes(naam), g = gem(s.gras), d = gem(s.droog), q = DROOGSTAAND.test(naam) ? .4 : .1; return [g.map((v, a) => 285 * mix(v, d[a], q)), w * (top ? .6 : 1), top ? 0 : w * .8]; }
export const KLASSE_K = { taxus: 'altijd', filaria: 'altijd', sneeuwbal: 'altijd', cytisus: 'struik', genista: 'struik', cistusr: 'struik', braam: 'struik', wolfsmelk: 'struik', affodil: 'struik', nieskruid: 'altijd', zeeajuin: 'struik', vingerhoed: 'struik', rus: 'struik', polgras: 'struik', toorts: 'struik', distel: 'struik', kardoen: 'struik' };
/* levensloop per seizoen: [hoogte van het blad, hoogte van stengel en bloemhoofd, hoe dor het blad is, hoe donker het silhouet is], alles van 0 tot 1.
   Stevige stengels (toorts, distel, vingerhoed, affodil) blijven staan nadat het blad weg is; slappe kruiden zakken in tot er niets overblijft */
export const LEVEN = {
  affodil: { zaai: [0, .6, 1, 1], regen: [.35, 0, 0, 0], bloei: [1, 1, 0, 0], groei: [.9, 1, .35, .3], oogst: [.25, 1, 1, .9], droog: [0, .92, 1, 1] },
  zeeajuin: { zaai: [.3, .9, 0, .9], regen: [1, 0, 0, 0], bloei: [1, 0, .1, 0], groei: [.6, 0, .7, 0], oogst: [0, 0, 1, 0], droog: [0, 1, 0, 0] },
  vingerhoed: { zaai: [.6, 1, .4, 1], regen: [.4, .92, .6, 1], bloei: [.6, .5, 0, 1], groei: [1, .7, 0, 0], oogst: [.9, 1, .2, 0], droog: [.4, 1, .8, .85] },
  toorts: { zaai: [.7, 1, .25, 1], regen: [.6, 1, .35, 1], bloei: [.8, .75, 0, 1], groei: [1, .6, 0, 0], oogst: [1, 1, .1, 0], droog: [.5, 1, .7, .85] },
  distel: { zaai: [.6, 1, 1, 1], regen: [.25, .92, 1, 1], bloei: [.45, .35, 0, .9], groei: [.95, .75, 0, .1], oogst: [1, 1, .25, 0], droog: [.85, 1, .9, .7] },
  nieskruid: { zaai: [.9, 0, .2, 0], regen: [.95, .8, 0, 0], bloei: [1, 1, 0, 0], groei: [1, 1, .05, .1], oogst: [.95, .9, .2, .6], droog: [.85, .5, .4, .9] },
  varen: { zaai: [1, 1, .4, 0], regen: [.4, .4, .95, 1], bloei: [.14, .14, 1, 1], groei: [1, 1, 0, 0], oogst: [1, 1, .05, 0], droog: [.95, .95, .35, 0] },
  lavendel: { zaai: [.82, 1, .35, .9], regen: [.76, 1, .4, 1], bloei: [.86, 1, .1, .6], oogst: [1, 1, .1, .5], droog: [.88, 1, .35, .8] },
  immortelle: { zaai: [.8, 1, .35, .9], regen: [.75, 1, .35, 1], bloei: [.85, 1, 0, .7], droog: [.88, 1, .35, .6] },
  cistus: { zaai: [1, 1, .2, .3], regen: [1, 1, .2, .5], droog: [1, 1, .3, .5] }, rus: { zaai: [.95, 1, .5, 1], regen: [.85, 1, .7, 1], bloei: [.9, 1, .35, 1], droog: [1, 1, .4, 1] },
  polgras: { zaai: [1, 1, .4, .6], regen: [.92, 1, .55, .9], bloei: [.92, 1, .3, .9] }, pkussen: { zaai: [.55, 1, .6, .6], regen: [.5, 1, .55, .8], bloei: [.8, 1, .1, .5], droog: [.65, 1, .55, .5] },
  pkussenc: { zaai: [.8, 1, .4, .5], regen: [.75, 1, .4, .8], bloei: [.9, 1, .1, .4], droog: [.85, 1, .4, .4] } };
const LOS = /affodil|zeeajuin|vingerhoed|toorts|distel|kardoen|nieskruid/, DOR = [98, 80, 54], DOOD = [36, 29, 24], STEEL = [78, 92, 54];   // LOS: stengel en blad gaan elk hun eigen weg
/* past de levensloop toe op één hoekpunt. k = soort hoekpunt (0 hout of steel, 50 halm, 100 bloem, 255 blad); geeft de hoogte terug en past de kleur aan */
export const leef = (naam, s) => { const L = LEVEN[naam]?.[s.sleutel]; if (!L) return null; if (L.length === 1) return { hoogte: k => k ? L[0] : 1, kleur() {} };   /* struik of boom die zijn blad verliest: het hout blijft */ const los = LOS.test(naam), [b, st, dor, dood] = L; return { hoogte: k => los && (k === 0 || k === 100) ? st : b, kleur: (kl, o, k) => { const w = k === 0 || k === 100 ? dood * (los || k ? .95 : 0) : dor * .75, D = k === 0 || k === 100 ? DOOD : DOR; if (los && k === 0) for (let a = 0; a < 3; a++) kl[o + a] = STEEL[a]; for (let a = 0; a < 3; a++) kl[o + a] += (D[a] - kl[o + a]) * w; } }; };
/* uitzaaien en groepsvorm: zie groep.js */
export { SPREID, afstand } from './groep.js';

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
  Object.assign(HEESTER.cistus1, { w: 1.1 }); HEESTER.brem2 = { ...HEESTER.brem1, w: 1.55 }; delete HEESTER.brem1; HEESTER.mastiek1.w = HEESTER.mastiek2.w = 1; delete KRUID.asfodel1;
  Object.assign(KRUID, {
    affodil1: S(.55, .5, { v: [.12, .22, .6, .8], b: [.18, .32, 9, 9], l: OPEN, g: [.5, .78, 2, 2] }),   // enkel waar te veel geiten lopen, dus als aanwijzing te lezen
    nieskruid1: S(1.1, 0, { v: [.36, .48, .9, 1.1], b: [.15, .3, 9, 9], h: [7, 15, 95, 120], l: [-1, -1, .7, 1.05], g: [-1, -1, .9, 1.5] }),
    zeeajuin1: S(.09, 1, { v: [-1, 0, .36, .5], b: [-1, .05, .7, 1.1], h: [-9, 0, 30, 45], l: OPEN, g: [-1, 0, 2, 2] }),
    vingerhoed1: S(1.8, 0, { v: [.32, .44, .85, 1], b: [.12, .25, 9, 9], h: [38, 54, 112, 128], l: [.25, .5, 2, 2], k: ZUUR, g: [-1, -1, 1, 1.6] }),
    toorts1: S(.6, .3, { v: [.08, .2, .52, .68], b: [.08, .2, 9, 9], h: [-9, 0, 90, 115], l: OPEN, g: [.2, .4, 2, 2] }), distel1: S(.6, .6, { v: [.04, .14, .46, .62], b: [.1, .22, 9, 9], h: [-9, 0, 70, 95], l: OPEN, g: [.36, .6, 2, 2] }), kardoen1: S(.5, .6, { v: [.08, .2, .55, .7], b: [.24, .4, 9, 9], h: [-9, 0, 45, 70], l: OPEN, g: [.3, .55, 2, 2] }),   // op omgewoelde of begraasde grond; geiten laten ze staan
    rus1: S(7, .5, { v: [.7, .84, 3, 3], h: [-1, 0, 70, 100], l: [.3, .55, 2, 2], g: [-1, -1, 1, 1.8] }),
    polgras1: S(1, .5, { v: [.2, .32, .74, .92], b: [.14, .3, 9, 9], h: [-9, 0, 72, 95], l: [.3, .55, 2, 2], g: [-1, -1, .4, .75] }) });
  /* in jaar 1 lopen er nog amper geiten: enkele affodillen op open grond, een zeldzame toorts of distel */
  if (JAAR1) { Object.assign(KRUID.affodil1, { w: .3, g: null }); Object.assign(KRUID.toorts1, { w: .05, g: null }); Object.assign(KRUID.distel1, { w: .09, g: null }); Object.assign(KRUID.kardoen1, { w: .07, g: null }); }
  KRUID.cistus2.w = .8; KRUID.lavendel1.w = 1.3; KRUID.immortelle1.w = 1.1; KRUID.pkussen.w = .8; Object.assign(BLOEI, BLOEI_RIJK); Object.assign(KLASSE, KLASSE_K); }

/* plantvormen. t: 0 hout, 50 halm of smal blad (kleurt mee met het seizoen, valt niet uiteen), 100 bloem, 255 blad */
export function kruidsoorten({ klaar, buis, heester, kussen, kus, af, massa }) { const V = (...a) => new THREE.Vector3(...a);
  kussen('genista1', kus, [88, 100, 60], [210, 174, 62], .45, 17);
  kruidvormen({ buis, af, kus }); }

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
export const MAAI = [.35, .95], TOP = 1.02;   // wanneer in de Grastijd het maaien loopt, en hoe hoog het gras dan staat
const GRASKL = { zaai: ['#8a8650', '#a8986a'], regen: ['#8b8058', '#a5946c'], bloei: ['#74864a', '#98985a'], groei: ['#7c9a4c', '#b0a56c'], oogst: ['#a89a58', '#c6ac6c'], droog: ['#b89c5e', '#cdb074'] };   // halm en aar
/* hooiland blijft tot het maaien vrij van geiten; ruig gras staat op randen, oevers en bosranden waar weinig gegraasd wordt */
export const UK = { tWei: { value: null }, tTap: { value: null }, uHooi: { value: new THREE.Vector4(.1, .4, 0, 0) }, uWild: { value: new THREE.Vector2(1, 0) }, uLeg: { value: new THREE.Vector3() }, uPlan: { value: new THREE.Vector4(2.2, 46, 1, .12) }, uGrA: { value: new THREE.Color() }, uGrB: { value: new THREE.Color() }, uBl0: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uBl1: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uBm0: { value: Array.from({ length: 4 }, () => new THREE.Color()) }, uBm1: { value: Array.from({ length: 4 }, () => new THREE.Color()) } };
/* maaien: maaiers stappen schuin achter elkaar in de richting (.6, .8), elk in een eigen baan. uPlan = breedte van de baan, lengte van het stuk per man, aantal banen per man, hoe schuin de rij loopt.
   uHooi = hoogte hooi, hoogte ruig gras, hoe ver het maaien staat, bezig of niet. uWild = hoogte van niet gemaaid hooi, kracht van de storm. uLeg = deel dat plat ligt: niet gemaaid hooi, ruig gras, zomerstorm */
export const GRASVELD = `uniform sampler2D tWei; uniform vec4 uHooi, uPlan; uniform vec2 uWild; uniform vec3 uLeg;
float strookNr(vec2 w) { float u = (w.x * .6 + w.y * .8) / uPlan.y, b = floor((w.y * .6 - w.x * .8) / uPlan.x + .001), p = floor(b / uPlan.z); return ((b - p * uPlan.z + fract(u)) / uPlan.z * (1. - uPlan.w) + uPlan.w * mod(p, 6.) / 6.) * .97; }
float grashoog(vec2 w, vec4 wei) { float hooi = wei.b > .5 ? uWild.x : strookNr(w) < uHooi.z ? .07 : uHooi.x; return wei.r * (1. - .85 * wei.a) * mix(uHooi.y, hooi, smoothstep(.4, .6, wei.g)); }
float ligt(vec2 w, float deel) { if (deel < .01) return 0.; float n = texture2D(uRuis, w * .031).r * .6 + texture2D(uRuis, w * .11).b * .4, g = .7 - .48 * deel; return smoothstep(g - .05, g + .05, n); }
float plat(vec2 w, vec4 wei) { return ligt(w, max(uLeg.z * (.5 + .5 * wei.g), wei.g > .5 ? (wei.b > .5 ? uLeg.x : 0.) : uLeg.y)); }
const vec2 WIND = vec2(-.83, .56);`;
/* zelfde regel als strookNr, voor de thread die de maaiers animeert: wanneer (0 tot 1) deze plek gemaaid wordt */
const plan = () => UK.uPlan.value, rest = (v, n) => v - Math.floor(v / n) * n;
export const maaiNr = (x, z) => { const { x: br, y: st, z: nb, w: sch } = plan(), b = Math.floor((z * .6 - x * .8) / br + .001), p = Math.floor(b / nb); return ((b - p * nb + rest((x * .6 + z * .8) / st, 1)) / nb * (1 - sch) + sch * rest(p, 6) / 6) * .97; };
/* waar de maaiers staan bij voortgang m (0 tot 1): [{ nr, x, z, rx, rz, baan }]; nr blijft bij dezelfde man, het zwad valt links van hem. maaiplan({ tempo: .3, duur: 48 }) kiest het stuk zo dat een man .3 m per seconde vordert in 48 s maaien; trager stappen vraagt dus meer maaiers */
export const maaiers = (land, m, vak = [-110, 20, 95, 125]) => { const { x: br, y: st, z: nb, w: sch } = plan(), W = land.wei, uit = [], hoek = [[vak[0], vak[1]], [vak[2], vak[1]], [vak[0], vak[3]], [vak[2], vak[3]]], U0 = hoek.map(([x, z]) => (x * .6 + z * .8) / st), P0 = hoek.map(([x, z]) => (z * .6 - x * .8) / br / nb);
  for (let p = Math.floor(Math.min(...P0)); p <= Math.max(...P0); p++) { const q = (m / .97 - sch * rest(p, 6) / 6) / (1 - sch) * nb; if (q < 0 || q >= nb) continue; const b = Math.floor(q), f = q - b, v = (p * nb + b + .5) * br; for (let k = Math.floor(Math.min(...U0)); k <= Math.max(...U0); k++) { const u = (k + f) * st, x = u * .6 - v * .8, z = u * .8 + v * .6, i = (Math.round(klem(z - Z0, 0, NZ - 1)) * NX + Math.round(klem(x - X0, 0, NX - 1))) * 4; if (W[i + 1] > 128 && W[i + 2] < 128 && W[i] > 100) uit.push({ nr: (p + 500) * 100 + k + 50, x, z, rx: .6, rz: .8, baan: b }); } } return uit; };
const kaart = (d, f = THREE.RGBAFormat) => { const t = new THREE.DataTexture(d, NX, NZ, f, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
/* rekent uit waar hoog gras staat en welke plek het is, uit vocht, gebruik, schaduw en percelen */
export function maakVelden(land, K) { const W = land.leef, Q = new Uint8Array(NX * NZ * 4), T = new Uint8Array(NX * NZ * 4);
  for (let j = 2; j < NZ - 2; j++) for (let i = 2; i < NX - 2; i++) { const k = j * NX + i, x = i + X0, z = j + Z0, h = land.H[k], ny = land.nor[k * 4 + 2] / 255; if (h < 1.4 || ny < .62) continue; const v = W.lees(W.vocht, x, z), d = W.lees(W.druk, x, z), kr = K[k * 4] / 255, ak = land.vak[k * 4 + 1] / 255, pad = land.vak[k * 4 + 2] / 255, dorp = land.vak[k * 4 + 3] / 255, q = ak > .3 ? perceel(x, z) : null, vlak = glad(.7, .88, ny) * (1 - glad(.15, .5, pad)) * (1 - glad(.15, .6, dorp)), open = 1 - glad(.15, .6, kr), a = langs(RIVIER, x, z), oever = a.d - a.v[1];
    let hoog = 0, hooi = 0, akker = 0; if (q && ak > .6) { if (q.soort === 2 && q.rand > .9) { hoog = 1; hooi = 1; } else if (q.rand < 1.3) hoog = .8; if ((q.soort === 1 || q.soort === 3) && q.rand > .8) akker = 1; }
    const grp = glad(.44, .6, fbm(x * .07 + 15, z * .07 + 40, 3)); if (!hooi && ak < .5) hoog = Math.max(glad(.48, .7, v) * glad(.62, .3, d), glad(.03, .2, kr) * glad(.75, .4, kr) * glad(.55, .2, d) * .8) * grp * glad(95, 60, h); if (oever < a.v[1] * .7 + 1.4 || langs(KLOOF, x, z).d < 3) hoog = 0;
    if (JAAR1) for (const p of PLEKKEN) hoog *= glad(19, 31, Math.hypot(x - p.x, z - p.z));   // op de drie kampplekken staat geen hoog gras: daar moet je mensen en bouwsels zien
    Q[k * 4] = 255 * hoog * vlak * (hooi ? 1 : open); Q[k * 4 + 1] = 255 * hooi; if (akker || globalThis.__kust && a.d < 16 && h < a.v[0] + .45 || globalThis.__kust && inKuil(x, z, .3)) continue; /* in de bedding van de rivier bloeit niets */ const nat = hooi ? .9 : glad(.6, .82, v) * open, wei = q && q.soort !== 2 ? .9 : glad(.3, .62, d) * glad(.24, .4, v);
    T[k * 4] = 255 * klem(wei * open * (1 - nat) * vlak); T[k * 4 + 1] = 255 * nat * vlak; T[k * 4 + 2] = 255 * glad(.2, .6, kr) * glad(.28, .45, v) * glad(.62, .8, ny); T[k * 4 + 3] = 255 * klem(Math.max(glad(.42, .28, v), glad(44, 62, h) * .9) * open * (1 - nat) * (1 - wei * .7)) * vlak; }
  UK.tWei.value?.dispose(); UK.tWei.value = kaart(Q); UK.tTap.value = kaart(T); land.wei = Q; land.tap = T; }

/* de grond: bodembedekkers als zachte vlekken, bloemen als stippen. Komt in de grondkaart die per seizoen één keer geschilderd wordt, dus kost niets tijdens het spelen */
export const GROND_KOP = 'uniform sampler2D tTap; uniform vec4 kBo[4], kBl[4]; uniform vec3 kBm[4];';
export const GROND_VERF = `{ vec4 tp = texture2D(tTap, uv); vec3 ce = cellen(vP * 4.3 + g4.rg * .6); for (int k = 0; k < 4; k++) { float d = tp[k], q = float(k); if (d < .02) continue; vec4 gr = texture2D(uRuis, vP * .037 + q * .37); float pl = smoothstep(.47, .6, gr.g * .6 + g3.b * .4);
  c = mix(c, kBo[k].rgb * (.72 + .5 * g4.g), d * kBo[k].a * smoothstep(.36, .6, g3.a * .6 + gr.r * .4)); float aan = kBl[k].a * d * pl; c = mix(c, mix(kBl[k].rgb, kBm[k], step(.62, fract(ce.z * 17.3))), smoothstep(.34, .16, ce.x) * step(1. - aan, ce.z) * .42); } }`;
export const grondU = () => ({ tTap: UK.tTap, kBo: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, kBl: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, kBm: { value: Array.from({ length: 4 }, () => new THREE.Color()) } });
const c0 = new THREE.Color(), v4 = (v, hex, a) => { c0.set(hex); v.set(c0.r, c0.g, c0.b, a); };
export const grondKleur = (ub, s) => PLEK.forEach((n, k) => { const [bo, st, b1, b2, d] = TAPIJT[s.sleutel][n]; v4(ub.kBo.value[k], bo, st); v4(ub.kBl.value[k], b1, d); ub.kBm.value[k].set(b2); });
/* maaien is te zien tot in de verte: op het hooiland volgt de grondkleur de zeis, niet het gewone verloop van het seizoen */
export const GROND_MAAI = '{ vec4 wei = texture2D(tWei, uv); if (wei.g > .5 && wei.b < .5 && uHooi.w > .5) { float w = smoothstep(-.004, .004, uHooi.z - strookNr(vW.xz)); gw = uGang.w > .5 ? 1. - w : w; } }';

export const GROND_PLAT = '{ vec4 wei = texture2D(tWei, uv); float pl = plat(vW.xz, wei) * smoothstep(.3, .6, wei.r); g = mix(g, vec3(.3, .235, .115) * (.75 + .5 * texture2D(uRuis, vW.xz * .4).g), .5 * pl); }';

/* bloemen dichtbij: groepjes van vijf bloemen die net als het gras meeschuiven met de camera */
function maakBloemen(grond, Q) { const n = Q.gras > 40000 ? 12000 : Q.gras > 10000 ? 3600 : 1200, g = new THREE.InstancedBufferGeometry(), P = [], A = [], H = []; for (let b = 0; b < 5; b++) { const a = b * 2.4 + h2(b, 1), r = .08 + .4 * h2(b, 2), x = Math.cos(a) * r, z = Math.sin(a) * r, s = .034 + .02 * h2(b, 3), t = (h2(b, 4) - .5) * .7, y = .02 + .08 * h2(b, 5), q = [[-s, 0], [0, -s], [s, 0], [0, s]].map(([u, v]) => [x + u, y + u * t + s * .3, z + v]); for (const i of [0, 2, 1, 0, 3, 2]) { P.push(...q[i]); A.push(b); H.push([-1, 0, 1, 0][i], [0, -1, 0, 1][i]); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('nr', new THREE.BufferAttribute(new Float32Array(A), 1)); g.setAttribute('hk', new THREE.BufferAttribute(new Float32Array(H), 2)); const iG = new Float32Array(n * 4); for (let i = 0; i < n; i++) iG.set([h2(i, 31), h2(i, 32), h2(i, 33), h2(i, 34)], i * 4); g.setAttribute('iG', new THREE.InstancedBufferAttribute(iG, 4)); g.instanceCount = n;
  const uC = { value: new THREE.Vector3(0, 0, Q.grasM * .85) }, mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, UK, KUILGAT, GEULGAT, { uC, tNor: { value: grond.tNor } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float nr; attribute vec2 hk; varying vec3 vB; attribute vec4 iG; uniform vec3 uC; uniform sampler2D uHoogte, tNor, tTap, uRuis; uniform vec4 uBl0[4], uBl1[4]; uniform vec3 uBm0[4], uBm1[4]; uniform float uSneeuw, uTijd; varying vec3 vK, vW; ${GANG} ${GRASVELD} ${VLAAG} ${JAAR1 ? 'uniform vec4 uGat;' + GEULEN : ''}`).replace('#include <begin_vertex>', `vec2 q = (fract(iG.xy - uC.xy / uC.z + .5) - .5) * uC.z, w = uC.xy + q, uv = (w${UV}; vec4 tp = texture2D(tTap, uv); float h = texture2D(uHoogte, uv).r, s = 0., rand = 1. - smoothstep(.36, .5, max(abs(q.x), abs(q.y)) / uC.z); vec3 transformed = vec3(0., -50., 0.), kl = vec3(0.); if (rand > .05 && uSneeuw < .7 && tp.r + tp.g + tp.b + tp.a > .02) { float gw = gang(vec3(w.x, h, w.y), clamp(texture2D(tNor, uv).y * 1.6 - .3, 0., 1.), iG.w * .3 - .15);
      for (int k = 0; k < 4; k++) { float pl = smoothstep(.47, .6, texture2D(uRuis, w * .037 + float(k) * .37).g * .6 + texture2D(uRuis, w * .09).b * .4), d = mix(uBl0[k].a, uBl1[k].a, gw) * tp[k] * pl, t = step(1. - d, fract(iG.z + float(k) * .618)); if (t > s) { s = t; float m = step(.62, fract(iG.w * 7.3 + nr * .31)); kl = mix(mix(uBl0[k].rgb, uBm0[k], m), mix(uBl1[k].rgb, uBm1[k], m), step(.5, gw)); } }
      s *= rand * (.7 + .6 * iG.w); if (s >= .05${JAAR1 ? ' && distance(w, uGat.xy) >= uGat.z && !inGeul(w)' : ''}) { vec4 wei = texture2D(tWei, uv); float gh = grashoog(w, wei); if (!(strookNr(w) < uHooi.z && wei.g > .5 && wei.b < .5)) { transformed = position * s + vec3(w.x, h + .05 + gh * (1. - .8 * plat(w, wei)) * (.62 + .3 * fract(iG.w * 3.7 + nr * .27)), w.y); { float wi = sin(uTijd * 1.3 + w.x * .35 + w.y * .22) + .5 * sin(uTijd * 2.9 + w.x * 1.1); transformed.xz += vec2(.05, .03) * wi * (.3 + 1.6 * gh); }${buig('w', '(.1 + gh)')} } } } vW = transformed; vK = kl; vB = vec3(hk, iG.w * 40. + nr * 2.);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vK, vW, vB; ${WOLK}`).replace('#include <color_fragment>', `/* vijf kroonblaadjes en een geel hart in plaats van een effen ruitje; van ver, waar een bloem een paar beeldpunten groot is, blijft het een rond vlekje */ { float r = length(vB.xy) / .7, fijn = 1. - smoothstep(.12, .4, fwidth(r)), blad = abs(cos(2.5 * atan(vB.y, vB.x) + vB.z)); if (r > mix(.85, .42 + .58 * sqrt(blad), fijn)) discard; diffuseColor.rgb = mix(vK, mix(vK * (.72 + .36 * r) * (.86 + .14 * blad), vec3(.62, .42, .09), 1. - smoothstep(.17, .24, r)), fijn); }`).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(mat3(viewMatrix) * vec3(0., 1., 0.)), nonPerturbedNormal = normal;').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= wolk(vW);'); };
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData.uC = uC; return m; }

/* hoog gras: gekruiste kaartjes met halmen en aren, op vaste plaatsen; de shader bepaalt de hoogte uit seizoen en zeis. Kort gras wordt niet getekend */
/* de halmen staan in het midden hoger en waaieren aan de rand uit: een losse pol is dan rond en geen blok, in een veld lopen ze door elkaar */
function halmBeeld() { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.lineCap = 'round'; for (let k = 0; k < 115; k++) { const e = (h2(k, 1) + h2(k, 71) * .6) / .8 - 1, X = 128 + 84 * e, rand = Math.abs(e) ** 1.7 * 120, aar = k % 3 === 0, t = Math.min(225, (aar ? 8 + 60 * h2(k, 2) : 50 + 130 * h2(k, 2) ** .8) + rand), b = Math.max(8 - X, Math.min(248 - X, (h2(k, 4) - .5) * 46 + e * 44)), v = 120 + 110 * h2(k, 3) | 0; x.strokeStyle = `rgb(${v},0,0)`; x.lineWidth = aar ? 2 : 3.2; x.beginPath(); x.moveTo(X, n); x.quadraticCurveTo(X, n * .55, X + b, t); x.stroke(); if (aar) { x.fillStyle = `rgb(${v},255,0)`; const q = k % 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(X + b * (1 - i * .018) + (h2(k, i + 9) - .5) * (q ? 9 : 4), t + i * (q ? 3.4 : 2.8), 2.4, 3.6, b * .02, 0, 7); x.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; }
function maakHalmen(land, grond, Q) { const st = Q.gras > 40000 ? .5 : Q.gras > 10000 ? .9 : 1, L = [], W = land.wei; for (let z = Z0 + 6; z < Z1 - 6; z += st) for (let x = X0 + 6; x < X1 - 6; x += st) { const i = Math.round(x / st), j = Math.round(z / st), X = x + (h2(i, j + 7) - .5) * st, Z = z + (h2(i + 9, j) - .5) * st, k = (Math.round(Z - Z0) * NX + Math.round(X - X0)) * 4; if (W[k] < 70 || (W[k + 1] < 128 && h2(i + 5, j + 3) > W[k] / 255 * .75)) continue; L.push(X, land.op(X, Z) - .04, Z, h2(i, j)); }
  const n = L.length / 4, g = new THREE.InstancedBufferGeometry(), P = [], uv = [], br = st * .95; for (const a of [.3, 1.87]) { const c = Math.cos(a) * br, s = Math.sin(a) * br; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(c * u, v, s * u); uv.push(u * .5 + .5, v); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('iG', new THREE.InstancedBufferAttribute(new Float32Array(L), 4)); g.instanceCount = n;
  const uVer = { value: Q.dicht < 15 ? 95 : Q.dicht < 25 ? 130 : 260 }, uOog = { value: new THREE.Vector3() }, mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, UK, KUILGAT, GEULGAT, { uVer, uOog, tHalm: { value: halmBeeld() } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 iG; uniform float uTijd, uVer; uniform vec3 uOog; uniform sampler2D uRuis; varying vec3 vW; varying vec2 vH; varying vec4 vI; ${GRASVELD} ${VLAAG} ${JAAR1 ? 'uniform vec4 uGat;' + GEULEN : ''}`).replace('#include <begin_vertex>', `float af = distance(uOog, iG.xyz); vec3 transformed = vec3(0., -60., 0.); vI = vec4(0.); if (af < (gl_VertexID > 5 ? 34. + 12. * iG.w : uVer)) { vec4 wei = texture2D(tWei, (iG.xz${UV}); bool hooi = wei.g > .5 && wei.b < .5; float voor = hooi ? uHooi.z - strookNr(iG.xz) : -1., pl = plat(iG.xz, wei), gh = grashoog(iG.xz, wei); vec2 rg = WIND;
      if (voor >= 0. && uHooi.w > .5) { /* net gemaaid: de halmen vallen naar links en blijven als zwad liggen tot het hooi opgehaald wordt */ float baan = fract((iG.z * .6 - iG.x * .8) / uPlan.x + .001), lig = smoothstep(0., .008, voor); if (lig < 1. || (baan < .42 && voor < .2 + .06 * iG.w)) { gh = uHooi.x * wei.r * mix(1., .75, lig); pl = lig; rg = vec2(.8, -.6); } }
      gh *= (.82 + .36 * iG.w) * smoothstep(.16, .3, gh) * (1. - smoothstep(uVer * .8, uVer, af)); if (gh >= .1${JAAR1 ? ' && distance(iG.xz, uGat.xy) >= uGat.w && !inGeul(iG.xz)' : ''}) { float dr = iG.w * 40., c = cos(dr), sn = sin(dr); float hk = pl * (1.3 + .16 * iG.w); rg = normalize(rg + (fract(iG.w * 57.) - .5) * .9 * vec2(-rg.y, rg.x)); transformed = vec3(position.x * c - position.z * sn, position.y * gh * cos(hk) + pl * .12 * iG.w * position.y, position.x * sn + position.z * c); transformed.xz += rg * position.y * gh * sin(hk);
      { float golf = (1. + 2.5 * uWild.y) * (1. - .85 * pl) * (sin(uTijd * .9 - iG.x * .22 - iG.z * .13) * .6 + .4 * sin(uTijd * 2.1 - iG.x * .7 + iG.z * .4)); transformed.xz += vec2(.16, .09) * (golf + .5) * position.y * position.y * gh; }${buig('iG.xz', 'position.y * gh')} transformed += iG.xyz; vI = vec4(iG.w, pl, position.y, gh); } } vW = transformed; vH = uv;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec2 vH; varying vec4 vI; uniform sampler2D tHalm; uniform vec3 uGrA, uGrB, uZonK; ${WOLK}`).replace('#include <map_fragment>', `{ vec4 t = texture2D(tHalm, vH); if (t.a < .4) discard; vec4 r = texture2D(uRuis, vW.xz * .05); vec3 bl = uGrA * (.8 + .5 * r.g), ar = mix(uGrB, uGrB * vec3(.92, .72, .72), smoothstep(.45, .6, r.b)); diffuseColor.rgb = mix(bl, ar, clamp(t.g / max(t.a, .4), 0., 1.) * .8 + .25 * vI.z * r.r) * (.55 + .6 * t.r) * mix(mix(.5, 1., vI.y), 1.12, smoothstep(0., .8, vI.z)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.45, .45, .1))) * vec3(1.42, 1.22, .84), .65 * vI.y); }`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(mat3(viewMatrix) * vec3(0., 1., 0.)), nonPerturbedNormal = normal;').replace('#include <aomap_fragment>', '{ float wk = wolk(vW); reflectedLight.directDiffuse = (reflectedLight.directDiffuse + diffuseColor.rgb * uZonK * .3 * smoothstep(0., 1., dot(normalize(vW - cameraPosition), uZon)) * vI.z) * wk; }'); };
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; 
  /* van dichtbij naar ver tekenen, dan slaat de kaart over wat achter andere halmen schuilgaat; wat te ver staat, telt niet mee. Enkel opnieuw na 3 m verplaatsing */
  const A = g.attributes.iG, bron = A.array.slice(), vak = new Uint16Array(n), tel = new Uint32Array(1026); let ox = 1e9, oy = 0, oz = 0; A.setUsage(THREE.DynamicDrawUsage);
  const orden = o => { if (Math.hypot(o.x - ox, o.y - oy, o.z - oz) < 3) return; ox = o.x; oy = o.y; oz = o.z; const ver = uVer.value + 4; tel.fill(0); for (let i = 0, b = 0; i < n; i++, b += 4) { const x = bron[b] - ox, z = bron[b + 2] - oz; let q = 1024; if (x < ver && x > -ver && z < ver && z > -ver) { const y = bron[b + 1] - oy, d = Math.sqrt(x * x + y * y + z * z) / ver; if (d < 1) q = d * 1024 | 0; } vak[i] = q; tel[q + 1]++; } for (let i = 1; i < 1026; i++) tel[i] += tel[i - 1]; g.instanceCount = tel[1024]; for (let i = 0; i < n; i++) { const v = vak[i]; if (v === 1024) continue; const k = tel[v]++ * 4, b = i * 4; A.array[k] = bron[b]; A.array[k + 1] = bron[b + 1]; A.array[k + 2] = bron[b + 2]; A.array[k + 3] = bron[b + 3]; } A.needsUpdate = true; };
  m.userData = { uOog, n, orden }; return m; }

/* niet gemaaid hooi: hoogte bij het begin van elk seizoen. De herfststorm slaat toe in het begin van de Zaaitijd, in de winter zakt de liggende massa in en in de Bloeitijd groeit het nieuwe gras erdoor */
const WILDH = { zaai: .9, regen: .55, bloei: .3, groei: .8, oogst: 1, droog: .95 }, STORM = [.12, .3];
/* graan gaat in dezelfde vlekken plat als het gras */
function legGraan(m) { const oud = m.material.onBeforeCompile; m.material.onBeforeCompile = function (sh) { oud.call(this, sh); Object.assign(sh.uniforms, U, UK); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform sampler2D uRuis; ${GRASVELD}`).replace('#include <project_vertex>', 'vec4 mvPosition; { vec4 q = instanceMatrix * vec4(transformed, 1.); vec3 o = instanceMatrix[3].xyz; float pl = ligt(o.xz, uLeg.z), hk = pl * 1.35, y = max(0., q.y - o.y); q.y = o.y + y * cos(hk) + .1 * pl; q.xz += WIND * y * sin(hk); mvPosition = viewMatrix * q; gl_Position = projectionMatrix * mvPosition; }'); }; m.material.needsUpdate = true; }

export function maakKruid({ land, grond, oogst, S: Q }) { for (const n of ['koren', 'jong']) if (oogst?.[n]) legGraan(oogst[n]); const opper = ['hooi', 'stro'].filter(n => oogst?.[n]).map(n => [oogst[n], oogst[n].instanceMatrix.array.slice()]); let zomer = 0, laatst = null;
 const bloemen = maakBloemen(grond, Q), halmen = maakHalmen(land, grond, Q), groep = new THREE.Group(), v = new THREE.Vector3(), ca = new THREE.Color(), cb = new THREE.Color(); groep.add(bloemen, halmen);
  const zetBl = (pl, s) => PLEK.forEach((n, k) => { const [, , b1, b2, d] = TAPIJT[s][n]; v4((pl ? UK.uBl1 : UK.uBl0).value[k], b1, d); (pl ? UK.uBm1 : UK.uBm0).value[k].set(b2); });
  /* seizoen a op plaats pl, t onderweg naar het volgende */
  const zet = (a, t, pl) => { const s = JAAR[a], n = JAAR[(a + 1) % 6], q = t * t * (3 - 2 * t); zetBl(pl, s); zetBl(1 - pl, n); let hooi = mix(HOOG.hooi[s], HOOG.hooi[n], q), maai = 0; if (s === 'groei') { hooi = mix(HOOG.hooi.groei, TOP, glad(0, MAAI[0] - .1, t)); maai = klem((t - MAAI[0]) / (MAAI[1] - MAAI[0]), 0, 1); }
    laatst = [a, t, pl]; const wild = s === 'groei' ? hooi : mix(WILDH[s], WILDH[n], q), storm = s === 'zaai' ? glad(...STORM, t) : s === 'regen' ? 1 - glad(.55, .95, t) : 0; UK.uWild.value.set(wild, s === 'zaai' ? Math.sin(Math.PI * klem((t - STORM[0] + .06) / (STORM[1] - STORM[0] + .12), 0, 1)) : 0); if (s === 'zaai') zomer = 0; UK.uLeg.value.set(storm, storm * .6, zomer);
    UK.uHooi.value.set(hooi, mix(HOOG.ruig[s], HOOG.ruig[n], q), maai, s === 'groei' && t > 0 ? 1 : 0); UK.uGrA.value.set(GRASKL[s][0]).lerp(ca.set(GRASKL[n][0]), q); UK.uGrB.value.set(GRASKL[s][1]).lerp(cb.set(GRASKL[n][1]), q); };
  const volg = cam => { cam.getWorldDirection(v); const l = Math.hypot(v.x, v.z) || 1, u = bloemen.userData.uC.value, d = u.z * .4; u.x = cam.position.x + v.x / l * d; u.y = cam.position.z + v.z / l * d; bloemen.visible = !groep.userData.uit && cam.position.y - land.op(u.x, u.y) < 18; halmen.userData.uOog.value.copy(cam.position); halmen.userData.orden(cam.position); };
  /* gemaaid of niet, voor alle hooilanden of voor het perceel op (x, z); hooioppers verdwijnen waar niet gemaaid is */
  const zetGemaaid = (ja, x, z) => { const W = land.wei, wie = x === undefined ? -1 : perceel(x, z).k, mee = (X, Z) => wie < 0 || perceel(X, Z).k === wie; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 4; if (W[k + 1] > 100 && mee(i + X0, j + Z0)) W[k + 2] = ja ? 0 : 255; } UK.tWei.value.needsUpdate = true;
    for (const [m, M0] of opper) { const M = m.instanceMatrix.array; for (let i = 0; i < M.length; i += 16) if (mee(M0[i + 12], M0[i + 14])) for (let a = 0; a < 11; a++) M[i + a] = ja ? M0[i + a] : 0; m.instanceMatrix.needsUpdate = true; } };
  /* zomerstorm: v = deel van gras en graan dat plat gaat (0 tot 1). Blijft zo tot de volgende Zaaitijd */
  const zetZomerstorm = (v, wind = 0) => { zomer = v; if (laatst) zet(...laatst); UK.uWild.value.y = Math.max(UK.uWild.value.y, wind); };
  return { groep, zet, volg, bloemen, halmen, zetGemaaid, zetZomerstorm, maaiplan: ({ baan = 2.2, banen = 1, schuin = .12, tempo = 0, duur = 48, stuk = tempo ? tempo * duur / (banen * (1 - schuin)) : 46 } = {}) => plan().set(baan, stuk, banen, schuin), maaiers: m => maaiers(land, m), maaiNr }; }
