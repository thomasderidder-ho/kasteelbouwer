// Controle van bouwplaatsen: oplossen (kleinste aantal stenen, met bewijs), naspelen met de echte regels, trucjes zoeken.
// Gebruik: node tools/check.mjs [id...] [--time 60] [--quick]
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { LEVELS } from '../src/levels.js';
import { exportLevel } from './export.mjs';
import { verify } from './verify.mjs';
import { parseLevel, newState, act, runAll, runGoal, rng, idx, OPS } from '../src/core.js';

const args = process.argv.slice(2);
const tl = args.includes('--time') ? +args[args.indexOf('--time') + 1] : 60;
const quick = args.includes('--quick');
const ids = args.filter((a, k) => !a.startsWith('--') && args[k - 1] !== '--time');
const META = 'src/levels.meta.json';
const meta = existsSync(META) ? JSON.parse(readFileSync(META, 'utf8')) : {};

function solve(def, extra = []) {
  const out = execFileSync('.venv/bin/python', ['tools/solve.py', '--time', String(tl), ...extra], { input: JSON.stringify(exportLevel(def)), maxBuffer: 1 << 26 });
  return JSON.parse(out.toString());
}
export function show(def, b) {
  const lv = parseLevel(def), g = def.map.map(r => [...r.replace(/\s+/g, '')]);
  if (b) for (let i = 0; i < lv.N; i++) {
    const c = b.gate[i] ? 'D' : b.h[i] >= 3 ? 'O' : b.h[i] ? String(b.h[i]) : b.dug[i] ? (b.bridge[i] ? 'B' : 'g') : b.bridge[i] ? 'B' : null;
    if (c) g[i / lv.W | 0][i % lv.W] = b.torch[i] ? c + '*' : c;
  }
  // oneven rijen een halve cel naar rechts; terrashoogte als klein cijfer erachter
  const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  return g.map((r, y) => '   ' + (y & 1 ? '  ' : '') + r.map((c, x) => (c + (lv.lev[y * lv.W + x] ? sup[lv.lev[y * lv.W + x]] : ' ')).padEnd(3)).join(' ')).join('\n');
}
// aap: willekeurige vegen tot de stenen op zijn; hoe vaak lukt het toch?
function monkey(def, n = 300) {
  const lv = parseLevel(def), R = rng(1234); let win = 0;
  const zone = []; for (let i = 0; i < lv.N; i++) if (lv.zone[i] || lv.bridgeZone[i]) zone.push(i);
  for (let k = 0; k < n; k++) {
    const s = newState(lv);
    for (let tries = 0; tries < 600; tries++) {
      const op = R() < .7 ? 'optrekken' : R.pick(['poort', 'graven', 'brug', 'fakkel', 'palen']);
      act(s, op, R.pick(zone));
    }
    if (runAll(s).ok) win++;
  }
  return win / n;
}

let bad = 0;
for (const def of LEVELS.filter(l => !ids.length || ids.includes(l.id))) {
  const problems = [];
  const lv = parseLevel(def);
  if (runAll(newState(lv)).ok) problems.push('lege bouwplaats haalt al alle doelen');
  const r = solve(def);
  if (r.stones == null) { console.log(def.id, 'geen oplossing: ' + r.status); bad++; continue; }
  const v = verify(def, r.build);
  if (!v.ok) problems.push('oplossing faalt bij naspelen: ' + JSON.stringify(v.res || v.why));
  if (!r.proven) problems.push(`niet bewezen minimaal (${r.stones}, ondergrens ${r.stoneBound})`);
  if (def.expect != null && r.stones !== def.expect) problems.push(`kleinste aantal stenen ${r.stones}, ontwerp verwachtte ${def.expect}`);
  if ((lv.inv.stenen || 0) < r.stones) problems.push('voorraad te klein');
  const bite = [];
  if (!quick && def.goals.length > 1) def.goals.forEach((g, k) => {
    const q = solve(def, ['--skip', String(k)]); if (q.stones == null) return;
    const s = newState(lv); for (const key of ['h', 'gate', 'dug', 'bridge', 'torch', 'fund']) s[key].set(q.build[key]);
    bite.push([g.t, !runGoal(s, g).ok || q.stones < r.stones, q.stones]);
  });
  const ape = quick ? null : monkey(def);
  const apeMax = def.apeMax ?? (def.kind === 'klaus' ? 0.01 : 0.1);
  if (ape != null && ape > apeMax) problems.push(`te makkelijk: willekeurig bouwen lukt in ${(ape * 100).toFixed(1)}%`);
  meta[def.id] = { min: r.stones, items: r.items, proof: r.proven, solution: v.list, ape, bite, t: +r.time.toFixed(2), v: 3 };
  console.log(`${def.id} ${def.title} — ${r.stones} stenen + ${r.items} hulpmiddelen (${r.proven ? 'bewezen' : r.status}, ${r.time.toFixed(1)} s)${ape != null ? `, aap ${(ape * 100).toFixed(1)}%` : ''}${bite.length ? ', doelen ' + bite.map(b => b[0] + (b[1] ? '✓' : '✗') + b[2]).join(' ') : ''}`);
  console.log(show(def, r.build));
  if (problems.length) { bad++; console.log('   !! ' + problems.join('\n   !! ')); }
}
writeFileSync(META, JSON.stringify(meta, null, 0).replace(/},"/g, '},\n"'));
console.log(bad ? `${bad} bouwplaats(en) met problemen` : 'alles in orde');
process.exitCode = bad ? 1 : 0;
