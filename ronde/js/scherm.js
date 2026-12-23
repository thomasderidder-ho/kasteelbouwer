// Scherm en gebaren van de spelronde. Verbindt ronde.js (regels) met beeld.js (maquette).
import * as Q from './ronde.js';
import { maakBeeld } from './beeld.js';
import { maakGeluid } from './geluid.js';
import { SOORTEN, plekFout, isLijn, erin, midden, langs, lokaal } from './plannen.js';
import { hoogte, helling, DORP, klem } from './land.js';
import { VONDSTEN, vondst } from './vondsten.js';

const $ = id => document.getElementById(id), url = new URLSearchParams(location.search), SLEUTEL = 'spelronde-grijs-1';
const TEMPI = [.5, .7, 1, 1.4, 2, 3, 4], doek = $('doek'), gsm = matchMedia('(pointer:coarse)').matches;
const lees = () => { try { return JSON.parse(localStorage.getItem(SLEUTEL)); } catch { return null; } }, schrijf = v => { try { localStorage.setItem(SLEUTEL, JSON.stringify(v)); } catch { /* geen opslag: het spel loopt gewoon door */ } };
let R, beeld, S = { schetsen: {}, film: [], log: [], tempo: 2, uitgelegd: false, bezocht: [] };
const geluid = maakGeluid();

// ---- bewaren ----
let bewaardR = null;
const bewaar = () => { if (R.fase === 'plannen') bewaardR = Q.inpakken(R); if (bewaardR && !url.has('test')) schrijf({ R: bewaardR, S }); };

// ---- gebaren op de maquette ----
let soort = null, ghost = null, gebaar = null; const vingers = new Map();
const px = e => { const r = doek.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function losVolgen() { if (beeld.K.volg) { beeld.K.volg = null; $('volg').hidden = false; clearTimeout(losVolgen.t); losVolgen.t = setTimeout(() => $('volg').hidden = true, 15000); } }
function schuif(dx, dy) { const K = beeld.K; losVolgen(); K.traag = false; K.dhoog = 0; const m = K.afst / doek.clientHeight * 1.05, s = Math.sin(K.yaw), c = Math.cos(K.yaw), u = -dx * m, v = -dy * m * 1.5; K.dx += u * c + v * s; K.dz += -u * s + v * c; }
const zoom = f => { beeld.K.dafst *= f; beeld.K.traag = false; log('zoom'); };
doek.addEventListener('pointerdown', e => {
  geluid.start(); doek.setPointerCapture(e.pointerId); const [x, y] = px(e); vingers.set(e.pointerId, [x, y]);
  if (vingers.size === 1) { gebaar = { x, y, ver: 0, t: performance.now(), knop: e.button, wat: soort && R.fase === 'plannen' && e.button === 0 ? 'teken' : e.button === 2 || e.shiftKey ? 'draai' : 'schuif' }; if (gebaar.wat === 'teken') { const p = beeld.raak(x, y); if (p) startGhost(p); } }
  else if (vingers.size === 2) { if (gebaar?.wat === 'teken' && gebaar.ver < 30) stopGhost(); gebaar = { wat: 'twee', ver: 99, ...twee() }; }
});
const twee = () => { const [a, b] = [...vingers.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), h: Math.atan2(b[1] - a[1], b[0] - a[0]), mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; };
doek.addEventListener('pointermove', e => {
  if (!vingers.has(e.pointerId) || !gebaar) return; const [x, y] = px(e), [ox, oy] = vingers.get(e.pointerId); vingers.set(e.pointerId, [x, y]); const dx = x - ox, dy = y - oy; gebaar.ver += Math.hypot(dx, dy);
  if (gebaar.wat === 'twee' && vingers.size === 2) { const n = twee(), K = beeld.K; zoom(gebaar.d / Math.max(20, n.d)); let dh = n.h - gebaar.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); K.dyaw += dh; const my = n.my - gebaar.my; if (Math.abs(n.d - gebaar.d) < 6 && Math.abs(dh) < .03) K.dkantel += my * .005; schuif(n.mx - gebaar.mx, 0); Object.assign(gebaar, n); }
  else if (gebaar.wat === 'draai') { beeld.K.dyaw -= dx * .006; beeld.K.dkantel += dy * .004; }
  else if (gebaar.wat === 'teken') { const p = beeld.raak(x, y); if (p) sleepGhost(p, gebaar.ver > 10); }
  else if (gebaar.ver > 7) schuif(dx, dy);
});
const los = e => {
  if (!vingers.has(e.pointerId)) return; const [x, y] = px(e); vingers.delete(e.pointerId); const g = gebaar; if (vingers.size) { gebaar = { wat: 'niets', ver: 99 }; return; } gebaar = null; if (!g || e.type === 'pointercancel') return;
  if (g.wat === 'teken') eindGhost(); else if (g.ver < 9 && g.knop === 0 && performance.now() - g.t < 500) tik(x, y);
};
doek.addEventListener('pointerup', los); doek.addEventListener('pointercancel', los); doek.addEventListener('contextmenu', e => e.preventDefault());
doek.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) zoom(Math.exp(klem(e.deltaY, -120, 120) * (e.ctrlKey ? .008 : .0016))); else beeld.K.dyaw += e.deltaX * .003; }, { passive: false });
const toets = new Set(); addEventListener('keydown', e => { if (e.target.tagName === 'TEXTAREA' || e.target.type === 'range') return; toets.add(e.key.toLowerCase()); if (e.key === 'Escape') { if (!$('blad').hidden && blad.sluit) blad.sluit(); else if (!$('schets').hidden) sluitSchets(); else kies(null); } }); addEventListener('keyup', e => toets.delete(e.key.toLowerCase())); addEventListener('blur', () => toets.clear());
function toetsen(dt) { const h = k => k.some(q => toets.has(q)) ? 1 : 0, v = 620 * dt, dx = h(['a', 'q', 'arrowleft']) - h(['d', 'arrowright']), dy = h(['w', 'z', 'arrowup']) - h(['s', 'arrowdown']); if (dx || dy) schuif(dx * v, dy * v); }

