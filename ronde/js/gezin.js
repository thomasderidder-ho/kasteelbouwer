// Gezinnen: wie bij wie hoort, kinderen die met hun ouders meegaan, samen onderweg zijn, opkijken als er iets gebeurt, en wanneer iemand te horen is.
// Zuivere regels, zonder beeld. Niets hiervan levert iets op: het verandert enkel wat je ziet en hoort.
// STAM     Vier gezinnen van drie volwassenen. Kinderen hebben een vader, een moeder en nog iemand; de zoekers zijn twee zussen en een broer, zonder kinderen.
// MEE      Het groepje van twee kinderen gaat om de beurt op zoek en met een ouder mee: naast hem lopen, mee rapen, op de terugweg iets kleins dragen.
// SAMEN    Wie dezelfde kant uit gaat, past zijn pas aan en praat onderweg. Wie bijna klaar is, wordt opgewacht (hoogstens GEDULD seconden). Wie niets te doen heeft, wandelt soms mee met iemand die alleen gaat.
// KIJKEN   Is een bouwwerk af of komen de verkenners thuis, dan kijken hoogstens vier mensen in de buurt op. Eén zwaait, de kinderen lopen erheen.
// STEM     R.samen.stem = [{ soort, wie, x, z, duur }]: het ogenblik waarop iemand te horen is. Wie geluid maakt, leest de lijst en maakt ze leeg (kern/js/jaar1/stemmen.js).
import { klem } from './land.js';
import { loop } from './wegen.js';
import { samen, staOp, spelUit, ontspan } from './samen.js';

export const GEZINSKLEUR = [0x74879a, 0xe9e2d0, 0x35332f, 0xc08a3a]; // zoals de stenen van de raad: vissers leisteen, herders krijt, bouwers roet, zoekers oker
/* elk slaapzeil is van één gezin: het eerste gezin dat er nog geen heeft. Vertrekt een gezin, dan blijft het zeil staan, maar zijn hun spullen weg */
export function tentVan(R, p) { if (p.gezin == null) { const bezet = new Set(R.plannen.filter(q => q !== p && q.soort === 'afdak' && !q.vernield).map(q => q.gezin)), vrij = [0, 1, 2, 3].filter(f => !bezet.has(f)); p.gezin = vrij.find(f => !R.welzijn?.weg?.includes(f)) ?? vrij[0] ?? 0; } return p.gezin; }
export const STAM = ['vader', 'moeder', 'grootvader', 'vader', 'moeder', 'tante', 'vader', 'moeder', 'neef', 'zus', 'broer', 'zus'];
export const VROUW = [0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1], LEEFTIJD = [34, 31, 58, 41, 37, 22, 45, 39, 27, 33, 26, 24, 8, 9, 11, 6, 10]; // bewoner 0-11, dan de kinderen; zelfde als ROL en LFT in kern/js/jaar1/beeld.js
export const KINDVAN = [0, 1, 2, 0, 1]; // bij welk gezin elk kind hoort
const GROEPEN = [[0, 1, 2], [3, 4]], GEDULD = 3, MEEVER = 80;
const ver = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), naar = (w, q) => Math.atan2(q.x - w.x, q.z - w.z), echt = (R, dt) => dt / Math.max(.4, R.tempo || 1);

// ---- wie er is ----
export const kindWeg = (R, k) => R.welzijn.weg.includes(KINDVAN[k]);
export function groepen(R) { // vertrekt er een gezin, dan blijft er nooit een kind alleen over: de kleine groep gaat op in de grote
  const l = GROEPEN.map(g => g.filter(k => !kindWeg(R, k))); return l[1].length === 1 || !l[0].length ? [[...l[0], ...l[1]], []] : l;
}
export const eersteKind = (R, n = 0) => { const l = groepen(R); return R.kinderen[(l[n][0] ?? l[0][0]) ?? 0]; };
export function kindVertrekt(R, k, i, strand, dt) { // samen met zijn ouders naar het strand, en dan met de boot mee
  if (k.uit || R.fase !== 'avond') { k.uit = true; k.zit = k.avond = false; k.stil = true; k.kijk = null; k.praat = 0; k.x = k.z = 4000; return; }
  if (staOp(k, dt)) return; k.avond = false; k.kijk = null; k.praat = 0; k.stil = loop(R.net, k, strand.x + .7 + (i % 3) * 1.4, strand.z + 2.8, dt, false, .8); if (k.stil) k.uit = true;
}

