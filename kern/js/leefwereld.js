/* Leefwereld: de basisregels voor wat waar groeit. Zuivere data, zonder tekenwerk.
   Volgorde, want elke stap bouwt op de vorige:
     gesteente -> bodem (dikte, kalk, hoeveel water wegzakt) -> vocht -> zon en zeewind -> gebruik (geiten, houtkap, voetpaden) -> bomen -> heesters -> kruiden.
   Bomen geven schaduw, strooisel en luwte door aan de heesters, en die aan de kruiden (dat laatste zit in planten.js, met het veld 'kroon').
   Een ander klimaat is een aparte ingang (klimaat.js): het verandert zon, vocht en de lijst van soorten; zonder keuze geldt de Middellandse Zee.
   Een nieuw eiland vraagt enkel een ander gesteente in STEEN en een andere hoogtekaart; een nieuwe soort is één regel in SOORT.
   Voor de ronde over water: geef 'water' mee, een functie (x, z) -> [afstand tot de oever, waterhoogte]. Bron, beek en poel werken dan vanzelf door.

   Bronnen (geraadpleegd 23 december 2026): na het vertrek van de herders eerst zonminnend grasland en lage heesters, na 20 tot 55 jaar dicht bos (375 proefvlakken op
   Corsica, Acta Oecologica 2000, samenvatting via AGRIS); dicht bij de stal wordt zwaarder begraasd en cistus wordt door geiten gemeden (core.ac.uk 36211084); maquis op zure
   grond, garrigue met open plekken op kalk (Wikipedia, Garrigue); kurkeik en olijf tot ca. 600 m, dennen hoger (Lonely Planet, Corse). De getallen per soort zijn schattingen. */
import { klem, mix, glad, fbm } from './land.js';
import { laagOp } from './eilanden/lagen.js';
import { HOOFDWIND, windveld, windpast } from './wind.js';
import { KLIMAAT } from './klimaat.js';

/* bodem: dikte op vlak land (m); door: deel van de regen dat wegzakt; kalk: 0 zuur, 1 kalkrijk */
export const STEEN = {
  graniet: { naam: 'graniet', bodem: .8, door: .35, kalk: 0 },
  kalk: { naam: 'harde kalksteen', bodem: .35, door: .88, kalk: 1 },
  kap: { naam: 'kale kalkplaat', bodem: .24, door: .94, kalk: 1 },
  klei: { naam: 'klei', bodem: 1.5, door: .06, kalk: .7 },
  lei: { naam: 'leisteen', bodem: .55, door: .12, kalk: .1 },
  zandsteen: { naam: 'zandsteen', bodem: .75, door: .55, kalk: .1 },
  tuf: { naam: 'verharde as', bodem: .95, door: .5, kalk: .25 },
  lava: { naam: 'jonge lava en as', bodem: 1.1, door: .75, kalk: .3 } };
/* welke steen ligt waar: uniform, of in hellende lagen */
export const ONDERGROND = { schuin: (x, y, z) => ['kap', 'klei', 'kalk', 'klei'][laagOp(x, y, z) - 1], graniet: () => 'graniet', lei: () => 'lei', lava: () => 'lava', zandsteen: () => 'zandsteen', tuf: () => 'tuf', kalk: () => 'kalk', klei: () => 'klei', kalkklei: (x, y, z) => { const s = y + x * .16 + z * .1 + (fbm(x * .012 + 5, z * .012, 2) - .5) * 14, q = ((s / 34) % 1 + 1) % 1; return q < .52 ? 'kalk' : 'klei'; } };

/* Wat een soort verdraagt. Elke eigenschap is [vanaf, goed vanaf, goed tot, tot], op een schaal van 0 tot 1:
   v vocht, b bodemdikte (1 = 1,2 m of meer), h hoogte (m), z zon op de plek, l licht (1 = geen kruin erboven), k kalk, g begrazing en kap.
   n = hoe vlak de grond ligt (1 = vlak), laag = enkel op deze aardlagen (schuine lagen, zie eilanden/lagen.js).
   zoutmin: vraagt zoveel zoute wind om de struiken voor te blijven. wind: hoeveel wind ze verdraagt (zonder: de lijst in wind.js). kl: in welk klimaat ze groeit (klimaat.js).
   zout: 1 = groeit in de zoute wind, 0 = verdraagt er niets van. w: hoe algemeen. geplant: mensen planten en sparen deze boom, dus vaker dicht bij het dorp. */
