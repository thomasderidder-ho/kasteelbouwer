/* Kruiden die Thomas op 25 december 2026 vroeg: stinkend nieskruid (Helleborus foetidus, in de plaats van de kerstroos), drie zeggen (Carex pendula, flacca en extensa), Griekse alant (Inula helenium) en Euphorbia characias.
   Zelfde werkwijze als kruidplant.js: eerst de bouw, dan blad, bloem en zaad, en per onderdeel een kleur en hoogte voor elk van de zes seizoenen.
   Waar ze staan, wordt bij het laden uitgezocht (onderaan): de vooraf berekende plantenlijsten blijven gelijk. Nieskruid en Euphorbia zijn giftig: ze horen nooit bij de eetbare planten.

   Bronnen (geraadpleegd 25 december 2026): First Nature, Helleborus foetidus (kalkrijke grond, heggen en bosranden in de schaduw, klokken met purperen rand, bloei februari en maart, heel de plant giftig), Kew POWO (inheems, ook op Corsica, in Italië, Spanje en Frankrijk); Wikipedia, Carex pendula (tot 1,8 m, dichte pollen, blad 8-20 mm,
   hangende aren, natte klei, bos en beekoever), Elecampane (90-150 cm, getand blad, onderaan viltig, gele hoofdjes van 5 cm) en Euphorbia characias (tot 1,2 m, onvertakte dicht bebladerde stengels, donkere klieren, droge grond);
   Herbari Virtual de les Illes Balears, Carex flacca (garrigue, dennenbos, donkere vrouwelijke aren); Malta Wild Plants, Carex extensa (dichte pol, blad 1-3 mm, zilte weide en kustrots).
   Aantallen, kleuren en het aantal groepjes per eiland zijn een keuze op het oog. */
import * as THREE from 'three';
import { h2, klem, glad } from './land.js';
import { V, G, tel, jaar, maakKruid, blad, plat, hang } from './kruidkaart.js';
import { X0, Z0, X1, Z1, NX, NZ } from './maat.js';
import { KARAKTER } from './karakter.js';
import { EILAND } from './eilanden/nu.js';
import { STEEN, ONDERGROND } from './leefwereld.js';
import { PLEKKEN } from './jaar1/plekken.js';
import { water } from './leefdata.js';
import { inKuil } from './kuilen.js';
import { afstand, dichtOpeen } from './groep.js';
import { KLIMMERS, LIJSTBLOEIT, LIJSTREGEL, LIJSTVER, lijstplanten } from './lijstplant.js';
const mix = (a, b, t) => a.clone().lerp(b, t), op = (c, s, y = .8) => V(c * .5, y, s * .5).normalize();