// ---- tikken: kijken van dichtbij ----
function tik(x, y) {
  log('tik'); let best = null;
  for (const [id, v] of R.actief) { const s = beeld.scherm(v.x, v.y + .6, v.z); if (!s.voor) continue; const o = v.h > 3 ? beeld.scherm(v.x, v.y - v.h + 1, v.z) : s, d = Math.min(Math.hypot(s.x - x, s.y - y), Math.hypot(o.x - x, o.y - y)), m = klem(1100 / s.d, 30, 90); if (d < m && (!best || d < best.d)) best = { id, v, d, ver: s.d }; }
  let wie = null; [...R.wie, ...R.kinderen].forEach(w => { const s = beeld.scherm(w.x, hoogte(w.x, w.z) + 1, w.z), d = Math.hypot(s.x - x, s.y - y); if (s.voor && d < klem(700 / s.d, 22, 60) && (!wie || d < wie.d)) wie = { w, d }; });
  if (best && (R.gevonden[best.id] == null || !wie)) { if (best.ver > 75) { beeld.naar(best.v.x, best.v.z, 24); return; } return R.gevonden[best.id] == null ? ontdek(best.id) : toonSchets(best.id); }
  if (wie) { if (wie.w.kind && wie.w.doel && wie.w.bij && beeld.K.afst > 40) return beeld.naar(wie.w.x, wie.w.z, 16); volgen(wie.w); return; }
  const g = beeld.raak(x, y); if (!g) return; const p = R.plannen.find(p => isLijn(p) ? langs(p.vorm.punten, 1).some(q => Math.hypot(q[0] - g.x, q[1] - g.z) < 1.4) : erin(p, g.x, g.z, .8));
  if (p && p.klaar == null && R.fase === 'plannen') return toonPlan(p); if (beeld.K.afst > 45) beeld.naar(g.x, g.z, 26);
}
const ZIN = { haal: p => `Ik haal ${SOORTEN[p.soort].mat} voor ${woord(p)}.`, zet: p => p.soort === 'akker' ? 'De grond is hier goed. Weinig stenen.' : p.soort === 'put' ? 'Nog wat dieper.' : `Ik werk aan ${woord(p)}.`, water: 'Vijf keer per dag naar het water en terug.', eten: 'We eten wat we vinden.', tent: 'Weer een scheur in het doek.', geit: 'Ze luisteren alleen als ze willen.', oogst: 'Als het maar droog blijft tot het binnen is.', rust: 'Niets te doen voor mij, dit seizoen.', kind: 'Kom je mee kijken?', kindbij: 'Kijk! Hier!' };
const woord = p => ({ hut: 'de hut', huis: 'het huis', akker: 'de akker', pad: 'het pad', muur: 'het muurtje', put: 'de put', boom: 'de boom', bank: 'de bank', olijf: 'de olijfgaard', bijen: 'de korven', regenbak: 'de regenbak' })[p.soort];
let spreker = null;
function volgen(w) { beeld.K.volg = w; volgen.laatst = w; beeld.K.dafst = Math.min(beeld.K.dafst, 15); beeld.K.traag = true; $('volg').hidden = true; const t = w.kind ? (w.bij ? ZIN.kindbij : ZIN.kind) : w.rol !== 'bouw' ? ZIN[w.rol] : w.taak ? ZIN[w.taak.wat](w.taak.p) : ZIN.rust; spreker = { w, tot: klok + 5 }; $('zegt').textContent = t; log('volg'); }
$('volg').onclick = () => { if (volgen.laatst) volgen(volgen.laatst); };

