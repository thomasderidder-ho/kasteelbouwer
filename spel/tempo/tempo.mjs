/* Temposimulatie: een speler die ook rondzwerft, op de ECHTE spelregels (spel/eco).
   Vraag: hoe lang mag een speldag duren, en moet de tijd stilstaan bij elk seizoen, als je graag wandelt én het dorp wil zien groeien?
   node spel/tempo/tempo.mjs [eilanden=11,23,37,5] [uren=3] [schaal=1]   → JSON-regels op stdout
   Klok = echte seconden. De speler is altijd in één van drie toestanden: plannen, in het dorp kijken, of zwerven.
   Het gedrag (duur van een wandeling enz.) is een AANNAME; schaal vermenigvuldigt de duur van de wandelingen (gevoeligheid).
   Gemeten wordt ritme, niet plezier. */
import { generateWorld, resourceMap, plekScore } from '../../wereld/js/world.js';
import * as E from '../eco/eco.js';
import * as BW from '../eco/bouw.js';
import * as SP from '../eco/spel.js';
import * as KL from '../eco/kalender.js';
import * as WP from '../eco/werkplaats.js';
import { verrijk } from '../eco/plekken.js';

const [EIL = '11,23,37,5', UREN = '3', SCHAAL = '1'] = process.argv.slice(2);
// dorp / zwerf = mediaan in seconden van één keer kijken en één wandeling; kijk = overzicht voor het plannen, plan = seconden per plan
const SPELER = {
  zwerver: { dorp: 45, zwerf: 240, kijk: 12, plan: 20, max: 2 },
  gemengd: { dorp: 90, zwerf: 150, kijk: 12, plan: 20, max: 3 },
  bouwer:  { dorp: 200, zwerf: 60, kijk: 10, plan: 15, max: 4 },
  kind:    { dorp: 45, zwerf: 75, kijk: 15, plan: 25, max: 2 },
};
// stop = de tijd staat stil bij elk nieuw seizoen tot de speler plant en op ▶ tikt (zo is het nu);
// door = is de speler op wandel, dan begint het seizoen vanzelf; in het dorp stopt het zoals nu
// adem = zoals door, maar de tijd loopt trager zolang de speler op wandel is (zw = seconden per dag tijdens het zwerven)
const VAR = [2, 4, 8, 12, 16].map(dag => ({ naam: 'stop', dag, zw: dag })).concat([4, 8, 12, 16, 24].map(dag => ({ naam: 'door', dag, zw: dag, door: true })), [[4, 12], [8, 16], [8, 24]].map(([dag, zw]) => ({ naam: 'adem', dag, zw, door: true })));
const WENSPLAN = { wonen: 'hut', water: 'put', voorraad: 'graanschuur', samen: 'plein', warmte: 'houthakker' };
const rng = z => () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const med = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
const deel = (a, f) => a.length ? a.filter(f).length / a.length : null;

