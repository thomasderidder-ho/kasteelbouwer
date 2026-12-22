/* Gezinnen: echte bewoners per woning (Thomas 21 dec 17:43: "Misschien helpt het als woningen 'echte' bewoners hebben?").
   Eco rekent met totalen (s.mensen). Deze laag verdeelt die totalen over gezinnen, zonder de economie te veranderen:
   de som van alle gezinnen volgt s.mensen. Een gezin heeft een naam, volwassenen, kinderen en ouderen, soms een beroep,
   een karakter (tuin, netheid, vee) en een woning. Uit het gezin volgt wat de woning nodig heeft:
     noodzaak: kinderen of grootouders → een kamer erbij (eerst naast, later boven als de zone 2 lagen toelaat)
     beroep:   een meester of visser → een werkruimte (atelier, oven, stal, netten) aan het erf of de straat
     wens:     een gezin dat van een tuin houdt → pergola, tuinmuur, moestuin
   In de kalme seizoenen bouwen de gezinnen dat zelf, een beetje per jaar (geen opdracht van de speler nodig).
   Toeval komt uit een vaste hash (id, jaar), niet uit s.rng: de economie en het bewaren blijven exact gelijk. */

import * as DB from './dorpsbouw.js';
import * as UP from './upgrades.js';
const NAMEN = ['Kalavri', 'Marou', 'Stellan', 'Peridi', 'Vasso', 'Thalen', 'Korre', 'Amaris', 'Lefka', 'Doran', 'Sifne', 'Melo', 'Ostra', 'Pirro', 'Galani', 'Ruvo', 'Teska', 'Nardi', 'Elio', 'Faros', 'Kimo', 'Lavra', 'Seri', 'Votan'];
const h = (a, b = 0) => (((a * 2654435761) ^ (b * 40503 + 0x9e37)) >>> 0) % 1000 / 1000;
// welke ambachten een eigen werkruimte aan huis vragen, en hoe die heet (voor de wereld)
export const WERKRUIMTE = { pottenbakker: 'oven', bakker: 'oven', timmerman: 'atelier', houtsnijder: 'atelier', beeldhouwer: 'atelier', steenkapper: 'atelier', smid: 'smidse', wever: 'weefkamer', vlechter: 'atelier', schrijver: 'schrijfkamer', herder: 'stal', visser: 'netten', imker: 'bijenhoek' };
export const KAMERS_MAX = 4;

function nieuw(s, volw, kind, jaar) {
  const id = (s.gezinNr = (s.gezinNr || 0) + 1);
  return { id, naam: NAMEN[(id * 7 + (s.zaad || 0)) % NAMEN.length], volw, kind, oud: 0, beroep: null, huis: null, sinds: jaar,
    karakter: { tuin: +h(id, 1).toFixed(2), netjes: +h(id, 2).toFixed(2), vee: +h(id, 3).toFixed(2) } };
}
export const leden = g => g.volw + g.kind + g.oud;
const woningen = s => s.projecten.filter(p => (p.soort === 'huis' || p.soort === 'hut') && p.fase === 'klaar');

/* houdt de gezinnen gelijk met s.mensen; roep na elk kwartaal (of bij laden) aan */
export function bij(s) {
  const G = (s.gezinnen ||= []), doel = Math.max(1, Math.round(s.mensen)), jaar = s.jaar;
  let som = G.reduce((a, g) => a + leden(g), 0);
  if (!G.length) { while (som < doel) { const n = Math.min(4, doel - som), g = nieuw(s, Math.min(2, n), Math.max(0, n - 2), jaar); G.push(g); som += n; } }
  // erbij: eerst geboortes in jonge gezinnen, wat overblijft komt als nieuw gezin met het schip
  let k = 0;
  while (som < doel) {
    const jong = G.filter(g => g.volw >= 2 && g.kind < 4 && jaar - g.sinds < 25).sort((a, b) => h(a.id, jaar + k) - h(b.id, jaar + k));
    if (jong.length && h(jaar, k + 11) < .55) jong[0].kind++; else { const n = Math.min(4, doel - som), g = nieuw(s, Math.min(2, n), Math.max(0, n - 2), jaar); G.push(g); som += n - 1; }
    som++; k++;
  }
  // eraf: wie het niet redt, vertrekt met de boot: eerst gezinnen zonder huis, dan de kleinste
  while (som > doel) {
    const zonder = G.filter(g => g.huis == null), kies = (zonder.length ? zonder : G).sort((a, b) => leden(a) - leden(b))[0];
    if (leden(kies) <= som - doel) { G.splice(G.indexOf(kies), 1); som -= leden(kies); }
    else { const t = ['kind', 'volw', 'oud'].find(x => kies[x] > 0 && (x !== 'volw' || kies.volw > 1)) || 'volw'; kies[t]--; som--; if (!leden(kies)) G.splice(G.indexOf(kies), 1); }
  }
  woon(s); beroepen(s);
}

