// Bouwt dist/: index.html, js/settler.js, js/werf.js, js/wereld/* (spoor 1) en js/eco/* (simulatie), met herschreven paden.
import fs from 'fs'; import path from 'path';
const ROOT = '/home/user/kasteel/settler', D = ROOT + '/dist';
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D + '/js/wereld', { recursive: true }); fs.mkdirSync(D + '/js/eco', { recursive: true });
fs.copyFileSync(ROOT + '/index.html', D + '/index.html');
for (const f of ['settler.js', 'werf.js', 'boek.js']) fs.copyFileSync(ROOT + '/js/' + f, D + '/js/' + f);
const WS = '/mnt/project-files/kasteel/wereld/js/';
for (const f of ['beeld.js', 'world.js', 'render.js', 'weer.js', 'audio.js', 'muziek.js', 'boot.js', 'bouwplaats.js', 'ingreep.js', 'figuur.js']) fs.copyFileSync(WS + f, D + '/js/wereld/' + f);
for (const f of ['eco.js', 'bouw.js', 'bots.js', 'wegen.js', 'plekken.js', 'kunde.js']) {
  const t = fs.readFileSync('/home/user/kasteel/eco/' + f, 'utf8').replaceAll(WS, '../wereld/');
  fs.writeFileSync(D + '/js/eco/' + f, t);
}
// alle imports moeten bestaan
for (const dir of ['/js', '/js/wereld', '/js/eco']) for (const f of fs.readdirSync(D + dir).filter(x => x.endsWith('.js'))) {
  const t = fs.readFileSync(D + dir + '/' + f, 'utf8');
  for (const m of t.matchAll(/from\s+'(\.[^']+)'/g)) if (!fs.existsSync(path.resolve(D + dir, m[1]))) console.log('ONTBREEKT', dir + '/' + f, m[1]);
  for (const m of t.matchAll(/import\('(\.[^']+)'\)/g)) if (!fs.existsSync(path.resolve(D + dir, m[1]))) console.log('ONTBREEKT (dyn)', dir + '/' + f, m[1]);
}
console.log('dist klaar');
