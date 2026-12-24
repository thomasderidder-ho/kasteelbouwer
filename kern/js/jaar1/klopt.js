/* Jaar 1: klopt wat er gezegd wordt? Thomas, 24-12-2026: "Stemmen de uitspraken (en hun expressie) overeen met wat er echt gebeurt?"
   Voor elke gewone zin die iets beweert over wat je zou kunnen zien, staat hier wanneer ze waar is. Een zin die hier niet staat, beweert niets (een klacht, een spreuk, een herinnering, een vraag) en mag altijd.
   NOOIT = het beschrevene bestaat niet in het spel: die opname blijft liggen tot het er wel is. Er wordt enkel gelezen in de stand van het spel (R) en bij wie spreekt (w). */
import { regent, natWerk, heeft, open, beekPeil, kuilPeil, STORMUUR } from '../../../ronde/js/jaar.js';
import { isWeg } from '../../../ronde/js/welzijn.js';
const ver = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), NOOIT = () => false;
const vuur = (R, w) => !!R.vuur && ver(w, R.vuur) < 6.5, avond = R => R.fase === 'avond', nat = R => regent(R) > .15, droogweer = R => R.fase !== 'storm' && !nat(R);
/* wie samen aan een bouwwerk staat; soorten = enkel bij deze bouwwerken */
const aan = (w, soorten) => { const p = w.taak?.p; return !!p && w.rol === 'bouw' && !w.zit && ver(w, { x: p.werf[0], z: p.werf[1] }) < 14 && (!soorten || soorten.includes(p.soort)); };
const werk = (R, w, soorten) => aan(w, soorten) || !!w.praatje && aan(w.praatje.met, soorten);
const VELD = ['akker', 'moes', 'oogst'], staat = (R, ...s) => s.some(k => heeft(R, k)), loopt = w => !w.zit && !w.doet;
const L = {};
const zet = (doe, ...zinnen) => { for (const z of zinnen) L[z] = doe; };

/* ---- bestaat niet in jaar 1, of zou een vondst of een voorval zijn dat er niet is ---- */
zet(NOOIT, 'A calce si secca prestu, cù stu sole.', 'Aghju trovu fraule salvatiche, culassù.', 'Aghju trovu una bella petra piatta.', 'Aghju truvatu un ovu, ancu caldu.', 'Aghju vistu un pesciu grande cusì.', 'Aghju fattu una casetta, cù e petre.',
  'Ci ferma farina per dui mesi, forse.', 'E capre anu dui caprettini, nati stamane.', 'Eranu dece stamane, è avà ne vecu ottu.', 'Hè u mumentu di fà seccà i fichi.', 'L\'amanduli sò in fiore, digià.', 'Perchè u mare hè salitu?', 'Stamane aghju vistu una volpe, vicinu à a capanna.');
