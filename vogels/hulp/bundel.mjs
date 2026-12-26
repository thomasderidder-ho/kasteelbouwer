/* Eén bestand voor de vogelpagina.   node vogels/hulp/bundel.mjs <pad naar map met node_modules> <uit.html> [proef]
   stof.js (het hele eiland) wordt vervangen door stof-licht.js */
import fs from 'fs'; import path from 'path';
const W = path.resolve(import.meta.dirname, '../..'), N = path.resolve(process.argv[2]), uit = process.argv[3], proef = process.argv[4], { build } = await import(N + '/node_modules/esbuild/lib/main.js');
const wissel = { name: 'wissel', setup(b) { b.onResolve({ filter: /stof\.js$/ }, () => ({ path: path.join(W, 'vogels/stof-licht.js') })); } };
const r = await build({ entryPoints: [path.join(W, proef ? 'vogels/hulp/proef.js' : 'vogels/pagina.js')], bundle: true, write: false, format: 'esm', target: 'es2022', charset: 'utf8', minify: !proef, legalComments: 'none', nodePaths: [N + '/node_modules'], plugins: [wissel] });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
if (proef) fs.writeFileSync(uit, `<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0;background:#888}canvas{display:block}</style><canvas id="doek"></canvas><script type="module">${js}</script>`);
else { const h = fs.readFileSync(path.join(W, 'vogels.html'), 'utf8'), css = fs.readFileSync(path.join(W, 'vogels/stijl.css'), 'utf8'); fs.writeFileSync(uit, h.replace('<link rel="stylesheet" href="./vogels/stijl.css">', () => `<style>${css}</style>`).replace('<script type="module" src="./vogels/pagina.js"></script>', () => `<script type="module">${js}</script>`)); }
console.log(uit, Math.round(fs.statSync(uit).size / 1024) + ' kB');
