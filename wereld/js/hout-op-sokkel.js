/* Kasteelbouwer – hout en riet op de gedeelde dorpssokkel (sokkelplan.js). Zuivere data, zonder three.js.
   De sokkel levert terrein, paden, erven en voeten; hier komt per voet wat van hout, leem en riet is:
   omzet 0 = houtskelet tegen een stenen rugmuur met schoorsteen, .5 = ook de kop aan de weerkant in steen, 1 = alle muren steen onder riet,
   2 = steen (steen-op-sokkel.js); dan blijven alleen de houten galerij en het schuurtje. */
import { matenVan, rietHuis, los, dakVan, restVan } from './riethuis.js';
import { deelVan } from './gezin.js';
import { breidUit, vernieuw, klaarleg, goot } from './uitbreiding.js'; import { eenHelling } from './eenhelling.js';
import { werf, ladder, voorraadOp, wordtGeleverd, werkvloer, WERFKLEUR, WERFGROEP } from './werf.js';
import { Vlakken, vul } from './nederzetting-vlak.js';
import { inVeelhoek, naarWereld, overlapt } from './nederzetting.js';
import { piste } from './piste-nederzetting.js';

const GROEP = { riet: 'riet', nokrol: 'rietnok', nokstok: 'hout', sokkel: 'steen', vloer: 'erf', plaatsteen: 'steen', rugmuur: 'keer', ruine: 'keer', muur: 'keer', schouw: 'steen', schouwsteen: 'steen', deksteen: 'steen', haard: 'steen', goot: 'steen', waterlijst: 'steen', wand: 'leem', kruik: 'klei', deur: 'deur', pan: 'pan', plaat: 'plaat', rietmat: 'rietnok' };
const kleuren = Object.fromEntries(['riet', 'rietnok', 'hout', 'steen', 'erf', 'leem', 'kalk', 'scherm', 'vlecht', 'bed', 'blad'].map(k => [k, piste.kleuren[k]]));
kleuren.leem = { ...kleuren.leem, materiaal: '#b79b78' }; kleuren.deur = { ...kleuren.hout, materiaal: '#b08a5c' }; kleuren.klei = { grijs: '#a19c94', materiaal: '#a8704c' };
for (const k of ['steen', 'keer']) kleuren[k] = { ...kleuren.steen, patroon: undefined, stof: k === 'keer' ? 'keermuur' : 'sokkel' };   // zelfde gestapelde steen als de dorpssokkel
Object.assign(kleuren, WERFKLEUR); for (const k of ['werfhout', 'balkhout']) kleuren[k] = { ...WERFKLEUR[k], patroon: kleuren.hout.patroon };
kleuren.pan = { grijs: '#b3aba4', materiaal: '#b58d70' }; kleuren.plaat = { grijs: '#94928e', materiaal: '#938d80' };
const K = s => ({ c: s.groep || GROEP[s.rol] || WERFGROEP[s.rol] || 'hout', m: 0 });

// een lagere opslag onder het doorgetrokken dak komt er alleen als het erf ervoor diep genoeg is en de poort vrij blijft
function plaatsVoorOpslag(g, m, erf) { if (!erf || g.soort !== 'huis' || !g.aanbouw.loggia || !m.loggia) return false; const a = -m.L / 2 - .3, b = a + m.L / m.vakken + .8, v = -g.B / 2 - 1.5 - 1.9; for (const u of [a, b]) for (const w of [v, v + 1.2]) if (!inVeelhoek(erf.pts, ...naarWereld(g, u, w))) return false; const p = naarWereld(g, (a + b) / 2, v + .8); return Math.hypot(p[0] - erf.poort[0], p[1] - erf.poort[1]) > 2.6; }

