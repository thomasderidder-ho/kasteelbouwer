/* Kasteelbouwer – bouwplaatsen in de wereld (spoor 1, voor het spel van spoor 2).
   Geen vaste animaties maar regels: elk soort bouwwerk weet uit welke delen het bestaat en in welke volgorde die
   ontstaan. De voortgang (0..1) zegt hoe ver het werk is; de regels tekenen wat er op dat moment staat.
     api.bouwplaats.zet([{ id, soort, cellen | lijn, cel, hoek, voortgang, fase, materiaal, wacht, werkers }])
       soort: hut, huis, tuinmuur, veldmuur, omheining, put, terras, graanschuur, stortbak, kalkoven, stadsmuur, toren, kade, trap, zigzag
         trap: cellen = een rij cellen met hoogteverschil; treden van onder naar boven, in rots uitgehakt of gestapeld (wangen vanaf kunde .5)
         zigzag: cellen = een rij cellen de helling op; een pad in haarspeldbochten met keermuurtjes, plaveisel vanaf kunde .7
       cellen: de cellen (een lijn van cellen voor muren, een vlak voor terras); lijn: [[x, z], …] in plaats van cellen
       cel: het midden (hut, huis, put, …); hoek: draaiing in radialen (huis, schuur)
       fase: 'uitzetten' (paaltjes en touw) | 'aanvoer' (hopen materiaal groeien) | 'bouwen' | 'klaar'
       materiaal: { steen, hout, riet, leem, kalk, takken, zand } = wat er op de werf ligt en nog niet verwerkt is (0..1 van het geheel)
       wacht: waarom het werk stilligt ('steen', 'hout', 'regen', …): de werkers zitten dan bij de hopen
       werkers: hoeveel mensen er werken (standaard 3 bij bouwen, 1 bij uitzetten)
       metKind: true of een aantal: zoveel werkers hebben een kind naast zich dat het werk nadoet; wie: [{ rol, leeftijd, vrouw, nieuw, stemming }] per werker
       kunde: 0..1, hoe goed het dorp dit ambacht beheerst (ruw en scheef → strak en gepast); richting: de gekozen tak ('kalk', 'pleister', 'terras', 'timmer', …)
     api.bouwplaats.weg(id), api.bouwplaats.lijst
   Een bouwwerk dat 'klaar' is blijft hier getekend tot het spel het weghaalt (en het eventueel in de wereld opneemt). */
