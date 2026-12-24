/* Leisteeneiland: uitgerekend door kern/hulp/eiland-land.mjs uit js/eilanden/ontwerp.js. Niet met de hand aanpassen. */
export const PLEK = {
  naam: "Leisteeneiland",
  gesteente: "lei",
  steen: "lei",
  water: {
  steen: "lei", "km2": 260, "helling": 0.014, "nat": 1.35, "sneeuw": 0.4, "korrel": 6
 },
  rivier: [ [ -150, -84, 49.7, 0.9, 2 ], [ -146, -52, 35.1, 1.3, 1.8 ], [ -134, -18, 20.5, 2, 1.2 ], [ -112, 4, 12.5, 2.6, 0.8 ], [ -84, 12, 7.8, 3, 0.6 ], [ -52, 34, 7.3, 3.4, 0.4 ], [ -20, 30, 6.2, 3.8, 0.3 ], [ 8, 44, 4.1, 4, 0.24 ], [ 36, 50, 2.7, 4.2, 0.22 ], [ 56, 57, 1.6, 4.5, 0.22 ] ],
  kloof: [ [ -70, -92, 18.5, 1, 2.2 ], [ -58, -66, 12.3, 1.4, 3 ], [ -52, -42, 10.2, 1.8, 2.4 ], [ -50, -14, 8.8, 2, 1 ], [ -48, 16, 7.3, 2.2, 0.6 ], [ -46, 33, 7.1, 2.4, 0.4 ] ],
  voorde: { "x": 36, "z": 50, "r": 3.4
 },
  bos: [ -20, 104 ],
  grot: null,
  geiten: [ [ 14, -2 ], [ 15, -2 ] ],
  bronnen: [ [ 78, -102 ], [ 0, -56 ], [ -54, -54 ], [ -114, -36 ], [ -142, 14 ] ],
  bron1: [ [ -8, -4 ], [ 112, 122 ], [ 106, -8 ] ],
  plekken: [
  { "id": "eik", "soort": "kastanje",
  naam: "De oude kastanje", "x": 14, "z": -2
  },
  { "id": "den", "soort": "den",
  naam: "De oude den", "x": 90, "z": 122
  },
  { "id": "kurk", "soort": "kurkeik",
  naam: "De oude kurkeik", "x": 82, "z": -12
  } ],
  vorm: { "eik": [ "kastanje1", 1.6, "kastanje2", 1 ], "den": [ "zeeden1", 1.35, "zeeden1", 0.85 ], "kurk": [ "kurkeik1", 1.75, "kurkeik2", 1.05 ]
 },
  bronplek: { "eik": {
  steen: [ 26, -26 ], "hout": [ -19.3, -0.8 ], "beek": [ -6.4, -4 ], "riet": [ -26, 24 ], "leem": [ -20, 24 ], "balk": [ -0.4, -31.7 ], "kastanjes": [ -69.1, 10.1 ], "wilgen": [ [ -30, 26 ], [ -16, 26 ], [ -36, 28 ] ]
  }, "den": {
  steen: [ 50, 122 ], "hout": [ 74.3, 88.4 ], "beek": [ 113.6, 122 ], "riet": [ 76, 70 ], "leem": [ 70, 70 ], "balk": [ 47.5, 149.9 ], "kastanjes": [ 1, 95.2 ], "wilgen": [ [ 66, 68 ], [ 62, 66 ], [ 58, 64 ] ]
  }, "kurk": {
  steen: [ 98, -38 ], "hout": [ 44.2, -25.4 ], "beek": [ 107.6, -8 ], "riet": [ 94, 50 ], "leem": [ 88, 52 ], "balk": [ 115.3, -32.5 ], "kastanjes": [ 25.2, 4.1 ], "wilgen": [ [ 84, 54 ], [ -26, 24 ] ]
  }
 },
  punten: { "dal": [ -48, 16 ], "rug": [ 0, 122 ], "ruine": [ 46, -48 ], "weide": [ 58, 58 ], "verder": [ 76, -42 ],
  grot: null
 },
  tekst: { "riet": { "zin": "Aan de beek groeit veel riet. Daar maken we daken van.", "waar": "aan de beek"
  },
  steen: { "waar": "onder de rotsen"
  }, "inham": { "waar": "aan de noordkant van de baai, onder de klif"
  }, "dal": { "waar": "in het westen, aan de beek"
  }, "rug": { "waar": "in het zuiden, hoog op de helling"
  }, "kastanjes": { "waar": "in het koele bos"
  }
 },
  zonder: []
};
