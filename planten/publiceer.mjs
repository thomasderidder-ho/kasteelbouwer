/* Zet de kijkpagina klaar om te publiceren: volgt alle verwijzingen vanaf planten.html en kopieert enkel wat nodig is.
   In het artifact staan geen omleidingen (importmap) maar korte doorverwijsbestanden.   node planten/publiceer.mjs <uitmap> */
import fs from 'fs'; import path from 'path';
const W = path.resolve(import.meta.dirname, '..'), uit = path.resolve(process.argv[2]), DOOR = { 'kern/js/landdata.js': './jaar1/landdata.js', 'ronde/js/land.js': '../../kern/js/jaar1/land.js', 'ronde/js/beeld.js': '../../kern/js/jaar1/beeld.js' };
const klaar = new Set(), schrijf = (n, t) => { const p = path.join(uit, n); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
/* wat de viewer nooit vraagt: plantenlijsten van andere eilanden, gezichten van andere mensen */
const WEG = /plantdata-(vol|licht|kruid-vol|kruid-licht)\.js$|js\/(jaar1\/)?plantdata-leef\.js$|js\/(plantdata|kust\/spat|kust\/rimpel|jaar1\/grot|kamp\/gang|maaivolk)\.js$|mens\/kopr?-.*\.webp$/, HOUD = /kopr?-man\.webp$/;
function volg(n) { if (klaar.has(n) || (WEG.test(n) && !HOUD.test(n))) return; klaar.add(n); /* de viewer kent geen spelers, dus ook geen onderdelen per speler */ if (n === 'ronde/js/plugins.js') return schrijf(n, 'export const aan = () => false, antwoord = () => null;\n'); if (DOOR[n]) { schrijf(n, `export * from '${DOOR[n]}';\n`); return volg(path.posix.join(path.posix.dirname(n), DOOR[n])); } const t = fs.readFileSync(path.join(W, n)); schrijf(n, t); if (!n.endsWith('.js')) return;
  for (const m of String(t).matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+\.js)['"]/g)) volg(path.posix.join(path.posix.dirname(n), m[1])); }
let h = fs.readFileSync(path.join(W, 'planten.html'), 'utf8'); h = h.replace(/,"\.\/kern\/js\/landdata\.js.*?(?=\}\}<\/script>)/, ''); schrijf('index.html', h);
for (const n of ['kern/js/kern.js', 'planten/js/schik.js', 'planten/js/pagina.js', 'planten/stijl.css', 'modellen/stijl.css', ...['plek', 'land', 'plantdata-leef'].map(x => `kern/js/eilanden/tuin/${x}.js`)]) volg(n); for (const m of ['kern/mens']) for (const f of fs.readdirSync(path.join(W, m))) volg(m + '/' + f);
console.log([...klaar].sort().join('\n'));