/* welke onderdelen een jonge plant nog niet heeft: bloemstengel, bloem en zaad (versies, zie karakter.js) */
const BLOEIT = { foetidus1: [2, 3, 4, 5], characias1: [2], alant1: [1, 2, 3, 4, 5, 6], hangzegge1: [1, 2], zeegroen1: [1, 2, 3], kustzegge1: [1, 2], ...LIJSTBLOEIT };
export function extraplanten(af, vorm) { const L = {}, maak = (naam, delen, bouw) => { L[naam] = () => maakKruid(af, naam, delen, bouw, BLOEIT[naam]); };
  /* stinkend nieskruid: enkele stevige stengels met bovenaan een krans van bijna zwartgroen blad, elk blad een open hand van zeven tot tien heel smalle, getande vingers; in de Wintertijd en Bloeitijd komt daarboven een vertakte, opvallend bleke tros met brede schutbladen en knikkende groene klokken met een purperbruine rand.
     In de Grastijd zwellen de zaadpeulen, daarna verdort de bloemstengel en blijft enkel het donkere blad over. Anders dan het Corsicaanse nieskruid (kruidplant.js), dat drie brede, grijsgroene deelblaadjes en wijd open schaaltjes heeft */
  maak('foetidus1', [
    jaar([104, 112, 72, 1], [108, 116, 74, 1], [118, 128, 78, 1], [116, 124, 74, 1], [112, 114, 72, 1], [110, 102, 70, .97]),
    jaar([26, 44, 28, 1], [23, 39, 28, 1], [27, 45, 27, 1], [30, 50, 26, 1, 50, 76, 34], [30, 49, 28, 1, 44, 66, 32], [46, 60, 36, .92, 92, 86, 50]),
    jaar([146, 164, 92, .62], [168, 186, 98, .94], [176, 196, 98, 1], [160, 176, 88, 1], [150, 122, 76, .95], null),
    jaar([152, 172, 90, .62], [186, 206, 108, .94], [192, 212, 104, 1], [166, 186, 90, 1, 180, 172, 96], [164, 134, 82, .93], null),
    jaar(null, [178, 204, 96, .94], [190, 214, 98, 1], [170, 180, 92, 1, 178, 158, 96], null, null),
    jaar(null, null, null, [132, 168, 72, 1], [134, 100, 62, .95], null)], b => { const N = tel(8, 6);
    for (let k = 0; k < N; k++) { b.tak = 1 + k; const a = k * G + .5 * h2(k, 1001), q = Math.sqrt((k + .15) / N), c = Math.cos(a), s = Math.sin(a), bl = k % 3 !== 2, H = (.34 - .1 * q) * (.82 + .4 * h2(k, 1002)), r = .24 * q, E = V(c * r, H, s * r), M = V(c * r * .72, H * .45, s * r * .72); b.lijn([V(c * r * .3, -.02, s * r * .3), M, E], .0088, .0068, 0, tel(5, 4));
      const B = tel(8, 6); for (let m = 0; m < B; m++) { const t = 1 - .62 * m / B, w = a + m * G + .5 * h2(k * 9 + m, 1003), e = .72 - .85 * m / B, ps = .075 + .05 * m / B, o = t > .5 ? mix(M, E, t * 2 - 1) : mix(V(c * r * .3, 0, s * r * .3), M, t * 2), P = o.clone().add(V(Math.cos(w) * ps, ps * Math.max(.1, e), Math.sin(w) * ps)); b.stengel(o, P, .0034, .0028, 0);
        const n = tel(9, 6), L = (.17 + .04 * h2(k * 9 + m, 1004)) * (1 - .15 * m / B); for (let i = 0; i < n; i++) { const z = (i / (n - 1) - .5) * 4.1, u = Math.abs(z) / 2.05, l = L * (1 - .42 * u ** 1.6) * (.9 + .2 * h2(k * 71 + m * 11 + i, 1005)); blad(b, 'voetblad', P, w + z, l, l * tel(.105, .15), e * (.75 - .5 * u) + .12 * h2(k + i, 1006), e - 1.05 - .25 * u, tel(3, 2), 1, .72 + .3 * t + .22 * h2(k * 7 + m * 5 + i, 1007), .34); } }
      if (!bl) { for (let i = 0; i < 4; i++) blad(b, 'voetblad', E, a + i * 1.6, .07, .009, 1.35, .9, 2, 1, 1.5, .34); continue; }
      /* de bleke tros: hoofdas met schutbladen, daaruit zijtakken die telkens knikken naar een klok */
      const F = V(E.x * 1.25, H + .27 + .07 * h2(k, 1008), E.z * 1.25), as = t => mix(E, F, t).add(V(c * .018 * Math.sin(t * 3.1), 0, s * .018 * Math.sin(t * 3.1))); b.lijn([0, .5, 1].map(as), .0075, .0045, 2, tel(5, 4)); const T = tel(6, 4);
      const klok = (A, w, l, op, g) => { const cc = Math.cos(w), ss = Math.sin(w), B = A.clone().add(V(cc * l * .6, l * op, ss * l * .6)), K = B.clone().add(V(cc * l * .34, -l * .12, ss * l * .34)); b.lijn([A, B, K], .0034, .0024, 2); const d = V(cc * .5, -.72 + .5 * h2(g, 1010), ss * .5).normalize(), R = .024 + .006 * h2(g, 1011); b.kom('voetklok', K, d, R, R * 1.75, V(cc * .3, .85, ss * .3).normalize(), 4, .84 + .28 * h2(g, 1012), tel(6, 5)); if (g % 2 === 0) for (const z of [-1, 1]) b.twijg('gladblad', K.clone().add(V(-ss * z * .006, 0, cc * z * .006)), d, .034, .008, V(0, 1, 0), 5, 1, 1, g, .8); };
      for (let i = 0; i < T; i++) { const t = .22 + .78 * i / (T - 1), w = a + i * G, A = as(t), l = .115 * (1.15 - .6 * t), cc = Math.cos(w), ss = Math.sin(w), J = A.clone().add(V(cc * l * .75, l * .8, ss * l * .75)); b.stengel(A, J, .0044, .0034, 2);
        for (let j = 0; j < tel(3, 2); j++) blad(b, 'schutblad', j ? J : A, w + (j ? (j - 1.5) * 1.7 : .2), (.082 - .014 * j) * (.85 + .3 * h2(k * 13 + i * 3 + j, 1013)), .027 - .004 * j, .95 - .3 * j, .1, 2, 3, .84 + .28 * h2(k * 17 + i + j, 1014), .6);
        for (let j = 0; j < tel(3, 2); j++) klok(J, w + (j - 1) * 1.25, .05 + .02 * h2(k * 5 + i * 3 + j, 1015), .55 - .25 * j, k * 31 + i * 3 + j); } } });

  /* Euphorbia characias (herbouwd 26 december 2026 naar foto's per maand): een ronde bos van dikke, onvertakte stengels die onderaan eerst opzij liggen, kaal en roodbruin zijn en vol bladlittekens zitten, en zich dan oprichten.
     De bovenste helft is een dichte flessenborstel van smal, blauwgrijs blad dat vlak uitstaat en onderaan afhangt. Een stengel bloeit pas in zijn tweede jaar en sterft daarna; elke struik heeft dus altijd evenveel of meer bloemloze stengels, die eindigen in een kuif jong blad. Een deel daarvan ligt plat op de grond en richt enkel zijn einde op. Jonge planten bloeien niet.
     Na de Oogsttijd sterven enkel de bloemstengels af; de bladstengels blijven het hele jaar */
  maak('characias1', [
    jaar([122, 72, 56, 1], [118, 74, 58, 1], [130, 82, 62, 1], [132, 86, 62, 1], [130, 84, 62, 1], [126, 78, 58, 1]),
    jaar([76, 106, 94, 1], [70, 100, 94, 1], [74, 108, 92, 1], [80, 114, 92, 1], [84, 110, 90, 1], [86, 106, 88, 1]),
    jaar(null, null, [168, 194, 70, 1], [160, 182, 72, 1], [158, 140, 76, 1], [104, 84, 60, .72]),
    jaar([76, 106, 94, 1], [70, 100, 94, 1], [74, 108, 92, 1], [80, 114, 92, 1], [118, 122, 82, 1, 90, 110, 86], null),
    jaar([128, 104, 76, 1], [118, 96, 74, 1], null, null, [134, 116, 80, 1], [144, 112, 76, 1]),
    /* herfst en winter: de stengels die straks bloeien, dragen nog enkel een kuif blad; de bloei loopt van de Bloeitijd tot de Grastijd */ jaar([78, 108, 94, 1], [84, 112, 92, 1], null, null, null, null)], b => { const N = tel(23, 14), M0 = N + tel(13, 7);
    for (let k = 0; k < M0; k++) { const ligt = k >= N, a = ligt ? (k - N) / (M0 - N) * 6.283 + .7 * h2(k, 1021) : k * G + .5 * h2(k, 1021), q = ligt ? .95 : Math.sqrt((k + .2) / N), c = Math.cos(a), s = Math.sin(a), bl = !ligt && k % 2 === 0; b.tak = (bl ? 12 : 0) + 1 + k % 11; const H = (bl ? .95 : .74) * (1.04 - .3 * q * q) * (.88 + .24 * h2(k, 1023)), r = .42 * q, ver = .42 + .3 * h2(k, 1031), op2 = .24 + .22 * h2(k, 1032), bocht = .5 * (h2(k, 1033) - .5), as = ligt ? t => { const w = a + bocht * t, R = .05 + ver * (1 - (1 - t) ** 1.5); return V(Math.cos(w) * R, .012 + .025 * Math.sin(t * 3.1) + op2 * Math.max(0, (t - .42) / .58) ** 1.7, Math.sin(w) * R); } : t => { const u = 1 - (1 - t) ** 2.1; return V(c * (.05 * q + r * u), H * t ** (1 + .75 * q), s * (.05 * q + r * u)); };
      b.lijn(tel([0, .06, .14, .24, .38, .6, 1], [0, .12, .35, 1]).map(as), .0098, .0056, 0, tel(5, 3)); const top = bl ? .74 : .99, van = ligt ? .28 : .2, n = ligt ? tel(92, 40) : tel(bl ? 118 : 138, bl ? 48 : 54);
      for (let i = 0; i < n; i++) { const u = (i + .5) / n, t = van + (top - van) * u, w = i * G + k, l = (.118 - .035 * Math.max(0, u - .6)) * (.85 + .3 * h2(k * 41 + i, 1024)) * (.75 + .25 * glad(0, .15, u)) * tel(1, 1.12), e = -.5 + .62 * u + (bl ? 0 : 1.15 * glad(.7, 1, u)); blad(b, 'riem', as(t), w, l, tel(.0098, .0145), e + .22, e - .3, 2, bl ? 3 : 1, .62 + .34 * u + .26 * h2(k * 43 + i, 1025), .5); }
      for (let i = 0; i < tel(6, 3); i++) hang(b, as(van - .015 * i), i * G + k, .085, .009, 4);
      if (!bl) continue; for (let i = 0; i < tel(20, 9); i++) { const u = i / tel(20, 9), l = .09 - .035 * u; blad(b, 'riem', as(.73 + .26 * u), i * G + k + 1, l, tel(.0095, .014), .25 + 1.05 * u, -.05 + 1.1 * u, 2, 5, .8 + .3 * h2(k * 47 + i, 1034), .5); } const T = as(1), d = T.clone().sub(as(.86)).normalize().add(V(0, .7, 0)).normalize(), L = .25 * (.8 + .4 * h2(k, 1026)), O = T.clone().addScaledVector(d, -L * .62), M = tel(58, 24), breed = .054 * (.9 + .25 * h2(k, 1030));
      for (let i = 0; i < M; i++) { const t = (i + .5) / M, w = i * G + k * 2, u = V(Math.cos(w), 0, Math.sin(w)), R = breed * Math.min(1, .62 + t * 2.4) * Math.sqrt(Math.max(.05, 1 - Math.max(0, (t - .55) / .5) ** 2)) * (.78 + .4 * h2(k * 19 + i, 1028)), as2 = O.clone().addScaledVector(d, L * t), D = u.clone().multiplyScalar(1.1 - .75 * t * t).addScaledVector(d, .15 + .95 * t * t).normalize(), P = as2.clone().addScaledVector(u, R); if (i % tel(2, 4) === 0) b.stengel(as2.clone().addScaledVector(d, -.012), P, .0014, .001, 2, 3, .8); b.kom('charatros', P, D, tel(.0185, .029) * (.8 + .4 * h2(k * 23 + i, 1029)), .01, op(D.x, D.z, 1), 2, .72 + .46 * h2(k * 17 + i, 1027), tel(5, 4)); }
      b.kom('charatros', O.clone().addScaledVector(d, L * 1.02), d, .026, .01, V(0, 1, 0), 2, 1.1, 5); } });

  /* Griekse alant: rozet van heel grote, zachte bladeren; daaruit enkele dikke, rechte stengels met blad dat naar boven kleiner wordt en de stengel omvat; bovenaan op korte takken grote gele hoofdjes met smalle stralen */
  maak('alant1', [
    jaar(null, null, [60, 88, 42, .45], [54, 84, 36, 1], [54, 80, 36, 1], [126, 122, 60, .95, 152, 128, 72]),
    jaar([128, 96, 64, 1], [100, 80, 60, .95], null, [112, 132, 76, .7], [118, 130, 74, 1], [126, 116, 70, 1]),
    jaar(null, null, null, [58, 88, 38, .7], [58, 84, 38, 1], [132, 122, 64, 1, 158, 128, 72]),
    jaar(null, null, null, null, [240, 172, 24, 1], [206, 152, 48, 1, 128, 92, 58]),
    jaar([112, 82, 56, 1], [84, 66, 52, .95], null, [104, 126, 70, .7], [112, 128, 68, 1], [112, 96, 62, 1]),
    jaar([176, 146, 104, 1], [132, 110, 84, .95], null, null, null, null),
    jaar([134, 98, 60, 1, 80, 58, 42], [96, 76, 58, .95], null, null, null, null)], b => { const N = tel(21, 12);
    for (let k = 0; k < N; k++) { b.tak = 1 + k % 11; const a = k * G + .4 * h2(k, 1041), c = Math.cos(a), s = Math.sin(a), l = .5 * (.78 + .4 * h2(k, 1042)), e = 1.3 - .8 * (k / N), O = V(c * .05, 0, s * .05), P = O.clone().add(V(c * Math.cos(e) * l * .36, Math.sin(e) * l * .36, s * Math.cos(e) * l * .36)); b.lijn([O, P], .0075, .006, 1); blad(b, 'alantblad', P, a, l, l * .2, e - .05, -.55 + .3 * h2(k, 1043), tel(5, 3), 0, .8 + .32 * h2(k, 1044), .62); }
    plat(b, 'rotblad', tel(7, 4), .24, .3, .07, 6, 1051); for (let k = 0; k < tel(4, 3); k++) { b.tak = 12 + k % 12; const a = k * G + .8, c = Math.cos(a), s = Math.sin(a), H = 1.42 * (.8 + .3 * h2(k, 1045)), r = k ? .2 + .06 * k : .05, as = t => V(c * (.03 + r * t ** .8), H * t, s * (.03 + r * t ** .8)); b.lijn([0, .35, .7, 1].map(as), .0105, .0052, 1, tel(5, 4)); const n = tel(10, 7);
      for (let i = 0; i < n; i++) { const t = .14 + .74 * i / n, l = (.4 - .3 * t) * (.88 + .24 * h2(k * 11 + i, 1046)); if (i % 2) hang(b, as(t), a + i * G, l * .6, l * .13, 6, .8 + .4 * h2(k + i, 1050)); blad(b, 'alantblad', as(t), a + i * G, l, l * .25, .75, -.45, tel(4, 2), 2, .84 + .3 * h2(k * 13 + i, 1047), .62); }
      const hoofd = (F, d, R) => { b.kom('strohoofd', F, d.clone().negate(), R * .42, .012, op(d.x, d.z), 4, .9, 5); b.kom('alantbloem', F.clone().addScaledVector(d, .008), d, R, R * .16, V(d.x * .4, .95, d.z * .4).normalize(), 3, .94 + .14 * h2(k * 5 + R * 999, 1048), tel(7, 5)); b.kom('dorkorf', F.clone().addScaledVector(d, .006), d, R * .72, -R * .3, V(d.x * .4, .95, d.z * .4).normalize(), 5, 1, 5); }; hoofd(as(1), V(c * .5, 1, s * .5).normalize(), .056);
      for (let i = 0; i < tel(5, 3); i++) { const w = a + i * G + .7, t = .8 + .035 * i, A = as(t), l = .24 - .03 * i, E = A.clone().add(V(Math.cos(w) * l * .62, l * .85, Math.sin(w) * l * .62)); b.lijn([A, mix(A, E, .5).add(V(Math.cos(w) * .02, -.008, Math.sin(w) * .02)), E], .0045, .0034, 1); blad(b, 'alantblad', mix(A, E, .4), w, .09, .024, .6, -.1, 1, 2, 1, .62); const d = V(Math.cos(w) * .7, .8, Math.sin(w) * .7).normalize(); if (i < 4) hoofd(E, d, .046 + .01 * h2(k * 7 + i, 1049)); else b.knop(E, .013, .013, 4); } } });

  /* hangende zegge: grote, dichte pol van brede, glanzende, gekielde bladeren die in een boog overhangen; daarboven lange dunne halmen die doorbuigen, met vier of vijf lange aren die als katjes naar beneden hangen */
  maak('hangzegge1', [
    jaar([70, 96, 42, .96], [62, 86, 42, .94, 104, 98, 52], [66, 102, 38, .95], [70, 112, 36, 1], [70, 106, 38, 1], [80, 104, 42, 1, 116, 112, 54]),
    jaar([140, 118, 72, .96], null, [104, 128, 62, .55], [112, 138, 64, 1], [122, 134, 66, 1], [142, 124, 72, 1]),
    jaar([116, 82, 52, .96], null, null, [136, 140, 66, 1], [130, 112, 58, 1], [122, 88, 54, 1])], b => { const N = tel(200, 90);
    for (let k = 0; k < N; k++) { b.tak = 1 + k % 11; const a = k * G + (h2(k, 1061) - .5) * .8, q = Math.sqrt((k + .5) / N), l = (.78 + .42 * h2(k, 1062)) * (1 - .15 * q); blad(b, 'riem', V(Math.cos(a) * .13 * q, 0, Math.sin(a) * .13 * q), a, l, tel(.0112, .0165), 1.5 - .5 * q, .1 - 1.35 * q - .3 * h2(k, 1063), tel(5, 3), 0, .68 + .46 * h2(k, 1064), .42); }
    for (let k = 0; k < tel(9, 6); k++) { b.tak = 12 + k % 12; const a = k * G + .5, c = Math.cos(a), s = Math.sin(a), H = 1.2 + .3 * h2(k, 1065), R = .5 + .25 * h2(k, 1066), as = t => V(c * (.04 + R * t ** 2.1), H * (t - .16 * t ** 5), s * (.04 + R * t ** 2.1)); b.lijn(tel([0, .3, .55, .75, .9, 1], [0, .4, .75, 1]).map(as), .0052, .003, 1); const n = tel(5, 4); for (let i = 0; i < n; i++) { const t = i ? 1 - .1 * i : 1, w = a + (i % 2 ? .7 : -.7), l = (.15 + .05 * h2(k * 7 + i, 1067)) * (i ? 1 : .85), A = as(t), E = A.clone().add(V(Math.cos(w) * .03, -.015, Math.sin(w) * .03)); if (i) b.stengel(A, E, .0022, .002, 1); b.twijg('zeggeaar', i ? E : A, V(Math.cos(w) * .16, i ? -1 : -.8, Math.sin(w) * .16).normalize(), l, tel(.017, .021), op(c, s, .9), 2, .82 + .36 * h2(k * 5 + i, 1068), tel(2, 2), k, .8); }
      blad(b, 'riem', as(.62), a + .3, .34, .0065, .9, -.7, tel(3, 2), 0, .95, .42); } });

  /* zeegroene zegge: losse matjes van korte, stijve, blauwgrijze blaadjes; op dunne halmen bovenaan een rossig aartje en daaronder twee of drie donkere, knikkende aren */
  maak('zeegroen1', [
    jaar([78, 98, 80, .9, 116, 108, 72], [72, 92, 78, .82, 106, 98, 70], [70, 98, 80, .9], [68, 100, 82, 1], [74, 100, 78, 1], [94, 104, 76, .95, 128, 116, 74]),
    jaar(null, null, [112, 130, 88, .7], [112, 134, 88, 1], [124, 130, 84, 1], [146, 128, 84, .95]),
    jaar(null, null, null, [58, 46, 36, 1], [50, 34, 28, 1], [84, 62, 46, .95]),
    jaar(null, null, null, [176, 134, 72, 1], [140, 96, 60, 1], null)], b => { const M = tel(6, 4); for (let m = 0; m < M; m++) { const A = m * G * 1.3, r = m ? .1 + .17 * h2(m, 1081) : 0, X = Math.cos(A) * r, Z = Math.sin(A) * r, N = tel(30, 17); for (let k = 0; k < N; k++) { b.tak = 1 + k % 11; const a = k * G + m, q = Math.sqrt((k + .5) / N), l = .17 + .13 * h2(k + m * 31, 1082); blad(b, 'riem', V(X + Math.cos(a) * .025 * q, 0, Z + Math.sin(a) * .025 * q), a, l, tel(.0046, .007), 1.5 - .6 * q, .95 - 1.05 * q, tel(3, 2), 0, .76 + .42 * h2(k + m * 17, 1083), .75); }
      for (let k = 0; k < tel(3, 2); k++) { b.tak = 12 + k % 12; const a = k * 2.1 + m, c = Math.cos(a), s = Math.sin(a), H = .36 + .1 * h2(k + m * 5, 1084), as = t => V(X + c * .09 * t * t, H * t, Z + s * .09 * t * t); b.lijn([0, .5, 1].map(as), .0021, .0016, 1); b.twijg('zeggeaar', as(.94), V(c * .25, 1, s * .25).normalize(), .05, tel(.0095, .0125), V(0, 1, 0), 3, 1, tel(2, 1), k, .8); for (let i = 0; i < 2; i++) { const w = a + (i ? 1.3 : -1.1), E = as(.86 - .13 * i).add(V(Math.cos(w) * .014, .004, Math.sin(w) * .014)); b.stengel(as(.8 - .13 * i), E, .0008, .0007, 1); b.twijg('zeggeaar', E, V(Math.cos(w) * .7, i ? -.35 : .35, Math.sin(w) * .7).normalize(), .046, tel(.0125, .0155), V(0, 1, 0), 2, .9 + .2 * h2(k + i, 1085), tel(2, 1), k, .8); } } } });

  /* kustzegge: dichte, stijve pol van draaddun grijsgroen blad; bovenaan de halm een kluitje korte, bijna ronde aartjes met daaronder een lang schutblad dat schuin wegsteekt; later roestbruin */
  maak('kustzegge1', [
    jaar([116, 118, 72, .94, 156, 134, 84], [104, 106, 70, .88, 140, 120, 80], [100, 118, 74, .92], [100, 126, 76, 1], [108, 124, 74, 1], [130, 126, 74, 1, 162, 138, 84]),
    jaar([148, 126, 76, .94], null, null, [112, 132, 74, 1], [124, 130, 72, 1], [146, 126, 74, 1]),
    jaar([122, 74, 48, .94], null, null, [136, 146, 70, 1], [152, 124, 62, 1], [134, 78, 48, 1])], b => { const N = tel(130, 66);
    for (let k = 0; k < N; k++) { b.tak = 1 + k % 11; const a = k * G + .5 * h2(k, 1101), q = Math.sqrt((k + .5) / N), l = (.4 + .16 * h2(k, 1102)) * (1 - .12 * q); blad(b, 'riem', V(Math.cos(a) * .085 * q, 0, Math.sin(a) * .085 * q), a, l, tel(.0021, .0038), 1.54 - .6 * q, 1.25 - 1.05 * q, tel(3, 2), 0, .72 + .46 * h2(k, 1103), .3); }
    for (let k = 0; k < tel(15, 9); k++) { b.tak = 12 + k % 12; const a = k * G + .4, q = Math.sqrt((k + .5) / 15), c = Math.cos(a), s = Math.sin(a), H = .5 + .12 * h2(k, 1104), as = t => V(c * (.03 + .24 * q * t ** 1.3), H * t, s * (.03 + .24 * q * t ** 1.3)); b.lijn([0, .5, 1].map(as), .0022, .0017, 1); for (let i = 0; i < tel(4, 3); i++) { const w = a + i * 2.1, A = as(1 - (i === 3 ? .15 : .032 * i)); b.twijg('zeggekop', A, V(Math.cos(w) * .75, .8, Math.sin(w) * .75).normalize(), tel(.024, .028), tel(.0105, .0135), V(0, 1, 0), 2, .86 + .28 * h2(k * 3 + i, 1105), tel(2, 1), k + i); } blad(b, 'riem', as(.93), a + 1.2, .15, .0016, .5, -.15, 2, 0, 1, .3); } });
  lijstplanten(maak, vorm); return L; }

