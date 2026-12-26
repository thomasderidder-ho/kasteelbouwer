// Het eerste jaar: aankomst → eerste verkenning (drie plekken) → plek kiezen → zes keer (plannen → seizoen uitvoeren → avond) → raad → einde.
// Na de helft van de Droge tijd breekt de storm in. Pure regels, zonder beeld: draait ook in node (zie ../proef.mjs).
import { ZWAARTE } from './zwaarte.js';
import { schatplek } from './schatten.js'; import { spoorBij, spoorAf } from './kinderspoor.js';
import { toeval, hoogte, helling, BRONNEN, BOMEN, DAGMARS, STRAND, KASTANJES, PLANTEN, X0, Z0, NX, NZ, STAP, klem, zacht, inBeek, landing, strandpunt, OEVER, DIEP as DIEPBOS, PUNT, OUDWATER, zetPlek, vanKamp, visdammen } from './land.js';
import { ruimteBij, ernaast, schuif } from './ruimte.js';
import { boomWeg, plekVrij, rilKlaar, takkenVrij, takkenAf, takTerug, raaptak } from './takken.js';
import { nieuwNet, vergeet, route, lengte, loop, celVan, celX, celZ, snelheid, KLIM, bereik, steilOp } from './wegen.js';
export { waterDragers } from './kamp.js';
import { SOORTEN, waterDragers, plekFout, delenVan, LADING, lading, EZELLAST, BRAND, ZETTIJD, bedden, werfpunt, midden, isLijn, erin, langs, lokaal, waterdiepte, overlap, buren, stukkeZeilen, schaduwboom, vanBoom, wereld } from './kamp.js';
import { aard } from './aard.js';
import { kiesAard, zetAard, waterAard } from './aardplek.js'; import { regelBrand, telKlus, neemtOver } from './overname.js';
import { extraPlaats } from './buit.js';
import { VONDSTEN, LAND, vondst } from './vondsten.js';
import { VINDEN, vindplaats, herzienVinden } from './vinden.js';
import { speuren } from './speuren.js';
import { aanwakkeren, ziekbed } from './gloren.js';
import { stemmen } from './stem.js';
import { rust as samenRust, staOp, ontspan, omgang, hondRust, LOOP } from './samen.js';
import { avondkring } from './avond.js';
import { ochtend, kinderenWekken, nachtStap, valtNacht, talm, vertrek, nogNiet } from './ochtend.js';
import { wachtOp, tred, gebeurt, klink } from './gezin.js';
import { nieuwWelzijn, beoordeel, mensen, isWeg, isZiek, hier } from './welzijn.js';
import { nodigNu } from './noodzaak.js';
import { last, waait, staatNat, schaduwrijk, achterMuur } from './elementen.js';
import { futBij, fris, kleinWerk, nieuwSeizoen, doelTijden, futIn, futUit, kalm, echtNodig, TEMPO } from './meehelp.js';
export { doetVrij } from './meehelp.js';
import { zietPlant, toonPlanten, avondPlanten } from './planten.js';
const MOEGRENS = 30; // zoveel seconden meehelpen door wie moe is, vinden ze veel voor één seizoen
import { VERZAMEL, GEWASSEN, verzamelNu, groeiplaatsen, armeGrond } from './eten.js';

export const SEIZOEN = 120; // seconden bij tempo 1
export const STORM = 46; // seconden, altijd op ware snelheid
export const STORMUUR = .5; // moment in de Droge tijd
export const SEIZOENEN = [
  { naam: 'Grastijd', maand: 'april en mei' }, { naam: 'Oogsttijd', maand: 'juni en juli' }, { naam: 'Droge tijd', maand: 'augustus en september' },
  { naam: 'Zaaitijd', maand: 'oktober en november' }, { naam: 'Wintertijd', maand: 'december en januari' }, { naam: 'Bloeitijd', maand: 'februari en maart' },
];
export const GEZINNEN = [{ naam: 'De vissers', een: 'Een visser' }, { naam: 'De herders', een: 'Een herder' }, { naam: 'De bouwers', een: 'Een bouwer' }, { naam: 'De zoekers', een: 'Een zoeker' }];
export const RENDEMENT = .8; // deel van de tijd dat een bewoner echt aan het werk is
export const BAGAGE = 17; // zoveel stukken liggen er na de landing op het strand; beeld.js tekent ze
export const VOORAF = new Set(['aankomst', 'dagmars', 'kiezen']); // voor het kamp er is
const af = (R, s) => R.plannen.find(p => p.soort === s && p.klaar != null && !p.vernield);
export const heeft = (R, s) => !!af(R, s);
export const aantal = (R, s) => R.plannen.filter(p => p.soort === s && p.klaar != null && !p.vernield).length;
export const open = R => R.plannen.filter(p => p.klaar == null && !p.vernield);

function methodes(R) {
  R.gezien = (x, z) => R.zicht[celVan(x, z)] === 1;
  R.bekend = id => R.vind[id] != null;
}
export function nieuw(zaad = 1) {
  const R = {
    zaad, jaar: 1, sz: 0, nu: 0, t: 0, klok: 0, fase: 'aankomst', st: 0, welzijn: nieuwWelzijn(), boom: null, kamp: { ...STRAND }, vuur: { ...STRAND }, plannen: [], volgnr: 1, mensen: 12, extra: [], gekapt: [], gehaald: 0,
    eten: 3, mand: { schip: 3 }, oogst: {}, eters: 2, wijze: 'vissen', hout: 1, haal: { brand: 0, twijg: 0, knot: 0, balk: 0 }, zaaigoed: 1, vis: 0, waterDroog: 0, natGeweest: 0, val: 0, omgevallen: false, valboom: null, poort: null, stapel: null, ontdekt: [], mars: null, zoek: null, geitenThuis: true, tochtDoel: null, tochtPlan: null, tocht: null, groep: { ...GROEP }, meehelp: false, buit: [], gemeld: [], vind: {}, gevonden: {}, plek: {}, gezegd: {}, beloftes: [], keuze: null, zorgen: null, moed: 2, moe: 0,
    zicht: new Uint8Array(NX * NZ), zichtV: 0, net: nieuwNet(), wie: [], kinderen: [], geiten: [], honden: [], ezel: { ...landing(3, 2), hoek: 0 }, actief: new Map(), nieuws: [], r: toeval(zaad),
  };
  methodes(R); bevolk(R); onthul(R, STRAND.x, STRAND.z, 30); return R;
}
function bevolk(R) {
  for (let n = R.wie.length; n < 12; n++) R.wie.push({ ...landing(6 + (n % 4) * 1.4, -4 - (n >> 2) * 1.3), hoek: Math.PI, rol: 'bouw', gezin: Math.floor(n / 3), taak: null, dx: ((n * 37) % 10) / 10 - .5, dz: ((n * 53) % 10) / 10 - .5, m: .92 + ((n * 7) % 5) * .04 });
  for (let n = R.kinderen.length; n < 5; n++) R.kinderen.push({ kind: true, ...landing(8 + n, -2), hoek: 0, m: [.62, .67, .72, .58, .7][n], dx: 0, dz: 0, wacht: 3 + n * 9 });
  for (let n = R.geiten.length; n < 5; n++) R.geiten.push({ klim: KLIM.geit, ...landing(2 + n, -1.5), hoek: n, dx: 0, dz: 0, m: .8 + (n % 3) * .12, wacht: n });
  for (let n = R.honden.length; n < 2; n++) R.honden.push({ klim: KLIM.hond, ...landing(n, -1), hoek: 0, dx: .4, dz: .3 });
}
export function onthul(R, x, z, straal) { // alleen wie ergens geweest is, kent het land
  let n = 0; for (let j = Math.max(0, Math.floor((z - straal - Z0) / STAP)); j <= Math.min(NZ - 1, (z + straal - Z0) / STAP); j++) for (let i = Math.max(0, Math.floor((x - straal - X0) / STAP)); i <= Math.min(NX - 1, (x + straal - X0) / STAP); i++) { const k = j * NX + i; if (!R.zicht[k] && Math.hypot(X0 + i * STAP - x, Z0 + j * STAP - z) < straal) { R.zicht[k] = 1; n++; } }
  if (n) R.zichtV++; return n;
}

// ---- de eerste verkenning: twee mensen en een hond, hoogstens een dagmars ver ----
const ver = (q, x, z) => Math.hypot(q.x - x, q.z - z);
export function stuur(R, x, z) { // waar de speler hen heen stuurt; geeft terug waarom het anders loopt
  if (R.mars.ver && R.mars.keren > 2) return 'eerst'; // al drie keer een boom gezien: nu gaan ze eerst kijken
  let uit = ''; const d = ver(STRAND, x, z); if (d > DAGMARS) { x = STRAND.x + (x - STRAND.x) / d * (DAGMARS - 2); z = STRAND.z + (z - STRAND.z) / d * (DAGMARS - 2); uit = 'ver'; } if (hoogte(x, z) < .4) return 'zee'; R.mars.naar = { x, z }; R.mars.gestuurd = true; return uit;
}
function dagmars(R, dt) {
  const M = R.mars, w = R.wie[11], m = R.wie[10]; m.stil = loop(R.net, m, w.x + 1.5, w.z + 1, dt, false, w.stil ? .8 : 1.1); m.doet = w.stil && M.kijk ? 'bukken' : null;
  if (celVan(w.x, w.z) !== M.cel) { M.cel = celVan(w.x, w.z); onthul(R, w.x, w.z, 20); }
  const nog = BOMEN.filter(b => !R.ontdekt.includes(b.id)).map(b => ({ b, d: ver(b, w.x, w.z) })).sort((a, b) => a.d - b.d); w.doet = null;
  if (!M.kijk && nog.length && nog[0].d < 21) { M.kijk = nog[0].b.id; M.s = 0; M.leeg = 0; M.ver = null; M.keren = 0; }
  if (!M.kijk && nog.length && (M.leeg = (M.leeg || 0) + dt) > 32) { M.leeg = 0; const b = nog[0].b; M.keren = (M.keren || 0) + 1; M.ver = b.id; M.naar = { x: b.x, z: b.z }; M.dan = null; M.gestuurd = false; R.nieuws.push({ soort: 'ver', b }); } // lang niets gevonden: ze zien in de verte een boom en gaan ernaartoe
  if (M.kijk) { // onder de oude boom: even rondkijken
    const b = BOMEN.find(q => q.id === M.kijk); w.stil = loop(R.net, w, b.x + 1.8, b.z + 2.4, dt); if (!w.stil) return; if (!R.ontdekt.includes(b.id)) { R.ontdekt.push(b.id); onthul(R, b.x, b.z, 30); R.nieuws.push({ soort: 'plek', b }); }
    if ((M.s += dt) > 6) { M.kijk = null; M.naar = null; M.gestuurd = false; M.rust = 3; if (R.ontdekt.length === BOMEN.length) R.fase = 'kiezen'; } return;
  }
  if (M.naar) { w.stil = false; if (loop(R.net, w, M.naar.x, M.naar.z, dt)) { M.naar = M.dan || null; M.dan = null; M.gestuurd = false; M.rust = 4; } return; }
  w.stil = true; if ((M.rust -= dt) > 0) return; // niemand stuurt hen: ze zoeken zelf, met een omweg
  const b = nog[0].b, k = R.r() < .5 ? 1 : -1, mx = (w.x + b.x) / 2 + (b.z - w.z) * .16 * k, mz = (w.z + b.z) / 2 - (b.x - w.x) * .16 * k; if (hoogte(mx, mz) > .8 && ver(STRAND, mx, mz) < DAGMARS) { M.naar = { x: mx, z: mz }; M.dan = { x: b.x, z: b.z }; } else M.naar = { x: b.x, z: b.z };
}
// ---- de plek kiezen: pas als ze alle drie bekend zijn ----
export function plekFeiten(R, id) { zetPlek(id, R.zaad); const b = BOMEN.find(q => q.id === id), d = q => Math.round(lengte(route(R.net, b.x, b.z, q.x, q.z)) / 5) * 5; return { water: d(BRONNEN[2]), hout: d(DIEPBOS), strand: d(STRAND) }; }
export function kiesKamp(R, id) {
  const b = BOMEN.find(q => q.id === id); R.boom = id; if (zetPlek(id, R.zaad)) herzienVinden(); R.mars = null; R.kamp = { x: b.x, z: b.z }; let best = null; for (const w of R.wie) Object.assign(w, { last: null, doet: null, kant: 0, duur: 0 });
  for (let a = 0; a < 6.28; a += .26) { const x = b.x + Math.sin(a) * 5.4, z = b.z + Math.cos(a) * 5.4, q = Math.abs(hoogte(x, z) - hoogte(b.x, b.z)) + Math.hypot(x - STRAND.x, z - STRAND.z) * .01 + buren(R).reduce((s, n) => s + Math.max(0, 7.5 - ver(n, x, z)) * .3, 0); if (!best || q < best[0]) best = [q, x, z]; }
  R.vuur = { x: best[1], z: best[2] }; kiesAard(R); herzienVinden(); onthul(R, b.x, b.z, 44);
  if (PUNT.landruine) { R.extra.push({ id: 'stapel-steen', mat: 'steen', stapel: true, ...steenplek(R), rest: 0, naam: 'de losse stenen' }); R.breng ??= { op: 0, n: 0, los: 0 }; brengRecht(R); }
  for (const q of [BRONNEN[1], BRONNEN[2], STRAND]) for (const [x, z] of route(R.net, b.x, b.z, q.x, q.z)) onthul(R, x, z, 13); onthul(R, BRONNEN[1].x, BRONNEN[1].z, 18);
  for (const v of VONDSTEN.slice(0, LAND)) R.plek[v.id] = v.plek(R, R.r); R.oogst = groeiplaatsen(R); R.fase = 'plannen'; valtNacht(R); stelVoor(R);
}

// ---- regen: vaste buien per seizoen, zodat je ze ziet komen en gaan ----
const BUIEN = [[[.54, .63]], [], [], [[.58, .72], [.85, .95]], [[.06, .2], [.33, .49], [.62, .77], [.88, .97]], [[.28, .42]]];
export const regent = R => R.fase !== 'uitvoeren' ? 0 : BUIEN[R.sz].reduce((m, [a, b]) => Math.max(m, zacht(a, a + .025, R.t) * (1 - zacht(b - .03, b, R.t))), 0); // 0 = droog, 1 = een flinke bui
/* Hoog water: na een flinke bui in de Zaaitijd, de Wintertijd en de Bloeitijd staat de beek een tijdje te hoog om over te steken. Wie erover moet, wacht op de oever; niemand raakt gewond.
   In het eerste seizoen en in de zomer kan het altijd. Uit te zetten met HOOG.aan = false of ?hoogwater=0 */
export const HOOG = { aan: !(globalThis.location && new URLSearchParams(globalThis.__q ?? location.search).get('hoogwater') === '0'), na: .05 };
export const beekDicht = R => HOOG.aan && R.fase === 'uitvoeren' && R.sz > 2 && BUIEN[R.sz].some(([a, b]) => R.t > a + .03 && R.t < Math.min(.97, b + HOOG.na));
export const buiTussen = (R, a, b) => BUIEN[R.sz].some(([v, t]) => v < b && t > a); // valt er regen in dit stuk van het seizoen?
export const natWerk = R => R.sz < 3 || R.fase !== 'uitvoeren' ? 0 : BUIEN[R.sz].length ? zacht(BUIEN[R.sz][0][0] + .01, BUIEN[R.sz][0][0] + .05, R.t) : 0; // vanaf de eerste bui staat er een klein afdak naast het werk

// ---- water, eten, vuur: wat je in de wereld kan aflezen ----
export function beekPeil(R) { const t = R.fase === 'plannen' ? 0 : R.t; return [.75, .75 - .25 * t, R.stormGeweest ? .6 : .5 - .8 * Math.min(.55, t), .6 + .1 * t, .85 + .15 * t, .9 - .1 * t][R.sz] + (beekDicht(R) ? .2 : 0); }
export function kuilPeil(R) { // 0 = modder, 1 = vol tot de rand
  const p = af(R, 'kuil'); if (!p) return 0; const d = waterdiepte(p.vorm.x, p.vorm.z), laag = klem(1.02 - d * 1.55, 0, .7), diep = heeft(R, 'trap') ? .45 : 0, t = R.fase === 'plannen' ? 0 : Math.min(1, R.t), droog = klem(laag + diep, 0, .9);
  if (R.sz === 2) return R.stormGeweest ? klem(droog + .12, .2, .9) : klem(.62 + diep + (laag - .62) * Math.min(1, t * 2.4), 0, .9);
  const laagst = klem(droog, .18, .5); return [.8, .8 - .18 * t, 0, laagst, laagst + (1 - laagst) * zacht(.04, .8, t), 1 - .1 * t][R.sz]; // in de Wintertijd stijgt het grondwater: de kuil loopt van onderuit vol
}
/* Water in een ruïne (Thomas, 26-12: "oude, functionele waterput of andere voorziening"): { soort: 'put' of 'regenbak', x, z }. Een put geeft altijd water. Een regenbak loopt vol in de natte seizoenen en is leeg in de Droge tijd.
   De bewoners halen er water zodra de plek gekend is en als ze dichter ligt dan de beek. */
