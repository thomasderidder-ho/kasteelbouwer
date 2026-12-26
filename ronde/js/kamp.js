// Wat je in het eerste jaar kan neerzetten: vorm (uit een gebaar), regels voor de plek, en de losse delen in bouwvolgorde.
// Een deel = één stuk dat één bewoner op zijn plaats zet. mat = waar het van gemaakt is; zonder mat is het graaf- of bindwerk.
import { hoogte, helling, inZee, inBeek, binnen, klem, toeval, totBeek, bovenWater, BUREN, BRONNEN } from './land.js';
import { GEWASSEN, STRUIK, MIX } from './eten.js';
import { BETER, HETBETER, WERKBETER, beterDelen } from './beter.js';

export const SOORTEN = {
  weide: { naam: 'Geitenweide', van: 0, max: 1, gebaar: 'vlak', uitleg: 'Een omheining, zodat de geiten niet weglopen. Zet ze naast een van de kleinere bomen. Geiten hebben schaduw nodig.' },
  afdak: { naam: 'Slaapzeil', van: 0, max: 4, gebaar: 'gebouw', b: 3.4, l: 3.6, bedden: 3, uitleg: 'Een zeil op twee palen. Er kunnen drie mensen onder slapen.' },
  kuil: { naam: 'Waterkuil', van: 0, max: 1, gebaar: 'punt', uitleg: 'Een put waar water in komt te staan. Zet hem laag en dicht bij de beek. Daar moet je het minst diep graven.' },
  oever: { naam: 'Waterplaats', van: 0, max: 1, gebaar: 'direct', uitleg: 'Een stevige rand van stenen, met treden naar het water. Je zakt niet meer weg in de modder. Water halen gaat sneller.' },
  rek: { naam: 'Voorraadrek', van: 1, max: 1, gebaar: 'gebouw', b: 1.9, l: 4.8, uitleg: 'Zes planken om eten op te bewaren. Op de grond wordt een deel van het eten slecht. We hangen er ook vis te drogen, dan blijft ze langer goed.' },
  schaduw: { naam: 'Schaduwzeil', van: 1, tot: 2, max: 1, gebaar: 'gebouw', b: 6, l: 6, uitleg: 'Een groot zeil op hoge palen. In augustus is het heel warm.' },
  hooi: { naam: 'Hooi maken', van: 1, tot: 1, max: 1, gebaar: 'gebouw', b: 3, l: 3, uitleg: 'Gras maaien en laten drogen. In de winter eten de geiten het op. Dan geven ze ook in de winter melk.' },
  mijt: { naam: 'Riet drogen', van: 1, max: 1, gebaar: 'gebouw', b: 2.2, l: 3.6, kent: 'riet', uitleg: 'Voor een dak heb je droog riet nodig. Hier ligt het te drogen, dicht bij het kamp.' },
  klieven: { naam: 'Boom in stukken', van: 3, max: 1, gebaar: 'direct', uitleg: 'De omgevallen boom wordt brandhout. Dat is genoeg voor de hele winter.' },
  hut: { naam: 'Hut', van: 3, max: 4, gebaar: 'gebouw', b: 3.8, l: 4.4, bedden: 3, uitleg: 'Een hut met dichte muren en een dak van riet. Er kunnen drie mensen slapen, ook als het regent.' },
  akker: { naam: 'Akker', van: 3, tot: 3, max: 1, gebaar: 'vlak', uitleg: 'Zaai nu, en oogst volgend jaar. Het zaad dat overblijft, eten we op.' },
  moes: { naam: 'Zomerveld', van: 0, tot: 0, max: 1, gebaar: 'vlak', uitleg: 'Een groot veld met gierst, kikkererwten en kalebassen door elkaar. Zaai nu, en oogst in augustus.' },
  oogst: { naam: 'Oogsten', van: 9, max: 1, gebaar: 'vlak', uitleg: '' },
  geul: { naam: 'Geul', van: 3, max: 3, gebaar: 'lijn', uitleg: 'Een smalle geul aan de hoge kant van een zeil of een hut. Zo loopt het regenwater eromheen.' },
  palen: { naam: 'Palen voor het dorp', van: 4, max: 2, gebaar: 'gebouw', b: 2.4, l: 4.6, uitleg: 'Straks bouwen we een dorp. Daar hebben we lange palen voor nodig. In de winter kan je bomen het best omhakken. We nemen de palen mee naar het dorp.' },
  kring: { naam: 'Zitplaatsen', van: 5, max: 1, gebaar: 'direct', uitleg: 'Rond het vuur komen twaalf zitplaatsen. Daar beslissen jullie straks samen.' },
  muur: { naam: 'Stenen muurtje', van: 1, max: 8, /* wie graag muren bouwt, mag dat (Klaus, 25 december) */ gebaar: 'lijn', uitleg: 'Een muurtje aan de kant van de wind. Erachter waait het minder en blijft het droger.' },
  ril: { naam: 'Takkenril', van: 0, max: 3, gebaar: 'lijn', uitleg: 'Een rij takken tussen paaltjes. Ze houdt de wind tegen. Alle takken die we later kappen, komen er vanzelf op.' },
  bank: { naam: 'Zitbank', van: 1, max: 4, gebaar: 'punt', kent: 'uitzicht', uitleg: 'Een boomstam om op te zitten.' },
  ...BETER,
};
export const HET = { weide: 'de omheining', afdak: 'het slaapzeil', kuil: 'de waterkuil', oever: 'de waterplaats', rek: 'het voorraadrek', schaduw: 'het schaduwzeil', klieven: 'de oude boom in stukken', mijt: 'het riet dat droogt', hooi: 'het hooi', hut: 'de hut', akker: 'de akker', moes: 'het zomerveld', oogst: 'de oogst', geul: 'de geul', muur: 'het stenen muurtje', ril: 'de takkenril', kring: 'de zitplaatsen', palen: 'de palen voor het dorp', bank: 'de zitbank', ...HETBETER };

