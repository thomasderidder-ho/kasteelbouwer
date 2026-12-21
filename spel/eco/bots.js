/* Bots die de settlerkern spelen. Ze gebruiken dezelfde handelingen als een speler (gebruik, terras, bouw, verkoop, koop).
   niets:      doet niets (moet langzaam achteruitgaan, maar niet meteen leeglopen)
   naief:      legt akkers aan zolang er handen zijn, bouwt niets, handelt niet
   zorgvuldig: water eerst, dan een graanschuur, genoeg voedsel met buffer, duurzaam hout, verkoopt overschot
   visie:      zorgvuldig + kiest een specialiteit bij de plek, markt, weg, ambachten, kapel, en mikt op een stadje */
import * as E from './eco.js';
import * as WG from './wegen.js';

const piek = s => Math.max(...[0, 1, 2, 3].map(z => E.vraag(s, z)));
const ruimteVoor = (s, marge = .88) => E.werkers(s) * marge - piek(s);
/* de beste cellen voor een gebruik: opbrengst gedeeld door kost */
function beste(s, use, waarde) {
  const o = [];
  for (let i = 0; i < s.r.N; i++) if (s.dist[i] <= 40 && E.kanGebruik(s, i, use)) o.push([i, waarde(i) / E.kost(s, i, use)]);
  return o.sort((a, b) => b[1] - a[1]);
}
function neem(s, use, waarde, n, marge = .88) {
  let k = 0; for (const [i] of beste(s, use, waarde)) { if (k >= n || ruimteVoor(s, marge) <= .05) break; if (E.gebruik(s, i, use)) k++; } return k;
}
const voedselVerwacht = s => { let f = 0; for (const [i, u] of s.cellen) { const r = s.r; if (u === 'akker') f += r.grond[i] * s.p.akker.graan * .55; if (u === 'tuin') f += r.grond[i] * s.p.tuin.groente; if (u === 'weide') f += r.weide[i] * s.p.weide.schapen * s.p.weide.kaas * 4 * .8; if (u === 'vis') f += r.vis[i] * s.p.vis.vis; if (u === 'olijf' && s.jaar - s.plant.get(i) >= s.p.olijf.rijp) f += .3 * s.p.olijf.olie; } return f; };
const houtVerwacht = s => { let h = 0; for (const [i, u] of s.cellen) if (u === 'bos') h += s.r.hout[i] * s.p.bos.hout; return h; };
const tel = (s, use) => { let n = 0; for (const u of s.cellen.values()) n += u === use; return n; };

