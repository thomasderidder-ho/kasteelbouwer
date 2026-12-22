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

const GEM = { helling: .2, hout: .35, steen: .6, kalk: .4, riet: .3, klei: .3, lei: 0, leem: .5, wind: .4 };
const st = (status, reden, score = status === 'logisch' ? .8 : status === 'nadeel' ? .45 : 0) => [status, reden, status === 'nadeel' ? Math.min(score, .45) : status === 'uit' ? 0 : score];   // een nadeel scoort nooit hoger dan .45

export const BOUWDELEN = {
  muur: [
    { id: 'raapsteen', naam: 'Raapsteen, droog gestapeld', eis: (c, K) => c.steen < .2 ? st('uit', 'te weinig losse steen') : st(c.steen >= .4 ? 'logisch' : 'nadeel', c.steen >= .4 ? 'stenen liggen voor het rapen; geen mortel nodig' : 'steen schaars: lange aanvoer', .55 + c.steen * .3) },
    { id: 'kalksteen', naam: 'Steen in kalkmortel', eis: (c, K) => !K.has('kalk') ? st('uit', 'kalk branden nog niet gekend') : c.steen < .3 ? st('uit', 'te weinig bouwsteen') : c.kalk < .25 ? st('nadeel', 'kalk moet aangevoerd worden', .4) : st('logisch', 'sterk en dicht; draagt gewelf en verdieping', .7 + c.kalk * .2 + c.steen * .1) },
    { id: 'leem', naam: 'Leem en adobe', eis: (c) => c.leem < .3 ? st('uit', 'geen bruikbare leem') : st(c.steen < .4 ? 'logisch' : 'nadeel', c.steen < .4 ? 'leem ligt overal waar steen ontbreekt' : 'er is betere steen in de buurt', .5 + c.leem * .3 - c.steen * .2) },
    { id: 'houtskelet', naam: 'Houtskelet met vlechtwerk en leem', eis: (c, K) => c.hout < .35 ? st('uit', 'te weinig recht hout') : st(c.hout >= .5 ? 'logisch' : 'nadeel', c.hout >= .5 ? 'veel hout: snel gebouwd, licht' : 'hout is net genoeg; brand- en rotgevoelig', .45 + c.hout * .35) },
  ],
  dak: [
    { id: 'plat', naam: 'Plat dak van aangestampte aarde op balken', eis: (c, K, k) => c.hout < .12 ? st('nadeel', 'balken zijn schaars: korte overspanningen', .4) : st('logisch', 'eenvoudig, droog klimaat; het dak is ook een terras', .6 + (1 - c.hout) * .1) },
    { id: 'riet', naam: 'Riet, één helling (lessenaar)', eis: (c, K, k) => c.riet < .35 ? st('uit', 'geen riet in de buurt') : k.muur === 'kalksteen' ? st('nadeel', 'een sterke muur verdient een duurzamer dak', .45) : st('logisch', 'riet groeit aan de beek; licht en snel, onderhoud elke paar jaar', .5 + c.riet * .3) },
    { id: 'leien', naam: 'Zadeldak met leien (platte stenen)', eis: (c, K, k) => !K.has('zadeldak') ? st('uit', 'zadeldak nog niet gekend') : c.lei < .4 ? st('uit', 'geen splijtbare steen') : c.hout < .3 ? st('nadeel', 'zwaar dak op schaars hout', .45) : k.muur === 'leem' ? st('nadeel', 'leem draagt het gewicht slecht', .4) : st('logisch', 'leisteen in de buurt; gaat generaties mee', .62 + c.lei * .3) },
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
    { id: 'terras', naam: 'Gestapeld op de helling (dak = voorplein)', eis: (c, K, k) => c.helling < .35 ? st('uit', 'te vlak: niets om op te stapelen') : k.dak && !(k.dak === 'plat' || k.dak === 'gewelf') ? st('uit', 'alleen een plat dak of gewelf kan een plein zijn') : k.muur && k.muur !== 'kalksteen' && k.muur !== 'raapsteen' ? st('uit', 'de muren moeten het huis erboven dragen') : st('logisch', 'de helling wordt bouwgrond; elk dak een terras', .55 + c.helling * .3) },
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
