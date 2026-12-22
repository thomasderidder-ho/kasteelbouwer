/* Kasteelbouwer – de bouwplaats van de sokkel zelf: brug, trap en keermuur. Zuivere berekening, zelfde onderdelen als werf.js.
   o.bouw = { id: 'brug' | 'trap19' | 'pad1' | 'erf47', stand: 0, 1, 2.. }; de standen staan in SOKKELSTANDEN[soort].
   zetStand(st, o)         → staat waarin dat onderdeel op die stand staat (voor SP.raster)
   sokkelWerf(D, G, o)     → { delen, volk, plaatsen, geleverd, weg }; knipt in G de muur af op de hoogte die al gebouwd is
   plekken(D, u, v, n, x)  → vrije plaatsen voor een hoop langs een pad, tegen de muur of de rand, met minstens 1 m (kar: 1,5 m) doorgang */
import { MOD, S } from './hellingdorp.js';
import { steiger, hoop, werkvloer } from './werf.js';
import { aanvoer } from './aanvoer.js';
const klem = (x, a, b) => Math.max(a, Math.min(b, x)), soortVan = id => String(id).replace(/[-\d]+/, '');

const MUUR = [{ naam: 'Aarde afgestoken, stenen klaar', uitv: 1, f: 0, voorraad: { steen: 1 } }, { naam: 'Onderste lagen gestapeld', uitv: 1, f: .45, voorraad: { steen: .7 } }, { naam: 'Hoger opmetselen vanaf een steiger', uitv: 1, f: .85, voorraad: { steen: .35 } }, { naam: 'Muur af, rest opgeruimd', uitv: 1, f: 1, voorraad: { steen: .12 } }];
export const SOKKELSTANDEN = {
  brug: [{ naam: 'Steen en balken op de oever', uitv: 1, voorraad: { steen: 1, balk: 1 } }, { naam: 'Houten hulpboog, de stenen boog groeit van twee kanten', uitv: 2, voorraad: { steen: .6, balk: .35, kalk: .8 } }, { naam: 'Boog gesloten, borstwering gemetseld', uitv: 3, voorraad: { steen: .2, kalk: .5 } }],
  trap: [{ naam: 'Stenen treden klaar naast de aarden trap', uitv: 0, f: 0, voorraad: { steen: 1 } }, { naam: 'Van onder naar boven: elke trede rust op de vorige', uitv: 1, f: .4, voorraad: { steen: .65 } }, { naam: 'Bijna boven', uitv: 1, f: .8, voorraad: { steen: .3 } }, { naam: 'Trap af', uitv: 1, f: 1, voorraad: { steen: .1 } }],
  pad: MUUR, as: MUUR, plein: MUUR, erf: MUUR };
export const isSokkel = id => typeof id === 'string' && !!SOKKELSTANDEN[soortVan(id)];
const standVan = o => { const L = SOKKELSTANDEN[soortVan(o.bouw.id)]; return L[klem(o.bouw.stand | 0, 0, L.length - 1)]; };
export function zetStand(st, o) { return { ...st, uitv: { ...st.uitv, [o.bouw.id]: standVan(o).uitv } }; }

