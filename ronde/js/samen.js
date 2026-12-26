// Samen zijn: wat mensen doen als ze niets moeten doen, en hoe ze met elkaar omgaan. Zuivere regels, zonder beeld.
// WIE    Een volwassene zonder werk zoekt gezelschap. Eerst bij zijn gezin, dan waar al iemand alleen zit. Nooit meer dan één volwassene tegelijk onderweg voor zijn plezier.
// WAAR   In kringetjes van twee tot vier, op vlakke grond, niet op een pad naar een bouwwerk. In de warme maanden onder de oude boom, anders bij het vuur. Bij regen kruipt iedereen rond het vuur.
// WAT    Handwerk van 25 tot 60 seconden: kleren herstellen, hout snijden, een mand vlechten, de hond aaien, handen warmen, even dutten. Daartussen gewoon zitten.
// GESPREK Eén spreekt iemand aan, wacht even en krijgt antwoord, één tot drie keer heen en weer. Daarna is het stil, of er wordt gelachen. De anderen draaien hun hoofd mee, de een vlugger dan de ander. Wie handwerk heeft, kijkt na een ogenblik weer naar zijn handen.
// HOE LANG Minstens drie kwartier in het spel, dat is 45 tot 110 seconden. Roept het werk, dan staat iemand eerst op en vertrekt daarna.
// KINDEREN Altijd met twee of drie: tikkertje, stok gooien met de hond, de geiten bezoeken, tekenen in het zand, bikkelen, op de buik liggen, iets bestuderen, uitkijken (vormen). 's Avonds zitten ze bij hun gezin (avond.js). Tijdens de raad spelen ze stil aan de rand; één komt soms luisteren.
// REGEN  Kinderen rennen naar de dichtste boom of het schaduwzeil en blijven daar bij elkaar zitten kijken tot het over is.
// ALLEEN Wie even alleen zit, heeft werk op schoot of de hond bij zich, en krijgt als eerste gezelschap.
// HOUDING Iedereen wisselt van houding: kleermaker, knieën, hielen, een knie op, gehurkt, achterover, op een zij.
// WERK   Wie elkaar kruist, groet. Wie naast elkaar werkt, zegt nu en dan iets en kijkt elkaar even aan.
// Uitkomst, om te tekenen: zit, houding (nummer), bezig, kijk { x, z }, praat, groet, lig (hond), en R.samen.stok (de stok die door de lucht vliegt).
import { inIets } from './ruimte.js';
import { hoogte, klem, inBeek, landing, PLANTEN, STRAND, toeval } from './land.js';
import { loop } from './wegen.js';
import { erin, isLijn, langs, wereld, lokaal } from './kamp.js';
import { gebruik } from './gebruik.js';
import { winterVuren } from './vuren.js';
import { avonds, avondkring, avondpraat, hondAvond } from './avond.js';
import { gezinnen, wandel, klink, werkplek } from './gezin.js';
import { kiesWerkje, plaatsBij, mist, zetStuk, velden, kampje, SPOREN } from './kinderspoor.js';

const ver = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), naar = (w, q) => Math.atan2(q.x - w.x, q.z - w.z), TAU = Math.PI * 2;
export const LOOP = .42; // wandelpas: 1,4 m/s
const GEZIN = 3, PLAATS = [0, 1.75, 3.45, 5.0], STRAAL = .98, VUUR = 2.25, OUD = new Set([2, 3, 6]);
export const samen = R => R.samen ||= { r: toeval(R.zaad * 97 + 5), kringen: [], v: 0, druk: 0, spel: [null, null], stok: null, paar: new Map() };
export const warm = R => (R.sz === 1 || R.sz === 2) && R.fase !== 'avond';
// houdingen (nummers zoals in kern/js/kamp/rust.js). OPWERK: hierin kan je iets op schoot doen. LIGT: hieruit kom je eerst overeind voor je opstaat
export const HOU = { kleermaker: 0, knieen: 1, hielen: 2, eenknie: 3, achterover: 4, zijlig: 5, hurken: 6, ruglig: 7, benenopzij: 8, slapen: 9, buik: 11 }, OPWERK = new Set([0, 1, 2, 3, 8]), LIGT = new Set([4, 5, 7, 9, 11]);
export const kleine = (r, l, nu) => { const m = l.filter(h => h !== nu); return m.length ? m[Math.floor(r() * m.length)] : l[0]; };
const VRIEND = [3, 7, 6, 0, 9, 11, 2, 1, 10, 4, 8, 5]; // buiten het gezin heeft elk iemand bij wie hij graag zit
const echt = (R, dt) => dt / Math.max(.4, R.tempo || 1); // gesprekken lopen altijd op ware snelheid, ook als het spel sneller gaat
const kies = (R, l) => l[Math.floor(samen(R).r() * l.length)];

// ---- plekken ----
export function vrijePlek(R, x, z, r) { // vlak, droog, en niets in de weg
  const h = hoogte(x, z); if (h < (R.boom ? .7 : .5) || inBeek(x, z) || !R.gezien(x, z) || R.vol?.(x, z, r)) return false; // R.vol: het echte landschap weet waar struiken en keien staan
  for (let a = 0; a < 6; a++) if (Math.abs(hoogte(x + Math.cos(a) * r, z + Math.sin(a) * r) - h) > r * .2) return false;
  if (R.boom && (ver(R.vuur, { x, z }) < VUUR + r + .9 || ver(R.kamp, { x, z }) < r + 2.4) || R.extra.some(b => ver(b, { x, z }) < r + (b.stapel ? 2 : 1.2))) return false;
  for (const p of R.plannen) { if (p.vernield) continue; if (p.werf && p.klaar == null && Math.hypot(p.werf[0] - x, p.werf[1] - z) < r + 1.2) return false; if (isLijn(p) ? langs(p.vorm.punten, 1).some(q => Math.hypot(q[0] - x, q[1] - z) < r + .7) : p.soort !== 'schaduw' && p.soort !== 'kring' && p.vorm.x != null && erin(p, x, z, r + .7)) return false; }
  return !PLANTEN.some(p => Math.abs(p.x - x) < r + .8 && Math.abs(p.z - z) < r + .8 && ver(p, { x, z }) < r + .8);
}
const hart = R => !R.boom ? { ...landing(-1, -1) } : warm(R) ? R.kamp : R.vuur;
function zoekPlek(R, r, d0, d1, weg = [], C = hart(R)) { const a0 = samen(R).r() * TAU, spoor = velden(R); for (let d = d0; d < d1; d += .8) for (let i = 0; i < 14; i++) { const a = a0 + i * TAU / 14, x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d; if (weg.some(q => ver(q, { x, z }) < q.r + r + 1.3) || spoor.some(q => ver(q, { x, z }) < q.r + r + .3)) continue; if (vrijePlek(R, x, z, r)) return { x, z }; } return null; }
const veld = R => R.samen.spel.map(s => s?.veld).filter(Boolean);
function nieuweKring(R) { const S = samen(R), p = zoekPlek(R, STRAAL + .35, R.boom ? 3.2 : .5, R.boom ? 22 : 9, [...S.kringen, ...veld(R)]) || !R.boom && zoekPlek(R, STRAAL, .5, 22, S.kringen); if (!p) return null; const k = { ...p, r: STRAAL, hoek: samen(R).r() * TAU, wie: [null, null, null, null], spreker: null, s: 1 + samen(R).r() * 2 }; S.kringen.push(k); S.v++; return k; }
export function vuurkring(R) { const S = samen(R); let k = S.kringen.find(q => q.vuur); if (!k) { k = { x: R.vuur.x, z: R.vuur.z, r: VUUR, vuur: true, hoek: .4, wie: new Array(9).fill(null), spreker: null, s: 2 }; S.kringen.push(k); } return k; }
/* Bij regen schuilt wie niets te doen heeft onder de oude boom, met de rug naar de stam. De kant naar het vuur is voor de kinderen (kiesSchuil). In de winter sneeuwt het: dan is de warmte van het vuur belangrijker */
export function schuilkring(R) { const S = samen(R); let k = S.kringen.find(q => q.schuil); if (!k) { k = { x: R.kamp.x, z: R.kamp.z, r: 1.5, schuil: true, hoek: Math.atan2(R.vuur.z - R.kamp.z, R.vuur.x - R.kamp.x) + 2.35, wie: new Array(6).fill(null), spreker: null, s: 2 }; S.kringen.push(k); } return k; }
const natplek = R => R.sz === 4 ? vuurkring(R) : schuilkring(R), kijkt = (w, k) => naar(w, k) + (k.schuil ? Math.PI : 0);
const bezet = k => k.wie.filter(Boolean).length;
export const zitplek = (k, i) => { const a = k.hoek + (k.vuur ? i / k.wie.length * TAU : k.schuil ? i * .56 : PLAATS[i]); return { x: k.x + Math.cos(a) * k.r, z: k.z + Math.sin(a) * k.r, a }; };
function kiesPlek(R, k, w) { // naast iemand die er al zit, liefst van het eigen gezin; anders de dichtste
  let b = null; k.wie.forEach((q, i) => { if (q || inIets(R, zitplek(k, i))) return; const n = k.wie.length, l = k.wie[(i + n - 1) % n], r = k.wie[(i + 1) % n], v = ver(zitplek(k, i), w) - (l || r ? 6 : 0) - (l?.gezin === w.gezin || r?.gezin === w.gezin ? 2 : 0); if (!b || v < b.v) b = { i, v }; }); return b?.i ?? -1;
}
function kiesKring(R, w) {
  const S = samen(R), vuur = R.boom && !warm(R), l = S.kringen.filter(k => !k.schuil && (!k.vuur || vuur) && bezet(k) < k.wie.length && k !== w.vorige), n = k => (k.wie.some(q => q?.gezin === w.gezin) ? 3 : 0) + (k.wie.includes(R.wie[VRIEND[R.wie.indexOf(w)]]) ? 2 : 0) + (bezet(k) === 1 ? 5 : bezet(k) ? 2 : k.vuur ? 1 : -3) - ver(k, w) * .04;
  if (vuur && !S.kringen.some(k => k.vuur)) l.push(vuurkring(R)); const k = l.sort((a, b) => n(b) - n(a))[0]; if (k && (bezet(k) || k.vuur)) return k; return nieuweKring(R) || k || (R.boom ? vuurkring(R) : null);
}
/* niet dwars door een kring of het vuur: langs de buitenkant */
export function omheen(w, c, r, q) { const dx = q.x - w.x, dz = q.z - w.z, l = Math.hypot(dx, dz); if (l < .3) return q; const t = klem(((c.x - w.x) * dx + (c.z - w.z) * dz) / l / l, 0, 1), px = w.x + dx * t - c.x, pz = w.z + dz * t - c.z, d = Math.hypot(px, pz); if (d > r - .05 || ver(w, c) > r + 6 || t <= .001) return q; const a = Math.atan2(w.z - c.z, w.x - c.x), b = Math.atan2(q.z - c.z, q.x - c.x), v = Math.atan2(Math.sin(b - a), Math.cos(b - a)), n = a + Math.sign(v || 1) * Math.min(Math.abs(v), .8), R1 = r + .15; return { x: c.x + Math.cos(n) * R1, z: c.z + Math.sin(n) * R1 }; }

