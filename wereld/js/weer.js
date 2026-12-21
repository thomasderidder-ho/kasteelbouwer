/* Kasteelbouwer – het weer (spoor 1, gedeeld met het spel). Pure data, geen three.js, draait ook in node.
   Eén bron voor beeld en simulatie: klimaat per eiland, jaartype, een reeks dagen per seizoen, weertekens,
   en wat het weer met het land doet (bodemvocht, sneeuw, hoogwater, slib, bronnen).

   Seizoenen tellen zoals de wereld: 0 lente, 1 zomer, 2 herfst, 3 winter. Het spel begint in de herfst: SEIZOEN_SPEL[spel] = wereld.
   Temperaturen zijn 'aan de kust' in °C; de berg is tot 14 °C kouder (alsof de top ~1400 m hoog is; de wereld is in hoogte samengedrukt).
   Bronnen voor de keuzes: algemene kennis van het Middellandse-Zeeklimaat (winterregen, droge zomer, meltemi/tramontana uit het noorden,
   scirocco/libeccio uit het zuiden met regen of stof), weerspreuken (Wikipedia 'Weather lore': halo om zon of maan door ijskristallen
   in hoge bewolking kondigt vaak binnen 1-2 dagen een front aan; avondrood = hoge druk in het westen), plotse vloedgolven in droge beddingen. */
import { K, bronZekerheid } from './world.js';

export const SEIZOEN_SPEL = [2, 3, 0, 1];
export const SEIZOEN_NAAM = ['lente', 'zomer', 'herfst', 'winter'];
// zes seizoenen van het mediterrane jaar (Thomas 21 dec): het jaar begint met het zaaien na de eerste regens.
// De weerkansen blijven per week over het jaar lopen (de vier klimaattabellen dekken samen de 48 weken); de naam, het licht en de
// muziek volgen deze zes. mo = maand 0 (januari) .. 11, mag een kommagetal zijn.
export const ZES = ['Zaaitijd', 'Regentijd', 'Bloeitijd', 'Groeitijd', 'Oogsttijd', 'Droge tijd'];
export const ZES_MAANDEN = ['oktober–november', 'december–januari', 'februari–maart', 'april–mei', 'juni–juli', 'augustus–september'];
export const zesFrac = mo => ((((mo - 9) % 12) + 12) % 12) / 2;   // 0..6 doorlopend: 0 = begin oktober
export const zesVan = mo => Math.floor(zesFrac(mo)) % 6;
export const DAGEN = 12;                       // dagen per seizoen (een dag staat voor ongeveer een week)
export const T_DAG = { helder: 0, bewolkt: -1, mist: -1, hitte: 7, wind: -2, regen: -3, stortregen: -4, onweer: -2, storm: -4, vorst: -8, sneeuw: -7 };
export const TYPES = ['helder', 'bewolkt', 'mist', 'hitte', 'wind', 'regen', 'stortregen', 'onweer', 'storm', 'vorst', 'sneeuw'];
export const TYPE_NAAM = { helder: 'helder', bewolkt: 'bewolkt', mist: 'mist in de dalen', hitte: 'hitte', wind: 'harde wind', regen: 'regen', stortregen: 'stortregen', onweer: 'onweer', storm: 'storm', vorst: 'vorst', sneeuw: 'sneeuw' };
// jaartypes zoals het spel ze kent (eco.js P.weer), met de regenfactor
export const JAARTYPE = { kans: { normaal: .58, nat: .16, droog: .19, droogte: .07, blijft: .35 }, regen: { nat: 1.3, normaal: 1, droog: .65, droogte: .35 } };

