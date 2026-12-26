/* Begroeiing per gesteente: wat een ander eiland anders maakt dan het eigen (granieten) eiland van jaar 1. Enkel actief met een eiland in het adres; het eigen eiland verandert niet.
   Drie knoppen per gesteente:
     nieuw   soorten die enkel op die ondergrond voorkomen en dus een eigen vorm nodig hebben
     regels  hoe algemeen een soort hier is (w), of andere eisen; al de rest volgt vanzelf uit leefwereld.js (kalk, vocht, bodemdikte)
     tint    dor: hoeveel droog gras tussen het groene staat (dunne of doorlatende grond); gras en droog: een kleine verschuiving zodat het palet van het spel herkenbaar blijft
   kalk: garrigue, laag en open met steen ertussen: kermeseik, rozemarijn, tijm, aleppoden, donzige eik in de kommen, amandel. lei: zure, koelere grond: boomheide, brem, varen, kastanje. lava: pioniers, brem en wolfsmelk op as en slakken, johannesbrood op oude stromen.
   zand: duin en lage vlakte: parasolden, jeneverbes, helmachtig gras bij het strand, tamarisk.
   De koppeling soort en gesteente is algemene plantenkennis (kalkminnend of kalkmijdend); hoe talrijk elke soort is en de kleuren zijn schattingen. */
import * as THREE from 'three';
import { EILAND } from './eilanden/nu.js';
import { h2 } from './land.js';
import { kruidplanten } from './kruidplant.js';
const V = (...a) => new THREE.Vector3(...a), G = 2.39996, S = (w, zout, o) => ({ w, zout, ...o }), OPEN = [.5, .8, 2, 2];
const FLORA = {
  kalk: { nieuw: ['aleppoden1', 'aleppoden2', 'rozemarijn1', 'kermeseik1', 'tijm1', 'johannesbrood1', 'donzeik1', 'amandel2'], regels: { mirte1: .35, filaria1: .6, brem2: .45, mastiek1: .7, mastiek2: .7, jeneverbes1: 2.2, aleppoden1: .4, nieskruid1: .5, polgras1: .8, kussen1: .6, kardoen1: 1.6 }, tint: { dor: .34, gras: [1.05, 1.02, 1.1], droog: [1.08, 1.05, 1.12] } },
  lei: { nieuw: [], regels: { boomheide1: 1.8, boomheide2: 1.7, cistus1: 1.7, varen1: 1.6, brem2: 1.2, mastiek1: .5, mastiek2: .5, kastanje1: 2, kastanje2: 2, laricio1: 1.5, laricio2: 1.5, pkussenc: .6 }, tint: { dor: 0, gras: [.93, .99, 1], droog: [.95, .95, 1] } },
  lava: { nieuw: ['johannesbrood1'], regels: { brem2: 1.8, wolfsmelk1: 1.7, mastiek1: .55, mastiek2: .6, filaria1: .6, cistusr1: 1.5, jeneverbes1: .5, immortelle1: 1.3, polgras1: 1.3 }, tint: { dor: .16, gras: [.96, .97, .84], droog: [.98, .9, .86] } },
  zand: { nieuw: ['parasolden3', 'johannesbrood1', 'amandel2'], regels: { parasolden2: 0, steeneik1: .8, polgras1: 1.6, brem2: 1.5, jeneverbes1: 3.5, mirte1: .6, filaria1: .6, nieskruid1: .4, sneeuwbal1: .5, tamarisk1: 2.2, cistus2: 1.4, kussen1: .5 }, tint: { dor: .28, gras: [1.06, 1.02, .94], droog: [1.05, 1.02, .94] } } };
/* schuine lagen: kalk met eigen planten per laag (1 kalkplaat, 2 klei, 3 kalk, 4 klei): kappertje in steile kalk, espartogras op de klei, zeevenkel en lamsoor vlak boven de zee. De rest verschilt vanzelf door bodem, kalk en vocht (leefwereld.js).
   Vormen vergeleken met veldfoto's (iNaturalist Open Data, enkel om te vergelijken); van Lygeum en Limonium waren er weinig, 13 en 13 uit deze streek. Aantallen en grenzen zijn schattingen */
