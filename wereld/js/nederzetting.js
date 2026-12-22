/* Kasteelbouwer – de eerste nederzetting in houtskelet, riet en sokkels van verzamelde steen (Thomas 22 dec: van macro naar micro).
   Zuivere data, zonder three.js: draait ook in node (zie sim/nederzetting-toets.mjs). Tekenen gebeurt in nederzetting-beeld.js.

   planNederzetting({ hoogte(x,z), vrij(x,z), midden:[x,z], wind, zaad, erven, jaar }) → { pad, meent, erven, gebouwen, hekken, poorten, bedden, put }
     hoogte: terreinhoogte; vrij: mag hier gebouwd worden; wind: hoek (rad) waar de wind vandaan komt (x = cos, z = sin); erven: hoeveel gezinnen; jaar: ouderdom van het dorp
   stukken(gebouw, { hoogte }) → lijst onderdelen { t:'balk'|'paneel'|'dak', rol, fase, … }: alles waaruit het gebouw bestaat, in bouwvolgorde

   DE REGELS (de samenhang komt hieruit, niet uit toeval)
   1. Het pad volgt de hoogtelijn en verbreedt zich in het midden tot de meent (put, boom).
   2. Erven liggen aan weerszijden van het pad en delen hun zijgrens. Een erf is er vóór het tweede gebouw.
   3. Elk huis keert zijn gesloten eind (schilddak, laag) naar de wind en zijn open kop (portaal) naar de luwte. Het staat aan de windkant van
      zijn erf, zodat het erf in de luwte ligt. Op een helling loopt de nok met de hoogtelijn mee, zodat de sokkel laag blijft.
   4. Het bijgebouw staat haaks of evenwijdig op het huis en sluit het erf mee af.
   5. Constructie: sokkel → stijlen op de sokkel → wandplaat → spanten → riet; de wand vult pas daarna het skelet.
   GEDEELDE VORM met het stenen dorp (hellingdorp.js): gebouw { id, x, z, hoek, delen, kent, jaar }, deel { rol, u0,u1,v0,v1, vloer, voet, deuren };
   wereld = x + u·cos − v·sin, z + u·sin + v·cos. Een stenen huis kan voet, vloer en deuren overnemen. */

export const FASEN = ['uitzetten', 'sokkel', 'skelet', 'kap', 'riet', 'wand', 'klaar'];
const rng = s => { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const klem = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, PI = Math.PI;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };

/* ---------- maten per soort (m). L = langs de nok, B = overspanning, beide tussen de assen van de stijlen ---------- */
export const SOORT = {
  hut:    { L: [4.4, 6.2], B: [3.8, 4.5], hw: 1.9, helling: 50, portaal: [1.2, 1.7], opslag: [1.0, 1.2] },
  huis:   { L: [7.6, 9.4], B: [4.7, 5.2], hw: 1.95, helling: 48, portaal: [0, 0], loggia: [1.45, 1.6], opslag: [1.0, 1.25] },
  stal:   { L: [4.2, 5.4], B: [2.8, 3.2], hw: 1.75, helling: 45, open: true },
  tent:   { L: [2.8, 3.6], B: [2.3, 2.7], hw: 0, helling: 50 },
  schuur: { L: [2.9, 3.4], B: [2.2, 2.5], hw: 1.75, helling: 50, poten: .5 },
};
export const RIET = .33, SOK = .23, SOKH = .35;     // dikte van het rietpakket (loodrecht), sokkel buiten de as van de stijl, sokkel boven de vloer

export const LOGGIA = { hwF: 3, kF: Math.tan(38 * PI / 180) };     // een loggia vraagt een hogere voorwand: riet ligt nooit vlakker dan 38 graden
export const VOET = .28;     // zichtbare hoogte van de voet rondom: het erf wordt eerst effen gemaakt

export const naarWereld = (g, u, v) => { const c = Math.cos(g.hoek), s = Math.sin(g.hoek); return [g.x + u * c - v * s, g.z + u * s + v * c]; };
export const naarLokaal = (g, x, z) => { const c = Math.cos(g.hoek), s = Math.sin(g.hoek), dx = x - g.x, dz = z - g.z; return [dx * c + dz * s, -dx * s + dz * c]; };

/* ---------- het dak als hoogteveld: onder(u,v) = bovenkant van de sporen, boven(u,v) = buitenhuid van het riet ----------
   Eén doorlopend pakket: hoofddak, schild aan de windkant, doorgetrokken dak over opslag of loggia. Alle aansluitingen volgen uit het minimum. */
export function dakVan(g) {
  const { L, B, hw, p, portaal, opslag, loggia, schildV } = g.m, tp = Math.tan(p), VR = .16;   // VR: van wandplaat tot bovenkant spoor
  const hA = hw + VR, hF = (g.m.hwF || hw) + VR, k2 = Math.tan(38 * PI / 180), k3 = g.m.kF || k2, tS = Math.tan(56 * PI / 180);
  const os = .42, u0 = -L / 2 - os, u1 = L / 2 + (portaal || 0) + (schildV ? os : .34), v0 = -B / 2 - (loggia ? loggia + .3 : os), v1 = B / 2 + (opslag ? opslag + .28 : os);
  const vlakken = [
    [(u, v) => { const d = v + B / 2; return hF + (d > 0 ? d * tp : d * (loggia ? k3 : tp * .8)); }, 1 / Math.cos(p)],
    [(u, v) => { const d = B / 2 - v; return hA + (d > 0 ? d * tp : d * (opslag ? k2 : tp * .8)); }, 1 / Math.cos(p)],
    [(u) => { const d = u + L / 2; return Math.min(hA, hF) + (d > 0 ? d * tS : d * tp * .8); }, 1.35],
  ];
  if (schildV) vlakken.push([(u) => { const d = L / 2 - u; return Math.min(hA, hF) + (d > 0 ? d * tS : d * tp * .8); }, 1.35]);
  const nokV = ((hF - hA) / tp) / -2, nokY = hF + (nokV + B / 2) * tp;
  if (!schildV) { const uK = L / 2 + (portaal || 0); vlakken.push([(u) => nokY - (g.m.wolf || .16) + (uK - u) * Math.tan(58 * PI / 180), 1.35]); }   // wolfseind: de punt van de kop is afgeknot, zodat de wind het riet niet optilt
  const onder = (u, v) => { let y = 1e9; for (const [f] of vlakken) y = Math.min(y, f(u, v)); return y; };
  const boven = (u, v) => { let y = null, y0 = -1; for (const [f, c] of vlakken) { const h = f(u, v) + RIET * c; y = y == null ? h : smin(y, h, y0++ ? .5 : .26); } return y; };
  // rand in plan: afgeronde hoeken aan elk schild
  const rand = u => { const R = .6; let k = 0; if (u - u0 < R) k = R - (u - u0); if (schildV && u1 - u < R) k = R - (u1 - u); k = klem(k, 0, R); const in_ = R - Math.sqrt(Math.max(0, R * R - k * k)); return [v0 + in_, v1 - in_]; };
  return { u0, u1, v0, v1, onder, boven, rand, nokV, nokY, nokU0: -L / 2 + (nokY - Math.min(hA, hF)) / tS, nokU1: schildV ? L / 2 - (nokY - Math.min(hA, hF)) / tS : L / 2 + (portaal || 0) - .2 };
}

// oud riet zakt licht door in het midden van de nok
export const zakVan = (D, u) => { const t = (u - D.nokU0) / (D.nokU1 - D.nokU0); return t > 0 && t < 1 ? -.07 * Math.sin(PI * t) : 0; };

