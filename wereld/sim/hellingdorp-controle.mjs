/* Controle van het hellingdorp zonder scherm: telt fouten per laag. node wereld/sim/hellingdorp-controle.mjs [aantal zaden] [huizen]
   Terrein: het echte reliëf van enkele eilanden (plekken met helling .33-.5 boven zee). */
import { generateWorld } from '../js/world.js';
import { maakPlan, volgorde, vulDorp, S, LOOP, MOD } from '../js/hellingdorp.js';
import { controle } from '../js/hellingdorp-controle.js';
const ZADEN = +process.argv[2] || 3, NH = (process.argv[3] || '1,6,16,34').split(',').map(Number), PLEK = [[12, 399, 163], [3, 337, 252], [5, 273, 148], [2, 378, 270], [14, 568, 357], [6, 295, 187], [4, 252, 397]];
const tot = {}; let n = 0; for (const [seed, x, z] of PLEK.filter((_, i) => !process.env.DEEL || i % 3 == process.env.DEEL)) { const W = generateWorld(seed, { natuur: true });
  const hoogte = (x, z) => { let s = 0, w = 0; const r0 = Math.round(z / (3 * Math.sqrt(3) / 2)), c0 = Math.round(x / 3); for (let r = r0 - 3; r <= r0 + 3; r++) for (let c = c0 - 3; c <= c0 + 3; c++) { if (r < 0 || c < 0 || r >= W.H || c >= W.W) continue; const i = r * W.W + c, g = Math.exp(-((W.cx(i) - x) ** 2 + (W.cz(i) - z) ** 2) / 16); s += g * W.hm[i]; w += g; } return w ? s / w : -3; };
  for (let q = 1; q <= ZADEN; q++) { const plan = maakPlan({ hoogte, midden: [x, z], seed: seed * 100 + q }); for (const h of NH) { const D = vulDorp(plan, volgorde(plan, h).map(k => ({ kavel: k, stadium: 2 }))), C = controle(D); n++; const r = Object.entries(C.fout).filter(([, l]) => l.length); for (const [k, l] of r) tot[k] = (tot[k] || 0) + l.length; if (process.argv[4]) console.log(`eiland ${seed} zaad ${q} huizen ${D.huizen.length}: ` + (r.map(([k, l]) => `${k} ${l.length} ${JSON.stringify(l.slice(0, 3))}`).join(' | ') || 'schoon')); } } }
console.log(`${n} dorpen; fouten: ${JSON.stringify(tot)}`);
