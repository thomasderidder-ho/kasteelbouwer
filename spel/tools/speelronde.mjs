// Speelronde over alle bouwplaatsen, zonder browser:
//  1. leeg faalt, 2. bewezen oplossing slaagt met drie sterren, 3. een kind dat alleen hints volgt, komt er met het minimum,
//  4. een kind dat eerst iets verkeerds bouwt en dan hints volgt, komt er ook (hints ruimen op).
import { LEVELS } from '../src/levels.js';
import { parseLevel, newState, runAll, fromList, act, stars, rng } from '../src/core.js';
import { hintFor } from '../src/hint.js';
import { readFileSync } from 'node:fs';
const META = JSON.parse(readFileSync('src/levels.meta.json', 'utf8'));
const PAR = { oliver: { slack: 2, slackPct: .2 }, klaus: { slack: 2, slackPct: .15 } };
let bad = 0; const rows = [];
function followHints(lv, s, target, maxSteps = 120) {
  let n = 0;
  while (!runAll(s).ok && n++ < maxSteps) { const h = hintFor(s, target); if (!h) break; const r = act(s, h[1], h[0]); if (!r.ok) return { ok: false, why: `hint ${h[1]} op ${h[0]}: ${r.why}` }; }
  const R = runAll(s); return { ok: R.ok, stones: R.moves, steps: n };
}
for (const def of LEVELS) {
  const lv = parseLevel(def), m = META[def.id], p = [];
  if (!m) { console.log(def.id, 'geen meta'); bad++; continue; }
  if (runAll(newState(lv)).ok) p.push('leeg slaagt');
  let t; try { t = fromList(lv, m.solution); const r = runAll(t); if (!r.ok) p.push('oplossing faalt'); if (stars(lv, r.moves, m.min, PAR[def.kind]) !== 3) p.push('geen 3 sterren'); } catch (e) { p.push('oplossing: ' + e.message); }
  const h = followHints(lv, newState(lv), t); if (!h.ok) p.push('hints leiden niet tot het doel ' + (h.why || '')); else if (h.stones !== m.min) p.push(`hints: ${h.stones} stenen i.p.v. ${m.min}`);
  // verkeerd begin: drie willekeurige muren, dan hints
  const R = rng(def.seed * 7 + 1), s2 = newState(lv), zone = []; for (let i = 0; i < lv.N; i++) if (lv.zone[i]) zone.push(i);
  for (let k = 0; k < 3; k++) act(s2, 'optrekken', R.pick(zone));
  // en alle hulpmiddelen op verkeerde plekken verspillen
  const all = [...Array(lv.N).keys()];
  for (let k = 0; k < 60; k++) for (const op of ['fakkel', 'brug', 'palen', 'graven']) { const i = R.pick(all); if (!t || !(op === 'fakkel' ? t.torch[i] : op === 'brug' ? t.bridge[i] : op === 'palen' ? t.fund[i] : t.dug[i])) act(s2, op, i); }
  const h2 = followHints(lv, s2, t, 300); if (!h2.ok) p.push('na fout begin helpen hints niet ' + (h2.why || ''));
  rows.push(`${def.id.padEnd(4)} ${def.kind.padEnd(6)} min ${String(m.min).padStart(2)} · hints ${h.ok ? h.steps + ' stappen' : '✗'} · na fout ${h2.ok ? h2.stones + ' stenen' : '✗'}${p.length ? '  !! ' + p.join('; ') : ''}`);
  if (p.length) bad++;
}
console.log(rows.join('\n'));
console.log(bad ? `${bad} bouwplaats(en) met problemen` : `alle ${LEVELS.length} bouwplaatsen in orde`);
process.exitCode = bad ? 1 : 0;
