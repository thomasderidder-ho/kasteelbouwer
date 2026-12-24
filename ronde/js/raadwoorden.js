// Wat de gezinnen op de raad zeggen en wat de speler kan beloven. Kort en gewoon: voor spelers van 9 tot 12 jaar.
// WENS[zorg] = wat een gezin wil, voor er een plek gekozen is.
export const WENS = { water: 'Wij willen water dichtbij.', wind: 'Wij willen uit de wind wonen.', grond: 'Wij willen goede grond.', koelte: 'Wij willen schaduw.', plaats: 'Wij willen plaats voor meer huizen.', zee: 'Wij willen dicht bij zee wonen.', droog: 'Wij willen droge grond.' };
// KORT[plek][zorg][oordeel] = de eerste reactie boven het gezin. Hoogstens zes woorden.
export const KORT = {
  kamp: { water: ['Hier is te weinig water.', 'Water? Net genoeg.', 'Hier is genoeg water!'], wind: ['Het waait hier veel te hard!', 'Er is wind. Het gaat.', 'Hier staan we uit de wind.'], grond: ['Hier groeit bijna niets.', 'De grond is niet zo goed.', 'Hier groeit alles!'], koelte: ['Er is geen schaduw.', 'Eén boom geeft te weinig schaduw.', 'Hier is het koel.'], plaats: ['Hier is geen plaats.', 'Er is plaats, maar niet veel.', 'Hier is plaats genoeg.'], zee: ['De zee is te ver.', 'De zee is een eind stappen.', 'De zee is vlakbij!'], droog: ['Hier sliepen we nat.', 'Soms stond hier water.', 'Hier blijft alles droog.'] },
  dal: { water: ['', '', 'De beek is vlakbij!'], wind: ['', 'Het waait er minder, maar nog wat.', ''], grond: ['', '', 'Wat een goede grond!'], koelte: ['', '', 'In het dal is het koel.'], plaats: ['', '', 'Plaats voor veel huizen!'], zee: ['Dan zijn we ver van zee!', '', ''], droog: ['Daar overstroomt de beek!', '', ''] },
  rug: { water: ['Daarboven is geen water!', '', ''], wind: ['', '', 'De oude muren houden wind tegen.'], grond: ['Daar is alleen maar rots.', '', ''], koelte: ['', 'Geen schaduw, wel wat wind.', ''], plaats: ['', 'Tien huizen, meer kan niet.', ''], zee: ['Je ziet de zee. Meer niet.', '', ''], droog: ['', '', 'Regen loopt daar gewoon weg.'] },
};
// VREES: wat ze zeggen als je hen aankijkt. Eerst wat ze dit jaar echt meemaakten, dan waar ze bang voor zijn.
export const VREES = {
  water: R => [R.waterDroog > 20 ? 'In de Droge tijd liepen we ver voor elke kruik water.' : 'In de Droge tijd stond het water heel laag.', 'Wat als het volgend jaar op is?'],
  wind: R => [R.vliegt?.length ? 'De storm blies onze zeilen weg.' : 'Die storm vergeten we nooit.', 'Wij willen een huis dat blijft staan.'],
  grond: R => [R.gezaaid ? 'We zaaiden ons laatste zaad.' : 'Ons zaad is op.', 'Als er niets groeit, hebben we straks honger.'],
  koelte: () => ['In de zomer konden we nergens schuilen voor de zon.', 'De kleinsten werden er ziek van.'],
  plaats: () => ['Straks brengt het schip nieuwe mensen.', 'Waar moeten zij dan wonen?'],
  zee: R => [R.vis > 5 ? 'We aten dit jaar vooral vis. Die vingen wij.' : 'Vissen is wat wij kunnen.', 'Wonen we ver van zee, dan komen we elke dag laat thuis.'],
  droog: R => [R.natGeweest >= 1 ? `We sliepen deze winter ${Math.round(R.natGeweest) > 1 ? `${['', '', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht'][Math.min(8, Math.round(R.natGeweest))]} nachten` : 'een nacht'} op natte grond.` : 'Deze winter was de grond vaak nat.', 'Dat willen we nooit meer.'],
};
// AANBOD: jij = wat je belooft, klaar = tegen wanneer, werk = wat het kost, ruil = wat zij dan doen of aanvaarden, ja = hun antwoord.
// Een plek kan een eigen aanbod hebben: op rots graaf je geen put.
const A = (jij, klaar, werk, ruil, ja, kort) => ({ jij, klaar, werk, ruil, ja, kort });
export const AANBOD = {
  water: { alle: A('We graven een diepe put naast de huizen.', 'voor de Droge tijd', '4 mensen, twee seizoenen lang', 'Tot dan halen ze wel nog water aan de bron.', 'Een eigen put! Dan doen we mee.', 'een diepe put'), rug: A('We hakken een bak uit in de rots. Die loopt vol met regen.', 'voor de Droge tijd', '4 mensen, twee seizoenen lang', 'Tot dan dragen ze wel elke dag water naar boven.', 'Regen opvangen? Slim. We gaan mee!', 'een regenbak in de rots') },
  wind: { alle: A('We bouwen een stenen muur tegen de wind.', 'voor de Wintertijd', '4 mensen, één seizoen lang', 'Ze rapen zelf de stenen op.', 'Een muur! Dan durven we het aan.', 'een muur tegen de wind') },
  grond: { alle: A('We brengen mest en rotte bladeren naar de akker.', 'voor de Zaaitijd', '3 mensen, één seizoen lang', 'Tot dan eten ze wel minder brood.', 'Goed. Volgend jaar groeit er meer!', 'mest op de akker'), rug: A('We bouwen een muurtje en vullen het met goede aarde.', 'voor de Zaaitijd', '4 mensen, twee seizoenen lang', 'Tot dan eten ze wel minder brood.', 'Een akker op de rots! Dat willen we zien.', 'een akker met goede aarde') },
  koelte: { alle: A('We zetten een groot afdak en planten bomen.', 'voor de Droge tijd', '3 mensen, één seizoen lang', 'Ze moeten wel nog jaren op de bomen wachten.', 'Dan zitten we samen in de schaduw!', 'een afdak en jonge bomen') },
  zee: { alle: A('We maken een pad naar zee. Ook de ezel kan erover.', 'voor de Oogsttijd', '3 mensen, één seizoen lang', 'Ze moeten wel elke dag wat verder stappen.', 'Met een goed pad lukt het. We gaan mee!', 'een pad naar zee') },
  droog: { alle: A('We graven een diepe geul rond de huizen.', 'voor de Wintertijd', '3 mensen, één seizoen lang', 'Ze graven zelf mee.', 'Droge voeten! Dan gaan we mee.', 'een diepe geul'), dal: A('We bouwen de huizen hoog en graven een geul voor de beek.', 'voor de Wintertijd', '4 mensen, één seizoen lang', 'Ze graven zelf mee.', 'Hoog en droog. Dan gaan we mee!', 'een geul voor de beek') },
};
export const aanbod = (zorg, plek) => AANBOD[zorg]?.[plek] || AANBOD[zorg]?.alle || null;
export const KLAAR = { goed: ['Hier willen we wonen!', 'Dat wordt mooi.', 'Wij beginnen morgen!', 'Goed gekozen.'], belofte: 'We rekenen op jou.', gaat: 'Goed, we proberen het.', slecht: 'Wij wilden dit niet. We gaan toch mee.', boot: 'Dan nemen wij de boot. Vaarwel.' };
// NEE: waarom de raad nee zegt. BOOT[reden] = waarom een gezin liever vertrekt dan toe te geven: het had dit jaar al genoeg pech (welzijn.js).
export const NEE = { knop: 'De raad zegt nee', twee: 'Twee gezinnen mogen niet tegen zijn. Beloof iets, of kies een andere plek.', weinig: 'Zonder dit gezin zijn we met te weinig.', nooit: 'Hier willen te veel gezinnen niet wonen. Kies een andere plek.' };
export const BOOT = { honger: 'Ze hadden al honger.', dak: 'Ze hadden al geen dak.', nat: 'Ze sliepen al heel de winter nat.' };
export const VRAAG = 'Waar bouwen we ons dorp?';
export const GEEN = 'Meer plaats kan je niet beloven.';
// Op de knop in de ballon: wat je belooft, in één of twee woorden.
const KNOP = { water: { alle: 'een put', rug: 'een regenbak' }, wind: { alle: 'een muur' }, grond: { alle: 'mest', rug: 'een akker' }, koelte: { alle: 'een afdak' }, zee: { alle: 'een pad' }, droog: { alle: 'een geul' } };
export const knopWoord = (zorg, plek) => KNOP[zorg]?.[plek] || KNOP[zorg]?.alle || 'iets';
