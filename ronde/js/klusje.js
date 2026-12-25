// Alles is gedaan en de speler kan de avond laten komen: dan stelt het spel nog één klusje voor (Thomas, 25-12). Het hoeft niet.
// klusje(R, gehad) geeft { k, naam } of null. k: 'hulp' = de kinderen helpen, 'eten' of 'brand' = iemand die vrij is op pad sturen (doeKlusje).
// Wat iemand nog brengt, volgt de gewone regels: wie pas nu eten zoekt, vindt half zoveel (zwaarte.js).
import { ploegVrij, zetHaal, verdeel, brandt } from './jaar.js';
import { VERZAMEL, verzamelNu } from './eten.js';
import { HULP } from './speuren.js';
const LAATST = .75; // later vertrekken loont niet meer: dan is het avond voor ze terug zijn
const soortEten = R => VERZAMEL[R.wijze]?.q[R.sz] ? R.wijze : verzamelNu(R)[0];
export function klusje(R, gehad) {
  if (R.hulp && !R.hulp.klaar && !gehad.has('hulp')) return { k: 'hulp', naam: `${HULP[R.nu].wat} rapen`.replace('asperges rapen', 'asperges plukken') };
  if (R.t > LAATST || ploegVrij(R) < 1) return null; const w = soortEten(R), L = [];
  if (w && R.eters < VERZAMEL[w].vol && !gehad.has('eten')) L.push({ k: 'eten', naam: 'eten zoeken', over: R.eten });
  if (R.hout < 4 && !gehad.has('brand')) L.push({ k: 'brand', naam: 'brandhout halen', over: R.hout / brandt(R, R.sz + 1) }); // eerst waar het minst van is
  return L.sort((a, b) => a.over - b.over)[0] ?? null;
}
/* stuurt één mens die vrij is; geeft wat hij zegt */
export function doeKlusje(R, k) {
  if (k === 'brand') return zetHaal(R, 'brand', 1) ? 'Ik ga nog brandhout halen.' : null;
  if (ploegVrij(R) < 1) return null; R.wijze = soortEten(R); R.eters++; verdeel(R); return 'Ik ga nog wat eten zoeken.';
}
