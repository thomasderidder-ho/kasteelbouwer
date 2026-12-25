// Wat je kan verzamelen en telen in het eerste jaar. Pure data: beeld.js tekent het, jaar.js rekent ermee.
// Een plank is één seizoen eten voor iedereen.
import { aard } from './aard.js';
import { eetbaar, kent, kiesDrie } from './planten.js';
import { TEKST, BOMEN, BUREN, BRONNEN, PLANTEN, KASTANJES, hoogte, helling, inBeek, binnen, strandVrij, langsKust } from './land.js';

// q = planken per persoon per seizoen, in de volgorde Grastijd..Bloeitijd (0 = dan niet te vinden). vol = zoveel mensen vinden genoeg; wie er meer stuurt, haalt weinig extra.
export const VERZAMEL = {
  vissen: { naam: 'Vissen', q: [.24, .26, .25, .23, .16, .2], vol: 6, last: 'vis', doet: 'vissen', bezig: 'vissen', zin: 'Vis is er het hele jaar. In de winter is er minder.', zegt: 'Sst. Ik heb bijna een vis.' },
  schelpen: { naam: 'Schelpen', q: [.36, 0, 0, 0, .3, 0], vol: 2, bezig: 'schelpen rapen', zin: 'Mosselen op de rotsen aan het strand.', zegt: 'Onder de natte stenen zitten de meeste mosselen.' },
  blad: { naam: 'Wilde groenten', q: [.34, 0, 0, 0, 0, 0], vol: 2, bezig: 'wilde groenten plukken', zin: 'Jonge blaadjes die je kan eten. Ze groeien dicht bij het kamp.', zegt: 'Ik pluk alleen de jonge blaadjes. Oude zijn bitter.' },
  honing: { naam: 'Honing', q: [0, .5, 0, 0, 0, 0], vol: 1, bezig: 'honing halen', zin: 'Er is één bijennest, in een boom. Eén mens haalt de honing. De anderen zoeken ander eten.', zegt: 'Ik beweeg traag. Dan steken de bijen niet.' },
  vijgen: { naam: 'Vijgen', q: [0, 0, .42, 0, 0, 0], vol: 2, bezig: 'vijgen plukken', zin: 'Zoete vruchten. Gedroogd kan je ze lang bewaren.', zegt: 'De zachte vijgen zijn rijp.' },
  bramen: { naam: 'Bramen', q: [0, 0, .36, 0, 0, 0], vol: 2, bezig: 'bramen plukken', zin: 'Een grote struik vol bramen, met veel doornen.', zegt: 'Au, doornen! Maar de bramen zijn lekker.' },
  kastanjes: { naam: 'Kastanjes', q: [0, 0, 0, .44, 0, 0], vol: 4, kent: 'kastanjes', bezig: 'kastanjes rapen', zin: 'Ver lopen, maar er liggen er heel veel.', zegt: 'Met mijn voet rol ik de stekels eraf.' },
  aardbeiboom: { naam: 'Boomaardbeien', q: [0, 0, 0, .34, 0, 0], vol: 2, bezig: 'boomaardbeien plukken', zin: 'Rode, ronde vruchten uit een kleine boom.', zegt: 'Ze smaken flauw, maar je kan er veel van eten.' },
  mirte: { naam: 'Mirtebessen', q: [0, 0, 0, 0, .28, 0], vol: 2, bezig: 'mirtebessen plukken', zin: 'Blauwe bessen aan een struik dicht bij het kamp.', zegt: 'Mijn vingers zijn helemaal blauw.' },
  asperges: { naam: 'Wilde asperges', q: [0, 0, 0, 0, 0, .34], vol: 2, bezig: 'wilde asperges zoeken', zin: 'Dunne groene stengels. Ze groeien tussen de struiken.', zegt: 'Hier staat er één. Dan staan er meer.' },
  kaas: { naam: 'Melk en kaas', q: [0, 0, 0, 0, 0, .48], vol: 1, bezig: 'geiten melken', zin: 'De geiten geven nu melk. Eén mens kan ze melken.', zegt: 'Blijf eens stilstaan, geit!' },
};
Object.assign(VERZAMEL, eetbaar); // wat de verkenners kunnen ontdekken
if (TEKST.noot) Object.assign(VERZAMEL.kastanjes, TEKST.noot.eten);   // op een ander gesteente staan andere bomen, met evenveel eten
const DIER = new Set(['vissen', 'schelpen', 'honing', 'kaas']);
export function verzamelNu(R, sz = R.sz) { // vis en andere dieren altijd, en hoogstens drie planten
  const l = Object.keys(VERZAMEL).filter(k => { const V = VERZAMEL[k]; return V.q[sz] && (V.plant ? kent(R, k) && R.oogst?.[k] : !V.kent || R.bekend(V.kent)); });
  return [...l.filter(k => DIER.has(k)), ...kiesDrie(R, l.filter(k => !DIER.has(k) && !VERZAMEL[k].plant), l.filter(k => VERZAMEL[k].plant))];
}

