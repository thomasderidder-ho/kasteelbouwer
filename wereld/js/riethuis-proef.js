/* Kasteelbouwer – proefpagina: varianten van de rieten woning naast elkaar op een steile helling, in grijs of materiaal.
   ?v=A|B|C|ombouw|ruine&cam=dal|kop|boven|rug&stof=1 */
import * as THREE from 'three';
import { rietHuis, dakVan, VORM } from './riethuis.js';
import { Vlakken, vul } from './nederzetting-vlak.js';
const q = new URLSearchParams(location.search), v = q.get('v') || 'B', cam = q.get('cam') || 'dal', stof = q.has('stof'), HEL = +(q.get('helling') || .42);
const LIJST = { A: [['A']], B: [['B']], C: [['C']], ombouw: [['B', 0], ['B', .5], ['B', 1]], ruine: [['C', 0, { links: 2.6, rechts: 1.4 }]], hout: [['C', 0]], rij: [['C', .5], ['B', 0], ['C', 0, { links: 1.8, rechts: 1.8 }]] }[v];
const KL = { riet: ['#c2beb4', '#b79a62'], hout: ['#6f6c67', '#6b5038'], steen: ['#a39f97', '#a5937a'], leem: ['#c9c6bf', '#c9ad84'], grond: ['#a8a69c', '#8f9468'], mens: ['#8d4a3a', '#8d4a3a'] };
const GR = { riet: 'riet', nokrol: 'riet', sokkel: 'steen', rugmuur: 'steen', ruine: 'steen', muur: 'steen', schouw: 'steen', deksteen: 'steen', schouwsteen: 'steen', haard: 'steen', plaatsteen: 'steen', keer: 'steen', wand: 'leem', mens: 'mens' };
const sc = new THREE.Scene(); sc.background = new THREE.Color('#cdd5d8'); sc.add(new THREE.HemisphereLight('#e8eef2', '#8b8272', 1.5));
const zon = new THREE.DirectionalLight('#fff1dc', 2.6); zon.position.set(-14, 17, -13); zon.castShadow = true; zon.shadow.mapSize.set(4096, 4096); Object.assign(zon.shadow.camera, { left: -20, right: 20, top: 16, bottom: -16, near: 1, far: 60 }); zon.shadow.bias = -.0006; zon.shadow.normalBias = .03; sc.add(zon);
const geo = new Vlakken(), huizen = []; let x = 0;
for (const [naam, omzet = 0, ruine] of LIJST) { const m = { ...VORM[naam] }, br = m.L + (m.portaal || 0) + 3.2; if (huizen.length) x += br / 2; const berg = m.vorm === 'rug' ? 2.0 : 0; const g = { id: huizen.length + 1, x, z: 0, hoek: 0, zaad: 3 + huizen.length, m, omzet, ruine, vloer: 0 }; g.peil = -.25; g.berg = berg; huizen.push(g); x += br / 2; }
const x0 = -9, x1 = x + 5;
// terrein: helling met per huis een ingesneden bouwplaats; het erf ligt 3,2 m voor het huis op hetzelfde peil, met een keermuurtje
// terrassen van ongeveer 7 m diep met keermuren van 3,1 m, zoals op het steile proefterrein; ertussen loopt de grond licht op
const ERF = 2.6, KM = +(q.get('keer') || 3.1), gr1 = Math.max(...huizen.map(g => g.m.vorm === 'rug' ? g.m.B / 2 + .02 : g.m.B / 2 + 1.2)), gr0 = Math.min(...huizen.map(g => -g.m.B / 2 - (g.m.loggia || 0) - ERF)), nat = (X, Z) => { const w = .1 * Math.sin(X * .5 + Z * .3), d = gr1 - gr0; return Z >= gr1 ? KM - .25 + .12 * (Z - gr1) + Math.floor((Z - gr1) / d) * (KM - .8) + w : Z >= gr0 ? -.25 + .02 * (Z - gr0) + w * .3 : -KM + .1 * (Z - gr0) + w; }, achter = () => gr1;
const voor = () => gr0, vlak = (X, Z) => { for (const g of huizen) if (X > g.x - g.m.L / 2 - 1.4 && X < g.x + g.m.L / 2 + (g.m.portaal || 0) + 1.6 && Z > voor(g) && Z < achter(g)) return g; };
const H = (X, Z) => { const g = vlak(X, Z); return g ? g.peil : nat(X, Z); };
const xs = new Set(), zs = new Set(); for (let i = x0 - 14; i <= x1 + 14; i += .6) xs.add(i); for (let j = -16; j <= 22; j += .6) zs.add(j); for (const g of huizen) { for (const e of [-.02, .02]) { xs.add(g.x - g.m.L / 2 - 1.4 + e); xs.add(g.x + g.m.L / 2 + (g.m.portaal || 0) + 1.6 + e); zs.add(voor(g) + e); zs.add(achter(g) + e); } }
const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Z.length; j++) (geo.groep.grond ||= []).push([[X[i], H(X[i], Z[j]), Z[j]], [X[i], H(X[i], Z[j + 1]), Z[j + 1]], [X[i + 1], H(X[i + 1], Z[j + 1]), Z[j + 1]], [X[i + 1], H(X[i + 1], Z[j]), Z[j]]]);
const K = s => ({ c: GR[s.rol] || 'hout', m: 0 });
for (const g of huizen) { const st = rietHuis(g, { peil: g.peil }), a = g.x - g.m.L / 2 - 1.4, b = g.x + g.m.L / 2 + (g.m.portaal || 0) + 1.6;
  const keer = (p, r, y0, y1) => st.push({ t: 'paneel', rol: 'keer', fase: 1, orde: 0, a: p, b: r, d: .5, onder: [[0, y0], [Math.hypot(r[0] - p[0], r[1] - p[1]), y0]], boven: [[0, y1], [Math.hypot(r[0] - p[0], r[1] - p[1]), y1]].map((w, i) => [w[0], Array.isArray(y1) ? y1[i] : y1]), gaten: [] });
  keer([x0 - 14, voor(g) + .1], [x1 + 14, voor(g) + .1], -KM - .8, g.peil + .1);
  const L = g.m.L / 2, ys = g.peil - .3, yt = KM - .1, vorige = huizen[g.id - 2], links = vorige ? vorige.x + vorige.m.L / 2 + (vorige.m.portaal || 0) + .3 : x0 - 14;
  if (g.m.vorm !== 'rug') keer([x0 - 14, gr1], [x1 + 14, gr1], ys, yt); else { keer([links, gr1], [g.x - L - .3, gr1], ys, yt); if (g === huizen[huizen.length - 1]) keer([g.x + L + (g.m.portaal || 0) + .3, gr1], [x1 + 14, gr1], ys, yt); }
  for (const [u, w] of [[g.m.L * .28, voor(g) + 1.3]]) { const k = g.x + u; st.push({ t: 'balk', rol: 'mens', fase: 0, orde: 0, a: [k, g.peil, w], b: [k, g.peil + 1.42, w], w: .36, h: .24 }, { t: 'kruin', rol: 'mens', fase: 0, orde: 0, c: [k, g.peil + 1.56, w], r: .13, klein: 1 }); }
  vul(geo, st, K); }
