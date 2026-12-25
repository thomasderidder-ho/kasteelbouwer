# Eiland "Schuine lagen" (c1), plan
Opdracht Thomas 25-12 00:17 (Brussel): "Werk bij wijze van test schuine lagen uit". Eerst in beeld, daarna speelbaar.

## Voorbeeld uit de werkelijkheid
Noordwest-Malta en Gozo: kalk op blauwe klei, gekanteld naar het noordoosten. Rechte hoge westkust, lage ingesneden oostkust met verdronken dalen. Blokken van de kap glijden over de klei naar zee (rdum). Bron: era.org.mt/topic/maltese-landscapes-geomorphology. Algemene kennis: bronnen op de grens kalk/klei.

## Lagen (dikte van boven naar onder; helling ca. 3,2 graden naar het oosten)
1. Kap: kalk, 16 m, met banken van 1,5 tot 3 m en zachte tussenlagen (richels)
2. Klei: 14 m, zacht, helling 20 tot 28 graden, bronnen aan de bovenrand, afgegleden kalkblokken
3. Onderste kalk: 10 m, bank of lage zeeklif
4. Mergel tot onder zee
In het westen ligt de top op ca. 56 m; de onderkant van de kap bereikt zee ca. 700 m verder oostwaarts.
Alles volgt uit stratigrafische hoogte s = h - vlak(x,z): hardheid, kleur, bodem, planten, bronnen, bouwsteen.

## Aanlegplaatsen
A. Westen: kiezelstrand onder de klif, op de kleihelling, blokken, bronnen; weg omhoog door een bres in de kap.
B. Oosten: verdronken dal (smalle inham), langszij aan een lage kalkbank, luw, droger.
C. Zuiden: zandbaai in de klei met beekmonding, breed en open, goede grond.

## Werkwijze
Slijtage op 2 m met hardheid per laag, dan verfijnen naar 1 m met banken en richels. Kaart 1.092 x 672 m, minstens 15 m zee rondom. Toets: doorsneden naast hoogtekaart van Malta (terreintegels zoals in eilandreeks/echt.py), beelden blind naast foto's.
Eisen landing en kampplaats: zie eilanden-reeks.md in het geheugen.

## Leveren aan "Kruidlaag en struiklaag"
Per punt, zelfde raster als leef in leefwereld.js: laag (geheel getal 1 tot 4), vochtigheid 0 tot 1, bronafstand in m. Naam van het gesteente: kalkklei. Zij maken een regel per laag in eilandflora.js, vier nieuwe planten (kappertje, espartogras, zeevenkel, lamsoor) en bakken de plantenlijst zelf zodra het land gemeld is.

## Leveren aan "Kust, schip en landing" (hun commit a20f27b, tak 36nu5a, uitleg in kern/js/kust/aanleg.js)
In eilanden/<naam>/plek.js: aanleg: { A: { x, z, naar: [dx, dz], soort, vaart: [[x, z], ...], schip: [x, z], keien: [...] }, B, C }. x, z = waar de boeg het zand raakt, ongeveer 0,4 m water onder de achterkant van de sloep. vaart, schip en keien zijn niet verplicht.
Ook: "lijn" = waterlijn [x, z] om de 4 tot 6 m, 40 m naar elke kant, van links naar rechts gezien van zee naar land. DOMEIN ruim genoeg voor de drie stranden (mensen lopen er niet buiten). Geen planten op de droge strook en in de vaarweg.
C eerst als baai zonder werkende lagune (beekmonding zit nog vast aan de oude rivier). A en C eerst, dan maken zij B (langszij).

## Rotsen (van "Modellen jaar 1", tak 9t683w, e81aea8)
kern/js/rots.js met gesteenteOp(x, z); model/rotsvond.js voor vondsten in de rots (schelpen op kalk). Kalkklei heeft nog geen eigen vorm: geef daarom kalk terug op laag 1 en 3.

## Kern klaar voor grotere kaarten (van "Spel gelaagd", tak 4noli4, 52bb721)
kern/js/maat.js; plek.js: kaart { x0, z0, nx, nz } en domein [x van, z van, x tot, z tot] (land waar regels en looproutes mee rekenen). Losse landing zit erin. Zelf nog aanpassen: kern/hulp/eiland-land.mjs en land-bak.mjs (HALF = 210, N = 421). Commit melden zodra er ruw land is; zij spelen er dan jaren op uit. Eerste stap om 3 uur: 4noli4 in deze tak samenvoegen en de controle van het eigen eiland opnieuw draaien.

## Stand 25-12, 05:00 (Brussel)
- Spelen: `jaar1.html?eiland=schuin&aanleg=A` (west), `B` (oost), `C` (zuid). Elke aanlegplaats heeft eigen kampplaatsen en eigen planten.
- Begroeiing per laag in `kern/js/zaaien.js` (functie `draagt`) en `kern/js/leefwereld.js` (ondergrond `schuin`): open garrigue op de kalkplaat, bos in de kommen, gras en struiken op de klei. Verhoudingen zijn een schatting.
- Keuring per aanlegplaats: `node --import "data:text/javascript,globalThis.__aanleg='B'" ronde/hulp/keuring.mjs schuin 1`. Alle negen kampplaatsen gehaald, met zaad 1 en 2.
- Aankomst bekeken in de testbrowser op A, B en C. B komt nu gewoon op het strandje aan; langszij aanleggen volgt van "Kust, schip en landing".
- `kust/zee.js`: nat zand spiegelt de hemel enkel nog waar het vlak is (geen lichte vlekken op steile oevers).
- Niet gemeten op echte toestellen.