import { K } from "./world.js";
export function maakBouwplaatsen({ THREE, V, W, terr, scene, mat }) {
  const { Geo, PAL, M } = V, C = s => new THREE.Color(s);
  const groep = new THREE.Group(); groep.name = 'bouwplaatsen'; scene.add(groep);
  const werkers = V.buildLopers(W, terr, 80); groep.add(werkers.group);
  const per = new Map(); let lijst = [];
  const gy = (x, z) => V.terrainY(W, terr, x, z);
  const KL = { steen: PAL.kalk.clone().lerp(PAL.rots, .4), raap: PAL.rots.clone().lerp(PAL.kalk, .3), hout: PAL.hout.clone(), riet: C('#c2a865'), leem: C('#b07a52'), kalk: C('#efebe2'), takken: C('#8a6a44'), zand: C('#d8c49a'), touw: C('#efe2c2'), aarde: PAL.aarde.clone() };
  const hh = k => ((Math.imul((k | 0) + 1, 2654435761) >>> 0) % 10000) / 10000;

  /* ---------- bouwstenen ---------- */
  function balk(g, A, B, d, col, m = M.HOUT, gr = [0, 99]) {   // een balk met vier zijden tussen twee punten
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = Math.hypot(dx, dy, dz) || 1e-6;
    let ux = -dz, uz = dx, ul = Math.hypot(ux, uz); if (ul < 1e-4) { ux = 1; uz = 0; ul = 1; } ux /= ul; uz /= ul;
    const vx = (dy * uz) / L, vy = (dz * ux - dx * uz) / L, vz = (-dy * ux) / L;   // loodrecht op de balk en op u
    const o = (P, a, b) => [P[0] + (ux * a + vx * b) * d / 2, P[1] + vy * b * d / 2, P[2] + (uz * a + vz * b) * d / 2];
    const ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    g.ref = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
    for (let k = 0; k < 4; k++) { const [a1, b1] = ring[k], [a2, b2] = ring[(k + 1) % 4]; g.quad(o(A, a1, b1), o(A, a2, b2), o(B, a2, b2), o(B, a1, b1), col, m, gr, col, Math.min(A[1], B[1])); }
    g.ref = null;
  }
  // de voet: waar de grond onder de voetafdruk lager ligt dan de vloer, komt een geëffende sokkel van aarde en raapsteen,
  // zodat geen rand van een gebouw boven lager terrein zweeft (de vloer ligt op de hoogte van het midden)
  const voet = (g, pts, y, f = 1) => { let lo = y; for (const [x, z] of pts) lo = Math.min(lo, gy(x, z));
    for (let k = 0; k < pts.length; k++) { const [ax, az] = pts[k], [bx, bz] = pts[(k + 1) % pts.length]; lo = Math.min(lo, gy((ax + bx) / 2, (az + bz) / 2)); }
    if (lo > y - .06 || f <= 0) return; g.prism(pts, lo - .3, y + .03, KL.raap.clone().multiplyScalar(.82), M.DROOG, [0, 99], { topCol: KL.aarde, topMat: M.AARDE }); };
  const ring = (mx, mz, r, n = 12) => Array.from({ length: n }, (_, q) => [mx + Math.cos(q / n * 6.283) * r, mz + Math.sin(q / n * 6.283) * r]);
  const paal = (g, x, z, h, d = .11, col = KL.hout) => { const y = gy(x, z); g.box(x, z, y - .2, y + h, d, d, 0, col, M.HOUT, [0, 99]); };
  const touw = (g, a, b, y = .55) => balk(g, [a[0], gy(a[0], a[1]) + y, a[1]], [b[0], gy(b[0], b[1]) + y, b[1]], .03, KL.touw);
  // een hoop materiaal: hoe meer er ligt, hoe hoger en breder
  function hoop(g, x, z, soort, f, R) {
    if (f <= .01) return; const y = gy(x, z), n = Math.round(4 + f * 22);
    for (let k = 0; k < n; k++) {
      const a = R() * 6.28, r = R() * (.4 + f * .8), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, lag = Math.floor(k / 8) * .2;
      if (soort === 'hout' || soort === 'takken' || soort === 'riet') { const L = soort === 'hout' ? 2.2 : soort === 'riet' ? 1.8 : 1.5, an = R() * .3 + (soort === 'riet' ? 1.2 : 0), d = soort === 'hout' ? .2 : .08;
        balk(g, [px - Math.cos(an) * L / 2, y + .1 + lag, pz - Math.sin(an) * L / 2], [px + Math.cos(an) * L / 2, y + .1 + lag, pz + Math.sin(an) * L / 2], d, KL[soort].clone().multiplyScalar(.85 + R() * .3)); }
      else if (soort === 'zand' || soort === 'leem' || soort === 'kalk' || soort === 'aarde') { if (k > 3) break; const s = .5 + f * 1.1 - k * .2; g.prism(Array.from({ length: 7 }, (_, q) => [x + Math.cos(q * .9) * s, z + Math.sin(q * .9) * s]), y - .05, y + s * .55, KL[soort], soort === 'kalk' ? M.PLEISTER : M.AARDE, [0, 99], { topCol: KL[soort].clone().multiplyScalar(1.05) }); }
      else g.box(px, pz, y + lag, y + lag + .22, .42 + R() * .15, .3 + R() * .1, R() * 3, KL.steen.clone().multiplyScalar(.85 + R() * .25), M.METSEL, [0, 99]);
    }
  }
  // steiger langs een stuk muur, aan de buitenkant: staanders, een ligger en planken op werkhoogte
  function steiger(g, ax, az, bx, bz, h, out) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.6)), [ox, oz] = out;
    for (let k = 0; k <= n; k++) { const t = k / n, x = ax + (bx - ax) * t + ox * .9, z = az + (bz - az) * t + oz * .9; paal(g, x, z, h + 1, .1, KL.hout.clone().multiplyScalar(.9)); paal(g, x + ox * .8, z + oz * .8, h + 1, .1, KL.hout.clone().multiplyScalar(.9)); }
    const y0 = (x, z) => gy(x, z) + h - .1;
    for (const d of [.9, 1.7]) balk(g, [ax + ox * d, y0(ax, az), az + oz * d], [bx + ox * d, y0(bx, bz), bz + oz * d], .09, KL.hout);
    const an = Math.atan2(bz - az, bx - ax), mx = (ax + bx) / 2 + ox * 1.3, mz = (az + bz) / 2 + oz * 1.3;
    g.box(mx, mz, y0(mx, mz) + .05, y0(mx, mz) + .1, L, .9, an, KL.hout.clone().multiplyScalar(1.1), M.HOUT, [0, 99]);
  }
  // muur in lagen langs een lijn; f = voortgang van dit stuk (0..1)
  // kunde (0..1) in de steen: ruw = ongelijke, scheve stenen, golvende lagen, grote kleurverschillen; strak = gelijke lagen, gepaste stenen.
  // mortel (tak 'kalk'): een lichte kalkkern tussen de stenen, zichtbaar als voegen.
  function muurStuk(g, ax, az, bx, bz, f, H, dik, col, kroon, R, m = M.DROOG, ruw = .4, mortel = false) {
    if (f <= 0) return; const L = Math.hypot(bx - ax, bz - az), an = Math.atan2(bz - az, bx - ax), lagen = Math.max(1, Math.round(H / .3)), nl = Math.ceil(f * lagen - 1e-6);
    const ya = gy(ax, az), yb = gy(bx, bz), base = Math.min(ya, yb), n = Math.max(1, Math.round(L / (.7 - ruw * .2)));
    for (let l = 0; l < nl; l++) {
      const y = base - .15 + l * .3, deel = l === nl - 1 ? (f * lagen - l) : 1, nn = Math.max(1, Math.round(n * Math.min(1, deel)));
      if (mortel) { const t1 = Math.min(1, nn / n); g.box(ax + (bx - ax) * t1 / 2, az + (bz - az) * t1 / 2, Math.max(y, base - .3), y + .29, L * t1, dik * (1 - l / lagen * .2) * .8, an, KL.kalk.clone().multiplyScalar(.93), M.PLEISTER, [0, 99]); }
      for (let k = 0; k < nn; k++) { const t = (k + .5 + (l % 2) * .35 + (R() - .5) * ruw * .3) / n; if (t > 1) continue; const x = ax + (bx - ax) * t, z = az + (bz - az) * t, y2 = Math.max(y, gy(x, z) - .3), dy = (R() - .5) * ruw * .1;
        g.box(x, z, y2 + dy, y + .3 + dy - (R() * ruw * .06), L / n * (.9 - ruw * .35 + R() * (.12 + ruw * .45)) * (mortel ? .92 : 1), dik * (1 - l / lagen * .2) * (.95 - ruw * .1 + R() * (.06 + ruw * .2)), an + (R() - .5) * (.03 + ruw * .3), col.clone().multiplyScalar(.9 - ruw * .1 + R() * (.12 + ruw * .2)), m, [0, 99]); }
    }
    if (f >= 1 && kroon && ruw < .7) g.box((ax + bx) / 2, (az + bz) / 2, base - .15 + lagen * .3, base - .15 + lagen * .3 + .14, L + .05, dik * .95, an, col.clone().multiplyScalar(1.08), m, [0, 99]);
  }

  /* ---------- de regels per soort ---------- */
  /* een muur rond een vlak (akker, weide, tuin): langs de buitenrand van de cellen, niet door hun middens (dat gaf sterren rond een
     zeshoekig veld). De zeshoekige rand wordt rechtgetrokken tot een paar rechte stukken, zoals een echte veldmuur loopt; waar de
     poort komt (p.poort: cel of {x,z}, anders de kant naar het dichtste pad of huis) blijft een opening van ongeveer 1,6 m. */
  function randLijn(p, cellen) {
    const S = new Set(cellen), Rr = 1.732, key = (x, z) => Math.round(x * 4) + ',' + Math.round(z * 4), pt = new Map(), buur = new Map();
    const hoek = (c, q) => V.cornerXZ ? V.cornerXZ(W.cx(c) + Rr * Math.cos((30 + 60 * q) * Math.PI / 180), W.cz(c) + Rr * Math.sin((30 + 60 * q) * Math.PI / 180)) : [W.cx(c) + Rr * Math.cos((30 + 60 * q) * Math.PI / 180), W.cz(c) + Rr * Math.sin((30 + 60 * q) * Math.PI / 180)];
    for (const c of cellen) { const H = Array.from({ length: 6 }, (_, q) => hoek(c, q));
      for (const j of W.nb[c]) { if (S.has(j)) continue; const jx = (W.cx(c) + W.cx(j)) / 2, jz = (W.cz(c) + W.cz(j)) / 2;
        let bq = 0, bd = 1e9; for (let q = 0; q < 6; q++) { const A = H[q], B = H[(q + 1) % 6], d = ((A[0] + B[0]) / 2 - jx) ** 2 + ((A[1] + B[1]) / 2 - jz) ** 2; if (d < bd) { bd = d; bq = q; } }
        const A = H[bq], B = H[(bq + 1) % 6], ka = key(...A), kb = key(...B); pt.set(ka, A); pt.set(kb, B);
        (buur.get(ka) || buur.set(ka, []).get(ka)).push(kb); (buur.get(kb) || buur.set(kb, []).get(kb)).push(ka); } }
    if (!pt.size) return null;
    // de randen aan elkaar rijgen tot lussen, de langste is de buitenrand
    const gezien = new Set(); let beste = [];
    for (const k0 of pt.keys()) { if (gezien.has(k0)) continue; const lus = [k0]; gezien.add(k0); let vorig = null, cur = k0;
      for (;;) { const nx = (buur.get(cur) || []).find(k => k !== vorig && !gezien.has(k)); if (!nx) break; lus.push(nx); gezien.add(nx); vorig = cur; cur = nx; }
      if (lus.length > beste.length) beste = lus; }
    let P = beste.map(k => pt.get(k));
    // rechttrekken (Douglas-Peucker op de gesloten lus, ±1 m)
    const dp = (A, tol) => { if (A.length < 3) return A; const [ax, az] = A[0], [bx, bz] = A[A.length - 1], L = Math.hypot(bx - ax, bz - az) || 1; let bi = 0, bd = 0;
      for (let k = 1; k < A.length - 1; k++) { const d = Math.abs((bx - ax) * (az - A[k][1]) - (ax - A[k][0]) * (bz - az)) / L; if (d > bd) { bd = d; bi = k; } }
      return bd > tol ? [...dp(A.slice(0, bi + 1), tol).slice(0, -1), ...dp(A.slice(bi), tol)] : [A[0], A[A.length - 1]]; };
    const far = P.reduce((b2, q, k) => Math.hypot(q[0] - P[0][0], q[1] - P[0][1]) > Math.hypot(P[b2][0] - P[0][0], P[b2][1] - P[0][1]) ? k : b2, 0);
    P = [...dp(P.slice(0, far + 1), 1.0).slice(0, -1), ...dp([...P.slice(far), P[0]], 1.0).slice(0, -1)];
    // de poort: op het stuk dat het dichtst bij p.poort ligt (of het dichtste huis/pad/plein)
    let doel = p.poort != null ? (typeof p.poort === 'number' ? [W.cx(p.poort), W.cz(p.poort)] : [p.poort.x, p.poort.z]) : null;
    if (!doel) { let bd = 1e9; for (const c of cellen) for (const j of W.nb[c]) if (!S.has(j) && [K.PAD, K.HUIS, K.PLEIN, K.HOF].includes(W.kind[j])) { const d = 0; if (d < bd) { bd = d; doel = [W.cx(j), W.cz(j)]; } } }
    if (!doel) doel = [W.cx(cellen[0]) + 50, W.cz(cellen[0])];
    let bk = 0, bdd = 1e9; for (let k = 0; k < P.length; k++) { const A = P[k], B = P[(k + 1) % P.length], d = Math.hypot((A[0] + B[0]) / 2 - doel[0], (A[1] + B[1]) / 2 - doel[1]); if (d < bdd && Math.hypot(B[0] - A[0], B[1] - A[1]) > 2) { bdd = d; bk = k; } }
    const A = P[bk], B = P[(bk + 1) % P.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]), t0 = .5 - .8 / L, t1 = .5 + .8 / L;
    const G0 = [A[0] + (B[0] - A[0]) * t0, A[1] + (B[1] - A[1]) * t0], G1 = [A[0] + (B[0] - A[0]) * t1, A[1] + (B[1] - A[1]) * t1];
    const uit = [G1]; for (let k = 1; k <= P.length; k++) uit.push(P[(bk + k) % P.length]); uit.push(G0);
    return uit;
  }
  const isVlak = cellen => cellen && cellen.length >= 4 && cellen.some(c => W.nb[c].filter(j => cellen.includes(j)).length >= 3);
  // een rij cellen die niet op volgorde staat (bv. een ring rond een veld): op volgorde leggen door telkens naar een buur te stappen
  function opVolgorde(cellen) {
    if (cellen.length < 3 || cellen.every((c, k) => k === 0 || W.nb[c].includes(cellen[k - 1]))) return cellen;
    const S = new Set(cellen), rij = [cellen[0]], gezien = new Set(rij);
    while (rij.length < cellen.length) { const c = rij[rij.length - 1], j = W.nb[c].find(q => S.has(q) && !gezien.has(q)); if (j == null) break; rij.push(j); gezien.add(j); }
    if (rij.length < cellen.length) return cellen;
    if (W.nb[rij[rij.length - 1]].includes(rij[0])) rij.push(rij[0]);   // een gesloten ring
    return rij;
  }
  const RAND = new Map();
  const lijnVan = p => { if (p.lijn) return p.lijn;
    if (['veldmuur', 'omheining', 'tuinmuur'].includes(p.soort) && (p.vlak || isVlak(p.cellen))) { const c = p.vlak || p.cellen, k = p.soort + c.join('.') + JSON.stringify(p.poort ?? null); if (!RAND.has(k)) RAND.set(k, randLijn(p, c)); const r = RAND.get(k); if (r) return r; }
    return opVolgorde(p.cellen || [p.cel]).map(c => [W.cx(c), W.cz(c)]); };
  const middenVan = p => { if (p.cel != null) return [W.cx(p.cel), W.cz(p.cel)]; const L = lijnVan(p); let x = 0, z = 0; for (const q of L) { x += q[0]; z += q[1]; } return [x / L.length, z / L.length]; };
  const MUUR = { tuinmuur: { H: 1.6, dik: .55, kroon: 1 }, veldmuur: { H: .95, dik: .7, kroon: 1 }, stadsmuur: { H: 2.3, dik: .95, kroon: 1, steiger: 1 }, kade: { H: 1.3, dik: 1, kroon: 1 }, terras: { H: 1.2, dik: .7, kroon: 1 } };
  function teken(p) {
    const g = new Geo(), R = (() => { let a = (p.id * 7919 + 17) >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
    const ku = Math.max(0, Math.min(1, p.kunde ?? .6)), ruw = 1 - ku, ri = p.richting || '', mortel = ri === 'kalk' && ku > .3;
    const fase = p.fase || 'bouwen', v = fase === 'klaar' ? 1 : fase === 'bouwen' ? Math.max(0, Math.min(1, p.voortgang || 0)) : 0, mat = p.materiaal || {};
    const [mx, mz] = middenVan(p), werk = [];   // werk: plekken waar iemand staat te werken [x, z, hoek, soort]
    const lijn = lijnVan(p), uitzet = fase === 'uitzetten' || fase === 'aanvoer';
    // hopen op de werf: naast het werk, weg van de lijn
    const werfXZ = p.werf != null ? [W.cx(p.werf), W.cz(p.werf)] : [mx + 3.2 * Math.cos(p.id), mz + 3.2 * Math.sin(p.id)];
    if (fase !== 'klaar') { let k = 0; for (const [m, f] of Object.entries(mat)) { const a = k * 1.4 + p.id; hoop(g, werfXZ[0] + Math.cos(a) * 1.3 * (k > 0), werfXZ[1] + Math.sin(a) * 1.3 * (k > 0), m, Math.min(1, f), R); k++; } }
    const S = p.soort;
    if (MUUR[S] || S === 'omheining') {
      const D = MUUR[S] || { H: 1.2 }, segs = [];
      for (let k = 0; k + 1 < lijn.length; k++) { const [ax, az] = lijn[k], [bx, bz] = lijn[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.5)); for (let q = 0; q < n; q++) segs.push([ax + (bx - ax) * q / n, az + (bz - az) * q / n, ax + (bx - ax) * (q + 1) / n, az + (bz - az) * (q + 1) / n]); }
      if (!segs.length) segs.push([mx - .75, mz, mx + .75, mz]);
      const N = segs.length, front = v * (N + 1.5);   // de ploeg werkt aan een front van anderhalf stuk breed
      segs.forEach(([ax, az, bx, bz], k) => {
        const f = Math.max(0, Math.min(1, front - k)), an = Math.atan2(bz - az, bx - ax), out = [-Math.sin(an), Math.cos(an)];
        if (f <= 0 && fase !== 'klaar') { paal(g, ax, az, .7, .07); touw(g, [ax, az], [bx, bz]); if (k === N - 1) paal(g, bx, bz, .7, .07); return; }
        if (S === 'omheining') {   // palen, dan liggers van takken, dan dwars gevlochten twijgen
          const sch = (q) => (hh(p.id * 31 + k * 7 + q) - .5) * ruw * .5;   // lage kunde: scheve palen van ongelijke hoogte
          balk(g, [ax, gy(ax, az) - .2, az], [ax + sch(1), gy(ax, az) + 1.25 - ruw * hh(k) * .3, az + sch(2)], .13, KL.hout); if (k === N - 1 && f >= 1) balk(g, [bx, gy(bx, bz) - .2, bz], [bx + sch(3), gy(bx, bz) + 1.25, bz + sch(4)], .13, KL.hout);
          for (let l = 0; l < 3; l++) if (f > .35 + l * .2) balk(g, [ax, gy(ax, az) + .35 + l * .35, az], [bx, gy(bx, bz) + .35 + l * .35, bz], .07, KL.takken.clone().multiplyScalar(.9 + l * .07));
          if (f >= 1) for (let q = 1; q < 5; q++) { const t = q / 5, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = gy(x, z); balk(g, [x, y + .1, z], [x + Math.cos(an) * .25, y + 1.05, z + Math.sin(an) * .25], .04, KL.takken); }
        } else {
          muurStuk(g, ax, az, bx, bz, f, D.H, D.dik, S === 'stadsmuur' ? KL.raap : KL.steen, D.kroon, R, S === 'kade' ? M.METSEL : M.DROOG, ruw, mortel);
          if (D.steiger && f > .45 && f < 1) steiger(g, ax, az, bx, bz, D.H * f, out);
        }
        if (f > 0 && f < 1) werk.push([(ax + bx) / 2 + out[0] * 1.1, (az + bz) / 2 + out[1] * 1.1, an + Math.PI / 2, S === 'omheining' ? (f < .35 ? 'hakken' : 'vlechten') : 'metselen']);
      });
      if (S === 'terras' && v > .6) {   // de aanvulling achter de muur: aarde die laag na laag stijgt
        const cel = p.cellen || []; const f2 = (v - .6) / .4;
        for (const c of cel) { const x = W.cx(c), z = W.cz(c), y = gy(x, z); g.prism(Array.from({ length: 6 }, (_, q) => V.cornerXZ(x + 1.732 * Math.cos((30 + 60 * q) * Math.PI / 180), z + 1.732 * Math.sin((30 + 60 * q) * Math.PI / 180))), y - .1, y + f2 * 1.0, KL.aarde, M.AARDE, [0, 99]); }
      }
    } else if (S === 'hut') {
      // palen in een ring → vlechtwerk van twijgen → leem erover → spanten → riet van onder naar boven
      const r = 1.4, y = gy(mx, mz), np = 10, f = k => Math.max(0, Math.min(1, (v - k[0]) / (k[1] - k[0])));
      const fp = f([0, .2]), fv = f([.2, .45]), fl = f([.45, .65]), fs = f([.65, .78]), fr = f([.78, 1]);
      if (v > 0) voet(g, ring(mx, mz, r + .25), y);
      if (uitzet) { for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; paal(g, mx + Math.cos(a) * r, mz + Math.sin(a) * r, .5, .06); } touw(g, [mx - r, mz], [mx + r, mz], .4); }
      for (let k = 0; k < np; k++) { if (k / np >= fp && fp < 1) break; const a = k / np * 6.283, px = mx + Math.cos(a) * r, pz = mz + Math.sin(a) * r, sx = (R() - .5) * ruw * .35, sz = (R() - .5) * ruw * .35;
        if (ruw > .15) balk(g, [px, y - .3, pz], [px + sx, y + 1.75 + (R() - .5) * ruw * .3, pz + sz], .13 + R() * ruw * .06, KL.hout.clone().multiplyScalar(.9 + R() * ruw * .3)); else g.box(px, pz, y - .3, y + 1.75, .13, .13, a, KL.hout, M.HOUT, [0, 99]); }
      if (fp >= 1) g.box(mx, mz, y - .3, y + 2.9, .18, .18, 0, KL.hout, M.HOUT, [0, 99]);   // middenpaal
      const band = (h0, h1, rr, col, m) => { const n = 14; for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283; if (k === 1) continue;   // de deur (op de plaats van stuk 1)
        const A = [mx + Math.cos(a0) * rr, mz + Math.sin(a0) * rr], B = [mx + Math.cos(a1) * rr, mz + Math.sin(a1) * rr]; g.box((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, y + h0, y + h1, Math.hypot(B[0] - A[0], B[1] - A[1]) + .03, .12, Math.atan2(B[1] - A[1], B[0] - A[0]), col, m, [0, 99]); } };
      if (fv > 0) for (let l = 0; l < Math.ceil(fv * 9); l++) band(l * .19, l * .19 + .16, r, KL.takken.clone().multiplyScalar(.9 + (l % 2) * .15), M.HOUT);
      if (fl > 0) band(0, fl * 1.72, r + .07, KL.leem.clone().multiplyScalar(.95), M.PLEISTER);
      const top = [mx, y + 3.3, mz];
      if (fs > 0) for (let k = 0; k < 8; k++) { if (k / 8 >= fs) break; const a = k / 8 * 6.283 + .2; balk(g, [mx + Math.cos(a) * (r + .35), y + 1.55, mz + Math.sin(a) * (r + .35)], top, .09, KL.hout); }
      if (fr > 0) { const n = 16, lagen = 6, nl = Math.ceil(fr * lagen);
        for (let l = 0; l < nl; l++) { const t0 = l / lagen, t1 = Math.min(1, (l + 1.25) / lagen), r0 = (r + .45) * (1 - t0), r1 = (r + .45) * (1 - t1), y0 = y + 1.5 + t0 * 1.85, y1 = y + 1.5 + t1 * 1.85, col = KL.riet.clone().multiplyScalar(.88 + (l % 2) * .1);
          g.ref = [mx, y, mz];
          for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283; g.quad([mx + Math.cos(a0) * r0, y0, mz + Math.sin(a0) * r0], [mx + Math.cos(a1) * r0, y0, mz + Math.sin(a1) * r0], [mx + Math.cos(a1) * r1, y1, mz + Math.sin(a1) * r1], [mx + Math.cos(a0) * r1, y1, mz + Math.sin(a0) * r1], col, M.LEEMDAK, [0, 99], col, y0); }
          g.ref = null; } }
      if (v >= 1) { const a = 1.5 / 14 * 6.283; g.box(mx + Math.cos(a) * (r + .02), mz + Math.sin(a) * (r + .02), y, y + 1.45, .7, .14, a + Math.PI / 2, PAL.gat, M.GAT, [0, 99]); }
      if (v > 0 && v < 1) for (let k = 0; k < (p.werkers ?? 3); k++) { const a = k * 2.1 + .5; werk.push([mx + Math.cos(a) * (r + .9), mz + Math.sin(a) * (r + .9), a + Math.PI, v < .2 ? 'graven' : v < .45 ? 'vlechten' : v < .65 ? 'metselen' : 'hakken']); }
    } else if (S === 'trap' || S === 'zigzag') {
      // trap: treden tussen cellen met een hoogteverschil, van onder naar boven gelegd (in rots uitgehakt, elders gestapeld);
      // zigzag: een pad dat in haarspeldbochten de helling op gaat, met keermuurtjes aan de buitenkant, begaanbaar voor ezels.
      let cs = (p.cellen || [p.cel]).filter(c => c != null); if (cs.length && gy(W.cx(cs[0]), W.cz(cs[0])) > gy(W.cx(cs[cs.length - 1]), W.cz(cs[cs.length - 1]))) cs = cs.slice().reverse();
      const pts = cs.map(c => [W.cx(c), gy(W.cx(c), W.cz(c)), W.cz(c), c]);
      if (uitzet || v === 0) { for (const [x, , z] of pts) paal(g, x, z, .7, .07); for (let k = 0; k + 1 < pts.length; k++) touw(g, [pts[k][0], pts[k][2]], [pts[k + 1][0], pts[k + 1][2]]); }
      const stukken = [];   // [x, z, y-onder-hint, yTop, lengte, breedte, hoek, soort]
      if (S === 'trap') {
        for (let k = 0; k + 1 < pts.length; k++) {
          const [ax, ya, az, ca] = pts[k], [bx, yb, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az), an = Math.atan2(bz - az, bx - ax), rots = W.kind[ca] === K.ROTS || W.cliff?.[ca];
          const n = Math.max(1, Math.round(Math.abs(yb - ya) / .2)), lo = Math.min(ya, yb);
          if (Math.abs(yb - ya) < .15) { stukken.push([(ax + bx) / 2, (az + bz) / 2, ya, ya + .06, L, 1.3, an, 'vlak']); continue; }
          for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; stukken.push([x, z, lo, lo + (i + 1) * Math.abs(yb - ya) / n, L / n + .03, 1.3 + ruw * (R() - .5) * .3, an + (R() - .5) * ruw * .15, rots ? 'rots' : 'steen']); }
        }
      } else {
        const lijnP = [pts[0]];
        for (let k = 0; k + 1 < pts.length; k++) {
          const [ax, ya, az] = pts[k], [bx, yb, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az) || 1, px = -(bz - az) / L, pz = (bx - ax) / L;
          const m = Math.max(1, Math.round(Math.abs(yb - ya) / .5)), amp = Math.min(1.6, .6 + Math.abs(yb - ya) * .5);
          for (let q = 1; q <= m; q++) { const t = q / m, side = q === m ? 0 : (q % 2 ? 1 : -1); lijnP.push([ax + (bx - ax) * t + px * amp * side, ya + (yb - ya) * t, az + (bz - az) * t + pz * amp * side]); }
        }
        for (let k = 0; k + 1 < lijnP.length; k++) { const [ax, ya, az] = lijnP[k], [bx, yb, bz] = lijnP[k + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / .8)), an = Math.atan2(bz - az, bx - ax);
          for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, yt = ya + (yb - ya) * t; stukken.push([x, z, yt, yt + .08, Math.hypot(bx - ax, bz - az) / n + .1, 1.05 + (R() - .5) * ruw * .35, an, 'pad']); } }
      }
      const af = Math.ceil(v * stukken.length - 1e-6);
      stukken.forEach(([x, z, yo, yt, L, B, an, soort], k) => {
        if (k >= af) return;
        const ca = Math.cos(an), sa = Math.sin(an), hoek = [[-L / 2, -B / 2], [L / 2, -B / 2], [L / 2, B / 2], [-L / 2, B / 2]].map(([u, w2]) => [x + u * ca - w2 * sa, z + u * sa + w2 * ca]);
        let bodem = yt - .25; for (const [hx, hz] of hoek) bodem = Math.min(bodem, gy(hx, hz) - .25);
        if (soort === 'pad') {
          const plavei = ku > .7, col = plavei ? KL.steen.clone().multiplyScalar(.95) : KL.aarde.clone().lerp(KL.zand, .35);
          g.prism(hoek, bodem, yt, KL.raap.clone().multiplyScalar(.8), M.DROOG, [0, 99], { topCol: col, topMat: plavei ? M.PLAVEI : M.PAD });
          // keermuurtje aan de buitenkant waar de grond onder het pad wegzakt
          for (const zz of [-1, 1]) { const ex = x - sa * zz * B * .55, ez = z + ca * zz * B * .55; if (gy(ex, ez) < yt - .25) g.box(ex, ez, gy(ex, ez) - .2, yt + .18, L * (.9 + R() * .2), .3, an + (R() - .5) * ruw * .2, KL.raap.clone().multiplyScalar(.85 + R() * .2), M.DROOG, [0, 99]); }
        } else if (soort === 'vlak') g.prism(hoek, bodem, yt, KL.steen, M.PLAVEI, [0, 99]);
        else { const col = (soort === 'rots' ? PAL.rots.clone() : KL.steen.clone()).multiplyScalar(.88 - ruw * .06 + R() * (.1 + ruw * .2));
          g.prism(hoek, bodem, yt, col.clone().multiplyScalar(.9), soort === 'rots' ? M.ROTSTOP : M.DROOG, [0, 99], { topCol: col, topMat: soort === 'rots' ? M.ROTSTOP : M.PLAVEI });
          if (ku > .5) for (const zz of [-1, 1]) { const ex = x - sa * zz * (B / 2 + .15), ez = z + ca * zz * (B / 2 + .15); g.box(ex, ez, bodem, yt + .2, L + .02, .28, an, KL.raap.clone().multiplyScalar(.85 + R() * .15), M.DROOG, [0, 99]); } }   // wangen
      });
      if (v > 0 && v < 1 && stukken[af]) { const [x, z, , , , , an] = stukken[Math.min(af, stukken.length - 1)]; for (let k = 0; k < Math.min(2, p.werkers ?? 2); k++) werk.push([x + Math.cos(an + Math.PI / 2) * (k ? -1.1 : 1.1), z + Math.sin(an + Math.PI / 2) * (k ? -1.1 : 1.1), an + (k ? Math.PI / 2 : -Math.PI / 2), S === 'trap' ? (k ? 'stapelen' : 'hakken') : (k ? 'stapelen' : 'graven')]); }
    } else if (S === 'put') {
      const y = gy(mx, mz), fg = Math.min(1, v / .3), fs = Math.max(0, Math.min(1, (v - .3) / .45)), fw = Math.max(0, (v - .75) / .25);
      if (uitzet) { for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; paal(g, mx + Math.cos(a), mz + Math.sin(a), .5, .06); } }
      if (v > 0) voet(g, ring(mx, mz, 1.45), y);
      if (fg > 0) { g.prism(Array.from({ length: 10 }, (_, q) => [mx + Math.cos(q * .628) * .8, mz + Math.sin(q * .628) * .8]), y - .02, y + .02, C('#1e1b18'), M.GAT, [0, 99]);
        hoop(g, mx + 2, mz + .6, 'aarde', fg * (1 - fs * .6), R); }
      if (fs > 0) for (let l = 0; l < Math.ceil(fs * 3); l++) for (let k = 0; k < 10; k++) { const a = (k + (l % 2) * .5) / 10 * 6.283; g.box(mx + Math.cos(a) * 1.0, mz + Math.sin(a) * 1.0, y + l * .27 - .05, y + l * .27 + .25, .62, .38, a + Math.PI / 2, KL.steen.clone().multiplyScalar(.88 + R() * .2), M.DROOG, [0, 99]); }
      if (fw > 0) { for (const s of [-1, 1]) if (fw > (s < 0 ? 0 : .3)) paal(g, mx + s * 1.15, mz, 1.9, .14); if (fw > .6) balk(g, [mx - 1.2, y + 1.6, mz], [mx + 1.2, y + 1.6, mz], .16, KL.hout); if (fw >= 1) { balk(g, [mx, y + 1.6, mz], [mx, y + .9, mz], .02, KL.touw); g.box(mx, mz, y + .6, y + .9, .3, .3, 0, KL.hout, M.HOUT, [0, 99]); } }
      if (v > 0 && v < 1) for (let k = 0; k < Math.min(2, p.werkers ?? 2); k++) werk.push([mx + (k ? -1.7 : 1.7), mz + .3, k ? 0 : Math.PI, v < .3 ? 'graven' : 'metselen']);
    } else {
      // gebouwen: huis, graanschuur, stortbak, kalkoven, toren
      const T = { huis: [4.4, 3.6, 2.8], graanschuur: [6, 4.4, 3.2], stortbak: [4, 3, 1.3], toren: [3.2, 3.2, 7], kalkoven: [3.2, 3.2, 2.6] }[S] || [4, 3.4, 2.6];
      const [fw, fd, H] = T, an = p.hoek || 0, ca = Math.cos(an), sa = Math.sin(an), y = gy(mx, mz), P = (u, w2) => [mx + u * ca - w2 * sa, mz + u * sa + w2 * ca];
      const hoeken = [P(-fw / 2, -fd / 2), P(fw / 2, -fd / 2), P(fw / 2, fd / 2), P(-fw / 2, fd / 2)];
      if (uitzet) { for (const [x, z] of hoeken) paal(g, x, z, .6, .07); for (let k = 0; k < 4; k++) touw(g, hoeken[k], hoeken[(k + 1) % 4], .45); }
      if (v > 0) voet(g, S === 'kalkoven' ? ring(mx, mz, 2.0) : [P(-fw / 2 - .3, -fd / 2 - .3), P(fw / 2 + .3, -fd / 2 - .3), P(fw / 2 + .3, fd / 2 + .3), P(-fw / 2 - .3, fd / 2 + .3)], y);
      const fm = S === 'kalkoven' ? v : Math.min(1, v / .72), fdak = Math.max(0, Math.min(1, (v - .72) / .2)), fpl = Math.max(0, (v - .92) / .08);
      if (S === 'kalkoven') {   // een ronde oven van breuksteen, met een stookgat
        const lagen = Math.ceil(fm * 9); for (let l = 0; l < lagen; l++) for (let k = 0; k < 12; k++) { const a = (k + (l % 2) * .5) / 12 * 6.283; if (k === 0 && l < 4) continue; g.box(mx + Math.cos(a) * 1.5, mz + Math.sin(a) * 1.5, y + l * .29 - .1, y + l * .29 + .27, .8, .5, a + Math.PI / 2, KL.raap.clone().multiplyScalar(.85 + R() * .2), M.DROOG, [0, 99]); }
        if (v > .1 && v < 1) steiger(g, ...P(-1.6, -1.9), ...P(1.6, -1.9), Math.max(.6, fm * 2.6), [-sa, ca].map(q => -q));
      } else {
        const lagen = Math.round(H / .32), nl = Math.ceil(fm * lagen), cel0 = p.cel ?? V.heightAt(W, terr, mx, mz).i, steenLok = (V.rockCol ? V.rockCol(W.geo[cel0]) : KL.raap.clone()).lerp(C('#c9b48e'), .35), wcol = S === 'stortbak' ? KL.steen : steenLok;   // steen van de plek zelf, iets warmer
        for (let k = 0; k < 4; k++) {
          const [ax, az] = hoeken[k], [bx, bz] = hoeken[(k + 1) % 4], L = Math.hypot(bx - ax, bz - az), a2 = Math.atan2(bz - az, bx - ax), n = Math.max(2, Math.round(L / .65));
          for (let l = 0; l < nl; l++) { const yy = y - .2 + l * .32, h = l * .32;
            for (let q = 0; q < n; q++) { const t = (q + .5 + (l % 2) * .3) / n; if (t > 1) continue;
              const deur = k === 0 && S !== 'stortbak' && Math.abs(t - .5) < .14 && h < 2.0, raam = k === 1 && S === 'huis' && Math.abs(t - .5) < .12 && h > 1.1 && h < 1.75;
              if (deur || raam) continue;
              const x = ax + (bx - ax) * t, z = az + (bz - az) * t, dy = (R() - .5) * ruw * .08; g.box(x, z, yy + dy, yy + .32 + dy, L / n * (.92 - ruw * .3 + R() * (.1 + ruw * .4)) * (mortel ? .9 : 1), .55 + (R() - .5) * ruw * .15, a2 + (R() - .5) * (.03 + ruw * .25), wcol.clone().multiplyScalar(.88 - ruw * .08 + R() * (.14 + ruw * .18)), M.DROOG, [0, 99]); }
            if (mortel) { const gat = k === 0 && S !== 'stortbak' && h < 2.0 ? [.36, .64] : k === 1 && S === 'huis' && h > 1.1 && h < 1.75 ? [.38, .62] : null;   // de kalkkern, niet door deur of raam
              for (const [t0, t1] of gat ? [[0, gat[0]], [gat[1], 1]] : [[0, 1]]) { const tm = (t0 + t1) / 2; g.box(ax + (bx - ax) * tm, az + (bz - az) * tm, yy, yy + .31, L * (t1 - t0) - .06, .42, a2, KL.kalk.clone().multiplyScalar(.92), M.PLEISTER, [0, 99]); } } }
          // lateien boven deur en raam
          if (k === 0 && nl * .32 > 2.1 && S !== 'stortbak') { const [x, z] = P(0, -fd / 2); g.box(x, z, y + 1.85, y + 2.05, 1.3, .6, an, KL.hout, M.HOUT, [0, 99]); }
          // steiger vanaf borsthoogte, aan de buitenkant
          if (fm > .4 && fm < 1 && H > 2) { const out = [Math.sin(a2), -Math.cos(a2)]; steiger(g, ax, az, bx, bz, fm * H, out); }
        }
        if (fdak > 0 && S !== 'stortbak') {   // dakbalken dwars over de korte zijde, dan riet en leem, of een zadeldak met pannen (schuur)
          const nb = Math.max(1, Math.ceil(fdak * 2.5 * 7)); for (let q = 0; q < Math.min(7, nb); q++) { const u = -fw / 2 + .3 + q * (fw - .6) / 6, A = P(u, -fd / 2 - .25), B = P(u, fd / 2 + .25); balk(g, [A[0], y + H + .05, A[1]], [B[0], y + H + .05, B[1]], .2, KL.hout); }
          if (fdak > .45) g.box(mx, mz, y + H + .15, y + H + .25, fw + .3, fd + .3, an, KL.riet, M.LEEMDAK, [0, 99]);
          if (fdak > .75) { if (S === 'graanschuur') { const roof = PAL.dak; g.ref = [mx, y, mz]; const A = P(-fw / 2 - .3, -fd / 2 - .3), B = P(fw / 2 + .3, -fd / 2 - .3), Cc = P(fw / 2 + .3, fd / 2 + .3), D = P(-fw / 2 - .3, fd / 2 + .3), E = P(-fw / 2 - .3, 0), F = P(fw / 2 + .3, 0), yr = y + H + .25, yt = yr + 1.3;
              g.quad([A[0], yr, A[1]], [B[0], yr, B[1]], [F[0], yt, F[1]], [E[0], yt, E[1]], roof, M.LEEMDAK, [0, 99], roof, yr); g.quad([D[0], yr, D[1]], [Cc[0], yr, Cc[1]], [F[0], yt, F[1]], [E[0], yt, E[1]], roof, M.LEEMDAK, [0, 99], roof, yr); g.ref = null; }
            else { // plat dak van aangestampte leem op balken: de balkkoppen steken uit de gevel, een lage borstwering, een schoorsteen
              const leem = PAL.dak.clone().lerp(KL.leem, .55);
              g.box(mx, mz, y + H + .25, y + H + .45, fw + .35, fd + .35, an, leem, M.LEEMDAK, [0, 99]);
              for (const [u0, w0, u1, w1] of [[-fw / 2 - .17, -fd / 2 - .17, fw / 2 + .17, -fd / 2 - .17], [fw / 2 + .17, -fd / 2 - .17, fw / 2 + .17, fd / 2 + .17], [fw / 2 + .17, fd / 2 + .17, -fw / 2 - .17, fd / 2 + .17], [-fw / 2 - .17, fd / 2 + .17, -fw / 2 - .17, -fd / 2 - .17]]) {
                const A = P(u0, w0), B = P(u1, w1); g.box((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, y + H + .45, y + H + .62, Math.hypot(B[0] - A[0], B[1] - A[1]) + .1, .16, Math.atan2(B[1] - A[1], B[0] - A[0]), leem.clone().multiplyScalar(.93), M.LEEMDAK, [0, 99]); }
              for (let q = 0; q < 6; q++) { const u = -fw / 2 + .45 + q * (fw - .9) / 5; for (const sd of [-1, 1]) { const A = P(u, sd * (fd / 2 + .42)); g.box(A[0], A[1], y + H + .02, y + H + .2, .17, .3, an + Math.PI / 2, KL.hout.clone().multiplyScalar(.85 + R() * .2), M.HOUT, [0, 99]); } }
              if (S === 'huis') { const [cx2, cz2] = P(fw / 2 - .55, fd / 2 - .5); g.box(cx2, cz2, y + H + .45, y + H + 1.25, .5, .5, an, wcol.clone().multiplyScalar(.95), M.DROOG, [0, 99]); g.box(cx2, cz2, y + H + 1.25, y + H + 1.32, .62, .62, an, KL.steen, M.DROOG, [0, 99]); }
            } }
        }
        // af: een houten deur in de opening, een luik voor het raam, een stenen bank naast de deur, gekalkte omlijsting
        if (v >= .999 && S !== 'stortbak') { const deurK = C(['#6b4a30', '#4f5e6e', '#6e5a3a', '#5a6a4a'][Math.floor(hh(p.id * 13) * 4)]);
          { const [x, z] = P(0, -fd / 2 + .12); g.box(x, z, y - .05, y + 1.8, .86, .07, an, deurK, M.HOUT, [0, 99]); const [x2, z2] = P(0, -fd / 2 - .02); g.box(x2, z2, y + 1.8, y + 1.86, 1.15, .12, an, KL.kalk, M.PLEISTER, [0, 99]); g.box(x2, z2, y - .1, y + .04, 1.1, .45, an, KL.steen, M.DROOG, [0, 99]); }
          if (S === 'huis') { const [x, z] = P(fw / 2 - .1, 0); g.box(x, z, y + 1.15, y + 1.7, .07, .6, an, deurK.clone().multiplyScalar(1.1), M.HOUT, [0, 99]); const [bx2, bz2] = P(-fw / 2 + .7, -fd / 2 - .45); g.box(bx2, bz2, y - .1, y + .42, 1.2, .42, an, wcol.clone().multiplyScalar(.9), M.DROOG, [0, 99]); g.box(bx2, bz2, y + .42, y + .48, 1.25, .48, an, KL.steen, M.DROOG, [0, 99]); }
          if (S === 'graanschuur') for (const u of [-fw / 2 - .25, fw / 2 + .25]) { const [x, z] = P(u, -fd / 2 + .6); g.box(x, z, y - .1, y + H * .7, .5, .7, an, wcol.clone().multiplyScalar(.9), M.DROOG, [0, 99]); }   // steunberen
        }
        if (fpl > 0 && (p.kunde == null || ri === 'pleister')) {   // pleister: de muren worden laag na laag gepleisterd (alleen wie pleisteren kent; zonder kunde-gegeven zoals vroeger); kalk = gemetseld met zichtbare voegen
          const ph = (S === 'stortbak' ? H : H) * fpl;
          for (let k = 0; k < 4; k++) { const [ax, az] = hoeken[k], [bx, bz] = hoeken[(k + 1) % 4], a2 = Math.atan2(bz - az, bx - ax), out = [Math.sin(a2), -Math.cos(a2)]; g.box((ax + bx) / 2 + out[0] * .3, (az + bz) / 2 + out[1] * .3, y - .1, y + ph, Math.hypot(bx - ax, bz - az) + .62, .04, a2, ri === 'pleister' && ku < .6 ? KL.leem.clone().lerp(KL.kalk, .45) : KL.kalk, M.PLEISTER, [0, 99]); }
        }
      }
      if (v > 0 && v < 1) for (let k = 0; k < (p.werkers ?? 3); k++) { const [ax, az] = hoeken[k % 4], [bx, bz] = hoeken[(k + 1) % 4], a2 = Math.atan2(bz - az, bx - ax), out = [Math.sin(a2), -Math.cos(a2)]; werk.push([(ax + bx) / 2 + out[0] * 1.2, (az + bz) / 2 + out[1] * 1.2, a2 - Math.PI / 2, v > .72 && v < .92 ? 'hakken' : 'metselen']); }
    }
    if (fase === 'uitzetten' && !werk.length) werk.push([mx + 1.5, mz + 1.5, 0, 'graven']);
    return { geo: g.geometry(), werk, werf: werfXZ };
  }

  /* ---------- bijhouden ---------- */
  function sleutel(p) { return [p.soort, p.fase, Math.round((p.voortgang || 0) * 80), Object.entries(p.materiaal || {}).map(([k, f]) => k + Math.round(f * 12)).join(','), (p.cellen || []).join('.'), (p.lijn || []).flat().map(x => x.toFixed(1)).join('.'), p.cel, p.hoek, p.werkers, Math.round((p.kunde ?? .6) * 10), p.richting || '', p.metKind || 0].join('|'); }
  function zet(nieuw) {
    lijst = nieuw.slice(); const ids = new Set(nieuw.map(p => p.id));
    for (const [id, o] of per) if (!ids.has(id)) { groep.remove(o.mesh); o.mesh.geometry.dispose(); per.delete(id); }
    for (const p of nieuw) {
      const k = sleutel(p), oud = per.get(p.id); if (oud && oud.k === k) { oud.p = p; continue; }
      const r = teken(p);
      if (oud) { oud.mesh.geometry.dispose(); oud.mesh.geometry = r.geo; Object.assign(oud, { k, p, werk: r.werk, werf: r.werf }); }
      else { const mesh = new THREE.Mesh(r.geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.pick = 'bouwplaats'; mesh.userData.id = p.id; groep.add(mesh); per.set(p.id, { k, p, mesh, werk: r.werk, werf: r.werf }); }
    }
    // werkers: aan het werk op het front, of bij de hopen als het werk stilligt
    const L = []; let n = 0;
    for (const [id, o] of per) {
      const p = o.p; if (p.fase === 'klaar' || p.fase === 'aanvoer') continue;
      if (p.wacht) { for (let k = 0; k < Math.min(3, p.werkers ?? 2); k++) L.push({ id: 900000 + id * 8 + k, soort: 'mens', werk: { x: o.werf[0] + Math.cos(k * 2) * 1.6, z: o.werf[1] + Math.sin(k * 2) * 1.6, hoek: k * 2 + Math.PI, soort: 'wachten' } }); continue; }
      o.werk.forEach(([x, z, hoek, soort], k) => { if (k < (p.werkers ?? 3)) L.push({ id: 900000 + id * 8 + k, soort: 'mens', werk: { x, z, hoek, soort, metKind: k < (p.metKind === true ? 1 : p.metKind || 0) || undefined }, wie: p.wie?.[k] }); });
    }
    werkers.zet(L);
  }
  function weg(id) { const o = per.get(id); if (!o) return; groep.remove(o.mesh); o.mesh.geometry.dispose(); per.delete(id); zet(lijst.filter(p => p.id !== id)); }
  function update(dt, t) { werkers.update(dt, t); }
  function wis() { zet([]); }
  return { groep, zet, weg, wis, update, get lijst() { return lijst; }, werkers };
}

