/* Kasteelbouwer – hellingdorp: een massief dorp met platte daken op een helling (referentie Santorini), als één massa.
   Zuivere data, zonder three.js; hellingdorp-beeld.js tekent ze.

   Het uitgangspunt: niet losse huizen die achteraf verbonden worden, maar één raster van modules van 0,5 m dat de hoogtelijnen
   volgt. Elke module heeft één bovenvlak (vloer van een steeg, trede, hof, dak …) en één eigenaar. Een gevel is het hoogteverschil
   tussen twee buurmodules. Daardoor zijn muren vanzelf gedeeld, kan er niets zweven en is er geen restruimte zonder functie.

   De maat volgt uit de helling: een strook (steeg + huis) is zo diep dat het land over die diepte één verdieping stijgt. Het dak van
   het lagere huis ligt dan op de hoogte van de steeg erboven en wordt er het terras van.

   1. maakPlan   het verborgen plan: rooster, stegen langs de hoogtelijn, trappen ertussen, kavels. Vast per plek en zaad.
   2. volgorde   in welke volgorde de kavels bezet raken (of het spel kiest zelf een vrije kavel: kavelBij).
   3. vulDorp    het raster voor een lijst huizen; enkel wat nodig is om ze te bereiken wordt aangelegd. */

export const MOD = .5, TREDE = .2, VAK = 8;                       // module (m), stap in een steeg (m), rechte stukken van 8 modules (4 m)
export const S = { LAND: 0, STEEG: 1, TRAP: 2, HOF: 3, TUIN: 4, DAK: 5, TERRAS: 6, PLEIN: 7, SOKKEL: 8 };
export const LOOP = new Set([S.STEEG, S.TRAP, S.HOF, S.TERRAS, S.PLEIN, S.SOKKEL]);
const RTRAP = .29, rond = (v, q) => Math.round(v / q) * q, klem = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export function toeval(seed) { let a = seed >>> 0 || 1; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.int = (a2, b) => a2 + Math.floor(f() * (b - a2 + 1)); f.tussen = (a2, b) => a2 + f() * (b - a2); f.kans = p => f() < p; f.kies = l => l[Math.floor(f() * l.length)]; return f; }

