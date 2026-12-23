/* KOPIE voor de eilandproef, met vijf opties erbij (kleisteen, tufblok, leiplaten, kleigewelf, steenplaten). De echte matrix in wereld/js is niet gewijzigd. */
/* Bouwmatrix (Thomas 22 dec): bouwregels worden niet automatisch toegepast, maar om de ~5 jaar (of bij een bepalende gebeurtenis:
   een ontdekking, een nieuwe grondstof via handel, een ramp) door het dorp gekozen uit wat logisch is. Deze module berekent vooraf,
   voor elke context en kennis, per bouwdeel welke opties logisch zijn, welke kunnen met een nadeel, en welke uitgesloten zijn, telkens
   met de reden. Gedeeld met het spel (de dorpsraad stelt voor en adviseert, de speler kiest binnen het logische).

   context: { helling, hout, steen, kalk, riet, klei, lei, leem, wind } elk 0..1 (gemiddelde rond het dorp; helling = steilte van de
            bouwgrond, wind = blootstelling). kent: lijst ontdekkingen ('kalk', 'zadeldak', 'pannen', 'gewelf', 'houtskelet',
            'koepel', 'pigment'). Ontbrekende waarden krijgen een gemiddelde.
   bouwdelen: muur, dak, afwerking, schikking. Elke optie: { id, naam, waarom (bij logisch), eis(ctx, kent, keuze) → [status, reden] }.
   Status: 'logisch' (past bij grond en kennis), 'nadeel' (kan, maar kost meer of houdt minder lang; de reden zegt wat),
   'uit' (kan niet: grondstof of kennis ontbreekt, of het past niet bij de gekozen muur/dak).
   API:
     opties(ctx, kent, keuze = {}) → { muur: [{id, naam, status, reden, score}], dak: [...], afwerking: [...], schikking: [...] }
       keuze: de al gekozen bouwdelen (een dak hangt af van de muur, de schikking van het dak); scores 0..1 om te sorteren.
     advies(ctx, kent) → { muur, dak, afwerking, schikking } de best scorende logische combinatie (wat de raad aanraadt)
     combinaties(ctx, kent) → alle logische of 'nadeel'-combinaties met hun totaalscore (voor simulatie en galerij)
     variatie(keuze, kans) → zachte variatie per gebouw binnen een keuze (witgraad, ouderdom, dakhelling, randen)
     naarBouwwijze(keuze) → velden voor de wereld (dakvorm, dak, bouw, wit, hellingdorp) zoals bouwwijzeVoor ze geeft */

const GEM = { helling: .2, hout: .35, steen: .6, kalk: .4, riet: .3, klei: .3, lei: 0, leem: .5, wind: .4, tuf: 0, zacht: 0, droog: .5, kust: .3 };   // tuf: zacht, uitgraafbaar gesteente (puimsteen, tufsteen); droog: weinig regen; kust: aandeel kust in de buurt
const st = (status, reden, score = status === 'logisch' ? .8 : status === 'nadeel' ? .45 : 0) => [status, reden, status === 'nadeel' ? Math.min(score, .45) : status === 'uit' ? 0 : score];   // een nadeel scoort nooit hoger dan .45

