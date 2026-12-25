/* Kruiden op naam herkenbaar: adelaarsvaren, kuiflavendel, strobloem, Corsicaans nieskruid, zeeajuin. Per soort eerst de bouw (hoe ze groeit), dan blad, bloem en zaad, en een kleur per onderdeel en per seizoen.
   Vergeleken met veldfoto's van dezelfde soort (iNaturalist Open Data, enkel om te vergelijken; er zit geen foto in het spel). Aantallen bladeren en bloemen zijn een vereenvoudiging, maten bij benadering.
   Kleuren volgen het bestaande palet: gedempt, met per seizoen hoogstens enkele soorten die eruit springen. */
import { h2 } from './land.js';
import { V, G, tel, jaar, maakKruid } from './kruidkaart.js';
const uit = (p, op = .8) => V(p.x, 0, p.z).normalize().add(V(0, op, 0)).normalize(), mix = (a, b, t) => a.clone().lerp(b, t);

/* geeft per naam een functie die de plant maakt: habitus.js roept ze op in de vaste volgorde, want de bewaarde plantenlijsten verwijzen naar het nummer van de soort */
export function kruidplanten(af) { const L = {}, maak = (naam, delen, bouw) => { L[naam] = () => maakKruid(af, naam, delen, bouw); };
  /* adelaarsvaren: elke veer komt apart uit de grond op een lange kale steel; daarop een groot driehoekig blad dat achterover buigt, met zijveren die onderaan het langst zijn. In de lente krullen die zich ontrollen, in de winter bruin en ingezakt */
  maak('varen1', [
    jaar([128, 100, 48, 1], [92, 60, 38, .42], [84, 60, 40, .2], [112, 128, 58, 1], [110, 118, 56, 1], [126, 116, 56, .95]),
    jaar([152, 124, 52, 1, 126, 74, 36], [112, 70, 40, .42, 92, 58, 36], [96, 68, 44, .2], [84, 120, 42, 1, 94, 128, 46], [80, 110, 42, 1, 88, 116, 46], [104, 120, 48, .95, 142, 112, 52]),
    jaar(null, null, [116, 134, 62, 1], null, null, null)], b => { const N = tel(10, 6), M = tel(13, 9);
    for (let k = 0; k < N; k++) { const a = k * G + .5 * h2(k, 341), q = .32 * Math.sqrt((k + .2) / N), h = .32 + .4 * h2(k, 342), L = .86 + .22 * h2(k, 343), c = Math.cos(a), s = Math.sin(a), pt = t => V(c * (q + .07 + L * .74 * t), h + L * (.62 * t - .52 * t * t), s * (q + .07 + L * .74 * t)), rug = t => pt(t + .02).sub(pt(t - .02)).normalize();
      b.lijn([V(c * q * .7, -.03, s * q * .7), V(c * (q + .01), h * .55, s * (q + .01)), pt(0)], .008, .006, 0); b.lijn([pt(0), pt(.33), pt(.66), pt(.95)], .0048, .0018, 0);
      for (let i = 0; i < M; i++) { const t = i / M * .92, o = pt(t), r = rug(t), l = L * .5 * (1 - t) ** .88 * (i ? 1 : .9) + .02, br = L * .55 / M * (1.15 - .5 * t); for (const z of [-1, 1]) { const zij = V(-s * z, 0, c * z), d = zij.multiplyScalar(.95).addScaledVector(r, .3 + .25 * t).normalize(), top = o.clone().addScaledVector(d, l).add(V(0, -l * (.3 - .16 * t + .16 * h2(i * 9 + k, 344)), 0)), m = mix(o, top, .5).add(V(0, l * .045, 0)), n = V(c * .15, 1, s * .15).addScaledVector(d, .25).normalize(); b.strook('varenveer', tel([o, m, top], [o, top]), [r.clone().multiplyScalar(br).add(V(0, z * br * .5 * (h2(i * 5 + k, 347) - .5), 0))], n, 1, .84 + .2 * h2(k, 345) + .16 * h2(i * 7 + k * 3 + z, 348), .54); } }
      const o = pt(.88), r = rug(.92); b.strook('varenveer', [o, o.clone().addScaledVector(r, L * .16)], [V(-s, 0, c).multiplyScalar(L * .045)], V(0, 1, 0), 1, 1.05, .54); }
    for (let k = 0; k < tel(6, 3); k++) { const a = k * G + 1, q = .34 * Math.sqrt((k + .3) / 6), h = .2 + .2 * h2(k, 346), c = Math.cos(a), s = Math.sin(a), n = tel(9, 6), L = [V(c * q, -.02, s * q), V(c * q, h * .5, s * q), V(c * q, h, s * q)]; for (let i = 1; i <= n; i++) { const w = i / n * 7.2, r = .036 * (1 - .8 * i / n), m = V(c * (q + .036), h, s * (q + .036)); L.push(m.add(V(-c * Math.cos(w) * r, Math.sin(w) * r, -s * Math.cos(w) * r))); } b.lijn(L, .0085, .004, 2, tel(4, 3)); } });

  /* kuiflavendel: grijze dwergstruik van veel rechte twijgen met smal blad; op elke twijg een korte steel, een donkerpaarse vierkante kolf en daarboven de lichtpaarse kuif */
  maak('lavendel1', [
    jaar([84, 72, 54, 1], [78, 68, 54, 1], [88, 78, 58, 1], [96, 88, 62, 1], [98, 88, 62, 1], [94, 80, 58, 1]),
    jaar([112, 116, 94, .92], [102, 108, 90, .88], [90, 104, 74, .95], [82, 98, 66, 1], [92, 100, 72, 1], [128, 124, 94, .92]),
    jaar([70, 56, 48, .94], [60, 50, 44, .9], [38, 16, 44, .96], [34, 13, 40, 1], [58, 36, 48, 1], [70, 54, 46, .94]),
    jaar(null, null, [124, 74, 146, .96], [130, 72, 152, 1], null, null)], b => { const N = tel(40, 20);
    for (let k = 0; k < N; k++) { const a = k * G, q = Math.sqrt((k + .5) / N), c = Math.cos(a), s = Math.sin(a), h = (.46 - .2 * q * q) * (.85 + .3 * h2(k, 501)), r = .33 * q, E = V(c * r, h, s * r), M = V(c * r * .62, h * .45, s * r * .62), d = E.clone().sub(M).normalize(), n = uit(E, .9); b.lijn([V(c * .03, -.02, s * .03), M, E], .006, .003, 0);
      for (const [t, l] of tel([[.12, .15], [.42, .16], [.72, .15], [.92, .12]], [[.2, .19], [.7, .19]])) { const o = mix(M, E, t), z = V(Math.cos(a * 3 + t * 9), 0, Math.sin(a * 3 + t * 9)); b.twijg('lavtak', o, d.clone().multiplyScalar(1.5).add(z.multiplyScalar(.55)), l, l * tel(.5, .65), n, 1, .74 + .34 * t, t > .6 ? 2 : 1, k); }
      const st = .02 + .05 * h2(k, 502), F = E.clone().addScaledVector(d, .07).add(V(0, st, 0)); b.stengel(E, F, .0026, .0022, 0); const as = V(c * .12 * q, 1, s * .12 * q).normalize(), l = .05 + .014 * h2(k, 503), top = F.clone().addScaledVector(as, l * .84); b.twijg('lavaar', F, as, l, l * .5, n, 2, 1, 2, k); b.twijg('lavkuif', top, as, l * 1.05, l * .72, V(0, 1, 0), 3, 1.1, 2, k + .5); } });

  /* strobloem: zilvergrijze, half bolle pol van dunne twijgen vol draadblaadjes; daarboven kale stelen met elk een vlak kussentje van gele hoofdjes, die bruin verdrogen en blijven staan */
  maak('immortelle1', [
    jaar([104, 94, 72, 1], [96, 86, 68, 1], [118, 118, 92, 1], [128, 132, 98, 1], [132, 130, 92, 1], [128, 116, 82, 1]),
    jaar([128, 134, 116, .92], [116, 124, 110, .86], [110, 122, 102, .94], [104, 118, 96, 1], [114, 122, 100, 1], [142, 140, 114, .94]),
    jaar([124, 96, 58, 1], [100, 80, 54, .96], null, [150, 154, 84, 1], [206, 164, 46, 1], [170, 126, 56, 1]),
    jaar([104, 94, 72, 1], [96, 86, 68, .96], null, [120, 126, 98, 1], [126, 126, 96, 1], [128, 116, 82, 1])], b => { const N = tel(46, 22);
    for (let k = 0; k < N; k++) { const a = k * G, q = Math.sqrt((k + .5) / N), c = Math.cos(a), s = Math.sin(a), h = (.3 - .14 * q * q) * (.85 + .3 * h2(k, 511)), r = .36 * q, E = V(c * r, h, s * r), M = V(c * r * .55, h * .4, s * r * .55), d = E.clone().sub(M).normalize(), n = uit(E, .9); b.lijn([V(c * .04, -.02, s * .04), M, E], .005, .0028, 0);
      for (const [t, l] of tel([[.05, .13], [.4, .14], [.75, .14], [.98, .11]], [[.02, .17], [.4, .17], [.8, .16]])) { const o = mix(M, E, t), z = V(Math.cos(a * 5 + t * 8), .1, Math.sin(a * 5 + t * 8)); b.twijg('strotak', o, d.clone().multiplyScalar(1.4).add(z.multiplyScalar(.6)), l, l * tel(.5, .8), n, 1, .74 + .34 * t, t > .6 ? 2 : 1, k); }
      const F = V(c * r * 1.28, h + .19 + .1 * h2(k, 512), s * r * 1.28), R = .03 + .016 * h2(k, 513), as = V(c * .3 * q, 1, s * .3 * q).normalize(); b.stengel(E, F, .0028, .002, 3); for (let i = 0; i < 3; i++) { const w = i * 2.1 + k; b.stengel(F, F.clone().add(V(Math.cos(w) * R * .6, R * .55, Math.sin(w) * R * .6)), .0016, .0014, 3, 3); }
      const P = F.clone().addScaledVector(as, R * .75); for (let i = 0; i < tel(4, 1); i++) { const w = i * 2.1 + k, z = tel(i < 3 ? 1 : 0, 0), M = P.clone().add(V(Math.cos(w) * R * .72 * z, (h2(k * 4 + i, 515) - .3) * R * .5, Math.sin(w) * R * .72 * z)), u = as.clone().add(V(Math.cos(w) * .35 * z, 0, Math.sin(w) * .35 * z)).normalize(); b.kom('strohoofd', M, u, R * tel(.6 + .2 * h2(k * 4 + i, 516), 1), -R * tel(.38, .45), V(0, .7, 0), 2, .84 + .34 * h2(k * 4 + i, 514), tel(4, 6)); } } });

  /* Corsicaans nieskruid: dikke bleke stengels uit één voet, stug grijsgroen blad van drie grote getande deelblaadjes, en in de winter en lente trossen appelgroene, knikkende schaaltjes boven het blad */
  maak('nieskruid1', [
    jaar([104, 104, 74, .96], [116, 118, 80, 1], [144, 158, 92, 1], [130, 142, 82, 1], [110, 104, 72, 1], [108, 92, 64, .96]),
    jaar([72, 90, 68, .96], [66, 88, 66, 1], [68, 92, 52, 1], [74, 96, 54, 1], [78, 94, 64, 1], [78, 82, 52, .92, 68, 80, 54]),
    jaar(null, [146, 170, 92, .94], [126, 172, 84, 1], [118, 154, 74, 1], [126, 112, 70, .96], null),
    jaar(null, [122, 136, 84, 1], [150, 172, 92, 1], [136, 152, 80, 1], [112, 98, 64, 1], null)], b => { const N = tel(12, 8);
    for (let k = 0; k < N; k++) { const a = k * G, q = Math.sqrt((k + .3) / N), c = Math.cos(a), s = Math.sin(a), h = .54 - .22 * q * q + .06 * h2(k, 371), r = .3 * q, E = V(c * r, h, s * r), M = V(c * r * .7, h * .5, s * r * .7); b.lijn([V(c * .05, -.03, s * .05), M, E], .0095, .007, 0, tel(5, 4));
      const B = tel(6, 5); for (let m = 0; m < B; m++) { const t = 1 - m * .15, o = t > .5 ? mix(M, E, t * 2 - 1) : mix(V(c * .05, 0, s * .05), M, t * 2), w = a + m * G * (k % 2 ? 1 : -1), hf = .8 - .2 * m, ps = .08 + .025 * m, p = o.clone().add(V(Math.cos(w) * ps, ps * hf, Math.sin(w) * ps)); b.stengel(o, p, .0042, .0036, 0);
        for (const z of [-1, 0, 1]) { const u = w + z * 1.05, l = (z ? .225 : .26) * (1.05 - .05 * m) * (.9 + .2 * h2(k * 9 + m, 372)), e = hf - (z ? .18 : 0), H = (i, y) => p.clone().add(V(Math.cos(u) * l * i, l * y, Math.sin(u) * l * i)), pt = tel([p, H(.35, .34 * e), H(.68, .5 * e - .03), H(.97, .5 * e - .15)], [p, H(.5, .46 * e), H(.97, .45 * e - .15)]), x = V(-Math.sin(u), .22 * z, Math.cos(u)).multiplyScalar(l * .27); b.strook('niesblad', pt, [x], V(Math.cos(u) * .35, 1, Math.sin(u) * .35).normalize(), 1, (.78 + .26 * t) * (z ? 1 : 1.06), .5); } }
      if (k < tel(6, 4)) { const F = V(E.x * 1.05, h + .2, E.z * 1.05); b.stengel(E, F, .008, .006, 3, 4); const n = tel(11, 7); for (let m = 0; m < n; m++) { const w = m * G + k, R = .04 + .075 * Math.sqrt((m + .5) / n), o = V(F.x + Math.cos(w) * R, F.y + .06 - .11 * m / n, F.z + Math.sin(w) * R), d = V(Math.cos(w) * .95, .12 + .5 * (1 - m / n) - .3 * h2(m + k, 374), Math.sin(w) * .95).normalize(); b.stengel(mix(E, F, .45 + .5 * (1 - m / n)), o, .004, .003, 3); b.kom('niesbloem', o, d, .037 + .008 * h2(m, 375 + k), .027, V(d.x * .5, 1, d.z * .5).normalize(), 2, .9 + .2 * h2(m + k, 376)); } } } });

  /* zeeajuin: van herfst tot lente een grote rozet van brede, glanzende riemen; die sterft af, en op het einde van de droge tijd komt uit de kale grond één hoge stengel met een lange aar: onderaan open witte sterren, bovenaan knoppen */
  maak('zeeajuin1', [
    jaar([82, 90, 48, .4], [70, 98, 56, 1], [76, 104, 56, 1], [134, 118, 60, .62, 104, 112, 54], null, null),
    jaar([78, 58, 42, .97], null, null, null, null, [112, 70, 66, 1]),
    jaar(null, null, null, null, null, [246, 242, 228, 1]),
    jaar(null, null, null, null, null, [204, 202, 164, 1]),
    jaar([92, 70, 46, .97], null, null, null, null, null),
    jaar(null, null, null, null, null, [112, 70, 66, 1])], b => { const N = tel(17, 11);
    for (let k = 0; k < N; k++) { const a = k * G, i = k / N, l = .66 + .2 * h2(k, 321) - .1 * Math.abs(i - .5), c = Math.cos(a), s = Math.sin(a), e0 = 1.42 - .42 * i, e1 = 1 - 1.5 * i - .25 * h2(k, 322), n = tel(5, 3), pt = [V(c * .02, .0, s * .02)]; for (let j = 0; j < n; j++) { const e = e0 + (e1 - e0) * (j + .5) / n, o = pt[j]; pt.push(V(o.x + c * Math.cos(e) * l / n, o.y + Math.sin(e) * l / n, o.z + s * Math.cos(e) * l / n)); } const kr = (h2(k, 323) - .5) * .5; b.strook('riem', pt, pt.map((_, j) => V(-s, kr * j / n, c).multiplyScalar(.075)), V(c * .55, .8, s * .55).normalize(), 0, .84 + .28 * h2(k, 324), .32); }
    const H = 1.62, as = t => V(.13 * t * t, H * t, .03 * Math.sin(t * 2.4)); b.lijn([0, .22, .45, .7, .97].map(as), .0135, .004, 1, tel(6, 4)); const n = tel(52, 30); for (let k = 0; k < n; k++) { const t = k / n, a = k * G, c = Math.cos(a), s = Math.sin(a), o = as(.44 + .21 * t), st = .056 - .02 * t, e = o.clone().add(V(c * st, .026, s * st)); b.stengel(o, e, .0016, .0013, 5); b.schijf('ster6', e, V(c, .28, s).normalize(), .032 - .009 * t * t, V(c * .6, .8, s * .6).normalize(), 2, .92 + .16 * h2(k, 326), k); }
    for (const [t, l, w, deel] of [[.63, .62, .06, 3], [.42, .86, .06, 4]]) { const o = as(t); b.twijg('aarknop', o, as(t + .1).sub(o), l, w, V(0, 1, 0), deel, 1, tel(3, 2), t * 9, .5); } });
  return L; }
