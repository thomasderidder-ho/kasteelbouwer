/* Bewaakt de vaste regel van kern/js/lod.js: de spelregels weten niets van toestel, afstand of beeld, zodat een spel op elk toestel hetzelfde verloopt.
   node ronde/hulp/lod-proef.mjs   (enkele seconden)
   1. geen enkel regelbestand (alles wat jaar.js inlaadt) laadt lod.js, beeld, geluid of three.js in, of gebruikt Math.random, een klok of de camera
   2. drie keer hetzelfde seizoen spelen, telkens als een ander toestel, geeft precies dezelfde stand
   3. lod.js zelf: grenzen lopen op, een lichter toestel krijgt nooit meer dan een zwaarder, en wie rond een grens beweegt, springt niet heen en weer */
import fs from 'node:fs'; import path from 'node:path'; import { registerHooks } from 'node:module'; import { fileURLToPath } from 'node:url';
const W = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'); let fout = 0; const eis = (ok, t) => { if (!ok) { fout++; console.log('FOUT', t); } };
const zien = new Map(), leeg = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
(function loop(f, van) { if (zien.has(f)) return; const s = leeg(fs.readFileSync(f, 'utf8')); zien.set(f, van); for (const m of s.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) { if (!m[1].startsWith('.')) { eis(false, `${path.relative(W, f)} laadt ${m[1]} in`); continue; } loop(path.resolve(path.dirname(f), m[1]), f); } })(path.join(W, 'ronde/js/jaar.js'));
for (const f of zien.keys()) { const n = path.relative(W, f), s = leeg(fs.readFileSync(f, 'utf8')); eis(!/lod\.js$|beeld|geluid|kern\.js$/.test(n), `${n} hoort bij beeld of geluid, maar de regels laden het in`); for (const [r, t] of [[/Math\.random/, 'eigen toeval'], [/performance\.now|Date\.now|new Date/, 'een klok'], [/KERN\.|\bcamera\b|\.kwal\b/, 'de camera of het toestel']]) eis(!r.test(s), `${n} gebruikt ${t}`); }
console.log(zien.size, 'regelbestanden nagekeken');

globalThis.__jaar1 = globalThis.__corsica = true; registerHooks({ resolve(s, c, v) { const r = v(s, c); return r.url.endsWith('/ronde/js/land.js') ? { ...r, url: 'file://' + W + '/kern/js/jaar1/land.js' } : r; } });
const { maakLod, GRENS, TOESTELLEN } = await import('../../kern/js/lod.js'), Q = await import('../js/jaar.js');
const speel = toestel => { const L = maakLod(toestel), R = Q.nieuw(5); for (let i = 0; i < 1500; i++) { L.zetDruk((i % 7) / 7); L.begin({ matrixWorld: { elements: new Float32Array(16) }, fov: 34, zoom: 1 }); if (R.fase === 'kiezen') Q.kiesKamp(R, 'eik'); Q.stap(R, .1); for (const w of R.wie) L.niveau('mens', L.afstand(w.x, 0, w.z)); } return JSON.stringify(Q.inpakken(R)); };
const [a, b, c] = TOESTELLEN.map(speel); eis(a === b && b === c, 'hetzelfde spel verloopt anders per toestel'); console.log('zelfde spel op drie toestellen:', a === b && b === c ? 'gelijk' : 'VERSCHILLEND', `(${a.length} tekens)`);

for (const s in GRENS) { TOESTELLEN.forEach((t, i) => { const g = GRENS[s][t]; eis(g[0] <= g[1] && g[1] <= g[2], `${s} ${t}: grenzen lopen niet op`); if (i) GRENS[s][TOESTELLEN[i - 1]].forEach((v, k) => eis(g[k] <= v, `${s}: ${t} krijgt meer dan ${TOESTELLEN[i - 1]}`)); });
  const L = maakLod('midden'), g = L.grens(s)[0]; let n = L.niveau(s, g * .9), wissels = 0; for (let i = 0; i < 200; i++) { const m = L.niveau(s, g * (1.03 + .05 * Math.sin(i)), n); if (m !== n) wissels++; n = m; } eis(wissels <= 1, `${s}: springt ${wissels} keer heen en weer`); }
console.log(fout ? fout + ' fouten' : 'in orde'); process.exit(fout ? 1 : 0);
