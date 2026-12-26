/* Ruïnes bij de landingsplaatsen: wat er staat en waar. Zuivere data, zonder tekenwerk; ruines.js bouwt de stenen.
   Thomas, 26 december 2026: "ruïne op 1 landingsplaats zichtbaar. andere landing ook met kleine ruïnes". Uitwerking: verhalen/kroniek/ruines/RUINES.md (per eiland één grote, te zien vanaf het schip, en twee kleine).
   Daarna: "Ruïne mag stenen opleveren, maar blijft wel bestaan". De losse stenen aan de voet kunnen dus geraapt worden, de muren nooit; hoeveel dat er zijn, bepalen de spelregels. zin = wat een bewoner erbij zegt.
   Eigen assen per ruïne: u loopt in de richting 'hoek' (graden, 0 = oost, 90 = zuid), v staat er rechts op. Tenzij anders gezegd is v negatief de voorkant, naar zee. Maten in meter.
   Onderdelen: muur (van, naar, hoogtes gelijk verdeeld over de lengte; gat = [plaats, breedte, onder, boven]), steen (gekapt blok), rots (natuurlijk blok), puin, vloer, trap, pijler, paal, wand (uitgehakte rotswand met deuren of gaten), teken. */
import { NAAM, EILAND, KANT } from './nu.js';
const muur = (u0, v0, u1, v1, h, o) => ({ wat: 'muur', a: [u0, v0], b: [u1, v1], h: [].concat(h), ...o });
const steen = (u, v, l, h, d, o) => ({ wat: 'steen', u, v, maat: [l, h, d], ...o });
const rots = (u, v, s, o) => ({ wat: 'rots', u, v, s, ...o });
const puin = (u, v, r, n, maat = .35, o) => ({ wat: 'puin', u, v, r, n, maat, ...o });
const vloer = (u0, v0, u1, v1, o) => ({ wat: 'vloer', a: [u0, v0], b: [u1, v1], ...o });
const trap = (u0, v0, u1, v1, breed, o) => ({ wat: 'trap', a: [u0, v0], b: [u1, v1], breed, ...o });
const pijler = (u, v, h, o) => ({ wat: 'pijler', u, v, h, ...o });
const paal = (u, v, h, r, o) => ({ wat: 'paal', u, v, h, r, ...o });
const teken = (u, v, y, naar = 0, o) => ({ wat: 'teken', u, v, y, naar, ...o });
/* de grond zelf, zie ruinegrond.js: vlakke vloer, puinhoop onder de aarde, geul, hellend vlak voor een trap */
const vlakte = (u0, v0, u1, v1, y, rand) => ({ wat: 'vlakte', a: [u0, v0], b: [u1, v1], y, rand });
const bult = (u, v, ru, rv, h, draai) => ({ wat: 'bult', u, v, ru, rv, h, draai });
const geul = (a, b, br, diep) => ({ wat: 'geul', a, b, br, diep });
const helling = (a, b, br, y0, y1) => ({ wat: 'helling', a, b, br, y0, y1 });
/* klimop langs een stuk muur, tot h meter boven het peil; groen: één plant of een groepje op een vaste plek */
const klimop = (u0, v0, u1, v1, h, kant) => ({ wat: 'klimop', a: [u0, v0], b: [u1, v1], h, kant });
const groen = (soort, u, v, m, o) => ({ wat: 'groen', soort, u, v, m, ...o });
const leeg = (u, v, r) => ({ wat: 'leeg', u, v, r });   // geen bomen: zicht vanaf het schip, of een plek waar niets groeit
/* een kamer: vier muren. h = [voor, rechts, achter, links], elk een getal of een lijst; deur = [plaats langs de voormuur, breedte] */
const kamer = (u0, v0, u1, v1, [f, r, b, l], { deur, ...o } = {}) => [muur(u0, v0, u1, v0, f, { ...(deur && { gat: [[deur[0], deur[1], 0, deur[2] ?? 1.8]] }), ...o }), muur(u1, v0, u1, v1, r, o), muur(u1, v1, u0, v1, b, o), muur(u0, v1, u0, v0, l, o)];