const rng = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// basiskansen per seizoen (vóór eiland en jaar): de winterregen, de droge zomer met meltemi, de herfst met onweer en de eerste stormen
const BASIS = [
  { helder: .36, bewolkt: .2, mist: .08, hitte: .02, wind: .1, regen: .16, stortregen: .03, onweer: .03, storm: .02, vorst: 0 },
  { helder: .52, bewolkt: .05, mist: .02, hitte: .22, wind: .14, regen: .015, stortregen: .005, onweer: .02, storm: 0, vorst: 0 },
  { helder: .3, bewolkt: .14, mist: .08, hitte: .04, wind: .08, regen: .19, stortregen: .07, onweer: .07, storm: .05, vorst: 0 },
  { helder: .22, bewolkt: .17, mist: .07, hitte: 0, wind: .1, regen: .24, stortregen: .06, onweer: .02, storm: .13, vorst: .03 },
];
const T_KUST = [17, 26, 20, 11];             // gemiddelde dagtemperatuur aan de kust
const T_TYPE = { helder: 0, bewolkt: -1, mist: -1, hitte: 7, wind: -2, regen: -3, stortregen: -4, onweer: -2, storm: -4, vorst: -8, sneeuw: -7 };
const NAT = new Set(['regen', 'stortregen', 'onweer', 'storm', 'sneeuw']);
// windrichting in graden waar de wind VANDAAN komt (0 = noord, 90 = oost)
const WIND = { helder: [330, .2], bewolkt: [250, .3], mist: [200, .05], hitte: [170, .35], wind: [10, .7], regen: [230, .45], stortregen: [220, .6], onweer: [240, .5], storm: [225, .95], vorst: [20, .25], sneeuw: [350, .5] };
const MM = { regen: [5, 14], stortregen: [30, 75], onweer: [12, 40], storm: [18, 45], sneeuw: [8, 22], mist: [0, .3] };

/* ---------- het klimaat van een eiland ---------- */
export function klimaat(w) {
  const k = w.karakter || { regen: 1, relief: 1, grootte: 1, gesteente: 'gemengd' };
  const klim = {
    regen: k.regen, relief: k.relief || 1,
    koud: .8 + .4 * (k.relief || 1) / 1.3,           // hoge eilanden hebben koudere toppen
    bergRegen: .35 + .3 * (k.relief || 1),            // stuwing: de berg vangt meer regen
    kustT: T_KUST.map(t => t + (k.regen < .7 ? 1 : k.regen > 1.2 ? -1 : 0)),
    seizoen: BASIS.map(b => {
      const o = { ...b };
      for (const t of ['regen', 'stortregen', 'onweer', 'storm']) o[t] *= .55 + .45 * k.regen;   // een droog eiland heeft minder regendagen, en lichtere regen (zie mm)
      o.hitte *= 1 + (1 - k.regen) * .8; o.mist *= .6 + .5 * k.regen;
      return o;
    }),
  };
  // verwachte regen per seizoen in een gewoon jaar: gemeten over 80 proefseizoenen, zodat regenFactor 1 echt het gemiddelde is
  klim.verwacht = [0, 1, 2, 3].map(sz => { let t = 0; for (let j = 0; j < 80; j++) for (const d of seizoenDagen(klim, 7331 + j, j, sz, 'normaal')) t += d.regen; return t / 80; });
  return klim;
}

/* ---------- het jaartype (zelfde categorieën en volharding als het spel) ---------- */
export function jaarType(klim, seed, jaar, vorig = 'normaal') {
  const R = rng(seed * 977 + jaar * 131 + 7), J = JAARTYPE.kans, x = R();
  const droog = klim.regen < .8 ? 1.3 : klim.regen > 1.2 ? .75 : 1;   // een droog eiland heeft vaker droge jaren
  if ((vorig === 'droog' || vorig === 'droogte') && R() < J.blijft) return R() < .3 ? 'droogte' : 'droog';
  const pd = J.droogte * droog, pdr = J.droog * droog, pn = J.nat / droog;
  return x < pd ? 'droogte' : x < pd + pdr ? 'droog' : x < pd + pdr + pn ? 'nat' : 'normaal';
}

