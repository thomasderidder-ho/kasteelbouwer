/* Kalkeiland: uitgerekend door kern/hulp/eiland-land.mjs uit js/eilanden/ontwerp.js. Niet met de hand aanpassen. */
export const PLEK = {
  naam: "Kalkeiland",
  gesteente: "kalk",
  steen: "kalkklei",
  water: {
  steen: "kalk", "km2": 22, "helling": 0.02, "nat": 0.85, "sneeuw": 0, "korrel": 8
 }, "baai": { "van": 122, "kaap": 74, "recht": -0.35, "golf": 0.5, "steil": 0.9, "breed": 0.8, "mond": 1.15, "plaat": 1, "rots": [ [ 76, 118, -3, 4, 16, 3.4, 0.55, 1 ], [ 84, 124, -12, -4, 7, 2.2, 0.45, 1 ], [ 64, 80, -4, 5, 8, 4, 0.8, 0 ] ]
 }, "noot": "eikels",
  rivier: [ [ -36, -40, 21.5, 1, 1.5 ], [ -31, -27, 16.9, 1, 1.1 ], [ -26, -14, 12.2, 1, 0.7 ], [ -8, 8, 6.5, 1.2, 0.5 ], [ 4, 30, 4.6, 1.5, 0.4 ], [ 24, 46, 3.3, 1.8, 0.3 ], [ 46, 55, 2.1, 2.6, 0.24 ] ],
  kloof: null,
  voorde: { "x": 24, "z": 46, "r": 3.4
 },
  bos: [ -24, 112 ],
  grot: null,
  geiten: [ [ 10, 76 ], [ 11, 76 ] ],
  bronnen: [ [ -106, -104 ], [ -60, -102 ], [ -10, -88 ] ],
  bron1: [ [ 40, 158 ], [ 66, -40 ] ],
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
  steen: [ -22, 44 ], "hout": [ -16.1, 82 ], "beek": [ 30, 54 ], "riet": [ 26, 52 ], "leem": [ 20, 48 ], "balk": [ -22.7, 62.9 ], "kastanjes": [ -8.1, 116.6 ], "wilgen": [ [ 16, 46 ], [ 12, 42 ], [ 36, 56 ] ]
  }, "den": {
  steen: [ 4, 140 ], "hout": [ 29.9, 111.3 ], "beek": [ 41.6, 158 ], "riet": [ 72, 70 ], "leem": [ 66, 68 ], "balk": [ 10.7, 112.9 ], "kastanjes": [ -1.6, 121.8 ], "wilgen": [ [ 62, 66 ], [ 40, 58 ] ]
  }, "kurk": {
  steen: [ 34, -30 ], "hout": [ 4.1, -48.2 ], "beek": [ 67.6, -40 ], "riet": [ -34, -42 ], "leem": [ 14, 34 ], "balk": [ 6.3, -31.7 ], "kastanjes": [ -9.2, -43 ], "wilgen": [ [ 18, 38 ], [ 10, 32 ] ]
  }
 },
  punten: { "dal": [ -16, -24 ], "rug": [ -30, 124 ], "ruine": [ -76, 84 ], "weide": [ 76, 146 ], "verder": [ 60, -32 ],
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
  zonder: []
};
