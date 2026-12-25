/* Bodem, vocht en gebruik van het eiland: vooraf uitgerekend (hulp/plant-bak.mjs) of, met ?groei in het adres, ter plekke. */
import { RIVIER, KLOOF, DORP, JAAR1, langs, mix, klem } from './land.js';
import { kleurGrond } from './zaaien.js';
import { BRONNEN } from './kuilen.js';
import { HOOFDWIND } from './wind.js';
import { X0, Z0, BX, BZ } from './maat.js';
import { KLIMAATNU } from './klimaat.js';
import { EILAND, bestand } from './eilanden/nu.js';
/* waar water is: afstand tot de oever en hoogte van het water. De beek in de kloof valt een deel van het jaar droog en telt dus als water dat 5 m verder ligt; een bron loopt het hele jaar en houdt enkel haar omgeving nat */
export const water = (x, z) => { let b = [1e9, 0]; for (const L of [RIVIER, KLOOF]) { const q = langs(L, x, z), d = Math.max(0, q.d - q.v[1]) + (L === KLOOF ? 5 * Math.min(1, Math.max(0, q.d - q.v[1]) / 3) : 0); if (d < b[0]) b = [d, q.v[0]]; } for (const [a, c] of BRONNEN) { const d = Math.max(0, Math.hypot(x - a, z - c) - 1.5) * 1.6; if (d < b[0]) b = [d, null]; } return b; };
/* wie het land gebruikt: geiten en houthalers vertrekken vanuit het dorp en langs de paden */
export const mens = land => JAAR1 ? { vanaf: EILAND ? EILAND.geiten : [[-60, 10], [-59, 11]], ver: 120, nabij: 10, kracht: .12 } : ({ /* vóór er iemand woont, grazen er enkel wat wilde geiten */  vanaf: DORP.as, ver: 150, nabij: 20, pad: land.padAf, kracht: .85 });
const P = 4, M = BX / P + 1, MZ = BZ / P + 1;   // de twee velden die de grond en het gras nodig hebben, op een raster van 4 m
export const pakLeef = W => { const u = new Uint8Array(M * MZ * 2); for (let k = 0; k < M * MZ; k++) { const x = k % M * P + X0, z = (k / M | 0) * P + Z0; u[k] = 255 * klem(W.lees(W.vocht, x, z)); u[M * MZ + k] = 255 * klem(W.lees(W.druk, x, z)); } return u; };
export async function zetLeef(land, live) { let W = null; if (!live) try { const { LEEF } = await (EILAND ? bestand('plantdata-leef') : JAAR1 ? import('./jaar1/plantdata-leef.js') : import('./plantdata-leef.js')), b = Uint8Array.from(atob(LEEF), c => c.charCodeAt(0)), u = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    const lees = (F, x, z) => { const a = klem((x - X0) / P, 0, M - 1.001), b = klem((z - Z0) / P, 0, MZ - 1.001), i = a | 0, j = b | 0, f = a - i, k = j * M + i; return mix(mix(F[k], F[k + 1], f), mix(F[k + M], F[k + M + 1], f), b - j) / 255; }; W = { vocht: u.subarray(0, M * MZ), druk: u.subarray(M * MZ), lees }; } catch (e) { console.error('leefdata', e); }
  land.leef = W ?? (await import('./leefwereld.js')).leefwereld(land, { x0: X0, z0: Z0, bx: BX, bz: BZ, steen: EILAND?.steen ?? 'graniet', wind: HOOFDWIND[EILAND?.steen] ?? [1, .1], water, mens: mens(land), klimaat: KLIMAATNU }); kleurGrond(land); }