/* De dorpsboom: een steeneik die bij het stichten geplant wordt en met het dorp meegroeit.
     api.dorpsboom.zet({ cel, geplant, leeftijd })   cel = waar hij staat; leeftijd in jaren (mag een kommagetal zijn)
     api.dorpsboom.groei(leeftijd), api.dorpsboom.weg(), api.dorpsboom.info → { cel, leeftijd, hoogte, kroon }
   Groeimodel (steeneik, Quercus ilex: traag, groenblijvend, brede ronde kruin):
     hoogte  .5 + 9 (1 − e^(−(a/14)^1,5)) m   kruinstraal .2 + 4.4 (1 − e^(−(a/13)^1,5)) m   stam .03 + .9 (1 − e^(−a/30)) m
     (jaar 3: 1,3 m hoog; jaar 10: 4,6 m, kruin 4,7 m breed; jaar 20: 7,9 m; jaar 50: 9,4 m)
     jaar 0-3: kniehoog boompje aan een steunpaal, met een kringetje stenen tegen de geiten
     jaar 4-9: jonge boom, de stenen kring wordt breder
     vanaf jaar 10: een lage zitrand van stenen rond de stam; de kruin geeft schaduw over een cirkel van ~5 m
     vanaf jaar 35: de stam splitst in twee of drie zware armen, schors donkerder.
   Elke boom is anders (vorm van de kruin, scheefstand) volgens zijn cel; dezelfde cel geeft altijd dezelfde boom. */
