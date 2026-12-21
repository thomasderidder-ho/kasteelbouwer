/* Kasteelbouwer – wereldgenerator. Eén vallei op een hexraster, gegroeid over generaties.
   Volgt de regelset 'Kasteelbouwer: vernaculaire bouwregels' (R1-R8, O1-O8). Geen DOM; draait ook in node.
   Alle kansen en maten staan in PARAMS, zodat de stijl bij te sturen is zonder code te herschrijven. */
import { rng, cellXZ, SQ3 } from './core.js';

export const PARAMS = {
  celMeter: 3, niveauMeter: 1.2,
  W: 120, H: 104,                 // cellen (360 × 270 m)
  generaties: 16,
  houtIndex: 0.45, geoSchaal: 8,
  kansAanbouw: 0.6, maxAanbouw: 3, kansVerdieping: 0.35, kansDakkamer: 0.25, kansToren: 0.08,
  windRichting: 270, ruine: 0.07, buurVerschilMin: 2,
  terrasAfstand: 6, terrasGroei: [1, 3], pleinMin: 2, pleinMax: 7,
};
const GEO = ['kalk', 'basalt', 'leem'];

/* ---------- ruis ---------- */
function makeNoise(seed) {
  const R = rng(seed), P = new Uint16Array(512), G = [];
  for (let i = 0; i < 256; i++) { P[i] = i; const a = R() * Math.PI * 2; G.push([Math.cos(a), Math.sin(a)]); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const dot = (h, x, y) => { const g = G[h & 255]; return g[0] * x + g[1] * y; };
  const n2 = (x, y) => {
    const X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, xi = X & 255, yi = Y & 255;
    const a = P[P[xi] + yi], b = P[P[xi + 1] + yi], c = P[P[xi] + yi + 1], d = P[P[xi + 1] + yi + 1];
    const u = fade(xf), v = fade(yf);
    const x1 = dot(a, xf, yf) + u * (dot(b, xf - 1, yf) - dot(a, xf, yf));
    const x2 = dot(c, xf, yf - 1) + u * (dot(d, xf - 1, yf - 1) - dot(c, xf, yf - 1));
    return x1 + v * (x2 - x1); // -0.7 .. 0.7
  };
  n2.fbm = (x, y, oct = 5, lac = 2, gain = .5) => { let s = 0, a = 1, f = 1, n = 0; for (let k = 0; k < oct; k++) { s += a * n2(x * f, y * f); n += a; a *= gain; f *= lac; } return s / n; };
  n2.ridge = (x, y, oct = 4) => { let s = 0, a = 1, f = 1, n = 0; for (let k = 0; k < oct; k++) { s += a * (1 - Math.abs(n2(x * f, y * f)) * 1.4); n += a; a *= .5; f *= 2; } return s / n; };
  return n2;
}

/* ---------- de wereld ---------- */
export function generateWorld(seed = 1, over = {}) {
  const P = { ...PARAMS, ...over }, W = P.W, H = P.H, N = W * H, R = rng(seed * 7919 + 3);
  const noise = makeNoise(seed), noise2 = makeNoise(seed + 101), noise3 = makeNoise(seed + 202);
  const w = {
    seed, P, W, H, N,
    lev: new Int16Array(N), hm: new Float32Array(N), kind: new Uint8Array(N), geo: new Uint8Array(N),
    use: new Uint8Array(N), age: new Int16Array(N), owner: new Int32Array(N).fill(-1),
    tree: new Uint8Array(N), treeAge: new Uint8Array(N), path: new Uint16Array(N), stair: new Uint8Array(N),
    terraceWall: new Uint8Array(N), houses: [], villages: [], plazas: [], sites: [], fort: null, cells: null,
  };
  const X = i => i % W, Y = i => i / W | 0, xz = i => cellXZ(X(i), Y(i));
  const nb = [];
  for (let i = 0; i < N; i++) { const x = X(i), y = Y(i), odd = y & 1, o = []; for (const [dx, dy] of (odd ? [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]] : [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]])) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < W && b < H) o.push(b * W + a); } nb.push(o); }
  w.nb = nb;

  /* hoogte: een vallei met een rivier, bergruggen, een uitloper voor het fort */
  const wx0 = W / 2, wz0 = H * SQ3 / 4;
  const riverZ = x => wz0 + Math.sin(x * .045 + seed) * 14 + Math.sin(x * .11 + seed * 2) * 5 + 18;
  const spur = [W * .42, wz0 - 8]; // uitloper waar het fort komt
  for (let i = 0; i < N; i++) {
    const [x, z] = xz(i), dr = Math.abs(z - riverZ(x));
    const valley = Math.pow(Math.min(1, dr / 44), 1.35) * 30;          // meters boven de rivier
    const ridges = (noise.ridge(x * .03, z * .03) - .45) * 26 * Math.min(1, dr / 18);
    const hills = noise2.fbm(x * .06, z * .06, 4) * 9;
    const sx = (x - spur[0]) / 16, sz = (z - spur[1]) / 11, sp = Math.exp(-(sx * sx + sz * sz)) * 16;
    let h = Math.max(0, valley + ridges + hills + sp + 2);
    if (dr < 2.2) h = Math.min(h, 0.2);
    w.hm[i] = h;
  }
  for (let i = 0; i < N; i++) w.lev[i] = Math.max(0, Math.floor(w.hm[i] / P.niveauMeter));
  // soort: 0 droog gras, 1 rots, 2 rivier, 3 struikgewas, 4 pad, 5 terras, 6 plein, 7 huis, 8 fort, 9 dorsvloer
  for (let i = 0; i < N; i++) {
    const [x, z] = xz(i);
    if (Math.abs(z - riverZ(x)) < 2.2) { w.kind[i] = 2; w.lev[i] = 0; continue; }
    const steep = nb[i].some(j => w.lev[j] - w.lev[i] >= 2 || w.lev[i] - w.lev[j] >= 2);
    const out = noise3.fbm(x * .09, z * .09, 3) > .22;
    w.kind[i] = steep || out ? 1 : (noise3.fbm(x * .05 + 9, z * .05, 3) > .12 ? 3 : 0);
    const g = noise2.fbm(x / P.geoSchaal / 3 + 40, z / P.geoSchaal / 3, 3);
    w.geo[i] = w.hm[i] < 4 ? (g > .05 ? 2 : 1) : g < -.18 ? 1 : 0; // leem in de vlakte, basalt in streken, anders kalksteen
  }
  const isRock = i => w.kind[i] === 1, isRiver = i => w.kind[i] === 2;
  const cliffFoot = i => nb[i].some(j => w.lev[j] - w.lev[i] >= 2);
  const slope = i => Math.max(...nb[i].map(j => Math.abs(w.lev[j] - w.lev[i])));
  const walkable = (a, b) => Math.abs(w.lev[a] - w.lev[b]) <= 1 && !isRiver(b);

  /* het fort: op de hoogste cel van de uitloper; een open strook rond het fort blijft vrij */
  let best = -1, bh = -1;
  for (let i = 0; i < N; i++) { const [x, z] = xz(i); if (Math.hypot(x - spur[0], z - spur[1]) < 14 && w.hm[i] > bh) { bh = w.hm[i]; best = i; } }
  w.fort = { cell: best, x: X(best), y: Y(best) };
  const reserved = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const [x, z] = xz(i), [fx, fz] = xz(best); if (Math.hypot(x - fx, z - fz) < 9) reserved[i] = 1; }

  /* bronnen: waar de helling de vallei raakt */
  const springs = [];
  for (let k = 0; k < 400 && springs.length < 5; k++) { const i = R.int(0, N - 1); if (!isRock(i) && !isRiver(i) && !reserved[i] && w.hm[i] > 4 && w.hm[i] < 14 && springs.every(s => Math.hypot(X(s) - X(i), Y(s) - Y(i)) > 22)) springs.push(i); }
  w.springs = springs;
  const water = [...springs]; for (let i = 0; i < N; i++) if (isRiver(i) && R() < .05) water.push(i);
  const dWater = bfsDist(w, water, (a, b) => true);

  /* plekscore voor een huis (R3, O3) */
  const sunSide = i => { // helling naar zuid of oost is beter
    const lo = nb[i].filter(j => w.lev[j] < w.lev[i]); if (!lo.length) return 0;
    let s = 0; for (const j of lo) { const dx = X(j) - X(i), dy = Y(j) - Y(i); s += (dy > 0 ? .5 : 0) + (dx > 0 ? .3 : 0); } return s / lo.length;
  };
  const score = i => {
    if (isRock(i) || isRiver(i) || reserved[i] || w.use[i]) return -1;
    let s = 0;
    const sl = slope(i); s += sl === 1 ? 1 : sl === 0 ? .6 : 0;
    s += sunSide(i);
    if (cliffFoot(i)) s += 1.6;                         // rots als achtermuur
    s += dWater[i] <= 4 ? 1 : dWater[i] <= 8 ? .3 : -1;
    if (w.hm[i] > 26) s -= 1;                           // de top is voor het fort
    return s;
  };

  /* dorpen ontstaan bij water, half op de helling */
  const cand = []; for (let i = 0; i < N; i++) { const s = score(i); if (s > 2.2) cand.push([s + R() * .3, i]); }
  cand.sort((a, b) => b[0] - a[0]);
  for (const [, i] of cand) { if (w.villages.length >= 4) break; if (w.villages.every(v => Math.hypot(X(v.seedCell) - X(i), Y(v.seedCell) - Y(i)) > 26)) w.villages.push({ id: w.villages.length, seedCell: i, houses: [] }); }

  /* ---------- generaties ---------- */
  const addHouse = (v, i, gen, attachTo) => {
    const H = { id: w.houses.length, village: v.id, cells: [i], gen, attachTo, seed: R.int(1, 1e9), ruin: false, phases: [] };
    w.houses.push(H); v.houses.push(H.id); w.use[i] = 7; w.owner[i] = H.id; w.age[i] = gen; w.kind[i] = 7;
    return H;
  };
  for (let gen = 0; gen < P.generaties; gen++) {
    for (const v of w.villages) {
      if (!v.houses.length) { addHouse(v, v.seedCell, gen, -1); continue; }
      const n = R() < .5 ? 1 : R() < .7 ? 2 : 0;
      for (let k = 0; k < n; k++) {
        // aanhechten aan een bestaand huis: zelfde hoogtelijn 60 %, één niveau 35 %, vrijstaand 5 %
        const base = w.houses[R.pick(v.houses)], from = R.pick(base.cells), r = R();
        let opts = [];
        const ring = r < .95 ? nb[from] : ringCells(w, from, 2);
        for (const j of ring) { const dl = Math.abs(w.lev[j] - w.lev[from]); if ((r < .6 && dl === 0) || (r >= .6 && r < .95 && dl === 1) || r >= .95) { const sc = score(j); if (sc > 0 && !nb[j].some(q => w.kind[q] === 4 && w.path[q] > 6)) opts.push([sc + R() * .5, j]); } }
        opts.sort((a, b) => b[0] - a[0]);
        if (opts.length) addHouse(v, opts[0][1], gen, base.id);
      }
      // aanbouw: een huis groeit met een cel (R3: kern, aanbouw)
      for (const hid of v.houses) { const h = w.houses[hid]; if (h.cells.length < 1 + P.maxAanbouw && R() < P.kansAanbouw * .25) { const j = R.pick(nb[R.pick(h.cells)]); if (score(j) > 0 && Math.abs(w.lev[j] - w.lev[h.cells[0]]) <= 1) { h.cells.push(j); w.use[j] = 7; w.owner[j] = h.id; w.kind[j] = 7; h.phases.push(['aanbouw', gen, j]); } } }
    }
    // terrassen groeien als vlekken langs de hoogtelijn vanuit bewoonde huizen (O2)
    for (const h of w.houses) {
      if (h.ruin || R() > .55) continue;
      const home = h.cells[0];
      let t = h.terrace;
      if (t == null) { const c = ringCells(w, home, 2).filter(j => okTerrace(j, home)); if (!c.length) continue; t = h.terrace = R.pick(c); setTerrace(t, h, gen); continue; }
      const grow = R.int(P.terrasGroei[0], P.terrasGroei[1]);
      for (let g = 0; g < grow; g++) {
        const mine = []; for (let i = 0; i < N; i++) if (w.use[i] === 5 && w.owner[i] === h.id) mine.push(i);
        const opts = []; for (const m of mine) for (const j of nb[m]) if (w.lev[j] === w.lev[m] && okTerrace(j, home)) opts.push(j);
        if (!opts.length) break; setTerrace(R.pick(opts), h, gen);
      }
    }
    // paden slijten uit door lopen: huis → water, huis → dorpskern, dorp → fort (O4)
    if (gen % 2 === 1) for (const v of w.villages) {
      const core = w.houses[v.houses[0]].cells[0];
      for (const hid of v.houses) { const h = w.houses[hid]; if (h.ruin) continue; trail(h.cells[0], core); if (R() < .3) trail(h.cells[0], nearestOf(h.cells[0], water)); }
      if (R() < .5) trail(core, w.fort.cell);
    }
  }
  function okTerrace(j, home) {
    if (w.use[j] || isRock(j) || isRiver(j) || reserved[j] || w.kind[j] === 4) return false;
    const sl = slope(j); if (sl < 1) return R() < .15; // ook wat vlakke akkers
    const [a, b] = [xz(j), xz(home)]; return Math.hypot(a[0] - b[0], a[1] - b[1]) <= P.terrasAfstand;
  }
  function setTerrace(j, h, gen) { w.use[j] = 5; w.kind[j] = 5; w.owner[j] = h.id; w.age[j] = gen; if (nb[j].some(q => w.lev[q] < w.lev[j])) w.terraceWall[j] = 1; }
  function nearestOf(i, list) { let b = list[0], bd = 1e9; for (const j of list) { const d = Math.hypot(X(i) - X(j), Y(i) - Y(j)); if (d < bd) { bd = d; b = j; } } return b; }
  function trail(a, b) {
    if (a == null || b == null || a === b) return;
    // goedkoopste route; klimmen kost meer, rots en huizen zijn duur, bestaande paden goedkoop
    const dist = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N); dist[a] = 0;
    const heap = [[0, a]];
    while (heap.length) {
      heap.sort((p, q) => p[0] - q[0]); const [d, i] = heap.shift(); if (done[i]) continue; done[i] = 1; if (i === b) break;
      for (const j of nb[i]) {
        if (!walkable(i, j)) continue;
        let c = 1 + Math.abs(w.lev[j] - w.lev[i]) * 1.6;
        if (w.use[j] === 7 && j !== b) c += 30; else if (w.use[j] === 5) c += 2.5; else if (isRock(j)) c += 3;
        if (w.path[j] > 3) c *= .45;
        if (d + c < dist[j]) { dist[j] = d + c; prev[j] = i; heap.push([dist[j], j]); }
      }
      if (heap.length > 4000) heap.splice(2000);
    }
    let i = b, guard = 0; while (i >= 0 && guard++ < 999) { if (w.use[i] !== 7) { w.path[i] = Math.min(60000, w.path[i] + 1); } if (prev[i] >= 0 && w.lev[prev[i]] !== w.lev[i]) w.stair[i] = 1; i = prev[i]; }
  }
  for (let i = 0; i < N; i++) if (w.path[i] >= 2 && w.use[i] !== 7) { w.kind[i] = 4; if (w.use[i] === 5) w.use[i] = 0; }

  /* verval: 5-10 % van de huizen wordt een ruïne (O7) */
  for (const h of w.houses) if (h.gen < P.generaties - 4 && R() < P.ruine) h.ruin = true;

  /* elk huis krijgt zijn geschiedenis en kenmerken (R3-R6), met de buurregel */
  for (const h of w.houses) describeHouse(w, h, R, P);
  enforceNeighbours(w, R, P);

  /* pleinen ontstaan: bijna vlakke restcellen, aan 3 zijden begrensd, waar paden samenkomen (O5) */
  const seen = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (seen[i] || w.use[i] || isRock(i) || isRiver(i)) continue;
    const bounded = j => nb[j].filter(q => w.use[q] === 7 || isRock(q) || w.terraceWall[q]).length >= 3;
    if (!(w.kind[i] === 4 && bounded(i))) continue;
    const grp = [i], q = [i]; seen[i] = 1;
    while (q.length && grp.length < P.pleinMax) { const c = q.pop(); for (const j of nb[c]) if (!seen[j] && !w.use[j] && !isRock(j) && !isRiver(j) && Math.abs(w.lev[j] - w.lev[i]) <= 1 && (w.kind[j] === 4 || bounded(j))) { seen[j] = 1; grp.push(j); q.push(j); } }
    const paths = grp.reduce((s, j) => s + nb[j].filter(q2 => w.kind[q2] === 4 && !grp.includes(q2)).length, 0);
    if (grp.length >= P.pleinMin && paths >= 3) { const pl = { cells: grp, well: R() < .6, oven: R() < .4, tree: R() < .7, bench: true }; w.plazas.push(pl); for (const j of grp) w.kind[j] = 6; }
  }

  /* bomen (O6): olijf op terrassen, vijg tegen huizen, cipres aan de windzijde, den hoog, johannesbrood los */
  // 0 geen, 1 olijf, 2 vijg, 3 cipres, 4 den, 5 johannesbrood, 6 struik
  for (let i = 0; i < N; i++) {
    if (w.use[i] === 7 || isRiver(i) || w.kind[i] === 4 || w.kind[i] === 6) continue;
    const r = R();
    if (w.use[i] === 5) { if (r < .55) { w.tree[i] = 1; w.treeAge[i] = R.int(10, 250); } continue; }
    if (isRock(i)) { if (r < .08) { w.tree[i] = w.hm[i] > 22 ? 4 : 6; w.treeAge[i] = R.int(10, 120); } continue; }
    const nearHouse = nb[i].some(j => w.use[j] === 7);
    if (nearHouse && r < .12) { w.tree[i] = 2; w.treeAge[i] = R.int(5, 80); continue; }
    if (nearHouse && r < .2 && nb[i].some(j => w.use[j] === 7 && X(j) > X(i))) { w.tree[i] = 3; w.treeAge[i] = R.int(10, 90); continue; } // windzijde (west)
    if (w.hm[i] > 22 && r < .35) { w.tree[i] = 4; w.treeAge[i] = R.int(10, 150); continue; }
    if (dWater[i] <= 3 && r < .3) { w.tree[i] = R() < .5 ? 2 : 5; w.treeAge[i] = R.int(20, 200); continue; }
    if (w.kind[i] === 3 && r < .5) { w.tree[i] = 6; w.treeAge[i] = R.int(2, 30); continue; }
    if (r < .04) { w.tree[i] = 5; w.treeAge[i] = R.int(20, 300); }
  }
  for (const pl of w.plazas) if (pl.tree) { const c = pl.cells[0]; w.tree[c] = 1; w.treeAge[c] = 255; }

  /* bouwplaatsen: open strook rond het fort en enkele rotsige plekken bij de dorpen */
  w.reserved = reserved;
  return w;
}

