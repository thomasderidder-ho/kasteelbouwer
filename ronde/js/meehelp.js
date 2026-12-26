// Wie klaar is met zijn werk: niet moe = vanzelf elders meehelpen of klein materiaal halen, moe = rusten bij het vuur. Is het echt nodig (echtNodig), dan helpt ook wie moe is.
// De speler regelt het rusten niet (Thomas, 25-12-2026: "De speler doet geen rustmanagement").
// Wie dit doet, blijft vrij: elke opdracht van de speler gaat voor. Er is geen meter; je ziet het aan wat iemand doet.
//   w.fut  0 (moe) tot 1 (fris). w.moe = nu moe.
//   doetVrij(R, w) geeft { wat: 'mee', p } of { wat: 'klein', mat } of { wat: 'rust', moe } voor wie vrij is, anders null. Het teken boven het hoofd leest dit.
import { houtbron, stapelVan, ligt, HOUT, raming, SEIZOEN, RENDEMENT } from './jaar.js';
import { LADING, ZETTIJD } from './kamp.js';
import { loop } from './wegen.js';
import { klem } from './land.js';
import { takWerk, takOp, takNeer } from './takken.js';

export const FUT = { werk: 85, rust: 35, weer: .7 }; // seconden tot iemand moe is; seconden om helemaal uit te rusten; vanaf hier helpt hij weer mee
const DEEL = .5, VOL = { knot: 26, twijg: 32 }, TOT = .8; // een halve last per keer; ligt er al zoveel, dan is het genoeg; later in het seizoen beginnen ze er niet meer aan

export function futBij(R, w, dt) {
  if (R.buikpijn === R.nu && w === R.wie[10]) { w.fut = 0; w.moe = true; return; } // proefde van de verkeerde plant
  const bezig = w.taak || w.klein || !['bouw', 'ziek', 'weg'].includes(w.rol); w.fut = klem((w.fut ?? 1) + (bezig ? -dt / FUT.werk * (R.moe ? 1.3 : 1) : dt / FUT.rust), 0, 1); // een seizoen met extra werk maakt sneller moe
  if (w.fut <= 0) w.moe = true; else if (w.fut > FUT.weer) w.moe = false;
}
export const fris = w => !w.moe;
export const nieuwSeizoen = R => { for (const w of R.wie) { w.fut = 1; w.moe = false; w.klein = w.mee = null; w.klim = undefined; } };
export const futIn = R => R.wie.map(w => [+(w.fut ?? 1).toFixed(2), +!!w.moe]), futUit = (R, l) => l?.forEach(([f, op], i) => Object.assign(R.wie[i], { fut: f, moe: !!op })); // bewaren

/* eerst losse takken wegdragen (takken.js), dan dunne palen of twijgen halen, waar er het minst van ligt. Geeft true zolang hij onderweg is */
export function kleinWerk(R, w, dt) {
  if (!w.klein) {
    if (R.fase !== 'uitvoeren' || R.t > TOT || !fris(w)) return false;
    const tak = takWerk(R); if (tak) { w.klein = tak; return true; }
    const onderweg = k => R.wie.reduce((n, q) => n + (q.klein?.mat === k ? LADING[k] * DEEL : 0), 0), mat = ['knot', 'twijg'].map(k => [k, (ligt(R, k) + onderweg(k)) / VOL[k]]).sort((a, b) => a[1] - b[1])[0];
    if (mat[1] >= 1) return false; const b = houtbron(R, mat[0]); w.klein = { mat: mat[0], x: b.x, z: b.z, s: 0, vol: false };
  }
  const T = w.klein, tak = T.mat === 'tak', naar = !T.vol ? T : tak ? T.naar : stapelVan(R, T.mat); w.doet = null; w.stil = false;
  if (loop(R.net, w, naar.x + w.dx * 2, naar.z + w.dz * 2, dt, R.sz === 4)) {
    w.stil = true; if (!T.vol) { w.doet = tak ? 'laden' : 'hakken'; if ((T.s += dt) > (tak ? 2.5 : HOUT[T.mat].hak + 1)) { w.doet = null; T.vol = true; if (tak) takOp(R, T); w.last = { mat: T.mat, n: 1 }; } } else { if (tak) takNeer(R, T); else stapelVan(R, T.mat).rest += Math.round(LADING[T.mat] * DEEL); w.last = null; w.klein = null; }
  }
  return true;
}
export function doetVrij(R, w) {
  if (R.fase !== 'uitvoeren' || w.rol !== 'bouw') return null; if (w.taak) return w.mee ? { wat: 'mee', p: w.taak.p } : null;
  return w.klein ? { wat: 'klein', mat: w.klein.mat } : w.moe ? { wat: 'rust', moe: true } : null;
}

