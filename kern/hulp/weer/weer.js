/* Weerpagina: hetzelfde kamp, dezelfde plek, acht weertypes. De besturing is die van het spel zelf (ronde/js/scherm.js).
   Ander weer in hetzelfde seizoen loopt geleidelijk over, zoals het in het spel zou gaan. Een ander seizoen wisselt planten en kleren in één keer; dat gebeurt achter het vorige beeld, dat langzaam oplost. */
const $ = i => document.getElementById(i), raf = () => new Promise(r => requestAnimationFrame(r)), VOLGORDE = ['lente', 'hitte', 'herfst', 'mist', 'bui', 'nabui', 'wind', 'sneeuw'];
const NAAM = { lente: 'Lente', hitte: 'Hitte', herfst: 'Herfst', mist: 'Mist', bui: 'Regen', nabui: 'Na de bui', wind: 'Wind', sneeuw: 'Sneeuw' }, MODI = { nu: 'Nu', proef: 'Proef', streef: 'Streefbeeld' };
const TEKST = {
  lente: 'Vochtige bruine aarde, fris licht, wolken met blauw ertussen. Er beweegt enkel wat gras.', hitte: 'Bijna witte lucht, korte donkere schaduwen, bleke stoffige grond en stro in plaats van gras. Windstil: enkel mensen en dieren bewegen.',
  herfst: 'Zacht laag licht, vochtige grond, bruinend gras en nevel in de verte.', mist: 'Voorgrond scherp en donker, alles erachter lost in lagen op. Grijs in plaats van goud.',
  bui: 'Grijs gelijkmatig licht, donkere natte grond, plassen. Enkel de regen beweegt.', nabui: 'De bui trekt weg: donkere lucht, laag licht op de hut, stille plassen.',
  wind: 'Helder en droog, scherpe schaduwen, vergelend gras dat in vlagen golft.', sneeuw: 'Sneeuw op takken en daken, donkere modder waar rond het vuur gelopen wordt.' };