const S = (w, zout, o) => ({ w, zout, ...o });
export const BOOM = {
  els1: S(5, .2, { v: [.56, .74, 2, 2], b: [-1, .1, 9, 9], g: [-1, -1, .8, 1.4] }),
  tamarisk1: S(3, 1, { v: [.3, .5, 2, 2], h: [-1, 0, 5, 9] }),
  kastanje1: S(1.5, 0, { geplant: 1, v: [.3, .46, .85, 1], b: [.36, .56, 9, 9], h: [6, 13, 75, 100], k: [-1, -1, .15, .4], z: [-1, -1, .62, .9] }),
  kastanje2: S(1.1, 0, { geplant: 1, v: [.3, .46, .85, 1], b: [.36, .56, 9, 9], h: [6, 13, 75, 100], k: [-1, -1, .15, .4], z: [-1, -1, .62, .9] }),
  ahorn1: S(.8, 0, { v: [.45, .6, .95, 1.1], b: [.35, .5, 9, 9], g: [-1, -1, .4, .8] }),
  eik1: S(.9, .1, { v: [.36, .5, .8, 1], b: [.42, .6, 9, 9], h: [-9, 0, 60, 90], g: [-1, -1, .5, 1] }),
  steeneik1: S(1.2, .35, { v: [.2, .34, .62, .8], b: [.2, .36, 9, 9], h: [-9, 0, 55, 80], g: [-1, -1, .4, .95] }),
  steeneik2: S(1.3, .45, { v: [.14, .28, .6, .8], b: [.12, .28, 9, 9], h: [-9, 0, 65, 92], g: [-1, -1, .5, 1] }),
  kurkeik1: S(1.1, .3, { v: [.14, .28, .52, .7], b: [.25, .42, 9, 9], h: [-9, 0, 34, 50], k: [-1, -1, .1, .3], z: [.3, .46, 2, 2], g: [-1, -1, .75, 1.2] }),
  kurkeik2: S(1.1, .3, { v: [.14, .28, .52, .7], b: [.25, .42, 9, 9], h: [-9, 0, 34, 50], k: [-1, -1, .1, .3], z: [.3, .46, 2, 2], g: [-1, -1, .75, 1.2] }),
  olijf2: S(.35, .5, { v: [.08, .2, .45, .6], b: [.15, .3, 9, 9], h: [-9, 0, 32, 48], z: [.42, .58, 2, 2] }),
  zeeden1: S(1.5, .75, { v: [.06, .16, .5, .7], b: [.08, .22, .7, 1.3], h: [-9, 0, 48, 70], k: [-1, -1, .2, .5], g: [-1, -1, .5, 1] }),
  parasolden2: S(.5, .8, { v: [.06, .16, .45, .6], b: [.1, .25, 9, 9], h: [-9, 0, 22, 36], z: [.4, .55, 2, 2], g: [-1, -1, .5, 1] }),
  laricio1: S(1.6, 0, { v: [.16, .3, .7, .9], b: [.1, .24, 9, 9], h: [46, 64, 110, 125], k: [-1, -1, .4, .8], g: [-1, -1, .5, 1] }),
  laricio2: S(1.7, .1, { v: [.1, .22, .7, .9], b: [.05, .16, 9, 9], h: [44, 62, 116, 130], k: [-1, -1, .4, .8], g: [-1, -1, .5, 1] }),
  donzeik1: S(1.6, .1, { v: [.3, .44, .75, .95], b: [.3, .45, 9, 9], k: [.3, .55, 2, 2], g: [-1, -1, .5, 1] }),
  aleppoden1: S(1.5, .8, { v: [.05, .14, .5, .7], b: [.04, .14, 9, 9], h: [-9, 0, 60, 85], k: [.3, .55, 2, 2], g: [-1, -1, .5, 1] }) };
