/* Waar een geul of een muurtje zin heeft, en waarom. Leest enkel het land en de plannen, verandert niets.
   lijnPlekken(R, soort) geeft hoogstens 3 plekken, beste eerst: [{ punten: [[x, z], ...], x, z, tekst, reden, r }]. punten = de beste lijn, r = halve breedte van de zone in meter.
   lijnGoed(R, soort, punten) geeft { ok, zin, los }: ligt deze lijn in zo'n zone, en wat doet ze daar. los = een muurtje buiten de zone: het mag, maar het helpt niet.
   Een geul ligt aan de hoge kant van een hut of een zeil: het regenwater loopt er dan omheen. Een muurtje of een takkenril staat aan de kant waar de wind vandaan komt. Is er nog geen slaapzeil, dan komt de ril waar er vlak achter het meeste plaats is voor zeilen. */
import { hoogte } from './land.js';
import { WIND, waait, staatNat, hoger, achterMuur, wind, GRENS } from './elementen.js';
import { plekFout, langs, midden } from './kamp.js';
const RAND = 4, staat = (R, k) => R.plannen.filter(p => p.soort === k && !p.vernield), gepland = p => p.ploeg > 0; // wat al gepland is, beschermt straks mee: de volgende lijn hoort bij wat nog open ligt
/* hoeveel meter hoger het land rond een punt ligt */
function hoog(x, z, r) { let m = -9; const y = hoogte(x, z); for (let i = 0; i < 24; i++) { const a = i * .2618, h = hoogte(x + Math.sin(a) * r, z + Math.cos(a) * r) - y; m = Math.max(m, h); } return m; }
/* waar de wind vandaan komt, als hoek */
export const windkant = () => Math.atan2(WIND[0], WIND[1]);
const boog = (x, z, a, r, half, n = 9) => Array.from({ length: n }, (_, i) => { const b = a + half * (i / (n - 1) * 2 - 1); return [x + Math.sin(b) * r, z + Math.cos(b) * r]; });
/* een zacht gebogen lijn dwars op richting a, op afstand r */
const scherm = (x, z, a, r, l) => boog(x + Math.sin(a) * (r - l * 1.2), z + Math.cos(a) * (r - l * 1.2), a, l * 1.2, .42);
/* de eerste afstand waar de lijn mag liggen */
const eerste = (R, soort, L, maak) => { for (const [r, d] of L) { const punten = maak(r, d); /* met wat speling: korter maken of verschuiven mag niet meteen fout zijn */ if (!plekFout(soort, { punten }, R) && !plekFout(soort, { punten: maak(r - .7, d) }, R)) return punten; } return null; };
export function lijnPlekken(R, soort) {
  const uit = [], zet = (punten, tekst, reden) => { if (!punten) return; const [x, z] = punten[punten.length >> 1]; if (uit.every(q => Math.hypot(q.x - x, q.z - z) > 3.5)) uit.push({ punten, x, z, tekst, reden, r: RAND }); };
  if (soort === 'geul') {
    const N = new Set(staatNat(R, gepland)), H = [...N, ...staat(R, 'hut').filter(p => !N.has(p))].map(p => { const [x, z] = midden(p), [u, w] = hoger(x, z); return { x, z, nat: N.has(p), hut: p.soort === 'hut', a: Math.atan2(u, w), h: hoog(x, z, 7) }; }).sort((a, b) => b.nat - a.nat || b.h - a.h);
    for (const h of H) zet(eerste(R, soort, [4.6, 5.2, 6, 7].flatMap(r => [0, .4, -.4].map(d => [r, d])), (r, d) => boog(h.x, h.z, h.a + d, r, .95)), `Boven ${h.hut ? H.filter(q => q.hut).length > 1 ? 'een hut' : 'de hut' : 'een slaapzeil'}${h.nat ? ', hier loopt water' : h.h > 1 ? ', steil' : ''}`, `De geul leidt het regenwater rond ${h.hut ? 'de hut' : 'het zeil'}.`);
  } else if (soort === 'muur' || soort === 'ril') {
    const ril = soort === 'ril', het = ril ? 'de ril' : 'het muurtje';
    const a = windkant(), O = new Set(waait(R, gepland)), Z = staat(R, 'afdak').filter(p => !achterMuur(R, p.vorm.x, p.vorm.z, gepland)).sort((p, q) => O.has(q) - O.has(p)).map(p => [...midden(p), O.has(p)]), rij = r => [0, 1.2, -1.2, 2.4, -2.4].map(d => [r, d]);
    /* zeilen die bij elkaar staan, krijgen samen één muurtje */
    const G = []; for (const [x, z, open] of Z) { const g = G.find(g => g.open === open && Math.hypot(g.x - x, g.z - z) < 7); if (g) { g.x = (g.x * g.n + x) / (g.n + 1); g.z = (g.z * g.n + z) / (g.n + 1); g.n++; } else G.push({ x, z, n: 1, open }); }
    const naast = (x, z, l, L) => eerste(R, soort, L.flatMap(rij), (r, d) => scherm(x + Math.cos(a) * d, z - Math.sin(a) * d, a, r, l));
    for (const g of G.sort((p, q) => q.open - p.open || q.n - p.n)) zet(naast(g.x, g.z, g.n > 1 ? 9 : 6.5, ril ? [3.4, 4, 4.8, 5.6] : [3.8, 4.6, 5.4, 6.4, 7.4]), g.n > 1 ? `Voor ${g.n} slaapzeilen` : 'Voor een slaapzeil', g.open ? `Achter ${het} waait het zeil niet meer om.` : ril ? 'Achter de ril waait het minder.' : 'Achter het muurtje slapen we droger.');
    if (ril && !staat(R, 'afdak').length && !staat(R, 'ril').length) zet(kampRil(R, a), 'Aan de kant van de wind', 'Achter de ril kunnen we slapen zonder dat de zeilen omwaaien.');
    if (!achterMuur(R, R.vuur.x, R.vuur.z, gepland)) zet(naast(R.vuur.x, R.vuur.z, 6, [2.8, 3.4, 4.2, 5]), 'Voor het vuur', `Achter ${het} brandt het vuur trager.`);
  }
  return uit.slice(0, 3);
}
/* de eerste ril: tegen de wind in, met er vlak achter zoveel mogelijk vlakke grond voor slaapzeilen */
function kampRil(R, a) {
  let best = null; const V = R.vuur; for (const r of [8, 9.5, 11, 13, 15, 17]) for (const d of [0, 3, -3, 6, -6, 9, -9]) {
    const c = [V.x + Math.cos(a) * d, V.z - Math.sin(a) * d], P = scherm(...c, a, r, 9); if (plekFout('ril', { punten: P }, R)) continue; let n = 0;
    for (const s of [-3, 0, 3]) for (const t of [3, 4.5]) { const x = c[0] + Math.sin(a) * (r - t) + Math.cos(a) * s, z = c[1] + Math.cos(a) * (r - t) - Math.sin(a) * s; if (wind(x, z) > GRENS.wind && [0, .8, 1.57].some(h => !plekFout('afdak', { x, z, hoek: h }, R))) n++; }
    const punt = n * 3 - Math.abs(d) * .3 - r * .2; if (n && (!best || punt > best.punt)) best = { punt, P };
  } return best?.P ?? null;
}
/* staan alle muurtjes die helpen er al, dan ligt het voorstel op een vrije plek rond het kamp */
export function vrijeLijn(R, soort) { const K = R.kamp, a = windkant(); for (let r = 8; r < 26; r += 2) for (let i = 0; i < 16; i++) { const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .39, P = scherm(K.x, K.z, b, r, 6.5); if (!plekFout(soort, { punten: P }, R)) return P; } return null; }
const vanLijn = (x, z, L) => { let m = 1e9; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return m; };
export function lijnGoed(R, soort, punten, L = lijnPlekken(R, soort)) {
  const los = soort !== 'geul' ? { ok: true, los: true, zin: `Hier houdt ${soort === 'ril' ? 'de ril' : 'het muurtje'} geen wind tegen. Het mag wel.` } : null; /* een muurtje mag overal, het spel zegt wel eerlijk wat het doet */
  if (!L.length) return los || { ok: true, zin: '' }; const P = langs(punten, 1), q = L.map(l => ({ l, n: P.filter(([x, z]) => vanLijn(x, z, l.punten) <= l.r).length / P.length })).sort((a, b) => b.n - a.n)[0];
  return q.n >= .6 ? { ok: true, zin: q.l.reden } : los || { ok: false, zin: 'Hier helpt een geul niet. Leg ze in het groene stuk, boven een hut of een nat zeil.' };
}