// ---- tempo ("eerste seizoen, halverwege is alles al gedaan. dat klopt niet helemaal", Thomas 24-12) ----
// Oorzaak: tijdens het plannen lag al het materiaal er al, en iedereen die vrij was hielp mee. Nu halen ze in het eerste seizoen vooraf hoogstens de helft, en werken ze rustig als er tijd is:
// elk stuk krijgt meer aandacht, zodat het ene bouwwerk halverwege klaar is en het laatste kort voor de avond. Wat krap zit, gaat gewoon op volle snelheid. De beloftes veranderen dus niet.
export const TEMPO = { vooruit: .5, eerste: [.55, .92], later: [.5, .85], hulp: .02, traagst: 5 }; // eerste en laatste bouwwerk klaar (deel van het seizoen); wie meehelpt, wint een klein beetje tijd
const VOOR_STORM = new Set(['vast', 'net', 'oogst']), HAAST = new Set([...VOOR_STORM, 'herstel', 'ril']); // voor de storm, of rijp: hier wacht niemand. Een takkenril gaat snel, en dan staan de zeilen er al achter
export function doelTijden(R) { // bij Begin: wanneer elk beloofd bouwwerk klaar mag zijn, het kleinste eerst
  const l = R.plannen.filter(p => p.belofte === R.nu && p.klaar == null && !p.later && !p.gewas && !HAAST.has(p.soort)).map(p => [p, p.id === R.eerst ? 0 : raming(R, p).handen]).sort((a, b) => a[1] - b[1]), [a, b] = R.nu ? TEMPO.later : TEMPO.eerste;
  l.forEach(([p], i) => { p.doel = l.length < 2 ? b : a + (b - a) * i / (l.length - 1); });
}
const VLOT = R => R.nu ? .62 : .95; // zoveel van hun tijd zijn ze in het echt met het werk zelf bezig: voorzichtiger dan de raming, zodat een belofte nooit door het rustige tempo in gevaar komt
export function kalm(R, p) { // hoeveel langer ze over één stuk doen: 1 is op volle snelheid
  if (p.doel == null || p.belofte !== R.nu || R.fase !== 'uitvoeren') return 1; const erbij = R.wie.filter(w => w.taak?.p === p).length, rest = p.gezet.reduce((s, g) => s + !g, 0), n = Math.min(rest, Math.max(p.ploeg || 1, erbij)), tijd = (p.doel - TEMPO.hulp * Math.max(0, erbij - (p.ploeg || 0)) - R.t) * SEIZOEN * VLOT(R) * n;
  const alles = raming(R, p).handen * SEIZOEN * RENDEMENT, zet = rest * ZETTIJD(p); return klem((tijd - (alles - zet)) / Math.max(.1, zet), 1, TEMPO.traagst);
}
/* Echt nodig: een belofte zit krap, of het moet vast voor de storm er is. Dan helpt iedereen die vrij is, ook wie moe is, en dit werk gaat voor */
export const echtNodig = (R, p) => R.sz === 2 && !R.stormGeweest && VOOR_STORM.has(p.soort) && p.belofte === R.nu && R.fase === 'uitvoeren' || krap(R, p);
export function krap(R, p) { // haalt de ploeg het op dit tempo niet meer?
  if (p.belofte !== R.nu || R.fase !== 'uitvoeren') return false; if (!(p.krapOp > R.klok)) { p.krapOp = R.klok + 2; p.isKrap = raming(R, p).handen * RENDEMENT > Math.max(0, .95 - R.t) * .62 * (p.ploeg || 1); } return p.isKrap;
}
