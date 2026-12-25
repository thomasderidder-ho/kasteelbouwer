/* Planten uit de handgeschreven lijst van Thomas (scan van 25 december 2026) die in het wild passen bij de noordelijke en westelijke Middellandse Zee:
   daslook, acanthus, smalbladige lupine, lage smeerwortel (Symphytum bulbosum), gewone engelwortel en echte salie, en als proef twee klimplanten over struiken: scherpe bosrank en steekwinde.
   Zelfde werkwijze als extraplant.js, dat ook uitzoekt waar ze staan.

   Bronnen (geraadpleegd 25 december 2026):
   Kew POWO: Allium ursinum inheems op Corsica, in Italië en Spanje; Lupinus angustifolius inheems op Corsica; Salvia officinalis inheems in Spanje, Frankrijk en Italië; Acanthus mollis inheems op Sardinië en Sicilië, op Corsica ingevoerd.
   Euro+Med: Angelica sylvestris inheems op Corsica.
   Wikiwand, Ramson: blad tot 25 x 7 cm op een steel tot 20 cm, 6 tot 20 witte sterren, vochtig loofbos; Wytham Woods (Oxford): blad vanaf late winter, bloei april en mei, halfweg de zomer verdwenen, dicht tapijt; AGRIS, Oborny e.a. 2011: zaad valt vlak bij de moeder, vlekken van klonen door elkaar.
   Wikiwand, Acanthus mollis: blad tot 50 x 30 cm, bloemstengel tot 2 m, wit en purper; The Ferns: open bos, steenhellingen, bladerpol 60 cm, breidt uit met uitlopers.
   First Nature, Lupinus angustifolius: zure zandgrond, bloei vanaf eind februari. Info Flora en Wikipedia, Symphytum bulbosum: 15 tot 50 cm, bleekgeel, maart en april.
   Trees and Shrubs Online, Clematis flammula: wirwar bovenaan, witte geurende pluimen, augustus tot oktober, gepluimde vruchtjes; Wikipedia, Smilax aspera: wintergroen, hartvormig stekelig blad, 1 tot 4 m, rode bessen in de herfst die zwart worden, bos en struikgewas.
   De zomerrust van acanthus, de maten van engelwortel en salie en alle kleuren en aantallen zijn algemene kennis of een keuze op het oog. Daslook lijkt op giftige planten (herfsttijloos, aronskelk). */
import { h2, klem, glad } from './land.js';
import { V, G, tel, jaar, blad, plat, hang } from './kruidkaart.js';
const mix = (a, b, t) => a.clone().lerp(b, t), op = (c, s, y = .8) => V(c * .5, y, s * .5).normalize(), vlak = (a, b, c, d, x) => glad(a, b, x) * (1 - glad(c, d, x));
export const LIJSTBLOEIT = { daslook1: [2, 3, 5, 6], acanthus1: [2, 3, 4, 5], lupine1: [2, 3], smeerwortel1: [2], engelwortel1: [0, 2, 3, 5, 7], salie1: [2, 3, 4] };

/* de buitenkant van een struikvorm, per richting vanuit haar midden: zo ligt een klimplant op het blad van de struik en niet als een kap eromheen. s = vorm uit planten.js (t = blad of hout per hoek) */
const huid = s => { const p = s.geo.attributes.position, A = 28, E = 12, L = new Float32Array(A * E), M = V(0, s.h * .42, 0), v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { if (!s.t[i]) continue; v.fromBufferAttribute(p, i).sub(M); const l = v.length(), a = Math.floor((Math.atan2(v.z, v.x) / 6.28319 + 1) * A) % A, e = Math.min(E - 1, Math.floor(Math.acos(klem(v.y / l, -1, 1)) / Math.PI * E)); L[e * A + a] = Math.max(L[e * A + a], l); }
  const lees = (a, e) => { let som = 0, n = 0; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const l = L[klem(Math.round(e) + j, 0, E - 1) * A + ((Math.round(a) + k) % A + A) % A], w = (2 - Math.abs(k)) * (2 - Math.abs(j)); if (l) { som += l * w; n += w; } } return n ? som / n : 0; };
  /* a = richting, t = 0 top tot 1 onderaan opzij, r = hoe ver van de huid */ return (a, t, r = 1) => { const e = klem(t, 0, 1.25) * 1.9, l = (lees((a / 6.28319 + 2) * A - .5, e / Math.PI * E - .5) || s.r * .7) * r; return V(Math.cos(a) * Math.sin(e) * l, Math.max(.02, M.y + Math.cos(e) * l), Math.sin(a) * Math.sin(e) * l); }; };
