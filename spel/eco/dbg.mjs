import { generateWorld, resourceMap } from '/mnt/project-files/kasteel/wereld/js/world.js';
import * as E from '/home/user/kasteel/eco/eco.js';
import { BOTS } from '/home/user/kasteel/eco/bots.js';
import { plekken, verrijk } from '/home/user/kasteel/eco/plekken.js';
const w = generateWorld(8, { natuur: true }), r = resourceMap(w); verrijk(w, r);
const c = plekken(w, r).find(p => p[0] === 'rivier')[1];
const s = E.sticht(w, r, c, 1001);
let prev = { ...s.voorraad };
for (let k = 0; k < 15 * 4; k++) { BOTS.zorgvuldig(s); E.seizoen(s); if (s.seizoen === 0) { const cnt = {}; let g=0; for (const [i,u] of s.cellen) { cnt[u]=(cnt[u]||0)+1; if(u==='akker') g+=r.grond[i]; } console.log(s.jaar, JSON.stringify(cnt), 'grond akker gem', (g/(cnt.akker||1)).toFixed(2), 'graan', s.voorraad.graan.toFixed(1), 'groente', s.voorraad.groente.toFixed(1), 'kaas', s.voorraad.kaas.toFixed(1), 'vis', s.voorraad.vis.toFixed(1), 'mensen', s.mensen.toFixed(1)); } }
