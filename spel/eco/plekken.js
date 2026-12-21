/* plekken: per wereld de beste plek per soort water, plus een kustplek en een droge hoogvlakte */
export function plekken(w, r) {
  const soort = { rivier: [], bron: [], bedding: [], kust: [], droog: [] };
  for (let i = 0; i < r.N; i++) {
    if (!r.bouwbaar[i] || r.helling[i] > 1) continue; const x = i % r.W, y = i / r.W | 0; if (x < 25 || y < 25 || x > r.W - 25 || y > r.H - 25) continue;
    let g = 0, n = 0; for (const j of w.nb[i]) { g += r.grond[j]; n++; } const sc = g / n + r.water[i];
    const ws = r.waterSoort[i]; let zee = false; for (let d = -12; d <= 12 && !zee; d += 4) for (let e = -12; e <= 12 && !zee; e += 4) { const k = (y + e) * r.W + x + d; if (r.zee[k]) zee = true; }
    if (zee) soort.kust.push([i, sc]); else if (ws === 3) soort.rivier.push([i, sc]); else if (ws === 2) soort.bron.push([i, sc]); else if (ws === 1) soort.bedding.push([i, sc]); else if (r.hoogte[i] > .4) soort.droog.push([i, sc]);
  }
  return Object.entries(soort).filter(([, a]) => a.length).map(([k, a]) => [k, a.sort((p, q) => q[1] - p[1])[Math.min(a.length - 1, 3)][0]]);
}

/* de grondstoffenkaart aanvullen met wat de wegen nodig hebben (voorstel aan de wereldbouwer om dit zelf te leveren) */
import { K, TREES } from '/mnt/project-files/kasteel/wereld/js/world.js';
import { uitgangen } from './wegen.js';
export function verrijk(w, r) {
  // de wereld levert lev, rivier en stroom nu zelf; anders rekenen we ze uit
  if (!r.lev) r.lev = w.lev;
  if (!r.rivier) { r.rivier = new Uint8Array(r.N); for (let i = 0; i < r.N; i++) r.rivier[i] = w.kind[i] === K.RIVIER ? 1 : 0; }
  if (!r.stroom) { r.stroom = new Float32Array(r.N); for (let i = 0; i < r.N; i++) r.stroom[i] = w.vel ? w.vel[i] : 0; }
  // op het eiland zijn de landingsplaatsen de poorten naar de wereld; zonder die lijst de rand van de kaart
  if (!r.dekking) r.dekking = dekking(w, r);
  r.uitgang = r.landingen?.length ? r.landingen.map(l => typeof l === 'number' ? l : l.cel ?? l.cell ?? l.i) : uitgangen(r); return r;
}

/* dekking: dicht struikgewas (maquis) waar wild zich schuilhoudt. Voorstel aan de wereldbouwer om dit zelf te leveren. */
const DEK = new Set(['struik', 'kussen', 'jeneverbes', 'mastiek', 'brem', 'steeneik', 'kapper']);
function dekking(w, r) {
  const d = new Float32Array(r.N), C = 3, H = C * Math.sqrt(3) / 2;
  for (const t of w.trees) { if (!DEK.has(TREES[t.type])) continue; const y = Math.round(t.z / H), x = Math.round(t.x / C - .5 * (y & 1)); if (x < 0 || y < 0 || x >= r.W || y >= r.H) continue; d[y * r.W + x] += .35 * (t.s || 1); }
  const o = new Float32Array(r.N); for (let i = 0; i < r.N; i++) { let s = d[i] * 2, n = 2; for (const j of w.nb[i]) { s += d[j]; n++; } o[i] = Math.min(1, s / n * 2.2); }
  return o;
}
