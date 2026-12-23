// De kleine details. Elk detail heeft een seizoen, een moment en een plek. Sommige ontstaan door wat je zelf bouwde.
// zin = wat je ziet. gevolg = wat er in het kamp door verandert (ontbreekt als het gewoon mooi is om te zien).
import { hoogte, WEIDE, RUINE, STRAND, beekX, kust, PLANTEN, X0, Z0, NX, STAP } from './land.js';
import { midden, wereld, SOORTEN } from './kamp.js';

const G = 0, O = 1, D = 2, Z = 3, W = 4, B = 5; // Groeitijd, Oogsttijd, Droge tijd, Zaaitijd, Regentijd (W = winter), Bloeitijd
const een = (l, r) => l[Math.floor(r() * l.length)];
const af = (R, ...s) => R.plannen.filter(p => p.klaar != null && !p.vernield && s.includes(p.soort));
const bezig = (R, ...s) => R.plannen.filter(p => p.klaar == null && s.includes(p.soort) && p.gezet.filter(Boolean).length > 4);
const boomBij = (x, z, soort = 0) => PLANTEN.filter(p => p.soort === soort).reduce((b, p) => { const d = Math.hypot(p.x - x, p.z - z); return d < b.d ? { d, x: p.x, z: p.z } : b; }, { d: 1e9 });

