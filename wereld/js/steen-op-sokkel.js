/* Kasteelbouwer – stenen huizen op de dorpssokkel (Thomas 22 dec: "een houtskelet wordt omgebouwd tot steen"). Zuivere data.
   Een voet met omzet 2 krijgt cellen van 3,5 tot 5 m met een plat dak; deur en schouw blijven waar ze in het rieten huis stonden, loggia en
   travee blijven van hout. Het dak ligt gelijk met het pad erboven als het niveauverschil dat toelaat: dan is het een terras.
   DE BOUW VAN ÉÉN HUIS (stand): 10 riet eraf, voorgevel optrekken · 11 muren op hoogte met houten lateien · 12 balken · 13 riet en aarde
   · 14 dakrand · 15 eerste kalk · 16 af. De standen 2 tot 5 en de ombouw onder het riet (omzet 1) horen bij de houtbouw. */
import { MOD, S, LOOP, toeval } from './hellingdorp.js';
import { gevels } from './hellingdorp-gevel.js';
const klem = (v, a, b) => Math.max(a, Math.min(b, v)), kans = n => { const s = Math.sin(n * 47.13 + 1.7) * 43758.5453; return s - Math.floor(s); };
export const STANDEN = { 2: 'Voet, rugmuur en schouw', 3: 'Houtskelet', 4: 'Kap', 5: 'Riet', 10: 'Riet eraf, voorgevel optrekken', 11: 'Muren op hoogte, houten lateien', 12: 'Balken', 13: 'Riet en aarde op de balken', 14: 'Dakrand', 15: 'Eerste laag kalk', 16: 'Af' };

// plaatselijke zijde van een voet → roosterlijn: v0 is de kant van het erf, u1 de kop van de travee; m = plaats langs die zijde (m)
function zijdeVan(g, zijde, m) { const a = g.l / 2 + m / MOD, d = g.b / 2 + m / MOD; if (g.kant === 'v0') return zijde === 'v0' ? { as: 'v', a: g.v0, kant: 1, m: g.u0 + a } : { as: 'u', a: g.u0 + g.l, kant: -1, m: g.v0 + d };
  if (g.kant === 'u0') return zijde === 'v0' ? { as: 'u', a: g.u0, kant: 1, m: g.v0 + g.l - a } : { as: 'v', a: g.v0, kant: 1, m: g.u0 + d }; return zijde === 'v0' ? { as: 'u', a: g.u0 + g.b, kant: -1, m: g.v0 + a } : { as: 'v', a: g.v0 + g.l, kant: -1, m: g.u0 + g.b - d }; }

// welke stand een voet heeft: hout (null), in aanbouw (10..15) of af (16)
export function standVan(g, o) { if (o.bouw?.id === g.id) return o.bouw.stand >= 10 ? Math.min(16, o.bouw.stand) : null; return g.omzet < 2 ? null : g.werf ?? 16; }

