/* Alle modellen van jaar 1 met een kort bouwkundig oordeel. advies: goed, bij (bijsturen) of nieuw (opnieuw).
   m = wat het toneel moet tonen. punten = [onderwerp, tekst]. bron = sleutels uit BRON. gemeld = wordt al in een andere thread aangepakt. */
export const BRON = {
  riet1: ['Thatch Advice Centre: water reed', 'https://www.thatchadvicecentre.co.uk/thatch-information/thatching-materials/water-reed'],
  riet2: ['Conservation Handbooks: riet oogsten en stapelen', 'https://conservationhandbooks.com/?p=3905'],
  riet3: ['Vakfederatie Rietdekkers: kwaliteit riet', 'https://www.riet.com/media/vfr/pdf/gids-techniek-10-kwaliteit-riet-als-dakbedekking-4e-druk-2005.pdf'],
  camargue: ['Riet snijden in de Camargue', 'https://www.avignon-et-provence.com/en/traditions/reed-camargue'],
  cabane: ['Parc de Camargue: traditionele bouwkunst', 'https://www.parc-camargue.fr/Local/gus/files/3869/Cahier_techniqu_n9_Arts_de_baEtir_traditionnels_en_Camargue.pdf'],
  eamta: ['EAMTA: eisen voor een rieten dak', 'https://eamta.co.uk/media/cm3dhnkx/guidance-construction-specifications-for-water-reed-thatch-fixed-new-to-a-roof-frame.pdf'],
  horde: ['Conservation Handbooks: gevlochten horden', 'https://conservationhandbooks.com/woodlands-introduction/green-woodworking/hurdles/'],
  geithek: ['Britse richtlijn geiten houden', 'https://assets.publishing.service.gov.uk/media/64a2d59545b6a2000c3d47bd/Code_of_recommendations_for_the_welfare_of_livestock_goats.pdf'],
  geitstal: ['NC State: stal voor geiten', 'https://content.ces.ncsu.edu/housing-and-facilities-for-meat-goats'],
  muis: ['Wikipedia: staddle stones', 'https://en.wikipedia.org/wiki/Staddle_stones'],
  muur2: ['Conservation Handbooks: een droge muur opbouwen', 'https://conservationhandbooks.com/dry-stone-walling-introduction/rebuilding-a-free-standing-wall/building/'],
  zeil: ['Vikings Online: tenten van zeildoek', 'https://wiki.vikingsonline.org.uk/Sail_tents'],
  muur: ['Conservation Handbooks: droge muren', 'https://conservationhandbooks.com/?p=569'],
  stapelen: ['Wood Heat: brandhout stapelen', 'https://woodheat.org/stacking-firewood.html'],
  brand: ['Cornell: brandhout drogen', 'https://franklin.cce.cornell.edu/energy-and-environment/storing-and-drying-firewood'],
  vis: ['FAO: droogrekken voor vis', 'https://www.fao.org/fishery/docs/DOCUMENT/Burundi/lakeTanganyika.pdf'],
  kastanje: ['Educorsica: kastanjes drogen op Corsica', 'https://educorsica.fr/phocadownload/pdf/u_mio_mondu/2_les_savoir_faire_insulaires.pdf'],
  zwengel: ['Akvopedia: zwengelput', 'https://akvopedia.org/wiki/Counterpoise_lift'],
  hooitouw: ['Roscommon Herald: hooimijt met touwen', 'https://www.roscommonherald.ie/news/county-roscommon-men-demonstrate-how-to-build-and-secure-a-traditional-cock-of-hay_arid-103918.html'],
  hooi: ['Scythe Cymru: hooi met de hand', 'https://scythecymru.co.uk/hand-hay-making/'],
  vlieger1: ['My Best Kite: geschiedenis en verhoudingen', 'https://www.my-best-kite.com/diamond-kite.html'],
  vlieger2: ['KiteSoar: een eenvoudige vlieger maken', 'https://www.kitesoar.com/articles/04-how-to-make-a-simple-diamond-kite.shtml'],
  plaat1: ['Guide toiture: gewicht van een dak van steenplaten', 'https://www.guide-toiture.com'],
  plaat2: ['Tetti Nustrali: Corsicaanse daken van steenplaten', 'https://www.tetti-nustrali.com'],
  mijt2: ['Mother Earth News: hout stapelen', 'https://www.motherearthnews.com/homesteading-and-livestock/stacking-wood-zmaz94onzraw/'],
  grens: ['Yorkshire Historical Dictionary: merestone', 'https://yorkshiredictionary.york.ac.uk/words/merestone'],
  velden: ['Wikipedia: field system', 'https://en.wikipedia.org/wiki/Field_system'],
  vlieger3: ['Wikipedia: diamond kite', 'https://en.wikipedia.org/wiki/Diamond_kite'],
};
const b = (id, o = {}) => ({ id, soort: id, ...o }), v = (id, op) => ({ id, soort: id, op }), d = (id, ding, o = {}) => ({ id, ding, ...o }), w = (id, o) => d(id, 'vondst', o);
const HERZIEN = {'skelet': 'Opnieuw bekeken na jouw opmerking: zaagsel, afgezaagde stukken, spaanders en manden leem liggen op de grond.', 'steen': 'Bijgestuurd: de randen van de stenen zijn scherper gebroken, met vollere voegen.', 'steendak': 'Bijgestuurd: de platen zijn een kwart dunner en er steekt geen zijvlak meer uit.', 'leem': 'Bijgestuurd: de leem is minder glad, je ziet dat hij met de hand gestreken is.'};
const g = (stuk, naam, kort, punten, bron) => ({ m: d('gevel-' + stuk, 'gevel', { stuk }), naam, nieuw: 1, eerste: 1, ronde: HERZIEN[stuk] ? 2 : 1, kort: HERZIEN[stuk] ?? kort, punten, bron });
export const LIJST = [
  { groep: 'Bouwmaterialen van het dorp (proef, nog niet in het spel)', L: [
    g('skelet', 'Houtskelet in opbouw', 'Het eerste wat een gezin bouwt: stijlen, regels en schoren op een stenen voet, nog zonder vulling.', [['Constructie', 'De schoor in de hoek houdt het skelet recht in de wind. De stenen voet houdt het hout droog.']]),
    g('leem', 'Leem op vlechtwerk, 14 jaar oud', 'Vlechtwerk van twijgen met aan elke kant 5 cm leem. Op plaatsen waar regen opspat, is de leem losgekomen.', [['Slijtage', 'Onderaan en bij de hoeken breekt de leem het eerst. Daar zie je het vlechtwerk.'], ['Zwak punt', 'De gaten lijken nog wat plat en de leem is te glad voor handwerk.']]),
    g('plank', 'Planken, 12 jaar oud', 'Planken op de regels genageld, met een lat over elke naad. Het hout is grijs geworden.', [['Constructie', 'De lat dekt de naad af, zodat de plank kan krimpen zonder tocht.']]),
    g('overgang', 'Oud en nieuw door elkaar', 'Een huis van 15 jaar dat stuk voor stuk hersteld is: een vak met verse planken, een vak met verse leem en twee stijlen met een nieuwe voet.', [['Waarom', 'Een storm slaat één vak stuk, niet het hele huis. De speler ziet dus waar en wanneer er gewerkt is.'], ['Zwak punt', 'De verse leem is nog een te egaal vlak.']]),
    g('stal', 'Houten stal', 'Links een luik, in het midden een deur die half openstaat, rechts een staldeur in twee helften.', [['Deuren', 'De middelste deur draait op een houten stijl met een pin, zoals voor er een smid is. De andere hebben gesmede gehengen.'], ['Zwak punt', 'De ruimte achter de staldeur blijft donker en leeg.']]),
    g('steen', 'Stenen muur met rieten dak', 'Graniet in lagen, met hoekblokken die om en om in beide muren grijpen. Rieten dak van 30 cm dik.', [['Constructie', 'De grootste stenen liggen onderaan en op de hoeken. Staande voegen lopen niet door.'], ['Voet', 'Het dak druipt af in een strook aarde en kiezels, en het onderste stuk van de muur is vuil van spatwater.']]),
    g('naad', 'Muur die later verlengd is', 'Rechts van de naad het oude huis, grijs verweerd. Links het stuk dat er later bij kwam. In het oude deel is een raam dichtgezet.', [['Lezen', 'De oude hoekblokken blijven in de muur zitten en vormen een rechte naad.']]),
    g('hoger', 'Muur die later opgehoogd is', 'Het onderste deel is 20 jaar oud, daarboven ligt een nieuw stuk voor een verdieping.', [['Lezen', 'De oude bovenrand van de muur blijft zichtbaar als een golvende lijn.']]),
    g('steendak', 'Dak van steenplaten', 'Platen van 4 tot 7 cm dik op zwaar timmerwerk, met één herstelde plek. Komt pas als er een zware muur onder staat.', [['Gewicht', 'Met sneeuw ongeveer 365 kg per m², tegenover 130 voor riet. Dat is een eigen berekening; het gewicht van de platen komt uit de bronnen. Daarom dikkere sporen, dichter bij elkaar.'], ['Zwak punt', 'De rijen liggen nog te recht en de platen zijn te gelijk van vorm.']], ['plaat1', 'plaat2']),
  ] },
  { groep: 'Nieuw: water halen', L: [
    { m: { ...b('oever', { el: .4 }), plek: 'eik' }, naam: 'Waterplaats aan de rivier', nieuw: 1, eerste: 1, ronde: 1, kort: 'Een stevige rand aan bestaand water, met treden. Water halen gaat er sneller.', punten: [['Opbouw', 'Eerst acht treden, dan zeven randstenen, dan twee gaffels met een ligger om kruiken aan te hangen. Gebruik de schuif om de bouw te volgen.'], ['Gebruik', 'De middelste stenen liggen laag en plat, zodat je kan knielen en scheppen.'], ['Zekerheid', 'Eigen ontwerp uit algemene bouwkennis, zonder bron.']] },
    { m: { ...b('oever', { el: .45 }), id: 'oever-bron', plek: 'kurk', az: -.96, midden: [-1.3, -1.4], dichter: .72 }, naam: 'Waterplaats bij een bron', nieuw: 1, eerste: 1, ronde: 2, kort: 'Bijgestuurd na jouw opmerking: het gootje is weg. Je ziet het water nu tussen de rotsen uit de grond komen en over een steen in het bekken vallen.', punten: [['Water', 'De bron ligt aan de hoogste kant, onder een dekrots. Wat te veel is, loopt over de laagste steen naar beneden.'], ['Later', 'Die overloop is een logisch begin voor irrigatie.'], ['Zekerheid', 'Eigen ontwerp uit algemene bouwkennis, zonder bron.']] },
  ] },
  { groep: 'Nieuw: vondsten en klein spul', L: [
    { m: w('schelp', { r: 1.1, h: .8, sz: 1, t: .45, el: .35 }), naam: 'Losse rots met een ader', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt. De rots volgt het gesteente van de plek: hier graniet met kwarts. Op kalk en zandsteen zitten er schelpen in, op lei kwarts, op lava holtes met kristallen.', punten: [['Zwak punt', 'Op deze pagina zie je enkel graniet. De andere gesteenten zie je op de andere eilanden.'], ['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: w('winterbron', { r: 1.5, h: .8, sz: 5, t: .45, el: .4 }), naam: 'Bron in de winter', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: water komt tussen de rotsen uit in een ondiepe kom met begroeide randen, russen en gebroken stenen.', punten: [['Bron', 'Vergeleken met foto’s van een beek met russen en een bemoste bron. De maten zijn een schatting.']] },
    { m: w('sporen', { r: 1.4, h: .6, sz: 2, t: .45, el: .4 }), naam: 'Vossenhol', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: een gang onder een rotsblok, uitgekrabde aarde ervoor en een spoor van pootafdrukken in één lijn.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: w('paddenstoel', { r: 1, h: .2, sz: 3, t: .45, el: .5 }), naam: 'Kring van paddenstoelen', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: hoedjes van verschillende grootte in een losse kring.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: { ...w('ringen', { r: .9, h: .8, sz: 2, t: .45, el: .3 }), midden: [1.5, 1.1] }, naam: 'Schijf van een boom', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: jaarringen met een donkerder hart, droogtescheuren en schors, met een blok erachter en spaanders op de grond.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: { ...w('zwerm', { r: .7, h: 1, op: 2.4 }), sz: 1, t: .45 }, naam: 'Bijenzwerm', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: een tros bijen aan een tak, met vliegende bijen op ware grootte eromheen.', punten: [['Zwak punt', 'Op deze pagina hangt de tak los in de lucht. In het spel hangt hij aan een boom.'], ['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: w('spoorpad', { r: 1.6, h: .1, sz: 2, t: .45, el: .65 }), naam: 'Nieuw paadje', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: ingedrukte voetafdrukken met tenen van een volwassene en een kind, in kaal gelopen grond.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('hand', 'hutvond', { id: 'hand', h: .66, dx: -.95, dz: .112, r: .2, dichter: .5, sz: 2, t: .45 }), naam: 'Hand in de leem', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: een kinderhand gedrukt in een verse plek leem op de hut.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('zwaluw', 'hutvond', { id: 'zwaluw', h: 1.12, dx: -.80, dz: .3, r: .2, dichter: .5, sz: 1, t: .45 }), naam: 'Zwaluwnest', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: een kommetje van moddertjes onder de dakrand, met een zwaluw op de rand.', punten: [['Bron', 'Vergeleken met een foto van nesten onder een dak. De maten zijn een schatting.']] },
    { m: w('uitzicht', { r: 1.3, h: 1, sz: 2, t: .45, el: .25 }), naam: 'Rots om op te zitten', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: een vlakke rots met iemand die er echt op zit.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: w('verhaal', { r: 1.7, h: 1, az: 3.7, sz: 2, t: .45, el: .3 }), naam: 'De verteller', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: een oudere op een blok hout, twee kinderen op de grond ervoor.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: w('schildpad', { r: .3, dichter: .75, h: .2, sz: 2, t: .4, el: .45 }), naam: 'Landschildpad', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt op ware grootte, ongeveer 20 cm. Ze stapt traag een rondje en rust soms om te knabbelen.', punten: [['Vorm', 'Het schild heeft vijf platen op de rug, vier op elke flank en een krans van smalle platen.'], ['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('dolfijn', 'zeevond', { r: 9, h: 1, sz: 2, t: .5, el: .2 }), naam: 'Dolfijnen', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: vier dieren van bijna 3 m. Meestal komen ze ademen in een lage boog, soms springt er een, met spatten en schuim.', punten: [['Kijk even', 'Wacht een paar tellen: ze zijn vaak onder water.'], ['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: w('vuurvlieg', { r: 4, h: 1, sz: 2, t: .93, el: .15 }), naam: 'Vuurvliegjes', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: kleine lichtjes die elk in hun eigen maat flitsen, boven het gras.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('schatten', 'schatten', { ids: ['gaatje', 'veer', 'slak', 'kurk', 'egel', 'gewei', 'galappel', 'denappel', 'glinster', 'cicade', 'drijfhout', 'ei', 'kastanje', 'slangenvel', 'schelp'], sz: 2, t: .45, el: .6, dichter: .6 }), naam: 'De verzameling van de kinderen', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: vijftien schatten op ware grootte, op een plankje met stenen eronder. In het spel mag de camera hier dichterbij komen.', punten: [['Wat ligt er', 'Een steen met een gaatje, een veer, een slakkenhuis, kurk, een zee-egel, een gewei, eikengallen, een dennenappel, een glimmende steen, het velletje van een cicade, drijfhout, een merelei, een kastanje, een slangenvel en een schelp.'], ['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('pluk-blad', 'pluk', { wat: 'blad', dichter: .7, sz: 0, t: .45, el: .55 }), naam: 'Wilde groenten', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: drie soorten rozetten tussen het gras, enkele in bloei.', punten: [['Bron', 'Vergeleken met een foto van paardenbloemen in het gras. De maten zijn een schatting.']] },
    { m: d('pluk-asperges', 'pluk', { wat: 'asperges', dichter: .6, sz: 5, t: .45, el: .35 }), naam: 'Wilde asperges', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: dunne scheuten tussen de draderige planten van vorig jaar.', punten: [['Zwak punt', 'De scheuten zijn zo dun als in het echt en vallen daardoor weinig op.'], ['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('pluk-schelpen', 'pluk', { wat: 'schelpen', sz: 0, t: .45, el: .4, az: .3 }), naam: 'Mosselen op de rotsen', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: een vlekkerig tapijt van mosselen met zeepokken, op rotsen aan de waterlijn.', punten: [['Bron', 'Vergeleken met een foto van mosselen op een rots. De maten zijn een schatting.']] },
    { m: d('pluk-honing', 'pluk', { wat: 'honing', sz: 1, t: .4, dichter: .7 }), naam: 'Bijennest', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: raten in een spleet van een echte boom met een dikke stam.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('hulp-takken', 'kampding', { hulp: 0, sz: 0, t: .45, el: .45 }), naam: 'Takken om te rapen', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: afgevallen takken met zijtwijgen en dorre bladeren.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('hulp-kastanjes', 'kampding', { hulp: 3, r: .4, sz: 3, t: .45, el: .5 }), naam: 'Kastanjes om te rapen', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: kastanjes en bolsters, met een mand die voller wordt. Er zijn ook mosselen, vijgen en asperges.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('maaigras', 'kampding', { gras: 60, sz: 1, t: .45, el: .25 }), naam: 'Hoog gras om te maaien', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: pollen met aren die wuiven in de wind. Wat gemaaid is, laat stoppels achter.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('stronk', 'kampding', { stronk: 1, r: .5, h: .3, sz: 1, t: .45, el: .4 }), naam: 'Stronk van een gevelde boom', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: met de bijl van twee kanten schuin ingehakt, met uitlopende wortels, splinters en spaanders eromheen.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('raadsteen', 'kampding', { raad: 1, r: 1, sz: 2, t: .45, el: .45 }), naam: 'Keuzestenen van de raad', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: één kei per familie, met leisteen, krijt, roet of oker ingewreven. Onderaan zie je de kale steen.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('draag', 'kampding', { draag: 1, r: .6, h: 1.5, sz: 2, t: .45, el: .2 }), naam: 'Stam op de schouder', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: een stam met schors en knoesten. Dezelfde stammen sleept de ezel.', punten: [['Zwak punt', 'De hand houdt de stam niet zichtbaar vast. Dat zit in de beweging van de figuur, niet in dit model.'], ['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
    { m: d('staal', 'kampding', { gemeld: ['riet', 'steen', 'leem', 'inham'], sz: 1, t: .35, el: .55 }), naam: 'Wat de verkenners tonen', nieuw: 1, eerste: 1, ronde: 1, kort: 'Opnieuw gemaakt: een staal van elke vondst op een stuk zeildoek bij het vuur.', punten: [['Bron', 'Vormen en maten uit algemene kennis; ik vergeleek dit model niet met een foto.']] },
  ] },
  { groep: 'Vernieuwd', L: [
    { m: d('leemput', 'leemput'), naam: 'Leem steken aan de beek', nieuw: 1, ronde: 5, kort: 'Bijgestuurd na jouw opmerking: de wanden lopen schuin uit, met ingezakte leem onderaan.', punten: [['Talud', 'Natte leem blijft niet recht staan. De wand helt nu overal, het meest waar hij het hoogst is, en onderaan ligt wat ingezakt is.'], ['Bron', 'Ik vond geen goede foto van een kleine leemput. De vorm is mijn eigen redenering.']] },
    { m: { ...d('leemput', 'leemput'), id: 'leemput-groot', groot: 1 }, naam: 'Leem, na langer graven', nieuw: 1, ronde: 4, kort: 'Bijgestuurd na jouw opmerking: ook de grote put heeft nu een duidelijk talud.', punten: [['Wanneer', 'Vanaf de tweede afgewerkte hut. Dan is er zoveel leem gestoken dat de put bijna twee keer zo groot is.']] },
    { m: d('stapel-brand', 'stapel', { mat: 'brand', n: 3 }), naam: 'Brandhout', nieuw: 1, kort: 'Opnieuw gemaakt: langer, hoger, en de blokken liggen in elkaar. De stapel wordt korter als er minder hout is.', punten: [
      ['Constructie', 'De twee koppen zijn kruiselings gestapeld en houden de rest tegen. Onderaan liggen leggers, zodat het hout niet op natte grond ligt.'], ['Regen', 'Schors als dak, met stenen erop. De zijkanten blijven open, want hout droogt door de wind.'], ['Windkering', 'De stapel staat haaks op het vuur en breekt de wind. Dat zie je; in de spelregels telt het nog niet mee.']], bron: ['brand', 'stapelen'] },
    { m: d('stapel-twijg', 'stapel', { mat: 'twijg', n: 130 }), naam: 'Twijgen', nieuw: 1, ronde: 3, kort: 'Bijgestuurd na jouw opmerking: anderhalve keer zoveel twijgen per bos.', punten: [
      ['Constructie', 'Vier of vijf bossen leunen tegen elkaar. Zo blijven ze staan en loopt het water eraf.']] },
    { m: d('stapel-knot', 'stapel', { mat: 'knot', n: 70 }), naam: 'Dunne palen', nieuw: 1, kort: 'Opnieuw gemaakt: ongelijke palen op leggers, tussen staken.', punten: [
      ['Constructie', 'Rond hout rolt weg. De vier staken staan in de grond en zijn aan de leggers gebonden.']] },
    { m: d('stapel-balk', 'stapel', { mat: 'balk', n: 26 }), naam: 'Balken', nieuw: 1, kort: 'Opnieuw gemaakt: zwaardere stammen, dikste onderaan, vastgezet met wiggen.', punten: [
      ['Constructie', 'Wiggen in plaats van staken, want deze stammen wegen te veel voor een staak. Hefboom en touw liggen klaar.']] },
    { m: b('klieven'), naam: 'Boom in stukken', nieuw: 1, ronde: 4, kort: 'Bijgestuurd na jouw opmerking: druk op "Regen". Het water loopt nu over de schors en druipt van de rand.', punten: [['Regen', 'Dat werkt nu bij alles met een dak of bedekking: hut, houtafdak, zeilen, stal, voorraadrek, houtmijt, brandhout, rietdroger, hooi en de huizen van het dorp. Op riet en hout loopt het water met de nerf mee.'], ['Hoe men dat deed', 'De bovenste laag bestaat uit gekloofde stukken met de schors naar boven, als dakpannen over elkaar. De regen loopt over de schors naar beneden. De zijkanten blijven open, want hout droogt door de wind.'], ['Zeker en onzeker', 'De schors naar boven en het schuine dak van overlappende stukken komen uit de bron, een Amerikaans tijdschrift. De stenen op de nok zijn mijn eigen invulling.']], bron: ['mijt2'] },
    { m: b('palen'), naam: 'Bouwpalen', nieuw: 1, kort: 'Opnieuw gemaakt: lange stammen op twee leggers, met takresten en een dun en een dik einde.', punten: [] },
    { m: d('werf', 'werf', { el: .4 }), naam: 'Materiaal op de bouwplaats', nieuw: 1, ronde: 3, kort: 'Bijgestuurd na jouw opmerking: leem in manden, en materiaal dat past bij het gebouw.', punten: [['Leem', 'Komt in rieten manden, één draagbare portie per mand. Ernaast de plek waar leem met stro getreden wordt, met schop, stro en een kruik water.'], ['Afstemming', 'Bij een hut met lemen wanden liggen ook twijgen en gekloofde staken voor het vlechtwerk. Bij balken liggen spaanders en afgezaagde koppen.'], ['Aflezen', 'Je ziet nog altijd hoeveel er van elk materiaal is.']], bron: [] },
    { m: d('natafdak', 'natafdak'), naam: 'Schuilzeiltje met werkbank', nieuw: 1, ronde: 3, kort: 'Het model is hetzelfde. Nieuw is dat het spel nu op elke plaats weet hoe hoog je hoofd mag komen.', punten: [
      ['Vrije hoogte', 'Aan de hoge kant 1,8 tot 1,95 m, in het midden 1,5 m, aan de lage kant 1,3 m. Dat geldt ook voor de hut, het slaapzeil, het voorraadrek, het schaduwzeil en de stal. De mensen in het spel bukken er nog niet voor.'],
      ['Constructie', 'Eén lage kant, zodat het water daar afloopt. De palen staan in de grond met stenen rond de voet.']] },
    { m: b('hut'), naam: 'Hut', nieuw: 1, kort: 'Helemaal opnieuw gemodelleerd, op dezelfde plattegrond. In het spel verandert er niets aan werk of materiaal.', punten: [
      ['Dak', 'Helling 47 graden in plaats van 37, want riet moet steil liggen. Negen rijen riet over elkaar, 27 cm dik, met een nok van omgeslagen riet onder gekruiste stokken. Boven de deur is de dakrand opgelicht, anders stoot je je hoofd.'],
      ['Wand', 'Vlechtwerk met leem tussen de palen. De leem staat op een voet van veldstenen en blijft zo droog. Op een helling wordt die voet een muurtje.'],
      ['Bewoning', 'Zodra de hut af is, staan er drie bedden met rieten matras, kruiken, manden, een blok als tafel en een mat. Kijk door de deur naar binnen.'],
      ['Gevel', 'De top is dicht met staande rietbossen. Bovenaan blijft een gat voor de rook en de lucht.']], bron: ['eamta', 'cabane'], maat: 'Plattegrond 4,4 × 3,8 m, wand 1,55 m, nok ongeveer 3,9 m hoog. ' },
    { m: b('afdak'), naam: 'Slaapzeil', nieuw: 1, ronde: 4, kort: 'Bijgestuurd na jouw opmerking: geen opgehoogde aarde meer, maar rondhout met twijgen en stro.', punten: [['Vloer', 'Drie leggers op de grond, daarop een laag twijgen en dan stro. Water loopt eronderdoor.'], ['Regen', 'Druk op "Regen": het water loopt over het doek en druipt van de lage rand.'], ['Eronder', 'Matrassen, dekens, een kruik en een mand blijven droog en vrij van sneeuw.']], bron: ['zeil'], maat: 'Doek 3,4 × 4,2 m, nokbalk op 1,8 m. ' },
    { m: v('vast', 'afdak'), naam: 'Slaapzeil, vastgezet', nieuw: 1, ronde: 3, kort: 'Hetzelfde slaapzeil met de nieuwe vloer van hout, twijgen en stro.', punten: [
      ['Constructie', 'De stokken zijn koorden geworden. Ze lopen van de top van elke gaffel schuin naar buiten en naar voor, naar een haring met stenen erop. Zeven zware stenen liggen op de achterrand van het doek.']], maat: 'Doek 3,4 × 4,2 m, nokbalk op 1,8 m. ' },
    { m: b('muur'), naam: 'Stenen muurtje', nieuw: 1, ronde: 4, kort: 'Bijgestuurd na jouw opmerking: de lagen lopen nu evenwijdig met de helling, niet meer trapsgewijs. Druk op "Op een helling".', punten: [
      ['Helling', 'Alle steenlagen volgen de helling. Aan de lage kant ligt er waar nodig een laag meer onder.'],
      ['Maat', 'Ruim 1 m hoog, ongeveer één laag hoger dan vroeger. Onderaan 62 cm dik en bovenaan 38 cm. Er is niet meer steen of werk voor nodig.'],
      ['Verband', 'Zware stenen onderaan, geen twee voegen boven elkaar, hier en daar een steen over twee lagen, vulsteentjes in de voegen.'],
      ['Materiaal ertegen', 'Staken, rietbossen, een mand, een schop en een hoop reservestenen, aan de kant van het vuur.']], bron: ['muur', 'muur2'], maat: 'Ongeveer 1,1 m hoog met de dekstenen. ' },
    { m: b('schaduw'), naam: 'Schaduwzeil', nieuw: 1, ronde: 3, kort: 'Bijgestuurd na jouw opmerking: het water loopt er nu af. Druk op "Regen" of "Sneeuw".', punten: [['Regen', 'Het water volgt de vorm van het doek naar de lage hoeken en druipt daar het hardst. Na de bui druipt het nog even na. Dat geldt ook voor de hut, het slaapzeil, het rek, de houtluifel en het schuilzeiltje.'], ['Sneeuw', 'Er blijft sneeuw op het doek liggen, af en toe schuift er een brok af. Eronder blijft het vrij; vroeger lag er ook binnen in de hut sneeuw, dat was een fout.']], maat: 'Vlak van 6 × 6 m, hoeken tussen 2,3 en 2,95 m hoog. ' },
    { m: v('luifel', 'hut'), naam: 'Houtafdak aan de hut', nieuw: 1, kort: 'Opnieuw gemaakt in dezelfde bouwwijze als de nieuwe hut.', punten: [
      ['Dak', 'Riet van 17 cm dik, dat onder de dakrand van de hut begint. Een samengebonden rol riet dicht de naad met de gevel.'],
      ['Hout', 'Gekloofde blokken met de kopse kant naar voren, op twee liggers zodat ze droog blijven.'],
      ['Ernaast', 'Kapblok met bijl, spaanders en bossen twijgen om het vuur aan te steken.']], bron: ['brand'], maat: 'Ongeveer 1,4 m diep en 3,3 m breed. ' },
    { m: b('rek'), naam: 'Voorraadrek met vis', nieuw: 1, kort: 'Opnieuw gemaakt, en het droogrek zit er nu in. Wat er ligt, is wat er in het spel gehaald is.', punten: [
      ['Vis', 'Aan het uiteinde hangt vis aan vijf latten, in drie vormen. Hoe voller de voorraad, hoe meer vis er hangt. Kijk ook naar "Voorraadrek, lage voorraad".'],
      ['Eten', 'Elke soort heeft een eigen verpakking: honing in potten met een doekje, kaas op matjes, vijgen aan een snoer, verse vis in manden, vruchten in schalen, graan in zakken en potten.'],
      ['Constructie', 'Dunne staken als leggers, geen gezaagde planken. Twee schuine latten achteraan houden het rek recht. De hoogste legger ligt op 1,45 m, zodat iedereen erbij kan.'],
      ['Eromheen', 'Grote voorraadpotten, zakken, een wrijfsteen met graan, een snijblok met mes en manden.'],
      ['Spelregel', 'Het rek is langer geworden (4,8 m in plaats van 3,4 m) en mag niet meer op een steile helling.']], bron: ['vis', 'eamta'], maat: 'Dak 4,8 × 2 m, nok ongeveer 2,9 m hoog. ' },
    { m: { ...b('rek'), id: 'rek-laag', eten: .8 }, naam: 'Voorraadrek, lage voorraad', nieuw: 1, ronde: 3, kort: 'Bijgestuurd na jouw opmerking: wat leeg is, ligt op een hoop naast het rek.', punten: [
      ['Leeg', 'Kruiken op hun zij, potten omgekeerd zodat er geen regen in blijft staan, manden in elkaar, zakken platgevouwen en een lege kist. Hoe minder eten, hoe groter de hoop, en hoe minder volle zakken en potten er voor het rek staan.'],['Aflezen', 'Je ziet van ver of er genoeg eten is, zonder cijfers.']] },
    { m: d('kisten', 'kisten'), naam: 'Kisten en voorraad', nieuw: 1, kort: 'Opnieuw gemaakt: drie kisten van verschillende maat, en de voorraad op matten zolang er geen rek is.', punten: [
      ['Kisten', 'Planken op klampen met handvaten van touw. Eén staat open, met een zak en bossen erin. Na twee seizoenen zijn de kleine kisten leeg en verdwijnen ze, na drie ook de grote.'],
      ['Voorraad van het schip', 'Kruiken met twee oren, zakken, tonnetjes en stapels scheepsbeschuit. Zodra er vis of vruchten bij komen, zie je die ook liggen.']] },
    { m: w('kruik', { r: .7, h: .6 }), naam: 'Kruik onder het dak', nieuw: 1, kort: 'Opnieuw gemaakt: een grote voorraadpot die regenwater opvangt, tussen stenen gezet, met een geschilderde kan en een houten schep.', punten: [
      ['Soorten', 'Er zijn nu vijf vormen in vijf kleuren klei: kruik met twee oren, voorraadpot met opgelegde banden, kookpot, schenkkan en honingpot. Ze staan verspreid op het rek, bij de kisten en rond de tenten.'],
      ['Bron', 'De vormen komen uit algemene kennis van gewoon aardewerk rond de Middellandse Zee, niet van één museumstuk. Museumfoto\'s kon ik vanuit deze omgeving niet openen.']], maat: 'Pot 78 cm hoog, kan 34 cm. ' },
    { m: w('scherf', { r: .6, h: .3 }), naam: 'Scherven', nieuw: 1, ronde: 5, kort: 'Bijgestuurd na jouw opmerking: de hals van de kruik ligt nu op zijn zij, op een oor en de schouder.', punten: [
      ['Grote stukken', 'De hals met twee oren, een halve buik en de voet van een andere pot.'],
      ['Iets bijzonders', 'Er ligt ook één scherf met geschilderde banden bij, en kleine scherven van een kookpot.'],
      ['Aarde', 'De aarde gaat rafelig over in de grond in plaats van erop te liggen. Die manier gebruik ik straks ook voor de geul, de velden en de waterkuil.']] },
    { m: { ...w('scherf-b', { r: .7, h: .4 }), wat: 'scherf', variant: 1 }, naam: 'Scherven van een kookpot', nieuw: 1, ronde: 4, kort: 'Bijgestuurd na jouw opmerking: het stuk met het oor zweeft niet meer, het rust op de aarde.', punten: [] },
    { m: { ...w('scherf-c', { r: .7, h: .4 }), wat: 'scherf', variant: 2 }, naam: 'Scherven van een voorraadpot', nieuw: 1, ronde: 3, kort: 'De voet van een grote pot zit nog in de grond. Nieuw: een breuk met lange bogen, en aarde die naar één kant gezakt is.', punten: [] },
    { m: { ...w('scherf-d', { r: .7, h: .4 }), wat: 'scherf', variant: 3 }, naam: 'Beschilderde kan', nieuw: 1, ronde: 3, kort: 'De kan ligt op haar zij met een gat in de buik. Nieuw: het oor zit aan de kan vast en de aarde gaat zacht over in het gras.', punten: [] },
    { m: d('vuur', 'vuur'), naam: 'Kampvuur', nieuw: 1, kort: 'Opnieuw gemaakt naar foto\'s van echte kampvuren: half opgebrande stammen in een bed van as en kolen.', punten: [
      ['Vuur', 'De stammen liggen met hun kop in het vuur en worden aangeschoven. Vooraan zijn ze zwart en gloeien ze, achteraan zit de schors er nog op.'],
      ['As en stenen', 'Grijze as in het midden, kolen eronder, en een onregelmatige ring van stenen met roet aan de binnenkant.'],
      ['Licht', 'Vlammen, rook en vonken zijn opnieuw getekend. De gloed in de kolen dooft als het vuur uit is.'],
      ['Wintervuren', 'De kleine vuren in de winter zijn op dezelfde manier gemaakt.']], maat: 'Ring ongeveer 1,5 m breed. ' },
    { m: b('kring', { el: .6, sz: 5 }), naam: 'Zitplaatsen rond het vuur', nieuw: 1, kort: 'Opnieuw gemaakt: geen nette kring van blokken meer, maar wat er lag en wat ze konden slepen.', punten: [
      ['Vorm', 'Drie lange stammen, een korte, een stronk en vier veldkeien, elk op een andere afstand en hoek. Er blijven openingen om tussendoor te lopen.'],
      ['Plaats', 'Een zitplaats schuift op als er een hut, boom of rots staat.'],
      ['Nog niet', 'De mensen gaan er in het spel nog niet op zitten.']] },
    { m: b('bank'), naam: 'Zitbank', nieuw: 1, kort: 'Opnieuw gemaakt: drie dunne, kromme stammetjes samengebonden, op twee stapeltjes breuksteen.', punten: [
      ['Constructie', 'De touwen houden de drie stammetjes bij elkaar, zodat ze niet uit elkaar rollen. De stenen liggen plat gestapeld, de onderste zitten in de grond.'],
      ['Maat', 'Het zitvlak ligt op ongeveer 45 cm.']] },
    { m: w('meerpaal', { r: 2, h: 1.6 }), naam: 'Oude meerpaal', nieuw: 1, ronde: 5, kort: 'Verder bijgestuurd: de plas weerspiegelt de lucht, de kop is in tongen gescheurd en het zand loopt zonder rand over in het strand.', punten: [
      ['Zand', 'Het zand uit de kuil ligt als een lage wal errond, het hoogst aan de luwe kant. De rand is nat en donker, en er blijft wat zeewier hangen.'],
      ['Verwering', 'Droogscheuren over de hele lengte, een versleten groef waar de touwen zaten, en aangroei onderaan.'],
      ['Referentie', 'Twee foto\'s van oude palen op een strand: hobbelig zand, een verzakking rond de voet, grijs verweerd hout. De plas staat niet op die foto\'s, die is mijn eigen redenering.'],
      ['Plaats', 'Hij staat nu vrij op het strand. Op de vorige plaats stond hij tegen een rots.'],
      ['Tekst', 'In het spel staat nu "houten paal" in plaats van steen.'],
      ['Nog zwak', 'De breuk bovenaan mag vezeliger, en je ziet niet meteen waar de paal voor diende.']], maat: 'Ongeveer 1,4 m boven het zand. ' },
    { m: w('raapsteen', { r: 6.4, h: .8 }), naam: 'Raapstenen', nieuw: 1, ronde: 5, kort: 'Verder bijgestuurd: ongelijke stenen, meer gevallen stenen naar de lage kant, gras tegen de voet.', punten: [
      ['Vorm', 'De muur loopt met een flauwe bocht over het land. Hier en daar staan nog één tot drie lagen, elders zie je enkel de voet of een paar brokken in het gras. Waar een boom of een bouwwerk staat, is de muur weg.'],
      ['Gesteente', 'Lange platte stukken en hoekige blokken door elkaar, zoals een gelaagde rots breekt. De platte stukken liggen allemaal ongeveer in dezelfde richting.'],
      ['Aarde', 'De aarde en het gras lopen door tussen de stenen.']] },
    { m: w('zeil', { r: 2.2, h: .8 }), naam: 'Aangespoeld zeil', nieuw: 1, kort: 'Opnieuw gemaakt: een zeil van 4 m, in de lengte dichtgevouwen en aan één kant gescheurd.', punten: [
      ['Doek', 'Vijf lagen die over elkaar liggen en naar het gescheurde einde openvallen. Trekplooien vanaf de balk, naden en rafels.'],
      ['Eromheen', 'Het hangt nog vast aan een gebroken balk, met een eind touw en zeewier ernaast.'],
      ['Nog zwak', 'Er is geen zand op het doek gewaaid.'],
      ['Plaats', 'Het ligt nu op open strand. Op de vorige plaats lag het onder een rots.']] },
    { m: w('vogelschrik', { r: 1, h: 1.7 }), naam: 'Vogelschrik', nieuw: 1, kort: 'Opnieuw gemaakt: twee takken met een oud hemd, een hoofd van een gevulde zak en een versleten hoed.', punten: [
      ['Constructie', 'De dwarstak is kruiselings vastgebonden, de paal staat vast tussen stenen.'],
      ['Kleren', 'Het hemd hangt aan de armen en heeft plooien, een verstelstuk en rafels. Er steekt stro uit de mouwen.']] },
    { m: { id: 'vlieger', ding: 'vlieger' }, naam: 'Vlieger', nieuw: 1, kort: 'Het voorstel opnieuw gemodelleerd. De beweging is dezelfde gebleven.', punten: [
      ['Constructie', 'Twee geschilde twijgen, kruiselings gebonden. Een touw achteraan trekt de dwarslat krom, zodat de vlieger recht in de wind blijft.'],
      ['Doek', 'Twee stukken van een oud hemd met een naad, een zoom rond een koord, trekplooien uit de hoeken en drie verstelstukken.'],
      ['Staart', 'Ongeveer 4,6 m koord met geknoopte repen stof.'],
      ['Tijd', 'In Europa zijn ruitvliegers met een staart bekend van prenten uit de 17de eeuw. Voor een vroegmiddeleeuwse sfeer is dat te vroeg, voor het spelplezier hou ik hem.']],
      bron: ['vlieger1', 'vlieger2', 'vlieger3'], maat: '95 × 80 cm, staart ongeveer 4,6 m. ' },
  ] },
  { groep: 'Set 6: oogst, water en velden', L: [
    { m: b('mijt'), naam: 'Rietdroger', nieuw: 1, kort: 'Helemaal opnieuw: bossen riet die rechtop drogen rond een paal, in plaats van een liggende stapel.', punten: [
      ['Constructie', 'De voeten staan uit elkaar zodat de wind erdoor blaast. Een touw houdt de bossen bovenaan samen. De regen loopt langs de halmen naar beneden.'],
      ['Ambacht', 'Elke bos is apart gebonden en telkens anders van dikte, lengte en stand. Er ligt nog een losse bos klaar.'],
      ['Referentie', 'Een foto van bossen jutestengels die zo staan te drogen in Bangladesh. Het principe is hetzelfde, het materiaal is hier riet.']], maat: 'De bossen zijn ongeveer 2 m lang. ' },
    { m: b('hooi'), naam: 'Hooi', nieuw: 1, ronde: 3, kort: 'Er zijn nu vier manieren van stapelen; elke hoop in het spel kiest er één. Dit is de eerste: rond met een punt.', punten: [
      ['Referentie', 'Een foto van hooimijten rond palen op een bergweide.'],
      ['Constructie', 'De mijt ligt op takken, los van de vochtige grond. De steile top laat de regen aflopen.'],
      ['Nog zwak', 'De omtrek is wat te glad en te regelmatig.']] },
    { m: { ...b('hooi'), id: 'hooi-b', variant: 1 }, naam: 'Hooi, hoog en smal', nieuw: 1, kort: 'Bijna 3 m hoog met een steile top. De regen loopt er het snelst af.', punten: [] },
    { m: { ...b('hooi'), id: 'hooi-c', variant: 2 }, naam: 'Hooi, ingezakt', nieuw: 1, kort: 'Ouder hooi: lager, breder, grijzer en naar één kant gezakt. De paal steekt er hoger bovenuit.', punten: [] },
    { m: { ...b('hooi'), id: 'hooi-d', variant: 3 }, naam: 'Hooi, langwerpig', nieuw: 1, kort: 'Vers en groener, breder dan diep.', punten: [] },
    { m: v('net', 'hooi'), naam: 'Touwen over het hooi', nieuw: 1, kort: 'Opnieuw gemaakt: dunne touwen die over het hooi lopen, met een steen aan elk uiteinde.', punten: [
      ['Constructie', 'De touwen zitten bovenaan vast rond de paal en liggen op het hooi. De stenen hangen vrij, zodat ze blijven trekken als het hooi inzakt.']] },
    { m: b('moes', { sz: 1, t: .7, el: .32 }), naam: 'Zomerveld', nieuw: 1, ronde: 4, kort: 'Bijgestuurd na jouw opmerking: voller, met zonnebloemen, en afgebakend.', punten: [['Gewas', 'De gierst staat dichter en heeft meer blad. De kalebassen kruipen verder en dragen meer.'], ['Zonnebloemen', 'Een rij langs de achterkant en enkele ertussen. Zonnebloem komt uit Amerika en was in de middeleeuwen in Europa onbekend. Ze staan er voor de sfeer, zoals je vroeg.'], ['Wind', 'De voet van elke plant staat stil en de top buigt mee met windstoten die over het veld trekken. Het op en neer golven is weg.'], ['Grens', 'Op elke hoek een paal met een bos stro in een hoop veldstenen, en langs de lange kanten rechtopstaande stenen.']], maat: 'Ongeveer 10,5 × 8 m. ' },
    { m: { ...v('oogst'), sz: 2, t: .4, el: .35, deel: .5 }, naam: 'Oogst van het zomerveld', nieuw: 1, ronde: 5, kort: 'Bijgestuurd na jouw opmerking: vollere schoven, en dezelfde hoekpalen als het zomerveld.', punten: [
      ['Rand', 'Na de oogst blijven stoppels, stro en onkruid over, en het hoge gras rond het veld blijft staan.'],
      ['Volgorde', 'Gebruik de schuif om de oogst stap voor stap te zien.']] },
    { m: b('akker', { sz: 5, t: .6 }), naam: 'Akker', nieuw: 1, ronde: 4, kort: 'Bijgestuurd na jouw opmerking: het veld is nu afgebakend.', punten: [['Hoe men dat deed', 'Grensstenen zijn goed gedocumenteerd: in Engelse akten uit de zestiende eeuw heten ze merestones. Stenen die uit het veld geraapt werden, bleven vaak op hopen langs de rand liggen.'], ['Eigen invulling', 'De paal met stro op de hoeken is mijn keuze, zodat je het veld van ver herkent.']], maat: 'Ongeveer 7,6 × 5,7 m. ' },
    { m: b('weide', { el: .4 }), naam: 'Geitenweide met hek', nieuw: 1, kort: 'Opnieuw gemaakt: dunnere twijgen, en het hek volgt de helling.', punten: [
      ['Helling', 'Bekijk ook de versie op een helling: elke paal staat recht en het vlechtwerk loopt mee.'],
      ['Poort', 'Een los gevlochten paneel, opengezet. Binnen staat een drinkbak uit een halve stam.'],
      ['Gras', 'Kort gegraasd, met kale grond langs het hek, aan de poort en bij de drinkbak.']] },
    { m: { ...v('stal', 'weide'), el: .3 }, naam: 'Geitenstal', nieuw: 1, kort: 'Opnieuw gemaakt met wat je vroeg: kort gras, verwering op de grond en stro onder het dak.', punten: [
      ['Constructie', 'Vier palen, twee gesloten zijden van vlechtwerk en een rieten dak dat afloopt naar achteren, met stokken en stenen erop tegen de wind.'],
      ['Binnen', 'Een bed van stro en een ruif met hooi, en ervoor een drinkbak.'],
      ['Nog zwak', 'Het dak is flauw voor riet. Voor een stal in jaar 1 vind ik dat aanvaardbaar.']] },
    { m: b('kuil', { el: .55 }), naam: 'Waterkuil', nieuw: 1, kort: 'Opnieuw gemaakt: geen gras meer in de kuil en geen vreemde kluiten.', punten: [
      ['Aarde', 'De uitgegraven aarde ligt in lage, uitgespreide hopen aan de lage kant en loopt over in de grond.'],
      ['Put', 'Een bekisting van gekloofde planken houdt de wanden open. De hefboom draait in een gevorkte paal, met een steen als tegengewicht.'],
      ['Nog zwak', 'De wand van de kuil mist sporen van de spade.']] },
    { m: { ...v('trap', 'kuil'), el: .5 }, naam: 'Stenen trap in de kuil', nieuw: 1, kort: 'Opnieuw gemaakt: vlakke treden met een zichtbare voorkant, in de wand uitgegraven maar niet meer in de modder verzonken.', punten: [
      ['Constructie', 'Elke trede steunt op de vorige. Rond de put liggen platte stenen, zodat je er droog staat.']] },
    { m: { ...b('geul', { el: .5 }), yaw: 1.75, sz: 0 }, naam: 'Geul', nieuw: 1, ronde: 4, kort: 'Anders opgebouwd: breder, met een strook water. Planken en paaltjes staan enkel nog in het midden, rond de oversteek.', punten: [
      ['Constructie', 'Ongeveer 45 cm diep. Planken achter ingeslagen paaltjes houden de aarde tegen.'],
      ['Aarde', 'De uitgegraven aarde ligt als een dijkje aan de lage kant. Zo loopt overtollig water niet alsnog naar de hut. Waar het pad oversteekt, is het dijkje open.'],
      ['Bron', 'Ik vond geen bruikbare foto. Dit komt uit jouw beschrijving en algemene kennis.']], maat: 'Ongeveer 70 cm breed. ' },
    { m: { ...b('geul', { el: .5 }), id: 'geul-oud', yaw: 1.75, sz: 5 }, naam: 'Geul, een jaar later', nieuw: 1, ronde: 4, kort: 'Anders opgebouwd, naar een echte weidesloot: het gras hangt van de kanten naar beneden, hout enkel nog bij de oversteek.', punten: [
      ['Verloop', 'Het dichtgroeien duurt twee seizoenen. De geul blijft werken, enkel het uitzicht verandert.']] }
  ] },
  { groep: 'Slapen en schuilen', L: [
    { m: v('haard', 'hut'), naam: 'Haard in de hut', advies: 'nieuw', kort: 'Een stapel losse stenen van 3,5 m die tegen het riet komt, is brandgevaarlijk en kan niet blijven staan.', punten: [['Constructie', 'Bovenaan ligt één steen per laag, 74 cm breed, zonder mortel. Binnen is geen opening te zien.'], ['Voorstel', 'In jaar 1 een open vuurplaats op een stenen vloertje in het midden, met rook die door het riet wegtrekt. Een echte schouw past bij de huizen van het dorp. Dit komt uit algemene kennis.']] },
    { m: v('hoger', 'muur'), naam: 'Hogere muur', advies: 'nieuw', kort: 'Zelfde fout als het muurtje, en te smal voor zijn hoogte.', punten: [['Maat', 'Ongeveer 1,7 m hoog op een voet van 56 cm. Daar hoort ongeveer 85 cm bij.'], ['Bouw', 'Je kan een smal muurtje niet zomaar verhogen. Het lage muurtje moet dus meteen een brede voet krijgen, of er komt een tweede rij stenen tegen.']], bron: ['muur'] },
  ] },
  { groep: 'Water', L: [
    { m: { ...v('dieper', 'kuil'), el: .75 }, naam: 'Kuil dieper', advies: 'bij', kort: 'De kuil wordt in beeld niet dieper.', punten: [['Beeld', 'Er komt een extra houten rand bovenop en er zweven meer kluiten. Laat het water echt lager staan, met een extra rand onderaan.']] },
  ] },
  { groep: 'Eten bewaren', L: [
    { m: v('muisvrij', 'rek'), naam: 'Stenen tegen muizen', advies: 'nieuw', kort: 'De stenen liggen op de verkeerde plaats.', punten: [['Werking', 'Ze liggen aan de voet van de palen. Een muis loopt er gewoon over. De platte steen moet boven op een korte paal liggen en rondom uitsteken, met het rek daarop.']], bron: ['muis'] },
    { m: b('droogrek'), naam: 'Droogrek', advies: 'goed', kort: 'De A-vorm staat stevig en je begrijpt meteen wat het is.', punten: [['Maat', 'De onderste vis hangt iets te laag. Hou ongeveer 1 m boven de grond, tegen stof en dieren.'], ['Beeld', 'Er mag meer vis aan hangen.']], bron: ['vis'] },
    { m: v('droogdak', 'droogrek'), naam: 'Dak op het droogrek', advies: 'bij', kort: 'Een dak op twee palen kantelt.', punten: [['Constructie', 'Vier palen, of het dak rechtstreeks op de twee A-vormen leggen.'], ['Dak', 'Ongeveer 29° is te vlak voor riet.']], bron: ['eamta'] },
    { m: b('rookrek'), naam: 'Rek boven het vuur', advies: 'nieuw', kort: 'De kastanjes zijn grijze ballen van 24 cm die boven de latten zweven.', punten: [['Maat', 'De latten liggen 44 cm uit elkaar: daar valt elke kastanje door. Er hoort een dicht rooster van twijgen, met een laag kastanjes van enkele centimeters.'], ['Gebruik', 'Op Corsica brandt er minstens 18 dagen en nachten een klein vuur onder.']], bron: ['kastanje'], open: 'Hoe hoog zo een rooster precies hing, heb ik niet gevonden.' },
  ] },
  { groep: 'Geiten en velden', L: [
    { m: v('mest', 'moes'), naam: 'Mest op het veld', advies: 'goed', kort: 'Klopt, maar je ziet het nauwelijks.', punten: [['Beeld', 'Iets donkerdere hoopjes tussen de rijen zouden helpen.']] },
  ] },
  { groep: 'Samenzijn', L: [
    { m: d('kringen', 'kringen', { el: .8 }), naam: 'Kringen van de raad', nieuw: 1, kort: 'Hersteld: de kringen liggen vast in de grond en schuiven niet meer mee met de camera.', punten: [] },
  ] },
  { groep: 'Vondsten', L: [
    { m: w('molensteen', { r: 1, h: .4 }), naam: 'Molensteen', advies: 'nieuw', kort: 'Tien losse stenen in een ring in plaats van één ronde steen.', punten: [['Vorm', 'Eén platte schijf met een gat in het midden, half in de grond, eventueel met een barst.']] },
  ] },
];
/* door Thomas geschrapt op 23 december 2026: deze modellen komen niet meer in het spel */
export const GESCHRAPT = new Set(['haard', 'hoger', 'dieper', 'droogdak', 'muisvrij', 'rookrek', 'mest', 'molensteen']), OPGENOMEN = { droogrek: 'zit in het voorraadrek' };
