// Wat verkenners, herder en honden in het land vinden. zin = het verslag bij het vuur (één tot drie korte zinnen). ding = wat ze neerleggen.
import { BRONNEN, KASTANJES } from './land.js';
const b = id => { const q = BRONNEN.find(q => q.id === id); return { x: q.x, z: q.z }; };
export const VINDEN = [
  { id: 'riet', ...b('riet'), titel: 'Riet', teken: 'riet', zin: 'Waar de beek in de zee loopt, groeit veel riet. Daar maken we daken van.', waar: 'aan de monding van de beek' },
  { id: 'steen', ...b('steen'), titel: 'Losse stenen', teken: 'steen', zin: 'Onder de rotsen liggen veel losse stenen. Daar maken we muurtjes van.', waar: 'in het noorden, onder de rotsen' },
  { id: 'inham', x: -43, z: 60, titel: 'Een plek vol vis', teken: 'vis', zin: 'Onder de rotsen zit veel vis. Wie vist, brengt vanaf nu meer mee.', waar: 'in het westen, onder de klif' },
  { id: 'dal', x: 82, z: 6, dorp: true, titel: 'Dorpsplek: het dal', teken: 'plek', zin: 'We vonden een plek voor een dorp: een dal aan de beek. Goede grond en veel water. Maar in de winter kan de beek er overstromen.', waar: 'in het oosten, over de beek' },
  { id: 'rug', x: -84, z: 14, dorp: true, titel: 'Dorpsplek: de heuvel', teken: 'plek', zin: 'We vonden een plek voor een dorp: boven op een heuvel aan zee. Oude muren houden er de wind tegen. Maar er is geen water.', waar: 'in het westen, boven op de klif' },
  { id: 'grot', x: -14, z: -44, titel: 'Een grot', teken: 'grot', zin: 'Een droge grot. De muur is zwart van oude rook. Hier hebben al eens mensen gewoond.', waar: 'in het noorden, hoger op de helling' },
  { id: 'leem', ...b('leem'), geit: true, titel: 'Leem', teken: 'leem', zin: 'Drie geiten stonden in de leem. Dat is plakkerige grond. Daarmee maken we muren van hutten dicht.', waar: 'aan de oever van de beek' },
  { id: 'kastanjes', ...KASTANJES, geit: true, titel: 'Kastanjebomen', teken: 'boom', zin: 'De twee andere geiten stonden onder kastanjebomen. In oktober kunnen we daar kastanjes rapen.', waar: 'in het noordoosten, hoog in het koele dal' },
];
export const vindplaats = id => VINDEN.find(v => v.id === id);
