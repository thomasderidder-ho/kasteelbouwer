/* Bouwt de kijkpagina van het eiland Schuine lagen: node kern/hulp/kijk/bouw.mjs <esbuild-map> <uitmap>. Eerst planten.mjs naar dezelfde uitmap */
import fs from 'fs'; import path from 'path'; import { pathToFileURL, fileURLToPath } from 'url';
const [, , ES, UIT] = process.argv, { build } = await import(pathToFileURL(ES + '/node_modules/esbuild/lib/main.js')), W = fileURLToPath(new URL('../../../', import.meta.url)), H = W + 'kern/hulp/kijk/';
const ANDERS = { 'kern/js/landdata.js': 'kern/js/jaar1/landdata.js', 'ronde/js/land.js': 'kern/js/jaar1/land.js', 'ronde/js/beeld.js': 'kern/js/jaar1/beeld.js', 'ronde/js/werken.js': 'kern/js/jaar1/werken.js', 'ronde/js/geluid.js': 'kern/js/jaar1/geluid.js' };
const vervang = (t, a, b) => { if (!t.includes(a)) throw Error('niet gevonden: ' + a); return t.replace(a, () => b); };
const wissel = { name: 'wissel', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', external: true })); b.onResolve({ filter: /^planten-/ }, a => ({ path: `../${a.path}`, external: true }));
  b.onResolve({ filter: /^\./ }, a => { const n = path.relative(W, path.resolve(a.resolveDir, a.path)); if (ANDERS[n]) return { path: W + ANDERS[n] }; });
  b.onLoad({ filter: /js\/eilanden\/nu\.js$/ }, a => { let t = fs.readFileSync(a.path, 'utf8'); t = vervang(t, '`./${NAAM}/plek.js`', "'./schuin/plek.js'"); t = vervang(t, "import(`./${NAAM}/${soort}${KANT && soort.startsWith('plantdata') ? '-' + KANT : ''}.js`)", "({ 'plantdata-vol': () => import('planten-vol.js'), 'plantdata-licht': () => import('planten-licht.js'), 'plantdata-leef': () => import('./schuin/plantdata-leef-A.js'), land: () => import('./schuin/land.js') })[soort]()"); return { contents: t, loader: 'js', resolveDir: path.dirname(a.path) }; }); } };
fs.rmSync(UIT + '/js', { recursive: true, force: true });
const r = await build({ entryPoints: { kijk: H + 'kijk.js' }, bundle: true, splitting: true, format: 'esm', outdir: UIT + '/js', chunkNames: 'deel-[name]-[hash]', target: 'esnext', minifyWhitespace: true, charset: 'utf8', legalComments: 'none', plugins: [wissel], metafile: true });
fs.copyFileSync(H + 'index.html', UIT + '/index.html'); for (const [n, o] of Object.entries(r.metafile.outputs)) console.log(n, Math.round(o.bytes / 1024) + ' kB');
