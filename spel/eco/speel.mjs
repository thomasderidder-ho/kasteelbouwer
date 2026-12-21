// Testspelers zonder beeld die HETZELFDE spel spelen als het scherm: dezelfde regels uit spel.js en bouw.js.
// node spel/eco/speel.mjs [eilanden=11,23,37] [jaren=12] [types=braaf,zuinig,bouwwoede]
// Per eiland: stichten op de beste plek (zoals de eerste voorgestelde plek op het scherm), dan elk seizoen 12 speldagen.
// Wat de testspeler niet heeft: verkennen (alles telt als gekend), echte bomen (hout volgt de grondstofkaart).
import { generateWorld, resourceMap, plekScore } from '../../wereld/js/world.js';
import * as E from './eco.js';
import * as BW from './bouw.js';
import * as SP from './spel.js';
import { verrijk } from './plekken.js';

const [EIL = '11,23,37', JAREN = '12', TYPES = 'braaf,zuinig,bouwwoede'] = process.argv.slice(2);
const SPELER = {
  // hoe vaak plant hij iets, en wat
  braaf: { wensen: true, hutBijKrap: true, extra: [] },
  zuinig: { wensen: false, hutBijKrap: false, extra: [] },
  bouwwoede: { wensen: true, hutBijKrap: true, extra: ['akker', 'weide', 'tuin', 'veldmuur', 'put', 'graanschuur', 'huis'] },
};
const WENSPLAN = { wonen: 'hut', water: 'put', voorraad: 'graanschuur', samen: 'plein', verbonden: null, rust: null, werk: null, aanzien: null, warmte: 'houthakker' };

function speel(eiland, type) {
  const w = generateWorld(+eiland, { natuur: true }), r = verrijk(w, resourceMap(w)), T = SPELER[type];
  // zoals de voorgestelde plekken op het scherm: hoogste plekScore, met voorkeur voor een rivier of bron (de testspeler leest de plekkaart)
  const kand = []; for (let i = 0; i < w.N; i++) { const p = plekScore(w, r, i); if (p.score > -1e9) kand.push([i, p.score]); } kand.sort((a, b) => b[1] - a[1]);
  const best = (kand.slice(0, 60).find(([i]) => E.sticht(w, r, i, 1).bron.soort >= 2) || kand[0])[0];
  const s = SP.nieuwDorp(w, r, best, +eiland), log = [], fout = [];
  const plan = (soort, cellen) => { const r2 = BW.plan(s, soort, cellen, { toch: true }); if (!r2.ok) fout.push(soort + ': ' + r2.waarom); return r2.ok; };
  const plaats = soort => { const c = SP.dichtstePlek(s, soort, { start: soort === 'hut' && s.huizen < 3 }); return c >= 0 && plan(soort, [c]); };
  // begin zoals op het scherm: houthakker, leemput, drie hutten
  for (const soort of ['houthakker', 'leemput', 'hut', 'hut', 'hut']) plaats(soort);
  const verhuis = []; let jaar0 = s.jaar;
  for (let z = 0; z < +JAREN * 4; z++) {
    // de speler beslist bij het begin van het seizoen
    const open = s.projecten.filter(p => p.fase !== 'klaar').length;
    if (open < 6) {
      if (T.hutBijKrap && s.huizen * s.p.huis.plaats < s.mensen + 2) plaats(s.mensen > 25 && s.gebouwen.huis ? 'huis' : 'hut');
      if (T.wensen) for (const wn of s.wensen || []) if (WENSPLAN[wn] && !s.projecten.some(p => p.fase !== 'klaar' && p.soort === WENSPLAN[wn])) plaats(WENSPLAN[wn]);
      for (const x of T.extra) if (s.R() < .25) plaats(x);
    }
    const vrij = Math.max(0, E.vrijeArbeid(s));
    for (let d = 0; d < BW.DAGEN; d++) { const { gebeurt } = SP.speeldag(s, vrij);
      for (const g of gebeurt) if (g.soort === 'uitgeput') { const c = SP.dichtstePlek(s, g.winSoort, {}, g.cel); if (c >= 0) { plan(g.winSoort, [c]); verhuis.push(g.winSoort); } } }
    const { gebeurt } = SP.seizoenEinde(s);
    SP.standVan(s, E.welzijn(s).totaal);
    if (s.jaar !== jaar0) { jaar0 = s.jaar; log.push({ jaar: s.jaar, mensen: Math.round(s.mensen), huizen: s.huizen, welzijn: +E.welzijn(s).totaal.toFixed(2), stand: SP.STAND[s.stand || 0].naam, wacht: s.projecten.filter(p => p.wacht && p.fase !== 'klaar').length }); }
  }
  return { eiland, type, log, fout: [...new Set(fout)].slice(0, 5), verhuis: verhuis.length };
}
for (const e of EIL.split(',')) for (const t of TYPES.split(',')) {
  const t0 = Date.now(), u = speel(e, t), L = u.log.at(-1) || {};
  console.log(`eiland ${e} ${t.padEnd(10)} jaar ${L.jaar} mensen ${L.mensen} huizen ${L.huizen} welzijn ${L.welzijn} ${L.stand} wacht ${L.wacht} verhuisd ${u.verhuis} (${Date.now() - t0} ms)${u.fout.length ? '  geweigerd: ' + u.fout.join(' | ') : ''}`);
}
