/* Natte laagtes en bermen: plaatsen waar het land zelf een andere vorm heeft. Zuivere data, zonder tekenwerk.
   Oordeel van Thomas (25-12): een bron is een langgerekte, drassige laagte van ongeveer 6 m, ingebed in de helling, nooit een rond gat of een bultje. Een vossenhol zit in een berm.
   - bron: grondwater komt boven waar de helling insnijdt. Aan de bergkant een lage kopwand met rotsen, daaronder de diepste plek; aan de dalkant een lage rand.
   - winter: dezelfde vorm, kleiner en ondieper. Enkel na veel regen staat er water in.
   - berm: een oude terrasrand. Van boven nauwelijks te zien, aan de dalkant een steile, begroeide wand.
   Lange as (u) dwars op de helling, v = bergop. e = 1 is de rand van de laagte. */
import { BRON1, PLEKKEN } from './jaar1/plekken.js';
import { EILAND } from './eilanden/nu.js';
import { klem, mix, glad, langs, RIVIER, JAAR1 } from './land.js';
import { NX, NZ, X0, Z0, X1, Z1 } from './maat.js';
import { zoekMeren } from './eilanden/vondsten.js';
/* gevonden met zoekBronnen (waterloop.js) op het reliëf van dit eiland */
export const BRONNEN = [...EILAND ? EILAND.bronnen : [[-106, -6], [14, -146], [-30, -78], [-86, 54]], ...JAAR1 ? BRON1 : []];
/* zo ver zakt het water van een volle winter tot een droge zomer (m); hoeveel daarvan gebeurt, hangt van het gesteente af (grondwater in waterloop.js) */
export const ZAKT = .55, waterstand = (k, grw) => k.y - ZAKT * klem(1 - grw);
const helling = (h, x, z, r) => { const gx = (h(x + r, z) - h(x - r, z)) / (2 * r), gz = (h(x, z + r) - h(x, z - r)) / (2 * r); return { s: Math.hypot(gx, gz), a: Math.atan2(gx, gz) /* bergop */ }; };
export const uv = (k, x, z) => { const dx = x - k.x, dz = z - k.z; return [dx * k.cos - dz * k.sin, dx * k.sin + dz * k.cos]; }, xz = (k, u, v) => [k.x + u * k.cos + v * k.sin, k.z - u * k.sin + v * k.cos];
/* grillige omtrek: 0 in het midden, 1 aan de rand */
export const omtrek = (k, u, v) => { const a = Math.atan2(v / k.B, u / k.L); return Math.hypot(u / k.L, v / k.B) * (1 + .09 * Math.sin(a * 2 + k.f) + .08 * Math.sin(a * 3 + k.f * 2) + .04 * Math.sin(a * 5 + k.f)); };
export const straal = (k, a) => { const c = Math.cos(a), s = Math.sin(a); return 1 / omtrek(k, c, s); };   // afstand tot de rand in de richting a (u, v)
export function maakLaagte(h, soort, x, z) { const g = helling(h, x, z, 2.5), f = x * 1.7 + z * 2.3, draai = soort === 'berm' ? 0 : .3 * Math.sin(f), a = g.a + draai, k = { soort, x, z, a, sin: Math.sin(a), cos: Math.cos(a), f, s: g.s };
  if (soort === 'berm') return Object.assign(k, { L: 3.6, B: 4.4, H: .95 }); const bron = soort === 'bron';
  Object.assign(k, { L: bron ? 3 : 2.5, B: bron ? klem(1.75 - .7 * g.s, 1.15, 1.6) : 1.05, diep: bron ? .42 : .3, kom: bron ? .4 : .06, r: 1.25 }); k.kopU = .55 * Math.sin(f * 3); k.kopV = k.B * .3;
  const dal = [-.5, 0, .5].reduce((q, u) => Math.min(q, h(...xz(k, u * k.L, -k.B * 1.05))), 1e9); k.y = Math.min(h(x, z) - .1, dal + (bron ? .2 : .12)); k.bodem = k.y - k.diep - k.kom; return k; }
/* de nieuwe hoogte van het land; h = de oude */
export function vormLaagte(k, h, x, z) { const [u, v] = uv(k, x, z);
  if (k.soort === 'berm') { if (Math.abs(u) > k.L + 1.2 || v > k.B + .5 || v < -2.6) return h; const w = glad(k.L + .9, k.L * .35, Math.abs(u) + .3 * Math.sin(v + k.f)), t = v + .28 * Math.sin(u * 1.1 + k.f); return h + k.H * w * (t > 0 ? glad(k.B, .15, t) : glad(-1.25, .05, t)); }
  const e = omtrek(k, u, v); if (e > 2.8) return h; const uit = 1 + (v > 0 ? .85 : 1.3), rand = k.y + .07 - .05 * glad(-.2, -.9, v / k.B); return mix(rand, h, glad(1.02, uit, e)) - (k.diep + .07) * glad(1.04, .5, e) - k.kom * glad(1.15, .25, Math.hypot(u - k.kopU, v - k.kopV) / (k.B * .62)); }
