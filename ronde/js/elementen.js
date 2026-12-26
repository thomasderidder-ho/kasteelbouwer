/* Wind, natte grond en hitte: wat de plek van een zeil of een hut met het jaar doet (keuze van Thomas, 25-12: een slechte plek kost elk seizoen hoogstens 2 mensen).
   Enkel mensen en goodwill, nooit voorraad. Leest het land en de plannen, verandert niets.
   waait(R) = zeilen die omwaaien, staatNat(R) = zeilen en hutten waar regenwater onder loopt, last(R) = wat dat dit seizoen elke dag kost, schaduwrijk(R) = helft van de zeilen bij een boom.
   Gemeten met ronde/hulp/elementen.mjs. De grenzen, de luwte van planten en de windrichting zonder hoofdwind zijn schattingen. */
import { hoogte, helling, klem, NX, NZ, X0, Z0, STAP, PLANTEN, GROEN, BUREN, WIND, OUDEMUUR } from './land.js';
import { langs, rilHoog } from './kamp.js';
export { WIND }; // waar de wind vandaan komt: [oost, zuid], lengte 1
export const GRENS = { wind: .6, nat: 6.5 };
/* bij welk seizoen de wind mensen kost: Grastijd enkel de les, Droge tijd is de zomerstorm; en wanneer het genoeg regent */
const WINDIG = [0, 1, 0, 1, 1, 1], REGENT = [0, 0, 0, 1, 1, 1], HOOGST = 2, LUW = 10, GEULVER = 9;
const DRAAI = [[-.6, .5], [-.3, .8], [0, 1], [.3, .8], [.6, .5]]; // de wind draait: vijf richtingen met hun gewicht, zoals in kern/js/wind.js
const zacht = q => q * q * (3 - 2 * q), W = new Map(), onthoud = (k, f) => { let v = W.get(k); if (v === undefined) { if (W.size > 6000) W.clear(); W.set(k, v = f()); } return v; };

/* bomen (hoger dan 2 m) en struiken aan de windkant: een boom telt tot 14 m ver, een struik tot 7 m; twee bomen of vier struiken geven volle luwte */
const VAK = 14, vakken = new Map(), vak = (i, j) => vakken.get(i * 4096 + j) ?? []; for (const p of GROEN) { const k = Math.floor(p.x / VAK) * 4096 + Math.floor(p.z / VAK); vakken.get(k)?.push(p) ?? vakken.set(k, [p]); } // per vak van 14 m, zodat zoeken licht blijft
const rond = (x, z) => { const i = Math.floor(x / VAK), j = Math.floor(z / VAK), l = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) l.push(...vak(i + a, j + b)); return l; };
function luwte(x, z) { let b = 0; for (const p of rond(x, z)) { const dx = p.x - x, dz = p.z - z, ver = p.h > 2 ? 14 : 7; if (Math.abs(dx) > ver || Math.abs(dz) > ver) continue; const d = Math.hypot(dx, dz); if (d >= 1 && d <= ver && (dx * WIND[0] + dz * WIND[1]) / d > .7) b += p.h > 2 ? .5 : .25; } return 1 - .55 * Math.min(1, b); }
/* 1 = vol in de wind, 0 = in de luwte van een helling of van bomen */
export const wind = (x, z) => onthoud(`w${x},${z}`, () => { const h = hoogte(x, z); let o = 0, som = 0;
  for (const [a, g] of DRAAI) { const u = WIND[0] * Math.cos(a) - WIND[1] * Math.sin(a), w = WIND[1] * Math.cos(a) + WIND[0] * Math.sin(a); let t = 0; for (let s = 6; s < 180; s *= 1.28) t = Math.max(t, (hoogte(x + u * s, z + w * s) - h - 1.2) / s); o += g * (1 - zacht(klem((t - .03) / .17, 0, 1))); som += g; } return o / som * luwte(x, z); });

/* Een oude muur houdt de wind tegen (Thomas, 26-12: "Ruinemuren kunnen als windkering dienen"). De luwte reikt tien keer de hoogte, hoogstens 25 m, zoals bij een eigen muurtje van 1 m.
   Telt enkel waar de muur minstens een halve meter boven de plek uitkomt, aan de kant van de wind, en over minstens 3 m breedte: door een deur of een laag stuk waait het gewoon verder. */
