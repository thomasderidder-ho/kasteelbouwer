/* Kasteelbouwer – proefpagina hellingdorp: het dorp in effen grijs op het echte terrein van een eiland, met vaste camera's.
   ?seed= eiland, ?plek=x,z, ?n= aantal huizen, ?zaad= toeval van het dorp. */
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { generateWorld } from './world.js';
import { maakPlan, volgorde, vulDorp, MOD, S } from './hellingdorp.js';
import { bouwVlakken, hemel } from './hellingdorp-beeld.js';
import { cameras } from './hellingdorp-camera.js';

const q = new URLSearchParams(location.search), seed = +(q.get('seed') || 12), n0 = +(q.get('n') || 34), zaad = +(q.get('zaad') || 1), plek = (q.get('plek') || '399,163').split(',').map(Number);
const W = generateWorld(seed, { natuur: true });
// gladde hoogte: het doorlopende reliëf van het eiland, gemiddeld over enkele meters
export const hoogte = (x, z) => { let s = 0, w = 0; const r0 = Math.round(z / (3 * Math.sqrt(3) / 2)), c0 = Math.round(x / 3); for (let r = r0 - 3; r <= r0 + 3; r++) for (let c = c0 - 3; c <= c0 + 3; c++) { if (r < 0 || c < 0 || r >= W.H || c >= W.W) continue; const i = r * W.W + c, d2 = (W.cx(i) - x) ** 2 + (W.cz(i) - z) ** 2, g = Math.exp(-d2 / 16); s += g * W.hm[i]; w += g; } return w ? s / w : -3; };
const plan = maakPlan({ hoogte, midden: plek, seed: seed * 100 + zaad });
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xcfd3d4); scene.fog = new THREE.Fog(0xcfd3d4, 150, 700);
const cam = new THREE.PerspectiveCamera(40, 1, .1, 2000), ctl = new MapControls(cam, renderer.domElement); ctl.maxPolarAngle = 1.5;
const hemi = new THREE.HemisphereLight(0xdfe7ee, 0x9a9184, 1.5), zon = new THREE.DirectionalLight(0xfff1dd, 2.7); zon.castShadow = true; zon.shadow.mapSize.set(4096, 4096); zon.shadow.bias = -.0004; zon.shadow.normalBias = .02;
const sc = zon.shadow.camera; sc.left = sc.bottom = -62; sc.right = sc.top = 62; sc.far = 260; scene.add(hemi, zon, zon.target);
const KL = { massa: 0xd6d3cc, dak: 0xc9c5bc, vloer: 0xaaa69d, aarde: 0x8d8475, keermuur: 0x9d978b, land: 0x99937f, hout: 0x5b5148, donker: 0x3a3733 };
const dorp = new THREE.Group(), rond = new THREE.Group(); scene.add(dorp, rond);
// normalen: vlakken die minder dan ~25° verschillen delen hun normaal (een zacht geknikte muur leest als één muur)
function zacht(g) { g.computeVertexNormals(); const P = g.attributes.position.array, N = g.attributes.normal.array, M = new Map(), n = P.length / 3, F = N.slice(); for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 50) + ',' + Math.round(P[i * 3 + 1] * 50) + ',' + Math.round(P[i * 3 + 2] * 50); (M.get(k) || M.set(k, []).get(k)).push(i); }
  for (const l of M.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (F[i * 3] * F[j * 3] + F[i * 3 + 1] * F[j * 3 + 1] + F[i * 3 + 2] * F[j * 3 + 2] > .9) { x += F[j * 3]; y += F[j * 3 + 1]; z += F[j * 3 + 2]; } const L = Math.hypot(x, y, z) || 1; N[i * 3] = x / L; N[i * 3 + 1] = y / L; N[i * 3 + 2] = z / L; } }
