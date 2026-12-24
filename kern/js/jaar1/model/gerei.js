/* Jaar 1, werkgerei: wat iemand in de hand heeft of naast zich zet bij het dagelijkse werk. Zelfde onderdelen en stof als de bouwwerken (bouw.js, weefsel.js).
   Elk voorwerp heeft drie versies: fijn 1 (dichtbij), .5 en .25 (ver). De oorsprong is waar de hand het vasthoudt of waar het de grond raakt. */
import * as THREE from 'three';
import { Bouw, maakModelstof, V, ruis3 } from './bouw.js';
import { vis } from './waren.js';
import { maakNat } from '../../kust/zee.js';
const { plus } = V, TAU = Math.PI * 2, vlak = () => -9;
/* een gevlochten korf: staande twijgen, daar om en om de vlechttwijgen door, een gedraaide rand. prof = [[straal, hoogte] ...] */
export function korf(b, prof, { n = 18, m = 6, d = .0065, F = 1, k = 1, sx = 1, rand = 1.7 } = {}) {
  const H = prof.at(-1)[1], h0 = prof[0][1], R = y => { let i = 0; while (i < prof.length - 2 && y > prof[i + 1][1]) i++; const [a, p] = prof[i], [c, q] = prof[i + 1], u = Math.max(0, Math.min(1, (y - p) / (q - p || 1))); return a + (c - a) * u * u * (3 - 2 * u); };
  b.draai([0, 0, 0], F >= 1 ? prof.map(([r, y]) => [r * .985, y]) : [...prof, [prof.at(-1)[0] * .93, H], [prof[0][0] * .93, h0 + .02]], { laag: 'vlecht', m: F >= 1 ? 22 : F >= .5 ? 14 : 8, k: k * (F >= 1 ? .62 : .95), ruw: .03, uvs: .8 }); if (F < .5) return b;
  b.draai([0, h0 + .004, 0], [[.001, 0], [prof[0][0], 0]], { laag: 'vlecht', m: 14, k: k * .7 });
  if (F >= 1) { for (let i = 0; i < n; i++) { const a = i / n * TAU; b.buis(Array.from({ length: 6 }, (_, j) => { const y = h0 + (H - h0) * j / 5; return [Math.cos(a) * R(y), y, Math.sin(a) * R(y)]; }), d * .8, { m: 4, laag: 'bast', k: k * 1.05 }); }
    const rijen = Math.max(3, Math.round((H - h0) / (d * 2.1))); for (let q = 0; q < rijen; q++) { const y = h0 + d + (H - h0 - d) * q / rijen, st = n * 2, kk = k * (.86 + .3 * b.r()); b.buis(Array.from({ length: st + 1 }, (_, i) => { const a = i / st * TAU, o = (i & 1 ? 0 : ((i >> 1) + q) & 1 ? 1 : -1) * d * .95, r = R(y) + o; return [Math.cos(a) * r, y + b.wr(.002), Math.sin(a) * r]; }), d * (.8 + .3 * b.r()), { m: m > 5 ? 4 : 3, laag: 'bast', k: kk }); } }
  const rr = prof.at(-1)[0]; for (const f of F >= 1 ? [0, 1, 2] : [0]) b.buis(Array.from({ length: 31 }, (_, i) => { const a = i / 30 * TAU, e = F >= 1 ? a * 11 + f * 2.09 : 0, q = F >= 1 ? d * .9 : 0; return [Math.cos(a) * (rr + Math.cos(e) * q), H + Math.sin(e) * q, Math.sin(a) * (rr + Math.cos(e) * q)]; }), F >= 1 ? d : d * rand, { m: 4, laag: 'bast', k: k * 1.1 }); return b; }
