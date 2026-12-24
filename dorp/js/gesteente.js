/* Komt op de dorpspagina in de plaats van kern/js/corsica.js: zelfde natuur, maar op een ander eiland het beeld van het andere gesteente (kalk, lei, lava, zand). Zonder eiland verandert er niets. */
export * from '../../kern/js/corsica.js?oud';
import { GRANIET as oud } from '../../kern/js/corsica.js?oud'; import { ELDERS } from './elders.js';
import { GESTEENTE } from '../eiland/speel/gesteente.js';
export const GRANIET = GESTEENTE[ELDERS?.code] ?? oud;
