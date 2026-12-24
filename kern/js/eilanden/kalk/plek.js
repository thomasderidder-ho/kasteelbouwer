/* Kalkeiland: uitgerekend door kern/hulp/eiland-land.mjs uit js/eilanden/ontwerp.js. Niet met de hand aanpassen. */
export const PLEK = {
  naam: "Kalkeiland",
  gesteente: "kalk",
  steen: "kalkklei",
  water: {
  steen: "kalk", "km2": 22, "helling": 0.02, "nat": 0.85, "sneeuw": 0, "korrel": 8
 },
  rivier: [ [ -36, -40, 21.5, 1, 1.5 ], [ -31, -27, 16.9, 1, 1.1 ], [ -26, -14, 12.2, 1, 0.7 ], [ -8, 8, 6.5, 1.2, 0.5 ], [ 4, 30, 4.6, 1.5, 0.4 ], [ 24, 46, 3.3, 1.8, 0.3 ], [ 46, 55, 2.1, 2.6, 0.24 ] ],
  kloof: null,
  voorde: { "x": 24, "z": 46, "r": 3.4
 },
  bos: [ -24, 112 ],
  grot: null,
  geiten: [ [ 10, 76 ], [ 11, 76 ] ],
  bronnen: [ [ -106, -104 ], [ -60, -102 ], [ -10, -88 ] ],
  bron1: [ [ 66, 128 ], [ 66, -40 ] ],
  plekken: [
  { "id": "eik", "soort": "steeneik",
  naam: "De oude steeneik", "x": 10, "z": 76
  },
  { "id": "den", "soort": "den",
  naam: "De oude den", "x": 46, "z": 136
  },
  { "id": "kurk", "soort": "olijf",
  naam: "De oude olijf", "x": 46, "z": -52
  } ],
  vorm: { "eik": [ "steeneik1", 1.8, "steeneik1", 1.05 ], "den": [ "zeeden1", 1.35, "zeeden1", 0.85 ], "kurk": [ "olijf1", 2, "olijf2", 1.2 ]
 },
  bronplek: { "eik": {
  steen: [ -22, 44 ], "hout": [ -16.1, 81.7 ], "beek": [ 30, 54 ], "riet": [ 26, 52 ], "leem": [ 20, 48 ], "balk": [ -23.1, 63.4 ], "kastanjes": [ -14.3, 111.6 ], "wilgen": [ [ 16, 46 ], [ 12, 42 ], [ 36, 56 ] ]
  }, "den": {
  steen: [ 14, 144 ], "hout": [ 21.5, 119.7 ], "beek": [ 67.6, 128 ], "riet": [ 70, 70 ], "leem": [ 62, 66 ], "balk": [ 10.7, 112 ], "kastanjes": [ -9.7, 125.2 ], "wilgen": [ [ 66, 68 ], [ 58, 64 ] ]
  }, "kurk": {
  steen: [ 34, -30 ], "hout": [ 12.5, -54.1 ], "beek": [ 67.6, -40 ], "riet": [ -34, -42 ], "leem": [ -4, 8 ], "balk": [ 9.5, -37.1 ], "kastanjes": [ 0, -24 ], "wilgen": [ [ -8, 2 ], [ -2, 12 ] ]
  }
 },
  punten: { "dal": [ -16, -24 ], "rug": [ -30, 124 ], "ruine": [ -76, 84 ], "weide": [ 96, 118 ], "verder": [ 60, -32 ],
  grot: null
 },
  tekst: { "riet": { "zin": "Aan de beek groeit veel riet. Daar maken we daken van.", "waar": "aan de beek"
  },
  steen: { "waar": "onder de rotsen"
  }, "inham": { "waar": "aan de noordkant van de baai, onder de klif"
  }, "dal": { "waar": "in het noorden, aan de beek"
  }, "rug": { "waar": "in het zuiden, hoog op de helling"
  }, "kastanjes": { "waar": "in het koele bos"
  }
 },
  zonder: [ "kurk kastanjes" ]
};
