// Eetbare planten die de verkenners ontdekken. Soorten gekozen door Thomas (25-12-2026, op papier); bronnen per soort: kasteel/eetbare-planten/data.js in de projectbestanden.
//   Een tocht brengt hoogstens PER_TOCHT nieuwe soorten mee. Ze herkennen een plant enkel als er iets aan te zien is: in haar oogsttijd of het seizoen ervoor.
//   Bij Eten zoeken staan hoogstens TEGELIJK planten naast vis, mosselen, honing en kaas (eten.js verzamelNu).
//   toon = enkel dan te herkennen (de bloem is het kenmerk). Geur is nooit het enige kenmerk als de giftige dubbelganger ook lekker ruikt.
//   Een twijfelplant heeft een giftige dubbelganger: iemand waarschuwt en zegt waaraan je de goede herkent, de speler kiest (ritme.js). Fout = buikpijn voor één mens en minder goodwill.
//   kruid = maakt het eten lekkerder maar vult geen maag. Ver van het kamp gevonden: ze nemen zaad mee (R.zaden), plukken heeft daar geen zin.
import { TEKST, hoogte, helling, inBeek, binnen, PLANTEN, PUNT } from './land.js';

export const PER_TOCHT = 3, TEGELIJK = 3, PLUKVER = 120, ZIET = 9; // PLUKVER en ZIET in meter
// sz = seizoenen waarin je ze plukt (0 Grastijd .. 5 Bloeitijd). bij = waar ze groeit. grond: K = enkel kalk, klei en zand, G = enkel graniet, lei en lava, niets = overal.
const S = (naam, sz, bij, grond, q, bezig, zin, meer = {}) => ({ naam, sz, bij, grond, q, bezig, zin, ...meer });
export const SOORT = {
  kardoen: S('Kardoen', [4, 5, 0], 'open', 'K', .3, 'kardoen snijden', 'Een grote distel. De dikke stengels kan je koken.', { zegt: 'Met een doek om mijn hand steekt ze niet.' }),
  zwartmoeskervel: S('Zwartmoeskervel', [4, 5, 0], 'muur', '', .3, 'zwartmoeskervel snijden', 'Je eet de jonge stengels, midden in de winter al.', { zegt: 'Enkel van de planten bij de muur. Die kennen we.', toon: [5, 0], twijfel: ['Zwartmoeskervel heeft geelgroene bloemen en groeit op droge grond.', 'Geelgroene bloemen, droog bij de muur', 'Witte bloemen, met de voeten in het water'] }),
  strandbiet: S('Strandbiet', [3, 4, 5, 0], 'kust', '', .28, 'strandbiet plukken', 'Dikke groene bladeren vlak bij zee. Ze smaken naar spinazie.', { zegt: 'De wind heeft er zout op gelegd.' }),
  zeevenkel: S('Zeevenkel', [0, 1], 'kust', '', .27, 'zeevenkel plukken', 'Een plantje met dikke blaadjes, tussen de rotsen aan zee.', { zegt: 'Ik pluk enkel waar de golven niet komen.' }),
  venkel: S('Wilde venkel', [5, 0], 'open', '', .28, 'wilde venkel plukken', 'Zachte groene scheuten die naar drop ruiken.', { zegt: 'Ik wrijf een blaadje fijn. Ja, het ruikt naar drop.', twijfel: ['Wrijf een blaadje fijn. Wilde venkel ruikt naar drop.', 'Ze ruikt naar drop', 'Ze stinkt, en heeft paarse vlekken'] }),
  blaassilene: S('Blaassilene', [5, 0], 'open', '', .26, 'blaassilene plukken', 'Jonge blaadjes uit het gras. Later krijgt ze bloemen als ballonnetjes.', { zegt: 'Enkel de jonge blaadjes. Later worden ze bitter.' }),
  look: S('Driekantig look', [4, 5, 0], 'beek', 'G', .27, 'look plukken', 'Blad dat naar ui smaakt. Het groeit in de schaduw bij het water.', { zegt: 'De stengel heeft drie kanten. Voel maar.', twijfel: ['Bij look heeft de stengel drie kanten, en het blad ruikt naar ui.', 'Drie kanten, geur van ui', 'Het ruikt niet naar ui'] }),
  netel: S('Brandnetel', [4, 5, 0], 'kamp', '', .27, 'netels plukken', 'Prikt als je ze plukt, maar niet meer in de soep.', { zegt: 'Au! In de soep prikt ze niet meer.' }),
  cichorei: S('Wilde cichorei', [3, 4, 5], 'open', '', .27, 'cichorei snijden', 'Een rozet van bladeren, plat op de grond. Een beetje bitter.', { zegt: 'Ik snij het hart eruit. Dat is het zachtst.' }),
  postelein: S('Postelein', [], /* vervallen (Thomas, 26-12): zonder oogsttijd vindt niemand ze nog, maar een bewaard spel dat ze kent blijft werken */ 'kamp', '', .28, 'postelein plukken', 'Dikke blaadjes die laag over de warme grond kruipen.', { zegt: 'Er komt geen wit sap uit. Dan is het goed.', twijfel: ['Breek een stengel. Bij postelein komt er geen wit sap uit.', 'Er komt helder sap uit', 'Er komt wit sap uit'] }),
  waterkers: S('Waterkers', [4, 5, 0], 'beek', '', .27, 'waterkers plukken', 'Groeit in helder water dat stroomt. We koken ze altijd eerst.', { zegt: 'Boven de plek waar de geiten drinken. Daar is het water schoon.' }),
  bosaardbei: S('Bosaardbeien', [0, 1], 'rand', 'G', .24, 'bosaardbeien plukken', 'Kleine rode aardbeien aan de rand van het bos.', { zegt: 'Eén voor de mand, één voor mij.' }),
  johannesbrood: S('Johannesbrood', [2], 'open', 'K', .36, 'johannesbrood rapen', 'Lange bruine peulen uit een boom. Zoet, en je kan ze lang bewaren.', { zegt: 'Niet op de pitten bijten. Die zijn keihard.' }),
  druif: S('Wilde druiven', [2], 'beek', '', .28, 'wilde druiven plukken', 'Klimt in de bomen bij de beek. Kleine zure druiven.', { zegt: 'Ze zijn zuur! Maar ze zijn van ons.' }),
  vlier: S('Vlier', [2], 'beek', 'G', .26, 'vlier plukken', 'Een struik bij het water. We koken de zwarte bessen, want rauw word je er misselijk van.', { zegt: 'Eerst koken, dan pas eten.', twijfel: ['Vlier is een struik met takken van hout.', 'Een struik met houten takken', 'Een plant met zachte groene stengels'] }),
  sleedoorn: S('Sleedoorn', [3, 4], 'bos', 'G', .25, 'sleepruimen plukken', 'Kleine blauwe pruimpjes tussen lange doornen. Na de kou zijn ze zoeter.', { zegt: 'Mijn mond trekt helemaal samen!' }),
  peer: S('Wilde peer', [2, 3], 'open', 'G', .3, 'wilde peren rapen', 'Kleine harde peertjes. We laten ze liggen tot ze zacht zijn.', { zegt: 'Hard als steen. Over een paar weken zijn ze goed.' }),
  meidoorn: S('Meidoorn', [3, 4], 'bos', '', .24, 'meidoornbessen plukken', 'Rode bessen aan een struik met doornen. Je eet enkel wat rond de pit zit.', { zegt: 'Rode bessen, scherpe doornen.' }),
  sorbus: S('Peerlijsterbes', [3], 'open', 'G', .32, 'peerlijsterbessen rapen', 'Lijkt op kleine appeltjes. Pas lekker als ze bruin en zacht zijn.', { zegt: 'De bruine zijn de lekkerste.' }),
  kweepeer: S('Kweeperen', [3], 'muur', '', .34, 'kweeperen plukken', 'Een oude boom bij de oude muren. Iemand heeft hem hier lang geleden geplant.', { zegt: 'Rauw zijn ze hard. Gekookt worden ze zacht en roze.' }),
  roos: S('Rozenbottels', [3, 4], 'open', '', .25, 'rozenbottels plukken', 'Rode bottels aan een wilde roos. Goed tegen de winterkou.', { zegt: 'De haartjes binnenin jeuken. Die halen we eruit.' }),
  rozemarijn: S('Rozemarijn', [0, 1, 2, 3, 4, 5], 'droog', '', 0, '', 'Een struik met blauwe bloemen die sterk ruikt. Lekker bij vis.', { kruid: true }),
  tijm: S('Wilde tijm', [0, 1], 'droog', '', 0, '', 'Lage kussens tussen de stenen. Lekker in de soep.', { kruid: true }),
  nepita: S('Nepita', [0, 1, 2, 3], 'droog', '', 0, '', 'Kleine blaadjes die naar munt ruiken. Lekker bij groenten.', { kruid: true }),
  laurier: S('Laurier', [0, 1, 2, 3, 4, 5], 'beek', '', 0, '', 'Harde glanzende blaadjes. Eén blad in de pot is genoeg.', { kruid: true, twijfel: ['Breek een blad. Laurier ruikt sterk en kruidig.', 'Het blad ruikt sterk en kruidig', 'Het blad ruikt naar niets'] }),
  mastiek: S('Mastiekbes', [3, 4], 'droog', '', 0, '', 'Kleine rode en zwarte bessen. We persen er olie uit om in te bakken.', { kruid: true }),
  kappertje: S('Kappertjes', [0, 1], 'muur', 'K', 0, '', 'De knopjes van een plant die in oude muren groeit. In zout worden ze lekker.', { kruid: true }),
  olijfwilg: S('Olijfwilg', [2, 3], 'open', '', .25, 'olijfwilgvruchten rapen', 'Een boompje met zilveren blad en doornen. De gele vruchtjes zijn pas lekker als ze rijp zijn.', { zegt: 'Deze is nog wrang. Die daar is rijp.', ver: 1 }), // zeldzaam: één plek per eiland
};
/* zo kent eten.js ze: q per seizoen, één mens per plek */
export const eetbaar = Object.fromEntries(Object.entries(SOORT).filter(([, s]) => !s.kruid).map(([k, s]) => [k, { naam: s.naam, q: [0, 1, 2, 3, 4, 5].map(z => s.sz.includes(z) ? s.q : 0), vol: 1, plant: k, bezig: s.bezig, zin: s.zin, zegt: s.zegt }]));

