/* Bouwt de kijkpagina met de uitgewerkte eilanden: node kern/hulp/kijk/bouw.mjs <esbuild-map> <uitmap>. Eerst planten.mjs per eiland naar dezelfde uitmap, en beeld/<eiland>.jpg voor de keuzelijst */
import fs from 'fs'; import path from 'path'; import { pathToFileURL, fileURLToPath } from 'url';
const [, , ES, UIT] = process.argv, { build } = await import(pathToFileURL(ES + '/node_modules/esbuild/lib/main.js')), W = fileURLToPath(new URL('../../../', import.meta.url)), H = W + 'kern/hulp/kijk/', NAMEN = Object.keys((await import('./eilanden.js')).EILANDEN);
const ANDERS = { 'kern/js/landdata.js': 'kern/js/jaar1/landdata.js', 'ronde/js/land.js': 'kern/js/jaar1/land.js', 'ronde/js/beeld.js': 'kern/js/jaar1/beeld.js', 'ronde/js/werken.js': 'kern/js/jaar1/werken.js', 'ronde/js/geluid.js': 'kern/js/jaar1/geluid.js' };
const vervang = (t, a, b) => { if (!t.includes(a)) throw Error('niet gevonden: ' + a); return t.replace(a, () => b); };
const wissel = { name: 'wissel', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', external: true }));
  b.onResolve({ filter: /^\./ }, a => { const n = path.relative(W, path.resolve(a.resolveDir, a.path)); if (ANDERS[n]) return { path: W + ANDERS[n] }; });
  /* in het spel staan de ruïnes nog uit; hier zijn ze te bekijken op de eilanden waar ze al in de nieuwe methode gemaakt zijn */
  b.onLoad({ filter: /js\/eilanden\/ruineplan\.js$/ }, a => ({ contents: vervang(fs.readFileSync(a.path, 'utf8'), 'const AANGEZET = false', "const AANGEZET = NAAM === 'schuin'"), loader: 'js' }));
  b.onLoad({ filter: /js\/eilanden\/nu\.js$/ }, a => { let t = fs.readFileSync(a.path, 'utf8'); const per = (kop, f) => `({ ${kop.map(n => `${n}: () => ${f(n)}`).join(', ')} })[NAAM]()`;
    t = vervang(t, 'await import(`./${NAAM}/plek.js`)', 'await ' + per(NAMEN, n => `import('./${n}/plek.js')`));
    t = vervang(t, "import(`./${NAAM}/${soort}${KANT && soort.startsWith('plantdata') ? '-' + KANT : ''}.js`)", `({ 'plantdata-vol': () => import(new URL('../planten-vol-' + NAAM + '.js', import.meta.url).href), 'plantdata-licht': () => import(new URL('../planten-licht-' + NAAM + '.js', import.meta.url).href), 'plantdata-leef': () => ${per(NAMEN, n => `import('./${n}/plantdata-leef-A.js')`)}, land: () => ${per(NAMEN, n => `import('./${n}/land.js')`)} })[soort]()`); return { contents: t, loader: 'js', resolveDir: path.dirname(a.path) }; }); } };
fs.rmSync(UIT + '/js', { recursive: true, force: true });
const r = await build({ entryPoints: { kijk: H + 'kijk.js', eilanden: H + 'eilanden.js' }, bundle: true, splitting: true, format: 'esm', outdir: UIT + '/js', chunkNames: 'deel-[name]-[hash]', target: 'esnext', minifyWhitespace: true, charset: 'utf8', legalComments: 'none', plugins: [wissel], metafile: true });
fs.copyFileSync(H + 'index.html', UIT + '/index.html'); for (const [n, o] of Object.entries(r.metafile.outputs)) console.log(n, Math.round(o.bytes / 1024) + ' kB');
