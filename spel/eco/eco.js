/* Kasteelbouwer – settlerkern (proef). Pure data: draait in node en later in de browser.
   Eén nederzetting op een plek van de wereld (resourceMap van spoor 1). Tijd loopt per seizoen.
   Eén munt die alles verbindt: arbeid (mensseizoenen). De kaart bepaalt wat arbeid kost (afstand, helling) en wat ze oplevert
   (grond, water, steen, hout, klei, vis, zout). Zo ontstaan Von Thünen-ringen, handel en specialisatie vanzelf.
   Niemand sterft: bij honger of dorst trekken mensen weg. Geen spel-over; een dorp kan krimpen en weer groeien. */

import * as WG from './wegen.js';
import * as GA from './gaard.js';
import * as WR from '../../wereld/js/weer.js';

/* ---------- het weer van het eiland (weer.js van de wereldbouwer) ----------
   Eén weer voor het hele eiland, gedeeld door alle dorpen erop. Per spelseizoen 12 dagen; regenFactor is al geijkt door klimaat(w) (klim.verwacht); de som stuurt oogst, water, hout en schade.
   Zonder weer.js (of met weer:false) valt de kern terug op het oude jaarlot. */
const WEERCACHE = new WeakMap();
export function eilandWeer(w, seed = 1, opgelegd = null) {
  const key = seed + '|' + JSON.stringify(opgelegd || {});
  let per = WEERCACHE.get(w); if (!per) WEERCACHE.set(w, per = new Map());
  if (per.has(key)) return per.get(key);
  const klim = WR.klimaat(w), S = WR.landState(w), jaren = new Map();
  let vorig = 'normaal', last = null, bereikt = -1;
  const E = { klim, S, jaren,
    // som van spelseizoen z (0 herfst … 3 zomer) in jaar j; rekent jaren in volgorde door
    som(j, z) {
      // het eerste jaar is gewoon: de kolonisten komen aan in een gewoon jaar
      while (bereikt < j) { const nj = bereikt + 1; const jt = opgelegd?.[nj] || (nj === 0 ? 'normaal' : WR.jaarType(klim, seed, nj, vorig)); const sommen = [], dagL = [];
        for (let k = 0; k < 4; k++) { const sz = WR.SEIZOEN_SPEL[k], dagen = WR.seizoenDagen(klim, seed, nj, sz, jt, last); for (const d of dagen) WR.stap(S, d, klim); last = dagen.at(-1); dagL.push(dagen); const o = WR.seizoenSom(S, klim, sz); delete o.droogte; delete o.slib; delete o.sneeuw; delete o.overstromingsKeren; if (k !== 2) delete o.vocht; if (k === 0 || k === 3) o.overstroomd = null; sommen.push(o); }
        jaren.set(nj, { jt, sommen, dagen: dagL }); vorig = jt; bereikt = nj; }
      return jaren.get(j).sommen[z];
    },
    jaarType(j) { this.som(j, 0); return jaren.get(j).jt; },
    // de 12 weerdagen van spelseizoen z in jaar j (voor de weergave: zetWeer)
    dagen(j, z) { this.som(j, z); return jaren.get(j).dagen[z]; } };
  per.set(key, E); return E;
}
// gemiddeld bodemvocht van het eiland (land), om een cel relatief te beoordelen
function landGem(w, a) { let s = 0, n = 0; for (let i = 0; i < a.length; i++) if (w.kind[i] !== 4) { s += a[i]; n++; } return n ? s / n : .5; }

export const SEIZOEN = ['herfst', 'winter', 'lente', 'zomer'];

/* ---------- alles wat je kunt bijsturen ---------- */
export const P = {
  start: { mensen: 12, voedsel: 14, hout: 6, steen: 4, munten: 10 },
  werkers: .6,                     // deel van de mensen dat werkt
  afstand: 30,                     // arbeid × (1 + d/afstand): ver weg kost meer (Von Thünen)
  hellingKost: .35,                // per trede helling zonder terras
  // gebruik per cel: arbeid per seizoen [herfst, winter, lente, zomer], opbrengst per jaar
  akker: { arbeid: [.07, 0, .02, .08], graan: 1.3, braak: true },
  tuin: { arbeid: [.02, .02, .08, .08], groente: 1.7 },   // alleen met water dichtbij of een kanaal
  olijf: { arbeid: [0, .07, .01, 0], plant: .25, rijp: 6, olie: .55 },
  weide: { schapen: .55, herder: 1 / 45, kaas: .12, wol: .16 },
  hooi: { arbeid: [0, 0, .07, 0], hooi: .9, voer: .25 },   // hooiland: gemaaid eind lente (Groeitijd), hooi is wintervoer voor de kudde
  bos: { arbeid: [0, .05, 0, 0], hout: .55, aangroei: .035, kap: .03 },  // hakhout: duurzaam als je niet te veel cellen te hard kapt,
  groeve: { arbeid: [0, .18, .04, 0], steen: 1.4 },
  kleiput: { arbeid: [0, 0, .04, .05], klei: 1.2 },
  vis: { arbeid: [.04, .02, .04, .04], vis: .45 },
  zout: { arbeid: [0, 0, 0, .1], zout: .7 },
  // jacht: wild leeft in de dichte maquis; elke zone heeft een stand die aangroeit (logistisch) en uitgeput kan raken
  jacht: { arbeid: [.3, .2, .1, .15], dicht: .45, perCel: .3, aangroei: .22, weg: .08 },
  nood: { voedsel: 1, hout: .22 },                 // per persoon per jaar
  water: { zomer: 1, winter: .45, haal: .006 },  // behoefte per persoon per halfjaar; arbeid per cel afstand
  verlies: { open: .18, schuur: .03 },           // graan dat verloren gaat per jaar
  weer: { normaal: .58, nat: .16, droog: .19, droogte: .07, blijft: .35 }, // kans; 'blijft' = kans dat een droog jaar het volgende ook droog maakt
  regen: { nat: 1.15, normaal: 1, droog: .7, droogte: .4 },
  huis: { plaats: 5, steen: 4, klei: 6, hout: 3, arbeid: .5 },
  groei: { geboorte: .015, instroom: .04, weg: .5 },
  prijs: { ...GA.PRIJS, leder: 5, huiden: 1.5, olie: 3, wol: 3.5, potten: 4, steen: 1.2, kalk: 3, zout: 4, vis: 1.5, hout: 1.4, graan: 1.6, ijzer: 6 },
  karavaan: { basis: 14, markt: 36, weg: 18 },   // hoeveel eenheden er per herfst verhandeld kunnen worden
};