export const BOUWDELEN = {
  muur: [
    { id: 'raapsteen', naam: 'Raapsteen, droog gestapeld', eis: (c, K) => c.steen < .2 ? st('uit', 'te weinig losse steen') : st(c.steen >= .4 ? 'logisch' : 'nadeel', c.steen >= .4 ? 'stenen liggen voor het rapen; geen mortel nodig' : 'steen schaars: lange aanvoer', .55 + c.steen * .3) },
    { id: 'kalksteen', naam: 'Steen in kalkmortel', eis: (c, K) => !K.has('kalk') ? st('uit', 'kalk branden nog niet gekend') : c.steen < .3 ? st('uit', 'te weinig bouwsteen') : c.kalk < .25 ? st('nadeel', 'kalk moet aangevoerd worden', .4) : st('logisch', 'sterk en dicht; draagt gewelf en verdieping', .7 + c.kalk * .2 + c.steen * .1) },
    { id: 'kleisteen', naam: 'Steen in kleimortel', eis: (c) => c.steen < .3 ? st('uit', 'te weinig bouwsteen') : c.klei < .3 ? st('uit', 'geen klei voor mortel') : st('logisch', 'klei vult de voegen: dichter en steviger dan droog gestapeld', .7 + c.klei * .14 + (c.kalk < .25 ? .1 : 0)) },
    { id: 'tufblok', naam: 'Gezaagde tufblokken', eis: (c) => c.tuf < .25 ? st('uit', 'geen zachte tufsteen') : st('logisch', 'zacht om te zagen, licht en warm', .74 + c.tuf * .2) },
    { id: 'leem', naam: 'Leem en adobe', eis: (c) => c.leem < .3 ? st('uit', 'geen bruikbare leem') : st(c.steen < .4 ? 'logisch' : 'nadeel', c.steen < .4 ? 'leem ligt overal waar steen ontbreekt' : 'er is betere steen in de buurt', .5 + c.leem * .3 - c.steen * .2) },
    { id: 'houtskelet', naam: 'Houtskelet met vlechtwerk en leem', eis: (c, K) => c.hout < .35 ? st('uit', 'te weinig recht hout') : st(c.hout >= .5 ? 'logisch' : 'nadeel', c.hout >= .5 ? 'veel hout: snel gebouwd, licht' : 'hout is net genoeg; brand- en rotgevoelig', .45 + c.hout * .35) },
  ],
  dak: [
    { id: 'plat', naam: 'Plat dak van aangestampte aarde op balken', eis: (c, K, k) => c.hout < .12 ? st('nadeel', 'balken zijn schaars: korte overspanningen', .4) : st('logisch', 'eenvoudig, droog klimaat; het dak is ook een terras', .6 + (1 - c.hout) * .1) },
    { id: 'riet', naam: 'Riet, één helling (lessenaar)', eis: (c, K, k) => c.riet < .35 ? st('uit', 'geen riet in de buurt') : k.muur === 'kalksteen' ? st('nadeel', 'een sterke muur verdient een duurzamer dak', .45) : st('logisch', 'riet groeit aan de beek; licht en snel, onderhoud elke paar jaar', .5 + c.riet * .3) },
    { id: 'leien', naam: 'Zadeldak met leien (platte stenen)', eis: (c, K, k) => !K.has('zadeldak') ? st('uit', 'zadeldak nog niet gekend') : c.lei < .4 ? st('uit', 'geen splijtbare steen') : c.hout < .3 ? st('nadeel', 'zwaar dak op schaars hout', .45) : k.muur === 'leem' ? st('nadeel', 'leem draagt het gewicht slecht', .4) : st('logisch', 'leisteen in de buurt; gaat generaties mee', .62 + c.lei * .3) },
    { id: 'leiplaten', naam: 'Dikke leistenen platen op ruw hout', eis: (c, K, k) => c.lei < .4 ? st('uit', 'geen splijtbare steen') : c.hout < .25 ? st('nadeel', 'zwaar dak op schaars hout', .45) : k.muur === 'leem' ? st('nadeel', 'leem draagt het gewicht slecht', .4) : st('logisch', 'platen liggen klaar in de helling; kastanjehout draagt ze', .84) },
    { id: 'kleigewelf', naam: 'Laag gewelf van losse steen, as en klei', eis: (c, K, k) => c.tuf < .2 ? st('uit', 'geen as of puimsteen') : !['raapsteen', 'kleisteen', 'tufblok', 'kalksteen'].includes(k.muur) ? st('uit', 'vraagt dikke stenen muren') : c.hout > .5 ? st('nadeel', 'veel werk waar balken voorhanden zijn', .45) : st('logisch', 'zonder balken; de aangestampte as houdt water tegen en leidt het naar een regenbak', .72 + (1 - c.hout) * .12) },
    { id: 'steenplaten', naam: 'Kalkstenen platen op bogen', eis: (c, K, k) => c.kalk < .5 || c.zacht < .12 ? st('uit', 'geen zaagbare kalksteen') : c.hout > .5 ? st('nadeel', 'balken zijn eenvoudiger', .45) : st('logisch', 'platen uit de zachte bank overspannen van boog tot boog', .86) },
    { id: 'pannen', naam: 'Zadeldak met pannen', eis: (c, K, k) => !K.has('pannen') ? st('uit', 'pannen bakken nog niet gekend') : c.klei < .3 ? st('nadeel', 'klei moet aangevoerd worden', .45) : c.hout < .3 ? st('nadeel', 'sporen en latten vragen hout', .5) : k.muur === 'leem' ? st('nadeel', 'leem draagt het gewicht slecht', .4) : st('logisch', 'klei en hout aanwezig: licht, waterdicht dak', .75 + c.klei * .1) },
    { id: 'gewelf', naam: 'Tongewelf', eis: (c, K, k) => !K.has('gewelf') ? st('uit', 'gewelf nog niet gekend') : k.muur && k.muur !== 'kalksteen' ? st('uit', 'een gewelf vraagt dikke muren in kalkmortel') : c.kalk < .3 ? st('uit', 'te weinig kalk') : c.hout >= .45 ? st('nadeel', 'veel werk waar balken voorhanden zijn', .5) : st('logisch', 'geen hout nodig; koel; het dak is een plein', .8 + (1 - c.hout) * .15) },
  ],
  afwerking: [
    { id: 'naakt', naam: 'Ongepleisterd', eis: (c, K, k) => k.muur === 'leem' ? st('nadeel', 'leem spoelt uit in de regen', .3) : st('logisch', 'de steen toont het eiland', .5) },
    { id: 'leempleister', naam: 'Leempleister', eis: (c, K, k) => c.leem < .3 ? st('uit', 'geen leem') : st(k.muur === 'leem' || k.muur === 'houtskelet' ? 'logisch' : 'nadeel', k.muur === 'leem' || k.muur === 'houtskelet' ? 'beschermt leem en vlechtwerk' : 'houdt slecht op steen', .55) },
    { id: 'kalkwit', naam: 'Gewit met kalk', eis: (c, K, k) => !K.has('kalk') ? st('uit', 'kalk nog niet gekend') : c.kalk < .25 ? st('nadeel', 'kalk is duur: niet elk jaar opnieuw', .45) : st('logisch', 'koel in de zomer, ontsmet, ieder jaar opnieuw', .7 + c.kalk * .2) },
    { id: 'kleur', naam: 'Kalk met aardkleur (oker, roze)', eis: (c, K, k) => !K.has('kalk') ? st('uit', 'kalk nog niet gekend') : !K.has('pigment') ? st('uit', 'geen pigment (handelaar of eigen oker)') : c.kalk < .25 ? st('nadeel', 'kalk is duur', .4) : st('logisch', 'eigen kleur van het dorp', .6) },
  ],
  schikking: [
    { id: 'vrij', naam: 'Vrijstaand met erf', eis: (c) => st('logisch', 'ruimte voor tuin en vee', .55 + (1 - c.helling) * .15) },
    { id: 'rij', naam: 'Aaneengesloten (gedeelde muren)', eis: (c, K, k) => k.dak === 'riet' || k.muur === 'houtskelet' ? st('nadeel', 'brand slaat over van dak naar dak', .35) : st('logisch', 'minder muur per huis; beschut', .6 + c.wind * .15) },
    { id: 'terras', naam: 'Gestapeld op de helling (dak = voorplein)', eis: (c, K, k) => c.helling < .35 ? st('uit', 'te vlak: niets om op te stapelen') : k.dak && !['plat', 'gewelf', 'kleigewelf', 'steenplaten'].includes(k.dak) ? st('uit', 'alleen een plat dak of gewelf kan een plein zijn') : k.muur && !['kalksteen', 'raapsteen', 'kleisteen', 'tufblok'].includes(k.muur) ? st('uit', 'de muren moeten het huis erboven dragen') : k.muur === 'raapsteen' ? st('nadeel', 'droge muren dragen het huis erboven maar laag; geen gewelf', .45) : st('logisch', 'de helling wordt bouwgrond; elk dak een terras', .55 + c.helling * .3) },
    { id: 'hof', naam: 'Rond een ommuurde hof', eis: (c, K, k) => c.helling > .5 ? st('nadeel', 'een hof vraagt een vlakke plek', .35) : st(c.wind >= .55 ? 'logisch' : 'nadeel', c.wind >= .55 ? 'beschut tegen de wind; tuin en vee binnen de muur' : 'veel muur voor weinig voordeel', .5 + c.wind * .3) },
  ],
};
const VOLG = ['muur', 'dak', 'afwerking', 'schikking'];

