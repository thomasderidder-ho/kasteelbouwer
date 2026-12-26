// Sporen van de kinderen: speelgoed bij de tent, een kamp dat het hele jaar meegroeit, en knutselwerk. Zuivere regels, zonder beeld.
// Thomas, 25-12-2026: "Kinderen hebben speelgoed bij de tent, bouwen kampen rond het grote kamp, maken knutselwerkjes."
// Afgeleid uit tien verhalen over de vijf kinderen (verhalen/kinderen/): elk spoor heeft een maker, een aanleiding en materiaal uit de buurt.
// HOE      Een spoor bestaat uit stukken. Ze leggen die zelf, één voor één, terwijl ze er zitten (samen.js, spel 'maak'). Kwam het er niet van, dan is het 's avonds toch af.
// GROEIT   Wat er mag staan, volgt uit het seizoen (wil). De storm neemt weg wat de wind kan pakken; daarna herstellen ze het.
// WIJKT    Komt er een bouwwerk op die plaats, dan is het spoor weg en beginnen ze ergens anders opnieuw.
// Levert niets op, vraagt niets en meldt niets. R.spoor[id] = { x, z, hoek, st: [0 of 1 per stuk] }.
import { hoogte, helling, inBeek, STRAND, TEKST } from './land.js';
import { erin, isLijn, langs, wereld } from './kamp.js';
import { vrijePlek } from './samen.js';
import { KINDVAN, kindWeg, tentVan } from './gezin.js';