// een bijgebouw met zijn rug naar de berg leunt tegen de keermuur; staat het haaks, dan staat het vrij met de open kant naar het erf
const langsMuur = (W, g) => { const h = W.voeten.find(q => q.erf === g.erf && q.soort !== 'bij'); return !!h && Math.cos(g.hoek - h.hoek) > .8; };
// huisraad: kruiken naast de deur, een uitgeholde stam als trog voor de stal
function huisraad(g, m, st) { const P = (u, v, y) => { const [x, z] = naarWereld(g, u, v); return [x, g.vloer + y, z]; }, k = n => Math.abs(Math.sin(g.zaad * 7.13 + n * 3.7) * 4375.85) % 1;
  if (g.soort === 'bij') { const v = -g.B / 2 - .45, a = -g.L / 2 + .5, b = a + 1.3; for (const [r, w, h, y, d] of [['trog', .1, .34, -.02, -.2], ['trog', .1, .34, -.02, .2], ['trog', .4, .08, -.16, 0]]) st.push({ t: 'balk', rol: r, fase: 6, orde: 0, a: P(a, v + d, y), b: P(b, v + d, y), w, h }); return; }
  if (!m.loggia || m.deurU == null) return; const u0 = m.deurU + (m.deurU > 0 ? -1 : 1) * .85, n = 2 + Math.floor(k(1) * 2); for (let i = 0; i < n; i++) { const r = .15 + .07 * k(i + 5), u = u0 + (m.deurU > 0 ? -1 : 1) * i * .42, v = -m.B / 2 - .42 - .1 * k(i); st.push({ t: 'kruin', rol: 'kruik', fase: 6, orde: 0, c: P(u, v, r * .7), r, klein: 1 }, { t: 'balk', rol: 'kruik', fase: 6, orde: 0, a: P(u, v, r * 1.4), b: P(u, v, r * 2.05), w: r * .8, h: r * .8 }); } }

// de galerij is niet overal hetzelfde: open over de hele lengte, met één of met twee dichte vakken aan een kant (nooit voor de deur)
function galerij(g, m, k) { const n = m.vakken, st = m.L / n, kd = Math.max(0, Math.min(n - 1, Math.floor(((m.deurU ?? 0) + m.L / 2) / st))), d = k(1) < .3 ? 0 : k(1) < .68 || n < 5 ? 1 : 2; if (!d) return; const links = m.opslag ? false : k(2) < .5; if (links && kd >= d) m.dicht = [0, d]; else if (n - 1 - kd >= d) m.dicht = [n - d, n]; else if (kd >= d && !m.opslag) m.dicht = [0, d]; }
// riet vergrijst: goud in het eerste jaar, dan stro, dan grijs met mos. Een vernieuwd stuk steekt af.
const RIETKLEUR = ['#b59d6e', '#b09a72', '#a99672', '#a19070', '#998a6c'];

