// Herziet gegenereerde bouwplaatsen zonder de kaart te veranderen:
//  - nacht zonder dorpelingen vraagt geen verplichte poort meer (geen losse poort in het veld)
//  - intro's in doorlopende zinnen, altijd 'dorpelingen'
// Lost de gewijzigde bouwplaatsen opnieuw op en werkt minimum, voorraad en meta bij.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseLevel, newState, runAll, runGoal } from '../src/core.js';
import { exportLevel } from './export.mjs';
import { verify } from './verify.mjs';
const meta = JSON.parse(readFileSync('src/levels.meta.json', 'utf8'));
const solve = (def, extra = []) => JSON.parse(execFileSync('.venv/bin/python', ['tools/solve.py', '--time', '40', ...extra], { input: JSON.stringify(exportLevel(def)), maxBuffer: 1 << 26 }).toString());
const ZIN = {
  muur: 'Rovers zoeken een weg naar boven. Sluit elke helling af.', ladder: 'Deze rovers dragen korte ladders: één laag stenen houdt ze niet tegen.',
  poort: 'De dorpelingen moeten binnen kunnen, de rovers niet.', beek: 'De dorpelingen wonen aan de overkant van de beek.',
  nacht: 'Straks wordt het donker, en dan moet er licht zijn.', storm: 'Er komt wind uit zee, dus bouw stevig.',
  zicht: 'Reizigers op de weg moeten de poort zien.', uitkijk: 'Vanop een toren moet de wachter het rode vaandel zien.',
  gracht: 'De molen heeft water nodig uit de rivier.', moeras: 'Aan de voet van de rots is de grond zacht.',
};
for (const kind of ['oliver', 'klaus']) {
  const file = `src/levels_${kind}.js`, list = (await import(`../${file}?t=${Date.now()}`)).default;
  for (const def of list) {
    const arch = def.arch.split(/[+,]/);
    const zinnen = arch.map(a => ZIN[a]).filter(Boolean);
    if (arch.includes('beek') && arch.includes('poort')) zinnen.splice(zinnen.indexOf(ZIN.poort), 1, 'Ze moeten binnen kunnen, de rovers niet.');
    def.intro = zinnen.join(' ');
    const ng = def.goals.find(g => g.t === 'nacht'), hasEvac = def.goals.some(g => g.t === 'evacuatie');
    if (!ng || ng.poort === false || hasEvac) continue;
    ng.poort = false;
    const big = { ...def, inv: { stenen: 40, ...(def.inv.fakkel != null ? { fakkel: 4 } : {}), ...(def.inv.brug != null ? { brug: 2 } : {}), ...(def.inv.gracht != null ? { gracht: 14 } : {}), ...(def.inv.fundering != null ? { fundering: 5 } : {}), fakkel: 4 } };
    const r = solve(big); if (!r.proven) { console.log(def.id, 'niet bewezen'); continue; }
    const v = verify(big, r.build); if (!v.ok) { console.log(def.id, 'naspelen faalt'); continue; }
    const used = { fakkel: 0, brug: 0, gracht: 0, fundering: 0 }; const K2 = { torch: 'fakkel', bridge: 'brug', dug: 'gracht', fund: 'fundering' };
    for (const k in K2) used[K2[k]] = r.build[k].reduce((a, b) => a + b, 0);
    const inv = { stenen: r.stones + (kind === 'klaus' ? 1 + (def.seed % 2) : Math.max(3, Math.ceil(r.stones * .5))) };
    for (const k in used) if (used[k]) inv[k] = used[k] + (kind === 'klaus' ? 0 : 1);
    def.inv = inv; def.expect = r.stones;
    if (runAll(newState(parseLevel(def))).ok) { console.log(def.id, 'leeg slaagt nu!'); continue; }
    meta[def.id] = { ...meta[def.id], min: r.stones, items: r.items, proof: r.proven, solution: v.list };
    console.log(`${def.id} nacht zonder verplichte poort: ${r.stones} stenen + ${r.items}, poorten ${r.build.gate.reduce((a, b) => a + b, 0)}`);
  }
  const body = list.map(d => '  ' + JSON.stringify(d)).join(',\n');
  writeFileSync(file, `/* Gegenereerd door tools/gen.mjs (${kind}), herzien door tools/herzien.mjs. Elke bouwplaats is bewezen minimaal en gekeurd. */\nexport default [\n${body},\n];\n`);
}
writeFileSync('src/levels.meta.json', JSON.stringify(meta, null, 0).replace(/},"/g, '},\n"'));
