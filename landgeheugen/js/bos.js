/* Houtkap als vaste regel: wat er op een gekapt stuk bos terugkomt, hoe snel, en wat het hout oplevert. Zuivere rekenregels, zonder tekenwerk.
   Een kapvak is { soort, j, leven, een, zaad }:
     j      jaren sinds de kap (leeftijd van de scheuten op de stronk)
     leven  deel van de stronken dat nog leeft
     een    leeftijd waarop per stronk één stam is blijven staan, die wordt een hoge boom (0: gewoon hakhout)
     zaad   jaren dat er bos uit zaad groeit; telt enkel als er geen levende stronken zijn
   Tijd: 1 speljaar staat voor ongeveer 4 echte jaren (ontwerpkeuze).

   Bronnen (geraadpleegd 23 december 2026):
   - kastanjehakhout in Calabrië, omlopen van 15, 25, 30 en 50 jaar: 160 tot 535 m3 per hectare, aanwas het hoogst rond 26 jaar; op 15 jaar 57 % dun hout, op 25 en 30 jaar vooral palen
     en 8 % balken en planken, op 50 jaar 34 % (European Journal of Forest Research 2022, 10.1007/s10342-022-01488-y)
   - steeneikenhakhout: om de 20 tot 30 jaar in Spanje, brandhout (Coppice forests in Europe, Spanje); op 40 tot 50 jaar op Corsica (ONF, Forêt méditerranéenne XVII-3)
   - vogels van cistusstruweel zijn 5 à 6 jaar na brand terug, die van maquis van 2 m na 10 à 12 jaar, die van steeneikenbos pas na een halve eeuw (Prodon, zelfde nummer). Hier gebruikt als maat voor het struweel zelf.
   Schattingen, geen bron: opbrengst van bos uit zaad, van één stam per stronk en van andere soorten dan kastanje, het verzwakken door te vroeg kappen, en de maten van een paal, balk en bussel. */
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glad = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lijn = (L, x) => { for (let k = 1; k < L.length; k++) if (x < L[k][0]) { const [a, u] = L[k - 1], [b, v] = L[k]; return u + (v - u) * klem((x - a) / (b - a)); } return L[L.length - 1][1]; };
/* stronk: loopt weer uit na de kap. hout: opbrengst tegenover kastanje. recht: geeft palen en balken, anders vooral brandhout. zaad: welke bomen er komen als er geen stronk is */
export const SOORT = {
  kastanje: { naam: 'Kastanje', stronk: true, hout: 1, recht: true, zaad: 'eik' }, steeneik: { naam: 'Steeneik', stronk: true, hout: .5, recht: false, zaad: 'eik' }, els: { naam: 'Els', stronk: true, hout: .8, recht: true, zaad: 'els' },
  arbousier: { naam: 'Aardbeiboom en boomheide', stronk: true, hout: .3, recht: false, zaad: 'eik' }, den: { naam: 'Den', stronk: false, hout: 1, recht: true, zaad: 'den' } };
export const VEILIG = 1.6, RIJP = 2.5;   // jaren tot de scheuten boven de bek van een geit staan, en tot kappen de stronk niet meer verzwakt
const VOORRAAD = [[0, 0], [1, 12], [2, 50], [4, 165], [7, 370], [12.5, 535], [20, 620]];   // m3 per hectare
const DUN = [[0, 1], [2, .95], [3.75, .57], [7, .3], [12.5, .31]], BALK = [[5, 0], [6.5, .08], [7.5, .08], [12.5, .34], [20, .5]], MAAT = { bussel: .05, paal: .025, balk: .25 };   // aandeel dun hout en zware stukken; m3 per stuk
export const levend = v => SOORT[v.soort].stronk && v.leven > .05;
export const nieuw = (soort, j, een = 0) => ({ soort, j, leven: SOORT[soort].stronk ? 1 : 0, een, zaad: SOORT[soort].stronk ? 0 : j });
export const leeftijd = v => levend(v) ? v.j : v.zaad;
/* één stap; vreet: er lopen geiten en er liggen geen takken over de stronken */
export function groei(v, dt, vreet) { const t = leeftijd(v); if (vreet && t < VEILIG) { if (levend(v)) { v.leven = Math.max(0, v.leven - dt / 3); v.j = Math.max(0, v.j - dt * .5); if (!levend(v)) v.zaad = 0; } else v.zaad = Math.min(.6, v.zaad + dt * .3); return; } if (levend(v)) { v.j += dt; if (v.j > 1) v.leven = Math.min(1, v.leven + dt * .06); } else { v.zaad += dt; v.j += dt; } }
/* wat er nu groeit, elk van 0 tot 1. De volgorde ligt vast: pioniers, lage struiken, dan sluiten de stammen zich (uit de stronk) of eerst nog hoge struiken (uit zaad) */
export function stand(v, uit = {}) { if (levend(v)) { const j = v.j, l = v.leven, dicht = glad(1.8, 3.8, j) * l * (v.een ? .85 : 1); uit.pionier = glad(-.4, .5, j) * (1 - dicht); uit.laag = glad(.5, 1.7, j) * (1 - glad(2.6, 4.4, j) * l); uit.hoog = 0; uit.boom = 0; uit.stam = l; uit.dicht = dicht; }
  else { const z = v.zaad, dicht = glad(6, 10, z); uit.pionier = glad(-.4, .5, z) * (1 - glad(1.6, 4, z)); uit.laag = glad(.6, 1.8, z) * (1 - glad(4, 6.5, z)); uit.hoog = glad(2.5, 4.5, z) * (1 - .8 * glad(8, 12, z)); uit.boom = glad(v.soort === 'den' ? 1.8 : 3, 13, z); uit.stam = 0; uit.dicht = dicht; } return uit; }
