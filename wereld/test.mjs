import { generateWorld, K } from './js/world.js';
for (const s of process.argv.slice(2).map(Number)) {
  const t0 = Date.now(), w = generateWorld(s), ms = Date.now() - t0;
  const cnt = k => w.kind.reduce((a, v) => a + (v === k ? 1 : 0), 0);
  const kinds = Object.entries(K).map(([n, k]) => n + ':' + cnt(k)).join(' ');
  console.log(`seed ${s}: ${ms} ms, dorpen ${w.villages.map(v=>v.name+'('+v.houses.length+')').join(',')}, huizen ${w.houses.length} ruines ${w.houses.filter(h=>h.ruin).length}, bomen ${w.trees.length}, kuddes ${w.herds.length}, bronnen ${w.springs.length}, fort inner ${w.fort.inner.length} outer ${w.fort.outer.length} gate ${w.fort.gate}\n  ${kinds}\n  hm max ${Math.max(...w.hm).toFixed(1)}`);
}
