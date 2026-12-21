/* Kasteelbouwer – spelkern op een hexagonaal raster. Geen DOM, geen toeval buiten de vaste RNG.
   Eén bron van waarheid voor regels: de browser, de testronde en de oplosser gebruiken dit bestand.

   Raster: zeshoeken met de punt naar boven, oneven rijen een halve cel naar rechts ('odd-r').
   Cel (x, y) in de kaart; voor vormen en draaien gebruiken we axiale coördinaten (q, r).
   Afstand tussen twee buurcentra = 1. Hoogtes in 'lagen' (één muurlaag = 1). */

export const VERSION = '3.0.0';

/* ---------- vaste toeval ---------- */
export function rng(seed) {
  let a = seed >>> 0 || 1;
  const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  return f;
}

/* ---------- hexmeetkunde ---------- */
// zes richtingen in axiale coördinaten: O, NO, NW, W, ZW, ZO
export const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
export const SQ3 = Math.sqrt(3);
export const toAxial = (x, y) => [x - ((y - (y & 1)) >> 1), y];
export const fromAxial = (q, r) => [q + ((r - (r & 1)) >> 1), r];
export const rotAx = ([q, r], n) => { for (let k = 0; k < ((n % 6) + 6) % 6; k++) [q, r] = [-r, q + r]; return [q, r]; };
// wereldpositie van een celcentrum (x naar rechts, z naar beneden), afstand tussen buren = 1
export const cellXZ = (x, y) => [x + 0.5 * (y & 1), y * SQ3 / 2];
export function worldToCell(lv, wx, wz) {
  const r = wz / (SQ3 / 2), q = wx - r / 2;
  // afronden in kubuscoördinaten
  let rx = Math.round(q), rz = Math.round(r), ry = Math.round(-q - r);
  const dx = Math.abs(rx - q), dz = Math.abs(rz - r), dy = Math.abs(ry + q + r);
  if (dx > dy && dx > dz) rx = -ry - rz; else if (dy <= dz) rz = -rx - ry;
  const [x, y] = fromAxial(rx, rz);
  return idx(lv, x, y);
}
export const idx = (lv, x, y) => (x < 0 || y < 0 || x >= lv.W || y >= lv.H) ? -1 : y * lv.W + x;
export function neighbor(lv, i, d) {
  const [q, r] = toAxial(i % lv.W, i / lv.W | 0), [dq, dr] = DIRS[d], [x, y] = fromAxial(q + dq, r + dr);
  return idx(lv, x, y);
}
export function nb6(lv, i) { const o = []; for (let d = 0; d < 6; d++) { const j = neighbor(lv, i, d); if (j >= 0) o.push(j); } return o; }
export const nb4 = nb6; // oude naam, voor bestaande aanroepen
export function dist(lv, a, b) {
  const [q1, r1] = toAxial(a % lv.W, a / lv.W | 0), [q2, r2] = toAxial(b % lv.W, b / lv.W | 0);
  return (Math.abs(q1 - q2) + Math.abs(r1 - r2) + Math.abs(q1 + r1 - q2 - r2)) / 2;
}
export function worldDist(lv, a, b) { const [ax, az] = cellXZ(a % lv.W, a / lv.W | 0), [bx, bz] = cellXZ(b % lv.W, b / lv.W | 0); return Math.hypot(ax - bx, az - bz); }

/* ---------- bouwen door te boetseren ----------
   Er zijn geen vaste stukken. Elke cel heeft een stapelhoogte (0-4 lagen steen).
   Gebaren: optrekken (+1 laag), afbreken (-1 laag), poort uithakken, graven, dichtgooien, brug, fakkel, palen.
   Een cel van 3 of meer lagen is een toren: hij geeft licht en ziet ver.
   Voorraad: stenen (elke laag kost er één; een poort telt voor twee), fakkels, bruggen, spadesteken (gracht), palen. */