/* ---------- 1. het plan ---------- */
export function maakPlan({ hoogte, midden, seed = 1, breed = 96, diep = 76, variatie = .5, grenzen = {}, snede = null }) {   // snede: { golf, stroken(k-loze maten uit de helling), kloof } voor een dorpssokkel (sokkelplan.js)
  const R = toeval(seed * 7919 + 13), nu = Math.round(breed / MOD / VAK) * VAK, nv = Math.round(diep / MOD / VAK) * VAK, cu = nu / 2, cv = nv / 2;
  const [mx, mz] = midden;
  // de helling rond het midden: een vlak door de hoogtes
  let a = 0, b = 0, q = 0; for (let dx = -28; dx <= 28; dx += 4) for (let dz = -28; dz <= 28; dz += 4) { if (dx * dx + dz * dz > 800) continue; const h = hoogte(mx + dx, mz + dz); a += dx * h; b += dz * h; q += dx * dx; }
  a /= q; b /= q; const helling = Math.hypot(a, b) || 1e-3;
  // de as: een lijn langs de hoogtelijn door het midden, met zachte knikken om de 4 m
  const L0 = hoogte(mx, mz), op = [a / helling, b / helling], KN = nu / VAK, as = Array(KN + 1), c = KN / 2, STAP = VAK * MOD, KNIK = .034;
  as[c] = { x: mx, z: mz, h: Math.atan2(op[1], op[0]) };          // h = richting bergop
  for (const r of [1, -1]) for (let k = 1; k <= c; k++) { const p = as[c + r * (k - 1)];
    const uit = h => [p.x + r * Math.sin(h) * STAP, p.z - r * Math.cos(h) * STAP];
    // draai zo dat het land voorbij het volgende punt op dezelfde hoogte blijft
    let best = p.h, bs = 1e9; for (let t = -4; t <= 4; t++) { const h = p.h + t / 4 * KNIK, [x, z] = [p.x + r * Math.sin(h) * STAP * 3, p.z - r * Math.cos(h) * STAP * 3], s = Math.abs(hoogte(x, z) - L0) + Math.abs(t) * .05; if (s < bs) { bs = s; best = h; } }
    const [x, z] = uit((p.h + best) / 2); as[c + r * k] = { x, z, h: best }; }
  // plaats van een roosterpunt: rechte lijnen binnen een vak van 4 × 4 m, elk hoekpunt van zo'n vak wat verschoven (met de hand gezet)
  const KV = nv / VAK, hx = new Float32Array((KN + 1) * (KV + 1)), hz = new Float32Array(hx.length), J = toeval(seed * 31 + 5);
  for (let i = 0; i <= KN; i++) for (let j = 0; j <= KV; j++) { const p = as[i], v = (j * VAK - cv) * MOD, k = j * (KN + 1) + i; hx[k] = p.x + Math.cos(p.h) * v + (snede ? snede.golf(i * VAK, j * VAK) * Math.cos(p.h) : (J() - .5) * 1.6 * variatie); hz[k] = p.z + Math.sin(p.h) * v + (snede ? snede.golf(i * VAK, j * VAK) * Math.sin(p.h) : (J() - .5) * 1.6 * variatie); }
  const punt = (u, v) => { const i = klem(Math.floor(u / VAK), 0, KN - 1), j = klem(Math.floor(v / VAK), 0, KV - 1), s = u / VAK - i, t = v / VAK - j, k = j * (KN + 1) + i, k2 = k + KN + 1;
    return [lerp(lerp(hx[k], hx[k + 1], s), lerp(hx[k2], hx[k2 + 1], s), t), lerp(lerp(hz[k], hz[k + 1], s), lerp(hz[k2], hz[k2 + 1], s), t)]; };
  const G = new Float32Array(nu * nv); for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const [x, z] = punt(u + .5, v + .5); G[v * nu + u] = hoogte(x, z); }
  const g = (u, v) => G[klem(Math.round(v), 0, nv - 1) * nu + klem(Math.round(u), 0, nu - 1)];

  // stroken: diepte zo dat het land één verdieping stijgt
  const pitch = klem(3.1 / helling, 7.5, 9.6) / MOD, dL = helling * pitch * MOD, Pmin = Math.max(14, Math.round(pitch - 3)), Pmax = Math.round(pitch + 3);
  const sn = snede?.stroken({ g, cu, cv, nu, nv, helling, punt }), kMin = sn ? sn.kMin : -Math.floor((cv - 14) / pitch), kMax = sn ? sn.kMax : Math.floor((cv - 22) / pitch), stroken = new Map(), vc = k => sn ? sn.vc(k) : cv + k * pitch, Tk = k => sn ? sn.T(k) : L0 + k * dL, pMin = k => sn ? Math.max(17, vc(k + 1) - vc(k) - 3) : Pmin, pMax = k => sn ? vc(k + 1) - vc(k) + 3 : Pmax;
  // kavels per strook: eerst de trappen (versprongen per strook), daartussen kavels van 4 tot 7,5 m
  for (let k = kMin - 1; k <= kMax + 1; k++) { const kav = [], zet = (u0, u1, trap) => kav.push({ id: 0, k, i: kav.length, u0, u1, trap });
    if (sn) for (const q of sn.kavels(k, R)) { zet(q.u0, q.u1, !!q.trap); if (q.kloof) kav.at(-1).kloof = true; }
    let u = sn ? nu : 4, tr = R.int(14, 40) + (k & 1 ? 18 : 0);
    while (u < nu - 8) { const eind = Math.min(tr, nu - 4); let rest = eind - u;
      while (rest > 0) { let w = R.kies([7, 8, 9, 10, 10, 11, 12, 13, 14, 16, 19, 22]); if (rest - w < 7) w = rest <= 16 ? rest : Math.round(rest / 2); if (w < 5) { if (kav.length) kav[kav.length - 1].u1 = eind; else zet(u, eind, false); u = eind; break; } zet(u, u + w, false); u += w; rest = eind - u; }
      if (u >= nu - 8) break; const b2 = R.kies([3, 3, 4]); zet(u, u + b2, true); u += b2; tr = u + R.int(38, 58); }
    // een grens die de speler verschoof (kavel breder of smaller); een trap ernaast schuift mee
    for (const p of kav) { const d = grenzen[k + ':' + p.i] || 0; if (!d) continue; p.u1 += d; let q = kav[p.i + 1]; if (q?.trap) { q.u0 += d; q.u1 += d; q = kav[p.i + 2]; } if (q) q.u0 += d; }
    stroken.set(k, { k, kav }); }
  // de stegen: volgen de hoogtelijn van hun strook, in kleine sprongen
  const lijn = new Map();
  const leg = (k, vorig, r) => { const st = stroken.get(k), v0 = new Int16Array(nu), T = Tk(k); let vv = null;
    const doel = um => { let v = vc(k); for (let n = 0; n < 14; n++) v += klem((T - g(um, v + 2)) / helling / MOD * .5, -3, 3); return klem(v, vc(k) - (sn ? 5 : 9), vc(k) + (sn ? 5 : 9)); };
    const mk = st.kav.findIndex(p => p.u1 > cu);
    const een = (p, buur) => { let v = Math.round(doel((p.u0 + p.u1) / 2)); if (buur != null) v = p.trap || p.kloof || st.kav[p.i - 1]?.kloof || st.kav[p.i + 1]?.kloof ? buur : klem(v, buur - 2, buur + 2);
      if (vorig) { let lo = -1e9, hi = 1e9; for (let u = p.u0; u < p.u1; u++) { const w = vorig[u]; if (r > 0) { lo = Math.max(lo, w + pMin(k - 1)); hi = Math.min(hi, w + pMax(k - 1)); } else { lo = Math.max(lo, w - pMax(k)); hi = Math.min(hi, w - pMin(k)); } } v = klem(v, Math.min(lo, hi), Math.max(lo, hi)); if (buur != null && Math.abs(v - buur) > 3) v = buur + Math.sign(v - buur) * 3; }
      p.v0 = v; p.breed = sn ? sn.breed(k, p) : p.trap && buur != null ? 4 : R.kies([3, 3, 4, 4]); return v; };
    vv = null; for (let i = mk; i < st.kav.length; i++) vv = een(st.kav[i], vv); vv = st.kav[mk].v0; for (let i = mk - 1; i >= 0; i--) vv = een(st.kav[i], vv);
    for (let i = 1; i < st.kav.length; i++) { const A = st.kav[i - 1], B = st.kav[i], d = B.v0 - A.v0; if (d > 0) A.breed = Math.max(A.breed, d + 2); else if (d < 0) B.breed = Math.max(B.breed, 2 - d); }   // stukken steeg overlappen minstens 1 m
    for (const p of st.kav) for (let u = p.u0; u < p.u1; u++) v0[u] = p.v0;
    for (let u = 0; u < st.kav[0].u0; u++) v0[u] = st.kav[0].v0; for (let u = st.kav.at(-1).u1; u < nu; u++) v0[u] = st.kav.at(-1).v0;
    lijn.set(k, v0); return v0; };
  const m0 = leg(0, null, 1); { let p = m0; for (let k = 1; k <= kMax + 1; k++) p = leg(k, p, 1); p = m0; for (let k = -1; k >= kMin - 1; k--) p = leg(k, p, -1); }
  // peil van de steeg per kavel (veelvoud van 0,2 m), treden op de overgang en nooit voor een trap of midden voor een kavel
  const peil = new Map();
  const RMAX = .285, orde = [...stroken.keys()].sort((a2, b2) => Math.abs(a2) - Math.abs(b2));
  for (const k of orde) { const st = stroken.get(k), P = new Float32Array(nu), T = Tk(k), vast = new Uint8Array(nu), K = st.kav;
    for (const kk of [k, k - 1]) for (const p of stroken.get(kk)?.kav || []) if (p.trap || p.kloof) for (let u = p.u0 - 1; u <= p.u1; u++) vast[u] = 1;
    // grenzen: een trap naar een strook die al een peil heeft, mag niet steiler dan RMAX per module
    const lo = K.map(() => -1e9), hi = K.map(() => 1e9), L = K.map(p => { let s = 0; for (let u = p.u0; u < p.u1; u++) s += g(u, p.v0 + (sn ? 6 : p.breed / 2)); return lerp(T, s / (p.u1 - p.u0), .7); });
    const treden = t => { let top = 1e9; for (let u = t.u0; u < t.u1; u++) top = Math.min(top, lijn.get(t.k + 1)[u]); return top - t.v0 - t.breed + 1; };
    const stijg = t => sn ? Math.min(4.2, RMAX * treden(t)) : RMAX * treden(t);   // een trap met luie treden op een strook van 8 m overbrugt hoogstens 4,2 m
    if (k > 0) for (const t of stroken.get(k - 1).kav) if (t.trap) { const um = Math.floor((t.u0 + t.u1) / 2), i = K.findIndex(p => p.u0 <= um && p.u1 > um); if (i >= 0) { hi[i] = Math.min(hi[i], t.peil + stijg(t)); lo[i] = Math.max(lo[i], t.peil + 1); } }
    if (k < 0) K.forEach((t, i) => { if (t.trap) { const um = Math.floor((t.u0 + t.u1) / 2), q2 = peil.get(k + 1)[um]; lo[i] = Math.max(lo[i], q2 - stijg(t)); hi[i] = Math.min(hi[i], q2 - 1); } });
    for (let n = 0; n < 60; n++) { for (let i = 1; i < K.length; i++) { const m = K[i].trap ? 0 : .8, d = L[i] - L[i - 1]; if (Math.abs(d) > m) { const c2 = (Math.abs(d) - m) / 2 * Math.sign(d); L[i] -= c2; L[i - 1] += c2; } } for (let i = 0; i < K.length; i++) L[i] = klem(L[i], lo[i], hi[i]); }
    K.forEach((p, i) => { p.peil = (p.trap || p.kloof) && i ? K[i - 1].peil : Math.min(rond(L[i], TREDE), hi[i] < 1e8 ? Math.floor(hi[i] / TREDE + 1e-6) * TREDE : 1e9); for (let u = p.u0; u < p.u1; u++) P[u] = p.peil; });
    for (let i = 1; i < st.kav.length; i++) { const A = st.kav[i - 1], B = st.kav[i], d = Math.round((B.peil - A.peil) / TREDE); if (!d) continue; const n = Math.abs(d) - 1;
      if (n > 0) { // n tussentreden: in B naast de grens, of in A
        const vrij = (s, e) => { for (let u = s; u < e; u++) if (u < 0 || u >= nu || vast[u]) return false; return true; };
        if (vrij(B.u0, B.u0 + n) && B.u1 - B.u0 >= n + 4) for (let q2 = 0; q2 < n; q2++) P[B.u0 + q2] = A.peil + Math.sign(d) * TREDE * (q2 + 1);
        else if (vrij(A.u1 - n, A.u1)) for (let q2 = 0; q2 < n; q2++) P[A.u1 - n + q2] = A.peil + Math.sign(d) * TREDE * (q2 + 1);
        else { const n2 = Math.min(n, Math.floor((B.u1 - B.u0) / 2)); for (let q2 = 0; q2 < n2; q2++) P[B.u0 + q2] = A.peil + (B.peil - A.peil) * (q2 + 1) / (n2 + 1); } } }
    for (let u = 0; u < st.kav[0].u0; u++) P[u] = st.kav[0].peil; for (let u = st.kav.at(-1).u1; u < nu; u++) P[u] = st.kav.at(-1).peil;
    peil.set(k, P); }
  // kavels die bebouwd kunnen worden, met hun ontwerp
  const kavels = []; let id = 0;
  for (let k = kMin; k <= kMax; k++) for (const p of stroken.get(k).kav) { p.id = id++; p.bruikbaar = !p.trap && !p.kloof && p.u0 >= 6 && p.u1 <= nu - 6; kavels.push(p); }
  const plan = { seed, nu, nv, cu, cv, punt, G, g, hoogte, helling, pitch, dL, L0, kMin, kMax, stroken, lijn, peil, kavels, as, midden };
  // het plein: twee kavels naast elkaar in de middelste strook, waar de steeg breder wordt
  // een plein van 6 tot 11 m breed volstaat; pas als er geen brede kavel is, zijn het er twee
  { const st = stroken.get(0).kav; let best = null, bs = 1e9; for (const A of st) { const w = A.u1 - A.u0; if (A.trap || A.kloof || w < 12) continue; const s = Math.abs((A.u0 + A.u1) / 2 - cu); if (s < 26 && s < bs) { bs = s; best = [A]; } }
    if (!best) for (let i = 0; i + 1 < st.length; i++) { const A = st[i], B = st[i + 1]; if (A.trap || B.trap) continue; const s = Math.abs((A.u0 + B.u1) / 2 - cu) + Math.abs(A.peil - B.peil) * 30; if (s < bs) { bs = s; best = [A, B]; } }
    if (best) { for (const p of best) p.plein = true; plan.plein = best; } }
  return plan;
}

