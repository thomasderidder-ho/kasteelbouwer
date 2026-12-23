// Wat de bewoners zeggen: de zorg van het seizoen, waarschuwingen, tips ("wat stel je voor?"), verslag en raad.
// Elke zin is kort genoeg voor een beginnende lezer.
import { heeft, open, waterBron, kuilPeil, beekPeil, slaapplaats, kanSoort, SEIZOENEN, kiesTocht } from './jaar.js';
import { SOORTEN, HET, waterdiepte } from './kamp.js';
import { VERZAMEL, verzamelNu } from './eten.js';
import { VINDEN, vindplaats } from './vinden.js';

const hutten = R => R.plannen.filter(p => p.soort === 'hut' && p.klaar != null).length;
const gepland = (R, s) => R.plannen.some(p => p.soort === s && !p.vernield);
const windstreek = (R, x, z) => { const a = Math.atan2(x - R.kamp.x, -(z - R.kamp.z)); return ['het noorden', 'het noordoosten', 'het oosten', 'het zuidoosten', 'het zuiden', 'het zuidwesten', 'het westen', 'het noordwesten'][Math.round(a / (Math.PI / 4) + 8) % 8]; };

// Eén zorg per seizoen, uitgesproken bij het begin van het plannen.
export function zorg(R) {
  return [
    ['Een visser', 'We hebben eten voor drie seizoenen. Maar elke druppel water halen we aan de beek.'],
    ['Een herder', R.eten < 3 ? 'De voorraad zakt sneller dan ik dacht. Wie gaat er vissen?' : 'Lange dagen. Nu kunnen we eten opzijleggen.'],
    ['Een zoeker', 'Het gras is al geel. De beek zakt elke dag een beetje.'],
    ['Een bouwer', 'De zeilen zijn weg. Voor de regen moeten we dichte wanden hebben.'],
    ['Een herder', hutten(R) >= 4 ? 'Iedereen slaapt droog. Nu enkel nog de winter door.' : `${['Niemand slaapt', 'Eén gezin slaapt', 'Twee gezinnen slapen', 'Drie gezinnen slapen'][hutten(R)]} achter een dichte wand. De rest wordt nat.`],
    ['De oudste', 'Straks komt het schip terug. Dan moeten we weten waar we blijven.'],
  ][R.nu];
}
// Eerste zin als je op de volgende dag bij het vuur komt: wat de verkenners meebrachten.
export function verslag(R) {
  if (R.nu === 0) return null; const l = (R.gemeld || []).map(vindplaats); if (!l.length) return { titel: 'De verkenners zijn terug', zinnen: ['Niets nieuws gevonden. Maar het land kennen we nu beter.'], ids: [] };
  return { titel: R.gemeld.includes('leem') ? 'De herder en de verkenners zijn terug' : 'De verkenners zijn terug', zinnen: l.map(v => v.zin), ids: l.map(v => v.id) };
}
// Hoogstens één waarschuwing tegelijk, één keer per drempel.
export function waarschuwing(R) {
  const l = []; const b = waterBron(R);
  if (R.eten < 1) l.push(['eten1', 'Een visser', 'Minder dan één plank eten. We moeten nu gaan zoeken.', 1]); else if (R.eten < 2) l.push(['eten2', 'Een visser', 'Nog geen twee planken vol. Dat is geen twee seizoenen.', 0]);
  if (R.sz === 2 && !R.stormGeweest) { if (heeft(R, 'kuil') && b.id === 'beek') l.push(['kuil', 'Een zoeker', 'Er staat enkel nog modder in de kuil. We gaan weer naar de beek.', 1]); else if (heeft(R, 'kuil') && kuilPeil(R) < .4) l.push(['kuilhalf', 'Een zoeker', 'De natte rand in de kuil zakt.', 0]); if (beekPeil(R) < .3) l.push(['beek', 'Een zoeker', 'De beek is nog een rij poelen.', 0]); }
  if (R.sz === 4 && heeft(R, 'kuil') && kuilPeil(R) > .75) l.push(['kuilvol', 'Een zoeker', 'Kijk in de kuil. Het water komt van onderuit omhoog.', 0]);
  if (R.sz === 4 && R.hout <= 0) l.push(['hout', 'Een bouwer', 'Geen brandhout meer. We sprokkelen natte takken.', 1]);
  const n = l.filter(q => !R.gezegd['s' + R.nu + q[0]]).sort((a, c) => c[3] - a[3])[0]; return n ? { id: 's' + R.nu + n[0], wie: n[1], zin: n[2], dringend: !!n[3] } : null;
}
// "Wat stel je voor?": wat, waar en waarom. gezin = wie je het vraagt, dus elk gezin kan iets anders aanraden.
export function tips(R) {
  const l = [], doe = (soort, gezin, zin, wat, stappen) => { if (!wat || !SOORTEN[wat] || (kanSoort(R, wat) && !gepland(R, wat))) l.push({ soort, gezin, zin, wat, stappen }); };
  if (R.eten < 2) l.push({ soort: 'nood', gezin: 0, zin: `Zet er ${R.eters < 3 ? 'drie' : 'nog één extra'} op eten zoeken.`, wat: 'eten', stappen: ['Kies meer mensen bij Eten zoeken.', R.sz === 3 && R.bekend('kastanjes') ? 'Stuur hen naar de kastanjes: die zijn rijp.' : 'Kijk wat er dit seizoen het meeste opbrengt.'] });
  doe('nood', 1, 'De geiten eerst. Zolang de omheining niet dicht is, sta ik hier vast.', 'weide', ['Kies Geitenweide.', 'Sleep een vlak langs een van de lagere bomen. Dan hebben ze schaduw.', 'Klein is vlugger klaar.']);
  if (R.nu < 2 && !gepland(R, 'kuil')) l.push({ soort: 'voorbereiding', gezin: 3, zin: 'Graaf een waterkuil, laag en dicht bij het kamp.', wat: 'kuil', stappen: ['Kies Waterkuil.', 'Tik op een lage plek. Hoe dichter bij de beek, hoe hoger het water staat.', `Dan lopen er geen ${R.handen.posten.find(p => p.rol === 'water')?.n || 1} mensen meer heen en weer.`] });
  if (R.nu < 2 && slaapplaats(R) < 12 && R.plannen.filter(p => p.soort === 'afdak').length < 4) l.push({ soort: 'voorbereiding', gezin: 2, zin: 'Vier zeilen hebben we. Span ze dicht bij de oude boom.', wat: 'afdak', stappen: ['Kies Slaapzeil.', 'Tik waar het moet komen. Eén zeil is voor drie mensen.'] });
  if (R.nu === 0) doe('kans', 3, 'We hebben ook een zakje zaad voor de zomer. Vlug in de grond ermee.', 'moes', ['Kies Zomerveld en sleep een klein vlak.', 'Kies gierst of kikkererwten.', 'In de Droge tijd halen we het binnen.']);
  { const V = Object.entries(VERZAMEL).filter(([k, v]) => k !== 'vissen' && v.q[R.sz] && verzamelNu(R).includes(k)).sort((a, b) => b[1].q[R.sz] - a[1].q[R.sz])[0]; if (R.wijze === 'vissen' && V) l.push({ soort: 'kans', gezin: 0, zin: `${V[1].naam}! ${V[1].zin}`, wat: 'eten', stappen: [`Kies Eten zoeken, en dan ${V[1].naam}.`, V[1].vol === 1 ? 'Stuur één iemand.' : `Met ${V[1].vol === 2 ? 'twee' : 'vier'} mensen is alles geplukt.`] }); }
  if (R.nu === 1) doe('voorbereiding', 0, 'Leg het eten hoog. Op de grond bederft het.', 'rek', ['Kies Voorraadrek.', 'Zet het in de schaduw van de oude boom.', 'Een volle plank is één seizoen eten voor ons allemaal.']);
  if (R.nu === 1 || R.nu === 2) doe('voorbereiding', 2, 'Straks komt de hitte. Een hoog zeil geeft schaduw.', 'schaduw', ['Kies Schaduwzeil.', 'Het mag boven de andere zeilen hangen.']);
  if (R.nu === 1 || R.nu === 2) doe('voorbereiding', 1, 'Zie je hoe scheef de struiken staan? Hier kan het hard waaien.', 'muur', ['Kies Stapelmuurtje.', 'Teken een lijn naast de slaapzeilen.', 'Eén muurtje kan een zeil redden.']);
  if (R.nu === 2) { if (heeft(R, 'kuil')) doe('voorbereiding', 3, 'De kuil wordt modder. Nog een meter dieper, dan blijft er water.', 'dieper', ['Kies Kuil dieper.', 'Doe het nu, vóór de beek een rij poelen is.']); doe('voorbereiding', 0, 'Er bijt veel vis. Drogen, dan blijft ze goed.', 'droogrek', ['Kies Droogrek.', 'Dan bederft er niets, en houden we meer over.']); doe('voorbereiding', 2, 'Riet moet drogen voor je er een dak van maakt.', 'mijt', ['Kies Riet drogen.', 'Zet het dicht bij waar later de hutten komen.']); }
  if (R.nu === 3) { doe('voorbereiding', 2, 'Die boom ligt daar maar. Er zit een hele winter vuur in.', 'klieven', ['Kies Boom klieven.', 'Zonder brandhout moeten er twee mensen sprokkelen in de regen.']); if (hutten(R) + open(R).filter(p => p.soort === 'hut').length < 4) l.push({ soort: 'voorbereiding', gezin: 1, zin: 'De regen komt. Eerst dichte hutten, dan de rest.', wat: 'hut', stappen: ['Kies Gesloten hut. Eén hut is voor drie mensen.', 'Twee nu, twee in de Regentijd: dat lukt.'] }); doe('voorbereiding', 3, 'Wat we nu niet zaaien, oogsten we ook niet.', 'akker', ['Kies Zaaiveld en sleep een vlak.', 'Kies gerst, tarwe of tuinbonen.', 'Groot veld: volgend jaar meer, nu minder te eten.', 'Vertrekken we, dan moeten we voor de oogst terugkomen.']); }
  if (R.nu >= 4) { if (hutten(R) + open(R).filter(p => p.soort === 'hut').length < 4) l.push({ soort: R.nu === 4 ? 'nood' : 'voorbereiding', gezin: 1, zin: 'Wie geen hut heeft, wordt nat. Bouw er nog een.', wat: 'hut', stappen: ['Kies Gesloten hut.', 'Elk nat gezin houdt één iemand van het werk.'] }); doe(R.nu === 4 ? 'voorbereiding' : 'rust', 2, 'Trek een geul boven de hutten. Dan loopt het water erlangs.', 'geul', ['Kies Geul.', 'Teken een lijn aan de kant van de helling.']); doe('kans', 0, 'Hang de kastanjes boven het vuur.', 'rookrek', ['Kies Rek boven het vuur.', 'Zo bewaar je een halve plank eten.']); }
  if (R.nu === 5) doe('voorbereiding', 1, 'Voor de raad moet iedereen kunnen zitten.', 'kring', ['Kies Raadkring.', 'Twaalf plaatsen rond het vuur.']);
  if (R.nu < 5 || VINDEN.some(v => v.dorp && !R.bekend(v.id))) { const q = VINDEN.filter(v => !v.geit && !R.bekend(v.id)); if (q.length) { const k = kiesTocht(R); l.push({ soort: 'kans', gezin: 3, zin: `Ik wil weten wat er in ${windstreek(R, k.x, k.z)} ligt.`, wat: 'verkenners', stappen: ['Kies Verkenners.', 'Tik in de nevel. Ze zijn terug voor het volgende seizoen.'] }); } }
  l.push({ soort: 'rust', gezin: -1, zin: 'Niets. Kom bij het vuur zitten.', wat: null, stappen: ['Alles loopt. Kijk wat rond.'] }); return l;
}
export function tipVan(R, gezin) { const l = tips(R); return l.find(t => t.soort === 'nood') || l.find(t => t.gezin === gezin) || l[0]; }

