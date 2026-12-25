/* Zachte Atlantische kust: Cornwall en Bretagne. Welke soorten waar groeien, in dezelfde schrijfwijze als leefwereld.js. Zuivere data; van de meeste soorten bestaat nog geen vorm, dus het spel zet ze nog niet.
   Nagekeken met een droge proef: node kern/hulp/klimaat-proef.mjs dalen

   ECOSYSTEMEN, van de zee naar binnen
     klif        spleten in de rots, in de volle zoute wind: zeevenkel, Engels gras, rotslamsoor
     kustgras    lage zoden op ondiepe grond waar wind en zout te sterk zijn voor struiken: roodzwenkgras, Engels gras, zeesilene, wilde peen, voorjaarssterhyacint
     windheide   lage, door de wind geschoren heide achter het gras: struikheide, rode dopheide, lage gaspeldoorn; zwerfheide op rijkere grond
     natteheide  gewone dopheide en pijpenstrootje, op vlakke zure grond die nat blijft
     struweel    gaspeldoorn, sleedoorn, braam en adelaarsvaren op diepere grond, half in de luwte
     eikenbos    wintereik en zomereik, berk, hulst, hazelaar en lijsterbes, met bosbes, boshyacint en varens; enkel waar geen zout komt
     natbos      zwarte els (zwarteels1; els1 is de Corsicaanse els) en grauwe wilg langs het water, met koningsvaren, pluimzegge en pitrus
     houtwal     geen natuurlijke plek maar een lijn: een aarden wal met stenen wanden langs velden en paden (zie HOUTWAL). Volgt pas als er velden zijn

   Bronnen (geraadpleegd 25 december 2026): volgorde klif, gras, heide, struweel, en de door wind geschoren eiken bij Tintagel en Clovelly (JNCC, H1230, H91A0); zwerfheide met gaspeldoorn op vrij kalkrijke, goed afwaterende grond (JNCC, H4040);
   heide op hoge klifranden, naar zee toe gras, naar binnen gaspeldoorn en sleedoorn, op Belle-Ile en Groix (INPN, Cahiers d'habitats 4040-1); kustgras op 10 tot 30 cm grond (INPN 1230-3); wintereikenbos op beschutte, koele hellingen achter in de
   baaien, nooit in het zout, 6 tot 15 m hoog, met hulst, hazelaar, meidoorn en adelaarsvaren, zomereik verdraagt soms wat zout (Bretagne Environnement, chênaies littorales du Finistère); nat bos met els, berk en wilg (Cornwall Wildlife Trust, 2010);
   houtwal met meer dan 500 inheemse planten (Cornwall Council). Koningsvaren, pluimzegge, natte heide, bloeimaanden en alle getallen: algemene plantenkennis en schatting. */
const S = (w, zout, eco, o) => ({ w, zout, eco, ...o }), ZUUR = [-1, -1, .3, .6], OPEN = [.5, .8, 2, 2], HALF = [.15, .4, 2, 2], SCHADUW = [-1, -1, .75, 1.2];
/* eco = ecosysteem; wind = tot hoeveel wind ze zich thuis voelt (anders de lijst in wind.js); r, ho = kroonstraal en hoogte in meter, enkel voor de droge proef zolang er geen vorm is; bes = vogels zaaien ze onder bomen
   jaar = { bloei: { seizoen: sterkte }, kaal: seizoenen zonder blad, dor: seizoenen met bruin, dood blad } */