const ctxVan = (ctx) => ({ ...GEM, ...ctx });
export function opties(ctx, kent = [], keuze = {}) {
  const c = ctxVan(ctx), K = new Set(kent), out = {};
  for (const deel of VOLG) out[deel] = BOUWDELEN[deel].map(o => { const [status, reden, score] = o.eis(c, K, keuze); return { id: o.id, naam: o.naam, status, reden, score: Math.max(0, Math.min(1, score)) }; })
    .sort((a, b) => b.score - a.score);
  return out;
}
export function combinaties(ctx, kent = []) {
  const c = ctxVan(ctx), K = new Set(kent), res = [];
  const stap = (i, k, som, nad) => { if (i === VOLG.length) { res.push({ keuze: { ...k }, score: som / VOLG.length, nadelen: nad }); return; }
    const deel = VOLG[i]; for (const o of BOUWDELEN[deel]) { const [status, reden, score] = o.eis(c, K, k); if (status === 'uit') continue;
      k[deel] = o.id; stap(i + 1, k, som + score, status === 'nadeel' ? [...nad, deel + ': ' + reden] : nad); delete k[deel]; } };
  stap(0, {}, 0, []);
  return res.sort((a, b) => b.score - a.score);
}
export function advies(ctx, kent = []) { const r = combinaties(ctx, kent).find(x => !x.nadelen.length) || combinaties(ctx, kent)[0]; return r ? r.keuze : null; }