const PLAN = {
  dalen: {
    A: { soort: 'klein', naam: 'De akkermuur in het zand', zin: 'Deze muur gaat nog veel dieper.', x: -294, z: -217, hoek: 104, zicht: [15, 200, 24], delen: [muur(-9, 0, 8, .8, [.05, .22, .3, .16, .28, .34, .1, .24, .04], { dik: .7, gaaf: 1 }), puin(-1, .6, 2.2, 7, .3)] },
    B: { soort: 'groot', naam: 'De drie vissershuizen', zin: 'Wie hier woonde, keek uit op zijn boot.', x: 252, z: -28, hoek: 128, zicht: [44, 105, 13], delen: [
      ...kamer(-12, -3, -6.6, 3.4, [[.9, .5, .3], [.4, 1.1, 1.5], [1.6, 1.9, 1.2], [1.3, 1, .9]], { deur: [3.4, 1] }),
      ...kamer(-4.6, -2.2, 1, 4, [[1.4, 2.6, 4.1, 2.6, 1.3], [1.2, .8, .5], [.6, 1.3, 1.6], [1.6, 1.3, 1.4]], { deur: [2.8, 1.05, 1.75] }),
      ...kamer(3.6, -3.6, 9.4, 2.4, [[.6, .2, .15, .4], [.4, .7, 1.2], [1.3, .9, 1.4], [1.1, .5, .3]], { deur: [2.6, 1.1] }),
      rots(-5.6, 1.2, 1.5), rots(2.4, -2.4, 1.2), rots(10.9, .6, 1.8), rots(-13.4, .4, 1.3), vloer(-3.6, -13.6, 1, -3.4, { maat: .9, over: .8 }), puin(-9, -4.6, 3, 16), puin(5.5, -5, 3, 14), leeg(-1, -10, 13)] },
    C: { soort: 'klein', naam: 'De laadplaats van graniet', zin: 'Iemand is hier midden in het werk gestopt.', x: -142, z: 202, hoek: 44, zicht: [13, 190, 26], delen: [
      steen(-2.6, .2, 2.3, .95, 1.2, { draai: 8, gaten: 9 }), steen(1.1, .55, 2.1, .9, .56, { draai: -4, gaten: 8, rand: -1 }), steen(1.2, -.42, 2.1, .84, .54, { draai: 5, scheef: [.1, 0] }), steen(-.4, -3, 1.9, .42, 1.3, { draai: 14 }), teken(-.4, -3, .45, 0, { plat: 1 }), puin(1.5, -1.6, 1.4, 9, .16), puin(-2.4, 1.4, 1.2, 6, .2)] } },
  leirug: {
    A: { soort: 'klein', naam: 'Het molentje aan de beek', zin: 'Hier draaide het water een steen rond.', x: -366, z: -101, hoek: 60, zicht: [13, 215, 26], delen: [
      muur(-1.8, 1.4, 1.9, 1.4, [.5, .95, 1, .6]), muur(-1.8, -1.6, -1.8, 1.4, [.2, .5, .8]), steen(.5, -.4, 1.1, .2, 1.1, { rond: 1, gat: 1, scheef: [.16, .1] }), steen(1.65, -.9, .95, .19, .6, { rond: 1, scheef: [-.3, .2] }), steen(-2.5, -2.6, 1.3, .16, .3, { draai: 80 }), steen(-3, -2.5, 1.3, .16, .3, { draai: 80 }), steen(-2.3, -3.9, 1.2, .14, .3, { draai: 86 }), steen(-2.85, -3.9, 1.2, .14, .3, { draai: 84 }), puin(.5, -1.6, 1.8, 14, .3), leeg(0, -1, 4.5)] },
    B: { soort: 'klein', naam: 'De trap die afbreekt', zin: 'De trap gaat nergens meer heen.', x: -186, z: 134, hoek: 163, zicht: [16, 160, 40], delen: [trap(0, -6, .6, 5, 1.7, { over: .94 }), puin(.7, 5.8, 1.6, 14, .4), puin(-.6, 2, 1.8, 6, .3), leeg(.8, 7.5, 4), leeg(0, -4, 5), leeg(0, 1.5, 4.5), leeg(-2, -9, 4), teken(0, -6, .14, 0, { plat: 1 })] },
    C: { soort: 'groot', naam: 'De vissershuizen op de landengte', zin: 'Van hier ben je zo aan de andere zee.', x: 104, z: 79, hoek: 172, zicht: [46, 165, 13], delen: [
      ...kamer(-11, -3.4, -6.8, 3, [[.6, .9, .4], [1.1, 1.4, 1.7], [1.7, 1.4, .8], [.7, .3, .5]], { deur: [2.1, .95] }),
      ...kamer(-5.4, -3.8, -1.2, 2.8, [[1.2, 1.8, 1.1], [1.7, 2.7, 4, 3.8, 2.2], [1.8, 1.5, 1.1], [1, .6, .4]], { deur: [1.9, .95] }),
      ...kamer(.4, -3.3, 4.5, 3.1, [[.5, .2, .4], [.4, .8, 1.3], [1.5, 1.8, 1.1], [1.1, .9, .7]], { deur: [2, .95] }),
      ...kamer(6.1, -3.6, 10.3, 2.8, [[.8, 1.1, .7], [.5, .3, .6], [.9, .6, 1.2], [1.4, 1.1, .8]], { deur: [2.2, .95] }), puin(-3, -5.4, 3, 18), puin(2.4, -5, 3, 14), puin(9, -5, 3, 12), leeg(0, -10, 14)] } },
  kommen: {
    A: { soort: 'klein', naam: 'De watertrap', zin: 'Hier liepen veel mensen met kruiken.', x: -140, z: -191.5, hoek: -10, zicht: [14, 200, 30], delen: [trap(0, -4.4, 0, 5, 2, { over: 1, sleet: 1 }), muur(1.5, -3.6, 1.5, 3.4, [.4, .7, .8, .6], { dik: .5, gaaf: 1 }), steen(-1.6, 1.6, .7, .55, 1.6), puin(-2, -2, 1.4, 6, .25)] },
    B: { soort: 'groot', naam: 'De huizen tegen de witte klif', zin: 'In die gaten zaten de balken van het dak.', x: 289, z: -57, hoek: 82, zicht: [42, 45, 14], delen: [
      { wat: 'wand', lang: 23, hoog: 3.9, diep: 4.4, v: 1.6, gaten: [-8.6, -7.6, -6.7, -5.7, -4.7, -1.7, -.8, .2, 1.2, 2.1, 5.2, 6.1, 7.1, 8].map(u => [u, 2.35, .24, .26]) },
      muur(-9.6, -3.2, -9.6, 1.7, [.4, .9, 1.7, 2.2]), muur(-9.6, -3.2, -4, -3.2, [.4, .7, 1.2, .9], { gat: [[3, 1, 0, 9]] }), muur(-3.9, -3.2, -3.9, 1.7, [.9, 1.2, 1.9, 2.6]),
      muur(-2.4, -3.8, 2.7, -3.8, [1.6, 2, 1.7, .8], { gat: [[1.6, 1, 0, 9], [3.6, .5, 1, 1.6]] }), muur(-2.4, -3.8, -2.4, 1.7, [1.6, 1.8, 2.3, 2.6]), muur(2.8, -3.8, 2.8, 1.7, [.8, .4, .9, 1.6]),
      muur(4.4, -3.1, 8.8, -3.1, [.5, .3, .6], { gat: [[2.2, 1, 0, 9]] }), muur(4.4, -3.1, 4.4, 1.7, [.5, .8, 1.5, 1.9]), muur(8.9, -3.1, 8.9, 1.7, [.6, .3, .5, 1.1]), puin(-6.5, -4.6, 3, 14), puin(5, -5, 3, 18), puin(0, -1, 2, 8), leeg(0, -9, 12)] },
    C: { soort: 'klein', naam: 'De droge drinkbak', zin: 'Een drinkbak, maar waar kwam het water vandaan?', x: 146, z: 134, hoek: 20, zicht: [13, 200, 24], delen: [
      { wat: 'plaat', recht: 1, lang: 5, breed: 1.25, hoog: .8, bak: [[0, 0, 4.5, .78, .38]] },
      ...Array.from({ length: 9 }, (_, i) => [2.7 + i * 1.12, .25 * Math.sin(i * .7)]).flatMap(([u, v], i) => i === 4 || i === 7 ? [steen(u, v - .2, 1, .16, .18, { draai: 7 })] : [steen(u, v - .2, 1.05, .2, .18), steen(u, v + .2, 1.05, .2, .18)]), teken(-1.6, -.67, .55, -90)] } },
  schuin: {
    A: { soort: 'klein', naam: 'De verzakte kamer', zin: 'Dit huis is met de grond mee gegleden.', x: -465, z: 78, hoek: 82, zicht: [16, 215, 24], delen: [{ wat: 'kantel', rx: -.17, rz: .25, delen: [...kamer(-2.6, -2.2, 2.6, 2.2, [[.9, .5, .3], [.3, .6, .9], [1, .95, .8], [.9, 1, .9]], { deur: [2.5, 1], recht: 1 }), vloer(-2.2, -1.8, 2.2, 1.8, { maat: .8, over: .9 })] }, puin(3.4, -1, 2, 12), puin(0, -3.4, 2, 10)] },
    /* drie huizen op een rij met gedeelde muren (verhalen/kroniek/ruines/schuin/BOUWLIJST.md). De voorkant staat op rots en staat nog; achter de huizen slibde de geul dicht, het water bleef staan in de klei en duwde de achtermuren naar binnen.
       Hoogtes in meter boven het peil (de vloer) */
    B: { soort: 'groot', naam: 'De vissershuizen boven de kreek', zin: 'Twee deuren staan nog. Boven de derde lag hout, denk ik.', x: 362, z: 39.2, hoek: 8, peil: 5.7, zicht: [30, 12, 17], delen: [
      vlakte(-6.8, -2.8, 6.8, 2.8, 0, .5), vlakte(-7.6, -4.9, 6.6, -3, -.06, 1.3), geul([-8, 4.1], [9, 4.5], .75, .38), helling([-1.3, -5.1], [-1.6, -12.6], 1.25, -.1, -5.5),
      bult(1.1, 1.9, 2.1, 1.7, .95), bult(-1.2, 2.3, 1.6, 1.1, .5), bult(-4.8, 2.2, 1.9, .9, .35), bult(4.9, 1.7, 2.3, 1.9, 1, 12), bult(4.8, -3, 1.6, 2, 1), bult(-6.2, 1.6, 1.1, 1.5, .6),
      muur(-7.25, -3, 7.25, -3, [1.35, 1.9, 2.4, 2.45, 1.95, 2.2, 2.75, 2.35, 2.4, 1.95, 1.5, .6, .35, 1.15, .95], { gat: [[2.3, .85, -.4, 1.75], [7.7, .85, -.4, 1.78]], schil: .2, zaad: 11, hoek: [1, 1], puin: [[.15, .1, .12, .1, .2, .5, .15], .12] }),
      muur(-7, -2.8, -7, 3, [1.85, 1.7, 1.3, 1.35, .8, .5], { schil: .22, zaad: 12, puin: [.18, [.1, .2, .45]] }),
      muur(-2.4, -2.8, -2.4, 3, [2.3, 2.9, 3.7, 4.15, 3.5, 2.5, 1.5, .8], { schil: .25, zaad: 13, balk: [2.25, 5], puin: [[.12, .2, .6], [.15, .3, .9]] }),
      muur(2.4, -2.8, 2.4, 3, [2.1, 2, 1.7, 1.2, .75, .4], { schil: .2, zaad: 14, hoek: [0, 0], puin: [[.15, .5, .8], [.15, .5, .8]] }),
      muur(7, -2.8, 7, 3, [1.05, 1.5, 1.75, 1.5, .9, .5], { schil: .22, zaad: 15, puin: [[.3, .35, .4], .3] }),
      muur(-7, 3, -2.5, 3.1, [.55, .95, 1, .85, .95, .5], { dik: .45, schil: .1, zaad: 16, ruw: 1.4, puin: [.2, .25] }), muur(-2.2, 3, 2.4, 3, [.5, .15, .1, .35], { schil: .8, zaad: 17, puin: [.5, .15] }), muur(2.6, 3, 7, 3, [.35, .6, .45, .3, .55], { schil: .7, zaad: 18, puin: [.5, .15] }),
      muur(-6, -4.4, -6, -3.2, [.7, .85, 1.1, 1.2], { dik: .45, schil: 0, zaad: 19, puin: [.12, .1] }), muur(-.6, -4.4, -.6, -3.2, [.45, .7, .8, .95], { dik: .45, schil: 0, zaad: 20, puin: [.15, .15] }), muur(3.4, -4.3, 3.4, -3.2, [.3, .45, .6, .75], { dik: .45, schil: .1, zaad: 21, puin: [.2, .3] }),
      trap(-1.3, -5.1, -1.6, -12.4, 1.05, { diep: .33, sleet: 1 }), steen(-5.45, -3.55, 1, .4, .38), steen(-1.95, .2, .66, .42, 2), steen(-4.6, .1, .46, .4, .46, { rond: 1, gat: 1 }), /* de regenbak: in de rots gehakt, met een goot langs de gevel en een platte steen half eroverheen. Hij houdt nog water */
      { wat: 'kuil', u: -2.45, v: -4.15, r: .5, diep: .6 }, { wat: 'plaat', u: -2.35, v: -4.1, lang: 3, breed: 2, hoog: .1, bak: [[-.1, -.05, .8, .66, .3, 'water']], goot: [[-1.2, .55, 1.2, .5], [.1, .5, 0, .2]], kl: [.44, .4, .33, .55] }, steen(-2.02, -4.16, .72, .1, .9, { op: .75, draai: 9 }),
      klimop(-7.4, -3, -5.5, -3, 3.4), klimop(-7, -3.2, -7, -.8, 3), klimop(1.5, -3, 3, -3, 3.2, -1), klimop(-2.4, .6, -2.4, 2.9, 4),
      groen('vijg1', 1.15, 1.95, 1, { br: .95 }), groen('mastiek1', -7.6, -4.3, .8), groen('rozemarijn1', 2.5, -4.6, .75), groen('rozemarijn1', -4.3, -5.6, .55), groen('mastiek2', 8.3, -.6, .8), groen('mastiek1', 8.2, 1.4, 1), groen('mastiek1', -8.4, .8, 1.15), groen('filaria1', -8.2, 3.4, .8), groen('braam1', 5.6, .9, .7, { n: 2, r: .8 }), groen('kermeseik1', 6, -5.2, .8), groen('varen1', .2, 1.2, .8, { n: 7, r: 1.3 }), groen('varen1', -3.2, 1.9, .8, { n: 5, r: .8 }), groen('affodil1', -5, .8, .9, { n: 5, r: 1.6 }), groen('zeevenkel1', 4.4, -5.4, .9, { n: 4, r: 1 }), groen('rus1', 6.5, 4.4, .8, { n: 6, r: .9 }),
      puin(4.7, -4.4, 1.7, 16, .34), puin(1.4, 1.3, 1.7, 14, .32), leeg(-1, -9, 9), leeg(-1, 0, 7.5)] },
    C: { soort: 'klein', naam: 'Het begin van het oude pad', zin: 'Hier begon een weg.', x: 62, z: 177, hoek: 215, zicht: [17, 125, 38], delen: [
      ...Array.from({ length: 17 }, (_, i) => i).flatMap(i => [-1, 1].filter(k => i < 9 || (i * 7 + k) % 3).map(k => steen(-7 + i * .92, k * (1.15 - i * .012) + .5 * Math.sin(i * .16), .62 + .2 * (i * 5 % 3) / 3, .32 - .012 * i, .28, { draai: 6 * Math.sin(i * 3 + k) }))), steen(-7.6, 1.75, .36, 1, .34, { scheef: [.05, .07] }), teken(-7.79, 1.75, .74, 180), leeg(-6, 0, 3.6), leeg(-2, 0, 3.2), leeg(2, 0, 3), leeg(-9, 1, 4)] } },
  ruggen: {
    A: { soort: 'klein', naam: 'De regenbak in de rots', zin: 'Een bak voor regen. Nu zit er zand in.', x: 47, z: -50, hoek: 143, zicht: [12, 200, 32], delen: [{ wat: 'plaat', lang: 6.6, breed: 5, hoog: .9, bak: [[0, 0, 2.1, 1.7, .5, 'zand']], goot: [[-3.1, 1.9, -1, .5], [-3, -1.7, -1, -.5], [2.9, 1.7, 1, .5]] }, teken(1.35, 0, .92, 0, { plat: 1 }), leeg(0, 0, 4.5), puin(3.6, -1.6, 1.4, 5, .25)] },
    B: { soort: 'groot', naam: 'De pijlers van de droogplaats', zin: 'Hier hing vroeger alles vol vis.', x: -334, z: 129, hoek: 150, zicht: [40, 60, 13], delen: [
      pijler(-7, -2.6, 2), pijler(-3.6, -2.7, 1.7), pijler(-.2, -2.6, .5, { om: [1, -.2, 1.5] }), pijler(3.2, -2.5, 2.1), pijler(6.6, -2.6, 1.4), pijler(-7.1, 1.2, 1.2), pijler(-3.5, 1.3, 2.2), pijler(-.1, 1.2, 1.9), pijler(3.4, 1.4, .4, { om: [.3, 1, 1.6] }), pijler(6.7, 1.3, 2),
      ...kamer(-4.4, 5, 3.6, 8.6, [[.6, .9, .4, .7], [.8, 1.2, 1.5], [1.6, 1.3, 1.7, 1.4], [1.3, 1, .7]], { deur: [4.2, 1.6] }), puin(0, -3.6, 2.6, 10), puin(4, 3.4, 3, 12), leeg(0, -9, 12)] },
    C: { soort: 'klein', naam: 'De kleine steengroeve', zin: 'Je kan de blokken nog tellen die weg zijn.', x: 330, z: 101, hoek: 0, zicht: [14, 160, 26], delen: [
      ...[[0, 2.3, .95, 7], [.3, 1.3, .64, 6.2], [-.3, .35, .32, 5.4]].flatMap(([u, v, h, l], r) => Array.from({ length: Math.round(l / 1.1) }, (_, i) => r === 1 && i === 2 || r === 0 && i === 4 ? null : steen(u + (i + .5 - Math.round(l / 1.1) / 2) * 1.1, v, 1.09, h, 1, { scherp: 1 })).filter(Boolean)), steen(1.5, -.9, 1.05, .5, .6, { draai: 24, scherp: 1 }), steen(-2.8, -1.1, 1, .45, .55, { draai: -12, scherp: 1 }), puin(-.5, -1.4, 2, 12, .16), leeg(0, 0, 5), leeg(1.5, -4, 3)] } },
  duinen: {
    A: { soort: 'klein', naam: 'De oven van de pottenbakker', zin: 'Hier werden kruiken gebakken.', x: 73, z: 52, hoek: 41, zicht: [11, 210, 32], delen: [{ wat: 'oven', r: 1.35, hoog: .85 }, { wat: 'scherven', r: 2.6, n: 46 }, puin(1.8, -.8, 1.4, 8, .2)] },
    B: { soort: 'klein', naam: 'De meerpalen op het droge', zin: 'Wie legt er nu een boot vast in het zand?', x: 262, z: -180, hoek: 27, zicht: [15, 330, 22], delen: [paal(-4.4, 0, .95, .15), paal(-1.7, .1, .8, .16, { scheef: .12 }), paal(1.1, -.05, 1, .14), paal(3.9, .1, .55, .16, { scheef: -.22 }), steen(.2, 1.5, .85, .5, .6, { gat: 1, draai: 15 }), teken(.2, 1.19, .3, -90, { schuif: 0 }), leeg(0, 0, 5)] },
    C: { soort: 'groot', naam: 'De huizen in het duin', zin: 'Er staat een huis onder dit zand.', x: -444, z: -30, hoek: 270, zicht: [40, 275, 13], delen: [
      muur(-8.6, -1.6, -3, -1.6, [.4, 2, 4, 2.1, .5], { gat: [[2.8, .5, 1.1, 1.6]] }), muur(-3, -1.6, -3, 2.6, [.4, .2, 0]), muur(-8.6, -1.6, -8.6, 1.6, [.3, .15, 0]),
      muur(-.4, 1.4, 4.8, 1.4, [.2, 1.2, 2.1, 1.4, .3]), muur(4.8, 1.4, 4.8, 4.4, [.3, .2, 0]), pijler(2.5, 2.6, 3.5, { b: .75 }),
      ...kamer(6.8, -3.2, 11.4, 1.6, [[1, .7, .3, .1], [.1, .15, .3], [.7, 1, 1.2], [1.5, 1.4, 1.1]], { deur: [2, .95] }), vloer(7.2, -2.8, 10.4, 1, { maat: .7, over: .55 }), puin(-5.6, -3, 2, 9, .3), puin(9.6, -4.4, 2, 9, .3), leeg(1, -6, 14)] } },
  krater: {
    A: { soort: 'groot', naam: 'De kamers in de tufwand', zin: 'De trap gaat onder water gewoon door.', x: -141, z: 10, hoek: 69, zicht: [38, 80, 13], delen: [
      { wat: 'wand', lang: 23, hoog: 4.4, diep: 7, v: 0, grillig: .42, deuren: [[-6.4, 1.05, 1.9], [-2.4, 1.1, 2], [1.7, 1, 1.85], [5.9, 1.1, 1.95]], gaten: [[-4.4, 1.35, .5, .5], [3.8, 1.3, .45, .5]] }, puin(-7.6, -1.6, 1.6, 9, .3), puin(4, -1.8, 1.8, 9, .3), leeg(0, -7, 11),
      trap(7.5, -19.5, 11.7, -36.2, 2.6, { diep: 1.05, sleet: 1 }), teken(8.4, -22.5, .15, 0, { plat: 1 })] },
    B: { soort: 'klein', naam: 'De persbak in de rots', zin: 'Hier trapten ze druiven, denk ik.', x: -270, z: 141, hoek: 80, zicht: [12, 200, 32], delen: [{ wat: 'plaat', lang: 5.8, breed: 4.2, hoog: .8, bak: [[-.8, 0, 2.3, 2.1, .34], [1.75, 0, .8, .8, .62, 'aarde']], goot: [[.3, 0, 1.45, 0]] }, leeg(0, 0, 4), puin(-3, -1.6, 1.4, 5, .25)] },
    C: { soort: 'klein', naam: 'De voet van een vuurbaken', zin: 'Dit vuur zag je ver op zee.', x: 154, z: -223, hoek: 0, zicht: [12, 330, 30], delen: [{ wat: 'ring', r: 1.55, h: [.7, .95, .8, .45, .6, .9], dik: .5 }, { wat: 'roet', r: 1.15 }, puin(.6, -2, 1.6, 12, .28), leeg(0, 0, 4)] } },
  vulkaan: {
    A: { soort: 'klein', naam: 'De vloer onder de as', zin: 'Eerst een vloer, dan as, dan pas gras.', x: -12, z: 214, hoek: 100, zicht: [11, 100, 26], delen: [vloer(-2.6, -1.6, 2.4, 1.2, { maat: .62, over: .97, op: .1 }), { wat: 'as', a: [-3.2, 0], b: [3, 0], hoog: .55, diep: 2.6 }, steen(-.2, -1.95, 1.3, .3, .4), teken(-.2, -1.95, .31, 0, { plat: 1 }), leeg(0, 0, 3.5)] },
    B: { soort: 'klein', naam: 'De muur onder de lava', zin: 'De muur was er eerder dan de rots.', x: 375, z: 79, hoek: 268, zicht: [17, 210, 22], delen: [muur(-8, 0, 2.4, .3, [.3, .7, .95, .8, .95, .9], { dik: .65, gaaf: 1 }), { wat: 'tong', u: 4.6, v: 0, lang: 5.6, breed: 3.4, hoog: 1 }, puin(-6, -1.2, 1.8, 8, .28)] },
    C: { soort: 'groot', naam: 'De wachthuizen van het vertrek', zin: 'Allemaal deuren naar de zee. Alsof ze wachtten.', x: -279, z: 152, hoek: 200, zicht: [46, 190, 13], delen: [
      muur(-12.6, 2.2, 12.6, 2.2, [1.2, 1.8, 2, 1.7, 1.9, 1.3, 1.6, 2, 1.8, 1.1], { dik: .75 }), ...[[-12.4, 1.1], [-7.5, 1.5], [-2.5, 4], [2.5, 1.2], [7.5, 1.7], [12.4, .8]].map(([u, h]) => muur(u, 2.2, u, -1.9, [Math.min(2.6, h), h, h * .9, h * .55], { dik: .65 })),
      ...[[-12.4, .6, -10.6], [-8.8, .9, -7.5], [-7.5, .5, -5.9], [-3.9, 1.2, -2.5], [-2.5, 1.4, -1], [1, .7, 2.5], [2.5, .9, 4], [6.1, .4, 7.5], [7.5, 1.1, 9], [10.8, .8, 12.4]].map(([a, h, b]) => muur(a, -1.9, b, -1.9, [h, h * .85], { dik: .6 })), puin(-5, -3.4, 3, 14), puin(5, -3.6, 3.4, 18), leeg(0, -8, 14)] } } };