function ringCells(w, i, r) {
  const out = [], seen = new Set([i]); let front = [i];
  for (let k = 0; k < r; k++) { const nx = []; for (const a of front) for (const b of w.nb[a]) if (!seen.has(b)) { seen.add(b); nx.push(b); out.push(b); } front = nx; }
  return out;
}
function bfsDist(w, starts, ok) {
  const d = new Int32Array(w.N).fill(1e9), q = [...starts]; for (const s of starts) d[s] = 0;
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of w.nb[i]) if (d[j] > d[i] + 1 && ok(i, j)) { d[j] = d[i] + 1; q.push(j); } }
  return d;
}

/* ---------- een huis als geschiedenis (R3-R6) ---------- */
export function describeHouse(w, h, R0, P = PARAMS) {
  const R = rng(h.seed), c = h.cells[0];
  const upCells = w.nb[c].filter(j => w.lev[j] > w.lev[c]), up = upCells.length ? Math.max(...upCells.map(j => w.lev[j] - w.lev[c])) : 0;
  const geoCounts = [0, 0, 0]; for (const j of [c, ...w.nb[c]]) geoCounts[w.geo[j]]++;
  const mat = GEO[geoCounts.indexOf(Math.max(...geoCounts))];
  h.mat = mat;
  h.storeys = R() < P.kansVerdieping ? 2 : 1;
  if (up >= 1) h.storeys = Math.max(h.storeys, 2);   // trapt mee met de helling (R6)
  h.roofRoom = R() < P.kansDakkamer;
  h.tower = R() < P.kansToren && h.storeys === 2;
  h.roof = R() < P.houtIndex ? 'plat' : R() < .8 ? 'gewelf' : 'koepel';
  h.crown = h.storeys * 2.7 + (h.roof === 'plat' ? .3 : .6) + R.range(-.25, .25);
  h.depth = R.range(.62, .9);                         // fractie van de cel
  h.width = R.range(.7, .95);
  h.rot = R.int(0, 5) * 30 + R.range(-6, 6);          // oriëntatie in graden
  h.doorSide = ['O', 'Z', 'N', 'W'][R() < .6 ? 0 : R() < .7 ? 1 : 2]; // aan de luwe zijde (wind uit het westen)
  h.plaster = mat === 'leem' ? R.int(0, 3) : R() < .3 ? R.int(0, 3) : -1;
  h.court = R() < .5 && h.cells.length < 3;
  h.stairOut = h.storeys > 1 && R() < .6;
  h.rockBack = up >= 2;                               // de rots is de achtermuur (O3)
  h.roofItems = Array.from({ length: R.int(0, 3) }, () => R.pick(['vijgen', 'stro', 'kruik', 'rolsteen', 'was', 'ladder']));
  h.repairs = R.int(0, 3);
  h.phases.unshift(['kern', h.gen, c]);
  if (h.storeys > 1) h.phases.push(['verdieping', h.gen + 2]);
  if (h.roofRoom) h.phases.push(['dakkamer', h.gen + 4]);
  if (h.ruin) h.phases.push(['verval', 16]);
}
const FEATS = h => [Math.round(h.crown), h.depth > .76 ? 1 : 0, h.roof, h.doorSide, h.plaster];
function enforceNeighbours(w, R, P) {
  // twee aangrenzende huizen verschillen in minstens 2 van 5 kenmerken (R3); zo niet, verander er een
  for (const h of w.houses) for (const c of h.cells) for (const j of w.nb[c]) {
    const o = w.owner[j]; if (o < 0 || o === h.id || w.use[j] !== 7) continue;
    const a = FEATS(h), b = FEATS(w.houses[o]);
    let diff = a.reduce((s, v, k) => s + (v !== b[k] ? 1 : 0), 0);
    let guard = 0;
    while (diff < P.buurVerschilMin && guard++ < 6) {
      const k = R.int(0, 4);
      if (k === 0) h.crown += 1.3; else if (k === 1) h.depth = h.depth > .76 ? .66 : .86; else if (k === 2) h.roof = h.roof === 'plat' ? 'gewelf' : 'plat'; else if (k === 3) h.doorSide = h.doorSide === 'O' ? 'Z' : 'O'; else h.plaster = (h.plaster + 2) % 4;
      const a2 = FEATS(h); diff = a2.reduce((s, v, q) => s + (v !== b[q] ? 1 : 0), 0);
    }
  }
}
export function neighbourViolations(w) {
  let n = 0;
  for (const h of w.houses) for (const c of h.cells) for (const j of w.nb[c]) { const o = w.owner[j]; if (o < 0 || o <= h.id || w.use[j] !== 7) continue; const a = FEATS(h), b = FEATS(w.houses[o]); if (a.reduce((s, v, k) => s + (v !== b[k] ? 1 : 0), 0) < PARAMS.buurVerschilMin) n++; }
  return n;
}
