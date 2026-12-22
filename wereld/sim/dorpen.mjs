// Stap 2 (Thomas 22 dec): dorpen in uiteenlopende contexten tientallen jaren laten groeien met verschillende keuzereeksen.
// Zoekt tegenspraken (rommelige dorpen, keuzes die later onmogelijk worden, treffers die te vaak vallen) en dorpen die te veel
// op elkaar lijken. node wereld/sim/dorpen.mjs [aantal] [jaren]
import { opties, combinaties, advies, mengOpties, treffers, naarBouwwijze, raadVoorstel } from '../js/bouwmatrix.js';
let sd = 12345; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const N = +process.argv[2] || 60, JAREN = +process.argv[3] || 50;
const ctxRand = () => { const helling = Math.pow(R(), 1.3), hout = R() * .9, steen = .1 + R() * .85, kalk = R() * .9, riet = R() < .4 ? .4 + R() * .5 : R() * .3, klei = R() * .8, lei = R() < .25 ? .4 + R() * .5 : 0, leem = R() * .9, wind = R(), tuf = R() < .12 ? .5 + R() * .4 : 0, droog = R(), kust = R();
  return { helling, hout, steen, kalk, riet, klei, lei, leem, wind, tuf, droog, kust }; };
const STRAT = { advies: (rv) => rv[0], behoudend: (rv) => rv.find(o => o.soort === 'behouden') || rv[0], avontuurlijk: (rv) => rv[Math.floor(R() * rv.length)] };
const same = (a, b) => a && b && ['muur', 'dak', 'afwerking', 'schikking'].every(d => a[d] === b[d]);
const sig = k => ['muur', 'dak', 'afwerking', 'schikking'].map(d => k[d]).join('/');
const res = [];
for (let v = 0; v < N; v++) {
  const ctx0 = ctxRand(), strat = Object.keys(STRAT)[v % 3], kent = new Set(), ont = { kalk: 3 + R() * 12, zadeldak: 8 + R() * 20, pannen: 15 + R() * 25, gewelf: 12 + R() * 30, pigment: 20 + R() * 40 };
  let hoofd = null, huizen = [], wissels = 0, uit = 0, neven = [], trefs = new Set(), ctx = { ...ctx0 };
  for (let j = 0; j <= JAREN; j++) {
    let bepalend = false; for (const [k, t] of Object.entries(ont)) if (j >= t && !kent.has(k)) { if (k === 'kalk' && ctx.kalk < .15) continue; kent.add(k); bepalend = true; }
    if (j === 25 && R() < .3) { ctx.hout = Math.max(0, ctx.hout - .3); bepalend = true; }   // bos opgebruikt
    if (j % 5 === 0 || bepalend) {
      const cs = combinaties(ctx, [...kent]); if (!cs.length) continue;
      if (hoofd && !cs.some(c => same(c.keuze, hoofd))) uit++;   // de vorige keuze kan niet meer
      const rv = raadVoorstel(ctx, [...kent], hoofd), nk = STRAT[strat](rv).keuze; if (hoofd && !same(nk, hoofd)) wissels++; hoofd = nk;
      neven = mengOpties(ctx, [...kent], hoofd).filter(m => m.status === 'logisch').slice(0, 2).map(m => m.id);
      for (const t of treffers(ctx, [...kent], hoofd)) if (trefs.size < 2) trefs.add(t.id);
    }
    const nh = j < 10 ? 1 : 1 + Math.floor(R() * 2); for (let q = 0; q < nh; q++) huizen.push({ jaar: j, k: hoofd });
    // herdekken en herwitten: elk jaar neemt ~15 % van de afwijkende huizen dak en afwerking van de huidige keuze over (muur blijft)
    for (const h of huizen) if (h.k && hoofd && (h.k.dak !== hoofd.dak || h.k.afwerking !== hoofd.afwerking) && R() < .15) { const dk = h.k.muur === hoofd.muur || hoofd.dak !== 'gewelf' ? hoofd.dak : h.k.dak; h.k = { ...h.k, dak: dk, afwerking: hoofd.afwerking }; }
  }
  // herdekken: 15 %/jaar van de oudste huizen neemt de laatste keuze over (dak en afwerking), muren blijven
  const n0 = huizen.length, telling = {}; for (const h of huizen) { const s = h.k ? sig(h.k) : 'geen'; telling[s] = (telling[s] || 0) + 1; }
  const soorten = Object.entries(telling).sort((a, b) => b[1] - a[1]), aandeel = soorten[0][1] / n0;
  res.push({ v, strat, ctx: ctx0, eind: hoofd ? sig(hoofd) : 'geen', wissels, uit, soorten: soorten.length, aandeel, neven, trefs: [...trefs] });
}
// rapport
const pct = x => (x * 100).toFixed(0) + '%';
console.log(`${N} dorpen, ${JAREN} jaar, keuze elke 5 jaar of bij een ontdekking`);
for (const s of Object.keys(STRAT)) { const r = res.filter(x => x.strat === s); console.log(`  ${s}: gem. ${(r.reduce((a, x) => a + x.wissels, 0) / r.length).toFixed(1)} wissels, hoofdmethode ${pct(r.reduce((a, x) => a + x.aandeel, 0) / r.length)} van de huizen, ${(r.reduce((a, x) => a + x.soorten, 0) / r.length).toFixed(1)} bouwwijzen naast elkaar`); }
const eind = {}; for (const r of res) (eind[r.eind] = eind[r.eind] || []).push(r);
console.log(`verschillende eindbeelden: ${Object.keys(eind).length} van ${N}`);
for (const [s, l] of Object.entries(eind).sort((a, b) => b[1].length - a[1].length).slice(0, 6)) console.log(`  ${l.length}× ${s}`);
const rommel = res.filter(r => r.aandeel < .5); console.log(`rommelig (hoofdmethode < 50 %): ${rommel.length}`);
console.log(`keuze werd later onmogelijk: ${res.filter(r => r.uit).length} dorpen`);
const tr = {}; for (const r of res) for (const t of r.trefs) tr[t] = (tr[t] || 0) + 1; console.log(`treffers: ${JSON.stringify(tr)}; dorpen met treffer: ${res.filter(r => r.trefs.length).length}`);
const ng = {}; for (const r of res) for (const t of r.neven) ng[t] = (ng[t] || 0) + 1; console.log(`mengvormen: ${JSON.stringify(ng)}`);
// gelijkenis: zelfde eindbeeld, zelfde treffers, maar heel verschillende plek
const d = (a, b) => Math.sqrt(Object.keys(a).reduce((t, k) => t + (a[k] - b[k]) ** 2, 0));
let tw = 0; for (const l of Object.values(eind)) for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) if (d(l[i].ctx, l[k].ctx) > 1.2 && l[i].trefs.join() === l[k].trefs.join()) tw++;
console.log(`tweelingen (zelfde beeld, heel andere plek): ${tw} paren`);
