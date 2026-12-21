// Levelgenerator: zet bouwplaatsen uit volgens een reeks soorten, lost elke kandidaat op met de oplosser,
// en houdt alleen wat bewezen minimaal is, waar elk doel meetelt en waar willekeurig bouwen niet lukt.
// Gebruik: node tools/gen.mjs <oliver|klaus> [aantal] [startseed] [--time 30]
// Schrijft src/levels_<kind>.js (bouwplaatsen) en vult src/levels.meta.json aan.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { parseLevel, newState, runAll, runGoal, rng, dist, nb6, idx, bfs, cellXZ } from '../src/core.js';
import { exportLevel } from './export.mjs';
import { verify } from './verify.mjs';

const args = process.argv.slice(2);
const kind = args[0] || 'oliver', K = kind === 'klaus';
const tl = args.includes('--time') ? +args[args.indexOf('--time') + 1] : 30;
const seed0 = +(args[2] || (K ? 5000 : 1000));

/* ---------- de reeks: welke soort bouwplaats op welke plaats ---------- */
const PLAN = K ? [
  ['muur', 'poort'], ['ladder'], ['muur', 'poort', 'storm'], ['ladder', 'poort'], ['nacht', 'poort'],
  ['beek', 'poort'], ['uitkijk'], ['zicht', 'poort'], ['moeras', 'poort'], ['gracht'],
  ['ladder', 'nacht'], ['beek', 'nacht'], ['uitkijk', 'poort'], ['zicht', 'storm', 'poort'], ['gracht', 'poort'],
  ['ladder', 'poort', 'storm'], ['moeras', 'nacht'], ['beek', 'uitkijk'], ['ladder', 'zicht'], ['gracht', 'nacht'],
  ['ladder', 'beek', 'poort'], ['uitkijk', 'nacht', 'poort'], ['ladder', 'gracht'], ['moeras', 'zicht', 'poort'],
] : [
  ['muur'], ['muur'], ['poort'], ['muur'], ['poort'], ['nacht'], ['poort'], ['beek'], ['storm'], ['nacht'],
  ['zicht'], ['uitkijk'], ['moeras'], ['beek'], ['zicht'], ['storm'], ['uitkijk'],
];
const want = +(args[1] || PLAN.length);

const NAMEN = K ? ['De Valkenrots', 'Kaap Zoutwind', 'Het Cederfort', 'De Zwarte Kloof', 'De Wachttoren van Ras', 'Het Schapenplateau', 'De Kalkrug', 'De Doornenpas', 'Het Ruïnefort', 'De Tweelingrots', 'De Vijgenvesting', 'Het Arendsnest', 'De Rode Helling', 'De Bronburcht', 'Het Molenfort', 'De Zandstenen Kam', 'De Hoge Haven', 'De Uilenrots', 'De Olijfvesting', 'Het Zoutpad', 'De Pijnboomrug', 'De Stille Kaap', 'Het Herdersfort', 'De Laatste Rots']
  : ['De Geitenrots', 'Het Olijfpad', 'De Kleine Heuvel', 'De Vijgenboom', 'Het Herdersdorp', 'De Lantaarnrots', 'Het Bronnetje', 'Over het water', 'De Windrots', 'De Avondwacht', 'De Weg naar zee', 'De Uitkijk', 'De Zachte Grond', 'De Brede Beek', 'Reizigers', 'Storm op zee', 'De Hoge Toren'];
const INTRO = {
  muur: 'Rovers zoeken een weg naar boven. Sluit elke helling af.',
  poort: 'De herders moeten naar binnen. De rovers niet.',
  nacht: 'Het wordt donker. Zorg voor licht bij de poort.',
  beek: 'De herders wonen aan de overkant van de beek.',
  storm: 'Er komt wind uit zee. Bouw stevig.',
  zicht: 'Reizigers zoeken de poort. Ze moeten ze zien vanaf de weg.',
  uitkijk: 'De wachter wil ver kijken. Bouw een toren die het rode vaandel ziet.',
  ladder: 'Deze rovers dragen korte ladders. Eén laag houdt ze niet tegen.',
  gracht: 'De molen heeft water nodig. Graaf vanaf de rivier.',
  moeras: 'Aan de voet van de rots is de grond zacht.',
};

