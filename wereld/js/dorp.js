/* Kasteelbouwer – het dorpsmodel als één geheel: de sokkel (sokkelplan.js) met daarop per voet een woning van hout of van steen.
   Zuivere data, zonder three.js. De schil (model.js) vraagt vlakken, info, bewerkingen en camera's. */
import { maakSokkelplan, STEEN, UITVOERING } from './sokkelplan.js';
import { sokkelVlakken } from './sokkel-beeld.js';
import { MOD, S } from './hellingdorp.js';

export function maakDorp({ hoogte, zaad = 1, hout = null, steen = null }) { const SP = maakSokkelplan({ hoogte, zaad });
  function vlakken(st, o) { if (o.bouw) st = { ...st, omzet: { ...st.omzet, [o.bouw.id]: o.bouw.stand >= 10 ? 2 : o.bouw.omzet ?? 0 } }; const D = SP.raster(st, o); if (o.modus === 'sokkel') return sokkelVlakken(SP, D); 
    const D2 = steen ? steen.opSokkel(SP, D, o) : D, G = sokkelVlakken(SP, D2, { wit: o.wit, steen }); if (hout) { const W = SP.wereld(st, o), P = D.plan, H = hout.vlakken({ ...W, grond: SP.grond, zaal: P.ruine?.zaal.id, geul: new Set(D.voeten.filter(g => g.kant === 'v0' && D.soort[(g.v0 + g.dv + 2) * P.nu + Math.round(g.u0 + g.du / 2)] === S.LAND).map(g => g.id)) }, o); for (const k in H) G['h:' + k] = H[k]; } return G; }
  function cameras(st, o) { o = { ...o, fase: 3, bouw: null }; const D = SP.raster(st, o), P = D.plan, W = (l, b, y) => { const [x, z] = SP.buiten(l, b); return [x, y, z]; }, L = D.erven.map(e => SP.lokaal(...P.punt((e.u0 + e.u1) / 2, (e.v0 + e.v1) / 2)).concat(e.y)), kern = L.filter((_, i) => !P.KAV.get(D.erven[i].id).los), m = (l, q) => l.reduce((s, p) => s + p[q], 0) / (l.length || 1), y0 = P.plein[0].peil, br = D.brug ? [SP.KL(0), 0, D.brug.y] : [19, 0, y0];
    const boven = (p, h = 2) => { const g = SP.grond(p[0], p[2]) + h; if (p[1] < g) p[1] = g; return p; }, c = [m(kern, 0), m(kern, 1), m(kern, 2)], C = {};
    C.overzicht = { van: boven(W(c[0] - 30, c[1] - 70, y0 + 44)), naar: W(c[0] + 1, c[1] - 5, c[2] - 3), fov: 44 };
    C.rivier = { van: boven(W(c[0] + 30, -50, SP.waterpeil(c[0] + 30) + 5)), naar: W(c[0] - 2, 4, y0 + 1), fov: 48 };
    C.brug = { van: boven(W(br[0] - 2.5, br[1] - 18, br[2] + 1), .6), naar: W(br[0] - .5, br[1] + 1, br[2] - 1.2), fov: 40 };
    { const p = P.punt((P.ruine.toren.u0 + P.ruine.toren.u1) / 2, P.ruine.toren.v0), [l, b] = SP.lokaal(...p), y = P.ruine.toren.peil; C['ruïne'] = { van: boven(W(l - 14, b - 20, y + 10)), naar: W(l, b + 6, y + 3), fov: 46 }; }
    { const p = P.plein[0], a = P.punt(p.u0 - 14, p.v0 + 2), n = P.punt(p.u1 + 4, p.v0 + 8); C.dorpsas = { van: [a[0], y0 + 1.75, a[1]], naar: [n[0], y0 + 1.6, n[1]], fov: 66 }; }
    { const q = P.los[0].kavel, e = D.erven.find(k => k.id === q.id); if (e) { const [l, b] = SP.lokaal(...P.punt((q.u0 + q.u1) / 2, q.v0 + 8)); C.boerderij = { van: boven(W(l - 8, b - 24, e.y + 12)), naar: W(l + 4, b, e.y), fov: 46 }; } }
    { const t = D.trappen.find(q => q.k === 0) || D.trappen[0], q = P.plein[0], [l, b] = SP.lokaal(...P.punt((q.u0 + q.u1) / 2, q.v0 + 8)); C.plein = { van: boven(W(l - 7, b - 17, q.peil + 7.5)), naar: W(l - 1, b + 1, q.peil + 1.6), fov: 50 }; if (t) { const [m, n] = SP.lokaal(...P.punt((t.u0 + t.u1) / 2, t.v0)); C.trap = { van: boven(W(m - 5, n - 11, t.y0 + 6)), naar: W(m, n + 3, t.y0 + 1.4), fov: 48 }; } }
    C['van boven'] = { van: W(c[0], c[1] - 1, y0 + 112), naar: W(c[0], c[1], y0), fov: 42 };
    return C; }
  return { SP, voorstel: SP.voorstel, vlakken, cameras, STEEN, UITVOERING, bewerk: SP.bewerk, info: (st, o, id) => { const I = SP.info(st, o, id); if (I?.voet && o.modus === 'dorp') { const g = I.voet; I.kan = [...(g.soort !== 'bij' && hout && steen ? ['bouw'] : []), ...(g.omzet === 2 && g.l >= 10 && g.soort !== 'bij' ? [g.laag ? 'laagEraf' : 'laagErbij'] : []), ...(g.omzet < 2 ? ['steen'] : []), ...(g.omzet > 0 ? ['hout'] : []), ...I.kan]; Object.assign(I.namen, { bouw: '▶ Toon hoe het gebouwd wordt', steen: g.omzet ? 'Dak ombouwen' : 'Muren in steen', hout: 'Stap terug', laagErbij: '+ Verdieping', laagEraf: '− Verdieping' }); } return I; }, grond: SP.grond, binnen: SP.binnen, midden: SP.midden }; }