// ---- opstaan: wie zit en weer aan het werk moet, komt eerst recht ----
export function ontspan(w) { const k = w.kring; if (k) { const i = k.wie.indexOf(w); if (i >= 0) k.wie[i] = null; if (k.spreker === w) k.spreker = null; } w.kring = null; w.schuilt = false; w.loopt = null; w.bz = null; w.bezig = null; if (w.hond) { w.hond.baas = null; w.hond = null; } w.praat = 0; w.kijk = null; w.rust = null; w.lachT = w.lacht = w.zij = 0; }
/* zittend opschuiven, in en uit een laag kamp; w.hol = de ingang van het kamp waar hij in zit: wie opstaat, schuift eerst tot daar */
const schuif = (w, q, dt) => { const d = ver(w, q), s = .45 * dt; if (d <= s) { w.x = q.x; w.z = q.z; return true; } w.x += (q.x - w.x) / d * s; w.z += (q.z - w.z) / d * s; return false; };
export function staOp(w, dt) { if (w.hol) { if (w.zit && ver(w, w.hol) < 4 && !schuif(w, w.hol, dt)) { w.stil = true; w.doet = null; return true; } w.hol = null; } if (w.zit && w.talm > 0) { w.talm -= dt; w.laat = (w.laat || 0) + dt; w.stil = true; w.doet = null; return true; } /* een nieuwe fase: iedereen staat op zijn eigen moment op (ochtend.js) */ if (w.zit && LIGT.has(w.houding)) { ontspan(w); w.recht = 1.6; w.houding = w.houding === HOU.buik ? HOU.knieen : 0; } if (w.recht > 0) { w.recht -= dt; w.stil = true; w.doet = null; return true; } if (w.zit) { ontspan(w); w.zit = false; w.op = w.kind ? 1.3 : 2; /* zolang duurt opstaan echt (kern/js/kamp/overgang.js) */ } if (!(w.op > 0)) { if (w.laat > 0) { w.schuld = w.laat; w.laat = 0; w.stil = false; } return false; } w.bed = null; w.deken = 0; w.op -= dt; w.stil = true; w.doet = null; return true; }

