# BRONNEN – wereld van Kasteelbouwer (spoor 1)

_Opnieuw opgebouwd op 20 dec 2026 uit de kopteksten van de code (de vorige versie ging verloren bij het bijwerken). Per module staat hier de uitleg zoals ze bovenaan het bestand staat; de code is de bron._

## js/world.js

```
Kasteelbouwer – wereldgenerator (spoor 1). Pure data, geen three.js, draait ook in node.
   Volgt 'Kasteelbouwer: vernaculaire bouwregels': R1-R8 (gebouwen), O1-O8 (omgeving), N1-N4 (natuur).
   Raster zoals core.js: zeshoeken punt boven, odd-r. Cel (x, y), i = y*W + x.
   Celcentrum in meter: x = (x + 0.5*(y&1)) * 3, z = y * √3/2 * 3. 1 niveau = 1,2 m, grond = 0,6 + lev*1,2.
```

Exports:

- `CELL`
- `PARAMS`
- `K`: soorten cel
- `FLAT`
- `GEO`
- `TREES`
- `T`
- `rng`
- `toAxial`
- `fromAxial`
- `groundY`
- `GESTEENTE`
- `eilandKarakter`
- `generateWorld`
- `JOBS`
- `describeWork`
- `describePerson`
- `describe`
- `extractRegion`: Het bestaande fort wordt weggelaten: daar bouwt het kind zelf.
- `growHouse`
- `applyBuild`
- `worldAdapter`
- `STEEN`
- `resourceMap`
- `bronZekerheid`: groot inzijggebied (w.acc) en kalksteen erboven (karst bergt water) maken zeker; hoog op de berg en zandsteen/basalt maken onzeker
- `landingsplaatsen`: 2. landingsplaatsen: strand aan open water, vlak, beschut in een baai, onderling minstens 12 cellen uit elkaar
- `plekScore`: r = resourceMap(w). Geeft { score, delen } zodat het spel kan uitleggen waarom.
- `WEG`: 4. de spellaag: het spel vult ze, de wereld tekent ze (applySpelLaag)
- `OVERSTEEK`
- `GEBRUIK`
- `spelLaag`
- `applySpelLaag`: hakhout, groeve, kleiput en kanaal worden bewaard in w.gebruik maar nog niet getekend.
- `isKiezel`

## js/weer.js

```
Kasteelbouwer – het weer (spoor 1, gedeeld met het spel). Pure data, geen three.js, draait ook in node.
   Eén bron voor beeld en simulatie: klimaat per eiland, jaartype, een reeks dagen per seizoen, weertekens,
   en wat het weer met het land doet (bodemvocht, sneeuw, hoogwater, slib, bronnen).

   Seizoenen tellen zoals de wereld: 0 lente, 1 zomer, 2 herfst, 3 winter. Het spel begint in de herfst: SEIZOEN_SPEL[spel] = wereld.
   Temperaturen zijn 'aan de kust' in °C; de berg is tot 14 °C kouder (alsof de top ~1400 m hoog is; de wereld is in hoogte samengedrukt).
   Bronnen voor de keuzes: algemene kennis van het Middellandse-Zeeklimaat (winterregen, droge zomer, meltemi/tramontana uit het noorden,
   scirocco/libeccio uit het zuiden met regen of stof), weerspreuken (Wikipedia 'Weather lore': halo om zon of maan door ijskristallen
   in hoge bewolking kondigt vaak binnen 1-2 dagen een front aan; avondrood = hoge druk in het westen), plotse vloedgolven in droge beddingen.
```

Exports:

- `SEIZOEN_SPEL`
- `SEIZOEN_NAAM`
- `DAGEN`
- `T_DAG`
- `TYPES`
- `TYPE_NAAM`
- `JAARTYPE`: jaartypes zoals het spel ze kent (eco.js P.weer), met de regenfactor
- `klimaat`
- `jaarType`
- `seizoenDagen`: mist (0..1), vorst (bool), tekens: [{ teken, betekent, klopt }] = wat je die avond ziet over morgen }
- `typischeDag`
- `dagVerloop`: het verloop van een dag per uur: hoeveel het regent, hoe bewolkt, mist, wind (voor beeld en geluid)
- `landState`: plus het eiland: grondwater (traag), hoogwater (snel), bronnen die lopen of droogvallen
- `stap`: één dag verder
- `seizoenSom`: samenvatting van een seizoen voor het spel; zet de som daarna op nul
- `jaar`: handig: een heel jaar laten lopen (vier seizoenen), voor proeven

## js/beeld.js

```
Kasteelbouwer – de weergave van het eiland als bibliotheek (spoor 1). Eén weergave voor de wereld (main.js) en het spel.
   maakWereldBeeld({ canvas, seed, natuur, mobile, ui, opFrame, dagDuur }) → { klaar, W, terr, scene, camera, controls, renderer, V,
     herbouw(delen), herbouwCellen(lijst?) → { cellen, tegels, paden, rivieren, bomen, ms }, K, celXYZ(i), kiesCel(x, y), zetTijd({ uur, seizoen, yt }), zetWeer(dag, landState), stilstand(aan), lopers, bouw(seed), naar(cel, afstand) }
   Zonder ui: false zoekt ze de bedieningselementen van index.html (id's); ontbreken ze, dan doet ze gewoon niets met de bediening.
```

## js/render.js

```
Kasteelbouwer – wereldweergave (spoor 1). Maakt three.js-meshes van de data uit world.js.
   Detail dat meeschaalt: stenen, voegen, korstmos en grond worden in de shader getekend vanuit wereldcoördinaten
   en vervagen naar hun gemiddelde kleur zodra een steen kleiner wordt dan een paar pixels (fwidth). Kleine
   dingen (grasplukken, steentjes, bloemen) lossen met een dither op in de verte, zonder doorzichtigheid.
```

## js/boot.js

```
Het schip van de aankomst: een middellandse vrachtboot met twee latijnzeilen, een kasteeltje achter,
stuurriemen en een sloep. Het vaart een route langs de kust, ankert voor een strand, en de sloep brengt
de lading in tochtjes aan land. Alles volgt uit regels (route, fase, lading), geen vaste animaties.
const boot = maakBoot({ THREE, V, W, terr, scene });
boot.zet({ fase: 'vaart'|'nadert'|'ankert'|'uitladen'|'vertrekt', route: [zeecellen], plek: strandcel,
lading: [{ soort: 'kist'|'zak'|'ezel'|'mens', n }], snelheid, klaar: fase => {} });
boot.update(dt, t); boot.spoel(seconden) spoelt vooruit (ook headless); boot.status → { fase, x, z, op: { kist, zak, ezel, mens } aan land, voortgang }
boot.strand.wis()   (de spullen op het strand weghalen, bv. als de dragers ze meenemen)
boot.strand.neem(soort, n)   (n stuks van het strand halen)
```

## js/bouwplaats.js

```
Kasteelbouwer – bouwplaatsen in de wereld (spoor 1, voor het spel van spoor 2).
   Geen vaste animaties maar regels: elk soort bouwwerk weet uit welke delen het bestaat en in welke volgorde die
   ontstaan. De voortgang (0..1) zegt hoe ver het werk is; de regels tekenen wat er op dat moment staat.
     api.bouwplaats.zet([{ id, soort, cellen | lijn, cel, hoek, voortgang, fase, materiaal, wacht, werkers }])
       soort: hut, huis, tuinmuur, veldmuur, omheining, put, terras, graanschuur, stortbak, kalkoven, stadsmuur, toren, kade
       cellen: de cellen (een lijn van cellen voor muren, een vlak voor terras); lijn: [[x, z], …] in plaats van cellen
       cel: het midden (hut, huis, put, …); hoek: draaiing in radialen (huis, schuur)
       fase: 'uitzetten' (paaltjes en touw) | 'aanvoer' (hopen materiaal groeien) | 'bouwen' | 'klaar'
       materiaal: { steen, hout, riet, leem, kalk, takken, zand } = wat er op de werf ligt en nog niet verwerkt is (0..1 van het geheel)
       wacht: waarom het werk stilligt ('steen', 'hout', 'regen', …): de werkers zitten dan bij de hopen
       werkers: hoeveel mensen er werken (standaard 3 bij bouwen, 1 bij uitzetten)
     api.bouwplaats.weg(id), api.bouwplaats.lijst
   Een bouwwerk dat 'klaar' is blijft hier getekend tot het spel het weghaalt (en het eventueel in de wereld opneemt).
```

