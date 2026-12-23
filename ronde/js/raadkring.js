// De raad in de wereld. Vier gezinnen zitten rond het vuur en zeggen zelf wat ze vinden. De speler zit mee in de kring.
// 1 Kies onderaan een plek: elk gezin reageert in een korte tekstballon. In het zand ligt van elk gezin een steen in de kring van de plek die het 't liefst heeft.
// 2 Tik op een gezin: de camera komt dichterbij, ze vertellen waar ze bang voor zijn. Onderaan staat wat jij kan beloven, tegen wanneer, wat het kost en wat zij in ruil doen.
// 3 Beloof je iets, dan antwoorden ze meteen en verlegt iemand van het gezin de steen. Op de kerfstok komt een kerf: hoogstens twee per plek.
// 4 Kies je de plek, dan zegt elk gezin nog wat het ervan vindt.
import * as Q from './jaar.js';
import { KORT, VREES, KLAAR, VRAAG, GEEN, aanbod } from './raadwoorden.js';
import { legStenen, ringPlek, vrijeKant, vooraan, STEENKLEUR } from './raadregels.js';
import { maakBallon } from './ballon.js';
import { hoogte } from './land.js';

const $ = id => document.getElementById(id), klem = (v, a, b) => v < a ? a : v > b ? b : v, el = (n, t, k) => { const e = document.createElement(n); if (t) e.textContent = t; if (k) e.className = k; return e; };
const knop = (t, doe, k) => { const b = el('button', t, k); b.onclick = doe; return b; }, svg = (k, d, v = '0 0 24 24') => `<svg class="${k}" viewBox="${v}" aria-hidden="true">${d}</svg>`;
const kleur = g => '#' + STEENKLEUR[g].toString(16).padStart(6, '0'), TEKEN = ['<path d="M4 12c3-4 8-5 12-1l4-3v8l-4-3c-4 4-9 3-12-1zM8 11.500v.100"/>', '<path d="M8 21V8a4 4 0 0 1 8 0v2.500M8 8h3"/>', '<path d="M12 21V9M6 4h10l3 4H6z"/>', '<path d="M12 20c-7-6-5-13 0-16 5 3 7 10 0 16zM12 20V9"/>']; // vis, herdersstaf, hamer, blad
const steentje = g => { const e = el('i', '', 'steentje'); e.style.background = kleur(g); e.style.color = g === 1 || g === 3 ? '#2b2a28' : '#fff'; e.innerHTML = svg('', TEKEN[g]); return e; };
const gezicht = o => svg('gezicht g' + o, `<circle cx="12" cy="12" r="10.500"/><path d="${['M7.500 16.500q4.500-4 9 0', 'M7.500 15.300h9', 'M7.500 14q4.500 5 9 0'][o]}M8.500 9v.100M15.500 9v.100"/>`);
const PLEKKORT = { kamp: 'hier', dal: 'in het dal', rug: 'op de heuvel' }, som = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} en ${l.at(-1)}`;
const kerfstok = n => svg('kerfstok', `<path class="stok" d="M3 9q30-4 60-2t54-1.500q5 6 0 15-26-1-54 1.500T4 23q-5-6-1-14z"/>${[0, 1].map(i => `<path class="${i < n ? 'kerf' : 'leeg'}" d="M${36 + i * 34} 7.500l8 11 8-11"/>`).join('')}`, '0 0 120 28');

export function maakRaadkring({ beeld, geluid, tel, vlieg, klaar, bewaar }) {
  let R, wie = null, fase = 'kring', t = 0, klok = 0, wacht = [], weg = false; const doos = el('div'), bal = [0, 1, 2, 3].map(g => { const e = el('button', '', 'rb'), p = el('p'); e.append(steentje(g), p); doos.append(e); e.onclick = () => kies(g); return { e, p, zet: maakBallon(e), cx: 0, voet: 0, op: 0, na: 0 }; }); doos.id = 'raadbal'; document.body.append(doos);
  const naam = g => Q.GEZINNEN[g].naam, laag = g => 'de' + naam(g).slice(2), bel = (g, p = R.wijs) => R.beloftes.some(b => b.gezin === g && b.plek === p), vindt = g => bel(g) ? 2 : Q.past(R, R.wijs, R.zorgen[g]), spreker = g => vooraan(R, g)[0], smal = () => innerWidth < 600 || innerHeight < 480;
  const tegen = () => [0, 1, 2, 3].filter(g => vindt(g) === 0);
  function open(r) {
    R = r; fase = 'kring'; wie = null; weg = false; t = 0; wacht = []; R.stenen = [0, 1, 2, 3].map(g => Q.steen(R, g)); document.body.classList.add('raadt'); doos.hidden = false; $('raad').className = 'kring';
    if (R.raadHoek == null) { const w = beeld.uitzicht(R, R.vuur.x, R.vuur.z, 17, 'dal', -.05); R.raadHoek = vrijeKant(R, w, beeld.hinder(R, R.vuur.x, R.vuur.z, 17, w, .5, 1)); legStenen(R); } bal.forEach((b, g) => { b.op = 0; b.na = .8 + g * .55; }); zeg(); naarKring(true); teken();
  }
  function sluit() { doos.hidden = $('raad').hidden = true; document.body.classList.remove('raadt'); $('raad').className = ''; R.spreekt = null; R.naarJou = false; }
  function naarKring(eerst) { const h = R.raadHoek, d = 1.1; beeld.naar(R.vuur.x + Math.sin(h) * d, R.vuur.z + Math.cos(h) * d, innerWidth < innerHeight ? 19 : 15.5, h, .5); if (eerst) beeld.K.traag = true; }
  function naarGezin(g) { const w = R.wie[spreker(g)], h = R.raadHoek, zij = klem((w.x - R.vuur.x) * Math.cos(h) - (w.z - R.vuur.z) * Math.sin(h), -3, 3); beeld.naar(R.vuur.x + (w.x - R.vuur.x) * .8, R.vuur.z + (w.z - R.vuur.z) * .8, innerWidth < innerHeight ? 9.5 : 8.5, h - zij * .09, .6); }
  /* de ballonnen vullen: enkel de tekst en het gezicht, de plaats volgt elk beeld */
  function zet(g, o, regels) { const b = bal[g]; b.p.style.width = ''; b.p.replaceChildren(...(wie === g ? [el('small', naam(g))] : []), ...regels.map((r, i) => el(i && regels.length > 1 ? 'b' : 'span', r))); b.e.querySelector('.gezicht')?.remove(); b.p.insertAdjacentHTML('beforebegin', gezicht(o)); b.e.dataset.o = o; b.e.classList.toggle('ruim', wie === g); const r = document.createRange(); r.selectNodeContents(b.p); b.p.style.width = Math.ceil(r.getBoundingClientRect().width + 1) + 'px'; /* geen lege ruimte naast een afgebroken regel */ b.e.setAttribute('aria-label', `${naam(g)}: ${regels.join(' ')}`); }
  function zeg() { for (let g = 0; g < 4; g++) { const o = vindt(g); zet(g, o, [bel(g) ? KLAAR.belofte : KORT[R.wijs][R.zorgen[g]][o]]); } }
  function plek(p) { if (R.wijs !== p) tel(p); R.wijs = p; wie = null; fase = 'kring'; weg = false; R.stenen = [0, 1, 2, 3].map(g => Q.steen(R, g)); bal.forEach((b, g) => { b.op = 0; b.na = .15 + g * .28; }); R.spreekt = null; R.naarJou = false; zeg(); naarKring(); teken(); geluid.tik?.(4, true); }
  function kies(g) { if (fase === 'slot' || fase === 'gaan') return; if (wie === g) return terug(); tel('gezin'); wie = g; fase = 'praat'; weg = false; const o = vindt(g); zet(g, o, bel(g) ? [aanbod(R.zorgen[g], R.wijs).ja] : o === 2 ? [KORT[R.wijs][R.zorgen[g]][2], 'Hier zijn wij blij mee.'] : [...VREES[R.zorgen[g]](R)]); R.spreekt = spreker(g); R.naarJou = false; naarGezin(g); teken(); geluid.toon?.([330]); wacht = [[2.6, () => R.naarJou = true]]; }
  function terug() { wie = null; fase = 'kring'; R.spreekt = null; R.naarJou = false; wacht = []; zeg(); naarKring(); teken(); }
  function beloof(g) {
    if (!Q.beloof(R, g, R.wijs)) return; tel('belofte'); const aan = bel(g); R.stenen = [0, 1, 2, 3].map(q => Q.steen(R, q)); if (!aan) { terug(); bewaar(); return; }
    fase = 'ja'; zet(g, 2, [aanbod(R.zorgen[g], R.wijs).ja]); bal[g].e.classList.add('hop'); setTimeout(() => bal[g].e.classList.remove('hop'), 600); for (const i of vooraan(R, g).slice(0, 1)) R.wie[i].groet = 1.6; R.spreekt = spreker(g); R.naarJou = false; geluid.toon?.(); teken(); wacht = [[2.4, () => { if (fase === 'ja') terug(); }]]; bewaar();
  }
  function beslis() { fase = 'zeker'; wie = null; R.spreekt = null; zeg(); naarKring(); teken(); }
  function gaan() { fase = 'slot'; tel('beslist'); R.naarJou = true; const mooi = [...KLAAR.goed]; bal.forEach((b, g) => { const o = vindt(g); b.op = 0; b.na = .3 + g * .9; zet(g, o, [bel(g) ? KLAAR.belofte : o === 2 ? mooi.shift() : o ? KLAAR.gaat : KLAAR.slecht]); wacht.push([.3 + g * .9, () => { R.spreekt = spreker(g); if (o === 2) R.wie[spreker(g)].groet = 1.4; }]); }); geluid.toon?.(); naarKring(); teken(); }

  // ---- onderaan: wat jij zegt en kiest ----
  function teken() {
    const k = [], n = Q.opPlek(R, R.wijs).length; $('raad').hidden = false; $('raad').dataset.fase = fase;
    if (fase === 'kring') {
      const kop = el('div', '', 'rkop'), rij = el('div', '', 'rplek'); kop.append(el('h2', VRAAG)); if (R.wijs !== 'kamp') kop.append(knop('Ga kijken', () => { weg = true; tel('kijken'); vlieg(R.wijs); fase = 'weg'; teken(); }, 'rlink'));
      for (const p of R.plekken) { const b = knop('', () => plek(p)), s = el('span', '', 'rstenen'); b.append(el('b', Q.PLEKKEN[p].naam), s); for (let g = 0; g < 4; g++) if (R.stenen[g] === p) s.append(steentje(g)); b.setAttribute('aria-pressed', p === R.wijs); rij.append(b); }
      const kan = [0, 1, 2, 3].some(g => !bel(g) && Q.kanBeloven(R, g, R.wijs)) && n < Q.MAXBELOFTE, voet = el('div', '', 'rvoet'), s = el('div', '', 'rstok'); s.innerHTML = kerfstok(n); s.append(el('small', n ? `${n === 1 ? 'Eén belofte' : 'Twee beloftes'} ${PLEKKORT[R.wijs]}` : kan ? 'Tik op een gezin dat twijfelt' : 'Nog niets beloofd')); voet.append(s, knop(R.wijs === 'kamp' ? 'We blijven hier' : 'We verhuizen', beslis, 'groot')); k.push(kop, rij, voet);
    } else if (fase === 'weg') { const voet = el('div', '', 'rvoet'); voet.append(el('h2', Q.PLEKKEN[R.wijs].naam), knop('Terug naar het vuur', () => { weg = false; fase = 'kring'; naarKring(); teken(); }, 'groot')); k.push(voet); }
    else if (fase === 'praat') {
      const g = wie, z = R.zorgen[g], A = aanbod(z, R.wijs), voet = el('div', '', 'rvoet'); if (bel(g)) { k.push(el('p', `Jij beloofde: ${A.kort}, klaar ${A.klaar}.`, 'rjij')); voet.append(knop('Neem terug', () => beloof(g)), knop('Goed zo', terug, 'groot')); }
      else if (!Q.kanBeloven(R, g, R.wijs)) { k.push(el('p', vindt(g) === 2 ? `${naam(g)} zijn tevreden. Je hoeft hen niets te beloven.` : GEEN, 'rjij')); voet.append(knop('Terug', terug, 'groot')); }
      else { const vol = n >= Q.MAXBELOFTE, l = el('dl', '', 'rlijst'); k.push(el('small', 'Dit kan jij beloven', 'rsub'), el('p', A.jij, 'rjij')); for (const [a, b] of [['Klaar', A.klaar], ['Werk', A.werk], ['In ruil', A.ruil]]) l.append(el('dt', a), el('dd', b)); k.push(l); const s = el('div', '', 'rstok'); s.innerHTML = kerfstok(n); s.append(el('small', vol ? 'Je hebt er al twee gedaan' : n ? 'Nog één belofte over' : 'Je mag er twee doen')); const b = knop('Beloof het', () => beloof(g), 'groot'); b.disabled = vol; voet.append(s, knop('Nu niet', terug), b); } k.push(voet);
    } else if (fase === 'ja') { const v = el('div', '', 'rvoet'), s = el('div', '', 'rstok nieuw'); s.innerHTML = kerfstok(n); v.append(el('p', `Beloofd: ${aanbod(R.zorgen[wie], R.wijs).kort}, klaar ${aanbod(R.zorgen[wie], R.wijs).klaar}.`, 'rjij'), s); k.push(v); }
    else if (fase === 'zeker') { const q = tegen(), v = el('div', '', 'rvoet'); k.push(el('h2', R.wijs === 'kamp' ? 'We bouwen ons dorp hier. Zeker?' : `We verhuizen naar ${Q.PLEKKEN[R.wijs].naam.toLowerCase()}. Zeker?`), el('p', q.length ? `${som(q.map((g, i) => i ? laag(g) : naam(g)))} willen dit niet. Ze gaan mee, maar niet graag.` : n ? 'Iedereen doet mee. Je moet je beloftes wel houden.' : 'Iedereen doet mee.')); v.append(knop('Nog even praten', () => { fase = 'kring'; teken(); }), knop('Ja, zeker', gaan, 'groot')); k.push(v); }
    else if (fase === 'slot') { const l = Q.opPlek(R, R.wijs), v = el('div', '', 'rvoet'); k.push(el('h2', R.wijs === 'kamp' ? 'Hier komt ons dorp' : `Ons dorp komt ${PLEKKORT[R.wijs]}`)); if (l.length) { const s = el('div', '', 'rstok'); s.innerHTML = kerfstok(l.length); s.append(el('small', 'Dit heb je beloofd')); const u = el('ul', '', 'rbeloofd'); for (const b of l) { const i = el('li'), A = aanbod(b.zorg, b.plek); i.append(steentje(b.gezin), el('span', `${A.kort[0].toUpperCase()}${A.kort.slice(1)}, klaar ${A.klaar}`)); u.append(i); } k.push(s, u); } v.append(knop('Verder', () => { sluit(); klaar(R.wijs); }, 'groot')); k.push(v); }
    $('raad').replaceChildren(...k); beeld.marge(innerHeight <= 480 ? 0 : $('raad').offsetHeight + 10);
  }

  // ---- elk beeld: ballonnen op hun plaats, zonder dat ze over elkaar vallen ----
  function stap(dt) {
    if (!R || R.fase !== 'raad' || doos.hidden) return; t += dt; if (!$('blad').hidden) { doos.style.visibility = 'hidden'; return; } doos.style.visibility = ''; wacht = wacht.filter(q => (q[0] -= dt) > 0 || (q[1](), false)); const c = beeld.cam.position; R.oog = { x: c.x, z: c.z };
    const top = innerHeight < 480 ? 8 : 74, onder = innerHeight - $('raad').offsetHeight - 22, L = [], V = beeld.scherm(R.vuur.x, hoogte(R.vuur.x, R.vuur.z), R.vuur.z); for (let g = 0; g < 4; g++) {
      const b = bal[g]; b.na -= dt; const aan = !weg && b.na < 0 && (wie == null || wie === g); b.op = klem(b.op + (aan ? dt * 5 : -dt * 7), 0, 1); b.e.style.opacity = b.op; b.e.style.pointerEvents = aan ? 'auto' : 'none'; b.e.classList.toggle('ruim', wie === g); b.e.style.visibility = b.op ? '' : 'hidden'; const w = R.wie[spreker(g)], m = beeld.scherm(w.x, hoogte(w.x, w.z) + (w.zit ? 1 : 1.75), w.z), W = b.e.offsetWidth, H = b.e.offsetHeight;
      if (aan || b.op) L.push({ b, g, m, W, H, x: wie == null ? m.x + klem((m.x - V.x) / 90, -1, 1) * W * .4 : m.x, y: m.y - (m.d > V.d ? 34 : 14) }); }
    for (const q of L) { q.x = klem(q.x, q.W / 2 + 8, innerWidth - q.W / 2 - 8); q.y = klem(q.y, top + q.H, onder); }
    for (let n = 0; n < 14; n++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = (a.W + b.W) / 2 + 8 - Math.abs(a.x - b.x), dy = (a.H + b.H) / 2 + 10 - Math.abs(a.y - a.H / 2 - b.y + b.H / 2); if (dx <= 0 || dy <= 0) continue;
      if (dx < dy * 1.6) { const s = (a.x < b.x ? -1 : 1) * dx / 2; a.x += s; b.x -= s; } else { const s = (a.m.y < b.m.y ? -1 : 1) * dy / 2; a.y += s; b.y -= s; } for (const q of [a, b]) { q.x = klem(q.x, q.W / 2 + 8, innerWidth - q.W / 2 - 8); q.y = klem(q.y, top + q.H, onder); } }
    for (const q of L) { const b = q.b, k = b.op < .1 ? 1 : 1 - Math.exp(-dt * 9); b.cx += (q.x - b.cx) * k; b.voet += (q.y - b.voet) * k; b.e.style.zIndex = Math.round(b.voet); b.zet(q.m, { cx: b.cx, voet: b.voet }); }
  }
  /* tikken in de wereld: op een gezin of op een kring in het zand */
  function tik(x, y) { if (weg || fase === 'slot' || fase === 'ja') return; let wat = null, m = 55; R.wie.forEach((w, i) => { const s = beeld.scherm(w.x, hoogte(w.x, w.z) + .5, w.z), d = Math.hypot(s.x - x, s.y - y); if (d < m) { m = d; wat = () => kies(Math.floor(i / 3)); } }); R.plekken.forEach((p, i) => { const [a, b] = ringPlek(R, i, R.plekken.length), s = beeld.scherm(a, hoogte(a, b), b), d = Math.hypot(s.x - x, (s.y - y) * 2); if (d < Math.max(m, 0) || d < 80 && !wat) { m = d; wat = () => plek(p); } }); wat ? wat() : wie != null && terug(); }
  return { open, stap, tik, sluit, kies, plek, beloof, get fase() { return fase; }, get wie() { return wie; } };
}