/* ---------- één gebouw: maten, vloer en gedeelde vorm ---------- */
export const GRENS = { hut: [3.8, 6.9, 3.2, 4.7], huis: [6.8, 11, 4.4, 5.4], stal: [3.4, 7, 2.6, 3.6], schuur: [2.6, 4.2, 2, 2.9], tent: [2.6, 4.4, 2.2, 3.2] };   // L van-tot, B van-tot
export function maten(soort, { L, B, opslag, portaal, loggia } = {}, zaad = 1) {
  const r = rng(zaad * 7919 + 13), S = SOORT[soort], in_ = a => lerp(a[0], a[1], r());
  const m = { L: L || in_(S.L), B: B || in_(S.B), hw: S.hw + (r() - .5) * .08, p: (S.helling + (r() - .5) * 3) * PI / 180 };
  if (S.portaal && portaal !== false && S.portaal[1]) m.portaal = in_(S.portaal); if (opslag) { m.opslag = opslag; m.vakOpen = 1; }
  if (S.loggia && loggia !== false) { m.loggia = in_(S.loggia); Object.assign(m, LOGGIA); }
  if (soort === 'huis') { m.schildV = false; m.wolf = .45; } if (soort === 'schuur' || soort === 'stal') m.schildV = true;
  m.vakken = Math.max(2, Math.round(m.L / 1.75)); return m;
}
export function herstel(s, hoogte) { const S = SOORT[s.soort], g = { ...s, m: { ...s.m }, open: !!S.open, poten: S.poten || 0, kent: [] }; zetVloer(g, hoogte); return g; }
export const gradient = (h, x, z) => { let gx = 0, gz = 0; for (let k = 0; k < 8; k++) { const c = Math.cos(k * PI / 4), s = Math.sin(k * PI / 4), y = h(x + 5 * c, z + 5 * s); gx += y * c; gz += y * s; } return [gx / 20, gz / 20]; };
export function maakGebouw({ id, soort, x, z, hoek, zaad = id, jaar = 0, opslag, loggia, portaal, spiegel = 1, klein, hoogte }) {
  const r = rng(zaad * 7919 + 13), S = SOORT[soort], in_ = a => lerp(a[0], a[1], r());
  const m = maten(soort, { opslag: S.opslag && opslag ? in_(S.opslag) : 0, portaal, loggia, ...(klein && soort === 'hut' ? { L: 3.9 + r() * .5, B: 3.3 + r() * .3 } : {}) }, zaad); if (klein && m.portaal) m.portaal = .8;
  const g = { id, soort, x, z, hoek, spiegel, jaar, m, open: !!S.open, poten: S.poten || 0, kent: [], zaad };
  zetVloer(g, hoogte); return g;
}
export function omtrek(g) { const { L, B, portaal = 0, opslag = 0, loggia = 0 } = g.m; return { u0: -L / 2 - SOK, u1: L / 2 + SOK + (portaal ? portaal - .1 : 0), v0: -B / 2 - SOK - loggia, v1: B / 2 + SOK + opslag }; }
export function hoeken(g, mg = 0) { const o = omtrek(g); return [[o.u0 - mg, o.v0 - mg], [o.u1 + mg, o.v0 - mg], [o.u1 + mg, o.v1 + mg], [o.u0 - mg, o.v1 + mg]].map(([u, v]) => naarWereld(g, u, v)); }
export function zetVloer(g, hoogte) {
  const o = omtrek(g); let lo = 1e9, hi = -1e9; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 4; j++) { const [x, z] = naarWereld(g, lerp(o.u0, o.u1, i / 6), lerp(o.v0, o.v1, j / 4)), y = hoogte(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  // de bouwplaats wordt eerst effen gemaakt: de vloer ligt op het gemiddelde peil plus de voet, op een kwart meter (trappen van een later stenen huis sluiten dan aan)
  let som = 0; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 4; j++) som += hoogte(...naarWereld(g, lerp(o.u0, o.u1, i / 6), lerp(o.v0, o.v1, j / 4))) / 35;
  g.laag = lo; g.hoog = hi; g.vloer = Math.round((som + VOET) * 4) / 4 + (g.poten || 0); g.peil = g.vloer - (g.poten || 0) - VOET;
  const { L, B, portaal, opslag, loggia } = g.m, y = g.vloer; g.delen = [{ rol: 'kern', u0: -L / 2 - SOK, u1: L / 2 + SOK, v0: -B / 2 - SOK, v1: B / 2 + SOK, vloer: y }];
  if (portaal) g.delen.push({ rol: 'loggia', u0: L / 2 + SOK, u1: o.u1, v0: -B / 2 - SOK, v1: B / 2 + SOK, vloer: y });
  if (loggia) g.delen.push({ rol: 'loggia', u0: -L / 2 - SOK, u1: L / 2 + SOK, v0: o.v0, v1: -B / 2 - SOK, vloer: y });
  if (opslag) g.delen.push({ rol: 'opslag', u0: -L / 2 - SOK, u1: L / 2 + SOK, v0: B / 2 + SOK, v1: o.v1, vloer: y });
  for (const d of g.delen) { const pts = [[d.u0, d.v0], [d.u1, d.v0], [d.u1, d.v1], [d.u0, d.v1]].map(([u, v]) => { const [a, b] = naarWereld(g, u, v); return [a, b, hoogte(a, b)]; });
    d.voet = { dikte: 2 * SOK, top: y + (d.rol === 'kern' ? SOKH : d.rol === 'opslag' ? SOKH : 0), rand: pts, materiaal: 'veldsteen' }; d.deuren = []; }
  g.deur = deurVan(g); g.delen[0].deuren.push({ zijde: g.deur.zijde, t: g.deur.zijde === 'u1' ? g.deur.v - .48 + B / 2 + SOK : g.deur.u - .48 + L / 2 + SOK, b: .96 });
}
// het land na het effenen: rond elk gebouw vlak op zijn peil, daarbuiten in enkele meters terug naar de helling
export function effen(gebouwen, hoogte) { const G = gebouwen.filter(g => g.soort !== 'tent').map(g => ({ g, o: omtrek(g), r: Math.hypot(g.m.L, g.m.B) / 2 + 6 }));
  return (x, z) => { const h = hoogte(x, z); let t = h, w = 1; for (const { g, o, r } of G) { if (Math.abs(x - g.x) > r || Math.abs(z - g.z) > r) continue; const [u, v] = naarLokaal(g, x, z), d = Math.hypot(Math.max(o.u0 - u, 0, u - o.u1), Math.max(o.v0 - v, 0, v - o.v1)); if (d > 3.6) continue; let k = klem((3.6 - d) / 2.8, 0, 1); k = k * k * (3 - 2 * k); k = k / (1.02 - k); t += g.peil * k; w += k; } return t / w; }; }
// de deur: in de kop onder het portaal (hut), in de lange gevel onder de loggia (huis), open zijde (stal), kop (schuur)
function deurVan(g) { const { L, B, loggia, vakken } = g.m, r = rng(g.zaad * 31 + 5)();
  if (g.open) return { zijde: 'v0', u: 0, v: -B / 2, b: L * .6 };
  if (loggia) { const st = L / vakken, k = 1 + Math.floor(r * (vakken - 2)); return { zijde: 'v0', u: -L / 2 + (k + .5) * st, v: -B / 2, b: .96 }; }
  return { zijde: 'u1', u: L / 2, v: (g.soort === 'schuur' ? 0 : (r < .5 ? -1 : 1) * .35), b: g.soort === 'schuur' ? .7 : .96 }; }
// punt buiten vóór de deur, waar het erf begint
export function voorDeur(g, d = 1.2) { const o = omtrek(g); return g.deur.zijde === 'u1' ? naarWereld(g, o.u1 + d, g.deur.v) : naarWereld(g, g.deur.u, o.v0 - d); }

/* ---------- de onderdelen ----------
   balk   { a:[x,y,z], b:[x,y,z], w, h }                 vierkant hout of een blok, as van a naar b
   paneel { a:[x,z], b:[x,z], d, onder:[[t,y]..], boven:[[t,y]..], gaten:[{ t0,t1,y0,y1 }] }   staande wand
   dak    { g, dak }                                     het rietpakket (hoogteveld)
   fase = index in FASEN; orde 0..1 = volgorde binnen de fase; dek = na het riet niet meer te zien van buiten */
