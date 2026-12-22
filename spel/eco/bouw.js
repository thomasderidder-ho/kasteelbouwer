/* Kasteelbouwer – bouwen in de tijd (settlerlaag). Pure data, draait in node en in de browser.
   Plannen gaat meteen; bouwen niet. Een project doorloopt: uitzetten → aanvoer → bouwen → klaar.
   Elke speldag (12 per seizoen) verdelen de vrije handen zich over dragen en bouwen. Wat er gebeurt, komt als
   handelingen terug ({wie, van, naar, last} en {wie, cel, laag}), zodat de weergave het kan tonen.
   Materialen komen van echte plekken: raapsteen uit weide en akker, groevesteen, hout uit het bos, takken uit de maquis,
   zand van strand of bedding, leem uit de kleiput, kalk uit de kalkoven. Wie dichterbij haalt, bouwt sneller. */

import * as E from './eco.js';
import * as KU from './kunde.js';
import * as DB from './dorpsbouw.js';
import * as GA from './gaard.js';
import * as HA from './handen.js';
import { MEESTERS, WERK } from './werkplaats.js';
export { KU };

export const DAGEN = 12;

/* ---------- ambachten: wat het dorp kan, groeit in treden ---------- */
// vraagt(s): wanneer het ambacht kan ontstaan (iemand begint ermee of komt met het schip). geeft: wat het toevoegt.
export const AMBACHT = {
  stapelaar:    { trede: 1, naam: 'Stapelaar', vraagt: () => true, geeft: 'droge muren van raapsteen' },
  vlechter:     { trede: 1, naam: 'Vlechter', vraagt: () => true, geeft: 'omheiningen en korven van takken en riet' },
  groevewerker: { trede: 2, naam: 'Groevewerker', vraagt: s => s.mensen >= 18 && heeft(s, 'groeve'), geeft: 'blokken uit de groeve' },
  steenkapper:  { trede: 2, naam: 'Steenkapper', vraagt: s => s.mensen >= 24 && heeft(s, 'groeve'), geeft: 'rechte hoeken, bogen, trappen' },
  kalkbrander:  { trede: 2, naam: 'Kalkbrander', vraagt: s => s.gebouwen.kalkoven, geeft: 'kalk voor mortel en witsel' },
  metselaar:    { trede: 2, naam: 'Metselaar', vraagt: s => s.ambacht.kalkbrander && s.mensen >= 26, geeft: 'muren met mortel: hoger, dichter' },
  pleisteraar:  { trede: 2, naam: 'Pleisteraar', vraagt: s => s.ambacht.metselaar, geeft: 'witte, gladde muren; stortbakken die niet lekken' },
  timmerman:    { trede: 2, naam: 'Timmerman', vraagt: s => s.mensen >= 20 && s.profiel.hout > 10, geeft: 'balken, poorten, daken met spanten, bruggen' },
  pottenbakker: { trede: 2, naam: 'Pottenbakker', vraagt: s => s.gebouwen.oven, geeft: 'potten, kruiken, dakpannen' },
  smid:         { trede: 3, naam: 'Smid', vraagt: s => s.mensen >= 40 && s.voorraad.ijzer > 0, geeft: 'gereedschap: elk ambacht werkt sneller' },
  waterbouwer:  { trede: 3, naam: 'Waterbouwer', vraagt: s => s.ambacht.metselaar && s.gebouwen.kanaal, geeft: 'kanalen met verval, noria, fontein' },
  beeldhouwer:  { trede: 4, naam: 'Beeldhouwer', vraagt: s => s.ambacht.steenkapper && s.mensen >= 70 && (s.welzijn?.totaal ?? 0) > .75, geeft: 'beelden en versierde poorten' },
  houtsnijder:  { trede: 4, naam: 'Houtsnijder', vraagt: s => s.ambacht.timmerman && s.mensen >= 60 && (s.welzijn?.totaal ?? 0) > .75, geeft: 'gesneden deuren en balken' },
  schrijver:    { trede: 4, naam: 'Schrijver', vraagt: s => s.gebouwen.kapel && s.mensen >= 80, geeft: 'het dorpsboek: de kroniek wordt rijker' },
};
Object.assign(AMBACHT, MEESTERS);   // de zeven nieuwe meesters (werkplaats.js)
const heeft = (s, use) => { for (const u of s.cellen.values()) if (u === use) return true; return false; };

