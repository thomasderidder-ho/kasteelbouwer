// De spelronde: plannen → één seizoen uitvoeren (en intussen rondkijken) → avond → opnieuw plannen.
// Pure regels, zonder beeld: draait ook in node (zie ../proef.mjs).
import { toeval, hoogte, helling, BRONNEN, DORP, STRAND, WEIDE, RUINE, PLANTEN, kust } from './land.js';
import { nieuwNet, vergeet, route, lengte, loop, celVan, snelheid } from './wegen.js';
import { SOORTEN, plekFout, delenVan, LADING, ZETTIJD, bedden, werfpunt, midden, isLijn, erin, langs } from './plannen.js';
import { VONDSTEN, LAND, vondst } from './vondsten.js';

export const SEIZOEN = 120; // seconden bij tempo 1
export const SEIZOENEN = [
  { naam: 'Groeitijd', maand: 'april en mei', zin: 'Alles staat groen. De zee is open.' },
  { naam: 'Oogsttijd', maand: 'juni en juli', zin: 'Lange dagen. Het graan wordt gemaaid.' },
  { naam: 'Droge tijd', maand: 'augustus en september', zin: 'De beek valt bijna droog. Het gras verdort.' },
  { naam: 'Zaaitijd', maand: 'oktober en november', zin: 'De eerste regen. Wat nu omgeploegd is, wordt ingezaaid.' },
  { naam: 'Regentijd', maand: 'december en januari', zin: 'Modder. Buiten de paden gaat alles trager.' },
  { naam: 'Bloeitijd', maand: 'februari en maart', zin: 'De amandel bloeit. Er is weer licht.' },
];
const RENDEMENT = .8; // deel van de tijd dat een bewoner echt aan het werk is
const IJK = { hut: .75, huis: 1.2, put: .88, pad: .92 }; // geijkt op de gespeelde uitkomst
const VUUR = { x: DORP.x + 3.2, z: DORP.z + 3.4 };
export { VUUR };

export function nieuw(zaad = 1) {
  const r = toeval(zaad), R = {
    zaad, jaar: 1, sz: 0, nu: 0, t: 0, klok: 0, fase: 'plannen', plannen: [], volgnr: 1, mensen: 12, extra: [], gekapt: [], gehaald: 0, kent: {}, gevonden: {}, plek: {}, net: nieuwNet(), wie: [], kinderen: [], actief: new Map(), nieuws: [], log: [], aangekomen: 0, r,
  };
  R.bij = (id, x, z, m) => { const k = R.kent[id]; return !!k && Math.hypot(k.x - x, k.z - z) < m; };
  for (const v of VONDSTEN.slice(0, LAND)) R.plek[v.id] = v.plek(R, r);
  bevolk(R); verdeel(R); return R;
}
function bevolk(R) {
  while (R.wie.length < R.mensen) { const n = R.wie.length, a = n * 2.4; R.wie.push({ x: DORP.x + Math.cos(a) * (4 + n % 4), z: DORP.z + Math.sin(a) * (4 + n % 3), hoek: a, rol: 'bouw', taak: null, dx: ((n * 37) % 10) / 10 - .5, dz: ((n * 53) % 10) / 10 - .5, m: .92 + ((n * 7) % 5) * .04 }); }
  while (R.kinderen.length < 3) { const n = R.kinderen.length; R.kinderen.push({ kind: true, x: DORP.x - 3 + n * 2, z: DORP.z + 6, hoek: 0, m: .62 + n * .05, dx: 0, dz: 0, wacht: 3 + n * 9 }); }
}
export const bedTotaal = R => R.plannen.filter(p => p.klaar != null).reduce((s, p) => s + bedden(p), 0);
const klaar = (R, ...s) => R.plannen.filter(p => p.klaar != null && s.includes(p.soort));

