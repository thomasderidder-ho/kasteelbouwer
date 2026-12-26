/* Het toneel van de plantenviewer: de plantentuin (kern/js/eilanden/tuin), getekend met de tekencode van het spel, met de camera op één soort en een mens ernaast. Aan de planten zelf wordt hier niets veranderd. */
import { K as KERN } from '../../kern/js/kern.js';
import { maakGebaren } from '../../kern/js/gebaren.js';
import { figuur, maakFiguren } from '../../kern/js/kamp/figuur.js';
import { laadMens } from '../../kern/js/kamp/nabij.js';
import { SFEREN } from '../../kern/js/sfeer.js';
import { VAKKEN, MUREN } from './schik.js';
const { cam, land, ren, sc } = KERN, canvas = ren.domElement, klem = (v, a, b) => Math.max(a, Math.min(b, v)), hoogte = (x, z) => land.op(x, z);
if (MUREN.length) sc.children.find(m => m.userData.legMuur)?.userData.legMuur(MUREN);   // de muren achter en voor de vijgen, in dezelfde veldsteen als het spel
KERN.mist = .12;                                               // weinig nevel: hier wil je de plant zien, niet de sfeer

/* ---- de mens: een volwassene van gewone lengte, blijft stil staan naast de soort die je bekijkt ---- */
laadMens(new URL('../../kern/mens/', import.meta.url).href).then(() => { KERN.vuil = true; }).catch(() => {});   // vóór maakFiguren, anders zoekt die het lijf op een ander adres
const F = maakFiguren({ max: 60, mens: 1, dichtbij: { max: 1, laag: 12 } }), M = figuur({ rol: 'boer', leeftijd: 34, vrouw: 0 }, 3); sc.add(F.group); /* wat tussen de camera en de plant staat, gaat uit beeld, zodat je er rond kan draaien; de rest van de omgeving blijft */
let wijkO = null; function wijk(n) { const q = T.soort; if (!q || (wijkO && wijkO.q === q && wijkO.op === T.op && Math.abs(Math.atan2(Math.sin(wijkO.az - n.az), Math.cos(wijkO.az - n.az))) < .3 && Math.abs(Math.log(wijkO.r / n.r)) < .3)) return; wijkO = { q, op: T.op, az: n.az, r: n.r }; const P = KERN.planten, s = Math.sin(n.az), c = Math.cos(n.az), b = T.half; P.verberg(p => { if (p.vak === q.id) return false; const dx = p.x - n.x, dz = p.z - n.z, voor = dx * s + dz * c, opzij = Math.abs(dx * c - dz * s), S = P.S[p.s], h = S.h * p.sy, w = S.r * p.sx; if (voor > n.r + w + 1 || voor < Math.min(.4, b * .3)) return false; const f = 1 - Math.max(0, voor) / (n.r + 1); return opzij < (b * 1.15 + .4) * (.25 + .75 * f) + w && h > Math.max(.12, b * .1) + voor * Math.max(0, Math.sin(n.el)) * .7; }); }
export const LENGTE = M.lengte;
let mens = null; function zetMens(x, z, ang) { const v = k => { const s = k ? 1 : -1, X = x - Math.sin(ang) * .1 * s, Z = z + Math.cos(ang) * .1 * s; return { x: X, y: hoogte(X, Z), z: Z, a: ang + .14 * s, u: -1, q: .5, gx: 0, gz: 0, w: .5 }; }; mens = { x, z, y: hoogte(x, z), a: ang, v: 0, L: 1.2, h: 0, dw: 0, fi: 0, ga: 0, bocht: 0, sw: 0, voet: [v(0), v(1)], grond: (p, q) => { const c = Math.cos(ang), s = Math.sin(ang); return hoogte(x + p * c - q * s, z + p * s + q * c) - hoogte(x, z); }, s: { x, z, ang } }; }