export function bezigheid(R, w) {
  if (w.kind) return w.bij ? 'Kijk! Hier!' : 'Kom je mee kijken?'; const T = w.taak;
  if (R.fase === 'storm') return R.st < 22 ? 'Weg van de bomen! Naar hier!' : 'Hij ligt om. Iedereen is er.'; if (['avond', 'raad', 'einde'].includes(R.fase)) return 'Blijf je ook nog even zitten?';
  if (R.fase === 'plannen' && w.rol !== 'geit') return ['Zeg maar wat eerst moet.', 'We staan klaar.', 'Ik begin er zo aan.'][(w.gezin + R.nu) % 3];
  if (T) return T.wat === 'haal' ? `Ik haal ${{ hout: 'takken', riet: 'riet', leem: 'leem', steen: 'stenen', zeil: 'een zeil', stam: 'een stuk van de boom' }[T.mat]} voor ${HET[T.p.soort]}.` : `Ik werk aan ${HET[T.p.soort]}.`;
  return { verken: R.tocht?.fase === 'terug' ? 'We keren terug.' : R.tocht?.fase === 'kijk' ? 'Wacht. Hier ligt iets.' : 'Verder dan dit was nog niemand.', eten: VERZAMEL[R.wijze].zegt, water: 'Vijf keer per dag heen en terug.', nat: 'Alles is nat. Alles.', sprokkel: 'Nat hout rookt, maar het brandt.', geit: R.zoek ? 'De honden hebben een spoor.' : 'Als ik loslaat, zijn ze weg.' }[w.rol] || 'Ik heb even niets te doen.';
}

