/* Staat via de importmap in de plaats van kern/js/kruidlaag.js: zelfde palet, zelfde gras en bloemen, maar op de proefhelling beslist het geheugen waar iets staat.
   Bij het opbouwen krijgt de hele helling plaats voor hoog gras; helling.js schrijft daarna per jaar de echte hoogte en de echte bloemen. */
export * from 'kern/kruidlaag.js';
import { maakVelden as echt, UK } from 'kern/kruidlaag.js';
import { N, HALF } from 'kern/land.js';
import { inWei, inHak, STROOK } from './geheugen.js';
export function maakVelden(land, K) { echt(land, K); land.wei0 = land.wei.slice(); land.tap0 = land.tap.slice(); for (let z = 14; z < 98; z++) for (let x = -192; x < -108; x++) if (inWei(x, z) > -STROOK - 1 || inHak(x, z) > -1) { const k = ((z + HALF) * N + x + HALF) * 4; land.wei[k] = 255; land.wei[k + 1] = 255; } }
/* de nieuwe standen naar de grafische kaart sturen */
export const stuurVelden = () => { UK.tWei.value.needsUpdate = UK.tTap.value.needsUpdate = true; };