for (const k in geo.groep) { const Q = geo.groep[k], pos = new Float32Array(Q.length * 18); let i = 0; for (const [a, b, c, d] of Q) for (const p of [a, b, c, a, c, d]) { pos[i++] = p[0]; pos[i++] = p[1]; pos[i++] = p[2]; } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.computeVertexNormals(); const m = new THREE.Mesh(G, new THREE.MeshLambertMaterial({ color: KL[k][stof ? 1 : 0], side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; sc.add(m); }
const c = new THREE.PerspectiveCamera(q.get('fov') || 38, innerWidth / innerHeight, .1, 200), mx = (huizen[0].x + huizen[huizen.length - 1].x) / 2, br = huizen.length > 1 ? 2.1 : 1, g0 = huizen[0];
const S = { dal: [[mx + 6.5 * br, 3.4, -13 * br], [mx, 1.5, -.6]], kop: [[mx + 10.5, 1.5, -3.6], [mx + .6, 1.7, -.5]], boven: [[mx + 9 * br, 11 * br, -12 * br], [mx, 1.2, 0]], rug: [[mx - 8 * br, 7.4, 9 * br], [mx, 2.6, 0]], oog: [[mx + 3.2, 1.35, voor(g0) + .4], [mx - .3, 1.5, 0]] }[cam];
c.position.set(...S[0]); c.lookAt(...S[1]); const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; document.body.append(r.domElement); r.render(sc, c); window.__klaar = true;