/* De takkenril (Thomas, 26-12-2026): paaltjes geven aan waar hij komt, daartussen liggen takken. Met de eerste laag houdt hij al wat wind tegen; hij groeit met alles wat later gerooid wordt (takken.js).
   p.takken = bundels die er na de aanleg bijkwamen. laag en hoog = hoogte van de takken in meter, permeter = bundels per meter tot hij vol is */
export const RIL = { laag: .6, hoog: 1.1, permeter: 2 };
export const rilRuimte = p => Math.max(4, Math.round(lengteVan(p.vorm.punten) * RIL.permeter));
export const rilVol = p => p.klaar == null ? 0 : Math.min(1, (p.takken || 0) / rilRuimte(p));
export const rilHoog = p => RIL.laag + (RIL.hoog - RIL.laag) * rilVol(p);
const lengteVan = P => P.reduce((s, q, i) => i ? s + Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0, 0);
export const wereld = (v, lx, lz) => { const c = Math.cos(v.hoek || 0), s = Math.sin(v.hoek || 0); return [v.x + lx * c + lz * s, v.z - lx * s + lz * c]; };
export const lokaal = (v, x, z) => { const c = Math.cos(v.hoek || 0), s = Math.sin(v.hoek || 0), dx = x - v.x, dz = z - v.z; return [dx * c - dz * s, dx * s + dz * c]; };
export const isLijn = p => !!p.vorm.punten;
export const midden = p => { if (!isLijn(p)) return [p.vorm.x, p.vorm.z]; const q = p.vorm.punten; return q[q.length >> 1]; };
// De waterkuil: een brede kuil met een schuine rand, en onderin een steile put met planken.
/* rand = straal van de kuil: de enige maat om hem groter of kleiner te maken (was 4.4). Water, graafwerk en plaatskeuze hangen er niet van af */
export const KUIL = { rand: 3.1, smal: 2.3, put: 1.05, diep: 1.15 };
/* waar je de waterkuil in loopt (hoek): aan de kant van het vuur, maar niet waar de paal van de hefboom staat */
export const inloop = (v, vuur) => { if (!vuur) return .12; const a = Math.atan2(vuur.z - v.z, vuur.x - v.x); return Math.PI - Math.abs(a) < 1 ? Math.sign(a || 1) * (Math.PI - 1) : a; };
export function maat(p) { const S = SOORTEN[p.soort], v = p.vorm; return p.soort === 'kuil' ? [4.6, 4.6] : S.l ? [S.l, S.b] : v.b ? [v.b, v.d] : [1.8, 1.8]; }
function hoeken(p, extra = 0) { const [a, b] = maat(p); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => wereld(p.vorm, i * (a / 2 + extra), j * (b / 2 + extra))); }
const STEEKT = { hut: .5, afdak: .4 }; // de dakrand van een hut en de touwen van een slaapzeil komen verder dan hun plattegrond
export function overlap(p, q, speling = .3) { // twee gedraaide rechthoeken
  const A = hoeken(p, speling / 2 + (STEEKT[p.soort] || 0)), B = hoeken(q, speling / 2 + (STEEKT[q.soort] || 0));
  for (const P of [A, B]) for (let i = 0; i < 2; i++) {
    const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0], a = A.map(k => k[0] * nx + k[1] * nz), b = B.map(k => k[0] * nx + k[1] * nz);
    if (Math.max(...a) <= Math.min(...b) || Math.max(...b) <= Math.min(...a)) return false;
  }
  return true;
}
export const erin = (p, x, z, m = 0) => { const [a, b] = maat(p), [lx, lz] = lokaal(p.vorm, x, z); return Math.abs(lx) < a / 2 + m && Math.abs(lz) < b / 2 + m; };
export function langs(punten, stap) { // gelijke stappen langs een lijn: [x, z, richting]
  const uit = []; let rest = 0;
  for (let i = 1; i < punten.length; i++) {
    const [ax, az] = punten[i - 1], [bx, bz] = punten[i], d = Math.hypot(bx - ax, bz - az); let t = rest;
    while (t < d) { uit.push([ax + (bx - ax) * t / d, az + (bz - az) * t / d, Math.atan2(-(bz - az), bx - ax)]); t += stap; }
    rest = t - d;
  }
  return uit;
}
export function vanBoom(vorm, x, z) { // afstand van een punt tot de rand van een vlak
  const [lx, lz] = lokaal(vorm, x, z); return Math.hypot(Math.max(0, Math.abs(lx) - vorm.b / 2), Math.max(0, Math.abs(lz) - vorm.d / 2));
}
/* zo ver rond het kampvuur (m) staat er niets: daar zit iedereen, en ochtend en avond zijn daar te zien. Een muurtje, een geul en het schaduwzeil mogen wel */
export const VUURPLEIN = 5;
export const vanRand = (p, x, z) => { const [a, b] = maat(p), [lx, lz] = lokaal(p.vorm, x, z); return Math.hypot(Math.max(0, Math.abs(lx) - a / 2), Math.max(0, Math.abs(lz) - b / 2)); };
export const buren = R => BUREN.filter(b => b.bij === R.boom);
export function schaduwboom(R, vorm) { return buren(R).map(b => ({ ...b, d: vanBoom(vorm, b.x, b.z) })).sort((a, b) => a.d - b.d)[0]; } // de boom waar de omheining langs loopt
const HOOG = new Set(['hut', 'rek', 'mijt', 'hooi', 'palen']);
const telt = R => R.plannen.filter(p => !p.vernield && !p.los); // los = een zeil dat nu ergens anders opgehangen wordt
export const waterDragers = d => Math.max(0, Math.ceil((d - 14) / 32)); // zoveel mensen halen elke dag water als het d meter ver is
/* waar we water halen: x en z op het droge, a = de richting naar het water, d = zoveel meter tot de rand */
export function waterkant() { const { x, z } = BRONNEN[2]; for (let d = .4; d < 9; d += .2) for (let i = 0; i < 32; i++) { const a = i * .19635; if (inBeek(x + Math.sin(a) * d, z + Math.cos(a) * d)) return { x, z, a, d }; } return { x, z, a: 0, d: 1.5 }; }
export const waterdiepte = (x, z) => klem(bovenWater(x, z) / 5.2, 0, 1) * klem(totBeek(x, z) / 26, .35, 1); // 0 = water vlak onder de grond, 1 = te diep

