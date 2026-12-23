/* De pagina rond het toneel: lijst, bouwstadia, het oordeel van de kijker en het bewaren ervan. */
import { T, zet, stadium, maten, zetVak, loop, MENS } from './toneel.js';
import { LIJST, BRON } from './lijst.js';
import { VOORSTEL } from './voorstel.js';
const $ = id => document.getElementById(id), el = (n, t, k) => { const e = document.createElement(n); if (t != null) e.textContent = t; if (k) e.className = k; return e; };
const ALLES = LIJST.flatMap(g => g.L.map(x => ({ ...x, id: x.m.id, groep: g.groep }))), NAAM = { goed: 'Goed', bij: 'Bijsturen', nieuw: 'Opnieuw', voorstel: 'Voorstel nemen' }, ADVIES = { goed: 'goed', bij: 'bijsturen', nieuw: 'opnieuw' };
const lees = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, schrijf = (k, w) => { try { localStorage.setItem(k, JSON.stringify(w)); } catch { /* geen opslag in deze browser */ } };
const OORD = lees('modellen-oordeel', {}), stand = { i: 0, versie: 0, schuin: false, ...lees('modellen-stand', {}) }; stand.i = Math.max(0, ALLES.findIndex(x => x.id === stand.id)); if (stand.versie > (VOORSTEL[ALLES[stand.i].id]?.length ?? 0)) stand.versie = 0;
const nu = () => ALLES[stand.i];

/* ---- bewaren: meteen in de browser, daarna in de databank van deze pagina; de nieuwste versie van een oordeel telt ---- */
let db = null, dbUit = false; const bezig = new Set(), vuil = new Set(Object.keys(OORD).filter(k => OORD[k].open)), meld = t => { $('bewaard').textContent = t; };
const STAAT = () => { const id = nu().id; if (!OORD[id]) return ''; if (!vuil.has(id) && !bezig.has(id)) return 'Bewaard'; return dbUit ? 'Alleen in deze browser bewaard. Claude kan het zo nog niet lezen.' : 'Bewaren…'; };
async function stuur(id) {
  if (!db || bezig.has(id) || !vuil.has(id)) return; bezig.add(id); vuil.delete(id); const { keuze = null, nota = '', bij } = OORD[id];
  try { await db.doc('oordeel/' + id).set({ keuze, nota, bij, naam: ALLES.find(x => x.id === id)?.naam ?? id }); if (!vuil.has(id)) { delete OORD[id].open; schrijf('modellen-oordeel', OORD); } }
  catch (e) { vuil.add(id); if (e?.code !== 'unavailable') { dbUit = true; bezig.delete(id); meld(STAAT()); return; } setTimeout(() => stuur(id), 3000 + Math.random() * 2000); bezig.delete(id); return; }
  bezig.delete(id); meld(STAAT()); if (vuil.has(id)) stuur(id);
}
let wacht = 0; function wijzig(o, vlug) { const id = nu().id; OORD[id] = { ...OORD[id], ...o, bij: Date.now(), open: 1 }; vuil.add(id); schrijf('modellen-oordeel', OORD); meld(STAAT()); clearTimeout(wacht); wacht = setTimeout(() => vuil.forEach(stuur), vlug ? 0 : 900); telling(); }
(async () => {
  const klok = setTimeout(() => { if (!db) { dbUit = true; meld(STAAT()); } }, 12000); try { db = await window.claude?.use?.('db') ?? null; } catch { db = null; } clearTimeout(klok); dbUit = !db; meld(STAAT()); if (!db) return;
  db.collection('oordeel').onSnapshot(s => { let hier = false; for (const d of s.docs) { const w = d.data(), o = OORD[d.id]; if (o && (o.bij ?? 0) >= (w.bij ?? 0)) continue; OORD[d.id] = { keuze: w.keuze, nota: w.nota, bij: w.bij }; vuil.delete(d.id); hier ||= d.id === nu().id; } schrijf('modellen-oordeel', OORD); telling(); if (hier && klaar) oordeel(); if (!$('alles').hidden) lijst(); }, () => { dbUit = true; meld(STAAT()); });
  vuil.forEach(stuur);
})();