export function stukken(g, { hoogte }) {
  if (g.soort === 'tent') return tentStukken(g, hoogte);
  const { L, B, hw, portaal = 0, opslag = 0, loggia = 0, vakken, schildV, vakOpen = 0 } = g.m, Y = g.vloer, uit = [], D = dakVan(g), hwF = g.m.hwF || hw, o = omtrek(g), r = rng(g.zaad * 101 + 3);
  const P = (u, v, y) => { const [x, z] = naarWereld(g, u, v); return [x, y, z]; }, XZ = (u, v) => naarWereld(g, u, v), gr = (u, v) => hoogte(...naarWereld(g, u, v));
  const balk = (rol, fase, orde, a, b, w, h, x = {}) => uit.push({ t: 'balk', rol, fase, orde, a: P(...a), b: P(...b), w, h, ...x });
  const paneel = (rol, fase, orde, a, b, d, onder, boven, x = {}) => uit.push({ t: 'paneel', rol, fase, orde, a: XZ(...a), b: XZ(...b), d, onder, boven, gaten: [], ...x });
  const lang = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), vlak = (a, b, y) => [[0, y], [lang(a, b), y]];
    const st = L / vakken, us = Array.from({ length: vakken + 1 }, (_, k) => -L / 2 + k * st), S = .15, d = g.deur, yS = g.poten ? Y : Y + SOKH;
  // --- sokkel ---
  if (g.poten) {   // graanschuur: op stenen poten met een platte steen, tegen muizen en vocht
    for (const u of [-L / 2, 0, L / 2]) for (const v of [-B / 2, B / 2]) { const y0 = gr(u, v); balk('poot', 1, .3, [u, v, y0 - .3], [u, v, Y - .3], .3, .3); balk('plaatsteen', 1, .6, [u, v, Y - .3], [u, v, Y - .22], .52, .52); }
    for (const v of [-B / 2, B / 2]) balk('ligger', 2, .05, [-L / 2 - .1, v, Y - .14], [L / 2 + .1, v, Y - .14], .16, .16);
    uit.push({ t: 'balk', rol: 'vloer', fase: 2, orde: .1, a: P(-L / 2 - .1, 0, Y - .05), b: P(L / 2 + .1, 0, Y - .05), w: B + .24, h: .1 });
  } else {
    // één doorlopende voet onder huis, portaal, loggia en opslag samen; daarop een opstand onder de wanden, onderbroken waar je door moet
    uit.push({ t: 'voet', rol: 'sokkel', fase: 1, orde: .3, g, o, top: Y, r: .32, onder: (u, v) => gr(u, v) - .3 });
    const uM = opslag ? L / 2 - st * vakOpen : 0, gat = (u, v) => (g.open && v < -B / 2 + .3 && Math.abs(u) < L / 2 - .1) || (d.zijde === 'u1' && u > L / 2 - .3 && Math.abs(v - d.v) < d.b / 2) || (d.zijde === 'v0' && !g.open && v < -B / 2 + .3 && Math.abs(u - d.u) < d.b / 2) || (opslag && vakOpen && u > uM && v > B / 2 + SOK);
    uit.push({ t: 'opstand', rol: 'sokkel', fase: 1, orde: .7, g, o: { u0: -L / 2 - SOK, u1: L / 2 + SOK, v0: -B / 2 - SOK, v1: B / 2 + SOK + opslag }, r: .32, d: 2 * SOK, y0: Y - .04, top: yS, gat, knip: { u: [d.u - d.b / 2, d.u + d.b / 2, uM, -L / 2 + .1, L / 2 - .1], v: [d.v - d.b / 2, d.v + d.b / 2, B / 2 + SOK] } });
    if (opslag) paneel('sokkel', 1, .8, [-L / 2, B / 2], [L / 2 + SOK, B / 2], 2 * SOK, vlak([-L / 2, B / 2], [L / 2 + SOK, B / 2], Y - .04), vlak([-L / 2, B / 2], [L / 2 + SOK, B / 2], yS));
  }
  if (g.open) { const n = Math.min(9, Math.floor((L - 1.4) / .17)); for (let q = 0; q < 4; q++) for (let k = 0; k < n - q % 2; k++) { const u = -L / 2 + .5 + (k + (q % 2) / 2) * .17 + (r() - .5) * .02, w = .13 + r() * .035; balk('brandhout', 6, 0, [u, B / 2 - 1.05 + r() * .06, Y + .075 + q * .145], [u, B / 2 - .2 - r() * .05, Y + .075 + q * .145], w, .15); } }
  // --- treden: van de vloer naar de grond voor de deur ---
  { const buiten = d.zijde === 'u1' ? (t => [o.u1 + t, d.v]) : (t => [d.u, o.v0 - t]), br = g.open ? 1.6 : 1.3, tr = VOET / 2; let n = 0;
    if (g.poten) {   // de graanschuur krijgt een losse ladder: muizen klimmen niet mee naar boven
      const [ub, vb] = buiten(-.12), [ua, va] = buiten(.62), ya = gr(ua, va) - .05, yb = Y + .02, m = Math.max(2, Math.round((yb - ya) / .26)), z = d.zijde === 'u1' ? (k => [0, k]) : (k => [k, 0]);
      for (const k of [-.26, .26]) { const q = z(k); balk('ladder', 5, .9, [ua + q[0], va + q[1], ya], [ub + q[0], vb + q[1], yb], .07, .07); }
      for (let k = 1; k < m; k++) { const f = k / m, a = z(-.27), b = z(.27), u = lerp(ua, ub, f), v = lerp(va, vb, f), y = lerp(ya, yb, f); balk('ladder', 5, .95, [u + a[0], v + a[1], y], [u + b[0], v + b[1], y], .05, .05); } }
    else for (; n < 7; n++) { const top = Y - (n + 1) * tr, [u, v] = buiten(n * .34 + .3); if (top < gr(u, v) + .03) break; }
    for (let k = 0; k < n; k++) { const top = Y - (k + 1) * tr, [ua, va] = buiten(k * .34 - .16), [ub, vb] = buiten((k + 1) * .34), lo = Math.min(gr(ua, va), gr(ub, vb)) - .25; uit.push({ t: 'balk', rol: 'trede', fase: 1, orde: .95, a: P(ua, va, (lo + top) / 2), b: P(ub, vb, (lo + top) / 2), w: br + k * .12, h: top - lo }); }
    g.treden = n; }
  // --- stijlen op de sokkel, wandplaten erop ---
  const stijl = (u, v, y0, y1, orde, w = S) => balk('stijl', 2, orde, [u, v, y0], [u, v, y1], w, w, { kern: Math.abs(u) < L / 2 + .01 && Math.abs(v) < B / 2 + .01 }), pH = .14;
  const uP = L / 2 + (portaal ? portaal - .28 : 0), pl = (v, top, u0, u1, orde) => balk('wandplaat', 2, orde, [u0, v, Y + top - pH / 2], [u1, v, Y + top - pH / 2], .15, pH);
  for (const u of us) { stijl(u, -B / 2, g.open ? Y : yS, Y + Math.min(hwF, D.onder(u, -B / 2) - .16) - pH, .2 + .3 * (u / L + .5)); stijl(u, B / 2, yS, Y + hw - pH, .25 + .3 * (u / L + .5)); }
  const voetsteen = (u, v) => uit.push({ t: 'balk', rol: 'plaatsteen', fase: 1, orde: .9, a: P(u - .17, v, Y + .03), b: P(u + .17, v, Y + .03), w: .34, h: .12 });   // een stijl staat nooit met zijn kops hout op de grond
  if (portaal) for (const v of [-B / 2, B / 2]) voetsteen(uP, v); if (loggia) for (const u of us) voetsteen(u, -B / 2 - loggia + .22); if (opslag && portaal) for (const u of [L / 2, uP]) voetsteen(u, B / 2 + opslag);
  if (portaal) for (const v of [-B / 2, B / 2]) stijl(uP, v, Y, Y + hw - pH, .5, .17);
  { const uh = hwF > hw + .1 ? -L / 2 + (hwF - hw) / Math.tan(56 * PI / 180) + .06 : -L / 2 - .12; pl(-B / 2, hwF, uh, uP + .12, .6); if (hwF > hw + .1) { stijl(uh + .1, -B / 2, yS, Y + hwF - pH, .5); } } pl(B / 2, hw, -L / 2 - .12, uP + .12, .6);
  if (opslag) { const v = B / 2 + opslag, yo = D.onder(0, v) - .16; for (const u of us) stijl(u, v, u > L / 2 - st * vakOpen + .01 ? Y : yS, Y + yo - pH, .55, .13); if (portaal) stijl(uP, v, Y, Y + yo - pH, .55, .13); pl(v, yo, -L / 2 - .24, (portaal ? uP : L / 2) + .22, .65); }
  if (loggia) { const v = -B / 2 - loggia + .22, yo = D.onder(0, v) - .16; for (const u of us) stijl(u, v, Y, Y + yo - pH, .55, .16); pl(v, yo, -L / 2 - .24, L / 2 + .24, .65); }
  // --- gebinten: trekbalken en tussenstijlen in de koppen ---
  // hanebalken: iets boven de wandplaat, tussen de sporen, zodat je eronder rechtop staat en de deur eronder past
  const hB = Math.max(hw, hwF === hw ? 0 : hw) + .3, bA = v => { let q = v; const s = Math.sign(D.nokV - v); while (D.onder(0, q) < hB + .12 && Math.abs(q - v) < B / 2) q += s * .02; return q - s * .06; }, bL = bA(-B / 2), bR = bA(B / 2);
  const trek = u => balk('hanebalk', 3, .15, [u, hwF > hB ? -B / 2 : bL, Y + hB], [u, bR, Y + hB], .13, .15);
  for (const u of us) if (u > D.nokU0 - .3) trek(u);  if (portaal) trek(uP);
  const yT = Y + hB - .07; stijl(-L / 2, 0, yS, Y + D.onder(-L / 2, 0) - .13, .5);
  if (d.zijde === 'u1') for (const s of [-1, 1]) stijl(L / 2, d.v + s * (d.b / 2 + S / 2), yS, yT, .5); else stijl(L / 2, 0, yS, Y + (schildV ? D.onder(L / 2, 0) - .13 : hB - .07), .5);
  if (d.zijde === 'v0' && !g.open) for (const s of [-1, 1]) stijl(d.u + s * (d.b / 2 + S / 2), -B / 2, yS, Y + hwF - pH, .5);
  // --- kap: nokbalk, spanten, schildkepers ---
  const sp = .12, yR = (u, v) => Y + D.onder(u, v) - .075, nk = D.nokV, nkY = D.nokY;
  const uN0 = D.nokU0, uN1 = schildV ? D.nokU1 : uP + .1, uF = [...new Set([...us, ...(portaal ? [uP] : [])])];
  const stap = []; { const bs = [...us, ...(portaal ? [uP] : [])]; for (let k = 0; k + 1 < bs.length; k++) { const q = Math.max(1, Math.round((bs[k + 1] - bs[k]) / .7)); for (let j = 0; j < q; j++) stap.push(lerp(bs[k], bs[k + 1], j / q)); } stap.push(bs[bs.length - 1]); } const n2 = stap.length - 1;
  // een spoor volgt het dakvlak: van nok over de wandplaat tot in de overstek; knik bij de wandplaat
  const spoor = (u, kant, orde) => { const vw = kant < 0 ? -B / 2 : B / 2, ve = kant < 0 ? D.v0 + .14 : D.v1 - .14; const top = Math.min(D.nokY, D.onder(u, nk)); if (top <= Math.max(hw, hwF) + .2) return;
    const vt = Math.abs(D.onder(u, nk) - nkY) < .02 ? nk : nk; let yt = yR(u, vt); balk('spoor', 3, orde, [u, vt, yt], [u, vw, yR(u, vw)], .1, sp); balk('spoor', 3, orde, [u, vw, yR(u, vw)], [u, ve, yR(u, ve)], .1, sp); };
  stap.forEach((u, k) => { const uu = u; if (D.onder(uu, nk) < nkY - .75) return; for (const s of [-1, 1]) spoor(uu, s, .3 + .4 * k / n2); });
  const uNb = schildV ? uN1 : Math.min(uN1, L / 2 + (portaal || 0) - .35); balk('nokbalk', 3, .25, [uN0 - .05, nk, Y + nkY - .2], [uNb, nk, Y + nkY - .2], .13, .15);
  // makelaars: de nokbalk rust op korte stijlen op de trekbalken
  for (const u of uF) if (u >= uN0 - .02 && u <= uNb + .02 && !(g.soort === 'hut' && Math.abs(u - L / 2) < .01 && portaal)) balk('makelaar', 3, .1, [u, nk, Y + hB + .06], [u, nk, Y + nkY - .26], .12, .12);
  const schild = (u0, uW, ue, orde) => { const vL = -B / 2, vR = B / 2, hs = [[vL, 1], [lerp(vL, nk, .5), 0], [nk, 0], [lerp(nk, vR, .5), 0], [vR, 1]];
    for (const [v] of hs) { let uT = uW; const s = Math.sign(u0 - uW); for (let q = 0; q < 60; q++) { const u = uW + s * q * .05; if (s * (u - u0) > 0) break; uT = u; const a = D.onder(u, v), b = D.onder(u + s * .05, v); if (b - a < .04) break; }
      if (Math.abs(uT - uW) > .1) balk('schildspoor', 3, orde, [uT, v, yR(uT, v)], [uW, v, yR(uW, v)], .1, sp); balk('schildspoor', 3, orde, [uW, v, yR(uW, v)], [ue, v, yR(ue, v)], .1, sp); }
    for (const [vh, hy] of [[vL, hwF], [vR, hw]]) { const n = 1; balk('hoekkeper', 3, orde, [u0, nk, Y + nkY - .14], [uW + 0, vh, yR(uW, vh)], .12, sp); } };
  schild(D.nokU0, -L / 2, D.u0 + .16, .8); if (schildV) schild(D.nokU1, L / 2, D.u1 - .16, .85);
  // latten: dragen het riet, alleen te zien tijdens het bouwen en onder de luifel
  for (const kant of [-1, 1]) { const vE = kant < 0 ? D.v0 + .2 : D.v1 - .2, n = Math.round(Math.abs(vE - nk) / .45); for (let k = 1; k <= n; k++) { const v = lerp(nk, vE, k / n), y = D.onder(0, v); let a = D.u0 + .2, b = D.u1 - .15; while (a < 0 && D.onder(a, v) < y - .02) a += .08; while (b > 0 && D.onder(b, v) < y - .02) b -= .08; if (b - a > .5) balk('lat', 3, .9 + .1 * (1 - k / n), [a, v, Y + y - .012], [b, v, Y + y - .012], .045, .03, { dek: 1 }); } }
  // --- riet ---
  uit.push({ t: 'dak', rol: 'riet', fase: 4, orde: 1, g, dak: D });
  // nokrol: een dikke streng riet over de nok, vastgezet met gekruiste stokken; ze houdt de twee dakvlakken samen dicht
  { const a = D.nokU0 + .05, b = schildV ? D.nokU1 - .05 : D.u1 - .32, n = Math.max(3, Math.round((b - a) / .55)), yN = u => Y + D.boven(u, nk) + zakVan(D, u); uit.push({ t: 'rol', rol: 'nokrol', fase: 4, orde: .95, g, as: Array.from({ length: n + 1 }, (_, k) => { const u = lerp(a, b, k / n); return [u, nk, yN(u) - .03]; }), r: .2 });
    for (let k = 1; k < n; k++) { const u = lerp(a, b, k / n), y = yN(u); for (const s of [-1, 1]) balk('nokstok', 4, .98, [u - s * .1, nk + s * .5, y - .34], [u + s * .1, nk - s * .13, y + .26], .05, .05); } }
  // --- wanden: vlechtwerk met leem tussen de stijlen, bovenkant sluit op de onderkant van het riet ---
  if (true) {
    const W = .1, naarDak = (a, b, laag) => { const l = lang(a, b), n = Math.max(2, Math.ceil(l / .2)), out = []; for (let k = 0; k <= n; k++) { const t = k / n, u = lerp(a[0], b[0], t), v = lerp(a[1], b[1], t); out.push([t * l, Y + D.onder(u, v) + (laag ?? 0)]); } if (Math.abs(a[0] - b[0]) < .01) { const tn = (nk - a[1]) / (b[1] - a[1]) * l; if (tn > 0 && tn < l) out.push([tn, Y + D.onder(a[0], nk)]); out.sort((p, q) => p[0] - q[0]); } return out; };
    const wand = (a, b, orde, gaten = [], x = {}) => paneel('wand', 5, orde, a, b, W, vlak(a, b, yS), naarDak(a, b), { gaten, ...x });
    const H = .07, kz = .075, heeft = g.soort === 'hut' || g.soort === 'huis';
    // opening: gat in de wand met een houten kozijn; q(t) geeft de plaats op de as van de wand
    const kozijn = (g_, q, orde) => { const { t0, t1, y0, y1 } = g_, m0 = q(t0 + kz / 2), m1 = q(t1 - kz / 2), b0 = g_.deur ? y0 : y0 + kz / 2, d_ = g.steen ? .5 : .19; balk('kozijn', 5, orde, [...q(t0 - (g.steen ? .09 : 0)), y1 - kz / 2 + (g.steen ? .03 : 0)], [...q(t1 + (g.steen ? .09 : 0)), y1 - kz / 2 + (g.steen ? .03 : 0)], g.steen ? .5 : d_, g.steen ? .1 : kz); if (!g_.deur) balk('kozijn', 5, orde, [...q(t0), y0 + kz / 2], [...q(t1), y0 + kz / 2], d_, kz); if (g_.deur && !g.steen) return; balk('kozijn', 5, orde, [...m0, b0], [...m0, y1 - kz], g.steen ? .12 : kz, g.steen ? .12 : kz); balk('kozijn', 5, orde, [...m1, b0], [...m1, y1 - kz], g.steen ? .12 : kz, g.steen ? .12 : kz); };
    // een raam zit midden in een vak tussen twee stijlen, onder de dakrand, op zithoogte boven de sokkel
    const raam = (as, plek, t, rand) => { const y1 = Y + Math.min(1.72, rand - .1), y0 = Math.max(yS + .25, y1 - .8); return y1 - y0 > .3 ? { t0: t - .32, t1: t + .32, y0, y1, luik: 1 } : null; };
    const deur = d.zijde === 'v0' && !g.open ? { t0: d.u - d.b / 2 + L / 2 + H, t1: d.u + d.b / 2 + L / 2 + H, y0: Y, y1: Y + 1.9, deur: 1 } : d.zijde === 'u1' ? { t0: d.v - d.b / 2 + B / 2, t1: d.v + d.b / 2 + B / 2, y0: Y, y1: Y + (g.poten ? 1.3 : hB - .07), deur: 1 } : null;
    const vakM = k => -L / 2 + (k + .5) * st, eave = (u, v) => D.onder(u, v), GAT = { v0: [], v1: [], u0: [], u1: [] }, zet = (k, q) => q && GAT[k].push(q);
    if (heeft) { const vrijV = vakken - 1 - Math.floor(r() * 1.4);
      if (loggia) { for (let k = 0; k < vakken; k++) if (Math.abs(vakM(k) - d.u) > st * .6 && k % 2 === (Math.round((d.u + L / 2) / st - .5) + 1) % 2) zet('v0', raam('u', 0, vakM(k) + L / 2 + H, 2.4)); }
      else zet('v0', raam('u', 0, vakM(Math.min(vakken - 1, vrijV)) + L / 2 + H, eave(0, D.v0)));
      if (!loggia && vakken > 2) zet('v0', raam('u', 0, vakM(vrijV > 1 ? 0 : vakken - 1) + L / 2 + H, eave(0, D.v0)));
      if (!opslag) { zet('v1', raam('u', 0, vakM(vakken > 2 ? 1 : 0) + L / 2 + H, eave(0, D.v1))); if (vakken > 3) zet('v1', raam('u', 0, vakM(vakken - 2) + L / 2 + H, eave(0, D.v1))); }
      { const k = r() < .5 ? .27 : .73; zet('u0', raam('v', 0, B * k, eave(D.u0, 0))); if (B > 4.4) zet('u0', raam('v', 0, B * (1 - k), eave(D.u0, 0))); }
      if (d.zijde === 'u1') { const kant = d.v > 0 ? -1 : 1, q = raam('v', 0, B / 2 + (d.v + kant * d.b / 2 + kant * S + kant * B / 2) / 2, 3); zet('u1', q); const yg = Y + hB + .55; if (nkY - hB > 1.5) zet('u1', { t0: nk + B / 2 - .24, t1: nk + B / 2 + .24, y0: yg, y1: yg + .42 }); }
      if (d.zijde !== 'u1') { zet('u1', raam('v', 0, B * .27, 1.62)); zet('u1', raam('v', 0, B * .73, 1.62)); if (nkY > 3.6) { const tn = nk + B / 2; zet('u1', { t0: tn - .32, t1: tn + .32, y0: Y + 2.45, y1: Y + 3.05 }); } } }
    if (g.open) for (let k = 0; k < vakken; k += 2) zet('v1', raam('u', 0, vakM(k) + L / 2 + H, eave(0, D.v1)));
    if (deur) GAT[d.zijde].push(deur);
    const qV = v => t => [t - L / 2 - H, v], qU = u => t => [u, t - B / 2];
    if (!g.open) wand([-L / 2 - H, -B / 2], [L / 2 + H, -B / 2], .2, GAT.v0, { gevel: 'v0' });
    wand([-L / 2 - H, B / 2], [L / 2 + H, B / 2], .3, GAT.v1, { gevel: opslag ? 'binnen' : 'v1' });
    wand([-L / 2, -B / 2], [-L / 2, B / 2], .4, GAT.u0, { gevel: 'u0' });
    wand([L / 2, -B / 2], [L / 2, B / 2], .5, GAT.u1, { gevel: 'u1' });
    for (const q of GAT.v0) kozijn(q, qV(-B / 2), .7); for (const q of GAT.v1) kozijn(q, qV(B / 2), .7); for (const q of GAT.u0) kozijn(q, qU(-L / 2), .7); for (const q of GAT.u1) kozijn(q, qU(L / 2), .7);
    // luik: hangt aan de bovendorpel en staat op een kier naar buiten, schaduw en regenscherm tegelijk
    const luik = (q, f, uitw) => { if (!q.luik) return; const h = (q.y1 - q.y0) * .82, dw = g.steen ? .24 : .1, a = f(q.t0), b = f(q.t1), k = (p, e, y) => P(p[0] + uitw[0] * e, p[1] + uitw[1] * e, y); uit.push({ t: 'vlak', rol: 'luik', fase: 5, orde: .85, d: .045, p: [k(a, dw, q.y1), k(b, dw, q.y1), k(b, dw + h * .62, q.y1 - h * .74), k(a, dw + h * .62, q.y1 - h * .74)] }); };
    for (const q of GAT.v0) luik(q, qV(-B / 2), [0, -1]); for (const q of GAT.v1) if (!opslag) luik(q, qV(B / 2), [0, 1]); for (const q of GAT.u0) luik(q, qU(-L / 2), [-1, 0]); for (const q of GAT.u1) luik(q, qU(L / 2), [1, 0]);
    // deurblad: staat naar binnen open tegen de dagkant
    if (deur) { const v1 = d.zijde === 'v0', h0 = v1 ? [d.u - d.b / 2 + .04, -B / 2 + .06] : [L / 2 - .06, d.v - d.b / 2 + .04], h1 = v1 ? [h0[0] + .12, h0[1] + d.b - .12] : [h0[0] - d.b + .12, h0[1] + .12]; paneel('deur', 5, .8, h0, h1, .05, vlak(h0, h1, Y + .02), vlak(h0, h1, deur.y1 - .08)); }
    g.openingen = Object.values(GAT).flat().length;
    if (opslag) { const uM = L / 2 - st * vakOpen; const y1 = Y + D.onder(0, B / 2 + opslag) - .2, spleet = []; for (let k = 0; k < vakken - vakOpen; k++) if (y1 - .26 > yS + .05) spleet.push({ t0: vakM(k) + L / 2 + H - .24, t1: vakM(k) + L / 2 + H + .24, y0: y1 - .26, y1 });
      wand([-L / 2 - H, B / 2 + opslag], [uM, B / 2 + opslag], .6, spleet, { licht: 1, gevel: 'v1' }); const st0 = g.steen; g.steen = 0; for (const q of spleet) kozijn(q, qV(B / 2 + opslag), .7); g.steen = st0;   // lage luchtspleten: hout en voorraad blijven droog
      wand([-L / 2, B / 2], [-L / 2, B / 2 + opslag], .6, [], { licht: 1, gevel: 'u0' }); if (vakOpen > 0) wand([uM, B / 2], [uM, B / 2 + opslag], .6, [], { licht: 1, gevel: 'binnen' }); else wand([L / 2, B / 2], [L / 2, B / 2 + opslag], .6, [], { licht: 1, gevel: 'u1' }); }
  }
  // versteend: de houten kern maakt plaats voor muren van verzamelde steen op dezelfde sokkel; vloer, deuren en kap blijven
  const klaar = g.steen ? uit.filter(q => !(q.rol === 'stijl' && q.kern)) : uit; if (g.steen) for (const q of klaar) if (q.rol === 'wand' && Math.abs(q.d - .1) < .01 && !q.licht) { q.rol = 'muur'; q.d = .42; }
  for (const s of klaar) s.gid = g.id;
  return klaar;
}