export function oudPeil(R, q) { if (q.soort === 'put') return .8; const t = R.fase === 'plannen' ? 0 : Math.min(1, R.t); return [.9 - .3 * t, .6 - .4 * t, R.stormGeweest ? .3 : .1, .35 + .4 * t, .75 + .25 * t, 1 - .1 * t][R.sz]; }
export const OUDNAAM = { put: 'de oude put', regenbak: 'de oude regenbak' };
const oudWeg = new WeakMap(); // de weg naar elk oud water, één keer gezocht per kamp
function oudWater(R, leeg = false) { if (!OUDWATER.length || !R.vuur) return null; let W = oudWeg.get(R); if (W?.v !== R.vuur) oudWeg.set(R, W = { v: R.vuur, beek: lengte(route(R.net, R.vuur.x, R.vuur.z, BRONNEN[2].x, BRONNEN[2].z)), l: OUDWATER.filter(q => Math.hypot(q.x - R.vuur.x, q.z - R.vuur.z) < 100).map(q => ({ ...q, d: lengte(route(R.net, R.vuur.x, R.vuur.z, q.x, q.z)) })).sort((a, b) => a.d - b.d) }); return W.l.find(q => q.d < W.beek && R.gezien(q.x, q.z) && (leeg ? oudPeil(R, q) <= .14 : oudPeil(R, q) > .14)) ?? null; }
export const oudLeeg = R => !!oudWater(R, true); // een regenbak dicht bij het kamp staat nu droog
export function waterBron(R) {
  const p = af(R, 'kuil'); if (p && kuilPeil(R) > .14) return { id: 'kuil', x: p.vorm.x + 1.7, z: p.vorm.z + .3, d: lengte(route(R.net, R.vuur.x, R.vuur.z, p.vorm.x, p.vorm.z)) };
  const o = oudWater(R); if (o) return { id: o.soort, x: o.x, z: o.z, d: o.d, naam: OUDNAAM[o.soort] };
  return { id: 'beek', x: BRONNEN[2].x, z: BRONNEN[2].z, d: lengte(route(R.net, R.vuur.x, R.vuur.z, BRONNEN[2].x, BRONNEN[2].z)) };
}
const perMens = (R, w) => VERZAMEL[w].q[R.sz] * (w === 'vissen' && R.bekend('inham') ? 1.2 : 1) * (w === 'vissen' || w === 'schelpen' ? aard(R).vis : 1) * (heeft(R, 'rek') ? R.sz < 3 ? 1.2 : 1.1 : 1);
const beste = R => verzamelNu(R).sort((a, b) => perMens(R, b) - perMens(R, a));
export function verzamelt(R, n = R.eters, wijze = R.wijze) { // wie zoekt wat: eerst wat de speler koos, en als daar geen plaats meer is het beste van de rest
  const l = [], vol = {}; for (const w of [wijze, ...beste(R)]) while (l.length < n && (vol[w] || 0) < VERZAMEL[w].vol + extraPlaats(R, w)) { vol[w] = (vol[w] || 0) + 1; l.push(w); } while (l.length < n) l.push('vissen'); return l;
}
const vroeg = (R, i) => R.fase !== 'uitvoeren' || i < (R.begin.eters ?? 6) ? 1 : ZWAARTE.laat; // wie pas tijdens het seizoen vertrekt (een klein taakje voor wie klaar is), vindt half zoveel: het verzacht een tekort, maar vervangt het plan niet
export const nogErbij = R => opbrengst(R) * (1 - R.t); // wat er dit seizoen nog bij komt
export const opbrengst = (R, n = R.eters, wijze = R.wijze) => verzamelt(R, n, wijze).reduce((q, w, i) => q + perMens(R, w) * vroeg(R, i), 0); // planken per seizoen die n mensen samen binnenbrengen
export function bij(R, wat, n) { // de voorraad onthoudt waaruit ze bestaat: dat zie je op het rek
  const v = klem(R.eten + n, 0, 6) - R.eten; R.eten += v; if (n > 0) R.mand[wat] = (R.mand[wat] || 0) + n; const som = Object.values(R.mand).reduce((q, m) => q + m, 0) || 1; for (const k in R.mand) { R.mand[k] *= R.eten / som; if (R.mand[k] < 1e-6) delete R.mand[k]; }
}
export const eet = R => mensen(R) / 12 + (R.nu > 0 ? !heeft(R, 'rek') ? .22 : .04 : 0); // planken per seizoen: wat iedereen eet en wat er bederft
export const slaapplaats = R => R.plannen.reduce((s, p) => s + bedden(p), 0);
const hutplaats = R => R.plannen.reduce((s, p) => s + (p.soort === 'hut' ? bedden(p) : 0), 0);

export const droog = R => Math.min(12, hutplaats(R) + (heeft(R, 'muur') ? 1.5 : 0) + (slaapplaats(R) - hutplaats(R)) * .5 + aantal(R, 'vast') * .5); // onder een los zeil blijft de helft droog, onder een vastgezet zeil twee van de drie, en een muurtje houdt de regen tegen die van opzij komt
const natWie = R => klem(Math.ceil((mensen(R) - 2 - droog(R)) / 4), 0, 2); // twee hutten en twee vastgezette zeilen zijn genoeg voor de winter
export const brandt = (R, sz) => BRAND.seizoen[sz % 6] * (heeft(R, 'luifel') ? .75 : 1) * (aard(R).wind && !heeft(R, 'muur') && !(R.vuur && achterMuur(R, R.vuur.x, R.vuur.z)) ? 1.15 : 1); // brandhout per seizoen: droog hout brandt langer
const hitte = R => R.sz === 2 && !R.stormGeweest && R.fase === 'uitvoeren' && !heeft(R, 'schaduw') && !schaduwrijk(R) ? .75 : 1; // zonder schaduw werkt iedereen trager. Hangt de helft van de slaapzeilen bij een boom, dan is er schaduw genoeg

// ---- handen: elke nood kost er, elke goede zet geeft er terug ----
export function handen(R) {
  const posten = [], w = waterBron(R); R.bron = w; if (R.tocht?.helpt !== 2 && !R.meehelp) posten.push({ rol: 'verken', n: 2, tekst: 'op verkenning' }); if (R.eters) posten.push({ rol: 'eten', n: R.eters, tekst: VERZAMEL[R.wijze].bezig });
  const wat = klem(waterDragers(w.d) + (w.id === 'beek' ? waterAard(R) : 0) - ((w.id === 'kuil' ? heeft(R, 'trap') : w.id === 'beek' && heeft(R, 'oever')) ? 1 : 0), 0, w.id === 'beek' && waterAard(R) > 0 ? 3 : 2); if (wat) posten.push({ rol: 'water', n: wat, tekst: 'water halen' });
  if (!heeft(R, 'weide') || !R.geitenThuis) posten.push({ rol: 'geit', n: 1, tekst: R.geitenThuis ? 'geiten vasthouden' : 'geiten zoeken' });
  const nat = R.sz === 4 || R.sz === 5 ? natWie(R) : 0; if (nat) posten.push({ rol: 'nat', n: nat, tekst: 'natte kleren drogen' });
  if (R.hout <= 0 && (R.moed < 1 || R.fase !== 'plannen')) posten.push({ rol: 'sprokkel', n: 1, tekst: 'brandhout zoeken' }); posten.push(...last(R)); // zeilen die omwaaien en water onder een zeil of een hut: elementen.js
  for (const k in R.haal) if (R.haal[k]) posten.push({ rol: 'haal', haal: k, n: R.haal[k], tekst: `${HOUT[k].naam.toLowerCase()} halen` });
  const vast = posten.reduce((s, p) => s + p.n, 0); const totaal = mensen(R) - R.welzijn.ziek.length; return { vrij: Math.max(2, totaal - vast), posten, totaal, ziek: R.welzijn.ziek.length, nat, water: w.d }; // wie ziek is, werkt niet
}
// De twaalf mensen in drie groepen: 6 werkers bouwen en halen balken, 4 verzamelaars zorgen voor eten, brandhout, water en geiten, 2 verkenners trekken eropuit of helpen mee.
export const GROEP = { werkers: 6, verzamelaars: 4, verkenners: 2 };
export function groepNu(R) { const weg = 12 - R.handen.totaal, w = Math.max(1, R.groep.werkers - weg); return { werkers: w, verzamelaars: Math.max(1, R.groep.verzamelaars - Math.max(0, weg - R.groep.werkers + w)), verkenners: R.groep.verkenners }; } // zieken en vertrekkers gaan eerst van de werkers af
export function groepen(R) { // per groep hoeveel er zijn en hoeveel er nog niets te doen hebben. Is er meer te verzamelen dan de verzamelaars aankunnen, dan springen er werkers bij
  const G = groepNu(R), n = R.handen.posten.filter(p => p.rol !== 'verken' && p.haal !== 'balk' && p.haal !== 'knot' && p.haal !== 'twijg').reduce((q, p) => q + p.n, 0), vrij = Math.max(0, ploegVrij(R)), v = Math.min(vrij, Math.max(0, G.verzamelaars - n)), w = Math.min(G.werkers, vrij - v);
  return { werkers: { n: G.werkers, vrij: w }, verzamelaars: { n: G.verzamelaars, vrij: v, extra: Math.max(0, n - G.verzamelaars) }, verkenners: { n: G.verkenners, vrij: R.meehelp ? Math.min(G.verkenners, vrij - v - w) : 0, doet: R.meehelp ? 'helpen' : R.buiten || R.tochtPlan || R.tochtDoel || R.fase !== 'plannen' ? 'verkennen' : null, doel: R.tochtDoel } };
}
export function verschuif(R, van, naar) { // één mens van de werkers naar de verzamelaars, of terug. Blijft zo in de volgende seizoenen
  if (R.fase !== 'plannen' || van === naar || ![van, naar].every(g => g === 'werkers' || g === 'verzamelaars') || R.groep[van] <= 2) return false; R.groep = { ...R.groep, [van]: R.groep[van] - 1, [naar]: R.groep[naar] + 1 }; return true;
}
// Eerst de ontbrekende grondstof, dan bouwen (Thomas 24-12): de verkenners gaan er recht naartoe. Ligt er al een plan op te wachten en vinden ze het vroeg genoeg, dan beginnen wie vrij zijn meteen (wachtVoorbij).
const doelVan = wat => vindplaats(BRONNEN.find(b => b.mat === wat)?.id ?? wat);
export const dorpMist = R => VINDEN.filter(v => v.dorp && !R.bekend(v.id)); // plaatsen voor een dorp die we nog niet kennen
/* alles wat dit seizoen kan, is klaar: de speler mag de avond laten komen */
export const rustig = R => R.fase === 'uitvoeren' && R.t > .4 && R.t < .93 && !R.wacht && !R.zoek && !(R.sz === 2 && !R.stormGeweest) && open(R).every(p => p.later || p.ploeg === 0);
export const zoektNaar = (R, wat) => { const v = doelVan(wat), d = R.fase === 'plannen' || !R.tocht ? !R.meehelp && !R.tochtPlan && R.tochtDoel : R.tocht?.helpt !== 2 && R.tocht?.doel; return !!d && Math.hypot(d.x - v.x, d.z - v.z) < 3; };
export function zetEerst(R, id) { if (R.fase !== 'plannen') return false; const e = nodigNu(R).find(q => q.id === id)?.eerst; if (!e) return false; if (R.meehelp) zetMeehelp(R, false); const v = doelVan(e.wat); R.tochtPlan = null; R.tochtDoel = { x: v.x, z: v.z }; return true; }
const OPTIJD = .5; // later in het seizoen beginnen ze er niet meer aan: dan raakt het niet af
function wachtVoorbij(R, mat) { if (R.fase !== 'uitvoeren') return; for (const p of R.plannen) { if (p.wachtOp !== mat || p.klaar != null || p.vernield) continue; p.wachtOp = null; const vrij = ploegVrij(R); if (R.t > OPTIJD || vrij < 1) continue; p.later = false; p.ploeg = Math.min(nodig(R, p), vrij); p.belofte = R.nu; voorrang(R, p.id); verdeel(R); } }
export function zetMeehelp(R, aan) { if (R.fase !== 'plannen' || aan && R.buiten) return; R.meehelp = !!aan; verdeel(R); } // de verkenners blijven een seizoen in het kamp
export function stelVoor(R) { // het voorstel van de verzamelaars voor dit seizoen: eerst genoeg eten, dan brandhout. De speler mag het veranderen
  R.wijze = beste(R)[0]; R.eters = 0; R.haal.brand = 0; verdeel(R); const vast = R.handen.posten.filter(p => p.rol !== 'verken').reduce((q, p) => q + p.n, 0), over = Math.max(R.eten < 1.2 ? 3 : 1, groepNu(R).verzamelaars - vast + (R.eten < 1.2 ? 1 : 0)), na = R.hout - brandt(R, R.sz) - (R.sz < 5 ? brandt(R, R.sz + 1) * .5 : 0);
  const hout = na < 0 && over > 1 ? 1 : 0; for (R.eters = 1; R.eters < over - hout && R.eten + opbrengst(R) < 3.2; R.eters++); R.haal.brand = hout || (na < 1 && R.eters < over ? 1 : 0); verdeel(R); regelBrand(R);
}
/* Wie wat doet. Mannen en vrouwen doen hetzelfde werk (Thomas 26-12: "m/v gemengd bij taken, geen clichés"): elke rol heeft twee lijsten, die elk seizoen wisselen. Binnen een seizoen houdt iemand zijn werk. Wie het doet, verandert niets aan wat het opbrengt */
const VOORKEUR = { verken: [[11, 10], [11, 10]], eten: [[0, 7, 9, 2, 1, 6], [1, 6, 2, 9, 0, 7]], geit: [[4], [4]], water: [[8, 9, 6], [9, 8, 5]], nat: [[6, 5, 7, 8, 4], [7, 6, 5, 8, 3]], sprokkel: [[5, 8, 6], [8, 5, 7]], haal: [[7, 8, 6, 5, 4], [8, 7, 6, 5, 3]] };
const herder = R => R.wie.find(w => w.rol === 'geit') || R.wie[3]; // wie nu op de geiten let: de moeder houdt ze vast bij de aankomst, de vader zoekt ze na de storm
export function verdeel(R) {
  const h = R.handen = handen(R), rol = R.wie.map((w, i) => isWeg(R, w) ? 'weg' : isZiek(R, i) ? 'ziek' : 'bouw'), haal = [], el = []; let vast = h.totaal - h.vrij;
  for (const p of h.posten) for (let i = 0; i < p.n && vast > 0; i++, vast--) { const vast_ = i ? null : neemtOver(R, p.rol === 'haal' ? p.haal : p.rol)?.wie; /* wie de klus overnam, doet ze ook echt zelf */ let k = [...vast_ == null ? [] : [vast_], ...((p.rol === 'geit' && R.nu ? [3] : VOORKEUR[p.rol]?.[R.nu % 2]) || [])].find(q => rol[q] === 'bouw'); if (k == null) k = rol.lastIndexOf('bouw'); if (k < 0) break; rol[k] = p.rol; haal[k] = p.haal; el[k] = p.el; }
  if (R.fase === 'plannen') { let te = -ploegVrij(R); for (const p of open(R).reverse()) while (te > 0 && p.ploeg > 0) { p.ploeg--; te--; } }
  R.wie.forEach((w, i) => { if (w.rol !== rol[i] || w.haal !== haal[i] || w.el !== el[i]) { laatVallen(R, w); w.rol = rol[i]; w.haal = haal[i]; w.el = el[i]; /* wat er scheelt: 'wind' of 'nat' */ w.kant = 0; w.duur = 0; } });
}
function laatVallen(R, w) { const T = w.taak; if (T) { if (T.wat === 'haal') { if (w.last) T.p.voorraad[w.last.mat] = (T.p.voorraad[w.last.mat] || 0) + w.last.n; else if (T.bron.stapel) T.bron.rest += T.n; T.p.onderweg[T.mat] -= T.n; } else { T.p.wacht.delete(T.i); const m = T.p.delen[T.i].mat; if (m) T.p.voorraad[m] = (T.p.voorraad[m] || 0) + 1; } } takTerug(R, w); w.taak = null; w.klein = null; w.last = null; w.doet = null; w.draagt = false; }

// ---- plannen ----
export function bronnen(R, mat) {
  if (mat === 'zeil') return [{ mat, x: R.kamp.x + 1.6, z: R.kamp.z - 1.4, naam: 'het schip' }];
  if (mat === 'stam') return R.omgevallen ? [{ mat, x: R.valboom.x + Math.sin(R.val) * 1.2, z: R.valboom.z + Math.cos(R.val) * 1.2, naam: 'de omgevallen boom' }] : [];
  if (mat === 'gras') return [grasplek(R)];
  if (HOUT[mat]) return [...(mat === 'balk' ? [] : [{ ...houtbron(R, mat), mat }]), ...R.extra.filter(b => b.mat === mat && b.rest > 0)];
  if (mat === 'tak') return [{ ...raaptak(R), mat, naam: 'onder de bomen' }, ...R.extra.filter(b => b.mat === mat && b.rest > 0)]; // liggen er nog geen takken, dan rapen ze dood hout onder de dichtste bomen: aan een takkenril kan je dus altijd beginnen
  return [...BRONNEN.filter(b => b.mat === mat && R.bekend(b.id)), ...(mat === 'steen' && !R.bekend('steen') ? [{ mat, x: STRAND.x - 16, z: STRAND.z, naam: 'het strand' }] : []), ...R.extra.filter(b => b.mat === mat && b.rest > 0)];
}
export function dichtsteBron(R, mat, x, z, ver) { let b = null; for (const q of bronnen(R, mat)) { if (ver && q.stapel) continue; const d = lengte(route(R.net, x, z, q.x, q.z)); if (!b || d < b.d) b = { ...q, d, echt: q }; } return b; }
export function raming(R, p) { // in handen voor één seizoen
  let s = 0; const per = {}, mist = []; p.delen.forEach((d, i) => { if (p.gezet[i]) return; s += ZETTIJD(p) + .8; if (d.mat) per[d.mat] = (per[d.mat] || 0) + 1; }); const br = [];
  for (const m in per) { const n = Math.max(0, per[m] - (p.voorraad[m] || 0)), b = dichtsteBron(R, m, ...p.werf); if (!b) { mist.push(m); continue; } br.push(b); const rit = (b, n) => Math.ceil(n / lading(p, m)) * (2 * b.d / (snelheid(R.net, celVan(b.x, b.z), .1, true, R.sz === 4) * .95) + 3); if (b.stapel && b.rest < n) { const v = dichtsteBron(R, m, ...p.werf, true); s += rit(b, b.rest) + (v ? rit(v, n - b.rest) : 0); } else s += rit(b, n); }
  return { handen: s / (SEIZOEN * RENDEMENT), bronnen: br, mist };
}
/* Een ruïne geeft één keer losse stenen (Thomas, 26-12-2026: "Ruïne mag stenen opleveren, maar blijft wel bestaan"), een halve muur. Aan de muren van de ruïne komt niemand.
   Niets verschijnt vanzelf: terwijl de verkenners weg zijn, rapen twee mensen de stenen en laden ze op de ezel. Is het kamp gekozen, dan stappen ze ermee mee en leggen ze daar op een hoop.
   Overal evenveel, zodat de landingsplaatsen even sterk blijven; ligt er bij de ruïne geen puin, dan rapen ze op het strand. PUNT.landruine = { kant, puin, x, z }. R.ruine = welk deel van het puin per kant weg is (0..1): het beeld leest dat.
   R.breng: op = opgeraapt, n = op de ezel geladen, los = bij het kamp neergelegd. Weg zodra alles er ligt. */