/* tuf: verharde as geeft diepe, vruchtbare grond die water vasthoudt: kastanje, eik en brem; op de kale wanden enkel pioniers. Algemene kennis, aantallen zijn schattingen */
FLORA.tuf = { nieuw: ['johannesbrood1'], regels: { kastanje1: 1.8, kastanje2: 1.8, brem2: 1.6, wolfsmelk1: 1.4, steeneik1: 1.3, mastiek1: .7, mastiek2: .7, immortelle1: 1.2 }, tint: { dor: .1, gras: [.99, .99, .9], droog: [1, .96, .9] } };
FLORA.kalkklei = { ...FLORA.kalk, regels: { ...FLORA.kalk.regels, kardoen1: 2.6 }, nieuw: [...FLORA.kalk.nieuw, 'kappertje1', 'esparto1', 'zeevenkel1', 'lamsoor1'] };
const F = EILAND && globalThis.__kruid ? FLORA[EILAND.gesteente] : null;
/* alles: de plantentuin van planten.html toont elke soort */ if (F && EILAND.alles) F.nieuw = [...new Set(Object.values(FLORA).flatMap(f => f.nieuw))];
export const EILANDSOORTEN = F ? F.nieuw : [];

/* regels en kleurklassen, na verrijk() in kruidlaag.js */
/* kleur en bloei: ook nodig waar deze soorten enkel als oogstplant staan (eetplek.js) */
function kleuren({ BLOEI, KLASSE, TINT }) {
  Object.assign(KLASSE, { rozemarijn: 'altijd', kermeseik: 'altijd', tijm: 'struik', kappertje: 'struik', esparto: 'struik', zeevenkel: 'altijd', lamsoor: 'struik', donzeik: 'loof' });
  Object.assign(BLOEI, { rozemarijn: { regen: .15, bloei: .55, groei: .15 }, tijm: { groei: .55, oogst: .15 } });
  Object.assign(TINT, { rozemarijn: { zaai: [.94, .98, .94], regen: [.88, .94, .92], groei: [1.04, 1.12, .9], oogst: [1, .98, .92], droog: [1, .96, .88] }, tijm: { zaai: [.96, .96, .88], regen: [.88, .9, .88], droog: [1.12, .98, .82] } }); }
export function eilandregels({ BOOM, HEESTER, KRUID, BLOEI, KLASSE, TINT, SPREID, RUIL }) { if (globalThis.__kruid) kleuren({ BLOEI, KLASSE, TINT }); if (!F) return; if (F.nieuw.includes('parasolden3')) RUIL.parasolden1 = [['parasolden3', 1]];   // de grote den op de kampplek
  Object.assign(SPREID, { tijm1: [12, 1, 1.5], kappertje1: [4, 2, 1.8], esparto1: [14, .9, 1.4], zeevenkel1: [7, .9, 1.8], lamsoor1: [10, .6, 1.5] });
  const nieuw = {
    kappertje1: [KRUID, S(2.2, .8, { laag: [1, 3], n: [-1, -1, .84, .97], v: [-1, 0, .5, .7], b: [-1, 0, .5, .9], l: OPEN, z: [.3, .46, 2, 2] })],
    esparto1: [KRUID, S(3.4, .9, { laag: [2, 4], v: [-1, 0, .6, .8], l: OPEN })],
    zeevenkel1: [KRUID, S(2.2, 1, { h: [-9, 0, 5, 8], v: [-1, 0, .5, .75], b: [-1, 0, .3, .55], l: OPEN })],
    lamsoor1: [KRUID, S(4, 1, { laag: [2, 3, 4], h: [-9, 0, 5, 9], v: [-1, 0, .7, .9], l: OPEN })],
    amandel2: [BOOM, S(.55, .3, { v: [.08, .2, .55, .72], b: [.15, .3, 9, 9], h: [-9, 0, 40, 60], z: [.36, .5, 2, 2], g: [-1, .05, 1, 1.6] })],
    johannesbrood1: [BOOM, S(.45, .5, { v: [.06, .16, .5, .66], b: [.15, .3, 9, 9], h: [-9, 0, 26, 40], z: [.36, .5, 2, 2], g: [-1, -1, .8, 1.3] })],
    aleppoden2: [BOOM, { ...BOOM.aleppoden1, w: .7, zout: 1, b: [.12, .26, 9, 9] }],
    parasolden3: [BOOM, S(1.2, .9, { v: [.06, .16, .55, .72], b: [.1, .25, 9, 9], h: [-9, 0, 26, 40], z: [.3, .46, 2, 2], g: [-1, -1, .6, 1.1] })] };
  for (const n of F.nieuw) if (nieuw[n]) nieuw[n][0][n] = nieuw[n][1];
  for (const n in F.regels) for (const L of [BOOM, HEESTER, KRUID]) if (L[n]) L[n] = { ...L[n], w: L[n].w * F.regels[n] };
  if (EILAND.gesteente === 'zand') Object.assign(KRUID.polgras1, { zout: 1, v: [.06, .16, .74, .92] }); }

