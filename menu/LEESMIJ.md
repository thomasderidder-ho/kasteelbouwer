# Menu en wachtscherm bij het kampvuur
Proefpagina (index.html). Het beeld is een lus van 15 seconden, opgenomen in het spel zelf in de hoogste stand (kamp "eik"), in twee kaders: liggend en staand.
- `gereedschap/scene.mjs`: wie waar zit, licht, kader en gesprek. `zet.js` zet dat in de draaiende pagina, `open.mjs` opent het spel met enkele grenzen verlegd (camera, licht, detail).
- Opnieuw opnemen, in een werkmap met deze bestanden en three@0.186: `node neem.mjs LIG` en `node neem.mjs STA` (tegelijk, samen ongeveer anderhalf uur), dan `python3 lusplek.py LIG` voor de naad, het gevonden paar in LUS van `film.py` (lengte = veelvoud van 6), en `python3 film.py LIG liggend 28` en `python3 film.py STA staand 28`.
- In het spel: het laadscherm in jaar1.html (#laden) en het keuzescherm (ronde/js/wie.js, "#voor.wie" in ronde/stijl.css). De film speelt door terwijl het laden de pagina vasthoudt.