const RUINESTEEN = 14, BRENGERS = [4, 5], RAAP = 2, brengt = (R, i) => !!R.breng && BRENGERS.includes(i);
const raapplek = () => { const L = PUNT.landruine; return L?.puin ? { x: L.x, z: L.z } : landing(6.5, .8); };
const ezelplek = () => { const p = raapplek(), d = Math.max(1, ver(p, STRAND.x, STRAND.z)); return { x: p.x + (STRAND.x - p.x) / d * 3.4, z: p.z + (STRAND.z - p.z) / d * 3.4 }; };
const ruinePuin = R => { const L = PUNT.landruine; if (L?.puin) (R.ruine ??= {})[L.kant] = Math.min(1, R.breng.op / RUINESTEEN); };
function brengRecht(R) { R.breng.n = R.breng.op; } // wat iemand in de hand had, ligt op de ezel
function brengt1(R, i, dt) { // één van de twee; geeft false als er voor hem niets te doen is
  const B = R.breng, w = R.wie[i], e = R.ezel, voor = i === BRENGERS[0], K = R.boom && R.extra.find(q => q.id === 'stapel-steen'); w.zit = false; w.stil = false;
  if (B.n < RUINESTEEN) {
    if (voor && (B.kijk = (B.kijk || 0) - dt) < 0) { B.kijk = 1; onthul(R, w.x, w.z, 24); } // waar ze stappen, trekt de nevel weg: zo zie je hen rapen
    if (!w.kant && B.op >= RUINESTEEN || w.kant && !B.er) { w.doet = null; const q = ezelplek(); w.stil = loop(R.net, w, q.x + (voor ? 1.2 : -1.2), q.z + .8, dt, false, .9); return true; }
    const k = w.kant; pendel(R, w, raapplek(), ezelplek(), dt, 4, 2, 'steen', 'bukken', .9); if (!k && w.kant) { B.op += RAAP; ruinePuin(R); } if (k && !w.kant) B.n = Math.min(RUINESTEEN, B.n + RAAP); return true;
  }
  if (!K) return false;
  w.kant = 0; w.last = null; if (!e.stil || !B.er) { const v = voor ? 1.5 : -2.2, z = voor ? .9 : .4, s = Math.sin(e.hoek), c = Math.cos(e.hoek), x = e.x + s * v + c * z, q = e.z + c * v - s * z; w.doet = null; w.stil = ver(w, x, q) < 6 ? recht(R, w, x, q, dt * 1.1) : loop(R.net, w, x, q, dt, false, 1.25); return true; }
  w.stil = recht(R, w, K.x + (voor ? .3 : -.9), K.z + (voor ? 1.2 : .8), dt); w.doet = w.stil ? 'laden' : null; if (w.stil && voor) { w.hoek = Math.atan2(K.x - w.x, K.z - w.z); if ((B.s = (B.s || 0) + dt) > 1.2) { B.s = 0; B.los += RAAP; K.rest += RAAP; if (B.los >= RUINESTEEN) brengAf(R); } } return true;
}
function brengEzel(R, dt) {
  const B = R.breng, e = R.ezel, K = R.boom && R.extra.find(q => q.id === 'stapel-steen'), vol = B.n >= RUINESTEEN; e.sleept = false; e.last = B.n > 0 ? { mat: 'steen' } : null;
  const q = !vol ? ezelplek() : K ? { x: K.x + 1.7, z: K.z + .4 } : landing(-8, 2.5), w = R.wie[BRENGERS[0]]; if (vol && K && ver(w, e.x, e.z) > 9) { e.stil = true; B.er = false; return; } // hij stapt niet alleen weg
  e.stil = loop(R.net, e, q.x, q.z, dt, false, vol ? .8 : .9); B.er = e.stil;
}
/* alles ligt er: ook als een seizoen eindigt of als de speler de tocht overslaat */
export function brengAf(R) {
  const B = R.breng, K = R.extra.find(q => q.id === 'stapel-steen'); if (!B || !K) return; K.rest += RUINESTEEN - B.los; B.op = RUINESTEEN; ruinePuin(R); R.breng = null; R.ezel.last = null;
  for (const i of BRENGERS) Object.assign(R.wie[i], { last: null, doet: null, kant: 0, duur: 0 }); const l = ezelLeider(R); if (l?.kant) { lever(R, l.haal); l.kant = 0; l.last = null; }
  R.nieuws.push({ soort: PUNT.landruine?.puin === false ? 'strandsteen' : 'ruine' });
}
/* de stenen liggen aan de rand van het kamp, liefst waar toch geen slaapzeil kan staan: een vlakke, beschutte plek is te kostbaar */
function steenplek(R) {
  const K = R.kamp; let best = null;
  for (let d = 9; d < 22; d += 1.5) for (let i = 0; i < 24; i++) {
    const a = i * .262, x = K.x + Math.sin(a) * d, z = K.z + Math.cos(a) * d; if (hoogte(x, z) < .8 || inBeek(x, z) || helling(x, z).s > .3 || R.vol?.(x, z, 1.4) || ver(R.vuur, x, z) < 5 || BRONNEN.some(q => ver(q, x, z) < 6)) continue; // niet in de drinkplaats
    const punt = lengte(route(R.net, K.x, K.z, x, z)) + (plekFout('afdak', { x, z, hoek: 0 }, R, true) ? 0 : 12); if (!best || punt < best.punt) best = { punt, x, z };
  }
  return { x: +(best?.x ?? K.x + 9).toFixed(1), z: +(best?.z ?? K.z).toFixed(1) };
}
const grasplek = R => R.extra.find(b => b.id === 'gras') || (() => { // een open stuk gras, niet te ver van de weide; nooit op een pad, in het kamp of tegen een bouwwerk
  const w = R.plannen.find(p => p.soort === 'weide')?.vorm || R.kamp, V = R.vuur || R.kamp, lopen = [...BRONNEN, STRAND].flatMap(b => route(R.net, V.x, V.z, b.x, b.z)); let p = null;
  for (const ruim of [7, 4.5, 2.5, 0]) for (let d = 14; d < 40 && !p; d += 2) for (let a = .3; a < 6.5 && !p; a += .4) { const x = w.x + Math.sin(a) * d, z = w.z + Math.cos(a) * d; if (ver(R.kamp, x, z) < 12 + ruim || ver(V, x, z) < 12 + ruim || lopen.some(q => Math.hypot(q[0] - x, q[1] - z) < ruim) || R.plannen.some(q => !q.vernield && q.vorm && Math.hypot(midden(q)[0] - x, midden(q)[1] - z) < ruim + 2)) continue; let sleet = 0; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) sleet = Math.max(sleet, R.net.slijt[celVan(x + i * 2, z + j * 2)]); if (ruim && sleet > .3) continue; if (!plekFout('hut', { x, z, hoek: 0 }, R, true) && PLANTEN.every(q => ver(q, x, z) > 3.5)) p = { x, z }; }
  p ||= { x: w.x + 14, z: w.z }; const g = { id: 'gras', mat: 'gras', x: +p.x.toFixed(1), z: +p.z.toFixed(1), rest: 60, naam: 'het lange gras' }; R.extra.push(g); return g; })();
// ---- hout: vier soorten, elk voor iets anders. De speler zegt hoeveel mensen het halen; de ezel gaat mee met de zwaarste last ----
export const HOUT = {
  brand: { naam: 'Brandhout', hak: 4, voor: 'Voor het vuur.' }, twijg: { naam: 'Twijgen', hak: 4, stapel: 'de twijgen', voor: 'Om te vlechten: de omheining en de muren van een hut.' },
  knot: { naam: 'Dunne palen', hak: 4, stapel: 'de dunne palen', voor: 'Voor zeilen, rekken en de waterkuil.' }, balk: { naam: 'Balken', hak: 7, stapel: 'de balken', voor: 'Voor hutten. Ze zijn zwaar en komen van diep in het bos.' },
};
const DIEP = () => ({ ...DIEPBOS, naam: 'diep in het bos' });
export function houtbron(R, k) {
  if (k === 'brand' && R.omgevallen && !af(R, 'klieven')) return { x: R.valboom.x + Math.sin(R.val) * 2, z: R.valboom.z + Math.cos(R.val) * 2, naam: 'de omgevallen boom' };
  if (k === 'balk') return DIEP(); if (k !== 'twijg') return BRONNEN[1]; if (R.twijgplek?.boom === R.boom) return R.twijgplek;
  let b = null; for (const { x, z } of OEVER) { const d = lengte(route(R.net, R.kamp.x, R.kamp.z, x, z)); if (hoogte(x, z) > .6 && (!b || d < b.d)) b = { x, z, d }; } return R.twijgplek = { ...b, naam: 'de wilgen aan de beek', boom: R.boom };
}
export const stapelVan = (R, k) => R.extra.find(b => b.id === 'stapel-' + k) || (() => { // een vrije plek bij het kamp, aan de kant van het bos, naast de andere stapels
  const K = R.kamp, a0 = Math.atan2(BRONNEN[1].x - K.x, BRONNEN[1].z - K.z); let p = null; for (let d = 9; d < 30 && !p; d += 1.5) for (let i = 0; i < 24 && !p; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .26, v = { x: K.x + Math.sin(a) * d, z: K.z + Math.cos(a) * d, hoek: 0 }; if (!plekFout('hut', v, R, true)) p = v; }
  p ||= { x: K.x + Math.sin(a0) * 10, z: K.z + Math.cos(a0) * 10 }; const h = { id: 'stapel-' + k, mat: k, stapel: true, x: +p.x.toFixed(1), z: +p.z.toFixed(1), rest: 0, naam: HOUT[k].stapel || 'het brandhout' }; R.extra.push(h); return h; })();
export const ligt = (R, k) => R.extra.find(b => b.id === 'stapel-' + k)?.rest || 0;
export function houtNodig(R) { const n = { twijg: 0, knot: 0, balk: 0 }; for (const p of open(R)) { const v = { ...p.voorraad }; p.delen.forEach((d, i) => { if (!p.gezet[i] && d.mat in n) { if (v[d.mat] > 0) v[d.mat]--; else n[d.mat]++; } }); } return n; } // wat de gekozen plannen nog vragen
export const ezelLeider = R => R.zoek || R.breng ? null : ['balk', 'brand', 'knot', 'twijg'].map(k => R.wie.find(w => w.rol === 'haal' && w.haal === k)).find(Boolean) || null;
const duur = (R, P, last, ezel) => P.reduce((s, q, i) => { if (!i) return 0; const o = P[i - 1], d = Math.hypot(q[0] - o[0], q[1] - o[1]) || .1, op = (hoogte(...q) - hoogte(...o)) / d; return s + d / (snelheid(R.net, celVan(...o), Math.abs(op), last, R.sz === 4) * (!ezel ? .9 : !last ? .8 : .62 * (op > 0 ? 1 - klem(op * 1.6, 0, .45) : 1 - klem(-op, 0, .3)))); }, 0); // seconden om een weg af te leggen, met de helling mee
export function houtSchatting(R, k, n) { // wat n mensen in één seizoen ongeveer brengen; de eerste neemt de ezel mee als er niets zwaarders te halen is
  const B = houtbron(R, k), H = k === 'brand' ? R.vuur : R.extra.find(b => b.id === 'stapel-' + k) || R.vuur, heen = route(R.net, H.x, H.z, B.x, B.z), terug = route(R.net, B.x, B.z, H.x, H.z), eerste = ['balk', 'brand', 'knot', 'twijg'].find(q => R.haal[q]), ezel = n > 0 && (eerste === k || !eerste);
  const rit = (e, stil) => Math.floor(SEIZOEN * (R.sz === 2 ? .55 : .97) / (duur(R, heen, false, e) + duur(R, terug, true, e) + stil) + .45), m = rit(false, HOUT[k].hak + 2), e = rit(true, HOUT[k].hak + 6), // hele ritten: wie 's avonds geladen onderweg is, komt nog thuis
    L = k === 'brand' ? [BRAND.mens, BRAND.ezel] : [LADING[k], EZELLAST[k]]; return (n - (ezel ? 1 : 0)) * m * L[0] + (ezel ? e * L[1] : 0);
}
export function zetHaal(R, k, d) { if (d > 0 && ploegVrij(R) < 1 || R.haal[k] + d < 0) return false; const w = open(R).filter(p => wachtOpBalken(R, p)); R.haal[k] += d; verdeel(R); if (k === 'balk') { for (const p of [...w, ...open(R).filter(p => wachtOpBalken(R, p))]) p.ploeg = null; ploegen(R); } return true; }
const lever = (R, k, ezel) => { if (k === 'brand') R.hout = Math.min(6, R.hout + (ezel ? BRAND.ezel : BRAND.mens)); else stapelVan(R, k).rest += ezel ? EZELLAST[k] : LADING[k]; };
function haalHout(R, w, dt) {
  if (ezelLeider(R) === w) return metEzel(R, w, dt); const k = w.haal, B = houtbron(R, k), vol = w.kant; pendel(R, w, B, stapelVan(R, k), dt, HOUT[k].hak, 2, k, 'hakken');
  if (vol && !w.kant) lever(R, k); else if (!vol && w.kant && (k === 'balk' || k === 'knot' && ++R.gehaald % 4 === 0)) kap(R, B);
}
// Wie werkt waar: elk plan heeft een ploeg. Wie nergens bij hoort, helpt waar er nog werk ligt.
// De belofte: wat bij Begin genoeg mensen en materiaal heeft, is op het einde van dat seizoen af. De rest begint niet en wacht op een volgend seizoen, dus er staat nooit iets half.
const meest = p => p.delen.length > 40 ? 6 : 4;
export const nodig = (R, p) => Math.max(1, Math.ceil(raming(R, p).handen - ZWAARTE.speling)); // altijd naar boven: het getal op de kaart moet kloppen
export const vraagtBalk = p => Math.max(0, p.delen.reduce((q, d, i) => q + (d.mat === 'balk' && !p.gezet[i] && !p.wacht?.has(i)), 0) - (p.voorraad.balk || 0) - (p.onderweg?.balk || 0)); // wat onderweg is of net geplaatst wordt, telt mee
const opRij = (R, l) => R.eerst == null ? l : [...l].sort((a, b) => (b.id === R.eerst) - (a.id === R.eerst)); // het plan met de vlag 'Eerst dit' gaat bij Begin voor, dus ook in de raming
const tekort = (R, p) => { // hoeveel mensen, welk materiaal (nog niet gevonden) en hoeveel balken er ontbreken
  const n = p.ploeg || 0, mist = raming(R, p).mist.filter(m => m !== 'balk'), vol = p.gewas ? 1 : nodig(R, p); let balk = vraagtBalk(p); // een veld is af met één mens: ze zaaien zoveel ze kunnen
  if (balk) { let er = ligt(R, 'balk') + Math.floor(houtSchatting(R, 'balk', R.haal.balk) * .8); for (const q of opRij(R, R.plannen)) { if (q === p) break; if (q.klaar == null && !q.vernield && !q.later && q.ploeg) er -= vraagtBalk(q); } balk = Math.max(0, balk - Math.max(0, er)); }
  const mensen = Math.max(0, vol - n); return { mensen, mist, balk, goed: !mensen && !mist.length && !balk, klein: n > 0 && !mist.length && mensen <= 1 && balk <= 4 };
};
// Goodwill (R.moed, 0 tot 3): bij een klein tekort werken de bewoners langer door, één keer per goodwill. Een seizoen zonder extra werk geeft er terug, behalve als niemand eten haalde en de voorraad klein is.
export function belofte(R, p) { // { ok, extra, nee, mensen, mist, balk }: ok = af op het einde van dit seizoen; extra = enkel als ze langer doorwerken; nee = dat zouden ze kunnen, maar ze willen niet meer
  const t = tekort(R, p); if (t.goed || !t.klein) return { ...t, ok: t.goed, extra: false, nee: false };
  let over = R.moed; for (const q of opRij(R, open(R))) { if (q === p) break; if (q.later || !q.ploeg) continue; const u = tekort(R, q); if (!u.goed && u.klein) over--; } return { ...t, ok: over > 0, extra: over > 0, nee: over <= 0 };
}
export function zelfBezig(R) { // wie bij Begin nog vrij is, begint zelf aan het eerste werk dat nog mensen zoekt: [[plan, erbij]]
  let v = ploegVrij(R) - open(R).reduce((s, p) => { const m = !p.later && raming(R, p).mist[0]; return s + (m && zoektNaar(R, m) ? nodig(R, p) : 0); }, 0); /* wie straks bouwt wat op riet wacht, begint niet aan iets anders */ const l = []; for (const p of open(R)) { if (p.later || v < 1) continue; const t = tekort(R, p); if (t.mensen && t.mensen <= v && !t.mist.length && !t.balk) { l.push([p, t.mensen]); v -= t.mensen; } } return l;
}
export const komtVanzelf = (R, p) => R.fase === 'plannen' && zelfBezig(R).some(q => q[0] === p); // de speler gaf dit geen mensen, maar wie vrij is begint er zelf aan
function zelfHelpen(R) { // kleine dingen die iedereen ziet liggen, doen ze zelf als er iemand vrij is
  if (ploegVrij(R) > 0 && doelen(R, 'herstel').length) { const u = plan(R, 'herstel'); if (u.plan) voorrang(R, u.plan.id); }
  if (ploegVrij(R) > 0 && R.nu > 0 && !R.haal.balk && open(R).some(p => tekort(R, p).balk > 0)) { R.haal.balk = 1; verdeel(R); R.nieuws.push({ soort: 'zelfbalk' }); }
}
function belooft(R) {
  R.savonds = 0; // bij Begin: wat kan, start; wat niet kan, blijft liggen
  const w = R.plannen.find(p => p.soort === 'weide' && p.klaar == null); if (w) { voorrang(R, w.id); for (let q; tekort(R, w).mensen && (ploegVrij(R) > 0 || (q = open(R).filter(p => p !== w && p.ploeg > 0).sort((a, b) => b.ploeg - a.ploeg)[0])); w.ploeg = (w.ploeg || 0) + 1) if (ploegVrij(R) < 1) q.ploeg--; } // zonder weide begint er niets
  zelfHelpen(R); { const z = zelfBezig(R); for (const [p, n] of z) p.ploeg = (p.ploeg || 0) + n; if (z.length) R.nieuws.push({ soort: 'zelfwerk', wat: z.map(q => q[0].soort) }); }
  R.moe = 0; const l = open(R).map(p => [p, belofte(R, p)]); for (const [p, b] of l) if (b.ok) { p.belofte = R.nu; if (b.extra) R.moe++; } else { p.belofte = null; p.later = true; p.tekort = { nu: R.nu, mensen: b.mensen, balk: b.balk }; /* waarom het niet begon: het verslag zegt het */ p.ploeg = 0; p.wachtOp = b.mist[0] ?? null; }
  if (R.hout <= 0 && !R.haal.brand && R.moed > R.moe) { R.moe++; R.hout = brandt(R, R.sz) + .05; R.nieuws.push({ soort: 'zelfhout' }); } // vergeten: ze halen het 's avonds zelf, en zeggen het
  if (!R.eters && R.eten < 1 && ploegVrij(R) > 0 && R.moed > R.moe) { R.moe++; R.eters = 1; R.nieuws.push({ soort: 'zelfeten' }); }
  if (R.eters && R.moed > R.moe && R.eten + opbrengst(R) - eet(R) < 1) { R.moe++; R.savonds = ZWAARTE.avondeten; R.nieuws.push({ soort: 'zelfmee' }); } // te weinig eten op komst: iedereen zoekt 's avonds mee
  R.moed -= R.moe; if (R.moe) R.nieuws.push({ soort: 'extra', moed: R.moed });
}
const beloofd = (R, p) => p.belofte === R.nu && p.klaar == null && !p.vernield && !p.later;
function afwerken(R, dt) { // loopt een ploeg achter door regen, storm of honger, dan springt iedereen op het einde van het seizoen bij
  if (R.t < .8) return; for (const p of R.plannen) { if (!beloofd(R, p)) continue; const rest = p.gezet.reduce((q, g) => q + !g, 0), tijd = Math.max(.1, (.975 - R.t) * SEIZOEN); if ((p.meet = (p.meet || 0) - dt) < 0) { p.meet = 2; p.achter = raming(R, p).handen * SEIZOEN * RENDEMENT / Math.max(1, p.ploeg || 1) > tijd; } if (!p.achter || (p.bij = (p.bij || 0) + dt) < tijd / rest) continue; p.bij = 0; helpDeel(R, p); }
}
function helpDeel(R, p) { let b = -1; p.delen.forEach((d, i) => { if (!p.gezet[i] && !p.wacht.has(i) && (b < 0 || d.laag < p.delen[b].laag)) b = i; }); if (b < 0) return; const m = p.delen[b].mat; if (m && p.voorraad[m] > 0) p.voorraad[m]--; else if (m === 'balk' && ligt(R, m)) stapelVan(R, m).rest--; naDeel(R, p, b); }
export const ploegVrij = R => R.handen.vrij - open(R).reduce((s, p) => s + (p.ploeg || 0), 0);
/* Vraagt een bouwwerk balken en haalt nog niemand die, dan gaat er eerst één mens balken halen. Zo loopt niemand vast op een hut zonder balken */
const balkMist = (R, p) => vraagtBalk(p) - ligt(R, 'balk') + open(R).reduce((s, q) => s + (q !== p && q.ploeg && !q.later ? vraagtBalk(q) : 0), 0);
export const balkErbij = (R, p) => R.fase === 'plannen' && !R.haal.balk && vraagtBalk(p) > 0 && balkMist(R, p) > 0 && ploegVrij(R) > 1 && houtSchatting(R, 'balk', 1) * .8 >= balkMist(R, p);
export function zetPloeg(R, p, d) { if (p.soort === 'geul' && (d > 0 ? !p.ploeg && gratis(R, p) : p.ploeg === -d)) { p.ploeg = d > 0 ? 1 : 0; verdeel(R); return true; }
  if (d > 0 && !p.ploeg && balkErbij(R, p)) { R.haal.balk = 1; R.balkZelf = true; verdeel(R); d = Math.min(d, ploegVrij(R)); } else if (d < 0 && R.balkZelf && (p.ploeg || 0) + d <= 0 && vraagtBalk(p) > 0) { R.haal.balk = 0; R.balkZelf = false; verdeel(R); }
  const n = (p.ploeg || 0) + d; if (n < 0 || n > Math.max(p.ploeg || 0, nodig(R, p)) || (d > 0 && ploegVrij(R) < d)) return false; p.ploeg = n; return true; }
