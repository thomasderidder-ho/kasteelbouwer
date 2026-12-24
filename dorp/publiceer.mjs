/* Zet de dorpsproef klaar om te publiceren: volgt alle verwijzingen vanaf dorpsproef.html en kopieert enkel wat nodig is.
   In het artifact bestaan geen omleidingen: de vervangen kernbestanden worden doorverwijzers, het origineel heet daar *_oud.js.   node dorp/publiceer.mjs <uitmap> */
import fs from 'fs'; import path from 'path';
const W = path.resolve(import.meta.dirname, '..'), uit = path.resolve(process.argv[2]), DOOR = { 'kern/js/landdata.js': './jaar1/landdata.js', 'kern/js/kuilen.js': '../../dorp/js/kuilen.js', 'kern/js/corsica.js': '../../dorp/js/gesteente.js', 'kern/js/plantdata.js': '../../dorp/js/plantdata.js', 'kern/js/jaar1/plek.js': '../../../dorp/js/plek.js', 'kern/js/jaar1/grot.js': '../../../dorp/js/grot.js' };
const klaar = new Set(), schrijf = (n, t) => { const p = path.join(uit, n); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
function volg(n) { if (klaar.has(n)) return; klaar.add(n); if (DOOR[n]) { schrijf(n, `export * from '${DOOR[n]}';\n`); return volg(path.posix.join(path.posix.dirname(n), DOOR[n])); }
  const bron = path.join(W, n.replace(/_oud\.js$/, '.js')); if (!n.endsWith('.js')) return schrijf(n, fs.readFileSync(bron)); const t = fs.readFileSync(bron, 'utf8').replace(/\.js\?oud/g, '_oud.js'); schrijf(n, t);
  for (const m of t.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+\.js)['"]/g)) volg(path.posix.join(path.posix.dirname(n), m[1])); }
schrijf('index.html', fs.readFileSync(path.join(W, 'dorpsproef.html'), 'utf8').replace(/,"\.\/kern\/js\/landdata\.js.*?(?=\}\}<\/script>)/, ''));
for (const n of ['dorp/js/pagina.js', 'dorp/pagina.css']) volg(n); for (const f of fs.readdirSync(path.join(W, 'kern/mens'))) volg('kern/mens/' + f); for (const f of fs.readdirSync(path.join(W, 'kern/dier'))) volg('kern/dier/' + f);
console.log([...klaar].sort().join('\n'));