/* ---- het blad naast het model ---- */
let klaar = false, speelt = 0;
function telling() { $('telling').textContent = `${stand.i + 1} van ${ALLES.length}, ${ALLES.filter(x => OORD[x.id]?.keuze).length} beoordeeld`; }
function oordeel() {
  const x = nu(), o = OORD[x.id] ?? {}, K = $('keuze'); K.replaceChildren(...Object.keys(NAAM).filter(k => k !== 'voorstel' || VOORSTEL[x.id]).map(k => { const b = el('button', NAAM[k], k + (k === 'voorstel' ? ' vol' : '')); b.setAttribute('aria-pressed', o.keuze === k); b.onclick = () => { wijzig({ keuze: OORD[x.id]?.keuze === k ? null : k }, true); for (const c of K.children) c.setAttribute('aria-pressed', c === b && OORD[x.id].keuze === k); }; return b; }));
  if (document.activeElement !== $('nota')) $('nota').value = o.nota ?? ''; meld(STAAT());
}
function fiche() {
  const x = nu(); $('naam').textContent = x.naam; $('advies').textContent = ADVIES[x.advies]; $('advies').className = x.advies; $('kort').textContent = x.kort; $('gemeld').textContent = x.gemeld ?? ''; $('open').textContent = x.open ?? '';
  $('punten').replaceChildren(...x.punten.flatMap(([a, b]) => [el('dt', a), el('dd', b)]));
  $('bronnen').replaceChildren(...(x.bron ? [el('b', 'Geraadpleegd'), ...x.bron.map(k => { const a = el('a', BRON[k][0]); a.href = BRON[k][1]; a.target = '_blank'; a.rel = 'noopener'; return a; })] : [el('span', 'Oordeel op zicht en uit algemene bouwkennis, zonder bron.')])); $('bronnen').style.color = x.bron ? '' : 'var(--zacht)';
  const V = VOORSTEL[x.id]; $('versie').replaceChildren(...(V ? ['Nu in het spel', ...V.map(q => q.naam)] : []).map((n, i) => { const b = el('button', n); b.setAttribute('aria-pressed', i === stand.versie); b.onclick = () => { stand.versie = i; toon(true); }; return b; })); $('boven').hidden = !V;
  $('helling').hidden = !x.m.soort || ['kring', 'rookrek', 'klieven'].includes(x.id); $('fiche').scrollTop = 0; oordeel(); telling();
}
const cm = v => v.toFixed(v < 1 ? 2 : 1).replace('.', ',');
function maatTekst() { const m = maten(), mens = `De mens ernaast is ${cm(MENS)} m.`; $('maten').textContent = m ? (m[1] == null ? `${cm(m[0])} m lang, ${cm(m[2])} m hoog. ` : `${cm(m[0])} × ${cm(m[1])} m, ${cm(m[2])} m hoog. `) + mens : mens; }
function toon(houd) {
  stop(); const x = nu(); fiche(); schrijf('modellen-stand', { id: x.id, versie: stand.versie, schuin: stand.schuin }); const schuin = stand.schuin && !$('helling').hidden; $('helling').setAttribute('aria-pressed', stand.schuin);
  zet(x.m, { schuin, voorstel: stand.versie, houd }); stadium(T.N); $('bouw').hidden = T.N < 2; $('stap').max = Math.max(2, T.N); $('stap').value = T.N; stapT(); maatTekst();
}
const stapT = () => { $('bouwT').textContent = T.n >= T.N ? 'Bouwstadium: af' : `Bouwstadium: ${T.n} van ${T.N} stukken`; };
function naar(i) { stand.i = (i + ALLES.length) % ALLES.length; stand.versie = 0; dicht(); if (document.activeElement === $('nota')) $('nota').blur(); toon(false); }
function stop() { cancelAnimationFrame(speelt); speelt = 0; }
$('speel').onclick = () => { stop(); const t0 = performance.now(), duur = Math.min(9000, 2500 + T.N * 60); const f = t => { const q = Math.min(1, (t - t0) / duur), n = Math.max(1, Math.round(q * T.N)); if (n !== T.n) { stadium(n); $('stap').value = n; stapT(); } speelt = q < 1 ? requestAnimationFrame(f) : 0; }; speelt = requestAnimationFrame(f); };
$('stap').oninput = e => { stop(); stadium(+e.target.value); stapT(); };
$('helling').onclick = () => { stand.schuin = !stand.schuin; toon(true); };
$('terug').onclick = () => naar(stand.i - 1); $('verder').onclick = () => naar(stand.i + 1);
$('nota').oninput = e => wijzig({ nota: e.target.value }); $('nota').onblur = () => vuil.forEach(stuur);
addEventListener('pagehide', () => vuil.forEach(stuur));
addEventListener('keydown', e => { if (/TEXTAREA|INPUT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'ArrowRight') naar(stand.i + 1); else if (e.key === 'ArrowLeft') naar(stand.i - 1); else if (e.key === 'Escape') dicht(); });

/* ---- de lijst ---- */
function lijst() {
  const A = $('alles'), y = A.scrollTop; A.replaceChildren(el('p', 'Rechts staat jouw oordeel, of mijn advies zolang je niets koos. Mensen, dieren, planten en boten staan er niet bij.'), ...LIJST.flatMap(g => [el('h2', g.groep), ...g.L.map(x => { const i = ALLES.findIndex(q => q.id === x.m.id), k = OORD[x.m.id]?.keuze, b = el('button'); b.append(el('span', x.naam), k ? el('small', NAAM[k], k) : el('small', 'advies: ' + ADVIES[x.advies], 'leeg')); if (i === stand.i) b.setAttribute('aria-current', 'true'); b.onclick = () => { naar(i); $('naam').focus({ preventScroll: true }); }; return b; })]), el('p', 'Met dank aan: gang van de mensen uit de CMU Graphics Lab Motion Capture Database (NSF EIA-0196217), lichamen uit MakeHuman.', 'dank')); A.scrollTop = y;
}
function dicht() { $('alles').hidden = true; $('fiche').hidden = false; $('paneel').classList.remove('groot'); $('lijst').setAttribute('aria-expanded', 'false'); $('lijst').textContent = 'Lijst'; }
$('lijst').onclick = () => { if (!$('alles').hidden) return dicht(); $('fiche').hidden = true; $('alles').hidden = false; $('paneel').classList.add('groot'); $('lijst').setAttribute('aria-expanded', 'true'); $('lijst').textContent = 'Terug'; lijst(); $('alles').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }); };

/* ---- plaats voor het model naast of boven het paneel ---- */
function vak() { const p = $('paneel').getBoundingClientRect(), staand = matchMedia('(max-width:760px) and (orientation:portrait)').matches; zetVak(staand ? { l: 0, r: 0, t: $('boven').hidden ? 8 : 62, b: innerHeight * .46 + 66 } : { l: 0, r: p.width, t: 40, b: 60 }); }
addEventListener('resize', vak);
$('paneel').hidden = $('onder').hidden = false; fiche(); vak(); toon(false); klaar = true; loop(true);
requestAnimationFrame(() => requestAnimationFrame(() => $('laden').classList.add('weg')));
