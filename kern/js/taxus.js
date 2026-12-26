/* Taxus: enkele oude, grillige bomen en lage bosjes eromheen. Wintergroen, donker, met rode schijnbessen in de herfst.

   Bronnen (geraadpleegd 23 december 2026):
   - groeiplaats op Corsica: ravijnen, oevers en noordhellingen, meestal 800 tot 1400 m, op graniet en leisteen maar niet op kalk, vaak minder dan tien bomen bij elkaar;
     herders kapten hem omdat hij giftig is voor het vee (INPN/MNHN, Cahiers d'habitats, 9580)
   - vorm: korte, zeer dikke en vaak holle stam, brede kroon, roodbruine afbladderende schors; naalden 1,3 tot 3,2 cm in twee rijen, boven bijna zwartgroen, onder bleek
     (Trees and Shrubs Online, Taxus baccata)
   De hoogtes zijn omgerekend naar de schaal van dit eiland (de laricio begint hier op 45 m). Maten, aantallen en het lage bosje als vorm zijn eigen keuzes. */
import * as THREE from 'three';
import { isKroon, maakKroon } from './kroon.js';
import { h2, klem, glad, langs, KLOOF, RIVIER } from './land.js';
import { HALF, X0, Z0, X1, Z1, buiten } from './maat.js';
import { zicht, BOSZICHT, BOSJE, inPuin } from './corsica.js';

