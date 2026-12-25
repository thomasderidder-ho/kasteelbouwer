/* Kamp: wie bij elkaar zit of staat, doet dat nooit op dezelfde manier. Iedereen meldt hier hoe hij erbij zit; wie van houding wisselt, kijkt eerst wat de mensen rond hem doen en kiest iets anders.
   De keuze volgt uit wie iemand is (oud, kind, man of vrouw), wat hij vasthoudt en of er een rand naast hem is; het ogenblik van wisselen uit zijn eigen maat. Zo zijn twee buren nooit elkaars kopie of in de pas.
   Kost: enkel bij een wissel wordt naar de buren gekeken. */
import { hash, zacht } from './handen.js';
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const LIJST = new Map();
/* groep: houdingen die op afstand op elkaar lijken tellen half als dezelfde */
export function kiesEigen(soort, id, x, z, t, keuzes, duur, groep = k => k) { let L = LIJST.get(soort); if (!L) LIJST.set(soort, L = new Map()); let q = L.get(id); const vers = !q || Math.abs(t - q.t) > 2 || !keuzes.includes(q.nr);
  if (!q) L.set(id, q = { nr: -1, n: 0, tot: 0 }); q.x = x; q.z = z; q.t = t;
  if (vers || t > q.tot) { let best = null; for (const k of keuzes) { let s = hash(id, k * 7 + 3, q.n) + (k === q.nr ? .9 : 0); for (const [j, o] of L) if (j !== id && Math.abs(o.t - t) < 9 && Math.hypot(o.x - x, o.z - z) < 4.5) s += (o.nr === k ? 4 : groep(o.nr) === groep(k) ? 1.2 : 0) / (.35 + .5 * Math.hypot(o.x - x, o.z - z) ** 3); /* wie vlak naast je zit telt veel zwaarder dan wie verder zit: anders raken in een volle kring alle houdingen op */ if (!best || s < best[0]) best = [s, k]; } q.nr = best[1]; q.n++; q.tot = t + duur * (.55 + .9 * hash(id, q.n, 77)) * (vers ? .3 + .7 * hash(id, 5) : 1); }
  return q.nr; }

/* Zitten op een bank, een doft of een kist. buig = rug, zij en draai = waar het bovenlijf heen gaat (naar buiten, + = weg van de buur), v = voeten [voor, opzij] voor het buitenste en het binnenste been, kop = [neer, opzij] */
export const BANK = [
  { n: 'handen op de knieën', buig: .16, v: [[.02, .02], [.02, .02]], kop: [.02, 0] },
  { n: 'ellebogen op de knieën', buig: .66, v: [[.0, .07], [.05, .06]], kop: [-.38, .1] },
  { n: 'hand aan de rand', buig: .08, zij: .10, draai: .16, v: [[.04, .05], [-.04, .0]], kop: [-.04, .35] },
  { n: 'armen over elkaar', buig: .20, v: [[.15, .0], [.17, .0]], kop: [.16, -.12] },
  { n: 'kin in de hand', buig: .52, zij: -.05, v: [[.0, .06], [.08, .03]], kop: [-.10, .22] },
  { n: 'leunt op de handen achter zich', buig: -.16, v: [[.24, .05], [.12, .03]], kop: [-.10, -.18] },
  { n: 'half omgedraaid', buig: .10, zij: .06, draai: .62, v: [[-.02, .09], [.05, -.02]], kop: [0, .55] },
  { n: 'bundel op schoot', buig: .24, v: [[.03, -.02], [.0, -.01]], kop: [.20, 0] },
  { n: 'handen in de schoot', buig: .30, zij: -.06, v: [[-.08, -.02], [-.06, -.02]], kop: [.30, -.2] }];
