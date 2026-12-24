// De avond en de raad: allemaal samen rond het vuur. Zuivere regels, zonder beeld; hoort bij samen.js.
// PLAATS  Elk gezin zit bij elkaar, met een opening tussen de gezinnen. Twee volwassenen en de kinderen vooraan, de derde wat achteruit: die leunt of ligt. Afstanden zijn nooit gelijk.
//         Een gezin zit in een hoefijzer: de buitenste dichter bij het vuur en half naar de anderen gedraaid, zodat ze elkaar zien. Een ouder houdt een arm om het kind dat tegen hem leunt.
// HOUDING Zoals mensen zonder stoelen zitten (Hadza, PMC7132251): kleermaker, op de knieën of hielen, een knie op, gehurkt, achterover op de handen, op een zij. Elke 16 tot 42 seconden anders. Hoe later, hoe meer mensen liggen.
// VERLOOP Eerst eten en praten per gezin. Daarna steeds vaker één verteller voor iedereen (Wiessner 2014, PMC4191796: 's avonds bij het vuur zijn vier op de vijf lange gesprekken verhalen). De jongste valt naast het gezin in slaap.
// VUUR    Nu en dan hurkt iemand van de eerste rij bij het vuur en port erin. Soms verhuist iemand naar een ander gezin.
// RAAD    Zelfde regels in een ruimere kring, rechter op, kortere beurten. De kinderen spelen stil aan de rand (samen.js); één van hen komt soms meeluisteren.
import { gebruik } from './gebruik.js';
// ZITTEN  Rechtop op de knieën enkel op de raad: van ver lijkt dat op staan.
import { inIets } from './ruimte.js';
import { loop } from './wegen.js';
import { isLijn, langs, erin } from './kamp.js';
import { KINDVAN, klink } from './gezin.js';
import { opening, steenDrager, wieSpreekt } from './raadregels.js';
import { samen, omheen, wend, staOp, ontspan, gesprek, bezigheid, HOU, OPWERK, LIGT, kleine } from './samen.js';

const TAU = Math.PI * 2, naar = (w, q) => Math.atan2(q.x - w.x, q.z - w.z), echt = (R, dt) => dt / Math.max(.4, R.tempo || 1);
const VROUW = new Set([1, 4, 5, 7, 9, 11]), OUD = new Set([2, 6]);
export const avonds = R => ['avond', 'raad', 'einde'].includes(R.fase);
const RUIM = .78, DICHT = .5; // zoveel meter tussen twee mensen die zitten; een kind zit dichter tegen zijn familie
const vrij = (R, x, z) => !(R.vol?.(x, z, .45) || inIets(R, { x, z }) || R.extra.some(b => Math.hypot(b.x - x, b.z - z) < (b.stapel ? 1.7 : .9)) || R.plannen.some(p => !p.vernield && p.klaar == null && p.werf && Math.hypot(p.werf[0] - x, p.werf[1] - z) < 1.4) /* daar ligt het hout klaar */ || R.plannen.some(p => !p.vernield && !(p.klaar == null && p.begonnen == null) /* waar nog niets staat, kan je zitten */ && p.soort !== 'schaduw' && p.soort !== 'kring' && (isLijn(p) ? langs(p.vorm.punten, 1).some(q => Math.hypot(q[0] - x, q[1] - z) < .5) : p.vorm.x != null && erin(p, x, z, .4))));