const RUINE = { laag: .5, reikt: 10, verst: 25, breed: 3 };
const MUURSTUK = OUDEMUUR.flatMap(m => { const l = Math.hypot(m.x1 - m.x0, m.z1 - m.z0), n = Math.max(1, Math.round(l * 2)), gat = !m.gat ? [] : Array.isArray(m.gat[0]) ? m.gat : [m.gat], h = [].concat(m.h);
  return Array.from({ length: n }, (_, i) => { const t = (i + .5) / n, q = t * (h.length - 1), k = Math.min(h.length - 1, q | 0), x = m.x0 + (m.x1 - m.x0) * t, z = m.z0 + (m.z1 - m.z0) * t, open = gat.some(([p, b, onder]) => onder < 1 && Math.abs(t * l - p) < b / 2); return { x, z, l: l / n, h: open ? 0 : h[k] + ((h[k + 1] ?? h[k]) - h[k]) * (q - k), y: hoogte(x, z) }; }).filter(s => s.h >= RUINE.laag); });
export const achterRuine = (x, z) => MUURSTUK.length > 0 && onthoud(`r${x},${z}`, () => { const y = hoogte(x, z); let b = 0; for (const s of MUURSTUK) { const dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz) || .01, h = Math.min(s.h, s.y + s.h - y); if (h >= RUINE.laag && d < Math.min(RUINE.verst, h * RUINE.reikt) && (dx * WIND[0] + dz * WIND[1]) / d > .75) b += s.l; } return b >= RUINE.breed; });

/* is er vlak bij het kamp al genoeg luwte achter een oude muur om er de zeilen te hangen (80 m2 binnen 24 m)? Dan hoeft er geen takkenril te komen */
export const oudeLuwte = R => { if (!MUURSTUK.length) return false; let n = 0; for (let i = -24; i <= 24; i += 2) for (let j = -24; j <= 24; j += 2) if (Math.hypot(i, j) < 24 && achterRuine(R.kamp.x + i, R.kamp.z + j)) n++; return n >= 20; };

/* hoeveel regenwater van hogerop over elke plek loopt: van hoog naar laag doorgegeven aan de lagere buren. Eén keer berekend, pas als het nodig is */
let stroom = null;
function maakStroom() {
  const n = NX * NZ, H = Float32Array.from({ length: n }, (_, k) => hoogte(X0 + k % NX * STAP, Z0 + (k / NX | 0) * STAP)), A = new Float32Array(n).fill(STAP * STAP), rij = Uint32Array.from(H.keys()).sort((a, b) => H[b] - H[a]), Q = new Int32Array(8), G = new Float32Array(8);
  for (const k of rij) { const i = k % NX, j = k / NX | 0; let som = 0, m = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b || i + a < 0 || j + b < 0 || i + a >= NX || j + b >= NZ) continue; const q = k + a + b * NX, v = (H[k] - H[q]) / (a && b ? 1.414 : 1); if (v > 0) { som += G[m] = v ** 1.1; Q[m++] = q; } } while (m--) A[Q[m]] += A[k] * G[m] / som; } return A;
}
/* natheid: ln(water dat toestroomt / hoe snel het weg kan), Beven en Kirkby 1979 */
export const nat = (x, z) => onthoud(`n${x},${z}`, () => { stroom ??= maakStroom(); let m = 0; for (let a = -2; a <= 2; a += 2) for (let b = -2; b <= 2; b += 2) m += Math.log((stroom[Math.round((z + b - Z0) / STAP) * NX + Math.round((x + a - X0) / STAP)] || 1) / STAP / Math.max(.02, helling(x + a, z + b, 3).s)); return m / 9; });
/* onder of vlak naast een kroon die er nog staat */
export const koel = (R, x, z) => onthoud(`k${x},${z},${R.boom},${R.gekapt.length},${R.omgevallen ? 1 : 0}`, () => { const bij = p => Math.hypot(p.x - x, p.z - z) < 5.5; return bij(R.kamp) || BUREN.some(b => b.bij === R.boom && !(R.omgevallen && b.id === R.valboom?.id) && bij(b)) || rond(x, z).some(p => p.h > 2.5 && bij(p) && !R.gekapt.some(i => PLANTEN[i]?.x === p.x && PLANTEN[i].z === p.z)); });
/* de hoge kant, waar het water vandaan komt */
export const hoger = (x, z) => { const h = helling(x, z, 4), l = h.s || 1; return [h.gx / l, h.gz / l]; };

