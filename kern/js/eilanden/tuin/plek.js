/* De plantentuin: geen eiland uit het spel, maar het kleine stuk land van de plantenviewer (planten.html): kust, droge helling, struweel, weide, beek en bos op 252 x 168 m.
   alles: hier krijgt elke soort een vorm, ook wie enkel op kalk of enkel op zure grond groeit. Welke soort waar staat, volgt uit planten/js/lijst.js. Gemaakt met kern/hulp/tuin-bak.mjs. */
export const PLEK = {
  naam: 'Plantentuin', gesteente: 'kalk', steen: 'klei', alles: true, eigenmond: true, water: {}, kaart: { x0: -126, z0: -84, nx: 253, nz: 169 },
  rivier: [[96, -90, 15.2, 1.4, .5], [88, -66, 12.6, 1.5, .5], [94, -40, 10, 1.6, .5], [86, -12, 7.4, 1.8, .45], [92, 14, 5.2, 2, .4], [85, 40, 3, 2.2, .3], [90, 60, 1, 2.6, .24], [92, 72, -.2, 3.4, .24], [94, 90, -3, 5, .3]],
  kloof: null, voorde: { x: 85, z: 40, r: 3 }, voorden: [{ x: 85, z: 40, r: 3 }], bos: null, grot: null, noot: 'eikels', geiten: [[-120, -80], [-119, -80]], bronnen: [], bron1: [],
  plekken: [{ id: 'eik', soort: 'steeneik', naam: '', x: -900, z: -900 }, { id: 'den', soort: 'den', naam: '', x: -930, z: -900 }, { id: 'kurk', soort: 'olijf', naam: '', x: -960, z: -900 }],
  vorm: { eik: ['steeneik1', 1, 'steeneik1', 1], den: ['zeeden1', 1, 'zeeden1', 1], kurk: ['olijf1', 1, 'olijf2', 1] }, bronplek: {}, punten: {}, tekst: {}, zonder: [] };