export const wachtOpBalken = (R, p) => !R.haal.balk && !ligt(R, 'balk') && !p.voorraad.balk && vraagtBalk(p) > 0; // zonder balken heeft een ploeg hier niets te doen
export function maakVrij(R) { const p = open(R).filter(p => p.ploeg > 0).sort((a, b) => b.ploeg - a.ploeg)[0]; if (p) p.ploeg--; return p; } // iemand weghalen bij de grootste ploeg
const gratis = (R, p) => p.soort === 'geul' && R.handen.posten.some(q => q.el === 'nat') ? 1 : 0; // wie anders water schept, graaft de geul: dat kost niemand extra
function ploegen(R, opnieuw) { const l = open(R); if (opnieuw) for (const p of l) p.ploeg = null; for (const p of l) if (p.ploeg == null) { const n = p.gewas ? 1 : nodig(R, p); p.ploeg = wachtOpBalken(R, p) || ploegVrij(R) < n - gratis(R, p) ? 0 : n; if (p.ploeg && gratis(R, p)) verdeel(R); } } // een halve ploeg heeft geen zin: dan krijgt het volgende plan die mensen
export function maakPlan(R, soort, vorm, gewas) { // zonder vastleggen: voor de voorvertoning
  const p = { id: R.volgnr, soort, vorm: vorm || { x: 0, z: 0, hoek: 0 }, voorraad: {}, onderweg: {}, klaar: null, begonnen: null, wacht: new Set() }; if (gewas) p.gewas = gewas;
  if (SOORTEN[soort].op && soort !== 'herstel') { const q = R.plannen.find(o => o.id === vorm?.op) || doelen(R, soort)[0]; if (q) { p.op = q.id; p.kant = kantVan(R, q, soort); } }
  if (R.klaargezet === soort) p.licht = true; // vorig seizoen al klaargemaakt
  if (soort === 'kuil' && R.natteGrond && Math.hypot(p.vorm.x - R.natteGrond.x, p.vorm.z - R.natteGrond.z) < 5) p.licht = true; // waar de kinderen natte grond vonden, zit het water ondiep: half zoveel graafwerk
  if (soort === 'weide') { const [x, z] = [p.vorm.x, p.vorm.z], a = R.bekend('riet') && dichtsteBron(R, 'riet', x, z), b = dichtsteBron(R, 'twijg', x, z, true); p.riet = !!a && a.d < b.d; }
  p.delen = delenVan(p, R); if (SOORTEN[soort].gebaar === 'direct') { const n = p.delen.length; p.vorm = { x: p.delen.reduce((s, d) => s + d.x, 0) / n, z: p.delen.reduce((s, d) => s + d.z, 0) / n, hoek: 0 }; } p.gezet = new Array(p.delen.length).fill(false); p.werf = werfpunt(p, R); return p;
}
// Verbeteren: welke bouwwerken deze verbetering nog kunnen krijgen, met de beste eerst.
const vrijAan = (R, q, k, d) => { const [x, z] = wereld(q.vorm, k * d, 0); return Math.min(9, ...R.plannen.filter(o => o !== q && !o.vernield && !isLijn(o) && o.op !== q.id && SOORTEN[o.soort].gebaar !== 'direct').map(o => ver(o.vorm, x, z))) - (ver(R.vuur, x, z) < 3 ? 6 : 0) - (ver(R.kamp, x, z) < 2.4 ? 6 : 0); };
export function doelen(R, k) {
  const S = SOORTEN[k]; if (!S.op || R.nu < S.van || R.nu > (S.tot ?? 9)) return []; if (k === 'herstel') return R.plannen.some(p => p.soort === k && p.klaar == null) ? [] : stukkeZeilen(R); if (S.max <= R.plannen.filter(p => p.soort === k && !p.vernield).length) return [];
  const l = R.plannen.filter(q => q.soort === S.op && q.klaar != null && !q.vernield && !R.plannen.some(p => p.soort === k && p.op === q.id && !p.vernield)); return S.op === 'hut' ? l.map(q => ({ q, v: vrijAan(R, q, kantVan(R, q, k), 3.2) })).sort((a, b) => b.v - a.v).map(o => o.q) : l;
}
function kantVan(R, q, k) { // de vrije kant van een hut, of de hoek van de weide die het verst van de gevallen boom ligt
  if (k === 'stal') { const w = R.valboom || R.vuur; return [0, 1, 2, 3].map(i => { const [x, z] = wereld(q.vorm, (i & 1 ? 1 : -1) * (q.vorm.b / 2 - 2), (i & 2 ? 1 : -1) * (q.vorm.d / 2 - 1.35)); return { i, d: Math.min(ver(w, x, z), R.poort ? ver(R.poort, x, z) : 99, ...buren(R).map(b => ver(b, x, z) + (R.omgevallen && b.id === R.valboom?.id ? 99 : 0))) }; }).sort((a, b) => b.d - a.d)[0].i; }
  if (SOORTEN[k].op !== 'hut') return 0; const er = R.plannen.find(p => p.op === q.id && !p.vernield); return er ? -er.kant : vrijAan(R, q, 1, 3) >= vrijAan(R, q, -1, 3) ? 1 : -1;
}
function wees(R) { for (const p of R.plannen) if (p.op != null && !p.vernield && !R.plannen.some(q => q.id === p.op && !q.vernield)) p.vernield = true; } // is het bouwwerk weg, dan ook de verbetering

export function kanSoort(R, k) { // staat het in de rij knoppen?
  if (SOORTEN[k].op) return doelen(R, k).length > 0;
  const S = SOORTEN[k]; if (R.nu < S.van || R.nu > (S.tot ?? 9)) return false; if (S.kent && !R.bekend(S.kent) && R.gevonden[S.kent] == null) return false;
  if (k === 'kring') return !R.plannen.some(p => p.soort === k); if (k === 'oever') return !R.plannen.some(p => ['oever', 'kuil'].includes(p.soort) && !p.vernield); // wie een kuil koos, heeft geen waterplaats nodig
  if (k === 'klieven') return R.omgevallen && !R.plannen.some(p => p.soort === k); if (k === 'geul') return R.plannen.some(p => p.soort === 'hut') || staatNat(R).length > 0; return true;
}
export function plan(R, soort, vorm, gewas = { moes: 'mix', akker: 'gerst' }[soort]) {
  const fout = plekFout(soort, vorm, R); if (fout || SOORTEN[soort].op && !kanSoort(R, soort)) return { fout: fout || 'Dat kan nu niet.' };
  const p = maakPlan(R, soort, vorm, gewas); R.volgnr++; p.later = R.fase !== 'plannen'; const H = R.plannen.some(q => q.soort === 'herstel' && q.klaar == null), weg = !isLijn(p) && SOORTEN[soort].gebaar !== 'direct' ? R.plannen.filter(q => q.vernield && (Math.hypot(q.vorm.x - p.vorm.x, q.vorm.z - p.vorm.z) < 4 || (q.vorm.b && overlap(q, p)))) : []; R.plannen.push(p); /* wat stuk is, verdwijnt pas als de bouw begint: tot dan kan de speler zich bedenken */ for (const q of weg) if (!R.plannen.some(o => o.id === q.onder && !o.vernield)) q.onder = p.id; if (weg.length) { herstelBij(R); if (H && !R.plannen.some(q => q.soort === 'herstel' && q.klaar == null)) p.nam = 1; } if (R.fase === 'plannen') ploegen(R); if ((soort === 'akker' || soort === 'moes') && R.fase === 'plannen') { voorrang(R, p.id); if (!p.ploeg && maakVrij(R)) p.ploeg = 1; } return { plan: p }; // zaaien kan enkel nu, dus daar gaat altijd iemand heen
}
const ruimOp = (R, p) => { if (R.plannen.some(q => q.onder === p.id && q.vernield)) R.plannen = R.plannen.filter(q => !(q.onder === p.id && q.vernield)); }; // de bouw begint: nu pas is het stukke zeil eronder weg
function herstelBij(R) { for (const q of R.plannen.filter(q => q.soort === 'herstel' && q.klaar == null)) { q.delen = delenVan(q, R); q.gezet = q.delen.map(() => false); for (const w of R.wie) if (w.taak?.p === q) { w.taak = null; w.last = null; } if (!q.delen.length) R.plannen.splice(R.plannen.indexOf(q), 1); } } // er is een zeil minder stuk: het herstel krimpt mee
/* een zeil dat er al hangt, op een andere plek hangen: dat kost niets, want ze zetten het toch telkens recht. Enkel tijdens het plannen, en niet als het met stenen vastligt */
export const kanVerhangen = (R, p) => R.fase === 'plannen' && p.soort === 'afdak' && p.klaar != null && !p.vernield && !R.plannen.some(q => q.op === p.id && !q.vernield) && [...waait(R), ...staatNat(R)].includes(p);
export function verhang(R, id, vorm) {
  const p = R.plannen.find(q => q.id === id); if (!p || !kanVerhangen(R, p)) return { fout: 'Dat kan nu niet.' }; const was = p.los; p.los = true; const fout = plekFout('afdak', vorm, R); p.los = was; if (fout) return { fout };
  p.vorm = { x: vorm.x, z: vorm.z, hoek: vorm.hoek || 0 }; p.delen = delenVan(p, R); p.gezet = p.delen.map(() => true); p.werf = werfpunt(p, R); vergeet(R.net); verdeel(R); return { plan: p };
}
export function schrap(R, id) { const p = R.plannen.find(q => q.id === id); if (!p || p.begonnen != null || p.soort === 'weide' && R.nu > 0) return false; for (const w of R.wie) if (w.taak?.p === p) { w.taak = null; w.last = null; } R.plannen.splice(R.plannen.indexOf(p), 1); if (R.plannen.some(q => q.onder === id)) { herstelBij(R); if (p.nam && kanSoort(R, 'herstel')) plan(R, 'herstel'); } return true; }
export function voorrang(R, id) { const i = R.plannen.findIndex(q => q.id === id); if (i > 0) R.plannen.unshift(...R.plannen.splice(i, 1)); }
export function weggehaald(R) { // planten die moeten wijken
  const s = new Set(R.gekapt), vl = R.plannen.filter(p => !isLijn(p)), ln = R.plannen.filter(p => isLijn(p) && p.soort !== 'ril').flatMap(p => langs(p.vorm.punten, 1.2)); // een takkenril loopt gewoon tussen de bomen door
  PLANTEN.forEach((q, i) => { if (vl.some(p => erin(p, q.x, q.z, q.soort ? .4 : 1.2)) || ln.some(([x, z]) => Math.hypot(x - q.x, z - q.z) < 1.2)) s.add(i); }); return s;
}

