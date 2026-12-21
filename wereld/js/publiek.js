/* Publieke en professionele gebouwen, parametrisch (checklist Thomas 21 dec: alles aangevinkt).
   Elk gebouw volgt uit zijn functie (oppervlakte, hoogte, toegang) en past zich aan wat het dorp heeft en kan:
     p.grond = { steen, hout, leem, kalk, riet, klei } 0..1 (wat er in de buurt te halen is; ontbreekt het, dan steen)
     p.kent  = ['zadeldak', 'pannen', 'gewelf', 'boog', 'kalk'] (ontdekkingen)
     p.bouw  'steen' | 'houtskelet' | 'leem' dwingt de bouwmethode af; p.dakvorm 'plat' | 'zadel' | 'gewelf'; p.dak 'riet'|'pannen'|'platen'
   Weinig steen → houtskelet met leem (genoeg hout) of leem (weinig hout); grote overspanning (> 4,5 m) alleen met een gewelf (als het
   dorp dat kent en kalk heeft), bogen of zware balken; de steen heeft de kleur van de plek.
     p.niveau 0..3: upgrades als het dorp groeit of welvarender wordt (per gebouw: een traveel, een klokkenboog, een tweede oven, ...)
     p.wit 0..1, p.schade 0..1 (na een storm, aardbeving, verval: muren breken af, het dak gaat open, puin), p.herstel 0..1 (steigers,
     verse steen in een andere tint: de herstelling blijft zichtbaar)
   Soorten: kapel, dorpshuis, schooltje, herberg, koffiehuis, fontein, wasplaats, dorpsoven, dorsvloer, olijfpers, wijnpers, werkplaats
   (p.ambacht smid | pottenbakker | wever | timmerman), pakhuis, botenhuis, zoutpan. Plaats en richting komen van het spel (p.cel, p.hoek:
   de voorkant naar de open ruimte: plein, kade, uitzicht). */