/* ---------- waar ze staan ----------
   Per soort: hoeveel groepjes, hoeveel planten per groepje, straal in meter, en hoe goed een plek past (0 = niet). q: h hoogte, v vocht, st steilheid, k kroon erboven (0 tot 1), w afstand tot het water, kalk 0 zuur tot 1 kalkrijk */
const vlak = (a, b, c, d, x) => glad(a, b, x) * (1 - glad(c, d, x));
/* laatste veld kl: in welk klimaat de soort in het wild groeit, zelfde letters als in leefwereld.js: m = Middellandse Zee noord en west, a = zachte Atlantische kust (algemene kennis) */
const REGEL = {
  foetidus1: [6, 12, 1.9, q => q.kalk < .9 ? 0 : vlak(4, 8, 200, 300, q.h) * vlak(.02, .22, .8, 1.05, q.k) * vlak(.06, .18, .66, .85, q.v) * vlak(-1, 0, .42, .68, q.st) * glad(3, 7, q.w), 'ma'],
  alant1: [2, 7, 2, q => vlak(1.8, 3, 40, 70, q.h) * (1 - glad(.15, .5, q.k)) * glad(.42, .66, q.v) * vlak(-1, 0, .1, .22, q.st) * vlak(1.5, 3, 12, 30, q.w), 'm'],
  characias1: [7, 7, 2.6, q => vlak(4, 9, 200, 300, q.h) * (1 - glad(.1, .4, q.k)) * vlak(-1, 0, .34, .55, q.v) * vlak(.05, .16, .5, .7, q.st), 'm'],
  hangzegge1: [10, 13, 1.4, q => vlak(3.2, 4.4, 200, 300, q.h) * (.25 + .75 * glad(.02, .4, q.k)) * vlak(1, 1.7, 3, 5, q.w) * vlak(-1, 0, .4, .7, q.st), 'ma'],
  zeegroen1: [9, 7, 1.8, q => (q.kalk < .6 ? 0 : 1) * vlak(4, 8, 200, 300, q.h) * (1 - glad(.3, .7, q.k)) * vlak(.04, .14, .34, .5, q.v) * vlak(-1, 0, .16, .3, q.st), 'ma'],
  kustzegge1: [7, 6, 1.6, q => vlak(.7, 1.1, 2.2, 3.4, q.h) * (1 - glad(.1, .4, q.k)) * vlak(-1, 0, .16, .3, q.st) * vlak(.6, 1.6, 400, 900, q.w), 'ma'],
  ...LIJSTREGEL };
