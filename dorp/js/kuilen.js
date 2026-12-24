/* Komt op de dorpspagina in de plaats van kern/js/kuilen.js: eerst de bronnen zoals altijd, dan het dorp in het land. De kern zelf verandert niet. */
export * from '../../kern/js/kuilen.js?oud';
import { graafKuilen as oud } from '../../kern/js/kuilen.js?oud';
import { HALF, N } from '../../kern/js/land.js';
import { zetDorp, STAAT } from './staat.js';
import { ELDERS, zetElders } from './elders.js';
export function graafKuilen(land) { ELDERS ? zetElders(land) : oud(land); const T = zetDorp(land), basis = land.op; land.basis = basis; land.op = (x, z) => T().op(x, z); land.fijn = land.op; land.herreken = () => { herreken(land, VAK, true); herreken(land, GVAK, false); }; land.herreken(); }
import { VAK, GVAK } from './grond.js';
function herreken(land, vak, dorp) { const [x0, z0, x1, z1] = vak, H = land.H, at = (i, j) => H[j * N + i]; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) H[(z + HALF) * N + x + HALF] = land.op(x, z); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = x + HALF, j = z + HALF, nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1), l = Math.hypot(nx, 2, nz), k = (j * N + i) * 4; land.nor[k] = (nx / l * .5 + .5) * 255; land.nor[k + 1] = (nz / l * .5 + .5) * 255; land.nor[k + 2] = 2 / l * 255; } if (!dorp) return; land.vakOud ??= land.vak.slice(); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const k = ((z + HALF) * N + x + HALF) * 4, s = STAAT.T.wat(x, z); for (let c = 0; c < 4; c++) land.vak[k + c] = land.vakOud[k + c]; land.vak[k] = Math.min(land.vak[k], 95 + (land.vak[k] - 95) * .25); /* het vee houdt de natte weide kort: geen gifgroen */ if (s) { land.vak[k + 2] = 255; land.vak[k] = Math.min(120, land.vak[k]); } } }
