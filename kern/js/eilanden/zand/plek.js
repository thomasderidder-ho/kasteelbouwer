/* Laag eiland: uitgerekend door kern/hulp/eiland-land.mjs uit js/eilanden/ontwerp.js. Niet met de hand aanpassen. */
export const PLEK = {
  naam: "Laag eiland",
  gesteente: "zand",
  steen: "klei",
  water: {
  steen: "klei", "km2": 120, "helling": 0.004, "nat": 1, "sneeuw": 0, "korrel": 0.4, "open": 0.45
 },
  rivier: [ [ -104, 0, 10, 0.7, 0.5 ], [ -76, -8, 9.7, 1.8, 0.35 ], [ -48, 8, 9.3, 2.8, 0.25 ], [ -22, 2, 8.4, 3.2, 0.22 ], [ -2, 22, 5, 3.6, 0.2 ], [ 18, 36, 3.8, 4, 0.2 ], [ 40, 46, 2.6, 4.2, 0.2 ], [ 56, 56, 1.6, 4.4, 0.2 ] ],
  kloof: null,
  voorde: { "x": 18, "z": 36, "r": 3.4
 },
  bos: null,
  grot: null,
  geiten: [ [ -2, 72 ], [ -1, 72 ] ],
  bronnen: [ [ -22, -92 ], [ -90, -84 ], [ 80, -84 ] ],
  bron1: [ [ 36, -22 ] ],
  plekken: [
  { "id": "eik", "soort": "eik",
  naam: "De oude eik", "x": -2, "z": 72
  },
  { "id": "den", "soort": "den",
  naam: "De oude parasolden", "x": 66, "z": 114
  },
  { "id": "kurk", "soort": "olijf",
  naam: "De oude olijf", "x": 34, "z": -44
  } ],
  vorm: { "eik": [ "eik1", 1.6, "eik2", 1 ], "den": [ "parasolden1", 1.4, "parasolden1", 0.85 ], "kurk": [ "olijf1", 2, "olijf2", 1.2 ]
 },
  bronplek: { "eik": {
  steen: [ -36, 78 ], "hout": [ 0, 98 ], "beek": [ 24, 46 ], "riet": [ 20, 44 ], "leem": [ 12, 40 ], "balk": [ 34, 102 ], "kastanjes": [ 56, 70 ], "wilgen": [ [ 16, 42 ], [ 6, 36 ], [ 2, 32 ] ]
  }, "den": {
  steen: [ 102, 106 ], "hout": [ 38, 114 ], "beek": [ 70, 70 ], "riet": [ 66, 68 ], "leem": [ 76, 70 ], "balk": [ 30, 86 ], "kastanjes": [ 16, 128 ], "wilgen": [ [ 62, 66 ], [ 58, 64 ], [ 54, 62 ] ]
  }, "kurk": {
  steen: [ 32, -68 ], "hout": [ 8, -50 ], "beek": [ 37.6, -22 ], "riet": [ -12, 2 ], "leem": [ -18, -2 ], "balk": [ 14, -12 ], "kastanjes": [ -18, -34 ], "wilgen": [ [ -8, 6 ], [ -6, 10 ] ]
  }
 },
  punten: { "dal": [ -34, 22 ], "rug": [ -64, 58 ], "ruine": [ 4, 124 ], "weide": [ 96, 118 ], "verder": [ -10, -42 ],
  grot: null
 },
  tekst: { "riet": { "zin": "Aan de beek groeit veel riet. Daar maken we daken van.", "waar": "aan de beek"
  },
  steen: { "waar": "onder de rotsen"
  }, "inham": { "waar": "aan de noordkant van de baai, onder de klif"
  }, "dal": { "waar": "in het westen, aan de beek"
  }, "rug": { "waar": "in het zuidwesten, hoog op de helling"
  }, "kastanjes": { "waar": "in het koele bos"
  }
 }
};