// ---- ontdekken ----
let schetsKlok = 0, wachtSchets = null;
function ontdek(id) {
  const v = R.actief.get(id); if (!Q.vind(R, id)) return; if (wachtSchets) { beeld.teken(R, 0, klok); neemSchets(wachtSchets.id); } geluid.toon(); S.log.at(-1)?.vondsten?.push([id, +R.t.toFixed(2)]);
  const af = v.zee ? 22 : v.lijn || v.l ? 11 : 7.5; beeld.naar(v.x, v.z, af, beeld.vrijeHoek(R, v.x, v.z, af, v.yaw ?? beeld.K.yaw), v.h ? v.h * .7 : 0); if (v.h > 2 && v.h < 3) beeld.K.dkantel = -.3; wachtSchets = { id, t: klok + 1.8 }; bouwSoorten();
}
function neemSchets(id) { const s = document.createElement('canvas'); s.width = s.height = 200; const x = s.getContext('2d'), z = Math.min(doek.width, doek.height) * .62; x.filter = 'contrast(1.15) sepia(.18)'; x.drawImage(doek, (doek.width - z) / 2, (doek.height - z) / 2 + z * .06, z, z, 0, 0, 200, 200); S.schetsen[id] = s.toDataURL('image/jpeg', .72); }
function toonSchets(id) { const v = vondst(id); $('schetsB').src = S.schetsen[id] || ''; $('schetsT').textContent = v.titel; $('schetsZ').textContent = v.zin; $('schetsG').textContent = v.gevolg || ''; $('schetsG').hidden = !v.gevolg; $('schets').hidden = false; margeBij(); }
const sluitSchets = () => { $('schets').hidden = true; margeBij(); if (beeld.K.dafst < 12) { beeld.K.dafst = 20; beeld.K.traag = true; } }; $('schetsX').onclick = sluitSchets;