/* ---------- 2. de volgorde ---------- */
// het netwerk van stegen en trappen: van kavel naar kavel in een strook, en via een trap naar de strook erboven
function netwerk(plan) {
  if (plan._net) return plan._net; const N = new Map(), voeg = (a, b, k) => { (N.get(a) || N.set(a, []).get(a)).push([b, k]); (N.get(b) || N.set(b, []).get(b)).push([a, k]); };
  for (const [k, st] of plan.stroken) { if (k < plan.kMin || k > plan.kMax) continue; for (let i = 1; i < st.kav.length; i++) if (!k || !st.kav[i].kloof && !st.kav[i - 1].kloof) voeg(st.kav[i - 1].id, st.kav[i].id, (st.kav[i].u1 - st.kav[i - 1].u0) / 2);
    if (k < plan.kMax) for (const p of st.kav) if (p.trap) { const um = (p.u0 + p.u1) / 2, o = plan.stroken.get(k + 1).kav.find(o2 => o2.u0 <= um && o2.u1 > um); if (o) voeg(p.id, o.id, 26); } }
  return plan._net = N;
}
export function wortel(plan) { return (plan.plein?.[0] || plan.kavels.find(p => p.bruikbaar)).id; }
export function afstanden(plan, net = null) { const N = netwerk(plan), D = new Map(), van = new Map(), open = [[0, wortel(plan)]]; D.set(open[0][1], 0);
  while (open.length) { open.sort((a, b) => a[0] - b[0]); const [d, i] = open.shift(); if (d > D.get(i)) continue; for (const [j, w] of N.get(i) || []) { const nd = d + (net && net.has(i) && net.has(j) ? w * .25 : w); if (nd < (D.get(j) ?? 1e9)) { D.set(j, nd); van.set(j, i); open.push([nd, j]); } } }
  return { D, van }; }
export function volgorde(plan, n) {
  const { D } = afstanden(plan), R = toeval(plan.seed * 101 + 7), vol = new Set(), uit = [], ruis = new Map(plan.kavels.map(p => [p.id, R() * 14]));
  const raakt = (p, o) => Math.abs(p.k - o.k) <= 1 && p.u0 <= o.u1 + (p.k === o.k ? 0 : -2) && p.u1 >= o.u0 + (p.k === o.k ? 0 : 2);
  while (uit.length < n) { let best = null, bs = 1e9; for (const p of plan.kavels) { if (!p.bruikbaar || p.plein || vol.has(p.id) || !D.has(p.id)) continue; let bu = 0; for (const o of plan.kavels) if (vol.has(o.id) && raakt(p, o)) bu++;
      // een huis deelt liefst een zijmuur met een buur, en een gat tussen twee dorpsdelen raakt eerst gevuld
      const kav = plan.stroken.get(p.k).kav, vast = r => { for (let q = 1; q <= 3; q++) { const o = kav[p.i + r * q]; if (!o) return 9; if (vol.has(o.id) || o.plein) return q; } return 9; }, L = vast(-1), Rr = vast(1), rij = kav.some(o => vol.has(o.id) || o.plein);
      const s = D.get(p.id) + ruis.get(p.id) - Math.min(3, bu) * 9 - (L < 9 && Rr < 9 ? 34 : Math.min(L, Rr) === 1 ? 12 : rij ? -16 : 0); if (s < bs) { bs = s; best = p; } }
    if (!best) break; vol.add(best.id); uit.push(best.id); }
  return uit;
}
// de vrije kavel het dichtst bij een punt in de wereld (het spel plaatst een huis)
export function kavelBij(plan, x, z, bezet = new Set()) { let best = null, bd = 1e9; for (const p of plan.kavels) { if (!p.bruikbaar || p.plein || bezet.has(p.id)) continue; const [px, pz] = plan.punt((p.u0 + p.u1) / 2, p.v0 + 9), d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = p; } } return best && bd < 14 ? best.id : null; }

