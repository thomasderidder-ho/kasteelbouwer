/* Kijkpagina voor de modellen van jaar 1: het echte landschap en de echte tekencode van het spel (kern/js/jaar1/beeld.js),
   met een speelstand waarin telkens maar één bouwwerk staat. Aan de modellen zelf wordt hier niets veranderd. */
import { Vector3, Mesh } from 'three';
import { K as KERN } from '../../kern/js/kern.js';
import { maakGebaren } from '../../kern/js/gebaren.js';
import { maakBeeld } from '../../ronde/js/beeld.js';
import { PLANTEN, BOMEN, BRONNEN, zetPlek, hoogte, STRAND, BUREN, LAAGTES, PUNT, klem, strandpunt } from '../../ronde/js/land.js';
import { SOORTEN, plekFout, wereld, maat, isLijn, langs } from '../../ronde/js/kamp.js';
import * as Q from '../../ronde/js/jaar.js';
import { figuur } from '../../kern/js/kamp/figuur.js';
import { VOORSTEL } from './voorstel.js';
import { maakVlieger } from './vlieger.js';
import { maakGevelstuk } from '../../dorp/js/proefstuk.js';
import { maakModelstof } from '../../kern/js/jaar1/model/bouw.js';
import { NIEUW } from '../../kern/js/jaar1/model/index.js'; import { randen } from '../../kern/js/jaar1/model/druip.js';

let vorige = 0, klok = 0, eerste = true;
const canvas = document.getElementById('doek'), B = maakBeeld(canvas), cam = KERN.cam;
export const MENS = figuur({ rol: 'visser', leeftijd: 34, vrouw: 0 }, 3).lengte;
const R = Q.nieuw(1), kinderen = R.kinderen; Q.kiesKamp(R, 'eik'); R.zicht.fill(1); R.zichtV++;
const PLUKPLEK = { ...R.oogst };
Object.assign(R, { fase: 'uitvoeren', t: 0, kinderen: [], geiten: [], honden: [], eten: 0, hout: 0, extra: [], actief: new Map() });
R.ezel = { ...STRAND, hoek: 0, stil: true, kant: 1 };          // de ezel blijft uit beeld
R.valboom = null; R.stapel = null; R.boom = 'eik';
const VLIEG = maakVlieger(B.kern.sc), KIND = kinderen[0];
const MENS1 = R.wie[0]; Object.assign(MENS1, { stil: true, rol: 'kijk', taak: null, last: null }); R.wie.forEach((w, i) => { if (i) w.x -= 11; });   // de anderen staan niet in beeld bij wat op het strand ligt

/* geen blauwe planlijnen: hier is niets gepland */
B.kern.sc.traverse(o => { if (o.isLineSegments) o.material.visible = false; });

KERN.mist = .25;                                               // weinig nevel: hier wil je het model zien, niet de sfeer
/* struiken vlak bij het model gaan uit beeld, zodat je er rond kan draaien; hoge bomen blijven staan */
let wijk = () => {}; { const P = KERN.planten, v = P.verberg.bind(P); let laatst = () => false; wijk = () => { P.verberg(laatst); KERN.vuil = true; }; P.verberg = f => { laatst = f; return v(p => f(p) || (() => { const q = T.q; if (!q || q.boom && Math.hypot(p.x - q.boom.x, p.z - q.boom.z) < .1) return false; const d = Math.hypot(p.x - q.x, p.z - q.z), h = P.S[p.s].h * p.sy; return d < (h > 4 ? q.r + 1.2 : q.r + 4.5); })()); }; }