export const BOTS = {
  niets: () => {},
  naief(s) {
    if (s.seizoen === 0) neem(s, 'akker', i => s.r.grond[i], 99, .97);
  },
  zorgvuldig(s, opt = {}) {
    const v = s.voorraad;
    if (s.seizoen === 0) { // herfst: land en handel
      const nodig = s.mensen * 1.35 + (opt.groei ? s.mensen * .2 : 0);
      if (voedselVerwacht(s) < nodig) { neem(s, 'tuin', i => s.r.grond[i] * 1.7 * (s.r.overstroming[i] || s.natGeweest?.has(i) ? .08 : 1), 4); neem(s, 'akker', i => s.r.grond[i] * (s.r.overstroming[i] || s.natGeweest?.has(i) ? .08 : 1), Math.ceil((nodig - voedselVerwacht(s)) / .5)); }
      if (s.profiel.vis && tel(s, 'vis') < s.mensen / 8) neem(s, 'vis', i => s.r.vis[i], 2);
      jagen(s, opt);
      if (tel(s, 'weide') < s.mensen / 6) neem(s, 'weide', i => s.r.weide[i], 2);
      const hout = s.mensen * s.p.nood.hout * 1.6 + 4; if (houtVerwacht(s) < hout) neem(s, 'bos', i => s.houtNu[i], Math.ceil((hout - houtVerwacht(s)) / .4));
      if (v.steen < 6 && !tel(s, 'groeve') && s.profiel.steen > .5) neem(s, 'groeve', i => s.r.steenKwaliteit[i], 1);
      if (!s.profiel.steen && s.profiel.klei > .02 && !tel(s, 'kleiput')) neem(s, 'kleiput', i => s.r.klei[i], 1);
      handel(s, opt);
    }
    if (s.seizoen === 1) { // winter: bouwen
      const tekortWater = !E.waterOk(s) || E.waterZomer(s) < s.mensen * 1.25 + 6;
      if (tekortWater) { if (!E.bouw(s, 'put')) E.bouw(s, 'stortbak'); }
      if (s.mensen >= 16 && !s.gebouwen.graanschuur) E.bouw(s, 'graanschuur');
      if (opt.visie) visie(s, opt);
    }
  },
  eigenzinnig(s) { BOTS.zorgvuldig(s, { visie: true, groei: true, eigen: true }); if (s.seizoen === 0) specialiteit(s); },
  visie(s) { BOTS.zorgvuldig(s, { visie: true, groei: true }); if (s.seizoen === 0) specialiteit(s); },
  luisteraar(s) { BOTS.zorgvuldig(s, { visie: true, groei: true, luister: true }); if (s.seizoen === 0) specialiteit(s); },
};
/* jagen: in het begin een zone dichtbij; stoppen zodra de stand onder de helft zakt, zodat het wild terugkomt */
function jagen(s, opt) {
  const W = s.wild; if (!W?.cap.length) return;
  if (!opt.roof) for (const [i, u] of s.cellen) if (u === 'jacht' && W.stand[W.zone[i]] < W.cap[W.zone[i]] * .5) E.laat(s, i);
  if (tel(s, 'jacht') < (opt.roof ? 3 : 1) + Math.floor(s.mensen / 40)) { let best = -1, bs = 0; for (let i = 0; i < s.r.N; i++) { const z = W.zone[i]; if (z < 0 || !E.kanGebruik(s, i, 'jacht') || W.stand[z] < W.cap[z] * (opt.roof ? .1 : .7)) continue; const sc = W.cap[z] / E.kost(s, i, 'jacht'); if (sc > bs) { bs = sc; best = i; } } if (best >= 0 && ruimteVoor(s) > .5) E.gebruik(s, best, 'jacht'); }
}
function handel(s, opt) {
  const v = s.voorraad; s.ruimte = E.handelsruimte(s);
  // eerst wat we nodig hebben
  if (v.graan < s.mensen * .8) { const n = Math.ceil(s.mensen * .8 - v.graan); const geld = ['olie', 'wol', 'potten', 'kalk', 'zout', 'steen']; for (const g of geld) E.verkoop(s, g, Math.floor(v[g])); E.koop(s, 'graan', n); }
  const water = !E.waterOk(s) || E.waterZomer(s) < s.mensen * 1.25 + 6;
  if (water && !s.gebouwen.put && v.kalk < 2) E.koop(s, 'kalk', 2 - Math.floor(v.kalk));
  if (water && v.steen < 3) E.koop(s, 'steen', 3);
  if (!s.gebouwen.graanschuur && s.mensen >= 14 && v.steen < 6) E.koop(s, 'steen', 6 - Math.floor(v.steen));
  // dan het overschot
  for (const g of ['olie', 'wol', 'potten', 'zout', 'kalk', 'leder', 'huiden']) E.verkoop(s, g, Math.floor(v[g] - (g === 'kalk' && opt.visie ? 4 : 0)));
  if (v.graan > s.mensen * 2.2) E.verkoop(s, 'graan', Math.floor(v.graan - s.mensen * 2));
  if (opt.visie && v.steen > 40) E.verkoop(s, 'steen', Math.floor(v.steen - 40));
  if (s.munten > 30 && v.ijzer < 2) E.koop(s, 'ijzer', 1);
  const steenDoel = opt.visie ? (s.mensen >= 90 && !s.gebouwen.muur ? 36 : 12) : 0; if (opt.visie && s.munten > 20 && v.steen < steenDoel) E.koop(s, 'steen', Math.min(steenDoel - Math.floor(v.steen), Math.floor((s.munten - 15) / 1.5)));
  if (opt.visie && s.mensen >= 90 && v.kalk < 8) E.koop(s, 'kalk', 8 - Math.floor(v.kalk));
  if (opt.visie && s.munten > 20 && v.kalk < 4 && !s.gebouwen.kalkoven) E.koop(s, 'kalk', 3);
  if (v.ijzer > 0) v.ijzer = Math.max(0, v.ijzer - .5);
  s.ruimte = 0;
}
function specialiteit(s) {
  const o = s.profiel;
  if (o.zee && !s.gebouwen.steiger) E.bouw(s, 'steiger');
  // olijven op zonnige hellingen
  if (tel(s, 'olijf') < s.mensen / 3) neem(s, 'olijf', i => (s.r.helling[i] >= 1 ? 1.2 : .7) * (.5 + s.r.grond[i]), 2, .8);
  if (o.zout && tel(s, 'zout') < 3) neem(s, 'zout', i => s.r.zout[i], 1, .8);
  if (o.steen > .5 && tel(s, 'groeve') < 1 + Math.floor(s.mensen / 50)) neem(s, 'groeve', i => s.r.steenKwaliteit[i], 1, .8);
  if (o.klei > .02 && s.gebouwen.oven && tel(s, 'kleiput') < 2) neem(s, 'kleiput', i => s.r.klei[i], 1, .8);
  if (tel(s, 'weide') < s.mensen / 4) neem(s, 'weide', i => s.r.weide[i], 2, .8);
  // terrassen waar akkers op een helling liggen
  for (const [i, u] of s.cellen) if ((u === 'olijf' || u === 'akker') && s.r.helling[i] >= 1 && ruimteVoor(s) > 1) E.terras(s, i);
}
/* wegen: eerst de handelsroute begaanbaar maken voor ezels (voorde of brug, kalderimi op steile stukken),
   dan de drukste paden verharden, en pas met veel handel een karrenweg als het terrein het toelaat */
