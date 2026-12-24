/* Kust: de baai waar de eerste bewoners aan land gaan. Zuivere data, zonder three.js, zodat ook looproutes en proefspelers (node) er meteen mee rekenen.
   Het strand is een boog rond een punt in zee: zo ligt de waterlijn overal ongeveer even schuin en komt een golf bijna evenwijdig binnen.
   Het land blijft ongewijzigd buiten x 75..180, z 40..125 en binnen 18 m van de kampplek op de zuidheuvel (66, 120). */
/* KUST: de uitgewerkte baai, zee en landing (enkel als de pagina de vlag __kust zet) */
export const KUST = !!globalThis.__kust;
const N = 421, HALF = 210, klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, glad = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const PEIL = .12;                                              // zeepeil; eb en vloed kunnen later hieraan draaien
export const BAAI = { x: 121, z: 76, r: 31 };
/* plaatsen voor het spel: [x, z] */
export const STRAND = [86.5, 95.5], SLOEP = [94.2, 91.4], SCHIP = [135, 67], DIEP = [160, 58];
export const RICHTING = (() => { const a = [SLOEP[0] - BAAI.x, SLOEP[1] - BAAI.z], l = Math.hypot(...a); return a.map(v => v / l); })();   // van zee naar land
/* rotsen: x, z, straal, hoogte t.o.v. straal, diepte in de grond, draai, soort (0 bol, 1 plaat) */
export const KEIEN = [
  [108, 111.5, 4.6, .95, .3, .4, 0], [112.8, 113.5, 5.2, 1.05, .35, 2.1, 0], [104.2, 113.6, 3.4, 1, .3, 1.2, 0], [116.8, 109.2, 3.9, .85, .4, 3.0, 0], [109.6, 106.9, 2.2, .8, .3, .9, 0], [113.4, 106.6, 2.7, .7, .45, 4.1, 0], [105.6, 108.9, 1.5, .9, .25, 2.6, 0], [118.8, 104.6, 2.5, .62, .5, 5.2, 0], [122.4, 108.4, 4.3, .9, .4, 1.7, 0],
  [101.4, 105.6, 1.25, .85, .3, .3, 0], [98.9, 109.2, 1.7, .9, .3, 2.2, 0], [102.9, 103.2, .62, .8, .35, 1.1, 0], [96.6, 104.9, .55, .8, .3, 3.3, 0],
  [89.4, 73.8, 2.9, .5, .35, .5, 1], [86.6, 70.4, 2.6, .8, .35, 1.9, 0], [92.2, 70.6, 1.9, .6, .4, 2.8, 0], [90.7, 77.6, 1.05, .7, .35, 4.4, 0], [84.4, 74.6, 1.6, .9, .3, .2, 0],
  [118.6, 98.6, 2.4, .5, .5, 1.3, 1], [113.8, 100.9, 1.5, .6, .45, 2.4, 0], [122.5, 101.3, 1.9, .55, .5, .7, 1], [103.6, 94.6, 1.15, .75, .4, 5.1, 0],
  [79.6, 104.6, 2.2, .7, .4, .8, 0], [82.6, 108.4, 2.8, .8, .4, 2.9, 0], [77.8, 86.4, 1.8, .7, .4, 1.4, 0], [90.4, 111.2, 2.5, .85, .35, 3.7, 0]];
const golf = a => 1.3 * Math.sin(a * 3.1 + 1) + .7 * Math.sin(a * 7.3 + 2.2) + .22 * Math.sin(a * 30);       // bochten en kleine strandhoorns
/* s = afstand tot de gemiddelde waterlijn, positief op het land; w = hoeveel de baai hier telt */
export function strand(x, z) { const dx = x - BAAI.x, dz = z - BAAI.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx) * 180 / Math.PI, A = a < 0 ? a + 360 : a, o = -dx * RICHTING[0] - dz * RICHTING[1], t = dx * RICHTING[1] - dz * RICHTING[0], s = (o > 0 ? Math.abs(t) - 1.15 * o : d) - BAAI.r - golf(A * Math.PI / 180) * glad(8, 26, d), diep = o > 0 ? glad(36, 24, Math.abs(t)) : 1, w = glad(93, 112, A) * glad(200, 187, A) * glad(20, 11 - 3 * glad(140, 175, A), s); return { s, w, A, diep }; }
export const profiel = s => s > 0 ? .12 + .07 * s + .0032 * s * s : s > -10 ? .12 + .085 * s : s > -45 ? -.73 + .083 * (s + 10) : -3.64 + .13 * (s + 45);
/* past het land ter plaatse aan; H = hoogte per meter, vak = R nat, G akker, B pad, A dorp */
export function pasBaai({ H, vak }) { for (let z = 40; z <= 125; z++) for (let x = 75; x <= 180; x++) { if (Math.hypot(x - 66, z - 120) < 18) continue; const k = (z + HALF) * N + x + HALF, { s, w, diep } = strand(x, z); const rand = glad(75, 79, x) * glad(180, 142, x) * glad(40, 52, z) * glad(125, 119, z);
  /* zeebodem: overal in de baai een zacht aflopende zandbodem, ook voor de rotspunten */
  let q = w * rand; if (s < 0) { const o = H[k]; q = rand * Math.max(w, glad(.8, -.4, o)) * glad(-84, -40, s) * diep; }
  if (q <= 0) continue; const h = mix(H[k], profiel(s), q); H[k] = h; if (vak && s > -4 && s < 9) for (let c = 0; c < 4; c++) vak[k * 4 + c] *= 1 - q * (c ? 1 : .75); } return { H, vak }; }
/* zand blijft onder water niet als een wand staan: waar de zandplaat steiler afbreekt dan het natuurlijke talud, schuift ze naar het diepe. Gebeurt bij het laden */
export function talud(H) { const HEL = .27, X0 = 104, X1 = 172, Z0 = 74, Z1 = 122; for (let i = 0; i < 160; i++) for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) { const k = (z + HALF) * N + x + HALF; if (H[k] > .3) continue; for (const o of [1, N, N + 1, N - 1]) { const m = k + o, max = o === 1 || o === N ? HEL : HEL * 1.414, d = H[k] - H[m]; if (H[m] > .3 || Math.abs(d) <= max) continue; const v = (Math.abs(d) - max) * .25 * Math.sign(d); H[k] -= v; H[m] += v; } } }
