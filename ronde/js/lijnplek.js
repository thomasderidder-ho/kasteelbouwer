/* Waar een geul of een muurtje zin heeft, en waarom. Leest enkel het land en de plannen, verandert niets.
   lijnPlekken(R, soort) geeft hoogstens 3 plekken, beste eerst: [{ punten: [[x, z], ...], x, z, tekst, reden, r }]. punten = de beste lijn, r = halve breedte van de zone in meter.
   lijnGoed(R, soort, punten) geeft { ok, zin }: ligt deze lijn in zo'n zone, en wat doet ze daar.
   Een geul ligt aan de hoge kant van een hut: het regenwater loopt er dan omheen. Een muurtje staat tussen de zee en wat het beschermt: daar komt de wind vandaan. */
import { hoogte, inZee, STRAND } from './land.js';
import { plekFout, langs, midden } from './kamp.js';
const RAND = 4, staat = (R, k) => R.plannen.filter(p => p.soort === k && !p.vernield);
/* de hoogste kant rond een punt: { a: richting, h: meter hoger } */
function hoog(x, z, r) { let sx = 0, sz = 0, m = -9; const y = hoogte(x, z); for (let i = 0; i < 24; i++) { const a = i * .2618, h = hoogte(x + Math.sin(a) * r, z + Math.cos(a) * r) - y; sx += Math.sin(a) * h; sz += Math.cos(a) * h; m = Math.max(m, h); } return { a: Math.atan2(sx, sz), h: m }; }
/* waar de wind vandaan komt: van de zee */
export function windkant(R) { let sx = 0, sz = 0; for (let i = 0; i < 32; i++) for (const r of [50, 80, 110]) { const s = Math.sin(i * .19635), c = Math.cos(i * .19635); if (inZee(R.kamp.x + s * r, R.kamp.z + c * r)) { sx += s; sz += c; } } return sx || sz ? Math.atan2(sx, sz) : Math.atan2(STRAND.x - R.kamp.x, STRAND.z - R.kamp.z); }
const boog = (x, z, a, r, half, n = 9) => Array.from({ length: n }, (_, i) => { const b = a + half * (i / (n - 1) * 2 - 1); return [x + Math.sin(b) * r, z + Math.cos(b) * r]; });
/* een zacht gebogen lijn dwars op richting a, op afstand r */
const scherm = (x, z, a, r, l) => boog(x + Math.sin(a) * (r - l * 1.2), z + Math.cos(a) * (r - l * 1.2), a, l * 1.2, .42);
/* de eerste afstand waar de lijn mag liggen */
const eerste = (R, soort, L, maak) => { for (const [r, d] of L) { const punten = maak(r, d); /* met wat speling: korter maken of verschuiven mag niet meteen fout zijn */ if (!plekFout(soort, { punten }, R) && !plekFout(soort, { punten: maak(r - .7, d) }, R)) return punten; } return null; };
export function lijnPlekken(R, soort) {
  const uit = [], zet = (punten, tekst, reden) => { if (!punten) return; const [x, z] = punten[punten.length >> 1]; if (uit.every(q => Math.hypot(q.x - x, q.z - z) > 3.5)) uit.push({ punten, x, z, tekst, reden, r: RAND }); };
  if (soort === 'geul') {
    const H = staat(R, 'hut').map(p => { const [x, z] = midden(p); return { x, z, ...hoog(x, z, 7) }; }).sort((a, b) => b.h - a.h);
    for (const h of H) zet(eerste(R, soort, [4.6, 5.2, 6, 7].flatMap(r => [0, .4, -.4].map(d => [r, d])), (r, d) => boog(h.x, h.z, h.a + d, r, .95)), H.length > 1 ? `Boven een hut${h.h > 1 ? ', steil' : ''}` : 'Boven de hut', 'Hier loopt het regenwater naar de hut. De geul leidt het eromheen.');
  } else if (soort === 'muur') {
    const a = windkant(R), Z = staat(R, 'afdak').map(p => midden(p)), rij = r => [0, 1.2, -1.2, 2.4, -2.4].map(d => [r, d]);
    /* zeilen die bij elkaar staan, krijgen samen één muurtje */
    const G = []; for (const [x, z] of Z) { const g = G.find(g => Math.hypot(g.x - x, g.z - z) < 7); if (g) { g.x = (g.x * g.n + x) / (g.n + 1); g.z = (g.z * g.n + z) / (g.n + 1); g.n++; } else G.push({ x, z, n: 1 }); }
    const naast = (x, z, l, L) => eerste(R, soort, L.flatMap(rij), (r, d) => scherm(x + Math.cos(a) * d, z - Math.sin(a) * d, a, r, l));
    for (const g of G.sort((p, q) => q.n - p.n)) zet(naast(g.x, g.z, g.n > 1 ? 9 : 6.5, [3.8, 4.6, 5.4, 6.4, 7.4]), g.n > 1 ? `Voor ${g.n} slaapzeilen` : 'Voor een slaapzeil', 'De wind en de regen komen van de zee. Achter het muurtje slapen we droger.');
    zet(naast(R.vuur.x, R.vuur.z, 6, [2.8, 3.4, 4.2, 5]), 'Voor het vuur', 'De wind komt van de zee. Achter het muurtje brandt het vuur trager.');
  }
  return uit.slice(0, 3);
}
const vanLijn = (x, z, L) => { let m = 1e9; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return m; };
export function lijnGoed(R, soort, punten, L = lijnPlekken(R, soort)) {
  if (!L.length) return { ok: true, zin: '' }; const P = langs(punten, 1), q = L.map(l => ({ l, n: P.filter(([x, z]) => vanLijn(x, z, l.punten) <= l.r).length / P.length })).sort((a, b) => b.n - a.n)[0];
  return q.n >= .6 ? { ok: true, zin: q.l.reden } : { ok: false, zin: soort === 'geul' ? 'Hier helpt een geul niet. Leg ze in het groene stuk, boven een hut.' : 'Hier houdt een muurtje niets tegen. Zet het in het groene stuk, tussen de zee en het kamp.' };
}