/* tapijten (Thomas, 26 december 2026): soorten die het eiland al kent, hier nog eens in grote, aaneengesloten vlekken. Bosaardbei langs bosranden, varen in halfschaduw met uitlopers in het open land, tijm in kleine matjes op droge, stenige grond */
const TAPIJT = {
  bosaardbei1: [7, 90, 2.8, q => vlak(3, 5, 200, 300, q.h) * vlak(.06, .22, .6, .85, q.k) * vlak(.1, .25, .85, 1, q.v) * vlak(-1, 0, .34, .55, q.st) * glad(1.5, 3, q.w), 'ma'],
  varen1: [5, 34, 4.6, q => vlak(4, 8, 250, 350, q.h) * vlak(.04, .2, .7, .95, q.k) * vlak(.2, .36, .85, 1, q.v) * vlak(-1, 0, .4, .6, q.st) * glad(2, 4, q.w), 'ma'],
  /* kardoen: dichte groep rond een oude moederplant, met zaailingen op 1 tot 2 m; de ene plek is groter of langgerekter dan de andere en niet elke plek heeft nog haar moeder */ kardoen1: [7, 10, .9, q => vlak(4, 9, 200, 300, q.h) * (1 - glad(.05, .22, q.k)) * vlak(-1, 0, .34, .55, q.v) * vlak(-1, 0, .34, .55, q.st), 'm'],
  tijm1: [8, 18, 1.1, q => vlak(4, 9, 250, 350, q.h) * (1 - glad(.05, .25, q.k)) * vlak(-1, 0, .28, .46, q.v) * vlak(.04, .14, .55, .75, q.st), 'm'] };