// ---- handen: de enige munt. Elke nood kost handen, elke investering geeft er terug. ----
export function gevoed(R) {
  let s = 0; const korven = klaar(R, 'bijen');
  for (const p of klaar(R, 'akker')) { const opp = p.vorm.b * p.vorm.d; s += opp / (p.geoogst ? 24 : 48) * (korven.some(k => Math.hypot(k.vorm.x - p.vorm.x, k.vorm.z - p.vorm.z) < 30) ? 1.25 : 1); }
  for (const p of klaar(R, 'olijf')) if (R.nu - p.klaar >= 6) s += p.vorm.b * p.vorm.d / 32;
  return Math.min(R.mensen, Math.floor(s));
}
export function waterAfstand(R) {
  let best = lengte(route(R.net, DORP.x, DORP.z, BRONNEN[2].x, BRONNEN[2].z)), bron = BRONNEN[2];
  for (const p of klaar(R, 'put')) { const d = lengte(route(R.net, DORP.x, DORP.z, p.vorm.x, p.vorm.z)); if (d < best) { best = d; bron = { x: p.vorm.x + 1.6, z: p.vorm.z }; } }
  return { d: best, bron };
}
export function handen(R) {
  const n = R.mensen, posten = [], w = waterAfstand(R), dak = Math.max(0, n - bedTotaal(R)), eten = n - gevoed(R);
  let wat = Math.ceil(n / 6 * Math.max(0, w.d - 32) / 38); if (klaar(R, 'regenbak').length && R.sz !== 2) wat = Math.max(0, wat - 1);
  if (wat) posten.push({ rol: 'water', n: wat, tekst: `water dragen, ${Math.round(w.d)} m ver`, plek: w.bron });
  if (eten) posten.push({ rol: 'eten', n: Math.ceil(eten / 4), tekst: `eten zoeken voor ${eten} mensen` });
  if (dak && (R.sz === 4 || R.sz === 5 || R.sz === 3)) posten.push({ rol: 'tent', n: Math.ceil(dak / 4), tekst: 'natte tenten herstellen' });
  const graan = klaar(R, 'akker').filter(p => p.graan).length; if (R.sz === 1 && graan) posten.push({ rol: 'oogst', n: Math.min(3, graan), tekst: 'graan maaien' });
  posten.push({ rol: 'geit', n: 1, tekst: 'de geiten hoeden' });
  const vast = posten.reduce((s, p) => s + p.n, 0); return { vrij: Math.max(2, n - vast), posten, totaal: n, dak, eten, water: w.d };
}
function verdeel(R) {
  const h = R.handen = handen(R), rol = []; for (const p of h.posten) for (let i = 0; i < p.n; i++) rol.push(p.rol);
  R.wie.forEach((w, i) => { const q = i < h.vrij ? 'bouw' : rol[i - h.vrij] || 'bouw'; if (w.rol !== q) { w.rol = q; w.taak = null; w.last = null; } });
}