// zachte variatie binnen een keuze: elk huis anders, maar herkenbaar dezelfde bouwwijze (kans 0..1 vast per gebouw)
export function variatie(keuze, kans = .5) {
  const h = (k) => { const t = Math.sin((kans * 997 + k) * 12.9898) * 43758.5453; return t - Math.floor(t); };
  return { witgraad: keuze.afwerking === 'kalkwit' || keuze.afwerking === 'kleur' ? .75 + h(1) * .25 : 0, witOud: h(2) * .6, helling: .9 + h(3) * .2, rand: .8 + h(4) * .4, schouw: h(5) < .7 ? 'standaard' : 'ouder' };
}
const DAKVORM = { plat: { dakvorm: 'plat', dak: 'aarde' }, riet: { dakvorm: 'zadel', dak: 'riet' }, leien: { dakvorm: 'zadel', dak: 'steen' }, pannen: { dakvorm: 'zadel', dak: 'pannen' }, gewelf: { dakvorm: 'gewelf' } };
export function naarBouwwijze(keuze, kans = .5) {
  const v = variatie(keuze, kans);
  return { ...DAKVORM[keuze.dak] || DAKVORM.plat, bouw: keuze.muur === 'houtskelet' ? 'houtskelet' : keuze.muur === 'leem' ? 'leem' : 'steen', wit: v.witgraad, witOud: v.witOud,
    hellingdorp: keuze.schikking === 'terras' && keuze.dak === 'gewelf' && keuze.afwerking === 'kalkwit', schikking: keuze.schikking, afwerking: keuze.afwerking, muur: keuze.muur };
}