const rij = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), ver = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const M = { VOET: 20, MAST: 21, RA: 22, ZEIL: 23, BANK: 24, ROER: 25, KAPITEIN: 26, TAND: 27, SCHEEF: 28, SCHELP: 29, KRANS: 35 };
/* n = aantal stukken, r = hoe groot de vrije plek is, straal = hoe ver de kinderen van het midden zitten, gezin = van wie, wil(R) = welke stukken er nu horen te staan */
export const SPOREN = {
  /* een schip van beekstenen rond een paal. Verhaal: Een mast speelt niet mee, De tand */
  schip: { n: 36, r: 2.1, straal: .95, wil: R => [...rij(0, M.RA), ...(R.nu > 0 ? [M.BANK, M.ROER] : []), ...(R.nu === 1 || R.nu === 2 && !R.stormGeweest || R.nu > 2 ? [M.ZEIL] : []), ...(R.nu === 2 && !R.stormGeweest || R.nu > 2 ? [M.KAPITEIN] : []), ...(R.nu > 1 ? [M.SCHELP] : []), ...(R.stormGeweest ? [M.TAND] : []), ...(R.nu > 2 ? rij(30, 34) : []), ...(R.nu > 4 ? [M.KRANS] : [])] },
  /* de steen van de oudste: gaten, wiggen, en na de eerste regen splijt hij. Verhaal: Zeventien gaten */
  steen: { mag: () => !TEKST.grond || ['graniet', 'lava'].includes(TEKST.grond), /* enkel waar hard gesteente ligt */ n: 21, r: 1.25, straal: 1.05, wie: 2, vast: [0], wil: R => [0, ...(R.nu > 0 ? [18, ...rij(1, 9)] : []), ...(R.nu > 1 ? [...rij(10, 17), 19] : []), ...(R.nu > 3 || R.nu === 3 && R.t > .4 ? [20] : [])] },
  /* kampen waar je met twee of drie in kan (Thomas, 26-12-2026: "middelgrote dingen: kampen, tentjes"). Vooraan is +z, van binnen kijk je naar buiten.
     kern = zonder deze stukken is er niets om in te zitten, binnen = [a, c, draai] per zitplaats, ingang = waar je staat voor je naar binnen kruipt, leeg = wat er in dit seizoen weer weg is */
  /* het tentje: het doek waar de bagage in gewikkeld zat, over een touw tussen twee stokken. De storm neemt het mee, met een lap erop hangt het er weer; in de winter ligt het op hun bed. Verhaal: De boom is gaan liggen */
  tentje: { n: 9, kern: [0, 1, 2], r: 1.25, straal: 1.45, binnen: [[.17, .3, -.12], [-.06, -.36, .1]], ingang: [.2, 1.35], wil: R => R.nu !== 4 ? [0, 1, 2, 3, 4, 5, ...(R.nu > 0 ? [6] : []), ...(R.stormGeweest ? [7] : [])] : [0, 3, 4], leeg: R => R.nu === 4 ? [1, 2, 5, 6, 7] : [] },
  /* de oppashut: twee rotsen naast elkaar met een dak ertussen, met zicht op de geiten. De storm blaast het riet eraf, daarna slaapt er een geit. Verhaal: Binnen ben je negen */
  rotsen: { mag: () => !['klei', 'zand'].includes(TEKST.grond), n: 19, kern: rij(0, 15), r: 1.75, straal: 1.9, van: 1, vast: [0], binnen: [[.02, .5, 0], [-.05, -.2, .15]], ingang: [.05, 1.5], wil: R => R.stormGeweest ? [0, 1, 3, 4, 6, 16, 18] : [...rij(0, 15), 17, ...(R.nu > 1 ? [16] : [])], leeg: R => R.stormGeweest ? [2, 5, ...rij(7, 15), 17] : [] },
  /* het kamp van takken: afgewaaid hout van de zomerstorm tegen een schuine nok, later met riet dat bij de hutten overbleef. Verhalen: De boom is gaan liggen, Het huis onder de wortels */
  takken: { n: 31, kern: rij(0, 19), r: 1.75, straal: 1.9, van: 2, na: 'storm', binnen: [[-.24, .42, .1], [.27, .28, -.1], [0, -.3, 0]], ingang: [0, 1.65], wil: R => [...rij(0, 25), ...(R.nu > 2 ? [26, 27, 28, 29] : []), ...(R.nu === 3 || R.nu === 5 ? [30] : [])] },
  /* speelgoed bij de slaapplaats, per gezin */
  boot: { n: 10, r: .8, straal: 1.05, gezin: 0, wil: R => [...rij(0, 6), ...(R.nu > 0 ? [7] : []), ...(R.nu > 2 ? [8, 9] : [])] },          // De kapitein wil naar zee, Het gat in de muur
  geitjes: { n: 23, r: .9, straal: 1.1, gezin: 1, wil: R => [...rij(0, 9), ...rij(10, 12), ...(R.nu > 0 ? [13, 14] : []), ...(R.stormGeweest && R.nu === 2 ? [20, 21, 22] : R.nu > 1 ? [15, 16] : [])] }, // wat hun ouders doen, in het klein
  huisje: { n: 16, r: .85, straal: 1.05, gezin: 2, wil: R => [...rij(0, 7), ...(R.nu > 0 ? rij(13, 15) : []), ...(R.nu > 2 ? rij(8, 12) : [])] },
  /* knutselwerk van één seizoen */
  goot: { n: 3, r: .8, straal: 1.1, van: 2, tot: 3, plek: 'helling', wil: () => [0, 1, 2] },                                            // De goot
  eikels: { n: 7, r: .6, straal: .85, van: 3, tot: 3, wil: () => rij(0, 6) },                                                           // Het gat in de muur
  ijs: { n: 2, r: .5, straal: .7, van: 4, tot: 4, wil: () => [0, 1] },                                                                   // Is het al ochtend?
  dorpje: { n: 18, r: 1.1, straal: 1.15, van: 5, tot: 5, wil: () => rij(0, 17) },                                                        // Wie kijkt, verliest
};
const VLIEGT = { schip: [M.MAST, M.RA, M.ZEIL, M.KAPITEIN], boot: [7], geitjes: [2, 3, 15, 16], huisje: [6, 7], tentje: [1, 2, 5, 6] }; // wat de storm meeneemt of omgooit
const actief = (R, id) => { const s = SPOREN[id]; return !(s.mag && !s.mag()) && R.nu >= (s.van ?? 0) && R.nu <= (s.tot ?? 9) && !(s.na === 'storm' && !R.stormGeweest) && !(s.gezin != null && R.welzijn.weg.includes(s.gezin)); };

