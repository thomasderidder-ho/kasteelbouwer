// Balansproef: bots spelen 40 jaar op echte plekken uit de wereld van spoor 1.
// node eco/run.mjs [werelden=3] [jaren=40] [zaden=4]
import { generateWorld, resourceMap } from '/mnt/project-files/kasteel/wereld/js/world.js';
import * as E from './eco.js';
import { BOTS } from './bots.js';
import fs from 'fs';

const [NW = 3, JAREN = 40, ZADEN = 4] = process.argv.slice(2).map(Number);
import { plekken, verrijk } from './plekken.js';
const rij = [];
for (let ws = 1; ws <= NW; ws++) {
  const w = generateWorld(ws * 7 + 1, { natuur: true }), r = resourceMap(w); verrijk(w, r);
  for (const [soort, c] of plekken(w, r)) for (const [bot, f] of Object.entries(BOTS)) for (let z = 1; z <= ZADEN; z++) {
    const s = E.sticht(w, r, c, ws * 1000 + z);
    for (let k = 0; k < JAREN * 4; k++) { f(s); E.seizoen(s); }
    const L = s.log, laag = Math.min(...L.map(l => l.mensen));
    rij.push({ wereld: ws, plek: soort, bot, zaad: z, eind: Math.round(s.mensen), hoogste: Math.round(s.hoogste), laag, rang: E.RANG[s.rang].naam, dorp: s.jaarDorp ?? null, markt: s.jaarMarktdorp ?? null, stad: s.jaarStadje ?? null, hongerjaren: L.filter(l => l.honger > .02).length, dorstjaren: L.filter(l => l.dorst > .02).length, bos: L.at(-1).bos, vertrouwen: L.at(-1).vertrouwen, welzijn: L.at(-1).welzijn, munten: Math.round(s.munten), gebouwen: Object.keys(s.gebouwen).join(' '), bronDroog: s.bronDroog });
  }
  process.stderr.write(`wereld ${ws} klaar\n`);
}
fs.writeFileSync(new URL('./uitslag.json', import.meta.url), JSON.stringify(rij, null, 1));
// samenvatting per bot en per plek
const groep = (k) => { const o = {}; for (const x of rij) (o[x[k]] ||= []).push(x); return o; };
const gem = (a, f) => (a.reduce((t, x) => t + f(x), 0) / a.length);
const pct = (a, f) => Math.round(100 * a.filter(f).length / a.length) + '%';
console.log('vertrouwen / welzijn op het einde:'); for (const [b, a] of Object.entries(groep('bot'))) console.log('  ', b.padEnd(12), gem(a, x => x.vertrouwen).toFixed(2), gem(a, x => x.welzijn).toFixed(2));
console.log('bot          eind  hoogste  overleeft  dorp   markt  stad   hongerj dorstj  bos');
for (const [b, a] of Object.entries(groep('bot'))) console.log(b.padEnd(12), gem(a, x => x.eind).toFixed(0).padStart(5), gem(a, x => x.hoogste).toFixed(0).padStart(7), pct(a, x => x.eind >= 10).padStart(9), pct(a, x => x.dorp != null).padStart(6), pct(a, x => x.markt != null).padStart(6), pct(a, x => x.stad != null).padStart(6), gem(a, x => x.hongerjaren).toFixed(1).padStart(7), gem(a, x => x.dorstjaren).toFixed(1).padStart(6), gem(a, x => x.bos).toFixed(2).padStart(5));
console.log('\nper plek (zorgvuldig / visie): eind, stad-jaar');
for (const [p, a] of Object.entries(groep('plek'))) { const z = a.filter(x => x.bot === 'zorgvuldig'), v = a.filter(x => x.bot === 'visie'), n = a.filter(x => x.bot === 'naief'); console.log(p.padEnd(9), 'naief', gem(n, x => x.eind).toFixed(0).padStart(4), '| zorgv', gem(z, x => x.eind).toFixed(0).padStart(4), '| visie', gem(v, x => x.eind).toFixed(0).padStart(4), 'stad', pct(v, x => x.stad != null), 'gem jaar', (gem(v.filter(x => x.stad != null), x => x.stad) || 0).toFixed(0), 'hongerj v', gem(v, x => x.hongerjaren).toFixed(1)); }
