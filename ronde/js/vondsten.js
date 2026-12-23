// De kleine details. Elk detail heeft een seizoen, een moment en een plek. Sommige ontstaan door wat je zelf bouwde.
// zin = wat je ziet. gevolg = wat er in het kamp door verandert (ontbreekt als het gewoon mooi is om te zien).
import { hoogte, WEIDE, RUINE, STRAND, beekX, kust, PLANTEN, X0, Z0, NX, STAP } from './land.js';
import { midden, wereld, SOORTEN } from './kamp.js';

const G = 0, O = 1, D = 2, Z = 3, W = 4, B = 5; // Grastijd, Oogsttijd, Droge tijd, Zaaitijd, Wintertijd (W = winter), Bloeitijd
const een = (l, r) => l[Math.floor(r() * l.length)];
const af = (R, ...s) => R.plannen.filter(p => p.klaar != null && !p.vernield && s.includes(p.soort));
const bezig = (R, ...s) => R.plannen.filter(p => p.klaar == null && s.includes(p.soort) && p.gezet.filter(Boolean).length > 4);
const boomBij = (x, z, soort = 0) => PLANTEN.filter(p => p.soort === soort).reduce((b, p) => { const d = Math.hypot(p.x - x, p.z - z); return d < b.d ? { d, x: p.x, z: p.z } : b; }, { d: 1e9 });

