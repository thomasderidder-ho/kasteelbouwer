/* Vogels van jaar 1: maten, kleuren en gedrag per soort. Alles in meter en seconden, op ware grootte.
   Lijf: doorsneden van staart naar snavel: [x (vooruit), hoogte van het midden, halve hoogte, halve breedte].
   slag = vleugelslagen per seconde. Gemeten waarden uit Pennycuick, ADA332288 (zilvermeeuw 3,1; zwarte kraai 3,9; merel 10,0; gierzwaluw 8,5); de andere zijn geschat naar gewicht. */
/* zachte kleurovergang tussen twee tinten, in twaalf stappen; f = iets toeval zodat de grens uit veertjes bestaat */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => { t = Math.round(Math.min(1, Math.max(0, t)) * 12) / 12; const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }, zacht = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, pluis = (x, h) => .5 * Math.sin(x * 410 + h * 9) * Math.sin(h * 23 + x * 130);
/* hals en gevouwen vleugel die kraai, merel en roodborst delen; elk heeft zijn eigen lijf */
const ZANGNEK = [[.055, 0], [.088, .013], [.122, .021]];
const SCHIL = [[.078, .026, .026, .002, .044], [.05, .045, .014, -.026, .054], [0, .049, .006, -.036, .057], [-.05, .045, .004, -.024, .047], [-.1, .035, .004, -.004, .031], [-.16, .025, .004, .002, .019], [-.22, .017, .005, .005, .011], [-.28, .009, .005, .004, .006]];
const rijs = x => Math.max(0, -x - .1) * .09;   // de vleugelpunt ligt boven op de staart, niet eronder
const effen = k => ({ kleurPen: (i, u, P) => P[k], kleurArm: (i, u, P) => P[k], kleurDek: (c, s, P) => P[k], kleurStaart: (i, u, P) => P[k], kleurVouw: (l, u, i, P) => P[k] });
/* maat = hoe groot de vogel echt is tegenover de maten in zijn tabel; zo krijgen kleine en grote vogels even fijne veren */
export const SOORT = {
  meeuw: {
    naam: 'geelpootmeeuw', slag: 3.1, kruis: 9.5, traag: 4.6, glij: .62, hoog: [7, 24], schrik: 9, loop: .32, pas: .17, wip: 0, rust: [14, 60], lucht: [18, 55],
    lijf: [[-.215, .006, .012, .016], [-.18, .004, .028, .034], [-.13, -.004, .048, .052], [-.07, -.012, .064, .066], [0, -.014, .071, .073], [.055, -.01, .068, .069], [.1, -.001, .056, .054], [.14, .012, .046, .043], [.17, .021, .0415, .037], [.197, .0265, .042, .036], [.222, .0275, .0385, .0325], [.243, .023, .031, .025], [.262, .0175, .021, .0145], [.274, .016, .0145, .009]],
    nek: [[.085, -.004], [.13, .01], [.185, .02]], oog: [.226, .0355, .0302, .0072], oogkleur: ['#e6d27a', '#c8542c'],
    snavel: { van: .246, tot: .327, y: .0165, h: .0178, b: .0092, haak: .013, knik: .66, kleur: '#e8b01e', vlek: ['#cf3a1e', .74], punt: '#e3b437' },
    vleugel: { schouder: [.07, .036, .042], arm: [.115, .14, .115], hand: 10, armpen: 16, dek: [.125, .13, .1, .07, .03], armlang: .182, handlang: [.186, .194, .206, .222, .242, .264, .286, .304, .316, .314], breed: .034, spits: .55 },
    vouw: { schil: [[.108, .03, .032, -.002, .05], [.075, .05, .02, -.034, .063], [0, .062, .008, -.05, .069], [-.08, .056, .005, -.032, .058], [-.15, .044, .004, -.006, .042], [-.22, .03, .004, .003, .025], [-.3, .019, .005, .006, .014], [-.385, .009, .006, .005, .008]], tip: -.385 },
    staart: { x: -.185, y: .006, lang: .155, breed: .034, n: 12, dicht: .05, open: .62, vork: 0 },
    poot: { x: -.018, y: -.066, z: .027, lang: .084, dij: .036, dik: .0052, teen: .056, vlies: true, kleur: '#dfae2c' },
    stand: { kantel: .16, nek: .72, kort: .42, dik: .1, staart: -.07 },
    zoom: ['#dde1e5', .16], wit: '#f1f0ec', grijs: '#8b939b', mantel: '#9aa1a8', zwart: '#1b1c20', onder: ['#e9ebec', .82],
    kleurLijf(x, h, o, P) { return h > .5 && x < .1 && x > -.13 ? P.mantel : P.wit; },
    kleurPen(i, u, P) { const w = [.985, .985, .98, .97, .965, .955, .95, .94, .93, .93][i], z = [1.2, 1.2, .97, .9, .8, .72, .64, .56, .48, .42][i]; if (i === 9 && u > .8 && u < .93) return P.wit; if (i === 8 && u > .86 && u < .93) return P.wit; return u > w ? P.wit : u > z ? P.zwart : P.grijs; },
    kleurArm(i, u, P) { return u > .87 ? P.wit : P.grijs; }, kleurDek(c, s, P) { return c < .02 ? P.wit : P.grijs; },
    kleurStaart(i, u, P) { return P.wit; },
    kleurVouw(laag, u, k, P) { return laag === 'hand' ? (u > .93 ? P.wit : P.zwart) : laag === 'binnen' ? (u > .86 ? P.wit : P.grijs) : P.grijs; },
  },
  kraai: {
    naam: 'bonte kraai', slag: 3.9, kruis: 9, traag: 4.4, glij: .75, hoog: [5, 16], schrik: 11, loop: .42, pas: .15, wip: 0, rust: [16, 55], lucht: [10, 28], sprong: 2.1, uitslag: [.42, 1],
    doet: { kijk: .24, loop: .3, pik: .3, poets: .1, rust: .06 },
    lijf: [[-.21, .012, .005, .02], [-.18, .012, .014, .026], [-.15, .011, .024, .032], [-.12, .008, .038, .042], [-.08, 0, .053, .054], [-.03, -.008, .066, .062], [.02, -.009, .068, .062], [.06, -.001, .06, .055], [.088, .012, .05, .046], [.11, .022, .0425, .0385], [.13, .0265, .038, .034], [.15, .0255, .0335, .029], [.166, .0225, .0275, .022], [.182, .0205, .0195, .0135]], nek: ZANGNEK, oog: [.151, .034, .0262, .0047], oogkleur: ['#20180f', '#17171a'],
    snavel: { van: .152, tot: .218, y: .021, h: .021, b: .0105, haak: .008, knik: .42, kleur: '#121317' },
    vleugel: { schouder: [.05, .028, .034], arm: [.082, .105, .085], hand: 10, armpen: 11, dek: [.1, .105, .085, .06, .025], armlang: .152, handlang: [.155, .162, .172, .186, .205, .222, .236, .242, .232, .2], breed: .036, spits: .5, vinger: .12 },
    vouw: { schil: SCHIL.map(r => [r[0] * 1.03, r[1] * 1.1, r[2], r[3] * 1.08, r[4] * 1.14]), tip: -.288, lift: .75 }, staart: { x: -.13, y: .01, lang: .172, breed: .04, n: 12, dicht: .06, open: .5, vork: 0, spits: .2, onder: 0 },
    poot: { x: -.004, y: -.054, z: .02, lang: .078, dij: .034, dik: .0056, teen: .045, achter: .8, kleur: '#1d1d20' }, stand: { kantel: .34, nek: .3, kort: .3, dik: .06, pikNek: -.75 },
    zoom: ['#4c5362', .14], grijs: '#8a8c8e', flank: '#6e6f71', dijkleur: '#5d5b58', zwart: '#1d1e24', onder: ['#3a3a40', .5], doorschijn: .12, ...effen('zwart'), kleurVouw: (l, u, i, P, t, x) => l === 'hand' ? P.zwart : mix(P.grijs, P.zwart, zacht(-.035, .035, t - .46 * Math.sqrt(Math.max(0, 1 - (Math.max(0, .02 - x) / .15) ** 2)))),
    kleurLijf(x, h, o, P) { const bef = x > .052 + h * .012 - Math.max(0, -h) * .042 * (o < .75 ? 1 : 0); const g = h < 0 ? mix(P.grijs, P.flank, zacht(0, .8, -h)) : P.grijs; if (x < -.135) return P.zwart; const rand = h > .1 ? .098 : .052 + h * .012 - Math.max(0, -h) * .042 * (o < .75 ? 1 : 0); return mix(g, P.zwart, zacht(-.007, .007, x - rand + .006 * pluis(x, h))); },
  },
  merel: {
    naam: 'merel', maat: .54, slag: 9.5, kruis: 8, traag: 4.5, glij: .25, hoog: [1.6, 4.5], schrik: 7, loop: .55, pas: .17, wip: 1, rust: [14, 45], lucht: [2, 6], sprong: 1.9, uitslag: [.55, 1.05], wipstaart: .5,
    doet: { kijk: .34, loop: .32, pik: .26, poets: .05, rust: .03 },
    lijf: [[-.21, .024, .005, .022], [-.18, .018, .014, .028], [-.15, .012, .026, .034], [-.12, .006, .039, .044], [-.08, -.003, .053, .054], [-.03, -.009, .065, .062], [.02, -.008, .066, .062], [.06, .001, .057, .054], [.088, .014, .0465, .044], [.11, .024, .0405, .0375], [.13, .029, .0385, .0335], [.148, .0285, .032, .0275], [.163, .025, .0225, .019], [.174, .0225, .0135, .0105]], nek: ZANGNEK, oog: [.148, .035, .0262, .0078], oogkleur: ['#0c0a08', '#e0a022'],
    snavel: { van: .16, tot: .212, y: .0215, h: .0102, b: .0066, haak: .003, knik: .7, kleur: '#f08c10' },
    vleugel: { schouder: [.05, .026, .034], arm: [.06, .075, .055], hand: 10, armpen: 9, dek: [.09, .095, .075, .05, .02], armlang: .145, handlang: [.145, .15, .156, .164, .174, .184, .192, .194, .182, .1], breed: .034, spits: .45 },
    vouw: { schil: SCHIL.map(r => [r[0] * (r[0] < 0 ? .84 : 1), r[1] * 1.08 + rijs(r[0]), r[2] + rijs(r[0]), r[3] * 1.08 + rijs(r[0]), r[4] * 1.14]), tip: -.235, lift: .6 }, staart: { x: -.125, y: .01, lang: .2, breed: .042, n: 12, dicht: .05, open: .5, vork: 0, spits: .18, onder: 0 },
    poot: { x: -.004, y: -.054, z: .02, lang: .075, dij: .03, dik: .0044, teen: .045, achter: .75, kleur: '#4a3a28' }, stand: { kantel: .36, nek: .24, kort: .35, dik: .06, pikNek: -.8, staart: .16 },
    zoom: ['#4a4644', .14], zwart: '#29262a', onder: ['#2c2a2c', .5], doorschijn: .1, ...effen('zwart'), kleurLijf: (x, h, o, P) => P.zwart,
  },
  roodborst: {
    naam: 'roodborst', maat: .31, slag: 14, kruis: 6.5, traag: 3.6, glij: .1, hoog: [1, 2.6], schrik: 2.6, loop: .4, pas: .11, wip: 1, rust: [10, 32], lucht: [1.2, 3], sprong: 1.5, uitslag: [.6, 1.05], wipstaart: .35,
    doet: { kijk: .44, loop: .3, pik: .22, poets: .03, rust: .01 },
    lijf: [[-.185, .02, .005, .02], [-.155, .016, .014, .026], [-.13, .012, .025, .032], [-.105, .006, .04, .042], [-.07, -.004, .055, .054], [-.025, -.012, .07, .066], [.02, -.01, .071, .067], [.055, .003, .066, .063], [.082, .014, .059, .056], [.104, .025, .0515, .048], [.125, .032, .044, .0405], [.145, .033, .0325, .029], [.16, .029, .022, .019], [.17, .027, .013, .01]], nek: [[.05, .002], [.08, .016], [.112, .028]], oog: [.143, .0385, .0288, .0085], oogkleur: ['#0b0908', '#1a1512'],
    snavel: { van: .16, tot: .198, y: .0265, h: .0062, b: .0046, haak: .002, knik: .7, kleur: '#2e2a26' },
    vleugel: { schouder: [.045, .03, .042], arm: [.055, .07, .05], hand: 10, armpen: 9, dek: [.09, .095, .075, .05, .02], armlang: .15, handlang: [.15, .154, .158, .164, .172, .178, .18, .176, .16, .1], breed: .034, spits: .4 },
    vouw: { schil: SCHIL.map(r => [r[0] * (r[0] < 0 ? .72 : .95), r[1] * 1.1 + rijs(r[0]), r[2] + rijs(r[0]), r[3] * .9 + rijs(r[0]), r[4] * 1.2]), tip: -.2, lift: .55 }, staart: { x: -.115, y: .012, lang: .16, breed: .036, n: 12, dicht: .05, open: .45, vork: .02, spits: .16, onder: 0 },
    poot: { x: 0, y: -.064, z: .024, lang: .092, dij: .026, dik: .0036, teen: .05, achter: .75, kleur: '#5b4030' }, stand: { kantel: .46, nek: .06, kort: .42, dik: .08, pikNek: -.9, staart: .1 },
    zoom: ['#94835f', .16], beige: '#a98f68', bruin: '#6d6243', oranje: '#c26a2c', wit: '#d9d2c2', grijs: '#8d949b', veer: '#5e523a', onder: ['#a89e8a', .6], doorschijn: .3, ...effen('veer'),
    kleurLijf(x, h, o, P) { const p = pluis(x, h), voor = x > .148, keel = voor ? .62 : x > .1 ? .42 + (x - .1) * 2 : .3 - (.1 - x) * 1.7, onder = mix(P.bruin, mix(P.beige, P.wit, zacht(.35, .8, -h)), zacht(-.02, .34, -h + .1 * p)), band = Math.min(zacht(-.01, .035, x), 1 - zacht(keel + .16, keel + .34, h + .1 * p)), k = zacht(-.07, .07, keel - h + .1 * p) * zacht(-.008, .026, x + .012 * p); return mix(mix(onder, P.grijs, h > -.1 ? band * .6 : band * .45), P.oranje, k); },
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
    lijf: [[-.15, .008, .009, .012], [-.12, .005, .022, .026], [-.08, 0, .035, .038], [-.03, -.004, .044, .046], [.02, -.003, .046, .047], [.06, .004, .042, .044], [.088, .012, .037, .04], [.11, .018, .033, .036], [.13, .021, .029, .0325], [.148, .0205, .0235, .027], [.162, .018, .016, .02], [.172, .016, .009, .013]], nek: ZANGNEK, oog: [.144, .0255, .0268, .0058], oogkleur: ['#0b0908', '#141416'],
    snavel: { van: .16, tot: .183, y: .016, h: .0056, b: .0095, haak: .002, knik: .6, kleur: '#17171a' },
    vleugel: { schouder: [.052, .024, .03], arm: [.045, .06, .07], hand: 10, armpen: 9, dek: [.085, .09, .075, .055, .02], armlang: .12, handlang: [.125, .14, .16, .182, .206, .23, .252, .27, .284, .29], breed: .028, spits: .7, pijl: .25 },
    vouw: { schil: SCHIL.map(r => { const o = Math.max(0, -r[0] - .06) * .2; return [r[0] * 1.13, r[1] * .8 + o, r[2] * .8, r[3] * .8 + o, r[4] * .8]; }), tip: -.355, lift: .7 }, staart: { x: -.13, y: .004, lang: .125, breed: .017, n: 12, dicht: .13, open: .6, vork: 1.75, macht: 4, spits: .75, onder: 0 },
    poot: { x: 0, y: -.045, z: .014, lang: .036, dij: .016, dik: .003, teen: .025, achter: .7, kleur: '#2c2420' }, stand: { kantel: .32, nek: .1, kort: .4, dik: .06, staart: .29 },
    zoom: ['#46598c', .22], blauw: '#19223f', rood: '#8e3519', buik: '#ddcbb0', onder: ['#b9ad9c', .75], doorschijn: .35, ...effen('blauw'), kleurLijf: (x, h, o, P) => { const p = pluis(x, h); if (x > .16 && h > .1) return P.rood; const buik = mix(P.blauw, P.buik, zacht(0, .16, -h - .02 + .1 * p) * (1 - zacht(.052, .062, x))); return mix(buik, P.rood, zacht(.088, .096, x) * zacht(.02, .2, -h - .12 + .1 * p)); },
  },
  kraanvogel: {
    naam: 'kraanvogel', maat: 2, slag: 2.4, kruis: 13, traag: 6.5, glij: .7, hoog: [14, 34], schrik: 16, loop: .5, pas: .42, wip: 0, rust: [60, 200], lucht: [20, 50], sprong: 2.6, uitslag: [.36, .85],
    doet: { kijk: .3, loop: .3, pik: .28, poets: .1, rust: .02 }, hals: [.7, 1.4],
    lijf: [[-.17, .01, .015, .018], [-.13, .004, .036, .036], [-.07, -.006, .058, .055], [0, -.01, .066, .062], [.05, .002, .057, .051], [.085, .013, .042, .036], [.115, .02, .035, .03], [.15, .0255, .0265, .0225], [.19, .029, .0162, .0142], [.24, .032, .0132, .0118], [.285, .035, .0128, .0115], [.305, .0375, .0168, .0138], [.325, .038, .0185, .0146], [.343, .0355, .0145, .0115], [.354, .033, .0095, .0075]], nek: [[.085, .014], [.19, .029], [.284, .0355]], oog: [.333, .041, .0126, .0029], oogkleur: ['#c8571e', '#1a1a1c'],
    snavel: { van: .345, tot: .409, y: .033, h: .0078, b: .0048, haak: .001, knik: .8, kleur: '#77745e', punt: '#5a5748' },
    vleugel: { schouder: [.055, .032, .034], arm: [.125, .15, .08], hand: 10, armpen: 16, dek: [.115, .12, .095, .065, .03], armlang: .165, handlang: [.17, .175, .182, .192, .205, .216, .224, .226, .218, .198], breed: .036, spits: .5, vinger: .16 },
    vouw: { schil: SCHIL.map(r => [r[0] * .9, r[1] * 1.12, r[2], r[3] * 1.05, r[4] * 1.1]), tip: -.25 }, staart: { x: -.15, y: .008, lang: .11, breed: .034, n: 12, dicht: .06, open: .5, vork: 0, spits: .3, onder: 0 },
    pluim: { x: -.06, y: .034, breed: .042, lang: .28, veer: .021 }, poot: { x: -.02, y: -.05, z: .024, lang: .235, dij: .034, dik: .0044, trek: .1, hiel: .46, knik: .07, veer: .16, teen: .056, achter: .3, kleur: '#2b2a2b' }, stand: { kantel: .2, nek: 1, kop: .05, pikNek: -1.0 },
    zoom: ['#a4abb1', .18], grijs: '#777e85', donker: '#1f2024', wit: '#d8d8d4', rood: '#a8301f', onder: ['#a9adb2', .5], doorschijn: .3,
    kleurLijf(x, h, o, P) { const p = pluis(x, h); if (x > .315 && x < .345 && h > .72) return P.rood; if (x > .322) return P.donker; if (x > .16) return mix(P.donker, P.wit, zacht(-.12, .12, h - .05 + .1 * p + (x > .29 ? (x - .29) * 8 : 0))); return mix(P.grijs, h > .3 ? P.wit : P.donker, zacht(.125, .165, x + .02 * p + (h < 0 ? .02 : 0))); },
    kleurPen: (i, u, P) => P.donker, kleurArm: (i, u, P) => u > .5 ? P.donker : P.grijs, kleurDek: (c, s, P) => s > .78 && c > .5 ? P.donker : P.grijs, kleurStaart: (i, u, P) => u > .75 ? P.donker : P.grijs, kleurVouw: (l, u, k, P) => l === 'pluim' ? mix(P.grijs, P.donker, zacht(.2, .95, u + (k % 3) * .1)) : l === 'hand' || l === 'binnen' && u > .35 ? P.donker : P.grijs,
  },
  /* steenarend: spanwijdte ruim 2 m, brede vleugel met losse vingers, licht opgetild in de glijvlucht; goudbruine nek. Vorm en kleur uit algemene kennis */
  arend: {
    naam: 'steenarend', maat: 1.42, slag: 2.6, kruis: 13, traag: 7, glij: 1, hoog: [40, 70], schrik: 0, loop: 0, pas: .1, wip: 0, rust: [1, 2], lucht: [1e9, 1e9], uitslag: [.3, .7], ver: 900,
    lijf: [[-.2, .008, .014, .024], [-.165, .004, .032, .04], [-.12, -.002, .05, .054], [-.06, -.008, .066, .066], [0, -.01, .073, .072], [.055, -.006, .069, .069], [.1, .002, .057, .058], [.135, .011, .046, .047], [.165, .018, .039, .039], [.19, .021, .035, .034], [.212, .0205, .03, .0285], [.23, .018, .023, .0215], [.244, .015, .015, .0135]], nek: [[.08, -.002], [.12, .008], [.165, .018]], oog: [.214, .0285, .0245, .0052], oogkleur: ['#7a5420', '#1a1410'],
    snavel: { van: .232, tot: .287, y: .0155, h: .027, b: .0125, haak: .017, knik: .4, kleur: '#2a2826', vlek: ['#caa02c', .2], punt: '#1a1919' },
    vleugel: { schouder: [.075, .03, .044], arm: [.12, .15, .1], hand: 10, armpen: 15, dek: [.15, .16, .13, .09, .035], armlang: .235, handlang: [.24, .245, .255, .272, .295, .318, .332, .335, .32, .275], breed: .047, spits: .42, vinger: .3 },
    vouw: { schil: SCHIL.map(r => [r[0] * 1.2, r[1] * 1.3, r[2], r[3] * 1.3, r[4] * 1.35]), tip: -.34, lift: .75 }, staart: { x: -.15, y: .006, lang: .215, breed: .046, n: 12, dicht: .07, open: .5, vork: 0, spits: .25, onder: 0 },
    poot: { x: -.02, y: -.056, z: .026, lang: .07, dij: .04, dik: .009, teen: .055, achter: .8, trek: .9, kleur: '#8a6a2c' }, stand: { kantel: .5, nek: .2, kort: .3, dik: .06 },
    zoom: ['#6b5136', .2], bruin: '#38291c', licht: '#5d442b', goud: '#a87a3c', pen: '#241b14', grijs: '#6a5b49', onder: ['#5e4a36', .5], doorschijn: .16, ...effen('bruin'),
    kleurPen: (i, u, P) => u > .5 ? P.pen : P.grijs, kleurArm: (i, u, P) => u > .8 ? P.pen : P.grijs, kleurDek: (c, s, P) => c < .4 ? P.licht : P.bruin, kleurStaart: (i, u, P) => u > .72 ? P.pen : P.grijs,
    kleurLijf: (x, h, o, P) => mix(P.bruin, P.goud, zacht(.105, .18, x + .02 * pluis(x, h)) * zacht(-.75, .1, h)),
  },
};