// ---- verloop ----
export function begin(R) {
  if (R.fase !== 'plannen') return; R.fase = 'uitvoeren'; R.nacht = null; R.t = 0; nieuwSeizoen(R); R.alKlaar = R.plannen.filter(p => p.klaar != null).map(p => p.id); R.nieuweVondst = []; R.gemeld = []; R.begin = { eten: R.eten };
  if (R.sz !== 0) R.gezegd = Object.fromEntries(Object.entries(R.gezegd).filter(([k]) => !k.startsWith('s')));
  if (R.eerst != null) voorrang(R, R.eerst); // het plan met de vlag 'Eerst dit' gaat voor
  belooft(R); verdeel(R); telKlus(R); { /* een slechte plek voel je elk seizoen: één klacht, en iets minder zin om later door te werken */ const l = last(R).map(q => q.el), k = R.klacht ??= {}, e = l.sort((a, b) => (k[a] || 0) - (k[b] || 0))[0]; if (e) { k[e] = (k[e] || 0) + 1; R.moed = Math.max(0, R.moed - 1); } k.nu = e ?? null; }
  doelTijden(R); R.begin.eters = R.eters;
  const pad = tochtPunten(R, R.tochtPlan), doel = pad[0] || R.tochtDoel || kiesTocht(R); R.tocht = R.buiten && !pad.length && !R.tochtDoel ? { fase: 'terug', doel: { ...R.vuur }, naar: { ...R.vuur }, s: 0, rij: [], buiten: true } : R.meehelp ? { fase: 'thuis', doel, naar: doel, s: 0, helpt: 2 } : { fase: 'heen', doel, naar: doel, s: 0, rij: [...pad.slice(1), ...(R.nu > 2 ? dorpMist(R).filter(v => Math.hypot(v.x - doel.x, v.z - doel.z) > 6).sort((a, b) => Math.hypot(a.x - doel.x, a.z - doel.z) - Math.hypot(b.x - doel.x, b.z - doel.z)) : [])], wijze: pad.length ? R.tochtPlan.wijze : null, buiten: !!R.buiten }; /* vanaf de Zaaitijd lopen ze na hun tocht nog langs een plaats voor een dorp die we niet kennen: in het voorjaar moeten we kunnen kiezen */ if (R.buiten?.planten) R.tocht.planten = R.buiten.planten; R.tochtDoel = R.tochtPlan = R.buiten = null; R.moeWerk = 0; verdeel(R); for (const w of R.wie) w.vraag = 0; vertrek(R);
}
// Een tocht volgens plan. route = ze volgen de punten en kijken vlug rond; zone = ze zoeken een stuk land goed af, in een spiraal van buiten naar binnen.
const ZIET = { route: 13, zone: 20 }, TERUG = .62, GANG = 2.6; // hoe ver ze iets opmerken (m), en wanneer ze omkeren (deel van het seizoen)
export const VERST = NX * STAP > 320 ? 320 : 150; // zo ver van het kamp mag de speler hen sturen
export function tochtPunten(R, P) {
  if (!P) return []; const mag = (x, z) => hoogte(x, z) > .3 && Math.hypot(x - R.kamp.x, z - R.kamp.z) < VERST; if (P.wijze !== 'zone') return (P.punten || []).filter(q => mag(q.x, q.z)).map(q => ({ x: q.x, z: q.z }));
  const l = [], a0 = Math.atan2(R.kamp.x - P.x, R.kamp.z - P.z); for (let r = Math.max(8, P.r - 8); r > 6; r -= 16) { const n = Math.max(4, Math.round(r / 5)); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.28, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (mag(x, z)) l.push({ x, z }); } } if (mag(P.x, P.z)) l.push({ x: P.x, z: P.z }); return l;
}
export function tochtSchatting(R, P) { // hoeveel van het plan ze halen voor ze terug moeten
  const l = tochtPunten(R, P); if (!l.length) return { haalt: 0, meter: 0 }; let x = R.vuur.x, z = R.vuur.z, som = 0, heen = 0;
  l.forEach((q, i) => { const m = lengte(route(R.net, x, z, q.x, q.z)); if (!i) heen = m; som += m; x = q.x; z = q.z; });
  const kan = (WARM.has(R.nu) && !R.buiten && heen > DAGWEG ? NACHT : TERUG) * SEIZOEN * GANG, nacht = kan > DAGWEG; const deel = P.wijze === 'zone' ? Math.max(0, (Math.min(som, kan) - heen) / Math.max(1, som - heen)) : Math.min(1, kan / Math.max(1, som)); return { haalt: +klem(deel, 0, 1).toFixed(2), meter: Math.round(som), nacht };
}
export function kiesTocht(R) { const l = VINDEN.filter(v => !v.geit && !R.bekend(v.id)).map(v => ({ v, d: Math.hypot(v.x - R.kamp.x, v.z - R.kamp.z) - (v.dorp && R.nu > 1 ? 300 : 0) })).sort((a, b) => a.d - b.d); return l.length ? { x: l[0].v.x, z: l[0].v.z } : { x: PUNT.verder[0], z: PUNT.verder[1] }; }
function avond(R) {
  R.fase = 'avond'; R.t = 1; if (R.tocht?.fase === 'nacht') { const L = R.wie[11]; R.buiten = { x: +L.x.toFixed(1), z: +L.z.toFixed(1), planten: R.tocht.planten }; } for (const w of R.wie) w.af = undefined; // elk legt op zijn eigen moment het werk neer en wandelt naar het vuur
  brengAf(R); if (R.ezel.last) { lever(R, R.ezel.last.mat, true); R.ezel.last = null; } for (const w of R.wie) if (w.rol === 'haal' && w.kant && ezelLeider(R) !== w) lever(R, w.haal); if (R.zoek) rondZoekAf(R); for (const w of R.wie) laatVallen(R, w); for (const p of R.plannen) { p.wacht.clear(); p.onderweg = {}; if (beloofd(R, p)) while (p.klaar == null) helpDeel(R, p); } takkenAf(R);
  if (R.sz === 3) { const p = R.plannen.find(q => q.soort === 'akker'); if (p && p.klaar == null) { p.deel = p.gezet.filter(Boolean).length / p.gezet.length; if (p.deel) p.klaar = R.nu; else R.plannen.splice(R.plannen.indexOf(p), 1); } const deel = p ? (p.deel ?? 1) * Math.min(1, p.vorm.b * p.vorm.d / 42) : 0; R.gezaaid = +deel.toFixed(2); bij(R, 'zaad', (1 - deel) * .8); R.gewas = p && deel ? p.gewas : null; }
  if (R.sz === 0) { const p = R.plannen.find(q => q.soort === 'moes' && q.klaar == null); if (p && p.gezet.some(Boolean)) p.klaar = R.nu; else if (p) R.plannen.splice(R.plannen.indexOf(p), 1); }
  if (R.wijze === 'vissen' || R.wijze === 'schelpen') R.vis += R.eters; if (!R.moe && R.eten > 0 && (R.eters || R.eten >= 2)) R.moed = Math.min(3, R.moed + (R.eten >= 2.5 ? 2 : 1)); if (R.feest === R.nu) R.moed = Math.min(3, R.moed + 1); if (R.sz === 4 || R.sz === 5) R.natGeweest += R.handen.nat + (R.handen.posten.some(p => p.el === 'nat') ? 1 : 0); if (R.sz === 0 && waait(R).length) (R.klacht ??= {}).wind = 1; /* de les van de Grastijd telt als eerste keer */ R.hout = Math.max(0, R.hout - brandt(R, R.sz)); beoordeel(R);
  avondPlanten(R); { const te = R.moeWerk > MOEGRENS; R.zwaar = te ? (R.zwaar || 0) + 1 : 0; if (R.zwaar > 1) { R.zwaar = 1; R.moed = Math.max(0, R.moed - 1); R.nieuws.push({ soort: 'geklaag' }); } } // af en toe doorwerken als je moe bent mag, twee seizoenen na elkaar niet (Thomas, 25-12-2026)
  R.verslag = { sz: R.sz, klaar: R.plannen.filter(p => p.klaar != null && !p.vernield && !R.alKlaar.includes(p.id)).map(p => p.id), bezig: open(R).filter(p => p.begonnen != null).map(p => p.id), vondsten: R.nieuweVondst.slice(), eten: R.eten, etenVoor: R.begin.eten };
}
const BOOMBALK = 13; // de dikke takken van de omgevallen boom: genoeg voor één hut
export function verder(R) { // van avond naar het volgende planmoment, of naar de raad
  spoorAf(R);
  if (R.fase !== 'avond') return; if (R.welzijn.mislukt) { R.fase = 'einde'; return; } if (R.nu >= 5) return beginRaad(R); R.welzijn.leeg = 0; R.sz = ++R.nu; R.t = 0; R.fase = 'plannen'; valtNacht(R); R.tocht = null; if (R.sz === 3 && !R.bekend('riet')) ontdekPlek(R, 'riet'); if (R.sz === 5) R.zorgen = zorgenVan(R); if (R.sz === 3 && R.omgevallen) { stapelVan(R, 'balk').rest += BOOMBALK; R.nieuws.push({ soort: 'boombalk' }); }
  for (let i = 0; i < R.net.slijt.length; i++) R.net.slijt[i] *= R.net.slijt[i] < .35 ? .5 : .85; /* een spoor dat weinig gebruikt wordt, groeit dicht */ vergeet(R.net); for (const p of R.plannen) p.later = false;
  R.eters = klem(R.eters, 0, 6); if (!verzamelNu(R).includes(R.wijze)) R.wijze = 'vissen'; { const h = R.plannen.find(p => p.soort === 'hooi' && p.klaar == null), deel = h ? h.gezet.filter(Boolean).length / h.gezet.length : 0; if (h && deel >= .5) { h.klaar = R.nu; R.hooi = +deel.toFixed(2); } else if (h) R.plannen.splice(R.plannen.indexOf(h), 1); } // na de Oogsttijd is het gras dor: wat er ligt, telt
  if (R.sz === 2) oogstPlan(R); if (R.sz === 3) for (const p of R.plannen) if (['moes', 'oogst'].includes(p.soort)) p.vernield = true; wees(R); R.plannen = R.plannen.filter(p => !(SOORTEN[p.soort].op && p.klaar == null && !p.vernield && R.nu > (SOORTEN[p.soort].tot ?? 9) && p.begonnen == null)); // te laat om er nog aan te beginnen
  R.meehelp = false; for (const k in R.haal) R.haal[k] = 0; R.balkZelf = false; if (R.klaargezet && R.nu > { vast: 2, hut: 5 }[R.klaargezet]) R.klaargezet = null; stelVoor(R); for (const p of open(R)) p.ploeg = p.soort === 'oogst' ? null : 0; ploegen(R); // elk seizoen verdeelt de speler het werk opnieuw; enkel water, geiten, natte kleren, het vuur en de oogst gaan vanzelf door
}
function oogstPlan(R) { // wat in de Grastijd gezaaid is, is rijp: de bewoners halen het zelf binnen, voor al de rest
  const m = af(R, 'moes'); if (!m) return; const p = maakPlan(R, 'oogst', { ...m.vorm }, m.gewas); R.volgnr++; p.winst = GEWASSEN[m.gewas].op * Math.min(GEWASSEN[m.gewas].vol ? 1.3 : 1, m.vorm.b * m.vorm.d / (GEWASSEN[m.gewas].vol || 42)) * (armeGrond(R) ? GEWASSEN[m.gewas].arm : 1) / p.delen.length; R.plannen.unshift(p);
}
function maakKlaar(R, p) {
  ruimOp(R, p); p.klaar = R.nu; if (p.soort === 'rek') for (const w of R.wie) if (w.rol === 'bouw' && !w.last && Math.hypot(w.x - p.vorm.x, w.z - p.vorm.z) < 7) w.vult = R.klok + 16; /* wie het rek afwerkte, blijft even om de voorraad erop te zetten */ if (p.soort === 'herstel') { for (const q of stukkeZeilen(R)) { q.gezet.fill(true); q.vernield = false; q.klaar = R.nu; R.alKlaar?.push(q.id); } p.delen = []; p.gezet = []; } if (p.soort === 'klieven') { R.hout = Math.min(6, R.hout + 3); takkenVrij(R, R.valboom.x + Math.sin(R.val) * 5, R.valboom.z + Math.cos(R.val) * 5, 8, 'eik'); } if (p.soort === 'ril') rilKlaar(R, p); if (p.soort === 'hooi') R.hooi = 1; if (p.soort === 'mijt') R.extra.push({ id: 'mijt', mat: 'riet', x: p.werf[0], z: p.werf[1], rest: 96, naam: 'het riet dat droogt' }); R.nieuws.push({ soort: 'klaar', p }); if (R.fase === 'uitvoeren' && !p.gewas) { const [x, z] = p.werf || [p.vorm.x, p.vorm.z]; gebeurt(R, 'klaar', { x: p.vorm?.x ?? x, z: p.vorm?.z ?? z }, { roep: 'roep', kom: true }); } verdeel(R);
}
const naDeel = (R, p, i) => { p.gezet[i] = true; if (p.winst) bij(R, p.gewas, p.winst); p.wacht.delete(i); R.nieuws.push({ soort: 'deel', p, d: p.delen[i] }); if (p.gezet.every(Boolean)) maakKlaar(R, p); };
function kap(R, bron) { let b = -1, d = 1e9; PLANTEN.forEach((q, i) => { if (q.soort || R.gekapt.includes(i)) return; const e = Math.hypot(q.x - bron.x, q.z - bron.z); if (e < d) { d = e; b = i; } }); if (b >= 0 && d < 40) { R.gekapt.push(b); boomWeg(R, PLANTEN[b]); R.nieuws.push({ soort: 'kap', i: b }); } }

