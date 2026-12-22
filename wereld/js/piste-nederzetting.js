/* Kasteelbouwer – de nederzetting in hout en riet als module van het gezamenlijke model (schil: js/model.js van het Santorini-spoor).
   Zuivere data, zonder three.js. De staat is gewone JSON: erven (omtrek) en gebouwen (plaats, richting, maat, aanbouw). Al het andere
   (sokkel, constructie, dak, omheining, poort, moestuin, paden) wordt telkens opnieuw uit de regels berekend, zodat het zich aanpast. */
import * as N from './nederzetting.js';
import { Vlakken, vul } from './nederzetting-vlak.js';

const kleuren = {
  riet: { grijs: '#b9b7b1', materiaal: '#b39a68' }, rietnok: { grijs: '#aeaca6', materiaal: '#8f7a50' }, hout: { grijs: '#8f8d88', materiaal: '#6f5740' }, leem: { grijs: '#c4c2bc', materiaal: '#c2a077' },
  steen: { grijs: '#a5a39e', materiaal: '#a8967a' }, kalk: { grijs: '#d2d0ca', materiaal: '#ece4d4' }, scherm: { grijs: '#adaba5', materiaal: '#bda878' }, vlecht: { grijs: '#a19f99', materiaal: '#8d7452' },
  doek: { grijs: '#c9c7c1', materiaal: '#d3c5a5' }, bed: { grijs: '#8b8984', materiaal: '#7a5c42' }, erf: { grijs: '#9b9993', materiaal: '#c0a27c' }, pad: { grijs: '#a6a49e', materiaal: '#cdb48e' }, land: { grijs: '#8d8b86', materiaal: '#a39c6c' },
};
const GROEP = { riet: 'riet', nokrol: 'rietnok', sokkel: 'steen', stoep: 'steen', vloer: 'erf', trede: 'steen', poot: 'steen', plaatsteen: 'steen', wand: 'leem', deur: 'hout', emmer: 'hout', muur: 'steen', vlecht: 'vlecht', doek: 'doek', bed: 'bed' };
const groepVan = s => s.groep || (s.rol === 'riet' && s.t === 'paneel' ? 'scherm' : GROEP[s.rol]) || 'hout';
const lerp = (a, b, t) => a + (b - a) * t, klem = (v, a, b) => Math.max(a, Math.min(b, v)), kopie = o => JSON.parse(JSON.stringify(o));
const R = 48;   // straal van het eigen gebied (m)

export const piste = { id: 'nederzetting', naam: 'Hout en riet', kleuren, maak };