/* ---------- 3. het raster ---------- */
export function vulDorp(plan, huizen, { stapeling = .5, variatie = .5 } = {}) {
  const { nu, nv, G, lijn, peil, stroken } = plan, N = nu * nv;
  const D = { plan, niv: Float32Array.from(G), soort: new Uint8Array(N), huis: new Int16Array(N).fill(-1), vol: new Int16Array(N).fill(-1), volumes: [], huizen: [], muren: [], trappen: [], tuinen: [], bogen: [] };
  const ix = (u, v) => v * nu + u, KAV = new Map(plan.kavels.map(p => [p.id, p])), bezet = new Map(huizen.map(h => [h.kavel, h]));
  const verf = (u0, u1, v0, v1, niv, soort, huis = -1, vol = -1) => { for (let v = v0; v < v1; v++) for (let u = u0; u < u1; u++) { const i = ix(u, v); D.niv[i] = niv; D.soort[i] = soort; D.huis[i] = huis; D.vol[i] = vol; } };
  // a. wat er nodig is aan stegen en trappen: de kortste weg van elk huis naar het plein, bij voorkeur over wat er al ligt
  const nodig = new Set(plan.plein ? plan.plein.map(p => p.id) : [wortel(plan)]);
  for (const h of huizen) { const { van } = afstanden(plan, nodig); let i = h.kavel; const weg = []; while (i != null && !nodig.has(i)) { weg.push(i); i = van.get(i); } for (const j of weg) nodig.add(j); }
  // tussen twee huizen op dezelfde strook loopt de steeg door, ook langs een kavel die nog leeg is (dat wordt een tuin)
  for (const st of stroken.values()) { const kav = st.kav, zit = o => bezet.has(o.id) || o.plein; for (let i = 0; i < kav.length; i++) if (zit(kav[i])) for (let q = 2; q <= 4 && i + q < kav.length; q++) if (zit(kav[i + q])) { if (!kav.slice(i + 1, i + q).some(zit)) for (let j = i + 1; j < i + q; j++) nodig.add(kav[j].id); break; } }
  D.nodig = nodig;
  for (const id of nodig) { const p = KAV.get(id), P = peil.get(p.k); for (let u = p.u0; u < p.u1; u++) verf(u, u + 1, p.v0, p.v0 + p.breed, P[u], S.STEEG); }
  for (const id of nodig) { const p = KAV.get(id); if (!p.trap || !nodig.has(bovenVan(plan, p)?.id)) continue; trap(p); }
  function trap(p) { const boven = lijn.get(p.k + 1), a = p.v0 + p.breed, um = Math.floor((p.u0 + p.u1) / 2), A = peil.get(p.k)[um], B = peil.get(p.k + 1)[um]; let top = 1e9; for (let u = p.u0; u < p.u1; u++) top = Math.min(top, boven[u]);
    const n = top - a, vrij = klem(Math.floor(n + 1 - (B - A) / RTRAP), 0, 3), bd = vrij >= 1 ? Math.round(n * .45) : -1, r = (B - A) / (n + 1 - (bd < 0 ? 0 : vrij)); let y = A;   // een bordes halverwege als er lengte over is
    for (let q = 0; q < n; q++) { if (!(bd >= 0 && q > bd && q <= bd + vrij)) y += r; verf(p.u0, p.u1, a + q, a + q + 1, y, S.TRAP); }
    for (let u = p.u0; u < p.u1; u++) for (let v = top; v < boven[u]; v++) verf(u, u + 1, v, v + 1, B, S.STEEG);
    D.trappen.push({ u0: p.u0, u1: p.u1, v0: a, v1: top, y0: A, y1: B, tred: r }); }
  // b. het plein: de steeg wordt een open vlak, met de helft van de strookdiepte
  if (plan.plein) for (const p of plan.plein) { const b = Math.min(...Array.from({ length: p.u1 - p.u0 }, (_, q) => lijn.get(p.k + 1)[p.u0 + q])), P = peil.get(p.k), diep = b - p.v0 < 20 ? b : p.v0 + 11; D.pleinDiep = diep - p.v0;
    for (let u = p.u0; u < p.u1; u++) { verf(u, u + 1, p.v0, diep, P[u], S.PLEIN); if (diep === b) for (let v = b; v < lijn.get(p.k + 1)[u]; v++) verf(u, u + 1, v, v + 1, P[u], S.PLEIN); } }
  // c. de huizen
  const bovenPeil = (k, u0, u1) => { const l = Array.from(peil.get(k + 1).slice(u0, u1)).sort((a, b) => a - b); return l[l.length >> 1]; };
  for (const h of [...huizen].sort((a, b) => a.kavel - b.kavel)) huis(h);
  function nieuwVol(o) { o.id = D.volumes.length; D.volumes.push(o); return o.id; }
  function naast(p, r) { const o = stroken.get(p.k).kav[p.i + r]; return !!o && (bezet.has(o.id) || o.plein || (o.trap && nodig.has(o.id))); }
  function wilBoven(p) { return toeval(plan.seed * 389 + p.k * 57 + Math.floor((p.i + (p.k & 1)) / 3) * 7)() < .62 * stapeling * 2 && toeval(plan.seed * 211 + p.id)() < .88; }
  function buurBoven(p, r) { const o = stroken.get(p.k).kav[p.i + r]; return !!o && bezet.has(o.id) && wilBoven(o); }
  function huis(h) { const p = KAV.get(h.kavel), R = toeval(plan.seed * 613 + h.kavel * 97 + (h.zaad || 0)), k = p.k, st = h.stadium ?? 2;
    const f0 = p.v0 + p.breed, back = u => lijn.get(k + 1)[u], w = p.u1 - p.u0, bMin = Math.min(...Array.from({ length: w }, (_, q) => back(p.u0 + q)));
    // de rooilijn verspringt per huis: het ene staat aan de steeg, het andere tot 1,5 m terug (daar wordt de steeg breder)
    const terug = klem(toeval(plan.seed * 71 + h.kavel * 13).kies([0, 0, 1, 2, 2, 3]), 0, Math.max(0, bMin - f0 - 13)), f = f0 + terug, d = bMin - f; if (terug) verf(p.u0, p.u1, f0, f, p.peil, S.STEEG, h.kavel);
    const vloer = p.peil, Lb = bovenPeil(k, p.u0, p.u1), H = { id: h.kavel, kavel: p, vloer, vols: [], deuren: [], stadium: st, u0: p.u0, u1: p.u1, v0: f0, vg: f, v1: bMin };
    const passend = (vl, basis) => { const v = basis - vl; return v >= 2.5 && v <= 3.7 ? basis : vl + klem(rond(v, TREDE), 2.6, 3.2); };
    const dak0 = passend(vloer, Lb);
    // de cel is de bouwsteen (zoals de gewelfde cel van Santorini): een vaste overspanning van 3 tot 4,5 m, met de kop naar het dal; lengte,
    // hoogte en stand wisselen. Een bredere kamer bestaat uit cellen naast elkaar, elk met een eigen dak en soms een sprong in de gevel.
    const cel = (u0, u1, v0, v1, top, o) => { if (o.rol !== 'keuken') top = Math.max(top, vloer + 2.4); const id = nieuwVol({ kruin: R.kies([.12, .12, .25, .4, .75]), huis: h.kavel, u0, u1, v0, v1, vloer, top, laag: 0, rol: 'kamer', as: 'v', ...o }); H.vols.push(id);
      for (let u = u0; u < u1; u++) verf(u, u + 1, v0, v1 === 'steeg' ? back(u) : v1, top, S.DAK, h.kavel, id); D.volumes[id].v1 = v1 === 'steeg' ? bMin : v1; return id; };
    const kamer = (u0, u1, v0, v1, top, o = {}) => { const w = u1 - u0; if (w <= 9 || o.heel) return cel(u0, u1, v0, v1, top, o); const n = Math.round(w / 7.4); let a = u0, eerst = -1; const spr = R.int(0, n - 1);
      for (let q = 0; q < n; q++) { const b = q === n - 1 ? u1 : a + Math.round((u1 - a) / (n - q) + R.tussen(-.8, .8)), in2 = v0 === f && q !== spr ? Math.round(R.kies([0, 0, 1, 2, 2]) * Math.min(1, variatie * 2)) : 0; if (in2) verf(a, b, v0, v0 + in2, vloer, S.STEEG, h.kavel); const id = cel(a, b, v0 + in2, v1, top + (q === spr ? 0 : sprong(R.kies([-.6, -.4, -.4, .4, .4, .6]))), o); if (q === spr) eerst = id; a = b; }
      return eerst; };
    const hof = (u0, u1, v0, v1, niv, soort = S.HOF) => { for (let u = u0; u < u1; u++) verf(u, u + 1, v0, v1 === 'steeg' ? back(u) : v1, niv, soort, h.kavel); };
    // vormen, gekozen volgens breedte, diepte en toeval; stadium 0 = één kamer, 1 = tweede kamer, 2 = verdieping
    const links = R.kans(.5) !== !!h.spiegel, wA = klem(Math.round(w * R.tussen(.5, .66)), 6, Math.max(6, w - 4)), split = w >= 11 && w < 18;
    const [a0, a1, b0, b1] = links ? [p.u0, p.u0 + wA, p.u0 + wA, p.u1] : [p.u1 - wA, p.u1, p.u0, p.u1 - wA];
    let hd = klem(R.int(5, 6), 4, d - 6); const dv = () => sprong(R.kies([-.4, -.2, 0, .4, .6])), sprong = x => rond(x * variatie * 2, TREDE);
    let vorm = h.vorm ?? (split ? R.kies(w >= 12 ? ['L', 'hof', 'rij', 'trap', 'trap', 'terras', 'vol'] : ['L', 'L', 'hof', 'rij', 'rij']) : w >= 18 ? R.kies(['vol', 'hof', 'hof']) : R.kies(['vol', 'vol', 'hof', 'terras'])), eigenTrap = (Lb - vloer) / (bMin - f + 1); H.vorm = vorm;
    if (h.vorm == null) { if (vorm === 'terras' && Math.abs(dak0 - Lb) > .3) vorm = 'vol'; if (vorm === 'trap' && (eigenTrap > .29 || eigenTrap < .1)) vorm = 'rij'; H.vorm = vorm; }
    // een verdieping staat nooit recht boven een hele kamer: er blijft minstens 1,5 m dakterras voor, anders is er geen toegang
    if (vorm === 'hof' && (h.boven || h.vorm == null && wilBoven(p))) { hd = Math.max(4, Math.min(hd, d - 9)); if (d - hd < 9) H.vorm = vorm = w >= 11 && w < 18 ? 'L' : 'vol'; }
    const boven = h.boven ?? (st >= 2 && wilBoven(p) && (naast(p, -1) || naast(p, 1)));
    if (h.boven && vorm === 'terras') H.vorm = vorm = 'vol';
    if (vorm === 'vol') kamer(p.u0, p.u1, f, 'steeg', dak0, w >= 12 && w <= 14 && R.kans(.3) ? { heel: true, as: 'u' } : {});
    else if (vorm === 'terras') { const v = f + klem(Math.round(d * .62), 7, d - 3); kamer(p.u0, p.u1, f, v, dak0 - (R.kans(.5) ? .4 : 0)); hof(p.u0, p.u1, v, 'steeg', dak0, S.TERRAS); }
    else if (vorm === 'hof') { hof(p.u0, p.u1, f, f + hd, vloer); kamer(p.u0, p.u1, f + hd, 'steeg', dak0); if (st >= 1 && w >= 12) { const kw = R.int(4, 5); links ? kamer(p.u0, p.u0 + kw, f, f + hd, vloer + 2.2, { rol: 'keuken' }) : kamer(p.u1 - kw, p.u1, f, f + hd, vloer + 2.2, { rol: 'keuken' }); } }
    else if (vorm === 'L') { kamer(a0, a1, f, 'steeg', dak0); hof(b0, b1, f, f + hd, vloer); if (st >= 1) kamer(b0, b1, f + hd, 'steeg', dak0 + dv()); else hof(b0, b1, f + hd, 'steeg', vloer + .4); }
    else if (vorm === 'trap') { const tw = R.int(2, 3), kw = Math.floor((w - tw) / 2) + (R.kans(.5) ? 1 : 0), t0 = links ? p.u0 + kw : p.u1 - kw - tw, n = bMin - f, dk = Lb;   // een eigen trap tussen twee kamers, van de steeg naar het dak en de steeg erboven
      kamer(links ? p.u0 : t0 + tw, links ? t0 : p.u1, f, 'steeg', dak0); for (let q = 0; q < n; q++) verf(t0, t0 + tw, f + q, f + q + 1, vloer + (dk - vloer) * (q + 1) / (n + 1), S.TRAP, h.kavel); for (let u = t0; u < t0 + tw; u++) verf(u, u + 1, bMin, back(u), dk, S.TERRAS, h.kavel);
      D.trappen.push({ u0: t0, u1: t0 + tw, v0: f, v1: bMin, y0: vloer, y1: dk, tred: (dk - vloer) / (n + 1), eigen: h.kavel });
      const c0 = links ? t0 + tw : p.u0, c1 = links ? p.u1 : t0, c = R.kies([0, 2, 3]); if (st >= 1) { if (c) hof(c0, c1, f, f + c, vloer, S.STEEG); kamer(c0, c1, f + c, 'steeg', dak0 + dv()); } else hof(c0, c1, f, 'steeg', vloer); }
    else { kamer(a0, a1, f, 'steeg', dak0); if (st >= 1) { const in2 = R.kies([0, 0, 2]); if (in2) hof(b0, b1, f, f + in2, vloer, S.STEEG); kamer(b0, b1, f + in2, 'steeg', dak0 + dv()); } else hof(b0, b1, f, 'steeg', vloer); }
    // de verdieping: op het achterste deel, tegen de steeg erboven; het dak ervoor blijft terras. Verdiepingen komen in groepjes, zodat ze
    // tegen elkaar aansluiten, en pas als het huis aan weerszijden buren heeft: aan het einde van een rij loopt het dorp af.
    if (boven && vorm !== 'terras') { const A = D.volumes[H.vols[0]], diep = klem(R.int(6, 11), 6, bMin - A.v0 - 3), v0 = bMin - diep, naarL = buurBoven(p, -1) || !buurBoven(p, 1); let u0 = A.u0, u1 = A.u1, max = 10; if (u1 - u0 > max) { if (naarL) u1 = u0 + max; else u0 = u1 - max; }
      if (diep >= 6) { const basis = A.top, top = rond(Math.max(basis, Lb) + R.tussen(2.4, 3), TREDE), op = (a2, b2, va, vb, t, o) => { const id = nieuwVol({ huis: h.kavel, u0: a2, u1: b2, v0: va, v1: vb, vloer: basis, top: t, laag: 1, rol: 'boven', as: 'v', kruin: R.kies([.12, .15, .3, .5]), ...o }); H.vols.push(id); for (let u = a2; u < b2; u++) verf(u, u + 1, va, vb === bMin ? back(u) : vb, t, S.DAK, h.kavel, id); };
        op(u0, u1, v0, bMin, top);
        // tussenmaten: een halve hoogte ernaast of ervoor (opgang, berging, oven), zodat de massa trapt in plaats van als doos op een plint te staan
        const half = basis + R.kies([1.8, 2, 2.2]), rest = u0 > p.u0 && D.soort[ix(u0 - 1, v0)] === S.DAK ? [p.u0, u0] : u1 < p.u1 && D.soort[ix(u1, v0)] === S.DAK ? [u1, p.u1] : null;
        if (rest && rest[1] - rest[0] >= 5 && R.kans(.85)) { const br = Math.min(rest[1] - rest[0], R.int(5, 10)), v2 = Math.min(bMin - 5, v0 + R.int(1, 3)), t2 = Math.max(top - R.kies([0, .4, .6, .8]), basis + 2.4); let vrij = true; const [x0, x1] = rest[1] === u0 ? [u0 - br, u0] : [u1, u1 + br]; for (let u = x0; u < x1; u++) if (D.soort[ix(u, v2)] !== S.DAK) vrij = false; if (vrij) { op(x0, x1, v2, bMin, t2); if (rest[1] === u0) u0 -= br; else u1 += br; } }
        const ruimL = rest && rest[0] === p.u0 && rest[1] >= u0 ? u0 - p.u0 : 0, ruimR = rest && !ruimL ? p.u1 - u1 : 0, dakVrij = (a2, b2, v) => { for (let u = a2; u < b2; u++) for (let w2 = v; w2 < bMin; w2++) if (D.soort[ix(u, w2)] !== S.DAK) return false; return true; };
        if (Math.max(ruimL, ruimR) >= 3 && R.kans(.7)) { const br = Math.min(Math.max(ruimL, ruimR), R.int(4, 7)), v2 = v0 + R.int(0, 2), [x0, x1] = ruimL ? [u0 - br, u0] : [u1, u1 + br]; if (dakVrij(x0, x1, v2)) op(x0, x1, v2, bMin, half, { rol: 'half' }); }
        else if (R.kans(.5) && v0 - A.v0 >= 6) { const br = Math.min(R.int(3, 5), u1 - u0 - 4); if (br >= 3) R.kans(.5) ? op(u0, u0 + br, v0 - R.int(3, 4), v0, half, { rol: 'half' }) : op(u1 - br, u1, v0 - R.int(3, 4), v0, half, { rol: 'half' }); } } }
    D.huizen.push(H); }
  // d. wat overblijft tussen gebouwen: een ommuurde tuin op één of twee terrassen
  const gebouwd = i => D.soort[i] !== S.LAND;
  for (const p of plan.kavels) { if (p.trap || bezet.has(p.id) || p.plein) continue; const kav = stroken.get(p.k).kav, L = kav[p.i - 1], Rr = kav[p.i + 1], zij = o => o && (bezet.has(o.id) || o.plein || (o.trap && nodig.has(o.id) && nodig.has(bovenVan(plan, o)?.id)));
    const dicht = r => { for (let q = 1; q <= 3; q++) { const o = kav[p.i + r * q]; if (!o) return false; if (bezet.has(o.id) || o.plein) return true; } return false; };
    if (nodig.has(p.id) && (zij(L) && zij(Rr) || dicht(-1) && dicht(1))) { tuin(p, p.v0 + p.breed); continue; }
  }
  if (plan.plein) for (const p of plan.plein) if (D.soort[ix(p.u0 + 1, p.v0 + 12)] !== S.PLEIN) tuin(p, p.v0 + 11);
  function tuin(p, f) { const back = u => lijn.get(p.k + 1)[u], bMin = Math.min(...Array.from({ length: p.u1 - p.u0 }, (_, q) => back(p.u0 + q))), Lb = bovenPeil(p.k, p.u0, p.u1), d = bMin - f; if (d < 3) { for (let u = p.u0; u < p.u1; u++) verf(u, u + 1, f, back(u), Lb, S.TERRAS); return; }
    const m = d >= 10 ? f + Math.round(d / 2) : bMin, r = Lb - p.peil, n1 = p.peil + TREDE, n2 = p.peil + rond(r * .5, TREDE);
    for (let u = p.u0; u < p.u1; u++) { verf(u, u + 1, f, m === bMin ? back(u) : m, n1, S.TUIN); if (m !== bMin) verf(u, u + 1, m, back(u), n2, S.TUIN); }
    D.tuinen.push({ kavel: p.id, u0: p.u0, u1: p.u1, v0: f, v1: bMin, m, n1, n2 }); }
  naloop(D); grondVorm(D); uiteinden(D, stroken, nodig, KAV); randen(D); poorten(D); D.stompen();
  return D;
}
export function bovenVan(plan, p) { const um = (p.u0 + p.u1) / 2; return plan.stroken.get(p.k + 1)?.kav.find(o => o.u0 <= um && o.u1 > um); }

