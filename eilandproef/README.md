# Eilandproef

Proef bij het voorstel "Eilanden naar gesteente en grootte" (23 december 2026). Staat los van de kern en van wereld/.

- `js/eiland.js`: rekenmodel. Ondergrond, erosie, grondwater, bronnen, begroeiing, leefbaarheid in jaar 1, grondstoffen.
- `js/bouwmatrix.js`: kopie van `wereld/js/bouwmatrix.js` met vijf extra keuzes (kleisteen, tufblok, leiplaten, kleigewelf, steenplaten).
- `js/beeld.js`, `index.html`: blokdiagram en bediening. Vraagt een webserver, bv. `npx serve`.
- `reeks.mjs`: `node reeks.mjs graniet 672 1 30` toetst 30 eilanden per ouderdom.
- `metingen/`: uitkomsten van de reeksen en van de schaalproef (kern opgeblazen naar 672, 840 en 1260 m).
