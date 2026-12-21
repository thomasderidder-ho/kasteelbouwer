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
  const lijnVan = p => p.lijn ? p.lijn : (p.cellen || [p.cel]).map(c => [W.cx(c), W.cz(c)]);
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
        const lagen = Math.round(H / .32), nl = Math.ceil(fm * lagen), wcol = S === 'stortbak' ? KL.steen : KL.raap;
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
            else g.box(mx, mz, y + H + .25, y + H + .45, fw + .25, fd + .25, an, PAL.dak.clone().lerp(KL.leem, .4), M.LEEMDAK, [0, 99]); }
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
  const maten = a => ({ H: .5 + 9 * (1 - Math.exp(-((a / 14) ** 1.5))), rc: .2 + 4.4 * (1 - Math.exp(-((a / 13) ** 1.5))), d: .03 + .9 * (1 - Math.exp(-a / 30)) });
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
  function teken() {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }
    if (!staat) return;
    const a = Math.max(0, staat.leeftijd), c = staat.cel, R = rng(c * 9301 + 49297), g = new Geo();
    const x = W.cx(c) + (R() - .5) * .6, z = W.cz(c) + (R() - .5) * .6, y = gy(x, z), { H, rc, d } = maten(a);
    const schors = C('#5d5246').multiplyScalar(a > 35 ? .8 : 1), blad = C('#4a5a33').lerp(C('#5f6a3c'), R() * .5), steen = PAL.rots.clone();
    const lean = (R() - .5) * .25, la = R() * 6.283, kx = Math.cos(la) * lean, kz = Math.sin(la) * lean;
    const th = Math.min(2.4, .25 + a * .22) * (H / (H + .6)), kruinY = y + Math.max(th, H - rc * 1.25);
    // stam (en vanaf 35 jaar twee of drie zware armen)
    const voetP = [x, y - .2, z], kop = [x + kx * th, y + th, z + kz * th];
    tak(g, voetP, kop, d * .62, d * .45, schors);
    const armen = a >= 35 ? 2 + (R() < .5 ? 1 : 0) : a >= 6 ? 3 : 0;
    for (let k = 0; k < armen; k++) { const an = la + k / armen * 6.283 + R() * .6, rr = rc * (a >= 35 ? .55 : .4); tak(g, kop, [kop[0] + Math.cos(an) * rr, kruinY + (R() - .2) * rc * .3, kop[2] + Math.sin(an) * rr], d * (a >= 35 ? .38 : .25), d * .12, schors); }
    // de kruin: één bol bij een jong boompje, later een brede koepel van vijf tot negen bollen
    const nb = a < 3 ? 1 : a < 8 ? 3 : Math.min(9, 5 + Math.floor(a / 15));
    const kmx = kop[0], kmz = kop[2], kh = Math.max(.25, rc * .78);
    bol(g, kmx, kruinY + kh * .25, kmz, rc * .8, kh, rc * .8, blad, R);
    for (let k = 1; k < nb; k++) { const an = k / (nb - 1) * 6.283 + R() * .5, r = rc * (.45 + R() * .2), s = rc * (.45 + R() * .15);
      bol(g, kmx + Math.cos(an) * r, kruinY + (R() - .3) * kh * .5, kmz + Math.sin(an) * r, s, s * .75, s, blad.clone().multiplyScalar(.92 + R() * .14), R); }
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
    zet(o) { staat = { cel: o.cel, geplant: o.geplant ?? 0, leeftijd: o.leeftijd ?? 0 }; teken(); return staat.info; },
    groei(leeftijd) { if (!staat) return null; const oud = staat.leeftijd; staat.leeftijd = leeftijd; if (Math.abs(oud - leeftijd) > .05) teken(); return staat.info; },
    weg() { staat = null; teken(); },
    get info() { return staat?.info || null; },
  };
}