// ---- plannen ----
export const bronnen = (R, mat) => [...BRONNEN.filter(b => b.mat === mat), ...R.extra.filter(b => b.mat === mat && b.rest > 0)];
export function dichtsteBron(R, mat, x, z) { let b = null; for (const q of bronnen(R, mat)) { const d = lengte(route(R.net, x, z, q.x, q.z)); if (!b || d < b.d) b = { ...q, d, echt: q }; } return b; }
const metLeem = (R, p) => R.kent.leem && ['hut', 'huis'].includes(p.soort) ? .66 : 1;
const zettijd = (R, p) => ZETTIJD(p) * metLeem(R, p);
export function raming(R, p) { // in handen voor één seizoen
  const rest = p.delen.filter((_, i) => !p.gezet[i]), mat = SOORTEN[p.soort].mat, [wx, wz] = p.werf; let s = rest.length * (zettijd(R, p) + .9), bron = null;
  if (mat) {
    bron = dichtsteBron(R, mat, wx, wz); const nodig = Math.max(0, rest.filter(d => !d.graaf).length - p.voorraad), c = celVan(bron.x, bron.z);
    s += Math.ceil(nodig / LADING[mat]) * (2 * bron.d / (snelheid(R.net, c, .12, true, R.sz === 4) * .95) + 3);
  }
  return { handen: s * (IJK[p.soort] || 1) / (SEIZOEN * RENDEMENT), bron, steen: rest.filter(d => !d.graaf).length };
}
export function maakPlan(R, soort, vorm) { // zonder vastleggen: voor de voorvertoning
  const p = { id: R.volgnr, soort, vorm, voorraad: 0, onderweg: 0, bezig: 0, klaar: null, begonnen: null };
  p.delen = delenVan(p, R); p.gezet = new Array(p.delen.length).fill(false); p.wacht = new Set(); p.werf = werfpunt(p);
  const k = R.kent.fundering; if (soort === 'huis' && k && erin(p, k.x, k.z, 1)) { p.opFundering = true; p.delen.forEach((d, i) => { if (d.laag <= 2) p.gezet[i] = true; }); }
  if (soort === 'pad' && R.kent.olifantenpad) p.delen.forEach(d => { if (R.net.slijt[celVan(d.x, d.z)] > .5) d.graaf = 1; });
  if (!SOORTEN[soort].mat) p.delen.forEach(d => d.graaf = 1);
  return p;
}
export function plan(R, soort, vorm) {
  const fout = plekFout(soort, vorm, R); if (fout) return { fout };
  const p = maakPlan(R, soort, vorm); R.volgnr++; p.later = R.fase !== 'plannen'; R.plannen.push(p); return { plan: p };
}
export function schrap(R, id) { const p = R.plannen.find(q => q.id === id); if (!p || p.begonnen != null) return false; R.plannen.splice(R.plannen.indexOf(p), 1); for (const w of R.wie) if (w.taak && w.taak.p === p) { w.taak = null; w.last = null; } return true; }
export function voorrang(R, id) { const i = R.plannen.findIndex(q => q.id === id); if (i > 0) R.plannen.unshift(...R.plannen.splice(i, 1)); }
export const open = R => R.plannen.filter(p => p.klaar == null);
export function weggehaald(R) { // planten die moeten wijken
  const s = new Set(R.gekapt), vl = R.plannen.filter(p => !isLijn(p) && p.soort !== 'boom'), ln = R.plannen.filter(isLijn).flatMap(p => langs(p.vorm.punten, 1.2));
  PLANTEN.forEach((q, i) => { if (vl.some(p => erin(p, q.x, q.z, q.soort ? .6 : 1.4)) || ln.some(([x, z]) => Math.hypot(x - q.x, z - q.z) < 1.3)) s.add(i); }); return s;
}
export function wensen(R) { // hoogstens twee, afgeleid uit wat er echt schort
  const h = R.handen, l = [];
  if (h.dak && R.sz === 3) l.push(['Een moeder', `Nog ${h.dak} van ons slapen in een tent. De regen komt.`]);
  else if (h.dak && R.sz !== 4) l.push(['Een moeder', `${h.dak} van ons slapen nog in een tent.`]);
  if (h.water > 45) l.push(['De waterdrager', 'De beek is ver. Een put scheelt ons elke dag een wandeling.']);
  if (h.eten > 5) l.push(['De visser', R.sz === 2 ? 'Wat nu omgeploegd is, zaaien we volgend seizoen in.' : klaar(R, 'akker').length ? `De akkers voeden nog maar ${R.mensen - h.eten} van ons.` : 'We eten wat we vinden. Een akker zou rust geven.']);
  if (R.sz === 3 && !klaar(R, 'pad').length && !open(R).some(p => p.soort === 'pad')) l.unshift(['Een drager', 'In de regen zakken we weg. Een pad naar de stenen zou helpen.']);
  if (R.sz === 5 && bedTotaal(R) <= R.mensen) l.unshift(['De uitkijk', 'Straks komt het schip. Er blijft enkel volk als er een dak vrij is.']);
  if (!klaar(R, 'boom').length && l.length < 2) l.push(['Een kind', 'Mag er een boom bij? Een om in te klimmen.']);
  return l.slice(0, 2);
}