export const MAXZ = 4, TOWER = 3, GATE_H = 2;
export const OPS = ['optrekken', 'afbreken', 'poort', 'graven', 'dichten', 'brug', 'fakkel', 'palen'];
export const STOCK = { stenen: 'stenen', fakkel: 'fakkels', brug: 'bruggen', gracht: 'spadesteken', fundering: 'palen' };
/* ---------- terrein ---------- */
/* tekens in de kaart (spaties tellen niet; zet oneven rijen gerust een spatie verder):
   .  droog gras    ^  rots (stevig, niet graven)   m  moeras (zacht)   r  weg    ~  rivier
   T  bomen          o  rotsblok                      V  binnenplein     H  huis   p  dorpeling
   E  plunderaars    W  uitkijkpunt op de weg         X  punt dat gezien/bereikt moet worden   L  moet verlicht zijn
   'elev': rijen cijfers 0-9 = terrashoogte. Eén terras verschil loop je op, twee niet (een klif).
   'zone': rijen met '#' = bebouwbaar (anders overal waar het terrein het toelaat). */
const TER = {
  '.': 'gras', '^': 'rots', 'm': 'moeras', 'r': 'weg', '~': 'rivier', 'T': 'bos', 'o': 'blok',
  'V': 'gras', 'H': 'gras', 'p': 'weg', 'E': 'gras', 'W': 'weg', 'X': 'gras', 'L': 'gras',
};
export const TERRACE = 0.75; // één terras = driekwart muurlaag

export function parseLevel(def) {
  const rows = def.map.map(r => r.replace(/\s+/g, ''));
  const H = rows.length, W = Math.max(...rows.map(r => r.length));
  const N = W * H;
  const lv = {
    id: def.id, title: def.title, kind: def.kind || 'oliver', W, H, N,
    terrain: new Array(N), elev: new Float32Array(N), lev: new Int8Array(N), zone: new Uint8Array(N),
    marks: { V: [], H: [], p: [], E: [], W: [], X: [], L: [] },
    goals: def.goals || [], inv: { ...def.inv }, intro: def.intro || '', les: def.les || null,
    season: def.season || 'zomer', weather: def.weather || 'stof', seed: def.seed || 1,
    raw: def,
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = rows[y][x] || 'T', i = y * W + x;
    if (!(ch in TER)) throw new Error(`level ${def.id}: onbekend teken '${ch}' op ${x},${y}`);
    lv.terrain[i] = TER[ch];
    if (lv.marks[ch]) lv.marks[ch].push(i);
  }
  if (def.elev) def.elev.forEach((r, y) => { r = r.replace(/\s+/g, ''); for (let x = 0; x < W; x++) { const c = r[x]; if (c >= '0' && c <= '9') lv.lev[y * W + x] = +c; } });
  for (let i = 0; i < N; i++) lv.elev[i] = lv.lev[i] * TERRACE - (lv.terrain[i] === 'rivier' ? 0.35 : 0);
  if (def.zone) def.zone.forEach((r, y) => { r = r.replace(/\s+/g, ''); for (let x = 0; x < W; x++) lv.zone[y * W + x] = r[x] === '#' ? 1 : 0; });
  else lv.zone.fill(1);
  for (const k of ['V', 'H', 'p', 'E', 'W', 'X']) for (const i of lv.marks[k]) lv.zone[i] = 0;
  for (let i = 0; i < N; i++) if (['rivier', 'bos', 'blok'].includes(lv.terrain[i])) lv.zone[i] = 0;
  // Plunderaars komen van buiten de kaart: elke open randcel is een ingang, net als elke E.
  // Op de rand en dicht bij een ingang of uitkijkpunt mag je niet bouwen.
  lv.entries = [...lv.marks.E];
  for (let i = 0; i < N; i++) {
    const x = i % W, y = i / W | 0;
    if (x > 0 && y > 0 && x < W - 1 && y < H - 1) continue;
    lv.zone[i] = 0;
    if (['bos', 'blok', 'rivier'].includes(lv.terrain[i]) || lv.marks.H.includes(i) || lv.marks.V.includes(i) || lv.marks.W.includes(i)) continue;
    if (!lv.entries.includes(i)) lv.entries.push(i);
  }
  for (const m of [...lv.marks.E, ...lv.marks.W]) for (let j = 0; j < N; j++) if (dist(lv, j, m) <= 2) lv.zone[j] = 0;
  lv.bridgeZone = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (lv.terrain[i] === 'rivier' && (!def.zone || zoneAt(def.zone, i % W, i / W | 0))) lv.bridgeZone[i] = 1;
  // loopverbindingen: buren met hoogstens één terras verschil
  lv.walk = []; for (let i = 0; i < N; i++) lv.walk.push(nb6(lv, i).filter(j => Math.abs(lv.lev[i] - lv.lev[j]) <= 1));
  lv.rules = { klim: 0, ...(def.rules || {}) };
  return lv;
}
function zoneAt(z, x, y) { const r = z[y].replace(/\s+/g, ''); return r[x] === '#' || r[x] === '~'; }

