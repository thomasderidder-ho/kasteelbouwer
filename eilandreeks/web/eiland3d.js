/* Tekent één eiland uit data/<id>.json (hoogte in stappen van 5 cm, raster van 4 m) en data/<id>.jpg (kleur van grond en zee). Gebruikt voor de foto's in de lijst en voor het draaibare beeld. */
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.186.0/build/three.module.js';
export { T };
export const ZEE = 0x346270;
const i16 = s => new Int16Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
export async function laad(id) {
  const [d, beeld] = await Promise.all([fetch(`data/${id}.json`).then(r => r.json()), new T.TextureLoader().loadAsync(`data/${id}.jpg`)]);
  beeld.colorSpace = T.SRGBColorSpace; beeld.anisotropy = 4; const { n, cel } = d, half = n * cel / 2 - cel / 2, h = i16(d.h), s = new T.Scene(); s.background = new T.Color(ZEE);
  const zee = new T.Mesh(new T.PlaneGeometry(2 * half, 2 * half).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: beeld })); s.add(zee);
  // enkel de driehoeken die boven water komen
  const nr = new Int32Array(n * n).fill(-1), P = [], U = [], I = [], pak = k => { if (nr[k] < 0) { nr[k] = P.length / 3; const i = k % n, j = (k / n) | 0; P.push(i * cel - half, h[k] > 0 ? h[k] / 20 : -1.2, j * cel - half); U.push(i / (n - 1), 1 - j / (n - 1)); } return nr[k]; };
  for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i, b = a + 1, c = a + n, e = c + 1; if (h[a] > 0 || h[b] > 0 || h[c] > 0 || h[e] > 0) { const [p, q, r, t] = [a, b, c, e].map(pak); Math.abs(h[a] - h[e]) < Math.abs(h[b] - h[c]) ? I.push(p, r, t, p, t, q) : I.push(p, r, q, q, r, t); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const land = new T.Mesh(g, new T.MeshLambertMaterial({ map: beeld })); land.castShadow = land.receiveShadow = true; s.add(land);
  const b = i16(d.bomen), nb = b.length / 4, bol = new T.IcosahedronGeometry(1, 1).translate(0, .75, 0), boom = new T.InstancedMesh(bol, new T.MeshLambertMaterial({ color: 0xffffff }), nb), m = new T.Matrix4(), kl = new T.Color(), v = (i, q) => { const x = Math.sin(i * 12.9898 + q * 78.233) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < nb; i++) { const r = b[i * 4 + 3] / 17; m.makeScale(r * (.8 + .4 * v(i, 1)), r * (.7 + .4 * v(i, 2)), r * (.8 + .4 * v(i, 3))).setPosition(b[i * 4] / 10, b[i * 4 + 2] / 10, b[i * 4 + 1] / 10); boom.setMatrixAt(i, m); const w = .72 + .5 * v(i, 4), c = d.boomkleur; boom.setColorAt(i, kl.setRGB(c[0] * w / 255, (c[1] + 14 * v(i, 5)) * w / 255, c[2] * w / 255, T.SRGBColorSpace)); }
  boom.castShadow = boom.receiveShadow = true; s.add(boom);
  const H = d.huizen, nh = H.length / 5, muur = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), new T.MeshLambertMaterial({ color: new T.Color().setRGB(...d.muur.map(q => q / 255), T.SRGBColorSpace) }), nh), dg = new T.CylinderGeometry(.01, .72, 1, 4, 1).rotateY(Math.PI / 4).translate(0, .5, 0), dak = new T.InstancedMesh(dg, new T.MeshLambertMaterial({ color: new T.Color().setRGB(...d.dak.map(q => q / 255), T.SRGBColorSpace) }), nh), q4 = new T.Quaternion(), y = new T.Vector3(0, 1, 0);
  for (let i = 0; i < nh; i++) { const [x, z, hh, a, lagen] = H.slice(i * 5, i * 5 + 5), l = 7 + 3 * v(i, 7), b2 = 5.5, ho = lagen * 2.7; q4.setFromAxisAngle(y, -a); muur.setMatrixAt(i, m.compose(new T.Vector3(x, hh - 1.4, z), q4, new T.Vector3(l, ho + 1.4, b2))); dak.setMatrixAt(i, m.compose(new T.Vector3(x, hh + ho, z), q4, new T.Vector3(l * 1.06, 1.7, b2 * 1.1))); }
  for (const o of [muur, dak]) { o.castShadow = o.receiveShadow = true; s.add(o); }
  s.add(new T.HemisphereLight(0xdbe9f2, 0x8a7f5e, 1.55)); const zon = new T.DirectionalLight(0xffe9c4, 2.5); zon.position.set(-620, 520, 330); zon.castShadow = true; zon.shadow.mapSize.set(4096, 4096); Object.assign(zon.shadow.camera, { left: -760, right: 760, top: 560, bottom: -560, near: 1, far: 1900 }); zon.shadow.bias = -.0006; zon.shadow.normalBias = 1.6; s.add(zon);
  return { s, op: (x, z) => Math.max(0, h[Math.max(0, Math.min(n - 1, Math.round((z + half) / cel))) * n + Math.max(0, Math.min(n - 1, Math.round((x + half) / cel)))] / 20), weg() { s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); beeld.dispose(); } };
}
export const BREED = 1340;   // zoveel meter past er in de breedte van elke foto: overal gelijk
export function vasteCamera(verh) { const w = BREED / 2, c = new T.OrthographicCamera(-w, w, w / verh, -w / verh, 1, 5000), a = 26 * Math.PI / 180; c.position.set(0, Math.sin(a) * 2000, Math.cos(a) * 2000); c.lookAt(0, 20, 0); return c; }
export function teken(canvas) { const r = new T.WebGLRenderer({ canvas, antialias: true }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; return r; }