const beugel = (b, r, h, H, F, k = 1) => { const n = F >= 1 ? 12 : 6; for (const s of F >= 1 ? [-1, 1] : [0]) b.buis(Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI; return [Math.cos(a) * r, h + Math.sin(a) * H, s * .007 * Math.cos(i * 2.2)]; }), F >= 1 ? .008 : .012, { m: 5, laag: 'bast', k }); };
const losseVis = (b, x, y, z, l, h, F) => { const c = Math.cos(h), s = Math.sin(h), kr = b.wr(.6); vis(b, (p, q, r) => { const e = q - l / 2, bocht = kr * e * e; return [x + c * e - s * (r + bocht), y + p * .5 + .004 + Math.abs(r) * .3, z + s * e + c * (r + bocht)]; }, l, { F: F >= 1 }); };
const VIS_LIG = (b, x, y, z, l, h, F, op = 0) => { const c = Math.cos(h), s = Math.sin(h), kr = b.wr(1.2); vis(b, (p, q, r) => { const e = q - l / 2, d = p + kr * e * e; return [x + c * e - s * d, y + r + .012 + op * e, z + s * e + c * d]; }, l, { F: F >= 1 }); };
export const VORM = {
  viskorf(b, F) { b.kleur(1.75, 1.6, 1.3); korf(b, [[.1, 0], [.15, .07], [.165, .16], [.15, .24]], { F, n: 15 }); beugel(b, .15, .235, .17, F); },
  viskorfvol(b, F) { VORM.viskorf(b, F); for (let i = 0; i < (F >= 1 ? 7 : 3); i++) VIS_LIG(b, b.wr(.05), .15 + i * .014, b.wr(.07), .2 + b.r() * .06, i * 2.4 + b.wr(.6), F, b.wr(.25)); },
  /* één vis, hangt met de kop omlaag aan zijn staart of ligt in een net: het midden is de oorsprong */
  vis(b, F) { VIS_LIG(b, 0, 0, 0, .24, 0, F); },
  /* het werpnet opgevouwen over de schouder: een dikke streng in plooien, de rand met loodjes onderaan */
  netschouder(b, F) { const n = F >= 1 ? 15 : F >= .5 ? 7 : 3; for (let i = 0; i < n; i++) { const z = (i / (n - 1 || 1) - .5) * .15, v = .3 + b.r() * .16, a = .3 + b.r() * .16, q = b.wr(.03); b.kleur(1.02 + b.wr(.2), .96, .84); b.buis([[.13 + q, -v, z * 1.5], [.14, -v * .45, z * 1.2], [.09, -.02, z], [0, .045 + .012 * Math.cos(z * 20), z * .9], [-.1, -.02, z], [-.16, -a * .45, z * 1.2], [-.16 + q, -a, z * 1.4]], u => (F >= 1 ? .017 : .03) * (1 + .5 * Math.abs(u - .5)), { m: F >= 1 ? 6 : 4, laag: 'vlecht', k: .95, ruw: .3 }); if (F >= 1) { b.kleur(.55, .52, .48); for (const [x, y] of [[.13 + q, -v], [-.16 + q, -a]]) b.bol([x, y - .012, z * 1.45], .012, 'pot'); } } },
};
const FIJN = [1, .5, .25], bewaard = new Map();
export const gereiNet = (naam, fijn) => { const s = naam + fijn; if (!bewaard.has(s)) { const b = new Bouw(vlak, naam.length * 13 + naam.charCodeAt(0)); b.stuk(() => true); VORM[naam](b, fijn); const o = b.maak(); o.toon([], true); bewaard.set(s, o); } return bewaard.get(s); };
/* een voorraad van meshes per voorwerp; per beeld: begin(), zet(naam, matrix), eind(). De versie volgt de afstand */
export function maakGerei(groep, cam, over) {
  const bak = new Map(), bron = maakModelstof(), stof = bron.clone(); let natT = 0; const p = new THREE.Vector3(); stof.onBeforeCompile = bron.onBeforeCompile; /* eigen stof: enkel gerei kan onder water zitten */
  return { begin() { for (const q of bak.values()) q.n = 0; }, zet(naam, m) { p.setFromMatrixPosition(m); const d = p.distanceTo(cam.position), f = d < over.value * .55 ? 0 : d < over.value * 1.6 ? 1 : 2, s = naam + f; let q = bak.get(s); if (!q) bak.set(s, q = { L: [], n: 0 }); let o = q.L[q.n]; if (!o) { o = new THREE.Mesh(gereiNet(naam, FIJN[f]).geo, stof); o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = true; o.frustumCulled = true; groep.add(o); q.L.push(o); if (!natT++) maakNat(o); } q.n++; o.visible = true; o.matrix.copy(m); o.matrixWorld.copy(m); o.matrixWorldNeedsUpdate = true; o.castShadow = f < 2; return o; }, eind() { for (const q of bak.values()) for (let i = q.n; i < q.L.length; i++) q.L[i].visible = false; } };
}