/* ---------- de dagen van een seizoen ---------- */
// elke dag: { dag, seizoen, type, naam, regen (mm), wind: { richting, kracht 0..1, bft }, temp (°C aan de kust), sneeuwgrens (0..1 van de hoogte),
//             mist (0..1), vorst (bool), tekens: [{ teken, betekent, klopt }] = wat je die avond ziet over morgen }
export function seizoenDagen(klim, seed, jaar, seizoen, jt = 'normaal', vorigeDag = null) {
  const R = rng(seed * 7919 + jaar * 97 + seizoen * 13 + 1), P = { ...klim.seizoen[seizoen] }, f = JAARTYPE.regen[jt];
  for (const t of ['regen', 'stortregen', 'onweer', 'storm']) P[t] *= .35 + .65 * f;   // een droog jaar: minder regendagen én minder regen per dag
  if (f < 1) P.hitte *= 1 + (1 - f);
  const mmF = Math.sqrt(f * (.5 + .5 * klim.regen));
  const tot = Object.values(P).reduce((a, b) => a + b, 0);
  const pick = () => { let x = R() * tot; for (const [t, p] of Object.entries(P)) { x -= p; if (x <= 0) return t; } return 'helder'; };
  const dagen = []; let prev = vorigeDag ? vorigeDag.type : null, kou = 0;
  for (let d = 0; d < DAGEN; d++) {
    // weer blijft hangen: een front duurt een paar dagen, na een storm klaart het op of blijft het winderig
    let t = prev && R() < (NAT.has(prev) ? .42 : .5) && prev !== 'storm' ? prev : pick();
    if (prev === 'storm' && R() < .6) t = R() < .5 ? 'wind' : 'helder';
    if (prev === 'stortregen' && t === 'stortregen' && R() < .5) t = 'regen';
    if (t === 'sneeuw') t = 'regen';
    // koudegolf in de winter (soms ook vroeg in de lente): noordelijke lucht, sneeuw tot laag
    if (seizoen === 3 && kou === 0 && R() < .06) kou = 2 + Math.floor(R() * 3);
    if (seizoen === 0 && d < 3 && R() < .05) kou = 2;
    let temp = klim.kustT[seizoen] + T_TYPE[t] + (R() - .5) * 3;
    if (kou > 0) { temp -= 5 + R() * 2.5; kou--; if (t === 'hitte') t = 'helder'; }
    // sneeuwgrens: waar de lucht onder ~1,5 °C zakt (0 = kust, 1 = top)
    const sg = Math.max(0, Math.min(1.2, (temp - 1.5) / (14 * klim.koud)));
    if (NAT.has(t) && sg < .55) t = 'sneeuw';
    if (t === 'helder' && seizoen === 3 && temp < 5) t = 'vorst';
    const [lo, hi] = MM[t] || [0, 0], regen = (lo + R() * (hi - lo)) * mmF;
    const [wr, wk] = WIND[t], kracht = Math.min(1, Math.max(0, wk + (R() - .5) * .2 + (seizoen === 1 && t === 'wind' ? .1 : 0)));
    dagen.push({ dag: d, seizoen, jaar, jaarType: jt, type: t, naam: TYPE_NAAM[t], regen: +regen.toFixed(1), wind: { richting: (wr + (R() - .5) * 40 + 360) % 360, kracht, bft: Math.round(kracht * 11) },
      temp: +temp.toFixed(1), sneeuwgrens: +sg.toFixed(2), mist: t === 'mist' ? .8 + R() * .2 : t === 'regen' || t === 'bewolkt' ? .2 : seizoen === 2 || seizoen === 3 ? .15 * R() : 0, vorst: temp < 3, tekens: [] });
    prev = t;
  }
  // weertekens: wat je de avond ervoor ziet; ongeveer 70 % klopt, soms misleidt een teken
  for (let d = 0; d < DAGEN; d++) { const morgen = dagen[d + 1]; if (morgen) dagen[d].tekens = tekensVoor(dagen[d], morgen, R); }
  return dagen;
}

