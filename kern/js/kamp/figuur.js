/* Kasteelbouwer – de figuren (spoor 1). Elke bewoner is uniek, volgens dezelfde regels.
   Een figuur bestaat uit gelede delen (bekken, romp, rok, dijen, schenen, boven- en onderarmen, hoofd, haar, hoofddeksel,
   gordel en wat iemand bij zich heeft). Alle delen zijn instanced meshes: per figuur een eigen matrix en kleur, dus geen
   extra tekenbeurten per persoon.

   figuur(wie, id) → beschrijving. wie = { rol, leeftijd, vrouw: 0|1, bouw: 0..1 }; alles is optioneel.
     De rol kiest kleding, gereedschap, gang en werkhouding; de leeftijd lengte, verhoudingen, tempo en houding;
     het id (een vast getal per persoon) kiest binnen die regels kleuren, lengte, postuur, haar, hoofddeksel en loopstijl.
   const F = maakFiguren({ max });  scene.add(F.group)
   F.begin(); F.teken(fig, pose) per figuur; F.eind()
     pose = { x, y, z, ang (looprichting, radialen zoals atan2(dz, dx)), t (seconden), dist (afgelegde weg in m; laat weg bij stilstaan),
              werk: 'hakken'|'metselen'|'stapelen'|'graven'|'vlechten'|'dragen'|'rapen'|'zaaien'|'maaien'|'slaan'|'hoeden'|'kneden'|
                    'wachten'|'zitten'|'praten'|'wijzen'|'meten'|'hameren'|'spelen',
              last: 'baal'|'kist'|'water'|'hout'|'takken'|'steen'|'raapsteen'|'leem'|'klei'|'kalk'|'zand'|'zaad'|'graan'|'bagage'|'riet'|'vis',
              groet: 0..1 (zwaaien en knikken), kijk: hoek waarheen het hoofd draait }
   F.figuurVan(index) → de beschrijving van de figuur die als index-de getekend werd (voor aanklikken: F.romp is de klikbare mesh). */
import { maakDekens } from './deken.js';
import * as THREE from 'three';
import { metVuur, werper, vuurBegin } from '../vuurlicht.js';
import { maakVlekken, naVlekken, SNEEUW } from './contact.js';
import { maakMensen, maakMensenNieuw, HEUP, SCH as SCHOUDER, ARM1 as BOVENARM, ARM2 as ONDERARM, NEK, ZH, ZS, BEEN, BOT } from './mens.js';
import { knik, bot as botM } from './viervoeter.js';
import { U } from '../stof.js';
import { zwaai, greep, zeis } from './maai.js';
import { zetArm, opHoofd, draagHanden, gebaren, wissel, hash } from './handen.js';
import { maakNabij, zetHoeden, ver } from './nabij.js';
import { maakVloei, maakMimiek } from './vloei.js';
import { bankHouding, bankRomp, bankHanden, maakDeining, BANK, kiesStand } from './eigen.js';
import { klemtoon } from './gebaren.js';
import { zitBenen, rustRomp, rustHanden, rustDing, geeuw, slaapt } from './rust.js';
import { GANGDATA, STAND } from './gangdata.js';
import { klusRomp, klusHanden } from './klus.js';
let nevelPatch = m => m; export const zetNevel = f => { nevelPatch = f; };   // render.js geeft de mist door; het Dorpsmodel gebruikt de figuren zonder

/* ---------- vormen: kleine geometrieën met hun draaipunt in de oorsprong; vertexkleur = schaduw/accent, instancekleur = stof ---------- */
const C = c => new THREE.Color(c), klem01 = v => Math.max(0, Math.min(1, v));
const verMantel = () => { const { P, N, a, f } = ver.mantel, n = f.length, p = new Float32Array(n * 3), q = new Float32Array(n * 3), k = new Float32Array(n * 3); f.forEach((i, j) => { for (let c = 0; c < 3; c++) { p[j * 3 + c] = P[i * 3 + c] - (c === 1 ? HEUP : 0); q[j * 3 + c] = N[i * 3 + c]; k[j * 3 + c] = .3 + .7 * a[i] / 255; } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('color', new THREE.BufferAttribute(k, 3)); return g; };
function bouw(delen) {
  const P = [], N = [], K = [];
  for (const [g0, kleur] of delen) {
    g0.computeVertexNormals(); const g = g0.index ? g0.toNonIndexed() : g0;
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) {
      P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]);
      const k = typeof kleur === 'function' ? kleur(p[i], p[i + 1], p[i + 2]) : kleur; K.push(k, k, k);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  return out;
}
/* een kap die de schedel volgt: rand(h) = hoe diep hij zakt op elke richting h (0 = voor, 3,14 = achter; hoek vanaf de kruin), dikte(h, t) in meter, van kruin (t = 0) tot rand (t = 1) */
let FIJN = 1; const SCHEDEL = [-.01, .158, .0965, .0995, .081], kap = (rand, dikte, nh = 28, nt = 9) => { nh *= FIJN; nt *= FIJN; const P = [], ix = [], [cx, cy, rx, ry, rz] = SCHEDEL; for (let i = 0; i <= nt; i++) for (let j = 0; j < nh; j++) { const h = j / nh * 6.28319, a = Math.min(h, 6.28319 - h), t = i / nt, w = rand(a) * t, d = dikte(a, t, h), s = Math.sin(w), c = Math.cos(w), k = c < 0 ? 1 - .3 * c * c : 1; P.push(cx + Math.cos(h) * s * (rx * k + d), cy + c * (ry + d), Math.sin(h) * s * (rz * k + d)); } for (let i = 0; i < nt; i++) for (let j = 0; j < nh; j++) { const p = i * nh + j, q = i * nh + (j + 1) % nh; ix.push(p, q, p + nh, q, q + nh, p + nh); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); return g; };
const langs = pt => a => { let i = 0; while (i < pt.length - 2 && a > pt[i + 1][0]) i++; const t = Math.max(0, Math.min(1, (a - pt[i][0]) / (pt[i + 1][0] - pt[i][0]))), k = t * t * (3 - 2 * t); return pt[i][1] + (pt[i + 1][1] - pt[i][1]) * k; };
const HAARLIJN = langs([[0, .98], [.55, 1.02], [.95, 1.28], [1.25, 1.75], [1.5, 1.72], [1.75, 1.6], [2.1, 2.1], [3.15, 2.35]]), DOEKLIJN = langs([[0, .9], [.7, 1.05], [1.15, 1.7], [1.6, 2.15], [2.2, 2.35], [3.15, 2.4]]), sliert = (x, y, z) => .84 + .2 * Math.sin(Math.atan2(z, x + .01) * 23 + y * 40) * Math.sin(Math.atan2(z, x + .01) * 9 + 1) + .1 * Math.sin(y * 260);
const lathe = (prof, seg = 7, start = 0, len = Math.PI * 2) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg + 7, start, len);
const rand = (prof, golf) => { const g = lathe(prof, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), h = Math.atan2(z, x); p.setY(i, p.getY(i) + golf * ((r - .1) / .14) * (Math.sin(h * 2 + 1) + .5 * Math.sin(h * 3))); } return g; }, vlecht = (x, y, z) => .88 + .12 * Math.sin(Math.hypot(x, z) * 520 + y * 420);   // een hoedrand die licht golft; gevlochten stro
const doos = (sx, sy, sz, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);
const cyl = (rt, rb, h, seg, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(rt, rb, h, seg + 4).translate(x, y, z);
const bol = (r, det, sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0) => new THREE.SphereGeometry(r, det ? 16 : 9, det ? 11 : 6).scale(sx, sy, sz).translate(x, y, z);

// maten van een volwassene van 1,70 m; het bekken ligt op 0,88 m. Vooruit = +x, opzij = z, omhoog = y.
const VORM = {
  haar: () => bouw([[kap(HAARLIJN, (a, t, h) => (.013 + .0035 * Math.sin(h * 7 + 1) * t + .003 * Math.sin(h * 17)) * Math.sqrt(1 - t ** 5 * .85)), sliert]]),   // kort haar: volgt de schedel, met een haarlijn, bakkebaarden en vrije oren
  haarLang: () => bouw([[kap(langs([[0, 1.0], [.5, 1.08], [.95, 1.5], [1.3, 1.85], [1.8, 1.95], [3.15, 2.3]]), (a, t, h) => (.015 + .002 * Math.sin(h * 19) - (a < .12 ? .006 : 0)) * Math.sqrt(1 - t ** 5 * .8)), sliert], [bol(.044, 1, .85, .95, 1.1, -.112, .125, 0), sliert]]),
  baard: () => bouw([[(() => { const P = [], ix = [], n = 14, m = 5; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const u = j / n * 2 - 1, t = i / m, h = u * 1.42, voor = Math.cos(h) ** 1.5, r = .058 + .037 * voor, bv = mix(.13, .068 - .012 * Math.max(0, 1 - Math.abs(u) * 5), voor ** .6), on = .028 - .012 * voor, y = mix(bv, on, t), d = .004 + .011 * Math.sin(Math.PI * Math.min(1, t * .8 + .1)) * (.4 + .6 * voor) + .0015 * Math.sin(j * 3.7); P.push(-.002 + (r + d - .012 * t * t * voor) * Math.cos(h), y, (.062 + d - .016 * t) * Math.sin(h)); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); return g; })(), (x, y, z) => .85 + .2 * Math.sin(z * 420 + y * 90)], [doos(.007, .007, .036, .0885, .094, 0), .9]]),
  hoofddoek: () => bouw([[kap(DOEKLIJN, (a, t, h) => .017 + .004 * Math.sin(h * 5 + t * 6) * t - .009 * t ** 8), (x, y, z) => .9 + .1 * Math.sin(Math.atan2(z, x) * 5 + y * 60)], [bol(.026, 0, 1, .8, 1.2, -.112, .075, 0), .85], [cyl(.012, .05, .15, 7, 0, -.07, 0).scale(.4, 1, 1).rotateZ(-.18).translate(-.118, .07, .012), .9]]),
  muts: () => bouw([[kap(langs([[0, 1.08], [1.5, 1.42], [3.15, 1.72]]), (a, t, h) => .016 + .022 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (1 - t) + .002 * Math.sin(h * 24)), 1], [kap(a => langs([[0, 1.1], [1.5, 1.44], [3.15, 1.74]])(a), (a, t) => t > .84 ? .0195 : .005), .8]]),
  hoed: () => bouw([[rand([[.105, .222], [.15, .213], [.2, .212], [.232, .222], [.234, .226], [.2, .219], [.105, .23]], .012), .92], [lathe([[.106, .222], [.105, .26], [.096, .305], [.07, .325], [.03, .316], [0, .314]], 14), 1], [lathe([[.1085, .222], [.108, .246]], 14), .55]]),
  strohoed: () => bouw([[rand([[.103, .228], [.15, .216], [.21, .2], [.262, .186], [.264, .19], [.21, .206], [.103, .236]], .016), vlecht], [lathe([[.104, .225], [.102, .27], [.09, .308], [.055, .327], [0, .332]], 16), vlecht], [lathe([[.1065, .226], [.106, .25]], 16), .42]]),
  kap: () => bouw([[kap(langs([[0, .86], [.6, 1.0], [.95, 1.7], [1.25, 2.3], [1.8, 2.45], [3.15, 2.5]]), (a, t, h) => .026 + .012 * t ** 3 - .02 * t ** 12 + .004 * Math.sin(h * 6 + t * 5), 30, 10), (x, y, z) => .93 + .07 * Math.sin(y * 70 + z * 40)], [lathe([[.074, .045], [.088, .015], [.12, -.02], [.17, -.055], [.205, -.12], [.198, -.125]], 14).scale(.86, 1, 1.08).translate(-.012, 0, 0), (x, y, z) => .84 + .12 * Math.sin(Math.atan2(z, x) * 9)]]),
  tulband: () => bouw([[new THREE.TorusGeometry(.105, .045, 5, 9).rotateX(Math.PI / 2).translate(-.005, .22, 0), 1], [bol(.1, 1, 1, .7, 1, -.005, .25, 0), .9]]),
  gordel: () => bouw([[cyl(.15, .153, .042, 18, -.002, .1, 0).scale(1, 1, 1.2), 1]]),
  mantel: () => bouw([[lathe([[.08, .6], [.2, .55], [.23, .3], [.26, -.1], [.3, -.6]], 8, Math.PI * 1.12, Math.PI * .76), (x, y) => y < -.52 ? .8 : 1]]),   // open cape over de rug
  /* wollen omslagdoek: ligt over de schouders, plooit naar onder, punt op de rug en vooraan over elkaar geslagen */
  doek: () => { const g = lathe([[.066, .592], [.092, .574], [.142, .546], [.178, .49], [.194, .41], [.2, .33], [.197, .322], [.188, .4], [.17, .48]], 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), l = klem01((.57 - y) / .24), k = 1 + .045 * l * Math.sin(a * 9 + 2 * Math.sin(a * 2)); p.setXYZ(i, x * k * (x > 0 ? 1.0 : .98), y - l * (.1 * Math.max(0, -Math.cos(a)) ** 3 + .07 * Math.max(0, Math.cos(a - .25)) ** 4), z * k * 1.34); } return bouw([[g, (x, y, z) => .9 + .1 * Math.sin(Math.atan2(z / 1.34, x) * 9 + 2 * Math.sin(Math.atan2(z / 1.34, x) * 2)) - (x > .05 && Math.abs(z - .05 - (y - .5) * .35) < .012 ? .25 : 0)]]); },
  schort: () => bouw([[doos(.02, .78, .3, .2, -.12, 0), 1], [doos(.02, .04, .34, .2, .26, 0), .8]]),
  tas: () => bouw([[(() => { const g = new THREE.SphereGeometry(1, 16, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.sign(v) * Math.abs(v) ** .55), k = 1 + .14 * Math.max(0, -u[1]); p.setXYZ(i, u[2] * .098 * k, u[1] * .088 - .055, u[0] * .036 * k * (1 - .3 * u[1])); } return g.rotateY(.1).translate(.0, 0, -.205); })(), (x, y, z) => .92 + .08 * Math.sin(x * 70 + y * 40)], [(() => { const g = new THREE.SphereGeometry(1, 14, 8, 0, 6.3, 0, 1.75), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.sign(v) * Math.abs(v) ** .6); p.setXYZ(i, u[2] * .103, u[1] * .094 - .052, u[0] * .041 * (1 - .25 * u[1])); } return g.rotateY(.1).translate(0, 0, -.206); })(), .74], [bol(.008, 0, 1, 1, .6, 0, -.055, -.248), .5]]),
  stok: () => bouw([[cyl(.017, .022, 1.55, 5, 0, -.35, 0), 1]]),
  // gereedschap: steel langs -y van de hand, kop aan het eind
  bijl: () => bouw([[cyl(.018, .018, .75, 5, 0, -.2, 0), 1], [doos(.15, .07, .02, .07, -.53, 0), .62]]),
  houweel: () => bouw([[cyl(.018, .018, .8, 5, 0, -.22, 0), 1], [doos(.38, .04, .035, 0, -.58, 0), .6]]),
  spade: () => bouw([[cyl(.018, .018, .85, 5, 0, -.2, 0), 1], [doos(.03, .26, .18, 0, -.72, 0), .6]]),
  troffel: () => bouw([[cyl(.015, .015, .12, 4, 0, -.04, 0), 1], [doos(.13, .01, .08, .05, -.11, 0), .6]]),
  hamer: () => bouw([[cyl(.015, .015, .38, 4, 0, -.12, 0), 1], [doos(.12, .05, .05, .02, -.31, 0), .55]]),
  sikkel: () => bouw([[cyl(.016, .016, .14, 4, 0, -.05, 0), 1], [new THREE.TorusGeometry(.13, .012, 3, 8, Math.PI * 1.1).translate(.11, -.14, 0), .62]]),
  zaadzak: () => bouw([[bol(.12, 0, 1, 1.2, .9, .05, -.1, 0), 1]]),
  zeis,
  // wat iemand op schoot of in de hand heeft bij het rusten (rust.js)
  lap: () => bouw([[(() => { const g = new THREE.PlaneGeometry(.46, .62, 14, 18).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.max(0, Math.abs(z) - .17), v = Math.max(0, x - .1); p.setXYZ(i, x * (1 - .06 * Math.sin(z * 14)) - v * .35, .022 * Math.sin(z * 26 + x * 9) * (.4 + Math.abs(z) * 2) + .014 * Math.sin(x * 31 + z * 7) - r * .9 - v * .9 - .05 * Math.exp(-z * z * 90), z * .86 + .012 * Math.sin(x * 22)); } return g; })(), (x, y, z) => .84 + .2 * Math.sin(z * 26 + x * 9 + .9)]]),
  mes: () => bouw([[cyl(.011, .012, .1, 5, 0, -.01, 0), .7], [doos(.02, .1, .004, .003, .09, 0), 1.7]]),
  kom: () => bouw([[lathe([[0, 0], [.03, 0], [.062, .028], [.072, .055], [.066, .055], [.054, .03], [0, .012]], 14), (x, y, z) => .9 + .5 * y]]),
  stokje: () => bouw([[cyl(.009, .012, .36, 6, 0, .05, 0), 1], [cyl(.0075, .0095, .1, 6, 0, .275, 0), 1.5]]),
  vlechtwerk: () => bouw([[lathe([[0, 0], [.1, .004], [.125, .05], [.138, .11], [.143, .15], [.137, .152], [.12, .05], [.09, .012], [0, .01]], 16), (x, y, z) => .82 + .2 * Math.sin(Math.atan2(z, x) * 14 + Math.floor(y * 60) * 3.14)], ...Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283; return [cyl(.0032, .004, .13 + .05 * Math.sin(i * 5), 4, 0, .06, 0).rotateZ(-.18 - .1 * Math.sin(i * 3)).rotateY(-a).translate(Math.cos(a) * .138, .135, Math.sin(a) * .138), 1.05]; })]),
  // lasten
  kruik: () => bouw([[lathe([[.05, .275], [.046, .268], [.034, .25], [.036, .225], [.06, .2], [.092, .172], [.112, .14], [.119, .105], [.112, .068], [.092, .034], [.066, .006], [0, 0]], 14), (x, y) => y > .19 && y < .205 ? .7 : 1], [new THREE.TorusGeometry(.04, .009, 5, 10, Math.PI * 1.15).rotateZ(-1.75).translate(.07, .205, 0), .92], [new THREE.TorusGeometry(.04, .009, 5, 10, Math.PI * 1.15).rotateZ(-1.75).translate(.07, .205, 0).rotateY(Math.PI), .92]]),
  bundel: () => bouw([[cyl(.07, .075, 1.15, 6).rotateZ(Math.PI / 2), 1], [cyl(.078, .078, .03, 6).rotateZ(Math.PI / 2).translate(.3, 0, 0), .7], [cyl(.078, .078, .03, 6).rotateZ(Math.PI / 2).translate(-.3, 0, 0), .7]]),
  steen: () => bouw([[bol(.15, 0, 1.15, .8, 1.05, 0, 0, 0), 1]]),
  zak: () => bouw([[(() => { const g = bol(.17, 1, .7, 1.12, .95, 0, 0, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.atan2(z, x), k = 1 + .22 * Math.max(0, -y / .19) - .12 * Math.max(0, y / .19) + .04 * Math.sin(h * 5 + y * 30) * Math.abs(y / .19); p.setXYZ(i, x * k, Math.max(y, -.165), z * k); } return g; })(), (x, y, z) => .94 + .06 * Math.sin(Math.atan2(z, x) * 5 + y * 30)], [lathe([[.03, .16], [.026, .185], [.045, .215], [.05, .235], [.0, .225]], 8), .88], [cyl(.031, .031, .014, 6, 0, .182, 0), .55]]),
  mand: () => bouw([[cyl(.15, .12, .2, 8, 0, 0, 0), 1], [cyl(.155, .155, .02, 8, 0, .1, 0), .8]]),
  // handel: een baal stof of wol, dichtgesnoerd met touw, en een houten kist met beslag
  baal: () => bouw([[bol(.2, 1, 1.25, .75, .85, 0, 0, 0), 1], [cyl(.155, .155, .03, 7, 0, 0, 0).rotateZ(Math.PI / 2).translate(.12, 0, 0), .62], [cyl(.155, .155, .03, 7, 0, 0, 0).rotateZ(Math.PI / 2).translate(-.12, 0, 0), .62]]),
  kist: () => bouw([[doos(.42, .26, .3, 0, 0, 0), 1], [doos(.44, .035, .32, 0, .12, 0), .62], [doos(.03, .27, .31, .14, 0, 0), .5], [doos(.03, .27, .31, -.14, 0, 0), .5]]),
};