const VER = { kardoen1: 42, bosaardbei1: 24, varen1: 40, tijm1: 22, foetidus1: 70, alant1: 90, characias1: 34, hangzegge1: 20, zeegroen1: 26, kustzegge1: 26, ...LIJSTVER };
const steen = ONDERGROND[EILAND?.steen] || ONDERGROND[EILAND?.gesteente] || ONDERGROND.graniet, zuur = /^(graniet|lei|lava)$/.test(EILAND?.steen ?? 'graniet');
/* kalkplanten krijgen op zure grond niet eens een vorm: dat spaart geheugen */
/* grotere of oudere versies: ze komen in de plaats van een gewone plant, zie WISSEL in groep.js */
const GROOT = new Set(['kardoen2', 'smeerwortel2', 'acanthus2', 'lupine2', 'salie2', 'linde1', 'linde2']);
export const EXTRAHIER = KARAKTER ? [...Object.keys(REGEL).filter(n => EILAND?.alles || !(zuur && /foetidus|zeegroen|salie/.test(n)) && !(/foetidus|salie/.test(n) && EILAND?.gesteente === 'zand')), ...Object.keys(KLIMMERS), 'kardoen2', 'smeerwortel2', 'acanthus2', 'lupine2', ...(EILAND?.alles || !zuur && EILAND?.gesteente !== 'zand' ? ['salie2'] : []), 'linde1', 'linde2'] : [];
/* waar het gras plaats maakt voor de lage soorten: [x, z] per plant */
export const GRASVRIJ = [];
export const zetGrasvrij = W => { if (W) for (const [x, z] of GRASVRIJ) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = Math.floor(x - X0) + a, j = Math.floor(z - Z0) + b; if (i >= 0 && j >= 0 && i < NX && j < NZ) W[(j * NX + i) * 4 + 3] = 255; } };

