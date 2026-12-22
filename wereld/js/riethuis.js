/* Kasteelbouwer – de rieten woning met een dak in één richting (Thomas 22 dec: "rieten daken hellend in 1 richting", "schoorstenen van steen in het begin").
   Zuivere data, geen three.js. Zelfde onderdelen als nederzetting.js (balk, paneel, voet, dak, vlak).
   Assen: u langs het huis en langs de hoogtelijn, v dwars. v0 = dalkant, v1 = bergkant.
   vorm 'rug'   : hoge kant tegen de berg. Een stenen rugmuur keert de grond, draagt het dak en bevat haard en schoorsteen; het riet loopt met de helling mee
                  naar het dal en water loopt van het huis weg. Voorgevel onder een galerij (loggia) of laag, met de deur in de kopgevel (portaal).
   vorm 'front' : hoge kant naar het dal, lage kant naar de berg. Alleen om te vergelijken: het dakwater loopt naar de bergkant. */
const lerp = (a, b, t) => a + (b - a) * t, klem = (v, a, b) => Math.max(a, Math.min(b, v));
export const RIET = .4;
export const VORM = {
  A: { vorm: 'front', L: 7.4, B: 3.0, laag: 1.15, helling: 35, loggia: 1.4 },
  B: { vorm: 'rug', L: 7.6, B: 2.8, laag: 1.72, helling: 38, loggia: 1.3, opslag: 1 },
  C: { vorm: 'rug', L: 5.2, B: 3.2, laag: 1.0, helling: 41, loggia: 0, portaal: 1.7 },
  S: { vorm: 'rug', L: 4.2, B: 2.0, laag: 1.75, helling: 38, open: 1 },     // stal of schuurtje tegen de keermuur
  T: { vorm: 'front', L: 4.2, B: 2.1, laag: 1.05, helling: 38, open: 1 },   // vrijstaande stal: open voorkant naar het erf, lage rug naar de wind
};
// van een voet uit het sokkelplan (buitenmaten L × B, v1 tegen de keermuur) naar de maten van het skelet
export function matenVan(voet) {
  const a = voet.aanbouw || {}, soort = voet.soort, basis = soort === 'hut' ? VORM.C : soort === 'huis' ? VORM.B : voet.tegenMuur === false ? VORM.T : VORM.S, m = { ...basis, L: voet.L - .6, B: voet.B - .62 };
  if (soort === 'hut' || soort === 'huis') { m.portaal = a.travee ? 1.7 : 0; m.loggia = a.loggia ? 1.2 : 0; m.opslag = a.opslag && a.loggia ? 1 : 0; m.laag = m.loggia ? 1.72 : soort === 'huis' ? (voet.B < 3.5 ? 1.35 : 1.05) : 1.0; if (soort === 'huis' && !m.loggia) m.hap = 1; m.helling = soort === 'hut' && !m.loggia ? 41 : 38; }
  if (voet.zaad != null) { const k = n => Math.abs(Math.sin(voet.zaad * 12.9898 + n * 4.1414) * 43758.5453) % 1; m.helling += (k(1) - .5) * 3; m.laag += (k(2) - .3) * .16; }   // elk huis net iets anders
  if (voet.vakken && soort !== 'bij') m.vakken = voet.vakken; if (voet.schouw) m.schouwU = voet.schouw.u; if (voet.deur?.zijde === 'v0') m.deurU = voet.deur.plaats;
  m.vakken ||= Math.max(2, Math.round(m.L / 1.75)); return m;
}
// de deur van een hut staat in de kopgevel, zo ver naar de rugmuur dat ze onder het riet past (afstand langs v vanaf het midden van de voet)
export function kopDeur(voet) { const m = matenVan(voet), tp = Math.tan(m.helling * Math.PI / 180); return -m.B / 2 + klem((2.12 - m.laag - .16) / tp + .48, .6, m.B - .9); }
const uitvoer = (g, u, v) => { const c = Math.cos(g.hoek), s = Math.sin(g.hoek); return [g.x + u * c - v * s, g.z + u * s + v * c]; };