const kaart = r => { const a = r.hoek * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return (u, v) => [r.x + u * c - v * s, r.z + u * s + v * c]; };
/* de ruïnes van dit eiland, met op() = van eigen assen naar het land */
/* UIT sinds 26-12-2026 (Thomas: "Ruïnes zien er kunstmatig uit"): eerst opnieuw maken. Zolang dit op false staat, zijn er geen muren, geen stenen om te rapen en geen blik in de aankomstfilm. Bekijken kan met ?ruines in het adres */
const AANGEZET = false || !!globalThis.location && new URLSearchParams(globalThis.__q ?? location.search).has('ruines');
export const RUINES = Object.entries(AANGEZET && PLAN[NAAM] || {}).map(([kant, r]) => ({ kant, ...r, op: kaart(r) }));
/* rapen: het vak waar de meeste losse stenen liggen, en hoeveel er in beeld liggen (geen spelhoeveelheid); null als er geen puin is */
for (const r of RUINES) { const P = r.delen.filter(d => d.wat === 'puin').sort((a, b) => b.n - a.n); if (P.length) { const [x, z] = r.op(P[0].u, P[0].v); r.rapen = { x, z, stenen: P.reduce((n, d) => n + d.n, 0) }; } else r.rapen = null; }
/* de ruïne bij de gekozen aanlegplaats, voor de spelregels */
export const LANDRUINE = RUINES.filter(r => r.kant === KANT).map(r => ({ kant: r.kant, puin: !!r.rapen, x: r.rapen?.x, z: r.rapen?.z }))[0] ?? null;
/* waar geen plant of losse steen mag staan: lijnen [x0, z0, x1, z1, halve breedte] en cirkels voor bomen */
const LIJN = [], OPEN = []; for (const r of RUINES) { r.straal = 4; const zie = L => { for (const d of L) { const l = (a, b, w) => { const p = r.op(...a), q = r.op(...b); LIJN.push([...p, ...q, w, d.wat]); r.straal = Math.max(r.straal, Math.hypot(...a) + 1, Math.hypot(...b) + 1); };
  if (d.wat === 'kantel') zie(d.delen); else if (d.wat === 'muur') l(d.a, d.b, (d.dik ?? .55) / 2 + .1); else if (d.wat === 'trap') l(d.a, d.b, d.breed / 2); else if (d.wat === 'vloer') l([(d.a[0] + d.b[0]) / 2, d.a[1]], [(d.a[0] + d.b[0]) / 2, d.b[1]], Math.abs(d.b[0] - d.a[0]) / 2); else if (d.wat === 'wand') l([-d.lang / 2 + 1, d.v + 1.6], [d.lang / 2 - 1, d.v + 1.6], 2.6);
  else if (d.wat === 'plaat') l([-d.lang / 2 + d.breed / 2, 0], [d.lang / 2 - d.breed / 2, 0], d.breed / 2); else if (d.wat === 'tong') l([d.u - d.lang / 3, d.v], [d.u + d.lang / 3, d.v], d.breed / 2); else if (d.wat === 'as') l(d.a, d.b, 1.6); else if (['oven', 'ring'].includes(d.wat)) l([0, 0], [.01, 0], d.r + .4); else if (d.wat === 'pijler') l([d.u, d.v], [d.u + .01, d.v], .55);
  else if (d.wat === 'steen') l([d.u, d.v], [d.u + .01, d.v], Math.max(d.maat[0], d.maat[2]) * .5); else if (d.wat === 'rots') l([d.u, d.v], [d.u + .01, d.v], d.s * .8); else if (d.wat === 'leeg') OPEN.push([...r.op(d.u, d.v), d.r]); } }; zie(r.delen); }
