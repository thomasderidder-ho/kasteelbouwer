// Proef van de regels van de plugin "lessen" (ronde/js/plugin/lessen/regels.js), zonder beeld: speelt jaren na met verschillende spelers.
// node ronde/hulp/lessen-proef.mjs   → drukt per seizoen af wat er gevraagd wordt en controleert de regels van Thomas (26-12-2026).
import * as Rg from '../js/plugin/lessen/regels.js';
import assert from 'assert';
const R0 = () => ({ jaar: 1, sz: 0, nu: 0, t: 0, fase: 'uitvoeren', stormGeweest: false, welzijn: { weg: [] }, kinderen: Array.from({ length: 5 }, () => ({ kind: true })), wie: Array.from({ length: 12 }, (_, n) => ({ gezin: Math.floor(n / 3) })) });
/* gedrag: per vraag wat de speler doet */
function speel(naam, niveau, doe, jaren = 2) {
  const L = Rg.nieuweStaat(), R = R0(), log = [];
  for (let s = 0; s < 6 * jaren; s++) {
    R.nu = s; R.sz = s % 6; R.jaar = 1 + Math.floor(s / 6); R.stormGeweest = R.sz > 2 || (R.sz === 2 && false);
    for (let t = 0; t <= 1; t += .02) { R.t = t; if (R.sz === 2 && t > .5) R.stormGeweest = true;
      const q = Rg.volgende(L, R, niveau); if (!q) continue; Rg.gevraagd(L, R, q); const a = doe(q, L, R); log.push(`j${R.jaar} sz${R.sz} t${t.toFixed(2)} ${q.onderwerp}/${q.soort}${q.vogel ? ' ' + q.vogel : ''} kind${q.wie.kind}->${q.wie.aan}: ${a}`);
      if (a === 'mee') { Rg.meegegaan(L, R); if (q.soort === 'overname') Rg.vogelsOvergenomen(L, true); else if (q.onderwerp === 'grond') Rg.grondGedaan(L, R, {}); else if (q.soort === 'nieuw') Rg.vogelGeleerd(L, R, q.vogel); else Rg.vogelHerhaald(L, R, q.vogel); }
      else if (a === 'nunniet') Rg.geweigerd(L, R);
      else if (a === 'nognietover') L.open = null; }
    Rg.avond(L, R);
  }
  console.log(`\n== ${naam} (${niveau})\n` + log.join('\n')); return { L, log };
}
// 1. gaat altijd mee
const a = speel('gaat altijd mee', 'jong', () => 'mee');
assert(a.L.grond?.klaar, 'grond gedaan'); assert(a.L.gekend.length >= 4, 'vogels gekend'); assert(a.L.vogelsOver, 'overgenomen');
for (const l of a.log) assert(!/ sz5 /.test(l), 'nooit in de Bloeitijd: ' + l);
assert(!a.log.some(l => / sz2 t0\.[0-4]/.test(l)), 'niet voor de storm');
speel('gaat altijd mee', 'oud', () => 'mee', 1);
// 2. reageert nooit: hoogstens 3 kansen per onderwerp per jaar
const b = speel('reageert nooit', 'oud', () => 'niets');
for (const j of [1, 2]) for (const o of ['vogels', 'grond']) assert(b.log.filter(l => l.startsWith('j' + j) && l.includes(' ' + o + '/')).length <= Rg.KANSEN, `hoogstens ${Rg.KANSEN} kansen ${o} jaar ${j}`);
assert(b.log.some(l => l.startsWith('j2')), 'volgend jaar komen de kansen terug');
// 3. weigert de vogels bewust: dat jaar geen vogels meer, de grond komt vroeger
const c = speel('weigert vogels', 'oud', q => q.onderwerp === 'vogels' ? 'nunniet' : 'mee');
const c1 = c.log.filter(l => l.startsWith('j1'));
assert.equal(c1.filter(l => l.includes(' vogels/')).length, 1, 'na nu niet geen vogels meer in jaar 1');
assert(c1.some(l => l.includes(' grond/') && !/ sz[345] /.test(l)), 'ander onderwerp later dat jaar, voor de Zaaitijd');
assert(c.log.some(l => l.startsWith('j2') && l.includes(' vogels/')), 'volgend jaar mogen de vogels terug');
// 4. per seizoen hoogstens twee vragen en één onderwerp
for (const r of [a, b, c]) { const per = {}; for (const l of r.log) { const k = l.split(' t')[0]; (per[k] ??= new Set()).add(l.split(' ')[3].split('/')[0]); per[k].n = (per[k].n ?? 0) + 1; } for (const [k, v] of Object.entries(per)) { assert(v.n <= Rg.PER_SEIZOEN, 'te veel vragen ' + k); assert(v.size === 1, 'twee onderwerpen in ' + k); } }
// 5. vertrokken gezin: zijn kinderen vragen niets
const L5 = Rg.nieuweStaat(), R5 = { ...R0(), t: .5, welzijn: { weg: [0, 1] } }; const q5 = Rg.volgende(L5, R5, 'jong'); assert(q5 && [2].includes(q5.wie.kind), 'enkel een kind van een gezin dat er nog is');
console.log('\nalles klopt');
