// Wat de bewoners zeggen: de zorg van het seizoen, waarschuwingen, tips ("wat stel je voor?"), verslag en raad.
// Elke zin is kort genoeg voor een beginnende lezer.
import { SOORT } from './planten.js';
import { BRONNEN } from './land.js';
import { groepVan, HULP } from './speuren.js';
import { KINDVAN, STAM } from './gezin.js';
import { GEZINNEN, oudLeeg, heeft, open, waterBron, kuilPeil, beekPeil, slaapplaats, kanSoort, SEIZOENEN, kiesTocht, regent, ligt, houtNodig, ezelLeider, brandt, doelen, belofte, droog, vraagtBalk, komtVanzelf, doetVrij, beekDicht, HOOG, slaaptBuiten } from './jaar.js';
import { SOORTEN, HET, waterdiepte, stukkeZeilen, rilVol } from './kamp.js';
import { VERZAMEL, verzamelNu } from './eten.js';
import { VINDEN, vindplaats } from './vinden.js';
import { plekRaad } from './plekraad.js';
import { waait, staatNat, schaduwrijk, inWind } from './elementen.js';
import { mensen } from './welzijn.js';
import { neemtOver } from './overname.js';

const hutten = R => R.plannen.filter(p => p.soort === 'hut' && p.klaar != null).length;
const beek = () => BRONNEN.find(b => b.id === 'beek').naam;   // op een hoge kampplek is dat een bron
const gepland = (R, s) => R.plannen.some(p => p.soort === s && !p.vernield);
const windstreek = (R, x, z) => { const a = Math.atan2(x - R.kamp.x, -(z - R.kamp.z)); return ['het noorden', 'het noordoosten', 'het oosten', 'het zuidoosten', 'het zuiden', 'het zuidwesten', 'het westen', 'het noordwesten'][Math.round(a / (Math.PI / 4) + 8) % 8]; };

const MAT = { riet: 'riet', leem: 'leem', steen: 'stenen', stam: 'een omgevallen boom', twijg: 'twijgen', knot: 'dunne palen', gras: 'gras' };
// Wat er op de kaart van een bouwwerk staat. soort: af = klaar dit seizoen, extra = enkel als ze langer doorwerken, niet = het begint nog niet.
export function belofteZin(R, p) {
  const b = belofte(R, p), te = b.mensen ? `nog ${b.mensen} ${b.mensen > 1 ? 'werkers' : 'werker'} nodig` : b.balk ? `nog ${b.balk} ${b.balk > 1 ? 'balken' : 'balk'} nodig` : '';
  if (b.ok && !b.extra) return { soort: 'af', kort: 'Klaar dit seizoen', zin: 'Dit is klaar op het einde van het seizoen.' };
  if (b.extra) return { soort: 'extra', kort: 'Klaar als ze langer werken', zin: `Er is eigenlijk ${te}. ${['', 'We zijn moe, maar één keer lukt het nog.', 'Het lukt als we ’s avonds langer doorwerken.', 'Het lukt als we ’s avonds langer doorwerken. Dat doen we graag.'][R.moed]}` };
  if (!b.ok && komtVanzelf(R, p)) return { soort: 'af', kort: 'Wie vrij is, begint hier zelf aan', zin: `Er ${b.mensen > 1 ? 'zijn' : 'is'} ${te}. Wie nog vrij is, begint er zelf aan. Dan is het klaar op het einde van het seizoen.` };
  if (b.mist.length) return { soort: 'niet', kort: `We hebben nog geen ${MAT[b.mist[0]] || b.mist[0]}`, zin: 'De verkenners moeten dat eerst vinden.' };
  if (b.nee) return { soort: 'niet', kort: te[0].toUpperCase() + te.slice(1), zin: `Nee, we werken niet meer langer door. We hebben rust nodig. Er is ${te}.` };
  return { soort: 'niet', kort: te[0].toUpperCase() + te.slice(1), zin: b.mensen ? 'Zo is het niet zeker dat dit klaar raakt. Haal iemand weg bij ander werk, of wacht tot iemand klaar is.' : 'Zo begint dit werk nog niet.' };
}
// Wat ze zeggen als je bij het begin van een seizoen extra werk vraagt.
export const extraZin = moed => ['We doen het nog één keer. Volgend seizoen willen we rust.', 'Alweer langer doorwerken? We worden moe.', 'Goed, dan werken we vanavond wat langer door.'][Math.min(2, moed)];
export const ZELF = { ruine: 'We namen losse stenen mee van de ruïne bij het strand. De muren lieten we staan.', strandsteen: 'We namen losse stenen mee van het strand. Ze liggen bij het kamp.', zelfmee: 'Er komt te weinig eten bij. We zoeken ’s avonds allemaal nog even mee.', boombalk: 'De dikke takken van de oude boom zijn goede balken. Er zijn er genoeg voor één hut.', zelfhout: 'Het brandhout was op. We hebben het vanavond zelf gehaald.', zelfeten: 'Niemand zocht eten. Wij gaan zelf vissen.', zelfbalk: 'Voor de hut ontbreken er nog balken. Ik ga ze halen.' };