/* ---- weer en warmte ---- */
zet(R => nat(R), 'Aghju tuttu crosciu, ancu e calze.', 'Metti a pignatta quì sottu, chì cola.', 'Piove dinù. Piove sempre.', 'Serra bè a tela, ch\'ellu entre u ventu.');
zet(R => droogweer(R) && natWerk(R) > 0, 'Chì odore, hè a machja dopu à l\'acqua.', 'Dopu u gattivu tempu u sole luce.');
zet(R => droogweer(R) && !avond(R), 'Bella ghjurnata, eh? Speremu ch\'ella duri.', 'Chì caldu, ùn si pò più.', 'Avà u sole scalda, si pò caccià u mantellu.', 'Ùn avemu micca furia, u sole hè sempre altu.', 'Sole scalda, terra nutrisce.', 'Senti l\'odore, hè a machja chì si sveglia.', 'Mettimu ci à l\'ombra, finu à a sera.', 'Metti lu à l\'ombra, chì u casgiu si guasta.');
zet(R => droogweer(R) && !avond(R) && (R.stormGeweest || R.t < STORMUUR - .12), 'Guarda u celu, mancu un nulu.');
zet(R => !R.stormGeweest && droogweer(R), 'Ùn piove da tantu tempu, a terra hè crepata.');
zet(R => (R.sz === 1 || R.sz === 2) && droogweer(R), 'Bei un pocu d\'acqua, sì tuttu rossu.');
zet(R => R.sz === 2 && !R.stormGeweest && R.t > .3 || R.sz === 3, 'Senti cum\'ellu hè cambiatu u ventu.');
zet(R => R.sz >= 3, 'Aghju freddu à i pedi.', 'I mo pedi sò freddi cum\'è duie petre.', 'Mi dolenu e mani, da u fretu.', 'Aghju durmitu pocu, u ventu hà pichjatu tutta a notte.');
zet(R => R.t < .4, 'A neve si scioglie, l\'acqua fala da tutte e parte.');
zet(R => beekPeil(R) < .4, 'Sò trè ghjorni chì u fiume ùn canta più.', 'Un pocu d\'acqua per ognunu, micca di più.'); zet(R => beekPeil(R) > .8, 'U fiume hè grossu, nimu ci passa.');
zet(R => heeft(R, 'kuil') && kuilPeil(R) < .45, 'U pozzu hè bassu, attenti à l\'acqua.');
/* ---- het uur ---- */
zet(avond, 'Oghje simu stanchi, ma simu cuntenti.', 'Eiu ùn aghju micca sonnu.', 'Quant\'ella hè longa, a notte.', 'Ùn parlà cusì forte, u chjucu dorme.', 'Basta per oghje, andemu à manghjà.', 'Bona notte!', 'Bona sera à tutti.', 'Bona sera!'); zet(R => !avond(R), 'O bonghjornu!');
/* ---- bij het vuur ---- */
zet(vuur, 'A legna hè umida, face solu fume.', 'A legna secca hè quì, quella umida culà.', 'Ci vole pacenza, u legnu verde ùn brusgia micca.', 'Mi pare chì u focu si spegne, metti un pezzu di legnu.', 'Perchè u focu canta?', 'U fume vene quì dentru, ci vole à apre un pocu.', 'Fermemu vicinu à u focu, oghje ùn si faci nunda.', 'Venite, hè caldu.', 'Mancu male chì no simu tutti inseme.');
zet((R, w) => !vuur(R, w), 'Ùn accende micca u focu quì, hè troppu seccu.');
/* ---- samen aan een bouwwerk ---- */
zet((R, w) => werk(R, w), 'A corda hè vechja, ci ne vole un\'altra.', 'Avemu fattu u più grossu, avà ci vole à finisce.', 'Chì ne dici? Mettimu a petra quì o culà?', 'Dammi una manu, chì pesa troppu.', 'Hè troppu longu stu legnu, ci vole à taglià lu.', 'Quessa hè a manera di u mo babbu, è tene sempre.', 'Sì tù tiri da quì, eiu spingu da culà.', 'Tenite bè a corda, ùn a lasciate micca andà.', 'Un pocu più altu. Cusì, và bè.', 'Ùn capiscu micca cum\'ellu tene, ma tene.', 'Ne aghju cuntatu dodeci, è un antru rottu.', 'Ferma un pocu à pusà, chì sì biancu.', 'Ùn hè ancu prontu, aspetta un pocu.', 'Ci vole à finisce prima di l\'acqua.');
zet((R, w) => werk(R, w, ['hut']), 'Prima u tettu, dopu si vede.', 'Pesa quant\'è un boie, sta trave.'); zet(R => open(R).some(p => p.soort === 'hut' && p.gezet.some(Boolean)), 'U tettu ùn hè ancu finitu, ci vole à fà prestu.');
zet((R, w) => werk(R, w, VELD), 'A terra hè lebbia, si pò suminà.', 'Eiu apru u solcu, è tù sumini.', 'Sumina fittu quì, a terra hè più magra.', 'Mancu un granu persu, avemu pocu sumente.', 'Pianta la quì, ch\'ella abbia u sole di mane.', 'Lascia qualchì spiga per l\'acelli.', 'Lega bè e mannelle, chì u ventu e porta.', 'Pianu cù a falce, chì ella taglia bè.');
zet(R => open(R).some(p => p.soort === 'oogst'), 'U granu hè maturu, dumane si taglia.');
zet(R => staat(R, 'oogst'), 'Aghju u spinu rottu, ma u granu hè in casa.', 'Bella racolta, ùn l\'averia mai cridutu.', 'Quantu sacchi avemu fattu? Più chè ieri.', 'Stasera facemu u primu pane novu.');
zet(R => staat(R, 'moes', 'akker'), 'U granu esce, l\'aghju vistu eiu.', 'Ci vole à caccià l\'erba gattiva, prima ch\'ella cresca.', 'Caccia l\'acelli, chì si manghjanu tuttu.');
zet(R => staat(R, 'hooi', 'mijt'), 'A paglia ferma quì, hè per e bestie.'); zet(R => staat(R, 'muur'), 'Ci vole à riparà u muru, prima di l\'erba.', 'Hà ragione ella, u muru ùn tene micca.'); zet(R => !staat(R, 'muur'), 'Eiu dicu ch\'ellu ci vole un muru da quessa parte.');
zet(R => staat(R, 'hut'), 'Apri tuttu, chì entri u sole.', 'A capanna hà tenutu, hè un bon segnu.'); zet(R => !staat(R, 'hut'), 'Un ghjornu averemu una casa vera, cù una porta.');
zet(R => R.gevonden?.zwaluw != null, 'Anu fattu u nidu sottu à u tettu, e rundinelle.');
/* ---- mensen en dieren in de buurt ---- */
zet((R, w) => R.kinderen.every(k => k.uit || ver(k, w) > 25), 'Hai vistu i zitelli? Eranu vicinu à u fiume.'); zet((R, w) => R.kinderen.some(k => !k.zit && ver(k, w) < 16), 'Ghjè u listessu ghjocu ch\'è no faciamu da zitelli.');
zet((R, w) => R.honden.some(h => ver(h, w) < 9), 'Quellu cane hà manghjatu torna u mo pane.'); zet((R, w) => !!R.ezel && ver(R.ezel, w) < 16, 'Ùn aghju mai vistu un sumere cusì testardu.');
zet(R => !!R.geitenThuis, 'A mo capra hà un nome, avà.', 'E capre anu u latte, à a fine.', 'E capre cercanu l\'acqua, e sentu.', 'Oghje facciu u casgiu, u latte hè bonu.'); zet(R => !R.geitenThuis, 'Mi pare di sente e capre, culassù.');
zet(R => !R.wie.some(w => isWeg(R, w)), 'L\'invernu hè passatu, è simu tutti quì.');
/* ---- eten en onderweg ---- */
zet((R, w) => w.rol === 'eten' && R.sz === 3 && R.wijze === 'kastanjes', 'Aghju trovu i funghi, sottu à u castagnu.'); zet(R => R.bekend('kastanjes'), 'Ci vole à coglie e castagne, sò cascate.'); zet(R => R.wijze === 'vissen' && R.eters > 0, 'Stasera manghjemu u pesciu, sì ellu ne ferma.', 'Ci vuleria una barca più grande.');
zet((R, w) => w.bezig === 'kleren', 'Aghju cusgitu u saccu, guarda, tene bè.'); zet((R, w) => w.bezig === 'snijden', 'Stu cultellu ùn taglia più nunda.'); zet((R, w) => loopt(w), 'Aspettami, vengu cun tè.', 'Vai pianu, ci hè e petre chì movenu.', 'L\'acqua di u fiume hè calata, si passa bè.', 'Porta ancu l\'altru saccu, quandu tù volti.', 'Babbu, possu vene cun voi?');
zet((R, w) => vuur(R, w) || w.bezig === 'kleren', 'Induve hè a pignatta grande? L\'aghju lasciata quì.'); zet((R, w) => w.rol === 'bouw' || !!w.praatje, 'Quale hè chì hà pigliatu a mo accetta?');
/* ---- begroeting: voor wie iets draagt ---- */
const geladen = (R, w) => [...R.wie].some(q => q !== w && !!q.last && !q.uit && ver(q, w) < 10); zet(geladen, 'O frate, chì porti?', 'Posa u saccu, posa.'); zet((R, w) => R.wie.filter(q => q !== w && !q.uit && !q.zit && ver(q, w) < 12).length > 1, 'Eccu li, sò tutti!'); zet((R, w) => vuur(R, w), 'Sì tù! Entri, entri.');
/* ---- de raad ---- */
zet(R => R.fase === 'einde', 'Allora simu d\'accordu.', 'Femu cusì, è ùn ne parlemu più.'); zet(R => R.fase === 'raad', 'Ci vole à decide avà, tutti inseme.', 'Aspettemu a fine di l\'acqua, dopu si parte.', 'Dumandemu ancu à i vechji.', 'Quale hè per u sì?', 'S\'è no partimu, perdemu tuttu u travagliu.');

