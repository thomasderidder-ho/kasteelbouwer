/* Proefspelers van de speelronde op het echte land: node kern/hulp/jaar1-proef.mjs [zaad] [eik|den|kurk] [eiland] [aanleg A|B|C]. Vervangt ronde/js/land.js door kern/js/jaar1/land.js, zoals de importmap van jaar1.html. */
import { registerHooks } from 'node:module';
globalThis.__jaar1 = globalThis.__corsica = true; globalThis.__eiland = process.argv[4]; globalThis.__aanleg = process.argv[5]; registerHooks({ resolve(s, c, volgende) { const r = volgende(s, c); return r.url.endsWith('/ronde/js/land.js') ? { ...r, url: new URL('../js/jaar1/land.js', import.meta.url).href } : r; } });
await import('../../ronde/proef.mjs');
