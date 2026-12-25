// Het eerste licht: hoe het kamp erbij ligt als een nieuw seizoen begint. Het beeld roept dit op terwijl het donker is, dus niemand ziet iemand verspringen.
// Eén oudere is al op en port het vuur op; enkelen zitten er in hun deken bij te dutten. De anderen slapen nog: onder hun zeil, in hun hut, en wie geen dak heeft bij het vuur. Hoe ze wakker worden, staat in ochtend.js.
// In de winter zitten de kinderen al op een kluit bij de warmte.
// Ook na het laden van een bewaard spel zet dit bestand iedereen waar hij hoort (terug), zodat het kamp niet begint met zeventien mensen die rechtstaan.
import { inIets, ruimteBij } from './ruimte.js';
import { isLijn, wereld, maat, SOORTEN } from './kamp.js';
import { hoogte, inBeek } from './land.js';
import { gebruik } from './gebruik.js';
import { isWeg } from './welzijn.js';
import { KINDVAN, tentVan } from './gezin.js';
import { avondNeer } from './avond.js';
import { legNeer, leeg } from './ochtend.js';
import { samen, zitplek, vuurkring, staOp, spelUit, warmgroep, kleine, rustNeer, speelNeer, opBed, HOU } from './samen.js';
const naar = (w, q) => Math.atan2(q.x - w.x, q.z - w.z), ver = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), VOLGORDE = [2, 6, 9, 4, 0, 10, 7, 1, 5, 3, 8, 11]; // de ouderen (2 en 6) zijn het eerst wakker
const er = (R, w) => !w.uit && !isWeg(R, w) && !(R.buiten && R.wie.indexOf(w) > 9); // verkenners die ver weg slapen, blijven waar ze zijn

/* laat = het spel is geladen terwijl er al gepland werd: dan is iedereen al wakker en zit hij nog wat */
export function gloren(R, laat = false) {
  R.gloor = R.nu; R.nacht = null; const S = samen(R), G = gebruik(R), K = vuurkring(R), V = R.vuur; for (const k of S.kringen) k.wie.fill(null); [0, 1].forEach(n => spelUit(R, n)); S.plan = null;
  const op = VOLGORDE.filter(i => R.wie[i].rol !== 'ziek' && er(R, R.wie[i])), vrij = op.filter(i => R.wie[i].rol !== 'geit').sort((a, b) => (R.wie[a].rol === 'bouw') - (R.wie[b].rol === 'bouw')), stoker = R.wie[vrij[0] ?? 2]; R.wie.forEach(w => er(R, w) && leeg(w)); R.kinderen.forEach(leeg); for (const h of R.honden) { h.spel = h.lig = false; h.baas = null; }
  /* de kinderen eerst: die kiezen de warmste kant, de volwassenen schikken zich errond */
  if (G.kluit) R.speur?.forEach((g, n) => { g.fase = 'thuis'; const kids = (n ? [3, 4] : [0, 1, 2]).map(i => R.kinderen[i]).filter(k => !k.uit); if (!kids.length) return; warmgroep(R, kids, n); kids.forEach((k, i) => { k.hs = 12 + i * 9; }); });
  const kids = R.kinderen.filter(k => k.zit);
  let b = null; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = { x: V.x + Math.cos(a) * 1.25, z: V.z + Math.sin(a) * 1.25 }, n = (inIets(R, q) ? 9 : 0) - Math.min(2.4, ...kids.map(k => ver(k, q))); if (!b || n < b.n) b = { ...q, n }; }
  Object.assign(stoker, { x: b.x, z: b.z, aan: 55, stil: true, zit: true, houding: HOU.hurken, bezig: 'vuur', doet: null, draagt: false, last: null }); stoker.hoek = naar(stoker, V);
  const bij = vrij.filter(i => R.wie[i] !== stoker).slice(0, R.nu ? G.kring : 3); let p = 0; bij.forEach((i, n) => { const w = R.wie[i]; for (; p < K.wie.length; p++) { const q = zitplek(K, p); if (inIets(R, q) || [stoker, ...kids].some(k => Math.hypot(k.x - q.x, k.z - q.z) < .75)) continue; const wat = !laat && n % 3 === 1 ? 'dutten' : R.sz > 2 ? 'warmen' : null; Object.assign(w, { x: q.x, z: q.z, kring: K, plek: p, zit: true, stil: true, aan: w.rol === 'bouw' ? 22 + S.r() * 26 : 0, bezig: wat, deken: wat === 'dutten' || R.sz > 2 ? 1 : 0, vorige: null, lui: false, duurt: 60 + S.r() * 60, hs: 20 + S.r() * 30, houding: kleine(S.r, wat === 'dutten' ? [0, 2] : [0, 1, 2, 3, 6]), bz: { soort: wat, s: (wat === 'dutten' ? 9 : 20) + S.r() * 20 } }); w.hoek = naar(w, V); K.wie[p++] = w; break; } });
  if (laat) { R.wie.forEach(w => { if (er(R, w) && w !== stoker && !w.kring && !w.zit) rustNeer(R, w); }); if (!G.kluit) speelNeer(R); return; }
  R.wie.forEach((w, i) => { if (w.rol !== 'ziek' || !er(R, w)) return; const q = ziekbed(R, i); Object.assign(w, { x: q.x, z: q.z, zit: true, stil: true, deken: 1, houding: R.sz === 4 ? 2 : 5 }); w.hoek = naar(w, V); });
  slapers(R, op.map(i => R.wie[i]).filter(w => w !== stoker && !w.kring)); /* de honden slapen dicht bij het vuur, waar nog plaats is */ R.honden.forEach((h, n) => { for (let i = 0; i < 40; i++) { const a = n * 3 + i * .5, d = 1.7 + (i >> 3) * .8, x = V.x + Math.cos(a) * d, z = V.z + Math.sin(a) * d; if (opBed(R, x, z) || inIets(R, { x, z }) || [...R.wie, ...R.kinderen, ...R.honden].some(w => w !== h && !w.uit && Math.hypot(w.x - x, w.z - z) < .9)) continue; Object.assign(h, { x, z, nx: x, nz: z, tl: 0, stil: true, lig: true, zit: false, snuffel: false, wacht: 25 + S.r() * 30 }); h.hoek = naar(h, V) + 1.1; break; } });
  R.leger = [...R.wie, ...R.kinderen].filter(w => w.deken && !w.uit && !w.bed?.voor).map(w => [w.x, w.z]); if (!R.nu) beesten(R);
}

