/* Kust: waar legt de boot aan? Alles van de landing (sloep, schip, bagage, mensen, camera, golven, strandlijn) is getekend op de thuisbaai. Deze module verplaatst en draait dat geheel
   naar een andere aanlegplaats; zonder keuze verandert er niets aan de getallen. Zuivere data, zonder three.js.
   Een eiland geeft zijn plaatsen in eilanden/<naam>/plek.js: aanleg: { A: { x, z, naar: [dx, dz], soort, vaart, vorm }, B: ..., C: ... }
     x, z    waar de boeg van de sloep het strand raakt (thuis 94.2, 91.4), in meter
     naar    richting van zee naar land
     soort   zand, kiezel, baai, monding, rots, plaat of kreek
     vaart   de weg van het schip, [x, z] van ver op zee tot net voor de ankerplaats; zonder: dezelfde boog als thuis
     schip   ankerplaats [x, z]; zonder: zelfde afstand en richting als thuis
     vorm    true = het land krijgt hier de boog van de thuisbaai; anders blijft het land zoals het is
   Kiezen: ?aanleg=B in het adres, of globalThis.__aanleg (node). Om te proberen mag ook ?aanleg=x,z,dx,dz (dan met vorm). */
import { EILAND, KANT } from '../eilanden/nu.js';
const vraag = KANT ?? globalThis.__aanleg ?? (typeof location === 'undefined' || !globalThis.__jaar1 ? null : new URLSearchParams(globalThis.__q ?? location.search).get('aanleg'));
const proef = /^-?[\d.]+(,-?[\d.]+){3}$/.test(vraag || '') ? vraag.split(',').map(Number) : null, PLAATSEN = EILAND?.aanleg ?? null;
export const AANLEGNAAM = proef ? 'proef' : PLAATSEN ? (PLAATSEN[vraag] ? vraag : Object.keys(PLAATSEN)[0]) : null;
export const AANLEG = proef ? { x: proef[0], z: proef[1], naar: proef.slice(2), soort: 'zand', vorm: true } : AANLEGNAAM ? PLAATSEN[AANLEGNAAM] : null;
/* de thuisbaai: midden van de boog in zee en de plek waar de sloep landt */
export const THUIS = { x: 121, z: 76, r: 31, sloep: [94.2, 91.4] };
const [X0, Z0] = THUIS.sloep, D = AANLEG ? Math.atan2(AANLEG.naar[1], AANLEG.naar[0]) - Math.atan2(Z0 - THUIS.z, X0 - THUIS.x) : 0, c = Math.cos(D), s = Math.sin(D);
/* hoeveel alles gedraaid is: in radialen, en in graden voor de camera */
export const DRAAI = D, GRADEN = D * 180 / Math.PI;
/* een richting, een punt, en terug: van de thuisbaai naar hier, en van hier naar de thuisbaai */
export const richt = AANLEG ? (x, z) => [x * c - z * s, x * s + z * c] : (x, z) => [x, z];
export const plaats = AANLEG ? (x, z) => { const [a, b] = richt(x - X0, z - Z0); return [AANLEG.x + a, AANLEG.z + b]; } : (x, z) => [x, z];
export const thuis = AANLEG ? (x, z) => { const a = x - AANLEG.x, b = z - AANLEG.z; return [X0 + a * c + b * s, Z0 - a * s + b * c]; } : (x, z) => [x, z];
/* de rechthoek (evenwijdig met de kaart) rond een rechthoek van de thuisbaai: [x van, z van, x tot, z tot] */
export const omhullend = (x0, z0, x1, z1) => { const P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => plaats(...p)), X = P.map(p => p[0]), Z = P.map(p => p[1]); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; };
