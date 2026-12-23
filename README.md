# Kasteelbouwer

Een traag settler-spel op een eiland, voor Klaus en Oliver. Deze repository is de enige bron van de code.

## Indeling

| Map | Inhoud | Eigenaar |
|---|---|---|
| `wereld/js/` | de wereld en alles wat je ziet (terrein, weer, licht, figuren, geluid) | thread "Wereld en sfeer bouwen" |
| `spel/eco/` | de simulatie: pure data, draait ook zonder browser | thread "Settler-game ontwerpen en balanceren" |
| `spel/settler/` | het spelscherm bovenop wereld en simulatie | thread "Settler-game ontwerpen en balanceren" |
| `spel/src/`, `spel/tools/` | de oude bouwpuzzel (niet meer actief) | niemand |
| `wereld/BRONNEN.md` | de afspraken tussen wereld en spel (API) | wereldthread |
| `verhalen/` | levensverhalen als ideeënbron | |

Zware media (png, mp3, mp4) staan niet hier maar in de gedeelde projectmap `/mnt/project-files/kasteel/`.

## Bouwen en proberen

```
node spel/settler/build.mjs      # maakt spel/settler/dist/ (wereld + simulatie + scherm)
node spel/eco/run.mjs 1 10 1     # balansproef met automatische spelers
```

`dist/` wordt niet bewaard in de repository. Three.js komt in de pagina van een CDN (zie de importmap in `index.html`).

## Werkafspraken

1. **Hier werken, niet in de projectmap.** Clone de repository, werk erin, commit en push. De projectmap is alleen nog voor media en voor wat je aan Thomas aflevert.
2. **Eigen tak per thread:** `wereld` en `spel`. Kleine, losse commits met in de boodschap wat er verandert en waarom.
3. **Eerst ophalen, dan pushen:** `git pull --rebase origin main` voor je begint en voor je pusht. Samenvoegen naar `main` als het werkt (bouwt, laadt zonder fouten).
4. **Blijf in je eigen map.** Heb je iets nodig in de map van de ander, vraag het aan die thread in plaats van het zelf te wijzigen. Wijzigingen aan de API tussen wereld en spel staan in `wereld/BRONNEN.md`.
5. **Geen vaste paden** (`/mnt/...`, `/home/...`) in code die meegebouwd wordt: altijd relatief.
6. **Nooit de geschiedenis herschrijven** op `main` (geen force push).

## Dummy's voor taken en bewoners (23 dec)
`kern/taken.html` + `kern/taken.css` + `kern/js/taken/`: vier manieren om werk te verdelen, op het echte kamp. `model.js` = mensen, taken, voorraad en vooruitblik zonder scherm (voorbeeldgetallen); `wereld.js` = de bewoners volgen het plan; `kaarten.js`, `borden.js`, `mensen.js`, `gesprek.js` = de vier dummy's; `hoofd.js` wisselt ertussen. Taakbeelden en gezichten in `kern/beeld/taken/` zijn schermafdrukken uit het kamp. In `kern/js/kamp/speel.js` is enkel `dagen` toegevoegd aan `window.SP`.

`kern/werk.html` (ronde 2) wisselt tussen `werk-kamp.html` en `werk-dorp.html`. `kern/js/werk/bord.js` = het werkbord als los blok: bordjes in de wereld, kaart per werk, werklijst; het contract staat bovenaan het bestand en de stijl in het tweede deel van `kern/werk.css`. `kamp.js` en `dorp.js` zijn voorbeelden van een aansluiting, met voorbeeldgetallen. Ronde 3 voegt toe: dringend werk (hoogstens drie), één vlag "Eerst dit" en vrij bouwen. `bouwsels.js` = wat je vrij mag zetten, hoe het getekend wordt en waar het mag (`maakKeur`); `plaatsen.js` = de groene of rode voorvertoning die je over het land schuift. De drie zijn los van het voorbeeldplan te gebruiken.