/* zoekt de groepjes en zet ze achteraan in de plantenlijst P. K = kaart van de boomkronen (kanaal r). Elke keer hetzelfde resultaat */
export function zaaiExtra({ land, P, S, K, voet }) { if (!EXTRAHIER.length || !land.leef || EILAND?.alles) return; GRASVRIJ.length = 0; const Gr = land.raster.grof, W = land.leef, ix = Object.fromEntries(S.map(s => [s.naam, s.nr])), VAK = 4, vak = new Map(), sl = (x, z) => Math.floor(x / VAK) * 4096 + Math.floor(z / VAK), nul = P.length;
  for (const p of P) { const k = sl(p.x, p.z); vak.has(k) ? vak.get(k).push(p) : vak.set(k, [p]); }
  const buren = (x, z, f) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of vak.get(sl(x + i * VAK, z + j * VAK)) ?? []) f(p, Math.hypot(p.x - x, p.z - z)); }, steil = (x, z) => Math.hypot(Gr(x + 1, z) - Gr(x - 1, z), Gr(x, z + 1) - Gr(x, z - 1)) / 2, kamp = (x, z) => Math.min(...PLEKKEN.map(p => Math.hypot(p.x - x, p.z - z)));
  const plek = (x, z) => { const h = Gr(x, z); return { h, v: W.lees(W.vocht, x, z), st: steil(x, z), dek: Math.abs(land.op(x, z) - h), k: K[(Math.round(klem(z - Z0, 0, NZ - 1)) * NX + Math.round(klem(x - X0, 0, NX - 1))) * 4] / 255, w: h < 60 ? water(x, z)[0] : 99, kalk: STEEN[steen(x, h, z)].kalk }; };
  /* proefpunten: dichter bij de drie kampplekken, waar gespeeld wordt, maar nooit binnen 26 m ervan */
  const punten = []; for (let i = 0; i < 9000; i++) { let x, z; if (i % 3) { const c = PLEKKEN[i % PLEKKEN.length], a = h2(i, 1201) * 6.283, d = 26 + 130 * h2(i, 1202); x = c.x + Math.cos(a) * d; z = c.z + Math.sin(a) * d; } else { x = X0 + 6 + (X1 - X0 - 12) * h2(i, 1203); z = Z0 + 6 + (Z1 - Z0 - 12) * h2(i, 1204); } if (x < X0 + 6 || z < Z0 + 6 || x > X1 - 6 || z > Z1 - 6 || Gr(x, z) < .6 || kamp(x, z) < 26) continue; punten.push([x, z, plek(x, z), i]); }
  const midden = []; [...EXTRAHIER, ...Object.keys(TAPIJT)].forEach((naam, nr) => { if (KLIMMERS[naam] || GROOT.has(naam)) return; const [groepen, aantal, straal, past] = REGEL[naam] ?? TAPIJT[naam], s = S[ix[naam]]; if (!s) return; const kan = punten.map(([x, z, q, i]) => [past(q) * (.55 + .45 * h2(i, 1210 + nr)) * (1 - .4 * glad(70, 220, kamp(x, z))), x, z, i]).filter(q => q[0] > .16).sort((a, b) => b[0] - a[0]), ver = VER[naam]; let g = 0;
    for (const [w, x, z, i] of kan) { if (g >= groepen) break; if (midden.some(m => Math.hypot(m[0] - x, m[1] - z) < (m[2] === nr ? ver * (.5 + h2(i, 1220)) : 7))) continue; let n = 0; const wil = Math.max(1, Math.round(aantal * (.45 + 1.1 * h2(i, 1221)))), rek = 1 + 1.2 * h2(i, 1222), draai = h2(i, 1223) * 3.14, eigen = [];
      for (let k = 0; k < wil * 4 && n < wil; k++) { const a = h2(i, 1230 + k) * 6.283, d = k ? .15 + Math.min(straal * 2.6, afstand(naam, h2(i, 1330 + k))) : 0, u = Math.cos(a) * d * rek, v = Math.sin(a) * d / Math.sqrt(rek), X = x + u * Math.cos(draai) - v * Math.sin(draai), Z = z + u * Math.sin(draai) + v * Math.cos(draai), q = plek(X, Z); if (past(q) < .06 || q.dek > .1 || (land.padAf && land.padAf(X, Z) < .35 + s.r * .6) || inKuil(X, Z, .3)) continue;
        if (eigen.some(e => Math.hypot(e[0] - X, e[1] - Z) < s.r * (.7 + .6 * h2(k, 1240)) * dichtOpeen(naam))) continue; let vol = false; buren(X, Z, (p, af) => { const t = S[p.s], h = t.h * p.sy; if (h > 3 ? af < .7 : h > .4 && af < (s.h < .6 ? t.r * p.sx * 1.05 + s.r + (k ? 0 : .7) : t.r * p.sx * .7 + s.r * .45)) vol = true; }); if (vol) { if (!k && s.h < .6) break; /* een laag groepje begint op een open plekje, anders zie je het niet */ continue; }
        /* gras en lage kussens die op dezelfde plek staan, wijken */ buren(X, Z, (p, af) => { const t = S[p.s]; if (p.g > 1 && t.h * p.sy <= .55 && af < s.r * .8 + .15) p.sx = p.sy = p.m = .001; });
        const m = (.9 + .2 * h2(i, 1530 + k)) * (naam === 'foetidus1' ? .78 : 1); /* nieskruid: volgroeid 50 tot 80 cm */ P.push({ s: s.nr, x: X, y: Gr(X, Z) - voet(s) * m, z: Z, d: h2(i, 1630 + k) * 6.283, sx: m, sy: m, l: .9 + .2 * h2(i, 1730 + k), g: 2, m, extra: true }); eigen.push([X, Z]); if (s.h < .6 || naam === 'acanthus1') GRASVRIJ.push([X, Z]); n++; }
      if (n) { midden.push([x, z, nr]); g++; } } }); zetGrasvrij(land.wei);
  /* klimplanten liggen over een struik die er al staat (p.gast): enkele buren samen, want de zaden komen niet ver */
  Object.entries(KLIMMERS).forEach(([naam, [n, draagt, past, max = 3.4]], nr) => { const s = S[ix[naam]]; if (!s) return; const kan = []; for (let i = 0; i < nul; i++) { const p = P[i], t = S[p.s], h = t.h * p.sy; if (p.gast || !draagt.test(t.naam) || h < .9 || h > max || p.klim || kamp(p.x, p.z) < 26) continue; const q = plek(p.x, p.z); if (q.st > .6 || q.dek > .3) continue; const w = past(q) * (.4 + .6 * h2(Math.floor(p.x / 14), Math.floor(p.z / 14) + 1250 + nr)) * (.8 + .2 * h2(i, 1251 + nr)) * (1 - .5 * glad(70, 220, kamp(p.x, p.z))); if (w > .3) kan.push([w, p]); }
    kan.sort((a, b) => b[0] - a[0]); const her = []; let g = 0; for (const [, p] of kan) { if (g >= n) break; const b = her.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 20).length; if (b > 1) continue; p.klim = true; her.push(p); P.push({ s: s.nr, x: p.x, y: p.y, z: p.z, d: p.d, sx: p.sx, sy: p.sy, l: .92 + .16 * h2(g, 1255 + nr), g: 2, m: p.m, extra: true, gast: p }); g++; } });
  return P.length - nul; }
