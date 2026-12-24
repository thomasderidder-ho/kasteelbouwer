/* Leisteeneiland: uitgerekend door kern/hulp/eiland-land.mjs uit js/eilanden/ontwerp.js. Niet met de hand aanpassen. */
export const PLEK = {
  naam: "Leisteeneiland",
  gesteente: "lei",
  steen: "lei",
  water: {
  steen: "lei", "km2": 260, "helling": 0.014, "nat": 1.35, "sneeuw": 0.4, "korrel": 6
 }, "baai": { "van": 84, "kaap": 62, "recht": 0.32, "golf": 1.7, "steil": 1.7, "breed": 0.85, "mond": 1.1, "plaat": 1, "rots": [ [ 64, 92, -6, 6, 20, 3, 0.75, 1 ], [ 100, 126, 9, 15, 7, 1.3, 0.6, 1 ], [ 52, 70, -10, 0, 9, 3.8, 1.1, 0 ] ]
 },
  rivier: [ [ -150, -84, 49.7, 0.9, 2 ], [ -146, -52, 35.1, 1.3, 1.8 ], [ -134, -18, 20.5, 2, 1.2 ], [ -112, 4, 12.5, 2.6, 0.8 ], [ -84, 12, 7.8, 3, 0.6 ], [ -52, 34, 7.3, 3.4, 0.4 ], [ -20, 30, 6.2, 3.8, 0.3 ], [ 8, 44, 4.1, 4, 0.24 ], [ 36, 50, 2.7, 4.2, 0.22 ], [ 56, 57, 1.6, 4.5, 0.22 ] ],
  kloof: [ [ -70, -92, 18.5, 1, 2.2 ], [ -58, -66, 12.3, 1.4, 3 ], [ -52, -42, 10.2, 1.8, 2.4 ], [ -50, -14, 8.8, 2, 1 ], [ -48, 16, 7.3, 2.2, 0.6 ], [ -46, 33, 7.1, 2.4, 0.4 ] ],
  voorde: { "x": 36, "z": 50, "r": 3.4
 },
  bos: [ -20, 104 ],
  grot: null,
  geiten: [ [ 18, 0 ], [ 19, 0 ] ],
  bronnen: [ [ 78, -102 ], [ 0, -56 ], [ -54, -54 ], [ -114, -36 ], [ -138, 16 ] ],
  bron1: [ [ -2, -4 ], [ 112, -14 ], [ 104, 116 ] ],
  plekken: [
  { "id": "eik", "soort": "kastanje",
  naam: "De oude kastanje", "x": 18, "z": 0
  },
  { "id": "den", "soort": "den",
  naam: "De oude den", "x": 94, "z": 4
  },
  { "id": "kurk", "soort": "kurkeik",
  naam: "De oude kurkeik", "x": 98, "z": 136
  } ],
  vorm: { "eik": [ "kastanje1", 1.6, "kastanje2", 1 ], "den": [ "zeeden1", 1.35, "zeeden1", 0.85 ], "kurk": [ "kurkeik1", 1.75, "kurkeik2", 1.05 ]
 },
  bronplek: { "eik": {
  steen: [ 48, -30 ], "hout": [ -18.4, 0 ], "beek": [ -0.4, -4 ], "riet": [ -26, 24 ], "leem": [ -20, 24 ], "balk": [ -0.4, -31.7 ], "kastanjes": [ -31.3, 10.1 ], "wilgen": [ [ -30, 26 ], [ -16, 26 ], [ -36, 28 ] ]
  }, "den": {
  steen: [ 80, -24 ], "hout": [ 47.9, -23.5 ], "beek": [ 113.6, -14 ], "riet": [ -26, 24 ], "leem": [ -20, 24 ], "balk": [ 37.8, -31.5 ], "kastanjes": [ 29.2, 6.1 ], "wilgen": [ [ -30, 26 ], [ -16, 26 ], [ -36, 28 ] ]
  }, "kurk": {
  steen: [ 78, 158 ], "hout": [ 74.3, 119 ], "beek": [ 105.6, 116 ], "riet": [ 76, 70 ], "leem": [ 70, 70 ], "balk": [ 46.7, 152.5 ], "kastanjes": [ 1, 95.2 ], "wilgen": [ [ 66, 68 ], [ 62, 66 ] ]
  }
 },
  punten: { "dal": [ -48, 16 ], "rug": [ 76, -42 ], "ruine": [ 0, 148 ], "weide": [ 56, 112 ], "verder": [ 104, -42 ],
  grot: null
 },
  tekst: { "riet": { "zin": "Aan de beek groeit veel riet. Daar maken we daken van.", "waar": "aan de beek"
  },
  steen: { "waar": "onder de rotsen"
  }, "inham": { "waar": "aan de noordkant van de baai, onder de klif"
  }, "dal": { "waar": "in het westen, aan de beek"
  }, "rug": { "waar": "in het noordoosten, hoog op de helling"
  }, "kastanjes": { "waar": "in het koele bos"
  }
 },
  zonder: []
};