// ---- de raad ----
export const ZORG = {
  water: { zin: 'Ik wil nooit meer zo ver lopen voor water.', kort: 'water dichtbij', belofte: 'We graven er eerst een put.' }, wind: { zin: 'Bij de storm ging alles de lucht in. Ik wil beschut slapen.', kort: 'beschut tegen de wind', belofte: 'We bouwen er eerst een muur tegen de wind.' },
  grond: { zin: 'Ik wil goede aarde. Daar begint alles mee.', kort: 'goede grond', belofte: 'We dragen er eerst goede aarde aan.' }, koelte: { zin: 'In de Droge tijd sliepen we buiten van de hitte.', kort: 'schaduw en koelte', belofte: 'We planten er eerst bomen.' },
  plaats: { zin: 'En onze kinderen? Waar moeten die later bouwen?', kort: 'plaats om te groeien', belofte: '' }, zee: { zin: 'De zee gaf ons te eten. Ik wil haar horen.', kort: 'dicht bij de zee', belofte: 'We leggen eerst een pad naar het strand.' }, droog: { zin: 'De hele winter waren we nat. Dat nooit meer.', kort: 'droog in de winter', belofte: 'We trekken er eerst een diepe geul.' },
};
export const PLEKZIN = {
  kamp: { water: ['De kuil valt droog als het warm wordt.', 'De kuil is dichtbij, maar zakt in de zomer.'], wind: ['Hier waait alles weg.', 'Het muurtje hielp. Maar niet genoeg.'], grond: ['Dit is zand. Hier groeit niet veel.', 'De grond is matig. Het gaat.'], koelte: ['', 'Eén oude boom geeft schaduw. Niet genoeg voor een dorp.'], plaats: ['', 'Er is plaats, maar niet voor altijd.'], zee: ['', 'De zee is een eind lopen.', 'De zee ligt voor de deur.'], droog: ['', 'Met de geul erbij gaat het.'] },
  dal: { water: ['', '', 'De beek loopt er langs.'], wind: ['', 'De heuvel houdt de meeste wind tegen.'], grond: ['', '', 'Die aarde daar. Daar groeit alles.'], koelte: ['', '', 'In dat dal bleef het koel.'], plaats: ['', '', 'Er is plaats voor onze kinderen, en de hunne.'], zee: ['Daar hoor je de zee niet meer.'], droog: ['De bedding overstroomt in de winter.'] },
  rug: { water: ['Er is geen water boven.'], wind: ['', '', 'Die oude muren houden de wind tegen.'], grond: ['Daar ligt rots onder het gras.'], koelte: ['', 'Er is wind, dat helpt.'], plaats: ['', 'Het is er smal. Tien huizen, meer niet.'], zee: ['Je ziet de zee, maar je raakt er niet.'], droog: ['', '', 'Het water loopt er vanzelf weg.'] },
};
