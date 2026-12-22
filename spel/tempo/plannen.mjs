/* Wat als de bewoners tijdens het plannen grondstoffen blijven aanvoeren terwijl de speldag stilstaat (Thomas 22 dec)?
   Ritme: 15 s per dag, 8 dagen per seizoen. Tijdens het plannen telt elke 15 s als een 'plandag': alleen dragen, niet bouwen.
   Regels: geen | vrij (onbeperkt) | extra (hoogstens deel c van de handen van één seizoen, gratis erbij) | voorschot (zelfde grens, maar het werk gaat af van het komende seizoen).
   extra en voorschot worden geleidelijk trager (halvering ~83 s), zodat het dragen nooit bruusk stopt.
   node spel/tempo/plannen.mjs [eilanden] [jaren=8] */
import { generateWorld, resourceMap, plekScore } from '../../wereld/js/world.js';
import * as E from '../eco/eco.js';
import * as BW from '../eco/bouw.js';
import * as SP from '../eco/spel.js';
import * as HA from '../eco/handen.js';
import * as KL from '../eco/kalender.js';
import * as WP from '../eco/werkplaats.js';
import { verrijk } from '../eco/plekken.js';
const [EIL = '11,23,37,5', JAREN = '8'] = process.argv.slice(2), WENSPLAN = { wonen: 'hut', water: 'put', voorraad: 'graanschuur', samen: 'plein', warmte: 'houthakker' };
const rng = z => () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// DRUK=1: een bouwer die elk seizoen tot 8 werken plant, ook als het dorp het te veel vindt (dan zijn de handen de rem)
const DRUK = !!process.env.DRUK, KORT = DRUK || process.env.KORT ? [1, 10] : null;
const REGELS = [['geen', 0], ['vrij', 0], ['extra', .25], ['voorschot', .25], ['voorschot', .5]], WACHT = [1, 3, 10, 30];   // minuten plannen per seizoen
function speel(w, r, start, eiland, regel, c, min, zaad) {
  const s = SP.nieuwDorp(w, r, start, eiland), R = rng(zaad), open = () => s.projecten.filter(p => p.fase !== 'klaar'), bezig = x => open().some(p => p.soort === x);
  const plaats = (x, o = {}) => { const i = SP.dichtstePlek(s, x, o); return i >= 0 && BW.plan(s, x, [i], { toch: true }).ok; };
  for (const x of ['houthakker', 'leemput', 'hut', 'hut', 'hut']) plaats(x, { start: true });
  let dq = s.jdag - KL.QSTART[2], vrij = Math.max(0, E.vrijeArbeid(s)), schuld = 0, dagen = 0, metDrager = 0, planDagen = 0, wachtDagen = 0, m8 = null; const bouwtijd = [];
  const plannen = () => { let n = 0; const doe = x => { if (n < (DRUK ? 8 : 3) && plaats(x)) n++; };
    for (const p of open()) if (p.wacht?.mat && /richt/.test(p.wacht.waarom || '')) { const ws = Object.keys(BW.WIN).find(k => BW.WIN[k].geeft.includes(p.wacht.mat)); if (ws && !bezig(ws)) doe(ws); }
    if (DRUK) for (const x of ['huis', 'graanschuur', 'veldmuur', 'put', 'terras', 'kalkoven', 'huis']) if (open().length < 14 && R() < .8) doe(x);
    if (BW.drukte(s).seizoenen < BW.DRUK.veel) { if (s.huizen * s.p.huis.plaats < s.mensen + 2 && open().filter(p => /^(hut|huis)$/.test(p.soort)).length < 2) doe(s.mensen > 25 ? 'huis' : 'hut');
      for (const x of s.wensen || []) if (WENSPLAN[x] && !bezig(WENSPLAN[x])) doe(WENSPLAN[x]);
      for (const [a, k] of Object.entries(WP.WERK_VAN)) if (s.ambacht[a] && !s.projecten.some(p => p.soort === k)) doe(k);
      const eigen = ['akker', 'tuin', 'weide', 'huis', 'veldmuur', 'boomgaard', 'put', 'graanschuur', 'kalkoven', 'hooiland']; if (R() < .7) doe(eigen[Math.floor(R() * eigen.length)]); } };
  // alleen dragen: het bouwen zelf staat stil. budget = handen voor deze plandag, in dezelfde eenheid als de vrije arbeid van een dag
  function plandag(budget) { const last = s.handenAan === false ? 0 : HA.last(s), md = s.projecten.map(p => p.minDagen), d0 = s.dag, e0 = s.extra || 0; for (const p of s.projecten) if (p.fase !== 'klaar') p.minDagen = 1e12;
    const hand = BW.dag(s, budget * BW.DAGEN + last); s.projecten.forEach((p, k) => { if (md[k] === undefined) delete p.minDagen; else p.minDagen = md[k]; }); s.dag = d0;
    const v = new Map(); let dr = 0; for (const h of hand) if (h.wie === 'drager' || h.wie === 'ezel') { dr++; if (s.win?.has(h.van)) v.set(h.van, h.last); } for (const [cel, m] of v) { const g = SP.winGebruik(s, cel, m); if (g) plaats(g.winSoort); }
    return { dr, gebruikt: (s.extra || 0) - e0 }; }
  const eindDag = +JAREN * 48;
  while (dagen < eindDag) {
    // planmoment: eerst plannen, dan wachten (het ergste geval: alles ligt al klaar om naar toe te dragen)
    plannen(); for (const p of s.projecten) p.d0 ??= dagen; const dagNorm = Math.max(0, vrij - HA.last(s)) / BW.DAGEN, plafond = c * dagNorm * KL.DAGEN6; schuld = 0;
    if (regel !== 'geen') for (let k = 0; k < min * 4; k++) { planDagen++; const b = regel === 'vrij' ? dagNorm : plafond * (Math.exp(-k / 8) - Math.exp(-(k + 1) / 8));
      const nodig = open().some(p => Object.entries(p.nodig).some(([m, a]) => p.aanwezig[m] < a - 1e-6 && p.bronnen[m])); const u = b > 0 ? plandag(b) : { dr: 0, gebruikt: 0 }; if (nodig) { wachtDagen++; if (u.dr) metDrager++; } if (regel === 'voorschot') schuld += u.gebruikt; }
    let nieuw = false; while (!nieuw && dagen < eindDag) { dagen++;
      const { gebeurt } = SP.speeldag(s, vrij - schuld / KL.DAGEN6 * BW.DAGEN); for (const g of gebeurt) { if (g.soort === 'klaar' && !BW.PLAN[g.pr.soort].win && g.pr.d0 != null) bouwtijd.push(dagen - g.pr.d0); if (g.soort === 'zesde') nieuw = true; if (g.soort === 'uitgeput') plaats(g.winSoort); }
      if (++dq >= BW.DAGEN) { dq = 0; SP.seizoenEinde(s); vrij = Math.max(0, E.vrijeArbeid(s)); } SP.standVan(s, E.welzijn(s).totaal); }
    if (dagen >= eindDag / 4 && !m8) m8 = s.projecten.filter(p => p.fase === 'klaar').length;
  }
  return { eiland, regel, c, min, vroeg: m8, klaar: s.projecten.filter(p => p.fase === 'klaar' && !BW.PLAN[p.soort].win).length, win: s.projecten.filter(p => BW.PLAN[p.soort].win).length, bouwdagen: bouwtijd.reduce((a, b) => a + b, 0) / Math.max(1, bouwtijd.length), mensen: s.mensen, huizen: s.huizen, welzijn: E.welzijn(s).totaal, beweegt: wachtDagen ? metDrager / wachtDagen : null, vraag: planDagen ? wachtDagen / planDagen : null };
}
for (const e of EIL.split(',')) { const w = generateWorld(+e, { natuur: true }), r = verrijk(w, resourceMap(w)), kand = []; for (let i = 0; i < w.N; i++) { const p = plekScore(w, r, i); if (p.score > -1e9) kand.push([i, p.score]); } kand.sort((a, b) => b[1] - a[1]);
  const start = (kand.slice(0, 60).find(([i]) => E.sticht(w, r, i, 1).bron.soort >= 2) || kand[0])[0];
  for (const zaad of process.env.ZAAD ? process.env.ZAAD.split(',').map(Number) : DRUK ? [1, 2] : [1, 2, 3]) for (const [regel, c] of REGELS) for (const min of regel === 'geen' ? [0] : KORT || WACHT) console.log(JSON.stringify(speel(w, r, start, +e, regel, c, min, zaad * 100 + +e))); }