/* ---- een plek zoeken: zo vlak mogelijk, of juist zo schuin als het spel nog toelaat ---- */
const VORM = { weide: { b: 9, d: 8 }, akker: { b: 7.6, d: 5.7 }, moes: { b: 10.5, d: 8 } }, bewaard = new Map();
function zoekPlek(soort, schuin) {
  const sl = soort + schuin; if (bewaard.has(sl)) return bewaard.get(sl);
  const S = SOORTEN[soort], oud = [R.plannen, R.extra]; R.plannen = []; R.extra = []; let best = null;
  for (let dx = -32; dx <= 32; dx += 2) for (let dz = -32; dz <= 32; dz += 2) for (const hoek of soort === 'kuil' ? [0] : [0, .8, 1.57]) {
    const x = R.kamp.x + dx, z = R.kamp.z + dz, d = Math.hypot(dx, dz); if (d > 33 || d < 7 && soort !== 'kuil') continue;
    const c = Math.cos(hoek), s = Math.sin(hoek), vorm = S.gebaar === 'lijn' ? { punten: [-1, -.33, .33, 1].map(k => [x + c * k * 3.6 + s * k * k * .7, z - s * k * 3.6 + c * k * k * .7]) } : { x, z, hoek, ...VORM[soort] };
    if (plekFout(soort, vorm, R)) continue;
    const [a, b] = S.gebaar === 'lijn' ? [7, 1] : maat({ soort, vorm }), H = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => hoogte(...wereld({ x, z, hoek }, i * a / 2, j * b / 2))), val = Math.max(...H) - Math.min(...H);
    if (S.gebaar === 'lijn' && [-4, -2, 0, 2, 4].some(k => [-2, 0, 2].some(j => { const [px, pz] = wereld({ x, z, hoek }, k, j); return Math.abs(hoogte(px + 1, pz) - hoogte(px - 1, pz)) + Math.abs(hoogte(px, pz + 1) - hoogte(px, pz - 1)) > 1.05; }))) continue;   // geen rand van een klif
    const boom = Math.min(...[R.kamp, ...BUREN.filter(b => b.bij === 'eik')].map(q => Math.hypot(q.x - x, q.z - z))), punt = (schuin ? (S.gebaar === 'lijn' && val > 1.8 ? -val : val) * 8 : -val * 8) + Math.min(boom, 9) * .25 - Math.max(0, d - 20) * .08;
    if (!best || punt > best.punt) best = { punt, vorm, val };
  }
  [R.plannen, R.extra] = oud; bewaard.set(sl, best); return best;
}

/* de vorige versie van het rek had andere maten: die staan niet meer in de spelregels */
function vorigRek(p) { const v = p.vorm, h0 = hoogte(v.x, v.z), D = []; const zet = (lx, y, lz, sx, sy, sz, vast, o) => { const [x, z] = wereld(v, lx, lz); D.push({ x, z, y: (vast ? h0 : hoogte(x, z)) + y, ry: v.hoek || 0, rx: 0, rz: 0, sx, sy, sz, t: .5, laag: 0, mat: 'hout', ...o }); }; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) zet(i * 1.6, 1.6, j * .5, .14, 3.5, .14); for (let l = 0; l < 6; l++) for (const j of [-.28, .28]) zet(0, .45 + l * .52, j, 3.4, .09, .42, 1); for (let i = 0; i < 4; i++) zet((i - 1.5) * .9, 3.45, 0, .95, .14, 1.9, 1, { rx: .12 }); p.delen = D; }