/* ---------- gebouwen: wat ze kosten, wat ze vragen van de plek, wat ze doen ---------- */
export const GEBOUW = {
  put: { naam: 'Put', steen: 3, arbeid: 1.2, vraagt: (r, i) => r.water[i] >= .3, doet: 'water voor 30 mensen, het hele jaar' },
  stortbak: { naam: 'Stortbak', steen: 2, kalk: 2, arbeid: 1, doet: 'vangt winterregen voor 25 mensen in de zomer' },
  kanaal: { naam: 'Kanaal', steen: 1, arbeid: 2, vraagt: (r, i, s) => s.bron.soort >= 2, doet: 'brengt water naar tuinen tot 12 cellen ver' },
  graanschuur: { naam: 'Graanschuur', munten: 5, steen: 6, hout: 2, arbeid: 1.5, doet: 'bijna geen graanverlies; voorraad voor 2 jaar' },
  terras: { naam: 'Terrassen', steen: 0, arbeid: .35, doet: 'per cel: helling telt niet meer, opbrengst +20%' },
  kalkoven: { naam: 'Kalkoven', munten: 6, steen: 3, arbeid: 1, vraagt: (r, i, s) => s.profiel.kalk > .4, doet: 'kalksteen + hout → kalk (mortel, witten, handel)' },
  oliepers: { naam: 'Oliepers', munten: 10, steen: 4, hout: 2, arbeid: 1, doet: 'olie is twee keer zoveel waard' },
  molen: { naam: 'Watermolen', munten: 25, steen: 5, hout: 3, arbeid: 2, vraagt: (r, i, s) => s.bron.soort === 3, doet: 'malen kost geen arbeid meer: +10% werkers' },
  oven: { naam: 'Pottenbakkerij', munten: 6, steen: 3, arbeid: 1, vraagt: (r, i, s) => s.profiel.klei > .2, doet: 'klei + hout → potten (handel)' },
  markt: { naam: 'Markt', munten: 20, steen: 4, arbeid: 1, vanaf: 40, doet: 'de karavaan koopt en verkoopt veel meer' },
  kapel: { naam: 'Kapel', munten: 15, steen: 6, kalk: 2, arbeid: 2, vanaf: 30, doet: 'mensen blijven langer en komen graag' },
  fontein: { naam: 'Fontein', munten: 20, steen: 4, kalk: 2, arbeid: 1, vraagt: (r, i, s) => s.gebouwen.kanaal, doet: 'water op het plein: groei +, nodig voor een stadje' },
  muur: { naam: 'Stadsmuur', munten: 80, steen: 30, kalk: 6, arbeid: 8, vanaf: 100, doet: 'aanzien, veilige markt; nodig voor een stadje' },
  looierij: { naam: 'Looierij', munten: 6, steen: 3, arbeid: 1, vraagt: (r, i, s) => s.bron.soort >= 2, doet: 'huiden + eikenschors en water → leder (handel)' },
  steiger: { naam: 'Steiger', hout: 4, arbeid: 1, vraagt: (r, i, s) => s.profiel.zee > 0, doet: 'vissers en handel over zee' },
};

/* rangen: geen verplichting, wel een richting */
export const RANG = [
  { naam: 'Gehucht', mensen: 0 },
  { naam: 'Dorp', mensen: 40, vraagt: s => (s.gebouwen.put || s.bron.soort === 3) && s.gebouwen.graanschuur },
  { naam: 'Marktdorp', mensen: 80, vraagt: s => s.gebouwen.markt },
  { naam: 'Stadje', mensen: 150, vraagt: s => s.gebouwen.muur && s.gebouwen.fontein && ambachten(s) >= 2 },
];
export const ambachten = s => ['kalkoven', 'oliepers', 'molen', 'oven', 'steiger', 'looierij'].filter(k => s.gebouwen[k]).length;

/* ---------- toevalsgetal met zaad ---------- */
export function rng(seed) { let a = seed >>> 0 || 1; const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.staat = () => a; f.zet = v => { a = v | 0; }; return f; }

/* ---------- een nieuwe nederzetting ---------- */
export function sticht(w, r, centre, seed = 1, over = {}) {
  const p = { ...P, ...over };
  const s = { w, r, c: centre, p, R: rng(seed), jaar: 0, seizoen: 0, mensen: p.start.mensen, voorraad: { graan: p.start.voedsel, groente: 0, olie: 0, kaas: 0, vis: 0, hout: p.start.hout, steen: p.start.steen, klei: 0, kalk: 0, wol: 0, potten: 0, zout: 0, ijzer: 0, vlees: 0, huiden: 0, leder: 0 },
    munten: p.start.munten, vertrouwen: .5, wensen: [], huizen: Math.ceil(p.start.mensen / p.huis.plaats), gebouwen: {}, cellen: new Map(), terras: new Set(), plant: new Map(), houtNu: Float32Array.from(r.hout), uitputting: new Float32Array(r.N),
    weer: 'normaal', droogReeks: 0, bronDroog: false, stortbakken: 0, kroniek: [], log: [], rang: 0, honger: 0, dorst: 0, weg: 0, hoogste: p.start.mensen };
  s.dist = hexField(w, centre); s.W = WG.wegenStaat(r); herreken(s);
  s.profiel = profiel(s); s.bron = waterbron(s); s.wild = wildzones(s);
  s.weerSeed = over.weerSeed ?? (w.seed ?? seed); s.metWeer = over.weer !== false;
  if (s.metWeer && s.bron.soort === 2) { let best = 1e9; (r.bronnen || []).forEach((b, k) => { const d = s.dist[b.cel]; if (d < best) { best = d; s.bronIdx = k; } }); }
  return s;
}
export function hexField(w, c) { const d = new Int16Array(w.N).fill(999), q = [c]; d[c] = 0; for (let k = 0; k < q.length; k++) { const i = q[k]; if (d[i] > 60) continue; for (const j of w.nb[i]) if (d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); } } return d; }

