# Spelronde in grijs

Losse proef van de spelronde: plannen, één seizoen uitvoeren terwijl je rondkijkt, avond, opnieuw plannen. Zes seizoenen vormen een jaar. Staat los van `spel/` en `wereld/` en gebruikt er niets van.

| Bestand | Inhoud |
|---|---|
| `js/land.js` | het land: `hoogte`, `helling`, `inZee`, `inBeek`, `binnen`, `BRONNEN`, `PLANTEN`, vaste plekken. **Hier komt later het echte eiland.** |
| `js/wegen.js` | goedkoopste weg, slijtage, paden |
| `js/plannen.js` | soorten plannen, plekregels, losse delen in bouwvolgorde |
| `js/vondsten.js` | de details: seizoen, moment, plek, tekst, gevolg |
| `js/ronde.js` | de regels en het verloop, zonder beeld |
| `js/beeld.js` | de grijze maquette. **Hier komt later de sfeer.** |
| `js/scherm.js`, `js/geluid.js` | knoppen, gebaren, geluid |

Proberen: `node ronde/serve.mjs 8160` en dan http://localhost:8160. Doorrekenen zonder beeld: `node ronde/proef.mjs 1 1` (jaren, aantal spellen).
Three.js komt van een CDN. `?zaad=3` kiest een vast spel, `?nieuw` slaat het bewaarde spel over, `?licht` tekent lichter.
