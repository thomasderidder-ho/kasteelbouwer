/* Regels van de speelbeurt (beurt.js), zonder scherm: node ronde/hulp/beurt-proef.mjs */
import * as B from '../js/beurt.js'; import assert from 'assert';
const t0 = new Date(2026, 11, 26, 10).getTime();
function speel(min, plan, kijk, aankomst = 0) { // seconden plannen en kijken per seizoen
  const b = B.nieuweBeurt(min, [], t0); let nu = t0, vorig = 99, meld = null; const R = { nu: 0, fase: 'dagmars', t: 0 }, stap = () => { const u = B.tikBeurt(b, R, 1, 'x', nu += 1000), l = B.lijn(b, R); assert(l <= vorig + 1e-6, `lijn groeit: ${vorig} naar ${l} (${R.fase} ${R.t})`); vorig = l; if (u) meld = { fase: R.fase, s: b.s }; };
  for (let i = 0; i < aankomst; i++) stap();
  for (R.nu = 0; R.nu < 40; R.nu++) { R.fase = 'plannen'; R.t = 0; for (let i = 0; i < plan; i++) stap(); R.fase = 'uitvoeren'; for (let i = 0; i < kijk; i++) { R.t = i / kijk; stap(); } R.fase = 'avond'; R.t = 1; stap(); if (b.op) break; }
  assert(b.op); assert.equal(B.lijn(b, R), 0); return { min, werd: +(b.s / 60).toFixed(1), seizoenen: R.nu + 1, meld: meld && `${meld.fase}, ${((b.s - meld.s) / 60).toFixed(1)} min vooraf` , b };
}
for (const [naam, p, k] of [['vlug', 60, 130], ['gewoon', 130, 200], ['traag', 300, 270]]) for (const m of [10, 20, 30, 60]) { const { b, ...u } = speel(m, p, k, 300); assert(Math.abs(u.werd - m) <= 10.1, JSON.stringify(u)); console.log(naam, JSON.stringify(u)); }
const { b } = speel(20, 130, 200), later = t0 + 6 * 36e5, morgen = t0 + 24 * 36e5; assert(B.isOp(b, later) && !B.looptNog(b, later) && !B.isOp(b, morgen) && !B.looptNog(b, morgen)); const g = B.geefBeurt(b, later); assert(!B.isOp(g, later) && !B.looptNog(g, later)); assert.equal(B.nieuwste(b, g), g);
const h = B.nieuweBeurt(30, [], t0); h.s = 600; assert(B.looptNog(h, later) && !B.looptNog(h, morgen)); console.log('dag, vast einde en nog een beurt geven: goed');
