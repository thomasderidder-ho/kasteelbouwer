/* Kasteelbouwer – hellingdorp, laag 3: openingen volgen uit de kamers.
   Regels (Rudofsky over Apanomeria: "no interior staircases, each room being accessible from the outside only", kleine ramen volstaan):
   - elke cel heeft een eigen deur in de kop, als er buiten een vloer op dezelfde hoogte ligt;
   - één maat voor deuren, één voor ramen, één voor het hoge licht boven de deur; de plaats varieert, de maat niet;
   - naast de deur een raam, in een zijgevel een raam per ~3 m; nooit een groot vlak zonder opening;
   - een opening staat vrij: niet in een hoek, niet achter een dwarsmuur, niet half onder de grond. */
import { S, LOOP, MOD, VAK, toeval } from './hellingdorp.js';
// deurblad 0,9 × 1,9 m, raam 0,6 × 0,8 m
export const MAAT = { deur: [.9, 1.9], raam: [.6, .8], licht: [.45, .45] };
const M = (soort) => [MAAT[soort][0] / MOD, MAAT[soort][1]];

// aaneengesloten gevelstukken per volume: as 'v' = gevel dwars op v (kop), as 'u' = zijgevel; kant +1: het volume ligt aan de hoge kant
export function gevelstukken(D) { const { nu, nv } = D.plan, { niv, soort, vol } = D, uit = [];
  for (const as of ['v', 'u']) { const A = as === 'v' ? nv : nu, B = as === 'v' ? nu : nv, stap = as === 'v' ? nu : 1; for (let a = 1; a < A; a++) for (const kant of [1, -1]) { let st = null; for (let b = 0; b <= B; b++) { const i = b < B ? (as === 'v' ? a * nu + b : b * nu + a) : -1, hi = i < 0 ? -1 : kant > 0 ? i : i - stap, lo = i < 0 ? -1 : kant > 0 ? i - stap : i, ok = i >= 0 && soort[hi] === S.DAK && vol[hi] >= 0 && niv[hi] - niv[lo] > .4;
      if (st && (!ok || vol[hi] !== st.vol)) { uit.push(st); st = null; } if (ok) { if (!st) st = { as, a, kant, vol: vol[hi], b0: b, buiten: [], bs: [] }; st.buiten.push(niv[lo]); st.bs.push(soort[lo]); st.b1 = b + 1; } } } }
  return uit; }

// alles waar men te voet komt vanaf het plein: stap ≤ 0,31 m, niet door een muur; ook daken op steeghoogte
export function bereik(D) { const { nu, nv } = D.plan, N = nu * nv, { niv, soort, rand } = D, Z = new Uint8Array(N), buur = i => [i - 1, i + 1, i - nu, i + nu], muur = (i, j) => (Math.abs(i - j) === 1 ? rand.u : rand.v)[Math.max(i, j)]; let st = [];
  for (const s of [S.PLEIN, S.STEEG]) for (let i = 0; i < N && !st.length; i++) if (soort[i] === s) st = [i]; for (const i of st) Z[i] = 1;
  while (st.length) { const i = st.pop(); for (const j of buur(i)) if (!Z[j] && (LOOP.has(soort[j]) || soort[j] === S.DAK) && Math.abs(niv[i] - niv[j]) <= .31 && !muur(i, j)) { Z[j] = 1; st.push(j); } }
  return Z; }

