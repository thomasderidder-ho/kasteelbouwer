/* Struiken met een echt vertakt geraamte in de begroeiing (planten.js), op dezelfde manier als de boomkronen (kroon.js).
   struikvorm.js blijft de enige plaats waar de groeivorm staat: zijn bollen, pluimen en takken worden hier niet als vlakken gebouwd maar als plan gelezen:
     bol    uiteinden verdeeld over de buitenkant, met minder waar bollen in elkaar zitten
     pluim  een scheut met zijtwijgjes tot aan de straal van de pluim
     tak    begin van het houtwerk
   Elk uiteinde zoekt dan de kortste weg langs bestaand hout naar de voet. Wat een tak draagt, bepaalt zijn dikte. Op elk uiteinde hangen enkele kaartjes met één twijg op ware grootte (bladeren.js, namen op ...tak).
   Kleur per seizoen en het verre beeld lopen door via één kleurpunt per uiteinde (driehoek zonder oppervlakte). Vergelijken met vroeger: ?struikkroon=oud */
import * as THREE from 'three';
import { h2 } from './land.js';
import { SOBER, KRONEN } from './stand.js';
import { buizen } from './boomvorm.js';
import { BLADRIJK, NAMEN } from './bladeren.js';
import { tooiVan, hangTooi } from './struiktooi.js';
const V = (...a) => new THREE.Vector3(...a), GULDEN = 2.39996, klem = v => Math.max(0, Math.min(1, v));
const KEUZE = new URLSearchParams(globalThis.location?.search ?? '').get('struikkroon');
export const STRUIKKROON = globalThis.__kruid && KEUZE !== 'oud' && KRONEN;
/* twijg: tekening; kaart: halve kaartmaat in meter (de tekening is daarop gemaakt, dus hier zit de bladmaat in); dicht: uiteinden per m² bol; stap: afstand tussen zijtwijgjes op een pluim in kaartmaten;
   op: hoe sterk een twijg zich opricht; bloei: deel van de uiteinden met bloem op bollen; bm: maat van het bloemkaartje; dik: dikte van een eindtwijg in meter */
export const SOORT = {
  arbousier: { twijg: 'aardtak', kaart: .19, dicht: 17, op: .4, bloei: .12, bm: .4, dik: .0028 },
  boomheide: { twijg: 'heidetak', kaart: .2, stap: .42, op: .8, bm: 1, bt: 'heidebloei', dik: .0024 },
  filaria: { twijg: 'filariatak', kaart: .15, dicht: 23, stap: .6, op: .55, dik: .003 },
  sneeuwbal: { twijg: 'sneeuwtak', kaart: .165, dicht: 29, op: .35, dik: .0034 },
  cytisus: { twijg: 'bremtak', kaart: .15, stap: .42, op: .55, bm: 1, bt: 'bremtros', dik: .0024 },
  brem: { twijg: 'roedetak', kaart: .19, stap: .44, op: .95, bm: 1, bt: 'bremtros', dik: .002 },
  cistusr: { twijg: 'rozetak', kaart: .115, dicht: 46, op: .4, dik: .0024 },
  cistus: { twijg: 'cistustak', vrij: .2, kaart: .125, dicht: 52, stap: .5, op: .6, dik: .0022 },
  cistus2: { twijg: 'rozetak', kaart: .105, dicht: 60, op: .4, dik: .002 },   /* saliebladige cistus: blad eirond, niet smal */
  wolfsmelk: { twijg: 'wolfstak', kaart: .125, dicht: 34, op: .5, bloei: .34, bm: .6, dik: .0027 },
  braam: { twijg: BLADRIJK ? 'braamblad' : 'braamtak', kaart: .215, dicht: 13, stap: .6, op: .3, dik: .0017 },
  mastiek: { twijg: 'mastiektak', kaart: .14, dicht: 40, stap: .6, op: .4, bloei: .05, bm: .5, dik: .003 },
  mirte: { twijg: 'mirtetak', vrij: .2, kaart: .115, stap: .5, op: .75, bm: .6, dik: .0022 },
  vuur: { twijg: BLADRIJK ? 'pruikblad' : 'pruiktak', kaart: .125, dicht: 27, op: .55, dik: .0034 },
  rozemarijn: { twijg: 'rozemnaald', kaart: .155, stap: .46, op: 1.1, dik: .0024 },   /* rozemarijn, kermeseik en tijm: enkel op andere eilanden, zie eilandflora.js */
  kermeseik: { twijg: 'kermestak', kaart: .105, dicht: 62, op: .4, dik: .003 },
  tijm: { twijg: 'mirtetak', kaart: .06, dicht: 150, op: .7, dik: .0014 },
  jeneverbes: { twijg: 'jenevertak', vrij: .1, kaart: .15, stap: .25, op: .7, dik: .0022 },
  genista: { twijg: 'stekeltak', kaart: .085, dicht: 215, op: .5, bloei: .62, bm: .9, bt: 'vlindertak', dik: .0008 },
  vlam: { twijg: 'terptak', kaart: .2, dicht: 14, op: .3, dik: .0036 } };
