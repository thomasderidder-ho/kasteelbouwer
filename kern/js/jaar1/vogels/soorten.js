/* Vogels van jaar 1: maten, kleuren en gedrag per soort. Alles in meter en seconden, op ware grootte.
   Lijf: doorsneden van staart naar snavel: [x (vooruit), hoogte van het midden, halve hoogte, halve breedte].
   slag = vleugelslagen per seconde. Gemeten waarden uit Pennycuick, ADA332288 (zilvermeeuw 3,1; zwarte kraai 3,9; merel 10,0; gierzwaluw 8,5); de andere zijn geschat naar gewicht. */
const maal = (T, m, dik = 1, y = 0) => T.map(([a, b, c, d]) => c === undefined ? [a * m, b * m + y] : [a * m, b * m + y, c * m * dik, d * m * dik]);
/* de gewone zangvogelbouw, van kraai tot roodborst: rechter op de poten dan een meeuw, met een kortere hals */
const ZANG = [[-.15, .01, .011, .015], [-.12, .006, .03, .034], [-.08, -.002, .047, .048], [-.03, -.008, .058, .056], [.02, -.008, .058, .055], [.06, 0, .049, .047], [.088, .012, .0385, .036], [.11, .021, .0325, .03], [.13, .026, .032, .0275], [.15, .026, .0275, .0235], [.165, .0225, .0205, .017], [.178, .02, .0135, .01]], ZANGNEK = [[.055, 0], [.088, .013], [.122, .021]];
const SCHIL = [[.078, .026, .026, .002, .044], [.05, .045, .014, -.026, .054], [0, .049, .006, -.036, .057], [-.05, .045, .004, -.024, .047], [-.1, .035, .004, -.004, .031], [-.16, .025, .004, .002, .019], [-.22, .017, .005, .005, .011], [-.28, .009, .005, .004, .006]];
const effen = k => ({ kleurPen: (i, u, P) => P[k], kleurArm: (i, u, P) => P[k], kleurDek: (c, s, P) => P[k], kleurStaart: (i, u, P) => P[k], kleurVouw: (l, u, i, P) => P[k] });
/* maat = hoe groot de vogel echt is tegenover de maten in zijn tabel; zo krijgen kleine en grote vogels even fijne veren */
export const SOORT = {
  meeuw: {
    naam: 'geelpootmeeuw', slag: 3.1, kruis: 9.5, traag: 4.6, glij: .62, hoog: [7, 24], schrik: 9, loop: .32, pas: .17, wip: 0, rust: [14, 60], lucht: [18, 55],
    lijf: [[-.215, .006, .012, .016], [-.18, .004, .028, .034], [-.13, -.004, .048, .052], [-.07, -.012, .064, .066], [0, -.014, .071, .073], [.055, -.01, .068, .069], [.1, -.001, .056, .054], [.14, .012, .042, .039], [.17, .021, .036, .032], [.197, .026, .0375, .0315], [.222, .0265, .035, .029], [.243, .022, .0275, .0225], [.262, .0165, .0175, .0125], [.274, .016, .0125, .008]],
    nek: [[.085, -.004], [.13, .01], [.185, .02]], oog: [.226, .0345, .0268, .0068], oogkleur: ['#e6d27a', '#c8542c'],
    snavel: { van: .248, tot: .319, y: .016, h: .0132, b: .0085, haak: .011, knik: .66, kleur: '#e8b01e', vlek: ['#cf3a1e', .74], punt: '#e3b437' },
    vleugel: { schouder: [.07, .036, .042], arm: [.115, .14, .115], hand: 10, armpen: 16, dek: [.125, .13, .1, .07, .03], armlang: .182, handlang: [.186, .194, .206, .222, .242, .264, .286, .304, .316, .314], breed: .034, spits: .55 },
    vouw: { schil: [[.108, .03, .032, -.002, .05], [.075, .05, .02, -.034, .063], [0, .062, .008, -.05, .069], [-.08, .056, .005, -.032, .058], [-.15, .044, .004, -.006, .042], [-.22, .03, .004, .003, .025], [-.3, .019, .005, .006, .014], [-.385, .009, .006, .005, .008]], tip: -.385 },
    staart: { x: -.185, y: .006, lang: .155, breed: .034, n: 12, dicht: .05, open: .62, vork: 0 },
    poot: { x: -.018, y: -.066, z: .027, lang: .084, dij: .03, dik: .0042, teen: .05, vlies: true, kleur: '#dfae2c' },
    stand: { kantel: .16, nek: .62 },
    wit: '#f1f0ec', grijs: '#8b939b', mantel: '#9aa1a8', zwart: '#1b1c20', onder: ['#e9ebec', .82],
    kleurLijf(x, h, o, P) { return h > .5 && x < .1 && x > -.13 ? P.mantel : P.wit; },
    kleurPen(i, u, P) { const w = [.985, .985, .98, .97, .965, .955, .95, .94, .93, .93][i], z = [1.2, 1.2, .97, .9, .8, .72, .64, .56, .48, .42][i]; if (i === 9 && u > .8 && u < .93) return P.wit; if (i === 8 && u > .86 && u < .93) return P.wit; return u > w ? P.wit : u > z ? P.zwart : P.grijs; },
    kleurArm(i, u, P) { return u > .87 ? P.wit : P.grijs; }, kleurDek(c, s, P) { return c < .02 ? P.wit : P.grijs; },
    kleurStaart(i, u, P) { return P.wit; },
    kleurVouw(laag, u, k, P) { return laag === 'hand' ? (u > .955 ? P.wit : P.zwart) : laag === 'binnen' || laag === 'schouder' ? (u > .84 ? P.wit : P.grijs) : P.grijs; },
  },
  kraai: {
    naam: 'bonte kraai', slag: 3.9, kruis: 9, traag: 4.4, glij: .75, hoog: [5, 16], schrik: 11, loop: .42, pas: .15, wip: 0, rust: [16, 55], lucht: [10, 28], sprong: 2.1, uitslag: [.42, 1],
    doet: { kijk: .24, loop: .3, pik: .3, poets: .1, rust: .06 },
    lijf: ZANG, nek: ZANGNEK, oog: [.15, .0325, .0212, .0043], oogkleur: ['#20180f', '#17171a'],
    snavel: { van: .164, tot: .227, y: .0195, h: .0128, b: .0072, haak: .008, knik: .5, kleur: '#1b1b1e' },
    vleugel: { schouder: [.05, .028, .034], arm: [.082, .105, .085], hand: 10, armpen: 11, dek: [.1, .105, .085, .06, .025], armlang: .152, handlang: [.155, .162, .172, .186, .205, .222, .236, .242, .232, .2], breed: .036, spits: .5, vinger: .12 },
    vouw: { schil: SCHIL, tip: -.28 }, staart: { x: -.13, y: .01, lang: .182, breed: .04, n: 12, dicht: .06, open: .5, vork: 0, spits: .2, onder: 0 },
    poot: { x: -.004, y: -.054, z: .02, lang: .066, dij: .034, dik: .0037, teen: .042, achter: .8, kleur: '#1d1d20' }, stand: { kantel: .36, nek: .22, pikNek: -.75 },
    grijs: '#948e86', zwart: '#1d1e24', onder: ['#3a3a40', .5], doorschijn: .12, ...effen('zwart'), kleurVouw: (l, u, i, P, t) => l !== 'hand' && (l === 'rug' || l === 'schouder' || l === 'dek') && t < .44 ? P.grijs : P.zwart,
    kleurLijf(x, h, o, P) { const bef = x > .052 + h * .012 - Math.max(0, -h) * .042 * (o < .75 ? 1 : 0); return bef && !(h > .1 && x < .1) ? P.zwart : x < -.125 ? P.zwart : P.grijs; },
  },
  merel: {
    naam: 'merel', maat: .54, slag: 9.5, kruis: 8, traag: 4.5, glij: .25, hoog: [1.6, 4.5], schrik: 7, loop: .55, pas: .17, wip: 1, rust: [14, 45], lucht: [2, 6], sprong: 1.9, uitslag: [.55, 1.05], wipstaart: .5,
    doet: { kijk: .34, loop: .32, pik: .26, poets: .05, rust: .03 },
    lijf: maal(ZANG, 1, 1.02), nek: ZANGNEK, oog: [.149, .032, .0215, .0058], oogkleur: ['#0c0a08', '#d99a22'],
    snavel: { van: .166, tot: .213, y: .0195, h: .0085, b: .0056, haak: .003, knik: .7, kleur: '#e08f1c' },
    vleugel: { schouder: [.05, .026, .034], arm: [.06, .075, .055], hand: 10, armpen: 9, dek: [.09, .095, .075, .05, .02], armlang: .145, handlang: [.145, .15, .156, .164, .174, .184, .192, .194, .182, .1], breed: .034, spits: .45 },
    vouw: { schil: SCHIL.map(r => [r[0] * (r[0] < 0 ? .84 : 1), ...r.slice(1)]), tip: -.235 }, staart: { x: -.13, y: .01, lang: .2, breed: .036, n: 12, dicht: .05, open: .5, vork: 0, spits: .18, onder: 0 },
    poot: { x: -.004, y: -.054, z: .02, lang: .075, dij: .028, dik: .0032, teen: .045, achter: .75, kleur: '#4a3a28' }, stand: { kantel: .34, nek: .26, pikNek: -.8, staart: .1 },
    zwart: '#211f22', onder: ['#2c2a2c', .5], doorschijn: .1, ...effen('zwart'), kleurLijf: (x, h, o, P) => P.zwart,
  },
  roodborst: {
    naam: 'roodborst', maat: .31, slag: 14, kruis: 6.5, traag: 3.6, glij: .1, hoog: [1, 2.6], schrik: 2.6, loop: .4, pas: .11, wip: 1, rust: [10, 32], lucht: [1.2, 3], sprong: 1.5, uitslag: [.6, 1.05], wipstaart: .35,
    doet: { kijk: .44, loop: .3, pik: .22, poets: .03, rust: .01 },
    lijf: [[-.13, .012, .011, .015], [-.105, .006, .033, .036], [-.07, -.004, .055, .054], [-.025, -.012, .07, .066], [.02, -.01, .071, .067], [.055, .004, .061, .058], [.082, .018, .05, .048], [.104, .029, .043, .041], [.125, .034, .0395, .036], [.145, .033, .0325, .029], [.16, .029, .022, .019], [.17, .027, .013, .01]], nek: [[.05, .002], [.08, .016], [.112, .028]], oog: [.142, .038, .0265, .0088], oogkleur: ['#0b0908', '#1a1512'],
    snavel: { van: .16, tot: .198, y: .0265, h: .0062, b: .0046, haak: .002, knik: .7, kleur: '#2e2a26' },
    vleugel: { schouder: [.045, .03, .042], arm: [.055, .07, .05], hand: 10, armpen: 9, dek: [.09, .095, .075, .05, .02], armlang: .15, handlang: [.15, .154, .158, .164, .172, .178, .18, .176, .16, .1], breed: .034, spits: .4 },
    vouw: { schil: SCHIL.map(r => [r[0] * (r[0] < 0 ? .72 : .95), r[1] * 1.1, r[2], r[3] * .9, r[4] * 1.16]), tip: -.2 }, staart: { x: -.115, y: .012, lang: .175, breed: .032, n: 12, dicht: .05, open: .45, vork: .02, spits: .16, onder: 0 },
    poot: { x: 0, y: -.064, z: .024, lang: .092, dij: .02, dik: .0027, teen: .05, achter: .75, kleur: '#5b4030' }, stand: { kantel: .42, nek: .1, pikNek: -.9, staart: .12 },
    bruin: '#6d6243', oranje: '#c9601c', wit: '#d9d2c2', grijs: '#8d949b', veer: '#5e523a', onder: ['#a89e8a', .6], doorschijn: .3, ...effen('veer'),
    kleurLijf(x, h, o, P) { const keel = x > .1 ? .5 - (x - .1) * 2 : .32 - (.1 - x) * 1.5, r = x > -.012 && h < keel; if (r) return P.oranje; if (x > .02 && h < keel + .22 && x < .15) return P.grijs; if (h < -.28) return P.wit; return P.bruin; },
  },
  gierzwaluw: {
    naam: 'gierzwaluw', maat: .4, slag: 8.5, kruis: 12.5, traag: 6, glij: .8, hoog: [9, 34], schrik: 0, loop: 0, pas: .1, wip: 0, rust: [1, 2], lucht: [1e9, 1e9], uitslag: [.4, .75],
    lijf: [[-.17, .004, .01, .014], [-.13, .002, .027, .03], [-.08, 0, .041, .044], [-.03, -.002, .049, .052], [.02, 0, .05, .053], [.06, .003, .046, .049], [.09, .006, .041, .044], [.115, .008, .037, .039], [.135, .008, .03, .033], [.15, .006, .02, .024], [.16, .004, .011, .014]], nek: [[.05, .002], [.08, .004], [.105, .006]], oog: [.135, .014, .03, .0062], oogkleur: ['#0b0908', '#1a1512'],
    snavel: { van: .152, tot: .17, y: .004, h: .005, b: .009, haak: .003, knik: .5, kleur: '#191614' },
    vleugel: { schouder: [.065, .022, .036], arm: [.035, .04, .075], hand: 10, armpen: 7, dek: [.085, .085, .075, .055, .02], armlang: .1, handlang: [.105, .125, .15, .18, .212, .246, .28, .31, .335, .35], breed: .026, spits: .8, pijl: .5, vlak: 1, sikkel: 1 },
    vouw: { schil: SCHIL.map(r => [r[0] * 1.3, ...r.slice(1).map(v => v * .8)]), tip: -.37 }, staart: { x: -.15, y: .004, lang: .13, breed: .02, n: 10, dicht: .1, open: .42, vork: .5, spits: .5, onder: 0 },
    poot: { x: -.05, y: -.03, z: .012, lang: .012, dij: .004, dik: .003, teen: .01, achter: .5, kleur: '#241d18' }, stand: { kantel: .2, nek: .1 },
    bruin: '#352d27', keel: '#8e8272', onder: ['#4a4138', .6], doorschijn: .3, ...effen('bruin'), kleurLijf: (x, h, o, P) => x > .108 && h < -.45 ? P.keel : P.bruin,
  },
  zwaluw: {
    naam: 'boerenzwaluw', maat: .36, slag: 7.5, kruis: 9, traag: 4, glij: .6, hoog: [1.5, 7], schrik: 1.5, loop: 0, pas: .1, wip: 0, rust: [5, 14], lucht: [8, 22], sprong: 1.6, uitslag: [.5, .95], doet: { kijk: .7, poets: .3 },
    lijf: maal(ZANG, .95, .82), nek: ZANGNEK, oog: [.14, .027, .0175, .0052], oogkleur: ['#0b0908', '#141416'],
    snavel: { van: .158, tot: .184, y: .018, h: .0055, b: .0085, haak: .002, knik: .6, kleur: '#17171a' },
    vleugel: { schouder: [.052, .024, .03], arm: [.045, .06, .07], hand: 10, armpen: 9, dek: [.085, .09, .075, .055, .02], armlang: .12, handlang: [.125, .14, .16, .182, .206, .23, .252, .27, .284, .29], breed: .028, spits: .7, pijl: .25 },
    vouw: { schil: SCHIL.map(r => [r[0] * 1.15, ...r.slice(1).map(v => v * .86)]), tip: -.33 }, staart: { x: -.13, y: .008, lang: .13, breed: .02, n: 12, dicht: .09, open: .55, vork: 1.1, spits: .6, onder: 0 },
    poot: { x: 0, y: -.045, z: .014, lang: .03, dij: .012, dik: .0026, teen: .025, achter: .7, kleur: '#2c2420' }, stand: { kantel: .5, nek: .1 },
    blauw: '#1b2338', rood: '#8a2f18', buik: '#ddcbb0', onder: ['#b9ad9c', .75], doorschijn: .35, ...effen('blauw'), kleurLijf: (x, h, o, P) => x > .085 && h < -.1 ? P.rood : x > .06 && h < .15 ? P.blauw : h < -.05 ? P.buik : P.blauw,
  },
  kraanvogel: {
    naam: 'kraanvogel', maat: 2, slag: 2.4, kruis: 13, traag: 6.5, glij: .7, hoog: [14, 34], schrik: 16, loop: .5, pas: .42, wip: 0, rust: [60, 200], lucht: [20, 50], sprong: 2.6, uitslag: [.36, .85],
    doet: { kijk: .3, loop: .3, pik: .28, poets: .1, rust: .02 }, hals: [.95, 1.12],
    lijf: [[-.17, .01, .015, .018], [-.13, .004, .036, .036], [-.07, -.006, .058, .055], [0, -.01, .066, .062], [.05, .002, .055, .049], [.085, .014, .037, .031], [.115, .022, .0225, .019], [.16, .027, .0155, .0135], [.22, .031, .0125, .011], [.28, .035, .0118, .0102], [.305, .037, .0145, .012], [.327, .037, .0155, .0125], [.347, .034, .0115, .0092], [.356, .032, .0075, .006]], nek: [[.085, .014], [.19, .029], [.284, .0355]], oog: [.334, .0395, .0108, .0026], oogkleur: ['#c8571e', '#1a1a1c'],
    snavel: { van: .346, tot: .402, y: .032, h: .0066, b: .0042, haak: .001, knik: .8, kleur: '#8d8a72', punt: '#6d6a58' },
    vleugel: { schouder: [.055, .032, .034], arm: [.125, .15, .08], hand: 10, armpen: 16, dek: [.115, .12, .095, .065, .03], armlang: .165, handlang: [.17, .175, .182, .192, .205, .216, .224, .226, .218, .198], breed: .036, spits: .5, vinger: .16 },
    vouw: { schil: SCHIL.map(r => [r[0] * .9, r[1] * 1.12, r[2], r[3] * 1.05, r[4] * 1.1]), tip: -.25 }, staart: { x: -.15, y: .008, lang: .11, breed: .034, n: 12, dicht: .06, open: .5, vork: 0, spits: .3, onder: 0 },
    poot: { x: -.02, y: -.058, z: .024, lang: .185, dij: .05, dik: .0042, teen: .05, achter: .3, kleur: '#2b2a2b' }, stand: { kantel: .22, nek: 1, pikNek: -1.0 },
    grijs: '#777e85', donker: '#1f2024', wit: '#d8d8d4', rood: '#a8301f', onder: ['#a9adb2', .5], doorschijn: .3,
    kleurLijf(x, h, o, P) { if (x > .326 && h > .55) return P.rood; if (x > .3) return h > .1 || o < .4 ? P.donker : P.wit; if (x > .15) return h > .25 ? P.wit : P.donker; return P.grijs; },
    kleurPen: (i, u, P) => P.donker, kleurArm: (i, u, P) => u > .5 ? P.donker : P.grijs, kleurDek: (c, s, P) => s > .78 && c > .5 ? P.donker : P.grijs, kleurStaart: (i, u, P) => u > .75 ? P.donker : P.grijs, kleurVouw: (l, u, k, P) => l === 'hand' || l === 'binnen' && u > .35 ? P.donker : P.grijs,
  },
};
