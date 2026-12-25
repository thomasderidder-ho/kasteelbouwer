/* De hoofdwind op een eiland: hoe open ligt elke plek, en hoeveel zout waait er mee. Zuivere data, zonder tekenwerk; leefwereld.js rekent het uit op zijn eigen raster.
   Een eiland krijgt dit pas als het hieronder een hoofdwind heeft; zonder blijft leefwereld.js rekenen zoals voorheen.
   wind 1 = open rug of kust aan de kant van de wind, 0 = volledig in de luwte: achter een kam, onder een klif aan de lijzijde, op de bodem van een dal.
   Bronnen (geraadpleegd 25 december 2026): achter een scherm reikt de luwte 10 tot 30 keer de hoogte (FAO, ag127e08); noordwest is op Malta de hoofdwind, bomen op open plekken blijven er laag, Aleppodennen
   bij Ghajn Tuffieha amper 2 m, en zout waait er ver landinwaarts (Maltese Islands: climate, vegetation and landscape, um.edu.mt); maquis met johannesbrood, olijf en laurier staat er op
   dalwanden die vrij beschut liggen, open garrigue op de blootgestelde kalk (era.org.mt, terrestrial habitats). De getallen hier zijn schattingen. */
import { EILAND } from './eilanden/nu.js';
import { KLIMAATNU } from './klimaat.js';
import { klem, glad } from './land.js';
/* waar de wind vandaan komt [oost, zuid], per steensoort van het eiland */
export const HOOFDWIND = { schuin: [-.8, -.6] };
/* de eilanden uit de reeks geven hun wind mee in plek.js */ if (EILAND?.wind || KLIMAATNU.wind) HOOFDWIND[EILAND.steen] = EILAND.wind ?? KLIMAATNU.wind;   // anders die van een gekozen klimaat
const DRAAI = [[-.6, .5], [-.3, .8], [0, 1], [.3, .8], [.6, .5]], VER = 180;   // de wind draait: vijf richtingen rond de hoofdrichting, met hun gewicht
export function windveld({ H, n, nz, stap, wind }) { const l = Math.hypot(...wind), open = new Float32Array(n * nz), zout = new Float32Array(n * nz), R = DRAAI.map(([a, g]) => [(wind[0] * Math.cos(a) - wind[1] * Math.sin(a)) / l, (wind[1] * Math.cos(a) + wind[0] * Math.sin(a)) / l, g]), som = R.reduce((t, r) => t + r[2], 0), at = (i, j) => i < 0 || j < 0 || i >= n || j >= nz ? -5 : H[Math.round(j) * n + Math.round(i)] ?? -5;
  for (let j = 0; j < nz; j++) for (let i = 0; i < n; i++) { const k = j * n + i, h = H[k]; if (h <= 0) { open[k] = 1; zout[k] = 1; continue; } let o = 0, z = 0;
    for (const [x, y, g] of R) { let t = 0, zee = 0, s = stap; for (; s < VER || !zee && s < 420; s += s < 24 ? stap : s < 80 ? stap * 2 : stap * 5) { const q = at(i + x * s / stap, j + y * s / stap); if (q <= 0) zee ||= s; if (s < VER) t = Math.max(t, (q - h - 1.2) / s); } o += g * (1 - glad(.03, .2, t)); z += g * glad(420, 25, zee || 420); }
    /* op een kam versnelt de wind, in een kom gaat hij eroverheen */ const e = 9, bol = h - (at(i + e, j) + at(i - e, j) + at(i, j + e) + at(i, j - e)) / 4; open[k] = klem(o / som * (.86 + .1 * klem(bol / 2, -2, 1.4))); zout[k] = klem(z / som * (.25 + .75 * open[k])); }
  /* de vijf richtingen gaven strepen: twee keer uitvegen over de buren */ for (const F of [open, zout]) for (let r = 0; r < 2; r++) { const G = F.slice(); for (let j = 2; j < nz - 2; j++) for (let i = 2; i < n - 2; i++) { const k = j * n + i; if (H[k] <= 0) continue; F[k] = (G[k] * 2 + G[k - 1] + G[k + 1] + G[k - n] + G[k + n] + G[k - 2] + G[k + 2] + G[k - 2 * n] + G[k + 2 * n]) / 10; } }
  return { open, zout }; }