/* DE BOUWPLAATS VAN EEN HUIS (werf.js): de steiger volgt de hoogte van de muur, elk materiaal ligt er vlak voor het nodig is. stand 2..5 = houtbouw, 10..15 = steen. */
export const muurHoogte = (stand, top) => stand < 10 ? 0 : stand < 11 ? Math.round(top * (top > 4 ? .55 : .65) * 4) / 4 : top;
const MOMENT = { 2: .12, 3: .36, 4: .55, 5: .72, 9: .1, 10: .22, 11: .5, 12: .62, 13: .74, 14: .86, 15: .95 }, GEBRUIK = { hout: { steen: [.05, .32], balk: [.28, .6], riet: [.62, .9], leem: [.75, 1], water: [.7, 1.1] }, steen: { steen: [.1, .68], balk: [.48, .66], riet: [.66, .8], leem: [.66, .84], kalk: [.8, 1.05], water: [.05, 1.1] } };
// waar de hopen liggen: op het erf, vrij van de deur, de poort en de steiger. Is er weinig plaats, dan wordt een hoop smaller. Wat na elkaar nodig is, deelt een plek.
const DEEL = { hout: { steen: 'a', leem: 'a', balk: 'b', riet: 'c', water: 'd' }, steen: { steen: 'a', kalk: 'a', balk: 'b', riet: 'c', leem: 'e', water: 'd' } }, HALF = { a: [1.3, .85], b: [1.75, .6], c: [1.05, 1], d: [.65, .35], e: [1, .9] }, KRIMP = [[1, 1], [.8, .7], [.6, .55], [.45, .5]];
function plaatsen(W, g, erf, soort, deurU) { const uit = [], bezet = [], P = DEEL[soort], voor = -g.B / 2 - (g.aanbouw?.loggia || g.stoep ? 1.5 : 0), andere = W.voeten.filter(q => q.id !== g.id && q.erf === g.erf), plek = {};
  const vrij = (u, v, a, b) => { if (v + b > voor - .1 && Math.abs(u) - a < g.L / 2 + 1.55) return false; if (v + b > voor - .55 && Math.abs(u - (g.L / 2 - .9)) < a + .5) return false; if (deurU != null && v < voor && Math.abs(u - deurU) < a + .5) return false; if (bezet.some(q => Math.abs(q[0] - u) < q[2] + a + .12 && Math.abs(q[1] - v) < q[3] + b + .12)) return false; if (!erf) return true;
    for (const e of [-1, 0, 1]) for (const f of [-1, 1]) if (!inVeelhoek(erf.pts, ...naarWereld(g, u + e * (a + .5), v + f * (b + .5)))) return false; const p = naarWereld(g, u, v); if (Math.hypot(p[0] - erf.poort[0], p[1] - erf.poort[1]) < a + .7) return false;
    return !andere.some(q => { const [x, y] = [p[0] - q.x, p[1] - q.z], cs = Math.cos(q.hoek), sn = Math.sin(q.hoek), r = Math.max(a, b); return Math.abs(x * cs + y * sn) < q.L / 2 + r + .2 && Math.abs(-x * sn + y * cs) < q.B / 2 + r + .2; }); };
  for (const k of ['a', 'b', 'c', 'e', 'd']) { if (!Object.values(P).includes(k)) continue; for (const [sx, sy] of KRIMP) { if (plek[k]) break; let bw = 1e9; const a = HALF[k][0] * (k === 'b' ? Math.max(.75, sx) : sx), b = HALF[k][1] * sy; for (let v = 1; v > voor - 5; v -= .25) for (let u = -g.L / 2 - 8; u < g.L / 2 + 8; u += .4) { const w = Math.abs(v - voor + 1) + Math.abs(u) * .45; if (w < bw && vrij(u, v, a, b)) { bw = w; plek[k] = [u, v, a, b, k === 'b' ? Math.max(.75, sx) : sx, sy]; } } } if (plek[k]) bezet.push(plek[k]); }
  for (const [s, k] of Object.entries(P)) if (plek[k]) { const [u, v, , , sx, sy] = plek[k], [x, z] = naarWereld(g, u, v); uit.push({ soort: s, x, z, y: g.peil, hoek: g.hoek + (u % 1) * .1, sx, sy }); }
  // te weinig erf: dan ligt het materiaal op straat, tegen de muur, met vrije doorgang
  const buiten = {}; let nr = 0; for (const [s, k] of Object.entries(P)) { if (plek[k]) continue; const p = buiten[k] ||= erf?.straat?.[nr++]; if (p) uit.push({ soort: s, x: p.x, z: p.z, y: p.y, hoek: p.hoek, sx: Math.min(1, 1 / HALF[k][0]), sy: Math.min(1, .42 / HALF[k][1]), werker: p.werker }); }
  return uit; }