/* de takkenril: paaltjes om en om links en rechts van de lijn, dan de eerste laag takken. Zolang de spelregels hem nog niet kennen, staan de delen hier; daarna komen ze uit kamp.js */
const RIL_EIGEN = !SOORTEN.ril; if (RIL_EIGEN) SOORTEN.ril = { ...SOORTEN.muur, naam: 'Takkenril' };
function zetRil(m) { const { vorm } = zoekPlek('muur', false), p = RIL_EIGEN ? { id: 901, soort: 'ril', vorm, delen: [], voorraad: {}, onderweg: {} } : zetPlan('ril', vorm); if (RIL_EIGEN) { const zet = ([x, z, a], d, mat, laag) => { const X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; p.delen.push({ x: X, z: Z, y: hoogte(X, Z) + (laag ? .3 : .625), ry: a, rx: 0, rz: 0, sx: laag ? .9 : .08, sy: laag ? .6 : 1.25, sz: laag ? .9 : .08, t: .5, laag, mat }); }; langs(vorm.punten, .6).forEach((q, i) => zet(q, i & 1 ? .42 : -.42, 'knot', 0)); langs(vorm.punten, 1).forEach(q => zet(q, 0, 'tak', 1)); p.gezet = p.delen.map(() => false); R.plannen.push(p); } p.hout = m.hout; p.vers = true; p.hoog = m.hoog ?? 1.1; return p; }
/* ---- een model neerzetten ---- */
const bak = p => { p.gezet.fill(true); p.klaar = p.begonnen = 0; };
function zetPlan(soort, vorm, op) { const p = Q.maakPlan(R, soort, op ? { op: op.id } : vorm, { akker: 'gerst', moes: 'mix' }[soort]); R.volgnr++; R.plannen.push(p); return p; }
/* bouwmaterialen van het dorp: een stuk gevel op een vlakke plek, met de voorkant half in de zon */
let vuur0 = null; let gevelnet = null; const gevelWeg = () => { if (gevelnet) { gevelnet.removeFromParent(); gevelnet.geometry.dispose(); gevelnet = null; if (B.modellen) B.modellen.druipExtra = null; delete R.slijt; } };
function zetGevel({ stuk, lod = 1 }) { B.teken(R, 0, klok); /* dan staat de zon juist */ const { x, z } = zoekPlek('hut', false).vorm, y = hoogte(x, z), zon = B.kern.zon ?? KERN.zon, zr = Math.atan2(zon.position.x - (zon.target?.position.x ?? 0), zon.position.z - (zon.target?.position.z ?? 0)), h = zr - .75, c = Math.cos(h), s = Math.sin(h), m = maakGevelstuk({ soort: stuk, fijn: lod, zaad: 5, grond: (a, b) => hoogte(x + a * c + b * s, z - a * s + b * c) - y }); m.toon([], true, {}); T.driehoeken = m.driehoeken; gevelnet = new Mesh(m.geo, maakModelstof()); gevelnet.position.set(x, y, z); gevelnet.rotation.y = h; gevelnet.castShadow = gevelnet.receiveShadow = true; B.kern.sc.add(gevelnet); if (B.modellen) B.modellen.druipExtra = randen(m.geo.attributes.position.array, m.geo.index.array, m.aantal ?? m.geo.index.count, (a, b) => hoogte(x + a * c + b * s, z - a * s + b * c) - y, 4.6).map(([a, d, b, e, k]) => [x + a * c + b * s, y + d, z - a * s + b * c, y + e, k]); /* rond een huis is het gras weggelopen */ R.slijt = Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - .5) * 6, b = .45 + .25 * Math.sin(i * 2.3); return [x + a * c + b * s, z - a * s + b * c, .55, .75, .8 + .25 * Math.sin(i * 1.7)]; }); return { x: x + s * .2, z: z + c * .2, r: 2.9, h: 3, op: 1.65, vanaf: h + .35, ex: .38 }; }
const DING = {                                                 // voorwerpen die geen bouwplan zijn: [vullen, straal, hoogte]
  gevel: zetGevel,
  vuur: () => ({ x: R.vuur.x, z: R.vuur.z, r: 1.1, h: .9 }),
  kisten: () => { R.eten = 3; R.mand = { schip: 3 }; return { x: R.kamp.x - .2, z: R.kamp.z - .4, r: 2.3, h: 1.3 }; },
  /* takkenhoop buiten het kamp, of losse takken die nog liggen waar er gerooid is */ takken: ({ n = 26, hout, los, oud = 0 }) => { const { vorm } = zoekPlek('hut', false); R.extra = [{ id: los ? 'los-1' : 'stapel-tak', los, mat: 'tak', x: vorm.x, z: vorm.z, rest: n, hout, oud: LEEFTIJD.oud ?? oud, vers: true }]; return { x: vorm.x, z: vorm.z, r: los ? 1.2 : 1.9, h: los ? .5 : 1.2 }; },
  stapel: ({ mat, n }) => { const { vorm } = zoekPlek('hut', false); if (mat === 'brand') R.hout = n ?? 5; R.extra = [{ id: 'stapel-' + mat, mat, stapel: true, x: vorm.x, z: vorm.z, rest: n }]; return { x: vorm.x, z: vorm.z, r: mat === 'balk' ? 2.4 : 1.6, h: 1.2 }; },
  werf: ({ v }) => { const { vorm } = zoekPlek('hut', false), p = zetPlan('hut', vorm); p.begonnen = 0; p.voorraad = v ?? { balk: 9, riet: 20, leem: 14 }; const q = NIEUW.aan ? NIEUW.werfplek(p, R)[0] : { x: p.werf[0] + 1, z: p.werf[1], hoek: 0 }, [x, z] = wereld(q, 1, 0); return { x, z, r: 2.6, h: 1.3 }; },
  leemput: m => { R.vind.leem = 0; if (m.groot) R.plannen.push(...[0, 1].map(i => ({ soort: 'hut', id: 900 + i, klaar: 0, vernield: true, gezet: [], delen: [], voorraad: {}, vorm: { x: R.kamp.x, z: R.kamp.z, hoek: 0 } }))); const { x, z } = BRONNEN[4]; return { x, z, r: m.groot ? 3.4 : 1.9, h: .7 }; },
  natafdak: () => { const { vorm } = zoekPlek('hut', false), p = zetPlan('hut', vorm); p.begonnen = 0; const [wx, wz] = p.werf, l = Math.hypot(wx - vorm.x, wz - vorm.z); const q = NIEUW.aan ? NIEUW.werfplek(p, R)[1] : { x: wx + (wx - vorm.x) / l * 1.2, z: wz + (wz - vorm.z) / l * 1.2 }; return { x: q.x, z: q.z, r: 1.6, h: 1.9, sz: 3, t: .8 }; },
  /* hand, nest: aan de wand van een echte hut */
  hutvond: ({ id, h, dx, dz, r = 1, ex = .02, kant = .35, kop }) => { const p = zetPlan('hut', zoekPlek('hut', false).vorm); p.gezet.fill(true); p.klaar = 0; const [x, z] = wereld(p.vorm, dx, SOORTEN.hut.b / 2 + dz), hoek = p.vorm.hoek + (kop ? Math.PI / 2 : 0); R.actief.set(id, { x, z, y: hoogte(x, z) + h, h, hoek, yaw: hoek }); return { x, z, r, h: 1, op: h, ex, vanaf: hoek + kant }; },
  vondst: ({ id, r = 1.2, h = 1, op = 0, variant, wat }) => { id = wat ?? id; const { vorm } = id === 'meerpaal' ? { vorm: strandpunt(16, 3.6) } : id === 'zeil' ? { vorm: strandpunt(10, 4) } : zoekPlek('hut', false); R.actief.set(id, { variant, x: vorm.x, z: vorm.z, y: hoogte(vorm.x, vorm.z) + op, h: op, hoek: .3, yaw: .3 }); return { x: vorm.x, z: vorm.z, r, h, ...(op ? { op: op - .5, ex: -.12, vanaf: .9 } : {}) }; },
  schatten: ({ ids, r = .62, h = .35 }) => { const { vorm } = zoekPlek('hut', false); R.schatten = ids.map(id => ({ id, nu: 0 })); R.schatplek = { x: vorm.x, z: vorm.z, hoek: .3 }; return { x: vorm.x, z: vorm.z, r, h }; },
  pluk: ({ wat, r = .9, h = .1 }) => { const { vorm } = zoekPlek('hut', false), s = wat === 'schelpen'; R.oogst = { [wat]: s ? { ...PLUKPLEK.schelpen } : wat === 'honing' ? { ...PLUKPLEK.honing, } : { x: vorm.x, z: vorm.z } }; if (s || wat === 'honing') { B.modellen?.bij?.(R); const q = R.oogst[wat]; if (s) { const k = NIEUW.mosselplek; return { x: k.x, z: k.z, r: r * 2.4, h, vanaf: k.hoek + .5 }; } const b = NIEUW.bijennest; if (!b) throw Error('geen stam'); return { boom: q, vanaf: b[3] + .25, x: b?.[0] ?? q.x, z: b?.[2] ?? q.z, r: .5, h: 1, op: b[1] - hoogte(b[0], b[2]), ex: -.05 }; } return { x: vorm.x, z: vorm.z, r, h }; },
  kampding: ({ hulp, gras, gemeld, stronk, raad, draag, r = .5, h = .1 }) => { const { vorm } = zoekPlek('hut', false), { x, z } = vorm; if (hulp != null) { R.nu = hulp; R.hulp = { x: x + .9, z: z + .2, klaar: null, stuk: [[x, z, 0], [x - .8, z + .4, 0], [x + .3, z - .8, 0], [x + 1.4, z - .5, 1], [x + 2, z, 1]] }; r *= 2; } if (raad) { R.raadSteen = [0, 1, 2, 3].map(i => ({ x: x - .75 + i * .5, z: z + .12 * (i % 2), op: 'in', hand: false })); return { x, z, r: 1, h: .2, fase: 'raad' }; } if (draag) { MENS1.last = { mat: 'stam', n: 1 }; return { x, z, r: .6, h: 1.5 }; } if (stronk) { let b = 0, d = 1e9; PLANTEN.forEach((q, i) => { const e = Math.hypot(q.x - x, q.z - z); if (!q.soort && q.m > .7 && e < d) { d = e; b = i; } }); R.gekapt = [b]; return { x: PLANTEN[b].x, z: PLANTEN[b].z, r, h }; } if (gras) { R.extra.push({ id: 'gras', mat: 'gras', x, z, rest: gras }); r = 3; h = .8; } if (gemeld) { R.fase = 'plannen'; R.gemeld = gemeld; return { x: R.vuur.x + 1.7 + (gemeld.length - 1) * .55, z: R.vuur.z + 1.6, r: .55 * gemeld.length, h }; } return { x, z, r, h }; },
  /* een bron, een winterlaagte of een berm: vormen van het land zelf, dus altijd op hun eigen plaats bij het kamp */
  laagte: ({ laag, id, r = 3.2, h = .8, nr = 0, vondst }) => { const L = LAAGTES.filter(k => k.soort === laag).sort((a, c) => Math.hypot(a.x - R.kamp.x, a.z - R.kamp.z) - Math.hypot(c.x - R.kamp.x, c.z - R.kamp.z)), k = L[nr], p = vondst ? PUNT[vondst][0] : [k.x, k.z]; if (vondst) R.actief.set(id, { x: p[0], z: p[1], y: hoogte(...p), h: 0, yaw: 0 }); return { x: p[0], z: p[1], r, h, vanaf: k.a + Math.PI + .5 }; },
  zeevond: ({ id, r = 7, h = 1, x = 128, z = 84 }) => { R.actief.set(id, { x, z, y: 0 }); return { x, z, r, h }; },
  vlieger: (m, v = m.nabij ? 2 : 1) => { if (!NIEUW.aan) return DING.vondst({ id: 'vlieger', op: 5, r: 2.6, h: 2 }); const { vorm } = zoekPlek('hut', false), k = { x: vorm.x, z: vorm.z }, h = 2.2, ver = 3.1, op = 3.9; Object.assign(KIND, { ...k, hoek: h, stil: true, bij: null, weg: null }); R.kinderen = [KIND]; VLIEG.zet(k.x, k.z, h, ver, op);
    return v > 1 ? { x: k.x + Math.sin(h) * ver, z: k.z + Math.cos(h) * ver, r: .5, h: 1, op: op - .1, vanaf: h + 2.6, ex: -.25 } : { x: k.x + Math.sin(h) * 2, z: k.z + Math.cos(h) * 2, r: 1.5, h: 4.3, op: 2.15, vanaf: h + 2, ex: -.02 }; },
  kringen: () => { R.plekken = ['kamp', 'dal', 'rug']; R.stenen = ['kamp', 'dal', 'kamp', 'rug']; const q = B.kringPlek(R, 1, 3); return { x: q[0], z: q[1], r: 4, h: .4, fase: 'raad' }; },
};
/* de ouderdom die op de pagina gekozen is; null = wat bij het model staat */
export const LEEFTIJD = { oud: null, gesloopt: false };
export const T = { model: null, n: 0, N: 0, plan: null, maten: null, delen: [] }; let huidig = null;
const doos = L => { let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const d of L) { const c = Math.abs(Math.cos(d.ry)), s = Math.abs(Math.sin(d.ry)), kx = Math.abs(Math.cos(d.rx)), sx = Math.abs(Math.sin(d.rx)), ey = d.sy * kx + d.sz * sx, ez = d.sz * kx + d.sy * sx, ex = d.sx, w = (ex * c + ez * s) / 2, v = (ex * s + ez * c) / 2; a = [Math.min(a[0], d.x - w), Math.min(a[1], d.y - ey / 2), Math.min(a[2], d.z - v)]; b = [Math.max(b[0], d.x + w), Math.max(b[1], d.y + ey / 2), Math.max(b[2], d.z + v)]; } return [a, b]; };
export function zet(m, { schuin = false, sz = 1, voorstel = 0, houd = false, weer = null } = {}) {
  R.zicht.fill(1); R.zichtV++; /* geen nevel boven onbekend land */ gevelWeg(); const vorigeN = houd ? T.n / (T.N || 1) : 1, start = m.start ?? {};
  Object.assign(R, { plannen: [], extra: [], eten: 0, hout: 0, mand: {}, fase: 'uitvoeren', t: weer?.t ?? m.t ?? 0, sz: weer?.sz ?? m.sz ?? sz, stenen: null, plekken: null }); R.nu = R.sz; delete R.vind.leem; R.hulp = null; R.gekapt = []; R.raadSteen = null; MENS1.last = null; R.gemeld = []; R.oogst = {}; R.schatten = []; R.schatplek = null; R.actief.clear(); R.kinderen = []; VLIEG.uit();
  B.modellen.ouder = m.ouder ?? 0; /* hoeveel seizoenen het bouwwerk er al staat */
  if (m.sz == null && m.id === 'kisten') R.nu = 0;
  let p = null, q = null;
  /* de waterplaats hoort bij een kampplek: dan verhuist het kamp even mee */ if (R.boom !== (m.plek ?? 'eik')) { R.boom = m.plek ?? 'eik'; const b = BOMEN.find(q => q.id === R.boom); vuur0 ??= { kamp: R.kamp, vuur: R.vuur }; if (R.boom === 'eik') Object.assign(R, vuur0); else { R.kamp = b; R.vuur = { ...R.vuur, x: b.x + vuur0.vuur.x - vuur0.kamp.x, z: b.z + vuur0.vuur.z - vuur0.kamp.z }; } zetPlek(R.boom); }
  if (m.soort) {
    if (m.id === 'klieven') { const { vorm } = zoekPlek('hut', false); R.stapel = { x: vorm.x, z: vorm.z }; R.val = vorm.hoek; R.hout = 3; }
    if (m.soort === 'oogst') { const h = zetPlan('moes', zoekPlek('moes', schuin).vorm); bak(h); p = Q.maakPlan(R, 'oogst', { ...h.vorm }, h.gewas); R.volgnr++; R.plannen.unshift(p); }
    else if (m.op) { const h = zoekPlek(m.op, schuin); const host = zetPlan(m.op, h.vorm); bak(host); p = zetPlan(m.soort, null, host); }
    else if (m.soort === 'ril') p = zetRil(m);
    else p = zetPlan(m.soort, SOORTEN[m.soort].gebaar === 'direct' ? null : zoekPlek(m.soort, schuin).vorm);
    if (m.soort === 'rek' && !NIEUW.aan) vorigRek(p);
    if (voorstel) { const v = VOORSTEL[m.id][voorstel - 1].maak(p); p.delen = v; p.gezet = new Array(v.length).fill(false); }
    if (m.variant != null) p.variant = m.variant; if (m.gezin != null) p.gezin = m.gezin; for (const q of R.plannen) q.oud = LEEFTIJD.oud ?? m.oud ?? 0; R.welzijn.weg = m.vertrokken ? [m.gezin] : [];
    const [a, b] = doos(p.delen), gr = R.plannen.length > 1 ? doos(R.plannen.flatMap(o => o.delen)) : [a, b]; q = { x: (gr[0][0] + gr[1][0]) / 2, z: (gr[0][2] + gr[1][2]) / 2, h: gr[1][1] - hoogte((gr[0][0] + gr[1][0]) / 2, (gr[0][2] + gr[1][2]) / 2), r: Math.hypot(gr[1][0] - gr[0][0], gr[1][2] - gr[0][2]) / 2 };
  } else q = voorstel && m.id === 'vlieger' ? DING.vlieger(m, voorstel) : DING[m.ding](m);
  if (m.midden) { q.x += m.midden[0]; q.z += m.midden[1]; } /* het midden van het beeld verschoven, in meter */
  if (!weer && q.sz != null) R.sz = R.nu = q.sz; if (!weer && q.t != null) R.t = q.t; if (q.fase) R.fase = q.fase;
  T.model = m; T.plan = p; T.N = p ? p.delen.length : 0; T.q = q; B.vuil.planten = B.vuil.delen = B.vuil.plannen = B.vuil.grond = 1;
  stadium(p ? Math.max(1, Math.round(vorigeN * T.N)) : 0);
  if (m.soort === 'kuil' || m.op === 'kuil') R.bron = { id: 'niets' };
  wijk(); if (huidig !== m || !houd || m.id === 'vlieger') { huidig = m; const yaw = B.vrijeHoek(R, q.x, q.z, Math.max(6, q.r * 3), m.yaw ?? .6); Object.assign(O, { x: q.x, z: q.z, y: hoogte(q.x, q.z) + (q.op ?? Math.max(.3, q.h * .45)), az: m.az ?? q.vanaf ?? yaw, el: q.ex ?? m.el ?? .3, r: ruim(q) * (m.dichter ?? 1) }); O.nu = null; }
  /* de mens staat naast het model, aan de kant van de camera, en kijkt ernaar */
  const af = plekMens(q, O.az + 1.15); /* eerst ver weg: dan staat hij meteen stil in plaats van erheen te rennen */ Object.assign(MENS1, { x: STRAND.x, z: STRAND.z }); B.teken(R, 0, klok); MENS1.x = af[0]; MENS1.z = af[1]; MENS1.hoek = Math.atan2(q.x - af[0], q.z - af[1]);
  T.plekval = p && !isLijn(p) && !m.op ? zoekPlek(m.soort, schuin)?.val : null;
}
function plekMens(q, a) { if (VLIEG.S.aan) { const h = VLIEG.S.hoek, s = Math.sin(h), c = Math.cos(h); return [VLIEG.S.x - s * .9 + c * .9, VLIEG.S.z - c * .9 - s * .9]; } if (T.model.soort === 'kuil' || T.model.op === 'kuil') return [q.x + Math.sin(a) * 4.9, q.z + Math.cos(a) * 4.9]; const L = R.plannen.flatMap(p => p.delen); for (let d = VOORSTEL[T.model.id] ? q.r * .85 : .7; d < 14; d += .15) { const x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d; if (L.length ? L.every(e => Math.hypot(e.x - x, e.z - z) > .45 + Math.min(1.9, Math.max(e.sx, e.sz) / 2 * .8)) : d > q.r + .35) return [x, z]; } return [q.x + q.r + 1, q.z]; }
export function stadium(n) {
  const p = T.plan; T.n = n; if (!p) return; for (let i = 0; i < p.delen.length; i++) p.gezet[i] = i < n; p.begonnen = 0; p.klaar = n >= p.delen.length ? 0 : null; T.deel = p.delen[Math.min(n, p.delen.length) - 1];
  const k = T.model; if (k.wand) p.wand = k.wand; if (k.strijk != null) p.strijk = k.strijk; if (k.zaad != null) p.zaad = k.zaad; if (k.gesloopt || LEEFTIJD.gesloopt) { p.gezet.fill(false); p.gesloopt = 1; } if (k.soort === 'rek' && p.klaar != null) { R.eten = k.eten ?? 5; R.mand = { vissen: 1, kaas: 1, vijgen: .8, honing: .6, gierst: .8, bramen: .4, schip: .4 }; } else if (k.soort === 'rek') R.eten = 0;
  B.vuil.delen = B.vuil.plannen = 1;
}
/* maten van het bouwwerk in zijn eigen richting, uit de stukken zelf */
export function maten() { const p = T.plan; if (!p || T.model.geenmaat) return null; const h = p.vorm.hoek || (p.op ? R.plannen.find(o => o.id === p.op).vorm.hoek : 0) || 0, c = Math.cos(h), s = Math.sin(h); if (isLijn(p)) { const L = langs(p.vorm.punten, .1).length * .1; return [L, null, Math.max(...p.delen.map(d => d.y + d.sy / 2 - hoogte(d.x, d.z)))]; } const L = p.delen.map(d => ({ ...d, x: d.x * c - d.z * s, z: d.x * s + d.z * c, ry: d.ry - h })), [a, b] = doos(L); const g = p.delen.reduce((m, d) => Math.min(m, hoogte(d.x, d.z)), 1e9); return [b[0] - a[0], b[2] - a[2], b[1] - g].map(v => Math.max(0, v)); }

