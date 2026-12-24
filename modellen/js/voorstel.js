/* Voorstellen naast het huidige model. Zelfde soort stukken als in ronde/js/kamp.js, zodat een goedgekeurd voorstel zo naar het spel kan.
   Enkel hier getoond: het spel zelf is niet gewijzigd. */
import { wereld } from '../../ronde/js/kamp.js';
import { hoogte } from '../../ronde/js/land.js';
const h2 = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
const maker = p => { const D = []; return { D, zet(lx, y, lz, dr, sx, sy, sz, mat, laag, o = {}) { const [x, z] = wereld(p.vorm, lx, lz); D.push({ x, y: (o.vast ?? hoogte(x, z)) + y, z, ry: (p.vorm.hoek || 0) + dr, rx: 0, rz: 0, sx, sy, sz, t: .7, mat, laag, ...o }); } }; };
export const BOS = { dik: .19, lang: 1.9 };                    // een bos riet: 60 cm omtrek, een kleine 2 m lang
/* drogen: bossen rechtop in kegels, de voeten uit elkaar, de toppen samengebonden */
function hokken(p) {
  const { D, zet } = maker(p), n = 9, a = Math.asin(.5 / BOS.lang);
  [[-1.75, -.45], [-.6, .5], [.6, -.5], [1.75, .4]].forEach(([cx, cz], k) => {
    for (let i = 0; i < n; i++) { const w = i / n * 6.2832 + k * .7 + (h2(i, k) - .5) * .22, l = BOS.lang * (.93 + .14 * h2(k, i)), m = .38 + .05 * h2(i, k + 9); zet(cx + Math.sin(w) * m, Math.cos(a) * l / 2 - .02, cz + Math.cos(w) * m, w, BOS.dik, l, BOS.dik, 'riet', k, { rx: -a - (h2(i + 3, k) - .5) * .05, t: .68 + .14 * h2(i, k + 4) }); }
    for (let i = 0; i < 6; i++) { const w = i / 6 * 6.2832; zet(cx + Math.sin(w) * .25, 1.42, cz + Math.cos(w) * .25, w, .29, .045, .045, 'twijg', k, { t: .4 }); }
  });
  return D;
}
/* bewaren: droge bossen op een vloer van staken, voeten naar buiten en iets lager dan de toppen, met een steile kap van los riet */
function mijt(p) {
  const { D, zet } = maker(p), h0 = Math.max(...[[-1.6, -1.2], [1.6, -1.2], [1.6, 1.2], [-1.6, 1.2]].map(([a, b]) => hoogte(...wereld(p.vorm, a, b)))), v = { vast: h0 };
  for (const x of [-1.35, 0, 1.35]) for (const z of [-.95, .95]) zet(x, .06, z, h2(x, z), .36, .5, .34, 'steen', 0, { ...v, t: .6 });
  for (const z of [-.95, .95]) zet(0, .36, z, 0, 3.5, .13, .13, 'hout', 1, { ...v, t: .44 });
  for (let i = 0; i < 9; i++) zet(-1.6 + i * .4, .46, 0, 0, .08, .08, 2.7, 'hout', 1, { ...v, t: .48 });
  for (let l = 0; l < 4; l++) for (const k of [-1, 1]) for (let i = 0; i < 16 - (l % 2); i++) zet(-1.5 + (i + (l % 2) * .5) * .2 + (h2(i, l) - .5) * .03, .62 + l * .165 + (h2(l, i) - .5) * .03, k * (.52 + (h2(i, l + 7) - .5) * .1), k > 0 ? Math.PI : 0, BOS.dik, BOS.dik, 1.75, 'riet', 2 + l, { ...v, rx: -.07, t: .66 + .14 * h2(i, l + 2) });
  const st = 1.65, half = 1.6, hk = Math.atan(st / half), sch = half / Math.cos(hk);
  for (const x of [-1.3, 1.3]) zet(x, 1.24 + st / 2 - .1, 0, 0, .09, st, .09, 'hout', 7, v); zet(0, 1.24 + st - .12, 0, 0, 3.3, .09, .09, 'hout', 7, v);
  for (let l = 0; l < 3; l++) for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const u = (l + .5) / 3; zet((i - 1.5) * .86 + (l % 2 ? .08 : -.08), 1.24 + st * u - .02, k * half * (1 - u), 0, .95, .18, sch / 3 + .2, 'riet', 8 + l, { ...v, rx: k * (hk - .07), t: .72 }); }
  zet(0, 1.24 + st + .06, 0, 0, 3.6, .2, .34, 'riet', 11, { ...v, t: .62 }); for (const z of [-.42, .42]) zet(0, 1.24 + st * .82, z * 1, 0, 3.55, .06, .06, 'hout', 12, { ...v, t: .4 });
  return D;
}
export const VOORSTEL = { mijt: [{ naam: 'Voorstel: drogen', maak: hokken }, { naam: 'Voorstel: bewaren', maak: mijt }], vlieger: [{ naam: 'Voorstel: in de lucht' }, { naam: 'Voorstel: van dichtbij' }] };