const BLADKL = [31, 47, 28], BES = [178, 42, 32], SCHORS = y => y < 1 ? [78, 48, 38] : y < 2.4 ? [88, 52, 40] : [76, 48, 38];
export function taxusvormen({ buis, af, massa, klaar }) { if (isKroon('taxus1')) { for (const n of ['taxus1', 'taxus2', 'taxus3', 'taxus4']) maakKroon(n, klaar); return; }   /* echte takken en twijgen: kroon.js */
  const V = (...a) => new THREE.Vector3(...a), bes = (T, deel, z) => { for (let d = 0; d < T.length / 3; d++) if (T[d * 3] && h2(d, z) < deel) T[d * 3] = T[d * 3 + 1] = T[d * 3 + 2] = 100; return T; };
  /* gegroefde tak in één stuk: de ringen van opeenvolgende delen delen hun punten, zodat er geen naden zijn */
  const romp = (P, T, pt, w, m, z) => { const ring = pt.map((c, i) => { const d = pt[Math.min(pt.length - 1, i + 1)].clone().sub(pt[Math.max(0, i - 1)]).normalize(), u = V(0, 0, 1).cross(d).normalize(), v = d.clone().cross(u); return Array.from({ length: m }, (_, k) => { const a = k / m * 6.2832 + i * .09, q = w[i] * (.8 + .4 * h2(k, z)); return c.clone().addScaledVector(u, Math.cos(a) * q).addScaledVector(v, Math.sin(a) * q); }); });
    for (let i = 0; i < pt.length - 1; i++) for (let k = 0; k < m; k++) { const n = (k + 1) % m, [A, B, C, D] = [ring[i][k], ring[i][n], ring[i + 1][n], ring[i + 1][k]]; for (const p of [A, B, C, A, C, D]) { P.push(p.x, p.y, p.z); T.push(0); } } };
  /* oude boom: meerdere vergroeide stammen rond een holte, die laag uiteengaan in zware kromme takken; scheef = hoever de hele boom overhelt, dood = aantal kale takken */
  const oud = (naam, H, dik, breed, stammen, zaad, scheef, dood) => { const P = [], T = [], r = k => h2(zaad, k), hel = V(scheef, 0, scheef * .4);
    for (let s = 0; s < stammen; s++) { const a = s / stammen * 6.283 + r(s) * .7, u = V(Math.cos(a), 0, Math.sin(a)), kaal = s >= stammen - dood, lang = H * (kaal ? .62 : .5 + .16 * r(s + 10)), d = dik * (.5 + .25 * r(s + 20)); const pt = [u.clone().multiplyScalar(dik * .8).setY(-.35)], w = [d * 1.35];
      for (let i = 1; i <= 6; i++) { const t = i / 6; pt.push(u.clone().multiplyScalar(dik * .55 + breed * .5 * Math.max(0, t - .3) ** 1.25 * (kaal ? .8 : 1.3)).addScaledVector(hel, t * t * H * .5).add(V((h2(s * 9 + i, zaad) - .5) * .55 * t, lang * t, (h2(s * 9 + i, zaad + 1) - .5) * .55 * t))); w.push(d * (1.12 - (kaal ? 1.02 : .85) * t)); } romp(P, T, pt, w, 9, zaad + s * 11);
      if (kaal) { for (let k = 0; k < 3; k++) { const b = pt[4 + k % 2], a2 = a + (k - 1) * 1.1; buis(P, T, b, b.clone().add(V(Math.cos(a2) * .8, .55 + .5 * r(k + 30), Math.sin(a2) * .8)), .075, .012, 4); } continue; }
      // bladmassa's in liggende, licht hangende lagen langs de takken, van laag aan de buitenkant tot de top
      for (let k = 0; k < 4; k++) { const b = pt[3 + Math.min(3, k)], a2 = a + (h2(s * 7 + k, zaad + 2) - .5) * 2.1, l = breed * [.62, .5, .36, .12][k] * (.8 + .4 * h2(s * 7 + k, zaad + 3)), e = b.clone().add(V(Math.cos(a2) * l, [-.02, .1, .1, .13][k] * H, Math.sin(a2) * l)); if (k < 3) buis(P, T, b, e, d * .3, .03, 4); massa(P, T, e, breed * (.36 - .03 * k) * (.85 + .3 * h2(s + k * 5, zaad + 4)), H * (.085 + .02 * k), zaad + s * 7 + k); } }
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + r(50), q = breed * .26; massa(P, T, V(Math.cos(a) * q + scheef * H * .45, H * (.7 + .1 * k), Math.sin(a) * q), breed * .4, H * .12, zaad + 60 + k); }   // de kroon sluit boven de holte
    af(naam, P, bes(T, .3, zaad + 5), BLADKL, SCHORS, BES); };
  oud('taxus1', 6.4, .55, 3.9, 5, 611, .06, 0); oud('taxus2', 5.4, .5, 3.3, 4, 634, .24, 1);
  /* laag bosje: liggende takken die waaiervormig opstaan; elk bosje telt een paar koppen van ongelijke hoogte */
  const laag = (naam, n, r, h, zaad) => { const P = [], T = []; for (let k = 0; k < n; k++) { const a = k * 2.4 + zaad, q = r * .62 * Math.sqrt(k / n), y = h * (.62 - .3 * q / r) * (.75 + .5 * h2(k, zaad)), e = V(Math.cos(a) * q, y, Math.sin(a) * q); buis(P, T, V(Math.cos(a) * .1, -.1, Math.sin(a) * .1), e, .05, .02, 3); massa(P, T, e, r * (.4 + .16 * h2(k, zaad + 1)), h * (.3 + .12 * h2(k, zaad + 2)), zaad + k); } af(naam, P, bes(T, .16, zaad + 3), BLADKL.map(v => v * 1.1), SCHORS, BES); };
  laag('taxus3', 6, 1.35, 1.25, 652); laag('taxus4', 4, .95, .85, 671); }