export const VONDSTEN = [
  // --- het land zelf ---
  { id: 'schelp', sz: [O], beeld: 'schelp', plek: (R, r) => een([{ x: 27, z: -31 }, { x: 4, z: -36 }], r), titel: 'Schelpen in de rots', zin: 'Hoog op de helling zitten schelpen in de steen. Dit was ooit zeebodem.' },
  { id: 'wilgeit', sz: [G, D], beeld: 'geit', plek: (R, r) => een([{ x: -66, z: 8 }, { x: -70, z: -4 }], r), titel: 'Een geitenpaadje', zin: 'De geit klimt altijd langs dezelfde weg. Er ligt een spoor naar de ruïne.', gevolg: 'De weg naar de ruïne is gevonden: iedereen loopt er nu vlotter.' },
  { id: 'meerpaal', sz: [D, B], beeld: 'paal', plek: () => ({ x: 27, z: kust(27) - 3 }), titel: 'Een oude meerpaal', zin: 'Een stenen paal met een gleuf van touw. Hier legden al eens schepen aan.' },
  { id: 'raapsteen', sz: [G, O, D], beeld: 'puin', blijft: true, plek: (R, r) => een([{ x: -20, z: 34 }, { x: 24, z: 14 }], r), titel: 'Een ingestorte muur', zin: 'Onder de struiken ligt een hoop gekapte stenen. Iemand heeft ze ooit netjes gestapeld.', gevolg: 'Steen vlak bij het kamp: voor een stapelmuurtje.' },
  { id: 'molensteen', sz: [D], beeld: 'molensteen', plek: () => ({ x: beekX(-6), z: -6 }), titel: 'Een steen met een gat', zin: 'In de droge beek ligt een ronde steen, glad van het malen.' },
  { id: 'kraanvogels', sz: [Z, B], van: .3, tot: .75, beeld: 'vogels', plek: (R, r) => een([{ x: 76, z: 44 }, { x: 96, z: 12 }], r), titel: 'Vogels op doortocht', zin: 'Ze rusten één dag in de weide. Morgen zijn ze weg.' },
  { id: 'paddenstoel', sz: [Z], beeld: 'paddenstoel', plek: (R, r) => { const b = boomBij(-50 + r() * 14, -30 + r() * 10); return { x: b.x + 1.2, z: b.z + .6 }; }, titel: 'Een kring paddenstoelen', zin: 'Na de eerste regen staan ze ineens in een cirkel.' },
  { id: 'licht', sz: [Z, W], van: .6, beeld: 'lichtvlek', plek: () => ({ x: RUINE.x + 3.42, z: RUINE.z + 1.66, h: .9, yaw: 1.12 }), titel: 'Een teken in de toren', zin: 'Alleen als de zon laag staat, zie je het: een hamer en een vis, in de steen gekrast.' },
  { id: 'winterbron', sz: [W, B], van: .1, beeld: 'bron', blijft: true, plek: (R, r) => een([{ x: 9, z: -4 }, { x: -24, z: 1 }], r), titel: 'Water uit de grond', zin: 'Door de regen welt er water op tussen de stenen.' },
  { id: 'sporen', sz: [W], beeld: 'sporen', plek: (R, r) => een([{ x: 38, z: -16 }, { x: -44, z: -6 }], r), titel: 'Pootafdrukken', zin: 'Een vos is hier vannacht gepasseerd. Het spoor stopt bij een hol.' },
  { id: 'wildeolijf', sz: [B, G], beeld: 'olijf', blijft: true, plek: (R, r) => een([{ x: 68, z: 8 }, { x: -18, z: 48 }], r), titel: 'Een wilde olijf', zin: 'Kleine witte bloemen, een kromme stam. Hij staat hier al heel lang.' },
  { id: 'zwerm', sz: [B], van: .15, beeld: 'zwerm', plek: (R, r) => { const b = boomBij(-28 + r() * 10, -20); return { x: b.x, z: b.z, h: 2.4 }; }, titel: 'Een zwerm bijen', zin: 'Een zoemende tros aan een tak. Ze zoeken een huis.', gevolg: 'Honing: bijna een halve plank eten erbij.' },
  { id: 'dolfijn', sz: [O], van: .35, tot: .9, beeld: 'dolfijn', plek: () => ({ x: -14, z: 90, zee: true }), titel: 'Rug in het water', zin: 'Eén dolfijn, twee, drie. Ze volgen de vissers.' },
  { id: 'uitzicht', sz: [Z, D], beeld: 'zitter', plek: () => ({ x: -18, z: 57, yaw: 2.7 }), titel: 'Iemand kijkt naar de zee', zin: 'Elke avond dezelfde plek. Wachten op een zeil.', gevolg: 'Je kan een zitstam zetten, waar je wil.' },
  { id: 'schildpad', sz: [O, D], van: .1, beeld: 'schildpad', plek: (R, r) => een([{ x: 4, z: 50 }, { x: -22, z: 46 }], r), titel: 'Een schildpad', zin: 'Ze steekt het veld over. Ze heeft geen haast.' },
  { id: 'vuurvlieg', sz: [O], van: .7, beeld: 'vuurvlieg', plek: (R, r) => een([{ x: 38, z: 26 }, { x: 34, z: 44 }], r), titel: 'Lichtjes boven het gras', zin: 'Bij de beek dansen vuurvliegjes. Alleen op warme avonden.' },
  // --- door wat jullie bouwden ---
  { id: 'zeil', sz: [Z], beeld: 'zeil', blijft: false, plek: () => ({ x: 30, z: kust(30) - 1.5 }), titel: 'Een aangespoeld zeil', zin: 'De storm nam het mee, de zee bracht het terug. Er zit een scheur in.' },
  { id: 'ringen', sz: [Z, W], van: .1, beeld: 'ringen', plek: R => R.omgevallen && { x: R.valboom.x, z: R.valboom.z }, titel: 'De ringen van de boom', zin: 'Een ring per jaar. De bouwers telden er negentig. De oude boom ernaast is veel ouder.' },
  { id: 'scherf', sz: [G, O, D, Z, W, B], beeld: 'scherf', plek: R => { const p = bezig(R, 'kuil', 'moes', 'akker', 'dieper', 'geul')[0]; if (!p) return null; const [x, z] = midden(p); return { x: x + 1.4, z: z + 1.3 }; }, titel: 'Een scherf in de aarde', zin: 'Bij het graven kwam een stuk van een kruik boven, met een geschilderde golf.' },
  { id: 'hand', sz: [Z, W, B], beeld: 'hand', plek: R => { const p = af(R, 'hut').filter(p => p.klaar === R.nu)[0]; if (!p) return null; const [x, z] = wereld(p.vorm, -1.5, SOORTEN.hut.b / 2 + .16); return { x, z, h: 1.05, hoek: p.vorm.hoek, yaw: p.vorm.hoek }; }, titel: 'Een kleine hand', zin: 'Iemand heeft een hand in de natte leem geduwd. Die blijft daar nu.' },
  { id: 'geitzeil', sz: [O, D], van: .08, tot: .48, beeld: 'geit', plek: R => { const p = af(R, 'afdak')[0]; if (!p) return null; const [x, z] = wereld(p.vorm, 0, .9); return { x, z, h: 1.75 }; }, titel: 'Geit op het slaapzeil', zin: 'Niemand weet hoe ze daar geraakt is. Het zeil houdt het nog net.' },
  { id: 'zwaluw', sz: [B], beeld: 'nest', plek: R => { const p = af(R, 'hut').filter(p => p.klaar < R.nu)[0]; if (!p) return null; const [x, z] = wereld(p.vorm, -1.4, SOORTEN.hut.b / 2 + .3); return { x, z, h: 1.7, yaw: p.vorm.hoek }; }, titel: 'Een nest onder het riet', zin: 'Zwaluwen hebben de hut goedgekeurd.' },
  { id: 'kruik', sz: [W], van: .1, beeld: 'kruik', plek: R => { const p = af(R, 'hut')[0]; if (!p) return null; const [x, z] = wereld(p.vorm, 1.9, SOORTEN.hut.b / 2 + .8); return { x, z, yaw: p.vorm.hoek }; }, titel: 'Een kruik onder de dakrand', zin: 'Het water loopt van het riet recht in de kruik. Ze zit al vol.' },
  { id: 'spoorpad', sz: [G, O, D, Z, W, B], van: .4, beeld: 'spoor', plek: R => { let c = -1, m = .75; for (let i = 0; i < R.net.slijt.length; i++) if (R.net.slijt[i] > m) { const x = X0 + (i % NX) * STAP, z = Z0 + ((i / NX) | 0) * STAP; if (Math.hypot(x - R.kamp.x, z - R.kamp.z) > 13) { m = R.net.slijt[i]; c = i; } } return c < 0 ? null : { x: X0 + (c % NX) * STAP, z: Z0 + ((c / NX) | 0) * STAP }; }, titel: 'Een pad dat niemand legde', zin: 'Zo vaak gelopen dat het gras weg is. De voeten kozen de weg zelf.' },
  { id: 'vogelschrik', sz: [W, B], beeld: 'vogelschrik', plek: R => { const p = af(R, 'akker')[0]; return p && { x: p.vorm.x, z: p.vorm.z }; }, titel: 'Een man van stro', zin: 'Hij draagt de hoed van de visser. De visser weet het nog niet.' },
  { id: 'vlieger', sz: [Z, B], van: .2, beeld: 'vlieger', plek: () => ({ x: STRAND.x + 14, z: STRAND.z - 3, h: 9 }), titel: 'Een vlieger', zin: 'Gemaakt van riet en een oud hemd. De wind doet de rest.' },
  { id: 'verhaal', sz: [W], van: .15, beeld: 'verteller', plek: R => ({ x: R.vuur.x + 1.6, z: R.vuur.z + .6 }), titel: 'Een verhaal over water', zin: '“Waar in de zomer groen staat, daar moet je graven,” zegt de oudste. “Mijn moeder vond er zo drie.”' },
];
export const LAND = VONDSTEN.findIndex(v => v.id === 'zeil'); // vanaf hier: details die uit het kamp zelf ontstaan
export const vondst = id => VONDSTEN.find(v => v.id === id);
