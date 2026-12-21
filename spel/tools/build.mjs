// Bouwt de artifacts in dist/: proef (stijlproeven) en spel.
import fs from 'fs';
const which = process.argv[2] || 'proef';
const out = `dist/${which}`; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out + '/js', { recursive: true });
const html = which === 'proef' ? 'proef.html' : which === 'wereld' ? 'wereld.html' : 'index.html';
fs.copyFileSync(html, out + '/index.html');
const ONLY = which === 'spel' ? ['audio.js', 'core.js', 'hint.js', 'leven.js', 'reactie.js', 'levels.js', 'levels_oliver.js', 'levels_klaus.js', 'siteview.js', 'spel.js', 'voxelize.js', 'worldgen.js'] : null;
for (const f of fs.readdirSync('src')) if (f.endsWith('.js') && (!ONLY || ONLY.includes(f))) fs.copyFileSync('src/' + f, out + '/js/' + f);
console.log('gebouwd', out, fs.readdirSync(out + '/js').join(' '));
// de bewezen minima en oplossingen als module (de oplosser schrijft levels.meta.json)
fs.writeFileSync(out + '/js/meta.js', 'export default ' + fs.readFileSync('src/levels.meta.json', 'utf8') + ';\n');
