/* Hoe zeldzaam zijn wilde dieren? Alle getallen op één plek (Thomas 24-12-2026: "Wilde dieren spaarzaam"). Enkel beeld: de spelregels lezen dit niet en er komt nooit een melding.
   Bijzondere dieren (arend, vos, everzwijn) krijgen per jaar een vast plan uit het zaad van het spel: hoogstens één per seizoen, dus nooit twee tegelijk. */
import { SEIZOEN } from './wanneer.js';
export const BIJZONDER = {
  /* perJaar = [minst, meest]; seizoenen waarin het kan; duur = hoelang hij blijft (s) */
  arend: { perJaar: [1, 2], seizoenen: ['bloei', 'groei', 'oogst', 'zaai'], duur: 85 },   // zweeft op stijgende lucht, dus op warme uren
  zwijn: { perJaar: [1, 2], seizoenen: ['zaai', 'regen', 'bloei', 'droog'], duur: 60 },    // onder de eiken; in de zaaitijd liggen de eikels er, daarom komt dat seizoen eerst
  vos: { perJaar: [1, 2], seizoenen: ['zaai', 'regen', 'bloei', 'groei'], duur: 26 },       // schemering
};
/* gewone kleine dieren: hoeveel tegelijk in beeld (op de pc), en hoe vaak een soort er in een seizoen überhaupt is */
export const KLEIN_MAX = { hagedis: 2, kikker: 2, vlinder: 3, bij: 5, vis: 26, forel: 2 };
export const KLEIN_KANS = { hagedis: .6, kikker: .7, vlinder: .65, bij: .8, vis: .7, forel: .7 };
export const MEEST = 4;   // hoogstens zoveel seizoenen per jaar met een bijzonder dier
export const SPRONG = 75;   // gemiddeld zoveel seconden tussen twee sprongen van een vis in zee, enkel als je naar het water kijkt
export const lot = (...a) => { let h = 2166136261; for (const v of a) for (const c of String(v) + ';') h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; h = Math.imul(h ^ h >>> 13, 3266489917) >>> 0; return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const erIs = (soort, R) => lot(R.zaad ?? 1, R.jaar ?? 1, R.sz, soort) < (KLEIN_KANS[soort] ?? 1);
const bewaard = new Map();
/* het plan van een jaar: { [seizoen als getal]: soort } */
export function jaarplan(zaad = 1, jaar = 1) { const k = zaad + ',' + jaar; if (bewaard.has(k)) return bewaard.get(k); const plan = {}; for (const s of ['zwijn', 'vos', 'arend']) { const q = BIJZONDER[s], [a, b] = q.perJaar, n = a + Math.floor(lot(k, s, 'n') * (b - a + 1)), vrij = q.seizoenen.map(z => SEIZOEN.indexOf(z)).filter(z => !(z in plan)).sort((x, y) => (s === 'zwijn' ? (SEIZOEN[y] === 'zaai') - (SEIZOEN[x] === 'zaai') : 0) || lot(k, s, x) - lot(k, s, y)); for (const z of vrij.slice(0, n)) if (Object.keys(plan).length < MEEST) plan[z] = s; } bewaard.set(k, plan); return plan; }
export const bijzonder = R => jaarplan(R.zaad, R.jaar)[R.sz] ?? null;
