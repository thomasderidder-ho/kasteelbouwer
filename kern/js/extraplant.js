/* Kruiden die Thomas op 25 december 2026 vroeg: kerstroos (Helleborus niger), drie zeggen (Carex pendula, flacca en extensa), Griekse alant (Inula helenium) en Euphorbia characias.
   Zelfde werkwijze als kruidplant.js: eerst de bouw, dan blad, bloem en zaad, en per onderdeel een kleur en hoogte voor elk van de zes seizoenen.
   Waar ze staan, wordt bij het laden uitgezocht (onderaan): de vooraf berekende plantenlijsten blijven gelijk. Kerstroos en Euphorbia zijn giftig: ze horen nooit bij de eetbare planten.

   Bronnen (geraadpleegd 25 december 2026): Wikipedia, Helleborus niger (23-30 cm, leerachtig voetvormig blad, midden in de winter, vochtige kalkrijke humus, halfschaduw), Carex pendula (tot 1,8 m, dichte pollen, blad 8-20 mm,
   hangende aren, natte klei, bos en beekoever), Elecampane (90-150 cm, getand blad, onderaan viltig, gele hoofdjes van 5 cm) en Euphorbia characias (tot 1,2 m, onvertakte dicht bebladerde stengels, donkere klieren, droge grond);
   Herbari Virtual de les Illes Balears, Carex flacca (garrigue, dennenbos, donkere vrouwelijke aren); Malta Wild Plants, Carex extensa (dichte pol, blad 1-3 mm, zilte weide en kustrots).
   Aantallen, kleuren en het aantal groepjes per eiland zijn een keuze op het oog. */
import * as THREE from 'three';
import { h2, klem, glad } from './land.js';
import { V, G, tel, jaar, maakKruid, blad } from './kruidkaart.js';
import { X0, Z0, X1, Z1, NX, NZ } from './maat.js';
import { KARAKTER } from './karakter.js';
import { EILAND } from './eilanden/nu.js';
import { STEEN, ONDERGROND } from './leefwereld.js';
import { PLEKKEN } from './jaar1/plekken.js';
import { water } from './leefdata.js';
import { inKuil } from './kuilen.js';
const mix = (a, b, t) => a.clone().lerp(b, t), op = (c, s, y = .8) => V(c * .5, y, s * .5).normalize();