export function plekken(D, u, v, n = 3, { straal = 24, dicht = null } = {}) { const { nu, nv, punt } = D.plan, ix = (a, b) => b * nu + a, pad = i => D.soort[i] === S.STEEG || D.soort[i] === S.PLEIN, uit = [], bezet = new Set(), K = [];
  const goed = (a, b, y) => { const i = ix(a, b); return a > 1 && b > 1 && a < nu - 2 && b < nv - 2 && pad(i) && !dicht?.has(i) && Math.abs(D.niv[i] - y) < .16; }, brug = D.brug, poort = (a, b) => D.erven.some(e => Math.abs(a - e.poort.u) < 4 && Math.abs(b - e.poort.v) < 3);
  for (let b = Math.max(2, Math.floor(v - straal)); b < Math.min(nv - 2, v + straal); b++) for (let a = Math.max(2, Math.floor(u - straal)); a < Math.min(nu - 6, u + straal); a++) for (const r of [1, -1]) { const y = D.niv[ix(a, b)]; if (pad(ix(a, b - r))) continue; let ok = true;   // tegen de rand: aan de andere kant ligt geen pad
    const vrij = D.eig[ix(a, b)] === 'as' ? 5 : 4; for (let p = 0; p < 4 && ok; p++) { if (pad(ix(a + p, b - r)) || poort(a + p, b)) ok = false; if (brug && a + p >= brug.u0 - 1 && a + p <= brug.u1) ok = false; for (let q = 0; q < vrij && ok; q++) if (!goed(a + p, b + q * r, y)) ok = false; }
    if (!ok) continue; for (const [p, q] of [[-1, 0], [4, 0], [-1, 1], [4, 1]]) if (D.soort[ix(a + p, b + q * r)] === S.TRAP) ok = false; if (ok) K.push({ a, b, r, y, d: Math.hypot(a + 2 - u, (b - v) * 1.4) }); }
  K.sort((p, q) => p.d - q.d); for (const k of K) { if (uit.length >= n) break; const C = []; for (let p = -1; p < 6; p++) for (let q = 0; q < 2; q++) C.push(ix(k.a + p, k.b + q * k.r)); if (C.some(i => bezet.has(i))) continue; C.forEach(i => bezet.add(i)); const m = k.r > 0 ? k.b + .95 : k.b + .05, [x, z] = punt(k.a + 2, m), [x1, z1] = punt(k.a + 3, m), w = punt(k.a + 2, k.b + .5 + 2 * k.r), y = Math.min(...[0, 3].map(p => D.niv[ix(k.a + p, k.b)]));
    uit.push({ x, z, y, hoek: Math.atan2(z1 - z, x1 - x), werker: { x: w[0], z: w[1], y: D.niv[ix(k.a + 2, k.b + 2 * k.r)], ang: Math.atan2(z - w[1], x - w[0]) }, cel: ix(k.a + 2, k.b + 2 * k.r), cellen: C.filter(i => pad(i)) }); }
  return uit; }

// de staande vlakken van een muur, aaneengeregen tot rechte stukken
function muurlijnen(G, id) { const M = new Map(); for (const q of G.keermuur || []) { const m = q[4]; if (m?.id !== id || m.y1 == null || m.a == null || m.b0 == null) continue; const k = (m.vert ? 'u' : 'v') + m.a, l = M.get(k) || M.set(k, []).get(k); l.push([m.b0, m.b1, m.y0, m.y1]); }
  const uit = []; for (const [k, l] of M) { l.sort((a, b) => a[0] - b[0]); let c = null; for (const [b0, b1, y0, y1] of l) { if (c && b0 <= c.b1 + .01 && Math.abs(y0 - c.y0) < .7 && Math.abs(y1 - c.y1) < .7) { c.b1 = Math.max(c.b1, b1); c.y0 = Math.min(c.y0, y0); c.y1 = Math.max(c.y1, y1); } else uit.push(c = { as: k[0], a: +k.slice(1), b0, b1, y0, y1 }); } } return uit; }

