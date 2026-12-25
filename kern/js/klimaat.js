/* Klimaat: een aparte ingang naast gesteente, wind, vocht en helling. Zuivere data, zonder tekenwerk.
   Een eiland kiest zijn klimaat met één woord in plek.js: klimaat: "atlantisch". Zonder dat woord geldt 'middellands' (Middellandse Zee, noord en west) en verandert er niets.
   Uit het klimaat volgen:
     zon en vocht   hoe schuin de zon staat, hoeveel regen er blijft en hoe hard zon en helling uitdrogen (leefwereld.js)
     soorten        welke soorten er groeien en wat ze daar vragen: het veld kl per soort, of de lijst van dat klimaat (klimaat/atlantisch.js)
     jaarverloop    bloei, bladval en verdorren per soort: staat in dezelfde lijst, wordt nog nergens getekend
   Een soort zegt zelf waar ze groeit, met kl naast haar eisen:
     geen kl                                  enkel middellands (alles van vóór 25 december 2026)
     kl: 'ma'                                 in beide, met dezelfde eisen
     kl: 'a'                                  enkel atlantisch
     kl: { m: {}, a: { v: [...], w: 2 } }     in beide, met andere eisen aan de Atlantische kust

   Cijfers (Météo-France, normalen 1991-2020, verdamping 2001-2020; Met Office 1991-2020), regen en mogelijke verdamping in mm per jaar, en het tekort van juni tot september:
     Ajaccio 635 en 1199, tekort 525 | Quimper 1214 en 779, tekort 116 | Newquay (St Mawgan) 1019 mm regen, 11 dagen met vorst, 1758 uren zon tegen 2802 in Ajaccio
   De getallen hieronder zijn daaruit geschat, niet gemeten. */
import { EILAND } from './eilanden/nu.js';
/* zon: [recht van boven, van opzij] bij de stand in voor- en najaar; kracht: schaal; vocht: basis = wat er overal blijft, droogt = hoe hard zon en helling uitdrogen, vlak = zon op vlak land */
export const KLIMAAT = {
  middellands: { naam: 'Middellandse Zee, noord en west', kl: 'm', zon: [.7, .7], kracht: .72, basis: .04, droogt: .42, vlak: .5 },
  atlantisch: { naam: 'zachte Atlantische kust (Cornwall, Bretagne)', kl: 'a', zon: [.64, .77], kracht: .72, basis: .2, droogt: .2, vlak: .46,
    wind: [-.9, .45] /* zuidwest, voor een eiland dat zelf geen hoofdwind kiest */, lijst: () => import('./klimaat/atlantisch.js') } };
export const KLIMAATNU = KLIMAAT[EILAND?.klimaat] ?? KLIMAAT.middellands;
const LIJST = KLIMAATNU.lijst ? await KLIMAATNU.lijst() : null;

/* past de tabellen BOOM, HEESTER en KRUID aan het klimaat aan: wie er niet groeit valt weg, wie er andere eisen heeft krijgt die, en de eigen lijst van het klimaat komt erbij. Als laatste, na verrijk() en eilandregels() */
export function klimaatregels(tabellen, K = KLIMAATNU, lijst = LIJST) {
  for (const T of Object.values(tabellen)) for (const n of Object.keys(T)) { const kl = T[n].kl ?? 'm', hier = typeof kl === 'string' ? kl.includes(K.kl) : K.kl in kl; if (!hier) delete T[n]; else if (typeof kl === 'object') T[n] = { ...T[n], ...kl[K.kl] }; }
  if (lijst) for (const laag in tabellen) Object.assign(tabellen[laag], lijst[laag]); }