// Geeft een korte reden terug als het niet kan, anders ''.
export function plekFout(soort, vorm, R, stil) { // stil: enkel zoeken naar een vrije plek, ook ver van het kamp
  const p = { soort, vorm }, S = SOORTEN[soort], K = R.kamp;
  if (!stil && telt(R).filter(q => q.soort === soort).length >= S.max) return soort === 'afdak' ? 'We hebben maar vier zeilen.' : soort === 'hut' ? 'Met vier hutten heeft iedereen een plaats.' : S.max === 1 ? 'Dat is er al.' : 'Meer hebben we er niet nodig.';
  if (S.gebaar === 'direct') return ''; if (S.gebaar === 'lijn' && !vorm.punten) return 'Teken een lijn.';
  const pt = isLijn(p) ? langs(vorm.punten, 1.4) : [...hoeken(p), [vorm.x, vorm.z]];
  if (isLijn(p)) { if (pt.length < 3) return 'De lijn is te kort.'; if (pt.length > 26) return 'De lijn is te lang.'; }
  for (const [x, z] of pt) {
    if (!binnen(x, z) || inZee(x, z) || hoogte(x, z) < .5) return 'Te dicht bij de zee.';
    if (inBeek(x, z)) return 'Hier loopt de beek.';
    if (!R.gezien(x, z)) return 'Hier zijn we nog niet geweest.';
  }
  for (const b of R.extra) if (b.stapel && !b.los && (stil ? Math.hypot(vorm.x - b.x, vorm.z - b.z) < 5 : (b.rest > 0 || b.mat === 'steen' && R.breng || b.mat === 'brand' && R.hout > 0) && !isLijn(p) && erin(p, b.x, b.z, 1.6))) return b.mat === 'steen' ? 'Hier liggen stenen.' : b.mat === 'tak' ? 'Hier ligt de takkenhoop.' : 'Hier ligt hout.';
  const [mx, mz] = midden(p), ver = Math.hypot(mx - K.x, mz - K.z);
  if (soort === 'weide') {
    if (Math.min(vorm.b, vorm.d) < 6 || vorm.b * vorm.d < 55) return 'Te klein. Hier passen geen vijf geiten in.';
    if (vanBoom(vorm, K.x, K.z) < 1.8) return 'Te dicht bij de oude boom. Daar slapen wij.'; const d = schaduwboom(R, vorm).d; if (d < .9) return 'Er staat een boom in de weg.'; if (d > 3.2) return 'Te ver van een boom. De geiten hebben schaduw nodig.';
  } else if (ver > 34 && soort !== 'bank' && soort !== 'kuil') return 'Te ver van het kamp.';
  if (soort === 'kuil') { if (ver > 60) return 'Te ver van het kamp.'; if (waterdiepte(vorm.x, vorm.z) > .93) return 'Te hoog. Hier zit het water te diep in de grond.'; if (helling(vorm.x, vorm.z, 4).s > .3) return 'Te steil. De kuil zou aan één kant leeglopen.'; }
  if (soort === 'bank') { const H = r => { const h = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([i, j]) => hoogte(...wereld(vorm, i, j))); return Math.max(...h) - Math.min(...h); }; if (H(1.5) > .8 || H(3) > 1.8) return 'Te steil. Hier zit je scheef.'; }
  if (soort === 'moes' && vorm.b * vorm.d < 75) return 'Te klein. Hier moet eten groeien voor twaalf mensen.'; if ((soort === 'akker' || soort === 'moes') && (Math.min(vorm.b, vorm.d) < 3 || vorm.b * vorm.d < 12)) return 'Te klein. Maak het veld groter.';
  for (const k in STRUIK) { const q = R.oogst?.[k]; if (q && soort !== 'schaduw' && (isLijn(p) ? pt.some(([x, z]) => Math.hypot(x - q.x, z - q.z) < 1) : erin(p, q.x, q.z, 1.2))) return `Hier groeit ${STRUIK[k]}. Die hebben we nodig.`; }
  if (!isLijn(p)) {
    const h = pt.map(q => hoogte(...q)), val = Math.max(...h) - Math.min(...h), [a, b] = maat(p);
    if (S.gebaar === 'gebouw' && val > (soort === 'rek' ? 1 : 1.7)) return soort === 'rek' ? 'Te steil. Aan de lage kant kan niemand bij de planken.' : 'Te steil.'; if (S.gebaar === 'vlak' && val > Math.max(a, b) * .24) return 'Te steil.';
    if (soort !== 'schaduw' && Math.hypot(vorm.x - K.x, vorm.z - K.z) < 1.4 + Math.min(a, b) / 2) return 'Hier staat de oude boom.';
    if (soort !== 'weide' && buren(R).some(q => (q.id !== R.valboom?.id || !R.omgevallen) && Math.hypot(vorm.x - q.x, vorm.z - q.z) < 2.4 + Math.min(a, b) / 2)) return 'Te dicht bij een boom. Er kan een tak op vallen.'; if (R.stapel && Math.hypot(vorm.x - R.stapel.x, vorm.z - R.stapel.z) < 2 + Math.min(a, b) / 2) return 'Hier komt het brandhout.';
    if (soort === 'schaduw' && erin(p, R.vuur.x, R.vuur.z, 1.2)) return 'Niet boven het vuur. Het zeil kan branden.';
    if (soort !== 'schaduw' && vanRand(p, R.vuur.x, R.vuur.z) < VUURPLEIN) return 'Te dicht bij het vuur. Hier zitten we samen.';
    if (soort === 'schaduw' && erin(p, K.x, K.z, .2)) return 'De stam van de oude boom staat in de weg.';
  }
  for (const q of telt(R)) {
    if (SOORTEN[q.soort].op && soort !== 'schaduw' && q.op !== p.op && q.delen.some(d => isLijn(p) ? pt.some(([x, z]) => Math.hypot(x - d.x, z - d.z) < .6) : erin(p, d.x, d.z, .2))) return 'Hier staat al iets.';
    if (q.soort === 'schaduw' && soort !== 'schaduw' && !SOORTEN[soort].op && !isLijn(p) && q.delen.some(d => d.mat !== 'zeil' && d.sy > 3 && erin(p, d.x, d.z, .1))) return 'Hier staat een paal van het schaduwzeil.';
    if (SOORTEN[q.soort].gebaar === 'direct' || (q.soort === 'schaduw') !== (soort === 'schaduw') && !HOOG.has(q.soort) && !HOOG.has(soort)) continue; // een slaapzeil past onder het schaduwzeil, een hut niet
    if (isLijn(q) && isLijn(p)) { if (q.soort === soort) { const Z = langs(q.vorm.punten, .5); if (pt.filter(([x, z]) => Z.some(([a, b]) => Math.hypot(a - x, b - z) < 1.6)).length > 2) return soort === 'muur' ? 'Hier staat al een muurtje.' : soort === 'ril' ? 'Hier ligt al een takkenril.' : 'Hier ligt al een geul.'; } continue; } // aansluiten of kruisen mag, erbovenop niet
    if (isLijn(q) || isLijn(p)) { const l = isLijn(p) ? p : q, v = l === p ? q : p; if (!isLijn(v) && langs(l.vorm.punten, 1).some(([x, z]) => erin(v, x, z, v.soort === 'hut' ? .5 : -.2))) return 'Hier staat al iets.'; continue; }
    if (overlap(p, q)) return 'Hier staat al iets.';
  }
  return '';
}

