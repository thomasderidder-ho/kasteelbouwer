/* Bomen met een echte takstructuur in de begroeiing (planten.js). De takken uit boomvorm.js zijn de ruimtelijke vorm; het blad staat op kaartjes die aan de uiteinden van de twijgen vastzitten.
   Kleur per seizoen en het verre beeld lopen door zoals bij alle planten: daarvoor staat er per uiteinde één kleurpunt (een driehoek zonder oppervlakte) in de vorm. Vergelijken met vroeger: ?kroon=oud */
import * as THREE from 'three';
import { takstructuur, buizen, BOUW } from './boomvorm.js';
import { h2 } from './land.js';
import { SOBER, KRONEN } from './stand.js';
import { zetVoet } from './stamvoet.js';
import { NAMEN } from './bladeren.js';
import { zetSchors } from './schors.js';
import { tooiVan, hangTooi } from './struiktooi.js';
export const eigenKroon = o => Object.assign(KROONSOORT, o);   // bomen uit eethout.js
const TAK = { kurkeik: 'kurktak', steeneik: 'eiktak', kastanje: 'kasttak', hakhout: 'kasttak', eik: 'lobtak', ahorn: 'ahorntak', olijf: 'olijftak', johannes: 'broodtak', peer: 'peertak', doorn: 'meitak', amandel: 'amandeltak', vijg: 'vijgtak', vijgstruik: 'vijgtak', vijgmuur: 'vijgtak', tamarisk: 'tamtak', cipres: 'ciprestak', cipresbreed: 'ciprestak', taxus: 'taxustak', taxusbos: 'taxustak', taxusstruik: 'taxustak', parasolden: 'pijntak', aleppoden: 'pijntak', kermesboom: 'kermestak', den: 'denbol', laricio: 'denbol' };
export const KROON = globalThis.__kruid && new URLSearchParams(globalThis.location?.search ?? '').get('kroon') !== 'oud' && KRONEN;
/* soort, hoogte, straal, zaad, blad, stam (kleur volgens hoogte), halve kaartmaat in meter; schaal: de vorm wordt groter gebouwd en dan verkleind, zodat de takken bij de echte boomhoogte passen */
const schors = (a, b, y0) => y => y < y0 ? a : b, KROONSOORT = {   /* eetbare bomen: zie eethout.js */
  kurkeik1: ['kurkeik', 5.8, 3.4, 47, [62, 74, 40], schors([84, 64, 50], [80, 70, 57], 1.1), .24], kurkeik2: ['kurkeik', 5.2, 3, 64, [66, 78, 44], schors([112, 58, 36], [92, 80, 66], 1.5), .24],
  steeneik1: ['steeneik', 3.05, 1.9, 5, [44, 57, 39], () => [74, 68, 60], .24, 2], steeneik2: ['steeneik', 3.4, 2, 11, [44, 57, 39], () => [74, 68, 60], .24, 2],
  kastanje1: ['kastanje', 9.6, 3.9, 12, [74, 96, 36], () => [74, 64, 54], .34], kastanje2: ['hakhout', 8, 3, 31, [76, 98, 36], () => [76, 66, 56], .34],
  /* oude kastanjes: twee hoge, oudkast3 blijft de lage holle boom uit oudhout.js */
  oudkast1: ['oudkastanje', 12.6, 4.7, 141, [74, 96, 36], () => [86, 74, 62], .34, 1, 'kasttak'], oudkast2: ['oudkastanje2', 11.4, 4.5, 120, [76, 98, 36], () => [84, 73, 62], .34, 1, 'kasttak'],
  laricio1: ['laricio', 14.5, 3.4, 5, [36, 47, 31], schors([92, 74, 62], [126, 90, 68], 4), .24], laricio2: ['laricio', 11.5, 3, 22, [38, 49, 32], schors([92, 74, 62], [126, 90, 68], 4), .24], zeeden1: ['den', 9.4, 2.9, 61, [43, 54, 32], schors([90, 62, 48], [104, 72, 54], 3), .21],
  /* enkel op andere eilanden (eilandflora.js): aleppoden licht en ijl, parasolden met een breed vlak scherm, johannesbrood laag, breed en donker; achteraan de twijg als die afwijkt van de bouw */
  aleppoden1: ['aleppoden', 8, 3.2, 83, [58, 70, 38], schors([104, 88, 76], [122, 98, 78], 3), .25, .95], aleppoden2: ['aleppoden', 6, 2.8, 29, [60, 72, 40], schors([104, 88, 76], [122, 98, 78], 2), .25, 1.1],
  parasolden2: ['parasolden', 8, 4, 29, [44, 60, 30], schors([96, 72, 58], [124, 84, 62], 2.6), .24, .95],   // staat op elk eiland behalve zand; even groot als de oude vorm, dus de plantenlijsten blijven geldig
  parasolden3: ['parasolden', 9.6, 5.2, 17, [44, 60, 30], schors([96, 72, 58], [124, 84, 62], 3), .2, .7],
  johannesbrood1: ['johannes', 3.1, 2.3, 23, [38, 53, 25], () => [82, 70, 60], .23, 1.7, 'broodtak'],
  /* donzige eik: losse, brede kroon op een korte stam, grijsgroen blad; amandel: klein, meerstammig en ijl, donkere schors */
  donzeik1: ['eik', 6.8, 3.3, 37, [72, 88, 48], () => [84, 78, 70], .3, 1, 'lobtak'], amandel2: ['amandel', 2.7, 1.65, 53, [82, 98, 54], () => [64, 56, 50], .3, 1.5, 'amandeltak'],
  /* eik, esdoorn, els en olijf: vroeger bollen op stokken. Els smal en opgaand met rond blad, olijf laag met grijs blad */
  eik1: ['eik', 5.6, 2.5, 47, [66, 86, 36], () => [70, 60, 50], .28, 1.45, 'lobtak'], eik2: ['eik', 5, 2.1, 52, [66, 86, 36], () => [70, 60, 50], .28, 1.45, 'lobtak'],
  ahorn1: ['ahorn', 4.9, 2.4, 117, [48, 68, 29], () => [58, 48, 40], .3, 1.4, 'ahorntak'], els1: ['steeneik', 5.8, 1.7, 83, [56, 80, 36], () => [62, 58, 52], .26, 1, 'pruiktak'],
  olijf1: ['olijf', 2.6, 1.5, 71, [92, 104, 74], () => [84, 78, 68], .24, 1.9, 'olijftak'], olijf2: ['olijf', 3, 1.5, 77, [92, 104, 74], () => [84, 78, 68], .24, 1.8, 'olijftak'],
  /* vroeger bollen op stokken; amandel als open vaas, vijg met kronkelende stammen en groot blad */
  amandel1: ['amandel', 3.6, 1.8, 59, [82, 98, 54], () => [58, 50, 45], .28, 1.4, 'amandeltak'], vijg1: ['vijg', 4.8, 2.7, 67, [60, 80, 38], () => [112, 106, 98], .42, 1, 'vijgtak'],
  tamarisk1: ['tamarisk', 3.1, 1.9, 91, [84, 104, 68], () => [84, 58, 46], .3, 1.35],
  cipres1: ['cipres', 9.2, 1.1, 41, [34, 50, 30], () => [92, 78, 66], .36, 1.6], cipres2: ['cipresbreed', 7.2, 1.45, 57, [38, 55, 33], () => [92, 78, 66], .36, 1.6],
  olijf3: ['olijfvaas', 3.1, 1.75, 83, [92, 104, 74], () => [84, 78, 68], .24, 1.7, 'olijftak'], olijf4: ['olijfstoof', 3.3, 1.75, 97, [90, 103, 73], () => [86, 80, 70], .24, 1.7, 'olijftak'], olijf5: ['olijfknot', 3, 1.45, 61, [94, 106, 76], () => [82, 76, 66], .24, 1.8, 'olijftak'],
  vijg4: ['vijgover', 3.3, 2.3, 87, [60, 80, 38], () => [112, 106, 98], .42, 1.2, 'vijgtak'],
  /* hogere, oudere vormen: vijg5 tegen een hoge muur, vijg6 over een tuinmuur */ vijg5: ['vijgmuur', 5.4, 2.7, 91, [60, 80, 38], () => [114, 108, 100], .42, 1.2, 'vijgtak'], vijg6: ['vijgover', 5, 2.9, 93, [60, 80, 38], () => [114, 108, 100], .42, 1.2, 'vijgtak'],
  vijg2: ['vijgstruik', 2.5, 1.7, 71, [58, 78, 37], () => [118, 112, 104], .4, 1.4, 'vijgtak'], vijg3: ['vijgmuur', 3.6, 2.4, 79, [60, 80, 38], () => [112, 106, 98], .42, 1.2, 'vijgtak'],
  taxus1: ['taxus', 6.4, 3.7, 611, [27, 42, 25], y => y < 2.2 ? [96, 60, 47] : [82, 54, 44], .32, 1.45], taxus2: ['taxus', 5.4, 3.1, 634, [28, 44, 26], y => y < 2 ? [96, 60, 47] : [82, 54, 44], .32, 1.4],
  taxus3: ['taxusbos', 1.7, 1.4, 652, [31, 48, 28], () => [88, 58, 46], .24, 2.3], taxus4: ['taxusbos', 1.1, .9, 671, [34, 52, 30], () => [88, 58, 46], .2, 2.9],
  /* tussen jong en volgroeid: ongeveer 3 m, struikig, dicht en zeer donker (Thomas 26-12) */
  taxus5: ['taxusstruik', 3.1, 1.75, 693, [21, 35, 21], () => [82, 54, 44], .25, 1.7],
  /* kermeseik die oud werd en boven de vraat uitgroeide: een boompje van 3 m op enkele kromme stammen */
  kermeseik2: ['kermesboom', 3.1, 1.9, 37, [50, 66, 32], () => [98, 92, 84], .2, 2.1] };
