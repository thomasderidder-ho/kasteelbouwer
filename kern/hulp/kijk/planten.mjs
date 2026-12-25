/* De kijkpagina toont het hele eiland in één keer, maar de plantenlijst hangt aan één aanlegplaats. Dit maakt één lijst met de oude bomen van alle negen kampplaatsen:
   de lijst van A, plus de vaste bomen van B en C (die staan vooraan in hun lijst); wat er te dicht bij staat, valt weg. node planten.mjs <uitmap> <eiland> schrijft <uitmap>/planten-licht-<eiland>.js en planten-vol-<eiland>.js */
globalThis.__jaar1 = globalThis.__corsica = globalThis.__kust = globalThis.__kruid = true; const N = globalThis.__eiland = process.argv[3];
import fs from 'fs'; import zlib from 'zlib';
const uit = process.argv[2], { open, pak } = await import('../../js/plantdata.js'), { PLEK } = await import(`../../js/eilanden/${N}/plek.js`);
const lees = async (soort, k) => { const { DATA } = await import(`../../js/eilanden/${N}/plantdata-${soort}-${k}.js`); return open(new Uint8Array(zlib.inflateRawSync(Buffer.from(DATA, 'base64')))); };
for (const soort of ['licht', 'vol']) { const A = await lees(soort, 'A'); let P = A.P, erbij = [];
  for (const k of ['B', 'C']) { const V = (await lees(soort, k)).P, bij = PLEK.per[k].plekken; let n = 0; while (bij.some(p => Math.hypot(p.x - V[n].x, p.z - V[n].z) < 30)) n++; erbij.push(...V.slice(0, n)); console.log(soort, k, 'vaste bomen', n); }
  for (const b of erbij) P = P.filter(q => Math.hypot(q.x - b.x, q.z - b.z) > (q.sy > 2 ? 4 : 1.2));
  P = [...erbij, ...P]; fs.writeFileSync(`${uit}/planten-${soort}-${N}.js`, `export const DATA = '${zlib.deflateRawSync(Buffer.from(pak(P, A.teller)), { level: 9 }).toString('base64')}';\n`); console.log(soort, A.P.length, '->', P.length); }