/* ---------- materialen en waar ze liggen ---------- */
// per materiaal: welke cellen leveren het, en hoeveel arbeid kost één eenheid ophalen (per cel reisafstand)
/* winplaatsen: waar de bewoners materiaal halen. Eerst ontdekken, dan inrichten (een plan), dan pas gebruiken. */
const win = (s, i, m) => !!s.win?.get(i)?.includes(m);
export const BEREIK = 84; // meter: zo ver dragen de bewoners van een winplaats naar een bouwplaats
export const WIN = {
  houthakker: { geeft: ['hout', 'takken'], kan: (s, i) => s.r.hout[i] > .3 || (s.r.dekking?.[i] ?? 0) > .45 },
  raapplaats: { geeft: ['raapsteen'], kan: (s, i) => (s.r.steen[i] > 0 && s.r.grond[i] > .1) || s.w.kind[i] === 1 || s.w.kind[i] === 3 },
  leemput:    { geeft: ['leem'], kan: (s, i) => s.r.klei[i] > .3 || (s.r.grond[i] > .5 && s.r.water[i] > .4) },
};
export const MAT = {
  raapsteen: { naam: 'raapsteen', bron: (s, i) => s.ruines?.has(i) || win(s, i, 'raapsteen'), basis: .03, plek: 'plek om stenen te rapen' },
  steen:     { naam: 'groevesteen', bron: (s, i) => s.cellen.get(i) === 'groeve', basis: .045, ambacht: 'groevewerker' },
  hout:      { naam: 'hout', bron: (s, i) => win(s, i, 'hout'), basis: .04, plek: 'houthakkersplek' },
  takken:    { naam: 'takken', bron: (s, i) => win(s, i, 'takken'), basis: .015, plek: 'houthakkersplek' },
  zand:      { naam: 'zand', bron: (s, i) => s.w.kind[i] === 5 || s.w.kind[i] === 3, basis: .02 },
  leem:      { naam: 'leem', bron: (s, i) => win(s, i, 'leem'), basis: .025, plek: 'leemput' },
  kalk:      { naam: 'kalk', voorraad: true },
  // riet (Thomas 22 dec): groeit langs rivieren en in natte grond; snijden mag iedereen, er is geen winplaats voor nodig
  riet:      { naam: 'riet', bron: (s, i) => !s.r.rivier?.[i] && (s.w.nb[i].some(j => s.r.rivier?.[j]) || (s.r.water?.[i] > .75 && s.r.grond?.[i] > .3)), basis: .012 },
};
/* Rietwand: een omheining of tuin-/dorpsmuur van riet. Snel gezet (de helft van het werk), alleen met riet in de buurt, slijt na ±8 jaar;
   later kan er een stenen muur komen. Werkt in het spel als de gewone omheining of veldmuur. */
export const RIET = new Set(['omheining', 'veldmuur']), RIET_PER = .6, RIET_SLIJT = 8;
export const rietBij = (s, cellen) => { for (let j = 0; j < s.w.N; j++) if (s.reis?.d[j] < 120 && cellen.some(c => s.w.hexDist(c, j) <= 12) && MAT.riet.bron(s, j)) return true; return false; };