/* ---------- kleuren: natuurlijke verfstoffen van de streek, telkens iets anders van tint, verzadiging en sleet ---------- */
const STOF = {
  ongeverfd: ['#e3d9c4', '#d4c8ae', '#c8bba0'], grijs: ['#8f8a80', '#a29c90', '#777269'], bruin: ['#7a5d44', '#8b6a4c', '#5e4836', '#6d5a46'],
  meekrap: ['#9a4a36', '#a85a3e', '#7e3c30', '#b06a4a'], indigo: ['#3f5470', '#4e6684', '#5d7390', '#34465e'], wouw: ['#c4a24e', '#b89a56', '#a88a46'],
  olijf: ['#6f6e48', '#7d7a52', '#5d5e40'], zwart: ['#2f2c2a', '#3a3530'], oker: ['#b9864e', '#a87a46'], rood: ['#8c2e2a', '#9e3a30'],
};
const HUID = ['#c99a78', '#b98a6a', '#a87a5a', '#d2a888', '#a87c5e', '#be9070', '#a07458'].map(C);
const HAAR = ['#2a211c', '#33281f', '#3d2e22', '#4a3626', '#1f1a17', '#5e4630', '#6e4a2e'].map(C), GRIJS = ['#8a8580', '#a8a39c', '#c9c4bc', '#6f6a64'].map(C);
const LAST = { baal: '#cdb98e', kist: '#7a5a3c', water: '#b07a52', hout: '#7a5a3a', takken: '#8a6a44', steen: '#c9bda6', raapsteen: '#b8ad98', leem: '#a8805a', klei: '#a8603e', kalk: '#efebe2', zand: '#d8c49a', zaad: '#cdb88a', graan: '#d6b45a', bagage: '#9a8468', riet: '#c2a865', vis: '#8a9aa0' };
// hoe iemand een last draagt (uit de verhalen): vrouwen alles op het hoofd op een ring van doek, rug recht, handen vrij;
// mannen hout en stenen op de schouder tegen de nek, zakken en manden op de rug met een band over het voorhoofd, voorovergebogen;
// kinderen twee stenen of een klein pak tegen de buik
const VORMLAST = { baal: 'baal', kist: 'kist', water: 'kruik', hout: 'bundel', takken: 'bundel', riet: 'bundel', steen: 'steen', raapsteen: 'steen', leem: 'mand', klei: 'mand', vis: 'mand', kalk: 'zak', zand: 'zak', zaad: 'zak', graan: 'zak', bagage: 'zak' };
export function kiesDraag(f, last) {
  if (last === 'stam') return { wijze: 'schouder', vorm: 'geen' };   // samen een stam op de schouder: de stam tekent de ingreep zelf
  const vorm = VORMLAST[last] || 'zak';
  if (f.kind && f.leeftijd < 11) return { wijze: 'buik', vorm: vorm === 'bundel' ? 'bundel' : vorm === 'kruik' ? 'kruik' : 'steen' };
  if (f.vrouw) return { wijze: 'hoofd', vorm: vorm === 'steen' ? 'mand' : vorm };
  if (vorm === 'bundel' || vorm === 'steen' || vorm === 'kruik') return { wijze: 'schouder', vorm };
  return { wijze: 'rug', vorm };
}
const DRAAG = { water: 'hoofd', hout: 'schouder', takken: 'schouder', riet: 'schouder', steen: 'armen', raapsteen: 'armen', leem: 'mand', klei: 'mand', kalk: 'rug', zand: 'rug', zaad: 'rug', graan: 'rug', bagage: 'rug', vis: 'mand' };

/* ---------- de regels per rol: kleding (stofgroepen), hoofddeksel, wat ze bij zich hebben, werkhouding, gangsoort ---------- */
// m/v: kansen per stofgroep; hoofd: [man, vrouw] lijsten; mee: vaste uitrusting; werk: standaard werkhouding; tool: gereedschap bij werken
const ROL = {
  boer:        { stof: ['ongeverfd', 'bruin', 'olijf', 'wouw'], hoofd: [['strohoed', 'muts', 'haar'], ['hoofddoek', 'strohoed']], mouw: .8, been: 'bloot', werk: 'hakken', tool: 'houweel', gordel: 1 },
  herder:      { stof: ['bruin', 'grijs', 'ongeverfd'], hoofd: [['kap', 'muts', 'hoed'], ['hoofddoek', 'kap']], mantel: .85, mee: ['stok', 'tas'], been: 'kous', werk: 'hoeden', gang: 'stap' },
  houthakker:  { stof: ['bruin', 'olijf', 'grijs'], hoofd: [['muts', 'haar'], ['hoofddoek']], mouw: 1, been: 'kous', werk: 'hakken', tool: 'bijl', gordel: 1, gang: 'zwaar' },
  leemsteker:  { stof: ['ongeverfd', 'bruin', 'oker'], hoofd: [['haar', 'muts'], ['hoofddoek']], mouw: 1, been: 'bloot', modder: 1, werk: 'graven', tool: 'spade' },
  steenraper:  { stof: ['ongeverfd', 'grijs', 'bruin'], hoofd: [['strohoed', 'haar'], ['hoofddoek', 'strohoed']], mouw: .9, been: 'bloot', werk: 'rapen', mee: ['mand'] },
  visser:      { stof: ['indigo', 'ongeverfd', 'grijs'], hoofd: [['muts', 'haar'], ['hoofddoek']], mouw: 1, been: 'bloot', kort: 1, werk: 'vlechten', mee: ['mand'] },
  verkenner:   { stof: ['olijf', 'bruin', 'oker'], hoofd: [['kap', 'hoed', 'muts'], ['kap', 'hoofddoek']], mantel: .5, mee: ['stok', 'tas'], been: 'kous', gang: 'vlot' },
  kind:        { stof: ['ongeverfd', 'wouw', 'meekrap', 'indigo', 'oker'], hoofd: [['haar'], ['haarLang', 'hoofddoek']], mouw: .9, been: 'bloot', kort: 1, gang: 'huppel', werk: 'spelen' },
  oudste:      { stof: ['zwart', 'grijs', 'indigo', 'bruin'], hoofd: [['kap', 'muts', 'haar'], ['hoofddoek']], mantel: .9, mee: ['stok'], lang: 1, been: 'kous', werk: 'praten', gang: 'oud' },
  begeleider:  { stof: ['indigo'], hoofd: [['hoed'], ['hoed']], mantel: 1, mee: ['stok', 'tas'], lang: 0, been: 'kous', werk: 'wijzen', gang: 'vlot', vast: { mantel: '#e3d9c4', romp: '#3f5470', hoofd: '#7a5d44' } },
  drager:      { stof: ['ongeverfd', 'bruin', 'grijs', 'oker'], hoofd: [['haar', 'muts'], ['hoofddoek']], mouw: .9, been: 'bloot', werk: 'dragen', gordel: 1, gang: 'zwaar' },
  uitzetter:   { stof: ['wouw', 'bruin', 'olijf'], hoofd: [['hoed', 'muts'], ['hoofddoek']], mee: ['tas'], been: 'kous', werk: 'wijzen', tool: 'stok' },
  bouwer:      { stof: ['ongeverfd', 'bruin', 'grijs'], hoofd: [['muts', 'haar'], ['hoofddoek']], mouw: 1, been: 'bloot', stof2: 1, werk: 'metselen', schort: .5, gordel: 1 },
  stapelaar:   { stof: ['ongeverfd', 'grijs', 'bruin'], hoofd: [['muts', 'haar', 'strohoed'], ['hoofddoek']], mouw: 1, been: 'bloot', stof2: 1, werk: 'stapelen', gordel: 1 },
  vlechter:    { stof: ['olijf', 'ongeverfd', 'wouw'], hoofd: [['haar', 'strohoed'], ['hoofddoek']], mouw: .9, been: 'bloot', werk: 'vlechten' },
  groevewerker:{ stof: ['grijs', 'ongeverfd'], hoofd: [['muts', 'haar'], ['hoofddoek']], mouw: 1, been: 'kous', stof2: 1, werk: 'hakken', tool: 'houweel', gordel: 1, gang: 'zwaar' },
  steenkapper: { stof: ['grijs', 'ongeverfd', 'bruin'], hoofd: [['muts'], ['hoofddoek']], mouw: 1, been: 'kous', stof2: 1, schort: .9, werk: 'hameren', tool: 'hamer' },
  kalkbrander: { stof: ['grijs', 'zwart', 'bruin'], hoofd: [['muts', 'kap'], ['hoofddoek']], mouw: 1, been: 'kous', stof2: 1, werk: 'graven', tool: 'spade' },
  metselaar:   { stof: ['ongeverfd', 'grijs', 'wouw'], hoofd: [['muts', 'strohoed'], ['hoofddoek']], mouw: 1, been: 'kous', stof2: 1, schort: .8, werk: 'metselen', tool: 'troffel' },
  pleisteraar: { stof: ['ongeverfd'], hoofd: [['muts'], ['hoofddoek']], mouw: 1, been: 'bloot', stof2: 2, schort: .7, werk: 'metselen', tool: 'troffel' },
  timmerman:   { stof: ['bruin', 'oker', 'olijf'], hoofd: [['muts', 'haar'], ['hoofddoek']], mouw: 1, been: 'kous', schort: .8, werk: 'hameren', tool: 'hamer', gordel: 1 },
  pottenbakker:{ stof: ['oker', 'bruin', 'ongeverfd'], hoofd: [['haar', 'muts'], ['hoofddoek']], mouw: 1, been: 'bloot', modder: 1, schort: .9, werk: 'kneden' },
  smid:        { stof: ['zwart', 'bruin'], hoofd: [['haar', 'muts'], ['hoofddoek']], mouw: 1, been: 'kous', schort: 1, schortKleur: '#4a3426', werk: 'hameren', tool: 'hamer', gang: 'zwaar' },
  waterbouwer: { stof: ['indigo', 'grijs', 'ongeverfd'], hoofd: [['strohoed', 'muts'], ['hoofddoek']], mouw: 1, been: 'bloot', werk: 'graven', tool: 'spade' },
  beeldhouwer: { stof: ['ongeverfd', 'grijs'], hoofd: [['muts', 'haar'], ['hoofddoek']], mouw: 1, been: 'kous', stof2: 2, schort: .9, werk: 'hameren', tool: 'hamer' },
  houtsnijder: { stof: ['bruin', 'wouw'], hoofd: [['haar', 'muts'], ['hoofddoek']], mouw: .7, been: 'kous', schort: .7, werk: 'vlechten' },
  schrijver:   { stof: ['zwart', 'indigo', 'grijs'], hoofd: [['kap', 'muts', 'haar'], ['hoofddoek']], lang: 1, been: 'kous', mee: ['tas'], werk: 'zitten', gang: 'stap' },
  handelaar:   { stof: ['meekrap', 'indigo', 'wouw', 'rood'], hoofd: [['tulband'], ['hoofddoek', 'tulband']], lang: 1, mantel: .5, gordel: 1, been: 'kous', mee: ['tas'], werk: 'praten', gang: 'stap' },
  speelman:    { stof: ['rood', 'wouw', 'meekrap', 'indigo'], hoofd: [['hoed', 'muts'], ['hoofddoek', 'hoed']], mantel: .7, been: 'kous', mee: ['tas'], werk: 'praten', gang: 'vlot' },
  priester:    { stof: ['zwart'], hoofd: [['kap', 'haar'], ['hoofddoek']], lang: 1, been: 'kous', werk: 'praten', gang: 'stap' },
  wachter:     { stof: ['bruin', 'grijs'], hoofd: [['muts', 'kap'], ['muts']], mantel: .6, mee: ['stok'], been: 'kous', werk: 'hoeden', gang: 'stap' },
  waterdrager: { stof: ['ongeverfd', 'indigo', 'wouw'], hoofd: [['haar', 'muts'], ['hoofddoek']], mouw: .9, been: 'bloot', werk: 'dragen', last: 'water' },
  molenaar:    { stof: ['ongeverfd'], hoofd: [['muts'], ['hoofddoek']], mouw: 1, been: 'kous', stof2: 2, werk: 'dragen', last: 'graan' },
  wasvrouw:    { stof: ['ongeverfd', 'indigo'], hoofd: [['haar'], ['hoofddoek']], mouw: 1, been: 'bloot', werk: 'kneden' },
  bakker:      { stof: ['ongeverfd', 'wouw'], hoofd: [['muts'], ['hoofddoek']], mouw: 1, been: 'kous', stof2: 2, schort: .8, werk: 'kneden' },
  wever:       { stof: ['meekrap', 'indigo', 'wouw', 'ongeverfd'], hoofd: [['haar', 'muts'], ['hoofddoek']], been: 'kous', werk: 'vlechten' },
  koopman:     { stof: ['meekrap', 'indigo', 'wouw'], hoofd: [['tulband', 'muts'], ['hoofddoek']], lang: 1, gordel: 1, been: 'kous', werk: 'praten', gang: 'stap' },
  reiziger:    { stof: ['grijs', 'bruin', 'ongeverfd'], hoofd: [['kap', 'hoed'], ['hoofddoek', 'kap']], mantel: .9, mee: ['stok', 'tas'], been: 'kous', gang: 'stap' },
  ezeldrijver: { stof: ['bruin', 'ongeverfd', 'oker'], hoofd: [['muts', 'strohoed'], ['hoofddoek']], mee: ['stok'], been: 'bloot', gang: 'stap' },
  ruiter:      { stof: ['meekrap', 'bruin'], hoofd: [['muts'], ['muts']], mantel: .8, been: 'kous' },
};
// namen uit de wereld (JOBS) en het spel die op een rol hierboven lijken
const ALIAS = { herderin: 'herder', netboeter: 'visser', visverkoper: 'visser', zoutwerker: 'visser', waterhalen: 'waterdrager', waterwachter: 'waterbouwer', poortwachter: 'wachter', kapelaan: 'priester', rentmeester: 'koopman', heer: 'koopman', vrouwe: 'koopman', kok: 'bakker', stalknecht: 'ezeldrijver', dienstmeid: 'wasvrouw', gast: 'handelaar', troubadour: 'speelman' };

