/* Wat er op de grond ligt terwijl een houtskelet recht gezet wordt. Alles volgt uit het werk: balken worden op schragen vierkant gehakt (spaanders eronder), op lengte gezaagd (zaagsel en afgezaagde koppen),
   en wat straks in het skelet komt ligt klaar: twijgen voor het vlechtwerk, leem in manden, stro om erdoor te treden. Oorsprong = midden van de gevel, +z is naar voor. */
import { V, zacht, ruis3 } from '../../kern/js/jaar1/model/bouw.js';
import { spaan, twijgbos } from '../../kern/js/jaar1/model/hout.js';
import { kluit } from '../../kern/js/jaar1/model/leem.js';
import { houtkleur } from './skelet.js';
const { plus, een } = V, TAU = 6.28318;
export function bouwafval(b, { grond, fijn = 1 }) {
  if (fijn < .5) return; const F = fijn >= 1, r = b.r, wr = q => b.wr(q), G = (x, z, d = 0) => [x, grond(x, z) + d, z], vers = (k = 1) => b.kleur(...houtkleur(0, r()).map(q => q * k)), blok = (p, l, h, d, o = {}) => b.plank(p, l, h, d, { laag: 'balk', scheef: .012, ...o });
  b.stuk(() => true);
  /* twee schragen met een balk die half vierkant gehakt is: links nog rond met schors, rechts al recht */
  const y = grond(.2, 1.7) + .62; for (const x of [-.75, 1.05]) { for (const k of [-1, 1]) { b.kleur(.95, .9, .82); b.paal(G(x + wr(.06), 1.7 + k * .3, -.04), [x, y + .16, 1.7 - k * .13], .036, .03, { m: F ? 7 : 4, n: 3 }); } b.kleur(1); if (F) b.winding([x, y - .02, 1.7], [1, 0, 0], .06, { n: 4, d: .008 }); }
  b.kleur(1.0, .95, .88); b.paal([-1.45, y + .13, 1.7], [.1, y + .14, 1.7], .125, .12, { m: F ? 12 : 6, krom: 0, laag: 'schors' }); vers(); blok([.86, y + .13, 1.7], 1.6, .18, .18);
  /* gehakte balken op leggers, klaar om te zetten */
  for (const x of [-2.15, -.85]) { b.kleur(.9, .85, .78); b.paal(G(x, 2.45, .04), G(x + .05, 3.35, .04), .05, .045, { m: 6 }); } for (let i = 0; i < 6; i++) { vers(.92 + .16 * r()); const n = i < 4 ? i : i - 3.5, z = 2.6 + n * .22; blok([-1.5 + wr(.18), grond(-1.5, z) + .17 + (i > 3 ? .18 : 0), z], 2.3 + wr(.4), .17, .17, { ry: wr(.04) }); }
  if (!F) return;
  /* zaagsel onder de snede, en spaanders rond de schragen: dicht onder het werk, ijl verderop */
  for (const [cx, cz, R] of [[.1, 1.72, .5], [-1.9, 1.2, .3]]) { b.stuk(() => true, { geenAO: true }); b.kleur(1.5, 1.3, .98); b.net(30, 6, (u, v) => { const a = -u * TAU, q = v * R * (1 + .35 * ruis3(Math.cos(a) * 2, Math.sin(a) * 2, cx)), x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q * .8; return G(x, z, .075 * (1 - v) ** 1.5 + .012 * ruis3(x * 9, z * 9, 1) * (1 - v) + .02 * (1 - v) - .012 * v); }, 'kop', { uv: (u, v, p) => [p[0], p[2]], om: true, k: (u, v) => .85 + .2 * v }); b.stuk(() => true); }
  for (let i = 0; i < 260; i++) { const a = r() * TAU, d = r() ** 1.6 * 1.25, k = r() < .7 ? [-.5, 1.75] : [.4, 1.7]; vers(.85 + r() * .5); spaan(b, G(k[0] + Math.cos(a) * d * 1.3, k[1] + Math.sin(a) * d * .75, .016), .04 + r() * r() * .16, .012 + r() * .012, r() < .25 ? 'schors' : 'kloof'); }
  /* afgezaagde koppen en korte resten, zoals ze gevallen zijn */
  for (const [x, z, l] of [[.05, 1.35, .16], [.28, 2.02, .22], [-.2, 2.1, .12], [1.5, 1.35, .3], [1.25, 2.1, .14], [-1.7, 1.55, .2], [1.75, 1.75, .36], [-.95, 1.1, .1]]) { vers(1 + wr(.2)); const w = .13 + r() * .05, op = l < .15; blok(G(x, z, op ? l / 2 : w / 2 - .01), op ? w : l, op ? l : w, w, { ry: r() * 6 }); }
  /* toognagels in wording, en een houten hamer */ for (let i = 0; i < 9; i++) { vers(1.1); const p = G(1.5 + wr(.3), 1.1 + wr(.2), .014), h = r() * TAU; b.paal(p, plus(p, [Math.cos(h) * .2, .004, Math.sin(h) * .2]), .012, .009, { m: 5, n: 2, laag: 'hout' }); } { const p = G(1.1, 1.15, .06); vers(.8); b.paal(plus(p, [-.1, 0, 0]), plus(p, [.1, 0, .03]), .058, .058, { m: 9, n: 2, krom: 0 }); b.paal(p, plus(p, [-.08, -.03, .36]), .016, .016, { m: 6, n: 2, laag: 'hout' }); }
  /* straks nodig: twijgen, leem in manden, een bussel stro */
  for (let i = 0; i < 4; i++) { const p = G(1.75 + wr(.1), 2.55 + (i % 3) * .27, .12 + (i / 3 | 0) * .2); twijgbos(b, plus(p, [-.85, 0, wr(.1)]), plus(p, [.95, .03, wr(.2)]), { r: .115, n: 26, wijd: .5 }); }
  for (const [x, z, n] of [[2.35, 1.25, 9], [2.72, 1.68, 7]]) { const p = G(x, z, -.01); b.kleur(1.05, .98, .84); b.mand(p, .21, .25); for (let i = 0; i < n; i++) { const a = i * 2.4, d = i ? .1 : 0; kluit(b, plus(p, [Math.cos(a) * d, .19 + (i ? 0 : .06), Math.sin(a) * d]), .11 + r() * .05, { ry: a, rx: wr(.6), rz: wr(.6) }); } }
  { const p = G(2.95, 2.35, .14); b.kleur(1.25, 1.12, .8); b.bos(plus(p, [-.4, 0, -.2]), plus(p, [.4, .02, .2]), .15, { n: 40, band: 2, wijd: .05 }); for (let i = 0; i < 60; i++) { const q = G(2.8 + wr(1.1), 2.2 + wr(1), .012), h = r() * TAU; b.kleur(1.2, 1.08, .78); b.spriet(q, een([Math.cos(h), .06, Math.sin(h)]), .08 + r() * .16, .003, 'riet'); } }
}
