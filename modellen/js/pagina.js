/* De pagina rond het toneel: lijst, bouwstadia, het oordeel van de kijker en het bewaren ervan. */
import { LEEFTIJD, T, zet, stadium, maten, zetVak, loop, MENS, O } from './toneel.js';
import { LIJST, BRON, GESCHRAPT, OPGENOMEN } from './lijst.js';
import { VOORSTEL } from './voorstel.js';
import { NIEUW, VER, zetVer } from '../../kern/js/jaar1/model/index.js';
import { K as KERN } from '../../kern/js/kern.js';
const $ = id => document.getElementById(id), el = (n, t, k) => { const e = document.createElement(n); if (t != null) e.textContent = t; if (k) e.className = k; return e; };
const ALLES = LIJST.flatMap(g => g.L.map(x => ({ ...x, id: x.m.id, groep: g.groep }))), NAAM = { goed: 'Goedkeuren', bij: 'Bijsturen', nieuw: 'Opnieuw', voorstel: 'Voorstel nemen' }, ADVIES = { goed: 'goed', bij: 'bijsturen', nieuw: 'opnieuw' };
const lees = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, schrijf = (k, w) => { try { localStorage.setItem(k, JSON.stringify(w)); } catch { /* geen opslag in deze browser */ } };
const OORD = lees('modellen-oordeel', {}), stand = { i: 0, versie: 0, schuin: false, ...lees('modellen-stand', {}) };  stand.i = Math.max(0, ALLES.findIndex(x => x.id === stand.id)); if (ALLES[stand.i].nieuw) stand.versie = 1; else if (stand.versie > (VOORSTEL[ALLES[stand.i].id]?.length ?? 0)) stand.versie = 0;
const nu = () => ALLES[stand.i], sl = x => x.nieuw ? x.id + '-' + (x.ronde ?? 2) : x.id;   // een nieuwe versie krijgt een eigen oordeel; het oordeel over de vorige blijft bewaard

/* waar een model staat: geschrapt, goedgekeurd, vernieuwd (nog te beoordelen), bijsturen of nog te maken */
/* het oordeel over de laatste versie die vóór deze bekeken is */
const vorig = x => { if (x.nieuw) for (let r = (x.ronde ?? 2) - 1; r > 0; r--) { const o = OORD[r > 1 || x.eerste ? x.id + '-' + r : x.id]; if (o && (o.keuze || o.nota)) return o; } return null; };
const GEDAAN = { goed: 'goedgekeurd', bij: 'bijsturen', nieuw: 'opnieuw', voorstel: 'voorstel nemen' };
const staat = x => { const k = OORD[sl(x)]?.keuze; return OPGENOMEN[x.id] ? [OPGENOMEN[x.id], 'weg'] : GESCHRAPT.has(x.id) ? ['geschrapt', 'weg'] : k === 'goed' && x.nieuw ? ['goedgekeurd', 'goed'] : x.nieuw ? k ? ['jij: ' + GEDAAN[k], k] : [vorig(x)?.keuze === 'goed' ? 'gewijzigd sinds je goedkeuring' : vorig(x) ? 'aangepast na je opmerking' : x.eerste ? 'nieuw, te bekijken' : 'vernieuwd, te bekijken', 'vers'] : ['nog te doen', 'leeg']; };

/* ---- filter: het geldt voor de lijst en voor de pijltjes. Een nieuwe versie heeft nog geen oordeel en staat dus vanzelf weer bij Nog te bekijken ---- */
const FILTER = { open: ['Nog te bekijken', x => staat(x)[1] === 'vers'], goed: ['Goedgekeurd', x => staat(x)[1] === 'goed'], nota: ['Met opmerking', x => { const o = OORD[sl(x)]; return staat(x)[1] !== 'weg' && !!o && (!!o.nota?.trim() || !!o.keuze && o.keuze !== 'goed'); }], alles: ['Alles', () => true] };
if (!FILTER[stand.filter]) stand.filter = 'alles'; const past = x => FILTER[stand.filter][1](x), bewaarStand = () => schrijf('modellen-stand', { set: 6, id: nu().id, versie: stand.versie, schuin: stand.schuin, filter: stand.filter });