// Als het slecht gaat: eerst ziek, dan een gezin dat weg wil, dan vertrek (welzijn.js).
const TEL = ['', 'Eén mens', 'Twee mensen', 'Drie mensen', 'Vier mensen', 'Vijf mensen', 'Zes mensen', 'Zeven mensen'];
export const dreigZin = reden => reden === 'honger' ? 'We hebben al te lang honger. Vinden we nu geen eten, dan nemen we de boot.' : 'We slapen al te lang zonder dak. Hebben we dit seizoen nog geen dak, dan nemen we de boot.';
export const ziekZin = (n, reden) => `${TEL[n] || `${n} mensen`} ${n > 1 ? 'zijn' : 'is'} ziek en ${n > 1 ? 'kunnen' : 'kan'} niet werken. ${reden.includes('honger') ? 'Er was te weinig eten.' : reden.includes('dak') ? 'Ze sliepen zonder dak.' : 'Ze werden nat onder een los zeil.'}`;
export const leegZin = 'Het eten is helemaal op. Alle gezinnen willen terug naar huis.';
export const jaarZin = k => { const w = { honger: 'er was te weinig eten', dak: 'ze sliepen zonder dak', nat: 'ze werden nat onder een los zeil' }[k.reden]; return k.wat === 'leeg' ? 'het eten was op en er kwam geen nieuw eten.' : k.wat === 'weg' ? `${GEZINNEN[k.gezin].naam.toLowerCase()} vertrokken met de boot.` : `${(TEL[k.n] || `${k.n} mensen`).toLowerCase()} ${k.n > 1 ? 'werden' : 'werd'} ziek: ${w}.`; };
export const wegZin = (naam, reden) => `${naam} zijn vertrokken met de boot. ${reden === 'honger' ? 'Ze hadden te lang honger.' : 'Ze sliepen te lang zonder dak.'}`;

