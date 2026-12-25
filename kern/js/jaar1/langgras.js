/* Jaar 1: het lange gras dat de bewoners maaien voor het hooi. Een onregelmatige strook volgens de hoogtelijn met pollen van 40 tot 90 cm, aan de rand lager en ijler.
   Ze maaien van de kant van het vuur naar achter: wat gemaaid is, blijft als stoppel staan. Zelfde getekende pollen als het gras van dichtbij (fijngrond.js); één tekenopdracht. */
import * as THREE from 'three';
import { h2, fbm } from '../land.js';
import { U, WOLK } from '../stof.js';
import { polBeeld, polVorm } from '../fijngrond.js';
import { klem, zacht } from '../../../ronde/js/land.js';
import { celVan, celX, celZ } from '../../../ronde/js/wegen.js';
import { isLijn, langs, vanRand } from '../../../ronde/js/kamp.js';
const AANTAL = 420, LANG = 8.5, SMAL = 4;
/* voet en top: begin Oogsttijd nog half groen, in de Droge tijd stro */
const KLEUR = [['#4f5a30', '#8b8a4e'], ['#625a38', '#a08f5c']].map(l => l.map(k => new THREE.Color(k)));
export function maakLanggras({ KERN, hoogte }) {
  const { P, T, UV } = polVorm(3), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('top', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const iP = new THREE.InstancedBufferAttribute(new Float32Array(AANTAL * 4), 4), iM = new THREE.InstancedBufferAttribute(new Float32Array(AANTAL * 4), 4); g.setAttribute('iP', iP); g.setAttribute('iM', iM);
  const uV = { value: new THREE.Color() }, uT = { value: new THREE.Color() }, tPol = { value: polBeeld() };
  const zet = sh => { Object.assign(sh.uniforms, U, { uV, uT, tPol }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float top; attribute vec4 iP, iM; uniform float uTijd; varying vec2 vPol; varying vec3 vW, vI;').replace('#include <begin_vertex>', `float c = cos(iP.w), sn = sin(iP.w), wi = sin(uTijd * 1.3 + iP.x * .35 + iP.z * .22) + .5 * sin(uTijd * 2.9 + iP.x * 1.1);
      vec3 transformed = vec3((position.x * c - position.z * sn) * iM.x, position.y * iM.y, (position.x * sn + position.z * c) * iM.x); transformed.xz += (vec2(.05, .03) * wi + vec2(.16, .1) * iM.w) * top * iM.y; transformed += iP.xyz; vPol = uv; vW = transformed; vI = vec3(top, iM.z, iM.y);`); };
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.onBeforeCompile = sh => { zet(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vPol; varying vec3 vW, vI; uniform sampler2D tPol; uniform vec3 uV, uT; ${WOLK}`)
    .replace('#include <color_fragment>', 'vec4 po = texture2D(tPol, vPol); float ver = clamp(length(fwidth(vPol)) * 60., 0., 1.); if (po.a < mix(.38, .2, ver)) discard; po.rgb /= po.a; diffuseColor.rgb = mix(uV, uT, smoothstep(.05, .75, vI.x + (vI.y - .5) * .5)) * (.82 + .36 * vI.y) * (.5 + .7 * po.r) * mix(.62, 1., smoothstep(0., .4, vI.x * vI.z + .12));')
    .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(mat3(viewMatrix) * vec3(0., 1., 0.)), nonPerturbedNormal = normal;').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= wolk(vW);'); };
  const schaduw = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); schaduw.onBeforeCompile = sh => { zet(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPol; uniform sampler2D tPol;').replace('#include <map_fragment>', 'if (texture2D(tPol, vPol).a < .38) discard;'); };
  const m = new THREE.Mesh(g, mat); m.name = 'langgras'; m.visible = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = schaduw; m.userData.schaduwStil = true; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), LANG * 1.4); KERN.sc.add(m);
  let sleutel = '', plek = '', L = [], vast = 0;
  /* de vorm volgt het terrein: lang volgens de hoogtelijn, smal in de helling, met tongen en gaten uit ruis. Eén keer per plek */
  const zaaiPlek = q => { const e = 3, gx = hoogte(q.x + e, q.z) - hoogte(q.x - e, q.z), gz = hoogte(q.x, q.z + e) - hoogte(q.x, q.z - e), a = Math.atan2(gx, -gz), c = Math.cos(a), s = Math.sin(a), zaad = Math.abs(Math.round(q.x * 7 + q.z * 13)) % 500; L = [];
    for (let i = 0; i < 4000 && L.length < AANTAL; i++) { const u = (h2(i, zaad + 1) - .5) * 2 * LANG, v = (h2(i, zaad + 2) - .5) * 2 * SMAL, x = q.x + c * u - s * v, z = q.z + s * u + c * v, w = 1.02 - (u / LANG) ** 2 * .75 - (v / SMAL) ** 2 * .75 + (fbm(x * .17 + zaad, z * .17, 3) - .5) * 2.3, dun = fbm(x * .8 + 9, z * .8 + zaad, 2); if (w < .38 || h2(i, zaad + 3) > zacht(.38, .8, w) * (.45 + dun)) continue;
      L.push({ x, z, y: hoogte(x, z) - .03, w: zacht(.38, 1, w), h: h2(i, zaad + 5), b: h2(i, zaad + 7), t: h2(i, zaad + 8), d: h2(i, zaad + 6) * 6.283, l: h2(i, zaad + 9), r: h2(i, zaad + 4), weg: false }); } };
  /* geen lang gras op een pad, bij het vuur, op een stapel of waar iets staat of gepland is. Ook wat later aangelegd wordt, krijgt voorrang */
  const vrij = (R, o) => { if (Math.hypot(o.x - R.vuur.x, o.z - R.vuur.z) < 7) return false; const k = celVan(o.x, o.z), over = Math.hypot(celX(k) - o.x, celZ(k) - o.z); if (R.net.pad[k] || R.net.slijt[k] > .22 + .1 * over + .15 * o.r) return false;
    for (const b of R.extra) if (b.stapel && Math.hypot(o.x - b.x, o.z - b.z) < 2.6) return false; for (const p of R.plannen) if (!p.vernield && p.soort !== 'klieven' && !p.op && p.vorm && (isLijn(p) ? langs(p.vorm.punten, 1).some(([x, z]) => Math.hypot(o.x - x, o.z - z) < 1.1) : vanRand(p, o.x, o.z) < .8)) return false; return true; };
  /* Oogsttijd: hoog, en steeds dorder. Daarna ligt wat overblijft plat en verdwijnt het, vóór de storm; stoppels groeien weer dicht. Buiten die twee seizoenen: niets */
  return function teken(R, t) { const q = R.extra?.find(b => b.id === 'gras'), u = R.fase === 'plannen' ? 0 : R.t || 0, na = R.sz === 2 ? zacht(0, .45, u) : 0, aan = !!q && (R.sz === 1 || R.sz === 2 && !R.stormGeweest && na < 1); if (m.visible !== aan) { m.visible = aan; if (KERN.ren?.shadowMap) KERN.ren.shadowMap.needsUpdate = true; KERN.vuil = true; } if (!aan) return;
    if (plek !== q.x + ',' + q.z) { plek = q.x + ',' + q.z; zaaiPlek(q); vast = -9; g.boundingSphere.center.set(q.x, hoogte(q.x, q.z), q.z); }
    if (Math.abs(t - vast) > 2) { vast = t; for (const o of L) o.weg = !vrij(R, o); }
    let weg = 0; for (let i = 0; i < L.length; i++) if (L[i].weg) weg = (weg * 31 + i + 1) | 0; const deel = klem((q.rest - 36) / 24, 0, 1), droog = R.sz === 2 ? 1 : zacht(.1, 1, u) * .6, k = [plek, weg, Math.round(deel * 60), Math.round(droog * 12), Math.round(na * 24)].join(); if (k === sleutel) return; sleutel = k;
    const dx = R.vuur.x - q.x, dz = R.vuur.z - q.z, l = Math.hypot(dx, dz) || 1, plat = R.sz === 2 ? 1 : 0; let n = 0; for (const o of L) { if (o.weg || na > .35 + .65 * o.r) continue;
      const voor = .5 + .5 * ((o.x - q.x) * dx + (o.z - q.z) * dz) / l / (SMAL * 1.4) + (o.r - .5) * .12 /* 1 = kant van het vuur */, gemaaid = deel < 1 && voor > deel, h = gemaaid ? .13 + .07 * o.h : (.42 + .5 * o.h) * (.5 + .5 * o.w) * (1 - .5 * plat);
      iP.setXYZW(n, o.x, o.y, o.z, o.d); iM.setXYZW(n++, gemaaid ? .75 : .75 + .4 * o.b, h * (1 - .7 * na), o.t, gemaaid ? 0 : o.l + 1.6 * plat); }
    g.instanceCount = n; iP.needsUpdate = iM.needsUpdate = true; for (const [c, i] of [[uV, 0], [uT, 1]]) c.value.copy(KLEUR[0][i]).lerp(KLEUR[1][i], droog); if (KERN.ren?.shadowMap) KERN.ren.shadowMap.needsUpdate = true; KERN.vuil = true; }; }
