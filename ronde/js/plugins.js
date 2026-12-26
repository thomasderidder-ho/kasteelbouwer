/* Plugins: stukjes spel die enkel bij bepaalde spelers aanstaan. Staat er geen aan, dan is het spel gewoon het spel.
   Nieuwe plugin: een regel in PLUGINS, en in de code vragen met aan('naam').
   Een plugin mag de wereld en de woorden anders tonen, en meten, maar schrijft nooit in de stand van het spel (R en S): elk bewaard spel opent dus met en zonder plugin.
   Het spel vraagt de plugins na de keuze van de speler en vóór het laden van het land (wie.js), want sommige veranderen hoe planten getekend worden. */
import { maakMeting, BEURTEN } from './meting.js';
/* reeks = per speelbeurt gewoon (enkel meten) of met de verandering, om te kunnen vergelijken. Na de reeks staat de plugin vanzelf uit. spelers leegmaken = meteen uit */
export const PLUGINS = { stilkijken: { spelers: ['klaus'], reeks: [0, 1, 0, 1] } };
const q = new URLSearchParams(globalThis.__q ?? globalThis.location?.search ?? ''), P = globalThis.__plugins ??= { aan: new Set((q.get('plugin') ?? '').split(',').filter(Boolean)), meting: null }; // ?plugin=stilkijken = aanzetten om te testen
export const aan = naam => P.aan.has(naam), meting = () => P.meting;
export async function startPlugins(spelers, wachttijd = 4000) {
  const wie = spelers?.speler, L = Object.entries(PLUGINS).filter(([, p]) => p.spelers.includes(wie)); if (!L.length) return;
  try { P.meting = await maakMeting(spelers, wachttijd); for (const [naam, p] of L) if (p.reeks[P.meting.doc.beurt]) P.aan.add(naam); P.meting.doc.plugins = [...P.aan].join(','); } catch (e) { console.info('plugins niet gestart', e?.message); }
}
export { BEURTEN };