export const HEESTER = {
  riet1: S(2, .5, { v: [.7, .85, 2, 2], h: [-1, 0, 20, 34], l: [.4, .7, 2, 2], g: [-1, -1, .5, 1] }),
  els1: S(.3, .2, { v: [.62, .8, 2, 2], b: [-1, .1, 9, 9], g: [-1, -1, .5, .9] }),
  arbousier1: S(1.5, .15, { v: [.3, .44, .72, .9], b: [.22, .4, 9, 9], h: [-9, 0, 50, 72], k: [-1, -1, .15, .5], g: [-1, -1, .22, .6] }),
  boomheide1: S(1.5, .3, { v: [.3, .42, .85, 1], b: [.15, .3, 9, 9], h: [-9, 0, 62, 90], k: [-1, -1, .1, .3], g: [-1, -1, .35, .8] }),
  boomheide2: S(1.1, .4, { v: [.2, .34, .75, .9], b: [.08, .2, 9, 9], h: [-9, 0, 75, 100], k: [-1, -1, .1, .3], g: [-1, -1, .5, .95] }),
  mirte1: S(1, .7, { v: [.26, .4, .8, .95], b: [.12, .28, 9, 9], h: [-9, 0, 24, 38], g: [-1, -1, .5, .9] }),
  mastiek1: S(1.25, .9, { v: [.04, .14, .46, .62], b: [.05, .16, 9, 9], h: [-9, 0, 30, 46], g: [-1, -1, .65, 1.1] }),
  mastiek2: S(1.25, 1, { v: [.02, .1, .44, .6], b: [.03, .12, 9, 9], h: [-9, 0, 32, 48], g: [-1, -1, .7, 1.2] }),
  cistus1: S(1.9, .5, { v: [.04, .14, .42, .56], b: [.03, .1, .75, 1.2], h: [-9, 0, 58, 80], l: [.5, .8, 2, 2], z: [.3, .46, 2, 2], g: [-1, .12, 2, 2] }),
  brem1: S(1.1, .4, { v: [.06, .18, .5, .66], b: [.1, .22, .9, 1.4], h: [4, 14, 95, 125], l: [.5, .8, 2, 2], z: [.36, .52, 2, 2], g: [-1, .1, 1.2, 2] }),
  jeneverbes1: S(.5, .7, { v: [-1, 0, .42, .62], b: [-1, 0, .45, .8], l: [.45, .75, 2, 2] }),
  vlam1: S(.4, .1, { v: [.24, .36, .6, .8], b: [.2, .35, 9, 9], h: [-9, 0, 50, 75] }),
  vuur1: S(.16, 0, { v: [.3, .42, .7, .9], b: [.25, .4, 9, 9], h: [8, 18, 60, 85] }),
  rozemarijn1: S(1.6, .9, { v: [-1, 0, .4, .55], b: [-1, 0, .5, .9], h: [-9, 0, 40, 60], l: [.5, .8, 2, 2], k: [.3, .6, 2, 2] }),
  kermeseik1: S(1.7, .5, { v: [.02, .1, .45, .6], b: [-1, 0, .5, .9], h: [-9, 0, 50, 70], k: [.4, .7, 2, 2], g: [-1, -1, .8, 1.4] }) };
export const KRUID = {
  varen1: S(1.5, 0, { v: [.42, .54, .95, 1.2], b: [.3, .45, 9, 9], h: [4, 12, 90, 115], l: [-1, -1, .9, 1.5], k: [-1, -1, .15, .4] }),
  kussen1: S(1.1, .3, { v: [.36, .5, 1, 1.3], b: [.2, .35, 9, 9], l: [.3, .55, 2, 2], g: [-1, -1, .5, 1] }),
  asfodel1: S(1.5, .5, { v: [.12, .22, .55, .75], b: [.18, .32, 9, 9], l: [.5, .8, 2, 2], g: [.1, .42, 2, 2] }),
  cistus2: S(1.5, .5, { v: [.02, .1, .4, .54], b: [.02, .08, .7, 1.1], h: [-9, 0, 60, 85], l: [.5, .8, 2, 2], g: [-1, .1, 2, 2] }),
  lavendel1: S(1.7, .4, { v: [.02, .1, .36, .5], b: [.02, .1, .7, 1.1], h: [-9, 0, 48, 70], l: [.6, .85, 2, 2], z: [.4, .54, 2, 2], k: [-1, -1, .15, .4], g: [-1, 0, 1.2, 2] }),
  immortelle1: S(1.6, 1, { v: [-1, 0, .34, .48], b: [-1, 0, .55, .9], l: [.6, .85, 2, 2], z: [.32, .48, 2, 2] }),
  pkussen: S(1, .7, { v: [-1, 0, .6, .85], b: [-1, 0, .6, 1], l: [.4, .7, 2, 2], g: [-1, 0, 2, 2] }),
  pkussenc: S(.8, 1, { v: [-1, 0, .5, .7], b: [-1, 0, .4, .8], l: [.4, .7, 2, 2] }),
  tijm1: S(1.9, .7, { v: [-1, 0, .36, .5], b: [-1, 0, .5, .8], l: [.6, .85, 2, 2], k: [.3, .6, 2, 2], g: [-1, 0, 2, 2] }) };
