// De raad in de wereld. Vier gezinnen zitten rond het vuur en zeggen zelf wat ze vinden. De speler zit mee in de kring.
// Zelfde afspraken als het stappenplan (kern/js/werk/bord.js): rood = nog niet goed, blauw = hier kan jij iets, groen = in orde. Eén strook zegt in één zin wat je nu doet. Wie niet wil: ten hoogste één gezin.
// 1 Nog geen plek gekozen: elk gezin zegt wat het wil. Onderaan staan de plekken, met per gezin een gezicht en zijn steen: zo zie je in één blik waar wie zou meedoen.
// 2 Plek gekozen: elk gezin reageert. Wie niet meedoet of twijfelt, krijgt een blauwe knop die zegt wat je belooft. Het paneel zegt wat het kost, wanneer het klaar is en wat je ervoor krijgt.
// 3 Beloof je iets, dan antwoorden ze meteen en verlegt iemand van het gezin de steen in de kring. Hoogstens twee beloftes per plek.
// 4 Willen twee gezinnen niet, dan zegt de raad nee: eerst iets beloven of een andere plek kiezen (raadOordeel in jaar.js).
// 5 Beslis je, dan zegt elk gezin nog wat het ervan vindt. Wie niet wou, staat op van het vuur. Had dat gezin het al slecht, dan vertrekt het met de boot; dat staat er vooraf bij.
import * as Q from './jaar.js';
import { WENS, KORT, VREES, KLAAR, VRAAG, GEEN, aanbod, NEE, BOOT, knopWoord } from './raadwoorden.js';
import { mensen, hier } from './welzijn.js';
import { legStenen, vrijeKant, vooraan, STEENKLEUR } from './raadregels.js';
import { maakBallon } from './ballon.js';
import { hoogte } from './land.js';