/* ---------- toestand ---------- */
export function newState(lv) {
  const N = lv.N;
  return { lv, h: new Uint8Array(N), gate: new Uint8Array(N), dug: new Uint8Array(N), bridge: new Uint8Array(N), torch: new Uint8Array(N), fund: new Uint8Array(N), log: [] };
}
export const isWater = (s, i) => s.lv.terrain[i] === 'rivier' || s.dug[i] === 1;
export const isTower = (s, i) => s.h[i] >= TOWER && !s.gate[i];
export function used(s) {
  let stenen = 0, fakkel = 0, brug = 0, gracht = 0, fundering = 0;
  for (let i = 0; i < s.lv.N; i++) { stenen += s.h[i]; fakkel += s.torch[i]; brug += s.bridge[i]; gracht += s.dug[i]; fundering += s.fund[i]; }
  return { stenen, fakkel, brug, gracht, fundering };
}
export function left(s) { const u = used(s), inv = s.lv.inv, o = {}; for (const k in STOCK) o[k] = (inv[k] || 0) - u[k]; return o; }
const cellName = (lv, i) => `${i % lv.W},${i / lv.W | 0}`;

/* Mag dit gebaar op deze cel? Geeft {ok, why} terug; 'why' is kindertaal. */
export function can(s, op, i) {
  const lv = s.lv, L = left(s);
  if (i < 0 || i >= lv.N) return { ok: false, why: 'Dat valt buiten de bouwplaats.' };
  const z = lv.zone[i];
  switch (op) {
    case 'optrekken':
      if (!z) return { ok: false, why: 'Hier mag je niet bouwen.' };
      if (s.dug[i]) return { ok: false, why: 'Je kunt niet in de gracht bouwen.' };
      if (s.gate[i]) return { ok: false, why: 'Een poort maak je niet hoger.' };
      if (s.h[i] >= MAXZ) return { ok: false, why: 'Hoger kan niet.' };
      if (lv.terrain[i] === 'moeras' && !s.fund[i]) return { ok: false, why: 'De grond is te zacht. Sla eerst palen in.' };
      if (L.stenen < 1) return { ok: false, why: 'Je stenen zijn op.' };
      return { ok: true };
    case 'afbreken': // fakkel, brug, muurlaag of poort, palen: wat bovenop ligt, gaat eerst
      if (s.torch[i] || s.bridge[i] || s.gate[i] || s.h[i] || s.fund[i]) return { ok: true };
      return { ok: false, why: 'Hier staat niets.' };
    case 'poort':
      if (!z) return { ok: false, why: 'Hier mag je niet bouwen.' };
      if (s.gate[i]) return { ok: false, why: 'Hier is al een poort.' };
      if (!s.h[i]) return { ok: false, why: 'Een poort hak je uit in een muur.' };
      if (s.h[i] >= TOWER) return { ok: false, why: 'In een toren hak je geen poort. Kies een muur.' };
      if (s.h[i] < GATE_H && L.stenen < GATE_H - s.h[i]) return { ok: false, why: 'Je hebt te weinig stenen voor een poort.' };
      return { ok: true };
    case 'graven':
      if (!z) return { ok: false, why: 'Hier mag je niet graven.' };
      if (s.h[i] || s.dug[i] || s.fund[i]) return { ok: false, why: 'Hier kun je niet graven.' };
      if (lv.terrain[i] === 'rots') return { ok: false, why: 'In rots kun je niet graven.' };
      if (L.gracht < 1) return { ok: false, why: 'Je spadesteken zijn op.' };
      return { ok: true };
    case 'dichten':
      if (!s.dug[i]) return { ok: false, why: 'Hier is geen gracht.' };
      return { ok: true };
    case 'brug':
      if (!isWater(s, i)) return { ok: false, why: 'Een brug leg je over water.' };
      if (!(z || lv.bridgeZone[i])) return { ok: false, why: 'Hier mag je niet bouwen.' };
      if (s.bridge[i]) return { ok: false, why: 'Hier ligt al een brug.' };
      if (L.brug < 1) return { ok: false, why: 'Je hebt geen brug meer.' };
      return { ok: true };
    case 'fakkel':
      if (!s.h[i]) return { ok: false, why: 'Een fakkel hangt op een muur of toren.' };
      if (s.torch[i]) return { ok: false, why: 'Hier hangt al een fakkel.' };
      if (L.fakkel < 1) return { ok: false, why: 'Je fakkels zijn op.' };
      return { ok: true };
    case 'palen':
      if (!z) return { ok: false, why: 'Hier mag je niet bouwen.' };
      if (lv.terrain[i] !== 'moeras') return { ok: false, why: 'Palen sla je alleen in zachte grond.' };
      if (s.fund[i]) return { ok: false, why: 'Hier staan al palen.' };
      if (L.fundering < 1) return { ok: false, why: 'Je palen zijn op.' };
      return { ok: true };
  }
  return { ok: false, why: 'Onbekend gebaar.' };
}
/* Voert een gebaar uit. Wat erop rust, gaat mee terug naar de voorraad (een fakkel op een muur die verdwijnt). */
export function act(s, op, i) {
  const r = can(s, op, i); if (!r.ok) return r;
  const prev = snap(s, i);
  switch (op) {
    case 'optrekken': s.h[i]++; break;
    case 'afbreken':
      if (s.torch[i]) s.torch[i] = 0;
      else if (s.bridge[i]) s.bridge[i] = 0;
      else if (s.gate[i]) { s.gate[i] = 0; s.h[i] = 1; }
      else if (s.h[i]) s.h[i]--;
      else s.fund[i] = 0;
      break;
    case 'poort': s.gate[i] = 1; s.h[i] = GATE_H; break;
    case 'graven': s.dug[i] = 1; break;
    case 'dichten': s.dug[i] = 0; s.bridge[i] = 0; break;
    case 'brug': s.bridge[i] = 1; break;
    case 'fakkel': s.torch[i] = 1; break;
    case 'palen': s.fund[i] = 1; break;
  }
  s.log.push({ op, i, prev });
  return { ok: true };
}
function snap(s, i) { return [s.h[i], s.gate[i], s.dug[i], s.bridge[i], s.torch[i], s.fund[i]]; }
export function undo(s) { const e = s.log.pop(); if (!e) return false; [s.h[e.i], s.gate[e.i], s.dug[e.i], s.bridge[e.i], s.torch[e.i], s.fund[e.i]] = e.prev; return e; }
/* Een veeg: hetzelfde gebaar op een reeks cellen. Bij optrekken legt de veeg één steenlaag op de hoogte waar ze begon,
   zoals een metselaar een laag legt: cellen die al hoger zijn, slaat ze over. */