export function maakDorpsboom({ THREE, V, W, terr, scene, mat }) {
  const { Geo, PAL, M } = V, C = s => new THREE.Color(s);
  let mesh = null, staat = null;
  const gy = (x, z) => V.terrainY(W, terr, x, z);
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // een tak of stam als zeskantige kegel tussen twee punten
  function tak(g, A, B, r0, r1, col) {
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = Math.hypot(dx, dy, dz) || 1e-6;
    let ux = -dz, uy = 0, uz = dx, ul = Math.hypot(ux, uz); if (ul < 1e-4) { ux = 1; uz = 0; ul = 1; } ux /= ul; uz /= ul;
    const vx = (dy * uz - dz * uy) / L, vy = (dz * ux - dx * uz) / L, vz = (dx * uy - dy * ux) / L;
    const P = (Q, r, k) => { const a = k / 6 * 6.283, c = Math.cos(a) * r, s = Math.sin(a) * r; return [Q[0] + ux * c + vx * s, Q[1] + vy * s, Q[2] + uz * c + vz * s]; };
    g.ref = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
    for (let k = 0; k < 6; k++) g.quad(P(A, r0, k), P(A, r0, k + 1), P(B, r1, k + 1), P(B, r1, k), col, M.STAM, [0, 99], col, A[1]);
    g.ref = null;
  }
  // een bol blad: een icosaëder, opgedeeld en met ruis ingedeukt, zodat elke bol een eigen vorm heeft
  const ICO = (() => { const t = (1 + Math.sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => { const l = Math.hypot(...p); return p.map(q => q / l); });
    let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const mid = new Map(), m = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!mid.has(k)) { const p = v[a].map((q, i) => (q + v[b][i]) / 2), l = Math.hypot(...p); v.push(p.map(q => q / l)); mid.set(k, v.length - 1); } return mid.get(k); };
    f = f.flatMap(([a, b, c]) => { const ab = m(a, b), bc = m(b, c), ca = m(c, a); return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]; });
    return { v, f }; })();
  function bol(g, x, y, z, rx, ry, rz, col, R) {
    const n = ICO.v.map(p => 1 + (R() - .5) * .28);
    const P = i => [x + ICO.v[i][0] * rx * n[i], y + ICO.v[i][1] * ry * n[i], z + ICO.v[i][2] * rz * n[i]];
    g.ref = [x, y, z];
    for (const [a, b, c] of ICO.f) { const cc = col.clone().multiplyScalar(.86 + R() * .22 + (ICO.v[a][1] + 1) * .06); g.tri(P(a), P(c), P(b), cc, M.LOOF, [0, 99], cc, y - ry); }
    g.ref = null;
  }
  /* de soorten: elk zijn eigen groei en karakter. H/rc = hoogte en kroonstraal op 60 jaar (m), tau = jaren tot ~2/3 daarvan, stam = hoogte
     van de eerste vertakking (deel van H), arm = aantal hoofdtakken, hoek = hoe ver ze uitwaaieren (0 rechtop .. 1 horizontaal), op = hoe
     sterk de takken naar boven buigen, diep = vertakkingsdiepte, klomp = grootte van een bladklomp (deel van rc), dicht = kans op een klomp
     per takeinde, kronkel = hoe grillig stam en takken lopen, val = bladverliezend (kaal in de winter), knot = geknot (moerbei) */
  const SOORT = {
    steeneik: { naam: 'steeneik', H: 12, rc: 6.5, tau: 26, stam: .22, arm: 4, hoek: .62, op: .25, diep: 3, klomp: .27, dicht: .82, kronkel: .35,
      bark: ['#4b443c', '#3f3933'], blad: ['#4b5d38', '#516435', '#465833'], tekst: 'altijd groen, donker en dicht; breed en laag, geeft het hele jaar schaduw' },
    plataan: { naam: 'plataan', H: 19, rc: 8.5, tau: 18, stam: .3, arm: 4, hoek: .45, op: .45, diep: 3, klomp: .32, dicht: .72, kronkel: .2, val: 1, vlek: 1,
      bark: ['#b9b08e', '#8f8a6a', '#d8d2b8', '#7c7a5e'], blad: ['#6f8a45', '#7a944c', '#66803f'], herfst: ['#b59a4a', '#a8823e', '#c4a65a'], tekst: 'snel en hoog, gevlekte schors; breed bladerdak in de zomer, kaal in de winter: zon op het plein' },
    moerbei: { naam: 'moerbei', H: 8, rc: 6, tau: 16, stam: .28, arm: 5, hoek: .72, op: .15, diep: 2, klomp: .3, dicht: .8, kronkel: .45, val: 1, knot: 1,
      bark: ['#7a6650', '#6b5844'], blad: ['#6e8f3f', '#79994a', '#66863a'], herfst: ['#c9b04a', '#d1b952', '#b89c3e'], tekst: 'laag en breed, vaak geknot; vruchten en blad voor de zijderups, kaal in de winter' },
    johannesbrood: { naam: 'johannesbrood', H: 9, rc: 6, tau: 30, stam: .14, arm: 3, hoek: .7, op: .1, diep: 3, klomp: .33, dicht: .85, kronkel: .4, laag: 1,
      bark: ['#6a5a4c', '#5d4f43'], blad: ['#486a34', '#507339', '#436231'], tekst: 'traag, laag en koepelvormig tot op de grond; peulen voor mens en dier, altijd groen' },
    olijf: { naam: 'olijf', H: 7, rc: 4.8, tau: 34, stam: .25, arm: 3, hoek: .55, op: .3, diep: 3, klomp: .24, dicht: .7, kronkel: .8, getwist: 1,
      bark: ['#7a7366', '#6b6559', '#857d6e'], blad: ['#8a9a78', '#94a383', '#82926f'], tekst: 'traag en knoestig, wordt eeuwen oud; zilvergrijs, ijl bladerdak, olie en schaduw' },
  };
  const maten = (a, S) => { const f = 1 - Math.exp(-((Math.max(.3, a) / S.tau) ** 1.25)), f60 = 1 - Math.exp(-((60 / S.tau) ** 1.25));
    return { H: .6 + (S.H - .6) * f / f60, rc: .2 + (S.rc - .2) * f / f60, d: .035 + (S.H / 13) * .85 * (1 - Math.exp(-a / (S.tau * 1.3))) }; };
  // de boom zelf: stam, hoofdtakken die zich splitsen, bladklompen aan de takeinden met open plekken ertussen (de kruin is ijl genoeg om
  // takken en hemel door te zien). Elke boom kiest zijn eigen vertakking uit zijn zaad; seizoen: 0 lente, 1 zomer, 2 herfst, 3 winter.
  function boom(g, x, y, z, S, a, seizoen, R) {
    const { H, rc, d } = maten(a, S), pick = A => C(A[Math.floor(R() * A.length) % A.length]);
    const bark = S.bark.map(C), schors = () => S.vlek ? bark[Math.floor(R() * bark.length)] : bark[0].clone().lerp(bark[1], R()).multiplyScalar(a > 40 ? .88 : 1);
    const kaal = S.val && seizoen === 3, herfst = S.val && seizoen === 2;
    const bladK = () => herfst ? pick(S.herfst) : pick(S.blad);
    const lean = (R() - .5) * .22, la = R() * 6.283;
    const jong = a < 4;
    const stamH = Math.max(.5, H * S.stam * (jong ? 1.6 : 1));
    // de stam: in stukken, zodat hij kan kronkelen (olijf: getwist en bij oude bomen gespleten in twee of drie strengen)
    const strengen = S.getwist && a > 25 ? 2 + (R() < .4 ? 1 : 0) : 1, toppen = [];
    for (let st = 0; st < strengen; st++) {
      const off = strengen > 1 ? st / strengen * 6.283 + R() * .4 : 0, ro = strengen > 1 ? d * .38 : 0;
      let P = [x + Math.cos(off) * ro, y - .25, z + Math.sin(off) * ro], r = d * (strengen > 1 ? .4 : .62);
      const n = jong ? 2 : 4;
      for (let k = 1; k <= n; k++) {
        const t = k / n, kr = S.kronkel * (jong ? .2 : 1), tw = S.getwist ? off + t * 2.4 : la;
        const Q = [x + Math.cos(la) * lean * stamH * t + Math.cos(tw + k) * kr * d * 1.4 + Math.cos(off) * ro * (1 - t * .6), y + stamH * t, z + Math.sin(la) * lean * stamH * t + Math.sin(tw + k) * kr * d * 1.4 + Math.sin(off) * ro * (1 - t * .6)];
        const r1 = r * (1 - .12 * t); tak(g, P, Q, r, r1, schors()); P = Q; r = r1; }
      toppen.push([P, r]);
    }
    // voet: wortelaanzet bij oude bomen
    if (a > 20) for (let k = 0; k < 5; k++) { const an = la + k * 1.26 + R() * .4, L = d * (1 + R()); tak(g, [x + Math.cos(an) * L, y - .15, z + Math.sin(an) * L], [x, y + d * .9, z], d * .18, d * .36, bark[0].clone().multiplyScalar(.9)); }
    // takken: recursief; elk einde krijgt (met kans dicht) een bladklomp
    const eind = [];
    function tak2(P, dir, len, r, diep) {
      const Q = [P[0] + dir[0] * len, P[1] + dir[1] * len, P[2] + dir[2] * len];
      tak(g, P, Q, r, r * .62, schors());
      if (diep <= 0 || r < .012) { eind.push([Q, len]); return; }
      const n = diep === S.diep && S.knot ? 4 + Math.floor(R() * 3) : 2 + (R() < .35 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const an = Math.atan2(dir[2], dir[0]) + (k - (n - 1) / 2) * (1.1 + R() * .5) + (R() - .5) * .6;
        const hor = Math.hypot(dir[0], dir[2]), up = Math.min(.95, Math.max(-.2, dir[1] * .7 + S.op * .5 + (R() - .4) * .3));
        const h2 = Math.sqrt(Math.max(.05, 1 - up * up)) * (hor > .05 ? 1 : 1), nd = [Math.cos(an) * h2, up, Math.sin(an) * h2];
        tak2(Q, nd, len * (.62 + R() * .2), r * .62, diep - 1);
      }
    }
    const diep = jong ? 1 : a < 12 ? 2 : S.diep;
    for (const [T0, r0] of toppen) {
      const n = strengen > 1 ? 2 : (jong ? 3 : S.arm + (R() < .4 ? 1 : 0));
      for (let k = 0; k < n; k++) {
        const an = la + k / n * 6.283 + (R() - .5) * .9, hk = S.hoek * (.8 + R() * .4), up = Math.cos(hk * Math.PI / 2) * .9 + .1;
        const h2 = Math.sqrt(Math.max(.05, 1 - up * up));
        const len = Math.max(.3, (S.laag ? rc * .72 : rc * .62) * (.8 + R() * .35)) * (jong ? .8 : 1) / (diep > 2 ? 1.6 : diep > 1 ? 1.3 : 1);
        // de hoofdtak start iets onder de top (zo wordt de stam een vork en geen bezem)
        const P0 = [T0[0], T0[1] - R() * stamH * .15, T0[2]];
        tak2(P0, [Math.cos(an) * h2, up, Math.sin(an) * h2], len, r0 * .7, diep - 1);
      }
      if (S.knot && a > 8) for (let k = 0; k < 6; k++) { const an = R() * 6.283; g.ref = null; bol(g, T0[0] + Math.cos(an) * r0, T0[1] + R() * .2, T0[2] + Math.sin(an) * r0, r0 * .7, r0 * .6, r0 * .7, bark[0].clone().multiplyScalar(.85), R); }   // de knobbelige knotkop
    }
    // bladklompen: open kruin, met ruimte tussen de klompen; jong boompje: een paar kleine bosjes
    if (!kaal) for (const [Q, len] of eind) {
      if (R() > S.dicht) continue;
      const s0 = Math.max(.22, rc * S.klomp * (.75 + R() * .5)) * (jong ? .7 : 1), plat = S.laag ? .7 : .62;
      const kl = bladK();
      bol(g, Q[0], Q[1] + s0 * .2, Q[2], s0, s0 * plat, s0, kl, R);
      if (!jong && R() < .55) { const an = R() * 6.283, s1 = s0 * (.55 + R() * .25); bol(g, Q[0] + Math.cos(an) * s0 * .8, Q[1] + s0 * (R() - .2) * .5, Q[2] + Math.sin(an) * s0 * .8, s1, s1 * plat, s1, kl.clone().multiplyScalar(.93 + R() * .12), R); }
    }
    else if (S.val && R() < .3) { /* winter: enkele verdroogde bladeren blijven hangen */ }
    // johannesbrood: oude bomen hangen tot op de grond
    if (S.laag && !jong && a > 15) for (let k = 0; k < 5; k++) { const an = la + k / 5 * 6.283 + R() * .5, rr = rc * (.78 + R() * .15), s1 = rc * .2; bol(g, x + Math.cos(an) * rr, y + s1 * .9, z + Math.sin(an) * rr, s1, s1 * .75, s1, bladK().multiplyScalar(.9), R); }
    return { H, rc, d, stamH };
  }
  function teken() {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }
    if (!staat) return;
    const a = Math.max(0, staat.leeftijd), c = staat.cel, S = SOORT[staat.soort] || SOORT.steeneik, R = rng(c * 9301 + 49297 + staat.soort.length * 7919), g = new Geo();
    const x = W.cx(c) + (R() - .5) * .6, z = W.cz(c) + (R() - .5) * .6, y = gy(x, z), steen = PAL.rots.clone();
    const { H, rc, d } = boom(g, x, y, z, S, a, V.SEASON?.i ?? 1, R); staat.seizoen = V.SEASON?.i ?? 1;
    // jong: een steunpaal met een touwtje
    if (a < 4) { const px = x + .22, pz = z + .1; g.box(px, pz, y - .2, y + Math.min(1.3, H * .9), .05, .05, 0, PAL.hout, M.HOUT, [0, 99]); g.box((x + px) / 2, (z + pz) / 2, y + H * .45, y + H * .45 + .03, .24, .03, Math.atan2(pz - z, px - x), C('#e8dcc0'), M.HOUT, [0, 99]); }
    // de kring stenen: klein en los bij een jong boompje, een zitrand met dekstenen vanaf tien jaar
    if (a < 10) { const r = a < 4 ? .55 : 1.1, n = a < 4 ? 9 : 14;
      for (let k = 0; k < n; k++) { const an = k / n * 6.283 + R() * .2; g.box(x + Math.cos(an) * r, z + Math.sin(an) * r, y - .15, y + .12 + R() * .1, .24 + R() * .1, .2, an + Math.PI / 2, steen.clone().multiplyScalar(.85 + R() * .25), M.ROTSTOP, [0, 99]); } }
    else { const r = d / 2 + 1.5, n = 22, yt = y + .45;
      for (let k = 0; k < n; k++) { const an = k / n * 6.283, px = x + Math.cos(an) * r, pz = z + Math.sin(an) * r, gg = Math.min(y, gy(px, pz));
        g.box(px, pz, gg - .2, yt, .5, .42, an + Math.PI / 2, steen.clone().multiplyScalar(.82 + R() * .2), M.DROOG, [0, 99]);
        g.box(px, pz, yt, yt + .09, .56, .55, an + Math.PI / 2, steen.clone().multiplyScalar(1.02 + R() * .08), M.DROOG, [0, 99]); }
      // binnen de rand: aangestampte aarde en wat afgevallen blad
      g.prism(Array.from({ length: 16 }, (_, q) => [x + Math.cos(q / 16 * 6.283) * (r - .2), z + Math.sin(q / 16 * 6.283) * (r - .2)]), y - .1, y + .05, C('#8a7558'), M.AARDE, [0, 99]); }
    mesh = new THREE.Mesh(g.geometry(), mat); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.pick = 'dorpsboom'; mesh.name = 'dorpsboom'; scene.add(mesh);
    staat.info = { cel: c, leeftijd: a, hoogte: H, kroon: rc, x, z };
  }
  return {
    zet(o) { staat = { cel: o.cel, soort: SOORT[o.soort] ? o.soort : 'steeneik', geplant: o.geplant ?? 0, leeftijd: o.leeftijd ?? 0 }; teken(); return staat.info; },
    // het seizoen veranderde: bladverliezers opnieuw tekenen (herfstkleur, kaal in de winter)
    seizoen() { if (staat && SOORT[staat.soort].val && staat.seizoen !== (V.SEASON?.i ?? 1)) teken(); },
    soorten: Object.fromEntries(Object.entries(SOORT).map(([k, S]) => [k, { naam: S.naam, tekst: S.tekst, val: !!S.val, hoogte60: S.H, kroon60: S.rc }])),
    // voorbeeld(soort, leeftijd, seizoen) → THREE.Mesh van de boom alleen (zonder zitrand), voet op (0,0,0); voor een voorvertoning
    voorbeeld(soort, a, seiz = 1, zaad = 1) { const S = SOORT[soort] || SOORT.steeneik, g = new Geo(), R = rng(zaad * 9301 + 49297 + soort.length * 7919);
      const m = boom(g, 0, 0, 0, S, a, seiz, R); const me = new THREE.Mesh(g.geometry(), mat); me.userData.maat = m; return me; },
    /* plein(cel, n) → cellen: een dorpsplein met een organische vorm rond de boom. Groeit vanuit cel naar vlakke, bebouwbare buren
       (helling en hoogteverschil tellen zwaar, wat ruis maakt de rand grillig); n = aantal cellen (standaard 19). */
    plein(cel, n = 19) { const in_ = new Set([cel]), lev0 = W.lev[cel], R = rng(cel * 31 + 7), ruis = new Map(), rz = j => { if (!ruis.has(j)) ruis.set(j, R()); return ruis.get(j); };
      const ok = j => j >= 0 && ![K.ZEE, K.ROTS, K.RIVIER, K.BEDDING, K.STRAND, K.HUIS, K.FORT, K.GROEVE].includes(W.kind[j]) && !W.lake?.[j] && Math.abs(W.lev[j] - lev0) <= 1 && !W.cliff?.[j];
      while (in_.size < n) { let best = -1, bv = 1e9;
        for (const c2 of in_) for (const j of W.nb[c2]) { if (in_.has(j) || !ok(j)) continue; const buren = W.nb[j].filter(q => in_.has(q)).length;
          const v = Math.abs(W.lev[j] - lev0) * 2.5 + Math.hypot(W.cx(j) - W.cx(cel), W.cz(j) - W.cz(cel)) / 3 * .35 - buren * .45 + rz(j) * 1.4; if (v < bv) { bv = v; best = j; } }
        if (best < 0) break; in_.add(best); }
      return [...in_]; },
    groei(leeftijd) { if (!staat) return null; const oud = staat.leeftijd; staat.leeftijd = leeftijd; if (Math.abs(oud - leeftijd) > .05) teken(); return staat.info; },
    weg() { staat = null; teken(); },
    get info() { return staat?.info || null; },
  };
}