const KAAL = ['regen', 'bloei'], BRUIN = ['zaai', 'regen', 'bloei'];
export const BOOM = {
  wintereik1: S(2.2, 0, 'eikenbos', { wind: .3, r: 3.6, ho: 10, v: [.3, .42, .74, .9], b: [.22, .38, 9, 9], k: ZUUR, jaar: { kaal: KAAL } }),
  zomereik1: S(1.1, .25, 'eikenbos', { wind: .42, r: 3.8, ho: 10, v: [.32, .46, .86, 1], b: [.3, .48, 9, 9], jaar: { kaal: KAAL } }),
  berk1: S(.7, .1, 'eikenbos', { wind: .45, r: 2.2, ho: 9, v: [.3, .44, .95, 1.1], b: [.14, .28, 9, 9], k: ZUUR, jaar: { kaal: KAAL } }),
  hulst1: S(.35, .2, 'eikenbos', { wind: .5, r: 1.8, ho: 6, bes: 1, v: [.3, .42, .8, .95], b: [.2, .35, 9, 9], jaar: { bes: { regen: 1, zaai: .6 } } }),
  zwarteels1: S(5, .2, 'natbos', { wind: .5, r: 2.6, ho: 9, v: [.62, .78, 3, 3], b: [-1, .1, 9, 9], jaar: { kaal: KAAL } }),
  grauwewilg1: S(5, .35, 'natbos', { wind: .7, r: 2.4, ho: 5, v: [.6, .75, 3, 3], b: [-1, .1, 9, 9], jaar: { bloei: { bloei: .8 }, kaal: KAAL } }) };
export const HEESTER = {
  gaspeldoorn1: S(1.8, .55, 'struweel', { wind: .8, r: .9, ho: 1.8, v: [.18, .3, .62, .78], b: [.14, .28, 9, 9], l: OPEN, jaar: { bloei: { bloei: .9, groei: .7, regen: .25, zaai: .1 } } }),
  sleedoorn1: S(1.2, .6, 'struweel', { wind: .75, r: .9, ho: 1.8, bes: 1, v: [.28, .42, .8, .95], b: [.28, .42, 9, 9], l: HALF, jaar: { bloei: { bloei: .9 }, kaal: KAAL } }),
  meidoorn1: S(.5, .35, 'struweel', { wind: .7, r: 1.3, ho: 3, bes: 1, v: [.3, .42, .8, .95], b: [.28, .42, 9, 9], l: HALF, jaar: { bloei: { groei: .8 }, kaal: KAAL } }),
  braam1: S(.9, .4, 'struweel', { wind: .65, r: .9, ho: 1.1, bes: 1, v: [.32, .46, .95, 1.1], b: [.28, .42, 9, 9], l: [.2, .45, 2, 2], jaar: { bloei: { oogst: .4 } } }),
  hazelaar1: S(1.3, .05, 'eikenbos', { wind: .35, r: 1.6, ho: 4, v: [.36, .5, .9, 1.05], b: [.32, .48, 9, 9], l: [-1, -1, .9, 1.5], jaar: { bloei: { regen: .5 }, kaal: KAAL } }),
  lijsterbes1: S(.4, .1, 'eikenbos', { wind: .45, r: 1.2, ho: 4, bes: 1, v: [.32, .46, .85, 1], b: [.14, .28, 9, 9], k: ZUUR, jaar: { bloei: { groei: .4 }, bes: { droog: .8 }, kaal: KAAL } }),
  bosbes1: S(1.4, 0, 'eikenbos', { wind: .5, r: .5, ho: .4, bes: 1, v: [.3, .42, .8, .95], b: [.1, .22, .75, 1.1], l: SCHADUW, k: ZUUR, jaar: { bes: { oogst: .5 }, kaal: KAAL } }),
  lagegaspeldoorn1: S(1.4, .8, 'windheide', { r: .5, ho: .45, v: [.14, .24, .55, .7], b: [.06, .16, .55, .85], l: OPEN, k: ZUUR, jaar: { bloei: { droog: .9, oogst: .3, zaai: .3 } } }),
  struikheide1: S(2.2, .85, 'windheide', { r: .4, ho: .35, v: [.12, .22, .6, .75], b: [.05, .14, .55, .85], l: OPEN, k: ZUUR, jaar: { bloei: { droog: 1 }, dor: ['regen'] } }),
  rodedopheide1: S(1.5, .8, 'windheide', { r: .35, ho: .3, v: [.08, .18, .46, .6], b: [.04, .12, .45, .75], l: OPEN, k: ZUUR, jaar: { bloei: { oogst: .9, droog: .6 } } }),
  zwerfheide1: S(2, .75, 'windheide', { r: .45, ho: .5, v: [.14, .24, .62, .76], b: [.08, .18, .7, 1], l: OPEN, k: [.15, .35, 2, 2], jaar: { bloei: { droog: 1, oogst: .4 } } }),
  gewonedopheide1: S(2.4, .3, 'natteheide', { r: .35, ho: .3, v: [.6, .7, .95, 1.1], n: [.93, .97, 2, 2], l: OPEN, k: ZUUR, jaar: { bloei: { oogst: .8, droog: .5 } } }) };
