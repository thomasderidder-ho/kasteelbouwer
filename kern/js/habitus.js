/* Groeivorm van de kruidlaag: hoe elke soort haar blad, stengel en bloem draagt. De bladeren zijn echte vlakken (rozet, riem, drietallig, veer) in plaats van losse
   bladkaartjes op een bol; dat leest beter als soort en kost minder driehoeken. Kleuren en seizoenen blijven in kruidlaag.js.
   Vormen vergeleken met veldfoto's van dezelfde soorten: iNaturalist Open Data (openbare verzameling), per soort 16 tot 24 foto's, zo veel mogelijk tussen 34 en 46 graden noorderbreedte;
   voor vingerhoedskruid, pitrus en lavendel ook Wikimedia Commons. Enkel om te vergelijken: er zit geen foto in het spel. Maten: Wikipedia (Drimia maritima, Verbascum thapsus,
   Pteridium aquilinum, Galactites tomentosus, Ampelodesmos). De aantallen bladeren en bloemen zijn een vereenvoudiging. Vingerhoedskruid en nieskruid: weinig foto's uit Corsica zelf. */
import { kruidplanten } from './kruidplant.js';
export function kruidvormen({ af }) {
  /* vaste volgorde: de bewaarde plantenlijsten verwijzen naar het nummer van de soort */
  const nieuw = kruidplanten(af); for (const n of ['affodil', 'zeeajuin', 'vingerhoed', 'toorts', 'distel', 'nieskruid', 'varen', 'lavendel', 'immortelle', 'rus', 'polgras']) nieuw[n + '1'](); }