/* ---- kinderen: elke roep bij het spel dat je ziet ----
   tik = tikkertje, stok = de hond haalt een stok, geit = bij de geiten, zand = tekenen in het zand, bal = sneeuwballen. Wat niet in de lijst staat, hoort bij verstoppertje of een bal, of wijst iets aan dat er niet is */
const SPEL = { tik: ['Aspetta mi!', 'Aspettami! Curri troppu!', 'Avà sò eiu u lupu!', 'Curri, curri, curri!', 'Eccu, sì mortu!', 'Eiu sò u più forte!', 'Nò, tocca à mè!', 'Piglia mi, sì tù poi!', 'Pigliami! Pigliami!', 'Tocca à mè! Tocca à mè!', 'Ùn vale! Ùn vale!', 'Aiò, venite!', 'Aiò, venite tutti!'],
  stok: ['Guarda cum\'ellu corre!', 'Torna! Torna!', 'Torna! Torna una volta!', 'U cane l\'hà pigliata!', 'Più forte! Più forte!', 'Più altu! Più altu!', 'Tocca à mè! Tocca à mè!', 'Nò, tocca à mè!', 'Eccu lu, eccu lu!'], geit: ['Chì bella!', 'Zitta, zitta, dorme.', 'Tene! Tene!'],
  zand: ['Chì bella!', 'Eiu sò u rè, è tù u cavallu.', 'Nò! Quella hè a mo casa.', 'Ùn dì nunda à nimu.', 'Metti la quì, a petra.', 'Una, duie, trè, quattru!', 'Dui, quattru, sei, ottu!'], bal: ['Eccu, sì mortu!', 'Più forte! Più forte!', 'Ùn vale! Ùn vale!', 'Tocca à mè! Tocca à mè!', 'Eiu sò u più forte!', 'Aiò, venite tutti!'] };
