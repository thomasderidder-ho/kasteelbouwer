/* Zomerlinde, Tilia platyphyllos (beslislijst van Thomas, 26 december 2026: "nu, zeldzaam in koele dalen", met de vraag of het Tilia tomentosa kon zijn).
   Gekozen voor de zomerlinde: Kew (Plants of the World Online) geeft haar als inheems op Corsica en Sicilië, in Italië, Frankrijk en Spanje; de zilverlinde (T. tomentosa) is enkel inheems van de Balkan tot Turkije en de Levant.
   Vorm: rechte stam, hoge dichte koepel; jong een smalle kegel (linde2). Groot, scheef hartvormig, gezaagd blad. In de Oogsttijd hangende bleekgele bloemen aan een lang schutblad, in de Droge tijd groene bolletjes, in de Zaaitijd bruine schutbladen aan een goudgele kroon.
   Bronnen (geraadpleegd 26 december 2026): Kew POWO; European Atlas of Forest Tree Species (blad tot 15 cm, bloei juni en juli, onderaan hellingen op kalkrijke grond). Vergeleken met veldfoto's per maand (iNaturalist Open Data; er zit geen foto in het spel).
   Plaats: komt in de plaats van een gewone loofboom, enkel op koele, vochtige plekken en hoogstens enkele per eiland (zetLinden hieronder). Bloemen en vruchten zijn ongeveer de echte maat (Thomas 26-12: "Bloei kleiner"). */
import { h2, glad } from './land.js';
import { PLEKKEN } from './jaar1/plekken.js';
import { ONDERGROND, STEEN } from './leefwereld.js';
import { KLASSE_C } from './corsica.js';
import { EILAND } from './eilanden/nu.js';
import { V, tel, jaar } from './kruidkaart.js';
import { TOOI, OP } from './struiktooi.js';
import { eigenKroon, KROON } from './kroon.js';
import { TINT, LEVEN } from './kruidlaag.js';
import { BLADRIJK } from './bladeren.js';
/* houdt haar eigen hout in de winter en krijgt dus geen aparte kale vorm in planten.js */
export const LINDE = !!(BLADRIJK && KROON);
if (LINDE) { KLASSE_C.linde = 'loof'; const stam = y => y < 2 ? [84, 80, 72] : [88, 80, 68]; eigenKroon({ linde1: ['linde', 9, 3.3, 131, [44, 68, 27], stam, .25, 1.05, 'lindetak'], linde2: ['lindejong', 5.6, 1.6, 143, [48, 74, 29], stam, .22, 1.3, 'lindetak'] });
  TINT.linde = { regen: [.95, .9, .7], bloei: [1.34, 1.36, .8], groei: [1.2, 1.24, .86], oogst: [1, 1.04, .9] };
  LEVEN.linde = { regen: [0], bloei: [0] };   /* loopt pas in april uit */
  TOOI.linde = { delen: [
    /* schutblad */ jaar([164, 112, 56, .8], null, null, null, [172, 196, 104, 1], [178, 172, 100, 1]),
    /* bloemen */ jaar(null, null, null, null, [226, 218, 138, 1], null),
    /* bolronde vruchtjes */ jaar([128, 108, 74, .8], null, null, null, null, [146, 156, 92, 1])],
    bouw(b, uit, m) { uit.forEach((q, k) => { if (h2(k, 991) > tel(.62, .5)) return; for (let i = 0; i < tel(2, 1); i++) { const a = k * 2.4 + i * 2.6, P = q.p.clone().addScaledVector(q.d, m * (.5 + .5 * i)).addScaledVector(q.n, m * .3), d = V(Math.cos(a) * .4, -1, Math.sin(a) * .4).normalize();
      b.twijg('lindevlag', P, d, .088, .013, OP, 0, .9 + .2 * h2(k, 992 + i), 2, k + i); const Q = P.clone().addScaledVector(d, .04), v = V(Math.cos(a + 1.4) * .22, -1, Math.sin(a + 1.4) * .22).normalize(); b.twijg('lindetros', Q, v, .078, .034, OP, 1, .92 + .16 * h2(k, 994 + i), 2, k + i);
      for (let j = 0; j < tel(3, 2); j++) { const e = a + j * 2.1; b.kom('vrucht', Q.clone().addScaledVector(v, .056 + .009 * j).add(V(Math.cos(e) * .017, 0, Math.sin(e) * .017)), v, .0095, -.0105, OP, 2, .9 + .2 * h2(k + j, 996), 4); } } }); } }; }

/* Hoogstens drie plekken per eiland, minstens 70 m uit elkaar: vochtige grond in een dal of kom, liefst met een dikke, kalkrijke bodem, niet vlak bij zee. Daar wordt een gewone loofboom een zomerlinde, met soms een jonge ernaast.
   De boom behoudt zijn nummer en plaats, dus houtkap en bewaarde spelen blijven kloppen. Niet binnen 40 m van een kampplek: daar rekent het spel met de luwte van de bomen zoals ze gebakken zijn */
const steen = ONDERGROND[EILAND?.steen] || ONDERGROND[EILAND?.gesteente] || ONDERGROND.graniet;
export function zetLinden(P, S, land) { const W = land.leef, Gr = land.raster.grof, nr = Object.fromEntries(S.map((s, i) => [s.naam, i])); if (!W || EILAND?.alles || !('linde1' in nr)) return;
  const gast = new Set(P.map(p => p.gast).filter(Boolean)), loof = new Set(S.map((s, i) => /^(eik|donzeik|kastanje|els|ahorn)\d/.test(s.naam) ? i : -1)), L = []; P.forEach((p, i) => { if (!loof.has(p.s) || p.vast || p.weg || gast.has(p) || p.sx < .6 || PLEKKEN.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 40)) return; const h = Gr(p.x, p.z), vocht = W.lees(W.vocht, p.x, p.z), g = STEEN[steen(p.x, h, p.z)], kom = [0, 1, 2, 3, 4, 5, 6, 7].reduce((s, k) => s + Gr(p.x + 14 * Math.cos(k * .785), p.z + 14 * Math.sin(k * .785)), 0) / 8 - h;
    const f = glad(.34, .6, vocht) * glad(-1, 1.6, kom) * (.6 + .4 * g.kalk) * glad(.1, .5, g.bodem) * glad(2.5, 7, h) * (.8 + .2 * h2(i, 997)); if (f > .1) L.push([f, p, i]); });
  L.sort((a, b) => b[0] - a[0]); const G = []; for (const [, p, i] of L) { if (G.length >= 3) break; if (G.some(g => Math.hypot(g.x - p.x, g.z - p.z) < 70)) continue; G.push(p); const zet = (q, naam, m) => { q.s = nr[naam]; q.sx = q.sy = q.m = m; };
    const bij = L.filter(([, q]) => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 13).sort((a, b) => Math.hypot(a[1].x - p.x, a[1].z - p.z) - Math.hypot(b[1].x - p.x, b[1].z - p.z)); zet(p, 'linde1', .92 + .33 * h2(i, 998)); bij.slice(0, 1 + (h2(i, 999) < .4)).forEach(([, q, j]) => zet(q, 'linde2', .7 + .5 * h2(j, 998))); } }