/* elk afgewerkt huis of elke hut krijgt één gezin; een stenen huis gaat voor op een hut */
function woon(s) {
  const G = s.gezinnen, W = woningen(s), ids = new Set(W.map(p => p.id));
  for (const g of G) if (g.huis != null && !ids.has(g.huis)) g.huis = null;
  const vrij = W.filter(p => !G.some(g => g.huis === p.id)).sort((a, b) => (a.soort === 'huis' ? 0 : 1) - (b.soort === 'huis' ? 0 : 1));
  // wie in een hut woont, verhuist naar een vrij stenen huis
  for (const p of vrij.filter(p => p.soort === 'huis')) { const g = G.find(x => x.huis == null) || G.find(x => s.projecten.find(q => q.id === x.huis)?.soort === 'hut'); if (g) { g.huis = p.id; vrij.splice(vrij.indexOf(p), 1); } }
  for (const p of vrij) { const g = G.find(x => x.huis == null); if (!g) break; g.huis = p.id; }
  // een nieuw huis begint met wat het gezin nodig heeft: een koppel met één leefkamer, een gezin met twee
  for (const g of G) { const p = W.find(q => q.id === g.huis); if (p && p.soort === 'huis' && p.kamers == null) p.kamers = koppel(g) ? 1 : 2; }
}
const koppel = g => !g.kind && !g.oud && g.volw <= 2;

/* meesters en vaste beroepen krijgen een gezin; de rest werkt op het land */
function beroepen(s) {
  const G = s.gezinnen, nodig = [...Object.keys(s.ambacht || {})];
  if ((s.gebouwen?.visplaats || 0) || s.projecten.some(p => p.soort === 'visplaats')) nodig.push('visser');
  if ([...(s.cellen?.values?.() || [])].includes('weide')) nodig.push('herder');
  for (const g of G) if (g.beroep && !nodig.includes(g.beroep)) g.beroep = null;
  for (const b of nodig) { if (G.some(g => g.beroep === b)) continue; const g = G.filter(x => !x.beroep && x.volw >= 1).sort((a, c) => (c.huis != null) - (a.huis != null) || h(a.id, 7) - h(c.id, 7))[0]; if (g) g.beroep = b; }
}

/* één keer per jaar (begin van de Zaaitijd): ouder worden, uit huis gaan, en wat de woning nodig heeft */
export function jaar(s, lagenMax = () => 1, erf = () => []) {
  const G = (s.gezinnen ||= []), jaar = s.jaar, uit = [];
  for (const g of G) {
    const t = jaar - g.sinds;
    if (g.kind && t > 0 && t % 12 === 0) { g.kind--; g.volw++; }                      // een kind wordt volwassen
    if (g.volw >= 2 && t > 0 && t % 30 === 0 && !g.oud) { g.volw -= 2; g.oud = 2; g.volw = Math.max(g.volw, 0); }   // de ouders worden grootouders
    if (g.volw >= 3 && h(g.id, jaar) < .3) { g.volw -= 2; const n = nieuw(s, 2, 0, jaar); n.naam = g.naam; n.ouder = g.id; uit.push(n); }   // een jong paar begint een eigen gezin
    if (!g.volw && g.oud) { g.volw = g.oud; g.oud = 0; }
  }
  G.push(...uit); woon(s);
  // de woning groeit mee: hoogstens één stap per gezin per jaar, in een kalm seizoen, met wat er ligt
  const groei = [];
  // meestal één stap per jaar; af en toe doet een gezin er twee (Thomas 21 dec 19:00)
  for (const g of G) for (let stap = 0; stap < (h(g.id, jaar + 57) < .15 ? 2 : 1); stap++) { const p = s.projecten.find(q => q.id === g.huis); if (!p || p.soort !== 'huis') continue;
    const st = volgende(s, g, p, lagenMax(s, p.werf)); if (!st) continue;
    // het gezin raapt zelf stenen en hout bij elkaar; ligt er voorraad, dan gaat het sneller (anders een kans op twee per jaar)
    const kost = { raapsteen: st.soort === 'pergola' ? 0 : 2, hout: 1 }, ligt = Object.entries(kost).every(([m, n]) => (s.voorraad[m] || 0) >= n);
    if (ligt) { for (const [m, n] of Object.entries(kost)) s.voorraad[m] -= n; } else if (h(g.id, jaar + 101) < .5) continue;
    const cel = st.soort === 'verdieping' ? null : vrijeErfCel(s, p, erf);
    if (cel === undefined) { if (st.kamer && lagenMax(s, p.werf) >= 2 && !(p.aanbouw || []).some(x => x.soort === 'verdieping')) { st.soort = 'verdieping'; st.wat = 'een verdieping'; } else continue; }   // geen plaats meer op het erf: dan naar boven, of niet
    (p.aanbouw ||= []).push({ ...st, jaar, gezin: g.id, cel: cel ?? null }); if (st.kamer) p.kamers = (p.kamers ?? 2) + 1; groei.push({ gezin: g.naam, huis: p.id, ...st }); }
  if (groei.length && !s.gezinEerst) { s.gezinEerst = jaar; s.kroniek.push({ jaar, wat: `De familie ${groei[0].gezin} bouwt ${groei[0].wat} aan het huis` }); }
  return groei;
}