function mesh(vl, kl, D2 = null) { const p = new Float32Array(vl.length * 18); let k = 0; for (const [A, B, C, D] of vl) for (const v of [A, B, C, A, C, D]) { p[k++] = v[0]; p[k++] = v[1]; p[k++] = v[2]; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); if (D2) { const c = new Float32Array(p.length), K = new THREE.Color(kl); let q2 = 0; for (const Q of vl) { const o = hemel(D2, Q[0], Q[1], Q[2], Q[3]); for (const i of [0, 1, 2, 0, 2, 3]) { const f = .3 + .7 * o[i]; c[q2++] = K.r * f; c[q2++] = K.g * f; c[q2++] = K.b * f; } } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); } zacht(g); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: D2 ? 0xffffff : kl, vertexColors: !!D2, side: q.has('dubbel') ? THREE.DoubleSide : THREE.FrontSide, shadowSide: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m; }
// het land buiten het rooster (grof) en de zee
{ const vl = [], R0 = 280, st = 6, H0 = plan.as[plan.as.length >> 1].h, inR = (x, z) => { const dx = x - plek[0], dz = z - plek[1], b = dx * Math.cos(H0) + dz * Math.sin(H0), l = dx * Math.sin(H0) - dz * Math.cos(H0); return Math.abs(b) < plan.nv * MOD / 2 - 7 && Math.abs(l) < plan.nu * MOD / 2 - 7; }; for (let x = -R0; x < R0; x += st) for (let z = -R0; z < R0; z += st) { const X = plek[0] + x, Z = plek[1] + z, h = (a, b) => [a, hoogte(a, b) - (inR(a, b) ? 4 : 0), b]; vl.push([h(X, Z), h(X, Z + st), h(X + st, Z + st), h(X + st, Z)]); } rond.add(mesh(vl, KL.land));
  const zee = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x71808a })); zee.position.set(plek[0], .1, plek[1]); rond.add(zee); }
let D = null, n = n0;
export function toon(aantal, jaar = null) { n = aantal; for (const m of [...dorp.children]) { dorp.remove(m); m.geometry.dispose(); }
  const vg = volgorde(plan, n); D = vulDorp(plan, vg.map((k, i) => ({ kavel: k, stadium: q.has('groei') ? Math.min(2, Math.floor((n - i) / 5)) : 2 })));
  const G = bouwVlakken(D); let tri = 0; for (const [g, vl] of Object.entries(G)) { dorp.add(mesh(vl, KL[g] ?? 0xff00ff, D)); tri += vl.length * 2; } window.__D = D; window.__info = { huizen: vg.length, tri, per: Object.fromEntries(Object.entries(G).map(([k, v]) => [k, v.length * 2])), helling: plan.helling, pitch: plan.pitch, dL: plan.dL }; teken(); }
let C = null; export function kijk(naam) { const c = C[naam]; cam.fov = c.fov || 40; cam.position.set(...c.van); ctl.target.set(...c.naar); cam.lookAt(...c.naar); cam.updateProjectionMatrix(); teken(); }
function maat() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
function teken() { zon.target.position.set(plek[0], plan.L0, plek[1]); const h = plan.as[plan.nu / 16].h, zh = h + Math.PI + 1.0; zon.position.set(plek[0] + Math.cos(zh) * 85, plan.L0 + 88, plek[1] + Math.sin(zh) * 85); renderer.render(scene, cam); }
maat(); toon(n); C = cameras(D, hoogte); kijk(q.get('cam') || 'overzicht');
const b = document.getElementById('b'); if (!q.has('kaal')) { for (const k of Object.keys(C)) { const e = document.createElement('button'); e.textContent = k; e.onclick = () => { kijk(k); }; b.append(e); } const l = document.createElement('label'), i = document.createElement('input'); Object.assign(i, { type: 'range', min: 1, max: 60, value: n }); i.oninput = () => toon(+i.value); l.append('Huizen ', i); b.append(l); }
addEventListener('resize', () => { maat(); teken(); }); ctl.addEventListener('change', teken); window.__kijk = kijk; window.__toon = toon; window.__C = C; window.__klaar = true;
