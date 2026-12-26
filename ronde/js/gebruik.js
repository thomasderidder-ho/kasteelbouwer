// Gebruiken: wat mensen in elk seizoen anders doen als ze niet moeten werken. Eén regel per seizoen (0 = Grastijd tot 5 = Bloeitijd). Verandert niets aan opbrengst, bouw of vondsten.
//   veld    zo ver van het vuur spelen de kinderen hoogstens (m)
//   dwaal   zo ver gaan kinderen uit zichzelf op zoek naar iets bijzonders (m)
//   spelen  welke spelletjes, elk evenveel kans; wie twee keer voorkomt, komt vaker. 'warm' = op een kluit bij het vuur, 'bal' = sneeuwballen,
//           'bikkel' = zittend met steentjes, 'buik' = op de buik bij elkaar, 'kijk' = gehurkt iets bestuderen, 'uitkijk' = staand op een hoog plekje. Tikkertje is het enige spel waarbij ze rennen: weinig in de hitte
//   dicht   hoe dicht mensen 's avonds bij elkaar en bij het vuur zitten (1 = gewoon)
//   kring   hoeveel volwassenen bij het eerste licht al rond het vuur zitten; kluit = de kinderen ook, dicht tegen elkaar
// Waarom: in de winter is het vuur de enige warme en lichte plek. Bruegel, De jagers in de sneeuw (1565): vier mensen en een kind op een kluit rond één vuur, de rest speelt op het ijs vlakbij. De volkstelling te Bethlehem (1566): iedereen drumt samen tegen het huis, kinderen sleeën en gooien tussen de volwassenen.
// Bij volkeren zonder kunstlicht begint de slaap gemiddeld 3,3 uur na zonsondergang en is de nacht in de winter bijna een uur langer (Yetish 2015, PMC4720388).
// Welk spel in welk seizoen en alle afstanden: eigen keuze.
export const GEBRUIK = [
  { veld: 22, dwaal: 999, spelen: ['tik', 'stok', 'geit', 'zand', 'kijk', 'bikkel', 'buik', 'uitkijk'], dicht: 1, kring: 3 },
  { veld: 26, dwaal: 999, spelen: ['tik', 'stok', 'zand', 'tik', 'kijk', 'buik', 'bikkel', 'uitkijk'], dicht: 1.12, kring: 2 },
  { veld: 26, dwaal: 999, spelen: ['zand', 'stok', 'geit', 'buik', 'bikkel', 'kijk', 'buik'], dicht: 1.12, kring: 2 },
  { veld: 18, dwaal: 999, spelen: ['stok', 'geit', 'zand', 'tik', 'kijk', 'bikkel', 'uitkijk'], dicht: .95, kring: 4 },
  { veld: 10, dwaal: 30, spelen: ['warm', 'bal', 'warm', 'tik', 'warm', 'kijk'], dicht: .84, kring: 6, kluit: true },
  { veld: 14, dwaal: 60, spelen: ['tik', 'geit', 'stok', 'kijk', 'uitkijk', 'bikkel'], dicht: .92, kring: 3 },
];
export const gebruik = R => GEBRUIK[R.sz];