export function extraplanten(af) { const L = {}, maak = (naam, delen, bouw) => { L[naam] = () => maakKruid(af, naam, delen, bouw); };
  /* kerstroos: donkere, leerachtige bladeren die elk apart uit de grond komen, met zeven tot negen vingers als een open hand; in de winter grote, vlakke witte bloemen op dikke rosse stelen, die daarna roze en groen verkleuren */
  maak('kerstroos1', [
    jaar([92, 78, 58, 1], [96, 76, 58, 1], [104, 88, 60, 1], [98, 104, 60, 1], [94, 96, 58, 1], [92, 84, 56, 1]),
    jaar([38, 58, 36, 1], [38, 62, 38, 1], [40, 64, 36, 1], [44, 72, 32, 1], [36, 58, 30, 1], [36, 54, 30, 1]),
    jaar(null, [250, 246, 238, 1], [226, 190, 178, .95, 196, 200, 148], [142, 160, 90, .9], null, null),
    jaar(null, [128, 84, 66, 1], [130, 96, 70, .95], [112, 120, 68, .9], null, null),
    jaar(null, [255, 204, 48, 1], [222, 184, 66, .95], [118, 134, 72, .9], null, null)], b => { const N = tel(11, 7);
    for (let k = 0; k < N; k++) { const a = k * G + .4 * h2(k, 1001), q = Math.sqrt((k + .4) / N), c = Math.cos(a), s = Math.sin(a), r = .05 + .11 * q, h = .19 - .085 * q + .03 * h2(k, 1002), E = V(c * r, h, s * r); b.lijn([V(c * .012, 0, s * .012), V(c * r * .45, h * .66, s * r * .45), E], .0042, .0034, 0);
      const n = tel(8, 6); for (let i = 0; i < n; i++) { const z = (i / (n - 1) - .5) * 4.7, w = a + z, m = Math.abs(z) / 2.35, l = (.142 - .038 * m) * (.88 + .24 * h2(k * 9 + i, 1003)); blad(b, 'kerstblad', E, w, l, l * .2, .3 - .3 * m + .12 * h2(k + i, 1004), -.55 - .35 * q, tel(3, 2), 1, .8 + .36 * h2(k * 7 + i, 1005), .5); } }
    for (let k = 0; k < tel(6, 4); k++) { const a = k * G + 1.1, q = Math.sqrt((k + .3) / 6), c = Math.cos(a), s = Math.sin(a), H = .3 - .05 * q + .04 * h2(k, 1006), F = V(c * .13 * q, H, s * .13 * q), d = V(c * (.55 + .4 * h2(k, 1007)), .75, s * .75).normalize(); b.lijn([V(c * .01, 0, s * .01), V(c * .06 * q, H * .6, s * .06 * q), F], .0044, .0036, 3); const R = .05 + .01 * h2(k, 1008), n = V(d.x * .35, 1, d.z * .35).normalize(); b.kom('kerstbloem', F, d, R, R * .3, n, 2, 1.12 + .1 * h2(k, 1009), 5); b.kom('strohoofd', F.clone().addScaledVector(d, R * .16), d, R * .42, -.009, n, 4, 1, tel(6, 4));
      if (k % 2 === 0) blad(b, 'kerstblad', mix(V(c * .06 * q, H * .6, s * .06 * q), F, .75), a + 2.4, .038, .011, .7, .3, 1, 1, 1.1, .5); } });

  /* Euphorbia characias: rechte, onvertakte stengels uit één voet, onderaan kaal en rossig, daarboven dicht bezet met smal blauwgroen blad dat afhangt; bovenaan een dikke, rolronde kolf van geelgroene kommetjes met een donker hart */
  maak('characias1', [
    jaar([118, 78, 60, 1], [116, 80, 62, 1], [124, 90, 66, 1], [128, 92, 66, 1], [130, 90, 66, 1], [124, 82, 62, 1]),
    jaar([82, 104, 82, 1], [78, 102, 84, 1], [82, 110, 82, 1], [86, 112, 80, 1], [92, 108, 80, 1, 128, 116, 74], [94, 104, 78, 1, 134, 114, 74]),
    jaar(null, [128, 146, 82, .86], [176, 190, 70, 1], [170, 176, 72, 1], [176, 132, 82, 1], [148, 112, 78, .96])], b => { const N = tel(13, 9);
    for (let k = 0; k < N; k++) { const a = k * G + .5 * h2(k, 1021), q = Math.sqrt((k + .2) / N), c = Math.cos(a), s = Math.sin(a), bl = h2(k, 1022) < .68, H = (bl ? .92 : .66) * (1.05 - .2 * q) * (.86 + .28 * h2(k, 1023)), r = .32 * q, as = t => V(c * (.05 * q + r * Math.sin(Math.min(1, t * 1.25) * 1.45)), H * t, s * (.05 * q + r * Math.sin(Math.min(1, t * 1.25) * 1.45)));
      b.lijn([0, .3, .65, 1].map(as), .0068, .0044, 0, tel(4, 3)); const top = bl ? .76 : 1, n = tel(bl ? 40 : 38, bl ? 22 : 20); for (let i = 0; i < n; i++) { const t = .3 + (top - .3) * (i + .5) / n, w = i * G + k, jong = klem((t - .3) / (top - .3)), l = (.125 - .03 * Math.abs(jong - .5)) * (.85 + .3 * h2(k * 41 + i, 1024)) * tel(1, 1.1); blad(b, 'riem', as(t), w, l, tel(.0088, .0125), -.45 + (bl ? 1 : 1.5) * jong ** 1.4, -.95 + (bl ? .9 : 1.75) * jong, 2, 1, .7 + .3 * jong + .24 * h2(k * 43 + i, 1025), .4); }
      if (!bl) continue; const d = as(1).sub(as(.8)).normalize(), l = .215 * (.8 + .4 * h2(k, 1026)), O = as(1).addScaledVector(d, -l * .72), M = tel(22, 12); for (let i = 0; i < M; i++) { const t = (i + .5) / M, w = i * G + k * 2, u = V(Math.cos(w), 0, Math.sin(w)), R = .056 * Math.sqrt(Math.max(.1, 1 - (2 * t - .95) ** 2 * .8)), D = u.clone().multiplyScalar(1.05 - .7 * t * t).addScaledVector(d, -.12 + 1.15 * t * t).normalize(); b.kom('charatros', O.clone().addScaledVector(d, l * t).addScaledVector(u, R * (1 - .45 * t * t) * (.55 + .85 * h2(k * 19 + i, 1028))), D, tel(.031, .039) * (.75 + .5 * h2(k * 23 + i, 1029)), .015, op(D.x, D.z, 1), 2, .7 + .5 * h2(k * 17 + i, 1027), tel(5, 4)); }
      b.kom('charatros', O.clone().addScaledVector(d, l * 1.04), d, .036, .014, V(0, 1, 0), 2, 1.08, 5); } });

  /* Griekse alant: rozet van heel grote, zachte bladeren; daaruit enkele dikke, rechte stengels met blad dat naar boven kleiner wordt en de stengel omvat; bovenaan op korte takken grote gele hoofdjes met smalle stralen */
  maak('alant1', [
    jaar([128, 118, 62, .7, 154, 124, 72], null, [60, 88, 42, .45], [54, 84, 36, 1], [54, 80, 36, 1], [126, 122, 60, .95, 152, 128, 72]),
    jaar([128, 96, 64, 1], [100, 80, 60, .95], null, [112, 132, 76, .7], [118, 130, 74, 1], [126, 116, 70, 1]),
    jaar([142, 114, 70, .95], null, null, [58, 88, 38, .7], [58, 84, 38, 1], [132, 122, 64, 1, 158, 128, 72]),
    jaar(null, null, null, null, [240, 172, 24, 1], [206, 152, 48, 1, 128, 92, 58]),
    jaar([112, 82, 56, 1], [84, 66, 52, .95], null, [104, 126, 70, .7], [112, 128, 68, 1], [112, 96, 62, 1])], b => { const N = tel(11, 7);
    for (let k = 0; k < N; k++) { const a = k * G + .4 * h2(k, 1041), c = Math.cos(a), s = Math.sin(a), l = .5 * (.78 + .4 * h2(k, 1042)), e = 1.2 - .5 * (k / N), O = V(c * .05, 0, s * .05), P = O.clone().add(V(c * Math.cos(e) * l * .36, Math.sin(e) * l * .36, s * Math.cos(e) * l * .36)); b.lijn([O, P], .0075, .006, 1); blad(b, 'alantblad', P, a, l, l * .2, e - .05, -.55 + .3 * h2(k, 1043), tel(5, 3), 0, .8 + .32 * h2(k, 1044), .62); }
    for (let k = 0; k < tel(4, 3); k++) { const a = k * G + .8, c = Math.cos(a), s = Math.sin(a), H = 1.42 * (.8 + .3 * h2(k, 1045)), r = k ? .2 + .06 * k : .05, as = t => V(c * (.03 + r * t ** .8), H * t, s * (.03 + r * t ** .8)); b.lijn([0, .35, .7, 1].map(as), .0105, .0052, 1, tel(5, 4)); const n = tel(10, 7);
      for (let i = 0; i < n; i++) { const t = .14 + .74 * i / n, l = (.4 - .3 * t) * (.88 + .24 * h2(k * 11 + i, 1046)); blad(b, 'alantblad', as(t), a + i * G, l, l * .25, .75, -.45, tel(4, 2), 2, .84 + .3 * h2(k * 13 + i, 1047), .62); }
      const hoofd = (F, d, R) => { b.kom('strohoofd', F, d.clone().negate(), R * .42, .012, op(d.x, d.z), 4, .9, 5); b.kom('alantbloem', F.clone().addScaledVector(d, .008), d, R, R * .16, V(d.x * .4, .95, d.z * .4).normalize(), 3, .94 + .14 * h2(k * 5 + R * 999, 1048), tel(7, 5)); }; hoofd(as(1), V(c * .5, 1, s * .5).normalize(), .056);
      for (let i = 0; i < tel(5, 3); i++) { const w = a + i * G + .7, t = .8 + .035 * i, A = as(t), l = .24 - .03 * i, E = A.clone().add(V(Math.cos(w) * l * .62, l * .85, Math.sin(w) * l * .62)); b.lijn([A, mix(A, E, .5).add(V(Math.cos(w) * .02, -.008, Math.sin(w) * .02)), E], .0045, .0034, 1); blad(b, 'alantblad', mix(A, E, .4), w, .09, .024, .6, -.1, 1, 2, 1, .62); const d = V(Math.cos(w) * .7, .8, Math.sin(w) * .7).normalize(); if (i < 4) hoofd(E, d, .046 + .01 * h2(k * 7 + i, 1049)); else b.knop(E, .013, .013, 4); } } });

  /* hangende zegge: grote, dichte pol van brede, glanzende, gekielde bladeren die in een boog overhangen; daarboven lange dunne halmen die doorbuigen, met vier of vijf lange aren die als katjes naar beneden hangen */
  maak('hangzegge1', [
    jaar([70, 96, 42, .96], [62, 86, 42, .94, 104, 98, 52], [66, 102, 38, .95], [70, 112, 36, 1], [70, 106, 38, 1], [80, 104, 42, 1, 116, 112, 54]),
    jaar([140, 118, 72, .96], null, [104, 128, 62, .55], [112, 138, 64, 1], [122, 134, 66, 1], [142, 124, 72, 1]),
    jaar([116, 82, 52, .96], null, null, [136, 140, 66, 1], [130, 112, 58, 1], [122, 88, 54, 1])], b => { const N = tel(120, 62);
    for (let k = 0; k < N; k++) { const a = k * G + (h2(k, 1061) - .5) * .8, q = Math.sqrt((k + .5) / N), l = (.78 + .42 * h2(k, 1062)) * (1 - .15 * q); blad(b, 'riem', V(Math.cos(a) * .13 * q, 0, Math.sin(a) * .13 * q), a, l, tel(.0145, .0195), 1.5 - .5 * q, .1 - 1.35 * q - .3 * h2(k, 1063), tel(5, 3), 0, .68 + .46 * h2(k, 1064), .42); }
    for (let k = 0; k < tel(9, 6); k++) { const a = k * G + .5, c = Math.cos(a), s = Math.sin(a), H = 1.2 + .3 * h2(k, 1065), R = .5 + .25 * h2(k, 1066), as = t => V(c * (.04 + R * t ** 2.1), H * (t - .16 * t ** 5), s * (.04 + R * t ** 2.1)); b.lijn(tel([0, .3, .55, .75, .9, 1], [0, .4, .75, 1]).map(as), .0052, .003, 1); const n = tel(5, 4); for (let i = 0; i < n; i++) { const t = i ? 1 - .1 * i : 1, w = a + (i % 2 ? .7 : -.7), l = (.15 + .05 * h2(k * 7 + i, 1067)) * (i ? 1 : .85), A = as(t), E = A.clone().add(V(Math.cos(w) * .03, -.015, Math.sin(w) * .03)); if (i) b.stengel(A, E, .0022, .002, 1); b.twijg('zeggeaar', i ? E : A, V(Math.cos(w) * .16, i ? -1 : -.8, Math.sin(w) * .16).normalize(), l, tel(.017, .021), op(c, s, .9), 2, .82 + .36 * h2(k * 5 + i, 1068), tel(2, 2), k, .8); }
      blad(b, 'riem', as(.62), a + .3, .34, .0065, .9, -.7, tel(3, 2), 0, .95, .42); } });

  /* zeegroene zegge: losse matjes van korte, stijve, blauwgrijze blaadjes; op dunne halmen bovenaan een rossig aartje en daaronder twee of drie donkere, knikkende aren */
  maak('zeegroen1', [
    jaar([78, 98, 80, .9, 116, 108, 72], [72, 92, 78, .82, 106, 98, 70], [70, 98, 80, .9], [68, 100, 82, 1], [74, 100, 78, 1], [94, 104, 76, .95, 128, 116, 74]),
    jaar(null, null, [112, 130, 88, .7], [112, 134, 88, 1], [124, 130, 84, 1], [146, 128, 84, .95]),
    jaar(null, null, null, [58, 46, 36, 1], [50, 34, 28, 1], [84, 62, 46, .95]),
    jaar(null, null, null, [176, 134, 72, 1], [140, 96, 60, 1], null)], b => { const M = tel(6, 4); for (let m = 0; m < M; m++) { const A = m * G * 1.3, r = m ? .1 + .17 * h2(m, 1081) : 0, X = Math.cos(A) * r, Z = Math.sin(A) * r, N = tel(30, 17); for (let k = 0; k < N; k++) { const a = k * G + m, q = Math.sqrt((k + .5) / N), l = .17 + .13 * h2(k + m * 31, 1082); blad(b, 'riem', V(X + Math.cos(a) * .025 * q, 0, Z + Math.sin(a) * .025 * q), a, l, tel(.0046, .007), 1.5 - .6 * q, .95 - 1.05 * q, tel(3, 2), 0, .76 + .42 * h2(k + m * 17, 1083), .75); }
      for (let k = 0; k < tel(3, 2); k++) { const a = k * 2.1 + m, c = Math.cos(a), s = Math.sin(a), H = .36 + .1 * h2(k + m * 5, 1084), as = t => V(X + c * .09 * t * t, H * t, Z + s * .09 * t * t); b.lijn([0, .5, 1].map(as), .0021, .0016, 1); b.twijg('zeggeaar', as(.94), V(c * .25, 1, s * .25).normalize(), .05, tel(.0095, .0125), V(0, 1, 0), 3, 1, tel(2, 1), k, .8); for (let i = 0; i < 2; i++) { const w = a + (i ? 1.3 : -1.1), E = as(.86 - .13 * i).add(V(Math.cos(w) * .014, .004, Math.sin(w) * .014)); b.stengel(as(.8 - .13 * i), E, .0008, .0007, 1); b.twijg('zeggeaar', E, V(Math.cos(w) * .7, i ? -.35 : .35, Math.sin(w) * .7).normalize(), .046, tel(.0125, .0155), V(0, 1, 0), 2, .9 + .2 * h2(k + i, 1085), tel(2, 1), k, .8); } } } });

  /* kustzegge: dichte, stijve pol van draaddun grijsgroen blad; bovenaan de halm een kluitje korte, bijna ronde aartjes met daaronder een lang schutblad dat schuin wegsteekt; later roestbruin */
  maak('kustzegge1', [
    jaar([116, 118, 72, .94, 156, 134, 84], [104, 106, 70, .88, 140, 120, 80], [100, 118, 74, .92], [100, 126, 76, 1], [108, 124, 74, 1], [130, 126, 74, 1, 162, 138, 84]),
    jaar([148, 126, 76, .94], null, null, [112, 132, 74, 1], [124, 130, 72, 1], [146, 126, 74, 1]),
    jaar([122, 74, 48, .94], null, null, [136, 146, 70, 1], [152, 124, 62, 1], [134, 78, 48, 1])], b => { const N = tel(130, 66);
    for (let k = 0; k < N; k++) { const a = k * G + .5 * h2(k, 1101), q = Math.sqrt((k + .5) / N), l = (.4 + .16 * h2(k, 1102)) * (1 - .12 * q); blad(b, 'riem', V(Math.cos(a) * .085 * q, 0, Math.sin(a) * .085 * q), a, l, tel(.0021, .0038), 1.54 - .6 * q, 1.25 - 1.05 * q, tel(3, 2), 0, .72 + .46 * h2(k, 1103), .3); }
    for (let k = 0; k < tel(15, 9); k++) { const a = k * G + .4, q = Math.sqrt((k + .5) / 15), c = Math.cos(a), s = Math.sin(a), H = .5 + .12 * h2(k, 1104), as = t => V(c * (.03 + .24 * q * t ** 1.3), H * t, s * (.03 + .24 * q * t ** 1.3)); b.lijn([0, .5, 1].map(as), .0022, .0017, 1); for (let i = 0; i < tel(4, 3); i++) { const w = a + i * 2.1, A = as(1 - (i === 3 ? .15 : .032 * i)); b.twijg('zeggekop', A, V(Math.cos(w) * .75, .8, Math.sin(w) * .75).normalize(), tel(.024, .028), tel(.0105, .0135), V(0, 1, 0), 2, .86 + .28 * h2(k * 3 + i, 1105), tel(2, 1), k + i); } blad(b, 'riem', as(.93), a + 1.2, .15, .0016, .5, -.15, 2, 0, 1, .3); } });
  return L; }