const GROOT = SOBER ? 1.2 : 1, van = naam => SOORT[naam] || SOORT[naam.replace(/\d$/, '')];
export const isStruik = naam => STRUIKKROON && !!van(naam);
export const plan = () => ({ tak: [], bol: [], pluim: [], bloem: [] });

function groei(naam, L, zaad) { const o = van(naam), R = (a, b) => h2(zaad * 23 + a, b + 11), K = [], uit = [], bollen = L.bol, w = Math.max(...bollen.map(b => Math.hypot(b.c.x, b.c.z) + b.r), .3);
  const knoop = (p, ouder) => { K.push({ p, ouder, n: 0, weg: ouder < 0 ? 0 : K[ouder].weg + p.distanceTo(K[ouder].p) }); return K.length - 1; };
  const dichtst = (q, mild = .3) => { let best = 0, kost = 1e9; for (let i = 0; i < K.length; i++) { const k = K[i]; if (L.tak.length && k.p.y < Math.min(.3, q.y * .6)) continue; const d = k.p.distanceTo(q), c = d * (1.25 - .45 * (q.y - k.p.y) / (d + .01)) + k.weg * mild; if (c < kost) { kost = c; best = i; } } return best; };
  const lijn = (i, B, knik, stap = .13, eind = null) => { const A = K[i].p.clone(), l = A.distanceTo(B), n = Math.max(1, Math.round(l / stap)); for (let j = 1; j <= n; j++) { const t = j / n, p = eind ? A.clone().lerp(eind, t).lerp(eind.clone().lerp(B, t), t) : A.clone().lerp(B, t); if (j < n) p.add(V(R(K.length, 1) - .5, R(K.length, 2) - .5, R(K.length, 3) - .5).multiplyScalar(knik)); i = knoop(p, i); } return i; };
  /* laatste stuk naar een twijg: vertrekt in de richting van de tak waar het uit groeit, buigt dan door naar de richting van de twijg. Zo zit er geen hoek in de oksel */
  const bocht = (i, B, d) => { const A = K[i].p.clone(), l = A.distanceTo(B), o1 = K[i].ouder >= 0 ? A.clone().sub(K[K[i].ouder].p).normalize() : V(0, 1, 0), m = K.length, C1 = A.clone().addScaledVector(o1, l * .38).addScaledVector(V(R(m, 1) - .5, R(m, 2) - .5, R(m, 3) - .5), l * .22), C2 = B.clone().addScaledVector(d, -l * .42), n = Math.max(2, Math.min(6, Math.round(l / .06))), c = new THREE.CubicBezierCurve3(A, C1, C2, B); for (let j = 1; j <= n; j++) { const p = c.getPoint(j / n); p.y = Math.max(p.y, Math.min(.02, B.y)); i = knoop(p, i); } return i; };
  /* hout: de getekende takken; ontbreken die, dan één stammetje naar het hart van de grootste bollen. Elke stam begint een halve meter onder de grond, zodat hij op een helling niet zweeft */
  knoop(V(0, -.12, 0), -1); const takken = L.tak.filter(t => t[0].y < .05); for (const [A, , B] of takken) lijn(knoop(V(A.x * 2.2, -.5, A.z * 2.2), -1), B, .07, .15, A.clone().lerp(B, .5).setY(B.y * .36)); for (const [A, , B] of L.tak) if (A.y >= .05) lijn(dichtst(A), B, .03, .12);
  if (!L.tak.length) for (const b of bollen.slice(0, 7)) lijn(0, b.c.clone().setY(b.c.y - b.h * .2), .06, .12, V(b.c.x * .4, b.c.y * .4, b.c.z * .4));
  const hoog = Math.max(.3, ...L.pluim.map(q => q.pt[q.pt.length - 1].y));   /* binnenin en onderaan donkerder: zo krijgt een brem diepte en een schaduwkant */
  /* pluimen: de as is een tak, met zijtwijgjes die naar de top toe korter worden en meer meelopen */
  L.pluim.forEach(({ pt, r, bloei }, k) => { const as = new THREE.CatmullRomCurve3(pt), len = as.getLength(), stap = o.kaart * o.stap, n = Math.max(4, Math.round(len / stap)); let i = lijn(dichtst(pt[0]), pt[0], .03); for (let j = 1; j <= n; j++) { const t = j / n, p = as.getPoint(t), d = as.getTangent(t); i = knoop(p.clone().add(V(R(k, j) - .5, 0, R(k, j + 50) - .5).multiplyScalar(.03)), i); const a = j * GULDEN + k, u = V(Math.cos(a), 0, Math.sin(a)).addScaledVector(d, -V(Math.cos(a), 0, Math.sin(a)).dot(d)).normalize(), wijd = j === n ? 0 : r * (1.15 - t * .8) * (.45 + .6 * R(k * 40 + j, 4)), q = p.clone().addScaledVector(u, wijd).addScaledVector(d, wijd * .8), nn = u.clone().multiplyScalar(.35).add(V(p.x, .25 * w, p.z).normalize()).normalize();
      if (q.y < .03) q.y = .03; uit.push({ p: q, d: d.clone().multiplyScalar(.55 + .5 * o.op).addScaledVector(u, j === n ? 0 : .75).normalize(), n: nn, k: wijd > .05 ? null : i, bij: i, licht: klem(.12 + .42 * t + .22 * Math.min(1, q.y / hoog) + .2 * Math.min(1, Math.hypot(q.x, q.z) / w) + .12 * R(k * 40 + j, 5)), tros: k, bloem: bloei && R(k * 40 + j, 6) < bloei(t) * 1.15 }); } });
  /* bollen */
  bollen.forEach(({ c, r, h }, l) => { const n = Math.round(o.dicht * 12.6 * r * (r + h) / 2); for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + .5) / n; if (y < -.75) continue; const a = k * GULDEN + l, q = Math.sqrt(1 - y * y), d = V(Math.cos(a) * q, y, Math.sin(a) * q), m = l * 300 + k, e = .7 + .32 * R(m, 2), p = V(c.x + d.x * r * e, c.y + d.y * h * e * (y < 0 ? .75 : 1), c.z + d.z * r * e); if (p.y < (L.tak.length ? .16 : .05)) continue; let diep = 0; bollen.forEach((b, i) => { if (i !== l) diep = Math.max(diep, 1 - Math.hypot((p.x - b.c.x) / b.r, (p.y - b.c.y) / b.h, (p.z - b.c.z) / b.r)); }); if (diep > .3 && R(m, 3) < .85) continue;
      const nn = V(d.x / r, d.y / h, d.z / r).normalize(); uit.push({ p, d: d.clone().multiplyScalar(1 - o.op).add(V((R(m, 4) - .5) * .5, o.op, (R(m, 5) - .5) * .5)).normalize(), n: nn, k: null, licht: klem(.55 + .34 * y + .3 * (.5 - diep) * .6 + .18 * (R(m, 7) - .5)), tros: l, bloem: o.bloei && y > -.2 && R(m, 6) < o.bloei }); } });
  if (o.vrij) for (let i = uit.length - 1; i >= 0; i--) if (uit[i].p.y < o.vrij) uit.splice(i, 1);   /* geen losse plukjes blad op de grond rond de voet */
  /* Mac en iPhone: één op de drie uiteinden valt weg, de overblijvende twijgen worden iets groter (GROOT) */
  if (SOBER) for (let i = uit.length - 1; i >= 0; i--) if (i % 3 === 1 && !uit[i].bloem) uit.splice(i, 1);
  uit.filter(q => q.k === null).map(q => ({ q, d: q.bij ?? Math.min(...K.map(k => k.p.distanceToSquared(q.p))) })).sort((a, b) => a.d - b.d).forEach(({ q }) => { q.k = bocht(q.bij ?? dichtst(q.p), q.p, q.d); });
  /* knikken gladstrijken; dan de dikte: de doorsnede onder een splitsing is de som van wat erboven zit */
  const kind = K.map(() => []); K.forEach((k, i) => { if (k.ouder >= 0) kind[k.ouder].push(i); }); for (let n = 0; n < 4; n++) K.map((k, i) => { if (k.ouder < 0 || !kind[i].length) return null; const m = V(); for (const c of kind[i]) m.add(K[c].p); return m.divideScalar(kind[i].length).add(K[k.ouder].p).multiplyScalar(.5); }).forEach((m, i) => { if (m) K[i].p.lerp(m, .5); });
  for (const q of uit) for (let i = q.k; i >= 0; i = K[i].ouder) K[i].n++;
  const straal = k => o.dik * 1.55 * Math.pow(k.n, .41) * (1 + .45 * Math.exp(-Math.max(0, k.p.y) * 6)), T = [], gedaan = new Set(), volg = i => { const p = [], r = []; if (K[i].ouder >= 0) { const u = K[K[i].ouder]; p.push(u.p.toArray()); r.push(Math.min(straal(u), straal(K[i]) * 1.4)); } while (i !== undefined) { gedaan.add(i); p.push(K[i].p.toArray()); r.push(straal(K[i])); i = kind[i].filter(c => K[c].n).sort((a, b) => K[b].n - K[a].n)[0]; } T.push({ p, r }); };
  K.forEach((k, i) => { if (k.ouder >= 0 && k.n && !gedaan.has(i)) volg(i); });
  /* losse bloemen uit het plan: aan het dichtste uiteinde, op de plaats waar ze getekend waren */
  const bloemen = L.bloem.map(b => ({ p: b.c, n: b.n, r: b.r })); return { takken: T, uit, bloemen }; }