/* wie ziek is, ligt dicht bij het vuur (jaar.js ligZiek) */
export const ziekbed = (R, i) => { const a = i * 1.9 + .6; return { x: R.vuur.x + Math.cos(a) * 3.1, z: R.vuur.z + Math.sin(a) * 3.1 }; };
// ---- waar ieder slaapt ----
/* de bedden zoals ze getekend zijn: model/zeil.js en model/hut.js */
function bedden(R) {
  const l = []; for (const q of R.plannen) { if (!['hut', 'afdak'].includes(q.soort) || q.klaar == null || q.vernield || isLijn(q)) continue; const v = q.vorm, W = (x, z) => { const [X, Z] = wereld(v, x, z); return { x: X, z: Z }; }, h = v.hoek || 0;
    if (q.soort === 'hut') { const uit = [[.55, 1.9], [.1, 1.5], [1.2, 1.6]].map(([x, z]) => W(x, maat(q)[1] / 2 + z)); if (uit.every(u => inIets(R, u))) continue; for (let i = 0; i < SOORTEN.hut.bedden + 1; i++) l.push({ q, ...W(.55, .9), binnen: true, a: 0, uit: uit[i % 3] }); }
    else for (let i = 0; i < 3; i++) l.push({ q, ...W((i - 1) * .98, .3), voor: W((i - 1) * .98, 1.3), uit: W((i - 1) * 1.15, 3), a: Math.atan2(-Math.cos(h), -Math.sin(h)) }); }
  return l;
}
function slapers(R, groot) {
  const S = samen(R), r = S.r, V = R.vuur, B = bedden(R), bezet = [...R.wie, ...R.kinderen].filter(w => w.zit), klein = R.kinderen.filter(k => !k.zit && !k.uit), fam = [0, 1, 2, 3].map(f => [...klein.filter(k => KINDVAN[R.kinderen.indexOf(k)] === f), ...groot.filter(w => w.gezin === f)]), wek = new Map(); groot.forEach((w, n) => wek.set(w, 3 + n * 3.4 + r() * 5)); klein.forEach((k, n) => wek.set(k, 17 + n * 5 + r() * 9));
  /* wie een dak heeft: gezin per gezin, het grootste eerst; een gezin blijft zoveel mogelijk onder hetzelfde dak */
  const rest = []; const wacht = []; /* eerst iedereen onder het zeil van zijn eigen gezin, daarna wie over is op de plaatsen die nog vrij zijn */ for (const [f, l] of fam.map((l, f) => [f, l]).sort((a, b) => b[1].length - a[1].length)) for (const w of l) { const i = B.findIndex(b => b.q.soort === 'afdak' && tentVan(R, b.q) === f); if (i < 0) wacht.push(w); else legNeer(R, w, B.splice(i, 1)[0], wek.get(w)); } for (const w of wacht) { const b = B.shift(); if (b) legNeer(R, w, b, wek.get(w)); else rest.push(w); }
  /* de anderen liggen bij het vuur, met het vuur in de flank en niet dichter dan een armlengte bij elkaar; in de winter slaapt niemand in de sneeuw: die zit te dutten */
  const gelegd = [], los = (x, z, m) => [...bezet, ...gelegd].every(q => Math.hypot(q.x - x, q.z - z) > m), mag = (x, z) => hoogte(x, z) > .7 && !inBeek(x, z) && !inIets(R, { x, z }) && !R.vol?.(x, z, .5) && !R.extra.some(b => Math.hypot(b.x - x, b.z - z) < (b.stapel ? 2.2 : 1.3)) && !R.plannen.some(p => !p.vernield && p.vorm.x != null && !['kring', 'schaduw'].includes(p.soort) && Math.hypot(p.vorm.x - x, p.vorm.z - z) < maat(p)[1] / 2 + 1);
  let a0 = r() * 6.28; for (const w of rest) { let b = null; for (let d = R.sz === 4 ? 2.3 : 2.9; d < 12 && !b; d += .55) for (let i = 0; i < 30 && !b; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .21, x = V.x + Math.cos(a) * d, z = V.z + Math.sin(a) * d, t = a + Math.PI / 2 + (r() - .5) * .5, k = R.sz === 4 ? 0 : .7; if (mag(x, z) && los(x, z, R.sz === 4 ? .95 : 1.45) && (!k || mag(x + Math.cos(t) * k, z + Math.sin(t) * k))) { b = { x, z, a: t }; a0 = a + .3; } }
    b ||= { x: V.x + Math.cos(a0) * 4, z: V.z + Math.sin(a0) * 4, a: a0 }; legNeer(R, w, b, wek.get(w), R.sz !== 4); gelegd.push(b); }
}
/* de eerste ochtend: de dieren grazen aan de rand */
function beesten(R) {
  const V = R.vuur, zet = (w, a, d) => { for (let i = 0; i < 12; i++) { const h = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, o = { x: V.x + Math.cos(h) * d, z: V.z + Math.sin(h) * d }; if (inIets(R, o) || R.vol?.(o.x, o.z, .4)) continue; Object.assign(w, o); w.hoek = naar(w, V); return; } };
  R.geiten.forEach((q, i) => zet(q, 4.2 + i * .25, 9 + i % 3 * 1.6)); R.honden.forEach((q, i) => zet(q, .8 + i * 2.6, 3.2)); if (R.ezel) zet(R.ezel, 5.4, 7);
}