// ---- volwassenen ----
export function rust(R, w, dt, nat) {
  const S = samen(R); w.doet = null; w.draagt = false; if (R.versT > R.klok && !w.zit && !w.kring) rustNeer(R, w); if (w.avond) w.avond = false; if (w.op > 0 || w.zit && !w.kring) { staOp(w, dt); return; }
  if (wandel(R, w, dt, nat)) return;
  const slecht = k => k.vuur ? ver(k, R.vuur) > .1 || warm(R) && !nat && !(R.fase === 'plannen' && w.zit) /* 's ochtends blijft wie bij het vuur zit daar nog wat zitten */ || inIets(R, zitplek(k, w.plek)) : k.schuil ? !nat : k.over || k.wie.some((_, i) => inIets(R, zitplek(k, i))); const heen = nat && !w.kring?.schuil && !(w.kring?.vuur && R.sz === 4) && !(w.last || w.taak) ? natplek(R) : null, natVrij = heen && kiesPlek(R, heen, w) >= 0; if (w.kring && !w.zit && natVrij) ontspan(w); if (w.kring?.schuil && w.zit) { if (nat) { w.schuilt = true; w.naBui = true; } else if (w.naBui) { w.naBui = false; w.talm = samen(R).r() * 9; } } /* na de bui staat ieder op zijn eigen moment op */ if (w.kring && (slecht(w.kring) || natVrij) && w.zit) { staOp(w, dt); return; }
  if (!w.kring) { if (S.druk > 0 && w.vorige) { w.stil = true; return; } const k = natVrij ? heen : kiesKring(R, w), i = k ? kiesPlek(R, k, w) : -1; if (i < 0) { w.stil = true; return; } k.wie[i] = w; w.kring = k; w.plek = i; w.zit = false; w.duurt = 45 + samen(R).r() * 65; w.buiten = false; w.lui = !k.vuur && !k.schuil && samen(R).r() < .3; w.houding = undefined; w.hs = 12 + samen(R).r() * 30; }
  const k = w.kring, q = zitplek(k, w.plek); if (w.lui) { q.x += Math.cos(q.a) * .55; q.z += Math.sin(q.a) * .55; } if (!w.zit) {
    const b = { x: k.x + Math.cos(q.a) * (k.r + .75), z: k.z + Math.sin(q.a) * (k.r + .75) }; if (!w.buiten && ver(w, k) > k.r + .4) { const p = omheen(w, k, k.r + .7, b); w.stil = false; const er = loop(R.net, w, p.x, p.z, dt, false, w.haast || (nat ? .9 : LOOP)); if (er && p === b) w.buiten = true; return; }
    w.stil = loop(R.net, w, q.x, q.z, dt, false, .25); if (!w.stil) return; w.x = q.x; w.z = q.z; w.hoek = kijkt(w, k); w.draai = (w.draai || 0) + dt; if (w.draai < .7) return; w.draai = 0; w.zit = true; w.vorige = null; w.bz = { soort: null, s: 1.5 + samen(R).r() * 3 }; if (w.lui) { w.houding = 4; w.bz.s += 15 + samen(R).r() * 20; } }
  w.stil = true; w.hoek = wend(w, kijkt(w, k), echt(R, dt)); bezigheid(R, w, dt); if ((w.hs -= echt(R, dt)) < 0) { w.hs = 30 + samen(R).r() * 45; w.houding = kleine(samen(R).r, w.lui && !w.bz.soort && R.sz !== 4 ? [4, 0, 4, 5] : w.bz.soort && w.bz.soort !== 'warmen' ? [0, 1, 2, 3, 8] : [0, 1, 2, 3, 8, 6], w.houding); if (R.sz === 4 && w.houding === HOU.benenopzij) w.houding = HOU.hielen; /* benen opzij in de sneeuw leest als liggen */ } if ((w.duurt -= dt) > 0 || k.schuil) return;
  if (bezet(k) < 2 || samen(R).r() < .3 && S.druk <= 0) { const oud = k; w.vorige = oud; S.druk = 7; staOp(w, dt); } else w.duurt = 25 + samen(R).r() * 40; // meestal blijft iemand gewoon zitten
}
/* meteen op zijn plaats in een kring, zonder erheen te lopen: enkel als niemand het ziet (gloren.js) */
export function rustNeer(R, w) {
  const r = samen(R).r, k = kiesKring(R, w), i = k ? kiesPlek(R, k, w) : -1; if (i < 0) return; const q = zitplek(k, i); k.wie[i] = w; Object.assign(w, { x: q.x, z: q.z, kring: k, plek: i, zit: true, stil: true, buiten: false, lui: false, vorige: null, doet: null, duurt: 20 + r() * 80, hs: 8 + r() * 40, houding: kleine(r, [0, 1, 2, 3, 8]), bz: { soort: null, s: r() * 9 } }); w.hoek = naar(w, k);
}
export function speelNeer(R) {
  const S = samen(R), raad = R.fase === 'raad'; (R.speur ? [[0, 1, 2], [3, 4]] : []).forEach((nrs, n) => { const kids = nrs.map(i => R.kinderen[i]).filter(k => !k.uit); if (kids.length < 2) return; const p = speelveld(R, 1.3, kids); if (!p) return; const G = S.spel[n] = { soort: 'zand', raad, kids, s: 30 + S.r() * 30, u: S.r() * 9, tikker: 0, hond: null, veld: { x: p.x, z: p.z, r: 1.2 } }; if (raad) (S.raadveld ||= [])[n] = p; kids.forEach((k, i) => { const a = i / kids.length * TAU + 1; Object.assign(k, { x: p.x + Math.cos(a) * .62, z: p.z + Math.sin(a) * .62, stil: true, zit: false, bezig: 'tekenen' }); k.hoek = naar(k, G.veld); }); });
}
const LIJST = [['kleren', 3], ['snijden', 3], ['vlechten', 2], ['aaien', 3], ['warmen', 2], ['dutten', 1]];
/* 's Avonds hebben hoogstens HANDEN mensen tegelijk iets om handen: eten, opscheppen, geven, vuur of een werkje. De rest zit, kijkt en luistert */
export const HANDEN = 2;
export const avondDruk = R => { let n = 0; for (const w of [...R.wie, ...R.kinderen]) if (!w.uit && w.av && (w.av.eet > 0 || w.av.vuur > 0 || w.av.breng && w.av.breng.st < 4 || w.bz?.soort && w.bz.soort !== 'warmen')) n++; return n; };
export function bezigheid(R, w, dt, k = w.kring) {
  const b = w.bz ||= { soort: null, s: 2 }; b.t = (b.t || 0) + dt; if ((b.s -= dt) > 0) { w.bezig = b.soort; if (b.soort === 'aaien' && !w.hond) { b.s = 0; } return; }
  if (w.hond) { w.hond.baas = null; w.hond = null; } if (b.soort === 'dutten' && R.fase === 'plannen') { w.bz = { soort: 'rekken', s: 3.5 }; w.bezig = 'rekken'; return; } /* wakker bij het vuur */ if (b.soort) { w.bz = { soort: null, s: 3 + samen(R).r() * 6, vorig: b.soort }; w.bezig = null; return; }
  const i = R.wie.indexOf(w), koud = R.sz > 2 || R.fase === 'avond', hond = R.honden.find(h => h.vrij && !h.baas && ver(h, w) < 30), l = LIJST.filter(([s]) => s !== b.vorig && k.wie.filter(q => q && q !== w && q.bezig === s).length < (s === 'warmen' ? 3 : 1) && (s !== 'aaien' || hond) && (s !== 'warmen' || k.vuur && koud) && (s !== 'dutten' || OUD.has(i) && R.sz === 2) && (R.fase !== 'avond' || s !== 'dutten')), som = l.reduce((q, [, n]) => q + n, bezet(k) < 2 ? 0 : 2); // wie alleen zit, heeft altijd iets omhanden
  let r = samen(R).r() * som; const s = l.find(([, n]) => (r -= n) < 0)?.[0] || null; if (s && R.fase === 'avond' && avondDruk(R) >= HANDEN) { w.bz = { soort: null, s: 5 + samen(R).r() * 12 }; w.bezig = null; return; } w.bz = { soort: s, s: s ? 25 + samen(R).r() * 35 : 6 + samen(R).r() * 8 }; if (s === 'aaien') { w.hond = hond; hond.baas = w; } if (s && LIGT.has(w.houding)) w.houding = 0; w.bezig = s;
}
/* ligt hier iemand onder een deken? Daar gaat een hond niet bovenop liggen */
export const opBed = (R, x, z) => [...R.wie, ...R.kinderen].some(w => w.deken && !w.uit && Math.hypot(w.x - x, w.z - z) < 1.5);
/* de plek van de hond: naast zijn baas, aan de rechterkant, met zijn rug onder de hand */
export const hondplek = w => { const c = Math.cos(w.hoek), s = Math.sin(w.hoek); return { x: w.x + s * .28 - c * .5, z: w.z + c * .28 + s * .5, hoek: w.hoek + .5 }; };

// ---- gesprekken ----
/* wie zit, draait zijn hele lijf een eind mee met wie hij aankijkt; basis = waar hij anders naartoe zit */
export function wend(w, basis, e, ruim = .75) { /* wie zit, draait eerst zijn ogen, hoofd en borst (kern/js/kamp/rust.js); de zit zelf verschuift pas als de ander echt opzij zit, en traag */ const v = w.kijk ? Math.atan2(Math.sin(naar(w, w.kijk) - basis), Math.cos(naar(w, w.kijk) - basis)) : 0, d = klem(Math.sign(v) * Math.max(0, Math.abs(v) - .7) * .75, -ruim, ruim); w.zij = (w.zij || 0) + (d - (w.zij || 0)) * Math.min(1, e * .8); return basis + w.zij; }
export function gesprek(R, k, dt) {
  const l = k.wie.filter(q => q?.zit), e = echt(R, dt); if (l.length < 2) { l.forEach(q => { q.praat = 0; q.kijk = null; }); k.spreker = null; k.s = 1; return; }
  const r = samen(R).r; if (k.spreker && !l.includes(k.spreker) || k.tegen && !l.includes(k.tegen)) { k.spreker = k.tegen = null; k.deel = 'stil'; k.s = Math.min(k.s, 1.5); } k.u = (k.u || 0) + e;
  if ((k.s -= e) < 0) { k.u = 0; // stil, spreekt, wacht (allebei blijven kijken), antwoord, wacht, stil
    if (k.deel === 'spreekt') { k.deel = 'wacht'; k.s = .45 + r() * .7; }
    else if (k.deel === 'wacht' && k.beurten > 0) { k.beurten--; [k.spreker, k.tegen] = [k.tegen, k.spreker]; k.deel = 'spreekt'; k.s = 1.6 + r() * 2.6; k.kijkt = l.map(() => r()); } // de ander antwoordt
    else if (k.deel === 'wacht') { if (r() < .35) for (const q of l) if (q.bezig !== 'dutten' && r() < .75) q.lachT = 1.4 + r() * 1.2; k.laatste = k.spreker; k.spreker = k.tegen = null; k.deel = 'stil'; k.s = 2 + r() * 5; }
    else { const m = l.filter(q => q.bezig !== 'dutten'), n = m.filter(q => q !== k.laatste); k.spreker = m.length > 1 ? kies(R, n) : null; k.tegen = k.spreker && buur(k, k.spreker, m, r()); k.deel = k.spreker ? 'spreekt' : 'stil'; k.beurten = 1 + Math.floor(r() * 3); k.s = 2.4 + r() * 3.4; k.kijkt = l.map(() => r()); } }
  const s = k.spreker, praat = k.deel === 'spreekt'; l.forEach((q, i) => { const hand = q.bezig && q.bezig !== 'warmen', v = k.kijkt?.[i] ?? .5; q.praat = praat && q === s ? 1.45 : 0; if (q.bezig === 'dutten') { q.kijk = null; return; }
    if (q === s) q.kijk = k.tegen; else if (q === k.tegen) q.kijk = s; else if (!s) q.kijk = !hand && v > .75 ? buur(k, q, l, v) : null; else if (k.u > .2 + v * .9 || !praat) q.kijk = hand && k.u > 1.6 + v * 2 ? null : s; });
}
const buur = (k, w, l, r) => { const m = l.filter(q => q !== w).sort((a, b) => ver(a, w) - ver(b, w)); return m[k.vuur ? 0 : Math.floor(r * m.length)] || null; };