function wegen(s) {
  const r = s.r, nb = s.w.nb;
  if (!s.route.ezel || s.route.ezel.kost > 90) { // te voet bestaat er een weg: maak die geschikt voor ezels
    const f = WG.reisveld(r, nb, s.W, s.c, 'voet', 400); let best = -1; for (const u of r.uitgang) if (best < 0 || f.d[u] < f.d[best]) best = u; if (best < 0 || f.d[best] === Infinity) return;
    const p = WG.pad(f.prev, best);
    for (const i of p) if (r.rivier[i] && !s.W.over[i]) { if (!E.oversteek(s, i, 'voorde')) E.oversteek(s, i, 'brug'); }
    const steil = p.filter((i, k) => k && Math.abs(r.lev[i] - r.lev[p[k - 1]]) > 1);
    if (steil.length) E.verhard(s, steil.flatMap(i => [i]), 'kalderimi');
    return;
  }
  // de drukste paden bij het dorp verharden (het pad wijst de weg)
  const druk = []; for (let i = 0; i < r.N; i++) if (s.W.weg[i] === 1 && s.W.verkeer[i] > 2.5) druk.push(i);
  druk.sort((a, b) => s.W.verkeer[b] - s.W.verkeer[a]); if (druk.length) E.verhard(s, druk.slice(0, 12), 'kalderimi');
  // de handelsroute verharden, stuk per stuk
  const rt = s.route.ezel.cellen.filter(i => s.W.weg[i] < 2 && !r.rivier[i]); if (rt.length) E.verhard(s, rt.slice(0, 14), 'kalderimi');
  // karrenweg: alleen als de route nergens te steil is, met bruggen
  if (s.mensen > 70 && !s.route.kar && !rt.length) {
    const kr = s.route.ezel.cellen; if (kr.every((i, k) => !k || Math.abs(r.lev[i] - r.lev[kr[k - 1]]) <= 1)) { for (const i of kr) if (r.rivier[i] && s.W.over[i] < 2) E.oversteek(s, i, 'brug'); E.verhard(s, kr.filter(i => !r.rivier[i]), 'karrenweg'); }
  }
}
function visie(s, opt = {}) {
  wegen(s);
  let lijst = ['kalkoven', 'oven', 'molen', 'markt', 'kapel', 'oliepers', 'looierij', 'kanaal', 'fontein', 'muur'];
  // wie luistert, begint met wat de bewoners vragen
  if (opt.luister) { const gevraagd = new Set(s.wensen.flatMap(w => E.WENS[w].projecten)); lijst = [...lijst.filter(k => gevraagd.has(k)), ...lijst.filter(k => !gevraagd.has(k))]; }
  if (opt.eigen) { const gevraagd = new Set(s.wensen.flatMap(w => E.WENS[w].projecten)); lijst = [...lijst.filter(k => !gevraagd.has(k)), ...lijst.filter(k => gevraagd.has(k))]; }
  for (const k of lijst) {
    if (k === 'oliepers' && tel(s, 'olijf') < 6) continue;
    if (k === 'looierij' && !(s.wild?.cap.length && s.voorraad.huiden > 2)) continue;
        if (k === 'muur' && E.ambachten(s) < 2) continue;
    E.bouw(s, k);
  }
  if (E.waterZomer(s) < s.mensen * 1.4 + 6 && s.bron.soort !== 3) E.bouw(s, 'stortbak');
}

/* De bewoners zelf (zonder speler): ze zorgen voor eten, water halen, hout en wat handel, zoals zorgvuldige mensen dat doen.
   Ze bouwen niets op eigen houtje: bouwen gaat via plannen (bouw.js), die de speler samen met hen maakt.
   start: bij aankomst leggen ze meteen hun eerste velden aan, wat het seizoen ook is. */
export function bewoners(s, opt = {}) {
  if (s.seizoen !== 0 && !opt.start) return;
  // wat in de lente onder water stond, wordt weide: het slib maakt goed gras, het graan verdrinkt er
  if (s.natGeweest) for (const i of s.natGeweest) { const u = s.cellen.get(i); if (u === 'akker' || u === 'tuin') { E.laat(s, i); if (E.kanGebruik(s, i, 'weide')) E.gebruik(s, i, 'weide'); } }
  const z = s.seizoen; s.seizoen = 0;
  try { BOTS.zorgvuldig(s); } finally { s.seizoen = z; }
}
