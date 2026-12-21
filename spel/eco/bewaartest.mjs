// Toets van bewaar.js: speel, bewaar, laad, en speel daarna beide verder. Beide dorpen moeten exact gelijk blijven.
// node spel/eco/bewaartest.mjs [eiland=11] [seizoenen voor=10] [seizoenen na=12]
import { generateWorld, resourceMap, plekScore } from '../../wereld/js/world.js';
import * as E from './eco.js';
import * as BW from './bouw.js';
import * as SP from './spel.js';
import * as BV from './bewaar.js';
import { verrijk } from './plekken.js';
const [EIL = '11', VOOR = '10', NA = '12'] = process.argv.slice(2);
const w = generateWorld(+EIL, { natuur: true }), r = verrijk(w, resourceMap(w));
const kand = []; for (let i = 0; i < w.N; i++) { const p = plekScore(w, r, i); if (p.score > -1e9) kand.push([i, p.score]); } kand.sort((a, b) => b[1] - a[1]);
const s = SP.nieuwDorp(w, r, kand[0][0], +EIL);
const plaats = (s, soort) => { const c = SP.dichtstePlek(s, soort, {}); if (c >= 0) BW.plan(s, soort, [c], { toch: true }); };
for (const x of ['houthakker', 'leemput', 'hut', 'hut', 'hut']) plaats(s, x);
const seizoen = (s, k) => { if (k % 3 === 0) plaats(s, s.mensen > 25 && s.gebouwen.huis ? 'huis' : 'hut'); if (k % 5 === 1) plaats(s, 'akker'); if (k % 7 === 2) plaats(s, 'put');
  const vrij = Math.max(0, E.vrijeArbeid(s)); for (let d = 0; d < BW.DAGEN; d++) SP.speeldag(s, vrij); SP.seizoenEinde(s, { bewoners: true }); };
for (let k = 0; k < +VOOR; k++) seizoen(s, k);
// halverwege een seizoen bewaren, zoals in het spel (na een dag)
const vrij0 = Math.max(0, E.vrijeArbeid(s)); for (let d = 0; d < 5; d++) SP.speeldag(s, vrij0);
if (process.env.GROOT) { const o = BV.inpakken(s); console.log("bij bewaren", Object.entries(o).map(([k, x]) => [k, Math.round((JSON.stringify(x)?.length || 0) / 1024)]).filter(x => x[1] > 2)); }
const t0 = performance.now(), pak = JSON.stringify(BV.inpakken(s)), t1 = performance.now();
const gz = (await import('zlib')).gzipSync(pak).length; console.log('gzip kB', Math.round(gz / 1024));
const s2 = BV.uitpakken(w, r, JSON.parse(pak)), t2 = performance.now();
const kijk = s => JSON.stringify({ ...BV.inpakken(s) });
const gelijk0 = kijk(s) === kijk(s2);
for (const x of [s, s2]) { for (let d = 5; d < BW.DAGEN; d++) SP.speeldag(x, vrij0); SP.seizoenEinde(x, { bewoners: true }); }
for (let k = +VOOR; k < +VOOR + +NA; k++) { seizoen(s, k); seizoen(s2, k); }
const a = kijk(s), b = kijk(s2);
let verschil = ''; if (a !== b) { const A = JSON.parse(a), Bb = JSON.parse(b); for (const k of Object.keys(A)) if (JSON.stringify(A[k]) !== JSON.stringify(Bb[k])) verschil += k + ' '; }
console.log(JSON.stringify({ grootte_kB: Math.round(pak.length / 1024), inpakken_ms: Math.round(t1 - t0), uitpakken_ms: Math.round(t2 - t1), meteenGelijk: gelijk0, naVerderSpelenGelijk: a === b, verschil, mensen: [s.mensen, s2.mensen], jaar: s.jaar }));
if (process.env.GROOT) { const o = BV.inpakken(s); const l = []; const loop = (x, p) => { const n = JSON.stringify(x)?.length || 0; if (n > 8000 && x && typeof x === 'object' && !x.$t && !Array.isArray(x)) for (const k of Object.keys(x)) loop(x[k], p + '.' + k); else if (n > 8000) l.push([p, Math.round(n / 1024), x.$t || '', x.a ? 'vol' : x.i ? 'ijl' : '']); }; loop(o, 's'); console.log(l); }
if (process.env.GROOT) { const o = BV.inpakken(s); console.log(Object.entries(o).map(([k, x]) => [k, Math.round((JSON.stringify(x)?.length || 0) / 1024)]).filter(x => x[1] > 2).sort((a, b) => b[1] - a[1])); }
