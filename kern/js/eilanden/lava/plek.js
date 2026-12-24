/* Vulkaaneiland: uitgerekend door kern/hulp/eiland-land.mjs uit js/eilanden/ontwerp.js. Niet met de hand aanpassen. */
export const PLEK = {
  naam: "Vulkaaneiland",
  gesteente: "lava",
  steen: "lava",
  water: {
  steen: "lava", "km2": 7, "helling": 0.03, "nat": 0.7, "sneeuw": 0, "korrel": 4
 }, "baai": { "van": 112, "kaap": 88, "recht": 0, "golf": 2.4, "steil": 1.35, "breed": 0.7, "mond": 1.2, "rots": [ [ 84, 112, -5, 6, 24, 2.4, 0.95, 0 ], [ 70, 88, -12, 0, 7, 3.4, 1.35, 0 ], [ 112, 130, 6, 12, 9, 0.9, 0.8, 0 ] ]
 },
  rivier: [ [ -24, -6, 9.4, 0.7, 1.4 ], [ -20.5, -2, 8.6, 0.8, 1.3 ], [ -17, 2, 7.8, 0.8, 1.2 ], [ -10, 10, 6.2, 0.8, 0.9 ], [ 6, 26, 4.6, 0.9, 0.6 ], [ 22, 40, 3.5, 1.1, 0.4 ], [ 44, 53, 2.3, 1.8, 0.26 ] ],
  kloof: null,
  voorde: { "x": 22, "z": 40, "r": 3.4
 },
  bos: [ 28, -78 ],
  grot: null,
  geiten: [ [ -2, 62 ], [ -1, 62 ] ],
  bronnen: [ [ 2, -104 ] ],
  bron1: [ [ 74, 132 ], [ 74, 2 ] ],
  plekken: [
  { "id": "eik", "soort": "steeneik",
  naam: "De oude steeneik", "x": -2, "z": 62
  },
  { "id": "den", "soort": "den",
  naam: "De oude den", "x": 66, "z": 112
  },
  { "id": "kurk", "soort": "olijf",
  naam: "De oude olijf", "x": 54, "z": -6
  } ],
  vorm: { "eik": [ "steeneik1", 1.8, "steeneik1", 1.05 ], "den": [ "zeeden1", 1.35, "zeeden1", 0.85 ], "kurk": [ "olijf1", 2, "olijf2", 1.2 ]
 },
  bronplek: { "eik": {
  steen: [ -4, 86 ], "hout": [ -26.9, 72.4 ], "beek": [ 16, 40 ], "riet": [ 20, 42 ], "leem": [ 12, 36 ], "balk": [ -41.1, 76.3 ], "kastanjes": [ 28.1, -30.5 ], "wilgen": [ [ 24, 46 ], [ 22, 38 ], [ 28, 48 ] ]
  }, "den": {
  steen: [ 86, 90 ], "hout": [ 35.9, 121.7 ], "beek": [ 75.6, 132 ], "riet": [ 72, 70 ], "leem": [ 66, 68 ], "balk": [ 23.9, 126.9 ], "kastanjes": [ -40.7, 85.2 ], "wilgen": [ [ 62, 66 ], [ 58, 64 ], [ 54, 62 ] ]
  }, "kurk": {
  steen: [ 36, -22 ], "hout": [ 26.5, -8.4 ], "beek": [ 75.6, 2 ], "riet": [ 28, 40 ], "leem": [ 22, 36 ], "balk": [ 24.9, -33.9 ], "kastanjes": [ 47.8, -86.3 ], "wilgen": [ [ 32, 42 ], [ 38, 46 ], [ 42, 48 ] ]
  }
 },
  punten: { "dal": [ 42, 52 ], "rug": [ 26, -60 ], "ruine": [ 0, 112 ], "weide": [ 90, 120 ], "verder": [ 78, -68 ],
  grot: null
 },
  tekst: { "riet": { "zin": "Aan de beek groeit veel riet. Daar maken we daken van.", "waar": "aan de beek"
  },
  steen: { "waar": "onder de rotsen"
  }, "inham": { "waar": "aan de noordkant van de baai, onder de klif"
  }, "dal": { "waar": "in het zuidoosten, aan de beek"
  }, "rug": { "waar": "in het noorden, hoog op de helling"
  }, "kastanjes": { "waar": "in het koele bos"
  }
 },
  zonder: []
};
