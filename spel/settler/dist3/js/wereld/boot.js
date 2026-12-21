// Het schip van de aankomst: een middellandse vrachtboot met twee latijnzeilen, een kasteeltje achter,
// stuurriemen en een sloep. Het vaart een route langs de kust, ankert voor een strand, en de sloep brengt
// de lading in tochtjes aan land. Alles volgt uit regels (route, fase, lading), geen vaste animaties.
//   const boot = maakBoot({ THREE, V, W, terr, scene });
//   boot.zet({ fase: 'vaart'|'nadert'|'ankert'|'uitladen'|'vertrekt', route: [zeecellen], plek: strandcel,
//              lading: [{ soort: 'kist'|'zak'|'ezel'|'mens', n }], snelheid, klaar: fase => {} });
//   boot.update(dt, t); boot.spoel(seconden) spoelt vooruit (ook headless); boot.status → { fase, x, z, op: { kist, zak, ezel, mens } aan land, voortgang }
//   boot.strand.wis()   (de spullen op het strand weghalen, bv. als de dragers ze meenemen)
//   boot.strand.neem(soort, n)   (n stuks van het strand halen)
import { Geo, shape, ANIMAL, M, patch, terrainY, boatGeo, zeeGolf, zeeDemp } from './render.js';
import { K } from './world.js';

