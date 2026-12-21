import { generateWorld, resourceMap } from '/mnt/project-files/kasteel/wereld/js/world.js';
import * as E from '/home/user/kasteel/eco/eco.js'; import { BOTS } from '/home/user/kasteel/eco/bots.js'; import { plekken, verrijk } from '/home/user/kasteel/eco/plekken.js';
const w = generateWorld(8, { natuur: true }), r = resourceMap(w); verrijk(w, r);
const c = plekken(w, r).find(p => p[0] === 'kust')[1]; const s = E.sticht(w, r, c, 1001);
for (let k = 0; k < 20 * 4; k++) { BOTS.zorgvuldig(s); E.seizoen(s); if (s.seizoen === 0) console.log(s.jaar, s.wild.stand.map(x => x.toFixed(2)).join(','), 'cap', s.wild.cap.map(x=>x.toFixed(1)).join(','), 'jacht', [...s.cellen.values()].filter(u => u === 'jacht').length, 'weg', s.wild.weg.join()); }