export function maakStruik(naam, L, klaar, blad, stam, bloem, zaad = 3) { const o = van(naam), tooi = tooiVan(naam); if (tooi) L.bloem.length = 0; const G = groei(naam, L, zaad); if (tooi) for (const q of G.uit) q.bloem = false; /* struiktooi.js hangt er eigen bloemen en vruchten aan */ const b = buizen({ takken: G.takken }, SOBER ? { stapel: 3, kegel: o.dik * 2.4, stuk: SOBER === 'licht' ? 1 : 2 } : { stapel: 2 }), n = b.p.length / 3, U = [...G.uit.map(q => ({ p: q.p.clone().addScaledVector(q.d, o.kaart), licht: q.licht, tros: q.tros, t: q.bloem ? 100 : 255 })), ...G.bloemen.map(q => ({ p: q.p, licht: 1, tros: 0, t: 100 }))], e = U.length, p = new Float32Array((n + e * 3) * 3), k = new Uint8Array(p.length), t = new Uint8Array(n + e * 3);
  for (let i = 0; i < n; i++) { const c = typeof stam === 'function' ? stam(b.p[i * 3 + 1]) : stam, v = (.55 + .35 * h2(Math.floor(b.u[i * 3] * 5), Math.floor(b.u[i * 3 + 1] * 5))) * (.7 + .3 * klem(b.p[i * 3 + 1] / .8)); for (let a = 0; a < 3; a++) { p[i * 3 + a] = b.p[i * 3 + a]; k[i * 3 + a] = Math.min(255, c[a] * v); } }
  U.forEach((q, i) => { const v = q.t === 100 ? (.38 + .74 * q.licht) * (.92 + .16 * h2(i, 75)) : (.64 + .5 * q.licht) * (.94 + .12 * h2(q.tros, zaad + 72)) * (.95 + .1 * h2(i, 71)), c = q.t === 100 ? bloem : blad; for (let j = 0; j < 3; j++) { const x = n + i * 3 + j; q.p.toArray(p, x * 3); for (let a = 0; a < 3; a++) k[x * 3 + a] = Math.min(255, c[a] * v); t[x] = q.t; } });
  const s = klaar(naam, p, k, t, { struikkroon: { G, n, o, tooi } }); s.geo.attributes.normal.array.set(b.n, 0); return s; }