// ---- verloop ----
export function begin(R) {
  if (R.fase !== 'plannen') return; R.fase = 'uitvoeren'; R.t = 0; R.alKlaar = klaarIds(R); R.nieuweVondst = [];
  for (const p of R.plannen) p.eerste = 0; verdeel(R); for (const w of R.wie) w.vraag = 0;
}
const klaarIds = R => R.plannen.filter(p => p.klaar != null).map(p => p.id);
function avond(R) {
  R.fase = 'avond'; R.t = 1;
  if (R.sz === 1) for (const p of klaar(R, 'akker')) if (p.graan) p.geoogst = true;
  R.verslag = { sz: R.sz, jaar: R.jaar, klaar: R.plannen.filter(p => p.klaar != null && !R.alKlaar.includes(p.id)).map(p => p.id), bezig: open(R).filter(p => p.begonnen != null).map(p => p.id), vondsten: R.nieuweVondst.slice() };
}
export function verder(R) { // van avond naar het volgende planmoment
  if (R.fase !== 'avond') return; const voor = R.handen.vrij; R.sz = (R.sz + 1) % 6; R.nu++; R.t = 0; R.fase = 'plannen'; R.aangekomen = 0;
  if (R.sz === 0) { R.jaar++; const k = Math.min(8, Math.max(0, bedTotaal(R) - R.mensen)); R.aangekomen = k; R.mensen += k; const n = R.wie.length; bevolk(R); for (let i = n; i < R.wie.length; i++) { R.wie[i].x = STRAND.x + (i - n) * 1.2 - 4; R.wie[i].z = STRAND.z + (i % 2); } }
  if (R.sz === 3) for (const p of klaar(R, 'akker')) p.graan = true;
  for (let i = 0; i < R.net.slijt.length; i++) R.net.slijt[i] *= .82;
  vergeet(R.net); for (const p of R.plannen) { p.later = false; p.wacht.clear(); p.onderweg = 0; p.eerste = 0; } for (const w of R.wie) { if (w.last && w.taak) w.taak.p.voorraad += w.last.n; w.taak = null; w.last = null; }
  verdeel(R); R.handenVerschil = R.handen.vrij - voor;
}
function maakKlaar(R, p) {
  p.klaar = R.nu; p.laatste = R.klok;
  if (p.soort === 'pad') { for (const [x, z] of langs(p.vorm.punten, .8)) R.net.pad[celVan(x, z)] = 1; vergeet(R.net); }
  if (p.soort === 'akker' && R.sz === 3) p.graan = true;
  R.nieuws.push({ soort: 'klaar', p });
}
const naDeel = (R, p, i) => { p.gezet[i] = true; p.wacht.delete(i); p.laatste = R.klok; R.nieuws.push({ soort: 'deel', p, d: p.delen[i] }); if (p.gezet.every(Boolean)) maakKlaar(R, p); };
function kap(R, bron) { let b = -1, d = 1e9; PLANTEN.forEach((q, i) => { if (q.soort || R.gekapt.includes(i)) return; const e = Math.hypot(q.x - bron.x, q.z - bron.z); if (e < d) { d = e; b = i; } }); if (b >= 0 && d < 40) { R.gekapt.push(b); R.nieuws.push({ soort: 'kap', i: b }); } }

function kiesTaak(R, w) {
  for (const p of R.plannen) {
    if (p.klaar != null || p.later) continue;
    const mat = SOORTEN[p.soort].mat, vrij = [], max = p.soort === 'boom' ? 2 : p.soort === 'huis' ? 9 : 6; let op = 0; for (const q of R.wie) if (q.taak && q.taak.p === p) op++;
    if (op >= max) continue;
    let nodig = 0; p.delen.forEach((d, i) => { if (p.gezet[i] || p.wacht.has(i)) return; if (!d.graaf) nodig++; if (vrij.length < 1) vrij.push(i); });
    if (R.fase === 'uitvoeren' && vrij.length) { const d = p.delen[vrij[0]]; if (d.graaf || p.voorraad > 0) { p.wacht.add(vrij[0]); if (!d.graaf) p.voorraad--; if (p.begonnen == null) p.begonnen = R.nu; return w.taak = { p, wat: 'zet', i: vrij[0], s: 0 }; } }
    if (mat && nodig > p.voorraad + p.onderweg) {
      if (R.fase === 'plannen') { if (p.eerste >= 2) continue; p.eerste++; }
      const b = dichtsteBron(R, mat, ...p.werf), n = Math.min(LADING[mat], nodig - p.voorraad - p.onderweg); p.onderweg += n; return w.taak = { p, wat: 'haal', bron: b.echt, n, s: 0 };
    }
  }
  return null;
}
const rust = (R, w, i, dt) => { if (!w.rust || (w.rust.s -= dt) < 0) { const a = R.r() * 6.28, d = 3.5 + R.r() * 6; w.rust = { x: DORP.x + Math.cos(a) * d, z: DORP.z + Math.sin(a) * d, s: 6 + R.r() * 12 }; } w.stil = loop(R.net, w, w.rust.x, w.rust.z, dt, false, .4); };

