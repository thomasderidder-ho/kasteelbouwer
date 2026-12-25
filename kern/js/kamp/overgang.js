/* Kamp: gaan zitten en opstaan volgens echte opnames (overgangdata.js). De opname geeft de weg van de heup, het bekken, de borst, het hoofd en de handen; begin en einde zijn altijd de eigen houding van deze mens.
   Wie gaat zitten, zakt met de heup achter zijn voeten: daarom zet hij eerst een pasje vooruit (VOOR) en komt hij daarna op de afgesproken plek neer.
   u loopt van 0 (staan) naar 1 (zitten); opstaan speelt een andere opname, van 1 naar 0. */
import * as THREE from 'three';
import { OPNAMES, VELD } from './overgangdata.js';
import { steunkant } from './rust.js';
const kl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glad = (a, b, v) => { const t = kl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const VOOR = .2;
/* welke voet wanneer verschuift (in u): eerst staan beide voeten stil, pas als het gewicht op de zit rust, zoeken ze hun plek. voor = de voet aan de kant van de steunhand */
const STAPPEN = { zak: [[.74, .97], [.56, .84]], traag: [[.76, .97], [.60, .86]], op: [[.60, .80], [.76, .97]], opzij: [[.62, .82], [.72, .95]], kniel: [[.02, .30], [.62, .92]] };
const KNIELT = 2, BLOK = 10, oud = f => (f.leeftijd || 30) >= 55;
export const kiesOpname = (f, wz, op) => { const a = wz?.a ?? 0; if (a === BLOK) return null; if (a === KNIELT) return 'kniel'; if (oud(f)) return op ? 'opzij' : 'traag'; return op ? (f.kind || f.id % 5 < 3 ? 'op' : 'opzij') : f.id % 7 === 3 ? 'opzij' : 'zak'; };
/* hoelang het duurt, in seconden */
export const duurZit = f => f.kind ? 1.5 : oud(f) ? 3.3 : 2.3 + .3 * ((f.id * .37) % 1), duurOp = f => f.kind ? 1.4 : oud(f) ? 2.4 : 2.1;
const C = new Float32Array(VELD), e = new THREE.Euler(0, 0, 0, 'YXZ'), Q = () => new THREE.Quaternion();
const uit = { W: 0, heup: [0, 0, 0], bek: Q(), borst: Q(), kop: Q(), hand: [0, 1].map(() => ({ w: 0, m: null, c: [0, 0, 0], fd: [1, 0, 0], pd: [0, -1, 0], pool: [0, 0, 0], g: .1 })), voet: [0, 1].map(() => ({ s: 0, boog: 0, y: 0, ps: 0 })), laag: 0 };
function lees(O, u) { const x = kl(u) * (O.n - 1), i = Math.min(O.n - 2, x | 0), t = x - i, d = O.d; for (let k = 0; k < VELD; k++) C[k] = mix(d[i * VELD + k], d[(i + 1) * VELD + k], t) / (k > 2 && k < 12 ? 80 : 100); }
export function maakZitten(f) { let naam = null, was = null, op = false;
  /* u: waar in de overgang; A en B: heup [x, y, z] in de eigen staande en zittende houding */
  return (u, wz, A, B) => { if (u <= 0 || u >= 1) { naam = null; was = u; return null; } if (!naam) { op = was != null && was >= 1; naam = kiesOpname(f, wz, op); } was = u; if (!naam) return null;
    const O = OPNAMES[naam], sp = naam === 'kniel' ? f.id & 1 : steunkant(f) === 0, z = sp ? -1 : 1, c = Math.min(1, u / .92), s = glad(.4, .92, u); lees(O, c); const n = O.n - 1, h0 = [O.d[0] / 100, O.d[1] / 100], h1 = [O.d[n * VELD] / 100, O.d[n * VELD + 1] / 100], H = uit.heup;
    H[0] = C[0] + (A[0] - h0[0]) * (1 - s) + (B[0] - h1[0]) * s; H[1] = C[1] + (A[1] - h0[1]) * (1 - s) + (B[1] - h1[1]) * s; H[2] = C[2] * z + A[2] * (1 - s) + B[2] * s; uit.laag = kl((A[1] - H[1]) / (A[1] - B[1] || 1));
    uit.W = glad(0, .14, u) * (1 - glad(.8, 1, u)); for (const [g, k] of [['bek', 3], ['borst', 6], ['kop', 9]]) uit[g].setFromEuler(e.set(C[k + 1] * z, C[k] * z, C[k + 2], 'YXZ'));
    const dx = H[0] - C[0], dy = H[1] - C[1], dz = H[2] - C[2] * z; for (const k of [0, 1]) { const o = 12 + (sp ? 1 - k : k) * 12, D = uit.hand[k], los = glad(.08, .4, C[o + 1]) /* een hand op de grond blijft liggen, een hand in de lucht volgt het lijf */; D.c[0] = C[o] + dx * los; D.c[1] = C[o + 1] + dy * los; D.c[2] = C[o + 2] * z + dz * los; D.grond = 1 - los; for (const [n_, q] of [['fd', 3], ['pd', 6], ['pool', 9]]) { D[n_][0] = C[o + q]; D[n_][1] = C[o + q + 1]; D[n_][2] = C[o + q + 2] * z; } D.g = .08 + .22 * los; D.w = glad(.06, .3, u) * (1 - glad(.84, 1, u));
      const [a, b] = STAPPEN[naam][(k === 1) === !sp ? 0 : 1], t = glad(a, b, u), V = uit.voet[k], q = 36 + (sp ? 1 - k : k) * 3; V.s = t; V.boog = Math.sin(Math.PI * kl((u - a) / (b - a))) ** 2 * (naam === 'kniel' ? .035 : .045); V.y = C[q] * (1 - t); V.ps = C[q + 1] * (1 - t); }
    return uit; }; }
