/* Water oversteken: welke oversteek past waar, en wat kost hij? Zuivere data en rekenwerk, zonder tekenwerk.
   Er is geen vaste volgorde van plank naar steen. Elke soort krijgt een kost in mensdagen over de tijd die de bewoners vooruitkijken:
   bouwen + onderhoud + kans dat hij wegspoelt + de dagen dat je er niet over kan. De laagste kost wint. Groeit het dorp of wordt de last zwaarder, dan verschuift de keuze vanzelf.

   Uit bronnen (zie het document): grens voor waden = diepte x snelheid, 0,6 m2/s voor volwassenen en 0,4 voor kinderen (Australian Rainfall and Runoff, project 10);
   dieren niet dieper dan 0,6 m (US Forest Service, paarden); boomstambrug 10 tot 12 m en 4 tot 10 jaar, stenen boog tot 20 m, metselwerk per m3 (handleiding roadsforwater.org).
   Eigen aannames: alles met AANNAME erbij. */
import { waterjaar, SEIZ, diepte } from '../kern/js/waterloop.js';
export const NAAM = ['Zaaitijd', 'Wintertijd', 'Bloeitijd', 'Grastijd', 'Oogsttijd', 'Droge tijd'];
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* wat het gesteente met de rivier doet. water: welke rekenregel uit waterloop.js; wild: hoe hard de afvoer op en neer gaat (AANNAME);
   schaal: welk deel van het water bovengronds blijft (AANNAME); bodem: wat er in de bedding ligt; steen: hoe goed je er een boog of platen uit haalt (0 tot 1, AANNAME); plaat: breekt in lange platen */
export const GROND = {
  graniet: { naam: 'Graniet', water: 'graniet', wild: .9, bodem: 'keien', steen: .7, plaat: .5, kei: 1 },
  leisteen: { naam: 'Leisteen', water: 'graniet', wild: 1.05, bodem: 'grind', steen: .6, plaat: 1, kei: .4 },
  kalk: { naam: 'Kalksteen', water: 'kalk', wild: .55, bodem: 'rots', steen: 1, plaat: .6, kei: .6 },
  klei: { naam: 'Kalk op klei', water: 'klei', wild: 1.3, bodem: 'klei', steen: .8, plaat: .2, kei: .2 },
  vulkaan: { naam: 'Vulkaan', water: 'graniet', schaal: .5, wild: 1.5, bodem: 'grind', steen: .85, plaat: .1, kei: .9 } };

/* snelheid van een steile beek met keien (Jarrett 1984: ruwheid 0,32 x verval^0,38 x diepte^-0,16) */
export const snelheid = (d, verval) => d <= .01 ? 0 : d ** (2 / 3) * Math.sqrt(verval) / (.32 * verval ** .38 * d ** -.16);
const debiet = (d, w, verval) => d * w * snelheid(d, verval);
/* diepte bij een debiet: bij stijgend water wordt de stroom ook breder; talud = hoeveel breder per meter stijging */
export function diepteBij(q, { breed, verval, talud = 3 }) { let a = 0, b = 12; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; debiet(m, breed + Math.max(0, m - .7) * talud, verval) < q ? a = m : b = m; } return a; }

/* gemeten of elders berekende standen: [gemiddelde dag, gewone hoogwaterdag, korte vloedgolf] in m diepte. AANNAME: de hoogwaterdag komt op 1 dag op 10 voor (z = 1,3), de vloedgolf eens per seizoen (z = 2,1) */
const tussen = ([a, b, c], z) => z < 0 ? a * Math.exp(.45 * z) : z < 1.3 ? a + (b - a) * z / 1.3 : b + (c - b) * (z - 1.3) / .8;
/* de rivier op één plek, over zes seizoenen. groot: debiet in de natste tijd (m3/s). poel = diepte die blijft staan achter een zandbank. z = hoe uitzonderlijk de dag is (0 = gewoon, 2,1 = eens per seizoen, 3,2 = om de tien jaar) */
export function rivier(plek, grond = 'graniet') { const G = GROND[grond], J = waterjaar(G.water), staat = plek.standen, dag = (s, z) => plek.groot * (G.schaal ?? 1) * J[s].afvoer * Math.exp(G.wild * z - G.wild ** 2 / 2), poel = plek.poel ?? 0, d = (s, z) => staat ? tussen(staat[s], z) : poel + diepteBij(dag(s, z), plek) * (poel ? .5 : 1);
  return SEIZ.map((_, s) => ({ naam: NAAM[s], gewoon: d(s, 0), hoog: d(s, 2.1), ramp: d(s, 3.2), op: z => d(s, z) })); }
