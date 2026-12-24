/* Komt op de dorpspagina in de plaats van kern/js/jaar1/plek.js: zelfde baai en strand, maar met de slijtkaart van het dorp. */
export * from '../../kern/js/jaar1/plek.js?oud';
import { maakKamp as oud } from '../../kern/js/jaar1/plek.js?oud';
import { SPOOR } from './staat.js';
export async function maakKamp(land, S) { const k = await oud(land, S); k.spoor = SPOOR; return k; }