function werk(R, w, dt) {
  if (!w.taak && w.vraag > R.klok) return rust(R, w, 0, dt);
  const T = w.taak || kiesTaak(R, w), modder = R.sz === 4; if (!T) { w.vraag = R.klok + .5; return rust(R, w, 0, dt); } w.rust = null; w.stil = false; const p = T.p;
  if (T.wat === 'haal') {
    if (!w.last) { if (loop(R.net, w, T.bron.x + w.dx * 3, T.bron.z + w.dz * 3, dt, modder)) { w.stil = true; w.doet = 'laden'; if ((T.s += dt) > 1.6) { w.last = { mat: T.bron.mat, n: T.n }; T.s = 0; w.doet = null; if (T.bron.rest != null) T.bron.rest -= T.n; else if (T.bron.mat === 'hout' && ++R.gehaald % 3 === 0) kap(R, T.bron); } } }
    else if (loop(R.net, w, p.werf[0] + w.dx, p.werf[1] + w.dz, dt, modder)) { p.voorraad += w.last.n; p.onderweg -= w.last.n; w.last = null; w.taak = null; }
  } else {
    const d = p.delen[T.i]; if (!T.st) { const [mx, mz] = midden(p), ex = d.x - mx, ez = d.z - mz, e = Math.hypot(ex, ez) || 1, u = isLijn(p) || d.gewas ? .5 : .95; T.st = [d.x + ex / e * u, d.z + ez / e * u]; }
    const [ax, az] = T.st; w.draagt = !d.graaf;
    if (Math.hypot(ax - w.x, az - w.z) < 14 ? recht(w, ax, az, dt) : loop(R.net, w, ax, az, dt, modder)) { w.stil = true; w.doet = d.graaf ? 'graven' : 'bouwen'; w.hoek = Math.atan2(d.x - w.x, d.z - w.z); if ((T.s += dt) > zettijd(R, p)) { w.doet = null; w.draagt = false; w.taak = null; naDeel(R, p, T.i); } } else w.doet = null;
  }
}
function recht(w, x, z, dt) { const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); if (d < .15) return true; const s = Math.min(d, 2.9 * dt); w.x += dx / d * s; w.z += dz / d * s; w.hoek = Math.atan2(dx, dz); return s === d; }
function pendel(R, w, a, b, dt, sa = 3, sb = 3) { // heen en weer tussen twee plekken
  w.kant ??= 0; const q = w.kant ? b : a; w.stil = false; if (loop(R.net, w, q.x + w.dx * 2, q.z + w.dz * 2, dt, R.sz === 4, .9)) { w.stil = true; w.doet = w.kant ? null : 'bukken'; if ((w.duur = (w.duur || 0) + dt) > (w.kant ? sb : sa)) { w.duur = 0; w.kant ^= 1; w.last = w.kant ? { mat: w.rol, n: 1 } : null; w.doet = null; } }
}
function plicht(R, w, i, dt) {
  if (w.rol === 'water') return pendel(R, w, waterBron(R), DORP, dt, 2.5, 2);
  if (w.rol === 'eten') return i % 2 ? pendel(R, w, { x: STRAND.x - 18 + (i * 7) % 30, z: STRAND.z + 1 }, DORP, dt, 22, 3) : pendel(R, w, { x: -30 + (i * 13) % 50, z: -6 - (i * 5) % 14 }, DORP, dt, 14, 3);
  if (w.rol === 'tent') { const a = i * 2.1; return pendel(R, w, { x: DORP.x - 11 + Math.cos(a) * 3, z: DORP.z + 9 + Math.sin(a) * 2 }, { x: DORP.x - 8, z: DORP.z + 4 }, dt, 9, 2); }
  if (w.rol === 'geit') { const t = R.klok / 26 + i; w.doet = null; return void (w.stil = loop(R.net, w, WEIDE.x - 12 + Math.sin(t) * 9, WEIDE.z + Math.cos(t * .7) * 8, dt, false, .4)); }
  const v = klaar(R, 'akker').filter(p => p.graan); if (v.length) { const p = v[i % v.length].vorm, k = (R.klok / 9 + i * 3) | 0; w.doet = 'graven'; w.stil = loop(R.net, w, p.x + ((k * 37) % 10 / 10 - .5) * p.b * .8, p.z + ((k * 61) % 10 / 10 - .5) * p.d * .8, dt, false, .7); }
}
let wbC = null; function waterBron(R) { if (!wbC || wbC.R !== R || wbC.n !== R.plannen.length + R.nu * 100 + klaar(R, 'put').length) wbC = { R, n: R.plannen.length + R.nu * 100 + klaar(R, 'put').length, b: waterAfstand(R).bron }; return wbC.b; }