const deel = (x, y, z, ry, sx, sy, sz, t, o) => ({ x, y, z, ry, rx: 0, rz: 0, sx, sy, sz, t, laag: 0, ...o });
const TINT = { hout: .43, riet: .74, leem: .66, steen: .64, zeil: .93 };

// Welk hout een bouwwerk vraagt. Dunne palen en twijgen halen de bouwers zelf, balken moeten er al liggen: die zijn zwaar en komen van diep in het bos.
const HOUTSOORT = { hut: 'balk', palen: 'balk', kring: 'balk' };
export function delenVan(p, R) { const D = delenRuw(p, R); for (const d of D) if (d.mat === 'hout') d.mat = HOUTSOORT[p.soort] || 'knot'; return D; }
export const stukkeZeilen = R => R.plannen.filter(q => q.soort === 'afdak' && q.vernield && !(q.onder && R.plannen.some(p => p.id === q.onder && !p.vernield))); /* onder = het plan dat erop komt; wordt dat geschrapt, dan telt het zeil weer mee */ // na de storm: de palen staan er nog, het doek ligt in de buurt
/* de lijn van de omheining: een rechthoek met ronde hoeken die lichtjes buigt. op(0..1) geeft een punt, met de poort mee rond */
function weiLijn(v, zaad) {
  const { b, d } = v, r = Math.min(b, d) * .3, P = []; for (const [i, j, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 6; k++) { const a = (a0 + k / 6) * Math.PI / 2; P.push([i * (b / 2 - r) + Math.cos(a) * r, j * (d / 2 - r) + Math.sin(a) * r]); } P.push(P[0]);
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = S.at(-1);
  return t => { t = (t % 1 + 1) % 1; const s = t * T; let i = 1; while (i < S.length - 1 && S[i] < s) i++; const f = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f, w = 1 + .035 * Math.sin(t * 6.2832 * 3 + zaad * 1.7) + .02 * Math.sin(t * 6.2832 * 7 + zaad); return wereld(v, x * w, z * w); };
}
/* hoe schuin de grond loopt langs een steen die in richting a ligt: de steen kantelt mee */
export const kantel = (x, z, a) => { const c = Math.cos(a) * .5, s = Math.sin(a) * .5; return Math.max(-.45, Math.min(.45, Math.atan(hoogte(x + c, z - s) - hoogte(x - c, z + s)) * .85)); };
/* metselverband: elke laag ligt een halve steen verschoven */
export const verband = (x, z, a, l) => { const o = (l % 2 - .5) * .45; return [x + Math.cos(a) * o, z - Math.sin(a) * o]; };
function delenRuw(p, R) {
  if (p.soort === 'herstel') return p.klaar != null ? [] : stukkeZeilen(R).flatMap(q => q.delen.filter(d => d.mat === 'zeil' || d.laag === 1).map(d => ({ ...d, mat: d.laag === 1 ? null : d.mat }))).sort((a, b) => a.laag - b.laag);
  if (SOORTEN[p.soort].op) return beterDelen(p, R);
  const v = p.vorm, S = SOORTEN[p.soort], r = toeval(p.id * 7919 + 13), D = [], wr = q => (r() - .5) * q;
  // zet een deel in de eigen assen van het plan; y vanaf de grond ter plaatse of vanaf een vaste hoogte
  const zet = (lx, y, lz, dr, sx, sy, sz, mat, laag, o = {}) => { const [x, z] = wereld(v, lx, lz); D.push(deel(x, (o.vast ?? hoogte(x, z)) + y, z, (v.hoek || 0) + dr, sx, sy, sz, (o.t ?? TINT[mat] ?? .4) + wr(.08), { mat, laag, ...o })); };
  if (p.soort === 'weide') {
    // de omheining loopt rond met zachte hoeken en buigt lichtjes; elk stuk volgt de grond tussen zijn twee palen. d.lijn = de punten waar het stuk langs loopt
    const { b, d } = v, n = 2 * (Math.round(b / 2.3) + Math.round(d / 2.3)), tak = p.riet ? 'riet' : 'twijg', op = weiLijn(v, p.id);
    for (let k = 0; k < n; k++) { const L = [0, 1, 2].map(q => op((k + q / 2) / n)), [A, B] = [L[0], L[2]], hA = hoogte(...A), hB = hoogte(...B), l = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(A[1] - B[1], B[0] - A[0]), h = (hA + hB) / 2, rz = Math.atan2(hB - hA, l), mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, stuk = (x, y, z, ry, sx, sy, sz, mat, o) => D.push(deel(x, y, z, ry, sx, sy, sz, (o.t ?? TINT[mat] ?? .4) + wr(.08), { mat, laag: 0, stuk: k, ...o }));
      stuk(A[0], hA + .62, A[1], a, .16, 1.5, .16, 'hout', { rx: wr(.1) }); stuk(mx, h + .95, mz, a, l, .1, .1, 'hout', { rz: rz + wr(.04), lijn: L }); stuk(mx, h + .55, mz, a, l * .94, p.riet ? 1.15 : 1, .14, tak, { rz: rz + wr(.03), t: p.riet ? .74 : .52, lijn: L }); }
    return D;
  }
  if (p.soort === 'afdak') {
    const [L, B] = [S.l, S.b], h0 = hoogte(v.x, v.z), nok = 1.75, a = Math.atan(nok / (B - .5));
    for (const k of [-1, 1]) zet(k * (L / 2 - .2), nok / 2, B / 2 - .4, 0, .14, nok + .2, .14, 'hout', 0, { rz: k * .06 }); zet(0, nok + .05, B / 2 - .4, 0, L + .3, .13, .13, 'hout', 1, { vast: h0 });
    for (let i = 0; i < 3; i++) zet((i - 1) * L / 3, nok / 2 + .1, .15, 0, L / 3 + .02, .06, (B - .2) / Math.cos(a) * .98, 'zeil', 2, { rx: -a, vast: h0, zeil: 1 });
    for (let i = 0; i < 4; i++) zet((i - 1.5) * L / 4, .15, -B / 2 + .1, i, .42, .3, .36, null, 3, { t: .6 });
    return D;
  }
  if (p.soort === 'schaduw') {
    const h0 = hoogte(v.x, v.z); /* een paal staat nooit door een slaapzeil of rek dat er al was: dan schuift hij langs de rand van het zeil op tot hij vrij staat */
    const staat = (R?.plannen || []).filter(q => q.id < p.id && !q.vernield && !SOORTEN[q.soort].op && !isLijn(q) && q.vorm && q.soort !== 'kring'), vrij = ([a, b]) => { const [x, z] = wereld(v, a, b); return !staat.some(q => erin(q, x, z, .15)); };
    const paal = (i, j) => { for (let k = 0; k < 8; k++) for (const c of [[i * 2.7, j * (2.7 - k * .3)], [i * (2.7 - k * .3), j * 2.7]]) if (vrij(c)) return c; return [i * 2.7, j * 2.7]; };
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) zet(paal(i, j)[0], 1.9, paal(i, j)[1], 0, .15, 4, .15, 'hout', 0, { rx: j * .05, rz: -i * .05 });
    for (let i = 0; i < 4; i++) zet((i - 1.5) * 1.4, 3.72 - (i % 3 ? .22 : 0), 0, 0, 1.42, .05, 5.5, 'zeil', 1, { vast: h0, rz: [-.2, -.05, .05, .2][i], zeil: 1 }); return D;
  }
  if (p.soort === 'kuil') {
    const n = 6 + Math.round(waterdiepte(v.x, v.z) * 12); for (let i = 0; i < n; i++) { const a = 2.2 + (i / n - .5) * 2.3, q = KUIL.rand + .1 + (i % 3) * .4; zet(Math.cos(a) * q, .1 + (i % 2) * .08, Math.sin(a) * q, a * 3, 1.05, .3, .85, null, 0, { t: .42, wal: 1 }); } // de uitgegraven aarde ligt op een wal aan één kant
    for (let l = 0; l < 3; l++) for (const [x, z, a] of [[0, .8, 0], [.8, 0, 1.5708], [0, -.8, 0], [-.8, 0, 1.5708]]) zet(x, .16 + l * .3 - KUIL.diep - .55, z, a, 1.75, .27, .16, 'hout', 1 + l, { vast: hoogte(v.x, v.z), t: .5 }); zet(-1.9, .3, 0, 0, .2, 3.6, .2, 'hout', 5, { vast: hoogte(v.x, v.z), t: .4 }); return D;
  }
  if (p.soort === 'rek') {
    const h0 = hoogte(v.x, v.z); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) zet(i * 2.08, 1.1, j * .43, 0, .12, 2.3, .12, 'hout', 0);
    for (let l = 0; l < 6; l++) for (const j of [-.22, .22]) zet(l < 3 ? -1.35 : .11, .36 + l % 3 * .54, j, 0, 1.55, .06, .42, 'hout', 1 + l, { vast: h0, t: .5 });   // twee vakken van drie leggers, niet hoger dan een mens kan reiken
    for (let i = 0; i < 4; i++) zet((i - 1.5) * 1.19, 2.75, 0, 0, 1.2, .95, 1.9, 'riet', 8, { vast: h0 }); return D;
  }
  if (p.soort === 'mijt') { for (const k of [-1.2, 1.2]) zet(k, .12, 0, 0, .2, .24, 2, 'hout', 0); for (let l = 0; l < 4; l++) for (let i = 0; i < 6 - l; i++) zet(0, .42 + l * .38, (i - (5 - l) / 2) * .38, 0, 3.3, .36, .36, 'riet', 1 + l); return D; }
  if (p.soort === 'palen') { for (const k of [-1.5, 1.5]) zet(k, .12, 0, 0, .2, .24, 2.2, 'hout', 0); for (let l = 0; l < 2; l++) for (let i = 0; i < 6 - l; i++) zet(wr(.3), .36 + l * .24, (i - (5 - l) / 2) * .28, 0, 4.2, .25, .26, 'hout', 1 + l, { t: .6 }); return D; }
  if (p.soort === 'hooi') { for (const k of [-.8, 0, .8]) zet(k, .1, 0, 0, .14, .18, 2.6, 'hout', 0); for (let l = 0; l < 6; l++) for (let i = 0; i < 6 - l; i++) { const a = i / Math.max(1, 6 - l) * 6.283 + l, q = (1.15 - l * .22) * (l === 5 ? 0 : 1); zet(Math.cos(a) * q, .42 + l * .4, Math.sin(a) * q, -a, 1.25 - l * .08, .5, 1.1 - l * .06, 'gras', 1 + l, { rz: wr(.2), t: .76 }); } return D; } // een ronde hoop, naar boven toe smaller
  if (p.soort === 'oever') { const W = waterkant(), op = (d, k) => [W.x + Math.sin(W.a) * d + Math.cos(W.a) * k, W.z + Math.cos(W.a) * d - Math.sin(W.a) * k], leg = (d, k, y, sx, sy, sz, mat, laag, o) => { const [x, z] = op(d, k); D.push(deel(x, hoogte(x, z) + y, z, W.a + wr(.12), sx + wr(.1), sy, sz, (TINT[mat] ?? .4) + wr(.08), { mat, laag, ...o })); };
    for (let i = 0; i < 4; i++) for (const k of [-.35, .35]) leg(W.d - .7 - i * .6, k, .05, .68, .2, .56, 'steen', 0); /* vlakke stenen tot aan het water */
    for (let i = 0; i < 7; i++) leg(W.d - .1, (i - 3) * .52, .12, .5, .36, .44, 'steen', 1); /* de rand */
    for (const k of [-1.7, 1.7]) leg(W.d - .5, k, .5, .1, 1.1, .1, 'knot', 2); leg(W.d - .5, 0, 1, 3.5, .09, .09, 'knot', 2); /* om een kruik aan te hangen */ return D; }
  if (p.soort === 'kring') { for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 6.283, x = R.vuur.x + Math.cos(a) * 6.3, z = R.vuur.z + Math.sin(a) * 6.3; D.push(deel(x, hoogte(x, z) + .22, z, -a, .55, .5, 1.5, .5 + wr(.1), { mat: i % 3 ? 'hout' : 'steen' })); } return D; }
  if (p.soort === 'klieven') { const bx = R.stapel.x, bz = R.stapel.z; for (let l = 0; l < 5; l++) for (let i = 0; i < 8 - l % 2; i++) { const u = (i + (l % 2) * .5 - 3.5) * .5, x = bx + Math.sin(R.val) * u, z = bz + Math.cos(R.val) * u; D.push(deel(x, hoogte(bx, bz) + .2 + l * .36, z, R.val + Math.PI / 2 + wr(.05), .95 + wr(.15), .33, .44, .5 + wr(.18), { mat: 'stam', laag: l })); } return D; }
  if (p.soort === 'bank') { const h = hoogte(v.x, v.z); zet(-.7, .18, 0, 0, .35, .4, .5, 'hout', 0); zet(.7, .18, 0, 0, .35, .4, .5, 'hout', 0); zet(0, .5, 0, 0, 2.2, .24, .42, 'hout', 1, { vast: h }); return D; }
  if (p.soort === 'akker' || p.soort === 'moes' || p.soort === 'oogst') {
    const st = p.soort === 'oogst';
    const n = Math.max(1, Math.floor(v.d / 1.4)), m = Math.max(1, Math.round(v.b / 2.4)); for (let j = 0; j < n; j++) for (let k = 0; k < m; k++) { const i = j % 2 ? m - 1 - k : k, [x, z] = wereld(v, (i + .5) / m * v.b - v.b / 2, (j + .5) / n * v.d - v.d / 2), g = helling(x, z), c = Math.cos(v.hoek), s = Math.sin(v.hoek); D.push(deel(x, hoogte(x, z) + (st ? .1 : .05), z, v.hoek, v.b / m + .02, .24, st ? .6 : 1.02, (st ? .78 : .4) + wr(.06), { mat: null, gewas: 1, wat: p.gewas === 'mix' ? MIX[Math.min(2, Math.floor(k / m * 3))] : p.gewas, rz: Math.atan(g.gx * c - g.gz * s), rx: -Math.atan(g.gx * s + g.gz * c) })); } return D;
  }
  if (p.soort === 'geul') { for (const [x, z, a] of langs(v.punten, 1.2)) { D.push(deel(x, hoogte(x, z) + .04, z, a, 1.28, .1, .6, .3 + wr(.04), { mat: null })); D.push(deel(x + Math.sin(a) * .55, hoogte(x, z) + .14, z + Math.cos(a) * .55, a, 1.2, .26, .4, .46 + wr(.06), { mat: null })); } return D; }
  if (p.soort === 'ril') { /* om en om een paaltje links en rechts (rechte takken), dan de eerste laag takken */ langs(v.punten, 1).forEach(([x0, z0, a], i) => { const k = i % 2 ? .42 : -.42, x = x0 + Math.sin(a) * k, z = z0 + Math.cos(a) * k; D.push(deel(x, hoogte(x, z) + .5, z, a, .08, 1.5 + wr(.2), .08, .42 + wr(.1), { mat: 'tak', laag: 0, paal: 1, rx: wr(.1), rz: wr(.1) })); });
    for (const [x, z, a] of langs(v.punten, 1.1)) D.push(deel(x + wr(.1), hoogte(x, z) + RIL.laag / 2, z + wr(.1), a + wr(.25), 2 + wr(.4), RIL.laag, .66 + wr(.1), .5 + wr(.14), { mat: 'tak', laag: 1, rz: kantel(x, z, a) })); return D; }
  if (p.soort === 'muur') { const pl = langs(v.punten, .9); for (let i = 0; i < pl.length; i += 5) for (let l = 0; l < 3; l++) for (const [x0, z0, a] of pl.slice(i, i + 5)) { const [x, z] = verband(x0, z0, a, l); D.push(deel(x + wr(.1), hoogte(x, z) + .15 + l * .27, z + wr(.12), a + wr(.16), 1.02 + wr(.26), .3, .56 - l * .08 + wr(.12), .62 + wr(.18), { mat: 'steen', laag: 0, rz: kantel(x, z, a) })); } return D; }

  // gesloten hut: palen, vlechtwerk, leem, spanten, riet
  const [L, B] = [S.l, S.b], vl = Math.max(...hoeken(p).map(q => hoogte(...q))) - .1, wand = 1.55, st = 2.05, hk = Math.atan(st / (B / 2)), sch = (B / 2 + .5) / Math.cos(hk), H = (lx, y, lz, dr, sx, sy, sz, mat, laag, o) => zet(lx, y, lz, dr, sx, sy, sz, mat, laag, { vast: vl, ...o });
  const rand = []; for (let i = 0; i < 4; i++) rand.push([(i + .5) * L / 4 - L / 2, B / 2, 0, L / 4]); for (let i = 0; i < 3; i++) rand.push([L / 2, B / 2 - (i + .5) * B / 3, 1.5708, B / 3]); for (let i = 3; i >= 0; i--) rand.push([(i + .5) * L / 4 - L / 2, -B / 2, 0, L / 4]); for (let i = 0; i < 3; i++) rand.push([-L / 2, B / 2 - (i + .5) * B / 3, 1.5708, B / 3]);
  for (const [i, j] of [[-1, 1], [0, 1], [1, 1], [1, -1], [0, -1], [-1, -1]]) H(i * L / 2, wand / 2 - .2, j * B / 2, 0, .17, wand + .7, .17, 'hout', 0);
  rand.forEach(([x, z, a, l], i) => { if (i === 2) return; H(x, wand / 2 - .1, z, a, l * .97, wand + .2, .1, 'twijg', 1, { t: .56, rz: wr(.03) }); });
  rand.forEach(([x, z, a, l], i) => { if (i === 2) return; H(x, wand * .48, z, a, l, wand * 1.02, .2, 'leem', 2); });
  for (const x of [-L / 2, 0, L / 2]) for (const k of [-1, 1]) H(x, wand + st / 2 - .05, k * B / 4, 0, .13, .13, sch, 'hout', 4, { rx: k * hk }); H(0, wand + st, 0, 0, L + .4, .14, .14, 'hout', 5);
  for (let l = 0; l < 3; l++) for (let i = 0; i < 3; i++) for (const k of [-1, 1]) { const u = (l + .5) / 3; H((i + .5) * (L + .5) / 3 - (L + .5) / 2, wand + st * u + .12 - .15, k * (B / 2 + .3) * (1 - u), 0, (L + .5) / 3 * .98, .2, sch / 3 + .16, 'riet', 6 + l, { rx: k * (hk - .08), rz: wr(.03) }); }
  H(0, wand + st + .1, 0, 0, L + .6, .22, .5, 'riet', 9, { t: .66 });
  return D;
}