// ---- waar ----
const bed = (R, f) => R.plannen.find(p => p.soort === 'afdak' && p.klaar != null && !p.vernield && tentVan(R, p) === f) || R.plannen.filter(p => p.soort === 'hut' && p.klaar != null && !p.vernield)[f % 3] || null;
const vrij = (R, id, x, z, r) => vrijePlek(R, x, z, r) && Object.entries(R.spoor).every(([k, q]) => k === id || !SPOREN[k] || ver(q, { x, z }) > r + SPOREN[k].r + .8) && !(R.schatplek && ver(R.schatplek, { x, z }) < r + 1.2);
const naarZee = (x, z) => Math.atan2(STRAND.x - x, STRAND.z - z);
function kiesPlek(R, id) {
  const s = SPOREN[id], K = R.kamp;
  if (s.gezin != null) { /* schuin voor de ingang, waar je er niet over struikelt */ const p = bed(R, s.gezin); if (!p) return null; const uit = p.soort === 'hut' ? 3.3 : 2.9; for (const [a, c] of [[1.5, 0], [-1.5, 0], [1.9, .8], [-1.9, .8], [2.6, .2], [-2.6, .2], [.6, 1.6], [-.6, 1.6], [2.8, 1.6], [-2.8, 1.6]]) { const [x, z] = wereld(p.vorm, a, uit + c); if (vrij(R, id, x, z, s.r)) return { x, z, hoek: (p.vorm.hoek || 0) + a * .2 }; } return null; }
  if (s.plek === 'helling') { let b = null; for (let d = 16; d < 46; d += 2) for (let i = 0; i < 30; i++) { const a = i * .2094, x = K.x + Math.sin(a) * d, z = K.z + Math.cos(a) * d, q = helling(x, z); if (q.s < .22 || q.s > .6 || hoogte(x, z) < 1.2 || !R.gezien(x, z)) continue; const e = .5, dx = hoogte(x - e, z) - hoogte(x + e, z), dz = hoogte(x, z - e) - hoogte(x, z + e), h = Math.atan2(dx, dz); /* naar beneden */ let ok = true; for (let t = -6; t <= .5 && ok; t += .8) { const X = x + Math.sin(h) * t, Z = z + Math.cos(h) * t; if (R.vol?.(X, Z, .45) || inBeek(X, Z) || hoogte(X, Z) < hoogte(x, z) - .1 || R.plannen.some(p => !p.vernield && !isLijn(p) && p.vorm?.x != null && erin(p, X, Z, .8))) ok = false; } if (ok && (!b || d < b.d)) b = { d, x, z, hoek: h }; } return b && { x: b.x, z: b.z, hoek: b.hoek }; }
  if (id === 'rotsen') { /* boven de weide, met zicht op de geiten */ const w = R.plannen.find(p => p.soort === 'weide' && !p.vernield)?.vorm; if (!w) return null; let b = null; const R0 = Math.max(w.b, w.d) / 2; for (let d = R0 + 2.6; d < R0 + 13; d += .8) for (let i = 0; i < 30; i++) { const a = i / 30 * 6.2832 + R.zaad, x = w.x + Math.sin(a) * d, z = w.z + Math.cos(a) * d; if (!vrij(R, id, x, z, s.r) || Math.hypot(x - R.vuur.x, z - R.vuur.z) < 11) continue; const k = d + helling(x, z).s * 6 - (hoogte(x, z) - hoogte(w.x, w.z)) * 1.5; if (!b || k < b.k) b = { k, x, z }; } return b && { x: b.x, z: b.z, hoek: Math.atan2(w.x - b.x, w.z - b.z) }; }
  const best = { schip: [13, 30, 0], steen: [17, 38, 1], eikels: [4.5, 12, 0], ijs: [5, 14, 0], dorpje: [8.5, 22, 0], tentje: [9, 24, 0], takken: [14, 34, 0] }[id]; let b = null; /* het schip kijkt naar zee, de steen ligt langs de weg naar het strand */
  const naar = Math.atan2(STRAND.x - K.x, STRAND.z - K.z); for (let d = best[0]; d < best[1]; d += .9) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832 + R.zaad, x = K.x + Math.sin(a) * d, z = K.z + Math.cos(a) * d; if (!vrij(R, id, x, z, s.r)) continue; const af = Math.abs(Math.atan2(Math.sin(a - naar), Math.cos(a - naar))), k = (id === 'takken' && R.valboom ? /* waar het hout ligt */ ver(R.valboom, { x, z }) * .5 : d * .3) + af * (best[2] ? 5 : 1.2) + helling(x, z).s * (id === 'takken' || id === 'tentje' ? 22 : 12); if (!b || k < b.k) b = { k, x, z }; }
  return b && { x: b.x, z: b.z, hoek: id === 'schip' ? naarZee(b.x, b.z) : id === 'steen' ? naar + .5 : Math.atan2(R.vuur.x - b.x, R.vuur.z - b.z) };
}
const geraakt = (R, id, q) => R.plannen.some(p => !p.vernield && p.vorm && !['schaduw', 'kring'].includes(p.soort) && !p.op && (isLijn(p) ? langs(p.vorm.punten, 1).some(([a, c]) => Math.hypot(a - q.x, c - q.z) < SPOREN[id].r + .4) : p.vorm.x != null && erin(p, q.x, q.z, SPOREN[id].r * .8)));