export function stroke(s, op, cells) {
  const lv = s.lv, done = [], fail = [];
  if (op !== 'optrekken' || cells.length < 2) { for (const i of cells) { const r = act(s, op, i); if (r.ok) done.push(i); else fail.push([i, r.why]); } return { done, fail }; }
  // de laag ligt op de hoogte van waar je begon (een toren of poort telt niet als maat: dan de volgende cel)
  const ref = cells.find(i => !s.gate[i] && s.h[i] < TOWER) ?? cells[0], lvl = s.h[ref];
  // zijn er lagere cellen in de veeg, dan verleng je de muur op die hoogte; anders komt er overal een laag bij
  const target = cells.some(i => !s.gate[i] && s.h[i] < lvl) ? lvl : lvl + 1;
  for (const i of cells) {
    if (s.gate[i] || s.h[i] >= target) continue;
    while (s.h[i] < target) { const r = act(s, op, i); if (!r.ok) { fail.push([i, r.why]); break; } done.push(i); }
  }
  return { done, fail };
}
export function clone(s) { const t = newState(s.lv); for (const k of ['h', 'gate', 'dug', 'bridge', 'torch', 'fund']) t[k].set(s[k]); return t; }
/* Een bouw als lijst van gebaren [op, x, y] (zo bewaart de oplosser zijn oplossing). */
export function fromList(lv, list) { const s = newState(lv); for (const [op, x, y] of list) { const r = act(s, op, idx(lv, x, y)); if (!r.ok) throw new Error(`${op} ${x},${y}: ${r.why}`); } return s; }
export function toList(s) {
  const lv = s.lv, out = [], xy = i => [i % lv.W, i / lv.W | 0];
  for (let i = 0; i < lv.N; i++) if (s.fund[i]) out.push(['palen', ...xy(i)]);
  for (let i = 0; i < lv.N; i++) if (s.dug[i]) out.push(['graven', ...xy(i)]);
  for (let i = 0; i < lv.N; i++) { const n = s.gate[i] ? 1 : s.h[i]; for (let k = 0; k < n; k++) out.push(['optrekken', ...xy(i)]); if (s.gate[i]) out.push(['poort', ...xy(i)]); }
  for (let i = 0; i < lv.N; i++) if (s.bridge[i]) out.push(['brug', ...xy(i)]);
  for (let i = 0; i < lv.N; i++) if (s.torch[i]) out.push(['fakkel', ...xy(i)]);
  return out;
}

