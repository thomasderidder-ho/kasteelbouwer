/* Kust: de baai waar de eerste bewoners aan land gaan. Zuivere data, zonder three.js, zodat ook looproutes en proefspelers (node) er meteen mee rekenen.
   Het strand is een boog rond een punt in zee: zo ligt de waterlijn overal ongeveer even schuin en komt een golf bijna evenwijdig binnen.
   Het land blijft ongewijzigd buiten x 75..180, z 40..125 en binnen 18 m van de kampplek op de zuidheuvel (66, 120). */
import { X0, Z0, NX, NZ } from '../maat.js';
import { EILAND } from '../eilanden/nu.js';
import { AANLEG, DRAAI, THUIS as THUISBAAI, plaats, thuis, richt } from './aanleg.js';
/* KUST: de uitgewerkte baai, zee en landing (enkel als de pagina de vlag __kust zet) */
export const KUST = !!globalThis.__kust;
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, glad = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/* Per eiland anders (eilanden/ontwerp.js, blok baai); zonder keuze het eigen eiland. Vast blijft het stuk rond de sloep (hoek 135 tot 187), want daar speelt de film van de landing, en de riviermonding (mond.js).
   kaap: tot welke hoek er land achter de waterlijn ligt, ook waar geen zand meer ligt; van: bij welke hoek het zand begint (kleiner = langer strand naar het zuidoosten); recht: 0 = ronde baai, hoger = rechter, onder 0 = een haakvormige kom; golf: hoe grillig de waterlijn;
   steil: helling van het droge zand (1 = eigen eiland, grof grind ligt steiler); breed: hoe ver het zand landinwaarts gaat; rots: groepen [hoek van, hoek tot, s van, s tot, aantal, straal, hoogte, plaat]; mond: maat van de rotsen bij de riviermonding */
const B = { van: 93, recht: 0, golf: 1, steil: 1, breed: 1, mond: 1, ...EILAND?.baai };
export const PEIL = .12;                                              // zeepeil; eb en vloed kunnen later hieraan draaien
export const BAAI = THUISBAAI;                                       // de thuisbaai; waar de boot nu landt, zegt aanleg.js
/* plaatsen voor het spel: [x, z] */
export const STRAND = plaats(86.5, 95.5), SLOEP = plaats(...BAAI.sloep), SCHIP = AANLEG?.schip ?? plaats(135, 67), DIEP = plaats(160, 58);
const NAAR = (() => { const a = [BAAI.sloep[0] - BAAI.x, BAAI.sloep[1] - BAAI.z], l = Math.hypot(...a); return a.map(v => v / l); })();   // van zee naar land, thuis
export const RICHTING = richt(...NAAR);
/* rotsen: x, z, straal, hoogte t.o.v. straal, diepte in de grond, draai, soort (0 bol, 1 plaat) */
const STENEN = [
  [108, 111.5, 4.6, .95, .3, .4, 0], [112.8, 113.5, 5.2, 1.05, .35, 2.1, 0], [104.2, 113.6, 3.4, 1, .3, 1.2, 0], [116.8, 109.2, 3.9, .85, .4, 3.0, 0], [109.6, 106.9, 2.2, .8, .3, .9, 0], [113.4, 106.6, 2.7, .7, .45, 4.1, 0], [105.6, 108.9, 1.5, .9, .25, 2.6, 0], [118.8, 104.6, 2.5, .62, .5, 5.2, 0], [122.4, 108.4, 4.3, .9, .4, 1.7, 0],
  [101.4, 105.6, 1.25, .85, .3, .3, 0], [98.9, 109.2, 1.7, .9, .3, 2.2, 0], [102.9, 103.2, .62, .8, .35, 1.1, 0], [96.6, 104.9, .55, .8, .3, 3.3, 0],
  [89.4, 73.8, 2.9, .5, .35, .5, 1], [86.6, 70.4, 2.6, .8, .35, 1.9, 0], [92.2, 70.6, 1.9, .6, .4, 2.8, 0], [90.7, 77.6, 1.05, .7, .35, 4.4, 0], [84.4, 74.6, 1.6, .9, .3, .2, 0],
  [118.6, 98.6, 2.4, .5, .5, 1.3, 1], [113.8, 100.9, 1.5, .6, .45, 2.4, 0], [122.5, 101.3, 1.9, .55, .5, .7, 1], [103.6, 94.6, 1.15, .75, .4, 5.1, 0],
  [79.6, 104.6, 2.2, .7, .4, .8, 0], [82.6, 108.4, 2.8, .8, .4, 2.9, 0], [77.8, 86.4, 1.8, .7, .4, 1.4, 0], [90.4, 111.2, 2.5, .85, .35, 3.7, 0]];   // het eigen eiland