export function gevels(D) { const { nu, nv } = D.plan, { rand } = D, O = D.openingen = [], stukken = D.gevelstukken = gevelstukken(D), perVol = new Map(); for (const g of stukken) { g.o = []; (perVol.get(g.vol) || perVol.set(g.vol, []).get(g.vol)).push(g); }
  // staat een verdieping recht boven een kamer, dan is hun gevel één vlak: het stuk eronder hoort bij de kamer beneden
  for (const W of D.volumes) if (W.laag) for (const K of D.volumes) if (K.huis === W.huis && !K.laag && Math.min(K.u1, W.u1) - Math.max(K.u0, W.u0) > 3) for (const g of perVol.get(W.id) || []) if (!g.gast && Math.min(...g.buiten) < W.vloer - 1.9) { (perVol.get(K.id) || perVol.set(K.id, []).get(K.id)).push(g); }
  const muurHoogte = (g, b) => { const lo = g.kant > 0 ? g.a - 1 : g.a; return g.as === 'v' ? rand.u[lo * nu + b] : rand.v[b * nu + lo]; };   // dwarsmuur die op roosterlijn b tegen de gevel stoot
  function past(g, b0, b1, y0, y1, deur, knik) { const V = D.volumes[g.vol]; if (b0 < g.b0 + (deur ? .6 : .7) || b1 > g.b1 - (deur ? .6 : .7)) return false; if (!knik && Math.floor(b0 / VAK) !== Math.floor((b1 - 1e-6) / VAK)) return false; if (y1 > V.top - .3) return false;
    for (let b = Math.floor(b0 - .3); b < b1 + .3; b++) { const q = b - g.b0; if (q < 0 || q >= g.buiten.length) return false; const n = g.buiten[q]; if (b + 1 > b0 && b < b1) { if (deur ? Math.abs(n - y0) > .26 || !(LOOP.has(g.bs[q]) || g.bs[q] === S.DAK || g.bs[q] === S.LAND || g.bs[q] === S.TUIN) : n > y0 - (y1 - y0 < .5 ? .3 : .7)) return false; } }
    // geen muur vlak voor een opening
    if (y1 - y0 > .5) for (let b = Math.floor(b0); b < b1; b++) for (let q = 1; q < (deur ? 2 : 3); q++) { const c = g.kant > 0 ? g.a - q : g.a + q, i = g.as === 'v' ? c * nu + b : b * nu + c, a2 = g.as === 'v' ? rand.v : rand.u, k2 = g.as === 'v' ? rand.kv : rand.ku, st = g.as === 'v' ? nu : 1; if (a2[i] && D.niv[k2[i] > 0 ? i : i - st] + a2[i] > y0 + (deur ? .35 : (y1 - y0) * .6)) return false; }
    for (let b = Math.ceil(b0 - .8); b <= b1 + .8; b++) if (muurHoogte(g, b) > 0 && b > g.b0 && b < g.b1) return false;
    return !g.o.some(o => b0 < o.b1 + .5 && b1 > o.b0 - .5 && y0 < o.y1 + .15 && y1 > o.y0 - .15); }
  const zet = (g, soort, m, y0, knik) => { const [w, h] = M(soort), b0 = m - w / 2, b1 = m + w / 2; if (!past(g, b0, b1, y0, y0 + h, soort === 'deur', knik)) return null; const o = { as: g.as, a: g.a, kant: g.kant, b0, b1, y0, y1: y0 + h, soort, vol: g.vol, huis: D.volumes[g.vol].huis }; g.o.push(o); O.push(o); return o; };
  const zoek = (g, soort, m, y, sp = 3, knik = false) => { for (let d = 0; d <= sp; d += .5) for (const s of d ? [1, -1] : [1]) { const o = zet(g, soort, m + d * s, y, knik); if (o) return o; } return null; };
  const hoofd = V => { const H = D.huizen.find(q => q.id === V.huis); return !V.laag && H.deuren.find(d => d.vol === V.id || D.volumes[d.vol]?.laag && d.u0 < V.u1 && d.u1 > V.u0); };
  for (const V of D.volumes) { const gs = perVol.get(V.id); if (!gs) continue; const R = toeval(V.id * 137 + V.huis * 29 + 5), vl = V.vloer, h = V.top - vl; let deur = null;
    const koppen = gs.filter(g => g.as === 'v').sort((a, b) => b.kant - a.kant || (b.b1 - b.b0) - (a.b1 - a.b0)), zij = gs.filter(g => g.as === 'u'), d0 = hoofd(V);
    // een bovenkamer gaat bij voorkeur achteraan open, op de steeg erboven
    if (V.laag) for (const g of koppen) { if (g.kant > 0 || deur) continue; const n = g.buiten.filter((x, q) => LOOP.has(g.bs[q]) && Math.abs(x - vl) < .95 || g.bs[q] === S.LAND && Math.abs(x - vl) < .3); if (!n.length) continue; for (const y of new Set(n)) { deur = zoek(g, 'deur', (g.b0 + g.b1) / 2, y, (g.b1 - g.b0) / 2) || zoek(g, 'deur', (g.b0 + g.b1) / 2, y, (g.b1 - g.b0) / 2, true); if (deur) break; } if (deur) { V.bereikbaar = true; const v = koppen.find(q => q.kant > 0); if (v) zoek(v, 'deur', v.b0 + (v.b1 - v.b0) * R.tussen(.3, .7), vl, 3); } }
    if (d0) { const g = koppen.find(q => q.kant > 0 && q.a === d0.v && q.b0 <= d0.u0 && q.b1 >= d0.u1); if (g) deur = zoek(g, 'deur', (d0.u0 + d0.u1) / 2, vl, 4); }
    for (const knik of [false, true]) for (const g of [...koppen, ...zij]) { if (deur) break;   // een deur over een knik in de muur enkel als het niet anders kan
      const w = g.b1 - g.b0; if (w < 3.5) continue; const m = g.b0 + w * R.tussen(.3, .7); for (const y of new Set([vl, ...g.buiten.filter(n => Math.abs(n - vl) < .45)])) { const vrij = g.buiten.flatMap((n, q) => Math.abs(n - y) < .27 ? [g.b0 + q + .5] : []), mv = vrij.length ? (vrij[0] + vrij.at(-1)) / 2 : m; deur = zoek(g, 'deur', knik ? mv : m, y, w / 2, knik) || zoek(g, 'deur', mv, y, 1, knik); if (deur) break; } }
    V.deur = deur;
    // ramen: in de kop naast de deur, met het hoge licht erboven; in de zijgevels om de ~3 m
    const zit = R.kies([1, 1, 1.1, 1.2]);
    for (const g of gs) { const w = g.b1 - g.b0, eigen = deur && g.o.includes(deur); if (w < 2.6) continue; const y = vl + Math.min(zit, h - 1.35);
      if (g.as === 'v' && g.kant > 0) { if (eigen) { const m = (deur.b0 + deur.b1) / 2; if (h >= 2.95 && R.kans(.34)) zet(g, 'licht', m, vl + 2.32); const L = deur.b0 - g.b0, Rr = g.b1 - deur.b1; if (L > 2.4 && (L >= Rr || R.kans(.55))) zoek(g, 'raam', (g.b0 + deur.b0) / 2, y, 1.5); if (Rr > 2.4 && (Rr > L || R.kans(.55))) zoek(g, 'raam', (g.b1 + deur.b1) / 2, y, 1.5); }
        else { const n = Math.max(1, Math.round(w / 6)); for (let q = 0; q < n; q++) zoek(g, 'raam', g.b0 + w * (q + .5 + R.tussen(-.12, .12)) / n, y, w / n / 2); } }
      else { const n = Math.max(1, Math.round(w / 7)); for (let q = 0; q < n; q++) if (q === 0 || R.kans(.75)) { const m = g.b0 + w * (q + .5 + R.tussen(-.2, .2)) / n; zoek(g, 'raam', m, y + .2, w / n / 2) || zoek(g, 'licht', m, V.top - .3 - .45 - .1, w / n / 2); } } } }
  // een gevel die na dit alles nog blind is, krijgt minstens een klein licht waar het past
  for (const g of stukken) { const V = D.volumes[g.vol]; if (g.o.length || V.rol === 'half') continue; let m2 = 0; for (const n of g.buiten) m2 += Math.max(0, V.top - Math.max(n, V.vloer)) * MOD; if (m2 < 7) continue; const m = (g.b0 + g.b1) / 2, w = (g.b1 - g.b0) / 2; for (const knik of [false, true]) for (const y of [V.vloer + 1.4, V.top - .85, V.vloer + 1, V.top - 1.4]) if (!g.o.length) zoek(g, 'licht', m, y, w, knik); }
  // onderbouw: waar de voet van een huis meer dan 2,6 m boven het land uitsteekt, een berging met een klein licht
  for (const g of stukken) { const V = D.volumes[g.vol]; if (V.laag) continue; const w = g.b1 - g.b0; for (let q = 0; q < Math.round(w / 8 + .3); q++) { const m = g.b0 + w * (q + .5) / Math.round(w / 8 + .3), n = Math.max(...g.buiten.slice(Math.max(0, Math.floor(m - g.b0 - 1)), Math.ceil(m - g.b0 + 1))); if (V.vloer - n > 2.4) zoek(g, 'licht', m, V.vloer - 1.1, 2); } }
  overbouwingen(D);
  ladders(D, stukken);
  bergingen(D, D.openingen);
  return D.openingen; }