function speel(w, r, start, eiland, type, v) {
  const T = SPELER[type], R = rng(eiland * 1000 + type.length * 7 + 1), s = SP.nieuwDorp(w, r, start, eiland);
  const lognorm = m => m * Math.exp(.5 * Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()));
  const plan = (soort, c) => BW.plan(s, soort, c, { toch: true }).ok, plaats = (soort, o = {}) => { const c = SP.dichtstePlek(s, soort, o); return c >= 0 && plan(soort, [c]); };
  for (const x of ['houthakker', 'leemput', 'hut', 'hut', 'hut']) plaats(x, { start: true });
  const open = () => s.projecten.filter(p => p.fase !== 'klaar'), bezig = x => open().some(p => p.soort === x);
  // één keer plannen: eerst wat het dorp nodig heeft, dan een eigen idee; niet meer dan het dorp aankan
  function plannen() {
    let n = 0; const doe = x => { if (n < T.max && plaats(x)) n++; };
    for (const p of open()) if (p.wacht?.mat && /richt/.test(p.wacht.waarom || '')) { const ws = Object.keys(BW.WIN).find(k => BW.WIN[k].geeft.includes(p.wacht.mat)); if (ws && !bezig(ws)) doe(ws); }
    if (BW.drukte(s).seizoenen < BW.DRUK.veel) {
      if (s.huizen * s.p.huis.plaats < s.mensen + 2 && open().filter(p => p.soort === 'hut' || p.soort === 'huis').length < 2) doe(s.mensen > 25 ? 'huis' : 'hut');
      for (const x of s.wensen || []) if (WENSPLAN[x] && !bezig(WENSPLAN[x])) doe(WENSPLAN[x]);
      for (const [a, wk] of Object.entries(WP.WERK_VAN)) if (s.ambacht[a] && !s.projecten.some(p => p.soort === wk)) doe(wk);
      const eigen = ['akker', 'tuin', 'weide', 'huis', 'veldmuur', 'boomgaard', 'put', 'graanschuur', 'kalkoven', 'hooiland']; if (R() < .6) doe(eigen[Math.floor(R() * eigen.length)]);
    }
    return n;
  }
  // wat er zichtbaar verandert: 2 = mijlpaal (iets is af, het schip, een feest, een ontdekking), 1 = kleine stap (werf een fase verder, nieuw veld, mensen erbij)
  const fase = new Map(), nieuwFase = () => { let n = 0; for (const p of s.projecten) { if (p.fase === 'klaar') { fase.delete(p.id); continue; } const f = p.fase === 'bouwen' ? 'b' + BW.stadium(p) : p.fase; if (fase.get(p.id) !== f) { if (fase.has(p.id)) n++; fase.set(p.id, f); } } return n; };
  let dq = s.jdag - KL.QSTART[2], vrij = Math.max(0, E.vrijeArbeid(s));
  function speeldag(t) {
    const uit = []; const { gebeurt } = SP.speeldag(s, vrij); let nieuwSeizoen = false;
    const kijk = g => { const P = g.pr && BW.PLAN[g.pr.soort];
      if (g.soort === 'zesde') { nieuwSeizoen = true; for (const p of s.projecten) delete p.later; }
      else if (g.soort === 'klaar') { uit.push([t, P.land || P.win ? 1 : 2, g.pr.soort]); if (g.pr.soort === 'huis' && g.pr.t0 != null) duur.push(t - g.pr.t0); }
      else if (g.soort === 'uitgeput') plaats(g.winSoort);
      else if (['schip', 'oogst', 'ontdekking'].includes(g.soort)) uit.push([t, 2, g.soort]);
      else if (['groei', 'aanbouw', 'herdekt', 'ambacht', 'vertrek'].includes(g.soort)) uit.push([t, 1, g.soort]); };
    gebeurt.forEach(kijk); dq++;
    if (dq >= BW.DAGEN) { dq = 0; SP.seizoenEinde(s).gebeurt.forEach(kijk); vrij = Math.max(0, E.vrijeArbeid(s)); }
    if (SP.standVan(s, E.welzijn(s).totaal).gestegen) uit.push([t, 2, 'stand']);
    for (let k = nieuwFase(); k > 0; k--) uit.push([t, 1, 'werf']);
    return { uit, nieuwSeizoen };
  }
  const duur = [], alle = [], terug = [], wandel = [], seizoen = [], stand = {}; let t = 0, tDag = 0, dagen = 0, lopend = true, wacht = false, oproep = 0, plannenN = 0, momenten = 0;
  const tijd = { plannen: 0, dorp: 0, zwerf: 0 }, stil = { dorp: 0, zwerf: 0 }; let rest = 0, toest = 'dorp', eind = lognorm(T.dorp), sinds = 0, gezien = 0, mijl = 0, mijlGezien = 0, mijlFeest = 0, wachtFeest = [];
  const spoor = process.env.SPOOR ? [] : null;   // SPOOR=1: het verloop per seconde, voor een tekening
  nieuwFase();
  const gaPlannen = () => { momenten++; const k0 = s.projecten.length, n = plannen(); plannenN += n; for (const p of s.projecten.slice(k0)) { p.t0 = t; if (!wacht && lopend) p.later = true; } for (const p of s.projecten) if (!fase.has(p.id) && p.fase !== 'klaar') fase.set(p.id, p.fase); rest = Math.max(0, toest === 'dorp' ? eind - t : 0); toest = 'plannen'; eind = t + T.kijk + n * T.plan; };
  while (t < +UREN * 3600) {
    t++; tijd[toest]++; const loopt = !wacht && toest !== 'plannen'; if (!loopt && toest !== 'plannen') stil[toest]++;
    if (spoor) { const k = toest + (loopt ? '+' : '-'), l = spoor.at(-1); if (l && l[0] === k) l[2] = t; else spoor.push([k, t - 1, t]); }
    if (loopt && ++tDag >= (toest === 'zwerf' ? v.zw : v.dag)) { tDag = 0; dagen++; const { uit, nieuwSeizoen } = speeldag(t); alle.push(...uit);
      for (const u of uit) if (u[1] === 2) { mijl++; if (toest === 'dorp') { mijlGezien++; mijlFeest++; } else wachtFeest.push(dagen); }
      if (toest === 'dorp') gezien = alle.length;
      if (nieuwSeizoen) { if (toest === 'dorp') wacht = true; else if (!v.door) { wacht = true; oproep++; } } }
    for (const u of [1, 2, 3]) if (t >= u * 3600 && !stand[u]) stand[u] = { mensen: Math.round(s.mensen), huizen: s.huizen, jaren: +(dagen / 48).toFixed(1), stand: SP.STAND[s.stand || 0].naam };
    if (toest === 'dorp' && wacht) { gaPlannen(); continue; }
    if (t < eind) continue;
    if (toest === 'plannen') { wacht = false; toest = 'dorp'; eind = t + rest; }
    else if (toest === 'dorp') { toest = 'zwerf'; sinds = t; gezien = alle.length; eind = t + lognorm(T.zwerf * +SCHAAL); }
    else { const nieuw = alle.slice(gezien); terug.push([nieuw.length, nieuw.filter(x => x[1] === 2).length]); wandel.push(t - sinds); gezien = alle.length;
      mijlFeest += wachtFeest.filter(d => dagen - d <= 8).length; wachtFeest = [];   // 'het feest wacht': hoogstens één seizoen (8 dagen)
      toest = 'dorp'; eind = t + lognorm(T.dorp); const leeg = open().length < 2; if (v.door && !wacht && leeg) gaPlannen(); }
  }
  const uur = t / 3600, gat = (l, t0) => l.map((x, k) => x - (k ? l[k - 1] : t0)).filter(x => x > 0), m2 = alle.filter(x => x[1] === 2).map(x => x[0]);
  return { eiland, type, naam: v.naam, dag: v.dag, zw: v.zw, schaal: +SCHAAL, jaren: +(dagen / 48 / uur).toFixed(2), minPerJaar: +(t / 60 / (dagen / 48)).toFixed(1), seizoenSec: v.dag * 8,
    zwerfDeel: +(tijd.zwerf / t).toFixed(2), planDeel: +(tijd.plannen / t).toFixed(2), zwerfStil: +(stil.zwerf / Math.max(1, tijd.zwerf)).toFixed(3), oproep10: +(oproep / (tijd.zwerf / 600)).toFixed(2),
    kleinMin: +(alle.length / (t / 60)).toFixed(2), mijl10: +(m2.length / (t / 600)).toFixed(2), mijlGat: med(gat(m2, 0)), mijlGat90: gat(m2, 0).sort((a, b) => a - b)[Math.floor(gat(m2, 0).length * .9)] ?? null,
    terugMed: med(terug.map(x => x[0])), terugNiets: +(deel(terug, x => x[0] === 0) ?? 0).toFixed(3), terugGoed: +(deel(terug, x => x[0] >= 1 && x[0] <= 6) ?? 0).toFixed(3), terugVeel: +(deel(terug, x => x[0] > 12) ?? 0).toFixed(3), terugMijl: +(deel(terug, x => x[1] > 0) ?? 0).toFixed(3),
    mijlGezien: +(mijlGezien / Math.max(1, mijl)).toFixed(3), mijlFeest: +(mijlFeest / Math.max(1, mijl)).toFixed(3), huisMin: duur.length ? +(med(duur) / 60).toFixed(1) : null, plan10: +(momenten / (t / 600)).toFixed(2), stand, ...(spoor ? { spoor, mijlpalen: alle.filter(x => x[1] === 2), klein: alle.filter(x => x[1] === 1).map(x => x[0]) } : {}) };
}
for (const e of EIL.split(',')) {
  const w = generateWorld(+e, { natuur: true }), r = verrijk(w, resourceMap(w)), kand = []; for (let i = 0; i < w.N; i++) { const p = plekScore(w, r, i); if (p.score > -1e9) kand.push([i, p.score]); } kand.sort((a, b) => b[1] - a[1]);
  const start = (kand.slice(0, 60).find(([i]) => E.sticht(w, r, i, 1).bron.soort >= 2) || kand[0])[0];
  for (const type of Object.keys(SPELER)) for (const v of VAR) if ((!process.env.DAG || process.env.DAG.split(',').includes(String(v.dag))) && (!process.env.SOORT || process.env.SOORT.split(',').includes(v.naam))) { const t0 = Date.now(); console.log(JSON.stringify(speel(w, r, start, +e, type, v))); if (process.env.TRAAG) console.error(e, type, v.naam, v.dag, Date.now() - t0); }
}
