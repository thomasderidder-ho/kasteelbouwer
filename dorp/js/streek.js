/* Wat een dorp eigen maakt: kapel, plein en schouwen volgen uit het gesteente, de helling en de wind. Hier de keuze, als zuivere rekenregels; de vormen zelf staan in eigen.js.
   Graniet blijft zoals Thomas het goedkeurde. De koppeling van gesteente aan vorm is een keuze van Claude, met deze redenering:
   - kalk: eigen kalk om te branden en weinig zwaar hout, dus een gewelf van steen, wit gepleisterd. Een gewelf duwt naar buiten: steunberen
   - leisteen: dunne platen, daarmee maak je zonder hoekblokken een ronde muur. Dus een kapel met een ronde koornis onder platen
   - zandsteen: laat zich zagen en recht kappen, dus een vierkante klokkentoren; daken van pannen
   - basalt: hard en zwart, bijna niet te kappen. Dikke gestapelde muren met een lage koepel van lichte lavasteen en kalk, zoals de dammusi op Pantelleria (en.wikipedia.org/wiki/Dammuso) */
const VORM = { graniet: ['klokkenmuur', 'ringen', 'steen'], leisteen: ['koornis', 'kant', 'kapje'], kalk: ['gewelf', 'tegels', 'wit'], mergel: ['toren', 'banen', 'pan'], klei: ['toren', 'banen', 'pan'], zandsteen: ['toren', 'banen', 'pan'], basalt: ['koepel', 'keien', 'rond'], tuf: ['koepel', 'tegels', 'wit'] };
const WAAROM = {
  gewelf: 'Zwaar hout is schaars en kalk brandt men zelf, dus een gewelf van steen onder witte pleister. De steunberen vangen de druk naar buiten op.',
  koornis: 'De steen splijt in dunne platen. Daarmee stapel je zonder hoekblokken een ronde muur: achter het altaar zit een halfronde koornis.',
  toren: 'De steen laat zich recht kappen, dus staat er een vierkante toren op de hoek. De klok hangt hoog, zodat men ze ook op de verste akker hoort.',
  koepel: 'Basalt laat zich bijna niet kappen. Dus dikke gestapelde muren en een lage koepel van lichte lavasteen, dichtgestreken met kalk. Het regenwater loopt naar de put.' };
export function eigen(omg) { let [kapel, plein, schouw] = VORM[omg.gesteente] ?? VORM.graniet, waait = omg.luw(...omg.plein) < 0; /* zelfde kalk, andere plek: op een rug een toren die men van beide kanten ziet; een gehucht is te klein voor een gewelf en krijgt een zaaltje met een klok in de gevel */ if (kapel === 'gewelf' && omg.type === 'kam') kapel = 'toren'; if (kapel === 'gewelf' && omg.type === 'gehucht') kapel = 'klokkenmuur';
  return { kapel: omg.bouw.metser ? kapel : 'klokkenmuur', plein, schouw: schouw === 'pan' && omg.bouw.dek !== 'pan' ? 'kapje' : schouw, /* open plek: een lagere toren en lage, dikke schouwen */ waait, reden: omg.bouw.metser ? WAAROM[kapel] ?? '' : '' }; }
/* put, wijnrank of boom op het plein: uitleg in hart.js */
export const hartVan = omg => omg.type === 'kop' ? 'put' : ['basalt', 'tuf'].includes(omg.gesteente) && ['flank', 'klif'].includes(omg.type) ? 'druif' : 'boom';
export const HARTWAAROM = { put: ' Er staat geen grote boom: op een open top waait die scheef en er komt geen bron boven. Het plein vangt zelf regen op, in een bak onder de steen, met de put in het midden.', druif: ' Geen grote boom maar een wijnrank op vier zuilen: die geeft na enkele jaren al schaduw en vraagt minder water.' };
