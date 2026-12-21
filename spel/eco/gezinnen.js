/* Gezinnen: echte bewoners per woning (Thomas 21 dec 17:43: "Misschien helpt het als woningen 'echte' bewoners hebben?").
   Eco rekent met totalen (s.mensen). Deze laag verdeelt die totalen over gezinnen, zonder de economie te veranderen:
   de som van alle gezinnen volgt s.mensen. Een gezin heeft een naam, volwassenen, kinderen en ouderen, soms een beroep,
   een karakter (tuin, netheid, vee) en een woning. Uit het gezin volgt wat de woning nodig heeft:
     noodzaak: kinderen of grootouders → een kamer erbij (eerst naast, later boven als de zone 2 lagen toelaat)
     beroep:   een meester of visser → een werkruimte (atelier, oven, stal, netten) aan het erf of de straat
     wens:     een gezin dat van een tuin houdt → pergola, tuinmuur, moestuin
   In de kalme seizoenen bouwen de gezinnen dat zelf, een beetje per jaar (geen opdracht van de speler nodig).
   Toeval komt uit een vaste hash (id, jaar), niet uit s.rng: de economie en het bewaren blijven exact gelijk. */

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
}

/* meesters en vaste beroepen krijgen een gezin; de rest werkt op het land */
function beroepen(s) {
  const G = s.gezinnen, nodig = [...Object.keys(s.ambacht || {})];
  if ((s.gebouwen?.visplaats || 0) || s.projecten.some(p => p.soort === 'visplaats')) nodig.push('visser');
  if ([...(s.cellen?.values?.() || [])].includes('weide')) nodig.push('herder');
  for (const g of G) if (g.beroep && !nodig.includes(g.beroep)) g.beroep = null;
  for (const b of nodig) { if (G.some(g => g.beroep === b)) continue; const g = G.filter(x => !x.beroep && x.volw >= 1).sort((a, c) => (c.huis != null) - (a.huis != null) || h(a.id, 7) - h(c.id, 7))[0]; if (g) g.beroep = b; }
}

/* één keer per jaar (begin van de Zaaitijd): ouder worden, uit huis gaan, en wat de woning nodig heeft */
export function jaar(s, lagenMax = () => 1) {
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
  for (const g of G) { const p = s.projecten.find(q => q.id === g.huis); if (!p || p.soort !== 'huis') continue;
    const st = volgende(s, g, p, lagenMax(s, p.werf)); if (!st) continue;
    // het gezin raapt zelf stenen en hout bij elkaar; ligt er voorraad, dan gaat het sneller (anders een kans op twee per jaar)
    const kost = { raapsteen: st.soort === 'pergola' ? 0 : 2, hout: 1 }, ligt = Object.entries(kost).every(([m, n]) => (s.voorraad[m] || 0) >= n);
    if (ligt) { for (const [m, n] of Object.entries(kost)) s.voorraad[m] -= n; } else if (h(g.id, jaar + 101) < .5) continue;
    (p.aanbouw ||= []).push({ ...st, jaar, gezin: g.id }); if (st.kamer) p.kamers = (p.kamers || 2) + 1; groei.push({ gezin: g.naam, huis: p.id, ...st }); }
  if (groei.length && !s.gezinEerst) { s.gezinEerst = jaar; s.kroniek.push({ jaar, wat: `De familie ${groei[0].gezin} bouwt ${groei[0].wat} aan het huis` }); }
  return groei;
}

/* wat een gezin als eerstvolgende aan zijn huis wil: noodzaak gaat voor beroep, beroep voor wens */
export function volgende(s, g, p, lagen) {
  const kamers = p.kamers || 2, a = p.aanbouw || [], heeft = x => a.some(y => y.soort === x);
  const nodigKamers = Math.min(KAMERS_MAX, 2 + (g.kind >= 2 ? 1 : 0) + (g.oud ? 1 : 0) + (g.volw >= 3 ? 1 : 0));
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