const TEKENS = {
  nat: [['Een kring om de maan', 'Hoge ijswolken komen voor een regenfront uit. Vaak regen binnen een of twee dagen.'],
    ['Zwaluwen vliegen laag over het water', 'Bij vochtige, zware lucht vliegen de insecten laag, en de zwaluwen jagen erop.'],
    ['Een wolkenkap op de bergtop', 'Vochtige lucht stijgt tegen de berg op en koelt af. De wind brengt regen mee.'],
    ['Geluiden dragen ver, de geiten zoeken de stal', 'Vochtige, stille lucht voor een front draagt het geluid ver.']],
  storm: [['Lange deining tegen de rotsen, terwijl het nog windstil is', 'Golven van een verre storm komen vóór de wind aan.'],
    ['Een rode morgenlucht en snel jagende wolken', 'Ochtendrood: het mooie weer trekt weg naar het oosten, de storm komt uit het westen.']],
  onweer: [['Torenhoge stapelwolken in de middag, drukkend warm', 'Warme, vochtige lucht stijgt hoog op: kans op onweer.']],
  helder: [['Avondrood boven zee', 'Droge lucht en hoge druk in het westen: morgen meestal mooi.'], ['Zware dauw op het gras in de ochtend', 'Heldere, stille nachten koelen af: het blijft droog.']],
  hitte: [['Een gele, stoffige waas uit het zuiden', 'De scirocco brengt woestijnstof en hitte.']],
  vorst: [['Een heldere, windstille sterrenhemel in de winter', 'Zonder wolken ontsnapt de warmte: vannacht vriest het.']],
  wind: [['Strepen van vederwolken uit het noorden', 'Hoge wind kondigt de noordenwind aan (meltemi of tramontana).']],
};
function soortVan(t) { return NAT.has(t) ? (t === 'storm' ? 'storm' : t === 'onweer' ? 'onweer' : 'nat') : t === 'hitte' ? 'hitte' : t === 'vorst' ? 'vorst' : t === 'wind' ? 'wind' : 'helder'; }
function tekensVoor(vandaag, morgen, R) {
  const echt = soortVan(morgen.type);
  if (echt === 'helder' && R() < .5) return [];                     // gewone dagen geven niet altijd een teken
  const klopt = R() < .7, soort = klopt ? echt : ['nat', 'helder', 'wind', 'hitte'].filter(s => s !== echt)[Math.floor(R() * 3)];
  const lijst = TEKENS[soort] || TEKENS.helder, [teken, betekent] = lijst[Math.floor(R() * lijst.length)];
  return [{ teken, betekent, wijst: soort, klopt }];
}

/* ---------- een typische dag (voor de stilstaande speltijd: het leven loopt door) ---------- */
export function typischeDag(klim, seed, seizoen, nr = 0) {
  return seizoenDagen(klim, seed, 999 + nr, seizoen, 'normaal')[nr % DAGEN];
}
// het verloop van een dag per uur: hoeveel het regent, hoe bewolkt, mist, wind (voor beeld en geluid)
export function dagVerloop(dag, uur) {
  const t = dag.type, h = uur;
  let regen = 0, wolk = { helder: .05, bewolkt: .7, mist: .4, hitte: .1, wind: .25, regen: .85, stortregen: 1, onweer: .5, storm: 1, vorst: .05, sneeuw: .9 }[t] ?? .2;
  if (t === 'regen') regen = .45 + .25 * Math.sin(h * .9);
  if (t === 'stortregen') regen = .8 + .2 * Math.sin(h * .7);
  if (t === 'storm') regen = .6 + .3 * Math.sin(h * 1.3);
  if (t === 'sneeuw') regen = .5;
  if (t === 'onweer') { const k = Math.max(0, 1 - Math.abs(h - 16) / 3); regen = k; wolk = .3 + .7 * k; }  // middagonweer
  const mist = t === 'mist' ? Math.max(0, 1 - Math.max(0, h - 7) / 4) : dag.mist * Math.max(0, 1 - Math.abs(h - 7) / 3);
  return { regen: Math.max(0, Math.min(1, regen)), wolk, mist, wind: dag.wind.kracht, onweer: t === 'onweer' ? regen > .4 : t === 'storm' && regen > .7, sneeuwt: t === 'sneeuw' && regen > .2 };
}

