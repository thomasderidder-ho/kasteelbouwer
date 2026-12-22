/* Kasteelbouwer – proefdorp: een dorp dat groeit volgens schuifbare regels voor kern en rand (Thomas 21 dec: "test model van
   dorpskern en rand, met regelparameters die ik kan schuiven"). De regels volgen die van het spel (SP.zone, SP.kernStraal,
   plekFout): kernstraal = rand van het plein + a + √woningen × b (max + m), pas vanaf 6 woningen; een cel hoort ook bij de kern als
   genoeg buren bebouwd zijn. In de kern sluiten huizen aan (gedeelde muren), aan de rand staan ze vrij met een erf.
   Een huis neemt zijn cel en de 6 buurcellen in (5,8 × 4,7 m op cellen van 3 m): 'aansluiten' = twee huizen op 2 cellen afstand. */
import { maakWereldBeeld } from './beeld.js';
import { spelLaag, applySpelLaag, K, resourceMap } from './world.js';
import { bouwwijze, bouwwijzeVoor, dorpThema, DAKEN } from './bouwwijze.js';

const q = new URLSearchParams(location.search);
let seed = +(q.get('seed') || 12);
const nr = d => v => (+v).toFixed(d), aanuit = v => +v ? 'aan' : 'uit', pct = v => Math.round(v * 100) + ' %';
const GROEPEN = [
  { naam: 'Groei', open: true, uitleg: 'Het dorp wordt huis per huis opgebouwd, het oudste eerst. Hetzelfde zaad geeft hetzelfde dorp.', sch: [
    { id: 'huizen', prim: 1, label: 'Aantal woningen', min: 3, max: 70, step: 1, waarde: 20, fmt: nr(0) },
    { id: 'zaad', label: 'Toeval (zaad)', min: 1, max: 30, step: 1, waarde: 1, fmt: nr(0) },
  ] },
  { naam: 'Plein en dorpsboom', open: true, sch: [
    { id: 'plein', prim: 1, label: 'Grootte van het plein (cellen van 3 m)', min: 6, max: 70, step: 1, waarde: 32, fmt: v => `${v} cellen · ±${Math.round(v * 7.8)} m²` },
    { id: 'boomvrij', label: 'Open ruimte rond de dorpsboom', min: 0, max: 3, step: 1, waarde: 1, fmt: v => +v ? `${v} cel${+v > 1 ? 'len' : ''} rondom` : 'geen' },
    { id: 'toegang', prim: 1, label: 'Toegangen tot het plein', min: 1, max: 4, step: 1, waarde: 2, fmt: v => `≥ ${v}` },
    { id: 'dubbel', label: 'Een opening telt dubbel vanaf', min: 2, max: 6, step: 1, waarde: 4, fmt: v => `${v} cellen` },
    { id: 'gaanderij', label: 'Gaanderij aan het plein', min: 0, max: 2, step: 1, waarde: 1, fmt: v => ['geen', 'één', 'twee'][+v] },
  ] },
  { naam: 'Kern', open: true, uitleg: 'Kernstraal = de rand van het plein + a + √woningen × b, hoogstens + m cellen; pas vanaf 6 woningen. Wie in de kern bouwt, mag aansluiten op de buren (gedeelde muur, 20 % minder steen en werk per zijde).', sch: [
    { id: 'ka', label: 'a: vaste breedte van de kern', min: 0, max: 4, step: .1, waarde: .5, fmt: v => nr(1)(v) + ' cel' },
    { id: 'kb', prim: 1, label: 'Hoe snel de kern groeit (b)', min: 0, max: 1.5, step: .05, waarde: 0.5, fmt: nr(2) },
    { id: 'km', label: 'm: grootste kernstraal buiten het plein', min: 1, max: 12, step: 1, waarde: 7, fmt: v => `+${v} cellen` },
    { id: 'drempel', label: 'Ook kern bij zoveel bebouwde buren', min: 1, max: 6, step: 1, waarde: 3, fmt: v => `≥ ${v} van 6` },
    { id: 'aansluiten', prim: 1, label: 'Aansluiten in de kern', min: 0, max: 1, step: 1, waarde: 1, fmt: aanuit },
    { id: 'uitlijnen', label: 'Rijen uitlijnen (zelfde richting als de buur)', min: 0, max: 1, step: 1, waarde: 1, fmt: aanuit },
    { id: 'doorgang', label: 'Vrije cellen rond een huis (doorgang)', min: 0, max: 10, step: 1, waarde: 4, fmt: v => `≥ ${v} van 12` },
    { id: 'open', prim: 1, label: 'Open land binnen 2 cellen rond een kernhuis', min: 0, max: .8, step: .05, waarde: 0.3, fmt: v => `≥ ${Math.round(v * 100)} %` },
    { id: 'naarplein', label: 'Gevel naar het plein', min: 0, max: 1, step: 1, waarde: 1, fmt: aanuit },
  ] },
  { naam: 'Rand', open: true, sch: [
    { id: 'randafst', prim: 1, label: 'Afstand tussen randhuizen', min: 2, max: 10, step: 1, waarde: 6, fmt: v => `${v} cellen · ±${v * 3} m` },
    { id: 'erf', prim: 1, label: 'Diepte van het erf (tuin voor het huis)', min: 2, max: 12, step: .5, waarde: 6, fmt: v => nr(1)(v) + ' m' },
    { id: 'spreid', label: 'Hoe ver de rand uitzwermt', min: 0, max: 3, step: .1, waarde: 1.2, fmt: nr(1) },
  ] },
  { naam: 'Publieke terrassen', open: true, uitleg: 'Een geplaveid terras met borstwering op een plek waar het land wegvalt: een vergezicht voor iedereen.', sch: [
    { id: 'terrassen', prim: 1, label: 'Aantal terrassen', min: 0, max: 4, step: 1, waarde: 2, fmt: nr(0) },
    { id: 'zicht', label: 'Minimale hoogteval voor het uitzicht (binnen 6 cellen)', min: 1, max: 15, step: .5, waarde: 6, fmt: v => nr(1)(v) + ' m' },
  ] },
  { naam: 'Bouwhoogte', open: true, uitleg: 'Bouwlagen per zone. Een tweede laag is een verdieping met buitentrap; aan het plein mogen huizen het hoogst zijn.', sch: [
    { id: 'lagenK', prim: 1, label: 'Hoogstens bouwlagen in de kern (3 nog niet in beeld)', min: 1, max: 3, step: 1, waarde: 2, fmt: v => `${v} laag${+v > 1 ? 'en' : ''}` },
    { id: 'lagenR', prim: 1, label: 'Hoogstens bouwlagen aan de rand', min: 1, max: 2, step: 1, waarde: 1, fmt: v => `${v} laag${+v > 1 ? 'en' : ''}` },
    { id: 'hoogK', label: 'Aandeel huizen met een verdieping (waar het mag)', min: 0, max: 1, step: .05, waarde: .35, fmt: pct },
    { id: 'pleinHoog', label: 'Hoger aan het plein', min: 0, max: 1, step: 1, waarde: 1, fmt: aanuit },
  ] },
  { naam: 'Bewoners', open: true, uitleg: 'Elk huis heeft een huishouden (gezin, generaties, beroep, karakter). De vorm volgt daaruit: een koppel begint met één leefkamer, een gezin met twee, een boer met een leefkamer en een stal onder één dak. Met de jaren groeien de huizen: eerst wat nodig is (kamers voor kinderen en grootouders), dan het beroep (oven, atelier, smidse, stal), dan wensen (pergola, tuinmuur).', sch: [
    { id: 'bewoners', prim: 1, label: 'Huizen volgen hun bewoners', min: 0, max: 1, step: 1, waarde: 1, fmt: aanuit },
    { id: 'jaren', prim: 1, label: 'Jaren dat het dorp bestaat', min: 0, max: 40, step: 1, waarde: 14, fmt: v => `${v} jaar` },
    { id: 'boeren', prim: 1, label: 'Boeren en herders', min: 0, max: 1, step: .05, waarde: .35, fmt: pct },
    { id: 'ambacht', label: 'Ambachtslui (de rest: dagloners)', min: 0, max: 1, step: .05, waarde: .45, fmt: pct },
  ] },
  { naam: 'Samenhang', open: true, uitleg: 'Eén dorp, één organisme (Thomas 22 dec): de grond loopt aangestampt of geplaveid tot tegen de gevels, en alle delen delen één thema (steen, wit, plint, muurkruin, bestrating).', sch: [
    { id: 'grond', prim: 1, label: 'Grond tot tegen de gevel (erf, hof)', min: 0, max: 1, step: 1, waarde: 1, fmt: aanuit },
    { id: 'thema', prim: 1, label: 'Eén dorpsthema voor alle delen', min: 0, max: 1, step: 1, waarde: 1, fmt: aanuit },
    { id: 'verbind', prim: 1, label: 'Samenhang in plaatsing en restruimte (richting, muren, poorten)', min: 0, max: 1, step: 1, waarde: 1, fmt: aanuit },
  ] },
  { naam: 'Bouwwijze', open: true, uitleg: 'Eén methode voor het gros van de huizen, uit de grondstoffen en wat men kent. Afwijken met een reden: de oudste huizen hebben nog de vorige techniek, de nieuwste al de volgende; stal en afdak zijn eenvoudiger; in de kern wordt meer gewit.', sch: [
    { id: 'dak', prim: 1, label: 'Dak van het gros', min: 0, max: 5, step: 1, waarde: 0, fmt: v => ['volgens het eiland', 'plat (aarde)', 'zadeldak riet', 'zadeldak leien', 'zadeldak pannen', 'tongewelf'][+v] },
    { id: 'oud', label: 'Nog met de vorige techniek (oudste huizen)', min: 0, max: .5, step: .05, waarde: .15, fmt: pct },
    { id: 'nieuw', label: 'Al met de volgende techniek (nieuwste huizen)', min: 0, max: .5, step: .05, waarde: .1, fmt: pct },
    { id: 'wit', prim: 1, label: 'Gewit (de kern meer dan de rand)', min: 0, max: 1, step: .05, waarde: 0.5, fmt: pct },
    { id: 'schouw', label: 'Schouwen', min: 0, max: 3, step: 1, waarde: 0, fmt: v => ['volgens het dorp', 'gewit', 'zandsteen', 'terracotta'][+v] },
  ] },
  { naam: 'Huizen', open: false, sch: [
    { id: 'groei', label: 'Generaties (aanbouw, verdieping)', min: 0, max: 4, step: 1, waarde: 1, fmt: nr(0) },
  ] },
];
const SCH = {}; for (const g of GROEPEN) for (const s of g.sch) SCH[s.id] = s;
const P = id => +SCH[id].el.inp.value;

