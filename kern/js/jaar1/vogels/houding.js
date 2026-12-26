/* De houding van een vogel: rekent uit een handvol getallen (stand, vouw, slag, nek, poten) de 23 botten uit en schrijft ze in de botten-tabel.
   Eigen assen van de vogel: x vooruit, y omhoog, z naar rechts. Links is het spiegelbeeld van rechts. */
import * as THREE from 'three';
import { BOT, DEEL } from './vorm.js';
const Q = THREE.Quaternion, V = THREE.Vector3, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), meng = (a, b, t) => a + (b - a) * t, klem = (v, a, b) => Math.min(b, Math.max(a, v));
const qB = new Q(), qG = new Q(), q1 = new Q(), q2 = new Q(), q3 = new Q(), qs = new Q(), a1 = new V(), a2 = new V(), a3 = new V(), v = new V(), w = new V(), T = new V();
const rx = (q, a) => q.multiply(q3.setFromAxisAngle(X, a)), ry = (q, a) => q.multiply(q3.setFromAxisAngle(Y, a)), rz = (q, a) => q.multiply(q3.setFromAxisAngle(Z, a));
const HALS = [.62, .92];
export const BREED = BOT.aantal * 2;
export const nieuw = () => ({ x: 0, y: 0, z: 0, yaw: 0, kantel: 0, rol: 0, nek: 0, kopY: 0, kopK: 0, kopR: 0, vouw: 1, e: 0, eh: 0, el: 0, tw: 0, buig: 0, pijl: 0, tip: 0, waaier: 0, staartK: 0, staartR: 0, been: 1, kort: 0, inz: 0, zwR: 0, zwL: 0, hefR: 0, hefL: 0, bek: 0, stam: 0 });
/* één vleugelslag. f = plaats in de slag (0 = bovenaan, .5 = onderaan), A = uitslag in radialen, m = gemiddelde stand.
   Neerslag met gestrekte vleugel, de punt blijft achter en buigt op; opslag met gebogen pols, de hand hangt. */
export function slag(h, f, A, m = .1, buig = 1) { const a = f * Math.PI * 2, s = Math.sin(a), op = Math.max(0, -s); h.e = m + A * (.2 + .8 * Math.cos(a)); /* hoger dan laag: onderaan stopt de vleugel ruim boven de poten */ h.el = -.1 + .1 * A * s; h.eh = -.1 + A * (.3 * Math.max(0, s) - .36 * op); h.buig = Math.min(1, buig * A * .85 * op ** .8); h.tip = A * (.42 * Math.max(0, s) - .16 * op); h.tw = -.24 * A * s; }
/* zweven: arm iets omhoog, hand iets omlaag */
export function zweef(h, k = 1) { h.e = .2; h.el = -.09; h.eh = -.3; h.buig = 0; h.tip = .13; h.tw = .03; h.pijl = .1 * k; }