// het land rond het dorp: afgegraven tegen de achterkant van huizen en langs stegen, met een helling van hoogstens 45°
/* hoe een steeg aan de dalkant eindigt, per kavel: 'land' (de helling sluit gewoon aan), 'ruw' (een muur van gestapelde steen), 'zit' (lage
   witte zitmuur) of 'wit' (borstwering). Nooit twee keer hetzelfde naast elkaar, zodat er geen balustrade rond het dorp loopt. */
export function onderrand(D, u, v) { if (!D.randSoort) { D.randSoort = new Map(); D.randRij = [...D.plan.stroken.entries()].map(([k, s]) => [k, s.kav]); for (const [k, kav] of D.randRij) { let vorig = ''; for (const p of kav) { const R = toeval(D.plan.seed * 37 + p.id * 19); let s = p.trap ? 'zit' : R.kies(['land', 'land', 'ruw', 'ruw', 'zit', 'wit']); if (s === vorig) s = s === 'land' ? 'ruw' : 'land'; D.randSoort.set(p.id, s); vorig = s; } } }
  for (const [k, kav] of D.randRij) { if (Math.abs(D.plan.lijn.get(k)[u] - v) > 3) continue; const p = kav.find(q => q.u0 <= u && q.u1 > u); if (p) return D.randSoort.get(p.id); } return 'ruw'; }