/* ---------- wat je kunt plannen ---------- */
// per soort: materialen per cel van het ontwerp (vorm en schaal kies je zelf), arbeid per cel, lagen, en wat het in eco.js wordt
export const PLAN = {
  haag:      { naam: 'Windhaag', per: { takken: .2 }, arbeid: .06, lagen: 2, wens: 'voorraad', altijd: true, ontdek: 'windhaag', eco: 'haag' },   // cipres, tamarisk of riet aan de windzijde; groeit 5 jaar (eco.js haagGroei)
  omheining: { naam: 'Omheining', per: { takken: .8 }, arbeid: .05, lagen: 3, wens: 'rust', ambacht: 'vlechter' },
  veldmuur:  { naam: 'Veldmuur', per: { raapsteen: 1.2 }, arbeid: .08, lagen: 4, wens: 'voorraad', ambacht: 'stapelaar' },
  terras:    { naam: 'Terras', per: { raapsteen: 1.5 }, arbeid: .3, lagen: 4, wens: 'voorraad', ambacht: 'stapelaar', eco: 'terras' },
  put:       { naam: 'Put', vast: { raapsteen: 6 }, arbeid: 1.2, lagen: 8, wens: 'water', eco: 'put' },
  stortbak:  { naam: 'Stortbak', vast: { raapsteen: 5, kalk: 2 }, arbeid: 1, lagen: 8, wens: 'water', eco: 'stortbak', beter: 'pleisteraar' },
  graanschuur: { naam: 'Graanschuur', ploeg: 5, vast: { raapsteen: 8, hout: 3 }, arbeid: 1.5, lagen: 10, wens: 'voorraad', eco: 'graanschuur', beter: 'timmerman', minDagen: 12, stadia: true },
  houthakker: { naam: 'Houthakkersplek', vast: {}, arbeid: .08, lagen: 2, altijd: true, win: 'houthakker' },
  raapplaats: { naam: 'Stenen rapen', vast: {}, arbeid: .06, lagen: 2, altijd: true, win: 'raapplaats' },
  leemput:    { naam: 'Leemput', vast: {}, arbeid: .1, lagen: 2, altijd: true, win: 'leemput' },
  akker:     { naam: 'Akker', per: {}, arbeid: .12, lagen: 3, wens: 'voorraad', gebruik: 'akker', altijd: true, land: true },
  tuin:      { naam: 'Moestuin', per: { raapsteen: .4 }, arbeid: .15, lagen: 3, wens: 'voorraad', gebruik: 'tuin', altijd: true, land: true },
  weide:     { naam: 'Weide', per: { takken: .4 }, arbeid: .06, lagen: 3, wens: 'voorraad', gebruik: 'weide', altijd: true, land: true },
  boomgaard: { naam: 'Boomgaard', per: { takken: .3 }, arbeid: .2, lagen: 3, wens: 'voorraad', gebruik: 'gaard', altijd: true, land: true },   // soort kiest de speler (gaard.js); jonge bomen dragen pas na enkele jaren
  hooiland:  { naam: 'Hooiland', per: {}, arbeid: .05, lagen: 2, wens: 'voorraad', gebruik: 'hooi', altijd: true, land: true },   // in de Groeitijd maaien ze, het hooi wordt wintervoer
  bosrust:   { naam: 'Gespaard bos', per: {}, arbeid: .02, lagen: 1, wens: 'warmte', gebruik: 'gespaard', altijd: true, land: true },   // niemand kapt hier: bos voor later en koelte voor het dorp
  plein:     { naam: 'Dorpsplein', vast: { raapsteen: 5, hout: 1 }, arbeid: .5, lagen: 4, wens: 'samen', mem: 'plein', ambacht: 'stapelaar' },
  hut:       { naam: 'Hut', vast: { takken: 3, leem: 2, hout: 1 }, arbeid: .2, lagen: 3, wens: 'wonen', altijd: true, minDagen: 7 },  // ongeveer één seizoen; intussen wonen ze in tenten  // onderdak willen ze altijd
  huis:      { naam: 'Huis', vast: { raapsteen: 4, leem: 3, hout: 2 }, arbeid: .5, lagen: 6, wens: 'wonen', minDagen: 20, contour: 3, stadia: true },  // meerdere seizoenen; contour = hoogstens 3 vlakken die je zelf tekent
  weg:       { naam: 'Kalderimi', per: { raapsteen: .6 }, arbeid: .12, lagen: 2, wens: 'verbonden', ambacht: 'stapelaar' },
  kalkoven:  { naam: 'Kalkoven', vast: { raapsteen: 5 }, arbeid: 1, lagen: 6, wens: 'werk', eco: 'kalkoven' },
  burchtpuin: { naam: 'Puin voor de burchtpoort', ploeg: 6, vast: {}, arbeid: 6, lagen: 6, ambacht: 'stapelaar', altijd: true, wens: 'aanzien' },   // vanaf 30 mensen, na de eerste tocht; levert gekapte steen op
  brug:      { naam: 'Brug over de kloof', per: { hout: 1.5, raapsteen: 1 }, arbeid: .5, lagen: 5, wens: 'verbonden', beter: 'timmerman', lijn: true },   // van rand tot rand; het dek ligt op de hoogte van de randen (Thomas 21 dec 21:18: dorpen voorzien een brug)
  uitkijk:   { naam: 'Uitkijkterras', per: { raapsteen: 1.2 }, arbeid: .25, lagen: 4, wens: 'samen', mem: 'uitkijk', ambacht: 'stapelaar' },   // publiek terras met vergezicht aan de dorpsrand: vloer, borstwering, banken, schaduwboom
  kapel:     { naam: 'Kapel', ploeg: 6, vast: { steen: 6, kalk: 2, hout: 2 }, arbeid: 2, lagen: 12, wens: 'samen', eco: 'kapel', ambacht: 'metselaar', minDagen: 28, stadia: true },
};

// werkplaatsen van de meesters: bij de grondstof, zie werkplaats.js
for (const [k, W] of Object.entries(WERK)) PLAN[k] = { naam: W.naam, vast: {}, arbeid: .6,   // de meester brengt zijn eigen gerief mee; de bewoners helpen bouwen
  lagen: 5, ambacht: W.amb, altijd: true, werk: true, wens: 'werk' };

/* een brug over een kloof: een rij aaneengesloten cellen van rand tot rand. De twee randen liggen ongeveer even hoog,
   ertussen zakt het land diep weg (een kloof of een bergbeek). */
export function brugFout(s, c) {
  const r = s.r, w = s.w, n = c.length;
  if (n < 3) return 'Trek de brug van de ene rand van de kloof tot de andere.';
  if (n > 8) return 'Zo lang kunnen de bewoners geen brug bouwen. Zoek een smallere plek.';
  for (let k = 1; k < n; k++) if (!w.nb[c[k - 1]].includes(c[k])) return 'De brug moet een rechte, aaneengesloten lijn zijn.';
  const a = c[0], b = c[n - 1], diep = j => w.kloof?.[j] || r.rivier?.[j] || r.lev[j] <= Math.min(r.lev[a], r.lev[b]) - 2;
  if (diep(a) || diep(b) || r.zee?.[a] || r.zee?.[b]) return 'Begin en eindig de brug op vaste grond aan de rand.';
  if (Math.abs(r.lev[a] - r.lev[b]) > 1) return 'De twee randen liggen te ongelijk. Zoek een plek waar ze even hoog zijn.';
  if (!c.slice(1, -1).every(diep)) return 'Daar is geen kloof om over te bruggen: je kan er gewoon over lopen.';
  return null;
}

