/* Hoe een gekapt stuk bos terugkomt. Dit is realisme in het beeld, geen beheer: het dorp kapt zelf en de houtvoorraad loopt vanzelf.
   De speler beslist enkel mee over één dorpsregel, waarover de raad stemt: wat doen we na het kappen? (zie REGEL)
   Een stuk bos is { soort, j, leven, zaad, plant }:
     j      jaren sinds de kap (leeftijd van de scheuten op de stronk)
     leven  deel van de stronken dat nog leeft
     zaad   jaren dat er bos uit zaad of aanplant groeit; telt enkel als er geen stronken uitlopen
     plant  '' vanzelf, 'bos' heraangeplant, 'gaard' vruchtbomen op ruime afstand
   Tijd: 1 speljaar staat voor ongeveer 4 echte jaren (ontwerpkeuze).

   Bronnen (geraadpleegd 23 december 2026):
   - kastanjehakhout in Calabrië, omlopen van 15, 25, 30 en 50 jaar: 160 tot 535 m3 per hectare, aanwas het hoogst rond 26 jaar; op 15 jaar 57 % dun hout, op 25 en 30 jaar vooral palen
     en 8 % balken en planken, op 50 jaar 34 % (European Journal of Forest Research 2022, 10.1007/s10342-022-01488-y)
   - steeneikenhakhout: om de 20 tot 30 jaar in Spanje, brandhout (Coppice forests in Europe, Spanje); op 40 tot 50 jaar op Corsica (ONF, Forêt méditerranéenne XVII-3)
   - vogels van cistusstruweel zijn 5 à 6 jaar na brand terug, die van maquis van 2 m na 10 à 12 jaar, die van steeneikenbos pas na een halve eeuw (Prodon, zelfde nummer). Hier gebruikt als maat voor het struweel zelf.
   Schattingen, geen bron: opbrengst van bos uit zaad en van andere soorten dan kastanje, het verzwakken door te vroeg kappen, hoe snel aanplant groeit, en de maten van een paal, balk en bussel. */
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glad = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lijn = (L, x) => { for (let k = 1; k < L.length; k++) if (x < L[k][0]) { const [a, u] = L[k - 1], [b, v] = L[k]; return u + (v - u) * klem((x - a) / (b - a)); } return L[L.length - 1][1]; };
/* stronk: loopt weer uit na de kap. hout: opbrengst tegenover kastanje. recht: geeft palen en balken, anders vooral brandhout. zaad: welke bomen er komen als er geen stronk is */
export const SOORT = {
  kastanje: { naam: 'Kastanje', stronk: true, hout: 1, recht: true, zaad: 'eik' }, steeneik: { naam: 'Steeneik', stronk: true, hout: .5, recht: false, zaad: 'eik' }, els: { naam: 'Els', stronk: true, hout: .8, recht: true, zaad: 'els' },
  arbousier: { naam: 'Aardbeiboom en boomheide', stronk: true, hout: .3, recht: false, zaad: 'eik' }, den: { naam: 'Den', stronk: false, hout: 1, recht: true, zaad: 'den' } };
export const VEILIG = 1.6, RIJP = 2.5;   // jaren tot de scheuten boven de bek van een geit staan, en tot kappen de stronk niet meer verzwakt
const VOORRAAD = [[0, 0], [1, 12], [2, 50], [4, 165], [7, 370], [12.5, 535], [20, 620]];   // m3 per hectare
const DUN = [[0, 1], [2, .95], [3.75, .57], [7, .3], [12.5, .31]], BALK = [[5, 0], [6.5, .08], [7.5, .08], [12.5, .34], [20, .5]], MAAT = { bussel: .05, paal: .025, balk: .25 };   // aandeel dun hout en zware stukken; m3 per stuk
export const levend = v => !v.plant && SOORT[v.soort].stronk && v.leven > .05;
export const nieuw = (soort, j) => ({ soort, j, leven: SOORT[soort].stronk ? 1 : 0, plant: '', zaad: SOORT[soort].stronk ? 0 : j });
export const leeftijd = v => levend(v) ? v.j : v.zaad;
/* één stap; vreet: er lopen geiten en er liggen geen takken over de stronken */
export function groei(v, dt, vreet) { const t = leeftijd(v); if (v.plant) { v.zaad += dt; v.j += dt; return; } if (vreet && t < VEILIG) { if (levend(v)) { v.leven = Math.max(0, v.leven - dt / 3); v.j = Math.max(0, v.j - dt * .5); if (!levend(v)) v.zaad = 0; } else v.zaad = Math.min(.6, v.zaad + dt * .3); return; } if (levend(v)) { v.j += dt; if (v.j > 1) v.leven = Math.min(1, v.leven + dt * .06); } else { v.zaad += dt; v.j += dt; } }
/* wat er nu groeit, elk van 0 tot 1. De volgorde ligt vast: pioniers, lage struiken, dan sluiten de stammen zich (uit de stronk) of eerst nog hoge struiken (uit zaad) */
export function stand(v, uit = {}) { uit.gaard = 0; if (v.plant) { const z = v.zaad, g = v.plant === 'gaard'; uit.pionier = glad(-.4, .5, z) * (g ? 1 - .5 * glad(3, 8, z) : 1 - glad(2.5, 5.5, z)); uit.laag = g ? 0 : .5 * glad(.8, 2, z) * (1 - glad(3, 6, z)); uit.hoog = uit.stam = 0; uit.boom = glad(0, 11, z); uit.dicht = (g ? .2 : 1) * glad(4.5, 8, z); uit.gaard = g ? glad(2, 6, z) : 0; }
  else if (levend(v)) { const j = v.j, l = v.leven, dicht = glad(1.8, 3.8, j) * l; uit.pionier = glad(-.4, .5, j) * (1 - dicht); uit.laag = glad(.5, 1.7, j) * (1 - glad(2.6, 4.4, j) * l); uit.hoog = 0; uit.boom = 0; uit.stam = l; uit.dicht = dicht; }
  else { const z = v.zaad, dicht = glad(6, 10, z); uit.pionier = glad(-.4, .5, z) * (1 - glad(1.6, 4, z)); uit.laag = glad(.6, 1.8, z) * (1 - glad(4, 6.5, z)); uit.hoog = glad(2.5, 4.5, z) * (1 - .8 * glad(8, 12, z)); uit.boom = glad(v.soort === 'den' ? 1.8 : 3, 13, z); uit.stam = 0; uit.dicht = dicht; } return uit; }
