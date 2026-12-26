// Het voordeel en het nadeel van het eiland (eilandaard.js) in de regels van jaar 1.
// steen en leem: de plek ligt echt dichter of verder (loopafstand vanaf het kamp). water: in de warme helft van het jaar (Oogsttijd en Droge tijd) haalt er één mens minder of meer water; daarbuiten telt enkel de afstand.
import { BRONNEN, BOMEN, PLANTEN, hoogte, helling, inBeek, binnen, totBeek } from './land.js';
import { route, lengte } from './wegen.js';
import { EILANDAARD } from './eilandaard.js';

export const AFSTAND = { steen: { dicht: [20, 27], ver: [58, 70] }, leem: { dicht: [20, 27], ver: [82, 100] } }; // meter lopen
const hier = () => EILANDAARD[(globalThis.__eiland ?? (typeof location === 'undefined' ? '' : new URLSearchParams(globalThis.__q ?? location.search).get('eiland')) ?? '').split('-')[0]] ?? null;

/* bij het opslaan van het kamp: waar liggen steen en leem? Het antwoord wordt bewaard in R.aard, zodat een spel van vroeger zijn eigen plaatsen houdt */
export function kiesAard(R) {
  const A = hier(); R.aard = null; if (!A) return; const L = {};
  for (const [mat, hoe] of [[A.goed, 'dicht'], [A.slecht, 'ver']]) if (AFSTAND[mat]) { const p = zoek(R, mat, AFSTAND[mat][hoe]); if (p) L[mat] = p; }
  R.aard = { goed: A.goed, slecht: A.slecht, plek: L }; zetAard(R);
}
export function zetAard(R) { for (const [mat, [x, z]] of Object.entries(R.aard?.plek ?? {})) Object.assign(BRONNEN.find(b => b.mat === mat), { x, z }); }
function zoek(R, mat, [van, tot]) {
  const K = R.kamp, b = BRONNEN.find(q => q.mat === mat), loop = (x, z) => lengte(route(R.net, K.x, K.z, x, z)), d0 = loop(b.x, b.z); if (d0 >= van && d0 <= tot && Math.hypot(b.x - K.x, b.z - K.z) > 16) return [b.x, b.z];
  const a0 = Math.atan2(b.x - K.x, b.z - K.z); let best = null;
  for (let r = tot; r > van * .55; r -= 3) for (let i = 0; i < 40; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .157, x = +(K.x + Math.sin(a) * r).toFixed(1), z = +(K.z + Math.cos(a) * r).toFixed(1); if (r < 18 || !binnen(x, z) || hoogte(x, z) < 1.3 || inBeek(x, z)) continue; const s = helling(x, z).s; if (s > (mat === 'leem' ? .32 : .55)) continue;
    if (BRONNEN.some(q => q !== b && Math.hypot(q.x - x, q.z - z) < 8) || BOMEN.some(q => Math.hypot(q.x - x, q.z - z) < 10) || PLANTEN.some(q => Math.hypot(q.x - x, q.z - z) < 2.6)) continue;
    const straf = (mat === 'leem' ? Math.min(40, totBeek(x, z)) * .05 + s * 4 : -Math.min(.4, s) * 6) + Math.abs(a - a0) * .4; if (best && straf >= best.straf) continue; // leem ligt laag en bij het water, stenen onder een helling
    const d = loop(x, z); if (d < van || d > tot) continue; best = { straf, x, z };
  }
  return best && [best.x, best.z];
}
/* zoveel waterdragers erbij of eraf, enkel in de warme helft van het jaar */
export const waterAard = R => !R.aard || R.sz !== 1 && R.sz !== 2 ? 0 : R.aard.goed === 'water' ? -1 : R.aard.slecht === 'water' ? 1 : 0;