/* ---------- kramen van handelaars ----------
   api.kraam.zet(id, { cel | x,z, richting, kleur, waren, soort }) → { x, z, y, richting, voor: {x,z} }
     een kraam met luifel: vier palen, een schuine luifel van gestreepte stof (kleur per handelaar, afgewisseld met ongeverfd), een tafel
     met een kleed en de waren erop, ernaast een kist en een baal. richting = waar de klant staat (radialen, standaard naar het open
     midden van de buren). waren: lijst uit 'stof' (rollen), 'kruiken', 'manden', 'kruiden' (hoopjes in kommen), 'gereedschap', 'zout',
     'zaad', 'lavendel', 'koren'; standaard een mengsel. soort: 'kraam' (standaard) of 'kleed' (alleen een kleed op de grond met een
     parasol, voor een kleine marskramer op de kade).
     voor = waar de handelaar staat (achter de tafel). api.kraam.weg(id), api.kraam.alle() → ids. */
export function maakKramen({ THREE, V, W, terr, scene, mat }) {
  const { Geo, PAL, M } = V, C = s => new THREE.Color(s), gy = (x, z) => V.terrainY(W, terr, x, z);
  const KLEUR = ['#9a3a2e', '#3f5a7e', '#c49a3c', '#5d6e3a', '#7e3c5a', '#b0582e'];
  const WAAR = { stof: ['#9a4a36', '#3f5470', '#c4a24e', '#e3d9c4', '#7e3c30', '#5d7390'], kruiden: ['#b0582e', '#c49a3c', '#7a3a28', '#5d6e3a', '#d0b060'], zout: ['#efeae0'], zaad: ['#cdb88a'], lavendel: ['#8a6aa8'], koren: ['#d6b45a'] };
  const kramen = new Map();
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hid = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  function zet(id, o = {}) {
    weg(id);
    const R = rng(hid(id) + 17), x = o.x ?? W.cx(o.cel), z = o.z ?? W.cz(o.cel), y = gy(x, z);
    let a = o.richting;
    if (a == null && o.cel != null) { let sx = 0, sz = 0; for (const j of W.nb[o.cel]) { const open = ![K.HUIS, K.ZEE, K.ROTS].includes(W.kind[j]); if (open) { sx += W.cx(j) - x; sz += W.cz(j) - z; } } a = Math.hypot(sx, sz) > .1 ? Math.atan2(sz, sx) : R() * 6.283; }
    a = a ?? 0;
    const kleur = C(o.kleur ?? KLEUR[hid(id) % KLEUR.length]), wit = C('#e8dfca'), hout = PAL.hout.clone(), g = new Geo();
    const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + u * ca - v * sa, z + u * sa + v * ca];   // u = naar de klant, v = opzij
    const soort = o.soort || 'kraam', waren = o.waren || ['stof', 'kruiken', 'manden', 'kruiden'].filter(() => R() < .75);
    if (!waren.length) waren.push('stof');
    const B = 2.4, D = 1.5;   // breedte en diepte
    if (soort === 'kraam') {
      // palen: voor hoger dan achter? nee: voor laag (luifel loopt naar de klant af), achter hoog
      for (const [u, v, h] of [[D / 2, -B / 2, 2.05], [D / 2, B / 2, 2.05], [-D / 2, -B / 2, 2.45], [-D / 2, B / 2, 2.45]]) { const [px, pz] = P(u, v); const yy = gy(px, pz); g.box(px, pz, Math.min(yy, y) - .2, y + h, .09, .09, a, hout.clone().multiplyScalar(.9 + R() * .2), M.HOUT, [0, 99]); }
      // de luifel: gestreepte banen, schuin, met een gegolfde zoom aan de voorkant
      const nB = 7, yv = y + 2.05, ya = y + 2.45, uu = D / 2 + .45, ua = -D / 2 - .1;
      for (let k = 0; k < nB; k++) { const v0 = -B / 2 - .15 + k * (B + .3) / nB, v1 = v0 + (B + .3) / nB, col = (k % 2 ? wit : kleur).clone().multiplyScalar(.95 + R() * .1);
        const A = P(ua, v0), B1 = P(ua, v1), C1 = P(uu, v1), D1 = P(uu, v0), zak = .04;
        const q1 = [A[0], ya, A[1]], q2 = [B1[0], ya, B1[1]], q3 = [C1[0], yv - .08 - zak, C1[1]], q4 = [D1[0], yv - .08 - zak, D1[1]];
        g.quad(q1, q2, q3, q4, col, M.HOUT, [0, 99], col); g.quad(q1, q4, q3, q2, col.clone().multiplyScalar(.8), M.HOUT, [0, 99], col);   // stof: van boven en van onder te zien
        // de zoom: een driehoekje stof dat naar beneden hangt
        const m0 = P(uu, (v0 + v1) / 2); g.tri([D1[0], yv - .12, D1[1]], [C1[0], yv - .12, C1[1]], [m0[0], yv - .34, m0[1]], col, M.HOUT, [0, 99], col); g.tri([D1[0], yv - .12, D1[1]], [m0[0], yv - .34, m0[1]], [C1[0], yv - .12, C1[1]], col, M.HOUT, [0, 99], col); }
      // de tafel met een kleed tot op de grond aan de klantzijde
      const [tx, tz] = P(.15, 0); g.box(tx, tz, y - .1, y + .78, 1.0, B - .3, a, hout.clone().multiplyScalar(.8), M.HOUT, [0, 99]);
      const kleed = kleur.clone().lerp(wit, .55); g.box(tx, tz, y + .78, y + .82, 1.08, B - .2, a, kleed, M.HOUT, [0, 99]);
      { const [qx, qz] = P(.68, 0); g.box(qx, qz, y + .2, y + .82, .03, B - .2, a, kleed.clone().multiplyScalar(.92), M.HOUT, [0, 99]); }
      waarOp(g, R, P, a, y + .82, waren, B - .5);
      // achter de tafel: een kist en een baal
      { const [qx, qz] = P(-.55, B / 2 - .35); g.box(qx, qz, y - .05, y + .45, .55, .4, a + .1, C('#7a5a3c'), M.HOUT, [0, 99]); g.box(qx, qz, y + .45, y + .5, .58, .43, a + .1, C('#5e4430'), M.HOUT, [0, 99]); }
      { const [qx, qz] = P(-.6, -B / 2 + .4); g.prism(Array.from({ length: 8 }, (_, k) => { const t = k / 8 * 6.283; return [qx + Math.cos(t) * .32, qz + Math.sin(t) * .26]; }), y - .05, y + .48, C('#cdb98e'), M.HOUT, [0, 99], {}); }
    } else {
      // een marskramer: kleed op de grond, waren erop, een parasol op een stok
      const kleed = kleur.clone().lerp(wit, .3); { const [qx, qz] = P(.3, 0); g.box(qx, qz, y - .02, y + .03, 1.4, 1.8, a, kleed, M.HOUT, [0, 99]); }
      waarOp(g, R, (u, v) => P(u + .3, v), a, y + .03, waren, 1.4);
      const [sx, sz] = P(-.5, .8); g.box(sx, sz, y - .2, y + 2.1, .05, .05, 0, hout, M.HOUT, [0, 99]);
      for (let k = 0; k < 8; k++) { const t0 = k / 8 * 6.283, t1 = (k + 1) / 8 * 6.283, r = 1.05, col = (k % 2 ? wit : kleur);
        const p0 = [sx, y + 2.2, sz], p1 = [sx + Math.cos(t0) * r, y + 1.85, sz + Math.sin(t0) * r], p2 = [sx + Math.cos(t1) * r, y + 1.85, sz + Math.sin(t1) * r];
        g.tri(p0, p1, p2, col, M.HOUT, [0, 99], col); g.tri(p0, p2, p1, col.clone().multiplyScalar(.8), M.HOUT, [0, 99], col); }
    }
    const m = new THREE.Mesh(g.geometry(), mat); m.castShadow = m.receiveShadow = true; m.userData.pick = 'kraam'; m.userData.id = id; scene.add(m);
    const voor = P(-.65, 0), klant = P(D / 2 + .9, 0);
    const info = { id, x, z, y, richting: a, kleur: '#' + kleur.getHexString(), voor: { x: voor[0], z: voor[1] }, klant: { x: klant[0], z: klant[1] }, soort };
    kramen.set(id, { m, info }); return info;
  }
  // de waren op de tafel of het kleed, in een rij langs de breedte
  function waarOp(g, R, P, a, y, waren, B) {
    const n = Math.max(3, Math.round(B / .32)); let k = 0;
    for (let i = 0; i < n; i++) { const w = waren[i % waren.length], v = -B / 2 + (i + .5) * B / n, u = (R() - .5) * .3, [px, pz] = P(u, v);
      if (w === 'stof') { const c = C(WAAR.stof[(k++ + Math.floor(R() * 6)) % 6]); for (let l = 0; l < 2; l++) { const [qx, qz] = P(u + (l - .5) * .3, v); g.prism(Array.from({ length: 6 }, (_, q) => [qx + Math.cos(q * 1.047) * .015, qz + Math.sin(q * 1.047) * .13]), y, y + .14, c.clone().multiplyScalar(.9 + l * .12), M.HOUT, [0, 99], {}); } }
      else if (w === 'kruiken') { const c = C(['#b07a52', '#a8603e', '#c99a6a'][Math.floor(R() * 3)]); g.prism(Array.from({ length: 7 }, (_, q) => [px + Math.cos(q * .898) * .09, pz + Math.sin(q * .898) * .09]), y, y + .22, c, M.HOUT, [0, 99], {}); g.prism(Array.from({ length: 6 }, (_, q) => [px + Math.cos(q * 1.047) * .04, pz + Math.sin(q * 1.047) * .04]), y + .22, y + .3, c.clone().multiplyScalar(.9), M.HOUT, [0, 99], {}); }
      else if (w === 'manden') { const c = C('#b49a6a'); g.prism(Array.from({ length: 8 }, (_, q) => [px + Math.cos(q * .785) * .13, pz + Math.sin(q * .785) * .13]), y, y + .12, c, M.HOUT, [0, 99], {}); }
      else if (w === 'gereedschap') { g.box(px, pz, y, y + .03, .4, .05, a + R(), C('#8a8680'), M.HOUT, [0, 99]); g.box(px, pz + .06, y, y + .03, .25, .04, a + R(), C('#6b5038'), M.HOUT, [0, 99]); }
      else { const lijst = WAAR[w] || WAAR.kruiden, c = C(lijst[Math.floor(R() * lijst.length)]);   // kruiden, zout, zaad, lavendel, koren: een kom met een hoopje
        g.prism(Array.from({ length: 7 }, (_, q) => [px + Math.cos(q * .898) * .11, pz + Math.sin(q * .898) * .11]), y, y + .05, C('#9c6b4e'), M.HOUT, [0, 99], {});
        g.prism(Array.from({ length: 7 }, (_, q) => [px + Math.cos(q * .898) * .085, pz + Math.sin(q * .898) * .085]), y + .05, y + .1, c, M.HOUT, [0, 99], {});
        g.prism(Array.from({ length: 5 }, (_, q) => [px + Math.cos(q * 1.257) * .045, pz + Math.sin(q * 1.257) * .045]), y + .1, y + .14, c.clone().multiplyScalar(1.05), M.HOUT, [0, 99], {}); }
    }
  }
  function weg(id) { const k = kramen.get(id); if (!k) return; scene.remove(k.m); k.m.geometry.dispose(); kramen.delete(id); }
  return { zet, weg, alle: () => [...kramen.keys()], info: id => kramen.get(id)?.info || null };
}