export const isKroon = naam => KROON && naam in KROONSOORT;

export function maakKroon(naam, klaar) { const [soort, H, R, zaad, blad, stam, kaart, maat = 1, twijg] = KROONSOORT[naam], G = takstructuur(soort, H * maat, R * maat, zaad), b = buizen(G, SOBER ? { stapel: 4, grof: soort === 'els' ? 0 : .011, kegel: Math.min(2, maat) * (SOBER === 'licht' ? .04 : .03), stuk: SOBER === 'licht' ? 1 : 2 } : { stapel: 2, grof: soort === 'els' ? 0 : .0075, /* aan de kale els hangen katjes en proppen: elk twijgje moet er zijn, anders zweven ze */ fijn: .015, glad: .009 }), n = b.p.length / 3, e = G.einden.length, p = new Float32Array((n + e * 3) * 3), k = new Uint8Array(p.length), t = new Uint8Array(n + e * 3), no = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const y = b.p[i * 3 + 1] / maat, c = stam(y), dun = b.u[i * 3 + 2], v = (.86 + .28 * h2(Math.floor(b.u[i * 3] * 3), Math.floor(b.u[i * 3 + 1] * 9))) * (dun < .03 ? .82 : 1); for (let a = 0; a < 3; a++) { p[i * 3 + a] = b.p[i * 3 + a] / maat; no[i * 3 + a] = b.n[i * 3 + a]; k[i * 3 + a] = Math.min(255, c[a] * v); } }
  G.einden.forEach((q, i) => { const v = .84 + .3 * h2(q.tros, zaad) * .5 + .16 * h2(i, 71); for (let j = 0; j < 3; j++) { const o = n + i * 3 + j; for (let a = 0; a < 3; a++) { p[o * 3 + a] = (q.p[a] + q.d[a] * kaart * 1.2) / maat; k[o * 3 + a] = Math.min(255, blad[a] * v); } t[o] = 255; } });
  { const st = G.takken[0], i = st.p.findIndex(q => q[1] > H * maat * .1); zetVoet(naam, { w: st.r[Math.max(1, i)] / maat * 1.02 + (BOUW[soort]?.stammen > 1 ? H * .026 : 0), breed: BOUW[soort]?.stammen > 1 ? 1.5 : /eik/.test(soort) ? 2 : 1.75, hoog: BOUW[soort]?.stammen > 1 ? 1.5 : 2.6 }); }
  const s = klaar(naam, p, k, t); s.geo.attributes.normal.array.set(no, 0); s.geraamte = p.slice(0, n * 3); s.kaalK = k.slice(0, n * 3); s.kaalN = no; s.kroon = { twijg, G, kaart: kaart / maat, maat, n };
  const sb = new Float32Array(n * 4); for (let i = 0; i < n; i++) sb.set([b.u[i * 3] / maat, b.u[i * 3 + 1], b.top[i] / maat, 0], i * 4); s.schorsO = { maat }; return zetSchors(s, sb, s.schorsO); }