/* wat de plek te bieden heeft binnen loopafstand: dit is wat de speler 'leest' bij het kiezen van een plek */
export function profiel(s) {
  const { r, dist } = s, o = { grond: 0, weide: 0, hout: 0, steen: 0, kalk: 0, klei: 0, zee: 0, vis: 0, zout: 0, bergweide: 0, helling: 0, bouwbaar: 0, n: 0 };
  for (let i = 0; i < r.N; i++) { if (dist[i] > 30) continue; o.n++; o.grond += r.grond[i] > .45; o.weide += r.weide[i] > .55; o.hout += r.hout[i] > .3; o.steen = Math.max(o.steen, dist[i] < 20 ? r.steenKwaliteit[i] : 0); o.kalk = Math.max(o.kalk, r.kalk[i] * (r.steenKwaliteit[i] > .5)); o.klei += r.klei[i] > .5; o.zee += r.zee[i]; o.vis += r.vis[i] > .3; o.zout += r.zout[i] > .2; o.bergweide += r.hoogte[i] > .6 && r.weide[i] > .4; o.bouwbaar += r.bouwbaar[i]; }
  o.klei = o.klei / Math.max(1, o.n); return o;
}
/* wildzones: samenhangende stukken dichte maquis binnen bereik. Kleine zones (een twintigtal cellen) en grote. */
export function wildzones(s) {
  const r = s.r, p = s.p.jacht, zone = new Int16Array(r.N).fill(-1), cap = [], grootte = [];
  if (!r.dekking) return { zone, cap, stand: [], grootte };
  // de wereld levert de zones zelf (maquisZones); we nemen die binnen bereik, met hun eigen id
  if (r.maquisZones?.length) {
    const ids = [];
    for (const mz of r.maquisZones) { const cel = mz.cells.filter(i => s.dist[i] <= 45); if (cel.length < 10) continue; const k = cap.length; for (const i of cel) zone[i] = k; const dicht = cel.filter(i => r.dekking[i] >= p.dicht).length; cap.push(Math.max(3, dicht) * p.perCel); grootte.push(cel.length); ids.push(mz.id); }
    return { zone, cap, stand: cap.slice(), grootte, weg: cap.map(() => false), ids };
  }
  for (let i = 0; i < r.N; i++) {
    if (zone[i] >= 0 || r.dekking[i] < p.dicht || s.dist[i] > 45) continue;
    const id = cap.length, q = [i]; zone[i] = id;
    for (let k = 0; k < q.length; k++) for (const j of s.w.nb[q[k]]) if (zone[j] < 0 && r.dekking[j] >= p.dicht) { zone[j] = id; q.push(j); }
    if (q.length < 12) { for (const j of q) zone[j] = -1; continue; }
    cap.push(q.length * p.perCel); grootte.push(q.length);
  }
  for (let i = 0; i < r.N; i++) if (zone[i] >= cap.length) zone[i] = -1;
  return { zone, cap, stand: cap.slice(), grootte, weg: cap.map(() => false) };
}
/* de wildstand als laag voor de wereld: zone-id → stand 0..1 */
export function wildLaag(s) { const o = {}; (s.wild?.ids || []).forEach((id, k) => { o[id] = s.wild.weg[k] ? 0 : +(s.wild.stand[k] / s.wild.cap[k]).toFixed(2); }); return o; }
/* het water van de plek: de beste bron binnen 8 cellen */
export function waterbron(s) {
  const { r, dist } = s; let best = { soort: 0, d: 99, cel: -1 };
  for (let i = 0; i < r.N; i++) if (dist[i] <= 8 && r.waterSoort[i] && (r.waterSoort[i] > best.soort || (r.waterSoort[i] === best.soort && dist[i] < best.d))) best = { soort: r.waterSoort[i], d: dist[i], cel: i };
  best.grondwater = r.water[s.c]; best.zeker = best.soort === 2 ? (r.bronnen?.find(b => s.dist[b.cel] <= 8)?.zeker ?? .6) : 1; return best;
}

/* ---------- de speler (of een bot) doet dit ---------- */
export function kost(s, i, use) { const r = s.r, d = Math.min(150, s.reis.d[i]), sl = s.terras.has(i) ? 0 : r.helling[i]; return (1 + d / s.p.afstand) * (1 + sl * s.p.hellingKost); }
export function kanGebruik(s, i, use) {
  const r = s.r; if (s.cellen.has(i) || s.dist[i] > 40 || i === s.c || !(s.reis.d[i] < 80)) return false;
  if (use === 'akker') return r.grond[i] > .2 && r.bouwbaar[i] && (r.helling[i] <= 1 || s.terras.has(i));
  if (use === 'tuin') return r.grond[i] > .3 && r.bouwbaar[i] && (r.water[i] > .55 || (s.gebouwen.kanaal && s.dist[i] <= 12));
  if (use === 'gaard' || GA.isGaard(use)) return GA.kan(s, i, use);
  if (use === 'hooi') return r.weide[i] > .4 && r.helling[i] <= 1 && !r.zee[i];   // maaien kan alleen op vlak, grazig land
  if (use === 'weide') return r.weide[i] > .35 && !r.bouwbaar[i] || r.weide[i] > .6;
  if (use === 'bos') return s.houtNu[i] > .25;
  if (use === 'gespaard') return s.houtNu[i] > .3 || (r.dekking?.[i] ?? 0) > .45;
  if (use === 'groeve') return r.steenKwaliteit[i] > .5;
  if (use === 'kleiput') return r.klei[i] > .5;
  if (use === 'vis') return r.vis[i] > .3;
  if (use === 'zout') return r.zout[i] > .2;
  if (use === 'jacht') { const z = s.wild?.zone[i]; return z >= 0 && s.wild.stand[z] > s.wild.cap[z] * s.p.jacht.weg && ![...s.cellen].some(([c, u]) => u === 'jacht' && s.wild.zone[c] === z); }
  return false;
}
export function gebruik(s, i, use) { if (!kanGebruik(s, i, use)) return false; s.cellen.set(i, use); if (GA.isGaard(use)) { s.plant.set(i, s.jaar); s.extra = (s.extra || 0) + s.p.olijf.plant * kost(s, i); } return true; }
export function laat(s, i) { s.cellen.delete(i); s.plant.delete(i); }
export function terras(s, i) { if (s.terras.has(i) || s.r.helling[i] < 1 || s.r.helling[i] > 3) return false; const a = GEBOUW.terras.arbeid * (1 + s.reis.d[i] / s.p.afstand); if (vrijeArbeid(s) < a) return false; s.extra = (s.extra || 0) + a; s.terras.add(i); return true; }
/* ---------- jij en de bewoners ----------
   Je bent geen god. Je bent een mens die het dorp begeleidt en zijn wensen vertegenwoordigt. Elk project vraagt de handen
   van de bewoners, en die geven ze als ze je vertrouwen of als het project een wens van hen beantwoordt.
   Wensen ontstaan uit wat het dorp mist. Vertrouwen groeit als je hun wensen waarmaakt en als het hun goed gaat. */