/* ---------- beschermd bos ----------
   Naar de beschermde dorpsbossen van de Egeïsche bergdorpen (in Griekenland 'vakoufika' of 'iera dasi': bossen boven het dorp die
   niemand mocht kappen, tegen lawines, erosie en voor schaduw en water; de kerk of het dorp legde het vast, wie kapte werd
   vervloekt). Wat je ziet: grenssteenmannetjes met een witgekalkte topsteen langs de rand, een smal pad erdoor dat je volgt omdat
   niemand er iets weghaalt, en bij de ingang een klein kapelletje op een paal (een eikonostasi) als teken. De oude bomen zelf
   groeien in api.groei.bos (knoestig, groter, ouder). Bronnen: algemene kennis, niet nagekeken in literatuur.
   api.bos.zet(id, cellen) → { rand: [cellen met een steenman], pad: [cellen], ingang: cel }; api.bos.weg(id); api.bos.alle(). */
export function maakBossen({ THREE, V, W, terr, scene, mat }) {
  const { Geo, PAL, M } = V, C = s => new THREE.Color(s), gy = (x, z) => V.terrainY(W, terr, x, z);
  const bossen = new Map();
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function zet(id, cellen) {
    weg(id); if (!cellen?.length) return null;
    const S = new Set(cellen), R = rng(cellen[0] * 7 + cellen.length), g = new Geo(), steen = PAL.rots.clone(), kalk = C('#efeae0');
    const mx = cellen.reduce((s, c) => s + W.cx(c), 0) / cellen.length, mz = cellen.reduce((s, c) => s + W.cz(c), 0) / cellen.length;
    const rand = cellen.filter(c => W.nb[c].some(j => !S.has(j))).sort((a, b) => Math.atan2(W.cz(a) - mz, W.cx(a) - mx) - Math.atan2(W.cz(b) - mz, W.cx(b) - mx));
    // steenmannetjes: om de drie randcellen, op de buitenrand van de cel
    const mannen = [];
    rand.forEach((c, k) => { if (k % 3) return; const buiten = W.nb[c].filter(j => !S.has(j)); const j = buiten[0]; const x = (W.cx(c) * 2 + W.cx(j)) / 3, z = (W.cz(c) * 2 + W.cz(j)) / 3, y = gy(x, z); mannen.push(c);
      let h = y - .05; const n = 4 + Math.floor(R() * 2);
      for (let q = 0; q < n; q++) { const r = .36 - q * .055 + R() * .04, hh = .2 + R() * .06, col = q === n - 1 ? kalk : steen.clone().multiplyScalar(.82 + R() * .2);
        g.prism(Array.from({ length: 6 }, (_, s2) => [x + Math.cos(s2 * 1.047 + R() * .5) * r, z + Math.sin(s2 * 1.047 + R() * .5) * r]), h, h + hh, col, M.ROTSTOP, [0, 99], {}); h += hh; } });
    // het pad: tussen de twee randcellen die het verst uit elkaar liggen, door het bos (kortste weg binnen de zone, liefst vlak)
    let a = rand[0], b = rand[0], bd = -1; for (const p of rand) for (const q of rand) { const d = (W.cx(p) - W.cx(q)) ** 2 + (W.cz(p) - W.cz(q)) ** 2; if (d > bd) { bd = d; a = p; b = q; } }
    const vorig = new Map([[a, -1]]), rij = [a]; for (let k = 0; k < rij.length && !vorig.has(b); k++) for (const j of W.nb[rij[k]]) if (S.has(j) && !vorig.has(j) && Math.abs(W.lev[j] - W.lev[rij[k]]) <= 1) { vorig.set(j, rij[k]); rij.push(j); }
    const pad = []; if (vorig.has(b)) for (let c = b; c !== -1; c = vorig.get(c)) pad.unshift(c);
    // als een spoor van vertrapte aarde en hier en daar een platte steen, licht slingerend
    for (let k = 0; k + 1 < pad.length; k++) { const p = pad[k], q = pad[k + 1];
      for (let t = 0; t < 1; t += .2) { const x = W.cx(p) + (W.cx(q) - W.cx(p)) * t + Math.sin((k + t) * 2.1) * .35, z = W.cz(p) + (W.cz(q) - W.cz(p)) * t + Math.cos((k + t) * 1.7) * .35, y = gy(x, z), r = .38 + R() * .12;
        g.prism(Array.from({ length: 7 }, (_, s2) => [x + Math.cos(s2 * .9) * r, z + Math.sin(s2 * .9) * r * .8]), y - .02, y + .025, C('#8f7a5c').multiplyScalar(.95 + R() * .1), M.AARDE, [0, 99], {});
        if (R() < .3) g.prism(Array.from({ length: 5 }, (_, s2) => [x + Math.cos(s2 * 1.257) * .18, z + Math.sin(s2 * 1.257) * .15]), y, y + .05, steen.clone().multiplyScalar(.95), M.ROTSTOP, [0, 99], {}); } }
    // het kapelletje bij de ingang: een gekalkte stenen pijler met een nis en een dakje
    const ing = pad[0] ?? rand[0]; { const buiten = W.nb[ing].find(j => !S.has(j)) ?? ing, x = (W.cx(ing) + W.cx(buiten)) / 2 + .6, z = (W.cz(ing) + W.cz(buiten)) / 2, y = gy(x, z), ang = Math.atan2(W.cz(buiten) - W.cz(ing), W.cx(buiten) - W.cx(ing));
      g.box(x, z, y - .2, y + .9, .45, .45, ang, steen.clone().multiplyScalar(.9), M.METSEL, [0, 99]);
      g.box(x, z, y + .9, y + 1.45, .4, .4, ang, kalk, M.KALKWIT, [0, 99]);
      g.box(x + Math.cos(ang) * .17, z + Math.sin(ang) * .17, y + 1.0, y + 1.32, .1, .24, ang, C('#2a2420'), M.METSEL, [0, 99]);   // de nis met een olielampje
      g.box(x + Math.cos(ang) * .16, z + Math.sin(ang) * .16, y + 1.02, y + 1.08, .05, .05, ang, C('#d9a441'), M.METSEL, [0, 99]);
      g.prism([[x - .32, z - .32], [x + .32, z - .32], [x + .32, z + .32], [x - .32, z + .32]], y + 1.45, y + 1.52, C('#a85a3e'), M.LEEMDAK, [0, 99], {});
      g.prism([[x - .2, z - .2], [x + .2, z - .2], [x + .2, z + .2], [x - .2, z + .2]], y + 1.52, y + 1.62, C('#a85a3e').multiplyScalar(.9), M.LEEMDAK, [0, 99], {}); }
    const m = new THREE.Mesh(g.geometry(), mat); m.castShadow = m.receiveShadow = true; m.userData.pick = 'bos'; m.userData.id = id; scene.add(m);
    const info = { id, rand: mannen, pad, ingang: ing }; bossen.set(id, { m, info, cellen: cellen.slice() }); return info;
  }
  function weg(id) { const b = bossen.get(id); if (!b) return; scene.remove(b.m); b.m.geometry.dispose(); bossen.delete(id); }
  return { zet, weg, alle: () => [...bossen.keys()], info: id => bossen.get(id)?.info || null, cellen: id => bossen.get(id)?.cellen || null };
}