/* Uitzonderlijk goed (Thomas 22 dec): soms past een combinatie van plek, bouwwijze en functie zo goed dat er een karaktervol,
   eigen gebouw uit ontstaat; dat geeft vernaculaire architectuur haar eigenheid. Elke treffer: functie, waarom, het zichtbare
   kenmerk, en de bron (een echt voorbeeld) of 'nieuw' (afgeleid in de simulatie, nog na te kijken). Treffers blijven zeldzaam: de
   voorwaarden zijn streng, en het spel laat er hoogstens twee per dorp toe (de raad stelt ze voor als kans, nooit als plicht). */
export const FUNCTIES = ['wonen', 'stal', 'opslag', 'kaas', 'wijn', 'vis', 'duiven', 'water', 'dorsen'];
export const TREFFERS = [
  { id: 'kraaghut', functie: 'kaas', naam: 'Kraaggewelfhut bij de weide', kenmerk: 'ronde hut van droog gestapelde platte stenen, die naar binnen uitkragen tot een stenen koepel; buiten het dorp bij de zomerweide',
    waarom: 'geen hout nodig, dikke stenen schil houdt de kaas koel; de herder maakt en bewaart er zijn kaas', bron: 'Kreta, mitato: https://en.wikipedia.org/wiki/Mitato',
    test: (c, K, k) => c.hout < .25 && (c.steen >= .75 || c.lei >= .4) && c.helling >= .45 && (!k.muur || k.muur === 'raapsteen') },
  { id: 'duiventil', functie: 'duiven', naam: 'Duiventil met opengewerkte gevel', kenmerk: 'twee lagen; boven een gevel met een geometrisch rasterwerk van platte stenen (driehoeken, ruiten), gewit; bij water en vruchtbaar land',
    waarom: 'platte stenen laten zich tot een raster stapelen; duiven geven vlees en mest voor de velden, het rasterwerk toont de welvaart', bron: 'Tinos: https://www.visitgreece.gr/en/experiences/architecture/local-architecture/the-dovecotes-of-tinos',
    test: (c, K, k) => c.lei >= .5 && K.has('kalk') && c.kalk >= .4 },
  { id: 'kanava', functie: 'wijn', naam: 'Uitgegraven wijnkelder', kenmerk: 'een gewelfde deur in de helling; binnen uitgehouwen ruimtes met persvloer en kuipen in de grond',
    waarom: 'zacht vulkanisch gesteente is makkelijk uit te graven maar stevig; de kelder blijft het hele jaar koel en vochtig', bron: 'Santorini, kanaves: https://www.greekgastronomyguide.gr/en/item/kanaves-santorini-wine-cellars/',
    test: (c) => c.tuf >= .55 && c.helling >= .25 },
  { id: 'regendak', functie: 'water', naam: 'Gewit dak dat regen opvangt', kenmerk: 'platte daken met een lichte helling naar een spuwer; naast elk huis een regenbak met een gewitte kap',
    waarom: 'waar regen schaars is, is elk dak een opvangvlak; kalk houdt het dak schoon', bron: 'Cycladen: https://www.adfwebmagazine.jp/en/?p=267220',
    test: (c, K, k) => c.droog >= .8 && K.has('kalk') && (!k.dak || k.dak === 'plat' || k.dak === 'gewelf') },
  { id: 'veldkegel', functie: 'opslag', naam: 'Kegelschuur van veldsteen', kenmerk: 'ronde stenen schuur met een kegeldak van schuin gelegde platte kalkstenen en een topsteen, alleen in het veld',
    waarom: 'de stenen komen uit het veld en uit de uitgegraven regenbak; zonder mortel en snel te bouwen', bron: 'Apulië, trullo: https://en.wikipedia.org/wiki/Trullo',
    test: (c, K, k) => c.steen >= .7 && c.kalk >= .4 && c.hout < .35 && c.helling < .35 },
  { id: 'dorsrug', functie: 'dorsen', naam: 'Dorsvloer op de winderige rug', kenmerk: 'ronde, met stenen geplaveide vloer met een opstaande rand, op een open rug of half in de helling (wie toekijkt, zit op de helling)',
    waarom: 'de wind blaast het kaf weg bij het wannen', bron: 'Kreta, alonia: https://explorecrete.com/traditions/alonia',
    test: (c) => c.wind >= .75 && c.helling >= .15 && c.helling < .45 },
  { id: 'boothuis', functie: 'vis', naam: 'Vissershuis met botenstalling', kenmerk: 'rij smalle huisjes vlak aan het water: beneden een grote poort voor de boot (winterstalling), boven de woning; felle deuren',
    waarom: 'de boot staat droog in de winter, de visser woont erboven aan het water', bron: 'Milos, syrmata: https://en.wikipedia.org/wiki/Klima,_Milos',
    test: (c) => c.kust >= .75 && c.helling >= .4 },
  { id: 'gewelfstal', functie: 'stal', naam: 'Gewelfde stal onder het voorplein', kenmerk: 'onderaan de helling een tongewelf met een grote boogopening voor de lastdieren; erboven het voorplein en de woning',
    waarom: 'het gewelf draagt het plein van het hogere huis en blijft koel voor de dieren', bron: 'referentiefoto Thomas 22 dec (gewelvendorp op een helling)',
    test: (c, K, k) => K.has('gewelf') && c.kalk >= .3 && c.helling >= .35 && (!k.dak || k.dak === 'gewelf') && (!k.schikking || k.schikking === 'terras') },
  { id: 'rietschuur', functie: 'opslag', naam: 'Graanschuur op stenen poten', kenmerk: 'een smalle schuur met rieten lessenaarsdak op vier of zes stenen poten met platte kapstenen (muizen kunnen er niet langs)',
    waarom: 'riet en steen liggen bij de hand; het graan blijft droog en buiten bereik van muizen', bron: 'nieuw, naar de hórreo (Galicië, Asturië): algemene kennis, na te kijken', nieuw: true,
    test: (c, K, k) => c.riet >= .6 && c.steen >= .4 && c.droog < .4 },
  { id: 'windmuurtuin', functie: 'wonen', naam: 'Tuin in een ronde windmuur', kenmerk: 'een kleine ronde of ovale ommuurde tuin van droge steen tegen de wind, met één boom of moestuin in de luwte',
    waarom: 'waar de wind alles uitdroogt, maakt een hoge droge muur een eigen klimaat', bron: 'nieuw: afgeleid uit wind + losse steen; vergelijk Lanzarote (zocos), algemene kennis, na te kijken', nieuw: true,
    test: (c, K, k) => c.wind >= .8 && c.steen >= .5 && c.hout < .3 && c.helling < .3 },
];
export function treffers(ctx, kent = [], keuze = {}, functie = null) {
  const c = ctxVan(ctx), K = new Set(kent);
  return TREFFERS.filter(t => (!functie || t.functie === functie) && t.test(c, K, keuze)).map(({ test, ...t }) => t);
}

