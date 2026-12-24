/* Wanneer is een diersoort er? Zelfde tabel als de roepen (geluidregel.js, DAG): hoe sterk een soort op dit uur en in dit seizoen te horen is, vloeiend tussen de vijf momenten van de dag. */
import { DAG } from '../geluidregel.js';
export const SEIZOEN = ['groei', 'oogst', 'droog', 'zaai', 'regen', 'bloei'];   // in de volgorde van R.sz
export const opDag = ({ uur, op, onder }, q) => { const U = [op - .6, op + 1.5, (op + onder) / 2, onder - .7, onder + 1.2]; if (uur <= U[0] || uur >= U[4]) return uur <= U[0] ? q[0] : q[4]; const i = U.findIndex(u => u > uur) - 1, f = (uur - U[i]) / (U[i + 1] - U[i]); return q[i] + (q[i + 1] - q[i]) * f; };
export function sterkte(soort, sz, dag) { const q = DAG[SEIZOEN[sz]]?.[soort]; return !q ? 0 : dag ? opDag(dag, q) : Math.max(...q); }
