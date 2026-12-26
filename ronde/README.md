# Het eerste jaar in grijs

Speelbare proef van het eerste jaar, van de landing tot de raad. Alles is bewust een grijze maquette: plezier en tempo worden hier getoetst, niet het beeld. Bij het plaatsen is groen een plek waar het kan en rood een plek waar het niet kan; blauw is een plan dat vastligt.

- `js/jaar.js`: regels van het jaar (seizoenen, handen, eten, water, storm, raad). Zonder beeld of scherm, dus te draaien in node.
- `js/eten.js`: gewassen en wat er per seizoen te verzamelen is, met de groeiplaatsen.
- `js/kamp.js`: wat je kan bouwen en uit welke delen het bestaat. `js/vinden.js` en `js/vondsten.js`: wat verkenners en spelers ontdekken.
- `js/beter.js`: verbeteringen aan bouwwerken die er al staan. `js/aard.js`: wat elke kampplek goed en minder goed doet.
- `js/taken.js` en `beeld/`: de taakkaarten, met per taak een strook van acht momenten uit het kampmodel. `js/feed.js`: wat op de speler wacht, en het dagboek. `js/ritme.js`: wanneer het spel iets vraagt. `js/speuren.js`: kinderen en honden op stap.
- `js/woorden.js`: wat bewoners zeggen (zorg, verslag, waarschuwing, tips).
- `js/tijd.js`: meet de speeltijd per stap en bewaart die.
- `js/beeld.js`, `js/scherm.js`, `js/geluid.js`: maquette, knoppen, klank. `js/land.js`, `js/wegen.js`: terrein en looproutes.

## Verloop

Aankomst, eerste verkenning (twee verkenners, hoogstens een dagmars ver: `DAGMARS` in `land.js`), kiezen uit drie vaste plekken (dal, strand, kaap), zes seizoenen plannen en kijken, raad. In de storm valt altijd de boom waar de geitenweide langs loopt: `valboom` en `val` in `jaar.js`. De oude boom blijft staan.

## Ritme van een seizoen
Voorstel van 23 december, nog te bevestigen door Thomas (vraag: per seizoen maar een paar keer iets echt zelf doen).
- Zelf doen: het plan, en daarna hoogstens twee vragen (`MOMENTEN`). Dan staat `R.wacht` en ligt de tijd stil. Vragen: waar de verkenners heen gaan of of ze komen helpen, wat er voor de storm eerst gered wordt, en eten, brandhout of balken als die op zijn.
- Uitnodiging: hoogstens één rond teken in de wereld, drie per seizoen, met 22 seconden rust ertussen.
- Vanzelf: enkel een regel in het dagboek, met een sprong naar de plek.
- Einde: de avond duurt tot de speler op `Bekijk het seizoen` en dan op `Naar de ...` tikt.
- De proefspelers roepen ritme.js niet aan en spelen dus zonder vragen.
- Geteld met een automatische speler: meldingen tijdens het kijken van 11 tot 16 per seizoen naar 0 tot 2.

## Bewaren en meten

Het spel bewaart elke 5 seconden in de browser en elke 20 seconden in de databank van het artifact: `tijd/<id>` (seconden per stap, stiltes, onderbrekingen, notities) en `spel/<id>` (de stand, om verder te spelen). Een stand van een oudere versie (`versie`) wordt niet meer geladen; de speeltijden en notities ervan blijven bewaard. Enkel tijd waarop de pagina in beeld is, telt mee.

## Draaien

Lokale server op deze map, dan `/` openen. Met `?nieuw` begin je zonder bewaard spel, met `?zaad=3` ligt het toeval vast, met `?test` staat de klok stil en wordt niets bewaard of gemeten.

`node proef.mjs <zaad> <eik|den|kurk>` laat drie soorten automatische spelers het jaar uitspelen.

## Water en regen

- `BUIEN` in `js/jaar.js` legt per seizoen vast wanneer het regent (deel van het seizoen, van 0 tot 1). Beeld, geluid en gedrag lezen dezelfde functie `regent(R)`.
- Bij regen schuilen de kinderen in een hut, onder een zeil of bij de oude boom. Wie niets te doen heeft, zit rond het vuur. Wie werkt, draagt een cape en een hoed van riet. Vanaf de eerste bui staat er een klein afdak naast elk werk. Dat kost geen taak en geen tijd.
- De waterkuil is een echte put in de grond (`putBij` in `js/beeld.js`, maten in `KUIL` in `js/kamp.js`). De schuine rand wordt smaller als er iets naast staat.

