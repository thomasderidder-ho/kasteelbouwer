/* Kust: de lege baai, met dezelfde aansluiting op de kern als het kamp: land aanpassen, standpunten, zonnestand, extra planten. */
import * as THREE from 'three';
import { maakLand, h2, langs } from '../land.js';
import { maakGrof } from '../wand.js';
import { pasBaai, KEIEN, STRAND, SLOEP, strand } from './baai.js';
import { GRADEN, plaats } from './aanleg.js';
import { pasMond, mondKaal, GEUL } from '../mond.js';
import { maakKeien } from './rotsen.js';
export { ZON } from '../kamp/kamp.js';
export const KIJK = { overzicht: [98, 86, 74, 62, 15], kamp: [96, 91, 40, 52, 11], strand: [93, 93, 16, 20, 8], branding: [95.5, 91, 8.5, 335, 9], rotsen: [116, 103, 19, 16, 11], monding: [84, 62, 38, 300, 32], rivier: [44, 53, 13, 95, 22], boven: [100, 86, 62, 200, 34], zee: [118, 80, 60, 236, 9], schip: [135, 67, 34, 40, 10], sloep: [100, 88, 11, 60, 14] };
/* aan de lagune (het riet zelf staat in mondhout.js): tamarisk en oleander net erachter, op de zandwal enkel lage pollen */
const zaaiMond = (land, zet) => { for (let i = 0; i < 700; i++) { const x = 62 + h2(i, 41) * 30, z = 50 + h2(i, 42) * 22, q = langs(GEUL, x, z), u = q.d - q.v[1], h = land.op(x, z), r = h2(i, 43); if (x > 86 || land.helling(x, z) < .8) continue; if (u > 2.4 && u < 6 && h > 1 && r < .1) zet(r < .05 ? 'tamarisk1' : 'oleander1', x, z, .7 + 4 * r, { laag: 1, vrij: .45 }); } };
/* begroeiing tot vlak boven het strand: lage zoutbestendige struiken vooraan, enkele zeedennen erboven */
const LEEG = plaats(80.5, 95.5);   // hier staan mensen en geiten
export const zaaiKust = (land, huizen) => zet => { if (land.mond) zaaiMond(land, zet); for (let i = 0; i < 900; i++) { const [x, z] = plaats(72 + h2(i, 31) * 54, 62 + h2(i, 32) * 62), { s } = strand(x, z), h = land.op(x, z); if (h < 1.05 || h > 9 || land.helling(x, z) < .62 || s < 9 || s > 27 || mondKaal(x, z, .6) || huizen.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] * .82 + .3) || Math.hypot(x - LEEG[0], z - LEEG[1]) < 5.5) continue; const r = h2(i, 33), k = h2(i, 34); if (i < 46) { if (h > 2.4 && s > 15) zet(k < .75 ? 'zeeden1' : 'steeneik2', x, z, .62 + .4 * r, { laag: 0, vrij: .55, ho: .82 }); } else if (s < 13) zet(k < .4 ? 'immortelle1' : k < .7 ? 'pkussenc' : 'mastiek2', x, z, .45 + .5 * r, { laag: 2, vrij: .4 }); else zet(k < .34 ? 'mastiek1' : k < .56 ? 'mirte1' : k < .72 ? 'cistus1' : k < .86 ? 'boomheide1' : 'immortelle1', x, z, .6 + .65 * r, { laag: 1, vrij: .42 }); } };
export async function maakKamp(land, S) {
  Object.assign(land, maakLand(pasBaai({ H: land.H, vak: land.vak }))); pasMond(land, S.raster > 2); land.raster = maakGrof(land, S.raster); const keien = maakKeien(land, S), groep = new THREE.Group(); groep.add(keien.mesh);
  const huizen = [...KEIEN.map(k => [k[0], k[1], k[2] * 1.25]), [...STRAND, 7]];
  const planten = zaaiKust(land, huizen);
  return { mesh: groep, huizen, keien, planten, sfeer() {} }; }