/* ---- camera: vrij rond het model, ook op ooghoogte en van heel dichtbij ---- */
export const O = { x: 0, y: 0, z: 0, az: 0, el: .3, r: 8, nu: null }; let vak = { l: 0, r: 0, b: 0, t: 0 };
const vrij = () => [innerWidth - vak.l - vak.r, innerHeight - vak.t - vak.b];
const ruim = q => { const [b, h] = vrij(), f = Math.tan(cam.fov * Math.PI / 360) / innerHeight; return klem(Math.max((q.r + .9) / (f * b), (Math.max(q.h, 1.5) * .62 + q.r * .28) / (f * h)) + q.r * .4, 2.2, 40); };
KERN.naMaat = () => { const b = innerWidth, h = innerHeight; cam.fov = 40; cam.aspect = b / h; cam.setViewOffset(b, h, (vak.r - vak.l) / 2, (vak.b - vak.t) / 2, b, h); cam.updateProjectionMatrix(); KERN.vuil = true; };
export function zetVak(v) { vak = v; KERN.naMaat(); if (huidig && T.q) O.r = ruim(T.q); }
const kijkOp = cam.updateMatrixWorld.bind(cam);
cam.updateMatrixWorld = f => { const n = O.nu; if (n) { const vlak = klem(n.r * .3, .2, 1); if (Math.abs(vlak - cam.near) > .02) { cam.near = vlak; cam.updateProjectionMatrix(); } const ce = Math.cos(n.el), x = n.x + Math.sin(n.az) * ce * n.r, z = n.z + Math.cos(n.az) * ce * n.r, y = Math.max(n.y + Math.sin(n.el) * n.r, hoogte(x, z) + .35); cam.position.set(x, y, z); cam.lookAt(n.x, n.y, n.z); } kijkOp(f); };
/* de gebaren van het spel (kern/js/gebaren.js): één vinger draait rond het model, twee vingers zoomen, draaien en verschuiven */
const zetOog = s => { const m = (T.q?.r || 2) + 3; if ('az' in s) O.az = s.az; if ('el' in s) O.el = klem(s.el, T.q?.op ? -1.2 : -.05, 1.45); if ('r' in s) O.r = klem(s.r, .6, 80); if ('x' in s) O.x = klem(s.x, T.q.x - m, T.q.x + m); if ('z' in s) O.z = klem(s.z, T.q.z - m, T.q.z + m); if ('y' in s) O.y = klem(s.y, hoogte(O.x, O.z), hoogte(O.x, O.z) + 7); };
maakGebaren(canvas, { cam, wijze: 'ding', stand: () => O, zet: zetOog, min: .6, max: 80, elMin: -1.2, elMax: 1.45 });
export const draai = (a, e) => { O.az += a; O.el = klem(O.el + e, T.q?.op ? -1.2 : -.05, 1.45); }, zoom = f => { O.r = klem(O.r * f, .6, 80); };