/* ---------- paneel ---------- */
const paneel = document.getElementById('paneel');
function knop(t, f) { const b = document.createElement('button'); b.textContent = t; b.addEventListener('click', f); return b; }
// primaire schuiven altijd zichtbaar; de secundaire pas na 'Alle regels tonen'
let alles = false;
const stijl = document.createElement('style'); stijl.textContent = '#paneel:not(.alles) .sec{display:none} #paneel .sec label{opacity:.85}'; document.head.append(stijl);
{ const r = document.createElement('div'); r.className = 'rij'; const b = knop('Alle regels tonen', () => { alles = !alles; paneel.classList.toggle('alles', alles); b.textContent = alles ? 'Alleen de belangrijkste' : 'Alle regels tonen'; b.setAttribute('aria-pressed', alles); }); r.append(b);
  const p = document.createElement('p'); p.className = 'uitleg'; p.textContent = 'Je ziet de belangrijkste regels. De fijnere staan onder Alle regels tonen.'; paneel.append(r, p); }
for (const g of GROEPEN) {
  const d = document.createElement('details'); d.open = g.open; if (!g.sch.some(s => s.prim)) d.classList.add('sec'); const sm = document.createElement('summary'); sm.textContent = g.naam; d.append(sm);
  if (g.uitleg) { const p = document.createElement('p'); p.className = 'uitleg sec'; p.textContent = g.uitleg; d.append(p); }
  for (const s of g.sch) {
    const w = document.createElement('div'); w.className = 'sl vast' + (s.prim ? '' : ' sec');
    const lb = document.createElement('label'); lb.textContent = s.label; lb.htmlFor = 'in-' + s.id;
    const out = document.createElement('output'), inp = document.createElement('input'); Object.assign(inp, { type: 'range', id: 'in-' + s.id, min: s.min, max: s.max, step: s.step, value: q.get(s.id) ?? s.waarde });   // ?dak=4 enz. zet een schuif bij het openen
    const au = document.createElement('button'); au.className = 'auto'; au.textContent = '↺'; au.title = 'Terug naar de beginwaarde'; au.setAttribute('aria-label', au.title);
    s.el = { w, out, inp };
    inp.addEventListener('input', () => { out.textContent = s.fmt(+inp.value); });
    inp.addEventListener('change', () => groei());
    au.addEventListener('click', () => { inp.value = s.waarde; out.textContent = s.fmt(s.waarde); groei(); });
    w.append(lb, out, au, inp); d.append(w); out.textContent = s.fmt(+inp.value);
  }
  paneel.append(d);
}
{ const r = document.createElement('div'); r.className = 'rij'; r.style.marginTop = '10px';
  r.append(knop('Ander eiland', async () => { seed++; await B.bouw(seed); groei(true); }), knop('Kopieer regels', kopieer), knop('Bovenaanzicht', () => kijk(1.25)), knop('Schuin', () => kijk(.55)));
  paneel.append(r);
  const p = document.createElement('p'); p.className = 'uitleg'; p.id = 'stand'; paneel.append(p); }
