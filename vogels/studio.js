/* Een stil stukje landschap voor één vogel: licht, een zitplaats die bij de soort past en een onscherpe verte.
   Tekent met de vogelcode van het spel (kern/js/jaar1/vogels). */
import * as THREE from 'three';
import { U } from '../kern/js/stof.js';
import { bouwVogel } from '../kern/js/jaar1/vogels/vorm.js';
import { maakVeren, maakNet } from '../kern/js/jaar1/vogels/veren.js';
import { zetHouding, staHoog, nieuw, slag, zweef } from '../kern/js/jaar1/vogels/houding.js';
import { maakVogel } from '../kern/js/jaar1/vogels/vlucht.js';
import { maakPlek } from './plek.js';
export function maakStudio(canvas, SOORTEN) {
  const ren = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.toneMapping = THREE.LinearToneMapping; ren.toneMappingExposure = .8;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 4 / 3, .02, 400), zon = new THREE.DirectionalLight('#fff0d8', 3.1), lucht = new THREE.HemisphereLight('#d9e2ea', '#a39a80', 1.9); sc.add(zon, zon.target, lucht); zon.castShadow = true; zon.shadow.mapSize.set(2048, 2048); zon.shadow.bias = -.0004; zon.shadow.radius = 3;
  U.uZon.value.set(.5, .68, .54).normalize(); const veren = maakVeren(4), netten = {}, plek = maakPlek(sc, U);
  const net = (s, f) => netten[s + f] ??= (() => { const n = maakNet(bouwVogel(SOORTEN[s], f), (netten[s] ??= veren.stof(SOORTEN[s])), veren.schaduw, 4); n.visible = false; sc.add(n); return n; })();
  let nu = null, oog = { x: 0, y: 0, z: 0, az: .6, el: .12, r: 1 }, sil = false;
  function kijk() { const c = Math.cos(oog.el); cam.position.set(oog.x + Math.sin(oog.az) * c * oog.r, oog.y + Math.sin(oog.el) * oog.r, oog.z + Math.cos(oog.az) * c * oog.r); cam.near = oog.r * .05; cam.far = 600; cam.lookAt(oog.x, oog.y, oog.z); cam.updateProjectionMatrix(); }
  function licht(x, y, z, r) { zon.position.copy(U.uZon.value).multiplyScalar(r * 6).add(zon.target.position.set(x, y, z)); const c = zon.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = r * 2; c.far = r * 12; c.updateProjectionMatrix(); zon.shadow.normalBias = r * .004; }
  function teken(s, P, h, maat, f = 0) { for (const k in netten) if (netten[k].isMesh) netten[k].visible = false; zetHouding(veren.data, 0, P, h, maat); veren.tabel.needsUpdate = true; const n = net(s, f); n.visible = true; n.geometry.instanceCount = 1; n.userData.lijst.setXY(0, 0, 1); n.userData.lijst.needsUpdate = true; kijk(); ren.render(sc, cam); }
  const lang = P => (P.lijf.at(-1)[0] - P.lijf[0][0] + P.staart.lang * .6) * (P.maat ?? 1);
  /* waar de vogel hangt, staat of drijft op deze plek */
  function zitOp(h, P, s, w, y0) { h.x = 0; h.stam = 0; if (w === 'stam') { const t = P.stam ?? 1; h.stam = 1.5 * t; h.x = -staHoog(P, h.kantel, s) * t; h.y = 1; plek.los.position.y = 1; return; } plek.los.position.y = 0; if (w === 'zwem') { h.been = 0; h.kantel = P.stand.zwem ?? .04; h.y = (P.drijf ?? 0) * s + .035 * s; return; } h.y = y0 + staHoog(P, h.kantel, s); }
  /* één vaste houding, voor proefbeelden */
  function proef(o) {
    const P = SOORTEN[o.soort], s = P.maat ?? 1, L = lang(P), h = Object.assign(nieuw(), { nek: P.stand.nek, kantel: P.stand.kantel, kopK: P.stand.kop ?? 0, staartK: P.stand.staart ?? .02, kort: 1 }), doe = o.doe ?? 'zit'; let y = 0;
    if (doe === 'slag') { h.vouw = 0; h.been = 0; h.nek = 0; h.kort = 0; h.kantel = .05; h.staartK = 0; h.waaier = o.waaier ?? .2; slag(h, o.f ?? 0, o.A ?? .7); y = 1; } else if (doe === 'zweef') { h.vouw = 0; h.been = 0; h.nek = 0; h.kort = 0; h.kantel = .03; h.staartK = 0; h.waaier = o.waaier ?? .5; zweef(h); y = 1; }
    else { const w = o.plek ?? P.zit ?? 'tak', y0 = plek.zet(w, P, s, U); zitOp(h, P, s, w, y0); if (doe === 'zing') Object.assign(h, { bek: 1, nek: h.nek + .25, kopK: .3, kort: .3 }); }
    if (y) { h.y = 1; plek.zet('lucht', P, s, U); } Object.assign(h, o.h); const W = Math.max(L, o.lang ?? 0); Object.assign(oog, { x: o.x ?? h.x * .5, z: 0, y: h.y + (o.y ?? 0) * L, az: o.az ?? .5, el: o.el ?? .08, r: (o.r ?? (y ? 6.4 : 3.6)) * W }); if (o.kop) { zetHouding(veren.data, 0, P, h, s); const d = veren.data, b = 3 * 8, q = new THREE.Quaternion(d[b], d[b + 1], d[b + 2], d[b + 3]), v = new THREE.Vector3(P.oog[0], P.oog[1], 0).multiplyScalar(d[b + 7]).applyQuaternion(q); Object.assign(oog, { x: v.x + d[b + 4], y: v.y + d[b + 5], z: v.z + d[b + 6], r: (P.K ?? .04) * s * (o.r ?? 13) }); } licht(0, h.y, 0, L * 2); plek.sil?.(o.sil); teken(o.soort, P, h, s, o.fijn ?? 0);
  }
  /* hoogstens vier grote modellen in het geheugen houden */ const orde = [];
  function ruim(s) { const i = orde.indexOf(s); if (i >= 0) orde.splice(i, 1); orde.push(s); while (orde.length > 4) { const w = orde.shift(); for (const f of [0, 1, 2]) if (netten[w + f]) { sc.remove(netten[w + f]); netten[w + f].geometry.dispose(); delete netten[w + f]; } } }
  return { ruim, zitOp, ren, sc, cam, oog, zon, lucht, plek, veren, net, teken, proef, licht, kijk, lang, maat(b, h, d) { ren.setPixelRatio(d); ren.setSize(b, h, false); cam.aspect = b / h; }, get nu() { return nu; } };
}