export function maakBoot({ THREE, W: w, terr, scene }) {
  const C = s => new THREE.Color(s);
  const mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { ken: false });   // het schip is gekend: niet in de nevel van het onbekende
  const group = new THREE.Group(); scene.add(group);

  /* ---------- de romp: spanten langs de lengte, elk spant een halve U die bovenaan uitwaaiert ---------- */
  const L = 13, B = 4.2, KEEL = -1.3;
  const sheer = x => 1.0 + Math.pow(Math.abs(x) / (L / 2), 2.2) * (x > 0 ? .7 : 1.1);       // zeeg: hoger naar voor en achter
  const half = x => { const u = Math.min(1, Math.abs(x) / (L / 2)); return B / 2 * Math.pow(Math.max(0, 1 - Math.pow(u, x > 0 ? 1.7 : 2.6)), .55) + .04; };
  function hull(geo) {
    const NS = 16, NH = 6, plank = [C('#6b4a32'), C('#5e412c'), C('#73513a'), C('#4a3423'), C('#6b4a32'), C('#7a5a40')];
    const pt = (x, k, side) => { const top = sheer(x), t = k / NH, y = KEEL + (top - KEEL) * t, b = half(x) * (.18 + .82 * Math.pow(t, .45)); return [x, y, side * b]; };
    for (let s = 0; s < NS; s++) {
      const x0 = -L / 2 + L * s / NS, x1 = -L / 2 + L * (s + 1) / NS;
      for (let k = 0; k < NH; k++) for (const side of [-1, 1]) {
        const c = (k === NH - 1 ? C('#3f6f80') : k === NH - 2 ? C('#a8552f') : plank[k % plank.length].clone()).multiplyScalar(.94 + (s % 3) * .03);   // bovenste gangen geverfd: blauw en okerrood
        geo.quad(pt(x0, k, side), pt(x1, k, side), pt(x1, k + 1, side), pt(x0, k + 1, side), c, M.HOUT, [0, 99], c, KEEL, -1);
      }
      // kiel en dek
      geo.quad(pt(x0, 0, -1), pt(x1, 0, -1), pt(x1, 0, 1), pt(x0, 0, 1), plank[3], M.HOUT, [0, 99], plank[3], KEEL, -1);
      const dy = -.25, dc = C('#9a7a56');
      geo.quad([x0, sheer(x0) + dy, -half(x0) * .96], [x1, sheer(x1) + dy, -half(x1) * .96], [x1, sheer(x1) + dy, half(x1) * .96], [x0, sheer(x0) + dy, half(x0) * .96], dc, M.HOUT, [0, 99], dc, KEEL, -1);
    }
    // berghouten: twee donkere banden rondom
    for (const k of [3.6, 5.2]) for (let s = 0; s < NS; s++) for (const side of [-1, 1]) {
      const x0 = -L / 2 + L * s / NS, x1 = -L / 2 + L * (s + 1) / NS, a = pt(x0, k, side), b = pt(x1, k, side), o = side * .07;
      const c = C('#3e2b1d'); geo.quad([a[0], a[1] - .09, a[2] + o], [b[0], b[1] - .09, b[2] + o], [b[0], b[1] + .09, b[2] + o], [a[0], a[1] + .09, a[2] + o], c, M.HOUT, [0, 99], c, KEEL, -1);
    }
    // voorsteven en achtersteven
    geo.box(L / 2 + .15, 0, KEEL, sheer(L / 2) + .5, .45, .22, 0, C('#4a3423'), M.HOUT, [0, 99]);
    geo.box(-L / 2 - .1, 0, KEEL, sheer(-L / 2) + .3, .35, .25, 0, C('#4a3423'), M.HOUT, [0, 99]);
    // achterkasteel met reling, klein voorkasteel
    const yA = sheer(-L / 2 + 1.6) - .25;
    geo.box(-L / 2 + 1.9, 0, yA, yA + 1.5, 3.2, B * .78, 0, C('#6e4f36'), M.HOUT, [0, 99], { topCol: C('#a08060') });
    for (let k = 0; k < 7; k++) for (const side of [-1, 1]) geo.box(-L / 2 + .5 + k * .45, side * B * .37, yA + 1.5, yA + 2.1, .08, .08, 0, C('#4a3423'), M.HOUT, [0, 99]);
    for (const side of [-1, 1]) geo.box(-L / 2 + 1.9, side * B * .37, yA + 2.05, yA + 2.15, 3.2, .1, 0, C('#5a3e2a'), M.HOUT, [0, 99]);
    const yF = sheer(L / 2 - 1.2) - .25; geo.box(L / 2 - 1.3, 0, yF, yF + .7, 1.8, half(L / 2 - 1.3) * 1.6, 0, C('#6e4f36'), M.HOUT, [0, 99], { topCol: C('#a08060') });
    // vracht op het dek: balen en vaten onder een zeil
    for (const [x, z, s] of [[1.6, -.6, 1], [2.6, .5, .8], [.4, .7, .9], [-1.2, -.4, 1.1]]) geo.box(x, z, .78, .78 + .6 * s, .9 * s, .8 * s, .3 * x, C('#b9a27a'), M.HOUT, [0, 99]);
    // stuurriemen aan beide achterhoeken
    for (const side of [-1, 1]) { geo.box(-L / 2 + .6, side * (B / 2 + .05), -1.1, sheer(-L / 2) + .4, .16, .16, 0, C('#4a3423'), M.HOUT, [0, 99]); geo.box(-L / 2 + .6, side * (B / 2 + .05), -1.3, -.3, .5, .1, 0, C('#4a3423'), M.HOUT, [0, 99]); }
    // ogen op de boeg (oude gewoonte in de Middellandse Zee)
    for (const side of [-1, 1]) geo.box(L / 2 - 1.1, side * (half(L / 2 - 1.1) + .02), .25, .45, .35, .02, 0, C('#efe7d6'), M.HOUT, [0, 99]);
  }
  /* ---------- masten, ra's en zeilen ---------- */
  const MASTS = [{ x: 1.4, h: 11.5, yard: 13, sail: C('#efe3c8') }, { x: -4.2, h: 7.2, yard: 8, sail: C('#e6d6b6') }];
  function rig(geo, furled) {
    for (const m of MASTS) {
      geo.box(m.x, 0, 0, m.h, .26, .26, 0, C('#5e4430'), M.HOUT, [0, 99]);
      geo.box(m.x, 0, m.h - .3, m.h + .2, .45, .45, 0, C('#4a3423'), M.HOUT, [0, 99]);       // top
      // ra: schuin, voor laag, achter hoog
      const fy = m.h * .45, ay = m.h + 1.2, fx = m.x + m.yard * .48, ax = m.x - m.yard * .52;
      const seg = 8; for (let k = 0; k < seg; k++) { const t0 = k / seg, t1 = (k + 1) / seg, x0 = fx + (ax - fx) * t0, y0 = fy + (ay - fy) * t0, x1 = fx + (ax - fx) * t1, y1 = fy + (ay - fy) * t1;
        geo.ref = null; const r = .07, c = C('#5e4430'); geo.quad([x0, y0 - r, 0], [x1, y1 - r, 0], [x1, y1 + r, 0], [x0, y0 + r, 0], c, M.HOUT, [0, 99], c, 0, -1); geo.quad([x0, y0, -r], [x1, y1, -r], [x1, y1, r], [x0, y0, r], c, M.HOUT, [0, 99], c, 0, -1); }
      if (furled) { // opgerold zeil langs de ra
        // een dikke rol onder de ra, met zeisings (bindsels) om de meter
        const n = 10; for (let k = 0; k < n; k++) { const t0 = .04 + .92 * k / n, t1 = .04 + .92 * (k + 1) / n, r = .2 * Math.sin(Math.PI * (t0 + t1) / 2) + .08, c = m.sail.clone().multiplyScalar(k % 2 ? .86 : .92);
          const A = [fx + (ax - fx) * t0, fy + (ay - fy) * t0 - .16], Bp = [fx + (ax - fx) * t1, fy + (ay - fy) * t1 - .16];
          for (let q = 0; q < 6; q++) { const a0 = q / 6 * 6.283, a1 = (q + 1) / 6 * 6.283; geo.ref = null;
            geo.quad([A[0], A[1] + Math.cos(a0) * r, Math.sin(a0) * r], [Bp[0], Bp[1] + Math.cos(a0) * r, Math.sin(a0) * r], [Bp[0], Bp[1] + Math.cos(a1) * r, Math.sin(a1) * r], [A[0], A[1] + Math.cos(a1) * r, Math.sin(a1) * r], c, M.HOUT, [0, 99], c, 0, -1); } }
      } else { // latijnzeil: driehoek onder de ra, iets bol (drie banen), voet aan de boeg
        const tack = [m.x + m.yard * .45, 1.1, 0], clew = [m.x - m.yard * .25, 1.4 + m.h * .08, 0];
        const bulge = .9;
        const P = (u, v) => { const top = [fx + (ax - fx) * u, fy + (ay - fy) * u, 0], bot = [tack[0] + (clew[0] - tack[0]) * u, tack[1] + (clew[1] - tack[1]) * u, 0];
          const x = top[0] + (bot[0] - top[0]) * v, y = top[1] + (bot[1] - top[1]) * v * (1 - u * .9) + 0, z = bulge * Math.sin(Math.PI * v) * Math.sin(Math.PI * Math.min(1, u * 1.2)); return [x, y, z]; };
        const NU = 6, NV = 4;
        for (let a = 0; a < NU; a++) for (let b = 0; b < NV; b++) { const c = (b === NV - 2 ? C('#b8643c') : m.sail.clone()).multiplyScalar(a % 2 ? .96 : 1); geo.ref = null;
          geo.quad(P(a / NU, b / NV), P((a + 1) / NU, b / NV), P((a + 1) / NU, (b + 1) / NV), P(a / NU, (b + 1) / NV), c, M.HOUT, [0, 99], c, 0, -1); }
      }
      // want: van de top naar beide boorden
      for (const side of [-1, 1]) for (const dx of [-1.2, .4]) { const A = [m.x, m.h - .2, 0], Bp = [m.x + dx, sheer(m.x + dx) - .1, side * half(m.x + dx)], c = C('#3a2c20');
        geo.ref = null; geo.quad([A[0], A[1], A[2] - .03], [Bp[0], Bp[1], Bp[2] - .03], [Bp[0], Bp[1], Bp[2] + .03], [A[0], A[1], A[2] + .03], c, M.HOUT, [0, 99], c, 0, -1); }
    }
    // wimpel op de grote mast
    geo.ref = null; const c = C('#a8362a'), m0 = MASTS[0]; geo.tri([m0.x, m0.h + .2, 0], [m0.x - 2.2, m0.h + .45, 0], [m0.x, m0.h + .7, 0], c, M.HOUT, [0, 99], c, 0, -1);
  }
  const mk = (fill) => { const g = new Geo(); fill(g); const m = new THREE.Mesh(g.geometry(), mat); m.castShadow = true; return m; };
  const romp = mk(hull), zeil = mk(g => rig(g, false)), opgerold = mk(g => rig(g, true));
  const schip = new THREE.Group(); schip.add(romp, zeil, opgerold); opgerold.visible = false; group.add(schip);
  // ankertouw: van de boeg schuin het water in
  const touw = mk(g => { const c = C('#4a3a2a'); g.ref = null; g.quad([L / 2, .9, -.04], [L / 2 + 5, -2.5, -.04], [L / 2 + 5, -2.5, .04], [L / 2, .9, .04], c, M.HOUT, [0, 99], c, 0, -1); });
  touw.visible = false; schip.add(touw);

  /* ---------- de sloep, met twee roeiers ---------- */
  const sloep = new THREE.Group(); group.add(sloep); sloep.visible = false;
  // dezelfde bouw als de vissersboten (boatGeo), als sloep: geen mast, roeiers op de doften
  sloep.add(mk(g => boatGeo(g, 0, .1, 0, 0, C('#6b4c36'), [0, 99], -1, .9, false, false, { soort: 'sloep', id: (w.seed | 0) * 13 + 5 })));
  const roeier = shape([{ cyl: 1, rt: .55, seg: 6, s: [.26, .8, .26], t: [0, .45, 0], c: '#7a6a58' }, { ico: 1, s: [.13, .15, .13], t: [0, .98, 0], c: '#b98a6a' }]);
  const riem = shape([{ s: [.08, .06, 2.6], t: [0, 0, 1.3], c: '#6b5038', m: M.HOUT }]);
  const lijven = [];
  const roeiers = [-.5, .6].map(x => { const r = new THREE.Mesh(roeier, mat); r.position.set(x - .25, .22, 0); sloep.add(r); lijven.push(r);
    const oars = [-1, 1].map(s => { const o = new THREE.Mesh(riem, mat); o.position.set(x, .45, s * .55); o.rotation.y = s < 0 ? Math.PI : 0; sloep.add(o); return o; }); return oars; });
  const sloepLast = new THREE.Group(); sloep.add(sloepLast);

  /* ---------- spullen op het strand ---------- */
  const GEO = {
    kist: shape([{ s: [.75, .5, .5], t: [0, .25, 0], c: '#7a5a3a', m: M.HOUT }, { s: [.78, .06, .53], t: [0, .47, 0], c: '#5a4028', m: M.HOUT }]),
    zak: shape([{ ico: 1, s: [.36, .32, .3], t: [0, .28, 0], c: '#c8b48a', hard: 1 }, { ico: 1, s: [.12, .1, .12], t: [0, .62, 0], c: '#b8a47a', hard: 1 }]),
    ezel: shape(ANIMAL.ezel()),
    mens: roeier,
    vat: shape([{ cyl: 1, rt: .9, seg: 8, s: [.32, .7, .32], t: [0, .35, 0], c: '#6e5038', m: M.HOUT }]),
  };
  const KLEUR = ['#8a6a4e', '#6d7f99', '#a75f4a', '#c7b28a', '#5f6b7d', '#9a8b72'];
  const strandG = new THREE.Group(); group.add(strandG);
  const op = { kist: 0, zak: 0, ezel: 0, mens: 0, vat: 0 };
  let strandPlek = null;
  function legNeer(soort) {
    if (!strandPlek) return; const n = op[soort]++, [bx, bz, ax, az] = strandPlek;   // ax, az = landinwaarts
    // de lading ligt in rijen per soort, landinwaarts van de waterlijn; mensen en ezels staan erbij, iets verspreid
    const rij = { kist: 0, vat: 0, zak: 1, ezel: 2, mens: 3 }[soort] ?? 0, k = n, side = ((k % 6) - 2.5) * .9 + (rij === 3 ? (k % 2) * .4 : 0);
    const dist = 2.2 + rij * 1.4 + Math.floor(k / 6) * .9, x = bx + ax * dist - az * side, z = bz + az * dist + ax * side;
    const m = new THREE.Mesh(GEO[soort] || GEO.kist, soort === 'mens' ? mat.clone() : mat);
    if (soort === 'mens') { m.material = mat; m.geometry = GEO.mens; }
    m.position.set(x, terrainY(w, terr, x, z), z); m.rotation.y = (k * 1.7) % 6.28; m.castShadow = true; m.userData.soort = soort; strandG.add(m);
  }
  const strand = {
    wis() { while (strandG.children.length) strandG.remove(strandG.children[0]); for (const k in op) op[k] = 0; },
    neem(soort, n = 1) { for (let q = 0; q < n; q++) { const m = [...strandG.children].reverse().find(c => c.userData.soort === soort); if (!m) break; strandG.remove(m); op[soort] = Math.max(0, op[soort] - 1); } },
  };

  /* ---------- toestand en beweging ---------- */
  let S = { fase: 'weg', x: 0, z: 0, a: 0, sp: 0, pad: null, d: 0, anker: null, wacht: [], tocht: null, klaar: null };
  const cx = i => w.cx(i), cz = i => w.cz(i);
  // een route door celmiddens, twee keer afgerond, als lijst punten met opgetelde lengte
  function maakPad(pts) {
    for (let it = 0; it < 2 && pts.length > 2; it++) { const o = [pts[0]]; for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], b = pts[k + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(pts[pts.length - 1]); pts = o; }
    const acc = [0]; for (let k = 1; k < pts.length; k++) acc.push(acc[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    return { pts, acc, len: acc[acc.length - 1] };
  }
  const opPad = (p, d) => { const a = p.acc; let i = 1; while (i < a.length - 1 && a[i] < d) i++; const t = Math.max(0, Math.min(1, (d - a[i - 1]) / Math.max(1e-3, a[i] - a[i - 1]))), A = p.pts[i - 1], Bq = p.pts[i];
    return [A[0] + (Bq[0] - A[0]) * t, A[1] + (Bq[1] - A[1]) * t, Math.atan2(Bq[1] - A[1], Bq[0] - A[0])]; };
  // ankerplaats voor een strandcel: net diep genoeg water, een cel of drie uit de kust (ruim een scheepslengte), recht voor het strand
  function ankerVoor(cel) {
    let best = -1, bd = 1e9;
    for (let i = 0; i < w.N; i++) { if (w.kind[i] !== K.ZEE) continue; const d = w.hexDist(i, cel); if (d > 6 || (w.shore[i] || 0) < 3) continue; const s = Math.abs(d - 3.5) * 3 - Math.min(w.shore[i] || 0, 4) * .5; if (s < bd) { bd = s; best = i; } }
    return best;
  }
  function landRichting(cel) { // eenheidsvector van zee naar land bij deze strandcel
    let sx = 0, sz = 0; for (const j of w.nb[cel]) { const f = w.kind[j] === K.ZEE ? -1 : 1; sx += (cx(j) - cx(cel)) * f; sz += (cz(j) - cz(cel)) * f; }
    const l = Math.hypot(sx, sz) || 1; return [sx / l, sz / l];
  }
  function zet(o) {
    S.klaar = o.klaar || null; S.sp = o.snelheid || 4; S.tempo = o.tempo || S.tempo || 1;
    if (o.plek != null) { const [ax, az] = landRichting(o.plek); strandPlek = [cx(o.plek) - ax * 1.5, cz(o.plek) - az * 1.5, ax, az]; S.plek = o.plek; }
    if (o.lading) { S.wacht = []; for (const { soort, n } of o.lading) for (let k = 0; k < n; k++) S.wacht.push(soort); S.totaal = S.wacht.length; }
    const f = o.fase;
    if (f === 'vaart' && o.route && o.route.length > 1) { if (S.fase === 'weg') { S.x = cx(o.route[0]); S.z = cz(o.route[0]); } S.pad = maakPad([[S.x, S.z], ...o.route.map(c => [cx(c), cz(c)])]); S.d = 0; }
    if (f === 'nadert') { const a = ankerVoor(S.plek ?? o.plek); S.anker = a; const from = S.fase === 'weg' ? (() => { const [lx, lz] = landRichting(S.plek); return [cx(a) - lx * 160, cz(a) - lz * 160]; })() : [S.x, S.z];
      if (S.fase === 'weg') { S.x = from[0]; S.z = from[1]; }
      S.pad = maakPad(o.route && o.route.length ? [[S.x, S.z], ...o.route.map(c => [cx(c), cz(c)]), [cx(a), cz(a)]] : [[S.x, S.z], [cx(a), cz(a)]]); S.d = 0; }
    if (f === 'ankert' && S.anker == null) { S.anker = ankerVoor(S.plek); S.x = cx(S.anker); S.z = cz(S.anker); }
    if (f === 'uitladen') { if (S.anker == null) { S.anker = ankerVoor(S.plek); S.x = cx(S.anker); S.z = cz(S.anker); } S.tocht = { t: 0, stap: 'laden', last: [] }; }
    if (f === 'vertrekt') { const [lx, lz] = strandPlek ? [strandPlek[2], strandPlek[3]] : [1, 0]; S.pad = maakPad([[S.x, S.z], [S.x - lx * 40 + lz * 20, S.z - lz * 40 - lx * 20], [S.x - lx * 220, S.z - lz * 220]]); S.d = 0; }
    S.fase = f; S.voortgang = 0;
  }
  const v3 = new THREE.Vector3();
  function update(dt, t) {
    dt *= S.tempo || 1;
    const f = S.fase; group.visible = f !== 'weg';
    if (f === 'weg') return;
    let heel = 0;
    if ((f === 'vaart' || f === 'nadert' || f === 'vertrekt') && S.pad) {
      S.d = Math.min(S.pad.len, S.d + S.sp * dt); const [x, z, a] = opPad(S.pad, S.d);
      let da = a - S.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; S.a += da * Math.min(1, dt * 1.2); heel = Math.max(-.12, Math.min(.12, -da * .6)) + .05;
      S.x = x; S.z = z; S.voortgang = S.d / S.pad.len;
      if (f === 'vertrekt') { const fade = Math.max(0, 1 - S.voortgang * 1.1); schip.scale.setScalar(1); group.visible = fade > .02; }
      if (S.d >= S.pad.len - .01) { const done = f; if (f === 'nadert') S.fase = 'ankert'; else if (f === 'vertrekt') S.fase = 'weg'; else S.fase = 'drijft'; S.klaar && S.klaar(done); }
    }
    const varen = S.fase === 'vaart' || S.fase === 'nadert' || S.fase === 'vertrekt';
    zeil.visible = varen; opgerold.visible = !varen; touw.visible = !varen && S.fase !== 'drijft';
    { const gw = zeeGolf(S.x, S.z, t, zeeDemp(w, terr, S.x, S.z)), ca = Math.cos(S.a), sa = Math.sin(S.a), lang = gw.gx * ca + gw.gz * sa, dwars = -gw.gx * sa + gw.gz * ca;   // het schip rijdt op de golven
      schip.position.set(S.x, -.35 + gw.y * .75, S.z); schip.rotation.set(Math.atan(dwars) * .45 + heel, -S.a, Math.atan(lang) * .4, 'YXZ'); }
    if (!varen && S.fase !== 'drijft') { S.a += Math.sin(t * .05) * .0006; }   // zwaait traag om het anker
    // de sloep: laden langszij, roeien naar het strand, uitladen, terug
    sloep.visible = S.fase === 'uitladen' && !!strandPlek;
    if (S.fase === 'uitladen' && strandPlek && S.tocht) {
      const T = S.tocht, [bx, bz, ax, az] = strandPlek, side = [S.x + Math.sin(S.a) * 3.2, S.z - Math.cos(S.a) * 3.2], kust = [bx - ax * .8, bz - az * .8];
      const afstand = Math.hypot(kust[0] - side[0], kust[1] - side[1]), roei = 2.2;
      T.t += dt;
      if (T.stap === 'laden') { if (T.t > 2.5) { T.last = S.wacht.splice(0, S.wacht[0] === 'ezel' ? 1 : 3); if (!T.last.length) { S.fase = 'ankert'; S.klaar && S.klaar('uitladen'); return; } T.stap = 'heen'; T.t = 0; toonLast(T.last); } }
      else if (T.stap === 'heen') { if (T.t * roei >= afstand) { T.stap = 'lossen'; T.t = 0; } }
      else if (T.stap === 'lossen') { if (T.t > 1.2 * T.last.length) { for (const s of T.last) legNeer(s); T.last = []; toonLast([]); T.stap = 'terug'; T.t = 0; S.voortgang = 1 - S.wacht.length / Math.max(1, S.totaal); } }
      else if (T.stap === 'terug') { if (T.t * roei >= afstand) { T.stap = 'laden'; T.t = 0; } }
      const u = T.stap === 'heen' ? Math.min(1, T.t * roei / afstand) : T.stap === 'terug' ? 1 - Math.min(1, T.t * roei / afstand) : T.stap === 'lossen' ? 1 : 0;
      const e = u * u * (3 - 2 * u) * .15 + u * .85;
      const x = side[0] + (kust[0] - side[0]) * e, z = side[1] + (kust[1] - side[1]) * e, dir = Math.atan2(kust[1] - side[1], kust[0] - side[0]) + (T.stap === 'terug' ? Math.PI : 0);
      { const gw = zeeGolf(x, z, t, zeeDemp(w, terr, x, z)), ca = Math.cos(dir), sa = Math.sin(dir), lang = gw.gx * ca + gw.gz * sa, dwars = -gw.gx * sa + gw.gz * ca;
        sloep.position.set(x, -.1 + gw.y, z); sloep.rotation.set(Math.atan(dwars) * .8, -dir, Math.atan(lang) * .8, 'YXZ'); }
      const rowing = T.stap === 'heen' || T.stap === 'terug', ph = t * 3.2;
      lijven.forEach((r, k) => { r.rotation.z = rowing ? -Math.cos(ph + k * .2) * .32 : 0; });   // de roeiers zitten met de rug naar de boeg en halen door: voorover, achterover
      roeiers.forEach(oars => oars.forEach((o, s) => { o.rotation.x = rowing ? Math.sin(ph) * .18 - .1 : .12; o.rotation.y = (s ? 0 : Math.PI) + (rowing ? Math.cos(ph) * .45 : 0) * (s ? 1 : -1); }));
    }
  }
  function toonLast(list) {
    while (sloepLast.children.length) sloepLast.remove(sloepLast.children[0]);
    list.forEach((s, k) => { const m = new THREE.Mesh(GEO[s] || GEO.kist, mat); m.position.set(1.2 - k * .6, .1, (k % 2 - .5) * .4); m.scale.setScalar(s === 'ezel' ? .85 : 1); sloepLast.add(m); });
  }
  // spoel(seconden): de boot vooruitzetten in kleine stappen (tests, of het spel dat tijd overslaat); tempo telt niet mee
  function spoel(sec, stap = .1) { const tp = S.tempo; S.tempo = 1; let t = performance.now() / 1000; for (let s = 0; s < sec; s += stap) { update(Math.min(stap, sec - s), t); t += stap; } S.tempo = tp; return { fase: S.fase, voortgang: S.voortgang || 0, op: { ...op } }; }
  return { zet, update, spoel, strand, group, get status() { return { fase: S.fase, x: S.x, z: S.z, voortgang: S.voortgang || 0, op: { ...op }, wacht: S.wacht.length }; } };
}