const trap = (r, v) => { if (!r) return 1; const a = r[1] > r[0] ? klem((v - r[0]) / (r[1] - r[0])) : v >= r[0] ? 1 : 0, b = r[3] > r[2] ? klem((r[3] - v) / (r[3] - r[2])) : v <= r[3] ? 1 : 0; return Math.min(a, b); };
/* hoe goed past een soort op een plek (0 tot 1): de slechtste voorwaarde beslist, de rest weegt licht mee */
export const past = (s, p, licht = 1) => { if (s.laag && !s.laag.includes(p.laag)) return 0; const f = [trap(s.n, p.ny), trap(s.v, p.vocht), trap(s.b, p.bodem), trap(s.h, p.h), trap(s.z, p.zon), trap(s.l, licht), trap(s.k, p.kalk), trap(s.g, p.druk), 1 - p.zout * (1 - s.zout)]; if (s.zoutmin) f.push(klem(p.zout / s.zoutmin - .5)); let m = 1, q = 1; for (const x of f) { m = Math.min(m, x); q *= x; } return m * .6 + q * .4 * (m > 0); };
/* alle soorten van een laag met hun kans op deze plek; 'best' zegt hoe goed de beste past */
export const keuze = (laag, p, licht, heeft) => { const L = []; let best = 0; for (const n in laag) { if (heeft && !heeft(n)) continue; const f = past(laag[n], p, licht) * (p.wind === undefined ? 1 : windpast(n, p.wind, laag[n].wind)); if (f > .02) { L.push([n, laag[n].w * f * f * (laag[n].geplant ? 1 + 2.5 * p.druk : 1)]); if (f > best) best = f; } } return { L, best }; };

