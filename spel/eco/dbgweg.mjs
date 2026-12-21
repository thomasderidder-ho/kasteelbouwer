import { generateWorld, resourceMap } from '/mnt/project-files/kasteel/wereld/js/world.js';
import * as E from './eco.js'; import * as WG from './wegen.js';
import { plekken, verrijk } from './plekken.js';
const w = generateWorld(8, { natuur: true }), r = resourceMap(w); verrijk(w, r);
console.log('uitgangen', r.uitgang.length);
for (const [soort, c] of plekken(w, r)) {
  const s = E.sticht(w, r, c, 1);
  const f = WG.reisveld(r, w.nb, s.W, c, 'voet', 400); let best = -1; for (const u of r.uitgang) if (best < 0 || f.d[u] < f.d[best]) best = u;
  const p = best >= 0 && f.d[best] < Infinity ? WG.pad(f.prev, best) : [];
  const riv = p.filter(i => r.rivier[i]), steil = p.filter((i, k) => k && Math.abs(r.lev[i] - r.lev[p[k - 1]]) > 1);
  const fe = WG.reisveld(r, w.nb, s.W, c, 'ezel', 400); let n = 0; for (let i = 0; i < r.N; i++) n += fe.d[i] < Infinity;
  console.log(soort, 'voet', f.d[best]?.toFixed(0), 'len', p.length, 'rivier', riv.length, 'stroom', riv.map(i => r.stroom[i].toFixed(2)).join(','), 'steil', steil.length, 'ezel bereik', n);
}