/* ---- bewaren: meteen in de browser, daarna in de databank van deze pagina; de nieuwste versie van een oordeel telt ---- */
let db = null, dbUit = false; const bezig = new Set(), vuil = new Set(Object.keys(OORD).filter(k => OORD[k].open)), meld = t => { $('bewaard').textContent = t; };
const STAAT = () => { const id = sl(nu()); if (!OORD[id]) return ''; if (!vuil.has(id) && !bezig.has(id)) return 'Bewaard'; return dbUit ? 'Alleen in deze browser bewaard. Claude kan het zo nog niet lezen.' : 'Bewaren…'; };
async function stuur(id) {
  if (!db || bezig.has(id) || !vuil.has(id)) return; bezig.add(id); vuil.delete(id); const { keuze = null, nota = '', bij } = OORD[id];
  try { await db.doc('oordeel/' + id).set({ keuze, nota, bij, naam: ALLES.find(x => sl(x) === id)?.naam ?? id }); if (!vuil.has(id)) { delete OORD[id].open; schrijf('modellen-oordeel', OORD); } }
  catch (e) { vuil.add(id); if (e?.code !== 'unavailable') { dbUit = true; bezig.delete(id); meld(STAAT()); return; } setTimeout(() => stuur(id), 3000 + Math.random() * 2000); bezig.delete(id); return; }
  bezig.delete(id); meld(STAAT()); if (vuil.has(id)) stuur(id);
}
let wacht = 0; function wijzig(o, vlug) { const id = sl(nu()); OORD[id] = { ...OORD[id], ...o, bij: Date.now(), open: 1 }; vuil.add(id); schrijf('modellen-oordeel', OORD); meld(STAAT()); clearTimeout(wacht); wacht = setTimeout(() => vuil.forEach(stuur), vlug ? 0 : 900); telling(); }
(async () => {
  const klok = setTimeout(() => { if (!db) { dbUit = true; meld(STAAT()); } }, 12000); try { db = await window.claude?.use?.('db') ?? null; } catch { db = null; } clearTimeout(klok); dbUit = !db; meld(STAAT()); if (!db) return;
  db.collection('oordeel').onSnapshot(s => { let hier = false; for (const d of s.docs) { const w = d.data(), o = OORD[d.id]; if (o && (o.bij ?? 0) >= (w.bij ?? 0)) continue; OORD[d.id] = { keuze: w.keuze, nota: w.nota, bij: w.bij }; vuil.delete(d.id); hier ||= d.id === sl(nu()) || d.id === nu().id; } schrijf('modellen-oordeel', OORD); telling(); if (hier && klaar) oordeel(); if (!$('alles').hidden) lijst(); }, () => { dbUit = true; meld(STAAT()); });
  vuil.forEach(stuur);
})();

