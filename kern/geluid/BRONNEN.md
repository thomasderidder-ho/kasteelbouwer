# Opnames en licenties

Allemaal van Wikimedia Commons, licentie nagekeken op 23-12-2026. Links en makers staan in `../js/geluidbron.js`; de luisterpagina toont ze onderaan.

- Publiek domein of CC0: cicaden, geiten, meeuw, donder (Mysid). Vrij te gebruiken.
- CC BY: golven (Luftrum), kampvuur (Glaneur de sons), merel (Tak). Vrij te gebruiken met vermelding van de maker, dus toon de lijst ergens in het spel. Wij hebben ze geknipt, gefilterd en op één luidheid gebracht.
- Bewust niet gebruikt: opnames met CC BY-SA (nachtegaal, dwergooruil). Die licentie kan eisen stellen aan het geheel waar ze in zitten. De dwergooruil wordt daarom nagebootst; zijn roep is bijna een zuivere fluittoon.

Zelf berekend, zonder opname: wind, regen, beek, krekels, dwergooruil, bellen, bijl, spade, riemen en ander werk, brekend hout en de klap van donder dichtbij. Muziek: `js/muziek.js` uit de vorige build (D hijaz en verwanten, ney en snaar).

Opnieuw knippen: `python3 hulp/geluid-bak.py MAP_MET_OPNAMES`.

## Nog binnen te halen
De server van Wikimedia weigerde op 23-12-2026 na enkele bestanden verdere downloads (te veel verzoeken). Deze zijn vrij en maken het beter; `geluid.js` gebruikt `hout`, `ezel` en `donderdicht` vanzelf zodra ze in `geluiddata.js` staan:
- donderdicht: Rhumphries - rbh-thunder-storm.ogg (CC BY 3.0)
- hout: Bones breaking wood fire ice crackling.ogg (publiek domein)
- ezel: 157763 felix-blume a-donkey-is-braying-in-his-enclosure-in-south-of-france.wav (CC0)