/* een hoge keermuur onder een steeg of terras is geen dode muur: er zitten gewelfde bergingen achter (stal, kruiken, regenput), met een
   boog van 1,5 m breed, om de 3 tot 4 m. Zo krijgt ook de muur achter plein en tuin een maat. */
function bergingen(D, O) { const { nu, nv } = D.plan, { niv, soort, rand } = D, R = toeval(D.plan.seed * 17 + 3), B = 3;
  const wand = (as, a, b) => { const i = as === 'v' ? a * nu + b : b * nu + a, lo = i - (as === 'v' ? nu : 1); return (LOOP.has(soort[i]) || soort[i] === S.TUIN) && (LOOP.has(soort[lo]) || soort[lo] === S.TUIN) && niv[i] - niv[lo] > 2.45 ? [niv[lo], niv[i], lo] : null; };
  for (const as of ['v', 'u']) { const A = as === 'v' ? nv : nu, L = as === 'v' ? nu : nv; for (let a = 1; a < A; a++) { let st = -1; for (let b = 0; b <= L; b++) { const w = b < L ? wand(as, a, b) : null; if (w && st < 0) st = b; if (!w && st >= 0) { const n = Math.floor((b - st) / 7.2 + .35); for (let q = 0; q < n; q++) { const m0 = st + (b - st) * (q + .5) / n + R.tussen(-.6, .6); for (const d of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2]) { const b0 = Math.round((m0 + d - B / 2) * 2) / 2, b1 = b0 + B; if (b0 < st + .8 || b1 > b - .8 || Math.floor(b0 / VAK) !== Math.floor((b1 - .01) / VAK)) continue; let y = -1e9, y2 = 1e9, vrij = true; for (let c = Math.floor(b0); c < b1; c++) { const k = wand(as, a, c); y = Math.max(y, k[0]); y2 = Math.min(y2, k[1]); if (c > b0 && (as === 'v' ? rand.u : rand.v)[k[2]]) vrij = false; } if (!vrij || y2 - y < 2.4) continue;
        O.push({ as, a, kant: 1, b0, b1, y0: y, y1: y + 1.25 + B * MOD / 2, boog: y + 1.25, soort: 'berging', dicht: R.kans(.6), vol: -1, huis: -1 }); break; } } st = -1; } } } } }