function kopieer() { const o = { seed }; for (const s of Object.values(SCH)) o[s.id] = P(s.id); const t = JSON.stringify(o); navigator.clipboard?.writeText(t).then(() => melding('Regels gekopieerd'), () => melding(t, 12000)); }
let mT = 0; function melding(t, ms = 3500) { const m = document.getElementById('melding'); m.textContent = t; m.hidden = false; clearTimeout(mT); mT = setTimeout(() => { m.hidden = true; }, ms); }

/* ---------- de wereld ---------- */
const B = maakWereldBeeld({ seed, natuur: true, uitsnede: { soort: 'bouwgrond', breed: 68, diep: 60 }, lopers: 60 });
let midden = null;
function kijk(pitch) { if (!midden) return; window.__view(midden[0], midden[1], 125, pitch, 1.1); }
const rng = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

function groei(nieuwBeeld) {
  const W = B.W, N = W.N, nb = W.nb, R = rng(P('zaad') * 7919 + seed), inU = W.uitsnede, cx = W.cx, cz = W.cz, d3 = (a, b) => Math.hypot(cx(a) - cx(b), cz(a) - cz(b)) / 3;
  if (!W.kindNat) W.kindNat = Uint8Array.from(W.kind);
  const bouwbaar = i => i >= 0 && inU[i] && (W.kindNat[i] === K.NAT || W.kindNat[i] === K.WEIDE) && Math.max(...nb[i].map(j => Math.abs(W.lev[j] - W.lev[i]))) <= 1 && !W.cliff?.[i];
  // 1. de dorpsboom: de vlakste bouwbare cel dicht bij het midden van de uitsnede; het plein groeit er organisch omheen
  const c0 = B.uitsnede.cel; let boom = -1, bs = 1e9;
  for (let i = 0; i < N; i++) { if (!bouwbaar(i) || d3(i, c0) > 9) continue; const s = d3(i, c0) * .3 + nb[i].filter(j => !bouwbaar(j)).length * 2 + R() * .2; if (s < bs) { bs = s; boom = i; } }
  if (boom < 0) { melding('Geen bouwgrond in deze uitsnede: probeer een ander eiland'); return; }
  const plein = new Set(B.dorpsboom.plein(boom, P('plein')).filter(c => inU[c]));
  // de afstand tot het plein (in cellen, over het land)
  // een geul: aan twee tegenover liggende kanten minstens twee niveaus hoger (een kloof of insnijding, geen voet van een helling)
  const geul = c => { const hoog = nb[c].filter(j => W.lev[j] - W.lev[c] >= 2); for (const j of hoog) for (const k of hoog) { const ax = cx(j) - cx(c), az = cz(j) - cz(c), bx = cx(k) - cx(c), bz = cz(k) - cz(c); if (ax * bx + az * bz < -.8 * Math.hypot(ax, az) * Math.hypot(bx, bz)) return true; } return false; };
  const isGeul = c => W.kindNat[c] !== K.RIVIER && (W.kloof?.[c] || W.kindNat[c] === K.BEDDING || geul(c)), GEUL = new Uint8Array(N); for (let c = 0; c < N; c++) if (inU[c] && isGeul(c)) GEUL[c] = 1;
  // afstand tot het plein; een kloof of geul steek je alleen over op één plek: daar komt de brug van het dorp
  const dP = new Float32Array(N), brugOpen = new Set(), meet = () => { dP.fill(99); let fr = [...plein]; for (const c of fr) dP[c] = 0; for (let d = 1; d < 30 && fr.length; d++) { const nf = []; for (const c of fr) for (const j of nb[c]) if (dP[j] > d && inU[j] && (!GEUL[j] || brugOpen.has(j))) { dP[j] = d; nf.push(j); } fr = nf; } };
  meet(); { let best = -1, bd = 99; for (let c = 0; c < N; c++) { if (!GEUL[c]) continue; const hier = Math.min(...nb[c].filter(j => !GEUL[j]).map(j => dP[j]), 99); if (hier >= 12 || hier >= bd) continue;
      const over = [c, ...nb[c].filter(j => GEUL[j])].some(q => nb[q].some(j => !GEUL[j] && inU[j] && dP[j] >= 99)); if (over) { bd = hier; best = c; } }
    if (best >= 0) { brugOpen.add(best); for (const j of nb[best]) if (GEUL[j]) brugOpen.add(j); meet(); } }
  const pleinR = Math.sqrt(plein.size / 3.4);
  // toegangen (spel: SP.toegangen): de ring = landcellen rond plein en boom; een toegang = een aaneengesloten vrij stuk ring;
  // een opening van 'dubbel' cellen of meer telt voor twee; een volledig vrije ring is altijd goed. Paden sluiten niet af.
  const ring = new Set(); for (const c of plein) for (const j of nb[c]) if (!plein.has(j) && inU[j] && W.kindNat[j] !== K.ZEE) ring.add(j);
  const straat = new Set();
  const toegangen = extra => { const vrij = [...ring].filter(c => bezet[c] !== 1 && !extra.has(c)); if (vrij.length === ring.size) return 99; const seen = new Set(); let n = 0;
    for (const c of vrij) { if (seen.has(c)) continue; let m = 0; const st = [c]; seen.add(c); while (st.length) { const a = st.pop(); m++; for (const q2 of nb[a]) if (ring.has(q2) && !seen.has(q2) && bezet[q2] !== 1 && !extra.has(q2)) { seen.add(q2); st.push(q2); } } n += m >= P('dubbel') ? 2 : 1; }
    return n; };
  // 2. de woningen, één voor één
  const bezet = new Int32Array(N).fill(0), erfV = new Uint8Array(N), huizen = [], wit = P('wit');   // bezet
  // de bouwwijze van dit dorp: grondstoffen rond het plein (resourceMap) + alles gekend in het proefdorp; of de schuif
  const RM = resourceMap(W), rond = []; for (let i = 0; i < N; i++) if (inU[i] && d3(i, boom) < 40) rond.push(i);
  const gem = a => rond.reduce((t, i) => t + a[i], 0) / Math.max(1, rond.length), nat = rond.filter(i => W.kind[i] === K.RIVIER || W.kind[i] === K.BEDDING).length / Math.max(1, rond.length);
  const BW = bouwwijze({ grond: { steen: Math.min(1, gem(RM.steenKwaliteit) * 1.6), hout: gem(RM.hout), kalk: gem(RM.kalk), klei: Math.min(1, gem(RM.klei) * 2), riet: Math.min(1, nat * 8) }, helling: Math.min(1, rond.reduce((t, i) => t + Math.max(0, ...nb[i].map(j => Math.abs(W.lev[i] - W.lev[j]))) / 3, 0) / Math.max(1, rond.length)), kent: ['zadeldak', 'pannen', 'gewelf', 'kalk'], dak: P('dak') ? DAKEN[P('dak') - 1] : null });
  const SCHOUW = [null, 'kalk', 'steen', 'klei'][P('schouw')]; window.__bouwwijze = BW;   // bezet: 1 = huis + voet, 2 = erf
  const vrijRond = new Set(); { let fr = [boom]; vrijRond.add(boom); for (let d = 0; d < P('boomvrij'); d++) { const nf = []; for (const c of fr) for (const j of nb[c]) if (!vrijRond.has(j)) { vrijRond.add(j); nf.push(j); } fr = nf; } }
  const ring2 = c => { const r1 = new Set([c, ...nb[c]]), out = new Set(); for (const j of nb[c]) for (const k of nb[j]) if (!r1.has(k)) out.add(k); return [...out]; };
  const centra = new Map();   // cel → huis
  const burenVan = c => huizen.filter(h => d3(h.cel, c) < 2.4);
  const nHuizen = P('huizen'), L0weg = j => plein.has(j);
  for (let k = 0; k < nHuizen; k++) {
    const kernR = k >= 6 ? Math.min(P('km'), P('ka') + Math.sqrt(k) * P('kb')) : 0;
    let best = -1, bS = 1e9, bZone = 'rand';
    for (let c = 0; c < N; c++) {
      if (dP[c] < 1 || dP[c] > kernR + 4 + P('spreid') * 4 + P('randafst') || !bouwbaar(c) || bezet[c] === 1) continue;
      const r1 = nb[c]; if (centra.has(c) || r1.some(j => centra.has(j) || plein.has(j) || !inU[j] || vrijRond.has(j))) continue;
      const bur = burenVan(c), nB = Math.min(6, bur.length);
      const kern = (k >= 6 && dP[c] <= kernR) || (nB >= P('drempel') && dP[c] <= kernR + 3);
      if (!kern && bezet[c]) continue;
      { const neem = new Set([c, ...r1]); if ([...neem].some(j => ring.has(j)) && toegangen(neem) < P('toegang')) continue; }   // in de kern mag men op een oud erf bouwen (de rand schuift op), aan de rand niet
      const sluit = kern && P('aansluiten');
      if (!sluit && r1.some(j => bezet[j] === 1)) continue;   // wie niet aansluit, deelt geen voetcel
      // wie niet aansluit, houdt afstand: geen ander huis binnen 2 + extra ring; erven blijven vrij van andere huizen
      if (!sluit && huizen.some(h => d3(h.cel, c) < (kern ? 2.6 : P('randafst') - .3))) continue;
      if (!kern && (erfV[c] || r1.some(j => erfV[j]))) continue;
      if (sluit) { const vrij = ring2(c).filter(j => !bezet[j] || bezet[j] === 2).length; if (vrij < P('doorgang')) continue; }
      // kern open (spel: OPEN.kern): binnen 2 cellen blijft genoeg land open; telt bebouwde cellen en de boom, met dit huis erbij
      if (kern) { const land = [c, ...r1, ...ring2(c)].filter(j => inU[j] && W.kindNat[j] !== K.ZEE); if (land.length >= 6) { const toe = new Set([c, ...r1]); const vol = land.filter(j => bezet[j] === 1 || toe.has(j) || j === boom).length; if (1 - vol / land.length < P('open')) continue; } }
      const s = kern ? dP[c] - nB * .8 + R() * .7 : dP[c] * (1.5 - Math.min(1.2, P('spreid') * .4)) + 3 + R() * (1 + P('spreid'));
      if (s < bS) { bS = s; best = c; bZone = kern ? 'kern' : 'rand'; }
    }
    if (best < 0) break;
    const c = best, bur = burenVan(c);
    // richting: de voorgevel naar het plein (het dichtstbijzijnde pleinvak), of mee met de buur in de rij
    let pc = boom, pd = 1e9; for (const j of plein) { const d = d3(j, c); if (d < pd) { pd = d; pc = j; } }
    const dx = cx(pc) - cx(c), dz = cz(pc) - cz(c); let an = P('naarplein') ? Math.atan2(dx, -dz) : R() * 6.283;
    if (bZone === 'kern' && P('uitlijnen') && bur.length) { const b0 = bur[0].hoek; let bA = an, bd = 9; for (let m = 0; m < 4; m++) { const a = b0 + m * Math.PI / 2, dd = Math.abs(Math.atan2(Math.sin(a - an), Math.cos(a - an))); if (dd < bd) { bd = dd; bA = a; } } an = bA; }
    // samenhang in de plaatsing: elk huis neemt de assen van het dichtste huis over (rij, haaks of rug aan rug), met een kleine afwijking:
    // zo groeit het dorp als één weefsel in plaats van losse blokken die elk een eigen kant uit kijken
    if (P('verbind') && huizen.length) { const nh = huizen.reduce((a2, o) => d3(o.cel, c) < d3(a2.cel, c) ? o : a2); if (d3(nh.cel, c) < 7) { let bA = an, bd = 9;
      for (let m = 0; m < 4; m++) { const a2 = nh.hoek + m * Math.PI / 2, dd = Math.abs(Math.atan2(Math.sin(a2 - an), Math.cos(a2 - an))); if (dd < bd) { bd = dd; bA = a2; } }
      const j = Math.sin(k * 78.233 + seed) * 43758.5453; an = bA + (j - Math.floor(j) - .5) * .09; } }
    const id = 2000 + k, bwH = bouwwijzeVoor(BW, { ouderdom: k / Math.max(1, nHuizen - 1), zone: bZone, kans: R(), oud: P('oud'), nieuw: P('nieuw'), wit }), { dakNaam, bouw: _b, ...dak } = bwH; dak.schouw = SCHOUW || BW.schouw;
    const h = { id, soort: 'huis', cel: c, cellen: [c], hoek: an, fase: 'klaar', zone: bZone, buren: bZone === 'kern' && P('aansluiten') ? bur.map(b => b.id) : [], kunde: .7, groei: Math.min(P('groei'), Math.floor(R() * (P('groei') + 1))), erfDiep: P('erf'), ...dak };
    { const mag = bZone === 'kern' ? P('lagenK') : P('lagenR'), kans = P('hoogK') * (P('pleinHoog') && dP[c] <= 2 ? 1.8 : P('pleinHoog') ? .6 : 1);
      h.lagenMax = mag; h.lagen = 1; if (mag >= 2 && R() < kans) { h.upgrades = ['verdieping']; h.lagen = 2; } }
    huizen.push(h); centra.set(c, h); bezet[c] = 1; for (const j of nb[c]) bezet[j] = 1;
    if (P('bewoners')) huishouden(h, k, R);
    if (bZone === 'rand') { const ring = new Set(nb[c]); for (let d = 0; d < Math.max(1, Math.floor(P('randafst') / 2) - 1); d++) for (const j of [...ring]) for (const q2 of nb[j]) ring.add(q2); h.erf = []; for (const j of ring) if (!bezet[j] && Math.abs(W.lev[j] - W.lev[c]) <= 1 && !W.kloof?.[j] && !W.cliff?.[j]) { bezet[j] = 2; erfV[j] = 1;   // erf alleen op hetzelfde plateau
      if (d3(j, c) < 2.2 && inU[j] && !L0weg(j)) h.erf.push(j); } }
  }
  // aanbouw op het erf: een vrije cel naast het huis (rand: het erf; kern: een open cel in de tweede ring), anders klein tegen de gevel
  if (P('bewoners')) for (const h of huizen) { if (!h.aanbouw) continue; const vrij = [...(h.erf || []), ...ring2(h.cel).filter(j => !bezet[j] && inU[j] && !plein.has(j) && W.kindNat[j] !== K.ZEE)]; let q = 0;
    for (const a of h.aanbouw) { if (a.soort === 'verdieping') { a.cel = null; continue; } const j = vrij[q++]; if (j != null) { a.cel = j; if (!h.erf || !h.erf.includes(j)) bezet[j] = 2; } else { a.cel = nb[h.cel][(q * 2) % 6]; a.klein = true; } } }
  // de rand schuift op: wie nu binnen de kernstraal staat of genoeg buren heeft, hoort bij de kern (zijn erf mag verdichten)
  { const kR = huizen.length >= 6 ? Math.min(P('km'), P('ka') + Math.sqrt(huizen.length) * P('kb')) : 0;
    for (const h of huizen) { const bur = huizen.filter(o => o !== h && d3(o.cel, h.cel) < 2.4); if (h.zone === 'rand' && (dP[h.cel] <= kR || bur.length >= P('drempel'))) { h.zone = 'kern'; h.opgeschoven = true; }
      if (h.zone === 'kern' && P('aansluiten')) h.buren = bur.map(o => o.id); } }
  // 3. paden: van de voordeur naar het plein
  const L = spelLaag(W); let brug = false; for (const c of plein) L.weg[c] = 2; 
  for (const h of huizen) { let c = h.cel; const fx = Math.sin(h.hoek), fz = -Math.cos(h.hoek); let x = cx(c) + fx * 6, z = cz(c) + fz * 6; c = B.celOp(x, z);
    for (let s = 0; s < 14 && c >= 0 && !plein.has(c); s++) { if (GEUL[c]) { L.oversteek[c] = huizen.length >= 12 ? 2 : 1; brug = true; } else if (bezet[c] !== 1) L.weg[c] = Math.max(L.weg[c], 1); let nx = -1, nd = 99; for (const j of nb[c]) if (inU[j] && bezet[j] !== 1 && dP[j] < nd) { nd = dP[j]; nx = j; } if (nx < 0) break; c = nx; } }
  // 4. publieke terrassen met vergezicht: aan de buitenkant van het dorp, waar het land het diepst wegvalt
  const terr = [], maxD = Math.max(3, ...huizen.map(h => dP[h.cel]));
  if (P('terrassen') > 0) { const kand = [];
    for (let c = 0; c < N; c++) { if (!inU[c] || bezet[c] === 1 || plein.has(c) || dP[c] < 2 || dP[c] > maxD + 3 || W.kindNat[c] === K.ZEE || W.kindNat[c] === K.RIVIER) continue;
      let lo = W.lev[c], loC = c; const seen = new Set([c]); let fr = [c]; for (let d = 0; d < 6; d++) { const nf = []; for (const a of fr) for (const j of nb[a]) if (!seen.has(j)) { seen.add(j); nf.push(j); if (W.lev[j] < lo) { lo = W.lev[j]; loC = j; } } fr = nf; }
      const val = (W.lev[c] - lo) * 1.2; if (val >= P('zicht')) kand.push({ c, val: val + dP[c] * .2, laag: loC }); }
    kand.sort((a, b) => b.val - a.val);
    for (const t of kand) { if (terr.length >= P('terrassen')) break; if (terr.some(o => d3(o.c, t.c) < 7)) continue; terr.push(t); } }
  const extra = [], terrVrij = new Set();
  terr.forEach((t, k) => { const cel = [t.c, ...nb[t.c].filter(j => bezet[j] !== 1 && !plein.has(j) && Math.abs(W.lev[j] - W.lev[t.c]) <= 1)];
    const a = Math.atan2(cz(t.laag) - cz(t.c), cx(t.laag) - cx(t.c));   // de borstwering aan de kant van het uitzicht
    for (const j of cel) { terrVrij.add(j); for (const q2 of nb[j]) { terrVrij.add(q2); for (const q3 of nb[q2]) terrVrij.add(q3); } }   // vrij zicht: geen bomen op en vlak rond het terras
    extra.push({ id: 3000 + k, soort: 'uitkijk', cel: t.c, cellen: cel, hoek: a, fase: 'klaar', wit: P('wit') > .3 ? 1 : 0 }); });
  // 5. gaanderij aan de pleinrand, voor het kernhuis dat het dichtst bij het plein staat
  const kernH = huizen.filter(h => h.zone === 'kern').sort((a, b) => dP[a.cel] - dP[b.cel]);
  for (let k = 0; k < Math.min(P('gaanderij'), kernH.length); k++) { const h = kernH[k * 3] || kernH[k]; if (!h) break; const fx = Math.sin(h.hoek), fz = -Math.cos(h.hoek), x = cx(h.cel) + fx * 4.2, z = cz(h.cel) + fz * 4.2, ux = Math.cos(h.hoek) * 4.6, uz = Math.sin(h.hoek) * 4.6;
    extra.push({ id: 3100 + k, soort: 'gaanderij', lijn: [[x - ux, z - uz], [x + ux, z + uz]], cel: h.cel, plein: boom, fase: 'klaar', wit: h.wit > .5 ? 1 : 0 }); }
  // samenhang 1: de grond onder en tegen de gebouwen en de erven en hoven ertussen is aangestampt (vertrapt): geen gras tot tegen de
  // gevel. Via het verkeer en niet als gelijkgemaakte cel, zodat de grond de helling blijft volgen (geen zeshoekige plateaus).
  // In de kern ook elke vrije cel die aan twee of meer bebouwde cellen grenst (de ruimte tussen de huizen wordt hof of steeg).
  if (P('grond')) { const vrijG = c => inU[c] && !plein.has(c) && !L.weg[c] && W.kindNat[c] !== K.ZEE && W.kindNat[c] !== K.RIVIER && !W.kloof?.[c] && !W.cliff?.[c];
    for (const h of huizen) for (const c of [h.cel, ...nb[h.cel]]) if (vrijG(c)) L.verkeer[c] = Math.max(L.verkeer[c], c === h.cel ? 1 : h.zone === 'kern' ? .985 : .975);
    const r2 = c => [...new Set(nb[c].flatMap(j => nb[j]))].filter(j => j !== c && !nb[c].includes(j));
    for (const h of huizen) for (const c of r2(h.cel)) if (vrijG(c)) L.verkeer[c] = Math.max(L.verkeer[c], h.zone === 'kern' ? .97 : .93);   // een stoep rondom: de grond loopt door tot tegen de gevel
    for (const h of huizen) { if (h.zone === 'rand') for (const c of h.erf || []) if (vrijG(c)) L.verkeer[c] = Math.max(L.verkeer[c], .8); }
    for (let c = 0; c < N; c++) if (vrijG(c) && L.verkeer[c] < .5 && dP[c] <= Math.max(3, ...huizen.filter(h => h.zone === 'kern').map(h => dP[h.cel])) + 1 && nb[c].filter(j => L.verkeer[j] >= .97).length >= 2) L.verkeer[c] = .97; }
  applySpelLaag(W, L);
  // bomen: weg van huizen, plein, paden en terrassen; op de erven blijft een deel staan (een boom op het erf)
  if (!W.bomen0) W.bomen0 = W.trees.slice();
  W.trees = W.bomen0.filter((t, k) => { const c = B.celOp(t.x, t.z); if (c < 0) return true; if (bezet[c] === 1 || plein.has(c) || L.weg[c] || L.gebruik[c] || terrVrij.has(c) || L.verkeer[c] >= .96) return false; if (erfV[c]) return ((k * 2654435761) >>> 0) % 3 === 0; return true; });
  B.herbouwCellen(); B.groei?.verfris?.(); B.herbouw(['props']); if (brug || W._brugDorp) { B.herbouw(['bruggen']); W._brugDorp = brug; }   // een brug over de kloof (en weg als ze niet meer nodig is)
  // samenhang 2: één dorpsthema (steen van het dorp, wit, plint, kruin, hoeken, grond) voor woningen, publieke gebouwen en muren
  B.bouwplaats.thema(P('thema') ? dorpThema(BW, { geo: W.geo[boom], kalk: gem(RM.kalk), seed, wit: P('wit') > .05 ? null : 0 }) : null);
  B.bouwplaats.zet([...huizen, ...extra]);
  // samenhang 3: verbinden. Tussen twee kernhuizen die elkaar net niet raken, sluit een tuinmuur de restruimte af (met een poort
  // als ze lang is), zodat huizen en hoven één doorlopende wand vormen. Paden, het plein en voordeuren blijven vrij.
  if (P('verbind')) { const muren = [], vols = new Map(huizen.map(h => [h.id, B.bouwplaats.plan(h.id) || []]));
    const hoeken = h => (vols.get(h.id) || []).flatMap(v => { const ca = Math.cos(v.an), sa = Math.sin(v.an); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b2]) => [v.mx + a * v.fw / 2 * ca - b2 * v.fd / 2 * sa, v.mz + a * v.fw / 2 * sa + b2 * v.fd / 2 * ca]); });
    const binnen = (x, z) => huizen.some(h => (vols.get(h.id) || []).some(v => { const dx = x - v.mx, dz = z - v.mz, ca = Math.cos(v.an), sa = Math.sin(v.an); return Math.abs(dx * ca + dz * sa) < v.fw / 2 + .25 && Math.abs(-dx * sa + dz * ca) < v.fd / 2 + .25; }));
    const deuren = huizen.map(h => [cx(h.cel) + Math.sin(h.hoek) * 3.2, cz(h.cel) - Math.cos(h.hoek) * 3.2]);
    const bezetM = [];   // muren die er al staan: niet kruisen of dubbelen
    // een muur langs de lijn A-B: waar hij een pad of een voordeur kruist, blijft een poort van ~1,6 m open; plein, geul en huizen breken hem af
    const leg = (A, Bp, minDeel = .45) => { const Lm = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]), n = Math.max(2, Math.ceil(Lm / .25)), vrij = [];
      for (let q = 0; q <= n; q++) { const t = q / n, x = A[0] + (Bp[0] - A[0]) * t, z = A[1] + (Bp[1] - A[1]) * t, c = B.celOp(x, z), rand = t < .06 || t > .94;
        if (c < 0 || plein.has(c) || GEUL[c] || W.kindNat[c] === K.ZEE || W.kindNat[c] === K.RIVIER || (!rand && binnen(x, z))) return false;
        if (bezetM.some(([mx, mz]) => Math.hypot(mx - x, mz - z) < 1.2)) return false;
        vrij.push(!(L.weg[c] && !rand) && !deuren.some(([dx, dz]) => Math.hypot(dx - x, dz - z) < 1.6)); }
      if (vrij.filter(Boolean).length / vrij.length < minDeel) return false;
      // stukken tussen de poorten; een poort is minstens 1,4 m breed, een stuk minstens 1 m lang
      let st = -1; const stukken = []; for (let q = 0; q <= n + 1; q++) { const v = q <= n && vrij[q]; if (v && st < 0) st = q; if (!v && st >= 0) { if ((q - 1 - st) * Lm / n >= 1) stukken.push([st / n, (q - 1) / n]); st = -1; } }
      if (!stukken.length) return false;
      if (stukken.length === 1 && Lm > 4.2 && stukken[0][0] < .05 && stukken[0][1] > .95) { const m0 = .5 - .7 / Lm, m1 = .5 + .7 / Lm; stukken.splice(0, 1, [0, m0], [m1, 1]); }   // lange dichte muur: een poort in het midden
      for (const [t0, t1] of stukken) muren.push([[A[0] + (Bp[0] - A[0]) * t0, A[1] + (Bp[1] - A[1]) * t0], [A[0] + (Bp[0] - A[0]) * t1, A[1] + (Bp[1] - A[1]) * t1]]);
      for (let q = 0; q <= n; q += 2) { const t = q / n; bezetM.push([A[0] + (Bp[0] - A[0]) * t, A[1] + (Bp[1] - A[1]) * t]); } return true; };
    const paren = []; for (let a = 0; a < huizen.length; a++) for (let b2 = a + 1; b2 < huizen.length; b2++) { const h1 = huizen[a], h2 = huizen[b2], kern = h1.zone === 'kern' && h2.zone === 'kern';
      let best = null, bd = 1e9; for (const A of hoeken(h1)) for (const Bp of hoeken(h2)) { const d = Math.hypot(A[0] - Bp[0], A[1] - Bp[1]); if (d > .8 && d < bd) { bd = d; best = [A, Bp]; } }
      if (best && bd < (kern ? 11 : 22)) paren.push([bd, best, kern]); }
    paren.sort((p1, p2) => p1[0] - p2[0]);
    // kern: elke opening tussen twee huizen tot 11 m wordt een muur met poort (hof, steeg); rand: de dichtste buren worden verbonden door
    // lange lage muren die het silhouet doortrekken (een huis krijgt hoogstens twee zulke muren)
    const telR = new Map(); for (const [bd, [A, Bp], kern] of paren) { if (!kern) { const k1 = String(A), n1 = (telR.get(k1) || 0); if (n1 >= 1) continue; }
      if (leg(A, Bp, kern ? .4 : .55) && !kern) telR.set(String(A), 1); }
    if (muren.length) B.bouwplaats.zet([...huizen, ...extra, ...muren.map((l, k) => ({ id: 3500 + k, soort: 'tuinmuur', lijn: l, fase: 'klaar', voortgang: 1 }))]); }
  B.dorpsboom.zet({ cel: boom, geplant: 0, leeftijd: 35 });
  B.versiering?.zet(['bank', 'kruiken'], { centrum: boom });
  midden = [cx(boom), cz(boom)]; if (nieuwBeeld) kijk(.6);
  const nK = huizen.filter(h => h.zone === 'kern').length, nO = huizen.filter(h => h.opgeschoven).length, nG = huizen.reduce((s, h) => s + h.buren.length, 0);
  document.getElementById('stand').textContent = `${huizen.length} van ${nHuizen} woningen geplaatst: ${nK} in de kern (waarvan ${nO} oud randhuis dat nu kern is), ${huizen.length - nK} aan de rand. Kernstraal nu ${(huizen.length >= 6 ? Math.min(P('km'), P('ka') + Math.sqrt(huizen.length) * P('kb')) : 0).toFixed(1)} cellen buiten het plein. ${nG} aansluitingen tussen huizen. Plein ${plein.size} cellen met ${(() => { const t = toegangen(new Set()); return t >= 99 ? 'een volledig vrije rand' : t + ' toegang' + (t === 1 ? '' : 'en'); })()}. ${huizen.filter(h => h.upgrades?.includes('verdieping') || h.groei >= 3).length} huizen met twee lagen. ${terr.length} publieke terrassen${terr.length < P('terrassen') ? ' (niet meer plekken met genoeg uitzicht)' : ''}.`;
  if (huizen.length < nHuizen) melding(`Er passen maar ${huizen.length} woningen met deze regels in de uitsnede`);
  window.__dorp = { huizen, plein: [...plein], terr, boom };
}
/* het huishouden van een huis (zoals het spel: eco/gezinnen.js): het gezin, de generaties, het beroep, het karakter; met de jaren
   groeit het (kinderen, grootouders, een jong paar) en bouwt het aan: eerst noodzaak, dan beroep, dan wens; hoogstens één stap per jaar,
   af en toe twee */
