/* Jaar 1: de geiten bewegen als kudde. De regels (ronde/js/jaar.js) zeggen enkel waar elke geit hoort te zijn; ze verschuiven dan alle vijf op hetzelfde ogenblik en even snel.
   Hier volgt elke geit het spoor van haar eigen regelplaats, met haar eigen aard: de ene vertrekt meteen, de andere kauwt eerst verder en haalt dan op een drafje in.
   Ze stapt altijd vooruit in haar kijkrichting en draait dus in een boog. Omdat ze een spoor volgt dat de regels al liepen, gaat ze nooit door een omheining.
   In rust graast ze stap voor stap verder, en los van de weide klautert er soms een op een grote steen. De regels merken daar niets van. Uit met ?kudde=0. */
import * as THREE from 'three';
export const KUDDE_AAN = !/[?&]kudde=0/.test(globalThis.location?.search ?? '');
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), bocht = d => Math.atan2(Math.sin(d), Math.cos(d));
/* per dier: [traagheid bij vertrek (s), eigen tempo, hoe graag ze klautert, hoe ver ze van haar plaats blijft (m)]; de eerste is de leidster */
const AARD = [[.1, 1.06, .2, .55], [.5, 1, .9, .7], [1.1, .95, .3, .9], [.8, 1.04, 1, .8], [1.9, .92, .1, 1.05], [.6, 1, .5, .8], [1.4, .97, .4, .9], [.3, 1.02, .6, .7]];
const VER = 9, SPOOR = .35, SPRONG = 1.15; /* verder achter dan dit: meteen erbij; tussenafstand van het spoor; hoogste steen die ze opgaat */
export function maakKudde({ KERN, grond, vrij = (x, z) => grond(x, z) > .5 }) {
  const G = new Map(), stenen = []; let klok = 0, zocht = null, bezet = null, nogEens = 6;
  /* grote stenen in de buurt, met hun echte bovenkant als hoogtekaartje van 16 x 16 punten */
  const N = 16, val = new THREE.Vector3(0, -1, 0), van = new THREE.Vector3(), ray = new THREE.Raycaster();
  function zoekStenen(x, z) { const sl = `${Math.round(x / 6)},${Math.round(z / 6)}`; if (sl === zocht) return; zocht = sl; stenen.length = 0; const kan = [];
    const mesh = [KERN.kamp?.keien?.mesh, KERN.sc.children.find(c => c.isInstancedMesh && c.userData.groot !== undefined)].filter(m => m?.isInstancedMesh);
    for (const m of mesh) { m.geometry.boundingSphere ?? m.geometry.computeBoundingSphere(); const a = m.instanceMatrix.array, br = m.geometry.boundingSphere.radius; for (let i = 0; i < m.count; i++) { const o = i * 16, px = a[o + 12], pz = a[o + 14], d = Math.hypot(px - x, pz - z); if (d > 15) continue; const r = Math.hypot(a[o], a[o + 1], a[o + 2]) * br; if (r > .5 && r < 2.6) kan.push({ m, o, x: px, z: pz, y: a[o + 13], r, d }); } }
    kan.sort((p, q) => p.d - q.d); for (const k of kan) { if (stenen.length > 3) break; const los = new THREE.Mesh(k.m.geometry, k.m.material); los.matrixAutoUpdate = false; los.matrix.fromArray(k.m.instanceMatrix.array, k.o); los.matrixWorld.copy(los.matrix); const H = new Float32Array(N * N), R = k.r * 1.05; let top = -9, tx = 0, tz = 0, vlak = 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const X = k.x + (i / (N - 1) * 2 - 1) * R, Z = k.z + (j / (N - 1) * 2 - 1) * R; ray.set(van.set(X, k.y + 6, Z), val); const h = ray.intersectObject(los, false)[0], y = h ? h.point.y : -9; H[j * N + i] = y; const op = y - grond(X, Z); if (h && h.face.normal.clone().transformDirection(los.matrixWorld).y > .86) vlak++; }
      /* waar ze met vier poten het best staat: het punt waar ook een pas verder nog steen ligt */ const om = (i, j) => { let m = 9; for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) m = Math.min(m, H[(j + b) * N + i + a]); return m; };
      for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const X = k.x + (i / (N - 1) * 2 - 1) * R, Z = k.z + (j / (N - 1) * 2 - 1) * R, op = om(i, j) - grond(X, Z); if (op > top) { top = op; tx = X; tz = Z; } }
      if (top > .25 && top < SPRONG && vlak > 12 && vrij(k.x, k.z) && [.25, .5, .75, 1].every(f => Math.abs(grond(x + (k.x - x) * f, z + (k.z - z) * f) - grond(x + (k.x - x) * (f - .1), z + (k.z - z) * (f - .1))) < .11 * k.d * .7)) stenen.push({ x: k.x, z: k.z, R, H, tx, tz, top }); } }
  const steenOp = (x, z) => { let y = -9; for (const s of stenen) { const u = ((x - s.x) / s.R + 1) / 2 * (N - 1), v = ((z - s.z) / s.R + 1) / 2 * (N - 1); if (u < 0 || v < 0 || u >= N - 1 || v >= N - 1) continue; const i = u | 0, j = v | 0, a = u - i, b = v - j, H = s.H, o = j * N + i; y = Math.max(y, (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + N] * (1 - a) + H[o + N + 1] * a) * b); } return y; };
  const staat = (g, i) => { let s = G.get(g); if (!s) G.set(g, s = { x: g.x, z: g.z, hoek: g.hoek || 0, v: 0, spoor: [], wacht: 0, m: g.m, stil: true, eet: 0, graas: i * 1.7, gx: 0, gz: 0, aard: AARD[i % AARD.length], i }); return s; };
  return {
    stenen, G, grond: (x, z) => Math.max(grond(x, z), stenen.length ? steenOp(x, z) : -9),
    /* na de regels en na afstand.js; plaats(g) = [x, z] waar de geit volgens beide hoort */
    stap(R, dt, plaats) { if (!R.geiten.length) return; dt = Math.min(dt, .1); klok += dt; let mx = 0, mz = 0; for (const g of R.geiten) { mx += g.x / R.geiten.length; mz += g.z / R.geiten.length; }
      const weide = R.plannen?.some(p => p.soort === 'weide' && p.klaar != null), rust = R.geiten.every(g => g.stil && !g.bezoek) && R.fase !== 'storm';
      if (rust && !weide && (nogEens -= dt) < 0) { nogEens = 9; zoekStenen(mx, mz); if (!bezet && stenen.length) { const s = stenen[Math.floor(Math.random() * stenen.length)], L = R.geiten.map((g, i) => [g, staat(g, i)]).filter(([g, q]) => q.aard[2] > Math.random() && Math.hypot(g.x - s.tx, g.z - s.tz) < 11 && !q.lig); if (L[0]) bezet = { s, q: L[0][1], t: 14 + Math.random() * 16 }; } }
      if (bezet && (!rust || (bezet.t -= dt) < 0)) { bezet = null; nogEens = 12; }
      R.geiten.forEach((g, i) => { const q = staat(g, i), [px, pz] = plaats(g), [traag, tempo] = q.aard, speling = g.bezoek ? .2 : R.fase === 'storm' ? .3 : q.aard[3];
        /* staat de tijd stil terwijl de regels haar nog onderweg noemen, dan heeft ze geen doel: anders draait ze eindeloos rond haar eigen plaats */ q.vast = Math.hypot(px - (q.px ?? px), pz - (q.pz ?? pz)) < .001 ? (q.vast || 0) + dt : 0; q.px = px; q.pz = pz; const stil = g.stil || q.vast > .4;
        if (Math.hypot(px - q.x, pz - q.z) > VER + (bezet?.q === q || q.keert ? 9 : 0)) { q.x = px; q.z = pz; q.hoek = g.hoek || 0; q.v = 0; q.spoor.length = 0; q.keert = false; }
        const S = q.spoor, laatst = S.at(-1); if (!laatst || Math.hypot(laatst[0] - px, laatst[1] - pz) > SPOOR) { S.push([px, pz]); if (S.length > 60) S.shift(); }
        const achter = Math.hypot(px - q.x, pz - q.z), klimt = bezet?.q === q ? bezet.s : null; let tx = q.x, tz = q.z, wil = 0;
        if (klimt) { S.length = 0; tx = klimt.tx; tz = klimt.tz; wil = Math.hypot(tx - q.x, tz - q.z) > .12 ? .6 : 0; q.keert = true; }
        else { /* op weg? dan het spoor aflopen, met wat al dichtbij ligt eraf */
          if (stil && achter < speling) { q.wacht = traag; q.weg = false; q.keert = false; S.length = 0; } else if (!q.weg && (achter > speling || !stil) && (q.wacht -= dt * (g.bezoek ? 3 : 1 + achter * .5)) < 0) q.weg = true;
          if (q.weg) { while (S.length > 1 && Math.hypot(S[0][0] - q.x, S[0][1] - q.z) < .5) S.shift(); [tx, tz] = S[0] ?? [px, pz]; if (stil && achter < speling * .6) q.weg = false; else wil = klem((stil ? .35 : .55) + achter * .42, .3, 2.4) * tempo; }
          else if (stil && !q.lig && R.fase !== 'storm') { /* grazen: kop laag, om de paar tellen een stap verder, binnen haar eigen plek */ q.graas -= dt; if (q.graas < 0) { q.graas = 5 + ((q.i * 3.7 + klok) % 7); const a = q.hoek + Math.sin(klok * 1.7 + q.i * 2) * .9, k = achter > speling * .7 ? 0 : 1; q.gx = k ? q.x + Math.sin(a) * .42 : px; q.gz = k ? q.z + Math.cos(a) * .42 : pz; } if (Math.hypot(q.gx - q.x, q.gz - q.z) > .12 && Math.hypot(q.gx - px, q.gz - pz) < speling + .2 && q.graas > 2.5) { tx = q.gx; tz = q.gz; wil = .26; } } }
        /* niet door een ander heen: wie achter een ander loopt, houdt in en wijkt uit */
        let wijk = 0; for (const [, o] of G) if (o !== q) { const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz); if (d > 1.15 || d < .01) continue; const voor = (dx * Math.sin(q.hoek) + dz * Math.cos(q.hoek)) / d, zij = dx * Math.cos(q.hoek) - dz * Math.sin(q.hoek); if (voor > .3) { wil *= klem((d - .5) / .5, .15, 1); wijk -= Math.sign(zij || 1) * (1.15 - d) * .9; } if (d < .55) { q.x -= dx / d * (.55 - d) * Math.min(1, dt * 2); q.z -= dz / d * (.55 - d) * Math.min(1, dt * 2); } }
        if (wil > 0) { const doel = Math.atan2(tx - q.x, tz - q.z) + (wil > .3 ? wijk + Math.sin(klok * .7 + q.i * 2.1) * .13 : 0), da = bocht(doel - q.hoek); if (wil < .3 && Math.abs(da) > 1.4 && Math.hypot(tx - q.x, tz - q.z) < .4) { q.gx = q.x; q.gz = q.z; wil = 0; } /* voorbij haar pluk gras gestapt: laten staan, niet erachteraan draaien */ else { q.hoek += klem(da, -dt * 2.4, dt * 2.4); wil *= klem(1.25 - Math.abs(da) * .75, .12, 1); } }
        q.v += klem(wil - q.v, -dt * 2.6, dt * 1.5); if (q.v > .01) { q.x += Math.sin(q.hoek) * q.v * dt; q.z += Math.cos(q.hoek) * q.v * dt; }
        q.stil = wil < .3 && q.v < .3 && !klimt || !!klimt && wil === 0; q.boven = !!klimt && wil === 0; q.m = g.m; q.bezoek = g.bezoek; });
      if (G.size > R.geiten.length) for (const k of [...G.keys()]) if (!R.geiten.includes(k)) G.delete(k); },
    van: g => G.get(g) ?? g,
    /* na het melken staat ze naast de melker: van daar gaat ze verder */
    zet(g, x, z, hoek) { const q = G.get(g); if (q) { q.x = x; q.z = z; q.hoek = hoek; q.v = 0; q.spoor.length = 0; q.weg = false; } },
  };
}
