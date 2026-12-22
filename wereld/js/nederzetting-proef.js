/* Kasteelbouwer – proefpagina van de nederzetting: laag per laag, met vaste camerastandpunten (overzicht, silhouet, erf, dichtbij, pad). */
import * as THREE from 'three';
import * as V from './render.js';
import { maakWereldBeeld } from './beeld.js';
import { K } from './world.js';
const q = new URLSearchParams(location.search), seed = +(q.get('seed') || 11), v = q.get('v') || '';
const B = maakWereldBeeld({ seed, natuur: true, ui: false, canvas: document.getElementById('c'), uitsnede: { soort: 'bouwgrond', breed: 44, diep: 44 }, lopers: 20 });
const S = { laag: +(q.get('laag') || 6), erven: +(q.get('erven') || 7), jaar: +(q.get('jaar') || 8), zaad: +(q.get('zaad') || 1), wind: +(q.get('wind') || -100) };
let N, NB, ned, plan, verstopt = [];
const GRIJS = { grond: new THREE.MeshLambertMaterial({ color: 0x77777a }), werk: new THREE.MeshLambertMaterial({ color: 0x9c9a96 }) };
async function laad(tag) { N = await import('./nederzetting.js' + (tag ? '?' + tag : '')); NB = await import('./nederzetting-beeld.js' + (tag ? '?' + tag : '')); }
function bouw(o = {}) {
  Object.assign(S, o); const W = B.W, c0 = B.uitsnede.cel;
  if (!W.bomen0) W.bomen0 = W.trees.slice();
  const vrij = (x, z) => { const c = B.celOp(x, z); return c >= 0 && W.uitsnede[c] && ![K.ZEE, K.RIVIER, K.ROTS, K.STRAND, K.HUIS, K.FORT].includes(W.kind[c]); };
  const hoogte = (x, z) => B.hoogteOp(x, z);
  plan = N.planNederzetting({ hoogte, vrij, midden: [W.cx(c0) + (S.dx || 0), W.cz(c0) + (S.dz || 0)], wind: S.wind * Math.PI / 180, zaad: S.zaad, erven: S.erven, jaar: S.jaar });
  ned?.weg(); ned?.groep.removeFromParent();
  const grijs = S.laag < 5; ned = NB.maakNederzetting({ THREE, V, scene: B.scene, mat: grijs ? GRIJS.werk : B.scene.getObjectByName('bouwplaatsen').parent.children.find(o => o.userData?.pick === 'fort' || o.userData?.kind === 'fort')?.material, hoogte });
  ned.zet(plan, S.stand != null ? { stand: g => typeof S.stand === 'object' ? (S.stand[g.id] ?? 99) : S.stand } : {});
  // effen grijs: alleen het land zelf blijft staan
  for (const f of verstopt) f(); verstopt = [];
  if (grijs) { const wereld = ned.groep.parent; for (const top of [...B.scene.children]) if (top !== ned.groep && !top.isLight && top.children?.length > 8) for (const o of top.children) { const terrein = o.userData?.tegels && [...(o.userData.tegels.values?.() || [])][0]?.geometry.attributes.col2; if (terrein) { for (const m of o.children) { const oud = m.material; m.material = GRIJS.grond; verstopt.push(() => { m.material = oud; }); } } else if (o.visible && !o.isLight) { o.visible = false; verstopt.push(() => { o.visible = true; }); } } }
  window.__plan = plan; window.__N = N; return { gebouwen: plan.gebouwen.length, erven: plan.erven.length, tris: ned.tris() };
}
// vaste standpunten; hoogte telt vanaf de grond ter plaatse
const CAM = {
  overzicht: () => { const [x, z] = plan.lijn[plan.i0]; return { van: [x + 34, 27, z + 40], naar: [x, 0, z] }; },
  boven: () => { const [x, z] = plan.lijn[plan.i0]; return { van: [x + .1, 82, z + 12], naar: [x, 0, z] }; },
  silhouet: () => { const [x, z] = plan.lijn[plan.i0]; return { van: [x + 12, 2.6, z + 52], naar: [x, 3, z] }; },
  erf: (k = 0) => { const e = plan.erven[k], g = plan.gebouwen.find(g => g.id === e.hoofd), p = N.voorDeur(g, 7.5), d = N.naarWereld(g, 0, 0); return { van: [p[0] + (d[1] - p[1]) * .35, 1.65, p[1] - (d[0] - p[0]) * .35], naar: [d[0], 1.7, d[1]] }; },
  pad: () => { const L = plan.pad, a = L[3], b = L[Math.min(L.length - 1, 22)]; return { van: [a[0], 1.65, a[1]], naar: [b[0], 1.6, b[1]] }; },
  dichtbij: (k = 0) => { const g = plan.gebouwen[k], o = N.omtrek(g), p = N.naarWereld(g, o.u1 + 3.4, (g.id % 2 ? 1 : -1) * 4.2), d = N.naarWereld(g, o.u1 - 1.5, 0); return { van: [p[0], 1.65, p[1]], naar: [d[0], 1.5, d[1]] }; },
};
const zetCam = (naam, ...x) => { const c = typeof naam === 'string' ? CAM[naam](...x) : naam, h = (x, z) => { const y = B.hoogteOp(x, z); return y; }; B.controls.minDistance = .1; B.controls.maxPolarAngle = 3; B.controls.target.set(c.naar[0], h(c.naar[0], c.naar[2] ?? c.naar[1]) + 0, c.naar[2]); B.camera.position.set(c.van[0], h(c.van[0], c.van[2]) + c.van[1], c.van[2]); B.controls.target.y += c.naar[1]; B.camera.near = .1; B.camera.updateProjectionMatrix(); B.controls.update(); };
window.__ned = { laad, bouw, zetCam, CAM, S, B, get plan() { return plan; }, get ned() { return ned; } };
B.klaar.then(async () => { await laad(v); B.zetTijd({ uur: 15.2, seizoen: 1 }); bouw(); zetCam('overzicht'); window.__nedKlaar = true; });