/* ---- het blad naast het model ---- */
let klaar = false, speelt = 0;
/* regen en sneeuw om te proberen, bij alles wat buiten onder een dak of zeil staat; velden horen bij hun eigen seizoen */
const WEER = { regen: { sz: 3, t: .65 }, sneeuw: { sz: 4, t: .12 } }, zonderWeer = x => ['moes', 'akker', 'oogst', 'kringen', 'vlieger'].includes(x.id); let weer = null;
/* ouderdom: één vorm in drie standen, en voor de hut ook afgebroken. Een ander model begint weer nieuw */
const OUD = ['nieuw', '1 winter', '2e jaar', 'afgebroken']; let oud = 0, oudVoor = null;
function telling() { const L = ALLES.filter(past), i = L.indexOf(nu()), f = stand.filter === 'alles' ? '' : ' ' + FILTER[stand.filter][0].toLowerCase(); $('telling').textContent = i < 0 ? `${L.length}${f}` : `${i + 1} van ${L.length}${f}`; $('terug').disabled = $('verder').disabled = !L.some(x => x !== nu()); }
function oordeel() {
  const x = nu(), id = sl(x), o = OORD[id] ?? {}, K = $('keuze'); K.replaceChildren(...Object.keys(NAAM).filter(k => k !== 'voorstel' || VOORSTEL[x.id]).map(k => { const b = el('button', k === 'goed' && o.keuze === k ? 'Goedgekeurd' : NAAM[k], k + (k === 'voorstel' ? ' vol' : '')); b.setAttribute('aria-pressed', o.keuze === k); b.onclick = () => { wijzig({ keuze: OORD[id]?.keuze === k ? null : k }, true); { const [st, sk] = staat(x); $('staat').textContent = st[0].toUpperCase() + st.slice(1); $('staat').className = sk; } for (const c of K.children) c.setAttribute('aria-pressed', c === b && OORD[id].keuze === k); K.querySelector('.goed').textContent = OORD[id].keuze === 'goed' ? 'Goedgekeurd' : NAAM.goed; }; return b; }));
  if (document.activeElement !== $('nota')) $('nota').value = o.nota ?? ''; const w = vorig(x), v = w?.nota; $('vorige').textContent = (w?.keuze === 'goed' && !o.keuze ? 'Je keurde de vorige versie goed. Het model is daarna gewijzigd. ' : '') + (v ? `Jouw opmerking bij de vorige versie: ${v}` : ''); meld(STAAT());
}
function fiche() {
  const x = nu(); $('naam').textContent = x.naam; $('adviesK').textContent = x.eerste ? 'Wat je ziet' : x.nieuw ? 'Wat er veranderd is' : 'Mijn advies: '; $('advies').textContent = ADVIES[x.advies] ?? ''; $('advies').className = x.advies ?? ''; $('kort').textContent = x.kort; const [st, sk] = staat(x); $('staat').textContent = st[0].toUpperCase() + st.slice(1); $('staat').className = sk; $('gemeld').textContent = ''; $('open').textContent = x.open ?? '';
  $('punten').replaceChildren(...x.punten.flatMap(([a, b]) => [el('dt', a), el('dd', b)]));
  $('bronnen').replaceChildren(...(x.bron ? [el('b', 'Geraadpleegd'), ...x.bron.map(k => { const a = el('a', BRON[k][0]); a.href = BRON[k][1]; a.target = '_blank'; a.rel = 'noopener'; return a; })] : [el('span', 'Oordeel op zicht en uit algemene bouwkennis, zonder bron.')])); $('bronnen').style.color = x.bron ? '' : 'var(--zacht)';
  const V = x.eerste ? null : x.nieuw ? [1] : VOORSTEL[x.id]; $('versie').replaceChildren(...(x.nieuw && !x.eerste ? ['Vorige versie', 'Nieuwe versie'] : V ? ['Nu in het spel', ...V.map(q => q.naam)] : []).map((n, i) => { const b = el('button', n); b.setAttribute('aria-pressed', i === stand.versie); b.onclick = () => { stand.versie = i; toon(true); }; return b; })); $('boven').hidden = !V;
  $('helling').hidden = !x.m.soort || ['kring', 'rookrek', 'klieven'].includes(x.id); $('fiche').scrollTop = 0; oordeel(); telling();
}
const cm = v => v.toFixed(v < 1 ? 2 : 1).replace('.', ',');
function maatTekst() { const x = nu(), m = x.nieuw && stand.versie ? null : maten(), mens = `De mens ernaast is ${cm(MENS)} m.`; $('maten').textContent = m ? (m[1] == null ? `${cm(m[0])} m lang, ${cm(m[2])} m hoog. ` : `${cm(m[0])} × ${cm(m[1])} m, ${cm(m[2])} m hoog. `) + mens : (x.nieuw && stand.versie ? x.maat ?? '' : '') + mens; }
function toon(houd) {
  stop(); const x = nu(); fiche(); NIEUW.aan = !(x.nieuw && !stand.versie); bewaarStand(); if (oudVoor !== x.id) { oud = 0; oudVoor = x.id; } { const n = x.m.leeftijd ?? 0; $('oud').hidden = !n || !NIEUW.aan; $('oud').textContent = 'Ouderdom: ' + OUD[oud]; $('oud').setAttribute('aria-pressed', oud > 0); LEEFTIJD.oud = n ? Math.min(oud, 2) : null; LEEFTIJD.gesloopt = n > 0 && oud === 3; } const schuin = stand.schuin && !$('helling').hidden; $('helling').setAttribute('aria-pressed', stand.schuin);
  zet(x.m, { schuin, voorstel: x.nieuw ? 0 : stand.versie, houd, weer: zonderWeer(x) ? null : WEER[weer] }); for (const k in WEER) { $(k).hidden = zonderWeer(x); $(k).setAttribute('aria-pressed', weer === k); } const st = Math.round(T.N * (x.m.deel ?? 1)); stadium(st); $('bouw').hidden = T.N < 2 || LEEFTIJD.gesloopt; $('stap').max = Math.max(2, T.N); $('stap').value = st; stapT(); maatTekst();
}
const stapT = () => { $('bouwT').textContent = T.n >= T.N ? 'Bouwstadium: af' : `Bouwstadium: ${T.n} van ${T.N} stukken`; };
function naar(i) { stand.i = (i + ALLES.length) % ALLES.length; stand.versie = nu().nieuw ? 1 : 0; dicht(); if (document.activeElement === $('nota')) $('nota').blur(); toon(false); }
function stop() { cancelAnimationFrame(speelt); speelt = 0; }
$('speel').onclick = () => { stop(); const t0 = performance.now(), duur = Math.min(9000, 2500 + T.N * 60); const f = t => { const q = Math.min(1, (t - t0) / duur), n = Math.max(1, Math.round(q * T.N)); if (n !== T.n) { stadium(n); $('stap').value = n; stapT(); } speelt = q < 1 ? requestAnimationFrame(f) : 0; }; speelt = requestAnimationFrame(f); };
$('stap').oninput = e => { stop(); stadium(+e.target.value); stapT(); };
$('helling').onclick = () => { stand.schuin = !stand.schuin; toon(true); };
$('oud').onclick = () => { oud = (oud + 1) % ((nu().m.leeftijd ?? 2) + 1); toon(true); };
for (const k in WEER) $(k).onclick = () => { weer = weer === k ? null : k; toon(true); };
const stapje = d => { for (let k = 1; k < ALLES.length; k++) { const i = (stand.i + d * k + ALLES.length * k) % ALLES.length; if (past(ALLES[i])) return naar(i); } };
$('terug').onclick = () => stapje(-1); $('verder').onclick = () => stapje(1);
$('nota').oninput = e => wijzig({ nota: e.target.value }); $('nota').onblur = () => vuil.forEach(stuur);
addEventListener('pagehide', () => vuil.forEach(stuur));
addEventListener('keydown', e => { if (/TEXTAREA|INPUT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'ArrowRight') stapje(1); else if (e.key === 'ArrowLeft') stapje(-1); else if (e.key === 'Escape') dicht(); });

