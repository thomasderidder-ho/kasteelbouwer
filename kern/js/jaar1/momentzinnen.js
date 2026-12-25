import { vondst } from '../../../ronde/js/vondsten.js'; import { gesteenteOp } from '../rots.js'; import { inhoud } from './model/rotsvond.js';
/* Jaar 1: wat er gezegd wordt op een sleutelmoment. Elke zin klinkt enkel daar, uit de mond van wie het meemaakt; de Nederlandse tekst op het scherm blijft zoals hij is.
   Thomas, 24-12-2026: "Sleutelmomenten, bijvoorbeeld verkenners ontdekken iets, hebben hun eigen Corsicaanse tekst."
   MOMENT[naam] = { nl: wat er gebeurt, zin: [[wie, Corsicaans], ...] }. wie = 0 tot 11 bewoner, 12 tot 16 kind (12, 13, 14 en 15, 16 zijn de twee groepjes).
   Zelf geschreven, spelling nagekeken met een woordenlijst, NIET door een Corsicaan. Geen zin noemt een plaatsnaam, een windrichting of een getal dat enkel op dit eiland klopt:
   vindt men op een ander eiland iets wat hier niet staat, dan klinkt 'vind' of 'vondst'. Wanneer een moment er is: momenten.js. De opnames: stemlijst.js. */
