/* Jaar 1: wat kern.js nodig heeft op de plaats van het dorp: een lege groep waar het spel alles in zet, de open plekken waar niets groeit, en in het spel ook de kaart van de slijtsporen. */
import * as THREE from 'three';
import { PLEKKEN } from './plekken.js';
import { KEIEN, STRAND } from '../kust/baai.js';
import { maakKeien } from '../kust/rotsen.js';
import { zaaiKust } from '../kust/plek.js';
/* slijtkaart rond het kamp: r = gras weg en aarde bloot, g = as, b = stro, a = houtspaanders. Leeg tot er iemand loopt */
export const SPOOR = (() => { const M = 512, d = new Uint8Array(M * M * 4), beeld = new THREE.DataTexture(d, M, M); beeld.magFilter = beeld.minFilter = THREE.LinearFilter; beeld.needsUpdate = true; return { M, d, beeld, vak: new THREE.Vector3(1e4, 1e4, 160) }; })();
/* de baai van de landing (kust/) hoort bij het land van jaar 1: keien, zee en strandbegroeiing */
export async function maakKamp(land, S) { const keien = maakKeien(land, S), mesh = new THREE.Group(); mesh.add(keien.mesh); const kust = [...KEIEN.map(k => [k[0], k[1], k[2] * 1.25]), [...STRAND, 7]]; return { mesh, keien, planten: zaaiKust(land, kust), huizen: [...PLEKKEN.map(p => [p.x, p.z, 11]), ...kust], sfeer() {}, spoor: window.__spel ? SPOOR : null }; }