/* kaartjes aan de uiteinden: de steel van de getekende twijg zit op het einde van de tak, de kaart volgt de tak en ligt met haar vlak naar buiten. Het licht volgt de ronding van de bladmassa waar de twijg bij hoort */
/* 10 bij de plaats in het vel = dit is één volledige twijg, dus van dichtbij niet in kleinere herhalingen opdelen */
export function kroonKaarten(s, B1, vak, KOL, RIJ, fijn) { const { G, kaart, maat, n, twijg } = s.kroon, V = (a) => new THREE.Vector3(...a), [vx, vy] = vak(NAMEN.indexOf(twijg || TAK[G.soort])), bv = vak(B1.bloem).map((v, a) => v - [vx, vy][a]), P = [], NO = [], UV = [], S0 = [], BL = [], bron = [], tint = [], naald = /den|laricio/.test(G.soort), per = SOBER ? 2 : (fijn > 1.2 ? 3 : 2) + (naald ? 1 : /kastanje/.test(G.soort) ? 0 : 1) | 0, op = V([0, 1, 0]), R = (q, j) => h2(s.nr * 7 + q * 3 + 1, j);
  G.einden.forEach((q, i) => { const t = G.trossen[q.tros], d = V(q.d).normalize(), uit = V(q.p).sub(V(t.c)).divide(V([t.a, t.b, t.a])); uit.addScaledVector(V([q.p[0], 0, q.p[2]]).normalize(), .35).addScaledVector(op, .3).normalize(); if (B1.stand === 'hang') /* wat hangt, krijgt daarna eventueel nog extra gewicht (heft) */ d.addScaledVector(op, -.45).normalize(); /* naalden van de schermden staan rechtop op het scherm: vlakke onderkant, bolle bovenkant */ const heft = G.soort === 'parasolden' ? 1.1 : G.soort === 'aleppoden' ? .45 : /^etna/.test(G.soort) ? -.75 : 0; if (heft) d.addScaledVector(op, heft).normalize();
    for (let c = 0; c < per; c++) { const g = kaart * (.78 + .44 * R(i, c)) * (per > 2 ? .92 : SOBER ? naald ? 1.3 : 1.18 : 1.1), a = V([R(i, c + 5) - .5, R(i, c + 9) - .5, R(i, c + 13) - .5]), Y = d.clone().addScaledVector(a, .5 + c * .9).normalize(), D = uit.clone().addScaledVector(V([R(i, c + 17) - .5, R(i, c + 21) - .5, R(i, c + 25) - .5]), 1.5); D.addScaledVector(Y, -D.dot(Y)); if (D.lengthSq() < .01) D.set(Y.z, 0, -Y.x); D.normalize(); const X = Y.clone().cross(D).multiplyScalar(R(i, c + 29) < .5 ? g : -g), h = V(q.p).divideScalar(maat).addScaledVector(Y, g * .82), nn = uit.clone().addScaledVector(D, .3 * Math.sign(D.dot(uit) || 1)).normalize(); Y.multiplyScalar(g);
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(X.x * x + Y.x * y, X.y * x + Y.y * y, X.z * x + Y.z * y); S0.push(h.x, h.y, h.z); NO.push(nn.x, nn.y, nn.z); UV.push(10 + vx + (x * .5 + .5) / KOL, vy + (y * .5 + .5) / RIJ); BL.push(...bv); } bron.push(n + i * 3); tint.push(.84 + .32 * R(i, c + 33)); } });
  /* bloemen en vruchten van fruitbomen, aan de uiteinden van de twijgen, zoals bij de struiken */
  const tooi = tooiVan(s.naam), extra = tooi && hangTooi(tooi, G.einden.map(q => { const t = G.trossen[q.tros], u = V(q.p).sub(V(t.c)).divide(V([t.a, t.b, t.a])).addScaledVector(op, .3).normalize(); return { p: V(q.p).divideScalar(maat), d: V(q.d).normalize(), n: u, licht: .5 + .5 * u.y > .3 ? 1 : .4 }; }), kaart, { P, S0, NO, UV, BL });
  const g = new THREE.BufferGeometry(), zet = (k, v, m) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), m)); zet('position', P, 3); zet('hart', S0, 3); zet('normal', NO, 3); zet('uv', UV, 2); zet('bl', BL, 2); return { geo: g, bron, tint, n: P.length / 3, extra }; }