## js/ingreep.js

```
Kasteelbouwer – ingrepen in het landschap (spoor 1, voor het spel van spoor 2): wat de bewoners wegnemen in plaats van bijbouwen.
   Alles volgt uit regels en een voortgang, geen vaste animaties.
     api.ingreep.vel(boom, { richting, hakken })  → { fase, klaar: Promise, snoei(), weg(), stronkWeg() }
        boom: een element van W.trees, zijn index, of { x, z } (de dichtste echte boom). richting in radialen (standaard bergaf).
        hakken: seconden bijlslagen voor hij valt (standaard 3). De boom valt als een staaf om zijn voet (versnelt), de kruin slaat neer,
        veert even op en zakt wat in; blad en stof vliegen op. Er blijft een stronk staan. snoei() = takken eraf: een kale stam en een takkenhoop;
        weg() = stam en takken weggedragen (de stronk blijft); stronkWeg() = ook de stronk weg. De boom verdwijnt uit W.trees zodra hij valt.
     api.ingreep.hak(id, cellen, { voortgang, diepte })  steen hakken: de cellen worden groeve; van boven naar beneden wordt bank na bank
        weggehakt tot een vlakke vloer 'diepte' niveaus (1,2 m) onder de laagste cel (standaard 2). In een helling blijft zo een steile wand
        achter. Naast de groeve groeit een stapel gekapte blokken; op de bodem ligt gruis.
     api.ingreep.effen(id, cellen, { voortgang, niveau })  plaatselijk effenen (bv. voor een huis): wat hoger ligt wordt afgegraven, wat lager
        ligt opgehoogd, tot alle cellen op 'niveau' liggen (standaard het middelste niveau). Tijdens het werk ligt er een hoop losse grond;
        bij voortgang 1 is de plek vlak (W.leveled) en tekent het terrein zelf een keerrand waar het hoogteverschil groot is.
     api.ingreep.graaf(id, cellen, { voortgang, water })  irrigatiegracht langs een rij cellen (in volgorde, de eerste is de inlaat): een geul
        met de uitgegraven grond als wal aan beide kanten, het front schuift op met de voortgang; water: true (bij voortgang 1) laat het
        water er traag in lopen. grachtWeg(id) haalt hem weg. Wat de gracht oplevert (vocht voor de akkers) beslist de sim.
     api.ingreep.klaar(id) vergeet de werfresten (blokken, gruis, grondhoop) van een groeve of effening; het terrein blijft zoals het is.
     api.ingreep.puin(id, voortgang)  het puin voor de poort van het vervallen kasteel ruimen (0 = alles ligt er, 1 = poort vrij); ook api.puin.
     api.ingreep.ruineAf(cel, v)  stenen uit een kleine ruïne halen (0..1): muren brokkelen af, het puin slinkt; ook api.ruineAf.
     api.ingreep.bomenBij(cel, ringen) → de echte bomen (geen struiken) binnen zoveel ringen, om te kiezen wat geveld wordt.
```

## js/audio.js

```
Kasteelbouwer – geluid van de wereld (spoor 1). Alles wordt ter plekke opgewekt, geen bestanden.
   Lagen: wind, water, krekels, vogels, geitenbellen, en muziek: bourdon op D, getokkelde snaren in D frygisch-dominant
   (D Es Fis G A Bes C), af en toe een lijsttrom. Volume per laag volgt de camera, de tijd van de dag en het seizoen.
```

## js/muziek.js

```
Kasteelbouwer – de soundtrack (spoor 1). Achtergrondmuziek die vaak zwijgt, zacht opkomt en weer wegebt.
   Geen vaste deuntjes: elke 'golf' kiest een toonladder (maqam), een grondtoon, instrumenten en een tempo naar plek, uur, seizoen,
   weer en stemming, en vindt zijn melodie ter plekke uit, zoals een taksim (vrije improvisatie): beginnen bij de grondtoon,
   langzaam hoger zoeken, terugkeren (de 'seyir' van een maqam). Motieven komen terug, maar telkens verschoven of anders afgesloten.
   Gebeurtenissen (cue) kleuren de volgende golf of laten ze iets vroeger beginnen; alleen speellieden op de markt spelen echt in de wereld.
   Klank (19 dec, Thomas: 'te digitaal, de vorige was beter'): dezelfde instrumenten als de eerste soundtrack: getokkelde snaar (Karplus-Strong),
   ney, bourdon op D en trom, in de oude toonladder D frygisch-dominant (hijaz), soms kurd, nahawand of dorisch; geen kwarttonen.
   Licht (19 dec, Thomas: 'sfeervol maar wat somber; past bij winter, regen, droogte; voor de lente en voorspoed iets opgewekter, subtiel'):
   elke golf krijgt een 'licht' (0..1) uit seizoen, welzijn, weer en gebeurtenis. Veel licht kiest mixolydisch of ajam (D groot),
   met de grote terts als rusttoon, een stem die eerder stijgt, een iets vlotter tempo en een lichtere bourdon. Weinig licht blijft hijaz/kurd.
```

## js/main.js

```
Kasteelbouwer – verkenbare wereld (spoor 1): de weergave met alle bediening van index.html. De weergave zelf staat in beeld.js.
```

## Ruïnes en aanlegplaatsen (20 dec)

Alleen in natuur-modus (`generateWorld(seed, { natuur: true })`, in de browser `?natuur=1`).

- `w.fort.vervallen = true`, `w.fort.puin` 0..1 (1 = puin ligt nog voor de poort). `w.fort.gate` = buitencel met de zachtste toegang.
- `w.ruines = [{ id, cel, cellen, soort: 'kasteel'|'half'|'muren', steen, hoek, af }]`. Id 0 is de burcht (met `poort`). Kleine ruïnes (4-9 per eiland) liggen op goede woonplekken (vlak, water dichtbij), ≥22 cellen uit elkaar, ≥10 van de burcht. `steen` = bruikbare stenen, `af` = 0..1 wat al weggehaald is. Er groeit een vijg of kapper bij.
- Beeld: `api.puin(id, voortgang)` ruimt het puin voor de poort (0 = alles ligt er, 1 = vrij); `api.ruineAf(cel, v)` haalt stenen uit een kleine ruïne (muren zakken, puin slinkt). Klik op een ruïne geeft een tekst.
- `w.landingen` = midden van 3 baaien met een echt zandstrand (kustcellen tot 3 cellen van het midden) en een zachte helling erachter: van het strand loopt een pad van minstens 6 cellen met stappen van hoogstens 1 niveau landinwaarts; waar dat ontbrak, is een brede geul uitgesleten. `landingsplaatsen()` eist nu een zacht pad van 4 cellen en geeft de baaien voorrang.
- `w.naam` = naam van het eiland (titel).

## Figuren en variatie per exemplaar (20 dec)

- `js/figuur.js`: elke figuur is uniek, volgens dezelfde regels. `figuur(wie, id)` met `wie = { rol, leeftijd, vrouw, bouw }`; `maakFiguren({ max })` → `begin()`, `teken(fig, pose)`, `eind()`. Gelede delen: dijen, schenen, boven- en onderarmen, romp, rok (knie of enkel), hoofd, haar, baard, hoofddeksel (hoofddoek, muts, hoed, strohoed, kap, tulband), gordel, mantel, schort, tas, stok, gereedschap (bijl, houweel, spade, troffel, hamer, sikkel) en lasten (kruik, bundel, steen, zak, mand).
- Rollen (ROL): boer, herder, houthakker, leemsteker, steenraper, visser, verkenner, kind, oudste, begeleider, drager, uitzetter, bouwer, stapelaar, vlechter; trede 2: groevewerker, steenkapper, kalkbrander, metselaar, pleisteraar, timmerman, pottenbakker; later: smid, waterbouwer, beeldhouwer, houtsnijder, schrijver; gasten: handelaar, speelman; en de beroepen uit de wereld (JOBS).
- Pose: `{ x, y, z, ang, t, dist (afgelegde weg, laat weg bij stilstaan), werk, last, groet, kijk, ver }`. Werk: hakken, slaan, hameren, graven, metselen, stapelen, vlechten, rapen, zaaien, maaien, hoeden, kneden, wachten/zitten, praten, wijzen, meten, dragen, rijden, spelen. Draagwijze volgt uit last en drager: kruik op het hoofd (vrouwen en kinderen) of de schouder, hout op de schouder, steen in de armen, zak op de rug, leem in een mand.
- Lopers: elke mens (ook groepsleden en werkers) mag `wie` meekrijgen; zonder `wie` een drager. Werkers op bouwplaatsen houden hun `werk.soort`.
- Dieren: `vacht(soort, id)` geeft elk dier een eigen vacht en postuur (geiten, schapen, ezels, paarden, ossen, kippen, honden, wild). Bomen en struiken: eigen verhoudingen (breed/slank, hoog/gedrongen) en een eigen tint.