export const WENS = {
  water: { tekst: 'Wij willen water dichtbij, ook in de zomer.', projecten: ['put', 'stortbak', 'kanaal', 'fontein'] },
  voorraad: { tekst: 'Wij willen een volle schuur voor slechte jaren.', projecten: ['graanschuur'] },
  rust: { tekst: 'Wij werken te hard.', projecten: ['molen', 'oliepers', 'weg'] },
  samen: { tekst: 'Wij willen een plek om samen te komen.', projecten: ['plein', 'kapel', 'fontein', 'markt'] },
  verbonden: { tekst: 'Wij willen een betere weg naar de haven en de buren.', projecten: ['weg', 'brug', 'voorde', 'steiger', 'markt'] },
  warmte: { tekst: 'Wij hebben het koud in de winter.', projecten: ['bos'] },
  aanzien: { tekst: 'Wij zijn een echte stad geworden. Laat dat zien.', projecten: ['muur', 'fontein', 'markt', 'weg'] },
  wonen: { tekst: 'Wij hebben meer huizen nodig.', projecten: ['huis', 'hut'] },
  werk: { tekst: 'Wij willen iets maken om te verkopen.', projecten: ['kalkoven', 'oven', 'looierij', 'oliepers', 'steiger'] },
};
export const MAXWENS = 3;
/* koelte: gespaard bos dicht bij het dorp (hoogstens +0,08 rust) */
/* de dorpsboom: elke soort geeft iets anders, en pas als hij groot genoeg is (jaren = waar het voordeel vol is)
   koelte = schaduw op het plein (rust), eten = vruchten of peulen per oogst (per mens), munten = olie of zijde voor de handel per herfst */
export const BOOM = {
  steeneik: { koelte: .05, jaren: 25, gunst: 'Schaduw het hele jaar, ook in de winter groen.' },
  plataan: { koelte: .07, jaren: 12, water: true, gunst: 'Groeit snel en geeft de meeste schaduw: goed voor een jaarmarkt. Wil water dichtbij.' },
  moerbei: { koelte: .03, eten: .06, munten: 1, jaren: 8, gunst: 'Bessen in de zomer, en blad voor zijderupsen: wat zijde voor de handel.' },
  johannesbrood: { koelte: .04, eten: .08, jaren: 20, gunst: 'Traag, maar dan peulen voor mens en dier, ook in droge jaren.' },
  olijf: { koelte: .02, munten: 3, jaren: 15, gunst: 'Weinig schaduw, maar olie om te ruilen. Kan tegen droogte.' },
};
export function boomJaren(s) { return s.boom == null ? 0 : Math.max(0, s.jaar + (s.seizoen - 2) / 4 - (s.boomJaar ?? s.jaar)); }
export function boomGunst(s) { const B = BOOM[s.boomSoort || 'steeneik']; if (s.boom == null || !B) return { koelte: 0, eten: 0, munten: 0 }; const f = Math.min(1, boomJaren(s) / B.jaren);
  return { koelte: (B.koelte || 0) * f, eten: (B.eten || 0) * Math.max(0, f - .3) / .7, munten: (B.munten || 0) * (f >= .5 ? f : 0) }; }
export function koelte(s) { let n = 0; for (const [i, u] of s.cellen) if (u === 'gespaard' && s.dist[i] <= 8) n++; return Math.min(.08, n * .01) + boomGunst(s).koelte; }
export function wensen(s) {
  // de dringendste eerst; de bewoners vragen hoogstens MAXWENS dingen tegelijk
  const o = [], m = s.mensen, v = s.voorraad, wz = s.welzijn, plein = s.mem?.plein || s.gebouwen.plein;
  if (!waterOk(s) || waterZekerheid(s) < .7 || (!s.gebouwen.put && s.bron.d > 3)) o.push('water');
  if (s.zelfHuizen === false && s.huizen * s.p.huis.plaats < s.mensen + 2) o.push('wonen');
  if (s.honger > .02 || v.graan < m * .6 || !s.gebouwen.graanschuur && m > 15) o.push('voorraad');
  if (s.koudJaar) o.push('warmte');
  if (wz && wz.rust < .45) o.push('rust');
  if (m > 25 && !s.gebouwen.kapel && !s.gebouwen.fontein && !(s.mem?.plein && m < 60)) o.push('samen');
  if (handelsToegang(s) < .7 && m > 20) o.push('verbonden');
  // werk en aanzien pas als er een antwoord op bestaat: een plein en de eerste ambachten
  if (m > 30 && plein && ambachten(s) < 1 + m / 60) o.push('werk');
  if (m > 95 && plein && ambachten(s) >= 1 && !s.gebouwen.muur) o.push('aanzien');
  return o.slice(0, MAXWENS);
}
export function steun(s, k) {
  const raad = s.raad && !s.raad.klaar && (WENS[s.raad.opdracht]?.projecten || []).includes(k);   // de opdracht van de dorpsraad
  const match = raad || (s.wensen || []).some(w => WENS[w].projecten.includes(k)), g = GEBOUW[k];
  const nodig = .45 + Math.min(.35, (g?.arbeid ?? 1) / 10);
  return { match, waarde: s.vertrouwen * .7 + (match ? .5 : 0), nodig };
}
export function naProject(s, k) { const st = steun(s, k); s.vertrouwen = Math.max(.1, Math.min(1, s.vertrouwen + (st.match ? .05 : -.09))); }
export function kanBouwen(s, k) {
  const g = GEBOUW[k], v = s.voorraad; if (!g || (s.gebouwen[k] && !['stortbak', 'put', 'graanschuur'].includes(k))) return false;
  if (g.vanaf && s.mensen < g.vanaf) return false; if (g.vraagt && !g.vraagt(s.r, s.c, s)) return false;
  if (s.p.steun !== false) { const st = steun(s, k); if (st.waarde < st.nodig) return false; }
  return (s.munten >= (g.munten || 0)) && (v.steen >= (g.steen || 0)) && (v.hout >= (g.hout || 0)) && (v.kalk >= (g.kalk || 0)) && vrijeArbeid(s) >= g.arbeid;
}
export function bouw(s, k) {
  if (!kanBouwen(s, k)) return false; const g = GEBOUW[k], v = s.voorraad;
  s.munten -= g.munten || 0; v.steen -= g.steen || 0; v.hout -= g.hout || 0; v.kalk -= g.kalk || 0; s.extra = (s.extra || 0) + g.arbeid;
  s.gebouwen[k] = (s.gebouwen[k] || 0) + 1; if (k === 'stortbak') s.stortbakken++; naProject(s, k);
  s.kroniek.push({ jaar: s.jaar, wat: `${g.naam} gebouwd` }); return true;
}
/* handel: alleen in de herfst, als de karavaan langskomt */
export function handelsruimte(s) { const p = s.p.karavaan; return Math.round((p.basis + (s.gebouwen.markt ? p.markt : 0) + (s.gebouwen.steiger ? p.weg : 0)) * handelsToegang(s)); }
/* hoe goed geraakt een karavaan hier? Met ezels over de beste route; met karren als er een karrenweg en bruggen zijn */
export function handelsToegang(s) {
  const e = s.route.ezel, k = s.route.kar; let q = e ? Math.max(.35, Math.min(1.3, 70 / e.kost)) : (s.gebouwen.steiger ? .8 : .15);
  if (k) q = Math.max(q, Math.min(2.2, 1.7 * 70 / k.kost));
  if (s.gebouwen.steiger) q = Math.max(q, .9);
  return q;
}
/* reistijden en routes opnieuw: na elke wegwerken en elk jaar (paden ontstaan en verdwijnen) */
export function herreken(s) {
  s.reis = WG.reisveld(s.r, s.w.nb, s.W, s.c, 'voet', 250);
  s.route = { ezel: WG.handelsroute(s.r, s.w.nb, s.W, s.c, 'ezel'), kar: WG.handelsroute(s.r, s.w.nb, s.W, s.c, 'kar') };
}
/* wegen aanleggen: een reeks cellen (zoals de speler ze veegt) */
export function verhard(s, cellen, soort) {
  if (s.p.steun !== false) { const st = steun(s, 'weg'); if (st.waarde < .45 + Math.min(.35, cellen.length / 40)) return false; }
  const k = WG.kostVerharden(s.r, s.W, cellen, soort); if (!k.n || s.voorraad.steen < k.steen || vrijeArbeid(s) < k.arbeid) return false;
  s.voorraad.steen -= k.steen; s.extra = (s.extra || 0) + k.arbeid; const lv = WG.WEG.indexOf(soort);
  for (let n = 0; n < cellen.length; n++) { const i = cellen[n]; if (WG.kanVerharden(s.r, s.W, i, soort, cellen[n - 1] ?? -1)) s.W.weg[i] = lv; }
  s.wegCellen = (s.wegCellen || 0) + k.n; naProject(s, 'weg'); herreken(s); return k.n;
}
export function oversteek(s, i, soort) {
  if (!WG.kanOversteek(s.r, s.W, i, soort)) return false; if (s.p.steun !== false) { const st = steun(s, soort); if (st.waarde < st.nodig) return false; } const k = WG.kostOversteek(s.r, i, soort), v = s.voorraad;
  if (v.steen < k.steen || v.kalk < k.kalk || vrijeArbeid(s) < k.arbeid) return false;
  v.steen -= k.steen; v.kalk -= k.kalk; s.extra = (s.extra || 0) + k.arbeid; s.W.over[i] = soort === 'brug' ? 2 : 1; naProject(s, soort);
  s.kroniek.push({ jaar: s.jaar, wat: soort === 'brug' ? 'Een stenen brug over de rivier' : 'Een voorde door de rivier' }); herreken(s); return true;
}
const fruit = v => (v.vijgen || 0) + (v.granaat || 0) + (v.amandelen || 0) + (v.johannesbrood || 0) * .7;
export function verkoop(s, wat, n) { const v = s.voorraad; n = Math.min(n, Math.floor(v[wat] || 0), s.ruimte ?? 0); if (n <= 0) return 0; let pr = s.p.prijs[wat] || 1; if (wat === 'olie' && s.gebouwen.oliepers) pr *= 2; v[wat] -= n; s.munten += n * pr; s.ruimte -= n; return n; }
export function koop(s, wat, n) { const pr = (s.p.prijs[wat] || 1) * 1.25; n = Math.min(n, Math.floor(s.munten / pr), s.ruimte ?? 0); if (n <= 0) return 0; s.munten -= n * pr; s.voorraad[wat] = (s.voorraad[wat] || 0) + n; s.ruimte -= n; return n; }