const HARD = new Set(['graniet', 'lei', 'lava', 'zandsteen']), past = s => !s.grond || (HARD.has(TEKST.grond ?? 'graniet') ? s.grond === 'G' : s.grond === 'K');
const rond = (x, z, r, f) => { for (let a = 0; a < 6.28; a += .785) if (f(x + Math.sin(a) * r, z + Math.cos(a) * r)) return true; return false; };
const h2 = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
const bomen = (x, z) => PLANTEN.reduce((n, p) => n + (p.m > .8 && Math.abs(p.x - x) < 9 && Math.abs(p.z - z) < 9), 0);
const BIJ = { // waar een soort groeit
  kust: (x, z) => hoogte(x, z) < 12 && rond(x, z, 14, (a, b) => hoogte(a, b) < .3), beek: (x, z) => rond(x, z, 5, inBeek), muur: (x, z) => PUNT.ruine && Math.hypot(x - PUNT.ruine[0], z - PUNT.ruine[1]) < 22,
  bos: (x, z) => bomen(x, z) > 2, rand: (x, z) => bomen(x, z) > 0 && rond(x, z, 14, (a, b) => bomen(a, b) > 2) && rond(x, z, 14, (a, b) => !bomen(a, b)), droog: (x, z) => !rond(x, z, 16, inBeek) && helling(x, z).s > .12, open: (x, z) => !rond(x, z, 9, inBeek) && hoogte(x, z) > 2, kamp: (x, z, K) => Math.hypot(x - K.x, z - K.z) < 34,
};
const bewaard = new WeakMap();
/* Alle groeiplaatsen op dit eiland rond dit kamp: [{ id, x, z, d }]. Vast per spel, dus niet bewaard. d = meter tot het kamp */
export function groeit(R) {
  const oud = bewaard.get(R); if (oud?.K === R.kamp) return oud.l; const l = [], K = R.kamp; let nr = 0;
  for (const [id, s] of Object.entries(SOORT)) { nr++; if (!past(s)) continue; const ver = s.ver ?? (s.bij === 'muur' ? 1 : 3); let n = 0;
    for (let i = 0; i < 500 && n < ver; i++) { const M = s.bij === 'muur' && PUNT.ruine ? { x: PUNT.ruine[0], z: PUNT.ruine[1] } : K, d = s.bij === 'muur' ? 6 + h2(i, nr) * 16 : s.bij === 'kamp' ? 19 + h2(i, nr) * 13 : 24 + 250 * (n / ver + h2(i, nr) / ver) ** 1.6, a = h2(i + 7, nr + (R.zaad % 97) * 3) * 6.28, x = +(M.x + Math.sin(a) * d).toFixed(1), z = +(M.z + Math.cos(a) * d).toFixed(1);
      if (!binnen(x, z) || hoogte(x, z) < .8 || inBeek(x, z) || helling(x, z).s > .7 || !BIJ[s.bij](x, z, K) || l.some(q => Math.hypot(q.x - x, q.z - z) < 7)) continue; l.push({ id, x, z, d: Math.hypot(x - K.x, z - K.z) }); n++; } }
  bewaard.set(R, { K, l }); return l;
}
export const kent = (R, id) => R.planten?.[id] != null;
const tezien = (s, sz) => s.toon ? s.toon.includes(sz) : s.sz.includes(sz) || s.sz.includes((sz + 1) % 6);
/* wat ziet wie hier loopt? null = niets nieuws */
export function zietPlant(R, w, T) {
  if ((T.planten?.length ?? 0) >= PER_TOCHT) return null;
  return groeit(R).find(q => Math.abs(q.x - w.x) < ZIET && Math.abs(q.z - w.z) < ZIET && !kent(R, q.id) && !T.planten?.some(p => p.id === q.id) && tezien(SOORT[q.id], R.sz)) || null;
}
/* de verkenners zijn thuis: ze tonen wat ze vonden. Eén twijfelplant tegelijk wordt een vraag, de andere kent de oudste */
export function toonPlanten(R, T) {
  const l = T.planten || []; if (!l.length || T.getoond) return; T.getoond = true; for (const q of l) if (SOORT[q.id].twijfel && !R.twijfel && R.fase === 'uitvoeren' && R.t < .9) R.twijfel = { ...q }; else leer(R, q);
  const vast = l.filter(q => q.id !== R.twijfel?.id); if (vast.length) R.nieuws.push({ soort: 'planten', l: vast.map(q => q.id) });
}
export function leer(R, q) { (R.planten ||= {})[q.id] = R.nu; if (q.d > PLUKVER) (R.zaden ||= []).push(q.id); else if (!SOORT[q.id].kruid) R.oogst[q.id] = { x: q.x, z: q.z }; }
export function kiesPlant(R, goed) { // antwoord op de twijfel
  const q = R.twijfel; if (!q) return; R.twijfel = null; leer(R, q); if (!goed) { R.buikpijn = R.nu; R.moed = Math.max(0, R.moed - 1); } R.nieuws.push({ soort: 'planten', l: [q.id], fout: !goed });
}
export function avondPlanten(R) { // niet geantwoord: de oudste zoekt het uit, er gebeurt niets. Een nieuw kruid maakt de avond gezellig
  if (R.tocht?.planten && R.tocht.fase !== 'nacht') toonPlanten(R, R.tocht); if (R.twijfel) { leer(R, R.twijfel); R.nieuws.push({ soort: 'planten', l: [R.twijfel.id] }); R.twijfel = null; }
  if (Object.entries(R.planten || {}).some(([k, nu]) => nu === R.nu && SOORT[k].kruid)) R.moed = Math.min(3, R.moed + 1);
}
/* hoogstens drie planten tegelijk: eerst wat het spel altijd kent, dan het nieuwste, dan wat het meeste geeft */
export const kiesDrie = (R, vast, nieuw) => [...vast, ...nieuw.sort((a, b) => R.planten[b] - R.planten[a] || SOORT[b].q - SOORT[a].q)].slice(0, TEGELIJK);