export function grondVorm(D) { const { nu, nv } = D.plan, max = new Float32Array(nu * nv).fill(1e9), Q = [];
  for (let v = 1; v < nv - 1; v++) for (let u = 1; u < nu - 1; u++) { const i = v * nu + u; if (D.soort[i] !== S.LAND) continue; let m = 1e9; for (const j of [i - 1, i + 1, i - nu, i + nu]) if (D.soort[j] !== S.LAND) m = Math.min(m, D.soort[j] === S.DAK ? D.niv[j] - .25 : D.niv[j] + 1); if (m < D.niv[i]) { max[i] = m; Q.push(i); } }
  while (Q.length) { const i = Q.pop(); for (const j of [i - 1, i + 1, i - nu, i + nu]) if (j >= 0 && j < max.length && D.soort[j] === S.LAND && max[i] + .5 < Math.min(max[j], D.niv[j])) { max[j] = max[i] + .5; Q.push(j); } }
  for (let i = 0; i < max.length; i++) if (max[i] < D.niv[i]) D.niv[i] = max[i];
  // aan de benedenkant is tegen de keermuur aangevuld: er blijft hoogstens 0,7 m muur boven het land, geen vestingwal
  const A = []; for (let v = 1; v < nv - 1; v++) for (let u = 1; u < nu - 1; u++) { const i = v * nu + u, s = D.soort[i + nu]; if (D.kloofM?.[i]) continue; if (D.soort[i] === S.LAND && (LOOP.has(s) || s === S.TUIN)) { const t = D.niv[i + nu] - (s !== S.TUIN && onderrand(D, u, v + 1) === 'land' ? .12 : .7); if (D.niv[i] < t) { D.niv[i] = t; A.push(i); } }
    for (const z of [i - 1, i + 1]) if (D.soort[i] === S.LAND && D.soort[z] === S.STEEG && D.niv[i] < D.niv[z] - .5) { D.niv[i] = D.niv[z] - .12; A.push(i); } }
  while (A.length) { const i = A.pop(), y = D.niv[i] - .36; for (const j of [i - 1, i + 1, i - nu]) if (D.soort[j] === S.LAND && D.niv[j] < y - .02 && !D.kloofM?.[j]) { if ([j - 1, j + 1, j - nu, j + nu].some(k => D.soort[k] === S.DAK)) continue; D.niv[j] = y; A.push(j); } } }

/* waar een steeg het dorp uit loopt, houdt ze niet op met een muur in de lucht: het land is er aangevuld tot op steeghoogte en loopt
   flauw af, en een voetpad volgt van daar de hoogtelijn. */
