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

## Echte opnames, ronde 3 (varianten d, e en f in `var/`, 23-12-2026)
Alles met ruis (regen, wind, zee, golven, beek) komt nu van freesound-opnames, opgehaald uit vier open programma's die ze met maker en licentie vermelden: Blankie (codybrom/blankie, `sounds.json`), ambientsounds (Muges, `readme.md`), ambie (jenius-apps, `Data.json`) en noixer (abetusk, `README.md`). De licentie is daar nagekeken, niet op freesound zelf (niet bereikbaar vanuit de werkomgeving). Makers en links: `../js/geluidbron.js`. Enkel CC0 en CC BY; bij CC BY de maker vermelden in het spel.
Opnieuw knippen: `python3 hulp/geluid-opnames.py MAP_MET_ORIGINELEN`. Muziekproeven d en e: Google Lyria 3 Pro, f: ElevenLabs Music v2, alle drie via Magnific.
De oude luisterpagina met de vier sferen is `../geluid-sferen.html`; die gebruikt nog de keuzes van ronde 2.

Spade, riet, twijgen, stenen, vallende boom en bel (d, e, f): rechtstreeks van freesound (de luisterversie in mp3), licentie per opname daar nagekeken op 23-12-2026. De zoekpagina van freesound is niet bedoeld voor automatische bezoekers (robots.txt); zoek daar dus zelf en haal enkel losse opnames op, traag.

Balans: `python3 hulp/geluid-sterkte.py` meet hoe luid elk bestand is en schrijft `../js/geluidsterkte.js`; draai dat na elke nieuwe opname. Hoe luid iets in het spel hoort te zijn, staat in `PEIL` in `../js/geluid.js`. Proef met eigen camera: `../geluid-proef.html`.

Volumes, dagverloop per seizoen en grenzen per toestel: alles staat in `../js/geluidregel.js`. Vogels en kikker (d, e) toegevoegd op 24-12-2026; de licentie is telkens nagekeken op de pagina van de opname op freesound.org.

## Muziek per sfeer (map `muz/`, 24-12-2026)
Vertrekt van de gekozen muziekproef f (ElevenLabs Music v2 via Magnific), geknipt in negen frases `z1` tot `z9`. De losse tonen (oud, ney, cetera, pifana, gamba, stem, qanun, trom, onrust) zijn gemaakt met ElevenLabs Sound Effects via Magnific en op meting gestemd op Es. Opnieuw knippen: `python3 hulp/muziek-bak.py MAP_MET_ORIGINELEN`. Welk instrument wanneer, hoe vaak en hoe luid: `../js/muziekregel.js`. Luisteren: `../muziek-proef.html`.

## Het dorp (24-12-2026)
Opgehaald van freesound.org (de luisterversie in mp3), licentie nagekeken op de pagina van elke opname: smidse, hamer en beitel, spade in aarde, kerkklok, deur, water gieten, schurende steen, fontein, en een dorpsochtend met honden en hanen. Makers en links in `../js/geluidbron.js`. De klap van nat linnen op steen (was-a, was-b) is gemaakt met Magnific, want een bruikbare opname vond ik niet. Geroezemoes: `python3 ../dorp/hulp/gemurmel-bak.py MAP_MET_STEMPAKKEN`.