export const VONDSTEN = [
  // --- het land zelf ---
  { id: 'schelp', sz: [O], beeld: 'schelp', plek: (R, r) => een([{ x: 27, z: -31 }, { x: 4, z: -36 }], r), titel: 'Schelpen in de rots', zin: 'Schelpen in een rots, hoog boven de zee. Heel lang geleden was dit de bodem van de zee.' },
  { id: 'wilgeit', sz: [G, D], beeld: 'geit', plek: (R, r) => een([{ x: -66, z: 8 }, { x: -70, z: -4 }], r), titel: 'Een geitenpad', zin: 'Een wilde geit loopt altijd langs dezelfde weg. Haar pad gaat naar de oude ruïne.', gevolg: 'We kennen nu een kortere weg naar de ruïne.' },
  { id: 'meerpaal', sz: [D, B], beeld: 'paal', plek: () => ({ x: 27, z: kust(27) - 3 }), titel: 'Een oude paal', zin: 'Aan deze stenen paal werden vroeger schepen vastgemaakt. Er zijn hier dus al mensen geweest.' },
  { id: 'raapsteen', sz: [G, O, D], beeld: 'puin', blijft: true, plek: (R, r) => een([{ x: -20, z: 34 }, { x: 24, z: 14 }], r), titel: 'Een kapotte muur', zin: 'Onder de struiken liggen stenen van een oude muur.', gevolg: 'We hebben nu stenen dicht bij het kamp.' },
  { id: 'molensteen', sz: [D], beeld: 'molensteen', plek: () => ({ x: beekX(-6), z: -6 }), titel: 'Een ronde steen', zin: 'Met deze steen maakte iemand vroeger meel van graan. De beek heeft hem meegesleurd.' },
  { id: 'kraanvogels', sz: [Z, B], van: .3, tot: .75, beeld: 'vogels', plek: (R, r) => een([{ x: 76, z: 44 }, { x: 96, z: 12 }], r), titel: 'Kraanvogels', zin: 'Deze vogels vliegen elk jaar ver naar het zuiden. Hier rusten ze een dag uit.' },
  { id: 'paddenstoel', sz: [Z], beeld: 'paddenstoel', plek: (R, r) => { const b = boomBij(-50 + r() * 14, -30 + r() * 10); return { x: b.x + 1.2, z: b.z + .6 }; }, titel: 'Een kring paddenstoelen', zin: 'Na de regen groeien ze in een kring. Onder de grond zijn ze met elkaar verbonden.' },
  { id: 'licht', sz: [Z, W], van: .6, beeld: 'lichtvlek', plek: () => ({ x: RUINE.x + 3.42, z: RUINE.z + 1.66, h: .9, yaw: 1.12 }), titel: 'Een teken in de toren', zin: 'Iemand kraste een hamer en een vis in de muur. Je ziet het alleen als de zon laag staat.' },
  { id: 'winterbron', sz: [W, B], van: .1, beeld: 'bron', blijft: true, plek: (R, r) => een([{ x: 9, z: -4 }, { x: -24, z: 1 }], r), titel: 'Water uit de grond', zin: 'Het heeft veel geregend. Nu komt er water uit de grond, tussen de stenen.' },
  { id: 'sporen', sz: [W], beeld: 'sporen', plek: (R, r) => een([{ x: 38, z: -16 }, { x: -44, z: -6 }], r), titel: 'Pootafdrukken', zin: 'Hier liep vannacht een vos. Het spoor stopt bij zijn hol.' },
  { id: 'wildeolijf', sz: [B, G], beeld: 'olijf', blijft: true, plek: (R, r) => een([{ x: 68, z: 8 }, { x: -18, z: 48 }], r), titel: 'Een wilde olijfboom', zin: 'Deze boom is heel oud. Hij heeft kleine witte bloemen.' },
  { id: 'zwerm', sz: [B], van: .15, beeld: 'zwerm', plek: (R, r) => { const b = boomBij(-28 + r() * 10, -20); return { x: b.x, z: b.z, h: 2.4 }; }, titel: 'Een zwerm bijen', zin: 'Duizenden bijen hangen samen aan een tak. Ze zoeken een nieuwe plek om te wonen.', gevolg: 'Honing! We hebben bijna een halve plank eten extra.' },
  { id: 'dolfijn', sz: [O], van: .35, tot: .9, beeld: 'dolfijn', plek: () => ({ x: -14, z: 90, zee: true }), titel: 'Dolfijnen', zin: 'Eén dolfijn, twee, drie! Ze zwemmen achter de vissers aan.' },
  { id: 'uitzicht', sz: [Z, D], beeld: 'zitter', plek: () => ({ x: -18, z: 57, yaw: 2.7 }), titel: 'Iemand kijkt naar de zee', zin: 'Hier zit elke avond iemand te kijken of er een schip komt.', gevolg: 'Je kan nu een zitbank maken.' },
  { id: 'schildpad', sz: [O, D], van: .1, beeld: 'schildpad', plek: (R, r) => een([{ x: 4, z: 50 }, { x: -22, z: 46 }], r), titel: 'Een schildpad', zin: 'Een schildpad steekt heel traag het gras over.' },
  { id: 'vuurvlieg', sz: [O], van: .7, beeld: 'vuurvlieg', plek: (R, r) => een([{ x: 38, z: 26 }, { x: 34, z: 44 }], r), titel: 'Vuurvliegjes', zin: 'Bij de beek vliegen kevertjes die licht geven. Je ziet ze alleen op warme avonden.' },
  // --- door wat jullie bouwden ---
  { id: 'zeil', sz: [Z], beeld: 'zeil', blijft: false, plek: () => ({ x: 30, z: kust(30) - 1.5 }), titel: 'Een aangespoeld zeil', zin: 'Dit zeil waaide weg in de storm. Nu ligt het op het strand. Het is gescheurd.' },
  { id: 'ringen', sz: [Z, W], van: .1, beeld: 'ringen', plek: R => R.omgevallen && { x: R.valboom.x, z: R.valboom.z }, titel: 'De ringen van de boom', zin: 'Elk jaar krijgt een boom er een ring bij. Deze boom had er negentig. Hij was dus negentig jaar oud.' },
  { id: 'scherf', sz: [G, O, D, Z, W, B], beeld: 'scherf', plek: R => { const p = bezig(R, 'kuil', 'moes', 'akker', 'dieper', 'geul')[0]; if (!p) return null; const [x, z] = midden(p); return p.soort === 'kuil' || p.soort === 'dieper' ? { x: x - 2.5, z: z + 3.5 } : { x: x + 1.4, z: z + 1.3 }; }, titel: 'Een scherf in de grond', zin: 'Bij het graven vonden we een stuk van een oude kruik. Er is een golf op geschilderd.' },
  { id: 'hand', sz: [Z, W, B], beeld: 'hand', plek: R => { const p = af(R, 'hut').filter(p => p.klaar === R.nu)[0]; if (!p) return null; const [x, z] = wereld(p.vorm, -1.5, SOORTEN.hut.b / 2 + .16); return { x, z, h: 1.05, hoek: p.vorm.hoek, yaw: p.vorm.hoek }; }, titel: 'Een kleine hand', zin: 'Een kind heeft een hand in de natte leem geduwd. De leem is nu hard. De hand blijft er altijd staan.' },
  { id: 'geitzeil', sz: [O, D], van: .08, tot: .48, beeld: 'geit', plek: R => { const p = af(R, 'afdak')[0]; if (!p) return null; const [x, z] = wereld(p.vorm, 0, .9); return { x, z, h: 1.75 }; }, titel: 'Een geit op het zeil', zin: 'Een geit is op het slaapzeil geklommen!' },
  { id: 'zwaluw', sz: [B], beeld: 'nest', plek: R => { const p = af(R, 'hut').filter(p => p.klaar < R.nu)[0]; if (!p) return null; const [x, z] = wereld(p.vorm, -1.4, SOORTEN.hut.b / 2 + .3); return { x, z, h: 1.7, yaw: p.vorm.hoek }; }, titel: 'Een zwaluwnest', zin: 'Onder het dak van de hut bouwen zwaluwen een nest.' },
  { id: 'kruik', sz: [W], van: .1, beeld: 'kruik', plek: R => { const p = af(R, 'hut')[0]; if (!p) return null; const [x, z] = wereld(p.vorm, 1.9, SOORTEN.hut.b / 2 + .8); return { x, z, yaw: p.vorm.hoek }; }, titel: 'Een kruik onder het dak', zin: 'Het regenwater loopt van het dak in de kruik. Zo hebben we drinkwater.' },
  { id: 'spoorpad', sz: [G, O, D, Z, W, B], van: .4, beeld: 'spoor', plek: R => { let c = -1, m = .75; for (let i = 0; i < R.net.slijt.length; i++) if (R.net.slijt[i] > m) { const x = X0 + (i % NX) * STAP, z = Z0 + ((i / NX) | 0) * STAP; if (Math.hypot(x - R.kamp.x, z - R.kamp.z) > 13) { m = R.net.slijt[i]; c = i; } } return c < 0 ? null : { x: X0 + (c % NX) * STAP, z: Z0 + ((c / NX) | 0) * STAP }; }, titel: 'Een nieuw pad', zin: 'Hier liep iedereen zo vaak dat het gras weg is. Nu is het een pad.', gevolg: 'Op een pad loop je sneller.' },
  { id: 'vogelschrik', sz: [W, B], beeld: 'vogelschrik', plek: R => { const p = af(R, 'akker')[0]; return p && { x: p.vorm.x, z: p.vorm.z }; }, titel: 'Een vogelschrik', zin: 'Een pop van stro met een oude hoed. De vogels eten nu minder zaad.' },
  { id: 'vlieger', sz: [Z, B], van: .2, beeld: 'vlieger', plek: () => ({ x: STRAND.x + 14, z: STRAND.z - 3, h: 9 }), titel: 'Een vlieger', zin: 'De kinderen maakten een vlieger van riet en een oud hemd.' },
  { id: 'verhaal', sz: [W], van: .15, beeld: 'verteller', plek: R => ({ x: R.vuur.x + 1.6, z: R.vuur.z + .6 }), titel: 'Een verhaal bij het vuur', zin: 'De oudste vertelt: “Is het gras in de zomer ergens groen? Graaf daar. Daar zit water.”' },
];
export const LAND = VONDSTEN.findIndex(v => v.id === 'zeil'); // vanaf hier: details die uit het kamp zelf ontstaan
export const vondst = id => VONDSTEN.find(v => v.id === id);