## Werk, hout en mankracht

- `ZWAAR` in `js/kamp.js` maakt al het werk samen zwaarder of lichter. `WERK` zegt hoeveel seconden elk stuk kost. Bij 1,35 krijgt een speler die alles wil, ook alle verbeteringen, 40 tot 57 % af. Wie enkel het nodige bouwt, haalt 68 tot 84 % (automatische speler, drie plekken).
- Hout komt niet vanzelf. Er zijn vier soorten (`HOUT` in `js/jaar.js`): brandhout, twijgen, dunne palen en balken. `R.haal` zegt hoeveel mensen elke soort halen.
- Twijgen en dunne palen halen de bouwers zelf als er geen liggen. Balken moeten er vooraf liggen: een hut vraagt er 13. De ezel gaat mee met de zwaarste last (`EZELLAST`).
- Het vuur brandt per seizoen brandhout op (`BRAND.seizoen`). Is het op, dan moet er elke dag iemand zoeken.
- De zomerstorm blaast een derde van het hooi weg en kost de helft van wat nog op het veld staat.

## Beter maken

- Elke verbetering in `js/beter.js` is een gewone soort met `op`: het bouwwerk waar ze bij hoort. Vervalt dat bouwwerk, dan vervalt de verbetering mee (`wees` in `js/jaar.js`). Importeer `beter.js` enkel via `kamp.js`.
- De speler kiest ze op de kaart "Beter maken" of door op een afgewerkt bouwwerk te tikken.

## Drie plekken

- `AARD` in `js/aard.js`: per plek een factor voor vis, wind, geul en armere grond, de teksten, en het vertrekpunt voor de raad.
- `BRONPLEK` in `js/land.js` legt per plek vast waar steen, hout, balken, riet en leem liggen; `zetPlek(id)` zet ze goed.
- De regels lezen het land enkel via `land.js`. Zo kan een ander land (`kern/js/jaar1/land.js`) in de plaats komen.

## Belofte, langer doorwerken en herstel

- **Belofte** (`belofte`, `belooft`, `afwerken` in `js/jaar.js`): wat bij Begin genoeg mensen en materiaal heeft, is op het einde van dat seizoen af. De rest begint niet. Het aantal mensen op een kaart rondt naar boven af. Loopt een ploeg achter, dan springt vanaf 80 % van het seizoen iedereen bij.
- **Wie vrij is**, begint bij Begin zelf aan het eerste werk waarvoor ze met genoeg zijn (`zelfBezig`).
- **Goodwill** (`R.moed`, 0 tot 3, nooit als getal op het scherm): bij een klein tekort (één mens of vier balken) werken ze langer door. Dat kost er één. Bij nul zeggen ze nee. Een seizoen zonder extra werk geeft er één terug, met genoeg eten twee.
- **Herstel** (`herstel` in `js/beter.js`): alle losgewaaide slaapzeilen samen weer ophangen, vanaf de Zaaitijd. De palen staan er nog.
- **Droog slapen** (`droog`): een hut 3, een vastgezet zeil 2, een los zeil 1,5. Vanaf 10 heeft niemand natte kleren.
- **Geen onderbreking** (`opTocht` in `js/scherm.js`): wie iemand volgt, krijgt geen vraag of uitnodiging. Enkel de storm kan niet wachten.
- **Schatten** (`js/schatten.js`): wat de kinderen meebrengen, ligt op een plank bij het vuur. Louter om naar te kijken.

## Balans, groepen en noodzaak (23 december, avond)