/* ---------- arbeid ---------- */
export function werkers(s) { return s.mensen * s.p.werkers * (.9 + .2 * (s.vertrouwen ?? .5)) * (s.gebouwen.molen ? 1.1 : 1) * (s.voorraad.ijzer > 0 ? 1.15 : 1); }
export function vraag(s, z) { // arbeid die het land dit seizoen vraagt
  let a = 0; const p = s.p;
  for (const [i, u] of s.cellen) { const k = kost(s, i, u); if (u === 'weide') a += (z === 3 && !s.profiel.bergweide ? 0 : 1) * s.r.weide[i] * p.weide.schapen * p.weide.herder * k; else if (GA.isGaard(u)) a += GA.arbeid(s, i, u, z) * k; else if (p[u]?.arbeid) a += p[u].arbeid[z] * k; }
  // water halen
  const d = s.gebouwen.put ? 0 : s.bron.d; a += s.mensen * p.water.haal * d;
  return a;
}
export function vrijeArbeid(s) { return werkers(s) - vraag(s, s.seizoen) - (s.extra || 0); }

/* ---------- het weer van een jaar ---------- */
function weerVanJaar(s) {
  if (s.opgelegd?.[s.jaar]) return s.opgelegd[s.jaar];
  const W = s.p.weer, x = s.R();
  if ((s.weer === 'droog' || s.weer === 'droogte') && s.R() < W.blijft) return s.R() < .3 ? 'droogte' : 'droog';
  return x < W.droogte ? 'droogte' : x < W.droogte + W.droog ? 'droog' : x < W.droogte + W.droog + W.nat ? 'nat' : 'normaal';
}

