/* Kasteelbouwer – hellingdorp, laag 3: openingen volgen uit de kamers.
   Regels (Rudofsky over Apanomeria: "no interior staircases, each room being accessible from the outside only", kleine ramen volstaan):
   - elke cel heeft een eigen deur in de kop, als er buiten een vloer op dezelfde hoogte ligt;
   - één maat voor deuren, één voor ramen, één voor het hoge licht boven de deur; de plaats varieert, de maat niet;
   - naast de deur een raam, in een zijgevel een raam per ~3 m; nooit een groot vlak zonder opening;
   - een opening staat vrij: niet in een hoek, niet achter een dwarsmuur, niet half onder de grond. */
import { S, LOOP, MOD, VAK, toeval } from './hellingdorp.js';
export const MAAT = { deur: [1, 2], raam: [.6, .8], licht: [.45, .45] };
const M = (soort) => [MAAT[soort][0] / MOD, MAAT[soort][1]];

// aaneengesloten gevelstukken per volume: as 'v' = gevel dwars op v (kop), as 'u' = zijgevel; kant +1: het volume ligt aan de hoge kant
export function gevelstukken(D) { const { nu, nv } = D.plan, { niv, soort, vol } = D, uit = [];
  for (const as of ['v', 'u']) { const A = as === 'v' ? nv : nu, B = as === 'v' ? nu : nv, stap = as === 'v' ? nu : 1; for (let a = 1; a < A; a++) for (const kant of [1, -1]) { let st = null; for (let b = 0; b <= B; b++) { const i = b < B ? (as === 'v' ? a * nu + b : b * nu + a) : -1, hi = i < 0 ? -1 : kant > 0 ? i : i - stap, lo = i < 0 ? -1 : kant > 0 ? i - stap : i, ok = i >= 0 && soort[hi] === S.DAK && vol[hi] >= 0 && niv[hi] - niv[lo] > .4;
      if (st && (!ok || vol[hi] !== st.vol)) { uit.push(st); st = null; } if (ok) { if (!st) st = { as, a, kant, vol: vol[hi], b0: b, buiten: [], bs: [] }; st.buiten.push(niv[lo]); st.bs.push(soort[lo]); st.b1 = b + 1; } } } }
  return uit; }

