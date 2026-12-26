/* Losse stenen van de ruïne bij de landingsplaats: een lage hoop breuksteen, zoals ze van de ezel kwamen. z = aantal dat er nog ligt; de bovenste gaan er het eerst af. */
import { Bouw, V } from './bouw.js';
const { plus } = V;
export const HOOP = 14, RINGEN = [[9, .66, .09], [4, .32, .27], [1, .04, .43]]; // aantal, afstand tot het midden, hoogte van het hart
export function* maakSteenhoop({ grond, zaad, fijn = 1 }) {
  const b = new Bouw(grond, zaad, fijn), r = b.r, F = fijn >= 1, wr = q => b.wr(q); let i = 0;
  yield; for (const [n, ver, hoog] of RINGEN) for (let k = 0; k < n; k++, i++) {
    const nr = i, a = k / n * 6.283 + n + wr(.3), midden = n === 9 && k % 3 === 0 ? .4 : 1, d = ver * midden + wr(.06), x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d, l = .36 + r() * .18, t = .86 + r() * .26;
    b.stuk(q => nr < q, { stapel: true }); b.kleur(t, t * .985, t * .95);
    b.steen(plus([x, grond(x, z), z], [0, hoog + wr(.02), 0]), l, l * (.36 + r() * .16), l * (.62 + r() * .24), { ry: r() * 6, rx: wr(.3), rz: wr(.3), hak: 5, kant: .34, ruw: .24, rond: .8, fijn: F ? 2 : 1 });
  }
  return yield* b.maakStap();
}
