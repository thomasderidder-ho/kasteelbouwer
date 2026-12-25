# Beoordelaar: kijkt naar het spel zoals Thomas dat doet

Drie lagen, van goedkoop naar duur:
1. **Metingen** (`meters.js`, `flikker.py`): sprongen, achteruit lopen, tegelijk van houding wisselen, lang bezig zonder gevolg, te nette kring, voorwerpen boven de grond, bordjes over elkaar, trillen. Ongeveer een minuut. Ze wijzen plekken aan, ze oordelen niet.
2. **Rondgang** (`rondgang.mjs`): speelt altijd dezelfde weg en maakt ongeveer 40 filmbladen met één vraag per blad. Vier delen naast elkaar, 6 tot 15 minuten rekentijd per deel.
3. **Verse beoordelaar**: een Claude die de chat, het geheugen en de code niet kent, bekijkt de bladen met `KIJKWIJZER.md` en `BLADEN.md`. Ongeveer 6 minuten, hoogstens 30 punten.

## Draaien
    npm: three@0.186 in een map, en DRIE=/pad/naar/node_modules/three
    ./start.sh /pad/naar/spel 8301 && node rondgang.mjs aankomst /tmp/rg 8301
    (zo ook plek, werk en licht, elk met een eigen server op 8302, 8303, 8304; hoogstens 4 samen)
Vrij spelen kan ook: zie `BEDIENING.md`.

## Opdracht voor de beoordelaar
Lees KIJKWIJZER.md en BLADEN.md, bekijk alle bladen in de map, lees geen projectgeheugen, chat, code, INDELING.md of TOETS.md, geef het verslag. Neem telkens een nieuwe, want wie de opmerkingen kent, kijkt niet meer fris.

## Een nieuwe opmerking van Thomas verwerken
Vond de review ze niet? Dan ontbreekt er meestal een blad: voeg de plaats, het ogenblik of de vergelijking toe aan `rondgang.mjs`. Een extra regel in de kijkwijzer hielp in de toets veel minder.

## Voor je bevindingen doorgeeft
Kijk de zwaarste zelf na in de beelden, en vraag je bij elk af of de opname het veroorzaakt. Twee van de dertig punten vervielen zo. Zwarte grond of grond die laat omspringt kan ook van de trage tekenaar zonder grafische kaart komen: laat dat op een echt toestel nakijken.

Sla in de opname nooit meer over dan het grote beeld (de hoofdscène). Het spel tekent grond, water en rimpels met dezelfde opdracht. Met dat herstel duurt de rondgang langer: ongeveer 25 minuten voor werk en licht, de aankomst nog langer.