/* plaatsen voor de winterlaagtes en de vossenberm: rond elk kamp, vlak genoeg, weg van rivier, bomen en andere laagtes. planten = lijst uit plantdata.js */
export function zoekLaagtes(h, plekken, bronnen, planten, weg) { const L = [], al = bronnen.map(b => [...b, 14]); let zaad = 77; const r = () => { zaad = (zaad * 16807) % 2147483647; return zaad / 2147483647; }, hoog = (planten ?? []).filter(p => p.g < 2 && p.m > .3);
  plekken.forEach(P => { for (const [soort, n, van, tot, ruim] of [['winter', 2, .07, .24, 2.6], ['berm', 1, .1, .32, 3]]) for (let i = 0, q = 0; i < n && q < 1500; q++) { const d = 24 + r() * (q > 800 ? 50 : 26), a = r() * 6.283, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d, y = h(x, z); if (y < 3) continue; const s = helling(h, x, z, 2.5).s; if (s < van || s > tot || helling(h, x, z, 6).s > tot + .12 || al.some(([X, Z, m]) => Math.hypot(X - x, Z - z) < m) || weg(x, z)) continue; const in_ = hoog.filter(p => Math.hypot(p.x - x, p.z - z) < ruim + (p.g === 0 ? 1.6 : 0)); if (in_.length > (q > 800 ? 2 : 0) || in_.some(p => p.g === 0)) continue; L.push({ soort, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, kamp: P.id }); al.push([x, z, 13]); i++; } });
  return L; }

/* jaar 1: bronnen, winterlaagtes en bermen (laagtes.js). Planten die erin zouden staan, verdwijnen: ze houden hun nummer, want de regels tellen ermee */
export function graafLaagtes(land, planten) { const h0 = (x, z) => land.op(x, z), /* naast een meertje wordt niet gegraven: anders loopt het leeg */ nat = zoekMeren(land.H, NX, NZ, X0, Z0).flatMap(m => m.cel.map(c => [c % NX + X0, (c / NX | 0) + Z0])), bijMeer = (x, z) => nat.some(([a, b]) => Math.abs(a - x) < 9 && Math.abs(b - z) < 9), weg = (x, z) => { const q = langs(RIVIER, x, z); return q.d - q.v[1] < 9 || (land.padAf?.(x, z) ?? 9) < 5 || bijMeer(x, z); }, plaats = [...BRONNEN.filter(([x, z]) => !bijMeer(x, z)).map(([x, z]) => ({ soort: 'bron', x, z })), ...planten ? zoekLaagtes(h0, PLEKKEN, BRONNEN, planten, weg) : [] /* zonder lijst wordt er net een gebakken (plant-bak.mjs): de laagtes zoeken pas daarna hun plek */], L = land.laagtes = plaats.map(p => ({ ...maakLaagte(h0, p.soort, p.x, p.z), kamp: p.kamp }));
  for (const k of L) { const R = 7, x0 = Math.floor(k.x) - R, z0 = Math.floor(k.z) - R, nieuw = []; for (let z = z0; z <= z0 + 2 * R + 1; z++) for (let x = x0; x <= x0 + 2 * R + 1; x++) { const o = (z - Z0) * NX + x - X0; if (x < X0 || x > X1 || z < Z0 || z > Z1) continue; nieuw.push([o, vormLaagte(k, land.H[o], x, z)]); if (k.soort !== 'berm') { const e = omtrek(k, ...uv(k, x, z)); land.vak[o * 4] = Math.max(land.vak[o * 4], (k.soort === 'bron' ? 140 : 115) * glad(1.7, .8, e) /* onder 170: daarboven tekent de grond een grindbed zoals in de rivier */); } } for (const [o, y] of nieuw) land.H[o] = y; }
  land.kuilen = L.filter(k => k.soort !== 'berm'); const na = land.nabij; land.nabij = (x, z, m) => na(x, z, m) || land.kuilen.some(k => omtrek(k, ...uv(k, x, z)) < 1.5 + m / 2);
  (planten ?? []).forEach((p, i) => { if (i > 11 && L.some(k => { if (Math.abs(p.x - k.x) > 6 || Math.abs(p.z - k.z) > 6) return false; const [u, v] = uv(k, p.x, p.z); return k.soort === 'berm' ? Math.abs(u) < 1.7 && v > -2.8 && v < 1 : omtrek(k, u, v) < (p.g === 0 ? 1.8 : 1.25); })) p.m = p.sx = p.sy = .001; }); }