function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const kies = (R, a) => a[Math.floor(R() * a.length) % a.length];
function verf(R, groep, sleet = 0) {   // een stof uit een verfgroep, telkens iets anders: tint, verzadiging, licht, sleet (vervaalt naar grijsbeige)
  const c = C(kies(R, STOF[groep])), hsl = {}; c.getHSL(hsl);
  c.setHSL((hsl.h + (R() - .5) * .04 + 1) % 1, Math.max(0, hsl.s * (.75 + R() * .5)), Math.min(.92, Math.max(.08, hsl.l * (.85 + R() * .3))));
  if (sleet > 0) c.lerp(C('#bdb3a0'), sleet);
  return c;
}

/* vorige = de kleren van voor 24 december, enkel om te vergelijken (?vorige in het adres) */
export const KLEED = { tuniek: !(typeof location !== 'undefined' && new URLSearchParams(location.search).has('vorige')) };
/* ---------- de beschrijving van één figuur: vast per id, binnen de regels van rol, leeftijd en geslacht ---------- */
export function figuur(wie = {}, id = 0) {
  const R = rng((id * 2654435761) ^ 0x5bd1e995);
  let rol = wie.rol || 'drager'; rol = ALIAS[rol] || rol; if (!ROL[rol]) rol = 'drager';
  const r = ROL[rol];
  const leeftijd = wie.leeftijd ?? (rol === 'kind' ? 4 + Math.floor(R() * 9) : rol === 'oudste' ? 60 + Math.floor(R() * 20) : 18 + Math.floor(R() * 40));
  const vrouw = wie.vrouw == null ? (R() < .45 ? 1 : 0) : wie.vrouw ? 1 : 0, bouwV = wie.bouw ?? R();
  const kind = leeftijd < 13, oud = leeftijd >= 60;
  // lengte en verhoudingen: kinderen kleiner met een groter hoofd; ouderen iets kleiner en krommer
  const volw = vrouw ? 1.56 + R() * .12 : 1.63 + R() * .15;
  const lengte = kind ? .78 + leeftijd * .066 + (R() - .5) * .06 : leeftijd < 17 ? volw * (.9 + (leeftijd - 13) * .025) : oud ? volw * (.97 - (leeftijd - 60) * .002) : volw;
  const breed = (vrouw ? .9 : 1) * (.86 + bouwV * .32) * (kind ? .92 : 1) * (oud ? .97 : 1);
  const hoofdS = kind ? 1.42 - leeftijd * .032 : 1 + (R() - .5) * .08;
  // kleding
  const nieuw = !!wie.nieuw;   // nieuwkomer (net van de boot): schone, kleurige kleren, schoenen, een mantel; rechtop, voorzichtig, kijkt rond
  const g1 = kies(R, r.stof), g2 = R() < .55 ? g1 : kies(R, r.stof), sleet = nieuw ? 0 : R() * .35 + (r.stof2 ? .15 * r.stof2 : 0);
  const romp = r.vast?.romp ? C(r.vast.romp) : verf(R, g1, sleet), rok = R() < .7 ? romp.clone().multiplyScalar(.94 + R() * .1) : verf(R, g2, sleet);
  const lang = r.lang ?? (vrouw && !kind ? 1 : 0), rokLang = lang ? .8 + R() * .06 : r.kort ? .3 + R() * .08 : .4 + R() * .1;
  const huid = HUID[Math.floor(R() * HUID.length)].clone().multiplyScalar(.94 + R() * .12);
  const haarK = oud || (leeftijd > 48 && R() < (leeftijd - 45) / 25) ? GRIJS[Math.floor(R() * GRIJS.length)].clone() : HAAR[Math.floor(R() * HAAR.length)].clone().multiplyScalar(.9 + R() * .25);
  const mouwBloot = R() < (r.mouw ?? .3);
  const bovenarm = romp.clone().multiplyScalar(.97), onderarm = mouwBloot ? huid.clone() : romp.clone().multiplyScalar(.92);
  const beenBloot = r.been === 'bloot' ? R() < .85 : R() < .2;
  const broek = verf(R, R() < .5 ? 'bruin' : R() < .5 ? 'grijs' : 'ongeverfd', .2), been = beenBloot ? huid.clone().multiplyScalar(r.modder ? .78 : .96) : broek;
  if (r.modder && beenBloot) been.lerp(C('#8a6a4a'), .35);
  // sporen van het werk: steenhouwers en pleisteraars wit tot aan de knieën, smid en kalkbrander zwarte handen
  const stof = ['steenkapper', 'groevewerker', 'pleisteraar', 'beeldhouwer', 'kalkbrander'].includes(rol), zwart = ['smid', 'kalkbrander'].includes(rol);
  if (stof) been.lerp(C('#e8e2d4'), .55);
  let hoofd = kies(R, r.hoofd[vrouw]); if (hoofd === 'haar' && vrouw) hoofd = 'haarLang';
  const hoofdK = r.vast?.hoofd ? C(r.vast.hoofd) : hoofd === 'haar' || hoofd === 'haarLang' ? haarK : hoofd === 'strohoed' ? C('#cdb47a').multiplyScalar(.85 + R() * .2) : hoofd === 'hoofddoek' ? verf(R, kies(R, ['ongeverfd', 'indigo', 'meekrap', 'zwart', 'wouw']), .1) : verf(R, kies(R, r.stof), .1);
  const baard = !vrouw && !kind && leeftijd > 17 && R() < .55, haarOnder = hoofd !== 'haar' && hoofd !== 'haarLang' && hoofd !== 'hoofddoek' && hoofd !== 'kap' && R() < .7;
  const mantel = nieuw && !kind ? verf(R, kies(R, ['indigo', 'meekrap', 'wouw', 'indigo']), 0) : R() < (r.mantel || 0) ? (r.vast?.mantel ? C(r.vast.mantel) : verf(R, kies(R, ['bruin', 'grijs', 'ongeverfd', 'zwart']), .1)) : null;
  const schort = R() < (r.schort || 0) ? (r.schortKleur ? C(r.schortKleur) : verf(R, kies(R, ['ongeverfd', 'bruin']), .2)) : null;
  const gordel = R() < (r.gordel ?? .6) ? verf(R, kies(R, ['bruin', 'meekrap', 'zwart', 'wouw', 'indigo']), .1) : null;
  const mee = [...(r.mee || [])]; if (oud && !mee.includes('stok') && R() < .7) mee.push('stok');
  // de gang: iedereen loopt een beetje anders
  const gang = oud ? 'oud' : kind ? 'huppel' : r.gang || 'stap';
  const stijl = { pas: (lengte / 1.7) * (gang === 'oud' ? .55 : gang === 'zwaar' ? .68 : gang === 'vlot' ? .82 : gang === 'huppel' ? .7 : .74) * (.92 + R() * .16),
    zwaai: (gang === 'oud' ? .18 : gang === 'zwaar' ? .22 : gang === 'huppel' ? .55 : .35) * (.75 + R() * .5), veer: (gang === 'huppel' ? .06 : gang === 'zwaar' ? .03 : .025) * (.7 + R() * .6),
    voorover: (oud ? .18 + (leeftijd - 60) * .008 : gang === 'zwaar' ? .06 : .02) + (R() - .5) * .04, wieg: (R() - .3) * .05, mank: R() < .04 ? .25 : 0,
    tempo: .8 + R() * .4, rechts: R() < .88 };   // rechtshandig
  if (nieuw) { been.copy(C('#4b3b2d').multiplyScalar(.85 + R() * .3)); stijl.voorover -= .03; stijl.pas *= .9; stijl.zwaai *= .8; }   // schoenen en beenwindsels; kleinere, voorzichtige passen
  if (zwart) onderarm.lerp(C('#2a2420'), .55);
  if (stof) { rok.lerp(C('#e8e2d4'), .3); onderarm.lerp(C('#e8e2d4'), .3); }
  return { id, rol, leeftijd, vrouw, kind, oud, nieuw, sluier: !!(KLEED.tuniek && vrouw && !kind && (id * 7 + 3) % 10 < 8), smal: !KLEED.tuniek ? 0 : kind ? .014 : vrouw ? .024 : 0, /* schouders smaller dan bij een man, in meter per kant */ tuniek: KLEED.tuniek, armBloot: mouwBloot, beenBloot, lengte, breed, hoofdS, rokLang, hoofd, haarOnder, baard, mantel, schort, gordel, mee, gang, stijl, werk: r.werk, tool: r.tool, vasteLast: r.last,
    kleur: { romp, rok, bovenarm, onderarm, been, dij: been.clone().lerp(rok, rokLang > .5 ? .6 : 0), tas: rok.clone().lerp(C('#6a5038'), .6), huid, haar: haarK, hoofd: KLEED.tuniek && vrouw && !kind && hoofd === 'hoofddoek' && (id * 5 + 1) % 7 < 5 ? C(['#cdbf9f', '#bfae8c', '#d6cbb0', '#a98f68', '#b9a98f'][id % 5]) /* een hoofddoek is meestal ongeverfd linnen */ : hoofdK } };
}

/* ---------- houdingen: hoeken per gewricht ---------- */
// h = { heupL, heupR, knieL, knieR, schL, schR, elL, elR, spreidL, spreidR, buig, zij, hoofdK, hoofdD, zak (bekken omlaag), rokZwaai, tool, last }
const VAST = { slaan: 'stok', maaien: 'sikkel', graven: 'spade', hameren: 'hamer' }, NIET = new Set(['roeien', 'doft', 'klimmen', 'neer', 'hurken', 'zagen', 'schuilen', 'staan', 'trekken', 'tillen', 'wachten', 'zitten', 'praten', 'dragen', 'spelen', 'kneden', 'vlechten', 'rapen', 'zaaien', 'wijzen', 'meten', 'hoeden', 'uitrusten']);
const OPBINDEN = new Set(['hakken', 'graven', 'rapen', 'zaaien', 'maaien', 'kneden', 'stapelen']);
const RUST = () => ({ heupL: 0, heupR: 0, knieL: 0, knieR: 0, schL: .05, schR: .05, elL: .15, elR: .15, spreidL: .13, spreidR: .13, buig: 0, zij: 0, hoofdK: 0, hoofdD: 0, zak: 0, toolRot: 0 });
const cyc = (t, f, o = 0) => { const u = t * f + o; return u - Math.floor(u); };
const glad = x => x * x * (3 - 2 * x);
function werkHouding(h, soort, t, f, s, p = {}) {
  const o = (f.id % 97) / 97, tp = s.tempo;
  switch (soort) {
    case 'hakken': case 'slaan': { // heffen (traag), slaan (snel), terug
      const u = cyc(t, (soort === 'slaan' ? .7 : .55) * tp, o), op = u < .6 ? glad(u / .6) : u < .72 ? 1 - glad((u - .6) / .12) : 0;
      const top = soort === 'slaan' ? 2.5 : 2.15, laag = soort === 'slaan' ? 1.6 : .55;
      h.schR = h.schL = laag + (top - laag) * op; h.elR = h.elL = .25 + op * .5; h.spreidL = h.spreidR = -.04 - .14 * op;
      h.buig = soort === 'slaan' ? -.05 + (1 - op) * .1 : .12 + (1 - op) * .35; h.heupL = .22; h.heupR = -.18; h.knieL = .15; h.knieR = .1; h.zak = .03 + (1 - op) * .03;
      h.toolRot = soort === 'slaan' ? 0 : 1.2; break; }
    case 'hameren': { const u = cyc(t, 1.4 * tp, o), op = u < .5 ? glad(u / .5) : 1 - glad((u - .5) / .5);
      h.schR = .7 + op * 1.1; h.elR = 1.2 - op * .5; h.schL = .7; h.elL = 1.1; h.buig = .25; h.heupL = .15; h.heupR = -.1; h.toolRot = 1.4; break; }
    case 'graven': { const u = cyc(t, .45 * tp, o), duw = u < .35 ? glad(u / .35) : u < .7 ? 1 : 1 - glad((u - .7) / .3), til = u > .35 && u < .7 ? glad((u - .35) / .35) : 0;
      h.buig = .2 + duw * .35 - til * .15; h.schR = .5 + til * .6; h.elR = .7; h.schL = .9 + til * .3; h.elL = .9; h.heupR = .35 * (1 - duw) + .05; h.knieR = .5 * (1 - duw); h.heupL = -.08; h.knieL = .15; h.toolRot = -.62 + til * .75; h.zak = .04 * duw; break; }
    case 'metselen': case 'stapelen': { // bukken naar de hoop, steen leggen op de muur
      const u = cyc(t, (soort === 'stapelen' ? .32 : .4) * tp, o), b = Math.sin(u * Math.PI * 2) * .5 + .5;
      h.buig = .25 + b * (soort === 'stapelen' ? .9 : .6); h.knieL = h.knieR = b * .5; h.heupL = h.heupR = b * .35; h.zak = b * .14;
      h.schL = h.schR = .8 + (1 - b) * .5; h.elL = h.elR = .7 - b * .3; h.spreidL = h.spreidR = .15; h.toolRot = 1.5; break; }
    case 'vlechten': { const u = t * 1.6 * tp + o * 6;
      h.buig = .12; h.schL = .95 + Math.sin(u) * .25; h.schR = .95 - Math.sin(u) * .25; h.elL = h.elR = 1.25; h.spreidL = h.spreidR = .25 + Math.cos(u) * .1; h.hoofdK = .3; break; }
    case 'rapen': { const u = cyc(t, .22 * tp, o), b = u < .7 ? glad(Math.min(1, u / .2)) : 1 - glad((u - .7) / .3);
      h.buig = b * 1.15; h.knieL = h.knieR = b * .45; h.heupL = h.heupR = b * .3; h.zak = b * .12; h.schR = .25 + b * .4 + Math.sin(t * 3 + o) * .1 * b; h.elR = .2; h.schL = .3; h.elL = .9; h.hoofdK = b * .2; break; }
    case 'zaaien': { const u = t * 1.1 * tp + o * 6;   // de hand zwaait in een boog uit de zak
      h.schR = .9 + Math.sin(u) * .35; h.spreidR = .3 + Math.sin(u) * .45; h.elR = .35; h.schL = .3; h.elL = 1.4; h.buig = .1; h.toolRot = 0; break; }
    case 'maaien': { const u = t * 1.2 * tp + o * 6;
      h.buig = .55; h.knieL = h.knieR = .3; h.zak = .07; h.schR = .7; h.spreidR = .1 + Math.sin(u) * .6; h.elR = .3; h.schL = .9; h.elL = .6; h.spreidL = .3; h.toolRot = 0; break; }
    case 'hoeden': { const u = t * .25 + o * 9; // leunt op de stok, kijkt rond
      h.schR = .55; h.elR = .9; h.spreidR = .12; h.schL = .1; h.elL = .4; h.heupL = .06; h.hoofdD = Math.sin(u) * .7; h.buig = s.voorover + .04; break; }
    case 'kneden': { const u = t * 1.8 * tp + o * 6;   // leem trappen en kneden: gehurkt, de handen duwen beurtelings
      h.zak = .22; h.knieL = h.knieR = .9; h.heupL = h.heupR = .7; h.buig = .45; h.schL = .8 + Math.max(0, Math.sin(u)) * .4; h.schR = .8 + Math.max(0, -Math.sin(u)) * .4; h.elL = h.elR = .5; h.hoofdK = .3; break; }
    case 'wachten': case 'zitten': { // op de grond of een steen, armen op de knieën
      h.zak = .48; h.heupL = h.heupR = 1.45; h.knieL = 1.5; h.knieR = 1.35; h.spreidL = h.spreidR = .12; h.schL = h.schR = .7; h.elL = h.elR = .7; h.buig = .2 + Math.sin(t * .3 + o * 5) * .04; h.hoofdD = Math.sin(t * .17 + o * 7) * .5; break; }
    case 'neer': { h.buig = .14 + Math.sin(t * .3 + o * 5) * .02; h.schL = h.schR = .5; h.elL = h.elR = .7; h.spreidL = h.spreidR = .15; h.hoofdD = Math.sin(t * .17 + o * 7) * .3; break; }   // op de grond zitten: zie rust.js
    case 'hurken': { h.buig = .5 + Math.sin(t * .7 + o * 5) * .03; h.schL = h.schR = .8; h.elL = h.elR = .5; h.hoofdK = .12; break; }
    case 'praten': { const u = t * 1.3 + o * 7, g = Math.max(0, Math.sin(u * .4));
      h.schR = .3 + g * .6 + Math.sin(u * 2) * .1 * g; h.elR = .6 + g * .7; h.spreidR = .15; h.schL = .1; h.elL = .3; h.hoofdK = Math.sin(u * 1.7) * .08; h.hoofdD = Math.sin(u * .23) * .4; break; }
    case 'wijzen': { const u = cyc(t, .12, o), w2 = u < .45 ? glad(Math.min(1, u / .1)) * (u < .4 ? 1 : glad((.45 - u) / .05)) : 0;
      h.schR = .2 + w2 * 1.35; h.elR = .3 - w2 * .25; h.spreidR = .1 + w2 * .2; h.schL = .05; h.elL = .3; h.hoofdD = w2 * .35; break; }
    case 'meten': { const u = cyc(t, .25, o), b = Math.sin(u * Math.PI * 2) * .5 + .5;
      h.buig = .3 + b * .6; h.schL = h.schR = .4 + b * .5; h.elL = h.elR = .3; h.knieL = h.knieR = b * .3; h.zak = b * .06; break; }
    case 'rijden': { h.zak = .5; h.heupL = h.heupR = .55; h.knieL = h.knieR = 1.0; h.beenSpreid = .35; h.schL = h.schR = .55; h.elL = h.elR = .9; h.buig = .05; h.rokZwaai = .3; break; }
    case 'dragen': { h.schL = h.schR = .9; h.elL = h.elR = 1.0; h.buig = .08; break; }
    case 'roeien': { const q = p.slag ?? .5;   // op de doft, gezicht naar achter: naar voren reiken (q = 1), dan achterover trekken; de handen volgen de riem (p.greep)
      h.zak = .48; h.heupL = h.heupR = 1.4 + q * .08; h.knieL = h.knieR = .7 + q * .12; h.spreidL = h.spreidR = .12; h.buig = -.2 + q * .68; h.schL = h.schR = .9; h.elL = h.elR = .6; h.hoofdK = q * .15 - .05; break; }
    case 'doft': { h.zak = .48; h.heupL = h.heupR = 1.42; h.knieL = 2.18; h.knieR = 2.1; h.spreidL = h.spreidR = .1; h.schL = h.schR = .62; h.elL = h.elR = .85; h.buig = .1 + Math.sin(t * .4 + o * 5) * .04; h.hoofdD = Math.sin(t * .23 + o * 7) * .6; break; }   // op een doft in een boot: de voeten onder de bank
    case 'klimmen': { const u = Math.sin(t * 5 + o * 6);   // touwladder: handen en voeten beurtelings
      h.schL = 1.75 + u * .4; h.schR = 1.75 - u * .4; h.elL = .9 - u * .3; h.elR = .9 + u * .3; h.spreidL = h.spreidR = .1; h.buig = .08; h.hoofdK = -.1; break; }
    case 'schuilen': { h.zak = .06; h.knieL = h.knieR = .3; h.heupL = h.heupR = .2; h.buig = .3 + Math.sin(t * 1.7 + o * 9) * .03; h.schL = .75; h.schR = .7; h.elL = 2.0; h.elR = 1.9; h.spreidL = h.spreidR = -.25; h.hoofdK = .2; h.hoofdD = Math.sin(t * .5 + o * 20) * .5; break; }   // armen rond het lijf, schouders op
    case 'staan': break;
    case 'uitrusten': { const u = Math.sin(t * 2.1 + o * 9);   // even op adem komen onder een zware last: handen op de dijen, de rug beweegt mee
      h.buig = .6 + u * .035; h.schL = h.schR = .78; h.elL = h.elR = .12; h.spreidL = h.spreidR = .1; h.zak = .05; h.hoofdK = -.15 + u * .03; h.stand = .06; break; }
    case 'zagen': { const u = Math.sin(t * 2.6 * tp + o * 6);   // trekzaag met twee: voorovergebogen, beide handen aan het handvat, duwen en trekken
      h.buig = .5 + u * .08; h.knieL = .35; h.knieR = .2; h.heupL = .45; h.heupR = .1; h.zak = .1; h.schL = h.schR = .95 + u * .35; h.elL = h.elR = .55 - u * .35; h.spreidL = h.spreidR = .05; h.hoofdK = .25; break; }
    case 'trekken': { const u = cyc(t, .9 * tp, o), ruk = u < .25 ? glad(u / .25) : 1 - glad((u - .25) / .75);   // een struik uittrekken: gehurkt, armen laag naar voren, met rukken achterover
      h.zak = .18 - ruk * .06; h.knieL = h.knieR = .75 - ruk * .3; h.heupL = h.heupR = .6 - ruk * .25; h.buig = .55 - ruk * .75; h.schL = h.schR = 1.05 - ruk * .2; h.elL = h.elR = .15; h.spreidL = h.spreidR = .12; h.hoofdK = -.1 * ruk; break; }
    case 'tillen': { const u = Math.min(1, p.til ?? 1);   // samen een stam optillen: diep door de knieën, handen onder de stam
      h.zak = .25 * (1 - u); h.knieL = h.knieR = 1.0 * (1 - u) + .05; h.heupL = h.heupR = .8 * (1 - u); h.buig = .55 * (1 - u) + .05; h.schL = h.schR = .5 + u * 2.2; h.elL = h.elR = .4 + u * .9; h.spreidL = h.spreidR = .15; break; }
    default: break;
  }
}