/* stadia van een gebouw, voor het beeld en de kaart: van fundering tot afwerking */
export const STADIA = ['fundering', 'muren', 'dakgebinte', 'dak', 'afwerking'];
export function stadium(pr) { if (pr.fase === 'klaar') return 'klaar'; const f = pr.gedaan / Math.max(1e-6, pr.arbeid); return f < .12 ? 'fundering' : f < .55 ? 'muren' : f < .72 ? 'dakgebinte' : f < .9 ? 'dak' : 'afwerking'; }

/* het dak van een nieuw huis volgt uit wat het dorp kent en wat er ligt: grondstoffen, ervaring, ontdekkingen.
   Niet elk huis kiest hetzelfde (de families verschillen), dus een dorp blijft gemengd. */
const DAK_BOUW = new Set(['huis', 'graanschuur', 'kapel', 'schuur', 'werkplaats']);
export function dakVoor(s, pr) {   // vroegere regel, vervangen door dorpsbouw.voor
  const O = s.ontdekking || {}, h = ((pr.id * 2654435761) >>> 0) % 100 / 100, hout = (s.profiel?.hout ?? 0) > 6, kalk = s.gebouwen.kalkoven || (s.voorraad.kalk || 0) >= 2;
  if (O.tongewelf != null && kalk && (!hout || h < .45)) return { dakvorm: 'gewelf', dak: 'steen' };
  if (O.pannendak != null && h < .8) return { dakvorm: 'zadel', dak: 'pannen' };
  if (O.zadeldak != null && hout && h < .7) return { dakvorm: 'zadel', dak: 'riet' };
  return { dakvorm: 'plat', dak: 'aarde' };
}

/* ---------- het dorp krijgt een bouwlaag ---------- */
export function bouwLaag(s) {
  s.ambacht = s.ambacht || { stapelaar: 1, vlechter: 1 };
  s.projecten = s.projecten || [];
  s.handelingen = [];
  s.dag = 0;
  return s;
}