/* ---------- wat het weer met het land doet ---------- */
// per cel: vocht (bodemvocht 0..1), sneeuw (0..1, ~0,5 m bij 1), water (overstroming 0..1), slib (vers slib 0..1), keren (hoe vaak overstroomd)
// plus het eiland: grondwater (traag), hoogwater (snel), bronnen die lopen of droogvallen
export function landState(w) {
  const N = w.N, nb = w.nb, vi = new Float32Array(N), noord = new Float32Array(N), geruimd = new Uint8Array(N);
  // dalindex: hoe diep ligt een cel onder haar omgeving (straal 3) en hoeveel water verzamelt ze: ingesneden dalen houden vocht en sneeuw vast
  let accMax = 1; for (let i = 0; i < N; i++) accMax = Math.max(accMax, w.acc[i]);
  for (let i = 0; i < N; i++) { if (w.kind[i] === K.ZEE) continue;
    let s = 0, n = 0; const q = [i], seen = new Set(q);
    for (let k = 0; k < q.length; k++) { const c = q[k]; s += w.hm[c]; n++; if (k > 36) continue; for (const j of nb[c]) if (!seen.has(j) && w.kind[j] !== K.ZEE) { seen.add(j); q.push(j); } }
    vi[i] = Math.max(0, Math.min(1, (s / n - w.hm[i]) / 5 + Math.log2(1 + w.acc[i]) / 20));
    noord[i] = Math.max(0, w.aspectN ? w.aspectN[i] : 0); }
  // paden rond de dorpen worden geruimd (tot ~14 cellen van de put), pleinen en hoven ook; verder het land in niet
  const dist = new Int16Array(N).fill(999), q = [];
  for (const v of w.villages || []) { if (v.well >= 0) { dist[v.well] = 0; q.push(v.well); } }
  for (let k = 0; k < q.length; k++) { const i = q[k]; if (dist[i] >= 14) continue; for (const j of nb[i]) if (dist[j] > dist[i] + 1 && w.kind[j] !== K.ZEE) { dist[j] = dist[i] + 1; q.push(j); } }
  for (let i = 0; i < N; i++) if (dist[i] <= 14 && (w.kind[i] === K.PAD || w.kind[i] === K.PLEIN || w.kind[i] === K.HOF || w.kind[i] === K.DORS || (w.path && w.path[i] >= 3))) geruimd[i] = 1;
  // overstromingsvlakte: hoe hoog ligt een cel boven de dichtstbijzijnde rivier of bedding (in niveaus)
  const boven = new Float32Array(N).fill(99), racc = new Float32Array(N), ref = new Float32Array(N), afst = new Uint8Array(N), rq = [];
  for (let i = 0; i < N; i++) if (w.kind[i] === K.RIVIER || w.kind[i] === K.BEDDING) { boven[i] = 0; ref[i] = w.hm[i]; racc[i] = w.kind[i] === K.RIVIER ? w.acc[i] : w.acc[i] * .3; rq.push(i); }
  for (let k = 0; k < rq.length; k++) { const i = rq[k]; if (afst[i] >= 6) continue;
    for (const j of nb[i]) { if (w.kind[j] === K.ZEE) continue; const b = Math.max(0, (w.hm[j] - ref[i]) / 1.2) + afst[i] * .08;
      if (b < boven[j] && b < 4) { boven[j] = b; ref[j] = ref[i]; racc[j] = racc[i]; afst[j] = afst[i] + 1; rq.push(j); } } }
  const vocht = new Float32Array(N).fill(.5);
  return { w, vi, noord, geruimd, boven, racc, accMax, vocht, sneeuw: new Float32Array(N), water: new Float32Array(N), slib: new Float32Array(N), keren: new Uint16Array(N),
    grondwater: .5, hoogwater: 0, recent: 0, beddingen: 0, bronnen: (w.springs || []).map(c => ({ cel: c, loopt: true })), dag: null, som: nieuweSom(N) };
}
function nieuweSom(N) { return { dagen: 0, regen: 0, natteDagen: 0, storm: 0, hitte: 0, vorst: 0, sneeuwDagen: 0, zwaarsteStorm: 0, overstroomd: new Uint8Array(N), slibErbij: new Float32Array(N) }; }