- **Groepen** (`jaar.js`): 6 werkers, 4 verzamelaars (eten, brandhout, water, geiten), 2 verkenners. `groepen(R)`, `verschuif(R, van, naar)`, `zetMeehelp(R, aan)`. `stelVoor(R)` vult bij het begin van elk seizoen het voorstel van de verzamelaars in.
- **Wie klaar is, helpt vanzelf mee** (`meehelp.js`): wie vrij en fris is, helpt een ander bouwwerk of haalt dunne palen en twijgen (halve last, tot er genoeg ligt). Wie moe is, rust bij het vuur, tot iets echt nodig is (`echtNodig`: een belofte zit krap, of het moet vast voor de storm): dan helpt iedereen en gaat dat werk voor. De speler regelt het rusten niet. Ze tellen als vrij, en een opdracht gaat voor. `doetVrij(R, w)` zegt wat het teken boven het hoofd toont.
- **Tempo** (`meehelp.js`, `TEMPO`): beloofde bouwwerken raken om beurten af, het laatste kort voor de avond. Is er tijd over, dan doen ze langer over elk stuk; zit het krap, dan werken ze op volle snelheid. In het eerste seizoen halen ze tijdens het plannen hoogstens de helft van het materiaal. Meten: tijd van het laatste bouwwerk per seizoen, met en zonder 90 seconden plannen.
- **Klimmen** (`wegen.js` `bereik`, `KLIM.klimmer`): is er geen gewone weg naar het doel van een tocht, dan klimmen de verkenners. Dat gaat traag en telt dubbel, dus keren ze vroeger terug. Enkel verkenners; een kampplaats moet altijd te voet te bereiken zijn.
- **Oude muren en oud water** (Thomas, 26 december: "Evt ook oude, functionele waterput of andere voorziening. Ruinemuren kunnen als windkering dienen"): een ruïnemuur geeft luwte (`elementen.js` `achterRuine`) tot tien keer haar hoogte, hoogstens 25 m, enkel aan de kant waar de wind vandaan komt en over minstens 3 m breedte. Een deur of een stuk lager dan een halve meter telt niet. Achter zo'n muur waait een slaapzeil niet om; het bord zegt "Uit de wind, achter een oude muur" en stelt die plek eerst voor. Een put of regenbak (`jaar.js` `waterBron`, `oudPeil`) wordt de waterplaats als hij dichter ligt dan de beek; de regenbak is leeg in de Droge tijd. Muren en water komen uit `RUINEMUREN(kant)` en `RUINEBRON(kant)` in `kern/js/eilanden/ruineplan.js`; zolang die er niet zijn, verandert er niets.
- **Buiten slapen** (`jaar.js` `WARM`, `NACHT`, `DAGWEG`, `R.buiten`): ligt het doel van een tocht verder dan ze in één seizoen heen en terug halen (ongeveer 190 m weg), dan lopen de verkenners door tot de avond en slapen ze waar ze zijn. Enkel na de Grastijd en de Oogsttijd, en nooit twee nachten na elkaar. Kiest de speler niets nieuws, dan komen ze naar huis. Hoe ver hij hen mag sturen, staat in `VERST` (150 m, op groot land 320 m); `tochtSchatting` geeft `nacht` mee zodat het scherm het vooraf zegt.
- **Hoog water** (`HOOG`, `beekDicht(R)`, `wegen.js` `steektOver`): na een harde bui vanaf de Zaaitijd wacht wie door de beek moet op de oever tot het water zakt. Uitzetten met `?hoogwater=0`.
- **Looproutes rekenen enkel zover als nodig** (`wegen.js` `veldNaar(net, x, z, klim, van)`): geef altijd de cel mee van wie vertrekt, anders wordt heel het eiland doorgerekend.
- **Eetbare planten** (`planten.js`): 27 soorten met hun oogsttijd, groeiplaats en ondergrond. De verkenners herkennen er hoogstens drie nieuwe per tocht. Een plant met een giftige dubbelganger wordt een vraag (`ritme.js` `plant`); fout kost buikpijn en één goodwill. Bij Eten zoeken staan hoogstens drie planten naast vis, mosselen, honing en kaas. Kruiden geven geen eten, wel één goodwill bij de vondst. `groeit(R)` geeft alle groeiplaatsen, `R.oogst[id]` de plek die ze kennen.
- **Te vaak doorwerken** (`jaar.js` `MOEGRENS`): moesten mensen die moe zijn twee seizoenen na elkaar veel meehelpen, dan klagen ze en zakt de goodwill met één.
- **Aanlegplaats** (`aanleg.js`): `vanOpZee(a)` geeft wat de speler ziet voor hij kiest, `aanlegFout(a)` waarom een aanlegplaats geen eerlijk eerste jaar geeft. Het eerste seizoen begint pas te lopen als het meeste volk in het kamp is (`opWeg`).
- **Keuring**: `node ronde/hulp/aanlegkeuring.mjs <plekken.json>` (ruw, alle grove eilanden) en `node ronde/hulp/keuring.mjs <eiland of -> [zaden]` (vlaktes, wegen en hele speeljaren per kampplaats).
- **Wat moet en wat mag** (`noodzaak.js`): `nodigNu(R)` geeft hoogstens vier punten met gevolg en een ander antwoord, `grootsteZorg(R)` één, `vrijeKeuze(R)` de rest.
- **Tocht** (`jaar.js`): `R.tochtPlan = { wijze: 'route', punten }` of `{ wijze: 'zone', x, z, r }`; `tochtSchatting(R, plan)` geeft hoeveel ze halen.
- **Kinderen** (`buit.js`): zoeken eerst wat er tekort is, brengen een mandje mee, de vindplaats telt daarna mee als tweede plek (`R.rijk`).
- **Wilde druiven** (`buit.js` `druif`; Thomas, 26 december: "Gebruiken als oogst vondst door de kinderen"): in de Droge tijd plukken de kinderen één keer druiven, in plaats van hun gewone vondst van eten. Ze gaan naar een rank die echt in het landschap staat, hoogstens 90 m van het kamp: over een struik of in een els (`DRUIVEN` in `kern/js/jaar1/land.js`), anders bij een groeiplaats van `planten.js`. De opbrengst is dezelfde als bij hun andere vondsten. Daarna kennen de volwassenen de plek ook. Staat er geen druif in de buurt, dan zoeken ze zoals altijd.
- **Voorstellen op maat van de plek** (`plekraad.js`): `plekRaad(R)`, met de reden.
- **Kleine vuren in de winter** (`vuren.js`): `winterVuren(R)` geeft plaats, gezin en of het brandt; kost geen extra hout.
- **Doel van de balans**: het noodzakelijke vraagt hoogstens 8 à 9 van de 12 mensen, in elk seizoen en op elke plek, voor wie redelijk speelt. Na storm of regen volgt er rust. Meten: zie de tabel hieronder.

