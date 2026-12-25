/* Voorraadrek: twee vakken met drie leggers van dunne staken onder een steil rieten dakje, en aan het uiteinde een droogplek voor vis, waar de wind door kan.
   Niets hoger dan een mens van 1,6 m kan reiken. De zes leggers zijn de zes planken van het spel: elke volle plank is een seizoen eten. */
import { Bouw, V, meng } from './bouw.js';
import { rietvlak, rietkant } from './riet.js';
import { rietstand, houtstand, stut, las, kei } from './ouderdom.js';
import { pot, schaal, waar, visPaar, kist, vat, hoopje, buidel, leg, platzak } from './waren.js';
const { plus } = V, op = i => z => !!z[i];
const X = [-2.08, -.62, .84, 2.1], Z = .43, HL = [.36, .9, 1.44], TOP = 2.24, OVZ = .98, OVX = .3, NOK = .98;
/* delen in kamp.js: 4 palen, 6 x 2 halve leggers, 4 stukken dak */
const vloer = grond => { let h = -9; for (const x of X) for (const z of [-Z, Z]) h = Math.max(h, grond(x, z)); return h - .04; };
export function* maakRek({ grond, zaad, fijn = 1, oud = 0 }) {
  const b = new Bouw(grond, zaad, fijn), r = b.r, F = fijn >= 1, wr = q => b.wr(q), h0 = vloer(grond), y = q => h0 + q, G = (x, z, d = 0) => [x, grond(x, z) + d, z];
  /* palen: ingegraven, bovenaan een gaffel waar de ligger in rust */
  X.forEach((x, i) => { for (const j of [-1, 1]) { const d = i < 2 ? (j < 0 ? 0 : 3) : j < 0 ? 1 : 2; b.stuk(op(d)); houtstand(b, oud, 1.05, 1, .94); const z = j * Z; b.paal([x + wr(.03), grond(x, z) - .3, z + wr(.03)], [x, y(TOP - .06), z], .068, .05, { krom: .016, m: F ? 9 : 6, laag: 'eik' }); if (F) { for (const e of [-1, 1]) b.paal([x, y(TOP - .13), z], [x + wr(.02), y(TOP + .05), z + e * .085], .028, .02, { m: 5, n: 3 }); const a = r() * 6; for (let q = 0; q < 2; q++) kei(b, G(x + Math.cos(a + q * 2.4) * .13, z + j * .08 + Math.sin(a + q * 2.4) * .1, .025), .17 + r() * .1, oud > 1 || r() < .3 ? .6 : 0); if (oud && (i === 1 && j > 0 || oud > 1 && i === 3 && j < 0)) las(b, G(x, z), 1.02, [.02, 0, j * .115], F); } } });
  /* liggers, dwarshouten en schoren: zonder de schuine latten achteraan schuift het rek scheef */
  yield; b.stuk(z => z[0] && z[1]); if (oud > 1) stut(b, [X[0] - .03, y(1.86), -Z - .02], G(X[0] - 1.02, -Z - .4), F); houtstand(b, oud, .94, .9, .84); b.paal([X[0] - OVX, y(TOP), -Z], [X[3] + OVX, y(TOP + .01), -Z], .05, .042, { krom: .008 }); for (const [a, e] of [[0, 1], [2, 1]]) b.paal([X[a], y(.2), -Z - .05], [X[e], y(1.95), -Z - .05], .028, .023, { m: 6, krom: .008 });
  yield; b.stuk(z => z[2] && z[3]); b.paal([X[0] - OVX, y(TOP + .01), Z], [X[3] + OVX, y(TOP), Z], .05, .042, { krom: .008 });
  yield; b.stuk(z => z[0] && z[1] && z[2] && z[3]); X.forEach(x => { b.paal([x, y(TOP + .05), -Z - .2], [x, y(TOP + .05), Z + .2], .04, .036, { m: 6, krom: .006 }); b.paal([x, y(TOP + .05), 0], [x, y(TOP - .06 + NOK * Z / OVZ), 0], .036, .032, { m: 6, n: 3 }); if (F) { b.kleur(1); for (const j of [-1, 1]) b.winding([x, y(TOP + .02), j * Z], [0, 0, 1], .062, { n: 3 }); b.kleur(.94, .9, .84); } }); b.paal([X[3], y(.35), -Z], [X[3], y(1.2), Z], .026, .022, { m: 5 });
  /* leggers: een dwarshout op elke paal, daarop dunne staken naast elkaar */
  yield; for (let l = 0; l < 6; l++) { const v = l / 3 | 0, yy = y(HL[l % 3]); for (let j = 0; j < 2; j++) { b.stuk(op(4 + l * 2 + j)); if (!j) for (const x of [X[v], X[v + 1]]) { b.kleur(.92, .88, .82); b.paal([x + (x === X[v] ? .055 : -.055), yy - .045, -Z - .1], [x + (x === X[v] ? .055 : -.055), yy - .045, Z + .12], .026, .024, { m: 6, krom: .006 }); if (F) { b.kleur(1); for (const e of [-1, 1]) b.winding([x, yy - .045, e * Z], [0, 1, 0], .068, { n: 3 }); } } const n = F ? 7 : 3; for (let i = 0; i < n; i++) { const z = meng(j ? .02 : -Z - .02, j ? Z + .04 : -.03, (i + .5) / n), t = .84 + r() * .3; b.kleur(t, t * .96, t * .9); b.paal([X[v] - .06 + wr(.08), yy + wr(.008), z], [X[v + 1] + .06 + wr(.08), yy + wr(.008), z + wr(.02)], F ? .025 : .05, F ? .021 : .045, { m: F ? 6 : 4, n: 3, krom: .006 }); } } }
  /* droogplek voor de vis: vijf latten tussen de laatste twee palenparen */
  yield; b.stuk(z => z[0] && z[1] && z[2] && z[3]); b.kleur(.9, .86, .8); for (const [yy, z] of LAT) b.paal([X[2] - .08, y(yy), z], [X[3] + .12, y(yy) + .01, z], .019, .016, { m: 5, krom: .008 }); for (const yy of [2.08, 1.42]) for (const x of [X[2] + .055, X[3] - .055]) b.paal([x, y(yy) - .03, -Z - .08], [x, y(yy) - .03, Z + .08], .022, .02, { m: 5 });

  /* ---- dak: twee vlakken riet van ongeveer 45 graden, met een rol riet op de nok ---- */
  const BR = X[3] - X[0] + 2 * OVX, x0 = X[0] - OVX, hel = Math.atan2(NOK, OVZ), LG = Math.hypot(NOK, OVZ), nokY = TOP + .1 + NOK * Z / OVZ, vlak = k => (u, s, d) => { const x = x0 + u * BR, yy = y(nokY) - (1 - s) * NOK - .075 * Math.sin(u * Math.PI) * s + .025 * Math.sin(u * 7 + zaad) * s; return [x, yy + d * Math.cos(hel), k * ((1 - s) * OVZ + d * Math.sin(hel))]; };
  yield; b.stuk(z => z[0] && z[1] && z[2] && z[3]); b.kleur(.92, .88, .82); /* eerst de nokstok op de korte stijlen, dan pas de sporen ertegenaan */ b.buis([0, .25, .5, .75, 1].map(u => [x0 + u * BR, y(nokY) - .115 - .075 * Math.sin(u * Math.PI), 0]), .034, { m: F ? 7 : 4, kop: 'hout' }); for (let i = 0; i < (F ? 8 : 4); i++) for (const k of [-1, 1]) { const u = (i + .3) / (F ? 7.6 : 3.6), p = vlak(k); b.paal(p(u, 0, -.04), p(u, 1.02, -.04), .024, .02, { m: 5, krom: .01 }); } if (F) for (const k of [-1, 1]) for (let i = 0; i < 5; i++) b.buis([0, .25, .5, .75, 1].map(u => vlak(k)(u, .08 + i * .21, -.01 + wr(.01))), .013, { m: 4, kop: 'hout' });
  yield; for (let i = 0; i < 4; i++) { b.stuk(op(16 + i)); for (const k of [-1, 1]) { rietvlak(b, { p: vlak(k), BR, LG, DIK: .15, RIJ: 5, u0: i / 4, u1: (i + 1) / 4, F, oud, zaad: zaad + k, om: k < 0, uit: [0, 0, k] }); if (i === 0 || i === 3) rietkant(b, { p: vlak(k), u: i ? 1 : 0, LG, DIK: .15, F, oud, zaad, naar: [i ? 1 : -1, 0, 0], om: (i ? 1 : -1) * k > 0 }); if (i === 0 || i === 3) { const u = i ? 1 : 0, P = Array.from({ length: F ? 9 : 3 }, (_, q, n = F ? 8 : 2) => { const e = vlak(k)(u, meng(-.03, .97, q / n), .055 + wr(.006)); return [e[0] + (i ? .02 : -.02), e[1], e[2]]; }); b.kleur(.96, .9, .8); b.buis(P, q => .072 * (1 - .15 * q) * (1 + .07 * Math.sin(q * 50)), { m: F ? 9 : 5, laag: 'riet', kop: 'kop', ruw: .1 }); if (F) { b.kleur(1); for (const q of [1, 3, 5, 7]) b.winding(P[q], V.min(P[q + 1], P[q]), .07, { n: 2, d: .008 }); } } } }
  const zak = u => -.075 * Math.sin(u * Math.PI) + .025 * Math.sin(u * 7 + zaad);
  yield; b.stuk(z => z[16] && z[17] && z[18] && z[19]); if (F) for (const k of [-1, 1]) for (let i = 0; i < 26; i++) { /* riet over de nok geslagen, zodat de bovenste rij niet open ligt */ const u = (i + .5 + wr(.6)) / 26, st = rietstand(oud, u * BR, 1, zaad + k), t = .76 + r() * .28, a = vlak(k)(u, .97, .2), c = vlak(k)(u, .85, .17); b.kleur(t * st.kl[0], t * .98 * st.kl[1], t * .92 * st.kl[2]); b.vacht(plus(a, [0, .05, 0]), V.min(c, a), [1, 0, 0], V.een([0, 1, k]), .22 + r() * .08, .36 + r() * .1, { til: [0, .03], grof: 1.4 }); } b.kleur(.84, .8, .72); for (const [dz, dy, d] of [[0, .185, .085], [-.09, .11, .07], [.09, .11, .07]]) b.buis(Array.from({ length: F ? 15 : 5 }, (_, i, n = F ? 14 : 4) => [x0 - .03 + i / n * (BR + .06), y(nokY) + dy + zak(i / n) + wr(.012), dz + wr(.01)]), u => d * (1 + .1 * Math.sin(u * 40)), { m: F ? 8 : 5, laag: 'riet', kop: 'kop', ruw: .12 }); for (let i = 0; i < (F ? 7 : 3); i++) { const u = (i + .5 + wr(.5)) / (F ? 7 : 3), x = x0 + u * BR, dz_ = zak(u); for (const k of [-1, 1]) b.paal([x + wr(.05), y(nokY) + dz_ - .16, k * .42], [x + wr(.05), y(nokY) + dz_ + .4 + wr(.12), -k * .1], .018, .014, { m: 5, n: 3 }); if (F) { b.kleur(1); b.winding([x, y(nokY) + dz_ + .3, 0], [1, 0, 0], .036, { n: 3, d: .007 }); b.kleur(.84, .8, .72); } }

  /* ---- ernaast: hier wordt gewerkt aan het eten ---- */
  yield; b.stuk((z, k) => k); if (F) { pot(b, G(X[0] - .36, .78, -.02), 'kan', .36, { klei: 4, verf: 1 });
    /* wrijfsteen met een loper en gemorst graan */
    { const p = G(-1.2, 1.12, .07); b.kleur(.95, .93, .9); b.steen(p, .56, .17, .36, { ry: .3, hak: 3, ruw: .05 }); b.steen(plus(p, [.02, .11, 0]), .24, .09, .12, { ry: 1.7, hak: 1, ruw: .04 }); b.kleur(1.3, 1.28, 1); b.draai(plus(p, [.13, .08, .06]), [[.07, 0], [.001, .02]], { laag: 'leem', m: 8 }); schaal(b, G(-.72, 1.2), .17, { klei: 4 }); }
    /* snijblok voor de vis, met een mes, en een mand die wacht */
    { const p = G(1.62, 1.12); b.kleur(1, .95, .88); b.paal(plus(p, [0, -.05, 0]), plus(p, [0, .46, 0]), .19, .18, { m: 12, n: 3, krom: 0 }); b.kleur(.55, .57, .6); b.plank(plus(p, [-.03, .478, .05]), .15, .006, .028, { ry: .5 }); b.kleur(.8, .7, .58); b.plank(plus(p, [.09, .482, -.015]), .1, .02, .022, { ry: .5 }); b.kleur(1); b.mand(G(2.1, 1.0), .22, .26); } b.kleur(1); 
    for (let i = 0; i < 3; i++) { b.kleur(1, .95, .88); const x = X[0] + .3 + i * .1; b.paal(G(x, -1.12 - i * .04, -.05), [x + .1 + wr(.2), y(1.75 + i * .1), -Z - .09], .026, .02, { m: 6, krom: .01 }); } }
  return yield* b.droog(3, ['riet'], 1.5).maakStap();
}
/* latten waar de vis aan hangt: [hoogte, diepte] */
const LAT = [[2.08, -.3], [2.08, .02], [2.08, .34], [1.42, -.16], [1.42, .2]];
/* wat er op ligt: vakken = per plaats een soort eten of niets. Elke portie is een los stuk, zodat ze apart kan verdwijnen */
const matje = (b, G, x0, z0, l, d, F, z) => { b.kleur(1.1, 1.04, .92); b.net(F ? 16 : 3, F ? 6 : 2, (u, v) => { const x = x0 + (u - .5) * l + .04 * Math.sin(v * 9 + z), q = z0 + (v - .5) * d + .06 * (u - .5); return G(x, q, .016 + .007 * (Math.sin(x * 7 + z) + Math.sin(q * 9))); }, 'mat', { uv: (u, v) => [u * l, v * d], om: true }); };
export function* maakWaren({ grond, zaad, fijn = 1, vakken, rek }) {
  const b = new Bouw(grond, zaad + 5, fijn), F = fijn >= 1, wr = q => b.wr(q), h0 = rek ? vloer(grond) : 0, G = (x, z, d = 0) => [x, grond(x, z) + d, z];
  yield; if (!rek) for (let q = 0; q < 6; q += 2) { b.stuk(z => z.slice(q * 8, q * 8 + 16).some(Boolean)); matje(b, G, 0, -.85 + q * .44 + .2, 3.5, .94, F, zaad + q); }
  for (const [i, s] of vakken.entries()) { if (!s) continue; yield; b.stuk(z => z[i] === s); if (rek) { const l = i / 8 | 0, v = l / 3 | 0, kol = i % 4, rij = i % 8 >> 2; waar(b, s, i, [X[v] + .2 + kol * .355 + wr(.04), h0 + HL[l % 3] + .024, (rij ? -.2 : .2) + wr(.04)], F); } else { const q = i / 8 | 0, x = (i % 8 - 3.5) * .42 + (q & 1 ? .1 : -.04) + wr(.1); waar(b, s, i, G(x, -.85 + q * .44 + wr(.08), .024), F); } }
  const o = yield* b.maakStap(), L = o.geo.attributes.aL; for (let i = 0; i < L.count; i++) { L.setY(i, .55 + .45 * L.getY(i)); if (rek && L.getZ(i) <= 0) L.setZ(i, -2); /* onder het dak van het rek */ } return o;   // potten vlak naast elkaar worden anders te donker om te herkennen
}
/* vis aan de latten: hoe voller de voorraad, hoe meer er hangt */
export const VISMAX = 25;
export function* maakVis({ grond, zaad, fijn = 1 }) {
  const b = new Bouw(grond, zaad + 6, fijn), r = b.r, F = fijn >= 1, wr = q => b.wr(q), h0 = vloer(grond);
  yield; for (let i = 0; i < VISMAX; i++) { const [y, z] = LAT[i % 5], n = (i / 5 | 0) * 2 % 5; b.stuk(q => i < q, { geenAO: true }); visPaar(b, [X[2] + .16 + n * .225 + (i % 5) * .02 + wr(.04), h0 + y + .02, z], Math.PI / 2 + wr(.6), .36 + r() * .14, { F }); }
  yield; for (let i = 2; i < b.L.length; i += 3) if (b.L[i] <= 0) b.L[i] = -2; return yield* b.maakStap();
}
/* de kisten van het schip bij de boom; vanaf de tweede lente is een deel leeg en weg */
export function* maakKisten({ grond, zaad, fijn = 1, nu }) {
  const b = new Bouw(grond, zaad + 9, fijn), F = fijn >= 1, G = (x, z, d = 0) => [x, grond(x, z) + d, z]; b.stuk(() => true);
  const laag = (x, z, r) => { const c = G(x, z); for (const i of [-r, r]) for (const j of [-r, r]) c[1] = Math.min(c[1], grond(x + i, z + j) + .02); return c; }, p = laag(-1.62, 1.15, .4); kist(b, p, .98, .52, .56, { ry: .4, F }); if (nu < 2) { kist(b, plus(p, [.05, .565, -.02]), .56, .3, .38, { ry: .62, F, deksel: 2, kl: [1, .92, .8] }); kist(b, laag(-.72, 1.75, .32), .74, .4, .48, { ry: -.5, F, deksel: 0, kl: [.92, .84, .72] }); const q = G(-.72, 1.75, .2); buidel(b, plus(q, [-.14, -.08, 0]), .15, .34, { F }); if (F) { b.kleur(1); b.bos(plus(q, [.05, .1, -.05]), plus(q, [.34, .28, .1]), .06, { n: 12, band: 1 }); } } vat(b, G(-2.42, .7), .24, .56, { F });
  yield; if (F) { b.kleur(1); { const o = G(-1.75, 1.95, .018); b.buis(Array.from({ length: 121 }, (_, i) => { const a = i / 120 * 5.2 * 6.28318, l = i / 24 | 0; return plus(o, [Math.cos(a) * (.21 - .012 * (i % 48) / 24 + .006 * Math.sin(i)), l * .021 + .004 * Math.sin(i * 1.7), Math.sin(a) * (.19 - .012 * (i % 48) / 24)]); }), .013, { m: 5, laag: 'touw' }); } } pot(b, G(-2.35, 1.35, -.02), 'amfoor', .62, { klei: 0, deksel: 'stop', F }); pot(b, G(-2.62, 1.12, .02), 'amfoor', .58, { klei: 4, deksel: 'stop', scheef: .12, F });
  return yield* b.maakStap();
}