/* ---------- één bouwplaats uitzetten ---------- */
function make(seed, arch, stage = 0) {
  const R = rng(seed), has = a => arch.includes(a);
  const W = K ? R.int(11, 13) : R.int(9, 10), H = K ? R.int(10, 11) : R.int(8, 9), N = W * H, L = { W, H, N };
  const ch = Array(N).fill('.'), lev = Array(N).fill(0);
  const xy = i => [i % W, i / W | 0], border = i => { const [x, y] = xy(i); return x === 0 || y === 0 || x === W - 1 || y === H - 1; };
  // rivier eerst (als band), zodat de rots er niet op komt
  const riverSide = has('beek') || has('gracht') ? (R() < .5 ? 'onder' : 'boven') : null;
  const yr = riverSide === 'onder' ? H - 3 : riverSide === 'boven' ? 2 : -9;
  // rots met het binnenplein
  const cy = riverSide === 'onder' ? Math.floor(H / 2) - 1 : riverSide === 'boven' ? Math.floor(H / 2) + 1 : Math.floor(H / 2) + R.int(-1, 0);
  const C = idx(L, Math.floor(W / 2) + R.int(-1, 1), cy);
  const Rp = K ? R.range(1.7, 2.4) : R.range(1.2, 1.5) + stage * .5;
  for (let i = 0; i < N; i++) { const d = dist(L, i, C) + R.range(-.4, .4); if (d <= Rp) lev[i] = 2; if (K && R() < .5 && d <= Rp - 1.5) lev[i] = 3; }
  // hellingen: een paar randcellen één terras lager, de rest is klif
  const ring = []; for (let i = 0; i < N; i++) if (lev[i] === 0 && nb6(L, i).some(j => lev[j] >= 2)) ring.push(i);
  // hellingen in bogen: een deel van de rand ligt één terras lager (beklimbaar), de rest is klif
  const ang = i => { const [x, z] = cellXZ(i % W, i / W | 0), [cx0, cz0] = cellXZ(C % W, C / W | 0); return Math.atan2(z - cz0, x - cx0); };
  ring.sort((a, b) => ang(a) - ang(b));
  const frac = K ? R.range(.3, .6) : (has('muur') ? .32 : .18) + stage * .4, nArc = K ? R.int(1, 3) : R.int(1, 2), per = Math.max(1, Math.round(ring.length * frac / nArc));
  for (let k = 0; k < nArc; k++) { const s0 = R.int(0, ring.length - 1); for (let t = 0; t < per; t++) lev[ring[(s0 + t) % ring.length]] = 1; }
  // heuveltjes elders
  for (let k = 0; k < (K ? 2 : 1); k++) { const c = R.int(0, N - 1); if (dist(L, c, C) < Rp + 3) continue; for (const j of [c, ...nb6(L, c)]) if (lev[j] === 0 && R() < .7) lev[j] = 1; }
  // binnenplein en huis
  const top = []; for (let i = 0; i < N; i++) if (lev[i] >= 2) top.push(i);
  if (top.length < 3) return null;
  top.sort((a, b) => dist(L, a, C) - dist(L, b, C));
  const nV = K ? R.int(2, 4) : R.int(2, 3), V = top.slice(0, nV);
  for (const i of V) ch[i] = 'V';
  const hc = top.find(i => !V.includes(i) && nb6(L, i).some(j => V.includes(j)) && nb6(L, i).every(j => lev[j] >= 2));
  if (hc != null && R() < .7) ch[hc] = 'H';
  for (const i of top) if (ch[i] === '.' && nb6(L, i).some(j => lev[j] === 0) && R() < .35) ch[i] = '^';
  // rivier
  if (riverSide) {
    let y = yr;
    for (let x = 0; x < W; x++) { const i = idx(L, x, y); if (lev[i]) return null; ch[i] = '~'; if (R() < .2 && x < W - 1) { const y2 = Math.max(1, Math.min(H - 2, y + (R() < .5 ? -1 : 1))); if (Math.abs(y2 - yr) <= 1 && !lev[idx(L, x, y2)]) { y = y2; ch[idx(L, x, y)] = '~'; } } }
  }
  // bomen en blokken
  for (let i = 0; i < N; i++) if (ch[i] === '.' && !lev[i]) {
    if (border(i) && R() < .5) ch[i] = 'T';
    else if (!border(i) && dist(L, i, C) > Rp + 2 && R() < .07) ch[i] = R() < .7 ? 'T' : 'o';
  }
  const free = i => ch[i] === '.' && !lev[i];
  const onSide = (i, side) => { const [x, y] = xy(i); return side === 'boven' ? y === 0 : side === 'onder' ? y === H - 1 : side === 'links' ? x === 0 : x === W - 1; };
  // rovers aan de rand, aan de kant van de rots weg van de rivier
  const eSide = riverSide === 'onder' ? 'boven' : riverSide === 'boven' ? 'onder' : R.pick(['boven', 'links', 'rechts']);
  const eC = []; for (let i = 0; i < N; i++) if (onSide(i, eSide) && free(i) && !border(i + 0) || (onSide(i, eSide) && free(i))) eC.push(i);
  const eCand = eC.filter(i => { const [x, y] = xy(i); return x > 0 && x < W - 1 && y >= 0; });
  if (!eCand.length) return null; const E = R.pick(eCand); ch[E] = 'E';
  // dorpelingen
  const P = [];
  if (has('poort') || has('beek') || has('storm') || has('moeras')) {
    const pSide = riverSide || (eSide === 'boven' ? 'onder' : eSide === 'links' ? 'rechts' : eSide === 'rechts' ? 'links' : 'boven');
    const cand = []; for (let i = 0; i < N; i++) { const [x, y] = xy(i); const ok = pSide === 'onder' ? y === H - 2 : pSide === 'boven' ? y === 1 : pSide === 'links' ? x === 1 : x === W - 2; if (ok && free(i) && x > 0 && x < W - 1 && y > 0 && y < H - 1 && dist(L, i, E) >= 4) cand.push(i); }
    const nP = K && R() < .5 ? 2 : 1;
    for (let k = 0; k < nP && cand.length; k++) { const i = cand.splice(R.int(0, cand.length - 1), 1)[0]; ch[i] = 'p'; P.push(i); }
    if (!P.length) return null;
  }
  // uitkijkpunt op de weg, rood vaandel, lantaarns
  if (has('zicht')) {
    const side = R.pick(['links', 'rechts'].filter(s => s !== eSide));
    const cand = []; for (let i = 0; i < N; i++) if (onSide(i, side) && (ch[i] === '.' || ch[i] === 'T') && !lev[i] && dist(L, i, E) >= 4) cand.push(i);
    if (!cand.length) return null; const w = R.pick(cand); ch[w] = 'W';
    // een weggetje een paar cellen landinwaarts
    let cur = w; for (let k = 0; k < 3; k++) { const nx = nb6(L, cur).filter(j => !lev[j] && (ch[j] === '.' || ch[j] === 'T')).sort((a, b) => dist(L, a, C) - dist(L, b, C))[0]; if (nx == null) break; ch[nx] = 'r'; cur = nx; }
  }
  if (has('uitkijk')) {
    const cand = []; for (let i = 0; i < N; i++) if (!border(i) && free(i) && dist(L, i, C) >= (K ? 5 : 4)) cand.push(i);
    if (!cand.length) return null; ch[R.pick(cand)] = 'X';
  }
  if (has('gracht')) {
    const riv = []; for (let i = 0; i < N; i++) if (ch[i] === '~') riv.push(i);
    const cand = []; for (let i = 0; i < N; i++) if (!border(i) && free(i)) { const d = Math.min(...riv.map(r => dist(L, i, r))); if (d >= 3 && d <= 5) cand.push(i); }
    if (!cand.length) return null; const xm = R.pick(cand); ch[xm] = 'X';
  }
  if (has('nacht')) {
    const cand = top.filter(i => ch[i] === '.' || ch[i] === '^').concat(ring.filter(i => free(i)));
    const nL = K ? R.int(1, 2) : 1;
    for (let k = 0; k < nL && cand.length; k++) { const i = cand.splice(R.int(0, cand.length - 1), 1)[0]; ch[i] = 'L'; }
  }
  if (has('moeras')) { let n = 0; for (let i = 0; i < N; i++) if (lev[i] === 1 && ch[i] === '.' && R() < .8) { ch[i] = 'm'; n++; } for (let i = 0; i < N; i++) if (!lev[i] && ch[i] === '.' && nb6(L, i).some(j => lev[j] >= 1) && R() < .5) { ch[i] = 'm'; n++; } if (!n) return null; }
  // doelen
  const goals = [{ t: 'indringers', ...(has('ladder') ? { klim: 1 } : {}) }];
  if (P.length) goals.push({ t: 'evacuatie' });
  if (has('storm')) goals.push({ t: 'storm' });
  if (has('zicht')) goals.push({ t: 'zicht' });
  if (has('uitkijk')) goals.push({ t: 'zicht', doel: 'uitkijk' });
  if (has('nacht')) goals.push(P.length ? { t: 'nacht', poort: false } : { t: 'nacht' });
  if (has('gracht')) goals.push({ t: 'gracht' });
  if (has('gracht') && !has('poort') && goals.length === 1) {/* gracht alleen met rovers: water of muur, aan jou de keuze */}
  const inv = { stenen: 40 };
  if (has('nacht')) inv.fakkel = 4;
  if (riverSide) inv.brug = 2;
  if (has('gracht')) inv.gracht = 14;
  if (has('moeras')) inv.fundering = 5;
  const rowStr = (arr, y) => (y & 1 ? ' ' : '') + arr.slice(y * W, y * W + W).join('');
  return {
    kind, seed, W, H, arch: arch.join('+'),
    map: Array.from({ length: H }, (_, y) => rowStr(ch, y)), elev: Array.from({ length: H }, (_, y) => rowStr(lev, y)),
    inv, goals, ...(has('nacht') ? { night: true } : {}),
  };
}