/* tot hoeveel wind een soort zich nog thuis voelt (0 tot 1); daarboven verdwijnt ze snel. Wie hier niet staat, verdraagt alles.
   Aleppoden, olijf en tamarisk houden stand op de rug; johannesbrood en steeneik willen de luwte van een helling; donzige eik, els en de besdragende struiken met groot blad staan enkel diep in de dalen */
export const WINDVAST = { aleppoden1: .72, aleppoden2: 1, tamarisk1: 1, olijf2: .72, johannesbrood1: .5, amandel2: .45, parasolden2: .4, zeeden1: .88, kurkeik1: .4, kurkeik2: .5, laricio1: .4, laricio2: .5, steeneik2: .48, steeneik1: .34, eik1: .2, donzeik1: .22, els1: .2, ahorn1: .1, kastanje1: .1, kastanje2: .1,
  arbousier1: .3, sneeuwbal1: .3, vuur1: .3, vlam1: .4, braam1: .5, mirte1: .6, riet1: .7, filaria1: .75 };
export const windpast = (naam, wind, v = WINDVAST[naam] ?? 1) => { return wind <= v ? 1 : klem(1 - (wind - v) / .25); };

/* Scheefgroei: wie jong in de wind staat, groeit van de wind weg. Per boom hoeveel meter opzij per meter hoogte [oost, zuid]; [0, 0] = recht.
   Sterker naarmate de plek opener ligt, minder achter de kroon van een buur aan de windkant, en per boom anders in hoek en richting, zodat ze niet als soldaten staan. Aleppoden en tamarisk geven het meest mee, olijf minder:
   die wordt vooral laag en breed. De maten zijn schattingen: op de kam gemiddeld een 16 tot 20 graden, hoogstens 28; in het dal recht.
   hoogte(x, z) = het land in meter, luw(x, z) = kroon van de buren (0 tot 1), toeval(n) = 0 tot 1, vast per boom */
const GEEFTMEE = { aleppoden1: 1.1, aleppoden2: 1.15, tamarisk1: 1.05, olijf1: .75, olijf2: .75, johannesbrood1: .75, cipres1: .5, zeeden1: .9, kurkeik2: .7 }, MAXSCHEEF = .53;
export function openop(hoogte, x, z, wind) { const l = Math.hypot(...wind), h = hoogte(x, z); let o = 0, som = 0;
  for (const [a, g] of DRAAI) { const u = (wind[0] * Math.cos(a) - wind[1] * Math.sin(a)) / l, w = (wind[1] * Math.cos(a) + wind[0] * Math.sin(a)) / l; let t = 0; for (let s = 6; s < VER; s *= 1.28) t = Math.max(t, (hoogte(x + u * s, z + w * s) - h - 1.2) / s); o += g * (1 - glad(.03, .2, t)); som += g; } return o / som; }
export function scheefstand({ naam, x, z, wind, hoogte, luw, r: kr = 3, toeval }) { const l = Math.hypot(...wind), u = -wind[0] / l, w = -wind[1] / l, buur = Math.max(luw(x - u * (kr + 1.5), z - w * (kr + 1.5)), luw(x - u * (kr + 5), z - w * (kr + 5)) * .8), o = glad(.4, .95, openop(hoogte, x, z, wind)) * (1 - .6 * buur);
  if (o <= 0) return [0, 0]; const r = toeval(1), k = Math.min(MAXSCHEEF, .31 * o * (GEEFTMEE[naam] ?? .85) * (r < .16 ? .3 + r : .7 + .75 * toeval(2))), a = (toeval(3) + toeval(4) - 1) * .75; return [(u * Math.cos(a) - w * Math.sin(a)) * k, (w * Math.cos(a) + u * Math.sin(a)) * k]; }