export const fase = v => { const t = leeftijd(v); if (v.plant) return t < .5 ? 'kaal' : t < 4 ? 'aanplant' : v.plant === 'gaard' ? 'boomgaard' : t < 9 ? 'jong bos' : 'hoog bos'; if (levend(v)) return t < .5 ? 'kaal' : t < 1.6 ? 'pioniers' : t < 3.2 ? 'struiken' : t < 9 ? 'hakhout' : 'oud hakhout'; return t < .5 ? 'kaal' : t < 1.8 ? 'pioniers' : t < 4 ? 'struiken' : t < 9 ? 'maquis' : 'bos uit zaad'; };
/* opbrengst als je nu kapt, voor een vak van m2 vierkante meter */
export function oogst(v, m2) { const S = SOORT[v.soort], uitStronk = levend(v), t = leeftijd(v), kast = uitStronk ? t : Math.max(0, t - 2) * .85, m3 = lijn(VOORRAAD, kast) * S.hout * m2 / 1e4 * (uitStronk ? v.leven : .9), dik = !uitStronk ? 1.35 : 1, recht = uitStronk ? S.recht : v.soort === 'den';
  const balk = recht ? lijn(BALK, kast * dik) : 0, dun = recht ? lijn(DUN, kast) : 1, twijg = dun * glad(3.2, 2, t), paal = recht ? Math.max(0, 1 - dun - balk) : 0; return { m3, bussels: Math.round(m3 * twijg / MAAT.bussel), palen: Math.round(m3 * paal / MAAT.paal), balken: Math.floor(m3 * balk / MAAT.balk), brand: Math.max(0, m3 * (1 - twijg - paal - balk)) }; }
export const kanKap = v => leeftijd(v) >= 1;
/* alles kappen. Te jong gekapt hout put de stronk uit */
export function kap(v, m2) { if (!kanKap(v)) return null; const o = oogst(v, m2); if (levend(v)) { if (v.j < RIJP) v.leven = Math.max(0, v.leven - .2); v.j = 0; } else { v.zaad = v.j = 0; } return o; }
/* De dorpsregel. eis: hoe oud een stuk moet zijn voor het dorp er opnieuw kapt. om: om de hoeveel jaar er een stuk aan de beurt is (langer als het bos hoog mag worden: dan haalt het dorp zijn dunne hout verder weg) */
export const REGEL = { vanzelf: { naam: 'Vanzelf laten teruggroeien', eis: 3.5, om: 1 }, bos: { naam: 'Bos terugplanten', eis: 9, om: 3 }, gaard: { naam: 'Kastanjes planten', eis: 3.5, om: 2 } };
/* het dorp kapt zelf: het oudste stuk dat aan de beurt is. Een kastanjegaard blijft staan. Geeft het nummer van het stuk, of -1 */
export function dorpKapt(S, regel, jaar) { const R = REGEL[regel]; if (jaar % R.om) return -1; let k = -1; S.forEach((v, i) => { if (v.plant !== 'gaard' && leeftijd(v) >= R.eis && (k < 0 || leeftijd(v) > leeftijd(S[k]))) k = i; }); if (k < 0) return -1; const v = S[k]; kap(v, 1); v.plant = regel === 'vanzelf' ? '' : regel; if (v.plant) v.zaad = 0; else if (SOORT[v.soort].stronk && v.leven <= .05) v.leven = 0; return k; }
