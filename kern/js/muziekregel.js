/* DE MUZIEK PER SFEER, alle keuzes op één plek. De basis is altijd de muziek die Thomas koos (24 december): lage strijkers, ney en qanun met lange stiltes, geknipt in negen zwellingen (z1 tot z9).
   Alles staat op dezelfde grondtoon, mi mol. Daardoor past elk thema op elk ander en kan het ene ongemerkt in het andere overgaan.
   Nooit twee stemmen door elkaar: een instrument speelt pas als de zwelling zelf zwijgt of enkel nog uitklinkt.

   PER THEMA
   basis     hoe vaak elke zwelling voorkomt (0 of weg = nooit). z1, z2, z5, z8 = enkel de lage toon; z3, z4, z6, z7, z9 = met de dalende melodie.
   om        seconden tussen twee zwellingen
   v         sterkte van de basis (1 = zoals gekozen)
   solo      welke instrumenten er af en toe bij komen: i = instrument, om = seconden tussen twee frases, hoog = welke mi mol de grondtoon van de frase is (39, 51, 63 = laag, midden, hoog),
             frases = tonen in halve tonen boven de grondtoon, tel = seconden per toon, v = sterkte, echo = hoeveel procent kans dat iemand in de verte antwoordt, kans = hoe vaak dit instrument gekozen wordt
   speel     zoveel seconden is er muziek, zwijg = daarna zoveel seconden niets
   dof       hoogste tonen in Hz: lager is warmer en verder weg */
/* één knop voor alles: 1 = zoals hieronder, 2 = dubbel zo vaak een instrument, .5 = half zo vaak. En hoe luid de muziek is in het spel (LUFS, dichter bij 0 is luider). */
export const VAAK = 1, MUZIEKPEIL = -33;