/* ---------- één seizoen laten lopen ---------- */
export function seizoen(s) {
  const p = s.p, z = s.seizoen, v = s.voorraad, eff = Math.min(1, werkers(s) / Math.max(.01, vraag(s, z) + (s.extra || 0)));
  s.eff = eff; s.extra = 0;
  if (s.metWeer) leesWeer(s);
  if (z === 0 && !s.metWeer) { s.weer = weerVanJaar(s); s.droogReeks = s.weer === 'droog' || s.weer === 'droogte' ? s.droogReeks + 1 : 0; if (s.bron.soort === 2 && s.droogReeks >= 2 && !s.bronDroog && s.R() < .9 * (1 - s.bron.zeker)) { s.bronDroog = true; s.kroniek.push({ jaar: s.jaar, wat: 'De bron valt droog' }); } }
  const regen = s.metWeer ? s.groeiRegen : p.regen[s.weer];
  // oogst en opbrengst
  const mest = Math.min(.12, schapen(s) / Math.max(1, akkers(s)) * .04);
  for (const [i, u] of s.cellen) {
    const r = s.r, k = s.terras.has(i) ? 1.2 : 1;
    if (u === 'akker' && z === 3) { const braak = (i + s.jaar) % 2 && !mest; if (!braak) v.graan += p.akker.graan * r.grond[i] * regen * k * eff * (1 + mest) * (1 - s.uitputting[i]) * lokaal(s, i) * (s.zaad ? 1.1 : 1); s.uitputting[i] = Math.min(.5, s.uitputting[i] + (braak ? -.08 : mest ? .005 : .03)); }
    if (u === 'tuin' && (z === 2 || z === 3)) v.groente += (z === 2 ? .4 : .6) * p.tuin.groente * r.grond[i] * k * eff * (1 + .12 * (s.beschut?.[i] || 0)) * (waterOk(s) ? 1 : .4) * (s.wsom?.overstroomd?.[i] ? .2 : 1);
    if (GA.isGaard(u)) GA.oogst(s, i, u, z, eff, regen);
    if (u === 'hooi' && z === 2) { v.hooi = (v.hooi || 0) + p.hooi.hooi * r.weide[i] * Math.min(1.1, regen + .2) * eff; s.gemaaid = s.jaar; }
    if (u === 'weide' && z === 2) { const sch = r.weide[i] * p.weide.schapen * (s.profiel.bergweide ? 1 : .7) * Math.min(1, regen + .2) * (1 + .25 * (s.wintervoer || 0)); v.kaas += sch * p.weide.kaas * 4 * eff; v.wol += sch * p.weide.wol * eff; }
    if (u === 'bos' && z === 1) { const h = s.houtNu[i]; v.hout += p.bos.hout * h * eff; s.houtNu[i] = Math.max(0, h - p.bos.kap); }
    if (u === 'groeve' && z === 1) v.steen += p.groeve.steen * r.steenKwaliteit[i] * eff;
    if (u === 'kleiput' && z === 2) v.klei += p.kleiput.klei * eff;
    if (u === 'vis') v.vis += p.vis.vis * r.vis[i] * eff / 4 * (s.gebouwen.steiger ? 1.6 : 1) * (s.wsom ? Math.max(.3, 1 - s.wsom.storm * .06) : 1);
    if (u === 'zout' && z === 3) v.zout += p.zout.zout * eff;
    if (u === 'jacht') { const zn = s.wild.zone[i], st = s.wild.stand[zn], K = s.wild.cap[zn]; const vangst = Math.min(st * .35, 1.5 * eff * (st / K)); s.wild.stand[zn] -= vangst; v.vlees += vangst * 1.2; v.huiden += vangst * .5; }
  }
  // vijgen tegen de gevels: geplant in de herfst, geplukt in de zomer
  if (z === 0) GA.vijgenJaar(s);
  GA.gevelOogst(s, z, eff);
  // ambachten in de winter
  if (z === 1) { // de kudde eet in de winter het hooi: goed gevoed geeft ze in de lente meer melk en wol
    { const nodig = schapen(s) * p.hooi.voer, h = v.hooi || 0; s.wintervoer = nodig > 0 ? Math.min(1, h / nodig) : 0; v.hooi = Math.max(0, h - nodig); }
    if (s.gebouwen.kalkoven && v.hout >= 2) { const n = Math.min(4, v.hout - 2); v.hout -= n * .5; v.kalk += n * s.profiel.kalk; }
    if (s.gebouwen.looierij && v.huiden >= 1) { const n = Math.min(v.huiden, 8); v.huiden -= n; v.leder += n * .7; }
    if (s.gebouwen.oven && v.klei >= 1 && v.hout >= 1) { const n = Math.min(v.klei, 6); v.klei -= n; v.hout -= n * .2; v.potten += n * .8; }
  }
  // bossen groeien terug (ook wat niet gekapt wordt)
  if (z === 2 && s.wild) s.wild.stand.forEach((st, k) => { const K = s.wild.cap[k]; if (s.wild.weg[k]) return; if (st < K * p.jacht.weg) { s.wild.weg[k] = true; s.wild.stand[k] = 0; s.kroniek.push({ jaar: s.jaar, wat: `Het wild is verdwenen uit de maquis (${s.wild.grootte[k]} cellen)` }); for (const [c, u] of s.cellen) if (u === 'jacht' && s.wild.zone[c] === k) s.cellen.delete(c); return; } s.wild.stand[k] = Math.min(K, st + p.jacht.aangroei * st * (1 - st / K)); });
  if (z === 2) for (let i = 0; i < s.r.N; i++) if (s.houtNu[i] < s.r.hout[i]) s.houtNu[i] = Math.min(s.r.hout[i], s.houtNu[i] + p.bos.aangroei);
  // gespaard bos groeit dichter dan het was: oude bomen, schaduw
  if (z === 2) for (const [i, u] of s.cellen) if (u === 'gespaard') s.houtNu[i] = Math.min(Math.max(s.r.hout[i], .3) * 1.15, s.houtNu[i] + p.bos.aangroei * 1.5);
  // verbruik: voedsel elk seizoen, hout in de winter, water per halfjaar
  eet(s, s.mensen * p.nood.voedsel / 4);
  if (z === 1 && s.profiel.hout > 20) v.hout += Math.min(s.mensen * .15, 5); // sprokkelhout: dood hout rapen kost niets
  if (z === 1) { const h = s.mensen * p.nood.hout * (s.wsom ? 1 + .03 * (s.wsom.vorst + s.wsom.sneeuwDagen) : 1); if (v.hout >= h) v.hout -= h; else { s.koud = 1 - v.hout / h; v.hout = 0; } }
  if (z === 3) s.dorst = Math.max(0, 1 - waterZomer(s) / (s.mensen * p.water.zomer * (s.wsom ? 1 + .02 * s.wsom.hitte : 1)));
  // huizen: bewoners bouwen zelf als het krap wordt en er materiaal is (steen, anders leem, anders hout)
  if (z === 1 && s.zelfHuizen !== false) while (s.huizen * p.huis.plaats < s.mensen + 3) { const H = p.huis; if (v.steen >= H.steen) v.steen -= H.steen; else if (v.klei >= H.klei) v.klei -= H.klei; else if (v.hout >= H.hout + 2) v.hout -= H.hout; else break; s.huizen++; }
  // het jaar sluiten na de zomer
  if (z === 3) jaarEinde(s);
  s.seizoen = (z + 1) % 4; if (s.seizoen === 0) s.jaar++;
  // lente: het schip komt; wie wilde vertrekken, gaat mee. Ging het intussen beter, dan blijft een deel.
  s.vertrokken = 0;
  if (s.seizoen === 2 && s.wilWeg > .5) { const blijft = (s.honger || 0) < .02 && (s.dorst || 0) < .02 && (s.koud || 0) < .1 ? .5 : 0, n = Math.min(Math.round(s.wilWeg * (1 - blijft)), Math.max(1, Math.round(s.mensen * .2))); s.wilWeg = 0; // hoogstens een vijfde per schip: een slecht jaar moet je te boven kunnen komen
    if (n > 0) { s.mensen = Math.max(1, s.mensen - n); s.weg += n; s.vertrokken = n; s.kroniek.push({ jaar: s.jaar, wat: `${n} mensen vertrekken met het schip (${s.wegReden || 'te zwaar leven'})` }); } }
}
const akkers = s => { let n = 0; for (const u of s.cellen.values()) n += u === 'akker'; return n; };
export const schapen = s => { let n = 0; for (const [i, u] of s.cellen) if (u === 'weide') n += s.r.weide[i] * s.p.weide.schapen; return n; };
function eet(s, n) {
  const v = s.voorraad; s.tekort = s.tekort || 0;
  for (const k of ['groente', 'vlees', 'vis', 'kaas', 'graan', ...GA.VRUCHT, 'olie', ...GA.NOOD]) { const f = k === 'olie' ? .3 : k === 'johannesbrood' ? .7 : 1, t = Math.min((v[k] || 0) * f, n); if (t > 0) v[k] -= t / f; n -= t; if (n <= 0) break; }
  if (n > 0) s.tekort += n;
}
/* hoe zeker is het water? Mensen vestigen zich liever waar het water nooit opdroogt */
export function waterZekerheid(s) { const b = s.bron, g = s.gebouwen; let z = b.soort === 3 ? 1 : b.soort === 2 ? (s.bronDroog ? .4 : .75) : b.soort === 1 ? .5 : .4; z += Math.min(2, g.put || 0) * .08 + Math.min(4, s.stortbakken) * .05 + (g.kanaal ? .08 : 0) + (g.fontein ? .05 : 0); return Math.min(1, z); }
export function waterOk(s) { return waterZomer(s) >= s.mensen * s.p.water.zomer; }
export function waterZomer(s) {
  const b = s.bron, g = s.gebouwen, regen = s.metWeer ? s.waterRegen : s.p.regen[s.weer];
  let w = 0;
  if (b.soort === 3) w += 1e4;
  if (b.soort === 2 && !s.bronDroog) w += 70 * Math.min(1, regen + .15);
  if (g.put) w += g.put * 30 * Math.min(1, b.grondwater + .3) * (s.metWeer ? Math.min(1, .4 + s.grondwater) : Math.min(1, regen + .3));
  w += s.stortbakken * 25 * Math.min(1, regen + .1);
  w += 6; // regenvaten, een ezel naar de verre bron
  return w;
}
/* het weer van dit seizoen lezen en de gevolgen klaarzetten */
function leesWeer(s) {
  const z = s.seizoen, E = eilandWeer(s.w, s.weerSeed, s.opgelegd), som = E.som(s.jaar, z); s.wsom = som; s.grondwater = som.grondwater;
  if (z === 0) { s.weer = E.jaarType(s.jaar); s.droogReeks = s.weer === 'droog' || s.weer === 'droogte' ? s.droogReeks + 1 : 0; s.regenSom = []; s.vochtLente = null; s.stormOlijf = 1; }
  (s.regenSom ||= [])[z] = som.regenFactor; if (s.stormOlijf == null) s.stormOlijf = 1;
  if (z === 0) beschutting(s);
  // groeiregen voor graan: herfst, winter en lente tellen; het water van de zomer komt uit de winterregen (stortbak) en de bron
  const rs = s.regenSom.slice(0, 3).filter(x => x != null); const gemeten = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 1, jt = s.p.regen[s.weer] ?? 1;
  s.groeiRegen = Math.max(.25, Math.min(1.3, .5 * jt + .5 * Math.min(1.6, gemeten)));   // het jaartype zet de toon, de gemeten regen kleurt ze (12 dagen per seizoen zijn grillig)
  s.waterRegen = Math.max(.2, Math.min(1.2, .5 * jt + .5 * Math.min(1.6, ((s.regenSom[1] ?? 1) * 2 + (s.regenSom[2] ?? 1)) / 3)));
  if (z === 2) { s.vochtLente = som.vocht; s.vochtGem = landGem(s.w, som.vocht); }
  // overstroming in winter of lente: de oogst op die akker is weg, maar het slib maakt de grond weer vruchtbaar
  // winterwater zet slib af (vruchtbaar), lentewater verdrinkt het jonge graan
  if (z === 1 || z === 2) { let n = 0; for (const [i, u] of s.cellen) if ((u === 'akker' || u === 'tuin') && som.overstroomd[i]) { n++; s.uitputting[i] = Math.max(0, s.uitputting[i] - .15); if (z === 2) { (s.verdronken ||= new Set()).add(i); (s.natGeweest ||= new Set()).add(i); } } if (n) s.kroniek.push({ jaar: s.jaar, wat: z === 2 ? `Hoog water in de lente zet ${n} akkers onder; het jonge graan verdrinkt, het slib blijft` : `Het winterwater zet ${n} akkers onder; er blijft vruchtbaar slib achter` }); }
  // storm in herfst of winter: olijven en daken
  if ((z === 0 || z === 1) && som.zwaarsteStorm >= .9) { s.stormOlijf = Math.min(s.stormOlijf, .75); const herstel = Math.min(s.voorraad.hout, s.huizen * .15); s.voorraad.hout -= herstel; s.stormen = (s.stormen || 0) + 1; s.kroniek.push({ jaar: s.jaar, wat: 'Een zware storm: dakpannen en takken vliegen; de bewoners herstellen met hout' }); }
  // de bron van het dorp: loopt ze deze zomer?
  if (s.bronIdx != null) { const b = som.bronnen[s.bronIdx]; const was = s.bronDroog; s.bronDroog = b ? !b.loopt : false; if (s.bronDroog && !was && z === 3) s.kroniek.push({ jaar: s.jaar, wat: 'De bron valt droog deze zomer' }); }
}
// lokale groeikans van een akker: bodemvocht in de lente tegenover het eiland, en geen overstroming
/* windhaag (Thomas 22 dec): hoge hagen aan de windzijde. Ze groeien vijf jaar tot hun volle hoogte en beschutten tot drie cellen ver
   akkers, tuinen en boomgaarden. s.beschut[i] = 0..1, eens per jaar herrekend. */