/* kaartjes: de steel van de twijg zit op het uiteinde; de kaartjes van één uiteinde staan gekruist rond dezelfde twijg. Het licht volgt de bladmassa, met een klein deel van het kaartje zelf en een deel naar boven: blad draait zich naar de hemel, dus een twijg aan de schaduwkant wordt niet zwart naast een helle */
export function struikKaarten(s, B1, vak, KOL, RIJ, fijn) { const { G, n, o, tooi } = s.struikkroon, [vx, vy] = vak(NAMEN.indexOf(o.twijg)), bv = vak(o.bt ? NAMEN.indexOf(o.bt) : B1.bloem).map((v, a) => v - [vx, vy][a]), P = [], NO = [], UV = [], S0 = [], BL = [], bron = [], tint = [], per = fijn > 1.2 && !SOBER ? 3 : 2, R = (q, j) => h2(s.nr * 7 + q * 3 + 1, j), hoek = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  const kaart = (hart, X, Y, nn, src, tt) => { for (const [x, y] of hoek) { P.push(X.x * x + Y.x * y, X.y * x + Y.y * y, X.z * x + Y.z * y); S0.push(hart.x, hart.y, hart.z); NO.push(nn.x, nn.y, nn.z); UV.push(10 + vx + (x * .5 + .5) / KOL, vy + (y * .5 + .5) / RIJ); BL.push(...bv); } bron.push(src); tint.push(tt); };
  G.uit.forEach((q, i) => { const w0 = R(i, 3) * 3.14, src = n + i * 3, m = o.kaart * GROOT * (.82 + .36 * R(i, 4)) * (per > 2 || SOBER ? 1 : 1.12) * (q.bloem ? .5 + .5 * (o.bm || 1) : 1); for (let c = 0; c < per; c++) { const Y = q.d.clone().add(V(R(i, c + 5) - .5, R(i, c + 9) - .5, R(i, c + 13) - .5).multiplyScalar(.45)).normalize(), D = q.n.clone().addScaledVector(Y, -q.n.dot(Y)); if (D.lengthSq() < .02) D.set(Y.z, .01, -Y.x); D.normalize().applyAxisAngle(Y, c ? w0 * .4 + c * 3.14 / per : (R(i, 21) - .5) * .7); const X = Y.clone().cross(D).multiplyScalar(R(i, c + 29) < .5 ? m : -m), nn = q.n.clone().addScaledVector(D, .25 * Math.sign(D.dot(q.n) || 1)).add(V(0, .4, 0)); nn.y = Math.max(nn.y, .12); nn.normalize(); kaart(q.p.clone().addScaledVector(Y, m * .9), X, Y.multiplyScalar(m), nn, src, .9 + .2 * R(i, c + 33)); } });
  G.bloemen.forEach((q, i) => { const m = q.r * 1.6, Y = V(R(i, 41) - .5, R(i, 42) - .5, R(i, 43) - .5).addScaledVector(q.n, -.0), D = q.n.clone(); Y.addScaledVector(D, -Y.dot(D)).normalize(); kaart(q.p.clone(), Y.clone().cross(D).multiplyScalar(m), Y.multiplyScalar(m), q.n, n + (G.uit.length + i) * 3, .9 + .2 * R(i, 44)); });
  const extra = tooi && hangTooi(tooi, G.uit, o.kaart, { P, S0, NO, UV, BL });
  const g = new THREE.BufferGeometry(), zet = (k, v, m) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), m)); zet('position', P, 3); zet('hart', S0, 3); zet('normal', NO, 3); zet('uv', UV, 2); zet('bl', BL, 2); return { geo: g, bron, tint, n: P.length / 3, extra }; }