// ---- omgang tijdens het werk en onderweg ----
export function omgang(R, dt) { onderling(R, dt); gezinnen(R, dt); }
function onderling(R, dt) {
  const S = samen(R), e = echt(R, dt), W = R.wie; S.druk -= dt; if (avonds(R)) avondpraat(R, dt); for (const k of S.kringen) gesprek(R, k, dt); S.kringen = S.kringen.filter(k => bezet(k) || (k.leeg = (k.leeg || 0) + dt) < 6 && !k.over); for (const k of S.kringen) if (bezet(k)) k.leeg = 0;
  if ((S.keur = (S.keur || 0) - dt) < 0) { S.keur = 1; const n = R.plannen.length; if (n !== S.plannen) { S.plannen = n; for (const k of S.kringen) if (!k.vuur && !k.schuil && !vrijePlek(R, k.x, k.z, k.r)) k.over = true; } for (const k of S.kringen) if (!k.vuur && ver(k, hart(R)) > 34) k.over = true; } // het kamp is verhuisd: iedereen gaat mee
  for (const w of [...W, ...R.kinderen]) { if (w.groet > 0) w.groet -= e; if (w.opT > 0 && (w.opT -= e) <= 0 && w.praatje && !w.last) w.groet = 1.2; if (w.lachT > 0) { w.lachT -= e; w.lacht = w.lachT > 0 && !w.uit && w.zit ? 1 : 0; } if (w.praatje) { const p = w.praatje; if (p.s > .6 && w.maat !== p.met && p.met.maat !== w && ver(w, p.met) > 3.6 && !(w.stil && p.met.stil)) p.s = .6; /* loopt de ander door, dan praat niemand tegen zijn rug */ if ((p.s -= e) < 0 || ver(w, p.met) > 7) { w.praatje = null; w.kijk = null; w.praat = 0; if (w.halt > .3) w.halt = .3; /* uitgepraat: verder met wat hij deed */ } else { w.kijk = p.met; w.praat = p.eerst === (p.s > p.half) && Math.abs(p.s - p.half) > .25 ? 1.45 : 0; /* tussen vraag en antwoord een halve seconde stilte */ if (p.pauze && w.stil && w.doet) { w.doet = null; w.hoek = naar(w, p.met); } } } }
  if (R.fase === 'storm' || avonds(R)) return; for (let i = 0; i < W.length; i++) { const a = W[i]; if (a.kring || a.praatje || a.op > 0) continue; for (let j = i + 1; j < W.length; j++) { const b = W[j]; if (b.kring || b.praatje || b.op > 0) continue; const d = ver(a, b); if (d > 4.4) continue; const nr = i * 20 + j, nu = S.paar.get(nr) || 0; if (R.klok < nu) continue;
      if (!a.stil && !b.stil) { const voor = Math.sin(a.hoek) * (b.x - a.x) + Math.cos(a.hoek) * (b.z - a.z), tegen = Math.cos(a.hoek - b.hoek); if (voor > .5 && tegen < -.2) { S.paar.set(nr, R.klok + 25); a.kijk = b; b.kijk = a; const s = 1.5; a.praatje = { met: b, s, half: 9, eerst: false }; b.praatje = { met: a, s, half: 9, eerst: false }; if (!a.last) a.groet = s; if (!b.last && samen(R).r() < .6) b.groet = s; break; } }
      else if (a.stil !== b.stil && (a.stil ? a : b).doet && d < 3.2) { /* wie voorbijkomt, groet wie aan het werk is: die komt recht, kijkt op en groet terug */ S.paar.set(nr, R.klok + 45); if (samen(R).r() < .4) continue; const w = a.stil ? a : b, l = a.stil ? b : a, s = 2.2; l.praatje = { met: w, s, half: 1.2, eerst: true }; w.praatje = { met: l, s, half: 1.2, eerst: false, pauze: true }; if (!l.last) l.groet = 1.1; w.opT = .7; break; }
      else if (a.stil && b.stil && (a.doet || b.doet)) { S.paar.set(nr, R.klok + 9 + samen(R).r() * 16); if (samen(R).r() < .25) continue; const s = 2.6 + samen(R).r() * 3, half = s * (.35 + samen(R).r() * .3), pauze = samen(R).r() < .75; a.praatje = { met: b, s, half, eerst: true, pauze }; b.praatje = { met: a, s, half, eerst: false, pauze }; break; } } }
}

