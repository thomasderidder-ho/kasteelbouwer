/* Laag eiland: uitgerekend door kern/hulp/eiland-land.mjs uit js/eilanden/ontwerp.js. Niet met de hand aanpassen. */
export const PLEK = {
  naam: "Laag eiland",
  gesteente: "zand",
  steen: "klei",
  water: {
  steen: "klei", "km2": 120, "helling": 0.004, "nat": 1, "sneeuw": 0, "korrel": 0.4, "open": 0.45
 }, "baai": { "van": 66, "kaap": 58, "recht": 0.5, "golf": 0.7, "steil": 0.62, "breed": 1.5, "mond": 0, "rots": [ [ 58, 76, -5, 3, 7, 2, 0.4, 1 ] ]
 }, "noot": "pitten",
  rivier: [ [ -104, 0, 10, 0.7, 0.5 ], [ -76, -8, 9.7, 1.8, 0.35 ], [ -48, 8, 9.3, 2.8, 0.25 ], [ -22, 2, 8.4, 3.2, 0.22 ], [ -2, 22, 5, 3.6, 0.2 ], [ 18, 36, 3.8, 4, 0.2 ], [ 40, 46, 2.6, 4.2, 0.2 ], [ 56, 56, 1.6, 4.4, 0.2 ] ],
  kloof: null,
  voorde: { "x": 18, "z": 36, "r": 3.4
 },
  bos: [ -44, -62 ],
  grot: null,
  geiten: [ [ -2, 72 ], [ -1, 72 ] ],
  bronnen: [ [ -22, -92 ], [ -90, -84 ], [ 80, -84 ] ],
  bron1: [ [ 56, 148 ], [ 36, -22 ] ],
  plekken: [
  { "id": "eik", "soort": "eik",
  naam: "De oude eik", "x": -2, "z": 72
  },
  { "id": "den", "soort": "den",
  naam: "De oude parasolden", "x": 74, "z": 134
  },
  { "id": "kurk", "soort": "olijf",
  naam: "De oude olijf", "x": 34, "z": -44
  } ],
  vorm: { "eik": [ "eik1", 1.6, "eik2", 1 ], "den": [ "parasolden2", 1.6, "parasolden2", 1 ], "kurk": [ "olijf1", 2, "olijf2", 1.2 ]
 },
  bronplek: { "eik": {
  steen: [ -36, 78 ], "hout": [ -18.3, 44.8 ], "beek": [ 24, 46 ], "riet": [ 20, 44 ], "leem": [ 12, 40 ], "balk": [ -11.1, 110.8 ], "kastanjes": [ 64.7, 129.1 ], "wilgen": [ [ 16, 42 ], [ 6, 36 ], [ 2, 32 ] ]
  }, "den": {
  steen: [ 100, 112 ], "hout": [ 43.3, 130.7 ], "beek": [ 57.6, 148 ], "riet": [ 74, 70 ], "leem": [ 68, 68 ], "balk": [ 37.6, 109.7 ], "kastanjes": [ -46.5, -49.2 ], "wilgen": [ [ 64, 66 ], [ 60, 64 ] ]
  }, "kurk": {
  steen: [ 32, -68 ], "hout": [ 7.6, -48.2 ], "beek": [ 37.6, -22 ], "riet": [ -14, 0 ], "leem": [ -10, 4 ], "balk": [ 3.4, -63.5 ], "kastanjes": [ -46.5, -49.2 ], "wilgen": [ [ -18, -2 ], [ -8, 8 ] ]
  }
 },
  punten: { "dal": [ -34, 22 ], "rug": [ -64, 58 ], "ruine": [ 4, 124 ], "weide": [ 66, 104 ], "verder": [ -10, -42 ],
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
 },
  zonder: []
};