/* ---------- waar ze staan ----------
   Per soort: hoeveel groepjes, hoeveel planten per groepje, straal in meter, en hoe goed een plek past (0 = niet). q: h hoogte, v vocht, st steilheid, k kroon erboven (0 tot 1), w afstand tot het water, kalk 0 zuur tot 1 kalkrijk */
const vlak = (a, b, c, d, x) => glad(a, b, x) * (1 - glad(c, d, x));
/* laatste veld kl: in welk klimaat de soort in het wild groeit, zelfde letters als in leefwereld.js: m = Middellandse Zee noord en west, a = zachte Atlantische kust (algemene kennis) */
const REGEL = {
  kerstroos1: [5, 8, 1.7, q => q.kalk < .9 ? 0 : vlak(4, 8, 200, 300, q.h) * vlak(.12, .45, .97, 1.2, q.k) * vlak(.16, .34, .85, 1, q.v) * vlak(-1, 0, .3, .55, q.st) * glad(2, 5, q.w), 'm'],
  alant1: [2, 7, 2, q => vlak(1.8, 3, 40, 70, q.h) * (1 - glad(.15, .5, q.k)) * glad(.42, .66, q.v) * vlak(-1, 0, .1, .22, q.st) * vlak(1.5, 3, 12, 30, q.w), 'm'],
  characias1: [7, 5, 2.6, q => vlak(4, 9, 200, 300, q.h) * (1 - glad(.1, .4, q.k)) * vlak(-1, 0, .34, .55, q.v) * vlak(.05, .16, .5, .7, q.st), 'm'],
  hangzegge1: [11, 4, 1.6, q => vlak(3.2, 4.4, 200, 300, q.h) * (.25 + .75 * glad(.02, .4, q.k)) * vlak(1, 1.7, 3, 5, q.w) * vlak(-1, 0, .4, .7, q.st), 'ma'],
  zeegroen1: [9, 7, 1.8, q => (q.kalk < .6 ? 0 : 1) * vlak(4, 8, 200, 300, q.h) * (1 - glad(.3, .7, q.k)) * vlak(.04, .14, .34, .5, q.v) * vlak(-1, 0, .16, .3, q.st), 'ma'],
  kustzegge1: [7, 6, 1.6, q => vlak(.7, 1.1, 2.2, 3.4, q.h) * (1 - glad(.1, .4, q.k)) * vlak(-1, 0, .16, .3, q.st) * vlak(.6, 1.6, 400, 900, q.w), 'ma'] };