function vul(SP, D0, o, sloop) { const P = D0.plan, { nu, nv } = P, D = { ...D0, niv: D0.niv.slice(), soort: D0.soort.slice(), huis: D0.huis.slice(), vol: D0.vol.slice(), volumes: [], huizen: [], openingen: null, ladders: [], over: [], hoeken: null, witVan: new Map(), werven: [], rand: { u: D0.rand.u.slice(), v: D0.rand.v.slice(), ku: D0.rand.ku.slice(), kv: D0.rand.kv.slice() }, ruw: new Set(D0.ruw), landHoogte: null }, ix = (u, v) => v * nu + u;
  for (const g of D0.voeten) { const st = standVan(g, o); if (st == null || sloop?.has(g.id)) continue; const R = toeval(g.id * 31 + 7), [u0, u1, v0, v1] = SP.delen(g)[0].r, w = u1 - u0, d = v1 - v0, p = P.KAV.get(g.erf), bij = g.soort === 'bij', langs = w >= d, len = langs ? w : d;
    const H = { id: g.id, kavel: { ...p, v0: -99 }, vloer: g.vloer, vols: [], deuren: [], stadium: bij ? 0 : 1, u0, u1, v0, vg: v0, v1, g }; D.huizen.push(H);
    // het peil erboven: ligt daar een pad of plein op een verdieping hoogte, dan sluit het dak erop aan
    const boven = v1 < nv ? ix((u0 + u1) >> 1, v1) : -1, pb = LOOP.has(D0.soort[boven]) ? D0.niv[boven] - g.vloer : 0, h0 = bij ? 2.35 : pb > 2.5 && pb < 3.6 ? pb : 2.9, n = len >= 10 && !bij ? 2 : 1, c = Math.round(len * (n > 1 ? R.kies([.42, .5, .58]) : 1)), lager = R.kies([-.3, 0, .4]), welke = R.kans(.5) ? 1 : 0;
    const cel = (q, vloer, top, laag) => { const a = q ? c : 0, b = q || n === 1 ? len : c, r = langs ? [u0 + a, u0 + b, v0, v1] : [u0, u1, v0 + a, v0 + b], id = D.volumes.length; D.volumes.push({ id, huis: g.id, u0: r[0], u1: r[1], v0: r[2], v1: r[3], vloer, top, laag, rol: bij ? 'keuken' : laag ? 'boven' : 'kamer', as: 'v', kruin: laag ? R.kies([.12, .2, .35]) : bij ? .15 : R.kies([.15, .25, .4, .7]) }); H.vols.push(id); for (let v = r[2]; v < r[3]; v++) for (let u = r[0]; u < r[1]; u++) { const i = ix(u, v); D.niv[i] = top; D.soort[i] = S.DAK; D.huis[i] = g.id; D.vol[i] = id; } return id; };
    const top = []; for (let q = 0; q < n; q++) { const t = g.vloer + Math.max(2.5, h0 + (q === welke && n > 1 ? lager : 0)); top.push(t); cel(q, g.vloer, t, 0); }
    if (g.laag && n > 1) { const q = 1 - welke; cel(q, top[q], Math.max(top[q], g.vloer + 2.9) + 2.6, 1); }
    const z = zijdeVan(g, g.deur.zijde, g.deur.plaats), k = Math.round(z.m), c0 = z.as === 'v' ? ix(k, z.kant > 0 ? z.a : z.a - 1) : ix(z.kant > 0 ? z.a : z.a - 1, k); H.deuren.push({ ...z, u0: k - 1, u1: k + 1, v: z.a, y: g.vloer, vol: D.volumes.find(q => H.vols.includes(q.id) && !q.laag && c0 % nu >= q.u0 && c0 % nu < q.u1 && (c0 / nu | 0) >= q.v0 && (c0 / nu | 0) < q.v1)?.id ?? H.vols[0] });
    if (g.schouw) { const q = zijdeVan(g, 'v0', g.schouw.u); H.schouw = q.as === 'v' ? [klem(Math.round(q.m - .5), u0 + 1, u1 - 2), v1 - 1] : [q.kant > 0 ? u1 - 1 : u0, klem(Math.round(q.m - .5), v0 + 1, v1 - 2)]; }
    // kalk komt per huis: de oudste woningen in de kern eerst, een bijgebouw zelden
    const r = kans(g.id) * .5 + Math.min(1, g.rang / 12) * .35 + (bij ? .35 : 0); D.witVan.set(g.id, st < 15 ? 0 : st === 15 ? .42 : klem(((o.wit ?? .5) * 1.45 - r) / .3, 0, 1)); if (st < 16) D.werven.push({ g, H, st }); }
  dakranden(D); return D; }

function dakranden(D) { const { nu, nv } = D.plan, { soort, niv, vol, rand: R } = D, dak = i => soort[i] === S.DAK;
  const een = (i, j, arr, k, vert) => { if (!dak(i) && !dak(j)) return; const sl2 = i * 2 + (vert ? 1 : 0), oud = arr[i], ok = k[i], zet = (h, op) => { arr[i] = h; k[i] = op === i ? 1 : -1; D.ruw.delete(sl2); }; arr[i] = 0; if (vol[i] === vol[j] && dak(i) && dak(j)) { D.ruw.delete(sl2); return; }
    const hoog = niv[i] >= niv[j] ? i : j, laag = hoog === i ? j : i, val = Math.abs(niv[i] - niv[j]);
    if (dak(hoog)) { const V = D.volumes[vol[hoog]]; if (val < .25) { if (!dak(laag) && LOOP.has(soort[laag])) zet(.42, hoog); return; } zet(val < 1 ? Math.min(V.kruin, .3) : V.kruin, hoog); return; }
    if (soort[hoog] === S.LAND) { if (val < .9) zet(val + .3, laag); return; } if (val < .25) { zet(.42, laag); return; } arr[i] = oud || .45; k[i] = oud ? ok : hoog === i ? 1 : -1; };
  for (let v = 1; v < nv; v++) for (let u = 1; u < nu; u++) { const i = v * nu + u; een(i, i - 1, R.u, R.ku, true); een(i, i - nu, R.v, R.kv, false); }
  // waar het dak op het pad erboven aansluit, is er een opening van 1 m in de rand
  for (const H of D.huizen) for (const q of H.vols) { const V = D.volumes[q], v = V.v1, l = []; if (v >= nv) continue; for (let u = V.u0 + 1; u < V.u1 - 1; u++) if (R.v[v * nu + u] === Math.fround(.42)) l.push(v * nu + u); if (l.length > 3) { const m = Math.floor(l.length * (.25 + .5 * kans(H.id + 3))); R.v[l[Math.min(m, l.length - 2)]] = 0; R.v[l[Math.min(m, l.length - 2) + 1]] = 0; V.open = true; } } }