/* naast het rek. nu = hoe vol de voorraad is, van 0 (niets meer) tot 4 (vol). Wat vol is, staat rechtop met een deksel of dichtgebonden; wat leeg is, gaat op de hoop:
   kruiken op hun zij, potten omgekeerd zodat er geen regen in blijft staan, manden in elkaar, zakken platgevouwen, een lege kist op zijn kant. px, pz = plaats van de hoop */
export function* maakBijrek({ grond, zaad, fijn = 1, nu, px = 3.6, pz = .7 }) {
  const b = new Bouw(grond, zaad + 21, fijn), F = fijn >= 1, wr = q => b.wr(q), G = (x, z, d = 0) => [x, grond(x, z) + d, z], leeg = 4 - nu, n0 = () => b.P.length / 3; b.stuk(() => true);
  yield; if (nu > 0) pot(b, G(X[0] - .42, .12, -.12), 'voorraad', .82, { klei: 2, deksel: 'hout', F }); if (nu > 1) pot(b, G(X[0] - .5, -.62, -.05), 'voorraad', .56, { klei: 3, deksel: 'doek', F });
  [[.06, .86, .2, .48, .1], [.5, .8, .18, .42, -.14], [.3, 1.14, .15, .34, 0]].forEach(([x, z, R, h, s], i) => { if (nu > i + 1) buidel(b, G(x, z, -.02), R, h, { scheef: s, F }); });
  yield; if (nu > 0 && F) hoopje(b, G(-.72, 1.2, .05), .11, .012, [1.2, 1.1, .75], { n: 1 });
  yield; if (!leeg) { b.kleur(1); b.mand(G(X[3] + .4, -.1), .24, .22); b.mand(plus(G(X[3] + .4, -.1), [.02, .12, 0]), .23, .22); return yield* b.maakStap(); }
  const C = (x, z, d = 0) => G(px + x, pz + z, d);
  /* op zijn zij: de as van de pot ligt vlak, de buik raakt de grond. ry = waar de mond heen wijst */
  const zij = (x, z, soort, h, ry, klei, op = 0) => { const v = n0(), R = { amfoor: .385, voorraad: .4, honing: .42, kan: .36, kook: .6 }[soort] * h; pot(b, [0, 0, 0], soort, h, { klei, F }); const naar = C(x, z, R * .93 + op); leg(b, v, [0, h * .48, 0], [0, ry, -1.5708 - .09 + wr(.08)], naar); };
  const om = (x, z, soort, h, klei, op = 0) => { const v = n0(); pot(b, [0, 0, 0], soort, h, { klei, F }); leg(b, v, [0, h, 0], [Math.PI + wr(.06), wr(6), wr(.06)], C(x, z, op + .004)); };
  const manden = (x, z, n, R = .25) => { for (let i = 0; i < n; i++) { b.kleur(.92 + wr(.16)); b.mand(C(x + wr(.03), z + wr(.03), i * .085), R - i * .006, .22); } };
  manden(-.42, -.62, 2 + leeg); zij(.05, .1, 'amfoor', .62, .5, 0); zij(.02, .55, 'amfoor', .58, .25, 4);
  for (let i = 0; i < leeg + 1; i++) platzak(b, C(.62 + wr(.05), -.5 + wr(.05), i * .03), .62 + wr(.06), .42 + wr(.05), .3 + wr(.3), { F });
  if (leeg > 1) { zij(.0, .33, 'amfoor', .6, 2.9, 1, .33); om(-.5, .1, 'voorraad', .5, 3); om(-.62, .62, 'kook', .3, 2); }
  if (leeg > 2) { const v = n0(); kist(b, [0, 0, 0], .74, .4, .48, { F, deksel: 0, kl: [.92, .84, .72] }); leg(b, v, [0, .2, .24], [1.5708, .35, 0], C(.72, .28, .02)); zij(.62, 1.0, 'voorraad', .66, 1.1, 2); zij(-.05, 1.02, 'honing', .3, 2.2, 1); for (let i = 0; i < 4; i++) { const v2 = n0(); schaal(b, [0, 0, 0], .17 - i * .006, { klei: 2 + i % 3, F }); leg(b, v2, [0, 0, 0], [Math.PI, 0, 0], C(.28, -.95, .092 + i * .03)); } }
  if (leeg > 3) { om(-.88, .3, 'voorraad', .62, 1); zij(-.75, 1.15, 'amfoor', .6, 1.9, 0); b.kleur(.85); const v = n0(); b.mand([0, 0, 0], .3, .3); leg(b, v, [0, .3, 0], [Math.PI, 0, 0], C(1.2, -.35, .0)); for (const [x, z] of [[X[0] - .42, .12], [X[0] - .5, -.62]]) { const q = n0(), h = .56; pot(b, [0, 0, 0], 'voorraad', h, { klei: 2, F }); leg(b, q, [0, h, 0], [Math.PI, 0, 0], G(x, z, .004)); } }
  return b.maak();
}
