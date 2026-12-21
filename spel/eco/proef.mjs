// Tegenslag- en regioproef: node eco/proef.mjs [werelden=2] [zaden=2]
// 1. Veerkracht: in jaar 25-27 drie droogtejaren op rij. Hoeveel trekken weg, hoe snel herstelt het dorp?
// 2. Regio: 60 jaar, dochterdorpen en burenhulp. Hoeveel dorpen, hoeveel mensen, welzijn.
import { generateWorld, resourceMap } from '/mnt/project-files/kasteel/wereld/js/world.js';
import * as E from './eco.js';
import { BOTS } from './bots.js';
import { plekken, verrijk } from './plekken.js';
import * as G from './regio.js';
const [NW = 2, Z = 2] = process.argv.slice(2).map(Number);
const uit = { veer: [], regio: [] };
for (let ws = 1; ws <= NW; ws++) {
  const w = generateWorld(ws * 7 + 1, { natuur: true }), r = resourceMap(w); verrijk(w, r);
  for (const [soort, c] of plekken(w, r)) for (const bot of ['naief', 'zorgvuldig', 'visie']) for (let z = 1; z <= Z; z++) {
    const s = E.sticht(w, r, c, ws * 1000 + z); s.opgelegd = { 25: 'droogte', 26: 'droogte', 27: 'droog' };
    for (let k = 0; k < 45 * 4; k++) { BOTS[bot](s); E.seizoen(s); }
    const L = s.log, voor = L[24].mensen, dal = Math.min(...L.slice(25, 32).map(l => l.mensen)), herstel = L.slice(25).findIndex(l => l.mensen >= voor);
    uit.veer.push({ soort, bot, voor, dal, verlies: +(1 - dal / voor).toFixed(2), herstel: herstel < 0 ? null : herstel, welzijn: +(L.slice(-10).reduce((a, l) => a + l.welzijn, 0) / 10).toFixed(2) });
  }
  for (const bot of ['zorgvuldig', 'visie']) for (let z = 1; z <= Z; z++) {
    const c = plekken(w, r).find(p => p[0] === 'rivier')?.[1] ?? plekken(w, r)[0][1], g = G.regio(w, r, c, ws * 100 + z, bot);
    for (let j = 0; j < 60; j++) G.jaar(g, BOTS);
    uit.regio.push({ wereld: ws, bot, dorpen: g.dorpen.length, mensen: g.dorpen.map(d => Math.round(d.mensen)), welzijn: g.dorpen.map(d => d.welzijn?.totaal.toFixed(2)), hulp: g.kroniek.filter(k => k.wat.includes('helpt')).length, kroniek: g.kroniek.slice(0, 6).map(k => k.jaar + ': ' + k.wat) });
  }
  process.stderr.write(`wereld ${ws}\n`);
}
const gem = (a, f) => a.length ? (a.reduce((t, x) => t + f(x), 0) / a.length) : 0;
console.log('VEERKRACHT na drie droge jaren (25-27)');
for (const bot of ['naief', 'zorgvuldig', 'visie']) { const a = uit.veer.filter(x => x.bot === bot); console.log(bot.padEnd(11), 'verlies', (100 * gem(a, x => x.verlies)).toFixed(0) + '%', '| herstelt', Math.round(100 * a.filter(x => x.herstel != null).length / a.length) + '%', 'gem', gem(a.filter(x => x.herstel != null), x => x.herstel).toFixed(1), 'jaar', '| welzijn', gem(a, x => x.welzijn).toFixed(2)); }
for (const soort of [...new Set(uit.veer.map(x => x.soort))]) { const a = uit.veer.filter(x => x.soort === soort && x.bot === 'zorgvuldig'); console.log('  zorgvuldig', soort.padEnd(8), 'verlies', (100 * gem(a, x => x.verlies)).toFixed(0) + '%', 'welzijn', gem(a, x => x.welzijn).toFixed(2)); }
console.log('\nREGIO na 60 jaar'); for (const x of uit.regio) console.log(x.wereld, x.bot.padEnd(10), 'dorpen', x.dorpen, 'mensen', x.mensen.join('/'), 'welzijn', x.welzijn.join('/'), 'hulp', x.hulp, '\n   ', x.kroniek.join(' · '));
import fs from 'fs'; fs.writeFileSync(new URL('./proef.json', import.meta.url), JSON.stringify(uit, null, 1));
