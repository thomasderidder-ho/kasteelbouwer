/* Komt op de dorpspagina in de plaats van kern/js/plantdata.js: op een speelbaar eiland de planten die daar groeien */
export * from '../../kern/js/plantdata.js?oud';
import { pakPlanten as oud, open } from '../../kern/js/plantdata.js?oud'; import { ELDERS } from './elders.js';
export async function pakPlanten(dicht) { if (!ELDERS?.speel) return oud(dicht); const { DATA } = await ELDERS.planten(dicht), b = Uint8Array.from(atob(DATA), c => c.charCodeAt(0)); return open(new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())); }