// ---- plannen ----
function bouwSoorten() {
  const B = $('soorten'); B.replaceChildren(...Object.entries(SOORTEN).filter(([k, s]) => !s.kent || R.kent[s.kent]).map(([k, s]) => { const b = document.createElement('button'); b.textContent = s.naam; b.id = 's-' + k; b.setAttribute('aria-pressed', soort === k); if (s.kent && !S.bezocht.includes(k)) b.className = 'nieuw'; b.onclick = () => { if (s.kent && !S.bezocht.includes(k)) S.bezocht.push(k); kies(soort === k ? null : k); }; return b; }));
}
function kies(k) { soort = k; stopGhost(); bouwSoorten(); document.body.classList.toggle('tekent', !!k); $('tip').textContent = k ? SOORTEN[k].uitleg : standaardTip(); doek.style.cursor = k ? 'crosshair' : ''; if (k && beeld.K.dafst > 90) { beeld.K.dafst = 70; beeld.K.traag = true; } }
const standaardTip = () => Q.open(R).length ? 'Kies nog iets, of begin het seizoen. Tik op een plan om het te veranderen.' : 'Kies wat er moet komen en teken het op de maquette.';
function startGhost(p) {
  const g = SOORTEN[soort].gebaar; ghost = { soort, a: p, vorm: null }; $('keur').hidden = true;
  if (g === 'lijn') ghost.vorm = { punten: [[p.x, p.z]] }; else if (g === 'vlak') { ghost.hoek = hoogtelijn(p); ghost.vorm = { x: p.x, z: p.z, hoek: ghost.hoek, b: .5, d: .5 }; } else if (g === 'gebouw') ghost.vorm = { x: p.x, z: p.z, hoek: richting(p), l: SOORTEN[soort].l[0] }; else ghost.vorm = { x: p.x, z: p.z, hoek: soort === 'regenbak' || soort === 'bank' ? richting(p) : 0 };
  toonGhost();
}
const hoogtelijn = p => { const h = helling(p.x, p.z, 4); let a = Math.atan2(-h.gx, -h.gz) || 0; return h.s < .02 ? 0 : a; }; // gevel evenwijdig met de helling, front naar het dal
function richting(p) { const q = R.plannen.filter(q => ['hut', 'huis'].includes(q.soort)).map(q => ({ q, d: Math.hypot(q.vorm.x - p.x, q.vorm.z - p.z) })).sort((a, b) => a.d - b.d)[0]; return q && q.d < 13 ? q.q.vorm.hoek : hoogtelijn(p); }
function sleepGhost(p, echt) {
  if (!ghost) return; const g = SOORTEN[ghost.soort].gebaar, a = ghost.a, v = ghost.vorm;
  if (g === 'lijn') { const q = v.punten.at(-1); if (Math.hypot(q[0] - p.x, q[1] - p.z) > 1.3) v.punten.push([p.x, p.z]); }
  else if (g === 'vlak') { const [u, w] = lokaal({ x: a.x, z: a.z, hoek: ghost.hoek }, p.x, p.z), b = klem(Math.abs(u), .5, 15), d = klem(Math.abs(w), .5, 14), c = Math.cos(ghost.hoek), s = Math.sin(ghost.hoek), mu = Math.sign(u) * b / 2, mw = Math.sign(w) * d / 2; Object.assign(v, { x: a.x + mu * c + mw * s, z: a.z - mu * s + mw * c, b, d }); }
  else if (g === 'gebouw') { const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz); if (echt && d > 2 && SOORTEN[ghost.soort].l[1] > 6) { const k = klem(Math.round((d + 1.4) / 4.6), 1, 3); v.l = [5.2, 9.8, 14.4][k - 1]; v.hoek = Math.atan2(-dz, dx); v.x = a.x + dx / d * (v.l / 2 - 2.6); v.z = a.z + dz / d * (v.l / 2 - 2.6); } else { v.x = p.x; v.z = p.z; if (d < 1) v.hoek = richting(p); } }
  else { v.x = p.x; v.z = p.z; }
  toonGhost();
}
let ghostT = 0;
function toonGhost(nu) { if (!ghost) return; if (!nu && performance.now() - ghostT < 45) return; ghostT = performance.now(); ghost.fout = plekFout(ghost.soort, ghost.vorm, R); try { ghost.p = Q.maakPlan(R, ghost.soort, ghost.vorm); } catch { ghost.p = null; } beeld.proef(ghost.p, ghost.fout); }
function eindGhost() {
  if (!ghost) return; const v = ghost.vorm; if (v.punten && v.punten.length > 3) { const u = [v.punten[0]]; for (let i = 1; i < v.punten.length - 1; i++) u.push([(v.punten[i - 1][0] + v.punten[i][0] * 2 + v.punten[i + 1][0]) / 4, (v.punten[i - 1][1] + v.punten[i][1] * 2 + v.punten[i + 1][1]) / 4]); u.push(v.punten.at(-1)); v.punten = u; }
  toonGhost(true); keur();
}
const getal = n => n < .95 ? 'minder dan 1 hand' : `${n.toFixed(n < 3 ? 1 : 0).replace('.0', '').replace('.', ',')} ${n.toFixed(n < 3 ? 1 : 0) === '1.0' ? 'hand' : 'handen'}`;
function keur() {
  $('keur').hidden = false; $('draai').hidden = SOORTEN[ghost.soort].gebaar !== 'gebouw'; $('neen').textContent = 'Weg'; $('ja').hidden = false; $('ja').disabled = !!ghost.fout; $('ja').textContent = 'Zo'; $('draai').textContent = 'Draai';
  if (ghost.fout) return void ($('keurtekst').textContent = ghost.fout); const r = Q.raming(R, ghost.p), over = gepland() + r.handen - R.handen.vrij; let t = `Vraagt ${getal(r.handen)}.`; if (r.bron && r.steen) t += ` ${r.bron.mat === 'hout' ? 'Hout' : 'Steen'} van ${r.bron.naam}, ${Math.round(r.bron.d)} m ver.`; if (ghost.p.opFundering) t += ' De oude fundering telt mee.'; if (over > .4) t += r.handen > R.handen.vrij ? ' Dit duurt meerdere seizoenen.' : ' Loopt wellicht door naar het volgende seizoen.'; $('keurtekst').textContent = t;
}
function toonPlan(p) { kies(null); ghost = { bestaand: p }; $('keur').hidden = false; const r = Q.raming(R, p); $('keurtekst').textContent = `${SOORTEN[p.soort].naam}. Nog ${getal(r.handen)}.` + (p.begonnen != null ? ' Al begonnen.' : ''); $('neen').textContent = 'Schrap'; $('neen').disabled = p.begonnen != null; $('draai').hidden = false; $('draai').textContent = 'Eerst dit'; $('ja').hidden = false; $('ja').disabled = false; $('ja').textContent = 'Goed'; }
$('ja').onclick = () => { if (!ghost) return; if (!ghost.bestaand) { const u = Q.plan(R, ghost.soort, ghost.vorm); if (u.fout) return void ($('keurtekst').textContent = u.fout); beeld.vuil.planten = 1; geluid.tik(5, true); const v = SOORTEN[ghost.soort]; stopGhost(); if (v.gebaar === 'gebouw' || v.gebaar === 'punt') kies(null); } else stopGhost(); handenBij(); $('tip').textContent = soort ? SOORTEN[soort].uitleg : standaardTip(); };
$('neen').onclick = () => { if (ghost?.bestaand) { Q.schrap(R, ghost.bestaand.id); beeld.vuil.planten = 1; } stopGhost(); handenBij(); $('tip').textContent = soort ? SOORTEN[soort].uitleg : standaardTip(); };
$('draai').onclick = () => { if (ghost.bestaand) { Q.voorrang(R, ghost.bestaand.id); $('tip').textContent = `${SOORTEN[ghost.bestaand.soort].naam} gaat voor.`; stopGhost(); handenBij(); return; } ghost.vorm.hoek += Math.PI / 12; toonGhost(true); keur(); };
function stopGhost() { ghost = null; $('neen').disabled = false; $('keur').hidden = true; beeld?.proef(null); }
const gepland = () => Q.open(R).reduce((s, p) => s + Q.raming(R, p).handen, 0);
const PEG = '<svg class="peg K" viewBox="0 0 13 25" aria-hidden="true"><path d="M6.5 1.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 24V13a4.5 4.5 0 0 1 9 0v11z"/></svg>';
function handenBij() {
  const h = R.handen, g = gepland(), n = Math.min(h.vrij, Math.round(g)); $('pegs').innerHTML = Array.from({ length: h.vrij }, (_, i) => PEG.replace('K', i < n ? 'vol' : 'vrij')).join('') + '<span class="pegkloof"></span>' + PEG.replace('K', 'bezet').repeat(Math.max(0, h.totaal - h.vrij));
  const over = g - h.vrij; $('handtekst').textContent = `${h.vrij} vrije handen${g > .2 ? over > .5 ? ', te veel gepland: de rest loopt door' : `, ${Math.max(0, Math.round(-over))} nog zonder werk` : ''}. Bezet: ${h.posten.map(p => `${p.n} ${p.tekst}`).join(', ')}.`;
}
function wensenBij() { $('wensen').replaceChildren(...Q.wensen(R).map(([w, t]) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = w; p.append(b, t); return p; })); }