const m = (nl, ...zin) => ({ nl, zin });
export const MOMENT = {
  /* de aankomst */
  land: m('Vanaf het schip zien ze land', [2, 'Eccu la. A terra.'], [6, 'Terra! Vecu a terra!'], [1, 'Guardate, ci hè una spiaghja!']),
  strand: m('De eersten stappen aan land', [0, 'À a fine. Terra ferma.'], [8, 'Hè fredda, l\'acqua! Curaghju!'], [2, 'Ringraziemu à Diu, ci simu.']),
  schipweg: m('Het schip vaart weg', [2, 'Addiu! À l\'annu chì vene!'], [4, 'Si ne và. Avà simu soli.'], [10, 'Bon viaghju! Vultate!']),
  verte: m('De verkenners zien in de verte een grote boom', [11, 'Guarda, culandi! Un arburu tamantu.'], [10, 'Vecu un arburu grande. Andemu à vede.'], [11, 'Dà quella parte. U vedi ancu tù?']),
  boom: m('Ze staan onder een oude boom: een plek voor het kamp', [11, 'Chì arburu! Quantu anni averà?'], [10, 'Quì si stà bè. Guarda chì ombra.'], [11, 'Un altru! Hè ancu più vechju.'], [10, 'Ferma ti. Quì ci si pò dorme.']),
  kiezen: m('Alle plekken zijn bekend: nu kan je kiezen', [10, 'Eccu l\'ultimu. Avà ci vole à sceglie.'], [11, 'Allora? Quale hè u più bellu?']),
  kamp: m('De plek voor het kamp is gekozen', [2, 'Allora hè quì. Quì fermemu.'], [1, 'Pusate tuttu. Simu ghjunti.'], [3, 'Hè un bon locu, ancu per e bestie.']),
  vuur: m('De eerste avond bij het eigen vuur', [2, 'U nostru primu focu. Ùn lu lasciate spegne.'], [5, 'Avvicinate vi, hè caldu.'], [7, 'Stanotte durmimu quì. In casa nostra.']),
  /* wat de verkenners en de herder vinden */
  riet: m('De verkenners vinden riet', [11, 'Canne! Guarda quante canne!'], [10, 'Cù queste facemu i tetti.'], [11, 'Taglia ne una. Vedi? Hè dritta è forte.']),
  steen: m('De verkenners vinden losse stenen', [11, 'Petre, quante ne voli!'], [10, 'Piglia questa, hè bella piatta.'], [11, 'Quì ci hè petra per centu muri.']),
  inham: m('De verkenners vinden een plek vol vis', [10, 'Pesci! L\'acqua hè piena di pesci!'], [11, 'Guarda sottu à u scogliu. Ùn ti move.'], [10, 'Quessa, a dimu à i piscadori!']),
  dal: m('De verkenners vinden een dal waar een dorp kan komen', [11, 'Guarda chì valle. Quì, un ghjornu, ci seranu e case.'], [10, 'Senti a terra. Hè grassa, hè bona.'], [11, 'Quì ci si pò fà un paese.']),
  rug: m('De verkenners vinden een heuvel waar een dorp kan komen', [11, 'Da quì si vede tuttu!'], [10, 'Quassù ùn ci tocca nimu.'], [11, 'Chì vista. Quì vogliu una finestra.']),
  grot: m('De verkenners vinden een grot', [11, 'Una grotta! Dammi u lume.'], [10, 'O! Ci hè qualchissia?'], [11, 'Pianu. Senti cum\'ellu risponde.']),
  leem: m('De herder vindt drie geiten, in de leem', [3, 'Eccu vi quì! Tutte in u fangu!'], [3, 'Chì fangu. Tene cum\'è a colla.'], [3, 'Fora da culà, aiò! Brutte bestie.']),
  kastanjes: m('De herder vindt de andere geiten, onder kastanjebomen', [3, 'Castagni! Brave, brave.'], [3, 'Eccu l\'altre. È guarda duve m\'anu purtatu.'], [3, 'Quist\'auturnu avemu e castagne.']),
  vind: m('Ze vinden iets anders, op een ander eiland', [11, 'Vene à vede! Aghju trovu qualcosa!'], [10, 'Quessa, a ci vole à cuntà à l\'altri.'], [11, 'Aspetta. Chì hè, questu?'], [3, 'Tè, è questu? Ùn l\'avia mai vistu.']),
  /* de eerste keer dat iets af is */
  weide: m('De omheining voor de geiten staat', [3, 'Avà ùn scappate più, eh?'], [4, 'Chjosu! Avà cunta le.']),
  afdak: m('Het eerste slaapzeil hangt', [0, 'Hè pocu, ma hè un tettu.'], [7, 'Stasera si dorme à l\'asciuttu.']),
  kuil: m('Er staat water in de waterkuil', [6, 'L\'acqua! Esce l\'acqua!'], [9, 'Assaghja la. Hè dolce.'], [8, 'Avà ùn ci vole più à marchjà tantu.']),
  rek: m('Het voorraadrek staat', [9, 'Quì i topi ùn ci ghjunghjenu.'], [1, 'Avà a robba stà à l\'asciuttu.']),
  schaduw: m('Het schaduwzeil hangt', [1, 'Ombra, à a fine!'], [5, 'Vene quì sottu, chì si stà bè.']),
  muur: m('Het eerste muurtje staat', [6, 'Petra nantu à petra. Questu tene.'], [8, 'Avà u ventu pò soffià quant\'ellu vole.']),
  hooi: m('Het hooi is binnen', [3, 'U fenu hè seccu. E bestie ringrazianu.'], [5, 'Chì odore, u fenu novu.']),
  hut: m('De eerste hut is af', [7, 'Hè fatta! Entrite, entrite!'], [6, 'Tocca u muru. Tene.'], [5, 'Una porta. Avemu una porta!']),
  akker: m('Het zaad zit in de grond', [9, 'Avà tocca à l\'acqua.'], [1, 'Dormi, granu, dormi.'], [2, 'Hè fattu. Ci vole solu à aspettà.']),
  moes: m('Het zomerveld is gezaaid', [9, 'Eccu lu, u nostru primu campu.'], [4, 'Avà ci vole à fà a guardia à l\'acelli.']),
  oogst: m('De oogst is binnen', [9, 'Hè tuttu in casa! Tuttu!'], [0, 'Guarda sti sacchi, sò pieni!'], [4, 'Quist\'annu ci hè u pane.']),
  geul: m('De geul voert het water weg', [7, 'Guarda, l\'acqua corre per fora.'], [0, 'Avà pò piove.']),
  bank: m('De eerste zitbank staat', [2, 'Oh. Avà mi possu pusà.'], [0, 'Posa ti un pocu. Guarda.']),
  kring: m('Rond het vuur heeft iedereen een plaats', [2, 'Un postu per ognunu. Cusì mi piace.'], [4, 'Eccu, avà simu un paese.']),
  palen: m('De palen voor het dorp liggen klaar', [6, 'Questi sò per e case.'], [8, 'Dritti cum\'è candele, guarda.']),
  /* bos en weer */
  boomkap: m('Er wordt een grote boom geveld', [8, 'Attenti! Casca!'], [6, 'Alluntanate vi! Vene ghjò!'], [7, 'Lascia! Lascia, chì casca!']),
  voorstorm: m('De lucht wordt zwart, de storm komt eraan', [2, 'I mo ossi a dicenu: vene a timpesta.'], [9, 'Senti? L\'acelli ùn cantanu più.'], [0, 'U celu hè neru. Aiò, prestu!']),
  storm: m('De storm breekt los', [6, 'Eccu la! Tenite e tele!'], [1, 'I zitelli! Pigliate i zitelli!']),
  zeilweg: m('Een zeil waait weg', [7, 'A tela! Si ne và a tela!'], [0, 'Lascia la! Lascia la andà!']),
  boomvalt: m('De grote boom valt om', [3, 'L\'arburu! Fughjite!'], [8, 'Hè cascatu! Hè cascatu l\'arburu!']),
  nastorm: m('De storm is voorbij', [2, 'Hè passata. Simu tutti quì?'], [4, 'Cuntemu ci. Unu, dui, trè...'], [1, 'Respira. Hè finita.']),
  geitweg: m('De geiten zijn weg', [3, 'E capre! Induve sò e capre?'], [3, 'Chjosu apertu, è mancu una capra.'], [5, 'Sò scappate! Tutte!']),
  geitthuis: m('De geiten zijn terug', [3, 'In casa, aiò, in casa!'], [5, 'Eccu vi, birbante!'], [3, 'Ci sò tutte. Ùn ne manca una.']),
  regen: m('De eerste regen na de droge zomer', [9, 'L\'acqua! À a fine, l\'acqua!'], [3, 'Senti cum\'ella beie, a terra.'], [10, 'Piove! Piove, o ghjente!']),
  sneeuw: m('De eerste sneeuw', [11, 'Neva! Guardate, neva!'], [2, 'Chì silenziu, sottu à a neve.'], [1, 'Hè tuttu biancu. Copri ti bè.']),
  bloei: m('De eerste bloemen na de winter', [5, 'Guardate! U primu fiore!'], [1, 'L\'invernu hè finitu. L\'avemu fatta.']),
  /* als het moeilijk gaat */
  ziek: m('Er wordt iemand ziek', [2, 'Ùn stà micca bè. Fate scaldà l\'acqua.'], [11, 'Hà a frebba. Ci vole una cuperta.'], [4, 'Pianu, pianu. Lascia dorme.']),
  beter: m('Wie ziek was, is weer beter', [2, 'Eccu ti in pedi! Chì piacè.'], [11, 'Hai torna i culori in faccia.']),
  honger: m('Het eten is op', [9, 'Ùn ci hè più nunda in a pignatta.'], [0, 'U saccu hè viotu.'], [4, 'Per i zitelli prima. Noi aspettemu.']),
  vertrek: m('Een gezin vertrekt met de boot', [6, 'Ùn vi scurdate di noi.'], [3, 'Andate cù Diu, amichi.'], [9, 'À prestu, amichi. À prestu.']),
  /* de raad */
  raad: m('De raad begint', [2, 'Pusate, pusate. Avemu da parlà.'], [4, 'Hè passatu un annu. Avà ci vole à sceglie.'], [6, 'Ognunu dice a soia, è nimu grida.']),
  blijven: m('De raad kiest: we blijven hier', [2, 'Allora fermemu. Quì hè casa nostra.'], [1, 'Fermemu! Fermemu quì!'], [9, 'Eiu, a sapia. Quì aghju e mo radiche.']),
  verhuizen: m('De raad kiest een andere plek', [2, 'Allora hè decisa. Dumane partimu.'], [3, 'Andemu. Ma tutti inseme.'], [1, 'Un locu novu. Pigliate u focu cun voi.']),
  mislukt: m('Het lukte niet: iedereen gaat mee met het schip', [2, 'Avemu fattu ciò chì pudiamu.'], [1, 'Andemu, zitelli. Ùn vi vultate.']),
  /* wat de kinderen vinden */
  schelp: m('Schelpen in een rots', [12, 'Una cunchiglia, in a petra!'], [15, 'Cum\'ella hè ghjunta quì?']),
  wilgeit: m('Een wilde geit op haar pad', [13, 'Zitti! Una capra salvatica!'], [16, 'Induve và? Andemu li appressu!']),
  meerpaal: m('Een oude paal voor schepen', [14, 'Quì ci era una barca, a sò!'], [15, 'Chì hà messu stu palu?']),
  raapsteen: m('Een kapotte muur onder de struiken', [12, 'Ci hè un muru, sottu à l\'erba!'], [16, 'Quì ci era una casa!']),
  kraanvogels: m('Kraanvogels rusten uit', [13, 'Guarda chì acelli grandi!'], [15, 'Pianu, chì volanu!']),
  paddenstoel: m('Een kring paddenstoelen', [14, 'Funghi! Tutti in tondu!'], [15, 'Quì ballanu e fate.']),
  licht: m('Een teken in de muur, bij laag licht', [13, 'Un pesce! Un pesce nantu à u muru!'], [16, 'U vedi? Avà, cù u sole!']),
  winterbron: m('Er komt water uit de grond', [12, 'L\'acqua esce da a terra!'], [15, 'Beie, beie, hè fresca!']),
  sporen: m('Pootafdrukken van een vos', [14, 'Quessa hè una volpe.'], [16, 'Hè passata quì, stanotte!']),
  wildeolijf: m('Een heel oude olijfboom', [13, 'Hè più vechju chè babbone!'], [15, 'Hà i fiori chjuchi chjuchi.']),
  zwerm: m('Een zwerm bijen aan een tak', [12, 'Ape! Millaie d\'ape!'], [16, 'Pianu! Sò l\'ape!']),
  dolfijn: m('Dolfijnen', [13, 'I delfini! Eccu li!'], [15, 'Salta! Salta torna!']),
  uitzicht: m('Iemand kijkt naar de zee', [14, 'Chì aspetta, quellu?'], [16, 'Vede qualcosa, eiu nò.']),
  schildpad: m('Een schildpad', [12, 'Una cuppulata! Chì lenta!'], [15, 'Porta a so casa nantu à e spalle!']),
  vuurvlieg: m('Vuurvliegjes bij de beek', [13, 'Stelle! Stelle chì volanu!'], [15, 'Ne aghju una in manu!']),
  zeil: m('Een aangespoeld zeil', [14, 'A nostra tela! Hè turnata!'], [16, 'Aiutate mi, chì pesa!']),
  ringen: m('De ringen van de omgevallen boom', [12, 'Unu, dui, trè... sò troppi!'], [16, 'Era vechju, vechju, vechju.']),
  scherf: m('Een oude scherf in de grond', [13, 'Ci hè u mare, dipintu!'], [16, 'Hè rottu, ma hè bellu.']),
  hand: m('Een kinderhand in de leem', [14, 'Hè a to manu! Sì statu tù!'], [15, 'Hè a meia! A mo manu!']),
  geitzeil: m('Een geit op het slaapzeil', [12, 'A capra hè nantu à u tettu!'], [16, 'Fala, scema! Fala!']),
  zwaluw: m('Een zwaluwnest onder het dak', [13, 'E rundinelle! Ci anu fattu u nidu!'], [15, 'Sentu i chjuchi!']),
  kruik: m('Een kruik vol regenwater', [14, 'Hè piena sin\'à l\'orlu!'], [15, 'Ping, ping, ping. Senti?']),
  spoorpad: m('Er is een pad ontstaan', [12, 'Guarda, avemu fattu un chjassu!'], [16, 'L\'erba hè sparita!']),
  vogelschrik: m('Een vogelschrik', [13, 'Bonghjornu, sgiò Paglia!'], [16, 'Mi facia paura, à mè!']),
  vlieger: m('Een vlieger', [14, 'Vola! Vola! Tene u filu!'], [15, 'Più altu! Più altu!']),
  verhaal: m('De oudste vertelt', [12, 'Zitti, chì conta!'], [15, 'È dopu? È dopu?']),
  vondst: m('De kinderen vinden iets anders', [12, 'Venite à vede! Prestu!'], [13, 'Chì hè, questu?'], [14, 'L\'aghju vistu prima eiu!'], [15, 'Oh! Guarda quì!'], [16, 'Aghju trovu qualcosa!']),
  schat: m('Een schat voor op de plank', [12, 'Quessa, a tengu.'], [13, 'Metti la cù l\'altre.'], [14, 'Hè u più bellu di tutti.'], [15, 'Hè u mo tisoru.'], [16, 'Ùn la rompe micca, eh!']),
  buit: m('De kinderen brengen iets nuttigs mee', [12, 'Mamma! Guarda ciò chì avemu!'], [13, 'Ci n\'hè ancu, culà.'], [14, 'U sacchettu hè pienu!'], [15, 'Aghju aiutatu ancu eiu!'], [16, 'Pesa! Piglia, piglia!']),
};

/* wat er in de rots zit, hangt af van het gesteente: schelpen enkel waar de bodem ooit zeebodem was (kalk en zandsteen). Zie model/rotsvond.js */
const KRISTAL = m('Kristallen in een rots', [12, 'Una petra chì luce!'], [15, 'Da induve vene?']), ROTSWOORD = {
  ader: { titel: 'Kristallen in de rots', zin: 'Door deze rots loopt een witte streep. In een holte zitten kristallen met zes kanten.', weet: 'Heet water vulde een barst in de rots. Toen het heel traag afkoelde, groeide er kwarts.' },
  lens: { titel: 'Een witte laag in de rots', zin: 'Tussen de grijze platen zit een dikke, witte laag met kleine kristallen.', weet: 'De witte steen is kwarts. Hij is veel harder dan de lei eromheen.' },
  holte: { titel: 'Kristallen in de lava', zin: 'Deze rots was ooit vloeibaar. In de gaten zitten kleine, witte kristallen.', weet: 'De gaten waren bellen gas. Toen de lava hard werd, bleven ze leeg achter.' } }[inhoud(gesteenteOp(0, 0))];
if (ROTSWOORD) { Object.assign(vondst('schelp'), ROTSWOORD); MOMENT.schelp = KRISTAL; }
