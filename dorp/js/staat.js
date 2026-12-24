/* Het dorp van deze pagina: het plan, het gekozen jaar, het terrein dat erbij hoort en de slijtkaart (waar geen gras groeit). */
import * as THREE from 'three';
import { groei, PLEK } from './plan.js';
import { maakTerrein, VAK } from './grond.js';
import { klem, inVeelhoek, naarRand, glad } from './meet.js';
export const STAAT = { D: null, T: null, jaar: +(new URLSearchParams(location.search).get('jaar') ?? 30), basis: null };
export function zetDorp(land) { STAAT.basis = land.op; STAAT.D = groei({ hoog: land.op, ...PLEK }); STAAT.T = maakTerrein(STAAT.D, STAAT.basis, STAAT.jaar); verfSpoor(); return () => STAAT.T; }
export function zetJaar(j) { STAAT.jaar = j; STAAT.T = maakTerrein(STAAT.D, STAAT.basis, j); verfSpoor(); }
const M = 512, d = new Uint8Array(M * M * 4), beeld = new THREE.DataTexture(d, M, M); beeld.magFilter = beeld.minFilter = THREE.LinearFilter; const MAAT = 96, CX = (VAK[0] + VAK[2]) / 2, CZ = (VAK[1] + VAK[3]) / 2; export const SPOOR = { M, d, beeld, vak: new THREE.Vector3(CX, CZ, MAAT) };
function verfSpoor() { d.fill(0); const { T, D, jaar } = STAAT, K = [0, .95, .95, .7, .62, 1]; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = CX + ((i + .5) / M - .5) * MAAT, z = CZ + ((j + .5) / M - .5) * MAAT; if (x < VAK[0] || x > VAK[2] || z < VAK[1] || z > VAK[3]) continue; const s = T.wat(x, z); if (s) d[(j * M + i) * 4] = 255 * K[s]; }
  /* wat over de rand uitloopt: langs de muren lopen mensen en kippen het gras kort */
  const u = new Float32Array(M * M); for (let k = 0; k < M * M; k++) u[k] = d[k * 4]; for (let n = 0; n < 2; n++) for (let j = 2; j < M - 2; j++) for (let i = 2; i < M - 2; i++) { const k = j * M + i; d[k * 4] = (u[k] * 2 + u[k - 2] + u[k + 2] + u[k - M * 2] + u[k + M * 2]) / 6; if (!n) continue; } beeld.needsUpdate = true; }
/* staat er iets op deze plek? voor planten, marge in m */
export const bebouwd = (x, z, m = .5) => { const { D, jaar } = STAAT; if (x < VAK[0] || x > VAK[2] || z < VAK[1] || z > VAK[3]) return false; for (const c of [...D.cellen, ...D.tuinen]) if (c.jaar <= jaar && !(c.weg <= jaar) && Math.abs(c.hoek[0][0] - x) < 16 && (inVeelhoek(c.hoek, x, z) || naarRand(c.hoek, x, z) < m)) return true; if (inVeelhoek(D.net.pleinV.rand, x, z) || naarRand(D.net.pleinV.rand, x, z) < m) return true; for (const s of D.net.straten) if (s.jaar <= jaar && s.lat.P.some(p => Math.hypot(p[0] - x, p[1] - z) < s.br / 2 + m)) return true; return false; };