/* plannen: gaat meteen. cellen = de vorm die de speler veegde; werf = waar het materiaal komt (standaard de eerste cel) */
export function plan(s, soort, cellen, opt = {}) {
  const P = PLAN[soort]; if (!P) return { ok: false, waarom: 'onbekend' };
  if (!cellen?.length || cellen.some(c => !(c >= 0))) return { ok: false, waarom: 'Kies eerst een plek.' };
  if (P.ontdek && s.ontdekking?.[P.ontdek] == null) return { ok: false, waarom: 'Dat kennen de bewoners nog niet.' };
  const amb = opt.riet && RIET.has(soort) ? 'vlechter' : P.ambacht;
  if (amb && !s.ambacht[amb]) return { ok: false, waarom: `Daar is een ${AMBACHT[amb].naam.toLowerCase()} voor nodig.` };
  if (soort === 'brug') { const f = brugFout(s, cellen); if (f) return { ok: false, waarom: f }; }
  if (P.contour && cellen.length > P.contour) return { ok: false, waarom: `Een ${P.naam.toLowerCase()} is hoogstens ${P.contour} vlakken groot.` };
  const n = cellen.length, nodig = {}, groot = P.contour ? 1 + (n - 1) * .7 : 1;   // een groter huis vraagt meer, maar niet evenredig
  // verder bouwen op oude muren: de helft minder steen, en het gaat een derde sneller
  const ruine = soort === 'huis' ? cellen.find(c => s.ruines?.has(c)) ?? null : null, opRuine = ruine != null ? .65 : 1;
  // een weg op een helling wordt geen steile kasseistrook maar een zigzagpad op terrasjes (Thomas 21 dec 21:48): dubbel werk en steen
  const steilN = soort === 'weg' || soort === 'pad' ? cellen.filter(c => (s.r.helling?.[c] || 0) >= 2).length : 0;
  const riet = !!opt.riet && RIET.has(soort);
  for (const [m, a] of Object.entries(riet ? { riet: RIET_PER } : P.per || {})) nodig[m] = +(a * (n + steilN)).toFixed(2);
  // gedeelde muren: een huis tegen een ander huis spaart per gedeelde zijde een vijfde steen en werk (hoogstens twee zijden)
  const buren = soort === 'huis' ? s.projecten.filter(p => (p.soort === 'huis' || p.soort === 'hut') && cellen.some(c => s.w.hexDist(c, p.werf) === 2)).map(p => p.id) : [], deel = 1 - .2 * Math.min(2, buren.length);
  for (const [m, a] of Object.entries(P.vast || {})) nodig[m] = (nodig[m] || 0) + +(a * groot * (m === 'raapsteen' ? (ruine != null ? .5 : 1) * deel : 1)).toFixed(2);
  const arbeid = (riet ? .5 : 1) * P.arbeid * (P.per ? n + steilN : 1) * groot * opRuine * deel * (s.ambacht[P.beter] ? .8 : 1);
  // op een plek met onzeker water helpen de bewoners de eerste jaren extra bij een put
  const arbeidPut = soort === 'put' && s.bron.soort < 2 && s.jaar < 3 ? .6 : 1;
  // steunen de bewoners het? een gevraagd plan wel; anders hangt het af van het vertrouwen
  const st = E.steun(s, P.eco || soort), gevraagd = (s.wensen || []).includes(P.wens);
  if (!gevraagd && st.waarde < st.nodig && !opt.toch && !P.altijd) return { ok: false, waarom: 'De bewoners zien het nut nog niet.', steun: st };
  // te veel tegelijk? eerst zeggen de bewoners dat het veel wordt; na een paar keer zijn er gewoon geen handen meer vrij
  // ploegen: hoeveel grote werken tegelijk kunnen lopen dit seizoen (handen.js)
  if (!opt.start && !opt.zelf && !opt.proef && s.handenAan !== false) { const pl = HA.ploegen(s, E.werkers(s), E.vraag(s, s.seizoen)), g = HA.gewicht({ soort, arbeid }, P), b = HA.bezet(s, PLAN);
    if (g > 0 && b + g > pl + 1e-6) return { ok: false, waarom: `Alle ploegen hebben al werk (${pl === 1 ? 'er is één ploeg' : `er zijn ${pl} ploegen`} dit seizoen). Wacht tot er iets af is, of blaas iets af.`, ploegen: { pl, b } }; }
  if (!opt.proef && !opt.start && !opt.zelf) { const d = drukte(s); if (d.niveau === 2) return { ok: false, waarom: 'Er zijn geen handen meer vrij. Laat eerst iets afwerken, of blaas iets af.', drukte: d }; }
  s.volgId = Math.max(s.volgId || 0, ...s.projecten.map(p => p.id)) + 1;
  const zigzag = steilN || undefined;
  const brugDek = soort === 'brug' ? Math.max(s.r.lev[cellen[0]], s.r.lev[cellen.at(-1)]) : undefined;
  const pr = { id: s.volgId, soort, ...(brugDek != null ? { dek: brugDek } : {}), ...(zigzag ? { zigzag } : {}), naam: P.naam, cellen: [...cellen], werf: opt.werf ?? cellen[0], fase: 'uitzetten',
    nodig, aanwezig: Object.fromEntries(Object.keys(nodig).map(m => [m, 0])), arbeid: arbeid * arbeidPut, gedaan: 0, lagen: P.lagen, laag: 0, gevraagd, gestart: { jaar: s.jaar, seizoen: s.seizoen } };

  if (soort === 'watermolen') { pr.molen = s.ontdekking?.waterrad != null && s.r.water?.[cellen[0]] > .5 ? 'water' : s.ontdekking?.windmolen != null && (s.r.hoogte?.[cellen[0]] ?? 0) > (s.r.hoogte?.[s.c] ?? 0) + .04 ? 'wind' : 'ezel';
    if (pr.molen === 'wind') { pr.nodig = { steen: 6, hout: 5 }; pr.aanwezig = { steen: 0, hout: 0 }; pr.arbeid = 2.4; pr.minDagen = 20; pr.naam = 'Windmolen'; } if (pr.molen === 'water') { pr.nodig = { steen: 8, hout: 6, kalk: 2 }; pr.aanwezig = { steen: 0, hout: 0, kalk: 0 }; pr.arbeid = 3; pr.minDagen = 24; pr.naam = 'Watermolen'; } }   // het waterrad: duur en veel werk
  if (DAK_BOUW.has(soort)) Object.assign(pr, DB.voor(s, pr, opt.proef));
  if (!opt.proef) DB.trefferVoor(s, pr);   // een uitzonderlijk gebouw dat de raad als kans koos   // bouwwijze van het dorp (dorpsbouw.js)
  if (soort === 'huis' && buren.length) pr.buren = buren;
  if (soort === 'huis') { const bo = bovenOp(s, pr.werf); if (bo != null) pr.bovenOp = bo; }
  if (riet) { pr.riet = true; pr.naam = soort === 'omheining' ? 'Rietomheining' : 'Rietwand'; }
  if (ruine != null) { pr.ruine = ruine; pr.minDagen = Math.round((P.minDagen || 0) * .7); }
  if (P.gebruik === 'gaard') { pr.boom = opt.boom || GA.besteSoort(s, cellen); pr.naam = GA.GAARD[pr.boom].naam; }
  if (P.vast && !opt.proef) for (const c of cellen) if (s.cellen.has(c)) E.laat(s, c); // het dorp groeit over zijn velden
  pr.bronnen = zoekBronnen(s, pr);
  s.projecten.push(pr);
  let waarschuwing = null;
  if (!opt.proef && !opt.start && !opt.zelf) { const d = drukte(s); if (d.niveau >= 1) { s.teveel = (s.teveel || 0) + 1; waarschuwing = `De bewoners zuchten: dat wordt veel. Er ligt nu werk voor ${d.tekst}.`; } }
  return { ok: true, project: pr, raming: raming(s, pr), waarschuwing };
}

