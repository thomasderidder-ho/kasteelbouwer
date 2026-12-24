/* Het dorp op een andere plaats: dorp.html?plek=vallei (of kloof, kust, kam). Zet het land van zo'n plaats in de kaart van de kern, voor er iets op gebouwd wordt. Enkel voor de toets. */
import { PLEKKEN } from './plekken.js'; import { HALF, N } from '../../kern/js/land.js';
const naam = new URLSearchParams(globalThis.location?.search ?? '').get('plek');
export const ELDERS = PLEKKEN[naam] ? await PLEKKEN[naam].land() : null;
export function zetElders(land) { const { H, nor, vak } = land, at = (i, j) => H[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = ELDERS.hoog(i - HALF, j - HALF);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 4, nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1), l = Math.hypot(nx, 2, nz), h = H[j * N + i]; nor.set([(nx / l * .5 + .5) * 255, (nz / l * .5 + .5) * 255, 2 / l * 255, 255], k); vak.set([255 * Math.max(.12, ELDERS.nat?.(i - HALF, j - HALF) ?? 0, h < 2 ? .7 - h * .3 : 0), 0, 0, 0], k); }
  land.kuilen = []; }
/* wat enkel bij het eigen eiland hoort (rivier, stroomgeulen, wandrotsen), gaat uit beeld. Losse blokken zakken of stijgen mee met het andere land; op klei liggen er geen */
export function ruimEiland({ sc, water }) { for (const o of water.groep.children) if (o !== water.zee) { o.visible = false; Object.defineProperty(o, 'visible', { get: () => false, set() {} }); }
  for (const m of sc.children) if (m.isInstancedMesh && m.count > 300) { const a = m.instanceMatrix.array; for (let i = 0; i < m.count * 16; i += 16) if (ELDERS.gesteente === 'klei') for (let k = 0; k < 11; k++) a[i + k] *= .001; else a[i + 13] = ELDERS.hoog(a[i + 12], a[i + 14]) + Math.hypot(a[i + 4], a[i + 5], a[i + 6]) * .15; m.instanceMatrix.needsUpdate = true; } }