// Eén zorg per seizoen, uitgesproken bij het begin van het plannen.
export function zorg(R) {
  { const Z = R.welzijn, g = Z.dreigt.at(-1); if (g != null) return [GEZINNEN[g].een, dreigZin(Z.reden[g])]; if (Z.ziek.length) return [['Een herder', 'Een zoeker', 'Een bouwer'][R.nu % 3], ziekZin(Z.ziek.length, Z.reden)]; }
  return [
    ['Een visser', `Er is eten van het schip, genoeg voor drie seizoenen. Water moeten we elke dag in ${beek()} halen.`],
    ['Een herder', R.eten < 1.8 ? 'Er is al veel eten op. Zoek dit seizoen genoeg nieuw eten.' : 'Er is nu veel eten te vinden. Laten we een voorraad aanleggen.'],
    ['Een zoeker', `Na de zomer komt er een storm. Losse ${R.plannen.some(p => p.soort === 'hooi' && !p.vernield) ? 'slaapzeilen en los hooi' : 'slaapzeilen'} kunnen dan wegwaaien. Ons eten leggen we veilig.`],
    ['Een bouwer', R.plannen.some(p => p.soort === 'afdak' && p.vernield) ? 'De storm heeft zeilen losgerukt. Hang ze weer op, of bouw een hut. In de winter regent het veel.' : R.plannen.every(p => p.soort !== 'afdak') ? 'In de winter regent het veel. We hebben slaapplaatsen nodig: een zeil of een hut.' : 'De zeilen hebben de storm doorstaan. In de winter regent het veel. Een hut is dan droger.'],
    ['Een herder', droog(R) >= 10 ? 'Het regent veel, maar we slapen droog.' : slaapplaats(R) < mensen(R) ? `Het regent veel. ${mensen(R) - slaapplaats(R)} mensen hebben nog geen slaapplaats.` : 'Het regent veel. Onder een los zeil worden we nat. Zet een zeil vast met stenen, of bouw een hut.'],
    ['De oudste', 'Op het einde van dit seizoen komt het schip terug. Dan moeten we kiezen waar ons dorp komt: in het dal of op de heuvel.'],
  ][R.nu];
}
// Eerste zin als je op de volgende dag bij het vuur komt: wat de verkenners meebrachten.
export const GEKLAAG = 'We zijn moe, en toch moesten we alweer meehelpen. Beloof volgend seizoen wat minder.';
export function plantZin(R, n) { // wat de verkenners over hun planten vertellen
  const l = n.l.map(k => SOORT[k]), nm = l.map(s => s.naam.toLowerCase()), op = nm.length > 1 ? `${nm.slice(0, -1).join(', ')} en ${nm.at(-1)}` : nm[0];
  if (n.fout) return `Dat was de verkeerde plant. Een verkenner proefde een klein stukje en heeft nu buikpijn. Proef nooit iets dat je niet kent. De echte ${nm[0]} kennen we nu wel.`;
  const ver = n.l.filter(k => R.zaden?.includes(k) && R.planten[k] === R.nu); return `We vonden ${op}. ${l.length === 1 ? l[0].zin : ''}${ver.length ? `${l.length === 1 ? ' ' : ''}Het groeit ver van het kamp, dus we namen zaad mee.` : ''}`.trim();
}
export function verslag(R) {
  if (R.nu === 0) return null; const l = (R.gemeld || []).map(vindplaats); if (R.buiten) return { titel: 'De verkenners slapen ver van het kamp', zinnen: ['Ze waren te ver om voor het donker terug te keren. Dit seizoen komen ze naar huis.', ...l.map(v => v.zin)], ids: l.map(v => v.id) }; if (!l.length) return { titel: 'De verkenners zijn terug', zinnen: ['We hebben niets nieuws gevonden.'], ids: [] };
  return { titel: R.gemeld.includes('leem') ? 'De herder en de verkenners zijn terug' : 'De verkenners zijn terug', zinnen: l.map(v => v.zin), ids: l.map(v => v.id) };
}
// Hoogstens één waarschuwing tegelijk, één keer per drempel.
export function waarschuwing(R) {
  const l = []; const b = waterBron(R); if (b.naam && R.nu === 0) l.push(['oudwater', 'Een zoeker', `In ${b.naam} staat nog water. Dat is dichterbij dan ${beek()}.`, 0]);
  if (R.eten < 1) l.push(['eten1', 'Een visser', 'Ons eten is bijna op! Laat volgend seizoen meer mensen eten zoeken.', 1]); else if (R.eten < 2) l.push(['eten2', 'Een visser', 'We hebben eten voor minder dan twee seizoenen.', 0]);
  if (R.sz === 2 && !R.stormGeweest) { if (b.id === 'beek' && oudLeeg(R)) l.push(['bakleeg', 'Een zoeker', `De oude regenbak is leeg. We halen weer water in ${beek()}.`, 0]); if (heeft(R, 'kuil') && b.id === 'beek') l.push(['kuil', 'Een zoeker', `De waterkuil is leeg. We halen weer water in ${beek()}.`, 1]); else if (heeft(R, 'kuil') && kuilPeil(R) < .4) l.push(['kuilhalf', 'Een zoeker', 'Er staat nog maar weinig water in de kuil.', 0]); if (beekPeil(R) < .3) l.push(['beek', 'Een zoeker', `${beek() === 'de bron' ? 'De bron' : 'De beek'} is bijna droog.`, 0]); }
  if (R.sz === 4 && heeft(R, 'kuil') && kuilPeil(R) > .75) l.push(['kuilvol', 'Een zoeker', 'De waterkuil loopt vol. Het water komt uit de grond.', 0]);
  if (R.hout <= 0) l.push(['hout', 'Een bouwer', 'We hebben geen brandhout meer. Nu zoekt er elke dag iemand hout.', 1]); else if (!neemtOver(R, 'brand') && R.t > .6 && R.hout < brandt(R, R.sz) + brandt(R, R.sz + 1) && R.sz > 1) l.push(['hout1', 'Een bouwer', 'Er is niet genoeg brandhout voor het volgende seizoen.', 0]);
  if (R.t > .3 && open(R).some(p => p.belofte === R.nu && vraagtBalk(p) > 0) && !ligt(R, 'balk') && !R.haal.balk) l.push(['balk', 'Een bouwer', 'We kunnen niet verder bouwen. Er zijn geen balken.', 1]);
  if (beekDicht(R) && R.wie.some(w => w.oever)) l.push(['over', 'Een zoeker', 'Het heeft hard geregend. De beek staat te hoog om over te steken. We wachten tot het water zakt.', 0]);
  /* een slechte plek: één klacht per seizoen, vanaf de tweede keer met wat zou helpen */
  if (R.fase === 'uitvoeren' && R.t > .12) { const k = R.klacht || {}, e = R.nu === 0 ? waait(R).length && 'wind' : k.nu, w = waait(R).length > 1, h = staatNat(R)[0]?.soort === 'hut';
    if (e === 'wind') l.push(['elem', 'Een bouwer', R.nu === 0 ? 'Het waait hier hard. Vannacht viel het slaapzeil om. We hingen het weer op.' : k.wind > 1 ? 'Het slaapzeil is weer omgewaaid. Een takkenril zou helpen, of een plek uit de wind.' : `De wind gooit ${w ? 'onze zeilen' : 'het slaapzeil'} telkens om.`, 0]);
    if (e === 'nat') l.push(['elem', 'Een herder', k.nat > 1 ? `Er staat weer water in ${h ? 'de hut' : 'ons bed'}. Een geul aan de hoge kant zou helpen.` : `Als het regent, loopt er water ${h ? 'in de hut' : 'onder het zeil'}. We slapen nat.`, 0]); }
  if (R.sz === 2 && !R.stormGeweest && R.fase === 'uitvoeren' && !heeft(R, 'schaduw') && !schaduwrijk(R)) l.push(['heet', 'Een herder', 'Het is te warm om hard te werken. We vinden nergens schaduw.', 0]);
  const n = l.filter(q => !R.gezegd['s' + R.nu + q[0]]).sort((a, c) => c[3] - a[3])[0]; return n ? { id: 's' + R.nu + n[0], wie: n[1], zin: n[2], dringend: !!n[3] } : null;
}
// "Wat stel je voor?": wat, waar en waarom. gezin = wie je het vraagt, dus elk gezin kan iets anders aanraden.
export function tips(R) {
  const hier = plekRaad(R), gezinVan = { trap: 3, oever: 3, kuil: 3, muur: 1, geul: 2, stal: 1 };
  const l = hier.map(q => ({ soort: 'plek', gezin: gezinVan[q.soort] ?? 2, zin: q.zin, wat: q.soort || 'hout', stappen: [q.waarom] })), doe = (soort, gezin, zin, wat, stappen) => { if (!wat || !SOORTEN[wat] || (kanSoort(R, wat) && !gepland(R, wat) && !hier.some(q => q.soort === wat))) l.push({ soort, gezin, zin, wat, stappen }); }, teWeinigHutten = droog(R) + open(R).filter(p => p.soort === 'hut').length * 3 < 10;
  if (R.eten < 2) l.push({ soort: 'nood', gezin: 0, zin: 'Laat meer mensen eten zoeken.', wat: 'eten', stappen: ['Kies Eten zoeken.', 'Tik op + tot er genoeg eten bij komt.', R.sz === 3 && R.bekend('kastanjes') ? `Kies ${VERZAMEL.kastanjes.naam.toLowerCase()}. Die geven nu het meeste eten.` : 'Vergelijk: niet alles geeft evenveel eten.'] });
  doe('nood', 1, 'Maak eerst een geitenweide.', 'weide', ['Nu moet iemand de geiten de hele dag vasthouden.', 'Zet de weide naast een van de kleinere bomen. Daar hebben de geiten schaduw.', 'Een kleine weide is sneller klaar.']);
  if (R.nu < 2 && !neemtOver(R, 'water') && !gepland(R, 'kuil') && !hier.some(q => q.soort === 'kuil')) { const n = R.handen.posten.find(p => p.rol === 'water')?.n; l.push({ soort: 'voorbereiding', gezin: 3, zin: 'Graaf een waterkuil dicht bij het kamp.', wat: 'kuil', stappen: [...(n ? [`Nu ${n > 1 ? `zijn ${n} mensen` : 'is één mens'} de hele dag bezig met water halen.`] : []), 'Kies een lage plek. Daar zit het water niet diep.'] }); }
  if ((R.nu < 2 || R.nu > 2 && !stukkeZeilen(R).length) && slaapplaats(R) < mensen(R) && R.plannen.filter(p => p.soort === 'afdak').length < 4) l.push({ soort: 'voorbereiding', gezin: 2, zin: 'Maak slaapplaatsen onder de oude boom.', wat: 'afdak', stappen: ['Onder één zeil slapen drie mensen.', 'Voor twaalf mensen heb je vier zeilen nodig.'] });
  { const n = houtNodig(R), w = brandt(R, R.sz) + brandt(R, R.sz + 1), hout = (soort, zin, stappen) => l.push({ soort, gezin: 2, zin, wat: 'hout', stappen });
    if (R.nu >= 3 && !R.haal.balk && ligt(R, 'balk') < Math.max(n.balk, teWeinigHutten ? 13 : 0)) hout(n.balk ? 'nood' : 'voorbereiding', 'Laat balken halen.', ['Voor één hut heb je 13 balken nodig.', 'De balken komen van diep in het bos. De ezel sleept ze.', 'Haal ze een seizoen eerder. Dan kan je meteen bouwen.']);
    if (!neemtOver(R, 'brand') && R.hout + (R.haal.brand ? 1 : 0) < w && !(R.nu === 3 && kanSoort(R, 'klieven'))) hout('voorbereiding', 'Laat brandhout halen.', [`Het vuur brandt nog ${R.hout < .4 ? 'maar even' : R.hout < .9 ? 'een half seizoen' : R.hout < 1.5 ? 'een seizoen' : 'twee seizoenen'}.`, 'In de winter hebben we dubbel zoveel hout nodig.']); }
  if (R.nu === 0) doe('kans', 3, 'We hebben zaad bij. Zaai een groot veld.', 'moes', ['We zaaien gierst, kikkererwten en kalebassen door elkaar.', 'In augustus kunnen we oogsten.']);
  { const V = Object.entries(VERZAMEL).filter(([k, v]) => k !== 'vissen' && v.q[R.sz] && verzamelNu(R).includes(k)).sort((a, b) => b[1].q[R.sz] - a[1].q[R.sz])[0]; if (R.wijze === 'vissen' && V) l.push({ soort: 'kans', gezin: 0, zin: `Zoek nu ${V[1].naam.toLowerCase()}. Dat geeft meer eten dan vissen.`, wat: 'eten', stappen: [V[1].zin, `Kies Eten zoeken, en dan ${V[1].naam}.`] }); }
  if (R.nu === 1) doe('voorbereiding', 0, 'Maak een voorraadrek.', 'rek', ['Nu ligt ons eten op de grond. Een deel wordt slecht.', 'Op een rek blijft het langer goed.']);
  if (R.nu === 1) doe('voorbereiding', 1, 'Maak hooi voor de geiten.', 'hooi', ['Het gras is nu lang. We maaien het en laten het drogen.', 'Met hooi geven de geiten ook in de winter melk.']);
  if (R.nu === 1 || R.nu === 2) doe('voorbereiding', 2, 'Hang een groot zeil op voor schaduw.', 'schaduw', ['In augustus en september wordt het heel warm.', 'Het zeil mag boven de slaapzeilen hangen.']);
  if (R.nu < 3 && inWind(R, R.vuur.x, R.vuur.z, p => p.ploeg > 0)) doe('voorbereiding', 2, 'Leg een takkenril tegen de wind.', 'ril', ['Sla paaltjes in de grond en leg er takken tussen.', 'Eén mens kan het. Later komen al onze takken er vanzelf op.']);
  if (R.nu === 1 || R.nu === 2) doe('voorbereiding', 1, 'Bouw een stenen muurtje.', 'muur', ['Een muurtje houdt de wind en de regen tegen.', 'De slaapzeilen blijven dan heel en droog.']);
  if (R.nu === 1) { doe('kans', 3, 'Maak een trap in de waterkuil.', 'trap', ['In de zomer zakt het water. Met een trap raken we er nog bij.', 'Water halen gaat ook sneller.']); }
  if (R.nu === 2) { doe('voorbereiding', 2, 'Zet de slaapzeilen vast met stenen.', 'vast', ['Een zeil dat los hangt, waait weg als het stormt.', 'Je kan een zeil per keer vastzetten.']); doe('voorbereiding', 1, 'Leg touwen over het hooi.', 'net', ['Aan de touwen hangen stenen.', 'Zo blaast de wind het hooi niet weg.']); doe('voorbereiding', 2, 'Laat nu al riet drogen.', 'mijt', ['In de herfst hebben we riet nodig voor de daken.', 'Leg het dicht bij het kamp.']); }
  if (R.nu >= 3) { doe('nood', 2, 'Hang de losgewaaide zeilen weer op.', 'herstel', ['De palen staan er nog. Dat is snel gedaan.', 'Dan heeft iedereen weer een slaapplaats.']); if (droog(R) < 10) doe('voorbereiding', 1, 'Zet een slaapzeil vast met stenen.', 'vast', ['Onder een vast zeil blijft het droger.', 'Dat is minder werk dan een hut.']); }
  if (R.nu === 3) { doe('voorbereiding', 2, 'Hak de omgevallen boom in stukken.', 'klieven', ['Zo hebben we brandhout voor de hele winter.', 'Anders moeten twee mensen elke dag hout zoeken.']); if (teWeinigHutten) l.push({ soort: 'voorbereiding', gezin: 1, zin: 'Bouw een hut.', wat: 'hut', stappen: ['In een hut slapen drie mensen droog.', 'Twee hutten en twee vastgezette zeilen zijn genoeg voor iedereen.'] }); doe('voorbereiding', 3, 'Zaai nu graan of bonen.', 'akker', ['Je kan pas volgend jaar oogsten.', 'Het zaad dat overblijft, eten we op.']); }
  if (R.nu >= 4) { if (teWeinigHutten) l.push({ soort: R.nu === 4 ? 'nood' : 'voorbereiding', gezin: 1, zin: 'Bouw nog een hut.', wat: 'hut', stappen: ['Onder een los zeil word je nat.', 'Dan is er elke dag iemand bezig met kleren drogen.'] }); }
  if (R.nu >= 3 && staatNat(R).length) doe('voorbereiding', 2, 'Graaf een geul tegen het regenwater.', 'geul', ['Nu loopt er water onder onze slaapplaatsen.', 'De geul ligt aan de hoge kant. Dan loopt het water eromheen.']);
  if (R.nu >= 3) { doe('voorbereiding', 1, 'Zet een stal in de geitenweide.', 'stal', ['Geiten houden niet van regen.', 'Als ze droog staan, geven ze meer melk.']); if (hutten(R)) { doe('voorbereiding', 3, 'Maak een afdak voor het brandhout.', 'luifel', ['Nat hout brandt slecht.', 'Droog hout brandt langer.']); } }
  if (R.nu >= 4) doe('kans', 2, 'Hak palen voor het dorp.', 'palen', ['In de winter groeit een boom niet. Dan is het hout het sterkst.', 'We nemen de palen straks mee. Dan kunnen we meteen bouwen.']);
  if (R.nu === 5) doe('voorbereiding', 1, 'Maak zitplaatsen rond het vuur.', 'kring', ['Op het einde van dit seizoen beslissen we samen waar het dorp komt.', 'Dan moet iedereen kunnen zitten.']);
  if (R.nu < 5 || VINDEN.some(v => v.dorp && !R.bekend(v.id))) { const q = VINDEN.filter(v => !v.geit && !R.bekend(v.id)); if (q.length) { const k = kiesTocht(R); l.push({ soort: 'kans', gezin: 3, zin: `Stuur de verkenners naar ${windstreek(R, k.x, k.z)}.`, wat: 'verkenners', stappen: ['Daar zijn we nog niet geweest.', 'Kies Verkenners en tik op die kant van de kaart.', ...(HOOG.aan && R.nu > 2 ? ['Na een harde bui staat de beek hoog. Dan wachten ze op de oever tot het water zakt.'] : [])] }); } }
  l.push({ soort: 'rust', gezin: -1, zin: 'We hebben alles wat we nu nodig hebben.', wat: null, stappen: ['Je kan het seizoen beginnen.'] }); return l;
}
export function tipVan(R, gezin) { const l = tips(R); return l.find(t => t.soort === 'nood') || l.find(t => t.gezin === gezin) || l[0]; }

