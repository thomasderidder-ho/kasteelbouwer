/* Kamp: het eerste jaar. De mensen wonen hier een heel jaar, dus het kamp groeit mee. Aanname: aankomst in de groeitijd, als er gevaren wordt.
   Zomer: enkel zeilen. Droge tijd: een ondiepe waterkuil met houten rand. Aan het einde daarvan de zomerstorm: het schaduwzeil en drie zeilen zijn weg.
   Zaaitijd: de eerste gesloten hutten met riet (hutten.js), muurtjes rond wat bleef staan. Regentijd: alle hutten klaar, ook de open zijden van de laatste afdaken dicht. */
import { h2 } from '../land.js';
export const KUIL = [54.6, 80.6];
export const FASE = { groei: 0, oogst: 0, droog: 1, zaai: 2, regen: 3, bloei: 3 };
const mix = (a, b, t) => a + (b - a) * t;
export function maakKuil(g, pot) { const deel = n => pot.deel?.('kuil/' + n);
  const { tak, steen, spriet, touw, buis, vert, V, lin, sch, R } = pot, [x, z] = KUIL, y = Math.max(...[[-.7, -.7], [.7, -.7], [.7, .7], [-.7, .7]].map(([a, b]) => g(x + a, z + b))), P = (u, h, w) => [x + u, y + h, z + w];
  // stammetjes in blokverband, zoals een blokhut
  deel(2); for (let r = 0; r < 9; r++) for (const s of [-1, 1]) { const h = -.42 + r * .1, o = .82 + .12 * R(); tak(r % 2 ? [P(-o, h, s * .62), P(0, h + .01, s * .62), P(o, h, s * .62)] : [P(s * .62, h, -o), P(s * .62, h + .01, 0), P(s * .62, h, o)], (r > 7 ? .07 : .084), (r > 7 ? .066 : .078), { stomp: 0, m: 7 }); }
  deel(3); const w = [.02, .032, .034]; { const A = V(...P(-.58, .1, -.58)), B = V(...P(-.58, .1, .58)), C = V(...P(.58, .1, .58)), D = V(...P(.58, .1, -.58)), n = V(0, 1, 0); for (const q of [A, B, C, A, C, D]) vert(q, n, w); }
  // plank om op te staan, emmer aan een touw, dwarshout, uitgegraven aarde en stenen
  deel(4); for (const k of [0, 1, 2]) { const w0 = .98 + k * .2, q = u => { const X = x + u, Z = z + w0; return [X, g(X, Z) + .06, Z]; }; buis([q(-.75 - .1 * R()), q(.75 + .1 * R())], [.085, .085], 4, () => sch(lin('#8f7048'), .8 + .3 * R())); } deel(5); for (const s of [-1, 1]) tak([P(s * .95, -.6, -.2), P(s * .9, .6, -.18), P(s * .86, 1.35, -.16)], .05, .04, { stomp: 2 }); tak([P(-1.05, 1.27, -.17), P(0, 1.25, -.16), P(1.1, 1.29, -.17)], .045, .04, { stomp: 2 }); deel(6); touw(P(.1, 1.22, -.16), P(.12, .5, -.14), 0, .012); buis([P(.12, .28, -.14), P(.12, .52, -.14)], [.12, .15], 10, (i, j) => sch(lin('#8d6c45'), j % 2 ? .75 : 1));
  deel(1); for (let k = 0; k < 90; k++) { const a = R() * 6.28, d = Math.sqrt(R()), X = x + 2 + Math.cos(a) * d * 1.2, Z = z + .5 + Math.sin(a) * d * .85; steen(X, g(X, Z) + (1 - d) * .34 - .06, Z, .1 + .13 * R(), { op: .3, kleur: sch(lin('#7a5f40'), .75 + .4 * R()) }); } deel(4); for (let k = 0; k < 26; k++) { const a = k / 26 * 6.28 + R() * .2, d = 1.12 + .3 * R(), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; steen(X, g(X, Z), Z, .12 + .08 * R(), { op: .3, plat: .5 }); }
}
export function wandwerk(pot) {
  const { tak, steen, spriet, buis, bast, lin, sch, R } = pot;
  /* vlechtwerk: staken met takken er om en om tussen; top(t) is de hoogte */
  const vlecht = (T, a, b, top, loof = 1) => { const L = Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.max(2, Math.round(L / .36)), at = (t, h, o = 0) => { const u = mix(a[0], b[0], t) - (b[1] - a[1]) / L * o, w = mix(a[1], b[1], t) + (b[0] - a[0]) / L * o; return T.P(u, w, h); }; for (let i = 0; i <= n; i++) { const t = i / n, h = top(t) + .08 + .14 * R(); tak([at(t, -.18), at(t, h * .5, .015 * (R() - .5)), at(t, h, .05 * (R() - .5))], .026, .017, { m: 5, stomp: 0 }); }
    let hm = 0; for (let i = 0; i <= 8; i++) hm = Math.max(hm, top(i / 8)); for (let r = 0, h = .05; h < hm; r++, h += .05 + .016 * R()) { let t0 = -1, t1 = -1; for (let i = 0; i <= 30; i++) if (top(i / 30) > h) { if (t0 < 0) t0 = i / 30; t1 = i / 30; } if (t1 - t0 < .12) continue; const m = Math.max(3, Math.round((t1 - t0) * n * 2)), P = []; for (let i = 0; i <= m; i++) { const t = mix(t0 - .02, t1 + .02, i / m), k = Math.cos(t * n * Math.PI + r * Math.PI); P.push(at(t, h + .02 * (R() - .5), k * .032)); } const q = .012 + .009 * R(); buis(P, P.map(() => q), 4, bast(), false); }
    const kl = ['#77693f', '#66623a', '#8a7443', '#5c5a36'].map(lin); for (let k = 0; k < L * 330 * loof; k++) { const t = R(), h = top(t) * R(), p = at(t, h, (R() - .5) * .08), e = at(t + (R() - .5) * .25 / L, Math.max(.02, h + .1 - .3 * R()), (R() - .5) * .2); spriet(p, e, .016 + .018 * R(), sch(kl[R() * 4 | 0], .55 + .5 * R())); } };
  /* laag muurtje van gestapelde stenen */
  const muur = (T, punten, h) => { for (let k = 0; k + 1 < punten.length; k++) { const a = punten[k], b = punten[k + 1], L = Math.hypot(a[0] - b[0], a[1] - b[1]); for (let r = 0; r * .13 < h; r++) for (let s = (r % 2) * .1; s < L; s += .2 + .09 * R()) for (const o of r * .13 < h * .6 ? [-.1, .1] : [0]) { const t = s / L, p = T.P(mix(a[0], b[0], t) + (R() - .5) * .05 - (b[1] - a[1]) / L * o, mix(a[1], b[1], t) + (R() - .5) * .05 + (b[0] - a[0]) / L * o); if (r && R() < .1 * r) continue; steen(p[0], p[1] + r * .125, p[2], .15 + .05 * R(), { op: .5, plat: .6 }); } } };
  return { vlecht, muur };
}
export function maakScherm(plek, pot) {
  const { vlecht, muur } = wandwerk(pot), luifel = plek(243, 10.8, -.12), geit = plek(158, 11.8, -.05), loof = plek(84, 10.6, -.2);
  const d = n => pot.deel?.(n); return { herfst() { d('geitmuur/2'); muur(geit, [[-3.0, .3], [-3.05, -2.75], [3.05, -2.8], [3.0, .2]], .5); d('loofwand/2'); vlecht(loof, [-1.95, .05], [-2.2, -1.9], t => 1.35 * (1 - t) + .1); vlecht(loof, [1.95, -.05], [2.2, -1.9], t => 1.5 * (1 - t) + .1); },
    bouw() { d('luifelmuur/2'); muur(luifel, [[-2.5, -1.2], [-2.5, -2.45], [2.7, -2.5], [2.7, -1.2]], .42); },
    winter() { d('geitwand/2'); vlecht(geit, [-2.75, 1.45], [-.9, 1.75], t => .95 + .2 * t); vlecht(geit, [1.0, 1.75], [2.75, 1.35], t => 1.1 - .2 * t); d('loofwand/2'); vlecht(loof, [-1.75, .4], [.3, .42], t => .98); } };
}
