/* Kasteelbouwer – bouwplaatsen in de wereld (spoor 1, voor het spel van spoor 2).
   Geen vaste animaties maar regels: elk soort bouwwerk weet uit welke delen het bestaat en in welke volgorde die
   ontstaan. De voortgang (0..1) zegt hoe ver het werk is; de regels tekenen wat er op dat moment staat.
     api.bouwplaats.zet([{ id, soort, cellen | lijn, cel, hoek, voortgang, fase, materiaal, wacht, werkers }])
       soort: hut, huis, tuinmuur, veldmuur, omheining, put, terras, graanschuur, stortbak, kalkoven, stadsmuur, toren, kade, trap, zigzag, windmolen, smidse
         uitkijk: publiek terras met vergezicht (cellen, hoek = richting van het uitzicht, wit 0 = natuursteen)
         watermolen/molen: molen 'ezel' (standaard: ezelmolen met kuip, stenen, boom en luifel) | 'water' (molenhuis; het rad tekent de wereld aan de rivier)
         smidse: half open, esse met gloed (vuur: false dooft ze). Rituelen: eerste steen met buren (begin van 'bouwen' of ritueel: 'eerste steen'), krans op het dak bij het afwerken (blijft bij 'klaar' met krans: true); ritueel: false zet ze uit
         huis (klaar): wit, upgrades, groei, karakter: zie 'het huis groeit' verderop; windmolen: hoek = waar de wieken naar kijken (standaard de wind), zeilen 0/1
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
import { PUBLIEK, maakPubliek } from "./publiek.js";
export function maakBouwplaatsen({ THREE, V, W, terr, scene, mat }) {
  const { Geo, PAL, M } = V, C = s => new THREE.Color(s);
  const groep = new THREE.Group(); groep.name = 'bouwplaatsen'; scene.add(groep);
  const werkers = V.buildLopers(W, terr, 80); groep.add(werkers.group);
  const per = new Map(); let lijst = [];
  // hellingdorp (bouwwijze.hellingdorp): huizen die op elkaar inspelen. bovenBuur: het huis 1,8-4,5 m hoger binnen 7,5 m; het dak van
  // het lagere huis wordt zijn voorplein (geen borstwering aan die kant). lintBuren: oudere huizen op 5-12 m, waarnaar een gewitte
  // muur met een poortje doorloopt (gevel, tuinmuur en trapwang als één lint).
  const huisXZ = q => [W.cx(q.cel), W.cz(q.cel)];
  const bovenBuur = p => { if (p.soort !== 'huis' || p.cel == null) return null; const [x, z] = huisXZ(p), y = gy(x, z); let best = null, bd = 99;
    const sp = lijst.find(q => q.bovenOp === p.id && q.cel != null); if (sp) { const [qx, qz] = huisXZ(sp); return { id: sp.id, a: Math.atan2(qz - z, qx - x) }; }   // spel: o.bovenOp op het hogere huis
    if (!p.hellingdorp) return null;
    for (const q of lijst) { if (q === p || q.soort !== 'huis' || !q.hellingdorp || q.cel == null) continue; const [qx, qz] = huisXZ(q), d = Math.hypot(qx - x, qz - z), dy = gy(qx, qz) - y;
      if (d < 7.5 && dy > 1.8 && dy < 4.5 && d < bd) { bd = d; best = { id: q.id, a: Math.atan2(qz - z, qx - x) }; } } return best; };
  const lintBuren = p => { if (!p.hellingdorp || p.soort !== 'huis' || p.cel == null) return []; const [x, z] = huisXZ(p);
    return lijst.filter(q => q !== p && q.soort === 'huis' && q.hellingdorp && q.cel != null && q.id < p.id && (q.fase === 'klaar' || (q.voortgang || 0) > .6)).map(q => { const [qx, qz] = huisXZ(q); return { q, d: Math.hypot(qx - x, qz - z), qx, qz }; })
      .filter(o => o.d > 5 && o.d < 12).sort((a, b) => a.d - b.d).slice(0, 2); };
  // voetafdrukken van alle woningen (rechthoeken per volume), opnieuw bij elke zet: in de kern sluit een huis aan op zijn buren
  let VOET = [];
  const WONS = new Set(['huis', 'graanschuur', 'schuur', 'hut']), TMAAT = { huis: [5.8, 4.7], graanschuur: [6, 4.4], schuur: [6.4, 4.6], hut: [3.4, 3.4] };
  function voetVan(lst) { const out = []; for (const p of lst) { if (!WONS.has(p.soort) || p.fase === 'uitzetten') continue; const T = TMAAT[p.soort];
      for (const v of volumesVan(p, [...T, 2.8])) { if (v) out.push({ id: p.id, ...v }); else { const [x, z] = middenVan(p); out.push({ id: p.id, mx: x, mz: z, fw: T[0], fd: T[1], an: p.hoek || 0 }); } } }
    return out; }
  const binnen = (x, z, id, mag) => { for (const f of VOET) { if (f.id === id || (mag && !mag.has(f.id))) continue; const dx = x - f.mx, dz = z - f.mz, ca = Math.cos(f.an), sa = Math.sin(f.an), u = dx * ca + dz * sa, w2 = -dx * sa + dz * ca;
      if (Math.abs(u) <= f.fw / 2 + .05 && Math.abs(w2) <= f.fd / 2 + .05) return f; } return null; };
  // per zijde k (0 voor, 1 rechts, 2 achter, 3 links): de afstand tot een buurhuis (≤ 2,6 m) en welk; null als er niets is
  function buren(id, mx, mz, fw, fd, an, lijstB) { const mag = Array.isArray(lijstB) ? new Set(lijstB) : null; const ca = Math.cos(an), sa = Math.sin(an), P = (u, w2) => [mx + u * ca - w2 * sa, mz + u * sa + w2 * ca];
    const N = [[0, -1], [1, 0], [0, 1], [-1, 0]]; return N.map(([nu, nw], k) => { let gap = 9, wie = null, hits = 0;
      for (const t of [-.3, 0, .3]) { const bu = nu ? nu * fw / 2 : t * fw, bw = nw ? nw * fd / 2 : t * fd;
        for (let d = .1; d <= 2.6; d += .25) { const [x, z] = P(bu + nu * d, bw + nw * d), f = binnen(x, z, id, mag); if (f) { hits++; if (d < gap) { gap = d; wie = f; } break; } } }
      return hits >= 2 ? { gap: Math.max(0, gap - .1), id: wie.id } : null; }); }
  // de buren in de hertekensleutel: een huis wordt opnieuw getekend als er naast hem iets bijkomt of weggaat
  const burenSig = p => { if (p.zone !== 'kern' || !WONS.has(p.soort)) return ''; if (Array.isArray(p.buren)) return p.buren.join(',') + ':' + VOET.filter(f => p.buren.includes(f.id)).length; const [x, z] = middenVan(p); return VOET.filter(f => f.id !== p.id && Math.hypot(f.mx - x, f.mz - z) < 11).map(f => f.id).sort((a, b) => a - b).join(','); };
  // zachte gloed: een radiaal verloop als textuur (geen harde bol), als sprite in de esse en boven de schouw, als vlek op de grond
  const ZACHT = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const GLOED_MAT = new THREE.SpriteMaterial({ map: ZACHT, color: 0xff7a2a, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const VLEK_GEO = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), VLEK_MAT = new THREE.MeshBasicMaterial({ map: ZACHT, color: 0xff8a3a, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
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
    for (let k = 0; k < 4; k++) { const [a1, b1] = ring[k], [a2, b2] = ring[(k + 1) % 4]; g.quad(o(A, a1, b1), o(A, a2, b2), o(B, a2, b2), o(B, a1, b1), col, m, gr, col, -99); }   // geen donkere voet: een balk is geen muur
    g.ref = null;
  }
  // de voet: waar de grond onder de voetafdruk lager ligt dan de vloer, komt een geëffende sokkel van aarde en raapsteen,
  // zodat geen rand van een gebouw boven lager terrein zweeft (de vloer ligt op de hoogte van het midden)
  const voet = (g, pts, y, f = 1) => { let lo = y; for (const [x, z] of pts) lo = Math.min(lo, gy(x, z));
    for (let k = 0; k < pts.length; k++) { const [ax, az] = pts[k], [bx, bz] = pts[(k + 1) % pts.length]; lo = Math.min(lo, gy((ax + bx) / 2, (az + bz) / 2)); }
    if (lo > y - .06 || f <= 0) return; g.prism(pts, lo - .3, y + .03, KL.raap.clone().lerp(C('#c4b08a'), .55).multiplyScalar(.9), M.DROOG, [0, 99], { topCol: KL.aarde, topMat: M.AARDE }); };
  // een bolle hoop (zout, zand, leem, graan, mest): één glad gewelfd oppervlak, geen gestapelde schijven; vorm 'kegel' of 'koepel'
  function bol(g, x, z, y, r0, h, col, m, R, o = {}) {
    const nA = o.nA || 14, nH = o.nH || 6, sc = o.lang || 1, an = o.an || 0, ca = Math.cos(an), sa = Math.sin(an), kegel = o.kegel ?? true;
    const sk = Array.from({ length: nA }, () => 1 + (R() - .5) * .16);
    const rad = t => kegel ? (1 - t) * (1 + .18 * Math.sin(t * Math.PI)) : Math.sqrt(Math.max(0, 1 - t * t));
    const pt = (q, l) => { const t = l / nH, a = q / nA * 6.2832, rr = r0 * rad(t) * sk[q % nA] + (l === 0 ? .05 : 0), u = Math.cos(a) * rr * sc, w2 = Math.sin(a) * rr;
      return [x + u * ca - w2 * sa, y - .06 + Math.pow(t, kegel ? 1 : .8) * h * (l === 0 ? 0 : 1), z + u * sa + w2 * ca]; };
    g.ref = [x, y + h * .3, z]; g.smoothNext(true);
    for (let l = 0; l < nH; l++) for (let q = 0; q < nA; q++) { const A = pt(q, l), B = pt(q + 1, l), Cc = pt(q + 1, l + 1), D = pt(q, l + 1);
      const c = col.clone().multiplyScalar(.94 + l / nH * .08);
      if (l === nH - 1) g.tri(A, B, [x, y - .06 + h, z], c, m, [0, 99], c, -99); else g.quad(A, B, Cc, D, c, m, [0, 99], c, -99); }
    g.smoothNext(false); g.ref = null;
  }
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
      else if (soort === 'zand' || soort === 'leem' || soort === 'kalk' || soort === 'aarde') { const s = .5 + f * 1.1; bol(g, x, z, y, s, s * .62, KL[soort], soort === 'kalk' ? M.PLEISTER : M.AARDE, R); break; }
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
  function muurStuk(g, ax, az, bx, bz, f, H, dik, col, kroon, R, m = M.DROOG, ruw = .4, mortel = false, basis = null) {   // basis: vaste voethoogte (een muur op een verdieping), anders de grond
    // de muur volgt de grond in treden van een steenlaag (geen stenen in de lucht); waar de grond wegvalt (kloof, wand), stopt hij
    if (f <= 0) return; const L = Math.hypot(bx - ax, bz - az), an = Math.atan2(bz - az, bx - ax), lagen = Math.max(1, Math.round(H / .3)), nl = Math.ceil(f * lagen - 1e-6);
    const ya = gy(ax, az), yb = gy(bx, bz), base = basis ?? Math.min(ya, yb), n = Math.max(1, Math.round(L / (.7 - ruw * .2))), w = L / n;
    const voet = []; for (let k = 0; k < n; k++) { const t = (k + .5) / n; voet.push(basis != null ? base : gy(ax + (bx - ax) * t, az + (bz - az) * t)); }
    const weg = k => basis == null && voet[k] < ya + (yb - ya) * (k + .5) / n - 1.6;   // ver onder de lijn tussen de uiteinden: een kloof
    const trap = k => basis != null ? 0 : Math.round((voet[k] - base) / .3) * .3;
    for (let k = 0; k < n; k++) { if (weg(k)) continue; const t = (k + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, cb = base + trap(k), diepte = basis != null ? 0 : Math.max(0, Math.ceil((cb - voet[k] + .1) / .3)); if (diepte > 4) continue;
      // de kern: een doorlopende vulling achter de stenen (een droge muur is twee schalen met puin ertussen), zodat de voegen
      // donker lijken in plaats van open; nooit hoger dan de laatste volle laag
      { const lv = (k + .5) / n > (f * lagen - (nl - 1)) + 1e-6 && (f * lagen - (nl - 1)) < 1 ? nl - 1 : nl, kt = cb - .15 + lv * .3 - .03;
        if (!mortel && kt > cb - .1) g.box(x, z, cb - .15 - diepte * .3, kt, w + .02, dik * .74, an, col.clone().multiplyScalar(.62), m, [0, 99]); }
      for (let l = -diepte; l < nl; l++) {
        const y = cb - .15 + l * .3, deel = l === nl - 1 ? (f * lagen - l) : 1; if ((k + .5) / n > deel + 1e-6 && l === nl - 1 && deel < 1) continue;
        if (mortel) g.box(x, z, y, y + .29, w + .02, dik * (1 - Math.max(0, l) / lagen * .2) * .8, an, KL.kalk.clone().multiplyScalar(.93), M.PLEISTER, [0, 99]);
        const sh = ((l % 2 + 2) % 2) * .35 * w, dy = (R() - .5) * ruw * .1;
        // de stenen aan de uiteinden (hoek, opening) lopen tot de rand: geen tanden of gaten in de hoeken en dagkanten
        let ww = w * (.9 - ruw * .35 + R() * (.12 + ruw * .45)) * (mortel ? .92 : 1), sc = (k + .5) * w + sh - w * .17;
        { let s0 = sc - ww / 2, s1 = sc + ww / 2; if (k === 0) s0 = 0; if (k === n - 1) s1 = L; s0 = Math.max(0, s0); s1 = Math.min(L, s1); sc = (s0 + s1) / 2; ww = s1 - s0; }
        const so = sc - (k + .5) * w;
        g.box(x + Math.cos(an) * so, z + Math.sin(an) * so, y + dy, y + .3 + dy - (R() * ruw * .06), ww, dik * (1 - Math.max(0, l) / lagen * .2) * (.95 - ruw * .1 + R() * (.06 + ruw * .2)), an + (R() - .5) * (.03 + ruw * .3), col.clone().multiplyScalar(.9 - ruw * .1 + R() * (.12 + ruw * .2)), m, [0, 99]); }
      if (f >= 1 && kroon && ruw < .7) g.box(x, z, cb - .15 + lagen * .3, cb - .15 + lagen * .3 + .14, w + .06, dik * .95, an, col.clone().multiplyScalar(1.08), m, [0, 99]); }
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
    if (['veldmuur', 'omheining', 'tuinmuur', 'haag'].includes(p.soort) && (p.vlak || isVlak(p.cellen))) { const c = p.vlak || p.cellen, k = p.soort + c.join('.') + JSON.stringify(p.poort ?? null); if (!RAND.has(k)) RAND.set(k, randLijn(p, c)); const r = RAND.get(k); if (r) return r; }
    return opVolgorde(p.cellen || [p.cel]).map(c => [W.cx(c), W.cz(c)]); };
  const middenVan = p => { if (p.cel != null) return [W.cx(p.cel), W.cz(p.cel)]; const L = lijnVan(p); let x = 0, z = 0; for (const q of L) { x += q[0]; z += q[1]; } return [x / L.length, z / L.length]; };
  // materiaal van de schouw volgt de bouwwijze van het dorp (p.schouw 'kalk' | 'steen' | 'klei'), anders het huis zelf
  const schouwKl = (p, wit, wcol) => p.schouw === 'kalk' ? KL.kalk.clone() : p.schouw === 'klei' ? C('#b48a6e') : p.schouw === 'steen' ? wcol.clone().multiplyScalar(.95) : wit > .3 ? KL.kalk.clone() : wcol.clone().multiplyScalar(.95);
  // schouw zoals op de eilanden: een rechte, gewitte schacht; bovenaan een of twee kapjes van platte stenen op lage stukjes muur
  // (daartussen gaat de rook naar buiten) en een losse steen bovenop tegen de wind
  function schoorsteen(g, x, z, y, col, R, h = .85, an = 0) {
    const bw = .5 + R() * .08, bd = .4 + R() * .06, plaat = C('#8e8c84'), twee = R() < .3, rot = an + (R() - .5) * .04;
    g.box(x, z, y - .1, y + h, bw, bd, rot, col, M.PLEISTER, [0, 99]);
    let yt = y + h; for (let l = 0; l < (twee ? 2 : 1); l++) { const s2 = 1 - l * .2;
      for (const s of [-1, 1]) { const ox = Math.cos(rot) * s * (bw / 2 - .06) * s2, oz = Math.sin(rot) * s * (bw / 2 - .06) * s2; g.box(x + ox, z + oz, yt, yt + .16, .1, bd * s2, rot, col, M.PLEISTER, [0, 99]); }
      g.box(x, z, yt + .16, yt + .22, (bw + .2) * s2, (bd + .2) * s2, rot + (R() - .5) * .06, plaat.clone().multiplyScalar(.9 + R() * .15), M.DROOG, [0, 99]); yt += .22; }
    g.box(x + (R() - .5) * .08, z + (R() - .5) * .08, yt, yt + .11, .17, .13, rot + R(), plaat.clone().lerp(C('#a49a88'), .4), M.DROOG, [0, 99]);
  }
  // tongewelf over de korte overspanning: eerst houten spanbogen (de formelen), dan de stenen boog van de voeten naar de kruin,
  // de kopgevels in muurkleur; later (ontdekking) gewit: dan ligt er een gladde kalklaag over. Het dorp ziet er dan zacht en rond uit.
  function tonGewelf(g, P, y, fw, fd, H, fgeb, fdk, R, wcol, wit, vast = false, dal = 0) {
    if (fd > fw && !vast) return tonGewelf(g, (u, w2) => P(-w2, u), y, fd, fw, H, fgeb, fdk, R, wcol, wit, false, 0);
    const ye = y + H, hw = fd / 2 + (wit ? .02 : .1), rise = fd / 2 * .55, n = 12, uE = fw / 2 + (wit ? .02 : .08);   // gewit: gewelf en muur gaan in elkaar over
    const prof = t => { const a = Math.PI * (1 - t); return [Math.cos(a) * hw, ye + Math.sin(a) * rise]; };   // t 0..1 van voet tot voet
    const P3 = (u, w2, yy) => { const q = P(u, w2); return [q[0], yy, q[1]]; }, hout = C('#7a5a3e');
    if (fdk < 1) for (const u of [-fw / 2 + .4, 0, fw / 2 - .4]) { if (fgeb < .3 && u !== -fw / 2 + .4) continue; for (let k = 0; k < n; k++) { const [w0, y0] = prof(k / n), [w1, y1] = prof((k + 1) / n); balk(g, P3(u, w0 * .95, y0 - .12), P3(u, w1 * .95, y1 - .12), .12, hout); } }
    if (fdk <= 0) return;
    const col = wit ? KL.kalk.clone().lerp(C('#bdb5a4'), .3).multiplyScalar(.86) : wcol.clone(), m = wit ? M.KALKWIT : M.DROOG, dik = .28;
    g.ref = [...P(0, 0)].flatMap((q, i) => i === 0 ? [q, y] : [q]); g.smoothNext(true);   // het gewelf glad belicht
    for (let k = 0; k < n; k++) { const mid = Math.abs((k + .5) / n - .5) * 2; if (1 - mid > fdk * 1.001 + .001 && fdk < 1) continue;   // van de voeten naar de kruin
      const [w0, y0] = prof(k / n), [w1, y1] = prof((k + 1) / n), c = wit ? col.clone().lerp(C('#a9a292'), .1 + (1 - mid) * .12 + hh(k) * .08) : col.clone().multiplyScalar(.9 + R() * .1);   // zachte verwering, wat meer op de kruin
      const sc = 1 + dik / hw;
      g.quad(P3(-uE, w0 * sc, y0 + dik * Math.sin(Math.PI * (1 - k / n))), P3(uE, w0 * sc, y0 + dik * Math.sin(Math.PI * (1 - k / n))), P3(uE, w1 * sc, y1 + dik * Math.sin(Math.PI * (1 - (k + 1) / n))), P3(-uE, w1 * sc, y1 + dik * Math.sin(Math.PI * (1 - (k + 1) / n))), c, m, [0, 99], c, ye); }
    g.smoothNext(false);
    // kopgevels: de halve ellips in muurkleur (of gewit mee)
    if (fdk >= .5) for (const e of [-1, 1]) { const gc = (wit ? KL.kalk : wcol).clone().multiplyScalar(.96), Cn = P3(e * uE, 0, ye);
      for (let k = 0; k < n; k++) { const [w0, y0] = prof(k / n), [w1, y1] = prof((k + 1) / n), A = P3(e * uE, w0 * (1 + dik / hw), y0 + dik * Math.sin(Math.PI * (1 - k / n))), B = P3(e * uE, w1 * (1 + dik / hw), y1 + dik * Math.sin(Math.PI * (1 - (k + 1) / n)));
        if (e > 0) g.tri(Cn, A, B, gc, wit ? M.PLEISTER : M.DROOG, [0, 99], gc, ye); else g.tri(Cn, B, A, gc, wit ? M.PLEISTER : M.DROOG, [0, 99], gc, ye); }
      // de kop naar het dal: een klein raampje in het boogveld, zoals op de eilanden (de deur zit eronder in de gevel)
      if (e === dal && fdk >= 1) { const [qx, qz] = P(e * (uE + .02), 0), [ox, oz] = P(e * (uE + 1), 0), aU = Math.atan2(oz - qz, ox - qx) + Math.PI / 2;
        g.box(qx, qz, ye + rise * .22, ye + rise * .22 + .5, .42, .06, aU, C('#3a332c'), M.GAT, [0, 99], {}); g.box(qx, qz, ye + rise * .22 - .06, ye + rise * .22, .62, .1, aU, KL.kalk, M.KALKWIT, [0, 99], {}); } }
    g.ref = null;
  }
  /* ---------- woningen in stadia ----------
     p.stadium (huis, graanschuur, schuur): 'fundering' | 'muren' | 'dakgebinte' | 'dak' | 'afwerking' | 'klaar'; de voortgang wordt dan
     binnen dat stadium gehouden. Zonder stadium volgt alles uit de voortgang: fundering 0-.12, muren .12-.62 (steiger vanaf ~1,5 m),
     dakgebinte .62-.76 (muurplaat, spanten, nok, latten), dak .76-.9 (riet in lagen van onder naar boven, of leem), afwerking .9-1.
     p.cellen: 1-3 aansluitende cellen = de contour (rij: een langhuis met een lager deel; L: een hoofdvolume met een vleugel).
     p.ruine: een cel van een ruïne; het huis volgt dan de oude contour en bouwt verder op de oude muren, die zichtbaar blijven.
     p.bouw: 'steen' (standaard) | 'houtskelet' (palen, regels, schoren, vlechtwerk, leem, kalk; standaard bij soort 'schuur')
     p.vorm: 'recht' | 'trapezium' | 'knik' (achtergevel met knik); zonder: rechthoek. Upgrade 'trapkop' = dakhuisje
     p.dak: 'plat' (leem, standaard bij steen) | 'riet' (zadeldak met zichtbaar gebinte, standaard bij houtskelet) | 'zadel' (zadeldak op
            stenen gevels, p.dekking 'pannen' (standaard) | 'platen' (natuursteen) | 'riet') | 'pannen' | 'gewelf'; dakvormen kunnen zo evolueren
            (plat → riet/platen → pannen → gewelf), de keuze maakt het spel
            (tongewelf: formelen in het gebinte-stadium, stenen boog in het dak-stadium; upgrade 'witdak' = gewit) */
  const STADIUM = { fundering: [0, .12], muren: [.12, .62], dakgebinte: [.62, .76], dak: [.76, .9], afwerking: [.9, .999], klaar: [1, 1] };
  const ruineVan = p => p.ruine == null ? null : (W.ruines || []).find(q => q.soort !== 'kasteel' && (q.cel === p.ruine || q.cellen.includes(p.ruine))) || null;
  function volumesVan(p, T) {
    const wp = woningPlan(p); if (wp) return wp;
    const cel =(p.cellen && p.cellen.length ? p.cellen : [p.cel]).filter(c => c != null).slice(0, 3), r = ruineVan(p);
    if (!cel.length) return [null];
    const xz = c => [W.cx(c), W.cz(c)], out = [];
    let v0;
    if (r) { const mt = r.maat ?? .5, A = 2.1 + mt * 1.2, B = 1.7 + mt * .8; v0 = { mx: W.cx(r.cel), mz: W.cz(r.cel), fw: Math.max(T[0] * .9, 2 * A + .55), fd: Math.max(T[1] * .9, 2 * B + .55), an: (r.hoek || 0) + Math.PI }; }
    else if (cel.length === 1) v0 = { mx: W.cx(cel[0]), mz: W.cz(cel[0]), fw: T[0], fd: T[1], an: p.hoek || 0 };
    else { const [ax, az] = xz(cel[0]), [bx, bz] = xz(cel[1]), d = Math.hypot(bx - ax, bz - az); v0 = { mx: (ax + bx) / 2, mz: (az + bz) / 2, fw: d + T[0] * .8, fd: T[1], an: Math.atan2(bz - az, bx - ax) }; }
    out.push(v0);
    const rest = r ? cel.filter(c => c !== r.cel && !r.cellen.includes(c)) : cel.slice(2);
    for (const c of rest) { const [cx, cz] = xz(c), dx = cx - v0.mx, dz = cz - v0.mz, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dz, dx);
      // in het verlengde (rij): een lager deel tegen de kopgevel; anders een vleugel haaks erop (L)
      const lang = Math.abs(Math.cos(a - v0.an)) > .85, an = lang ? v0.an : a;
      const fw = lang ? T[0] * .75 : T[0] * .78, fd = lang ? T[1] * .9 : T[1] * .88, back = lang ? Math.max(0, d - (v0.fw + fw) / 2 + .3) : Math.max(0, d - v0.fd / 2 - fw / 2 + .4);
      // de geschakelde ruimtes verspringen licht in hoogte (de kroonlijst springt), soms is het tweede deel net iets hoger
      out.push({ mx: cx - dx / d * back, mz: cz - dz / d * back, fw, fd, an, hf: (lang ? .8 : .84) + hh(c * 13 + 7) * .26 }); }
    return out;
  }
  /* ---------- woningen die groeien (voorstel 'Woningen die groeien', Thomas 21 dec) ----------
     Met een huishouden (p.huishouden {volw, kind, oud, beroep, karakter {tuin, netjes, vee}}) of p.kamers volgt de vorm uit de kamers:
     koppel 1 leefkamer, gezin 2 (p.kamers), boer leefkamer + stal in hetzelfde volume (warmte in de winter). Elke kamer heeft een eigen
     maat (variatie binnen een type) en hoogte (leefkamer 2,9-3,2 m, andere 2,5-2,9 m). Kamers schakelen in het verlengde, achter of haaks,
     gekozen uit de kavel (geen cel van een ander huis, geen straat), de helling (per kamer een vloerpeil, een trede = 1,2 m; achter en
     lager = terraswoning) en de plaats die het spel gaf (o.aanbouw {soort:'kamer', cel}). Openingen volgen de straten: deur en ramen
     naar elke straat die het huis raakt, een tweede deur als het aan twee straten ligt. Zonder huishouden: de oude regels. */
  const isStraat = (x, z) => { const i = V.heightAt(W, terr, x, z).i; return i >= 0 && (W.kind[i] === K.PAD || W.kind[i] === K.PLEIN || (W.path && W.path[i] >= 3)); };
  const isNat = (x, z) => { const i = V.heightAt(W, terr, x, z).i; return i < 0 || W.kind[i] === K.ZEE || W.kind[i] === K.RIVIER || W.kind[i] === K.BEDDING; };
  const opIn = (lst, t, h, L) => !!lst && lst.some(o => Math.abs(t - o.t) * L < o.w + .05 && h > o.h0 && h < o.h1);
  const stukken = (lst, h, L) => { const gat = (lst || []).filter(o => h > o.h0 && h < o.h1).map(o => [o.t - (o.w + .1) / L, o.t + (o.w + .1) / L]).sort((x, y) => x[0] - y[0]); const out = []; let t = 0;
    for (const [a, b] of gat) { if (a > t + .01) out.push([t, a]); t = Math.max(t, b); } if (t < .99) out.push([t, 1]); return out; };
  let BEZET = new Map();   // cel → huis-id: huiscel, contour, erf en aanbouw, zodat een kamer niet op de kavel van een ander komt
  function bezetVan(lst) { const m = new Map(); for (const p of lst) { if (!WONS.has(p.soort)) continue; for (const c of [p.cel, ...(p.cellen || []), ...(Array.isArray(p.erf) ? p.erf : []), ...((p.aanbouw || []).map(a => a.cel))]) if (c != null && !m.has(c)) m.set(c, p.id); } return m; }
  const PLAN = new Map();   // id → { sl, vols }
  function woningPlan(p) {
    const hu = p.huishouden; if (p.soort !== 'huis' || p.cel == null || p.ruine != null || (!hu && p.kamers == null)) return null;
    const sl = [p.cel, p.hoek, p.kamers, JSON.stringify(hu || 0), (p.aanbouw || []).map(a => a.soort + (a.cel ?? '')).join(','), p.zone || ''].join('|'), oud = PLAN.get(p.id);
    if (oud && oud.sl === sl) return oud.vols;
    const r = k => hh(p.id * 131 + k * 17), ber = String(hu?.beroep || ''), kar = hu?.karakter || {};
    const boer = /boer|herder|vee/.test(ber) || (kar.vee ?? 0) > .75, koppel = !!hu && !(hu.kind > 0) && !(hu.oud > 0) && (hu.volw ?? 2) <= 2;
    const n = koppel ? 1 : Math.max(1, Math.min(4, p.kamers ?? 2));
    const kamers = [], stal = boer ? 2.8 + r(3) * 1 : 0;
    kamers.push({ rol: 'leef', L: 4.1 + r(1) * 1.5 + stal, D: 3.5 + r(2) * 1 + (boer ? .3 : 0), H: 2.9 + r(4) * .3 });
    const rollen = ['leef', hu?.oud > 0 ? 'oud' : 'leef', 'slaap', hu?.oud > 0 && n > 3 ? 'slaap' : 'voorraad'];
    for (let k = 1; k < n; k++) { const rol = rollen[k], groot = rol === 'leef' || rol === 'oud';
      kamers.push({ rol, L: (groot ? 3.7 : 2.9) + r(10 + k) * (groot ? 1.3 : 1.1), D: (groot ? 3.3 : 2.8) + r(20 + k) * .9, H: (groot ? 2.7 : 2.5) + r(30 + k) * .3 }); }
    const an = p.hoek || 0, mx0 = W.cx(p.cel), mz0 = W.cz(p.cel), y0 = gy(mx0, mz0), kern = p.zone === 'kern';
    const k0 = kamers[0], vols = [{ mx: mx0, mz: mz0, fw: k0.L, fd: k0.D, an, H: k0.H, dy: 0, rol: 'leef', stal, nr: 0 }];
    const plekKamer = (p.aanbouw || []).filter(a => a.soort === 'kamer' && a.cel != null).map(a => a.cel);
    const hoekenV = v => { const c = Math.cos(v.an), s = Math.sin(v.an); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [v.mx + a * v.fw / 2 * c - b * v.fd / 2 * s, v.mz + a * v.fw / 2 * s + b * v.fd / 2 * c]); };
    const inV = (x, z, v, m = -.12) => { const dx = x - v.mx, dz = z - v.mz, c = Math.cos(v.an), s = Math.sin(v.an), u = dx * c + dz * s, w2 = -dx * s + dz * c; return Math.abs(u) < v.fw / 2 + m && Math.abs(w2) < v.fd / 2 + m; };
    for (let k = 1; k < kamers.length; k++) { const km = kamers[k]; let best = null;
      vols.forEach((pv, pi) => { const c = Math.cos(pv.an), s = Math.sin(pv.an), at = (u, w2) => [pv.mx + u * c - w2 * s, pv.mz + u * s + w2 * c], vs = .12 + r(40 + k) * .3;
        // kandidaten t.o.v. kamer pv: links/rechts in het verlengde (met een kleine gevelversprong), achter (links of rechts uitgelijnd), haaks (L)
        const kand = [];
        for (const sd of [-1, 1]) kand.push({ soort: 'verlengde', u: sd * (pv.fw / 2 + km.L / 2), w2: -pv.fd / 2 + vs + km.D / 2, fw: km.L, fd: km.D, an: pv.an });
        for (const sd of [-1, 1]) kand.push({ soort: 'achter', u: sd * (pv.fw - km.L) / 2, w2: pv.fd / 2 + km.D / 2, fw: km.L, fd: km.D, an: pv.an });
        for (const sd of [-1, 1]) kand.push({ soort: 'haaks', u: sd * (pv.fw / 2 - km.D / 2), w2: pv.fd / 2 + km.L / 2, fw: km.L, fd: km.D, an: pv.an + Math.PI / 2 });
        for (const q of kand) { const [x, z] = at(q.u, q.w2), v = { mx: x, mz: z, fw: q.fw, fd: q.fd, an: q.an }, hk = hoekenV(v);
          let kost = q.soort === 'verlengde' ? 0 : q.soort === 'achter' ? .5 : .8; if (kern && q.soort === 'verlengde') kost -= .3;
          for (const [hx, hz] of [[x, z], ...hk]) { const i = V.heightAt(W, terr, hx, hz).i, b = BEZET.get(i); if (b != null && b !== p.id) kost += 40; if (isNat(hx, hz)) kost += 60; if (binnen(hx, hz, p.id)) kost += 40; }
          if (isStraat(x, z)) kost += 30;
          if (vols.some(o => inV(x, z, o, .2) || hk.some(([hx, hz]) => inV(hx, hz, o)))) kost += 100;
          // helling: elke kamer een vloerpeil; een trede omlaag achter het huis = terraswoning (komt veel voor op hellingen)
          const yv = y0 + pv.dy, dyG = Math.min(...hk.map(([hx, hz]) => gy(hx, hz)), gy(x, z)) - yv, trap = Math.round(dyG / 1.2);
          if (Math.abs(trap) > 1) kost += 25; else if (trap === -1) kost += q.soort === 'verlengde' ? .9 : .2; else if (trap === 1) kost += 1.6;
          if (plekKamer[k - 1] != null) kost += Math.hypot(W.cx(plekKamer[k - 1]) - x, W.cz(plekKamer[k - 1]) - z) * .35;
          kost += r(50 + k * 7 + kand.indexOf(q) + pi * 3) * .7;
          if (!best || kost < best.kost) best = { kost, v: { ...v, H: km.H, dy: pv.dy + Math.max(-1, Math.min(1, trap)) * 1.2, rol: km.rol, nr: k, aan: pi, schakel: q.soort, hf: 1 } }; } });
      if (best && best.kost < 30) vols.push(best.v); }
    // openingen per zijde (0 voor, 1 rechts, 2 achter, 3 links): deur en ramen naar elke straat, een raam naar de tuin; geen opening
    // waar de zijde tegen een andere kamer van het huis of een buurhuis ligt
    let deuren = 0;
    vols.forEach((v, vi) => { const c = Math.cos(v.an), s = Math.sin(v.an), at = (u, w2) => [v.mx + u * c - w2 * s, v.mz + u * s + w2 * c], N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      v.open = [[], [], [], []]; v.straat = [false, false, false, false]; v.tegen = [false, false, false, false];
      N.forEach(([nu, nw], k) => { const L = nu ? v.fd : v.fw, half = (nu ? v.fw : v.fd) / 2, pt = d => at(nu * (half + d), nw * (half + d));
        v.tegen[k] = vols.some((o, oi) => oi !== vi && inV(...pt(.35), o, .1)) || !!binnen(...pt(.6), p.id);
        v.straat[k] = !v.tegen[k] && (isStraat(...pt(2.2)) || isStraat(...pt(4.2)));
        if (v.tegen[k]) return;
        const O = v.open[k], deur = (t, br = .45) => { O.push({ t, w: br, h0: -1, h1: 2.0, soort: 'deur' }); deuren++; }, raam = t => O.push({ t, w: .32, h0: 1.1, h1: 1.75, soort: 'raam' });
        if (vi === 0 && k === 0) { const tL = v.stal ? (v.fw - v.stal) / 2 / v.fw : .5; deur(tL); if (v.stal) O.push({ t: 1 - v.stal / 2 / v.fw, w: .85, h0: -1, h1: 2.1, soort: 'stal' });
          if (L > 4.6 && !v.stal) raam(tL > .5 ? .22 : .78); else if (v.stal && L > 6) raam(tL * .45); return; }
        const straat = v.straat[k] || (vi > 0 && k === 0 && v.an === vols[0].an);
        if (straat && (v.rol === 'leef' || v.rol === 'oud') && deuren < 2 && !(vi === 0 && k === 0) && r(70 + vi * 4 + k) < .7) { deur(.5); if (L > 4.2) raam(.2); return; }
        if (straat) { if (L > 4.4) { raam(.28); raam(.72); } else raam(.5); return; }
        if (k === 2 && v.rol !== 'voorraad' && r(80 + vi * 4) < .75) raam(.5);
        else if ((k === 1 || k === 3) && v.rol === 'leef' && r(90 + vi * 4 + k) < .5) raam(.5); });
      if (vi === 0 && !v.open[1].length && !v.tegen[1] && !v.open[3].length) v.open[1].push({ t: .5, w: .32, h0: 1.1, h1: 1.75, soort: 'raam' }); });
    // borstwering 30-80 cm; een gebruikt dakterras wordt tot ~1 m opgetrokken; toegang groeit mee (ladder → buitentrap → trap binnen met uitbouw)
    const v0 = vols[0], na = (p.aanbouw || []).length;
    // kamers die er naast niet meer passen (kavel, buren, straat), gaan naar boven: een verdieping waar de bouwlagen het toelaten
    if (vols.length < kamers.length && (p.lagenMax ?? 2) >= 2) v0.boven = true; vols.forEach((v, vi) => { v.bw = .3 + r(100 + vi) * .45; });
    v0.terras = !hu || hu.kind > 0 || na > 0 || r(110) < .45; if (v0.terras && v0.bw < .8) v0.extra = 1 - v0.bw;
    v0.toegang = (p.upgrades || []).includes('trapkop') || na >= 3 || r(111) < .15 ? 'trapkop' : na >= 1 || r(112) < .35 ? 'trap' : 'ladder';
    v0.schouw = r(113) < .35 ? 'grond' : 'dak';
    PLAN.set(p.id, { sl, vols }); return vols;
  }
  // de oude muren van een ruïne per gevel van het nieuwe huis (0 = voorgevel met deur, 1 rechts, 2 achter, 3 links): de hoogte langs
  // de muur, getrapt per laag zoals ruïnes breken; wat 'af' (weggehaald) is, telt niet meer mee
  function oudeMuren(p) {
    const r = ruineVan(p); if (!r) return null;
    const B = { half: [.9, 1.8, 2.9, 1.2], muren: [.3, .8, 1.3, .5], grond: [.45, .45, .45, .45], toren: [1.4, 2.2, 3.2, 1.6], kapel: [1.6, 1.4, 2.4, 1.2], muurlijn: [.8, 1.2, 1.4, .8], stortbak: [.8, .8, .8, .8], terras: [.5, .5, .5, .5] }[r.soort] || [.5, .5, .5, .5];
    const af = 1 - (r.af || 0) * .75;
    const op = (k, t) => { const h = B[k] * af * (.62 + .76 * hh(r.id * 131 + k * 17 + Math.floor(t * 6))) * (1 - .35 * Math.abs(t - .5)); return Math.max(.3, Math.round(h / .32) * .32); };
    const gem = k => { let s = 0; for (let q = 0; q < 6; q++) s += op(k, (q + .5) / 6); return s / 6; };
    let max = 0, maxGem = 0; for (let k = 0; k < 4; k++) { maxGem = Math.max(maxGem, gem(k)); for (let q = 0; q < 6; q++) max = Math.max(max, op(k, (q + .5) / 6)); }
    return { r, op, gem, max, maxGem };
  }
  // fundering: eerst een sleuf (donkere aarde langs de rand, de grond op een hoop), dan grote veldkeien in de sleuf, rondom
  function fundering(g, hoeken, y, f, R, eerste) {
    const omtrek = hoeken.reduce((s2, q, k) => s2 + Math.hypot(hoeken[(k + 1) % hoeken.length][0] - q[0], hoeken[(k + 1) % hoeken.length][1] - q[1]), 0); let af = 0;
    for (let k = 0; k < hoeken.length; k++) { const [ax, az] = hoeken[k], [bx, bz] = hoeken[(k + 1) % hoeken.length], L = Math.hypot(bx - ax, bz - az), a2 = Math.atan2(bz - az, bx - ax);
      const t1 = Math.max(0, Math.min(1, (f * 1.6 * omtrek - af) / L)); af += L; if (t1 <= 0) continue;
      g.box(ax + (bx - ax) * t1 / 2, az + (bz - az) * t1 / 2, y - .08, y + .015, L * t1 + .5, .85, a2, C('#5e4a36'), M.AARDE, [0, 99]);
      const t2 = Math.max(0, Math.min(1, ((f - .4) / .6 * omtrek - (af - L)) / L)), n = Math.max(1, Math.round(L / .55));
      for (let q = 0; q < Math.ceil(t2 * n); q++) { const t = (q + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        g.box(x, z, y - .3, y + .05 + R() * .08, L / n * (.85 + R() * .3), .7 + R() * .15, a2 + (R() - .5) * .3, KL.raap.clone().multiplyScalar(.78 + R() * .2), M.DROOG, [0, 99]); } }
    if (eerste && f < 1) { const [x, z] = hoeken[2]; hoop(g, x + 1.2, z + 1.2, 'aarde', .6 * f, R); }
  }
  // een ladder tegen de steiger
  function ladder(g, x, z, y, h, an) { const ox = Math.cos(an) * .22, oz = Math.sin(an) * .22, tx = -Math.sin(an) * .35, tz = Math.cos(an) * .35;
    for (const s of [-1, 1]) balk(g, [x + ox * s, y - .05, z + oz * s], [x + ox * s + tx, y + h, z + oz * s + tz], .06, KL.hout);
    for (let q = 1; q < h / .32; q++) { const t = q * .32 / h; balk(g, [x - ox + tx * t, y + q * .32, z - oz + tz * t], [x + ox + tx * t, y + q * .32, z + oz + tz * t], .035, KL.hout); } }
  // houtskelet: een stenen voet, staanders, onder- en bovenregel, schoren in de hoekvakken, dan vlechtwerk, leem en kalk in de vakken.
  // De vakken liggen iets achter het hout, zodat het skelet zichtbaar blijft.
  function vakwerk(g, ax, az, bx, bz, y, H, fm, fpl, deur, raam, R, ruw, vul = false) {
    if (fm <= 0) return; const L = Math.hypot(bx - ax, bz - az), an = Math.atan2(bz - az, bx - ax), n = Math.max(2, Math.round(L / 1.25)), hout = C('#7a5a3e'), at = t => [ax + (bx - ax) * t, az + (bz - az) * t];
    const ph = q => Math.max(0, Math.min(1, (fm - q[0]) / (q[1] - q[0]))), fp = ph([0, .3]), fr = ph([.25, .4]), fs = ph([.38, .48]), fv = ph([.48, .78]), fl = ph([.78, 1]);
    const voetH = .42; { const [x, z] = at(.5); g.box(x, z, y - .3, y + voetH, L + .3, .55, an, KL.raap.clone().multiplyScalar(.86), M.DROOG, [0, 99]); }
    const yb = y + voetH, yt = y + H;
    for (let k = 0; k <= n; k++) { if (k / n > fp * 1.001) break; const [x, z] = at(k / n), sch = (R() - .5) * ruw * .12; balk(g, [x, yb, z], [x + sch, yt, z + sch], .2, hout.clone().multiplyScalar(.88 + R() * .2)); }
    if (fr > 0) { const [x1, z1] = at(Math.min(1, fr)); balk(g, [ax, yb + .08, az], [x1, yb + .08, z1], .2, hout); if (fr >= 1) balk(g, [ax, yt - .05, az], [bx, yt - .05, bz], .2, hout); }
    if (fs > 0) for (const [t0, t1] of [[0, 1 / n], [1, 1 - 1 / n]]) { const [x0, z0] = at(t0), [x1, z1] = at(t0 + (t1 - t0) * fs); balk(g, [x0, yb + .15, z0], [x1, yb + .15 + (H - voetH - .3) * fs, z1], .14, hout); }
    for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, tm = (t0 + t1) / 2, open = (deur && tm > deur[0] && tm < deur[1]) ? [0, 2.05] : (raam && tm > raam[0] && tm < raam[1]) ? [1.1, 1.75] : null;
      const [x, z] = at(tm), w = L / n - .2, hv = (H - voetH - .25);
      const vak = (h0, h1, col, m, d, off) => { if (h1 <= h0 + .02) return; g.box(x - Math.sin(an) * off, z + Math.cos(an) * off, yb + h0, yb + h1, w, d, an, col, m, [0, 99]); };
      const delen = open ? [[0, Math.max(0, open[0] - voetH)], [open[1] - voetH, hv]] : [[0, hv]];
      if (vul && open && fl >= 1) { const dr = open[0] < .1; vak(Math.max(0, open[0] - voetH), open[1] - voetH, dr ? C('#5e4632') : C('#2a2420'), dr ? M.HOUT : M.GAT, .06, dr ? .04 : 0); }   // deurblad of donkere raamopening
      for (const [h0, h1] of delen) { if (h1 <= h0) continue;
        if (fv > 0 && fl < 1) { const top = h0 + (h1 - h0) * Math.min(1, fv * 1.2); for (let hb = h0; hb < top - .05; hb += .16) vak(hb, Math.min(top, hb + .11), KL.takken.clone().multiplyScalar(.85 + ((hb * 6) | 0) % 2 * .15), M.HOUT, .07, 0); }
        if (fl > 0) { const lc = KL.leem.clone().multiplyScalar(.92 + R() * .1).lerp(KL.kalk, fpl * (lesAfw === 'kalkwit' || lesAfw === 'kleur' || !lesAfw ? .85 : .12)); vak(h0, h0 + (h1 - h0) * fl, lc, fpl > .2 ? M.PLEISTER : M.AARDE, .16, 0); } } }
  }
  // rieten zadeldak: muurplaten, spanten in paren, de nokbalk, latten; dan het riet in lagen van de dakvoet naar de nok (elke laag
  // overlapt de vorige en steekt een duim uit), de nok met een rol leem en riet. De topgevels in de kleur van de muur.
  // zadeldak: dekking 'riet' (steil, dikke lagen), 'platen' (natuursteen in rijen, middelsteil) of 'pannen' (holle pannen in banen
  // van goot naar nok, vlak, Middellands); de gevel loopt als topgevel door in de muurkleur
  // lessenaarsdak in riet: één dakvlak, hoog aan de voorkant (w2 = -fd/2), laag aan de achterkant; de zijmuren lopen schuin mee op
  let lesRij = false, lesEerste = true, lesAfw = '';
  // dorpsthema (bouwwijze.js dorpThema): één steen, één witgraad, één plint, kruin en grond voor alle gebouwen van het dorp
  let THEMA = null, THSIG = '', TH_STEEN = null;
  const themaSteen = id => { if (!TH_STEEN) { TH_STEEN = (V.rockCol ? V.rockCol(THEMA.geo) : KL.raap.clone()).lerp(C('#d2bd96'), .72); const lum = TH_STEEN.r * .3 + TH_STEEN.g * .55 + TH_STEEN.b * .15;
      if (lum < .3) TH_STEEN.lerp(C('#b8a684'), .5); TH_STEEN.offsetHSL((THEMA.tint || 0) * .015, 0, (THEMA.tint || 0) * .02); }
    return TH_STEEN.clone().multiplyScalar(.965 + hh(id * 13 + 5) * .07); };   // elk huis een tikje anders, binnen dezelfde steen
  function lessenaar(g, P, y, fw, fd, H, fgeb, fdk, R, gevel, HS, ouder) {
    // de lage zijde loopt door (Thomas 22 dec): tot ~1 m boven de grond over een opslag, of over een loggia op palen (vrije hoogte 2 m)
    const helling = .55, vr = R(), loggia = vr < .4 && (H - 2) / helling >= 1.2, hEind = loggia ? 2 : vr < .8 ? 1 : H, ext = lesEerste ? Math.max(0, Math.min(lesRij ? .9 : 1.6, (H - hEind) / helling)) : 0;   // alleen het hoofdvolume krijgt een verlengd dak; in een rij of kern niet over de buur
    const o = .45, rise = fd * helling, ye = y + H, yr = ye + rise, wH = -fd / 2 - o * .5, wL = fd / 2 + ext + o, hY = w2 => ye + rise * (fd / 2 - w2) / fd;
    const P3 = (u, w2, dy = 0) => { const q = P(u, w2); return [q[0], hY(w2) + dy, q[1]]; }, hout = C('#7a5a3e'), riet = KL.riet.clone().lerp(C('#8a8470'), ouder * .5), gc = gevel.clone().multiplyScalar(.95), mm = HS ? M.PLEISTER : M.DROOG, t = Math.min(1, fgeb * 2);
    g.ref = [...P(0, 0)].flatMap((q, i) => i === 0 ? [q, y] : [q]);
    // zijmuren schuin opgetrokken en de hoge voormuur
    for (const s of [-1, 1]) { const A = P(s * fw / 2, -fd / 2), B = P(s * fw / 2, fd / 2); g.tri([A[0], ye, A[1]], [B[0], ye, B[1]], [A[0], ye + rise * t, A[1]], gc, mm, [0, 99], gc, ye); g.tri([B[0], ye, B[1]], [A[0], ye, A[1]], [A[0], ye + rise * t, A[1]], gc, mm, [0, 99], gc, ye); }
    { const A = P(-fw / 2, -fd / 2), B = P(fw / 2, -fd / 2); g.quad([A[0], ye - .05, A[1]], [B[0], ye - .05, B[1]], [B[0], ye + rise * t, B[1]], [A[0], ye + rise * t, A[1]], gc, mm, [0, 99], gc, ye); }
    g.ref = null;
    // muurplaten en sporen
    balk(g, P3(-fw / 2 - .2, -fd / 2, .05), P3(fw / 2 + .2, -fd / 2, .05), .18, hout); balk(g, P3(-fw / 2 - .2, fd / 2, .05), P3(fw / 2 + .2, fd / 2, .05), .18, hout);
    const ns = Math.max(3, Math.round(fw / .8)) + 1, nT = Math.ceil(Math.min(1, fgeb / .55) * ns);
    for (let q = 0; q < nT; q++) { const u = -fw / 2 + .15 + q * (fw - .3) / (ns - 1); balk(g, P3(u, wL, -.05), P3(u, wH, .02), .13, hout.clone().multiplyScalar(.9 + R() * .15)); }
    if (fgeb > .6 && fdk < 1) { const n = Math.round((wL - wH) / .36), nL = Math.ceil((fgeb - .6) / .4 * n); for (let q = 0; q < nL; q++) { const w2 = wL - .1 - q * .36; if (w2 < wH + .1) break; balk(g, P3(-fw / 2 - .35, w2, .1), P3(fw / 2 + .35, w2, .1), .05, hout.clone().multiplyScalar(1.1)); } }
    // het verlengde deel: palen en een gootbalk; onder een opslag een lage stapelmuur en een houtmijt, onder een loggia een bank
    if (ext > .4 && fgeb > .2) { const we = fd / 2 + ext - .15, np = Math.max(2, Math.round(fw / 2.2) + 1), paal = hout.clone().multiplyScalar(.85);
      for (let q = 0; q < np; q++) { const u = -fw / 2 + .2 + q * (fw - .4) / (np - 1), [px, pz] = P(u, we); balk(g, [px, y - .3, pz], [px, hY(we) - .05, pz], .16, paal); }
      balk(g, P3(-fw / 2 - .2, we, -.02), P3(fw / 2 + .2, we, -.02), .17, hout);
      if (!loggia) { const [ax, az] = P(-fw / 2 + .3, we), [bx, bz] = P(fw / 2 - .3, we), mx = (ax + bx) / 2, mz = (az + bz) / 2;
        g.box(mx, mz, y - .3, y + .55, fw - .9, .45, Math.atan2(bz - az, bx - ax), gevel.clone().multiplyScalar(.82), M.DROOG, [0, 99], {});
        for (let q = 0; q < 3; q++) { const [hx, hz] = P(-fw / 4 + q * fw / 4, fd / 2 + ext * .45); balk(g, [hx - .5, y + .15 + (q % 2) * .1, hz], [hx + .5, y + .15 + (q % 2) * .1, hz], .22, hout.clone().multiplyScalar(1.05)); } }
      else { const [ax, az] = P(-fw / 4, fd / 2 + .4), [bx, bz] = P(fw / 4, fd / 2 + .4); balk(g, [ax, y + .45, az], [bx, y + .45, bz], .28, hout.clone().multiplyScalar(1.1)); } }
    // riet in lagen van de goot naar boven: een pakket van een halve meter, de dikte zichtbaar aan de goot en de zijkanten
    if (fdk > 0) { const nl = Math.max(9, Math.round((fd + ext) / .42)), dik = .5, uE = fw / 2 + .45, Lw = wL - wH;
      g.ref = [...P(0, 0)].flatMap((q, i) => i === 0 ? [q, y] : [q]);
      for (let l = 0; l < nl; l++) { if (l / nl >= fdk) break; const w0 = wL - Lw * l / nl, w1 = Math.max(wH, wL - Lw * (l + 1.35) / nl), c = riet.clone().multiplyScalar(.86 + R() * .16 - (l % 2) * .04);
        // elke laag ligt schuin over de vorige: dik aan de onderrand, dunner naar boven; zo tekent elke laag een schaduwlijn en is het dak niet één vlak
        const uL = -uE - (R() - .5) * .08, uR = uE + (R() - .5) * .08, dA = dik + .09, dB = dik - .07;
        const a = P3(uL, w0, dA), b = P3(uR, w0, dA), cc = P3(uR, w1, dB), d = P3(uL, w1, dB), a0 = P3(uL, w0, -.02), b0 = P3(uR, w0, -.02);
        g.quad(a, b, cc, d, c, M.LEEMDAK, [0, 99], c, ye); g.quad(a0, b0, b, a, c.clone().multiplyScalar(.8), M.LEEMDAK, [0, 99], c, ye);
        for (const [e, ue] of [[-1, uL], [1, uR]]) g.quad(P3(ue, w0, -.02), P3(ue, w0, dA), P3(ue, w1, dB), P3(ue, w1, -.02), c.clone().multiplyScalar(.82), M.LEEMDAK, [0, 99], c, ye); }
      // de hoge rand: een gebonden kam van riet en leem
      if (fdk >= 1) { const a = P3(-uE, wH, -.02), b = P3(uE, wH, -.02), a2 = P3(-uE, wH, dik), b2 = P3(uE, wH, dik); g.quad(a, b, b2, a2, riet.clone().multiplyScalar(.78), M.LEEMDAK, [0, 99], riet, ye); balk(g, P3(-uE - .05, wH + .15, dik + .08), P3(uE + .05, wH + .15, dik + .08), .3, KL.leem.clone().lerp(riet, .4), M.LEEMDAK); }
      g.ref = null; }
    return yr;
  }
  function rietDak(g, P, y, fw, fd, H, fgeb, fdk, R, gevel, HS, ouder, dek = 'riet', dekKl = null) {
    if (fd > fw) return rietDak(g, (u, w2) => P(-w2, u), y, fd, fw, H, fgeb, fdk, R, gevel, HS, ouder, dek, dekKl);
    if (dek === 'riet') return lessenaar(g, P, y, fw, fd, H, fgeb, fdk, R, gevel, HS, ouder);   // riet: geen zadeldak, één helling (Thomas 22 dec)
    const RIET = dek === 'riet', PAN = dek === 'pannen', o = RIET ? .45 : .35, hd = fd / 2 + o, rise = fd / 2 * (RIET ? .9 : PAN ? .55 : .72), ye = y + H, yr = ye + rise, hY = w2 => yr - rise * Math.abs(w2) / (fd / 2), P3 = (u, w2, dy = 0) => { const q = P(u, w2); return [q[0], hY(w2) + dy, q[1]]; };
    const hout = C('#7a5a3e'), riet = (dekKl ? (PAN ? dekKl.clone().lerp(C('#a8907c'), .35) : dekKl) : (PAN ? C('#b0806a') : RIET ? KL.riet : C('#87867e').lerp(gevel, .15))).clone().lerp(C('#8a8470'), ouder * (RIET ? .5 : .25));   // pannen verbleekt terracotta; steen = grijze leien
    // topgevels
    for (const s of [-1, 1]) { const A = P(s * fw / 2, -fd / 2), B = P(s * fw / 2, fd / 2), Cn = P(s * fw / 2, 0), gc = gevel.clone().multiplyScalar(.95);
      const t = Math.min(1, fgeb * 2); g.ref = [...P(0, 0)].flatMap((q, i) => i === 0 ? [q, y] : [q]);
      g.tri([A[0], ye, A[1]], [B[0], ye, B[1]], [Cn[0], ye + rise * t, Cn[1]], gc, HS ? M.PLEISTER : M.DROOG, [0, 99], gc, ye); g.tri([B[0], ye, B[1]], [A[0], ye, A[1]], [Cn[0], ye + rise * t, Cn[1]], gc, HS ? M.PLEISTER : M.DROOG, [0, 99], gc, ye); g.ref = null; }
    // muurplaten, spanten, nok, latten
    for (const s of [-1, 1]) balk(g, P3(-fw / 2 - .2, s * fd / 2, .05), P3(fw / 2 + .2, s * fd / 2, .05), .18, hout);
    const ns = Math.max(3, Math.round(fw / .8)) + 1, nT = Math.ceil(Math.min(1, fgeb / .55) * ns);
    for (let q = 0; q < nT; q++) { const u = -fw / 2 + .15 + q * (fw - .3) / (ns - 1); for (const s of [-1, 1]) balk(g, P3(u, s * hd, -.05), P3(u, 0, .02), .13, hout.clone().multiplyScalar(.9 + R() * .15)); }
    if (fgeb > .35) balk(g, P3(-fw / 2 - .35, 0, .05), P3(fw / 2 + .35, 0, .05), .2, hout);
    if (fgeb > .6 && fdk < 1) { const nl = Math.round(hd / .36), nL = Math.ceil((fgeb - .6) / .4 * nl); for (let q = 0; q < nL; q++) { const w2 = hd - .1 - q * .36; if (w2 < .2) break; for (const s of [-1, 1]) balk(g, P3(-fw / 2 - .35, s * w2, .1), P3(fw / 2 + .35, s * w2, .1), .05, hout.clone().multiplyScalar(1.1)); } }
    // riet in lagen
    if (fdk > 0) { const nl = RIET ? 8 : PAN ? 7 : 9, dik = RIET ? .3 : PAN ? .1 : .13, uE = fw / 2 + (RIET ? .45 : .3);
      for (const s of [-1, 1]) for (let l = 0; l < nl; l++) { if (l / nl >= fdk) break; const w0 = hd * (1 - l / nl), w1 = Math.max(0, hd * (1 - (l + (RIET ? 1.35 : 1.15)) / nl)), c = riet.clone().multiplyScalar(.86 + R() * (RIET ? .16 : PAN ? .2 : .26) - (l % 2) * .04);
        const a = P3(-uE, s * w0, dik), b = P3(uE, s * w0, dik), cc = P3(uE, s * w1, dik), d = P3(-uE, s * w1, dik), a0 = P3(-uE, s * w0, -.02), b0 = P3(uE, s * w0, -.02);
        g.ref = [...P(0, 0)].flatMap((q, i) => i === 0 ? [q, y] : [q]);
        if (s > 0) { g.quad(a, b, cc, d, c, M.LEEMDAK, [0, 99], c, ye); g.quad(a0, b0, b, a, c.clone().multiplyScalar(.8), M.LEEMDAK, [0, 99], c, ye); }
        else { g.quad(b, a, d, cc, c, M.LEEMDAK, [0, 99], c, ye); g.quad(b0, a0, a, b, c.clone().multiplyScalar(.8), M.LEEMDAK, [0, 99], c, ye); }
        // de kopse kant van de laag boven de topgevel
        for (const e of [-1, 1]) { const A = P3(e * uE, s * w0, -.02), B2 = P3(e * uE, s * w0, dik), C2 = P3(e * uE, s * w1, dik); if (e * s > 0) g.tri(A, B2, C2, c.clone().multiplyScalar(.82), M.LEEMDAK, [0, 99], c, ye); else g.tri(A, C2, B2, c.clone().multiplyScalar(.82), M.LEEMDAK, [0, 99], c, ye); }
        g.ref = null; }
      // holle pannen: banen van goot naar nok, zover als de rijen al liggen
      if (PAN) { const nb = Math.round(uE * 2 / .38); for (const s of [-1, 1]) for (let q = 0; q <= nb; q++) { const u = -uE + q * uE * 2 / nb, wT = hd * (1 - Math.min(1, fdk) * (1 - .02)); balk(g, P3(u, s * hd, dik + .04), P3(u, s * Math.max(.05, wT), dik + .04), .13, riet.clone().multiplyScalar(.9 + R() * .18), M.LEEMDAK); } }
      if (fdk >= 1) balk(g, P3(-uE - .05, 0, dik + (RIET ? .12 : .06)), P3(uE + .05, 0, dik + (RIET ? .12 : .06)), RIET ? .5 : .24, RIET ? KL.leem.clone().lerp(riet, .4) : riet.clone().multiplyScalar(.8), M.LEEMDAK); }
    return yr;
  }
  const MUUR = { tuinmuur: { H: 1.6, dik: .55, kroon: 1 }, veldmuur: { H: .95, dik: .7, kroon: 1 }, stadsmuur: { H: 2.3, dik: .95, kroon: 1, steiger: 1 }, kade: { H: 1.3, dik: 1, kroon: 1 }, terras: { H: 1.2, dik: .7, kroon: 1 } };
  function teken(p) {
    const g = new Geo(); g.kalkOud = p.witOud ?? null; lesAfw = p.afwerking || ''; lesRij = p.zone === 'kern' || p.schikking === 'rij' || p.schikking === 'hof' || (p.buren || []).length > 0; const R = (() => { let a = (p.id * 7919 + 17) >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
    const ku = Math.max(0, Math.min(1, p.kunde ?? .6)), ruw = 1 - ku, ri = p.richting || '', mortel = ri === 'kalk' && ku > .3;
    const fase = p.fase || 'bouwen', v = fase === 'klaar' ? 1 : fase === 'bouwen' ? Math.max(0, Math.min(1, p.voortgang || 0)) : 0, mat = p.materiaal || {};
    const [mx, mz] = middenVan(p), werk = []; let gloedPlek = null;   // werk: plekken waar iemand staat te werken [x, z, hoek, soort]
    const lijn = lijnVan(p), uitzet = fase === 'uitzetten' || fase === 'aanvoer';
    // hopen op de werf: naast het werk, weg van de lijn
    const werfXZ = p.werf != null ? [W.cx(p.werf), W.cz(p.werf)] : [mx + 3.2 * Math.cos(p.id), mz + 3.2 * Math.sin(p.id)];
    if (fase !== 'klaar') { let k = 0; for (const [m, f] of Object.entries(mat)) { const a = k * 1.4 + p.id; hoop(g, werfXZ[0] + Math.cos(a) * 1.3 * (k > 0), werfXZ[1] + Math.sin(a) * 1.3 * (k > 0), m, Math.min(1, f), R); k++; } }
    const S = p.soort;
    if (PUBLIEK.has(S)) {   // publieke en professionele gebouwen (publiek.js); in aanbouw: de muren groeien, steigers tot het af is
      const q = v >= 1 ? p : { ...p, schade: Math.max(p.schade || 0, (1 - v) * .95), herstel: Math.max(.01, v * .9) };
      if (v > 0 || fase === 'klaar') PUBL.teken(g, q, { mx, mz, werk });
      return { geo: g.geometry(), werk, werf: werfXZ, gloed: gloedPlek }; }
    if (S === 'terras' && !p.lijn && (p.cellen || []).length) {
      // een terras: één vlakke vloer op de hoogte van de bovenkant, een droge keermuur alleen waar de grond buiten lager ligt (de
      // dalkant en de flanken); bergop sluit de aanvulling aan op de helling. Geen muur door de celmiddens en geen zwevende platen.
      const cel = p.cellen, Sc = new Set(cel), hk = (c, q) => V.cornerXZ(W.cx(c) + 1.732 * Math.cos((30 + 60 * q) * Math.PI / 180), W.cz(c) + 1.732 * Math.sin((30 + 60 * q) * Math.PI / 180));
      const yT = Math.max(...cel.map(c => gy(W.cx(c), W.cz(c)))) + .05, randen = [];
      for (const c of cel) { const H6 = Array.from({ length: 6 }, (_, q) => hk(c, q));
        for (const j of W.nb[c]) { if (Sc.has(j)) continue; const jx = (W.cx(c) + W.cx(j)) / 2, jz = (W.cz(c) + W.cz(j)) / 2;
          let bq = 0, bd = 1e9; for (let q = 0; q < 6; q++) { const A = H6[q], B = H6[(q + 1) % 6], d = ((A[0] + B[0]) / 2 - jx) ** 2 + ((A[1] + B[1]) / 2 - jz) ** 2; if (d < bd) { bd = d; bq = q; } }
          const A = H6[bq], B = H6[(bq + 1) % 6], ox = W.cx(j) * .6 + jx * .4, oz = W.cz(j) * .6 + jz * .4, yo = Math.min(gy(ox, oz), gy(A[0], A[1]), gy(B[0], B[1]));
          if (yo < yT - .3) randen.push([A, B, yo]); } }
      const N = randen.length, front = Math.min(1, v / .6) * (N + 1.5);
      randen.forEach(([A, B, yo], k) => { const f = Math.max(0, Math.min(1, front - k)), an = Math.atan2(B[1] - A[1], B[0] - A[0]), out = [-Math.sin(an), Math.cos(an)];
        if (f <= 0 && fase !== 'klaar') { paal(g, A[0], A[1], .7, .07); touw(g, A, B); return; }
        muurStuk(g, A[0], A[1], B[0], B[1], f, Math.max(.6, yT + .2 - Math.min(gy(A[0], A[1]), gy(B[0], B[1]))), .7, KL.steen, true, R, M.DROOG, ruw, false);
        if (f > 0 && f < 1) werk.push([(A[0] + B[0]) / 2 + out[0] * 1.1, (A[1] + B[1]) / 2 + out[1] * 1.1, an + Math.PI / 2, 'metselen']); });
      if (v > .6) { const f2 = (v - .6) / .4;   // de aanvulling: aarde die laag na laag stijgt tot een vlakke vloer
        for (const c of cel) { const H6 = Array.from({ length: 6 }, (_, q) => hk(c, q)), y0 = Math.min(...H6.map(q => gy(q[0], q[1]))) - .15, yc = gy(W.cx(c), W.cz(c)), top = yc + (yT - yc) * f2;
          if (top > y0 + .12) g.prism(H6, y0, top, KL.aarde, M.AARDE, [0, 99], { topCol: KL.aarde.clone().multiplyScalar(1.04), topMat: M.AARDE }); } }
    } else
    if (MUUR[S] || S === 'omheining' || S === 'haag') {
      const D = MUUR[S] || { H: 1.2 }, segs = [];
      for (let k = 0; k + 1 < lijn.length; k++) { const [ax, az] = lijn[k], [bx, bz] = lijn[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.5)); for (let q = 0; q < n; q++) segs.push([ax + (bx - ax) * q / n, az + (bz - az) * q / n, ax + (bx - ax) * (q + 1) / n, az + (bz - az) * (q + 1) / n]); }
      if (!segs.length) segs.push([mx - .75, mz, mx + .75, mz]);
      const N = segs.length, front = v * (N + 1.5);   // de ploeg werkt aan een front van anderhalf stuk breed
      segs.forEach(([ax, az, bx, bz], k) => {
        const f = Math.max(0, Math.min(1, front - k)), an = Math.atan2(bz - az, bx - ax), out = [-Math.sin(an), Math.cos(an)];
        if (f <= 0 && fase !== 'klaar') { paal(g, ax, az, .7, .07); touw(g, [ax, az], [bx, bz]); if (k === N - 1) paal(g, bx, bz, .7, .07); return; }
        if (S === 'haag') {   // windhaag (Thomas 22 dec): een rij zuilvormige struiken (cipres, tamarisk) die met de jaren dichtgroeit tot 3-4 m
          const jr = p.groei != null ? p.groei * 7 : p.leeftijd ?? (p.jaar != null && p.nu != null ? p.nu - p.jaar : v * 9), hT = Math.min(3.8, .35 + jr * .48), rr = Math.min(.75, .18 + jr * .08), L = Math.hypot(bx - ax, bz - az), np = Math.max(1, Math.round(L / .9));
          for (let q = 0; q < np; q++) { const t = (q + .5) / np, x = ax + (bx - ax) * t + (hh(p.id + k * 5 + q) - .5) * .2, z = az + (bz - az) * t, y = gy(x, z), hq = hT * (.82 + hh(k * 9 + q) * .3), cl = C('#45512c').lerp(C('#5d6a3a'), hh(q * 3 + k));
            for (let l = 0; l < 3; l++) { const r = rr * [1, .85, .55][l], y0 = y + hq * [0, .3, .62][l] - (l ? .1 : .05), y1 = y + hq * [.4, .72, 1][l];
              g.prism(Array.from({ length: 6 }, (_, e) => [x + Math.cos(e * 1.047 + q) * r, z + Math.sin(e * 1.047 + q) * r]), y0, y1, cl.clone().multiplyScalar(.9 + l * .06), M.LOOF, [0, 99], {}); } }
          return; }
        if (p.bouw === 'riet' || p.materiaal === 'riet') {   // rietwand: palen, drie liggers en een dichte wand van rechtop gebonden rietbundels, 1,8 m; snel gebouwd, verbleekt
          const hW = 1.8 * f, rc = KL.riet.clone().lerp(C('#a49d86'), Math.min(1, p.rietOud ?? (p.leeftijd ?? 2) / 8) * .6), L = Math.hypot(bx - ax, bz - az), nb2 = Math.max(2, Math.round(L / .35));
          balk(g, [ax, gy(ax, az) - .2, az], [ax, gy(ax, az) + 1.9, az], .12, KL.hout); if (k === N - 1) balk(g, [bx, gy(bx, bz) - .2, bz], [bx, gy(bx, bz) + 1.9, bz], .12, KL.hout);
          for (let q = 0; q < nb2; q++) { const t0 = q / nb2, t1 = (q + 1) / nb2, x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1, yb = Math.min(gy(x0, z0), gy(x1, z1)) - .05, yt = yb + hW * (.93 + hh(p.id * 3 + k * 17 + q) * .12);
            if (hW > .1) g.box((x0 + x1) / 2, (z0 + z1) / 2, yb, yt, L / nb2 + .01, .12, an, rc.clone().multiplyScalar(.88 + hh(q + k * 3) * .16), M.LEEMDAK, [0, 99], {}); }
          if (f > .5) for (const hl of [.45, 1.35]) balk(g, [ax, gy(ax, az) + hl, az], [bx, gy(bx, bz) + hl, bz], .06, KL.hout.clone().multiplyScalar(.9));
          if (f > 0 && f < 1) werk.push([(ax + bx) / 2 + out[0] * 1.1, (az + bz) / 2 + out[1] * 1.1, an + Math.PI / 2, 'vlechten']);
          return; }
        if (S === 'omheining') {   // palen, dan liggers van takken, dan dwars gevlochten twijgen
          const sch = (q) => (hh(p.id * 31 + k * 7 + q) - .5) * ruw * .5;   // lage kunde: scheve palen van ongelijke hoogte
          balk(g, [ax, gy(ax, az) - .2, az], [ax + sch(1), gy(ax, az) + 1.25 - ruw * hh(k) * .3, az + sch(2)], .13, KL.hout); if (k === N - 1 && f >= 1) balk(g, [bx, gy(bx, bz) - .2, bz], [bx + sch(3), gy(bx, bz) + 1.25, bz + sch(4)], .13, KL.hout);
          for (let l = 0; l < 3; l++) if (f > .35 + l * .2) balk(g, [ax, gy(ax, az) + .35 + l * .35, az], [bx, gy(bx, bz) + .35 + l * .35, bz], .07, KL.takken.clone().multiplyScalar(.9 + l * .07));
          if (f >= 1) for (let q = 1; q < 5; q++) { const t = q / 5, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = gy(x, z); balk(g, [x, y + .1, z], [x + Math.cos(an) * .25, y + 1.05, z + Math.sin(an) * .25], .04, KL.takken); }
        } else {
          const thW = THEMA && S === 'tuinmuur' && (p.wit ?? THEMA.wit) > .5, mc = THEMA && S !== 'stadsmuur' ? (thW ? KL.kalk.clone().multiplyScalar(.95) : themaSteen(p.id)) : S === 'stadsmuur' ? KL.raap : KL.steen;   // dorpsthema: dezelfde steen en hetzelfde wit als de huizen
          muurStuk(g, ax, az, bx, bz, f, D.H, D.dik, mc, D.kroon, R, thW ? M.KALKWIT : S === 'kade' ? M.METSEL : M.DROOG, thW ? .15 : ruw, mortel || thW);
          if (thW && f >= 1 && THEMA.kruin === 'rond') rondKap(g, ax, az, bx, bz, gy((ax + bx) / 2, (az + bz) / 2) + D.H - .05, .34, mc.clone().multiplyScalar(.97), M.KALKWIT);   // afgeronde kalkkruin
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
    } else if (S === 'smidse') {
      // smidse: half open (achter- en zijmuren van steen, voorkant op twee palen), een lessenaarsdak, de esse met een stenen kap en schouw,
      // een aambeeld op een eikenstronk, een blaasbalg van leer en een waterbak; 's avonds gloeit de esse (zie gloed)
      const y = gy(mx, mz), an = p.hoek || 0, ca = Math.cos(an), sa = Math.sin(an), P = (u, w2) => [mx + u * ca - w2 * sa, mz + u * sa + w2 * ca], fw = 4.8, fd = 3.8, H = 2.5;
      const fm = Math.min(1, v / .65), fdak = Math.max(0, Math.min(1, (v - .65) / .2)), af = v >= .999;
      const cel0 = p.cel ?? V.heightAt(W, terr, mx, mz).i, steen = (V.rockCol ? V.rockCol(W.geo[cel0]) : KL.raap.clone()).lerp(C('#c9b48e'), .35);
      { const lum = steen.r * .3 + steen.g * .55 + steen.b * .15; if (lum < .24) steen.lerp(C('#9a9284'), .5); }
      const hk = [P(-fw / 2, -fd / 2), P(fw / 2, -fd / 2), P(fw / 2, fd / 2), P(-fw / 2, fd / 2)];
      if (uitzet) { for (const [x, z] of hk) paal(g, x, z, .6, .07); for (let k = 0; k < 4; k++) touw(g, hk[k], hk[(k + 1) % 4], .45); }
      if (v > 0) voet(g, [P(-fw / 2 - .3, -fd / 2 - .3), P(fw / 2 + .3, -fd / 2 - .3), P(fw / 2 + .3, fd / 2 + .3), P(-fw / 2 - .3, fd / 2 + .3)], y);
      for (const [A, B, h] of [[hk[1], hk[2], H], [hk[2], hk[3], H + .5], [hk[3], hk[0], H]]) muurStuk(g, A[0], A[1], B[0], B[1], fm, h, .5, steen, false, R, M.DROOG, ruw * .8, mortel);
      if (fdak > 0) { for (const u of [-fw / 2 + .15, fw / 2 - .15]) { const [x, z] = P(u, -fd / 2 + .1); g.box(x, z, y - .1, y + H - .05, .2, .2, an, KL.hout, M.HOUT, [0, 99]); }
        balk(g, [...P(-fw / 2 - .3, -fd / 2 + .1)].flatMap((q, i) => i === 0 ? [q, y + H] : [q]), [...P(fw / 2 + .3, -fd / 2 + .1)].flatMap((q, i) => i === 0 ? [q, y + H] : [q]), .2, KL.hout);
        const nb = Math.ceil(fdak * 6); for (let q = 0; q < nb; q++) { const u = -fw / 2 + .25 + q * (fw - .5) / 5, A = P(u, -fd / 2 - .5), B = P(u, fd / 2 + .3); balk(g, [A[0], y + H + .05, A[1]], [B[0], y + H + .55, B[1]], .14, KL.hout); }
        if (fdak > .6) { const roof = PAL.dak.clone().lerp(KL.leem, .4), A = P(-fw / 2 - .4, -fd / 2 - .6), B = P(fw / 2 + .4, -fd / 2 - .6), Cc = P(fw / 2 + .4, fd / 2 + .4), D = P(-fw / 2 - .4, fd / 2 + .4); g.ref = [mx, y, mz];
          g.quad([A[0], y + H + .14, A[1]], [B[0], y + H + .14, B[1]], [Cc[0], y + H + .66, Cc[1]], [D[0], y + H + .66, D[1]], roof, M.LEEMDAK, [0, 99], roof, y + H); g.ref = null; } }
      // de esse in de achterhoek, met een kap en een schouw door het dak
      if (fm >= 1) { const [ex, ez] = P(fw / 2 - .85, fd / 2 - .8);
        g.box(ex, ez, y - .1, y + .85, 1.3, 1.2, an, steen.clone().multiplyScalar(.9), M.DROOG, [0, 99]);
        g.box(ex, ez, y + .85, y + .9, 1.0, .9, an, C('#2a221d'), M.GAT, [0, 99]);   // as en kolen (de gloed komt erbovenop)
        g.prism([P(fw / 2 - .15, fd / 2 - .1), P(fw / 2 - 1.55, fd / 2 - .1), P(fw / 2 - 1.3, fd / 2 - 1.45), P(fw / 2 - .25, fd / 2 - 1.45)], y + 1.75, y + 2.05, steen.clone().multiplyScalar(.85), M.DROOG, [0, 99], {});
        const [sx, sz] = P(fw / 2 - .7, fd / 2 - .5); g.box(sx, sz, y + 2.05, y + H + 1.6, .55, .55, an, steen.clone().multiplyScalar(.8), M.DROOG, [0, 99]);
        if (af) { const [bx, bz] = P(fw / 2 - 1.9, fd / 2 - .6); g.box(bx, bz, y + .5, y + .85, .8, .5, an + .3, C('#6a4a32'), M.HOUT, [0, 99]); balk(g, [bx, y + .7, bz], [...P(fw / 2 - 1.45, fd / 2 - .7)].flatMap((q, i) => i === 0 ? [q, y + .8] : [q]), .08, KL.hout);   // blaasbalg
          const [ax, az] = P(.2, -.1), ay = gy(ax, az); g.prism(Array.from({ length: 8 }, (_, q) => [ax + Math.cos(q * .785) * .32, az + Math.sin(q * .785) * .32]), ay - .05, ay + .55, C('#6b5440'), M.HOUT, [0, 99], {});
          g.box(ax, az, ay + .55, ay + .8, .62, .22, an, C('#3a3a3c'), M.HOUT, [0, 99]); g.box(ax + ca * .38, az + sa * .38, ay + .68, ay + .8, .2, .1, an, C('#3a3a3c'), M.HOUT, [0, 99]);   // aambeeld met hoorn
          const [tx, tz] = P(-fw / 2 + .9, fd / 2 - .55); g.box(tx, tz, y - .05, y + .55, 1.2, .55, an, steen.clone().multiplyScalar(.9), M.DROOG, [0, 99]); g.box(tx, tz, y + .5, y + .52, 1.0, .38, an, C('#4a6470'), M.HOUT, [0, 99]);   // waterbak
          for (let k = 0; k < 4; k++) { const [rx, rz] = P(-fw / 2 + .45 + k * .18, fd / 2 - .3); g.box(rx, rz, y + 1.2, y + 1.9 - k * .1, .04, .04, 0, C('#4a4a4c'), M.HOUT, [0, 99]); }   // gereedschap aan de muur
          for (let k = 0; k < 6; k++) { const [hx, hz] = P(-fw / 2 - .9, -fd / 2 + .8 + k * .3); balk(g, [hx - .5, y + .1 + (k % 2) * .2, hz], [hx + .5, y + .1 + (k % 2) * .2, hz], .14, KL.hout.clone().multiplyScalar(.7)); }   // houtskool en hout
          const [vx, vz] = P(fw / 2 - 1.2, -fd / 2 - 1.2), [cx3, cz3] = P(fw / 2 - .7, fd / 2 - .5);
          gloedPlek = [[ex, y + 1.05, ez, 1.6, 'bol'], [vx, gy(vx, vz) + .12, vz, 2.6, 'vlek'], [cx3, y + H + 1.8, cz3, .7, 'bol']]; } }
      if (v > 0 && v < 1) for (let k = 0; k < (p.werkers ?? 3); k++) { const [x, z] = P(-fw / 2 + k * 1.6, -fd / 2 - 1.3); werk.push([x, z, an + Math.PI / 2, fm < 1 ? 'metselen' : 'hakken']); }
    } else if (S === 'windmolen') {
      // windmolen op een kaap of rug: een ronde, gewitte toren van breuksteen, een kegeldak van riet op een draaikrans, acht roeden met driehoekige zeilen
      const y = gy(mx, mz), an = p.hoek ?? Math.atan2(-(W.wind?.[1] ?? 1), -(W.wind?.[0] ?? 0)), r = 2.1, Ht = 5.6, fm = Math.min(1, v / .7), fdak = Math.max(0, Math.min(1, (v - .7) / .15)), fz = Math.max(0, (v - .85) / .15);
      const steen = (V.rockCol ? V.rockCol(W.geo[p.cel ?? V.heightAt(W, terr, mx, mz).i]) : KL.raap.clone()).lerp(C('#c9b48e'), .35), kalk = KL.kalk;
      if (uitzet) for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; paal(g, mx + Math.cos(a) * r, mz + Math.sin(a) * r, .6, .07); }
      if (v > 0) voet(g, ring(mx, mz, r + .4), y);
      const lagen = Math.round(Ht / .3), nl = Math.ceil(fm * lagen);
      for (let l = 0; l < nl; l++) { const rr = r - l / lagen * .35; for (let k = 0; k < 14; k++) { const a = (k + (l % 2) * .5) / 14 * 6.283; if (Math.abs(((a - an + 9.42) % 6.283) - 3.14) < .3 && l < 7) continue;   // deur aan de lijzijde
        g.box(mx + Math.cos(a) * rr, mz + Math.sin(a) * rr, y + l * .3 - .1, y + l * .3 + .28, .95, .55, a + Math.PI / 2, steen.clone().multiplyScalar(.86 + R() * .2), M.DROOG, [0, 99]); } }
      if (fm > .3 && fm < 1) steiger(g, mx - r - .2, mz - 1.2, mx - r - .2, mz + 1.2, fm * Ht, [-1, 0]);
      if (v >= .92 && (p.wit ?? 1) > 0) g.prism(ring(mx, mz, r + .3, 16), y - .1, y + Ht, kalk, M.PLEISTER, [0, 99], {});
      if (fdak > 0) { const yb = y + Ht, top = yb + 2.1 * fdak; g.prism(ring(mx, mz, r - .05, 16), yb - .05, yb + .2, KL.hout, M.HOUT, [0, 99], {});
        if (fdak > .4) for (let q = 0; q < 16; q++) { const a0 = q / 16 * 6.283, a1 = (q + 1) / 16 * 6.283, c = KL.riet.clone().multiplyScalar(.86 + R() * .2); g.ref = [mx, yb - 2, mz];
          g.tri([mx + Math.cos(a0) * (r + .25), yb + .15, mz + Math.sin(a0) * (r + .25)], [mx + Math.cos(a1) * (r + .25), yb + .15, mz + Math.sin(a1) * (r + .25)], [mx, top, mz], c, M.LEEMDAK, [0, 99], c, yb); g.ref = null; } }
      if (fz > 0) { const ax = Math.cos(an), az = Math.sin(an), hx = mx + ax * (r + .6), hz = mz + az * (r + .6), hy = y + Ht + .6, rot = (p.id * .7) % 1, L = 4.6 * Math.min(1, fz * 1.5);
        balk(g, [mx, hy, mz], [hx, hy, hz], .3, KL.hout);
        const px = -az, pz = ax;   // in het vlak van de roeden: horizontaal loodrecht op de as, en verticaal
        for (let k = 0; k < 8; k++) { const t = (k / 8 + rot / 8) * 6.283, dx = Math.cos(t), dy = Math.sin(t), tip = [hx + px * dx * L, hy + dy * L, hz + pz * dx * L];
          balk(g, [hx, hy, hz], tip, .09, KL.hout);
          if (fz >= 1 && (p.zeilen ?? 1) > 0) { const t2 = t + .38, mid = [hx + px * Math.cos(t2) * L * .82, hy + Math.sin(t2) * L * .82, hz + pz * Math.cos(t2) * L * .82], bas = [hx + px * dx * .7, hy + dy * .7, hz + pz * dx * .7], zl = C('#ece4d0').multiplyScalar(.92 + R() * .08);
            g.tri(bas, tip, mid, zl, M.HOUT, [0, 99], zl); g.tri(bas, mid, tip, zl.clone().multiplyScalar(.85), M.HOUT, [0, 99], zl); } }
        for (let k = 0; k < 8; k++) { const t = (k / 8 + rot / 8) * 6.283, t2 = ((k + 1) / 8 + rot / 8) * 6.283; balk(g, [hx + px * Math.cos(t) * L, hy + Math.sin(t) * L, hz + pz * Math.cos(t) * L], [hx + px * Math.cos(t2) * L, hy + Math.sin(t2) * L, hz + pz * Math.cos(t2) * L], .025, KL.touw); } }
      if (v > 0 && v < 1) for (let k = 0; k < (p.werkers ?? 3); k++) { const a = an + Math.PI + (k - 1) * .8; werk.push([mx + Math.cos(a) * (r + 1.2), mz + Math.sin(a) * (r + 1.2), a + Math.PI, v > .7 ? 'hakken' : 'metselen']); }
    } else if (S === 'gaanderij') {
      // gaanderij aan het plein: brede rondbogen op zware pijlers, een vlak dak (terras in de kleur van de steen), geplaveid eronder.
      // p.lijn [[x,z],[x,z]] (langs de pleinrand) of cel + hoek + lengte; diepte 2.6. Voortgang: pijlers (0-.35), formelen en bogen
      // (.35-.6), de muur boven de bogen (.6-.8), het dak (.8-.92), wit (.92-1, als p.wit). De voorkant kijkt naar p.plein (cel) als dat er is.
      const ln = p.lijn && p.lijn.length >= 2 ? p.lijn : (() => { const a = p.hoek || 0, L2 = (p.lengte || 9) / 2; return [[mx - Math.cos(a) * L2, mz - Math.sin(a) * L2], [mx + Math.cos(a) * L2, mz + Math.sin(a) * L2]]; })();
      const [A0, B0] = [ln[0], ln[ln.length - 1]], L = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), an = Math.atan2(B0[1] - A0[1], B0[0] - A0[0]), D = p.diepte || 2.6;
      let nx = -Math.sin(an), nz = Math.cos(an); if (p.plein != null) { const px = W.cx(p.plein) - (A0[0] + B0[0]) / 2, pz = W.cz(p.plein) - (A0[1] + B0[1]) / 2; if (px * nx + pz * nz < 0) { nx = -nx; nz = -nz; } }
      const y = gy((A0[0] + B0[0]) / 2, (A0[1] + B0[1]) / 2), nb = Math.max(1, Math.round(L / 3.2)), bay = L / nb, pd = .62, r = (bay - pd) / 2, yS = y + 1.85, yT = yS + r + .55;
      const cel0 = p.cel ?? V.heightAt(W, terr, mx, mz).i, steen = (V.rockCol ? V.rockCol(W.geo[cel0]) : KL.raap.clone()).lerp(C('#c9b48e'), .35), wit = (p.wit ?? 0) > .5;
      { const lum = steen.r * .3 + steen.g * .55 + steen.b * .15; if (lum < .24) steen.lerp(C('#9a9284'), .5); }
      const fP = Math.min(1, v / .35), fB = Math.max(0, Math.min(1, (v - .35) / .25)), fZ = Math.max(0, Math.min(1, (v - .6) / .2)), fD = Math.max(0, Math.min(1, (v - .8) / .12)), fW = wit ? Math.max(0, (v - .92) / .08) : 0;
      const at = (t, o) => [A0[0] + (B0[0] - A0[0]) * t + nx * o, A0[1] + (B0[1] - A0[1]) * t + nz * o];
      const gevel = fW > .5 ? KL.kalk : steen;
      if (uitzet) for (let k = 0; k <= nb; k++) for (const o of [0, -D]) { const [x, z] = at(k / nb, o); paal(g, x, z, .6, .07); }
      if (v > 0) { const [x, z] = at(.5, -D / 2); g.box(x, z, y - .25, y + .06, L + .7, D + .5, an, KL.steen.clone().multiplyScalar(.95), M.PLAVEI, [0, 99]); }
      for (let k = 0; k <= nb; k++) { if (k / (nb + 1) >= fP) break; for (const o of [0, -D]) { const [x, z] = at(k / nb, o); g.box(x, z, y - .1, yS, pd, pd, an, (o === 0 ? gevel : steen).clone().multiplyScalar(.92 + R() * .1), fW > .5 && o === 0 ? M.PLEISTER : M.DROOG, [0, 99]); } }
      for (let b2 = 0; b2 < nb; b2++) { if (fB <= 0) break; const c0 = (b2 + .5) / nb;
        if (fB < 1 || fZ < 1) for (let q = 0; q < 8; q++) { const a1 = Math.PI * q / 8, a2 = Math.PI * (q + 1) / 8, [x1, z1] = at(c0 + Math.cos(a1) * r / L, .05), [x2, z2] = at(c0 + Math.cos(a2) * r / L, .05); balk(g, [x1, yS + Math.sin(a1) * r - .1, z1], [x2, yS + Math.sin(a2) * r - .1, z2], .12, C('#7a5a3e')); }
        // de boog: een gladde ronde ring van boogstenen (voor- en achtervlak, binnenkant, rug), van beide voeten naar de sluitsteen
        const nv = 15, nOn = Math.ceil(fB * nv), rI = r, rU = r + .42, mt = fW > .5 ? M.PLEISTER : M.DROOG, Qa = (a, rr, o) => { const [x, z] = at(c0 + Math.cos(a) * rr / L, o); return [x, yS + Math.sin(a) * rr, z]; };
        g.ref = [...at(c0, 0)].flatMap((q2, i) => i === 0 ? [q2, y] : [q2]);
        for (let q = 0; q < nOn; q++) { const qq = q % 2 ? nv - 1 - (q >> 1) : q >> 1, a0 = Math.PI * qq / nv, a1 = Math.PI * (qq + 1) / nv, c = gevel.clone().multiplyScalar(.88 + R() * .1 + (qq === (nv >> 1) ? .04 : 0));
          const f2 = (A, B, Cc, D, cc) => { g.quad(A, B, Cc, D, cc, mt, [0, 99], cc, y); g.quad(B, A, D, Cc, cc, mt, [0, 99], cc, y); };
          for (const o of [pd / 2, -pd / 2]) f2(Qa(a0, rI, o), Qa(a1, rI, o), Qa(a1, rU, o), Qa(a0, rU, o), c);
          f2(Qa(a0, rI, pd / 2), Qa(a0, rI, -pd / 2), Qa(a1, rI, -pd / 2), Qa(a1, rI, pd / 2), c.clone().multiplyScalar(.8));
          if (fZ < 1) f2(Qa(a0, rU, pd / 2), Qa(a0, rU, -pd / 2), Qa(a1, rU, -pd / 2), Qa(a1, rU, pd / 2), c.clone().multiplyScalar(.95)); }
        g.ref = null;
        // de muur boven de bogen: stroken met een onderrand die de boog volgt (geen trapjes), voor- en achtervlak plus de boogonderkant
        if (fZ > 0) { const ns = 16, rb = r + .4, onder = xo => yS + (Math.abs(xo) < rb ? Math.sqrt(Math.max(0, rb * rb - xo * xo)) : 0), mt = fW > .5 ? M.PLEISTER : M.DROOG;
          for (let q = 0; q < ns; q++) { const xa = (q / ns - .5) * bay, xb = ((q + 1) / ns - .5) * bay, ya = onder(xa), yb = onder(xb), ta = ya + (yT - ya) * fZ, tb = yb + (yT - yb) * fZ; if (Math.max(ta - ya, tb - yb) < .05) continue;
            const c = gevel.clone().multiplyScalar(.9 + R() * .08), Q = (xo, o, yy) => { const [x, z] = at(c0 + xo / L, o); return [x, yy, z]; };
            g.ref = [...at(c0, 0)].flatMap((q2, i) => i === 0 ? [q2, y] : [q2]);
            for (const o of [pd / 2, -pd / 2]) { g.quad(Q(xa, o, ya), Q(xb, o, yb), Q(xb, o, tb), Q(xa, o, ta), c, mt, [0, 99], c, y); g.quad(Q(xb, o, yb), Q(xa, o, ya), Q(xa, o, ta), Q(xb, o, tb), c, mt, [0, 99], c, y); }
            if (Math.abs(xa) < rb + .01) { const cs = c.clone().multiplyScalar(.82); g.quad(Q(xa, pd / 2, ya), Q(xa, -pd / 2, ya), Q(xb, -pd / 2, yb), Q(xb, pd / 2, yb), cs, mt, [0, 99], cs, y); g.quad(Q(xa, -pd / 2, ya), Q(xa, pd / 2, ya), Q(xb, pd / 2, yb), Q(xb, -pd / 2, yb), cs, mt, [0, 99], cs, y); }
            g.ref = null; } } }
      if (fD > 0) { const [x, z] = at(.5, -D / 2), terr2 = steen.clone().lerp(PAL.dak, .3); g.box(x, z, yT, yT + .25, (L + pd) * Math.min(1, fD * 1.2), D + pd, an, terr2, M.LEEMDAK, [0, 99]);
        if (fD >= 1) { const [x2, z2] = at(.5, pd / 2 - .08); g.box(x2, z2, yT + .25, yT + .7, L + pd, .22, an, gevel, fW > .5 ? M.PLEISTER : M.DROOG, [0, 99]); } }
      if (v > 0 && v < 1) for (let k = 0; k < (p.werkers ?? 3); k++) { const [x, z] = at((k + .5) / 3, 1.6); werk.push([x, z, an - Math.PI / 2, v < .6 ? 'metselen' : 'hakken']); }
    } else if (S === 'tent') {
      // tent van de eerste maanden: twee staken en een nokstok, zeildoek (gelapt, met naden) over de nok, scheerlijnen met haringen;
      // voortgang: staken (0-.35), nok (.35-.5), doek (.5-.9), lijnen en wat spullen voor de ingang (.9-1)
      const an = p.hoek || 0, ca = Math.cos(an), sa = Math.sin(an), y = gy(mx, mz), P = (u, w2) => [mx + u * ca - w2 * sa, mz + u * sa + w2 * ca], L = 3.4, Bt = 1.35, Ht = 2.1;
      const fp = Math.min(1, v / .35), fn = Math.max(0, Math.min(1, (v - .35) / .15)), fc = Math.max(0, Math.min(1, (v - .5) / .4)), fl = Math.max(0, (v - .9) / .1);
      const doek = C(['#d8ccb0', '#cfc2a2', '#c9b79a', '#bfb08e'][Math.floor(hh(p.id * 17) * 4)]), lap = C('#a88e6a');
      for (const s of [-1, 1]) if (fp > (s < 0 ? 0 : .5)) { const [x, z] = P(s * L / 2, 0); paal(g, x, z, Ht + .15, .08); }
      if (fn > 0) { const A = P(-L / 2 - .1, 0), B = P(-L / 2 + (L + .2) * fn, 0); balk(g, [A[0], y + Ht, A[1]], [B[0], y + Ht, B[1]], .07, KL.hout); }
      if (fc > 0) { const n = 5, P3 = (u, w2, yy) => { const q = P(u, w2); return [q[0], yy, q[1]]; };
        for (const s of [-1, 1]) for (let q = 0; q < Math.ceil(fc * n); q++) { const u0 = -L / 2 - .15 + q * (L + .3) / n, u1 = u0 + (L + .3) / n + .02, c = (q * 7 + p.id) % 5 === 2 ? lap : doek.clone().multiplyScalar(.92 + R() * .1);
          g.ref = [mx, y + 1, mz]; const A = P3(u0, 0, y + Ht + .02), B = P3(u1, 0, y + Ht + .02), Cc = P3(u1, s * Bt, y + .12), D = P3(u0, s * Bt, y + .12);
          if (s > 0) g.quad(A, B, Cc, D, c, M.PLEISTER, [0, 99], c, y); else g.quad(B, A, D, Cc, c, M.PLEISTER, [0, 99], c, y); g.ref = null; }
        if (fc >= 1) { const c = doek.clone().multiplyScalar(.88), A = [...P(L / 2 + .15, -Bt)], B = [...P(L / 2 + .15, Bt)], T2 = [...P(L / 2 + .15, 0)];   // achterwand dicht, voorkant met een opgerolde flap
          g.ref = [mx, y + 1, mz]; g.tri([A[0], y + .12, A[1]], [T2[0], y + Ht, T2[1]], [B[0], y + .12, B[1]], c, M.PLEISTER, [0, 99], c, y); g.tri([A[0], y + .12, A[1]], [B[0], y + .12, B[1]], [T2[0], y + Ht, T2[1]], c, M.PLEISTER, [0, 99], c, y);
          const F = [...P(-L / 2 - .15, -Bt)], T3 = [...P(-L / 2 - .15, 0)], F2 = [...P(-L / 2 - .15, -Bt * .45)]; g.tri([F[0], y + .12, F[1]], [T3[0], y + Ht, T3[1]], [F2[0], y + Ht * .55, F2[1]], c, M.PLEISTER, [0, 99], c, y); g.tri([F[0], y + .12, F[1]], [F2[0], y + Ht * .55, F2[1]], [T3[0], y + Ht, T3[1]], c, M.PLEISTER, [0, 99], c, y); g.ref = null;
          balk(g, [...P(-L / 2 - .2, Bt * .1)].flatMap((q, i) => i === 0 ? [q, y + Ht * .6] : [q]), [...P(-L / 2 - .2, Bt * .7)].flatMap((q, i) => i === 0 ? [q, y + Ht * .25] : [q]), .18, doek.clone().multiplyScalar(.8)); } }
      if (fl > 0) { for (const s of [-1, 1]) for (const u of [-L / 2, L / 2]) { const [hx, hz] = P(u + Math.sign(u) * .9, 0); paal(g, hx, hz, .2, .04); balk(g, [...P(u, 0)].flatMap((q, i) => i === 0 ? [q, y + Ht] : [q]), [hx, gy(hx, hz) + .15, hz], .02, KL.touw); }
        const [kx, kz] = P(-L / 2 - .9, -.6); g.prism(Array.from({ length: 8 }, (_, q) => [kx + Math.cos(q * .785) * .2, kz + Math.sin(q * .785) * .2]), gy(kx, kz) - .02, gy(kx, kz) + .42, C('#b0643c'), M.HOUT, [0, 99], {});
        const [bx, bz] = P(-L / 2 - .8, .6); g.box(bx, bz, gy(bx, bz), gy(bx, bz) + .35, .6, .45, an, C('#8a6a48'), M.HOUT, [0, 99]); }
      if (v > 0 && v < 1) werk.push([...P(0, -Bt - 1), an + Math.PI / 2, v < .5 ? 'hakken' : 'vlechten']);
    } else if (S === 'pergola') {
      // pergola tegen of los van een huis: stenen of houten staanders, dwarsbalken, latten, dan een wijnrank die over de jaren dichtgroeit
      // (p.groei 0..1, anders mee met de voortgang na het bouwen). Voortgang: staanders (0-.4), balken (.4-.65), latten (.65-.9), rank (.9-1)
      const an = p.hoek || 0, ca = Math.cos(an), sa = Math.sin(an), y = gy(mx, mz), P = (u, w2) => [mx + u * ca - w2 * sa, mz + u * sa + w2 * ca], Lp = p.lengte || 3.6, Bp = p.diepte || 2.6, Hp = 2.35;
      const fs = Math.min(1, v / .4), fb = Math.max(0, Math.min(1, (v - .4) / .25)), fla = Math.max(0, Math.min(1, (v - .65) / .25)), gr = p.groei ?? Math.max(0, (v - .9) / .1) * .35;
      const steen = p.bouw === 'steen', P3 = (u, w2, yy) => { const q = P(u, w2); return [q[0], yy, q[1]]; }, hout = C('#7a5a3e');
      const posten = []; for (const u of [-Lp / 2, 0, Lp / 2]) for (const w2 of [-Bp / 2, Bp / 2]) posten.push([u, w2]);
      posten.forEach(([u, w2], k) => { if (k / posten.length >= fs) return; const [x, z] = P(u, w2), yy = gy(x, z);
        if (steen) g.box(x, z, yy - .2, yy + Hp, .38, .38, an, KL.kalk.clone().multiplyScalar(.95), M.PLEISTER, [0, 99]); else balk(g, [x, yy - .2, z], [x, yy + Hp, z], .15, hout); });
      if (fb > 0) for (const w2 of [-Bp / 2, Bp / 2]) balk(g, P3(-Lp / 2 - .3, w2, y + Hp + .08), P3(-Lp / 2 - .3 + (Lp + .6) * fb, w2, y + Hp + .08), .16, hout);
      if (fla > 0) { const n = Math.round(Lp / .45); for (let q = 0; q <= Math.ceil(fla * n); q++) { const u = -Lp / 2 + q * Lp / n; if (u > Lp / 2 + .01) break; balk(g, P3(u, -Bp / 2 - .35, y + Hp + .22), P3(u, Bp / 2 + .35, y + Hp + .22), .07, hout.clone().multiplyScalar(1.1)); } }
      if (gr > 0) { const blad = C('#5f7a3a');   // de rank: een stam langs een staander, dan bladtrossen over de latten (dichter met de jaren)
        const [sx, sz] = P(-Lp / 2, Bp / 2); balk(g, [sx + .1, gy(sx, sz), sz], [sx + .05, y + Hp + .2, sz], .07, C('#5a4632'));
        const n = Math.round(6 + gr * 40); for (let k = 0; k < n; k++) { const u = (hh(p.id * 41 + k * 3) - .5) * Lp * Math.min(1, .3 + gr), w2 = (hh(p.id * 43 + k * 7) - .5) * Bp, [x, z] = P(u - Lp * (1 - Math.min(1, .3 + gr)) / 2, w2), r = .32 + hh(k * 5) * .25;
          g.prism(Array.from({ length: 6 }, (_, q) => [x + Math.cos(q * 1.047 + k) * r, z + Math.sin(q * 1.047 + k) * r]), y + Hp + .2, y + Hp + .38 + hh(k) * .15, blad.clone().multiplyScalar(.8 + hh(k * 9) * .35), M.LOOF, [0, 99], {}); } }
      if (v > 0 && v < 1) werk.push([...P(0, -Bp / 2 - 1), an + Math.PI / 2, v < .4 ? 'graven' : 'hakken']);
    } else if (S === 'uitkijk') {
      // publiek terras met vergezicht: geplaveid op de cellen, een lage gewitte borstwering aan de kant van het uitzicht (p.hoek),
      // twee banken met de rug naar het dorp en een schaduwboom. Voortgang: vloer (0-.5), borstwering (.5-.85), banken en boom (.85-1)
      const cel = (p.cellen && p.cellen.length ? p.cellen : [p.cel]).filter(c => c != null), y = Math.max(...cel.map(c => gy(W.cx(c), W.cz(c)))), an = p.hoek || 0;
      const fv = Math.min(1, v / .5), fw = Math.max(0, Math.min(1, (v - .5) / .35)), fb = Math.max(0, (v - .85) / .15), plv = KL.steen.clone().lerp(C('#d8ccb4'), .3);
      cel.forEach((c, k) => { if (k / cel.length >= fv) return; const x = W.cx(c), z = W.cz(c); g.prism(Array.from({ length: 6 }, (_, q) => [x + Math.cos((30 + 60 * q) * Math.PI / 180) * 1.76, z + Math.sin((30 + 60 * q) * Math.PI / 180) * 1.76]), gy(x, z) - .6, y + .12, plv.clone().multiplyScalar(.92 + R() * .1), M.PLAVEI, [0, 99], {}); });
      const rr = Math.max(3.2, Math.sqrt(cel.length) * 2.1), na = 9, kalk = KL.kalk.clone().multiplyScalar(.95);
      for (let q = 0; q < Math.ceil(fw * na); q++) { const a0 = an - 1.1 + 2.2 * q / na, a1 = an - 1.1 + 2.2 * (q + 1) / na, A = [mx + Math.cos(a0) * rr, mz + Math.sin(a0) * rr], Bp = [mx + Math.cos(a1) * rr, mz + Math.sin(a1) * rr];
        muurStuk(g, A[0], A[1], Bp[0], Bp[1], 1, .85, .5, p.wit === 0 ? KL.raap : kalk, true, R, p.wit === 0 ? M.DROOG : M.PLEISTER, .2); }
      if (fb > 0) { for (const s2 of [-1, 1]) { const a = an + s2 * .45, bx = mx + Math.cos(a) * (rr - 1.1), bz = mz + Math.sin(a) * (rr - 1.1); g.box(bx, bz, y + .45, y + .55, 1.8, .45, a + Math.PI / 2, KL.hout, M.HOUT, [0, 99]); for (const e of [-.7, .7]) g.box(bx + Math.cos(a + Math.PI / 2) * e, bz + Math.sin(a + Math.PI / 2) * e, y + .1, y + .45, .12, .35, a, KL.hout.clone().multiplyScalar(.8), M.HOUT, [0, 99]); }
        const tx = mx - Math.cos(an) * 1.6, tz = mz - Math.sin(an) * 1.6; balk(g, [tx, y, tz], [tx + .2, y + 2.2, tz], .22, KL.hout.clone().multiplyScalar(.75)); kruin(g, tx + .2, tz, y + 1.9, 2.1 * Math.min(1, fb + .3), C('#6f7a52'), R, 9); }
      if (v > 0 && v < 1) for (let k = 0; k < 2; k++) werk.push([mx + Math.cos(an + k * 2) * 2, mz + Math.sin(an + k * 2) * 2, an, v < .5 ? 'hakken' : 'metselen']);
    } else if ((S === 'watermolen' || S === 'molen') && p.molen !== 'water') {
      // ezelmolen (de molen van het dorp tot het waterrad ontdekt is): een ronde stenen kuip met de ligger- en loopsteen, een staak door
      // het midden en een lange boom waaraan de ezel in een kring loopt; een luifel op vier palen. Voortgang: kring en kuip (0-.4),
      // stenen (.4-.65), staak en boom (.65-.8), luifel (.8-1)
      const y = gy(mx, mz), an = p.hoek || 0, fk = Math.min(1, v / .4), fs = Math.max(0, Math.min(1, (v - .4) / .25)), fb = Math.max(0, Math.min(1, (v - .65) / .15)), fl = Math.max(0, (v - .8) / .2);
      const cel0 = p.cel ?? V.heightAt(W, terr, mx, mz).i, steen = (V.rockCol ? V.rockCol(W.geo[cel0]) : KL.raap.clone()).lerp(C('#c9b48e'), .35), molS = C('#a49c8e');
      if (v > 0) { const kr = Array.from({ length: 18 }, (_, q) => [mx + Math.cos(q * .349) * 3.3, mz + Math.sin(q * .349) * 3.3]); voet(g, kr, y); }   // de vertrapte kring
      const nk = Math.ceil(fk * 14); for (let q = 0; q < nk; q++) { const a = q / 14 * 6.283; g.box(mx + Math.cos(a) * .95, mz + Math.sin(a) * .95, y - .1, y + .7, .5, .38, a + Math.PI / 2, steen.clone().multiplyScalar(.88 + R() * .14), M.DROOG, [0, 99]); }
      if (fs > 0) { g.prism(Array.from({ length: 14 }, (_, q) => [mx + Math.cos(q * .449) * .78, mz + Math.sin(q * .449) * .78]), y + .55, y + .78, molS, M.DROOG, [0, 99], {});
        if (fs > .5) g.prism(Array.from({ length: 14 }, (_, q) => [mx + Math.cos(q * .449) * .72, mz + Math.sin(q * .449) * .72]), y + .8, y + 1.05, molS.clone().multiplyScalar(1.05), M.DROOG, [0, 99], {}); }
      if (fb > 0) { balk(g, [mx, y + .5, mz], [mx, y + 2.6, mz], .16, KL.hout); const L2 = 3.2 * fb; balk(g, [mx, y + 1.25, mz], [mx + Math.cos(an) * L2, y + 1.05, mz + Math.sin(an) * L2], .12, KL.hout); }
      if (fl > 0) { for (const [u, w2] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]) { const x = mx + u * Math.cos(an) - w2 * Math.sin(an), z = mz + u * Math.sin(an) + w2 * Math.cos(an); if (fl > .2) balk(g, [x, y - .1, z], [x, y + 2.5, z], .13, KL.hout); }
        if (fl > .6) g.box(mx, mz, y + 2.5, y + 2.62, 3.8 * Math.min(1, (fl - .6) / .4 + .3), 3.8, an, KL.riet, M.LEEMDAK, [0, 99]); }
      if (v > 0 && v < 1) for (let k = 0; k < 3; k++) werk.push([mx + Math.cos(k * 2.1) * 1.8, mz + Math.sin(k * 2.1) * 1.8, k * 2.1 + Math.PI, v < .65 ? 'metselen' : 'hakken']);
    } else {
      // gebouwen: huis, graanschuur, schuur, stortbak, kalkoven, toren. Een woning (huis, graanschuur, schuur) kan uit meer volumes
      // bestaan (de contour van 1-3 cellen: rij of L), op oude muren staan (p.ruine) en in stadia groeien (p.stadium, zie STADIUM)
      const WON = S === 'huis' || S === 'graanschuur' || S === 'schuur', MX0 = mx, MZ0 = mz, V0 = v;
      const T = { huis: [5.8, 4.7, 2.8], graanschuur: [6, 4.4, 2.7], schuur: [6.4, 4.6, 2.6], stortbak: [4, 3, 1.3], toren: [3.2, 3.2, 7], kalkoven: [3.2, 3.2, 2.6] }[S] || [4, 3.4, 2.6];
      const vols = WON ? volumesVan(p, T) : [null], OUD = WON ? oudeMuren(p) : null, HS = p.bouw === 'houtskelet' || (S === 'schuur' && p.bouw !== 'steen');
      // spel: p.dakvorm 'plat'|'zadel'|'gewelf' + p.dak 'aarde'|'riet'|'pannen'|'steen' (dekking); ouder: p.dak als vorm
      const DEK = p.dakvorm ? ({ steen: 'platen', aarde: 'plat' }[p.dak] || p.dak) : p.dekking;
      const DAK0 = p.dakvorm ? (p.dakvorm === 'zadel' ? (DEK === 'plat' ? 'plat' : 'zadel') : p.dakvorm) : p.gewelf ? 'gewelf' : p.dak || (HS ? 'riet' : S === 'graanschuur' ? 'pannen' : 'plat');
      let Y0 = null;
      vols.forEach((vol, vi) => {
      const eerste = vi === 0; lesEerste = eerste; const stR = WON && p.stadium ? STADIUM[p.stadium] : null; GOP = vol && vol.open ? vol.open : null;
      const v = stR ? Math.min(stR[1], Math.max(stR[0], V0)) : V0, oud = eerste ? OUD : null, H = vol ? (vol.H ?? T[2] * (vol.hf || 1)) : T[2], an = vol ? vol.an : p.hoek || 0, OP = vol && vol.open ? vol.open : null;
      let mx = vol ? vol.mx : MX0, mz = vol ? vol.mz : MZ0, fw = vol ? vol.fw : T[0], fd = vol ? vol.fd : T[1];
      // kern: aansluiten op de buren. Het jongste huis (hoger id) schuift zijn zijde tot tegen de muur van het oudere en gebruikt
      // die als gedeelde muur (geen eigen muur daar); een zijde met een buur heeft geen ramen en geen steiger
      const dicht = [false, false, false, false], geenMuur = [false, false, false, false];
      if (WON && vol && p.zone === 'kern') { const bz = buren(p.id, mx, mz, fw, fd, an, p.buren), ca0 = Math.cos(an), sa0 = Math.sin(an);
        bz.forEach((b, k) => { if (!b) return; dicht[k] = true; if (b.id > p.id || k === 0) return; geenMuur[k] = true; const g2 = Math.min(2.5, b.gap) + .15, nu = [0, 1, 0, -1][k], nw = [-1, 0, 1, 0][k];
          if (nu) fw += g2; else fd += g2; mx += (nu * ca0 - nw * sa0) * g2 / 2; mz += (nu * sa0 + nw * ca0) * g2 / 2; }); }
      const ca = Math.cos(an), sa = Math.sin(an), y = (Y0 ?? (Y0 = gy(mx, mz))) + (vol?.dy || 0), P = (u, w2) => [mx + u * ca - w2 * sa, mz + u * sa + w2 * ca];
      // niet elk huis is een rechthoek (vernaculair: de kavel, de rots, een oude muur sturen het plan): trapezium (de achtergevel
      // breder of smaller, schuin) of een knik in de achtergevel; alleen bij een plat dak, vrijstaand, zonder ruïne. p.vorm dwingt af.
      const vrm = p.vorm && eerste && !dicht.some(Boolean) ? p.vorm : 'recht';   // geen toeval meer (Thomas 21 dec: vorm volgt uit kamers, helling en straat; regels in voorstel)
      const sA = (hh(p.id * 7 + 3) - .5) * 2, sB = (hh(p.id * 11 + 5) - .5) * 2;
      const hoeken = vrm === 'trapezium' && eerste ? [P(-fw / 2, -fd / 2), P(fw / 2, -fd / 2), P(fw / 2 + sA * .9, fd / 2 + sB * .35), P(-fw / 2 - sB * .7, fd / 2)]
        : vrm === 'knik' && eerste ? [P(-fw / 2, -fd / 2), P(fw / 2, -fd / 2), P(fw / 2, fd / 2 - .3 * sA), P(sB * fw * .2, fd / 2 + .75 + .3 * Math.abs(sA)), P(-fw / 2, fd / 2 + .3 * sA)]
        : [P(-fw / 2, -fd / 2), P(fw / 2, -fd / 2), P(fw / 2, fd / 2), P(-fw / 2, fd / 2)];
      const recht = hoeken.length === 4 && vrm !== 'trapezium';
      // de hoeken iets naar buiten (voor dakrand en borstwering)
      const buiten = d => { const cxp = hoeken.reduce((q, h) => q + h[0], 0) / hoeken.length, czp = hoeken.reduce((q, h) => q + h[1], 0) / hoeken.length; return hoeken.map(([x, z]) => { const dx = x - cxp, dz = z - czp, l = Math.hypot(dx, dz) || 1; return [x + dx / l * d, z + dz / l * d]; }); };
      if (uitzet) { for (const [x, z] of hoeken) paal(g, x, z, .6, .07); for (let k = 0; k < hoeken.length; k++) touw(g, hoeken[k], hoeken[(k + 1) % hoeken.length], .45); }
      if (v > 0) voet(g, S === 'kalkoven' ? ring(mx, mz, 2.0) : [P(-fw / 2 - .3, -fd / 2 - .3), P(fw / 2 + .3, -fd / 2 - .3), P(fw / 2 + .3, fd / 2 + .3), P(-fw / 2 - .3, fd / 2 + .3)], y);
      // een kamer op een eigen vloerpeil: een sokkel van breuksteen tot op de grond (op een helling de voorraad of de stal eronder)
      if (OP && v > 0) { const gmin = Math.min(...hoeken.map(([hx, hz]) => gy(hx, hz))); if (gmin < y - .3) g.prism(hoeken, gmin - .25, y - .16, KL.raap.clone().lerp(C('#c4b08a'), .55).multiplyScalar(.9), M.DROOG, [0, 99], {}); }
      const cl = q => Math.max(0, Math.min(1, q)), ffund = WON ? cl(v / .12) : 1, fgeb = WON ? cl((v - .62) / .14) : 0, fdk = WON ? cl((v - .76) / .14) : 0;
      const fm = S === 'kalkoven' ? v : WON ? cl((v - .12) / .5) : Math.min(1, v / .72), fdak = WON ? (v < .62 ? 0 : v < .76 ? fgeb * .45 : .45 + fdk * .55) : Math.max(0, Math.min(1, (v - .72) / .2)), fpl = WON ? cl((v - .9) / .1) : Math.max(0, (v - .92) / .08);
      if (WON && v > 0 && ffund > 0 && fm < .35) fundering(g, hoeken, y, ffund, R, eerste);
      if (S === 'kalkoven') {   // een ronde oven van breuksteen, met een stookgat
        const lagen = Math.ceil(fm * 9); for (let l = 0; l < lagen; l++) for (let k = 0; k < 12; k++) { const a = (k + (l % 2) * .5) / 12 * 6.283; if (k === 0 && l < 4) continue; g.box(mx + Math.cos(a) * 1.5, mz + Math.sin(a) * 1.5, y + l * .29 - .1, y + l * .29 + .27, .8, .5, a + Math.PI / 2, KL.raap.clone().multiplyScalar(.85 + R() * .2), M.DROOG, [0, 99]); }
        if (v > .1 && v < 1) steiger(g, ...P(-1.6, -1.9), ...P(1.6, -1.9), Math.max(.6, fm * 2.6), [-sa, ca].map(q => -q));
      } else {
        const lagen = Math.round(H / .32), nl = Math.ceil(fm * lagen), cel0 = p.cel ?? V.heightAt(W, terr, mx, mz).i, steenLok = (V.rockCol ? V.rockCol(W.geo[cel0]) : KL.raap.clone()).lerp(C('#d2bd96'), .72), wcol = S === 'stortbak' ? KL.steen : (p.bouw === 'leem' || p.afwerking === 'leempleister') ? KL.leem.clone().lerp(C('#c9a982'), .55) : THEMA ? themaSteen(p.id) : steenLok;   // steen van de plek zelf, iets warmer; leem: aardkleurig pleister
        { const lum = steenLok.r * .3 + steenLok.g * .55 + steenLok.b * .15; if (lum < .3 && S !== 'kalkoven') steenLok.lerp(C('#b8a684'), .5); }   // geen zeer donkere muren
        const geoT = W.geo[cel0], st = S === 'huis' && v >= .999 ? huisStand(p, wcol, geoT) : null, panHuis = !!st && st.ups.has('pannendak') && !st.ups.has('verdieping');
        const NEV = new Set(p.neven || []), DAK = panHuis ? 'plat' : !eerste && (NEV.has('gewelf-plat') || NEV.has('pannen-loggia')) && DAK0 !== 'plat' ? 'plat' : !eerste && NEV.has('riet-aanbouw') ? 'riet' : DAK0, deurB = S === 'schuur' ? .2 : .14, oudC = wcol.clone().lerp(C('#a89c84'), .35);
        for (let k = 0; k < hoeken.length; k++) {
          const [ax, az] = hoeken[k], [bx, bz] = hoeken[(k + 1) % hoeken.length], L = Math.hypot(bx - ax, bz - az), a2 = Math.atan2(bz - az, bx - ax), n = Math.max(2, Math.round(L / .65));
          if (geenMuur[k]) continue;   // gedeelde muur: die van de buur
          if (HS) { vakwerk(g, ax, az, bx, bz, y, H, fm, fpl, k === 0 && eerste ? [.5 - deurB * 1.1, .5 + deurB * 1.1] : null, k === 1 && S !== 'schuur' ? [.38, .62] : null, R, ruw); }
          const nlA = HS ? 0 : Math.max(nl, oud ? Math.ceil(oud.max / .32) : 0);
          for (let l = 0; l < nlA; l++) { const yy = y - .2 + l * .32, h = l * .32;
            for (let q = 0; q < n; q++) { const t = (q + .5 + (l % 2) * .3) / n; if (t > 1) continue;
              const deur = OP ? opIn(OP[k], t, h, L) : k === 0 && eerste && S !== 'stortbak' && Math.abs(t - .5) < deurB && h < 2.0, raam = !OP && k === 1 && !dicht[1] && S === 'huis' && Math.abs(t - .5) < .12 && h > 1.1 && h < 1.75;
              if (deur || raam) continue;
              // oude muur (ruïne): grotere, verweerde stenen in een grijzere tint, de breuk getrapt, soms gras of mos op de oude kroon
              const isOud = !!oud && h + .16 < oud.op(k, t); if (!isOud && l >= nl) continue;
              const x = ax + (bx - ax) * t, z = az + (bz - az) * t, dy = (R() - .5) * (isOud ? .7 : ruw) * .08;
              if (isOud) { const kroon = h + .48 >= oud.op(k, t) && l >= nl, kc = kroon && hh(p.id * 7 + k * 31 + q) < .55 ? oudC.clone().lerp(C('#6f7a48'), .45) : oudC.clone().multiplyScalar(.8 + R() * .18);
                g.box(x, z, yy + dy, yy + .33 + dy, L / n * (.8 + R() * .5), .6 + R() * .08, a2 + (R() - .5) * .25, kc, M.DROOG, [0, 99]); continue; }
              g.box(x, z, yy + dy * .4, yy + .32 + dy * .4, L / n * (.94 - ruw * .12 + R() * (.06 + ruw * .12)) * (mortel ? .9 : 1), .55 + (R() - .5) * ruw * .05, a2 + (R() - .5) * (.01 + ruw * .05), wcol.clone().multiplyScalar(.92 + R() * (.06 + ruw * .08)), M.DROOG, [0, 99]); }   // geordende lagen in zandsteenkleur
            if (mortel && l < nl && !HS) { const gat = OP ? null : k === 0 && S !== 'stortbak' && h < 2.0 ? [.36, .64] : k === 1 && S === 'huis' && h > 1.1 && h < 1.75 ? [.38, .62] : null;   // de kalkkern, niet door deur of raam
              for (const [t0, t1] of OP ? stukken(OP[k], h, L) : gat ? [[0, gat[0]], [gat[1], 1]] : [[0, 1]]) { const tm = (t0 + t1) / 2; g.box(ax + (bx - ax) * tm, az + (bz - az) * tm, yy, yy + .31, L * (t1 - t0) - .06, .42, a2, KL.kalk.clone().multiplyScalar(.92), M.PLEISTER, [0, 99]); } } }
          // lateien boven deur en raam
          if (OP && !HS) for (const o of OP[k]) if (nl * .32 > o.h1 + .1) { const x = ax + (bx - ax) * o.t, z = az + (bz - az) * o.t; g.box(x, z, y + o.h1 - .12, y + o.h1 + .08, o.w * 2 + .45, .6, a2, KL.hout, M.HOUT, [0, 99]); }
          if (!OP && k === 0 && eerste && !HS && nl * .32 > 2.1 && S !== 'stortbak') { const [x, z] = P(0, -fd / 2); g.box(x, z, y + 1.85, y + 2.05, S === 'schuur' ? 2.6 : 1.3, .6, an, KL.hout, M.HOUT, [0, 99]); }
          // steiger vanaf ~1,5 m, aan de buitenkant; bij een woning blijft hij staan tot het dak dicht is (ze werken er ook van op het dak)
          if (!HS && !dicht[k] && fm * H > 1.4 && (WON ? v < .9 : fm < 1) && H > 2) { const out = [Math.sin(a2), -Math.cos(a2)]; steiger(g, ax, az, bx, bz, Math.min(fm, 1) * H, out); if (k === 0 && eerste) ladder(g, ax + (bx - ax) * .15 + out[0] * 1.9, az + (bz - az) * .15 + out[1] * 1.9, y, fm * H + 1, a2); }
        }
        if (WON && DAK === 'gewelf') { if (fgeb > 0) {
          // het gewelf ligt met zijn kop naar het dal (Santorini): de as volgt de helling als die duidelijk langs de korte zijde loopt
          const gyP = (u, w2) => { const q = P(u, w2); return gy(q[0], q[1]); }, gU = (gyP(fw / 2, 0) - gyP(-fw / 2, 0)) / fw, gW = (gyP(0, fd / 2) - gyP(0, -fd / 2)) / fd, wit2 = st?.ups.has('witdak') || (st && st.wit > .4) ? 1 : 0;
          if (Math.abs(gW) > Math.abs(gU) * 1.2 && Math.abs(gW) > .06 && fw <= 5.4) tonGewelf(g, (u, w2) => P(-w2, u), y, fd, fw, H, fgeb, fdk, R, wcol, wit2, true, gW > 0 ? -1 : 1);
          else tonGewelf(g, P, y, fw, fd, H, fgeb, fdk, R, wcol, wit2, false, Math.abs(gU) > .04 ? (gU > 0 ? -1 : 1) : 0);
          if (NEV.has('gewelf-terras') && fdk >= 1) {   // mengvorm: de flanken van het gewelf opgevuld tot een plat dakterras met een lage borstwering
            const yK = y + H + Math.min(fw, fd) / 2 * .55 + .18, kc = wit2 ? KL.kalk.clone().multiplyScalar(.96) : wcol.clone().multiplyScalar(.95), mk = wit2 ? M.KALKWIT : M.DROOG;
            g.prism(hoeken, y + H - .05, yK, kc, mk, [0, 99], { topCol: wit2 ? KL.kalk.clone().multiplyScalar(.9) : PAL.dak, topMat: M.LEEMDAK });
            for (let k = 0; k < hoeken.length; k++) { const A = hoeken[k], B = hoeken[(k + 1) % hoeken.length]; g.box((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, yK - .05, yK + .55, Math.hypot(B[0] - A[0], B[1] - A[1]) + .3, .3, Math.atan2(B[1] - A[1], B[0] - A[0]), kc, mk, [0, 99]); } } } }
        else if (WON && (DAK === 'riet' || DAK === 'zadel')) { if (fgeb > 0) { const dek = DAK === 'riet' ? 'riet' : DEK || 'pannen', yN = rietDak(g, P, y, fw, fd, H, fgeb, fdk, R, HS ? KL.leem.clone().lerp(KL.kalk, fpl * .6) : wcol, HS, p.fase === 'klaar' ? (p.ouder ?? .3) : 0, dek, dek === 'platen' ? null : p.dakKleur ? C(p.dakKleur) : null);
            // ronde schouw door het dak, tegen de topgevel, zodra de dekking ligt
            if (S === 'huis' && eerste && fdk >= 1 && !HS) { const lang = fw >= fd, [sx, sz] = lang ? P(fw / 2 - .5, -.35) : P(-.35, fd / 2 - .5); schoorsteen(g, sx, sz, yN - .25, schouwKl(p, st ? st.wit : 0, wcol), R, 1, an); } } }
        else if (fdak > 0 && S !== 'stortbak') {   // dakbalken dwars over de korte zijde, dan riet en leem, of een zadeldak met pannen (schuur)
          const nb = Math.max(1, Math.ceil(fdak * 2.5 * 7)); for (let q = 0; q < Math.min(7, nb); q++) { const u = -fw / 2 + .3 + q * (fw - .6) / 6, A = P(u, -fd / 2 + (WON ? .2 : -.25)), B = P(u, fd / 2 - (WON ? .2 : -.25)); balk(g, [A[0], y + H + .05, A[1]], [B[0], y + H + .05, B[1]], .2, KL.hout); }   // bij een woning blijven de balken binnen de muur
          if (fdak > .45) g.box(mx, mz, y + H + .15, y + H + .25, fw + (WON ? -.15 : .3), fd + (WON ? -.15 : .3), an, KL.riet, M.LEEMDAK, [0, 99]);
          if (fdak > .75) { if (S === 'graanschuur') { const dk = DAK0 === 'riet' || DAK0 === 'plat' ? 'riet' : DAK0 === 'steen' ? 'steen' : 'pannen'; rietDak(g, P, y, fw, fd, H + .25, 1, Math.min(1, (fdak - .75) / .25), R, wcol, HS, p.fase === 'klaar' ? (p.ouder ?? .3) : 0, dk, p.dakKleur ? C(p.dakKleur) : null); }   // met dichte gevels: riet als lessenaarsdak, anders zadel
            else if (!panHuis) { // plat dak van aangestampte leem op balken: de balkkoppen steken uit de gevel, een lage borstwering, een schoorsteen
              // het dakterras in de kleur van het gesteente van de plek (aangestampte aarde en gruis van die steen): nuances tegen de witte muren
              const leem = wcol.clone().lerp(PAL.dak, .3).lerp(KL.leem, .18);
              if (recht) g.box(mx, mz, y + H + .25, y + H + .45, fw - .1, fd - .1, an, leem, M.LEEMDAK, [0, 99]);   // het dakpakket ligt binnen de borstwering: in de gevel zie je het niet
              else g.prism(buiten(-.05), y + H + .25, y + H + .45, leem, M.LEEMDAK, [0, 99], {});
              if (st?.ups.has('tegels') && recht) { const kl = C('#b98a6c'), nu = Math.round((fw - .2) / .5), nw = Math.round((fd - .2) / .5);   // later: terracotta tegels op het terras
                for (let a2 = 0; a2 < nu; a2++) for (let b2 = 0; b2 < nw; b2++) { const [tx, tz] = P(-fw / 2 + .1 + (a2 + .5) * (fw - .2) / nu, -fd / 2 + .1 + (b2 + .5) * (fd - .2) / nw); g.box(tx, tz, y + H + .45, y + H + .48, (fw - .2) / nu - .03, (fd - .2) / nw - .03, an, kl.clone().multiplyScalar(.86 + hh(p.id * 7 + a2 * 31 + b2) * .2), M.LEEMDAK, [0, 99]); } }
              const rnd = buiten(.1), bwH = OP ? (vol.bw ?? .3) : .3, bwC = st && st.wit > .6 ? KL.kalk.clone().multiplyScalar(.96) : wcol.clone().multiplyScalar(.95);
              const bb = eerste ? bovenBuur(p) : null;
              for (let k3 = 0; k3 < rnd.length; k3++) {
                const A = rnd[k3], B = rnd[(k3 + 1) % rnd.length], Lb = Math.hypot(B[0] - A[0], B[1] - A[1]) + .1, ab = Math.atan2(B[1] - A[1], B[0] - A[0]), mxb = (A[0] + B[0]) / 2, mzb = (A[1] + B[1]) / 2;
                if (bb) { const am = Math.atan2(mzb - mz, mxb - mx), d = Math.abs(((am - bb.a) % 6.2832 + 9.4248) % 6.2832 - 3.1416); if (d < .75) { g.box(mxb, mzb, y + H - .05, y + H + .5, Lb, .3, ab, bwC, st && st.wit > .6 ? M.KALKWIT : M.DROOG, [0, 99]); continue; } }   // het voorplein van het hogere huis: open naar boven
                if (!OP) { g.box(mxb, mzb, y + H - .05, y + H + .45 + bwH, Lb, .3, ab, bwC, st && st.wit > .6 ? M.KALKWIT : M.DROOG, [0, 99]); continue; }
                // de borstwering is de opgetrokken muur (30-80 cm); wordt het terras gebruikt, dan nog eens tot ~1 m opgetrokken: de nieuwe
                // steen iets lichter, met een naad; de bovenkant afgerond (pleister)
                g.box(mxb, mzb, y + H - .05, y + H + .45 + bwH, Lb, .3, ab, bwC, st && st.wit > .6 ? M.KALKWIT : M.DROOG, [0, 99]); let top = y + H + .45 + bwH;
                if (vol.extra) { const nc = (st && st.wit > .6 ? KL.kalk : wcol.clone().lerp(KL.kalk, .14).multiplyScalar(1.03)); g.box(mxb, mzb, top, top + vol.extra, Lb - .02, .28, ab, nc, st && st.wit > .6 ? M.KALKWIT : M.DROOG, [0, 99]); top += vol.extra; }
                rondKap(g, A[0] - Math.cos(ab) * .05, A[1] - Math.sin(ab) * .05, B[0] + Math.cos(ab) * .05, B[1] + Math.sin(ab) * .05, top, p.hellingdorp ? .44 : THEMA?.kruin === 'rond' ? .38 : .3, bwC.clone().multiplyScalar(.8), st && st.wit > .6 ? M.KALKWIT : M.DROOG); }
              // geen balkkoppen in de gevel: het dak blijft achter de borstwering (Thomas 21 dec)
              if (!OP && S === 'huis' && eerste && !st?.ups.has('verdieping')) { const [cx2, cz2] = P(fw / 2 - .55, fd / 2 - .5); schoorsteen(g, cx2, cz2, y + H + .45, schouwKl(p, st ? st.wit : 0, wcol), R, .85, an); }
              // trapkop: een klein vertrek op het dak voor de toegang (trap van binnenuit), met een deurtje naar het terras en een eigen dakje
              if (OP && S === 'huis' && st) dakTerras(g, p, { vol, vi, vols, y, fw, fd, H, an, P, hoeken, wcol, st, leem, top: y + H + .45, eerste });
              if (!OP && S === 'huis' && eerste && st && !st.ups.has('verdieping') && (st.ups.has('trapkop') || hh(p.id * 29 + 3) < 0)) { const tu = -fw / 2 + 1.05, tw = fd / 2 - .95, [tx, tz] = P(tu, tw), yt = y + H + .45, ht = 2.05, kc = st.wit > .5 ? KL.kalk.clone().multiplyScalar(.96) : wcol.clone().multiplyScalar(.97);
                g.box(tx, tz, yt - .05, yt + ht, 1.6, 1.5, an, kc, st.wit > .5 ? M.PLEISTER : M.DROOG, [0, 99]); g.box(tx, tz, yt + ht, yt + ht + .16, 1.9, 1.8, an, leem.clone().multiplyScalar(.95), M.LEEMDAK, [0, 99]);
                const [dx2, dz2] = P(tu, tw - .76); g.box(dx2, dz2, yt, yt + 1.7, .7, .06, an, deurVan(p, 3), M.HOUT, [0, 99]); }
            } }
        }
        // af: een houten deur in de opening, een luik voor het raam, een stenen bank naast de deur, gekalkte omlijsting
        if (!eerste && st && st.wit > .4 && !HS) for (let k = 0; k < hoeken.length; k++) gevelLagen(g, hoeken, y, fw, fd, H + .6, k, KL.kalk, R, oud ? oud.gem(k) : .3, 0);
        if (v >= .999 && OP && S === 'huis') { openingenAf(g, p, OP, hoeken, y, wcol, st);
          // gepleisterde hoeken zijn zacht (niet bij elk huis): een afgeronde hoek in kalk over de volle hoogte, ook langs de borstwering
          const rH = p.hellingdorp ? .32 + .3 * Math.min(1, (p.witJaren ?? 8) / 20) : .3;   // hellingdorp: laag op laag kalk maakt hoeken ronder met de jaren
          if (st && st.wit > .55 && (p.hellingdorp || (THEMA ? THEMA.hoek : hh(p.id * 41 + 3) < .55))) hoeken.forEach(([hx, hz], k) => { if (vol.tegen?.[k] || vol.tegen?.[(k + 3) % 4]) return; const top = DAK0 === 'plat' ? y + H + .45 + (vol.bw ?? .3) + (vol.extra || 0) : y + H - .05;
            g.prism(Array.from({ length: 8 }, (_, q) => [hx + Math.cos(q * .785 + .39) * rH, hz + Math.sin(q * .785 + .39) * rH]), y - .05, top + (DAK0 === 'plat' ? .06 : 0), KL.kalk.clone().multiplyScalar(.93), M.KALKWIT, [0, 99], {}); }); }
        // het lint: een gewitte muur van de dichtste hoek naar een ouder buurhuis, met een poortje in het midden (hellingdorp)
        if (v >= .999 && eerste && S === 'huis' && p.hellingdorp) for (const o of lintBuren(p)) {
          let hA = hoeken[0], hd = 1e9; for (const hq of hoeken) { const d = Math.hypot(hq[0] - o.qx, hq[1] - o.qz); if (d < hd) { hd = d; hA = hq; } }
          const ux = (hA[0] - o.qx) / (hd || 1), uz = (hA[1] - o.qz) / (hd || 1), eB = [o.qx + ux * 2.7, o.qz + uz * 2.7], Lw = Math.hypot(eB[0] - hA[0], eB[1] - hA[1]);
          if (Lw < 1.2 || Lw > 7) continue; const wc = KL.kalk.clone().multiplyScalar(.95), mwit = (p.witOud ?? 0) < .7 ? M.KALKWIT : M.PLEISTER;
          if (Lw > 3) { const t0 = .5 - .5 / Lw, t1 = .5 + .5 / Lw, P1 = [hA[0] + (eB[0] - hA[0]) * t0, hA[1] + (eB[1] - hA[1]) * t0], P2 = [hA[0] + (eB[0] - hA[0]) * t1, hA[1] + (eB[1] - hA[1]) * t1];
            muurStuk(g, hA[0], hA[1], P1[0], P1[1], 1, 1.9, .45, wc, true, R, mwit, .1, true); muurStuk(g, P2[0], P2[1], eB[0], eB[1], 1, 1.9, .45, wc, true, R, mwit, .1, true);
            const yP = Math.max(gy(P1[0], P1[1]), gy(P2[0], P2[1])), aw = Math.atan2(eB[1] - hA[1], eB[0] - hA[0]);
            g.box((P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2, yP + 2, yP + 2.35, 1.3, .45, aw, wc, M.KALKWIT, [0, 99], {});   // de latei boven het poortje
            g.box((P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2, yP - .05, yP + 1.95, .9, .06, aw, deurVan(p, 7), M.HOUT, [0, 99], {}); }
          else muurStuk(g, hA[0], hA[1], eB[0], eB[1], 1, 1.9, .45, wc, true, R, mwit, .1, true); }
        if (v >= .999 && S !== 'stortbak' && eerste) { const deurK = deurVan(p);
          if (!OP) { const [x, z] = P(0, -fd / 2 + .12); g.box(x, z, y - .05, y + 1.8, .86, .07, an, deurK, M.HOUT, [0, 99]); const [x2, z2] = P(0, -fd / 2 - .02); g.box(x2, z2, y + 1.8, y + 1.86, 1.15, .12, an, KL.kalk, M.PLEISTER, [0, 99]); g.box(x2, z2, y - .1, y + .04, 1.1, .45, an, KL.steen, M.DROOG, [0, 99]); }
          if (S === 'huis') { if (!OP) { const [x, z] = P(fw / 2 - .1, 0); g.box(x, z, y + 1.15, y + 1.7, .07, .6, an, deurK.clone().multiplyScalar(1.1), M.HOUT, [0, 99]); } const [bx2, bz2] = P(-fw / 2 + .7, -fd / 2 - .45); g.box(bx2, bz2, y - .1, y + .42, 1.2, .42, an, wcol.clone().multiplyScalar(.9), M.DROOG, [0, 99]); g.box(bx2, bz2, y + .42, y + .48, 1.25, .48, an, KL.steen, M.DROOG, [0, 99]); }
          if (st) huisMeer(g, p, { dak: DAK, y, fw, fd, H, an, P, hoeken, wcol, st, geoT, dicht, zone: p.zone, oudPlint: OUD ? OUD.maxGem - .05 : null, plan: !!OP, bw: OP ? (vol.bw ?? .3) + (vol.extra || 0) : null });
          if (st && OP) { woningErf(g, p, { vols, y0: Y0, wcol, st, R }); }
          if (S === 'graanschuur') for (const u of [-fw / 2 - .25, fw / 2 + .25]) { const [x, z] = P(u, -fd / 2 + .6); g.box(x, z, y - .1, y + H * .7, .5, .7, an, wcol.clone().multiplyScalar(.9), M.DROOG, [0, 99]); }   // steunberen
        }
        if (NEV.has('stenen-sokkel') && (HS || p.bouw === 'leem') && fm > .1) g.prism(hoeken.map(([hx, hz]) => [mx + (hx - mx) * 1.04, mz + (hz - mz) * 1.04]), y - .3, y + .75, steenLok.clone().multiplyScalar(.92), M.DROOG, [0, 99], {});   // mengvorm: een stenen sokkel houdt de voet droog
        if (fpl > 0 && p.afwerking !== 'naakt' && !(NEV.has('naakt-stal') && !eerste) && (p.kunde == null || ri === 'pleister')) {   // bouwkeuze 'naakt': de steen blijft zichtbaar
          const leemP = p.afwerking === 'leempleister', plK = leemP ? KL.leem.clone().lerp(C('#c9a982'), .5) : null;   // pleister: de muren worden laag na laag gepleisterd (alleen wie pleisteren kent; zonder kunde-gegeven zoals vroeger); kalk = gemetseld met zichtbare voegen
          const ph = (S === 'stortbak' ? H : H) * fpl;
          if (HS) {} else if (S === 'huis') for (let k = 0; k < hoeken.length; k++) gevelLagen(g, hoeken, y, fw, fd, H, k, plK || (ri === 'pleister' && ku < .6 ? KL.leem.clone().lerp(KL.kalk, .45) : KL.kalk), R, oud ? oud.gem(k) : -.1, 0, ph);   // op een ruïne blijven de oude lagen zichtbaar   // deur en raam blijven open
          else for (let k = 0; k < hoeken.length; k++) { const [ax, az] = hoeken[k], [bx, bz] = hoeken[(k + 1) % hoeken.length], a2 = Math.atan2(bz - az, bx - ax), out = [Math.sin(a2), -Math.cos(a2)]; g.box((ax + bx) / 2 + out[0] * .3, (az + bz) / 2 + out[1] * .3, y - .1, y + ph, Math.hypot(bx - ax, bz - az) + .62, .04, a2, plK || (ri === 'pleister' && ku < .6 ? KL.leem.clone().lerp(KL.kalk, .45) : KL.kalk), M.KALKWIT, [0, 99]); }
        }
      }
      if (eerste && v > 0 && v < 1) for (let k = 0; k < (p.werkers ?? 3); k++) { const [ax, az] = hoeken[k % 4], [bx, bz] = hoeken[(k + 1) % 4], a2 = Math.atan2(bz - az, bx - ax), out = [Math.sin(a2), -Math.cos(a2)]; werk.push([(ax + bx) / 2 + out[0] * 1.2, (az + bz) / 2 + out[1] * 1.2, a2 - Math.PI / 2, v > .72 && v < .92 ? 'hakken' : 'metselen']); }
      });
    }
    if (fase === 'uitzetten' && !werk.length) werk.push([mx + 1.5, mz + 1.5, 0, 'graven']);
    // bouwrituelen (gebouwen met een dak): bij de eerste steen staan de buren rond de hoek, met brood en een kruik wijn op de steen;
    // als het dak dicht is, komt er een groene tak met linten op de nok (de krans), tot het spel krans: false zet of het huis afhaalt
    const RIT = { huis: 1, graanschuur: 1, schuur: 1, smidse: 1, kalkoven: 0, toren: 1, windmolen: 1, stortbak: 0 };
    if (RIT[S] && p.cel != null && (p.ritueel ?? true)) { const y0 = gy(mx, mz), an0 = p.hoek || 0;
      if ((fase === 'bouwen' && v < .06) || p.ritueel === 'eerste steen') { const hx = mx + Math.cos(an0) * 2.2 - Math.sin(an0) * -1.6, hz = mz + Math.sin(an0) * 2.2 + Math.cos(an0) * -1.6, hy = gy(hx, hz);
        g.box(hx, hz, hy - .1, hy + .35, .6, .45, an0, KL.steen.clone().multiplyScalar(1.05), M.DROOG, [0, 99]);
        g.prism(Array.from({ length: 8 }, (_, q) => [hx + .12 + Math.cos(q * .785) * .1, hz + Math.sin(q * .785) * .1]), hy + .35, hy + .62, C('#b0643c'), M.HOUT, [0, 99], {});
        g.prism(Array.from({ length: 8 }, (_, q) => [hx - .14 + Math.cos(q * .785) * .13, hz + Math.sin(q * .785) * .13]), hy + .35, hy + .44, C('#c89a5a'), M.HOUT, [0, 99], {});
        for (let k = 0; k < 4; k++) { const a = k * 1.5 + .4; werk.unshift([hx + Math.cos(a) * 1.5, hz + Math.sin(a) * 1.5, a + Math.PI, 'praten']); } }
      const hDak = { huis: 3.4, schuur: 5.2, graanschuur: 4.8, smidse: 3.3, toren: 7.4, windmolen: 7.9 }[S] + (S === 'huis' && (p.upgrades || []).includes('verdieping') ? 2.7 : 0) + ((S === 'huis' || S === 'graanschuur') && (p.dak === 'riet' || p.bouw === 'houtskelet') ? 2.1 : (S === 'huis' && (p.dak === 'zadel' || p.dakvorm === 'zadel')) ? 1.5 : 0);
      if (v >= .93 && (fase !== 'klaar' || p.krans)) { const kx = mx, kz = mz, ky = y0 + hDak, tak = C('#5f7a3a');
        g.box(kx, kz, ky - .3, ky + 1.1, .06, .06, 0, KL.hout, M.HOUT, [0, 99]);
        for (let k = 0; k < 7; k++) { const a = k * .9, r = .25 + (k % 3) * .08; g.box(kx + Math.cos(a) * r * .6, kz + Math.sin(a) * r * .6, ky + .55 + k * .07, ky + .75 + k * .07, .3, .12, a, tak.clone().multiplyScalar(.85 + (k % 3) * .12), M.LOOF, [0, 99]); }
        for (let k = 0; k < 3; k++) { const a = k * 2.1 + .3, col = C(['#c8283a', '#e8d070', '#3f6f8f'][k]); g.box(kx + Math.cos(a) * .12, kz + Math.sin(a) * .12, ky + .35, ky + 1.0, .03, .08, a, col, M.HOUT, [0, 99]); } } }
    return { geo: g.geometry(), werk, werf: werfXZ, gloed: gloedPlek };
  }

  /* ---------- het huis groeit en krijgt de stand van het dorp ----------
     Op een afgewerkt huis (fase 'klaar') leest de wereld uit het plan:
       wit: 0..1 hoeveel er gewit is (eerst de voorgevel, dan de zijgevels, de achtergevel het laatst; de plint blijft vaak steen);
            op zwart gesteente (basalt) is een woning altijd grotendeels gewit, zeer donkere tinten komen niet voor
       upgrades: ['pannendak', 'luiken', 'pergola', 'dakgoot', 'verdieping', 'mozaiek', 'oven', 'kruiken', 'duiventil', 'tegels' (terracotta op het dakterras), 'witdak' (tongewelf gewit)]
       groei: 0..5 generaties: 1 aanbouw, 2 muurtje rond het erf met een boom, 3 bovenverdieping met buitentrap, 4 loggia, 5 moestuin
       karakter: 'netjes' | 'slordig' (anders vast per huis): netjes = strakke kalk, kruiken op een rij; slordig = houtstapel, ladder, hoop stenen
     De plot die een huis op termijn nodig heeft: api.bouwplaats.plot(p) (cellen), zodat het spel die ruimte vrijhoudt. */
  const VERF = ['#3f6f8f', '#4f7a5a', '#8a3a2e', '#c9a23a', '#5f8fa6', '#6a4f7a'].map(C);
  // deur en luiken in het palet van het dorp (p.deurKleur, gezet als het gezin geverfd heeft); anders onbehandeld hout
  const deurVan = (p, n = 4) => p.deurKleur ? C(p.deurKleur).multiplyScalar(.92) : C(['#6b4a30', '#4f5e6e', '#6e5a3a', '#5a6a4a'][Math.floor(hh(p.id * 13) * n)]);
  const verfVan = p => p.deurKleur ? C(p.deurKleur) : VERF[Math.floor(hh(p.id * 13 + 7) * VERF.length)];
  const KLEI = { 0: C('#b4583a'), 1: C('#9a4a34'), 2: C('#c58a4e'), 3: C('#b8693e') };
  function huisStand(p, wcol, geoT) {
    const ups = new Set(p.upgrades || []), groei = Math.max(0, Math.min(5, p.groei | 0));
    if (groei >= 3) ups.add('verdieping');
    if (PLAN.get(p.id)?.vols[0]?.boven) ups.add('verdieping');
    if ((p.lagenMax ?? 2) < 2) ups.delete('verdieping');   // spel: o.lagenMax (rand 1 laag met zolder)
    const kar = p.karakter || (hh(p.id * 97 + 5) < .5 ? 'netjes' : 'slordig');
    let wit = Math.max(0, Math.min(1, p.wit ?? 0));
    const lum = wcol.r * .3 + wcol.g * .55 + wcol.b * .15;
    // dorpsthema, kalk als vast patroon (niet alles of niets): in een kalkend dorp is de kern gewit; aan de rand is minstens de voorgevel
    // gewit en blijft de lokale steen op flanken en achterkant zichtbaar, met dezelfde gewitte muurkruin als de rest. Een stenen dorp toont zijn steen.
    if (THEMA && p.afwerking !== 'naakt') wit = THEMA.wit > .4 ? (p.zone === 'rand' ? Math.max(wit, .3) : Math.max(wit, .8)) : Math.min(wit, .1);
    if (THEMA ? THEMA.donker === 'kalk' && p.afwerking !== 'naakt' : (geoT === 1 || lum < .16) && p.afwerking !== 'naakt') wit = Math.max(wit, .85);   // zwart gesteente wordt gewit, tenzij het dorp koos voor naakte steen
    return { ups, groei, kar, wit };
  }
  // een kalklaag op een stuk gevel: van hoek k naar k+1, tussen de fracties t0..t1 en de hoogtes h0..h1 boven de vloer
  function laagOp(g, hoeken, y, k, t0, t1, h0, h1, col, R, rafel = 0) {
    if (h1 <= h0 + .01) return; const [ax, az] = hoeken[k], [bx, bz] = hoeken[(k + 1) % hoeken.length], L = Math.hypot(bx - ax, bz - az), a2 = Math.atan2(bz - az, bx - ax), out = [Math.sin(a2), -Math.cos(a2)];
    const u0 = t0 * L - (t0 <= 0 ? .31 : 0), u1 = t1 * L + (t1 >= 1 ? .31 : 0);
    if (!rafel) { const um = (u0 + u1) / 2; g.box(ax + Math.cos(a2) * um + out[0] * .3, az + Math.sin(a2) * um + out[1] * .3, y + h0, y + h1, u1 - u0, .04, a2, col, M.KALKWIT, [0, 99]); return; }
    // slordig of half: de kalk in stroken met een rafelige onderrand
    const n = Math.max(2, Math.round((u1 - u0) / .7));
    for (let q = 0; q < n; q++) { const ua = u0 + (u1 - u0) * q / n, ub = u0 + (u1 - u0) * (q + 1) / n, um = (ua + ub) / 2, hb = h0 + R() * rafel;
      g.box(ax + Math.cos(a2) * um + out[0] * .3, az + Math.sin(a2) * um + out[1] * .3, y + hb, y + h1 - R() * rafel * .3, ub - ua + .02, .04, a2, col.clone().multiplyScalar(.97 + R() * .05), M.KALKWIT, [0, 99]); }
  }
  // de gevels zonder deur en raam: voorgevel (0) met deur in het midden, rechter zijgevel (1) met raam
  let GOP = null;   // de openingen van het volume dat nu getekend wordt (woningen met een plan)
  function gevelLagen(g, hoeken, y, fw, fd, H, k, col, R, h0 = -.1, rafel = 0, hTop = H) {
    if (GOP) { const [ax, az] = hoeken[k], [bx, bz] = hoeken[(k + 1) % hoeken.length], L = Math.hypot(bx - ax, bz - az) || 1, os = (GOP[k] || []).map(o => [o.t - o.w / L, o.t + o.w / L, o]).sort((a, b) => a[0] - b[0]); let t = 0;
      for (const [a, b, o] of os) { if (a > t) laagOp(g, hoeken, y, k, t, a, h0, hTop, col, R, rafel); if (o.h0 > h0) laagOp(g, hoeken, y, k, a, b, h0, o.h0, col, R, rafel); laagOp(g, hoeken, y, k, a, b, o.h1, hTop, col, R, 0); t = Math.max(t, b); }
      if (t < 1) laagOp(g, hoeken, y, k, t, 1, h0, hTop, col, R, rafel); return; }
    if (k === 0) { const d = .5 / fw; laagOp(g, hoeken, y, 0, 0, .5 - d, h0, hTop, col, R, rafel); laagOp(g, hoeken, y, 0, .5 + d, 1, h0, hTop, col, R, rafel); laagOp(g, hoeken, y, 0, .5 - d, .5 + d, 1.9, hTop, col, R, 0); }
    else if (k === 1) { const d = .62 / fd; laagOp(g, hoeken, y, 1, 0, .5 - d, h0, hTop, col, R, rafel); laagOp(g, hoeken, y, 1, .5 + d, 1, h0, hTop, col, R, rafel); laagOp(g, hoeken, y, 1, .5 - d, .5 + d, h0, 1.1, col, R, rafel); laagOp(g, hoeken, y, 1, .5 - d, .5 + d, 1.75, hTop, col, R, 0); }
    else laagOp(g, hoeken, y, k, 0, 1, h0, hTop, col, R, rafel);
  }
  // een laag schilddak van pannen over een rechthoek (breedte bw langs u, diepte bd), met overstek, rijen pannen en een nok
  function pannenDak(g, P2, y0, bw, bd, col, R) {
    if (bw < bd) return pannenDak(g, (u, w2) => P2(-w2, u), y0, bd, bw, col, R);
    const o = .35, hw = bw / 2 + o, hd = bd / 2 + o, rise = hd * .4, nk = Math.max(0, hw - hd), top = y0 + rise;
    const A = P2(-hw, -hd), B = P2(hw, -hd), Cc = P2(hw, hd), D = P2(-hw, hd), E = P2(-nk, 0), F = P2(nk, 0);
    const v3 = (q, yy) => [q[0], yy, q[1]], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const strook = (a, b, e, f, n) => { for (let s = 0; s < n; s++) { const t0 = s / n, t1 = (s + 1) / n, c = col.clone().multiplyScalar(.86 + R() * .2 - (s % 2) * .05);
      g.quad(v3(mix(a, e, t0), y0 + rise * t0), v3(mix(b, f, t0), y0 + rise * t0), v3(mix(b, f, t1), y0 + rise * t1), v3(mix(a, e, t1), y0 + rise * t1), c, M.LEEMDAK, [0, 99], c, y0); } };
    g.ref = [(A[0] + Cc[0]) / 2, y0 - 2, (A[1] + Cc[1]) / 2];
    strook(A, B, E, F, 6); strook(Cc, D, F, E, 6);
    for (let s = 0; s < 6; s++) { const t0 = s / 6, t1 = (s + 1) / 6, c = col.clone().multiplyScalar(.84 + R() * .2);
      g.tri(v3(mix(B, F, t0), y0 + rise * t0), v3(mix(Cc, F, t0), y0 + rise * t0), v3(mix(Cc, F, t1), y0 + rise * t1), c, M.LEEMDAK, [0, 99], c, y0); if (t1 < 1) g.tri(v3(mix(B, F, t0), y0 + rise * t0), v3(mix(Cc, F, t1), y0 + rise * t1), v3(mix(B, F, t1), y0 + rise * t1), c, M.LEEMDAK, [0, 99], c, y0);
      g.tri(v3(mix(D, E, t0), y0 + rise * t0), v3(mix(A, E, t0), y0 + rise * t0), v3(mix(A, E, t1), y0 + rise * t1), c, M.LEEMDAK, [0, 99], c, y0); if (t1 < 1) g.tri(v3(mix(D, E, t0), y0 + rise * t0), v3(mix(A, E, t1), y0 + rise * t1), v3(mix(D, E, t1), y0 + rise * t1), c, M.LEEMDAK, [0, 99], c, y0); }
    g.ref = null;
    if (nk > .05) balk(g, [E[0], top + .06, E[1]], [F[0], top + .06, F[1]], .2, col.clone().multiplyScalar(.8), M.LEEMDAK);
    return top;
  }
  const kruikJe = (g, x, z, y, s, R) => { const r = .16 * s, h = .34 * s, klei = C('#b0643c').multiplyScalar(.85 + R() * .25);
    g.prism(Array.from({ length: 8 }, (_, k) => [x + Math.cos(k * .785) * r, z + Math.sin(k * .785) * r]), y - .02, y + h, klei, M.HOUT, [0, 99], {});
    const bl = C(['#c8283a', '#e0607a', '#f0ece0', '#d84a2a'][Math.floor(R() * 4)]), gr = C('#4f6e34');
    for (let k = 0; k < 5; k++) { const a = k * 1.25 + R(), d = R() * r; g.box(x + Math.cos(a) * d, z + Math.sin(a) * d, y + h, y + h + .16 * s + R() * .1, .14 * s, .14 * s, a, gr.clone().multiplyScalar(.85 + R() * .3), M.HOUT, [0, 99]);
      if (k % 2 === 0) g.box(x + Math.cos(a) * d, z + Math.sin(a) * d, y + h + .16 * s, y + h + .24 * s, .1 * s, .1 * s, a, bl, M.HOUT, [0, 99]); } };
  const kruin = (g, x, z, y, r, col, R, n = 7) => { for (let k = 0; k < n; k++) { const a = R() * 6.28, d = R() * r * .55, s = r * (.45 + R() * .35);
    g.prism(Array.from({ length: 6 }, (_, q) => [x + Math.cos(a) * d + Math.cos(q * 1.047) * s, z + Math.sin(a) * d + Math.sin(q * 1.047) * s]), y + R() * r * .5, y + r * .5 + R() * r * .6, col.clone().multiplyScalar(.82 + R() * .3), M.LOOF, [0, 99], {}); } };
  function huisMeer(g, p, c) {
    const { y, fw, fd, H, an, P, hoeken, wcol, st } = c, { ups, groei, kar, wit } = st;
    let a0 = (p.id * 7919 + 101) >>> 0; const R = () => { a0 = a0 + 0x6D2B79F5 | 0; let t = Math.imul(a0 ^ a0 >>> 15, 1 | a0); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const kalk = KL.kalk.clone().multiplyScalar(kar === 'netjes' ? 1 : .97).lerp(C('#c9c1b1'), Math.min(1, p.witOud ?? .1) * .45), verf   /* p.witOud 0 = pas gewit .. 1 = jaren niet meer: de kalk wordt grauw tot de bewoners opnieuw witten */ = verfVan(p), slordig = kar === 'slordig';
    const geoT = c.geoT, klei = (KLEI[geoT] || KLEI[0]).clone(), dakY = y + H + .25;
    const P3 = (u, w2, yy) => { const q = P(u, w2); return [q[0], yy, q[1]]; };
    // gewit: eerst de voorgevel, dan de zijgevels, de achtergevel het laatst; tot onder of met een stenen plint
    if (wit > 0) { const orde = hoeken.length === 5 ? [0, 1, 4, 2, 3] : [0, 1, 3, 2], n = wit >= .95 ? orde.length : Math.max(1, Math.round(wit * orde.length)), plint = Math.max(THEMA ? (THEMA.plint || -.1) : wit < .9 || hh(p.id * 3) < .4 ? .3 + hh(p.id * 5) * .25 : -.1, c.oudPlint ?? -1);
      const hT = c.dak && c.dak !== 'plat' ? H - .02 : ups.has('pannendak') && !ups.has('verdieping') ? H + .28 : H + .62 + (c.bw ? c.bw - .17 : 0);   // hellend dak of gewelf: geen opstand; plat: tot op de borstwering for (let q = 0; q < n; q++) gevelLagen(g, hoeken, y, fw, fd, hT, orde[q], kalk, R, plint, slordig || (wit < .6 && q === n - 1) ? .5 : 0);
      if ((wit > .6 || THEMA?.wit > .4) && !ups.has('pannendak') && !c.plan) { /* de borstwering ook gewit (dorpsthema: ook bij een half gewit huis) */ const s = .05; for (let k = 0; k < hoeken.length; k++) laagOp(g, hoeken, y, k, 0, 1, H + .42, H + .66 + s, kalk, R); } }
    else { // ongewit: alleen een kalkrand rond deur en raam (vanaf de eerste generatie)
      const [x2, z2] = P(0, -fd / 2 - .3); g.box(x2, z2, y + 1.84, y + 2.02, 1.3, .05, an, kalk, M.PLEISTER, [0, 99]); }
    // deur en luiken in kleur
    if (ups.has('luiken') && !c.plan) { const [x, z] = P(0, -fd / 2 + .1); g.box(x, z, y - .02, y + 1.82, .88, .08, an, verf, M.HOUT, [0, 99]);
      for (const s of [-1, 1]) { const [lx, lz] = P(fw / 2 + .2, s * .58); g.box(lx, lz, y + 1.08, y + 1.78, .06, .34, an + s * .35, verf.clone().multiplyScalar(1.05), M.HOUT, [0, 99]); }
      const [bx, bz] = P(fw / 2 + .28, 0); g.box(bx, bz, y + 1.04, y + 1.1, .14, 1.3, an, kalk, M.PLEISTER, [0, 99]); }   // vensterbank
    // aanbouw (generatie 1): een lager vertrek tegen de linker zijgevel
    if (groei >= 1 && !c.dicht?.[3] && !c.plan) { const u0 = -fw / 2 - 2.7, u1 = -fw / 2 - .02, w0 = -fd / 2 + .4, w1 = fd / 2 - .2, h2 = 2.25, um = (u0 + u1) / 2, wm = (w0 + w1) / 2, [ax, az] = P(um, wm);
      voet(g, [P(u0 - .2, w0 - .2), P(u1, w0 - .2), P(u1, w1 + .2), P(u0 - .2, w1 + .2)], y);
      for (const [A, B] of [[[u0, w0], [u1, w0]], [[u0, w1], [u0, w0]], [[u1, w1], [u0, w1]]]) { const a = P(...A), b = P(...B); muurStuk(g, a[0], a[1], b[0], b[1], 1, h2, .5, wcol, false, R, M.DROOG, slordig ? .55 : .3); }
      const [dx, dz] = P(um, w0 - .02); g.box(dx, dz, y - .05, y + 1.65, .8, .08, an, ups.has('luiken') ? verf : KL.hout, M.HOUT, [0, 99]);
      g.box(ax, az, y + h2 - .1, y + h2 + .12, u1 - u0 + .4, w1 - w0 + .4, an, PAL.dak.clone().lerp(KL.leem, .55).multiplyScalar(.97), M.LEEMDAK, [0, 99]);
      if (wit > .5) laagOp(g, [P(u0, w0), P(u1, w0), P(u1, w1), P(u0, w1)], y, 0, 0, 1, .3, h2 - .1, kalk, R, slordig ? .4 : 0); }
    // erfmuurtje met een boom (generatie 2): een laag muurtje rond het voorerf, met een opening voor de deur
    // rand: altijd een ruim erf met tuinmuur (Thomas: voldoende grote tuinen); kern: geen voorerf, de gevel staat aan straat of plein
    if ((groei >= 2 && c.zone !== 'kern') || c.zone === 'rand') { const w0 = -fd / 2 - (c.zone === 'rand' ? (p.erfDiep ?? 6.5) : 5), u0 = -fw / 2 - (groei >= 1 ? 2.9 : 1.2), u1 = fw / 2 + 1.4, h2 = slordig ? .9 : 1.05, col = wit > .7 && !slordig ? kalk.clone().multiplyScalar(.97) : wcol;
      const seg = [[[u0, -fd / 2 + .2], [u0, w0]], [[u0, w0], [-.9, w0]], [[.9, w0], [u1, w0]], [[u1, w0], [u1, -fd / 2 + .2]]];
      for (const [A, B] of seg) { const a = P(...A), b = P(...B); muurStuk(g, a[0], a[1], b[0], b[1], slordig ? .85 + R() * .15 : 1, h2, .45, col, !slordig, R, M.DROOG, slordig ? .6 : .25); }
      const [tx, tz] = P(u1 - 1.3, w0 + 1.4), ty = gy(tx, tz), boomS = ['vijg', 'citroen', 'granaat'][Math.floor(hh(p.id * 17) * 3)];
      balk(g, [tx, ty - .1, tz], [tx + .2, ty + 1.5, tz + .1], .18, KL.hout.clone().multiplyScalar(.8));
      kruin(g, tx + .2, tz + .1, ty + 1.2, boomS === 'vijg' ? 1.6 : 1.1, C(boomS === 'vijg' ? '#76825a' : boomS === 'citroen' ? '#5c6e48' : '#6b7650'), R, 8);
      if (boomS !== 'vijg') for (let k = 0; k < 7; k++) { const a = R() * 6.28, d = R() * .9; g.box(tx + .2 + Math.cos(a) * d, tz + .1 + Math.sin(a) * d, ty + 1.5 + R() * .9, ty + 1.62 + R() * .9, .12, .12, a, C(boomS === 'citroen' ? '#e2c23a' : '#a8322a'), M.HOUT, [0, 99]); } }
    // erf van het spel (p.erf = vrije buurcellen): een moestuin in bedden, een fruitboom, hier en daar een kruik; nooit op elke cel
    if (Array.isArray(p.erf)) p.erf.slice(0, 6).forEach((ec, k) => { const ex = W.cx(ec), ez = W.cz(ec), ey = gy(ex, ez), t = (p.id * 3 + k) % 4, a = an + (k % 2) * .2;
      if (t === 0) { const boomS = ['vijg', 'citroen', 'granaat', 'olijf'][Math.floor(hh(p.id * 7 + k) * 4)]; balk(g, [ex, ey - .1, ez], [ex + .15, ey + 1.4, ez + .1], .16, KL.hout.clone().multiplyScalar(.8)); kruin(g, ex + .15, ez + .1, ey + 1.1, boomS === 'vijg' ? 1.5 : 1.1, C(boomS === 'olijf' ? '#7d8466' : boomS === 'vijg' ? '#76825a' : '#5f7048'), R, 7); }
      else if (t === 1) { for (let b = -1; b <= 1; b++) { const ox = -Math.sin(a) * b * .8, oz = Math.cos(a) * b * .8; g.box(ex + ox, ez + oz, ey - .05, ey + .14, 2.2, .55, a, C('#6e4f36'), M.AKKER, [0, 99]);
          for (let q = 0; q < 4; q++) { const u = (q - 1.5) * .5, px = ex + ox + Math.cos(a) * u, pz = ez + oz + Math.sin(a) * u; g.box(px, pz, ey + .14, ey + .34 + hh(q + b + k) * .15, .26, .26, R() * 3, C(['#5f7a3c', '#7a8a44', '#4f6a3a'][q % 3]), M.LOOF, [0, 99]); } } }
      else if (t === 2 && !slordig) kruikJe(g, ex, ez, ey, 1.4, R); });
        // bovenverdieping met buitentrap (generatie 3 of upgrade), loggia (generatie 4)
    let bovenTop = 0;
    if (ups.has('verdieping')) { const u0 = 0, u1 = fw / 2, w0 = -fd / 2, w1 = fd / 2, yb = dakY + .2, h2 = 2.5, Hk = [P(u0, w0), P(u1, w0), P(u1, w1), P(u0, w1)], loggia = groei >= 4;
      const HSb = (p.neven || []).includes('houtskelet-boven');   // mengvorm: een lichte verdieping in houtskelet op de stenen benedenverdieping
      for (let k = 0; k < 4; k++) { const a = Hk[k], b = Hk[(k + 1) % 4]; if (loggia && k === 0) continue;
        if (HSb) { vakwerk(g, a[0], a[1], b[0], b[1], yb - .42, h2 + .42, 1, (p.afwerking === 'kalkwit' ? .9 : .3), k === 3 ? [.3, .6] : null, k === 1 ? [.38, .62] : null, R, .3, true); continue; }
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), a2 = Math.atan2(b[1] - a[1], b[0] - a[0]), nl = Math.round(h2 / .32), n = Math.max(2, Math.round(L / .65));
        for (let l = 0; l < nl; l++) for (let q = 0; q < n; q++) { const t = (q + .5 + (l % 2) * .3) / n; if (t > 1) continue; if (k === 3 && Math.abs(t - .45) < .16 && l * .32 < 1.9) continue;   // deur naar het dakterras
          if (k === 1 && Math.abs(t - .5) < .12 && l * .32 > 1 && l * .32 < 1.7) continue;
          g.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, yb + l * .32 - .1, yb + l * .32 + .22, L / n * .96, .45, a2, wcol.clone().multiplyScalar(.88 + R() * .14), M.DROOG, [0, 99]); } }
      if (loggia) { for (const u of [u0 + .25, (u0 + u1) / 2, u1 - .25]) { const [x, z] = P(u, w0 + .2); g.box(x, z, yb - .1, yb + h2 - .45, .32, .32, an, wit > .4 ? kalk : wcol, M.PLEISTER, [0, 99]); }
        const [x, z] = P((u0 + u1) / 2, w0 + .2); g.box(x, z, yb + h2 - .45, yb + h2 + .02, u1 - u0 + .2, .4, an, wit > .4 ? kalk : wcol, M.PLEISTER, [0, 99]);
        const [rx, rz] = P((u0 + u1) / 2, w0 + .25); g.box(rx, rz, yb + .7, yb + .8, u1 - u0 - .3, .08, an, KL.hout, M.HOUT, [0, 99]); }
      if (wit > .3) for (const k of loggia ? [1, 2, 3] : [0, 1, 2, 3]) laagOp(g, Hk, yb - .1, k, 0, 1, 0, h2 + .1, kalk, R, slordig ? .3 : 0);
      if (ups.has('luiken')) for (const s of [-1, 1]) { const [lx, lz] = P(u1 + .2, s * .55); g.box(lx, lz, yb + 1.05, yb + 1.7, .06, .32, an + s * .35, verf, M.HOUT, [0, 99]); }
      const [cx2, cz2] = P((u0 + u1) / 2, 0); g.box(cx2, cz2, yb + h2 - .1, yb + h2 + .12, u1 - u0 + .35, fd + .35, an, PAL.dak.clone().lerp(KL.leem, .55), M.LEEMDAK, [0, 99]);
      bovenTop = yb + h2 + .12;
      if (ups.has('pannendak')) bovenTop = pannenDak(g, (u, w2) => P((u0 + u1) / 2 + u, w2), yb + h2 + .1, u1 - u0, fd, klei, R);
      else for (let k = 0; k < 4; k++) { const a = Hk[k], b = Hk[(k + 1) % 4]; g.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, yb + h2 + .1, yb + h2 + .35, Math.hypot(b[0] - a[0], b[1] - a[1]) + .3, .18, Math.atan2(b[1] - a[1], b[0] - a[0]), wit > .3 ? kalk : wcol, M.DROOG, [0, 99]); }
      // buitentrap langs de rechter... linker zijgevel naar het dakterras (of langs de voorgevel als er een aanbouw staat)
      const nT = 10, lijnT = groei >= 1 ? [[-fw / 2 + .4, fd / 2 + .55], [-.3, fd / 2 + .55]] : [[-fw / 2 - .55, fd / 2 - .3], [-fw / 2 - .55, -fd / 2 + .6]];
      for (let s = 0; s < nT; s++) { const t = (s + .5) / nT, u = lijnT[0][0] + (lijnT[1][0] - lijnT[0][0]) * t, w2 = lijnT[0][1] + (lijnT[1][1] - lijnT[0][1]) * t, [x, z] = P(u, w2), yy = y + (s + 1) * (H + .45) / nT, L = Math.hypot(lijnT[1][0] - lijnT[0][0], lijnT[1][1] - lijnT[0][1]) / nT;
        g.box(x, z, y - .1, yy, L + .02, .8, an + (groei >= 1 ? 0 : Math.PI / 2), wit > .5 ? kalk.clone().multiplyScalar(.95) : wcol.clone().multiplyScalar(.95), M.DROOG, [0, 99]); } }
    // pannendak op het huis zelf (zonder verdieping) of op het lage deel naast de verdieping blijft een dakterras
    if (ups.has('pannendak') && !ups.has('verdieping')) pannenDak(g, (u, w2) => P(u, w2), y + H + .3, fw, fd, klei, R);
    // pergola met een druif voor de deur: vier palen, liggers vanaf de gevel, latten, een kronkelende stam en een losse bladerkap
    if (ups.has('pergola')) { const w0 = -fd / 2 - .3, w1 = -fd / 2 - 2.9, hP = 2.35, hout = KL.hout.clone().multiplyScalar(slordig ? .85 : 1);
      for (const u of [-1.6, 1.6]) { const [x, z] = P(u, w1), yy = gy(x, z); g.box(x, z, yy - .1, y + hP, .14, .14, an, wit > .7 && !slordig ? kalk : hout, wit > .7 && !slordig ? M.PLEISTER : M.HOUT, [0, 99]); balk(g, P3(u, w0, y + hP), P3(u, w1 - .2, y + hP), .13, hout); }
      balk(g, P3(-2, w1, y + hP + .08), P3(2, w1, y + hP + .08), .12, hout);
      for (let q = 0; q < 7; q++) { const u = -1.8 + q * .6; balk(g, P3(u, w0, y + hP + .16), P3(u, w1 - .1, y + hP + .16), .06, KL.riet.clone().multiplyScalar(.8)); }
      // zomerdak (upgrade 'zonnedak', Thomas 22 dec): in de warme seizoenen rietmatten op de latten, later gespannen doeken die wat doorhangen
      const zd = p.zonnedak || (ups.has('zonnedoek') ? 'doek' : ups.has('rietmat') ? 'riet' : null);
      if (zd && (p.zomer ?? [3, 4, 5].includes(V.SEASON?.zes ?? 4))) { const yZ = y + hP + .21;
        if (zd === 'doek') { const dk = C(['#e9e0cc', '#d9c29a', '#c9a77c'][Math.floor(hh(p.id * 5) * 3)]), wm = (w0 + w1) / 2;
          for (const [a1, b1] of [[w0, wm], [wm, w1 - .1]]) { const ya = a1 === w0 ? yZ : yZ - .18, yb = a1 === w0 ? yZ - .18 : yZ; g.ref = [...P(0, wm)].flatMap((q, i) => i === 0 ? [q, yZ - 3] : [q]);
            g.quad(P3(-2.05, a1, ya), P3(2.05, a1, ya), P3(2.05, b1, yb), P3(-2.05, b1, yb), dk, M.PLEISTER, [0, 99], dk, yZ - 3); g.ref = null; } }
        else for (let q = 0; q < 5; q++) { const u = -1.6 + q * .8; g.box(...P(u, (w0 + w1) / 2), yZ, yZ + .04, .72, Math.abs(w0 - w1) - .1, an, KL.riet.clone().multiplyScalar(.9 + hh(q + p.id) * .15), M.LEEMDAK, [0, 99], {}); } }
      const [sx, sz] = P(1.75, w1 + .15), sy = gy(sx, sz); let q0 = [sx, sy - .1, sz]; for (let k = 1; k <= 5; k++) { const q1 = [sx + Math.sin(k * 1.7) * .12, sy + k * hP / 5 + .1, sz + Math.cos(k * 1.3) * .12]; balk(g, q0, q1, .1 - k * .01, C('#5a4632')); q0 = q1; }
      const blad = C('#5f7d38'); for (let k = 0; k < 22; k++) { if (R() < .25) continue; const u = -1.9 + R() * 3.8, w2 = w0 - R() * (w0 - w1 + .1), [x, z] = P(u, w2), s2 = .35 + R() * .35;
        g.prism(Array.from({ length: 5 }, (_, q) => [x + Math.cos(q * 1.257 + k) * s2, z + Math.sin(q * 1.257 + k) * s2]), y + hP + .12, y + hP + .3 + R() * .25, blad.clone().multiplyScalar(.8 + R() * .35), M.LOOF, [0, 99], {});
        if (R() < .3) g.box(x, z, y + hP - .2, y + hP + .1, .16, .16, R() * 3, C('#4a2c4a'), M.HOUT, [0, 99]); } }   // trossen
    // dakgoot naar de stortbak: een gootsteen (spuwer) uit de borstwering, of een goot onder de pannen; een gemetselde bak met deksel
    if (ups.has('dakgoot')) { const [bx, bz] = P(fw / 2 + .9, fd / 2 + .9), by = gy(bx, bz);
      g.prism(Array.from({ length: 10 }, (_, q) => [bx + Math.cos(q * .628) * .75, bz + Math.sin(q * .628) * .75]), by - .1, by + .8, wit > .4 ? kalk : wcol, M.PLEISTER, [0, 99], {});
      g.prism(Array.from({ length: 10 }, (_, q) => [bx + Math.cos(q * .628) * .6, bz + Math.sin(q * .628) * .6]), by + .8, by + .86, KL.hout, M.HOUT, [0, 99], {});
      if (ups.has('pannendak') && !ups.has('verdieping')) { const A = P3(-fw / 2 - .35, fd / 2 + .4, y + H + .25), B = P3(fw / 2 + .35, fd / 2 + .4, y + H + .25); balk(g, A, B, .12, klei.clone().multiplyScalar(.85)); balk(g, B, [bx, by + .9, bz], .1, klei.clone().multiplyScalar(.8)); }
      else { const Sp = P3(fw / 2 + .1, fd / 2 - .1, y + H + .5), E = P3(fw / 2 + .65, fd / 2 + .65, y + H + .35); balk(g, Sp, E, .13, klei); balk(g, E, [bx, by + .95, bz], .08, KL.touw.clone().multiplyScalar(.6)); } }   // de straal: een ketting
    // kiezelmozaïek op het voorerf: lichte kiezels met een donkere rand en een roos in het midden
    if (ups.has('mozaiek')) { const [ex, ez] = P(0, -fd / 2 - 2), ey = gy(ex, ez), r = 1.9;
      g.prism(Array.from({ length: 16 }, (_, q) => [ex + Math.cos(q * .3927) * r, ez + Math.sin(q * .3927) * r]), ey - .1, ey + .05, C('#d9d2c2'), M.PLAVEI, [0, 99], { topCol: C('#ddd6c6'), topMat: M.PLAVEI });
      const dk = C('#4b4a4a'), rd = C('#9a5a3a');
      for (let q = 0; q < 28; q++) { const a = q / 28 * 6.283; g.box(ex + Math.cos(a) * (r - .18), ez + Math.sin(a) * (r - .18), ey + .03, ey + .07, .16, .1, a + 1.57, dk, M.PLAVEI, [0, 99]); }
      for (let q = 0; q < 8; q++) { const a = q / 8 * 6.283; for (let s = 1; s < 5; s++) { const d = s * .2; g.box(ex + Math.cos(a) * d, ez + Math.sin(a) * d, ey + .03, ey + .07, .12, .12 - s * .015, a, q % 2 ? rd : dk, M.PLAVEI, [0, 99]); } } }
    // buitenoven: een koepel van leem op een stenen voet (blijft donker: hij moet de warmte vasthouden)
    if (ups.has('oven')) { const [ox, oz] = P(fw / 2 + 1.5, -fd / 2 + .9), oy = gy(ox, oz);
      g.box(ox, oz, oy - .1, oy + .75, 1.9, 1.7, an, KL.raap.clone().multiplyScalar(.85), M.DROOG, [0, 99]);
      for (let l = 0; l < 6; l++) { const t = l / 6, rr = .78 * Math.cos(t * 1.45) + .02; g.prism(Array.from({ length: 10 }, (_, q) => [ox + Math.cos(q * .628) * rr, oz + Math.sin(q * .628) * rr]), oy + .75 + l * .16, oy + .75 + (l + 1) * .16, C('#a8825e').multiplyScalar(.9 + l * .02), M.PLEISTER, [0, 99], {}); }
      const [mx2, mz2] = P(fw / 2 + 1.5, -fd / 2 + .12); g.box(mx2, mz2, oy + .8, oy + 1.2, .45, .1, an, C('#241c16'), M.GAT, [0, 99]);
      if (!slordig || R() < .5) for (let k = 0; k < 5; k++) { const [hx, hz] = P(fw / 2 + 2.6, -fd / 2 + .3 + k * .1); balk(g, [hx - .4, oy + k * .12, hz], [hx + .4, oy + k * .12, hz], .1, KL.hout.clone().multiplyScalar(.9)); } }
    // bloemen in kruiken bij de deur (netjes op een rij, slordig hier en daar)
    if (ups.has('kruiken')) { const n = slordig ? 3 : 4; for (let k = 0; k < n; k++) { const u = slordig ? (R() - .5) * 4 : (k < 2 ? -1 - k * .45 : .95 + (k - 2) * .45), [x, z] = P(u, -fd / 2 - .45 - (slordig ? R() * .6 : 0)); kruikJe(g, x, z, gy(x, z), .85 + R() * .4, R); }
      if (ups.has('luiken')) for (const s of [-1, 1]) { const [x, z] = P(fw / 2 + .32, s * .45); kruikJe(g, x, z, y + 1.06, .6, R); } }
    // duiventil: een torentje op de dakhoek met rijen kleine openingen
    if (ups.has('duiventil')) { const u = ups.has('verdieping') ? -fw / 2 + .7 : -fw / 2 + .7, w2 = fd / 2 - .7, [tx, tz] = P(u, w2), ty = ups.has('pannendak') && !ups.has('verdieping') ? y + H + .3 : dakY + .2, h2 = 1.7;
      g.box(tx, tz, ty, ty + h2, 1.1, 1.1, an, wit > .3 ? kalk : wcol, M.PLEISTER, [0, 99]);
      for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) for (const s of [-1, 1]) { const [hx, hz] = P(u + (q - 1) * .3, w2 + s * .56); g.box(hx, hz, ty + .6 + r * .35, ty + .71 + r * .35, .08, .04, an, C('#3a302a'), M.GAT, [0, 99]); }
      g.prism([P(u - .65, w2 - .65), P(u + .65, w2 - .65), P(u + .65, w2 + .65), P(u - .65, w2 + .65)], ty + h2, ty + h2 + .1, klei, M.LEEMDAK, [0, 99], {});
      for (let k = 0; k < 3; k++) { const [bx, bz] = P(u + (R() - .5) * .8, w2 + (R() - .5) * .8); g.box(bx, bz, ty + h2 + .1, ty + h2 + .26, .16, .1, R() * 3, C('#c8c6c2'), M.HOUT, [0, 99]); } }   // duiven op het dak
    // moestuin achter het huis (generatie 5): omgespitte bedden met rijen groen, een rietomheining
    if (groei >= 5) { const w0 = fd / 2 + 1.2, w1 = fd / 2 + 5.2, u0 = -fw / 2, u1 = fw / 2 + .5;
      for (let r = 0; r < 4; r++) { const wm = w0 + .5 + r * 1, [x, z] = P((u0 + u1) / 2, wm), yy = gy(x, z); g.box(x, z, yy - .1, yy + .1, u1 - u0, .7, an, PAL.aarde ? PAL.aarde.clone().multiplyScalar(.75) : C('#6b5440'), M.AKKER, [0, 99]);
        for (let q = 0; q < 9; q++) { const [px, pz] = P(u0 + .3 + q * (u1 - u0 - .6) / 8, wm), py = gy(px, pz); g.box(px, pz, py + .08, py + .3 + R() * .15, .28, .28, R() * 3, C(['#5d7a3c', '#6f8a44', '#4f6a36'][r % 3]).multiplyScalar(.85 + R() * .3), M.LOOF, [0, 99]); } }
      for (const [A, B] of [[[u0 - .3, w0], [u0 - .3, w1]], [[u0 - .3, w1], [u1 + .3, w1]], [[u1 + .3, w1], [u1 + .3, w0]]]) { const a = P(...A), b = P(...B), n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .6);
        for (let q = 0; q <= n; q++) { const x = a[0] + (b[0] - a[0]) * q / n, z = a[1] + (b[1] - a[1]) * q / n; paal(g, x, z, .9 + R() * .2, .06, KL.riet.clone().multiplyScalar(.9)); }
        balk(g, [a[0], gy(a[0], a[1]) + .7, a[1]], [b[0], gy(b[0], b[1]) + .7, b[1]], .05, KL.riet); } }
    // slordig: een houtstapel tegen de gevel, een ladder, een hoop stenen; netjes: een geveegd erf met een bank
    if (slordig) { for (let k = 0; k < 7; k++) { const [x, z] = P(fw / 2 + .6, fd / 2 - 1.55 + k * .16), yy = gy(x, z); const [qa, qb] = [P(fw / 2 + .1, fd / 2 - 1.55 + k * .16), P(fw / 2 + 1.1, fd / 2 - 1.55 + k * .16)]; balk(g, [qa[0], yy + .1 + (k % 3) * .18, qa[1]], [qb[0], yy + .1 + (k % 3) * .18, qb[1]], .16, KL.takken.clone().multiplyScalar(.85 + R() * .3)); }
      if (!ups.has('verdieping')) { const top = y + H + .5; for (const s2 of [-.22, .22]) { const [ax, az] = P(.9 + s2, fd / 2 + 1.0), [bx, bz] = P(.9 + s2, fd / 2 + .32); balk(g, [ax, gy(ax, az), az], [bx, top, bz], .06, KL.hout); }
        for (let k = 1; k < 7; k++) { const t = k / 7, [ax, az] = P(.68, fd / 2 + 1.0 - .68 * t), [bx, bz] = P(1.12, fd / 2 + 1.0 - .68 * t), yy = gy(ax, az) + (top - gy(ax, az)) * t; balk(g, [ax, yy, az], [bx, yy, bz], .04, KL.hout); } }
      hoop(g, ...P(fw / 2 + 1.6, fd / 2 + 1.4), 'steen', .35, R); }
    else if (groei >= 2 || ups.size > 2) { const [x, z] = P(-1.6, -fd / 2 - .55), yy = gy(x, z); g.box(x, z, yy - .1, yy + .42, 1.1, .4, an, wit > .5 ? kalk : wcol, M.PLEISTER, [0, 99]); g.box(x, z, yy + .42, yy + .48, 1.15, .45, an, KL.hout, M.HOUT, [0, 99]); }
  }
  /* ---------- woning met een plan: openingen, dakterras, schouw, aanbouw en aanhangsels (voorstel 'Woningen die groeien') ---------- */
  // afgeronde bovenkant van een borstwering of dakrand (pleister maakt de hoeken zacht): drie vlakjes over de muurkop
  function rondKap(g, ax, az, bx, bz, y, dik, col, m) {
    const a = Math.atan2(bz - az, bx - ax), nx = -Math.sin(a), nz = Math.cos(a), pr = [[-.5, 0], [-.36, .1], [0, .15], [.36, .1], [.5, 0]];
    g.ref = [(ax + bx) / 2, y - 1, (az + bz) / 2];
    for (let q = 0; q < 4; q++) { const [o0, h0] = pr[q], [o1, h1] = pr[q + 1];
      g.quad([ax + nx * o0 * dik, y + h0, az + nz * o0 * dik], [bx + nx * o0 * dik, y + h0, bz + nz * o0 * dik], [bx + nx * o1 * dik, y + h1, bz + nz * o1 * dik], [ax + nx * o1 * dik, y + h1, az + nz * o1 * dik], col, m, [0, 99], col, y); }
    g.ref = null;
  }
  const zijde = (hoeken, k) => { const [ax, az] = hoeken[k], [bx, bz] = hoeken[(k + 1) % hoeken.length], a2 = Math.atan2(bz - az, bx - ax); return { ax, az, bx, bz, a2, L: Math.hypot(bx - ax, bz - az), out: [Math.sin(a2), -Math.cos(a2)], at: t => [ax + (bx - ax) * t, az + (bz - az) * t] }; };
  // deuren, luiken en de staldeur in de openingen; kalk rond deur en raam, een vensterbank, een drempelsteen
  function openingenAf(g, p, OP, hoeken, y, wcol, st) {
    const deurK = deurVan(p), verf = verfVan(p), luiken = st?.ups.has('luiken');
    OP.forEach((lst, k) => { if (!lst.length) return; const Z = zijde(hoeken, k);
      for (const o of lst) { const [x, z] = Z.at(o.t), ix = -Z.out[0], iz = -Z.out[1], br = o.w * 2;
        if (o.soort === 'deur') { g.box(x + ix * .14, z + iz * .14, y - .05, y + 1.82, br - .08, .07, Z.a2, luiken ? verf : deurK, M.HOUT, [0, 99]);
          g.box(x - ix * .02, z - iz * .02, y + 1.82, y + 1.88, br + .3, .12, Z.a2, KL.kalk, M.PLEISTER, [0, 99]); g.box(x - ix * .05, z - iz * .05, y - .12, y + .04, br + .2, .5, Z.a2, KL.steen, M.DROOG, [0, 99]); }
        else if (o.soort === 'stal') { for (const s of [-1, 1]) { const ox = Math.cos(Z.a2) * s * br / 4, oz = Math.sin(Z.a2) * s * br / 4, open = s > 0 && hh(p.id * 3 + k) < .5;
            g.box(x + ox + ix * (open ? .4 : .14), z + oz + iz * (open ? .4 : .14), y - .05, y + 1.95, br / 2 - .06, .08, Z.a2 + (open ? 1.2 : 0), deurK.clone().multiplyScalar(.82), M.HOUT, [0, 99]); }
          g.box(x - ix * .3, z - iz * .3, y - .1, y + .08, br * .8, .5, Z.a2, C('#c8b070'), M.HOOI, [0, 99]); }
        else { const kal = KL.kalk.clone().multiplyScalar(.97);
          g.box(x + ix * .12, z + iz * .12, y + o.h0, y + o.h1, br - .06, .06, Z.a2, luiken ? C('#3a3430') : deurK.clone().multiplyScalar(1.1), M.HOUT, [0, 99]);
          g.box(x - ix * .06, z - iz * .06, y + o.h0 - .07, y + o.h0, br + .2, .16, Z.a2, kal, M.PLEISTER, [0, 99]);
          if (luiken) for (const s of [-1, 1]) { const lx = x + Math.cos(Z.a2) * s * (o.w + .18) - ix * .12, lz = z + Math.sin(Z.a2) * s * (o.w + .18) - iz * .12; g.box(lx, lz, y + o.h0 + .02, y + o.h1 - .02, o.w - .02, .05, Z.a2 + s * .5, verf.clone().multiplyScalar(1.05), M.HOUT, [0, 99]); } } } });
  }
  // het dakterras (al vroeg in gebruik): toegang met een ladder, een buitentrap of een trap binnen met een kleine dakuitbouw; was op draden
  // of een houten staketsel, vijgen/tomaten/graan op matten, takkenbossen en kruiken; een pergola tegen de uitbouw of een blinde buurgevel;
  // de schouw op het dak of op de grond tegen de muur, hoger naast een terras of een hogere gevel (trek)
  function dakTerras(g, p, c) {
    const { vol, vi, fw, fd, an, P, hoeken, wcol, st, leem, top, vols } = c, hu = p.huishouden || {}, kar = hu.karakter || {}, wit = st.wit;
    let a0 = (p.id * 6151 + vi * 97 + 11) >>> 0; const R = () => { a0 = a0 + 0x6D2B79F5 | 0; let t = Math.imul(a0 ^ a0 >>> 15, 1 | a0); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const kalk = KL.kalk.clone().multiplyScalar(.96), mc = wit > .5 ? kalk : wcol.clone().multiplyScalar(.97), mm = wit > .5 ? M.KALKWIT : M.DROOG, ty = top, P3 = (u, w2, yy) => { const q = P(u, w2); return [q[0], yy, q[1]]; };
    const verd = vi === 0 && st.ups.has('verdieping'), hoger = verd || vols.some(o => o !== vol && (o.dy || 0) + o.H > (vol.dy || 0) + vol.H + .3) || (vol.tegen || []).some(Boolean);
    const vrij = [3, 1, 2].filter(k => !vol.tegen?.[k] && !vol.straat?.[k] && !(vol.open?.[k] || []).some(o => o.soort !== 'raam'));
    if (vi === 0) {
      let kop = null;
      if (verd) {}
      else if (vol.toegang === 'trapkop') { const tu = -fw / 2 + 1.05, tw = fd / 2 - .95, [tx, tz] = P(tu, tw), ht = 2.05; kop = [tu, tw];
        g.box(tx, tz, ty - .05, ty + ht, 1.6, 1.5, an, mc, mm, [0, 99]); g.box(tx, tz, ty + ht, ty + ht + .16, 1.85, 1.75, an, leem.clone().multiplyScalar(.95), M.LEEMDAK, [0, 99]);
        const [dx2, dz2] = P(tu + .25, tw - .76); g.box(dx2, dz2, ty, ty + 1.7, .7, .06, an, deurVan(p, 3), M.HOUT, [0, 99]); }
      else if (vrij.length) { const k = vrij[0], Z = zijde(hoeken, k), yG = gy(...Z.at(.5));
        if (vol.toegang === 'trap') { const nT = Math.max(6, Math.round((ty - yG) / .24)), t0 = .08, t1 = .88;
          for (let s = 0; s < nT; s++) { const t = t0 + (t1 - t0) * (s + .5) / nT, [x, z] = Z.at(t), yy = yG + (s + 1) * (ty - yG) / nT;
            g.box(x + Z.out[0] * .55, z + Z.out[1] * .55, gy(x, z) - .1, yy, Z.L * (t1 - t0) / nT + .03, .8, Z.a2, wit > .5 ? kalk : wcol.clone().multiplyScalar(.93), wit > .5 ? M.PLEISTER : M.DROOG, [0, 99]); } }
        else { const [x, z] = Z.at(.7); ladder(g, x + Z.out[0] * .75, z + Z.out[1] * .75, gy(x + Z.out[0] * .75, z + Z.out[1] * .75), ty - yG + .9, Z.a2); } }
      // gebruik van het terras
      if (vol.terras) {
        if (R() < .7) { const u0 = -fw / 2 + .6, u1 = fw / 2 - .6, w2 = (R() - .5) * fd * .4, hP = 1.55, hout = KL.hout.clone().multiplyScalar(.9);   // was aan een draad tussen twee palen
          for (const u of [u0, u1]) balk(g, P3(u, w2, ty), P3(u, w2, ty + hP), .07, hout); balk(g, P3(u0, w2, ty + hP - .05), P3(u1, w2, ty + hP - .05), .025, KL.touw);
          const WAS = ['#f2eee4', '#e8e2d2', '#3d5a7a', '#a8503a', '#d8b860', '#f2eee4'].map(C), n = 3 + Math.floor(R() * 4);
          for (let q = 0; q < n; q++) { const u = u0 + .4 + (u1 - u0 - .8) * (q + .5) / n, [x, z] = P(u, w2), b = .35 + R() * .3, h = .4 + R() * .45; g.box(x, z, ty + hP - .05 - h, ty + hP - .05, b, .025, an + (R() - .5) * .15, WAS[Math.floor(R() * WAS.length)], M.HOUT, [0, 99]); } }
        if (R() < .55) { const n = 1 + Math.floor(R() * 2), soort = Math.floor(R() * 3), kl = [C('#5a3a4a'), C('#b8382a'), C('#d6b25a')][soort];   // drogen op matten: vijgen, tomaten, graan
          for (let q = 0; q < n; q++) { const u = (q - (n - 1) / 2) * 1.6, w2 = fd / 2 - 1.1, [x, z] = P(u, w2); g.box(x, z, ty, ty + .03, 1.3, .9, an, KL.riet.clone().multiplyScalar(.9), M.HOUT, [0, 99]);
            if (soort === 2) g.box(x, z, ty + .03, ty + .07, 1.15, .78, an, kl, M.HOOI, [0, 99]); else for (let d = 0; d < 14; d++) { const [fx, fz] = P(u + (R() - .5) * 1.1, w2 + (R() - .5) * .7); g.box(fx, fz, ty + .03, ty + .09, .08, .08, R() * 3, kl.clone().multiplyScalar(.85 + R() * .3), M.HOUT, [0, 99]); } } }
        if (R() < .5) { const [x, z] = P(fw / 2 - .8, -fd / 2 + .7); for (let q = 0; q < 4; q++) balk(g, [x - .5, ty + .1 + q * .12, z + (q % 2) * .1], [x + .5, ty + .1 + q * .12, z + (q % 2) * .1], .14, KL.takken.clone().multiplyScalar(.85 + R() * .3)); }
        if ((kar.tuin ?? .5) > .45 || R() < .3) for (let q = 0; q < 2 + Math.floor(R() * 3); q++) { const [x, z] = P(-fw / 2 + .45 + q * .45, -fd / 2 + .45); kruikJe(g, x, z, ty, .8 + R() * .4, R); }
        // pergola op het platte dak, tegen de dakuitbouw of tegen een blinde, hogere gevel
        if (((kar.tuin ?? .5) > .55 || st.ups.has('pergola')) && (kop || hoger)) { const u0 = kop ? kop[0] + .8 : fw / 2 - 2.6, u1 = Math.min(fw / 2 - .2, u0 + 2.4), w0 = fd / 2 - .3, w1 = Math.max(-fd / 2 + .4, w0 - 2.2), hP = 2.15, hout = KL.hout.clone();
          for (const u of [u0, u1]) balk(g, P3(u, w1, ty), P3(u, w1, ty + hP), .1, hout);
          for (const u of [u0, u1]) balk(g, P3(u, w0, ty + hP), P3(u, w1 - .15, ty + hP), .09, hout);
          for (let q = 0; q < 5; q++) { const u = u0 + (u1 - u0) * q / 4; balk(g, P3(u, w0, ty + hP + .09), P3(u, w1 - .1, ty + hP + .09), .05, KL.riet.clone().multiplyScalar(.8)); }
          const blad = C('#5f7d38'); for (let k = 0; k < 12; k++) { if (R() < .3) continue; const [x, z] = P(u0 + R() * (u1 - u0), w1 + R() * (w0 - w1)), s2 = .3 + R() * .3;
            g.prism(Array.from({ length: 5 }, (_, q) => [x + Math.cos(q * 1.257 + k) * s2, z + Math.sin(q * 1.257 + k) * s2]), ty + hP + .05, ty + hP + .22 + R() * .2, blad.clone().multiplyScalar(.8 + R() * .35), M.LOOF, [0, 99], {}); } }
      }
      // de schouw: op het dak of op de grond tegen een zijmuur
      const sc = schouwKl(p, wit, wcol), hoog = (vol.terras || hoger) ? .75 : 0;
      if (vol.schouw === 'grond' && vrij.length > 1) { const Z = zijde(hoeken, vrij[1]), [x, z] = Z.at(.78), sx = x + Z.out[0] * .32, sz = z + Z.out[1] * .32, yG = gy(sx, sz); schoorsteen(g, sx, sz, yG, sc, R, ty - yG + .9 + hoog, an); }
      else { const [cx2, cz2] = P(verd ? -fw / 2 + .55 : fw / 2 - .55, fd / 2 - .5); schoorsteen(g, cx2, cz2, ty, sc, R, .85 + hoog, an); }
    } else if (R() < .35) { const [x, z] = P(0, 0); for (let q = 0; q < 3; q++) balk(g, [x - .5, ty + .1 + q * .12, z + (q % 2) * .1], [x + .5, ty + .1 + q * .12, z + (q % 2) * .1], .14, KL.takken.clone().multiplyScalar(.85 + R() * .3)); }
  }
  // aanbouw op het erf (o.aanbouw [{soort, jaar, cel, klein}]) en de aanhangsels: treden, hoeksteen, waterbak, verkoopstal, afdak
  const VERKOOP = /pottenbak|wever|bakker|handel|visser|kaas|imker|mand|touw|smid|weef|pot/;
  function woningErf(g, p, c) {
    const { vols, y0, wcol, st, R } = c, hu = p.huishouden || {}, kar = hu.karakter || {}, ber = String(hu.beroep || ''), wit = st.wit, kalk = KL.kalk.clone().multiplyScalar(.96);
    const hoekenV = v => { const ca = Math.cos(v.an), sa = Math.sin(v.an); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [v.mx + a * v.fw / 2 * ca - b * v.fd / 2 * sa, v.mz + a * v.fw / 2 * sa + b * v.fd / 2 * ca]); };
    const lok = (v, x, z) => { const dx = x - v.mx, dz = z - v.mz, ca = Math.cos(v.an), sa = Math.sin(v.an); return [dx * ca + dz * sa, -dx * sa + dz * ca]; };
    // treden voor elke deur waar de grond lager ligt dan de vloer; hoekstenen aan de straat
    vols.forEach((v, vi) => { const hk = hoekenV(v), yv = y0 + (v.dy || 0);
      (v.open || []).forEach((lst, k) => { const Z = zijde(hk, k); for (const o of lst) { if (o.soort === 'raam') continue; const [x, z] = Z.at(o.t), gO = gy(x + Z.out[0] * .7, z + Z.out[1] * .7), d = yv - gO;
        if (d > .14) { const n = Math.min(7, Math.ceil(d / .18)); for (let s = 0; s < n; s++) { const o2 = .35 + s * .32; g.box(x + Z.out[0] * o2, z + Z.out[1] * o2, gO - .15, yv - (s + 1) * d / (n + 1) + .02, o.w * 2 + .35 + s * .06, .34, Z.a2, KL.steen.clone().multiplyScalar(.9 + R() * .12), M.DROOG, [0, 99]); } } } });
      for (let k = 0; k < 4; k++) { const st2 = v.straat || [], aan = st2[k] || st2[(k + 3) % 4]; if (!aan || v.tegen?.[k] || v.tegen?.[(k + 3) % 4]) continue; if (!(st2[k] && st2[(k + 3) % 4]) && hh(p.id * 17 + vi * 5 + k) > .45) continue;
        const [x, z] = hk[k], ca = x - v.mx, cz = z - v.mz, l = Math.hypot(ca, cz) || 1, hx = x + ca / l * .12, hz = z + cz / l * .12, hy = gy(hx, hz), kc = KL.steen.clone().lerp(C('#d8cfbe'), .25).multiplyScalar(.95 + R() * .1);
        if (hh(p.id * 19 + k) < .5) g.prism(Array.from({ length: 7 }, (_, q) => { const a = q * .898 + R() * .3, rr = .3 + R() * .12; return [hx + Math.cos(a) * rr, hz + Math.sin(a) * rr]; }), hy - .2, hy + .45 + R() * .3, kc, M.DROOG, [0, 99], {});
        else g.box(hx, hz, hy - .2, hy + .62, .52, .52, v.an, kc, M.DROOG, [0, 99]); } });
    const v0 = vols[0], hk0 = hoekenV(v0), yv0 = y0;
    // smalle waterbak aan de voorgevel (wie vee heeft of het netjes houdt)
    if ((kar.vee ?? 0) > .4 || hh(p.id * 23) < .3) { const Z = zijde(hk0, 0), t = (v0.open[0][0]?.t ?? .5) > .5 ? .2 : .8, [x, z] = Z.at(t), bx = x + Z.out[0] * .45, bz = z + Z.out[1] * .45, by = gy(bx, bz);
      g.box(bx, bz, by - .1, by + .5, 1.3, .42, Z.a2, wit > .6 ? kalk : wcol.clone().multiplyScalar(.92), wit > .6 ? M.PLEISTER : M.DROOG, [0, 99]); g.box(bx, bz, by + .38, by + .46, 1.1, .26, Z.a2, C('#55666a'), M.PLEISTER, [0, 99]); }
    // verkoopstal: een luik dat overdag openklapt tot toonbank, met de waren van het ambacht; een luifel erboven
    if (VERKOOP.test(ber)) { let best = null; vols.forEach(v => v.straat?.forEach((s2, k) => { if (s2 && !best) best = [v, k]; })); if (!best) best = [v0, 0];
      const [v, k] = best, Z = zijde(hoekenV(v), k), t = (v.open[k] || []).some(o => Math.abs(o.t - .3) < .2) ? .72 : .3, [x, z] = Z.at(t), yv = y0 + (v.dy || 0), bx = x + Z.out[0] * .28, bz = z + Z.out[1] * .28;
      g.box(bx, bz, yv + .82, yv + .9, 1.3, .5, Z.a2, KL.hout, M.HOUT, [0, 99]); for (const s of [-1, 1]) balk(g, [bx + Math.cos(Z.a2) * s * .55, yv, bz + Math.sin(Z.a2) * s * .55], [bx + Math.cos(Z.a2) * s * .55, yv + .82, bz + Math.sin(Z.a2) * s * .55], .06, KL.hout.clone().multiplyScalar(.8));
      g.box(x + Z.out[0] * .45, z + Z.out[1] * .45, yv + 2.05, yv + 2.12, 1.6, .9, Z.a2, C(['#b8a070', '#8a5a3a', '#c8c0a8'][Math.floor(hh(p.id * 29) * 3)]), M.HOUT, [0, 99]);
      for (let q = 0; q < 4; q++) { const u = (q - 1.5) * .3, gx = bx + Math.cos(Z.a2) * u, gz = bz + Math.sin(Z.a2) * u;
        if (/pot/.test(ber)) kruikJe(g, gx, gz, yv + .9, .75, R); else if (/wever|weef|touw/.test(ber)) g.box(gx, gz, yv + .9, yv + 1.02, .26, .36, Z.a2, C(['#3d5a7a', '#a8503a', '#d8b860', '#e8e2d2'][q]), M.HOUT, [0, 99]);
        else if (/bakker/.test(ber)) g.box(gx, gz, yv + .9, yv + 1.0, .22, .14, R() * 3, C('#b8844a'), M.HOUT, [0, 99]); else if (/visser/.test(ber)) g.box(gx, gz, yv + .9, yv + .95, .32, .08, Z.a2 + .3, C('#9aa0a2'), M.HOUT, [0, 99]);
        else g.prism(Array.from({ length: 6 }, (_, j) => [gx + Math.cos(j * 1.047) * .13, gz + Math.sin(j * 1.047) * .13]), yv + .9, yv + 1.08, KL.riet.clone().multiplyScalar(.85), M.HOUT, [0, 99], {}); } }
    // aanbouw op een erfcel: buiten het huis geschoven, tegen de dichtste gevel (klein: ingekort tegen de gevel)
    const plaats = (cel, klein, d0) => { const ex = W.cx(cel), ez = W.cz(cel); let bv = vols[0], bd = 1e9; for (const v of vols) { const d = Math.hypot(v.mx - ex, v.mz - ez); if (d < bd) { bd = d; bv = v; } }
      const [u, w2] = lok(bv, ex, ez), ca = Math.cos(bv.an), sa = Math.sin(bv.an), Pv = (a, b) => [bv.mx + a * ca - b * sa, bv.mz + a * sa + b * ca];
      const opU = Math.abs(u) / (bv.fw / 2) > Math.abs(w2) / (bv.fd / 2), sgn = Math.sign(opU ? u : w2) || 1;
      let uu = u, ww = w2; const gap = klein ? .02 : .05;
      if (opU) { if (klein || Math.abs(u) < bv.fw / 2 + d0) uu = sgn * (bv.fw / 2 + d0 + gap); ww = Math.max(-bv.fd / 2 + d0 * .6, Math.min(bv.fd / 2 - d0 * .6, w2)); }
      else { if (klein || Math.abs(w2) < bv.fd / 2 + d0) ww = sgn * (bv.fd / 2 + d0 + gap); uu = Math.max(-bv.fw / 2 + d0 * .6, Math.min(bv.fw / 2 - d0 * .6, u)); }
      const [x, z] = Pv(uu, ww), ang = opU ? bv.an + (sgn > 0 ? Math.PI / 2 : -Math.PI / 2) : bv.an + (sgn > 0 ? 0 : Math.PI); return { x, z, ang, y: gy(x, z) }; };
    // ang: de richting van het huis naar buiten (lokaal: w2 negatief = naar het huis, positief = weg)
    let heeftStal = false;
    for (const a of p.aanbouw || []) { if (a.cel == null || a.soort === 'kamer' || a.soort === 'verdieping') continue; const s = a.soort, klein = !!a.klein, sz = klein ? .7 : 1;
      if (s === 'tuinmuur') { tuinMuur(g, p, c); continue; }
      const d0 = { oven: 1.3, bijenhoek: 1, netten: 1.2, pergola: 1.4, stal: 1.5 }[s] ?? 1.45 * sz, { x, z, ang, y } = plaats(a.cel, klein, d0), ca = Math.cos(ang), sa = Math.sin(ang), Q = (u, w2) => [x + u * ca - w2 * sa, z + u * sa + w2 * ca], Q3 = (u, w2, yy) => { const q = Q(u, w2); return [q[0], yy, q[1]]; };
      // lokaal: w2 = -d0 ligt tegen de gevel, w2 > 0 naar buiten; u langs de gevel
      if (s === 'oven') { g.box(x, z, y - .1, y + .75, 1.9, 1.7, ang, KL.raap.clone().multiplyScalar(.85), M.DROOG, [0, 99]);
        for (let l = 0; l < 6; l++) { const t = l / 6, rr = .78 * Math.cos(t * 1.45) + .02; g.prism(Array.from({ length: 10 }, (_, q) => [x + Math.cos(q * .628) * rr, z + Math.sin(q * .628) * rr]), y + .75 + l * .16, y + .75 + (l + 1) * .16, C('#a8825e').multiplyScalar(.9 + l * .02), M.PLEISTER, [0, 99], {}); }
        const [mx2, mz2] = Q(0, .78); g.box(mx2, mz2, y + .8, y + 1.2, .45, .1, ang, C('#241c16'), M.GAT, [0, 99]); continue; }
      if (s === 'stal') { heeftStal = true; afdak(g, Q, Q3, y, 3 * sz, 2.6 * sz, ang, R, true); continue; }
      if (s === 'bijenhoek') { g.box(x, z, y - .1, y + .4, 2.4, .7, ang, KL.raap.clone().multiplyScalar(.85), M.DROOG, [0, 99]);
        for (let q = 0; q < 4; q++) { const [bx, bz] = Q((q - 1.5) * .55, 0); for (let l = 0; l < 4; l++) { const rr = .24 * Math.cos(l / 4 * 1.4) + .03; g.prism(Array.from({ length: 8 }, (_, j) => [bx + Math.cos(j * .785) * rr, bz + Math.sin(j * .785) * rr]), y + .4 + l * .1, y + .5 + l * .1, KL.riet.clone().multiplyScalar(.9 - l * .03), M.HOOI, [0, 99], {}); } } continue; }
      if (s === 'netten') { for (const u of [-1.2, 0, 1.2]) balk(g, Q3(u, 0, y - .1), Q3(u, 0, y + 1.9), .08, KL.hout); balk(g, Q3(-1.3, 0, y + 1.85), Q3(1.3, 0, y + 1.85), .06, KL.hout);
        for (let q = 0; q < 5; q++) { const [nx, nz] = Q(-1.1 + q * .55, .02); g.box(nx, nz, y + .5 + R() * .3, y + 1.82, .52, .02, ang, KL.touw.clone().multiplyScalar(.75 + R() * .15), M.HOUT, [0, 99]); } continue; }
      if (s === 'pergola') { const hP = 2.3; for (const [u, w2] of [[-1.3, -.9], [1.3, -.9], [-1.3, .9], [1.3, .9]]) balk(g, Q3(u, w2, gy(...Q(u, w2)) - .1), Q3(u, w2, y + hP), .12, KL.hout);
        for (const u of [-1.3, 1.3]) balk(g, Q3(u, -1.1, y + hP), Q3(u, 1.1, y + hP), .1, KL.hout); for (let q = 0; q < 6; q++) balk(g, Q3(-1.5 + q * .6, -1.1, y + hP + .1), Q3(-1.5 + q * .6, 1.1, y + hP + .1), .05, KL.riet.clone().multiplyScalar(.8));
        const blad = C('#5f7d38'); for (let k = 0; k < 14; k++) { if (R() < .3) continue; const [bx, bz] = Q((R() - .5) * 2.8, (R() - .5) * 2.2), s2 = .3 + R() * .3; g.prism(Array.from({ length: 5 }, (_, q) => [bx + Math.cos(q * 1.257 + k) * s2, bz + Math.sin(q * 1.257 + k) * s2]), y + hP + .05, y + hP + .22 + R() * .2, blad.clone().multiplyScalar(.8 + R() * .35), M.LOOF, [0, 99], {}); } continue; }
      // een werkruimte (atelier, weefkamer, smidse, schrijfkamer, ...): een lager vertrek tegen de gevel, de deur of een open front naar buiten
      const L2 = (s === 'smidse' ? 3.2 : s === 'weefkamer' ? 3.4 : 2.9) * sz, D2 = 2.6 * sz * (klein ? .8 : 1), h2 = (s === 'weefkamer' ? 2.6 : 2.3) * (klein ? .92 : 1), w0 = -d0 - .02, w1 = w0 + D2, wm = (w0 + w1) / 2;
      const muurC = wit > .5 && s !== 'smidse' ? kalk : wcol, open = s === 'smidse';
      voet(g, [Q(-L2 / 2 - .2, w0), Q(L2 / 2 + .2, w0), Q(L2 / 2 + .2, w1 + .2), Q(-L2 / 2 - .2, w1 + .2)], y);
      for (const [A, B] of [[[-L2 / 2, w0], [-L2 / 2, w1]], [[L2 / 2, w1], [L2 / 2, w0]], ...(open ? [] : [[[-L2 / 2, w1], [-.5, w1]], [[.5, w1], [L2 / 2, w1]]])]) { const a1 = Q(...A), b1 = Q(...B); muurStuk(g, a1[0], a1[1], b1[0], b1[1], 1, h2, .45, muurC, false, R, wit > .5 && !open ? M.PLEISTER : M.DROOG, .3); }
      if (!open) { const [dx, dz] = Q(0, w1 + .02); g.box(dx, dz, y - .05, y + 1.8, .95, .08, ang, s === 'atelier' || s === 'weefkamer' ? C('#6e5a3a') : KL.hout, M.HOUT, [0, 99]); const [lx, lz] = Q(0, w1 + .05); g.box(lx, lz, y + 1.8, y + 1.9, 1.3, .14, ang, kalk, M.PLEISTER, [0, 99]); }
      else { for (const u of [-L2 / 2 + .15, L2 / 2 - .15]) balk(g, Q3(u, w1, y - .1), Q3(u, w1, y + h2), .16, KL.hout); const [ex, ez] = Q(-.6, wm - .3); g.box(ex, ez, y - .1, y + .9, 1.1, .9, ang, KL.raap.clone().multiplyScalar(.7), M.DROOG, [0, 99]); g.box(...Q(.6, wm + .2), y, y + .7, .3, .5, ang, C('#3a3634'), M.HOUT, [0, 99]); schoorsteen(g, ...Q(-.6, wm - .5), y + .9, wcol.clone().multiplyScalar(.6), R, h2 + .4, ang); }
      const [rx, rz] = Q(0, wm); g.box(rx, rz, y + h2 - .05, y + h2 + .16, L2 + .3, D2 + .3, ang, (open ? KL.riet : PAL.dak.clone().lerp(KL.leem, .55)).clone().multiplyScalar(.96), M.LEEMDAK, [0, 99]);
      if (!klein && hh(p.id * 31 + a.cel) < .5) rondKap(g, ...Q(-L2 / 2 - .15, w1 + .15), ...Q(L2 / 2 + .15, w1 + .15), y + h2 + .16, .24, muurC.clone().multiplyScalar(.98), M.PLEISTER);
      if (s === 'weefkamer') { const [wx, wz] = Q(L2 / 2 - .02, wm); g.box(wx, wz, y + 1.0, y + 1.8, .06, 1.2, ang, C('#3a3430'), M.HOUT, [0, 99]); } }
    // een afdak voor vee, hout of werk: ook zonder stal hebben veel gezinnen er een
    if (!heeftStal && ((kar.vee ?? 0) > .35 || /boer|herder/.test(ber) || hh(p.id * 37) < .25)) { const v = vols[vols.length - 1], kz = [3, 1, 2].find(k => !v.tegen?.[k] && !v.straat?.[k]);
      if (kz != null) { const Z = zijde(hoekenV(v), kz), [x, z] = Z.at(.5), ang = Z.a2 - Math.PI / 2 + Math.PI, ox = x + Z.out[0] * 1.25, oz = z + Z.out[1] * 1.25, ca = Math.cos(Z.a2), sa = Math.sin(Z.a2);
        const Q = (u, w2) => [ox + u * ca + w2 * Z.out[0], oz + u * sa + w2 * Z.out[1]], Q3 = (u, w2, yy) => { const q = Q(u, w2); return [q[0], yy, q[1]]; };
        afdak(g, Q, Q3, gy(ox, oz), Math.min(3, Z.L - .4), 2.3, Z.a2, R, (kar.vee ?? 0) > .35); } }
  }
  // lessenaarsdak op palen tegen de gevel (w2 = -breedte/2 tegen de muur); met vee: een lage stenen omheining, een voederbak en hooi
  function afdak(g, Q, Q3, y, L, D, ang, R, vee) {
    const hb = 2.2, hv = 1.85, hout = KL.hout.clone().multiplyScalar(.85);
    for (const u of [-L / 2 + .1, L / 2 - .1]) balk(g, Q3(u, D / 2, gy(...Q(u, D / 2)) - .1), Q3(u, D / 2, y + hv), .13, hout);
    balk(g, Q3(-L / 2, D / 2, y + hv), Q3(L / 2, D / 2, y + hv), .12, hout);
    { const q0 = Q(0, 0); g.ref = [q0[0], y - 3, q0[1]]; }
    const A = Q3(-L / 2 - .2, -D / 2, y + hb), B = Q3(L / 2 + .2, -D / 2, y + hb), Cc = Q3(L / 2 + .2, D / 2 + .3, y + hv - .05), Dd = Q3(-L / 2 - .2, D / 2 + .3, y + hv - .05);
    for (const dy of [0, .1]) g.quad([A[0], A[1] + dy, A[2]], [B[0], B[1] + dy, B[2]], [Cc[0], Cc[1] + dy, Cc[2]], [Dd[0], Dd[1] + dy, Dd[2]], KL.riet.clone().multiplyScalar(.9 - dy), M.LEEMDAK, [0, 99], KL.riet, y);
    g.ref = null;
    if (vee) { for (const [a1, b1] of [[[-L / 2, D / 2 + .1], [-.4, D / 2 + .1]], [[L / 2, -D / 2], [L / 2, D / 2 + .1]]]) { const pa = Q(...a1), pb = Q(...b1); muurStuk(g, pa[0], pa[1], pb[0], pb[1], 1, .8, .4, KL.raap, true, R, M.DROOG, .5); }
      const [hx, hz] = Q(-L / 2 + .8, -D / 2 + .7); g.prism(Array.from({ length: 10 }, (_, q) => [hx + Math.cos(q * .628) * .6, hz + Math.sin(q * .628) * .6]), y - .05, y + .5, C('#c8b070'), M.HOOI, [0, 99], {});
      const [vx, vz] = Q(.5, -D / 2 + .35); g.box(vx, vz, y, y + .45, 1.2, .4, ang, KL.hout.clone().multiplyScalar(.75), M.HOUT, [0, 99]); }
    else for (let q = 0; q < 5; q++) { const [x, z] = Q(-L / 2 + .4, -D / 2 + .3 + q * .1); balk(g, [x, y + .1 + (q % 3) * .16, z], [x + L * .55, y + .1 + (q % 3) * .16, z], .15, KL.takken.clone().multiplyScalar(.85 + R() * .3)); }
  }
  // tuinmuur rond het erf (p.erf), met een poortje naar de dichtste straat
  function tuinMuur(g, p, c) {
    const { vols, wcol, st, R } = c, c0 = p.cel ?? -1, lv0 = c0 >= 0 ? W.lev[c0] : null;
    // alleen erf op hetzelfde plateau als het huis: geen tuin over een kloof, wand of rivier (de tuinmuur volgt de rand van het plateau)
    const cel = (Array.isArray(p.erf) ? p.erf : []).filter(e => lv0 == null || (Math.abs(W.lev[e] - lv0) <= 1 && !W.kloof?.[e] && !W.cliff?.[e] && W.kind[e] !== K.RIVIER && W.kind[e] !== K.ZEE)); if (!cel.length) return;
    const pts = []; for (const e of cel) for (let q = 0; q < 6; q++) { const a = q * 1.047; pts.push([W.cx(e) + Math.cos(a) * 1.7, W.cz(e) + Math.sin(a) * 1.7]); }
    for (const v of vols) { const ca = Math.cos(v.an), sa = Math.sin(v.an); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pts.push([v.mx + a * v.fw / 2 * ca - b * v.fd / 2 * sa, v.mz + a * v.fw / 2 * sa + b * v.fd / 2 * ca]); }
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of pts.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    const hull = lo.slice(0, -1).concat(up.slice(0, -1)), inHuis = (x, z) => vols.some(v => { const dx = x - v.mx, dz = z - v.mz, ca = Math.cos(v.an), sa = Math.sin(v.an); return Math.abs(dx * ca + dz * sa) < v.fw / 2 + .4 && Math.abs(-dx * sa + dz * ca) < v.fd / 2 + .4; });
    let poort = -1, pd = 1e9; hull.forEach((a, k) => { const b = hull[(k + 1) % hull.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (inHuis(mx, mz)) return; for (let d = 1; d < 9; d += 2) if (isStraat(mx + (mx - vols[0].mx) / 9 * d, mz + (mz - vols[0].mz) / 9 * d) && d < pd) { pd = d; poort = k; } });
    const col = (THEMA ? THEMA.wit > .5 : st.wit > .7 && (p.huishouden?.karakter?.netjes ?? .5) > .5) ? KL.kalk.clone().multiplyScalar(.96) : wcol;
    hull.forEach((a, k) => { const b = hull[(k + 1) % hull.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (inHuis(mx, mz)) return;
      if (k === poort) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = .5 - .55 / L, t2 = .5 + .55 / L; muurStuk(g, a[0], a[1], a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1, 1.1, .42, col, true, R, M.DROOG, .3); muurStuk(g, a[0] + (b[0] - a[0]) * t2, a[1] + (b[1] - a[1]) * t2, b[0], b[1], 1, 1.1, .42, col, true, R, M.DROOG, .3);
        const [px, pz] = [mx, mz], py = gy(px, pz); g.box(px, pz, py - .05, py + 1.0, 1.0, .06, Math.atan2(b[1] - a[1], b[0] - a[0]), C('#6e5a3a'), M.HOUT, [0, 99]); return; }
      muurStuk(g, a[0], a[1], b[0], b[1], 1, 1.05, .42, col, true, R, M.DROOG, .3); });
  }
  // de cellen die een huis op termijn nodig heeft: het huis, de aanbouw, het voorerf met muurtje, de oven, de moestuin erachter
  function plot(p) { const an = p.hoek || 0, ca = Math.cos(an), sa = Math.sin(an), mx = W.cx(p.cel), mz = W.cz(p.cel), set = new Set();
    for (let u = -2.9 - 3; u <= 2.9 + 3; u += 1.2) for (let w2 = -2.35 - 5.2; w2 <= 2.35 + 5.4; w2 += 1.2) { const x = mx + u * ca - w2 * sa, z = mz + u * sa + w2 * ca, i = V.heightAt(W, terr, x, z).i; if (i >= 0) set.add(i); }
    return [...set]; }

  /* ---------- bijhouden ---------- */
  function sleutel(p) { return [p.soort, p.fase, Math.round((p.voortgang || 0) * 80), Object.entries(p.materiaal || {}).map(([k, f]) => k + Math.round(f * 12)).join(','), (p.cellen || []).join('.'), (p.lijn || []).flat().map(x => x.toFixed(1)).join('.'), p.cel, p.hoek, p.werkers, Math.round((p.kunde ?? .6) * 10), p.richting || '', p.metKind || 0, p.wit ?? '', (p.upgrades || []).join(','), p.groei || 0, p.karakter || '', p.zeilen ?? '', p.krans ? 1 : 0, p.ritueel ?? '', p.vuur ?? '', p.dak || '', p.dakvorm || '', p.dekking || '', p.dakKleur || '', p.gewelf ? 1 : 0, p.bouw || '', p.deurKleur || '', Math.round((p.witOud ?? 0) * 8), (p.hellingdorp ? 1 : 0) + ':' + (p.soort === 'huis' ? bovenBuur(p)?.id ?? '' : '') + ':' + (p.hellingdorp ? lintBuren(p).map(o => o.q.id).join('/') : ''), Math.round((p.witJaren ?? 0) / 4), p.leeftijd ?? '', (p.afwerking || '') + (p.schikking || '') + (p.treffer || '') + THSIG + (p.zonnedak || '') + (p.zomer ?? [3, 4, 5].includes(V.SEASON?.zes ?? 4) ? 1 : 0), p.bovenOp ?? '', Math.round((p.groei ?? 0) * 10), Math.round((p.rietOud ?? 0) * 5), p.materiaal === 'riet' ? 'r' : '', p.schouw || '', p.rang ?? '', p.stadium || '', p.ruine ?? '', p.wit ?? '', p.plein ?? '', p.erfDiep ?? '', p.lagenMax ?? '', Array.isArray(p.erf) ? p.erf.join('.') : '', p.niveau ?? '', p.schade ?? '', p.herstel ?? '', p.ambacht || '', p.grond ? JSON.stringify(p.grond) : '', (p.kent || []).join(','), p.kamers ?? '', p.huishouden ? JSON.stringify(p.huishouden) : '', (p.aanbouw || []).map(a => a.soort + ':' + (a.cel ?? '') + (a.klein ? 'k' : '')).join(',')].join('|'); }
  // verbindingsmuur die het spel als paar huizen opgeeft ({soort:'tuinmuur', tussen:[idA, idB]}): de lijn tussen de dichtste hoeken
  // van beide woningplannen (1-11 m), een poort van 1,4 m in het midden als hij langer is dan 4,2 m; zonder plan nog geen muur
  function tussenLijn(p) { const [a, b] = p.tussen.map(id => PLAN.get(id)?.vols); if (!a || !b) return null;
    const hk = vs => vs.flatMap(v => { const ca = Math.cos(v.an), sa = Math.sin(v.an); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, w]) => [v.mx + u * v.fw / 2 * ca - w * v.fd / 2 * sa, v.mz + u * v.fw / 2 * sa + w * v.fd / 2 * ca]); });
    let best = null, bd = 1e9; for (const A of hk(a)) for (const B of hk(b)) { const d = Math.hypot(A[0] - B[0], A[1] - B[1]); if (d > .8 && d < bd) { bd = d; best = [A, B]; } }
    if (!best || bd > 11) return null; const [A, B] = best;
    if (bd <= 4.2) return [[A, B]]; const t0 = .5 - .7 / bd, t1 = .5 + .7 / bd, P = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    return [[A, P(t0)], [P(t1), B]]; }
  function zet(nieuw) {
    { const gewoon = nieuw.filter(p => !p.tussen), tus = nieuw.filter(p => p.tussen);
      if (tus.length) { if (tus.some(p => p.tussen.some(id => !PLAN.has(id)))) zet(gewoon);   // nieuwe huizen eerst tekenen (hun plan), dan de muren ertussen
        const extra = []; for (const p of tus) { const l = tussenLijn(p); if (l) l.forEach((lijn, k) => extra.push({ ...p, id: k ? p.id + '~' + k : p.id, lijn, tussen: undefined, _tussen: p.tussen })); }
        nieuw = [...gewoon, ...extra]; } }
    lijst = nieuw.slice(); const ids = new Set(nieuw.map(p => p.id)); BEZET = bezetVan(nieuw); VOET = voetVan(nieuw);
    for (const [id, o] of per) if (!ids.has(id)) { groep.remove(o.mesh); if (o.gloed) groep.remove(o.gloed); o.mesh.geometry.dispose(); per.delete(id); }
    for (const p of nieuw) {
      const k = sleutel(p) + '|' + burenSig(p), oud = per.get(p.id); if (oud && oud.k === k) { oud.p = p; continue; }
      const r = teken(p);
      if (oud) { oud.mesh.geometry.dispose(); oud.mesh.geometry = r.geo; Object.assign(oud, { k, p, werk: r.werk, werf: r.werf }); }
      else { const mesh = new THREE.Mesh(r.geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.pick = 'bouwplaats'; mesh.userData.id = p.id; groep.add(mesh); per.set(p.id, { k, p, mesh, werk: r.werk, werf: r.werf }); }
      const o2 = per.get(p.id); if (o2.gloed) { groep.remove(o2.gloed); o2.gloed = null; }
      if (r.gloed && (p.vuur ?? true)) { const gg = new THREE.Group(); for (const [x, yy, z, sch, vorm] of r.gloed) { const gm = vorm === 'vlek' ? new THREE.Mesh(VLEK_GEO, VLEK_MAT) : new THREE.Sprite(GLOED_MAT); gm.position.set(x, yy, z); gm.userData.s = sch; gm.scale.setScalar(sch); gg.add(gm); } gg.userData.zaad = p.id; groep.add(gg); o2.gloed = gg; }
    }
    // werkers: aan het werk op het front, of bij de hopen als het werk stilligt
    const L = []; let n = 0;
    for (const [id, o] of per) {
      const p = o.p; if (p.fase === 'klaar' || p.fase === 'aanvoer') continue;
      if (p.wacht) { for (let k = 0; k < Math.min(3, p.werkers ?? 2); k++) L.push({ id: 900000 + id * 8 + k, soort: 'mens', werk: { x: o.werf[0] + Math.cos(k * 2) * 1.6, z: o.werf[1] + Math.sin(k * 2) * 1.6, hoek: k * 2 + Math.PI, soort: 'wachten' } }); continue; }
      o.werk.forEach(([x, z, hoek, soort], k) => { if (k < (p.werkers ?? 3)) L.push({ id: 900000 + id * 8 + k, soort: 'mens', werk: { x, z, hoek, soort, metKind: k < (p.metKind === true ? 1 : p.metKind || 0) || undefined }, wie: p.wie?.[k] }); });
    }
    werkers.zet(L);
    // wie op een ruïne bouwt, neemt de oude muren over: de ruïne zelf verdwijnt uit beeld (haar muren staan nu onderaan het huis)
    if (api.ruineHook) api.ruineHook(new Set(nieuw.map(ruineVan).filter(Boolean).map(r => r.id)));
  }
  function weg(id) { const o = per.get(id); if (!o) return; groep.remove(o.mesh); if (o.gloed) groep.remove(o.gloed); o.mesh.geometry.dispose(); per.delete(id); zet(lijst.filter(p => p.id !== id)); }
  // de gloed van de esse: een zachte, flakkerende bol licht (opgeteld bij wat erachter ligt, dus 's avonds het sterkst zichtbaar)
  function update(dt, t) { werkers.update(dt, t);
    for (const o of per.values()) if (o.gloed) { const z = o.gloed.userData.zaad, f = .75 + .18 * Math.sin(t * 7.3 + z) + .1 * Math.sin(t * 17.1 + z * 3) + (Math.sin(t * .9 + z) > .7 ? .25 : 0); for (const m of o.gloed.children) m.scale.setScalar(m.userData.s * (.6 + .4 * f)); } }
  function wis() { zet([]); }
  const PUBL = maakPubliek({ thema: () => THEMA, themaSteen, V, W, terr, KL, C, M, PAL, gy, hh, muurStuk, balk, rietDak, tonGewelf, schoorsteen, voet, kruikJe, rondKap, vakwerk, hoop, kruin, steiger, bol });
  const api = { groep, zet, weg, wis, update, plot, plan: id => PLAN.get(id)?.vols || null, get lijst() { return lijst; }, werkers, ruineHook: null, ruineGrond: c => { const o = oudeMuren({ ruine: c, id: 0 }); if (!o) return null; const v0 = volumesVan({ ruine: c, cel: c }, [5.8, 4.7, 2.8])[0]; return { cel: o.r.cel, ruine: o.r.id, soort: o.r.soort, hoek: v0.an, breedte: v0.fw, diepte: v0.fd, oudeHoogte: [0, 1, 2, 3].map(k => +o.gem(k).toFixed(2)) }; } };
  // het dorpsthema zetten (null = uit): alle gebouwen opnieuw, de grond van het dorp in de kleur van de bestrating (grijzer en
  // vlakker dan het droge gras: de grond van het dorp leest als één vloer)
  api.thema = t => { THEMA = t || null; THSIG = t ? JSON.stringify(t) : ''; TH_STEEN = null;
    if (V.U?.uErfKl) { const st = THEMA ? themaSteen(0) : C('#9e8c72'), g = THEMA?.grond || 'aarde'; V.U.uErfKl.value.copy(g === 'aarde' ? C('#9a7f62').lerp(st, .2) : st.clone().lerp(C('#c9c3b6'), g === 'kalkvoeg' ? .3 : .15).lerp(C('#a89270'), .35).multiplyScalar(.8)); V.U.uErfVoeg.value = g === 'kalkvoeg' ? 1 : 0; V.U.uErfSteen.value = g === 'aarde' ? 0 : 1; }
    zet(lijst); return THEMA; };
  return api;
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
  const MAAT = { huis: [5.8, 4.7, 2.8], graanschuur: [6, 4.4, 3.2] };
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

/* ---------- boomgaarden en vijgen tegen de gevel ----------
   api.boomgaard.zet(id, { cellen, soort, leeftijd, hoek, terras })
     soort: 'olijf' | 'amandel' | 'vijg' | 'johannesbrood' | 'granaat' | 'wijnstok'
     leeftijd: 0..1 (0 = net geplante stekken met een steunpaal en een gietkom, .3 halfwas, 1 = volwassen; de spelkant kiest het tempo)
     De rijen volgen de hoogtelijn (op een helling met lage stenen terrasmuurtjes, uit te zetten met terras: false); op vlak land de hoek
     (radialen). Elke boom staat iets uit de lijn en is anders (vast per id). De bomen zijn echte bomen van de wereld: ze kleuren en
     bloeien met de plantenkalender mee (amandel wit in Bloeitijd, granaat rood).
   api.boomgaard.weg(id); api.boomgaard.geschikt(cel) → [{ soort, score, waarom }] best eerst, volgens gesteente, vocht, hoogte en zout
   api.vijg.zet(sleutel, { huis: id van een bouwplaats-huis | cel, leeftijd, kant: 'rechts' | 'links' }) : een vijg pal tegen de voorgevel
     die met de jaren breed over het erf uitgroeit; api.vijg.weg(sleutel). Bewaren: de spelkant onthoudt de opdrachten en zet ze opnieuw. */
export function maakBoomgaarden({ THREE, V, W, terr, scene, mat, T, verfris, plaatsen }) {
  const { Geo, PAL, M } = V, C = s => new THREE.Color(s), gy = (x, z) => V.terrainY(W, terr, x, z);
  const hh = k => ((Math.imul((k | 0) + 1, 2654435761) >>> 0) % 10000) / 10000;
  const hid = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  // afstand in de rij (d) en tussen de rijen (rij), volgroeide maat, steunpaal voor jonge bomen
  const SOORT = { olijf: { d: 6, rij: 6.5, max: 1.1, paal: 1, kwink: 1 }, amandel: { d: 5, rij: 5.5, max: 1, paal: 1 }, vijg: { d: 5.5, rij: 6, max: 1.15 }, johannesbrood: { d: 7.5, rij: 8, max: 1.2, paal: 1, kwink: 1 },
    granaat: { d: 3.2, rij: 3.6, max: 1 }, wijnstok: { d: 1.5, rij: 2.2, max: 1.05, type: 'wijnrank', stok: 1 } };
  const gaarden = new Map(), vijgen = new Map(); let mesh = null;
  const aarde = (PAL.aarde || C('#b98e6a')).clone().multiplyScalar(.72), raap = PAL.rots.clone().lerp(PAL.kalk, .3), hout = PAL.hout.clone();
  function geschikt(cel) {
    const geo = W.geo[cel], m = W.moist?.[cel] ?? .4, z = W.zone?.[cel] ?? .3, kust = W.coastD ? W.coastD[cel] < 4 : z < .12, L = [];
    const zet = (soort, score, waarom) => L.push({ soort, score: Math.round(Math.max(0, Math.min(1, score)) * 100) / 100, waarom });
    zet('olijf', .55 + (geo === 0 ? .2 : 0) + (z < .45 ? .15 : -.3) - (m > .7 ? .15 : 0), 'kalkgrond en droge hellingen, verdraagt zeewind');
    zet('johannesbrood', .45 + (z < .3 ? .25 : -.35) + (kust ? .1 : 0) + (geo === 0 ? .1 : 0), 'warm, laag bij de kust, armste rotsgrond');
    zet('amandel', .5 + (m < .45 ? .15 : -.1) + (geo === 2 || geo === 3 ? .1 : 0) - (kust ? .15 : 0), 'droog en goed doorlatend; bloeit vroeg en wit');
    zet('vijg', .4 + (m > .45 ? .25 : 0) + (z < .5 ? .1 : -.2), 'een vochtige voet bij een bron, muur of beek');
    zet('granaat', .4 + (m > .4 ? .2 : 0) + (geo === 2 ? .1 : 0) - (z > .5 ? .2 : 0), 'zware, iets vochtige grond in de luwte');
    zet('wijnstok', .45 + (geo === 1 ? .25 : 0) + (geo === 3 ? .15 : 0) + (z > .2 && z < .6 ? .15 : 0) - (m > .7 ? .2 : 0), 'zonnige hellingen, vulkanische of zanderige grond');
    return L.sort((a, b) => b.score - a.score);
  }
  const boom = (type, x, z, s, sl, extra = {}) => ({ type, x, z, s, eind: 0, gen: 0, rot: hh(sl) * 6.28, var: hh(sl * 3 + 1), lean: (hh(sl * 7) - .5) * .12, browse: 0, leeftijd: 0, jong: s < .5 ? 1 : 0, geplant: 1, ...extra });
  function punten(id, o) {
    const set = new Set(o.cellen || []), sp = SOORT[o.soort] || SOORT.olijf; if (!set.size) return { P: [], a: 0, hel: 0, mx: 0, mz: 0 };
    let gx = 0, gz = 0, mx = 0, mz = 0; for (const c of set) { const x = W.cx(c), z = W.cz(c); mx += x; mz += z; gx += gy(x + 1.5, z) - gy(x - 1.5, z); gz += gy(x, z + 1.5) - gy(x, z - 1.5); }
    mx /= set.size; mz /= set.size; const hel = Math.hypot(gx, gz) / set.size / 3;
    const a = hel > .08 ? Math.atan2(gz, gx) + Math.PI / 2 : (o.hoek ?? 0), ca = Math.cos(a), sa = Math.sin(a);   // de rij loopt langs de hoogtelijn
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const c of set) { const dx = W.cx(c) - mx, dz = W.cz(c) - mz, u = dx * ca + dz * sa, v = -dx * sa + dz * ca; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const P = [], sl0 = hid(id);
    for (let r = 0, v = v0 - 1; v <= v1 + 1; v += sp.rij, r++) for (let k = 0, u = u0 - 1 + (sp.kwink && r % 2 ? sp.d / 2 : 0); u <= u1 + 1; u += sp.d, k++) {
      const sl = sl0 + r * 131 + k * 7, ju = (hh(sl) - .5) * sp.d * .12, jv = (hh(sl + 5) - .5) * sp.rij * .1;
      const x = mx + (u + ju) * ca - (v + jv) * sa, z = mz + (u + ju) * sa + (v + jv) * ca, i = V.heightAt(W, terr, x, z).i;
      if (i < 0 || !set.has(i) || W.kind[i] === K.ZEE || W.kind[i] === K.HUIS) continue; P.push({ x, z, r, sl, i });
    }
    return { P, a, hel, mx, mz };
  }
  function teken() {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }
    const g = new Geo(); let n = 0;
    for (const [id, gd] of gaarden) { const { o, ligging } = gd, sp = SOORT[o.soort] || SOORT.olijf, L = Math.max(0, Math.min(1, o.leeftijd ?? 0));
      for (const p of ligging.P) { const y = gy(p.x, p.z);
        // gietkom: een ringetje aarde rond de stam (bij jonge bomen vers en donker)
        if (!sp.stok) { const r = .45 + L * .5; g.prism(Array.from({ length: 8 }, (_, q) => [p.x + Math.cos(q * .785) * r, p.z + Math.sin(q * .785) * r]), y - .06, y + .04, aarde.clone().multiplyScalar(L < .3 ? .85 : 1.05), M.AARDE, [0, 99], {}); n++; }
        if (sp.paal && L < .45) { g.box(p.x + .18, p.z, y - .2, y + 1.5, .05, .05, 0, hout, M.HOUT, [0, 99]); g.box(p.x + .1, p.z, y + .9, y + .95, .16, .04, 0, C('#d8c8a0'), M.HOUT, [0, 99]); }
        if (sp.stok && L > .2) g.box(p.x + .08, p.z + .05, y - .1, y + .55 + L * .5, .04, .04, hh(p.sl) * 3, hout.clone().multiplyScalar(.85), M.HOUT, [0, 99]); }
      // terrasmuurtjes: op een helling krijgt elke rij aan de dalkant een lage muur van geraapte steen
      if (o.terras !== false && ligging.hel > .08) { const rijen = new Map(); for (const p of ligging.P) { const q = rijen.get(p.r) || []; q.push(p); rijen.set(p.r, q); }
        const ca = Math.cos(ligging.a), sa = Math.sin(ligging.a), dal = [-sa, ca];   // loodrecht op de rij; de kant waar de grond daalt
        const zin = gy(ligging.mx + dal[0] * 3, ligging.mz + dal[1] * 3) < gy(ligging.mx - dal[0] * 3, ligging.mz - dal[1] * 3) ? 1 : -1, off = (SOORT[o.soort] || SOORT.olijf).rij * .45 * zin;
        for (const [r, q] of rijen) { if (q.length < 1) continue; q.sort((a, b) => (a.x * ca + a.z * sa) - (b.x * ca + b.z * sa)); const A = q[0], B = q[q.length - 1], ext = 1.6;
          const ax = A.x - ca * ext + dal[0] * off, az = A.z - sa * ext + dal[1] * off, bx = B.x + ca * ext + dal[0] * off, bz = B.z + sa * ext + dal[1] * off, Ln = Math.hypot(bx - ax, bz - az), m = Math.max(2, Math.round(Ln / .6));
          for (let k = 0; k < m; k++) { const t = (k + .5) / m, x = ax + (bx - ax) * t, z = az + (bz - az) * t, yb = gy(x, z), yt = Math.max(yb + .35, gy(x - dal[0] * zin * .8, z - dal[1] * zin * .8)), sl = hid(id) + r * 17 + k;
            for (let l = 0; yb - .1 + l * .25 < yt; l++) g.box(x, z, yb - .15 + l * .25, yb + .08 + l * .25, Ln / m * (.85 + hh(sl + l) * .2), .42, ligging.a + (hh(sl * 3 + l) - .5) * .25, raap.clone().multiplyScalar(.82 + hh(sl + l * 5) * .25), M.DROOG, [0, 99]); } n++; } } }
    if (n) { mesh = new THREE.Mesh(g.geometry(), mat); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.kind = 'boomgaard'; scene.add(mesh); }
  }
  function bomen() {   // alle gaard- en vijgbomen opnieuw in W.trees
    W.trees = W.trees.filter(t => t.gaard == null);
    for (const [id, gd] of gaarden) { const sp = SOORT[gd.o.soort] || SOORT.olijf, L = Math.max(0, Math.min(1, gd.o.leeftijd ?? 0)), type = T[sp.type || gd.o.soort];
      if (type == null) continue; const s = .16 + (sp.max - .16) * Math.pow(L, .85);
      for (const p of gd.ligging.P) W.trees.push(boom(type, p.x, p.z, s * (.93 + hh(p.sl + 9) * .14), p.sl, { gaard: id, leeftijd: Math.round(L * 40) })); }
    for (const [k, v] of vijgen) { const s = .2 + 1.2 * Math.pow(Math.max(0, Math.min(1, v.leeftijd)), .8); W.trees.push(boom(T.vijg, v.x, v.z, s, hid(k), { gaard: 'vijg:' + k, lean: v.lean, leeftijd: Math.round(v.leeftijd * 60) })); }
    verfris?.();
  }
  function vijgPlek(o) {
    const p = o.huis != null ? (plaatsen?.lijst || []).find(q => q.id === o.huis) : null;
    if (p && p.cel != null) { const an = p.hoek || 0, ca = Math.cos(an), sa = Math.sin(an), x = W.cx(p.cel), z = W.cz(p.cel), u = (o.kant === 'links' ? -1 : 1) * (5.8 / 2 - .9), w2 = -4.7 / 2 - .75;
      return { x: x + u * ca - w2 * sa, z: z + u * sa + w2 * ca, lean: .08 }; }
    const c = o.cel ?? -1; return c >= 0 ? { x: W.cx(c), z: W.cz(c), lean: 0 } : null;
  }
  return {
    boomgaard: { zet(id, o = {}) { const ligging = punten(id, o); gaarden.set(id, { o: { ...o }, ligging }); bomen(); teken(); return { bomen: ligging.P.length, terras: o.terras !== false && ligging.hel > .08 }; },
      weg(id) { if (gaarden.delete(id)) { bomen(); teken(); } }, geschikt, get lijst() { return [...gaarden.keys()]; }, soorten: Object.keys(SOORT) },
    vijg: { zet(k, o = {}) { const pl = vijgPlek(o); if (!pl) return null; vijgen.set(k, { ...pl, leeftijd: o.leeftijd ?? 0 }); bomen(); return pl; },
      weg(k) { if (vijgen.delete(k)) bomen(); }, get lijst() { return [...vijgen.keys()]; } },
  };
}