/* Mengvormen (Thomas 22 dec: "gewelf en plat dak, houtskelet en steen"): naast de hoofdmethode van het dorp (die blijft het gros:
   geen rommelig dorpsbeeld) mag een gebouw een tweede methode hebben, telkens op een vaste plaats en met een reden.
   Plaatsen: 'verdieping' (boven elkaar), 'sokkel' (de voet), 'volume' (een ander deel van het huis), 'boven' (bovenop het dak),
   'functie' (stal, schuur, werkplaats). Constructieve toets: zwaar draagt licht, de spatkracht van een gewelf wordt opgevangen
   (dikke muur, buurvolume of helling), en waar twee daken samenkomen loopt het water af.
   bouwkeuze (voor het spel): { hoofd: { muur, dak, afwerking, schikking }, neven: [{ id, deel, plaats }] (hoogstens 2), jaar } */
export const MENG = [
  { id: 'houtskelet-boven', deel: 'muur', plaats: 'verdieping', naam: 'Houtskelet op een stenen benedenverdieping', toets: 'zwaar draagt licht: steen onder, licht hout boven',
    eis: (c, K, h) => !['kalksteen', 'raapsteen'].includes(h.muur) ? st('uit', 'alleen op een stenen benedenverdieping') : c.hout < .3 ? st('uit', 'te weinig recht hout') : c.hout < .5 ? st('nadeel', 'hout is net genoeg; voor een verdieping in steen of een lager volume kiezen') : st('logisch', 'een lichte verdieping zonder de muur te verzwaren; snel bij te bouwen') },
  { id: 'steen-onder-hout', deel: 'muur', plaats: 'verdieping', naam: 'Steen boven op houtskelet', toets: 'zwaar op licht', eis: () => st('uit', 'zwaar kan niet op licht rusten') },
  { id: 'stenen-sokkel', deel: 'muur', plaats: 'sokkel', naam: 'Leem of houtskelet op een stenen sokkel', toets: 'de voet blijft droog',
    eis: (c, K, h) => !['leem', 'houtskelet'].includes(h.muur) ? st('uit', 'alleen onder leem of houtskelet') : c.steen < .2 ? st('nadeel', 'steen voor de sokkel moet aangevoerd worden') : st('logisch', 'opspattend regenwater en vocht uit de grond raken het leem niet') },
  { id: 'gewelf-plat', deel: 'dak', plaats: 'volume', naam: 'Gewelf over de hoofdkamer, plat dak over de aanbouw', toets: 'het lagere platte volume stut de voet van het gewelf; het platte dak watert af weg van de gewelfvoet',
    eis: (c, K, h) => h.dak !== 'gewelf' && h.dak !== 'plat' ? st('uit', 'past bij een dorp van gewelven of platte daken') : !K.has('gewelf') ? st('uit', 'gewelf nog niet gekend') : c.hout < .1 ? st('nadeel', 'ook een klein plat dak vraagt een paar balken') : st('logisch', 'de grote kamer krijgt het gewelf, bijkamers het goedkopere platte dak') },
  { id: 'gewelf-terras', deel: 'dak', plaats: 'boven', naam: 'Gewelf opgevuld tot een plat terras', toets: 'de vulling over de flanken drukt de spatkracht naar beneden in de dikke muur',
    eis: (c, K, h) => h.dak !== 'gewelf' ? st('uit', 'alleen op een gewelf') : c.kalk < .3 ? st('nadeel', 'de vulling vraagt een kalklaag om waterdicht te zijn') : st('logisch', 'een vlak terras voor drogen en slapen, en het hogere huis krijgt een voorplein') },
  { id: 'riet-aanbouw', deel: 'dak', plaats: 'functie', naam: 'Rieten lessenaar over stal of schuur', toets: 'het lichte dak leunt tegen de stenen gevel; de goot ligt aan de buitenkant',
    eis: (c, K, h) => c.riet < .35 ? st('uit', 'geen riet in de buurt') : h.dak === 'riet' ? st('uit', 'het hoofddak is al riet') : st('logisch', 'een stal of schuur hoeft geen duur dak; riet ligt bij de beek') },
  { id: 'pannen-loggia', deel: 'dak', plaats: 'volume', naam: 'Pannendak met een plat terras over de loggia', toets: 'het platte deel ligt lager dan de goot van het pannendak',
    eis: (c, K, h) => h.dak !== 'pannen' ? st('uit', 'alleen bij een dorp van pannendaken') : st('logisch', 'het terras boven de loggia vangt de zon; het pannendak houdt het huis droog') },
  { id: 'naakt-stal', deel: 'afwerking', plaats: 'functie', naam: 'Stal en schuur ongewit', toets: '—',
    eis: (c, K, h) => h.afwerking !== 'kalkwit' && h.afwerking !== 'kleur' ? st('uit', 'het dorp wit niet') : st('logisch', 'kalk gaat eerst naar de woningen; stallen blijven in de steen') },
];
export function mengOpties(ctx, kent = [], hoofd = {}) {
  const c = ctxVan(ctx), K = new Set(kent);
  return MENG.map(m => { const [status, reden] = m.eis(c, K, hoofd); return { id: m.id, deel: m.deel, plaats: m.plaats, naam: m.naam, toets: m.toets, status, reden }; });
}