export const lijstplanten = (maak, vorm) => {
  /* daslook: per plant een plukje van enkele bollen, elk met twee of drie brede, overhangende bladeren op een steel; daarboven op een kale stengel een los, wit bolscherm. Late winter: opgerold jong blad; Grastijd: vol blad en bloem; Oogsttijd: geel en ineengezakt; daarna niets meer boven de grond */
  maak('daslook1', [
    jaar(null, null, [104, 142, 70, .62], [100, 138, 62, 1], null, null),
    jaar(null, null, [38, 84, 32, .62, 48, 96, 36], [36, 78, 28, 1, 46, 92, 32], null, null),
    jaar(null, null, null, [122, 154, 78, 1], null, null),
    jaar(null, null, null, [240, 243, 230, 1], null, null),
    jaar(null, null, null, null, [206, 190, 112, 1, 98, 80, 54], null),
    jaar(null, null, null, null, [172, 152, 104, 1], null),
    jaar(null, null, null, [122, 154, 78, 1], [164, 144, 94, 1], null)], b => { const N = tel(13, 8);
    for (let k = 0; k < N; k++) { b.tak = 1 + k % 11; const a0 = k * G + h2(k, 2001), r = .21 * Math.sqrt(k / N), X = Math.cos(a0) * r, Z = Math.sin(a0) * r; for (let j = 0; j < 3; j++) { const a = a0 + j * 2.2 + .6 * h2(k * 3 + j, 2002), c = Math.cos(a), s = Math.sin(a), ps = .075 + .055 * h2(k * 3 + j, 2003), P = V(X + c * ps * .32, ps, Z + s * ps * .32); b.stengel(V(X, -.02, Z), P, .0036, .003, 0); blad(b, 'dasblad', P, a, .26 * (.75 + .45 * h2(k * 5 + j, 2004)), tel(.05, .06), 1.38 - .3 * h2(k + j, 2005), -.35 - 1.05 * h2(k * 7 + j, 2006), tel(5, 3), 1, .8 + .34 * h2(k * 11 + j, 2007), .52); }
      if (k % 4 === 3) continue; const H = .3 + .07 * h2(k, 2008), E = V(X * 1.4 + .03 * Math.cos(a0), H, Z * 1.4 + .03 * Math.sin(a0)); const staat = k % 3 === 1; b.lijn([V(X, 0, Z), mix(V(X, 0, Z), E, .5), E], .0032, .0024, staat ? 6 : 2); const d = V(Math.cos(a0) * .35, 1, Math.sin(a0) * .35).normalize(); b.kom('dasbloem', E.clone().addScaledVector(d, .028), d, .041 + .009 * h2(k, 2009), -.03, V(0, 1, 0), 3, .94 + .14 * h2(k, 2010), tel(7, 5)); if (staat) for (let i = 0; i < 5; i++) { const w = i * G, Q = E.clone().add(V(Math.cos(w) * .026, .016 + .012 * h2(i + k, 2011), Math.sin(w) * .026)); b.stengel(E, Q, .0009, .0007, 6); b.schijf('dopster', Q, V(Math.cos(w) * .6, .8, Math.sin(w) * .6).normalize(), .0105, V(0, 1, 0), 5, .9 + .2 * h2(i, 2012), i); } }
    plat(b, 'rotblad', tel(9, 5), .2, .17, .036, 4, 2013); });

  /* acanthus: grote rozet van glanzend, diep gelobd blad dat in een boog overhangt; daaruit hoge, dichte aren met paarse kappen en witte lippen. Komt op met de herfstregen, verdort in de droge tijd; de aren blijven bruin staan */
  maak('acanthus1', [
    jaar([92, 120, 60, .62], [80, 102, 54, .95], [82, 108, 54, 1], [86, 112, 54, 1], [104, 116, 58, .95], null),
    jaar([34, 66, 28, .62, 48, 84, 34], [25, 52, 27, .95], [28, 58, 27, 1, 40, 76, 31], [28, 58, 26, 1, 36, 68, 28], [44, 68, 30, .95, 92, 94, 44], null),
    jaar([116, 92, 64, .94], null, null, [122, 132, 78, 1], [130, 116, 74, 1], [122, 94, 66, 1]),
    jaar([96, 72, 56, .94], null, null, [134, 96, 122, 1, 116, 122, 82], [122, 80, 92, 1, 128, 98, 76], [110, 80, 64, 1]),
    jaar(null, null, null, [238, 230, 226, 1], null, null),
    jaar([126, 92, 62, .94, 96, 70, 50], null, null, null, [168, 142, 104, 1, 142, 108, 92], [176, 140, 96, 1, 128, 94, 64]),
    jaar([82, 62, 46, 1], null, null, null, [168, 146, 78, 1, 116, 86, 56], [128, 94, 60, 1, 86, 64, 46])], b => { const N = tel(26, 15);
    for (let k = 0; k < N; k++) { b.tak = 1 + k % 11; const a = k * G + .4 * h2(k, 2021), q = k / N, c = Math.cos(a), s = Math.sin(a), l = .5 * (.78 + .36 * h2(k, 2022)) * (1 - .25 * (1 - q)), e = 1.3 - .75 * q, ps = .18 + .1 * h2(k, 2023), O = V(c * .05, 0, s * .05), P = O.clone().add(V(c * Math.cos(e) * ps, Math.sin(e) * ps, s * Math.cos(e) * ps)); b.lijn([O, P], .008, .006, 0); blad(b, 'acanblad', P, a, l, l * .34, e - .1, -.5 - .35 * h2(k, 2024), tel(6, 3), 1, .78 + .36 * h2(k, 2025), .95); }
    for (let k = 0; k < tel(3, 2); k++) { b.tak = 13 + k * 3; const a = k * G + .9, c = Math.cos(a), s = Math.sin(a), H = 1.2 * (.84 + .26 * h2(k, 2026)), as = t => V(c * (.04 + .12 * t), H * t, s * (.04 + .12 * t)); b.lijn([0, .4, 1].map(as), .0105, .006, 2, tel(5, 4)); const M = tel(14, 9); for (let i = 0; i < M; i++) for (let z = 0; z < tel(3, 2); z++) { const t = .36 + .62 * i / M, w = z * (6.2832 / tel(3, 2)) + i * .62 + k, m = (1 - .45 * Math.max(0, t - .7) / .3) * (.9 + .2 * h2(i * 5 + z, 2027)), A = as(t).add(V(Math.cos(w) * .008, 0, Math.sin(w) * .008)); blad(b, 'acankap', A, w, .062 * m, .03 * m, .85, -.35, 2, 3, .84 + .3 * h2(i * 7 + z, 2028), .8); if (t < .9) blad(b, 'acanlip', A, w, .055 * m, .024 * m, .1, -1.0, 2, 4, .92 + .16 * h2(i * 3 + z, 2029), .85); } b.knop(as(1), .014, .03, 3); for (let i = 1; i < M; i += 2) { const t = .36 + .62 * i / M, w = i * 1.9 + k, u = V(Math.cos(w), .5, Math.sin(w)); b.knop(as(t).addScaledVector(u, .021), .0095, .016, 5); for (const z of tel([0, 2.1, 4.2], [0, 3.1])) blad(b, 'acankap', as(t + .01 * z), w + z, .056 * (1.25 - .5 * t), .025 * (1.25 - .5 * t), 1.3, 1.0, 1, 5, .74 + .5 * h2(i * 3 + z, 2031), .85); } } plat(b, 'acanblad', tel(8, 5), .16, .4, .13, 6, 2030); });

  /* smalbladige lupine, eenjarig: rechte, vertakte stengels vol losse handjes van heel smal blad, met blauwe trossen; in de Oogsttijd droge, behaarde peulen */
  maak('lupine1', [
    jaar(null, [92, 124, 70, .28], [88, 120, 68, .8], [92, 122, 68, 1], [156, 132, 84, 1], null),
    jaar(null, [70, 106, 56, .28], [60, 98, 50, .8], [62, 98, 48, 1], null, null),
    jaar(null, null, [58, 84, 186, .8, 92, 116, 204], [60, 84, 182, 1, 96, 118, 200], null, null),
    jaar(null, null, null, [112, 136, 78, 1], [142, 108, 72, 1], null),
    jaar(null, null, null, null, [168, 146, 98, 1, 136, 110, 76], null)], b => { const N = tel(6, 4);
    for (let k = 0; k < N; k++) { b.tak = k ? 1 + k * 2 : 0; const a = k * G + .5 * h2(k, 2041), c = Math.cos(a), s = Math.sin(a), H = (.48 - .1 * (k / N)) * (.85 + .3 * h2(k, 2042)), R = k ? .13 + .06 * h2(k, 2043) : .02, as = t => V(c * R * t ** .8, H * t, s * R * t ** .8); b.lijn([0, .5, 1].map(as), .0042, .0024, 0); const n = tel(15, 9);
      for (let i = 0; i < n; i++) { const t = .12 + .72 * i / n, w = a + i * G, l = .05 * (1.1 - .4 * t), e = .65, P = as(t).add(V(Math.cos(w) * l, l * e, Math.sin(w) * l)); b.stengel(as(t), P, .0011, .0009, 0); b.kom('lupblad', P, V(Math.cos(w) * .5, .9, Math.sin(w) * .5).normalize(), tel(.036, .044) * (.85 + .35 * h2(k * 19 + i, 2044)), .009, op(Math.cos(w), Math.sin(w), 1), 1, .78 + .4 * h2(k * 23 + i, 2045), tel(5, 4)); }
      const M = tel(14, 9); for (let i = 0; i < M; i++) { const t = .84 + .34 * i / M, w = i * 2.1 + k, A = as(Math.min(1, t)).add(V(0, Math.max(0, t - 1) * H, 0)), m = 1 - .5 * i / M; blad(b, 'lupbloem', A, w, .037 * m, .0205 * m, .62, .3, 1, 2, .84 + .3 * h2(k * 7 + i, 2046), .9); if (i < 6) blad(b, 'riem', A, w + .6, .05, .0085, .9, .5, 1, 3, 1, .8); } b.stengel(as(1), as(1).add(V(0, .2 * H, 0)), .0022, .001, 0); for (let i = 0; i < tel(5, 3); i++) hang(b, as(.2 + .14 * i), a + i * G, .045, .013, 4, .9 + .2 * h2(k + i, 2047)); } plat(b, 'dorblad', tel(6, 3), .2, .05, .015, 4, 2048); });

  /* smeerwortel (Symphytum bulbosum): lage, onvertakte stengels met breed, ruw blad en aan de top een gekruld trosje hangende, bleekgele klokken; dichte vlek uit kruipende wortelstokken */
  maak('smeerwortel1', [
    jaar(null, [92, 118, 62, .3], [96, 128, 60, .95], [100, 130, 62, 1], null, null),
    jaar(null, [58, 94, 36, .3], [46, 82, 30, .95, 56, 96, 35], [42, 76, 27, 1], null, null),
    jaar(null, null, [226, 220, 152, .95], [224, 214, 150, 1], null, null),
    jaar(null, null, null, null, [176, 158, 88, 1, 84, 68, 48], null)], b => { const N = tel(13, 8);
    for (let k = 0; k < N; k++) { b.tak = 1 + k % 11; const a = k * G + .6 * h2(k, 2061), q = Math.sqrt(k / N), c = Math.cos(a), s = Math.sin(a), H = .27 * (.8 + .4 * h2(k, 2062)), X = c * .22 * q, Z = s * .22 * q, as = t => V(X + c * .05 * t * t, H * t, Z + s * .05 * t * t); b.lijn([0, .5, 1].map(as), .0038, .0026, 0); for (let i = 0; i < tel(6, 4); i++) { const t = .08 + .16 * i, w = a + i * G, l = (.17 - .012 * i) * (.85 + .3 * h2(k * 7 + i, 2063)); blad(b, 'alantblad', as(Math.min(1, t)), w, l, l * .25, .8, -.45, tel(3, 2), 1, .8 + .34 * h2(k * 9 + i, 2064), .62); }
      if (k % 3 === 2) continue; const n = tel(6, 4), A = as(1); for (const z of [-1, 1]) { const w = a + z * .9, X = Math.cos(w), Z = Math.sin(w), boog = u => A.clone().add(V(X * .055 * Math.sin(u * 2.2), .034 * Math.sin(u * 2.9) - .012 * u, Z * .055 * Math.sin(u * 2.2))); b.lijn([0, .35, .7, 1].map(boog), .0018, .0012, 0); for (let i = z > 0 ? 0 : 1; i < n; i += 2) { const u = .3 + .7 * i / n; b.twijg('smeerklok', boog(u), V(X * .3, -1, Z * .3).normalize(), .034 * (1.1 - .35 * u), .0125 * (1.1 - .35 * u), op(c, s), 2, .88 + .24 * h2(k * 5 + i, 2065), tel(2, 2), i); } } }
    plat(b, 'rotblad', tel(9, 5), .24, .15, .042, 3, 2066); for (let k = 0; k < 4; k++) { b.tak = 1 + k; const a = k * G + 1, X = Math.cos(a), Z = Math.sin(a); b.lijn([V(X * .06, 0, Z * .06), V(X * .12, .035, Z * .12), V(X * .3, .016, Z * .3)], .0034, .0022, 3); } });

  /* gewone engelwortel: holle, vaak paars aangelopen stengel met grote, in delen gesplitste bladeren en bolle, witte schermen aan het water. Bloeit pas na enkele jaren; het bruine geraamte blijft de winter staan */
  maak('engelwortel1', [
    jaar([126, 96, 66, .97], [108, 82, 62, .92], null, [114, 116, 72, .5], [122, 104, 78, 1], [128, 106, 74, 1]),
    jaar(null, null, [70, 116, 42, .4], [46, 90, 32, 1], [44, 84, 32, 1], [82, 100, 42, 1, 138, 126, 62]),
    jaar([118, 90, 62, .97], [100, 78, 60, .92], null, null, [112, 136, 76, 1], [116, 124, 72, 1]),
    jaar(null, null, null, null, [234, 236, 222, 1], null),
    jaar(null, null, [98, 136, 62, .4], [96, 132, 58, 1], [96, 126, 56, 1], [120, 120, 62, 1]),
    jaar([176, 146, 98, .97], [140, 112, 82, .92], null, null, null, [176, 168, 108, 1, 170, 140, 92]),
    jaar([140, 116, 74, 1, 110, 84, 58], null, null, null, null, null),
    jaar([142, 108, 72, .97], [112, 86, 64, .92], null, null, null, null)], b => { const deelblad = (P, a, e, l, t) => { const c = Math.cos(a), s = Math.sin(a), d = V(c * Math.cos(e), Math.sin(e), s * Math.cos(e)), as = u => P.clone().addScaledVector(d, l * u).add(V(0, -l * .3 * u * u, 0)); b.lijn([0, .5, 1].map(as), .0052, .0024, 4); blad(b, 'engelblad', as(.92), a, l * .5, l * .27, e - .55, e - 1.1, 2, 1, t, .95); for (const u of [.42, .7]) for (const k of [-1, 1]) blad(b, 'engelblad', as(u), a + k * 1.05, l * (.62 - .3 * u) * 1.15, l * .22 * (1.3 - .5 * u), e - .5, e - 1.15, 2, 1, t * (.9 + .2 * h2(u * 99 + k, 2081)), .95); };
    for (let k = 0; k < tel(9, 6); k++) { b.tak = 1 + k; deelblad(V(0, .01, 0), k * G + .3, 1.15 - .08 * k, .56 * (.85 + .3 * h2(k, 2082)), .84 + .3 * h2(k, 2083)); }
    b.tak = 12; const H = 1.28, as = t => V(.05 * Math.sin(t * 2.2), H * t, .03 * Math.sin(t * 3)); b.lijn([0, .3, .6, 1].map(as), .0145, .008, 0, tel(6, 5)); for (let i = 0; i < 4; i++) deelblad(as(.2 + .16 * i), i * 2.4 + 1, .6, .42 - .07 * i, .95); const scherm = (E, d, R) => { const m = tel(9, 6), x = V(d.z, .01, -d.x).cross(d).normalize(), y = d.clone().cross(x), F = E.clone().addScaledVector(d, R * .72); for (let i = 0; i < m; i++) { const w = i / m * 6.283; b.stengel(E, F.clone().addScaledVector(x, Math.cos(w) * R * .72).addScaledVector(y, Math.sin(w) * R * .72).addScaledVector(d, -R * .12), .0022, .0014, 2); } b.kom('engelscherm', F.clone().addScaledVector(d, R * .1), d, R, -R * .6, V(d.x * .4, 1, d.z * .4).normalize(), 3, 1, tel(8, 6)); b.kom('zaadscherm', F.clone().addScaledVector(d, R * .02), d, R * 1.12, -R * .45, V(d.x * .4, 1, d.z * .4).normalize(), 5, 1, tel(8, 6)); }; for (let i = 0; i < 3; i++) for (const z of [0, 2]) hang(b, as(.24 + .2 * i), i * 2.4 + 1 + z, .2 - .03 * i, .045, 7); scherm(as(1), V(.05, 1, .05).normalize(), .1);
    for (let i = 0; i < tel(6, 4); i++) { b.tak = 13 + i * 2; const t = .5 + .08 * i, w = i * 2.4 + 1, l = .4 - .05 * i, A = as(t), E = A.clone().add(V(Math.cos(w) * l * .5, l * .82, Math.sin(w) * l * .5)); b.lijn([A, mix(A, E, .5).add(V(Math.cos(w) * .03, -.015, Math.sin(w) * .03)), E], .0065, .0045, 0, 4); scherm(E, V(Math.cos(w) * .3, 1, Math.sin(w) * .3).normalize(), .078 + .012 * h2(i, 2084)); } plat(b, 'engelblad', tel(7, 4), .3, .3, .11, 6, 2085); });

  /* echte salie: lage halfstruik met houtige, liggende voet en grijsviltig, langwerpig blad; in de Grastijd lila aren erboven */
  maak('salie1', [
    jaar(...Array(6).fill([112, 94, 74, 1])),
    jaar([124, 134, 106, 1], [116, 124, 106, 1, 128, 112, 116], [128, 142, 108, 1, 146, 160, 116], [134, 150, 110, 1, 150, 164, 120], [138, 146, 114, 1], [144, 142, 116, 1, 158, 144, 112]),
    jaar([128, 104, 78, .92], null, null, [118, 112, 102, 1], [124, 104, 92, 1], [128, 102, 78, .95]),
    jaar([124, 96, 80, .92], null, null, [122, 102, 180, 1, 130, 110, 186], null, null),
    jaar([140, 108, 82, .92], null, null, null, [150, 116, 104, 1, 148, 126, 92], [156, 122, 88, .95])], b => { const N = tel(20, 12);
    for (let k = 0; k < N; k++) { b.tak = k % 12; const a = k * G + .5 * h2(k, 2101), q = Math.sqrt((k + .3) / N), c = Math.cos(a), s = Math.sin(a), H = .34 * (1 - .4 * q * q) * (.82 + .34 * h2(k, 2102)), R = .33 * q, as = t => V(c * R * Math.sin(Math.min(1, t * 1.2) * 1.4), H * t, s * R * Math.sin(Math.min(1, t * 1.2) * 1.4)); b.lijn([0, .5, 1].map(as), .0048, .0024, 0); const n = tel(6, 4); for (let i = 0; i < n; i++) for (const z of [0, 1]) { const t = .45 + .55 * i / (n - 1), w = a + i * 1.571 + z * 3.1416, l = .088 * (1.15 - .45 * (i / n)) * (.85 + .3 * h2(k * 9 + i * 2 + z, 2103)) * tel(1, 1.2); blad(b, 'salieblad', as(t), w, l, l * .26, 1.0 + .25 * t, .15, 2, 1, .8 + .34 * h2(k * 11 + i * 2 + z, 2104), .4); }
      if (k % 5 > 1 || q > .95) continue; b.tak = 12 + k % 12; const A = as(1), E = A.clone().add(V(c * .04, .2 + .06 * h2(k, 2105), s * .04)); b.stengel(A, E, .0022, .0015, 2); const M = tel(5, 4); for (let i = 0; i < M; i++) { const Q = mix(A, E, .3 + .16 * i), m = 1.12 - .13 * i; for (let z = 0; z < tel(5, 3); z++) blad(b, 'lupbloem', Q, z * (6.2832 / tel(5, 3)) + i * .6 + k, .034 * m, .015 * m, .3, -.35, 1, 3, .86 + .28 * h2(k * 7 + i * 5 + z, 2106), .9); for (let z = 0; z < tel(5, 3); z++) blad(b, 'kelkdor', Q, z * (6.2832 / tel(5, 3)) + i * .6 + k, .021 * m, .0085 * m, .5, .1, 1, 4, .8 + .36 * h2(k * 3 + i * 7 + z, 2107), .9); } } });

  /* klimplanten als doek over een struik: de vorm wordt één keer op de huid van één struiksoort gelegd en deelt daarna plaats, maat en helling met de struik eronder (p.gast) */
  let schil = null, hart = .5; const op_ = naam => { const s = vorm(naam); schil = huid(s); hart = s.h * .35; }, uit = P => V(P.x, (P.y - hart) * 1.2, P.z).normalize();
  const ranken = (b, deel, n, f) => { for (let k = 0; k < n; k++) { const a0 = (k / n - .5) * 3 + .4 * h2(k, 2121), top = .02 + .25 * h2(k, 2122), pt = []; for (let i = 0; i <= 6; i++) { const u = i / 6; pt.push(schil(a0 + .5 * Math.sin(u * 4 + k) * (.4 + u), 1.1 - (1.1 - top) * u, .92 + .1 * h2(k * 7 + i, 2123))); } b.lijn(pt, .0055, .0025, deel); f(pt, k); } };
  /* scherpe bosrank: ijl blad, in de Droge tijd een wolk witte sterretjes, in de Zaaitijd zilverig pluis; in de winter blijven enkel de ranken en wat pluis */
  maak('bosrank1', [
    jaar(...Array(6).fill([84, 70, 56, 1])),
    jaar([98, 102, 46, 1, 140, 118, 58], null, [92, 128, 50, .7], [66, 110, 40, 1, 84, 128, 48], [58, 98, 38, 1], [60, 92, 40, 1]),
    jaar(null, null, null, null, [226, 230, 204, 1], [240, 238, 222, 1]),
    jaar([206, 196, 176, 1], [176, 168, 154, 1], null, null, null, null)], b => { op_('mastiek2'); ranken(b, 0, tel(9, 6), () => {}); const N = tel(120, 60); for (let i = 0; i < N; i++) { const a = (h2(i, 2131) - .5) * 3.7, t = h2(i, 2132) ** 1.4 * .9 * (1 - .28 * Math.abs(a) / 1.85) + .05 * Math.sin(a * 5), P = schil(a, t, .93 + .12 * h2(i, 2133)), n = uit(P), d = V(-Math.sin(a) * (h2(i, 2134) - .5) * 2, .35 - 1.1 * t, Math.cos(a) * (h2(i, 2134) - .5) * 2).addScaledVector(n, .5).normalize(), z = d.clone().cross(n).normalize(), l = .15 * (.8 + .5 * h2(i, 2135)); b.tak = 1 + i % 11; b.strook('clemblad', [P, P.clone().addScaledVector(d, l)], [z.multiplyScalar(l * .5)], n, 1, .74 + .42 * h2(i, 2136)); }
    const B = tel(95, 50); for (let i = 0; i < B; i++) { const a = (h2(i, 2141) - .5) * 3.4, t = h2(i, 2142) ** 1.8 * .75, P = schil(a, t, 1.0 + .1 * h2(i, 2143)), n = uit(P).add(V((h2(i, 2144) - .5) * .6, .3, (h2(i, 2145) - .5) * .6)).normalize(), r = .062 * (.75 + .6 * h2(i, 2146)); b.schijf('clembloem', P, n, r, n, 2, .86 + .26 * h2(i, 2147), i); if (i % 2) b.schijf('clempluis', P, n, r * .95, n, 3, .8 + .4 * h2(i, 2148), i); } });
  /* steekwinde: wintergroen, glanzend hartvormig blad aan zigzaggende ranken; bleke bloempjes in de Zaaitijd, rode bessen in dezelfde tijd en in de winter, daarna zwart */
  maak('steekwinde1', [
    jaar(...Array(6).fill([62, 78, 44, 1])),
    jaar([44, 78, 32, 1, 62, 96, 38], [40, 68, 32, 1, 74, 78, 40], [48, 84, 32, 1, 92, 130, 46], [54, 96, 34, 1, 88, 130, 44], [46, 82, 32, 1], [52, 78, 34, 1, 82, 92, 42]),
    jaar([168, 34, 26, 1], [150, 28, 24, 1, 44, 28, 32], [52, 34, 36, 1], null, null, [122, 132, 58, 1])], b => { op_('mastiek2'); const plek = []; ranken(b, 0, tel(11, 7), (pt, k) => { for (let i = 0; i < pt.length - 1; i++) for (let j = 0; j < tel(3, 2); j++) plek.push([mix(pt[i], pt[i + 1], (j + .5) / tel(3, 2)), k * 31 + i * 5 + j]); }); const N = plek.length; for (let i = 0; i < N; i++) { const [P, m] = plek[i], n = uit(P); for (let j = 0; j < 2; j++) { const w = (h2(m, 2151 + j) - .5) * 3.4 + (j ? 1.3 : -1.3), zij = V(-n.z, 0, n.x).normalize(), d = V(0, -.7, 0).addScaledVector(zij, Math.sin(w)).addScaledVector(n, .55).normalize(), l = .09 * (.7 + .6 * h2(m, 2153 + j)), z = d.clone().cross(n).normalize(), A = P.clone().addScaledVector(n, .022 - .06 * h2(m, 2159 + j)).addScaledVector(zij, .05 * (j ? 1 : -1)); b.tak = 1 + m % 11; if (j && m % 4) continue; if (!j && m % 3 === 0) { const K = P.clone().addScaledVector(n, .05); b.lijn([P, K, K.clone().addScaledVector(zij, .05).add(V(0, .05, 0)), K.clone().addScaledVector(zij, .085).add(V(0, .02, 0)), K.clone().addScaledVector(zij, .06).add(V(0, .0, 0))], .0016, .0009, 1, 3); } b.strook('smilblad', [A, A.clone().addScaledVector(d, l * .55).addScaledVector(n, .008), A.clone().addScaledVector(d, l).addScaledVector(n, -.008)], [z.multiplyScalar(l * .42)], n, 1, .74 + .42 * h2(m, 2155 + j)); } if (h2(m, 2157) < .3) { const Q = P.clone().addScaledVector(n, .005).add(V(0, -.05, 0)); b.stengel(P, Q, .0016, .0012, 0); b.kom('smilbes', Q, n, .042, -.03, n, 2, .9 + .2 * h2(m, 2158), 5); } } });
};