export function beeld(nu) {
  const dt = Math.min(.1, (nu - vorige) / 1000 || .016); vorige = nu; klok += dt;
  const n = O.nu ??= { x: O.x, y: O.y, z: O.z, az: O.az, el: O.el, r: O.r }, e = window.__vast ? 1 : 1 - Math.exp(-dt * 12); let w = 0; for (const k in n) { const d = O[k] - n[k]; if (Math.abs(d) > 1e-4) { n[k] += d * e; w = 1; } }
  if (w) KERN.vuil = true; const K = B.K; Object.assign(K, { x: n.x, z: n.z, dx: n.x, dz: n.z, yaw: n.az, dyaw: n.az, afst: Math.max(4.5, n.r), dafst: Math.max(4.5, n.r), hoog: 0, dhoog: 0 });
  if (eerste) { eerste = false; B.teken(R, 0, klok); }          // zonder tijdstap trekt de nevel over onbekend land meteen op
  if (VLIEG.S.aan) VLIEG.beeld(klok, hand(), B.kern.cam);
  B.teken(R, dt, klok);
}
const hand = () => { const s = Math.sin(KIND.hoek), c = Math.cos(KIND.hoek); return new Vector3(KIND.x + s * .2, hoogte(KIND.x, KIND.z) + .72, KIND.z + c * .2); };
KERN.naMaat(); export const loop = aan => KERN.ren.setAnimationLoop(aan ? beeld : null); window.TONEEL = { T, O, R, B, zet, stadium, beeld, KERN };
