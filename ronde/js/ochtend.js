// De ochtend: tussen de nacht en het plannen. Zuivere regels, zonder beeld.
// NACHT   R.nacht = { s }: zolang het beeld nog donker wordt, blijft iedereen precies zitten zoals hij zat. In het donker legt gloren.js iedereen waar hij sliep; daarna is R.nacht weer leeg.
// WAKKER  Elk op zijn eigen moment, de ouderen eerst. Komt overeind, rekt zich uit, blijft nog even zitten en staat dan pas op. Wie in een hut slaapt, komt buiten en rekt zich daar uit.
// ZEIL    Onder een slaapzeil kan niemand rechtop staan. Wie daar slaapt, blijft er eerst wat zitten, schuift dan zittend naar de open kant, staat daar op en rekt zich pas buiten uit.
// KIND    Een kind slaapt door tot een ouder het wekt: die loopt erheen, hurkt, schudt het zacht aan de schouder en zegt iets. Is er geen ouder in de buurt, dan wordt het vanzelf wakker.
// SPELER  Hoeft nergens op te wachten. Begint het seizoen terwijl er nog iemand ligt, dan staat die vlugger op en haalt hij de verloren tijd onderweg in.
// Uitkomst om te tekenen: zit, houding, bezig ('rekken', 'wekken'), bed = { a } (richting van de voeten naar het hoofd), deken (0 of 1), binnen (in de hut, dus niet te zien).
import { loop } from './wegen.js';
import { samen, staOp, ontspan, HOU, LIGT } from './samen.js';
import { KINDVAN, klink } from './gezin.js';
import { inIets } from './ruimte.js';

const ver = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), naar = (w, q) => Math.atan2(q.x - w.x, q.z - w.z);
export const REK = 3.5, WEK = 3.6, KOMOP = 3.4; // seconden: uitrekken, wekken, en van liggen naar zitten
const DONKER = 1.8; // s: zo lang wacht de nacht hoogstens op het beeld. Zonder beeld gaat iedereen daarna gewoon, elk op zijn moment, verder
export const leeg = w => { ontspan(w); w.zit = w.avond = w.binnen = false; w.av = w.ocht = w.bed = null; w.deken = w.talm = w.laat = w.door = 0; w.op = w.recht = 0; w.bezig = w.kijk = null; w.praat = 0; w.draai = 0; w.buiten = false; };

// ---- een nieuwe fase: niemand springt tegelijk op ----
/* wie zit, blijft nog tot 'lang' seconden zitten voor hij opstaat (samen.js staOp) */
export const talm = (R, lang) => { const r = samen(R).r; for (const w of [...R.wie, ...R.kinderen]) if (w.zit && !w.ocht) w.talm = r() * lang; };
// ---- vertrekken bij het begin van een seizoen ----
/* Niet iedereen tegelijk: de verkenners eerst, daarna gezin na gezin. Wie nog niet aan de beurt is, blijft zitten waar hij zat (jaar.js stap). Seconden zoals de speler ze ziet, ook als het spel traag loopt */
export const VERTREK = { eerst: 2.5, gezin: 6.5, los: 3.5 };
const gezien = (R, dt) => dt / Math.max(.2, R.tempo || 1);
export function vertrek(R) {
  const r = samen(R).r, rij = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rij[i], rij[j]] = [rij[j], rij[i]]; }
  const beurt = g => VERTREK.eerst + Math.max(0, rij.indexOf(g)) * VERTREK.gezin + r() * VERTREK.los;
  for (const w of R.wie) w.later = w.uit || w.taak || w.last || w.rol === 'geit' ? 0 : w.rol === 'verken' ? .5 + r() * 2 : beurt(w.gezin);
  R.kinderen.forEach((k, i) => { if (k.zit && !k.ocht) k.talm = beurt(KINDVAN[i]) * Math.max(.2, R.tempo || 1); });
}
/* de tijd die wie bouwt zo verliest, haalt hij in met zijn handen en niet met zijn voeten: niemand hoeft daarvoor te haasten (jaar.js werk) */
export function nogNiet(R, w, dt) { if (w.rol === 'bouw') w.achter = (w.achter || 0) + dt; if ((w.later -= gezien(R, dt)) > 0) return; w.later = 0; if (w.zit && !w.ocht) w.talm = samen(R).r() * .8; }
export const valtNacht = R => { R.nacht = { s: 0 }; };
export function nachtStap(R, dt) { // geeft true zolang het nog donker wordt
  if (!R.nacht) return false; if ((R.nacht.s += dt) > DONKER || !['plannen', 'raad'].includes(R.fase)) { R.nacht = null; talm(R, 12); return false; }
  for (const w of [...R.wie, ...R.kinderen, ...R.honden]) if (!w.uit) w.stil = true; return true;
}