/* rekent de velden uit op een raster van 2 m */
export function leefwereld(land, { x0, z0, bx, bz, steen = 'graniet', wind = [1, .1], water, mens, stap = 2, klimaat: C = KLIMAAT.middellands }) {
  const n = Math.round(bx / stap) + 1, nz = Math.round(bz / stap) + 1, NN = n * nz, kaart = ONDERGROND[steen] || ONDERGROND.graniet, X = i => i * stap + x0, Z = j => j * stap + z0, veld = () => new Float32Array(NN), H = veld(), hel = veld(), bodem = veld(), vocht = veld(), zon = veld(), zout = veld(), luw = veld(), druk = veld(), kalk = veld(), door = veld(), A = veld(), oever = veld();
  for (let j = 0; j < nz; j++) for (let i = 0; i < n; i++) H[j * n + i] = land.op(X(i), Z(j));
  const at = (i, j) => H[klem(j, 0, nz - 1) * n + klem(i, 0, n - 1)], NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  // helling, zon (stand in voor- en najaar, volgens het klimaat) en gesteente
  for (let j = 0; j < nz; j++) for (let i = 0; i < n; i++) { const k = j * n + i, gx = (at(i + 1, j) - at(i - 1, j)) / (2 * stap), gz = (at(i, j + 1) - at(i, j - 1)) / (2 * stap), l = Math.hypot(gx, 1, gz); hel[k] = Math.hypot(gx, gz); zon[k] = klem((C.zon[0] - gz * C.zon[1]) / l * C.kracht); const s = STEEN[kaart(X(i), H[k], Z(j))]; kalk[k] = s.kalk; door[k] = s.door; bodem[k] = s.bodem; }
  // regen zoekt haar weg: elk punt geeft zijn water door aan de lagere buren, naar verhouding van de helling
  { const orde = Array.from({ length: NN }, (_, k) => k).filter(k => H[k] > 0).sort((a, b) => H[b] - H[a]); for (const k of orde) A[k] += (1 - door[k] * .6) * stap; for (const k of orde) { const i = k % n, j = k / n | 0; let t = 0; const w = []; for (const [a, b, d] of NB) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= n || q >= nz) continue; const v = (H[k] - H[q * n + p]) / d / stap; if (v > 0) { const g = v ** 1.2; w.push([q * n + p, g]); t += g; } } for (const [m, g] of w) A[m] += A[k] * g / t; } }
  // bodem: dun waar het steil of bol is, dik in kommen en onderaan een helling
  for (let j = 0; j < nz; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (H[k] <= 0) continue; const e = 3, bol = (at(i + e, j) + at(i - e, j) + at(i, j + e) + at(i, j - e)) / 4 - H[k]; bodem[k] = klem((bodem[k] * (1.25 - 1.15 * hel[k]) + klem(bol * .28, -.5, .7) + .12 * klem(Math.log2(A[k] / 8), 0, 4) * (1 - klem(hel[k]))) / 1.2); }
  // zeewind: hoe open ligt de plek naar de zee, en hoe ver is die
  { const d = veld().fill(1e9), Q = []; for (let k = 0; k < NN; k++) if (H[k] <= 0) { d[k] = 0; Q.push(k); } for (let q = 0; q < Q.length; q++) { const k = Q[q], i = k % n, j = k / n | 0; for (const [a, b] of NB) { const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= n || z >= nz) continue; const m = z * n + x; if (d[m] > d[k] + 1) { d[m] = d[k] + 1; Q.push(m); } } } for (let k = 0; k < NN; k++) d[k] *= stap * 1.2;
    const wl = Math.hypot(...wind); for (let j = 0; j < nz; j++) for (let i = 0; i < n; i++) { const k = j * n + i; let t = 0; for (let s = 2; s < 26; s += 2) t = Math.max(t, (at(Math.round(i + wind[0] / wl * s), Math.round(j + wind[1] / wl * s)) - H[k] - 1) / (s * stap)); luw[k] = klem(t / .32); zout[k] = glad(95, 8, d[k]) * (1 - .75 * luw[k]) * glad(60, 25, H[k]); } }
  // gebruik: geiten en houthalers gaan van het dorp uit, over begaanbaar land; hoe verder en steiler, hoe minder
  if (mens) { const d = veld().fill(1e9), B = Array.from({ length: 200 }, () => []); for (const [x, z] of mens.vanaf) { const k = Math.round((z - z0) / stap) * n + Math.round((x - x0) / stap); d[k] = 0; B[0].push(k); } for (let b = 0; b < B.length; b++) for (const k of B[b]) { if (d[k] < b * 2 - .01) continue; const i = k % n, j = k / n | 0; for (const [a, c, l] of NB) { const x = i + a, z = j + c; if (x < 0 || z < 0 || x >= n || z >= nz) continue; const m = z * n + x; if (H[m] <= .3) continue; const w = d[k] + l * stap * (1 + 2.6 * Math.min(1.6, Math.max(0, (hel[k] + hel[m]) / 2 - .12))); if (w < d[m] - .05) { d[m] = w; B[Math.min(B.length - 1, w / 2 | 0)]?.push(m); } } }
    for (let k = 0; k < NN; k++) { const x = X(k % n), z = Z(k / n | 0); druk[k] = klem((glad(mens.ver, mens.nabij, d[k]) * (.62 + .76 * fbm(x * .022 + 40, z * .022 + 7, 3)) + (mens.pad ? .4 * glad(8, .5, mens.pad(x, z)) : 0)) * glad(1.5, .7, hel[k])) * (mens.kracht ?? 1); } }
  // vocht: wat toestroomt en in de bodem blijft, min zon en wind; hoog valt meer regen
  for (let k = 0; k < NN; k++) { if (H[k] <= 0) { vocht[k] = 1; continue; } const x = X(k % n), z = Z(k / n | 0), kom = klem((Math.log(A[k] / (hel[k] + .06)) - 2.6) / 6.5), [d, y] = water ? water(x, z) : [1e9, 0], w = glad(17, .5, d) * glad(6, 1, H[k] - (y ?? H[k])); oever[k] = d; vocht[k] = klem(C.basis + .5 * kom + .34 * bodem[k] * (1 - .55 * door[k]) + .1 * glad(35, 90, H[k]) - C.droogt * (zon[k] - C.vlak) - .08 * (1 - luw[k]) * zout[k] + .06 * luw[k]); vocht[k] = Math.max(vocht[k], w) + .12 * w; }
  /* met een hoofdwind: hoe open ligt de plek, en zout dat van de kant van de wind komt */ const W = HOOFDWIND[steen] ? windveld({ H, n, nz, stap, wind }) : null; if (W) zout.set(W.zout);
  const lees = (F, x, z) => { const u = klem((x - x0) / stap, 0, n - 1.001), v = klem((z - z0) / stap, 0, nz - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * n + i; return mix(mix(F[k], F[k + 1], f), mix(F[k + n], F[k + n + 1], f), g); };
  return { n, nz, stap, x0, z0, H, bodem, vocht, zon, zout, luw, druk, kalk, hel, oever, wind: W?.open, lees, op: (x, z) => ({ h: lees(H, x, z), bodem: lees(bodem, x, z), vocht: lees(vocht, x, z), zon: lees(zon, x, z), zout: lees(zout, x, z), luw: lees(luw, x, z), druk: lees(druk, x, z), kalk: lees(kalk, x, z), hel: lees(hel, x, z), wind: W ? lees(W.open, x, z) : undefined }) }; }

/* Het verloop na een verandering, voor het spel: gebruik verdwijnt traag uit de begroeiing. Jaren sinds de kudde weg is -> welk deel van de druk nog zichtbaar is.
   Halverwege de overgang van open grasland naar bos (20 tot 55 jaar) is nog ongeveer de helft over. */
export const naVertrek = (druk, jaren) => druk * glad(70, 0, jaren);
