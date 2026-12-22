/* Kasteelbouwer – wie er op en rond een bouwplaats loopt. Zuivere berekening: bouwplan(SP, staat, o) → null of
   { id, weg (zie aanvoer.js), werkers: [{ x, y, z, ang, werk, rol }], geleverd: ['steen', ..], naar: { soort: [x, y, z] } }. js/volk.js tekent en beweegt het. */
import { groeit } from './uitbreiding.js'; import { hellend } from './steen-op-sokkel.js'; import { huisWerf, uitWerf } from './hout-op-sokkel.js';
import { aanvoer } from './aanvoer.js';
import { deelVan } from './gezin.js';
import { isSokkel, sokkelWerf, zetStand } from './sokkelwerf.js';
import { sokkelVlakken } from './sokkel-beeld.js';

export function bouwplan(SP, st, o) { if (!o.bouw || o.bouw.stand >= 16) return null; if (isSokkel(o.bouw.id)) { const D = SP.raster(zetStand(st, o), o), w = sokkelWerf(D, sokkelVlakken(SP, D, {}), o); return w && { id: o.bouw.id, weg: w.weg, werkers: w.volk, geleverd: w.geleverd, naar: Object.fromEntries(w.plaatsen.map(p => [p.soort, [p.x, p.y, p.z]])) }; }
  const D = SP.raster(st, o), W = SP.wereld(st, o), g = W.voeten.find(q => q.id === o.bouw.id); if (!g) return null; const erf = W.erven.find(e => e.id === g.erf), deel = (o.bouw.omzet ?? g.omzet) === 1.5 ? g.deel || deelVan(g) : null, ub = o.bouw.uit ? groeit(g, W.fase || o.fase || 3) : null, w = ub ? uitWerf(W, g, o.bouw.stand, ub, erf) : huisWerf(W, g, o.bouw.stand, { deel, top: deel?.top, deurU: g.deur.zijde === 'v0' ? g.deur.plaats : null, erf, kop: o.bouw.stand >= 10 && hellend({ ...g, dekking: g.dorpsdak }) ? groeit({ ...g, omzet: 2 }, W.fase || o.fase || 3)?.zijde : null });
  return { id: g.id, weg: aanvoer(D, g.erf), werkers: w.volk, geleverd: w.geleverd, naar: Object.fromEntries(w.plaatsen.map(p => [p.soort, [p.x, p.y, p.z]])) }; }