// ---- slapen gaan (gloren.js roept dit op in het donker) ----
/* bed = { x, z, a, binnen, uit: { x, z }, voor: { x, z } }: uit = waar hij zich buiten uitrekt, voor = de rand van het slaapzeil; s = over hoeveel seconden hij wakker wordt */
export function legNeer(R, w, bed, s, diep = true) {
  Object.assign(w, { x: bed.x, z: bed.z, stil: true, zit: !bed.binnen, binnen: !!bed.binnen, houding: diep ? HOU.slapen : 0, bezig: diep || bed.binnen ? null : 'dutten', deken: bed.binnen ? 0 : 1, bed: bed.binnen || !diep ? null : { a: bed.a, voor: bed.voor }, doet: null, draagt: false, last: null, ocht: { st: bed.binnen ? 'binnen' : 'slaapt', s, uit: bed.uit, wacht: 0 } });
  w.hoek = diep ? Math.PI - bed.a : naar(w, R.vuur);
}

// ---- wakker worden ----
const haast = (R, w) => R.fase !== 'plannen' && !(w.later > 0); // wie pas later vertrekt, wordt rustig wakker
const zet = (w, st, s) => { w.ocht.st = st; w.ocht.s = s; };
/* geeft true zolang de ochtend over deze mens beslist */
export function ochtend(R, w, dt) {
  const O = w.ocht; if (!O) return false; const r = samen(R).r; w.stil = true; w.doet = null; w.draagt = false; w.last = null; O.s -= dt; O.t = (O.t || 0) + dt;
  if (haast(R, w)) { w.laat = (w.laat || 0) + dt; if (!O.vlug) { O.vlug = true; O.s = Math.min(O.s, r() * (O.st === 'slaapt' || O.st === 'binnen' ? 3 : 1)); if (O.st === 'wekt') { const k = O.wek; if (k?.ocht) k.ocht.gewekt = false; if (k?.kijk === w) { k.kijk = null; k.praat = 0; } return klaar(w); } } }
  if (O.st === 'binnen') { if (O.s > 0) return true; w.binnen = false; w.door = 5; w.bezig = null; zet(w, 'buiten', 9); return true; }
  if (O.st === 'buiten') { w.stil = loop(R.net, w, O.uit.x, O.uit.z, dt, false, .3); if (!w.stil && O.s > 0) return true; w.door = 0; w.stil = true; if (O.vlug) return klaar(w); w.hoek = naar(w, R.vuur); w.bezig = 'rekken'; zet(w, 'staat', REK); return true; }
  if (O.st === 'staat') { if (O.s > 0) return true; return klaar(w); }
  if (O.st === 'slaapt') { if (O.s > 0 || O.gewekt && !O.op) return true; w.bezig = null; if (LIGT.has(w.houding)) { w.houding = r() < .5 ? HOU.kleermaker : HOU.hielen; zet(w, 'overeind', O.vlug ? 1.8 : KOMOP); } else zet(w, 'overeind', .4); return true; }
  if (O.st === 'overeind') { const v = w.bed?.voor; if (v) { /* het doek loopt schuin naar beneden: al rechtkomend schuift hij wat naar de hoge kant */ const d = ver(w, v), st = Math.min(Math.max(0, d - .62), dt * .14); if (st > 0) { w.x += (v.x - w.x) / d * st; w.z += (v.z - w.z) / d * st; } } if (O.s > 0) return true; if (w.bed?.voor) { zet(w, 'zit', O.vlug ? .2 : 2 + r() * (w.kind ? 4 : 8)); return true; } if (O.vlug) return klaar(w); w.bezig = 'rekken'; zet(w, 'rekt', REK); return true; }
  if (O.st === 'rekt') { if (O.s > 0) return true; w.bezig = null; zet(w, 'zit', 2 + r() * (w.kind ? 5 : 11)); return true; }
  if (O.st === 'zit') { if (O.s > 0) return true; if (w.bed?.voor) { w.deken = 0; O.voor = w.bed.voor; w.bed = null; w.hoek = naar(w, O.voor); zet(w, 'schuift', 9); return true; } return klaar(w, w.kind ? r() * 4 : 0); }
  if (O.st === 'schuift') { const v = O.voor; if (v) { const d = ver(w, v), st = Math.min(d, dt * (O.vlug ? .9 : .42)); if (d > .03 && O.s > 0) { w.x += (v.x - w.x) / d * st; w.z += (v.z - w.z) / d * st; return true; } O.voor = null; } if (staOp(w, dt)) return true; if (O.vlug) return klaar(w); zet(w, 'buiten', 7); return true; }
  if (O.st === 'wekt') return wekt(R, w, dt);
  return klaar(w);
}
const klaar = (w, t = 0) => { if (w.zit) w.talm = t; w.ocht = null; w.bezig = null; w.kijk = null; w.praat = 0; w.deken = 0; return false; }; // samen.js laat hem nu opstaan: staOp

