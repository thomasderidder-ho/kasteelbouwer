/* Kasteelbouwer – de wereld reageert op wat je bouwt. Pure data, geen three.js; draait ook in node.
   Werkt op een adapter, zodat dezelfde regels gelden op een bouwplaats (spoor 2) en in de grote wereld (spoor 1):
     A = { N, nb(i) → buren, step(i, j) → mag je lopend van i naar j (terras), kind(i) → 'gras'|'rots'|'weg'|'rivier'|'bos'|'blok'|'huis'|'moeras',
           grow(i) → mag hier iets groeien (niet in de puzzel, niet op water), entries → randcellen waar vreemden binnenkomen, road(i) → ligt aan de grote weg }
     s = bouwstaat { h, gate, dug, bridge, torch } en water(i) → staat er water (rivier of gevulde gracht).
   Regels (afgestemd met de wereldthread):
     a. bewoners lopen elke dag van huis naar werk en terug; een muur zonder poort snijdt hun weg af, dan wachten ze aan de muur;
     b. dragers brengen elke nieuwe steen vanaf de groeve;
     c. de nederzetting groeit tegen de buitenkant van de muur, liefst bij de poort en aan de weg (in de wereld: growHouse van spoor 1);
     d. een plein ontstaat waar routes samenkomen voor de poort, met een kraam als de poort aan de weg ligt;
     e. kuddes en akkers zoeken de beschermde kant;
     f. fakkels houden volk buiten na donker. */

import { nb6 } from './core.js';

export function passable(A, s, water, i) {
  const k = A.kind(i);
  if (k === 'bos' || k === 'blok' || k === 'huis') return false;
  if (water(i)) return !!s.bridge[i];
  return !s.h[i] || !!s.gate[i];
}
/* kortste weg (BFS) van a naar b; lukt het niet, dan de weg naar de bereikbare cel die het dichtst bij b ligt */
export function route(A, s, water, a, b, distTo = null) {
  const N = A.N, prev = new Int32Array(N).fill(-2), q = [a]; prev[a] = -1;
  for (let h = 0; h < q.length; h++) { const i = q[h]; if (i === b) break; for (const j of A.nb(i)) if (prev[j] === -2 && A.step(i, j) && passable(A, s, water, j)) { prev[j] = i; q.push(j); } }
  let end = b, wacht = false;
  if (prev[b] === -2) { // niet bereikbaar: zo dicht mogelijk bij de bestemming, en daar wachten
    wacht = true; const d = distTo || hexField(A, b); let best = a, bd = d[a];
    for (const i of q) if (d[i] < bd) { bd = d[i]; best = i; }
    end = best;
  }
  const p = []; for (let i = end; i >= 0; i = prev[i]) p.push(i);
  return { path: p.reverse(), wacht };
}
/* afstand in stappen over het raster, zonder muren: om te weten wat 'dichtbij' is */
export function hexField(A, b) {
  const d = new Int32Array(A.N).fill(1e6), q = [b]; d[b] = 0;
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of A.nb(i)) if (d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); } }
  return d;
}
/* binnen en buiten: wat vreemden van de rand kunnen bereiken, is buiten */
export function outside(A, s, water) {
  const o = new Uint8Array(A.N), q = [];
  for (const e of A.entries) if (passable(A, s, water, e) && !s.gate[e]) { o[e] = 1; q.push(e); }
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of A.nb(i)) if (!o[j] && A.step(i, j) && passable(A, s, water, j) && !s.gate[j]) { o[j] = 1; q.push(j); } }
  return o;
}

/* a. de dagroutes van alle bewoners */
export function dagroutes(A, s, water, people) {
  return people.map(p => { const r = route(A, s, water, p.home, p.work); return { id: p.id, path: r.path, wacht: r.wacht }; });
}
/* drukte per cel: hoeveel routes erdoor lopen */
export function verkeer(A, routes) { const t = new Uint16Array(A.N); for (const r of routes) for (const i of r.path) t[i]++; return t; }