| Nodig, van 12 mensen | Grastijd | Oogsttijd | Droge tijd | Zaaitijd | Wintertijd | Bloeitijd |
|---|---|---|---|---|---|---|
| Voor | 6 | 7-8 | 12 | 12-13 | 9-11 | 7-9 |
| Na | 6 | 5-6 | 6-8 | 7-9 | 3-5 | 2-4 |
| Ronde 2 | 6 | 6 | 5-8 | 6 | 3-5 | 1-4 |

## Ronde 2 (24 december)

- Eén slecht seizoen is in het volgende seizoen hersteld. Wie op eten te kort komt, ziet de bewoners 's avonds zelf meezoeken (`savonds`, kost goodwill). De omgevallen boom levert bij het begin van de Zaaitijd 13 balken, genoeg voor één hut.
- Geschrapt na het oordeel over de modellen: haard, hogere muur, diepere kuil (werd een trap), dak op het droogrek, stenen tegen muizen, rek boven het vuur, mest, molensteen. Het droogrek zit in het voorraadrek. `GESCHRAPT` in `jaar.js` zet oude bewaarde spellen om.
- Het zomerveld is minstens 75 m², met stroken gierst, kikkererwt en kalebas (`MIX` in `eten.js`, `d.wat` per deel).
- Bewaren: hout dat onderweg is of net van de stapel kwam, gaat mee (`opweg`, `voorraad`). Voordien verdween het en raakte een beloofd bouwwerk soms niet af.

## Een jaar kan mislukken (`welzijn.js`, 24 december)

- Beslissing van Thomas: "Meer kosten, het spel moet ook kunnen mislukken." Er sterft nooit iemand: wie het niet redt, vertrekt met een boot.
- **Stappen**: geen dak (vanaf de Droge tijd) of honger maakt mensen ziek; zieken werken niet. Blijft het duren, dan waarschuwt een gezin. Verandert er in het volgende seizoen niets, dan vertrekt dat gezin, hoogstens één per seizoen. Zijn er twee gezinnen weg, dan is het jaar mislukt.
- **Honger** treft iedereen: is het eten op bij het begin van de Bloeitijd en op het einde nog altijd, dan vertrekt iedereen.
- Eén goed seizoen (een dak en eten) maakt iedereen weer beter. Bijsturen kan tot in de Zaaitijd (dak) en de Bloeitijd (eten).
- Zelf eten zoeken kost de bewoners goodwill; zonder verzamelaars en met een kleine voorraad komt die niet terug.
- **Klein taakje**: wie vroeg klaar is, kan tijdens het seizoen nog eten of hout halen. Wie dan pas eten gaat zoeken, vindt half zoveel (`laat` in `zwaarte.js`), over de tijd die nog rest.
- Alle waarden die het spel zwaarder of lichter maken, staan samen in `zwaarte.js`.
- Na een mislukt jaar: helemaal opnieuw, of terug naar het begin van het seizoen waarin het fout begon te lopen.

## Naspelen op het echte scherm (`hulp/`)