export const THEMA = {
  // het eerste licht en het plannen: de gekozen muziek zoals ze is
  ochtend: { basis: { z1: 2, z2: 2, z3: 1, z4: 2, z5: 2, z6: 1, z7: 1, z9: 2 }, om: [20, 34], v: 1, solo: [], speel: [100, 150], zwijg: [35, 70], dof: 9000 },
  // aankomst en zee: wijd, de ney klimt naar de grondtoon
  zee: { basis: { z1: 3, z2: 3, z5: 2, z4: 1 }, om: [18, 30], v: 1, dof: 9000, speel: [110, 160], zwijg: [15, 30],
    solo: [{ i: 'ney', om: [22, 40], hoog: 63, tel: [2.6, 4.2], v: .8, echo: .15, frases: [[-5, 0], [-5, -2, 0], [0, 3, 2, 0], [-5, 0, 2], [3, 2, -2, 0]] }] },
  // werken overdag: lichter, met de grote terts; de cetera tokkelt een paar tonen en laat ze staan
  werk: { basis: { z2: 2, z5: 2, z8: 2 }, om: [26, 44], v: .7, dof: 8000, speel: [70, 110], zwijg: [50, 90],
    solo: [{ i: 'cetera', om: [18, 38], hoog: 63, tel: [.7, 1.5], v: .75, frases: [[0, 4, 2], [-5, -3, 0], [4, 2, 0], [-5, 0, 2, 4], [2, 0, -3, -5], [7, 5, 4, 0]] }] },
  // op verkenning: de herdersfluit, en soms een antwoord van de overkant van het dal
  tocht: { basis: { z1: 1, z5: 3, z8: 2 }, om: [28, 46], v: .7, dof: 9000, speel: [80, 120], zwijg: [35, 60],
    solo: [{ i: 'pifana', om: [20, 38], hoog: 63, tel: [1.2, 2.2], v: .65, echo: .55, frases: [[0, 2, 5], [5, 2, 0], [-2, 0, 2, 0], [7, 5, 2], [0, 5, 3, 2], [2, -2, 0]] }] },
  // avond bij het vuur: oud, laag en traag, in de Arabische toonladder hijaz (kleine stap, grote stap)
  vuur: { basis: { z1: 2, z2: 2, z5: 2, z3: 1, z8: 1 }, om: [22, 36], v: .85, dof: 5500, speel: [110, 170], zwijg: [25, 50],
    solo: [{ i: 'oud', kans: 5, om: [18, 36], hoog: 51, tel: [1.1, 2.3], v: .9, frases: [[0, 1, 0], [4, 1, 0], [0, -2, -5], [-5, -2, 0], [7, 5, 4, 1, 0], [1, 4, 5, 4], [0, -5]] },
      { i: 'ney', kans: 1, om: [26, 40], hoog: 63, tel: [2.6, 4], v: .45, frases: [[-5, -4, -5], [0, 1, 0]] }] },
  // winter: bijna niets. Een lage gamba, een enkele heldere snaar, lange stiltes
  winter: { basis: { z1: 3, z5: 1 }, om: [36, 60], v: .75, dof: 6500, speel: [90, 140], zwijg: [50, 90],
    solo: [{ i: 'gamba', kans: 2, om: [30, 55], hoog: 51, tel: [3.6, 5.2], v: .6, frases: [[0], [-5], [-2, -5], [3, 2], [0, -2]] }, { i: 'qanun', kans: 2, om: [24, 48], hoog: 63, tel: [1.8, 3], v: .5, frases: [[7], [0], [7, 3], [10, 7]] }] },
  // dorpsraad: stemmen zonder woorden in open kwinten, plechtig maar klein
  raad: { basis: { z2: 2, z5: 2, z8: 1 }, om: [24, 38], v: .8, dof: 6000, speel: [100, 150], zwijg: [25, 45],
    solo: [{ i: 'stem', kans: 3, om: [20, 36], hoog: 51, tel: [4, 5.5], v: .6, kwint: 1, frases: [[0], [-2, 0], [0, -2], [-5, 0], [-7, -5]] }, { i: 'cetera', kans: 2, om: [18, 32], hoog: 63, tel: [.9, 1.7], v: .6, frases: [[0, -5], [7, 5, 0], [-5, -2, 0]] }] },
  // afscheid, een gezin vertrekt: de gamba daalt telkens naar de grondtoon, de ney blijft hangen
  afscheid: { basis: { z3: 1, z4: 2, z7: 1, z9: 2, z2: 2 }, om: [22, 34], v: .9, dof: 7000, speel: [120, 180], zwijg: [20, 35],
    solo: [{ i: 'gamba', kans: 3, om: [22, 38], hoog: 63, tel: [2.4, 3.8], v: .7, frases: [[3, 1, 0], [3, 0, -2, -5], [7, 5, 3], [1, 0, -5], [0, -2, -4, -5]] }, { i: 'ney', kans: 2, om: [24, 42], hoog: 63, tel: [3, 4.6], v: .55, frases: [[3, 1, 0], [-2, -5]] }] },
  // storm: slaat plots om. Trillende lage strijkers en af en toe een zware slag, geen melodie
  storm: { plots: 1, basis: {}, om: [30, 40], v: 1, dof: 7000, speel: [200, 300], zwijg: [4, 8],
    solo: [{ i: 'onrust', kans: 3, om: [7, 12], hoog: 39, tel: [9, 12], v: .85, frases: [[0], [1], [-5], [0], [-2]] }, { i: 'trom', kans: 2, om: [3, 9], hoog: 39, tel: [1.4, 3], v: .9, frases: [[0], [0, 0], [-2]] }] },
};
/* wat er bij een plotse ommeslag meteen klinkt, en hoeveel seconden stilte er na de storm valt */
export const PLOTS = { weg: .35, slag: [['trom', 39, 1], ['onrust', 39, 1]], daarna: 9 };
/* zachte overgang: het oude klinkt uit; na zoveel seconden komt de eerste zwelling, daarna het instrument */
export const ZACHT = { basis: [3, 7], solo: [9, 16] };
/* waar elk instrument staat (links -1, rechts 1), hoeveel galm het krijgt, en hoe luid het is naast de basis */
export const PLAATS = { oud: [-.18, .3, 1], ney: [.25, .55, .8], cetera: [.2, .35, .9], pifana: [-.3, .6, .75], gamba: [-.1, .4, .9], stem: [0, .5, .8], qanun: [.3, .5, .7], trom: [0, .35, 1.3], onrust: [0, .25, 1.1] };
