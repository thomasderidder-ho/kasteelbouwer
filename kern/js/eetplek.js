/* Waar de eetbare planten staan. Het spel (ronde/js/planten.js) kiest per soort een paar groeiplaatsen rond het kamp; hier krijgt elke plaats de echte plant, in een groepje zoals ze in het wild zaait.
   Ze staan enkel daar: wat je ziet, kan je ontdekken en plukken. Zo blijven ze ook zeldzaam en veranderen de vooraf berekende plantenlijsten niet.
   Bij het laden staan er lege plaatsen klaar (reserve). Zodra het kamp gekozen is, zet planten.oogst([{ id, x, z }]) ze op hun plek; opnieuw oproepen verzet ze. */
import { h2, klem } from './land.js';
import { X0, Z0, NX } from './maat.js';
import { UK } from './kruidlaag.js';
import { KARAKTER, karakter } from './karakter.js';
import { EILAND } from './eilanden/nu.js';
import { EILANDSOORTEN } from './eilandflora.js';
import { zetGrasvrij } from './extraplant.js';
import { oudIn } from './groep.js';
import { NIEUWHOUT } from './nieuwhout.js';
const HARD = /^(graniet|lei|lava|zandsteen)$/.test(EILAND?.gesteente ?? 'graniet');
/* naam in het spel: [vorm, aantal per plaats, straal van het groepje in meter, waar: K enkel kalk, klei en zand, G enkel harde steen, nat: zo dicht mogelijk bij het water] */
const SOORT = {
  kardoen: ['kardoen1', 7, 2.2, 'K'], zwartmoeskervel: ['smyrnium1', 8, 2.2], strandbiet: ['strandbiet1', 6, 2.4], zeevenkel: ['zeevenkel1', 6, 1.8], venkel: ['venkel1', 4, 2.2], blaassilene: ['silene1', 7, 1.8],
  look: ['look1', 11, 1.5, 'G', 1], netel: ['netel1', 8, 1.4], cichorei: ['cichorei1', 5, 2.4], waterkers: ['waterkers1', 9, 1.2, '', 1], bosaardbei: ['bosaardbei1', 12, 1.4, 'G'],
  johannesbrood: ['johannesbrood1', 1, 1, 'K'], druif: ['druif1', 1, 1.5, '', 1], vlier: ['vlier1', 2, 3.4, 'G', 1], sleedoorn: ['sleedoorn1', 3, 2.4, 'G'], peer: ['wildepeer1', 1, 1, 'G'], meidoorn: ['meidoorn1', 2, 4],
  sorbus: ['peerlijsterbes1', 1, 1, 'G'], kweepeer: ['kweepeer1', 1, 1], roos: ['roos1', 2, 2.4], rozemarijn: ['rozemarijn1', 3, 2.2], tijm: ['tijm1', 8, 1.6], nepita: ['nepita1', 5, 1.5], laurier: ['laurier1', 2, 2.4, '', 1],
  mastiek: ['mastiek1', 2, 2.4], kappertje: ['kappertje1', 3, 1.8, 'K'], olijfwilg: ['olijfwilg1', 1, 1] }, PER = 3;
/* een vaste plant op een goede plek wordt met de jaren een groepje reuzen: de oudste in het midden, jonge aan de rand */
const REUS = { kardoen: 2.25, zwartmoeskervel: 1.12, venkel: 1.2 };
const hier = Object.entries(globalThis.__kruid && globalThis.__eet !== false && globalThis.__jaar1 ? SOORT : {}).filter(([, s]) => EILAND?.alles || !s[3] || s[3] === (HARD ? 'G' : 'K')), GEKEND = new Set(['kardoen1', 'mastiek1', ...EILANDSOORTEN]);
/* vormen die dit eiland nog niet had */
export const EETHIER = hier.map(([, s]) => s[0]).filter(n => !GEKEND.has(n)).concat(EILAND?.alles ? [...NIEUWHOUT, 'vijg2', 'vijg3', 'vijg4', 'vijg5', 'vijg6', 'olijf3', 'olijf4', 'olijf5', 'cipres2', 'taxus5', 'kermeseik2'] : globalThis.__kruid ? ['taxus5', ...(EILANDSOORTEN.includes('kermeseik1') ? ['kermeseik2'] : [])] : []);   /* vijg als struik, tegen en over een muur, en de olijven voor een gaard: voorlopig enkel in de plantenviewer, want ze horen bij tuinen en muren */

/* lege plaatsen, achteraan in de plantenlijst, zodat de nummers van alle andere planten gelijk blijven */
export function reserve(S) { if (EILAND?.alles) return []; const ix = Object.fromEntries(S.map(s => [s.naam, s.nr])), L = []; for (const [id, [vorm, n]] of hier) if (ix[vorm] !== undefined) for (let i = 0; i < n * PER; i++) L.push({ s: ix[vorm], id, x: 0, y: -999, z: 0, d: h2(L.length, 91) * 6.283, sx: 1, sy: 1, l: 1, g: 2, m: 1, leeg: true, weg: true }); return L; }