// ---- wie waar zit ----
function zitplan(R) {
  const S = samen(R), raad = R.fase !== 'avond', nr = (raad ? 'r' : 'a') + R.nu; if (S.plan?.nr === nr) return S.plan;
  const r = S.r, V = R.vuur, dicht = raad ? 1 : gebruik(R).dicht, r0 = raad ? 3 : 2.2 * dicht, r1 = raad ? 4.1 : 3 * dicht, rij = [0, 1, 2, 3], stoel = []; for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rij[i], rij[j]] = [rij[j], rij[i]]; }
  /* 's avonds verdeelt het kamp enkel de kant van het vuur waar plaats is: staat daar een zeil of een stapel, dan schuiven de gezinnen op, elk in zijn eigen stuk */
  const N = 126, ruim = []; if (!raad) for (let i = 0; i < N; i++) { const a = i * TAU / N; if ([2.25, 2.7].every(d => vrij(R, V.x + Math.cos(a) * d, V.z + Math.sin(a) * d))) ruim.push(a); }
  const start = Math.floor(r() * N), stuk = ruim.length > 40 ? (() => { let g = 0, j = 0; ruim.forEach((a, i) => { const d = (a - ruim[(i || ruim.length) - 1] + TAU) % TAU; if (d > g) { g = d; j = i; } }); if (g < .2) j = start % ruim.length; return u => ruim[(j + Math.max(0, Math.min(ruim.length - 1, Math.round(u * (ruim.length - 1))))) % ruim.length]; })() : null; // u van 0 tot 1 langs de vrije kant, te beginnen na het grootste gat
  const zet = (f, wie, a, d, achter, vak = null) => { // staat er iets, of zit er al iemand, dan schuift hij op langs het vuur of een rij naar achteren: wat het dichtst bij zijn eigen plaats is
    let best = null, ruimst = null; for (let k = 0; k < 5; k++) for (let n = 0; n < 62; n++) { const e = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .1, D = d + k * .6, A = a + e, x = V.x + Math.cos(A) * D, z = V.z + Math.sin(A) * D;
      if (open && (A < a0 + .3 || A > a0 + .7 + 4 * breed)) continue; /* de kant van de speler blijft vrij */ const recht = k > 0 && stoel.some(q => Math.cos(q.a - A) > .985), kost = Math.abs(e) * d + k * 3.2 /* liever opschuiven langs het vuur dan ver naar achteren */ + (recht ? 1.5 : 0) + (vak && Math.cos(A - vak[0]) < Math.cos(vak[1]) ? 5 : 0) /* bij zijn eigen gezin blijven */; if (best && kost >= best.kost) continue; // liever niet recht achter iemands rug
      const los = Math.min(9, ...stoel.map(q => Math.hypot(q.x - x, q.z - z) * (q.f === f && (wie > 11 || q.wie > 11) ? RUIM / DICHT : 1))); if (best && los < RUIM || ruimst && los < RUIM && los <= ruimst.los || !vrij(R, x, z)) continue; const q = { f, a: A, r: D, x, z, achter: achter || k > 0, wie, kost, los }; if (los >= RUIM) best = q; else ruimst = q; }
    const q = best || ruimst || { f, a, r: d, x: V.x + Math.cos(a) * d, z: V.z + Math.sin(a) * d, achter, wie }; stoel.push(q); return q; };
  const open = raad ? opening(R) : null, a0 = open ? open.a : r() * TAU, breed = open ? open.breed : (TAU - .5) / 4, honden = []; if (open) rij.sort((a, b) => a - b); // op de raad blijft de kant van de speler open: daar liggen de kringen in het zand
  rij.forEach((f, n) => {
    const c = a0 + .5 + (n + .5) * breed, kids = raad ? [] : KINDVAN.map((g, k) => g === f && k !== 3 ? 12 + k : -1).filter(k => k > 0), groot = [f * 3, f * 3 + 1, f * 3 + 2], lui = f === 0 ? 0 : Math.floor(r() * 3), voor = groot.filter((_, k) => k !== lui); voor.splice(1, 0, ...kids);
    if (stuk) { /* zoveel vooraan als er plaats is, kinderen eerst; de rest schuift er vlak achter aan */
      const br = ruim.length * TAU / N / 4, c1 = stuk((n + .5) / 4), n1 = Math.min(voor.length, Math.max(2, Math.floor((br - .2) / .34) + 1)), rang = [voor[0], ...kids, ...voor.filter(w => w < 12).slice(1)], v1 = voor.filter(w => rang.indexOf(w) < n1), rest = [...voor.filter(w => !v1.includes(w)), groot[lui], ...(f === 0 ? [15] : [])], stp = v1.length > 1 ? Math.min(.38, (br - .15) / (v1.length - 1)) : 0, vak = [c1, br / 2 + .12];
      v1.forEach((w, k) => zet(f, w, c1 + (k - (v1.length - 1) / 2) * stp, r0 + .42 - .45 * Math.abs(2 * k / Math.max(1, v1.length - 1) - 1) + r() * .1 - (w > 11 ? .08 : 0), false, vak)); rest.forEach((w, k) => zet(f, w, c1 + (k - (rest.length - 1) / 2 + .25) * .36, r0 + 1 + r() * .2, w < 12, vak)); return; }
    const stap = (raad ? .3 : .38) + r() * .05; const bij = voor.map((w, k) => k ? w > 11 || voor[k - 1] > 11 ? DICHT * 1.06 / r0 : stap : 0), half = bij.reduce((s, v) => s + v, 0) / 2; let schuif = -half; voor.forEach((w, k) => zet(f, w, c + (schuif += bij[k]) + (r() - .5) * .07, raad ? r0 + r() * .4 : r0 + .42 - .45 * Math.abs(2 * k / Math.max(1, voor.length - 1) - 1) + r() * .12, false)); zet(f, groot[lui], c + (f === 0 ? .32 : (r() - .5) * .4), r1 + r() * .3, true); if (f === 0 && !raad) zet(f, 15, c - .38, 3.05, false); });
  for (const n of [0, 2]) { const c = stuk ? stuk((n + 1) / 4) : a0 + .5 + (n + 1) * breed; stoel.push({ f: rij[n], a: c, r: r1 - .45, x: V.x + Math.cos(c) * (r1 - .45), z: V.z + Math.sin(c) * (r1 - .45), achter: true, wie: null }); } // twee lege plekken tussen de gezinnen: daar kan iemand bij gaan zitten
  for (const [a, d] of [[a0 + .1, r0 - .1], [a0 + .5 + 1.9 * breed, r1 + .9]]) honden.push({ x: V.x + Math.cos(a) * d, z: V.z + Math.sin(a) * d });
  const mid = rij.map((_, f) => { const l = stoel.filter(q => q.f === f && q.wie != null), x = l.reduce((s, q) => s + q.x, 0) / l.length - V.x, z = l.reduce((s, q) => s + q.z, 0) / l.length - V.z, d = Math.hypot(x, z) || 1, m = Math.max(.6, d - .75) / d; return { x: V.x + x * m, z: V.z + z * m }; }); // het midden van elk gezin, wat dichter bij het vuur
  return S.plan = { nr, raad, mid, stoel, honden, van: new Map(stoel.filter(q => q.wie != null).map(q => [q.wie, q])), kring: rij.map(() => ({ wie: [], s: 1 + r() * 3, vuur: true })), al: { wie: [], s: 2 }, modus: raad ? 'al' : 'gezin', s: raad ? 6 : 30 + r() * 20, u: 0, vuurT: 14 + r() * 12, ruilT: 35 + r() * 20 };
}