/* het dak als hoogteveld boven de vloer: onder = bovenkant sporen, boven = buitenhuid. Lagen riet geven om de 1,1 m een schaduwlijn. */
export function dakVan(g) {
  const { L, B, laag, helling, loggia = 0, portaal = 0, vorm } = g.m, tp = Math.tan(helling * Math.PI / 180), rug = vorm === 'rug', dik = RIET / Math.cos(helling * Math.PI / 180);
  const vL = rug ? -B / 2 - loggia : B / 2, vH = rug ? B / 2 : -B / 2 - loggia, haard = !g.m.open && !g.m.zonderHaard, kop = g.m.kop ?? (g.m.open ? .2 : .5), aan = g.m.aan, u0 = aan === 'u0' ? -L / 2 - .1 : -L / 2 + (g.ruine ? .27 : -kop), u1 = aan === 'u1' ? L / 2 + .1 : L / 2 + (portaal ? portaal + .25 : kop), vrij = u => Math.min(aan === 'u0' ? 9 : u - u0, aan === 'u1' ? 9 : u1 - u);   // aan = de kop die tegen een hogere stenen muur sluit: daar geen oversteek
  const v0 = rug ? vL - .5 : vH - .55, v1 = rug ? B / 2 + .22 : vL + .4, op = v => rug ? v - vL : vL - v, onder = (u, v) => laag + .16 + op(v) * tp;
  // doorgetrokken dakdeel over de opslag: één travee aan u0 loopt verder naar beneden, tot ongeveer 1 m boven de vloer
  const rand0 = rug ? v0 : v1, len = v1 - v0, n = Math.round(len / 1.05), st = len / n, lagen = []; for (let k = 1; k < n; k++) lagen.push(rug ? v0 + k * st : v1 - k * st);
  const boven = (u, v) => { const q = Math.abs(v - rand0) / st, f = q - Math.floor(Math.min(q, n - 1e-6)), k = klem(1 - vrij(u) / .4, 0, 1); return onder(u, v) + dik + .09 * (1 - f) - .12 * k * k; };
  const rand = u => { const R = .3, k = klem(R - vrij(u), 0, R), i = R - Math.sqrt(Math.max(0, R * R - k * k)); return rug ? [v0 + i, v1] : [v0, v1 - i]; };
  const op_ = rug && g.m.opslag ? (laag - 1) / tp + .1 : 0, uE = -L / 2 + L / (g.m.vakken || Math.max(2, Math.round(L / 1.75))) + .35, ext = op_ ? { u0, u1: uE, v0: v0 - op_, v1: v0 + .3, onder, rug, lagen: [], nokV: v0 + .1, nokU0: u0, nokU1: u1, op: op_, boven: (u, v) => { const e = Math.min(u - u0, uE - u), k = klem(1 - e / .4, 0, 1); return onder(u, v) + dik + .09 * klem(1 - (v - v0 + op_) / 1.05, 0, 1) - .12 * k * k; }, rand: u => { const R = .3, k = klem(Math.max(R - (u - u0), R - (uE - u)), 0, R); return [v0 - op_ + R - Math.sqrt(Math.max(0, R * R - k * k)), v0 + .3]; } } : null;
  // hap in de dakrand: boven de deur eindigt het riet hoger, zodat je rechtop binnengaat terwijl de rest van het dak laag blijft
  const nB = g.m.vakken || Math.max(2, Math.round(L / 1.75)), sB = L / nB; let hap = null; if (rug && g.m.hap) { const k = klem(Math.floor(((g.m.deurU ?? 0) + L / 2) / sB), 0, nB - 1); hap = { k, a: -L / 2 + k * sB, b: -L / 2 + (k + 1) * sB, v: vL + (2.1 - laag - .16) / tp }; }
  // het pakket in stukken: aan weerszijden van de hap, en waar een deel later vernieuwd is
  const uit = D => { const zn = [D.u0, ...(hap ? [hap.a + .12, hap.b - .12] : []), ...(g.m.nieuwRiet != null && !hap ? [-L / 2 + g.m.nieuwRiet * sB] : []), D.u1].sort((a, b) => a - b); return zn.slice(1).map((b, i) => { const a = zn[i], mid = (a + b) / 2, in_ = hap && mid > hap.a && mid < hap.b, w0 = in_ ? hap.v : D.v0; return { ...D, ext: null, u0: a, u1: b, v0: w0, lagen: D.lagen.filter(v => v > w0 + .15), naad: [(i > 0 && !in_) || (i === 0 && aan === 'u0'), (i < zn.length - 2 && !in_) || (i === zn.length - 2 && aan === 'u1')], hap: in_, rand: in_ ? () => [w0, D.v1] : D.rand, nr: i }; }); };
  return { hap, stukken: uit, ext, haard, u0, u1, v0, v1, onder, boven, rand, tp, lagen, rug, vL, vH, nokV: rug ? B / 2 - .5 : -B / 2 - loggia, nokU0: u0, nokU1: u1 };
}

/* hoogte(x, z) = de vlakke bouwplaats; berg = hoogte van de grond achter de rugmuur boven de vloer; omzet 0 hout (rugmuur en haard al steen), .5 weerkant erbij, 1 alle muren steen;
   ruine = de rugmuur is een oude muur: { links, rechts } = hoeveel meter hij voorbij het huis doorloopt */