- `hulp/scherm.mjs` opent `jaar1.html` met een eigen klok en geeft enkel wat zichtbaar en raakbaar is. `hulp/bot.mjs <type> <zaad> [breed hoog] [plek]` speelt als `ongeduldig`, `lezer`, `snuffelaar`, `kind`, `dwars` of `goed`, en schrijft per beurt een verslag met alles wat er te lezen was. Met `HERLAAD=1` bewaart en heropent de dwarsligger af en toe.
- `hulp/apen.mjs <plek> <van> <tot>` doet hetzelfde op de regels zelf, met willekeurige keuzes, en kijkt na elke heropening of er niets veranderd is.

## Gezinnen (js/gezin.js)
- Vier gezinnen van drie volwassenen. STAM zegt wie wie is, KINDVAN bij welk gezin elk kind hoort, GEZINSKLEUR de kleur in gordel, hoofddoek en schouderdoek (zelfde als de steen op de raad).
- Het groepje van twee kinderen gaat om beurten mee met iemand van het eigen gezin; het groepje van drie blijft dat van de speler. Vertrekt een gezin, dan gaan zijn kinderen mee en worden de groepjes opnieuw gemaakt (groepen).
- Wie dezelfde kant uit gaat, stapt samen (maten). Wie niets te doen heeft, wandelt mee met iemand die alleen gaat (wandel).
- gebeurt(): wie dichtbij staat kijkt op, één zwaait. Dat gebeurt als een bouwwerk af is, als de verkenners thuiskomen en als iemand geladen langs zijn gezin komt.
- klink(): zet een ogenblik klaar in R.samen.stem ({ soort, wie, w, duur }). Wie het spel tekent, maakt die lijst leeg (kern/js/jaar1/stemmen.js); zonder tekenaar stopt ze bij een dozijn.
- Al het toeval gaat via samen(R).r(), zodat de rest van het jaar niet verandert door een praatje.
- Gebruiken per seizoen en per moment van de dag: SEIZOEN en MOMENT bovenaan gezin.js. Nu leeg (alles gewoon); vul enkel in wat afwijkt, bijvoorbeeld SEIZOEN[4] = { ver: 15 } om de kinderen in de winter dicht bij het kamp te houden.

## De raad kan nee zeggen (`raadOordeel` in `jaar.js`, 24 december)

- Het kamp wordt nooit het dorp (Thomas, 26 december): de raad kiest tussen het dal en de heuvel. Een bewaard spel dat al in de raad zat, verliest enkel de keuze 'hier blijven'. Wie ze vroeger al maakte, houdt zijn einde.
- Eén gezin mag tegen zijn, twee niet: dan zegt de raad nee. De speler belooft iets of kiest een andere plek.
- Wie tegen is, gaat mee, maar niet graag: het gezin staat op van het vuur. Had het dat jaar al een slecht einde (`welzijn.leed`), dan vertrekt het met de boot. Dat staat er vóór de beslissing bij.
- Er blijven altijd minstens drie gezinnen over. Een jaar mislukt nooit door de raad.
- `node hulp/raadproef.mjs` rekent alle verdelingen van wensen na: er is altijd minstens één plek die mag (het dal, met twee beloftes).

## Wind, natte grond en hitte (`js/elementen.js`, 25 december)

Akkoord van Thomas: een slechte plek kost hoogstens twee mensen per seizoen. Het kost enkel mensen, nooit voorraad.