function maak({ hoogte, midden, zaad = 1 }) {
  // de vlakste plek in de buurt: een nederzetting begint niet op een steile helling
  const M = (() => { let best = null; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const x = midden[0] + i * 14, z = midden[1] + j * 14; let s = 0; for (let k = 0; k < 24; k++) { const r = 8 + (k % 3) * 11, a = k * .7854, dx = Math.cos(a), dz = Math.sin(a); s += Math.abs(hoogte(x + dx * (r + 2), z + dz * (r + 2)) - hoogte(x + dx * (r - 2), z + dz * (r - 2))) / 4; } let nat = false; for (let k = 0; k < 16; k++) if (hoogte(x + Math.cos(k * .3927) * 46, z + Math.sin(k * .3927) * 46) < 1.2) nat = true; if (nat) continue; s = Math.abs(s / 24 - .05) + Math.hypot(i, j) * .002; if (!best || s < best.s) best = { s, x, z }; } return best ? [best.x, best.z] : midden; })();
  const vrij = (x, z) => Math.hypot(x - M[0], z - M[1]) < R - 3;
  const FASE = { 1: { erven: 3, jaar: 1 }, 2: { erven: 6, jaar: 5 }, 3: { erven: 8, jaar: 10 } };

  function voorstel({ fase = 2, dichtheid = .5, stapeling = .5, variatie = .5, wit = .5 } = {}) {
    const F = FASE[fase], plan = N.planNederzetting({ hoogte, vrij, midden: M, zaad, wind: -Math.PI / 2 - .15, erven: Math.max(1, Math.round(F.erven * lerp(.7, 1.3, dichtheid))), jaar: F.jaar, dicht: dichtheid, aanbouw: stapeling, variatie, fase });
    const staat = { v: 1, fase, wit, volgend: plan.gebouwen.length + 1, volgErf: Math.max(0, ...plan.erven.map(e => e.id)) + 1, jaar: plan.jaar, zaad, wind: plan.wind, pad: plan.pad.map(p => p.map(v => +v.toFixed(3))), put: plan.midden, hekken: fase > 1,
      erven: plan.erven.map(e => ({ id: e.id, pts: e.pts.map(p => p.map(v => +v.toFixed(3))), jaar: e.jaar, as: e.as, hoofd: e.hoofd })), gebouwen: plan.gebouwen.map(uitGebouw) };
    return staat;
  }
  const uitGebouw = g => ({ id: g.id, soort: g.soort, x: +g.x.toFixed(3), z: +g.z.toFixed(3), hoek: +g.hoek.toFixed(4), erf: g.erf, jaar: g.jaar, zaad: g.zaad, m: kopie(g.m), steen: g.steen || 0, stand: g.stand });
  // van staat naar plan: alles wat afgeleid is opnieuw berekenen
  const cache = new WeakMap();
  function planVan(staat) {
    let p = cache.get(staat); if (p) return p;
    const gebouwen = staat.gebouwen.map(s => N.herstel(s, hoogte));
    p = { zaad: staat.zaad, wind: staat.wind, jaar: staat.jaar, pad: staat.pad, midden: staat.put, erven: staat.erven.map(e => ({ ...kopie(e) })), gebouwen, hekken: staat.hekken, fase: staat.fase };
    N.tussenruimte(p, { hoogte }); cache.set(staat, p); return p;
  }

  /* ---------- vlakken ---------- */
  let landC = null;
  function vlakken(staat, { wit = staat.wit ?? .5, stand } = {}) {
    const p = planVan(staat), out = new Vlakken(), K = s => ({ c: groepVan(s), m: 0 });
    for (const g of p.gebouwen) { out.data = { id: g.id }; const kalk = g.steen && wit > .15; const st = N.stukken(g, { hoogte }); if (kalk) for (const s of st) if (s.rol === 'muur') s.groep = 'kalk'; vul(out, st, K, stand ?? g.stand ?? 99); }
    for (const e of p.erven) { out.data = { id: 'erf' + e.id }; vul(out, e.stukken || [], K); }
    out.data = { id: null }; vul(out, p.los || [], K);
    grond(p, out); return out.groep;
  }
  // de grond: land, erven en pad. Onder een vloer wordt het land weggegraven, zodat er niets doorsteekt.
  function grond(p, out) {
    const st = 1, n = Math.ceil(R / st), O = p.gebouwen.map(g => ({ g, o: N.omtrek(g), r: 9 }));
    const y = (x, z) => { let h = hoogte(x, z); for (const { g, o, r } of O) { if (Math.abs(x - g.x) > r || Math.abs(z - g.z) > r || g.poten) continue; const [u, v] = N.naarLokaal(g, x, z); if (u > o.u0 + .25 && u < o.u1 - .15 && v > o.v0 + .15 && v < o.v1 - .15) h = Math.min(h, g.vloer - .12); } return h; };
    out.ref = null; const vier = (a, b, c, d, gr, ex) => { const P = ([x, z]) => [x, y(x, z) + ex, z]; const A = P(a), B = P(b), C = P(c), D = P(d); const nY = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]); if (nY > 0) out.quad(A, B, C, D, gr); else out.quad(A, D, C, B, gr); };
    out.smoothNext(3); out.data = { id: null };
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) { const x = M[0] + i * st, z = M[1] + j * st; if (Math.hypot(i + .5, j + .5) * st > R + 1.2) continue; vier([x, z], [x + st, z], [x + st, z + st], [x, z + st], 'land', 0); }
    // betreden grond: elk erf als waaier van zijn midden naar de omheining, het pad als lint
    for (const e of p.erven) { out.data = { id: 'erf' + e.id }; const Q = e.pts, c = [Q.reduce((s, q) => s + q[0], 0) / Q.length, Q.reduce((s, q) => s + q[1], 0) / Q.length], F = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1)); for (let k = 0; k < m; k++) F.push([lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)]); }
      const zr = F.map((f, i) => { let x = 0, z = 0; for (let k = -2; k <= 2; k++) { const q = F[(i + k + F.length) % F.length]; x += q[0] / 5; z += q[1] / 5; } return [lerp(x, c[0], .02), lerp(z, c[1], .02)]; });
      for (let i = 0; i < zr.length; i++) { const a = zr[i], b = zr[(i + 1) % zr.length]; for (let k = 0; k < 9; k++) { const t0 = k / 9, t1 = (k + 1) / 9, q = (f, t) => [lerp(c[0], f[0], t), lerp(c[1], f[1], t)]; vier(q(a, t0), q(b, t0), q(b, t1), q(a, t1), 'erf', .045); } } }
    out.data = { id: null }; const L = p.pad, nm = i => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const breed = i => L[i][2] * Math.min(1, (Math.min(i, L.length - 1 - i) + .6) / 5);
    for (let i = 0; i + 1 < L.length; i++) { const a = nm(i), b = nm(i + 1), ra = breed(i), rb = breed(i + 1); for (let k = -4; k < 4; k++) { const f = (P, n_, r, t) => [P[0] + n_[0] * r * t, P[1] + n_[1] * r * t]; vier(f(L[i], a, ra, k / 4), f(L[i + 1], b, rb, k / 4), f(L[i + 1], b, rb, (k + 1) / 4), f(L[i], a, ra, (k + 1) / 4), 'pad', .065); } }
    for (const e of p.erven) if (e.poort) { let q = null; L.forEach((l, i) => { const d = Math.hypot(l[0] - e.poort[0], l[1] - e.poort[1]); if (!q || d < q.d) q = { d, l }; }); const a = q.l, b = e.poort, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * .75, nz = dx / l * .75, b2 = [b[0] + dx / l * 1.2, b[1] + dz / l * 1.2], m = Math.ceil(l); for (let k = 0; k < m; k++) { const A = [lerp(a[0], b2[0], k / m), lerp(a[1], b2[1], k / m)], B = [lerp(a[0], b2[0], (k + 1) / m), lerp(a[1], b2[1], (k + 1) / m)]; vier([A[0] - nx, A[1] - nz], [B[0] - nx, B[1] - nz], [B[0] + nx, B[1] + nz], [A[0] + nx, A[1] + nz], 'pad', .075); } }
    out.smoothNext(0);
  }

  /* ---------- bewerken ---------- */
  const isErf = id => typeof id === 'string' && id.startsWith('erf'), overlap = (g, h, m = .7) => N.overlapt(N.hoeken(g, m / 2), N.hoeken(h, m / 2));
  const passend = (st, s, zelf = s.id) => { const g = N.herstel(s, hoogte); if (!N.hoeken(g).every(([x, z]) => vrij(x, z))) return 'Dat ligt buiten het gebied van de nederzetting.';
    if (g.hoog - g.laag > 2.2) return 'Hier is de helling te steil voor een houten huis.'; for (const o of st.gebouwen) if (o.id !== zelf && overlap(g, N.herstel(o, hoogte))) return 'Daar staat al een gebouw: de dakranden zouden elkaar raken.';
    for (const p of st.pad) { const [u, v] = N.naarLokaal(g, p[0], p[1]), o = N.omtrek(g); if (u > o.u0 - 1 && u < o.u1 + 1 && v > o.v0 - 1 && v < o.v1 + 1) return 'Dan staat het gebouw op het pad.'; } return null; };
  // het erf groeit mee: de omtrek wordt de bolle omhulling van het erf en het gebouw
  const omhul = P => { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const h = []; for (const p of L) { while (h.length > 1 && kr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(P), ...half(P.slice().reverse())]; };
  const erfOm = (st, e) => { for (const s of st.gebouwen) if (s.erf === e.id) { const H = N.hoeken(N.herstel(s, hoogte), .4); if (!H.every(([x, z]) => N.inVeelhoek(e.pts, x, z))) e.pts = omhul([...e.pts, ...H]); } };
  const erfBotst = (st, e) => { for (const o of st.erven) if (o.id !== e.id) { const c = P => [P.reduce((s, q) => s + q[0], 0) / P.length, P.reduce((s, q) => s + q[1], 0) / P.length], k = c(e.pts); if (e.pts.some(([x, z]) => N.inVeelhoek(o.pts, lerp(x, k[0], .12), lerp(z, k[1], .12))) || o.pts.some(([x, z]) => { const q = c(o.pts); return N.inVeelhoek(e.pts, lerp(x, q[0], .12), lerp(z, q[1], .12)); })) return true; } return st.pad.some(([x, z]) => N.inVeelhoek(e.pts, x, z)); };
  function bewerk(staat, { actie, id, x, z }) {
    const st = kopie(staat);
    if (actie === 'nieuw') { const e = st.erven.find(q => N.inVeelhoek(q.pts, x, z)), nr = st.volgend++; let hoek = e ? e.as : -st.wind; { const g = N.gradient(hoogte, x, z); if (!e) hoek = Math.hypot(...g) > .06 ? Math.atan2(g[0], -g[1]) : st.wind + Math.PI; }
      const s = uitGebouw({ ...N.maakGebouw({ id: nr, soort: e ? (nr % 2 ? 'stal' : 'schuur') : 'hut', x, z, hoek, zaad: st.zaad * 131 + nr * 17, hoogte }), jaar: st.jaar });
      if (!e) { const c = Math.cos(hoek), q = Math.sin(hoek), E = { id: st.volgErf++, jaar: Math.max(0, st.jaar - 3), as: hoek, hoofd: nr, pts: [[-6, -4], [7, -4], [7, 7], [-6, 7]].map(([u, v]) => [x + u * c - v * q, z + u * q + v * c]) }; if (st.fase > 1) { if (erfBotst(st, E)) return { fout: 'Hier is geen plaats voor een nieuw erf: het raakt een ander erf of het pad.' }; } st.erven.push(E); s.erf = E.id; } else { s.erf = e.id; if (!e.hoofd) e.hoofd = nr; }
      const f = passend(st, s, null); if (f) return { fout: f }; st.gebouwen.push(s); const E = st.erven.find(q => q.id === s.erf); erfOm(st, E); return { staat: st, id: nr }; }
    if (isErf(id)) { const e = st.erven.find(q => 'erf' + q.id === id); if (!e) return { fout: 'Dit erf bestaat niet meer.' }; const c = [e.pts.reduce((s, q) => s + q[0], 0) / e.pts.length, e.pts.reduce((s, q) => s + q[1], 0) / e.pts.length], bij = st.gebouwen.filter(g => g.erf === e.id);
      if (actie === 'weg') { st.gebouwen = st.gebouwen.filter(g => g.erf !== e.id); st.erven = st.erven.filter(q => q !== e); return { staat: st, id: null }; }
      const beweeg = (dx, dz, a, f) => { const co = Math.cos(a), si = Math.sin(a), T = (px, pz, k = 1) => { const u = (px - c[0]) * k, v = (pz - c[1]) * k; return [c[0] + dx + u * co - v * si, c[1] + dz + u * si + v * co]; }; e.pts = e.pts.map(q => T(q[0], q[1], f)); e.as += a; for (const g of bij) { [g.x, g.z] = T(g.x, g.z, f > 1 ? lerp(1, f, .8) : 1); g.hoek += a; } };
      if (actie === 'verschuif') beweeg(x - c[0], z - c[1], 0, 1); else if (actie === 'draai') beweeg(0, 0, Math.PI / 12, 1); else if (actie === 'groter') beweeg(0, 0, 0, 1.12); else if (actie === 'kleiner') beweeg(0, 0, 0, .9); else return { fout: 'Dat kan alleen bij een gebouw, niet bij een erf.' };
      erfOm(st, e); if (erfBotst(st, e)) return { fout: 'Dan raakt het erf een ander erf of het pad.' }; for (const g of bij) { const f = passend(st, g); if (f) return { fout: f }; } return { staat: st, id }; }
    const s = st.gebouwen.find(g => g.id === id); if (!s) return { fout: 'Dit gebouw bestaat niet meer.' }; const e = st.erven.find(q => q.id === s.erf), m = s.m;
    if (actie === 'weg') { st.gebouwen = st.gebouwen.filter(g => g !== s); if (e && e.hoofd === s.id) { const o = st.gebouwen.find(g => g.erf === e.id); if (o) e.hoofd = o.id; else st.erven = st.erven.filter(q => q !== e); } return { staat: st, id: null }; }
    if (actie === 'verschuif') { const ander = st.erven.find(q => q !== e && N.inVeelhoek(q.pts, x, z)); s.x = x; s.z = z; if (ander) { const over = st.gebouwen.filter(g => g !== s && g.erf === e.id); s.erf = ander.id; if (e.hoofd === s.id) { if (over.length) e.hoofd = over[0].id; else st.erven = st.erven.filter(q => q !== e); } } }
    else if (actie === 'draai') s.hoek += Math.PI / 12;
    else if (actie === 'groter' || actie === 'kleiner') { const k = actie === 'groter' ? 1 : -1, G = N.GRENS[s.soort], L2 = m.L + k * .6, B2 = m.B + k * .18; if (L2 > G[1]) { if (s.soort !== 'hut') return { fout: 'Groter kan dit gebouw niet: de balken zijn niet langer. Geef het een aanbouw of zet er een gebouw naast.' }; Object.assign(s, { soort: 'huis' }); s.m = N.maten('huis', { L: 7.2, B: 4.6, opslag: m.opslag }, s.zaad); } else if (L2 < G[0]) return { fout: 'Kleiner wordt het te klein om te gebruiken.' }; else { m.L = L2; m.B = klem(B2, G[2], G[3]); m.vakken = Math.max(2, Math.round(m.L / 1.75)); } }
    else if (actie === 'laagErbij' || actie === 'laagEraf') { if (s.soort !== 'hut' && s.soort !== 'huis') return { fout: 'Een stal of schuur krijgt geen aanbouw.' }; const op = s.soort === 'hut' ? ['portaal', 'opslag'] : ['loggia', 'opslag'];
      if (actie === 'laagErbij') { const w = op.find(k => !m[k]); if (!w) return { fout: 'Dit huis heeft al een portaal en een opslag. Meer draagt het dak niet.' }; m[w] = w === 'loggia' ? 1.7 : w === 'portaal' ? 1.5 : 1.4; if (w === 'loggia') { m.hwF = 2.75; m.kF = Math.tan(31 * Math.PI / 180); } } else { const w = op.slice().reverse().find(k => m[k]); if (!w) return { fout: 'Er is geen aanbouw meer om weg te halen.' }; delete m[w]; if (w === 'loggia') { delete m.hwF; delete m.kF; } } if (m.opslag && m.vakOpen == null) m.vakOpen = 1; }
    else return { fout: 'Dat kan hier niet.' };
    const f = passend(st, s); if (f) return { fout: f }; const E = st.erven.find(q => q.id === s.erf); if (E) { erfOm(st, E); if (st.fase > 1 && erfBotst(st, E)) return { fout: 'Dan loopt het erf over een ander erf of over het pad.' }; } return { staat: st, id: s.id };
  }
  const NAAM = { hut: 'Hut', huis: 'Lang huis', stal: 'Stal', schuur: 'Graanschuurtje', tent: 'Tent' };
  function info(staat, id) { if (isErf(id)) { const e = staat.erven.find(q => 'erf' + q.id === id); if (!e) return null; const n = staat.gebouwen.filter(g => g.erf === e.id).length; return { titel: 'Erf', tekst: `Een erf met ${n} ${n === 1 ? 'gebouw' : 'gebouwen'}. Verschuif het en alles wat erop staat gaat mee; omheining, poort en pad volgen.`, kan: ['verschuif', 'draai', 'groter', 'kleiner', 'weg'] }; }
    const s = staat.gebouwen.find(g => g.id === id); if (!s) return null; const m = s.m, d = [`${m.L.toFixed(1)} × ${m.B.toFixed(1)} m`]; if (m.portaal) d.push('portaal aan de luwe kant'); if (m.loggia) d.push('loggia langs de voorgevel'); if (m.opslag) d.push('opslag onder het doorgetrokken dak'); if (s.steen) d.push('stenen muren op de oude sokkel');
    return { titel: s.steen ? 'Huis met stenen muren' : NAAM[s.soort], tekst: d.join(', ') + '.', kan: ['verschuif', 'draai', 'groter', 'kleiner', ...(s.soort === 'hut' || s.soort === 'huis' ? ['laagErbij', 'laagEraf'] : []), 'weg'], namen: { laagErbij: 'Aanbouw erbij', laagEraf: 'Aanbouw eraf' } }; }
  function cameras(staat) { const p = planVan(staat), h = (x, z, d) => [x, hoogte(x, z) + d, z], G = p.gebouwen.length ? p.gebouwen : [{ x: p.midden[0], z: p.midden[1] }], mx = G.reduce((s, g) => s + g.x, 0) / G.length, mz = G.reduce((s, g) => s + g.z, 0) / G.length, wijd = Math.max(11, ...G.map(g => Math.hypot(g.x - mx, g.z - mz)));
    const C = { overzicht: { van: h(mx + wijd * .95, mz + wijd * 1.75, wijd * 1.05), naar: h(mx, mz, 0), fov: 42 }, silhouet: { van: h(mx + wijd * .5, mz + wijd * 2.1, 2.2), naar: h(mx, mz, 2.4), fov: 40 }, vanboven: { van: h(mx, mz + 6, wijd * 3), naar: h(mx, mz, 0), fov: 42 } };
    const L = p.pad, a = L[Math.floor(L.length * .22)], b = L[Math.floor(L.length * .6)]; C.ooghoogte = { van: h(a[0], a[1], 1.65), naar: h(b[0], b[1], 1.7), fov: 58 };
    const e = p.erven[0], g = e && p.gebouwen.find(q => q.id === e.hoofd); if (g) { const P = N.voorDeur(g, 7.5), d = N.naarWereld(g, 0, 0); C.erf = { van: h(P[0] + (d[1] - P[1]) * .3, P[1] - (d[0] - P[0]) * .3, 1.65), naar: h(d[0], d[1], 1.8), fov: 58 }; const o = N.omtrek(g), q = N.naarWereld(g, o.u1 + 3, o.v1 + 1.5), t = N.naarWereld(g, o.u1 - 1.6, 0); C.dichtbij = { van: h(q[0], q[1], 1.6), naar: h(t[0], t[1], 1.5), fov: 55 }; }
    return C; }
  return { voorstel, vlakken, binnen: (x, z) => Math.hypot(x - M[0], z - M[1]) < R, bewerk, info, cameras, planVan, midden: M };
}