export const fase = v => { const t = leeftijd(v); if (levend(v)) return t < .5 ? 'kaal' : t < 1.6 ? 'pioniers' : t < 3.2 ? 'struiken' : v.een ? 'opgaand' : t < 9 ? 'hakhout' : 'oud hakhout'; return t < .5 ? 'kaal' : t < 1.8 ? 'pioniers' : t < 4 ? 'struiken' : t < 9 ? 'maquis' : 'bos uit zaad'; };
/* opbrengst als je nu kapt, voor een vak van m2 vierkante meter */
export function oogst(v, m2) { const S = SOORT[v.soort], uitStronk = levend(v), t = leeftijd(v), kast = uitStronk ? t : Math.max(0, t - 2) * .85, m3 = lijn(VOORRAAD, kast) * S.hout * m2 / 1e4 * (uitStronk ? v.leven * (v.een ? .45 + .4 * glad(0, 7, v.j - v.een) : 1) : .9), dik = v.een || !uitStronk ? 1.35 : 1, recht = uitStronk ? S.recht : v.soort === 'den';
  const balk = recht ? lijn(BALK, kast * dik) : 0, dun = recht ? lijn(DUN, kast) : 1, twijg = dun * glad(3.2, 2, t), paal = recht ? Math.max(0, 1 - dun - balk) : 0; return { m3, bussels: Math.round(m3 * twijg / MAAT.bussel), palen: Math.round(m3 * paal / MAAT.paal), balken: Math.floor(m3 * balk / MAAT.balk), brand: Math.max(0, m3 * (1 - twijg - paal - balk)) }; }
export const kanKap = v => leeftijd(v) >= 1;
/* alles kappen. Te jong gekapt hout put de stronk uit */
export function kap(v, m2) { if (!kanKap(v)) return null; const o = oogst(v, m2); if (levend(v)) { if (v.j < RIJP) v.leven = Math.max(0, v.leven - .2); v.j = 0; v.een = 0; } else { v.zaad = v.j = 0; } return o; }
/* per stronk één stam laten staan: twee derde van de stammen komt eruit, de beste wordt een hoge boom */
export const kanEen = v => levend(v) && !v.een && v.j >= 3.2 && v.j < 9;
export function dun(v, m2) { if (!kanEen(v)) return null; const o = oogst(v, m2), f = .55; v.een = v.j; return { m3: o.m3 * f, bussels: Math.round(o.bussels * f), palen: Math.round(o.palen * f), balken: 0, brand: o.brand * f }; }
export const zeg = o => { const d = []; if (o.bussels) d.push(o.bussels + ' bussels twijgen'); if (o.palen) d.push(o.palen + (o.palen > 1 ? ' palen' : ' paal')); if (o.balken) d.push(o.balken + (o.balken > 1 ? ' balken' : ' balk')); if (o.brand > .15) d.push(o.brand.toFixed(1).replace('.', ',') + ' m³ brandhout'); return d.length > 1 ? d.slice(0, -1).join(', ') + ' en ' + d[d.length - 1] : d[0] ?? 'nog niets'; };