- **Wind**: een slaapzeil op een open plek waait elk seizoen om. Eén mens zet de zeilen recht (`last`, post 'nat' met `el: 'wind'`). Oplossen: een muurtje aan de windkant, of het zeil gratis ergens anders hangen (`verhang`).
- **Natte grond**: een zeil of hut waar regenwater langs loopt, kost één mens die water wegschept. Die graaft ook de geul, dus de geul kost niemand extra.
- **Hitte**: zonder schaduw werkt iedereen in de Droge tijd aan driekwart van het tempo. Een schaduwzeil of een kamp onder bomen (`schaduwrijk`) lost dat op.
- **Leren**: in de Grastijd kost het nog niets, dan vertelt een bewoner het. Bij het plaatsen staat "In de wind" of "Hier loopt regenwater" (`plekWoord`). Hoogstens één klacht per seizoen; de tweede keer zegt de klacht ook wat helpt.
- **Voor het beeld**: `waait(R)`, `staatNat(R)` en `koel(R, x, z)` geven de zeilen en plekken; `w.el` op een post zegt waarom iemand werkt.
- **Meten**: `node ronde/hulp/elementen.mjs schuin-A jaar blind,goed`. Mensen kwijt over een heel jaar, gemiddeld over 12 kampplaatsen: goede plek 0,6; enkel verhangen 2,0; leren uit klachten 3,3; niets oplossen 5,8.
- `WIND` en `GROEN` komen uit `land.js` van het eiland. Boomnummers nakijken na een wijziging in de begroeiing: `node ronde/hulp/bomen.mjs`.
- **Muurtjes** (Klaus, 25 december): hoogstens 8, en ook buiten de groene zone. Het spel zegt dan dat het muurtje geen wind tegenhoudt. Ze liggen nooit op elkaar; aansluiten mag. Wat op is, staat met de reden onder 'Al gekozen'.
- **Takkenril en takkenhoop** (Thomas, 26 december; `takken.js`, `RIL` in `kamp.js`): wat vrijkomt bij een bouwplek, een gekapte boom of de omgevallen boom, ligt eerst als losse takken op die plek (`R.extra` met `los: true`). Wie vrij is, draagt ze weg: naar de ril als de paaltjes er staan, anders naar de hoop buiten het kamp (`stapel-tak`, 15 tot 28 m van de boom). 's Avonds is alles weg. Later een ril leggen: dan gaat ook de hoop erop. Soort `ril` is een lijn zoals het muurtje, hoogstens 3, en vraagt één mens. Liggen er nog geen takken, dan rapen ze dood hout onder de dichtste bomen, dus de aanleg loopt nooit vast. De luwte reikt 6 m als de ril pas klaar is (0,6 m hoog) en 10 m als hij vol is (1,1 m), zo ver als bij een muurtje. Tegen de regen helpt enkel een muurtje. Bij de storm redt een ril één zeil, een muurtje twee. Op een winderige kampplaats staat de ril in de Grastijd bij 'Dit moet', tenzij een oude muur al beschut. Velden van jaar 2 werken vanzelf mee, want `plekVrij` kijkt naar elk plan. Kort verhaal: kamp op de heuvel, de wind blaast. Eén mens slaat paaltjes en legt takken. Twee zeilen komen erachter en blijven staan. In de zomer kappen ze bomen voor palen, de ril wordt borsthoog. Na de storm gaan de takken van de oude boom er ook op.

## Voordeel en nadeel per eiland (26 december)

- `eilandaard.js`: de tabel en de zinnen, zonder het land in te laden (voor het raster met eilanden). `aardVan(naam)` geeft `goed`, `slecht`, `voordeel`, `nadeel`.
- `aardplek.js`: de regels. Steen en leem liggen echt dichter of verder (`AFSTAND`, meter lopen), water scheelt één drager in de Oogsttijd en de Droge tijd. Vastgelegd bij het opslaan van het kamp (`R.aard`); een spel van vroeger houdt zijn eigen plaatsen.
- Stenen van de ruïne (`brengt1`, `brengEzel`, `steenplek`, `RUINESTEEN` in `jaar.js`): één keer 14 losse stenen (een halve muur), bij elke landingsplaats evenveel. Terwijl de verkenners weg zijn, rapen twee mensen ze aan de voet van de ruïne en laden ze op de ezel; na de kampkeuze stappen ze ermee naar het kamp en leggen ze daar op een hoop. `R.breng = { op, n, los }` houdt bij hoeveel er geraapt, geladen en afgeladen is, en is weg als alles er ligt; `brengAf` rondt af als het seizoen eindigt of de speler de tocht overslaat. `PUNT.landruine = { kant, puin, x, z }` zegt waar het puin ligt; zonder puin rapen ze op het strand. De muren blijven staan. `R.ruine = { A: 0..1 }` zegt welk deel van het puin weg is; het beeld leest dat. De hoop ligt nooit in de drinkplaats en liefst niet waar een slaapzeil kan staan.

## Klussen die uitdoven (`overname.js`, 26 december)

- Na twee seizoenen vraagt wie de klus doet of hij ze mag overnemen: eerst water, dan brandhout, hoogstens één per seizoen. Bij 'nog niet' vraagt hij het een seizoen later opnieuw.
- Overgenomen brandhout verdwijnt uit de lijsten van de speler. Het spel zet er zo weinig mensen op als nodig is, en dat blijft te zien bij de verzamelaars.
- Lopen er twee mensen of meer om water, dan klaagt de drager één keer. Kiest de speler voor een waterkuil, dan staat die het volgende seizoen bij 'Dit moet'.