/* Zelfde opbouw als REGEL in extraplant.js: groepjes, planten per groepje, straal, hoe goed een plek past, klimaat; ver = minste afstand tussen twee groepjes van dezelfde soort */
export const LIJSTREGEL = {
  daslook1: [7, 46, 2.6, q => vlak(2.6, 4.5, 200, 300, q.h) * glad(.22, .5, q.k) * glad(.3, .5, q.v) * vlak(-1, 0, .4, .62, q.st) * glad(1.2, 2.4, q.w), 'ma'],
  acanthus1: [7, 5, 2, q => vlak(2.5, 5, 150, 250, q.h) * vlak(.02, .18, .7, .95, q.k) * vlak(.14, .28, .72, .9, q.v) * vlak(-1, 0, .36, .6, q.st) * glad(2.5, 5, q.w), 'm'],
  lupine1: [7, 22, 2.4, q => (q.kalk > .45 ? 0 : 1) * vlak(3, 6, 200, 300, q.h) * (1 - glad(.08, .3, q.k)) * vlak(.02, .12, .4, .6, q.v) * vlak(-1, 0, .3, .5, q.st), 'm'],
  smeerwortel1: [6, 16, 1.7, q => vlak(2.4, 4, 160, 260, q.h) * vlak(.08, .3, .95, 1.05, q.k) * glad(.3, .5, q.v) * vlak(-1, 0, .34, .55, q.st) * glad(1, 2, q.w), 'm'],
  engelwortel1: [6, 4, 2, q => vlak(1.8, 3, 200, 300, q.h) * (1 - glad(.4, .85, q.k)) * vlak(.8, 1.5, 4, 8, q.w) * vlak(-1, 0, .34, .6, q.st), 'ma'],
  salie1: [6, 7, 2, q => (q.kalk < .7 ? 0 : 1) * vlak(5, 10, 250, 350, q.h) * (1 - glad(.06, .28, q.k)) * vlak(-1, 0, .3, .5, q.v) * vlak(.03, .12, .55, .75, q.st), 'm'] };
export const LIJSTVER = { daslook1: 22, acanthus1: 34, lupine1: 30, smeerwortel1: 24, engelwortel1: 26, salie1: 30 };
/* klimplanten: aantal struiken, op welke struiken, en hoeveel licht en vocht ze willen (k = boomkroon, v = vocht) */
export const KLIMMERS = {
  bosrank1: [14, /^mastiek2$/, q => .45 + .55 * (1 - glad(.2, .6, q.k)) * vlak(-1, 0, .5, .75, q.v)],
  steekwinde1: [16, /^mastiek2$/, q => .25 + .75 * vlak(.05, .3, .9, 1.05, q.k)] };