/* een grote ruïne is vanaf het schip te zien: tussen haar aanlegplaats en de muren staat niets hoogs. [schip, ruïne, halve breedte] */
const ZICHT = RUINES.filter(r => r.soort === 'groot' && EILAND?.aanleg?.[r.kant]).map(r => { const a = EILAND.aanleg[r.kant], x = a.x - a.naar[0] * 105, z = a.z - a.naar[1] * 105, l = Math.hypot(r.x - x, r.z - z); return [x, z, (r.x - x) / l, (r.z - z) / l, l, r.straal + 2]; });
const inZicht = (x, z) => ZICHT.some(([a, b, c, s, l, w]) => { const t = (x - a) * c + (z - b) * s; return t > 0 && t < l && Math.abs((z - b) * c - (x - a) * s) < 2 + w * t / l; });
/* wie aan land gaat bij de grote ruïne, ziet ze meteen: het land tussen het strand en de muren ligt niet onder de nevel van onbekend land */
const HIER = RUINES.find(r => r.soort === 'groot' && r.kant === KANT), AAN = HIER && EILAND.aanleg?.[KANT];
export const vanStrandTeZien = (x, z) => { if (!AAN) return false; const dx = HIER.x - AAN.x, dz = HIER.z - AAN.z, t = Math.max(0, Math.min(1, ((x - AAN.x) * dx + (z - AAN.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - AAN.x - dx * t, z - AAN.z - dz * t) < HIER.straal + 9; };
/* staat (x, z) op een muur of een ander stuk van een ruïne? m = extra ruimte */
export const inRuine = (x, z, m = 0) => RUINES.some(r => Math.hypot(r.x - x, r.z - z) < r.straal + 4 + m) && LIJN.some(([a, b, c, d, w]) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a - dx * t, z - b - dz * t) < w + m; });
/* ook grote losse stenen blijven uit het zicht op een ruïne */
export const steenWijkt = (x, z, s) => s > .3 && (inRuine(x, z, s * .7) || s > .5 && OPEN.some(([a, b, r]) => Math.hypot(a - x, b - z) < r) || s > .9 && inZicht(x, z));
/* planten die moeten wijken: bomen ook uit de kamers en uit het zicht, struiken enkel van de muren zelf, kruiden mogen tot tegen de steen */
export const wijktVoorRuine = p => { const hoog = p.g === 0 || p.g === 1 && p.m > .55; if (hoog && (OPEN.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r) || (p.g === 0 || p.m > 1.1) && inZicht(p.x, p.z))) return true; return inRuine(p.x, p.z, p.g === 0 ? 1.3 : p.g === 1 ? .35 * Math.min(1.5, p.m) + .1 : 0); };
/* vakken waar mensen liever omheen lopen: elke meter muur een punt */
export const MUURPUNTEN = LIJN.filter(l => !['vloer', 'trap'].includes(l[5])).flatMap(([a, b, c, d]) => { const n = Math.max(1, Math.round(Math.hypot(c - a, d - b))); return Array.from({ length: n + 1 }, (_, i) => ({ x: a + (c - a) * i / n, z: b + (d - b) * i / n })); });
