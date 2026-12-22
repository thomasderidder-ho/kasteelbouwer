/* Kasteelbouwer – hout en riet op de gedeelde dorpssokkel (sokkelplan.js). Zuivere data, zonder three.js.
   De sokkel levert terrein, paden, erven en voeten; hier komt per voet wat van hout, leem en riet is:
   omzet 0 = houtskelet tegen een stenen rugmuur met schoorsteen, .5 = ook de kop aan de weerkant in steen, 1 = alle muren steen onder riet,
   2 = steen (steen-op-sokkel.js); dan blijven alleen de houten galerij en het schuurtje. */
import { matenVan, rietHuis, los, dakVan } from './riethuis.js';
import { Vlakken, vul } from './nederzetting-vlak.js';
import { inVeelhoek, naarWereld, overlapt } from './nederzetting.js';
import { piste } from './piste-nederzetting.js';

const GROEP = { riet: 'riet', nokrol: 'rietnok', nokstok: 'hout', sokkel: 'steen', vloer: 'erf', plaatsteen: 'steen', rugmuur: 'keer', ruine: 'keer', muur: 'keer', schouw: 'steen', schouwsteen: 'steen', deksteen: 'steen', haard: 'steen', goot: 'steen', wand: 'leem', kruik: 'klei', deur: 'deur' };
const kleuren = Object.fromEntries(['riet', 'rietnok', 'hout', 'steen', 'erf', 'leem', 'kalk', 'scherm', 'vlecht', 'bed', 'blad'].map(k => [k, piste.kleuren[k]]));
kleuren.leem = { ...kleuren.leem, materiaal: '#b79b78' }; kleuren.deur = { ...kleuren.hout, materiaal: '#b08a5c' }; kleuren.klei = { grijs: '#a19c94', materiaal: '#a8704c' };
for (const k of ['steen', 'keer']) kleuren[k] = { ...kleuren.steen, patroon: undefined, stof: k === 'keer' ? 'keermuur' : 'sokkel' };   // zelfde gestapelde steen als de dorpssokkel
const K = s => ({ c: s.groep || GROEP[s.rol] || 'hout', m: 0 });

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

export function bouwsels(W, o = {}) {
  const uit = [], hoek4 = h => { const d = dakVan(h); return [[d.u0, d.v0], [d.u1, d.v0], [d.u1, d.v1], [d.u0, d.v1]].map(([u, v]) => naarWereld(h, u, v)); };
  // de galerij komt er meestal later bij: tot dan ligt de stoep open en zakt het riet laag, met een hap boven de deur
  const later = q => q.soort === 'huis' && q.omzet < 1 && Math.abs(Math.sin(q.zaad * 3.917 + 1.3) * 7919.7) % 1 < [0, .75, .5, .3][W.fase || 3], voeten = W.voeten.map(q => later(q) ? { ...q, aanbouw: { ...q.aanbouw, loggia: 0 } } : q);
  for (const g of voeten) { const erf = W.erven.find(e => e.id === g.erf), m = matenVan({ ...g, tegenMuur: g.soort !== 'bij' || langsMuur(W, g) }), h = { ...g, m, ruine: g.erf === W.zaal && g.soort !== 'bij' ? { staat: 1 } : null, berg: W.geul?.has(g.id) ? g.boven - g.vloer : 0 };
    if (g.omzet >= 2) { if (g.soort !== 'bij' && g.aanbouw.travee) uit.push({ g, st: los(g, 'travee', { peil: g.peil }) }); if (g.soort !== 'bij' && g.aanbouw.loggia) uit.push({ g, st: los(g, 'loggia', { peil: g.peil, diep: 1.2 }).filter(s => s.t !== 'voet') }); continue; }
    if (plaatsVoorOpslag(g, m, erf)) m.opslag = 1; const kk = n => Math.abs(Math.sin(g.zaad * 5.371 + n * 9.73) * 9137.13) % 1; if (m.loggia && g.soort !== 'bij') galerij(g, m, kk);
    const oud = kk(3); if (g.soort !== 'bij' && oud > .55 && !m.hap && !m.opslag) m.nieuwRiet = kk(4) < .5 ? 1 : m.vakken - 1;
    if (g.soort === 'bij') h.omzet = 0; else if (g.omzet === 0 && g.zaad % 3 === 0 && W.fase > 1) h.omzet = .5;   // hier en daar staat al vroeg een tweede stenen muur (Thomas 22 dec)
    // staan twee daken te dicht bij elkaar, dan eindigt het riet van beide gelijk met de voet
    if (voeten.some(q => q !== g && Math.hypot(q.x - g.x, q.z - g.z) < 14 && overlapt(hoek4(h), hoek4({ ...q, m: matenVan({ ...q, tegenMuur: q.soort !== 'bij' || langsMuur(W, q) }) })))) m.kop = g.soort === 'bij' ? 0 : .3;
    const st = rietHuis(h, { peil: g.peil }).filter(s => (s.t !== 'voet' || s.top < g.vloer - .001) && !(s.rol === 'goot' && W.grond && W.grond((s.a[0] + s.b[0]) / 2, (s.a[2] + s.b[2]) / 2) < s.a[1] - .5));   // geen goot waar de helling wegvalt
    huisraad(g, m, st); uit.push({ g, h, st, oud: W.fase === 1 ? oud * 1.4 : oud * 4.99, stand: o.bouw?.id === g.id ? o.bouw.stand : 99 }); }
  return uit;
}

export const hout = { kleuren, vlakken(W, o = {}) { const V = new Vlakken(); for (const { g, st, stand, oud = 2 } of bouwsels(W, o)) { const riet = s => s.rol === 'riet' || s.rol === 'nokrol'; V.data = { id: g.id }; vul(V, st.filter(s => !riet(s)), K, stand ?? 99); for (const s of st) if (riet(s)) { V.data = { id: g.id, kleur: RIETKLEUR[s.nieuw ? 0 : Math.floor(oud)] }; vul(V, [s], K, stand ?? 99); } } return V.groep; } };