export const LADING = { steen: 7, knot: 13, twijg: 16, balk: 2, riet: 16, leem: 13, zeil: 6, stam: 5, gras: 2, tak: 4 };
export const lading = (p, m) => LADING[m] * (m === 'steen' ? { muur: 2, oever: 3 }[p.soort] || 1 : m === 'tak' ? 2.5 : 1); // aan het water liggen veel stenen; voor een muurtje rapen ze ook de losse stenen onderweg: zo kost het ongeveer de helft
export const EZELLAST = { knot: 30, twijg: 40, balk: 10 }; // zoveel stukken brengt de ezel per keer
export const BRAND = { mens: .12, ezel: .4, seizoen: [.5, .5, .5, 1, 2, 1] }; // brandhout, geteld in seizoenen: wat één keer dragen oplevert, en wat het vuur per seizoen opbrandt
// Seconden werk per deel. Dit is de knop voor het evenwicht tussen werk en mensen: meet met automatische spelers (proef.mjs) voor je eraan draait.
export const WERK = { oogst: 4.5, muur: .6, ril: .3, kuil: 2.4, oever: 3, mijt: 3.5, hooi: 6, klieven: 1.8, geul: 1.2, weide: 1.1, afdak: 1.6, hut: .6, rek: 4.5, schaduw: 9, kring: 9, palen: 9, veld: 1.25, rest: 2.2, ...WERKBETER };
export const ZWAAR = 1.35; // alles samen zwaarder of lichter. Bij 1,35 krijgt wie alles wil ongeveer driekwart af, en wie enkel het nodige bouwt bijna alles.
export const ZETTIJD = p => ZWAAR * (p.soort !== 'oogst' && p.gewas ? GEWASSEN[p.gewas].werk * WERK.veld : p.soort === 'oogst' ? WERK.oogst * Math.min(1, 10 / Math.max(1, p.delen?.length || 1)) : (WERK[p.soort] || WERK.rest) * (p.licht ? .5 : 1));
export const bedden = p => p.klaar != null && !p.vernield ? SOORTEN[p.soort].bedden || 0 : 0;
export function werfpunt(p, R) { // waar het materiaal komt te liggen: aan de kant van het vuur
  if (SOORTEN[p.soort].gebaar === 'direct') { const d = p.delen[0] || p.vorm; return [d.x + 1.3, d.z + 1.3]; }
  const [x, z] = midden(p); if (isLijn(p)) return p.vorm.punten[0].slice();
  const [a, b] = maat(p); let best = null;
  for (const [lx, lz] of [[0, b / 2 + 1.5], [0, -b / 2 - 1.5], [a / 2 + 1.5, 0], [-a / 2 - 1.5, 0]]) { const [wx, wz] = wereld(p.vorm, lx, lz), d = Math.hypot(wx - R.vuur.x, wz - R.vuur.z) + (hoogte(wx, wz) < .5 ? 99 : 0) + Math.abs(hoogte(wx, wz) - hoogte(x, z)) * 2; if (!best || d < best[0]) best = [d, wx, wz]; }
  return [best[1], best[2]];
}