export const KRUID = {
  zeevenkel1: S(2.2, 1, 'klif', { h: [-9, 0, 10, 18], b: [-1, 0, .2, .4], l: OPEN, zoutmin: .35, jaar: { bloei: { oogst: .5, droog: .5 }, dor: ['regen'] } }),
  rotslamsoor1: S(1.2, 1, 'klif', { h: [-9, 0, 8, 14], b: [-1, 0, .16, .32], l: OPEN, zoutmin: .35, jaar: { bloei: { oogst: .7, droog: .5 } } }),
  engelsgras1: S(2.2, 1, 'kustgras', { h: [-9, 0, 30, 50], b: [-1, 0, .34, .55], l: OPEN, zoutmin: .3, jaar: { bloei: { groei: 1, oogst: .5 } } }),
  zeesilene1: S(1.1, 1, 'kustgras', { h: [-9, 0, 30, 50], b: [-1, 0, .3, .5], l: OPEN, zoutmin: .3, jaar: { bloei: { oogst: .7, groei: .4 } } }),
  wildepeen1: S(.8, 1, 'kustgras', { h: [-9, 0, 40, 60], b: [.04, .12, .5, .75], l: OPEN, zoutmin: .25, jaar: { bloei: { oogst: .7 }, dor: ['droog', 'zaai'] } }),
  sterhyacint1: S(1.3, .95, 'kustgras', { h: [-9, 0, 45, 70], b: [.04, .1, .42, .65], l: OPEN, zoutmin: .2, jaar: { bloei: { groei: .9 }, dor: ['oogst'] } }),
  varen1: S(2.2, .2, 'struweel', { wind: .6, v: [.28, .4, .78, .92], b: [.3, .46, 9, 9], k: ZUUR, jaar: { dor: BRUIN } }),
  vingerhoed1: S(.7, .3, 'struweel', { wind: .7, v: [.26, .38, .8, .95], b: [.14, .28, 9, 9], l: HALF, k: ZUUR, jaar: { bloei: { oogst: 1, groei: .3 } } }),
  boshyacint1: S(2.4, .2, 'eikenbos', { wind: .55, v: [.34, .46, .85, 1], b: [.26, .4, 9, 9], l: SCHADUW, jaar: { bloei: { groei: 1 }, dor: ['oogst'] } }),
  dubbelloof1: S(1.4, 0, 'eikenbos', { wind: .35, v: [.4, .54, .95, 1.1], b: [.1, .24, 9, 9], l: SCHADUW, k: ZUUR, jaar: {} }),
  mannetjesvaren1: S(1.4, 0, 'eikenbos', { wind: .35, v: [.38, .52, .95, 1.1], b: [.26, .4, 9, 9], l: SCHADUW, jaar: { dor: ['regen', 'bloei'] } }),
  koningsvaren1: S(4, .2, 'natbos', { wind: .5, v: [.68, .82, 3, 3], l: [-1, -1, 1.2, 2], k: ZUUR, jaar: { dor: BRUIN } }),
  pluimzegge1: S(4, .2, 'natbos', { v: [.72, .86, 3, 3], jaar: {} }),
  rus1: S(3.5, .5, 'natbos', { v: [.68, .82, 3, 3], l: [.3, .55, 2, 2], jaar: { dor: ['regen'] } }),
  pijpenstrootje1: S(2.6, .3, 'natteheide', { v: [.56, .68, .95, 1.1], n: [.92, .96, 2, 2], l: OPEN, k: ZUUR, jaar: { dor: BRUIN } }) };
/* wat op een houtwal groeit, van beschut naar open. Struiken en bomen staan op de kruin, kruiden in de stenen wanden */
export const HOUTWAL = { beschut: ['hazelaar1', 'zomereik1', 'hulst1', 'meidoorn1', 'boshyacint1', 'mannetjesvaren1', 'vingerhoed1'], open: ['gaspeldoorn1', 'sleedoorn1', 'braam1', 'varen1', 'engelsgras1', 'zeesilene1'] };
