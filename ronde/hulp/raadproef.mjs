// Rekent na dat de raad nooit vastloopt: voor elke verdeling van de wensen, met of zonder een gezin dat al weg is, en voor elk leed.
//   node hulp/raadproef.mjs     (in de map ronde)
import fs from 'fs'; import * as Q from '../js/jaar.js';
const R = Q.uitpakken(JSON.parse(fs.readFileSync(new URL('../../kern/data/raad-den.json', import.meta.url))).R), Z = ['water', 'wind', 'grond', 'koelte', 'plaats', 'zee', 'droog'], tel = { standen: 0, fout: 0, dicht: {} }, W = R.welzijn;
const paren = g => [[], ...g.map(a => [a]), ...g.flatMap((a, i) => g.slice(i + 1).map(b => [a, b]))];
for (const a of Z) for (const b of Z) for (const c of Z) for (const d of Z) { if (new Set([a, b, c, d]).size < 4) continue;
  for (const weg of [[], [0], [1], [2], [3]]) for (let m = 0; m < 16; m++) { tel.standen++; R.zorgen = [a, b, c, d]; W.leed = [0, 1, 2, 3].map(g => m >> g & 1); W.weg = weg; let ergens = false;
    for (const pl of Q.plekken(R)) { let lukt = false; for (const l of paren([0, 1, 2, 3].filter(g => !weg.includes(g)))) { R.beloftes = []; if (l.every(g => Q.beloof(R, g, pl)) && !Q.raadOordeel(R, pl).nee) { lukt = true; if (weg.length + Q.raadOordeel(R, pl).boot.length > 1) tel.fout++; } } R.beloftes = []; if (lukt !== Q.raadOordeel(R, pl).kan) tel.fout++; if (lukt) ergens = true; else tel.dicht[pl] = (tel.dicht[pl] || 0) + 1; }
    if (!ergens) tel.fout++; } }
console.log(tel);