// ---- fasen ----
function naarPlannen() {
  bewaar(); requestAnimationFrame(margeBij); beeld.vuil.planten = beeld.vuil.delen = beeld.vuil.plannen = beeld.vuil.grond = 1; $('plan').hidden = false; $('tempo').hidden = true; $('wensen').hidden = false; $('werven').hidden = true; $('blad').hidden = true; $('volg').hidden = true; beeld.K.volg = null; kies(null); handenBij(); wensenBij(); kop();
  $('begin').textContent = `Begin de ${Q.SEIZOENEN[R.sz].naam}`; faseT = performance.now();
}
let faseT = 0;
const margeBij = () => beeld.marge(!$('schets').hidden ? $('schets').offsetHeight + 60 : $('plan').hidden ? 0 : $('plan').offsetHeight); addEventListener('resize', () => requestAnimationFrame(margeBij));
$('begin').onclick = () => {
  geluid.start(); kies(null); S.log.push({ jaar: R.jaar, sz: R.sz, plannen: Q.open(R).map(p => p.soort), vrij: R.handen.vrij, gepland: +gepland().toFixed(1), planS: Math.round((performance.now() - faseT) / 1000), vondsten: [], tik: 0, volg: 0, zoom: 0, reis: 0, tempo: 0, duur: 0 });
  bewaar(); Q.begin(R); $('plan').hidden = true; margeBij(); $('wensen').hidden = true; $('tempo').hidden = false; $('werven').hidden = false; beeld.vuil.plannen = 1; faseT = performance.now(); wervenT = 0; tempoBij(); geluid.toon([330, 440]);
};
const log = k => { const l = S.log.at(-1); if (l && R.fase === 'uitvoeren') l[k]++; };
let wervenT = 0;
function wervenBij() {
  const l = R.plannen.filter(p => p.klaar == null && !p.later).slice(0, 5), u = $('werven'); while (u.children.length > l.length) u.lastChild.remove();
  l.forEach((p, i) => { let li = u.children[i]; if (!li) { li = document.createElement('li'); li.innerHTML = '<button><span></span><i></i></button>'; u.append(li); } const b = li.firstChild; b.firstChild.textContent = SOORTEN[p.soort].naam; b.lastChild.style.setProperty('--v', Math.round(p.gezet.filter(Boolean).length / p.gezet.length * 100) + '%'); b.onclick = () => { const [x, z] = midden(p); losVolgen(); beeld.naar(x, z, 20); }; });
}
function kop() {
  const s = Q.SEIZOENEN[R.sz]; $('seizoen').textContent = s.naam; $('maand').textContent = `${s.maand}, jaar ${R.jaar}`; ringBij();
}
function ringBij() { const t = R.fase === 'plannen' ? 0 : R.t; let u = ''; for (let i = 0; i < 6; i++) { const boog = (a, b, k, w) => { const p = q => `${(Math.sin(q) * 38).toFixed(2)} ${(-Math.cos(q) * 38).toFixed(2)}`; return `<path d="M${p(a)}A38 38 0 0 1 ${p(b)}" fill="none" stroke="${k}" stroke-width="${w}"/>`; }, a = i * 1.0472 + .05, b = a + .947; u += boog(a, b, i < R.sz ? '#55524c' : '#fff', i === R.sz ? 15 : 9); if (i === R.sz && t > .01) u += boog(a, a + .947 * t, '#c43c26', 15); } $('ring').innerHTML = u; }
function filmBeeld() { const s = document.createElement('canvas'); s.width = 240; s.height = 180; const K = beeld.K, oud = { ...K }; beeld.marge(0); Object.assign(K, { x: DORP.x + 2, z: DORP.z - 4, dx: DORP.x + 2, dz: DORP.z - 4, yaw: .3, dyaw: .3, afst: 74, dafst: 74, kantel: 0, dkantel: 0, volg: null }); const f = R.fase, t = R.t; R.fase = 'uitvoeren'; R.t = .45; beeld.teken(R, 0, klok); const b = Math.min(doek.width, doek.height * 4 / 3), h = b * .75; s.getContext('2d').drawImage(doek, (doek.width - b) / 2, (doek.height - h) / 2, b, h, 0, 0, 240, 180); R.fase = f; R.t = t; Object.assign(K, oud); S.film.push({ sz: R.sz, jaar: R.jaar, b: s.toDataURL('image/jpeg', .7) }); S.film = S.film.slice(-12); }
function avond() {
  const l = S.log.at(-1); if (l) { l.duur = Math.round((performance.now() - faseT) / 1000); l.tempo = +(Q.SEIZOEN / Math.max(1, l.duur)).toFixed(1); }
  if (wachtSchets) neemSchets(wachtSchets.id); filmBeeld(); $('tempo').hidden = true; $('werven').hidden = true; $('volg').hidden = true; sluitSchetsStil(); geluid.toon([523, 440, 330]); const K = beeld.K; K.volg = null; beeld.naar(Q.VUUR.x + Math.sin(K.yaw) * 5, Q.VUUR.z + Math.cos(K.yaw) * 5, 26, K.yaw);
  const V = R.verslag, MEER = { hut: 'hutten', huis: 'huizen', akker: 'akkers', pad: 'paden', muur: 'muurtjes', put: 'putten', boom: 'bomen', bank: 'banken', olijf: 'olijfgaarden', bijen: 'bijenkorven', regenbak: 'regenbakken' }, namen = ids => { const t = new Map(); for (const i of ids) { const p = R.plannen.find(p => p.id === i); t.set(p.soort, [...(t.get(p.soort) || []), p]); } return [...t].map(([k, l]) => l.length > 1 ? `${['', '', 'twee', 'drie', 'vier', 'vijf'][l.length] || l.length} ${MEER[k]}` : woord(l[0])); }, som = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a.at(-1), H = t => t[0].toUpperCase() + t.slice(1), e = [];
  const h2 = document.createElement('h2'); h2.textContent = `De ${Q.SEIZOENEN[R.sz].naam} is voorbij`; e.push(h2);
  const p = document.createElement('p'); p.textContent = [V.klaar.length ? `Klaar: ${som(namen(V.klaar))}.` : 'Er kwam niets af.', V.bezig.length ? `${H(som(namen(V.bezig)))} ${V.bezig.length > 1 ? 'lopen' : 'loopt'} door.` : ''].join(' '); e.push(p);
  if (V.vondsten.length) { const r = document.createElement('div'); r.className = 'reeks'; for (const id of V.vondsten) r.append(figuur(id, true)); e.push(r); } else { const q = document.createElement('p'); q.className = 'klein'; q.textContent = 'Je hebt niets bijzonders gezien. Volg eens een kind: die vinden altijd iets.'; e.push(q); }
  if (R.sz === 5) { const f = document.createElement('div'); f.className = 'film'; for (const x of S.film.filter(x => x.jaar === R.jaar)) { const g = document.createElement('figure'), i = new Image(); i.src = x.b; i.alt = ''; g.append(i, Q.SEIZOENEN[x.sz].naam); f.append(g); } const q = document.createElement('p'); q.textContent = `Jaar ${R.jaar} is rond. Zo groeide het dorp:`; e.push(q, f); }
  const k = document.createElement('div'); k.className = 'rij'; if (R.sz === 5) { const v = document.createElement('button'); v.textContent = 'Verslag voor de maker'; v.onclick = verslag; k.append(v); } const b = document.createElement('button'); b.className = 'groot'; b.id = 'verder'; b.textContent = R.sz === 5 ? 'Begin het nieuwe jaar' : `Naar de ${Q.SEIZOENEN[(R.sz + 1) % 6].naam}`; b.onclick = volgend; k.append(b); e.push(k);
  setTimeout(() => { if (R.fase === 'avond') { blad.sluit = null; $('bladin').replaceChildren(...e); $('blad').className = ''; $('blad').hidden = false; } }, url.has('test') ? 50 : 3200);
}
function volgend() { Q.verder(R); beeld.naar(DORP.x + 4, DORP.z - 2, 62); naarPlannen(); const s = Q.SEIZOENEN[R.sz], d = R.handenVerschil; let t = s.zin; if (R.sz === 0) t = R.aangekomen ? `Het schip bracht ${R.aangekomen} nieuwe mensen.` : 'Het schip kwam langs, maar er bleef niemand: geen dak vrij.'; if (d > 0 && !(R.sz === 0 && R.aangekomen)) t += ` Er ${d === 1 ? 'komt 1 hand' : `komen ${d} handen`} vrij.`; $('tip').textContent = t; }
const sluitSchetsStil = () => { $('schets').hidden = true; margeBij(); wachtSchets = null; };