export function haagGroei(s, p) { return p.fase === 'klaar' ? Math.min(1, (s.jaar - (p.af?.jaar ?? s.jaar) + 1) / 5) : 0; }
function beschutting(s) {
  const hagen = s.projecten.filter(p => p.soort === 'haag' && p.fase === 'klaar'); if (!hagen.length) { s.beschut = null; return; }
  const b = new Float32Array(s.w.N);
  for (const p of hagen) { const g = haagGroei(s, p); for (const c of p.cellen) { const seen = new Set([c]); let rand = [c];
    for (let d = 1; d <= 3; d++) { const nw = []; for (const x of rand) for (const j of s.w.nb[x]) if (!seen.has(j)) { seen.add(j); nw.push(j); b[j] = Math.max(b[j], g * (1 - (d - 1) / 3)); } rand = nw; } } }
  s.beschut = b;
}
function lokaal(s, i) {
  const bs = 1 + .12 * (s.beschut?.[i] || 0);   // windhaag: beschutting tot +12 %
  if (!s.metWeer) return bs;
  let f = 1; if (s.vochtLente) f = Math.max(.75, Math.min(1.2, 1 + .35 * (s.vochtLente[i] / Math.max(.05, s.vochtGem) - 1)));
  if (s.verdronken?.has(i)) f *= .5;
  return f * bs;
}
function jaarEinde(s) {
  s.verdronken = null;
  const p = s.p, v = s.voorraad;
  const verlies = s.gebouwen.graanschuur ? p.verlies.schuur : p.verlies.open; v.graan *= 1 - verlies;
  const cap = s.gebouwen.graanschuur ? 1e9 : s.mensen * 1.2; if (v.graan > cap) v.graan = cap; // zonder schuur bederft de rest
  v.groente *= .4; if (v.granaat) v.granaat *= .3; v.kaas *= .5; v.vlees *= .3; v.vis *= .3;
  const honger = Math.min(1, s.tekort / Math.max(1, s.mensen * p.nood.voedsel)); s.tekort = 0; s.honger = honger;
  const voedselJaar = (v.graan + v.olie * .3 + v.kaas + fruit(v)) / Math.max(1, s.mensen);
  let weg = 0;
  if (honger > .02) weg += s.mensen * honger * p.groei.weg;
  if (s.dorst > .02) weg += s.mensen * s.dorst * p.groei.weg;
  if (s.koud > .1) weg += s.mensen * s.koud * .15;
  let bij = 0;
  if (honger < .02 && s.dorst < .02) {
    bij += s.mensen * p.groei.geboorte;
    const trek = (.8 + .25 * Math.min(1.2, handelsToegang(s))) * Math.min(1, voedselJaar / .6) * (waterOk(s) ? 1 : .3) * waterZekerheid(s) * (1 + (s.gebouwen.kapel ? .3 : 0) + (s.gebouwen.markt ? .3 : 0) + (s.gebouwen.fontein ? .3 : 0)) * Math.max(0, 1 - s.mensen / plafond(s));
    bij += s.mensen * p.groei.instroom * trek;
  }
  const plaats = s.huizen * p.huis.plaats - s.mensen; bij = Math.min(bij, Math.max(0, plaats + 3)); // hoogstens 3 boven wat de huizen bergen (inwonen bij familie), niet elk jaar opnieuw 3
  // niemand sterft en niemand verdwijnt zomaar: wie het hier niet redt, wacht op het schip van de lente (zie seizoen)
  s.wilWeg = Math.min(s.mensen - 1, Math.max(s.wilWeg || 0, weg)); if (weg > 1) s.wegReden = honger > .02 ? 'honger' : s.dorst > .02 ? 'dorst' : 'kou';
  s.mensen = Math.max(1, s.mensen + bij); s.hoogste = Math.max(s.hoogste, s.mensen);
  if (weg > 1) s.kroniek.push({ jaar: s.jaar, wat: `${Math.round(weg)} mensen willen vertrekken (${s.wegReden}); ze wachten op het schip` });
  // rang
  for (let k = RANG.length - 1; k > s.rang; k--) if (s.mensen >= RANG[k].mensen && (!RANG[k].vraagt || RANG[k].vraagt(s))) { s.rang = k; s.kroniek.push({ jaar: s.jaar, wat: `Het wordt een ${RANG[k].naam.toLowerCase()}` }); s['jaar' + RANG[k].naam] = s.jaar; break; }
  // paden: het verkeer van dit jaar slijt ze uit
  const gebruik = []; for (const [i, u] of s.cellen) gebruik.push([i, u === 'weide' ? .12 : u === 'bos' || u === 'groeve' ? .3 : .25]);
  const extra = s.route.ezel ? [[s.route.ezel.cellen, .8 + handelsruimte(s) / 40]] : [];
  s.nieuwePaden = WG.slijt(s.r, s.W, s.reis.prev, gebruik, extra); herreken(s);
  const wz = welzijn(s); s.welzijn = wz;
  s.koudJaar = s.koud > .1; s.vertrouwen = Math.max(.1, Math.min(1, s.vertrouwen + (wz.totaal - .68) * .08 + (.5 - s.vertrouwen) * .04)); s.wensen = wensen(s);
  s.koud = 0;
  s.log.push({ vertrouwen: +s.vertrouwen.toFixed(2), wensen: s.wensen.join(','), welzijn: +wz.totaal.toFixed(2), jaar: s.jaar, mensen: Math.round(s.mensen), weer: s.weer, graan: Math.round(v.graan), munten: Math.round(s.munten), honger: +honger.toFixed(2), dorst: +s.dorst.toFixed(2), cellen: s.cellen.size, paden: s.W.weg.reduce((a, b) => a + (b === 1), 0), wegen: s.W.weg.reduce((a, b) => a + (b >= 2), 0), toegang: +handelsToegang(s).toFixed(2), bos: +bosStand(s).toFixed(2) });
}
/* welzijn (0..1): geen score, wel een spiegel. Voedselzekerheid, water, ruimte om te wonen, niet overwerkt, iets gemeenschappelijks, verbonden met anderen */
export function welzijn(s) {
  const v = s.voorraad, m = Math.max(1, s.mensen), dl = {
    voedsel: Math.min(1, (v.graan + v.olie * .3 + v.kaas + fruit(v)) / m / 1),          // een jaar voorraad = goed
    water: waterOk(s) ? waterZekerheid(s) : .3 * waterZekerheid(s),
    wonen: Math.min(1, s.huizen * s.p.huis.plaats / m),
    rust: Math.min(1, 1.25 - Math.max(...[0, 1, 2, 3].map(z => vraag(s, z))) / Math.max(.1, werkers(s)) + koelte(s)), // wie te veel werkt, is niet gelukkig; schaduw van gespaard bos helpt wat
    samen: Math.min(1, .3 + (s.gebouwen.kapel ? .25 : 0) + (s.gebouwen.fontein ? .15 : 0) + (s.gebouwen.markt ? .15 : 0) + (s.mem?.plein ? .15 : 0) + (s.mem?.uitkijk ? .05 : 0) + (s.feest ? .1 : 0)),
    verbonden: Math.min(1, handelsToegang(s) * .6 + (s.buren || 0) * .2),
  };
  dl.totaal = (dl.voedsel + dl.water + dl.wonen + Math.max(0, dl.rust) + dl.samen + dl.verbonden) / 6; return dl;
}
/* wat de plek op lange termijn draagt (een zacht plafond, zodat groei vertraagt in plaats van botst) */
export function plafond(s) { const o = s.profiel; return 25 + o.grond * .12 + o.weide * .02 + (s.bron.soort === 3 ? 40 : s.bron.soort === 2 ? 15 : 0) + (o.zee ? 25 : 0) + (s.gebouwen.markt ? 40 : 0) + 30 * Math.min(1, handelsToegang(s) - .35) + (s.gebouwen.kanaal ? 20 : 0) + ambachten(s) * 15; }
export function bosStand(s) { let a = 0, b = 0; for (let i = 0; i < s.r.N; i++) if (s.dist[i] <= 30) { a += s.houtNu[i]; b += s.r.hout[i]; } return b ? a / b : 1; }