const VOORAF_WERKT = 5; // zoveel mensen brengen tijdens het plannen tegelijk materiaal aan
function kiesTaak(R, w) { // tijdens het plannen brengen ze alvast materiaal aan; bouwen begint pas als het seizoen begint
  const uit = R.fase === 'uitvoeren'; if (!uit && R.wie.reduce((n, q) => n + !!q.taak, 0) >= VOORAF_WERKT) return null; /* de anderen zitten nog bij het vuur */ const nood = uit ? R.plannen.filter(p => p.klaar == null && !p.later && !p.vernield && echtNodig(R, p)) : [];
  for (const eigen of [true, false]) for (const p of eigen || !nood.length ? R.plannen : [...nood, ...R.plannen.filter(p => !nood.includes(p))]) { // eerst de afgesproken ploegen, daarna helpt wie nog vrij is
    if (p.klaar != null || p.later || p.vernield || !eigen && uit && !fris(w) && !nood.includes(p)) continue; let op = 0; /* wie moe is, helpt niet nog eens elders mee */ for (const q of R.wie) if (q.taak?.p === p) op++; if (op >= (eigen ? p.ploeg || 0 : meest(p))) continue;
    let laag = 99; for (let i = 0; i < p.delen.length; i++) if (!p.gezet[i] && p.delen[i].laag < laag) laag = p.delen[i].laag;
    const nodig = {}; let zet = -1; p.delen.forEach((d, i) => { if (p.gezet[i] || p.wacht.has(i)) return; if (d.mat) nodig[d.mat] = (nodig[d.mat] || 0) + 1; if (zet < 0 && d.laag === laag && (!d.mat || p.voorraad[d.mat] > 0)) zet = i; });
    if (zet >= 0 && R.fase !== 'plannen') { const m = p.delen[zet].mat; p.wacht.add(zet); if (m) p.voorraad[m]--; if (p.begonnen == null) { p.begonnen = R.nu; ruimOp(R, p); plekVrij(R, p); } w.mee = !eigen; return w.taak = { p, wat: 'zet', i: zet, s: 0 }; }
    for (const m in nodig) { // haal eerst wat voor de laagste laag nodig is: de volgorde van de delen
      const tekort = (R.fase === 'plannen' && !R.nu ? Math.ceil(nodig[m] * TEMPO.vooruit) : nodig[m]) - (p.voorraad[m] || 0) - (p.onderweg[m] || 0); if (tekort <= 0) continue; const b = dichtsteBron(R, m, ...p.werf); if (!b) continue;
      const n = Math.min(lading(p, m), tekort, b.stapel ? b.echt.rest : 99); if (b.stapel) b.echt.rest -= n; p.onderweg[m] = (p.onderweg[m] || 0) + n; w.mee = !eigen; return w.taak = { p, wat: 'haal', mat: m, bron: b.echt, n, s: 0 };
    }
  }
  return null;
}
const klus = (R, w, dt) => { if (!w.klein && (R.fase !== 'uitvoeren' || !fris(w) || R.t > .8)) return false; if (staOp(w, dt)) return true; ontspan(w); return kleinWerk(R, w, dt); }; // wie niets te doen heeft en fris is, haalt klein materiaal
const rust = (R, w, dt) => { if (w.vult > R.klok) { w.stil = true; return; } const nat = regent(R) > .4 && !!R.boom; if (!nat && w.zit !== true && R.bron?.id === 'kuil' && !w.kring && w.put == null && R.r() < .0015 && !R.wie.some(q => q.put > 0)) w.put = 16; if (w.put > 0) { if ((w.put -= dt) <= 0) w.put = null; else { w.rust = { put: true }; w.stil = loop(R.net, w, R.bron.x, R.bron.z, dt, false, LOOP); return; } } w.rust = null; samenRust(R, w, dt, nat); }; // wie niets te doen heeft: zie samen.js
function recht(R, w, x, z, dt, mag) { [x, z] = ernaast(R.net.muren, w, x, z, mag); const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); if (d < .15) return true; const s = Math.min(d, 2.9 * dt), [px, pz] = schuif(R.net.muren, w, w.x + dx / d * s, w.z + dz / d * s, x, z, mag); w.hoek = Math.atan2(px - w.x || dx, pz - w.z || dz); w.x = px; w.z = pz; return s === d && Math.hypot(x - px, z - pz) < .3; }
const INGEHAALD = 1.3; // wie later vertrok, werkt wat vlotter tot die tijd is ingehaald (ochtend.js vertrek)
function werk(R, w, dt) {
  if (!w.taak && w.klein && !naarHuis(R, w)) return klus(R, w, dt); if (!w.taak && (naarHuis(R, w) || w.vraag > R.klok || (w.pauze = (w.pauze || 0) - dt) > 0)) return rust(R, w, dt); const T = w.taak || kiesTaak(R, w), modder = R.sz === 4; if (!T) { if (klus(R, w, dt)) return; w.vraag = R.klok + .5; return rust(R, w, dt); } if (staOp(w, dt)) return; ontspan(w); w.stil = false; const p = T.p, flink = (R.eten <= 0 ? .7 : 1) * hitte(R), vlug = (R.t > .5 && p.belofte === R.nu ? 1.3 : 1) * (w.achter > 0 ? INGEHAALD : 1); if (w.achter > 0 && w.stil && w.doet) w.achter -= dt * (INGEHAALD - 1);
  if (T.wat === 'haal') {
    if (!w.last) { if (loop(R.net, w, T.bron.x + w.dx * 3, T.bron.z + w.dz * 3, dt, modder, flink * tred(w))) { w.stil = true; w.doet = HOUT[T.mat] || T.mat === 'stam' ? 'hakken' : 'laden'; T.s += dt; w.nog = 1.8 - T.s; if (w.nog < 0 && !wachtOp(R, w, dt, q => q.taak?.wat === 'haal' && !q.last && q.taak.p === p)) { w.geduld = w.nog = null; w.last = { mat: T.mat, n: T.n }; w.doet = null; if (T.bron.stapel) { /* al afgeteld toen hij vertrok */ } else if (T.bron.rest != null) T.bron.rest = Math.max(0, T.bron.rest - T.n); else if (T.mat === 'knot' && ++R.gehaald % 4 === 0) kap(R, T.bron); } } }
    else if (loop(R.net, w, p.werf[0] + w.dx, p.werf[1] + w.dz, dt, modder, flink * tred(w))) { p.voorraad[T.mat] = (p.voorraad[T.mat] || 0) + w.last.n; p.onderweg[T.mat] -= T.n; w.last = null; w.taak = null; }
  } else {
    const d = p.delen[T.i]; if (!T.st) { const [mx, mz] = midden(p), ex = d.x - mx, ez = d.z - mz, e = Math.hypot(ex, ez) || 1, u = isLijn(p) || d.gewas ? .5 : .9; T.st = [d.x + ex / e * u, d.z + ez / e * u]; }
    w.draagt = !!d.mat; w.draagMat = d.mat; if (Math.hypot(T.st[0] - w.x, T.st[1] - w.z) < 14 ? recht(R, w, ...T.st, dt * flink, [p.id, p.op]) : loop(R.net, w, ...T.st, dt, modder, flink)) { w.stil = true; w.doet = d.mat ? 'bouwen' : 'graven'; w.hoek = Math.atan2(d.x - w.x, d.z - w.z); if ((T.s += dt * flink * vlug) > ZETTIJD(p) * (T.kalm ??= kalm(R, p))) { w.doet = null; w.draagt = false; w.taak = null; naDeel(R, p, T.i); } } else w.doet = null;
  }
}
function pendel(R, w, a, b, dt, sa = 3, sb = 3, last = w.rol, doet = 'bukken', f = .9) { // heen en weer tussen twee plekken
  w.kant ??= 0; const q = w.kant ? b : a; w.stil = false; if (loop(R.net, w, q.x + w.dx * 2, q.z + w.dz * 2, dt, R.sz === 4, f * tred(w))) { w.stil = true; w.doet = w.kant ? null : doet; w.duur = (w.duur || 0) + dt; w.nog = (w.kant ? sb : sa) - w.duur; if (w.nog < 0 && !wachtOp(R, w, dt, q => q.rol === w.rol && q.kant === w.kant && !q.kring)) { w.duur = 0; w.geduld = w.nog = null; w.kant ^= 1; w.last = w.kant && last ? { mat: last, n: 1 } : null; w.doet = null; } }
}
// De ezel draagt of sleept de zwaarste last, met een begeleider en een hond.
export const ezelWerkt = R => R.fase === 'uitvoeren' && !!ezelLeider(R);
function metEzel(R, w, dt) {
  const e = R.ezel, k = e.last?.mat || w.haal, B = houtbron(R, k), q = e.last ? stapelVan(R, k) : B, sn = Math.sin(e.hoek), cs = Math.cos(e.hoek), op = (hoogte(e.x + sn * 1.6, e.z + cs * 1.6) - hoogte(e.x, e.z)) / 1.6;
  e.op = (e.op || 0) + (op - (e.op || 0)) * Math.min(1, dt * 3); const f = !e.last ? .8 : .62 * (e.op > 0 ? 1 - klem(e.op * 1.6, 0, .45) : 1 - klem(-e.op, 0, .3)); // bergop zwoegen, bergaf afremmen
  e.sleept = k === 'balk' && !!e.last; e.nx = q.x + 1.6; e.nz = q.z + 1.2; const W = R.plannen.find(p => p.soort === 'weide'), om = W && ver(W.vorm, e.x, e.z) < 16 && omheining(R, W, e); if (om) { recht2(e, om.x, om.z, dt * f); e.stil = false; } else e.stil = loop(R.net, e, e.nx, e.nz, dt, R.sz === 4, f); // rond de omheining, niet erdoor
  if (e.stil) { w.stil = recht(R, w, q.x + .4, q.z - .4, dt); w.doet = w.stil ? e.last ? 'laden' : 'hakken' : null; if ((e.duur = (e.duur || 0) + dt) > (e.last ? 4 : HOUT[k].hak + 2)) { e.duur = 0; w.doet = null; if (e.last) { lever(R, k, true); e.last = null; } else { e.last = { mat: k }; if (k === 'balk' || k === 'knot') kap(R, B); } } return; }
  w.doet = null; const [x, z] = [e.x + sn * 1.5 + cs * .75, e.z + cs * 1.5 - sn * .75]; w.stil = false; if (Math.hypot(x - w.x, z - w.z) < 8) recht(R, w, x, z, dt * 1.2); else loop(R.net, w, x, z, dt, false, 1.3);
}
// Een gezin dat vertrekt, stapt 's avonds met zijn bagage naar het strand. Daarna zijn ze er niet meer (w.uit): ver weg, zodat niets hen nog ziet.
const WATERKANT = [[91.2, 93.2], [91.9, 94.9], [90.2, 91.6]]; // bij de sloep, op het droge
function vertrekt(R, w, i, dt) {
  if (!isWeg(R, w)) return false; w.kijk = null; w.praat = 0; w.doet = null; if (w.uit || R.fase !== 'avond') { if (!w.uit) { ontspan(w); w.zit = false; w.last = null; } w.uit = true; w.stil = true; w.x = w.z = 4000; return true; }
  if (staOp(w, dt)) return true; if (w.kring) ontspan(w); w.avond = false; w.last = { mat: 'zeil', n: 1 }; const [x, z] = WATERKANT[i % 3]; w.stil = loop(R.net, w, x, z, dt, false, .75); if (w.stil) w.uit = true; return true;
}
// Na de beslissing op de raad. R.raadUit = { gezin: 'boot' of 'apart' }. Wie niet wou, staat op van het vuur en gaat wat verder staan, met de rug naar de anderen. Wie vertrekt, neemt zijn bagage mee naar het strand.
function stapWeg(R, w, i, dt) {
  const hoe = R.raadUit?.[w.gezin]; if (!hoe || w.uit) return false; w.kijk = null; w.praat = 0; w.doet = null; w.bezig = null; if (staOp(w, dt)) return true; if (w.kring) ontspan(w); w.avond = false; if (hoe === 'boot') w.last = { mat: 'zeil', n: 1 };
  if (!w.weg) { const l = R.wie.filter(q => q.gezin === w.gezin), x = l.reduce((q, k) => q + k.x - R.vuur.x, 0), z = l.reduce((q, k) => q + k.z - R.vuur.z, 0), d = Math.hypot(x, z) || 1; for (const [n, q] of l.entries()) q.weg = hoe === 'boot' ? { x: STRAND.x + n * 1.4, z: STRAND.z + 2 } : { x: R.vuur.x + x / d * 7.5 - z / d * (n - 1) * 1.1, z: R.vuur.z + z / d * 7.5 + x / d * (n - 1) * 1.1 }; }
  w.stil = loop(R.net, w, w.weg.x, w.weg.z, dt, false, hoe === 'boot' ? .75 : .5); if (w.stil) { if (hoe === 'boot') w.uit = R.fase === 'einde'; else w.hoek = Math.atan2(w.x - R.vuur.x, w.z - R.vuur.z); } return true;
}
function ligZiek(R, w, i, dt) { // wie ziek is, ligt dicht bij het vuur onder zijn deken
  if (w.kring) { staOp(w, dt); if (w.kring) ontspan(w); return true; } const { x, z } = ziekbed(R, i); w.doet = null; w.last = null; w.draagt = false;
  if (!w.zit) { if (staOp(w, dt)) return true; w.stil = loop(R.net, w, x, z, dt, false, .45); if (!w.stil) return true; w.zit = true; w.houding = R.sz === 4 ? 2 : 5; } w.stil = true; w.hoek = Math.atan2(R.vuur.x - w.x, R.vuur.z - w.z); return true;
}
export const aanDeKuil = R => R.wie.some(w => w.stil && R.bron?.id === 'kuil' && Math.hypot(w.x - R.bron.x, w.z - R.bron.z) < 2.2 && (w.rust?.put || w.rol === 'water' && !w.kant)); // iemand haalt water op
export function voorraadplek(R) { const p = af(R, 'rek'); return p ? { x: p.vorm.x, z: p.vorm.z } : { x: R.kamp.x + 1.4, z: R.kamp.z - 1.6 }; }
/* waar iemand vist. Ligt de rivier dichter bij het kamp dan de zee, dan daar (hoogstens één mens per dam); enkel de plaats verschilt, niet wat het oplevert */
export const visplek = (R, i) => { if (R.bekend('inham') && i % 2) return { x: PUNT.visser[0], z: PUNT.visser[1] }; const D = visdammen(R.kamp.x, R.kamp.z), n = [...R.wie.keys()].filter(k => k < i && R.wie[k].rol === 'eten').length; return D[n] ? { ...D[n].kant, dam: D[n] } : kustpunt(R, i); };
const kustpunt = (R, i) => strandpunt(vanKamp(R.kamp.x, R.kamp.z) + (i * 11) % 40 - 24, 1.5);
// tegen de avond begint wie klaar is niets nieuws meer: wie ver van het vuur is, stopt eerst
const naarHuis = (R, w) => R.fase === 'uitvoeren' && !R.zoek && R.t > .985 - Math.min(.07, Math.hypot(w.x - R.vuur.x, w.z - R.vuur.z) / 900) - (R.wie.indexOf(w) % 4) * .006;
function plicht(R, w, i, dt) {
  if (w.rol !== 'verken' && w.rol !== 'geit' && w.rol !== 'nat' && !w.last && naarHuis(R, w) && !(w.rol === 'haal' && ezelLeider(R) === w)) { w.doet = null; return rust(R, w, dt); }
  if (w.rol === 'verken') return verken(R, w, i, dt); if (staOp(w, dt)) return; if (w.kring) ontspan(w);
  if (w.rol === 'water') return pendel(R, w, R.bron, R.vuur, dt, 2.5, 2);
  if (w.rol === 'eten') { const nr = R.wie.filter((q, k) => k < i && q.rol === 'eten').length, l = verzamelt(R), wat = l[nr] || R.wijze, V = VERZAMEL[wat], tweede = R.rijk?.[wat] && l.slice(0, nr).filter(q => q === wat).length % 2 === 1; if (wat === 'vissen') return pendel(R, w, visplek(R, i), voorraadplek(R), dt, 20, 3, 'vis', 'vissen'); const m = R.plannen.find(p => p.soort === 'weide'), k = wat === 'kaas' ? { x: m.vorm.x, z: m.vorm.z } : tweede ? R.rijk[wat] : R.oogst[wat]; return pendel(R, w, k, voorraadplek(R), dt, 11 + i % 3 * 2, 3, wat, V.doet || 'bukken'); }
  if (w.rol === 'nat' && w.el) { const l = w.el === 'wind' ? waait(R) : staatNat(R), p = l[i % l.length]; if (p) { const [a, b] = [1.9, -1.9].map(d => { const [x, z] = wereld(p.vorm, d, .4); return { x, z }; }); return pendel(R, w, a, b, dt, 7, 5, null); } }
  if (w.rol === 'nat') return pendel(R, w, { x: R.vuur.x + Math.cos(i) * 2, z: R.vuur.z + Math.sin(i) * 2 }, { x: R.kamp.x + Math.sin(i * 2) * 8, z: R.kamp.z + Math.cos(i * 2) * 7 }, dt, 9, 3, null);
  if (w.rol === 'haal') return haalHout(R, w, dt);
  if (w.rol === 'sprokkel') return pendel(R, w, houtbron(R, 'brand'), R.vuur, dt, 4, 3, 'brand');
  if (w.rol === 'geit') { if (R.zoek) return zoekGeiten(R, w, dt); const g = R.geiten[0]; w.doet = null; w.stil = loop(R.net, w, g.x + 1.4, g.z + .8, dt, false, .7); }
}
/* Ligt hun doel te ver voor één seizoen, dan slapen de verkenners buiten en komen ze het seizoen erna terug. Enkel na de Grastijd en de Oogsttijd: dan zijn de nachten warm */
const WARM = new Set([0, 1]), NACHT = .93, DAGWEG = TERUG * SEIZOEN * GANG;
export const slaaptBuiten = (R, w) => !!R.buiten && (w === R.wie[10] || w === R.wie[11]);
const naarHuisTijd = (R, w) => bereik(R.net, w.x, w.z, R.vuur.x, R.vuur.z).meter / (SEIZOEN * GANG); // deel van een seizoen
function buitenNacht(R, w) { w.stil = true; w.doet = null; w.draagt = false; w.zit = true; w.houding = 0; const L = R.wie[11]; w.hoek = w === L ? L.hoek : Math.atan2(L.x - w.x, L.z - w.z); }
function verken(R, w, i, dt) { // twee verkenners en een hond: heen, onderweg bekijken, terug
  const T = R.tocht; if (!T || R.fase !== 'uitvoeren') return rust(R, w, dt); const kop = i === 11, lead = R.wie[11];
  if (T.fase === 'thuis') { if (T.helpt === 1) { T.helpt = 2; verdeel(R); } return rust(R, w, dt); } if (staOp(w, dt)) return; if (w.kring) ontspan(w); // wie geroepen is om te helpen, bouwt mee (ritme.js)
  if (T.fase === 'nacht') { w.stil = true; w.doet = null; return; }
  if (!kop) { w.stil = loop(R.net, w, lead.x + 1.5, lead.z + 1, dt, false, T.fase === 'kijk' ? .8 : 1.1); w.doet = T.fase === 'kijk' && lead.stil ? 'bukken' : null; return; }
  if (celVan(w.x, w.z) !== T.cel) { T.cel = celVan(w.x, w.z); onthul(R, w.x, w.z, 23); }
  if (T.fase !== 'kijk') { const v = VINDEN.find(v => !v.geit && !R.bekend(v.id) && (v.van ?? 0) <= R.nu && Math.hypot(v.x - w.x, v.z - w.z) < (ZIET[T.wijze] || 20)); if (v) { T.fase = 'kijk'; T.vind = v; T.s = 0; } }
  if (T.pluk) { w.doet = 'bukken'; w.stil = true; if ((T.pluk.s -= dt) > 0) return; w.doet = null; T.pluk = null; } // een nieuwe plant: even bukken en een takje meenemen
  if (T.fase !== 'kijk' && (T.keek = (T.keek ?? 0) - dt) < 0) { T.keek = .4; const q = zietPlant(R, w, T); if (q) { (T.planten ||= []).push({ id: q.id, x: q.x, z: q.z, d: Math.round(q.d) }); T.pluk = { s: 1.8 }; return; } }
  if (T.fase === 'kijk') { w.stil = loop(R.net, w, T.vind.x, T.vind.z, dt); if (w.stil) { w.doet = 'bukken'; if ((T.s += dt) > 4.5) { w.doet = null; ontdekPlek(R, T.vind.id); T.fase = T.klaar || R.t > .6 ? 'terug' : 'heen'; if (T.klaar) T.naar = null; } } return; }
  { const doel = T.fase === 'heen' ? T.naar : R.vuur; if (T.hoeNaar !== doel) { T.hoeNaar = doel; const b = bereik(R.net, w.x, w.z, doel.x, doel.z); T.klimt = b.hoe === 'klim'; if (T.fase === 'heen' && !T.ver && !T.buiten && WARM.has(R.nu) && Math.max(b.meter, bereik(R.net, R.vuur.x, R.vuur.z, doel.x, doel.z).meter) > DAGWEG) T.ver = true; } w.klim = T.klimt ? KLIM.klimmer : undefined; if (steilOp(w) > KLIM.mens) T.klom = (T.klom || 0) + dt / SEIZOEN; } // geen gewone weg: dan klimmen ze. Dat gaat traag en maakt moe, dus keren ze vroeger terug
  if (T.buiten && T.fase === 'heen' && !(R.t < (T.ziet || 0))) { T.ziet = R.t + .03; if (R.t + 1.1 * naarHuisTijd(R, w) > .95) T.fase = 'terug'; } // ze sliepen al buiten: nu tellen ze terug vanaf waar ze zijn, want een tweede nacht buiten doen ze niet
  if (R.t + (T.klom || 0) > (T.ver ? NACHT : T.buiten ? .8 : TERUG)) T.fase = 'terug';
  if (T.ver && T.fase === 'terug' && T.kan == null && !(T.kan = R.t + naarHuisTijd(R, w) < 1)) { T.fase = 'nacht'; return; } // thuis raken ze niet meer voor het donker
  if (T.fase === 'heen') { w.stil = false; if (loop(R.net, w, T.naar.x, T.naar.z, dt) || Math.hypot(w.x - T.naar.x, w.z - T.naar.z) < 3) { if (T.rij?.length) { T.naar = T.rij.shift(); return; } T.klaar = true; if (T.wijze) { T.fase = 'terug'; return; } const v = VINDEN.filter(v => !v.geit && !R.bekend(v.id) && (v.van ?? 0) <= R.nu).map(v => ({ v, d: Math.hypot(v.x - w.x, v.z - w.z) })).sort((a, b) => a.d - b.d)[0]; if (v && v.d < 46 && R.t < .5) T.naar = { x: v.v.x, z: v.v.z }; else T.fase = 'terug'; } }
  else { w.stil = false; if (loop(R.net, w, R.vuur.x + 1.6, R.vuur.z, dt)) { T.fase = 'thuis'; toonPlanten(R, T); } }
}
export function ontdekPlek(R, id) { if (R.vind[id] != null) return; const v = vindplaats(id); R.vind[id] = R.nu; R.gemeld.push(id); onthul(R, v.x, v.z, v.dorp ? 38 : 26); R.nieuws.push({ soort: 'vind', v }); vergeet(R.net); { const mat = BRONNEN.find(b => b.id === id)?.mat; if (mat) wachtVoorbij(R, mat); } }

// ---- de zomerstorm ----
/* hoeveel losse slaapzeilen de storm meeneemt. Staan er twee vast, dan staan de andere meer uit de wind: dan gaat er één minder verloren */
export const stormNeemt = (R, vast, los) => Math.min(los, Math.max(vast ? 0 : 1, Math.min((heeft(R, 'muur') ? 0 : heeft(R, 'ril') ? 1 : 2) + aard(R).wind - (vast > 1 ? 1 : 0), vast ? 9 : los - 1)));
function beginStorm(R) { for (const i of [6, 1]) klink(R, 'schrik', R.wie[i], 1.2);
  R.fase = 'storm'; talm(R, 1.6); R.st = 0; const v = R.plannen.find(q => q.soort === 'weide').vorm, B = R.valboom = schaduwboom(R, v); // de boom naast de omheining valt naar het midden van de weide: vrij, en ver van de slaapzeilen
  R.val = Math.atan2(v.x - B.x, v.z - B.z); let best = null; for (let a = 0; a < 6.28; a += .26) { const x = B.x + Math.sin(a) * 17, z = B.z + Math.cos(a) * 17, q = ver(R.vuur, x, z) + (Math.cos(a - R.val) > -.2 ? 99 : 0) + (hoogte(x, z) < 1 || inBeek(x, z) ? 99 : 0) + Math.max(0, 12 - ver(R.kamp, x, z)) * .6; if (!best || q < best[0]) best = [q, x, z]; } R.schuil = { x: best[1], z: best[2] };
 if (R.ezel.last) { lever(R, R.ezel.last.mat, true); R.ezel.last = null; } // wie met de ezel onderweg is, haalt het kamp nog net
  for (const w of R.wie) { if (w.rol === 'haal' && w.kant && ezelLeider(R) !== w) lever(R, w.haal); laatVallen(R, w); w.rust = null; w.kant = 0; } for (const q of R.plannen) { q.wacht.clear(); q.onderweg = {}; } R.tocht = R.tocht && { ...R.tocht, fase: 'thuis' }; R.nieuws.push({ soort: 'storm' });
  const open_ = new Set(waait(R)), vast = new Set(R.plannen.filter(q => q.soort === 'vast' && q.klaar != null).map(q => q.op)), af_ = R.plannen.filter(q => q.soort === 'afdak' && !vast.has(q.id) && q.delen.some((d, i) => d.mat === 'zeil' && q.gezet[i])).sort((a, b) => open_.has(b) - open_.has(a)) /* wat in de wind hangt, gaat eerst */, sch = R.plannen.filter(q => q.soort === 'schaduw' && q.klaar != null); R.vliegt = [...sch, ...af_.slice(0, stormNeemt(R, vast.size, af_.length))].slice(0, R.red === 'zeilen' ? 1 : 4).map((q, i) => ({ id: q.id, s: 12 + i * 3 }));
}
function stormStap(R, dt) {
  const oud = R.st; R.st += dt; const op = s => oud < s && R.st >= s;
  for (const v of R.vliegt) if (op(v.s)) { const p = R.plannen.find(q => q.id === v.id); if (!p) continue; R.nieuws.push({ soort: 'zeil', delen: p.delen.filter((d, i) => d.mat === 'zeil' && p.gezet[i]) }); p.delen.forEach((d, i) => { if (d.mat === 'zeil' || p.soort === 'afdak' && d.laag === 1) p.gezet[i] = false; }); p.vernield = true; } // het doek en de dwarsbalk vallen, de palen blijven staan
  if (op(22)) R.nieuws.push({ soort: 'krak' });
  if (op(25.4)) { R.omgevallen = true; R.hout = Math.min(6, R.hout + 1); /* overal liggen afgewaaide takken */ R.nieuws.push({ soort: 'valt' }); const p = R.plannen.find(q => q.soort === 'weide'), s = Math.sin(R.val), c = Math.cos(R.val), stuk = new Set(); p.delen.forEach((d, i) => { const a = (d.x - R.valboom.x) * s + (d.z - R.valboom.z) * c, b = Math.abs((d.x - R.valboom.x) * c - (d.z - R.valboom.z) * s); if (a > .3 && a < 6.9 && b < 2.2 && p.gezet[i]) { stuk.add(d.stuk); } }); p.delen.forEach((d, i) => { if (stuk.has(d.stuk)) p.gezet[i] = false; }); if (stuk.size) { p.klaar = null; const gat = p.delen.filter(d => stuk.has(d.stuk) && d.sx > .3).map(d => ({ x: +d.x.toFixed(2), z: +d.z.toFixed(2), b: Math.abs((d.x - R.valboom.x) * c - (d.z - R.valboom.z) * s) })).sort((a, b) => b.b - a.b)[0]; R.poort = gat && { x: gat.x, z: gat.z }; } R.stapel = stapelplek(R);
    for (const q of R.plannen) if (q !== p && q.klaar == null && q.begonnen == null && (R.nu >= (SOORTEN[q.soort].op ? SOORTEN[q.soort].tot ?? 9 : 9))) q.vernield = true; for (const q of R.plannen) if (['vast', 'net'].includes(q.soort) && q.klaar == null) q.vernield = true; wees(R); }
  if (op(30)) stormschade(R);
  if (op(27.5)) { R.geitenThuis = false; }
  /* niet iedereen tegelijk: wie het verst weg is, vertrekt eerst, de rest om de beurt. Tot dan bukt een derde naar wat losligt en kijkt de rest naar de lucht. Terugkomen gaat ook één voor één. */
  if (!oud || !R.vlucht) { const l = R.wie.map((w, i) => [i, ver(w, R.schuil)]).sort((a, b) => b[1] - a[1]); R.vlucht = []; l.forEach(([i], n) => { R.vlucht[i] = 1.8 + n * .75; }); } const heen = i => R.st >= R.vlucht[i], terug = i => R.st >= 33 + (i * 5 % 12) * .6;
  R.wie.forEach((w, i) => { if (w.uit) return; if (i > 9 && R.tocht && ver(w, R.vuur) > 70) { w.stil = true; w.doet = null; return; } /* verkenners die nog ver weg zijn, schuilen waar ze staan */ w.doet = null; w.draagt = false; w.opkijk = null; if (staOp(w, dt)) return; if (w.kring) ontspan(w); if (!heen(i)) { w.stil = true; if (i % 3 === 0 && R.st > 1.2 + i * .15) w.doet = 'bukken'; } else if (!terug(i)) w.stil = rustNaar(R, w, R.schuil.x + (i % 4) * 1.1 - 1.6, R.schuil.z + (i >> 2) * 1.1 - 1, dt, 1.3); else w.stil = rustNaar(R, w, R.kamp.x + Math.sin(i * 1.3) * 5.5, R.kamp.z + Math.cos(i * 1.3) * 5.5, dt, .7); });
  R.kinderen.forEach((k, i) => { if (k.uit) return; k.doel = null; k.metWie = k.opkijk = null; k.doet = null; k.bij = false; if (staOp(k, dt)) return; const binnen = R.st < 35 + i * .9; k.stil = R.st < 2.4 + i * .9 ? true : rustNaar(R, k, (binnen ? R.schuil.x : R.vuur.x + 3) + i, (binnen ? R.schuil.z : R.vuur.z + 2) + 2.6, dt, 1.4); });
  if (R.st >= STORM) { R.fase = 'uitvoeren'; R.stormGeweest = true; R.t = STORMUUR + .001; R.zoek = { naar: 'leem', s: 0, geheel: 0 }; { const w = R.plannen.find(p => p.soort === 'weide'); if (w && w.klaar == null) { w.belofte = R.nu; w.later = false; w.ploeg = nodig(R, w); } } plan(R, 'klieven'); verdeel(R); }
}
function stormschade(R) { // de wind blaast een deel van het hooi weg, en slaat plat wat nog op het veld staat
  const h = af(R, 'hooi'), o = R.plannen.find(q => q.soort === 'oogst' && q.klaar == null), weg = [];
  if (h && !heeft(R, 'net') && R.red !== 'hooi') { h.delen.forEach((d, i) => { if (d.laag > 3) h.gezet[i] = false; }); R.hooi = +((R.hooi || 1) * .65).toFixed(2); weg.push('hooi'); }
  if (o && R.red !== 'oogst') { let n = 0; o.delen.forEach((d, i) => { if (!o.gezet[i] && n++ % 2 === 0) o.gezet[i] = true; }); if (n) weg.push('oogst'); if (o.gezet.every(Boolean)) o.klaar = R.nu; } if (weg.length) R.nieuws.push({ soort: 'schade', weg });
}
function stapelplek(R) { // naast de stronk, waar niets staat
  let best = null; for (let r = 3.2; r < 9; r += 1) for (let a = 0; a < 6.28; a += .4) { const x = R.valboom.x + Math.sin(a) * r, z = R.valboom.z + Math.cos(a) * r, q = r + (R.plannen.some(p => !p.vernield && (isLijn(p) ? langs(p.vorm.punten, 1).some(l => Math.hypot(l[0] - x, l[1] - z) < 2.4) : erin(p, x, z, 2.2))) ? 50 : 0) + (ver(R.vuur, x, z) < 4 ? 50 : 0) + (ver(R.kamp, x, z) < 3 ? 50 : 0) + (hoogte(x, z) < 1 ? 90 : 0); if (!best || q < best[0]) best = [q, x, z]; } return { x: best[1], z: best[2] };
}
const rustNaar = (R, w, x, z, dt, f = 1) => loop(R.net, w, x, z, dt, false, f);
function zoekGeiten(R, w, dt) { // herder en honden volgen de sporen: eerst leem, dan de oude kastanjes
  const Z = R.zoek; if (Z.wacht > 0) { Z.wacht -= dt; w.doet = null; w.stil = loop(R.net, w, R.vuur.x + 2, R.vuur.z + 2, dt, false, .8); return; } const d = Z.naar === 'leem' ? BRONNEN[4] : Z.naar === 'kastanjes' ? KASTANJES : R.vuur; w.stil = false; if (celVan(w.x, w.z) !== Z.cel) { Z.cel = celVan(w.x, w.z); onthul(R, w.x, w.z, 18); }
  if (loop(R.net, w, d.x - 1.5, d.z + 1, dt, false, 1.35) || Math.hypot(w.x - d.x, w.z - d.z) < 2.6) { w.stil = true; w.doet = 'bukken'; if ((Z.s += dt) > 3) { Z.s = 0; w.doet = null; if (Z.naar === 'terug') { R.zoek = null; R.geitenThuis = true; verdeel(R); w.pauze = 20; return; } ontdekPlek(R, Z.naar); Z.geheel++; Z.naar = Z.naar === 'leem' ? 'kastanjes' : 'terug'; } }
}
function rondZoekAf(R) { for (const id of ['leem', 'kastanjes']) ontdekPlek(R, id); R.zoek = null; R.geitenThuis = true; }