// één dag verder
export function stap(S, dag, klim) {
  const { w, vi, noord } = S, N = w.N, sz = dag.seizoen;
  const verdamp = [.1, .24, .13, .04][sz] * ({ hitte: 1.8, wind: 1.35, helder: 1, bewolkt: .5, mist: .3, vorst: .4 }[dag.type] ?? .2);
  const sg = dag.sneeuwgrens, smelt = Math.max(0, dag.temp - 2) * .012 * (dag.type === 'regen' || dag.type === 'stortregen' ? 2 : 1);
  let smeltWater = 0;
  for (let i = 0; i < N; i++) {
    if (w.kind[i] === K.ZEE) continue;
    const z = w.zone[i], berg = 1 + klim.bergRegen * z, mm = dag.regen * berg;
    const sneeuwtHier = dag.type === 'sneeuw' && z + .05 * (vi[i] - .3) > sg;
    // bodemvocht: regen + toestroming (dalen krijgen meer) − verdamping (dalen en noordhellingen minder, zuidhellingen en kammen meer)
    if (!sneeuwtHier) S.vocht[i] += mm / 110 * (1 + .9 * vi[i]);
    S.vocht[i] -= verdamp * (1 - .65 * vi[i]) * (1 - .35 * noord[i]) * (.6 + .8 * w.zone[i] * 0 + .4) * (S.sneeuw[i] > .05 ? .2 : 1);
    S.vocht[i] = Math.max(0, Math.min(1, S.vocht[i]));
    // sneeuw: valt boven de sneeuwgrens, waait uit de kammen naar de dalen en de luwte, smelt eerst op de zonkant
    // 1 mm neerslag ≈ 1 cm sneeuw; sneeuw = 1 is ongeveer 50 cm. Vlak boven de sneeuwgrens valt natte, dunne sneeuw, hoger meer
    if (sneeuwtHier) S.sneeuw[i] = Math.min(2, S.sneeuw[i] + mm / 50 * (.25 + .75 * Math.min(1, (z - sg) / .25)) * (.5 + 1.1 * vi[i] + .4 * noord[i]) * (dag.wind.kracht > .6 ? (vi[i] > .3 ? 1.3 : .5) : 1));
    if (S.sneeuw[i] > 0) { const tz = dag.temp - z * 14 * klim.koud, m = Math.max(0, tz - 1) * .03 * (1.4 - noord[i]) * (1 - .5 * vi[i]) + (dag.type === 'regen' ? .04 : 0);
      const d = Math.min(S.sneeuw[i], m); S.sneeuw[i] -= d; smeltWater += d; }
    if (S.geruimd[i]) S.sneeuw[i] = Math.min(S.sneeuw[i], .02);
    S.slib[i] *= .985;                                                     // vers slib zakt in de grond (en maakt ze vruchtbaar)
  }
  // grondwater: traag, gevoed door regen en smeltwater; hoogwater: snel, na zware regen
  const eiland = dag.regen * (dag.type === 'sneeuw' ? Math.min(1, sg) : 1) * (1 + klim.bergRegen * .4) + smeltWater / Math.max(1, N) * 1500;   // sneeuw loopt pas af als ze smelt
  const inzijg = Math.min(eiland, 25) + Math.max(0, eiland - 25) * .3;   // een stortbui loopt vooral af; zachte regen zakt in
  S.grondwater = Math.max(0, Math.min(1, S.grondwater + inzijg / 600 - S.grondwater * [.02, .045, .03, .012][sz]));   // een ondergronds bekken: loopt leeg naar verhouding van wat erin zit
  S.recent = S.recent * .45 + eiland;
  S.hoogwater = Math.max(0, Math.min(1, (S.recent - 18) / 55));
  S.beddingen = Math.max(0, Math.min(1, (S.recent - 4) / 20));
  // overstroming: lage cellen langs rivier en bedding lopen onder; hoe hoger boven de rivier, hoe zeldzamer
  for (let i = 0; i < N; i++) {
    const b = S.boven[i]; if (b > 3 || w.kind[i] === K.RIVIER || w.kind[i] === K.BEDDING || w.kind[i] === K.ZEE) { S.water[i] *= .3; continue; }
    const groot = Math.pow(Math.log(1 + S.racc[i]) / Math.log(1 + S.accMax), 2);   // grote rivieren treden verder buiten hun oevers
    const nat = S.hoogwater * groot * 1.6 - .62 - b * 1.1;   // de laagste oevers lopen bijna elk jaar even onder, de hele vlakte alleen bij een grote vloed
    if (nat > .05) { S.water[i] = Math.min(1, nat * 2); S.slib[i] = Math.min(1, S.slib[i] + nat * .5); if (nat > .15) S.som.overstroomd[i] = 1; S.som.slibErbij[i] += nat * .5; if (S.water[i] > .3) S.keren[i]++; }
    else S.water[i] *= .3;
  }
  // bronnen: lopen zolang grondwater en zekerheid samen genoeg zijn (zie bronZekerheid in world.js)
  for (const b of S.bronnen) { const zeker = b.zeker ?? (b.zeker = bronZekerheid(w, b.cel)); b.loopt = S.grondwater * .7 + zeker > .45; }
  // de som van het seizoen
  const s = S.som; s.dagen++; s.regen += dag.regen; if (dag.regen > 3) s.natteDagen++;
  if (dag.type === 'storm') { s.storm++; s.zwaarsteStorm = Math.max(s.zwaarsteStorm, dag.wind.kracht); }
  if (dag.type === 'hitte') s.hitte++; if (dag.vorst) s.vorst++; if (dag.type === 'sneeuw') s.sneeuwDagen++;
  S.dag = dag;
  return S;
}