- Lessen uit de verhalen (ronde 2): vrouwen dragen alles op het hoofd (rug recht, soms een hand aan de last), mannen hout en steen op de schouder en zakken of manden op de rug met een band over het voorhoofd (voorover, ogen op de grond), kinderen twee stenen tegen de buik; met een last kortere passen. Rok opgebonden bij veldwerk. Steenhouwers en pleisteraars wit tot aan de knieën, smid en kalkbrander zwarte handen. Begeleider staat stil met de handen op de rug, meetlat schuin op de rug. Looporde in een groep (`loopOrde`): sterksten met bijl of hout voorop, ezel vroeg, mannen, vrouwen in het midden, ouden achteraan; kinderen in rondjes erlangs, begeleider apart naast kop of staart. Zet `wie` op de groepsleden om dit te krijgen.

## Lopen op hellingen, poten, plaatsing (20 dec)

- Figuren: `pose.helling` (stijging per meter in de looprichting; lopers en bewoners berekenen dit zelf uit hun beweging). Bergop: voorover, knieën hoger, kortere passen. Bergaf: achterover, door de knieën, armen opzij.
- Dieren: poten bewegen in diagonale paren, gekoppeld aan de afgelegde weg (vertexshader `pootMat`, instance-attribuut `iGang` via `gang(mesh)`; elke verticale cilinder die op de grond staat in een `shape` is een poot). Kudden, wild, ezels, ossen, paarden.
- Kudden en wild stappen nooit in zee, een rivier (behalve de reiger), een huis of het fort; ze draaien bij.
- Bouwplaatsen (hut, put, huis, schuur, stortbak, kalkoven, toren): een geëffende sokkel tot op de laagste grond onder de voetafdruk, zodat geen rand zweeft.
- API voor het spel: `hoogteOp(x, z)` (echte terreinhoogte), `grondOnder(cellen)` (laagste grond onder een voetafdruk), `begaanbaar(cel, { water, muur, bomen })` (geen zee, gracht, huis, fort, muur, rivier tenzij water, minder dan `bomen` (2) grote bomen), `celOp(x, z)`.

## Fase A: bronnen, dorpsboom, verkeer, kunde, trap en zigzag, verwering (20 dec, versie 1797770510-d373)
- **Bronnen** (`bronPlekken(w, terr)` in render.js): aan de voet van de hoogste buurcel een kommetje van natte, bemoste keien met stil water, grote natte stenen tegen de wand en een geultje stroomaf. Opgedroogde bron: lichte droge stenen, kom vol zand. Rond een levende bron en 5 cellen stroomaf blijft de grond donkergroen, ook in de zomer (spellaag G).
- **Klein water valt droog** (`bronKlein(w)`): per riviercel 0 (groot, loopt altijd) tot 1 (kleinste beek). Uniform `uZomerDroog` (beeld.js, uit seizoen en regen): in de zomer blijven van kleine beken alleen plassen in de kommen over, in de vroege herfst half; regen en smeltwater vullen ze weer. Een levende bron houdt de 10 cellen eronder nat. Meren drogen niet.
- **Dorpsboom** (`api.dorpsboom.zet({ cel, geplant, leeftijd })`, `.groei(leeftijd)`, `.weg()`, `.info`; code in bouwplaats.js `maakDorpsboom`): steeneik, groenblijvend. Hoogte .5 + 9(1 − e^−(a/14)^1,5), kruinstraal .2 + 4,4(1 − e^−(a/13)^1,5). Jaar 0-3 steunpaal en kringetje stenen, 4-9 bredere kring, vanaf 10 een zitrand met dekstenen en aangestampte aarde, vanaf 35 zware armen. Vorm per cel vast.
- **Vertrapt gras** (`applySpelLaag(w, { …, verkeer })` of `api.verkeer(Float32Array)`, 0..1 per cel; spellaag R): eerst korter en geler gras, vanaf ~.4 kale vlekken, vanaf ~.8 een doorlopend aangestampt spoor. Alleen grondtint, geen geometrie: mag dagelijks.
- **Spellaag-textuur** `uSpel` (één texel per cel): R verkeer, G nat rond bronnen, B vers werk (W.vers). Wordt vanzelf ververst als `W.verkeerV` verandert.
- **Figuren**: `wie.nieuw` (nieuwkomer: schone kleurige kleren, mantel in indigo/meekrap/wouw, schoenen, kleinere passen, kijkt rond; een groep met meer dan de helft nieuwkomers loopt twee aan twee). `wie.stemming` 0..1 of `lopers.zet(lijst, { stemming })` voor allen: tevreden = rechtop, ruim zwaaiende armen, hoofd omhoog; zorgen = gebogen, kleine bewegingen, ogen naar de grond (kinderen half). `werk.metKind` (true of een wie) of `wie.metKind` bij een loper: een kind naast de werker doet lichter werk na (hakken → rapen, metselen → stapelen), of loopt mee. Bouwplaats: `metKind` (aantal) en `wie: [..]` per werker.
- **Kunde** per bouwplaats (`kunde` 0..1, `richting`): ruw = ongelijke, scheve stenen, golvende lagen, geen deksteen onder .3, scheve palen bij hut en omheining; strak = gelijke lagen, gepaste stenen. `richting: 'kalk'` = lichte kalkvoegen tussen de stenen (vanaf kunde .3), `'pleister'` = de muren worden gepleisterd (leemkleurig onder kunde .6, wit erboven). Zonder kunde-veld gedraagt alles zich zoals vroeger.
- **Trap en zigzag** (bouwplaats `soort: 'trap' | 'zigzag'`, `cellen` = rij cellen de helling op): trap = treden van onder naar boven, ~20 cm per trede, in rots uitgehakt of gestapeld, wangen vanaf kunde .5. Zigzag = pad in haarspeldbochten (amplitude groeit met het hoogteverschil), keermuurtjes waar de grond wegzakt, geplaveid vanaf kunde .7. Werkers hakken/graven en stapelen aan het front.
- **Trage verwering** (`api.ingreep.jaar(j)`): elk werk onthoudt zijn jaar. Groevewand vers wit, vergrijst in ~8 jaar; omgewoelde of geëffende grond kaal bruin, gras terug in ~3 jaar; grachtwallen begroeien in ~3 jaar; stronken donkeren, zakken in na 3 jaar, weg na 6.

## Kijkrichting, boten, zee en bomen (20 dec, versie 1797803966-56bc)

- **Kijkrichting**: `draaiNaar(a, doel, f)` (render.js) draait een hoek vloeiend naar een doel. Lopers, mensen, honden, kudden en wild nemen hun richting uit de werkelijke beweging (afgevlakt); wie stilstaat of werkt houdt zijn richting. Terugweg = heenweg + π.
- **Boten**: `boatGeo(geo, x, y, z, a, romp, groep, tag, s, opHetStrand, zeil, {soort:'visser'|'sloep'|'vracht', riemen, net, id})`. Romp uit 14 spanten × 5 gangen, verfschema per id, onderwaterverf, binnenhuid, banken, roer, ogen op de boeg, latijnzeil. boot.js gebruikt `soort:'sloep'`; roeiers leunen mee.
- **Zee**: `ZEE = {dx, dz, s, storm}` (windrichting, sterkte 0..1, storm) wordt elk beeld uit het weer gezet (beeld.js). `zeeGolf(x, z, t, demp)` → `{y, gx, gz}` geeft golfhoogte en helling op een punt (dezelfde golftabel als de shader); `zeeDemp(w, terr, x, z)` dempt bij de kust. Spelkant: zet een boot op `y + gw.y` en kantel met `atan(gw.gx)`, `atan(gw.gz)`. Zeevlak is een ring rond de camera (`sea.userData.volg(cam)`).
- **Bomen**: `boomVorm(type, variant)` geeft de onderdelen van een gegroeide boom (stam(men), takken, kruin uit klompen; zuil, lagen of struik naargelang de soort). Variant 0 = oude of grote boom (knoestiger, meer stammen), 1 en 2 gewoon; de wereld kiest per boom. Veraf: alleen stammen en de vier grootste klompen. Blad krijgt klompjes licht/schaduw, schors lengtegroeven (shader).

