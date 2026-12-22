// Testspelers zonder beeld die HETZELFDE spel spelen als het scherm: dezelfde regels uit spel.js en bouw.js.
// node spel/eco/speel.mjs [eilanden=11,23,37] [jaren=12] [types=braaf,zuinig,bouwwoede]
// Per eiland: stichten op de beste plek (zoals de eerste voorgestelde plek op het scherm), dan elk seizoen 12 speldagen.
// Wat de testspeler niet heeft: verkennen (alles telt als gekend), echte bomen (hout volgt de grondstofkaart).
import * as GA from './gaard.js';
import * as HA from './handen.js';
import * as KL from './kalender.js';
import * as WP from './werkplaats.js';
import { generateWorld, resourceMap, plekScore } from '../../wereld/js/world.js';
import * as E from './eco.js';
import * as BW from './bouw.js';
import * as SP from './spel.js';
import * as QS from './queesten.js';
import { verrijk } from './plekken.js';
const hexD = SP.hexD;

const [EIL = '11,23,37', JAREN = '12', TYPES = 'braaf,zuinig,bouwwoede'] = process.argv.slice(2);
const SPELER = {
  // hoe vaak plant hij iets, en wat
  braaf: { wensen: true, hutBijKrap: true, extra: [] },
  zuinig: { wensen: false, hutBijKrap: false, extra: [] },
  herstel: { wensen: true, hutBijKrap: true, naarZone: true, extra: [] },
  helper: { wensen: false, hutBijKrap: true, queesten: true, raad: true, extra: [] },
  bouwwoede: { wensen: true, hutBijKrap: true, extra: ['akker', 'weide', 'hooiland', 'tuin', 'boomgaard', 'veldmuur', 'put', 'graanschuur', 'huis', 'kalkoven'] },
  teveel: { wensen: true, hutBijKrap: true, geenRem: true, kans: .9, extra: ['akker', 'weide', 'tuin', 'veldmuur', 'put', 'graanschuur', 'huis', 'huis', 'terras', 'omheining'] },
};
const WENSPLAN = { wonen: 'hut', water: 'put', voorraad: 'graanschuur', samen: 'plein', verbonden: null, rust: null, werk: null, aanzien: null, warmte: 'houthakker' };

