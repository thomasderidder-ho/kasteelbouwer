# Een eiland uit de reeks uitwerken tot een speelbaar eiland

Werkwijze voor de zeven eilanden die Thomas op 25-12-2026 koos naast Schuine lagen. Voorbeeld en achtergrond: `../SCHUIN.md`.

| id | naam in het spel | eiland | gesteente |
|---|---|---|---|
| g2 | dalen | Granieten dalen | graniet |
| b1 | vulkaan | Kegelvulkaan | lava |
| z1 | ruggen | Zandsteenruggen | zand (steen zandsteen) |
| l1 | leirug | Leistenen rug | lei |
| k2 | kommen | Kalk met kommen | kalk |
| d1 | duinen | Laag eiland met duinen | zand (steen klei) |
| v2 | krater | Halve krater | tuf |

1. `ontwerp.py`: keuzes per eiland (stranden, beek, banken, duinen, krater, kloof).
2. `python3 land.py <id> <werkmap>`: hoogtekaart op 1 m. `python3 plek.py <id> <werkmap>`: drie aanlegplaatsen, negen kampplaatsen, bronnen. `python3 zicht.py <werkmap>`: bovenaanzicht.
3. Namen, bomen en plekken om te ontdekken: `kern/hulp/eiland-reeks.mjs`. Welke plek bij welk gesteente past: `REGEL` in `kern/js/eilanden/vondsten.js`.
4. `node kern/hulp/eiland-groot.mjs <naam> <werkmap>`, daarna `plant-bak.mjs` per aanlegplaats en `eiland-groot.mjs <naam> bij`.
5. Keuren per aanlegplaats: `ronde/hulp/keuring.mjs <naam> 1`. Alle zeven gehaald op A, B en C met zaad 1.
6. Kijkpagina: `kern/hulp/kijk/` (`eilanden.js` = lijst en standpunten, dan `planten.mjs` per eiland, dan `bouw.mjs`).

Let op: de zeebodem aan de kaartrand blijft rond -12 m, anders zie je een rechte lichte rand. Op klei liggen geen grote rotsen aan het strand, enkel platte kalkknollen. De spelen op echte toestellen zijn nog niet gemeten.