/* ---- tot welke afstand het volle model te zien is: om te vergelijken ---- */
{ const S = $('ver'), eigen = VER[KERN.kwal] ?? 25; for (const m of [...new Set([15, 25, 40, 60, eigen])].sort((a, c) => a - c)) { const o = el('option', `${m} m${m === eigen ? ' (zo in het spel op dit toestel)' : ''}`); o.value = m; o.selected = m === 60; S.append(o); } zetVer(60); /* op deze pagina altijd het volle model, tot je zelf iets anders kiest */ S.onchange = () => zetVer(+S.value); setInterval(() => { $('verT').textContent = `Je staat op ${Math.round(O.r)} m.`; }, 400); }

/* ---- de lijst ---- */
function lijst() {
  const A = $('alles'), y = A.scrollTop, F = el('div', null, 'filter'); F.setAttribute('role', 'group'); F.setAttribute('aria-label', 'Welke modellen');
  for (const k in FILTER) { const b = el('button'); b.append(el('span', FILTER[k][0]), el('b', ALLES.filter(FILTER[k][1]).length)); b.setAttribute('aria-pressed', stand.filter === k); b.onclick = () => { stand.filter = k; bewaarStand(); telling(); lijst(); A.scrollTop = 0; A.querySelector('.filter [aria-pressed=true]')?.focus({ preventScroll: true }); }; F.append(b); }
  const LEEG = { open: 'Je hebt alles bekeken.', goed: 'Je hebt nog niets goedgekeurd.', nota: 'Er zijn geen modellen met een opmerking.' };
  A.replaceChildren(F, ...(ALLES.some(past) ? [] : [el('p', LEEG[stand.filter])]), ...LIJST.flatMap(g => { const L = g.L.filter(x => past(ALLES.find(q => q.id === x.m.id))); return L.length ? [el('h2', g.groep), ...L.map(x => { const i = ALLES.findIndex(q => q.id === x.m.id), b = el('button', null, 'rij'); b.append(el('span', x.naam), el('small', ...staat(ALLES[i]))); if (i === stand.i) b.setAttribute('aria-current', 'true'); b.onclick = () => { naar(i); $('naam').focus({ preventScroll: true }); }; return b; })] : []; }), el('p', 'Met dank aan: gang van de mensen uit de CMU Graphics Lab Motion Capture Database (NSF EIA-0196217), lichamen uit MakeHuman.', 'dank')); A.scrollTop = y;
}
function dicht() { $('alles').hidden = true; $('fiche').hidden = false; $('paneel').classList.remove('groot'); $('lijst').setAttribute('aria-expanded', 'false'); $('lijst').textContent = 'Lijst en filter'; }
$('lijst').onclick = () => { if (!$('alles').hidden) return dicht(); $('fiche').hidden = true; $('alles').hidden = false; $('paneel').classList.add('groot'); $('lijst').setAttribute('aria-expanded', 'true'); $('lijst').textContent = 'Terug'; lijst(); $('alles').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }); };

/* ---- plaats voor het model naast of boven het paneel ---- */
function vak() { const p = $('paneel').getBoundingClientRect(), staand = matchMedia('(max-width:760px) and (orientation:portrait)').matches; zetVak(staand ? { l: 0, r: 0, t: $('boven').hidden ? 8 : 62, b: innerHeight * .46 + 66 } : { l: 0, r: p.width, t: 40, b: 60 }); }
addEventListener('resize', vak);
$('lijst').textContent = 'Lijst en filter'; $('paneel').hidden = $('onder').hidden = false; fiche(); vak(); toon(false); klaar = true; loop(true);
requestAnimationFrame(() => requestAnimationFrame(() => $('laden').classList.add('weg')));
