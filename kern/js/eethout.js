/* Eetbare struiken en bomen, gekozen door Thomas (25 december 2026): vlier, sleedoorn, meidoorn, wilde peer, kweepeer, peerlijsterbes, wilde druif, laurier, roos en smalle olijfwilg.
   Struiken lopen via struikvorm.js en struikkroon.js, bomen via kroon.js; hier staan enkel hun eigen maten, vormen, bloemen, vruchten en seizoenen. Het blad staat in houttekens.js.
   Wie zijn blad verliest, houdt zijn hout: LEVEN met één getal (kruidlaag.js) laat enkel de bladkaartjes krimpen, zodat sleedoorn en peer op kaal hout kunnen bloeien.
   Vergeleken met veldfoto's van dezelfde soort (iNaturalist Open Data; er zit geen foto in het spel). Seizoenen volgens de oogsttabel van de thread "Eetbare planten kiezen om te oogsten". Maten en aantallen zijn een benadering; bloemen en vruchten zijn 1,2 tot 1,5 keer de echte maat. */
import { h2 } from './land.js';
import { V, G, tel, jaar } from './kruidkaart.js';
import { TOOI, OP, kies, top, roos, tros } from './struiktooi.js';
import { SOORT } from './struikkroon.js';
import { eigenKroon, maakKroon, KROON } from './kroon.js';
import { TINT, LEVEN } from './kruidlaag.js';
import { NIEUWHOUT } from './nieuwhout.js';
const grijs = () => [84, 78, 70], donker = () => [62, 54, 50];
const KRONEN = {
  meidoorn1: ['doorn', 3.3, 1.55, 131, [62, 84, 38], () => [86, 78, 70], .2, 1.7, 'meitak'],
  wildepeer1: ['peer', 4.2, 1.5, 137, [92, 106, 66], donker, .22, 1.6, 'peertak'],
  kweepeer1: ['doorn', 3.1, 2, 143, [84, 102, 54], donker, .26, 1.6, 'kweetak'],
  peerlijsterbes1: ['peer', 7.2, 2.9, 149, [78, 102, 46], grijs, .32, 1, 'sorbtak'],
  olijfwilg1: ['steeneik', 3.5, 1.8, 151, [132, 140, 118], () => [74, 60, 50], .24, 1.6, 'wilgtak'] };