// ---- gebruiken: wat per seizoen en per moment van de dag anders kan ----
/* mee = hoe lang een kind meegaat (1 = 16 tot 26 s, 0 = niet), ver = hoe ver van het kamp dat mag (m), wandel = hoe graag wie vrij is meewandelt, neurie = hoe vaak iemand neuriet.
   SEIZOEN: volgorde Grastijd, Oogsttijd, Droge tijd, Zaaitijd, Wintertijd, Bloeitijd; MOMENT: ochtend, middag, namiddag, avond. Wat niet ingevuld is, volgt GEWOON; het moment gaat voor op het seizoen. */
export const GEWOON = { mee: 1, ver: MEEVER, wandel: 1, neurie: 1 }, SEIZOEN = [{}, {}, {}, {}, {}, {}], MOMENT = { ochtend: {}, middag: {}, namiddag: {}, avond: {} };
export const momentVan = R => { if (R.fase === 'avond') return 'avond'; const d = (R.t * 8) % 1; return d < .33 ? 'ochtend' : d < .66 ? 'middag' : 'namiddag'; }; // acht dagen per seizoen, zelfde klok als het geluid
export const gebruik = (R, wat) => MOMENT[momentVan(R)][wat] ?? SEIZOEN[R.sz]?.[wat] ?? GEWOON[wat];

// ---- naast iemand lopen of staan ----
function ernaast(R, k, a, kant, dt, traag = 1) { const c = Math.cos(a.hoek), s = Math.sin(a.hoek), v = a.stil ? .25 : -.2, q = { x: a.x + c * kant * .85 + s * v, z: a.z - s * kant * .85 + c * v }, d = ver(k, q); if (a.stil && k.stil && d < 1.2) return true; /* wie er is, blijft staan, anders twijfelt hij bij elke stap opnieuw */ return loop(R.net, k, q.x, q.z, dt, false, traag * (d > 5 ? 1.35 : d > 1.2 ? 1.15 : .95)); }