// ---- in één keer op zijn plaats: in het donker, of net na het laden ----
/* 's avonds en op de raad zit iedereen al in de kring */
export function inKring(R) { R.nacht = null; const S = samen(R); for (const k of S.kringen) k.wie.fill(null); [0, 1].forEach(n => spelUit(R, n)); S.plan = null; [...R.wie, ...R.kinderen].forEach(w => { if (!w.uit && (w.kind || er(R, w))) leeg(w); }); avondNeer(R, w => er(R, w)); if (R.fase !== 'avond') speelNeer(R); }
export function terug(R) {
  if (R.boom) ruimteBij(R); if (R.fase === 'plannen') return gloren(R, true); if (R.fase === 'avond' || R.fase === 'raad') return inKring(R);
  if (['kiezen', 'uitvoeren'].includes(R.fase)) R.versT = R.klok + .3; /* wie nu niets te doen heeft, blijkt pas als de regels lopen: samen.js rust zet hem dan meteen neer */
}
/* gehurkt bij het vuur: hout bijleggen, porren, blazen */
export function aanwakkeren(R, w, dt) { if (R.fase !== 'plannen') w.aan = 0; else w.aan -= dt; if (w.aan > 0) { w.stil = true; w.doet = null; w.draagt = false; w.hoek = naar(w, R.vuur); if (w.kring && w.bezig === 'dutten') { w.bz.s -= dt; if (w.bz.s < 0) { w.bz = { soort: 'rekken', s: 3.5 }; w.bezig = 'rekken'; } } else if (w.bezig === 'rekken' && (w.bz.s -= dt) < 0) { w.bz = { soort: null, s: 6 }; w.bezig = null; } return; } w.bezig = null; staOp(w, dt); }