/* ---------- oplossen en keuren ---------- */
const solve = (def, extra = []) => JSON.parse(execFileSync('.venv/bin/python', ['tools/solve.py', '--time', String(tl), ...extra], { input: JSON.stringify(exportLevel(def)), maxBuffer: 1 << 26 }).toString());
function monkey(def, n = 300) {
  const lv = parseLevel(def), R = rng(1234); let win = 0; const zone = []; for (let i = 0; i < lv.N; i++) if (lv.zone[i] || lv.bridgeZone[i]) zone.push(i);
  const ops = ['poort', ...(lv.inv.gracht ? ['graven'] : []), ...(lv.inv.brug ? ['brug'] : []), ...(lv.inv.fakkel ? ['fakkel'] : []), ...(lv.inv.fundering ? ['palen'] : [])];
  for (let k = 0; k < n; k++) { const s = newState(lv); for (let t = 0; t < 600; t++) { const op = R() < .7 ? 'optrekken' : R.pick(ops); act(s, op, R.pick(zone)); } if (runAll(s).ok) win++; }
  return win / n;
}
import { act } from '../src/core.js';
const RANGE = K ? [6, 18] : [2, 9];
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',').map(Number) : null;
const out = [], meta = existsSync('src/levels.meta.json') ? JSON.parse(readFileSync('src/levels.meta.json', 'utf8')) : {};
let seed = seed0, tries = 0;
if (only && existsSync(`src/levels_${kind}.js`)) out.push(...(await import(`../src/levels_${kind}.js?x=${Date.now()}`)).default);
for (let n = 0; n < Math.min(want, PLAN.length); n++) {
  if (only && !only.includes(n + 1)) continue;
  const arch = PLAN[n]; let ok = false;
  for (let attempt = 0; attempt < 40 && !ok; attempt++) {
    seed++; tries++;
    const stage = n / PLAN.length, def = make(seed, arch, stage); if (!def) continue;
    const id = (K ? 'k' : 'g') + String(n + 1).padStart(2, '0');
    Object.assign(def, { id, title: NAMEN[n % NAMEN.length], intro: arch.map(a => INTRO[a]).filter((v, k, a) => a.indexOf(v) === k).join(' ') });
    let lv; try { lv = parseLevel(def); } catch (e) { continue; }
    if (runAll(newState(lv)).ok) continue;
    const r = solve(def); if (r.stones == null || !r.proven) continue;
    const lo = K ? RANGE[0] + Math.floor(stage * 5) : 3 + Math.floor(stage * 3);
    const work = r.stones + (arch.includes('gracht') ? r.items : 0);
    if (work < lo || r.stones > RANGE[1]) { process.stdout.write(`  ${id} ${arch} seed ${seed}: ${r.stones} stenen buiten bereik\n`); continue; }
    const v = verify(def, r.build); if (!v.ok) { console.log('  naspelen faalt', id, JSON.stringify(v.res || v.why)); continue; }
    // voorraad: Oliver ruim, Klaus krap (vooruitdenken)
    const used = { fakkel: 0, brug: 0, gracht: 0, fundering: 0 }; for (const k of ['torch', 'bridge', 'dug', 'fund']) used[{ torch: 'fakkel', bridge: 'brug', dug: 'gracht', fund: 'fundering' }[k]] = r.build[k].reduce((a, b) => a + b, 0);
    const inv = { stenen: r.stones + (K ? R1(seed) : Math.max(3, Math.ceil(r.stones * .5))) };
    for (const k in used) if (used[k]) inv[k] = used[k] + (K ? 0 : 1);
    if (arch.includes('gracht') && !used.gracht) continue; // de gracht moet echt nodig zijn
    if (arch.includes('beek') && !used.brug) continue;
    if (arch.includes('moeras') && !used.fundering) continue;
    if (arch.includes('nacht') && !used.fakkel && !r.build.h.some(h => h >= 3)) continue;
    def.inv = inv;
    // elk doel moet meetellen
    let bites = true; const bite = [];
    if (def.goals.length > 1) for (let k = 0; k < def.goals.length; k++) {
      const q = solve(def, ['--skip', String(k)]); if (q.stones == null) continue;
      const s = newState(lv); for (const key of ['h', 'gate', 'dug', 'bridge', 'torch', 'fund']) s[key].set(q.build[key]);
      const b = !runGoal(s, def.goals[k]).ok || q.stones < r.stones; bite.push([def.goals[k].t, b, q.stones]); if (!b) bites = false;
    }
    if (!bites) { console.log(`  ${id} ${arch} seed ${seed}: doel zonder beet ${JSON.stringify(bite)}`); continue; }
    const ape = monkey(def), apeMax = K ? .01 : .1;
    if (ape > apeMax) { console.log(`  ${id} ${arch} seed ${seed}: aap ${(ape * 100).toFixed(1)}%`); continue; }
    def.expect = r.stones;
    const old = out.findIndex(d => d.id === id); if (old >= 0) out.splice(old, 1); out.push(def); out.sort((a, b) => a.id.localeCompare(b.id)); ok = true;
    meta[id] = { min: r.stones, items: r.items, proof: r.proven, solution: v.list, ape, bite, t: +r.time.toFixed(2), v: 3 };
    console.log(`${id} ${def.title} [${arch}] seed ${seed}: ${r.stones} stenen + ${r.items}, aap ${(ape * 100).toFixed(1)}% ${bite.map(b => b[0] + b[2]).join(' ')}`);
    writeOut();
  }
  if (!ok) console.log(`!! geen bouwplaats gevonden voor ${arch}`);
}
function R1(s) { return 1 + (s % 2); }
function writeOut() {
  const body = out.map(d => '  ' + JSON.stringify({ id: d.id, kind: d.kind, title: d.title, seed: d.seed, expect: d.expect, arch: d.arch, ...(d.night ? { night: true } : {}), intro: d.intro, map: d.map, elev: d.elev, inv: d.inv, goals: d.goals })).join(',\n');
  writeFileSync(`src/levels_${kind}.js`, `/* Gegenereerd door tools/gen.mjs (${kind}); elke bouwplaats is bewezen minimaal en gekeurd. Niet met de hand aanpassen: opnieuw genereren of overnemen in levels.js. */\nexport default [\n${body},\n];\n`);
  writeFileSync('src/levels.meta.json', JSON.stringify(meta, null, 0).replace(/},"/g, '},\n"'));
}
console.log(`klaar: ${out.length} bouwplaatsen uit ${tries} pogingen`);
