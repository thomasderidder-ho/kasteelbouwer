/* ALLE GETALLEN VAN HET GELUID, op één plek. Een opmerking als "zee zachter" is hier één getal; de rest van de code blijft ongemoeid.
   Decibel (dB): 3 dB zachter is net duidelijk, 6 dB zachter is de helft van de kracht, 10 dB zachter klinkt ongeveer half zo luid. */

/* 1 HELE LAAG luider of zachter, in dB. 0 = zoals afgesteld, -3 = net duidelijk zachter. */
export const LAAGDB = { wind: 0, zee: 0, beek: 0, vogels: 0, insecten: 0, vee: 0, vuur: 0, regen: 0, donder: 0, werk: 0, muziek: 0 };

/* 2 ELK GELUID: hoe luid (LUFS, een maat voor hoe luid het oor iets vindt) als je er met je aandacht bij bent. Hoger, dus dichter bij 0, is luider. */
export const PEIL = { donder: -13, donderver: -19, boomval: -15, klief: -22, paal: -22, bijl: -23, kiel: -23, ezel: -24, stenen: -25, sneeuwbal: -27, spade: -26, riem: -26, plons: -26, geiten: -26, hout: -27, riet: -29, twijg: -29, zeil: -28,
  meeuw: -29, merel: -24, roodborst: -25, nachtegaal: -24, koekoek: -27, kraai: -28, gierzwaluw: -29, uil: -31, bel: -34,
  /* het dorp */ klok: -20, aambeeld: -25, hond: -28, haan: -27, was: -26, beitel: -27, hak: -27, emmer: -30, deur: -29, maalsteen: -32, gemurmel: -30, kinderen: -29, fontein: -32,
  hardregen: -23, golf: -23, zee: -25, wind: -26, regen: -28, winter: -30, beek: -28, vuur: -29, kikker: -28, cicade: -34, krekel: -35 };

/* 3 DE DAG VAN ELK SEIZOEN, van ochtendgloren tot avond. Vijf momenten: gloren (net voor zonsopgang), ochtend, middag, avond (net voor zonsondergang), vuur (na zonsondergang). Ertussen loopt alles vloeiend.
   Een getal is hoe sterk iets klinkt: 1 = zoals in PEIL, .5 = half, 0 = stil. Bij vogels is het hoe vaak ze roepen. Wat niet genoemd wordt, is stil.
   op, onder = zonsopgang en zonsondergang in zonnetijd, berekend voor 42 graden noord, halverwege het seizoen. blad = hoeveel blad er aan de bomen ritselt.
   Dieren: voor de lente uit een reisverslag van Corsica (Honeyguide, mei 2023: nachtegaal, dwergooruil in de schemering, koekoek, roodborst, merel, bonte kraai, gierzwaluw, boomkikker). De verdeling over de andere seizoenen is algemene kennis: nog niet nagekeken in een bron.
   Karakter: Zaaitijd = nevel en een enkele roodborst; Wintertijd = bijna stil, het vuur wordt weer aangewakkerd; Bloeitijd = merels, 's avonds kikkers aan de beek; Grastijd = de volste ochtend, nachtegaal in het donker;
   Oogsttijd = gierzwaluwen vroeg, dan cicaden, daarna krekels; Droge tijd = zinderend, amper een vogel. */