// Kinderen zijn de wegwijzers: ze vinden de details vroeger dan jij en blijven er staan kijken.
function kind(R, k, i, dt) {
  if (k.doel && (R.gevonden[k.doel] != null || !R.actief.has(k.doel))) k.doel = null, k.wacht = 4 + i * 5, k.bij = false;
  if (!k.doel) {
    k.bij = false; k.wacht -= dt;
    if (k.wacht < 0 && R.fase === 'uitvoeren') { const l = [...R.actief.keys()].filter(id => R.gevonden[id] == null && !R.actief.get(id).zee && !R.kinderen.some(q => q.doel === id)); if (l.length) { k.doel = l[Math.floor(R.r() * l.length)]; k.duur = 0; } else k.wacht = 6; }
    if (!k.speel || (k.speel.s -= dt) < 0) { const a = R.r() * 6.28, d = 3 + R.r() * 11; k.speel = { x: DORP.x + Math.cos(a) * d, z: DORP.z + Math.sin(a) * d, s: 3 + R.r() * 5 }; } k.stil = loop(R.net, k, k.speel.x, k.speel.z, dt, false, .9); return;
  }
  const v = R.actief.get(k.doel); k.stil = loop(R.net, k, v.x + 1.5 + i * .4, v.z + 1.3, dt, false, 1.05) || Math.hypot(v.x - k.x, v.z - k.z) < 3.2; k.bij = k.stil;
  if (k.stil) { k.hoek = Math.atan2(v.x - k.x, v.z - k.z); if ((k.duur += dt) > 26) { k.doel = null; k.wacht = 5; } }
}

export function werkVondstenBij(R) {
  for (const v of VONDSTEN) {
    const g = R.gevonden[v.id], nu = R.fase === 'avond' ? 1 : R.t; let aan = v.sz.includes(R.sz) && nu >= (v.van || 0) && nu <= (v.tot || 1);
    if (R.fase === 'plannen' && (v.van || VONDSTEN.indexOf(v) >= LAND)) aan = false;
    if (g == null && aan && !R.actief.has(v.id) && !v.van && [...R.actief.keys()].filter(k => R.gevonden[k] == null).length >= 3) aan = false; // nooit alles tegelijk
    if (g != null && !v.blijft && g !== R.nu) aan = false; if (g != null && v.blijft) aan = true;
    if (v.id === 'omgevallen' && g != null && !(R.extra.find(b => b.id === 'omgevallen')?.rest > 0)) aan = false;
    if (aan) { if (R.actief.has(v.id)) continue; if (g == null && VONDSTEN.indexOf(v) >= LAND) R.plek[v.id] = v.plek(R, R.r); const p = R.plek[v.id]; if (p) R.actief.set(v.id, { ...p, y: p.zee ? 0 : hoogte(p.x, p.z) + (p.h || 0) }); } else R.actief.delete(v.id);
  }
}
export function vind(R, id) {
  if (R.gevonden[id] != null || !R.actief.has(id)) return null; const v = vondst(id), p = R.actief.get(id); R.gevonden[id] = R.nu; (R.nieuweVondst ||= []).push(id);
  if (v.kent) R.kent[v.kent] = { x: p.x, z: p.z, hoek: p.hoek || 0 };
  if (id === 'raapsteen') R.extra.push({ id, mat: 'steen', x: p.x, z: p.z, rest: 240, naam: 'de ingestorte muur' });
  if (id === 'omgevallen') R.extra.push({ id, mat: 'hout', x: p.x, z: p.z, rest: 48, naam: 'de omgewaaide boom' });
  if (id === 'wilgeit') { for (const [x, z] of route(R.net, DORP.x, DORP.z, RUINE.x + 6, RUINE.z + 6)) R.net.slijt[celVan(x, z)] = 1.5; vergeet(R.net); }
  return v;
}