/* een bovenkamer die enkel op een dak uitkomt: is dat dak niet te voet bereikbaar, dan staat er een ladder tegen de voorgevel eronder */
function ladders(D, stukken) { const { nu } = D.plan, Z = bereik(D), { soort, vol, niv } = D; D.ladders = [];
  for (const V of D.volumes) { if (!V.laag || !V.deur || V.bereikbaar) continue; const o = V.deur, lo = o.kant > 0 ? o.a - 1 : o.a, m = Math.floor((o.b0 + o.b1) / 2), start = o.as === 'v' ? lo * nu + m : m * nu + lo; if (Z[start] || soort[start] === S.LAND) { V.bereikbaar = true; continue; }   // van een dak op steeghoogte, of recht van de helling
    // het dakvlak voor de deur, en een gevel eronder waar beneden iemand kan staan
    const T = new Set([start]), st = [start]; while (st.length) { const i = st.pop(); for (const j of [i - 1, i + 1, i - nu, i + nu]) if (!T.has(j) && soort[j] === S.DAK && Math.abs(niv[j] - niv[i]) < .65) { T.add(j); st.push(j); } } if ([...T].some(i => Z[i])) { V.bereikbaar = true; continue; }
    let best = null; for (const g of stukken) { if (D.volumes[g.vol].huis !== V.huis || !T.size) continue; for (let q = 0; q < g.buiten.length; q++) { const b = g.b0 + q, hi = g.kant > 0 ? g.a : g.a - 1, l2 = g.kant > 0 ? g.a - 1 : g.a, i = g.as === 'v' ? hi * nu + b : b * nu + hi, l = g.as === 'v' ? l2 * nu + b : b * nu + l2, h = niv[i] - niv[l]; if (!T.has(i) || !(Z[l] || LOOP.has(soort[l])) || h > 4.7) continue; const dw = g.as === 'v' ? 1 : nu, uit = -g.kant * (g.as === 'v' ? nu : 1), arr = g.as === 'v' ? D.rand.v : D.rand.u, l3 = l + uit; if (Math.abs(niv[l3] - niv[l]) > .3 || arr[Math.max(l, l3)] || arr[Math.max(l3, l3 + uit)] || [l, l3, l + dw, l3 + dw].some(k => (g.as === 'v' ? D.rand.u : D.rand.v)[k])) continue;   // de voet staat vrij, niet in een hofmuur
      if (Math.max(niv[l - dw], niv[l + dw]) > niv[l] + .4) continue; const d = g.o.filter(p => p.b0 < b + 1.2 && p.b1 > b - .2); if (d.some(p => p.soort === 'deur')) continue; const s = h + d.length * 7 + (soort[l] === S.HOF ? -1 : 0) + (g.as === 'u' ? .5 : 0); if (!best || s < best.s) best = { s, as: g.as, a: g.a, kant: g.kant, b: b + .5, y0: niv[l], y1: niv[i] + (D.volumes[g.vol].kruin || 0), huis: V.huis }; } }
    if (best) { const weg = p => p.soort !== 'deur' && p.as === best.as && p.a === best.a && p.kant === best.kant && p.b0 < best.b + .7 && p.b1 > best.b - .7; D.openingen = D.openingen.filter(p => !weg(p)); for (const g of stukken) g.o = g.o.filter(p => !weg(p)); D.ladders.push(best); V.bereikbaar = true; } } }