/* De raad (stap 4): om de 5 jaar of bij een bepalende gebeurtenis legt de raad 2-3 mogelijkheden voor, met advies en reden.
   Traagheid hoort erbij (geen rommelig dorp): wat er is blijft eerste voorstel, tenzij het niet meer kan of een andere keuze
   duidelijk beter is (WINST). De muur wisselt het traagst (de bouwers kennen hun ambacht); dak en afwerking eerst.
   raadVoorstel(ctx, kent, huidig) → [{ keuze, soort: 'behouden'|'verbeteren'|'anders', reden, score, nadelen }] (eerste = advies) */
export const WINST = .07;
export function raadVoorstel(ctx, kent = [], huidig = null) {
  const cs = combinaties(ctx, kent); if (!cs.length) return [];
  const delen = ['muur', 'dak', 'afwerking', 'schikking'], gelijk = (a, b) => delen.every(d => a[d] === b[d]), verschil = (a, b) => delen.filter(d => a[d] !== b[d]);
  const nu = huidig && cs.find(c => gelijk(c.keuze, huidig));
  // beste keuze die hoogstens twee bouwdelen verandert en de muur behoudt (een geleidelijke stap)
  const nuS = nu ? nu.score : 0, stap = huidig ? cs.find(c => !gelijk(c.keuze, huidig) && verschil(c.keuze, huidig).length <= 2 && (c.keuze.muur === huidig.muur || c.score - nuS > 2 * WINST)) : null;   // een andere muur alleen bij een grote winst (bv. kalk ontdekt)
  const beste = cs[0], out = [];
  if (nu && !(stap && stap.score - nu.score > WINST)) out.push({ ...nu, soort: 'behouden', reden: nu.nadelen.length ? 'wat we kennen, al blijft: ' + nu.nadelen.join('; ') : 'het dorp bouwt zoals het bouwt; niets dwingt tot verandering' });
  if (stap && (!nu || stap.score - nu.score > WINST)) out.push({ ...stap, soort: 'verbeteren', reden: 'nieuw: ' + verschil(stap.keuze, huidig).map(d => d + ' ' + stap.keuze[d]).join(', ') + (nu ? '' : ' (de oude manier kan niet meer)') });
  if (nu && !out.some(o => o.soort === 'behouden')) out.push({ ...nu, soort: 'behouden', reden: 'blijven bij wat we kennen' });
  const alt = cs.find(c => !out.some(o => gelijk(o.keuze, c.keuze)) && (!huidig || c.keuze.muur !== huidig.muur || verschil(c.keuze, huidig).length > 2));
  if (alt && out.length < 3) out.push({ ...alt, soort: 'anders', reden: 'een andere manier van bouwen; oude huizen blijven zoals ze zijn' });
  if (!out.length) out.push({ ...beste, soort: 'anders', reden: 'de eerste bouwwijze van het dorp' });
  return out.slice(0, 3);
}