export function huisWerf(W, g, stand, { deel = null, top = 2.9, deurU = null, erf = null } = {}) { const hout_ = stand < 9, t = MOMENT[Math.floor(stand)] ?? 1, G = GEBRUIK[hout_ ? 'hout' : 'steen'], muren = [], lijn = (u0, v0, u1, v1, nu, nv, voet, h, deuren = []) => { const a = naarWereld(g, u0, v0), b = naarWereld(g, u1, v1), o = naarWereld(g, nu, nv); const n_ = [o[0] - g.x, o[1] - g.z]; let ruim = 4; if (erf) for (const k of [.1, .5, .9]) { const p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; let d = 1.2; while (d < 4 && inVeelhoek(erf.pts, p[0] + n_[0] * d, p[1] + n_[1] * d)) d += .1; ruim = Math.min(ruim, d); } muren.push({ a, b, uit: n_, voet, hoogte: h, deuren, ruim }); };   // ruim: hoever de ladder kan staan zonder door de erfmuur te gaan
  if (stand >= 10 && stand < 16) { const h = muurHoogte(stand, top), a = deel ? deel.u0 : -g.L / 2, b = deel ? deel.u1 : g.L / 2, stoep = g.aanbouw?.loggia || g.stoep, d = g.vloer - (stoep ? g.vloer : g.peil), vv = stoep ? g.vloer : g.peil, dU = deurU != null && deurU > a && deurU < b ? [[deurU - a - .75, deurU - a + .75]] : [];
    if (!g.aanbouw?.loggia || deel) lijn(a, -g.B / 2, b, -g.B / 2, 0, -1, vv, h + (g.vloer - vv), dU); if (!(deel && deel.u0 > -g.L / 2 + .01)) lijn(-g.L / 2, g.B / 2 - .3, -g.L / 2, -g.B / 2, -1, 0, g.peil, h + g.vloer - g.peil); if (!(deel && deel.u1 < g.L / 2 - .01) && !g.aanbouw?.travee) lijn(g.L / 2, -g.B / 2, g.L / 2, g.B / 2 - .3, 1, 0, g.peil, h + g.vloer - g.peil); }
  const m = matenVan(g), D = dakVan({ ...g, m }), P = (u, v, y) => { const [x, z] = naarWereld(g, u, v); return [x, g.vloer + y, z]; }, los_ = [], c = Math.cos(g.hoek), s = Math.sin(g.hoek);
  // houtbouw: de rugmuur wordt van de dalkant opgetrokken; het dak bekleed je vanaf een ladder die plat op de sporen ligt
  if (stand === 2) lijn(-m.L / 2, g.B / 2 - .62, m.L / 2, g.B / 2 - .62, 0, -1, g.vloer, D.onder(0, m.B / 2) - .2);
  if (stand === 4 || stand === 5) { const u = m.L * (stand === 4 ? .32 : -.3), e = stand === 5 ? D.boven : D.onder, w = v => e(u, v) + .1, v0 = D.v0 - .15, v1 = m.B / 2 - .5, f = g.peil - g.vloer; ladder(P(u, D.v0 - .75, f), P(u, D.v0 + .1, w(D.v0) + .55), [c, s], los_); ladder(P(u + .9, v0, w(v0)), P(u + .9, v1, w(v1)), [c, s], los_); }
  const voorraad = Object.fromEntries(Object.entries(G).map(([k, q]) => [k, voorraadOp(q, t)])); const pl = plaatsen(W, g, erf, hout_ ? 'hout' : 'steen', deurU), uit_ = werf({ muren, plaatsen: pl, voorraad, zaad: g.zaad }).concat(los_), volk = []; uit_.volk = volk; uit_.plaatsen = pl; uit_.geleverd = Object.keys(G).filter(k => wordtGeleverd(G[k], t));
  // wie er werkt: metselaars op de hoogste vloer, iemand die leem of kalk mengt, iemand bij de stenen, een opperman bij de ladder
  muren.slice(0, 2).forEach((w, i) => { const f = werkvloer(w.hoogte), dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], ang = Math.atan2(-w.uit[1], -w.uit[0]); for (const k of i ? [.5] : [.3, .72]) volk.push({ x: w.a[0] + dx * k + w.uit[0] * .62, z: w.a[1] + dz * k + w.uit[1] * .62, y: w.voet + (f ? f + .1 : 0), ang, werk: 'metselen', rol: 'metselaar' }); });
  for (const [s, werk, rol] of [[stand < 10 ? 'leem' : stand >= 14 ? 'kalk' : 'leem', 'kneden', 'pleisteraar'], ['steen', 'rapen', 'steenkapper'], ['balk', 'hakken', 'timmerman']]) { const p = pl.find(q => q.soort === s), n = p && voorraad[s] > .1; if (!n) continue; if (p.werker) { volk.push({ ...p.werker, werk, rol }); continue; } const d = HALF[DEEL[hout_ ? 'hout' : 'steen'][s]], h = p.hoek, plek = [[h, d[0] * p.sx], [h + Math.PI, d[0] * p.sx], [h - Math.PI / 2, d[1] * p.sy], [h + Math.PI / 2, d[1] * p.sy]].map(([a, r]) => ({ x: p.x + Math.cos(a) * (r + .35), z: p.z + Math.sin(a) * (r + .35), a })).find(q => (!erf || [0, 1, 2, 3, 4, 5].every(k => inVeelhoek(erf.pts, q.x + Math.cos(k * 1.047) * .95, q.z + Math.sin(k * 1.047) * .95))) && !W.voeten.some(f => { const x = q.x - f.x, z = q.z - f.z, c = Math.cos(f.hoek), s = Math.sin(f.hoek); return Math.abs(x * c + z * s) < f.L / 2 + .3 && Math.abs(z * c - x * s) < f.B / 2 + .3; }));   // vrij van de erfmuur en van elk gebouw
    if (plek) volk.push({ x: plek.x, z: plek.z, y: p.y, ang: plek.a + Math.PI, werk, rol }); }
  if (hout_) { const p = naarWereld(g, g.L * .22, -g.B / 2 - .55); volk.push({ x: p[0], z: p[1], y: g.vloer, ang: g.hoek + Math.PI / 2, werk: stand < 3 ? 'metselen' : 'hameren', rol: stand < 3 ? 'metselaar' : 'timmerman' }); }
  return uit_; }