/* ---------- het systeem: alle delen als instanced meshes ---------- */
/* Kamp: alle delen van alle mensen en dieren zitten in één BatchedMesh, dus één tekenopdracht voor het hele kamp. extra = vormen van dieren en losse stukken. */
/* de gang van een mens (gang.js): een hele cyclus is twee passen. Paslengte 0,79 m bij 5 km/u (Sensors 2023, 23, 609); met een last korter en langer op twee voeten;
   bergop iets langere, bij steil klimmen en bergaf kortere passen (Leroux e.a. 2002). Een voet staat ongeveer 62 % van de tijd (algemene kennis). */
export function gangMens(f) { const L = f.lengte / 1.7, uit = { L: 1, b: .62, hoog: .06, o: [0, .5] }, oud = f.gang === 'oud', z = ZH * L * (oud ? 1.25 : 1); return { poten: [{ x: .012 * L, z: -z }, { x: .012 * L, z }], draai: 5, klim: .78 * L, tol: .06 * L, lang: .35, v0: .75, hoog: .07 * L, zwaai: .42, duurmax: .9, vooraf: uit => mengBasis(uit, uit.s || {}, L), voort: u => kr17(aanzet(u), basisNu.s), hef: () => 0, staan: (n, vorig) => kiesStand(f, n, vorig, L), dwars: h => 1.05 * gl(.4, .62, -h), kant: (n, s) => f.mee.includes('stok') || s?.leidt ? -1 : hash(f.id, n, 11) < .5 ? -1 : 1, sta: (s, i, dw) => { if (Math.abs(dw) > .02) return [0, (i ? 1 : -1) * .06 * L * Math.min(1, Math.abs(dw))]; const w = BREED[s.werk] || s.breed; return w ? [(i ? -w[0] : w[0]) * L, (i ? w[1] : -w[1]) * L] : null; },
  regel(v, h, s) { const st = Math.min(.6, Math.abs(h)), last = s.last ? 1 : 0, r = v / 1.39 / Math.sqrt(L); uit.L = 1.56 * L * Math.max(.35, r ** .55) * (oud ? .82 : f.gang === 'huppel' ? .92 : 1) * (1 - .07 * last) * (h > 0 ? 1 + Math.min(.03, h * .3) - Math.max(0, h - .15) * .9 : 1 - st * .8) * (s.ren ? 1.12 : 1); uit.b = s.ren ? .38 : Math.min(.76, .62 + .05 * last + .06 * st + (oud ? .05 : 0) + .05 * Math.max(0, 1 - r)); { /* echt steil: korte, trage passen, lang op twee voeten */ const q = gl(.38, .6, Math.abs(h)); if (q) { uit.L = mix(uit.L, .68 * L * Math.max(.6, (v / .45) ** .6), q); uit.b = mix(uit.b, .7, q); } } uit.hoog = L * (.05 + (s.ren ? .09 : 0) + Math.max(0, h) * .22 + (f.gang === 'huppel' ? .02 : 0)); return uit; } }; }