// ---- hoe iemand zit ----
const OPSNEEUW = { 4: 3, 5: 1, 7: 2, 8: 2 }; // in de winter ligt of leunt niemand in de sneeuw: achterover wordt een knie op, op een zij wordt knielen, op de rug of benen opzij wordt op de hielen (nummers van HOU)
function kiesHouding(R, w, i, P, q, S) { const h = kiesHouding_(R, w, i, P, q, S); return R.sz === 4 || h === HOU.achterover || h === HOU.zijlig ? OPSNEEUW[h] ?? h : h; /* achterover en op een zij ogen van dichtbij nog als kruipen: weg tot die houdingen in kamp/rust.js beter zijn */ }
function kiesHouding_(R, w, i, P, q, S) {
  const r = S.r, laat = w.av.t, kind = i > 11; if (i === 15 && laat > 45) return HOU.slapen; if (w.bz?.soort && w.bz.soort !== 'warmen') return kleine(r, VROUW.has(i) || kind ? [2, 8, 0, 8] : [0, 3, 2, 0], w.houding);
  if (kind) return kleine(r, laat > 60 ? [0, 8, 5, 8, 4] : [0, 8, 6, 0, 2], w.houding); if (P.raad) return kleine(r, q.achter ? [4, 0, 3, 1] : VROUW.has(i) ? [2, 8, 0, 1] : [0, 3, 1, 0, 6], w.houding);
  if (q.achter && Math.min(9, ...P.stoel.filter(u => u !== q && u.wie != null).map(u => Math.hypot(u.x - q.x, u.z - q.z))) < 1.2) return kleine(r, VROUW.has(i) ? [8, 2, 0] : [0, 3, 4], w.houding); // geen plaats om te liggen
  if (q.achter) return kleine(r, laat > 80 ? [5, 4, 7, OUD.has(i) ? 9 : 5] : laat > 25 ? [4, 5, 0, 5] : [4, 5, 4, 0], w.houding); return kleine(r, VROUW.has(i) ? [2, 8, 0, 2, 8] : [0, 3, 2, 3, 6], w.houding);
}
/* een kind leunt tegen wie van zijn familie vlak naast hem zit: 1 = aan zijn rechterkant, -1 = links */
function tegen(P, q) { const u = [...P.van.values()].filter(u => u !== q && u.wie < 12 && u.f === q.f && Math.hypot(u.x - q.x, u.z - q.z) < .8).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; return u ? { u, kant: Math.sign(Math.sin(u.a - q.a)) * -1 || 0 } : { u: null, kant: 0 }; }
export function avondkring(R, w, i, dt) { // i: 0 tot 11 volwassenen, 12 tot 16 kinderen
  const S = samen(R), P = zitplan(R), V = R.vuur, r = S.r; w.doet = null; w.draagt = false; w.last = null; if (w.kring) { staOp(w, dt); if (w.kring) ontspan(w); } if (w.av?.P !== P) { if (w.zit) { staOp(w, dt); return; } w.av = { P, t: 0, buiten: false, hs: 0 }; w.avond = false; } if (P.raad && w.av?.draag) { steenDrager(R, w, dt, V); return; } if (!w.avond && ![1, 3].includes(w.av.breng?.st) && staOp(w, dt)) { if (w.av.breng?.st === 2) w.bezig = 'reiken'; return; }
  const A = w.av, q = P.van.get(i); if (!q) { w.stil = true; return; } if (A.breng) { breng(R, w, i, q, dt); return; } const d = A.vuur > 0 ? 1.3 : q.r, X = V.x + Math.cos(q.a) * d, Z = V.z + Math.sin(q.a) * d;
  if (!w.avond) { // eerst buitenom tot achter zijn plaats, dan recht naar binnen
    if ((A.zoek = (A.zoek || 0) + dt) > 28) A.buiten = true; /* staat er iets in de weg, dan recht erop af */ if (!A.buiten) { const R1 = Math.max(q.r + .9, 4.4), b = { x: V.x + Math.cos(q.a) * R1, z: V.z + Math.sin(q.a) * R1 }; if ((A.meet = (A.meet || 0) - dt) < 0) { if (A.toen && Math.hypot(w.x - A.toen.x, w.z - A.toen.z) < .6) A.recht = 14; A.toen = { x: w.x, z: w.z }; A.meet = 2; }
      if ((A.recht = (A.recht || 0) - dt) > 0 && Math.hypot(w.x - b.x, w.z - b.z) > 4) { w.stil = false; loop(R.net, w, b.x, b.z, dt, false, .6); return; } /* blijft hij achter een zeil hangen, dan zoekt hij zijn weg over de paden */
      let p = omheen(w, V, R1 - .1, b); const e = Math.hypot(w.x - V.x, w.z - V.z); if (e < R1 - .5 && p !== b) { const a = Math.atan2(w.z - V.z, w.x - V.x); p = { x: V.x + Math.cos(a) * R1, z: V.z + Math.sin(a) * R1 }; } w.stil = false; if (loop(R.net, w, p.x, p.z, dt, false, Math.hypot(w.x - b.x, w.z - b.z) > 14 ? .8 : .45) && p === b) A.buiten = true; return; }
    { const p = P.raad && Math.abs(Math.sin((Math.atan2(w.z - V.z, w.x - V.x) - q.a) / 2)) > .3 ? omheen(w, V, 1.7, { x: X, z: Z }) : null; /* wie al voor zijn plaats staat, stapt er recht naartoe */ w.stil = loop(R.net, w, p ? p.x : X, p ? p.z : Z, dt, false, P.raad ? .55 : .3) && (!p || p.x === X && p.z === Z); } if (!w.stil) { A.draai = 0; return; } w.hoek = naar(w, V); if ((A.draai = (A.draai || 0) + dt) < .6) return; w.avond = true; A.hs = 0; A.nieuw = true; if (A.t === 0) A.eet = !P.raad && (!q.achter || r() < .4) ? 22 + r() * 25 : 0; }
  const e = echt(R, dt); w.zit = true; w.stil = true; { const h = naar(w, V), m = naar(w, P.mid[q.f]) - h, om = P.modus === 'gezin' && !P.raad && !w.krijgt && q.wie != null ? Math.max(-.8, Math.min(.8, Math.atan2(Math.sin(m), Math.cos(m)) * .6)) : 0; A.om = (A.om || 0) + (om - (A.om || 0)) * Math.min(1, e * .8); w.hoek = wend(w, h + A.om, e); } /* naar zijn gezin, en verder mee met wie hij aankijkt; vertelt iemand voor allen, dan weer naar het vuur */ A.t += e; if (i > 11) { const T = P.raad ? null : (A.leun ??= tegen(P, q)); w.leun = T?.kant || 0; w.tegen = T?.u ? R.wie[T.u.wie] : null; }
  if (A.vuur > 0) { w.houding = HOU.hurken; w.bezig = 'vuur'; w.bz = null; if ((A.vuur -= e) <= 0) { A.buiten = true; A.vuur = 0; w.avond = false; staOp(w, dt); } return; }
  if (A.eet > 0) { A.eet -= e; w.bezig = A.nieuw && A.t < 2 ? null : 'eten'; if (A.eet <= 0) { w.bezig = null; w.bz = { soort: null, s: 4 + r() * 12 }; A.hs = Math.min(A.hs, 3 + r() * 8); } }
  else if (LIGT.has(w.houding) || i > 11 || P.modus === 'al' && P.al.verteller === i /* wie vertelt, legt zijn werk neer: hij heeft zijn handen nodig */ || P.raad && w.bz?.soort == null) { w.bezig = null; w.bz = null; } else bezigheid(R, w, e, P.kring[q.f]);
  if ((A.hs -= e) < 0) { A.hs = (A.nieuw ? 10 : 16) + r() * 26; A.nieuw = false; let h = kiesHouding(R, w, i, P, q, S); if (A.eet > 0 && !OPWERK.has(h)) h = q.achter ? 0 : 3; w.houding = h; }
}

