/* Vulkaaneiland: uitgerekend door kern/hulp/eiland-land.mjs uit js/eilanden/ontwerp.js. Niet met de hand aanpassen. */
export const PLEK = {
  naam: "Vulkaaneiland",
  gesteente: "lava",
  steen: "lava",
  water: {
  steen: "lava", "km2": 7, "helling": 0.03, "nat": 0.7, "sneeuw": 0, "korrel": 4
 },
  rivier: [ [ -24, -6, 9.4, 0.7, 1.4 ], [ -20.5, -2, 8.6, 0.8, 1.3 ], [ -17, 2, 7.8, 0.8, 1.2 ], [ -10, 10, 6.2, 0.8, 0.9 ], [ 6, 26, 4.6, 0.9, 0.6 ], [ 22, 40, 3.5, 1.1, 0.4 ], [ 44, 53, 2.3, 1.8, 0.26 ] ],
  kloof: null,
  voorde: { "x": 22, "z": 40, "r": 3.4
 },
  bos: null,
  grot: null,
  geiten: [ [ -2, 62 ], [ -1, 62 ] ],
  bronnen: [ [ 2, -104 ] ],
  bron1: [],
  plekken: [
  { "id": "eik", "soort": "steeneik",
  naam: "De oude steeneik", "x": -2, "z": 62
  },
  { "id": "den", "soort": "den",
  naam: "De oude den", "x": 66, "z": 114
  },
  { "id": "kurk", "soort": "johannesbrood",
  naam: "De oude johannesbroodboom", "x": 54, "z": -6
  } ],
  vorm: { "eik": [ "steeneik1", 1.8, "steeneik1", 1.05 ], "den": [ "zeeden1", 1.35, "zeeden1", 0.85 ], "kurk": [ "johannesbrood1", 1.5, "johannesbrood1", 0.9 ]
 },
  bronplek: { "eik": {
  steen: [ -4, 86 ], "hout": [ -24, 80 ], "beek": [ 16, 40 ], "riet": [ 20, 42 ], "leem": [ 12, 36 ], "balk": [ 32, 94 ], "kastanjes": [ -36, 108 ], "wilgen": [ [ 24, 46 ], [ 8, 32 ], [ 22, 38 ] ]
  }, "den": {
  steen: [ 102, 106 ], "hout": [ 38, 118 ], "beek": [ 70, 70 ], "riet": [ 66, 68 ], "leem": [ 76, 70 ], "balk": [ 24, 102 ], "kastanjes": [ 24, 70 ], "wilgen": [ [ 62, 66 ], [ 58, 64 ], [ 54, 62 ] ]
  }, "kurk": {
  steen: [ 36, -22 ], "hout": [ 68, 18 ], "beek": [ 22, 36 ], "riet": [ 28, 40 ], "leem": [ 16, 32 ], "balk": [ 52, 38 ], "kastanjes": [ 74, -58 ], "wilgen": [ [ 32, 42 ], [ 12, 28 ], [ 38, 46 ] ]
  }
 },
  punten: { "dal": [ 42, 52 ], "rug": [ 26, -60 ], "ruine": [ 0, 112 ], "weide": [ 96, 118 ], "verder": [ 78, -68 ],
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
 }
};
