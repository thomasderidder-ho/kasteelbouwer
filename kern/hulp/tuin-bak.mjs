/* Maakt het land van de plantentuin (js/eilanden/tuin/land.js en plantdata-leef.js). Gebruik: node kern/hulp/tuin-bak.mjs */
import fs from 'fs'; import zlib from 'zlib';
globalThis.__corsica = globalThis.__jaar1 = globalThis.__kruid = true; globalThis.__eiland = 'tuin';
const { RIVIER, langs, fbm, glad, klem, mix } = await import('../js/land.js'), { X0, Z0, NX, NZ, BX, BZ } = await import('../js/maat.js'), map = new URL('../js/eilanden/tuin/', import.meta.url);
/* van zuid naar noord: zee, strand, lage duin, droge helling, weide en bos; nergens steiler dan een gewone helling, zodat elke plant goed te zien is */
const LIJN = [[-90, 17], [-40, 11], [0, 7], [40, 4], [56, 2.7], [64, 1.1], [70, .25], [76, -1.1], [90, -4]], hoog = z => { let i = 0; while (i < LIJN.length - 2 && z > LIJN[i + 1][0]) i++; const [a, h] = LIJN[i], [b, k] = LIJN[i + 1], t = klem((z - a) / (b - a)); return mix(h, k, t); };
const H = new Float32Array(NX * NZ), vak = new Uint8Array(NX * NZ * 4);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = i + X0, z = j + Z0, k = j * NX + i; let h = 0; for (let q = -6; q <= 6; q += 2) h += hoog(z + q) / 7; h += (fbm(x * .035 + 3, z * .035, 3) - .5) * 1.5 * glad(76, 50, z) + Math.sin(x * .07) * .3; const q = langs(RIVIER, x, z), d = q.d / q.v[1]; h = d < 1 ? q.v[0] - .9 + .95 * glad(.45, 1, d) : mix(q.v[0] + .05, Math.max(h, q.v[0] + .05), glad(1, 3.6, d)); H[k] = h; vak[k * 4] = 255 * glad(1.2, .85, d); }
const D = new Int16Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0, v = 0; i < NX; i++) { const q = Math.round(H[j * NX + i] * 200); D[j * NX + i] = q - v; v = q; }
const V = new Uint8Array(NX * NZ * 4); for (let c = 0; c < 4; c++) for (let k = 0; k < NX * NZ; k++) V[c * NX * NZ + k] = vak[k * 4 + c];
const pak = b => zlib.deflateRawSync(b, { level: 9 }).toString('base64'), land = pak(Buffer.concat([Buffer.from(D.buffer), Buffer.from(V)])); fs.writeFileSync(new URL('land.js', map), `/* Plantentuin: ingepakte hoogtekaart, gemaakt met kern/hulp/tuin-bak.mjs. */\nexport const LAND = '${land}';\n`);
/* vocht volgt de afstand tot de beek en de zone; druk = begrazing, overal laag */
const M = BX / 4 + 1, MZ = BZ / 4 + 1, u = Buffer.alloc(M * MZ * 2); for (let k = 0; k < M * MZ; k++) { const x = k % M * 4 + X0, z = (k / M | 0) * 4 + Z0, q = langs(RIVIER, x, z), d = Math.max(0, q.d - q.v[1]); u[k] = 255 * klem(Math.max(.95 * glad(16, 0, d), mix(.22, .6, glad(30, -50, z)))); u[M * MZ + k] = 60; }
fs.writeFileSync(new URL('plantdata-leef.js', map), `/* Plantentuin: vocht en begrazing, gemaakt met kern/hulp/tuin-bak.mjs. */\nexport const LEEF = '${pak(u)}';\n`); console.log('land', land.length >> 10, 'kB', Math.max(...H).toFixed(1), 'm hoog'); process.exit();
