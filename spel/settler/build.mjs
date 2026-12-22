// Bouwt dist/: index.html, js/settler.js, js/werf.js, js/boek.js, js/wereld/* (spoor 1) en js/eco/* (simulatie), met herschreven paden.
// Alle paden zijn relatief aan de repository: node spel/settler/build.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(ROOT, '../..'), D = ROOT + '/' + (process.argv[2] || 'dist');
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D + '/js/wereld', { recursive: true }); fs.mkdirSync(D + '/js/eco', { recursive: true });
fs.copyFileSync(ROOT + '/index.html', D + '/index.html');
for (const f of ['settler.js', 'werf.js', 'boek.js', 'opslag.js', 'kaart.js']) fs.copyFileSync(ROOT + '/js/' + f, D + '/js/' + f);
const WS = REPO + '/wereld/js/';
for (const f of ['beeld.js', 'world.js', 'render.js', 'weer.js', 'audio.js', 'muziek.js', 'boot.js', 'bouwplaats.js', 'ingreep.js', 'figuur.js', 'groei.js', 'publiek.js', 'bouwwijze.js', 'bouwmatrix.js']) fs.copyFileSync(WS + f, D + '/js/wereld/' + f);
for (const f of ['eco.js', 'bouw.js', 'bots.js', 'wegen.js', 'plekken.js', 'kunde.js', 'spel.js', 'bewaar.js', 'queesten.js', 'handel.js', 'werkplaats.js', 'kalender.js', 'gaard.js', 'handen.js', 'gezinnen.js', 'dorpsbouw.js', 'upgrades.js']) {
  const t = fs.readFileSync(REPO + '/spel/eco/' + f, 'utf8').replaceAll('../../wereld/js/', '../wereld/');
  fs.writeFileSync(D + '/js/eco/' + f, t);
}
// alle imports moeten bestaan
let mis = 0;
for (const dir of ['/js', '/js/wereld', '/js/eco']) for (const f of fs.readdirSync(D + dir).filter(x => x.endsWith('.js'))) {
  const t = fs.readFileSync(D + dir + '/' + f, 'utf8');
  for (const m of t.matchAll(/from\s+'(\.[^']+)'/g)) if (!fs.existsSync(path.resolve(D + dir, m[1]))) { mis++; console.log('ONTBREEKT', dir + '/' + f, m[1]); }
  for (const m of t.matchAll(/import\('(\.[^']+)'\)/g)) if (!fs.existsSync(path.resolve(D + dir, m[1]))) { mis++; console.log('ONTBREEKT (dyn)', dir + '/' + f, m[1]); }
}
console.log(mis ? `dist met ${mis} ontbrekende imports` : 'dist klaar'); if (mis) process.exit(1);