// ---- elke halve seconde ----
export const wil = (R, id) => SPOREN[id].wil(R);
export const mist = (R, id) => { const q = R.spoor?.[id]; if (!q || !actief(R, id)) return []; return SPOREN[id].wil(R).filter(i => !q.st[i]); };
export function zetStuk(R, id, i) { const q = R.spoor[id]; if (!q) return; q.st[i] = 1; if (id === 'schip' && i === M.MAST) q.st[M.SCHEEF] = 0; if (id === 'geitjes' && i >= 15 && i <= 16) q.st[20] = q.st[21] = q.st[22] = 0; }
export function spoorBij(R) {
  if (!R.boom || !R.kamp || ['aankomst', 'dagmars'].includes(R.fase)) return; const S = R.spoor ||= {};
  for (const id in SPOREN) { const s = SPOREN[id]; let q = S[id];
    if (q && !actief(R, id) && s.gezin == null) { delete S[id]; continue; } if (!actief(R, id)) continue; /* een gezin dat vertrok, laat liggen wat er lag */
    if (q && geraakt(R, id, q)) { delete S[id]; q = null; if (id === 'steen' || id === 'rotsen') (S.v ||= {})[id] = 1e9; /* de bouwers gebruikten hem: een rots verhuist niet */ }
    if (!q) { if (R.fase === 'storm' || (S.v ||= {})[id] > R.klok) continue; const p = kiesPlek(R, id); if (!p) { S.v[id] = R.klok + 6; continue; } q = S[id] = { x: +p.x.toFixed(2), z: +p.z.toFixed(2), hoek: +p.hoek.toFixed(2), st: new Array(s.n).fill(0) }; for (const i of s.vast || []) q.st[i] = 1; }
    if (s.leeg) for (const i of s.leeg(R)) q.st[i] = 0;
    if (R.fase === 'avond' && id !== 'steen') { const i = mist(R, id)[0]; if (i != null) zetStuk(R, id, i); } /* de vooravond: nog één ding, en nog één */
    if (id === 'steen' && !q.st[20] && s.wil(R).includes(20) && q.st[19]) q.st[20] = 1; /* het natte hout doet dat, geen kind */
  }
  if (R.fase === 'storm' && S.storm !== R.jaar + '-' + R.nu && R.st > 12) { S.storm = R.jaar + '-' + R.nu; for (const id in VLIEGT) if (S[id]) { const had = S[id].st[M.MAST]; for (const i of VLIEGT[id]) S[id].st[i] = 0; if (id === 'schip' && had) S.schip.st[M.SCHEEF] = 1; if (id === 'geitjes') for (const i of [20, 21, 22]) S.geitjes.st[i] = 1; } }
}
/* gaat het naar het volgende seizoen, dan is af wat er nog niet van kwam */
export function spoorAf(R) { for (const id in SPOREN) for (const i of mist(R, id)) if (i !== 20 || id !== 'steen') zetStuk(R, id, i); }
/* waar dit groepje nu aan bezig kan: eerst wat nog niet af is, van iemand die erbij is */
export function kiesWerkje(R, kids, r, ander) {
  if (R.spoor && R.fase === 'plannen' && R.sz !== 4 && r() < .25) { /* terwijl de speler plant: in een kamp zitten dat af is */ const l = Object.keys(SPOREN).filter(id => id !== ander && kampje(R, id)); return l.length ? l[Math.floor(r() * l.length)] : null; }
  if (!R.spoor || R.fase !== 'uitvoeren') return null; const nrs = kids.map(k => R.kinderen.indexOf(k)), eigen = id => { const s = SPOREN[id]; return (s.wie == null || nrs.includes(s.wie)) && (s.gezin == null || nrs.some(i => KINDVAN[i] === s.gezin && !kindWeg(R, i))); };
  const l = Object.keys(SPOREN).filter(id => R.spoor[id] && id !== ander && actief(R, id) && eigen(id)).filter(id => R.sz !== 4 || id === 'ijs'); if (!l.length) return null; const open = l.filter(id => mist(R, id).some(i => i !== 20 || id !== 'steen')), kans = r();
  if (open.length && kans < .85 && !(l.some(id => kampje(R, id)) && r() < .3)) { /* waar nog het meest aan te doen is, komen ze het vaakst */ const w = open.map(id => 3 + mist(R, id).length); let k = r() * w.reduce((a, b) => a + b, 0); return open[w.findIndex(q => (k -= q) < 0)] ?? open[0]; } const zit = l.filter(id => kampje(R, id)); if (zit.length && kans > .35) return zit[Math.floor(r() * zit.length)]; if (!open.length && kans < .3) return l.includes('schip') && r() < .6 ? 'schip' : l[Math.floor(r() * l.length)]; return null;
}
export const velden = R => Object.entries(R.spoor || {}).filter(([id]) => SPOREN[id]).map(([id, q]) => ({ x: q.x, z: q.z, r: SPOREN[id].r }));
/* plaatsen om in te zitten, voor de spelen in samen.js: de zitplaatsen binnen en de plek voor de ingang; null als het geen kamp is of als wat het overeind houdt (kern) er nog niet staat */
export function kampje(R, id) { const s = SPOREN[id], q = R.spoor?.[id]; if (!s?.kern || !q || s.kern.some(i => !q.st[i])) return null; const op = ([a, c, h = 0]) => { const [x, z] = wereld(q, a, c); return { x, z, hoek: q.hoek + h }; }; return { binnen: s.binnen.map(op), ingang: op(s.ingang) }; }
/* de plaats van een kind bij een spoor: in het schip op zijn post, elders eromheen aan de vrije kant */
export function plaatsBij(R, id, i, n) { const q = R.spoor[id]; if (id === 'schip') { const [a, c] = [[0, -1.02], [.12, .98], [-.34, -.38]][i % 3]; const [x, z] = wereld(q, a, c); return { x, z, hoek: q.hoek }; }
  const s = SPOREN[id], a = (id === 'steen' || s.binnen ? 1.57 : 0) + (s.binnen && i % 2 ? Math.PI : 0) + (i - (n - 1) / 2) * (id === 'dorpje' ? 1.9 : s.binnen ? .3 : .95), [x, z] = wereld(q, Math.sin(a) * s.straal, Math.cos(a) * s.straal); return { x, z, hoek: Math.atan2(q.x - x, q.z - z) }; }
