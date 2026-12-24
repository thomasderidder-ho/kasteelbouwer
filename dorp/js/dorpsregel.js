/* ALLE GETALLEN VAN HET DORPSGELUID, op één plek. Hoe luid elk geluid klinkt als je ernaar kijkt, staat in kern/js/geluidregel.js (PEIL).
   DRAAGT = hoe luid iets in het echt is op 1 meter, in decibel. Daaruit volgt vanzelf wat je van ver nog hoort: geluid verliest 6 dB per verdubbeling van de afstand, de lucht slikt de rest,
   en wat onder de achtergrond zakt, verdwijnt. Een stem haalt zo 30 meter, een bijl een paar honderd, een klok het hele eiland. De waarden zijn richtwaarden uit algemene kennis, geen metingen. */
export const DRAAGT = { klok: 112, aambeeld: 102, ezel: 100, haan: 98, hond: 98, bijl: 95, beitel: 86, stenen: 82, was: 82, hout: 76, hak: 72, spade: 68, riet: 64, emmer: 72, deur: 74, maalsteen: 62 };
/* achtergrond (dB) waar een geluid bovenuit moet komen: stille lucht, overdag, en wat volle wind en regen erbij doen */
export const STILTE = { nacht: 26, dag: 34, wind: 22, regen: 20 };
export const LUCHT = .008;   // wat de lucht slikt, dB per meter (rond 1500 Hz)

/* WERK: wat je iemand ziet doen → geluid. [geluid, sterkte, slagen per seconde bij tempo 1, op welk punt van de beweging (0 tot 1)]. Zelfde ritme als de beweging in kern/js/kamp/figuur.js */
export const WERK = {
  'hout halen': { hakken: ['bijl', 1, .55, .72], rapen: ['hout', .6, .22, .2] },
  wieden: { hakken: ['hak', 1, .55, .72] },
  moestuin: { graven: ['spade', .8, .45, .3] },
  'muur herstellen': { stapelen: ['stenen', .9, .32, .75] },
  bouwen: { stapelen: ['stenen', 1, .32, .75], metselen: ['stenen', .7, .4, .75, 'beitel'], rapen: ['stenen', .5, .22, .2] },   // na het leggen tikt de metselaar de steen vast
  'stenen rapen': { rapen: ['stenen', .5, .22, .2] },
  'water halen': { rapen: ['emmer', 1, .22, .2] },
  wassen: { kneden: ['was', 1, .573, 0] },
  bakken: { rapen: ['hout', .8, .22, .2] },
  maaien: { maaien: ['riet', 1, .588, .3] }, 'schoven dragen': { rapen: ['riet', .6, .22, .2] }, binden: { rapen: ['riet', .5, .22, .2] }, 'aren lezen': {},
  wannen: { graven: ['riet', .7, .45, .55] },
  'hakhout kappen': { hakken: ['bijl', 1, .55, .72], rapen: ['hout', .6, .22, .2] }, 'gras maaien in de gaard': { maaien: ['riet', .9, .588, .3] },
  'kastanjes rapen': { rapen: ['riet', .3, .22, .2] }, 'kastanjes zoeken': { rapen: ['riet', .3, .22, .2] },   // geritsel in het blad
  'blad naar de akker': { graven: ['riet', .5, .45, .3] }, 'vuur in het drooghuisje': { rapen: ['hout', .5, .22, .2] }, verzamelen: {},
};
export const PRAAT = new Set(['kring', 'zitten', 'deur', 'toekijken']);

/* WAT JE NIET ZIET, maar wel hoort: achter muren en daken. vanaf = jaar; pauze en reeks in seconden en slagen */
export const VERBORGEN = {
  aambeeld: { vanaf: 1, reeks: [7, 15], tempo: 1.05, pauze: [16, 55] },              // enkel als er een smidse is
  maalsteen: { vanaf: 1, reeks: [10, 24], tempo: .55, pauze: [30, 110] },            // het graan voor vandaag, vroeg in de morgen
  hond: { vanaf: 2, reeks: [2, 5], tempo: .9, pauze: [50, 170] },
  haan: { vanaf: 3, pauze: [11, 34] },                                               // rond zonsopgang; overdag zelden
  klok: { vanaf: 16, slag: 2.4, tussen: 5.5 },                                       // drie keer drie slagen: bij zonsopgang, op de middag, bij zonsondergang
};
/* STEMMEN: weinig en nooit twee keer hetzelfde (Thomas, 24-12-2026: "niet te veel spraak en wel een grote database") */
export const STEMMEN = { ver: 20, rust: [12, 34], herhaal: 25, half: 11 };          // ver: enkel binnen zoveel meter van waar je naar kijkt; rust in seconden; herhaal in minuten
/* GEROEZEMOES: hoe luid bij hoeveel pratende mensen, en hoeveel ervan blijft als je er vlakbij staat (dan hoor je de stemmen apart) */
export const MURMEL = { vol: 9, dichtbij: .4, kind: .8 };
/* HET UUR: hoe druk het dorp is: gloren, ochtend, middag, avond, na zonsondergang (zelfde vijf momenten als DAG in geluidregel.js) */
export const DRUK = { buiten: [.25, 1, .8, 1, .25], binnen: [.5, .6, .4, .8, 1] };
