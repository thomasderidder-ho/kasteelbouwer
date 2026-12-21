// Eén nederzetting volgen: node eco/een.mjs <bot> <plek> [wereld=1] [jaren=40]
import { generateWorld, resourceMap } from '/mnt/project-files/kasteel/wereld/js/world.js';
import * as E from './eco.js';
import { BOTS } from './bots.js';
import { plekken, verrijk } from './plekken.js';
const [bot = 'zorgvuldig', plek = 'rivier', ws = 1, J = 40] = process.argv.slice(2);
const w = generateWorld(+ws * 7 + 1, { natuur: true }), r = resourceMap(w); verrijk(w, r);
const c = plekken(w, r).find(p => p[0] === plek)[1];
const s = E.sticht(w, r, c, +ws * 1000 + 1);
console.log('profiel', JSON.stringify(s.profiel), 'bron', JSON.stringify(s.bron));
for (let k = 0; k < J * 4; k++) { BOTS[bot](s); if (s.seizoen === 3) { const v = s.voorraad; console.log(`j${s.jaar} ${s.weer.padEnd(7)} mensen ${s.mensen.toFixed(1).padStart(5)} huizen ${s.huizen} graan ${v.graan.toFixed(1)} hout ${v.hout.toFixed(1)} steen ${v.steen.toFixed(1)} klei ${v.klei.toFixed(1)} munt ${s.munten.toFixed(0)} cellen ${s.cellen.size} werk ${E.werkers(s).toFixed(1)}/${E.vraag(s,3).toFixed(1)} eff ${s.eff?.toFixed(2)} wat ${E.waterZomer(s).toFixed(0)} paden ${s.log.at(-1)?.paden} wegen ${s.log.at(-1)?.wegen} toegang ${E.handelsToegang(s).toFixed(2)} geb ${Object.keys(s.gebouwen).join(',')}`); } E.seizoen(s); }
console.log(s.kroniek.map(k => k.jaar + ': ' + k.wat).join('\n'));