// ---- kinderen ----
const SPELEN = ['tik', 'stok', 'geit', 'zand', 'bikkel', 'kijk'], STIL = ['zand', 'stok']; // tijdens de raad: niet rennen en roepen
/* tijdens de raad komt om beurten één kind meeluisteren, op de knieën achter de volwassenen; daarna loopt het terug naar de anderen */
function luisteren(R, kids, n, dt) { const S = samen(R), L = S.oor ||= { s: 10, k: null }; if (n === 0) { if ((L.s -= echt(R, dt)) < 0) { L.k = L.k == null ? R.kinderen[[2, 1, 0][(L.nr = (L.nr ?? -1) + 1) % 3]] : null; L.s = L.k ? 24 + S.r() * 14 : 14 + S.r() * 10; } } const k = L.k; if (!k || !kids.includes(k) || kids.length < 2) return kids; const V = R.vuur, a = 2.6, q = { x: V.x + Math.cos(a) * 5.3, z: V.z + Math.sin(a) * 5.3 }; k.bezig = null; k.praat = 0; k.stil = loop(R.net, k, q.x, q.z, dt, false, .6); if (k.stil) { k.hoek = naar(k, V); k.zit = true; k.houding = 1; k.kijk = R.wie.find(w => w.praat && w.avond) || null; } return kids.filter(o => o !== k); }
function speelveld(R, r, kids = []) { const weg = samen(R).kringen.map(k => ({ ...k, r: k.r + .8 })), a = R.fase === 'uitvoeren' && werkplek(R, kids), bij = a && zoekPlek(R, r, r + 1, r + 7, weg, a); if (bij) return bij; return zoekPlek(R, r, R.fase === 'raad' ? 9 : !R.boom ? 4 : R.sz === 4 ? 4.6 : 7, R.fase === 'raad' || !R.boom ? 26 : gebruik(R).veld, samen(R).kringen.map(k => ({ ...k, r: k.r + .8 }))) || zoekPlek(R, 1.4, 4, 26, samen(R).kringen); }
export const spelUit = (R, n) => { const S = samen(R), G = S.spel[n]; if (!G) return; if (G.geit) G.geit.bezoek = null; for (const k of G.kids) { k.bezig = null; k.kijk = null; k.praat = 0; if (!ZITSPEL.has(G.soort)) k.zit = false; } if (S.stok?.n === n) S.stok = null; if (S.bal?.n === n) S.bal = null; if (G.hond) { G.hond.spel = false; G.hond.zit = false; } S.spel[n] = null; };
export function speel(R, kids, hond, n, dt) { // één groepje; hond is de hond die met hen meeloopt, of null
  const S = samen(R), raad = R.fase === 'raad' || R.fase === 'einde'; if (R.fase === 'avond') { spelUit(R, n); if (hond) hond.spel = false; kids.forEach(k => avondkring(R, k, 12 + R.kinderen.indexOf(k), dt)); return; } // 's avonds zit elk kind bij zijn gezin
  const blijf = (ZITSPEL.has(S.spel[n]?.soort) || S.spel[n]?.in /* in hun kamp */) && S.spel[n].s > dt && !raad; let wacht = false; for (const k of kids) { if (k.avond) k.avond = false; if (!(blijf && k.zit) && !(raad && S.oor?.k === k) && staOp(k, dt)) wacht = true; } if (wacht) return;
  if (raad) kids = luisteren(R, kids, n, dt); let G = S.spel[n]; if (G && ((G.s -= dt) < 0 || G.raad !== raad || G.soort === 'stok' && !hond)) { spelUit(R, n); G = null; for (const k of kids) if (k.zit) k.talm = samen(R).r() * 4; }
  if (!G) { const id = !raad && kiesWerkje(R, kids, S.r, S.spel[1 - n]?.id); if (id) { const q = R.spoor[id]; (S.vorig ||= [])[n] = 'maak'; G = S.spel[n] = { soort: 'maak', id, raad, kids, s: 40 + S.r() * 25, u: 0, tikker: 0, hond: null, legT: 1.5, veld: { x: q.x, z: q.z, r: SPOREN[id].r } }; } }
  if (!G) { const w = R.plannen.find(p => p.soort === 'weide' && p.klaar != null && !p.vernield), koud = !raad && R.boom && R.sz === 4, l = (raad ? STIL : R.boom ? gebruik(R).spelen : SPELEN).filter(s => (raad || s === 'warm' || s !== S.vorig?.[n]) && (s !== 'warm' || !S.vorig || S.vorig[n] !== 'warm' || samen(R).r() < .5) && (s !== 'stok' || hond) && (s !== 'geit' || w && R.geitenThuis && !S.spel[1 - n]?.geit)), soort = koud && R.fase === 'plannen' ? 'warm' : kies(R, l) || 'zand'; (S.vorig ||= [])[n] = soort; G = S.spel[n] = { soort, raad, kids, s: 35 + samen(R).r() * 30, u: 0, tikker: 0, hond }; if (soort === 'warm') G.veld = warmplek(R, n, kids.length); else if (VORMEN[soort]) { G.s = 55 + samen(R).r() * 40; G.veld = VORMEN[soort].plek(R, kids); if (!G.veld) { const p = speelveld(R, 1.3, kids) || hart(R); G.soort = 'bikkel'; G.veld = { x: p.x, z: p.z, r: 1.2 }; } } else if (soort !== 'geit') { const p = raad && S.raadveld?.[n] || speelveld(R, soort === 'zand' ? 1.3 : 3.6, kids) || hart(R); if (raad) (S.raadveld ||= [])[n] = p; /* tijdens de raad blijft elk groepje op zijn plek */ G.veld = { x: p.x, z: p.z, r: soort === 'zand' ? 1.2 : 3.6 }; }
    if (soort === 'geit') { G.geit = kies(R, R.geiten); const v = w.vorm, [gx, gz] = lokaal(v, kids[0].x, kids[0].z), opz = Math.abs(gx) / v.b > Math.abs(gz) / v.d, sx = Math.sign(gx) || 1, sz = Math.sign(gz) || 1; G.hek = m => opz ? wereld(v, sx * (v.b / 2 + m[1]), klem(gz, 1.6 - v.d / 2, v.d / 2 - 1.6) + m[0]) : wereld(v, klem(gx, 1.6 - v.b / 2, v.b / 2 - 1.6) + m[0], sz * (v.d / 2 + m[1])); const [x, z] = G.hek([0, -.75]); G.geit.bezoek = { x, z }; } }
  G.u += dt; const C = G.veld; if (G.soort !== 'tik') for (const k of kids) k.ren = false;
  if (G.soort === 'tik') { const T = kids[G.tikker % kids.length]; G.wacht = (G.wacht ?? 1.2) - dt; kids.forEach((k, i) => { k.bezig = null; let q, f; if (k === T) { const l = kids.filter(o => o !== k).sort((a, b) => ver(a, k) - ver(b, k))[0]; k.kijk = l; if (G.wacht > 0) { k.stil = true; k.hoek = naar(k, l); return; } q = l; f = .98; if (ver(k, l) < .75) { G.tikker = kids.indexOf(l); G.wacht = 1.3; l.praatje = null; k.groet = 0; l.praat = 1; klink(R, 'lach', k, 1.2); return; } } else { const d = ver(k, T); k.kijk = d < 4 ? T : null; k.praat = d < 2 ? 1 : 0; if (d > 4.2 && ver(k, C) < C.r) { k.stil = true; k.hoek = naar(k, T); return; } const a = Math.atan2(k.z - T.z, k.x - T.x) + (i % 2 ? .75 : -.75), m = ver(k, C) > C.r ? .75 : .1; q = { x: (k.x + Math.cos(a) * 3) * (1 - m) + C.x * m + (m > .5 ? Math.cos(a) * 1.6 : 0), z: (k.z + Math.sin(a) * 3) * (1 - m) + C.z * m + (m > .5 ? Math.sin(a) * 1.6 : 0) }; f = d < 2.5 ? .9 : .6; } k.stil = loop(R.net, k, q.x, q.z, dt, false, f); }); if (hond) { hond.spel = true; hond.lig = hond.zit = false; hond.stil = loop(R.net, hond, T.x + 1.6, T.z + 1.2, dt, false, 1); } return; }
  if (G.soort === 'stok') { hond.spel = true; const W = kids[(G.beurt | 0) % kids.length], fase = G.f || 'klaar'; kids.forEach((k, i) => { const a = i * .8 - .5, q = { x: C.x + Math.cos(a + Math.PI) * (3.4 + (k === W ? 0 : .5)), z: C.z + Math.sin(a + Math.PI) * 3.4 }; k.bezig = null; k.stil = loop(R.net, k, q.x, q.z, dt, false, .6); if (k.stil) { k.hoek = naar(k, fase === 'terug' || fase === 'loop' ? hond : { x: C.x + 6, z: C.z }); k.kijk = hond; k.praat = fase === 'loop' ? 1 : 0; } });
    G.f = fase; G.fu = (G.fu || 0) + dt; const nx = f => { G.f = f; G.fu = 0; }; if (fase === 'klaar') { hond.zit = hond.stil = loop(R.net, hond, W.x + 1.1, W.z + .5, dt, false, 1); if (hond.stil) hond.hoek = naar(hond, W); if (W.stil && hond.stil && G.fu > 1.4) { const a = samen(R).r() * 1.4 - .7; G.doel = { x: C.x + Math.cos(a) * (2.5 + samen(R).r() * 2), z: C.z + Math.sin(a) * 4 }; nx('gooi'); } }
    else if (fase === 'gooi') { W.hoek = naar(W, G.doel); W.bezig = 'gooien'; W.gooi = G.fu; hond.zit = G.fu < .6; if (G.fu > .55) { const u = klem((G.fu - .55) / 1.05), y0 = hoogte(W.x, W.z) + 1.3, y1 = hoogte(G.doel.x, G.doel.z) + .05; S.stok = { n, x: W.x + (G.doel.x - W.x) * u, z: W.z + (G.doel.z - W.z) * u, y: y0 + (y1 - y0) * u + 4 * u * (1 - u) * 1.3, draai: u * 14 }; } if (G.fu > .75) hond.stil = loop(R.net, hond, G.doel.x, G.doel.z, dt, false, 1.3); if (G.fu > 1.6) nx('loop'); }
    else if (fase === 'loop') { hond.zit = false; hond.stil = loop(R.net, hond, G.doel.x, G.doel.z, dt, false, 1.35); if (hond.stil || ver(hond, G.doel) < .35) nx('pak'); if (G.fu > 9) nx('klaar'); } else if (fase === 'pak') { hond.stil = hond.snuffel = true; if (G.fu > .8) { hond.snuffel = false; S.stok = { n, bek: hond }; nx('terug'); } }
    else if (fase === 'terug') { hond.stil = loop(R.net, hond, W.x + 1, W.z + .4, dt, false, 1.15); if (hond.stil || G.fu > 9) { S.stok = null; G.beurt = ((G.beurt | 0) + 1) % kids.length; nx('klaar'); } } return; }
  if (hond) hond.spel = false;
  if (G.soort === 'maak') return maken(R, G, kids, n, dt);
  if (VORMEN[G.soort]) return vormen(R, G, kids, dt);
  if (G.soort === 'warm') return warmen(R, G, kids, dt); if (G.soort === 'bal') return sneeuwbal(R, G, kids, n, dt);
  if (G.soort === 'geit') { kids.forEach((k, i) => { const [x, z] = G.hek([(i - (kids.length - 1) / 2) * .8, .55]); k.stil = loop(R.net, k, x, z, dt, false, .75); if (k.stil) { const g = ver(k, G.geit) < 2.6 ? G.geit : null, [hx, hz] = G.hek([(i - (kids.length - 1) / 2) * .8, -1]); k.hoek = naar(k, g || { x: hx, z: hz }); k.kijk = g; k.bezig = g && i === (G.u / 9 | 0) % kids.length ? 'voeren' : null; k.praat = g && i !== (G.u / 9 | 0) % kids.length && G.u % 5 < 2 ? 1 : 0; } }); return; }
  if (G.soort === 'zand') { kids.forEach((k, i) => { const a = i / kids.length * TAU + 1, q = { x: C.x + Math.cos(a) * .62, z: C.z + Math.sin(a) * .62 }; const p = k.stil ? q : omheen(k, C, .9, q); k.stil = loop(R.net, k, p.x, p.z, dt, false, .8) && p === q; if (k.stil) { k.hoek = naar(k, C); k.bezig = 'tekenen'; const s = (G.u / 4.5 | 0) % (kids.length + 1); k.praat = s === i ? 1 : 0; k.kijk = s !== i && s < kids.length && G.u % 4.5 < 1.8 ? kids[s] : null; } }); return; }
}

