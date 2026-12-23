// De aard van de drie kampplekken: wat er makkelijk en moeilijk is. Hoort bij de regels, niet bij het land: elk eiland gebruikt dezelfde drie namen.
// vis = hoeveel de zee opbrengt. wind = harde wind: zonder muurtje waaien er meer zeilen weg en brandt het vuur sneller. geul = zonder geul loopt er in de winter water in de hutten.
// bij de raad (0 slecht, 1 gaat, 2 goed): water, wind, grond, zee, droog. zeg = zo stelt een verkenner de plek voor.
export const AARD = {
  eik: { vis: .7, wind: 0, geul: 1, arm: 0, raad: { water: 1, wind: 1, grond: 2, zee: 0, droog: 0 }, vond: 'Een grote oude boom in een dal! Hier is water, een bos en goede grond.', goed: 'Water, bos en goede grond zijn dichtbij. We staan er uit de wind.', slecht: 'De zee is ver, dus we vangen er weinig vis. In de winter is het er nat.' },
  den: { vis: 1, wind: 0, geul: 1, arm: 1, raad: { water: 1, wind: 0, grond: 0, zee: 2, droog: 1 }, vond: 'Een oude den dicht bij het strand! Daar kunnen we goed vissen.', goed: 'Het strand is dichtbij, en er is veel plaats.', slecht: 'De grond is zand, dus er groeit weinig.' },
  kurk: { vis: 1.3, wind: 1, geul: 0, arm: 0, raad: { water: 0, wind: 0, grond: 1, zee: 2, droog: 2 }, vond: 'Een oude boom hoog boven de zee! Er zit hier veel vis.', goed: 'Er is veel vis en er liggen stenen. De grond blijft droog in de winter.', slecht: 'Het waait er hard, en de balken komen van ver.' },
};
export const aard = R => AARD[R.boom] || AARD.eik;
