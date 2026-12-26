/* Vogels bekijken en zoeken. Het zoekspel hier is enkel een proef of de vogels herkenbaar zijn; het echte spel komt in het landschap. */
import { SOORT2 } from '../kern/js/jaar1/vogels/soorten2.js';
import { KENNER, PLEK, JAAR, BRON, samen } from '../kern/js/jaar1/vogels/kenner.js';
import { nieuw, slag, zweef } from '../kern/js/jaar1/vogels/houding.js';
import { maakGebaren } from '../kern/js/gebaren.js';
import { maakStudio } from './studio.js';
const $ = i => document.getElementById(i), SOORTEN = Object.keys(KENNER), klem = (v, a, b) => Math.min(b, Math.max(a, v)), meng = (a, b, t) => a + (b - a) * t, zacht = (a, b, v) => { v = klem((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const VLIEGT = ['gierzwaluw'];   // zit nooit op een tak of rots
const HOEK = { specht: .3, boomklever: .7 }, plaatjes = {};

/* ---- kleine beelden, één keer getekend ---- */
async function maakPlaatjes() {
  const doek = document.createElement('canvas'), st = maakStudio(doek, SOORT2), b = 232, h = 174; st.maat(b, h, 1);
  for (const [i, s] of SOORTEN.entries()) {
    st.proef(VLIEGT.includes(s) ? { soort: s, doe: 'zweef', az: .6, el: -.8, r: 5, fijn: 1 } : { soort: s, az: HOEK[s] ?? .4, r: 3, fijn: 1 });
    const c = plaatjes[s] = document.createElement('canvas'); c.width = b; c.height = h; c.getContext('2d').drawImage(doek, 0, 0);
    if (i % 4 === 3) { $('ladenT').textContent = `${i + 1} van ${SOORTEN.length}`; await new Promise(r => setTimeout(r)); }
  }
  st.ren.dispose(); st.ren.forceContextLoss();
}
const beeld = s => { const c = document.createElement('canvas'), p = plaatjes[s]; c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); return c; };
function tegel(s, metNaam, doe) { const k = document.createElement('button'); k.append(beeld(s)); if (metNaam) { const n = document.createElement('span'); n.textContent = KENNER[s].naam; k.append(n); } else k.setAttribute('aria-label', 'Een vogel'); k.addEventListener('click', () => doe(s, k)); return k; }

/* ---- de grote vogel ---- */
const doek = $('doek'), studio = maakStudio(doek, SOORT2);
let nu = 'putter', doe = 'zit', ver = false, blik = { kop: 0, doel: 0, k: 0, kd: 0, t: 0 }, kijk = { x: 0, y: 0, z: 0, r: 1, az: .4, el: .08 }, maat = '', stil = matchMedia('(prefers-reduced-motion:reduce)').matches;
const span = P => { const W = P.vleugel; return 2 * (W.schouder[2] + W.arm[0] + W.arm[1] + W.arm[2] + W.handlang[7] * .8) * (P.maat ?? 1); };
const vliegt = () => doe === 'vlieg' || VLIEGT.includes(nu), basis = () => { const P = SOORT2[nu], L = studio.lang(P); return (vliegt() ? Math.max(3.4 * span(P), 5 * L) : 3.5 * L) * Math.max(1, 1.15 / studio.cam.aspect); };
function kader() { const v = vliegt(); Object.assign(kijk, { x: 0, y: 0, z: 0, r: basis() * (ver ? 4.5 : 1), az: v ? .7 : HOEK[nu] ?? .4, el: v ? .3 : .08 }); }
maakGebaren(doek, { cam: studio.cam, wijze: 'ding', min: .05, max: 60, elMin: -1.3, elMax: 1.4, stand: () => kijk, zet(s) { const r = basis(), v = vliegt(); Object.assign(kijk, s); kijk.r = klem(kijk.r, r * .22, r * 8); if (!v) kijk.el = klem(kijk.el, ['zwem', 'water', 'grond'].includes(SOORT2[nu].zit) ? .03 : -.35, 1.4); for (const k of ['x', 'y', 'z']) kijk[k] = klem(kijk[k], -r * .3, r * .3); } });
function frame(ms) {
  requestAnimationFrame(frame); const b = doek.clientWidth, H = doek.clientHeight, m = b + 'x' + H; if (!b || document.hidden) return; if (m !== maat) { const eerst = !maat; maat = m; studio.maat(b, H, Math.min(devicePixelRatio, 2)); studio.cam.updateProjectionMatrix(); if (eerst) kader(); }
  const t = ms / 1000, P = SOORT2[nu], s = P.maat ?? 1, L = studio.lang(P), S = P.stand, h = Object.assign(nieuw(), { nek: S.nek, kantel: S.kantel, kopK: S.kop ?? 0, staartK: S.staart ?? .02, kort: 1 });
  if (vliegt()) {
    Object.assign(h, { vouw: 0, been: 0, nek: 0, kort: 0, kantel: .05, staartK: 0, waaier: .25 }); const f = t * Math.min(P.slag, 9), g = P.glij >= .5 ? zacht(.35, .5, Math.sin(t * .55) * .5 + .5) : 0;   // snelle slagen vertraagd, zodat je de vleugel kan zien
    slag(h, stil ? .1 : f % 1, .75); const w = { ...h }; if (g) { zweef(h); for (const k of ['e', 'el', 'eh', 'buig', 'tip', 'tw', 'pijl']) h[k] = meng(w[k], h[k], g); } h.y = 1 + (stil ? 0 : Math.sin(f * 6.283 + 1) * .02 * L * (1 - g)); studio.plek.zet('lucht', P, s);
  } else {
    if (!stil) { if (t > blik.t) { blik.t = t + .7 + Math.random() * 2.4; blik.doel = (Math.random() - .5) * (P.zit === 'stam' ? .7 : 1.9); blik.kd = (Math.random() - .5) * .25; } blik.kop = meng(blik.kop, blik.doel, .2); blik.k = meng(blik.k, blik.kd, .2); } else blik.kop = blik.k = 0;
    h.kopY = blik.kop; h.kopK += blik.k; h.kantel += stil ? 0 : Math.sin(t * 2.4) * .012; if (P.wipstaart || nu === 'kwik') h.staartK += .35 * Math.max(0, Math.sin(t * 5)) ** 6;
    if (doe === 'zing') { const z = Math.sin(t * .9) > -.55 ? 1 : 0; Object.assign(h, { bek: z * (.35 + .65 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5.1))), nek: h.nek + .2, kopK: h.kopK + .22, kopY: blik.kop * .3, kort: .4 }); }
    const w = P.zit ?? 'tak'; studio.zitOp(h, P, s, w, studio.plek.zet(w, P, s));
  }
  const o = studio.oog, laag = vliegt() ? 1 : h.y; Object.assign(o, { x: h.x * .5 + kijk.x, y: laag + kijk.y, z: kijk.z, r: kijk.r, az: kijk.az, el: kijk.el }); studio.licht(0, laag, 0, L * 2); studio.teken(nu, P, h, s, kijk.r > basis() * 3.2 ? 1 : 0);
}

