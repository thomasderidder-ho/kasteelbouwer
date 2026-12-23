// Wat verkenners, herder en honden in het land vinden. zin = het verslag bij het vuur (één tot drie korte zinnen). ding = wat ze neerleggen.
import { BRONNEN, KASTANJES } from './land.js';
const b = id => { const q = BRONNEN.find(q => q.id === id); return { x: q.x, z: q.z }; };
export const VINDEN = [
  { id: 'riet', ...b('riet'), titel: 'Riet', teken: 'riet', zin: 'Waar de beek in zee loopt, staat riet. Hoger dan een mens.', waar: 'aan de monding van de beek' },
  { id: 'steen', ...b('steen'), titel: 'Losse stenen', teken: 'steen', zin: 'Onder de rotswand ligt een helling vol losse stenen. Je moet ze enkel oprapen.', waar: 'in het noorden, onder de rotsen' },
  { id: 'inham', x: -43, z: 60, titel: 'Een inham vol vis', teken: 'vis', zin: 'Onder de klif is het water stil en diep. Het zit er vol vis.', waar: 'in het westen, onder de klif' },
  { id: 'dal', x: 82, z: 6, dorp: true, titel: 'Een dal aan de beek', teken: 'plek', zin: 'Achter de beek ligt een dal. Dikke, donkere grond, en het is er koel. Maar de bedding ligt vol aangespoelde takken.', waar: 'in het oosten, over de beek' },
  { id: 'rug', x: -84, z: 14, dorp: true, titel: 'Een rug boven de zee', teken: 'plek', zin: 'Boven op de klif is het vlak, maar smal. Oude muren houden er de wind tegen. Water vonden we er niet.', waar: 'in het westen, boven op de klif' },
  { id: 'grot', x: -14, z: -44, titel: 'Een grot', teken: 'grot', zin: 'Een droge holte onder een rotsblok. Aan de wand hangt oud roet: hier sliepen al mensen.', waar: 'in het noorden, hoger op de helling' },
  { id: 'leem', ...b('leem'), geit: true, titel: 'Leem', teken: 'leem', zin: 'Drie geiten stonden tot hun knieën in gele, kleverige leem. Daarmee maak je een wand dicht.', waar: 'aan de oever van de beek' },
  { id: 'kastanjes', ...KASTANJES, geit: true, titel: 'Oude kastanjes', teken: 'boom', zin: 'De andere twee zochten schaduw onder oude kastanjes. In de Zaaitijd zijn ze rijp.', waar: 'in het noordoosten, hoog in het koele dal' },
];
export const vindplaats = id => VINDEN.find(v => v.id === id);
