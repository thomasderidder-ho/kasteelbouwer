/* Voorstel voor de vlieger van de kinderen: twee twijgen kruislings gebonden, een lap van een oud hemd met zoom en verstelstuk,
   een toom van twee touwtjes, een gespannen koord naar een klos in de hand en een staart met geknoopte lapjes. Enkel hier getoond. */
import * as THREE from 'three';
import { hoogte } from '../../ronde/js/land.js';
const h2 = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
export const VL = { hoog: .95, breed: .8, kruis: .3, staart: 4.6 };          // ruggengraat, dwarslat, plaats van het kruis (deel van boven), staart: in meter
const boven = VL.hoog * VL.kruis, onder = -VL.hoog * (1 - VL.kruis), half = VL.breed / 2;
/* het doek: grof linnen, een naad in het midden, een verstelstuk, een genaaide zoom */
function doekBeeld() {
  const c = document.createElement('canvas'), n = 512; c.width = c.height = n; const g = c.getContext('2d'), X = x => (x / VL.breed + .5) * n, Y = y => (boven - y) / VL.hoog * n;
  g.fillStyle = '#d8c9a6'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < n; i += 3) { g.fillStyle = `rgba(90,70,40,${.05 + .1 * h2(i, 1)})`; g.fillRect(i, 0, 1, n); g.fillStyle = `rgba(255,246,220,${.05 + .12 * h2(i, 2)})`; g.fillRect(0, i, n, 1); }
  for (let i = 0; i < 26; i++) { const r = 20 + 60 * h2(i, 5), x = n * h2(i, 3), y = n * h2(i, 4), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(120,92,54,.13)'); q.addColorStop(1, 'rgba(120,92,54,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const steek = (P, dicht) => { g.strokeStyle = '#6d5233'; g.lineWidth = 2.4; g.setLineDash([7, 6]); g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (dicht) g.closePath(); g.stroke(); g.setLineDash([]); };
  g.fillStyle = 'rgba(96,120,132,.72)'; g.beginPath(); [[.05, -.1], [.19, -.07], [.16, -.27], [.03, -.25]].forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.fill(); steek([[.058, -.108], [.18, -.08], [.153, -.26], [.038, -.242]].map(([x, y]) => [X(x), Y(y)]), true);
  g.strokeStyle = 'rgba(100,78,46,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(-.12), Y(.2)); g.lineTo(X(-.1), Y(-.45)); g.stroke(); steek([[X(-.105), Y(.18)], [X(-.085), Y(-.44)]]);
  const k = .9, R = [[0, boven * .86], [half * .88, 0], [0, onder * .92], [-half * .88, 0]]; steek(R.map(([x, y]) => [X(x), Y(y)]), true);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const bol = (x, y) => { const a = Math.abs(x) / half, v = y > 0 ? y / boven : y / onder, r = Math.max(0, 1 - a - v); return -.07 * a * a - .16 * r * Math.min(1, a * 3.2) * Math.min(1, v * 3 + .15); };   // dwarslat staat gebogen, de vier velden bollen naar achter
function doek() {
  const n = 12, P = [], UV = [], I = []; for (const s of [1, -1]) for (const k of [1, -1]) { const b = P.length / 3, e = k > 0 ? boven : onder; for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const x = s * i / n * half, y = j / n * e; P.push(x, y, bol(x, y)); UV.push(x / VL.breed + .5, 1 - (boven - y) / VL.hoog); }
    const w = (i, j) => b + i * (n + 1) - i * (i - 1) / 2 + j; for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { I.push(w(i, j), w(i + 1, j), w(i, j + 1)); if (j < n - i - 1) I.push(w(i + 1, j), w(i + 1, j + 1), w(i, j + 1)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* een koord dat elk beeld een nieuwe vorm krijgt: een dun buisje van vier zijden */
function koord(n, r, stof) { const g = new THREE.BufferGeometry(), a = new Float32Array((n + 1) * 12), I = []; g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(a.length), 3)); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const p = i * 4 + k, q = i * 4 + (k + 1) % 4; I.push(p, p + 4, q, q, p + 4, q + 4); } g.setIndex(I); const m = new THREE.Mesh(g, stof); m.frustumCulled = false; m.castShadow = true;
  const d = V(), u = V(), w = V(), y = V(0, 1, 0), N = g.attributes.normal.array; m.leg = P => { for (let i = 0; i <= n; i++) { d.subVectors(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]).normalize(); u.crossVectors(d, Math.abs(d.y) > .95 ? V(1, 0, 0) : y).normalize(); w.crossVectors(d, u); for (let k = 0; k < 4; k++) { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k], o = (i * 4 + k) * 3; for (const [j, e] of ['x', 'y', 'z'].entries()) { const nn = u[e] * c + w[e] * s; N[o + j] = nn; a[o + j] = P[i][e] + nn * r; } } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; }; return m; }

export function maakVlieger(sc) {
  const alles = new THREE.Group(), kite = new THREE.Group(), L = (color, o = {}) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, ...o }), hout = L('#7d5f3e'), touw = L('#b59a68'); alles.visible = false; sc.add(alles); alles.add(kite);
  const lap = new THREE.Mesh(doek(), L('#ffffff', { map: doekBeeld() })); lap.castShadow = lap.receiveShadow = true; kite.add(lap);
  const tak = (P, r0, r1, z) => { const c = new THREE.CatmullRomCurve3(P), g = new THREE.TubeGeometry(c, 14, 1, 6), a = g.attributes.position, q = V(); for (let i = 0; i < a.count; i++) { const ring = Math.floor(i / 7), m = c.getPointAt(ring / 14), r = (r0 + (r1 - r0) * ring / 14) * (.86 + .3 * h2(ring, z)); q.fromBufferAttribute(a, i).sub(m).multiplyScalar(r).add(m); a.setXYZ(i, q.x, q.y, q.z); } const m = new THREE.Mesh(g, hout); m.castShadow = true; kite.add(m); };
  tak([V(.006, boven + .03, -.012), V(-.008, .1, -.016), V(.008, -.3, -.016), V(0, onder - .03, -.012)], .009, .0065, 1);
  tak([-1, -.5, 0, .5, 1].map((k, i) => V(k * (half + .025), .006 * (i % 2), -.07 * k * k - .028)), .0085, .006, 2);
  const kn = new THREE.Mesh(new THREE.TorusKnotGeometry(.014, .005, 40, 5, 2, 3), touw); kn.position.set(0, 0, -.026); kite.add(kn);
  for (const [x, y, z] of [[0, boven, -.012], [0, onder, -.012], [half, 0, -.09], [-half, 0, -.09]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(.011, .005, 5, 9), touw); m.position.set(x, y, z); if (x) m.rotation.y = Math.PI / 2; else m.rotation.x = Math.PI / 2; kite.add(m); }
  /* toom: twee touwtjes van de ruggengraat naar één punt voor het doek */
  const toom = V(0, -.03, .34); for (const y of [.1, -.42]) { const m = koord(1, .0028, touw); m.leg([V(0, y, 0), toom]); kite.add(m); }
  const lijn = koord(40, .0035, touw), staart = koord(46, .004, touw); alles.add(lijn, staart);
  /* de lapjes in de staart: strikjes van drie verschillende stoffen */
  const strik = new THREE.BufferGeometry(); strik.setAttribute('position', new THREE.Float32BufferAttribute([0, .008, 0, -.12, .045, .012, -.105, -.04, -.01, 0, -.008, 0, -.12, .045, .012, 0, .008, 0, 0, .008, 0, .1, -.05, .014, .125, .03, -.012, 0, -.008, 0, .1, -.05, .014, 0, .008, 0], 3)); strik.computeVertexNormals();
  const lapjes = ['#cbb98f', '#8b4a36', '#6f8791', '#cbb98f', '#b98f4a', '#6f8791', '#cbb98f', '#8b4a36', '#cbb98f'].map((k, i) => { const m = new THREE.Mesh(strik, L(k)); m.scale.setScalar(1.15 - i * .05); m.castShadow = true; alles.add(m); return m; });
  const klos = new THREE.Mesh(new THREE.CylinderGeometry(.013, .015, .2, 6), hout), win = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .075, 8), touw); klos.add(win); klos.rotation.z = 1.35; alles.add(klos);
  const S = { x: 0, z: 0, hoek: 0, aan: false }, k3 = V(), kop = V(), P = Array.from({ length: 41 }, () => V()), Q = Array.from({ length: 47 }, () => V());
  return { S, zet(x, z, hoek, ver, op) { Object.assign(S, { x, z, hoek, ver, op, aan: true }); }, uit() { S.aan = false; alles.visible = false; }, kite: k3,
    /* t = tijd; hand = plaats van de klos */
    beeld(t, hand) { alles.visible = S.aan; if (!S.aan) return; const s = Math.sin(S.hoek), c = Math.cos(S.hoek), zij = Math.sin(t * .62) * .5 + Math.sin(t * 1.37 + 1) * .16, op = Math.sin(t * .9) * .18; k3.set(hand.x + s * S.ver + c * zij, hoogte(S.x, S.z) + S.op + op, hand.z + c * S.ver - s * zij); klos.position.copy(hand);
      kite.position.copy(k3); kite.rotation.set(.52 + Math.sin(t * 1.1) * .06, S.hoek + Math.PI - zij * .12, -zij * .32 - Math.cos(t * .62) * .16, 'YXZ'); kite.updateMatrixWorld(true);
      kop.copy(toom).applyMatrix4(kite.matrixWorld); for (let i = 0; i <= 40; i++) { const q = i / 40; P[i].lerpVectors(hand, kop, q); P[i].y -= Math.sin(q * Math.PI) * .045 * hand.distanceTo(kop) * (1 - .3 * q); } lijn.leg(P);
      /* staart: vertrekt onderaan de ruggengraat, valt met de wind mee en golft steeds ruimer */
      const v = V(0, onder - .02, -.012).applyMatrix4(kite.matrixWorld), st = VL.staart / 46; Q[0].copy(v); for (let i = 1; i <= 46; i++) { const q = i / 46, val = .95 - .5 * q + .12 * Math.sin(t * 2.1 - q * 5), g = Math.sin(t * 2.6 - q * 7.5) * .75 * Math.min(1, q * 3), dx = s * Math.cos(val) + c * g, dz = c * Math.cos(val) - s * g, dy = -Math.sin(val), l = Math.hypot(dx, dy, dz); Q[i].set(Q[i - 1].x + dx / l * st, Q[i - 1].y + dy / l * st, Q[i - 1].z + dz / l * st); } staart.leg(Q);
      lapjes.forEach((m, i) => { const j = 5 + Math.round(i * 5); m.position.copy(Q[j]); m.lookAt(Q[Math.min(46, j + 1)]); m.rotateZ(i * 1.9 + Math.sin(t * 5 + i * 2) * .5); }); } };
}
