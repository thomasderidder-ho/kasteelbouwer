/* Wat de vogelkenner weet. Per vogel (sleutel van SOORT2): naam, waar je hem ziet, wanneer, kenmerken in kindertaal en op wie hij lijkt.
   waar     een of meer sleutels uit PLEK
   jaar     'heel' het hele jaar | 'zomer' | 'winter' | 'trek' (op doortocht)
   kijk     waar je op let, het duidelijkste eerst
   lijkt    vogels waarmee je hem kan verwarren (goede tegenspelers in een zoekopdracht)
   Voorkomen nagekeken voor Corsica: en.wikipedia.org/wiki/List_of_birds_of_Corsica en de reisverslagen van Honeyguide (2023) en LPO (2016).
   Kenmerken: per soort nagelezen op 26-12-2026, zie BRON onderaan; wat geen bron bevestigde staat in ONBEVESTIGD. */
export const PLEK = { bos: 'In het bos', struik: 'In struiken en maquis', open: 'Weide en akker', rots: 'Rotsen en kliffen', beek: 'Langs de beek', water: 'Meer en moeras', kust: 'Aan zee', lucht: 'Hoog in de lucht', kamp: 'Bij de mensen' };
export const JAAR = { heel: 'Het hele jaar', zomer: 'Enkel in de zomer', winter: 'Vooral in de winter', trek: 'Op doortocht' };
export const KENNER = {
  putter: { naam: 'Putter', waar: ['open', 'kamp'], jaar: 'heel', kijk: ['Rood gezicht', 'Brede gele band op zwarte vleugel', 'Hangt aan distels'], lijkt: ['vink', 'koolmees'] },
  vink: { naam: 'Vink (man)', waar: ['bos', 'kamp'], jaar: 'heel', kijk: ['Blauwgrijze kruin', 'Roestroze borst', 'Twee witte strepen op de vleugel'], lijkt: ['roodborst', 'klauwier', 'vinkv'] },
  vinkv: { naam: 'Vink (vrouw)', waar: ['bos', 'kamp'], jaar: 'heel', kijk: ['Bruingrijs, zonder felle kleuren', 'Zelfde twee witte vleugelstrepen als de man'], lijkt: ['mus', 'nachtegaal'] },
  mus: { naam: 'Italiaanse mus', waar: ['kamp', 'open'], jaar: 'heel', kijk: ['Kastanjebruine kruin', 'Witte wangen', 'Zwarte bef'], lijkt: ['vinkv', 'roodborsttapuit'] },
  koolmees: { naam: 'Koolmees', waar: ['bos', 'kamp'], jaar: 'heel', kijk: ['Zwarte kop met witte wang', 'Zwarte streep over een gele buik'], lijkt: ['pimpelmees', 'zwartkop'] },
  pimpelmees: { naam: 'Pimpelmees', waar: ['bos'], jaar: 'heel', kijk: ['Blauw petje', 'Zwart streepje door het oog', 'Kleiner dan de koolmees'], lijkt: ['koolmees', 'boomklever'] },
  boomklever: { naam: 'Corsicaanse boomklever', waar: ['bos'], jaar: 'heel', kijk: ['Loopt met de kop omlaag langs de stam', 'Zwart petje, witte wenkbrauw', 'Leeft enkel op Corsica'], lijkt: ['pimpelmees', 'specht'] },
  winterkoning: { naam: 'Winterkoning', waar: ['struik', 'beek', 'bos'], jaar: 'heel', kijk: ['Heel klein en rond', 'Staartje recht omhoog', 'Lichte wenkbrauw'], lijkt: ['nachtegaal', 'vinkv'] },
  nachtegaal: { naam: 'Nachtegaal', waar: ['struik', 'beek'], jaar: 'zomer', kijk: ['Effen warmbruin', 'Rosse staart', 'Zit verstopt, zingt ook in de nacht'], lijkt: ['winterkoning', 'merelv', 'roodborst'] },
  zwartkop: { naam: 'Zwartkop (man)', waar: ['bos', 'struik'], jaar: 'heel', kijk: ['Zwart petje tot aan het oog', 'Verder grijs'], lijkt: ['grasmus', 'koolmees'] },
  grasmus: { naam: 'Kleine zwartkop (man)', waar: ['struik'], jaar: 'heel', kijk: ['Zwarte kap tot onder het oog', 'Rood rond het oog', 'Witte keel'], lijkt: ['zwartkop', 'roodborsttapuit'] },
  roodborsttapuit: { naam: 'Roodborsttapuit (man)', waar: ['struik', 'open'], jaar: 'heel', kijk: ['Zwarte kop', 'Witte vlek in de hals', 'Oranje borst', 'Zit bovenop een struik'], lijkt: ['roodborst', 'grasmus'] },
  roodborst: { naam: 'Roodborst', waar: ['bos', 'kamp', 'struik'], jaar: 'heel', kijk: ['Oranje gezicht en borst', 'Bruine rug', 'Grote donkere ogen'], lijkt: ['roodborsttapuit', 'vink'] },
  merel: { naam: 'Merel (man)', waar: ['bos', 'kamp', 'struik'], jaar: 'heel', kijk: ['Helemaal zwart', 'Oranjegele snavel en oogring'], lijkt: ['kraai', 'rotslijster', 'waterspreeuw'] },
  merelv: { naam: 'Merel (vrouw)', waar: ['bos', 'kamp', 'struik'], jaar: 'heel', kijk: ['Donkerbruin, niet zwart', 'Lichtere gestreepte keel'], lijkt: ['nachtegaal', 'rotslijster'] },
  rotslijster: { naam: 'Blauwe rotslijster (man)', waar: ['rots'], jaar: 'heel', kijk: ['Helemaal donkerblauw', 'Lange dunne snavel', 'Zit bovenop een rots'], lijkt: ['merel'] },
  kwik: { naam: 'Witte kwikstaart', waar: ['open', 'beek', 'kamp'], jaar: 'winter', kijk: ['Wipt met zijn lange staart', 'Wit gezicht, zwarte bef', 'Stapt over de grond'], lijkt: ['koolmees', 'waterspreeuw'] },
  klauwier: { naam: 'Grauwe klauwier (man)', waar: ['struik', 'open'], jaar: 'zomer', kijk: ['Zwart boevenmasker', 'Grijze kop', 'Roestbruine rug'], lijkt: ['vink', 'torenvalk'] },
  waterspreeuw: { naam: 'Waterspreeuw', waar: ['beek'], jaar: 'heel', kijk: ['Rond en donkerbruin', 'Grote witte bef', 'Duikt in de beek'], lijkt: ['merel', 'kwik'] },
  koekoek: { naam: 'Koekoek', waar: ['bos', 'open'], jaar: 'zomer', kijk: ['Grijs met streepjes op de buik', 'Lange staart', 'Gele poten en gele oogring'], lijkt: ['houtduif', 'torenvalk', 'tortel'] },
  hop: { naam: 'Hop', waar: ['open', 'kamp'], jaar: 'heel', kijk: ['Kuif als een waaier', 'Zwart-witte vleugels', 'Lange kromme snavel'], lijkt: ['gaai', 'bijeneter'] },
  bijeneter: { naam: 'Bijeneter', waar: ['open', 'lucht'], jaar: 'zomer', kijk: ['Gele keel, blauwgroene buik', 'Kastanjebruine kruin', 'Vangt bijen in de vlucht'], lijkt: ['ijsvogel', 'hop'] },
  ijsvogel: { naam: 'IJsvogel', waar: ['beek', 'water'], jaar: 'heel', kijk: ['Felblauwe rug, oranje buik', 'Lange rechte snavel', 'Zit stil boven het water'], lijkt: ['bijeneter'] },
  specht: { naam: 'Grote bonte specht (man)', waar: ['bos'], jaar: 'heel', kijk: ['Zwart-wit met rood onder de staart', 'Zit rechtop tegen de stam', 'Roffelt op hout'], lijkt: ['boomklever'] },
  houtduif: { naam: 'Houtduif', waar: ['bos', 'open'], jaar: 'heel', kijk: ['Witte vlek in de hals', 'Witte streep op de vleugel', 'Groot en dik'], lijkt: ['tortel', 'koekoek'] },
  tortel: { naam: 'Zomertortel', waar: ['bos', 'open'], jaar: 'zomer', kijk: ['Rosse veren met donkere kern', 'Zwart-witte streepjes in de hals', 'Kleiner dan de houtduif'], lijkt: ['houtduif'] },
  gaai: { naam: 'Gaai', waar: ['bos'], jaar: 'heel', kijk: ['Blauw vlekje op de vleugel', 'Zwarte snor', 'Wit boven de staart in de vlucht'], lijkt: ['hop', 'houtduif'] },
  kraai: { naam: 'Bonte kraai', waar: ['open', 'kamp', 'kust'], jaar: 'heel', kijk: ['Grijs lijf', 'Zwarte kop, vleugels en staart'], lijkt: ['raaf', 'merel'] },
  raaf: { naam: 'Raaf', waar: ['rots', 'lucht'], jaar: 'heel', kijk: ['Groter dan een kraai, helemaal zwart', 'Zware snavel', 'Staart als een wig in de vlucht'], lijkt: ['kraai', 'aalscholver'] },
  patrijs: { naam: 'Rode patrijs', waar: ['open', 'struik'], jaar: 'heel', kijk: ['Rode snavel en rode poten', 'Zwart halssnoer', 'Loopt weg in plaats van te vliegen'], lijkt: ['tortel', 'eendv'], nota: 'Door mensen ingevoerd op Corsica' },
  wouw: { naam: 'Rode wouw', waar: ['lucht', 'open'], jaar: 'heel', kijk: ['Gevorkte rosse staart', 'Lange vleugels met een lichte vlek onderaan'], lijkt: ['buizerd', 'arend'] },
  buizerd: { naam: 'Buizerd', waar: ['bos', 'lucht'], jaar: 'heel', kijk: ['Brede vleugels, ronde korte staart', 'Bruin, met een lichte band over de borst', 'Zweeft in rondjes'], lijkt: ['wouw', 'arend'] },
  arend: { naam: 'Steenarend', waar: ['rots', 'lucht'], jaar: 'heel', kijk: ['Zeer groot en donker', 'Goudbruine nek', 'Vingers aan de vleugeltoppen'], lijkt: ['buizerd', 'visarend'] },
  torenvalk: { naam: 'Torenvalk (man)', waar: ['open', 'rots'], jaar: 'heel', kijk: ['Rosse rug met zwarte vlekjes', 'Grijze kop en staart', 'Blijft in de lucht op één plek hangen'], lijkt: ['slechtvalk', 'koekoek'] },
  slechtvalk: { naam: 'Slechtvalk', waar: ['rots', 'kust'], jaar: 'heel', kijk: ['Zwarte snor op een witte wang', 'Blauwgrijze rug', 'Fijne streepjes op de buik'], lijkt: ['torenvalk', 'koekoek'] },
  visarend: { naam: 'Visarend', waar: ['kust', 'rots'], jaar: 'heel', kijk: ['Witte kop met donkere streep door het oog', 'Witte buik', 'Vangt vis met zijn poten'], lijkt: ['arend', 'meeuw'] },
  kerkuil: { naam: 'Kerkuil', waar: ['kamp', 'open'], jaar: 'heel', kijk: ['Wit gezicht als een hart', 'Zwarte ogen', 'Vliegt zonder geluid in de nacht'], lijkt: ['dwergooruil'] },
  dwergooruil: { naam: 'Dwergooruil', waar: ['bos', 'kamp'], jaar: 'heel', kijk: ['Klein, met twee oortjes van veren', 'Gele ogen', 'Ziet eruit als boomschors'], lijkt: ['kerkuil'] },
  gierzwaluw: { naam: 'Gierzwaluw', waar: ['lucht'], jaar: 'zomer', kijk: ['Vleugels als een sikkel', 'Helemaal donker', 'Landt nooit op een tak'], lijkt: ['zwaluw'] },
  zwaluw: { naam: 'Boerenzwaluw', waar: ['kamp', 'open', 'lucht'], jaar: 'zomer', kijk: ['Lange draden aan de staart', 'Rood gezicht', 'Glanzend blauwe rug'], lijkt: ['gierzwaluw'] },
  meeuw: { naam: 'Geelpootmeeuw', waar: ['kust', 'water'], jaar: 'heel', kijk: ['Gele poten', 'Rode stip op de gele snavel', 'Grijze rug'], lijkt: ['visarend', 'zilverreiger'] },
  aalscholver: { naam: 'Kuifaalscholver', waar: ['kust', 'rots'], jaar: 'heel', kijk: ['Groenzwart met lange hals', 'Kuifje in de broedtijd', 'Duikt naar vis'], lijkt: ['raaf', 'meerkoet'] },
  reiger: { naam: 'Blauwe reiger', waar: ['water', 'beek'], jaar: 'winter', kijk: ['Grijs en groot, lange hals', 'Zwarte sliert achter het oog', 'Vliegt met ingetrokken hals'], lijkt: ['kraanvogel', 'zilverreiger'] },
  zilverreiger: { naam: 'Kleine zilverreiger', waar: ['water', 'kust'], jaar: 'winter', kijk: ['Helemaal wit', 'Zwarte snavel, zwarte poten', 'Gele tenen'], lijkt: ['reiger', 'flamingo'] },
  kraanvogel: { naam: 'Kraanvogel', waar: ['open', 'lucht'], jaar: 'trek', kijk: ['Rood vlekje op de kruin', 'Veren hangen over de staart', 'Vliegt met gestrekte hals, in een V'], lijkt: ['reiger'] },
  flamingo: { naam: 'Flamingo', waar: ['water'], jaar: 'winter', kijk: ['Roze met heel lange poten', 'Knik in de snavel'], lijkt: ['zilverreiger', 'reiger'] },
  eend: { naam: 'Wilde eend (man)', waar: ['water', 'beek'], jaar: 'heel', kijk: ['Groene kop, witte halsring', 'Bruine borst', 'Blauwe vlek op de vleugel'], lijkt: ['eendv', 'meerkoet'] },
  eendv: { naam: 'Wilde eend (vrouw)', waar: ['water', 'beek'], jaar: 'heel', kijk: ['Bruin gevlekt', 'Zelfde blauwe vlek als de man'], lijkt: ['eend', 'meerkoet'] },
  meerkoet: { naam: 'Meerkoet', waar: ['water'], jaar: 'heel', kijk: ['Zwart met witte snavel en wit voorhoofd', 'Knikt met de kop bij het zwemmen'], lijkt: ['eendv', 'aalscholver'] },
};
/* Waar de kenmerken, de lengte en de spanwijdte zijn nagelezen. wp = en.wikipedia.org/wiki/..., nat = Birds of Europe, Naturalis (birds-europe.linnaeus.naturalis.nl, soortnummer), rspb = rspb.org.uk/birds-and-wildlife/... */
const wp = (t, ...m) => ['https://en.wikipedia.org/wiki/' + t, ...m], nat = n => 'https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=' + n, rspb = t => 'https://rspb.org.uk/birds-and-wildlife/' + t;
export const BRON = {
  putter: wp('European_goldfinch'), vink: wp('Common_chaffinch'), vinkv: wp('Common_chaffinch'), mus: wp('Italian_sparrow'), koolmees: wp('Great_tit'), pimpelmees: wp('Eurasian_blue_tit'), boomklever: wp('Corsican_nuthatch'), winterkoning: wp('Eurasian_wren'), nachtegaal: wp('Common_nightingale'), zwartkop: wp('Eurasian_blackcap', rspb('blackcap')),
  grasmus: wp('Sardinian_warbler', nat(130908), 'https://oiseaux.net/birds/sardinian.warbler.html'), roodborsttapuit: wp('European_stonechat', rspb('stonechat')), roodborst: wp('European_robin'), merel: wp('Common_blackbird'), merelv: wp('Common_blackbird'), rotslijster: wp('Blue_rock_thrush'), kwik: wp('White_wagtail', nat(130829)), klauwier: wp('Red-backed_shrike', nat(130971), rspb('red-backed-shrike')), waterspreeuw: wp('White-throated_dipper', 'https://birdforum.net/opus/White-throated_Dipper'),
  koekoek: wp('Common_cuckoo'), hop: wp('Eurasian_hoopoe', nat(130768)), bijeneter: wp('European_bee-eater', nat(130761)), ijsvogel: wp('Common_kingfisher'), specht: wp('Great_spotted_woodpecker'), houtduif: wp('Common_wood_pigeon'), tortel: wp('European_turtle_dove'), gaai: wp('Eurasian_jay'), kraai: wp('Hooded_crow'), raaf: wp('Common_raven'), patrijs: wp('Red-legged_partridge'),
  wouw: wp('Red_kite', rspb('red-kite')), buizerd: wp('Common_buzzard', rspb('buzzard')), arend: wp('Golden_eagle'), torenvalk: wp('Common_kestrel'), slechtvalk: wp('Peregrine_falcon'), visarend: wp('Osprey'), kerkuil: wp('Western_barn_owl'), dwergooruil: wp('Eurasian_scops_owl', 'https://birdfact.com/birds/scops-owl'),
  gierzwaluw: wp('Common_swift'), zwaluw: wp('Barn_swallow'), meeuw: wp('Yellow-legged_gull'), aalscholver: wp('European_shag', 'https://birdlife.org/news/2022/01/10/seabird-of-the-month-european-shag-mediterranean-subspecies-gulosus-aristotelis-desmarestii'), reiger: wp('Grey_heron'), zilverreiger: wp('Little_egret'), kraanvogel: wp('Common_crane', nat(130563)), flamingo: wp('Greater_flamingo'), eend: wp('Mallard'), eendv: wp('Mallard'), meerkoet: wp('Eurasian_coot'),
};
/* getoond of getekend, maar in geen van de geraadpleegde bronnen gevonden: uit algemene kennis */
export const ONBEVESTIGD = {
  boomklever: 'loopt met de kop omlaag (gedrag van boomklevers in het algemeen)', zwartkop: 'pet loopt tot aan het oog', rotslijster: 'zit bovenop een rots', ijsvogel: 'blauwe baardstreep', waterspreeuw: 'kleur van de buik op Corsica: kastanjebruin of zwart, bronnen geven de ondersoort niet', houtduif: 'kleur van poten en snavel', patrijs: 'Wikipedia noemt Corsica natuurlijk gebied, de lijst van Corsica noemt hem ingevoerd; de lijst gevolgd', wouw: 'kleur van het oog', arend: 'vingers aan de vleugeltoppen, bevederde poten', buizerd: 'kleur van oog, washuid en poten', aalscholver: 'groen oog, gele mondhoek', gierzwaluw: 'landt nooit op een tak (bron zegt enkel dat hij zich aan steile vlakken vastklampt)', merelv: 'gestreepte keel (bron: bruinwit)', meerkoet: 'rood oog',
};
/* n vogels die samen op één plek kunnen zitten, met de gezochte erbij en eerst wie erop lijkt. r = eigen toeval 0..1 */
export function samen(doel, n = 6, plek = null, r = Math.random) {
  const K = KENNER[doel], p = plek ?? K.waar[Math.floor(r() * K.waar.length)], buren = Object.keys(KENNER).filter(k => k !== doel && KENNER[k].waar.includes(p)).map(k => [k, (K.lijkt.includes(k) ? 0 : 1) + r()]).sort((a, b) => a[1] - b[1]).map(a => a[0]).slice(0, n - 1);
  const uit = [doel, ...buren]; for (let i = uit.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [uit[i], uit[j]] = [uit[j], uit[i]]; } return { plek: p, vogels: uit };
}