const VOOR = f => f.kind ? [0, 2, 5, 6, 8] : f.leeftijd > 50 ? [0, 1, 3, 7, 8, 4] : f.vrouw ? [0, 2, 3, 4, 6, 7, 8] : [0, 1, 2, 3, 4, 5, 6];
export const bankHouding = (f, G, t, last) => BANK[kiesEigen('bank', f.id, G.x, G.z, t, last ? [7] : VOOR(f), f.kind ? 9 : 17, k => k === 1 || k === 4 ? 14 : k === 0 || k === 8 ? 8 : k)];
export function bankRomp(h, B, f, t, z, w) { const mix = (a, b) => a + (b - a) * w, m = hash(f.id, 61), a = Math.sin(t * (1.15 + .5 * m) + f.id * 2.1); /* ademen op zijn eigen maat */ h.buig = mix(h.buig, B.buig + (m - .5) * .12 + .014 * a + .03 * Math.sin(t * (.19 + .1 * m) + f.id)); h.zij = mix(h.zij, z * (B.zij || 0) + .035 * Math.sin(t * (.13 + .08 * m) + f.id * 3)); h.draai = mix(h.draai || 0, -z * (B.draai || 0)); h.hoofdK = mix(h.hoofdK, B.kop[0] + .05 * Math.sin(t * .31 + f.id)); h.hoofdD = mix(h.hoofdD, -z * B.kop[1] + .22 * Math.sin(t * (.17 + .09 * m) + f.id * 4)); }
/* handen: zelfde vorm als in handen.js. KNIE = [heup, knie] per been in de ruimte van de mens, y = hoogte van het bekken, z = buitenkant (1 rechts) */
export function bankHanden(B, f, t, z, w, KNIE, RU, y, bij) { const nr = BANK.indexOf(B), bu = z > 0 ? 1 : 0, bi = 1 - bu, mm = (a, b, u) => a + (b - a) * u, tik = .012 * Math.sin(t * 1.7 + f.id * 3), dik = f.vrouw && f.rokLang > .6 ? .10 : .085, D = (k, c, fd, pd, g = .3, pool, m = null) => bij(k, { w, m, c, fd, pd, g, pool: pool || [-.4, -.75, (k ? 1 : -1) * .6] }),
    dij = (k, u, g = .22) => { const s = k ? 1 : -1, [P, K] = KNIE[k]; D(k, [mm(P[0], K[0], u), mm(P[1], K[1], u) + dik, mm(P[2], K[2], u) - s * .015], [.85, -.2, -s * (.25 + .25 * hash(f.id, k, 8))], [0, -1, 0], g); }, knie = (KNIE[0][1][0] + KNIE[1][1][0]) / 2, kh = (KNIE[0][1][1] + KNIE[1][1][1]) / 2;
  if (nr === 0) { dij(0, .82 + .1 * hash(f.id, 1)); dij(1, .66 + .2 * hash(f.id, 2)); }
  else if (nr === 1) for (const k of [0, 1]) { const s = k ? 1 : -1; D(k, [knie + .13 + .02 * k, kh + .05 + .025 * k + tik, s * .022], [.5, -.5, -s * .75], [-.4, -.1, -s], .55, [-.2, -1, s * .55]); }
  else if (nr === 2) { D(bu, [.10, y + .16, z * .37], [.85, -.1, z * .35], [0, -1, 0], .55, [-.6, -.5, z * .6]); dij(bi, .7); }
  else if (nr === 3) for (const k of [0, 1]) { const s = k ? 1 : -1; D(k, [.165 + .025 * (k === bu ? 1 : 0), .19 + .035 * (k === bu ? 1 : -1), -s * .085], [-.2, .1, -s], [-1, 0, 0], .35, [.3, -.8, s * .7], RU.r); }
  else if (nr === 4) { D(bu, [.088, .014, z * .02], [.12, .8, -z * .5], [-.7, .4, -z * .2], .55, [.35, -1, z * .3], RU.h); const [P, K] = KNIE[bu]; D(bi, [mm(P[0], K[0], .75), mm(P[1], K[1], .75) + dik + .02, mm(P[2], K[2], .75)], [.3, -.05, z], [0, -1, 0], .3); }
  else if (nr === 5) for (const k of [0, 1]) { const s = k ? 1 : -1; D(k, [-.20, y - .05, s * .25], [-.6, -.1, s * .6], [0, -1, 0], .06, [-.9, -.35, s * .4]); }
  else if (nr === 6) { D(bu, [-.16, y - .03, z * .27], [-.4, -.1, z], [0, -1, 0], .12, [-.8, -.4, z * .6]); dij(bi, .55); }
  else if (nr === 7) for (const k of [0, 1]) { const s = k ? 1 : -1; D(k, [knie * .55 + .10, y + .20 + .03 * k, s * .10], [.5, .1, -s * .9], [-.8, -.2, -s * .3], .4, [-.4, -.7, s * .8]); }
  else for (const k of [0, 1]) { const s = k ? 1 : -1; D(k, [knie * .55 + .03 * k, y + .115 + .03 * k + tik * .4, s * .03], [.55, -.15, -s * .9], [-.1, -1, 0], .45); } }
