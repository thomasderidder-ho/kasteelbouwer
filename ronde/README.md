# Het eerste jaar in grijs

Speelbare proef van het eerste jaar, van de landing tot de raad. Alles is bewust een grijze maquette: plezier en tempo worden hier getoetst, niet het beeld. Rood is altijd een plan dat nog niet gebouwd is.

- `js/jaar.js`: regels van het jaar (seizoenen, handen, eten, water, storm, raad). Zonder beeld of scherm, dus te draaien in node.
- `js/kamp.js`: wat je kan bouwen en uit welke delen het bestaat. `js/vinden.js` en `js/vondsten.js`: wat verkenners en spelers ontdekken.
- `js/woorden.js`: wat bewoners zeggen (zorg, verslag, waarschuwing, tips).
- `js/tijd.js`: meet de speeltijd per stap en bewaart die.
- `js/beeld.js`, `js/scherm.js`, `js/geluid.js`: maquette, knoppen, klank. `js/land.js`, `js/wegen.js`: terrein en looproutes.

## Bewaren en meten

Het spel bewaart elke 5 seconden in de browser en elke 20 seconden in de databank van het artifact: `tijd/<id>` (seconden per stap, stiltes, onderbrekingen, notities) en `spel/<id>` (de stand, om verder te spelen). Enkel tijd waarop de pagina in beeld is, telt mee.

## Draaien

Lokale server op deze map, dan `/` openen. Met `?nieuw` begin je zonder bewaard spel, met `?zaad=3` ligt het toeval vast, met `?test` staat de klok stil en wordt niets bewaard of gemeten.

`node proef.mjs <zaad> <eik|den|kurk>` laat drie soorten automatische spelers het jaar uitspelen.