/* ---- het paneel ---- */
const druk = (el, aan) => el.setAttribute('aria-pressed', aan);
function toon(s, scrol = true) {
  nu = s; const K = KENNER[s]; if (VLIEGT.includes(s)) doe = 'vlieg'; $('naam').textContent = K.naam; $('waar').textContent = `${K.waar.map((p, i) => i ? PLEK[p].toLowerCase() : PLEK[p]).join(', ')}. ${JAAR[K.jaar]}.${K.nota ? ' ' + K.nota + '.' : ''}`;
  $('kenmerken').replaceChildren(...K.kijk.map(z => { const li = document.createElement('li'); li.textContent = z; return li; })); $('lijkt').replaceChildren(...K.lijkt.map(q => tegel(q, true, toon)));
  $('bron').replaceChildren('Nagelezen op: ', ...BRON[s].flatMap((u, i) => { const l = document.createElement('a'); l.href = u; l.target = '_blank'; l.rel = 'noopener'; l.textContent = u.includes('wikipedia') ? 'Wikipedia' : u.includes('naturalis') ? 'Naturalis' : u.includes('rspb') ? 'RSPB' : new URL(u).hostname; return i ? [', ', l] : [l]; }));
  const lijst = zichtbaar(); $('telling').textContent = `${Math.max(1, lijst.indexOf(s) + 1)} van ${lijst.length}`; for (const k of $('alles').children) k.toggleAttribute('aria-current', k.dataset.s === s); knoppen(); kader(); if (scrol) $('fiche').scrollTop = 0; studio.ruim(s); history.replaceState(null, '', '#' + s);
}
const zichtbaar = () => SOORTEN.filter(s => !$('plek').value || KENNER[s].waar.includes($('plek').value));
const knoppen = () => { for (const k of $('doe').children) { druk(k, k.dataset.doe === doe); k.disabled = VLIEGT.includes(nu) && k.dataset.doe !== 'vlieg'; } druk($('ver'), ver); };
function lijst() { $('alles').replaceChildren(...zichtbaar().map(s => { const k = tegel(s, true, toon); k.dataset.s = s; return k; })); }
const stap = d => { const l = zichtbaar(), i = l.indexOf(nu); toon(l[(i + d + l.length) % l.length]); };