// ---- een kind gaat mee met een ouder ----
const LIEFST = { geit: 9, eten: 8, water: 6, sprokkel: 4, haal: 3, bouw: 2 }, KLEIN = new Set(['brand', 'twijg']), ZWAAR = new Set(['water', 'vis', 'vissen', 'balk', 'knot', 'stam', 'steen', 'leem', 'zeil', 'nat']);
const kanMee = (R, a) => LIEFST[a.rol] && !a.uit && !a.kring && !a.zit && (a.rol !== 'bouw' || a.taak) && ver(a, R.kamp) < gebruik(R, 'ver');
function ouder(R, k, i) { let b = null; R.wie.forEach((a, n) => { if (a.gezin !== KINDVAN[i] || !kanMee(R, a)) return; const d = ver(a, k); if (d > 32) return; const p = LIEFST[a.rol] - d * .25; if (!b || p > b.p) b = { p, n }; }); return b?.n ?? null; }
export function beginMee(R, g, nrs) { // geeft true als er iemand is om mee mee te gaan. Vindt één kind niemand, dan gaan ze samen
  const lang = gebruik(R, 'mee'); if (!lang) return false; const l = nrs.map(i => ouder(R, R.kinderen[i], i)), een = l.find(n => n != null); if (een == null) return false; g.met = l.map(n => n ?? een); g.fase = 'mee'; g.s = g.op = 0; g.duur = (16 + samen(R).r() * 10) * lang; return true;
}
export const laatLos = kids => { for (const k of kids) { if (k.metWie == null) continue; k.metWie = null; k.toont = 0; if (k.bezig === 'tonen') k.bezig = null; k.doet = null; k.kijk = null; k.draagt = false; k.draagMat = null; } };
export function meeStap(R, g, kids, dt) { // geeft false als het voorbij is
  const e = echt(R, dt), sp = dt / Math.max(1, R.tempo || 1); /* hoe lang ze mee zijn, loopt trager als iedereen trager stapt; praten en tonen gaan op ware snelheid */ g.op += sp; if (kids.some(k => k.metWie != null && ver(k, R.wie[k.metWie]) < 4)) g.s += sp; /* de tijd telt pas als ze er zijn */ if (g.s > g.duur || g.op > g.duur + 14 || g.s > 10 && R.hulp && !R.hulp.klaar) { laatLos(kids); return false; }
  for (const [n, k] of kids.entries()) {
    const nr = g.met[n], a = R.wie[nr]; if (!a || !kanMee(R, a) || ver(a, k) > 60) { laatLos(kids); return false; }
    k.metWie = nr; const samenMet = g.met[1 - n] === nr, er = ernaast(R, k, a, samenMet && n ? -1 : 1, dt); k.stil = er && a.stil; const mat = a.last?.mat; k.draagt = !!mat && !ZWAAR.has(mat); k.draagMat = k.draagt ? KLEIN.has(mat) ? 'twijg' : mat : null;
    if (!k.stil) { k.doet = null; } else { k.hoek = a.doet ? a.hoek : naar(k, a); k.doet = a.doet === 'bukken' ? 'bukken' : null; }
    /* nu en dan toont het kind wat het vond: de ouder komt recht van zijn werk, kijkt en zegt er iets over */
    if (k.toont > 0) { k.toont -= e; if (!k.stil || !a.stil || k.toont <= 0) { k.toont = 0; k.bezig = null; } else { k.bezig = 'tonen'; k.doet = null; k.hoek = naar(k, a); k.kijk = a; } }
    else if (k.stil && a.stil && a.doet && (k.toonT = (k.toonT ?? 6.5) - e) < 0) { k.toonT = 12 + samen(R).r() * 12; k.toont = 5.2; if (a.praatje && a.praatje.met !== k) a.praatje.met.praatje = null; praatje(R, k, a, 5); }
    if (!k.praatje) { k.kijk = a.stil && a.doet && a.doet !== 'bukken' ? a : null; if ((k.zegT = (k.zegT ?? 3) - echt(R, dt)) < 0 && ver(a, k) < 3 && !a.praatje) { k.zegT = 6 + samen(R).r() * 9; praatje(R, k, a, 3 + samen(R).r() * 3); } }
  }
  return true;
}
function praatje(R, a, b, s) { const half = s * (.35 + samen(R).r() * .3); a.praatje = { met: b, s, half, eerst: true }; b.praatje = { met: a, s, half, eerst: false }; }

/* kinderen spelen graag waar iemand van hun gezin bouwt: waar die nu staat, als dat niet ver van het kamp is */
export function werkplek(R, kids) { const l = R.wie.filter(a => !a.uit && a.rol === 'bouw' && a.taak && ver({ x: a.taak.p.werf[0], z: a.taak.p.werf[1] }, R.vuur) < 30 && kids.some(k => KINDVAN[R.kinderen.indexOf(k)] === a.gezin)); if (!l.length) return null; const [x, z] = l[Math.floor(samen(R).r() * l.length)].taak.p.werf; return { x, z }; }