export function rietHuis(g, { peil }) {
  const { L, B, laag, loggia = 0, portaal = 0 } = g.m, D = dakVan(g), Y = g.vloer, uit = [], rug = D.rug, omzet = g.omzet || 0, SOK = .3, OP = .5, yS = Y + OP;
  const P = (u, v, y) => { const [x, z] = uitvoer(g, u, v); return [x, Y + y, z]; }, XZ = (u, v) => uitvoer(g, u, v), on = (u, v) => D.onder(u, v);
  const balk = (rol, fase, orde, a, b, w, h = w, x = {}) => uit.push({ t: 'balk', rol, fase, orde, a: P(...a), b: P(...b), w, h, ...x });
  const paneel = (rol, fase, orde, a, b, d, onder, boven, x = {}) => uit.push({ t: 'paneel', rol, fase, orde, a: XZ(...a), b: XZ(...b), d, onder: onder.map(([t, y]) => [t, Y + y]), boven: boven.map(([t, y]) => [t, Y + y]), gaten: [], ...x });
  const lang = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const vak = g.m.vakken || Math.max(2, Math.round(L / 1.75)), st = L / vak, us = Array.from({ length: vak + 1 }, (_, k) => -L / 2 + k * st), uP = L / 2 + portaal, usP = portaal ? [...us, uP] : us;
  // --- voet ---
  const o = { u0: -L / 2 - SOK, u1: L / 2 + SOK + portaal, v0: -B / 2 - loggia - SOK, v1: B / 2 + .3 };
  uit.push({ t: 'voet', rol: 'sokkel', fase: 1, orde: .3, g, o, top: Y, r: .3, onder: () => peil - .3 });
  const X = D.ext, vX = X ? D.vL - X.op + .02 : 0, uX = -L / 2 + st; if (X) uit.push({ t: 'voet', rol: 'sokkel', fase: 1, orde: .3, g, o: { u0: o.u0, u1: uX + SOK, v0: vX - SOK, v1: o.v0 + .6 }, top: Y - .003, r: .3, onder: () => peil - .3 });
  // --- rugmuur: steen van in het begin, met haard en schoorsteen ---
  const dR = .6, vR = rug ? B / 2 + .02 : null, uH = g.m.schouwU ?? -L / 2 + st * .5 + (vak > 3 ? st : 0), rnd = k => Math.abs(Math.sin(k * 12.9898 + g.zaad * 78.233) * 43758.5453) % 1;
  const schacht = (u, v, y0, y1) => { balk('schouw', 1, .92, [u, v, y0], [u, v, y1], .95, .78, { dwars: undefined }); for (const k of [-.33, .33]) balk('schouwsteen', 1, .95, [u + k, v - .3, y1 + .11], [u + k, v + .3, y1 + .11], .2, .24); balk('deksteen', 1, .96, [u - .56, v, y1 + .28], [u + .56, v, y1 + .28], .92, .1); balk('schouwsteen', 1, .97, [u - .16, v + .05, y1 + .4], [u + .14, v + .05, y1 + .4], .28, .15); };   // gedrongen: 25 cm steen rondom het kanaal, één dekplaat
  const AAN = g.m.aan; if (rug) { const top = on(0, B / 2 - .26) - .1, a = -L / 2 - (AAN === 'u0' ? .1 : .3), b = L / 2 + (AAN === 'u1' ? .1 : .3) + (portaal ? portaal : 0), lijn = [];
    const R = g.ruine?.staat ? null : g.ruine, l0 = R ? R.links : 0, l1 = R ? R.rechts : 0; if (l0) { const n = Math.ceil(l0 / .45); for (let k = 0; k <= n; k++) { const f = k / n; lijn.push([l0 * f, Math.max(.35, lerp(1.2, top + 1.5, Math.pow(f, .7)) + (k && k < n ? (rnd(k) - .5) * .7 : 0))]); if (k < n) lijn.push([l0 * (f + .82 / n), lijn[lijn.length - 1][1] - .04]); } }
    if (R) lijn.push([l0 + .02, top + 1.5], [l0 + .6, top + 1.35], [l0 + .62, top]); else lijn.push([l0 + .01, top]); lijn.push( [l0 + b - a - .02, top]); if (l1) { const n = Math.ceil(l1 / .5); for (let k = 0; k <= n; k++) { const f = k / n, y = Math.max(.3, lerp(top + .9, 1.0, Math.pow(f, .8)) + (rnd(k + 9) - .5) * .7); lijn.push([l0 + b - a + .02 + l1 * f, y], [l0 + b - a + .02 + l1 * Math.min(1, f + .8 / n), y - .05]); } }
    lijn.sort((p, q) => p[0] - q[0]); paneel(R ? 'ruine' : 'rugmuur', 1, .8, [a - l0, vR], [b + l1, vR], dR, [[0, peil - Y - .3], [b - a + l0 + l1, peil - Y - .3]], lijn, { gevel: 'v1' });
    paneel('rugmuur', 1, .85, [a + .05, vR + .13], [b - .05, vR + .13], .34, [[0, top - .02], [b - a - .1, top - .02]], [[0, on(0, vR + .13) - .02], [b - a - .1, on(0, vR + .13) - .02]], { gevel: 'v1' });
    // het riet ligt over de muurkop heen: geen naad waar water in kan. Een dikke streng en platte stenen houden de bovenrand vast.
    const n = Math.max(4, Math.round((D.u1 - D.u0) / .7)), vN = D.v1 - .2, yN = u => Y + D.boven(u, vN) - .07 * Math.sin(Math.PI * (u - D.u0) / (D.u1 - D.u0)); for (const [p, q] of D.haard ? [[D.u0 + .06, uH - .56], [uH + .56, D.u1 - .06]] : [[D.u0 + .06, D.u1 - .06]]) { const m = Math.max(2, Math.round((q - p) / .6)); if (q - p < .5) continue; uit.push({ t: 'rol', rol: 'nokrol', fase: 4, orde: .95, g, as: Array.from({ length: m + 1 }, (_, k) => { const u = lerp(p, q, k / m); return [u, vN, yN(u) + .02]; }), r: .19 });
      for (let k = 1; k < m; k++) { const u = lerp(p, q, k / m), y = yN(u) - Y; balk('nokstok', 4, .98, [u, vN + .14, y + .1], [u, vN - .02, y + .24], .05, .05); balk('nokstok', 4, .98, [u, vN - .02, y + .24], [u, vN - .5, y - .5 * D.tp + .08], .05, .05); } }
    // leistenen kraag waar het riet tegen de schacht komt
    if (D.haard) balk('deksteen', 4, .99, [Math.max(uH - .62, D.u0 + .08), vR - .42, D.boven(0, vR - .42) + .03], [uH + .62, vR - .42, D.boven(0, vR - .42) + .03], .36, .06);
    // de oude hoek (staat hij er al in het sokkelplan, dan tekent dat hem): een brok kopmuur loopt mee naar voren en brokkelt af; het nieuwe huis leunt erin
    if (R && !R.staat) { const va = -B / 2 - loggia - .9, l = vR - va, T = [[0, .5]], n = Math.ceil(l / .7); for (let k = 0; k < n; k++) { const v = va + (k + .5) * l / n, y = Math.max(.6, Math.min(top + 1.5, D.boven(0, Math.max(v, D.v0)) + .35 + (rnd(k + 20) - .35) * .8) * klem((k + 1.2) / 3.2, .25, 1)); T.push([(k + .1 + .25 * rnd(k + 60)) * l / n, y]); if (rnd(k + 80) > .55) T.push([(k + .8) * l / n, y + .05], [(k + .84) * l / n, y + .38]); } paneel('ruine', 1, .8, [-L / 2, va], [-L / 2, vR], .56, [[0, peil - Y - .3], [l, peil - Y - .3]], T, { gevel: 'u0' }); }
    if (D.haard) schacht(uH, vR + .12, top - .3, D.boven(0, D.v1 - .3) + .85); if (D.haard) balk('haard', 1, .98, [uH - .75, vR - .6, .2], [uH + .75, vR - .6, .2], .75, .42); }
  else if (D.haard) { const u = -L / 2, va = D.vH - .3, vb = B / 2 + .3, l = vb - va, top = v => D.boven(0, v) + .12;   // vorm front: haardmuur in de kop
    paneel('rugmuur', 1, .8, [u, va], [u, vb], .56, [[0, peil - Y - .3], [l, peil - Y - .3]], [[0, top(va)], [l, top(vb)]], { gevel: 'u0' }); schacht(u, D.vH + .7, top(D.vH + .7) - .3, top(D.vH) + .6); }
  // --- geul achter de rugmuur: vangt het water van het hogere terras en voert het zijdelings om het huis (coördinator 22 dec). Het sokkelplan verlaagt daar het maaiveld 15 cm over 0,5 m. ---
  if (rug && g.berg > 1) { const y = g.berg, a = -L / 2 - .3, b = L / 2 + portaal + .3, w0 = vR + dR / 2, n = Math.round((b - a) / .55); for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n) - .02; balk('goot', 1, .99, [p, w0 + .24, y - .16], [q, w0 + .24, y - .16], .48, .08); balk('goot', 1, .99, [p, w0 + .56, y - .02 + .03 * rnd(k + 5)], [q, w0 + .56, y - .02 + .03 * rnd(k + 5)], .2, .24); } }
  // --- skelet ---
  const S = .19, stijl = (u, v, y0, y1, orde, w = S, x = {}) => balk('stijl', 2, orde, [u, v, y0], [u, v, y1], w, w, x), steen = k => k !== 'opslag' && omzet >= 1 || (omzet >= .5 && k === 'u0'), plaat = (v, orde, x = {}) => balk('wandplaat', 2, orde, [D.u0 + (rug || !D.haard ? .12 : .4), v, on(0, v) - .16 - .08], [D.u1 - .12, v, on(0, v) - .16 - .08], .17, .17, x);
  const wV = -B / 2, lijnen = rug ? (loggia ? [D.vL, wV] : [wV]) : loggia ? [D.vH, wV, B / 2] : [wV, B / 2];
  const HP = D.hap; for (const v of lijnen) { if (HP && v === wV) for (const [a, b] of [[D.u0 + .12, HP.a + .1], [HP.b - .1, D.u1 - .12]]) balk('wandplaat', 2, .6, [a, v, on(0, v) - .24], [b, v, on(0, v) - .24], .17, .17); else plaat(v, .6); const vrij = v !== wV && v !== B / 2; for (const u of usP) { if (!rug && D.haard && u < -L / 2 + .1) continue; if (!vrij && u <= L / 2 + .01 && steen('v0')) continue; const los = vrij || u > L / 2 + .1; if (los && peil < Y - .01) balk('plaatsteen', 1, .9, [u - .18, v, .035], [u + .18, v, .035], .36, .12); stijl(u, v, los ? .08 : OP, on(u, v) - .3, .3, los ? .2 : S);
      if (vrij && rug) for (const k of u < -L / 2 + .1 ? [1] : u > L / 2 - .1 ? [-1] : []) { const uu = u + k * .5; if (uu > D.u0 + .2 && uu < D.u1 - .2) balk('schoor', 2, .7, [u + k * .06, v, on(u, v) - .82], [uu, v, on(u, v) - .32], .09, .09); } } }
  if (portaal && rug) stijl(uP, .35, .08, on(0, .35) - .1, .4, .17), balk('plaatsteen', 1, .9, [uP - .18, .35, .035], [uP + .18, .35, .035], .36, .12);
  // zolderbalken op 2,1 m waar het dak hoog genoeg is; ze binden de voorwand aan de rugmuur
  const hZ = 2.15; if (rug) { const vz = Math.max(wV, D.vL + (hZ - laag + .1) / D.tp); for (const u of usP) balk('zolderbalk', 3, .1, [u, vz, hZ], [u, vR - .2, hZ], .13, .16); } else if (g.m.open) for (const u of us) balk('zolderbalk', 3, .1, [u, D.vH - .1, 1.95], [u, B / 2 - (1.95 - laag) / D.tp, 1.95], .13, .15); else for (const u of us.slice(1)) balk('zolderbalk', 3, .1, [u, D.vH - .28, hZ], [u, B / 2 - (hZ - laag) / D.tp, hZ], .14, .17);
  if (!rug && D.haard) balk('regel', 2, .8, [-L / 2 + .2, D.vH, hZ + .15], [L / 2 + .1, D.vH, hZ + .15], .17, .15);
  // --- kap ---
  const ks = Math.round((D.u1 - D.u0 - .4) / .62); for (let k = 0; k <= ks; k++) { const u = lerp(D.u0 + .2, D.u1 - .2, k / ks); if (!rug && D.haard && Math.abs(u + L / 2) < .3) continue; const z0 = (HP && u > HP.a - .02 && u < HP.b + .02 ? HP.v : D.v0) + .16; balk('spoor', 3, .3 + .4 * k / ks, [u, z0, on(u, z0) - .085], [u, D.v1 + (rug ? -.5 : -.14), on(u, D.v1 + (rug ? -.5 : -.14)) - .085], .11, .13, { rond: 1 }); }
  const kl = Math.round((D.v1 - D.v0 - .4) / .45); for (let k = 0; k <= kl; k++) { const v = lerp(D.v0 + .2, D.v1 - .2, k / kl); for (const [a, b] of HP && v < HP.v + .1 ? [[D.u0 + .16, HP.a], [HP.b, D.u1 - .16]].filter(([p, q]) => q - p > .5) : [[D.u0 + .16, D.u1 - .16]]) balk('lat', 3, .9, [a, v, on(0, v) - .012], [b, v, on(0, v) - .012], .045, .03, { dek: 1 }); }
  for (const q of D.stukken(D)) uit.push({ t: 'dak', rol: 'riet', fase: 4, orde: 1, g, dak: q, nieuw: g.m.nieuwRiet != null && q.nr === (g.m.nieuwRiet < 2 ? 0 : 1) });
  if (X) { uit.push({ t: 'dak', rol: 'riet', fase: 4, orde: 1, g, dak: X }); for (let k = 0; k < 4; k++) { const u = lerp(D.u0 + .2, X.u1 - .2, k / 3); balk('spoor', 3, .4, [u, X.v0 + .16, on(u, X.v0 + .16) - .085], [u, D.v0 + .3, on(u, D.v0 + .3) - .085], .11, .13); }
    balk('wandplaat', 2, .6, [D.u0 + .12, vX, on(0, vX) - .24], [X.u1 - .12, vX, on(0, vX) - .24], .17, .17); for (const u of [-L / 2, uX]) stijl(u, vX, .08, on(0, vX) - .3, .3); }
  if (!rug) balk('nokrol', 4, .95, [D.u0 + .1, D.v0 + .22, D.boven(0, D.v0 + .22)], [D.u1 - .1, D.v0 + .22, D.boven(0, D.v0 + .22)], .3, .26);
  // --- wanden: leem op vlechtwerk tussen de stijlen, of steen na de ombouw ---
  const gat = (t, b, y0, y1, x = {}) => ({ t0: t - b / 2, t1: t + b / 2, y0: Y + y0, y1: Y + y1, ...x });
  const wand = (k, a, b, { y0 = OP, top, gaten = [], uitw }) => { const s = steen(k), l = lang(a, b);
    // een opening onder het schuine riet zakt tot ze past; blijft er te weinig over, dan vervalt ze
    if (top == null) gaten = gaten.map(q => { const h = Math.min(...[q.t0, q.t1].map(t => on(0, lerp(a[1], b[1], t / l)))) - (s ? .2 : .14), y1 = Math.min(q.y1, Y + h); return q.deur ? { ...q, y1 } : { ...q, y1, y0: Math.max(q.y0 - (q.y1 - y1), Y + y0 + .1) }; }).filter(q => q.y1 - q.y0 > .3 && q.t0 > .08 && q.t1 < l - .08);
    const n = Math.max(2, Math.ceil(l / .25)), T = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, v = lerp(a[1], b[1], t); return [t * l, top ?? on(0, v) - .01]; });
    paneel('sokkel', 1, .7, a, b, .46, [[0, -.05], [l, -.05]], [[0, y0], [l, y0]], { gaten: gaten.filter(q => q.deur).map(q => ({ ...q, y0: Y - .05, y1: Y + y0 + .01 })), gevel: 'plint' });
    paneel(s ? 'muur' : 'wand', 5, .3, a, b, s ? .5 : .11, [[0, y0], [l, y0]], T, { gaten: gaten.map(q => q.deur ? { ...q, y0: Y + y0 } : q), gevel: k });
    const Q = (t, y, e = 0) => [lerp(a[0], b[0], t / l) + uitw[0] * e, lerp(a[1], b[1], t / l) + uitw[1] * e, y - Y];
    for (const q of gaten) { const kz = .09, dk = s ? .54 : .2; balk('kozijn', 5, .7, Q(q.t0 - (s ? .12 : .04), q.y1 - kz / 2), Q(q.t1 + (s ? .12 : .04), q.y1 - kz / 2), dk, s ? .13 : kz); for (const t of [q.t0 + kz / 2, q.t1 - kz / 2]) balk('kozijn', 5, .7, Q(t, q.deur ? Y : q.y0), Q(t, q.y1 - kz), kz, kz); if (!q.deur) balk('kozijn', 5, .7, Q(q.t0, q.y0 + kz / 2), Q(q.t1, q.y0 + kz / 2), dk, kz);
      const e = s ? .26 : .1; if (q.luik) { const h = (q.y1 - q.y0) * .85, pt = (t, y, e2) => P(...Q(t, y, e2)); uit.push({ t: 'vlak', rol: 'luik', fase: 5, orde: .85, d: .045, p: [pt(q.t0, q.y1, e), pt(q.t1, q.y1, e), pt(q.t1, q.y1 - h * .42, e + h * .74), pt(q.t0, q.y1 - h * .42, e + h * .74)] }); }
      if (q.deur) { const h0 = [lerp(a[0], b[0], (q.t0 + .1) / l) - uitw[0] * .1, lerp(a[1], b[1], (q.t0 + .1) / l) - uitw[1] * .1], h1 = [h0[0] - uitw[0] * .16 + (b[0] - a[0]) / l * (q.t1 - q.t0 - .22), h0[1] - uitw[1] * .16 + (b[1] - a[1]) / l * (q.t1 - q.t0 - .22)]; balk('plaatsteen', 5, .75, Q(q.t0 - .12, Y - .1, .42), Q(q.t1 + .12, Y - .1, .42), .5, .36); paneel('deur', 5, .8, h0, h1, .05, [[0, .02], [lang(h0, h1), .02]], [[0, q.y1 - Y - .1], [lang(h0, h1), q.y1 - Y - .1]]); } } };
  const kopIngang = !loggia && g.m.deurU == null && !g.m.zonderDeur; const mid = k => (k + .5) * st, kD0 = g.m.deurU != null ? klem(Math.floor((g.m.deurU + L / 2) / st), 0, vak - 1) : vak > 3 ? (g.m.opslag ? 2 : 1) : 0, kD = g.m.opslag && kD0 === 0 ? 1 : kD0, tV = g.m.deurU != null && kD === kD0 ? klem(g.m.deurU + L / 2, .62, L - .62) : mid(kD);
  const deur = (t, h = 1.95) => gat(t, .95, 0, h, { deur: 1 }), raam = (t, y1 = 1.75, b = .62, h = .75) => gat(t, b, y1 - h, y1, { luik: 1 });
  if (g.m.open) {   // stal of schuur: voorkant open, tussenschot, brandhout onder dak; koppen van vlechtwerk
    const e1 = rug ? B / 2 - .25 : B / 2; for (const u of [-L / 2, L / 2]) wand(u < 0 ? 'u0' : 'u1', [u, wV], [u, e1], { uitw: [Math.sign(u), 0] }); if (!rug) wand('v1', [-L / 2, B / 2], [L / 2, B / 2], { uitw: [0, 1] });
    const r0 = -L / 2 + .45, n = Math.floor((st - .5) / .17); for (let q = 0; q < 4; q++) for (let k = 0; k < n; k++) balk('brandhout', 6, 0, [r0 + (k + (q % 2) * .4) * .17, e1 - 1.05 + .06 * rnd(k + q * 7), .075 + q * .145], [r0 + (k + (q % 2) * .4) * .17, e1 - .28 - .05 * rnd(k * 3 + q), .075 + q * .145], .15, .15);
    for (const y of [.45, .95]) balk('hek', 6, 0, [-L / 2 + st, wV, y], [L / 2, wV, y], .08, .08);
  } else if (rug) {
    const g0 = [], hoogV = lerp(wV, B / 2, .66) - wV, Lg = B - .3, tD = klem((2.12 - on(0, wV)) / D.tp + .48, .6, Lg - .6);   // de deur in de kop staat zo ver naar achter dat ze onder het riet past
    if (HP) for (let k = 0; k < vak; k++) { if (k !== HP.k) g0.push(gat(mid(k), .6, OP + .08, laag - .02)); }
    else if (!kopIngang) for (let k = 0; k < vak; k++) g0.push(k === kD && !g.m.zonderDeur ? deur(tV) : (k === 0 && g.m.opslag) || (g.m.dicht && k >= g.m.dicht[0] && k < g.m.dicht[1]) ? null : raam(mid(k)));
    else for (let k = 0; k < vak; k++) if (laag > .9) g0.push(gat(mid(k), .6, OP + .08, laag - .02));
    if (HP) { const vd = HP.v + .4, { a, b } = HP; if (a > -L / 2 + .3) wand('v0', [-L / 2, wV], [a, wV], { gaten: g0.filter(q => q.t1 < a + L / 2), uitw: [0, -1] }); if (b < L / 2 - .3) wand('v0', [b, wV], [L / 2, wV], { gaten: g0.filter(q => q.t0 > b + L / 2).map(q => ({ ...q, t0: q.t0 - b - L / 2, t1: q.t1 - b - L / 2 })), uitw: [0, -1] });
      wand('v0', [a, vd], [b, vd], { gaten: [deur(klem((g.m.deurU ?? 0) - a, .6, b - a - .6))], uitw: [0, -1] }); wand('v0', [a, wV], [a, vd], { uitw: [1, 0] }); wand('v0', [b, wV], [b, vd], { uitw: [-1, 0] });
      balk('wandplaat', 2, .65, [a - .1, vd, on(0, vd) - .24], [b + .1, vd, on(0, vd) - .24], .17, .17); for (const u of [a, b]) stijl(u, vd, OP, on(0, vd) - .3, .4); }
    else wand('v0', [-L / 2, wV], [L / 2, wV], { gaten: g0.filter(Boolean), uitw: [0, -1] });
    // dichte vakken: een deel van de galerij is dichtgezet als kamer of voorraadhok
    if (loggia && g.m.dicht) { const [ka, kb] = g.m.dicht, a = us[ka], b = us[kb]; const gs = []; for (let k = ka; k < kb; k++) gs.push(gat((k - ka + .5) * st, .5, .85, 1.35, { luik: 1 })); wand('opslag', [a, D.vL], [b, D.vL], { gaten: gs, uitw: [0, -1] }); for (const [u, r] of [[a, -1], [b, 1]]) wand('opslag', [u, D.vL], [u, wV], { uitw: [r, 0] }); }
    // waar het riet tegen een hogere stenen muur sluit: een getrapte rij uitstekende platen, vlak boven het riet. Het water loopt met de helling mee langs de muur, er is dus geen kilgoot nodig.
    if (AAN && !g.m.zonderLijst) { const u = AAN === 'u0' ? D.u0 : D.u1, r = AAN === 'u0' ? 1 : -1, v0 = Math.max(D.v0 + .05, -g.B / 2 + .04), n = Math.ceil((D.v1 - v0) / .62), s = (D.v1 - v0) / n, y = v => D.boven(u + r * .08, v) + .03; for (let k = 0; k < n; k++) { const a = v0 + k * s, b = a + s + (k < n - 1 ? .12 : 0), w = Math.abs(Math.sin(k * 7.3 + g.L * 3)) * .06; balk('waterlijst', 5, .95, [u + r * .05, a, y(a) + .055], [u + r * .05, b, y(b) + .005], .3 + w, .07); } }   // platte stenen volgen de helling en liggen over elkaar als leien, met een kant in de muur
    if (!g.ruine && AAN !== 'u0') wand('u0', [-L / 2, wV], [-L / 2, B / 2 - .25], { gaten: [...(!kopIngang ? [raam(Lg * .5)] : []), gat(hoogV, .5, loggia ? 2.8 : 2.3, loggia ? 3.3 : 2.75, { luik: 1 })], uitw: [-1, 0] });
    if (AAN !== 'u1') wand('u1', [L / 2, wV], [L / 2, B / 2 - .25], { gaten: kopIngang ? [deur(tD), ...(portaal ? [] : [gat(.5, .5, .7, 1.15)])] : [raam(Lg * .5, 1.75), gat(hoogV, .5, 2.75, 3.25, { luik: 1 })], uitw: [1, 0] });
    for (const u of [-L / 2, L / 2]) if (!(g.ruine && u < 0) && AAN !== (u < 0 ? 'u0' : 'u1') && !steen(u < 0 ? 'u0' : 'u1')) { const vS = wV + (kopIngang && u > 0 ? tD - .58 : Lg * .5 + .45); if (vS > wV + .3) stijl(u, vS, OP, on(0, vS) - .12, .5); balk('regel', 2, .8, [u, Math.max(wV, D.vL + (hZ - laag) / D.tp), hZ], [u, B / 2 - .2, hZ], .15, .15); }
    if (X) { const w = (a, b, k, u) => wand(k, a, b, { gaten: [], uitw: u, y0: .35 }); w([-L / 2, vX], [uX, vX], 'opslag', [0, -1]); w([-L / 2, vX], [-L / 2, wV], 'opslag', [-1, 0]); w([uX, vX], [uX, wV], 'opslag', [1, 0]); }   // opslag: dicht en laag, van binnen bereikbaar
    if (loggia) for (const u of X ? [L / 2] : [-L / 2, L / 2]) balk('regel', 2, .8, [u, D.vL, on(0, D.vL) - .24], [u, wV, on(0, D.vL) - .24], .12, .14);
  } else {
    const gB = [], gO = []; for (let k = 0; k < vak; k++) { gB.push(k === kD ? deur(mid(k)) : raam(mid(k))); if (k % 2 === (kD + 1) % 2 || vak < 4) gO.push(gat(mid(k), .6, hZ + .75, hZ + 1.3, { luik: 1 })); }
    wand('v0', [-L / 2 + .2, wV], [L / 2, wV], { top: hZ, gaten: gB.map(q => ({ ...q, t0: q.t0 - .2, t1: q.t1 - .2 })), uitw: [0, -1] });
    paneel('wand', 5, .4, [-L / 2 + .2, D.vH], [L / 2, D.vH], .11, [[0, hZ + .2], [L - .2, hZ + .2]], [[0, on(0, D.vH)], [L - .2, on(0, D.vH)]], { gevel: 'v0', gaten: gO.map(q => ({ ...q, t0: q.t0 - .2, t1: q.t1 - .2 })) });
    wand('v1', [-L / 2, B / 2], [L / 2, B / 2], { uitw: [0, 1] });
    wand('u1', [L / 2, wV], [L / 2, B / 2], { gaten: [raam(B * .35)], uitw: [1, 0] }); paneel('wand', 5, .4, [L / 2, D.vH], [L / 2, wV], .11, [[0, hZ + .2], [loggia, hZ + .2]], [[0, on(0, D.vH)], [loggia, on(0, wV)]], { gevel: 'u1' });
  }
  for (const s of uit) s.gid = g.id; g.o = o; return g.alleen ? uit.filter(s => g.alleen(s, naarLokaal(g, s))) : uit;
}