const $ = id => document.getElementById(id), klem = (v, a, b) => v < a ? a : v > b ? b : v, el = (n, t, k) => { const e = document.createElement(n); if (t) e.textContent = t; if (k) e.className = k; return e; };
const knop = (t, doe, k) => { const b = el('button', t, k); b.onclick = doe; return b; }, svg = (k, d, v = '0 0 24 24') => `<svg class="${k}" viewBox="${v}" aria-hidden="true">${d}</svg>`;
const kleur = g => '#' + STEENKLEUR[g].toString(16).padStart(6, '0'), TEKEN = ['<path d="M4 12c3-4 8-5 12-1l4-3v8l-4-3c-4 4-9 3-12-1zM8 11.500v.100"/>', '<path d="M8 21V8a4 4 0 0 1 8 0v2.500M8 8h3"/>', '<path d="M12 21V9M6 4h10l3 4H6z"/>', '<path d="M12 20c-7-6-5-13 0-16 5 3 7 10 0 16zM12 20V9"/>']; // vis, herdersstaf, hamer, blad
const steentje = g => { const e = el('i', '', 'steentje'); e.style.background = kleur(g); e.style.color = g === 1 || g === 3 ? '#2b2a28' : '#fff'; e.innerHTML = svg('', TEKEN[g]); return e; };
const gezicht = o => svg('gezicht g' + o, `<circle cx="12" cy="12" r="10.500"/><path d="${['M7.500 16.500q4.500-4 9 0', 'M7.500 15.300h9', 'M7.500 14q4.500 5 9 0'][o]}M8.500 9v.100M15.500 9v.100"/>`);
const PLEKZIN = { kamp: 'ons kamp', dal: 'bij de beek', rug: 'hoog en droog' }, WANNEER = { Oogsttijd: 'juni', 'Droge tijd': 'augustus', Zaaitijd: 'oktober', Wintertijd: 'december' }, tijdig = A => `Klaar ${A.klaar}, in ${WANNEER[A.klaar.slice(8)]}`;
const PLEKKORT = { kamp: 'hier', dal: 'in het dal', rug: 'op de heuvel' }, som = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} en ${l.at(-1)}`;

export function maakRaadkring({ beeld, geluid, tel, vlieg, klaar, bewaar }) {
  let R, wie = null, fase = 'kring', t = 0, klok = 0, wacht = [], weg = false; const doos = el('div'), bal = [0, 1, 2, 3].map(g => { const e = el('button', '', 'rb'), p = el('p'); const doe = el('span', 'Beloof iets', 'rdoe'); e.append(steentje(g), p, doe); doos.append(e); e.onclick = () => kies(g); return { e, p, doe, zet: maakBallon(e), cx: 0, voet: 0, op: 0, na: 0 }; }); doos.id = 'raadbal'; document.body.append(doos);
  const naam = g => Q.GEZINNEN[g].naam, laag = g => 'de' + naam(g).slice(2), bel = (g, p = R.wijs) => R.beloftes.some(b => b.gezin === g && b.plek === p), oordeel = (g, p) => bel(g, p) ? 2 : Q.past(R, p, R.zorgen[g]), vindt = g => R.wijs ? oordeel(g, R.wijs) : null, kan = g => !!R.wijs && !bel(g) && Q.kanBeloven(R, g, R.wijs) && Q.opPlek(R, R.wijs).length < Q.MAXBELOFTE, spreker = g => vooraan(R, g)[0], smal = () => innerWidth < 600 || innerHeight < 480;
  const er = () => [0, 1, 2, 3].filter(g => hier(R).includes(g)) /* wie al vertrokken is, zit niet meer in de kring */, waarSteen = () => [0, 1, 2, 3].map(g => !hier(R).includes(g) ? null : vindt(g) === 2 ? 'in' : 'thuis');
  const raad = () => Q.raadOordeel(R, R.wijs), waaromBoot = g => BOOT[R.welzijn.reden[g]] || BOOT.nat;
  function open(r) {
    R = r; R.raadUit = null; if (!R.beloftes.length) R.wijs = null;  fase = 'kring'; wie = null; weg = false; t = 0; wacht = []; R.stenen = waarSteen(); document.body.classList.add('raadt'); doos.hidden = false; $('raad').className = 'kring';
    if (R.raadHoek == null) { const w = beeld.stand?.(R, R.vuur.x, R.vuur.z, 'kring')?.yaw ?? beeld.uitzicht(R, R.vuur.x, R.vuur.z, 17, 'dal', -.05); R.raadHoek = vrijeKant(R, w, beeld.hinder(R, R.vuur.x, R.vuur.z, 17, w, .5, 1)); legStenen(R); } bal.forEach((b, g) => { b.op = 0; b.na = .8 + g * .55; }); zeg(); naarKring(true); teken();
  }
  function sluit() { doos.hidden = $('raad').hidden = true; document.body.classList.remove('raadt'); $('raad').className = ''; R.spreekt = null; R.naarJou = false; }
  function naarKring(eerst) { const h = R.raadHoek, d = 1.1; beeld.naar(R.vuur.x + Math.sin(h) * d, R.vuur.z + Math.cos(h) * d, innerWidth < innerHeight ? 19 : 15.5, h, .5); beeld.K.dkantel = .24; /* iets van boven: zo staat er geen tent, struik of tak voor de kring */ if (eerst) beeld.K.traag = true; }
  function naarGezin(g) { const w = R.wie[spreker(g)], h = R.raadHoek, zij = klem((w.x - R.vuur.x) * Math.cos(h) - (w.z - R.vuur.z) * Math.sin(h), -3, 3); beeld.naar(R.vuur.x + (w.x - R.vuur.x) * .8, R.vuur.z + (w.z - R.vuur.z) * .8, innerWidth < innerHeight ? 9.5 : 8.5, h - zij * .09, .6); }
  /* de ballonnen vullen: enkel de tekst en het gezicht, de plaats volgt elk beeld */
  function zet(g, o, regels) { const b = bal[g]; b.p.style.width = ''; b.p.replaceChildren(el('small', naam(g)), ...regels.map((r, i) => el(i && regels.length > 1 ? 'b' : 'span', r))); b.e.querySelector('.gezicht')?.remove(); if (o != null) b.p.insertAdjacentHTML('beforebegin', gezicht(o)); b.e.dataset.o = o ?? ''; b.doe.hidden = wie === g || fase !== 'kring' || !kan(g) || o === 1 && raad().tegen.some(kan); /* eerst wie niet wil, dan pas wie twijfelt */ if (!b.doe.hidden) b.doe.textContent = `Beloof ${knopWoord(R.zorgen[g], R.wijs)}`; b.e.classList.toggle('ruim', wie === g); const r = document.createRange(); r.selectNodeContents(b.p); b.p.style.width = Math.ceil(r.getBoundingClientRect().width + 1) + 'px'; /* geen lege ruimte naast een afgebroken regel */ b.e.setAttribute('aria-label', `${naam(g)}: ${regels.join(' ')}`); }
  function zeg() { for (const g of er()) { const o = vindt(g); zet(g, o, [o == null ? WENS[R.zorgen[g]] : bel(g) ? `Jij belooft ${aanbod(R.zorgen[g], R.wijs).kort}.` : KORT[R.wijs][R.zorgen[g]][o]]); } }
  function plek(p) { if (R.wijs !== p) tel(p); R.wijs = p; wie = null; fase = 'kring'; weg = false; R.stenen = waarSteen(); bal.forEach((b, g) => { b.op = 0; b.na = .15 + g * .28; }); R.spreekt = null; R.naarJou = false; zeg(); naarKring(); teken(); geluid.tik?.(4, true); }
  function kies(g) { if (fase === 'slot' || fase === 'zeker' || !er().includes(g)) return; if (wie === g) return terug(); tel('gezin'); wie = g; fase = 'praat'; weg = false; const o = vindt(g); zet(g, o, bel(g) ? [aanbod(R.zorgen[g], R.wijs).ja] : o == null ? [...VREES[R.zorgen[g]](R)] : o === 2 ? [KORT[R.wijs][R.zorgen[g]][2], 'Hier zijn wij blij mee.'] : [...VREES[R.zorgen[g]](R)]); R.spreekt = spreker(g); R.naarJou = false; naarGezin(g); teken(); geluid.toon?.([330]); wacht = [[2.6, () => R.naarJou = true]]; }
  function terug() { wie = null; fase = 'kring'; R.spreekt = null; R.naarJou = false; wacht = []; zeg(); naarKring(); teken(); }
  function beloof(g) {
    if (!Q.beloof(R, g, R.wijs)) return; tel('belofte'); const aan = bel(g); R.stenen = waarSteen(); if (!aan) { terug(); bewaar(); return; }
    fase = 'ja'; zet(g, 2, [aanbod(R.zorgen[g], R.wijs).ja]); bal[g].e.classList.add('hop'); setTimeout(() => bal[g].e.classList.remove('hop'), 600); for (const i of vooraan(R, g).slice(0, 1)) R.wie[i].groet = 1.6; R.spreekt = spreker(g); R.naarJou = false; geluid.toon?.(); teken(); wacht = [[2.4, () => { if (fase === 'ja') terug(); }]]; bewaar();
  }
  function beslis() { fase = 'zeker'; wie = null; R.spreekt = null; zeg(); naarKring(); teken(); }
  function gaan() { fase = 'slot'; tel('beslist'); R.naarJou = true; const mooi = [...KLAAR.goed], O = raad(); er().forEach((g, n) => { const b = bal[g], o = vindt(g); b.op = 0; b.na = .3 + n * .9; zet(g, o, [bel(g) ? KLAAR.belofte : o === 2 ? mooi.shift() : o ? KLAAR.gaat : O.boot.includes(g) ? KLAAR.boot : KLAAR.slecht]); wacht.push([.3 + n * .9, () => { R.spreekt = spreker(g); if (o === 2) R.wie[spreker(g)].groet = 1.4; }]); }); if (O.tegen.length) wacht.push([5.4, () => { R.spreekt = null; R.raadUit = Object.fromEntries(O.tegen.map(g => [g, O.boot.includes(g) ? 'boot' : 'apart'])); }]); geluid.toon?.(); naarKring(); teken(); }

  // ---- onderaan: wat jij zegt en kiest ----
  const strook = (staat, label, zin, doe) => { const b = el(doe ? 'button' : 'p', '', `rstrook ${staat}`); b.append(el('small', label), el('span', zin)); if (doe) { b.append(el('i', '›')); b.onclick = doe; } return b; };
  /* in één zin: hoe staat het ervoor op deze plek, en wat kan je nu doen */
  function stand() {
    if (!R.wijs) return strook('moet', 'Kies nu', VRAAG); const O = raad(), nee = O.tegen, half = er().filter(g => vindt(g) === 1), over = Q.MAXBELOFTE - Q.opPlek(R, R.wijs).length, eerst = [...nee, ...half].find(kan);
    if (!nee.length && !half.length) return strook('klaar', 'In orde', 'Alle gezinnen doen mee'); const wat = nee.length ? nee.length > 1 ? `${nee.length} gezinnen willen niet` : `${naam(nee[0])} willen niet` : half.length > 1 ? `${half.length} gezinnen twijfelen` : `${naam(half[0])} twijfelen`, helpt = eerst == null ? wat : `${wat}. Een belofte helpt.`;
    if (O.nee && !O.kan) return strook('moet', 'Gaat niet', NEE.nooit); if (O.nee) return strook('moet', 'Nog niet', helpt);
    return eerst == null ? strook(nee.length ? 'moet' : 'stil', over ? nee.length ? 'Let op' : 'Mag ook' : 'Beloftes op', wat) : strook('stil', 'Tip', helpt);
  }
  const rij = (icoon, k, titel, ...zinnen) => { const l = el('li', '', k), p = el('p'); l.innerHTML = svg('', icoon); p.append(el('b', titel), ...zinnen.filter(Boolean).map(z => el('span', z))); l.append(p); return l; };
  const belofte = () => { const u = el('ul', '', 'rlijst'); for (const b of Q.opPlek(R, R.wijs)) { const A = aanbod(b.zorg, b.plek); u.append(rij(TIJD, 'kost', `${A.kort[0].toUpperCase()}${A.kort.slice(1)}`, `Voor ${laag(b.gezin)}. ${A.werk.split(',')[0]}, klaar in ${WANNEER[A.klaar.slice(8)]}.`)); } return u; };
  const MENSEN = '<circle cx="9" cy="7" r="3"/><path d="M3.500 20v-4a5.500 5.500 0 0 1 11 0v4M16 5a3 3 0 0 1 0 5.600M17 13a5 5 0 0 1 3.500 4.500V20"/>', TIJD = '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', BOOTJE = '<path d="M3 15h18l-3 5H6zM12 15V4l6 8h-6"/>', VINK = '<path d="M5 12.500l4.500 4.500L19 7.500"/>';
  function teken() {
    const k = [], n = R.wijs ? Q.opPlek(R, R.wijs).length : 0; $('raad').hidden = false; $('raad').dataset.fase = fase;
    if (fase === 'kring') {
      const balk = el('div', '', 'rbalk'), plekken = el('div', '', 'rplek');
      for (const p of Q.plekken(R)) { const b = knop('', () => plek(p)), s = el('span', '', 'rgez'), l = er().map(g => oordeel(g, p)); for (const o of [2, 1, 0]) { const n = l.filter(q => q === o).length, u = el('span'); if (!n) continue; u.innerHTML = gezicht(o); u.append(el('b', String(n))); s.append(u); } /* tellen in plaats van elk gezin apart: wie het is, zeggen de ballonnen */ b.append(el('b', Q.PLEKKEN[p].naam), el('small', PLEKZIN[p]), s); b.setAttribute('aria-label', `${Q.PLEKKEN[p].naam}: ${l.filter(o => o === 2).length} van ${l.length} gezinnen doen mee, ${l.filter(o => !o).length} willen niet`); b.setAttribute('aria-pressed', p === R.wijs); plekken.append(b); }
      const nee = R.wijs && raad().nee, ga = knop(nee ? NEE.knop : !R.wijs ? 'Kies eerst een plek' : { kamp: 'Hier blijven', dal: 'Naar het dal', rug: 'Naar de heuvel' }[R.wijs], beslis, 'groot'); ga.disabled = !R.wijs || nee; balk.append(plekken, ga); const boven = el('div', '', 'rboven'); boven.append(stand()); if (R.wijs && R.wijs !== 'kamp') boven.append(knop('Bekijk de plek', () => { weg = true; tel('kijken'); vlieg(R.wijs); fase = 'weg'; teken(); }, 'rkijk')); k.push(boven, balk);
    } else if (fase === 'weg') { const balk = el('div', '', 'rbalk los'); balk.append(el('h2', Q.PLEKKEN[R.wijs].naam), knop('Terug naar het vuur', () => { weg = false; fase = 'kring'; naarKring(); teken(); }, 'groot')); k.push(balk); }
    else {
      const blad = el('div', '', 'rblad'), voet = el('div', '', 'rvoet'); k.push(blad);
      if (fase === 'praat') {
        const g = wie, A = R.wijs && aanbod(R.zorgen[g], R.wijs), o = vindt(g);
        if (bel(g)) { blad.append(el('h2', `Beloofd aan ${laag(g)}`), el('p', A.jij, 'rjij')); const l = el('ul', '', 'rlijst'); l.append(rij(TIJD, 'kost', tijdig(A))); blad.append(l); voet.append(knop('Neem terug', () => beloof(g)), knop('Goed zo', terug, 'groot')); }
        else if (o == null || !Q.kanBeloven(R, g, R.wijs)) { blad.append(el('h2', o == null ? 'Kies een plek. Dan zeggen zij of het goed is.' : o === 2 ? `${naam(g)} doen mee` : `${naam(g)} twijfelen`)); if (o != null) blad.append(el('p', o === 2 ? 'Je hoeft hen niets te beloven.' : GEEN)); voet.append(knop('Terug', terug, 'groot')); }
        else {
          const vol = n >= Q.MAXBELOFTE, l = el('ul', '', 'rlijst'), s = el('p', '', 'rstok'); blad.append(el('small', `Beloof je dit aan ${laag(g)}?`, 'rsub'), el('p', A.jij, 'rjij')); l.append(rij(MENSEN, 'kost', 'Dit kost het', `${A.werk.replace(' mensen', ` van onze ${mensen(R)} mensen`)}.`), rij(TIJD, 'kost', tijdig(A)), rij(VINK, 'krijg', `Dan doen ${laag(g)} mee`, A.ruil)); { const O = raad(); if (O.boot.includes(g) && !O.nee) l.append(rij(BOOTJE, 'pas', 'Beloof je niets?', `Dan vertrekken ze met de boot. ${waaromBoot(g)}`)); } blad.append(l);
          s.append(el('span', vol ? `Je gaf al ${Q.MAXBELOFTE} beloftes voor deze plek. Neem er eerst een terug.` : n ? 'Je mag hier nog 1 belofte geven.' : `Je mag hier nog ${Q.MAXBELOFTE} beloftes geven.`)); blad.append(s); const b = knop('Beloof dit', () => beloof(g), 'groot'); b.disabled = vol; voet.append(knop('Nu niet', terug), b);
        }
      } else if (fase === 'ja') { const s = el('p', '', 'rstok nieuw'); s.append(el('span', n < Q.MAXBELOFTE ? `Nog ${Q.MAXBELOFTE - n} belofte over` : 'Je beloftes zijn op')); blad.append(el('h2', `${naam(wie)} doen nu mee`), s); }
      else if (fase === 'zeker') { const O = raad(), q = O.tegen; blad.append(el('h2', R.wijs === 'kamp' ? 'Hier bouwen we ons dorp. Zeker?' : `We verhuizen naar ${Q.PLEKKEN[R.wijs].naam.toLowerCase()}. Zeker?`)); if (q.length) blad.append(strook('moet', 'Let op', O.boot.length ? `${naam(q[0])} willen niet. ${waaromBoot(q[0])} Ze vertrekken met de boot.` : `${naam(q[0])} willen niet. Ze gaan mee, maar niet graag.`)); if (n) blad.append(el('small', 'Dit heb je beloofd', 'rsub'), belofte()); if (!q.length && !n) blad.append(el('p', 'Niemand is tegen.')); voet.append(knop('Nog even praten', () => { fase = 'kring'; zeg(); teken(); }), knop('Ja, zeker', gaan, 'groot')); }
      else if (fase === 'slot') { blad.append(el('h2', R.wijs === 'kamp' ? 'Hier komt ons dorp' : `Ons dorp komt ${PLEKKORT[R.wijs]}`)); if (n) blad.append(el('p', 'Volgend jaar doen we eerst wat je beloofde.')); { const O = raad(); if (O.tegen.length) blad.append(el('p', O.boot.length ? `${naam(O.boot[0])} vertrekken met de boot.` : `${naam(O.tegen[0])} gaan mee, maar niet graag.`)); } voet.append(knop('Verder', () => { sluit(); klaar(R.wijs); }, 'groot')); }
      if (voet.children.length) blad.append(voet);
    }
    $('raad').replaceChildren(...k); beeld.marge(innerHeight <= 480 ? 0 : $('raad').offsetHeight + 10);
  }

  // ---- elk beeld: ballonnen op hun plaats, zonder dat ze over elkaar vallen ----
  const hoger = g => g === 1 || g === 2; // zij zitten achteraan: hun ballon komt altijd boven die van de gezinnen vooraan
  function stap(dt) {
    if (!R || R.fase !== 'raad' || doos.hidden) return; t += dt; if (!$('blad').hidden) { doos.style.visibility = 'hidden'; return; } doos.style.visibility = ''; wacht = wacht.filter(q => (q[0] -= dt) > 0 || (q[1](), false)); const c = beeld.cam.position; R.oog = { x: c.x, z: c.z };
    const top = innerHeight < 480 ? 8 : 74, naast = innerHeight <= 480 && !!$('raad').querySelector('.rblad'), rechts = naast ? $('raad').getBoundingClientRect().left : innerWidth, onder = naast ? innerHeight - 12 : innerHeight - $('raad').offsetHeight - 22, L = [], V = beeld.scherm(R.vuur.x, hoogte(R.vuur.x, R.vuur.z), R.vuur.z); for (const b of bal) b.e.style.visibility = 'hidden'; for (const g of er()) {
      const b = bal[g]; b.na -= dt; const aan = !weg && b.na < 0 && (wie == null || wie === g) && !R.raadUit?.[g] /* wie opstaat en weggaat, heeft genoeg gezegd */; b.op = klem(b.op + (aan ? dt * 5 : -dt * 7), 0, 1); b.e.style.opacity = b.op; b.e.style.pointerEvents = aan ? 'auto' : 'none'; b.e.classList.toggle('ruim', wie === g); b.e.style.visibility = b.op ? '' : 'hidden'; const w = R.wie[spreker(g)], h = beeld.kop?.(w), m = h ? beeld.scherm(...h) : beeld.scherm(w.x, hoogte(w.x, w.z) + (w.zit ? 1 : 1.75), w.z), W = b.e.offsetWidth, H = b.e.offsetHeight;
      if (aan || b.op) L.push({ b, g, m, W, H, x: wie == null ? m.x + klem((m.x - V.x) / 90, -1, 1) * W * .4 : m.x, y: m.y - (m.d > V.d ? 40 : 24) }); }
    for (const q of L) { q.x = klem(q.x, q.W / 2 + 8, rechts - q.W / 2 - 8); q.y = klem(q.y, top + q.H, onder); }
    for (let n = 0; n < 14; n++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = (a.W + b.W) / 2 + 8 - Math.abs(a.x - b.x), dy = (a.H + b.H) / 2 + 10 - Math.abs(a.y - a.H / 2 - b.y + b.H / 2); if (dx <= 0 || dy <= 0) continue;
      if (dx < dy * 1.6) { const s = (a.x < b.x ? -1 : 1) * dx / 2; a.x += s; b.x -= s; } else { const s = (hoger(a.g) === hoger(b.g) ? a.g < b.g : hoger(a.g)) ? -dy / 2 : dy / 2; a.y += s; b.y -= s; } for (const q of [a, b]) { q.x = klem(q.x, q.W / 2 + 8, rechts - q.W / 2 - 8); q.y = klem(q.y, top + q.H, onder); } }
    if (innerWidth < 600 && wie == null) for (const [ver, voor, kant] of [[1, 0, 0], [2, 3, 1]]) { /* smal scherm: twee vaste kolommen, het gezin achteraan boven dat vooraan. Zo bedekt nooit een ballon een andere */
      const a = L.find(q => q.g === ver), b = L.find(q => q.g === voor), half = innerWidth / 2; for (const q of [a, b]) if (q) q.x = kant ? Math.max(half + 4 + q.W / 2, Math.min(q.x, innerWidth - 8 - q.W / 2)) : Math.min(half - 4 - q.W / 2, Math.max(q.x, 8 + q.W / 2));
      if (a && b) { b.y = klem(b.y, top + a.H + 10 + b.H, onder); a.y = klem(a.y, top + a.H, b.y - b.H - 10); } }
    for (const q of L) { const b = q.b, k = b.op < .1 || innerWidth < 600 && L.some(o => o.b.op < 1) /* terwijl er nog een bij komt, meteen opschuiven */ ? 1 : 1 - Math.exp(-dt * 9); b.cx += (q.x - b.cx) * k; b.voet += (q.y - b.voet) * k; b.e.style.zIndex = Math.round(b.voet); b.zet(q.m, { cx: b.cx, voet: b.voet }); }
  }
  /* tikken in de wereld: op een gezin of op een kring in het zand */
  function tik(x, y) { if (weg || fase === 'slot' || fase === 'ja') return; let wat = null, m = 55; R.wie.forEach((w, i) => { const s = beeld.scherm(w.x, hoogte(w.x, w.z) + .5, w.z), d = Math.hypot(s.x - x, s.y - y); if (d < m) { m = d; wat = () => kies(Math.floor(i / 3)); } }); wat ? wat() : wie != null && terug(); }
  return { open, stap, tik, sluit, kies, plek, beloof, get fase() { return fase; }, get wie() { return wie; } };
}
