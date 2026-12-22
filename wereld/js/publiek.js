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
export const PUBLIEK = new Set(['kapel', 'dorpshuis', 'schooltje', 'herberg', 'koffiehuis', 'fontein', 'wasplaats', 'dorpsoven', 'dorsvloer', 'olijfpers', 'wijnpers', 'werkplaats', 'pakhuis', 'botenhuis', 'zoutpan', 'treffer']);
export function maakPubliek(H) {
  const { thema, themaSteen, V, W, terr, KL, C, M, PAL, gy, hh, muurStuk, balk, rietDak, tonGewelf, schoorsteen, voet, kruikJe, rondKap, vakwerk, hoop, steiger, bol } = H;
  // een kruin: een gladde, wat onregelmatige koepel van blad, geen blokken
  const kruin = (g, x, z, y, r, col, R) => bol(g, x, z, y - r * .45, r, r * 1.25, col, M.LOOF, R, { kegel: false, nA: 12, nH: 6, lang: 1 + R() * .25, an: R() * 3 });
  const WATER = C('#5d7f86'), ZOUT = C('#f2efe8');

  // ---------- de methode: wat het dorp heeft en kent ----------
  function methode(p, span) {
    const g = p.grond || {}, st = g.steen ?? 1, ho = g.hout ?? .6, le = g.leem ?? .5, ka = g.kalk ?? .4, ri = g.riet ?? .5, kl = g.klei ?? .4, kent = new Set(p.kent || ['zadeldak']);
    const bouw = p.bouw || (st >= .35 ? 'steen' : ho >= .3 ? 'houtskelet' : 'leem');
    let dak = p.dakvorm, dek = p.dak;
    if (!dak) { if (span > 4.5 && bouw === 'steen' && kent.has('gewelf') && ka >= .3) dak = 'gewelf';
      else if (kent.has('zadeldak') && (bouw === 'houtskelet' || ho >= .4 || span > 4.5)) dak = 'zadel';
      // zonder het zadeldak te kennen kan een dorp wel een steil rieten dak leggen: de oudste hellende dekking, op een eenvoudig gebinte
      else if (ri >= .3 && ho >= .25 && (bouw !== 'steen' || ho >= .4 || span > 4.5)) { dak = 'zadel'; dek = dek || 'riet'; } else dak = 'plat'; }
    // dorpsthema: een publiek gebouw draagt het dak van het dorp, op grotere schaal; in een dorp van platte daken of gewelven
    // is het herkenbare element het gewelf (een grote overspanning in steen met kalk), anders hetzelfde dak met dezelfde dekking
    const TH0 = thema(); if (TH0 && !p.dakvorm && bouw === 'steen') { const d0 = TH0.dak;
      if (d0 === 'plat' || d0 === 'gewelf') { dak = span > 4.5 && (ka >= .3 || TH0.wit > .4) ? 'gewelf' : 'plat'; dek = null; }
      else { dak = 'zadel'; dek = d0 === 'pannen' ? 'pannen' : d0 === 'leien' ? 'platen' : 'riet'; } }
    if (dak === 'zadel' && !dek) dek = !kent.has('zadeldak') ? 'riet' : kent.has('pannen') && kl >= .3 ? 'pannen' : bouw === 'houtskelet' || ri >= .5 ? 'riet' : st >= .7 ? 'platen' : 'riet';
    const cel = p.cel ?? 0, rots = (V.rockCol ? V.rockCol(W.geo[cel]) : KL.raap.clone()).lerp(C('#cdb790'), .6);   // zandsteenkleurig, zoals de woningen
    { const lum = rots.r * .3 + rots.g * .55 + rots.b * .15; if (lum < .24) rots.lerp(C('#9a9284'), .5); }
    const TH = thema(), muurC = bouw === 'leem' ? KL.leem.clone().lerp(C('#c8a27a'), .3) : TH ? themaSteen(p.id || 0) : rots;   // dorpsthema: dezelfde steen als de woningen
    const wit = Math.max(0, Math.min(1, p.wit ?? (TH ? TH.wit : bouw === 'steen' && ka > .6 ? .5 : 0)));
    return { bouw, dak, dek, muurC, wit, kent, ka, ho, mortel: ka >= .5 && bouw === 'steen', ruw: bouw === 'steen' ? (ka >= .5 ? .25 : .45) : .2 };
  }

  // ---------- bouwstenen ----------
  const RNG = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  // een boog boven een opening: stenen langs een halve cirkel (of korfboog), in de muur
  function boog(g, x, z, a2, y, br, dik, col, R, m = M.DROOG) {
    const n = 9, r = br; for (let q = 0; q < n; q++) { const t0 = q / n * Math.PI, t1 = (q + 1) / n * Math.PI, tm = (t0 + t1) / 2, cx = Math.cos(Math.PI - tm) * (r + .14), cy = Math.sin(tm) * (r + .14);
      g.box(x + Math.cos(a2) * cx, z + Math.sin(a2) * cx, y + cy - .15, y + cy + .15, r * Math.PI / n + .04, dik, a2, col.clone().multiplyScalar(.92 + R() * .12), m, [0, 99]); }
  }
  // een boogtravee als gladde wand: van de boog (halve cirkel, straal r, aanzet yv) tot yTop, over de volle traveebreedte (2·hb);
  // zo zijn de zwikken gevuld en loopt de boog rond in plaats van in trapjes
  function boogWand(g, P0, uc, w2, yv, r, hb, yTop, dik, col, m) {
    const n = 14, yb = u => Math.abs(u - uc) < r ? yv + Math.sqrt(r * r - (u - uc) ** 2) : yv, Q = (u, w, y) => { const [x, z] = P0(u, w); return [x, y, z]; }, ref = g.ref;
    for (let k = 0; k < n; k++) { const u0 = uc - hb + 2 * hb * k / n, u1 = uc - hb + 2 * hb * (k + 1) / n, y0 = yb(u0), y1 = yb(u1), c = col.clone().multiplyScalar(.95 + hh(k * 7 + uc * 3) * .06);
      const [mx, mz] = P0((u0 + u1) / 2, w2); g.ref = [mx, (Math.max(y0, y1) + yTop) / 2, mz];
      g.quad(Q(u0, w2 - dik / 2, y0), Q(u1, w2 - dik / 2, y1), Q(u1, w2 - dik / 2, yTop), Q(u0, w2 - dik / 2, yTop), c, m, [0, 99]);
      g.quad(Q(u0, w2 + dik / 2, y0), Q(u1, w2 + dik / 2, y1), Q(u1, w2 + dik / 2, yTop), Q(u0, w2 + dik / 2, yTop), c, m, [0, 99], c, -99);
      if (Math.abs(y1 - y0) > 1e-4 || y0 > yv + 1e-4) g.quad(Q(u0, w2 - dik / 2, y0), Q(u1, w2 - dik / 2, y1), Q(u1, w2 + dik / 2, y1), Q(u0, w2 + dik / 2, y0), c.clone().multiplyScalar(.9), m, [0, 99], c, -99); }
    g.ref = ref;
  }
  // een muur van A naar B met openingen [{t, br (halve breedte), h (bovenkant), h0 (onderkant, raam), boog}]; methode steen/leem/houtskelet
  function muur(g, A, B, y, Hm, ops, mt, R, o = {}) {
    const [ax, az] = A, [bx, bz] = B, L = Math.hypot(bx - ax, bz - az), a2 = Math.atan2(bz - az, bx - ax), out = [Math.sin(a2), -Math.cos(a2)], f = o.f ?? 1;
    const hoog = y > Math.min(gy(...A), gy(...B)) + .8, col = (o.col || mt.muurC), m = mt.bouw === 'leem' ? M.AARDE : M.DROOG, at = t => [ax + (bx - ax) * t, az + (bz - az) * t];
    if (mt.bouw === 'houtskelet') { const d = ops.find(q => !q.h0), r = ops.find(q => q.h0); const n = Math.max(2, Math.round(L / 1.25)), vk = q => { const k = Math.min(n - 1, Math.floor(q.t * n)); return [(k + .05) / n, (k + .95) / n]; };   // het open vak volgt het raster van de stijlen
      vakwerk(g, ax, az, bx, bz, y, Hm * f, 1, mt.wit, d ? vk(d) : null, r ? vk(r) : null, R, .3, true); return; }
    const gat = ops.map(q => [q.t - q.br / L, q.t + q.br / L, q]).sort((p1, p2) => p1[0] - p2[0]); let t = 0; const stuk = [];
    for (const [t0, t1] of gat) { if (t0 > t + .005) stuk.push([t, t0]); t = Math.max(t, t1); } if (t < .995) stuk.push([t, 1]);
    for (const [t0, t1] of stuk) { const [x0, z0] = at(t0), [x1, z1] = at(t1); muurStuk(g, x0, z0, x1, z1, f, Hm, .55, col, f >= 1, R, m, Math.min(mt.ruw, .65), mt.mortel, y + .15); }   // een gebouw staat op zijn vloer: alle stukken één voet, de muurkroon loopt waterpas   // een gave muur krijgt een dichte kroonlaag: geen lichtspleten onder het dak
    for (const [t0, t1, q] of gat) { const [x, z] = at((t0 + t1) / 2), w = (t1 - t0) * L, top = y + Hm * f;
      // de opening is geen gat in een decor: erachter is het donker binnen (een raam iets terug in de dagkant, een deur dieper, achter het blad)
      { const d = q.h0 ? .06 : .2, ix = x - out[0] * d, iz = z - out[1] * d, y1 = Math.min(top - .05, y + q.h), dk = C('#2a2420');
        if (y1 > y + (q.h0 || 0)) g.box(ix, iz, y + (q.h0 || 0) - .02, y1, w - .04, .08, a2, dk, M.GAT, [0, 99]);
        if (q.boog && top > y + q.h + .3) g.box(ix, iz, y + q.h - .05, Math.min(top - .05, y + q.h + q.br * .72), w * .7, .08, a2, dk, M.GAT, [0, 99]); }
      if (q.h0) g.box(x, z, y - .15, y + q.h0, w + .05, .5, a2, col.clone().multiplyScalar(.94), m, [0, 99]);
      const hb = y + (q.boog ? q.h + q.br : q.h); if (top > hb + .05) g.box(x, z, hb, top, w + .05, .52, a2, col.clone().multiplyScalar(.96), m, [0, 99]);
      if (q.boog && top > y + q.h + .2) boog(g, x, z, a2, y + q.h, q.br, .56, mt.wit > .5 ? KL.kalk : col.clone().multiplyScalar(1.05), R, mt.wit > .5 ? M.KALKWIT : m);
      else if (top > y + q.h) g.box(x, z, y + q.h - .02, y + q.h + .16, w + .45, .58, a2, KL.hout, M.HOUT, [0, 99]); }
    // kalk over de muur (de openingen blijven open)
    if (mt.wit > .35) { const kc = KL.kalk.clone().multiplyScalar(.95), dx = out[0] * .3, dz = out[1] * .3, hTop = y + Hm * f;
      for (const [t0, t1] of stuk) { const [x, z] = at((t0 + t1) / 2); g.box(x + dx, z + dz, y + (mt.wit < .8 ? .35 : -.1), hTop, (t1 - t0) * L + (t0 <= 0 || t1 >= 1 ? .3 : 0), .04, a2, kc, M.KALKWIT, [0, 99]); }
      for (const [t0, t1, q] of gat) { const [x, z] = at((t0 + t1) / 2), hb = q.boog ? q.h + q.br + .2 : q.h + .16; if (hTop > hb) g.box(x + dx, z + dz, y + hb, hTop, (t1 - t0) * L, .04, a2, kc, M.KALKWIT, [0, 99]); } }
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
  // het voorplein als terras: bovenop plaveisel (of aangestampte aarde), opzij een keermuurtje in de steen van het gebouw; ligt de
  // voorkant hoger dan 35 cm boven de grond, dan treden naar beneden (midden van de eerste zijde = de voorkant)
  const plaveisel = (g, pts, y, col, R, o = {}) => { const ring = [...pts, ...pts.map((q, k) => [(q[0] + pts[(k + 1) % pts.length][0]) / 2, (q[1] + pts[(k + 1) % pts.length][1]) / 2])], lo = Math.min(...ring.map(q => gy(...q)));
    const kant = (o.kant || KL.raap.clone().lerp(C('#cdb790'), .45)).clone().multiplyScalar(.86), top = col || (o.aarde ? C('#b39a76') : KL.steen.clone().multiplyScalar(.82));
    g.prism(pts, lo - .4, y + .06, y - lo > .25 ? kant : top, y - lo > .25 ? M.DROOG : (o.aarde ? M.AARDE : M.PLAVEI), [0, 99], { topCol: top, topMat: o.aarde ? M.AARDE : M.PLAVEI });
    const [A, B] = pts, fx = (A[0] + B[0]) / 2, fz = (A[1] + B[1]) / 2, cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cz = pts.reduce((a, q) => a + q[1], 0) / pts.length;
    const ux = fx - cx, uz = fz - cz, ul = Math.hypot(ux, uz) || 1, ox = ux / ul, oz = uz / ul, gF = gy(fx + ox * .6, fz + oz * .6), hF = y + .06 - gF, a2 = Math.atan2(B[1] - A[1], B[0] - A[0]);
    if (hF > .35 && o.treden !== false) { const n = Math.min(10, Math.ceil(hF / .19)), st = hF / (n + 1);
      for (let i = 0; i < n; i++) { const x = fx + ox * (i + .5) * .34, z = fz + oz * (i + .5) * .34; g.box(x, z, gy(x, z) - .3, y + .06 - (i + 1) * st, o.tb || 1.8, .36, a2, kant.clone().multiplyScalar(1.05), M.DROOG, [0, 99]); } } };
  const deurblad = (g, P, u, w2, y, br, an, col) => { const [x, z] = P(u, w2); g.box(x, z, y - .05, y + 1.95, br * 2 - .1, .07, an, col || C('#6b4a30'), M.HOUT, [0, 99]); };
  const bank = (g, P, u, w2, y, an, L, mt) => { const [x, z] = P(u, w2); g.box(x, z, y - .1, y + .42, L, .42, an, mt.wit > .5 ? KL.kalk.clone().multiplyScalar(.95) : mt.muurC.clone().multiplyScalar(.9), M.DROOG, [0, 99]); g.box(x, z, y + .42, y + .48, L + .05, .46, an, KL.steen, M.DROOG, [0, 99]); };
  const luifel = (g, P, u, w2, y, L, D, an, col) => { for (const s of [-1, 1]) balk(g, P3(P, u + s * (L / 2 - .1), w2 - D, y - .1), P3(P, u + s * (L / 2 - .1), w2 - D, y + 2.2), .1, KL.hout);
    const [x, z] = P(u, w2 - D / 2); g.box(x, z, y + 2.2, y + 2.3, L + .2, D + .2, an, col || KL.riet, M.LEEMDAK, [0, 99]); };
  const P3 = (P, u, w2, yy) => { const q = P(u, w2); return [q[0], yy, q[1]]; };
  // secundaire bouwdelen die een gebouw met zijn omgeving verbinden: een erfmuur die uit een hoek vertrekt (met een opening),
  // een hek van palen en latten rond een laad- en loszone
  function erfMuur(g, P, lijn, gatIdx, mt, R, h = 1.3) { const kc = mt.wit > .5 ? KL.kalk : mt.muurC;
    for (let k = 0; k < lijn.length - 1; k++) { const A = P(...lijn[k]), B = P(...lijn[k + 1]);
      if (k === gatIdx) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), t = Math.max(.15, .5 - 1 / L), M1 = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], M2 = [A[0] + (B[0] - A[0]) * (1 - t), A[1] + (B[1] - A[1]) * (1 - t)];
        muurStuk(g, A[0], A[1], M1[0], M1[1], 1, h, .45, kc, true, R, M.DROOG, .3); muurStuk(g, M2[0], M2[1], B[0], B[1], 1, h, .45, kc, true, R, M.DROOG, .3); }
      else muurStuk(g, A[0], A[1], B[0], B[1], 1, h, .45, kc, true, R, M.DROOG, .3); } }
  function hek(g, P, lijn, gatIdx, R, yv = null) { const hc = KL.hout.clone().multiplyScalar(.8), gy = (x, z) => yv ?? H.gy(x, z);
    for (let k = 0; k < lijn.length - 1; k++) { const A = P(...lijn[k]), B = P(...lijn[k + 1]), L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L / 1.6));
      for (let q = 0; q <= n; q++) { const t = q / n; if (k === gatIdx && t > .2 && t < .8) continue; const x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t, y = gy(x, z); balk(g, [x, y - .2, z], [x + (R() - .5) * .04, y + 1.15, z], .1, hc.clone().multiplyScalar(.9 + R() * .2)); }
      for (const hy of [.45, .95]) { const seg = k === gatIdx ? [[0, .2], [.8, 1]] : [[0, 1]]; for (const [t0, t1] of seg) { const a = [A[0] + (B[0] - A[0]) * t0, A[1] + (B[1] - A[1]) * t0], b = [A[0] + (B[0] - A[0]) * t1, A[1] + (B[1] - A[1]) * t1];
        balk(g, [a[0], gy(...a) + hy, a[1]], [b[0], gy(...b) + hy, b[1]], .06, hc); } }
      if (k === gatIdx) { const t = .2, a = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], b = [A[0] + (B[0] - A[0]) * .62, A[1] + (B[1] - A[1]) * .62], ya = gy(...a);   // de poort staat half open
        const a3 = Math.atan2(b[1] - a[1], b[0] - a[0]) - .9, e = [a[0] + Math.cos(a3) * 1.7, a[1] + Math.sin(a3) * 1.7];
        for (const hy of [.3, .7, 1.05]) balk(g, [a[0], ya + hy, a[1]], [e[0], ya + hy, e[1]], .06, hc); balk(g, [a[0], ya + .3, a[1]], [e[0], ya + 1.05, e[1]], .05, hc); } } }

  // ---------- per soort ----------
  function teken(g, p, ctx) {
    if (p.soort === 'treffer' && !p._rh) p = { ...p, hoek: (p.hoek || 0) + Math.PI / 2, _rh: 1 };   // treffer: p.hoek = de richting waarin de voorkant kijkt (naar dal of water), zoals SP.uitzicht().hoek
    const S = p.soort, R = RNG(p.id * 7919 + 77), an = p.hoek || 0, ca = Math.cos(an), sa = Math.sin(an), mx = ctx.mx, mz = ctx.mz;
    const P0 = (u, w2) => [mx + u * ca - w2 * sa, mz + u * sa + w2 * ca], niv = Math.max(0, Math.min(3, p.niveau | 0)), r = k => hh(p.id * 53 + k * 11);
    // de vloer: op de hoogste grond onder de voetafdruk (nooit in de helling gezakt); de lage kant krijgt een sokkel of terras.
    // Is de helling te steil (> 2,2 m), dan gaat de achterkant de grond in, zoals een gebouw dat in de helling is gegraven.
    const RAD = { zoutpan: 0, botenhuis: 0, fontein: 2.6, dorpsoven: 3, dorsvloer: 4.6 + niv * .4, wasplaats: 3.6, wijnpers: 3.2 }[S] ?? 4.2, yc = gy(mx, mz);
    let yv = yc; if (RAD) for (let q = 0; q < 12; q++) for (const f of [.45, 1]) { const a = q / 12 * 6.2832; yv = Math.max(yv, gy(mx + Math.cos(a) * RAD * f, mz + Math.sin(a) * RAD * f)); }
    const y0 = Math.min(yv, yc + 2.2);
    const SPAN = { kapel: 4.8, dorpshuis: 4.4, schooltje: 4.6, herberg: 5, koffiehuis: 4, olijfpers: 5.4, wijnpers: 3.8, werkplaats: 4.4, pakhuis: 5.6, botenhuis: 4.2, wasplaats: 3.2 }[S] || 3.5, mt = methode(p, SPAN);
    const c = { P0, y0, an, mt, R, id: p.id, schade: p.schade || 0, herstel: p.herstel || 0, kS: Math.floor(r(1) * 4), ouder: p.ouder ?? .3 }, deurK = C(p.deurKleur || (p.palet?.length ? p.palet : ['#6b4a30', '#4f5e6e', '#6e5a3a', '#5a6a4a'])[Math.floor(r(2) * (p.palet?.length || 4))]);   // het palet van het dorp (2-3 kleuren uit eigen pigment of van de handelaar)
    const werk = ctx.werk || [];
    if (S === 'kapel') {
      // één schip; niveau 1: klokkenboog op de voorgevel; 2: voorportaal en gewit; 3: langer schip met een apsis
      const L = 4.6 + r(3) * .8, D = 6.2 + niv * .6 + r(4) * 1.2, Hm = 3.4 + r(5) * .4;
      plaveisel(g, [P0(-L / 2 - 2, -D / 2 - 4.5), P0(L / 2 + 2, -D / 2 - 4.5), P0(L / 2 + 2, -D / 2 - .2), P0(-L / 2 - 2, -D / 2 - .2)], y0, null, R, { kant: mt.muurC });
      const h = hal(g, c, { L, D, H: Hm, op: [{ k: 0, t: .5, br: .6, h: 2.1, boog: mt.kent.has('boog') || mt.bouw === 'steen' }, { k: 1, t: .6, br: .22, h: 2.6, h0: 1.7 }, { k: 3, t: .6, br: .22, h: 2.6, h0: 1.7 }], dak: mt.dak === 'plat' ? 'zadel' : mt.dak });
      if (c.schade < .3 || c.herstel >= 1) { deurblad(g, P0, 0, -D / 2 + .15, y0, .6, an, deurK);
        if (niv >= 1) { const yb = (h.yr || h.top) + (h.yr ? -.3 : 0), [bx, bz] = P0(0, -D / 2 - .05), kc = mt.wit > .3 ? KL.kalk : mt.muurC;   // klokkenboog: twee pijlers, een boog, een klokje
          for (const s of [-1, 1]) { const [px, pz] = P0(s * .55, -D / 2 - .05); g.box(px, pz, yb - .2, yb + 1.3, .3, .4, an, kc, M.KALKWIT, [0, 99]); }
          boog(g, bx, bz, an, yb + 1.1, .4, .4, kc, R, M.PLEISTER); g.box(bx, bz, yb + .4, yb + .95, .32, .32, an, C('#8a6a3a'), M.HOUT, [0, 99]); }
        if (niv >= 2) { const pw = 2.4; for (const s of [-1, 1]) { const [px, pz] = P0(s * pw / 2, -D / 2 - 1.8); g.box(px, pz, y0 - .1, y0 + 2.4, .4, .4, an, mt.wit > .3 ? KL.kalk : mt.muurC, M.PLEISTER, [0, 99]); }
          const [vx, vz] = P0(0, -D / 2 - .9); g.box(vx, vz, y0 + 2.4, y0 + 2.62, pw + .6, 2.1, an, mt.dek === 'pannen' ? C('#b0643c') : KL.riet, M.LEEMDAK, [0, 99]); bank(g, P0, -L / 2 + .2, -D / 2 - .9, y0, an + Math.PI / 2, 1.4, mt); }
        if (niv >= 3) { const rA = L / 2 - .45, n = 9, ac = mt.wit > .5 ? KL.kalk : mt.muurC;   // de apsis: een halve ronde achter het schip, met een eigen lager dakje
          for (let q = 0; q < n; q++) { const a = Math.PI * (q + .5) / n, [x, z] = P0(Math.cos(a) * rA, D / 2 + Math.sin(a) * rA); g.box(x, z, y0 - .1, y0 + Hm * .8, rA * Math.PI / n + .1, .55, an + Math.atan2(Math.cos(a), -Math.sin(a)), ac, M.DROOG, [0, 99]); }
          g.prism(Array.from({ length: n + 1 }, (_, q) => P0(Math.cos(Math.PI * q / n) * (rA + .35), D / 2 - .2 + Math.sin(Math.PI * q / n) * (rA + .35))), y0 + Hm * .8, y0 + Hm * .8 + .3, mt.dek === 'pannen' ? C('#b0643c') : PAL.dak, M.LEEMDAK, [0, 99], {}); } }
    } else if (S === 'dorpshuis') {
      // de raadskamer boven een open gaanderij aan het plein, een buitentrap; niveau 2: gewit en een balkon; 3: een tweede traveel
      const n = 3 + (niv >= 3 ? 1 : 0), L = n * 2.3 + .4, D = 4.6, H1 = 3, H2 = 3;
      plaveisel(g, [P0(-L / 2 - 1, -D / 2 - 3), P0(L / 2 + 1, -D / 2 - 3), P0(L / 2 + 1, D / 2 + .3), P0(-L / 2 - 1, D / 2 + .3)], y0, null, R, { kant: mt.muurC });
      const kc = mt.wit > .4 ? KL.kalk : mt.muurC;
      for (let q = 0; q <= n; q++) { const u = -L / 2 + .2 + q * (L - .4) / n; for (const w2 of [-D / 2 + .2, D / 2 - .2]) { const [x, z] = P0(u, w2); g.box(x, z, y0 - .1, y0 + H1, .55, .55, an, kc, mt.bouw === 'steen' ? M.DROOG : M.PLEISTER, [0, 99]); } }
      for (let q = 0; q < n; q++) { const u = -L / 2 + .2 + (q + .5) * (L - .4) / n, [x, z] = P0(u, -D / 2 + .2); const hb = (L - .4) / n / 2, mk = mt.wit > .4 ? M.KALKWIT : M.DROOG; void x; void z; boogWand(g, P0, u, -D / 2 + .2, y0 + H1 - 1.05, hb - .3, hb, y0 + H1, .55, kc, mk); const [x2, z2] = P0(u, D / 2 - .2); if (q % 2) boogWand(g, P0, u, D / 2 - .2, y0 + H1 - 1.05, hb - .3, hb, y0 + H1, .55, kc, mk); else g.box(x2, z2, y0 - .1, y0 + H1, (L - .4) / n, .5, an, kc, M.DROOG, [0, 99]); }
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
      plaveisel(g, [P0(-L / 2 - .25, -D / 2 - 5.25), P0(L / 2 + .25, -D / 2 - 5.25), P0(L / 2 + .25, -D / 2), P0(-L / 2 - .25, -D / 2)], y0, null, R, { kant: mt.muurC, aarde: true, tb: 1.3 });
      const hw = [[-L / 2, -D / 2], [-L / 2, -D / 2 - 5], [L / 2, -D / 2 - 5], [L / 2, -D / 2]];
      for (let k = 0; k < 3; k++) { const A = P0(...hw[k]), B = P0(...hw[k + 1]); if (k === 1) { const M1 = P0(-.7, -D / 2 - 5), M2 = P0(.7, -D / 2 - 5); muurStuk(g, A[0], A[1], M1[0], M1[1], 1, 1.3, .45, mt.wit > .5 ? KL.kalk : mt.muurC, true, R, M.DROOG, .3, false, y0 + .06); muurStuk(g, M2[0], M2[1], B[0], B[1], 1, 1.3, .45, mt.wit > .5 ? KL.kalk : mt.muurC, true, R, M.DROOG, .3, false, y0 + .06); } else muurStuk(g, A[0], A[1], B[0], B[1], 1, 1.3, .45, mt.wit > .5 ? KL.kalk : mt.muurC, true, R, M.DROOG, .3, false, y0 + .06); }
      const [tx, tz] = P0(L / 2 - 1.1, -D / 2 - 4), ty = y0 + .06; balk(g, [tx, ty - .1, tz], [tx + .2, ty + 2.6, tz], .2, KL.hout.clone().multiplyScalar(.75)); kruin(g, tx + .2, tz, ty + 2.7, 1.5, C('#6a7a4e'), R, 9);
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
      const pd = herb ? 3 : 4.2, hP = 2.4;
      plaveisel(g, [P0(-L / 2 - .4, -D / 2 - pd - .6), P0(L / 2 + .4, -D / 2 - pd - .6), P0(L / 2 + .4, -D / 2), P0(-L / 2 - .4, -D / 2)], y0, null, R, { kant: mt.muurC });
      if (herb) erfMuur(g, P0, [[L / 2 + .05, D / 2], [L / 2 + .05, D / 2 + 3.5], [L / 2 + 4.05, D / 2 + 3.5], [L / 2 + 4.05, D / 2 + .7]], 1, mt, R);   // de stalkoer: erfmuur met een poort
      else erfMuur(g, P0, [[-L / 2, D / 2 - .3], [-L / 2 - 3, D / 2 - .3], [-L / 2 - 3, -D / 2 - pd - .2]], 1, mt, R, .9); for (const [u, w2] of [[-L / 2 + .3, -D / 2 - pd], [L / 2 - .3, -D / 2 - pd]]) balk(g, P3(P0, u, w2, y0 - .1), P3(P0, u, w2, y0 + hP), .12, KL.hout);
      balk(g, P3(P0, -L / 2 + .1, -D / 2 - pd, y0 + hP), P3(P0, L / 2 - .1, -D / 2 - pd, y0 + hP), .1, KL.hout); for (let q = 0; q < 8; q++) { const u = -L / 2 + .4 + q * (L - .8) / 7; balk(g, P3(P0, u, -D / 2 - .2, y0 + hP + .08), P3(P0, u, -D / 2 - pd - .1, y0 + hP + .08), .05, KL.riet.clone().multiplyScalar(.8)); }
      const blad = C('#5f7d38'); for (let k = 0; k < 16; k++) { if (R() < .3) continue; const [x, z] = P0((R() - .5) * (L - .6), -D / 2 - R() * pd), s2 = .35 + R() * .3; g.prism(Array.from({ length: 5 }, (_, q) => [x + Math.cos(q * 1.257 + k) * s2, z + Math.sin(q * 1.257 + k) * s2]), y0 + hP + .05, y0 + hP + .25 + R() * .2, blad.clone().multiplyScalar(.8 + R() * .35), M.LOOF, [0, 99], {}); }
      for (let q = 0; q < (herb ? 2 : 3); q++) { const [x, z] = P0(-L / 2 + 1.2 + q * 1.8, -D / 2 - pd / 2 - .3); g.prism(Array.from({ length: 8 }, (_, j) => [x + Math.cos(j * .785) * .4, z + Math.sin(j * .785) * .4]), y0 + .7, y0 + .76, KL.hout, M.HOUT, [0, 99], {}); g.box(x, z, y0, y0 + .7, .1, .1, 0, KL.hout, M.HOUT, [0, 99]);
        for (const s of [-1, 1]) { const [sx, sz] = P0(-L / 2 + 1.2 + q * 1.8 + s * .65, -D / 2 - pd / 2 - .3); g.box(sx, sz, y0, y0 + .45, .35, .35, an, KL.hout.clone().multiplyScalar(.8), M.HOUT, [0, 99]); } }
      bank(g, P0, L / 2 - 1.2, -D / 2 - .45, y0, an, 1.6, mt);
    } else if (S === 'fontein') {
      // een muur met een boognis, een spuwer en een trog; niveau 1: tweede trog voor de dieren; 2: gewit met een kalklijst; 3: een overdekt bankje
      const kc = mt.wit > .4 || niv >= 2 ? KL.kalk : mt.muurC; plaveisel(g, [P0(-3.4, -4), P0(3.4, -4), P0(3.4, .5), P0(-3.4, .5)], y0, null, R, { kant: mt.muurC });
      g.box(...P0(0, 0), y0 - .1, y0 + 2.4, 3, .7, an, kc, M.KALKWIT, [0, 99]); boog(g, ...P0(0, -.36), an, y0 + 1.3, .55, .1, kc.clone().multiplyScalar(1.03), R, M.PLEISTER);
      g.box(...P0(0, -.33), y0 + .7, y0 + 1.3, 1.05, .06, an, C('#4a4640'), M.GAT, [0, 99]); balk(g, P3(P0, 0, -.35, y0 + 1.2), P3(P0, 0, -.75, y0 + 1.12), .07, C('#8a8a82'));
      { // het watervlak past zich aan: op een helling een lang bekken langs de muur (volgt de hoogtelijn), op vlak terrein een vierkant
        // bekken voor de spuwer; de rand in de steen van het dorp, het water donker en stil
        const val = Math.abs(gy(...P0(0, -4.5)) - gy(...P0(0, 0))), lang = p.bekken ? p.bekken === 'lang' : val > .6 || r(7) < .35;
        const [bl, bd, bw] = lang ? [Math.min(6, 4.6 + niv * .4), 1.3, -1.0] : [2.8, 2.6, -1.7], rc = (mt.wit > .6 ? KL.kalk.clone().multiplyScalar(.9) : mt.muurC.clone().multiplyScalar(.95));
        g.box(...P0(0, bw), y0 - .1, y0 + .62, bl, bd, an, rc, M.DROOG, [0, 99]); g.box(...P0(0, bw), y0 + .62, y0 + .7, bl + .1, bd + .1, an, rc.clone().multiplyScalar(1.06), M.DROOG, [0, 99]);
        g.box(...P0(0, bw), y0 + .66, y0 + .72, bl - .32, bd - .32, an, WATER.clone().multiplyScalar(.85), M.PLEISTER, [0, 99]); }
      if (niv >= 1) { g.box(...P0(3.6, -1.4), y0 - .1, y0 + .45, 1.4, 1.2, an + .3, mt.muurC.clone().multiplyScalar(.9), M.DROOG, [0, 99]); g.box(...P0(3.6, -1.4), y0 + .36, y0 + .4, 1.1, .9, an + .3, WATER, M.PLEISTER, [0, 99]); }
      if (niv >= 3) { bank(g, P0, -2.2, -1.2, y0, an + Math.PI / 2, 1.6, mt); const [tx, tz] = P0(-2.4, .8); balk(g, [tx, y0, tz], [tx, y0 + 2.4, tz], .25, KL.hout.clone().multiplyScalar(.75)); kruin(g, tx, tz, y0 + 2.2, 2.4, C('#6f7a52'), R, 9); }
      for (let q = 0; q < 2; q++) { const [x, z] = P0(-2.9 + q * .5, -3.4); kruikJe(g, x, z, y0 + .06, 1.1, R); }
    } else if (S === 'wasplaats') {
      // een lange stenen bak met schuine wasstenen, water van de bron; niveau 1+: een zadeldak op pijlers (open), 3: een tweede bak
      const L = 6 + niv * 1.2, D = 2.6; plaveisel(g, [P0(-L / 2 - 1, -D / 2 - 1.4), P0(L / 2 + 1, -D / 2 - 1.4), P0(L / 2 + 1, D / 2 + 1.4), P0(-L / 2 - 1, D / 2 + 1.4)], y0, null, R, { kant: mt.muurC });
      for (const bk of niv >= 3 ? [-.75, .75] : [0]) { const [bx, bz] = P0(0, bk); g.box(bx, bz, y0 - .1, y0 + .75, L, niv >= 3 ? 1.2 : 1.6, an, mt.muurC.clone().multiplyScalar(.95), M.DROOG, [0, 99]); g.box(bx, bz, y0 + .58, y0 + .66, L - .3, niv >= 3 ? .9 : 1.3, an, WATER, M.PLEISTER, [0, 99]);
        for (let q = 0; q < Math.round(L / 1.1); q++) for (const s of [-1, 1]) { const [sx, sz] = P0(-L / 2 + .6 + q * 1.1, bk + s * (niv >= 3 ? .55 : .75)); g.box(sx, sz, y0 + .7, y0 + .82, .9, .3, an, KL.steen.clone().multiplyScalar(1.05), M.DROOG, [0, 99]); } }
      if (niv >= 1) { const hp = 2.6; for (let q = 0; q <= Math.round(L / 2.4); q++) for (const s of [-1, 1]) { const [px, pz] = P0(-L / 2 + q * L / Math.round(L / 2.4), s * (D / 2 + .3)); g.box(px, pz, y0 - .1, y0 + hp, .4, .4, an, mt.wit > .4 ? KL.kalk : mt.muurC, M.DROOG, [0, 99]); }
        rietDak(g, P0, y0, L + .4, D + .6, hp, 1, 1, R, mt.muurC, false, .3, mt.dek || 'riet', null); }
      for (let q = 0; q < 3; q++) { const [x, z] = P0(-L / 2 + 1 + q * 1.6, D / 2 + .9); g.box(x, z, y0, y0 + .35, .5, .4, R() * 3, C(['#e8e2d2', '#3d5a7a', '#a8503a'][q]), M.HOUT, [0, 99]); }
    } else if (S === 'dorpsoven') {
      // een gemeenschapsoven: gewelfde oven op een voet, een afdak voor wie bakt, de houtstapel en een schouw; niveau 2: tweede oven
      const n = niv >= 2 ? 2 : 1; for (let q = 0; q < n; q++) { const [ox, oz] = P0((q - (n - 1) / 2) * 2.6, .6), oy = y0;
        // de sokkel: gemetseld tot op werkhoogte (± 1 m), onderaan een nis voor het hout, bovenop een stenen plaat; daarop de koepel
        { const hk = [P0((q - (n - 1) / 2) * 2.6 - 1.3, -.55), P0((q - (n - 1) / 2) * 2.6 + 1.3, -.55), P0((q - (n - 1) / 2) * 2.6 + 1.3, 1.75), P0((q - (n - 1) / 2) * 2.6 - 1.3, 1.75)], lo = Math.min(...hk.map(h => gy(...h)));
          g.prism(hk, lo - .3, oy + .9, mt.muurC.clone().multiplyScalar(.88), M.DROOG, [0, 99], { topCol: KL.steen.clone().multiplyScalar(.9) });
          g.box(...P0((q - (n - 1) / 2) * 2.6, -.53), oy + .05, oy + .6, 1.3, .1, an, C('#2a2420'), M.GAT, [0, 99]);
          for (let j = 0; j < 4; j++) { const [hx, hz] = P0((q - (n - 1) / 2) * 2.6 - .45 + j * .3, -.5); balk(g, [hx, oy + .1 + (j % 2) * .16, hz], [hx + Math.sin(an) * .05, oy + .1 + (j % 2) * .16, hz], .14, KL.takken); } }
        bol(g, ox, oz, oy + .9, 1.15, 1.15, (mt.wit > .5 ? KL.kalk.clone().multiplyScalar(.92) : C('#a8825e')), mt.wit > .5 ? M.KALKWIT : M.PLEISTER, R, { kegel: false, nA: 16, nH: 7 });
        g.box(...P0((q - (n - 1) / 2) * 2.6, -.5), oy + .92, oy + 1.4, .55, .5, an, C('#241c16'), M.GAT, [0, 99]); g.box(...P0((q - (n - 1) / 2) * 2.6, -.72), oy + 1.38, oy + 1.52, .8, .3, an, KL.steen, M.DROOG, [0, 99]); schoorsteen(g, ...P0((q - (n - 1) / 2) * 2.6, 1.3), oy + 1.85, mt.muurC.clone().multiplyScalar(.8), R, .8); }
      const hP = 2.4, L = n * 2.6 + 1.2; plaveisel(g, [P0(-L / 2 - .5, -3), P0(L / 2 + 1.8, -3), P0(L / 2 + 1.8, 1.9), P0(-L / 2 - .5, 1.9)], y0, null, R, { kant: mt.muurC });
      if (niv >= 1) for (const s of [-1, 1]) balk(g, P3(P0, s * L / 2, -2.4, y0 - .1), P3(P0, s * L / 2, -2.4, y0 + hP), .14, KL.hout);
      if (niv >= 1) { const A = P3(P0, -L / 2 - .2, -.3, y0 + hP + .4), B = P3(P0, L / 2 + .2, -.3, y0 + hP + .4), Cc = P3(P0, L / 2 + .2, -2.7, y0 + hP), Dd = P3(P0, -L / 2 - .2, -2.7, y0 + hP); g.ref = [mx, y0 - 3, mz]; g.quad(A, B, Cc, Dd, mt.dek === 'pannen' ? C('#b0643c') : KL.riet, M.LEEMDAK, [0, 99], KL.riet, y0); g.quad([A[0], A[1] + .1, A[2]], [B[0], B[1] + .1, B[2]], [Cc[0], Cc[1] + .1, Cc[2]], [Dd[0], Dd[1] + .1, Dd[2]], KL.riet, M.LEEMDAK, [0, 99], KL.riet, y0); g.ref = null; }
      for (let q = 0; q < 6; q++) { const [x, z] = P0(L / 2 + .8, -.6 + q * .15); balk(g, [x - .1, y0 + .1 + (q % 3) * .17, z], [x + 1.2, y0 + .1 + (q % 3) * .17, z], .16, KL.takken.clone().multiplyScalar(.85 + R() * .3)); }
      g.box(...P0(-L / 2 + .8, -1.6), y0, y0 + .8, 1.4, .6, an, KL.hout, M.HOUT, [0, 99]);   // de tafel om te kneden
    } else if (S === 'dorsvloer') {
      // een ronde vloer op een winderige plek; niveau 0 aangestampte aarde met een steenrand, 1+ geplaveid met platte stenen, 2+ een muurtje en een paal
      const rr = 4.2 + niv * .4, n = 28; g.prism(Array.from({ length: n }, (_, q) => [mx + Math.cos(q / n * 6.283) * rr, mz + Math.sin(q / n * 6.283) * rr]), yc - .5, y0 + .08, niv >= 1 ? KL.steen.clone().lerp(C('#d8ccb4'), .25) : C('#b89a72'), niv >= 1 ? M.PLAVEI : M.AARDE, [0, 99], {});
      // de rand is een keermuur: hij gaat tot in de grond waar de helling wegvalt, zodat de vloer als een rond terras op de helling ligt
      for (let q = 0; q < n; q++) { const a = q / n * 6.283, ex = mx + Math.cos(a) * (rr + .15), ez = mz + Math.sin(a) * (rr + .15); g.box(ex, ez, Math.min(y0 - .2, gy(ex, ez) - .3), y0 + (niv >= 2 ? .55 : .2), rr * 6.283 / n + .05, .35, a + Math.PI / 2, mt.muurC.clone().multiplyScalar(.88 + R() * .12), M.DROOG, [0, 99]); }
      if (niv >= 2) balk(g, [mx, y0, mz], [mx, y0 + 1.6, mz], .15, KL.hout);
      for (let q = 0; q < 5; q++) { const a = R() * 6.28, d = R() * rr * .7; g.box(mx + Math.cos(a) * d, mz + Math.sin(a) * d, y0 + .08, y0 + .12, .9, .6, R() * 3, C('#d6b25a'), M.HOOI, [0, 99]); }
    } else if (S === 'olijfpers' || S === 'wijnpers') {
      // olijfpers: een hoge hal rond de molensteen en de pers, een brede poort voor de ezels, de persboom steekt door de muur; kruiken
      // wijnpers: half in de helling, een treedbak met een goot naar de kelder
      const olijf = S === 'olijfpers', L = olijf ? 7.4 + niv * .8 : 5, D = olijf ? 5.6 : 4.2, Hm = olijf ? 3.6 : 2.6;
      const h = hal(g, c, { L, D, H: Hm, op: [{ k: 0, t: .35, br: olijf ? 1 : .55, h: 2.4, boog: olijf && mt.bouw === 'steen' }, { k: 1, t: .5, br: .25, h: 2.7, h0: 1.9 }], sokkel: !olijf });
      if (olijf) { plaveisel(g, [P0(-L / 2 - 1.2, -D / 2 - 4.2), P0(L / 2 + .3, -D / 2 - 4.2), P0(L / 2 + .3, -D / 2), P0(-L / 2 - 1.2, -D / 2)], y0, null, R, { kant: mt.muurC, aarde: true, tb: 2.4 });
        erfMuur(g, P0, [[-L / 2, -D / 2 - 4.2], [-L / 2 - 1.2, -D / 2 - 4.2], [-L / 2 - 1.2, D / 2 + 2], [L / 2, D / 2 + 2], [L / 2, D / 2]], 2, mt, R, 1.2);
        const [bx, bz] = P0(L / 2 - .5, .3); balk(g, [bx, y0 + 2.4, bz], [bx + Math.cos(an) * 2.2, y0 + 2.2, bz + Math.sin(an) * 2.2], .35, KL.hout.clone().multiplyScalar(.7));
        const [sx, sz] = P0(L / 2 + 1.9, .3); g.box(sx, sz, y0 - .1, y0 + 1.2, .7, .7, an, KL.steen, M.DROOG, [0, 99]);
        for (let q = 0; q < 9; q++) { const [x, z] = P0(-L / 2 - .7, -D / 2 + .5 + q * .5); kruikJe(g, x, z, y0, 1.6 + R() * .3, R); }
        const [mx2, mz2] = P0(-1.2, -D / 2 - 2.4); g.prism(Array.from({ length: 14 }, (_, q) => [mx2 + Math.cos(q * .449) * 1.1, mz2 + Math.sin(q * .449) * 1.1]), y0 - .1, y0 + .7, KL.steen.clone().multiplyScalar(.95), M.DROOG, [0, 99], {});   // een tweede molensteen buiten
        g.box(mx2, mz2, y0 + .7, y0 + 1.5, .35, 1.4, an, C('#a49c8e'), M.DROOG, [0, 99]); balk(g, [mx2, y0 + 1.1, mz2], [mx2 + Math.cos(an + 1.2) * 2.6, y0 + 1.0, mz2 + Math.sin(an + 1.2) * 2.6], .12, KL.hout); }
      else { // buiten de grote treedkuip: een open houten kuip (duigen, twee hoepels) op een stenen plaat, groot genoeg voor drie of
        // vier treders; een tuit loost de most in een kleine gemetselde opvangbak tegen de gevel, vandaar gaat hij de kelder in
        plaveisel(g, [P0(-L / 2 - .3, -D / 2 - 4.6), P0(L / 2 + .3, -D / 2 - 4.6), P0(L / 2 + .3, -D / 2), P0(-L / 2 - .3, -D / 2)], y0, null, R, { kant: mt.muurC });
        const [kx, kz] = P0(-.4, -D / 2 - 2.4), kr = 1.45, nd = 26, kh = .95, hc = C('#7a5a3e');
        for (let q = 0; q < nd; q++) { const a = q / nd * 6.2832, x = kx + Math.cos(a) * kr, z = kz + Math.sin(a) * kr; g.box(x, z, y0 + .06, y0 + kh + (q % 3 === 0 ? .03 : 0), kr * 6.2832 / nd + .02, .09, a + Math.PI / 2, hc.clone().multiplyScalar(.85 + R() * .25), M.HOUT, [0, 99]); }
        for (const hy of [.28, .78]) for (let q = 0; q < nd; q++) { const a = (q + .5) / nd * 6.2832; g.box(kx + Math.cos(a) * (kr + .06), kz + Math.sin(a) * (kr + .06), y0 + hy, y0 + hy + .07, kr * 6.2832 / nd + .03, .03, a + Math.PI / 2, C('#4a4440'), M.HOUT, [0, 99]); }
        g.prism(Array.from({ length: 16 }, (_, q) => [kx + Math.cos(q / 16 * 6.2832) * (kr - .05), kz + Math.sin(q / 16 * 6.2832) * (kr - .05)]), y0 + .06, y0 + .62, C('#4a2030'), M.PLEISTER, [0, 99], {});   // de most, paars
        const [ox, oz] = P0(1.6, -D / 2 - .7); g.box(ox, oz, y0 - .1, y0 + .55, 1.3, 1, an, mt.muurC.clone().multiplyScalar(.92), M.DROOG, [0, 99]); g.box(ox, oz, y0 + .5, y0 + .56, 1, .7, an, C('#5a2a3a'), M.PLEISTER, [0, 99]);
        { const a = Math.atan2(oz - kz, ox - kx), s0 = [kx + Math.cos(a) * kr, y0 + .25, kz + Math.sin(a) * kr]; balk(g, s0, [ox - Math.cos(a) * .3, y0 + .5, oz - Math.sin(a) * .3], .1, hc); }
        { const [lx, lz] = P0(-.4 - kr - .25, -D / 2 - 2.4); for (let q = 0; q < 3; q++) g.box(lx - Math.cos(an) * q * .22, lz - Math.sin(an) * q * .22, y0, y0 + .7 - q * .22, .3, .7, an + Math.PI / 2, KL.steen.clone().multiplyScalar(.9), M.DROOG, [0, 99]); }   // treetjes om in de kuip te stappen
        werk.push([kx, kz, an, 'treden']);
        for (let q = 0; q < 3; q++) { const [x, z] = P0(-D / 2 - .4 + q * .8, D / 2 + .7); g.prism(Array.from({ length: 10 }, (_, j) => [x + Math.cos(j * .628) * .35, z + Math.sin(j * .628) * .35]), y0, y0 + .85, KL.hout.clone().multiplyScalar(.75), M.HOUT, [0, 99], {}); } }
      void h;
    } else if (S === 'werkplaats') {
      // een werkruimte met een buitenwerkplek onder een luifel; het ambacht bepaalt de rest: smidse (open front, esse en schouw), pottenbakker
      // (een bijenkorfoven apart, droogrek met potten), wever (grote ramen, een weefgetouw onder de luifel), timmerman (hout en balken)
      const am = p.ambacht || ['smid', 'pottenbakker', 'wever', 'timmerman'][Math.floor(r(9) * 4)], L = 5.2 + niv * .8, D = 4, Hm = am === 'wever' ? 3.1 : 2.9;
      const ops = am === 'smid' ? [] : am === 'wever' ? [{ k: 0, t: .2, br: .5, h: 2.1 }, { k: 0, t: .55, br: .55, h: 2.4, h0: .9 }, { k: 0, t: .85, br: .4, h: 2.4, h0: .9 }] : [{ k: 0, t: .3, br: .9, h: 2.2 }, { k: 0, t: .75, br: .35, h: 2.2, h0: 1 }];
      hal(g, c, { L, D, H: Hm, op: ops, open: am === 'smid' ? [0] : [] });
      plaveisel(g, [P0(-L / 2 - .3, -D / 2 - 3), P0(L / 2 + .3, -D / 2 - 3), P0(L / 2 + .3, -D / 2), P0(-L / 2 - .3, -D / 2)], y0, null, R, { kant: mt.muurC, aarde: true });
      erfMuur(g, P0, [[L / 2, D / 2 - .2], [L / 2 + 4, D / 2 - .2], [L / 2 + 4, -D / 2 - 3], [L / 2 + .3, -D / 2 - 3]], 1, mt, R, 1.1);   // het werkerf naast de werkplaats
      if (am === 'smid') { for (const s of [-1, 1]) balk(g, P3(P0, s * (L / 2 - .15), -D / 2, y0 - .1), P3(P0, s * (L / 2 - .15), -D / 2, y0 + Hm), .2, KL.hout); const [ex, ez] = P0(-L / 4, D / 2 - .7); g.box(ex, ez, y0 - .1, y0 + .95, 1.3, 1, an, KL.raap.clone().multiplyScalar(.7), M.DROOG, [0, 99]); schoorsteen(g, ...P0(-L / 4, D / 2 - .5), y0 + Hm + .4, mt.muurC.clone().multiplyScalar(.65), R, 1.3); g.box(...P0(.4, 0), y0, y0 + .75, .3, .55, an, C('#3a3634'), M.HOUT, [0, 99]); }
      else luifel(g, P0, 0, -D / 2, y0, L - .4, 2, an, am === 'wever' ? C('#c8b896') : KL.riet);
      if (am === 'pottenbakker') { const [ox, oz] = P0(L / 2 + 2.4, 1), oy = gy(ox, oz); bol(g, ox, oz, oy, 1.25, 2.0, C('#9a7a5a'), M.PLEISTER, R, { kegel: false, nA: 16, nH: 8 }); g.box(...P0(L / 2 + 2.4, -.2), oy, oy + .8, .6, .2, an, C('#2a2420'), M.GAT, [0, 99]);
        for (let q = 0; q < 2; q++) { const [rx, rz] = P0(-1 + q * 2.4, -D / 2 - 1.2); g.box(rx, rz, y0 + .8, y0 + .86, 2, .5, an, KL.hout, M.HOUT, [0, 99]); for (let j = 0; j < 4; j++) { const [kx, kz] = P0(-1.7 + q * 2.4 + j * .45, -D / 2 - 1.2); kruikJe(g, kx, kz, y0 + .86, .9, R); } } }
      if (am === 'wever') { const [wx, wz] = P0(1, -D / 2 - 1); for (const s of [-1, 1]) balk(g, [wx + Math.cos(an) * s * .7, y0, wz + Math.sin(an) * s * .7], [wx + Math.cos(an) * s * .7, y0 + 1.6, wz + Math.sin(an) * s * .7], .08, KL.hout); g.box(wx, wz, y0 + .5, y0 + 1.5, 1.3, .03, an, C(['#3d5a7a', '#a8503a', '#d8b860'][Math.floor(r(11) * 3)]), M.HOUT, [0, 99]); }
      if (am === 'timmerman') for (let q = 0; q < 6; q++) { const [x, z] = P0(L / 2 + 1, -1.2 + q * .35); balk(g, [x - 1.6, y0 + .15 + (q % 2) * .25, z], [x + 1.6, y0 + .15 + (q % 2) * .25, z], .22, KL.hout.clone().multiplyScalar(.8 + R() * .3)); }
      werk.push([...P0(0, -D / 2 - 1), an + Math.PI / 2, am === 'smid' ? 'hakken' : 'metselen']);
    } else if (S === 'pakhuis') {
      // aan de kade: een poort naar het water, een hijsbalk, kisten en balen; niveau 2+: een verdieping; meerdere pakhuizen mogen naast elkaar
      // langgerekt (één lang volume langs de kade) of een cluster (een hoofdvolume met één of twee lagere aanbouwen, wat verspringend)
      const cluster = p.vorm ? p.vorm === 'cluster' : r(6) < .5, L = cluster ? 7 + r(3) * 1.5 : 11 + r(3) * 3 + niv * .8, D = cluster ? 5.6 : 5, lagen = niv >= 2 ? 2 : 1;
      if (cluster) { hal(g, c, { L: 4.6, D: 4.4, H: 2.7, u: L / 2 + 2.25, w: .6, op: [{ k: 0, t: .5, br: .8, h: 2.2 }] });
        if (niv >= 1 || r(8) < .5) hal(g, c, { L: 5, D: 3.8, H: 2.5, u: -L / 2 - 2.45, w: 1, op: [{ k: 0, t: .5, br: .7, h: 2.1 }], dak: mt.dak === 'gewelf' ? 'plat' : undefined }); }
      // de laad- en loszone voor de poort: aangestampt erf met een hek errond (de kant naar de weg blijft open voor de karren)
      { const zw = L + (cluster ? 4 : 1), zd = 6; plaveisel(g, [P0(-zw / 2, -D / 2 - zd), P0(zw / 2, -D / 2 - zd), P0(zw / 2, -D / 2), P0(-zw / 2, -D / 2)], y0, null, R, { kant: mt.muurC, aarde: true, tb: 3 });
        hek(g, P0, [[-zw / 2 + .2, -D / 2 - .1], [-zw / 2 + .2, -D / 2 - zd + .2], [zw / 2 - .2, -D / 2 - zd + .2], [zw / 2 - .2, -D / 2 - .1]], 1, R, y0 + .06); }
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
    } else if (S === 'treffer') {
      // UITZONDERLIJK GOED (bouwmatrix.js TREFFERS): een karaktervol gebouw waar plek, bouwwijze en functie samenvallen. p.treffer = id.
      trefferTeken(g, p, c, { mx, mz, yc, werk, deurK });
    } else if (S === 'zoutpan') {
      // groot: een raster van ondiepe bakken met lage aarden dijkjes, hoe verder van de zee hoe witter (verdamping), zouthopen en een schuur
      const nU = 5 + niv, nW = 4 + Math.min(2, niv), B = 3.2, L = nU * B, D = nW * B;
      for (let a = 0; a < nU; a++) for (let b = 0; b < nW; b++) { const u = -L / 2 + (a + .5) * B, w2 = -D / 2 + (b + .5) * B, [x, z] = P0(u, w2), yy = gy(x, z), t = b / (nW - 1);
        g.box(x, z, yy - .3, yy + .02, B - .35, B - .35, an, t > .6 ? ZOUT.clone().lerp(C('#e8dfd0'), R() * .3) : WATER.clone().lerp(ZOUT, t * .8 + R() * .1), M.PLEISTER, [0, 99]);
        for (const [du, dw, rr] of [[B / 2, 0, 0], [0, B / 2, 1]]) { const [ex, ez] = P0(u + du, w2 + dw); g.box(ex, ez, gy(ex, ez) - .2, gy(ex, ez) + .14, rr ? B + .1 : .3, rr ? .3 : B + .1, an, C('#a8906c'), M.AARDE, [0, 99]); } }
      for (let q = 0; q < 3 + niv; q++) { const [hx, hz] = P0(-L / 2 + 1 + q * 2.2, D / 2 + 1.4), hy = gy(hx, hz); bol(g, hx, hz, hy, .9 + R() * .35, .85 + R() * .3, ZOUT.clone().multiplyScalar(.97), M.PLEISTER, R, { lang: 1 + R() * .6, an: an + (R() - .5) * .4 }); }
      hal(g, { ...c, y0: gy(...P0(L / 2 + 3, D / 2)) }, { L: 4.2, D: 3.6, H: 2.4, u: L / 2 + 3, w: D / 2 - 1, op: [{ k: 0, t: .5, br: .8, h: 2 }] });
      for (let q = 0; q < 2; q++) werk.push([...P0(-L / 4 + q * L / 2, D / 2 - B / 2), an, 'graven']);
    }
    return werk;
  }
  // ---------- treffers ----------
  const ringXZ = (P, r, n, a0 = 0) => Array.from({ length: n }, (_, q) => P(Math.cos(a0 + q / n * 6.2832) * r, Math.sin(a0 + q / n * 6.2832) * r));
  // stenen in een ring (droge steen): laag per laag, met een open sector (deur) waar a binnen [a0, a1] valt
  function steenRing(g, P, an, r, y, h, n, col, R, gat = null, m = M.DROOG, dik = .5) {
    for (let q = 0; q < n; q++) { const a = (q + .5) / n * 6.2832; if (gat && Math.abs(((a - gat[0]) % 6.2832 + 9.4248) % 6.2832 - 3.1416) < gat[1]) continue;
      const a0 = q / n * 6.2832, a1 = (q + 1) / n * 6.2832, A = P(Math.cos(a0) * r, Math.sin(a0) * r), B = P(Math.cos(a1) * r, Math.sin(a1) * r), L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      g.box((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, y, y + h, L + dik * .45, dik, Math.atan2(B[1] - A[1], B[0] - A[0]), col.clone().multiplyScalar(.88 + R() * .2), m, [0, 99]); }
  }
  const bordes = (g, P0, u, w, y, R, kant) => plaveisel(g, [P0(u - .9, w - 1.3), P0(u + .9, w - 1.3), P0(u + .9, w), P0(u - .9, w)], y, null, R, { kant, tb: 1.6 });
  function trefferTeken(g, p, c, x) {
    let { P0, y0, an, mt, R } = c;
    const laag = (D) => Math.min(...[-1, 0, 1].map(f => gy(...P0(f * 1.5, -D / 2 - .6)))) + .08;   // de grond voor de voorgevel: poort en deur op straatpeil, de rest in de helling
    const T = p.treffer, steen = mt.muurC, wit = KL.kalk, VOOR = -Math.PI / 2;   // de voorkant ligt op w2 < 0 (hoek -90° in het lokale vlak)
    if (T === 'kraaghut') {   // mitato: muur tot 1,3 m, daarna kragen de lagen naar binnen tot een koepel; een lage ronde kraal ernaast
      const r0 = 2.3, lh = .22, nW = 6, nK = 10; const P = (u, w2) => P0(u, w2);
      for (let l = 0; l < nW + nK; l++) { const t = l < nW ? 0 : (l - nW + 1) / nK, r = l < nW ? r0 : r0 * Math.cos(t * Math.PI / 2) * .92 + .25, n = Math.max(5, Math.round(r * 6.5)), y = y0 + l * lh;
        steenRing(g, P, an, r, y, lh + .02, n, steen, R, l < 8 ? [VOOR, .32] : null, M.DROOG, l < nW ? .6 : .55 + t * .2); }
      g.box(...P0(0, -r0), y0 + 8 * lh, y0 + 8 * lh + .2, 1.3, .62, an, steen.clone().multiplyScalar(.8), M.DROOG, [0, 99]);   // de latei
      g.box(...P0(0, -r0 + .3), y0 - .02, y0 + 8 * lh, 1, .1, an, C('#2a2420'), M.GAT, [0, 99]);
      const [kx, kz] = P0(0, 0); g.box(kx, kz, y0 + (nW + nK) * lh - .05, y0 + (nW + nK) * lh + .14, .6, .6, an + .4, steen, M.DROOG, [0, 99]);   // de sluitsteen
      const Pk = (u, w2) => P0(u + 5.2, w2 + .6); for (let l = 0; l < 4; l++) steenRing(g, Pk, an, 2.6, gy(...Pk(0, 0)) - .2 + l * .28, .3, 18, steen, R, [Math.PI, .35], M.DROOG, .45);
      const [ax, az] = P0(-2.4, -2.2); for (let q = 0; q < 3; q++) kruikJe(g, ax + q * .5, az, gy(ax, az), 1, R);
    } else if (T === 'veldkegel') {   // ronde veldschuur met een kegeldak van schuin gelegde platte kalkstenen en een topsteen
      const r0 = 2, Hm = 1.8, P = P0; for (let l = 0; l < 8; l++) steenRing(g, P, an, r0, y0 + l * Hm / 8, Hm / 8 + .02, 14, steen, R, l < 7 ? [VOOR, .3] : null, M.DROOG, .55);
      const dk = steen.clone().lerp(C('#d9d0bc'), .35); for (let l = 0; l < 9; l++) { const t = l / 9, r = (r0 + .35) * (1 - t) + .15; g.prism(ringXZ(P, r, 16), y0 + Hm + l * .27, y0 + Hm + l * .27 + .16, dk.clone().multiplyScalar(.9 + R() * .14), M.DROOG, [0, 99], {}); }
      const [kx, kz] = P0(0, 0); g.box(kx, kz, y0 + Hm + 9 * .27, y0 + Hm + 9 * .27 + .35, .3, .3, an, dk, M.DROOG, [0, 99]); g.box(...P0(0, -r0 + .2), y0 + 1.45, y0 + 1.62, 1.1, .6, an, dk, M.DROOG, [0, 99]);
      g.box(...P0(0, -r0 + .3), y0 - .02, y0 + 1.45, .8, .1, an, C('#2a2420'), M.GAT, [0, 99]);
    } else if (T === 'windmuurtuin') {   // een ovale droge muur tegen de wind; binnen in de luwte één boom en een moestuintje
      const P = (u, w2) => P0(u * 1.25, w2); for (let l = 0; l < 6; l++) steenRing(g, P, an, 3.6, gy(...P0(0, 0)) - .2 + l * .3, .32, 22, steen, R, l < 6 ? [VOOR, .22] : null, M.DROOG, .55);
      const [bx, bz] = P0(.8, .9), by = gy(bx, bz); balk(g, [bx, by - .1, bz], [bx + .2, by + 1.8, bz + .1], .22, C('#5a4636')); kruin(g, bx + .2, bz + .1, by + 2.4, 1.5, C('#5f7a42'), R);
      for (let q = 0; q < 4; q++) { const [vx, vz] = P0(-1.6 + q * .55, -.4); g.box(vx, vz, gy(vx, vz) - .05, gy(vx, vz) + .22, .3, 2.2, an, C('#5d7a3e').multiplyScalar(.9 + R() * .2), M.LOOF, [0, 99]); }
    } else if (T === 'rietschuur') {   // graanschuur op stenen poten met platte kapstenen (tegen muizen); rieten lessenaarsdak
      const L = 4.6, D = 2.8, hp = 1, cap = steen.clone().lerp(C('#d9d0bc'), .3), yv = y0 + hp + .12;
      for (const u of [-L / 2 + .3, 0, L / 2 - .3]) for (const w2 of [-D / 2 + .3, D / 2 - .3]) { const [px, pz] = P0(u, w2); g.prism(ringXZ((a, b) => [px + a, pz + b], .22, 8), gy(px, pz) - .2, y0 + hp, steen, M.DROOG, [0, 99], {}); g.box(px, pz, y0 + hp, y0 + hp + .12, .75, .75, an + R() * .5, cap, M.DROOG, [0, 99]); }
      hal(g, { ...c, y0: yv, mt: { ...mt, bouw: 'houtskelet', dak: 'zadel', dek: 'riet' } }, { L, D, H: 2.1, zweef: true, op: [{ k: 0, t: .5, br: .45, h: 1.8 }] });
      const [tx, tz] = P0(0, -D / 2 - .9); for (let q = 0; q < 3; q++) g.box(tx, tz + 0, gy(tx, tz) + q * .38, gy(tx, tz) + q * .38 + .1, .9, .5, an, KL.hout, M.HOUT, [0, 99]);   // losse treeplank (de ladder wordt weggenomen)
    } else if (T === 'dorsrug') {   // ronde dorsvloer op de open rug; bergop een rij zitstenen voor wie toekijkt
      teken(g, { ...p, soort: 'dorsvloer', niveau: 2 }, { mx: x.mx, mz: x.mz, werk: x.werk });
      for (let q = 0; q < 7; q++) { const a = Math.PI * .2 + q / 6 * Math.PI * .6, [sx, sz] = P0(Math.cos(a) * 6.4, Math.sin(a) * 6.4), sy = gy(sx, sz); g.box(sx, sz, sy - .2, sy + .42, 1.1, .45, an + a + Math.PI / 2, steen.clone().multiplyScalar(.9 + R() * .15), M.DROOG, [0, 99]); }
    } else if (T === 'duiventil') {   // twee lagen; boven een gewitte gevel met een rasterwerk van platte stenen (driehoeken en ruiten)
      bordes(g, P0, 0, -1.9, y0, R, steen); const L = 3.8, D = 3.8, Hm = 5.6, h = hal(g, { ...c, mt: { ...mt, wit: 1, muurC: wit, dak: 'plat' } }, { L, D, H: Hm, op: [{ k: 0, t: .5, br: .5, h: 2 }], bw: .3 });
      for (let k = 0; k < 4; k++) { const A = h.hk[k], B = h.hk[(k + 1) % 4], a2 = Math.atan2(B[1] - A[1], B[0] - A[0]), [cx0, cz0] = P0(0, 0), sg = Math.sign(Math.sin(a2) * ((A[0] + B[0]) / 2 - cx0) - Math.cos(a2) * ((A[1] + B[1]) / 2 - cz0)) || 1, o = [Math.sin(a2) * .5 * sg, -Math.cos(a2) * .5 * sg], Lk = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const Q = (t, yy) => [A[0] + (B[0] - A[0]) * t + o[0], yy, A[1] + (B[1] - A[1]) * t + o[1]], nR = 5, yb = y0 + 3.2, hR = 1.9;
        g.ref = [cx0, yb + 1, cz0];
        for (let r = 0; r < 2; r++) for (let q = 0; q < nR; q++) { const t0 = .1 + .8 * q / nR, t1 = .1 + .8 * (q + 1) / nR, tm = (t0 + t1) / 2, ya = yb + r * hR / 2, ym = ya + hR / 4, yz = ya + hR / 2 - .08;
          if (r === 0) g.quad(Q(tm, ya + .06), Q(t1 - .02, ym), Q(tm, yz), Q(t0 + .02, ym), C('#2a2420'), M.GAT, [0, 99]);   // ruit
          else { g.tri(Q(t0 + .03, ya + .06), Q(t1 - .03, ya + .06), Q(tm, yz), C('#2a2420'), M.GAT, [0, 99]); } }   // driehoek
        void Lk; }
      g.ref = null; for (const [u, w2] of [[-L / 2, -D / 2], [L / 2, -D / 2], [L / 2, D / 2], [-L / 2, D / 2]]) { const [px, pz] = P0(u, w2); g.box(px, pz, h.top, h.top + .55, .3, .3, an, wit, M.KALKWIT, [0, 99]); g.box(px, pz, h.top + .55, h.top + .8, .14, .14, an + .78, wit, M.KALKWIT, [0, 99]); }
    } else if (T === 'regendak') {   // gewit plat dak dat licht helt naar een spuwer; ernaast een regenbak met een gewitte koepelkap
      bordes(g, P0, -.6, -2.3, y0, R, wit); const L = 5.6, D = 4.6, h = hal(g, { ...c, mt: { ...mt, wit: 1, muurC: wit, dak: 'plat' } }, { L, D, H: 3, op: [{ k: 0, t: .4, br: .5, h: 2.05 }, { k: 0, t: .78, br: .3, h: 1.8, h0: 1 }], bw: .45 });
      const [sx, sz] = P0(L / 2 + .3, .4); g.box(sx, sz, h.top - .25, h.top - .1, .9, .16, an, KL.kalk.clone().multiplyScalar(.9), M.KALKWIT, [0, 99]);   // de spuwer
      const [bx, bz] = P0(L / 2 + 1.3, .4), by = gy(bx, bz); g.prism(ringXZ((a, b) => [bx + a, bz + b], 1, 14), by - .2, by + 1, wit, M.KALKWIT, [0, 99], {}); bol(g, bx, bz, by + 1, 1.02, .75, wit.clone().multiplyScalar(.97), M.KALKWIT, R, { kegel: false, nA: 14, nH: 5 });
      g.box(...P0(L / 2 + .55, .4), by + .7, by + 1.0, .5, .5, an, C('#3a332c'), M.GAT, [0, 99]);
    } else if (T === 'kanava') {   // de uitgegraven wijnkelder: een gewelfde deur in de helling, schuine vleugelmuren, een treedkuip ervoor
      const L = 4, Hm = 2.7, w = -.5, yv = y0, kl = mt.wit > .3 ? wit : steen;
      boogWand(g, P0, 0, w, yv + 1.2, .85, L / 2, yv + Hm, .6, kl, M.DROOG); for (const s of [-1, 1]) { const [ax, az] = P0(s * L / 2, w), [bx, bz] = P0(s * (L / 2 + 1.1), w - 1.8); muurStuk(g, ax, az, bx, bz, 1, Hm * .75, .55, steen, false, R, M.DROOG, .25); }
      for (const s of [-1, 1]) { const [px, pz] = P0(s * (L / 2 - (L / 2 - .85) / 2), w); g.box(px, pz, yv - .1, yv + 1.2, L / 2 - .85, .6, an, kl, M.DROOG, [0, 99]); }
      g.box(...P0(0, w + .2), yv - .05, yv + 2, 1.7, .1, an, C('#2a2420'), M.GAT, [0, 99]); deurblad(g, P0, 0, w - .05, yv, .62, an, x.deurK);
      const [kx, kz] = P0(2.6, -3.2), ky = gy(kx, kz); g.prism(ringXZ((a, b) => [kx + a, kz + b], 1.1, 12), ky - .2, ky + .7, steen, M.DROOG, [0, 99], {}); g.prism(ringXZ((a, b) => [kx + a, kz + b], .85, 12), ky + .45, ky + .72, C('#5a2a34'), M.GAT, [0, 99], {});
      for (let q = 0; q < 3; q++) kruikJe(g, ...P0(-2.5 + q * .5, -2.6), gy(...P0(-2.5 + q * .5, -2.6)), 1.3, R);
    } else if (T === 'boothuis') {   // syrmata: rij smalle huisjes aan het water, beneden een grote boogpoort voor de boot, boven de woning; felle deuren
      const n = 3, B = 3.4, D = 5.6, Hm = 5.2, kleur = ['#2f6f9a', '#b8452e', '#3e8a5c', '#d0a03a'];
      y0 = laag(D); const cB = { ...c, y0 };
      for (let q = 0; q < n; q++) { const u = -B * (n - 1) / 2 + q * B, dk = C(kleur[(q + c.kS) % 4]); const h = hal(g, { ...cB, mt: { ...mt, wit: q % 2 ? 1 : mt.wit, muurC: q % 2 ? wit : steen, dak: 'plat' } }, { L: B, D, H: Hm, u, w: 0, op: [{ k: 0, t: .5, br: 1.05, h: 2.3, boog: true }, { k: 0, t: .7, br: .3, h: 4.4, h0: 3.2 }], bw: .3 });
        g.box(...P0(u, -D / 2 + .12), y0 - .05, y0 + 2.3, 2, .08, an, dk, M.HOUT, [0, 99]); g.box(...P0(u + .55, -D / 2 - .1), y0 + 3.2, y0 + 4.4, .7, .06, an, dk, M.HOUT, [0, 99]); void h; }
      const [bx, bz] = P0(-B, -D / 2 - 2.6), by = gy(bx, bz); g.prism([[bx - .7, bz], [bx - .5, bz - 1.6], [bx, bz - 2.4], [bx + .5, bz - 1.6], [bx + .7, bz], [bx + .5, bz + 1.6], [bx, bz + 2.4], [bx - .5, bz + 1.6]], by + .05, by + .55, C('#2f6f9a'), M.HOUT, [0, 99], {});
    } else if (T === 'gewelfstal') {   // onderaan de helling een tongewelf (as naar het dal) met een grote boog voor de lastdieren; het gewelf
      // blijft zichtbaar als witte ton; de woning staat erachter, hoger in de helling, met haar voorplein op de hoogte van de kruin
      const L = 4.6, D = 6, Hs = 2.1, ys = laag(D), wk = Math.max(mt.wit, .7), kl = wit.clone().multiplyScalar(.97);
      hal(g, { ...c, y0: ys, mt: { ...mt, dak: 'gewelf', wit: wk, muurC: kl } }, { L, D, H: Hs, op: [{ k: 0, t: .5, br: 1.1, h: 2.3, boog: true }] });
      g.box(...P0(0, -D / 2 + .35), ys - .05, ys + 2.3, 2, .1, an, C('#241e1a'), M.GAT, [0, 99]);   // donker binnen
      const yK = ys + Hs + L / 2 * .55, yT = yK + .15, wH = D / 2 + 2.3;
      { const n = Math.max(3, Math.ceil((yT - ys) / .22)); for (let i = 0; i < n; i++) { const [tx, tz] = P0(-L / 2 - .7, -D / 2 + .4 + i * (D - .8) / n); g.box(tx, tz, gy(tx, tz) - .2, ys + (i + 1) * (yT - ys) / n, .85, (D - .8) / n + .03, an, kl, M.KALKWIT, [0, 99]); } }   // buitentrap langs de flank naar het voorplein
      g.prism([P0(-L / 2 - 1.1, D / 2), P0(L / 2 + .6, D / 2), P0(L / 2 + .6, wH + 2.4), P0(-L / 2 - 1.1, wH + 2.4)], Math.min(ys, gy(...P0(0, D / 2 + .3))) - .3, yT, steen, M.DROOG, [0, 99], { topCol: KL.steen.clone().multiplyScalar(.85), topMat: M.PLAVEI });   // voorplein op een keermuur, achter de kruin
      hal(g, { ...c, y0: yT, mt: { ...mt, dak: 'plat', wit: 1, muurC: wit } }, { L: L + .4, D: 4, H: 2.8, u: 0, w: wH + .4, zweef: true, op: [{ k: 0, t: .4, br: .5, h: 2.05 }, { k: 0, t: .78, br: .3, h: 1.8, h0: 1 }] });
      deurblad(g, (u, w2) => P0(u, w2), -.36, wH - 1.6 + .12, yT, .5, an, x.deurK);
    }
  }
  return { teken, methode };
}