/* hoeveel werk ligt er, in seizoenen van de vrije handen? 0 = gaat, 1 = veel (de bewoners waarschuwen), 2 = vol (na twee waarschuwingen) */
export const DRUK = { veel: 2, vol: 3.5, rust: 1.5 };
export function werklast(s) {
  let w = 0;
  for (const pr of s.projecten) { if (pr.fase === 'klaar') continue;
    const r = raming(s, pr), af = Object.keys(pr.nodig).length ? Object.entries(pr.nodig).reduce((a, [m, n]) => a + (n ? Math.min(1, pr.aanwezig[m] / n) : 1), 0) / Object.keys(pr.nodig).length : 1;
    w += Math.max(0, pr.arbeid - pr.gedaan) + r.haal * (1 - af); }
  return w / Math.max(.3, E.vrijeArbeid(s) - (s.handenAan === false ? 0 : HA.last(s)));
}
export function drukte(s) {
  const z = werklast(s); if (z < DRUK.rust) s.teveel = 0;
  const niveau = z >= DRUK.vol && (s.teveel || 0) >= 2 ? 2 : z >= DRUK.veel ? 1 : 0;
  const t = Math.round(z * 2) / 2;
  return { seizoenen: +z.toFixed(1), niveau, tekst: t <= 1 ? 'ongeveer een seizoen' : `ongeveer ${t} seizoenen` };
}

/* voor elk materiaal de dichtstbijzijnde bron (in reiskosten vanaf het dorp: velden en werf liggen dichtbij het centrum) */
function zoekBronnen(s, pr) {
  const o = {};
  for (const m of Object.keys(pr.nodig)) {
    const M = MAT[m]; if (M.voorraad) { o[m] = { cel: s.c, d: 0 }; continue; }
    let best = -1, bd = Infinity;
    const wx = s.w.cx(pr.werf), wz = s.w.cz(pr.werf), ver = !!M.plek;   // een winplaats bedient alleen bouwplaatsen binnen haar bereik
    // stenen uit een ruïne zijn al gekapt: daarom liever die (afstand × 0,6)
    for (let i = 0; i < s.r.N; i++) { if (!(s.reis.d[i] < 120) || !M.bron(s, i)) continue; const a = Math.hypot(s.w.cx(i) - wx, s.w.cz(i) - wz); if (ver && a > BEREIK) continue; const d = ver ? a / 3 * (s.ruines?.has(i) ? .6 : 1) : s.reis.d[i]; if (d < bd) { bd = d; best = i; } }
    o[m] = best >= 0 ? { cel: best, d: bd } : null;
  }
  return o;
}
// arbeid om één eenheid te halen: basis × (1 + afstand/10); een ezel draagt het dubbele
const haalKost = (s, m, d) => MAT[m].basis * (1 + d / 10) / (s.ezels ? 1.8 : 1) * KU.factor(s, KU.MAT_LIJN[m]);   // wie het vaak doet, doet het vlotter
export function raming(s, pr) {
  let haal = 0, ontbreekt = [];
  for (const [m, a] of Object.entries(pr.nodig)) { const b = pr.bronnen[m]; if (!b || (MAT[m].voorraad && (s.voorraad[m] || 0) < a && !(m === 'kalk' && s.gebouwen.kalkoven))) { ontbreekt.push(m); continue; } if (!MAT[m].voorraad) haal += a * haalKost(s, m, b.d); }
  const totaal = haal + pr.arbeid, vrij = Math.max(.2, Math.min(E.vrijeArbeid(s), PLAN[pr.soort].ploeg ?? 4));
  const md = pr.minDagen ?? PLAN[pr.soort].minDagen ?? 0;
  return { haal: +haal.toFixed(2), bouw: +pr.arbeid.toFixed(2), seizoenen: +Math.max(totaal / vrij, md / DAGEN).toFixed(1), ontbreekt };
}

