/* Jaar 1: wat kern.js nodig heeft op de plaats van het dorp: een lege groep waar het spel alles in zet, de open plekken waar niets groeit, en in het spel ook de kaart van de slijtsporen. */
import * as THREE from 'three';
import { PLEKKEN } from './plekken.js';
/* slijtkaart rond het kamp: r = gras weg en aarde bloot, g = as, b = stro, a = houtspaanders. Leeg tot er iemand loopt */
export const SPOOR = (() => { const M = 512, d = new Uint8Array(M * M * 4), beeld = new THREE.DataTexture(d, M, M); beeld.magFilter = beeld.minFilter = THREE.LinearFilter; beeld.needsUpdate = true; return { M, d, beeld, vak: new THREE.Vector3(1e4, 1e4, 160) }; })();
export async function maakKamp() { return { mesh: new THREE.Group(), huizen: PLEKKEN.map(p => [p.x, p.z, 11]), sfeer() {}, spoor: window.__spel ? SPOOR : null }; }