// ---- samen onderweg ----
/* wie klaar is om te vertrekken, wacht even op wie hetzelfde doet en bijna klaar is. nog = hoeveel seconden de ander nog bezig is, of null */
export function wachtOp(R, w, dt, zelfde) { w.geduld ??= GEDULD; if (w.geduld <= 0) return false; for (const q of R.wie) { if (q === w || !q.stil || q.uit || ver(q, w) > 7 || !zelfde(q)) continue; const nog = q.nog ?? 9; if (nog > .15 && nog < w.geduld) { w.geduld -= dt; return true; } } return false; }
export const tred = w => w.halt > 0 ? 0 : (w.maat ? w.maatF : 1) * (w.schuld > 0 ? INHAAL : 1); // iets trager of vlugger, zodat twee mensen gelijk lopen
const INHAAL = 1.18; // wie even stilstond om iets te zeggen, stapt daarna door tot de tijd is ingehaald: er raakt dus evenveel af
const vrijeHand = w => !w.last && !w.draagt;
/* nu en dan blijven twee die samen lopen even staan, naar elkaar gekeerd, terwijl de een iets uitlegt */
function halt(R, w, m, e) {
  w.haltT = (w.haltT ?? 9 + samen(R).r() * 12) - e; if (w.haltT > 0 || !vrijeHand(w) || !vrijeHand(m) || ver(w, m) > 2.2 || w.schuld > 0 || m.schuld > 0) return;
  w.haltT = 20 + samen(R).r() * 18; const s = 2.6 + samen(R).r() * 1.4; w.halt = m.halt = s; if (w.praatje?.met === m && m.praatje) w.praatje.s = m.praatje.s = Math.max(w.praatje.s, s + .4); else praatje(R, w, m, s + 1.2);
}
const onderweg = w => !w.stil && !w.kring && !w.zit && !w.uit && !(w.op > 0);
function maten(R, e, dt) { // wie toevallig dezelfde kant uit gaat, loopt samen verder
  const S = samen(R), W = R.wie; for (const w of W) { if (w.halt > 0) { w.halt -= e; w.schuld = (w.schuld || 0) + dt; if (w.zit || w.kring || w.uit || !w.maat && !w.opkijk && !w.praatje) w.halt = 0; } else if (w.schuld > 0) w.schuld = w.stil ? 0 : w.schuld - dt * (INHAAL - 1); const m = w.maat; if (m && (!onderweg(w) || !onderweg(m) || m.maat !== w || ver(w, m) > 7 || !(w.halt > 0) && Math.cos(w.hoek - m.hoek) < -.1)) { if (m.maat === w) m.maat = null; w.maat = null; } }
  for (let i = 0; i < W.length; i++) { const a = W[i]; if (a.maat || !onderweg(a)) continue; for (let j = i + 1; j < W.length; j++) { const b = W[j]; if (b.maat || !onderweg(b) || ver(a, b) > 5.5 || Math.cos(a.hoek - b.hoek) < .75) continue; a.maat = b; b.maat = a; a.maatT = b.maatT = 1 + S.r() * 2; a.links = true; b.links = false; break; } }
  for (const w of W) { const m = w.maat; if (!m) continue; const voor = Math.sin(m.hoek) * (w.x - m.x) + Math.cos(m.hoek) * (w.z - m.z); w.maatF = klem(1 - voor * .09, .86, 1.12); if (w.links && !w.praatje && !m.praatje && ver(w, m) < 3 && (w.maatT -= e) < 0) { w.maatT = 1.2 + S.r() * 3.2; S.r() < .5 ? praatje(R, w, m, 5 + S.r() * 5) : praatje(R, m, w, 5 + S.r() * 5); } if (w.links) halt(R, w, m, e); }
}
const ALLEEN = new Set(['water', 'sprokkel', 'haal', 'eten']);
/* wie niets te doen heeft, wandelt mee met iemand die alleen gaat. Hoogstens één tegelijk; roept het werk, dan stopt het vanzelf (jaar.js vraagt elke halve seconde) */
export function wandel(R, w, dt, nat) {
  const S = samen(R), L = w.loopt; if (!L) {
    if (nat || R.fase !== 'uitvoeren' || R.t > .88 || S.wandelaar && S.wandelaar.loopt || (w.zin = (w.zin ?? 6 + S.r() * 14) - dt * gebruik(R, 'wandel')) > 0) return false; w.zin = 8 + S.r() * 12;
    const q = R.wie.filter(q => q !== w && ALLEEN.has(q.rol) && !q.maat && !q.uit && !q.kring && R.ezel.last == null && ver(q, w) < 18).sort((a, b) => (b.gezin === w.gezin ? 6 : 0) - (a.gezin === w.gezin ? 6 : 0) + ver(a, w) - ver(b, w))[0]; if (!q) return false; w.loopt = { q, tot: R.klok + 26 + S.r() * 16 }; S.wandelaar = w; return true; }
  const q = L.q; if (nat || R.klok > L.tot || R.t > .93 || q.kring || q.zit || q.uit || ver(q, w) > 40 || !ALLEEN.has(q.rol)) { w.loopt = null; return false; }
  if (staOp(w, dt)) return true; if (w.kring) ontspan(w); w.loopt = L; if (w.halt > 0) return true; const er = ernaast(R, w, q, -1, dt); w.stil = er && q.stil; if (w.stil) { w.hoek = naar(w, q); if (!w.praatje) w.kijk = q; } else if (!w.praatje) w.kijk = null; return true;
}