/* ---------- één speldag ---------- */
// vrij = vrije arbeid van dit seizoen (mensseizoenen). Per dag 1/12 daarvan, verdeeld over de lopende projecten in volgorde.
/* alleenAanvoer: tijdens het voorbereiden staat de kalender stil, maar het aanslepen van materiaal loopt door (Thomas 22 dec).
   Er wordt dan niet gebouwd, geen dag geteld en geen arbeid van het seizoen gebruikt.
   De grens is de behoefte van de werven zelf: wachten geeft geen voorraad (simulatie tempothread 22 dec). Winplaatsen tellen dan niet mee voor uitputting. */
export function dag(s, vrijSeizoen, alleenAanvoer = false) {
  s.handelingen = [];
  let budget = Math.max(0, vrijSeizoen - (s.handenAan === false ? 0 : HA.last(s))) / DAGEN, gebruikt = 0;   // seizoenswerk en noden eerst (handen.js)
  for (const pr of s.projecten) {
    if (pr.fase === 'klaar' || pr.later || budget <= 1e-6) continue;   // later = gepland tijdens de uitvoering: wacht op het volgende seizoen
    // een bouwploeg heeft een grootte: meer handen dan er plaats is op de werf helpen niet (dragers tellen mee)
    const rest = budget; budget = Math.min(budget, (PLAN[pr.soort].ploeg ?? 4) / DAGEN); const terug = rest - budget;
    if (pr.fase === 'uitzetten') { pr.fase = 'aanvoer'; s.handelingen.push({ wie: 'uitzetter', project: pr.id, cellen: pr.cellen }); budget = budget - .01 + terug; gebruikt += .01; continue; }
    // een winplaats die er pas bij kwam, telt meteen
    if (Object.values(pr.bronnen).some(v => !v)) { const nb = zoekBronnen(s, pr); for (const m in nb) if (!pr.bronnen[m]) pr.bronnen[m] = nb[m]; }
    // eerst dragen wat nog ontbreekt
    for (const [m, a] of Object.entries(pr.nodig)) {
      const tekort = a - pr.aanwezig[m]; if (tekort <= 1e-6 || budget <= 1e-6) continue;
      const b = pr.bronnen[m]; if (!b) continue;
      if (MAT[m].voorraad) { const v = Math.min(tekort, s.voorraad[m] || 0); if (v > 0) { s.voorraad[m] -= v; pr.aanwezig[m] += v; s.handelingen.push({ wie: 'drager', project: pr.id, van: s.c, naar: pr.werf, last: m }); } continue; }
      const k = haalKost(s, m, b.d), n = Math.min(tekort, budget / k);
      pr.aanwezig[m] += n; budget -= n * k; gebruikt += n * k; KU.xp(s, KU.MAT_LIJN[m], n * 1.5);
      const dragers = Math.max(1, Math.round(n * 2));
      for (let x = 0; x < Math.min(dragers, 6); x++) s.handelingen.push({ wie: s.ezels ? 'ezel' : 'drager', project: pr.id, van: b.cel, naar: pr.werf, last: m });
    }
    // wat ontbreekt er en waarom? (voor de weergave: de bouwplaats zegt waarop ze wacht)
    pr.wacht = null;
    for (const [m, a] of Object.entries(pr.nodig)) if (pr.aanwezig[m] < a - 1e-6) {
      if (!pr.bronnen[m]) pr.wacht = { mat: m, waarom: MAT[m].plek ? ([...(s.win?.values() || [])].some(g => g.includes(m)) ? `De ${MAT[m].plek} ligt te ver: richt er een dichterbij in.` : `Wacht op ${MAT[m].naam}: richt een ${MAT[m].plek} in.`) : `Er is geen ${MAT[m].naam} in de buurt.` };
      else if (MAT[m].voorraad && !(s.voorraad[m] > 0)) pr.wacht = { mat: m, waarom: m === 'kalk' ? (s.gebouwen.kalkoven ? 'Wacht op kalk uit de oven.' : 'Er is kalk nodig: bouw een kalkoven of koop kalk bij de handelaar.') : `Wacht op ${MAT[m].naam}.` };
    }
    if (alleenAanvoer) { budget += terug; continue; }
    // dan bouwen, zover het materiaal reikt
    const klaarMat = Math.min(...Object.entries(pr.nodig).map(([m, a]) => a ? pr.aanwezig[m] / a : 1));
    pr.fase = klaarMat > .05 ? 'bouwen' : 'aanvoer';
    const P2 = PLAN[pr.soort], md = pr.minDagen ?? P2.minDagen;   // sommige werken laten zich niet haasten: muren moeten zetten, een dak komt na de muren
    const mag = Math.min(pr.arbeid * klaarMat - pr.gedaan, md ? pr.arbeid / md + 1e-9 : Infinity);
    if (mag > 1e-6 && budget > 1e-6) { const kf = KU.factor(s, KU.PLAN_LIJN[pr.soort], pr.soort), w = Math.min(mag * kf, budget); pr.gedaan += w / kf; budget -= w; gebruikt += w; KU.xp(s, KU.PLAN_LIJN[pr.soort], w * 8); pr.laag = Math.floor(pr.lagen * pr.gedaan / pr.arbeid); s.handelingen.push({ wie: 'bouwer', project: pr.id, cel: pr.werf, laag: pr.laag, n: Math.max(1, Math.round(w * 30)) }); }
    if (pr.gedaan >= pr.arbeid - 1e-6 && klaarMat >= 1 - 1e-6) klaar(s, pr);
    budget += terug;
  }
  if (alleenAanvoer) return s.handelingen;
  s.extra = (s.extra || 0) + gebruikt;
  s.dag = (s.dag + 1) % DAGEN;
  return s.handelingen;
}