/* ---- zoeken ---- */
let vraag = null, gehad = [];
function nieuweVraag() {
  const over = SOORTEN.filter(s => !gehad.includes(s)); if (!over.length) gehad = []; const doel = (over.length ? over : SOORTEN)[Math.floor(Math.random() * (over.length || SOORTEN.length))]; gehad.push(doel); vraag = { doel, klaar: false, mis: 0, ...samen(doel, 6) };
  $('plekT').textContent = PLEK[vraag.plek]; $('vraagT').textContent = `Zoek: ${KENNER[doel].naam}`; $('uitslag').textContent = ''; $('volgende').hidden = true; $('vraag').scrollTop = 0;
  $('keuze').replaceChildren(...vraag.vogels.map((s, i) => { const k = tegel(s, false, kies); k.setAttribute('aria-label', 'Vogel ' + (i + 1)); return k; })); nu = vraag.vogels.find(s => s !== doel); doe = VLIEGT.includes(nu) ? 'vlieg' : 'zit'; knoppen(); kader();
}
function kies(s, k) {
  nu = s; doe = VLIEGT.includes(s) ? 'vlieg' : 'zit'; knoppen(); kader(); studio.ruim(s); if (vraag.klaar) return; const K = KENNER[vraag.doel];
  if (s === vraag.doel) { vraag.klaar = true; k.classList.add('goed'); $('uitslag').textContent = `Juist, dat is de ${K.naam.replace(/ \(.*/, '').toLowerCase()}. ${K.kijk[0]}.`; for (const [i, q] of [...$('keuze').children].entries()) { const n = document.createElement('span'); n.textContent = KENNER[vraag.vogels[i]].naam; q.append(n); q.classList.add('klaar'); } $('volgende').hidden = false; }
  else { k.classList.add('fout'); $('uitslag').textContent = `Dit is een andere vogel. Let op: ${K.kijk[Math.min(vraag.mis++, K.kijk.length - 1)].replace(/^./, c => c.toLowerCase())}.`; }
}
function stand(z) { druk($('zoek'), z); druk($('kijk'), !z); $('vraag').hidden = !z; $('fiche').hidden = z; for (const i of ['terug', 'verder', 'telling']) $(i).style.visibility = z ? 'hidden' : ''; if (z) nieuweVraag(); else toon(nu); }

for (const [k, n] of [['', 'Overal'], ...Object.entries(PLEK)]) $('plek').append(new Option(n, k));
$('plek').addEventListener('change', () => { lijst(); const l = zichtbaar(); toon(l.includes(nu) ? nu : l[0], false); });
$('doe').addEventListener('click', e => { const d = e.target.dataset.doe; if (d) { doe = d; knoppen(); kader(); } }); $('ver').addEventListener('click', () => { ver = !ver; knoppen(); kader(); });
$('terug').addEventListener('click', () => stap(-1)); $('verder').addEventListener('click', () => stap(1)); $('kijk').addEventListener('click', () => stand(false)); $('zoek').addEventListener('click', () => stand(true)); $('volgende').addEventListener('click', nieuweVraag);
addEventListener('keydown', e => { if ($('fiche').hidden || e.target.matches('select')) return; if (e.key === 'ArrowLeft') stap(-1); if (e.key === 'ArrowRight') stap(1); });
addEventListener('hashchange', () => { const s = location.hash.slice(1); if (KENNER[s] && s !== nu && !$('fiche').hidden) toon(s); });
await maakPlaatjes(); lijst(); toon(KENNER[location.hash.slice(1)] ? location.hash.slice(1) : 'putter'); requestAnimationFrame(frame); $('laden').remove(); window.__klaar = true;