/* hoeveel verder in het land de waterlijn ligt dan op de cirkel van de baai; nul waar de sloep landt */
const wijk = A => { const d = klem(140 - A, 0, 80); return B.recht ? B.recht * glad(0, 25, d) * BAAI.r * (1 / Math.cos(Math.min(d, 52) * Math.PI / 180) - 1) : 0; };
const golf = a => 1.3 * Math.sin(a * 3.1 + 1) + .7 * Math.sin(a * 7.3 + 2.2) + .22 * Math.sin(a * 30);       // bochten en kleine strandhoorns
/* s = afstand tot de gemiddelde waterlijn, positief op het land; w = hoeveel de baai hier telt */
export function strandThuis(x, z) { const dx = x - BAAI.x, dz = z - BAAI.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx) * 180 / Math.PI, A = a < 0 ? a + 360 : a, o = -dx * NAAR[0] - dz * NAAR[1], t = dx * NAAR[1] - dz * NAAR[0], s = (o > 0 ? Math.abs(t) - 1.15 * o : d) - BAAI.r - wijk(A) - golf(A * Math.PI / 180) * glad(8, 26, d) * (B.golf === 1 ? 1 : mix(1, B.golf, glad(138, 122, A))), diep = o > 0 ? glad(36, 24, Math.abs(t)) : 1, b = B.breed === 1 ? 1 : mix(1, B.breed, glad(146, 126, A)), w = glad(B.van, B.van + 19, A) * glad(200, 187, A) * glad(20 * b, (11 - 3 * glad(140, 175, A)) * b, s); return { s, w, A, diep }; }
/* hetzelfde bij de aanlegplaats van nu */
export const strand = AANLEG ? (x, z) => strandThuis(...thuis(x, z)) : strandThuis;
export const profiel = s => s > 0 ? .12 + .07 * B.steil * s + .0032 * s * s : s > -10 ? .12 + .085 * s : s > -45 ? -.73 + .083 * (s + 10) : -3.64 + .13 * (s + 45);
const ZUID = EILAND ? 146 : 125;
/* past het land ter plaatse aan; H = hoogte per meter, vak = R nat, G akker, B pad, A dorp */
export function pasBaai({ H, vak }) { for (let z = 40; z <= ZUID; z++) for (let x = 75; x <= 180; x++) { if (!EILAND && Math.hypot(x - 66, z - 120) < 18) continue; const k = (z - Z0) * NX + x - X0, { s, w, diep } = strandThuis(x, z); const rand = glad(75, 79, x) * glad(180, 142, x) * glad(40, 52, z) * glad(ZUID, ZUID - 6, z);
  /* zeebodem: overal in de baai een zacht aflopende zandbodem, ook voor de rotspunten */
  let q = w * rand; if (s < 0) { const o = H[k]; q = rand * Math.max(w, EILAND ? glad(.1, -2, o) : glad(.8, -.4, o)) * glad(-84, -40, s) * diep; }
  if (q <= 0) continue; const h = mix(H[k], profiel(s), q); H[k] = h; if (vak && s > -4 && s < 9) for (let c = 0; c < 4; c++) vak[k * 4 + c] *= 1 - q * (c ? 1 : .75); } return { H, vak }; }