export const spelVan = (R, w) => { const G = R.samen?.spel?.find(s => s?.kids?.includes(w)), g = R.speur?.[R.kinderen.indexOf(w) < 3 ? 0 : 1]; return G && (!g || g.fase === 'thuis') ? G.soort : null; };

/* ---- uitroepen: wat er af is of wie thuiskomt ---- */
const ROEP = { klaar: ['Bravi! Hè finitu!', 'Hè fatta! Hè fatta!', 'Hè fatta! Venite à vede!'], dak: ['Tene! U tettu tene!', 'Bravi! Hè finitu!', 'Hè fatta! Hè fatta!'], thuis: ['Sò quì! Venenu!', 'Sò turnati! Tutti!', 'Venenu! Venenu!', 'Eccu li! Culassù!', 'Babbu! Babbu hè turnatu!'], zelf: ['Ohò! Da quì!'] };
/* waarom = waarvoor er geroepen wordt: 'klaar', 'dak', 'thuis' (iemand ziet hen komen) of 'zelf' (de verkenner roept) */
export function klopt(zin, soort, R, w, waarom = null) { if (soort === 'spel') return !!SPEL[spelVan(R, w)]?.includes(zin); if (soort === 'roep') return !!ROEP[waarom]?.includes(zin) && (zin !== 'Babbu! Babbu hè turnatu!' || R.tocht?.fase === 'terug'); const f = L[zin]; return !f || f(R, w); }
export const BEWEERT = L, SPELZIN = SPEL, ROEPZIN = ROEP;
/* hoe hevig een opname klinkt: de toonhoogte tegenover hoe dezelfde mens gewoon praat (stemlijst.js). Boven HEVIG klinkt het als een uitroep */
export const HEVIG = 1.35;