export function bouwsels(W, o = {}) {
  const uit = [], hoek4 = h => { const d = dakVan(h); return [[d.u0, d.v0], [d.u1, d.v0], [d.u1, d.v1], [d.u0, d.v1]].map(([u, v]) => naarWereld(h, u, v)); };
  // de galerij komt er meestal later bij: tot dan ligt de stoep open en zakt het riet laag, met een hap boven de deur
  const later = q => q.soort === 'huis' && q.omzet < 1.6 && q.omzet !== 1 && Math.abs(Math.sin(q.zaad * 3.917 + 1.3) * 7919.7) % 1 < [0, .75, .5, .3][W.fase || 3], voeten = W.voeten.map(q => later(q) ? { ...q, stoep: q.aanbouw.loggia, aanbouw: { ...q.aanbouw, loggia: 0 } } : q);
  for (const g of voeten) { const erf = W.erven.find(e => e.id === g.erf), m = matenVan({ ...g, tegenMuur: g.soort !== 'bij' || langsMuur(W, g) }), h = { ...g, m, ruine: g.erf === W.zaal && g.soort !== 'bij' ? { staat: 1 } : null, berg: W.geul?.has(g.id) ? g.boven - g.vloer : 0 };
    const deel = g.omzet === 1.5 && g.soort === 'huis' ? g.deel || deelVan(g) : null; const bouwt = o.bouw?.id === g.id ? o.bouw.stand : 99; if (bouwt < 16) uit.push({ g, st: huisWerf(W, g, bouwt, { deel, top: deel?.top, deurU: g.deur.zijde === 'v0' ? g.deur.plaats : null, erf }), stand: 99 });
    if (g.omzet >= 2) { if (g.soort !== 'bij' && g.aanbouw.travee) uit.push({ g, st: los(g, 'travee', { peil: g.peil }) }); if (g.soort !== 'bij' && g.aanbouw.loggia) uit.push({ g, st: los(g, 'loggia', { peil: g.peil, diep: 1.2 }).filter(s => s.t !== 'voet') }); continue; }
    if (plaatsVoorOpslag(g, m, erf)) m.opslag = 1; const kk = n => Math.abs(Math.sin(g.zaad * 5.371 + n * 9.73) * 9137.13) % 1; if (m.loggia && g.soort !== 'bij') galerij(g, m, kk);
   
    const oud = kk(3); if (g.soort !== 'bij' && oud > .55 && !m.hap && !m.opslag) m.nieuwRiet = kk(4) < .5 ? 1 : m.vakken - 1;
    if (g.soort === 'bij') h.omzet = 0; else if (deel) h.omzet = kk(6) < .5 ? 0 : 1; else if (g.omzet === 0 && g.zaad % 3 === 0 && W.fase > 1) h.omzet = .5;   // hier en daar staat al vroeg een tweede stenen muur (Thomas 22 dec)
    // staan twee daken te dicht bij elkaar, dan eindigt het riet van beide gelijk met de voet
    if (voeten.some(q => q !== g && Math.hypot(q.x - g.x, q.z - g.z) < 14 && overlapt(hoek4(h), hoek4({ ...q, m: matenVan({ ...q, tegenMuur: q.soort !== 'bij' || langsMuur(W, q) }) })))) m.kop = g.soort === 'bij' ? 0 : .3;
    // uitbreiding (voet.uitbreiding = { vorm, zijde, dekking, oud: 'riet'|'nieuw', stand }): eerst komt het nieuwe deel, het oude blijft staan tot het later (of nooit) aan de beurt is
    const ub = g.soort !== 'bij' && (g.uitbreiding || o.uitbreiding?.[g.id]); let basis = h; if (ub && !deel) { const opt = { zijde: ub.zijde, dekking: ub.dekking, L: ub.L, erf: ub.erfdiepte, peil: g.peil }; if (ub.stand === 0) uit.push({ g, st: klaarleg(h, ub.vorm, opt) }); else { const B = breidUit(h, ub.vorm, opt); uit.push({ g, st: eenHelling(B.nieuw, { peil: g.peil }), stand: ub.stand ?? 99, nieuw: 1 }); if ((ub.stand ?? 9) > 1.9) basis = B.oud; if (ub.vorm === 'haaks') uit.push({ g, st: goot(h, opt) }); if (ub.oud === 'nieuw') { uit.push({ g, st: eenHelling(vernieuw(h, ub.vorm, opt), { peil: g.peil }), stand: ub.standOud ?? 99, nieuw: 1 }); if ((ub.standOud ?? 9) > 1) continue; } } }
    const r = deel ? restVan(h, deel) : basis; if (deel && bouwt < 14) r.m.zonderLijst = 1; const st = rietHuis(r, { peil: g.peil }).filter(s => (s.t !== 'voet' || s.top < g.vloer - .001) && !(s.rol === 'goot' && W.grond && W.grond((s.a[0] + s.b[0]) / 2, (s.a[2] + s.b[2]) / 2) < s.a[1] - .5));   // geen goot waar de helling wegvalt
    huisraad(g, r.m === m ? m : { ...m, loggia: 0 }, st); uit.push({ g, h: r, st, oud: W.fase === 1 ? oud * 1.4 : oud * 4.99, stand: bouwt >= 10 ? 99 : bouwt }); }
  return uit;
}

export const hout = { kleuren, vlakken(W, o = {}) { const V = new Vlakken(); for (const { g, st, stand, oud = 2 } of bouwsels(W, o)) { const riet = s => s.rol === 'riet' || s.rol === 'nokrol'; V.data = { id: g.id }; vul(V, st.filter(s => !riet(s)), K, stand ?? 99); for (const s of st) if (riet(s)) { V.data = { id: g.id, kleur: RIETKLEUR[s.nieuw ? 0 : Math.floor(oud)] }; vul(V, [s], K, stand ?? 99); } } return V.groep; }, deel: true };   // deel: omzet 1.5 (een deel in steen, de rest onder riet) tekent deze module zelf
