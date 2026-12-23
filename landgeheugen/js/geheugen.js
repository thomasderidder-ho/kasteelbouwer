/* Het geheugen van het land: wat een helling onthoudt van geiten, kap en rust. Zuivere rekenregels, zonder tekenwerk.
   Per vak van 4 m: gras (voer), uit (uitputting), hout (jaren waarin struiken en bomen konden groeien), mijd (planten die geiten laten staan), bloem, druk (geiten van de laatste tijd).
   Onder de weide ligt een stuk bos in vijf kapvakken; de regels daarvoor staan in bos.js.
   Rond de weide ligt een strook van STROOK meter: elk jaar gemaaid blijft ze open en vol bloemen, anders sluit ze zich en schuift het bos de weide in.
   Eén stap is één seizoen, zes stappen zijn een jaar. De snelheden zijn speltijd (1 speljaar staat voor ongeveer 4 echte jaren) en dus een ontwerpkeuze, geen meting. */
import * as B from './bos.js';
export const VAK = 4, X0 = -184, Z0 = 22, NX = 18, NZ = 18;
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glad = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/* de weide is een onregelmatig ovaal; het kapbos ligt eronder, tegen het oude kastanjebos, in vijf vakken naast elkaar */
export const WEI = { x: -151, z: 46, rx: 28, rz: 19 }, HAK = { x0: -165, x1: -120, z0: 69, z1: 86, n: 5 }, M2 = 153;
export const inWei = (x, z) => { const a = Math.atan2(z - WEI.z, x - WEI.x), r = 1 + .07 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 5 + 4); return (r - Math.hypot((x - WEI.x) / WEI.rx, (z - WEI.z) / WEI.rz)) * WEI.rz; };   // meter binnen de rand (negatief: erbuiten)
export const inHak = (x, z) => Math.min(x - HAK.x0, HAK.x1 - x, z - HAK.z0, HAK.z1 - z) + 1.2 * Math.sin(x * .6 + z * .4);
export const STROOK = 7, inStrook = (x, z) => { const d = inWei(x, z); return d < 0 && d > -STROOK && inHak(x, z) < -1; };
export const hakVak = x => klem(Math.floor((x - HAK.x0) / (HAK.x1 - HAK.x0) * HAK.n), 0, HAK.n - 1);
/* zaai, regen, bloei, groei, oogst, droog: hoe hard het gras groeit in een mediterraan jaar */
const GROEI = [.9, .5, 1.6, 1.3, .3, .05], BLOEI = 2, DT = 1 / 6, KUDDE = 24;
export const start = () => ({ jaar: 1, geiten: 8, rust: false, takken: true, hak: [B.nieuw('den', 14), B.nieuw('kastanje', 11, true), B.nieuw('kastanje', 5), B.nieuw('kastanje', 2), B.nieuw('kastanje', 1)], kies: 2, laatst: '', maai: true, strook: 0,
  cel: Array.from({ length: NX * NZ }, (_, k) => { const x = X0 + (k % NX + .5) * VAK, z = Z0 + ((k / NX | 0) + .5) * VAK; return { x, z, wei: inWei(x, z) > -1, rand: Math.max(0, inWei(x, z)), vocht: .45, bodem: .7, gras: .75, uit: 0, hout: .3, mijd: .15, bloem: .5, druk: .33 }; }) });
/* één seizoen vooruit */
function seizoen(L, s) { const wei = L.cel.filter(c => c.wei), n = L.rust && s === BLOEI ? 0 : L.geiten, trek = c => (.12 + c.gras) * (.25 + .75 * glad(7, 3.5, c.hout)) * (.75 + .25 * glad(0, 12, c.rand)); let tot = 0; for (const c of wei) tot += trek(c);
  for (const c of wei) { const deel = n * trek(c) / tot * wei.length / KUDDE, licht = 1 - .85 * glad(3.5, 9, c.hout);   // deel: 1 = zo druk als 24 geiten gelijk verspreid
    c.druk += (deel - c.druk) * .4;
    c.gras = klem(c.gras + DT * 3.4 * GROEI[s] * (.45 + .8 * c.vocht) * (1 - .75 * c.uit) * licht * (c.gras + .06) * (1 - c.gras) - DT * 1.45 * deel * glad(0, .25, c.gras) - (licht < .5 ? DT * .3 * c.gras : 0), .02, 1);
    c.uit = klem(c.uit + DT * (1.5 * glad(.22, .06, c.gras) * glad(.35, .8, deel) - (deel < .5 ? 1.15 : .15) * (.5 + .7 * c.bodem) * glad(.9, .1, deel)));   // kaal door te veel hoeven; herstelt in ongeveer een jaar rust
    c.hout = klem(c.hout + DT * ((.65 + .5 * c.bodem) * (1 - .9 * c.uit) - 3.3 * deel * glad(5.5, 2, c.hout)), 0, 14);   // geiten eten jonge scheuten; boven hun bek groeit het door
    if (c.rand < 10) c.hout = Math.min(14, c.hout + DT * 1.1 * glad(1.5, 3.5, L.strook) * glad(10, 1, c.rand));   // een dichte rand zaait uit en geeft dekking: daar houden de geiten het niet meer bij
    c.mijd = klem(c.mijd + DT * (1.1 * glad(.4, .9, deel) - .45 * glad(.4, .1, deel) - (licht < .6 ? .5 : 0)));
    if (s === BLOEI) c.bloem = klem(1 - deel * 1.6) * c.gras; }
  for (const v of L.hak) B.groei(v, DT, L.geiten > 0 && !L.takken); }