## Fijne beplanting en ruimen (21 dec, versie 1797834664-aea5)

- **Kleine planten** krijgen een eigen groeiwijze in `boomVorm`: kussen (dichte doornige pollen met bloempjes), tijm (lage mat), asfodel (rozet + stengels met witte aar), riet (9-13 halmen met pluimen), kapper (kruipende ranken, witte bloemen), wijnstok (kronkelstam, trossen). Gras = 7 halmen per pol, bloem = stengel, blaadjes, 5 kroonblaadjes en hart. Veraf blijft de eenvoudige vorm.
- **Ruimen** (ingreep.js, eigen werkvolk via figuur.js; nieuwe werkhoudingen `zagen`, `trekken`, `tillen`, last `stam`):
  - `api.ingreep.trek(plant, { richting, duur, naar, weg, rol })` → `{ fase, klaar, weg() }`: struik/kruid uittrekken. Fases rukken → los (met wortelkluit, kuiltje blijft) → ligt → dragen (over de schouder naar `naar`, daar groeit een hoop) → weg.
  - `api.ingreep.vel(boom)`: nu met 1-2 houthakkers die hakken en bij het kraken opzij stappen.
  - `h.zaag({ naar, helpers, zaagTijd })` → Promise (aantal stukken): stam in stukken van ~1,7 m gezaagd (twee man, trekzaag), een ploeg tilt elk stuk op de schouders, draagt het naar `naar` en stapelt het; één persoon brengt de takken in drie vrachten naar een hoop. `h.hulp` = mensen per stuk (2-8, volgt dikte² × lengte). Minder `helpers` dan nodig → fase 'wacht-hulp' tot `h.helpers(n)`. `h.stapelWeg()` haalt de stapel weg.
  - `api.ingreep.ruim(cellen, { naar, helpers, stronken })` → `{ klaar, gedaan, planten }`: alles op die cellen (struiken door twee mensen, bomen vellen-zagen-dragen, daarna gras en bloemen weg).
  - `api.ingreep.propsWeg(cellen)`: alleen gras, bloemen en steentjes weg.
- Geluid: `audio.werk('zaag')`, `audio.werk('ruk')`.

## Gekantelde lagen, karst, struikgewas en plantengroei (21 dec, versie 1797836949-641f)

- **Gekantelde aardlagen** (cuesta): elk eiland ligt op een pakket lagen dat naar één kant helt. `w.karakter.kantel = { dir, kam, sterk, breed, kloven }`: `dir` = richting waarin de lagen zakken (rad, x oost, z zuid), `kam` = waar de kam ligt (−.8 … −.55: dicht bij de steile kant), `sterk` (.7-1) hoe sterk de kanteling het reliëf bepaalt, `breed` breedte van de kam, `kloven` diepte van de kloven. De zachte kant (rugzijde) glooit naar zandstranden; de kopzijde breekt af in kliffen, beken snijden er kloven in met vallen. Gesteentelagen (`layerAt`) hellen mee, dus de banden in de kliffen lopen schuin door. De beschrijving van het eiland zegt waar het glooit en waar het afbreekt.
- `w.kloof` (Uint8Array, 1 = kloofcel), `w.kustD` (afstand tot zee in cellen, 1-6, anders 0), `w.veg` (0 niets, 1 phrygana, 2 garrigue, 3 matorral/maquis), `w.karst` (2 = grillige kustrots op kalk, 1 = losse karstblokken).
- **Struikgewas** per klasse: phrygana (lage doornkussens, tijm, asfodel, ferula) op droge, schrale, begraasde grond; garrigue (kermeseik, rozemarijn, cistus, wegedoorn) op kalk; matorral (steenlinde, mirte, mastiek, johannesbrood, wilde olijf) op diepere grond en in vochtige dalen. Aan de kust worden struiken door zout en wind laag en breed geschoren. Nieuwe TREES (achteraan toegevoegd): `ferula`, `wegedoorn`, `steenlinde`, `mirte`.
- **Kustkarst als groeve**: `resourceMap(w).karst` (0..2) en hogere `steenKwaliteit` daar. Spelkant: hakken met `api.ingreep.hak` + `propsWeg(cellen)` voor de losse blokken.
- **Hout**: resourceMap telt nu ook steenlinde (.4), wegedoorn (.2), johannesbrood (.5) en olijf (.4) mee.
- **Plantengroei** (js/groei.js, `api.groei`): elke soort heeft een hoogtebereik, vochtnood, zouttolerantie, uitloop na kappen, smakelijkheid voor geiten, groeisnelheid, eindgrootte, levensduur. Elke cel heeft een draagkracht uit klimaat, vocht, bodem, rots, kust en karst: groei stopt daar (niet eindeloos). Opvolging: kaal → phrygana → garrigue → matorral → bos, alleen waar draagkracht het toelaat.
  - `api.groei.jaar({ regen, begrazing })` één keer per jaar (lente): groei, zaailingen, sterfte door droogte/ouderdom/vraat, uitlopen van stronken; herbouwt de bomen (~0,25 s).
  - `blok(Uint8Array N)`: cellen waar niets mag opschieten (akkers, tuinen, huizen, paden).
  - `bescherm(cellen, aan)`: omheind tegen geiten. `hakhout(cellen, aan)`: hakhoutbeheer, gekapte loofbomen lopen sneller en meerstammig uit. `plant(cel, soort, n)`: aanplant.
  - `toestand(cel)` → `{ opbouw, draag, stadium, soorten }`, `hout()` → staand hout per cel, `draag` = draagkracht.
  - Ingrepen melden zelf (`vel` → stronk kan uitlopen, `trek`/`rooi` → niet). Dennen en cipressen lopen niet uit; eik, olijf, johannesbrood, mastiek, steenlinde wel.

## Droogte en de proefscène (21 dec)

- **Gebarsten aarde**: uniform `uDroog` (0..1). In de wereld volgt ze het seizoen (laat in de zomer het droogst, herfst de helft), droge eilanden meer, hitte +.25, regen en natte beddingen maken de grond weer zacht. Barstgevoeligheid per cel `W.barst` (0..1, uit klei en grond van resourceMap; akkers, tuinen en dorsvloeren +.25; zand, rots, zee, groeve 0) staat in kanaal A van de spellaag `uSpel`. Shader `droogLaag`: bleke korst, krimpscheuren in veelhoeken (30-90 cm; droger = kleiner en breder), bij grote droogte een tweede fijn net, opgekrulde randen. Akker (minder onder gewas), braak, aarde, weide (alleen kale plekken die meegroeien met de droogte), paden half, tuin weinig. Natte grond, bronnen en groen uit het weer remmen ze; opgedroogd slib na een overstroming barst sterk.
- **Proefscène** (`proef.html`, `js/proef.js`; knop in het paneel van `index.html`): `maakWereldBeeld({ uitsnede: { soort, breed, diep } })` tekent alleen een uitsnede (soort `dorp`, `akkers`, `kust`, `kliffen`, `rivier`, `bos`; het venster met het meeste van dat soort), als maquette met een doorsnede van de gesteentelagen (`buildDoorsnede`) en water tot zeeniveau. Uniform `uKlem`/`uKlemOn` snijdt alles af in de eigen shaders, three.js-snijvlakken de rest. Bomen, kruid, huizen en werken worden alleen binnen de uitsnede gebouwd.
- API (ook bruikbaar in het spel): `B.forceer({ droog, nat, groen, bloemen, bloeiL, herfst, kaal, gewas, wolk, wind, ao, beken, sneeuw, zon, hemel, kaats, ouder })` (null = de wereld beslist), `B.zetJaar(yt)` (0 lente … 3 winter, doorlopend), `B.dichtheid(f)`, `B.kapRond(straal)`, `B.groeiJaren(n, { begrazing })`, `B.verkeerRond(sterk)`. Uniform `uOuder` = extra ouderdom (generaties) voor de verwering van muren.

## Ruïnes ingebed in het landschap (21 dec)

