/* Jaar 1: wat kern.js nodig heeft op de plaats van het dorp: een lege groep waar het spel alles in zet, en de open plekken waar niets groeit. */
import * as THREE from 'three';
import { PLEKKEN } from './plekken.js';
export async function maakKamp() { return { mesh: new THREE.Group(), huizen: PLEKKEN.map(p => [p.x, p.z, 11]), sfeer() {} }; }