export function sokkelWerf(D, G, o) { const id = o.bouw.id, soort = soortVan(id), s = standVan(o), { nu, punt } = D.plan, ix = (a, b) => b * nu + a, delen = [], volk = [], zaad = [...id].reduce((q, c) => q * 31 + c.charCodeAt(0), 7) % 997, laatste = o.bouw.stand >= SOKKELSTANDEN[soort].length - 1; let doel = null, dicht = new Set();
  if (soort === 'brug') { const B = D.brug; if (!B) return null; for (let b = B.v0; b < B.v1; b++) for (let a = B.u0; a < B.u1; a++) dicht.add(ix(a, b)); const m = (B.v0 + B.v1) / 2;
    // de kar komt van de kant waar het dorp ligt: probeer beide oevers, neem de kortste draagweg
    doel = [[B.u0 - 6, m], [B.u1 + 6, m]];
    const op = (u, v, y, dv, werk, rol) => { const [x, z] = punt(u, v), [x2, z2] = punt(u, v + dv); volk.push({ x, z, y, ang: Math.atan2(z2 - z, x2 - x), werk, rol }); };
    if (s.uitv === 2) { op(B.u0 + (B.u1 - B.u0) * .24, B.v0 + 1.3, B.y + .1, 1, 'metselen', 'metselaar'); op(B.u0 + (B.u1 - B.u0) * .74, B.v1 - 1.3, B.y + .1, -1, 'metselen', 'metselaar'); }
    if (s.uitv === 3) { op(B.u0 + (B.u1 - B.u0) * .4, B.v0 + 1.7, B.y, -1, 'metselen', 'metselaar'); op(B.u0 + (B.u1 - B.u0) * .65, B.v1 - 1.7, B.y, 1, 'metselen', 'metselaar'); } }
  else { const T = soort === 'trap' ? D.trappen.find(t => 'trap' + t.id === id) : null; if (soort === 'trap' && !T) return null;
    if (T) { const n = T.treden.length, k = Math.round(s.f * n), q = T.treden[klem(k - 1, 0, n - 1)], e = T.treden[0]; doel = [[e.u - e.op * 3, (e.v0 + e.v1) / 2]]; if (s.f > 0 && s.f < 1) { const w = punt(q.u + q.op * .5, (q.v0 + q.v1) / 2), w2 = punt(q.u + q.op * 2, (q.v0 + q.v1) / 2); volk.push({ x: w[0], z: w[1], y: q.y, ang: Math.atan2(w2[1] - w[1], w2[0] - w[0]), werk: 'metselen', rol: 'steenkapper' }); } }
    // het langste hoge stuk muur wordt gebouwd, hoogstens 8 m tegelijk; een lage muur heeft geen steiger nodig
    const L = muurlijnen(G, id).map(l => ({ ...l, H: l.y1 - l.y0, L: (l.b1 - l.b0) * MOD })).sort((a, b) => Math.min(b.L, 8) * b.H - Math.min(a.L, 8) * a.H)[0]; if (!T && !L) return null;
    if (L && L.L >= 1.4) { const mid = (L.b0 + L.b1) / 2, b0 = Math.max(L.b0, mid - 8), b1 = Math.min(L.b1, mid + 8), P = b => L.as === 'u' ? punt(L.a, b) : punt(b, L.a), c = Math.floor(mid), lo = L.as === 'u' ? [ix(L.a - 1, c), ix(L.a, c)] : [ix(c, L.a - 1), ix(c, L.a)], kant = D.niv[lo[0]] < D.niv[lo[1]] ? -1 : 1, a = P(b0), b = P(b1), w = Math.hypot(b[0] - a[0], b[1] - a[1]); const r = L.as === 'u' ? [punt(L.a, mid), punt(L.a + kant, mid)] : [punt(mid, L.a), punt(mid, L.a + kant)], rl = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), uit = [(r[1][0] - r[0][0]) / rl, (r[1][1] - r[0][1]) / rl], voor = kant < 0 ? lo[0] : lo[1], y = D.niv[voor], h = s.f * L.H;
      if (!T) doel = [L.as === 'u' ? [L.a + kant * 3, mid] : [mid, L.a + kant * 3]];
      if (s.f < 1) knip(G, id, { a, b, w, y0: L.y0, h, uit });
      const buiten = D.soort[voor] === S.LAND || D.soort[voor] === S.SOKKEL; if (!buiten && s.f > 0 && s.f < 1) { const m = { a, b, uit, voet: y, hoogte: h + L.y0 - y, deuren: [], ruim: 2.2 }, vl = werkvloer(m.hoogte); delen.push(...steiger(m, zaad)); for (const k of w > 4 ? [.28, .7] : [.5]) volk.push({ x: a[0] + (b[0] - a[0]) * k + uit[0] * .62, z: a[1] + (b[1] - a[1]) * k + uit[1] * .62, y: y + (vl ? vl + .1 : 0), ang: Math.atan2(-uit[1], -uit[0]), werk: 'metselen', rol: 'metselaar' }); for (let q = Math.floor(b0); q < b1; q++) for (let d = 0; d < 3; d++) dicht.add(L.as === 'u' ? ix(L.a + (kant < 0 ? -1 - d : d), q) : ix(q, L.a + (kant < 0 ? -1 - d : d))); } } }
  // de voorraad ligt langs het pad, zo dicht mogelijk bij het werk
  const keus = doel.map(([u, v]) => { const pl = plekken(D, u, v, Object.keys(s.voorraad).length + (soort === 'brug' ? 0 : 1), { dicht }); if (!pl.length) return null; const H = new Set([...dicht, ...pl.flatMap(p => p.cellen)]), weg = aanvoer(D, null, null, { start: pl[0].cel, dicht: H }) || aanvoer(D, null, null, { start: pl[0].cel, dicht: soort === 'brug' ? dicht : null }); return { pl, weg }; }).filter(Boolean).sort((a, b) => (a.weg ? a.weg.meter.dragen : 1e4) - (b.weg ? b.weg.meter.dragen : 1e4))[0], plaatsen = [];
  const maat = { steen: [1.3, .85], balk: [1.75, .6], kalk: [1.3, .85] }, V = Object.entries(s.voorraad); if (keus) { if (V.length < keus.pl.length && !laatste) V.push(['steen', s.voorraad.steen * .7]); V.forEach(([k, f], i) => { const p = keus.pl[i]; if (!p) return; const [a, b] = maat[k], q = { soort: k, x: p.x, z: p.z, y: p.y, hoek: p.hoek, sx: Math.min(1, 1 / a), sy: Math.min(1, .42 / b) }; plaatsen.push(q); delen.push(...hoop(q, f, zaad + i)); if (!laatste && i < 2) volk.push({ ...p.werker, werk: k === 'balk' ? 'hakken' : k === 'kalk' ? 'kneden' : 'rapen', rol: k === 'balk' ? 'timmerman' : k === 'kalk' ? 'pleisteraar' : 'steenkapper' }); }); }
  return { delen, volk, plaatsen, geleverd: laatste ? [] : V.map(q => q[0]).filter((k, i, l) => l.indexOf(k) === i), weg: keus?.weg || null }; }

