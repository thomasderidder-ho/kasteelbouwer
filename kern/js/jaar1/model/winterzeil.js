/* Winterkamertje in de hut: een oud slaapzeil, dwars gehangen rond de drie bedden. Enkel beeld, geen spelregel.
   De slapers verwarmen zo een kamer van 13 m³ in plaats van de hele hut. Het zeil (4,2 x 3,4 m) hangt achteraan aan pennen in de wand en vooraan over een stok aan de sporen.
   Het reikt niet tot op de vloer: een wal van droog zeegras sluit de onderkant. Aan de kant van de deur is het zeil opgebonden, daar kruip je binnen. */
import { Bouw, V, meng, zacht, ruis3 } from './bouw.js';
import { doekDelen, zoom } from './doek.js';
import { vloerVan, HUTMAAT } from './hut.js';
import { TENT } from './tent.js';
const { plus } = V, { L, B, wand: WH, nok: NOK } = HUTMAAT, LANG = 4.12, BR = 3.44, ACHTER = -B / 2 + .17, VOOR = .44, HA = 1.24, HV = 1.52, OPEN = .62;
export function* maakWinterzeil({ grond, zaad, fijn = 1, gezin = null }) {
  const b = new Bouw(grond, zaad, fijn), r = b.r, wr = q => b.wr(q), T = TENT[gezin] ?? TENT.geen, { vl } = vloerVan(grond), nu = 26, nv = 34;
  b.stuk((z, k, e) => !e?.verder); if (fijn < 1) return yield* b.maakStap();                              // binnen: van ver zie je er niets van
  const D1 = Math.hypot(VOOR - ACHTER, HV - HA) + .03, VAL = BR - D1, open = x => Math.exp(-(Math.abs((x - OPEN) / .42) ** 2.8)), balk = x => vl + HV - .025 * Math.cos(x / L * 3);
  /* ---- het doek: v loopt langs de wand (x), u van de achterwand over de stok naar beneden ---- */
  const vlak = (u, v) => { const x0 = (v - .5) * LANG, s = u * BR; if (s < D1) { const f = s / D1; return [x0, meng(vl + HA - .035 * Math.sin(v * 12.57) ** 2 * (1 - f), balk(x0) + .045, f) - Math.sin(f * Math.PI) * (.1 + .05 * Math.cos(x0 * 1.6)) + .008 * ruis3(x0 * 3 + zaad, f * 4, 1), meng(ACHTER, VOOR, f)]; }
    const t = (s - D1) / VAL, o = open(x0), y = balk(x0) + .045 - VAL * t * (1 - .8 * o), pl = t * (1 - .6 * o), bij = o * t * .55;
    return [meng(x0, OPEN + .02, bij * .5), y + o * t * .03 * Math.sin(x0 * 38), VOOR + .05 * Math.min(1, t * 6) + pl * (.045 * Math.sin(x0 * 9.5 + zaad + .7 * Math.sin(x0 * 3)) + .02 * Math.sin(x0 * 21)) + o * Math.sin(t * Math.PI) * .12 + .03 * o * t * Math.sin(x0 * 46)]; };
  const doek = doekDelen(b, { nu, nv, vlak, BR, LANG, zaad: zaad + 3, fijn: true, bont: T.bont, kleuren: T.doek, accenten: T.lappen, k: u => 1.45 - .2 * zacht(.75, 1, u) }); yield; zoom(b, doek, 34, .009);
  /* ---- waar het aan hangt: pennen in de wand, een stok op twee touwen aan de sporen, en een band rond het opgebonden stuk ---- */
  yield; for (let i = 0; i < 5; i++) { const p = doek(.004, i / 4); b.kleur(1, .92, .8); b.paal(plus(p, [0, .035, -.14]), plus(p, [0, .06, .07]), .014, .012, { m: 6, n: 2, krom: 0, laag: 'hout' }); b.kleur(1); b.winding(plus(p, [0, .02, .01]), [0, .2, 1], .02, { n: 3, d: .006 }); }
  b.kleur(.95, .9, .82); b.paal([-L / 2 + .12, balk(-2), VOOR], [L / 2 - .12, balk(2), VOOR], .036, .031, { krom: .006, m: 8 });
  b.kleur(1); for (const x of [-L / 4 - .06, L * .23]) { const y = balk(x), sp = vl + WH + NOK * (1 - VOOR / (B / 2)) - .13; b.touw([x, y, VOOR], [x + .02, sp, VOOR], 0, .009); b.winding([x, y, VOOR], [1, 0, 0], .055, { n: 3, d: .009 }); }
  for (const dx of [-.05, .06]) { const c = [OPEN + dx, balk(OPEN) - .135, VOOR + .075]; b.buis(Array.from({ length: 23 }, (_, i) => { const a = i / 22 * 6.283; return [c[0] + .025 * Math.sin(a + dx * 9), c[1] + Math.cos(a) * .19, c[2] + Math.sin(a) * .15]; }), .009, { m: 5, laag: 'touw' }); }
  { const k = [OPEN, balk(OPEN) - .12, VOOR + .235]; b.winding(k, [1, .2, 0], .02, { n: 3, d: .009 }); b.touw(k, plus(k, [-.05, -.24, .01]), 0, .007); b.touw(k, plus(k, [.06, -.19, .02]), 0, .007); }
  /* ---- droog zeegras: een laag onder en tussen de bedden, en een wal tegen de onderkant van het zeil ---- */
  yield; b.kleur(.6, .5, .36); const hoog = (x, z) => .07 + .045 * ruis3(x * 3 + zaad, z * 3, 2) + .02 * ruis3(x * 9, z * 9, zaad), wal = x => .25 * (1 - .72 * open(x)) + .04 * ruis3(x * 4, zaad, 5);
  b.net(30, 16, (u, v) => { const x = (u - .5) * (L - .3), z = meng(-B / 2 + .14, VOOR + .05, v), e = Math.min(u, 1 - u, v) * 12; return [x, vl + hoog(x, z) * Math.min(1, .4 + e), z]; }, 'hooi', { om: true, uv: (u, v) => [u * 5, v * 2.6], k: (u, v) => .85 + .2 * ruis3(u * 12, v * 9, zaad) });
  b.net(40, 8, (u, v) => { const x = (u - .5) * (L - .34), a = v * Math.PI, h = wal(x) * (1 + .12 * ruis3(u * 26, v * 5, zaad)); return [x, vl - .01 + Math.sin(a) ** .8 * h, VOOR + .07 - Math.cos(a) * (.15 + .02 * ruis3(u * 19, 1, zaad))]; }, 'hooi', { om: true, uv: (u, v) => [u * 5, v * .7], k: (u, v) => .8 + .28 * Math.sin(v * 3.14) });
  yield; for (let i = 0; i < 520; i++) { const x = wr(L - .4), bij = i % 3, z = bij ? VOOR + .07 + wr(.28) : meng(-B / 2 + .3, VOOR, r()), h = bij ? wal(x) * Math.sqrt(Math.max(0, 1 - ((z - VOOR - .07) / .16) ** 2)) : hoog(x, z), a = r() * 6.283, t = .7 + r() * .6; b.kleur(.72 * t, .6 * t, .42 * t); b.spriet([x, vl + h - .015, z], [Math.cos(a), .25 + wr(.5), Math.sin(a)], .06 + r() * .13, .005, 'riet'); }
  for (let i = 2; i < b.L.length; i += 3) b.L[i] = -2; /* onder dak: droog en zonder sneeuw */
  return yield* b.maakStap();
}