/* ---------- versiering: het dorp krijgt kleur ----------
   api.versiering.zet(lijst, o) tekent wat de bewoners zelf toevoegen na een volbrachte queeste of na gekochte stof.
   lijst: woorden uit 'kruiken' (bloemen in oude kruiken bij de deuren), 'bank' (houten banken op het plein), 'luifel' (gestreepte
   luifel voor de schuur), 'stof' (gekleurde doeken boven deuren en een waslijn), 'vlaggetjes' (snoeren tussen de huizen),
   'vogelverschrikker' (op een akker), 'paaltjes' (gewitte paaltjes langs het pad), 'stapel' (nette stapel geraapte stenen).
   Onbekende woorden ('bel', 'bosrand') worden overgeslagen. o (alles optioneel): { centrum: cel, akkers: [cel], pad: [cel], stapel: cel }.
   Zonder o zoekt de wereld zelf: het plein rond de dorpsboom, de afgewerkte huizen, akkercellen en betreden paden in de buurt.
   Elke keer opnieuw volledig getekend; dezelfde lijst geeft hetzelfde beeld (toeval per huis vast). */
export function maakVersiering({ THREE, V, W, terr, scene, mat, plaatsen, boom }) {
  const { Geo, PAL, M } = V, C = s => new THREE.Color(s), gy = (x, z) => V.terrainY(W, terr, x, z);
  const KLEUR = ['#a8402f', '#d4a03a', '#3f5f8a', '#e8e0cc', '#6f8a4a', '#8a3f6a', '#c46a2e'].map(C);
  const hh = k => ((Math.imul((k | 0) + 1, 2654435761) >>> 0) % 10000) / 10000;
  let mesh = null, laatst = [];
  const MAAT = { huis: [4.4, 3.6, 2.8], graanschuur: [6, 4.4, 3.2] };
  function huizen() {   // afgewerkte woningen en schuren: midden, deur (buiten), richting naar buiten, dakhoogte
    const L = [];
    for (const p of plaatsen?.lijst || []) {
      if (p.fase !== 'klaar' || p.cel == null) continue; const x = W.cx(p.cel), z = W.cz(p.cel), y = gy(x, z);
      if (p.soort === 'hut') { const a = 3 * Math.PI / 14; L.push({ p, x, z, y, deur: [x + Math.cos(a) * 1.75, z + Math.sin(a) * 1.75], uit: a, H: 2.2, soort: 'hut' }); }
      else if (MAAT[p.soort]) { const [, fd, H] = MAAT[p.soort], an = p.hoek || 0, ca = Math.cos(an), sa = Math.sin(an), P = (u, w2) => [x + u * ca - w2 * sa, z + u * sa + w2 * ca];
        L.push({ p, x, z, y, deur: P(0, -fd / 2 - .35), uit: Math.atan2(-ca, sa), H, soort: p.soort, P, an, fd }); }
    }
    return L;
  }
  const doek = (g, A, B, Cc, D, col) => { g.quad(A, B, Cc, D, col, M.HOUT, [0, 99], col); g.quad(A, D, Cc, B, col.clone().multiplyScalar(.82), M.HOUT, [0, 99], col); };
  const snoer = (g, A, B, zak, col, d = .03) => { const n = Math.max(4, Math.round(Math.hypot(B[0] - A[0], B[2] - A[2]) / .5)), pts = [];
    for (let k = 0; k <= n; k++) { const t = k / n; pts.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - zak * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t]); }
    for (let k = 0; k < n; k++) { const a = pts[k], b = pts[k + 1]; g.box((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.min(a[1], b[1]) - d / 2, Math.max(a[1], b[1]) + d / 2, Math.hypot(b[0] - a[0], b[2] - a[2]) + .02, d, Math.atan2(b[2] - a[2], b[0] - a[0]), col, M.HOUT, [0, 99]); }
    return pts; };
  const kruik = (g, x, z, y, s, R) => {   // een oude kruik of olieblik met bloemen (geranium, basilicum)
    const r = .16 * s, h = .34 * s, klei = C('#b0643c').multiplyScalar(.85 + R() * .25);
    g.prism(Array.from({ length: 8 }, (_, k) => [x + Math.cos(k * .785) * r, z + Math.sin(k * .785) * r]), y - .02, y + h, klei, M.HOUT, [0, 99], {});
    const bl = R() < .6 ? C(['#c8283a', '#e0607a', '#f0ece0', '#d84a2a'][Math.floor(R() * 4)]) : null, gr = C('#4f6e34');
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + R(), d = R() * r * 1.1; g.box(x + Math.cos(a) * d, z + Math.sin(a) * d, y + h, y + h + .14 * s + R() * .1, .13 * s, .13 * s, a, gr.clone().multiplyScalar(.85 + R() * .3), M.HOUT, [0, 99]);
      if (bl && k % 2 === 0) g.box(x + Math.cos(a) * d, z + Math.sin(a) * d, y + h + .14 * s, y + h + .22 * s, .09 * s, .09 * s, a, bl, M.HOUT, [0, 99]); } };
  function zet(lijst = [], o = {}) {
    laatst = [...(lijst || [])]; if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }
    const W2 = new Set(laatst); if (!W2.size) return { aantal: 0 };
    const g = new Geo(), H = huizen(), bi = boom?.();
    const cen = o.centrum ?? bi?.cel ?? (H.length ? V.heightAt(W, terr, H.reduce((a, h) => a + h.x, 0) / H.length, H.reduce((a, h) => a + h.z, 0) / H.length).i : null);
    if (cen == null) return { aantal: 0 };
    const cx = W.cx(cen), cz = W.cz(cen); let n = 0;
    const R0 = s => { let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
    if (W2.has('kruiken')) for (const h of H.filter(h => h.soort !== 'graanschuur').slice(0, 12)) { const R = R0(h.p.id * 71 + 3), zij = [-Math.sin(h.uit), Math.cos(h.uit)];
      for (let k = 0; k < 2 + Math.floor(R() * 2); k++) { const s = (k % 2 ? 1 : -1) * (.75 + k * .28), x = h.deur[0] + zij[0] * s, z = h.deur[1] + zij[1] * s; kruik(g, x, z, gy(x, z), .8 + R() * .5, R); n++; } }
    if (W2.has('stof')) { for (const h of H.filter(h => h.P && hh(h.p.id * 5) < .6)) { const col = KLEUR[Math.floor(hh(h.p.id * 11) * KLEUR.length)], { P, y, fd } = h;   // een effen doek boven de deur, op twee stokken
        const A = P(-.7, -fd / 2), B = P(.7, -fd / 2), Cc = P(.7, -fd / 2 - .9), D = P(-.7, -fd / 2 - .9); doek(g, [A[0], y + 2.15, A[1]], [B[0], y + 2.15, B[1]], [Cc[0], y + 1.95, Cc[1]], [D[0], y + 1.95, D[1]], col);
        for (const q of [Cc, D]) g.box(q[0], q[1], y + 1.6, y + 1.97, .04, .04, 0, PAL.hout, M.HOUT, [0, 99]); n++; }
      if (H.length >= 2) { const [a, b] = [H[0], H[1]]; if (Math.hypot(a.x - b.x, a.z - b.z) < 22) { const A = [a.deur[0], a.y + 1.8, a.deur[1]], B = [b.deur[0], b.y + 1.8, b.deur[1]], pts = snoer(g, A, B, .35, C('#d8cfb8'), .02), R = R0(5);
        for (let k = 2; k < pts.length - 2; k += 2) { const p = pts[k], col = KLEUR[Math.floor(R() * KLEUR.length)], w = .25 + R() * .2, dir = Math.atan2(B[2] - A[2], B[0] - A[0]), ux = Math.cos(dir) * w, uz = Math.sin(dir) * w, hl = .45 + R() * .35;
          doek(g, [p[0] - ux, p[1], p[2] - uz], [p[0] + ux, p[1], p[2] + uz], [p[0] + ux, p[1] - hl, p[2] + uz], [p[0] - ux, p[1] - hl, p[2] - uz], col); } n++; } } }
    if (W2.has('luifel')) { const h = H.find(h => h.soort === 'graanschuur') || H.find(h => h.P); if (h) { const { P, y, fd } = h, col = KLEUR[0], wit = C('#ece4d0');
        for (let k = 0; k < 6; k++) { const v0 = -1.3 + k * .44, v1 = v0 + .44, c = k % 2 ? wit : col; const A = P(v0, -fd / 2), B = P(v1, -fd / 2), Cc = P(v1, -fd / 2 - 1.4), D = P(v0, -fd / 2 - 1.4);
          doek(g, [A[0], y + 2.5, A[1]], [B[0], y + 2.5, B[1]], [Cc[0], y + 2.1, Cc[1]], [D[0], y + 2.1, D[1]], c); }
        for (const u of [-1.3, 1.34]) { const q = P(u, -fd / 2 - 1.4); g.box(q[0], q[1], gy(q[0], q[1]) - .1, y + 2.12, .07, .07, 0, PAL.hout, M.HOUT, [0, 99]); } n++; } }
    if (W2.has('vlaggetjes')) { const paren = []; for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) { const d = Math.hypot(H[i].x - H[j].x, H[i].z - H[j].z); if (d > 5 && d < 18) paren.push([d + Math.hypot((H[i].x + H[j].x) / 2 - cx, (H[i].z + H[j].z) / 2 - cz) * .5, i, j]); }
      paren.sort((a, b) => a[0] - b[0]); const R = R0(cen * 3 + 1);
      for (const [, i, j] of paren.slice(0, 6)) { const a = H[i], b = H[j], A = [a.x, a.y + a.H + .1, a.z], B = [b.x, b.y + b.H + .1, b.z], pts = snoer(g, A, B, .6, C('#cfc4a8'), .02);
        for (let k = 1; k < pts.length - 1; k++) { const p = pts[k], q = pts[k + 1] || p, col = KLEUR[(k + i) % KLEUR.length];
          g.tri([p[0], p[1], p[2]], [q[0], q[1], q[2]], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - .32, (p[2] + q[2]) / 2], col, M.HOUT, [0, 99], col); g.tri([p[0], p[1], p[2]], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - .32, (p[2] + q[2]) / 2], [q[0], q[1], q[2]], col, M.HOUT, [0, 99], col); }
        n++; }
      if (!paren.length && bi) { const R2 = R0(9); for (let k = 0; k < 3; k++) { const a = k * 2.1, A = [bi.x + Math.cos(a) * 1, gy(bi.x, bi.z) + 3.2, bi.z + Math.sin(a) * 1], B = [bi.x + Math.cos(a) * 9, 0, bi.z + Math.sin(a) * 9]; B[1] = gy(B[0], B[2]) + 2.2;   // geen huizenparen: snoeren van de boom naar paaltjes
          g.box(B[0], B[2], B[1] - 2.4, B[1] + .05, .08, .08, 0, PAL.hout, M.HOUT, [0, 99]); const pts = snoer(g, A, B, .5, C('#cfc4a8'), .02);
          for (let q = 1; q < pts.length - 1; q++) { const p = pts[q], r = pts[q + 1], col = KLEUR[Math.floor(R2() * KLEUR.length)]; g.tri(p, r, [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2 - .3, (p[2] + r[2]) / 2], col, M.HOUT, [0, 99], col); g.tri(p, [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2 - .3, (p[2] + r[2]) / 2], r, col, M.HOUT, [0, 99], col); } n++; } } }
    if (W2.has('bank')) { const bx = bi ? bi.x : cx, bz = bi ? bi.z : cz, rr = bi ? Math.max(2.4, (bi.kroon || 3) * .8) : 3;
      for (let k = 0; k < 2; k++) { const a = .6 + k * 2.6 + hh(cen) * 2, x = bx + Math.cos(a) * rr, z = bz + Math.sin(a) * rr, y = gy(x, z), t = a + Math.PI / 2;   // plank op twee stenen, met de rug naar buiten
        for (const s of [-.6, .6]) g.box(x + Math.cos(t) * s, z + Math.sin(t) * s, y - .1, y + .4, .3, .32, t, PAL.rots.clone().multiplyScalar(.9), M.DROOG, [0, 99]);
        g.box(x, z, y + .4, y + .47, 1.7, .36, t, PAL.hout.clone().multiplyScalar(.95), M.HOUT, [0, 99]); n++; } }
    if (W2.has('vogelverschrikker')) { let c = o.akkers?.[0] ?? -1;
      if (c < 0) { let bv = 1e9; for (let i = 0; i < W.N; i++) if (W.kind[i] === K.AKKER) { const d = Math.hypot(W.cx(i) - cx, W.cz(i) - cz); if (d < bv && d < 120) { bv = d; c = i; } } }
      if (c >= 0) { const x = W.cx(c) + .6, z = W.cz(c) - .4, y = gy(x, z), a = hh(c) * 3, ca = Math.cos(a), sa = Math.sin(a), hout = PAL.hout.clone().multiplyScalar(.8);
        g.box(x, z, y - .3, y + 1.75, .07, .07, a, hout, M.HOUT, [0, 99]); g.box(x, z, y + 1.32, y + 1.39, 1.3, .06, a, hout, M.HOUT, [0, 99]);
        g.box(x, z, y + .8, y + 1.42, .5, .22, a, KLEUR[Math.floor(hh(c * 7) * KLEUR.length)].clone().multiplyScalar(.75), M.HOUT, [0, 99]);   // hemd
        for (const s of [-1, 1]) g.box(x + ca * s * .5, z + sa * s * .5, y + 1.12, y + 1.38, .22, .2, a, KLEUR[3].clone().multiplyScalar(.7), M.HOUT, [0, 99]);   // mouwen
        g.box(x, z, y + 1.48, y + 1.72, .22, .22, a, C('#cdb98e'), M.HOUT, [0, 99]);   // hoofd van een zak met stro
        g.prism(Array.from({ length: 8 }, (_, k) => [x + Math.cos(k * .785) * .3, z + Math.sin(k * .785) * .3]), y + 1.7, y + 1.74, C('#4a3e30'), M.HOUT, [0, 99], {});
        g.prism(Array.from({ length: 8 }, (_, k) => [x + Math.cos(k * .785) * .15, z + Math.sin(k * .785) * .15]), y + 1.74, y + 1.9, C('#4a3e30'), M.HOUT, [0, 99], {}); n++; } }
    if (W2.has('paaltjes')) { let pad = o.pad;
      if (!pad?.length && W.verkeer) { pad = []; for (let i = 0; i < W.N; i++) if (W.verkeer[i] > .35 && Math.hypot(W.cx(i) - cx, W.cz(i) - cz) < 70) pad.push(i); }
      for (const [k, c] of (pad || []).slice(0, 40).entries()) { if (k % 2) continue; const x = W.cx(c) + (hh(c) - .5) * 1.2 + 1.1, z = W.cz(c) + (hh(c * 3) - .5) * 1.2, y = gy(x, z);
        g.box(x, z, y - .2, y + .55, .1, .1, hh(c) * 3, PAL.hout.clone().multiplyScalar(.85), M.HOUT, [0, 99]); g.box(x, z, y + .55, y + .7, .11, .11, hh(c) * 3, C('#efebe2'), M.PLEISTER, [0, 99]); n++; } }
    if (W2.has('stapel')) { let c = o.stapel ?? -1; if (c < 0) { for (const j of W.nb[cen]) if (W.kind[j] !== K.HUIS && Math.abs(W.lev[j] - W.lev[cen]) <= 1) { c = W.nb[j].find(q => q !== cen && !W.nb[cen].includes(q) && W.kind[q] !== K.HUIS && W.kind[q] !== K.ZEE) ?? j; break; } }
      if (c >= 0) { const x = W.cx(c), z = W.cz(c), y = gy(x, z), R = R0(c + 5), a = R() * 3, ca = Math.cos(a), sa = Math.sin(a), st = PAL.rots.clone().lerp(PAL.kalk, .3);   // een nette, rechte stapel: lagen in verband
        for (let l = 0; l < 4; l++) for (let k = 0; k < 5 - l; k++) { const u = (k - (4 - l) / 2) * .42; g.box(x + ca * u, z + sa * u, y - .05 + l * .24, y + .19 + l * .24, .38 + R() * .06, .5, a + (R() - .5) * .15, st.clone().multiplyScalar(.85 + R() * .25), M.DROOG, [0, 99]); } n++; } }
    if (n) { mesh = new THREE.Mesh(g.geometry(), mat); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.kind = 'versiering'; scene.add(mesh); }
    return { aantal: n };
  }
  return { zet, get lijst() { return laatst; }, opnieuw: () => zet(laatst), weg: () => zet([]) };
}
