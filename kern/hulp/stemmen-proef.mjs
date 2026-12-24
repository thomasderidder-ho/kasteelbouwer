/* Proef zonder scherm: node kern/hulp/stemmen-proef.mjs [minuten]. Laat bewoners een uur lang druk praten en kijkt na: hoeveel stilte er is, of niets te vroeg terugkomt, of elk zijn eigen stem houdt en of het seizoen klopt. */
import { maakStemmen, STEM, HERHAAL } from '../js/jaar1/stemmen.js';
import { PAK } from '../js/stemlijst.js';
import { nieuw } from '../../ronde/js/jaar.js';
import { readFileSync } from 'node:fs';
let z = 7; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647, MIN = +(process.argv[2] ?? 60), fout = [];
for (const p in PAK) { const n = readFileSync(new URL(`../geluid/stemmen/${p}.mp3`, import.meta.url)).length, l = PAK[p].at(-1); if (l[2] + l[3] !== n) fout.push('pak klopt niet: ' + p); PAK[p].forEach(q => { if (q[1][0] !== '!' && !STEM[q[1]]) fout.push('onbekende soort ' + q[1]); }); }
function ronde(naam, sz, keuze, bewaar, fase = 'uitvoeren') {
  let t = 0; const klok = { t0: ronde.t ?? 0 }, S = maakStemmen(() => {}, () => 2, rnd, { nu: () => klok.t0 + t / 60, bewaar, aan: true }), R = nieuw(1), ALLES = [], wie = [...R.wie, ...R.kinderen]; wie.forEach((w, i) => { w.x = (i % 5) * 2; w.z = i >> 2; }); Object.assign(R, { sz, nu: sz, fase, t: .3, vuur: { x: 4, z: 1 }, samen: { stem: [], spel: [{ soort: 'tik', kids: R.kinderen.slice(0, 3) }, { soort: 'zand', kids: R.kinderen.slice(3) }] } });
  for (; t < MIN * 60; t += .1) { for (const [soort, kans, van, tot, duur] of keuze) if (rnd() < kans * .1) { const w = van + Math.floor(rnd() * (tot - van)); R.samen.stem.push({ soort, wie: w, w: wie[w], duur: duur * (.8 + rnd() * .4) }); } S.stap(R, t, { x: 4, y: 6, z: 8 }); if (S.gehoord.length && S.gehoord.at(-1) !== ALLES.at(-1)) ALLES.push(S.gehoord.at(-1)); }
  const zin = {}, op = {}; let spraak = 0, eind = 0, over = 0; const soorten = {};
  for (const g of ALLES) { const m = g.t / 60; spraak += g.duur; soorten[g.soort] = (soorten[g.soort] ?? 0) + 1; if (g.t < eind) over++; eind = g.t + g.duur; const moet = STEM[g.soort].moet; if (op[g.id] != null && m - op[g.id] < (moet ?? HERHAAL.eigen) - .01) fout.push(`${naam}: ${g.id} al terug na ${(m - op[g.id]).toFixed(1)} min`); if (!moet && g.soort !== 'neurie' && zin[g.zin] != null && m - zin[g.zin] < HERHAAL.zin - .01) fout.push(`${naam}: zin ${g.zin} al terug`); op[g.id] = m; zin[g.zin] = m; const [p, i] = g.id.split('.'), q = PAK[p][i]; if (g.soort !== 'neurie' && q[0] !== g.wie) fout.push('verkeerde stem'); if (q[6] && q[6] !== ['groei', 'oogst', 'droog', 'zaai', 'regen', 'bloei'][sz]) fout.push('verkeerd seizoen'); }
  if (over) fout.push(`${naam}: ${over} keer door elkaar`); ronde.t = (ronde.t ?? 0) + MIN; console.log(`${naam}: ${ALLES.length} uitingen in ${MIN} min, ${Object.keys(op).length} verschillende, ${(100 * spraak / MIN / 60).toFixed(1)} % van de tijd spraak`, JSON.stringify(soorten)); return ALLES;
}
const lade = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
ronde('dag, oogst', 1, [['praat', .5, 0, 12, 4], ['spel', .25, 12, 17, 2], ['groet', .05, 0, 12, 1], ['lach', .05, 0, 12, 1.5], ['neurie', .02, 0, 12, 7]], lade);
ronde('avond, regen', 4, [['vertel', .2, 0, 12, 5], ['praat', .3, 0, 12, 4], ['neurie', .03, 0, 12, 7]], lade, 'avond');
ronde('raad, bloei', 5, [['raad', .3, 0, 12, 4]], lade, 'raad');
ronde('storm', 4, [['schrik', .3, 0, 12, 1.2], ['praat', .3, 0, 12, 4]], lade, 'storm');
{ const S = maakStemmen(() => fout.push('uit, maar toch een stem'), () => 0, rnd, { bewaar: null, aan: false }), R = { sz: 0, samen: { stem: [{ soort: 'praat', wie: 0, w: { x: 0, z: 0 }, duur: 4 }] } }; S.stap(R, 1, { x: 0, y: 0, z: 0 }); if (R.samen.stem.length) fout.push('uit: lijst loopt vol'); }
console.log(fout.length ? 'FOUT\n' + [...new Set(fout)].slice(0, 20).join('\n') : 'alles in orde'); process.exit(fout.length ? 1 : 0);