export const EETHOUT = ['vlier1', 'sleedoorn1', 'meidoorn1', 'wildepeer1', 'kweepeer1', 'peerlijsterbes1', 'druif1', 'laurier1', 'roos1', 'olijfwilg1'];
/* alles wat elders per soort in een tabel staat; enkel met de rijkere kruidlaag */
if (globalThis.__kruid) { eigenKroon(KRONEN);
  Object.assign(SOORT, {
    vlier: { twijg: 'vliertak', kaart: .25, dicht: 7.5, stap: .8, op: .35, dik: .0046, vrij: .35 },
    sleedoorn: { twijg: 'sleetak', kaart: .14, dicht: 26, stap: .62, op: .55, dik: .0026 },
    druif: { twijg: 'druifblad', kaart: .15, dicht: 21, stap: .8, op: .1, dik: .003 },
    laurier: { twijg: 'laurtak', kaart: .17, vrij: .75, stap: .55, dicht: 20, op: .75, dik: .0032 },
    roos: { twijg: 'roostak', kaart: .16, stap: .7, dicht: 14, op: .4, dik: .0022 } });
  Object.assign(TINT, {
    vlier: { zaai: [1.12, 1, .62], bloei: [1, 1.1, .8], groei: [.84, .94, .74], oogst: [.8, .87, .72], droog: [.92, .88, .68] },
    sleedoorn: { zaai: [1.3, 1, .56], groei: [1, 1.1, .82], oogst: [.92, 1, .82], droog: [1, .96, .78] },
    meidoorn: { zaai: [1.42, .92, .52], bloei: [1.05, 1.18, .8], groei: [1, 1.1, .82], oogst: [.94, 1, .82], droog: [1.05, .95, .74] },
    wildepeer: { zaai: [1.16, .96, .66], groei: [1, 1.08, .92], oogst: [.96, 1, .9], droog: [1.04, .98, .82] },
    kweepeer: { zaai: [1.2, 1.02, .6], groei: [1, 1.1, .9], oogst: [.95, 1, .85], droog: [.92, 1, .8] },
    peerlijsterbes: { zaai: [1.6, .86, .48], groei: [.88, .98, .76], oogst: [.95, 1, .82], droog: [1.1, .96, .7] },
    druif: { zaai: [1.24, .82, .5], groei: [.94, 1.06, .74], oogst: [.96, 1.04, .8], droog: [1.04, .98, .74] },
    laurier: { zaai: [.76, .82, .76], regen: [.72, .78, .75], bloei: [.76, .84, .74], groei: [.84, .94, .74], oogst: [.78, .84, .74], droog: [.78, .82, .74] },
    roos: { zaai: [1.16, .96, .62], groei: [.86, .97, .76], oogst: [.96, 1.02, .84], droog: [1.04, .96, .76] },
    olijfwilg: { zaai: [1.02, 1, .92], groei: [.98, 1.04, 1], oogst: [1, 1.02, 1], droog: [1.02, 1, .96] } });
  Object.assign(TINT, { amandel: { zaai: [1.3, 1.02, .5], groei: [1, 1.1, .84], oogst: [.95, 1, .84], droog: [1.02, .98, .74] }, vijg: { zaai: [1.4, 1.12, .42], bloei: [1.1, 1.22, .7], groei: [1, 1.12, .8], oogst: [.92, 1, .82], droog: [.98, .98, .74] } });
  Object.assign(TINT, { tamarisk: { zaai: [1.36, 1.04, .56], regen: [1.1, .9, .72], bloei: [1.04, 1.06, .84], groei: [1, 1.08, .86], droog: [1.02, 1, .86] } });
  const kaal = (regen, bloei, zaai = 1) => ({ zaai: [zaai], regen: [regen], bloei: [bloei] });
  Object.assign(LEVEN, { vlier: kaal(0, .72, .85), sleedoorn: kaal(0, 0, .9), meidoorn: kaal(0, .62, .85), wildepeer: kaal(0, 0), kweepeer: kaal(0, .4), peerlijsterbes: kaal(0, .4), druif: kaal(0, 0), roos: kaal(0, .6), olijfwilg: kaal(0, .5), amandel: kaal(0, 0, .8), vijg: kaal(0, .25, .7), tamarisk: kaal(.3, .22, .9) });
  /* ---------- bloemen en vruchten ---------- */
  const zij = (k, r) => V(Math.cos(k * G) * r, (h2(k, 881) - .5) * r, Math.sin(k * G) * r), uitw = (q, y = .3) => q.n.clone().add(V(0, y, 0)).normalize();
  /* losse ronde vrucht die aan een steeltje onder het blad hangt; het licht komt van boven */
  /* kweepeer als ruimtelijke vrucht: smalle hals aan de steel, brede buik onder het midden, vijf zachte ribben en een deuk bij de kelk; de ene meer peer, de andere meer appel. P = waar de steel zit */
  const kwee = (b, P, r, deel, k) => { const peer = .35 + .65 * h2(k, 844), L = r * (2.05 + .5 * peer), sch = (h2(k, 845) - .5) * .5, sz = (h2(k, 846) - .5) * .5, m = tel(12, 6), prof = tel(0, 1) ? [[0, .22], [.3, .78 - .16 * peer], [.66, 1], [.97, .42]] : [[0, .16], [.07, .34], [.2, .62 - .16 * peer], [.36, .84 - .14 * peer], [.54, .99], [.7, 1], [.85, .82], [.96, .48], [.93, .16]];
    const punt = (a, [h, w]) => { const rib = 1 + .055 * Math.cos(5 * a + k) * Math.max(h, .3), y = -h * L, u = V(Math.cos(a), 0, Math.sin(a)); return [V(P.x + u.x * w * r * rib + sch * y, P.y + y, P.z + u.z * w * r * rib + sz * y), .38 + .16 * Math.cos(a), 1.2 + .22 * (.5 - h), u.multiplyScalar(.35 + .65 * w).add(V(0, .75 * (.5 - h) + .12, 0)).normalize()]; }, H = [];
    for (let i = 0; i < m; i++) for (let q = 0; q + 1 < prof.length; q++) { const a = i / m * 6.2832, c = (i + 1) / m * 6.2832, A = punt(a, prof[q]), B = punt(c, prof[q]), C = punt(a, prof[q + 1]), D = punt(c, prof[q + 1]); H.push(A, C, B, B, C, D); } b.vlak('gladvrucht', P, H, OP, deel, .9 + .2 * h2(k, 847), 120); };
  const vrucht = (b, q, m, f, r, deel, k, laag = 1.6, langs = 1) => { const P = top(q, m, f).addScaledVector(q.n, r * 1.2).add(zij(k, r * 1.5)); P.y -= r * laag; b.kom('gladvrucht', P, uitw(q, .25), r * (.9 + .2 * h2(k, 882)), -r * .95 * langs, OP, deel, .86 + .28 * h2(k, 883), tel(r > .02 ? 7 : 5, 4)); };
  const alle = (uit, deel, zaad) => uit.filter((q, i) => h2(i, zaad) < deel);   // ook binnenin en aan de toppen: bloesem op kaal hout zit overal
  const doorns = (b, uit, m, deel) => uit.forEach((q, k) => { if (k % tel(uit.length > 500 ? 2 : 1, 2) === 0) b.twijg('doorntak', q.p, q.d, m * 1.7, m * .85, OP, deel, .85 + .3 * h2(k, 884), tel(uit.length > 500 ? 1 : 2, 1), k); });
  Object.assign(TOOI, {
    /* vlier: vlakke, roomwitte schermen bovenop het blad; daarna hangende schermen, groen, dan zwart op rode stelen */
    vlier: { delen: [jaar(null, null, null, [226, 220, 184, 1], [208, 200, 156, .22]), jaar([26, 20, 28, 1], null, null, null, [100, 122, 56, 1], [24, 18, 28, 1])],
      bouw(b, uit, m) { kies(uit, .62, 801, .3).forEach((q, k) => { const d = q.n.clone().multiplyScalar(.45).add(V(0, 1, 0)).normalize(), P = top(q, m, 1.05).addScaledVector(q.n, .06); b.kom('vlierscherm', P.clone().add(V(0, .035, 0)), d, .115 + .03 * h2(k, 802), -.022, OP, 0, .92 + .14 * h2(k, 803), tel(8, 5)); if (k % 3) b.twijg('vlierbes', top(q, m, .9).addScaledVector(q.n, .05), q.n.clone().multiplyScalar(.75).add(V(0, -.8, 0)).normalize(), .2, .125, OP, 1, .9 + .2 * h2(k, 804), tel(3, 2), k); }); } },
    /* sleedoorn: eerst wit van de bloesem op zwarte, stekelige twijgen, in de herfst blauw berijpte pruimpjes */
    sleedoorn: { delen: [jaar(null, null, [238, 236, 226, 1]), jaar(null, null, [206, 172, 84, 1]), jaar([84, 98, 150, 1, 60, 70, 118], [62, 68, 104, .85], null, null, [92, 116, 58, .8], [84, 98, 146, 1, 96, 116, 118]), jaar(null, [92, 82, 80, 1])],
      bouw(b, uit, m) { doorns(b, uit, m, 3); alle(uit, 1, 811).forEach((q, k) => { b.twijg('bloesemtak', q.p, q.d, m * 1.9, m * .95, OP, 0, .9 + .2 * h2(k, 812), tel(3, 2), k); if (k % tel(3, 9) === 0) roos(b, 'roosbloem', q.p.clone().addScaledVector(q.d, m * (.5 + .9 * h2(k, 813))).addScaledVector(q.n, .03), uitw(q, .4), .015, 0, 1, k, .3); if (k % 3 === 0) for (let i = 0; i < 2; i++) vrucht(b, q, m, 1 + .5 * i, .017, 2, k * 2 + i); }); } },
    /* meidoorn: tuilen witte bloemen met roze helmknoppen; trosjes rode bessen */
    meidoorn: { delen: [jaar(null, null, null, [234, 226, 216, 1]), jaar(null, null, null, [198, 132, 128, 1]), jaar([156, 30, 20, 1, 134, 24, 18], [134, 26, 18, .8, 120, 24, 18], null, null, [104, 118, 54, .7], [150, 32, 18, .95, 140, 60, 26]), jaar(null, [108, 100, 92, 1])],
      bouw(b, uit, m) { doorns(b, uit, m, 3); alle(uit, .95, 821).forEach((q, k) => { b.kom('tuil', top(q, m, 1.45).addScaledVector(q.n, .035), uitw(q, .6), .07, -.026, OP, 0, .92, tel(5, 4)); for (let i = 0; i < tel(1, 0); i++) { const P = top(q, m, 1.5).addScaledVector(q.n, .05 + .012 * (i % 2)).add(zij(i + k, .042)); roos(b, 'roosbloem', P, q.n.clone().add(zij(i + k, .5)).add(V(0, .5, 0)).normalize(), .019, 0, 1, k * 6 + i, .34); } b.twijg('besros', top(q, m, .95).addScaledVector(q.n, .045), q.n.clone().multiplyScalar(.6).add(V((h2(k, 822) - .5) * .6, -.35, 0)).normalize(), .095, .055, OP, 2, .9 + .25 * h2(k, 823), tel(2, 1), k); if (k % 2) vrucht(b, q, m, 1.6, .0145, 2, k * 4, 2.2); }); } },
    /* wilde peer: witte bloesem op kaal hout, donkere helmknoppen; kleine ronde, geelbruine peertjes op een stijve steel */
    wildepeer: { delen: [jaar(null, null, [236, 234, 224, 1], [232, 230, 220, .3]), jaar(null, null, [130, 92, 86, 1]), jaar([152, 122, 58, 1, 128, 96, 50], [106, 80, 50, .7], null, null, [116, 122, 62, .8], [142, 130, 62, 1, 148, 116, 54]), jaar(null, [82, 74, 68, 1])],
      bouw(b, uit, m) { doorns(b, uit, m, 3); alle(uit, .8, 831).forEach((q, k) => { b.twijg('bloesemtak', q.p, q.d, m * 1.8, m * .95, OP, 0, .9 + .2 * h2(k, 832), tel(3, 2), k); for (let i = 0; i < (k % 2 ? 0 : 1); i++) roos(b, 'roosbloem', top(q, m, .7 + .5 * i).addScaledVector(q.n, .03).add(zij(i + k, .045)), q.n.clone().add(zij(i + k, .6)).add(V(0, .5, 0)).normalize(), .024, 0, 1, k * 2 + i, .3); if (k % 3 === 0) for (let i = 0; i < 1 + k % 2; i++) vrucht(b, q, m, 1.45 + .2 * i, .026, 2, k * 2 + i, 1.8); }); } },
    /* amandel: de eerste bloesem van het jaar, bleekroze op kaal hout; viltige groene vruchten die in de zomer openbarsten */
    amandel: { delen: [jaar(null, null, [238, 212, 214, 1, 240, 226, 224]), jaar(null, null, [176, 92, 104, 1]), jaar([110, 86, 60, .8], [92, 74, 54, .5], null, [122, 138, 84, .7], [130, 138, 88, 1], [140, 112, 74, 1])],
      bouw(b, uit, m) { alle(uit, 1, 836).forEach((q, k) => { b.twijg('bloesemtak', q.p, q.d, m * 1.75, m * .95, OP, 0, .92 + .16 * h2(k, 837), tel(3, 2), k); for (let i = 0; i < tel(3, 1); i++) roos(b, 'roosbloem', q.p.clone().addScaledVector(q.d, m * (.25 + .42 * i)).addScaledVector(q.n, .025).add(zij(i + k, .04)), q.n.clone().add(zij(i + k, .6)).add(V(0, .4, 0)).normalize(), .026, 0, 1, k * 3 + i, .3); if (k % 3 === 0) for (let i = 0; i < 1 + k % 2; i++) vrucht(b, q, m, .8 + .4 * i, .018, 2, k * 2 + i, 1.4, 1.4); }); } },
    /* vijg: enkele groene vijgen onder het blad, in de Oogsttijd de eerste rijpe, in de Droge tijd de grote oogst; nooit opvallend */
    vijg: { delen: [jaar([92, 64, 78, .5, 70, 52, 62], null, null, [112, 132, 70, .7], [92, 78, 88, 1, 118, 134, 72], [84, 58, 78, 1, 104, 116, 66])],
      bouw(b, uit, m) { kies(uit, .34, 846).forEach((q, k) => { for (let i = 0; i < 1 + k % 2; i++) vrucht(b, q, m, .35 + .25 * i, .026, 0, k * 2 + i, 1.5, 1.35); }); } },
    /* tamarisk: in de Bloeitijd bijna helemaal roze, in de Grastijd half uitgebloeid */
    tamarisk: { delen: [jaar(null, null, [214, 150, 162, 1, 224, 172, 180], [158, 120, 92, .5, 176, 134, 112], null)],
      bouw(b, uit, m) { alle(uit, .96, 848).forEach((q, k) => { const p = q.p.clone().addScaledVector(q.n, .02); b.twijg('tambloei', p, q.d, m * 1.7, m * .8, OP, 0, .88 + .24 * h2(k, 849), tel(3, 2), k); if (k % 2) b.twijg('tambloei', p.addScaledVector(q.d, m * .5), q.d.clone().add(zij(k, .5)).normalize(), m * 1.4, m * .66, OP, 0, .9 + .24 * h2(k, 850), tel(2, 1), k + 9); }); } },
    /* dennenappels: bij de aleppoden vele, die jaren blijven hangen, op een dikke steel en naar achter gericht; bij de parasolden enkele, dik en rond */
    aleppoden: { delen: [jaar([112, 84, 64, 1, 138, 122, 106])],
      bouw(b, uit, m) { kies(uit, .16, 861).forEach((q, k) => { const P = q.p.clone().addScaledVector(q.n, .05), d = q.d.clone().multiplyScalar(-.7).add(V(0, -.7, 0)).add(zij(k, .3)).normalize(); b.twijg('elsprop', P, d, .13, .045, OP, 0, .86 + .3 * h2(k, 862), tel(3, 2), k); }); } },
    parasolden: { delen: [jaar([118, 82, 52, 1, 104, 116, 62])],
      bouw(b, uit, m) { kies(uit, .05, 863).forEach((q, k) => { b.twijg('elsprop', q.p.clone().addScaledVector(q.n, .06), q.d.clone().add(V(0, -.9, 0)).normalize(), .15, .085, OP, 0, .9 + .25 * h2(k, 864), tel(3, 2), k); }); } },
    taxus: { delen: [jaar([176, 40, 30, 1], [160, 38, 30, .6])],
      bouw(b, uit, m) { kies(uit, .3, 847).forEach((q, k) => { for (let i = 0; i < 3; i++) vrucht(b, q, m, .5 + .5 * i, .009, 0, k * 3 + i, 1.6); }); } },
    /* kweepeer: losse, grote, bleekroze bloemen; zware gele vruchten, wat peervormig, met grijs dons */
    kweepeer: { delen: [jaar(null, null, null, [226, 190, 190, 1, 230, 206, 202]), jaar(null, null, null, [206, 186, 104, 1]), jaar([232, 212, 62, 1, 212, 188, 62], null, null, null, [128, 144, 74, 1], [230, 222, 72, 1, 204, 208, 88])],
      bouw(b, uit, m) { kies(uit, .8, 841).forEach((q, k) => { roos(b, 'roosbloem', top(q, m, 1.95).addScaledVector(q.n, .1), uitw(q, .5), .052, 0, 1, k, .26); if (k % 4 === 0) { kwee(b, top(q, m, 1.3).addScaledVector(q.n, .05), .043 * (.85 + .3 * h2(k, 843)), 2, k); if (k % 8 === 0) kwee(b, top(q, m, .9).addScaledVector(q.n, .06).add(zij(k, .06)), .036, 2, k + 1); } }); } },
    /* peerlijsterbes: roomwitte tuilen; trosjes oranjerode, peervormige vruchten zo groot als een kers */
    peerlijsterbes: { delen: [jaar(null, null, null, [226, 220, 196, 1]), jaar([170, 76, 34, 1, 158, 104, 46], null, null, null, [122, 126, 60, .75], [186, 96, 36, 1, 170, 56, 28])],
      bouw(b, uit, m) { kies(uit, .9, 851).forEach((q, k) => { b.kom('tuil', top(q, m, 1.7).addScaledVector(q.n, .09), uitw(q, .6), .12, -.035, OP, 0, .92 + .16 * h2(k, 852), tel(6, 4)); if (k % 4 === 1) for (let i = 0; i < tel(4, 3); i++) vrucht(b, q, m, 1.35 + .1 * i, .03, 1, k * 5 + i, 2.6, 1.2); }); } },
    /* wilde druif: kleine, hangende trossen blauwzwarte druiven */
    druif: { delen: [jaar([44, 38, 62, .9, 58, 40, 62], null, null, null, [104, 126, 56, .8], [46, 40, 70, 1, 66, 40, 66]), jaar(null, null, null, [156, 168, 84, 1])],
      bouw(b, uit, m) { kies(uit, .3, 861).forEach((q, k) => { const P = q.p.clone().addScaledVector(q.d, m * .4).addScaledVector(q.n, .09); b.twijg('druiftros', P, V(q.n.x * .18, -1, q.n.z * .18), .15 + .03 * h2(k, 862), .07, OP, k % 4 ? 0 : 1, .9 + .2 * h2(k, 863), tel(3, 2), k); }); } },
    /* laurier: propjes geelwitte bloemen in de bladoksels; glanzend zwarte bessen */
    laurier: { delen: [jaar(null, null, [214, 204, 128, 1], [196, 188, 118, .5]), jaar([30, 26, 30, 1], [28, 26, 30, .8], null, null, [82, 104, 48, .8], [40, 40, 36, 1, 74, 88, 46])],
      bouw(b, uit, m) { kies(uit, .5, 871).forEach((q, k) => { for (let i = 0; i < 2; i++) { const P = q.p.clone().addScaledVector(q.d, m * (.5 + .55 * i)).addScaledVector(q.n, .03).add(zij(k + i, .02)); b.schijf('tuil', P, uitw(q), .026, OP, 0, 1, k); if (k % 2) vrucht(b, q, m, .6 + .4 * i, .0115, 1, k * 2 + i, 1, 1.25); } }); } },
    /* roos: grote bleekroze bloemen met vijf hartvormige bladen en een geel hart; langwerpige rode bottels */
    roos: { delen: [jaar(null, null, null, [226, 176, 184, 1, 232, 206, 204], [226, 190, 194, .5]), jaar(null, null, null, [220, 184, 86, 1], [204, 170, 90, .5]), jaar([176, 42, 22, 1, 164, 34, 20], [150, 32, 20, .95, 130, 28, 20], null, null, [116, 122, 56, .7], [176, 82, 32, 1, 168, 58, 26]), jaar(null, [104, 92, 62, 1])],
      bouw(b, uit, m) { doorns(b, uit, m, 3); kies(uit, .7, 875, .15).forEach((q, k) => { roos(b, 'wildroos', top(q, m, 1.5).addScaledVector(q.n, .03), uitw(q, .5), .046, 0, 1, k, .3); if (k % 2 === 0) for (let i = 0; i < 1 + k % 3; i++) { const P = top(q, m, 1.3).addScaledVector(q.n, .035).add(zij(k + i * 2, .03)); b.kom('gladvrucht', P, q.n.clone().add(V(0, -.5, 0)).normalize(), .0125, -.021, OP, 2, .9 + .2 * h2(k, i + 876), tel(6, 4)); } }); } },
    /* smalle olijfwilg: gele klokjes in de bladoksels; langwerpige, zilverig gele vruchtjes */
    olijfwilg: { delen: [jaar(null, null, null, [212, 186, 84, 1]), jaar([190, 132, 44, 1, 176, 108, 40], null, null, null, [142, 150, 96, 1], [204, 160, 60, 1, 200, 138, 48])],
      bouw(b, uit, m) { kies(uit, .4, 877).forEach((q, k) => { for (let i = 0; i < 3; i++) { const P = q.p.clone().addScaledVector(q.d, m * (.4 + .4 * i)).addScaledVector(q.n, .035).add(zij(k * 3 + i, .025)); b.schijf('roosbloem', P, uitw(q, -.2), .0135, OP, 0, .95, k + i); if (k % 2) b.kom('gladvrucht', P.clone().add(V(0, -.012, 0)), uitw(q, -.4), .0135, -.021, OP, 1, .9 + .2 * h2(k, i), 4); } }); } } }); }

