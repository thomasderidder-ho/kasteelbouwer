/* Bloemen en vruchten waaraan je een struik herkent: aardbeien, cistusrozen met geel hart, mirtebloemen met hun bos meeldraden, trosjes bessen, schermen.
   Ze komen boven op het blad van struikkroon.js, aan de uiteinden van de twijgen, met dezelfde bouwstenen als de kruiden (kruidkaart.js): elk onderdeel heeft een eigen tekening en zes seizoenskleuren.
   Maten: ongeveer 1,2 tot 1,5 keer de echte bloem of vrucht, anders vallen ze op een paar meter weg. Seizoenen volgens algemene plantenkennis van Corsica en Sardinië; aantallen zijn een schatting en het beeld gaat voor. */
import { h2 } from './land.js';
import { V, tel, jaar, Plan } from './kruidkaart.js';
export const OP = V(0, .8, 0), G = 2.39996;
/* uiteinden die vrij aan de buitenkant hangen; deel = welk aandeel, van = vanaf welke hoogte in de struik (0 voet, 1 top) */
export const kies = (uit, deel, zaad, van = 0) => { const h = Math.max(...uit.map(q => q.p.y)); return uit.filter((q, i) => h2(i, zaad) < deel * tel(1, 1.2) && q.p.y > h * van && q.licht > .45); };
export const top = (q, m, f = 1.5) => q.p.clone().addScaledVector(q.d, m * f), kijk = (q, k = .6) => q.n.clone().multiplyScalar(k).add(q.d).add(V(0, .35, 0)).normalize();
/* open bloem met een hart in een andere kleur */
export const roos = (b, cel, P, d, r, deel, hart, k, rh = .3) => { b.kom(cel, P, d, r * (.88 + .24 * h2(k, 731)), r * .32, OP, deel, .9 + .2 * h2(k, 732), tel(5, 4)); b.schijf('strohoofd', P.clone().addScaledVector(d, r * .3), d, r * rh, OP, hart, 1); };
/* trosje aan de twijg, half onder het blad: hangend (y < 0) of rechtop */
export const tros = (b, cel, q, m, l, w, deel, k, y, f = 1.3) => { const d = q.n.clone().multiplyScalar(.55).add(V((h2(k, 733) - .5) * .5, y, (h2(k, 734) - .5) * .5)).normalize(); b.twijg(cel, top(q, m, f).addScaledVector(q.n, .025), d, l, w, OP, deel, .88 + .24 * h2(k, 735), tel(2, 1), k); };