// ---- bladen ----
const blad = { sluit: null }; blad.toon = (e, midden = true) => { const terug = R.fase === 'avond' && !$('blad').hidden ? [...$('bladin').childNodes] : null; blad.sluit = () => { if (terug) { $('bladin').replaceChildren(...terug); $('blad').className = ''; blad.sluit = null; } else $('blad').hidden = true; }; const b = document.createElement('button'); b.textContent = 'Sluit'; b.onclick = () => blad.sluit(); $('bladin').replaceChildren(...e, b); $('blad').className = midden ? 'midden' : ''; $('blad').hidden = false; };
function figuur(id, klein) { const v = vondst(id), f = document.createElement('figure'), b = document.createElement('button'), i = new Image(), t = document.createElement('b'); i.src = S.schetsen[id] || ''; i.alt = ''; t.textContent = v.titel; b.append(i, t); b.onclick = () => { if (R.actief.has(id) && R.fase !== 'avond') { const p = R.actief.get(id); $('blad').hidden = true; beeld.naar(p.x, p.z, 22); } }; f.append(b); const z = document.createElement('div'); z.textContent = klein ? v.gevolg || '' : v.zin; f.append(z); return f; }
$('bBoek').onclick = () => { const h = document.createElement('h2'), ids = Object.keys(R.gevonden).sort((a, b) => R.gevonden[b] - R.gevonden[a]); h.textContent = 'Schetsboek'; const r = document.createElement('div'); r.className = 'reeks'; ids.forEach(id => r.append(figuur(id))); const l = document.createElement('p'); l.textContent = 'Nog leeg. Wat je van dichtbij bekijkt, komt hier terecht.'; blad.toon(ids.length ? [h, r] : [h, l]); };
$('bDorp').onclick = () => { losVolgen(); beeld.naar(DORP.x + 4, DORP.z - 2, 62, .35); };
$('bGeluid').onclick = e => { const b = e.currentTarget, v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); geluid.aan(v); };
function uitleg(eerste) {
  const d = document.createElement('div'); d.className = 'uitleg'; const h = document.createElement('h2'); h.textContent = 'Plannen, dan kijken'; d.append(h);
  for (const t of ['Je helpt twaalf mensen een dorp te beginnen. Teken wat er moet komen. Wat in rood staat, is een plan.', 'Elk plan vraagt handen. Wie water draagt of eten zoekt, kan niet bouwen. Een put of een akker maakt handen vrij.', 'Begin het seizoen: nu voeren zij het uit en ga jij rondkijken. Kom dichtbij en tik op wat je opvalt. Sommige vondsten geven je volgend seizoen iets nieuws om te plannen.', 'Tik op iemand om mee te lopen. Kinderen weten het eerst waar er iets te zien is.', gsm ? 'Eén vinger verschuift, twee vingers zoomen en draaien.' : 'Slepen verschuift, het wiel zoomt, de rechtermuisknop draait.']) { const p = document.createElement('p'); p.textContent = t; d.append(p); }
  blad.toon([d]); const b = $('bladin').lastChild; if (eerste) { b.textContent = 'Aan land'; b.className = 'groot'; return; }
  const k = document.createElement('div'); k.className = 'rij'; const v = document.createElement('button'), n = document.createElement('button'); v.textContent = 'Verslag voor de maker'; v.onclick = verslag; n.textContent = 'Opnieuw beginnen'; let zeker = false; n.onclick = () => { if (!zeker) { zeker = true; n.textContent = 'Zeker? Alles begint opnieuw'; return; } try { localStorage.removeItem(SLEUTEL); } catch { /* niets te wissen */ } location.reload(); }; k.append(v, n); $('bladin').insertBefore(k, b);
}
$('bHulp').onclick = () => uitleg();
function verslag() {
  const h = document.createElement('h2'), p = document.createElement('p'), t = document.createElement('textarea'), b = document.createElement('button'); h.textContent = 'Verslag voor de maker'; p.textContent = 'Hoe lang je plande, keek en versnelde, per seizoen. Kopieer het en plak het in de chat.';
  t.readOnly = true; t.value = S.log.map(l => `jaar ${l.jaar} ${Q.SEIZOENEN[l.sz].naam}: ${l.planS}s plannen (${l.plannen.join(', ') || 'niets'}; ${l.gepland} van ${l.vrij} handen), ${l.duur}s kijken op tempo ${l.tempo}, ${l.tik} tikken, ${l.volg}x gevolgd, ${Math.round(l.reis)} m gereisd, gevonden: ${l.vondsten.map(v => `${v[0]}@${v[1]}`).join(' ') || 'niets'}`).join('\n') || 'Nog geen seizoen gespeeld.';
  b.textContent = 'Kopieer'; b.onclick = () => navigator.clipboard.writeText(t.value).then(() => b.textContent = 'Gekopieerd', () => { t.focus(); t.select(); b.textContent = 'Geselecteerd: kopieer zelf'; }); blad.toon([h, p, t, b]);
}