/* ---------- vormen ---------- */
export function eethout({ maak, pluim, massa, tak }, klaar) { const L = {}, zet = (naam, f, blad, stam) => { L[naam] = () => maak(naam, f, blad, stam, [220, 214, 200]); };
  for (const n of [...Object.keys(KRONEN), 'vijg2', 'vijg3', 'vijg4', 'vijg5', 'vijg6', 'olijf3', 'olijf4', 'olijf5', 'cipres2', 'taxus5', 'kermeseik2', 'linde1', 'linde2', ...NIEUWHOUT]) L[n] = () => KROON && maakKroon(n, klaar);
  /* vlier: enkele kromme stammen uit één voet, takken die boogvormig overhangen, losse kroon met gaten; onderaan hout te zien */
  zet('vlier1', (P, T) => { for (let k = 0; k < 7; k++) { const a = k * G + .4, q = k ? .55 + .45 * h2(k, 891) : .1, c = Math.cos(a), s = Math.sin(a), R = 1.15 * q, H = 2.9 - .85 * q * q - .5 * h2(k, 892); tak(P, T, V(c * .1, -.15, s * .1), V(c * R * .7, H * .72, s * R * .7), .05, .03, .22, 4); massa(P, T, V(c * R, H, s * R), .62, .46, 893 + k); if (k) massa(P, T, V(c * (R + .42), H - .75, s * (R + .42)), .44, .34, 903 + k); } }, [66, 92, 38], [104, 94, 80]);
  /* sleedoorn: ondoordringbaar, hoekig struweel van vele zwarte takken, blad en bloesem tot onderaan */
  zet('sleedoorn1', (P, T) => { for (let k = 0; k < 15; k++) { const a = k * G, q = Math.sqrt((k + .3) / 15), c = Math.cos(a), s = Math.sin(a), R = 1.05 * q, H = 1.75 - .75 * q * q + .3 * (h2(k, 911) - .5); if (k < 9) tak(P, T, V(c * .16 * (1 + q), -.12, s * .16 * (1 + q)), V(c * R * .8, H * .6, s * R * .8), .03, .018, .1); massa(P, T, V(c * R, H * .72, s * R), .36, .34, 912 + k); if (k % 2) pluim(P, T, [V(c * R, H * .7, s * R), V(c * R * 1.1, H * .95, s * R * 1.1), V(c * R * 1.22, H * 1.18, s * R * 1.22)], .12, 930 + k); } }, [58, 78, 38], [52, 44, 42]);
  /* wilde druif: een dode, scheve steunboom waar de rank overheen hangt: kronkelende stam, bladdek bovenaan en gordijnen tot bijna op de grond */
  zet('druif1', (P, T) => { for (const [x, z, X, Y, Z] of [[0, 0, .25, 2.1, .1], [.1, .06, -.75, 1.75, .35], [-.08, .1, .5, 1.6, -.75], [.06, -.1, 1.1, 1.45, .35]]) tak(P, T, V(x, -.15, z), V(X, Y, Z), .05, .026, .25, 4); for (const [x, y, z, r, h] of [[.25, 2.2, .1, .62, .3], [-.7, 1.85, .35, .55, .28], [.5, 1.75, -.7, .52, .28], [1.05, 1.6, .35, .5, .26], [-.35, 1.7, -.55, .42, .24]]) massa(P, T, V(x, y, z), r, h, 941 + (x * 10 | 0)); for (let k = 0; k < 13; k++) { const a = k * G, c = Math.cos(a), s = Math.sin(a), R = 1 + .3 * h2(k, 951), Y = 1.95 - .35 * h2(k, 952), E = .35 + .8 * h2(k, 953); pluim(P, T, [V(c * R * .7 + .15, Y, s * R * .7), V(c * R + .15, Y - .12, s * R), V(c * R * 1.12 + .15, (Y + E) / 2, s * R * 1.12), V(c * R * 1.08 + .15, E, s * R * 1.08)], .16, 954 + k); } }, [84, 106, 42], [92, 74, 60]);
  /* laurier: vele rechte stammen, dicht en donker, smal opgaand, blad tot onderaan */
  zet('laurier1', (P, T) => { for (let k = 0; k < 17; k++) { const a = k * G, q = Math.sqrt((k + .2) / 17), c = Math.cos(a), s = Math.sin(a), R = 1.2 * q, H = 3.5 * (1 - .36 * q * q) * (.68 + .42 * h2(k, 961)), y0 = .35 + .3 * (1 - q); if (k < 7) tak(P, T, V(c * .12, -.15, s * .12), V(c * R * .6, y0 + .5, s * R * .6), .045, .028, .1, 4); pluim(P, T, [V(c * R * .6, y0, s * R * .6), V(c * R * .95, y0 + (H - y0) * .4, s * R * .95), V(c * R * 1.02, y0 + (H - y0) * .78, s * R * 1.02), V(c * R * .95, H, s * R * .95)], .3, 962 + k, { dik: .35 }); } }, [40, 62, 28], [74, 68, 58]);
  /* roos: losse bogen die uit één voet omhoog gaan en ver overhangen */
  zet('roos1', (P, T) => { for (let k = 0; k < 17; k++) { const a = k * G, q = .35 + .65 * h2(k, 971), c = Math.cos(a), s = Math.sin(a), R = 1.25 * q, H = 1.75 - .45 * q + .3 * (h2(k, 972) - .5), E = H * (.45 + .3 * h2(k, 973)); if (k < 8) tak(P, T, V(c * .08, -.12, s * .08), V(c * R * .3, H * .5, s * R * .3), .016, .012, .06); pluim(P, T, [V(c * R * .28, H * .4, s * R * .28), V(c * R * .5, H * .86, s * R * .5), V(c * R * .8, H, s * R * .8), V(c * R * 1.15, E, s * R * 1.15)], .15, 974 + k, { dik: .5 }); } }, [80, 100, 50], [96, 100, 62]);
  return L; }