export function bezigheid(R, w) {
  if (slaaptBuiten(R, w)) return 'Het kamp is te ver om voor het donker terug te keren. We slapen hier.';
  if (R.tocht?.fase === 'nacht' && w.rol === 'verken') return 'We slapen vannacht onder de sterren.';
  if (w.oever && beekDicht(R)) return 'Het water staat te hoog. Ik wacht tot het zakt.';
  if (w.kind) { if (R.fase !== 'uitvoeren' || !R.speur) return 'Wij spelen.'; if (w.metWie != null) { const a = R.wie[w.metWie], i = R.kinderen.indexOf(w), wie = a.gezin === KINDVAN[i] ? `mijn ${STAM[w.metWie]}` : 'de buren'; return a.rol === 'geit' ? `Ik let met ${wie} op de geiten.` : a.rol === 'eten' ? `Ik ga met ${wie} eten zoeken.` : `Ik ga mee met ${wie}.`; } const n = groepVan(R, w), g = R.speur[n]; return regent(R) > .4 && g.fase === 'thuis' ? (R.sneeuwt ? 'Het sneeuwt! We schuilen even.' : 'Het regent! We schuilen even.') : g.fase === 'hulp' ? HULP[R.nu].vraag : g.fase === 'kijk' && g.doel && R.gevonden[g.doel] != null ? 'Mooi, hè? Straks gaan we verder.' : w.bij || (g.fase === 'kijk' && g.doel) ? 'Kijk eens wat we gevonden hebben! Tik op de ring.' : R.zoek ? 'We blijven in het kamp tot de geiten terug zijn.' : n === 0 ? 'Waar gaan we kijken? Tik op het land.' : g.doel ? 'We gaan iets bekijken. Kom je mee?' : 'Wij spelen.'; } const T = w.taak;
  if (R.fase === 'storm') return R.st < 22 ? 'Ga weg van de bomen!' : 'De boom is omgevallen. Niemand is gewond.'; if (['avond', 'raad', 'einde'].includes(R.fase)) return 'We rusten uit bij het vuur.';
  if (R.fase === 'plannen' && w.rol !== 'geit') return ['Wat gaan we dit seizoen doen?', 'Wat moet er eerst gebeuren?', 'Zeg maar wat ik kan doen.'][(w.gezin + R.nu) % 3];
  if (R.buikpijn === R.nu && w === R.wie[10] && R.tocht?.fase === 'thuis') return 'Au, mijn buik. Ik proef nooit meer iets dat ik niet ken.';
  if (R.tocht?.pluk && w.rol === 'verken') return 'Kijk, deze plant kennen we nog niet. Ik neem er een takje van mee.';
  if (w.klein?.mat === 'tak' && !T) return `Ik breng de takken naar ${w.klein.naar.p ? 'de takkenril' : 'de takkenhoop'}.`;
  if (T && doetVrij(R, w)) return w.moe ? `Ik ben moe, maar ${HET[T.p.soort]} moet af. Ik help mee.` : `Ik heb tijd over. Ik help mee aan ${HET[T.p.soort]}.`;
  if (T) return T.wat === 'haal' ? `Ik haal ${{ knot: 'dunne palen', tak: 'takken', twijg: 'twijgen', balk: 'balken', riet: 'riet', leem: 'leem', steen: 'stenen', zeil: 'een zeil', stam: 'een stuk van de boom', gras: 'gemaaid gras' }[T.mat]} voor ${HET[T.p.soort]}.` : `Ik werk aan ${HET[T.p.soort]}.`;
  return { verken: R.tocht?.fase === 'terug' ? 'We gaan terug naar het kamp.' : R.tocht?.fase === 'kijk' ? 'Wacht, hier is iets.' : 'We zoeken nieuwe plekken.', eten: VERZAMEL[R.wijze].zegt, water: 'Ik haal water voor het kamp.', nat: { wind: 'De wind gooide het zeil om. Ik zet het weer recht.', nat: 'Hier staat water. Ik schep het weg.' }[w.el] || 'Onze kleren zijn nat. Ik hang ze te drogen.', sprokkel: 'Ik zoek hout voor het vuur.', haal: w !== ezelLeider(R) ? { brand: 'Ik haal brandhout.', twijg: 'Ik snij twijgen. Daar kan je mee vlechten.', knot: 'Ik haal dunne palen.', balk: 'Deze balk is zwaar!' }[w.haal] : R.ezel.last ? R.ezel.op > .12 ? 'Kom, ezel! Nog een klein stukje omhoog.' : R.ezel.sleept ? 'De ezel sleept de balken naar het kamp.' : 'De ezel draagt het hout. Ik wijs hem de weg.' : 'Ik ga met de ezel hout halen.', geit: R.zoek ? 'De honden ruiken de geiten. Ik loop achter hen aan.' : 'Ik hou de geiten vast. Er is nog geen weide.' }[w.rol] || (w.zit ? 'Bij het vuur is het warm. Ik wacht tot de regen stopt.' : w.rust?.put ? 'Ik haal water op. De steen aan de stok helpt me.' : { klein: `Ik heb tijd over. Ik haal alvast ${w.klein?.mat === 'twijg' ? 'twijgen' : 'dunne palen'}.`, rust: w.moe ? 'Ik ben moe. Ik rust even uit.' : 'Ik rust uit.' }[doetVrij(R, w)?.wat] || 'Ik ben klaar. Heb je nog iets te doen?');
}

