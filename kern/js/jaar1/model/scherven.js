/* Vondst: een kapotte amfoor in de omgewoelde grond. Grote stukken waarin je de pot nog herkent (hals met oren, buik, voet), kleinere scherven ertussen,
   en één scherf met geschilderde banden. Elke scherf is een echt stuk uit de vorm van de pot, met een dikte en een gebroken rand. */
import { Bouw, V, meng, ruis3 } from './bouw.js';
import { pot, profiel, interp, boog, KLEI } from './waren.js';
const { plus } = V, TAU = 6.28318;
const draai = (p, [a, b, c]) => { let [x, y, z] = p; [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]; [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; return [x * Math.cos(b) + z * Math.sin(b), y, -x * Math.sin(b) + z * Math.cos(b)]; };
/* stuk uit een pot: midden (a, y), halve breedte (da, dy) op de wand, met een hoekige breuklijn */
export function scherf(b, c, soort, h, { a = 0, y = .5, da = .6, dy = .15, rot = [0, 0, 0], klei = 0, band = 0, F = true, punten = 7 } = {}) {
  const S = profiel(soort), z = b.r() * 40, m = F ? punten * 3 : punten, H = Array.from({ length: punten }, (_, i) => [(i + .7 * b.r()) / punten * TAU, .72 + .4 * b.r()]), rand = t => { t = (t % TAU + TAU) % TAU; let i = H.findIndex(q => q[0] > t); if (i < 0) i = 0; const p = H[(i + punten - 1) % punten], q = H[i], P = [Math.cos(p[0]) * p[1], Math.sin(p[0]) * p[1]], Q = [Math.cos(q[0]) * q[1], Math.sin(q[0]) * q[1]], d = [Math.cos(t), Math.sin(t)], e = [Q[0] - P[0], Q[1] - P[1]], n = d[0] * e[1] - d[1] * e[0]; return Math.abs(n) < 1e-5 ? p[1] : Math.min(1.15, Math.max(.4, (P[0] * e[1] - P[1] * e[0]) / n)); };
  const mid = [interp(S, y) * h, y * h, 0], d = .017 + .004 * h, wand = (u, w, diep) => { const A = u * da, Y = Math.max(0, Math.min(1, y + w * dy)), R = interp(S, Y) * h - diep, p = [Math.cos(A) * R - mid[0], (Y - y) * h, Math.sin(A) * R]; return plus(c, draai(p, rot)); }, kl = KLEI[klei].map(q => q * (.9 + .2 * b.r())), n = F ? 4 : 1;
  for (const k of [0, 1]) { b.kleur(...(k ? kl.map((q, i) => q * [.86, .82, .8][i]) : kl)); b.net(m, n, (u, v) => { const t = u * TAU, R = rand(t) * v; return wand(Math.cos(t) * R, Math.sin(t) * R, k * d); }, 'pot', { uv: (u, v) => { const t = u * TAU, R = rand(t) * v; return [Math.cos(t) * R * da * mid[0] + z, Math.sin(t) * R * dy * h + z * .7]; }, om: !!k, k: (u, v) => { const w = y + Math.sin(u * TAU) * rand(u * TAU) * v * dy; return k ? 1 - .1 * Math.sin(w * h * 260) : band && Math.abs((w - y) / dy * 3.2 % 1) < .34 ? .42 : 1; } }); }
  b.kleur(kl[0] * .82, kl[1] * .6, kl[2] * .52); b.net(m, 1, (u, v) => { const t = u * TAU, R = rand(t); return wand(Math.cos(t) * R, Math.sin(t) * R, v * d); }, 'leem', { uv: (u, v) => [u * 2, v * d], om: false });   // de breuk: ruwer en roder dan de buitenkant
}
/* een groot stuk van een pot, met gebroken randen: rondom van hoek a0(y) tot a1(y), en van hoogte onder(a) tot boven(a), beide als deel van de pot. plaats = een punt van de pot in de grond zetten */
function stukpot(b, W, soort, h, { a0 = () => 0, a1 = () => TAU, onder = () => 0, boven = () => 1, klei = 0, F = true, m = 40, n = 14, verf = null, roet = 1 } = {}) {
  const S = profiel(soort), d = (.017 + .004 * h) / h, kl = KLEI[klei]; if (!F) { m = 12; n = 5; }
  const P = (u, v, diep) => { const am = meng(a0(.5), a1(.5), u), y = meng(onder(am), boven(am), v), a = meng(a0(y), a1(y), u); return [W(Math.max(.002, interp(S, Math.min(.985, y)) - diep), y + (y < .06 ? diep : 0), a), y, a]; };
  for (const k of [0, 1]) { b.kleur(...kl.map((q, i) => q * (k ? [.84, .8, .78][i] : 1) * (k ? 1 : roet))); b.net(m, n, (u, v) => P(u, v, k * d)[0], 'pot', { uv: (u, v) => { const [, y, a] = P(u, v, 0); return [a * .3 * h, y * h]; }, om: !k, k: (u, v) => { const [, y, a] = P(u, v, 0); return k ? 1 - .1 * Math.sin(y * h * 260) : verf?.(y, a) ? .42 : 1; } }); }
  b.kleur(kl[0] * .82, kl[1] * .6, kl[2] * .52); const rond = Math.abs(a1(.5) - a0(.5) - TAU) < .01; for (const [f, N] of [[(t, w) => P(t, 1, w * d)[0], m], ...(onder(0) > .02 ? [[(t, w) => P(t, 0, w * d)[0], m]] : []), ...(rond ? [] : [[(t, w) => P(0, t, w * d)[0], n], [(t, w) => P(1, t, w * d)[0], n]])]) for (const om of [false, true]) b.net(N, 1, f, 'leem', { uv: (u, v) => [u * 2, v * .05], om });
}
/* vier vondsten: 0 = amfoor, 1 = beroete kookpot, 2 = grote voorraadpot met zijn voet nog in de grond, 3 = beschilderde kan met een gat erin */
export const SCHERFSOORT = 4;
function anders(b, G, F, soort, z) {
  const zet = (c, rot, h, mid) => (R, y, a) => plus(c, draai([Math.cos(a) * R * h, (y - mid) * h, Math.sin(a) * R * h], rot)), breuk = (a, k, s = 0) => k * (ruis3(Math.cos(a) * 1.7 + z + s, Math.sin(a) * 1.7, s) + .5 * ruis3(Math.cos(a) * 5, Math.sin(a) * 5 + z, s)), kras = (y, k, s) => k * (ruis3(y * 5 + s, z, s) + .5 * ruis3(y * 14, z, s));
  if (soort === 1) { const h = .44, K = { klei: 2, F, roet: .42 };
    /* de onderste helft staat nog als een kom in de aarde; een stuk rand met een oor ligt ernaast */
    stukpot(b, zet(G(-.12, .02, .1), [.24, .4, .2], h, .28), 'kook', h, { ...K, boven: a => .5 + breuk(a, .2) });
    { const W = zet(G(.42, .26, .15), [.5, 2.2, 1.0], h, .72), M = 1.0; stukpot(b, W, 'kook', h, { ...K, a0: y => -1.05 + kras(y, .3, 3), a1: y => 1.05 + kras(y, .3, 5), onder: a => .47 + breuk(a, .12, 4), m: 26 }); b.kleur(...KLEI[2].map(q => q * .42)); b.buis(boog([[.46, .94], [.6, .93], [.66, .8], [.56, .66]]).map(([R, y]) => W(R, y, 0)), h * .032, { m: F ? 7 : 4, laag: 'pot', plat: .7 }); }
    scherf(b, G(-.5, -.3, .07), 'kook', h, { y: .45, da: .7, dy: .2, rot: [.3, 1.2, -1.3], klei: 2, F }); scherf(b, G(.26, -.36, .05), 'kook', h, { y: .5, da: .55, dy: .16, rot: [-.2, 3, 1.4], klei: 2, F });
    /* houtskool van het vuur waar hij in stond */
    if (F) for (let i = 0; i < 26; i++) { const a = b.r() * TAU, q = .15 + .5 * b.r(), s = .02 + b.r() * .035; b.kleur(.16, .15, .15); b.steen(G(Math.cos(a) * q, Math.sin(a) * q * .8, .1 * (1 - q)), s * 2, s, s, { ry: a * 3, hak: 3, fijn: 0 }); } return 2; }
  if (soort === 2) { const h = .95, K = { klei: 1, F };
    stukpot(b, zet(G(-.08, .0, -.1), [.06, .8, .1], h, 0), 'voorraad', h, { ...K, boven: a => .36 + .1 * Math.cos(a - 1) + breuk(a, .17), m: 52 });
    { const W = zet(G(.56, .16, -.1), [.2, .7, 1.45], h, .82); stukpot(b, W, 'voorraad', h, { ...K, a0: y => -.95 + kras(y, .25, 3), a1: y => .9 + kras(y, .25, 5), onder: a => .6 + breuk(a, .12, 4), m: 26 }); }
    scherf(b, G(-.62, .3, .09), 'voorraad', h, { y: .5, da: .5, dy: .16, rot: [.1, .4, 1.4], klei: 1, F, punten: 8 }); scherf(b, G(-.5, -.38, .07), 'voorraad', h, { y: .55, da: .42, dy: .13, rot: [.2, 2.4, -1.45], klei: 1, F }); scherf(b, G(.3, -.5, .06), 'voorraad', h, { y: .4, da: .36, dy: .15, rot: [-.1, 4, 1.5], klei: 1, F });
    /* binnenin: aarde, en een scherf die erin viel */ b.kleur(.8, .75, .7); b.net(F ? 24 : 8, F ? 6 : 2, (u, v) => { const a = -u * TAU, R = .33 * h * (1 - v); return G(-.08 + Math.cos(a) * R, Math.sin(a) * R, .13 + .05 * v + .02 * ruis3(Math.cos(a) * 3 * (1 - v), z, Math.sin(a) * 3 * (1 - v))); }, 'leem', { uv: (u, v) => [Math.cos(u * TAU) * .3 * (1 - v), Math.sin(u * TAU) * .3 * (1 - v)] }); scherf(b, G(-.1, .04, .2), 'voorraad', h, { y: .6, da: .24, dy: .09, rot: [.3, 1, 1.2], klei: 1, F }); return 1; }
  const h = .5, verf = y => y > .5 && y < .545 || y > .6 && y < .625, golf = (y, a) => verf(y) || Math.abs(y - .4 - .045 * Math.sin(a * 7)) < .016, W = zet(G(-.05, .02, .13), [.05, .55, 1.42], h, .4);
  /* de kan ligt op zijn zij; aan de bovenkant is een stuk uit de buik geslagen. Je kijkt erin */
  stukpot(b, W, 'kan', h, { klei: 4, F, verf: golf, a0: y => .75 * Math.sqrt(Math.max(0, 1 - ((y - .36) / .27) ** 2)) + kras(y, .22, 3) * (y > .1 && y < .62 ? 1 : 0), a1: y => TAU - .75 * Math.sqrt(Math.max(0, 1 - ((y - .36) / .27) ** 2)) + kras(y, .22, 5) * (y > .1 && y < .62 ? 1 : 0), m: 60, n: 34 });
  b.kleur(...KLEI[4]); b.buis(boog([[.17, .95], [.34, .98], [.42, .8]]).map(([R, y]) => W(R, y, 1.9)), h * .034, { m: F ? 7 : 4, laag: 'pot', plat: .7 }); 
  scherf(b, G(.36, .3, .07), 'kan', h, { y: .4, da: .6, dy: .15, rot: [-.2, 1.2, 1.35], klei: 4, band: 1, F, punten: 6 }); scherf(b, G(-.45, .28, .06), 'kan', h, { y: .36, da: .42, dy: .13, rot: [.2, 2.7, 1.3], klei: 4, band: 1, F }); scherf(b, G(.3, -.34, .05), 'kan', h, { y: .5, da: .3, dy: .1, rot: [.1, 4.4, -1.4], klei: 4, F }); return 4;
}
export function maakScherven({ grond, zaad, fijn = 1, soort = 0 }) {
  const b = new Bouw(grond, zaad, fijn), r = b.r, F = fijn >= 1, wr = q => b.wr(q), G = (x, z, d = 0) => [x, grond(x, z) + d, z]; b.stuk(() => true); const h = .74;
  /* omgewoelde aarde: een lage hoop die in de grond overgaat */
  b.kleur(1.05, 1, .95); b.net(F ? 48 : 14, F ? 13 : 4, (u, v, i) => { const a = -(i % (F ? 48 : 14)) / (F ? 48 : 14) * TAU, q = v * (1 + .3 * ruis3(Math.cos(a) * 1.8, Math.sin(a) * 1.8, zaad)), x = Math.cos(a) * q * .95, z = Math.sin(a) * q * .74; return G(x, z, .19 * (1 - v) ** 1.35 * (.7 + .5 * ruis3(x * 2.2, z * 2.2, zaad)) + (.04 * ruis3(x * 7, z * 7, zaad) + .02 * ruis3(x * 17, z * 17, 2)) * Math.min(1, (1 - v) * 1.6) - .025 * v * v); }, 'aarde', { om: true, uv: (u, v) => [Math.cos(u * TAU) * v * .9, Math.sin(u * TAU) * v * .7], k: (u, v) => 1 - .1 * ruis3(u * 20, v * 6, 3) });
  if (F) for (let i = 0; i < 80; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 1.18, s = .014 + r() * r() * .045, t = .85 + r() * .4, c = G(Math.cos(a) * q, Math.sin(a) * q * .76, .11 * Math.max(0, 1 - q) ** 1.35 - s * .25); b.kleur(t, t * .96, t * .9); if (i % 8) b.draai(c, [[.001, -s * .3], [s, s * .2], [s * .8, s * .8], [.001, s]], { laag: 'aarde', m: 6, ruw: .5 }); else { b.kleur(1.12, 1.02, .86); b.steen(plus(c, [0, s * .3, 0]), s * 2.2, s * 1.1, s * 1.6, { ry: a, hak: 3, ruw: .1 }); } }
  let klein = 0; soort %= SCHERFSOORT; if (soort) klein = anders(b, G, F, soort, zaad % 40); else {
  /* hals met rand en twee oren, op zijn zij: hieraan herken je de kruik */
  { const rot = [.12, .5, 1.3], c = G(-.34, .04, .2), S = [[.15, 1], [.152, .975], [.115, .95], [.104, .9], [.106, .84], [.15, .79], [.23, .735]], W = (R, y, a) => plus(c, draai([Math.cos(a) * R * h, (y - .84) * h, Math.sin(a) * R * h], rot)), m = F ? 22 : 8, eind = a => .045 * ruis3(Math.cos(a) * 2.6, Math.sin(a) * 2.6, zaad + 3);
    for (const k of [0, 1]) { b.kleur(...KLEI[0].map(q => q * (k ? .7 : 1))); b.net(m, 6, (u, v, i, j) => { const a = (i % m) / m * TAU, e = j === 6 ? eind(a) : 0; return W(S[j][0] - k * .022 + e * .8, S[j][1] - e, a); }, 'pot', { uv: (u, v) => [u * TAU * .15, v * .3], om: !!k }); } b.kleur(...KLEI[0]); b.net(m, 1, (u, v) => { const a = u * TAU; return W(.15 - .022 * v, 1, a); }, 'pot', { uv: (u, v) => [u, v * .02], om: true }); b.kleur(.95, .62, .5); b.net(m, 1, (u, v) => { const a = u * TAU, e = eind(a); return W(.23 - v * .022 + e * .8, .735 - e, a); }, 'leem', { uv: (u, v) => [u, v * .02] });
    b.kleur(...KLEI[0].map(q => q * .95)); for (const a of [.4, .4 + Math.PI]) b.buis(boog([[.105, .93], [.2, .965], [.28, .93], [.31, .84], a < 1 ? [.3, .77] : [.31, .81]]).map(([R, y]) => W(R, y, a)), h * .032, { m: F ? 7 : 4, laag: 'pot', plat: .7 }); }
  /* halve buik, bol naar boven: groot genoeg om er de hele pot in te zien */
  scherf(b, G(.22, -.08, .15), 'amfoor', h, { y: .42, da: 1.05, dy: .27, rot: [.18, .5, 1.36], klei: 0, F, punten: 8 });
  /* binnenkant naar boven, met de ringen van het draaien */
  scherf(b, G(.1, .38, .055), 'amfoor', h, { y: .55, da: .62, dy: .14, rot: [.1, 2.2, -1.5], klei: 0, F });
  /* voetje van een kruik, rechtop in de aarde */
  { const c = G(.58, .26, .02); b.kleur(...KLEI[1]); const m = F ? 24 : 7; b.net(m, 4, (u, v, i, j) => { const a = -(i % m) / m * TAU, e = .035 * ruis3(Math.cos(a) * 2, Math.sin(a) * 2, 7) + .03, q = [[.001, .012], [.066, 0], [.082, .03], [.1, .055 + e * .6], [.112, .075 + e]][j]; return plus(c, [Math.cos(a) * q[0], q[1], Math.sin(a) * q[0]]); }, 'pot', { uv: (u, v) => [u * .6, v * .12] }); b.kleur(...KLEI[1].map(q => q * .72)); b.net(m, 2, (u, v, i, j) => { const a = -(i % m) / m * TAU, e = .035 * ruis3(Math.cos(a) * 2, Math.sin(a) * 2, 7) + .03, q = [[.112, .075 + e], [.099, .074 + e], [.001, .022]][j]; return plus(c, [Math.cos(a) * q[0], q[1], Math.sin(a) * q[0]]); }, 'pot', { uv: (u, v) => [u * .6, v * .12], }); }
  /* de mooiste: een geschilderde scherf, schuin tegen de aarde zodat je hem ziet liggen */
  scherf(b, G(-.1, -.36, .085), 'kan', .62, { y: .4, da: .62, dy: .17, rot: [-.35, 1.9, 1.05], klei: 4, band: 1, F, punten: 6 });
  }
  /* kleine scherven, half in de grond */
  for (let i = 0; i < (F ? 17 : 6); i++) { const a = i * 2.4 + wr(.8), q = .28 + .66 * Math.sqrt((i + .5) / 17), s = .5 + r() * .9; scherf(b, G(Math.cos(a) * q, Math.sin(a) * q * .8, .035 * (1 - q) + .012), soort === 1 || i % 4 === 3 ? 'kook' : soort === 3 ? 'kan' : 'amfoor', soort === 3 ? .6 : h, { y: .4 + r() * .2, da: .16 * s, dy: .065 * s, rot: [wr(.5), r() * 6, (r() < .5 ? 1 : -1) * 1.5 + wr(.6)], klei: i % 4 === 3 ? 2 : i % 5 === 1 ? 4 : klein, band: soort === 3 && i % 3 === 0 ? 1 : 0, F, punten: 4 + i % 3 }); }
  const o = b.maak(), L = o.geo.attributes.aL; for (let i = 0; i < L.count; i++) L.setY(i, .55 + .45 * L.getY(i)); return o;   // de rand van de aarde loopt in de grond: die mag niet zwart worden
}
/* de kruik onder de dakrand die het regenwater opvangt: een voorraadpot met wijde mond, stevig tussen stenen gezet, en een kan ernaast om te scheppen */
export function maakKruik({ grond, zaad, fijn = 1 }) {
  const b = new Bouw(grond, zaad, fijn), F = fijn >= 1, wr = q => b.wr(q), G = (x, z, d = 0) => [x, grond(x, z) + d, z]; b.stuk(() => true); const h = .78;
  pot(b, G(0, 0, -.06), 'voorraad', h, { klei: 1, F, verf: 0 }); const y = grond(0, 0) - .06 + h * .93, R = .235 * h; b.kleur(.42, .5, .55); b.net(F ? 16 : 7, 1, (u, v) => { const a = -u * TAU; return [Math.cos(a) * R * (1 - v), y, Math.sin(a) * R * (1 - v)]; }, 'pot', { uv: (u, v) => [Math.cos(u * TAU) * .02, Math.sin(u * TAU) * .02] });
  b.kleur(.95, .93, .9); for (let i = 0; i < 6; i++) { const a = i * 1.05 + wr(.3), s = .1 + b.r() * .08; b.steen(G(Math.cos(a) * .27, Math.sin(a) * .27, .025), s * 1.5, s, s * 1.2, { ry: a, hak: 2 }); }
  pot(b, G(.52, .2, -.02), 'kan', .34, { klei: 4, F, verf: 2 }); schep(b, G(-.42, .36, .012), F); return b.maak();
}
function schep(b, c, F) { b.kleur(1, .93, .84); b.draai(c, [[.001, 0], [.05, .005], [.07, .04], [.064, .042], [.045, .014], [.001, .012]], { laag: 'hout', m: F ? 10 : 6 }); b.paal(plus(c, [.06, .036, 0]), plus(c, [.27, .06, .05]), .012, .01, { m: 5, n: 2 }); }
