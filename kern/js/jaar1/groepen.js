/* Jaar 1: bij welke groep een werk hoort. De groepen zelf (6 werkers, 4 verzamelaars, 2 verkenners) komen uit jaar.js, wat nodig is uit noodzaak.js.
   werkers: bouwen, en balken, palen en twijgen halen.  verzamelaars: eten, brandhout, water en geiten.  verkenners: het land in, of meehelpen.
   Wie in de ene groep vrij is, kan ook werk van de andere doen: de regels tellen dat vanzelf. */
import { nodigNu as nodig } from '../../../ronde/js/noodzaak.js';
export const DAGWERK = ['water', 'geit', 'sprokkel']; // dagwerk van de verzamelaars: de rollen in R.handen.posten
export const groepVan = k => k === 'verkenners' ? 'verkenners' : k === 'eten' || k === 'h-brand' ? 'verzamelaars' : 'werkers';
export const nodigNu = R => nodig(R).map(q => ({ ...q, groep: groepVan(q.naar ?? '') }));