export function uiteinden(D, stroken, nodig, KAV) { const { nu, nv, g } = D.plan, { niv, soort } = D, ix = (u, v) => v * nu + u, pad = D.pad = new Float32Array(nu * nv);
  for (const id of nodig) { const p = KAV.get(id), kav = stroken.get(p.k).kav; for (const r of [-1, 1]) { const o = kav[p.i + r]; if (o && (nodig.has(o.id) || o.kloof)) continue; const u0 = r > 0 ? p.u1 : p.u0 - 1; if (u0 < 2 || u0 >= nu - 2 || soort[ix(u0 - r, p.v0 + 1)] !== S.STEEG) continue;
    const y0 = niv[ix(u0 - r, p.v0 + 1)], Q = []; let m = p.v0 + p.breed / 2;
    for (let q = 0; q < 34; q++) { const u = u0 + r * q; if (u < 3 || u >= nu - 3) break; let b = 0, bs = 1e9; for (const d of [-.5, 0, .5]) { const s = Math.abs(g(u + r * 3, m + d) - (y0 - .3)) + Math.abs(d) * .1; if (s < bs) { bs = s; b = d; } } if (q > 3) m += b; let vrij = true; const h = p.breed / 2 * (q < 6 ? 1 : .75); for (let v = Math.floor(m - h); v < m + h; v++) { const i = ix(u, v); if (soort[i] !== S.LAND || D.kloofM?.[i]) { vrij = false; break; } } if (!vrij) break;
      for (let v = Math.floor(m - h); v < m + h; v++) { const i = ix(u, v); pad[i] = Math.max(pad[i], 1 - q / 34); const y = y0 - .04 - q * .13; if (niv[i] < y) { niv[i] = y; Q.push(i); } } }
    while (Q.length) { const i = Q.pop(), y = niv[i] - .3; for (const j of [i - 1, i + 1, i - nu, i + nu]) if (soort[j] === S.LAND && niv[j] < y - .02 && !D.kloofM?.[j]) { let dak = false; for (const k of [j - 1, j + 1, j - nu, j + nu]) if (soort[k] === S.DAK && niv[k] < y + 1.2) dak = true; if (dak) continue; niv[j] = y; Q.push(j); } } } } }

/* randen: per zijde tussen twee modules een borstwering of tuinmuur. as 'u' = de zijde links van (u, v), 'v' = de zijde onder (u, v).
   De muur staat op de hoogste module (kant +1 = op (u, v) zelf). */
function randen(D) { const { nu, nv } = D.plan, { soort, niv, huis, vol } = D;
  const R = { u: new Float32Array(nu * nv), v: new Float32Array(nu * nv), ku: new Int8Array(nu * nv), kv: new Int8Array(nu * nv) }; D.rand = R; D.ruw = new Set();
  D.schei = new Map(D.huizen.map(H => [H.id, toeval(H.id * 71 + 3)() < .7]));   // een dak op steeghoogte: meestal een muurtje langs de steeg, met een opening
  const hofH = D.hofH = new Map(D.huizen.map(H => [H.id, toeval(H.id * 91 + 7)() < .3 ? 2.2 : 1.15]));   // meestal een lage hofmuur, soms een hoge met een poort
  const een = (i, j, arr, k) => { // i = hoge index (+1), j = de andere
    const a = niv[i], b = niv[j], hoog = a >= b ? i : j, laag = hoog === i ? j : i, sh = soort[hoog], sl = soort[laag], val = Math.abs(a - b); if (sh === S.LAND && sl === S.DAK && val < .9) { arr[i] = val + .3; k[i] = laag === i ? 1 : -1; return; }   // het dak ligt lager dan de helling: de rand keert de grond
    if (sh === S.LAND && !((sl === S.STEEG || sl === S.PLEIN) && laag === i && arr === R.v && val < .5)) return; if (sh === S.LAND) { arr[i] = .8; k[i] = 1; return; } const kant = hoog === i ? 1 : -1; let h = 0;
    if (sh === S.DAK) { const V = D.volumes[vol[hoog]]; if (vol[laag] === vol[hoog]) return;
      // de dakrand: per volume één hoogte, van een lage kraal tot een borstwering; tegen een steeg op dakhoogte loopt het dak door
      h = sl === S.LAND ? Math.min(V.kruin, .3 + Math.max(0, val - .5)) : sl === S.TRAP ? Math.max(.3, V.kruin * (val < 1 ? .6 : 1)) : val < .25 ? 0 : val < 1 ? Math.min(V.kruin, .3) : V.kruin; }
    // langs een trap loopt de dakrand mee tot waar de trap boven het dak uitstijgt; daar neemt de trapmuur over
    if (sl === S.DAK && sh === S.TRAP && val < .8) { arr[i] = val + .4; k[i] = -kant; return; }
    if (val < .25 && !h && ((sh === S.DAK || sh === S.TERRAS) && (sl === S.STEEG || sl === S.PLEIN) || (sl === S.DAK || sl === S.TERRAS) && (sh === S.STEEG || sh === S.PLEIN))) { const hd = sh === S.DAK || sh === S.TERRAS ? hoog : laag; if (D.schei.get(huis[hd])) { arr[i] = .75; k[i] = hd === i ? 1 : -1; } return; }
    else if (LOOP.has(sh) || sh === S.TUIN) {
      if (val > .5) h = sh === S.TUIN ? .45 : .8; if (sl === S.LAND && sh !== S.TUIN && (arr === R.v && hoog === i || arr === R.u && val < .75)) { const s = onderrand(D, i % nu, i / nu | 0); h = val > .75 ? .8 : { land: 0, ruw: .5, zit: .42, wit: .8 }[s]; if (h && s === 'ruw') D.ruw.add(i * 2 + (arr === R.u ? 1 : 0)); }   // de benedenrand van een steeg is één doorlopende borstwering
      // een hof is van het huis: naar de steeg een muur op ooghoogte
      if ((sh === S.HOF && sl !== S.HOF && sl !== S.DAK && sl !== S.TERRAS) || (sl === S.HOF && LOOP.has(sh) && sh !== S.TERRAS && sh !== S.HOF)) h = Math.max(h, sh === S.HOF || val < .5 ? hofH.get(huis[sh === S.HOF ? hoog : laag]) ?? 1.15 : .8);
      if (sh === S.TRAP && val < .5 && (sl === S.STEEG || sl === S.TRAP || sl === S.PLEIN)) h = 0; if (sh === S.STEEG && val < .5 && (sl === S.TRAP || sl === S.STEEG || sl === S.PLEIN)) h = 0; if (sh === S.PLEIN && val < .5 && (sl === S.STEEG || sl === S.PLEIN || sl === S.TRAP)) h = 0;
      if (sh === S.TERRAS && sl === S.STEEG && val < .3) h = 0; if (sh === S.STEEG && sl === S.TERRAS && val < .3) h = 0; if (sh === S.TERRAS && sl === S.TERRAS && huis[hoog] !== huis[laag]) h = .7;
      if (sh === S.TUIN && sl !== S.TUIN && val <= .5) h = .9; if (sh === S.TUIN && sl === S.TUIN && val > .5) h = .15; }
    if (h) { arr[i] = h; k[i] = kant; } };
  for (let v = 1; v < nv; v++) for (let u = 1; u < nu; u++) { const i = v * nu + u; een(i, i - 1, R.u, R.ku); een(i, i - nu, R.v, R.kv); }
  D.stompen = () => stompenWeg(D);   // na het maken van poorten en openingen
}

/* geen losse stompjes: muurtjes die elkaar raken vormen samen één stuk. Is dat stuk korter dan 2,5 m en schermt het geen val af, dan
   verdwijnt het; een los uiteinde korter dan 1,5 m voorbij een hoek ook. */