/* aan hun eigen schip, steen of speelgoed (kinderspoor.js): wie aan de beurt is, legt een stuk; de anderen kijken toe. Is alles af, dan spelen ze ermee */
/* in hun kamp zitten: eerst tot voor de ingang, dan om beurten naar binnen; op het einde langs dezelfde weg weer naar buiten. Wie er niet meer bij kan, zit voor de ingang */
function inKamp(R, G, H, kids, dt) { const uit = G.s < 9, wie = Math.floor(G.u / 5) % (kids.length + 2);
  kids.forEach((k, i) => { const p = H.binnen[H.binnen.length - 1 - i] /* de eerste kruipt het diepst */, q = p || { x: H.ingang.x + Math.cos(H.ingang.hoek) * .9, z: H.ingang.z - Math.sin(H.ingang.hoek) * .9, hoek: H.ingang.hoek + 2.6 }; G.in ||= [];
    if (uit) { k.bezig = null; k.praat = 0; k.kijk = null; if (!staOp(k, dt)) G.in[i] = 0; return; }
    if (!G.in[i]) { k.bezig = null; k.praat = 0; k.kijk = null; if (staOp(k, dt)) return;
      if (i && !G.in[i - 1]) { k.stil = ver(k, G.veld) < 3 || loop(R.net, k, H.ingang.x + Math.sin(H.ingang.hoek) * .8 * i, H.ingang.z + Math.cos(H.ingang.hoek) * .8 * i, dt, false, .7); return; }
      const w = p ? omheen(k, G.veld, ver(H.ingang, G.veld) - .12, H.ingang) : q; k.stil = false; if (loop(R.net, k, w.x, w.z, dt, false, .8) && (!p || w === H.ingang)) { G.in[i] = p ? 1 : 2; G.neer = 1.6; } return; }
    k.stil = k.zit = true; k.houding ??= 1; k.hoek = p && G.in[i] === 1 ? H.ingang.hoek + Math.PI : q.hoek; k.bezig = null;
    if (G.in[i] === 1) { k.praat = 0; k.kijk = null; k.hol = H.ingang; if ((G.neer -= dt) > 0) return; if (schuif(k, p, dt)) G.in[i] = 2; return; } /* onder een laag dak ga je niet staan: hij zakt voor de ingang en schuift dan naar binnen */
    k.praat = wie === i ? 1 : 0; k.kijk = wie === i ? kids[(i + 1) % kids.length] : wie < kids.length ? kids[wie] : null; }); }
function maken(R, G, kids, n, dt) {
  if (!R.spoor?.[G.id]) { G.s = 0; return; } const e = echt(R, dt), schip = G.id === 'schip', open = mist(R, G.id).filter(i => i !== 20 || G.id !== 'steen'), wie = Math.floor(G.u / (open.length > 8 ? 2.5 : 6)) % kids.length, maker = SPOREN[G.id].wie == null ? kids[wie] : kids.find(k => R.kinderen.indexOf(k) === SPOREN[G.id].wie) || kids[0]; let er = false;
  const H = (!open.length || R.fase === 'plannen') && kampje(R, G.id); if (H) return inKamp(R, G, H, kids, dt);
  kids.forEach((k, i) => { const q = plaatsBij(R, G.id, i, kids.length), p = k.stil || schip ? q : omheen(k, G.veld, G.veld.r, q); k.stil = loop(R.net, k, p.x, p.z, dt, false, .7) && p === q; if (!k.stil) { k.bezig = null; k.kijk = null; k.praat = 0; return; }
    const legt = open.length && k === maker, spreekt = !legt && Math.floor(G.u / 4) % (kids.length + 1) === i; k.hoek = schip && !legt ? q.hoek : naar(k, G.veld); k.bezig = legt || !schip ? 'tekenen' : null; k.praat = spreekt ? 1 : 0; k.kijk = open.length && !legt ? maker : null; if (schip && !open.length && i === 1 && G.u % 11 < dt) k.groet = 1.4; if (k === maker) er = true; }); // de uitkijk op de voorsteven
  if (er && open.length && (G.legT -= e) < 0) { G.legT = (open.length > 8 ? .7 : 1.3) + samen(R).r() * .9; /* bij groot werk legt om beurten iedereen */ zetStuk(R, G.id, open[0]); G.s = Math.max(G.s, 6); }
}

// ---- rustige spelvormen: zittend, op de buik, gehurkt iets bestuderen, staand uitkijken (Thomas 26-12: "zittend, staand, achtervolgen, op buik liggend, bestuderen van dingen hurkend") ----
/* Eén kind doet iets, de anderen kijken; om de beurt. plek = waar, van = waar elk kind komt en hoe het er zit (zonder houding blijft het staan), beurt = seconden, doet = wat het kind aan de beurt doet.
   Bikkelen (steentjes opgooien en vangen) staat bij Bruegel, De kinderspelen (1560). Op de buik enkel op droge, warme grond */
