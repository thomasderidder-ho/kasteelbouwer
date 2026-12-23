// Wat je kan verzamelen en telen in het eerste jaar. Pure data: beeld.js tekent het, jaar.js rekent ermee.
// Een plank is één seizoen eten voor iedereen.
import { BOMEN, BUREN, BRONNEN, PLANTEN, STRAND, KASTANJES, hoogte, helling, kust, inBeek, binnen } from './land.js';

// q = planken per persoon per seizoen, in de volgorde Groeitijd..Bloeitijd (0 = dan niet te vinden). vol = zoveel mensen vinden genoeg; wie er meer stuurt, haalt weinig extra.
export const VERZAMEL = {
  vissen: { naam: 'Vissen', q: [.24, .28, .26, .22, .1, .18], vol: 6, last: 'vis', doet: 'vissen', bezig: 'aan het vissen', zin: 'Vis is er altijd, behalve in de Regentijd.', zegt: 'Stil. Ze bijten.' },
  schelpen: { naam: 'Schelpen', q: [.29, 0, 0, 0, .22, 0], vol: 2, bezig: 'schelpen aan het rapen', zin: 'Bij laag water liggen ze zo voor het rapen.', zegt: 'Kijk onder de natte stenen.' },
  blad: { naam: 'Bladgroenten', q: [.26, 0, 0, 0, 0, 0], vol: 2, bezig: 'jonge bladeren aan het plukken', zin: 'Jong blad, vlak bij het kamp. Later in het jaar is het bitter.', zegt: 'Enkel de jonge blaadjes.' },
  honing: { naam: 'Honing', q: [0, .44, 0, 0, 0, 0], vol: 1, bezig: 'honing aan het halen', zin: 'Eén nest in een oude boom. Eén iemand is genoeg.', zegt: 'Rustig bewegen. Dan steken ze niet.' },
  vijgen: { naam: 'Vijgen', q: [0, 0, .33, 0, 0, 0], vol: 2, bezig: 'vijgen aan het plukken', zin: 'Zoet en zwaar. Gedroogd blijven ze lang goed.', zegt: 'De zachte zijn de beste.' },
  bramen: { naam: 'Bramen', q: [0, 0, .27, 0, 0, 0], vol: 2, bezig: 'bramen aan het plukken', zin: 'Veel doornen, veel vruchten.', zegt: 'Au. Maar ze zijn lekker.' },
  kastanjes: { naam: 'Kastanjes', q: [0, 0, 0, .38, 0, 0], vol: 4, kent: 'kastanjes', bezig: 'kastanjes aan het rapen', zin: 'Ver lopen, maar er ligt genoeg voor iedereen.', zegt: 'Rol ze open met je voet.' },
  aardbeiboom: { naam: 'Boomaardbeien', q: [0, 0, 0, .27, 0, 0], vol: 2, bezig: 'aan het plukken bij de aardbeiboom', zin: 'Rode bolletjes en witte bloemen, tegelijk aan één boom.', zegt: 'Ze smaken naar bijna niets. Maar ze vullen.' },
  mirte: { naam: 'Mirtebessen', q: [0, 0, 0, 0, .17, 0], vol: 2, bezig: 'mirtebessen aan het plukken', zin: 'Kleine blauwe bessen. Dicht bij het kamp.', zegt: 'Koude vingers, blauwe vingers.' },
  asperges: { naam: 'Wilde asperges', q: [0, 0, 0, 0, 0, .25], vol: 2, bezig: 'asperges aan het zoeken', zin: 'Dunne groene stengels tussen de struiken.', zegt: 'Zie je er één, dan staan er meer.' },
  kaas: { naam: 'Melk en kaas', q: [0, 0, 0, 0, 0, .42], vol: 1, bezig: 'de geiten aan het melken', zin: 'De jonge geiten zijn er. Eén iemand kan melken.', zegt: 'Stilstaan, jij.' },
};
export const verzamelNu = (R, sz = R.sz) => Object.keys(VERZAMEL).filter(k => VERZAMEL[k].q[sz] && (!VERZAMEL[k].kent || R.bekend(VERZAMEL[k].kent)));