export const PUBLIEK = new Set(['kapel', 'dorpshuis', 'schooltje', 'herberg', 'koffiehuis', 'fontein', 'wasplaats', 'dorpsoven', 'dorsvloer', 'olijfpers', 'wijnpers', 'werkplaats', 'pakhuis', 'botenhuis', 'zoutpan']);
export function maakPubliek(H) {
  const { V, W, terr, KL, C, M, PAL, gy, hh, muurStuk, balk, rietDak, tonGewelf, schoorsteen, voet, kruikJe, rondKap, vakwerk, hoop, kruin, steiger } = H;
  const WATER = C('#5d7f86'), ZOUT = C('#f2efe8');

  // ---------- de methode: wat het dorp heeft en kent ----------
  function methode(p, span) {
    const g = p.grond || {}, st = g.steen ?? 1, ho = g.hout ?? .6, le = g.leem ?? .5, ka = g.kalk ?? .4, ri = g.riet ?? .5, kl = g.klei ?? .4, kent = new Set(p.kent || ['zadeldak']);
    const bouw = p.bouw || (st >= .35 ? 'steen' : ho >= .3 ? 'houtskelet' : 'leem');
    let dak = p.dakvorm, dek = p.dak;
    if (!dak) { if (span > 4.5 && bouw === 'steen' && kent.has('gewelf') && ka >= .3) dak = 'gewelf';
      else if (kent.has('zadeldak') && (bouw === 'houtskelet' || ho >= .4 || span > 4.5)) dak = 'zadel'; else dak = 'plat'; }
    if (dak === 'zadel' && !dek) dek = kent.has('pannen') && kl >= .3 ? 'pannen' : bouw === 'houtskelet' || ri >= .5 ? 'riet' : st >= .7 ? 'platen' : 'riet';
    const cel = p.cel ?? 0, rots = (V.rockCol ? V.rockCol(W.geo[cel]) : KL.raap.clone()).lerp(C('#cdb790'), .6);   // zandsteenkleurig, zoals de woningen
    { const lum = rots.r * .3 + rots.g * .55 + rots.b * .15; if (lum < .24) rots.lerp(C('#9a9284'), .5); }
    const muurC = bouw === 'leem' ? KL.leem.clone().lerp(C('#c8a27a'), .3) : rots, wit = Math.max(0, Math.min(1, p.wit ?? (bouw === 'steen' && ka > .6 ? .5 : 0)));
    return { bouw, dak, dek, muurC, wit, kent, ka, ho, mortel: ka >= .5 && bouw === 'steen', ruw: bouw === 'steen' ? (ka >= .5 ? .25 : .45) : .2 };
  }

  // ---------- bouwstenen ----------
  const RNG = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  // een boog boven een opening: stenen langs een halve cirkel (of korfboog), in de muur
  function boog(g, x, z, a2, y, br, dik, col, R, m = M.DROOG) {
    const n = 9, r = br; for (let q = 0; q < n; q++) { const t0 = q / n * Math.PI, t1 = (q + 1) / n * Math.PI, tm = (t0 + t1) / 2, cx = Math.cos(Math.PI - tm) * (r + .14), cy = Math.sin(tm) * (r + .14);
      g.box(x + Math.cos(a2) * cx, z + Math.sin(a2) * cx, y + cy - .15, y + cy + .15, r * Math.PI / n + .04, dik, a2, col.clone().multiplyScalar(.92 + R() * .12), m, [0, 99]); }
  }
  // een muur van A naar B met openingen [{t, br (halve breedte), h (bovenkant), h0 (onderkant, raam), boog}]; methode steen/leem/houtskelet
  function muur(g, A, B, y, Hm, ops, mt, R, o = {}) {
    const [ax, az] = A, [bx, bz] = B, L = Math.hypot(bx - ax, bz - az), a2 = Math.atan2(bz - az, bx - ax), out = [Math.sin(a2), -Math.cos(a2)], f = o.f ?? 1;
    const hoog = y > Math.min(gy(...A), gy(...B)) + .8, col = (o.col || mt.muurC), m = mt.bouw === 'leem' ? M.AARDE : M.DROOG, at = t => [ax + (bx - ax) * t, az + (bz - az) * t];
    if (mt.bouw === 'houtskelet') { const d = ops.find(q => !q.h0), r = ops.find(q => q.h0); const n = Math.max(2, Math.round(L / 1.25)), vk = q => { const k = Math.min(n - 1, Math.floor(q.t * n)); return [(k + .05) / n, (k + .95) / n]; };   // het open vak volgt het raster van de stijlen
      vakwerk(g, ax, az, bx, bz, y, Hm * f, 1, mt.wit, d ? vk(d) : null, r ? vk(r) : null, R, .3); return; }
    const gat = ops.map(q => [q.t - q.br / L, q.t + q.br / L, q]).sort((p1, p2) => p1[0] - p2[0]); let t = 0; const stuk = [];
    for (const [t0, t1] of gat) { if (t0 > t + .005) stuk.push([t, t0]); t = Math.max(t, t1); } if (t < .995) stuk.push([t, 1]);
    for (const [t0, t1] of stuk) { const [x0, z0] = at(t0), [x1, z1] = at(t1); muurStuk(g, x0, z0, x1, z1, f, Hm, .55, col, false, R, m, mt.ruw, mt.mortel, hoog ? y + .15 : null); }
    for (const [t0, t1, q] of gat) { const [x, z] = at((t0 + t1) / 2), w = (t1 - t0) * L, top = y + Hm * f;
      if (q.h0) g.box(x, z, y - .15, y + q.h0, w + .05, .5, a2, col.clone().multiplyScalar(.94), m, [0, 99]);
      const hb = q.boog ? q.h + q.br : q.h; if (top > hb + .05) g.box(x, z, hb, top, w + .05, .52, a2, col.clone().multiplyScalar(.96), m, [0, 99]);
      if (q.boog && top > q.h + .2) boog(g, x, z, a2, y + q.h, q.br, .56, mt.wit > .5 ? KL.kalk : col.clone().multiplyScalar(1.05), R, mt.wit > .5 ? M.PLEISTER : m);
      else if (top > q.h) g.box(x, z, y + q.h - .02, y + q.h + .16, w + .45, .58, a2, KL.hout, M.HOUT, [0, 99]); }
    // kalk over de muur (de openingen blijven open)
    if (mt.wit > .35) { const kc = KL.kalk.clone().multiplyScalar(.95), dx = out[0] * .3, dz = out[1] * .3, hTop = y + Hm * f;
      for (const [t0, t1] of stuk) { const [x, z] = at((t0 + t1) / 2); g.box(x + dx, z + dz, y + (mt.wit < .8 ? .35 : -.1), hTop, (t1 - t0) * L + (t0 <= 0 || t1 >= 1 ? .3 : 0), .04, a2, kc, M.PLEISTER, [0, 99]); }
      for (const [t0, t1, q] of gat) { const [x, z] = at((t0 + t1) / 2), hb = q.boog ? q.h + q.br + .2 : q.h + .16; if (hTop > hb) g.box(x + dx, z + dz, y + hb, hTop, (t1 - t0) * L, .04, a2, kc, M.PLEISTER, [0, 99]); } }
  }
  // een volume (hal): L × D, hoogte Hm; openingen per zijde k (0 voor, 1 rechts, 2 achter, 3 links); open = zijden zonder muur
  function hal(g, c, o) {
    const { P0, y0, mt, R } = c, L = o.L, D = o.D, Hm = o.H, ca = Math.cos(o.rot || 0), sa = Math.sin(o.rot || 0), u0 = o.u || 0, w0 = o.w || 0;
    const P = (u, w2) => P0(u0 + u * ca - w2 * sa, w0 + u * sa + w2 * ca), y = o.y ?? y0, an = c.an + (o.rot || 0);
    const hk = [P(-L / 2, -D / 2), P(L / 2, -D / 2), P(L / 2, D / 2), P(-L / 2, D / 2)], s = c.schade || 0, kS = c.kS ?? 1;
    if (!o.zweef) voet(g, [P(-L / 2 - .35, -D / 2 - .35), P(L / 2 + .35, -D / 2 - .35), P(L / 2 + .35, D / 2 + .35), P(-L / 2 - .35, D / 2 + .35)], y);
    if (o.sokkel) g.prism(hk, Math.min(...hk.map(q => gy(...q))) - .3, y - .1, KL.raap.clone().multiplyScalar(.84), M.DROOG, [0, 99], {});
    for (let k = 0; k < 4; k++) { if ((o.open || []).includes(k)) continue; const ops = (o.op || []).filter(q => q.k === k), f = s > .05 && (k === kS || k === (kS + 1) % 4) ? 1 - s * (k === kS ? .55 : .3) : 1;
      muur(g, hk[k], hk[(k + 1) % 4], y, Hm, ops, mt, R, { f, col: o.col }); }
    // herstel: de beschadigde muur in verse steen (lichter), steigers tot het af is
    if (c.herstel > 0 && s > .05) { const A = hk[kS], B = hk[(kS + 1) % 4], a2 = Math.atan2(B[1] - A[1], B[0] - A[0]), out = [Math.sin(a2), -Math.cos(a2)];
      muurStuk(g, A[0], A[1], B[0], B[1], Math.min(1, (1 - s * .55) + c.herstel * s * .55), Hm, .56, mt.muurC.clone().lerp(KL.kalk, .18), false, R, M.DROOG, .2);
      if (c.herstel < 1) { steiger(g, A[0], A[1], B[0], B[1], Hm, out); hoop(g, (A[0] + B[0]) / 2 + out[0] * 2.6, (A[1] + B[1]) / 2 + out[1] * 2.6, 'steen', .7, R); } }
    const heel = c.herstel >= 1 || s < .3, dak = o.dak || mt.dak, top = y + Hm;
    if (o.geenDak) return { P, hk, y, top, an };
    if (!heel) { // het dak is (deels) weg: losse balken, puin binnen en buiten
      const n = 5; for (let q = 0; q < n; q++) { if (hh(c.id * 7 + q) < s) continue; const u = -L / 2 + .3 + q * (L - .6) / (n - 1); balk(g, P3(P, u, -D / 2 - .2, top + .05), P3(P, u, D / 2 + .2, top + .05), .2, KL.hout.clone().multiplyScalar(.7)); }
      const [hx, hz] = P(0, 0); hoop(g, hx, hz, 'steen', .5 + s * .5, R); const [ox, oz] = P(L / 2 + 1.4, -D / 2 - 1); hoop(g, ox, oz, 'steen', s, R); return { P, hk, y, top, an }; }
    if (dak === 'gewelf') tonGewelf(g, P, y, L, D, Hm, 1, 1, R, mt.muurC, mt.wit > .5 ? 1 : 0);
    else if (dak === 'zadel') { const yr = rietDak(g, P, y, L, D, Hm, 1, 1, R, mt.bouw === 'houtskelet' ? KL.leem.clone().lerp(KL.kalk, mt.wit * .6) : mt.wit > .6 ? KL.kalk : mt.muurC, mt.bouw === 'houtskelet', c.ouder ?? .3, mt.dek || 'riet', null); return { P, hk, y, top, an, yr }; }
    else { // plat: balken, aangestampte leem, een lage borstwering met afgeronde kop
      const leem = mt.muurC.clone().lerp(PAL.dak, .3).lerp(KL.leem, .18); for (let q = 0; q < Math.max(3, Math.round(L / .8)); q++) { const u = -L / 2 + .3 + q * (L - .6) / Math.max(2, Math.round(L / .8) - 1); for (const sd of [-1, 1]) { const A = P(u, sd * (D / 2 + .4)); g.box(A[0], A[1], top + .02, top + .2, .17, .3, an + Math.PI / 2, KL.hout.clone().multiplyScalar(.85 + R() * .2), M.HOUT, [0, 99]); } }
      const [cx, cz] = P(0, 0); g.box(cx, cz, top + .2, top + .42, L + .3, D + .3, an, leem, M.LEEMDAK, [0, 99]);
      const bw = o.bw ?? .35, bc = mt.wit > .6 ? KL.kalk.clone().multiplyScalar(.93) : mt.muurC.clone().multiplyScalar(.95);
      for (let k = 0; k < 4; k++) { const A = hk[k], B = hk[(k + 1) % 4], a2 = Math.atan2(B[1] - A[1], B[0] - A[0]); g.box((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, top + .3, top + .42 + bw, Math.hypot(B[0] - A[0], B[1] - A[1]) + .3, .3, a2, bc, M.DROOG, [0, 99]); rondKap(g, A[0], A[1], B[0], B[1], top + .42 + bw, .3, bc.clone().multiplyScalar(.92), M.PLEISTER); } }
    return { P, hk, y, top: top + .45, an };
  }
  const plaveisel = (g, pts, y, col, R) => g.prism(pts, Math.min(...pts.map(q => gy(...q))) - .4, y + .06, col || KL.steen.clone().multiplyScalar(.82), M.PLAVEI, [0, 99], {});
  const deurblad = (g, P, u, w2, y, br, an, col) => { const [x, z] = P(u, w2); g.box(x, z, y - .05, y + 1.95, br * 2 - .1, .07, an, col || C('#6b4a30'), M.HOUT, [0, 99]); };
  const bank = (g, P, u, w2, y, an, L, mt) => { const [x, z] = P(u, w2); g.box(x, z, y - .1, y + .42, L, .42, an, mt.wit > .5 ? KL.kalk.clone().multiplyScalar(.95) : mt.muurC.clone().multiplyScalar(.9), M.DROOG, [0, 99]); g.box(x, z, y + .42, y + .48, L + .05, .46, an, KL.steen, M.DROOG, [0, 99]); };
  const luifel = (g, P, u, w2, y, L, D, an, col) => { for (const s of [-1, 1]) balk(g, P3(P, u + s * (L / 2 - .1), w2 - D, y - .1), P3(P, u + s * (L / 2 - .1), w2 - D, y + 2.2), .1, KL.hout);
    const [x, z] = P(u, w2 - D / 2); g.box(x, z, y + 2.2, y + 2.3, L + .2, D + .2, an, col || KL.riet, M.LEEMDAK, [0, 99]); };
  const P3 = (P, u, w2, yy) => { const q = P(u, w2); return [q[0], yy, q[1]]; };

  // ---------- per soort ----------
  function teken(g, p, ctx) {
    const S = p.soort, R = RNG(p.id * 7919 + 77), an = p.hoek || 0, ca = Math.cos(an), sa = Math.sin(an), mx = ctx.mx, mz = ctx.mz, y0 = gy(mx, mz);
    const P0 = (u, w2) => [mx + u * ca - w2 * sa, mz + u * sa + w2 * ca], niv = Math.max(0, Math.min(3, p.niveau | 0)), r = k => hh(p.id * 53 + k * 11);
    const SPAN = { kapel: 4.8, dorpshuis: 4.4, schooltje: 4.6, herberg: 5, koffiehuis: 4, olijfpers: 5.4, wijnpers: 3.8, werkplaats: 4.4, pakhuis: 5.6, botenhuis: 4.2, wasplaats: 3.2 }[S] || 3.5, mt = methode(p, SPAN);
    const c = { P0, y0, an, mt, R, id: p.id, schade: p.schade || 0, herstel: p.herstel || 0, kS: Math.floor(r(1) * 4), ouder: p.ouder ?? .3 }, deurK = C(['#6b4a30', '#4f5e6e', '#6e5a3a', '#5a6a4a'][Math.floor(r(2) * 4)]);
    const werk = ctx.werk || [];
    if (S === 'kapel') {
      // één schip; niveau 1: klokkenboog op de voorgevel; 2: voorportaal en gewit; 3: langer schip met een apsis
      const L = 4.6 + r(3) * .8, D = 6.2 + niv * .6 + r(4) * 1.2, Hm = 3.4 + r(5) * .4;
      plaveisel(g, [P0(-L / 2 - 2, -D / 2 - 4.5), P0(L / 2 + 2, -D / 2 - 4.5), P0(L / 2 + 2, -D / 2 - .2), P0(-L / 2 - 2, -D / 2 - .2)], y0, null, R);
      const h = hal(g, c, { L, D, H: Hm, op: [{ k: 0, t: .5, br: .6, h: 2.1, boog: mt.kent.has('boog') || mt.bouw === 'steen' }, { k: 1, t: .6, br: .22, h: 2.6, h0: 1.7 }, { k: 3, t: .6, br: .22, h: 2.6, h0: 1.7 }], dak: mt.dak === 'plat' ? 'zadel' : mt.dak });
      if (c.schade < .3 || c.herstel >= 1) { deurblad(g, P0, 0, -D / 2 + .15, y0, .6, an, deurK);
        if (niv >= 1) { const yb = (h.yr || h.top) + (h.yr ? -.3 : 0), [bx, bz] = P0(0, -D / 2 - .05), kc = mt.wit > .3 ? KL.kalk : mt.muurC;   // klokkenboog: twee pijlers, een boog, een klokje
          for (const s of [-1, 1]) { const [px, pz] = P0(s * .55, -D / 2 - .05); g.box(px, pz, yb - .2, yb + 1.3, .3, .4, an, kc, M.PLEISTER, [0, 99]); }
          boog(g, bx, bz, an, yb + 1.1, .4, .4, kc, R, M.PLEISTER); g.box(bx, bz, yb + .4, yb + .95, .32, .32, an, C('#8a6a3a'), M.HOUT, [0, 99]); }
        if (niv >= 2) { const pw = 2.4; for (const s of [-1, 1]) { const [px, pz] = P0(s * pw / 2, -D / 2 - 1.8); g.box(px, pz, y0 - .1, y0 + 2.4, .4, .4, an, mt.wit > .3 ? KL.kalk : mt.muurC, M.PLEISTER, [0, 99]); }
          const [vx, vz] = P0(0, -D / 2 - .9); g.box(vx, vz, y0 + 2.4, y0 + 2.62, pw + .6, 2.1, an, mt.dek === 'pannen' ? C('#b0643c') : KL.riet, M.LEEMDAK, [0, 99]); bank(g, P0, -L / 2 + .2, -D / 2 - .9, y0, an + Math.PI / 2, 1.4, mt); }
        if (niv >= 3) { const rA = L / 2 - .45, n = 9, ac = mt.wit > .5 ? KL.kalk : mt.muurC;   // de apsis: een halve ronde achter het schip, met een eigen lager dakje
          for (let q = 0; q < n; q++) { const a = Math.PI * (q + .5) / n, [x, z] = P0(Math.cos(a) * rA, D / 2 + Math.sin(a) * rA); g.box(x, z, y0 - .1, y0 + Hm * .8, rA * Math.PI / n + .1, .55, an + Math.atan2(Math.cos(a), -Math.sin(a)), ac, M.DROOG, [0, 99]); }
          g.prism(Array.from({ length: n + 1 }, (_, q) => P0(Math.cos(Math.PI * q / n) * (rA + .35), D / 2 - .2 + Math.sin(Math.PI * q / n) * (rA + .35))), y0 + Hm * .8, y0 + Hm * .8 + .3, mt.dek === 'pannen' ? C('#b0643c') : PAL.dak, M.LEEMDAK, [0, 99], {}); } }
    } else if (S === 'dorpshuis') {
      // de raadskamer boven een open gaanderij aan het plein, een buitentrap; niveau 2: gewit en een balkon; 3: een tweede traveel
      const n = 3 + (niv >= 3 ? 1 : 0), L = n * 2.3 + .4, D = 4.6, H1 = 3, H2 = 3;
      plaveisel(g, [P0(-L / 2 - 1, -D / 2 - 3), P0(L / 2 + 1, -D / 2 - 3), P0(L / 2 + 1, D / 2 + .3), P0(-L / 2 - 1, D / 2 + .3)], y0, null, R);
      const kc = mt.wit > .4 ? KL.kalk : mt.muurC;
      for (let q = 0; q <= n; q++) { const u = -L / 2 + .2 + q * (L - .4) / n; for (const w2 of [-D / 2 + .2, D / 2 - .2]) { const [x, z] = P0(u, w2); g.box(x, z, y0 - .1, y0 + H1, .55, .55, an, kc, mt.bouw === 'steen' ? M.DROOG : M.PLEISTER, [0, 99]); } }
      for (let q = 0; q < n; q++) { const u = -L / 2 + .2 + (q + .5) * (L - .4) / n, [x, z] = P0(u, -D / 2 + .2); boog(g, x, z, an, y0 + H1 - 1.05, .82, .55, kc, R, M.DROOG); const [x2, z2] = P0(u, D / 2 - .2); if (q % 2) boog(g, x2, z2, an, y0 + H1 - 1.05, .82, .55, kc, R, M.DROOG); else g.box(x2, z2, y0 - .1, y0 + H1, (L - .4) / n, .5, an, kc, M.DROOG, [0, 99]); }
      const [fx, fz] = P0(0, 0); g.box(fx, fz, y0 + H1, y0 + H1 + .3, L + .2, D + .2, an, KL.hout.clone().multiplyScalar(.8), M.HOUT, [0, 99]);
      const h = hal(g, { ...c, y0: y0 + H1 + .3 }, { L, D, H: H2, zweef: true, op: [{ k: 0, t: .3, br: .32, h: 2.2, h0: .9 }, { k: 0, t: .7, br: .32, h: 2.2, h0: .9 }, { k: 3, t: .5, br: .45, h: 2.0 }] });
      const [tx, tz] = [0, 0]; for (let s = 0; s < 12; s++) { const t = s / 12, [x, z] = P0(-L / 2 - .7, D / 2 - .4 - t * (D - .6)), yy = y0 + (s + 1) * (H1 + .3) / 12; g.box(x, z, gy(x, z) - .1, yy, .9, (D - .6) / 12 + .03, an, kc.clone().multiplyScalar(.95), M.DROOG, [0, 99]); } void tx; void tz; void h;
      if (niv >= 2) { const [bx, bz] = P0(0, -D / 2 - .5); g.box(bx, bz, y0 + H1 + .2, y0 + H1 + .32, 2.4, 1, an, KL.hout, M.HOUT, [0, 99]); balk(g, P3(P0, -1.2, -D / 2 - 1, y0 + H1 + 1.2), P3(P0, 1.2, -D / 2 - 1, y0 + H1 + 1.2), .06, KL.hout); }
      bank(g, P0, 0, D / 2 - .7, y0, an, L - 1.2, mt);
    } else if (S === 'schooltje') {
      // een lokaal met grote ramen naar het zuiden en een ommuurd binnenplaatsje met een boom; niveau 2: tweede lokaal
      const L = 6 + r(3) * .8, D = 4.4, Hm = 3;
      hal(g, c, { L, D, H: Hm, op: [{ k: 0, t: .22, br: .5, h: 2.1 }, { k: 0, t: .55, br: .45, h: 2.3, h0: .9 }, { k: 0, t: .82, br: .45, h: 2.3, h0: .9 }, { k: 2, t: .5, br: .4, h: 2.3, h0: 1.0 }] });
      if (niv >= 2) hal(g, c, { L: 4, D: 4, H: 2.8, u: L / 2 + 2, w: .2, op: [{ k: 0, t: .5, br: .45, h: 2.3, h0: .9 }] });
      deurblad(g, P0, -L / 2 + L * .22, -D / 2 + .15, y0, .5, an, deurK);
      const hw = [[-L / 2, -D / 2], [-L / 2, -D / 2 - 5], [L / 2, -D / 2 - 5], [L / 2, -D / 2]];
      for (let k = 0; k < 3; k++) { const A = P0(...hw[k]), B = P0(...hw[k + 1]); if (k === 1) { const M1 = P0(-.7, -D / 2 - 5), M2 = P0(.7, -D / 2 - 5); muurStuk(g, A[0], A[1], M1[0], M1[1], 1, 1.3, .45, mt.wit > .5 ? KL.kalk : mt.muurC, true, R, M.DROOG, .3); muurStuk(g, M2[0], M2[1], B[0], B[1], 1, 1.3, .45, mt.wit > .5 ? KL.kalk : mt.muurC, true, R, M.DROOG, .3); } else muurStuk(g, A[0], A[1], B[0], B[1], 1, 1.3, .45, mt.wit > .5 ? KL.kalk : mt.muurC, true, R, M.DROOG, .3); }
      const [tx, tz] = P0(L / 2 - 1.1, -D / 2 - 4), ty = gy(tx, tz); balk(g, [tx, ty - .1, tz], [tx + .2, ty + 2.6, tz], .2, KL.hout.clone().multiplyScalar(.75)); kruin(g, tx + .2, tz, ty + 2.7, 1.5, C('#6a7a4e'), R, 9);
      for (let q = 0; q < 3; q++) bank(g, P0, -L / 2 + 1.4 + q * 1.2, -D / 2 - 3.6, y0, an, .9, mt);
    } else if (S === 'herberg' || S === 'koffiehuis') {
      // herberg: gelagzaal beneden, kamers boven, een stal opzij; koffiehuis: één zaal met een pergola en tafels aan het plein (onder de boom)
      const herb = S === 'herberg', L = herb ? 7.6 : 5.4, D = herb ? 5.2 : 4.4;
      hal(g, c, { L, D, H: 3, op: [{ k: 0, t: .3, br: .6, h: 2.1, boog: herb && mt.bouw === 'steen' }, { k: 0, t: .7, br: .4, h: 2.3, h0: 1 }, { k: 1, t: .5, br: .3, h: 2.2, h0: 1.1 }], dak: herb ? 'plat' : undefined, geenDak: false });
      deurblad(g, P0, -L / 2 + L * .3, -D / 2 + .15, y0, .6, an, deurK);
      if (herb) { hal(g, { ...c, y0: y0 + 3.45 }, { L, D, H: 2.7, op: [{ k: 0, t: .25, br: .3, h: 2.1, h0: .9 }, { k: 0, t: .5, br: .3, h: 2.1, h0: .9 }, { k: 0, t: .75, br: .3, h: 2.1, h0: .9 }] });
        hal(g, c, { L: 4, D: 4.2, H: 2.4, u: L / 2 + 2.05, w: .4, op: [{ k: 0, t: .5, br: .8, h: 2.0 }], dak: mt.dak === 'gewelf' ? 'plat' : mt.dak });
        const [bx, bz] = P0(0, -D / 2 - .55); g.box(bx, bz, y0 + 3.4, y0 + 3.52, L - 1, 1.1, an, KL.hout, M.HOUT, [0, 99]); balk(g, P3(P0, -L / 2 + .5, -D / 2 - 1.05, y0 + 4.4), P3(P0, L / 2 - .5, -D / 2 - 1.05, y0 + 4.4), .06, KL.hout);
        const [tx, tz] = P0(-L / 2 + .3, -D / 2 - .3); balk(g, [tx, y0 + 2.6, tz], [tx - Math.sin(an) * .1 - Math.cos(an) * .9, y0 + 2.6, tz + Math.cos(an) * -.1 - Math.sin(an) * .9], .06, KL.hout); kruin(g, tx - Math.cos(an) * .9, tz - Math.sin(an) * .9, y0 + 2.1, .45, C('#5f7a3a'), R, 3); }   // de groene tak: hier schenkt men
      const pd = herb ? 3 : 4.2, hP = 2.4; for (const [u, w2] of [[-L / 2 + .3, -D / 2 - pd], [L / 2 - .3, -D / 2 - pd]]) balk(g, P3(P0, u, w2, y0 - .1), P3(P0, u, w2, y0 + hP), .12, KL.hout);
      balk(g, P3(P0, -L / 2 + .1, -D / 2 - pd, y0 + hP), P3(P0, L / 2 - .1, -D / 2 - pd, y0 + hP), .1, KL.hout); for (let q = 0; q < 8; q++) { const u = -L / 2 + .4 + q * (L - .8) / 7; balk(g, P3(P0, u, -D / 2 - .2, y0 + hP + .08), P3(P0, u, -D / 2 - pd - .1, y0 + hP + .08), .05, KL.riet.clone().multiplyScalar(.8)); }
      const blad = C('#5f7d38'); for (let k = 0; k < 16; k++) { if (R() < .3) continue; const [x, z] = P0((R() - .5) * (L - .6), -D / 2 - R() * pd), s2 = .35 + R() * .3; g.prism(Array.from({ length: 5 }, (_, q) => [x + Math.cos(q * 1.257 + k) * s2, z + Math.sin(q * 1.257 + k) * s2]), y0 + hP + .05, y0 + hP + .25 + R() * .2, blad.clone().multiplyScalar(.8 + R() * .35), M.LOOF, [0, 99], {}); }
      for (let q = 0; q < (herb ? 2 : 3); q++) { const [x, z] = P0(-L / 2 + 1.2 + q * 1.8, -D / 2 - pd / 2 - .3); g.prism(Array.from({ length: 8 }, (_, j) => [x + Math.cos(j * .785) * .4, z + Math.sin(j * .785) * .4]), y0 + .7, y0 + .76, KL.hout, M.HOUT, [0, 99], {}); g.box(x, z, y0, y0 + .7, .1, .1, 0, KL.hout, M.HOUT, [0, 99]);
        for (const s of [-1, 1]) { const [sx, sz] = P0(-L / 2 + 1.2 + q * 1.8 + s * .65, -D / 2 - pd / 2 - .3); g.box(sx, sz, y0, y0 + .45, .35, .35, an, KL.hout.clone().multiplyScalar(.8), M.HOUT, [0, 99]); } }
      bank(g, P0, L / 2 - 1.2, -D / 2 - .45, y0, an, 1.6, mt);
    } else if (S === 'fontein') {
      // een muur met een boognis, een spuwer en een trog; niveau 1: tweede trog voor de dieren; 2: gewit met een kalklijst; 3: een overdekt bankje
      const kc = mt.wit > .4 || niv >= 2 ? KL.kalk : mt.muurC; plaveisel(g, [P0(-2.6, -3), P0(2.6, -3), P0(2.6, .5), P0(-2.6, .5)], y0, null, R);
      g.box(...P0(0, 0), y0 - .1, y0 + 2.4, 3, .7, an, kc, M.PLEISTER, [0, 99]); boog(g, ...P0(0, -.36), an, y0 + 1.3, .55, .1, kc.clone().multiplyScalar(1.03), R, M.PLEISTER);
      g.box(...P0(0, -.33), y0 + .7, y0 + 1.3, 1.05, .06, an, C('#4a4640'), M.GAT, [0, 99]); balk(g, P3(P0, 0, -.35, y0 + 1.2), P3(P0, 0, -.75, y0 + 1.12), .07, C('#8a8a82'));
      g.box(...P0(0, -1.05), y0 - .1, y0 + .65, 2.4, .8, an, mt.muurC.clone().multiplyScalar(.95), M.DROOG, [0, 99]); g.box(...P0(0, -1.05), y0 + .52, y0 + .6, 2.1, .55, an, WATER, M.PLEISTER, [0, 99]);
      if (niv >= 1) { g.box(...P0(2.2, -1.4), y0 - .1, y0 + .45, 1.4, 1.2, an + .3, mt.muurC.clone().multiplyScalar(.9), M.DROOG, [0, 99]); g.box(...P0(2.2, -1.4), y0 + .36, y0 + .4, 1.1, .9, an + .3, WATER, M.PLEISTER, [0, 99]); }
      if (niv >= 3) { bank(g, P0, -2.2, -1.2, y0, an + Math.PI / 2, 1.6, mt); const [tx, tz] = P0(-2.4, .8); balk(g, [tx, y0, tz], [tx, y0 + 2.4, tz], .25, KL.hout.clone().multiplyScalar(.75)); kruin(g, tx, tz, y0 + 2.2, 2.4, C('#6f7a52'), R, 9); }
      for (let q = 0; q < 2; q++) { const [x, z] = P0(-1 + q * 2, -1.8); kruikJe(g, x, z, y0, 1.1, R); }
    } else if (S === 'wasplaats') {
      // een lange stenen bak met schuine wasstenen, water van de bron; niveau 1+: een zadeldak op pijlers (open), 3: een tweede bak
      const L = 6 + niv * 1.2, D = 2.6; plaveisel(g, [P0(-L / 2 - 1, -D / 2 - 1.4), P0(L / 2 + 1, -D / 2 - 1.4), P0(L / 2 + 1, D / 2 + 1.4), P0(-L / 2 - 1, D / 2 + 1.4)], y0, null, R);
      for (const bk of niv >= 3 ? [-.75, .75] : [0]) { const [bx, bz] = P0(0, bk); g.box(bx, bz, y0 - .1, y0 + .75, L, niv >= 3 ? 1.2 : 1.6, an, mt.muurC.clone().multiplyScalar(.95), M.DROOG, [0, 99]); g.box(bx, bz, y0 + .58, y0 + .66, L - .3, niv >= 3 ? .9 : 1.3, an, WATER, M.PLEISTER, [0, 99]);
        for (let q = 0; q < Math.round(L / 1.1); q++) for (const s of [-1, 1]) { const [sx, sz] = P0(-L / 2 + .6 + q * 1.1, bk + s * (niv >= 3 ? .55 : .75)); g.box(sx, sz, y0 + .7, y0 + .82, .9, .3, an, KL.steen.clone().multiplyScalar(1.05), M.DROOG, [0, 99]); } }
      if (niv >= 1) { const hp = 2.6; for (let q = 0; q <= Math.round(L / 2.4); q++) for (const s of [-1, 1]) { const [px, pz] = P0(-L / 2 + q * L / Math.round(L / 2.4), s * (D / 2 + .3)); g.box(px, pz, y0 - .1, y0 + hp, .4, .4, an, mt.wit > .4 ? KL.kalk : mt.muurC, M.DROOG, [0, 99]); }
        rietDak(g, P0, y0, L + .4, D + .6, hp, 1, 1, R, mt.muurC, false, .3, mt.dek || 'riet', null); }
      for (let q = 0; q < 3; q++) { const [x, z] = P0(-L / 2 + 1 + q * 1.6, D / 2 + .9); g.box(x, z, y0, y0 + .35, .5, .4, R() * 3, C(['#e8e2d2', '#3d5a7a', '#a8503a'][q]), M.HOUT, [0, 99]); }
    } else if (S === 'dorpsoven') {
      // een gemeenschapsoven: gewelfde oven op een voet, een afdak voor wie bakt, de houtstapel en een schouw; niveau 2: tweede oven
      const n = niv >= 2 ? 2 : 1; for (let q = 0; q < n; q++) { const [ox, oz] = P0((q - (n - 1) / 2) * 2.6, .6), oy = y0;
        g.box(ox, oz, oy - .1, oy + .8, 2.3, 2.1, an, mt.muurC.clone().multiplyScalar(.85), M.DROOG, [0, 99]);
        for (let l = 0; l < 7; l++) { const t = l / 7, rr = 1 * Math.cos(t * 1.45) + .02; g.prism(Array.from({ length: 12 }, (_, j) => [ox + Math.cos(j * .524) * rr, oz + Math.sin(j * .524) * rr]), oy + .8 + l * .17, oy + .8 + (l + 1) * .17, C('#a8825e').multiplyScalar(.9 + l * .02), M.PLEISTER, [0, 99], {}); }
        g.box(...P0((q - (n - 1) / 2) * 2.6, -.42), oy + .85, oy + 1.3, .5, .1, an, C('#241c16'), M.GAT, [0, 99]); schoorsteen(g, ...P0((q - (n - 1) / 2) * 2.6, 1.3), oy + 1.7, mt.muurC.clone().multiplyScalar(.8), R, .8); }
      const hP = 2.4, L = n * 2.6 + 1.2; for (const s of [-1, 1]) balk(g, P3(P0, s * L / 2, -2.4, y0 - .1), P3(P0, s * L / 2, -2.4, y0 + hP), .14, KL.hout);
      { const A = P3(P0, -L / 2 - .2, -.3, y0 + hP + .4), B = P3(P0, L / 2 + .2, -.3, y0 + hP + .4), Cc = P3(P0, L / 2 + .2, -2.7, y0 + hP), Dd = P3(P0, -L / 2 - .2, -2.7, y0 + hP); g.ref = [mx, y0 - 3, mz]; g.quad(A, B, Cc, Dd, mt.dek === 'pannen' ? C('#b0643c') : KL.riet, M.LEEMDAK, [0, 99], KL.riet, y0); g.quad([A[0], A[1] + .1, A[2]], [B[0], B[1] + .1, B[2]], [Cc[0], Cc[1] + .1, Cc[2]], [Dd[0], Dd[1] + .1, Dd[2]], KL.riet, M.LEEMDAK, [0, 99], KL.riet, y0); g.ref = null; }
      for (let q = 0; q < 6; q++) { const [x, z] = P0(L / 2 + .8, -.6 + q * .15); balk(g, [x - .1, y0 + .1 + (q % 3) * .17, z], [x + 1.2, y0 + .1 + (q % 3) * .17, z], .16, KL.takken.clone().multiplyScalar(.85 + R() * .3)); }
      g.box(...P0(-L / 2 + .8, -1.6), y0, y0 + .8, 1.4, .6, an, KL.hout, M.HOUT, [0, 99]);   // de tafel om te kneden
    } else if (S === 'dorsvloer') {
      // een ronde vloer op een winderige plek; niveau 0 aangestampte aarde met een steenrand, 1+ geplaveid met platte stenen, 2+ een muurtje en een paal
      const rr = 4.2 + niv * .4, n = 28; g.prism(Array.from({ length: n }, (_, q) => [mx + Math.cos(q / n * 6.283) * rr, mz + Math.sin(q / n * 6.283) * rr]), y0 - .5, y0 + .08, niv >= 1 ? KL.steen.clone().lerp(C('#d8ccb4'), .25) : C('#b89a72'), niv >= 1 ? M.PLAVEI : M.AARDE, [0, 99], {});
      for (let q = 0; q < n; q++) { const a = q / n * 6.283; g.box(mx + Math.cos(a) * (rr + .15), mz + Math.sin(a) * (rr + .15), y0 - .2, y0 + (niv >= 2 ? .55 : .2), rr * 6.283 / n + .05, .35, a + Math.PI / 2, mt.muurC.clone().multiplyScalar(.88 + R() * .12), M.DROOG, [0, 99]); }
      if (niv >= 2) balk(g, [mx, y0, mz], [mx, y0 + 1.6, mz], .15, KL.hout);
      for (let q = 0; q < 5; q++) { const a = R() * 6.28, d = R() * rr * .7; g.box(mx + Math.cos(a) * d, mz + Math.sin(a) * d, y0 + .08, y0 + .12, .9, .6, R() * 3, C('#d6b25a'), M.HOOI, [0, 99]); }
    } else if (S === 'olijfpers' || S === 'wijnpers') {
      // olijfpers: een hoge hal rond de molensteen en de pers, een brede poort voor de ezels, de persboom steekt door de muur; kruiken
      // wijnpers: half in de helling, een treedbak met een goot naar de kelder
      const olijf = S === 'olijfpers', L = olijf ? 7.4 + niv * .8 : 5, D = olijf ? 5.6 : 4.2, Hm = olijf ? 3.6 : 2.6;
      const h = hal(g, c, { L, D, H: Hm, op: [{ k: 0, t: .35, br: olijf ? 1 : .55, h: 2.4, boog: olijf && mt.bouw === 'steen' }, { k: 1, t: .5, br: .25, h: 2.7, h0: 1.9 }], sokkel: !olijf });
      if (olijf) { const [bx, bz] = P0(L / 2 - .5, .3); balk(g, [bx, y0 + 2.4, bz], [bx + Math.cos(an) * 2.2, y0 + 2.2, bz + Math.sin(an) * 2.2], .35, KL.hout.clone().multiplyScalar(.7));
        const [sx, sz] = P0(L / 2 + 1.9, .3); g.box(sx, sz, y0 - .1, y0 + 1.2, .7, .7, an, KL.steen, M.DROOG, [0, 99]);
        for (let q = 0; q < 9; q++) { const [x, z] = P0(-L / 2 - .7, -D / 2 + .5 + q * .5); kruikJe(g, x, z, y0, 1.6 + R() * .3, R); }
        const [mx2, mz2] = P0(-1.2, -D / 2 - 2.4); g.prism(Array.from({ length: 14 }, (_, q) => [mx2 + Math.cos(q * .449) * 1.1, mz2 + Math.sin(q * .449) * 1.1]), y0 - .1, y0 + .7, KL.steen.clone().multiplyScalar(.95), M.DROOG, [0, 99], {});   // een tweede molensteen buiten
        g.box(mx2, mz2, y0 + .7, y0 + 1.5, .35, 1.4, an, C('#a49c8e'), M.DROOG, [0, 99]); balk(g, [mx2, y0 + 1.1, mz2], [mx2 + Math.cos(an + 1.2) * 2.6, y0 + 1.0, mz2 + Math.sin(an + 1.2) * 2.6], .12, KL.hout); }
      else { const [tx, tz] = P0(0, -D / 2 - 1.7); g.box(tx, tz, y0 - .1, y0 + .7, 2.6, 2.2, an, mt.muurC.clone().multiplyScalar(.92), M.DROOG, [0, 99]); g.box(tx, tz, y0 + .6, y0 + .66, 2.2, 1.8, an, C('#5a2a3a'), M.PLEISTER, [0, 99]); balk(g, P3(P0, .9, -D / 2 - .8, y0 + .5), P3(P0, .9, -D / 2 - .1, y0 + .1), .14, KL.steen);
        for (let q = 0; q < 3; q++) { const [x, z] = P0(-D / 2 - .4 + q * .8, D / 2 + .7); g.prism(Array.from({ length: 10 }, (_, j) => [x + Math.cos(j * .628) * .35, z + Math.sin(j * .628) * .35]), y0, y0 + .85, KL.hout.clone().multiplyScalar(.75), M.HOUT, [0, 99], {}); } }
      void h;
    } else if (S === 'werkplaats') {
      // een werkruimte met een buitenwerkplek onder een luifel; het ambacht bepaalt de rest: smidse (open front, esse en schouw), pottenbakker
      // (een bijenkorfoven apart, droogrek met potten), wever (grote ramen, een weefgetouw onder de luifel), timmerman (hout en balken)
      const am = p.ambacht || ['smid', 'pottenbakker', 'wever', 'timmerman'][Math.floor(r(9) * 4)], L = 5.2 + niv * .8, D = 4, Hm = am === 'wever' ? 3.1 : 2.9;
      const ops = am === 'smid' ? [] : am === 'wever' ? [{ k: 0, t: .2, br: .5, h: 2.1 }, { k: 0, t: .55, br: .55, h: 2.4, h0: .9 }, { k: 0, t: .85, br: .4, h: 2.4, h0: .9 }] : [{ k: 0, t: .3, br: .9, h: 2.2 }, { k: 0, t: .75, br: .35, h: 2.2, h0: 1 }];
      hal(g, c, { L, D, H: Hm, op: ops, open: am === 'smid' ? [0] : [] });
      if (am === 'smid') { for (const s of [-1, 1]) balk(g, P3(P0, s * (L / 2 - .15), -D / 2, y0 - .1), P3(P0, s * (L / 2 - .15), -D / 2, y0 + Hm), .2, KL.hout); const [ex, ez] = P0(-L / 4, D / 2 - .7); g.box(ex, ez, y0 - .1, y0 + .95, 1.3, 1, an, KL.raap.clone().multiplyScalar(.7), M.DROOG, [0, 99]); schoorsteen(g, ...P0(-L / 4, D / 2 - .5), y0 + Hm + .4, mt.muurC.clone().multiplyScalar(.65), R, 1.3); g.box(...P0(.4, 0), y0, y0 + .75, .3, .55, an, C('#3a3634'), M.HOUT, [0, 99]); }
      else luifel(g, P0, 0, -D / 2, y0, L - .4, 2, an, am === 'wever' ? C('#c8b896') : KL.riet);
      if (am === 'pottenbakker') { const [ox, oz] = P0(L / 2 + 2.4, 1); for (let l = 0; l < 8; l++) { const t = l / 8, rr = 1.2 * Math.cos(t * 1.4) + .05; g.prism(Array.from({ length: 12 }, (_, j) => [ox + Math.cos(j * .524) * rr, oz + Math.sin(j * .524) * rr]), y0 - .1 + l * .26, y0 + .16 + l * .26, C('#9a7a5a').multiplyScalar(.85 + l * .02), M.PLEISTER, [0, 99], {}); }
        for (let q = 0; q < 2; q++) { const [rx, rz] = P0(-1 + q * 2.4, -D / 2 - 1.2); g.box(rx, rz, y0 + .8, y0 + .86, 2, .5, an, KL.hout, M.HOUT, [0, 99]); for (let j = 0; j < 4; j++) { const [kx, kz] = P0(-1.7 + q * 2.4 + j * .45, -D / 2 - 1.2); kruikJe(g, kx, kz, y0 + .86, .9, R); } } }
      if (am === 'wever') { const [wx, wz] = P0(1, -D / 2 - 1); for (const s of [-1, 1]) balk(g, [wx + Math.cos(an) * s * .7, y0, wz + Math.sin(an) * s * .7], [wx + Math.cos(an) * s * .7, y0 + 1.6, wz + Math.sin(an) * s * .7], .08, KL.hout); g.box(wx, wz, y0 + .5, y0 + 1.5, 1.3, .03, an, C(['#3d5a7a', '#a8503a', '#d8b860'][Math.floor(r(11) * 3)]), M.HOUT, [0, 99]); }
      if (am === 'timmerman') for (let q = 0; q < 6; q++) { const [x, z] = P0(L / 2 + 1, -1.2 + q * .35); balk(g, [x - 1.6, y0 + .15 + (q % 2) * .25, z], [x + 1.6, y0 + .15 + (q % 2) * .25, z], .22, KL.hout.clone().multiplyScalar(.8 + R() * .3)); }
      werk.push([...P0(0, -D / 2 - 1), an + Math.PI / 2, am === 'smid' ? 'hakken' : 'metselen']);
    } else if (S === 'pakhuis') {
      // aan de kade: een poort naar het water, een hijsbalk, kisten en balen; niveau 2+: een verdieping; meerdere pakhuizen mogen naast elkaar
      const L = 7 + r(3) * 2 + niv * .6, D = 5.6, lagen = niv >= 2 ? 2 : 1;
      hal(g, c, { L, D, H: 3.2, op: [{ k: 0, t: .5, br: 1.1, h: 2.6, boog: mt.bouw === 'steen' && mt.kent.has('boog') }, { k: 1, t: .5, br: .2, h: 2.8, h0: 2.2 }], dak: lagen === 1 ? undefined : 'plat' });
      if (lagen === 2) { hal(g, { ...c, y0: y0 + 3.65 }, { L, D, H: 2.6, op: [{ k: 0, t: .5, br: .7, h: 2.2 }] }); balk(g, P3(P0, 0, -D / 2 + .2, y0 + 6.1), P3(P0, 0, -D / 2 - 1.1, y0 + 6.1), .2, KL.hout); balk(g, P3(P0, 0, -D / 2 - 1, y0 + 6.05), P3(P0, 0, -D / 2 - 1, y0 + 4), .02, KL.touw); }
      deurblad(g, P0, 0, -D / 2 + .15, y0, 1.1, an, deurK.clone().multiplyScalar(.85));
      for (let q = 0; q < 7; q++) { const [x, z] = P0(-L / 2 + .8 + (q % 4) * .9, -D / 2 - 1.2 - Math.floor(q / 4) * .9); g.box(x, z, y0, y0 + .55 + (q % 3) * .1, .75, .65, an + R() * .3, q % 2 ? KL.hout.clone().multiplyScalar(.85) : C('#c8b896'), M.HOUT, [0, 99]); }
    } else if (S === 'botenhuis') {
      // een open loods op het strand: palen, een riet- of pannendak, een boot op rollen, een helling naar het water
      const L = 4.4, D = 10, hp = 2.4; for (let q = 0; q <= 4; q++) for (const s of [-1, 1]) balk(g, P3(P0, s * L / 2, -D / 2 + q * D / 4, gy(...P0(s * L / 2, -D / 2 + q * D / 4)) - .2), P3(P0, s * L / 2, -D / 2 + q * D / 4, y0 + hp), .16, KL.hout);
      if (niv >= 1) { const [ax, az] = P0(0, D / 2 - .2); muurStuk(g, ...P0(-L / 2, D / 2), ...P0(L / 2, D / 2), 1, hp, .5, mt.muurC, false, R, M.DROOG, .4); void ax; void az; }
      rietDak(g, P0, y0, L + .4, D, hp, 1, 1, R, mt.muurC, true, .4, mt.dek === 'pannen' ? 'pannen' : 'riet', null);
      const [bx, bz] = P0(0, .5); g.prism([P0(0, -3.3), P0(.75, -1.5), P0(.85, 1.8), P0(0, 3.3), P0(-.85, 1.8), P0(-.75, -1.5)], y0 + .25, y0 + .85, C('#6a4a32'), M.HOUT, [0, 99], {}); void bx; void bz;
      for (let q = 0; q < 6; q++) { const [rx, rz] = P0(0, -D / 2 - 1 - q * 1.4); balk(g, P3(P0, -.9, -D / 2 - 1 - q * 1.4, gy(rx, rz) + .05), P3(P0, .9, -D / 2 - 1 - q * 1.4, gy(rx, rz) + .05), .14, KL.hout.clone().multiplyScalar(.75)); }
    } else if (S === 'zoutpan') {
      // groot: een raster van ondiepe bakken met lage aarden dijkjes, hoe verder van de zee hoe witter (verdamping), zouthopen en een schuur
      const nU = 5 + niv, nW = 4 + Math.min(2, niv), B = 3.2, L = nU * B, D = nW * B;
      for (let a = 0; a < nU; a++) for (let b = 0; b < nW; b++) { const u = -L / 2 + (a + .5) * B, w2 = -D / 2 + (b + .5) * B, [x, z] = P0(u, w2), yy = gy(x, z), t = b / (nW - 1);
        g.box(x, z, yy - .3, yy + .02, B - .35, B - .35, an, t > .6 ? ZOUT.clone().lerp(C('#e8dfd0'), R() * .3) : WATER.clone().lerp(ZOUT, t * .8 + R() * .1), M.PLEISTER, [0, 99]);
        for (const [du, dw, rr] of [[B / 2, 0, 0], [0, B / 2, 1]]) { const [ex, ez] = P0(u + du, w2 + dw); g.box(ex, ez, gy(ex, ez) - .2, gy(ex, ez) + .14, rr ? B + .1 : .3, rr ? .3 : B + .1, an, C('#a8906c'), M.AARDE, [0, 99]); } }
      for (let q = 0; q < 3 + niv; q++) { const [hx, hz] = P0(-L / 2 + 1 + q * 2.2, D / 2 + 1.4), hy = gy(hx, hz); for (let l = 0; l < 4; l++) { const rr = .9 * (1 - l / 4); g.prism(Array.from({ length: 10 }, (_, j) => [hx + Math.cos(j * .628) * rr, hz + Math.sin(j * .628) * rr]), hy - .05 + l * .22, hy + .17 + l * .22, ZOUT, M.PLEISTER, [0, 99], {}); } }
      hal(g, { ...c, y0: gy(...P0(L / 2 + 3, D / 2)) }, { L: 4.2, D: 3.6, H: 2.4, u: L / 2 + 3, w: D / 2 - 1, op: [{ k: 0, t: .5, br: .8, h: 2 }] });
      for (let q = 0; q < 2; q++) werk.push([...P0(-L / 4 + q * L / 2, D / 2 - B / 2), an, 'graven']);
    }
    return werk;
  }
  return { teken, methode };
}