const ZITSPEL = new Set(['warm', 'bikkel', 'buik', 'kijk', 'uitkijk']), droogGras = R => R.sz < 3 && !(R.natT > R.klok);
const rond = (C, i, n, d, a0 = 1) => { const a = a0 + i / n * TAU; return { x: C.x + Math.cos(a) * d, z: C.z + Math.sin(a) * d, naar: C }; };
const effen = (R, x, z, h) => hoogte(x, z) > .6 && Math.abs(hoogte(x, z) - h) < .3 && !inBeek(x, z) && !inIets(R, { x, z }) && !R.extra.some(b => ver(b, { x, z }) < 1) && !R.plannen.some(p => !p.vernield && (isLijn(p) ? langs(p.vorm.punten, 1).some(q => Math.hypot(q[0] - x, q[1] - z) < .7) : p.vorm.x != null && erin(p, x, z, .6)));
const boog = (C, i, n) => { const a = C.a + (i - (n - 1) / 2) * .95; return { x: C.x + Math.cos(a) * C.d, z: C.z + Math.sin(a) * C.d, naar: C }; };
/* iets om te bekijken: de voet van een boom (mieren, kevers, schors), de rand van het water, of anders iets op de grond */
function kijkplek(R, kids) {
  const H = hart(R), v = gebruik(R).veld, r = samen(R).r, l = [], mag = (x, z, d, a) => { const C = { x, z, d, a, r: d + .4 }, h = hoogte(x + Math.cos(a) * d, z + Math.sin(a) * d); return kids.every((_, i) => { const q = boog(C, i, kids.length); return effen(R, q.x, q.z, h) && ver(q, R.vuur) > 3; }) && !velden(R).some(q => ver(q, C) < q.r + 1.4) && !samen(R).kringen.some(k => ver(k, C) < k.r + 1.8) ? C : null; };
  PLANTEN.forEach((p, i) => { if (p.soort || p.m < .7 || R.gekapt.includes(i) || ver(p, H) > v || !R.gezien(p.x, p.z)) return; const a0 = r() * TAU; for (let k = 0; k < 6; k++) { const C = mag(p.x, p.z, .95, a0 + k * TAU / 6); if (C) { l.push(C); break; } } });
  for (let i = 0; i < 60; i++) { const a = r() * TAU, d = 5 + r() * (v - 5), x = H.x + Math.cos(a) * d, z = H.z + Math.sin(a) * d; if (!R.gezien(x, z) || !inBeek(x, z)) continue; const b = Math.atan2(H.z - z, H.x - x); for (let s = .3; s < 3; s += .3) { const X = x + Math.cos(b) * s, Z = z + Math.sin(b) * s; if (!inBeek(X, Z)) { const C = mag(X - Math.cos(b) * .3, Z - Math.sin(b) * .3, .8, b); if (C) l.push(C); break; } } }
  if (l.length) return kies(R, l); const p = speelveld(R, 1.3, kids); return p && { x: p.x, z: p.z, d: .72, a: r() * TAU, r: 1.1 }; // geen boom of water dichtbij: een mierennest, een spoor in de sneeuw, een steen die ze omdraaiden
}
/* het hoogste vrije plekje in de buurt, met het gezicht naar zee */
function uitkijkplek(R, kids) { const H = hart(R), v = gebruik(R).veld, r = samen(R).r; let b = null; for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 6 + r() * (v - 6), x = H.x + Math.cos(a) * d, z = H.z + Math.sin(a) * d, h = hoogte(x, z); if ((!b || h > b.h) && vrijePlek(R, x, z, 1.1)) b = { x, z, h, r: 1 }; } return b && { ...b, a: Math.atan2(STRAND.z - b.z, STRAND.x - b.x) }; }
const zitveld = (r, dicht) => (R, kids) => { const p = (warm(R) && zoekPlek(R, r, 3.8, 9, samen(R).kringen.map(k => ({ ...k, r: k.r + .8 })))) || speelveld(R, r, kids); return p && { x: p.x, z: p.z, r }; }; // in de warme maanden dicht bij de schaduw van de oude boom
export const VORMEN = {
  bikkel: { plek: zitveld(1.2), beurt: 11, doet: 'bikkelen', van: (R, C, i, n) => ({ ...rond(C, i, n, .66), houding: [HOU.kleermaker, HOU.hurken, HOU.knieen][i % 3] }) },
  buik: { plek: zitveld(1.8), beurt: 13, doet: 'tekenen', van: (R, C, i, n) => i === 2 ? { ...rond(C, i, n, .6), houding: HOU.kleermaker } : { ...rond(C, n > 2 ? i : i * .5, 3, .78), houding: HOU.buik } }, // twee op de buik met de hoofden bij elkaar, de derde zit erbij
  kijk: { plek: kijkplek, beurt: 12, doet: 'tekenen', van: (R, C, i, n) => ({ ...boog(C, i, n), houding: i === 0 && droogGras(R) ? HOU.buik : i === 2 ? null : HOU.hurken, voor: i === 2 }) },
  uitkijk: { plek: uitkijkplek, beurt: 9, doet: 'turen', van: (R, C, i, n) => { const s = (i - (n - 1) / 2) * .85, x = C.x - Math.sin(C.a) * s - Math.cos(C.a) * (i % 2) * .35, z = C.z + Math.cos(C.a) * s - Math.sin(C.a) * (i % 2) * .35; return { x, z, naar: { x: x + Math.cos(C.a) * 40, z: z + Math.sin(C.a) * 40 }, houding: i === 1 && n > 2 && R.sz < 3 ? HOU.kleermaker : null }; } },
};
function vormen(R, G, kids, dt) {
  const C = G.veld, V = VORMEN[G.soort], e = echt(R, dt), n = kids.length, wie = Math.floor(G.u / V.beurt) % n, zegt = Math.floor(G.u / 5) % (n + 2);
  kids.forEach((k, i) => { const q = V.van(R, C, i, n), ligt = q.houding === HOU.buik;
    if (!k.zit) { k.stil = ver(k, q) < .12 || loop(R.net, k, ...(p => [p.x, p.z])(k.stil || ver(k, q) < 1.2 ? q : omheen(k, C, Math.min(C.r, ver(C, q) + .35), q)), dt, false, .7) && ver(k, q) < .4; if (!k.stil) { k.bezig = k.kijk = null; k.praat = 0; k.legt = 0; return; } k.hoek = naar(k, q.naar); if (q.houding != null) { k.zit = true; k.houding = ligt ? HOU.knieen : q.houding; k.legt = ligt ? 1.7 : 0; } }
    k.stil = true; k.hoek = naar(k, q.naar); if (k.legt > 0 && (k.legt -= e) <= 0) k.houding = HOU.buik; /* eerst op de knieën, dan pas languit */
    k.bezig = i === wie && !(ligt && G.soort === 'kijk') && (k.zit || G.soort === 'uitkijk') ? V.doet : null; k.praat = zegt === i && i !== wie ? 1 : 0; const o = kids[zegt]; k.kijk = i === wie ? null : zegt < n && o !== k && G.u % 5 < 2.4 ? o : G.soort === 'uitkijk' ? null : G.soort === 'bikkel' ? kids[wie] : null; });
}

// ---- de winter: op een kluit bij het vuur, en nu en dan sneeuwballen tussen de hutten ----
/* de eerste groep zoekt de plek met de meeste ruimte aan het grote vuur, de tweede een klein vuur bij een hut als er een brandt; anders zitten ze naast elkaar */
function warmplek(R, n, m) {
  const klein = n ? winterVuren(R).find(q => q.brandt) : null, V = klein || R.vuur, r = klein ? 1.15 : 1.5, wie = R.wie.filter(w => w.zit); let b = null; // binnen de kring van de volwassenen, vlak bij de warmte
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24, breed = .62 / r * (m - 1) / 2; let k = 0; for (const u of [-breed, 0, breed]) { const x = V.x + Math.cos(a + u) * r, z = V.z + Math.sin(a + u) * r; if (inIets(R, { x, z })) k += 9; for (const w of wie) if (Math.hypot(w.x - x, w.z - z) < .6) k += 3; } const S = samen(R).spel[1 - n]?.veld; if (S?.warm && S.x === V.x && Math.abs(Math.atan2(Math.sin(a - S.a), Math.cos(a - S.a))) < 1.7) k += 20; if (!b || k < b.k) b = { k, a }; }
  return { x: V.x, z: V.z, r: .1, warm: true, a: b.a, d: r };
}
/* bij het eerste licht zitten ze er al */
export function warmgroep(R, kids, n) { const S = samen(R), C = warmplek(R, n, kids.length); S.spel[n] = { soort: 'warm', raad: false, kids, s: 70 + S.r() * 30, u: 0, tikker: 0, hond: null, veld: C }; kids.forEach((k, i) => { const a = C.a + (i - (kids.length - 1) / 2) * .62 / C.d; Object.assign(k, { x: C.x + Math.cos(a) * C.d, z: C.z + Math.sin(a) * C.d, zit: true, stil: true, houding: [6, 2, 1][i % 3], rand: false }); k.hoek = naar(k, C); }); }
function warmen(R, G, kids, dt) { const C = G.veld, e = echt(R, dt), wie = Math.floor(G.u / 6) % (kids.length + 2);
  kids.forEach((k, i) => { const a = C.a + (i - (kids.length - 1) / 2) * .62 / C.d, q = { x: C.x + Math.cos(a) * C.d, z: C.z + Math.sin(a) * C.d };
    if (!k.zit) { k.bezig = null; k.kijk = null; const rand = { x: C.x + Math.cos(a) * (C.d + 1.4), z: C.z + Math.sin(a) * (C.d + 1.4) }; if (!k.rand) { const p = omheen(k, C, C.d + 1.2, rand); k.stil = loop(R.net, k, p.x, p.z, dt, false, .7) && p === rand; if (k.stil) k.rand = true; k.stil = false; return; } k.stil = loop(R.net, k, q.x, q.z, dt, false, .4); if (!k.stil) return; k.hoek = naar(k, C); k.zit = true; k.houding = [6, 2, 1][i % 3]; k.hs = 14 + samen(R).r() * 25; k.rand = false; }
    k.stil = true; k.hoek = naar(k, C); if ((k.hs = (k.hs ?? 20) - e) < 0) { k.hs = 25 + samen(R).r() * 30; k.houding = kleine(samen(R).r, [6, 2, 1, 0], k.houding); } k.bezig = 'warmen'; k.praat = wie === i ? 1 : 0; k.kijk = wie === i ? kids[(i + 1) % kids.length] : wie < kids.length && G.u % 6 < 2.6 ? kids[wie] : null; }); }