/* ---------- het seizoenswerk: levende taferelen per seizoen (naar Bruegels reeks; Thomas 21 dec) ----------
   api.seizoenswerk.zet({ zes, fase, velden, rook, intensiteit })
     zes: 0 Zaaitijd .. 5 Droge tijd (zonder: uit de maand van de wereld)
     fase: 'voorbereiden' (de wereld leeft: rook uit de schouwen, mensen die kijken en praten bij het werk dat komt, gereedschap klaar)
           | 'uitvoeren' (het grote seizoenswerk: ploegen en zaaien, olijven slaan, enten, wieden en water dragen, maaien en dorsen, drogen)
     velden: { akkers: [cel], gaarden: [cel], weiden: [cel], hooiland: [cel], moestuinen: [cel], dorsvloer: cel }, gemaaid: bool (hooiland bleek + bergen) (wat er niet is, valt weg)
     rook: [cel] extra rookbronnen (kalkoven, houtskoolmeiler, een vuur dat het spel wil); de schouwen van afgewerkte huizen roken vanzelf
           als het koud is (Regentijd, Zaaitijd, 's avonds) of in de Droge tijd bij de oven
     intensiteit: 0..1 hoeveel volk er werkt (standaard .6; ten hoogste ~36 figuren)
   Per seizoen: Zaaitijd: ploeger met ezel, zaaiers in een rij, stoppels die smeulen; Regentijd: netten onder de olijven, slaan en rapen,
   snoeivuurtjes, rook uit elke schouw; Bloeitijd: enten en snoeien, bijenkorven, spitten in de moestuin; Groeitijd: wieden, water dragen,
   schapen scheren bij de weide; Oogsttijd: maaiers en schoven, de ezel draait over de dorsvloer, wannen, strohopen; Droge tijd: druiven
   en vijgen drogen op matten en daken, de oven rookt, water halen. api.seizoenswerk.weg(). */