Gebaseerd op hoe echte burchtruïnes rond de Middellandse Zee eruitzien (Apalirou en Apano Kastro op Naxos, Skaros op Santorini, al-Marqab, de restauratiegids van het Ierse Heritage Council): eerst verdwijnt het dak, dan brokkelt de muurkroon laag na laag af, de rommelkern komt bloot, hoekstenen en omlijstingen worden het eerst geroofd, lateien breken en bogen zakken. Aardbevingen laten V-vormige bressen en verschoven of gekantelde blokken achter. Op de kronen groeit gras, uit de voegen groeien vijg en kapper. Stortbakken (hydraulisch pleister), apsissen en torenhoeken blijven het langst staan. Onder de burcht lag een benedenstad op terrassen.
- **De burcht is standaard een ruïne**, ook in de wereldweergave (`generateWorld(seed, { burcht: 'heel' })` houdt ze heel). Breuk per meter, getrapt per laag van ~42 cm. `f.bressen` = [[hoek, breedte]]: daar zakt de muur tot op de voet, met een puinwaaier en gekantelde brokken muur. `f.roofA` = de richting van de bewoning (dorpen of de aanlegplaats): daar is de muur lager en de deklaag tot borsthoogte weg, zodat de kern zichtbaar wordt. Daken, gevels en kegels zijn weg. De kroon is blote kern of gras. Het hof is voor ~60 % dichtgegroeid, met olijf, johannesbrood, vijg, den en kapper in het hof en op de muren.
- **`w.ruines` nieuwe soorten** (velden `cel`, `cellen`, `soort`, `steen`, `hoek`, `af` blijven, nieuw zijn `groep`, `ouder` en `maat`):
  - `half`, `muren`, `grond` (alleen de fundering, met een heuvel aarde erin): huizen;
  - `terras` (een droge terrasmuur langs de hoogtelijn, met bressen);
  - `muurlijn` (een stuk ringmuur de helling af, met een torenstomp; `cellen` = het pad);
  - `toren` (uitkijktoren op een hoge kaap, met één hoge hoek);
  - `kapel` (schip zonder dak, apsis met wit pleister en de aanzet van de koepel);
  - `stortbak` (roze hydraulisch pleister, half ingestort gewelf);
  - `dorsvloer` (ronde vloer met een rand van platen).
- **Groepen**:
  - `benedenstad`: 6 tot 12 huizen, terrassen en een stortbak op de hellingen onder de burcht;
  - `burcht`: een stortbak en de kapel in het hof;
  - `gehucht1..n`: op de goede woonplekken, met 2 tot 4 huizen, een dorsvloer, terrassen en een stortbak waar geen bron is.
  - Daarbuiten liggen 1 tot 2 torens op kapen en 1 tot 2 kapellen op heuveltoppen. Samen zijn het ongeveer 40 ruïnes per eiland.

## Dode bomen en rotsbegroeiing

Verdorde bomen en boomskeletten tonen waar het water ontbreekt. Het is brandhout dat je kunt oogsten zonder het levende bos aan te tasten.

- **Ontstaan in de wereld** (`plant()` in world.js): de kans is groter op droge, zonnige en hoge plekken, en op eilanden met weinig regen. Het resultaat staat in `t.dood`:
  - 1 = verdord: bruin, ijl blad, donkere stam;
  - 2 = skelet: kaal, zilvergrijs gebleekt.
  - `t.doodJaar` geeft aan hoe lang de boom al dood is. Kleine planten worden alleen verdord (een grijsbruine pol).
- **In beeld** (`verdor(parts, d)` in render.js): dode bomen vormen een eigen groep per soort, dus elke soort sterft op zijn eigen manier.
- **In resourceMap**:
  - `doodHout[cel]` geeft het brandhout per cel;
  - `wood` telt alleen levende bomen.
- **Groei** (groei.js `api.groei`):
  - In `jaar()` verdort een grote boom die door ouderdom of droogte sterft, in plaats van te verdwijnen. Op de droogste plekken sterft hij ook als het jaar droog is (regen < .8).
  - Na 3 tot 6 jaar wordt een verdorde boom een skelet. Een skelet valt na 13 tot 21 jaar om en verdwijnt. Een dode kleine plant verdwijnt na 2 tot 3 jaar.
  - Dode bomen zaaien niet en nemen weinig plaats in.
- **API voor het spel** (via `B.groei`):
  - `doodHout()` → Float32Array(N), het brandhout per cel;
  - `dood(cellen?)` → de dode bomen zelf, eventueel beperkt tot een lijst cellen;
  - `raap(t)` neemt een dode boom weg en geeft het hout terug (het beeld wordt bijgewerkt);
  - `hout()` telt alleen levend hout.
  - `ingreep.vel(t)` werkt ook op een skelet, maar laat geen stronk achter.
- **Rotsbegroeiing op ROTS-cellen**:
  - De hoeveelheid hangt van het gesteente af: kalksteen veel, zandsteen middelmatig, basalt weinig.
  - Op een klifwand groeit een vijg bij water, anders kapper.
  - Op de noordkant, in vocht: struik, mirte, steenlinde of mastiek, en hoog in de bergen taxus.
  - Hoog in de bergen groeit jeneverbes. Op zandsteen groeit de aleppoden.
  - Op de zuidkant: kapper, tijm, kussenplanten en ferula.
  - Zulke planten krijgen de vlag `rots: 1`.
- **Shader voor rotswanden en kale rots**:
  - Korstmos (oranje-geel en grijs) in plekken, meer op de zonkant.
  - Donkere sijpelstrepen, sterker op de schaduwkant.
  - Groen mos onderaan de schaduwkant, en in holtes op het noorden. Het mos wordt groener na de eerste regens.

## Bewaren en terugzetten

`B.staat()` geeft `{ v, seed, groei, ingreep }` terug. Dat is gewone data die je met JSON kunt opslaan. `B.herstel(staat)` zet alles meteen terug, zonder animatie, geluid of stof: eerst de planten, daarna de ingrepen. Gebruik het bij het laden, op een vers gemaakte wereld met hetzelfde zaad.

- **groei** (`api.groei.staat()` / `herstel()`). Bevat:
  - het jaar en de toevalsstand, zodat de groei daarna precies hetzelfde verder loopt;
  - alle planten in W.trees, met al hun eigenschappen: maat, leeftijd, dood, geplant, enzovoort;
  - de uitloopstronken;
  - blok, bescherm en hakhout.

  De planten staan als kolommen: per eigenschap één Float32Array in base64. Met ongeveer 11 600 planten is dat rond 1 MB tekst. Herstellen kost zo'n 25 ms; daarna bouwt de weergave de bomen opnieuw.
- **ingreep** (`api.ingreep.staat()` / `herstel()`). Bevat:
  - het terrein van groeves en effeningen, ook van afgeronde werven (na `klaar(id)`);
  - lopende werven met hun voortgang en hun resten (blokken, grondhoop);
  - grachten, met water en ouderdom;
  - stronken, met hun verwering volgens het jaar;
  - kuiltjes van uitgetrokken struiken;
  - gestapelde stamstukken;
  - cellen zonder gras (`propsWeg`);
  - `ruineAf` en het puin voor de poort;
  - de versheid (W.vers), het verkeer (W.verkeer) en het jaar.
- **Wat niet bewaard wordt**: werk dat op dat moment nog bezig is, zoals een vallende boom, een stam die gezaagd of gedragen wordt, of een struik die wordt uitgetrokken. Die boom staat dan al niet meer in W.trees en zijn stronk staat er wel. Het spel geeft de klus na het laden opnieuw of boekt hem af.
- **Ook niet bewaard**: de dorpsboom en de bouwplaatsen. Die zet het spel zelf opnieuw met `dorpsboom.zet/groei` en `bouwplaats.zet`.

## Speeltestpunten: dorpsboom, grotten, beschermd bos, handel, veldmuren, gebouwen, plantenkalender (21 dec)

**Dorpsboom** (`B.dorpsboom`, bouwplaats.js `maakDorpsboom`)
- `soorten` geeft de keuze: steeneik, plataan, moerbei, johannesbrood, olijf. Elke soort heeft een eigen groeiwijze (hoogte, kruinbreedte, takhoek, knoestigheid, schors, blad, herfstkleur) en een korte `tekst` voor de keuzekaart.
- `zet({cel, soort, leeftijd})` plant of vervangt de boom. Loofbomen volgen het seizoen.
- `voorvertoning(soort, jaren, {breed, hoog, seizoen, schaal})` geeft een PNG (dataURL) van die soort op die leeftijd, met een mens van 1,7 m ernaast voor de schaal. Bedoeld voor de keuze bij het stichten (5, 15 en 50 jaar).
- `plein(cel, n=19)` geeft een organische groep cellen rond de boom die vrij en vlak genoeg is voor een plein (geen zee, rots, water, strand, huis, groeve; hoogteverschil hoogstens 1 niveau).

