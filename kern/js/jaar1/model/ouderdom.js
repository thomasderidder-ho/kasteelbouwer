/* Hoe een bouwwerk van jaar 1 oud wordt en hersteld wordt. Eén vorm met een ouderdom in drie standen, geen losse modellen (vraag Thomas 25-12: ze zijn in jaar 2 ook nog nodig):
   0 = pas gebouwd   1 = na een winter: vergrijsd, eerste plekken bijgelegd   2 = tweede jaar: mos aan de onderkant, meer herstel, een stut en een versterkte paal */
import { V, meng, zacht, ruis3 } from './bouw.js';
const { plus, min, een, lengte } = V;
/* na hoeveel seizoenen een stand begint; een jaar telt er zes */
export const oudVan = (klaar, nu) => klaar == null ? 0 : nu - klaar >= 6 ? 2 : nu - klaar >= 3 ? 1 : 0;
/* kleur van een pluk riet op plaats x (langs de dakrand, meter) en s (0 = dakrand, 1 = nok), en of hij versleten of pas bijgelegd is. Bijgelegd wordt in vlekken van ongeveer een meter, waar het lekte */
export function rietstand(oud, x, s, zaad, j = 0) { /* j = toeval per pluk, zodat een vlek geen harde rand krijgt */
  if (!oud) return { kl: [1, 1, 1], l: 1, vers: false }; const v = ruis3(x * .85 + zaad * 1.7, s * 2.1, 11) + j, m = zacht(.02, .4, ruis3(x * 1.3 + zaad, s * 3, 23) + .35 * (1 - s) - .1 + j) * (oud > 1 ? .75 : .25);
  if (v > (oud > 1 ? .2 : .33)) return { kl: [1.16, 1.04, .76], l: 1.08, vers: true };
  const g = oud > 1 ? .8 : .45, k = [meng(1, .74, g), meng(1, .78, g), meng(1, .86, g)], slijt = v < -.22 ? .72 : 1; return { kl: [k[0] * meng(1, .72, m) * (slijt < 1 ? .85 : 1), k[1] * meng(1, .92, m) * (slijt < 1 ? .85 : 1), k[2] * meng(1, .5, m) * (slijt < 1 ? .85 : 1)], l: slijt, vers: false };
}
/* hout wordt zilvergrijs */
export const houtstand = (b, oud, r = .96, g = .92, bl = .87) => { const t = oud > 1 ? .75 : oud * .4; b.kleur(meng(r, .8, t), meng(g, .83, t), meng(bl, .85, t)); };
/* een stut: een verse paal schuin tegen het bouwwerk, met de voet tegen een ingeslagen piket en een platte steen. a = kop, c = voet op de grond */
export function stut(b, a, c, F, r = .055) {
  b.kleur(1.16, 1.04, .84); b.paal(c, a, r, r * .82, { m: F ? 8 : 4, krom: .012 }); const d = een([c[0] - a[0], 0, c[2] - a[2]]); if (!F) return;
  b.paal(plus(plus(c, d, .1), [0, -.12, 0]), plus(plus(c, d, .06), [0, .24, 0]), .034, .03, { m: 6, n: 3 }); b.kleur(.9, .87, .82); b.steen(plus(c, d, -.03), .34, .1, .26, { ry: Math.atan2(d[0], d[2]), rond: 1, hak: 2 });
  b.kleur(1); b.winding(plus(a, min(c, a), .05), min(c, a), r * 1.25, { n: 3, ring: 7, m: 3 });
}
/* een aangelaste paal: naast een verrotte voet staat een kort vers stuk, met drie windingen vast */
export function las(b, voet, l, naast, F, r = .05) { const a = plus(voet, naast), t = [0, 1, 0]; b.kleur(1.18, 1.05, .84); b.paal(plus(a, [0, -.25, 0]), plus(a, [0, l, 0]), r, r * .9, { m: F ? 8 : 4, krom: .006 }); if (!F) return; b.kleur(1.05, 1, .9); const m = plus(voet, naast, .5); for (const u of [.3, .6, .88]) b.winding(plus(m, [0, l * u, 0]), t, lengte(naast) * .5 + r * 1.15, { n: 3, ring: 8, m: 3 }); }
/* een kei half in de grond, afgesleten, soms met mos */
export function kei(b, p, l, mos = 0) { const t = .74 + b.r() * .28; b.kleur(t * meng(1, .74, mos), t * meng(.98, .9, mos), t * meng(.93, .56, mos)); b.steen(p, l, l * (.6 + b.r() * .3), l * (.65 + b.r() * .25), { ry: b.r() * 6, rz: b.wr(.4), rx: b.wr(.4), hak: 3, ruw: .2, rond: 1 }); }