export function jaar(L) { for (let s = 0; s < 6; s++) seizoen(L, s); L.strook = L.maai && L.strook < 2.5 ? 0 : L.strook + 1; L.jaar++; return L; }
const noteer = (L, i, o, wat) => { if (!o) return false; L.laatst = `Vak ${i + 1} ${wat}: ${B.zeg(o)}.`; return true; };
export const kap = (L, i) => noteer(L, i, B.kap(L.hak[i], M2), 'gekapt'), dun = (L, i) => noteer(L, i, B.dun(L.hak[i], M2), 'gedund');
const FASE = { kaal: 'Pas gekapt.', pioniers: 'Pioniers: kruiden en gras op de open plek.', struiken: 'Struiken en jonge scheuten.', hakhout: 'Hakhout, klaar om te kappen.', 'oud hakhout': 'Oud hakhout.', opgaand: 'Hoge bomen, één stam per stronk.', maquis: 'Dicht struikbos, met jonge bomen erin.', 'bos uit zaad': 'Bos uit zaad.' };
export const leesVak = (L, i) => { const v = L.hak[i], S = B.SOORT[v.soort], t = B.leeftijd(v), eet = L.geiten > 0 && !L.takken && t < B.VEILIG; return `${S.naam}, ${Math.round(t)} jaar${B.levend(v) || t > 9 ? '' : ' na de kap'}. ${FASE[B.fase(v)]}${eet ? ' Geiten eten de jonge scheuten.' : ''}${!B.levend(v) && t < 9 ? (S.stronk ? ' De stronken zijn dood, het bos komt enkel uit zaad.' : ' Een den loopt niet uit, het bos komt enkel uit zaad.') : ''}${B.kanKap(v) ? ` Kappen geeft nu ${B.zeg(B.oogst(v, M2))}.` : ''}${B.kanKap(v) && B.levend(v) && v.j < B.RIJP ? ' Zo jong kappen put de stronken uit.' : ''}`; };
export const ruim = L => { L.strook = 0; for (const c of L.cel) if (c.wei) { c.hout = Math.min(c.hout, .2); c.gras = Math.max(c.gras, .25); } };   // struiken en bomen op de weide wegkappen
export const gem = (L, v) => { let s = 0, n = 0; for (const c of L.cel) if (c.wei) { s += c[v]; n++; } return s / n; };
/* de toestand op een punt, vloeiend tussen de vakken */
export function op(L, x, z, uit = {}) { const u = klem((x - X0) / VAK - .5, 0, NX - 1.001), v = klem((z - Z0) / VAK - .5, 0, NZ - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, C = [[i, j, (1 - f) * (1 - g)], [i + 1, j, f * (1 - g)], [i, j + 1, (1 - f) * g], [i + 1, j + 1, f * g]]; for (const k of ['gras', 'uit', 'hout', 'mijd', 'bloem', 'druk']) uit[k] = 0; let t = 0; for (const [a, b, w0] of C) { const c = L.cel[b * NX + a], w = c.wei ? w0 + 1e-6 : 0; t += w; for (const k of ['gras', 'uit', 'hout', 'mijd', 'bloem', 'druk']) uit[k] += c[k] * w; } if (t > 0) for (const k of ['gras', 'uit', 'hout', 'mijd', 'bloem', 'druk']) uit[k] /= t; return uit; }
/* wat je aan het land kan zien */
export function lees(L) { const g = gem(L, 'gras'), u = gem(L, 'uit'), h = gem(L, 'hout'), m = gem(L, 'mijd'), b = gem(L, 'bloem'), W = [];
  if (h > 8) W.push('Bos. Onder de bomen groeit bijna geen gras meer.'); else if (h > 4) W.push('Hoge struiken. Geiten krijgen dit niet meer open, je moet zelf kappen.'); else if (h > 1.4) W.push('Lage struiken nemen de weide over.');
  else if (u > .35) W.push('Kale grond. De weide is uitgeput.'); else if (g < .3) W.push('Het gras is bijna op.'); else W.push(b > .4 ? 'Goed gras, met bloemen die zaad zetten.' : 'Kort gras, weinig bloemen.');
  if (m > .5 && h < 4) W.push('Veel affodil en cistus: geiten laten die staan. Dat wijst op te veel geiten.');
  if (L.strook >= 3 && h < 4) W.push('De bosrand is dicht en schuift de weide in. Zwijnen wroeten langs de rand.'); else if (L.strook >= 1 && h < 4) W.push('De rand is niet gemaaid: de eerste struiken komen op.'); else if (L.strook === 0 && h < 1.4) W.push('De gemaaide rand staat vol bloemen.');
  return W; }