export function stompenWeg(D) { const { nu, nv } = D.plan, { soort, niv, rand } = D, N = nu * nv, dakrand = (i, dw, h) => (soort[i] === S.DAK || soort[i - dw] === S.DAK) && h !== .75;
  const mag = (i, u) => { const arr = u ? rand.u : rand.v, dw = u ? 1 : nu; return arr[i] > 0 && !dakrand(i, dw, arr[i]) && Math.abs(niv[i] - niv[i - dw]) < (soort[niv[i] < niv[i - dw] ? i : i - dw] === S.LAND ? 1.3 : .75) && arr[i] < 2; };
  // zijde → twee roosterpunten; punt → vier zijden
  const bij = p => [[p, 1], [p - nu, 1], [p, 0], [p - 1, 0]], eind = ([i, u]) => u ? [i, i + nu] : [i, i + 1], leeft = ([i, u]) => i > 0 && i < N && (u ? rand.u : rand.v)[i] > 0, sl = ([i, u]) => i * 2 + u;
  for (let ronde = 0; ronde < 3; ronde++) { const gezien = new Set(); let weg = 0;
    for (let i = nu; i < N - nu; i++) for (const u of [1, 0]) { if (!mag(i, u) || gezien.has(i * 2 + u)) continue; const st = [[i, u]], l = []; let vast = 0; gezien.add(i * 2 + u);
      while (st.length) { const z = st.pop(); l.push(z); for (const p of eind(z)) for (const w of bij(p)) { if (!leeft(w)) continue; if (!mag(...w)) { vast = 1; continue; } if (!gezien.has(sl(w))) { gezien.add(sl(w)); st.push(w); } } }
      if (l.length < (vast ? 3 : 5)) { for (const [j, w] of l) { (w ? rand.u : rand.v)[j] = 0; const k = j - (w ? 1 : nu), a = niv[j] < niv[k] ? j : k, b = a === j ? k : j; if (soort[a] === S.LAND && niv[b] - niv[a] > .7) niv[a] = niv[b] - .7; } weg++; } }
    if (!weg) break; } }

// de voorgevel van een huis: per kolom de eerste module achter de steeg, en de plaatsen waar een deur of poort van 1 m past
function voorgevel(D, H) { const { nu } = D.plan, { soort, niv } = D, rij = [];
  for (let u = H.u0; u < H.u1; u++) { let v = H.v0; while (v < H.v1 && soort[v * nu + u] === S.STEEG) v++; rij.push([u, v, soort[v * nu + u]]); }   // een inspringing van de gevel hoort bij de steeg
  const goed = i => { const [, v, s] = rij[i]; if (s !== S.HOF && s !== S.DAK) return false; for (let q = -1; q <= 2; q++) { const r = rij[i + q]; if (q >= 0 && q < 2 ? !r || r[1] !== v || r[2] !== s || Math.abs(niv[(v - 1) * nu + r[0]] - H.vloer) > .21 : r && s === S.DAK && r[1] < v) return false; } return true; };
  const kand = []; for (let i = 0; i < rij.length - 1; i++) if (goed(i)) kand.push(i); return { rij, kand, hof: kand.filter(i => rij[i][2] === S.HOF) }; }
/* naloop: een spleet van één module hoort bij de laagste buur; een hof waar geen poort in kan, wordt een lage bijkamer */
function naloop(D) { const { nu, nv } = D.plan, { soort, niv, huis, vol } = D;
  for (let n = 0; n < 2; n++) for (let v = 1; v < nv - 1; v++) for (let u = 1; u < nu - 1; u++) { const i = v * nu + u, s = soort[i]; if (s === S.LAND || s === S.DAK || s === S.STEEG || s === S.TRAP) continue;
    for (const [a, b] of [[i - 1, i + 1], [i - nu, i + nu]]) if (niv[a] - niv[i] > .5 && niv[b] - niv[i] > .5) { const j = [a, b].filter(q => soort[q] === S.DAK || s === S.PLEIN && soort[q] === S.STEEG).sort((x, y) => niv[x] - niv[y])[0]; if (j == null) continue; niv[i] = niv[j]; soort[i] = soort[j]; huis[i] = huis[j]; vol[i] = vol[j]; break; } }
  for (const H of D.huizen) { const cel = []; for (let v = H.v0; v < H.v1 + 4 && v < nv; v++) for (let u = H.u0; u < H.u1; u++) { const i = v * nu + u; if (soort[i] === S.HOF && huis[i] === H.id) cel.push(i); } if (!cel.length || voorgevel(D, H).hof.length) continue;
    const id = D.volumes.length, us = cel.map(i => i % nu), vs = cel.map(i => i / nu | 0); D.volumes.push({ id, huis: H.id, u0: Math.min(...us), u1: Math.max(...us) + 1, v0: Math.min(...vs), v1: Math.max(...vs) + 1, vloer: H.vloer, top: H.vloer + 2.4, laag: 0, rol: 'keuken', kruin: .2 }); H.vols.push(id); for (const i of cel) { niv[i] = H.vloer + 2.4; soort[i] = S.DAK; vol[i] = id; } } }

/* poorten en voordeuren: elk huis heeft één ingang vanaf de steeg. Staat er een hof voor, dan een poort in de hofmuur en de deur erachter. */
function poorten(D) { const { nu, lijn } = D.plan, { soort, niv, huis, rand } = D; D.poorten = [];
  // opening naar dakterras en tuin
  for (const H of D.huizen) if (D.schei.get(H.id)) { const l = []; for (let u = H.u0; u < H.u1; u++) { const v = lijn.get(H.kavel.k + 1)[u], i = v * nu + u; if (rand.v[i] === .75 && D.vol[i - nu] >= -1 && huis[i - nu] === H.id) l.push([u, i]); } const m = Math.floor(l.length * (H.id % 2 ? .3 : .6)); for (const [, i] of l.slice(m, m + 2)) rand.v[i] = 0; }
  for (const t of D.tuinen) { const m = Math.floor((t.u0 + t.u1) / 2); for (let u = m; u < m + 2; u++) rand.v[t.v0 * nu + u] = 0; }
  for (const H of D.huizen) { const R = toeval(H.id * 53 + 11), { rij, kand, hof } = voorgevel(D, H); if (!kand.length) { H.geenDeur = true; continue; }
    const i = hof.length ? hof[Math.floor(hof.length / 2)] : kand[Math.floor(kand.length * R.tussen(.2, .8))], [u, v, s] = rij[i];
    if (s === S.HOF) { for (let q = 0; q < 2; q++) { rand.v[v * nu + u + q] = 0; } D.poorten.push({ u0: u, u1: u + 2, v, y: H.vloer, huis: H.id, hoog: D.hofH.get(H.id) > 2 });
      let deur = null; for (const du of [0, 1, -1, 2, -2, 3, -3, 4, -4]) { const uu = u + du; let w = v; while (w < H.v1 && soort[w * nu + uu] === S.HOF && huis[w * nu + uu] === H.id) w++; if (w > v && soort[w * nu + uu] === S.DAK && soort[w * nu + uu + 1] === S.DAK && soort[(w - 1) * nu + uu + 1] === S.HOF && huis[w * nu + uu + 1] === H.id) { deur = { u0: uu, u1: uu + 2, v: w }; break; } }
      if (deur) H.deuren.push({ ...deur, y: H.vloer, vol: D.vol[deur.v * nu + deur.u0] }); else H.geenDeur = true; }
    else H.deuren.push({ u0: u, u1: u + 2, v, y: H.vloer, vol: D.vol[v * nu + u] }); } }