function hekBij(R) { // staat de omheining er half, dan lopen de wegen eromheen
  const p = R.plannen.find(q => q.soort === 'weide'), aan = p && p.gezet.filter(Boolean).length >= p.gezet.length * .5 ? p.id : 0; if ((R.hek || 0) === aan) return; R.hek = aan; R.net.blok.fill(0);
  if (aan) for (let j = -p.vorm.d / 2 - 1; j <= p.vorm.d / 2 + 1; j++) for (let i = -p.vorm.b / 2 - 1; i <= p.vorm.b / 2 + 1; i++) R.net.blok[celVan(...wereld(p.vorm, i, j))] = 1; vergeet(R.net);
}
// ---- dieren ----
function dieren(R, dt) {
  const p = R.plannen.find(q => q.soort === 'weide'), dicht = p && p.klaar != null, H = herder(R);
  R.geiten.forEach((g, i) => {
    g.wacht -= dt; let f = .45; if (VOORAF.has(R.fase)) { if (g.wacht < 0) { g.wacht = 4 + i; const q = landing(9 + Math.sin(R.klok + i * 2) * 3, -2 + Math.cos(R.klok * .7 + i) * 1.4); g.nx = q.x; g.nz = q.z; } }
    else if (R.fase === 'storm' && R.geitenThuis) { const v = p.vorm, k = i % 2 ? 1 : -1, d = 2.9 + (i >> 1) * .3; g.nx = v.x + Math.cos(R.val) * k * d + Math.sin(R.val) * (1.4 - (i >> 1)); g.nz = v.z - Math.sin(R.val) * k * d + Math.cos(R.val) * (1.4 - (i >> 1)); f = 1.2; }
    else if (!R.geitenThuis) { const bij = i < 3 ? 'leem' : 'kastanjes', d = i < 3 ? BRONNEN[4] : KASTANJES, mee = R.zoek && R.vind[bij] != null; f = 1.5; if (mee) { g.nx = H.x - 1.5 - i * .5; g.nz = H.z + 1 + (i % 2); } else { g.nx = d.x + Math.sin(i * 2.2) * 2.2; g.nz = d.z + Math.cos(i * 2.2) * 2; } }
    else if (g.bezoek) { g.nx = g.bezoek.x; g.nz = g.bezoek.z; f = .5; }
    else if (g.wacht < 0) { g.wacht = 5 + ((i * 7 + R.klok) % 6); const v = p?.vorm; if (v && dicht) { const a = (Math.sin(R.klok * 1.3 + i * 5) * .5) * (v.b - 2.4), b = (Math.cos(R.klok * .9 + i * 3) * .5) * (v.d - 2.4), c = Math.cos(v.hoek), s = Math.sin(v.hoek); g.nx = v.x + a * c + b * s; g.nz = v.z - a * s + b * c; } else { g.nx = (v ? v.x : R.kamp.x - 6) + Math.sin(i * 1.3) * 2.2; g.nz = (v ? v.z : R.kamp.z + 5) + Math.cos(i * 1.3) * 2.2; } }
    const om = g.nx != null && omheining(R, p, g); if (om) { recht2(g, om.x, om.z, dt * Math.max(f, .9)); g.stil = false; } else if (g.nx != null) { const [ox, oz] = [g.x, g.z], was = p && erin(p, ox, oz); g.stil = Math.hypot(g.nx - g.x, g.nz - g.z) < .6 || (R.geitenThuis && Math.hypot(g.nx - g.x, g.nz - g.z) < 14 ? recht2(g, g.nx, g.nz, dt * f) : loop(R.net, g, g.nx, g.nz, dt, false, f)); if (p && p.gezet.filter(Boolean).length >= p.gezet.length * .5 && erin(p, g.x, g.z) !== was) { g.x = ox; g.z = oz; recht2(g, g.nx, g.nz, dt * f); } } // het gewone spoor loopt door de weide: dan rechtdoor, want die weg is vrij
  });
  R.honden.forEach((h, i) => { h.vrij = false; if (i === 1 && R.fase === 'uitvoeren' && !R.zoek && R.speur?.[0].fase !== 'thuis') return; if (!h.spel) h.snuffel = false; const T = R.zoek ? H : i === 0 && R.fase === 'dagmars' ? R.wie[11] : i === 0 && (ezelWerkt(R) || R.breng && R.boom) ? R.ezel : null; if (T) { h.lig = h.zit = false; h.baas = null; h.stil = loop(R.net, h, T.x + (T.stil ? 1.2 : -Math.sin(T.hoek) * -2) + i * .6, T.z + (T.stil ? .6 : Math.cos(T.hoek) * 2) + i * .5, dt, false, 1.5); return; } if (h.spel) return; if (R.fase === 'storm') h.stil = loop(R.net, h, R.schuil.x + 2 + i, R.schuil.z - 1, dt, false, 1.6); else hondRust(R, h, i, dt); });
  const e = R.ezel; e.wacht = (e.wacht || 0) - dt; if (R.breng) return brengEzel(R, dt); if (VOORAF.has(R.fase)) { e.stil = loop(R.net, e, BRONNEN[2].x + 1, BRONNEN[2].z + 1, dt, false, .7); return; } // wie kijkt, ziet waar water is
  if (ezelWerkt(R)) return; if (R.fase !== 'uitvoeren') e.last = null; e.sleept = false; if (e.wacht < 0) { e.kant = !e.kant; e.wacht = 26; } const q = e.kant ? R.bron || R.vuur : { x: R.kamp.x - 5, z: R.kamp.z - 4 }; e.stil = loop(R.net, e, q.x + 1.6, q.z - 1.2, dt, false, .6);
}
// Een geit gaat nooit door de omheining: enkel door de poort (na de storm: het gat), en anders eromheen. Geeft het tussenpunt, of niets als de weg vrij is.
function omheining(R, p, g) {
  if (!p || p.gezet.filter(Boolean).length < p.gezet.length * .5) return null; const v = p.vorm, [gx, gz] = lokaal(v, g.x, g.z), [tx, tz] = lokaal(v, g.nx, g.nz), B = v.b / 2, D = v.d / 2, bin = (x, z, m = 0) => Math.abs(x) < B + m && Math.abs(z) < D + m, naar = (x, z) => { const [X, Z] = wereld(v, x, z); return { x: X, z: Z }; }, hier = bin(gx, gz), daar = bin(tx, tz);
  if (hier !== daar) { // door de poort: eerst recht ervoor gaan staan, dan erdoor
    let [px, pz] = R.poort ? lokaal(v, R.poort.x, R.poort.z) : [0, lokaal(v, R.vuur.x, R.vuur.z)[1] > 0 ? D : -D]; const kant = B - Math.abs(px) < D - Math.abs(pz), nx = kant ? Math.sign(px) : 0, nz = kant ? 0 : Math.sign(pz); if (kant) pz = klem(pz, .7 - D, D - .7); else px = klem(px, .7 - B, B - .7); const dwars = kant ? gz - pz : gx - px, in_ = [px - nx * 1.2, pz - nz * 1.2], uit = [px + nx * 1.4, pz + nz * 1.4];
    if (Math.abs(dwars) < .35) return naar(...(hier ? uit : in_)); if (hier) return naar(...in_); return hoek(gx, gz, ...uit) || naar(...uit);
  }
  return hier ? null : hoek(gx, gz, tx, tz);
  function hoek(ax, az, bx, bz) { // loopt de rechte lijn door de weide? Dan langs de hoek die het minst omweg geeft
    const raakt = (x0, z0, x1, z1, e = .01) => { let t0 = 0, t1 = 1; for (const [q, d, m] of [[x0, x1 - x0, B + e], [z0, z1 - z0, D + e]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(q) > m) return false; continue; } const u = (-m - q) / d, w = (m - q) / d; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } return t1 - t0 > .001; }; if (!raakt(ax, az, bx, bz)) return null;
    let best = null; for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = i * (B + 1.3), z = j * (D + 1.3); if (Math.hypot(x - ax, z - az) < .5 || raakt(ax, az, x, z)) continue; const q = Math.hypot(x - ax, z - az) + Math.hypot(x - bx, z - bz) + (raakt(x, z, bx, bz) ? 12 : 0); if (!best || q < best[0]) best = [q, x, z]; } return best && naar(best[1], best[2]);
  }
}
const recht2 = (g, x, z, dt) => { const dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz), s = Math.min(d, 3 * dt); g.x += dx / d * s; g.z += dz / d * s; g.hoek = Math.atan2(dx, dz); return s === d; };

export function werkVondstenBij(R) {
  if (!R.boom) return; for (const v of VONDSTEN) {
    const g = R.gevonden[v.id], nu = R.fase === 'avond' ? 1 : R.t; let aan = v.sz.includes(R.sz) && nu >= (v.van || 0) && nu <= (v.tot || 1) && R.fase !== 'raad' && R.fase !== 'einde'; if (R.fase === 'plannen' && (v.van || VONDSTEN.indexOf(v) >= LAND)) aan = false;
    if (g == null && aan && !R.actief.has(v.id) && !v.van && [...R.actief.keys()].filter(k => R.gevonden[k] == null).length >= 2) aan = false; // nooit alles tegelijk
    if (g != null && !v.blijft && g !== R.nu) aan = false; if (g != null && v.blijft) aan = true;
    if (aan) { if (R.actief.has(v.id)) continue; if (g == null && VONDSTEN.indexOf(v) >= LAND) R.plek[v.id] = v.plek(R, R.r); const p = R.plek[v.id]; if (p && (g != null || p.zee || R.gezien(p.x, p.z))) R.actief.set(v.id, { ...p, y: p.zee ? 0 : hoogte(p.x, p.z) + (p.h || 0) }); } else R.actief.delete(v.id);
  }
}
export function vind(R, id) {
  if (R.gevonden[id] != null || !R.actief.has(id)) return null; const v = vondst(id), p = R.actief.get(id); R.gevonden[id] = R.nu; (R.nieuweVondst ||= []).push(id);
  if (id === 'raapsteen') { R.extra.push({ id, mat: 'steen', x: p.x, z: p.z, rest: 240, naam: 'de kapotte muur' }); R.vind.steen ??= R.nu; } if (id === 'zwerm') bij(R, 'honing', .4); if (id === 'zeil') { const q = stukkeZeilen(R)[0]; if (q) { q.gezet.fill(true); q.vernield = false; q.klaar = R.nu; herstelBij(R); } }
  if (id === 'wilgeit') { for (const [x, z] of route(R.net, R.vuur.x, R.vuur.z, R.plek.wilgeit?.x ?? -76, R.plek.wilgeit?.z ?? 4)) { R.net.slijt[celVan(x, z)] = 1.5; onthul(R, x, z, 8); } vergeet(R.net); } return v;
}

// Wie aan de stenen op een zeil of de touwen over het hooi werkt, haalt het nog net voor de storm: dat werk loont altijd.
function vastVoorStorm(R) { for (const p of R.plannen) if (['vast', 'net'].includes(p.soort) && p.klaar == null && !p.vernield && !p.later && (p.ploeg > 0 || p.gezet.some(Boolean))) { for (const w of R.wie) if (w.taak?.p === p) laatVallen(R, w); p.gezet.fill(true); if (p.begonnen == null) p.begonnen = R.nu; R.nieuws.push({ soort: 'deel', p, d: p.delen[0] }); maakKlaar(R, p); } }