// ---- een kom eten halen aan het vuur en ze aan iemand geven ----
function breng(R, w, i, q, dt) { // stap 0: naar het vuur, 1: opscheppen, 2: naar de ander, 3: geven, 4: terug naar zijn plaats
  const A = w.av, B = A.breng, V = R.vuur, e = echt(R, dt), n = B.naar, naast = (p, d) => { const a = Math.atan2(p.z - V.z, p.x - V.x); return { x: V.x + Math.cos(a) * d, z: V.z + Math.sin(a) * d }; }, ga = p => { const o = Math.hypot(p.x - w.x, p.z - w.z) < .7 ? p : omheen(w, V, 1.45, p); /* de laatste stap gaat recht, ook al is dat dichter bij het vuur dan de omweg */ w.stil = loop(R.net, w, o.x, o.z, dt, false, .3) && o === p; return w.stil; };
  if (B.st < 4 && (!n.avond || n.uit || (B.t = (B.t || 0) + e) > 40)) { B.st = 4; w.praat = 0; n.krijgt = null; }
  if (B.st === 0) { if (ga(naast({ x: V.x + Math.cos(q.a), z: V.z + Math.sin(q.a) }, 1.3))) { B.st = 1; B.s = 3.4; } }
  else if (B.st === 1) { w.stil = true; w.zit = true; w.houding = HOU.hurken; w.hoek = naar(w, V); w.bezig = 'scheppen'; if ((B.s -= e) < 0) B.st = 2; }
  else if (B.st === 2) { w.bezig = 'reiken'; w.kijk = n; if (ga(naast(n, Math.max(1.35, Math.hypot(n.x - V.x, n.z - V.z) - .72)))) { B.st = 3; B.s = 7.2; if (!OPWERK.has(n.houding) || n.houding === 1) n.houding = n.kind ? 0 : 8; } }
  else if (B.st === 3) { // hij hurkt bij de ander, die steekt zijn handen uit; daarna wisselen ze een paar woorden
    w.stil = true; w.zit = true; w.houding = HOU.hurken; w.hoek = naar(w, n); w.kijk = n; n.kijk = w; n.krijgt = w; B.s -= e; const geeft = B.s > 4.6; w.bezig = geeft ? 'reiken' : null; n.bezig = B.s < 6 ? geeft ? 'reiken' : 'eten' : n.bezig;
    if (!geeft && !B.weg) { B.weg = true; n.av.eet = 16 + samen(R).r() * 14; n.bz = null; } w.praat = !geeft && B.s > 2.4 ? 1 : 0; n.praat = B.s < 2.2 && B.s > .5 ? 1 : 0; if (B.s < 0) { B.st = 4; w.praat = n.praat = 0; n.krijgt = null; } }
  else { w.bezig = null; w.kijk = null; if (ga(naast({ x: V.x + Math.cos(q.a), z: V.z + Math.sin(q.a) }, 1.5))) { A.breng = null; A.buiten = true; w.avond = false; } }
}