// Wat een bewoner zegt als je op een bouwwerk tikt: hoe het ermee staat, wat eraan verbeterd is, of wat er nog beter kan.
export function overBouw(R, p, basis) {
  const er = Object.entries(SOORTEN).filter(([k, S]) => S.op === p.soort && R.plannen.some(q => q.soort === k && q.op === p.id && q.klaar != null && !q.vernield)).map(([, S]) => S.staat), kan = Object.keys(SOORTEN).find(k => SOORTEN[k].op === p.soort && doelen(R, k).some(q => q.id === p.id));
  const zin = basis || { hut: 'In deze hut slapen drie mensen.', afdak: 'Onder dit zeil slapen drie mensen.', weide: R.geitenThuis ? 'Hier staan onze vijf geiten.' : 'De geiten zijn weg.', muur: 'De muur houdt de wind tegen.', ril: rilVol(p) >= 1 ? 'De takkenril is vol. Hij houdt de wind goed tegen.' : 'De takkenril houdt al wat wind tegen. Elke tak die we kappen, komt erop.', geul: 'De geul leidt het regenwater weg van de hutten.', akker: 'Hier hebben we gezaaid.', moes: 'In augustus kunnen we hier oogsten.', hooi: 'Dit hooi is voor de winter.', mijt: 'Hier droogt het riet voor de daken.', kring: 'Hier zitten we straks samen.', bank: 'Van hier zie je de zee.', klieven: 'Dit is ons brandhout.', schaduw: 'Onder het grote zeil is het koel.' }[p.soort] || '';
  const wind = p.soort === 'afdak' && waait(R).includes(p), nat = staatNat(R).includes(p);
  return [zin, wind ? 'Als het hard waait, valt het om.' : '', nat ? 'Als het hard regent, loopt hier water.' : '', ...er, !er.length && kan && R.fase === 'plannen' ? 'Dit kan nog beter.' : ''].filter(Boolean).join(' ');
}
// ---- de raad: elk gezin heeft één wens. zin = de wens, kort = hoe ze in de lijst staat, belofte = wat je kan beloven ----
export const ZORG = {
  water: { zin: 'We willen water dichtbij.', kort: 'water dichtbij', belofte: 'We graven eerst een put.' }, wind: { zin: 'We willen een plek uit de wind.', kort: 'een plek uit de wind', belofte: 'We bouwen eerst een muur tegen de wind.' },
  grond: { zin: 'We willen goede grond.', kort: 'goede grond om te zaaien', belofte: 'We maken eerst de grond beter.' }, koelte: { zin: 'We willen schaduw.', kort: 'schaduw in de zomer', belofte: 'We planten eerst bomen.' },
  plaats: { zin: 'We willen plaats voor veel huizen.', kort: 'plaats voor veel huizen', belofte: '' }, zee: { zin: 'We willen dicht bij de zee wonen.', kort: 'dicht bij de zee', belofte: 'We maken eerst een pad naar het strand.' }, droog: { zin: 'We willen in de winter droog slapen.', kort: 'droge grond in de winter', belofte: 'We graven eerst een diepe geul.' },
};
export const OORDEEL = ['Slecht', 'Gaat', 'Goed']; // zo goed past een plek bij een wens
export const PLEKZIN = {
  kamp: { water: ['In de zomer is er bijna geen water.', 'Er is water, maar in de zomer is het weinig.', 'Er is genoeg water.'], wind: ['Het waait hier hard.', 'Er is wind, maar het valt mee.', 'We staan hier goed uit de wind.'], grond: ['De grond is zand. Er groeit weinig.', 'De grond is niet slecht en niet goed.', 'De grond is goed. Alles groeit hier.'], koelte: ['', 'Er is maar één grote boom.'], plaats: ['', 'Er is plaats, maar niet voor heel veel huizen.'], zee: ['De zee is ver.', 'De zee is niet dichtbij, maar ook niet ver.', 'De zee is vlakbij.'], droog: ['Het kamp wordt nat in de winter.', 'Het blijft redelijk droog.', 'Het blijft droog.'] },
  dal: { water: ['', '', 'De beek loopt door het dal.'], wind: ['', 'De heuvel houdt een deel van de wind tegen.'], grond: ['', '', 'De grond is heel goed.'], koelte: ['', '', 'In het dal blijft het koel.'], plaats: ['', '', 'Er is plaats voor veel huizen.'], zee: ['De zee is ver.'], droog: ['In de winter overstroomt de beek.'] },
  rug: { water: ['Er is geen water.'], wind: ['', '', 'De oude muren houden de wind tegen.'], grond: ['Er is veel rots. Er groeit weinig.'], koelte: ['', 'Er is geen schaduw, maar wel wind.'], plaats: ['', 'Er is plaats voor ongeveer tien huizen.'], zee: ['Je ziet de zee, maar je kan er niet naartoe.'], droog: ['', '', 'Het regenwater loopt vanzelf weg.'] },
};
// Hoeveelheden in gewone woorden: seizoenen brandhout, planken eten.
export const seizoenen = n => n <= 0 ? 'niets meer' : n < .75 ? 'een half seizoen' : n < 1.25 ? 'een seizoen' : n < 1.75 ? 'anderhalf seizoen' : `${Math.round(n)} seizoenen`;
export const planken = n => n < .13 ? 'bijna niets' : n < .38 ? 'een kwart plank' : n < .63 ? 'een halve plank' : n < .88 ? 'driekwart plank' : n < 1.13 ? 'een volle plank' : n < 1.4 ? 'ruim een plank' : n < 1.75 ? 'anderhalve plank' : 'bijna twee planken';