/* welk deel van de tijd staat het water hoger dan x meter? */
const kansOp = (S, x) => { let a = -4, b = 4; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; S.op(m) < x ? a = m : b = m; } const t = 1 / (1 + .2316419 * Math.abs(a)), p = .3989423 * Math.exp(-a * a / 2) * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return a > 0 ? p : 1 - p; };

/* wie of wat moet erover: hoogste diepte (m) en hoogste diepte x snelheid (m2/s) */
export const LAST = { voet: { naam: 'te voet', diep: .5, dv: .4, breed: .4 }, ezel: { naam: 'ezel met last', diep: .5, dv: .5, breed: 1.2 }, kar: { naam: 'kar', diep: .4, dv: .4, breed: 2.2 } };   // voet = met kinderen; ezel en kar: AANNAME, lager dan de 0,6 m voor paarden
const waadDiep = (last, verval, traag = 1) => { const L = LAST[last]; let d = 0; while (d < L.diep && (d + .01) * traag * snelheid(d + .01, verval) <= L.dv) d += .01; return d; };

/* hoe ver men vooruitkijkt en hoeveel handen er zijn. gang: hoeveel keer per dag iemand over moet; vrij: dagen per persoon die er in één droog seizoen voor bouwen overblijven (AANNAME) */
export const FASE = { kamp: { naam: 'Kamp', jaren: 1, volk: 8, gang: 6, kunde: 0, vrij: 3 }, hutten: { naam: 'Eerste hutten', jaren: 5, volk: 18, gang: 14, kunde: 1, vrij: 10 }, dorp: { naam: 'Dorp', jaren: 20, volk: 40, gang: 40, kunde: 2, vrij: 14 }, groot: { naam: 'Groot dorp', jaren: 60, volk: 90, gang: 110, kunde: 3, vrij: 14 } };
const WACHT = .012;   // negen op de tien wachten gewoon tot het water zakt; de tiende loopt om en verliest ruim een uur (AANNAME)
const DRUK = [1, .4, .8, 1, 1.4, 1.2];   // in de winter moet men minder vaak over, in de oogst vaker (AANNAME)