/* hoe breed staan de voeten bij het werk: [voor en achter, extra opzij] */
const BREED = { hakken: [.17, .05], slaan: [.17, .05], graven: [.18, .03], hameren: [.1, .03], maaien: [.16, .08], zagen: [.22, .04], trekken: [.12, .06], tillen: [.05, .06], stapelen: [.08, .05], metselen: [.08, .05], kneden: [0, .07], rapen: [.07, .03], uitrusten: [.04, .06], hoeden: [.05, .03], vlechten: [.03, .02] }, ZIT = { roeien: 1, doft: 1, zitten: 1, wachten: 1, rijden: 1, neer: 1 };
/* de basis: een mengsel van opnames volgens snelheid en helling (gangdata.js), één keer per persoon per beeld berekend */
const CH = ['knie', 'voet', 'nik', 'byaw', 'brol', 'tyaw', 'trol', 'kop', 'abd', 'sch', 'el', 'bz', 'bx', 's', 'lift'], basisNu = { klein: 1, x0: 0, ...Object.fromEntries(CH.map(c => [c, new Float32Array(c === 's' || c === 'lift' ? 17 : 32)])) }; for (let i = 0; i < 17; i++) basisNu.s[i] = i / 16;
const zacht = x => { const t = Math.max(0, Math.min(1, x)); return t * t * t * (t * (6 * t - 15) + 10); }, zachtMax = (v, m, k) => m + k * Math.log1p(Math.exp(Math.min(40, (v - m) / k))), kr17 = (u, A) => { const f = Math.max(0, Math.min(15.9999, u * 16)), i = f | 0, w = f - i, a = A[Math.max(0, i - 1)], b = A[i], c = A[i + 1], d = A[Math.min(16, i + 2)]; return b + .5 * w * (c - a + w * (2 * a - 5 * b + 4 * c - d + w * (3 * (b - c) + d - a))); };
/* de enkel vertrekt met de snelheid die hij al had bij het afrollen */
const aanzet = u => u - .55 * u * (1 - u) ** 4;
const B2 = (kan, F, rauw) => { const A = basisNu[kan], f = (F - Math.floor(F)) * 32, i = f | 0, w = f - i, a = A[(i + 31) & 31], b = A[i & 31], c = A[(i + 1) & 31], d = A[(i + 2) & 31]; return (b + .5 * w * (c - a + w * (2 * a - 5 * b + 4 * c - d + w * (3 * (b - c) + d - a)))) * (rauw ? .001 : .0017453); };
function mengBasis(G, p, L) { const v = G.v / Math.sqrt(L), h = Math.max(-.32, Math.min(.36, G.h)), W = {}; const sn = zacht((v - .95) / .25), vl = zacht((v - 1.18) / .32), ren = p.ren ? zacht((v - 1.7) / .8) : 0; W.traag = 1 - sn; W.gewoon = sn * (1 - vl); W.vlot = sn * vl; const op = zacht(h / .19), op3 = zacht((h - .17) / .09), af = Math.max(0, Math.min(1.35, -h / .2)); for (const k in W) W[k] *= (1 - op) * (1 - af); W.op2 = op * (1 - op3); W.op3 = op * op3; W.af = af; for (const k in W) W[k] *= 1 - ren; W.ren = ren; const E = Object.entries(W).filter(e => e[1]); for (const c of CH) { const A = basisNu[c]; A.fill(0); for (const [k, w] of E) { const D = GANGDATA[k][c], q = c === 's' || c === 'lift' ? w * .001 : w; for (let i = 0; i < A.length; i++) A[i] += D[i] * q; } } basisNu.x0 = 0; let l = 0; for (const [k, w] of E) { basisNu.x0 += GANGDATA[k].x0 * w; l += GANGDATA[k].L * w; } basisNu.klein = Math.min(1.1, .35 + .65 * (G.L || 1.4) / L / .8 / l); }
const BEEN_L = [Math.hypot(BEEN.P[0] - BEEN.K[0], BEEN.P[1] - BEEN.K[1]), Math.hypot(BEEN.K[0] - BEEN.A[0], BEEN.K[1] - BEEN.A[1])], mix = (a, b, t) => a + (b - a) * t, tmpK = new THREE.Color(), I4 = new THREE.Matrix4(), LX = new THREE.Matrix4(), LY = new THREE.Matrix4(), LZ = new THREE.Matrix4(), kl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), gl = (a, b, v) => glad(kl((v - a) / (b - a)));
/* knie in de ruimte: P heup, A enkel, pool = kant waar de knie naartoe wijst */
const knie3 = (P, A, pl) => { const d = [A[0] - P[0], A[1] - P[1], A[2] - P[2]], l0 = Math.hypot(...d) || 1e-3, [p, q] = BEEN_L, l = Math.max(Math.abs(p - q) + .02, Math.min(p + q - .002, l0)), e = d.map(v => v / l0), u = (l * l + p * p - q * q) / (2 * l), h = Math.sqrt(Math.max(0, p * p - u * u)), s = pl[0] * e[0] + pl[1] * e[1] + pl[2] * e[2], n = pl.map((v, i) => v - s * e[i]), m = Math.hypot(...n) || 1; return P.map((v, i) => v + e[i] * u + n[i] / m * h); };
export function maakFiguren({ max = 700, mens = 14, fijn = 1, mat, extra = {}, dichtbij = null } = {}) {
  mat = mat || new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  if (!mat.userData.korrel) { mat.userData.korrel = 1; const oud = mat.onBeforeCompile; mat.onBeforeCompile = (sh, g) => { oud?.call(mat, sh, g); if (!sh.uniforms.uRuis) sh.uniforms.uRuis = U.uRuis; const F = sh.fragmentShader; sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vLok, vLn;\nvoid main() { vLok = position; vLn = normal;'); sh.fragmentShader = F.replace('void main() {', `varying vec3 vLok, vLn; ${/sampler2D uRuis/.test(F) ? '' : 'uniform sampler2D uRuis;'}\nvoid main() {`).replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 a = abs(vLn); a /= a.x + a.y + a.z + 1e-4; vec2 k1 = vec2(3.1, 2.2), k2 = vec2(17., 11.); float g1 = texture2D(uRuis, vLok.zy * k1).r * a.x + texture2D(uRuis, vLok.xy * k1).r * a.z + texture2D(uRuis, vLok.xz * k1).r * a.y, g2 = texture2D(uRuis, vLok.zy * k2).g * a.x + texture2D(uRuis, vLok.xy * k2).g * a.z + texture2D(uRuis, vLok.xz * k2).g * a.y; diffuseColor.rgb *= .62 + .42 * g1 + .34 * g2; }'); }; }   // korrel op al het losse gerei, zodat een kruik of steel van dichtbij niet glad en leeg oogt
  const M = {}, vorm = Object.entries({ ...VORM, ...(ver.mantel ? { mantelN: verMantel } : {}), ...extra }).map(([k, f]) => [k, f()]), nv = vorm.reduce((s, [, g]) => s + g.attributes.position.count, 0), B = new THREE.BatchedMesh(max, nv, 0, mat), group = new THREE.Group();
  for (const [k, g] of vorm) M[k] = { id: B.addGeometry(g) }; B.sortObjects = B.perObjectFrustumCulled = B.frustumCulled = false; B.castShadow = B.receiveShadow = true; group.add(B); const lijf = maakMensen(mens, fijn), lijfN = KLEED.tuniek ? maakMensenNieuw(mens, fijn) : null; group.add(lijf.mesh); if (lijfN) group.add(lijfN.mesh); const nabij = dichtbij && maakNabij(dichtbij); if (nabij) { group.add(nabij.groep); zetHoeden(k => { FIJN = 2; const g = VORM[k](); FIJN = 1; return g; }); nabij.aan(); } const vlek = maakVlekken(mens * 3); group.add(vlek.mesh); const dekens = maakDekens(); group.add(dekens.groep); let dekDt = .016;
  for (let i = 0; i < max; i++) { B.addInstance(0); B.setColorAt(i, C('#fff')); B.setVisibleAt(i, false); }
  metVuur(mat); let n = 0, was = 0, rang = -1;
  const a = new THREE.Matrix4(), b = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
  const root = new THREE.Matrix4(), bekken = new THREE.Matrix4(), romp = new THREE.Matrix4(), hoofdM = new THREE.Matrix4(), tmp = new THREE.Matrix4(), tmp2 = new THREE.Matrix4(), hand = [new THREE.Matrix4(), new THREE.Matrix4()];
  const zet = (naam, m, kleur) => { if (n >= max) return -1; const i = n++; B.setGeometryIdAt(i, M[naam].id); B.setMatrixAt(i, m); B.setColorAt(i, kleur); if (i >= was) B.setVisibleAt(i, true); return i; };
  // kind = ouder × verschuiving × draaiing (z = voor/achter zwaaien, x = opzij spreiden) × schaal
  const lid = (uit, ouder, x, y, z, rz, rx = 0, ry = 0, sx = 1, sy = 1, sz = 1) => {
    e.set(rx, ry, rz, 'YXZ'); q.setFromEuler(e); b.compose(v.set(x, y, z), q, s3.set(sx, sy, sz)); return uit.multiplyMatrices(ouder, b);
  };
  const ruimten = { i: new THREE.Matrix4(), r: new THREE.Matrix4(), h: new THREE.Matrix4(), b: new THREE.Matrix4(), g: new THREE.Matrix4() }, arm1 = new THREE.Matrix4(), arm2 = new THREE.Matrix4();
  const LASTK = Object.fromEntries(Object.entries(LAST).map(([k, c]) => [k, C(c)])), HOUT = C('#7a5e44'), WIT = C('#ffffff'), ZAK = C('#bfa77a'), MAND = C('#b49a6a'), LAT = C('#a08460'), GEREED = C('#ffffff').lerp(C('#7a5e44'), .68);
  function begin() { n = 0; vuurBegin(); lijf.begin(); lijfN?.begin(); nabij?.begin(); vlek.begin(); dekens.begin(); }
  const tmpI = new THREE.Matrix4();
  /* een hand op een vast punt van het gereedschap: schouder en pols liggen vast, de elleboog zakt naar buiten en naar achter */
  const zm = new THREE.Matrix4(), vS = new THREE.Vector3(), vT = new THREE.Vector3(), vE = new THREE.Vector3(), vP = new THREE.Vector3(), vH = new THREE.Vector3();
  function grijp(li, k, zb, Z, bx) { const z = k ? 1 : -1, hs = HEUP + SCHOUDER, l1 = BOVENARM, l2 = ONDERARM - .055; tmpI.copy(root).invert().multiply(romp); vS.set(0, SCHOUDER, zb * ZS).applyMatrix4(tmpI); zm.makeRotationY(Z.hoek).setPosition(bx * .5, Z.op, 0); vH.set(...greep[k ? 'R' : 'L']).applyMatrix4(zm); vP.set(-.35, -.75, z * .6).applyMatrix4(new THREE.Matrix4().extractRotation(tmpI));
    vT.copy(vH); vT.y += .06; vT.addScaledVector(vE.subVectors(vS, vH).normalize(), .035); let d = vE.subVectors(vT, vS).length(); const dm = l1 + l2 - .004; if (d > dm) { vT.copy(vS).addScaledVector(vE, dm / d); d = dm; } vE.normalize(); const u = (d * d + l1 * l1 - l2 * l2) / (2 * d), q2 = Math.sqrt(Math.max(0, l1 * l1 - u * u)); vP.addScaledVector(vE, -vP.dot(vE)).normalize(); const el = vS.clone().addScaledVector(vE, u).addScaledVector(vP, q2), S = vS.toArray(), T = vT.toArray(), El = el.toArray(), pz = z * ZS;
    lijf.bot(li, BOT.armL1 + k * 2, tmp.multiplyMatrices(root, botM(tmp2, 0, hs, 0, hs - l1, pz, S, El))); lijf.bot(li, BOT.armL2 + k * 2, tmp.multiplyMatrices(root, botM(tmp2, 0, hs - l1, .004, hs - l1 - l2, pz, El, T))); const V2 = [mix(T[0], vH.x, 1.6), mix(T[1], vH.y, 1.6), mix(T[2], vH.z, 1.6)]; lijf.bot(li, BOT.handL + k, tmp.multiplyMatrices(root, botM(tmp2, .004, hs - l1 - l2, .01, hs - l1 - l2 - .09, pz, T, V2))); }
  const VL = new Map(), vloeiVan = f => { let q = VL.get(f.id); if (!q) VL.set(f.id, q = { v: maakVloei(), m: maakMimiek(f), d: maakDeining(f.id), vt: [0, 0, 0, 0] }); return q; };
  function teken(f, p) {
    const s = f.stijl, t = p.t || 0, h = RUST(), mwS = p.werk ? zacht(p.meng ?? 1) : 0, lm = zacht(p.lm ?? 1);
    /* p.gang = de stand uit gang.js: waar staan de voeten, hoe ver in de cyclus, welke helling */
    const G = p.gang, ga = G.ga, nb = nabij?.kies(f, G.x, G.y, G.z), teen = [0, 0], VQ = vloeiVan(f), { v: VS, m: gezicht } = VQ, BK = p.werk === 'doft' || p.werk === 'zitten' ? bankHouding(f, p.zitplek || G, t, p.last) : null, bkz = p.rand || (f.id & 1 ? 1 : -1); VS.rem = BK ? .55 : 1; VS.begin(t, `${p.werk || ''}|${BK ? BANK.indexOf(BK) : ''}|${p.bezig || ''}|${p.klus?.naam || ''}|${p.maai != null}`, G);
    const dr = p.last && (!p.werk || p.werk === 'dragen' || p.werk === 'uitrusten') ? kiesDraag(f, p.last) : null, neer = p.werk === 'uitrusten' && dr?.wijze === 'schouder' ? zacht(p.meng ?? 1) : 0;
    if ((G.klim || 0) < .5) { const Lf = f.lengte / 1.7, c0 = Math.cos(G.a), s0 = Math.sin(G.a), ligt = p.werk && ZIT[p.werk] ? mwS : 0; for (const v of G.voet) { const y0 = v.y; if (v.u >= 0 && G.grond) { const x = v.x - G.x, z = v.z - G.z; v.y = G.y + G.grond(x * c0 + z * s0, -x * s0 + z * c0) + (v.k || 0) * Math.sin(Math.PI * v.u) ** 2 * .9; } const q = .045 * Lf; vlek.voet({ ...v, x: v.x + Math.cos(v.a || 0) * q, z: v.z + Math.sin(v.a || 0) * q }, .20 * Lf, .105 * Lf, (SNEEUW.value > .05 ? .5 : .8) * (p.deken && ligt > .3 ? 0 : 1)); if (!ligt) vlek.stap(v, v.x + Math.cos(v.a || 0) * q, v.y, v.z + Math.sin(v.a || 0) * q, v.gx || 0, v.gz || 0, v.a || 0, .185 * Lf, .085 * Lf); v.y = y0; } vlek.zet(G.x, G.y, G.z, (G.h || 0) * c0, (G.h || 0) * s0, G.a, (.42 + .1 * ligt) * Lf, (.36 + .1 * ligt) * Lf, (.42 + .3 * ligt) * (p.deken && ligt > .3 ? .12 : 1)); }
    mengBasis(G, p, f.lengte / 1.7); const C = G.fi * Math.PI * 2, sn = Math.cos(C - .35), fase = v => v.u >= 0 ? STAND + (1 - STAND) * v.u : v.q * STAND, fL = G.fi - Math.floor(G.fi), fR = (fL + .5) % 1, klein = basisNu.klein, hl = kl(G.h, -.8, .8) * ga, steil = Math.abs(hl), op = Math.max(0, hl), af = Math.max(0, -hl); let veer = 0;
    /* echt steil: dw = hoe ver het lijf dwars staat, dal = de kant van het dal (1 rechts), laag = zo steil dat de hand de grond zoekt; kl1, kl2 = steil klimmen: handen op de dijen, dan op de grond */
    const dw = Math.min(1, Math.abs(G.dw || 0) / 1.05) * zacht(ga * 5), dal = (G.dw || 0) < 0 ? 1 : 0, dz = dal ? 1 : -1, laag = dw * gl(.68, .92, -G.h), ga2 = zacht(ga * 2.4), kli = zacht(G.klim || 0), kl1 = Math.max(kli, ga2 * gl(.58, .78, G.h)), kl2 = Math.max(kli, ga2 * gl(.78, .96, G.h)), rots = Math.max(0, Math.min(1, (G.h - .8) / .5)) * kli;   // kli: klauteren met handen en voeten (levend.js)
    if (ga > 0) { const zw = s.zwaai * ga;
      /* bovenlijf uit de opname (gangdata.js), elk met zijn eigen armzwaai; bergop voorover, met een last meer in de knieën en minder armzwaai */
      const F = fL, k = ga * klein * (1 - .8 * dw) * (1 - .5 * kl1), st2 = Math.min(1, s.zwaai / .35), wd = p.last ? .55 : 1; h.schL = mix(.05, B2('sch', F) * (.55 + .45 * st2) + .04, ga); h.schR = mix(.05, B2('sch', fR) * (.55 + .45 * st2) + .04, ga); h.elL = mix(.15, B2('el', F), ga); h.elR = mix(.15, B2('el', fR), ga); h.spreidL = .13 + B2('abd', F) * .6 * k; h.spreidR = .13 + B2('abd', fR) * .6 * k;
      h.bdraai = B2('byaw', F) * k * wd; h.draai = B2('tyaw', F) * k * wd; h.bzij = -B2('brol', F) * k * wd; h.zij = -B2('trol', F) * k * wd + Math.sin(C - .35) * s.wieg * .5 * ga; h.zijd = B2('bz', F, 1) * .8 * k * .8; h.dx = B2('bx', F, 1) * .8 * k;
      h.buig = s.voorover * (.6 + .4 * ga) + (B2('nik', F) * (1 - .7 * Math.min(.5, op)) + .02 + (p.last ? .05 : 0)) * ga; h.hoofdK += B2('kop', F) * k * .5 - op * .3 + af * .25; h.spreidL += af * .35; h.spreidR += af * .35; const zw2 = (1 + op * .4) * (1 - .75 * dw) * (1 - .5 * kl1); h.schL *= zw2; h.schR *= zw2;
      if (f.gang === 'huppel' && (f.id & 3) === 0 && !p.last) veer = Math.max(0, Math.sin(C * 2)) * .035 * ga;
      if (!p.blik) h.hoofdD = kl(G.bocht, -.6, .6) * -.6;
      if (dw) { /* dwars de helling af: diep door de knieën, de arm aan de dalkant uit voor het evenwicht, de blik naar waar de voet komt */ const D = dal ? 'R' : 'L', U2 = dal ? 'L' : 'R', stap1 = Math.sin(C + (dal ? 0 : Math.PI)); h.buig = mix(h.buig, .24 + .14 * laag, dw); h.zij = mix(h.zij, dz * -(.06 + .34 * laag + .05 * stap1), dw); h.bzij = mix(h.bzij, dz * -(.02 + .1 * laag), dw); h.zijd = mix(h.zijd, dz * (.02 * stap1 - .015), dw); h['spreid' + D] = mix(h['spreid' + D], .62 + .16 * stap1, dw); h['sch' + D] = mix(h['sch' + D], .3 + .12 * stap1, dw); h['el' + D] = mix(h['el' + D], .55, dw); h['spreid' + U2] = mix(h['spreid' + U2], .42, dw); h['sch' + U2] = mix(h['sch' + U2], .35 - .1 * stap1, dw); h['el' + U2] = mix(h['el' + U2], .75, dw); h.hoofdD = mix(h.hoofdD, dz * -.62, dw); h.hoofdK += .22 * dw; h.draai = mix(h.draai, dz * -.16, dw); }
      if (kl1) { h.buig += (.5 + .4 * kl2) * kl1; h.hoofdK -= .3 * kl1 + .2 * kl2; } if (f.nieuw) h.hoofdD = Math.sin(t * .55 + f.id) * .65;
    }
    if (kli) { /* tegen de rots: het lijf evenwijdig met de helling, het gewicht wiegt boven de voet die staat, de blik naar de volgende greep of tussen de voeten door */ const b = (1.5708 - Math.atan(Math.max(.5, G.h))) * .92, wg = Math.sin(C) * ga, daalt = Math.max(0, -(G.rx ?? 1)); h.buig = mix(h.buig, b, kli); h.zij = mix(h.zij, .07 * wg, kli); h.bzij = mix(h.bzij ?? 0, -.05 * wg, kli); h.zijd = mix(h.zijd || 0, .035 * wg, kli); h.hoofdK = mix(h.hoofdK, .25 - .35 * (1 - daalt) + .12 * Math.sin(t * .9 + f.id), kli); h.hoofdD = mix(h.hoofdD, .3 * wg + .55 * daalt * Math.sign(Math.sin(t * .5 + f.id)), kli); h.draai = mix(h.draai || 0, .1 * wg, kli); }
    const stil = 1 - ga; if (f.rol === 'begeleider' && !p.leidt) { h.schL = mix(h.schL, -.55, stil); h.schR = mix(h.schR, -.55, stil); h.elL = mix(h.elL, 1.3, stil); h.elR = mix(h.elR, 1.3, stil); h.spreidL = mix(h.spreidL, .15, stil); h.spreidR = mix(h.spreidR, .15, stil); h.hoofdD += Math.sin(t * .15 + f.id) * .5 * stil; h.hoofdK += .15 * zacht((Math.sin(t * .4) - .6) / .35) * stil; }   // stilstaan, handen op de rug, kijken
    else { /* staan: ademen, het gewicht nu en dan van het ene been op het andere, rondkijken */ const adem = Math.sin(t * 1.4 + f.id) * .012, wip = Math.sin(t * .23 + f.id * 1.7), w2 = wip * wip * wip; h.schL += adem * stil; h.schR += adem * stil; h.hoofdD += (Math.sin(t * .2 + f.id) * .25 + Math.sin(t * .47 + f.id * 2) * .12) * stil * (p.last || p.werk ? 1 : .2) /* de rest komt uit de opname, zie rust.js */; const sw = (G.sw || 0) * stil * (1 - mwS); if (G.sw === undefined) { h.zijd = (h.zijd || 0) + w2 * .05 * stil; h.zij += w2 * .04 * stil; } else { /* op één been: de heup schuift boven het standbeen, het bekken zakt naar het vrije been, de borst gaat terug om in evenwicht te blijven, en de armen hangen elk anders */ const a = Math.abs(sw), z = Math.sign(sw); h.zijd = (h.zijd || 0) + sw * .062; h.bzij = (h.bzij ?? h.zij) + sw * .105; h.zij += -sw * .045 + .012 * Math.sin(t * .9 + f.id * 2) * stil; h.draai = (h.draai || 0) + sw * .07; h.buig += .02 * a; const S1 = z > 0 ? 'R' : 'L', V1 = z > 0 ? 'L' : 'R'; h['spreid' + S1] -= .03 * a; h['el' + S1] += .16 * a; h['sch' + S1] -= .07 * a; h['spreid' + V1] += .05 * a; h['sch' + V1] += .05 * a; h['el' + V1] += .05 * a; h.elL += .10 * hash(f.id, 95) * stil; h.elR += .10 * hash(f.id, 96) * stil; } }
    // de stok van een oudere of herder: rechterhand voor zich, de stok tikt mee met de linkervoet
    const opRug = kli > .45 && f.mee.includes('stok') && !p.leidt, stok = f.mee.includes('stok') && (!p.werk || mwS < .35) && !p.leidt && !opRug && !(p.klus?.w > .3);   // klauteren: de stok gaat op de rug, beide handen vrij
    if (p.leidt) { const q = p.leidt === true ? 1 : p.leidt; h.schR = mix(h.schR, .3 + h.schR * .15, q); h.elR = mix(h.elR, .95, q); h.spreidR = mix(h.spreidR, .16, q); h.hoofdD -= .2 * (1 - ga) * q; }   // het leidtouw in de rechterhand
    if (stok) { h.schR = .5 + sn * .14 * ga; h.elR = .75; h.spreidR = .12; }
    // dragen: de draagwijze volgt uit de last en de drager
    if (dr) { const h0 = { ...h };
      const kant = f.stijl.rechts ? 'R' : 'L', ander = kant === 'R' ? 'L' : 'R';
      if (dr.wijze === 'hoofd') { h.buig = Math.min(h.buig, .02); h.hoofdD = 0; h.hoofdK = 0; h.schL *= .6; h.schR *= .6; }   // hoofd recht, de rest beweegt eronder; de handen: zie verder
      else if (dr.wijze === 'schouder') { h['sch' + kant] = mix(2.3, .75, neer); h['el' + kant] = mix(2.35, .75, neer); h['spreid' + kant] = mix(.1, .3, neer); h.buig += .1 * (1 - neer); h.zij += .06 * (kant === 'R' ? 1 : -1) * (1 - neer); }
      else if (dr.wijze === 'rug') { h.buig += .38; h.hoofdK = -.25; h.schL = h.schL * .4 + .25; h.schR = h.schR * .4 + .25; h.elL = h.elR = .5; h.zak += .02; }   // band over het voorhoofd: voorover, ogen op de grond, armen los
      else if (dr.wijze === 'buik') { h.schL = h.schR = .1; h.elL = h.elR = 1.3; h.spreidL = h.spreidR = .02; h.buig -= .08; }
      if (lm < 1) for (const k in h) h[k] = mix(h0[k] ?? 0, h[k] ?? 0, lm);
    }
    // de stemming van het dorp (0..1) in de houding: tevreden = rechtop, ruim zwaaiende armen, hoofd omhoog;
    // zorgen = iets gebogen, kleine bewegingen, ogen naar de grond. Kinderen merken het minder.
    { const d = ((p.stemming ?? .6) - .6) * (f.kind ? .5 : 1);
      if (d) { h.buig -= d * .3; h.hoofdK += d * .45; h.schL = mix(h.schL + Math.min(0, d) * -.1, h.schL * (1 + d * .9), ga); h.schR = mix(h.schR + Math.min(0, d) * -.1, h.schR * (1 + d * .9), ga); } }
    const mw = mwS; if (p.werk) { const w = { ...RUST(), hoofdD: h.hoofdD, buig: s.voorover * .6 }; if (neer) Object.assign(w, h, { buig: .16 + Math.sin(t * 2.1) * .025 }); else if (dr?.wijze === 'hoofd') Object.assign(w, h); else werkHouding(w, p.werk === 'dragen' && p.last ? 'dragen-last' : p.werk, t, f, s, p); for (const k in w) h[k] = mix(h[k] ?? 0, w[k], mw); if (h.toolRot !== undefined) h.toolRot = w.toolRot; }
    /* maaien met de zeis: de romp draait het blad rond, de heupen gaan half mee, licht door de knieën; de handen volgen de steel (verder) */
    const Z = p.maai != null ? zwaai(p.maai) : null; if (Z) { h.draai = Z.hoek * .68; h.bdraai = Z.hoek * .28; h.zij = h.bzij = 0; h.dx = 0; h.buig = .4 + .05 * Z.kracht; h.zak = .07 + .02 * Z.kracht; h.zijd = -.035 * Math.sin(Z.hoek); h.hoofdD = Z.hoek * .5; h.hoofdK = -.12; }
    if (p.werk === 'spelen') { /* kinderen: handen omhoog bij het rennen */ h.schL += .4; h.schR += .4; }
    if (p.groet) { const g = Math.min(1, p.groet); h.hoofdK = Math.max(0, Math.sin(t * 5)) * .15 * g; /* het lijf doet mee: de borst komt op en draait naar de ander */ h.buig -= .07 * g; h.zij += .05 * g; }
    const rs = VQ.rs = VS.vers ? 1 : ga > .06 ? Math.max(0, (VQ.rs ?? 1) - VS.dt * 4) : Math.min(1, (VQ.rs ?? 1) + VS.dt / 2.8) /* eerst staan, dan pas een hand naar het gezicht of de heup */;
    const zb0 = p.werk === 'neer' ? mw : 0, hurk = p.werk === 'hurken' ? mw : 0, ZB = zb0 > 0 ? zitBenen(f, p.wz) : null, RP = { f, t, ZB, zit: zb0, hurk, bezig: p.bezig, bm: p.bezig ? zacht(p.bm ?? 1) : 0, bt: p.bt || 0, praat: p.praat || 0, kijkt: p.blik?.w || 0, luister: (1 - Math.min(1, (p.praat || 0) * 3)) * (p.blik?.toe || 0) * (p.blik?.w || 0), rs, x: G.x, z: G.z, binnen: ga > .3 && p.blik && p.blik.w > .3 && !zb0 ? (p.blik.hoek < 0 ? 0 : 1) : -1, vrij: !p.last && !p.werk, lacht: p.lacht || 0, leun: p.leun || 0, staat: zb0 || hurk ? 0 : 1 - ga, zk: s.rechts ? 1 : 0 }; if (BK) bankRomp(h, BK, f, t, bkz, mw); if (p.werk === 'roeien') { /* de slag is samen, het lijf niet: de een haalt uit de rug, de ander uit de armen, en ieder kijkt op zijn beurt om */ const m = hash(f.id, 91), q = hash(f.id, 92); h.buig = h.buig * (.72 + .6 * m) + (q - .5) * .16; h.zij += (hash(f.id, 93) - .5) * .12 + .03 * Math.sin(t * (.2 + .1 * m) + f.id); h.draai = (h.draai || 0) + (m - .5) * .16; h.hoofdK += (q - .4) * .3; h.hoofdD += .5 * Math.sin(t * (.16 + .1 * q) + f.id * 2); } rustRomp(h, RP); if (p.klus) klusRomp(h, p.klus); if (p.bukt) { const u = p.bukt; if (p.last && kiesDraag(f, p.last)?.wijze === 'hoofd') { /* met een last op het hoofd: door de knieën, de rug recht */ h.zak = Math.max(h.zak || 0, .5 * u); } else { h.buig = Math.max(h.buig, 1.0 * u); h.zak = Math.max(h.zak || 0, .3 * u); h.hoofdK -= .35 * u; } }
    if (p.kijk != null) h.hoofdD = p.kijk; if (p.blik) { const T0 = 2.6 + (f.id % 5) * .35, tp = (t + f.id * 1.9) % T0, weg = ga * zacht(tp / .5) * (1 - zacht((tp - 1) / .5)) /* wie stapt, kijkt om de paar tellen even naar het pad */, B = weg > .01 ? { ...p.blik, w: p.blik.w * (1 - .8 * weg) } : p.blik, d = -kl(B.hoek, -1.35, 1.35), dr_ = -kl(B.romphoek ?? B.hoek, -1.35, 1.35); /* niet verder dan een nek gemakkelijk draait: de ogen doen de rest; en hoe meer opzij, hoe minder knikken, anders hangt het hoofd schuin */ h.hoofdD = mix(h.hoofdD, d / (1 + Math.abs(d) * (.25 + .2 * ga)), B.w); const rd = dr_ * (B.romp ?? .3) * B.w * (1 - ga * .72) /* al wandelend draait vooral het hoofd: de borst wijst in de opnames maar 10 tot 15 graden naar de ander */, bk = h.bdraai ?? -(h.draai || 0); h.draai = (h.draai || 0) + rd; h.bdraai = bk + rd * .35 * (1 - ga); h.buig += .1 * (B.toe || 0) * B.w * (1 - ga); h.hoofdK = mix(h.hoofdK, kl(-B.op, -.5, .6) * (1 - .6 * Math.min(1, Math.abs(d))) * (ZB ? 1 - .75 * zb0 * Math.min(1, Math.abs(ZB.kr) * 1.3) : 1) + (ZB ? ZB.kp * zb0 * .62 : 0) - h.buig * .15 + (B.knik || 0), B.w); if (RP.kopK) { h.hoofdK -= RP.kopK; h.hoofdD += RP.kopD; } }
    if (f.mantel && ga > 0) for (const k of ['schL', 'schR']) h[k] = mix(h[k], h[k] < 0 ? h[k] * .2 : h[k] * .3, ga); if (f.mantel && ga > 0) for (const k of ['spreidL', 'spreidR']) h[k] = mix(h[k], Math.min(h[k], .06), ga);   // onder een mantel zwaait een arm minder, zeker naar achter
    if (p.blik?.voor) h.hoofdD -= p.blik.voor * (1 - p.blik.w); /* wie gaat draaien of vertrekken, kijkt er eerst heen */ const HL = p.hel || VQ.hel ? VQ.d(p.hel, VS.dt) : null; VQ.hel = !!p.hel; if (HL) { h.buig += HL[0]; h.zij += HL[1]; h.hoofdK -= HL[0] * .8; } if (!kli && !Z) { /* gewicht */ const k = 1 - .7 * Math.max(zb0, hurk); h.buig += kl(VS.ax * .05, -.13, .2) * k; h.zij += kl(VS.az * .035, -.1, .1) * k; h.zijd = (h.zijd || 0) + VS.steun * .05 * (1 - ga) * k; h.zij += VS.steun * .035 * (1 - ga) * k; } if (zb0 > 0 && zb0 < 1) { /* gaan zitten en opstaan: het bovenlijf komt naar voor, anders val je om; de blik gaat eerst naar de grond */ const b = Math.sin(Math.PI * Math.pow(zb0, .7)), s1 = ZB?.k0 ? 1 : -1; h.buig += .62 * b; h.hoofdK += .30 * b; h.hoofdD = mix(h.hoofdD, -s1 * .45, b * .8); h.zij += s1 * .20 * b; h.draai = (h.draai || 0) - s1 * .22 * b; } if (!kli && !Z && !dr && !BK) { /* een gebaar begint in het lijf: gaat een hand omhoog of naar voren, dan komt die schouder mee, draait de borst en schuift het gewicht tegen. De romp volgt het doel van de hand, de hand zelf komt later, dus de romp is eerst */ const kw = (1 - ga) * (1 - mw * (ZB ? .35 : 1)), y0 = ZB ? .42 : .92, M_ = VQ.mee ||= { d: 0, z: 0, b: 0, vd: 0, vz: 0, vb: 0 }; let d = 0, z = 0, b = 0; if (kw > .02 && !VS.vers) for (const k of [0, 1]) { if (k && (stok || p.leidt || p.tak)) continue; const q = VS.hand[k].d, s_ = k ? 1 : -1, op = kl((q[1] - y0) / .5), voor = kl((q[0] - .08) / .4); d += s_ * (.26 * voor + .10 * op); z += s_ * .13 * op; b += .07 * voor - .05 * op; } const v_ = (n, vn, doel) => { const w = 7, c = 1 / (1 + 2 * w * VS.dt + w * w * VS.dt * VS.dt); M_[vn] = (M_[vn] + (doel * kw - M_[n]) * w * w * VS.dt) * c; M_[n] += M_[vn] * VS.dt; }; if (VS.vers) M_.d = M_.z = M_.b = M_.vd = M_.vz = M_.vb = 0; else { v_('d', 'vd', d); v_('z', 'vz', z); v_('b', 'vb', b); } h.draai = (h.draai || 0) + M_.d; h.zij += M_.z; h.buig += M_.b; h.zijd = (h.zijd || 0) - M_.z * .22; h.hoofdD += M_.d * .5; } VS.houding(h);
    // matrices; het bekken zakt zover als de benen het vragen: wie een grote pas zet, zakt vanzelf wat door
    const L = f.lengte / 1.7, br = f.breed, dik = (br - 1) * .035, zit = p.werk && ZIT[p.werk] ? mw : 0, ca = Math.cos(G.a), sa = Math.sin(G.a), grond = Math.atan(G.h), LM = BEEN_L[0] + BEEN_L[1] - .004;
    /* de voet rolt af van hiel naar teen (hoek uit de opname) en gaat in de zwaai langs de gemeten weg; de enkel volgt daaruit */
    const hk = ga * klein * (1 - .85 * dw) * (1 - .45 * kl1), rol2 = (ps, gs) => { const hi = -.05, te = .1, px = ps > 0 ? hi : te, ax = BEEN.A[0] - px, ay = BEEN.A[1], c = Math.cos(ps), s1 = Math.sin(ps), qx = px + ax * c - ay * s1, qy = ax * s1 + ay * c, cg = Math.cos(gs), sg = Math.sin(gs); return [qx * cg - qy * sg, qx * sg + qy * cg]; }, vh = F => { const v = B2('voet', F) * hk; return v < 0 ? v * .72 : v * .85; }, psLos = vh(STAND), psNeer = vh(0);
    const voeten = G.voet.map((v, k_) => { const dx = (v.x - G.x) / L, dy = (v.y - G.y) / L, dz = (v.z - G.z) / L, x = dx * ca + dz * sa, z = -dx * sa + dz * ca, u = v.u, F = fase(v), ps = vh(F), cv = Math.cos(v.a), sv = Math.sin(v.a), gf = Math.atan(kl((v.gx || 0) * cv + (v.gz || 0) * sv, -1.1, 1.1)), gr = -Math.atan(kl((v.gz || 0) * cv - (v.gx || 0) * sv, -1.1, 1.1)) * .85, gs = gf * (u >= 0 ? 1 - .5 * Math.sin(Math.PI * u) ** 2 : 1); let r; if (u < 0) r = rol2(ps, gs); else { const a0 = rol2(psLos, gf), a1 = rol2(psNeer, gf), w = kr17(aanzet(u), basisNu.s); r = [mix(a0[0], a1[0], w), mix(a0[1], a1[1], w) + kr17(u, basisNu.lift) * .8 * Math.max(.45, klein) * (.35 + .65 * ga) + (v.k ?? 0) * .35 * Math.sin(Math.PI * u) ** 2 + (Math.max(0, .5 - ga) * .06 + .07 * dw) * Math.sin(Math.PI * u) ** 2]; } return { x: x + r[0], y: dy + r[1] - BEEN.A[1] * (1 - Math.cos(gr)), z: z + BEEN.A[1] * Math.sin(gr), gr, gf, ps: ps + gs, F, u, w: u >= 0 ? 0 : zacht(v.q * STAND / .15) * zacht((1 - v.q) * STAND / .15) * (1 - .97 * kl(-(k_ ? 1 : -1) * (G.sw || 0) * (1 - ga) * 1.4)), kn: mix(.09, Math.max(.05, B2('knie', F) * Math.min(1, klein + .25)), ga) + (p.last ? .07 * ga * lm : 0) + (.34 + .3 * laag) * dw + (.1 + .3 * kl2) * kl1, draai: Math.atan2(Math.sin(v.a - G.a), Math.cos(v.a - G.a)) }; });
    /* hoe hoog staat het bekken? het been dat draagt, heeft de kniehoek uit de opname; in de dubbele steun gaat het gewicht geleidelijk over van het ene been op het andere */
    const bx = (h.dx || 0) + ga * ((rol2(psLos, grond)[0] + rol2(psNeer, grond)[0]) / 2 - basisNu.x0 * .8 * hk) + (1 - ga) * BEEN.A[0]; let sw = 1e-3, sh = 1e-3 * (HEUP - .02); for (const [k, v] of voeten.entries()) { const z = ZH * (k ? 1 : -1) * br + (h.zijd || 0), l = Math.hypot(BEEN_L[0] + BEEN_L[1] * Math.cos(v.kn), BEEN_L[1] * Math.sin(v.kn)), r = l * l - (v.x - bx) ** 2 - (v.z - z) ** 2; sw += v.w; sh += v.w * (v.y + Math.sqrt(zachtMax(r, .25, .05))); }
    let zak = HEUP - sh / sw - veer / L; if (dw + kl1 > 0) { /* de laagste voet moet erbij kunnen */ zak = mix(zak, .13 + .1 * laag * dw + .05 * kl2, .85 * Math.min(1, dw + kl1)); let m = 9; for (const [k, v] of voeten.entries()) if (v.u < 0 || v.u > .5) { const z = ZH * (k ? 1 : -1) * br + (h.zijd || 0), r = (LM - .05) ** 2 - (v.x - bx) ** 2 - (v.z - z) ** 2, q = v.u < 0 ? 0 : .2 * (1 - (v.u - .5) / .5); m = Math.min(m, v.y + Math.sqrt(Math.max(.2, r)) + q); } const d = HEUP - .02 - m - zak; zak += .03 * Math.log1p(Math.exp(Math.min(30, d / .03))) * Math.min(1, dw + kl1); } if (h.zak) { const extra = h.zak * (HEUP / .88); zak += extra * (1 - .0) - Math.min(extra, Math.max(0, zak)) * .5; } zak = Math.min(zak, .56); const zl = zacht((zb0 - .4) / .6), kp = ZB ? ZB.kp * zl : 0, kr = ZB ? ZB.kr * zl : 0; if (ZB) { zak = mix(zak, HEUP - ZB.hoog, zb0); } if (hurk) zak = mix(zak, HEUP - .27, hurk);
    e.set(0, -G.a, 0, 'YXZ'); q.setFromEuler(e); root.compose(v.set(G.x, G.y, G.z), q, s3.set(L, L, L));
    const bz = (h.bzij ?? h.zij) * (BK ? 1 - mw : 1) + (HL ? p.hel?.[1] || 0 : 0), by = h.bdraai ?? -(h.draai || 0); const bX = bx + (ZB ? ZB.x * zb0 : 0) - .15 * hurk; lid(bekken, root, bX, HEUP - zak, h.zijd || 0, -h.buig * .12 + kp - (HL ? p.hel?.[0] || 0 : 0), bz + kr, by); lid(LY, bekken, 0, 0, 0, -h.buig * .42, (h.bzij === undefined ? h.zij * -.4 : (h.zij - bz) * .5), ((h.draai || 0) - by) * .5);
    lid(romp, bekken, 0, 0, 0, -h.buig * .88, h.bzij === undefined ? h.zij * -.6 : h.zij - bz, (h.draai || 0) - by);
    const hS = f.hoofdS * (f.tuniek ? f.vrouw && !f.kind ? .985 : f.kind ? .97 : 1.045 : 1), LF = f.tuniek && lijfN ? lijfN : lijf;
    const li = LF.nieuw(), rkD = f.rokLang > .6 && OPBINDEN.has(p.werk) ? mix(f.rokLang, .5, mw) : p.klus?.waad && f.rokLang > .6 ? mix(f.rokLang, .5, p.klus.waad) /* wie het water in gaat, bindt de rok op tot de knie */ : zb0 && f.rokLang < .62 ? mix(f.rokLang, Math.min(f.rokLang, f.tuniek ? .5 : .4), zacht(zb0 * 1.4 - .4)) : f.tuniek && f.vrouw && f.rokLang > .6 ? f.rokLang * .93 : f.rokLang; VS.rk = VS.vers || VS.rk === undefined ? rkD : VS.rk + (rkD - VS.rk) * (1 - Math.exp(-VS.dt * 4)); const rk = VS.rk; { const K = f.kleur, k = (i, c) => LF.kleur(li, i, c.r, c.g, c.b); k(0, K.huid); k(1, K.romp); k(2, K.rok); k(3, K.bovenarm); k(4, K.onderarm); k(5, K.dij || K.been); k(6, K.been); k(7, K.voet || tmpK.copy(K.been).multiplyScalar(.74)); LF.kleur(li, 8, (f.id * .37) % 1, dik, rk + .1); }
    a.makeScale(br, 1, br).multiply(LZ.makeTranslation(0, -HEUP, 0)); LF.bot(li, BOT.bekken, tmp.multiplyMatrices(bekken, a)); LF.bot(li, BOT.buik, tmp.multiplyMatrices(LY, a)); LF.bot(li, BOT.borst, tmp.multiplyMatrices(romp, a));
    if (f.gordel && !nb && !f.tuniek) zet('gordel', tmp.multiplyMatrices(romp, a.makeScale(br * 1.02, 1, br * 1.02)), f.gordel);
    if (f.schort && !f.tuniek) zet('schort', tmp.multiplyMatrices(romp, a.makeScale(br, 1 - .85 * Math.max(zb0, hurk), br)), f.schort);
    if (f.doek && !(nb && f.tuniek)) zet('doek', lid(tmp, romp, 0, 0, 0, 0, 0, 0, br, 1, br), f.doek);
    if (f.mantel && !nb) zet(f.tuniek && M.mantelN ? 'mantelN' : 'mantel', lid(tmp, romp, 0, 0, 0, -.06 * ga, 0, 0, br, 1, br), f.mantel);
    if (opRug) zet('stok', lid(tmp, romp, -.2, .3, 0, 0, .5, 0, 1, .85, 1), HOUT);
    if (f.rol === 'begeleider') zet('stok', lid(tmp, romp, -.2, .45, 0, 0, .35, 0, 1, .85, 1), LAT);   // de meetlat schuin op de rug
    if (f.mee.includes('tas')) zet('tas', tmp.multiplyMatrices(romp, a.makeScale(br, 1, br)), f.kleur.tas || f.kleur.rok);
    // benen: van heup naar enkel, de knie buigt zoveel als nodig
    lid(LX, I4, bX, HEUP - zak, h.zijd || 0, -h.buig * .12 + kp - (HL ? p.hel?.[0] || 0 : 0), bz + kr, by); const lx = LX.elements;
    const KNIE = [], ENKEL = []; for (const [k, kant, z] of [[0, 'L', -1], [1, 'R', 1]]) { const v1 = voeten[k], zb = z * ZH, zr = zb * br, P = [lx[8] * zr + lx[12], lx[9] * zr + lx[13], lx[10] * zr + lx[14]], A = [v1.x, v1.y, v1.z]; let ps = v1.ps; if (ZB) { const q = ZB.been[k]; const og = G.grond ? kl(G.grond(q.A[0] * L, q.A[2] * L) / L, -.22, .22) : 0; /* de voet volgt de grond waar hij ligt: op een helling hangt een gestrekt been anders in de lucht */ for (let i = 0; i < 3; i++) A[i] = mix(A[i], q.A[i] + (i === 1 ? og : 0), zb0) + (i === 1 ? Math.sin(Math.PI * zb0) * .03 : 0); ps = mix(ps, q.ps, zb0); } else if (zit) { const hp = h['heup' + kant], kn = hp - h['knie' + kant]; A[0] = mix(A[0], P[0] + Math.sin(hp) * BEEN_L[0] + Math.sin(kn) * BEEN_L[1], zit); A[1] = mix(A[1], P[1] - Math.cos(hp) * BEEN_L[0] - Math.cos(kn) * BEEN_L[1], zit); A[2] = mix(A[2], zr * 1.3, zit); ps = mix(ps, Math.max(0, kn) * .8, zit); if (BK) { const vt = BK.v[z === bkz ? 0 : 1], e_ = VS.vers ? 1 : 1 - Math.exp(-VS.dt * 3.5); for (let i = 0; i < 2; i++) VQ.vt[k * 2 + i] += (vt[i] - VQ.vt[k * 2 + i]) * e_; A[0] += VQ.vt[k * 2] * zit; A[2] += z * VQ.vt[k * 2 + 1] * zit; } }
      const d = Math.hypot(A[0] - P[0], A[1] - P[1]), dm = LM - .012, dz2 = d < dm - .02 ? d : dm + .012 - (.032) * Math.exp(-(d - dm + .02) / .032); if (d > dm - .02) { const r = dz2 / d; A[0] = P[0] + (A[0] - P[0]) * r; A[1] = P[1] + (A[1] - P[1]) * r; } let K, Kz; if (ZB || hurk) { const pl = ZB ? ZB.been[k].pool : [.8, .5, z * .45], w = Math.max(zb0, hurk); Kz = knie3(P, A, [mix(1, pl[0], w), mix(.1, pl[1], w), mix(0, pl[2], w)]); } else { K = knik(P[0], P[1], A[0], A[1], BEEN_L[0], BEEN_L[1], 1); Kz = [K[0], K[1], mix(P[2], A[2], kl((P[1] - K[1]) / (P[1] - A[1] || 1))) + z * .012]; } const nr = k * 3; KNIE[k] = [P, Kz]; ENKEL[k] = A;
      LF.bot(li, BOT.beenL1 + nr, tmp.multiplyMatrices(root, botM(tmp2, ...BEEN.P, ...BEEN.K, zb, P, Kz))); LF.bot(li, BOT.beenL2 + nr, tmp.multiplyMatrices(root, botM(tmp2, ...BEEN.K, ...BEEN.A, zb, Kz, A))); teen[k] = kl(-(v1.ps - v1.gf) * 1.05, -.1, .75) * (1 - zit); lid(tmp2, root, A[0], A[1], A[2], ps, v1.gr * (1 - zit) + (ZB ? ZB.been[k].rol * zb0 : 0), -v1.draai - z * .1 + (ZB ? ZB.been[k].yaw * zb0 : 0)); LF.bot(li, BOT.voetL + nr, tmp2.multiply(LZ.makeTranslation(-BEEN.A[0], -BEEN.A[1], -zb))); }
    if (ZB) { /* wie leunt of ligt: eerst de romp uit de hals halen, dan pas het hoofd draaien; andersom kijkt een gedraaid hoofd naar de hemel */ const kH = ZB.kp * zb0 * .62; lid(tmp, romp, 0, NEK, 0, -kH + Math.min(.5, h.buig * .62), -kr * .8 * (ZB.w.a === 9 ? 0 : 1)); lid(hoofdM, tmp, 0, 0, 0, -h.hoofdK + kH, 0, h.hoofdD - (h.draai || 0) * .9, hS, hS, hS); } else lid(hoofdM, romp, 0, NEK, 0, -h.hoofdK + Math.min(.5, h.buig * .62), 0, h.hoofdD - (h.draai || 0) * .9, hS, hS, hS); LF.bot(li, BOT.kop, tmp.multiplyMatrices(hoofdM, LZ.makeTranslation(0, -HEUP - NEK, 0))); { const H = hoofdM.elements, B = bekken.elements, k = H[13] + .2; /* zijn schaduw bij het vuur */ werper((H[12] + B[12]) / 2, (H[14] + B[14]) / 2, G.y, k, k - G.y < 1.15 ? .3 : .22); }
    /* armen: eerst de houding uit de stap of het werk, daarna de doelen van elke hand (handen.js) */
    const grip = [.17 + .035 * (f.id * 7 % 5), .17 + .035 * (f.id * 3 % 5)], vinger = [0, 1].map(k => { const u = hash(f.id, k, 41), v = hash(f.id, k, 43), b = Math.sin(t * (.31 + .1 * u) + f.id * 2 + k * 2.4); return [-.04 + .16 * v, -.10 + .10 * u + .03 * b, .02 + .06 * v, .09 + .07 * u - .02 * b, .13 + .12 * v + .02 * b]; }), doel = [[], []], RU = ruimten; RU.i.copy(root).invert(); RU.r.multiplyMatrices(RU.i, romp); RU.h.multiplyMatrices(RU.i, hoofdM); RU.b.multiplyMatrices(RU.i, bekken); const zk = f.stijl.rechts ? 1 : 0, bijDoel = (k, d) => { if (d.w > .001) doel[k].push(d); };
    /* p.leeg: hij heeft echt niets vast, ook al hoort er bij dit werk of beroep iets */ const hands = p.tool || !p.leeg && ((p.werk && f.tool && !NIET.has(p.werk)) || VAST[p.werk]) ? 1 : 0, stokNu = (stok && !(dr && dr.wijze !== 'hoofd' && dr.wijze !== 'rug')) || (p.werk === 'hoeden' && f.mee.includes('stok'));
    if (dr && dr.wijze !== 'uitrusten') { const op = zacht((lm - .5) / .5) * (1 - neer), v2 = dr.vorm;
      /* optillen en neerzetten: beide handen gaan mee met de last; pas boven komt elke hand op haar draagplek */
      if (lm < 1 && v2 !== 'geen') { const eind = dr.wijze === 'hoofd' ? [.05, .8, 0] : dr.wijze === 'schouder' ? [.1, .6, (zk ? 1 : -1) * .13] : dr.wijze === 'rug' ? [.05, .45, 0] : [.2, .2, 0], w = zacht(lm / .42) * (1 - zacht((lm - .58) / .42)); for (const k of [0, 1]) { const z = k ? 1 : -1; bijDoel(k, { w, m: RU.r, c: [mix(.4, eind[0], lm) + .06 * Math.sin(Math.PI * lm), mix(-.25, eind[1], lm), mix(0, eind[2], lm) + z * .11], fd: [.75, mix(-.5, .4, lm), 0], pd: [0, .1, -z], pool: [-.3, -.6, z], g: .4 }); } }
      if (dr.wijze === 'hoofd') { const w = draagHanden(f, t); if (dw || kl1) { const q = Math.max(dw, kl1), vk = dw ? dal : zk; w[vk] = mix(w[vk], 1, q); w[1 - vk] *= 1 - q; } if (stokNu || p.leidt) w[1] = 0; for (const k of [0, 1]) bijDoel(k, opHoofd(k, v2, RU.h, w[k] * op)); }
      else if (dr.wijze === 'schouder' && v2 !== 'geen') { const z = zk ? 1 : -1, y = v2 === 'bundel' ? .672 : v2 === 'kruik' ? .72 : .74, w = wissel(t, f.id, 7 + f.id % 3, 2, k => (k + f.id) % 3 ? 0 : 1); bijDoel(zk, { w: op, m: RU.r, c: [v2 === 'bundel' ? .13 : .06, y, z * .16 * br], fd: [-.15, .12, -z], pd: [-.1, -1, 0], pool: [.75, -.55, z * .5], g: .55 }); if (!stokNu && !p.leidt) bijDoel(1 - zk, { w: op * w[1], m: RU.r, c: [.3, v2 === 'bundel' ? .53 : .62, z * .1 * br], fd: [.1, .35, z], pd: [-.15, 1, z * .2], pool: [.35, -.9, -z * .5], g: .75 }); }
      else if (dr.wijze === 'schouder') { const z = zk ? 1 : -1; bijDoel(zk, { w: op, m: RU.r, c: [.1, .665, z * .15 * br], fd: [-.15, .12, -z], pd: [-.1, -1, 0], pool: [.75, -.55, z * .5], g: .45 }); }
      else if (dr.wijze === 'rug') { const w = wissel(t, f.id, 6 + f.id % 4, 4, k => [3, 1, 0, 2, 3, 0][((k + f.id) % 6 + 6) % 6]), W = [w[1] + w[3], w[2] + w[3]]; if (stokNu || p.leidt) W[1] = 0; for (const k of [0, 1]) { const z = k ? 1 : -1; bijDoel(k, { w: Math.min(1, W[k]) * op, m: RU.r, c: [.02, .515, z * .105 * br], fd: [-.8, .35, -z * .12], pd: [-.25, -1, 0], pool: [.6, -.75, z * .45], g: .8 }); } }
      else if (dr.wijze === 'buik') for (const k of [0, 1]) { const z = k ? 1 : -1; bijDoel(k, { w: op, m: RU.r, c: [.2, .15, z * .055], fd: [.25, .1, -z], pd: [-.15, 1, 0], pool: [-.55, -.6, z * .7], g: .35 }); }
    }
    const RH = !dr && (p.bezig || zb0 || hurk || p.praat > .02 || RP.staat > .02 && (RP.vrij || RP.luister > .02)) ? rustHanden({ ...RP, RU, KNIE, vast: [p.tool && !zk ? 1 : 0, p.tool && zk || stokNu || p.leidt || p.tak || (p.werk && !ZB && !hurk && p.werk !== 'staan') ? 1 : 0] }) : null; if (RH) for (const [k, d] of RH) bijDoel(k, d);
    if (BK && !p.greep) bankHanden(BK, f, t, bkz, mw * (1 - Math.min(1, p.praat || 0) * .95), KNIE, RU, RU.b.elements[13], bijDoel);
    if (p.groet) { /* zwaaien met een hand die vrij is. Wie ver staat, krijgt een hoge zwaai met heel de arm; wie dichtbij is, een opgestoken hand ter hoogte van de schouder. De hand staat voor het lijf, zodat ze ook van opzij leesbaar is */ const vol0 = f.mee.includes('mand') && !p.werk && !p.last && !p.klus, k = vol0 && !p.leidt && !f.mee.includes('stok') ? 1 : 0, z = k ? 1 : -1, ver = zacht(((p.blik?.d ?? 7) - 1) / 4.5), wuif = Math.sin(t * mix(10.5, 8.2, ver) + f.id) * mix(.85, 1.15, ver); bijDoel(k, { w: zacht(Math.min(1, p.groet * 1.18)), m: RU.r, c: [mix(.36, .33, ver), mix(.70, .82, ver) + .012 * Math.abs(wuif), z * (mix(.37, .38, ver) + mix(.08, .13, ver) * wuif)], fd: [.12, 1, z * (.08 + .62 * wuif)], pd: [1, -.08, 0], pool: [.05, -1, z * 1.1], g: .04 }); }
    if (!dr && mw < .999 && !(p.praat > .3) && !(p.bezig && RP.bm > .3) && !p.groet && !Z && !p.maai) { const vrij = (1 - mw) * (1 - (p.blik?.w || 0) * (1 - ga)) /* wie iemand aankijkt, zit niet aan zijn haar of hoofddoek */, G2 = gebaren(f, t, Math.min(1 - ga, rs), RU, [p.tool && !zk, p.tool && zk || f.mee.includes('stok') || p.leidt || p.tak].map(Boolean)); for (const L of G2) for (const d of L) d.w *= vrij; for (const k of [0, 1]) for (const d of G2[k]) bijDoel(k, d);
      if (f.mee.includes('tas')) { const w = wissel(t, f.id * 3, 8 + f.id % 4, 2, k => hash(f.id, k, 6) < .6 ? 0 : 1)[1] * ga * vrij; bijDoel(0, { w, m: RU.r, c: [.135, .37, .015], fd: [.05, .5, .85], pd: [-1, 0, 0], pool: [.2, -.85, -.6], g: .85 }); }
      if (SNEEUW.value > .05 && (f.doek || f.mantel) && ga > .02 && !f.mee.includes('tas')) { const w = wissel(t, f.id * 5.3, 9 + f.id % 5, 3, k => [1, 0, 2, 1, 0, 1, 2][((k + f.id) % 7 + 7) % 7]), kh = zk && !stokNu && !p.leidt && !p.tak ? 1 : 0, vk = ga * vrij, vast = stokNu || p.leidt || p.tak;   // koud: de doek of mantel dichthouden, of de armen over elkaar
        bijDoel(kh, { w: w[1] * vk, m: RU.r, c: [.165, .40, (kh ? 1 : -1) * .02], fd: [-.05, .55, kh ? -.8 : .8], pd: [-1, 0, 0], pool: [.2, -.9, kh ? .55 : -.55], g: .75 }); if (!vast) for (const k of [0, 1]) { const s = k ? 1 : -1; bijDoel(k, { w: w[2] * vk, m: RU.r, c: [.16 + .03 * k, .22 + .03 * (k ? 1 : -1), -s * .105], fd: [-.4, .1, -s], pd: [-1, 0, -s * .2], pool: [-.10, -.75, s * .8], g: .35 }); } } 
      if (SNEEUW.value > .05 && (f.doek || f.mantel) && ga > .02 && !f.mee.includes('tas')) { const w = wissel(t, f.id * 5.3, 9 + f.id % 5, 3, k => [1, 0, 2, 1, 0, 1, 2][((k + f.id) % 7 + 7) % 7]), kh = zk && !stokNu && !p.leidt && !p.tak ? 1 : 0, vk = ga * vrij, vast = stokNu || p.leidt || p.tak;   // koud: de doek of mantel dichthouden, of de armen over elkaar
        bijDoel(kh, { w: w[1] * vk, m: RU.r, c: [.165, .40, (kh ? 1 : -1) * .02], fd: [-.05, .55, kh ? -.8 : .8], pd: [-1, 0, 0], pool: [.2, -.9, kh ? .55 : -.55], g: .75 }); if (!vast) for (const k of [0, 1]) { const s = k ? 1 : -1; bijDoel(k, { w: w[2] * vk, m: RU.r, c: [.165 + .025 * k, .24 + .035 * (k ? 1 : -1), -s * .075], fd: [-.25, .1, -s], pd: [-1, 0, 0], pool: [.35, -.75, s * .7], g: .35 }); } } }   // onderweg soms een hand aan de draagriem
    /* steil: een vrije hand zoekt steun. Een hand op de grond blijft op haar plek liggen terwijl het lijf verdergaat, en verzet zich één keer per twee passen */
    if (dw + kl1 > .01 && mw < .5 && !Z && G.grond) { const vrij = k => (k === 1 && (stokNu || p.leidt || p.tak || (hands && zk))) ? 0 : (() => { let v = 1; for (const d of doel[k]) v *= 1 - Math.min(1, d.w); return v; })(), Lc = Math.min(.8, G.L || .6) / L, opGrond = (k, x0, z0, F, ex, ez, fd) => { const u = F - Math.floor(F), st = u < .74 ? u / .74 - .5 : .5 - zacht((u - .74) / .26), hf = u < .74 ? 0 : Math.sin((u - .74) / .26 * Math.PI) ** 2 * .1, s1 = Lc * .74 * st, x = x0 - ex * s1, zz = z0 - ez * s1, y = G.grond(x * L, zz * L) / L, hx = (G.grond(x * L + .1, zz * L) - G.grond(x * L - .1, zz * L)) / .2, hz = (G.grond(x * L, zz * L + .1) - G.grond(x * L, zz * L - .1)) / .2, n = Math.hypot(1, hx, hz); return { c: [x, y + .018 + hf, zz], pd: [hx / n, -1 / n, hz / n], fd: [fd[0], fd[0] * hx + fd[2] * hz + .05, fd[2]], g: .12 }; };
      if (laag > .01) { const k = 1 - dal, z = -dz; { const v = vrij(k); if (v) bijDoel(k, { w: laag * v, ...opGrond(k, .16, z * .52, fL + .3 + (dal ? 0 : .5), Math.cos(G.dw), -Math.sin(G.dw), [.45, 0, z]), pool: [.1, .5, z] }); } }
      if (kl1 > .01) for (const k of [0, 1]) { const vr = vrij(k); if (!vr) continue; const z = k ? 1 : -1, F = k ? fR : fL, [P, Kn] = KNIE[k], q = vr * (1 - kl2) * kl1 * zacht(voeten[k].u < 0 ? (STAND * .92 - F) / .3 : (voeten[k].u - .15) / .85); bijDoel(k, { w: q, m: null, c: [mix(P[0], Kn[0], .82) + .045, mix(P[1], Kn[1], .82) + .075, mix(P[2], Kn[2], .82) + z * .02], fd: [.75, -.35, -z * .5], pd: [-.25, -1, 0], pool: [-.2, .1, z], g: .25 }); bijDoel(k, { w: kl2 * vr, ...opGrond(k, .66 + .16 * rots - .04 * kli, z * (.2 + .04 * kli), (k ? fL : fR) + .1 + .15 * kli, kli ? mix(1, G.rx, kli) : 1, kli ? G.rz * kli : 0, [1, 0, -z * .1]), pool: [-.1, .1, z] }); } }
    if (stokNu || p.leidt || p.tak) grip[1] = .95; if (hands) { grip[zk] = 1; if (['hakken', 'slaan', 'graven'].includes(p.werk)) grip[1 - zk] = 1; } if (Z) grip[0] = grip[1] = 1; if (p.werk && !hands) for (const k of [0, 1]) grip[k] = mix(grip[k], ({ zagen: 1, trekken: 1, tillen: .6, vlechten: .5 + .3 * Math.sin(t * 5 + k * 2), kneden: .35, rapen: .4, neer: .3, hurken: .3, zitten: .3, doft: .3 }[p.werk] ?? .3), mw);
    if (!dr && f.mee.includes('mand') && !p.werk && !p.last && !p.klus && !p.thuis) { for (const d of doel[0]) d.w = 0; bijDoel(0, { w: 1, m: RU.r, c: [.125, .115, -.30 * br - .105], fd: [.75, -.6, .1], pd: [-.1, -.5, 1], pool: [-.45, -.35, -.9], g: .7 }); }   // een mand rust op de heup: de arm ligt over de verste rand
    if (p.greep) for (const k of [0, 1]) if (p.greep[k]) bijDoel(k, { w: p.greepW ?? mw, m: null, c: vS.set(...p.greep[k]).applyMatrix4(RU.i).toArray(), fd: p.greepF ?? [1, .1, 0], pd: [.12, -1, 0], pool: [-.25, -.8, k ? .7 : -.7], g: p.greepG ?? 1 }); if (p.klus) klusHanden(p.klus, RU, bijDoel);   // handen aan een riem, touw of trede: punten in de wereld
    /* bijl, houweel, spade en knuppel worden met twee handen gehouden: eerst de sterke hand, dan zoekt de andere de steel op */
    const tweeH = mw > 0 && !Z ? { hakken: .15, slaan: .16, graven: .2 }[p.werk] : undefined, KANTEN = [[0, 'L', -1], [1, 'R', 1]]; if (zk) KANTEN.reverse();
    for (const [k, kant, z] of KANTEN) { if (tweeH !== undefined && k !== zk) { const T = lid(tmp2, RU.g, 0, 0, 0, p.werk === 'slaan' ? 0 : h.toolRot ?? 1.2), e2 = T.elements, as = [e2[4], e2[5], e2[6]], n = Math.hypot(...as), d = [.8, 0, -z * .45], q = (d[0] * as[0] + d[1] * as[1] + d[2] * as[2]) / n / n; bijDoel(k, { w: mw, los: true, m: null, c: [tweeH * as[0] + e2[12], tweeH * as[1] + e2[13], tweeH * as[2] + e2[14]], fd: d.map((v, i) => v - q * as[i]), pd: [0, 0, -z], pool: [.3, -.6, z * .8], g: 1 }); }
      for (const d of doel[k]) { grip[k] = mix(grip[k], d.g ?? .3, d.w); if (d.v || d.w > .5) for (let i = 0; i < 5; i++) vinger[k][i] = mix(vinger[k][i], d.v ? d.v[i] : vinger[k][i], d.w); } if (Z) { lid(tmp2, romp, 0, SCHOUDER, z * ZS * br, 0); grijp(li, k, z * br, Z, bx); continue; }
      lid(arm1, RU.r, 0, SCHOUDER, z * (ZS - (f.smal || 0)) * br, h['sch' + kant], -z * ((h['spreid' + kant] ?? .13) - (f.vrouw && !f.kind && f.rokLang > .6 ? -.06 /* de rok staat uit: de hand hangt ernaast */ : 1.2 * (f.smal || 0)))); lid(arm2, arm1, 0, -BOVENARM, 0, h['el' + kant]); zetArm(LF, li, k, root, arm1, arm2, doel[k], hand[k], VS); if (k === zk) RU.g.multiplyMatrices(RU.i, hand[k]); }
    // hoofd en wat erop staat
    if (nb ? false : f.hoofd === 'haar' || (f.haarOnder && !(dr?.wijze === 'hoofd' && f.hoofd === 'strohoed'))) zet('haar', hoofdM, f.kleur.haar);
    if (f.baard && !nb) zet('baard', hoofdM, f.kleur.haar);
    const dek = dr?.wijze === 'hoofd' && f.hoofd === 'strohoed' ? 'hoofddoek' : f.hoofd; if (f.hoofd !== 'haar' && !nb) zet(dek, hoofdM, f.kleur.hoofd);   // op een strohoed draag je geen kruik
    // gereedschap in de hand (bij werk) of de stok
    const werkTool = p.tool || !p.leeg && ((p.werk === 'hakken' ? (f.tool === 'bijl' ? 'bijl' : 'houweel') : VAST[p.werk]) || (p.werk && f.tool && !NIET.has(p.werk) && f.tool !== 'stok' ? f.tool : null)) || null;
    const th = hand[f.stijl.rechts ? 1 : 0];
    if (werkTool && M[werkTool]) {
      const naar = werkTool === 'stok' ? 0 : werkTool === 'troffel' || werkTool === 'hamer' || werkTool === 'sikkel' ? Math.PI / 2 : mix(-(zk ? h.schR + h.elR : h.schL + h.elL) + h.buig + .08 /* niet aan het werk: de steel recht naast hem, het blad net boven de grond */, h.toolRot ?? 1.2, p.werk && p.werk !== 'rapen' ? mw : 0);
      zet(werkTool, lid(tmp, th, 0, 0, 0, naar), werkTool === 'stok' ? HOUT : GEREED);
    } else if (p.werk === 'zaaien') zet('zaadzak', hand[f.stijl.rechts ? 0 : 1], ZAK);
    if ((stok && !(dr && dr.wijze !== 'hoofd' && dr.wijze !== 'rug')) || (p.werk === 'hoeden' && f.mee.includes('stok'))) zet('stok', lid(tmp, hand[1], 0, .05, 0, -h.schR - h.elR + h.buig + .08), HOUT);
    if (p.oudB) rustDing({ ...RP, bezig: p.oudB, bm: p.oudm, root, hand, zet, lid, tmp, HOUT, MAND, GEREED }); if (p.bezig && RP.bm > .02) rustDing({ ...RP, bm: p.bd ?? RP.bm, root, hand, zet, lid, tmp, HOUT, MAND, GEREED });
    if (p.tak) zet(p.tak, lid(tmp, hand[1], 0, .0, -.02, -h.schR - h.elR + h.buig + (p.takhoek ?? 1.57), 0, 0, 1, p.taklang ?? 1, 1), HOUT);   // een stuk in de hand
    if (Z) zet('zeis', tmp.multiplyMatrices(root, zm.makeRotationY(Z.hoek).setPosition(bx * .5, Z.op, 0)), HOUT);
    // de last
    if (dr) {
      const lk = LASTK[p.last] || WIT, v2 = dr.vorm, zl = (naam, m, k) => { if (lm < 1) { lid(LZ, romp, .4 - .1 * lm, .3 * lm - .28, 0, 0); for (const i of [12, 13, 14]) m.elements[i] = mix(LZ.elements[i], m.elements[i], lm); } return zet(naam, m, k); };   // van de grond via de handen naar de draagplek
      if (dr.wijze === 'hoofd') { zl('kruik' === v2 ? 'kruik' : v2, lid(tmp, hoofdM, -.01, v2 === 'kruik' ? .245 : v2 === 'bundel' ? .3 : v2 === 'zak' ? .4 : v2 === 'baal' ? .38 : v2 === 'kist' ? .36 : .32, 0, 0, 0, v2 === 'bundel' ? .2 : 0, v2 === 'bundel' ? .8 : .85, .8, .85), lk); }
      else if (dr.wijze === 'schouder' && v2 === 'geen') { /* niets: gedeelde last */ }
      else if (dr.wijze === 'schouder') { const z2 = (f.stijl.rechts ? 1 : -1) * .17 * br; if (v2 === 'kruik') zl('kruik', lid(tmp, romp, -.04, .58, z2, 0, .5 * Math.sign(z2)), lk); else if (v2 === 'steen') zl('steen', lid(tmp, romp, -.02, .66, z2 * .8, 0), lk); else { lid(tmp, romp, -.05, .6, z2 * .85, .1, 0, .12); if (neer > 0) { lid(tmp2, root, .2, .6, z2 * 2.1, 1.5); for (let i = 0; i < 16; i++) tmp.elements[i] = mix(tmp.elements[i], tmp2.elements[i], neer); } zl('bundel', tmp, lk); } }
      else if (dr.wijze === 'rug') zl(v2 === 'mand' || v2 === 'baal' || v2 === 'kist' ? v2 : 'zak', lid(tmp, romp, -.235, .34, 0, .2, 0, 0, 1.15, 1.05, 1.1), lk);
      else if (dr.wijze === 'buik') { if (v2 === 'steen') { zl('steen', lid(tmp, romp, .22, .22, -.06, 0, 0, 0, .5, .5, .5), lk); zl('steen', lid(tmp, romp, .22, .3, .06, 0, 0, 0, .45, .45, .45), lk); } else zl(v2, lid(tmp, romp, .22, .26, 0, 0, 0, 0, .55, .55, .55), lk); }
    } else if (f.mee.includes('mand') && !p.werk && !p.last && !p.klus && !p.thuis) zet('mand', lid(tmp, romp, .055, .01, -.30 * br, 0, 0, -.12), MAND);
    if (p.deken && zb0 > .35) { /* de deken rust op schouder, romp, heupen en benen; wie zit, heeft ze over de benen */ const W = (m, x, y, z) => v.set(x, y, z).applyMatrix4(m).toArray(), lig = zacht((kr > 0 ? kr : -kr) / 1.1 - .15), S = W(romp, -.01, .40, 0), H = W(bekken, 0, .02, 0), R = q => { const o = W(root, ...q); return o; }, B0 = KNIE.map(([P, K], k) => [R(P), R(K), W(tmp2.multiplyMatrices(root, I4), ...ENKEL[k])]), M_ = [(B0[0][2][0] + B0[1][2][0]) / 2, 0, (B0[0][2][2] + B0[1][2][2]) / 2], kn = [(B0[0][1][0] + B0[1][1][0]) / 2, 0, (B0[0][1][2] + B0[1][1][2]) / 2], ver = [mix(kn[0], M_[0], lig), 0, mix(kn[2], M_[2], lig)], dx = ver[0] - H[0], dz = ver[2] - H[2], dl = Math.hypot(dx, dz) || 1, stofR = f.rokLang > .6 ? .058 : .016, delen = [[H, H, .175 * L]]; for (const [P, K, A] of B0) delen.push([P, K, (.112 + stofR) * L], [K, A, (.078 + stofR * .8) * L], [A, A, .165 * L]); delen.push([B0[0][1], B0[1][1], (.075 + stofR) * L]); if (lig > .05) delen.push([H, S, (.175 * lig + .02) * L]); /* de knieën liggen naast de as van het lijf: de deken schuift half mee */ const nz = dx / dl, nx = -dz / dl, opzij_ = ((B0[0][1][0] + B0[1][1][0]) / 2 - H[0]) * nx + ((B0[0][1][2] + B0[1][1][2]) / 2 - H[2]) * nz;
      const sch = opzij_ * .55 * lig, top = [sch * nx + mix(H[0] - dx / dl * .02, S[0] + (S[0] - H[0]) * .02, lig), 0, sch * nz + mix(H[2] - dz / dl * .02, S[2] + (S[2] - H[2]) * .02, lig)]; dekens.leg(f.id, { top, voet: [ver[0] + sch * nx, 0, ver[2] + sch * nz], delen, maat: L, dt: VS.dt, grond: G.grond ? (x, z) => { const X = x - G.x, Z = z - G.z; return G.y + G.grond(X * ca + Z * sa, -X * sa + Z * ca); } : () => G.y }); } dekDt = VS.dt || dekDt;
    p.klus?.na?.({ f, L, root, romp, bekken, hoofd: hoofdM, hand, t });
    const GP = p.bezig === 'rekken' ? geeuw(p.bt || 0) : { oog: 0, mond: 0 }; if (nb) { const mi = gezicht(t, VS.dt, { praat: p.praat, slag: p.praat > .02 ? klemtoon(f.id, t, f.kind, zb0).slag : 0, lacht: p.lacht, groet: p.groet, blik: p.blik, inspan: h.inspan, last: !!p.last, helling: ga * Math.abs(G.h || 0), luister: RP.luister, schrik: p.schrik, zorg: p.zorg, werkt: !!p.werk && !ZB, dut: Math.max(p.bezig === 'dutten' ? .95 : 0, slaapt(ZB, zb0, p), GP.oog), geeuw: GP.mond }), ox = p.blik?.oogx || 0; nabij.zet(nb, LF.data(), li * 16 * 12, { rok: rk + .1, hoed: dek === 'haar' || dek === 'haarLang' ? null : dek, grip, vinger, vaart: ga * Math.min(1.5, (G.v || 0) / 1.3), teen, knip: mi.dicht, inspan: mi.inspan, mim: mi, lig: zb0 > .01 ? [zacht(zb0 * 1.6 - .6), G.y - (G.h || 0) * (ca * G.x + sa * G.z), (G.h || 0) * ca, (G.h || 0) * sa] : null, blikx: -kl(ox * .85 + (Math.sin(t * .7 + f.id) > .4 ? .09 : -.02) * (1 - (p.blik?.w || 0)), -.42, .42), bliky: -kl((p.blik?.oogy || 0) * .8, -.2, .2) }); if (nb.eigen) LF.terug(); else LF.schaduw(li); } else for (const k of [0, 1]) if (grip[k] > .7 && hand[k]) { /* van ver heeft de hand geen vingers: wie iets vastgrijpt, krijgt een vuist in plaats van een vlakke hand erboven */ const g = zacht((grip[k] - .7) / .25), z = k ? 1 : -1; tmp.copy(hand[k]).multiply(tmp2.makeScale(1 + .3 * g, 1 - .36 * g, 1 + .25 * g)).multiply(tmp2.makeTranslation(-.006, .078 - (HEUP + SCHOUDER - .29 - .255), z * .022 - z * ZS)); LF.bot(li, BOT.handL + k, tmp); }
  }
  function eind() { nabij?.eind(); vlek.eind(); if (group.children.length + (nabij?.groep.children.length || 0) !== rang) { rang = group.children.length + (nabij?.groep.children.length || 0); naVlekken(group); vlek.mesh.renderOrder = 1; } for (let i = n; i < was; i++) B.setVisibleAt(i, false); was = n; lijf.eind(); lijfN?.eind(); dekens.eind(dekDt); }
  return { group, lijf, nabij, mesh: B, begin, teken, eind, zet, lid, get aantal() { return n; } };
}
export { ROL, LAST as LASTKLEUR };

/* ---------- dieren: elk exemplaar eigen vacht en postuur, binnen wat bij de soort hoort ---------- */
const VACHT = {
  geit: ['#2e2622', '#3b302a', '#5a4434', '#8a6a4e', '#a8865e', '#c9b08a', '#e8e0d0', '#7e7670'], schaap: ['#e9e2d2', '#e0d6c2', '#d6cab2', '#cbbfa6', '#efe8da'], schaapDonker: ['#4a3e34', '#5e5044'],
  ezel: ['#7a6a5c', '#8a7a6a', '#6a5c50', '#9a8a78', '#5a4c42', '#a89888', '#4a3e36'], paard: ['#6a4a36', '#5a3a28', '#8a6a4a', '#3a2e26', '#a08060', '#7a7068'],
  os: ['#a39584', '#8e8070', '#b8a890', '#6e6258', '#c8b8a0'], kip: ['#e9e2d2', '#a0522d', '#3a3030', '#c08a50', '#8a5a3a', '#d8c8a8'], hond: ['#3a2f28', '#c9b89a', '#8a6a4e', '#5a4a3a', '#d8cbb0', '#2a2422'],
};
export function vacht(soort, id) {
  const R = rng((id * 2246822519) ^ (soort.length * 977));
  let pal = VACHT[soort]; if (soort === 'schaap' && R() < .06) pal = VACHT.schaapDonker;
  let kleur;
  if (pal) { kleur = C(kies(R, pal)); if (R() < .35) kleur.lerp(C(kies(R, pal)), .3 + R() * .4); kleur.multiplyScalar(.9 + R() * .2); }
  else kleur = new THREE.Color(1, 1, 1).multiplyScalar(.86 + R() * .24);   // wild: dicht bij de soortkleur, met een eigen tint
  if (soort === 'ezel' || soort === 'paard' || soort === 'os') { const basis = C(VACHT[soort][0]); kleur.setRGB(Math.min(1.6, kleur.r / basis.r), Math.min(1.6, kleur.g / basis.g), Math.min(1.6, kleur.b / basis.b)); }   // die vormen zijn al gekleurd: hier een verhouding
  const groot = .86 + R() * .26;
  return { kleur, schaal: [groot * (.95 + R() * .1), groot * (.94 + R() * .12), groot * (.9 + R() * .22)] };
}
