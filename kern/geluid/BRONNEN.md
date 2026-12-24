# Opnames en licenties

Allemaal van Wikimedia Commons, licentie nagekeken op 23-12-2026. Links en makers staan in `../js/geluidbron.js`; de luisterpagina toont ze onderaan.

- Publiek domein of CC0: cicaden, geiten, meeuw, donder (Mysid). Vrij te gebruiken.
- CC BY: golven (Luftrum), kampvuur (Glaneur de sons), merel (Tak). Vrij te gebruiken met vermelding van de maker, dus toon de lijst ergens in het spel. Wij hebben ze geknipt, gefilterd en op één luidheid gebracht.
- Bewust niet gebruikt: opnames met CC BY-SA (nachtegaal, dwergooruil). Die licentie kan eisen stellen aan het geheel waar ze in zitten. De dwergooruil wordt daarom nagebootst; zijn roep is bijna een zuivere fluittoon.

## Magnific (map `var/`, 23-12-2026)
Wind, regen, donder dichtbij, golf, beek, boom, zeil, ezel en al het werk (bijl, klieven, paal, spade ...) zijn gemaakt met Magnific (ElevenLabs Sound Effects), telkens in 2 of 3 varianten; de drie muziekstukken met Google Lyria 3 Pro via Magnific. Voorwaarden: https://www.magnific.com/legal/ai-products (betalend abonnement: gebruik voor elk wettig doel, dus ook in een spel; geen exclusiviteit; muziek niet doorverkopen als muziekbibliotheek).

De gekozen variant staat in `KEUZE` in `../js/geluid.js`. Opnieuw maken: `python3 hulp/geluid-varianten.py MAP_MET_ORIGINELEN` (schrijft `js/geluidkeuze.js`). Zodra er gekozen is, mogen de andere bestanden in `var/` weg.

Zelf berekend, zonder opname: krekels, dwergooruil, bellen, kiel op kiezel. Muziek: `js/muziek.js` uit de vorige build (D hijaz en verwanten, ney en snaar).

Opnames van Wikimedia opnieuw knippen: `python3 hulp/geluid-bak.py MAP_MET_OPNAMES`.

## Stemmen (geluid/stemmen)
532 korte fragmenten, 17 vaste stemmen, gemaakt op 24-12-2026 met Magnific: volwassenen en neuriën met ElevenLabs v4 (Italiaanse stemmen uit de catalogus), kinderen met Seed Audio 1.5. Geen opname of nabootsing van een bestaande persoon.
De zinnen zijn in het Corsicaans geschreven door Claude; de spelling is nagekeken met de Corsicaanse woordenlijst van Tesseract (pakket tesseract-ocr-cos), niet door een Corsicaan. Enkele weerspreuken komen uit R. en J. Colonna d'Istria, Pruverbii di Corsica, via ParemioRom (Universitat de Barcelona).
De scripts en de losse fragmenten staan in de projectmap kasteel/stemmen.