/* een kind dat al op is terwijl de rest van zijn groepje nog slaapt, gaat bij het vuur zitten wachten */
export function wachtBijVuur(R, k, i, dt) {
  if (k.zit) { k.stil = true; k.hoek = naar(k, R.vuur); return; } if (staOp(k, dt)) return; const V = R.vuur, los = q => !inIets(R, q) && [...R.wie, ...R.kinderen].every(o => o === k || o.uit || o.binnen || ver(o, q) > .8);
  if (!k.wachtplek || !k.stil && ver(k, k.wachtplek) < 1.2 && !los(k.wachtplek)) { const a0 = Math.atan2(k.z - V.z, k.x - V.x); k.wachtplek = null; for (let n = 0; n < 24 && !k.wachtplek; n++) { const a = a0 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .27, q = { x: V.x + Math.cos(a) * 1.9, z: V.z + Math.sin(a) * 1.9 }; if (los(q)) k.wachtplek = q; } k.wachtplek ||= { x: k.x, z: k.z }; }
  k.stil = loop(R.net, k, k.wachtplek.x, k.wachtplek.z, dt, false, .55); if (!k.stil) return; k.hoek = naar(k, V); k.zit = true; k.houding = [HOU.kleermaker, HOU.hielen, 1][i % 3]; k.wachtplek = null;
}

// ---- een ouder wekt zijn kind ----
/* wie al op is en niets te doen heeft, gaat het jongste slapende kind van zijn gezin wekken. Is er niemand, dan wordt het kind vanzelf wakker */
export function kinderenWekken(R, dt) {
  if (R.fase !== 'plannen' || !R.kinderen.some(k => k.ocht?.st === 'slaapt')) return;
  R.kinderen.forEach((k, i) => { const O = k.ocht; if (O?.st !== 'slaapt' || k.uit || O.gewekt) return; if (O.s > 6) return; O.s = Math.max(O.s, .5); if ((O.wacht += dt) > 26) { O.s = 0; O.op = O.gewekt = true; return; }
    const w = R.wie.filter(w => w.gezin === KINDVAN[i] && !w.uit && !w.ocht && !w.last && !w.taak && !(w.aan > 0) && !['ziek', 'geit'].includes(w.rol) && w.bezig !== 'dutten' && ver(w, k) < 24).sort((a, b) => ver(a, k) - ver(b, k))[0]; if (!w) return;
    O.gewekt = w; O.wacht = 0; w.ocht = { st: 'wekt', s: 16, wek: k, u: 0 }; });
}
function wekt(R, w, dt) {
  const O = w.ocht, k = O.wek; if (!k || k.ocht?.st !== 'slaapt' || O.s < 0 && !O.u) { if (k?.ocht && !k.ocht.op) { k.ocht.op = true; k.ocht.s = 0; } if (!O.na && k?.kijk === w) k.kijk = null; if (!(O.na > 0)) return klaar(w); }
  if (O.na > 0) { O.na -= dt; w.bezig = null; w.kijk = k; k.kijk = w; w.praat = O.na < 2.6 && O.na > 1.2 ? 1 : 0; k.praat = O.na < .9 && O.na > .2 ? 1 : 0; if (O.na <= 0) { k.kijk = null; k.praat = 0; return klaar(w); } return true; }
  if (!O.u) { if (staOp(w, dt)) return true; /* naast het kind, ter hoogte van de schouder, aan de kant waar hij vandaan komt */ const c = Math.cos(k.bed?.a ?? 0), s = Math.sin(k.bed?.a ?? 0); /* onder een slaapzeil hurkt hij aan de open kant en schudt hij aan het been */ const V = k.bed?.voor; if (V && !O.p) { O.p = { x: V.x - c * .22, z: V.z - s * .22 }; O.voor = { x: V.x - c * 1.5, z: V.z - s * 1.5 }; } O.p ??= [1, -1].map(q => ({ x: k.x - s * q * .74 + c * .3, z: k.z + c * q * .74 + s * .3 })).sort((p, q) => ver(p, w) - ver(q, w))[0];
    const g = V ? k : { x: k.x + c * .34, z: k.z + s * .34 }; if (O.voor) { if (ver(w, O.voor) < .5 || ver(w, O.p) < .9) O.voor = null; else { w.stil = false; loop(R.net, w, O.voor.x, O.voor.z, dt); return true; } } w.kijk = ver(w, k) < 5 ? k : null; w.stil = loop(R.net, w, O.p.x, O.p.z, dt, false, .38); if (!w.stil) return true; w.hoek = naar(w, g); O.u = .01; w.zit = true; w.houding = HOU.hurken; return true; }
  O.u += dt; w.stil = true; w.zit = true; w.houding = HOU.hurken; w.kijk = k; const mid = O.u > 1.1; w.bezig = mid ? 'wekken' : null; if (mid && !O.zei) { O.zei = true; klink(R, 'praat', w, 1.4); }
  if (O.u > 1.1 + WEK * .7 && !k.ocht.op) { k.ocht.op = true; k.ocht.s = 0; O.na = 5.4; const j = KINDVAN.map((g, n) => g === w.gezin && R.kinderen[n] !== k ? R.kinderen[n] : null).find(q => q?.ocht?.st === 'slaapt' && !q.ocht.gewekt && ver(q, k) < 3.5); if (j) { j.ocht.s = 2 + samen(R).r() * 3; j.ocht.gewekt = j.ocht.op = true; } /* een broer of zus die ernaast ligt, wordt mee wakker */ }
  return true;
}