/* een huis dat voor een deel in steen naar twee lagen ging: deel = { u0, u1 } in huisassen. Geeft de rest die onder het riet blijft, als eigen huis
   met de kop 'aan' tegen de stenen muur. De maten van het dak blijven die van het oude huis: het riet is gewoon blijven liggen. */
export function restVan(h, deel) { const Lb = h.L, links = deel.u0 <= -Lb / 2 + .01, a = links ? deel.u1 : -Lb / 2, b = links ? Lb / 2 : deel.u0, k0 = a + (links ? .1 : .3), k1 = b - (links ? .3 : .1), mid = (k0 + k1) / 2, m = { ...h.m, L: k1 - k0, aan: links ? 'u0' : 'u1', opslag: 0, dicht: null, nieuwRiet: null }, in_ = u => u != null && u > k0 + .5 && u < k1 - .5, [x, z] = uitvoer(h, mid, 0);
  m.vakken = Math.max(2, Math.round(m.L / 1.75)); if (links && h.m.portaal) m.portaal = h.m.portaal; else m.portaal = 0; const dU = h.m.deurU, sU = h.m.schouwU ?? h.schouw?.u; if (in_(dU)) m.deurU = klem(dU - mid, -m.L / 2 + .7, m.L / 2 - .7); else { m.deurU = null; m.zonderDeur = 1; m.hap = 0; } if (in_(sU)) m.schouwU = sU - mid; else m.zonderHaard = 1;
  return { ...h, x, z, m, L: b - a, schouw: null, ruine: null }; }