/* elke soort geeft: kan (of waarom niet), dagen werk, onderhoud per jaar, kans per jaar dat hij wegspoelt, deel van het jaar dat hij dicht is, en maten om te tekenen */
export function soorten(plek, grond, last, fase) { const G = GROND[grond], F = FASE[fase], L = LAST[last], R = rivier(plek, grond), bodem = plek.bodem ?? G.bodem, w = plek.breed, nat = Math.max(...R.map(r => r.gewoon)), droogst = Math.min(...R.map(r => r.gewoon)), hoog = Math.max(...R.map(r => r.hoog)), ramp = Math.max(...R.map(r => r.ramp)), talud = plek.talud ?? 3;
  const dicht = grens => R.map(r => kansOp(r, grens)), gem = a => a.reduce((x, y) => x + y) / a.length, zacht = bodem === 'klei' || bodem === 'zand', over = w + Math.max(0, hoog - .7) * talud + 1, wel = c => c.find(([fout]) => fout)?.[1] ?? null, uit = [];
  const zet = (id, naam, o) => uit.push({ id, naam, onderhoud: 0, weg: 0, ...o });
  const wd = waadDiep(last, plek.verval, plek.traag);
  zet('voorde', 'Voorde', { fout: wel([[zacht && last !== 'voet', 'de bodem is te zacht voor hoeven en wielen'], [plek.oever > 2.5 && last !== 'voet', 'de oever is te hoog en te steil']]), dagen: last === 'kar' ? 12 : 2, onderhoud: 1, sluit: dicht(zacht ? wd * .7 : wd), grens: zacht ? wd * .7 : wd, uitleg: 'te doorwaden tot ' + Math.round(wd * (zacht ? 70 : 100)) + ' cm' });
  { const top = Math.min(nat + .15, .75), kei = .5, v = (plek.traag ?? 1) * snelheid(hoog, plek.verval), vast = 1.22 * Math.sqrt(1.65 * 9.81 * kei); zet('stap', 'Stapstenen', { fout: wel([[last !== 'voet', 'een ezel of kar kan er niet over'], [w > 14, 'te breed: meer dan twintig stenen'], [zacht, 'de stenen zakken weg'], [nat > .6, 'het water is er te diep voor']]), dagen: Math.ceil(w / .65) * (1.6 - G.kei), onderhoud: 1, weg: v > vast ? .5 : .08, sluit: dicht(top), top, uitleg: 'droog tot ' + Math.round(top * 100) + ' cm water' }); }
  { const onder = Math.min(plek.oever, nat + Math.max(0, 10.4 - w) / talud), lang = w + Math.max(0, onder - nat) * talud + 1.6; zet('stam', 'Boomstam', { fout: wel([[last !== 'voet', 'te smal voor een ezel'], [w > 10.4 || onder < nat + .2, 'geen stam is zo lang en nog te verslepen']]), dagen: 4 + lang * .8, onderhoud: .5, weg: Math.max(1 / 7, kans(R, onder)), sluit: dicht(onder), top: onder, lang, uitleg: 'één stam van ' + lang.toFixed(0) + ' m, van oever tot oever' }); }
  { const top = nat + .35, n = Math.max(1, Math.ceil((w + .35 * talud) / 2.2)); zet('platen', 'Platenbrug', { fout: wel([[G.plaat < .5, 'het gesteente breekt niet in lange platen'], [zacht, 'de steenstapels zakken weg'], [last === 'kar', 'te smal voor een kar'], [w > 24, 'te breed'], [nat > .9, 'te diep om steenstapels te zetten']]), dagen: n * 22 / G.plaat, onderhoud: 2, weg: .5 * kans(R, top + .5), sluit: dicht(top), top, n, uitleg: 'platen van ruim 2 m op steenstapels; hoogwater loopt erover' }); }
  { const top = nat + .45, n = Math.max(1, Math.ceil((w + .45 * talud) / 3.2)), rots = bodem === 'rots'; const fout = wel([[last === 'kar', 'te smal voor een kar'], [nat > 1.4, 'te diep om palen te zetten'], [rots, 'in kale rots krijg je geen paal']]), dagen = n * (last === 'ezel' ? 9 : 5) + 3;
    zet('plank', 'Loopplank op palen', { fout, dagen, onderhoud: 2 + dagen * .1, weg: Math.max(1 / 6, kans(R, top)), sluit: dicht(top), top, n, uitleg: 'blijft staan; wat wegdrijft, maak je opnieuw' });
    const s = dicht(top * .85); s[1] = 1; zet('seizoen', 'Seizoensbrug', { fout: fout ?? (F.kunde < 1 ? 'pas zinvol als men meer dan een jaar blijft' : null), dagen: dagen * 1.1, onderhoud: 2 + dagen * .12, weg: .05, sluit: s, top, n, uitleg: 'los dek aan een touw; in de Wintertijd ligt het op de oever' }); }
  zet('veer', 'Veer aan een touw', { fout: wel([[droogst < .45, 'in de droge tijd te ondiep om te varen'], [!plek.poel && snelheid(nat, plek.verval) > 1.8, 'de stroom is te sterk'], [w < 12, 'te smal: een brug is dan eenvoudiger'], [F.kunde < 1, 'niemand kan de hele dag veerman zijn']]), dagen: last === 'kar' ? 70 : 35, onderhoud: 8 + F.gang * .8, weg: .06, sluit: dicht(nat * 1.5), top: nat * 1.5, uitleg: 'vlot of schuit langs een gespannen touw; iemand moet varen' });
  { const top = Math.max(plek.oever + .3, hoog + .5), enkel = over <= 9 ? 1 : over <= 13 ? 1.5 : 0, n = enkel ? 0 : Math.ceil(over / 8) - 1, b = Math.max(1.2, L.breed + .3); zet('hout', 'Houten brug', { fout: wel([[n && nat > 1.4, 'te diep voor tussensteunen'], [F.kunde < 2, 'vraagt een timmerman en een ploeg'], [over > 40, 'te breed']]), dagen: (30 + over * 5 * (enkel || 1.3)) * (.6 + b * .3) + n * 25, onderhoud: 3 + over * .3, weg: Math.max(1 / 20, kans(R, top) + n * .03), sluit: dicht(top + .3), top, n, over, schoor: enkel === 1.5, uitleg: (n ? n + ' tussensteun' + (n > 1 ? 'en' : '') : 'in één sprong') + ', dek boven het hoogwater' }); }
  { const b = Math.max(1.8, L.breed + .5), stevig = !zacht || F.kunde > 2, een = over <= (plek.rots ? 20 : 14), n = een ? 1 : Math.ceil(over / 8), m3 = 3.94 * (over / n) ** 1.2 * n * b / 3, top = Math.max(over / n / 2 + .4, hoog + 1); zet('boog', 'Stenen boogbrug', { fout: wel([[n > 1 && nat > 1.4, 'te diep voor tussensteunen'], [F.kunde < 3 && !(F.kunde === 2 && over <= 8), 'vraagt metselaars en meer mensen dan er zijn'], [!stevig, 'de oever geeft mee'], [over > 45, 'te breed']]), dagen: m3 * 12 / (.4 + .6 * G.steen) * (plek.rots ? 1 : 1.25), onderhoud: 2, weg: zacht ? 1 / 40 : n > 1 ? 1 / 80 : 1 / 200, sluit: dicht(top), top, n, over, m3, uitleg: Math.round(m3) + ' m³ steen, eerst een houten mal' }); }
  for (const o of uit) { o.dichtDeel = gem(o.sluit); const j = F.jaren; o.kost = { bouw: o.dagen, zorg: o.onderhoud * j, verlies: o.weg * o.dagen * Math.max(0, j - .5), wacht: gem(o.sluit.map((v, s) => v * DRUK[s])) * 365 * F.gang * WACHT * j }; o.totaal = o.kost.bouw + o.kost.zorg + o.kost.verlies + o.kost.wacht; if (!o.fout && o.dichtDeel > .6) o.fout = 'het grootste deel van het jaar staat het water te hoog'; if (!o.fout && o.dagen > F.volk * F.vrij) o.fout = 'te veel werk: ' + Math.round(o.dagen) + ' dagen, en er zijn ' + F.volk + ' paar handen'; }
  uit.sort((a, b) => !!a.fout - !!b.fout || a.totaal - b.totaal); return { lijst: uit, rivier: R, hoog, ramp, nat, over }; }