const klaar = p => p.klaar != null && !p.vernield, slaap = R => R.plannen.filter(p => (p.soort === 'afdak' || p.soort === 'hut') && klaar(p)), af = (R, s, straks) => R.plannen.filter(p => p.soort === s && !p.vernield && (p.klaar != null || straks?.(p)));
/* staat er een muurtje of een geul aan die kant? straks(p) = tel ook dit plan al mee */
const lijn = (R, s, x, z, naar, ver, straks) => af(R, s, straks).some(m => langs(m.vorm.punten, 1).some(([a, b]) => { const dx = a - x, dz = b - z, d = Math.hypot(dx, dz); return d < (ver.call ? ver(m) : ver) && (dx * naar[0] + dz * naar[1]) / d > .75; }));
/* achter een takkenril reikt de luwte tien keer zo ver als de takken hoog liggen: 6 m als hij pas klaar is, 10 m als hij vol is (RIL in kamp.js). Vol is hij dus even goed als een muurtje tegen de wind; tegen de regen helpt enkel een muurtje */
const rilLuw = p => Math.min(LUW, LUW * rilHoog(p));
export const achterRil = (R, x, z, straks) => lijn(R, 'ril', x, z, WIND, rilLuw, straks);
export const achterMuur = (R, x, z, straks) => achterRuine(x, z) || lijn(R, 'muur', x, z, WIND, LUW, straks) || achterRil(R, x, z, straks);
export const inWind = (R, x, z, straks) => wind(x, z) > GRENS.wind && !achterMuur(R, x, z, straks); // de luwte achter een muurtje van 1 m reikt ongeveer 10 m
export const inWater = (R, x, z, straks) => nat(x, z) > GRENS.nat && !lijn(R, 'geul', x, z, hoger(x, z), GEULVER, straks);
export const waait = (R, straks) => { const vast = new Set(af(R, 'vast', straks).map(q => q.op)); return slaap(R).filter(p => p.soort === 'afdak' && !vast.has(p.id) && inWind(R, p.vorm.x, p.vorm.z, straks)); };
export const staatNat = (R, straks) => slaap(R).filter(p => inWater(R, p.vorm.x, p.vorm.z, straks));
/* wat dit seizoen elke dag mensen kost, samen hoogstens 2. Wie anders water schept, graaft de geul: die kost dus niemand extra */
export function last(R) {
  const w = WINDIG[R.sz] ? Math.min(HOOGST, Math.ceil(waait(R).length / 2)) : 0, n = REGENT[R.sz] ? Math.min(HOOGST - w, Math.ceil(staatNat(R).length / 2)) : 0, l = []; if (w) l.push({ rol: 'nat', n: w, tekst: 'zeilen rechtzetten', el: 'wind' });
  const m = n - R.plannen.filter(p => p.soort === 'geul' && p.klaar == null && !p.vernield && p.ploeg > 0).length; if (m > 0) l.push({ rol: 'nat', n: m, tekst: 'water wegscheppen', el: 'nat' }); return l;
}
/* rust er de helft van de zeilen bij een boom, dan kan iedereen 's middags in de schaduw uitrusten */
export const schaduwrijk = R => { const s = slaap(R).filter(p => p.soort === 'afdak'); return !s.length || s.filter(p => koel(R, p.vorm.x, p.vorm.z)).length * 2 >= s.length; };
/* een kort woord over een plek voor een slaapzeil of een hut: enkel als er iets scheelt */
const gepland = p => p.ploeg > 0; // een ril of een muurtje dat dit seizoen komt, telt al mee bij het kiezen
export const plekWoord = (R, soort, x, z) => [soort === 'afdak' && inWind(R, x, z, gepland) && 'In de wind', (soort === 'afdak' || soort === 'hut') && inWater(R, x, z) && 'Hier loopt regenwater'].filter(Boolean);
/* en als een oude muur er net voor zorgt dat het hier niet waait */
export const goedWoord = (soort, x, z, R) => soort !== 'afdak' || wind(x, z) <= GRENS.wind ? '' : achterRuine(x, z) ? 'Uit de wind, achter een oude muur' : R && achterRil(R, x, z, gepland) ? 'Uit de wind, achter de takkenril' : '';