const naarLokaal = (g, s) => { const p = s.a && s.a.length === 3 ? [(s.a[0] + s.b[0]) / 2, (s.a[2] + s.b[2]) / 2] : null; if (!p) return null; const c = Math.cos(g.hoek), q = Math.sin(g.hoek), dx = p[0] - g.x, dz = p[1] - g.z; return [dx * c + dz * q, -dx * q + dz * c]; };
/* houten delen die bij een stenen huis blijven staan: een galerij (stijlen, ligger, sporen en een licht rieten dak) tegen een stenen voorgevel op v0.
   voet: { x, z, hoek, L, B, vloer }, hoog = onderkant van de galerij tegen de gevel boven de vloer */
export function los(voet, deel = 'loggia', { peil = voet.vloer - .25, hoog = 2.6, diep = 1.3 } = {}) {
  if (deel === 'travee') {   // open travee naast de kopgevel u1: vier stijlen en een eigen rieten dak dat naar het dal helt
    const g = { ...voet, zaad: voet.zaad || 1 }, uit = [], Y = g.vloer, B = voet.B - .5, a = voet.L / 2 + .12, b = a + 1.3, tp = .5, on = (u, v) => 1.72 + (v + B / 2) * tp, P = (u, v, y) => { const [x, z] = uitvoer(g, u, v); return [x, Y + y, z]; }, balk = (rol, fase, orde, p, q, w, h = w) => uit.push({ t: 'balk', rol, fase, orde, a: P(...p), b: P(...q), w, h, gid: g.id });
    for (const v of [-B / 2, B / 2 - .1]) { for (const u of [a, b]) { balk('plaatsteen', 1, .9, [u - .17, v, .035], [u + .17, v, .035], .34, .12); balk('stijl', 2, .3, [u, v, .08], [u, v, on(u, v) - .3], .18); } balk('wandplaat', 2, .6, [a - .1, v, on(0, v) - .22], [b + .28, v, on(0, v) - .22], .16); }
    for (let k = 0; k < 4; k++) { const u = lerp(a, b + .2, k / 3), v0 = -B / 2 - .35, v1 = B / 2 + .05; balk('spoor', 3, .4, [u, v0, on(u, v0) - .075], [u, v1, on(u, v1) - .075], .1, .12); }
    const r0 = -B / 2 - .5, r1 = B / 2 + .15, u0 = a - .1, u1 = b + .35; uit.push({ t: 'dak', rol: 'riet', fase: 4, orde: 1, gid: g.id, g: { ...g, m: { L: voet.L, B } }, dak: { u0, u1, v0: r0, v1: r1, onder: on, boven: (u, v) => on(u, v) + .28, rand: () => [r0, r1], rug: true, lagen: [(r0 + r1) / 2], nokV: r1 - .3, nokU0: u0, nokU1: u1 } });
    for (let q = 0; q < 4; q++) for (let k = 0; k < 6; k++) { const u = a + .2 + (k + (q % 2) * .5) * .16; balk('brandhout', 6, 0, [u, B / 2 - 1.15, .075 + q * .145], [u, B / 2 - .3, .075 + q * .145], .15, .15); }
    return uit; }
  if (deel !== 'loggia') return rietHuis({ ...voet, m: matenVan(voet) }, { peil });
  const g = { ...voet, zaad: voet.zaad || 1 }, uit = [], Y = g.vloer, L = voet.L - .6, w = -voet.B / 2 + .02, v = w - diep, P = (u, q, y) => { const [x, z] = uitvoer(g, u, q); return [x, Y + y, z]; }, tp = .34, on = (u, q) => hoog - (w - q) * tp, n = Math.max(2, Math.round(L / 1.75));
  const balk = (rol, fase, orde, a, b, br, h = br) => uit.push({ t: 'balk', rol, fase, orde, a: P(...a), b: P(...b), w: br, h, gid: g.id });
  uit.push({ t: 'voet', rol: 'sokkel', fase: 1, orde: .3, g, o: { u0: -voet.L / 2, u1: voet.L / 2, v0: v - .3, v1: w + .3 }, top: Y - .002, r: .3, onder: () => peil - .3 });
  for (let k = 0; k <= n; k++) { const u = lerp(-L / 2, L / 2, k / n); balk('plaatsteen', 1, .9, [u - .18, v, .035], [u + .18, v, .035], .36, .12); balk('stijl', 2, .3, [u, v, .08], [u, v, on(u, v) - .3], .2); }
  balk('wandplaat', 2, .6, [-L / 2 - .3, v, on(0, v) - .22], [L / 2 + .3, v, on(0, v) - .22], .17); balk('wandplaat', 2, .6, [-L / 2 - .1, w - .06, hoog - .22], [L / 2 + .1, w - .06, hoog - .22], .14);
  const m = Math.round(L / .62); for (let k = 0; k <= m; k++) { const u = lerp(-L / 2 - .2, L / 2 + .2, k / m); balk('spoor', 3, .4, [u, v - .3, on(u, v - .3) - .075], [u, w - .02, on(u, w - .02) - .075], .1, .12); }
  const a0 = -L / 2 - .35, a1 = L / 2 + .35, b0 = v - .45; uit.push({ t: 'dak', rol: 'riet', fase: 4, orde: 1, gid: g.id, g: { ...g, m: { L, B: voet.B } }, dak: { u0: a0, u1: a1, v0: b0, v1: w + .02, onder: on, boven: (u, q) => on(u, q) + .34, rand: () => [b0, w + .02], rug: true, lagen: [], nokV: w - .1, nokU0: a0, nokU1: a1 } });
  { const q = Math.ceil((L + .5) / .7), s = (L + .5) / q; for (let k = 0; k < q; k++) { const u = -L / 2 - .25 + k * s; balk('waterlijst', 5, .9, [u, w + .02, hoog + .36], [u + s - .015, w + .02, hoog + .36], .3, .07); } }   // een rij platte stenen dekt de bovenrand van het riet af
  return uit;
}