// Telen: per veld kies je één gewas. op = planken van een vol veld (42 m², of vol), werk = zaaitijd per stuk, arm = deel dat overblijft op zandgrond.
export const MIX = ['gierst', 'kikkererwt', 'kalebas']; // het zomerveld: drie stroken naast elkaar
export const GEWASSEN = {
  mix: { naam: 'Gierst, kikkererwten en kalebassen', het: 'het zomerveld', veld: 'moes', vol: 108, op: 1, werk: 1.1, arm: .8, zin: 'Drie gewassen door elkaar. Lukt er één niet, dan zijn er nog twee.' },
  gierst: { naam: 'Gierst', het: 'de gierst', veld: 'oud', op: .6, werk: 4.2, arm: 1, zin: 'Een graan dat weinig water nodig heeft. Zaaien is veel werk.' },
  kikkererwt: { naam: 'Kikkererwten', het: 'de kikkererwten', veld: 'oud', op: .42, werk: 2.2, arm: 1, zin: 'Snel gezaaid, maar je oogst minder.' },
  gerst: { naam: 'Gerst', het: 'de gerst', veld: 'akker', op: 1, werk: 3.6, arm: .9, zin: 'Een graan dat overal groeit. Je oogst het in juni.' },
  tarwe: { naam: 'Tarwe', het: 'de tarwe', veld: 'akker', op: 1.4, werk: 3.6, arm: .5, zin: 'Geeft het meeste eten, maar enkel op goede grond. Je oogst het in juni.' },
  tuinboon: { naam: 'Tuinbonen', het: 'de tuinbonen', veld: 'akker', op: .8, werk: 3, arm: .8, zin: 'Je oogst ze al in april, vroeger dan graan.' },
};
export const gewassenVan = soort => Object.keys(GEWASSEN).filter(k => GEWASSEN[k].veld === soort);
export const armeGrond = R => !!aard(R).arm;

// Vaste groeiplaatsen rond het kamp, één keer bepaald als de plek gekozen is.
const VRIJ = ['blad', 'vijgen', 'bramen', 'aardbeiboom', 'mirte', 'asperges'];
export const STRUIK = { vijgen: 'een vijgenboom', bramen: 'een braamstruik', aardbeiboom: 'een aardbeiboom', mirte: 'een mirtestruik' };
export function groeiplaatsen(R) {
  const uit = {}, K = R.kamp, vrij = (x, z) => binnen(x, z) && hoogte(x, z) > 1.3 && helling(x, z).s < .32 && !inBeek(x, z) && Math.hypot(x - R.vuur.x, z - R.vuur.z) > 12 && [...BOMEN, ...BUREN].every(b => Math.hypot(b.x - x, b.z - z) > 6) && BRONNEN.every(b => Math.hypot(b.x - x, b.z - z) > 7) && PLANTEN.every(p => Math.hypot(p.x - x, p.z - z) > 2) && Object.values(uit).every(q => Math.hypot(q.x - x, q.z - z) > 9);
  VRIJ.forEach((k, i) => { for (let n = 0; n < 260 && !uit[k]; n++) { const a = i * 1.05 + .4 + n * 2.4, d = 21 + (n % 13) * 1.5 + (n > 120 ? 12 : 0), x = K.x + Math.sin(a) * d, z = K.z + Math.cos(a) * d; if (vrij(x, z)) uit[k] = { x: +x.toFixed(1), z: +z.toFixed(1) }; } });
  const dik = PLANTEN.filter(p => p.dik && Math.hypot(p.x - K.x, p.z - K.z) < 75), b = (dik.length ? dik : PLANTEN.filter(p => !p.soort && p.m > .9)).sort((a, b) => Math.hypot(a.x - K.x, a.z - K.z) - Math.hypot(b.x - K.x, b.z - K.z)).find(p => Math.hypot(p.x - K.x, p.z - K.z) > 18); uit.honing = { x: b.x, z: b.z };
  uit.schelpen = strandVrij(Math.max(-46, Math.min(28, langsKust(K.x, K.z) / 3)), 2); uit.kastanjes = { ...KASTANJES }; return uit;
}