/* ---- camera ---- */
export const O = { x: 0, y: 0, z: 0, az: 0, el: .2, r: 8, nu: null }; let vak = { l: 0, r: 0, b: 0, t: 0 }; export const T = { soort: null, op: 'alles', half: 1 };
const vrij = () => [innerWidth - vak.l - vak.r, innerHeight - vak.t - vak.b], ruim = (b2, h) => { const [b, v] = vrij(), f = Math.tan(cam.fov * Math.PI / 360) / innerHeight; return klem(Math.max((b2 + .3) / (f * b), (h * .62 + .2) / (f * v)), 1.6, 70); };
KERN.naMaat = () => { const b = innerWidth, h = innerHeight; cam.fov = 38; cam.aspect = b / h; cam.setViewOffset(b, h, (vak.r - vak.l) / 2, (vak.b - vak.t) / 2, b, h); cam.updateProjectionMatrix(); KERN.vuil = true; };
export function zetVak(v) { vak = v; KERN.naMaat(); if (T.soort) kijk(T.op); }
const zetCam = cam.updateMatrixWorld.bind(cam); cam.updateMatrixWorld = f => { const n = O.nu; if (n) { const vlak = klem(n.r * .2, .08, 1); if (Math.abs(vlak - cam.near) > .02) { cam.near = vlak; cam.updateProjectionMatrix(); } const ce = Math.cos(n.el), x = n.x + Math.sin(n.az) * ce * n.r, z = n.z + Math.cos(n.az) * ce * n.r; cam.position.set(x, Math.max(n.y + Math.sin(n.el) * n.r, hoogte(x, z) + .25), z); cam.lookAt(n.x, n.y, n.z); } zetCam(f); };
const zetOog = s => { const q = T.soort; if (!q) return; const m = q.breed + 7; if ('az' in s) O.az = s.az; if ('el' in s) O.el = klem(s.el, -.12, 1.45); if ('r' in s) O.r = klem(s.r, .5, 80); if ('x' in s) O.x = klem(s.x, q.x - m, q.x + m); if ('z' in s) O.z = klem(s.z, q.z - m, q.z + m); if ('y' in s) O.y = klem(s.y, hoogte(O.x, O.z), hoogte(O.x, O.z) + 18); };
maakGebaren(canvas, { cam, wijze: 'ding', stand: () => O, zet: zetOog, min: .5, max: 80, elMin: -.12, elMax: 1.45 });
/* op = 'alles', 'groep' of de naam van een vorm */
export function kijk(op, meteen) { const q = T.soort; T.op = op; const v0 = q.vormen[0], lucht = q.hoog > 3 ? 1.3 : .3, links = q.x + v0.u - v0.r - lucht, rechts = q.mens.x + lucht + .15; let x = (links + rechts) / 2, z = q.z, b = (rechts - links) / 2, h = Math.max(1.9, q.hoog), el = .16, az = .12; if (op === 'alles' && vrij()[0] < vrij()[1] * 1.1 && b > 2) { /* staand scherm: schuin langs de rij kijken, anders wordt alles klein */ az = .85; b *= .74; } const v = q.vormen.find(v => v.knop === op), p = v?.plant, S = KERN.planten.S; if (p) { const s = S[p.s]; x = p.x; z = p.z; h = Math.max(.25, s.h * p.sy); b = Math.max(.2, s.r * p.sx); el = h > 3 ? .1 : h > 1.2 ? .18 : .38; } else if (op === 'groep') { x = q.groep.x; z = q.groep.z; b = Math.min(3, q.breed * .8); h = Math.max(.6, q.vormen.at(-1).h); el = .42; } Object.assign(O, { x, z, y: hoogte(x, z) + h * (h > 3 ? .46 : .4), az, el, r: ruim(b, h) }); T.half = b; if (meteen) O.nu = null; }
export function toon(id) { const q = VAKKEN[id]; if (!q) return false; const ver = T.soort !== q; T.soort = q; const v = q.vormen.find(v => v.knop === 'Volgroeid') ?? q.vormen.at(-1); zetMens(q.mens.x, q.mens.z, Math.atan2(q.z + .9 - q.mens.z, q.x + v.u - q.mens.x)); kijk('alles', ver); return true; }
/* echte hoogte van een vorm zoals ze hier staat, in meter */
export const maat = v => v.plant && !v.plant.weg ? KERN.planten.S[v.plant.s].h * v.plant.sy : 0;
/* kleuren en licht zijn die van het seizoen in het spel, maar de zon staat hier altijd in het zuidwesten en wat hoger: dan valt het licht op de voorkant */
export const seizoen = s => { KERN.zonDraai = 212 - SFEREN[s].zon[1]; KERN.uur = Math.max(0, 33 - SFEREN[s].zon[0]); KERN.zetSfeer(s); KERN.U.uWolk.value.y = 0; /* geen wolkenschaduw over de plant */ KERN.vuil = true; };

let vorige = 0, klok = 0; export function beeld(nu) { const dt = Math.min(.1, (nu - vorige) / 1000 || .016); vorige = nu; klok += dt; const n = O.nu ??= { x: O.x, y: O.y, z: O.z, az: O.az, el: O.el, r: O.r }, e = window.__vast ? 1 : 1 - Math.exp(-dt * 10); for (const k in n) { const d = O[k] - n[k]; if (Math.abs(d) > 1e-4) { n[k] += d * e; KERN.vuil = true; } }
  if (window.__vast || Math.hypot(O.x - n.x, O.z - n.z) < .5) wijk(window.__vast ? n : O); Object.assign(KERN.D, { x: n.x, z: n.z, r: Math.max(9, n.r), az: 180 - n.az * 57.2958, el: Math.max(2, n.el * 57.2958) }); Object.assign(KERN.C, KERN.D); if (mens) { F.nabij?.zetOog(cam); F.begin(); F.teken(M, { gang: mens, dist: null, t: klok, meng: 1, lm: 1 }); F.eind(); } KERN.stap(nu); }
export const loop = aan => ren.setAnimationLoop(aan ? beeld : null); window.TONEEL = { T, O, toon, kijk, seizoen, beeld, KERN, VAKKEN, maat };
