// Jachtproef: wild per zone, zorgvuldig (stopt onder de helft) tegenover roofjager. node eco/jacht.mjs
import { generateWorld, resourceMap } from '/mnt/project-files/kasteel/wereld/js/world.js';
import * as E from './eco.js'; import { BOTS } from './bots.js'; import { plekken, verrijk } from './plekken.js';
for (const ws of [1, 2, 3]) {
  const w = generateWorld([11, 23, 8][ws - 1], { natuur: true }), r = resourceMap(w); verrijk(w, r);
  let n = 0; for (let i = 0; i < r.N; i++) n += r.dekking[i] >= .45; console.log(`wereld ${ws}: ${n} cellen dichte maquis`);
  for (const [soort, c] of plekken(w, r)) for (const bot of ['zorgvuldig', 'roofjager']) {
    const s = E.sticht(w, r, c, ws * 1000 + 1); const vlees = [];
    for (let k = 0; k < 30 * 4; k++) { BOTS[bot](s); const v0 = s.voorraad.vlees; E.seizoen(s); if (s.seizoen === 0) vlees.push(s.wild.stand.reduce((a, b) => a + b, 0) / Math.max(1, s.wild.cap.reduce((a, b) => a + b, 0))); }
    const weg = s.wild.weg.filter(Boolean).length;
    console.log(' ', soort.padEnd(8), bot.padEnd(10), 'zones', s.wild.cap.length, 'grootte', s.wild.grootte.slice(0, 6).join('/'), '| wildstand j5/j15/j30', [5, 15, 29].map(j => vlees[j]?.toFixed(2)).join('/'), '| verdwenen', weg, '| mensen', Math.round(s.mensen), '| leder', s.gebouwen.looierij ? 'ja' : 'nee');
  }
}
