/* Zet de kijkpagina klaar om te publiceren: volgt alle verwijzingen vanaf modellen.html en kopieert enkel wat nodig is.
   In het artifact staan geen omleidingen (importmap) maar korte doorverwijsbestanden.   node modellen/publiceer.mjs <uitmap> */
import fs from 'fs'; import path from 'path';
const W = path.resolve(import.meta.dirname, '..'), uit = path.resolve(process.argv[2]), DOOR = { 'kern/js/landdata.js': './jaar1/landdata.js', 'ronde/js/land.js': '../../kern/js/jaar1/land.js', 'ronde/js/beeld.js': '../../kern/js/jaar1/beeld.js' };
const klaar = new Set(), schrijf = (n, t) => { const p = path.join(uit, n); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
function volg(n) { if (klaar.has(n)) return; klaar.add(n); if (DOOR[n]) { schrijf(n, `export * from '${DOOR[n]}';\n`); return volg(path.posix.join(path.posix.dirname(n), DOOR[n])); } const t = fs.readFileSync(path.join(W, n)); schrijf(n, t); if (!n.endsWith('.js')) return;
  for (const m of String(t).matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+\.js)['"]/g)) volg(path.posix.join(path.posix.dirname(n), m[1])); }
let h = fs.readFileSync(path.join(W, 'modellen.html'), 'utf8'); h = h.replace(/,"\.\/kern\/js\/landdata\.js.*?(?=\}\}<\/script>)/, ''); schrijf('index.html', h);
for (const n of ['kern/js/kern.js', 'modellen/js/pagina.js', 'modellen/stijl.css']) volg(n); for (const m of ['kern/mens', 'kern/dier']) for (const f of fs.readdirSync(path.join(W, m))) volg(m + '/' + f);
console.log([...klaar].sort().join('\n'));