// ---- tempo ----
function tempoBij() { const s = Q.SEIZOEN / TEMPI[S.tempo]; $('tempoS').value = S.tempo; $('tempoT').textContent = s >= 100 ? `${(s / 60).toFixed(1).replace('.0', '').replace('.', ',')} min` : `${Math.round(s)} s`; } $('tempoS').oninput = e => { S.tempo = +e.target.value; tempoBij(); };

// ---- labels bij wat je kent, enkel tijdens het plannen ----
const labels = new Map();
function labelsBij() { const toon = new Map(); if (R.fase === 'plannen' && beeld.K.afst < 110) for (const id of Object.keys(R.gevonden)) { const v = vondst(id); if (v.gevolg && v.blijft && R.actief.has(id)) { const p = R.actief.get(id), s = beeld.scherm(p.x, p.y + 2.4, p.z); if (s.voor && s.y > 60 && s.y < innerHeight - 170 && s.x > 40 && s.x < innerWidth - 90) toon.set(id, s); } } for (const [id, e] of labels) if (!toon.has(id)) { e.remove(); labels.delete(id); } for (const [id, s] of toon) { let e = labels.get(id); if (!e) { e = document.createElement('span'); e.textContent = vondst(id).titel; $('labels').append(e); labels.set(id, e); } e.style.left = s.x + 'px'; e.style.top = s.y + 'px'; } }