// ---- wie aan het woord is ----
export function avondpraat(R, dt) {
  const S = samen(R), P = zitplan(R), r = S.r, e = echt(R, dt), wie = i => i > 11 ? R.kinderen[i - 12] : R.wie[i], hier = [...P.van].filter(([i]) => wie(i).avond && wie(i).av?.P === P && !(P.raad && i > 11)); P.u += e; if (hier.length < 2) return; if (P.raad) wieSpreekt(R, P, hier.map(([i]) => i), dt);
  const wakker = hier.filter(([i]) => wie(i).houding !== HOU.slapen); for (const [i] of hier) if (wie(i).houding === HOU.slapen) { wie(i).kijk = null; wie(i).praat = 0; }
  if ((P.s -= e) < 0) { P.modus = P.modus === 'al' ? 'gezin' : 'al'; P.s = P.modus === 'al' ? 40 + r() * 40 : P.raad ? 4 + r() * 4 : 14 + r() * 16; P.al.verteller = null; for (const [i] of hier) { wie(i).praat = 0; wie(i).kijk = null; } }
  if (P.modus === 'gezin') P.kring.forEach((k, f) => { k.wie = wakker.filter(([, q]) => q.f === f).map(([i]) => wie(i)); gesprek(R, k, dt); });
  else { const k = P.al, l = wakker.map(([i]) => i), g = l.filter(i => i < 12 && !(wie(i).av.eet > 0) && !(wie(i).av.vuur > 0)); if (!l.includes(k.verteller) || (k.s -= e) < 0) { const m = g.filter(i => i !== k.verteller && (P.raad || !LIGT.has(wie(i).houding))); k.verteller = !P.raad && m.includes(2) && r() < .4 ? 2 : m.length ? m[Math.floor(r() * m.length)] : g[0] ?? null; k.s = P.raad ? 5 + r() * 7 : 18 + r() * 22; k.u = 0; } k.u += e; const T = k.verteller == null ? null : wie(k.verteller), zwijgt = k.u % 7.3 > (P.raad ? 5.9 : 5.1);
    /* de verteller zwijgt even: één luisteraar antwoordt en iedereen kijkt naar hem, ook de verteller */
    if (T && !P.raad && zwijgt !== k.zweeg) { k.zweeg = zwijgt; if (zwijgt && r() < .45) { k.lach = 2.4; const g2 = l.filter(i => i !== k.verteller); klink(R, 'lach', wie(g2[Math.floor(r() * g2.length)] ?? k.verteller), 1.6); } } /* soms geen antwoord maar gelach */ if (k.lach > 0) k.lach -= e;
    const wakkeren = l.filter(i => i !== k.verteller && !LIGT.has(wie(i).houding) && !(wie(i).av.eet > 0) && !(wie(i).bezig && wie(i).bezig !== 'warmen')), A = T && zwijgt && !(k.lach > 0) && !P.stem && !R.naarJou && wakkeren.length ? wie(wakkeren[(Math.floor(k.u / 7.3) * 3 + k.verteller) % wakkeren.length]) : null;
    for (const i of l) { const w = wie(i); if (w.krijgt) continue; w.lacht = k.lach > 0 && !(w.av.eet > 0 && i % 2) ? 1 : 0; const a = (k.u * .13 + i * .377) % 1, hand = w.bezig && w.bezig !== 'warmen'; w.praat = w === A && k.u % 7.3 > 5.8 ? 1.45 : w === T && !zwijgt && (k.u % 7.3 > .5 || P.raad) ? 1.7 : 0; /* tussen verhaal en antwoord valt een korte stilte */ if (A) { w.kijk = w === A ? T : hand && a < .5 && w !== T ? null : A; continue; } w.kijk = P.stem && R.oog && (w === T || R.naarJou) ? R.oog : w === T ? wie(l[(Math.floor(k.u / 3.1) * 5 + 3) % l.length]) : hand ? a > .7 ? T : null : a < (i > 11 ? .9 : .72) ? T : null; if (w.kijk === w) w.kijk = null; } }
  /* wie eten krijgt, let alleen daarop; wie iemand vlak voorbij ziet lopen, kijkt even op */
  { const lopers = [...R.wie, ...R.kinderen].filter(q => !q.uit && !q.zit && !q.stil); for (const [i] of hier) { const w = wie(i); if (w.krijgt) { w.kijk = w.krijgt; continue; } if (w.houding === HOU.slapen || w.praat) continue; const q = lopers.find(q => q !== w && Math.hypot(q.x - w.x, q.z - w.z) < 5); if (q) w.kijk = q; } }
  /* om de zoveel seconden gebeurt er iets kleins: iemand schept op en brengt het naar iemand van zijn gezin */
  if (!P.raad && (P.brengT = (P.brengT ?? 3) - e) < 0) { P.brengT = 11 + r() * 9; const bezet = hier.some(([i]) => wie(i).av.vuur > 0) || [...P.van].some(([i]) => wie(i).av?.breng), rust = i => wie(i).houding !== HOU.slapen && !wie(i).hond && !(wie(i).av.eet > 0) && i !== P.al.verteller, g = hier.filter(([i]) => i < 12 && rust(i)), n = hier.filter(([i]) => rust(i)), paar = f => g.flatMap(([i, q]) => n.filter(([j, u]) => j !== i && f(q, u)).map(([j]) => [i, j])); let L = paar((q, u) => u.f === q.f); if (!L.length || r() < .3) L = paar(() => true); /* meestal voor het eigen gezin, soms voor een ander */ if (!bezet && L.length) { const [i, j] = L[Math.floor(r() * L.length)], w = wie(i); w.praat = 0; w.kijk = null; staOp(w, dt); w.avond = false; w.av.breng = { naar: wie(j), st: 0 }; } }
  /* iemand port in het vuur; iemand gaat bij een ander gezin zitten */
  if ((P.vuurT -= e) < 0) { P.vuurT = 45 + r() * 40; const m = hier.filter(([i, q]) => i < 12 && !q.achter && !wie(i).hond && !(wie(i).av.eet > 0) && !wie(i).praat); if (m.length && !hier.some(([i]) => wie(i).av.vuur > 0)) { const w = wie(m[Math.floor(r() * m.length)][0]); staOp(w, dt); w.av.vuur = 15 + r() * 10; w.av.buiten = true; w.avond = false; } }
  if (!P.raad && (P.ruilT -= e) < 0) { P.ruilT = 45 + r() * 40; const m = hier.filter(([i, q]) => i < 12 && i !== 2 && q.achter && wie(i).houding !== HOU.slapen), s = P.stoel.filter(q => q.wie == null); if (m.length && s.length) { const [i, oud] = m[Math.floor(r() * m.length)], q = s.sort((a, b) => Math.hypot(a.x - oud.x, a.z - oud.z) - Math.hypot(b.x - oud.x, b.z - oud.z))[0], w = wie(i); oud.wie = null; q.wie = i; P.van.set(i, q); w.avond = false; w.av.buiten = false; staOp(w, dt); } }
}
export const avondstoelen = R => zitplan(R).stoel.filter(q => q.wie != null); // voor de camera: waar straks iedereen zit
export const hondAvond = (R, i) => zitplan(R).honden[i];
