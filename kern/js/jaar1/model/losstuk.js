/* Losse stukken die elk beeld ergens anders zijn: een stam op de schouder of achter de ezel, een zeil dat wegwaait, de keuzestenen van de raad.
   Ze worden één keer gemaakt en daarna enkel verplaatst. begin() elk beeld, dan de stukken, dan eind(): wat niet gevraagd is, verdwijnt. */
import * as THREE from 'three';
import { Bouw, ruis3, zacht } from './bouw.js';
import { maker, schatStof } from './schat.js';
const TAU = 6.28318, klaar = b => { const o = b.maak(); o.toon([], true, {}); o.geo.setDrawRange(0, o.aantal ?? Infinity); return o.geo; }, vlak = () => 0;
/* een stam van 1 m langs z, dikte op ware grootte: schors, twee kapvlakken, knoesten van afgehakte takken. l = echte lengte, zodat de schors niet uitrekt */
const stam = (l, zaad) => { const b = new Bouw(vlak, zaad, 1), r = b.r; b.stuk(() => true, { geenAO: true }); b.kleur(1, .96, .9); b.paal([0, 0, -l / 2], [.02, .01, l / 2], .115, .088, { m: 12, laag: 'schors', krom: .012, n: 9 });
  for (let i = 0; i < 5 * l / 3.9; i++) { const z = (-.35 + .75 * r()) * l, a = r() * TAU, c = Math.cos(a), s = Math.sin(a), R = .1; b.paal([c * R * .6, s * R * .6, z], [c * (R + .05), s * (R + .05), z + .035], .024, .019, { m: 7, laag: 'schors', krom: 0, n: 2 }); } return klaar(b); };
/* een zeil van 1 op 1 m vol plooien; de maat komt van de schaal */
const doek = zaad => { const b = new Bouw(vlak, zaad, 1); b.stuk(() => true, { geenAO: true }); b.kleur(1.05, 1, .92); const op = (u, v) => [u - .5 + .03 * Math.sin(v * 9 + zaad), .16 * Math.sin(u * 5 + v * 3 + zaad) * (.4 + v) + .05 * ruis3(u * 6, zaad, v * 6), v - .5 + .04 * Math.sin(u * 7)]; for (const om of [0, 1]) b.net(16, 14, (u, v) => { const p = op(om ? 1 - u : u, v); p[1] += om ? .009 : 0; return p; }, 'doek', { uv: (u, v) => [u * 2, v * 2] }); return klaar(b); };
/* een kei van een voet breed waar de familie haar kleur in gewreven heeft: krijt, roet, oker of leisteen, bovenaan dik en onderaan de kale steen */
const kei = (kleur, zaad) => { const M = maker(1), K = new THREE.Color(kleur), S = new THREE.Color('#8f887c'), C = new THREE.Color(), H = new THREE.Vector3(1 + .15 * Math.sin(zaad * 3), .62, .8); M.vlak(40, 24, (u, v) => { const a = u % 1 * TAU, e = v * Math.PI, n = [Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e)], q = 1 + .16 * ruis3(n[0] * 1.3 + zaad, n[1] * 1.3, n[2] * 1.3) + .035 * ruis3(n[0] * 5, n[1] * 5 + zaad, n[2] * 5), p = n.map((w, i) => Math.sign(w) * Math.abs(w) ** .82 * q * .19 * H.getComponent(i)); return p; }, (u, v, p) => { const k = zacht(-.03, .05, p[1] + .045 * ruis3(p[0] * 22, p[1] * 22, p[2] * 22 + zaad)); return C.copy(S).multiplyScalar(.85 + .25 * ruis3(p[0] * 40, p[1] * 40, p[2] * 40)).lerp(K, k * .88).getHex(); }, .1); return M.klaar(); };
export function maakLos(groep, stof) { const soort = {}, E = new THREE.Euler(0, 0, 0, 'YXZ');
  const pak = (naam, maak, st) => { const s = soort[naam] ??= { geo: maak(), L: [], n: 0 }; let m = s.L[s.n++]; if (!m) { m = new THREE.Mesh(s.geo, st); m.castShadow = m.receiveShadow = true; m.frustumCulled = true; s.L.push(m); groep.add(m); } m.visible = true; return m; };
  const zet = (m, x, y, z, ry, rx = 0, rz = 0) => { m.position.set(x, y, z); m.quaternion.setFromEuler(E.set(rx, ry, rz)); return m; };
  return { begin() { for (const k in soort) soort[k].n = 0; }, eind() { for (const k in soort) { const s = soort[k]; for (let i = s.n; i < s.L.length; i++) s.L[i].visible = false; } },
    /* i kiest een van drie stammen, zodat er geen twee gelijk naast elkaar liggen */
    stam(x, y, z, ry, rx, l, i = 0) { const kort = l < 2; zet(pak(kort ? 'kort' : 'stam' + i % 3, () => stam(kort ? 1.1 : 3.9, 5 + i * 7), stof), x, y, z, ry, rx, i * 1.7).scale.setScalar(1).setZ(l / (kort ? 1.1 : 3.9)); },
    zeil(d, x, y, z, rx, ry, rz, q) { zet(pak('zeil' + (d.sx > 2 ? 1 : 0), () => doek(d.sx > 2 ? 3 : 8), stof), x, y, z, ry, rx, rz).scale.set(d.sx, .6 + .9 * Math.min(1, q) + .3 * Math.sin(q * 6), d.sz * (.75 + .25 * Math.sin(q * 5))); },
    kei(x, y, z, k, kleur) { zet(pak('kei' + k, () => kei(kleur, k + 1), schatStof()), x, y + .085, z, k * 1.9); } }; }