const WERK = { boer: 'stal', herder: 'stal', pottenbakker: 'oven', bakker: 'oven', wever: 'weefkamer', smid: 'smidse', visser: 'netten', imker: 'bijenhoek', timmerman: 'atelier', mandenmaker: 'atelier', schrijver: 'schrijfkamer' };
function huishouden(h, k, R) {
  const jr = P('jaren') * (.25 + R() * .75), boer = R() < P('boeren'), amb = !boer && R() < P('ambacht') / Math.max(.05, 1 - P('boeren'));
  const beroep = boer ? (R() < .7 ? 'boer' : 'herder') : amb ? ['pottenbakker', 'wever', 'smid', 'bakker', 'visser', 'imker', 'timmerman', 'mandenmaker'][Math.floor(R() * 8)] : 'dagloner';
  const kind = jr < 2 && R() < .5 ? 0 : Math.min(6, Math.floor(R() * (1 + jr / 4))), oud = jr > 10 && R() < .4 ? (R() < .5 ? 1 : 2) : 0, volw = 2 + (jr > 14 && R() < .3 ? 1 : 0);
  h.huishouden = { naam: 'gezin ' + (k + 1), volw, kind, oud, beroep, karakter: { tuin: R(), netjes: R(), vee: boer ? .6 + R() * .4 : R() * .5 }, sinds: Math.round(jr) };
  const koppel = !kind && !oud && volw <= 2, nodig = koppel ? 1 : Math.min(4, 2 + (kind >= 2 ? 1 : 0) + (oud ? 1 : 0) + (volw >= 3 ? 1 : 0));
  let stappen = Math.floor(jr / 3) + (R() < .2 ? 1 : 0); const ab = []; let n = koppel ? 1 : 2;
  while (stappen-- > 0) { if (n < nodig) { if (n >= 3 && (h.lagenMax ?? 1) >= 2 && R() < .5) ab.push({ soort: 'verdieping', jaar: 0 }); n++; continue; }
    const w = WERK[beroep]; if (w && !ab.some(a => a.soort === w)) { ab.push({ soort: w, jaar: 0 }); continue; }
    if (h.huishouden.karakter.tuin > .45 && !ab.some(a => a.soort === 'pergola')) { ab.push({ soort: 'pergola', jaar: 0 }); continue; }
    if (h.huishouden.karakter.tuin > .7 && h.zone === 'rand' && !ab.some(a => a.soort === 'tuinmuur')) { ab.push({ soort: 'tuinmuur', jaar: 0 }); continue; } break; }
  h.kamers = n; h.aanbouw = ab; if (ab.some(a => a.soort === 'verdieping')) { h.upgrades = [...(h.upgrades || []), 'verdieping']; h.lagen = 2; } else if (h.upgrades) { h.upgrades = h.upgrades.filter(u => u !== 'verdieping'); h.lagen = 1; }
  h.groei = 0;
}
B.klaar.then(() => { groei(true); document.getElementById('load').hidden = true; });
document.getElementById('toggle').addEventListener('click', e => { paneel.hidden = !paneel.hidden; e.currentTarget.setAttribute('aria-expanded', String(!paneel.hidden)); });
let fps = 60, lt = performance.now(), n = 0;
(function lus() { requestAnimationFrame(lus); n++; const t = performance.now(); if (t - lt > 500) { fps = n * 1000 / (t - lt); n = 0; lt = t; if (!B.W || !window.__ready) return;
  const i = B.renderer.info.render; document.getElementById('hud').textContent = `${Math.round(fps)} beelden/s · ${(i.triangles / 1e6).toFixed(2)} M driehoeken · ${i.calls} tekenopdrachten`; } })();
window.__proefdorp = { B, SCH, groei };