/* een andere aanlegplaats met vorm: dezelfde boog, gedraaid en verplaatst, met zachte randen naar het land dat er al is */
export function pasAanleg(land) { const { H, vak } = land; if (!AANLEG?.vorm) return land; for (let k = 0; k < NX * NZ; k++) { const [x, z] = thuis(k % NX + X0, (k / NX | 0) + Z0); if (x < 75 || x > 180 || z < 52 || z > ZUID) continue; const { s, w, diep } = strandThuis(x, z), rand = glad(75, 79, x) * glad(180, 142, x) * glad(52, 62, z) * glad(ZUID, ZUID - 6, z); let q = w * rand; if (s < 0) q = rand * Math.max(w, glad(.8, -.4, H[k])) * glad(-84, -40, s) * diep; if (q <= 0) continue; H[k] = mix(H[k], profiel(s), q); if (vak && s > -4 && s < 9) for (let c = 0; c < 4; c++) vak[k * 4 + c] *= 1 - q; } return land; }
/* zand blijft onder water niet als een wand staan: waar de zandplaat steiler afbreekt dan het natuurlijke talud, schuift ze naar het diepe. Gebeurt bij het laden */
export function talud(H) { const HEL = .27, xa = 104, xb = 172, za = 74, zb = ZUID - 3, N = NX; for (let i = 0; i < 160; i++) for (let z = za; z < zb; z++) for (let x = xa; x < xb; x++) { const k = (z - Z0) * NX + x - X0; if (H[k] > .3) continue; for (const o of [1, N, N + 1, N - 1]) { const m = k + o, max = o === 1 || o === N ? HEL : HEL * 1.414, d = H[k] - H[m]; if (H[m] > .3 || Math.abs(d) <= max) continue; const v = (Math.abs(d) - max) * .25 * Math.sign(d); H[k] -= v; H[m] += v; } } }
/* een punt op de waterlijn, bij een hoek zoals in strand() */
export const waterlijn = (A, s = 0) => { const a = A * Math.PI / 180; let r = BAAI.r; for (let i = 0; i < 6; i++) r += s - strandThuis(BAAI.x + Math.cos(a) * r, BAAI.z + Math.sin(a) * r).s; return [BAAI.x + Math.cos(a) * r, BAAI.z + Math.sin(a) * r]; };
/* de rotsen van een ander eiland: groepen langs de kust, nooit waar de sloep vaart, de vracht ligt of de rivier uitkomt */
function strooi() { const R = k => { const v = Math.sin(k * 127.1 + B.van * 3.7 + B.steil * 91) * 43758.5453; return v - Math.floor(v); }, uit = [], naast = (x, z, [ax, az], [bx, bz]) => { const t = klem(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)); return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)); };
  if (B.mond) for (const k of STENEN.slice(13, 18)) uit.push([k[0], k[1], k[2] * B.mond, ...k.slice(3, 6), B.plaat ? 1 : k[6]]);
  let n = 0; for (const [a0, a1, s0, s1, m, maat, hoog, plaat] of B.rots || []) for (let i = 0, p = 0; i < m && p < m * 12; p++) { n++; const q = R(n), r = maat * (.35 + 1.1 * R(n + .3) ** 1.6), [x, z] = waterlijn(mix(a0, a1, R(n + .6)), mix(s0, s1, q)); if (naast(x, z, BAAI.sloep, [135, 67]) < 7 + r || naast(x, z, [86.5, 95.5], BAAI.sloep) < 7.5 + r || (x > 60 && x < 113 && z < 79 + r) || naast(x, z, [135, 67], [172, 14]) < 14 + r || uit.some(k => Math.hypot(k[0] - x, k[1] - z) < (k[2] + r) * .72)) continue;
    uit.push([x, z, r, hoog * (.8 + .4 * R(n + .8)), .3 + .15 * R(n + .1), R(n + .2) * 6.28, plaat ? 1 : 0].map(v => Math.round(v * 100) / 100)); i++; } return uit; }
/* op klei en duinzand liggen geen grote rotsen: enkel platte, afgeronde kalkknollen die in de klei gegroeid zijn en die de zee eruit spoelt */
const KLEI = EILAND?.steen === 'klei', knol = k => [k[0], k[1], Math.min(1.15, .3 + k[2] * .28), .5, ...k.slice(4)];
const KEIEN0 = (EILAND?.baai ? strooi() : STENEN).map(k => KLEI ? knol(k) : k);
export const KEIEN = AANLEG ? AANLEG.keien ?? KEIEN0.map(k => [...plaats(k[0], k[1]), ...k.slice(2, 5), k[5] - DRAAI, k[6]]) : KEIEN0;
