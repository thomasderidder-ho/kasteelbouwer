/* De eilanden die Thomas op 25 december 2026 uit de reeks koos (naast Schuine lagen, dat in eiland-groot.mjs staat): namen, bomen en plekken om te ontdekken.
   Land, water, aanlegplaatsen en kampplaatsen komen uit eilandreeks/uitwerken/. Zelfde velden als in eiland-groot.mjs */
export const MEER_TEKSTEN = {
  dalen: { naam: 'Granieten dalen', gesteente: 'graniet', steen: 'graniet', wind: [-.8, -.6], kust: { A: { naam: 'De zandbaai aan de beek', luwte: 'open voor de wind' }, B: { naam: 'De kreek tussen de rotsen', luwte: 'goed beschut' }, C: { naam: 'Het keienstrand in het zuiden', luwte: 'matig beschut' } }, water: { steen: 'graniet', km2: .9, helling: .05, nat: 1, sneeuw: 0, korrel: 8 },
    bomen: { A: [['De eik aan de beek', 'eik', 'eik1', 1.6, 'eik2', 1], ['De oude kurkeik', 'kurkeik', 'kurkeik1', 1.75, 'kurkeik2', 1.05], ['De den op de kop', 'den', 'zeeden1', 1.35, 'zeeden1', .85]],
      B: [['De oude steeneik', 'steeneik', 'steeneik1', 1.8, 'steeneik1', 1.05], ['De oude kurkeik', 'kurkeik', 'kurkeik1', 1.75, 'kurkeik2', 1.05], ['De scheve den', 'den', 'zeeden1', 1.35, 'zeeden1', .85]],
      C: [['De oude kastanje', 'kastanje', 'kastanje1', 1.6, 'kastanje2', 1], ['De oude steeneik', 'steeneik', 'steeneik1', 1.8, 'steeneik1', 1.05], ['De den op de rug', 'den', 'zeeden1', 1.35, 'zeeden1', .85]] } } };
export const MEER_VONDST = {
  dalen: [
    { soort: 'ven', naam: 'Het ven in de kom', x: -84, z: -176, r: 23, breed: 14, hoek: .5, diep: 2.6, water: [[-84, -176]], doos: [-136, -228, -34, -126] },
    { soort: 'barst', naam: 'De barst', lijn: [[-38, 160], [-14, 192], [14, 226], [44, 268]], breed: 4.5, diep: 10 },
    { soort: 'koppen', naam: 'De wolzakken', x: -292, z: -10, r: 72, aantal: 8, groot: 3.6 },
    { soort: 'koppen', naam: 'De koppen boven de baai', x: -128, z: -245, r: 46, aantal: 4, groot: 2.7 },
    { soort: 'blokken', naam: 'Blokken onder de steile kust', x: 160, z: -235, r: 62, rand: [[96, -226], [140, -212], [185, -204], [236, -210]], naar: [-.1, -1], ver: 40, aantal: 80, groot: 3.8 }] };