**Grotten** (`w.grotten`, world.js `grotten`; getekend in render.js `buildGrotten`)
- Alleen in kalksteen (basalt zelden), waar een wand van minstens 2 niveaus naar land of zee afvalt. Een kalkrijk eiland krijgt er meer, aan de kust en landinwaarts, minstens 14 cellen uit elkaar.
- Velden: `{id, cel, voor, soort: 'kust'|'land', toegang: 'land'|'zee', grootte, richting, x, z, y, breed, hoog, water, bewoonbaar}`. `voor` is de cel voor de ingang; `water` = druppelwater of een plas; `bewoonbaar` = droog en over land bereikbaar.
- In beeld: een overhangende rotsboog met donkere diepte, puin en een grind- of watervloer.

**Beschermd bos** (`B.bos.zet(id, cellen)`, `B.bos.weg(id, ookGroei)`; groei.js `bos(cellen, aan)`)
- Bomen in het bos groeien groter (tot 1,25 × de gewone maat), worden na 60 jaar 'oud' (knoestige vorm) en leven langer; het bos zaait zich dichter in.
- In beeld: steenmannetjes met een gewitte topsteen langs de rand, een pad van de ene rand naar de andere, en een kapelletje (eikonostasi) bij de ingang. `zet` geeft `{rand, pad, ingang}`.

**Handel** (`B.kraam.zet(id, {cel, richting, kleur, waren, soort: 'kraam'|'kleed'})`, `weg`, `alle`, `info`)
- Kraam met gestreepte luifel in de kleur van de handelaar, tafel met kleed en waren (stof, kruiken, manden, kruiden, zout, zaad, lavendel, koren, gereedschap), kist en baal. 'kleed' = waren op een doek op de grond met een parasol.
- figuur.js: rol `handelaar`; lasten `baal` en `kist` (op de rug).

**Veldmuren**: veldmuur, omheining en tuinmuur rond een vlak volgen nu de buitenrand van de cellen als één rechtgetrokken lijn met een poortopening (`poort`, anders de dichtstbijzijnde weg of het huis). Geen sterpatronen meer.

**Gebouwen**: muren in de steen van de plek (gesteente van de cel), plat leemdak met borstwering, uitstekende balkkoppen en schouw. Klaar: deur in een eigen kleur, gewitte latei, drempel, luik, stenen bank; graanschuur met steunberen.

**Plantenkalender** (render.js `FENO`, `fenologie`, `fenoWaarden`)
- Elke soort heeft eigen krommen over het jaar voor bloei, blad (kaal of niet), jong blad (licht geelgroen) en herfstkleur. Voorbeelden: amandel bloeit in februari op het kale hout; asfodel van januari tot april; brem, tijm en tamarisk in het voorjaar; olijf kort in mei; oleander de hele zomer; johannesbrood in de herfst; riet met pluimen van augustus tot in de winter. Populier en esdoorn kleuren vroeger dan plataan en wijnrank; de eik houdt zijn bruine blad tot de lente (marcescent). Dennen en steeneik krijgen jonge scheuten in het voorjaar.
- Binnen één soort begint niet elke boom tegelijk: een ruisveld over het eiland verschuift het moment een beetje.
- De maand komt uit de lopende jaartijd (`state.yt`), dus het beeld verandert traag mee, ook binnen een seizoen. De proefscène-schuiven (bloesem, herfstkleur, kaal) gaan voor.
- Bron: algemene kennis van mediterrane fenologie, geen veldmetingen; de data zijn bij benadering.
- Geen sprongen (Thomas 21 dec): `B.zetTijd({yt})` met een kleine stap (< 0,35 seizoen, bv. één speldag) laat de jaartijd traag naar de nieuwe waarde schuiven (tijdconstante ~1,5 s); de soortkleuren schuiven daarbovenop nog eens traag (~6 s). Een grote sprong of `meteen: true` zet meteen. Het spel geeft per dag `yt = seizoen - 0,5 + (dag + 0,5) / 12` (dag 0-11), zodat het midden van het seizoen het volle seizoensbeeld is.

## Beeldtechniek: randen gladden, gloed (21 dec)
- Randen gladden (MSAA) staat nu ook op gsm en tablet aan (was uit). Op Apple-chips kost dat weinig; het vangnet dat de pixeldichtheid verlaagt bij trage beelden blijft.
- Nabewerking in één keten (beeld.js `bouwNabewerking`, `B.beeldTechniek({gloed, smaa, ao})`): gloed (bloom op halve resolutie, drempel 0,8), SMAA (extra rand-gladder voor dunne lijnen), GTAO (licht in hoeken, zwaar). Standaard: gloed 0,3 op computer, uit op gsm tot er op de iPhone gemeten is.
- De keten rekent in schermkleuren (doelen als 'XR-doel' met sRGB), omdat de eigen shaders (zee, hemel, rook) schermkleuren schrijven. Zonder die truc werd het beeld bleek; dat gold ook voor de oude GTAO-knop.
- Proefscène: groep 'Beeldtechniek' met schuiven voor gloed, SMAA en GTAO.

## Zwaarte bomen en planten, dorpsversiering (21 dec)
- Bomen en planten: alleen wat in of nabij het beeld valt wordt getekend (ruime marge achter en naast de camera voor schaduwen); kleine planten in volle vorm tot 55 m, struiken tot 95 m, bomen tot 150 m; voorbij hun vervaagafstand niets meer. Op gsm volle vorm tot 70 % van die afstanden en struiken zonder schaduw (`V.zetBoomDetail`). Meting eiland 11 bij de start: 3,35 → 2,38 M driehoeken; een tweede zicht 3,71 → 1,89 M.
- `B.versiering.zet(lijst, {centrum, akkers, pad, stapel})`: 'kruiken', 'bank', 'luifel', 'stof', 'vlaggetjes', 'vogelverschrikker', 'paaltjes', 'stapel' (zie bouwplaats.js `maakVersiering`). Tekent zich vanzelf opnieuw als er huizen afgewerkt worden of de dorpsboom verplaatst. Zonder akkers of pad zoekt de wereld zelf (akkercellen in W.kind, betreden paden in W.verkeer).

## Transparantie: water, waterval, schuim, mist (21 dec)
- Zee: ondiep water helderder en turkoois, met een lichtnet (caustiek) van de golfjes; niet helderder dan ~44 % dekking, anders tekent de getrapte bodem zich af.
- Rivier: helderder (de bedding schemert erdoor), kommen dieper; schuim iets dekkender.
- Waterval: tussen de strepen doorschijnend, de gordijnen dunnen uit naar de randen.
- Mist: wolkige textuur in plaats van een ronde vlek; vlakken vallen zacht weg als je er schuin op kijkt of er dichtbij bent (geen strepen of muren meer).
- Kost: alleen extra rekenwerk in de bestaande shaders, geen extra tekenopdrachten.

## Geheugen (21 dec)
- Het terrein houdt na het opladen naar de grafische kaart geen kopie meer in het werkgeheugen (ook positie, normaal en index weg). Aanwijzen gebeurt via `grondRaak` (stappen langs de kijkstraal tot onder `terrainY`, dan halveren); huizen, fort en werken blijven via driehoeken aanwijsbaar. Natuur-eiland 11 na opruimen: 137 → 115 MB werkgeheugen. Tegels die nog niet in beeld kwamen, worden een paar per beeld in een doel van 1 × 1 pixel getekend (`oplaadStap`), zodat ook hun kopie verdwijnt.
- `renderer.info` telt nu over de hele nabewerkingsketen (voorheen enkel de laatste stap: 1 opdracht, 0 driehoeken).

