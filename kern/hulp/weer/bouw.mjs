/* Bouwt de weerpagina van jaar 1: het echte kamp, met knoppen voor acht weertypes en voor nu / proef / streefbeeld. Vertrekt van de meetpagina, die hetzelfde spel in weinig bestanden zet.
   node kern/hulp/weer/bouw.mjs <map waar esbuild staat> <uit> */
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const HIER = fileURLToPath(new URL('./', import.meta.url)), [NM, uit] = process.argv.slice(2), D = path.resolve(uit) + '/';
execFileSync('node', [HIER + '../meting/bouw.mjs', NM, uit], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, EEN_EILAND: '1' } });
/* alles in één bestand in plaats van 150 stukjes: de pagina heeft toch alles nodig */
await createRequire(path.resolve(NM) + '/')('esbuild').build({ stdin: { contents: "import './kern.js'; import './scherm.js';", resolveDir: D + 'js' }, bundle: true, format: 'esm', target: 'esnext', outfile: D + 'spel.js', minifyWhitespace: true, charset: 'utf8', legalComments: 'none', logLevel: 'error', plugins: [{ name: 'buiten', setup(b) { b.onResolve({ filter: /^three$|plantdata-/ }, a => ({ path: a.path, external: true })); } }] });
for (const f of fs.readdirSync(D + 'js')) if (!f.startsWith('plantdata-')) fs.rmSync(D + 'js/' + f); fs.renameSync(D + 'spel.js', D + 'js/spel.js');
fs.rmSync(D + 'meet.js'); fs.copyFileSync(HIER + 'staat.json', D + 'staten.json'); fs.copyFileSync(HIER + 'weer.js', D + 'weer.js'); fs.copyFileSync(HIER + 'weer.css', D + 'weer.css'); fs.cpSync(HIER + 'streefbeeld', D + 'streefbeeld', { recursive: true });
let h = fs.readFileSync(D + 'index.html', 'utf8'); const wissel = (a, b) => { const o = h; h = h.replace(a, () => b); if (o === h) throw Error('niet gevonden: ' + a); };
wissel(/<title>.*?<\/title>/, '<title>Weer in het kamp</title>');
wissel(/<meta name="claude:search" content="[^"]*">/, '<meta name="claude:search" content="Interactieve proef met het weer in het kamp van jaar 1. Je wisselt tussen lente, hitte, herfst, mist, regen, na de bui, wind en sneeuw, kijkt vrij rond en vergelijkt het spel nu met de proef en het streefbeeld. Ook: seizoenen, sfeer, weertypes.">');
wissel("window.__sleutel = 'meting-jaar-1'; window.__q = 'test&zaad=3'; window.__meet = true;", "window.__sleutel = 'weer-jaar-1'; window.__q = 'test&zaad=1';");
wissel(/<style>#meet.*<script type="module" src="\.\/meet\.js"><\/script>/s, `<link rel="stylesheet" href="./weer.css">
<div id="doel" hidden><img alt=""></div><canvas id="vloei" aria-hidden="true"></canvas>
<main id="weer"><div id="wKop"><h1>Weer in het kamp</h1><p id="wUitleg" role="status">Het kamp laadt.</p></div>
<div id="wBalk"><div id="wModus" role="group" aria-label="Wat je ziet"></div><div id="wSoorten" role="group" aria-label="Weer"></div></div></main>
<script type="module" src="./weer.js"></script>`);
fs.writeFileSync(D + 'index.html', h);
const L = []; (function loop(d) { for (const e of fs.readdirSync(D + d, { withFileTypes: true })) e.isDirectory() ? loop(d + e.name + '/') : L.push([d + e.name, fs.statSync(D + d + e.name).size]); })(''); console.log(L.length, 'bestanden', (L.reduce((a, l) => a + l[1], 0) / 1e6).toFixed(1), 'MB');
