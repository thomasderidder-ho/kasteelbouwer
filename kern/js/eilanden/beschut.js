/* Bosjes die bij een kampplaats voor luwte zorgen, waar de regels van zaaien.js toevallig te weinig laten groeien. Per eiland en aanlegplaats: [soort, x, z, maat, hoogte tegenover de breedte].
   Ze komen er na het zaaien bij, zodat de rest van het eiland blijft zoals het was. Nieuw land of nieuwe regels: nameten met ronde/hulp/elementen.mjs (hoek), wind hoogstens .6.
   Schuine lagen, de oude olijf (C): wilde olijven, een paar lage dennen en mastiek op de rand van de berm, aan de noordwestkant van de vlakte. Wat de wind vangt, blijft laag; aan de voet staat het hoger. */
import { NAAM, KANT } from './nu.js';
const LIJST = { 'schuin-C': [
  ['olijf2', 16.4, -5.2, 1.35, 1], ['olijf2', 12.6, -1.2, 1.15, .9], ['aleppoden2', 14.1, -9.6, .62, .8], ['aleppoden2', 9.2, -5.6, .5, .7], ['olijf1', 20.1, -9.4, 1.4, 1], ['aleppoden2', 18.3, -14.2, .55, .75], ['olijf2', 25.3, -12.1, 1.2, .95],
  ['mastiek2', 14.7, -3.1, 1.2, 1.1], ['mastiek1', 11.3, -7.4, 1.3, 1], ['mastiek2', 17.6, -8.1, 1.4, 1.1], ['jeneverbes1', 10.4, -2.9, .7, .8], ['mastiek1', 16.2, -11.9, 1.2, 1], ['mastiek2', 22.6, -11.3, 1.1, 1], ['jeneverbes1', 21.4, -14.6, .75, .85], ['mastiek1', 12.2, -12.6, 1, .9]] };
export const BESCHUT = LIJST[NAAM + '-' + KANT] ?? [];