/* de muur is nog niet hoger dan h: alles van dat onderdeel erboven zakt tot de laag waar men bezig is, en erachter komt de afgestoken aarde bloot */
function knip(G, id, { a, b, w, y0, h, uit }) { const e = [(b[0] - a[0]) / w, (b[1] - a[1]) / w], lok = p => { const x = p[0] - a[0], z = p[2] - a[1]; return [x * e[0] + z * e[1], x * uit[0] + z * uit[1]]; }, top = t => y0 + Math.max(0, h + (h > 0 ? (Math.abs(Math.sin(Math.round(t / .7) * 12.9)) - .5) * .34 : 0)), aarde = [];
  for (const g of ['keermuur', 'boogsteen', 'vloer', 'randsteen']) if (G[g]) G[g] = G[g].filter(Q => { if (Q[4]?.id !== id) return true; const L = Q.slice(0, 4).map(lok); if (L.some(([t, d]) => t < -.06 || t > w + .06 || Math.abs(d) > .75)) return true; const y = Q.slice(0, 4).map(p => p[1]); if (g === 'keermuur' && Q[4].y1 != null && L.every(([, d]) => Math.abs(d) < .12)) { const { heel, fr, ...m } = Q[4]; aarde.push([...Q.slice(0, 4).map(p => [p[0] - uit[0] * .12, p[1], p[2] - uit[1] * .12, ...p.slice(3)]), { ...m }]); }
    if (g !== 'keermuur') return Math.max(...y) <= top(L[0][0]); if (Math.min(...y) >= Math.max(...L.map(([t]) => top(t))) - .01) return false; for (let k = 0; k < 4; k++) { const t = top(L[k][0]); if (Q[k][1] > t) Q[k] = [Q[k][0], t, ...Q[k].slice(2)]; } return true; });
  if (aarde.length) (G.kant ||= []).push(...aarde); }