// tent van de eerste weken: nokstok op twee staken, doek aan weerszijden tot op de grond, dichte achterkant aan de windzijde
function tentStukken(g, hoogte) {
  const { L, B } = g.m, H = 1.85, uit = [], P = (u, v, h = 0) => { const [x, z] = naarWereld(g, u, v); return [x, hoogte(x, z) + h, z]; }, y0 = Math.max(P(-L / 2, 0)[1], P(L / 2, 0)[1]) + H, N = u => { const p = P(u, 0); return [p[0], y0, p[2]]; };
  for (const u of [-L / 2 + .1, L / 2 - .1]) { const p = P(u, 0); uit.push({ t: 'balk', rol: 'staak', fase: 2, orde: .1, a: [p[0], p[1] - .3, p[2]], b: [p[0], y0 - .02, p[2]], w: .08, h: .08 }); }
  uit.push({ t: 'balk', rol: 'nokbalk', fase: 2, orde: .5, a: N(-L / 2 - .15), b: N(L / 2 + .25), w: .08, h: .08 });
  for (const s of [-1, 1]) { uit.push({ t: 'vlak', rol: 'doek', fase: 4, orde: .3, d: .03, p: [N(-L / 2), N(L / 2), P(L / 2, s * B / 2, -.03), P(-L / 2, s * B / 2, -.03)] }); uit.push({ t: 'vlak', rol: 'doek', fase: 4, orde: .6, d: .03, p: [N(-L / 2), N(-L / 2), P(-L / 2 - .25, 0, -.03), P(-L / 2, s * B / 2, -.03)] }); }
  for (const s of [-1, 1]) for (const u of [-L / 2, L / 2]) { const a = P(u * 1.05, s * (B / 2 + .5)), b = P(u, s * B / 2 * .5); uit.push({ t: 'balk', rol: 'touw', fase: 4, orde: .9, a: [a[0], a[1] - .1, a[2]], b: [b[0], (y0 + b[1]) / 2 + .02, b[2]], w: .02, h: .02 }); }
  for (const q of uit) q.gid = g.id; return uit;
}

