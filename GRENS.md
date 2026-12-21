# Grens tussen spoor 1 (wereld en sfeer) en spoor 2 (speldynamiek)

Spoor 2 (thread "Kasteelbouwer volledig bouwen") bezit: `src/core.js` (regels), `src/levels.js`, oplosser (`tools/solve.py`, `export.mjs`, `check.mjs`), het spel (gebaren, doelen, profielen, hints, UI, geluid van het spel).
Spoor 1 (thread "Wereld en sfeer bouwen") bezit: de wereld rond de bouwplaats en alles wat je ziet (terrein, dorpen, natuur, licht, nevel, detailniveaus).

## Gedeelde afspraken (niet eenzijdig wijzigen)
- Raster: hexagonaal, punt boven, oneven rijen een halve cel naar rechts ('odd-r'). Cel (x, y); index i = y*W + x.
- Celcentrum in meter: x = (x + 0.5*(y&1)) * 3, z = y * √3/2 * 3. Buurafstand 3 m.
- Hoogte: terrasniveau `lev` (geheel getal), 1 niveau = 1,2 m. Grond = 0,6 + lev*1,2 m. 1 niveau verschil = beloopbaar, 2 of meer = klif.
- Een muurlaag in het spel = 1 'steen'. Weergavehoogte per laag: 1,0 m (voorstel; spoor 1 mag dit verfijnen zolang het per laag gelijk blijft).
- Bouwplaats = een rechthoek van cellen met kaart, `elev`, `zone` en markeringen (V binnenplein, H huis, p dorpeling, E rovers, W uitkijkpunt, X vaandel/molensteen, L verlicht). Formaat: zie `src/levels.js` en `parseLevel` in `src/core.js`.

## Wat het spel van de wereldweergave vraagt (interface `SiteView`)
- `showSite(lv, state)`: toon de bouwplaats (en de wereld eromheen) met de huidige bouw.
- `update(state, cells)`: hertekent alleen de gewijzigde cellen (na elk gebaar; moet < 30 ms blijven).
- `pick(clientX, clientY) → cel-index of -1`, en `cellToScreen(i) → {x, y}`.
- `preview(cells, op)`: spookbeeld van een veeg vóór loslaten.
- `walkers(paths, soort)`: dorpelingen of rovers langs paden laten lopen (testanimatie), `highlight(cells, soort)`.
- `focus(i, afstand)`: camera rustig naar een plek.
- Callbacks: geen; het spel stuurt.

Spoor 2 levert een eenvoudige eigen `SiteView` (voxel, zonder dorpen) zodat het spel nu speelbaar is. Spoor 1 kan die later vervangen door de echte wereld zolang de interface blijft.

## Overdracht van wat spoor 2 al maakte voor de wereld
`/mnt/project-files/kasteel/wereldproef/`: `worldgen.js` (vallei, rivier, 16 generaties: huizen met geschiedenis, terrassen, paden, pleinen, bomen, ruïnes, buurregel), `voxelize.js` (brokken op 24/12/6/3/2 blokjes per cel, terrasmuren, huizen R3-R6 vereenvoudigd, bomen), `world3d.js` (brokken met detailniveaus en dither-overgang, hemel, stofnevel, zon volgens tijd), `wereld.html` + `wereld.js` (zwerven, zoomen). Werkt, maar ruw: bij ver uitzoomen kiest hij nog te fijn detail (5 miljoen driehoeken), huizen zijn eenvoudige dozen. Vrij te gebruiken of te vervangen.
