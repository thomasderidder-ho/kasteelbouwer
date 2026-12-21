// node regio-voorbeeld.mjs [seed]  → drukt de spelregio rond het fort af (formaat: zie extractRegion in js/world.js)
import { generateWorld, extractRegion } from './js/world.js';
const w = generateWorld(+process.argv[2] || 3);
console.log(JSON.stringify(extractRegion(w), null, 1));