/* b. een drager: van de groeve (dichtstbijzijnde rots of de rand aan de weg) naar een cel naast de nieuwe steen */
export function drager(A, s, water, target, quarry) {
  const nbr = A.nb(target).filter(j => passable(A, s, water, j)); if (!nbr.length) return null;
  const goal = nbr[0], r = route(A, s, water, quarry, goal);
  return r.wacht ? null : r.path;
}
export function groeve(A, s, water, near) {
  const d = hexField(A, near); let best = -1, bd = 1e9;
  for (let i = 0; i < A.N; i++) { if (!passable(A, s, water, i)) continue; const rock = A.nb(i).some(j => A.kind(j) === 'rots'); const edge = A.entries.includes(i); if ((rock || edge) && d[i] >= 3 && d[i] < bd) { bd = d[i]; best = i; } }
  return best;
}

/* c + d. groei: nieuwe huizen tegen de muur, een plein voor de poort, een kraam aan de weg.
   mem houdt bij wat al gegroeid is (gen: generatie, huizen, plein, kraam). n = hoeveel huizen er deze keer bijkomen. */
export function groei(A, s, water, routes, mem, n = 2) {
  const out = outside(A, s, water), traffic = verkeer(A, routes), houses = new Set(mem.huizen || []);
  const gates = []; for (let i = 0; i < A.N; i++) if (s.gate[i]) gates.push(i);
  const gd = gates.length ? multiField(A, gates) : null;
  const wallAdj = i => A.nb(i).filter(j => s.h[j] && !s.gate[j]).length;
  // d. plein: de drukste open cellen vlak voor de poort, aan de buitenkant
  let plein = mem.plein || [];
  if (!plein.length && gates.length) {
    const cand = []; for (let i = 0; i < A.N; i++) if (out[i] && A.grow(i) && !s.h[i] && !water(i) && gd[i] <= 2 && gd[i] >= 1 && traffic[i]) cand.push(i);
    cand.sort((a, b) => traffic[b] - traffic[a] || gd[a] - gd[b]); plein = cand.slice(0, 3);
  }
  const busy = new Set(plein);
  let kraam = mem.kraam ?? -1;
  if (kraam < 0 && plein.length) { const k = plein.find(i => A.nb(i).some(j => A.road(j))) ?? (plein.length > 1 ? plein[plein.length - 1] : -1); if (k >= 0 && A.road && A.nb(k).some(j => A.road(j) || plein.includes(j))) kraam = k; }
  // c. huizen: score per kandidaatcel
  const score = i => {
    if (!A.grow(i) || s.h[i] || water(i) || houses.has(i) || busy.has(i) || i === kraam || A.kind(i) !== 'gras') return -1e9;
    if (traffic[i]) return -1e9;                          // nooit op een pad: de wereld blijft begaanbaar
    if (A.nb(i).some(j => A.step(i, j) === false && A.kind(j) !== 'rots')) return -1e9; // niet op een helling
    let sc = 0;
    const wa = wallAdj(i); if (wa) sc += 4 + Math.min(2, wa);  // tegen de burcht
    if (out[i]) sc += 1; else sc += .5;
    if (gd) sc += Math.max(0, 4 - gd[i]);                      // bij de poort
    sc += Math.min(3, A.nb(i).reduce((a, j) => a + traffic[j], 0) * .5); // aan een pad
    sc += A.nb(i).filter(j => houses.has(j)).length * 1.5;     // bij de buren (gegroeid, niet gepland)
    if (A.nb(i).some(j => A.kind(j) === 'rots')) sc += 1;      // tegen de rots, in de schaduw
    return sc;
  };
  const nieuw = [];
  for (let k = 0; k < n; k++) {
    let best = -1, bs = 2.5;
    for (let i = 0; i < A.N; i++) { const sc = score(i); if (sc > bs) { bs = sc; best = i; } }
    if (best < 0) break;
    // een huis mag geen enkele dagroute afsnijden
    houses.add(best);
    const A2 = { ...A, kind: i => houses.has(i) ? 'huis' : A.kind(i) };
    if (routes.some(r => !r.wacht && route(A2, s, water, r.path[0], r.path[r.path.length - 1]).wacht)) { houses.delete(best); busy.add(best); k--; continue; }
    nieuw.push(best);
  }
  return { huizen: [...houses], nieuw, plein, kraam, gen: (mem.gen || 0) + (nieuw.length ? 1 : 0) };
}
function multiField(A, srcs) { const d = new Int32Array(A.N).fill(1e6), q = [...srcs]; for (const i of srcs) d[i] = 0; for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of A.nb(i)) if (d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); } } return d; }