const steen = ONDERGROND[EILAND?.steen] || ONDERGROND[EILAND?.gesteente] || ONDERGROND.graniet, zuur = /^(graniet|lei|lava)$/.test(EILAND?.steen ?? 'graniet');
/* kalkplanten krijgen op zure grond niet eens een vorm: dat spaart geheugen */
export const EXTRAHIER = KARAKTER ? Object.keys(REGEL).filter(n => !(zuur && /kerstroos|zeegroen/.test(n)) && !(n === 'kerstroos1' && EILAND?.gesteente === 'zand')) : [];
/* waar het gras plaats maakt voor de lage soorten: [x, z] per plant */
export const GRASVRIJ = [];
export const zetGrasvrij = W => { if (W) for (const [x, z] of GRASVRIJ) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = Math.floor(x - X0) + a, j = Math.floor(z - Z0) + b; if (i >= 0 && j >= 0 && i < NX && j < NZ) W[(j * NX + i) * 4 + 3] = 255; } };

/* zoekt de groepjes en zet ze achteraan in de plantenlijst P. K = kaart van de boomkronen (kanaal r). Elke keer hetzelfde resultaat */
export function zaaiExtra({ land, P, S, K, voet }) { if (!EXTRAHIER.length || !land.leef) return; GRASVRIJ.length = 0; const Gr = land.raster.grof, W = land.leef, ix = Object.fromEntries(S.map(s => [s.naam, s.nr])), VAK = 4, vak = new Map(), sl = (x, z) => Math.floor(x / VAK) * 4096 + Math.floor(z / VAK), nul = P.length;
  for (const p of P) { const k = sl(p.x, p.z); vak.has(k) ? vak.get(k).push(p) : vak.set(k, [p]); }
  const buren = (x, z, f) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of vak.get(sl(x + i * VAK, z + j * VAK)) ?? []) f(p, Math.hypot(p.x - x, p.z - z)); }, steil = (x, z) => Math.hypot(Gr(x + 1, z) - Gr(x - 1, z), Gr(x, z + 1) - Gr(x, z - 1)) / 2, kamp = (x, z) => Math.min(...PLEKKEN.map(p => Math.hypot(p.x - x, p.z - z)));
  const plek = (x, z) => { const h = Gr(x, z); return { h, v: W.lees(W.vocht, x, z), st: steil(x, z), dek: Math.abs(land.op(x, z) - h), k: K[(Math.round(klem(z - Z0, 0, NZ - 1)) * NX + Math.round(klem(x - X0, 0, NX - 1))) * 4] / 255, w: h < 60 ? water(x, z)[0] : 99, kalk: STEEN[steen(x, h, z)].kalk }; };
  /* proefpunten: dichter bij de drie kampplekken, waar gespeeld wordt, maar nooit binnen 26 m ervan */
  const punten = []; for (let i = 0; i < 9000; i++) { let x, z; if (i % 3) { const c = PLEKKEN[i % PLEKKEN.length], a = h2(i, 1201) * 6.283, d = 26 + 130 * h2(i, 1202); x = c.x + Math.cos(a) * d; z = c.z + Math.sin(a) * d; } else { x = X0 + 6 + (X1 - X0 - 12) * h2(i, 1203); z = Z0 + 6 + (Z1 - Z0 - 12) * h2(i, 1204); } if (x < X0 + 6 || z < Z0 + 6 || x > X1 - 6 || z > Z1 - 6 || Gr(x, z) < .6 || kamp(x, z) < 26) continue; punten.push([x, z, plek(x, z), i]); }
  const midden = []; EXTRAHIER.forEach((naam, nr) => { const [groepen, aantal, straal, past] = REGEL[naam], s = S[ix[naam]]; if (!s) return; const kan = punten.map(([x, z, q, i]) => [past(q) * (.55 + .45 * h2(i, 1210 + nr)) * (1 - .4 * glad(70, 220, kamp(x, z))), x, z, i]).filter(q => q[0] > .16).sort((a, b) => b[0] - a[0]), ver = [70, 90, 34, 20, 26, 26][Object.keys(REGEL).indexOf(naam)]; let g = 0;
    for (const [w, x, z, i] of kan) { if (g >= groepen) break; if (midden.some(m => Math.hypot(m[0] - x, m[1] - z) < (m[2] === nr ? ver * (.5 + h2(i, 1220)) : 7))) continue; let n = 0; const wil = Math.max(1, Math.round(aantal * (.45 + 1.1 * h2(i, 1221)))), rek = 1 + 1.2 * h2(i, 1222), draai = h2(i, 1223) * 3.14, eigen = [];
      for (let k = 0; k < wil * 4 && n < wil; k++) { const a = h2(i, 1230 + k) * 6.283, d = k ? straal * h2(i, 1330 + k) ** .8 * (h2(i, 1430 + k) < .2 ? 2.4 : 1) : 0, u = Math.cos(a) * d * rek, v = Math.sin(a) * d / Math.sqrt(rek), X = x + u * Math.cos(draai) - v * Math.sin(draai), Z = z + u * Math.sin(draai) + v * Math.cos(draai), q = plek(X, Z); if (past(q) < .06 || q.dek > .1 || (land.padAf && land.padAf(X, Z) < .35 + s.r * .6) || inKuil(X, Z, .3)) continue;
        if (eigen.some(e => Math.hypot(e[0] - X, e[1] - Z) < s.r * (.7 + .6 * h2(k, 1240)))) continue; let vol = false; buren(X, Z, (p, af) => { const t = S[p.s], h = t.h * p.sy; if (h > 3 ? af < .7 : h > .4 && af < (s.h < .6 ? t.r * p.sx * 1.05 + s.r + (k ? 0 : .7) : t.r * p.sx * .7 + s.r * .45)) vol = true; }); if (vol) { if (!k && s.h < .6) break; /* een laag groepje begint op een open plekje, anders zie je het niet */ continue; }
        /* gras en lage kussens die op dezelfde plek staan, wijken */ buren(X, Z, (p, af) => { const t = S[p.s]; if (p.g > 1 && t.h * p.sy <= .55 && af < s.r * .8 + .15) p.sx = p.sy = p.m = .001; });
        const m = .9 + .2 * h2(i, 1530 + k); P.push({ s: s.nr, x: X, y: Gr(X, Z) - voet(s) * m, z: Z, d: h2(i, 1630 + k) * 6.283, sx: m, sy: m, l: .9 + .2 * h2(i, 1730 + k), g: 2, m, extra: true }); eigen.push([X, Z]); if (s.h < .6) GRASVRIJ.push([X, Z]); n++; }
      if (n) { midden.push([x, z, nr]); g++; } } }); zetGrasvrij(land.wei); return P.length - nul; }

/* Naast een steile oever ligt een los getekende rotswand over de grond (wand.js): een plant die daaronder terechtkomt, valt weg */
export function uitWand(P, wand) { const R = new THREE.Raycaster(), D = new THREE.Vector3(0, -1, 0); wand.updateMatrixWorld(true); for (const p of P) if (p.extra && p.m > .01) { R.set(new THREE.Vector3(p.x, p.y + 5, p.z), D); if (R.intersectObject(wand, true).some(h => h.point.y > p.y + .1)) p.sx = p.sy = p.m = .001; } }