/* om de beurt gooien; wie geraakt is, lacht en gooit terug */
function sneeuwbal(R, G, kids, n, dt) { const S = samen(R), C = G.veld, W = kids[(G.beurt | 0) % kids.length], D = kids[((G.beurt | 0) + 1) % kids.length]; let klaar = true;
  kids.forEach((k, i) => { const a = i / kids.length * TAU + G.u * .05, q = { x: C.x + Math.cos(a) * 2.6, z: C.z + Math.sin(a) * 2.6 }; k.zit = false; if (k !== W || G.fu < .1 || !G.fu) k.bezig = null; k.stil = ver(k, q) < .5 || loop(R.net, k, q.x, q.z, dt, false, .75); if (!k.stil && (k === W || k === D)) klaar = false; k.kijk = k === W ? D : W; if (k.stil) k.hoek = naar(k, k === W ? D : W); });
  if (!klaar && !G.fu) return; G.fu = (G.fu || 0) + echt(R, dt); const u = G.fu - 1.2; if (u < 0) { W.bezig = 'tekenen'; return; } W.stil = D.stil = true; W.bezig = 'gooien'; W.gooi = u; if (u > .55) { const v = klem((u - .55) / .5), y0 = hoogte(W.x, W.z) + 1.1, y1 = hoogte(D.x, D.z) + .8; S.bal = v < 1 ? { n, x: W.x + (D.x - W.x) * v, z: W.z + (D.z - W.z) * v, y: y0 + (y1 - y0) * v + 1.6 * v * (1 - v) } : null; D.praat = v >= 1 ? 1 : 0; }
  if (u > 1.7) { S.bal = null; W.bezig = null; D.praat = 0; G.beurt = (G.beurt | 0) + 1; G.fu = 0; } }

// ---- kinderen in de regen: rennen naar de dichtste boom of het schaduwzeil en daar samen blijven kijken. Bij onweer geldt dit niet: dan gaat iedereen naar de rotsblokken (stormStap in jaar.js) ----
function kiesSchuil(R, k, n) {
  const l = [{ x: R.kamp.x, z: R.kamp.z, d: ver(k, R.kamp) - 4 }], z = R.plannen.find(p => p.soort === 'schaduw' && p.klaar != null && !p.vernield); if (z) l.push({ x: z.vorm.x, z: z.vorm.z, zeil: z.vorm, d: ver(k, z.vorm) - 6 }); for (const p of R.plannen) if (p.soort === 'afdak' && p.klaar != null && !p.vernield) l.push({ x: p.vorm.x, z: p.vorm.z, zeil: p.vorm, laag: true, d: ver(k, p.vorm) - 9 });
  PLANTEN.forEach((p, i) => { if (p.soort || p.m < .7 || R.gekapt.includes(i) || Math.abs(p.x - k.x) > 30 || Math.abs(p.z - k.z) > 30 || inBeek(p.x, p.z)) return; const h = hoogte(p.x, p.z); if (h < .8 || [0, 1, 2, 3].some(a => Math.abs(hoogte(p.x + Math.cos(a * 1.57) * 1.6, p.z + Math.sin(a * 1.57) * 1.6) - h) > .6)) return; l.push({ x: p.x, z: p.z, d: ver(k, p) }); });
  const b = l.sort((a, c) => a.d - c.d)[0], a0 = Math.atan2(R.vuur.z - b.z, R.vuur.x - b.x) + (n ? 1.5 : 0), draai = [0, .5, -.5, 1, 2, 3, 4].find(v => ![-.5, 0, .5].some(u => R.extra.some(e => Math.hypot(b.x + Math.cos(a0 + v + u) * 1.25 - e.x, b.z + Math.sin(a0 + v + u) * 1.25 - e.z) < 1))) ?? 0; return { ...b, a: a0 + draai }; // met de rug naar de stam, het gezicht naar het kamp
}
/* een slaapzeil loopt schuin af van 1,75 m tot op de grond: zo ver vooraan zit een kind (lengte 2,1 x m) dat zijn hoofd ook bij het rechtstaan vrij blijft */
const onderZeil = m => klem((2.1 * m + .08 - .89) / .565, .3, 1.25);
export function schuil(R, kids, n, hond, dt) {
  const S = samen(R), G = (S.schuil ||= [])[n] ||= kiesSchuil(R, kids[0], n), mid = (kids.length - 1) / 2; G.u = (G.u || 0) + echt(R, dt); const wie = Math.floor(G.u / 5) % (kids.length + 1);
  const plek = i => { const m = kids[i]?.m ?? .4; if (G.laag) { const [x, z] = wereld(G.zeil, kids.length > 2 ? -1.35 + i * .66 : .68 + i * .66, onderZeil(m)); return { x, z, hoek: G.zeil.hoek || 0 }; } if (G.zeil) { const [x, z] = wereld(G.zeil, (i - mid) * .75, n ? -.9 : .7); return { x, z, hoek: naar({ x, z }, R.vuur) }; } const a = G.a + (i - mid) * .5, r = i === mid ? 1.15 : 1.3; return { x: G.x + Math.cos(a) * r, z: G.z + Math.sin(a) * r, hoek: Math.atan2(Math.cos(a), Math.sin(a)) }; };
  kids.forEach((k, i) => { const q = plek(i); if (!k.schuil) { if (staOp(k, dt)) return; k.bezig = null; let p = q; if (G.laag && !k.voor) { const [x, z] = wereld(G.zeil, 0, 2.9); p = { x: x + (q.x - G.x) * .4, z: z + (q.z - G.z) * .4 }; if (ver(k, p) < .8 || ver(k, q) < 1.2) { k.voor = true; p = q; } } else if (!G.zeil) p = omheen(k, G, .9, q); k.stil = loop(R.net, k, p.x, p.z, dt, false, 1.35) && p === q; k.kijk = null; k.praat = 0; if (!k.stil) return; k.schuil = true; k.houding = [1, 0, 6][(i + n) % 3]; k.hs = G.laag ? .2 : 1.2 + i * .8; }
    k.stil = true; k.hoek = q.hoek; if ((k.hs -= echt(R, dt)) < 0) { if (k.zit) k.houding = kleine(S.r, [0, 1, 6, 8], k.houding); k.zit = true; k.hs = 20 + S.r() * 25; } k.praat = wie === i ? 1 : 0; k.kijk = wie === i ? kids[(i + 1) % kids.length] : wie < kids.length && G.u % 5 < 2.6 ? kids[wie] : null; });
  if (hond) { const q = plek(kids.length); hond.snuffel = hond.spel = false; if (!hond.lig) hond.stil = loop(R.net, hond, q.x, q.z, dt, false, 1.4); if (hond.stil) { hond.hoek = q.hoek; hond.lig = true; } }
}
export const droog = (R, kids, n) => { const S = samen(R); if (S.schuil?.[n]) { S.schuil[n] = null; const h = R.honden[1]; if (n === 0) h.lig = false; } for (const k of kids) k.schuil = k.voor = false; };

// ---- honden: rustig bij de mensen, tenzij er iets te doen is ----
export function hondRust(R, h, i, dt) {
  h.vrij = true; const w = h.baas; if (w) { if (w.hond !== h || !w.zit) { h.baas = null; } else { const q = hondplek(w); if (h.lig && ver(h, q) < .4) { h.stil = true; return; } const p = omheen(h, w.kring || w, (w.kring?.r || 0) + .55, q); h.lig = false; h.stil = loop(R.net, h, p.x, p.z, dt, false, .6) && p === q; if (h.stil) { h.x = q.x; h.z = q.z; h.hoek = q.hoek; h.lig = true; } return; } }
  if (avonds(R)) { const q = hondAvond(R, i), p = omheen(h, R.vuur, 1.6, q); if (h.lig && ver(h, q) < .5) { h.stil = true; return; } h.lig = false; h.stil = loop(R.net, h, p.x, p.z, dt, false, .5) && p === q; if (h.stil) { h.hoek = naar(h, R.vuur) + 1.1; h.lig = true; } return; }
  h.wacht = (h.wacht ?? 0) - dt; if (h.wacht < 0 || h.nx == null) { h.wacht = 25 + samen(R).r() * 40; const K = samen(R).kringen.filter(k => bezet(k)), k = K.length ? kies(R, K) : { ...hart(R), r: 2.4 }, a0 = samen(R).r() * TAU; let a = a0; for (let n = 0; n < 9; n++) { const v = a0 + n * .7; if (opBed(R, k.x + Math.cos(v) * (k.r + 1.1), k.z + Math.sin(v) * (k.r + 1.1))) continue; a = v; break; } h.nx = k.x + Math.cos(a) * (k.r + 1.1); h.nz = k.z + Math.sin(a) * (k.r + 1.1); h.lig = false; h.tl = 0; }
  if (h.lig) { h.stil = true; return; } h.stil = loop(R.net, h, h.nx, h.nz, dt, false, .55); if (h.stil && (h.tl += dt) > 2.5) h.lig = true;
}
