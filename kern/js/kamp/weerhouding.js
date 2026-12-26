/* Kamp: hoe een lijf op het weer reageert (Thomas 26-12: "mensen gedragen zich anders naargelang koud, warm, regen, storm"). Enkel het uitzicht: wie waar schuilt, staat in ronde/js/samen.js.
   KOU    ineengedoken, de armen dicht bij het lijf; wie stilstaat, wrijft in zijn handen of slaat zijn armen over elkaar. Vlak bij het vuur ontspant hij.
   REGEN  het hoofd naar beneden, de rug wat gebogen; de een houdt een hand boven zijn ogen, de ander zijn armen tegen zich aan.
   HITTE  los en traag; nu en dan veegt iemand het zweet van zijn voorhoofd.
   WIND   het lijf leunt tegen de wind in, met de onderarm voor het gezicht als hij recht op kop staat; met de wind in de rug hangt hij licht achterover.
   weer = { kou, nat, heet (0 tot 1), wind: [op kop, van opzij] in de kijkrichting (-1 tot 1) }. Wie iets draagt of werkt, houdt zijn handen daar; enkel zijn rug en hoofd doen mee. */
import { hash, zacht } from './handen.js';
import { luisterHand } from './eigen.js';
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glad = (a, b, v) => zacht(klem((v - a) / (b - a))), frac = v => v - Math.floor(v);

export function weerRomp(h, p, W) {
  const { kou = 0, nat = 0, heet = 0, wind } = W, k = p.zit ? 1 - .65 * p.zit : 1, ga = 1 - (p.staat ?? 1), rug = Math.max(kou * .7, nat);
  h.buig += (.11 * rug + .03 * heet) * k; h.hoofdK += (.06 * kou + .2 * nat + .05 * heet) * k;
  if (p.vrij && !p.zit) { const s = .75 * Math.max(kou, nat * .8); /* de armen dicht bij het lijf, kleiner zwaaien */ for (const z of ['L', 'R']) { h['sch' + z] *= 1 - .45 * s; h['el' + z] += .55 * s * ga; h['spreid' + z] -= .05 * s; } }
  if (wind && !p.zit) { const [op, zij] = wind; h.buig += op > 0 ? .3 * op : .1 * op; h.hoofdK += .16 * Math.max(0, op); h.zij += .16 * zij; h.zak = (h.zak || 0) + .035 * Math.hypot(op, zij); }
}
/* doelen voor de handen, zoals in handen.js: [hand, doel] */
export function weerHanden(p, W) {
  if (!p.vrij || p.bezig || p.zit > .5 || p.praat > .25) return null; const { f, t, RU, vast } = p, { kou = 0, nat = 0, heet = 0, wind } = W, uit = [], zk = p.zk, st = p.staat ?? 1;
  const D = (k, w, d) => { if (w > .02 && d && !vast[k]) uit.push([k, { w, ...d }]); }, oog = (k, y = .15) => { const s = k ? 1 : -1; return { m: RU.h, c: [.09, y, s * .055], fd: [.15, .1, -s], pd: [-.2, -1, 0], g: .08, pool: [.3, -.7, s * .8] }; };
  const armen = w => { for (const k of [0, 1]) D(k, w, luisterHand(2, k, f.id, RU, t, f.vrouw && !f.kind)); };
  const kop = wind ? glad(.35, .7, wind[0]) : 0; if (kop > .02) { const s = zk ? 1 : -1; D(zk, kop, { m: RU.h, c: [.17, .13, -s * .05], fd: [.05, .35, -s], pd: [1, .1, 0], g: .3, pool: [.5, -.5, s] }); return uit; }
  if (nat > .1) { /* niet de hele bui lang: tussendoor even gewoon */ const h = hash(f.id, 83), T = 13 + 7 * hash(f.id, 88), u = frac(t / T + h), w = glad(.15, .5, nat) * glad(0, .06, u) * (1 - glad(.62, .7, u)); if (h < .4) D(zk, w, oog(zk)); else if (h < .8) armen(w * (.35 + .65 * st)); return uit; }
  if (kou > .1) { /* 17 tellen: wrijven, dan de armen over elkaar, dan even gewoon */ const T = 14 + 6 * hash(f.id, 84), u = frac(t / T + hash(f.id, 85)), w = st * glad(.1, .5, kou), a = glad(0, .05, u) * (1 - glad(.27, .32, u)), b = glad(.34, .41, u) * (1 - glad(.8, .88, u)), v = Math.sin(t * 9) * .03;
    if (a > .02) for (const k of [0, 1]) { const s = k ? 1 : -1; D(k, w * a, { m: RU.r, c: [.24 + s * v, .18, s * .02], fd: [.8, .55, 0], pd: [0, 0, -s], g: .1, pool: [-.4, -.8, s * .7] }); }
    else if (b > .02) armen(w * b); return uit; }
  if (heet > .1) { /* om de halve minuut over het voorhoofd */ const T = 24 + 16 * hash(f.id, 86), s0 = t + T * hash(f.id, 87), u = s0 - Math.floor(s0 / T) * T, w = glad(0, .7, u) * (1 - glad(1.6, 2.3, u)) * heet, s = zk ? 1 : -1; D(zk, w, { ...oog(zk, .12), c: [.1, .12, s * (.07 - .13 * glad(.6, 1.6, u))] }); }
  return uit;
}