export const TOOI = {
  /* aardbeiboom: in dezelfde maanden trosjes witte urnbloemen en rijpe vruchten van vorig jaar, van geel over oranje naar rood */
  arbousier: { delen: [jaar([178, 172, 140, 1], [176, 172, 146, 1]), jaar([168, 34, 14, 1, 196, 96, 18], [164, 28, 14, 1, 188, 72, 16], null, null, [120, 128, 60, .6], [186, 150, 62, .85])],
    bouw(b, uit, m) { kies(uit, .3, 741, .2).forEach((q, k) => { if (k % 4 === 0) tros(b, 'urntros', q, m, .1, .045, 0, k, -.6); else for (let i = 0; i < 1 + k % 3; i++) { const a = i * G + k; b.kom('vrucht', top(q, m, 1.45).addScaledVector(q.n, .05).add(V(Math.cos(a) * .05, -.03 - .035 * i, Math.sin(a) * .05)), q.n.clone().add(V(0, .3, 0)).normalize(), (.034 + .008 * h2(k, i + 742)), -.032, OP, 1, .86 + .28 * h2(k, i + 743), tel(6, 4)); } }); } },
  /* mastiek: rood naar zwart rijpende bessen dicht op de twijg, in de lente donkerrode bloemtrosjes */
  mastiek: { delen: [jaar([122, 16, 10, 1, 34, 16, 18], [36, 16, 18, 1, 96, 14, 12], null, null, [134, 34, 20, .8], [138, 18, 12, 1]), jaar(null, null, [146, 52, 38, 1])],
    bouw(b, uit, m) { kies(uit, .4, 745).forEach((q, k) => { tros(b, 'besros', q, m, .1, .05, k % 3 ? 0 : 1, k, .5, 1.25); }); } },
  /* mirte: witte bloemen met een ronde bos meeldraden, elk op een eigen steeltje; blauwzwarte bessen in de herfst */
  mirte: { delen: [jaar(null, null, null, [226, 222, 208, .8], [232, 228, 214, 1]), jaar([52, 54, 82, 1], [46, 46, 70, 1], null, null, null, [92, 108, 74, .8]), jaar(null, null, null, [214, 200, 140, .8], [218, 204, 146, 1])],
    bouw(b, uit, m) { kies(uit, .6, 751, .15).forEach((q, k) => { const d = kijk(q, .9), P = top(q, m, 1.25).addScaledVector(q.n, .045); if (k % 3) { roos(b, 'mirtebloem', P, d, .04, 0, 2, k, .16); b.twijg('distelbloem', P, d, .034, .032, OP, 2, 1, 2, k); } else for (let i = 0; i < 2; i++) b.kom('vrucht', P.clone().addScaledVector(q.d, i * .035 - .03), d, .015, -.016, OP, 1, .9 + .2 * h2(k, i), tel(5, 4)); }); } },
  /* roze cistus: grote gekreukte bloemen met geel hart, bovenop de struik */
  cistusr: { delen: [jaar(null, null, [190, 74, 136, .7], [192, 74, 138, 1], [188, 84, 138, .8]), jaar(null, null, [224, 176, 60, .7], [226, 178, 60, 1], [220, 172, 64, .8]), jaar([104, 82, 56, 1], [94, 74, 54, .9], null, [120, 122, 74, .8], [124, 108, 66, 1], [122, 90, 56, 1])],
    bouw(b, uit, m) { kies(uit, .4, 755, .3).forEach((q, k) => { const d = kijk(q, .9); if (k % 5) roos(b, 'roosbloem', top(q, m, 1.55), d, .044, 0, 1, k); else b.kom('vrucht', top(q, m, 1.55), d, .012, -.013, OP, 2, 1, 4); }); } },
  /* Montpelliercistus: veel kleinere witte bloemen, in groepjes aan de toppen */
  cistus: { delen: [jaar(null, null, [234, 230, 218, .7], [236, 232, 222, 1], [230, 226, 210, .6]), jaar(null, null, [226, 184, 60, .7], [228, 186, 60, 1], [220, 176, 60, .6]), jaar([98, 74, 50, 1], [88, 68, 48, .9], null, [112, 108, 62, .8], [120, 92, 56, 1], [116, 82, 50, 1])],
    bouw(b, uit, m) { kies(uit, .6, 761, .2).forEach((q, k) => { for (let i = 0; i < tel(3, 2); i++) { const a = i * G + k, P = top(q, m, 1.55).add(V(Math.cos(a) * .035, .022 * i, Math.sin(a) * .035)); if ((k + i) % 4) roos(b, 'roosbloem', P, kijk(q, .5 + .3 * i), .026, 0, 1, k * 4 + i, .28); else b.kom('vrucht', P, q.d, .008, -.009, OP, 2, 1, 4); } }); } },
  cistus2: { delen: [jaar(null, null, [234, 230, 218, .7], [236, 232, 222, 1], [230, 226, 210, .5]), jaar(null, null, [226, 184, 60, .7], [228, 186, 60, 1], [220, 176, 60, .5])],
    bouw(b, uit, m) { kies(uit, .16, 765, .3).forEach((q, k) => roos(b, 'roosbloem', top(q, m, 1.55), kijk(q), .034, 0, 1, k)); } },
  /* laurierstruik: vlakke, dichte schermen; roze knoppen in de winter, wit in de lente, daarna metaalblauwe bessen */
  sneeuwbal: { delen: [jaar([176, 118, 112, .8], [206, 176, 170, 1, 184, 120, 116], [232, 226, 214, 1], [208, 196, 172, .7]), jaar([48, 56, 84, 1], [44, 50, 76, .9], null, null, [58, 70, 104, 1], [54, 64, 98, 1])],
    bouw(b, uit, m) { kies(uit, .26, 771, .2).forEach((q, k) => { const d = kijk(q, .8); if (k % 4) b.kom('tuil', top(q, m, 1.5), d, .066 + .014 * h2(k, 772), -.026, OP, 0, .92 + .16 * h2(k, 773), tel(6, 4)); if (k % 3 === 0) tros(b, 'besros', q, m, .08, .05, 1, k, .8, 1.7); }); } },
  /* filaria: los verspreide, kleine blauwzwarte steenvruchten en onopvallende groengele bloempropjes in de bladoksels */
  filaria: { delen: [jaar([27, 31, 62, 1], [27, 31, 60, 1], null, null, [70, 78, 46, .8], [26, 29, 58, 1]), jaar(null, null, [186, 182, 116, 1])],
    bouw(b, uit, m) { kies(uit, .34, 775).forEach((q, k) => { if (k % 4 === 0) tros(b, 'besros', q, m, .07, .034, 1, k, .4, 1.1); else for (let i = 0; i < tel(4, 2); i++) { const a = i * G + k; b.kom('vrucht', top(q, m, .7 + .28 * i).addScaledVector(q.n, .035).add(V(Math.cos(a) * .022, 0, Math.sin(a) * .022)), q.n.clone().add(V(0, .3, 0)).normalize(), tel(.013, .017) + .003 * h2(k, i + 776), -.014, OP, 0, .85 + .3 * h2(k, i + 777), tel(5, 4)); } }); } },
  /* braam: roze-witte bloemen en, op dezelfde rank, groene, rode en zwarte bramen */
  braam: { delen: [jaar(null, null, null, [216, 182, 196, .9], [218, 186, 198, 1]), jaar(null, null, null, [196, 190, 130, .9], [200, 194, 132, 1]), jaar([30, 18, 28, 1], null, null, null, [28, 16, 26, .9, 132, 22, 20], [26, 14, 24, 1, 122, 18, 18])],
    bouw(b, uit, m) { kies(uit, .3, 781).forEach((q, k) => { for (let i = 0; i < tel(3, 2); i++) { const a = i * G + k, P = top(q, m, 1.25).addScaledVector(q.n, .045).add(V(Math.cos(a) * .04, .03 * i - .02, Math.sin(a) * .04)); if (k % 3 === 0) roos(b, 'roosbloem', P, kijk(q, .9), .026, 0, 1, k * 3 + i, .34); else b.kom('strohoofd', P, q.n.clone().add(V(0, .4, 0)).normalize(), .025, -.03, OP, 2, .85 + .3 * h2(k, i + 782), tel(6, 4)); } }); } },
  /* boomwolfsmelk: geelgroene schermen boven op de bladkransen */
  wolfsmelk: { delen: [jaar(null, [150, 160, 66, .8], [146, 160, 52, 1], [150, 154, 56, 1])],
    bouw(b, uit, m) { kies(uit, .62, 785, .15).forEach((q, k) => { b.kom('wolfscherm', top(q, m, 1.5), kijk(q, .5), .074 + .016 * h2(k, 786), -.018, OP, 0, .88 + .24 * h2(k, 787), tel(6, 4)); }); } },
  /* pruikenboom: de uitgebloeide, harige pluimen die als rook in de struik hangen */
  vuur: { delen: [jaar([142, 116, 98, .4], null, null, [182, 158, 128, .8], [190, 142, 128, 1, 176, 122, 118], [168, 128, 114, 1, 156, 118, 104])],
    bouw(b, uit, m) { kies(uit, .4, 791, .3).forEach((q, k) => tros(b, 'pruikwolk', q, m, .235, .11, 0, k, .7, 1.3)); } },
  /* terpentijnboom: trossen kleine vruchten, eerst rood, dan bruin */
  vlam: { delen: [jaar([92, 22, 18, 1, 58, 40, 42], null, null, null, [140, 28, 20, 1], [128, 22, 16, 1])],
    bouw(b, uit, m) { kies(uit, .24, 795, .25).forEach((q, k) => tros(b, 'besros', q, m, .13, .06, 0, k, .5, 1.2)); } },
  /* jeneverbes: bessen in de oksels, het eerste jaar groen, daarna roodbruin (Juniperus oxycedrus) */
  jeneverbes: { delen: [jaar([86, 24, 8, 1, 62, 78, 42], [82, 22, 8, 1, 60, 74, 42], [80, 24, 10, 1, 62, 80, 44], [84, 24, 10, 1, 62, 82, 44], [88, 24, 8, 1, 66, 82, 42], [90, 24, 8, 1, 64, 78, 42])],
    bouw(b, uit, m) { kies(uit, .34, 801).forEach((q, k) => { for (let i = 0; i < 1 + k % 3; i++) b.kom('vrucht', top(q, m, .5 + .4 * i).addScaledVector(q.n, .03), q.n.clone().add(V(0, .3, 0)).normalize(), .017, -.018, OP, 0, .9 + .2 * h2(k, i + 802), tel(5, 4)); }); } },
  /* rozemarijn: kransen kleine blauwe bloemen langs de rechte twijgen */
  rozemarijn: { delen: [jaar([102, 112, 178, .7], [104, 116, 186, .95], [108, 122, 200, 1], [116, 124, 184, .75])],
    bouw(b, uit, m) { kies(uit, .85, 811, .2).forEach((q, k) => b.twijg('rozemaar', q.p.clone().addScaledVector(q.d, m * .25), q.d, m * 1.5, m * .55, OP, 0, .86 + .28 * h2(k, 812), tel(2, 1), k)); } },
  /* tijm: roze bolletjes van kleine bloemen op elke twijgtop */
  tijm: { delen: [jaar([110, 78, 62, .8], null, [190, 128, 172, .6], [192, 124, 176, 1], [176, 124, 156, .8], [124, 90, 72, .8])],
    bouw(b, uit, m) { kies(uit, .5, 815, .3).forEach((q, k) => b.kom('tuil', top(q, m, 1.5), kijk(q), .013 + .005 * h2(k, 816), -.012, OP, 0, .88 + .24 * h2(k, 817), tel(5, 4))); } },
  /* kermeseik: kleine eikels in een stekelig napje */
  kermeseik: { delen: [jaar([58, 32, 12, 1], null, null, null, [48, 54, 14, 1], [56, 44, 14, 1]), jaar([32, 25, 13, 1], null, null, null, [32, 31, 13, 1], [32, 27, 14, 1])],
    bouw(b, uit, m) { kies(uit, .22, 805).forEach((q, k) => { for (let i = 0; i < 1 + k % 2; i++) { const d = q.n.clone().add(V(i * .5, .5, -i * .4)).normalize(), P = top(q, m, 1.5).addScaledVector(q.n, .05).add(V(i * .05, -i * .02, 0)); b.kom('vrucht', P.clone().addScaledVector(d, .019), d, .012, -.026, OP, 0, 1, tel(6, 4)); b.kom('distelbloem', P.clone().addScaledVector(d, .004), d, .019, -.008, OP, 1, .95, tel(6, 4)); b.kom('strohoofd', P, d, .016, -.012, OP, 1, .9, tel(5, 4)); } }); } } };
export const tooiVan = naam => globalThis.__kruid ? TOOI[naam] || TOOI[naam.replace(/\d$/, '')] : null;
/* zet de versiering achter de bladkaartjes in dezelfde vorm; geeft terug waar ze begint, zodat planten.js ze een eigen kleur per seizoen kan geven */
export function hangTooi(t, uit, m, { P, S0, NO, UV, BL }) { const b = new Plan(), begin = P.length / 3; t.bouw(b, uit, m); for (const [a, c] of [[P, b.kP], [S0, b.kH], [NO, b.kN], [UV, b.kU]]) for (let i = 0; i < c.length; i++) a.push(a === UV && i % 2 === 0 ? c[i] + 40 : c[i]);   /* +40: hoort bij hout, zakt dus niet in als het krimpt (planten.js) */
  for (let i = 0; i < b.kP.length / 3 * 2; i++) BL.push(0); return { begin, n: b.kP.length / 3, deel: b.kD, tint: b.kT, delen: t.delen }; }