/* ---------- water ---------- */
/* Water stroomt van de rivier in gegraven cellen op hetzelfde of een lager terras. */
export function waterMap(s) {
  const lv = s.lv, N = lv.N, w = new Uint8Array(N), q = [];
  for (let i = 0; i < N; i++) if (lv.terrain[i] === 'rivier') { w[i] = 1; q.push(i); }
  const order = new Int32Array(N).fill(-1);
  let head = 0, t = 0;
  while (head < q.length) {
    const i = q[head++];
    for (const j of nb6(lv, i)) if (!w[j] && s.dug[j] && lv.lev[j] <= lv.lev[i]) { w[j] = 1; order[j] = ++t; q.push(j); }
  }
  return { w, order };
}

/* ---------- lopen ---------- */
/* Rovers: ophaalbrug omhoog, poort dicht, klimmen tot 'klim' lagen. Dorpelingen: alleen over vrije grond, door poorten en over bruggen.
   Iedereen: hoogstens één terras op of af per stap. */
export function passMap(s, who, klim) {
  const lv = s.lv, N = lv.N, { w } = waterMap(s), ok = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const t = lv.terrain[i];
    if (t === 'bos' || t === 'blok' || lv.marks.H.includes(i)) continue;
    if (w[i]) { ok[i] = who === 'dorpeling' && s.bridge[i] ? 1 : 0; continue; }
    if (who === 'dorpeling') ok[i] = s.h[i] === 0 || s.gate[i] ? 1 : 0;
    else ok[i] = s.gate[i] ? (klim >= GATE_H ? 1 : 0) : (s.h[i] <= klim ? 1 : 0);
  }
  return ok;
}
export function bfs(s, starts, who, klim) {
  const lv = s.lv, N = lv.N, pass = passMap(s, who, klim), d = new Int32Array(N).fill(-1), prev = new Int32Array(N).fill(-1), q = [];
  for (const i of starts) if (pass[i] || lv.marks.p.includes(i) || lv.entries.includes(i)) { d[i] = 0; q.push(i); }
  let h = 0;
  while (h < q.length) { const i = q[h++]; for (const j of lv.walk[i]) if (d[j] < 0 && pass[j]) { d[j] = d[i] + 1; prev[j] = i; q.push(j); } }
  return { dist: d, prev };
}
export function pathTo(prev, i) { const p = []; while (i >= 0) { p.push(i); i = prev[i]; } return p.reverse(); }
/* ---------- zicht ---------- */
/* Straal van a naar b door de wereld; per doorkruiste cel: hoeveel lagen er mogen staan. */
export const TREE_H = 2.6;
export function rayCells(lv, a, az, b, bz, skip = []) {
  const [ax, ay] = cellXZ(a % lv.W, a / lv.W | 0), [bx, by] = cellXZ(b % lv.W, b / lv.W | 0);
  const L = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.ceil(L * 10)), seen = new Map();
  for (let k = 1; k < n; k++) {
    const t = k / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
    const i = worldToCell(lv, x, y);
    if (i < 0 || skip.includes(i)) continue;
    const room = z - lv.elev[i];
    const pr = seen.get(i);
    if (pr === undefined || room < pr) seen.set(i, room);
  }
  const out = [];
  for (const [i, room] of seen) {
    if (lv.terrain[i] === 'bos' && room < TREE_H) return null;
    if (lv.terrain[i] === 'blok' && room < 1.2) return null;
    if (room < 0) return null;
    out.push([i, Math.floor(room + 1e-9)]);
  }
  return out;
}
export const EYE = 1.2;
export function gateSightRay(lv, gi) {
  const w = lv.marks.W[0]; if (w === undefined) return null;
  return rayCells(lv, w, lv.elev[w] + EYE, gi, lv.elev[gi] + 1.0, [gi, w]);
}
export function towerSightRay(lv, ti, xi) {
  return rayCells(lv, ti, lv.elev[ti] + 3.2, xi, lv.elev[xi] + .3, [ti, xi]);
}