let weer = VOLGORDE.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'lente', modus = 'proef', klaar = false, bezig = false, P, B, K, W, Z; const bron = window.claude?.hot; { const d = bron?.data; if (d && TEKST[d.weer] && MODI[d.modus]) ({ weer, modus } = d); bron?.snapshot?.(() => ({ weer, modus })); }
const knop = (id, L, kies) => { for (const [k, n] of L) { const b = document.createElement('button'); b.textContent = n; b.dataset.weer = k; b.addEventListener('click', () => kies(k)); $(id).append(b); } };
knop('wModus', Object.entries(MODI), k => zet(weer, k)); knop('wSoorten', VOLGORDE.map(k => [k, NAAM[k]]), k => zet(k, modus));
const IMG = $('doel').firstChild, toonDoel = w => { IMG.src = `./streefbeeld/${w}.jpg`; IMG.alt = `Streefbeeld: ${NAAM[w]}`; $('doel').hidden = false; $('doel').classList.remove('weg'); };
function knoppen() { for (const b of document.querySelectorAll('#wModus button')) b.setAttribute('aria-pressed', b.dataset.weer === modus); for (const b of document.querySelectorAll('#wSoorten button')) { const aan = b.dataset.weer === weer; b.setAttribute('aria-pressed', aan); if (aan) $('wSoorten').scrollTo({ left: b.offsetLeft - $('wSoorten').clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); }
  $('wUitleg').textContent = !klaar ? 'Het kamp laadt. Intussen zie je het streefbeeld.' : modus === 'nu' ? `Zo toont het spel ${NAAM[weer].toLowerCase()} vandaag.` : modus === 'streef' ? 'Stilstaand streefbeeld: een schermafdruk van het spel, bewerkt met Magnific.' : TEKST[weer]; }
/* het vaste standpunt van de streefbeelden */
const standpunt = zacht => { const v = P.R.vuur, y = 5.42, s = 2.1, d = { dx: v.x + Math.cos(y) * s, dz: v.z - Math.sin(y) * s, dafst: 12.5, dyaw: y + Math.PI * 2 * Math.round((K.yaw - y) / (Math.PI * 2)), dkantel: -.17 }; Object.assign(K, { volg: null }, d); if (!zacht) Object.assign(K, { x: d.dx, z: d.dz, afst: d.dafst, yaw: d.dyaw, kantel: d.dkantel }); };
const doek = () => K_.ren.domElement; let K_, oplos = 0, DUUR = 1.4;
function foto() { const c = $('vloei'), d = doek(); c.width = d.width; c.height = d.height; P.stap(.001); c.getContext('2d').drawImage(d, 0, 0); c.style.opacity = 1; }
async function zet(w, m) { if (!klaar || bezig) { if (!klaar) { weer = w; modus = m; toonDoel(w); knoppen(); } return; } const oudW = weer, oudM = modus; if (w === oudW && m === oudM) { if (m !== 'nu') standpunt(true); return; } weer = w; modus = m; knoppen(); try { history.replaceState(null, '', '#' + w); } catch { /* mag niet overal */ }
  if (m === 'streef') { standpunt(true); toonDoel(w); } else $('doel').classList.add('weg');
  const X = m === 'nu' ? Z(w) : W[w], oud = B.weertype; if (X.sz === oud.sz && !!X.nu === !!oud.nu) { B.weertype = X; return; }   // zelfde seizoen: loopt geleidelijk over
  if (w === oudW && m === 'streef' && oudM === 'proef') return;
  bezig = true; oplos = 0; foto(); await raf(); wissel(X); bezig = false; oplos = DUUR = oudW === w ? .7 : 1.4; }
function wissel(X) { const R = P.R; B.weertype = X; B.weerSprong = B.meteen = true; R.sz = R.nu = X.sz; R.t = X.t; Object.assign(B.vuil, { planten: 1, plannen: 1, grond: 1, gewas: 1 }); for (let i = 0; i < 4; i++) { R.t = X.t; P.stap(.5); } R.t = X.t; B.weerSprong = B.meteen = false; }

(async () => { knoppen(); toonDoel(weer); await raf(); await raf();
  await import('./js/spel.js'); while (!window.PROEF) await new Promise(r => setTimeout(r, 30));
  P = window.PROEF; B = P.beeld; K = B.K; K_ = window.K; ({ WEER: W, zoalsNu: Z } = B.weertypes); const st = await (await fetch('./staten.json')).json(); P.geluid.start = () => {};
  P.begin({ R: st.kamp, S: { film: [] }, T: { versie: 3, id: 'weer', stappen: [], notities: [] } }); P.R.plannen = P.R.plannen.filter(p => p.klaar != null); B.meteen = true; B.weertype = modus === 'nu' ? Z(weer) : W[weer]; standpunt(); P.stap(.02); wissel(B.weertype); standpunt(); P.stap(.03);
  while (!B.allesKlaar && performance.now() < 90000) { P.R.t = B.weertype.t; P.stap(.016); await raf(); }
  klaar = true; knoppen(); if (modus !== 'streef') $('doel').classList.add('weg'); let v = performance.now(); window.__weerKlaar = true; window.__zet = zet;
  const lus = t => { requestAnimationFrame(lus); if (document.hidden) { v = t; return; } const dt = Math.min(.05, Math.max(.001, (t - v) / 1000)); v = t; P.R.t = B.weertype.t; P.stap(dt); if (oplos > 0) { oplos = Math.max(0, oplos - dt); const q = oplos / DUUR; $('vloei').style.opacity = q * q * (3 - 2 * q); } }; if (!window.__stil) requestAnimationFrame(lus); })().catch(e => { $('wUitleg').textContent = 'Het kamp kon niet laden. Je ziet enkel de streefbeelden.'; console.error(e); });