// ---- opkijken als er iets gebeurt ----
export function gebeurt(R, wat, q, { straal = 24, n = 8, roep = null, kom = false } = {}) { // q = { x, z } of een mens; wie het dichtst staat, kijkt eerst
  const S = samen(R), L = [...R.wie, ...R.kinderen].filter(w => w !== q && !w.uit && !w.lig && w.rol !== 'ziek' && w.bezig !== 'dutten' && ver(w, q) < straal).sort((a, b) => ver(a, q) - ver(b, q)).slice(0, n);
  L.forEach((w, i) => { w.opkijk = { q, wacht: i * .25 + S.r() * .4, s: 2.6 + S.r() * 1.6, zwaai: false }; }); const vrij = L.filter(w => !w.last && !w.draagt), z = vrij.find(w => !w.zit); if (z) { z.opkijk.zwaai = true; z.opkijk.s += 1; for (const [i, w] of vrij.filter(w => w !== z).slice(0, 3).entries()) w.opkijk = { q: z, wacht: 1 + i * .45 + S.r() * .3, s: 2.4, zwaai: true }; } if (wat === 'klaar' && !S.na) { const l = L.filter(w => !w.kind && !w.zit && R.wie.includes(w)); for (const a of l) { const b = l.find(b => b !== a && ver(a, b) < 4.4); if (b) { S.na = { a, b, wacht: 2.6 }; break; } } for (const w of l) if (vrijeHand(w) && !w.stil && !(w.schuld > 0) && ver(w, q) < 14) w.halt = 2.8 + S.r() * 1.2; /* wie onderweg is, blijft ervoor staan */ } /* eerst kijken, dan bespreken wie samen bouwde wat er af is */ /* de eerste zwaait, enkele anderen kijken naar hem en zwaaien terug */ if (roep && L.length) klink(R, roep, z || L[0], 1.2);
  if (kom) { const l = groepen(R), i = l.findIndex((g, i) => g.length && R.speur?.[i]?.fase === 'thuis' && ver(R.kinderen[g[0]], q) < 32 && ver(R.kinderen[g[0]], q) > 4); if (i >= 0) S.trek = { groep: i, q, s: 9 }; }
}
export function trek(R, i, kids, dt) { // de kinderen lopen erheen; geeft true zolang ze bezig zijn
  const T = samen(R).trek; if (!T || T.groep !== i) return false; if ((T.s -= echt(R, dt)) < 0) { samen(R).trek = null; for (const k of kids) k.kijk = null; return false; }
  spelUit(R, i); let op = false; for (const k of kids) if (staOp(k, dt)) op = true; if (op) return true; const q = T.q;
  kids.forEach((k, n) => { const a = n / kids.length * 2.4 + 1; if (ver(k, q) < 2.6) { k.stil = true; k.hoek = naar(k, q); } else k.stil = loop(R.net, k, q.x + Math.cos(a) * 2, q.z + Math.sin(a) * 2, dt, false, 1.25); k.kijk = ver(k, q) < 9 ? q : null; if (k.stil && !k.riep) { k.riep = true; if (!n) klink(R, 'roep', k, 1); } }); return true;
}
const draaibaar = w => w.stil && !w.zit && !w.doet && !w.lig; // wie rechtstaat zonder werk, draait zich helemaal naar wie of wat hij aankijkt
function kijkOp(R, e) { // na alle andere regels: even boven wat iemand anders al keek
  { const S = samen(R), N = S.na; if (N && (N.wacht -= e) < 0) { S.na = null; if (ver(N.a, N.b) < 6 && !N.a.uit && !N.b.uit) { praatje(R, N.a, N.b, 5.5); N.a.praatje.pauze = N.b.praatje.pauze = true; N.a.opkijk = N.b.opkijk = null; for (const w of [N.a, N.b]) if (vrijeHand(w)) w.halt = 5.2; } } }
  if (R.fase === 'uitvoeren' || R.fase === 'plannen') { const al = [...R.wie, ...R.kinderen]; for (const q of al) { /* wie zit of werkt, kijkt even op als er iemand vlak langs komt */
    if (q.zit || q.uit || q.stil || q.lig || (q.gezien = (q.gezien ?? 0) - e) > 0) continue; const w = al.find(w => w !== q && w.stil && !w.uit && !w.lig && !w.praatje && !w.praat && !w.opkijk && w.metWie == null && w.rol !== 'ziek' && w.bezig !== 'dutten' && ver(w, q) < 3.4 && !((w.opT2 || 0) > R.klok)); if (!w) continue;
    q.gezien = 3 + samen(R).r() * 4; w.opT2 = R.klok + 10; w.opkijk = { q, wacht: .1, s: 1.3 + samen(R).r(), zwaai: false }; } }
  { const L = [...R.wie, ...R.kinderen].filter(w => w.stil && !w.zit && !w.uit && w.doet === 'bukken'); for (const w of L) { const b = L.filter(q => q !== w && ver(q, w) < 2.6); if (!b.length) continue; const m = { x: (w.x + b.reduce((s, q) => s + q.x, 0)) / (b.length + 1), z: (w.z + b.reduce((s, q) => s + q.z, 0)) / (b.length + 1) }; if (ver(m, w) > .15) w.hoek = naar(w, m); } } // wie samen raapt, staat rond dezelfde plek, met het gezicht naar elkaar
  for (const w of [...R.wie, ...R.kinderen]) { if (!draaibaar(w) || w.uit) continue; if (w.praatje) w.hoek = naar(w, w.praatje.met); else if (!w.kijk && !w.opkijk && R.fase === 'uitvoeren') { const i = R.kinderen.indexOf(w), g = i < 0 ? w.gezin : KINDVAN[i], q = [...R.wie, ...R.kinderen].find((q, n) => q !== w && !q.uit && (n < 12 ? q.gezin : KINDVAN[n - 12]) === g && ver(q, w) < 3.2); if (q) w.hoek = naar(w, q); } } // wie even staat te wachten, staat niet met zijn rug naar zijn eigen gezin
  for (const w of R.wie) if (w.halt > 0) { const q = w.opkijk && !(w.opkijk.wacht > 0) ? w.opkijk.q : w.praatje?.met || w.maat; if (q) w.hoek = naar(w, q); }
  for (const w of [...R.wie, ...R.kinderen]) { const o = w.opkijk; if (!o) continue; if ((o.wacht -= e) > 0) continue; if ((o.s -= e) < 0 || w.uit) { w.opkijk = null; w.kijk = null; w.riep = false; continue; } if (!w.praat) w.kijk = o.q; if (draaibaar(w)) w.hoek = naar(w, o.q); if (o.zwaai && !w.last) { w.groet = Math.max(w.groet || 0, .3); if ((o.zs = (o.zs || 0) + e) > 1.5) o.zwaai = false; } }
}
function thuiskomst(R) { // wie geladen terugkomt, wordt gezien door zijn eigen gezin
  const S = samen(R), T = R.tocht, kop = R.wie[11]; if (T?.fase === 'terug' && !T.gezien && !kop.uit && ver(kop, R.vuur) < 24) { T.gezien = true; gebeurt(R, 'thuis', kop, { straal: 30, roep: 'roep', kom: true }); }
  R.wie.forEach((w, i) => { if (!w.last || w.uit || w.maat && w.praatje || R.klok < (S.thuis?.[i] || 0)) return; const k = R.kinderen.find((k, n) => KINDVAN[n] === w.gezin && !k.uit && k.metWie == null && !k.opkijk && !k.zit && ver(k, w) < 9) || R.wie.find(q => q !== w && q.gezin === w.gezin && q.zit && !q.uit && !q.opkijk && q.bezig !== 'dutten' && q.rol !== 'ziek' && ver(q, w) < 8); if (!k) return; (S.thuis ||= [])[i] = R.klok + 40; k.opkijk = { q: w, wacht: 0, s: 1.8, zwaai: true }; if (!w.praatje) w.opkijk = { q: k, wacht: .3, s: 1.5, zwaai: false }; klink(R, 'groet', k, .8); });
}