/* kans per jaar dat het water minstens één keer tot x komt: zes seizoenen met elk ongeveer vier buien die los van elkaar staan (AANNAME) */
function kans(R, x) { return 1 - R.reduce((p, r) => p * (1 - kansOp(r, x)) ** 4, 1); }
/* wat het kost om een brug op een betere plek te zetten: mensdagen per jaar als iedereen m meter verder moet lopen (1,1 m/s, werkdag van 9 uur) */
export const omweg = (m, fase) => m / 1.1 / 3600 / 9 * FASE[fase].gang * 365;
export const beste = (...a) => soorten(...a).lijst[0];

/* herkenbare plekken langs dezelfde rivier; groot is het debiet in de natste tijd */
export const PLEK = {
  /* de rivier van het eerste eiland bij (9, 46.6); standen uit de thread over de monding (waterloop.js, functie rivier, tak 36nu5a). traag: past de snelheid aan hun cijfers aan */
  eiland: { naam: 'Rivier van het eerste eiland', breed: 7, verval: .015, traag: .46, oever: 1.9, talud: 6, groot: 3.4, standen: [[.70, 1.14, 2.1], [.52, .91, 1.2], [.67, 1.28, 1.5], [.46, .77, .9], [.23, .26, .3], [.16, .18, .2]] },
  breed: { naam: 'Brede, vlakke plek', breed: 11, verval: .015, oever: 1.1, talud: 6, groot: 4 },
  smal: { naam: 'Smalle plek tussen hoge oevers', breed: 4.5, verval: .03, oever: 2.6, talud: .8, groot: 4, rots: true, bodem: 'rots' },
  laag: { naam: 'Trage benedenloop', breed: 18, verval: .0015, oever: 1.2, talud: 8, groot: 5.5, bodem: 'zand' },
  mond: { naam: 'Diepe monding, groter eiland', breed: 26, verval: .0005, oever: 1, talud: 6, groot: 8, poel: 1.6, bodem: 'zand' } };
/* op klei is er geen rots: ook de smalle plek heeft zachte, lagere oevers */
export const plekOp = (id, grond) => id === 'eiland' && grond !== 'graniet' ? { ...PLEK.eiland, standen: null } : id === 'smal' && grond === 'klei' ? { ...PLEK.smal, rots: false, bodem: 'klei', oever: 1.9, talud: 2 } : PLEK[id];