// Telen: per veld kies je één gewas. op = planken van een vol veld (42 m²), werk = zaaitijd per stuk, arm = deel dat overblijft op zandgrond.
export const GEWASSEN = {
  gierst: { naam: 'Gierst', het: 'de gierst', veld: 'moes', op: .6, werk: 4.2, arm: 1, zin: 'Hoge pluimen, ook zonder regen. Veel werk om te zaaien.' },
  kikkererwt: { naam: 'Kikkererwten', het: 'de kikkererwten', veld: 'moes', op: .42, werk: 2.2, arm: 1, zin: 'Lage struikjes, vlug gezaaid. Brengt minder op.' },
  gerst: { naam: 'Gerst', het: 'de gerst', veld: 'akker', op: 1, werk: 3.6, arm: .9, zin: 'Groeit ook op arme grond. Oogst in juni.' },
  tarwe: { naam: 'Tarwe', het: 'de tarwe', veld: 'akker', op: 1.4, werk: 3.6, arm: .5, zin: 'Brengt het meeste op, maar vraagt goede grond. Oogst in juni.' },
  tuinboon: { naam: 'Tuinbonen', het: 'de tuinbonen', veld: 'akker', op: .8, werk: 3, arm: .8, zin: 'Bloeit al in februari. Oogst in april, vóór al het andere.' },
};
export const gewassenVan = soort => Object.keys(GEWASSEN).filter(k => GEWASSEN[k].veld === soort);
export const armeGrond = R => R.boom === 'den';

// Vaste groeiplaatsen rond het kamp, één keer bepaald als de plek gekozen is.
const VRIJ = ['blad', 'vijgen', 'bramen', 'aardbeiboom', 'mirte', 'asperges'];
export const STRUIK = { vijgen: 'een vijgenboom', bramen: 'een braamstruik', aardbeiboom: 'een aardbeiboom', mirte: 'een mirtestruik' };
export function groeiplaatsen(R) {
  const uit = {}, K = R.kamp, vrij = (x, z) => binnen(x, z) && hoogte(x, z) > 1.3 && helling(x, z).s < .32 && !inBeek(x, z) && Math.hypot(x - R.vuur.x, z - R.vuur.z) > 12 && [...BOMEN, ...BUREN].every(b => Math.hypot(b.x - x, b.z - z) > 6) && BRONNEN.every(b => Math.hypot(b.x - x, b.z - z) > 7) && PLANTEN.every(p => Math.hypot(p.x - x, p.z - z) > 2) && Object.values(uit).every(q => Math.hypot(q.x - x, q.z - z) > 9);
  VRIJ.forEach((k, i) => { for (let n = 0; n < 260 && !uit[k]; n++) { const a = i * 1.05 + .4 + n * 2.4, d = 21 + (n % 13) * 1.5 + (n > 120 ? 12 : 0), x = K.x + Math.sin(a) * d, z = K.z + Math.cos(a) * d; if (vrij(x, z)) uit[k] = { x: +x.toFixed(1), z: +z.toFixed(1) }; } });
  const b = PLANTEN.filter(p => !p.soort && p.m > .9).sort((a, b) => Math.hypot(a.x - K.x, a.z - K.z) - Math.hypot(b.x - K.x, b.z - K.z)).find(p => Math.hypot(p.x - K.x, p.z - K.z) > 18); uit.honing = { x: b.x, z: b.z };
  const sx = Math.max(-40, Math.min(34, (K.x + STRAND.x * 2) / 3)); uit.schelpen = { x: sx, z: kust(sx) - 2 }; uit.kastanjes = { ...KASTANJES }; return uit;
}
