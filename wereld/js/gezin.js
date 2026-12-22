/* Kasteelbouwer – wie woont waar, en wat dat gezin met zijn huis doet. Pure berekening uit de voet, gedeeld door hout en steen.
   Thomas 22 dec: "Laat sommige bewoners beslissen om een deel van het hellend dak te behouden. Ze zullen bijv enkel de leefruimte verhogen naar twee lagen, ofwel de opslagplaats." */
import { matenVan, dakVan } from './riethuis.js';
const kans = (g, n) => Math.abs(Math.sin((g.zaad || g.id || 1) * 6.713 + n * 11.37) * 5937.41) % 1;

export function gezinVan(g, { bijgebouw = false } = {}) { const leden = 2 + Math.floor(kans(g, 1) * 6), r = kans(g, 2), beroep = bijgebouw ? 'boer' : r < .3 ? 'boer' : r < .5 ? 'ambacht' : r < .75 ? 'herder' : 'visser'; return { leden, beroep }; }

/* het deel dat in steen naar twee lagen gaat: de leefruimte ligt aan de kant van de schouw, de opslag aan de andere kop.
   Geeft null als het gezin niets verandert of als het huis te klein is om te splitsen. top = plat dak boven de vloer, altijd boven het riet uit. */
export function deelVan(g, o = {}) { const { leden, beroep } = gezinVan(g, o), m = matenVan(g), wat = o.wat || (leden >= 5 ? 'leef' : beroep === 'boer' || beroep === 'ambacht' ? 'opslag' : null); if (!wat || g.soort !== 'huis' || g.L < 7.5) return null;
  const br = 3.5, haardLinks = (g.schouw?.u ?? -1) < 0, links = (wat === 'leef') === haardLinks, D = dakVan({ ...g, m }), riet = D.boven(0, D.v1);
  return { wat, u0: links ? -g.L / 2 : g.L / 2 - br, u1: links ? -g.L / 2 + br : g.L / 2, top: Math.round(Math.max(5.2, riet + .3) * 20) / 20, gezin: { leden, beroep } }; }