// ---- wanneer iemand te horen is ----
export function klink(R, soort, w, duur = 2) { const l = samen(R).stem ||= [], i = R.wie.indexOf(w); if (w.uit || l.length > 12) return; l.push({ soort, wie: i >= 0 ? i : 12 + R.kinderen.indexOf(w), w, duur }); }
function stemmen(R, e) {
  const S = samen(R), avond = R.fase === 'avond'; for (const w of [...R.wie, ...R.kinderen]) { const p = w.praat > 0 && !w.uit; if (p && !w.sprak) klink(R, w.kind && !w.zit && !w.praatje ? 'spel' : avond && S.plan?.modus === 'al' ? 'vertel' : ['raad', 'einde'].includes(R.fase) ? 'raad' : 'praat', w, w.praatje ? w.praatje.half : 4); if (!p && w.sprak && w.zit && S.r() < .16) { const l = [...R.wie, ...R.kinderen].filter(q => q !== w && q.zit && !q.uit && q.bezig !== 'dutten' && q.rol !== 'ziek' && ver(q, w) < 5); if (l.length > 1) { const q = l[Math.floor(S.r() * l.length)]; q.lachT = 1.8; klink(R, 'lach', q, 1.5); } } w.sprak = p; }
  if ((S.neurie = (S.neurie ?? 20) - e * gebruik(R, 'neurie')) < 0) { S.neurie = 35 + S.r() * 40; const l = R.wie.filter(w => !w.uit && w.rol !== 'ziek' && !w.praat && !w.praatje && (w.zit && ['kleren', 'snijden', 'vlechten'].includes(w.bezig) || w.stil && w.doet === 'bukken')); if (l.length) klink(R, 'neurie', l[Math.floor(S.r() * l.length)], 7); }
}
export function gezinnen(R, dt) { const e = echt(R, dt); if (R.fase === 'uitvoeren' || R.fase === 'plannen') { maten(R, e, dt); thuiskomst(R); } kijkOp(R, e); stemmen(R, e); }