function rayClear(s, ray) { if (!ray) return false; for (const [i, maxH] of ray) if (s.h[i] > maxH) return false; return true; }

/* ---------- licht ---------- */
export const LIGHT_R = { fakkel: 2.2, toren: 3.1 };
export function lightSources(s) {
  const out = [];
  for (let i = 0; i < s.lv.N; i++) { if (s.torch[i]) out.push([i, LIGHT_R.fakkel]); if (isTower(s, i)) out.push([i, LIGHT_R.toren]); }
  return out;
}
export function litBy(lv, i, src, r) { return worldDist(lv, i, src) <= r + 1e-9; }

/* ---------- de uitdagingen ---------- */
export const GOAL_TEXT = {
  indringers: g => g.klim >= 9 ? 'Deze rovers dragen lange ladders. Alleen water of een klif houdt ze tegen.' : g.klim ? 'De rovers hebben korte ladders: ze klimmen over één laag stenen.' : 'Vannacht sluipen rovers rond. Ze mogen het binnenplein niet bereiken.',
  evacuatie: g => g.stappen ? `Er komt een zandstorm. Alle dorpelingen moeten binnen ${g.stappen} stappen op het binnenplein zijn.` : 'Er komt een zandstorm. Alle dorpelingen moeten het binnenplein kunnen bereiken.',
  storm: () => 'De storm test je burcht: een poort moet tussen twee muren staan, en geen muur mag los staan.',
  zicht: g => g.doel === 'uitkijk' ? 'Vanop een toren moet de wachter het rode vaandel zien.' : 'Reizigers op de weg moeten de poort kunnen zien.',
  nacht: () => 'Het wordt nacht. Elke poort en elke gemarkeerde plek moet verlicht zijn.',
  gracht: () => 'Het water van de rivier moet tot aan de molensteen lopen.',
  poorten: g => `Bouw precies ${g.n} poort${g.n > 1 ? 'en' : ''}.`,
};
export const GOAL_NAME = { indringers: 'Rovers', evacuatie: 'Zandstorm', storm: 'Windkracht', zicht: 'Zichtlijn', nacht: 'Nachtwacht', gracht: 'Water', poorten: 'Poorten' };
// een poort staat goed als er langs één van de drie assen aan beide kanten muur staat
export function gateAxisOf(s, i) { for (let a = 0; a < 3; a++) { const u = neighbor(s.lv, i, a), v = neighbor(s.lv, i, a + 3); if (u >= 0 && v >= 0 && s.h[u] && !s.gate[u] && s.h[v] && !s.gate[v]) return a; } return -1; }

