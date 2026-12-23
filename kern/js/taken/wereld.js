/* De bewoners in het echte kamp volgen het plan: wie een taak krijgt, stapt naar de plek ervan; tijdens het seizoen werkt hij er.
   Gebruikt het kamp zoals het is (speel.js), enkel de dagindeling van de mensen wordt hier vervangen. */
import * as THREE from 'three';
import { K } from '../kern.js';
import { Loper } from '../kamp/volk.js';
import { maakGang } from '../kamp/gang.js';
import { gangMens } from '../kamp/figuur.js';
import { VUUR, WEI, BRON, HAKBLOK, HAKKER, HART } from '../kamp/plan.js';
import { MENSEN, TAAK } from './model.js';
const SP = window.SP, g = K.land.raster.grof, h2 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/* bord = waar het bordje hangt (x, z, hoogte); wacht = waar de ploeg klaarstaat, met wat ze bekijken; werk = de ronde tijdens het seizoen: [x, z, houding, tellen, { tool, last op de weg ernaartoe }] */
export const PLEK = {
  geiten: { bord: [73.5, 100, 2.2], wacht: [66.6, 103], kijk: [WEI.x, WEI.z], werk: [[66.6, 103.4, 'hoeden', 40], [68, 105.4, 'hoeden', 30]] },
  eten: { bord: [53, 110.5, 1.6], wacht: [53.4, 109], kijk: [52, 112], werk: [[52, 112, 'rapen', 10], [47, 115, 'rapen', 12], [57, 105.6, 'staan', 3, { last: 'vis' }]] },
  vuur: { bord: [...VUUR, 2.3], wacht: [58.5, 104.4], kijk: VUUR, werk: [[58.5, 104.4, 'kneden', 40]] },
  hut: { bord: [66.6, 107.6, 3.3], wacht: [62.6, 105.6], kijk: [65.4, 107], werk: [[63, 105.4, 'vlechten', 16], [66, 103.9, 'hameren', 14, { tool: 'hamer', last: 'hout' }], [62.7, 107, 'stapelen', 12]] },
  afdak: { bord: [49.5, 92, 2.6], wacht: [51, 94.6], kijk: [49.5, 92], werk: [[51, 94.6, 'vlechten', 20], [48, 95, 'vlechten', 18, { last: 'takken' }]] },
  bouwhout: { bord: [43.5, 112.5, 1.8], wacht: [45.4, 112.4], kijk: BRON.hout, werk: [[BRON.hout[0] + 2, BRON.hout[1] - 1, 'hakken', 26, { tool: 'bijl' }], [48, 111, 'rapen', 3, { last: 'hout' }]] },
  knothout: { bord: [41, 104, 1.8], wacht: [43.4, 103.8], kijk: [36, 104], werk: [[37, 104.5, 'hakken', 18, { tool: 'bijl' }], [55, 108, 'rapen', 3, { last: 'hout' }]] },
  twijgen: { bord: [58.3, 88.6, 1.8], wacht: [57.6, 91], kijk: [58.3, 86.6], werk: [[56.4, 87.6, 'rapen', 14], [59, 96, 'rapen', 3, { last: 'takken' }]] },
  riet: { bord: [52.6, 84, 1.8], wacht: [53.4, 87], kijk: [46.5, 65.5], werk: [[47.5, 67, 'maaien', 20, { tool: 'sikkel' }], [53, 95, 'rapen', 3, { last: 'riet' }]] },
  brandhout: { bord: [HAKBLOK[0], HAKBLOK[1], 1.9], wacht: HAKKER, kijk: HAKBLOK, werk: [[...HAKKER, 'hakken', 30, { tool: 'bijl' }]] },
  akker: { bord: [64, 115, 1.6], wacht: [62.6, 112.8], kijk: [65, 116], werk: [[64.6, 114, 'zaaien', 12], [66, 116.4, 'graven', 14, { tool: 'spade' }]] },
  verkennen: { bord: [47, 87.6, 1.8], wacht: [48, 89.8], kijk: [20, 66], werk: [[24, 72, 'wijzen', 14], [16, 84, 'staan', 10]] },
};
/* vrije mensen rond het vuur en de oude boom; kinderen spelen */
const RUST = [[56.6, 105.2, 'staan'], [61.4, 105.5, 'praten'], [57, 101.6, 'praten'], [62, 103.6, 'staan'], [56, 103.4, 'staan'], [59.4, 100.7, 'praten'], [54.4, 105.6, 'staan'], [60.6, 106.4, 'praten'], [0, 0], [0, 0], [55.6, 101.4, 'staan'], [61.8, 101.8, 'zitten']];
export function maakWereld(M) {
  const V = SP.volk, G = { A: V.F.map((f, i) => new Loper(f, ...(RUST[i][2] ? RUST[i] : [60, 102]).slice(0, 2), V.weg)), dieren: V.dag(true).dieren, T: 1e12, lus: true }; SP.dagen[0] = SP.dagen[1] = G;
  const nu = () => SP.S.dagT % 900, was = [];
  /* nieuwe dagindeling vanaf dit ogenblik, vanaf waar iemand nu staat */
  function stuur(i, weg) { const a = G.A[i], t = nu(), s = a.op(t); a.S = []; a.i = 0; a.t = t; a.d = 0; a.x = s.x; a.z = s.z; a.ang = s.ang ?? a.ang; a.y = undefined; a.doe(.05, 'staan'); weg(a); const b = maakGang({ op: q => a.op(q + t) }, g, gangMens(a.f)); a.gang = { op: q => b.op(Math.max(0, q - t)) }; }
  const EIND = 1e5, plaats = (i, [x, z], n = 0, w = 1) => [x + (h2(i, 3) - .5) * 1.5 * w, z + (h2(i, 7) - .5) * 1.5 * w];
  function kind(i, a) { const L = [[64.4, 97.6], [54, 98.6], [57, 105.8], [66.4, 104.4], [52, 104], [60, 108]]; for (let n = 0; n < 60; n++) { const [x, z] = L[Math.floor(h2(n, i > 8 ? 5 : 5.2) * 6)]; a.naar(x + (i - 8.5) * .9, z, { ren: n % 3 === 1 }).doe(4 + 9 * h2(n, 9), n % 4 === 3 ? 'rapen' : 'spelen', { kijk: HART }); } a.doe(EIND, 'staan'); }
  function indeling(i) { const k = M.taakVan(i), loopt = M.fase === 'loopt', sleutel = MENSEN[i].kind ? 'kind' : (k || 'vrij') + loopt + (k ? M.ploeg(k).findIndex(m => m.id === i) : ''); if (was[i] === sleutel) return; const eerst = was[i] === undefined; was[i] = sleutel; const a = G.A[i], P = k && PLEK[k];
    if (eerst && P) { const p = plaats(i, P.wacht); a.x = p[0]; a.z = p[1]; } if (eerst) { a.S = []; a.doe(.01, 'staan'); }
    stuur(i, a => { if (sleutel === 'kind') return kind(i, a); if (!P) { const [x, z, w] = RUST[i]; a.naar(x, z).doe(EIND, w, { kijk: VUUR }); return; } const nr = M.ploeg(k).findIndex(m => m.id === i);
      if (!loopt) { const vast = TAAK[k].soort === 'vast', w = P.werk[0]; a.naar(...(k === 'brandhout' && !nr ? P.wacht : plaats(i, P.wacht, nr, k === 'vuur' ? .3 : 1.3))).doe(EIND, vast ? w[2] : 'staan', { kijk: P.kijk }); return; }
      for (let r = 0, n = nr; r < 24; r++, n++) { const [x, z, w, d, o = {}] = P.werk[n % P.werk.length], p = plaats(i + r * 13, [x, z], 0, k === 'brandhout' || k === 'vuur' ? .15 : 1.1); a.naar(...p, { last: o.last }).doe(d * (.8 + .4 * h2(i, r)), w, { tool: o.tool, kijk: k === 'brandhout' ? HAKBLOK : ['geiten', 'vuur', 'hut', 'afdak'].includes(k) || P.bouw ? P.kijk : [p[0] + 1, p[1] + .4] }); } a.doe(EIND, 'staan'); }); }
  const volg = () => MENSEN.forEach(m => indeling(m.id)); volg(); M.bij(volg);

  /* ---------- van wereld naar scherm ---------- */
  const v = new THREE.Vector3(), scherm = (x, y, z) => { v.set(x, y, z).project(K.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, voor: v.z < 1, ver: K.cam.position.distanceTo(v.set(x, y, z)) }; };
  const W = { G, stuur, nu, waar: i => { const s = G.A[i].op(nu()); return [s.x, s.z]; }, kop: i => { const [x, z] = W.waar(i), f = G.A[i].f; return scherm(x, g(x, z) + f.lengte + .3, z); }, lijf: i => { const [x, z] = W.waar(i); return scherm(x, g(x, z) + .9, z); }, punt: (x, z, h) => scherm(x, g(x, z) + h, z), bord: k => { const [x, z, h] = PLEK[k].bord; return scherm(x, g(x, z) + h, z); },
    /* wie staat er onder de vinger? */
    raak: (x, y, max = 34) => { let b = null; for (const m of MENSEN) { const p = W.lijf(m.id), d = Math.hypot(p.x - x, p.y - y); if (p.voor && d < max && (!b || d < b.d)) b = { id: m.id, d }; } return b?.id ?? null; },
    /* het beeld schuift op zodat het kamp vrij blijft van wat onderaan of links staat */
    ruimte: (dx, dy) => { K.cam.setViewOffset(innerWidth, innerHeight, dx, dy, innerWidth, innerHeight); K.vuil = true; },
    naar: (i, r = 13) => { const [x, z] = W.waar(i); Object.assign(K.D, { x, z, r }); K.vuil = true; }, naarPlek: (k, r = 17) => { const [x, z] = PLEK[k].bord; Object.assign(K.D, { x, z, r }); K.vuil = true; },
    thuis: meteen => { const smal = innerWidth < innerHeight, laag = innerHeight < 480; Object.assign(K.D, { x: 56, z: 101, r: smal ? 34 : laag ? 27 : 31, az: 122, el: 20 }); if (meteen) Object.assign(K.C, K.D); K.vuil = true; } };
  return W;
}