export function gevels(D) { const { nu, nv } = D.plan, { rand } = D, O = D.openingen = [], stukken = D.gevelstukken = gevelstukken(D), perVol = new Map(); for (const g of stukken) { g.o = []; (perVol.get(g.vol) || perVol.set(g.vol, []).get(g.vol)).push(g); }
  const muurHoogte = (g, b) => { const lo = g.kant > 0 ? g.a - 1 : g.a; return g.as === 'v' ? rand.u[lo * nu + b] : rand.v[b * nu + lo]; };   // dwarsmuur die op roosterlijn b tegen de gevel stoot
  function past(g, b0, b1, y0, y1, deur) { const V = D.volumes[g.vol]; if (b0 < g.b0 + .7 || b1 > g.b1 - .7) return false; if (Math.floor(b0 / VAK) !== Math.floor((b1 - 1e-6) / VAK)) return false; if (y1 > V.top - .3) return false;
    for (let b = Math.floor(b0 - .3); b < b1 + .3; b++) { const q = b - g.b0; if (q < 0 || q >= g.buiten.length) return false; const n = g.buiten[q]; if (b + 1 > b0 && b < b1) { if (deur ? Math.abs(n - y0) > .26 || !(LOOP.has(g.bs[q]) || g.bs[q] === S.DAK) : n > y0 - .7) return false; } }
    for (let b = Math.ceil(b0 - .8); b <= b1 + .8; b++) if (muurHoogte(g, b) > 0 && b > g.b0 && b < g.b1) return false;
    return !g.o.some(o => b0 < o.b1 + .5 && b1 > o.b0 - .5 && y0 < o.y1 + .15 && y1 > o.y0 - .15); }
  const zet = (g, soort, m, y0) => { const [w, h] = M(soort), b0 = m - w / 2, b1 = m + w / 2; if (!past(g, b0, b1, y0, y0 + h, soort === 'deur')) return null; const o = { as: g.as, a: g.a, kant: g.kant, b0, b1, y0, y1: y0 + h, soort, vol: g.vol, huis: D.volumes[g.vol].huis }; g.o.push(o); O.push(o); return o; };
  const zoek = (g, soort, m, y, sp = 3) => { for (let d = 0; d <= sp; d += .5) for (const s of d ? [1, -1] : [1]) { const o = zet(g, soort, m + d * s, y); if (o) return o; } return null; };
  const hoofd = new Map(D.huizen.flatMap(H => H.deuren.map(d => [d.vol, d])));
  for (const V of D.volumes) { const gs = perVol.get(V.id); if (!gs) continue; const R = toeval(V.id * 137 + V.huis * 29 + 5), vl = V.vloer, h = V.top - vl; let deur = null;
    const koppen = gs.filter(g => g.as === 'v').sort((a, b) => b.kant - a.kant || (b.b1 - b.b0) - (a.b1 - a.b0)), zij = gs.filter(g => g.as === 'u'), d0 = hoofd.get(V.id);
    if (d0) { const g = koppen.find(q => q.kant > 0 && q.a === d0.v && q.b0 <= d0.u0 && q.b1 >= d0.u1); if (g) deur = zoek(g, 'deur', (d0.u0 + d0.u1) / 2, vl, 4); }
    for (const g of [...koppen, ...zij]) { if (deur) break; const w = g.b1 - g.b0; if (w < 3.5) continue; const m = g.b0 + w * R.tussen(.3, .7); for (const y of new Set([vl, ...g.buiten.filter(n => Math.abs(n - vl) < .45)])) { deur = zoek(g, 'deur', m, y, w / 2); if (deur) break; } }
    V.deur = deur;
    // ramen: in de kop naast de deur, met het hoge licht erboven; in de zijgevels om de ~3 m
    const zit = R.kies([1, 1, 1.1, 1.2]);
    for (const g of gs) { const w = g.b1 - g.b0, eigen = deur && g.o.includes(deur); if (w < 2.6) continue; const y = vl + Math.min(zit, h - 1.35);
      if (g.as === 'v' && g.kant > 0) { if (eigen) { const m = (deur.b0 + deur.b1) / 2; if (h >= 2.95 && R.kans(.6)) zet(g, 'licht', m, vl + 2.32); const L = deur.b0 - g.b0, Rr = g.b1 - deur.b1; if (L > 2.4 && (L >= Rr || R.kans(.55))) zoek(g, 'raam', (g.b0 + deur.b0) / 2, y, 1.5); if (Rr > 2.4 && (Rr > L || R.kans(.55))) zoek(g, 'raam', (g.b1 + deur.b1) / 2, y, 1.5); }
        else { const n = Math.max(1, Math.round(w / 6)); for (let q = 0; q < n; q++) zoek(g, 'raam', g.b0 + w * (q + .5 + R.tussen(-.12, .12)) / n, y, w / n / 2); } }
      else { const n = Math.max(1, Math.round(w / 7)); for (let q = 0; q < n; q++) if (q === 0 || R.kans(.75)) { const m = g.b0 + w * (q + .5 + R.tussen(-.2, .2)) / n; zoek(g, 'raam', m, y + .2, w / n / 2) || zoek(g, 'licht', m, V.top - .3 - .45 - .1, w / n / 2); } } } }
  // onderbouw: waar de voet van een huis meer dan 2,6 m boven het land uitsteekt, een berging met een klein licht
  for (const g of stukken) { const V = D.volumes[g.vol]; if (V.laag) continue; const w = g.b1 - g.b0; for (let q = 0; q < Math.round(w / 8 + .3); q++) { const m = g.b0 + w * (q + .5) / Math.round(w / 8 + .3), n = Math.max(...g.buiten.slice(Math.max(0, Math.floor(m - g.b0 - 1)), Math.ceil(m - g.b0 + 1))); if (V.vloer - n > 2.4) zoek(g, 'licht', m, V.vloer - 1.1, 2); } }
  return O; }