function speel(eiland, type) {
  const w = generateWorld(+eiland, { natuur: true }), r = verrijk(w, resourceMap(w)), T = SPELER[type];
  // zoals de voorgestelde plekken op het scherm: hoogste plekScore, met voorkeur voor een rivier of bron (de testspeler leest de plekkaart)
  const kand = []; for (let i = 0; i < w.N; i++) { const p = plekScore(w, r, i); if (p.score > -1e9) kand.push([i, p.score]); } kand.sort((a, b) => b[1] - a[1]);
  const best = (kand.slice(0, 60).find(([i]) => E.sticht(w, r, i, 1).bron.soort >= 2) || kand[0])[0];
  // SLECHT=1: stichten op een slechte plek (geen zeker water) dicht bij de beste, om het herstel te toetsen
  let start = best; if (process.env.SLECHT) { for (const [i] of kand.slice(0, 4000)) { if (hexD(w, i, best) < 8 || hexD(w, i, best) > 30) continue; if (E.sticht(w, r, i, 1).bron.soort <= 1) { start = i; break; } } }
  const s = SP.nieuwDorp(w, r, start, +eiland), log = [], fout = [];
  const plan = (soort, cellen) => { const r2 = BW.plan(s, soort, cellen, { toch: true }); if (!r2.ok) fout.push(soort + ': ' + r2.waarom); return r2.ok; };
  const plaats = soort => {
    // de speler 'herstel' volgt de raad van de bewoners: nieuwe huizen in de richting van de betere zone
    const z = T.naarZone && (soort === 'hut' || soort === 'huis') && s.huizen >= 3 ? SP.betereZone(s) : -1;
    if (z >= 0) { let b = -1; for (let i = 0; i < w.N; i++) if (s.dist[i] <= 26 && !SP.plekFout(s, soort, i, {}) && (b < 0 || hexD(w, i, z) < hexD(w, b, z))) b = i; if (b >= 0) return plan(soort, [b]); }
    const c = SP.dichtstePlek(s, soort, { start: soort === 'hut' && s.huizen < 3 }); return c >= 0 && plan(soort, [c]); };
  // begin zoals op het scherm: houthakker, leemput, drie hutten
  for (const soort of ['houthakker', 'leemput', 'hut', 'hut', 'hut']) plaats(soort);
  const verhuis = []; let jaar0 = s.jaar;
  for (let z = 0; z < +JAREN * 4; z++) {
    // de speler beslist bij het begin van het seizoen
    const open = s.projecten.filter(p => p.fase !== 'klaar').length;
    if (open < 6 || T.geenRem) {
      if (T.hutBijKrap && s.huizen * s.p.huis.plaats < s.mensen + 2) plaats(s.mensen > 25 && s.gebouwen.huis ? 'huis' : 'hut');
      if (T.wensen) for (const wn of s.wensen || []) if (WENSPLAN[wn] && !s.projecten.some(p => p.fase !== 'klaar' && p.soort === WENSPLAN[wn])) plaats(WENSPLAN[wn]);
      for (const x of T.extra) if (s.R() < (T.kans || .25)) plaats(x);
    }
    // zoals de knop 'Richt eerst in' op het scherm: wacht een werk op een winplaats, dan komt die er
    if (type !== 'zuinig') for (const p of s.projecten) if (p.fase !== 'klaar' && p.wacht?.mat && /richt/.test(p.wacht.waarom || '')) {
      const ws = Object.keys(BW.WIN).find(k => BW.WIN[k].geeft.includes(p.wacht.mat));
      if (ws && !s.projecten.some(q => q.fase !== 'klaar' && q.soort === ws)) plaats(ws); }
    // een nieuwe meester: zijn werkplaats inrichten (zoals het advies op het scherm vraagt)
    if (type !== 'zuinig') for (const [amb, wk] of Object.entries(WP.WERK_VAN)) if (s.ambacht[amb] && !s.projecten.some(p => p.soort === wk)) { const c = SP.dichtstePlek(s, wk, {}); if (c >= 0) plan(wk, [c]); else { (globalThis.GEENWERK ||= new Set()).add(wk); if (process.env.DBGWERK && !globalThis['d' + wk]) { globalThis['d' + wk] = 1; const tel = {}; for (let i = 0; i < w.N; i++) if (s.dist[i] <= 80 && WP.WERK[wk].kan(s, i)) { const f = SP.plekFout(s, wk, i, {}) || 'ok'; tel[f] = (tel[f] || 0) + 1; } console.log(wk, JSON.stringify(tel)); } } }
    if (process.env.HANDUIT) s.handenAan = false;
    if (s.arbeidersAanbod && type !== 'zuinig' && (type === 'bouwwoede' || type === 'teveel' || s.projecten.filter(p => p.fase !== 'klaar').length >= 3)) { if (HA.neemArbeiders(s, s.arbeidersAanbod)) (globalThis.HST ||= {}).arb = (globalThis.HST.arb || 0) + 1; s.arbeidersAanbod = null; }
    { const d = BW.drukte(s), H = (globalThis.HST ||= {}); H.n = (H.n || 0) + 1; H.druk = (H.druk || 0) + (d.niveau >= 1); H.vol = (H.vol || 0) + (d.niveau === 2); H.leeg = (H.leeg || 0) + (s.projecten.every(p => p.fase === 'klaar')); H.ws = (H.ws || 0) + d.seizoenen; H.wens = (H.wens || 0) + (s.wensen?.length || 0); }
    if (s.ploeg?.bezoek && s.ploeg.keuze == null && !s.ploeg.hier) WP.kiesPloeg(s, type === 'bouwwoede' ? 'vast' : 'jaarlijks');
  if (process.env.WACHT) { const d = BW.drukte(s); (globalThis.DR ||= []).push(d.seizoenen + (d.niveau ? '!' + d.niveau : '')); }
    if (T.queesten) { const q = QS.aanbod(s); if (q) { QS.aanvaard(s, q.id); const P = BW.PLAN[q.plan]; if (P.per) { const c = []; for (let i = 0; i < w.N && c.length < 4; i++) if (s.dist[i] >= 2 && s.dist[i] <= (q.plan === 'bosrust' ? 15 : 6) && !SP.plekFout(s, q.plan, i, {}) && (BW.PLAN[q.plan].gebruik ? E.kanGebruik(s, i, BW.PLAN[q.plan].gebruik) : true) && (!c.length || w.nb[c.at(-1)].includes(i))) c.push(i); if (c.length) plan(q.plan, c); } else plaats(q.plan); } }
    if (T.raad) { const k = QS.raadKeuzes(s); if (k) QS.kiesOpdracht(s, k[0]); }
    const vrij = Math.max(0, E.vrijeArbeid(s));
    // het spel begint in de Groeitijd, vier dagen in het lentekwartaal
    for (let d = z === 0 ? (s.jdag - 20) : 0; d < BW.DAGEN; d++) { const { gebeurt } = SP.speeldag(s, vrij);
      if (s.arbeidersAanbod && type !== 'zuinig' && (type === 'bouwwoede' || type === 'teveel' || s.projecten.filter(p => p.fase !== 'klaar').length >= 3)) { if (HA.neemArbeiders(s, s.arbeidersAanbod)) (globalThis.HST ||= {}).arb = (globalThis.HST.arb || 0) + 1; s.arbeidersAanbod = null; }
      if (process.env.HANDLOG && s.jdag % 8 === 1 && [2, 6, 12].includes(s.jaar)) { const o = HA.overzicht(s, E.werkers(s), E.vraag(s, s.seizoen)); console.log(type, 'j' + s.jaar, KL.ZES[o.k].naam.padEnd(10), 'mensen', Math.round(s.mensen), 'werkers', o.werkers.toFixed(1), 'veld', o.veld.toFixed(1), 'seizoen', o.seizoen.toFixed(1), 'noden', o.noden.toFixed(1), 'extra', o.extra.toFixed(1), 'vrij', o.vrij.toFixed(1), 'ploegen', HA.ploegen(s, E.werkers(s), E.vraag(s, s.seizoen)), 'open', s.projecten.filter(p => p.fase !== 'klaar').map(p => p.soort + ':' + (p.arbeid - p.gedaan).toFixed(1)).join(',')); }
      QS.kijkQueeste(s); for (const g of gebeurt) if (g.soort === 'uitgeput') { const c = SP.dichtstePlek(s, g.winSoort, {}, g.cel); if (c >= 0) { plan(g.winSoort, [c]); verhuis.push(g.winSoort); } } }
    const { gebeurt } = SP.seizoenEinde(s); QS.kijkRaad(s);
    SP.standVan(s, E.welzijn(s).totaal);
    if (s.jaar !== jaar0) { jaar0 = s.jaar; log.push({ bron: s.bron.soort, jaar: s.jaar, mensen: Math.round(s.mensen), huizen: s.huizen, welzijn: +E.welzijn(s).totaal.toFixed(2), stand: SP.STAND[s.stand || 0].naam, wacht: s.projecten.filter(p => p.wacht && p.fase !== 'klaar').length }); }
  }
  if (process.env.HANDEN) { const H = globalThis.HST || {}; console.log(type, 'handen', 'druk%', Math.round(100 * H.druk / H.n), 'vol%', Math.round(100 * H.vol / H.n), 'leeg%', Math.round(100 * H.leeg / H.n), 'werk/seiz', (H.ws / H.n).toFixed(1), 'wensen', (H.wens / H.n).toFixed(1), 'klaar', s.projecten.filter(p => p.fase === 'klaar').length, 'arbeiders', H.arb || 0); globalThis.HST = null; }
  if (process.env.GAARD) { const v = s.voorraad, per = {}; for (const [i, u] of s.cellen) if (GA.isGaard(u)) { const st = GA.stand(s, i); per[u] = (per[u] || '') + st.fase; } console.log(type, 'gaard', JSON.stringify(per), '| gevelvijgen', GA.gevelVijgen(s), '| vijgen', (v.vijgen||0).toFixed(1), 'amandelen', (v.amandelen||0).toFixed(1), 'wijn', (v.wijn||0).toFixed(1), 'granaat', (v.granaat||0).toFixed(1), 'johannesbrood', (v.johannesbrood||0).toFixed(1), 'olie', (v.olie||0).toFixed(1), '| munten', s.munten|0, 'hooi', (s.voorraad.hooi||0).toFixed(1), 'wintervoer', (s.wintervoer||0).toFixed(2), 'hooiland', [...s.cellen.values()].filter(u => u === 'hooi').length, 'kalkoven', s.gebouwen.kalkoven|0, 'metselaar', !!s.ambacht.metselaar, 'huizenSteen', s.projecten.filter(p => p.soort === 'huis' && p.fase === 'klaar').length, 'ontdekt', JSON.stringify(s.ontdekking||{}), 'kernR', SP.kernStraal(s).toFixed(1), 'kernvrij', (() => { const o = {}; for (let i = 0; i < w.N; i++) if (SP.zone(s, i) === 'kern') { const f = SP.plekFout(s, 'huis', i, {}); o[f ? f.slice(0, 25) : 'OK'] = (o[f ? f.slice(0, 25) : 'OK'] || 0) + 1; } return JSON.stringify(o); })(), 'tegenElkaar', s.projecten.filter(p => p.soort === 'huis' && w.nb[p.werf].some(j => s.projecten.some(q => (q.soort === 'huis' || q.soort === 'hut') && q.werf === j))).length, '| kroniek', s.kroniek.filter(k => /volgroeid|Ontdekt/.test(k.wat)).map(k => k.jaar + ':' + k.wat).join(' / ')); }
  if (process.env.WERK) { const v = s.voorraad; console.log(type, 'meesters', Object.keys(s.ambacht).join(','), '| werk', s.projecten.filter(p => WP.WERK[p.soort]).map(p => p.soort + ':' + p.fase).join(','), '| vis', (v.vis|0), 'zout', (v.zout|0), 'honing', (v.honing|0), 'stof', (v.stof||0).toFixed(1), 'houtskool', (v.houtskool|0), 'potten', (v.potten|0), 'olie', (v.olie|0), '| ploeg', JSON.stringify(s.ploeg), '| kunde', JSON.stringify(s.kunde?.xp), globalThis.GEENWERK ? 'geen plek: ' + [...globalThis.GEENWERK] : ''); globalThis.GEENWERK = null; }
  if (process.env.SOORT) { const c = {}; for (const p of s.projecten) if (p.fase === "klaar") c[p.soort] = (c[p.soort] || 0) + 1; console.log(type, "gebouwd", JSON.stringify(c), "aanbouw", JSON.stringify((s.gezinnen || []).flatMap(g => g.stappen || []).length)); }
  if (process.env.OPEN) { const hz = s.projecten.filter(p => p.soort === 'huis' || p.soort === 'hut');
    const rand = hz.filter(p => SP.zone(s, p.werf) !== 'kern'), kern = hz.filter(p => SP.zone(s, p.werf) === 'kern');
    const minR = rand.map(p => Math.min(99, ...hz.filter(q => q !== p).map(q => (w.hexDist ? w.hexDist(p.werf, q.werf) : 99))));
    let kc = 0, kb = 0; for (let i = 0; i < w.N; i++) if (SP.zone(s, i) === 'kern' && w.kind[i] !== 0) { kc++; if (s.projecten.some(p => !BW.PLAN[p.soort]?.land && p.soort !== 'weg' && (p.werf === i || p.cellen.includes(i)))) kb++; }
    const hu = hz.filter(p => p.soort === 'huis');
    console.log(type, 'open', 'kernhuizen', kern.length, 'randhuizen', rand.length, 'rand min afstand', JSON.stringify(minR.reduce((o, d) => (o[d] = (o[d] || 0) + 1, o), {})), 'erf gem', (hu.map(p => SP.erf(s, p).length).reduce((a, b) => a + b, 0) / Math.max(1, hu.length)).toFixed(1), 'kern bebouwd', kb + '/' + kc, 'pleinring weigert', (() => { let n = 0, r = 0; const pl = new Set(s.pleinVrij || []); for (let i = 0; i < w.N; i++) if (!pl.has(i) && w.nb[i].some(j => pl.has(j))) { r++; if (SP.toegangen(s, i) < 2) n++; } return n + '/' + r; })()); }
  if (process.env.BW) { const b = s.bw || {}, D = {}, V = {}; for (const p of s.projecten) if (p.dakvorm && p.fase === "klaar") { const k = p.soort + ":" + (p.dakNaam || p.dak); D[k] = (D[k] || 0) + 1; if (p.deurKleur) V[p.deurKleur] = (V[p.deurKleur] || 0) + 1; }
    console.log(type, "profiel", JSON.stringify(s.profiel)); console.log(type, "bouwwijze", JSON.stringify({ muur: b.muur, dak: b.dak, vorige: b.vorige, volgende: b.volgende, wit: b.wit, schouw: b.schouw, kent: b.kent, grond: b.grond && Object.fromEntries(Object.entries(b.grond).map(([k, v]) => [k, typeof v === "number" ? +v.toFixed(2) : v])), palet: b.palet }), "daken", JSON.stringify(D), "deur", JSON.stringify(V), "kalk", (s.voorraad.kalk || 0).toFixed(1), "kalkoven", !!s.gebouwen.kalkoven, "gewit", s.projecten.filter(p => p.wit > .5).length, "witAl", s.projecten.filter(p => p.wit > 0).map(p => p.soort + p.wit.toFixed(1)).join(","), "kalkoven", s.gebouwen.kalkoven, "gezinHuis", (s.gezinnen || []).filter(g => g.huis != null).length, "ontdek", JSON.stringify(s.ontdekking), "upgrades", JSON.stringify(s.projecten.reduce((a, p) => { for (const u of p.upgrades || []) a[u] = (a[u] || 0) + 1; return a; }, {}))); }
  if (process.env.GEZIN) { const G = s.gezinnen || [], A = {}; for (const p of s.projecten) for (const x of p.aanbouw || []) A[x.soort] = (A[x.soort] || 0) + 1;
    console.log(type, 'gezinnen', G.length, 'som', G.reduce((a, g) => a + g.volw + g.kind + g.oud, 0), 'mensen', Math.round(s.mensen), 'met huis', G.filter(g => g.huis != null).length, 'beroep', G.filter(g => g.beroep).map(g => g.beroep).join(','), '| aanbouw', JSON.stringify(A), '| kamers', JSON.stringify(s.projecten.filter(p => p.soort === 'huis').reduce((o, p) => (o[p.kamers || 2] = (o[p.kamers || 2] || 0) + 1, o), {})), '| gewit', s.projecten.filter(p => p.wit).map(p => p.wit.toFixed(1) + '@' + (s.jaar - p.gewit)).join(' '), '| vb', G.slice(0, 3).map(g => g.naam + ' ' + g.volw + '/' + g.kind + '/' + g.oud).join('; ')); }
  if (process.env.WACHT) console.log(type, s.projecten.filter(p => p.fase !== "klaar").map(p => p.soort + (p.wacht ? ":" + p.wacht.waarom : "")).join(" | "), "druk", (globalThis.DR || []).join(" "), "queesten", (s.queestenGedaan || []).join(","), "kleur", (s.kleur || []).join(","), "raad", JSON.stringify(s.raad), "open", JSON.stringify(s.queeste), fout.slice(0,4).join(";")); globalThis.DR = [];
  return { eiland, type, log, fout: [...new Set(fout)].slice(0, 5), verhuis: verhuis.length };
}
for (const e of EIL.split(',')) for (const t of TYPES.split(',')) {
  const t0 = Date.now(), u = speel(e, t), L = u.log.at(-1) || {};
  console.log(`eiland ${e} ${t.padEnd(10)} bron ${L.bron} jaar ${L.jaar} mensen ${L.mensen} huizen ${L.huizen} welzijn ${L.welzijn} ${L.stand} wacht ${L.wacht} verhuisd ${u.verhuis} (${Date.now() - t0} ms)${u.fout.length ? '  geweigerd: ' + u.fout.join(' | ') : ''}`);
}
