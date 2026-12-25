/* Schuine lagen: een pakket dat als één plaat scheefgezakt is. s = hoogte boven of onder het bovenvlak van dat pakket; de grenzen zeggen waar de ene laag ophoudt en de volgende begint.
   Zelfde formule als in eilandreeks/schuin/schuin.py, zodat rots, planten en grond overal dezelfde laag zien. Laag 1 kalk (kap), 2 klei, 3 kalk, 4 mergel. */
import { EILAND } from './nu.js';
const L = EILAND?.lagen, c = L ? Math.cos(L.richt) * L.dip : 0, s = L ? Math.sin(L.richt) * L.dip : 0, f = v => { const t = String(+v.toFixed(6)); return /[.e]/.test(t) ? t : t + '.'; };
export const LAGEN = L ?? null;
export const vlak = (x, z) => L.top - (x - L.west) * c - (z - L.zuid) * s + 1.6 * Math.sin(x / 170 + z / 240 + .6);
export const laagOp = (x, y, z) => { const q = y - vlak(x, z); return q > L.grens[0] ? 1 : q > L.grens[1] ? 2 : q > L.grens[2] ? 3 : 4; };
export const LAAGGLSL = L ? `float laagvlak(vec2 p) { return ${f(L.top)} - (p.x - (${f(L.west)})) * (${f(c)}) - (p.y - (${f(L.zuid)})) * (${f(s)}) + 1.6 * sin(p.x / 170. + p.y / 240. + .6); }
/* x = kalk (kap en onderste bank), y = klei, z = mergel; samen 1 */
vec3 laagdeel(float s) { float a = smoothstep(${f(L.grens[0] - .5)}, ${f(L.grens[0] + .5)}, s), b = smoothstep(${f(L.grens[1] - .5)}, ${f(L.grens[1] + .5)}, s), d = smoothstep(${f(L.grens[2] - .5)}, ${f(L.grens[2] + .5)}, s); return vec3(a + d - b, b - a, 1. - d); }` : '';