## Bloei: bodem en kruinen (21 dec)
Thomas: de bloemen leken 'Perzische verspetters'. Oorzaak: overal stippen in vier kleuren door elkaar.
- Onderzoek (geraadpleegd): intocrete.net (wildbloemen Kreta per maand), Universiteit Hohenheim, excursieverslag 'The Phrygana' (Cyprus 2019: structuur, dominante soorten, eenjarigen en bollen in de open plekken), Honeyguide 'Crete autumn flowers' (herfstbloeiers per habitat). Aangevuld met algemene kennis (middelmatig zeker): bloei komt in vlekken van één soort; de grond blijft groen of grijs, kleur ligt er als een waas over; pieken in maart-mei; zomer goud en grijs; eind zomer zeeui; na de eerste regen krokus, cyclaam, sternbergia.
- Bodembloei (render.js, shader `surf` + `BODEM`): 8 soorten, elk met eigen maanden: anemoon (feb-mrt; rood, paars of wit per vlek), ganzenbloem (mrt-mei; geel tapijt, ook bleek), klaproos (apr-mei), lupine (mrt-apr), kamille (mrt-mei), cistus (apr-mei; roze of wit, phrygana), zeeui (aug-sep), herfstbollen (okt-nov). Vlekken van tientallen meters, dicht in de kern; grasland, phrygana en braak hebben elk hun dichtheid; braakakkers krijgen klaproos, ganzenbloem en kamille. Oxalis bewust weggelaten (pas 19e eeuw in de Middellandse Zee).
- Losse 3D-bloemen staan in de kern van dezelfde vlekken (`bloeiSoortOp` rekent hetzelfde als de shader), in de kleur van de soort (enkel de kroonblaadjes) en groeien en verwelken met de kalender (`aSoort`, schaal in de shader). Van heel dichtbij nemen zij het over van de stippen in de grond.
- Kruinbloei: soorten met massabloei kleuren in trossen op de kruin (`kleur`, `dek` in FENO): brem geel, amandel wit-roze, tamarisk roze, tijm paarsroze, oleander roze, mirte wit, …
- Proefscène: 'Bloementapijt' schaalt de dichtheid.