// samenvatting van een seizoen voor het spel; zet de som daarna op nul
export function seizoenSom(S, klim, seizoen) {
  const N = S.w.N, normaal = klim ? klim.seizoen[seizoen] : null;
  const verwacht = klim && klim.verwacht ? klim.verwacht[seizoen] : 1;
  const s = S.som, droogte = new Float32Array(N); for (let i = 0; i < N; i++) droogte[i] = 1 - S.vocht[i];
  const out = { seizoen, regen: +s.regen.toFixed(1), regenFactor: +(verwacht > .5 ? s.regen / verwacht : 1).toFixed(2), natteDagen: s.natteDagen,
    storm: s.storm, zwaarsteStorm: +s.zwaarsteStorm.toFixed(2), hitte: s.hitte, vorst: s.vorst, sneeuwDagen: s.sneeuwDagen,
    vocht: Float32Array.from(S.vocht), droogte, overstroomd: s.overstroomd, slib: s.slibErbij, sneeuw: Float32Array.from(S.sneeuw),
    overstromingsKeren: S.keren, grondwater: +S.grondwater.toFixed(2), bronnen: S.bronnen.map(b => ({ ...b })), beddingenLiepen: S.beddingen > .3 };
  S.som = nieuweSom(N);
  return out;
}

// handig: een heel jaar laten lopen (vier seizoenen), voor proeven
export function jaar(w, klim, S, seed, jaarNr, vorigType = 'normaal', vorigeDag = null) {
  const jt = jaarType(klim, seed, jaarNr, vorigType), sommen = []; let last = vorigeDag;
  for (let sz = 0; sz < 4; sz++) { const dagen = seizoenDagen(klim, seed, jaarNr, sz, jt, last); for (const d of dagen) stap(S, d, klim); last = dagen[dagen.length - 1]; sommen.push(seizoenSom(S, klim, sz)); }
  return { jaarType: jt, sommen, laatsteDag: last };
}
