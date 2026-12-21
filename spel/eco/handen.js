/* Handen per seizoen (Thomas 21 dec 13:01).
   Hoeveel groot werk je per seizoen kan laten doen, hangt af van het aantal bewoners. Maar hoe meer bewoners, hoe meer noden:
   huizen onderhouden, water dragen, kinderen en ouderen, meer velden. Daarnaast heeft elk van de zes seizoenen zijn eigen
   vaste werk (ploegen, oogsten, dorsen): drukke seizoenen laten weinig handen vrij, kalme seizoenen veel.
   Soms kan het dorp extra werk verzetten: seizoensarbeiders die met het schip meekomen (niet elk jaar), en na een feest werkt
   iedereen een seizoen lang met meer goesting.

   Eenheid: mensseizoenen, zoals vrijeArbeid in eco.js (één eco-kwartier = 12 speldagen). last(s) is wat er van de vrije handen
   afgaat in het lopende van de zes seizoenen; bouw.dag trekt het af van het budget, drukte rekent ermee. */
import * as KL from './kalender.js';

// vast seizoenswerk per persoon (deel van een mensseizoen), bovenop het veldwerk dat eco.js al per kwartier telt.
// Zaaitijd: ploegen en zaaien; Regentijd: kalm (korte dagen, regen; snoeien en herstellen); Bloeitijd: enten, lammeren;
// Groeitijd: wieden, schip lossen; Oogsttijd: maaien en dorsen (het drukst); Droge tijd: druiven, vijgen en kalk.
export const RITME = [.07, .0, .03, .04, .13, .07];
export const RITMEWOORD = ['druk', 'kalm', 'gewoon', 'gewoon', 'het drukst', 'druk'];
// noden die meegroeien: onderhoud per huis, en zorg die sneller dan lineair groeit (een groter dorp vraagt meer regelen)
export const NOOD = { huis: .025, zorg: .0015, vanaf: 15 };

export function noden(s) {
  const m = s.mensen, over = Math.max(0, m - NOOD.vanaf);
  return (s.huizen || 0) * NOOD.huis + over * over * NOOD.zorg;
}
export function seizoenswerk(s, k = KL.zesde(KL.jdag(s))) { return s.mensen * (RITME[k] ?? 0); }
// extra handen: seizoensarbeiders (tot het einde van hun seizoen) en feestgoesting (één seizoen)
export function extra(s) {
  let h = 0; const sa = s.arbeiders, d = s.dagNr || 0;
  if (sa && d < sa.tot) h += sa.n * .55;
  if (s.goesting && d < s.goesting.tot) h += s.mensen * .6 * .1;
  return h;
}
export function last(s) { return seizoenswerk(s) + noden(s) - extra(s); }

/* het overzicht voor het voorbereiden: hoeveel handen, waar gaan ze heen, hoeveel blijft er voor groot werk */
export function overzicht(s, werkers, veld) {
  const k = KL.zesde(KL.jdag(s)), sw = seizoenswerk(s, k), nd = noden(s), ex = extra(s);
  const vrij = Math.max(0, werkers - veld - sw - nd + ex);
  return { k, werkers, veld, seizoen: sw, noden: nd, extra: ex, vrij, deel: werkers > 0 ? vrij / werkers : 0, woord: RITMEWOORD[k] };
}

/* seizoensarbeiders: met het schip in de Groeitijd, niet elk jaar (kans), als het dorp ze kan voeden en betalen.
   Ze blijven de Groeitijd en de Oogsttijd (16 dagen). */
export const ARBEIDERS = { kans: .45, per: 4, munten: 2, eten: 1, vanaf: 12 };
export function aanbodArbeiders(s, R = s.R) {
  if (s.mensen < ARBEIDERS.vanaf || (s.arbeidersJaar === s.jaar)) return null;
  s.arbeidersJaar = s.jaar; if (R() > ARBEIDERS.kans) return null;
  const n = Math.max(3, Math.min(8, Math.round(s.mensen / 10) + 2));
  return { n, munten: n * ARBEIDERS.munten, eten: n * ARBEIDERS.eten };
}
export function neemArbeiders(s, a) {
  if (!a || s.munten < a.munten) return false;
  s.munten -= a.munten; s.voorraad.graan = Math.max(0, (s.voorraad.graan || 0) - a.eten);
  s.arbeiders = { n: a.n, tot: (s.dagNr || 0) + 16 };
  s.kroniek.push({ jaar: s.jaar, wat: `${a.n} seizoensarbeiders komen mee met het schip: ze helpen tot na de oogst` });
  return true;
}
/* na het oogstfeest: een seizoen lang meer goesting */
export function feest(s) { s.goesting = { tot: (s.dagNr || 0) + KL.DAGEN6 }; }

/* Ploegen: wat de speler voelt. Een groot werk vraagt een ploeg die er het seizoen mee bezig is; kleine klussen (een akker,
   een boomgaard, een omheining) delen met drie een ploeg. Hoeveel ploegen er zijn, volgt uit de vrije handen van dit seizoen:
   meer bewoners = meer ploegen, maar de noden groeien sneller mee; in de Oogsttijd zijn er weinig, in de Regentijd veel. */
export const PLOEG = 3.5;   // mensseizoenen vrije handen per ploeg
// winplaatsen, werkplaatsen van meesters (die brengen hun eigen volk mee) en hutten (onderdak willen ze altijd) vragen geen ploeg
export const VRIJ = new Set(['houthakker', 'raapplaats', 'leemput', 'hut']);
export const gewicht = (pr, P = {}) => VRIJ.has(pr.soort) || P.werk ? 0 : (pr.ploeg || P.ploeg || pr.arbeid >= .4) ? 1 : 1 / 3;
export function ploegen(s, werkers, veld) { return Math.max(2, Math.floor(overzicht(s, werkers, veld).vrij / PLOEG)); }
export function bezet(s, PLAN = {}) { let n = 0; for (const pr of s.projecten) if (pr.fase !== 'klaar') n += gewicht(pr, PLAN[pr.soort]); return n; }
