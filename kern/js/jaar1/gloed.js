/* Jaar 1: wat je kan aanklikken, licht op. Eén beeldtaal met twee sterktes:
     zacht = dit kan je aanklikken: onder de muis, of onder je vinger op een telefoon
     rustig ademend = dit moet je aanklikken: het blijft oplichten tot het gebeurd is
   Zonder muis glanst er af en toe één ding even op in de buurt van waar je kijkt, zodat je weet dat het kan.
   Wat moet, krijgt ook een klein zacht schijnsel dat boven gras en takken uitkomt, want een vondst kan achter een boom liggen.
   Het licht zelf zit in de laatste beeldstap (GLOED in lucht.js) en valt dus op het ding én op de grond eronder; er komt niets bij in de wereld zelf.
   maakGloed({ beeld, doek }) geeft { zet(id, { x, y, z, r }), weg(id), stap(R, dt) }: zet() is voor wat moet. */
import { GLOED } from '../lucht.js';
import { hoogte, BOMEN } from '../../../ronde/js/land.js';
import { SOORTEN, isLijn, erin, langs, maat, midden } from '../../../ronde/js/kamp.js';
import { plekVan } from '../../../ronde/js/speuren.js';
const N = GLOED.uGl.value.length, muis = matchMedia('(hover:hover) and (pointer:fine)').matches;
export function maakGloed({ beeld, doek }) {
  const P = new Map(); let px = null, vinger = 0, tijd = 0, wacht = 5, glans = null, zoekT = 0, laatste = '';
  const opDoek = e => { const r = doek.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  doek.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') px = e.buttons ? null : opDoek(e); }); doek.addEventListener('pointerleave', () => { px = null; });
  doek.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { px = opDoek(e); vinger = .9; zoekT = 0; } wacht = 9; });
  /* wat er onder dit punt ligt, met dezelfde maten als het tikken in scherm.js */
  function onder(R, x, y) { let b = null; const kies = (id, q, d, m) => { if (d < m && (!b || d / m < b.d)) b = { id, q, d: d / m }; }, op = (a, h, c) => { const s = beeld.scherm(a, h, c); return s.voor ? { d: Math.hypot(s.x - x, s.y - y), ver: s.d } : { d: 1e9, ver: 1 }; };
    if (R.fase === 'kiezen') { for (const t of BOMEN) { const s = op(t.x, hoogte(t.x, t.z) + 4, t.z); kies('b' + t.id, boom(t), s.d, 90); } return b; }
    if (R.fase === 'dagmars') return null;
    for (const [id, v] of R.actief) { const s = op(v.x, v.y + .6, v.z); kies('v' + id, vonds(v), s.d, Math.min(90, Math.max(26, 1000 / s.ver))); } if (b) return b;
    [...R.wie, ...R.kinderen].forEach((w, i) => { const s = op(w.x, hoogte(w.x, w.z) + 1, w.z); kies('m' + i, mens(w), s.d, Math.min(46, Math.max(16, 600 / s.ver))); }); if (b) return b;
    const g = beeld.raak(x, y); if (!g) return null; const p = R.plannen.find(p => !p.vernield && p.soort !== 'schaduw' && (p.klaar != null ? !SOORTEN[p.soort].op : R.fase === 'plannen') && (isLijn(p) ? langs(p.vorm.punten, 1).some(q => Math.hypot(q[0] - g.x, q[1] - g.z) < 1.4) : erin(p, g.x, g.z, .8))); return p ? { id: 'p' + p.id, q: bouw(p), d: 0 } : null; }
  const mens = w => () => ({ x: w.x, y: hoogte(w.x, w.z) + .9, z: w.z, r: 1.7 }), vonds = v => () => ({ x: v.x, y: v.y + .4, z: v.z, r: v.lijn || v.l ? 4 : 2.6 }), boom = b => () => ({ x: b.x, y: hoogte(b.x, b.z) + 4, z: b.z, r: 11 }), bouw = p => { const [x, z] = midden(p), r = isLijn(p) ? 4.5 : Math.hypot(...maat(p)) / 2 + 1; return () => ({ x, y: hoogte(x, z) + .7, z, r }); };
  const punt = (id, q, doel) => { let p = P.get(id); if (!p) P.set(id, p = { k: 0 }); p.q = typeof q === 'function' ? q : () => q; p.doel = doel; };
  function glansZoek(R) { const l = []; for (const [id, v] of R.actief) if (R.gevonden[id] == null) l.push(['v' + id, vonds(v), 0]); for (const p of R.plannen) if (p.klaar != null && !p.vernield && !SOORTEN[p.soort].op && p.soort !== 'schaduw') l.push(['p' + p.id, bouw(p), 1]); R.kinderen.forEach((w, i) => l.push(['m' + (12 + i), mens(w), 1])); R.wie.forEach((w, i) => l.push(['m' + i, mens(w), 1]));
    const o = l.map(([id, q, e]) => { const c = q(), s = beeld.scherm(c.x, c.y, c.z); return { id, q, d: !s.voor || s.x < 50 || s.x > innerWidth - 50 || s.y < 90 || s.y > innerHeight - 160 ? 1e9 : Math.hypot(s.x - innerWidth / 2, s.y - innerHeight / 2) + e * 160 + (id === laatste ? 400 : 0) }; }).sort((a, b) => a.d - b.d)[0]; return o && o.d < 1e8 ? o : null; }
  function stap(R, dt) { tijd += dt; const vrij = ['plannen', 'uitvoeren', 'kiezen'].includes(R.fase) && !beeld.film, tekent = document.body.classList.contains('tekent') || doek.style.cursor === 'crosshair';
    /* wat moet: kiezen tussen de drie plekken, wat de kinderen gevonden hebben zolang ze erbij staan, en wat er op te rapen ligt */
    const nu = new Map(); if (R.fase === 'kiezen') for (const b of BOMEN) nu.set('b' + b.id, boom(b)); const groot = r => Math.max(r, beeld.K.afst * .055), H = R.fase === 'uitvoeren' ? R.hulp : null;   // van ver een grotere vlek, anders zie je ze niet
    if (H && !H.klaar && H.wacht) { if (beeld.K.afst > 45) nu.set('hulp', () => ({ x: H.x, y: hoogte(H.x, H.z) + .4, z: H.z, r: groot(3) })); else H.stuk.forEach(([x, z, op], i) => { if (!op) nu.set('h' + i, () => ({ x, y: hoogte(x, z) + .25, z, r: 1.15 })); }); }
    if (R.fase === 'uitvoeren') for (const g of R.speur || []) if (g.fase === 'kijk' && g.doel != null && R.gevonden[g.doel] == null) { const v = R.actief.get(g.doel) ?? plekVan(R, g); if (v) { const c = vonds({ ...v, y: v.y ?? hoogte(v.x, v.z) })(); nu.set('v' + g.doel, () => ({ ...c, r: groot(c.r) })); } }
    for (const [id, q] of vast) nu.set(id, () => q);
    if ((zoekT -= dt) < 0) { zoekT = .08; const o = vrij && !tekent && px ? onder(R, ...px) : null; stap.o = o; if (muis && !tekent) doek.style.cursor = o ? 'pointer' : ''; } if (vinger > 0 && (vinger -= dt) <= 0) px = null;
    if (!muis && vrij && !tekent && beeld.K.afst < 60) { if ((wacht -= dt) < 0) { wacht = 7; const o = glansZoek(R); if (o) { laatste = o.id; glans = { ...o, t: 0 }; } } if (glans && (glans.t += dt) > 2.2) glans = null; } else glans = null;
    for (const p of P.values()) p.doel = 0; if (glans) punt(glans.id, glans.q, .55 * Math.sin(Math.PI * glans.t / 2.2)); if (stap.o) punt(stap.o.id, stap.o.q, .6); const adem = .72 + .28 * Math.sin(tijd * 2.1); for (const [id, q] of nu) punt(id, q, Math.max(adem, P.get(id)?.doel || 0));
    const l = []; for (const [id, p] of P) { p.k += (p.doel - p.k) * (1 - Math.exp(-dt * 7)); if (p.k < .01 && !p.doel) P.delete(id); else l.push(p); } l.sort((a, b) => b.k - a.k); for (let i = 0; i < N; i++) { const p = l[i], v = GLOED.uGl.value[i]; if (p) { const c = p.q(); v.set(c.x, c.y, c.z, c.r); } GLOED.uGk.value[i] = p ? p.k : 0; } GLOED.uGn.value = Math.min(N, l.length);
    let n = 0; const stil = document.body.classList.contains('film') || !['schets', 'blad'].every(i => document.getElementById(i)?.hidden ?? true); if (!stil) for (const q of nu.values()) { const c = q(), s = beeld.scherm(c.x, c.y + .15, c.z); if (!s.voor || s.x < 0 || s.x > innerWidth || s.y < 0 || s.y > innerHeight) continue; const e = S[n] ??= laag.appendChild(document.createElement('i')), m = Math.max(34, Math.min(80, 900 / s.d)); n++; e.hidden = false; e.style.cssText = `transform:translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) scale(${(m / 100 * (.8 + .25 * adem)).toFixed(3)});opacity:${(.35 + .6 * adem).toFixed(2)}`; } for (; n < S.length; n++) S[n].hidden = true; }
  const vast = new Map(), S = [], laag = document.createElement('div'); laag.className = 'gl-laag'; document.body.append(laag); return { zet: (id, q) => vast.set(id, { ...q, y: q.y ?? hoogte(q.x, q.z) + .3, r: q.r ?? 1.4 }), weg: id => vast.delete(id), stap, get aan() { return [...P].map(([id, p]) => [id, +p.k.toFixed(2)]); } };
}