export const MOMENT = ['gloren', 'ochtend', 'middag', 'avond', 'vuur'];
export const DAG = {
  zaai: { op: 6.8, onder: 17.2, blad: .7,   roodborst: [.8, .25, .1, .7, 0],  kraai: [.2, .4, .15, .3, 0],  krekel: [0, 0, 0, .1, .35],
    vee: [.3, 1, .7, .8, .1], wind: [.6, .8, 1, .8, .7], vuur: [.5, .7, .5, .8, 1], muziek: [1, .6, .5, .8, .9] },
  regen: { op: 7.4, onder: 16.6, blad: .25,   roodborst: [.35, .15, .1, .25, 0],  kraai: [.4, .3, .2, .4, 0],
    vee: [.1, .5, .4, .5, .1], wind: [.7, .9, 1, .9, .8], vuur: [.35, 1, .8, 1, 1.15], muziek: [.8, .5, .4, .7, .9] },
  bloei: { op: 6.4, onder: 17.6, blad: .6,   merel: [1, .4, .1, .8, 0],  roodborst: [.5, .2, .1, .3, 0],  kraai: [0, .3, .2, .2, 0],  kikker: [.4, 0, 0, .3, 1],  uil: [0, 0, 0, 0, .3],  krekel: [0, 0, 0, 0, .15],
    vee: [.3, 1, .8, 1, .1], wind: [.6, .9, 1, .8, .6], vuur: [.5, .6, .4, .7, 1], muziek: [.45, .5, .5, .8, .9] },
  groei: { op: 5.1, onder: 18.9, blad: 1,   merel: [.9, .5, .15, .7, 0],  nachtegaal: [.7, .1, 0, .25, .8],  koekoek: [.5, .5, .1, .2, 0],  gierzwaluw: [0, .3, .2, .4, 0],  kraai: [0, .2, .1, .1, 0],  kikker: [.3, 0, 0, .1, .6],  uil: [.2, 0, 0, 0, 1],  krekel: [.1, 0, 0, .1, .6],
    vee: [.4, 1, .7, 1, .1], wind: [.4, .7, 1, .7, .5], vuur: [.4, .5, .3, .6, 1], muziek: [.45, .5, .5, .8, .8] },
  oogst: { op: 4.4, onder: 19.6, blad: 1,   merel: [.4, .1, 0, .15, 0],  gierzwaluw: [.3, .7, .2, .9, 0],  uil: [.3, 0, 0, 0, .7],  cicade: [0, .5, 1, .5, 0],  krekel: [.4, 0, 0, .2, 1],
    vee: [.6, .9, .3, 1, .1], wind: [.3, .6, 1, .7, .4], vuur: [.3, .4, .2, .5, 1], muziek: [.45, .5, .3, .8, .8] },
  droog: { op: 5.5, onder: 18.5, blad: .9,   roodborst: [.15, 0, 0, .1, 0],  kraai: [.2, .2, .1, .2, 0],  uil: [.1, 0, 0, 0, .25],  cicade: [0, .5, 1, .4, 0],  krekel: [.5, 0, 0, .3, 1],
    vee: [.5, .8, .2, .9, .1], wind: [.3, .6, 1, .7, .4], vuur: [.3, .4, .2, .5, 1], muziek: [.7, .4, .3, .8, .8] },
};
/* hoeveel seconden er gemiddeld tussen twee roepen zit als het getal hierboven 1 is */
export const ROEP = { merel: 5.5, roodborst: 6, nachtegaal: 5.5, koekoek: 13, kraai: 16, gierzwaluw: 11 };

/* 4 NIVEAUS VAN DETAIL per toestel (vol = game-pc, midden = iPhone, licht = Mac; zelfde namen als kern/js/lod.js). Welke geluiden er klinken en wanneer, blijft overal gelijk.
   stem = afstand (m) waarop een los geluid 1 zijn eigen richting en galm verliest en in een gedeelde, doffe laag gaat, 2 daarin nog maar half zo vaak klinkt, 3 helemaal omgeving wordt.
   los, ver = hoeveel losse geluiden tegelijk, dichtbij en in de gedeelde laag. mb = geheugen voor uitgepakt geluid. hz, hzLus = fijnheid van het uitgepakte geluid (losse geluiden, doorlopende geluiden). snee = lengte (s) van een stuk doorlopend geluid. galm = lengte (s). ms = om de hoeveel tijd alles bijgestuurd wordt. */
export const NIVEAU = {
  vol: { stem: [18, 45, 90], los: 9, ver: 2, mb: 80, hz: 44100, hzLus: 44100, snee: 14, galm: 2.6, ms: 90 },
  midden: { stem: [16, 38, 75], los: 8, ver: 2, mb: 40, hz: 32000, hzLus: 24000, snee: 10, galm: 1.8, ms: 120 },
  licht: { stem: [14, 32, 60], los: 6, ver: 2, mb: 40, hz: 32000, hzLus: 24000, snee: 10, galm: 1.2, ms: 160 },
};