/* Zet de taxussen nadat al de rest gezaaid is, met eigen toevalsgetallen: zo blijft de overige begroeiing precies staan waar ze stond, behalve waar een taxus haar plaats inneemt. */
export function zetTaxus({ land, P, S, schaduw }) { const W = land.leef, ix = Object.fromEntries(S.map(s => [s.naam, s.nr])); let n = 0; const R = () => h2(n++, 977);
  const past = (x, z) => { if (buiten(x, z) > HALF - 38) return 0; const p = W.op(x, z), kl = langs(KLOOF, x, z), rv = langs(RIVIER, x, z), ny = land.helling(x, z), h = land.op(x, z), ravijn = glad(26, 7, kl.d); if (h < 10 || ny < .7 || kl.d < 4 || rv.d < rv.v[1] + 4 || land.van(x, z, 1) > .1 || land.van(x, z, 3) > .05 || BOSJE(x, z) > -.1 || BOSZICHT(x, z) || zicht(x, z) || inPuin(land, x, z) > .1 || land.padAf?.(x, z) < 2.6) return 0;
    const koel = glad(.62, .34, p.zon), hoog = Math.max(glad(16, 40, h) * glad(112, 92, h), ravijn); return hoog * (.35 * koel + .4 * glad(.3, .6, p.vocht) + .25 * ravijn) * glad(.05, .3, p.bodem) * (1 - .7 * klem(p.druk)) * (1 - p.zout); };
  const zet = (naam, x, z, m, g) => { const s = S[ix[naam]], r = s.r * m; for (const q of P) if (q.g === 0) { const d = Math.hypot(q.x - x, q.z - z), eigen = /taxus|kast/.test(S[q.s].naam); if (d < (g ? 1.1 : eigen ? (r + S[q.s].r * q.sx) * .6 : 0)) return false; } for (let k = P.length; k--;) { const q = P[k]; if (S[q.s].naam.startsWith('taxus') || (g && q.g === 0)) continue; if (Math.hypot(q.x - x, q.z - z) < (g ? (r + S[q.s].r * q.sx) * .6 : q.g ? r * .6 : (r + S[q.s].r * q.sx) * .8)) P.splice(k, 1); }   // een oude taxus verdringt wat in zijn schaduw staat
    P.push({ s: s.nr, x, y: land.raster.grof(x, z) - .12 * m, z, d: R() * 6.283, sx: m * (.93 + .14 * R()), sy: m * (.86 + .28 * R()), l: .93 + .14 * R(), g, m }); if (g < 2) schaduw(x, z, r); return true; };
  const K = []; for (let z = Z0 + 12; z < Z1 - 12; z += 3) for (let x = X0 + 12; x < X1 - 12; x += 3) { const X = x + 2 * R(), Z = z + 2 * R(), w = past(X, Z); if (w > .3) K.push([w + .12 * R(), X, Z]); } K.sort((a, b) => b[0] - a[0]);
  zet('taxus2', -95.8, 87.5, 1.2, 0);   // één oude taxus op een vaste plek, naast de trap in het pad: een herkenningspunt
  const groep = []; for (const k of K) if (groep.length < 17 && groep.every(g => Math.hypot(g[1] - k[1], g[2] - k[2]) > 25)) groep.push(k);
  groep.forEach(([, gx, gz], i) => { const bomen = i < 7 ? 1 + (i % 3 === 0) : 0; let b = 0; for (let k = 0; k < 60 && b < bomen; k++) { const d = k < 1 ? 0 : 3 + 9 * R(), a = R() * 6.283, x = gx + Math.cos(a) * d, z = gz + Math.sin(a) * d; if (past(x, z) > .2 && zet((i + b) % 2 ? 'taxus2' : 'taxus1', x, z, .85 + .4 * R(), 0)) b++; }
    // bosjes: drie tot vijf kernen per groep, elk met lage taxus dicht opeen, naar buiten toe kleiner en losser
    const kernen = 3 + Math.floor(3 * R()); for (let c = 0; c < kernen; c++) { const a = R() * 6.283, d = 4 + 9 * R(), cx = gx + Math.cos(a) * d, cz = gz + Math.sin(a) * d, m0 = .85 + .4 * R(), N = 7 + Math.floor(7 * R()); for (let k = 0; k < N; k++) { const q = 1.15 * Math.sqrt(k) * (.8 + .5 * R()), w = k * 2.4 + a, x = cx + Math.cos(w) * q, z = cz + Math.sin(w) * q; if (past(x, z) > .12) zet(k < N * .55 ? 'taxus3' : 'taxus4', x, z, m0 * (1.05 - .4 * k / N), 1); } } });
  return groep; }