const AAN = 1.25;   // staat een gebouw zo dicht bij de erfgrens, dan is zijn wand de grens en sluit de omheining erop aan; anders blijft er een bruikbare doorgang
/* ---------- de plattegrond ---------- */
const kruis = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export const inVeelhoek = (pts, x, z) => { let in_ = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, zi] = pts[i], [xj, zj] = pts[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) in_ = !in_; } return in_; };
export const totLijn = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = klem(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return [Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z), t]; };
export const overlapt = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], nx = b[1] - a[1], nz = a[0] - b[0]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const d = p[0] * nx + p[1] * nz; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const p of B) { const d = p[0] * nx + p[1] * nz; b0 = Math.min(b0, d); b1 = Math.max(b1, d); } if (a1 <= b0 || b1 <= a0) return false; } return true; };

export function planNederzetting({ hoogte, vrij = () => true, midden, wind = -PI / 2, zaad = 1, erven: aantal = 7, jaar = 8, dicht: dichtheid = .5, aanbouw = .5, variatie = .5, fase = 2 }) {
  const r = rng(zaad * 97 + 11), [mx, mz] = midden, W = [Math.cos(wind), Math.sin(wind)];
  const zacht = (x, z) => { let s = 0; for (let k = 0; k < 8; k++) s += hoogte(x + 5 * Math.cos(k * PI / 4), z + 5 * Math.sin(k * PI / 4)); return s / 8; };
  const grad = (x, z) => [(zacht(x + 3, z) - zacht(x - 3, z)) / 6, (zacht(x, z + 3) - zacht(x, z - 3)) / 6];
  // 1. het pad: langs de hoogtelijn, traag gebogen
  const start = (() => { const [gx, gz] = grad(mx, mz), h = Math.hypot(gx, gz); return h > .035 ? [-gz / h, gx / h] : [-W[1], W[0]]; })();
  const loop = s => { const out = []; let x = mx, z = mz, d = [start[0] * s, start[1] * s]; for (let k = 0; k < 62; k++) { const [gx, gz] = grad(x, z), h = Math.hypot(gx, gz); if (h > .02) { let c = [-gz / h, gx / h]; if (c[0] * d[0] + c[1] * d[1] < 0) c = [-c[0], -c[1]]; const w = Math.min(.05, h * .5); d = [d[0] * (1 - w) + c[0] * w, d[1] * (1 - w) + c[1] * w]; const l = Math.hypot(...d); d = [d[0] / l, d[1] / l]; } x += d[0]; z += d[1]; out.push([x, z]); if (!vrij(x, z)) break; } return out; };
  const A = loop(-1).reverse(), C = loop(1), lijn = [...A, [mx, mz], ...C], i0 = A.length, N = lijn.length;
  const punt = s => { const k = klem(s + i0, 0, N - 1.001), i = Math.floor(k), f = k - i, a = lijn[i], b = lijn[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };
  const raak = s => { const a = punt(s - 2.5), b = punt(s + 2.5), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const front = (s, k) => 1.7 + 5.2 * Math.exp(-((s / 8.5) ** 2)) * (k > 0 ? 1 : .8);                 // halve breedte van pad en meent
  const P = (s, b, k) => { const [x, z] = punt(s), t = raak(s); return [x - t[1] * b * k, z + t[0] * b * k]; };   // k = zijde
  // 2. erven aan weerszijden, van het midden naar buiten
  const kand = [];
  for (const k of [1, -1]) for (const ri of [1, -1]) { let s = ri > 0 ? (k > 0 ? -7 : -5) : (k > 0 ? -7 : -5); for (let q = 0; q < 5; q++) { const br = lerp(14.5, 11.5, dichtheid) + (r() - .5) * 5 * variatie, s0 = ri > 0 ? s : s - br, s1 = ri > 0 ? s + br : s; s = ri > 0 ? s1 : s0; if (s0 < -i0 + 2 || s1 > N - i0 - 3) break;
      const diep = lerp(15.5, 13, dichtheid) + (r() - .5) * 5 * variatie, sm = (s0 + s1) / 2, pts = [], n = 6; for (let i = 0; i <= n; i++) pts.push(P(lerp(s0, s1, i / n), front(lerp(s0, s1, i / n), k), k)); const vN = n; for (let i = n; i >= 0; i--) { const ss = lerp(s0, s1, i / n); pts.push(P(ss, front(ss, k) + diep, k)); }
      let ok = true, lo = 1e9, hi = -1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const ss = lerp(s0, s1, i / 4), [x, z] = P(ss, front(ss, k) + diep * j / 4, k); if (!vrij(x, z)) ok = false; const y = hoogte(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      const hell = (hi - lo) / Math.hypot(diep, br); if (!ok || hell > .3) { if (q === 0) continue; break; }
      kand.push({ k, ri, q, s0, s1, sm, diep, pts, vN, hell, score: Math.abs(sm) + hell * 50 + (k > 0 ? 0 : 3) }); } }
  kand.sort((a, b) => a.score - b.score);
  // een erf komt alleen naast een bestaand erf of aan de meent: geen gaten in de rij
  const leeg = []; let erven = []; while (erven.length < aantal) { const v = kand.find(c => !erven.includes(c) && (c.q === 0 || erven.some(e => e.k === c.k && e.ri === c.ri && e.q === c.q - 1))); if (!v) break; v.id = erven.length + 1; v.jaar = Math.round(Math.pow(erven.length / Math.max(6, aantal), .9) * jaar * .8); erven.push(v); }
  // 3. gebouwen op het erf
  const gebouwen = []; let gid = 1;
  const voeten = () => gebouwen.map(g => ({ g, h: hoeken(g, .9) }));
  const plaats = (e, soort, opts, zoek) => { let best = null; const [cx, cz] = P(e.sm, front(e.sm, e.k) + e.diep / 2, e.k), t = raak(e.sm);
    for (const as of zoek.assen(t)) for (const sp of zoek.spiegels || [1]) { const proef = maakGebouw({ id: gid, soort, x: 0, z: 0, hoek: as, zaad: zaad * 131 + e.id * 17 + (soort === 'hut' ? 0 : 7) + gebouwen.length, hoogte, ...opts });
      for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { proef.x = cx + t[0] * i - t[1] * j * e.k; proef.z = cz + t[1] * i + t[0] * j * e.k; const h = hoeken(proef, .15); if (!h.every(([x, z]) => inVeelhoek(e.pts, x, z))) continue; const hw = hoeken(proef, .9); if (voeten().some(v => overlapt(v.h, hw))) continue;
        const vd = voorDeur(proef, 2.6), vd2 = voorDeur(proef, 1); if (!inVeelhoek(e.pts, ...vd) || gebouwen.some(g => inVeelhoek(hoeken(g, .5), ...vd) || inVeelhoek(hoeken(g, .5), ...vd2))) continue; if (gebouwen.some(g => g.erf === e.id && inVeelhoek(hw, ...voorDeur(g, 2)))) continue;
        let lo = 1e9, hi = -1e9; for (const [x, z] of h) { const y = hoogte(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); } const s = zoek.score(proef, { e, cx, cz, val: hi - lo, h }) - (hi - lo) * 7; if (!best || s > best.s) best = { s, x: proef.x, z: proef.z, as }; } }
    if (!best) return null; const g = maakGebouw({ id: gid++, soort, x: best.x, z: best.z, hoek: best.as, zaad: zaad * 131 + e.id * 17 + (soort === 'hut' ? 0 : 7) + gebouwen.length, hoogte, ...opts, jaar: opts.jaar ?? e.jaar }); g.erf = e.id; gebouwen.push(g); return g; };
  const tot = (e, x, z) => { let d = 9e9; const n = e.pts.length; for (let i = 0; i < n; i++) d = Math.min(d, totLijn(x, z, e.pts[i], e.pts[(i + 1) % n])[0]); return d; };
  for (const e of erven) {
    const leeft = jaar - e.jaar, steil = Math.hypot(...grad(...P(e.sm, front(e.sm, e.k) + e.diep / 2, e.k))), t = raak(e.sm), at = Math.atan2(t[1], t[0]);
    // de as: langs de hoogtelijn (= het pad) als het helt, anders de as die het best in de wind ligt; u1 (open kop) wijst naar de luwte
    const naarMeent = a => { const m = P(2.4, .8, 1), c = P(e.sm, front(e.sm, e.k) + e.diep / 2, e.k), dx = m[0] - c[0], dz = m[1] - c[1], l = Math.hypot(dx, dz) || 1; return (Math.cos(a) * dx + Math.sin(a) * dz) / l; };   // aan de meent keert het huis zijn open kop naar de put
    const lij = a => -(Math.cos(a) * W[0] + Math.sin(a) * W[1]), wiebel = (rng(zaad * 53 + e.id)() - .5) * .28 * variatie;
    const assen = [at, at + PI, at + PI / 2, at - PI / 2].map(a => ({ a, s: lij(a) - (Math.abs(Math.sin(a - at)) > .5 ? Math.max(0, steil - .08) * 9 : 0) + (e.q === 0 ? naarMeent(a) * .75 : 0) })).sort((p, q) => q.s - p.s);
    e.as = assen[0].a + wiebel; const groot = e.id === 2 || e.id % 5 === 0;
    const windkant = (g, { cx, cz }) => ((g.x - cx) * W[0] + (g.z - cz) * W[1]) * .55;
    const zet = groot => plaats(e, groot ? 'huis' : 'hut', { klein: fase === 1, opslag: leeft > 1 && fase > 1 && rng(zaad * 7 + e.id * 13)() < .2 + aanbouw }, { assen: () => groot ? [e.as, e.as + PI, e.as + PI / 2, e.as - PI / 2] : [e.as],
      score: (g, c) => { const [px, pz] = naarWereld(g, 0, omtrek(g).v1); const ra = tot(e, px, pz), rb = tot(e, ...naarWereld(g, omtrek(g).u0, 0)), rest = q => q > AAN && q < 1.9 ? 1.5 : 0; return windkant(g, c) - ra * .9 - rb * .5 - rest(ra) - rest(rb) + (g.m.loggia ? (() => { const vd = voorDeur(g, 1); return -((vd[0] - g.x) * W[0] + (vd[1] - g.z) * W[1]) * 1.2; })() : 0); } });
    const hoofd = (groot && leeft > 3 && zet(true)) || zet(false);
    if (!hoofd) { leeg.push(e); continue; } e.hoofd = hoofd.id;
    if (fase === 1) { hoofd.stand = [99, 3.7, 1.8][e.id - 1] ?? .9; for (let q = 0; q < (e.id === 1 ? 1 : 2); q++) plaats(e, 'tent', { jaar: e.jaar }, { assen: () => [e.as, e.as + .5, e.as - .4], score: (g, c) => windkant(g, c) * .2 - tot(e, g.x, g.z) * .3 - Math.hypot(g.x - hoofd.x, g.z - hoofd.z) * .35 }); continue; }
    if (fase === 3 && leeft > 6) hoofd.steen = 1;
    if (leeft > 1) { const s2 = e.id % 4 === 2 ? 'schuur' : 'stal', vd = voorDeur(hoofd, 4);
      const bij = plaats(e, s2, { jaar: e.jaar + 2 }, { assen: () => [e.as + PI / 2, e.as - PI / 2, e.as, e.as + PI], score: (g, c) => { const dd = voorDeur(g, 2), d = Math.hypot(dd[0] - vd[0], dd[1] - vd[1]); return windkant(g, c) * .4 - Math.min(...c.h.map(([x, z]) => tot(e, x, z))) * 2 - Math.abs(d - 4.5) * .5 - tot(e, g.x, g.z) * .4; } }); if (bij) e.bij = bij.id; }
    if (leeft > 3 && e.id % 3 !== 2) { const s3 = e.id % 4 === 1 ? 'schuur' : 'stal'; plaats(e, s3, { jaar: e.jaar + 5 }, { assen: () => [e.as + PI / 2, e.as - PI / 2, e.as, e.as + PI], score: (g, c) => -Math.min(...c.h.map(([x, z]) => tot(e, x, z))) * 1.4 - tot(e, g.x, g.z) * .5 + ((g.x - c.cx) * W[0] + (g.z - c.cz) * W[1]) * .1 }); }
  }
  erven = erven.filter(e => !leeg.includes(e));
  const plan = { zaad, wind, jaar, fase, lijn, i0, pad: null, erven, gebouwen, midden: P(2.4, .8, 1), front, P };
  // de jongste stenen huizen zijn nog niet gekalkt: daar zie je de verzamelde steen op de oude sokkel (eerst een lang huis, dat valt op)
  { const S = gebouwen.filter(g => g.steen).sort((a, b) => (b.soort === 'huis') - (a.soort === 'huis') || b.jaar - a.jaar); if (S.length) S[0].rauw = 1; }
  // 1b. zichtbaar pad: tot voorbij de laatste erven
  const sA = Math.min(-9, ...erven.map(e => e.s0)) - 5, sB = Math.max(9, ...erven.map(e => e.s1)) + 5; plan.pad = []; const uitloop = 13; { const a = Math.max(-i0 + 1, sA - uitloop), b = Math.min(N - i0 - 2, sB + uitloop); for (let s = a; s <= b; s += 1) plan.pad.push([...punt(s), lerp(.4, Math.min(front(s, 1), 1.3 + 4.6 * Math.exp(-((s / 8) ** 2))), klem(Math.min(s - a, b - s) / 14, 0, 1))]); }
  tussenruimte(plan, { hoogte });
  return plan;
}

/* ---------- laag 2: de omheining maakt het erf, het erf maakt de straat ----------
   Naar Thomas' foto's 11 en 12: eerst de omsloten erven, de gebouwen staan tegen de binnenkant van de omheining, wat overblijft is straat en meent.
   Rieten scherm (manshoog, staken steken erboven uit) aan de straat- en windkant; laag vlechtwerk op de gedeelde grens en naar het veld. */
const HEK = { riet: { h: 1.62, d: .05, st: .42, uit: .7 }, vlecht: { h: 1.05, d: .06, st: .6, uit: .12 } };
export function tussenruimte(plan, { hoogte: ruw }) {
  const hoogte = plan.grond = effen(plan.gebouwen, ruw);
  const { erven, gebouwen, wind } = plan, W = [Math.cos(wind), Math.sin(wind)], af = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const daken = gebouwen.map(g => ({ g, D: dakVan(g) }));
  const vrijeHoogte = (x, z) => { let y = 1e9; for (const { g, D } of daken) { const [u, v] = naarLokaal(g, x, z); if (u > D.u0 - .1 && u < D.u1 + .1 && v > D.v0 - .1 && v < D.v1 + .1) y = Math.min(y, g.vloer + D.onder(u, v) - .1); } return y; };
  const bij = (g, x, z) => { const [u, v] = naarLokaal(g, x, z), o = omtrek(g), cu = klem(u, o.u0, o.u1), cv = klem(v, o.v0, o.v1); return { d: Math.hypot(u - cu, v - cv), p: naarWereld(g, cu, cv), in: cu === u && cv === v }; };
  const dicht = (x, z) => { let b = null; for (const g of gebouwen) { const q = bij(g, x, z); if (!b || q.d < b.d) b = { ...q, g }; } return b || { d: 99 }; };
  // gebouwen die nog moeten komen (groei) houden hun plaats vrij: poort en moestuin liggen meteen goed en verspringen later niet
  const straks = plan.later || [], dichtS = (x, z) => { const b = dicht(x, z); let d = b.d; for (const g of straks) d = Math.min(d, bij(g, x, z).d); return { ...b, d }; };
  const lijnen = [];   // reeds gezette omheiningen
  // onderdelen van de omheining
  const bouwHek = e => { const uit = e.stukken = []; const zt = rng(plan.zaad * 17 + e.id);
    for (const h of e.hek || []) { // in stukken van gelijke soort
      let i = 0; const Q = h.punten; while (i < Q.length - 1) { let j = i + 1; while (j < Q.length - 1 && Q[j].soort === Q[i + 1 > Q.length - 1 ? i : i + 1].soort) j++; const deel = Q.slice(i, j + 1), H = HEK[deel[Math.min(1, deel.length - 1)].soort], soort = deel[Math.min(1, deel.length - 1)].soort; i = j;
        const lens = [0]; for (let k = 1; k < deel.length; k++) lens.push(lens[k - 1] + af(deel[k].p, deel[k - 1].p)); const Ltot = lens[lens.length - 1]; if (Ltot < .05) continue; const op = s => { let k = 1; while (k < lens.length - 1 && lens[k] < s) k++; const f = (s - lens[k - 1]) / (lens[k] - lens[k - 1] || 1); return [lerp(deel[k - 1].p[0], deel[k].p[0], f), lerp(deel[k - 1].p[1], deel[k].p[1], f)]; };
        const m = Math.max(1, Math.round(Ltot / H.st)), pt = Array.from({ length: m + 1 }, (_, k) => op(Ltot * k / m));
        const top = ([x, z], ex = 0) => Math.min(hoogte(x, z) + H.h + ex, vrijeHoogte(x, z));
        for (let k = 0; k < m; k++) { const a = pt[k], b = pt[k + 1], l = af(a, b); if (l < .03) continue; const mi = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ya = hoogte(...a), ym = hoogte(...mi), yb = hoogte(...b); if (Math.min(top(a) - ya, top(b) - yb, top(mi) - ym) < .3) continue; uit.push({ t: 'paneel', rol: soort, fase: 5, orde: 0, a, b, d: H.d, onder: [[0, ya - .06], [l / 2, ym - .06], [l, yb - .06]], boven: [[0, top(a)], [l / 2, top(mi)], [l, top(b)]], gaten: [], erf: e.id }); }
        pt.forEach((p, k) => { const y = hoogte(...p), wil = y + H.h + H.uit * (.5 + zt() * .9), t = Math.min(wil, vrijeHoogte(...p)); if (t - y < .5) return; const sch = t < wil ? 0 : (zt() - .5) * .12; uit.push({ t: 'balk', rol: 'staak', fase: 2, orde: 0, a: [p[0], y - .3, p[1]], b: [p[0] + sch, t, p[1] + sch * .6], w: .05, h: .05, erf: e.id }); }); } }
    if (e.poort) { const i = e.hek.filter(h => h.van === 'poort' || h.tot === 'poort').flatMap(h => [h.van === 'poort' ? h.punten[0].p : null, h.tot === 'poort' ? h.punten[h.punten.length - 1].p : null]).filter(Boolean); e.poortposten = i;
      for (const p of i) { const y = hoogte(...p); uit.push({ t: 'balk', rol: 'poortpost', fase: 2, orde: 0, a: [p[0], y - .4, p[1]], b: [p[0], y + 2.05, p[1]], w: .15, h: .15, erf: e.id }); } }
  };
  for (const e of erven) {
    // omtrek van het erf met soort per zijde, hoeken afgerond
    const ring = e.pts.map(p => ({ p })), zij = i => { const a = ring[i].p, b = ring[(i + 1) % ring.length].p, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = af(a, b) || 1; let bd = 1e9, q = null; for (const p of plan.pad) { const d = Math.hypot(p[0] - m[0], p[1] - m[1]) - p[2]; if (d < bd) { bd = d; q = p; } } return bd < 2.2 && Math.abs((b[0] - a[0]) * (q[0] - m[0]) + (b[1] - a[1]) * (q[1] - m[1])) / l < Math.hypot(q[0] - m[0], q[1] - m[1]) * .6 ? 'voor' : 'zij'; };
    const fijn = []; for (let i = 0; i < ring.length; i++) { const a = ring[i].p, b = ring[(i + 1) % ring.length].p, l = af(a, b), m = Math.max(1, Math.round(l / .3)); for (let k = 0; k < m; k++) fijn.push({ p: [lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)], z: zij(i) }); }
    const N = fijn.length, rond = fijn.map((f, i) => { let x = 0, z = 0, w = 0; for (let k = -5; k <= 5; k++) { const q = fijn[(i + k + N) % N].p, g = 6 - Math.abs(k); x += q[0] * g; z += q[1] * g; w += g; } return { p: [x / w, z / w], z: f.z }; });
    const mid = [e.pts.reduce((s, p) => s + p[0], 0) / e.pts.length, e.pts.reduce((s, p) => s + p[1], 0) / e.pts.length];
    rond.forEach((f, i) => { const a = rond[(i + N - 1) % N].p, b = rond[(i + 1) % N].p; let nx = b[1] - a[1], nz = a[0] - b[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (nx * (f.p[0] - mid[0]) + nz * (f.p[1] - mid[1]) < 0) { nx = -nx; nz = -nz; } f.w = nx * W[0] + nz * W[1]; f.soort = f.z === 'voor' || f.w > .55 ? 'riet' : 'vlecht'; });
    // poort: in de straatkant, het dichtst bij de deur van het huis en vrij van gebouwen
    const hoofd = gebouwen.find(g => g.id === e.hoofd), vd = hoofd ? voorDeur(hoofd, 2) : mid; let poort = null;
    // welk deel van het erf je vanaf de voordeur kunt bereiken, tussen de gebouwen door
    const bereik = new Set(), rij = [], sl = (i, j) => i * 997 + j, st0 = .5; if (hoofd) { for (const q of [1, 1.6, 2.2]) { const p = voorDeur(hoofd, q); rij.push([Math.round(p[0] / st0), Math.round(p[1] / st0)]); } while (rij.length) { const [i, j] = rij.pop(), k = sl(i, j); if (bereik.has(k)) continue; const x = i * st0, z = j * st0; if (!inVeelhoek(e.pts, x, z) || dichtS(x, z).d < .4) continue; { const q = dichtS(x, z).d; if (q < AAN + .15 && rond.some(f => af(f.p, [x, z]) + q < AAN + .4)) continue; } bereik.add(k); rij.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } }
    const padAf = p => { let d = 1e9; for (const q of plan.pad) d = Math.min(d, Math.hypot(q[0] - p[0], q[1] - p[1]) - q[2]); return d; };
    rond.forEach((f, i) => { const d0 = dichtS(...f.p).d; if (d0 < AAN + .4) return; let bi = false; for (let a = -2; a <= 2 && !bi; a++) for (let b = -2; b <= 2; b++) if (bereik.has(sl(Math.round(f.p[0] / st0) + a, Math.round(f.p[1] / st0) + b))) { bi = true; break; } if (hoofd && !bi) return; if (lijnen.some(L => L[2] !== e.id && totLijn(...f.p, L[0], L[1])[0] < 1.6)) return;
      const s = af(f.p, vd) * .5 + padAf(f.p) * 3 + (d0 < 2 ? 2 : 0) + (f.z === 'voor' ? 0 : 4); if (!poort || s < poort.s) poort = { s, i, p: f.p }; });
    const PB = 1.5; e.hek = []; if (plan.hekken === false) { e.stukken = []; e.poort = null; continue; } if (poort) { e.poort = poort.p; }
    // waar de omheining vlak langs een huis loopt, is ze laag: licht en uitzicht voor de ramen
    for (const f of rond) if (f.soort === 'riet' && gebouwen.some(g => (g.soort === 'hut' || g.soort === 'huis') && bij(g, ...f.p).d < 2.8)) f.soort = 'vlecht';
    // welke punten blijven staan
    const st = rond.map((f, i) => { if (poort && af(f.p, poort.p) < PB / 2) return 'poort'; const q = dicht(...f.p); if (q.d < AAN) return 'huis'; for (const L of lijnen) if (totLijn(...f.p, L[0], L[1])[0] < .75) return 'buur'; return ''; });
    let s0 = st.findIndex((v, i) => v && !st[(i + 1) % N]); if (s0 < 0) s0 = 0; const runs = []; let cur = null;
    for (let k = 1; k <= N; k++) { const i = (s0 + k) % N; if (!st[i]) { if (!cur) { cur = { i: [i], van: st[(i + N - 1) % N], vi: (i + N - 1) % N }; } else cur.i.push(i); } else if (cur) { cur.tot = st[i]; cur.ti = i; runs.push(cur); cur = null; } }
    if (cur) runs.push(cur);
    for (const R of runs) { let P = R.i.map(i => ({ ...rond[i] })); if (P.length < 3 && R.van !== 'poort' && R.tot !== 'poort') continue;
      const eind = (soort, f) => { if (soort === 'huis') { const q = dicht(...f.p); return [{ p: q.p, z: f.z, soort: f.soort, vast: 'huis' }]; } if (soort === 'buur') { let b = null; for (const L of lijnen) { const [d, t] = totLijn(...f.p, L[0], L[1]); if (!b || d < b.d) b = { d, p: [lerp(L[0][0], L[1][0], t), lerp(L[0][1], L[1][1], t)] }; } return b ? [{ p: b.p, z: f.z, soort: f.soort, vast: 'buur' }] : []; } return []; };
      P = [...eind(R.van, P[0]), ...P, ...eind(R.tot, P[P.length - 1])]; // onder een lage dakrand loopt de omheining het laatste stuk lager door, in één duidelijke trede bij een staak
      for (const [k, naam] of [[0, R.van], [P.length - 1, R.tot]]) if (naam === 'huis') { const q = P[k].p; if (P.some(f => af(f.p, q) < 1.3 && vrijeHoogte(...f.p) - hoogte(...f.p) < HEK.riet.h + .05)) for (const f of P) if (af(f.p, q) < 1.35) f.soort = 'vlecht'; }
      e.hek.push({ punten: P, van: R.van, tot: R.tot }); }
    bouwHek(e); for (const q of e.stukken) if (q.t === 'paneel') lijnen.push([q.a, q.b, e.id]);
  }
  for (const e of erven) bedden(e, plan, { hoogte, dicht: dichtS, lijnen, uit: e.stukken });
  // de dorpsboom: schaduw en vergaderplaats op de meent, pas als het dorp een gehucht is
  if (plan.fase === 3) { const m = plan.pad.reduce((b, p, i) => { const d = Math.hypot(p[0] - plan.midden[0], p[1] - plan.midden[1]); return d < b.d ? { d, i } : b; }, { d: 1e9, i: 0 }).i, k = Math.max(1, m - 5), p = plan.pad[k], q = plan.pad[k - 1], t = [p[0] - q[0], p[1] - q[1]], l = Math.hypot(...t) || 1, x = p[0] - t[1] / l * 1.6, z = p[1] + t[0] / l * 1.6; if (dicht(x, z).d > 2.4) plan.boom = { x, z }; }
  // de put op de meent: kuip van veldsteen met een putgalg
  { const [x, z] = plan.midden, y = hoogte(x, z), los = plan.los = [], n = 10; plan.put = { x, z };
    for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI, A = [x + Math.cos(a) * .78, z + Math.sin(a) * .78], B = [x + Math.cos(b) * .78, z + Math.sin(b) * .78], l = af(A, B); los.push({ t: 'paneel', rol: 'sokkel', fase: 1, orde: 0, a: A, b: B, d: .34, onder: [[0, hoogte(...A) - .3], [l, hoogte(...B) - .3]], boven: [[0, y + .62], [l, y + .62]], gaten: [] }); }
    const pk = plan.pad.reduce((b, p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); return d < b.d && i + 1 < plan.pad.length ? { d, i } : b; }, { d: 1e9, i: 0 }).i, t = [plan.pad[pk + 1][0] - plan.pad[pk][0], plan.pad[pk + 1][1] - plan.pad[pk][1]], q = [x + t[0] * 2.1, z + t[1] * 2.1], yq = hoogte(...q);
    los.push({ t: 'balk', rol: 'stijl', fase: 2, orde: 0, a: [q[0], yq - .4, q[1]], b: [q[0], yq + 2.7, q[1]], w: .18, h: .18 }, { t: 'balk', rol: 'galg', fase: 3, orde: 0, a: [x, y + 3.55, z], b: [q[0] + t[0] * 1.6, yq + 1.95, q[1] + t[1] * 1.6], w: .11, h: .11 }, { t: 'balk', rol: 'touw', fase: 3, orde: 0, a: [x, y + 3.52, z], b: [x, y + 1.0, z], w: .025, h: .025 }, { t: 'balk', rol: 'emmer', fase: 3, orde: 0, a: [x, y + .72, z], b: [x, y + 1.02, z], w: .26, h: .26 });
    if (plan.boom) { const { x, z } = plan.boom, y = hoogte(x, z), tak = (a, b, w) => los.push({ t: 'balk', rol: 'stam', fase: 0, orde: 0, a, b, w, h: w }), T = [x + .15, y + 1.9, z - .1], zb = rng(plan.zaad * 5 + 3); tak([x, y - .3, z], T, .42); for (let k = 0; k < 6; k++) { const a = k * 1.047 + zb() * .6, d = .95 + zb() * .5, C = [T[0] + Math.cos(a) * d, T[1] + 1 + zb() * .6, T[2] + Math.sin(a) * d]; tak([T[0], T[1] - .1, T[2]], C, .13); for (let q = 0; q < 3; q++) { const b = a + (q - 1) * .75, w = d + (q === 1 ? .75 : .15) + zb() * .3; los.push({ t: 'kruin', rol: 'blad', fase: 0, orde: 0, c: [T[0] + Math.cos(b) * w, C[1] + (zb() - .25) * .9, T[2] + Math.sin(b) * w], r: .62 + zb() * .34 }); } } for (let k = 0; k < 5; k++) { const a = k * 1.257, w = k ? .7 : 0; los.push({ t: 'kruin', rol: 'blad', fase: 0, orde: 0, c: [T[0] + Math.cos(a) * w, T[1] + 1.9 + zb() * .6, T[2] + Math.sin(a) * w], r: .8 + zb() * .3 }); } }
  }
  return plan;
}
// moestuin: enkele verhoogde bedden naast elkaar, aan de kant van het erf die het verst van de deuren ligt
function bedden(e, plan, { hoogte, dicht, lijnen, uit }) {
  const leeft = plan.jaar - e.jaar; if (leeft < 2 || !e.hoofd) return; const nb = Math.min(4, 2 + (leeft >> 1)), hoek = e.as, c = Math.cos(hoek), s = Math.sin(hoek), len = 3.2, br = nb * 1.15 - .3; let best = null;
  const mx = e.pts.reduce((q, p) => q + p[0], 0) / e.pts.length, mz = e.pts.reduce((q, p) => q + p[1], 0) / e.pts.length, dr = [...plan.gebouwen, ...(plan.later || [])].filter(g => g.erf === e.id).map(g => voorDeur(g, 1.4)); if (e.poort) dr.push(e.poort);
  for (const dw of [0, 1]) for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) { const x = mx + i * .6, z = mz + j * .6, ux = dw ? -s : c, uz = dw ? c : s; let ok = true, dm = 9;
    for (const a of [-.5, 0, .5]) for (const b of [-.5, 0, .5]) { const px = x + ux * a * len - uz * b * br, pz = z + uz * a * len + ux * b * br; if (!inVeelhoek(e.pts, px, pz)) { ok = false; break; } const q = dicht(px, pz).d; if (q < 1.15) { ok = false; break; } for (const L of lijnen) { const d = totLijn(px, pz, L[0], L[1])[0]; if (d < .45) ok = false; dm = Math.min(dm, d); } }
    if (!ok) continue; const dd = Math.min(...dr.map(p => Math.hypot(p[0] - x, p[1] - z))); if (dd < 2.6) continue; const sc = -dm * 1.5 + Math.min(dd, 6) * .3; if (!best || sc > best.sc) best = { sc, x, z, ux, uz }; }
  if (!best) return; e.tuin = best; for (let k = 0; k < nb; k++) { const o = (k - (nb - 1) / 2) * 1.15, x = best.x - best.uz * o, z = best.z + best.ux * o, a = [x - best.ux * len / 2, z - best.uz * len / 2], b = [x + best.ux * len / 2, z + best.uz * len / 2], rij = []; for (let q = 0; q <= 6; q++) { const f = q / 6, w = [-.42, -.2, 0, .2, .42], kop = Math.min(1, Math.min(f, 1 - f) * 5), H = [0, .1, .15, .1, 0]; rij.push(w.map((d0, i) => { const d = d0 * (.72 + .28 * kop) * (1 + .1 * Math.sin(q * 2.3 + k * 1.7 + i)), px = lerp(a[0], b[0], f) - best.uz * d, pz = lerp(a[1], b[1], f) + best.ux * d; return [px, hoogte(px, pz) - .035 + H[i] * kop * 1.2, pz]; })); }
    for (let q = 0; q < 7; q++) { if ((q * 7 + k * 5 + e.id) % 9 === 0) continue; const f = (q + .8) / 7.6, px = lerp(a[0], b[0], f), pz = lerp(a[1], b[1], f), rr = .15 + .07 * Math.abs(Math.sin(q * 3.1 + k * 2 + e.id)); uit.push({ t: 'kruin', rol: 'blad', klein: 1, fase: 5, orde: 0, c: [px, hoogte(px, pz) + .05 + rr * .55, pz], r: rr, erf: e.id }); }
    uit.push({ t: 'bult', rol: 'bed', fase: 5, orde: 0, rij, erf: e.id }); }
}