export function zetHouding(uit, rij, P, h, s = 1) {
  let o0 = rij * BREED * 4; const zet = (b, q, p, m = s) => { const o = o0 + b * 8; uit[o] = q.x; uit[o + 1] = q.y; uit[o + 2] = q.z; uit[o + 3] = q.w; uit[o + 4] = p.x; uit[o + 5] = p.y; uit[o + 6] = p.z; uit[o + 7] = m; };
  T.set(h.x, h.y, h.z); qG.setFromAxisAngle(Y, h.yaw); if (h.stam) rz(qG, h.stam); /* tegen een stam: heel de vogel draait mee, ook de poten */ qB.copy(qG); const H = P.helling ?? 0, kH = h.kantel - H; /* helling: het lijf is al rechtop geboetseerd, zoals het staat; enkel het verschil draait nog */ rz(qB, kH); rx(qB, h.rol); zet(BOT.lijf, qB, T);
  // nek en kop: de kop blijft in de wereld gericht, het lijf draait eronder
  const nk = P.nek, hals = P.hals ?? HALS, dik = 1 + (P.stand.dik ?? 0) * h.kort, kt = 1 - (P.stand.kort ?? 0) * h.kort, buig = (b, q, van, a, m = 1) => { v.set(nk[van][0], nk[van][1], 0).applyQuaternion(q).multiplyScalar(-m).add(a); q2.copy(qB).multiply(q); zet(b, q2, w.copy(v).multiplyScalar(s).applyQuaternion(qB).add(T), s * m); };
  a1.set(nk[0][0], nk[0][1], 0); q1.identity(); ry(q1, h.kopY * .12); rz(q1, P.halsV ? meng(P.halsV[0], h.nek * hals[0], h.vouw) : h.nek * hals[0]); if (H) rz(q1, -kH * .3); /* halsV: ingetrokken nek in de vlucht (reigers) */ buig(BOT.nek, q1, 0, a1, dik);
  a2.set(nk[1][0] - nk[0][0], nk[1][1] - nk[0][1], 0).multiplyScalar(kt).applyQuaternion(q1).add(a1); q1.identity(); ry(q1, h.kopY * .5); rz(q1, (P.halsV ? meng(P.halsV[1], h.nek * hals[1], h.vouw) : h.nek * hals[1]) - (H ? kH * .7 : h.kantel * .15)); buig(BOT.keel, q1, 1, a2, dik);
  a3.set(nk[2][0] - nk[1][0], nk[2][1] - nk[1][1], 0).multiplyScalar(kt).applyQuaternion(q1).add(a2); q1.identity(); rx(q1, -h.rol * .85); rz(q1, -kH); ry(q1, h.kopY); rz(q1, h.kopK); rx(q1, h.kopR); buig(BOT.kop, q1, 2, a3);
  /* de onderbek draait open rond haar scharnier (zingen, roepen) */ { const S = P.snavel, sx = S.van - .004, sy = S.y - .001; q2.copy(qB).multiply(q1); q3.setFromAxisAngle(Z, -.5 * (h.bek || 0)); const qk = q1.clone().multiply(q3); v.set(sx, sy, 0).applyQuaternion(qk).multiplyScalar(-1).add(w.set(sx - nk[2][0], sy - nk[2][1], 0).applyQuaternion(q1)).add(a3).multiplyScalar(s).applyQuaternion(qB).add(T); zet(BOT.bek, q2.copy(qB).multiply(qk), v); }
  // staart
  const S = P.staart; for (const [b, k] of [[BOT.staart, 0], [BOT.staartR, 1], [BOT.staartL, -1]]) { q1.copy(qB); if (H) rz(q1, H); rx(q1, h.staartR || 0); rz(q1, -h.staartK); ry(q1, k * meng(S.dicht, S.open, h.waaier)); v.set(S.x, S.y, k * .006).multiplyScalar(s).applyQuaternion(qB).add(T); zet(b, q1, v); }
  // vleugels: rekenen voor rechts, daarna spiegelen
  const W = P.vleugel, f = h.vouw, dicht = f > .93, b = h.buig * (1 - f);
  for (const k of [1, -1]) { const K = k > 0 ? BOT.R : BOT.L, plaats = (d, m = s) => { q2.copy(qs); if (k < 0) { q2.x *= -1; q2.y *= -1; } if (H) q2.premultiply(q3.setFromAxisAngle(Z, H)); q2.premultiply(qB); v.copy(a1); if (H) v.sub(w.set(...W.schouder)).applyQuaternion(q3.setFromAxisAngle(Z, H)).add(w); v.z *= k; v.multiplyScalar(s).applyQuaternion(qB).add(T); zet(K + d, q2, v, m); };
    const pl = (h.pijl || 0) + (W.pijl || 0) * (1 - h.waaier * .8), vi = (W.vinger || 0) * (1 - f); const E = (h.e + (k > 0 ? 1 : -1) * (h.scheef || 0)) * (1 - f) + f * -.72, ho = meng(-.3 - .2 * b - pl * .4, -1.42, f), vo = meng(.3 + .36 * b, 1.12, f), ha = meng(-.2 - .85 * b - pl * 1.1, -1.5, f), kn = dicht ? 0 : s * (1 - .45 * Math.max(0, f - .7) / .23);
    const vlak = (e, tw, dr, tip = 0) => { qs.identity(); rx(qs, -e); rz(qs, tw); if (dr) ry(qs, dr); if (tip) rz(qs, -tip); return qs; }, ga = (e, tw, a, l) => { vlak(e, tw, a); v.set(0, 0, l).applyQuaternion(qs); a1.add(v); };
    const eA = E, eO = E + h.el * (1 - f), eH = E + (h.el + h.eh) * (1 - f), tw = h.tw * (1 - f);
    a1.set(...W.schouder); vlak(eA, tw, -.1); plaats(DEEL.schouder, kn); ga(eA, tw, ho, W.arm[0]); vlak(meng(eA, eO, .5), tw, -.04); plaats(DEEL.elleboog, kn);
    ga(eO, tw, vo, W.arm[1]); vlak(meng(eO, eH, .5), tw, meng(.32 + (ha + .2) * .3, 0, f)); plaats(DEEL.pols, kn);
    ga(eH, tw * 1.4, ha, W.arm[2] * .55); vlak(eH, tw * 1.4, Math.max(0, 1.02 - vi * .3 + (ha + .2) * .92), -h.tip * .5); plaats(DEEL.hand, kn); ga(eH, tw * 1.4, ha, W.arm[2] * .45); vlak(eH, tw * 1.7, Math.max(0, 1.36 + vi + (ha + .2) * 1.05), -h.tip); plaats(DEEL.punt, kn);
    /* de rustvleugel komt tijdens het dichtvouwen van onder de armpennen te voorschijn, zonder sprong */ { const g = klem((f - .6) / .36, 0, 1); zet(K + DEEL.vouw, qB, T, g > 0 ? s * (.72 + .28 * g * (2 - g)) : 0); }
    // poot: ingetrokken onder de staart, of recht onder het lijf
    const pt = P.poot, n = h.been, zw = k > 0 ? h.zwR : h.zwL, hef = k > 0 ? h.hefR : h.hefL; q1.copy(qG); rz(q1, h.kantel * (1 - n)); if (n < 1) rx(q1, h.rol * (1 - n)); rz(q1, -1.5 * (1 - n) + zw - hef * .9); v.set(pt.x, pt.y, pt.z * k).multiplyScalar(s).applyQuaternion(qB).add(T); const in_ = (1 - (h.inz || 0)) * (1 - (pt.trek ?? .4) * (1 - n)); /* in de vlucht verdwijnt de dij in de buikveren */ zet(K + DEEL.been, q1, v, s * in_); w.set(0, -pt.lang * s * in_, 0).applyQuaternion(q1).add(v); q2.copy(qG); rz(q2, h.kantel * (1 - n) - 2.7 * (1 - n) - hef * 1.3 + Math.min(0, zw) * .8); zet(K + DEEL.voet, q2, w); }
}
/* hoe hoog het midden van het lijf boven de grond staat als de vogel op zijn poten staat */
export const staHoog = (P, kantel, s = 1) => { kantel -= P.helling ?? 0; return s * (P.poot.lang - (P.poot.y * Math.cos(kantel) + P.poot.x * Math.sin(kantel))); };