// ---- elke tik ----
/* Het eerste seizoen begint pas te lopen als het meeste volk in het kamp is, ook als dat ver van de boot ligt. Zo maakt een verre kampplaats het eerste seizoen niet korter */
export const opWeg = R => R.fase === 'uitvoeren' && !R.nu && R.t === 0 && R.wie.filter(w => w.rol !== 'verken' && Math.hypot(w.x - R.kamp.x, w.z - R.kamp.z) > 45).length > 5;
export function stap(R, dt) {
  R.klok += dt; R.net.hoog = beekDicht(R); R.tik = (R.tik || 0) - dt; if (R.boom) ruimteBij(R);
  if (R.wacht && R.fase === 'uitvoeren') { for (const w of [...R.wie, ...R.kinderen]) w.stil = true; dieren(R, dt); return; } // er staat een vraag open (ritme.js): de tijd staat stil, de dieren niet
  if (nachtStap(R, dt)) { stemmen(R, dt); return; }
  if (R.fase === 'uitvoeren') {
    const q = opWeg(R) ? 0 : dt / SEIZOEN; R.t += q; for (const [i, w] of verzamelt(R).entries()) bij(R, w, q * perMens(R, w) * vroeg(R, i)); if (heeft(R, 'weide')) bij(R, 'kaas', q * (.06 + (R.sz === 4 ? .35 * (R.hooi || 0) : 0) + (R.sz > 2 && heeft(R, 'stal') ? .14 : 0))); if (R.savonds) bij(R, R.wijze, q * R.savonds); bij(R, '', -q * eet(R)); if (R.eten <= 0) R.welzijn.leeg += q; if (R.sz === 2) R.waterDroog += q * R.bron.d;
    afwerken(R, dt); if (R.sz === 2 && !R.stormGeweest && R.t >= STORMUUR - .035) vastVoorStorm(R);
    if (R.tik < 0 && waterBron(R).id !== R.bron.id) verdeel(R); if (R.sz === 2 && !R.stormGeweest && R.t >= STORMUUR) beginStorm(R); else if (R.t >= 1) avond(R);
  }
  if (R.fase === 'dagmars') { if (R.leest) R.wie[10].stil = R.wie[11].stil = true; else dagmars(R, dt); }
  if (R.fase === 'storm') { spoorBij(R); stormStap(R, dt); dieren(R, dt); stemmen(R, dt); return; } if (R.tik < 0) { R.tik = .5; spoorBij(R); werkVondstenBij(R); hekBij(R); if (R.schatten?.length) schatplek(R); }
  if (R.fase === 'aankomst') { R.st += dt; if (R.st > 9) { R.fase = 'dagmars'; R.mars = { rust: 6 }; } }
  if (R.fase === 'dagmars' && !R.breng && !R.ruine && PUNT.landruine) R.breng = { op: 0, n: 0, los: 0 };
  if (VOORAF.has(R.fase)) R.wie.forEach((w, i) => { if (R.fase === 'dagmars' && i > 9 || R.fase !== 'aankomst' && brengt(R, i) && brengt1(R, i, dt)) return; const B = R.bagage ??= { weg: 0, neer: [] }; if (R.fase !== 'aankomst' && i > 5 && i < 9 && (B.weg < BAGAGE || w.kant)) { const k = w.kant; pendel(R, w, landing(2.2, -.2), landing(-3.4, 2.4), dt, 2 + i % 3, 2 + i % 2, i % 2 ? 'zeil' : 'eten', 'laden', .5); if (!k && w.kant) w.last.stuk = B.weg++; if (k && !w.kant && w.stuk != null) B.neer.push(w.stuk); w.stuk = w.last?.stuk ?? null; return; } if (R.fase !== 'aankomst') return samenRust(R, w, dt); const a = i / 12 * 5; if (R.st > i * .45) w.stil = loop(R.net, w, STRAND.x + Math.cos(a) * (2.5 + i % 3), STRAND.z - 3 + Math.sin(a) * 2.4, dt, false, .7); else w.stil = true; }); // drie mensen dragen de bagage hogerop, tot alles boven ligt; de anderen wachten samen
  else if (['avond', 'raad', 'einde'].includes(R.fase)) R.wie.forEach((w, i) => { if (slaaptBuiten(R, w)) return buitenNacht(R, w); if (stapWeg(R, w, i, dt) || vertrekt(R, w, i, dt)) return; if (R.fase === 'avond') { w.af = (w.af ?? 1 + (i * 5 % 12) * .7) - dt; if (w.af > 0) { w.stil = true; return; } } avondkring(R, w, i, dt); }); // wie waar zit, hoe, en wie aan het woord is: samen.js
  else R.wie.forEach((w, i) => brengt(R, i) && brengt1(R, i, dt) ? 0 : (w.later > 0 && nogNiet(R, w, dt), slaaptBuiten(R, w)) ? buitenNacht(R, w) : (R.fase === 'uitvoeren' && futBij(R, w, dt), w.mee && w.moe && w.taak && (R.moeWerk = (R.moeWerk || 0) + dt), vertrekt(R, w, i, dt)) || w.rol === 'ziek' && ligZiek(R, w, i, dt) || ochtend(R, w, dt) ? 0 : w.later > 0 ? w.kring ? rust(R, w, dt) : (w.stil = true, w.doet = null) /* nog niet aan de beurt om te vertrekken (ochtend.js) */ : w.aan > 0 ? aanwakkeren(R, w, dt) : w.rol === 'bouw' ? werk(R, w, dt) : R.fase === 'uitvoeren' ? plicht(R, w, i, dt) : w.rol === 'geit' ? plicht(R, w, i, dt) : rust(R, w, dt));
  kinderenWekken(R, dt); speuren(R, dt); dieren(R, dt); omgang(R, dt); stemmen(R, dt / Math.max(.3, R.tempo || 1));
}

// ---- bewaren: op elk moment, ook midden in een seizoen ----
const VELD = ['aard', 'ruine', 'breng', 'over', 'gedaan', 'overVraag', 'waterVer', 'planten', 'zaden', 'twijfel', 'buikpijn', 'zwaar', 'buiten', 'uitslag', 'zaad', 'jaar', 'sz', 'nu', 't', 'klok', 'fase', 'st', 'boom', 'kamp', 'vuur', 'volgnr', 'extra', 'takNr', 'gekapt', 'gehaald', 'eten', 'eters', 'hooi', 'wijze', 'hout', 'haal', 'gezaaid', 'vis', 'waterDroog', 'natGeweest', 'val', 'omgevallen', 'valboom', 'poort', 'stapel', 'ontdekt', 'mars', 'bagage', 'mand', 'oogst', 'gewas', 'stormGeweest', 'schuil', 'vliegt', 'zoek', 'geitenThuis', 'tochtDoel', 'gemeld', 'vind', 'gevonden', 'plek', 'gezegd', 'beloftes', 'keuze', 'zorgen', 'alKlaar', 'nieuweVondst', 'speur', 'hulp', 'begin', 'verslag', 'eerst', 'balkZelf', 'feest', 'klaargezet', 'wacht', 'ritme', 'red', 'moed', 'moe', 'moeWerk', 'savonds', 'meehelp', 'schatten', 'schatplek', 'buit', 'rijk', 'natteGrond', 'groep', 'tochtPlan', 'welzijn', 'klacht', 'spoor'];

const plaats = w => [+w.x.toFixed(1), +w.z.toFixed(1)];
export function inpakken(R) {
  const o = {}; for (const k of VELD) o[k] = R[k]; o.tocht = R.tocht && { fase: R.tocht.fase === 'kijk' ? 'heen' : R.tocht.fase, naar: R.tocht.naar || R.tocht.doel, doel: R.tocht.doel, s: 0, helpt: R.tocht.helpt, rij: R.tocht.rij, wijze: R.tocht.wijze, planten: R.tocht.planten, getoond: R.tocht.getoond, ver: R.tocht.ver, buiten: R.tocht.buiten };
  o.plannen = R.plannen.map(p => { const v = { ...p.voorraad }; for (const w of R.wie) if (w.taak?.p === p) { const T = w.taak, haal = T.wat === 'haal', m = !haal ? p.delen[T.i].mat : w.last ? w.last.mat : T.bron.stapel ? T.mat : null; if (m) v[m] = (v[m] || 0) + (!haal ? 1 : w.last ? w.last.n : T.n); } /* ook wat al van de stapel af is, maar nog niet in de hand, gaat mee */ return { id: p.id, soort: p.soort, vorm: p.vorm, riet: p.riet, op: p.op, kant: p.kant, gewas: p.gewas, winst: p.winst, voorraad: v, gezet: p.gezet.map(Number).join(''), klaar: p.klaar, begonnen: p.begonnen, vernield: p.vernield, onder: p.onder, nam: p.nam, deel: p.deel, later: p.later, ploeg: p.ploeg, doel: p.doel, belofte: p.belofte, wachtOp: p.wachtOp, tekort: p.tekort, licht: p.licht, takken: p.takken, vers: p.vers, hout: p.hout }; }); /* wie takken draagt: ze liggen bij het openen weer op de grond */ o.extra = [...R.extra, ...R.wie.filter(w => w.klein?.mat === 'tak' && w.klein.vol).map((w, i) => ({ id: 'tak-op' + i, mat: 'tak', los: true, x: +w.x.toFixed(1), z: +w.z.toFixed(1), rest: w.klein.n, hout: w.klein.van.hout, vers: R.nu, naam: 'losse takken' }))];
  o.gekaptOp = R.gekapt.filter(i => PLANTEN[i]).map(i => [+PLANTEN[i].x.toFixed(1), +PLANTEN[i].z.toFixed(1)]); /* de plaats, want bij een nieuwe versie krijgen de bomen andere nummers */
  o.opweg = R.fase === 'uitvoeren' ? [...R.wie.filter(w => w.rol === 'haal' && w.kant && ezelLeider(R) !== w).map(w => [w.haal, 0]), ...(R.ezel.last && !R.breng ? [[R.ezel.last.mat, 1]] : [])] : []; /* hout dat onderweg is naar de stapel */
  o.fut = futIn(R); o.waar = [R.wie, R.kinderen, R.geiten, R.honden].map(l => l.map(plaats)); o.ezel = plaats(R.ezel);
  o.slijt = []; R.net.slijt.forEach((v, i) => { if (v > .05) o.slijt.push(i, +v.toFixed(2)); }); o.zicht = []; let v = 0, n = 0; for (const q of R.zicht) { if (q === v) n++; else { o.zicht.push(n); v = q; n = 1; } } o.zicht.push(n); return JSON.parse(JSON.stringify(o));
}
const GESCHRAPT = new Set(['haard', 'hoger', 'droogdak', 'muisvrij', 'rookrek', 'mest', 'droogrek']); // bestonden in oudere spellen; een diepere kuil wordt een trap
export function uitpakken(o) {
  const R = nieuw(o.zaad); for (const k of VELD) if (o[k] !== undefined) R[k] = o[k]; if (R.breng) brengRecht(R); if (R.bagage) R.bagage.neer = Array.from({ length: R.bagage.weg }, (_, i) => i); /* wat iemand in de hand had, ligt boven */ if (R.boom && zetPlek(R.boom, R.zaad)) { zetAard(R); herzienVinden(); } R.gekapt = o.gekaptOp ? o.gekaptOp.map(([x, z]) => PLANTEN.findIndex(p => Math.hypot(p.x - x, p.z - z) < .3)).filter(i => i >= 0) : R.gekapt.filter(i => PLANTEN[i]); R.tocht = o.tocht; R.zicht.fill(0); let k = 0, v = 0; for (const n of o.zicht) { R.zicht.fill(v, k, k + n); k += n; v ^= 1; } R.zichtV++;
  for (let i = 0; i < o.slijt.length; i += 2) R.net.slijt[o.slijt[i]] = o.slijt[i + 1]; [R.wie, R.kinderen, R.geiten, R.honden].forEach((l, i) => l.forEach((w, j) => { if (o.waar[i][j]) [w.x, w.z] = o.waar[i][j]; })); [R.ezel.x, R.ezel.z] = o.ezel;
  const weg = new Set(o.plannen.filter(q => q.soort === 'dieper' && o.plannen.some(t => t.soort === 'trap') || GESCHRAPT.has(q.soort)).map(q => q.id)); for (const id in R.gevonden) if (!vondst(id)) delete R.gevonden[id]; if (weg.has(R.eerst)) R.eerst = null; if (R.alKlaar) R.alKlaar = R.alKlaar.filter(i => !weg.has(i)); if (R.verslag) for (const k of ['klaar', 'bezig']) R.verslag[k] = R.verslag[k].filter(i => !weg.has(i));
  for (const q of o.plannen) { if (weg.has(q.id)) continue; if (q.soort === 'dieper') q.soort = 'trap'; const p = { ...q, onderweg: {}, wacht: new Set() }; R.plannen.push(p); if (SOORTEN[p.soort].op && p.soort !== 'herstel' && p.op == null) p.op = o.plannen.find(k => k.soort === SOORTEN[p.soort].op)?.id; }
  for (const p of [...R.plannen].sort((a, b) => (a.soort === 'herstel') - (b.soort === 'herstel'))) { p.delen = delenVan(p, R); p.werf = werfpunt(p, R); const g = [...p.gezet].map(c => c === '1'); p.gezet = g.length === p.delen.length ? g : p.delen.map((_, i) => p.klaar != null && !p.vernield || !!g[i]); } // pas als alles er is: een verbetering volgt het bouwwerk waar ze bij hoort
  if (R.fase === 'raad') { /* een raad van voor 26-12: hier blijven kan niet meer */ R.plekken = ['dal', 'rug']; R.beloftes = R.beloftes.filter(b => b.plek !== 'kamp'); if (R.wijs === 'kamp') R.wijs = null; }
  futUit(R, o.fut); if (!o.haal) oudHout(R); for (const [k, e] of o.opweg || []) lever(R, k, !!e); vergeet(R.net); if (R.boom) { verdeel(R); if (R.fase === 'plannen' && open(R).some(p => p.ploeg == null)) ploegen(R); } return R;
}

function oudHout(R) { // een spel van voor de houtsoorten: het gewone hout wordt wat er nog nodig is
  R.hout = Math.max(R.hout, 1); R.extra = R.extra.filter(b => b.id !== 'stapel' || (Object.assign(b, { id: 'stapel-knot', mat: 'knot', stapel: true, naam: 'de dunne palen' }), true));
  for (const p of R.plannen) { let n = p.voorraad.hout || 0; delete p.voorraad.hout; p.delen.forEach((d, i) => { if (n > 0 && !p.gezet[i] && HOUT[d.mat]) { n--; p.voorraad[d.mat] = (p.voorraad[d.mat] || 0) + 1; } }); }
}

// ---- de raad ----
// Hoe goed past een plek bij een zorg? 0 = slecht, 1 = gaat, 2 = goed.
// Het kamp wordt nooit het dorp (Thomas 26-12): de raad kiest tussen het dal en de heuvel. 'kamp' staat hier enkel nog voor bewaarde spelen die toen al gekozen hadden.
export const PLEKKEN = { kamp: { naam: 'Hier blijven' }, dal: { naam: 'Het dal' }, rug: { naam: 'De heuvel' } };
export function past(R, plek, zorg) {
  const nat = R.plannen.find(p => p.soort === 'kuil'), kuil = nat && (waterdiepte(nat.vorm.x, nat.vorm.z) < .35 || heeft(R, 'trap')) || heeft(R, 'oever'), A = aard(R).raad;
  return { kamp: { water: Math.min(2, A.water + (kuil ? 1 : 0)), wind: Math.min(2, A.wind + (heeft(R, 'muur') ? 2 : heeft(R, 'ril') ? 1 : 0)), grond: A.grond, koelte: 1, plaats: 1, zee: A.zee, droog: Math.min(2, A.droog + (heeft(R, 'geul') ? 1 : 0)) }, dal: { water: 2, wind: 1, grond: 2, koelte: 2, plaats: 2, zee: 0, droog: 0 }, rug: { water: 0, wind: 2, grond: 0, koelte: 1, plaats: 1, zee: 0, droog: 2 } }[plek][zorg];
}
export function zorgenVan(R) { // wat elk gezin belangrijk vindt, volgt uit wat ze dit jaar meemaakten. In de Bloeitijd kan de speler er al naar kijken
  const s = { water: klem(R.waterDroog / 45, 0, 1), wind: R.vliegt?.length > 1 ? .85 : .6, grond: R.gezaaid ? .45 + R.gezaaid * .4 : .2, koelte: R.plannen.some(p => p.soort === 'schaduw') ? .15 : .65, plaats: .5, droog: klem(R.natGeweest / 5, 0, .95), zee: klem(R.vis / 10, .1, .8) };
  const vrij = [0, 1, 2, 3], Z = [null, null, null, null], l = Object.entries(s).sort((a, b) => b[1] - a[1]).slice(0, 4).map(q => q[0]), wie = { zee: 0, grond: 1, water: 3, wind: 2 };
  for (const z of [...l]) if (wie[z] != null && !Z[wie[z]]) { Z[wie[z]] = z; vrij.splice(vrij.indexOf(wie[z]), 1); l.splice(l.indexOf(z), 1); } for (const z of l) Z[vrij.shift()] = z; return Z;
}
export function beginRaad(R) {
  R.zorgen ||= zorgenVan(R);
  for (const v of dorpMist(R)) ontdekPlek(R, v.id); R.plekken = ['dal', 'rug']; R.fase = 'raad'; valtNacht(R); R.beloftes = [];
}
export const MAXBELOFTE = 2; // per plek: volgend jaar zijn er maar handen voor twee grote werken
export const opPlek = (R, plek) => R.beloftes.filter(b => b.plek === plek);
export const waarde = (R, g, plek) => R.beloftes.some(b => b.gezin === g && b.plek === plek) ? 2.5 + .01 * R.beloftes.findIndex(b => b.gezin === g && b.plek === plek) /* de laatste belofte telt het zwaarst */ : past(R, plek, R.zorgen[g]);
export const plekken = R => R.plekken ||= ['dal', 'rug'];
export function steen(R, g) { const l = plekken(R); return l.reduce((b, p) => waarde(R, g, p) > waarde(R, g, b) ? p : b, l[0]); }
export const kanBeloven = (R, g, plek) => R.zorgen[g] !== 'plaats' && past(R, plek, R.zorgen[g]) < 2;
export function beloof(R, g, plek) { const i = R.beloftes.findIndex(b => b.gezin === g && b.plek === plek); if (i >= 0) { R.beloftes.splice(i, 1); return true; } if (opPlek(R, plek).length >= MAXBELOFTE || !kanBeloven(R, g, plek)) return false; R.beloftes.push({ gezin: g, plek, zorg: R.zorgen[g] }); return true; }
// Wat de raad zegt over een plek, zoals het er nu voorstaat. Zuiver: verandert niets, dus het scherm kan het vooraf tonen.
//   tegen = de gezinnen die niet willen. Eén gezin mag tegen zijn, twee niet: dan zegt de raad nee.
//   boot  = wie tegen is en het in de winter al slecht had (welzijn.leed), vertrekt liever met de boot. Blijven er dan te weinig gezinnen over, dan zegt de raad ook nee.
//   kan   = met de beloftes die je mag geven, raakt deze plek er wel door. Voor het dal klopt dat altijd: er is dus altijd minstens één plek die mag (hulp/raadproef.mjs rekent dat na).
export function raadOordeel(R, plek) {
  const mee = hier(R), wil = g => R.beloftes.some(b => b.gezin === g && b.plek === plek) || past(R, plek, R.zorgen[g]) > 0, telt = l => { const boot = l.filter(g => R.welzijn.leed[g] > 0); return { tegen: l, boot, nee: l.length > 1 || boot.length > 0 && mee.length - boot.length < ZWAARTE.gezinnen }; };
  const nul = [0, 1, 2, 3].filter(g => mee.includes(g) && past(R, plek, R.zorgen[g]) === 0), vast = nul.filter(g => !kanBeloven(R, g, plek)), los = nul.filter(g => kanBeloven(R, g, plek)).sort((a, b) => (R.welzijn.leed[b] > 0) - (R.welzijn.leed[a] > 0));
  return { ...telt([0, 1, 2, 3].filter(g => mee.includes(g) && !wil(g))), kan: !telt([...vast, ...los.slice(MAXBELOFTE)]).nee };
}
export function kiesPlek(R, plek) { // geeft per gezin { g, mee, boot }, of null als de raad nee zegt
  const o = raadOordeel(R, plek); if (o.nee) return null; R.keuze = plek; R.beloftes = R.beloftes.filter(b => b.plek === plek); const u = [0, 1, 2, 3].filter(g => !R.welzijn.weg.includes(g)).map(g => ({ g, mee: !o.tegen.includes(g), boot: o.boot.includes(g) }));
  for (const g of o.boot) { R.welzijn.weg.push(g); R.welzijn.dreigt = R.welzijn.dreigt.filter(q => q !== g); R.welzijn.kroniek.push({ nu: R.nu, wat: 'weg', gezin: g, reden: 'raad' }); } R.fase = 'einde'; return u;
}