## Dorpsplaatsen (van "Dorp van nul af ontwerpen", 25-12; uitslag in /mnt/project-files/kasteel/dorp/schuin-dorpsplaatsen.json)
- Uitgesproken: gehuchten onder de kalkkap (-428, -6). Helling: (28, -110). Gewoon: (228, 134), (312, -82), (-224, 38). Klei steiler dan 1 op 6 telt als schuivend (keuze van Claude).
- Te voet bereikbaar binnen het speelgebied van jaar 1: west (A) (-428, -6) op 145 m en (-224, 38) op 304 m; oost (B) (312, -82) op 106 m en (228, 134) op 219 m; zuid (C) (28, -110) op 335 m. De andere plaatsen liggen telkens buiten het speelgebied van die aanlegplaats.

## Aanlegplaatsen (25-12, 06:00)
- West is nu een echt keienstrand: getekende rolkeien (`KIEZEL` in stof.js) en losse keien langs `lijn` (kust/rotsen.js), automatisch bij elke aanleg met soort `kiezel`. Namen en luwte per plaats staan in TEKSTEN.kust van eiland-groot.mjs. luwte is `goed beschut`, `matig beschut` of `open voor de wind`.
- Langszij aanleggen kan hier niet (rots in de kreek 2 tot 5 m hoog). Een later eiland heeft daarvoor een vlakke rotsrand nodig: 0,4 tot 0,8 m boven water, 8 m lang, minstens 1 m water ervoor.

## Kijkpagina (25-12, vraag van Thomas: "Kan ik het nieuwe eiland eens gewoon bekijken in een viewer")
Het eiland zonder spel: `kern/hulp/kijk/`. Bouwen: `node kern/hulp/kijk/planten.mjs <uit>` (oude bomen van alle negen kampplaatsen in één plantenlijst), dan `node kern/hulp/kijk/bouw.mjs <map met esbuild> <uit>`. De kern kreeg één instelling erbij: `window.__verste` (hoe ver je mag uitzoomen, standaard 460).

## Plekken om te ontdekken (25-12, vraag van Thomas)
- Regel per gesteente, vormen en begroeiing: `kern/js/eilanden/vondsten.js` (REGEL). Waar ze op dit eiland liggen: `VONDST` in `kern/hulp/eiland-groot.mjs`. Na een wijziging: stap `land`, dan planten A, B, C, dan `bij`, dan keuring.
- Meertjes (vorm vernieuwd op 25-12 na opmerking van Thomas: te rechthoekig, meertjes en trappen gelijk verdeeld). Voorbeeld: hoogtekaart van Grand Mesa, Colorado (harde kap op klei), en de beschrijving van de Quiraing. `rand` = gesloten lijn van de afschuiving, happen met scherpe hoeken ertussen (derde getal 1); `schol` = schuin gekantelde platen (naar = richting waarin ze gleden, in graden, 90 = zuiden); `kuil`, `puin` (helling waarlangs je naar beneden kan), `water` (zoekpunten, evt. met hoogste peil). Het peil rekent `peilen` zelf uit: 0,3 m onder de overloop. `klei` is enkel voor de aardlagen in `lagen.js`.
- Zeven meertjes: 645, 303, 230, 68, 37, 36 en 18 m2, peil tussen 3,8 en 26,2 m. Water zakt met het grondwater (MEERZAK); de kleinste vallen in de Droge tijd grotendeels droog.
- Kom: tweede en derde instorting (`bij`) naast de eerste. Blokken: vallen in enkele banen van ongelijke lengte in plaats van gelijk verspreid.
- Slechte bouwgrond: afschuiving x -350 tot -203, z 82 tot 262; kom x 78 tot 142, z -66 tot -8; telkens plus 10 m.
- Beschutte hoeken (vraag van de speelregels, 25-12): soort `richel`. "De afgebroken kalkrand" bij de den op de rots (oost), "De verzakte hoek" met blokken bij de oude olijf (oost). Controle: `node ronde/hulp/elementen.mjs schuin-b hoek`.
- Verwering van het hele eiland (`ruw` in `eiland-groot.mjs`): klifranden, kust en plateaus schuiven tot een meter of tien, steile kalk verspringt per blok. `VAST` houdt landingen, vaarweg, beek, kampplekken en bronnen op hun plaats. Werkt voor elk volgend eiland uit de reeks.
- Dorpsplaatsen herrekend door "Dorp van nul af ontwerpen" op 0430a9d (vervangt alle lijsten hierboven): (-428, -6) uitgesproken, (32, -106) op een helling, (228, 134), (312, -82) en (-316, -6). (-224, 38) en (36, 30) vervallen.