/* vormen, met de bouwstenen van struikvorm.js; bomen lopen via kroon.js */
export function eilandvormen({ maak, pluim, massa, tak, strooi, klaar, isKroon, maakKroon, af }) { for (const naam of EILANDSOORTEN) eilandvorm(naam, { maak, pluim, massa, tak, strooi, klaar, isKroon, maakKroon, af }); }
export function eilandvorm(naam, { maak, pluim, massa, tak, strooi, klaar, isKroon, maakKroon, af }) { const kruid = kruidplanten(af);
  if (kruid[naam]) kruid[naam]();
  else if (isKroon(naam)) maakKroon(naam, klaar);
  /* rozemarijn: stijve, opgaande scheuten uit één voet, onderaan kaal hout; 1,5 tot 2 m hoog en zichtbaar in bloei (vraag Thomas, 25 december) */
  else if (naam === 'rozemarijn1') maak(naam, (P, T) => { for (let k = 0; k < 24; k++) { const a = k * G + .4, q = Math.sqrt((k + .3) / 24), c = Math.cos(a), s = Math.sin(a), R = .78 * q, H = 1.72 - .72 * q * q + .34 * (h2(k, 401) - .5); if (k < 9) tak(P, T, V(c * .04, -.1, s * .04), V(c * R * .7, H * .4, s * R * .7), .03, .016, .22); pluim(P, T, [V(c * R * .6, .1 + .05 * q, s * R * .6), V(c * R, H * .5, s * R), V(c * R * 1.12, H, s * R * 1.12)], .15, 402 + k, { dik: .5, bloei: t => t > .4 ? .35 : 0 }); } }, [46, 62, 42], [78, 66, 54], [142, 140, 176]);
  /* kermeseik: lage, dichte en stekelige kussens die tot één struweel aaneengroeien */
  else if (naam === 'kermeseik1') maak(naam, (P, T) => { for (const [x, z, y, r, h] of [[0, 0, .5, .5, .34], [.55, .2, .36, .42, .28], [-.5, .3, .34, .42, .26], [.1, -.58, .32, .42, .26], [-.55, -.42, .26, .36, .22], [.62, -.4, .24, .34, .2], [.1, .75, .22, .34, .2]]) massa(P, T, V(x, y, z), r, h, 420 + (x * 10 | 0)); }, [37, 51, 27], [92, 82, 70], [42, 56, 26]);
  /* tijm: een laag, grijs kussen van fijne takjes */
  else if (naam === 'tijm1') maak(naam, (P, T) => { for (let k = 0; k < 6; k++) { const a = k * G, q = k ? .17 : 0; massa(P, T, V(Math.cos(a) * q, k ? .09 : .13, Math.sin(a) * q), .15, .11, 440 + k); } strooi(P, T, 12, .28, .25, .06, .03, 441); }, [84, 88, 66], [84, 68, 54], [176, 138, 164]); }

/* het gras: dezelfde kleuren als thuis, licht verschoven */
if (F) { const { SFEREN } = await import('./sfeer.js'); const g = (h, a) => parseInt(h.slice(1 + a * 2, 3 + a * 2), 16), schuif = (h, m, d = h, q = 0) => '#' + m.map((f, a) => Math.min(255, Math.round((g(h, a) * (1 - q) + g(d, a) * q) * f)).toString(16).padStart(2, '0')).join('');
  F.kleur = () => { for (const k in SFEREN) { const s = SFEREN[k]; s.gras = s.gras.map((c, k) => schuif(c, F.tint.gras, s.droog[k % 2], F.tint.dor * [1, 1.3, .6][k])); s.droog = s.droog.map(c => schuif(c, F.tint.droog)); } }; }
export const eilandkleur = () => F?.kleur();