/* Staan: niemand staat op twee gelijke benen. w = hoeveel gewicht op het standbeen, voet = [vooruit, naar buiten, tenen naar buiten] voor het standbeen en het vrije been. Een wissel komt om de 6 tot 20 tellen, vaak naar het andere been */
const STA = [[.85, [0, -.02, .10], [.07, .05, .45]], [.12, [0, .055, .22], [.02, .055, .26]], [.8, [.03, -.02, .08], [-.12, .03, .5]], [.92, [-.02, -.02, .12], [.16, .03, .32]], [.4, [0, -.015, .2], [.03, -.01, .16]], [.7, [0, .03, .2], [.04, .11, .5]]];
export function kiesStand(f, n, vorig, L) { const h = hash(f.id, n, 51), kan = f.leeftijd > 60 ? [1, 4, 0] : f.vrouw ? [0, 4, 0, 2, 3] : [0, 1, 2, 3, 5]; let nr = kan[Math.floor(h * kan.length)]; if (vorig && nr === vorig.nr) nr = kan[(Math.floor(h * kan.length) + 1) % kan.length]; const [w, a, b] = STA[nr], kant = vorig ? hash(f.id, n, 52) < .75 ? 1 - vorig.kant : vorig.kant : hash(f.id, 53) < .5 ? 1 : 0, m = L * (.8 + .4 * hash(f.id, n, 54)) * (f.vrouw && f.rokLang > .6 ? .8 : 1), z = v => [v[0] * m, v[1] * m, v[2] * (.75 + .5 * hash(f.id, 55))]; return { nr, kant, w: w * (.85 + .2 * hash(f.id, n, 56)), voet: kant ? [z(b), z(a)] : [z(a), z(b)], duur: (f.kind ? 3 : 6) + (f.kind ? 6 : 14) * hash(f.id, n, 57) }; }
/* luisteren met iets in de handen of niet: vijf manieren, buren kiezen anders. Zelfde vorm als in handen.js; null = de hand hangt */
export function luisterHand(nr, k, id, RU, t, vr = false) { const s = k ? 1 : -1, v = id & 1, een = k === v; switch (nr) {
  /* losjes in elkaar: de ene hand ligt op de rok, de andere eroverheen */
  case 0: { const adem = .006 * Math.sin(t * 1.6); return een ? { m: RU.r, c: [.222, -.045 + adem, s * .022], fd: [.10, -.52, -s], pd: [-1, -.05, 0], g: .30, v: [.05, 0, .03, .06, .10], pool: [-.55, -.6, s * .7] } : { m: RU.r, c: [.190, -.062 + adem, s * .030], fd: [.10, -.58, -s], pd: [-1, 0, 0], g: .18, v: [0, 0, .02, .05, .08], pool: [-.55, -.6, s * .7] }; }
  case 1: return een ? { m: RU.b, c: [vr ? .035 : .045, vr ? .125 : .105, s * (vr ? .136 : .168)], fd: [.78, -.50, -s * .22], pd: [-.1, -.1, -s], pool: [-.55, .05, s], g: .16, v: [.05, 0, .03, .06, .10] } : null;
  case 2: return { m: RU.r, c: [.15 + .03 * (k === v ? 1 : 0), .20 + .03 * (k === v ? 1 : -1), -s * .115], fd: [-.45, .12, -s], pd: [-1, 0, -s * .2], pool: [-.10, -.75, s * .8], g: .35 } /* de ellebogen hangen naast de ribben, de onderarmen liggen tegen het lijf */;
  case 3: return een ? { m: RU.h, c: [.09, .012, s * .014], fd: [.12, .75, -s * .6], pd: [-.7, .45, -s * .2], pool: [.12, -1, s * .25], g: .5 } : { m: RU.r, c: [.15, .225, -s * .02], fd: [.05, .05, -s], pd: [.3, 1, 0], pool: [-.15, -.6, s], g: .4 };
  case 9: return null; /* gewoon laten hangen: het vaakst, en het best beoordeeld */
  /* op de rug: de ene hand houdt de andere vast */
  default: return een ? { m: RU.r, c: [-.200, .005, s * .005], fd: [-.05, -.30, -s], pd: [1, 0, 0], pool: [-.5, -.4, s], g: .5 } : { m: RU.r, c: [-.165, -.035, s * .035], fd: [-.02, -.80, -s * .7], pd: [-1, 0, 0], pool: [-.5, -.4, s], g: .3 }; } }
/* de deining: het bekken gaat met de bank mee, het bovenlijf komt later en veert terug, het hoofd blijft zo goed als recht. Iedereen heeft een eigen gewicht, dus een eigen maat. hel = [voor, rechts] */
export function maakDeining(id) { const W = 2.8 + 2.6 * hash(id, 71), G = .9 + .7 * hash(id, 72), o = [0, 0], s = [0, 0]; return (hel, dt) => { for (let n = 0, h = Math.min(dt, .1) / 3; n < 3; n++) for (const i of [0, 1]) { s[i] += (((hel?.[i] || 0) - o[i]) * W * W - s[i] * W * .75) * h; o[i] += s[i] * h; } return [o[0] * G, o[1] * G]; }; }
/* waarheen iemand kijkt als er niets te doen valt: een plek, een buur of voor zich uit; elk op zijn eigen maat */
export function dwaalblik(id, t, doelen) { const T = 2.6 + 3.4 * hash(id, 81), n = Math.floor((t + id * 3.7) / T), h = hash(id, n, 82); if (h > .8) return null; return doelen.length ? doelen[Math.floor(hash(id, n, 83) * doelen.length)] : null; }
