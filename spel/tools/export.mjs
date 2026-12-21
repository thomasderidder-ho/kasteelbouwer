// Zet een level om naar modelgegevens voor de oplosser (tools/solve.py).
// Alle meetkunde (buren, terrassen, stralen, licht) komt uit core.js, zodat er maar één bron van regels is.
import { parseLevel, MAXZ, neighbor, nb6, gateSightRay, towerSightRay, LIGHT_R, litBy } from '../src/core.js';

export function exportLevel(def) {
  const lv = parseLevel(def), N = lv.N, t = lv.terrain;
  const nb = [], flow = [], axes = [];
  for (let i = 0; i < N; i++) {
    nb.push(nb6(lv, i)); flow.push(nb6(lv, i).filter(j => lv.lev[j] >= lv.lev[i]));
    axes.push([0, 1, 2].map(a => [neighbor(lv, i, a), neighbor(lv, i, a + 3)]).filter(([u, v]) => u >= 0 && v >= 0));
  }
  const staticBlock = []; for (let i = 0; i < N; i++) staticBlock.push(t[i] === 'bos' || t[i] === 'blok' || lv.marks.H.includes(i) ? 1 : 0);
  const gateRay = {}, towerRay = {};
  for (let i = 0; i < N; i++) if (lv.zone[i]) {
    if (lv.marks.W.length) gateRay[i] = gateSightRay(lv, i);
    if (lv.marks.X.length) towerRay[i] = towerSightRay(lv, i, lv.marks.X[0]);
  }
  const lightCover = {};
  for (let i = 0; i < N; i++) { const L = []; for (let j = 0; j < N; j++) if (lv.zone[j]) { if (litBy(lv, i, j, LIGHT_R.fakkel)) L.push([j, 'fakkel']); if (litBy(lv, i, j, LIGHT_R.toren)) L.push([j, 'toren']); } lightCover[i] = L; }
  return {
    id: lv.id, W: lv.W, H: lv.H, N, MAXZ, inv: lv.inv, goals: lv.goals, klim: lv.rules.klim,
    terrain: t, zone: [...lv.zone], bridgeZone: [...lv.bridgeZone], marks: lv.marks, entries: lv.entries,
    nb, walk: lv.walk, flow, axes, staticBlock, gateRay, towerRay, lightCover,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [file, id] = process.argv.slice(2);
  const mod = await import(new URL('../' + file, import.meta.url));
  const def = (mod.LEVELS || [mod.SITE]).find(l => !id || l.id === id);
  process.stdout.write(JSON.stringify(exportLevel(def)));
}