export function stap(R, dt) {
  R.klok += dt; if (R.fase === 'uitvoeren') { R.t += dt / SEIZOEN; if (R.t >= 1) avond(R); }
  R.tik = (R.tik || 0) - dt; if (R.tik < 0) { R.tik = .5; werkVondstenBij(R); }
  if (R.fase === 'avond') { R.wie.forEach((w, i) => { const a = i / R.wie.length * 6.28, d = 2.6 + (i % 2) * 1.1; w.doet = null; w.draagt = false; w.stil = loop(R.net, w, VUUR.x + Math.cos(a) * d, VUUR.z + Math.sin(a) * d, dt, false, 1.6); if (w.stil) w.hoek = Math.atan2(VUUR.x - w.x, VUUR.z - w.z); }); }
  else R.wie.forEach((w, i) => w.rol === 'bouw' ? werk(R, w, dt) : plicht(R, w, i, dt));
  R.kinderen.forEach((k, i) => kind(R, k, i, dt));
}

// ---- bewaren (op een planmoment) ----
const VELD = ['zaad', 'jaar', 'sz', 'nu', 'mensen', 'volgnr', 'extra', 'gekapt', 'gehaald', 'kent', 'gevonden', 'plek', 'log', 'aangekomen'];
export function inpakken(R) {
  const o = {}; for (const k of VELD) o[k] = R[k];
  o.plannen = R.plannen.map(p => ({ id: p.id, soort: p.soort, vorm: p.vorm, gezet: p.gezet.map(Number).join(''), graaf: p.delen.map(d => d.graaf ? 1 : 0).join(''), voorraad: p.voorraad, klaar: p.klaar, begonnen: p.begonnen, graan: p.graan, geoogst: p.geoogst, opFundering: p.opFundering }));
  o.slijt = []; R.net.slijt.forEach((v, i) => { if (v > .05) o.slijt.push(i, +v.toFixed(2)); }); return o;
}
export function uitpakken(o) {
  const R = nieuw(o.zaad); for (const k of VELD) R[k] = o[k]; R.plannen = [];
  for (const q of o.plannen) { const p = { ...q, onderweg: 0, bezig: 0, wacht: new Set() }; const doe = () => { const n = R.volgnr; R.volgnr = p.id; const m = maakPlan(R, p.soort, p.vorm); R.volgnr = n; p.delen = m.delen; p.werf = m.werf; }; doe(); p.gezet = [...q.gezet].map(c => c === '1'); if (p.gezet.length !== p.delen.length) p.gezet = p.delen.map((_, i) => p.klaar != null || !!p.gezet[i]); p.delen.forEach((d, i) => d.graaf = q.graaf[i] === '1' ? 1 : 0); R.plannen.push(p); if (p.klaar != null && p.soort === 'pad') for (const [x, z] of langs(p.vorm.punten, .8)) R.net.pad[celVan(x, z)] = 1; }
  for (let i = 0; i < o.slijt.length; i += 2) R.net.slijt[o.slijt[i]] = o.slijt[i + 1]; vergeet(R.net);
  R.wie = []; bevolk(R); verdeel(R); return R;
}