/* ---------- betreden grond: lijnen met breedte, voor het masker op het land (nederzetting-beeld.js) ---------- */
export function looplijnen(plan) { const uit = []; for (let i = 0; i + 1 < plan.pad.length; i++) uit.push({ a: plan.pad[i], b: plan.pad[i + 1], r: plan.pad[i][2], w: 1 });
  for (const e of plan.erven) { const gs = plan.gebouwen.filter(g => g.erf === e.id), h = gs.find(g => g.id === e.hoofd); if (!h) continue; const vd = voorDeur(h, .8); const pad = (a, b, r, w) => uit.push({ a, b, r, w });
    if (e.poort) { let bs = 0, bd = 1e9; plan.pad.forEach((p, i) => { const d = Math.hypot(p[0] - e.poort[0], p[1] - e.poort[1]); if (d < bd) { bd = d; bs = i; } }); pad(plan.pad[bs], e.poort, .8, .9); pad(e.poort, voorDeur(h, 2.4), .8, .85); pad(voorDeur(h, 2.4), vd, .8, .9); }
    for (const g of gs) if (g !== h) { pad(voorDeur(h, 2.4), voorDeur(g, 1.6), .55, .7); pad(voorDeur(g, 1.6), voorDeur(g, .2), .6, .75); } pad(voorDeur(h, 2.6), voorDeur(h, 4), 2.3, .6); }
  if (plan.put) uit.push({ a: [plan.put.x, plan.put.z], b: [plan.put.x + .1, plan.put.z], r: 2.6, w: .9 }); return uit; }