const klaar = D => { gevels(D); const { nu } = D.plan; D.openingen = D.openingen.filter(o => { if (o.soort !== 'berging') return true; for (let b = Math.floor(o.b0); b < o.b1; b++) { const lo = o.as === 'v' ? (o.a - 1) * nu + b : b * nu + o.a - 1; if (D.soort[lo] === S.SOKKEL || D.soort[lo + (o.as === 'v' ? nu : 1)] === S.TUIN) return false; } return D.fase > 2; }); return D; };

export const steen = {
  kleuren: {},
  opSokkel(SP, D0, o) { const D = klaar(vul(SP, D0, o)), W = D.werven.filter(w => w.st < 14); if (!W.length) return D;
    // een huis dat nog geen dak heeft, staat niet als blok in het raster: enkel de sokkel, met losse muren erop
    const E = klaar(vul(SP, D0, o, new Set(W.map(w => w.g.id)))); E.werven = D.werven.map(w => ({ ...w, vols: w.H.vols.map(q => D.volumes[q]), openingen: D.openingen.filter(p => p.huis === w.g.id) })); return E; },
  /* wat er op een bouwplaats staat: muren in lagen, lateien, balken, riet, aarde, steiger, steenhoop en kalkkuip */
  werf(SP, D, { blok, R, f }) { for (const w of D.werven || []) { const { g, st } = w, id = g.id, vols = w.vols || w.H.vols.map(q => D.volumes[q]), y = g.vloer, laag = h => Math.round(h / .25) * .25, DW = .9, ru = toeval(g.id * 3 + st), [u0, u1, v0, v1] = SP.delen(g)[0].r, voor = zijdeVan(g, 'v0', 0);
      if (st < 14) { const gedaan = new Set(), onder = vols.filter(V => !V.laag), O = w.openingen || [], uitVoor = (as, a) => as === voor.as && a === voor.a;
        for (const V of onder) for (const [as, a, kant, b0, b1] of [['v', V.v0, 1, V.u0, V.u1], ['v', V.v1, -1, V.u0, V.u1], ['u', V.u0, 1, V.v0, V.v1], ['u', V.u1, -1, V.v0, V.v1]]) { const s = as + a + ':' + b0; if (gedaan.has(s)) continue; gedaan.add(s); const H = V.top - V.vloer, L = b1 - b0;
          for (let b = b0; b < b1; b++) { let t = H; if (st === 10) { const e = Math.min(b - b0, b1 - 1 - b) / L; t = uitVoor(as, a) ? laag(1.7 + .8 * Math.max(0, .5 - e * 2) + ru.tussen(-.12, .2)) : laag(H - .25 - ru.tussen(0, .5)); } t = Math.min(H, t);
            const gat = O.filter(p => p.as === as && p.a === a && p.b0 < b + .9 && p.b1 > b + .1).sort((p, q) => p.y0 - q.y0); let z = -.2; const stuk = (p, q) => { if (q - p < .05) return; const c = a, e = a + kant * DW, x0 = Math.min(c, e), x1 = Math.max(c, e); as === 'v' ? blok(R, 'massa', b, b + 1, x0, x1, y + p, y + q, id, [.72, .95]) : blok(R, 'massa', x0, x1, b, b + 1, y + p, y + q, id, [.72, .95]); };
            for (const p of gat) { stuk(z, Math.min(t, p.y0 - y)); z = Math.max(z, p.y1 - y); } stuk(z, t); }
          if (st >= 11) for (const p of O) if (p.as === as && p.a === a) { const x0 = Math.min(a - kant * .06, a + kant * (DW + .05)), x1 = Math.max(a - kant * .06, a + kant * (DW + .05)), q = [p.b0 - .5, p.b1 + .5]; as === 'v' ? blok(R, 'hout', q[0], q[1], x0, x1, p.y1 - .02, p.y1 + .15, id) : blok(R, 'hout', x0, x1, q[0], q[1], p.y1 - .02, p.y1 + .15, id); } }
        // het platte dak: ronde balken om de 60 cm over de korte zijde, dwars daarop riet, dan aangestampte aarde
        if (st >= 12) for (const V of onder) { const t = V.top, kort = V.u1 - V.u0 < V.v1 - V.v0, A = kort ? V.v0 : V.u0, B = kort ? V.v1 : V.u1, c0 = kort ? V.u0 : V.v0, c1 = kort ? V.u1 : V.v1, n = Math.max(2, Math.round((B - A) / 1.2)); for (let q = 0; q < n; q++) { const m = A + .9 + (B - A - 1.8) * q / (n - 1), e = .15 + .04 * kans(q + g.id); kort ? blok(R, 'hout', c0 - .3, c1 + .3, m - e, m + e, t - .02, t + .17, id) : blok(R, 'hout', m - e, m + e, c0 - .3, c1 + .3, t - .02, t + .17, id); }
          if (st >= 13) { const deel = V === onder[0] ? 1 : .55, E = A + (B - A) * deel, E2 = A + (B - A) * (V === onder[0] ? .62 : 0); kort ? blok(R, 'rietdek', c0 + .1, c1 - .1, A + .1, E - .1, t + .17, t + .23, id) : blok(R, 'rietdek', A + .1, E - .1, c0 + .1, c1 - .1, t + .17, t + .23, id); if (E2 > A + 1) kort ? blok(R, 'erf', c0 + .1, c1 - .1, A + .1, E2, t + .23, t + .38, id) : blok(R, 'erf', A + .1, E2, c0 + .1, c1 - .1, t + .23, t + .38, id); } } }
      // steiger langs de voorgevel, vrij van de deur; een loggia blijft staan en vervangt de steiger daar
      const lg = g.aanbouw?.loggia, U = (a, d, h) => voor.as === 'v' ? [a, voor.a - d, h] : [voor.a - voor.kant * d, a, h], T = (a, d, h) => R(...U(a, d, h)), A0 = voor.as === 'v' ? u0 : v0, A1 = voor.as === 'v' ? u1 : v1, yb = y - .25;
      if (!lg && st < 16) { const n = Math.max(2, Math.round((A1 - A0) / 4)), top = st === 10 ? 1.9 : 3.3, bl = (...q) => blok(voor.as === 'v' || voor.kant > 0 ? T : T, 'hout', ...q, id); for (let q = 0; q <= n; q++) { const a = A0 + (A1 - A0) * q / n; bl(a - .1, a + .1, 1.7, 1.9, yb, yb + top + .5); bl(a - .08, a + .08, .1, 1.95, yb + 1.45, yb + 1.57); if (st > 10) bl(a - .08, a + .08, .1, 1.95, yb + 2.65, yb + 2.75); } bl(A0 - .4, A1 + .4, 1.72, 1.88, yb + 2.2, yb + 2.3); for (const d of [.5, .95, 1.4]) bl(A0 - .3, A1 + .3, d - .18, d + .2, yb + 1.57, yb + 1.62); }
      // hoop veldsteen, en vanaf de kalk een kuip
      { const a = A0 - 1.6 > (voor.as === 'v' ? D.plan.KAV.get(g.erf).u0 + 1 : 0) ? A0 - 1.2 : A1 + 1.2, d0 = 1.2; if (st < 15) for (let q = 0; q < (st < 12 ? 26 : 12); q++) { const h = q < 14 ? 0 : q < 22 ? .22 : .42, r = 1.5 - h * 2.4, x = a + ru.tussen(-r, r), z = d0 + ru.tussen(-r, r), s = ru.tussen(.22, .4); blok(T, 'keermuur', x - s, x + s, z - s * .7, z + s * .7, yb + h - .05, yb + h + s * .55, id, [.6, .95]); } else { blok(T, 'hout', a - .9, a + .9, d0 - .6, d0 + .6, yb, yb + .4, id); blok(T, 'massa', a - .75, a + .75, d0 - .48, d0 + .48, yb + .3, yb + .42, id, [.95, .98]); } } } } };