function klaar(s, pr) {
  pr.fase = 'klaar'; pr.laag = pr.lagen; pr.af = { jaar: s.jaar, seizoen: s.seizoen };
  const P = PLAN[pr.soort];
  if (P.mem) (s.mem ||= {})[P.mem] = true;
  if (P.win) (s.win ||= new Map()).set(pr.werf, WIN[P.win].geeft);
  if (P.gebruik) { let n = 0; for (const c of pr.cellen) n += E.gebruik(s, c, pr.boom || P.gebruik) ? 1 : 0; pr.aangelegd = n; }
  if (pr.soort === 'brug') { const W = s.W; W.dek ||= new Int16Array(s.r.N); for (const c of pr.cellen) { W.dek[c] = (pr.dek ?? s.r.lev[pr.cellen[0]]) + 1; W.weg[c] = Math.max(W.weg[c], 2); if (c !== pr.cellen[0] && c !== pr.cellen.at(-1)) W.over[c] = pr.bouw === 'steen' ? 2 : 1; }   /* de wereld tekent de brug uit de spellaag: oversteek 1 plank, 2 stenen boog */ E.herreken?.(s); s.kroniek.push({ jaar: s.jaar, wat: 'Een brug over de kloof: de overkant is dichtbij' }); }
  if (P.eco === 'terras') for (const c of pr.cellen) s.terras.add(c);
  else if (P.eco) { s.gebouwen[P.eco] = (s.gebouwen[P.eco] || 0) + 1; if (P.eco === 'stortbak') s.stortbakken++; }
  if (pr.soort === 'huis' || pr.soort === 'hut') s.huizen++;
  if (!P.land && !P.win) E.naProject(s, P.eco || pr.soort);
  if (!P.land && !P.win) s.kroniek.push({ jaar: s.jaar, wat: `${P.naam} afgewerkt${pr.ruine != null ? ', op de oude muren' : ''}${pr.gevraagd ? ', zoals de bewoners vroegen' : ''}` });
  s.handelingen.push({ wie: 'feest', project: pr.id, cel: pr.werf });
}

/* ---------- een seizoen met bouwen: 12 dagen, dan het gewone seizoen van eco.js ---------- */
export function seizoen(s) {
  const vrij = Math.max(0, E.vrijeArbeid(s));
  const alle = [];
  for (let d = 0; d < DAGEN; d++) alle.push(dag(s, vrij));
  nieuweAmbachten(s); KU.seizoen(s);
  E.seizoen(s);
  return alle;
}

/* ambachten ontstaan vanzelf als het dorp eraan toe is; hoogstens één per jaar, in de lente (met het schip) */
export function nieuweAmbachten(s) {
  if (s.seizoen !== 2) return null;
  for (const [k, A] of Object.entries(AMBACHT)) {
    if (s.ambacht[k] || !A.vraagt(s)) continue;
    s.ambacht[k] = 1; s.kroniek.push({ jaar: s.jaar, wat: `Een ${A.naam.toLowerCase()} vestigt zich: ${A.geeft}` });
    return k;
  }
  return null;
}

/* Terraswoning (Thomas 22 dec, Santorini): op de helling staat een huis op hexafstand 2 boven een lager huis, één bouwlaag hoger
   (2 à 3 niveaus = 2,4-3,6 m), alleen in een hellingdorp (bouwwijze.js) en met een plat of gewelfd dak eronder. Het dak van het lagere huis is dan het voorplein van het hogere. Geeft het id van het lagere huis, of null. */
export function bovenOp(s, i) {
  // alleen in de passende context (Thomas 22 dec: 'geen regel voor elk dorp'): een dorp dat in steen bouwt, en een lager huis met een beloopbaar dak (plat of gewelf)
  if (!DB.dorp(s).hellingdorp) return null;   // de gedeelde regel van bouwwijze.js: steil, weinig hout, kalk, gewelf als hoofddak
  const L = s.r.lev, p = s.projecten.find(q => q.soort === 'huis' && (q.dakvorm === 'plat' || q.dakvorm === 'gewelf') && q.werf !== i && s.w.hexDist(i, q.werf) === 2 && L[i] - L[q.werf] >= 2 && L[i] - L[q.werf] <= 3);
  return p ? p.id : null;
}
