/* waar de eetbare planten groeien (vormen: eetplant.js) */
import { EETBAAR } from './eetplant.js';
import { EETHOUT } from './eethout.js';
export const EETHIER = globalThis.__kruid && globalThis.__eet ? [...EETBAAR, ...EETHOUT] : [];