/* een vrije cel op het erf voor een aanbouw (niet waar al een aanbouw staat); undefined als er geen is */
function vrijeErfCel(s, p, erf, ook = []) {
  const bezet = new Set(s.projecten.flatMap(q => (q.aanbouw || []).map(a => a.cel)).filter(c => c != null));
  const kand = erf(s, p).filter(c => !bezet.has(c) && !ook.includes(c));
  return kand.length ? kand[((p.id * 31 + (p.aanbouw || []).length * 7) >>> 0) % kand.length] : undefined;
}

/* van wie is deze grond? het erf van een afgewerkt huis, of een aanbouw erop */
export function prive(s, i, erf) {
  for (const p of s.projecten) { if (p.soort !== 'huis' && p.soort !== 'hut' || p.fase !== 'klaar') continue;
    const a = (p.aanbouw || []).find(x => x.cel === i); const op = a || (s.w.nb[p.werf].includes(i) && erf(s, p).includes(i));
    if (op) { const g = (s.gezinnen || []).find(x => x.huis === p.id); return { huis: p.id, naam: g?.naam || null, aanbouw: a?.soort || null }; } }
  return null;
}

/* onteigenen (Thomas 21 dec 18:32): de speler mag een stuk erf nemen voor iets van het dorp. De familie krijgt meteen
   een ander bouwvolume: de aanbouw schuift naar een andere plek op het erf, een kamer gaat naar boven als de zone dat toelaat,
   en anders wordt ze kleiner tegen de gevel gezet. Zonder wachttijd. Geeft wat er veranderde. */
export function onteigen(s, cellen, lagenMax = () => 1, erf = () => []) {
  const uit = [];
  for (const p of s.projecten) { if (!p.aanbouw?.length) continue;
    for (const a of p.aanbouw) { if (a.cel == null || !cellen.includes(a.cel)) continue;
      const g = (s.gezinnen || []).find(x => x.huis === p.id), oud = a.cel, nieuw = vrijeErfCel(s, p, (s2, q) => erf(s2, q).filter(c => !cellen.includes(c)), cellen);
      if (nieuw !== undefined) { a.cel = nieuw; a.verplaatst = s.jaar; uit.push({ huis: p.id, naam: g?.naam, soort: a.soort, van: oud, naar: nieuw, hoe: 'verplaatst' }); }
      else if (a.kamer && lagenMax(s, p.werf) >= 2 && !p.aanbouw.some(x => x.soort === 'verdieping')) { a.soort = 'verdieping'; a.cel = null; uit.push({ huis: p.id, naam: g?.naam, soort: 'verdieping', van: oud, hoe: 'naar boven' }); }
      else { a.cel = null; a.klein = true; uit.push({ huis: p.id, naam: g?.naam, soort: a.soort, van: oud, hoe: 'tegen de gevel' }); } } }
  if (uit.length) { s.onteigend = (s.onteigend || 0) + 1; s.kroniek.push({ jaar: s.jaar, wat: `De familie ${uit[0].naam || ''} geeft een stuk erf af voor het dorp en bouwt meteen opnieuw` }); }
  return uit;
}

