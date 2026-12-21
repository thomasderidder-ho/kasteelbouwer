// Wereldtest: genereer werelden met vaste seeds, meld cijfers en schendingen van de buurregel.
import { generateWorld, neighbourViolations } from '../src/worldgen.js';
const seeds = process.argv.slice(2).map(Number); if (!seeds.length) seeds.push(1);
for (const s of seeds) {
  const t0 = Date.now(), w = generateWorld(s), ms = Date.now() - t0;
  const cnt = k => w.kind.reduce((a, v) => a + (v === k ? 1 : 0), 0);
  const trees = [0, 0, 0, 0, 0, 0, 0]; for (const t of w.tree) trees[t]++;
  console.log(`seed ${s}: ${ms} ms, ${w.villages.length} dorpen, ${w.houses.length} huizen (${w.houses.filter(h => h.ruin).length} ruïnes), terrassen ${cnt(5)}, padcellen ${cnt(4)}, pleinen ${w.plazas.length}, rots ${cnt(1)}, bomen ${trees.slice(1).join('/')}, buurregel geschonden ${neighbourViolations(w)}, max niveau ${Math.max(...w.lev)}`);
}