export function maakSeizoenswerk({ THREE, V, W, terr, scene, mat, plaatsen }) {
  const { Geo, PAL, M } = V, C = s => new THREE.Color(s), gy = (x, z) => V.terrainY(W, terr, x, z);
  const hh = k => ((Math.imul((k | 0) + 1, 2654435761) >>> 0) % 10000) / 10000;
  const groep = new THREE.Group(); groep.name = 'seizoenswerk'; scene.add(groep);
  const volk = V.buildLopers(W, terr, 40); groep.add(volk.group);
  let mesh = null, rook = null, vuren = [], laatst = null;
  const ZACHT = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const VUUR = new THREE.SpriteMaterial({ map: ZACHT, color: 0xff7a2a, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  // rook: per bron een pluim van zachte deeltjes die opstijgen, uitzetten, met de wind meedrijven en vervagen
  const PER = 34;
  // rooktextuur: een wolkje uit een tiental zachte vlekken, zodat de pluim niet uit ronde bolletjes lijkt te bestaan
  const WOLK = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d'); let r = 7;
    const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 12; k++) { const x = 32 + (R() - .5) * 22, y = 32 + (R() - .5) * 22, rad = 8 + R() * 14, gr = cx.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64); }
    return new THREE.CanvasTexture(cv); })();
  function maakRook(bronnen) {
    if (rook) { groep.remove(rook); rook.geometry.dispose(); rook = null; }
    // rookwaas boven het dorp: midden en straal van de rookbronnen, sterker met meer schouwen (de weergave tekent ze in de nevel)
    if (V.U?.uRook) { if (!bronnen.length) V.U.uRook.value.set(0, 0, 0, 0); else { let x = 0, z = 0, y = 0; for (const b of bronnen) { x += b.x; z += b.z; y += b.y; } x /= bronnen.length; z /= bronnen.length; y /= bronnen.length;
      let r = 0; for (const b of bronnen) r = Math.max(r, Math.hypot(b.x - x, b.z - z)); const sterk = bronnen.reduce((a, b) => a + b.sterk, 0);
      V.U.uRook.value.set(x, z, Math.min(160, r + 30), Math.min(1.2, sterk * .12)); V.U.uRookY.value = y + 5; } }
    if (!bronnen.length) return;
    const n = bronnen.length * PER, pos = new Float32Array(n * 3), zaad = new Float32Array(n * 4);
    bronnen.forEach((b, i) => { for (let k = 0; k < PER; k++) { const j = i * PER + k; pos.set([b.x, b.y, b.z], j * 3); zaad.set([k / PER, hh(i * 31 + k), b.sterk, b.donker || 0], j * 4); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('zaad', new THREE.BufferAttribute(zaad, 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uWind: { value: new THREE.Vector2(.6, .2) }, uMap: { value: WOLK }, uSchaal: { value: 600 }, uLicht: { value: 1 } },
      vertexShader: `attribute vec4 zaad; uniform float uT, uSchaal; uniform vec2 uWind; varying float vA; varying float vD;
        void main(){ float f = fract(zaad.x + uT * (.05 + .03 * zaad.y)); vec3 p = position; float h = f * (7. + 6. * zaad.z);
          p.y += h; p.xz += uWind * h * h * .06 + vec2(sin(uT * .7 + zaad.y * 9.), cos(uT * .6 + zaad.y * 7.)) * f * 1.4 + (vec2(fract(zaad.y * 13.), fract(zaad.y * 29.)) - .5) * (.3 + f * 1.6);
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = min(220., (1.2 + f * 5.) * (.6 + .6 * zaad.z) * uSchaal / -mv.z); vA = smoothstep(0., .1, f) * (1. - f) * (1. - f) * .9 * (.55 + .45 * zaad.z) * (1. - smoothstep(250., 600., -mv.z)) * smoothstep(3., 12., -mv.z); vD = zaad.w; }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uLicht; varying float vA; varying float vD; void main(){ float a = texture2D(uMap, gl_PointCoord).a * vA; if (a < .01) discard; gl_FragColor = vec4(mix(vec3(.86, .85, .82), vec3(.45, .43, .41), vD) * uLicht, a); }` });
    rook = new THREE.Points(g, m); rook.frustumCulled = false; rook.renderOrder = 4; groep.add(rook);
  }
  const huizen = () => (plaatsen?.lijst || []).filter(p => p.fase === 'klaar' && p.cel != null && (p.soort === 'huis' || p.soort === 'hut' || p.soort === 'kalkoven' || p.soort === 'smidse'));
  function schouw(p) { const x = W.cx(p.cel), z = W.cz(p.cel), y = gy(x, z), an = p.hoek || 0, ca = Math.cos(an), sa = Math.sin(an), P = (u, w2) => [x + u * ca - w2 * sa, z + u * sa + w2 * ca];
    if (p.soort === 'hut') return [x, y + 2.6, z]; if (p.soort === 'kalkoven') return [x, y + 2.8, z]; if (p.soort === 'smidse') { const q = P(4.8 / 2 - .7, 3.8 / 2 - .5); return [q[0], y + 4.1, q[1]]; }
    const q = P(5.8 / 2 - .55, 4.7 / 2 - .5); return [q[0], y + 2.8 + 1.35 + ((p.upgrades || []).includes('verdieping') ? 0 : 0), q[1]]; }
  function zet(o = {}) {
    laatst = { ...o }; if (mesh) { groep.remove(mesh); mesh.geometry.dispose(); mesh = null; } for (const v of vuren) groep.remove(v); vuren = [];
    const zes = o.zes ?? V.SEASON?.zes ?? 3, uit = (o.fase || 'uitvoeren') === 'uitvoeren', I = Math.max(0, Math.min(1, o.intensiteit ?? .6)), Vd = o.velden || {};
    const g = new Geo(), L = [], bronnen = []; let id = 0, rr = 1 + zes * 977;
    const R = () => { rr = rr + 0x6D2B79F5 | 0; let t = Math.imul(rr ^ rr >>> 15, 1 | rr); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const max = Math.round(6 + I * 30), mens = (x, z, hoek, soort, extra = {}) => { if (L.length < max) L.push({ id: 700000 + (id++), soort: 'mens', werk: { x, z, hoek, soort }, ...extra }); };
    const kies = (arr, n) => { const a = (arr || []).slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
    const XZ = c => [W.cx(c) + (R() - .5) * 1.6, W.cz(c) + (R() - .5) * 1.6];
    const vuurtje = (x, z, s = 1) => { const y = gy(x, z); for (let k = 0; k < 4; k++) { const a = k * 1.57 + R(); g.box(x + Math.cos(a) * .25, z + Math.sin(a) * .25, y, y + .12, .6, .1, a, C('#4a3a2a'), M.HOUT, [0, 99]); }
      const sp = new THREE.Sprite(VUUR); sp.position.set(x, y + .35, z); sp.scale.setScalar(.9 * s); sp.userData.s = .9 * s; sp.userData.z = R() * 9; groep.add(sp); vuren.push(sp); bronnen.push({ x, y: y + .4, z, sterk: .7 * s, donker: .1 }); };
    const mandje = (x, z, col = '#8a6a44') => { const y = gy(x, z); g.prism(Array.from({ length: 7 }, (_, q) => [x + Math.cos(q * .9) * .22, z + Math.sin(q * .9) * .22]), y - .02, y + .3, C(col), M.HOUT, [0, 99], {}); };
    // een schoof: smalle bundel halmen, gebonden, met de aren breder bovenaan
    const schoof = (x, z, a) => { const y = gy(x, z), k = C('#d6b56c').multiplyScalar(.88 + R() * .2), ring = (r, n = 6) => Array.from({ length: n }, (_, q) => [x + Math.cos(q * 6.283 / n + a) * r, z + Math.sin(q * 6.283 / n + a) * r]);
      g.prism(ring(.13), y - .05, y + .5, k, M.HOUT, [0, 99], {}); g.prism(ring(.15), y + .3, y + .36, C('#9a7a44'), M.HOUT, [0, 99], {}); g.prism(ring(.22), y + .5, y + .78, k.clone().multiplyScalar(1.06), M.HOUT, [0, 99], {}); };
    // een strohoop: getrapt naar boven toe smaller, zoals een mijt
    const mijt = (x, z, r, h, col = '#d6b56c') => { const y = gy(x, z) - .1, n = 7, m = 12, ring = [];
      for (let k = 0; k <= n; k++) { const t = k / n, rr = r * Math.sqrt(Math.max(0, 1 - Math.pow(t, 1.8))) * (k < n ? .95 + R() * .1 : 0); ring.push(Array.from({ length: m }, (_, q) => [x + Math.cos(q * 6.283 / m) * rr, y + t * h, z + Math.sin(q * 6.283 / m) * rr])); }
      for (let k = 0; k < n; k++) { const kk = C(col).multiplyScalar(.9 + k * .02 + R() * .03); for (let q = 0; q < m; q++) { const q2 = (q + 1) % m; g.quad(ring[k][q2], ring[k][q], ring[k + 1][q], ring[k + 1][q2], kk, M.HOUT, [0, 99], kk, -99); } } };
    const mat2 = (x, z, a, col, w2 = 1.6, d = 1) => { const y = gy(x, z) + .03; g.box(x, z, y, y + .03, w2, d, a, C('#cdb98e'), M.HOUT, [0, 99]); for (let k = 0; k < 14; k++) { const u = (R() - .5) * (w2 - .2), v = (R() - .5) * (d - .2); g.box(x + Math.cos(a) * u - Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v, y + .03, y + .08, .1, .1, R() * 3, C(col).multiplyScalar(.8 + R() * .3), M.HOUT, [0, 99]); } };
    const akkers = Vd.akkers || [], gaarden = Vd.gaarden || [], weiden = Vd.weiden || [], tuinen = Vd.moestuinen || [], dv = Vd.dorsvloer;
    // de schouwen: koud seizoen of avond → rook; in de Droge tijd rookt de oven (bakken)
    const koud = zes === 1 || zes === 0 || (V.SEASON?.uur ?? 12) > 18;
    for (const p of huizen()) { if (!(koud || p.soort === 'kalkoven' || p.soort === 'smidse' || (zes === 5 && (p.upgrades || []).includes('oven')))) continue; const [x, y, z] = schouw(p); bronnen.push({ x, y, z, sterk: p.soort === 'kalkoven' ? 1.4 : p.soort === 'smidse' ? .9 : .55, donker: p.soort === 'kalkoven' ? .5 : .2 }); }
    for (const c of o.rook || []) bronnen.push({ x: W.cx(c), y: gy(W.cx(c), W.cz(c)) + 1, z: W.cz(c), sterk: 1.3, donker: .45 });
    if (!uit) {   // voorbereiden: een paar mensen bij het werk dat komt, wijzen en praten; het gereedschap ligt klaar
      for (const c of kies(zes === 1 ? gaarden : zes === 4 ? akkers.concat(dv != null ? [dv] : []) : zes === 5 ? gaarden.concat(tuinen) : akkers.concat(tuinen), 4)) { const [x, z] = XZ(c); mens(x, z, R() * 6, 'wijzen'); mens(x + 1.2, z + .4, R() * 6, 'praten'); mandje(x + .6, z - .9); } }
    else if (zes === 0) {   // Zaaitijd: ploegen met de ezel, zaaiers in een rij, smeulende stoppels
      const A = kies(akkers, 6 + Math.round(I * 8)); A.forEach((c, k) => { const [x, z] = XZ(c), a = W.fieldAng ? W.fieldAng[c] || 0 : 0; if (k < 2) { mens(x, z, a, 'trekken'); const ex = x + Math.cos(a) * 1.8, ez = z + Math.sin(a) * 1.8; L.push({ id: 700500 + k, soort: 'ezel', snelheid: 0, pad: [[ex, ez], [ex + Math.cos(a) * .05, ez + Math.sin(a) * .05]] }); balk(g, [x + Math.cos(a) * .4, gy(x, z) + .5, z + Math.sin(a) * .4], [ex, gy(ex, ez) + .6, ez], .07, PAL.hout); }
        else mens(x, z, a, 'zaaien', { wie: { rol: 'boer' } }); });
      for (const c of kies(akkers, 1 + Math.round(I * 2))) { const [x, z] = XZ(c); vuurtje(x + 1, z, .6); } }
    else if (zes === 1) {   // Regentijd: olijven slaan en rapen op netten, snoeivuurtjes
      const bomen = W.trees.filter(t => gaarden.length ? gaarden.includes(V.heightAt(W, terr, t.x, t.z).i) : false).slice(0, 4 + Math.round(I * 6));
      for (const t of bomen) { const y = gy(t.x, t.z), r = 1.6 + t.s; g.prism(Array.from({ length: 8 }, (_, q) => [t.x + Math.cos(q * .785) * r, t.z + Math.sin(q * .785) * r]), y + .02, y + .05, C('#a29880'), M.HOUT, [0, 99], {});
        mens(t.x + r * .7, t.z, Math.PI, 'slaan'); mens(t.x - r * .5, t.z + r * .4, 0, 'rapen'); mandje(t.x, t.z - r * .8, '#7a5a3c'); }
      for (const c of kies(gaarden, 1 + Math.round(I * 2))) { const [x, z] = XZ(c); vuurtje(x, z, .8); for (let k = 0; k < 5; k++) balk(g, [x + 1.2, gy(x + 1.2, z) + .1 + k * .07, z - .6 + k * .2], [x + 2.6, gy(x + 2.6, z) + .1 + k * .07, z - .3 + k * .1], .06, C('#7a6a50')); } }
    else if (zes === 2) {   // Bloeitijd: enten en snoeien, bijenkorven, spitten
      for (const t of W.trees.filter(t => gaarden.length && gaarden.includes(V.heightAt(W, terr, t.x, t.z).i)).slice(0, 3 + Math.round(I * 4))) mens(t.x + .9, t.z + .3, Math.PI, 'hakken');
      for (const c of kies(gaarden.length ? gaarden : weiden, 2)) { const [x, z] = XZ(c); for (let k = 0; k < 4; k++) { const bx = x + k * .7, by = gy(bx, z); g.prism(Array.from({ length: 8 }, (_, q) => [bx + Math.cos(q * .785) * .26, z + Math.sin(q * .785) * .26]), by + .3, by + .75, C('#c2a865'), M.HOUT, [0, 99], {}); g.box(bx, z, by, by + .3, .5, .5, 0, PAL.rots, M.DROOG, [0, 99]); } }
      for (const c of kies(tuinen.length ? tuinen : akkers, 3 + Math.round(I * 4))) { const [x, z] = XZ(c); mens(x, z, R() * 6, 'graven'); } }
    // hooien (Groeitijd en wat erna blijft): de weide wordt gemaaid; het gras ligt in zwaden, wordt gekeerd en op bergen gezet rond een
    // staak; een gemaaide weide is bleek, strogeel, tot het gras terugkomt
    const gemaaid = (c, f) => { const x = W.cx(c), z = W.cz(c), r = 1.72, pal = C('#c8bd84'), hk = (q) => [x + Math.cos((30 + 60 * q) * Math.PI / 180) * r, z + Math.sin((30 + 60 * q) * Math.PI / 180) * r];
      g.ref = [x, gy(x, z) - 2, z]; for (let q = 0; q < 6; q++) { const A = hk(q), B = hk((q + 1) % 6), col = pal.clone().multiplyScalar(.92 + hh(c * 7 + q) * .12); g.tri([x, gy(x, z) + .04, z], [B[0], gy(B[0], B[1]) + .04, B[1]], [A[0], gy(A[0], A[1]) + .04, A[1]], col, M.HOUT, [0, 99], col, -99); } g.ref = null;
      const a = W.fieldAng ? W.fieldAng[c] || 0 : 0; if (f < 1) for (let k = -1; k <= 1; k++) { const ox = -Math.sin(a) * k * .9, oz = Math.cos(a) * k * .9; balk(g, [x + ox - Math.cos(a) * 1.3, gy(x + ox, z + oz) + .09, z + oz - Math.sin(a) * 1.3], [x + ox + Math.cos(a) * 1.3, gy(x + ox, z + oz) + .09, z + oz + Math.sin(a) * 1.3], .22, C('#a8a46a')); } };
    // hooiberg (mijt): een gladde, ronde koepel rond de staak; de lagen zitten in de textuur (M.HOOI), niet in trapjes
    const hooiberg = (x, z, h) => { const y = gy(x, z), hooi = C('#b5a868'), nA = 16, nH = 8, R0 = .95 + hh(x * 3 + z) * .15; balk(g, [x, y - .2, z], [x, y + h + .5, z], .07, PAL.hout);
      const rad = t => R0 * (Math.pow(Math.max(0, 1 - Math.pow(t, 2.2)), .5) * (1 + .1 * Math.sin(t * Math.PI)) ) + .03, sc = hooi.clone().multiplyScalar(.95 + hh(x) * .08), sk = (q, l) => 1 + (hh(q * 7 + l * 3 + x) - .5) * .08;
      const pt = (q, l) => { const t = l / nH, a = q / nA * 6.2832, r0 = rad(t) * sk(q % nA, l); return [x + Math.cos(a) * r0, y - .05 + t * h, z + Math.sin(a) * r0]; };
      g.ref = [x, y + h * .35, z]; g.smoothNext(true);
      for (let l = 0; l < nH; l++) for (let q = 0; q < nA; q++) { const A = pt(q, l), B = pt(q + 1, l), Cc = pt(q + 1, l + 1), D = pt(q, l + 1);
        if (l === nH - 1) g.tri(A, B, [x, y - .05 + h + .08, z], sc, M.HOOI, [0, 99], sc, -99); else g.quad(A, B, Cc, D, sc, M.HOOI, [0, 99], sc, -99); }
      g.smoothNext(false); g.ref = null; };
    // hooiland van het spel (velden.hooiland + gemaaid: Groeitijd maaien, daarna bleek met bergen tot het gras terugkomt);
    // zonder hooiland valt het terug op een deel van de weiden in Groei- en Oogsttijd (proefscène)
    const HL = Vd.hooiland || ((zes === 3 || zes === 4) && !o.velden?.hooiland ? kies(weiden, Math.min(weiden.length, 3 + Math.round(I * 5))) : []);
    const maai = uit && zes === 3, nagras = o.gemaaid ?? (zes === 4 || zes === 5);
    if (HL.length && (maai || nagras)) {
      HL.forEach((c, k) => { const [x, z] = XZ(c); gemaaid(c, maai ? .5 : 1); if (k % 3 === 0 && (nagras || hh(c + 7) < .5)) hooiberg(x + .6, z - .4, 1.6 + hh(c) * .5);
        if (maai && k < 3 + Math.round(I * 4)) { const a = W.fieldAng ? W.fieldAng[c] || 0 : 0; mens(x - 1, z + .5, a, k % 3 === 2 ? 'stapelen' : 'maaien', { wie: { rol: 'boer' } }); if (k < 2) mens(x + 1.2, z, a + Math.PI, 'rapen'); } }); }
    else if (zes === 3) {   // Groeitijd: wieden, water dragen, schapen scheren
      for (const c of kies(akkers.concat(tuinen), 4 + Math.round(I * 8))) { const [x, z] = XZ(c); mens(x, z, R() * 6, 'rapen'); }
      for (const c of kies(tuinen, 2)) { const [x, z] = XZ(c); mens(x + 1, z, R() * 6, 'dragen', { last: 'water' }); }
      for (const c of kies(weiden, 1)) { const [x, z] = XZ(c), y = gy(x, z); mens(x, z, 0, 'kneden'); mens(x + 1.1, z + .4, Math.PI, 'praten'); g.prism(Array.from({ length: 7 }, (_, q) => [x + .9 + Math.cos(q * .9) * .5, z - .8 + Math.sin(q * .9) * .5]), y - .05, y + .45, C('#ece4d0'), M.HOUT, [0, 99], {}); } }
    else if (zes === 4) {   // Oogsttijd: maaien en binden, schoven; dorsen met de ezel op de vloer, wannen, stro
      const A = kies(akkers, 6 + Math.round(I * 10)); A.forEach((c, k) => { const [x, z] = XZ(c), a = W.fieldAng ? W.fieldAng[c] || 0 : 0; mens(x, z, a, k % 3 === 2 ? 'stapelen' : 'maaien', { wie: { rol: 'boer' } }); for (let q = 0; q < 3; q++) schoof(x - 1.4 + q * .7, z + 1.2, a); });
      if (dv != null) { const x = W.cx(dv), z = W.cz(dv), y = gy(x, z); L.push({ id: 700600, soort: 'ezel', snelheid: .55, pad: Array.from({ length: 25 }, (_, q) => [x + Math.cos(q * Math.PI / 12) * 1.9, z + Math.sin(q * Math.PI / 12) * 1.9]) });
        mens(x + 2.6, z, Math.PI, 'hoeden'); mens(x - 3, z + 1.2, 0, 'slaan'); mens(x - 3, z - 1, 0, 'zaaien');
        g.prism(Array.from({ length: 10 }, (_, q) => [x + Math.cos(q * .628) * 2.4, z + Math.sin(q * .628) * 2.4]), y + .01, y + .1, C('#d6b56c'), M.HOUT, [0, 99], {});
        mijt(x + 4.2, z, 1.3, 1.9); } }
    else {   // Droge tijd: druiven en vijgen drogen op matten en daken, water halen
      for (const c of kies(gaarden.length ? gaarden : akkers, 2 + Math.round(I * 3))) { const [x, z] = XZ(c); mat2(x, z, R() * 3, R() < .5 ? '#5a2e4a' : '#8a6a3a'); mens(x + 1.2, z, Math.PI, 'rapen'); }
      for (const p of huizen().filter(p => p.soort === 'huis').slice(0, 4)) { const x = W.cx(p.cel), z = W.cz(p.cel), y = gy(x, z) + 2.8 + .48; g.box(x - .8, z, y, y + .03, 1.6, 1.1, p.hoek || 0, C('#cdb98e'), M.HOUT, [0, 99]); for (let k = 0; k < 12; k++) g.box(x - .8 + (R() - .5) * 1.3, z + (R() - .5) * .9, y + .03, y + .08, .1, .1, 0, C(R() < .5 ? '#5a2e4a' : '#8a6a3a'), M.HOUT, [0, 99]); }
      for (const c of kies(tuinen.concat(akkers), 2)) { const [x, z] = XZ(c); mens(x, z, R() * 6, 'dragen', { last: 'water' }); } }
    if (g.p.length) { mesh = new THREE.Mesh(g.geometry(), mat); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.kind = 'seizoenswerk'; groep.add(mesh); }
    // ezels met een eigen pad (staan aan de ploeg, draaien rond op de dorsvloer): de lopers kennen alleen routes over cellen, dus het pad wordt hier ingevuld
    volk.zet(L.map(l => l.pad ? { ...l, route: [0], pad: undefined } : l));
    for (const l of volk.lijst) { const o = L.find(q => q.id === l.id); if (!o?.pad) continue;
      l.pts = o.pad.map(([x, z]) => [x, gy(x, z), z]); l.acc = [0]; let len = 0; for (let i = 1; i < l.pts.length; i++) { len += Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][2] - l.pts[i - 1][2]); l.acc.push(len); } l.len = len; l.d = 0; l.dir = 1; l.sp = o.snelheid ?? .9; }
    maakRook(bronnen);
    return { figuren: L.length, rook: bronnen.length, vuren: vuren.length };
  }
  function balk(g, A, B, d, col) { const L = Math.hypot(B[0] - A[0], B[2] - A[2]); g.box((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, Math.min(A[1], B[1]) - d / 2, Math.max(A[1], B[1]) + d / 2, L, d, Math.atan2(B[2] - A[2], B[0] - A[0]), col, M.HOUT, [0, 99]); }
  let tt = 0;
  function update(dt, t) { tt = t; volk.update(dt, t);
    if (rook) { const u = rook.material.uniforms; u.uT.value = t; u.uSchaal.value = (window.innerHeight || 700) * .9; u.uLicht.value = .3 + .7 * Math.max(0, Math.min(1, ((V.U?.uSunDir?.value?.y ?? 1) + .1) / .3));
      const wd = V.U?.uWindDir?.value; if (wd) u.uWind.value.set(wd.x, wd.y); }
    for (const v of vuren) v.scale.setScalar(v.userData.s * (.8 + .15 * Math.sin(t * 9 + v.userData.z) + .08 * Math.sin(t * 23 + v.userData.z * 2)));
  }
  function weg() { laatst = null; if (mesh) { groep.remove(mesh); mesh.geometry.dispose(); mesh = null; } for (const v of vuren) groep.remove(v); vuren = []; maakRook([]); volk.zet([]); }
  return { zet, weg, update, get laatst() { return laatst; }, get figuren() { return volk.lijst; } };
}