/* wat een gezin als eerstvolgende aan zijn huis wil: noodzaak gaat voor beroep, beroep voor wens */
export function volgende(s, g, p, lagen) {
  const kamers = p.kamers ?? 2, a = p.aanbouw || [], heeft = x => a.some(y => y.soort === x);
  const nodigKamers = Math.min(KAMERS_MAX, (koppel(g) ? 1 : 2) + (g.kind >= 2 ? 1 : 0) + (g.oud ? 1 : 0) + (g.volw >= 3 ? 1 : 0));
  if (kamers < nodigKamers) {
    const boven = kamers >= 3 && lagen >= 2 && !heeft('verdieping');   // eerst naast; ruimte op de grond is op of de zone laat 2 lagen toe
    return boven ? { soort: 'verdieping', kamer: true, waarom: g.oud ? 'grootouders' : 'kinderen', wat: 'een verdieping' } : { soort: 'kamer', kamer: true, waarom: g.oud ? 'grootouders' : 'kinderen', wat: 'een kamer' };
  }
  const wr = WERKRUIMTE[g.beroep]; if (wr && !heeft(wr)) return { soort: wr, waarom: g.beroep, wat: wr === 'oven' ? 'een oven' : wr === 'stal' ? 'een stal' : 'een werkruimte' };
  if (g.karakter.tuin > .45 && !heeft('pergola') && s.jaar - g.sinds >= 3) return { soort: 'pergola', waarom: 'wens', wat: 'een pergola' };
  if (g.karakter.tuin > .7 && !heeft('tuinmuur') && s.jaar - g.sinds >= 6) return { soort: 'tuinmuur', waarom: 'wens', wat: 'een tuinmuur' };
  return null;
}

/* voor de wereld en het scherm: wie woont er en wat is er gegroeid */
export function vanHuis(s, p) {
  const g = (s.gezinnen || []).find(x => x.huis === p.id); if (!g) return null;
  return { naam: g.naam, volw: g.volw, kind: g.kind, oud: g.oud, beroep: g.beroep, karakter: g.karakter, sinds: g.sinds };
}

/* lichte renovaties in de Droge tijd (de tijd van het witten, voor het feest); geen werkdagen, wel kalk uit de voorraad */
export function renoveer(s, zone) {
  // lichte renovatie (Thomas 21 dec 21:01, 21:26; doc Bouwwijze goedgekeurd): de bewoners witten zelf, tijdens de planning, zonder
  // werkdagen, maar alleen met kalk uit de voorraad. Eerst de gebouwen van hoge rang, dan de netste gezinnen; slordige later of nooit.
  // Een gewit huis wordt om de 1-3 jaar opnieuw gewit; zonder kalk verbleekt het (de wereld leest witOud uit de laatste keer).
  const neem = n => { if ((s.voorraad.kalk || 0) < n) return false; s.voorraad.kalk -= n; return true; }, jaar = s.jaar;
  for (const p of s.projecten) if (p.fase === 'klaar' && DB.rang(p.soort) >= 3 && p.wit && jaar - (p.gewit ?? jaar) >= 1 && neem(.3)) p.gewit = jaar;
  const G = s.gezinnen || [], steen = s.bouwKeus?.wit === 'steen';   // de raad koos 'steen tonen': geen nieuwe huizen meer witten, gewitte blijven gewit
  const rij = [...G].sort((a, b) => b.karakter.netjes - a.karakter.netjes || a.id - b.id);
  for (const g of rij) { const p = s.projecten.find(q => q.id === g.huis); if (!p || p.soort !== 'huis') continue;
    DB.verf(s, p, g);   // deuren en luiken in een kleur van het dorp
    const om = g.karakter.netjes > .6 ? 1 : g.karakter.netjes > .3 ? 2 : 3, wil = h(g.id, 9) < .8;   // niet elk gezin wit
    if (!wil) continue;
    if ((p.wit || 0) < 1 && !steen && h(g.id, jaar + 13) < .6) { if (neem(.3)) { p.wit = Math.min(1, (p.wit || 0) + .35); p.gewit = jaar; } }
    else if ((p.wit || 0) > .5 && jaar - (p.gewit ?? jaar) >= om) { if (neem(.2)) p.gewit = jaar; } }
  return UP.jaar(s, zone);   // en de upgrades die de gezinnen zelf kiezen (upgrades.js)
}