/* zet elk groepje op zijn plaats: de eerste plant op de plek zelf, de andere eromheen, naar buiten toe kleiner; niet in een boom of struik, niet op een pad en niet op een rotswand */
export function zetReserve({ L, plaatsen, S, P, land, voet, wind }) { for (const p of P) if (p.wijk) p.wijk = p.weg = false; for (const p of L) p.leeg = p.weg = true; const W = land.wei; if (W) for (let i = 3; i < W.length; i += 4) W[i] = 0; zetGrasvrij(W); const vrij = {}, G = land.raster.grof, buren = [], groot = (x, z, r) => buren.some(p => Math.hypot(p.x - x, p.z - z) < r + S[p.s].r * p.sx * .75);
  for (const p of L) (vrij[p.id] ??= []).push(p); const gebruikt = [];
  for (const [nr, q] of plaatsen.entries()) { const s = SOORT[q.id], rij = vrij[q.id], van = gebruikt.length; if (!s || !rij) continue; buren.length = 0; for (const p of P) if (!p.leeg && Math.abs(p.x - q.x) < 14 && Math.abs(p.z - q.z) < 14 && S[p.s].h * p.sy > .7) buren.push(p);
    for (let i = 0; i < s[1] && rij.length; i++) { const p = rij.shift(), vorm = S[p.s], hout = vorm.h > 1.2, r = hout ? vorm.r * .7 : .2; let best = null, top = -1e9;
      for (let k = 0; k < 14; k++) { const a = h2(nr * 31 + i, k + 3) * 6.283, ver = h2(nr * 13 + i, 77) < .22 ? 2.3 : 1, d = (i ? .3 + s[2] * h2(nr * 17 + i, k + 41) ** .8 * ver : .12 * k) * (hout && i ? 1.2 : 1), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d, st = Math.hypot(G(x + 1, z) - G(x - 1, z), G(x, z + 1) - G(x, z - 1)) / 2;
        if (G(x, z) < .5 || (land.padAf && land.padAf(x, z) < (hout ? 1.2 : .4))) continue; const w = (groot(x, z, r) ? -2 : 0) - st * 1.4 - d * .12 + (s[4] ? land.van(x, z, 0) * 2 : 0) - (gebruikt.some(g => Math.hypot(g[0] - x, g[1] - z) < g[2] + r * .8) ? 3 : 0); if (w > top) { top = w; best = [x, z, d]; } }
      if (!best) continue; const jong = i ? oudIn(s[0], best[2] / s[2], h2(nr, i + 61)) : .92, groep = REUS[q.id] ?? 1, m = KARAKTER ? 1 + (groep - 1) * jong : (hout ? .9 : .82) + .28 * h2(nr, i + 61) - (i ? .16 * best[2] / s[2] : 0); gebruikt.push([best[0], best[1], r]); Object.assign(p, { x: best[0], z: best[1], y: G(best[0], best[1]) - voet(vorm) * m, sx: KARAKTER ? 1 + (groep ** .6 - 1) * jong : m, sy: m * (.94 + .12 * h2(nr, i + 71)), m, l: .92 + .16 * h2(nr, i + 81), leeg: false, weg: false, hel: undefined }); if (KARAKTER) { karakter(p, { h: vorm.h }, nr * 97 + i + 50000, wind, jong); if (hout) { p.sx = Math.max(p.sx, .62); p.sy = Math.max(p.sy, .62); } } p.R = vorm.R * Math.max(p.sx, p.sy); }
    /* waar lage kruiden groeien, wijken het gras en de struikjes die er bovenop zouden staan: anders zie je ze niet. Bomen blijven (g = 0). Kanaal a van de veldkaart = open plek, zie grashoog in kruidlaag.js */
    if (S[L.find(p => p.id === q.id).s].h < 1.2) { const M = gebruikt.slice(van); for (const p of P) if (!p.id && p.g !== 0 && Math.abs(p.x - q.x) < 7 && Math.abs(p.z - q.z) < 7) { const h = S[p.s].h * p.sy; if (h < 3.2 && M.some(g => Math.hypot(g[0] - p.x, g[1] - p.z) < (h < 1.1 ? .35 + Math.min(.5, p.R * .6) : .3 + p.R * .85))) p.wijk = p.weg = true; }
      if (W) for (const [x, z] of M) for (let j = Math.floor(z - Z0); j < Math.floor(z - Z0) + 2; j++) for (let i = Math.floor(x - X0); i < Math.floor(x - X0) + 2; i++) W[(j * NX + i) * 4 + 3] = 255; } }
  if (UK.tWei.value) UK.tWei.value.needsUpdate = true; }