/* een overbouwde steeg: het dakterras loopt over de steeg door tot op de rand van het lagere huis, met een gewelfde doorgang van 3 tot 4 m
   lang eronder. Enkel waar het huis aan de steeg staat en er beneden een dak op steeghoogte ligt. */
function overbouwingen(D) { const { nu, plan } = { nu: D.plan.nu, plan: D.plan }, { niv, soort, vol, huis } = D; D.over = []; for (const H of D.huizen) { const p = H.kavel, R = toeval(plan.seed * 53 + H.id * 31), v0 = p.v0, v1 = H.vg; if (v1 - v0 > 5 || R() > .7 || D.over.some(o => Math.abs(o.k - p.k) < 1 && Math.abs(o.u0 - p.u0) < 40)) continue; const L = R.int(6, 8); let best = null;
    for (let u0 = H.u0; u0 + L <= H.u1 + 0; u0++) { let ok = true, laag = 1e9; const V = vol[v1 * nu + u0 + 1], top = niv[v1 * nu + u0 + 1]; if (V < 0 || D.volumes[V].laag || top - H.vloer < 2.75) continue; for (let u = u0; u < u0 + L && ok; u++) { if (vol[v1 * nu + u] !== V || soort[(v0 - 1) * nu + u] !== S.DAK && soort[(v0 - 1) * nu + u] !== S.TERRAS || niv[(v0 - 1) * nu + u] > H.vloer + .7 || niv[(v0 - 1) * nu + u] < H.vloer - 2 || soort[(v0 - 2) * nu + u] !== soort[(v0 - 1) * nu + u]) ok = false; laag = Math.min(laag, niv[(v0 - 1) * nu + u]); for (let v = v0; v < v1; v++) if (!LOOP.has(soort[v * nu + u]) || Math.abs(niv[v * nu + u] - H.vloer) > .25) ok = false; } if (ok) { best = { k: p.k, u0, u1: u0 + L, v0: v0 - 1, v1, vloer: H.vloer, laag, top, huis: H.id, vol: V }; if (R.kans(.3)) break; } }
    if (best) { D.over.push(best); D.openingen = D.openingen.filter(o => !(o.soort !== 'deur' && o.as === 'v' && o.a === best.v1 && o.b1 > best.u0 && o.b0 < best.u1 && o.y1 > best.vloer + 2)); } } }