/* na karakter.js, als de struik haar uiteindelijke maat en helling heeft */
export const legKlimmers = (P, S) => { for (const p of P) if (p.gast) { const q = p.gast; Object.assign(p, { sx: q.sx, sy: q.sy, y: q.y, hel: q.hel, oud: 6 }); if (q.weg || q.sx < .02) p.sx = p.sy = p.m = .001; } };

/* een nieuwe plant groeit niet door een rotsblok heen */
export function uitSteen(P, rotsen) { const e = rotsen.instanceMatrix.array, L = P.filter(p => p.extra && !p.gast && p.m > .01); for (let i = 0; i < rotsen.count; i++) { const o = i * 16, x = e[o + 12], z = e[o + 14], s = Math.max(Math.hypot(e[o], e[o + 1], e[o + 2]), Math.hypot(e[o + 8], e[o + 9], e[o + 10])); if (s > .18) for (const p of L) if (Math.abs(p.x - x) < s && Math.hypot(p.x - x, p.z - z) < s * .95 + .05) p.sx = p.sy = p.m = .001; } }
/* Naast een steile oever ligt een los getekende rotswand over de grond (wand.js): een plant die daaronder terechtkomt, valt weg */
export function uitWand(P, wand) { const R = new THREE.Raycaster(), D = new THREE.Vector3(0, -1, 0); wand.updateMatrixWorld(true); for (const p of P) if (p.extra && !p.gast && p.m > .01) { R.set(new THREE.Vector3(p.x, p.y + 5, p.z), D); if (R.intersectObject(wand, true).some(h => h.point.y > p.y + .1)) p.sx = p.sy = p.m = .001; } }
