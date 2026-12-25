/* De eilanden die Thomas op 25 december 2026 uit de reeks koos (naast Schuine lagen, dat in eiland-groot.mjs staat): namen, bomen en plekken om te ontdekken.
   Land, water, aanlegplaatsen en kampplaatsen komen uit eilandreeks/uitwerken/. Zelfde velden als in eiland-groot.mjs */
export const MEER_TEKSTEN = {
  dalen: { naam: 'Granieten dalen', gesteente: 'graniet', steen: 'graniet', wind: [-.8, -.6], kust: { A: { naam: 'De zandbaai aan de beek', luwte: 'open voor de wind' }, B: { naam: 'De kreek tussen de rotsen', luwte: 'goed beschut' }, C: { naam: 'Het keienstrand in het zuiden', luwte: 'matig beschut' } }, water: { steen: 'graniet', km2: .9, helling: .05, nat: 1, sneeuw: 0, korrel: 8 },
    bomen: { A: [['De eik aan de beek', 'eik', 'eik1', 1.6, 'eik2', 1], ['De oude kurkeik', 'kurkeik', 'kurkeik1', 1.75, 'kurkeik2', 1.05], ['De den op de kop', 'den', 'zeeden1', 1.35, 'zeeden1', .85]],
      B: [['De oude steeneik', 'steeneik', 'steeneik1', 1.8, 'steeneik1', 1.05], ['De oude kurkeik', 'kurkeik', 'kurkeik1', 1.75, 'kurkeik2', 1.05], ['De scheve den', 'den', 'zeeden1', 1.35, 'zeeden1', .85]],
      C: [['De oude kastanje', 'kastanje', 'kastanje1', 1.6, 'kastanje2', 1], ['De oude steeneik', 'steeneik', 'steeneik1', 1.8, 'steeneik1', 1.05], ['De den op de rug', 'den', 'zeeden1', 1.35, 'zeeden1', .85]] } },
  vulkaan: { naam: 'Kegelvulkaan', gesteente: 'lava', steen: 'lava', wind: [-.8, -.6], kust: { A: { naam: 'De baai in de oude krater', luwte: 'goed beschut' }, B: { naam: 'Het strandje naast de lava', luwte: 'matig beschut' }, C: { naam: 'De kiezelbaai in het westen', luwte: 'open voor de wind' } }, water: { steen: 'lava', km2: .5, helling: .09, nat: .9, sneeuw: 0, korrel: 6 },
    bomen: { A: [['De oude steeneik', 'steeneik', 'steeneik1', 1.8, 'steeneik1', 1.05], ['Het johannesbrood', 'steeneik', 'johannesbrood1', 2.2, 'steeneik2', 1], ['De den op de rug', 'den', 'zeeden1', 1.35, 'zeeden1', .85]],
      B: [['Het johannesbrood', 'steeneik', 'johannesbrood1', 2.2, 'steeneik2', 1], ['De oude steeneik', 'steeneik', 'steeneik1', 1.8, 'steeneik1', 1.05], ['De scheve den', 'den', 'zeeden1', 1.35, 'zeeden1', .85]],
      C: [['De den aan de baai', 'den', 'zeeden1', 1.35, 'zeeden1', .85], ['De oude steeneik', 'steeneik', 'steeneik1', 1.8, 'steeneik1', 1.05], ['De wilde olijf', 'olijf', 'olijf1', 1.6, 'olijf1', 1]] } } };
export const MEER_VONDST = {
  dalen: [
    { soort: 'ven', naam: 'Het ven in de kom', x: -84, z: -176, r: 23, breed: 14, hoek: .5, diep: 2.6, water: [[-84, -176]], doos: [-136, -228, -34, -126] },
    { soort: 'barst', naam: 'De barst', lijn: [[-38, 160], [-14, 192], [14, 226], [44, 268]], breed: 4.5, diep: 10 },
    { soort: 'koppen', naam: 'De wolzakken', x: -292, z: -10, r: 72, aantal: 8, groot: 3.6 },
    { soort: 'koppen', naam: 'De koppen boven de baai', x: -128, z: -245, r: 46, aantal: 4, groot: 2.7 },
    { soort: 'blokken', naam: 'Blokken onder de steile kust', x: 160, z: -235, r: 62, rand: [[96, -226], [140, -212], [185, -204], [236, -210]], naar: [-.1, -1], ver: 40, aantal: 80, groot: 3.8 }],
  vulkaan: [
    { soort: 'stuwmeer', naam: 'Het meer achter de lava', x: -90, z: 64, r: 30, breed: 34, hoek: .3, diep: .8, water: [[-82, 88]], doos: [-150, 6, -24, 156] },
    { soort: 'stroom', naam: 'De jonge lavastroom', lijn: [[238, 78], [275, 74], [315, 84], [352, 70], [384, 58], [412, 50]], breed: [13, 36] },
    { soort: 'stroom', naam: 'De lavadam', lijn: [[16, 26], [-14, 62], [-42, 92], [-60, 112], [-40, 158]], breed: [13, 22] },
    { soort: 'as', naam: 'De kale kegel', x: 12, z: -20, r: 140 }, { soort: 'krater', naam: 'De krater', x: 10, z: -36, r: 27 }, { soort: 'krater', naam: 'De slakkenkegel', x: 222, z: 76, r: 30 },
    { soort: 'kom', naam: 'De ingezakte lavatunnel', x: 350, z: 68, r: 10, diep: 4.5, trap: 2.4 },
    { soort: 'blokken', naam: 'Blokken onder de oude kraterwand', x: -180, z: -80, r: 80, rand: [[-218, -20], [-205, -70], [-180, -110], [-150, -140]], naar: [.85, .5], ver: 46, aantal: 75, groot: 3.4 }] };
