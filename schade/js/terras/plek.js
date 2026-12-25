/* Terrassen: van een helling naar trappen, zonder aarde aan of af te voeren. De bovenste helft van elke strook wordt afgegraven, de onderste helft opgehoogd achter een muurtje.
   Eigen assen: x langs de helling, z naar beneden, y omhoog, met de nul op de grond midden in de plek. d = afstand tot de hoogtelijn door het midden: zo volgen de muurtjes de bocht van de helling. */
import { ruis3, meng, zacht, klem } from '../../../kern/js/jaar1/model/bouw.js';
export { ruis3, meng, zacht, klem };
export function maakPlek({ x: X0, z: Z0, hoek, lang: L, breed: W, aantal: N, zaad = 0, hoogte, wand = 'steen' }) {
  const c = Math.cos(hoek), s = Math.sin(hoek), wereld = (x, z) => [X0 + x * c + z * s, Z0 - x * s + z * c], lokaal = (X, Z) => [(X - X0) * c - (Z - Z0) * s, (X - X0) * s + (Z - Z0) * c], rz = (x, z, k) => ruis3(x + zaad * 3.1, z - zaad * 1.7, k);
  const r = Math.max(L / 2 + 2, N * W / 2 + 2.6), GAT = { x: 0, z: 0, r }, VAK = { x: r + 1.2, z0: -r - 1.2, z1: r + 1.2, stap: .16 };
  /* het land zoals het was: eerst opmeten, want de proef verandert straks de kaart zelf */
  const Y0 = hoogte(X0, Z0), RS = .25, R0 = r + 4, RN = Math.ceil(2 * R0 / RS) + 1, OUD = Float32Array.from({ length: RN * RN }, (_, k) => hoogte(...wereld(-R0 + (k % RN) * RS, -R0 + ((k / RN) | 0) * RS)) - Y0);
  const land = (x, z) => { const a = klem((x + R0) / RS, 0, RN - 1.001), b = klem((z + R0) / RS, 0, RN - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * RN + i; return (OUD[k] * (1 - u) + OUD[k + 1] * u) * (1 - v) + (OUD[k + RN] * (1 - u) + OUD[k + RN + 1] * u) * v; };
  /* de hoogtelijn: waar het land even hoog is als in het midden; kleine knikken eruit */
  const KN = 81, KX = r + 1.2, ruw = Array.from({ length: KN }, (_, i) => { const x = -KX + 2 * KX * i / (KN - 1); let a = -2.2, b = 2.2; for (let k = 0; k < 18; k++) { const m = (a + b) / 2; land(x, m) > 0 ? a = m : b = m; } return (a + b) / 2; }), KROM = ruw.map((_, i) => { let q = 0, n = 0; for (let k = -9; k <= 9; k++) { const g = 10 - Math.abs(k); q += g * ruw[klem(i + k, 0, KN - 1)]; n += g; } return q / n; }), krom = x => { const u = klem((x + KX) / (2 * KX) * (KN - 1), 0, KN - 1.001), i = u | 0; return KROM[i] + (KROM[i + 1] - KROM[i]) * (u - i); };
  /* rand[i] = voorkant van terras i (0 = onderaan), peil[i] = hoogte van het vlak */
  const RAND = Array.from({ length: N + 1 }, (_, i) => N * W / 2 - i * W), PEIL = Array.from({ length: N }, (_, i) => { let q = 0; for (let k = -8; k <= 8; k++) { const x = k / 8 * L * .45; q += land(x, krom(x) + RAND[i] - W / 2); } return q / 17; }), eind = (x, i = 0) => zacht(L / 2 + .75, L / 2 - .35, Math.abs(x) + .3 * rz(x > 0 ? 3 : 9, i * 4, 41)), DW = .3;
  /* st: b0, b1, ... = hoe ver elk terras is (0 tot 1), oud = een jaar later, bed = omgespit */
  function vlak(x, z, st) { const h = land(x, z), d = z - krom(x), i = Math.floor((RAND[0] - d) / W + 1e-6); let y = h, i_ = klem(i, 0, N - 1), diep = 0; const v = st['b' + i_] || 0;
    /* de muur staat in de insnijding van het terras eronder: die loopt door tot achter de muur */
    if (i > 0 && i < N && d > RAND[i] - DW - .1) { const o = st['b' + (i - 1)] || 0, e = eind(x, i - 1), wand = RAND[i] + W / 2 - Math.sqrt(1 - (1 - o) ** 2) * (W / 2 + DW), w = PEIL[i - 1] + Math.max(0, wand - d) * 3.2; if (o > 0) { const y = w < h ? meng(h, w, e) : h; return [y, h, d, i - 1, o, h - y]; } }
    if (i >= 0 && v > 0 && d > RAND[N] - 1.2) { const F = RAND[i_], B = F - W, M = F - W / 2, e = eind(x, i_), P = PEIL[i_] + .035 * rz(x * 1.1, d * 1.1, 42) + .012 * rz(x * 5, d * 5, 43) - .02 * (M - d) / W, deel = Math.sqrt(1 - (1 - v) ** 2), kant = i_ === N - 1 ? .45 : .0, graaf = M - deel * (W / 2 + (i_ === N - 1 ? kant * .5 : DW)) + .16 * rz(x * 1.3, 2, 44) * (1 - v);
      if (h > P) { const w = P + Math.max(0, graaf - d) * (i_ === N - 1 ? 1.5 : 3.2) * (1 + .15 * rz(x * 2, d * 2, 45)); if (w < h) { y = meng(h, w, e); diep = (h - w) * e; } }
      else if (d < F - DW) { const voet = land(x, krom(x) + F), top = meng(voet, P, v) + .03 * rz(x * 2.4, d * 2.4, 46) * (1 - v); y = meng(h, Math.max(h, Math.min(P, top)), e); } }
    return [y, h, d, i_, v, diep]; }
  function grond(x, z, st = {}) { const [y0, h, d, i, v, diep] = vlak(x, z, st), { oud = 0, bed = 0 } = st, dy = Math.abs(y0 - h); let y = y0, kaal = v > 0 ? Math.max(zacht(.015, .07, dy), v > 0 && d < RAND[i] && d > RAND[i] - W && dy > .004 ? .75 : 0) : 0, vocht = .12 * kaal;
    if (v > 0 && v < 1) y += .05 * kaal * (rz(x * 2.6, d * 2.6, 47) + .6 * rz(x * 6, d * 6, 48));   /* vers gestort: kluiten en kuilen */
    /* het bed: ruggen en voren langs de hoogtelijn; vooraan blijft een strook om te lopen */
    const u = (RAND[i] - DW - d) / (W - DW), in_ = v >= 1 ? zacht(.17, .24, u + .03 * rz(x * 1.5, i, 49)) * zacht(.96, .9, u) * zacht(L / 2 - .5, L / 2 - 1, Math.abs(x) + .25 * rz(d, 5, 50)) : 0, rug = in_ * bed; if (rug > 0) y += rug * (.07 * Math.cos(u * 6.283 * 7) + .03 * rz(x * 4, d * 4, 51));
    if (oud) { const g = .5 + .5 * rz(x * 1.3, d * 1.3, 52); kaal = Math.max(rug, kaal * (1 - oud * (.72 + .28 * g))); vocht = meng(vocht, .3 * rug, oud); }
    const rand = zacht(r - .1, r - .9, Math.hypot(x, z)); return [h + (y - h) * rand, klem(kaal) * rand, klem(vocht), 0, diep * (1 - oud) * rand]; }
  /* evenveel afgraven als ophogen: het peil van elk terras schuift tot het klopt */
  { const alles = Object.fromEntries(Array.from({ length: N }, (_, i) => ['b' + i, 1])), S = .25; for (let k = 0; k < 4; k++) { const som = new Float32Array(N), vak = new Float32Array(N); for (let x = -L / 2 - 1; x <= L / 2 + 1; x += S) for (let z = -r; z <= r; z += S) { const [y, h, d, i, v] = vlak(x, z, alles); if (d < RAND[0] && d > RAND[N] - 1.2) { som[i] += (y - h) * S * S; vak[i] += Math.abs(y - h) > .01 ? S * S : 0; } } for (let i = 0; i < N; i++) PEIL[i] -= som[i] / Math.max(1, vak[i]); } }
  /* de voet en de kruin van muur i op plaats x, in de eindstand */
  const VOL = Object.fromEntries(Array.from({ length: N }, (_, i) => ['b' + i, 1])), voetVan = (i, x) => i ? meng(land(x, krom(x) + RAND[i] + .1), PEIL[i - 1], eind(x, i - 1)) : land(x, krom(x) + RAND[0] + .08), topVan = (i, x) => meng(land(x, krom(x) + RAND[i] - DW), PEIL[i], eind(x, i));
  return { PLEK: { x: X0, z: Z0, hoek }, Y0, wereld, lokaal, land, krom, grond, GAT, VAK, RAND, PEIL, W, L, N, DW, VOL, eind, voetVan, topVan, zaad, wand, bereik: eerst => eerst ? [99, -99, 99] : [L / 2 + 1.4, RAND[N] - 2.6, RAND[0] + 2.6] }; }