## Lage massa, nevelkleur, grotere woningen (21 dec)
- Thomas 10:46: losse stekelige plantjes werken niet; lage massa en texturen. Gekeken naar phrygana (EUNIS 'Aegean phrygana': lage, doornige, halfbolvormige struiken, o.a. Sarcopoterium spinosum, Thymbra, Thymus capitatus; Egeïsche eilanden en Anatolische kust) en Olivier Filippi (Le Jardin Sec: ritme van golvende bulten, grijs-groen-bruin in de zomer, grind ertussen; Kingsbury: open plekken horen bij het beeld).
- render.js `kussens()` in surf: phrygana en grasland krijgen een mozaïek van bolle vormen (Voronoi, grillige rand, slagschaduw van de zon), dichter in holtes en op noordflanken, grijsbruine grond met grind ertussen; veraf het gemiddelde. Kleuren lineair (sRGB #8a957a salie, #6f7849 olijf, #545f3b donker, #8c7b57 brons, #9a9c8c zilver); zomer grijzer (zomerrust, 1-uGreenUp).
- buildProps: de 7-halmenplukjes 'gras' zijn weg. Phrygana: groepjes van 2-5 kussens (M.KUSSEN 36, gespikkelde textuur in de shader), zelfde grens als de grondsoort. Grasland: enkel textuur.
- Nevel van het onbekende land: uKenKleur, API B.nevelKleur(v) 0 grijswit … .5 standaard … 1 bijna volle kleur.
- Woningen (bouwplaats 'huis' en versiering): 5,8 × 4,7 m (was 4,4 × 3,6), hoogte 2,8 m blijft. Een huis reikt tot ~3,7 m van het midden: de 6 buurcellen vrijhouden.

## De tijd in de proefscène, afspoeling, sfeer (21 dec)
- Proefscène, groep 'De tijd' bovenaan: Week van het jaar (48 weerweken, met het weer van die week), Jaren 0-150 (enkel vooruit rekenen; terug = eiland opnieuw opbouwen), Tempo + '▶ Laat de tijd lopen'. Vervangt de oude Seizoen-schuif en de +1/+10-knoppen.
- beeld.js `B.tijd`: jaar, type(j) ('nat'|'normaal'|'droog'|'droogte', keten uit weer.jaarType), verder(o), naar(j, o{begrazing}). Per jaar: groei.jaar({regen uit het jaartype}), erosieJaar, ingreep.jaar(j); verwering muren uOuder += jaren/25; het weer van elke week volgt het jaar (weerJaar). In de proefscène blijven nieuwe planten binnen de uitsnede.
- Afspoeling (eigen inschatting, niet gemeten): per cel W.erosie/W.afzet 0..1; snelheid ∝ regen^1.6 × helling × kaalheid² × (1 + begrazing/betreding/vers werk); gras, kruiden, kussens (.72) en terrassen (×.1) houden grond vast; herstel als het land dichtgroeit. Shader erosieLaag: geultjes de helling af, terra rossa, afzetwaaier aan de voet (textuur uEros).
- Luchtperspectief: extinctie per kleur (Rayleigh, blauw sterkst) + voorwaartse Mie-gloed rond de zon, sterker in de dalen. Lichtbundels uVolum: 8 tikken in de schaduwkaart van de zon langs de kijklijn (desktop .6, gsm 0). Doorschijnend blad uTrans .4: tegen de zon in licht blad en kussens vlekkerig geelgroen op. API B.beeldTechniek({bundels, blad}).

## Doorsnede, GTAO, flikkeren (21 dec middag)
- Doorsnede van de proefscène: de lagen uit `layerAt` als textuur (5 px/m) op één strook per zijde. Kalksteen roomgrijs, basalt donker, mergel blauwgrijs, zandsteen oker, met fijne banken, donkere voegen, teelaarde en ondergrond. Driehoeken van ~225 000 naar ~2 000. De lavakap (basalt boven 30 m) is in de snede een lens onder het maaiveld met de gewone lagen eronder (`layerAt` geeft nu ook `laag`, het gesteente zonder kap; de wereld zelf verandert niet).
- GTAO weg uit de proefscène: de pass kent de eigen shaders niet (uitsnede via discard, wind, vervaging) en gaf zwarte vlakken en delen buiten de uitsnede; zwaar op gsm.
- Uitsnede: `clipShadows` op de klemvlakken, zodat wat buiten de maquette valt geen schaduw meer werpt (gaf strepen en vlekken op de snede).
- Flikkeren: Geo.box/prism krijgen per stuk een kleine willekeurige marge (6-30 mm), zodat samenvallende vlakken van gebouwen niet meer om de voorrang vechten (exacte overlappingen in huistegels 431 → 121). Het schaduwvlak groeit in sprongen van 25 % i.p.v. vloeiend met de zoom, zodat schaduwranden niet kruipen.

## Diepte zonder GTAO (21 dec middag)
Schuif 'Diepte' (uDiepte, standaard 1, B.beeldTechniek({diepte})). Alles per hoekpunt of per pixel zonder extra beeldstap, dus ook op gsm:
- Licht: hemellicht in de schaduw koeler (naar #9fb7d8) en een derde zwakker, zon 16 % sterker: warm licht tegenover koele schaduw.
- Gebouwen: wanden van 70 % aan de voet naar vol licht op 3,6 m; onderkanten (oversteek, balken) tot 42 % donkerder.
- Bomen: onderkant en binnenkant van de kruin donkerder (normaal t.o.v. de as van de boom), stam donkerder.
- Grond onder bladerdak ingebakken 20 % donkerder (was 6 %).
Echte raytracing of GTAO kan niet betrouwbaar op iPhone in de browser.

## Huizen: stand, generaties, boomgaarden (21 dec middag)
Thomas' afvinklijst (21 dec): witten (geen zeer donkere tinten; zwart gesteente gewit behalve ovens en details), tien upgrades, huizen die over generaties groeien in een ruime plot, netjes of slordig, boomgaarden en vijgen tegen de gevel.
- bouwplaats huis (klaar): `wit` 0..1 (voorgevel eerst, achtergevel laatst, plint vaak steen; slordig = rafelige kalk), `upgrades` ['pannendak','luiken','pergola','dakgoot','verdieping','mozaiek','oven','kruiken','duiventil'], `groei` 0..5 (aanbouw, erfmuur met vijg/citroen/granaat, verdieping met buitentrap, loggia, moestuin), `karakter` 'netjes'|'slordig'. Pannen in de kleur van de klei van het gesteente. Oven blijft leembruin (houdt warmte vast). Basalt: woning ≥ 85 % gewit; geen muur donkerder dan ~#8c8478.
- Nieuwe soort `windmolen`: ronde gewitte toren, rieten kegeldak, acht roeden met driehoekige zeilen (Egeïsch type).
- `api.bouwplaats.plot(p)`: de cellen die een huis op termijn nodig heeft (± 31 cellen), om vrij te houden.
- `api.boomgaard.zet(id, {cellen, soort, leeftijd, hoek, terras})`: olijf, amandel, vijg, johannesbrood, granaat, wijnstok; rijen langs de hoogtelijn met terrasmuurtjes op een helling, kwinkunx voor olijf en johannesbrood, steunpaal en gietkom bij jonge bomen; echte bomen (plantenkalender). `geschikt(cel)` rangschikt soorten volgens gesteente, vocht, hoogte en kust. `api.vijg.zet(k, {huis, leeftijd, kant})`: vijg pal tegen de voorgevel.
- Balken krijgen geen donkere voet meer (die was voor muren bedoeld).

## Zes seizoenen (Thomas 21 dec 13:24)
Zaaitijd (okt–nov), Regentijd (dec–jan), Bloeitijd (feb–mrt), Groeitijd (apr–mei), Oogsttijd (jun–jul), Droge tijd (aug–sep); 8 speldagen elk. weer.js: `ZES`, `ZES_MAANDEN`, `zesFrac(mo)`, `zesVan(mo)`; V.SEASON.zes/zesF volgen de maand (het spel geeft per dag B.zetTijd({uur, yt})). Licht: per seizoen een grondtoon op zon en hemel (30 %), traag overlopend. Muziek: lichte golven in Bloei- en Groeitijd, de sombere winter-golf in de Regentijd, klaagzang kans in de late Droge tijd, 'licht' per seizoen [.3, 0, .6, .55, .35, .15→0]. De weerkansen blijven per week over het jaar lopen (de vier klimaattabellen dekken samen de 48 weken). Plantenkalender per dag ongewijzigd.

## Smidse en bouwrituelen (21 dec middag)
- bouwplaats soort `smidse`: half open (drie stenen muren, voorkant op palen, lessenaarsdak), esse met stenen kap en schouw, aambeeld op een stronk, blaasbalg, waterbak, gereedschap, houtskool. Gloed: zachte additieve sprites in de esse en boven de schouw en een lichtvlek op de grond voor de open kant, flakkerend in update(); `vuur: false` dooft ze.
- Rituelen (huis, schuur, smidse, toren, windmolen; `ritueel: false` zet ze uit): bij de eerste steen (begin 'bouwen' of `ritueel: 'eerste steen'`) staan vier buren te praten rond een hoeksteen met brood en een kruik; als het dak dicht is (≥ 93 %) staat een groene tak met drie linten op het dak, ook bij 'klaar' met `krans: true`. Naar het Griekse en Balkangebruik van de dakkrans; offerdieren bewust niet.

## Seizoenswerk: Bruegel-taferelen bij plannen en uitvoeren (21 dec middag)
Vraag Thomas (13:43): seizoenen levendig à la Bruegel (vuurtjes, rookpluimen, oogsten), gekoppeld aan het turnbased ritme: plannen in een levende wereld, grote seizoenstaken pas na de planning.
- `B.seizoenswerk.zet({ zes, fase: 'voorbereiden'|'uitvoeren', velden: { akkers, gaarden, weiden, moestuinen, dorsvloer }, rook: [cellen], intensiteit })` → `{ figuren, rook, vuren }`; `weg()`, `laatst`, `figuren` (de lopers). Eigen lopersgroep (max 40), los van de lopers van het spel. Kost: 1-9 ms per zet.
- voorbereiden: per veld een paar mensen die wijzen en overleggen, een mand klaar; de schouwen roken wel.
- uitvoeren per seizoen: Zaaitijd ploeger met ezel aan de boom, zaaiers, smeulende stoppels · Regentijd lichte netten onder de olijven, slaan en rapen, snoeivuurtjes met takkenbossen · Bloeitijd enten/snoeien, bijenkorven op stenen, spitten in de moestuin · Groeitijd wieden, water dragen, schapen scheren met wolhoop · Oogsttijd maaiers en binders, schoven (gebonden, aren boven), dorsvloer met stro, ezel die rondgaat, wannen, strohoop als mijt · Droge tijd druiven en vijgen drogen op matten in de gaard en op daken, water halen.
- Rook: zachte wolkjes (getextureerde punten) die stijgen, uitzetten, met de wind drijven en vervagen. Bronnen: schouwen van klare huizen/hutten in Zaai- en Regentijd en 's avonds, kalkoven en smidse altijd, de broodoven (upgrade 'oven') in de Droge tijd, elk vuurtje, plus `rook: [cellen]` van het spel (bv. meiler, stoppelbrand).
- Bronnen: Bruegel, De Jagers in de sneeuw / De Hooioogst / De Oogst / Sombere dag (1565), via de seizoenenthread; mediterraan jaar uit seizoenen.md.

## Bewerkte grond, lage geometrie en Bruegel-sfeer (21 dec middag)
Thomas (13:06): de vlekkentextuur hoort bij maquis, niet bij bewerkte grond; textuur afwisselen met lage geometrie; de sfeer van Bruegel benaderen, volumetrics, translucentie en mist essentieel, licht en efficiënt. 13:08: zijn iPhone (17 Pro) kan meer aan dan de Mac.
- Grond: `M.WEIDE` (25): kort afgegraasd, egaal van ver, veepaadjes langs de hoogtelijn, donkere pollen, groenere mestplekken; groen in het natte seizoen, strogeel en gebarsten in de zomer. `M.GAARD` (26): bewerkte grond tussen de rijen (voren), in het natte seizoen kruid en groenbemester, in de zomer kaal. Beide met vertrapt/nat/droogte/afspoeling. K.WEIDE en K.BOOMGAARD gebruiken ze; de spellaag (gebruik 3/4) zet ze.
- Wordt een cel akker, tuin, gaard, erf, plein, pad of terras, dan verdwijnen kussens, pollen, stenen en bloemen daar (herbouwCellen → propsWeg). Een weide houdt pollen en bloemen.
- Lage geometrie: props `pol` (graspollen in groepjes in het wilde grasland, één twintigvlak, enkel tot ~60 m, ±22 000 stuks), phrygana-kussens 1,5× zo dicht.
- Rookwaas: `V.U.uRook` (x, z, straal, sterkte) + `uRookY`: lage warme grijze waas boven het dorp, analytisch in de nevel (geen extra tekenbeurt); seizoenswerk zet hem uit de rookbronnen. Lichtbundels worden sterker in mist en rook. Tegenlicht in gras, weide en gaard (translucentie, uTrans).
- Kwaliteit: `mobile` regelt nu enkel de bediening; `zwak` (of ?zwak=1) de beeldkwaliteit. Iedereen start met alles aan (lichtbundels, gloed, volle bomen); blijft de beeldsnelheid na 20 s onder ~26/s bij resolutie 1, dan gaan gloed en bundels uit en wordt het boomdetail kleiner. ?vast=1 zet dat vangnet uit (tests).
- Bron Bruegel: De Hooioogst, De Oogst, De Jagers in de sneeuw (1565): warme voorgrond, blauwgroene verte, waas en rook boven dorpen, figuren in tegenlicht. Algemene kennis, niet opnieuw nagelezen.

## Rotsen, huizen en regen (21 dec, commit dd977ee)
- Zaagtand op steile hellingen: de hoeken van de zeshoeken zijn verschoven (rechttrekken), dus het gemiddelde van drie cellen lag niet op het vlak door hun middens. Op steile wilde hellingen neemt vulHoek nu de hoogte op dat vlak (planair), en glad2 middelt een ring verder. Rotswanden: zachte normalen onder elkaar (smooth groep 2), steenkleur doorlopend over vlakken, laagkleur gemiddeld over ±2,4 m hoogte. Basalt lichter (rockCol). Restant: op de steilste basaltrijen blijft een zwakke golving.
- Huizen (vernaculair Middellandse Zee): afgeronde hoeken en borstweringen (rondHoek, rblok, rrand), hoger (3,05-3,5 m), kamers groter (world.js w 3,6-4,6 m, d 3,4-4,4 m). Openingen: kalken lijst, deur in verbleekte verf of open warme nis, ramen met luiken (open of dicht), houten balkkoppen; geen zwarte gaten. Openingen krijgen baseY van het huis zodat de wandvoet-donkering ze niet zwart maakt.
- Regen: dimmer() dooft de zon bij regen en zware bewolking (geen schaduwen), hemellicht iets omhoog.