// ---- lus ----
let klok = 0, vorige = 0, oudX = 0, oudZ = 0, ringT = 0;
function beeldStap(dt) {
  klok += dt; const rustig = !$('schets').hidden || (!$('blad').hidden && R.fase === 'uitvoeren') ? .3 : 1, voor = R.fase; let d = dt * (R.fase === 'uitvoeren' ? TEMPI[S.tempo] : 1) * rustig;
  if (!$('blad').hidden && $('blad').className === 'midden' && R.fase === 'uitvoeren') d = 0;
  while (d > 1e-6) { const s = Math.min(.1, d); Q.stap(R, s); d -= s; if (R.fase !== voor) break; }
  let delen = 0; for (const n of R.nieuws) { if (n.soort === 'deel') { beeld.val(n.d); beeld.vuil.delen = 1; if (n.d.plant) beeld.vuil.planten = 1; if (delen++ < 3) geluid.tik(Math.hypot(n.d.x - beeld.cam.position.x, n.d.y - beeld.cam.position.y, n.d.z - beeld.cam.position.z), SOORTEN[n.p.soort].mat !== 'steen'); } if (n.soort === 'kap') beeld.kap(n.i); if (n.soort === 'klaar') { beeld.vuil.plannen = beeld.vuil.gewas = beeld.vuil.grond = 1; geluid.toon([523, 659]); } } R.nieuws.length = 0;
  toetsen(dt); const K = beeld.K; geluid.stap(K, klok, R.sz === 4 && R.fase === 'uitvoeren'); const l = S.log.at(-1); if (l && R.fase === 'uitvoeren') l.reis += Math.hypot(K.x - oudX, K.z - oudZ); oudX = K.x; oudZ = K.z;
  beeld.teken(R, dt, klok);
  if (wachtSchets && klok > wachtSchets.t) { neemSchets(wachtSchets.id); toonSchets(wachtSchets.id); wachtSchets = null; }
  if ((ringT -= dt) < 0) { ringT = .4; ringBij(); if (R.fase === 'uitvoeren') wervenBij(); }
  if (ghost && !$('keur').hidden) { const [x, z] = midden(ghost.p || ghost.bestaand), s = beeld.scherm(x, hoogte(x, z) + 3, z); $('keur').style.left = klem(s.x, 140, innerWidth - 140) + 'px'; $('keur').style.top = klem(s.y, 170, innerHeight - 130) + 'px'; }
  if (spreker && klok < spreker.tot) { const w = spreker.w, s = beeld.scherm(w.x, hoogte(w.x, w.z) + 2.6, w.z); $('zegt').hidden = !s.voor; $('zegt').style.left = klem(s.x, 110, innerWidth - 110) + 'px'; $('zegt').style.top = Math.max(60, s.y) + 'px'; } else if (spreker) { spreker = null; $('zegt').hidden = true; }
  labelsBij(); if (voor === 'uitvoeren' && R.fase === 'avond') avond();
}
function start() {
  const o = url.has('test') || url.has('nieuw') ? null : lees(); if (o?.R) { try { R = Q.uitpakken(o.R); Object.assign(S, o.S); if (S.log.length && !S.log.at(-1).duur) S.log.pop(); } catch (e) { console.warn('bewaard spel niet leesbaar', e); R = null; } }
  R ||= Q.nieuw(+url.get('zaad') || 1 + Math.floor(Math.random() * 9999)); beeld = maakBeeld(doek, url.has('licht')); addEventListener('resize', beeld.maat);
  naarPlannen(); if (!S.uitgelegd) { S.uitgelegd = true; uitleg(true); }
  window.PROEF = { R, S, Q, beeld, stap: beeldStap, ontdek, tik, volgen, kies, vastzetten: () => handmatig = true };
  beeldStap(.016); $('laden').style.opacity = 0; setTimeout(() => $('laden').remove(), 800); requestAnimationFrame(lus);
}
let handmatig = url.has('test');
function lus(t) { if (!handmatig) beeldStap(Math.min(.1, (t - vorige) / 1000 || .016)); vorige = t; requestAnimationFrame(lus); }
start();