export function runGoal(s, g) {
  const lv = s.lv;
  switch (g.t) {
    case 'indringers': {
      const klim = g.klim ?? lv.rules.klim;
      const { dist: dd, prev } = bfs(s, lv.entries, 'indringer', klim);
      const hit = lv.marks.V.filter(i => dd[i] >= 0);
      const paths = lv.marks.E.map(e => { const one = bfs(s, [e], 'indringer', klim); let best = -1, bd = 1e9; for (const v of lv.marks.V) if (one.dist[v] >= 0 && one.dist[v] < bd) { bd = one.dist[v]; best = v; } if (best >= 0) return pathTo(one.prev, best); let far = e, fd = 0; for (let i = 0; i < lv.N; i++) if (one.dist[i] > fd) { fd = one.dist[i]; far = i; } return pathTo(one.prev, far); });
      if (hit.length && !paths.some(pp => lv.marks.V.includes(pp[pp.length - 1]))) paths.push(pathTo(prev, hit[0]));
      return { ok: hit.length === 0, paths, why: hit.length ? 'Een rover vond een weg naar binnen.' : 'Geen enkele rover kwam binnen.', reach: dd };
    }
    case 'evacuatie': {
      const fails = [], paths = [];
      for (const p of lv.marks.p) {
        const { dist: dd, prev } = bfs(s, [p], 'dorpeling', 0);
        let best = -1, bd = 1e9; for (const v of lv.marks.V) if (dd[v] >= 0 && dd[v] < bd) { bd = dd[v]; best = v; }
        if (best < 0 || (g.stappen && bd > g.stappen)) fails.push(p);
        paths.push(best >= 0 ? pathTo(prev, best) : [p]);
      }
      return { ok: fails.length === 0, paths, fails, why: fails.length ? (fails.length === 1 ? 'Eén dorpeling' + (g.stappen ? ' geraakte niet op tijd binnen.' : ' kon niet binnen.') : fails.length + ' dorpelingen' + (g.stappen ? ' geraakten niet op tijd binnen.' : ' konden niet binnen.')) : 'Iedereen is veilig binnen.' };
    }
    case 'storm': {
      const fall = [];
      for (let i = 0; i < lv.N; i++) {
        if (s.gate[i]) { if (gateAxisOf(s, i) < 0) fall.push(i); continue; }
        if (s.h[i] && !nb6(lv, i).some(j => s.h[j])) fall.push(i); // een losse pilaar waait om
      }
      return { ok: fall.length === 0, fall, why: fall.length ? 'Een deel van je burcht houdt de wind niet tegen.' : 'Alles staat stevig.' };
    }
    case 'zicht': {
      if (g.doel === 'uitkijk') {
        const xi = lv.marks.X[0], seers = [];
        for (let i = 0; i < lv.N; i++) if (isTower(s, i) && rayClear(s, towerSightRay(lv, i, xi))) seers.push(i);
        return { ok: seers.length > 0, seers, why: seers.length ? 'De wachter ziet het vaandel.' : 'Geen enkele toren ziet het vaandel.' };
      }
      const gates = []; for (let i = 0; i < lv.N; i++) if (s.gate[i]) gates.push(i);
      const vis = gates.filter(i => rayClear(s, gateSightRay(lv, i)));
      return { ok: vis.length > 0, vis, why: !gates.length ? 'Er is nog geen poort.' : vis.length ? 'Vanop de weg zie je de poort.' : 'De poort is niet te zien vanop de weg.' };
    }
    case 'nacht': {
      const src = lightSources(s), gates = []; for (let i = 0; i < lv.N; i++) if (s.gate[i]) gates.push(i);
      const targets = [...lv.marks.L, ...gates], dark = targets.filter(i => !src.some(([j, r]) => litBy(lv, i, j, r)));
      const noGate = g.poort !== false && !gates.length;
      return { ok: dark.length === 0 && targets.length > 0 && !noGate, dark, why: dark.length ? 'Er blijft een donkere plek over.' : noGate ? 'Er is nog geen poort.' : 'Alles is verlicht.' };
    }
    case 'gracht': {
      const { w } = waterMap(s), ok = lv.marks.X.every(i => nb6(lv, i).some(j => w[j]));
      return { ok, why: ok ? 'Het water bereikt de molensteen.' : 'Het water komt er nog niet.' };
    }
    case 'poorten': {
      let n = 0; for (let i = 0; i < lv.N; i++) n += s.gate[i];
      return { ok: n === g.n, why: n === g.n ? 'Precies goed.' : 'Tel je poorten.' };
    }
  }
  throw new Error('onbekend doel ' + g.t);
}

export function runAll(s) {
  const res = s.lv.goals.map(g => ({ g, ...runGoal(s, g) }));
  return { ok: res.every(r => r.ok), res, moves: used(s).stenen, used: used(s) };
}

/* ---------- ster-oordeel: stenen tegenover het minimum ---------- */
/* 'stones' en 'min' mogen ook 'werk' zijn: stenen plus hulpmiddelen (spadesteken, bruggen, fakkels, palen) */
export function stars(lv, stones, min, cfg) {
  if (min == null) return 1;
  if (stones <= min) return 3;
  if (stones <= min + Math.max(cfg?.slack ?? 2, Math.ceil(min * (cfg?.slackPct ?? .15)))) return 2;
  return 1;
}
