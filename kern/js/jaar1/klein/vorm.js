/* De vorm van de kleine dieren, gebouwd uit buizen en vliezen, op ware grootte in meter. x = vooruit, y = omhoog, z = naar rechts.
   aD = [deel, kant of fase, hoe ver van het gewricht (0 tot 1), rand]: daarmee beweegt en kleurt de grafische kaart het dier (stof.js).
   deel: 0 romp, 1 poot, 2 vleugel, 3 oog, 4 keel. position2 = dezelfde punten in de sprong (kikker).
   Maten uit algemene kennis: muurhagedis ±20 cm met staart, boomkikker 4 cm, vlinder 5 cm breed, hommel 2 cm, jonge vis 6 cm. Tekening van hagedis en boomkikker vergeleken met foto's. */
import * as THREE from 'three';
export function net() {
  const P = [], K = [], D = [], I = [], C = new THREE.Color();
  const punt = (p, k, d) => { P.push(...p); C.set(k); K.push(C.r, C.g, C.b); D.push(...d); return P.length / 3 - 1; };
  return {
    P, punt, vlak: (...i) => I.push(...i),
    /* buis langs punten [x, y, z, halve hoogte, halve breedte]; kleur(u, a) met a = 0 bovenaan, 3,14 onderaan */
    buis(L, n, kleur, deel = (u) => [0, 0, 0, 0], dicht = true) { const b0 = P.length / 3, m = L.length; L.forEach(([x, y, z, h, b], i) => { const A = L[Math.max(0, i - 1)], B = L[Math.min(m - 1, i + 1)]; let tx = B[0] - A[0], ty = B[1] - A[1], tz = B[2] - A[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; let sx = -tz, sz = tx, s = Math.hypot(sx, sz); if (s < .2) { sx = 0; sz = 1; s = 1; } sx /= s; sz /= s; const ux = -ty * sz, uy = tx * sz - tz * sx, uz = ty * sx, k = uy < 0 ? -1 : 1;
      for (let j = 0; j < n; j++) { const a = j / n * 6.28319, c = Math.cos(a) * h * k, q = Math.sin(a) * b; punt([x + ux * c + sx * q, y + uy * c, z + uz * c + sz * q], kleur(i / (m - 1), a > 3.14159 ? 6.28319 - a : a, x), deel(i / (m - 1), a)); } });
      for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = b0 + i * n + j, b = b0 + i * n + (j + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
      if (dicht) for (const e of [0, m - 1]) { const [x, y, z] = L[e], c = punt([x, y, z], kleur(e / (m - 1), 1.5, x), deel(e / (m - 1), 0)); for (let j = 0; j < n; j++) { const a = b0 + e * n + j, b = b0 + e * n + (j + 1) % n; e ? I.push(a, b, c) : I.push(a, c, b); } } },
    bol(x, y, z, r, kleur, deel, n = 6, v = 1) { const L = []; for (let i = 0; i <= 4; i++) { const a = i / 4 * 3.14159; L.push([x - Math.cos(a) * r, y, z, Math.max(1e-5, Math.sin(a) * r * v), Math.max(1e-5, Math.sin(a) * r)]); } this.buis(L, n, kleur, deel, false); },
    klaar(P2) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 4)); if (P2) g.setAttribute('position2', new THREE.Float32BufferAttribute(P2, 3)); g.setIndex(I); g.computeVertexNormals(); return g; },
  };
}
const M = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export function hagedis(fijn = 1) {
  const N = net(), S = [[.0665, .0082, .0008, .0012], [.0625, .0084, .0026, .0030], [.055, .0088, .0040, .0048], [.047, .0090, .0046, .0060], [.040, .0088, .0040, .0050], [.030, .0088, .0048, .0060], [.018, .0088, .0056, .0080], [.005, .0082, .0055, .0078], [-.006, .0074, .0045, .0058], [-.018, .0064, .0037, .0043], [-.05, .0044, .0026, .0029], [-.09, .0028, .0015, .0017], [-.135, .0015, .0004, .0004]];
  const L = [], st0 = fijn > .5 ? 3 : 1; for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < (i > 8 ? st0 * 2 : st0); k++) { const [x, y, h, b] = M(S[i], S[i + 1], k / (i > 8 ? st0 * 2 : st0)); L.push([x, y, 0, h, b]); } { const [x, y, h, b] = S.at(-1); L.push([x, y, 0, h, b]); }
  N.buis(L, fijn > .5 ? 12 : 7, (u, a) => a > 2.2 ? '#b9ab86' : a > 1.75 ? '#8d8059' : '#77704a');
  const poot = (h, e, v, tenen, z, f) => { const q = p => [p[0], p[1], p[2] * z], bruin = () => '#6d6444', H = q(h), E = q(e), V = q(v); N.buis([[...H, .0024, .0026], [...M(H, E, .5), .0021, .0022], [...E, .0016, .0016], [...M(E, V, .55), .0013, .0013], [...V, .0010, .0013]], 5, bruin, u => [1, f, u, 0]);
    if (fijn > .5) for (const t of tenen) { const T = [V[0] + t[0], .0006, V[2] + t[1] * z]; N.buis([[...V, .0006, .0006], [...M(V, T, .5), .0008, .0005], [...T, .0002, .0002]], 4, () => '#5d5639', () => [1, f, 1, 0], false); } };
  for (const z of [1, -1]) { poot([.031, .0082, .0042], [.0265, .0112, .0135], [.0345, .0014, .0195], [[.0050, -.0008], [.0052, .0016], [.0042, .0034], [.0020, .0046]], z, z > 0 ? 0 : 3.14159); poot([-.003, .0072, .0042], [.0075, .0116, .0140], [-.0045, .0014, .0205], [[.0045, .0016], [.0052, .0042], [.0036, .0070], [.0004, .0082], [-.0020, .0040]], z, z > 0 ? 3.14159 : 0); }
  for (const z of [1, -1]) N.bol(.0555, .0102, .0042 * z, .00115, () => '#14110c', () => [3, 0, 0, 0], 6);
  return N.klaar();
}
export function kikker(fijn = 1) {
  /* s = 0 zittend, 1 in de sprong: dezelfde punten, dus vloeiend van het ene naar het andere */
  const bouw = s => { const N = net(), n = fijn > .5 ? 12 : 8, lijf = [[-.0165, .0058, .0010, .0012], [-.0145, .0070, .0050, .0060], [-.0095, .0095, .0074, .0088], [-.0030, .0128, .0082, .0098], [.0040, .0160, .0076, .0092], [.0095, .0186, .0066, .0088], [.0140, .0204, .0052, .0072], [.0178, .0214, .0032, .0044], [.0196, .0217, .0008, .0012]], vlak = lijf.map(([x, , h, b], i) => [x * 1.12, .0100 + i * .0006, h * .9, b * .94]);
    const L = lijf.map((p, i) => M(p, vlak[i], s)).map(([x, y, h, b]) => [x, y, 0, h, b]); N.buis(L, n, (u, a) => a > 2.3 ? '#d3ceae' : a > 1.95 ? '#4e4a2a' : a > 1.5 ? '#7fa83a' : '#86b13c', (u, a) => { const w = Math.max(0, 1 - Math.abs(u - .74) / .24) * Math.max(0, -Math.cos(a) + .15); return [w > .02 ? 4 : 0, 0, w, 0]; });
    const poot = (Z, Sp, d, kl, z) => { const A = Z.map((p, i) => M(p, Sp[i], s)).map(p => [p[0], p[1], p[2] * z]), G = []; for (let i = 0; i < A.length - 1; i++) { G.push([...A[i], d[i], d[i] * .92], [...M(A[i], A[i + 1], .5), (d[i] + d[i + 1]) / 2 * 1.12, (d[i] + d[i + 1]) / 2]); } G.push([...A.at(-1), d.at(-1), d.at(-1)]); N.buis(G, 6, kl, () => [0, 0, 0, 0]); return A.at(-1); };
    const tenen = (V, L_, z, s_) => { for (const [x, zz] of L_) { const T = [V[0] + x, V[1] - .0002, V[2] + zz * z]; N.buis([[...V, .0006, .0007], [...M(V, T, .8), .0005, .0005], [...T, .0006, .0011]], 4, () => '#9aa355', () => [0, 0, 0, 0], false); } };
    for (const z of [1, -1]) {
      const v = poot([[.0080, .0130, .0070], [.0070, .0070, .0125], [.0110, .0010, .0115]], [[.0080, .0120, .0070], [.0010, .0080, .0105], [-.0060, .0070, .0080]], [.0026, .0021, .0014], (u, a) => a > 2.5 ? '#b9b98a' : '#86a142', z); tenen(v, [[.0045, -.0014], [.0054, .0006], [.0046, .0028], [.0020, .0040]], z);
      const a = poot([[-.0125, .0072, .0055], [.0010, .0068, .0135], [-.0145, .0036, .0118], [-.0030, .0010, .0138]], [[-.0150, .0105, .0052], [-.0290, .0095, .0090], [-.0440, .0085, .0066], [-.0540, .0070, .0078]], [.0042, .0037, .0022, .0013], (u, a_) => a_ > 2.5 ? '#b5b782' : u > .2 && u < .5 ? '#64902f' : '#7a9c3a', z); const T = [[.0072, -.0004], [.0078, .0022], [.0062, .0044], [.0034, .0050]].map(([x, q]) => [x * (1 - 2 * s), q]); tenen(a, T, z);
      const oog = M([.0122, .0232, .0054], [.0141, .0168, .0052], s); N.bol(oog[0], oog[1], oog[2] * z, .0029, (u, q) => '#8a6a2c', () => [3, z, 0, 0], 8); }
    return N; };
  const a = bouw(0), b = bouw(1); return a.klaar(b.P);
}
export function vlinder() {
  const N = net(), voor = [[.004, .002], [.0100, .0100], [.0150, .0205], [.0140, .0245], [.0095, .0246], [.0035, .0215], [.0000, .0145], [-.0020, .0020]], achter = [[.0000, .0020], [.0010, .0130], [-.0015, .0185], [-.0065, .0205], [-.0120, .0180], [-.0150, .0125], [-.0140, .0060], [-.0070, .0015]];
  for (const z of [1, -1]) for (const [V, y] of [[voor, .0008], [achter, .0002]]) { const c = [V.reduce((s, p) => s + p[0], 0) / V.length, V.reduce((s, p) => s + p[1], 0) / V.length], m = N.punt([c[0], y, c[1] * z], '#fff', [2, z, c[1] / .025, 0]), in_ = V.map(p => N.punt([c[0] + (p[0] - c[0]) * .74, y, (c[1] + (p[1] - c[1]) * .74) * z], '#fff', [2, z, p[1] / .025, .15])), r = V.map(p => N.punt([p[0], y, p[1] * z], '#fff', [2, z, p[1] / .025, p[1] > .009 ? 1 : .2]));
    for (let i = 0; i < V.length; i++) { const j = (i + 1) % V.length; N.vlak(...(z > 0 ? [m, in_[j], in_[i], in_[i], in_[j], r[j], in_[i], r[j], r[i]] : [m, in_[i], in_[j], in_[i], r[j], in_[j], in_[i], r[i], r[j]])); } }
  N.buis([[.0105, .001, 0, .0006, .0006], [.0085, .001, 0, .0015, .0015], [.0045, .001, 0, .0018, .0017], [-.001, .0008, 0, .0013, .0013], [-.0100, .0004, 0, .0010, .0009], [-.0120, .0002, 0, .0003, .0003]], 6, () => '#2c241b');
  for (const z of [1, -1]) N.buis([[.0095, .0018, .0006 * z, .00018, .00018], [.0175, .0062, .0048 * z, .00022, .00022]], 3, () => '#2c241b');
  return N.klaar();
}
export function bij() {
  const N = net(), str = ['#1a1511', '#1a1511', '#c98a22', '#1d1712', '#1d1712', '#1d1712', '#c98a22', '#1d1712', '#ddd3bd', '#d6cbb2'];
  N.buis([[.0105, .0030, 0, .0008, .0010], [.0092, .0034, 0, .0022, .0026], [.0070, .0046, 0, .0030, .0031], [.0045, .0056, 0, .0042, .0042], [.0015, .0056, 0, .0042, .0042], [-.0010, .0048, 0, .0032, .0034], [-.0035, .0046, 0, .0044, .0046], [-.0070, .0042, 0, .0044, .0046], [-.0100, .0036, 0, .0030, .0032], [-.0118, .0030, 0, .0008, .0008]], 8, u => str[Math.round(u * 9)]);
  for (const z of [1, -1]) { const p = [[.0035, .0094, .0015], [.0030, .0096, .0110], [-.0010, .0096, .0140], [-.0045, .0095, .0105], [-.0020, .0094, .0020]].map(([x, y, q]) => N.punt([x, y, q * z], '#b9b5a8', [2, z, q / .014, 0])); N.vlak(p[0], p[1], p[2], p[0], p[2], p[3], p[0], p[3], p[4]); }
  return N.klaar();
}
export function vis() {
  const N = net(); N.buis([[.031, 0, 0, .0006, .0006], [.0285, .0002, 0, .0030, .0023], [.022, .0002, 0, .0056, .0038], [.011, 0, 0, .0070, .0043], [-.002, 0, 0, .0063, .0036], [-.014, .0002, 0, .0040, .0021], [-.0215, .0003, 0, .0023, .0010]], 8, (u, a) => a < .8 ? '#3f4a34' : a < 1.3 ? '#77805f' : a > 2.4 ? '#d9d8c8' : '#b9bdac');
  const v = (L, k) => { const i = L.map(p => N.punt(p, k, [0, 0, 0, 0])); for (let q = 1; q < i.length - 1; q++) N.vlak(i[0], i[q], i[q + 1]); };
  v([[-.0205, .0003, 0], [-.0330, .0085, 0], [-.0285, .0003, 0], [-.0330, -.0080, 0]], '#7f8468'); v([[.0040, .0060, 0], [-.0010, .0112, 0], [-.0055, .0055, 0]], '#6c745a'); v([[-.0040, -.0050, 0], [-.0095, -.0088, 0], [-.0110, -.0035, 0]], '#a3a48f');
  for (const z of [1, -1]) N.bol(.0245, .0012, .0032 * z, .0011, () => '#15140f', () => [3, 0, 0, 0], 5);
  return N.klaar();
}
/* forel van bovenaf gezien: 24 cm, stompe kop, slank naar de staart, borstvinnen schuin naar achter. De staartvin staat in het echt rechtop; hier ligt ze gekanteld, anders lees je haar van boven niet */
export function forel() {
  const N = net(); N.buis([[.120, 0, 0, .0030, .0040], [.112, .001, 0, .0100, .0098], [.092, .002, 0, .0180, .0150], [.050, .002, 0, .0240, .0178], [.000, .001, 0, .0225, .0160], [-.045, 0, 0, .0160, .0105], [-.080, 0, 0, .0095, .0052], [-.098, 0, 0, .0085, .0030]], 10, (u, a) => a < .9 ? '#4b4a2e' : a < 1.6 ? '#7c7746' : '#c6b98a');
  const v = (L, k) => { const i = L.map(p => N.punt(p, k, [0, 0, 0, 0])); for (let q = 1; q < i.length - 1; q++) N.vlak(i[0], i[q], i[q + 1]); };
  v([[-.090, 0, 0], [-.108, .004, .010], [-.128, .006, .019], [-.119, .002, 0], [-.128, -.004, -.017], [-.108, -.002, -.009]], '#6d6640'); v([[.018, .022, 0], [-.008, .040, 0], [-.022, .019, 0]], '#5d5836');
  for (const z of [1, -1]) { v([[.068, -.004, .014 * z], [.048, -.008, .029 * z], [.034, -.008, .030 * z], [.050, -.004, .015 * z]], '#a08e58'); N.bol(.103, .007, .0098 * z, .0030, () => '#15140f', () => [3, 0, 0, 0], 5); }
  return N.klaar();
}