/* e. de kudde: graast op open gras, liefst binnen de muren of in het zicht van een toren */
export function weide(A, s, water, n = 6) {
  const out = outside(A, s, water), towers = []; for (let i = 0; i < A.N; i++) if (s.h[i] >= 3 && !s.gate[i]) towers.push(i);
  const td = towers.length ? multiField(A, towers) : null, cand = [];
  for (let i = 0; i < A.N; i++) if (A.kind(i) === 'gras' && passable(A, s, water, i) && !s.h[i]) cand.push([i, (out[i] ? 0 : 3) + (td && td[i] <= 3 ? 2 : 0)]);
  cand.sort((a, b) => b[1] - a[1]); return cand.slice(0, n).map(c => c[0]);
}

/* f. na donker: wie nog buiten mag zijn (bij fakkel of toren), de rest gaat naar huis */
export function nachtvolk(A, s, routes, lit) { return routes.filter(r => r.path.some(i => lit(i))).map(r => r.id); }

/* een adapter voor een bouwplaats van het spel (core.js parseLevel), met eventueel gegroeide huizen */
export function siteAdapter(lv, extraHuis = new Set()) {
  return {
    N: lv.N, entries: lv.entries,
    nb: i => lv.walkNb ? lv.walkNb[i] : nbOf(lv, i),
    step: (i, j) => Math.abs(lv.lev[i] - lv.lev[j]) <= 1,
    kind: i => extraHuis.has(i) || lv.marks.H.includes(i) ? 'huis' : lv.terrain[i],
    grow: i => !lv.marks.V.includes(i) && !lv.marks.E.includes(i) && !lv.marks.W.includes(i) && !lv.marks.p.includes(i) && !lv.marks.X.includes(i) && !lv.marks.L.includes(i),
    road: i => lv.terrain[i] === 'weg',
  };
}
function nbOf(lv, i) { if (!lv._nb) { lv._nb = []; for (let k = 0; k < lv.N; k++) lv._nb.push(nb6(lv, k)); } return lv._nb[i]; }

/* bewoners van een bouwplaats: per huis een gezin, per dorpeling buiten iemand die naar binnen wil, een herder, en een reiziger op de weg */
export function bewonersVan(lv, R) {
  const P = [], A = siteAdapter(lv), V = lv.marks.V;
  const free = i => !['bos', 'blok', 'rivier'].includes(lv.terrain[i]) && !lv.marks.H.includes(i);
  const door = h => nbOf(lv, h).find(j => free(j) && Math.abs(lv.lev[j] - lv.lev[h]) <= 1) ?? h;
  const fields = []; for (let i = 0; i < lv.N; i++) if (lv.terrain[i] === 'gras' && free(i) && !V.includes(i)) fields.push(i);
  const pick = arr => arr[Math.floor(R() * arr.length)];
  for (const h of lv.marks.H) { const home = door(h); P.push({ id: P.length, home, work: pick(fields) ?? home, job: 'boer' }); P.push({ id: P.length, home, work: V[0] ?? home, job: 'waterhaler' }); }
  for (const p of lv.marks.p) P.push({ id: P.length, home: p, work: V[Math.floor(R() * V.length)] ?? p, job: 'dorpeling' });
  const roads = []; for (let i = 0; i < lv.N; i++) if (lv.terrain[i] === 'weg' || lv.marks.W.includes(i)) roads.push(i);
  if (roads.length >= 2) P.push({ id: P.length, home: roads[0], work: V[0] ?? roads[roads.length - 1], job: 'reiziger' });
  if (V.length && fields.length) P.push({ id: P.length, home: V[V.length - 1], work: pick(fields), job: 'herder' });
  return P.filter(p => p.home !== p.work && A.N);
}
