/* Kasteelbouwer – wereldgenerator (spoor 1). Pure data, geen three.js, draait ook in node.
   Volgt 'Kasteelbouwer: vernaculaire bouwregels': R1-R8 (gebouwen), O1-O8 (omgeving), N1-N4 (natuur).
   Raster zoals core.js: zeshoeken punt boven, odd-r. Cel (x, y), i = y*W + x.
   Celcentrum in meter: x = (x + 0.5*(y&1)) * 3, z = y * √3/2 * 3. 1 niveau = 1,2 m, grond = 0,6 + lev*1,2. */

export const CELL = 3, LEVEL = 1.2, SQ3 = Math.sqrt(3), RAD = CELL / SQ3; // RAD = straal tot hoekpunt
export const PARAMS = {
  W: 224, H: 200, generaties: 16, jaarStart: 800, jaarPerGen: 25,
  dorpen: 5, dorpAfstand: 30, huizenPerGen: [0, 3], kansAanbouw: 0.35, maxKamers: 4,
  kansVerdieping: 0.35, kansDakkamer: 0.25, kansToren: 0.06, ruine: 0.07, terrasAfstand: 6,
  windRichting: 270, houtIndex: 0.45, geoSchaal: 70, buurVerschilMin: 2,
  bedDrempel: 45, rivierDrempel: 520,
};
// soorten cel
export const K = { NAT: 0, ROTS: 1, RIVIER: 2, BEDDING: 3, ZEE: 4, STRAND: 5, TERRAS: 6, HUIS: 7, HOF: 8, PAD: 9, PLEIN: 10, FORT: 11, GRACHT: 12, DORS: 13, WEIDE: 14, AKKER: 15, BOOMGAARD: 16, GROEVE: 17, WERF: 18, TUIN: 19, ZOUT: 20 };
export const FLAT = new Set([K.RIVIER, K.ZEE, K.TERRAS, K.HUIS, K.HOF, K.PLEIN, K.FORT, K.DORS, K.GROEVE, K.WERF]);
export const GEO = ['kalk', 'basalt', 'leem'];
export const TREES = ['olijf', 'vijg', 'cipres', 'den', 'parasolden', 'ceder', 'taxus', 'eik', 'johannesbrood', 'esdoorn', 'plataan', 'populier', 'oleander', 'tamarisk', 'struik', 'kussen', 'wijnrank', 'jeneverbes', 'amandel', 'granaat', 'brem', 'tijm', 'asfodel', 'riet', 'mastiek', 'steeneik', 'aleppoden', 'kapper', 'ferula', 'wegedoorn', 'steenlinde', 'mirte'];
export const T = Object.fromEntries(TREES.map((n, i) => [n, i]));

export function rng(seed) {
  let a = seed >>> 0 || 1;
  const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  return f;
}
export const toAxial = (x, y) => [x - ((y - (y & 1)) >> 1), y];
export const fromAxial = (q, r) => [q + ((r - (r & 1)) >> 1), r];
export const groundY = lev => 0.6 + lev * LEVEL;

function makeNoise(seed) {
  const R = rng(seed), P = new Uint16Array(512), G = [];
  for (let i = 0; i < 256; i++) { P[i] = i; const a = R() * Math.PI * 2; G.push([Math.cos(a), Math.sin(a)]); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const n2 = (x, y) => {
    const X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, xi = X & 255, yi = Y & 255;
    const g = (h, dx, dy) => { const v = G[h & 255]; return v[0] * dx + v[1] * dy; };
    const a = g(P[P[xi] + yi], xf, yf), b = g(P[P[xi + 1] + yi], xf - 1, yf), c = g(P[P[xi] + yi + 1], xf, yf - 1), d = g(P[P[xi + 1] + yi + 1], xf - 1, yf - 1);
    const u = fade(xf), v = fade(yf);
    return (a + u * (b - a)) + v * ((c + u * (d - c)) - (a + u * (b - a)));
  };
  n2.fbm = (x, y, oct = 5) => { let s = 0, a = 1, f = 1, n = 0; for (let k = 0; k < oct; k++) { s += a * n2(x * f + k * 17.3, y * f - k * 9.1); n += a; a *= .5; f *= 2.03; } return s / n; };
  n2.ridge = (x, y, oct = 4) => { let s = 0, a = 1, f = 1, n = 0; for (let k = 0; k < oct; k++) { const r = 1 - Math.abs(n2(x * f + k * 5.1, y * f)) * 1.5; s += a * r * r; n += a; a *= .5; f *= 2.1; } return s / n; };
  return n2;
}

/* ---------- het karakter van een eiland ---------- */
export const GESTEENTE = {
  kalk: { naam: 'kalksteen', seq: [0, 0, 2, 0, 0, 2, 0, 3, 0, 0, 2, 0], lava: -.32,
    kleur: { kalk: '#DED6C4', kalkSchaduw: '#ADA493', rots: '#CBC2AF', rotsDonker: '#958B7B', grind: '#D3CDC0', zand: '#E2D7BC', mergel: '#CFC3A2' } },
  zandsteen: { naam: 'rode zandsteen', seq: [3, 3, 2, 3, 0, 3, 3, 2, 3, 3, 0, 3], lava: -.32,
    kleur: { kalk: '#D4B79A', kalkSchaduw: '#A3836A', rots: '#B68E70', rotsDonker: '#8A6550', zandsteen: '#B0694A', grind: '#C9A487', zand: '#D9B48F', leem: '#CF9E78' } },
  vulkanisch: { naam: 'lava en tufsteen', seq: [1, 3, 1, 2, 3, 1, 1, 3, 2, 1, 3, 1], lava: .05,
    kleur: { kalk: '#C9BBA4', kalkSchaduw: '#8E8476', rots: '#8C847A', rotsDonker: '#5E5750', basalt: '#57504B', zandsteen: '#C7A574', grind: '#8F887F', zand: '#A39B8F', mergel: '#B9A88A' } },
  gemengd: { naam: 'kalk, mergel en zandsteen', seq: [0, 2, 0, 3, 2, 0, 0, 2, 3, 3, 0, 2], lava: -.22, kleur: {} },
};
export function eilandKarakter(seed) {
  const r = rng(seed * 31 + 5), pick = a => a[Math.floor(r() * a.length)], span = (a, b) => a + r() * (b - a);
  const gesteente = pick(['kalk', 'kalk', 'zandsteen', 'vulkanisch', 'gemengd', 'gemengd']);
  const regen = r() < .3 ? span(.45, .7) : r() < .75 ? span(.75, 1.15) : span(1.2, 1.5);
  const grillig = span(.35, 1.35), kliffen = r() < .5;
  const k = {
    gesteente, regen, grillig, relief: span(.7, 1.3), kustHard: kliffen ? span(.15, .45) : span(-.6, -.25), glooiing: kliffen ? 0 : span(.4, 1),
    bos: Math.max(.25, Math.min(1.7, span(.4, 1.3) * (.6 + .5 * regen))), laagDikte: span(4, 7.5), helling: [span(-.025, .025), span(-.02, .02)],
    meer: regen > 1.2 || (regen > 1 && r() < .3),
    grootte: span(.76, 1.05), rek: span(.8, 1.25), dalen: span(-.02, .14), midden: [span(-.08, .08), span(-.06, .06)],
  };
  // gekantelde aardlagen: het hele eiland is een schuin opgeheven blok. Naar één kant (de rugzijde) helt het zacht, evenwijdig aan de lagen,
  // tot een glooiende kust met stranden; aan de andere kant breken de lagen af in een steile wand (de kopzijde) met kliffen en kloven.
  // dir: richting waarin de lagen zakken (in kaartcoördinaten, 0 = oost, π/2 = zuid); kam: waar de top ligt (-1 = kust aan de kopzijde);
  // sterk: hoe uitgesproken (0 = de oude koepel); breed: hoe snel de kopzijde afbreekt.
  k.kantel = { dir: r() * Math.PI * 2, kam: span(-.8, -.55), sterk: span(.7, 1), breed: span(.1, .22), kloven: span(.6, 1.2) };
  k.kustHard = k.kustHard * .5 - .1;   // kliffen of stranden hangen nu vooral af van de kant van het eiland
  // bodemschatten volgen het gesteente
  const S = { kalk: ['marmer', 'kalk', 'klei'], zandsteen: ['ijzer', 'oker', 'klei'], vulkanisch: ['puimsteen', 'zwavel', 'obsidiaan', 'koper'], gemengd: ['klei', 'kalk', 'lood en zilver'] }[gesteente];
  k.schatten = S.filter(() => r() < .7); if (!k.schatten.length) k.schatten = [S[0]];
  k.beschrijving = [
    `Een ${regen < .72 ? 'droog' : regen > 1.18 ? 'nat' : ''} eiland van ${GESTEENTE[gesteente].naam}`.replace('Een  ', 'Een '),
    (() => { const ri = d => ['oosten', 'zuidoosten', 'zuiden', 'zuidwesten', 'westen', 'noordwesten', 'noorden', 'noordoosten'][((Math.round(d / (Math.PI / 4)) % 8) + 8) % 8];   // z naar onder = zuid
      return `het glooit zacht naar het ${ri(k.kantel.dir)} en breekt in het ${ri(k.kantel.dir + Math.PI)} af in kliffen en kloven`; })(),
    grillig > 1 ? 'grillig van vorm' : grillig < .6 ? 'gedrongen en rond' : '',
    k.bos > 1.1 ? 'veel bos' : k.bos < .55 ? 'weinig hout' : '',
    k.meer ? 'een meer in de bergen' : regen < .72 ? 'amper water' : '',
    'in de grond: ' + k.schatten.join(', '),
  ].filter(Boolean).join(', ') + '.';
  return k;
}

const smoothDal = t => { const u = Math.min(1, Math.max(0, t / .3)); return u * u * (3 - 2 * u); };
/* ---------- de wereld ---------- */
export function generateWorld(seed = 1, over = {}) {
  const P = { ...PARAMS, ...over }, W = P.W, H = P.H, N = W * H, R = rng(seed * 7919 + 13);
  const nA = makeNoise(seed), nB = makeNoise(seed + 77), nC = makeNoise(seed + 151);
  const yearOf = g => P.jaarStart + g * P.jaarPerGen;
  // elk eiland is uniek: een eigen karakter uit de seed (reliëf, kust, gesteente, regen, begroeiing, bodemschatten)
  const KR = over.karakter || eilandKarakter(seed);
  P.rivierDrempel = Math.round(P.rivierDrempel / KR.regen); P.bedDrempel = Math.round(P.bedDrempel / Math.sqrt(KR.regen)); P.houtIndex = Math.min(.9, P.houtIndex * KR.bos);
  const w = {
    seed, P, W, H, N, CELL, LEVEL, yearOf, karakter: KR, naam: dorpNaam(rng(seed * 104729 + 7)),
    hm: new Float32Array(N), lev: new Int16Array(N), kind: new Uint8Array(N), gen: new Int8Array(N),
    geo: new Uint8Array(N), acc: new Float32Array(N), down: new Int32Array(N).fill(-1), moist: new Float32Array(N),
    aspectN: new Float32Array(N), zone: new Float32Array(N), path: new Uint16Array(N), owner: new Int32Array(N).fill(-1),
    graze: new Uint8Array(N), cliff: new Uint8Array(N), flood: new Uint8Array(N),
    route: new Uint8Array(N), leveled: new Uint8Array(N), paved: new Uint8Array(N), crop: new Uint8Array(N), field: new Int16Array(N).fill(-1), fieldAng: new Float32Array(N),
    works: [], bridges: [], quarries: [], fields: [], chronicle: [], people: [], busy: new Uint8Array(N),
    houses: [], villages: [], plazas: [], trees: [], herds: [], props: [], fort: null, springs: [], notes: new Map(),
  };
  const cx = i => ((i % W) + 0.5 * ((i / W | 0) & 1)) * CELL, cz = i => (i / W | 0) * SQ3 / 2 * CELL;
  w.cx = cx; w.cz = cz;
  const nb = new Array(N);
  for (let i = 0; i < N; i++) {
    const x = i % W, y = i / W | 0, o = [];
    for (const [dx, dy] of (y & 1 ? [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]] : [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]])) {
      const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < W && b < H) o.push(b * W + a);
    }
    nb[i] = o;
  }
  w.nb = nb;
  const hexDist = (a, b) => { const [q1, r1] = toAxial(a % W, a / W | 0), [q2, r2] = toAxial(b % W, b / W | 0); return (Math.abs(q1 - q2) + Math.abs(r1 - r2) + Math.abs(q1 + r1 - q2 - r2)) / 2; };
  w.hexDist = hexDist;
  const edgeDist = i => Math.min(i % W, W - 1 - i % W, i / W | 0, H - 1 - (i / W | 0));

  /* N1 en terrein: een eiland, bergrug in het midden, zee rondom, ruggen en kliffen */
  const XM = W * CELL, ZM = H * SQ3 / 2 * CELL;
  // de lagen: een pakket van kalksteen, mergel en zandsteen, licht hellend en zacht geplooid; basalt alleen als oude lavastroom bovenop
  const KT = KR.kantel || { dir: 0, kam: -.6, sterk: 0, breed: .2, kloven: 0 }, kU = Math.cos(KT.dir), kV = Math.sin(KT.dir);
  // de lagen hellen zoals de rugzijde: op die kant loopt het land evenwijdig aan één harde laag (een laagvlak), aan de kopzijde snijdt het ze af
  const dipM = 62 * KR.relief * KT.sterk / (1 - KT.kam) * 2 / (Math.min(XM, ZM) * .95 * KR.grootte);
  const STRAT = { T: KR.laagDikte, dx: KR.helling[0] * .4 + dipM * kU, dz: KR.helling[1] * .4 + dipM * kV }, SEQ = GESTEENTE[KR.gesteente].seq, HARD = { 0: 1, 1: .9, 2: .12, 3: .65 };
  const layerAt = (x, z, h) => {
    const s = h + x * STRAT.dx + z * STRAT.dz + nB.fbm(x / 420 + 9, z / 420 - 3, 2) * 16, Lf = s / STRAT.T, L = Math.floor(Lf);
    let type = SEQ[((L % SEQ.length) + SEQ.length) % SEQ.length]; const laag = type;
    if (h > 30 && nB.fbm(x / P.geoSchaal + 40, z / P.geoSchaal, 3) < GESTEENTE[KR.gesteente].lava) type = 1;   // lavakap (op een vulkanisch eiland veel meer)
    return { s, L, f: Lf - L, type, laag };
  };
  w.layerAt = layerAt; w.LAYERNAME = { 0: 'kalksteen', 1: 'basalt', 2: 'mergel', 3: 'zandsteen' }; w.HARD = HARD;
  const baseH = (x, z) => {
    // een eiland: 'nz' is de afstand van het hart van het eiland naar de kust (0 midden, ~.85 kustlijn, >1 open zee)
    const u = (x / XM - .5) * 2, v = (z / ZM - .53) * 2, ang = Math.atan2(v, u);
    // de kustlijn: grote lobben (schiereilanden, diepe baaien) en kleinere kapen
    const shape = 1 + nA.fbm(Math.cos(ang) * 1.1 + 7, Math.sin(ang) * 1.1 - 4, 3) * .75 * KR.grillig + nC.fbm(Math.cos(ang) * 3.2 - 9, Math.sin(ang) * 3.2 + 2, 2) * .32 * KR.grillig + nB.fbm(x / 110 - 20, z / 110 + 11, 3) * .26 * (.5 + .5 * KR.grillig);
    // (de tweede term houdt het eiland weg van de rand van de kaart)
    const nz = Math.max(Math.hypot((u - KR.midden[0]) * 1.02 * KR.rek, (v - KR.midden[1]) * 1.08 / KR.rek) / Math.max(.45, shape * KR.grootte), .6 + (Math.max(Math.abs(u), Math.abs(v)) - .72) * 2.2), north0 = Math.pow(Math.max(0, 1 - nz), 1.15);
    // kanteling: a = plaats langs de hellingsrichting (-1 kopzijde .. +1 rugzijde, zelfde maat als nz)
    const a = ((u - KR.midden[0]) * kU * KR.rek + (v - KR.midden[1]) * kV / KR.rek) / Math.max(.45, shape * KR.grootte);
    const kop = Math.min(1, Math.max(0, (KT.kam - a) / KT.breed)), rugE = Math.max(0, 1 - (a - KT.kam) / (1.02 - KT.kam));
    const eK = a < KT.kam ? 1 - kop * kop * (3 - 2 * kop) : rugE;   // aan de kopzijde een steile val, aan de rugzijde een vlak dat zacht zakt
    const rugKant = Math.min(1, Math.max(0, (a - KT.kam) / .5));   // 0 aan de kam en de kopzijde, 1 op de rug
    const north = north0 * (1 - KT.sterk) + KT.sterk * eK * Math.min(1, Math.max(0, (1 - nz) / .1 + .15)) * (.75 + .25 * Math.min(1, north0 * 3));
    let h = (8 - KR.glooiing * 4) * (1 - KT.sterk * rugKant * Math.min(1, Math.max(0, (nz - .55) / .3)) * .75) + north * 62 * KR.relief;   // op de rug loopt het land zacht uit in zee
    const rug = (nA.ridge(x / 210, z / 210) - .35) * 58 * (0.35 + north), golf = nB.fbm(x / 90, z / 90, 4) * 16, fijn = nC.fbm(x / 34, z / 34, 3) * 4;
    // ruime valleien: op een deel van het eiland (grote vlekken, ~een derde van het land) zakken de ruggen en het fijne reliëf weg
    // tot een brede, zacht glooiende kom; het hart van het gebergte en de kustkapen blijven grillig
    const dal = smoothDal(nC.fbm(x / 300 + 50, z / 300 - 20, 2) + KR.dalen) * (1 - smoothDal((north - .55) * 3)) * (1 - smoothDal((nz - .78) * 6));
    const glad = 1 - KT.sterk * rugKant * .55;   // de rug is een laagvlak: minder ruggen en bulten, wel de dalen die de beken erin snijden
    h += (rug * (1 - dal * .85) + golf * (1 - dal * .6)) * glad + fijn * (1 - dal * .7) - dal * north * 18 * KR.relief;
    // kust: harde rots (kapen) houdt stand en breekt af als klif; zachte grond slijt weg tot baaien met strand
    const cn = nB.fbm(x / 120, z / 120 + 3, 2) * .5;
    const hard = Math.min(1, Math.max(0, nA.fbm(x / 150 + 31, z / 150 - 7, 2) * 2.6 + .15 + KR.kustHard - KT.sterk * (a > 0 ? a * 2.2 : a * 1.1)));   // kopzijde: kliffen; rugzijde: glooiende stranden
    const cS = Math.min(1, Math.max(0, (nz - .78) / .18 + cn + nC.fbm(x / 75 + 5, z / 75 + 1.5, 2) * .9));   // baaien en landtongen
    const cH = Math.min(1, Math.max(0, (nz - .9) / .045 + cn * .4));
    const coast = cS + (cH - cS) * hard * hard * (3 - 2 * hard);
    // rugzijde: het laagvlak duikt zacht onder de zee; het land loopt in een flauwe helling uit naar het strand
    if (rugKant > 0) { const strandH = 1.2 + Math.max(0, .9 - nz) * 55; h -= (h - Math.min(h, strandH)) * rugKant * KT.sterk * (1 - hard); }
    h += hard * Math.max(0, Math.min(1, (nz - .7) / .1)) * (1 - coast) * 7;   // het kaapplateau
    h -= coast * coast * (h + 6);
    // brandingspilaren: losgeslagen rotsen voor een klif
    if (hard > .55 && nz > .9 && nz < .975) { const st = nC.fbm(x / 9 + 13, z / 9, 2); if (st > .38) h = Math.max(h, 3 + (st - .38) * 40); }
    if (nz > 1) h = Math.min(h, -2 - (nz - 1) * 40);
    // geologische lagen (macro en medio): harde lagen staan als rotswand met een vlakke bank erboven, zachte lagen slijten tot glooiingen
    let band = 0;
    if (h > 4) {
      const ly = layerAt(x, z, h), hd = HARD[ly.type], reg = .55 + Math.max(0, nC.fbm(x / 160 + 50, z / 160, 2)) * 1.1;
      const amt = Math.min(.6, hd * .45 * reg * reg * Math.min(1, (h - 4) / 8));
      const g2 = ly.type === 2 ? ly.f : 1 - Math.pow(1 - ly.f, 2.2);          // in harde lagen: steile voet, vlakke bovenkant
      h += (STRAT.T * (ly.L + g2) - ly.s) * amt;
      band = hd * amt * 2.4;
    }
    baseH.band = band;
    return h;
  };
  w.baseH = baseH;
  w.band = new Uint8Array(N);
  for (let i = 0; i < N; i++) { w.hm[i] = baseH(cx(i), cz(i)); w.band[i] = baseH.band > .55 ? 1 : 0; }
  // depressies vullen (priority flood) zodat water altijd kan weglopen
  const filled = Float32Array.from(w.hm);
  {
    const heap = [], seen = new Uint8Array(N), push = (v, i) => { heap.push([v, i]); let k = heap.length - 1; while (k) { const p = k - 1 >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m = k; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return t; };
    for (let i = 0; i < N; i++) if (edgeDist(i) === 0 && (i / W | 0) === H - 1 || w.hm[i] < 0) { push(filled[i], i); seen[i] = 1; }
    if (!heap.length) for (let i = 0; i < N; i++) if (edgeDist(i) === 0) { push(filled[i], i); seen[i] = 1; }
    while (heap.length) {
      const [v, i] = pop();
      for (const j of nb[i]) if (!seen[j]) { seen[j] = 1; if (filled[j] <= v) filled[j] = v + 0.01; w.down[j] = i; push(filled[j], j); }
    }
  }
  // afvoer en opeenhoping
  const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => filled[b] - filled[a]);
  for (const i of order) { w.acc[i] += 1; if (w.down[i] >= 0) w.acc[w.down[i]] += w.acc[i]; }
  // insnijden: dalen en kloofjes
  // insnijden: in harde rots een smalle kloof, in zachte lagen een ondiepe, brede vallei (zie verder: dalbodem)
  for (let i = 0; i < N; i++) if (w.acc[i] > 25 && w.hm[i] > 0.5) { const hd = HARD[layerAt(cx(i), cz(i), w.hm[i]).type]; w.hm[i] -= Math.min(2 + 2.5 * hd, (.55 + .75 * hd) * Math.log2(w.acc[i] / 25)); }
  // kloven aan de kopzijde: korte, steile beken zagen diepe, smalle kerven in de wand (hoe steiler het verval, hoe dieper)
  w.kloof = new Uint8Array(N);
  if (KT.sterk > 0) for (let i = 0; i < N; i++) { if (w.acc[i] < 12 || w.hm[i] < 2) continue; const u = (cx(i) / XM - .5) * 2, v = (cz(i) / ZM - .53) * 2, a = (u - KR.midden[0]) * kU * KR.rek + (v - KR.midden[1]) * kV / KR.rek;
    if (a > KT.kam * KR.grootte + .15) continue; const dn = w.down[i]; if (dn < 0) continue; const val = filled[i] - filled[dn];
    if (val < .8) continue; const diep = Math.min(9, KT.kloven * Math.log2(w.acc[i] / 6) * Math.min(2.2, val / 1.5)); w.hm[i] -= diep; if (diep > 2.5) w.kloof[i] = 1; }
  // vloeiend maken rond de insnijding (een keer)
  { const t = Float32Array.from(w.hm); for (let i = 0; i < N; i++) if (w.acc[i] > 25) { let s = t[i] * 2, n = 2; for (const j of nb[i]) { s += Math.min(t[j], t[i] + 2.5); n++; } w.hm[i] = Math.min(t[i], s / n + .4); } }
  for (let i = 0; i < N; i++) w.lev[i] = Math.floor(w.hm[i] / LEVEL);
  w.geo0 = new Uint8Array(N); for (let i = 0; i < N; i++) w.geo0[i] = layerAt(cx(i), cz(i), w.hm[i]).type;
  const maxH = Math.max(...w.hm);
  for (let i = 0; i < N; i++) w.zone[i] = Math.max(0, w.hm[i] / maxH);

  // zee, strand, rivier en droge beddingen
  for (let i = 0; i < N; i++) if (w.hm[i] < 0.2) { w.kind[i] = K.ZEE; w.lev[i] = -1; }
  for (let i = 0; i < N; i++) if (w.kind[i] === K.NAT && nb[i].some(j => w.kind[j] === K.ZEE) && w.hm[i] < 3) w.kind[i] = K.STRAND;
  // kliffen en pilaren: hoge kustcellen zijn kale rots; kleine eilandjes zijn brandingspilaren
  w.stack = new Uint8Array(N);
  { const seen = new Uint8Array(N);
    for (let i = 0; i < N; i++) { if (w.kind[i] === K.ZEE || seen[i]) continue; const comp = [i]; seen[i] = 1; for (let k = 0; k < comp.length && comp.length < 40; k++) for (const j of nb[comp[k]]) if (!seen[j] && w.kind[j] !== K.ZEE) { seen[j] = 1; comp.push(j); }
      if (comp.length <= 6) for (const c of comp) { w.kind[c] = K.ROTS; w.stack[c] = 1; } }
    for (let i = 0; i < N; i++) if ((w.kind[i] === K.NAT || w.kind[i] === K.STRAND) && w.hm[i] >= 3 && nb[i].some(j => w.kind[j] === K.ZEE)) w.kind[i] = K.ROTS;
    for (let i = 0; i < N; i++) if (w.kind[i] === K.NAT && w.hm[i] >= 6 && nb[i].some(j => w.kind[j] === K.ROTS && !w.stack[j] && w.hm[j] < w.hm[i] - 2.2 && nb[j].some(k => w.kind[k] === K.ZEE))) w.kind[i] = K.ROTS; }
  // afstand tot de kust, in cellen (zee: hoe ver uit de kust; de zeebodem zakt mee)
  w.shore = new Float32Array(N);
  { const q = []; for (let i = 0; i < N; i++) if (w.kind[i] === K.ZEE) { w.shore[i] = 99; if (nb[i].some(j => w.kind[j] !== K.ZEE)) { w.shore[i] = 1; q.push(i); } }
    for (let k = 0; k < q.length; k++) { const i = q[k]; for (const j of nb[i]) if (w.kind[j] === K.ZEE && w.shore[j] > w.shore[i] + 1) { w.shore[j] = w.shore[i] + 1; q.push(j); } } }
  // losse rotsen in zee: vooral voor rotskusten en kapen (de zee slijt de klif terug en laat harde brokken staan),
  // een enkele ook voor een strand; dicht bij de kust meer dan verder uit. w.zeeRots[i] = 0 geen, anders hoogte boven water in dm
  w.zeeRots = new Uint8Array(N);
  { const hz = k => ((Math.imul((k ^ Math.imul((w.seed | 0) + 7, 40503)) + 1, 2654435761) >>> 0) % 10000) / 10000;
    for (let i = 0; i < N; i++) {
      if (w.kind[i] !== K.ZEE || w.shore[i] > 3) continue;
      let rots = 0, strand = 0; const seen = new Set([i]);
      for (const j of nb[i]) for (const k of [j, ...nb[j]]) { if (seen.has(k)) continue; seen.add(k); if (w.kind[k] === K.ROTS) rots++; else if (w.kind[k] === K.STRAND) strand++; }
      const kans = rots > 0 ? [0, .2, .12, .05][w.shore[i]] * Math.min(1, .4 + rots * .2) : strand > 0 ? .015 : .03 * (w.shore[i] < 3 ? 1 : 0);
      const r = hz(i); if (r >= kans) continue;
      w.zeeRots[i] = Math.max(2, Math.round((rots > 0 ? 6 + hz(i * 3 + 1) * 22 : 3 + hz(i * 3 + 1) * 8) / (w.shore[i] > 2 ? 1.6 : 1)));
    } }
  for (let i = 0; i < N; i++) {
    if (w.kind[i] !== K.NAT) continue;
    if (w.acc[i] >= P.rivierDrempel) w.kind[i] = K.RIVIER;
    else if (w.acc[i] >= P.bedDrempel) w.kind[i] = K.BEDDING;
  }
  // rivieren worden breder met het debiet: stroomafwaarts, naar de zee toe, neemt de stroom naburige lage cellen mee
  w.chan = new Int32Array(N).fill(-1);
  // een meer in de bergen: waar de rivier hoog in een vlakke kom loopt, houdt een drempel van harde rots het water op
  w.lake = new Uint8Array(N); w.lakes = [];
  if (KR.meer) { const cand = [];
    for (let i = 0; i < N; i++) { if (w.kind[i] !== K.RIVIER || w.zone[i] < .2 || w.zone[i] > .72) continue;
      let rim = 0, n = 0; for (const j of nb[i]) for (const k of nb[j]) { rim += w.hm[k] - w.hm[i]; n++; }
      cand.push([rim / n - Math.abs(w.zone[i] - .42) * 8 + Math.log2(w.acc[i]) * .3, i]); }
    cand.sort((a, b) => b[0] - a[0]);
    const R0 = 5 + Math.round(KR.regen * 3);
    for (const [, best] of cand.slice(0, 60)) {
      const h0 = w.hm[best] + 1.2, cells = [best], seen = new Set(cells);   // een rotsdrempel stuwt het water 1 niveau op
      for (let k = 0; k < cells.length; k++) for (const j of nb[cells[k]]) if (!seen.has(j)) { seen.add(j); if (hexDist(j, best) <= R0 && w.hm[j] <= h0 + 2.4 && w.kind[j] !== K.ZEE) cells.push(j); }
      for (let pass = 0; pass < 2; pass++) for (const c of [...cells]) for (const j of nb[c]) if (!seen.has(j) || !cells.includes(j)) { if (w.kind[j] !== K.ZEE && nb[j].filter(k => cells.includes(k)).length >= 4 && !cells.includes(j)) cells.push(j); }   // geen losse rotsjes in het meer
      if (cells.length < 14) continue;
      for (const c of cells) { w.kind[c] = K.RIVIER; w.hm[c] = h0 - .6; w.lev[c] = Math.floor((h0 - .6) / LEVEL); w.lake[c] = 1; w.chan[c] = best; }
      w.lakes.push({ cell: best, cells, h: h0 - .6 }); break; }
    if (!w.lakes.length) { w.karakter = { ...KR, meer: false, beschrijving: KR.beschrijving.replace(', een meer in de bergen', '') }; } }
  { const rv = []; for (let i = 0; i < N; i++) if (w.kind[i] === K.RIVIER) rv.push(i);
    rv.sort((a, b) => w.acc[b] - w.acc[a]);
    for (const i of rv) { if (w.chan[i] >= 0) continue; const wd = w.acc[i] > 8000 && w.zone[i] < .15 ? 2 : w.acc[i] > 4500 && w.zone[i] < .3 ? 1 : 0; if (!wd) continue;   // alleen de hoofdstroom, en pas laag bij de kust echt breed
      const q = [[i, 0]], seen = new Set([i]);
      while (q.length) { const [c, d] = q.shift(); if (d >= wd) continue; for (const j of nb[c]) if (!seen.has(j)) { seen.add(j); if ((w.kind[j] === K.NAT || w.kind[j] === K.BEDDING) && w.hm[j] < w.hm[i] + 6.5 && w.chan[j] < 0 && w.kind[j] !== K.ZEE) { w.kind[j] = K.RIVIER; w.chan[j] = i; w.hm[j] = Math.min(w.hm[j], w.hm[i]); q.push([j, d + 1]); } } } } }
  // de rivier slijt een dalbodem uit: de oevers zakken naar het water toe (uiterwaard), behalve waar harde rots een kloof vormt
  { const rv = []; for (let i = 0; i < N; i++) if (w.kind[i] === K.RIVIER) rv.push(i);
    const best = new Float32Array(N).fill(1e9);
    // hoe breder de rivier en hoe zachter de rots, hoe breder de dalbodem; alleen hoog in harde rots blijft het een kloof
    for (const i of rv) { const hd = HARD[w.geo0[i]], r = (w.acc[i] > 4000 ? 3 : 2) - (hd > .8 ? 1 : 0), q = [[i, 0]], seen = new Set([i]);
      const gorge = hd > .8 && w.zone[i] > .45, slope = gorge ? 2.4 : .9 + hd * 1.1;
      while (q.length) { const [c, d] = q.shift(); if (d >= r) continue; for (const j of nb[c]) if (!seen.has(j)) { seen.add(j); if (w.kind[j] === K.RIVIER || w.kind[j] === K.ZEE) continue; const lim = w.hm[i] + .55 + d * slope; if (w.hm[j] - w.hm[i] < 14 && !(gorge && w.band[j])) best[j] = Math.min(best[j], lim); q.push([j, d + 1]); } } }
    for (let i = 0; i < N; i++) if (best[i] < w.hm[i]) { w.hm[i] = best[i]; w.lev[i] = Math.floor(w.hm[i] / LEVEL); } }
  // bedding verbreden met de afvoer, overstromingszone (O/N1)
  for (let i = 0; i < N; i++) {
    if (w.kind[i] !== K.BEDDING) continue;                     // alleen droge beddingen krijgen een grindbank; rivieren houden een groene oever
    const wdt = Math.min(2, Math.floor(Math.sqrt(w.acc[i]) / 16));
    if (!wdt) continue;
    const q = [[i, 0]], seen = new Set([i]);
    while (q.length) { const [c, d] = q.shift(); if (d >= wdt) continue; for (const j of nb[c]) if (!seen.has(j)) { seen.add(j); if (w.kind[j] === K.NAT && w.hm[j] < w.hm[i] + 1.2) { w.kind[j] = K.BEDDING; q.push([j, d + 1]); } } }
  }
  // mondingen: de rivier loopt door het strand tot in zee. De laatste stroomvakken zakken geleidelijk naar zeeniveau;
  // op een harde rotskust valt ze over de klif. Waar ze zee raakt: een waaier van grind, een zandwal, een strandmeertje met riet.
  w.mouths = [];
  { const isMain = i => w.kind[i] === K.RIVIER && w.chan[i] < 0;
    for (let i = 0; i < N; i++) {
      if (!isMain(i)) continue; const d0 = w.down[i]; if (d0 < 0 || w.kind[d0] === K.RIVIER) continue;
      // volg de afvoer tot in zee
      const tail = []; let c = d0, n = 0; while (c >= 0 && w.kind[c] !== K.ZEE && n++ < 6) { tail.push(c); c = w.down[c]; }
      if (c < 0 || w.kind[c] !== K.ZEE) continue;
      if (w.mouths.some(m => hexDist(m.cell, tail.length ? tail[tail.length - 1] : i) <= 4)) continue;   // één monding per rivier
      const cliffCoast = tail.some(t => w.kind[t] === K.ROTS && w.hm[t] >= 3);
      for (const t of tail) { w.kind[t] = K.RIVIER; w.chan[t] = -1; if (!cliffCoast) w.hm[t] = Math.min(w.hm[t], .35); }
      // het benedenloop zakt geleidelijk naar de monding (estuarium), behalve op een rotskust
      if (!cliffCoast) { let u = i, k = 0; const up = []; while (u >= 0 && k++ < 8) { up.push(u); let nx = -1; for (const j of nb[u]) if (isMain(j) && w.down[j] === u) { nx = j; break; } u = nx; }
        up.forEach((u2, k2) => { const lim = .35 + k2 * .55; if (w.hm[u2] > lim) w.hm[u2] = lim; for (const j of nb[u2]) if (w.chan[j] === u2 && w.hm[j] > lim) w.hm[j] = lim; }); }
      const mouth = tail.length ? tail[tail.length - 1] : i;
      // de benedenloop en de monding worden breder: een grote rivier komt breed in zee uit, als een trechter (estuarium)
      if (!cliffCoast) { const flow = w.acc[i], base = flow > 4000 ? 2 : flow > 1500 ? 1 : 0; const chain = [];
        { let u = i, k = 0; while (u >= 0 && k++ < 9) { chain.push(u); let nx = -1; for (const j of nb[u]) if (isMain(j) && w.down[j] === u) { nx = j; break; } u = nx; } }
        const seq = [...tail.slice().reverse(), ...chain];          // van de zee landinwaarts
        seq.forEach((c0, k) => { const wd = base + (k < 2 ? 2 : k < 5 ? 1 : 0); if (!wd) return; const q = [[c0, 0]], seen = new Set([c0]);
          while (q.length) { const [c, d] = q.shift(); if (d >= wd) continue; for (const j of nb[c]) { if (seen.has(j)) continue; seen.add(j);
            if (w.kind[j] === K.ZEE || w.kind[j] === K.RIVIER || w.kind[j] === K.ROTS || w.hm[j] > w.hm[c0] + 3.5) continue;
            w.kind[j] = K.RIVIER; w.chan[j] = c0; w.hm[j] = Math.min(w.hm[j], w.hm[c0]); q.push([j, d + 1]); } } }); }
      if (!cliffCoast) { w.hm[mouth] = -.4; for (const j of nb[mouth]) if (w.chan[j] === mouth) w.hm[j] = -.4; }   // de monding ligt op zeeniveau
      const m = { cell: mouth, sea: c, cliff: cliffCoast, fan: [], lagoon: -1 };
      if (!cliffCoast) {
        // grindwaaier: lage cellen rond de monding worden bedding (in de winter lopen er geulen door)
        for (const j of nb[mouth].concat(...nb[mouth].map(q => nb[q]))) { if (j === mouth || w.kind[j] === K.ZEE || w.kind[j] === K.RIVIER || w.kind[j] === K.ROTS || w.hm[j] > 4.5) continue;
          const seaSide = nb[j].some(q => w.kind[q] === K.ZEE);
          if (seaSide) { w.kind[j] = K.STRAND; w.hm[j] = Math.min(w.hm[j], .9); }                 // de zandwal die de golven opwerpen
          else { w.kind[j] = K.BEDDING; w.hm[j] = Math.min(w.hm[j], .7 + hexDist(j, mouth) * .35); m.fan.push(j); } }
        // een strandmeertje achter de zandwal, naast de monding
        const lg = m.fan.find(j => !nb[j].some(q => w.kind[q] === K.ZEE) && nb[j].some(q => q === mouth || nb[mouth].includes(q)));
        if (lg !== undefined) { w.kind[lg] = K.RIVIER; w.hm[lg] = .3; w.chan[lg] = mouth; m.lagoon = lg; }
      }
      w.mouths.push(m);
    } }
  for (let i = 0; i < N; i++) if (w.kind[i] === K.RIVIER || w.kind[i] === K.BEDDING || w.kind[i] === K.STRAND) w.lev[i] = Math.floor(w.hm[i] / LEVEL);
  // aanlegplaatsen: een schip landt in een baai op een strand, en van daar moet je zacht het land in kunnen (geen klif erachter).
  // De beste baaien krijgen zo nodig een strand en een zachte helling: een geul die van het strand trapsgewijs (hoogstens één
  // niveau per cel) oploopt tot het land erachter, zoals de beekdalletjes en strandpaden achter echte baaien.
  {
    const zachtPad = (c0, nodig = 4) => {   // langste pad landinwaarts met stappen van hoogstens 1 niveau, vanaf het strand
      const d = new Map([[c0, 0]]), q = [c0]; let best = 0;
      for (let k = 0; k < q.length && best < nodig; k++) { const c = q[k]; for (const j of nb[c]) { if (d.has(j) || w.kind[j] === K.ZEE || w.kind[j] === K.RIVIER || Math.abs(w.lev[j] - w.lev[c]) > 1) continue; const v = d.get(c) + 1; d.set(j, v); q.push(j); if (v > best) best = v; } }
      return best;
    };
    const baai = i => { let sea = 0, land = 0; for (const j of nb[i]) for (const k of nb[j]) { if (w.kind[k] === K.ZEE) sea++; else land++; } return land / (sea + land); };
    const cand = [];
    for (let i = 0; i < N; i++) { if (w.kind[i] === K.ZEE || !nb[i].some(j => w.kind[j] === K.ZEE) || w.kind[i] === K.RIVIER) continue; if (w.hm[i] > 9) continue;
      const b = baai(i); if (b < .5) continue; cand.push({ i, s: b * 3 - w.hm[i] * .15 + (w.kind[i] === K.STRAND ? 1 : 0) }); }
    cand.sort((a, b) => b.s - a.s);
    const goed = []; for (const c of cand) { if (goed.length >= 3) break; if (goed.some(g => hexDist(g, c.i) < 25)) continue; goed.push(c.i); }
    w.landingen = [];
    for (const c0 of goed) {
      // een echt strandje: de kustcellen tot 3 cellen van het midden van de baai, zacht oplopend; de rij erachter laag en begaanbaar
      const zee = j => w.kind[j] === K.ZEE, land = j => !zee(j) && w.kind[j] !== K.RIVIER;
      const rond = [c0]; for (let k = 0; k < rond.length; k++) for (const j of nb[rond[k]]) if (!rond.includes(j) && hexDist(j, c0) <= 4) rond.push(j);
      const strand = rond.filter(j => land(j) && hexDist(j, c0) <= 3 && nb[j].some(zee));
      for (const j of strand) { w.kind[j] = K.STRAND; w.hm[j] = Math.min(w.hm[j], .45 + hexDist(j, c0) * .12); w.lev[j] = Math.floor(w.hm[j] / LEVEL); }
      for (const j of rond) if (land(j) && w.kind[j] !== K.STRAND && nb[j].some(q2 => w.kind[q2] === K.STRAND)) { if (w.hm[j] > LEVEL * 1.5) { w.hm[j] = LEVEL * 1.5; w.lev[j] = 1; } if (w.kind[j] === K.ROTS) w.kind[j] = K.NAT; }
      if (zachtPad(c0) < 6) {
        // de geul: telkens naar de buur die het verst van zee ligt, tot het land erachter bereikt is (hoogstens 14 cellen)
        let c = c0; const pad = [c0];
        for (let k = 0; k < 14; k++) {
          let nx = -1, ns = -1e9; for (const j of nb[c]) { if (pad.includes(j) || w.kind[j] === K.ZEE || w.kind[j] === K.RIVIER) continue; const s2 = -nb[j].filter(q2 => w.kind[q2] === K.ZEE).length * 3 - Math.abs(w.hm[j] - w.hm[c] - LEVEL) * .4 + hexDist(j, c0) * 2; if (s2 > ns) { ns = s2; nx = j; } }
          if (nx < 0) break; pad.push(nx);
          const doel = w.lev[c] + 1; if (w.lev[nx] <= doel) { c = nx; if (pad.length >= 5) break; continue; }
          w.lev[nx] = doel; w.hm[nx] = doel * LEVEL + .5; if (w.kind[nx] === K.ROTS) w.kind[nx] = K.NAT;
          for (const j of nb[nx]) { if (w.kind[j] === K.ZEE || pad.includes(j)) continue; if (w.lev[j] > doel + 1) { w.lev[j] = doel + 1; w.hm[j] = (doel + 1) * LEVEL + .5; if (w.kind[j] === K.ROTS) w.kind[j] = K.NAT; }   // de flanken van de geul: breed en zacht
            for (const q2 of nb[j]) if (w.kind[q2] !== K.ZEE && !pad.includes(q2) && w.lev[q2] > doel + 2) { w.lev[q2] = doel + 2; w.hm[q2] = (doel + 2) * LEVEL + .5; if (w.kind[q2] === K.ROTS) w.kind[q2] = K.NAT; } }
          c = nx;
        }
      }
      w.landingen.push(c0);
    }
  }
  // stroming: per riviercel de hoofdgeul, het verval naar de volgende cel, de snelheid; watervallen, stroomversnellingen, kommen
  w.vel = new Float32Array(N); w.fall = new Uint8Array(N); w.rapid = new Uint8Array(N); w.pool = new Uint8Array(N); w.flowTo = new Int32Array(N).fill(-1);
  for (let i = 0; i < N; i++) {
    if (w.kind[i] !== K.RIVIER) continue;
    const m = w.chan[i] >= 0 ? w.chan[i] : i; let d = w.down[m]; if (d < 0) continue;
    w.flowTo[i] = w.chan[i] >= 0 ? m : d;
    const dropL = w.lev[m] - (w.kind[d] === K.ZEE ? -1 : w.lev[d]), dh = Math.max(0, w.hm[m] - w.hm[d]);
    w.vel[i] = Math.min(1, .12 + dh / 3 * .9 + (dropL >= 1 ? .2 : 0));
    if (w.chan[i] < 0 && dropL >= 2 && w.kind[d] !== K.ZEE) { w.fall[i] = Math.min(9, dropL); w.vel[i] = 1; }
    else if (w.vel[i] > .5) w.rapid[i] = 1;
  }
  for (let i = 0; i < N; i++) if (w.fall[i]) { const d = w.down[i]; if (d >= 0 && w.kind[d] === K.RIVIER) { w.pool[d] = 1; for (const j of nb[d]) if (w.kind[j] === K.RIVIER && w.lev[j] === w.lev[d]) w.pool[j] = 1; } }
  for (const m of w.mouths) { if (m.lagoon >= 0) { w.pool[m.lagoon] = 1; w.vel[m.lagoon] = .04; } w.vel[m.cell] = Math.min(w.vel[m.cell] || .2, .25); }
  for (let i = 0; i < N; i++) if (w.pool[i]) { w.vel[i] = Math.min(w.vel[i], .3); w.rapid[i] = 0; }
  for (let i = 0; i < N; i++) if (w.lake[i]) { w.vel[i] = .02; w.fall[i] = 0; w.rapid[i] = 0; w.pool[i] = 1; w.cliff[i] = 0; w.band[i] = 0; }   // het meer ligt stil
  for (let i = 0; i < N; i++) if (w.kind[i] === K.BEDDING || w.kind[i] === K.RIVIER) for (const j of nb[i]) if ((w.kind[j] === K.NAT) && w.lev[j] <= w.lev[i] + 1) { w.flood[j] = 1; w.kind[j] = K.WEIDE; }
  for (let i = 0; i < N; i++) if (w.kind[i] === K.BEDDING || w.kind[i] === K.RIVIER) w.flood[i] = 1;

  // bronnen: aan de voet van rotswanden en hoog op hellingen
  for (let i = 0; i < N; i++) {
    const c = nb[i].some(j => w.lev[j] - w.lev[i] >= 2);
    w.cliff[i] = c && !w.lake[i] ? 1 : 0;
  }
  for (let i = 0; i < N; i++) if (w.kind[i] === K.NAT && w.cliff[i] && w.zone[i] > .12 && w.zone[i] < .7 && R() < 0.006 * KR.regen) w.springs.push(i);

  // geologie (R2) en rots
  for (let i = 0; i < N; i++) {
    const x = cx(i), z = cz(i);
    w.geo[i] = layerAt(x, z, w.hm[i]).type;                         // de laag die hier aan de oppervlakte komt
    if (w.kind[i] === K.NAT) {
      const steep = nb[i].some(j => Math.abs(w.lev[j] - w.lev[i]) >= 3);
      if (steep || nC.fbm(x / 26, z / 26, 3) > .33 || w.zone[i] > .86) w.kind[i] = K.ROTS;
    }
    // helling-oriëntatie: noordhelling (z naar boven is noord) = vochtiger
    let gx = 0, gz = 0; for (const j of nb[i]) { const d = w.hm[j] - w.hm[i]; gx += (cx(j) - x) * d; gz += (cz(j) - z) * d; }
    const gl = Math.hypot(gx, gz) || 1; w.aspectN[i] = -gz / gl * Math.min(1, gl / 40); // >0: helling kijkt naar noord
  }
  // vocht: afstand tot water
  {
    const d = new Float32Array(N).fill(99), q = [];
    for (let i = 0; i < N; i++) if (w.kind[i] === K.RIVIER || w.kind[i] === K.BEDDING) { d[i] = w.kind[i] === K.RIVIER ? 0 : 2; q.push(i); }
    for (const s of w.springs) { d[s] = 0; q.push(s); }
    for (let k = 0; k < q.length; k++) { const i = q[k]; for (const j of nb[i]) if (d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); } }
    for (let i = 0; i < N; i++) w.moist[i] = Math.min(1, (Math.max(0, 1 - d[i] / 10) * .7 + Math.max(0, w.aspectN[i]) * .3) * (.55 + .45 * KR.regen));
    w.waterDist = d;
  }

  /* ---------- het fort: op een uitloper ---------- */
  w.levNat = w.lev.slice(); w.kindNat = w.kind.slice(); // terrein vóór het fort, voor extractRegion
  {
    let best = -1, bs = -1e9;
    for (let i = 0; i < N; i++) {
      const x = i % W, y = i / W | 0; if (x < W * .25 || x > W * .75 || y < H * .14 || y > H * .5) continue;
      // uitloper: hoog, maar met veel lager terrein aan drie kanten
      let lower = 0; for (const j of nb[i]) for (const k of nb[j]) if (w.hm[k] < w.hm[i] - 1) lower++;
      const s = w.hm[i] + lower * .4 - Math.abs(x - W / 2) * .08;
      if (s > bs && w.kind[i] !== K.RIVIER && w.kind[i] !== K.BEDDING) { bs = s; best = i; }
    }
    const top = best, Lf = Math.floor(w.hm[top] / LEVEL) - 1, cells = [];
    const q = [top], seen = new Set([top]);
    // de burcht volgt de rots: alleen de kruin wordt binnenhof, in hoogstens drie treden; geen afgevlakte tafel
    while (q.length) { const c = q.shift(); cells.push(c); for (const j of nb[c]) if (!seen.has(j) && hexDist(j, top) <= 6 && w.hm[j] > w.hm[top] - 4.8 && w.kind[j] !== K.RIVIER && w.kind[j] !== K.BEDDING) { seen.add(j); q.push(j); } }
    for (const c of cells) { w.kind[c] = K.FORT; w.lev[c] = Math.max(Lf - 2, Math.min(Lf, w.lev[c])); w.gen[c] = 3; }
    // binnenring (ouder, gen 3) en buitenring (gen 10): randen van de fortvlek
    const ring = new Set(); for (const c of cells) if (hexDist(c, top) <= 8) for (const j of nb[c]) if (w.kind[j] !== K.FORT) ring.add(j);
    // gracht dwars op de nek: de kant waar het terrein het hoogst blijft
    let neck = -1, nh = -1e9; for (const j of ring) if (w.hm[j] > nh) { nh = w.hm[j]; neck = j; }
    const ditch = []; if (neck >= 0) for (const j of ring) if (hexDist(j, neck) <= 2) { ditch.push(j); }
    for (const j of ditch) { w.kind[j] = K.GRACHT; w.lev[j] = Lf - 4; w.hm[j] = (Lf - 4) * LEVEL + .6; w.gen[j] = 6; }
    // buitenring: cellen op afstand 1-3 buiten de binnenring die nog hoog liggen worden voorterrein
    const outer = []; { const q2 = [...cells], s2 = new Set(cells); for (let k = 0; k < q2.length; k++) for (const j of nb[q2[k]]) { if (s2.has(j)) continue; s2.add(j); if (w.kind[j] !== K.FORT && w.kind[j] !== K.GRACHT && hexDist(j, top) <= 10 && w.hm[j] > w.hm[top] - 11 && w.kind[j] !== K.RIVIER && w.kind[j] !== K.BEDDING) { outer.push(j); q2.push(j); } } }
    // buitenhof op terrassen die de helling volgen
    for (const i of outer) { w.kind[i] = K.FORT; w.lev[i] = Math.max(Lf - 7, Math.min(w.lev[i], Lf - 2)); w.hm[i] = w.lev[i] * LEVEL + .6; w.gen[i] = 10; }
    for (const c of cells) w.hm[c] = w.lev[c] * LEVEL + .6;
    const inner = cells;
    w.fort = { top, Lf, inner, outer, ditch, neck, gate: -1 };
    w.notes.set('fort', true);
  }
  const fortDist = new Float32Array(N).fill(99);
  { const q = []; for (let i = 0; i < N; i++) if (w.kind[i] === K.FORT || w.kind[i] === K.GRACHT) { fortDist[i] = 0; q.push(i); } for (let k = 0; k < q.length; k++) { const i = q[k]; for (const j of nb[i]) if (fortDist[j] > fortDist[i] + 1) { fortDist[j] = fortDist[i] + 1; q.push(j); } } }
  w.fortDist = fortDist;

  /* ---------- steengroeves (E2): steen dicht bij de bouwplaats, in de beste laag, liefst bergaf te slepen ---------- */
  const slopeMaxQ = i => { let m = 0; for (const j of nb[i]) m = Math.max(m, Math.abs(w.lev[j] - w.lev[i])); return m; };
  const makeQuarry = (target, minD, maxD, size, gen, until, who) => {
    let best = -1, bs = -1e9;
    for (let i = 0; i < N; i++) {
      const k = w.kind[i]; if (k !== K.ROTS && k !== K.NAT) continue;
      const d = hexDist(i, target); if (d < minD || d > maxD || edgeDist(i) < 4 || w.flood[i]) continue;
      const face = nb[i].filter(j => w.lev[j] >= w.lev[i] + 2 && (w.kind[j] === K.ROTS || w.kind[j] === K.NAT)).length;
      if (!face) continue;
      const stone = w.geo[i] === 0 ? 4 : w.geo[i] === 3 ? 3.2 : w.geo[i] === 1 ? 2.5 : -2;             // kalksteen laat zich het best hakken
      const haul = Math.max(0, w.lev[target] - w.lev[i]) * .08;                    // bergop slepen kost meer
      const s = stone + Math.min(face, 3) - d * .35 - haul + (k === K.ROTS ? 1 : 0) + R() * .5;
      if (s > bs) { bs = s; best = i; }
    }
    if (best < 0) return null;
    const floor = w.lev[best], cells = [best], seen = new Set([best]);
    for (let k = 0; k < cells.length && cells.length < size; k++) for (const j of nb[cells[k]]) {
      if (seen.has(j) || cells.length >= size) continue; seen.add(j);
      if ((w.kind[j] === K.ROTS || w.kind[j] === K.NAT) && w.lev[j] >= floor && w.lev[j] <= floor + 3 && !w.flood[j] && fortDist[j] > 2) cells.push(j);
    }
    for (const c of cells) { const bench = w.lev[c] >= floor + 3 ? 1 : 0; w.kind[c] = K.GROEVE; w.gen[c] = gen; w.lev[c] = floor + bench; w.hm[c] = (floor + bench) * LEVEL + .6; }
    // werf: vlakke plek naast de groeve, waar de steenkappers de blokken op maat hakken
    let yard = -1, ys = -1e9;
    for (const c of cells) for (const j of nb[c]) if ((w.kind[j] === K.NAT || w.kind[j] === K.ROTS) && Math.abs(w.lev[j] - floor) <= 1 && !w.flood[j]) { const s = -hexDist(j, target) * .3 - slopeMaxQ(j); if (s > ys) { ys = s; yard = j; } }
    if (yard >= 0) { w.kind[yard] = K.WERF; w.gen[yard] = gen; w.lev[yard] = floor; w.hm[yard] = floor * LEVEL + .6; }
    // puin: wat niet bruikbaar is, gaat de helling af
    let low = -1, lv = 1e9; for (const c of cells) for (const j of nb[c]) if (w.kind[j] === K.NAT && w.lev[j] < lv && w.lev[j] < floor) { lv = w.lev[j]; low = j; }
    const q = { cells, yard, spoil: low, gen, until, stone: w.geo[best], who, target };
    if (low >= 0) w.works.push({ type: 'puin', cell: low, gen, q });
    if (w.geo[best] === 0 && yard >= 0) { const k2 = nb[yard].find(j => w.kind[j] === K.NAT && !w.flood[j]); if (k2 !== undefined) w.works.push({ type: 'kalkoven', cell: k2, gen: gen + 1, q }); }
    w.quarries.push(q);
    return q;
  };
  // het fort: de gracht leverde de eerste steen (zoals bij Saône); de groeve levert de rest
  makeQuarry(w.fort.top, 6, 34, 7, 2, 13, 'fort');

  // natuur: alleen het land zoals het is (geologie, water, begroeiing), zonder dorpen; startpunt voor de settlerlaag
  /* ---------- maquis: dichte struikzones, schuilplaats voor wild (N3) ----------
     kleine bosjes van een twintigtal cellen en een of twee uitgestrekte zones met open plekken; meer op natte, bosrijke eilanden */
  w.maquis = new Float32Array(N); w.maquisZones = [];
  { const big = []; const nBig = 1 + (KR.bos > .9 ? 1 : 0) + (KR.bos > 1.3 ? 1 : 0);
    const ok = i => (w.kind[i] === K.NAT || (w.kind[i] === K.ROTS && slopeMax0(i) <= 2)) && w.zone[i] > .06 && w.zone[i] < .62;
    function slopeMax0(i) { let m = 0; for (const j of nb[i]) m = Math.max(m, Math.abs(w.lev[j] - w.lev[i])); return m; }
    const pool = []; for (let i = 0; i < N; i++) if (ok(i) && w.zone[i] > .15 && w.zone[i] < .5) pool.push(i);
    for (let k = 0; k < nBig && pool.length; k++) { let c = pool[Math.floor(R() * pool.length)]; for (let t = 0; t < 20 && big.some(b => hexDist(b.c, c) < 40); t++) c = pool[Math.floor(R() * pool.length)]; big.push({ c, r: 12 + R() * 9 }); }
    const thr = .3 - (KR.bos - 1) * .12;
    for (let i = 0; i < N; i++) {
      if (!ok(i)) continue;
      const x = cx(i), z = cz(i);
      let v = nC.fbm(x / 40 + 70, z / 40 - 30, 3) + Math.max(0, w.aspectN[i]) * .12 + (w.moist[i] - .4) * .2;
      for (const b of big) { const d = hexDist(i, b.c) / b.r; if (d < 1.3) v += .55 * Math.max(0, 1 - d * d * .75); }
      if (v < thr) continue;
      const open = nB.fbm(x / 8 - 11, z / 8 + 4, 2) > .3;                 // kleine open plekken in het struikgewas
      w.maquis[i] = open ? .15 : Math.min(1, .5 + (v - thr) * 1.6);
    }
    // zones: samenhangende dichte stukken; te kleine snippers vallen weg
    const seen = new Uint8Array(N);
    for (let i = 0; i < N; i++) { if (seen[i] || w.maquis[i] < .45) continue; const cells = [i]; seen[i] = 1;
      for (let k = 0; k < cells.length; k++) for (const j of nb[cells[k]]) if (!seen[j] && w.maquis[j] > 0) { seen[j] = 1; cells.push(j); }
      if (cells.filter(c => w.maquis[c] >= .45).length < 10) { for (const c of cells) w.maquis[c] = 0; continue; }
      w.maquisZones.push({ id: w.maquisZones.length, cells, dicht: cells.filter(c => w.maquis[c] >= .45).length }); } }
  // natuur-modus (spel): geen dorpen, maar de bouwregels voor huizen (growHouse) worden wel klaargezet, verderop
  /* ---------- dorpen: plaats (R3 groeiregel 1) ---------- */
  const buildable = i => (w.kind[i] === K.NAT || w.kind[i] === K.ROTS && (!nb[i].some(j => Math.abs(w.lev[j] - w.lev[i]) >= 3) || w.townZone && w.townZone[i] && !nb[i].some(j => Math.abs(w.lev[j] - w.lev[i]) >= 5))) && !w.flood[i] && (fortDist[i] > 3 || fortDist[i] >= 2 && w.townZone && w.townZone[i]) && edgeDist(i) > 3 && w.zone[i] > .04;
  const slopeMax = i => { let m = 0; for (const j of nb[i]) m = Math.max(m, Math.abs(w.lev[j] - w.lev[i])); return m; };
  const placeScore = i => {
    if (!buildable(i)) return -1e9;
    let s = 0; const z = w.zone[i];
    s -= Math.abs(z - .3) * 6;                                  // halverwege de helling
    s += Math.max(0, 1 - w.waterDist[i] / 8) * 4.5 - (w.waterDist[i] > 10 ? 4 : 0);   // water bepaalt waar men zich vestigt
    s += w.cliff[i] ? 2.5 : 0;                                  // tegen de rots (O3)
    s += Math.max(0, -w.aspectN[i]) * 1.5;                      // zon van het zuiden
    s -= slopeMax(i) >= 2 ? 3 : 0;
    s -= Math.max(0, 6 - fortDist[i]) * .3;
    return s;
  };
  const villages = [];
  if (!P.natuur) {
    // het vissersdorp: aan een baai met strand, op lage, vlakke grond achter de kustlijn, liefst bij een beekmonding
    { let best = -1, bs = -1e9;
      for (let i = 0; i < N; i++) {
        if (!buildable(i) || w.hm[i] < 1.2 || w.hm[i] > 9 || slopeMax(i) > 2) continue;
        let beach = 0, sea = 0, mouth = 0, near = 9;
        const q = [i], seen = new Set([i]);
        for (let k = 0; k < q.length; k++) { const c = q[k], d = hexDist(c, i); if (d > 6) continue;
          if (w.kind[c] === K.STRAND) { beach++; near = Math.min(near, d); } else if (w.kind[c] === K.ZEE) sea++; else if (w.kind[c] === K.RIVIER || w.kind[c] === K.BEDDING) mouth = 1;
          for (const j of nb[c]) if (!seen.has(j)) { seen.add(j); q.push(j); } }
        if (!beach || near > 4) continue;
        const flat = nb[i].filter(j => buildable(j) && slopeMax(j) <= 1).length;
        const sc = Math.min(beach, 14) * .5 + Math.min(sea, 30) * .05 + mouth * 1.5 + flat * .4 - Math.abs(near - 2.5) + R() * .6 - Math.max(0, w.hm[i] - 6) * .5;
        if (sc > bs) { bs = sc; best = i; } }
      if (best >= 0) villages.push({ id: 0, well: best, houses: [], founded: 2, coastal: true }); }
    const cand = []; for (let i = 0; i < N; i++) { const s = placeScore(i); if (s > -1e8) cand.push([s + R() * .8, i]); }
    cand.sort((a, b) => b[0] - a[0]);
    for (const [, i] of cand) { if (villages.length >= P.dorpen + (villages[0]?.coastal ? 1 : 0)) break; if (villages.every(v => hexDist(v.well, i) >= P.dorpAfstand) && fortDist[i] > 8) villages.push({ id: villages.length, well: i, houses: [], founded: R.int(1, 4) }); }
    // het eerste dorp onder het fort is het oudste
    villages.sort((a, b) => fortDist[a.well] - fortDist[b.well]);
    // de voorburcht: ambachtslui, stalknechten en kramers bouwen tegen de buitenmuur, op de zachtste flank
    if (w.fort) {
      let best = -1, bs = -1e9;
      for (let i = 0; i < N; i++) { if (fortDist[i] !== 2 || w.flood[i] || edgeDist(i) <= 3 || w.kind[i] === K.RIVIER || w.kind[i] === K.BEDDING) continue;
        let flat = 0; for (const j of nb[i]) if (Math.abs(w.lev[j] - w.lev[i]) <= 1) flat++;
        const sc = flat - (villages.length ? hexDist(i, villages[0].well) * .05 : 0) + Math.max(0, -w.aspectN[i]) + R() * .5;
        if (sc > bs) { bs = sc; best = i; } }
      if (best >= 0) {
        w.townZone = new Uint8Array(N); for (let i = 0; i < N; i++) if (hexDist(i, best) <= 8 && fortDist[i] <= 7) w.townZone[i] = 1;
        w.kind[best] = K.NAT; villages.push({ id: villages.length, well: best, houses: [], founded: 5, fortTown: true });
      }
    }
    villages.forEach((v, k) => { v.id = k; v.founded = v.fortTown ? 5 : v.coastal ? 2 : k === 0 ? 1 : 1 + R.int(0, 5); v.name = dorpNaam(R); });
    // het lot van elk dorp hangt aan zijn water: een stroom die altijd loopt, een bron die kan opdrogen, een beek die haar loop kan verleggen
    { const near = (v, test) => { let d = 99; for (let i = 0; i < N; i++) if (test(i)) d = Math.min(d, hexDist(i, v.well)); return d; };
      for (const v of villages) { v.rivD = near(v, i => w.kind[i] === K.RIVIER); v.sprD = w.springs.length ? Math.min(...w.springs.map(s2 => hexDist(s2, v.well))) : 99; v.bedD = near(v, i => w.kind[i] === K.BEDDING);
        v.rel = v.rivD <= 6 ? 1 : v.sprD <= 5 ? .55 : v.bedD <= 4 ? .3 : .15; }
      const plain = villages.filter(v => !v.coastal && !v.fortTown && v.id !== 0);
      const weak = plain.slice().sort((a, b) => a.rel - b.rel || b.rivD - a.rivD);
      for (const v of weak.slice(0, weak[1] && weak[1].rel < 1 ? 2 : 1)) { v.decline = Math.max(v.founded + 4, R.int(7, 11)); v.cause = v.sprD <= v.bedD ? 'bron' : 'beek'; }
      // het dorp met het zekerste water en de meeste vlakke grond, dicht bij het fort, groeit uit tot een stadje
      const room = v => { let n = 0; for (let i = 0; i < N; i++) if (hexDist(i, v.well) <= 7 && buildable(i) && slopeMax(i) <= 2) n++; return n; };
      const rich = plain.filter(v => !v.decline).map(v => [v.rel * 3 + Math.min(room(v), 120) * .04 - fortDist[v.well] * .02 - v.rivD * .1 + R() * .3, v]).sort((a, b) => b[0] - a[0]);
      if (rich.length) { const v = rich[0][1]; v.town = R.int(7, 9); v.founded = Math.min(v.founded, 2); } }
  }
  w.villages = villages;
  for (const v of villages) { w.kind[v.well] = K.PLEIN; w.gen[v.well] = v.founded; w.owner[v.well] = -2; }
  // een dorp hakt eerst veldsteen; pas na een paar generaties opent het een kleine groeve
  for (const v of villages) { const q = makeQuarry(v.well, 4, 14, 3, v.founded + 3, 99, v.id); if (q) v.quarry = q; }

  /* ---------- 16 generaties (O1) ---------- */
  const houses = w.houses;
  const free = i => buildable(i) && w.owner[i] === -1 && w.kind[i] !== K.TERRAS && w.kind[i] !== K.HOF && w.kind[i] !== K.PLEIN;
  const flatten = (i, lev) => { w.lev[i] = lev; w.hm[i] = lev * LEVEL + .6; };
  const addTerrace = (h, g) => {
    // begin naast het huis of verleng een bestaand terras langs de hoogtelijn (O2)
    const pool = [];
    for (const t of h.terraces) for (const j of nb[t]) if (free(j) && Math.abs(w.lev[j] - w.lev[t]) <= 1 && slopeMax(j) <= 2 && hexDist(j, h.core) <= P.terrasAfstand) pool.push([j, w.lev[t]]);
    if (!pool.length) for (let k = 0; k < 18; k++) { const j = h.core; let c = j; for (let s = 0; s < 3; s++) c = R.pick(nb[c]); if (free(c) && slopeMax(c) <= 2) { pool.push([c, w.lev[c]]); break; } }
    if (!pool.length) return;
    let [c, lev] = R.pick(pool);
    const n = R.int(1, 3);
    for (let s = 0; s < n && c >= 0; s++) {
      w.kind[c] = K.TERRAS; w.gen[c] = g; w.owner[c] = h.id; flatten(c, lev); h.terraces.push(c);
      const nx = nb[c].filter(j => free(j) && Math.abs(w.lev[j] - lev) <= 1 && slopeMax(j) <= 2);
      c = nx.length ? R.pick(nx) : -1;
    }
  };
  const newHouse = (v, cell, g) => {
    const h = {
      id: houses.length, village: v.id, core: cell, rooms: [], born: g, phases: [['kern', g]], terraces: [],
      floors: 1, roofRoom: 0, tower: 0, court: -1, stair: 0, ruin: 0, rich: R() < .15,
      geo: w.geo[cell], white: 0, roof: 0, door: -1, angle: 0, family: familieNaam(R),
    };
    h.white = w.geo[cell] !== 1 && (v.coastal ? R() < .8 : w.zone[cell] < .16 ? R() < .55 : R() < .12) ? 1 : 0; // gekalkt, meer bij de kust (Delos)
    h.roof = (P.houtIndex + (R() - .5) * .5) > .5 ? 0 : 1;                                   // R4: 0 plat, 1 gewelfd
    if (h.rich && R() < .5) h.roof = 2;
    // oriëntatie: lange zijde langs de hoogtelijn
    let gx = 0, gz = 0; for (const j of nb[cell]) { const d = w.hm[j] - w.hm[cell]; gx += (cx(j) - cx(cell)) * d; gz += (cz(j) - cz(cell)) * d; }
    h.angle = Math.atan2(gz, gx) + Math.PI / 2 + (R() - .5) * .25;
    // buren richten zich naar elkaar: wie naast een bestaand huis bouwt, neemt diens richting over (haaks of evenwijdig),
    // zodat muren aansluiten en straatjes recht lopen; enkel wie alleen staat, volgt de hoogtelijn
    { let best = null, bd = 4; for (const id of v.houses) { const o = houses[id], d = hexDist(o.core, cell); if (d < bd) { bd = d; best = o; } }
      if (best) { const q = Math.PI / 2, d = h.angle - best.angle; h.angle = best.angle + Math.round(d / q) * q; } }
    addRoom(h, cell, g);
    houses.push(h); v.houses.push(h.id);
    return h;
  };
  const addRoom = (h, cell, g) => {
    // R6: vlak maken; kamer op een helling krijgt een onderbouw (stal)
    const lev = h.rooms.length ? w.lev[h.core] + (w.lev[cell] > w.lev[h.core] ? 1 : w.lev[cell] < w.lev[h.core] ? -1 : 0) : w.lev[cell];
    const lowest = Math.min(lev, ...nb[cell].map(j => w.lev[j]));
    flatten(cell, lev); w.kind[cell] = K.HUIS; w.owner[cell] = h.id; w.gen[cell] = g;
    h.rooms.push({ cell, gen: g, lev, under: lev - lowest >= 1 ? 1 : 0, w: R.range(3.6, 4.6), d: R.range(3.4, 4.4), floors: 1, upGen: 0, vault: h.roof === 1 });
  };
  const neighbourRule = (h) => {
    // R3.5: buren verschillen in minstens 2 van: kroonhoogte, diepte, daktype, deurzijde, pleisterkleur
    for (const r of h.rooms) for (const j of nb[r.cell]) {
      const o = w.owner[j]; if (o < 0 || o === h.id) continue; const b = houses[o];
      let diff = 0;
      if (b.floors !== h.floors) diff++; if (b.roof !== h.roof) diff++; if (b.white !== h.white) diff++;
      if (Math.abs(b.angle - h.angle) > .3) diff++; if (Math.abs(b.rooms[0].d - h.rooms[0].d) > .4) diff++;
      if (diff < P.buurVerschilMin) { h.roof = b.roof ? 0 : 1; h.rooms.forEach(q => q.vault = h.roof === 1); h.white = b.white ? 0 : h.geo !== 1 ? 1 : 0; }
    }
  };
  // R3 groeiregel 2: een nieuw huis hecht aan een bestaande muur; zelfde hoogte 60 %, een niveau verschil 35 %, vrij 5 %.
  // opt.zone (Uint8Array): alleen daar bouwen; opt.attach (cellen, bv. een muur van de speler): daar hecht het liefst aan.
  const growOne = (v, g, opt = {}) => {
    const cand = [], okZ = j => !opt.zone || opt.zone[j];
    const seeds = [...(v.houses.length ? v.houses.flatMap(id => houses[id].rooms.map(r => r.cell)) : [v.well]), ...(opt.attach || [])];
    const att = new Set(opt.attach || []);
    for (const s of seeds) for (const j of nb[s]) {
      if (!free(j) || !okZ(j) || nb[j].includes(v.well) && v.houses.length < 3 && j !== v.well && R() < .5) continue;
      if (nb[j].includes(v.well) && nb[v.well].filter(q => w.owner[q] >= 0).length >= 4) continue; // het plein niet dichtbouwen
      const dl = Math.abs(w.lev[j] - w.lev[s]); if (dl > (v.fortTown || att.has(s) ? 2 : 1)) continue;
      let sc = dl === 0 ? .6 : .35; sc += w.cliff[j] ? .5 : 0; sc += Math.max(0, -w.aspectN[j]) * .2; sc -= slopeMax(j) >= 3 ? .5 : 0;
      sc -= hexDist(j, v.well) * .04; if (att.has(s)) sc += .8;
      cand.push([sc + R() * .35, j]);
    }
    if (R() < .05 || !cand.length) { for (let t = 0; t < 30; t++) { let c = v.well; for (let s2 = 0; s2 < 5; s2++) c = R.pick(nb[c]); if (free(c) && okZ(c) && slopeMax(c) <= 2) { cand.push([1, c]); break; } } }
    if (!cand.length) return null;
    cand.sort((a, b) => b[0] - a[0]);
    const h = newHouse(v, cand[0][1], g);
    neighbourRule(h);
    return h;
  };
  w._growOne = growOne;
  if (P.natuur) { w.villages = []; w.springs = w.springs || []; plant(w, R, nC); grotten(w, seed); w.chronicleSorted = []; w.workAt = new Map(); ruines(); return w; }
  // spelwereld: wie hier vroeger woonde, liet ruïnes na. Het kasteel is vervallen (puin voor de poort); elders een paar muren of een
  // half ingestort huis, op de plekken waar men toen ook goed woonde (water, zon, halverwege de helling): ze verraden een goede woonplek.
  // w.ruines = [{ id, cel, cellen, soort: 'kasteel'|'half'|'muren', steen, hoek, af }]
  function ruines() {
    const f = w.fort, RR = rng(seed * 977 + 41);
    if (!f) { w.ruines = []; return; }
    f.vervallen = true; f.puin = 1;
    // de poort: de buitenste fortcel met de zachtste toegang van buiten (daar liep de weg naar binnen)
    if (!(f.gate >= 0)) { let best = -1, bs = -1e9; for (const i of f.outer.length ? f.outer : f.inner) for (const j of nb[i]) { if (w.kind[j] === K.FORT || w.kind[j] === K.GRACHT || w.kind[j] === K.ZEE) continue; const s2 = -Math.abs(w.lev[j] - w.lev[i]) * 2 - slopeMax(j) - w.hm[j] * .02; if (s2 > bs) { bs = s2; best = j; } } f.gate = best; }
    const lijst = [{ id: 0, cel: f.top, cellen: [...f.inner, ...f.outer], soort: 'kasteel', steen: 3000 + f.inner.length * 40, hoek: 0, af: 0, poort: f.gate }];
    const bezet = new Set([...f.inner, ...f.outer]), vrij = i => buildable(i) && !w.busy?.[i] && !bezet.has(i) && w.kind[i] === K.NAT;
    // bergaf: de richting van de steilste helling (daar volgen huizen en terrasmuren de hoogtelijn)
    const bergaf = i => { let lo = i; for (const j of nb[i]) if (w.hm[j] < w.hm[lo]) lo = j; return lo === i ? RR() * 6.28 : Math.atan2(w.cz(lo) - w.cz(i), w.cx(lo) - w.cx(i)); };
    const voeg = (soort, cel, o = {}) => { const r = { id: lijst.length, cel, cellen: o.cellen || [cel], soort, steen: o.steen ?? 60, hoek: o.hoek ?? bergaf(cel), af: 0, groep: o.groep || null, ouder: o.ouder ?? RR(), maat: o.maat ?? RR() };
      for (const c of r.cellen) { bezet.add(c); for (const j of nb[c]) bezet.add(j); } lijst.push(r); return r; };
    const huis = (cel, groep) => { const t = RR(), soort = t < .3 ? 'half' : t < .7 ? 'muren' : 'grond';
      const cellen = [cel, ...(soort === 'half' ? nb[cel].filter(j => vrij(j) && Math.abs(w.lev[j] - w.lev[cel]) <= 1).slice(0, 1) : [])];
      if (soort === 'half') for (const c of cellen) { w.leveled[c] = 1; w.lev[c] = w.lev[cel]; w.hm[c] = w.lev[cel] * LEVEL + .6; }
      return voeg(soort, cel, { cellen, groep, steen: soort === 'half' ? 140 + Math.round(RR() * 80) : soort === 'muren' ? 40 + Math.round(RR() * 50) : 15 + Math.round(RR() * 20), hoek: Math.round(bergaf(cel) / (Math.PI / 6)) * Math.PI / 6 + Math.PI / 2 }); };
    const terras = (cel, groep) => { const a = bergaf(cel); return voeg('terras', cel, { groep, hoek: a + Math.PI / 2, steen: 25 + Math.round(RR() * 25) }); };

    // 2. een stuk van de buitenste ringmuur loopt nog de helling af, van de burcht naar beneden, met de stomp van een toren
    { const rand = (f.outer.length ? f.outer : f.inner).filter(i => nb[i].some(j => w.kind[j] !== K.FORT && w.kind[j] !== K.GRACHT && w.kind[j] !== K.ZEE && j !== f.gate && hexDist(j, f.gate) > 3));
      let c = rand.length ? rand[Math.floor(RR() * rand.length)] : f.top, pad = []; const zie = new Set(bezet);
      for (let k = 0; k < 12; k++) { let nx = -1, bh = 1e9; for (const j of nb[c]) { if (zie.has(j) || w.kind[j] === K.ZEE || w.kind[j] === K.RIVIER || w.kind[j] === K.HUIS) continue; if (w.hm[j] < bh && w.hm[j] < w.hm[c] + .3) { bh = w.hm[j]; nx = j; } } if (nx < 0) break; pad.push(nx); zie.add(nx); c = nx; }
      if (pad.length >= 4) voeg('muurlijn', pad[0], { cellen: pad, steen: 40 * pad.length, hoek: 0 }); }
    // 1. de oude benedenstad: zoals bij de meeste burchten woonde men op de hellingen eronder, op terrassen (Apalirou op Naxos telde
    //    zo'n 250 huizen binnen en onder de muur). Nu: funderingen, halve huizen, terrasmuren met bressen, een stortbak.
    const onder = []; for (let i = 0; i < N; i++) if (fortDist[i] >= 2 && fortDist[i] <= 9 && vrij(i) && slopeMax(i) <= 2 && w.lev[i] < f.Lf) onder.push([fortDist[i] + RR() * 3, i]);
    onder.sort((a, b) => a[0] - b[0]);
    const nOnder = Math.min(onder.length, 6 + Math.round(RR() * 6)); let gekozen = 0;
    for (const [, i] of onder) { if (gekozen >= nOnder) break; if (!vrij(i) || bezet.has(i)) continue; huis(i, 'benedenstad'); gekozen++; }
    for (const [, i] of onder) { if (lijst.filter(r => r.soort === 'terras').length >= 6) break; if (bezet.has(i) || slopeMax(i) < 1) continue; terras(i, 'benedenstad'); }
    { const c = onder.find(([, i]) => !bezet.has(i)); if (c) voeg('stortbak', c[1], { groep: 'benedenstad', steen: 30 }); }
    // in het hof: de stortbak (het hydraulisch pleister houdt het langst stand) en de kapel van de burcht
    { const hof = f.inner.filter(i => i !== f.top && !nb[f.top].includes(i)); if (hof.length) { const c = hof[Math.floor(RR() * hof.length)]; lijst.push({ id: lijst.length, cel: c, cellen: [c], soort: 'stortbak', steen: 20, hoek: RR() * 6.28, af: 0, groep: 'burcht', ouder: .6, maat: .8 });
      const k = f.chapel >= 0 && f.chapel != null ? f.chapel : hof[(hof.indexOf(c) + Math.floor(hof.length / 2)) % hof.length]; if (k !== c) lijst.push({ id: lijst.length, cel: k, cellen: [k], soort: 'kapel', steen: 60, hoek: 0, af: 0, groep: 'burcht', ouder: .5, maat: .5 }); } }
    // 3. gehuchten op de goede plekken van toen (water, zon, halverwege de helling): twee tot vier huizen, een dorsvloer, terrassen,
    //    een stortbak waar geen bron is. Ze verraden waar men goed woonde.
    const land = w.kind.reduce((a, k) => a + (k !== K.ZEE ? 1 : 0), 0), nGeh = Math.max(2, Math.min(5, Math.round(land / 5000)));
    const kand = []; for (let i = 0; i < N; i++) { if (!vrij(i) || slopeMax(i) > 1 || fortDist[i] < 12) continue; const s2 = placeScore(i) + RR() * 1.5; if (s2 > 0) kand.push([s2, i]); }
    kand.sort((a, b) => b[0] - a[0]); const kernen = [];
    for (const [, i] of kand) { if (kernen.length >= nGeh) break; if (!vrij(i) || kernen.some(c => hexDist(c, i) < 24)) continue; kernen.push(i);
      const g = 'gehucht' + kernen.length; huis(i, g);
      const rond = []; for (let r = 2; r <= 4; r++) for (let j = 0; j < N; j += 1) if (hexDist(i, j) === r && vrij(j) && Math.abs(w.lev[j] - w.lev[i]) <= 1 && !w.kloof?.[j]) rond.push(j);   // dezelfde regels als een levend dorp: zelfde plateau, niet over een kloof
      const nH = 1 + Math.floor(RR() * 3), h0 = lijst[lijst.length - 1];
      for (let k = 0; k < nH && rond.length; k++) { const j = rond.splice(Math.floor(RR() * rond.length), 1)[0]; if (!vrij(j) || bezet.has(j)) continue; const r2 = huis(j, g);
        // de gevel naar het hart van het gehucht, in de richting van het eerste huis (rechte hoeken): zoals de kern van een dorp
        const naar = Math.atan2(w.cz(i) - w.cz(j), w.cx(i) - w.cx(j)); let best = h0.hoek, bd = 9; for (let m = 0; m < 4; m++) { const a2 = h0.hoek + m * Math.PI / 2, d = Math.abs(Math.atan2(Math.sin(a2 - naar), Math.cos(a2 - naar))); if (d < bd) { bd = d; best = a2; } } r2.hoek = best; }
      const df = rond.find(j => !bezet.has(j) && slopeMax(j) <= 1 && hexDist(i, j) >= 3); if (df != null) voeg('dorsvloer', df, { groep: g, steen: 20, hoek: 0 });
      if (w.waterDist[i] > 2) { const sb = rond.find(j => !bezet.has(j)); if (sb != null) voeg('stortbak', sb, { groep: g, steen: 25 }); }
      for (const j of rond) { if (lijst.filter(r => r.groep === g && r.soort === 'terras').length >= 3) break; if (!bezet.has(j) && slopeMax(j) >= 1) terras(j, g); } }
    // 4. uitkijktorens op een hoge kaap: van daar zag men de zeerovers komen (vuur bij dag, rook bij nacht naar de burcht)
    { const top = []; for (let i = 0; i < N; i++) { if (!w.kustD || w.kustD[i] < 2 || w.kustD[i] > 4 || !buildable(i) || bezet.has(i) || fortDist[i] < 25) continue; let hoog = true; for (const j of nb[i]) for (const k of nb[j]) if (w.hm[k] > w.hm[i]) hoog = false; if (hoog) top.push([w.hm[i] + RR() * 3, i]); }
      top.sort((a, b) => b[0] - a[0]); const torens = []; for (const [, i] of top) { if (torens.length >= 2) break; if (torens.some(c => hexDist(c, i) < 45)) continue; torens.push(i); voeg('toren', i, { steen: 220, hoek: RR() * 1.57 }); } }
    // 5. een kapel op een heuveltop of bij een gehucht, eenzaam: vaak het laatste wat overeind blijft
    { const kp = []; for (let i = 0; i < N; i++) { if (!vrij(i) || w.zone[i] > .7 || fortDist[i] < 15) continue; let hoog = true; for (const j of nb[i]) if (w.hm[j] > w.hm[i]) hoog = false; if (hoog) kp.push([RR() + (kernen.some(c => hexDist(c, i) < 10) ? 1 : 0), i]); }
      kp.sort((a, b) => b[0] - a[0]); let n = 0; for (const [, i] of kp) { if (n >= 2) break; if (!vrij(i) || lijst.some(r => r.soort === 'kapel' && hexDist(r.cel, i) < 30)) continue; voeg('kapel', i, { steen: 90, hoek: 0 }); n++; } }

    // begroeiing: geen bomen midden in een ruïne, wel vijg en kapper die uit de muren groeien; in het hof van de burcht
    // olijf, johannesbrood en den die na eeuwen opschoten, en kapper op de muren
    const binnen = new Set(lijst.slice(1).filter(r => r.soort !== 'terras' && r.soort !== 'muurlijn').flatMap(r => ['dorsvloer', 'kapel', 'toren', 'stortbak'].includes(r.soort) ? [...r.cellen, ...r.cellen.flatMap(c => nb[c])] : r.cellen));
    w.trees = w.trees.filter(t => { const c = cellAt(w, t.x, t.z); return !binnen.has(c); });
    const boom = (type, x, z, s) => w.trees.push({ type, x, z, s, gen: 0, rot: RR() * 6.28, var: RR(), lean: (RR() - .5) * .25, browse: 0 });
    for (const r of lijst.slice(1)) { if (r.soort === 'dorsvloer') continue; const x = w.cx(r.cel), z = w.cz(r.cel), n = r.soort === 'terras' ? 1 : 1 + (RR() < .5 ? 1 : 0);
      for (let k = 0; k < n; k++) { const a = RR() * 6.28; boom(RR() < .5 ? T.vijg : RR() < .6 ? T.kapper : T.mastiek, x + Math.cos(a) * 2.4, z + Math.sin(a) * 2.4, .6 + RR() * .45); } }
    for (const c of f.inner) { if (c === f.top || RR() > .3) continue; const a = RR() * 6.28, d = RR() * 1.2; const soort = [T.olijf, T.johannesbrood, T.vijg, T.aleppoden, T.kapper, T.kapper][Math.floor(RR() * 6)]; boom(soort, w.cx(c) + Math.cos(a) * d, w.cz(c) + Math.sin(a) * d, soort === T.kapper ? .7 : .6 + RR() * .5); }
    for (const c of f.outer) { if (RR() > .25) continue; const a = RR() * 6.28; boom(RR() < .6 ? T.kapper : T.vijg, w.cx(c) + Math.cos(a) * 1.3, w.cz(c) + Math.sin(a) * 1.3, .7); }
    w.ruines = lijst;
  }
  for (let g = 1; g <= P.generaties; g++) {
    for (const v of villages) {
      if (g < v.founded) continue;
      if (v.decline && g >= v.decline) continue;                     // niemand bouwt nog in een dorp zonder water
      const nNew = v.fortTown && g >= 10 ? R.int(2, 4) : v.town && g >= v.town ? R.int(3, 5) : g === v.founded ? (v.coastal ? 3 : 2) : R.int(...P.huizenPerGen) + (v.coastal ? R.int(1, 2) : 0);   // de haven en de stad trekken volk
      for (let k = 0; k < nNew; k++) growOne(v, g);
      // bestaande huizen groeien (R3 fasen)
      for (const id of v.houses) {
        const h = houses[id]; if (h.ruin || h.born === g) continue;
        if (h.rooms.length < P.maxKamers && R() < P.kansAanbouw / (1 + h.rooms.length * .3)) {
          const c = h.rooms.flatMap(r => nb[r.cell]).filter(j => free(j) && Math.abs(w.lev[j] - w.lev[h.core]) <= 1 && slopeMax(j) <= 2);
          if (c.length) { const pick = c.sort((a, b) => Math.abs(w.lev[a] - w.lev[h.core]) - Math.abs(w.lev[b] - w.lev[h.core]))[R.int(0, Math.min(1, c.length - 1))]; addRoom(h, pick, g); h.phases.push(['aanbouw', g]); }
        }
        if (h.floors === 1 && g - h.born >= 2 && R() < P.kansVerdieping / 4) { h.floors = 2; const r = R.pick(h.rooms); r.floors = 2; r.upGen = g; h.phases.push(['verdieping', g]); if (R() < .6) { h.stair = g; } }
        if (!h.roofRoom && h.roof !== 1 && g - h.born >= 3 && R() < P.kansDakkamer / 5) { h.roofRoom = g; h.phases.push(['dakkamer', g]); }
        if (h.court < 0 && R() < .6) {
          const c = h.rooms.flatMap(r => nb[r.cell]).filter(j => free(j) && Math.abs(w.lev[j] - w.lev[h.core]) <= 1 && slopeMax(j) <= 2);
          // hof aan de zon- of padzijde, uit de wind (R7)
          c.sort((a, b) => (cz(b) - cz(a)) - (cx(b) - cx(a)) * .5);
          if (c.length) { h.court = c[0]; w.kind[c[0]] = K.HOF; w.owner[c[0]] = h.id; w.gen[c[0]] = g; flatten(c[0], w.lev[h.core]); h.phases.push(['hof', g]); }
        }
        if (!h.tower && h.rich && g - h.born >= 4 && R() < P.kansToren) { h.tower = g; h.phases.push(['toren', g]); }
        if (R() < .5) addTerrace(h, g);
        if (g - h.born >= 6 && R() < .08) h.phases.push(['herstel', g]);
      }
    }
  }
  // O7: ruïnes, vooral de oudste huizen
  for (const h of houses) if (h.born < P.generaties - 4 && R() < P.ruine * (1.6 - h.born / P.generaties)) { h.ruin = P.generaties - R.int(0, 3); h.phases.push(['verlaten', h.ruin]); }
  // verval: wanneer het water wegvalt, trekken de families een voor een weg; binnen vier generaties staat er een ruïne
  for (const v of villages) if (v.decline) for (const id of v.houses) { const h = houses[id]; const g = Math.min(P.generaties, v.decline + R.int(0, 4)); if (!h.ruin || h.ruin > g) { h.ruin = g; h.phases = h.phases.filter(p => p[0] !== 'verlaten'); h.phases.push(['verlaten', g]); } }
  for (const h of houses) h.phases.sort((a, b) => a[1] - b[1]);

  /* ---------- paden (O4): bewoners lopen naar put, terras, fort ---------- */
  const walkCost = (a, b) => {
    const dl = Math.abs(w.lev[b] - w.lev[a]);
    if (w.kind[b] === K.ZEE) return Infinity;
    if (dl >= 2 && !(w.kind[b] === K.BEDDING || w.kind[a] === K.BEDDING) ) return dl >= 3 ? Infinity : 9;
    let c = 1 + dl * 1.6;
    if (w.kind[b] === K.HUIS) c += 40; if (w.kind[b] === K.ROTS) c += 1.2; if (w.kind[b] === K.RIVIER) c += 6; if (w.kind[b] === K.TERRAS) c += 1.5;
    if (w.path[b]) c *= .55; // bestaande paden trekken aan
    return c;
  };
  const dijkstra = (src, maxCost = 400) => {
    const dist = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), hp = new Heap(N * 3);
    dist[src] = 0; hp.push(0, src);
    while (hp.n) { const d = hp.topK(), i = hp.pop(); if (done[i] || d > maxCost) continue; done[i] = 1; for (const j of nb[i]) { if (done[j]) continue; const c = d + walkCost(i, j); if (c < dist[j]) { dist[j] = c; prev[j] = i; hp.push(c, j); } } }
    return { dist, prev };
  };
  const trace = (prev, from, use, g) => { let c = from, n = 0; while (c >= 0 && n++ < 2000) { if (w.kind[c] !== K.HUIS) { w.path[c] += use; if (!w.gen[c] || w.gen[c] > g) w.gen[c] = Math.max(1, g); } c = prev[c]; } };
  // door van een huis: de vrije buurcel dichtst bij de put
  w.fort.gate = (() => { let best = -1, bd = 1e9; for (const i of w.fort.outer.length ? w.fort.outer : w.fort.inner) for (const j of nb[i]) if (w.kind[j] !== K.FORT && w.kind[j] !== K.GRACHT) { const tw = villages.find(v => v.fortTown) || villages[0]; const d = tw ? hexDist(j, tw.well) : 0; if (d < bd) { bd = d; best = j; } } return best; })();
  for (const v of villages) {
    const { prev } = dijkstra(v.well, 900);
    for (const id of v.houses) {
      const h = houses[id];
      const opts = h.rooms.flatMap(r => nb[r.cell]).filter(j => w.kind[j] !== K.HUIS && Math.abs(w.lev[j] - w.lev[h.rooms[0].cell]) <= 1);
      if (!opts.length) continue;
      opts.sort((a, b) => hexDist(a, v.well) - hexDist(b, v.well));
      h.door = opts[0]; trace(prev, h.door, 3, h.born);
      for (const t of h.terraces.slice(0, 2)) trace(prev, t, 1, h.born);
    }
    if (w.fort.gate >= 0) trace(prev, w.fort.gate, 6, v.founded);
    for (const s of w.springs) if (hexDist(s, v.well) < 18) trace(prev, s, 2, v.founded);
  }
  // wegen tussen dorpen
  for (let a = 0; a < villages.length; a++) { const { prev } = dijkstra(villages[a].well, 2500); const b = villages[(a + 1) % villages.length]; if (a + 1 < villages.length || villages.length > 2) trace(prev, b.well, 4, Math.max(villages[a].founded, b.founded) + 1); }
  // sleepwegen: van de groeve naar de bouwplaats
  for (const q of w.quarries) {
    const from = q.yard >= 0 ? q.yard : q.cells[0];
    const to = q.who === 'fort' ? w.fort.gate : villages[q.who].well;
    if (to >= 0) { const { prev } = dijkstra(to, 1500); trace(prev, from, q.who === 'fort' ? 5 : 3, q.gen); }
  }
  // de handelsroute (E1): van de landingsplaats aan de kust, langs de markt onder het fort, naar de pas
  if (villages.length) {
    const hub = villages[0].well, { dist, prev } = dijkstra(hub, 1e6);
    const cv = villages.find(v => v.coastal);
    let land = -1, ld = Infinity; for (let i = 0; i < N; i++) if (w.kind[i] === K.STRAND && nb[i].some(j => w.kind[j] === K.ZEE)) { const d = cv ? hexDist(i, cv.well) * 1000 + dist[i] * .001 : dist[i]; if (d < ld) { ld = d; land = i; } }
    let pass = -1, ps = Infinity;
    for (let i = 0; i < N; i++) {
      if (edgeDist(i) !== 1 || w.kind[i] === K.ZEE || w.kind[i] === K.STRAND || !isFinite(dist[i])) continue;
      if (land >= 0 && hexDist(i, land) < Math.min(W, H) * .6) continue;
      const s = dist[i] * .6 + w.hm[i] * 1.2; if (s < ps) { ps = s; pass = i; }
    }
    // op een eiland is er geen pas naar het binnenland: de route steekt het eiland over, naar een tweede ankerplaats aan de overkant
    if (pass < 0) for (let i = 0; i < N; i++) {
      if (w.kind[i] !== K.STRAND || !nb[i].some(j => w.kind[j] === K.ZEE) || !isFinite(dist[i]) || land < 0 || hexDist(i, land) < Math.min(W, H) * .5) continue;
      const s = dist[i]; if (s < ps) { ps = s; pass = i; } }
    const mark = (from) => { let c = from, n = 0; while (c >= 0 && n++ < 3000) { if (w.kind[c] !== K.HUIS) { w.path[c] += 8; w.route[c] = 1; if (!w.gen[c] || w.gen[c] > 2) w.gen[c] = 2; } c = prev[c]; } };
    if (land >= 0) mark(land); if (pass >= 0) mark(pass);
    w.landing = land; w.pass = pass;
    if (land >= 0) w.works.push({ type: 'aanlegplaats', cell: land, gen: 2 });
    // de haven groeit: eerst een houten steiger, later een stenen havenhoofd met een vuurbaken op de kop
    if (land >= 0 && cv) w.works.push({ type: 'havenhoofd', cell: land, gen: 7, bend: R() < .5 ? -1 : 1 });
    // de kade: naast de aanlegplaats wordt de oever een vlakke, geplaveide strook met een kademuur langs het water
    if (land >= 0 && cv) { const L0 = w.lev[land];
      for (let i = 0; i < N; i++) { if (i === land || hexDist(i, land) > 3 || w.busy[i]) continue; const k = w.kind[i];
        if (k !== K.STRAND && k !== K.NAT && k !== K.PAD && k !== K.ROTS) continue;
        if (!nb[i].some(j => w.kind[j] === K.ZEE) || Math.abs(w.lev[i] - L0) > 1) continue;
        w.kind[i] = K.PLEIN; w.owner[i] = -2; w.lev[i] = Math.max(L0, 1); w.hm[i] = w.lev[i] * LEVEL + .6; w.leveled[i] = 1; w.paved[i] = 1; w.gen[i] = 6; (w.kade || (w.kade = [])).push(i); } }
  }
  for (let i = 0; i < N; i++) if (w.path[i] >= 2 && (w.kind[i] === K.NAT || w.kind[i] === K.ROTS || w.kind[i] === K.WEIDE)) { w.kind[i] = K.PAD; }
  // kalderimi: op de helling wordt de route en de drukste weg geplaveid, met treden
  for (let i = 0; i < N; i++) if (w.kind[i] === K.PAD && (w.route[i] || w.path[i] >= 10) && slopeMax(i) >= 1) w.paved[i] = 1;
  // kapelletjes waar de route een andere weg kruist
  { let n = 0; for (let i = 0; i < N && n < 5; i++) if (w.route[i] && w.kind[i] === K.PAD && nb[i].filter(j => w.kind[j] === K.PAD && !w.route[j] && w.path[j] >= 3).length && !w.works.some(o => hexDist(o.cell, i) < 14)) { const s = nb[i].find(j => w.kind[j] === K.NAT && !w.flood[j]); if (s !== undefined) { w.works.push({ type: 'kapel', cell: s, gen: 4 + (n * 3) % 7 }); n++; } } }
  for (let i = 0; i < N; i++) if (w.kind[i] === K.PAD && w.path[i] >= 3 && (w.kind[i] !== K.TERRAS)) { /* gen al gezet */ }

  /* ---------- pleinen ontstaan (O5) ---------- */
  for (const v of villages) {
    const comp = new Set([v.well]), q = [v.well];
    while (q.length && comp.size < 7) {
      const c = q.shift();
      for (const j of nb[c]) {
        if (comp.has(j) || comp.size >= 7) continue;
        const ok = (w.kind[j] === K.PAD || w.kind[j] === K.NAT || w.kind[j] === K.ROTS) && Math.abs(w.lev[j] - w.lev[v.well]) <= 1 && w.owner[j] === -1;
        const bounded = nb[j].filter(k => w.kind[k] === K.HUIS || w.kind[k] === K.HOF || w.cliff[k] || Math.abs(w.lev[k] - w.lev[j]) >= 2).length;
        if (ok && (bounded >= 2 || w.path[j] >= 6)) { comp.add(j); q.push(j); }
      }
    }
    const cells = [...comp];
    for (const c of cells) { w.kind[c] = K.PLEIN; w.owner[c] = -2; if (c !== v.well) { w.lev[c] = w.lev[v.well]; w.hm[c] = w.lev[c] * LEVEL + .6; } if (!w.gen[c]) w.gen[c] = v.founded + 2; }
    // het plein verzamelt wat er al was: oudste boom, put, oven, bank
    let treeCell = cells.length > 1 ? cells[1 + R.int(0, cells.length - 2)] : -1;
    w.plazas.push({ village: v.id, cells, well: v.well, tree: treeCell, born: v.founded + 2 });
    // dorsvloer aan de rand, op de wind (west)
    let df = -1, ds = -1e9;
    for (const id of v.houses) for (const r of houses[id].rooms) for (const j of nb[r.cell]) for (const k of nb[j]) if (free(k) && slopeMax(k) <= 1) { const s = -cx(k) * .02 + (w.zone[k]) * 2 - hexDist(k, v.well) * .05; if (s > ds) { ds = s; df = k; } }
    if (df >= 0) { w.kind[df] = K.DORS; w.owner[df] = -2; w.gen[df] = v.founded + 1; v.threshing = df; }
  }

  /* ---------- kuddes in de weiden langs beddingen ---------- */
  for (const v of villages) {
    let best = -1, bd = 1e9;
    for (let i = 0; i < N; i++) if ((w.kind[i] === K.WEIDE || w.kind[i] === K.BEDDING) && w.waterDist[i] <= 3) { const d = hexDist(i, v.well); if (d < bd && d > 4) { bd = d; best = i; } }
    if (best < 0 || bd > 40) continue;
    const n = R.int(7, 15), herd = { village: v.id, home: best, animals: [], kind: R() < .6 ? 'geit' : 'schaap' };
    for (let k = 0; k < n; k++) { let c = best; for (let s = 0; s < 3; s++) { const o = nb[c].filter(j => w.kind[j] === K.WEIDE || w.kind[j] === K.BEDDING || w.kind[j] === K.NAT); if (o.length) c = R.pick(o); } herd.animals.push({ cell: c, x: cx(c) + R.range(-1.2, 1.2), z: cz(c) + R.range(-1.2, 1.2), dir: R() * 6.28, col: R() }); }
    // kraal op de rand van de weide
    const pen = nb[best].find(j => w.kind[j] === K.NAT || w.kind[j] === K.WEIDE); herd.pen = pen ?? best;
    // de zomerweide: hoger, open, met wat water in de buurt (transhumance)
    { let sb = -1, ss = -1e9; for (let i = 0; i < N; i++) { if (w.kind[i] !== K.NAT || w.zone[i] < .42 || w.zone[i] > .75 || slopeMax(i) > 2) continue; const d = hexDist(i, best); if (d < 12 || d > 45) continue; const sc = -Math.abs(d - 25) * .1 + (w.waterDist[i] < 8 ? 1 : 0) + w.aspectN[i]; if (sc > ss) { ss = sc; sb = i; } } herd.summer = sb; }
    w.herds.push(herd);
    const q = [best], seen = new Set([best]); for (let k = 0; k < q.length && k < 220; k++) { const c = q[k]; w.graze[c] = 1; for (const j of nb[c]) if (!seen.has(j) && hexDist(j, best) <= 7) { seen.add(j); q.push(j); } }
  }

  /* ---------- velden en boomgaarden (E4): tuin dichtbij, akker verder, weide het verst ---------- */
  {
    const dist = new Int16Array(N).fill(999), owner = new Int16Array(N).fill(-1), q = [];
    for (const v of villages) { dist[v.well] = 0; owner[v.well] = v.id; q.push(v.well); }
    for (let k = 0; k < q.length; k++) { const i = q[k]; if (dist[i] >= 18) continue; for (const j of nb[i]) if (dist[j] > dist[i] + 1 && w.kind[j] !== K.ZEE && Math.abs(w.lev[j] - w.lev[i]) <= 2) { dist[j] = dist[i] + 1; owner[j] = owner[i]; q.push(j); } }
    const ok = i => w.kind[i] === K.NAT && !w.flood[i] && !w.graze[i] && edgeDist(i) > 2 && fortDist[i] > 2 && !w.cliff[i];
    let fid = 0;
    for (const v of villages) {
      const live = v.houses.filter(id => !houses[id].ruin).length + 2;
      // E5: wat veel zorg en water vraagt, ligt dicht bij huis en water; wat het meest grond vraagt, verder; vee het verst
      const plan = [['tuin', Math.round(live * .6)], ['boomgaard', Math.round(live * .8)], ['akker', Math.round(live * 2.2)], ['weide', Math.round(live * .9)]];
      for (const [type, want] of plan) {
        const cand = [];
        for (let i = 0; i < N; i++) {
          if (owner[i] !== v.id || !ok(i) || dist[i] < 2) continue;
          const sm = slopeMax(i), m = w.moist[i], z = w.zone[i];
          let s;
          const water = Math.min(w.waterDist[i], dist[i]);                     // stromend water, bron of de put
          const south = -w.aspectN[i];                                         // >0: zonzijde
          if (type === 'tuin') { if (sm > 2 || dist[i] > 6 || water > 5) continue; s = -dist[i] * .6 - water * .5 + south * 1.2 + (sm <= 1 ? .5 : 0); }
          else if (type === 'boomgaard') { if (sm > 2 || dist[i] > 11) continue; s = -dist[i] * .45 + (m > .45 ? 3 + m * 3 : z > .15 && z < .5 && m < .35 ? 1.5 : -1) + south * .8 - (sm > 1 ? .6 : 0); }
          else if (type === 'weide') { if (sm > 2 || dist[i] < 7 || dist[i] > 16 || z > .6) continue; s = -Math.abs(dist[i] - 11) * .3 + (m > .2 && m < .65 ? 1 : 0) - south * .3 + (w.aspectN[i] > .1 ? .5 : 0); }
          else { if (sm > 1 || z > .55 || m < .12 || dist[i] > 17) continue; s = -Math.abs(dist[i] - 7) * .35 + (w.geo[i] === 1 ? 1.2 : w.geo[i] === 2 ? 1 : 0) + (1 - z) + (m > .2 && m < .6 ? 1 : 0); }
          cand.push([s + R() * .6, i]);
        }
        cand.sort((a, b) => b[0] - a[0]);
        let got = 0;
        for (const [, seed] of cand) {
          if (got >= want) break; if (!ok(seed)) continue;
          const size = type === 'akker' ? R.int(3, 7) : type === 'weide' ? R.int(4, 8) : type === 'tuin' ? R.int(2, 3) : R.int(2, 4), cells = [seed], seen = new Set([seed]);
          const maxS = type === 'akker' ? 1 : 2;
          for (let k = 0; k < cells.length && cells.length < size; k++) for (const j of nb[cells[k]]) { if (seen.has(j) || cells.length >= size) continue; seen.add(j); if (ok(j) && owner[j] === v.id && Math.abs(w.lev[j] - w.lev[seed]) <= (maxS === 2 ? 2 : 1) && slopeMax(j) <= maxS) cells.push(j); }
          if (cells.length < 2) continue;
          // verder van het dorp = later ontgonnen
          const gen = Math.min(15, v.founded + Math.floor(dist[seed] / 4) + R.int(0, 2));
          const dry = w.moist[seed] < .35;
          const f = { id: fid, village: v.id, type, cells, gen, crop: type === 'akker' ? (fid % 2 ? 1 : R() < .2 ? 2 : 0) : 0, fruit: type === 'boomgaard' ? (dry ? 'amandel' : R() < .5 ? 'vijg' : 'granaat') : '', ang: R() * Math.PI };
          // voren evenwijdig aan de hoogtelijn: loodrecht op de helling
          { let gx = 0, gz = 0; for (const j of nb[seed]) { const d = w.hm[j] - w.hm[seed]; gx += (cx(j) - cx(seed)) * d; gz += (cz(j) - cz(seed)) * d; } if (Math.hypot(gx, gz) > .5) f.ang = Math.atan2(gz, gx) + Math.PI / 2; }
          // effenen: tuinen altijd, boomgaarden op de helling; elke cel wordt een terras op haar eigen niveau
          const level = type === 'tuin' || (type === 'boomgaard' && cells.some(c => slopeMax(c) > 1));
          f.leveled = level ? 1 : 0;
          for (const c of cells) { if (level) { w.leveled[c] = 1; w.hm[c] = w.lev[c] * LEVEL + .6; } }
          for (const c of cells) { w.kind[c] = type === 'akker' ? K.AKKER : type === 'tuin' ? K.TUIN : type === 'weide' ? K.WEIDE : K.BOOMGAARD; w.field[c] = fid; w.gen[c] = gen; w.crop[c] = f.crop; w.fieldAng[c] = ((f.ang % Math.PI) + Math.PI) % Math.PI; }
          if (type === 'akker' && R() < .6) w.works.push({ type: 'steenhoop', cell: R.pick(cells), gen: gen + 1 });
          if (type === 'weide') { f.fruit = ''; if (R() < .6) f.shade = R.pick(cells); }
          w.fields.push(f); fid++; got += cells.length;
        }
      }
    }
  }

  /* ---------- veldpaden: naar de kudde, naar de akkers en naar het water om te wassen en te drenken ---------- */
  for (const v of villages) {
    const { prev } = dijkstra(v.well, 1500);
    const herd = w.herds.find(hd => hd.village === v.id); if (herd) trace(prev, herd.home, 2, v.founded + 1);
    for (const f of w.fields.filter(f => f.village === v.id).slice(0, 6)) trace(prev, f.cells[0], 2, f.gen || v.founded + 2);
    let best = -1, bd = 1e9; for (let i = 0; i < N; i++) if (w.kind[i] === K.RIVIER) { const d = hexDist(i, v.well); if (d < bd && d < 26) { bd = d; best = i; } }
    if (best >= 0) { const far = nb[best].find(j => w.kind[j] === K.RIVIER && hexDist(j, v.well) > bd) ?? best; trace(prev, far, 2, v.founded + 1); }
  }
  for (let i = 0; i < N; i++) if (w.path[i] >= 2 && (w.kind[i] === K.NAT || w.kind[i] === K.ROTS || w.kind[i] === K.WEIDE)) w.kind[i] = K.PAD;
  // oversteken (E3): waar een pad het water kruist. Wat er gebouwd wordt, hangt af van het belang van de weg en van het water:
  // een voorde waar het water breed en traag is, stapstenen bij weinig verkeer, een plankbrug, een boog, op de handelsroute een brug met meerdere bogen.
  { const wetC = j => w.kind[j] === K.RIVIER || w.kind[j] === K.BEDDING, done = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (done[i] || !wetC(i) || !w.path[i]) continue;
      // de natte padcellen van deze oversteek
      const cells = [i]; done[i] = 1;
      for (let k = 0; k < cells.length && cells.length < 6; k++) for (const j of nb[cells[k]]) if (!done[j] && wetC(j) && w.path[j] >= 2) { done[j] = 1; cells.push(j); }
      const dry = [...new Set(cells.flatMap(c => nb[c]).filter(j => !wetC(j) && w.path[j] && w.kind[j] !== K.HUIS))];
      if (dry.length < 1) continue;
      // de twee landhoofden: aan weerszijden van het water, waar het pad echt verder loopt (geen doodlopend stukje oever)
      const dS = new Set(dry), mxC = cells.reduce((q, c) => q + cx(c), 0) / cells.length, mzC = cells.reduce((q, c) => q + cz(c), 0) / cells.length;
      const verder = j => nb[j].some(k => !wetC(k) && !dS.has(k) && w.path[k] >= 1) ? 1 : 0;
      let a = dry[0], b = dry[dry.length - 1], bd = -1, bS = -1e9;
      for (const x of dry) for (const y of dry) { if (x >= y) continue; const d = (cx(x) - cx(y)) ** 2 + (cz(x) - cz(y)) ** 2, tegen = (cx(x) - mxC) * (cx(y) - mxC) + (cz(x) - mzC) * (cz(y) - mzC) < 0;
        if (!tegen) continue; const sc = (verder(x) + verder(y)) * 20 + Math.min(w.path[x], w.path[y]) * 2 - Math.abs(Math.sqrt(d) - 7) * .3; if (sc > bS) { bS = sc; bd = d; a = x; b = y; } }
      if (bd < 0) for (const x of dry) for (const y of dry) { const d = (cx(x) - cx(y)) ** 2 + (cz(x) - cz(y)) ** 2; if (d > bd) { bd = d; a = x; b = y; } }
      if (a === b) { const c0 = cells[0]; b = nb[c0].find(j => j !== a && (cx(j) - cx(c0)) * (cx(a) - cx(c0)) + (cz(j) - cz(c0)) * (cz(a) - cz(c0)) < -4) ?? a; }
      // een brug of voorde verbindt twee wegen: loopt het pad maar aan één oever tot het water (water halen, vee drenken), dan
      // komt er geen oversteek naar nergens (Thomas 21 dec: elke aangelegde weg sluit aan, aan beide kanten)
      if (a === b || !w.path[a] || !w.path[b] || !verder(a) || !verder(b)) continue;
      // de landhoofden en hun aansluiting worden pad, ook op rots of in de struiken, zodat het lint tot op de brug loopt
      for (const e of [a, b]) for (const j of [e, ...nb[e].filter(k => !wetC(k) && !dS.has(k) && w.path[k] >= 1)]) if (w.kind[j] === K.NAT || w.kind[j] === K.ROTS || w.kind[j] === K.WEIDE || w.kind[j] === K.STRAND) { w.kind[j] = K.PAD; w.path[j] = Math.max(2, w.path[j]); }
      const river = cells.some(c => w.kind[c] === K.RIVIER), use = Math.max(...cells.map(c => w.path[c])), route = cells.some(c => w.route[c]);
      const g0 = Math.max(1, ...cells.map(c => w.gen[c] || 1)), vel = Math.max(...cells.map(c => w.vel[c] || 0)), span = Math.sqrt(bd);
      const main = cells.reduce((x, y) => w.acc[y] > w.acc[x] ? y : x, cells[0]);
      let type;
      if (!river) type = use >= 5 ? 'drempel' : null;
      else if (route || use >= 12) type = span > 9 ? 'boog3' : 'boog';
      else if (use >= 6) type = 'boog';
      else if (vel >= .4) type = 'plank';                                   // te snel om door te waden
      else type = cells.length > 1 ? 'voorde' : 'stenen';                    // traag water: breed doorwaden, smal over stapstenen
      if (!type) continue;
      const o = { cell: main, cells, a, b, type, gen: g0, use, route, span };
      if (type === 'boog' || type === 'boog3') { o.ford = g0; o.gen = Math.min(14, g0 + 2 + (route ? 0 : 3) + R.int(0, 2)); }
      if (type === 'plank') o.gen = g0 + 1;
      w.bridges.push(o);
    } }
  /* ---------- de kust (E6): zoutpannen op de vlakke kust, een vissersplaats bij de landing ---------- */
  if (w.landing >= 0) {
    const L = w.landing;
    // zoutpannen: vlak, net boven zee, dicht bij de landing (het zout gaat met de karavaan de berg op)
    const okZ = i => (w.kind[i] === K.STRAND || w.kind[i] === K.NAT) && w.hm[i] < 2.6 && slopeMax(i) <= 1 && !w.route[i] && !w.path[i] && edgeDist(i) > 2;
    let seed = -1, sd = 1e9; for (let i = 0; i < N; i++) if (okZ(i) && nb[i].some(j => w.kind[j] === K.ZEE || w.kind[j] === K.STRAND)) { const d = hexDist(i, L); if (d > 2 && d < sd && d < 40) { sd = d; seed = i; } }
    if (seed >= 0) {
      const cells = [seed], seen = new Set([seed]), lev = Math.max(0, w.lev[seed]);
      for (let k = 0; k < cells.length && cells.length < 9; k++) for (const j of nb[cells[k]]) { if (seen.has(j) || cells.length >= 9) continue; seen.add(j); if (okZ(j)) cells.push(j); }
      if (cells.length >= 3) {
        for (const c of cells) { w.kind[c] = K.ZOUT; w.gen[c] = 3; w.lev[c] = lev; w.hm[c] = lev * LEVEL + .6; w.leveled[c] = 1; w.busy[c] = 1; w.fieldAng[c] = .3; }
        w.saltpans = cells;
        const edge = cells.flatMap(c => nb[c]).find(j => (w.kind[j] === K.NAT || w.kind[j] === K.STRAND) && !w.busy[j]);
        if (edge !== undefined) w.works.push({ type: 'zouthoop', cell: edge, gen: 4 });
      }
    }
    // vissersplaats: boten op het strand naast de steiger, netten op palen, vis op rekken
    const beach = []; { const q = [L], seen = new Set([L]); for (let k = 0; k < q.length && beach.length < 8; k++) for (const j of nb[q[k]]) if (!seen.has(j) && hexDist(j, L) < 6) { seen.add(j); if (w.kind[j] === K.STRAND && !w.busy[j] && nb[j].some(x => w.kind[x] === K.ZEE)) beach.push(j); if (w.kind[j] === K.STRAND || w.kind[j] === K.NAT) q.push(j); } }
    beach.slice(0, 5).forEach((c, k) => { w.works.push({ type: 'boot', cell: c, gen: 2 + k * 2 }); w.busy[c] = 1; });
    const land = beach.length ? nb[beach[0]].find(j => (w.kind[j] === K.STRAND || w.kind[j] === K.NAT) && !w.busy[j]) : undefined;
    if (land !== undefined) { w.works.push({ type: 'netten', cell: land, gen: 2 }); w.busy[land] = 1; }
    const rack = beach.length > 5 ? beach[5] : land !== undefined ? nb[land].find(j => (w.kind[j] === K.STRAND || w.kind[j] === K.NAT) && !w.busy[j]) : undefined;
    if (rack !== undefined) { w.works.push({ type: 'visrek', cell: rack, gen: 3 }); w.busy[rack] = 1; }
    w.fishing = { beach, land, rack };
  }

  /* ---------- het fort als hart van de streek: zaal, kapel, markt voor de poort ---------- */
  if (w.fort) {
    const f = w.fort, ring = f.inner.filter(i => hexDist(i, f.top) >= 3 && hexDist(i, f.top) <= 5);
    if (ring.length) { f.hall = ring[R.int(0, ring.length - 1)]; f.chapel = ring.reduce((a, b) => hexDist(b, f.hall) > hexDist(a, f.hall) ? b : a, ring[0]); }
    f.yard = f.inner.filter(i => i !== f.top && i !== f.hall && i !== f.chapel && !nb[f.top].includes(i));
    f.bailey = f.outer.slice();
    f.stalls = [];
    if (f.gate >= 0) {
      // voorplein: de bewoners effenen de grond voor de poort tot een marktterras met een keermuur
      const gl = w.lev[f.gate];
      for (let i = 0; i < N; i++) { const d = hexDist(i, f.gate); if (d > 2 || w.kind[i] === K.FORT || w.kind[i] === K.GRACHT || w.kind[i] === K.RIVIER || w.kind[i] === K.BEDDING || w.kind[i] === K.HUIS || w.busy[i]) continue;
        if (Math.abs(w.lev[i] - gl) > 3) continue; w.lev[i] = gl; w.hm[i] = gl * LEVEL + .6; w.leveled[i] = 1; if (w.kind[i] !== K.PAD) { w.kind[i] = K.PLEIN; w.owner[i] = -2; } if (!w.gen[i] || w.gen[i] > 8) w.gen[i] = 8; }
      const q = [f.gate], seen = new Set(q);
      for (let k = 0; k < q.length && f.stalls.length < 4; k++) for (const j of nb[q[k]]) { if (seen.has(j)) continue; seen.add(j); const d = hexDist(j, f.gate); if (d > 4) continue;
        if ((w.kind[j] === K.NAT || w.kind[j] === K.WEIDE || w.kind[j] === K.PLEIN) && !w.busy[j] && !w.route[j] && d >= 1 && w.path[j] < 2) { w.works.push({ type: 'kraam', cell: j, gen: 10, fort: 1 }); w.busy[j] = 1; f.stalls.push(j); }
        if (w.kind[j] !== K.FORT && w.kind[j] !== K.GRACHT) q.push(j); }
    }
  }

  /* ---------- uitdagingen en hoe de bewoners ze oplosten (S1) ---------- */
  challenges(w, R, { nb, hexDist, dijkstra, slopeMax, edgeDist, fortDist });
  waterWorks(w, R, { nb, hexDist, slopeMax });
  townLife(w, R, { nb, hexDist, slopeMax });
  indexWorks(w);
  for (const o of w.works) w.busy[o.cell] = 1;

  /* ---------- begroeiing (N2) ---------- */
  plant(w, R, nC);

  /* ---------- grotten: waar water de kalk oploste (en zelden een lavabuis in basalt) ---------- */
  grotten(w, seed);

  /* ---------- ruïnes: de burcht is vervallen, rond het eiland resten van wie er vroeger woonde ---------- */
  if (P.burcht !== 'heel') ruines();

  /* ---------- bewoners (S2) ---------- */
  populate(w, R, { nb, hexDist, dijkstra });
  return w;
}

/* ---------- grotten ----------
   Regenwater met wat koolzuur lost kalksteen op langs spleten en lagen; zo ontstaan holen in rotswanden landinwaarts, en aan de kust
   hollen de golven ze verder uit (zeegrotten, vaak op zeeniveau). In basalt zijn grotten zeldzaam (een oude lavabuis); in leem en
   zandige grond houdt een hol het niet. Een grot opent zich in een rotswand van minstens twee niveaus (2,4 m), naar het lagere land
   of de zee toe. Grotere wanden geven grotere openingen.
   w.grotten = [{ id, cel (de rots erboven), voor (de cel voor de ingang: daar sta je), soort: 'kust'|'land', toegang: 'land'|'zee',
     grootte: 'klein'|'middel'|'groot', richting (radialen, de ingang kijkt die kant uit), x, z, y (voet van de ingang), breed, hoog,
     water (druppelwater of een bronnetje binnen), bewoonbaar (droog, groot genoeg, te voet bereikbaar) }] */
function grotten(w, seed) {
  const { N, nb } = w; let a = (seed * 2654435761 + 99991) >>> 0; const R = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const kalk = i => (w.geo0 || w.geo)[i] === 0, basalt = i => (w.geo0 || w.geo)[i] === 1;
  const kand = [];
  for (let i = 0; i < N; i++) {
    const k = w.kind[i]; if (!(k === K.ROTS || k === K.NAT) || w.busy[i] || w.lake?.[i]) continue;
    const g = kalk(i) ? 1 : basalt(i) ? .12 : 0; if (!g) continue;
    for (const j of nb[i]) {
      const zee = w.kind[j] === K.ZEE, val = zee ? w.lev[i] - 0 : w.lev[i] - w.lev[j]; if (val < 2) continue;
      if (!zee && ![K.NAT, K.ROTS, K.STRAND, K.WEIDE, K.BEDDING].includes(w.kind[j])) continue;
      if (!zee && w.busy[j]) continue;
      const kust = zee || (w.kustD && w.kustD[j] <= 1);
      kand.push({ i, j, zee, kust, val, sc: g * (1 + Math.min(4, val) * .25) * (kust ? 1.3 : 1) * (.6 + R() * .8) }); }
  }
  kand.sort((p, q) => q.sc - p.sc);
  const ver = (p, q) => Math.hypot(w.cx(p) - w.cx(q), w.cz(p) - w.cz(q)) / 3;
  const kalkDeel = (() => { let n = 0, t = 0; for (let i = 0; i < N; i++) if (w.kind[i] !== K.ZEE) { t++; if (kalk(i)) n++; } return t ? n / t : 0; })();
  const maxK = Math.round(1 + kalkDeel * 4), maxL = Math.round(1 + kalkDeel * 4), lijst = [];
  for (const c of kand) {
    const soort = c.kust ? 'kust' : 'land';
    if (lijst.filter(q => q.soort === soort).length >= (soort === 'kust' ? maxK : maxL)) continue;
    if (lijst.some(q => ver(q.cel, c.i) < 14)) continue;
    const grootte = c.val >= 5 ? (R() < .6 ? 'groot' : 'middel') : c.val >= 3 ? (R() < .55 ? 'middel' : 'klein') : (R() < .25 ? 'middel' : 'klein');
    const breed = { klein: 1.4, middel: 2.6, groot: 4 }[grootte] * (.85 + R() * .3);
    const yv = c.zee ? 0 : w.lev[c.j] * LEVEL + .6, yb = w.lev[c.i] * LEVEL + .6, hoog = Math.max(1.1, Math.min(yb - yv - .5, breed * (.75 + R() * .25)));
    const x = (w.cx(c.i) + w.cx(c.j)) / 2, z = (w.cz(c.i) + w.cz(c.j)) / 2;
    const water = !c.zee && (w.moist[c.i] > .62 || R() < .18);
    lijst.push({ id: lijst.length, cel: c.i, voor: c.j, soort, toegang: c.zee ? 'zee' : 'land', grootte, richting: Math.atan2(w.cz(c.j) - w.cz(c.i), w.cx(c.j) - w.cx(c.i)),
      x, z, y: yv, breed: +breed.toFixed(2), hoog: +hoog.toFixed(2), water, bewoonbaar: !c.zee && grootte !== 'klein' && hoog >= 1.8 });
  }
  w.grotten = lijst;
  // geen bomen in de opening
  if (lijst.length) w.trees = w.trees.filter(t => !lijst.some(g => Math.hypot(t.x - g.x, t.z - g.z) < g.breed * .7 + .6));
}

/* ---------- W: water als kostbaar goed ----------
   Molens waar het water snel loopt, een noria (schepradwiel) waar het breed en traag is, irrigatiekanalen die van een hoger punt
   langs de helling naar de akkers en tuinen zakken (nooit bergop), sluisjes per veld, een waterbekken bij de bron. De kroniek
   vertelt wie het water mocht gebruiken. w.channels en w.water (per dorp) zijn de gegevens voor een latere settlerlaag. */
function waterWorks(w, R, H) {
  const { nb, hexDist, slopeMax } = H, { N } = w, C = w.chronicle, y = g => 800 + g * 25;
  const cl = g => Math.max(2, Math.min(15, g));
  w.channels = []; w.canal = new Uint8Array(N); w.water = [];
  const dryBank = (r, ok) => nb[r].find(j => (w.kind[j] === K.NAT || w.kind[j] === K.WEIDE || w.kind[j] === K.PAD || w.kind[j] === K.BEDDING || w.kind[j] === K.ROTS) && !w.busy[j] && w.kind[j] !== K.HUIS && (!ok || ok(j)));
  // kanaal: alleen bergaf of vlak, nooit meer dan één niveau per stap; huizen, rivieren en de zee zijn in de weg
  const canal = (src, targets, maxC = 900) => {
    const T = new Set(targets), dist = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), q = [[0, src]]; dist[src] = 0;
    while (q.length) { q.sort((a, b) => b[0] - a[0]); const [d, i] = q.pop(); if (d > dist[i] || d > maxC) continue; if (T.has(i)) { const out = []; let c = i; while (c >= 0) { out.push(c); c = prev[c]; } return out.reverse(); }
      for (const j of nb[i]) { const dl = w.lev[i] - w.lev[j]; if ((dl < 0 && !(i === src && dl >= -3)) || dl > 1) continue; /* bij de inlaat zet een stuw het water hoger */ const k = w.kind[j]; if (k === K.HUIS || k === K.ZEE || k === K.FORT || k === K.GRACHT || (k === K.RIVIER && i !== src) || k === K.GROEVE) continue;
        const c = d + 1 + dl * .8 + (k === K.ROTS ? 1.5 : 0) + (k === K.PAD ? .6 : 0) + (w.canal[j] ? -.5 : 0); if (c < dist[j]) { dist[j] = c; prev[j] = i; q.push([c, j]); } } }
    return null;
  };
  for (const v of w.villages) {
    const info = { village: v.id, well: v.well, river: -1, spring: -1, mill: -1, noria: -1, canals: 0, cisterns: 0 };
    if (v.decline) { info.score = 0; info.declined = v.decline; v.water = 0; w.water.push(info); continue; }   // het water viel weg voor er iets gebouwd werd
    let bestR = -1, bdR = 1e9; for (let i = 0; i < N; i++) if (w.kind[i] === K.RIVIER) { const d = hexDist(i, v.well); if (d < bdR) { bdR = d; bestR = i; } }
    info.river = bdR < 25 ? bestR : -1; info.riverDist = bdR;
    let sp = -1, sd = 1e9; for (const s2 of w.springs) { const d = hexDist(s2, v.well); if (d < sd) { sd = d; sp = s2; } } info.spring = sd < 18 ? sp : -1;
    // de watermolen: snel water in de hoofdgeul, niet in de val zelf, op loopafstand
    { let best = -1, bs = -1e9;
      for (let i = 0; i < N; i++) { if (w.kind[i] !== K.RIVIER || w.chan[i] >= 0 || w.fall[i] || w.pool[i] || w.vel[i] < .3) continue; const d = hexDist(i, v.well); if (d > 22) continue; const bank = dryBank(i, j => slopeMax(j) <= 4); if (bank === undefined) continue; const sc = w.vel[i] * 3 - d * .15 + R() * .3; if (sc > bs) { bs = sc; best = i; } }
      // een watermolen is duur en laat: hoogstens twee op het eiland, alleen bij een dorp van enige omvang, en alleen waar het rad vrij
      // in de stroom hangt (de rivier loopt stroomop en stroomaf door, de oever is niet hoger dan het rad)
      const vrij = i => { const up = nb[i].filter(j => w.kind[j] === K.RIVIER).length; const bank = dryBank(i, j => slopeMax(j) <= 4); return up >= 2 && bank !== undefined && w.lev[bank] - w.lev[i] <= 2; };
      if (best >= 0 && !vrij(best)) best = -1;
      if (best >= 0 && ((w._molen = w._molen || 0) >= 2 || v.houses.length < 10)) best = -1;
      if (best >= 0) { w._molen++; const bank = dryBank(best, j => slopeMax(j) <= 4), g = cl(v.founded + R.int(3, 6)); w.works.push({ type: 'molen', cell: bank, river: best, gen: g, village: v.id, vel: w.vel[best] }); w.busy[bank] = 1; info.mill = bank;
        C.push({ gen: g, village: v.id, title: `De watermolen van ${v.name}, ${y(g)}`, text: 'Tot dan maalden de vrouwen het graan met de handmolen, elke ochtend een uur.', fix: 'Waar de stroom het snelst loopt, bouwde het dorp een molen met een houten schoepenrad. De molenaar neemt een deel van het meel als loon.' }); } }
    // de noria: een groot schepradwiel in breed, traag water tilt het water in een goot op bogen naar de velden
    const fieldCells = w.fields.filter(f => f.village === v.id && f.kind !== 'weide').flatMap(f => f.cells).concat(v.houses.flatMap(id => w.houses[id].terraces || []));
    { let best = -1, bs = -1e9;
      for (let i = 0; i < N; i++) { if (w.kind[i] !== K.RIVIER || w.vel[i] > .35 || w.acc[i] < 900 || w.fall[i]) continue; const d = hexDist(i, v.well); if (d > 18) continue; const bank = dryBank(i); if (bank === undefined) continue; const sc = Math.log(w.acc[i]) - d * .12 + R() * .3; if (sc > bs) { bs = sc; best = i; } }
      if (best >= 0 && fieldCells.length && (w._noria = (w._noria || 0)) < 1 && v.houses.length >= 12 && fieldCells.some(f => w.lev[f] >= w.lev[best] + 2)) { w._noria++; const bank = dryBank(best), g = cl(v.founded + R.int(5, 9));
        // de goot op de bogen: rechtdoor van de oever naar het dichtstbijzijnde veld (zoals in Hama), hooguit 9 cellen
        // het veld moet lager liggen dan de top van het rad (de goot daalt), en tussen rad en veld mag de grond niet boven de goot uitsteken
        const cx = i => ((i % w.W) + 0.5 * ((i / w.W | 0) & 1)) * CELL, cz = i => (i / w.W | 0) * SQ3 / 2 * CELL;
        const LV = LEVEL, wy0 = w.lev[best] * LV + .55, tops = f => w.lev[f] * LV;
        const gootOk = f => { const rr = Math.min(6, Math.max(3, (tops(f) - wy0) / 2 + 1.2)), y0 = wy0 + 2 * rr - .85, d = hexDist(f, bank); if (tops(f) + .3 > y0 - d * 3 * .01) return false;
          for (let t = .1; t < 1; t += .1) { const x = cx(bank) + (cx(f) - cx(bank)) * t, z = cz(bank) + (cz(f) - cz(bank)) * t, c = cellAt(w, x, z); if (c >= 0 && w.lev[c] * LV > y0 - .6 - (y0 - tops(f)) * t) return false; } return true; };
        let tgt = -1, td = 1e9; for (const f of fieldCells) { const d = hexDist(f, bank); if (d < td && gootOk(f)) { td = d; tgt = f; } }
        if (tgt >= 0 && td <= 9) { w.works.push({ type: 'noria', cell: bank, river: best, to: tgt, gen: g, village: v.id }); w.busy[bank] = 1; info.noria = bank;
          C.push({ gen: g, village: v.id, title: `Het schepradwiel van ${v.name}, ${y(g)}`, text: 'De akkers boven de rivier droogden elke zomer uit; het water stroomde er vlak onder voorbij.', fix: 'Timmerlui uit het zuiden bouwden een noria: een wiel zo hoog als drie huizen dat met de stroom meedraait en het water in een goot op bogen giet. Het kreunt dag en nacht.' }); } } }
    // irrigatiekanalen: van de rivier stroomopwaarts of de bron, langs de helling naar de akkers en tuinen
    { const sources = []; if (info.spring >= 0) sources.push(info.spring);
      for (let i = 0; i < N; i++) if (w.kind[i] === K.RIVIER && w.chan[i] < 0 && hexDist(i, v.well) < 34 && !w.fall[i]) sources.push(i);
      const targets = fieldCells.filter(c => w.kind[c] === K.AKKER || w.kind[c] === K.TUIN || w.kind[c] === K.BOOMGAARD || w.kind[c] === K.TERRAS);
      if (targets.length) {
        sources.sort((a, b) => w.lev[b] - w.lev[a] || hexDist(a, v.well) - hexDist(b, v.well));
        let made = 0;
        for (const src of sources.slice(0, 14)) {
          if (made >= 2) break;
          const left = targets.filter(t => !w.canal[t] && w.lev[t] <= w.lev[src] + (w.kind[src] === K.RIVIER ? 3 : 0)); if (!left.length) break;
          const path = canal(src, left, 110); if (!path || path.length < 3) continue;
          const g = cl(v.founded + R.int(2, 7) + made * 3);
          for (const c of path) w.canal[c] = 1;
          // sluisjes: waar het kanaal een veld raakt
          const sl = path.filter((c, k) => k > 0 && targets.includes(c)).slice(0, 3);
          w.channels.push({ cells: path, gen: g, village: v.id, kind: w.kind[src] === K.RIVIER ? 'irrigatie' : 'bronkanaal', src, sluices: sl });
          for (const c of sl) w.works.push({ type: 'sluis', cell: c, gen: g + 1, village: v.id });
          if (!made) C.push({ gen: g, village: v.id, title: `Het water verdeeld in ${v.name}, ${y(g)}`, text: 'Wie bovenaan woonde, nam het water; wie onderaan woonde, zag zijn tuin verdorren. Er vielen harde woorden.', fix: 'Het dorp groef een kanaal langs de helling, met een sluisje voor elk veld. De waterwachter opent ze om beurten: elke familie heeft haar uren, ook ’s nachts.' });
          made++; info.canals++;
          // takken: van een punt van dit kanaal naar velden die nog droog liggen
          for (let br = 0; br < 2; br++) { const rest = targets.filter(t => !w.canal[t]); if (!rest.length) break; const from = path[Math.floor(path.length * (.3 + br * .3))]; const p2 = canal(from, rest.filter(t => w.lev[t] <= w.lev[from]), 30); if (p2 && p2.length > 2) { for (const c of p2) w.canal[c] = 1; w.channels.push({ cells: p2, gen: g + 1, village: v.id, kind: 'tak', src: from, sluices: [p2[p2.length - 1]] }); w.works.push({ type: 'sluis', cell: p2[p2.length - 1], gen: g + 2, village: v.id }); } }
        } } }
    // waterbekken bij de bron (birket): opslag voor de droge maanden en drinkplaats voor de kudde
    if (info.spring >= 0) { const c = nb[info.spring].find(j => (w.kind[j] === K.NAT || w.kind[j] === K.WEIDE) && !w.busy[j] && slopeMax(j) <= 1); if (c !== undefined) { const g = cl(v.founded + R.int(1, 4)); w.works.push({ type: 'bekken', cell: c, gen: g, village: v.id }); w.busy[c] = 1; info.basin = c; } }
    info.cisterns = w.works.filter(o => o.type === 'stortbak' && hexDist(o.cell, v.well) < 8).length;
    // hoeveel water heeft dit dorp? (0 = droog, 1 = rijk) — voor de kroniek en later voor de settlerlaag
    info.score = Math.min(1, (info.river >= 0 ? Math.max(0, 1 - info.riverDist / 25) * .5 : 0) + (info.spring >= 0 ? .25 : 0) + info.canals * .12 + (info.noria >= 0 ? .1 : 0) + info.cisterns * .03);
    v.water = info.score; w.water.push(info);
  }
}

/* ---------- S1: uitdagingen en oplossingen ----------
   Elke uitdaging volgt uit de plek: een dorp ver van het water krijgt droogte, een dorp bij de bedding overstromingen,
   een dorp bij de kust of aan de route rovers. Het antwoord is altijd iets wat de bewoners bouwen, met een jaartal. */
function challenges(w, R, H) {
  const { nb, hexDist, dijkstra, slopeMax, edgeDist } = H, { N, cx, cz } = w, y = g => w.yearOf(g);
  const C = w.chronicle, cl = g => Math.max(1, Math.min(15, g));
  const freeCell = (near, maxD, test = () => true) => {
    let best = -1, bs = 1e9;
    for (let i = 0; i < N; i++) { if (w.kind[i] !== K.NAT || w.busy[i] || w.flood[i] || edgeDist(i) < 3) continue; const d = hexDist(i, near); if (d > maxD || !test(i)) continue; const s = d + slopeMax(i) * 2; if (s < bs) { bs = s; best = i; } }
    return best;
  };
  const add = o => { w.works.push(o); w.busy[o.cell] = 1; return o; };
  // de aardbeving treft het hele eiland; wie bleef, zette steunberen
  const gq = R.int(7, 11), hit = [];
  for (const h of w.houses) if (h.born < gq && !(h.ruin && h.ruin <= gq) && R() < .3) {
    const r = R.pick(h.rooms); h.phases.push(['herstel', gq + 1]); hit.push(h.id);
    add({ type: 'steunbeer', cell: r.cell, house: h.id, room: h.rooms.indexOf(r), gen: gq + 1, why: C.length });
  }
  for (const h of w.houses) h.phases.sort((a, b) => a[1] - b[1]);
  C.push({ gen: gq, title: `De aardbeving van ${y(gq)}`, text: `Muren scheurden in ${hit.length} huizen. Twee dagen later volgde een naschok, zwakker maar lang genoeg om de gescheurde muren te laten vallen. Onder deze bergen schuiven twee aardplaten tegen elkaar: zo ontstonden ze, en zo beven ze nog.`, fix: 'De families herstelden hun huis en zetten schuine steunberen tegen de gescheurde muren.' });
  for (const v of w.villages) {
    const well = v.well;
    // droogte: hoe verder de put van stromend water, hoe vaker
    if (w.waterDist[well] > 2 || R() < .35) {
      const g = cl(v.founded + R.int(2, 6)), id = C.length;
      C.push({ gen: g, village: v.id, title: `Droogte in ${v.name}, ${y(g)}`, text: 'Twee zomers zonder regen; de put viel droog.', fix: 'Het dorp hakte stortbakken uit voor het regenwater van de daken, en legde een waterleiding naar de bron.' });
      const pl = w.plazas.find(p => p.village === v.id);
      const spots = [...(pl ? pl.cells.filter(c => c !== well).slice(0, 1) : []), ...v.houses.filter(id => !w.houses[id].ruin).slice(0, 3).map(id => w.houses[id].court).filter(c => c >= 0)];
      for (const c of spots) add({ type: 'stortbak', cell: c, gen: g + 1, why: id });
      // waterleiding: van de dichtstbijzijnde hoger gelegen bron, langs de hoogtelijn
      let src = -1, sd = 1e9; for (const sp of w.springs) { const d = hexDist(sp, well); if (d < sd && d < 30 && w.lev[sp] >= w.lev[well]) { sd = d; src = sp; } }
      if (src < 0) { for (let i = 0; i < N; i++) if (w.kind[i] === K.RIVIER && w.lev[i] >= w.lev[well] && hexDist(i, well) < 22) { const d = hexDist(i, well); if (d < sd) { sd = d; src = i; } } }
      if (src >= 0) {
        const { prev } = dijkstra(well, 1500), cells = []; let c = src, n = 0;
        while (c >= 0 && n++ < 400) { cells.push(c); c = prev[c]; }
        if (cells.length > 2) w.works.push({ type: 'leiding', cell: src, cells, gen: g + 2, why: id });
      }
    }
    // overstroming: velden en huizen vlak naast de bedding
    const wet = j => w.kind[j] === K.BEDDING || w.kind[j] === K.RIVIER || (w.kind[j] === K.WEIDE && w.field[j] < 0);
    const edges = [];
    for (let i = 0; i < N; i++) {
      const k = w.kind[i]; if (k !== K.AKKER && k !== K.BOOMGAARD && k !== K.TUIN && k !== K.HUIS && k !== K.TERRAS) continue;
      const mine = k === K.HUIS || k === K.TERRAS ? w.houses[w.owner[i]]?.village === v.id : w.fields[w.field[i]]?.village === v.id;
      if (!mine) continue;
      for (const j of nb[i]) if (wet(j) && w.lev[j] >= w.lev[i] - 1) edges.push([i, j]);
    }
    if (edges.length >= 2) {
      const g = cl(v.founded + R.int(3, 8)), id = C.length;
      C.push({ gen: g, village: v.id, title: `Het water van ${y(g)}`, text: 'Na een nacht onweer in de bergen liep de droge bedding vol en spoelde de akkers weg.', fix: 'De boeren stapelden een keermuur langs de bedding en lieten een strook voor de kuddes vrij.' });
      w.works.push({ type: 'keermuur', cell: edges[0][0], edges, gen: g + 1, why: id });
    }
    // rovers van over zee of langs de route: wie ze ziet aankomen, kan de kuddes binnenhalen
    const nearCoast = w.landing >= 0 && hexDist(well, w.landing) < 55, onRoute = [...nb[well], well].some(j => w.route[j]) || R() < .3;
    if (nearCoast || onRoute) {
      const g = cl(v.founded + R.int(4, 9)), id = C.length;
      C.push({ gen: g, village: v.id, title: `Rovers bij ${v.name}, ${y(g)}`, text: nearCoast ? 'Schepen zonder vlag landden in de baai; de kuddes waren weg voor iemand het zag.' : 'Langs de route stalen ruiters uit de karavanen.', fix: 'Het dorp bouwde een uitkijktoren op de hoogste rots, en een poort waar de weg het dorp binnenkomt. Bij gevaar gaat er een vuur aan.' });
      let top = -1, th = -1e9;
      for (let i = 0; i < N; i++) { if ((w.kind[i] !== K.NAT && w.kind[i] !== K.ROTS) || w.busy[i] || hexDist(i, well) > 9 || hexDist(i, well) < 3) continue; if (w.hm[i] > th) { th = w.hm[i]; top = i; } }
      if (top >= 0) add({ type: 'wachttoren', cell: top, gen: g + 1, why: id });
      // poort: waar de drukste weg de huizen bereikt
      let gate = -1, gs = -1;
      for (let i = 0; i < N; i++) { if (w.kind[i] !== K.PAD || hexDist(i, well) > 5 || hexDist(i, well) < 2) continue; const houses = nb[i].filter(j => w.kind[j] === K.HUIS).length; if (houses >= 1 && w.path[i] > gs) { gs = w.path[i]; gate = i; } }
      if (gate >= 0) { const o = add({ type: 'poort', cell: gate, gen: g + 1, why: id }); const a = nb[gate].filter(j => w.path[j]).sort((p, q) => w.path[q] - w.path[p]); o.dir = a.length ? Math.atan2(cz(a[0]) - cz(gate), cx(a[0]) - cx(gate)) : 0; }
    }
    // na een slechte oogst: een gezamenlijke graanschuur bij de dorsvloer
    if (v.threshing >= 0 && v.threshing !== undefined && R() < .75) {
      const g = cl(v.founded + R.int(5, 10)), id = C.length;
      C.push({ gen: g, village: v.id, title: `Honger in ${v.name}, ${y(g)}`, text: 'Sprinkhanen aten de oogst op; er was geen graan om te zaaien.', fix: 'Sindsdien bewaart het dorp een deel van elke oogst in een gezamenlijke graanschuur, droog en hoog bij de dorsvloer.' });
      const c = freeCell(v.threshing, 4, i => slopeMax(i) <= 1); if (c >= 0) add({ type: 'graanschuur', cell: c, gen: g + 1, why: id });
    }
    // de smidse: als het dorp een groeve heeft, slijten de beitels
    { const c = freeCell(well, 5, i => slopeMax(i) <= 1); if (c >= 0) add({ type: 'smidse', cell: c, gen: cl(v.founded + 2) }); }
  }
  // handel: markt onder het fort, karavanserai aan de route
  if (w.villages.length) {
    const v = w.villages[0], pl = w.plazas.find(p => p.village === v.id), g = 4;
    C.push({ gen: g, village: v.id, title: `De markt van ${v.name}, ${y(g)}`, text: 'Sinds de weg de twee havens van het eiland verbindt, trekken kooplui met ezels langs.', fix: 'Onder het fort, op het plein, kwam een markt met kramen; aan de route bouwden de kooplui een karavanserai met een binnenplaats voor de lastdieren.' });
    if (pl) for (const c of pl.cells.filter(c => c !== pl.well).slice(0, 3)) w.works.push({ type: 'kraam', cell: c, gen: g, why: C.length - 1 });
    let best = -1, bs = 1e9;
    for (let i = 0; i < N; i++) {
      if (w.kind[i] !== K.NAT || w.busy[i] || w.flood[i] || slopeMax(i) > 1) continue;
      if (!nb[i].some(j => w.route[j])) continue;
      const d = Math.abs(hexDist(i, v.well) - 12); if (nb[i].filter(j => w.kind[j] === K.NAT && !w.busy[j] && Math.abs(w.lev[j] - w.lev[i]) <= 1).length < 4) continue;
      if (d < bs) { bs = d; best = i; }
    }
    if (best >= 0) { add({ type: 'karavanserai', cell: best, gen: g + 2, why: C.length - 1 }); for (const j of nb[best]) if (w.kind[j] === K.NAT) w.busy[j] = 1; }
  }
}
function indexWorks(w) {
  const C = w.chronicle;
  C.forEach((c, k) => c.id = k);
  // werk terugvinden per cel (voor het infovenster)
  w.chronicleSorted = [...C].sort((a, b) => a.gen - b.gen);
  w.workAt = new Map(); for (const o of w.works) if (!w.workAt.has(o.cell)) w.workAt.set(o.cell, o);
  for (const o of w.works) if (o.type === 'stadsmuur') for (const [i] of o.edges) if (!w.workAt.has(i) || w.workAt.get(i).type !== 'stadsmuur') { if (!w.workAt.has(i)) w.workAt.set(i, o); }
  for (const b of w.bridges) if (!w.workAt.has(b.cell)) w.workAt.set(b.cell, { type: 'brug', b });
  for (const q of w.quarries) { for (const c of q.cells) w.workAt.set(c, { type: 'groeve', q }); if (q.yard >= 0) w.workAt.set(q.yard, { type: 'werf', q }); }
}

/* ---------- levensloop van de dorpen: verval waar het water wegvalt, een stadje waar alles samenkomt ---------- */
function townLife(w, R, H) {
  const { nb, hexDist, slopeMax } = H, { N, cx, cz } = w, y = g => w.yearOf(g), C = w.chronicle, cl = g => Math.max(1, Math.min(15, g));
  // oude sporen: een mijlpaal langs de route, uit de tijd dat hier een Romeinse weg liep
  { const rc = []; for (let i = 0; i < N; i++) if (w.route[i]) rc.push(i);
    const cand = rc.filter(i => w.landing >= 0 && hexDist(i, w.landing) > 25 && nb[i].some(j => w.kind[j] === K.NAT && !w.busy[j]));
    if (cand.length) { const i = cand[Math.floor(cand.length * .45)], j = nb[i].find(j => w.kind[j] === K.NAT && !w.busy[j]); w.works.push({ type: 'mijlpaal', cell: j, gen: 0 }); w.busy[j] = 1;
      C.push({ gen: 1, title: 'De oude weg', text: 'Lang voor het eerste dorp liep hier al een weg, van de ene baai over de bergrug naar de andere. De Romeinen hadden hem aangelegd, met mijlpalen langs de kant.', fix: 'De eerste bewoners volgden zijn tracé. Hun karavaanroute ligt grotendeels op de oude wegfundering.' }); } }
  // een zonsverduistering: zeldzaam, en daarom opgeschreven
  { const g = 3 + Math.floor(R() * 10); C.push({ gen: g, title: 'De zon werd zwart', text: 'Midden op de dag schoof de maan voor de zon. Het werd schemerig, de vogels zwegen en de honden blaften. Velen dachten dat het een slecht teken was.', fix: 'Een monnik schreef het op: de maan stond precies tussen zon en aarde. Zo weten we nog wanneer het gebeurde.' }); }
  for (const v of w.villages) {
    if (v.decline) {
      const g = v.decline;
      C.push(v.cause === 'bron'
        ? { gen: g, village: v.id, title: `De bron van ${v.name} valt droog, ${y(g)}`, text: 'Na drie droge winters gaf de bron boven het dorp nog maar een straaltje, en toen niets meer. De put volgde.', fix: 'Er was geen rivier dichtbij om op terug te vallen. De jonge gezinnen trokken eerst weg, naar de stad en naar de kust; de ouderen bleven het langst. Twee generaties later staan er alleen muren zonder dak.' }
        : { gen: g, village: v.id, title: `De beek verlegt haar loop bij ${v.name}, ${y(g)}`, text: 'Een voorjaarsvloed brak door de oever hogerop. Sindsdien loopt het water door een ander dal en ligt de oude bedding droog.', fix: 'De tuinen verdorden. Men groef een tijd naar het water in de droge bedding, maar het dorp liep leeg.' });
      // de akkers van het dorp worden weer weide; de terrassen blijven als treden in het landschap
      for (const f of w.fields.filter(f => f.village === v.id)) for (const c of f.cells) if (w.kind[c] === K.AKKER || w.kind[c] === K.TUIN) { w.kind[c] = K.WEIDE; w.graze[c] = 1; }
      if (v.cause === 'bron') { const sp = w.springs.reduce((a, b) => hexDist(b, v.well) < hexDist(a, v.well) ? b : a, w.springs[0]); if (sp !== undefined && hexDist(sp, v.well) <= 6) (w.drySprings ||= []).push(sp); }
      v.abandoned = Math.min(16, g + 4);
    }
    if (!v.town) continue;
    const g0 = v.town, live = v.houses.map(id => w.houses[id]).filter(h => !h.ruin), plaza = w.plazas.find(p => p.village === v.id);
    C.push({ gen: g0, village: v.id, title: `${v.name} wordt een stad, ${y(g0)}`, text: 'Het water liep er altijd, het fort was dichtbij en de karavanen kwamen langs. Ambachtslui uit de bergdorpen kwamen er wonen.', fix: 'Elke generatie kwamen er huizen bij, tegen elkaar, met gedeelde muren. Het plein werd een markt.' });
    // het stadsgebied: de huizen en wat er net omheen ligt
    const T = new Uint8Array(N); const core = [...live.flatMap(h => h.rooms.map(r => r.cell)), ...(plaza ? plaza.cells : []), v.well];
    for (const c of core) { T[c] = 1; for (const j of nb[c]) if (hexDist(j, v.well) <= 11 && w.kind[j] !== K.ZEE && w.kind[j] !== K.RIVIER) T[j] = 1; }
    // gaten dichten: een cel die grotendeels omringd is door stad, hoort erbij
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N; i++) if (!T[i] && w.kind[i] !== K.ZEE && w.kind[i] !== K.RIVIER && nb[i].filter(j => T[j]).length >= 4) T[i] = 1;
    w.city = w.city || new Uint8Array(N);
    // kloven gedicht: droge beddingen en spleten in het stadsgebied worden opgevuld en overwelfd; er komt een straat overheen
    const filled = [];
    for (let i = 0; i < N; i++) if (T[i] && (w.kind[i] === K.BEDDING || (w.kind[i] === K.NAT || w.kind[i] === K.ROTS) && nb[i].filter(j => T[j] && w.lev[j] - w.lev[i] >= 2).length >= 3)) {
      const lv = nb[i].filter(j => T[j]).map(j => w.lev[j]).sort((a, b) => a - b), L = lv[lv.length >> 1];
      if (L > w.lev[i]) { w.lev[i] = L; w.hm[i] = L * LEVEL + .6; }
      w.kind[i] = K.PAD; w.paved[i] = 1; w.leveled[i] = 1; w.gen[i] = cl(g0 + 2); filled.push(i);
    }
    if (filled.length) { C.push({ gen: cl(g0 + 2), village: v.id, title: `De kloof in ${v.name} gedicht, ${y(g0 + 2)}`, text: 'Midden door de stad liep een droge bedding. Wie aan de overkant woonde, klom elke dag naar beneden en weer naar boven.', fix: 'De stad vulde de kloof met puin uit de groeve en overwelfde de goot eronder. Bij onweer raast het water nu onder de straat door.' });
      w.works.push({ type: 'overwelving', cell: filled[0], cells: filled, gen: cl(g0 + 2), why: C.length - 1 }); }
    // straten: waar mensen lopen, wordt geplaveid
    for (let i = 0; i < N; i++) if (T[i] && (w.kind[i] === K.PAD || w.kind[i] === K.NAT && w.path[i] >= 2)) { w.kind[i] = K.PAD; w.paved[i] = 1; if (!w.gen[i] || w.gen[i] > g0 + 1) w.gen[i] = cl(g0 + 1); }
    for (let i = 0; i < N; i++) if (T[i]) w.city[i] = 1;
    // de stadsmuur: langs de rand, behalve waar een rotswand al verdedigt; poorten waar de wegen binnenkomen
    const edges = [], gates = [];
    for (let i = 0; i < N; i++) if (T[i]) for (const j of nb[i]) { if (T[j]) continue; if (w.lev[i] - w.lev[j] >= 4) continue; const e = [i, j]; edges.push(e); if (w.route[j] || w.path[j] >= 3 || w.route[i] && w.path[j] >= 1) gates.push(edges.length - 1); }
    // poorten uitdunnen: hoogstens één per wegrichting
    const gk = []; for (const k of gates) if (gk.every(q => hexDist(edges[q][0], edges[k][0]) > 6)) gk.push(k);
    if (edges.length > 6) {
      C.push({ gen: cl(g0 + 3), village: v.id, title: `Een muur rond ${v.name}, ${y(g0 + 3)}`, text: 'Een stad met een markt trekt kooplui aan, maar ook rovers. Twee keer werden de kramen in één nacht leeggehaald.', fix: `De burgers bouwden een muur met ${gk.length} poort${gk.length === 1 ? '' : 'en'} en torens op de hoeken. Waar de rots steil afvalt, was geen muur nodig.` });
      w.works.push({ type: 'stadsmuur', cell: edges[0][0], edges, gates: gk, gen: cl(g0 + 3), village: v.id, why: C.length - 1 });
    }
    // nieuwe noden: meer monden, meer water en een grotere markt
    if (plaza) {
      const spot = plaza.cells.find(c => c !== v.well && !w.busy[c]);
      if (spot !== undefined) { C.push({ gen: cl(g0 + 4), village: v.id, title: `Water voor de stad, ${y(g0 + 4)}`, text: 'De oude put was te klein voor zoveel volk; in de zomer stonden de vrouwen er een uur in de rij.', fix: 'Men legde een leiding naar een fontein op het marktplein, met een drinkbak voor de lastdieren ernaast.' });
        w.works.push({ type: 'fontein', cell: spot, gen: cl(g0 + 4), why: C.length - 1 }); w.busy[spot] = 1; }
      let n = 0; for (const c of plaza.cells.flatMap(c => nb[c])) { if (n >= 4) break; if (T[c] && (w.kind[c] === K.PAD || w.kind[c] === K.NAT || w.kind[c] === K.PLEIN) && !w.busy[c] && !w.route[c]) { w.works.push({ type: 'kraam', cell: c, gen: cl(g0 + 1 + n) }); w.busy[c] = 1; n++; } }
    }
  }
}

/* ---------- S2: bewoners ----------
   Elk bewoond huis krijgt een gezin. Beroepen volgen uit wat er is: akkers en terrassen geven boeren, een kudde een herder,
   een groeve steenkappers, de aanlegplaats vissers en kooplui, het fort een wacht. Ieder heeft een huis, een werkplek en een weg ertussen. */
const VOORN_M = ['Yusuf', 'Nikos', 'Elias', 'Karim', 'Petros', 'Giorgos', 'Tomas', 'Hanna', 'Michalis', 'Salim', 'Yannis', 'Boulos', 'Stavros', 'Ibrahim', 'Andreas', 'Daoud', 'Manolis', 'Khalil'];
const VOORN_V = ['Maria', 'Elena', 'Sofia', 'Leila', 'Anna', 'Miriam', 'Rania', 'Salma', 'Eleni', 'Nadia', 'Katerina', 'Yasmin', 'Despina', 'Rima', 'Irini', 'Samira', 'Zoe', 'Layla'];
export const JOBS = {
  boer: ['boer', 'boerin'], herder: ['herder', 'herderin'], steenkapper: ['steenkapper', 'steenkapper'], ezeldrijver: ['ezeldrijver', 'ezeldrijfster'],
  smid: ['smid', 'smid'], bakker: ['bakker', 'bakster'], pottenbakker: ['pottenbakker', 'pottenbakster'], wever: ['wever', 'weefster'],
  koopman: ['koopman', 'koopvrouw'], visser: ['visser', 'visser'], wachter: ['wachter', 'wachter'], priester: ['priester', 'priester'],
  waterdrager: ['waterdrager', 'waterdraagster'], wasvrouw: ['wasman', 'wasvrouw'], houthakker: ['houthakker', 'houthakster'], waterhalen: ['waterhaler', 'haalt water'], reiziger: ['reiziger', 'pelgrim'], netboeter: ['netboeter', 'netboetster'], visverkoper: ['visverkoper', 'visverkoopster'], zoutwerker: ['zoutwerker', 'zoutwerkster'], molenaar: ['molenaar', 'molenaarster'], waterwachter: ['waterwachter', 'waterwachter'], kind: ['kind', 'kind'], oudste: ['dorpsoudste', 'dorpsoudste'],
  poortwachter: ['poortwachter', 'poortwachter'], heer: ['heer van het fort', 'vrouwe'], vrouwe: ['heer', 'vrouwe van het fort'], rentmeester: ['rentmeester', 'rentmeesteres'], kapelaan: ['kapelaan', 'kapelaan'], kok: ['kok', 'kokkin'], stalknecht: ['stalknecht', 'staljongen'], dienstmeid: ['knecht', 'dienstmeid'], drager: ['drager', 'draagster'], ruiter: ['ruiter', 'ruiter'],
};
function populate(w, R, H) {
  const { nb, hexDist, dijkstra } = H, { N, cx, cz } = w, P = w.people;
  const walk = new Map(); // per dorp: kortste wegen vanaf de put
  const routeFrom = (tree, a) => { const out = []; let c = a, n = 0; while (c >= 0 && n++ < 900) { out.push(c); c = tree.prev[c]; } return out; }; // a → put
  const join = (tree, a, b) => { const ra = routeFrom(tree, a), rb = routeFrom(tree, b).reverse(); const set = new Map(ra.map((c, k) => [c, k])); for (let k = 0; k < rb.length; k++) if (set.has(rb[k])) return ra.slice(0, set.get(rb[k])).concat(rb.slice(k)); return ra.concat(rb); };
  const person = (o) => { o.id = P.length; o.v = o.v ?? -1; P.push(o); return o; };
  const name = (f) => R.pick(f ? VOORN_V : VOORN_M);
  for (const v of w.villages) {
    const tree = dijkstra(v.well, 900); walk.set(v.id, tree);
    const live = v.houses.map(id => w.houses[id]).filter(h => !h.ruin);
    const fields = w.fields.filter(f => f.village === v.id);
    const herd = w.herds.find(hd => hd.village === v.id), q = v.quarry, pl = w.plazas.find(p => p.village === v.id);
    const smidse = w.works.find(o => o.type === 'smidse' && hexDist(o.cell, v.well) < 7);
    const nearLanding = w.landing >= 0 && hexDist(v.well, w.landing) < 40;
    const crafts = ['bakker', 'pottenbakker', 'wever'];
    let k = 0, oldest = null;
    for (const h of live) {
      const home = h.door >= 0 ? h.door : h.rooms[0].cell;
      const fam = [];
      const a1 = 20 + R.int(0, 40), a2 = Math.max(18, a1 + R.int(-8, 4));
      fam.push({ f: 0, age: a1 }, { f: 1, age: a2 });
      for (let c = R.int(0, 4); c > 0; c--) fam.push({ f: R() < .5 ? 1 : 0, age: R.int(2, Math.min(17, a2 - 16)) });
      if (R() < .3) fam.push({ f: R() < .6 ? 1 : 0, age: a1 + R.int(22, 30) });
      for (const m of fam) {
        let job = 'boer', work = home, route = null;
        if (m.age < 12) { job = 'kind'; work = pl ? R.pick(pl.cells) : v.well; }
        else if (m.age > 64) { job = 'oudste'; work = pl ? R.pick(pl.cells) : v.well; }
        else {
          const r = (k++ * 7 + h.id) % 14;
          const has = j => P.some(p => p.v === v.id && p.job === j);
          if (r === 0 && smidse && !has('smid')) { job = 'smid'; work = smidse.cell; }
          else if ((r === 1 || r === 8) && q) { job = 'steenkapper'; work = q.yard >= 0 ? q.yard : q.cells[0]; }
          else if (r === 2 && q && !has('ezeldrijver')) { job = 'ezeldrijver'; work = q.yard >= 0 ? q.yard : q.cells[0]; }
          else if ((r === 4 || v.coastal && (r === 3 || r === 9 || r === 11 || r === 12)) && nearLanding) {
            job = m.f ? (v.coastal ? ['netboeter', 'visverkoper', 'koopman'][(h.id + k) % 3] : 'koopman') : 'visser';
            const fb = w.fishing && w.fishing.beach.length ? w.fishing.beach : [w.landing];
            work = job === 'netboeter' && w.fishing.land !== undefined ? w.fishing.land : job === 'visverkoper' && w.fishing.rack !== undefined ? w.fishing.rack : job === 'visser' ? R.pick(fb) : w.landing; }
          else if (r === 5) { job = crafts[(h.id + k) % 3]; work = h.court >= 0 ? h.court : home; }
          else if (r === 6 && m.f && !has('waterdrager')) { job = 'waterdrager'; work = v.well; }
          else { job = 'boer'; const own = h.terraces.length ? h.terraces : []; const fl = fields.length ? R.pick(fields).cells : []; work = own.length && R() < .6 ? R.pick(own) : fl.length ? R.pick(fl) : home; }
        }
        const p = person({ v: v.id, house: h.id, first: name(m.f), fam: h.family, f: m.f, age: m.age, job, home, work });
        if (job === 'ezeldrijver' && q) { const to = w.fort.gate; if (to >= 0) { const t2 = dijkstra(to, 1500); p.route = routeFrom(t2, q.yard >= 0 ? q.yard : q.cells[0]); p.loop = 1; } }
        else if (job === 'waterdrager') { const far = live.reduce((a, b) => hexDist(b.rooms[0].cell, v.well) > hexDist(a.rooms[0].cell, v.well) ? b : a); p.route = join(tree, far.door >= 0 ? far.door : far.rooms[0].cell, v.well); p.loop = 1; }
        if (!p.route) p.route = join(tree, home, work);
        if (job === 'oudste' && (!oldest || m.age > oldest.age)) oldest = p;
      }
    }
    if (oldest) oldest.title = 'dorpsoudste';
    const extra = (job, f, work, o = {}) => { const h = R.pick(live); if (!h) return null; const home = h.door >= 0 ? h.door : h.rooms[0].cell; const p = person({ v: v.id, house: h.id, first: name(f), fam: h.family, f, age: R.int(16, 60), job, home, work, ...o }); p.route = join(tree, home, work); return p; };
    // de herder van de kudde, met zijn hond; soms een jongen die meeloopt
    const hi = w.herds.indexOf(herd);
    if (herd) { extra('herder', 0, herd.home, { herd: hi, dog: 1 }); if (R() < .5) { const b = extra('herder', 0, herd.home, { herd: hi }); if (b) b.age = R.int(10, 14); } }
    // de wasplaats: aan het dichtstbijzijnde stromende water of de bron
    { let best = -1, bd = 16; for (let i = 0; i < N; i++) if ((w.kind[i] === K.RIVIER || w.springs.includes(i)) && hexDist(i, v.well) < bd) { bd = hexDist(i, v.well); best = i; }
      if (best >= 0) { const shore = nb[best].find(j => w.kind[j] !== K.RIVIER && w.kind[j] !== K.HUIS) ?? best; for (let k = 0; k < 2 + R.int(0, 1); k++) extra('wasvrouw', 1, shore); } }
    // de houthakker in het bos boven het dorp
    { let best = -1, bs = -1e9; for (let i = 0; i < N; i++) { if (w.kind[i] !== K.NAT) continue; const d = hexDist(i, v.well); if (d < 6 || d > 18 || w.zone[i] < .38 || w.zone[i] > .75) continue; const s2 = -Math.abs(d - 10) + w.aspectN[i] * 2; if (s2 > bs) { bs = s2; best = i; } } if (best >= 0) extra('houthakker', 0, best); }
    // marktkraam en put: in het dorp altijd volk
    for (const o of w.works.filter(o => o.type === 'kraam' && hexDist(o.cell, v.well) < 6)) extra('koopman', R() < .6 ? 1 : 0, o.cell);
    for (let k = 0; k < 2; k++) extra('waterhalen', 1, v.well);
    // het water: de molenaar bij de molen, de waterwachter loopt langs het kanaal en zet de sluisjes om
    { const wi = (w.water || []).find(x => x.village === v.id);
      if (wi && wi.mill >= 0 && wi.mill !== undefined) extra('molenaar', 0, wi.mill);
      const ch = (w.channels || []).find(c => c.village === v.id && c.kind !== 'tak');
      if (ch) { const p = extra('waterwachter', 0, ch.cells[ch.cells.length - 1]); if (p) { p.route = p.route.concat(ch.cells.slice().reverse()); p.loop = 1; p.phase = R(); } } }
    // priester bij de kapel als die in de buurt staat
    const kapel = w.works.find(o => o.type === 'kapel' && hexDist(o.cell, v.well) < 18);
    if (kapel && live.length) { const p = person({ v: v.id, house: live[0].id, first: name(0), fam: live[0].family, f: 0, age: R.int(40, 70), job: 'priester', home: v.well, work: kapel.cell }); p.route = join(tree, v.well, kapel.cell); }
  }
  // de kust: vissers bij de boten, netten boeten, zoutwerkers in de pannen, kinderen aan het water
  if (w.fishing && w.villages.length) {
    const v = w.villages.reduce((a, b) => hexDist(b.well, w.landing) < hexDist(a.well, w.landing) ? b : a), tree = walk.get(v.id);
    const live = v.houses.map(id => w.houses[id]).filter(h => !h.ruin);
    const add = (job, f, work, n, o = {}) => { for (let k = 0; k < n && live.length; k++) { const h = R.pick(live), home = h.door >= 0 ? h.door : h.rooms[0].cell; const p = person({ v: v.id, house: h.id, first: name(f), fam: h.family, f, age: o.kid ? R.int(6, 12) : R.int(16, 66), job, home, work, ...o }); p.route = join(tree, home, work); } };
    const { beach, land, rack } = w.fishing;
    if (beach[0] !== undefined) add('visser', 0, beach[0], 3);
    if (land !== undefined) add('netboeter', R() < .5 ? 1 : 0, land, 2), add('netboeter', 1, land, 1);
    if (rack !== undefined) add('visverkoper', 1, rack, 1);
    if (beach[1] !== undefined) add('kind', R() < .5 ? 1 : 0, beach[1], 3, { kid: 1 });
    if (w.saltpans) add('zoutwerker', 0, R.pick(w.saltpans), 3), add('zoutwerker', 1, R.pick(w.saltpans), 1);
  }
  // reizigers en pelgrims langs de route, te voet
  if (w.landing >= 0 && w.pass >= 0 && w.villages.length) {
    const t = dijkstra(w.villages[0].well, 1e6); const full = routeFrom(t, w.landing).reverse().concat(routeFrom(t, w.pass).slice(1));
    for (let k = 0; k < 4; k++) { const f = R() < .3 ? 1 : 0; const p = person({ v: -1, house: -1, first: name(f), fam: R.pick(['uit Jeruzalem', 'uit Cyprus', 'uit Tripoli', 'uit Akko', 'uit Edessa']), f, age: R.int(18, 60), job: 'reiziger', home: w.landing, work: w.pass }); p.route = full; p.loop = 1; p.phase = .1 + k * .23; }
  }
  // het fort leeft: de wacht op de muren, de huishouding binnen, dragers en ruiters die af en aan komen
  if (w.fort) {
    const f = w.fort, yard = f.yard.length ? f.yard : f.inner, bailey = f.bailey.length ? f.bailey : yard;
    const line = (a, b) => [a, b];
    const F = (job, fem, o) => { const p = person({ v: -1, house: -1, first: name(fem), fam: o.fam || 'van het fort', f: fem, age: o.age ?? R.int(18, 55), job, home: o.home ?? f.top, work: o.work, ...o }); p.fort = 1; p.route = p.route || line(p.home, p.work); return p; };
    // wacht: rondes over de weergang van de binnen- en de buitenring, en twee aan de poort
    for (let k = 0; k < 4; k++) F('wachter', 0, { fam: 'van de wacht', age: R.int(18, 45), work: f.top, wall: 'in', loop: 1, phase: k / 4 });
    if (f.outer.length) for (let k = 0; k < 5; k++) F('wachter', 0, { fam: 'van de wacht', age: R.int(18, 45), work: f.top, wall: 'out', loop: 1, phase: k / 5 });
    if (f.gate >= 0) for (let k = 0; k < 2; k++) F('poortwachter', 0, { fam: 'van de wacht', home: R.pick(bailey), work: f.gate });
    // de huishouding
    const heer = F('heer', 0, { fam: R.pick(['de Saône', 'van Margat', 'de Montferrand', 'Gabalas']), age: R.int(34, 52), home: f.top, work: f.hall ?? f.top });
    F('vrouwe', 1, { fam: heer.fam, age: heer.age - R.int(2, 9), home: f.top, work: f.chapel ?? f.top });
    for (let k = 0; k < 3; k++) F('kind', R() < .5 ? 1 : 0, { fam: heer.fam, age: R.int(5, 12), home: f.top, work: R.pick(yard), noble: 1 });
    F('rentmeester', 0, { work: f.gate >= 0 ? f.gate : f.top, home: R.pick(yard) });
    if (f.chapel !== undefined) F('kapelaan', 0, { age: R.int(40, 70), home: f.chapel, work: f.chapel });
    F('kok', 1, { home: R.pick(yard), work: f.hall ?? f.top }); F('kok', 0, { home: R.pick(yard), work: f.hall ?? f.top });
    F('bakker', 0, { home: R.pick(bailey), work: R.pick(bailey) });
    F('stalknecht', 0, { home: R.pick(bailey), work: R.pick(bailey) }); F('stalknecht', 0, { age: R.int(13, 17), home: R.pick(bailey), work: R.pick(bailey) });
    F('smid', 0, { home: R.pick(bailey), work: R.pick(bailey), fam: 'de wapensmid' });
    for (let k = 0; k < 4; k++) F('dienstmeid', 1, { age: R.int(14, 40), home: R.pick(yard), work: k % 2 ? f.top : R.pick(yard) });
    for (let k = 0; k < 2; k++) { const c = R.pick(yard); F('waterhalen', k, { home: R.pick(bailey), work: c }); }
    // de markt voor de poort
    for (const c of f.stalls) { const p = person({ v: 0, house: -1, first: name(R() < .6 ? 1 : 0), fam: 'van de markt', f: 0, age: R.int(20, 60), job: 'koopman', home: c, work: c }); p.f = R() < .6 ? 1 : 0; p.route = [c]; }
    // dragers met ezels: uit elk dorp brengen ze graan, olie, hout en kalk naar het fort
    if (f.gate >= 0) {
      const tg = dijkstra(f.gate, 2500);
      for (const v of w.villages) {
        const live = v.houses.map(id => w.houses[id]).filter(h => !h.ruin); if (!live.length) continue;
        const n = hexDist(v.well, f.gate) < 45 ? 2 : 1;
        for (let k = 0; k < n; k++) { const h = R.pick(live), home = h.door >= 0 ? h.door : h.rooms[0].cell; const p = person({ v: v.id, house: h.id, first: name(0), fam: h.family, f: 0, age: R.int(16, 60), job: 'drager', home, work: f.gate, mule: 1 + (k === 0 && R() < .5 ? 1 : 0) }); p.route = routeFrom(tg, v.well).reverse(); p.loop = 1; p.phase = R(); p.load = ['graan', 'olijfolie', 'brandhout', 'kalk', 'wijn', 'kaas'][(v.id + k * 2) % 6]; }
      }
      // ruiters: boodschappers van de heer, naar de twee havens
      for (const [to, k] of [[w.landing, 0], [w.pass, 1], [w.villages[w.villages.length - 1]?.well ?? -1, 2]]) {
        if (to < 0) continue; const r = routeFrom(tg, to).reverse(); if (r.length < 5) continue;
        const p = person({ v: -1, house: -1, first: name(0), fam: 'van het fort', f: 0, age: R.int(18, 40), job: 'ruiter', home: f.gate, work: to, horse: 1 }); p.route = r; p.loop = 1; p.phase = k * .31; p.fort = 1;
      }
    }
  }
  // karavanen: kooplui met lastdieren heen en weer over de route
  if (w.landing >= 0 && w.pass >= 0 && w.villages.length) {
    const t = dijkstra(w.villages[0].well, 1e6);
    const leg1 = routeFrom(t, w.landing).reverse(), leg2 = routeFrom(t, w.pass);
    const full = leg1.concat(leg2.slice(1));
    for (let k = 0; k < 4; k++) { const p = person({ v: 0, house: -1, first: name(0), fam: R.pick(['uit Tyrus', 'uit Aleppo', 'uit Famagusta', 'uit Damiate', 'uit Antiochië']), f: 0, age: R.int(25, 55), job: 'koopman', home: w.landing, work: w.pass }); p.route = full; p.loop = 1; p.caravan = 1 + R.int(2, 4); p.phase = k / 4; }
  }
}

function plant(w, R, noise) {
  const { N, nb, cx, cz } = w, trees = w.trees;
  const add = (type, x, z, s, gen = 0, o = {}) => trees.push({ type, x, z, s, gen, rot: R() * 6.28, var: R(), lean: (R() - .5) * .15, browse: 0, ...o });
  const J = () => (R() - .5) * 2.2, BOS = w.karakter ? w.karakter.bos : 1;   // bosrijk of kaal eiland
  // afstand tot de zee over land (zoutnevel en wind tot ~3 cellen), en per cel het soort struikgewas:
  // 1 phrygana: laag, doornig en kussenvormig, op schrale, droge, zoute of zwaar begraasde grond;
  // 2 garrigue: open en halfhoog op kalk en zon: tijm, brem, reuzenvenkel, steenlinde als struik;
  // 3 matorral: dicht en hoog waar meer vocht is: mastiek, mirte, wegedoorn, steenlinde, wilde olijf, johannesbrood.
  const kustD = new Uint8Array(N).fill(99); { const q = []; for (let i = 0; i < N; i++) if (w.kind[i] === K.ZEE) { kustD[i] = 0; q.push(i); } for (let k = 0; k < q.length; k++) { const i = q[k]; if (kustD[i] >= 6) continue; for (const j of nb[i]) if (kustD[j] > kustD[i] + 1) { kustD[j] = kustD[i] + 1; q.push(j); } } }
  w.kustD = kustD; w.veg = new Uint8Array(N);
  // karst aan de kust: waar kalksteen aan zee ligt, vreten zoutnevel en regen de rots uit tot scherpe pieken en geulen (karren),
  // met struikgewas in de spleten. 2 = kale karrenvelden op de rots, 1 = losse uitgevreten blokken in het struikgewas erachter.
  // Voor de bewoners een groeve zonder dekgrond: breuksteen ligt er voor het rapen en hakken.
  w.karst = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (w.geo0[i] === 0 && kustD[i] >= 1 && kustD[i] <= 2 && (w.kind[i] === K.ROTS || (w.kind[i] === K.NAT && w.hm[i] > 2.5)) && !w.busy[i]) w.karst[i] = w.kind[i] === K.ROTS ? 2 : 1;
  for (let i = 0; i < N; i++) if (!w.karst[i] && w.geo0[i] === 0 && kustD[i] === 3 && w.kind[i] === K.NAT && nb[i].some(j => w.karst[j] === 2)) w.karst[i] = 1;
  const WILD = { 1: [T.kussen, T.kussen, T.kussen, T.tijm, T.asfodel], 2: [T.tijm, T.tijm, T.brem, T.steenlinde, T.kussen, T.ferula, T.mirte, T.asfodel], 3: [T.mastiek, T.mastiek, T.mirte, T.wegedoorn, T.steenlinde, T.olijf, T.jeneverbes, T.struik] };
  for (let i = 0; i < N; i++) {
    if (w.busy[i]) continue;
    const k = w.kind[i], z = w.zone[i] - Math.max(0, w.aspectN[i]) * .05, m = w.moist[i], x0 = cx(i), z0 = cz(i);
    const clump = noise.fbm(x0 / 30, z0 / 30, 3) + .5;
    if (k === K.TERRAS) {
      const r = (w.owner[i] * 7 + i) % 10;
      if (r < 6) add(T.olijf, x0 + J() * .3, z0 + J() * .3, R.range(.75, 1.15) * (1 + (16 - w.gen[i]) * .02), w.gen[i]);
      else if (r < 8) for (let t = -1; t <= 1; t++) add(T.wijnrank, x0 + t * .9, z0 + J() * .2, R.range(.8, 1), w.gen[i]);
      continue;
    }
    if (k === K.BOOMGAARD) {
      const f = w.fields[w.field[i]], t = f.fruit === 'amandel' ? T.amandel : f.fruit === 'vijg' ? T.vijg : T.granaat;
      // in rijen langs het perceel, op één raster voor de hele boomgaard (plantverband), weg van de randmuur
      const ca = Math.cos(f.ang), sa = Math.sin(f.ang), o = f.cells[0], ox = cx(o), oz = cz(o), SU = t === T.vijg ? 3.3 : 2.9, SV = t === T.vijg ? 3.3 : 2.6;
      const lu = (x0 - ox) * ca + (z0 - oz) * sa, lv = -(x0 - ox) * sa + (z0 - oz) * ca;
      for (let b = Math.floor((lv - 2.2) / SV); b <= Math.ceil((lv + 2.2) / SV); b++) for (let a = Math.floor((lu - 2.2) / SU); a <= Math.ceil((lu + 2.2) / SU); a++) {
        const u = (a + (b & 1 ? .5 : 0)) * SU, vv = b * SV, x = ox + u * ca - vv * sa, z = oz + u * sa + vv * ca;
        const d0 = (x - x0) ** 2 + (z - z0) ** 2; if (d0 > CELL * CELL) continue;
        let mine = true, edge = 9; for (const j of nb[i]) { const dj = (x - cx(j)) ** 2 + (z - cz(j)) ** 2; if (dj < d0) { mine = false; break; } if (w.field[j] !== w.field[i]) edge = Math.min(edge, Math.sqrt(dj) - Math.sqrt(d0)); }
        if (!mine || edge < .55) continue;
        add(t, x + (((a * 7 + b * 13) % 5) - 2) * .06, z + (((a * 11 + b * 3) % 5) - 2) * .06, (t === T.vijg ? .72 : .86) * (.92 + ((a * 5 + b * 9) % 7) * .02), w.gen[i]);
      }
      continue;
    }
    if (k === K.TUIN) { if (R() < .25) add(R() < .5 ? T.vijg : T.granaat, x0 + J() * .5, z0 + J() * .5, R.range(.6, .8), w.gen[i]); continue; }
    if (k === K.WEIDE && w.field[i] >= 0) { const f = w.fields[w.field[i]]; if (f.shade === i) add(T.eik, x0, z0, R.range(1.1, 1.4), 0, { old: 1 }); continue; }
    if (k === K.AKKER) { if (R() < .05) add(R() < .6 ? T.olijf : T.amandel, x0 + J(), z0 + J(), R.range(.9, 1.2), w.gen[i]); continue; }
    if (k === K.GROEVE || k === K.WERF) continue;
    if (k === K.RIVIER) continue;
    if (k === K.BEDDING) { if (R() < .045) add(R() < .7 ? T.oleander : T.tamarisk, x0 + J(), z0 + J(), R.range(.7, 1.2)); else if (w.waterDist[i] <= 1 && R() < .12) add(T.riet, x0 + J(), z0 + J(), R.range(.8, 1.2)); continue; }
    if (k === K.WEIDE && w.waterDist[i] <= 1 && nb[i].some(j => w.kind[j] === K.RIVIER) && R() < (w.graze[i] ? .15 : .45)) { for (let q = 0; q < 2; q++) add(T.riet, x0 + J(), z0 + J(), R.range(.8, 1.2)); }   // riet in de natte oeverstrook
    if (k === K.WEIDE) { if (w.waterDist[i] <= 1 && R() < (w.graze[i] ? .08 : .25)) add(R.pick([T.plataan, T.populier, T.oleander, T.populier]), x0 + J(), z0 + J(), R.range(.8, 1.3), 0, { browse: w.graze[i] }); continue; }
    if (k === K.STRAND) { if (R() < .12) add(T.parasolden, x0 + J(), z0 + J(), R.range(.9, 1.4)); else if (R() < .06) add(T.tamarisk, x0 + J(), z0 + J(), R.range(.8, 1.1)); continue; }
    if (k === K.ZOUT) continue;
    if (k !== K.NAT && k !== K.ROTS && k !== K.PAD) continue;
    if (k === K.PAD && R() < .85) continue;
    if (w.maquis && w.maquis[i] > 0 && (k === K.NAT || k === K.ROTS)) {   // maquis: dicht, laag, ondoordringbaar; in de open plekken enkel kruiden
      const d = w.maquis[i], n = d < .3 ? (R() < .5 ? 1 : 0) : 3 + Math.round(d * 3);
      for (let q = 0; q < n; q++) { const t = d < .3 ? (R() < .5 ? T.tijm : T.kussen) : R.pick([T.mastiek, T.mastiek, T.mirte, T.wegedoorn, T.steenlinde, T.kussen, T.jeneverbes, T.struik, T.brem]);
        add(t, x0 + J() * 1.15, z0 + J() * 1.15, (t === T.kussen ? R.range(1.3, 1.9) : R.range(1, 1.5)) * (.8 + d * .3), 0, { wind: kustD[i] <= 2 ? 1 : 0 }); }
      w.veg[i] = 3;
      if (d >= .45 && R() < .05) add(R() < .5 ? T.steeneik : T.aleppoden, x0 + J(), z0 + J(), R.range(.8, 1.1));
      continue; }
    const rock = (k === K.ROTS ? .35 : 1) * BOS, graze = w.graze[i] ? .35 : 1;
    const south = w.aspectN[i] < -.1, dryS = m < .45;
    // kruiden en struiken die de standplaats verraden
    if (w.graze[i] && z < .45 && R() < .35) add(T.asfodel, x0 + J(), z0 + J(), R.range(.8, 1.2));                 // asfodel: geiten laten hem staan, dus waar te veel begraasd wordt
    if (k === K.ROTS && w.cliff[i] && z < .5 && R() < .06) add(T.kapper, x0 + J() * .5, z0 + J() * .5, R.range(.7, 1.1));   // kapper in de rotsspleet
    if (z < .14 && (w.shore ? true : false) && R() < .1 * rock) add(R() < .6 ? T.mastiek : T.aleppoden, x0 + J(), z0 + J(), R.range(.8, 1.2));   // kustmaquis
    let p = 0, type = T.struik;
    const north = w.aspectN[i] > .15;
    { const zout = kustD[i] <= 2, vt = z > .78 || zout || (w.graze[i] && m < .5) || (k === K.ROTS && m < .5) || (dryS && south && z > .25) ? 1 : m > .55 || (north && m > .42) ? 3 : 2;
      w.veg[i] = vt;
      const dicht = [0, .09, .13, .2][vt] * (.55 + clump * .6) * graze * Math.min(1.2, .5 + BOS * .5) * (k === K.ROTS ? .6 : 1);
      for (let q = 0; q < 3; q++) if (R() < dicht) { let t = R.pick(WILD[vt]); if (vt === 3 && z < .22 && R() < .15) t = T.johannesbrood;
        const sz = vt === 1 ? R.range(.7, 1.3) : vt === 2 ? R.range(.7, 1.15) : R.range(.85, 1.3);
        add(t, x0 + J(), z0 + J(), t === T.olijf || t === T.johannesbrood ? sz * .65 : sz, 0, { wind: zout ? 1 : 0, wild: t === T.olijf ? 1 : 0, browse: w.graze[i] }); } }
    if (z < .1) { if (R() < .4) { type = R() < .3 ? T.johannesbrood : R() < .6 ? T.olijf : T.parasolden; p = .05; } else { type = T.kussen; p = .35; } }
    else if (z < .3) { type = R.pick([T.kussen, T.kussen, T.struik, T.jeneverbes, T.johannesbrood, T.eik]); p = .14 + clump * .16; }
    else if (z < .55) { type = R() < .55 ? (z < .38 && !north && R() < .45 ? T.aleppoden : T.den) : R() < .5 ? (north || m > .35 ? T.steeneik : T.eik) : R() < .5 ? (z < .4 ? T.mastiek : T.struik) : T.kussen; p = .09 + clump * .2; }
    else if (z < .78) { type = north && R() < .45 ? T.ceder : R() < .5 ? T.cipres : R() < .5 ? T.esdoorn : T.den; p = .07 + clump * .15; if (north && m > .3 && R() < .12) type = T.taxus; }
    else { type = T.kussen; p = .2; }
    if (m > .55 && z > .35 && north && R() < .08) type = T.taxus;
    if (R() < p * rock * graze) add(type, x0 + J(), z0 + J(), R.range(.7, 1.3) * (type === T.ceder && R() < .2 ? 1.6 : 1), 0, { browse: w.graze[i] });
  }
  // bij huizen: vijg bij het huis, cipressen als windscherm aan de westkant van het dorp (O6)
  for (const h of w.houses) {
    if (h.ruin) continue;
    if (Math.random && R() < .5) { const c = h.court >= 0 ? h.court : h.door; if (c >= 0) add(T.vijg, cx(c) + (R() - .5), cz(c) + (R() - .5), R.range(.8, 1.1), h.born + 1); }
  }
  for (const v of w.villages) {
    let wx = 1e9, wc = -1; for (const id of v.houses) for (const r of w.houses[id].rooms) if (cx(r.cell) < wx) { wx = cx(r.cell); wc = r.cell; }
    if (wc < 0) continue;
    const n = R.int(3, 6); for (let k = 0; k < n; k++) add(T.cipres, wx - 4.5 + (R() - .5) * 1.5, cz(wc) + (k - n / 2) * 2.2, R.range(.9, 1.3), v.founded + 2);
    const pl = w.plazas.find(p => p.village === v.id);
    if (pl) { const c = pl.tree >= 0 ? pl.tree : pl.well; add(R() < .6 ? T.plataan : T.eik, cx(c) + (R() - .5), cz(c) + (R() - .5), 1.05, 0, { old: 1 }); }
  }
  // het fort: een paar oude cipressen bij de kapel
  if (w.fort) for (let k = 0; k < 3; k++) { const c = w.fort.inner[R.int(0, w.fort.inner.length - 1)]; }
  // rotsplanten (chasmofyten): wat op kale rots groeit, hangt af van de ligging. In de schaduw (noordkant) blijft het vochtig: groene
  // struiken, mirte, steenlinde, een taxus hoog in de bergen. Op de zonkant enkel wat hitte verdraagt: kapper, tijm, doornkussens,
  // reuzenvenkel; jeneverbes op de kale kammen. Kalk heeft spleten en zakken met aarde (meer planten), basalt en tufsteen weinig,
  // op zandsteen klampen dennen zich vast op de richels. In een klifwand: kapper, en een vijg waar water doorsijpelt.
  const REG = w.karakter ? w.karakter.regen : 1;
  for (let i = 0; i < N; i++) { if (w.kind[i] !== K.ROTS || w.busy[i] || (w.maquis && w.maquis[i] > 0)) continue;
    const x0 = cx(i), z0 = cz(i), z = w.zone[i], m = Math.min(1, (w.moist[i] || 0) * REG), g = w.geo0 ? w.geo0[i] : w.geo[i], north = w.aspectN[i] > .15, south = w.aspectN[i] < -.1;
    const ond = g === 0 ? 1.4 : g === 1 ? .45 : g === 3 ? 1 : .8, n = R() < (north ? .3 : .2) * ond * (.6 + m) ? 1 + (R() < .3 ? 1 : 0) : 0;
    for (let q = 0; q < n; q++) { let t;
      if (w.cliff[i]) t = w.waterDist[i] <= 3 && R() < .35 ? T.vijg : T.kapper;
      else if (north && m > .25) t = z > .6 && R() < .1 ? T.taxus : R.pick([T.struik, T.mirte, T.steenlinde, T.struik, T.mastiek]);
      else if (z > .55 && R() < .4) t = T.jeneverbes;
      else if (g === 3 && R() < .12) t = T.aleppoden;
      else t = R.pick(south ? [T.kapper, T.tijm, T.kussen, T.ferula, T.tijm] : [T.kussen, T.tijm, T.struik, T.brem]);
      add(t, x0 + J() * .9, z0 + J() * .9, (t === T.vijg || t === T.aleppoden || t === T.taxus ? R.range(.5, .8) : R.range(.6, 1.05)), 0, { wind: kustD[i] <= 2 ? 1 : 0, rots: 1 }); } }
  // verdroogd en dood: waar het het droogst is (weinig bodemvocht, zonkant, kammen, zoute kust) staan verdorde bomen en kale skeletten.
  // Ze verraden waar weinig water is en zijn brandhout dat het bos niet schaadt. t.dood: 1 verdord (bruin, ijl blad), 2 skelet (kaal, zilvergrijs).
  const KLEIN0 = new Set([T.kussen, T.tijm, T.asfodel, T.kapper, T.wijnrank, T.riet, T.ferula]);
  for (const t of trees) { const r = Math.round(t.z / (CELL * Math.sqrt(3) / 2)), c = Math.round(t.x / CELL - .5 * (r & 1)), i = r * w.W + c; if (i < 0 || i >= N || t.gen > 0) continue;
    const k = w.kind[i]; if (k !== K.NAT && k !== K.ROTS) continue;
    const m = Math.min(1, (w.moist[i] || 0) * REG), droog = Math.max(0, Math.min(1, (.32 - m) / .32)), zon = w.aspectN[i] < -.1 ? 1 : 0;
    let p = droog * .16 + zon * droog * .08 + (w.zone[i] > .5 ? .02 : 0) + (kustD[i] <= 1 ? .025 : 0); if (t.old || t.s > 1.25) p *= 1.6; if (KLEIN0.has(t.type)) p *= .5; if (t.type === T.cipres || t.type === T.olijf) p *= .5;
    if (R() < p) { t.dood = KLEIN0.has(t.type) ? 1 : R() < .45 ? 2 : 1; t.doodJaar = -R.int(0, 8); } }
}

const SYL1 = ['Kal', 'Mar', 'Sef', 'Ar', 'Bet', 'Dei', 'Ka', 'Ras', 'Tel', 'Ain', 'Ber', 'Mi', 'Sa', 'Ka', 'Ze'];
const SYL2 = ['ira', 'ousa', 'aki', 'anos', 'ella', 'ion', 'eta', 'imo', 'ara', 'issa', 'ena', 'ades'];
function dorpNaam(R) { return R.pick(SYL1) + R.pick(SYL2); }
const FAM = ['Haddad', 'Nassar', 'Kostas', 'Saliba', 'Daher', 'Mansour', 'Hanna', 'Ghazal', 'Bishara', 'Atallah', 'Khoury', 'Farah', 'Sarris', 'Mavros', 'Andreou', 'Halabi'];
function familieNaam(R) { return R.pick(FAM); }

/* ---------- beschrijving voor het infovenster ---------- */
const FASE = { kern: 'kern gebouwd', aanbouw: 'kamer aangebouwd', verdieping: 'verdieping erop', dakkamer: 'kamer op het dak', hof: 'hof ommuurd', toren: 'toren opgetrokken', herstel: 'muur hersteld', verlaten: 'verlaten' };
const WORK = {
  steunbeer: ['Steunbeer', 'Een schuine stenen beer tegen een gescheurde muur.'],
  stortbak: ['Stortbak', 'Een gepleisterde bak die het regenwater van de daken opvangt. Het deksel houdt de zon en de geiten buiten.'],
  leiding: ['Waterleiding', 'Een stenen goot die het water van de bron met een licht verval naar het dorp brengt; over laagtes op pijlertjes.'],
  keermuur: ['Keermuur', 'Grote stenen langs de bedding, tegen het water dat er een paar keer per eeuw doorheen raast.'],
  wachttoren: ['Uitkijktoren', 'Van hier zie je de baai en de route. Bij gevaar brandt er bovenop een vuur, en haalt iedereen de kuddes binnen.'],
  poort: ['Dorpspoort', 'Waar de weg het dorp binnenkomt. \'s Nachts gaat ze dicht.'],
  graanschuur: ['Graanschuur', 'Het gezamenlijke graan, droog, hoog en met kleine openingen tegen muizen en vocht.'],
  smidse: ['Smidse', 'Hier worden beitels en ploegijzers gesmeed en weer scherp gemaakt. Zonder smid geen steenkappers.'],
  kraam: ['Marktkraam', 'Olie, wol, potten en zout. Wat van de kust komt, ruilt men hier voor wat van de berg komt.'],
  karavanserai: ['Karavanserai', 'Een binnenplaats met gewelfde ruimtes rondom: lastdieren binnen, kooplui erboven, één poort die \'s nachts dichtgaat. Het woord en het gebouw komen uit Perzië en de Arabische wereld, langs dezelfde wegen als zijde en specerijen.'],
  kalkoven: ['Kalkoven', 'Kalksteen uit de groeve wordt hier dagenlang gestookt tot ongebluste kalk: voor mortel, pleister en het witten van de huizen.'],
  puin: ['Puinhelling', 'Wat te klein of gebarsten was, ging de helling af.'],
  boot: ['Vissersboot', 'Op het strand getrokken, de kiel op rollen. Bij zonsopgang gaat ze het water in.'],
  netten: ['Netten', 'Op palen te drogen en te boeten; de vrouwen en ouderen herstellen de mazen.'],
  visrek: ['Visrek', 'Gezouten vis droogt in de wind. Met het zout uit de pannen houdt vis maanden.'],
  zouthoop: ['Zouthoop', 'Het geharkte zout droogt hier verder, onder een laag riet tegen de regen.'],
  steenhoop: ['Stenen uit de akker', 'Elk jaar brengt de ploeg nieuwe stenen boven; ze worden op een hoop of in de veldmuur gelegd.'],
  kapel: ['Kapelletje', 'Waar de route een pad kruist: een plek om even te rusten en een kaars aan te steken.'],
  molen: ['Watermolen', 'Een stenen molenhuis op de oever; het schepradwiel draait met de stroom en drijft de maalsteen binnen. Hoe sneller het water, hoe sneller het rad.'],
  noria: ['Noria', 'Een schepradwiel zo hoog als drie huizen: aan de rand hangen kruiken die water scheppen en bovenaan in een goot op bogen gieten. Zo komt rivierwater op akkers die hoger liggen. De techniek kwam met Arabische ingenieurs naar de Middellandse Zee; het woord komt van het Arabische nā‘ūra, “de kreunende”.'],
  sluis: ['Sluisje', 'Een houten schuif in het kanaal. Open: het water loopt het veld in. Dicht: het loopt door naar de volgende familie.'],
  stadsmuur: ['Dorpsmuur', 'Eerst een verstevigde muur van breuksteen, met steunberen en een eenvoudige poort; waar een huis op de rand staat, is zijn achtergevel de muur. Toen de stad groeide, werd de muur opgehoogd en gewit en kwam er een poortgebouw en één uitkijktoren. ’s Avonds gaat de poort dicht.'],
  overwelving: ['Gedichte kloof', 'Hier liep een droge bedding door de stad. Ze is opgevuld en overwelfd: de straat ligt erbovenop, het onweerswater loopt eronder.'],
  fontein: ['Fontein', 'Gevoed door een leiding; ernaast een drinkbak voor de lastdieren. Hier hoor je het nieuws van de stad.'],
  bekken: ['Waterbekken', 'Een ommuurd bekken onder de bron: hier drinken de dieren, wast men, en ’s nachts vult het zich voor de tuinen van morgen.'],
  havenhoofd: ['Havenhoofd', 'Een dam van grote blokken in zee. Hij breekt de golven, zodat het water erachter rustig blijft voor de boten. Op de kop brandt ’s nachts het vuurbaken.'],
  mijlpaal: ['Mijlpaal van de oude weg', 'Een stenen zuil met een ingehakt opschrift: de naam van een keizer en een afstand in mijlen. De Romeinen legden hier een weg aan, eeuwen voor het eerste dorp. Hoe weten we dat? Het opschrift is een bron uit die tijd zelf, en onder het pad liggen nog de rechte randstenen en het grind van de wegfundering.'],
  aanlegplaats: ['Aanlegplaats', 'Een houten steiger in de baai. Hier komen de vissers binnen en de schepen met zout, ijzer en stoffen.'],
};
export function describeWork(w, o) {
  const y = g => 'rond ' + w.yearOf(g);
  if (o.type === 'brug') {
    const b = o.b;
    if (b.type === 'boog') return { title: b.route ? 'Brug van de handelsroute' : 'Stenen boogbrug', sub: '', lines: [`Eerst een voorde met stapstenen, ${y(b.ford)}.`, `Stenen boog ${y(b.gen)}: de weg werd zo druk dat men niet meer wilde wachten tot het water zakte.`] };
    if (b.type === 'boog3') return { title: 'Brug van de handelsroute', sub: 'drie bogen', lines: [`Eerst een voorde, ${y(b.ford)}.`, `Brug met drie bogen ${y(b.gen)}: de rivier is hier breed, de karavanen zwaar. De pijlers hebben een scherpe kop tegen de stroom.`] };
    if (b.type === 'plank') return { title: 'Plankbrug', sub: '', lines: [`Houten brug op schragen, ${y(b.gen)}. Het water is hier te snel om door te waden, en een stenen boog te duur voor zo weinig volk.`] };
    if (b.type === 'voorde') return { title: 'Voorde', sub: '', lines: [`Hier is de rivier breed en traag: men waadt door een bedding van platte stenen, ${y(b.gen)}. Twee palen wijzen de ondiepte aan.`] };
    if (b.type === 'stenen') return { title: 'Stapstenen', sub: '', lines: [`Stapstenen door het riviertje, ${y(b.gen)}. Te weinig volk voor een brug.`] };
    return { title: 'Doorwaadplaats', sub: '', lines: [`Een geplaveide drempel door de droge bedding, ${y(b.gen)}. Als het water komt, loopt het eroverheen en blijft de weg liggen.`] };
  }
  if (o.type === 'groeve' || o.type === 'werf') {
    const q = o.q, who = q.who === 'fort' ? 'het fort' : 'het dorp ' + w.villages[q.who].name, steen = q.stone === 1 ? 'basalt' : q.stone === 2 ? 'zachte mergel' : q.stone === 3 ? 'zandsteen' : 'kalksteen';
    return o.type === 'groeve'
      ? { title: 'Steengroeve', sub: `${steen} voor ${who}`, lines: [`Geopend ${y(q.gen)}${q.until < 99 ? `, stilgevallen ${y(q.until)}` : ''}.`, 'Gekozen omdat de laag goed splijt en dicht bij de bouwplaats ligt; de blokken gaan bergaf over de sleepweg.'] }
      : { title: 'Werf van de steenkappers', sub: who, lines: ['Hier worden de ruwe blokken op maat gehakt. De afslag ligt als wit grind op de grond.'] };
  }
  const t = WORK[o.type] || [o.type, ''], lines = [`Gebouwd ${y(o.gen)}.`, t[1]];
  if (o.why !== undefined && w.chronicle) { const c = w.chronicle.find(c => c.id === o.why); if (c) lines.push(`Waarom: ${c.title.toLowerCase()}. ${c.text} ${c.fix}`); }
  return { title: t[0], sub: '', lines };
}
export function describePerson(w, p) {
  const j = JOBS[p.job] ? JOBS[p.job][p.f] : p.job, v = w.villages[p.v];
  const NU = { thuis: 'thuis', werk: 'aan het werk', hoeden: 'bij de kudde', loop: p.caravan ? 'onderweg met de karavaan' : 'onderweg', heen: 'op weg naar het werk', terug: 'op weg naar huis', plein: 'op het plein', spelen: 'aan het spelen op het plein', rust: 'in de karavanserai' };
  const lines = [];
  if (p.house >= 0) { const h = w.houses[p.house]; lines.push(`Woont in het huis van de familie ${h.family}, gebouwd rond ${w.yearOf(h.born)}.`); }
  const WHY = { steenkapper: 'Hakt kalksteen in de groeve.', ezeldrijver: 'Brengt met de ezel blokken van de groeve naar het fort.', herder: p.dog ? 'Hoedt de kudde in de weide langs de bedding, met de hond.' : 'Loopt mee met de kudde.', visser: 'Vist vanaf de aanlegplaats.', koopman: p.caravan ? `Reist met ${p.caravan} lastdieren tussen de kust en de pas.` : 'Handelt aan de aanlegplaats.', boer: 'Werkt op de terrassen en akkers van de familie.', waterdrager: 'Brengt water van de put naar de huizen hoger in het dorp.', smid: 'Houdt de beitels van de steenkappers scherp.', wachter: 'Loopt de ronde op de muren van het fort.', priester: 'Zorgt voor het kapelletje aan de route.', oudste: p.title ? 'Wie de oudste is, beslist mee als er gebouwd moet worden.' : 'Zit graag op het plein.', kind: 'Speelt op het plein en helpt bij de oogst.', wasvrouw: 'Wast de kleren op de platte stenen bij het water.', netboeter: 'Herstelt de netten van de vissers, zittend in de schaduw van de palen.', visverkoper: 'Zout en droogt de vis op de rekken en verkoopt hem aan wie langs de landing komt.', zoutwerker: 'Laat zeewater in de pannen lopen en harkt het zout bijeen.', houthakker: 'Kapt hout boven het dorp, voor de ovens en de kalkoven.', waterhalen: 'Haalt water aan de put en blijft even praten.', reiziger: 'Op doorreis langs de route, van de kust naar de pas.', molenaar: 'Maalt het graan van het dorp; neemt een deel van het meel als loon.', waterwachter: 'Loopt langs het kanaal en zet de sluisjes om: elke familie heeft haar uren water.' };
  Object.assign(WHY, {
    wachter: p.wall === 'in' ? 'Loopt de ronde over de weergang van de binnenring; van daar zie je tot aan de zee.' : p.wall === 'out' ? 'Loopt de ronde over de buitenmuur, van toren naar toren.' : WHY.wachter,
    poortwachter: 'Staat aan de poort en vraagt wie er binnen wil, en waarom.',
    heer: 'Spreekt recht in de grote zaal, ontvangt boodschappers en beslist waar er gebouwd wordt.',
    vrouwe: 'Houdt de huishouding van het fort in handen en zorgt voor de kapel.',
    rentmeester: 'Telt aan de poort wat de dragers uit de dorpen brengen: graan, olie, hout. Een deel is pacht.',
    kapelaan: 'Leest de mis in de kapel en leert de kinderen van het fort lezen.',
    kok: 'Kookt in de keuken naast de zaal; de rook komt uit haar schouw.',
    stalknecht: 'Verzorgt de paarden en de ezels in de stallen tegen de buitenmuur.',
    dienstmeid: 'Draagt water, wast, kookt mee, houdt de vuren brandend.',
    drager: `Brengt ${p.load || 'goederen'} met de ezel van het dorp naar het fort.`,
    ruiter: 'Draagt boodschappen van de heer naar de havens en de dorpen.',
    bakker: p.fort ? 'Bakt in de oven van het fort brood voor iedereen binnen de muren.' : WHY.bakker,
    smid: p.fort ? 'Smeedt hoefijzers, scharnieren en pijlpunten voor het fort.' : WHY.smid,
    koopman: p.fam === 'van de markt' ? 'Verkoopt op de markt voor de poort van het fort.' : WHY.koopman,
    kind: p.noble ? 'Een kind van de heer; speelt op de binnenplaats en leert paardrijden.' : WHY.kind,
  });
  if (WHY[p.job]) lines.push(WHY[p.job]);
  if (p._doing) lines.push(`Nu: ${NU[p._doing] || p._doing}.`);
  return { title: `${p.first} ${p.fam.startsWith('uit') || p.fam.startsWith('van') ? p.fam : p.fam}`, sub: `${p.title || j}, ${p.age} jaar${v ? ' · ' + v.name : ''}`, lines };
}
export function describe(w, i, house = false) {
  if (w.ruines) { const r = w.ruines.find(q => q.cellen.includes(i)); if (r) {
    if (r.soort === 'kasteel') return { title: 'Ruïne van de burcht', sub: 'eeuwen verlaten', lines: ['Van de muren staan nog stompen en hoge flanken; de donjon is half ingestort.', w.fort.puin > .05 ? 'Voor de poort ligt een berg puin: wie naar binnen wil, moet eerst ruimen, en daar zijn sterke handen voor nodig.' : 'De poort is vrijgemaakt.', 'De stenen zijn al gekapt en op maat: wie hier bouwt, hoeft ze niet meer uit de rots te hakken.'] };
    return { title: r.soort === 'half' ? 'Ruïne van een huis' : 'Oude muren', sub: `nog ongeveer ${Math.round(r.steen * (1 - (r.af || 0)))} bruikbare stenen`, lines: [r.soort === 'half' ? 'Een huis zonder dak: de achtermuur staat nog, de rest is ingestort. Er groeit een vijg in de muur.' : 'Een hoek van een oud huis of een erfmuur, half onder het gras.', 'Wie hier woonde, koos de plek met zorg: water in de buurt, zon, vlakke grond. Dat geldt nog altijd.'] }; } }
  if (w.schat && w.schat[i] && (w.kind[i] === K.ROTS || w.kind[i] === K.NAT)) { const so = w.schatSoort[w.schat[i]], T = { marmer: 'Witte marmer: kalksteen die diep in de aarde onder druk en hitte is omgekristalliseerd. Kostbaar bouwsteen.', ijzer: 'IJzererts: de rode en bruine vlekken zijn roest in de zandsteen. Een smid kan er ijzer uit smelten.', oker: 'Oker: gele en rode aarde vol ijzer. Gemalen geeft ze verf voor muren en potten.', zwavel: 'Zwavel: gele korsten waar warme dampen uit de vulkanische grond komen.', koper: 'Kopererts: de groene vlekken verraden het. Koper en tin samen geven brons.', obsidiaan: 'Obsidiaan: zwart vulkanisch glas, scherper dan een mes.', puimsteen: 'Puimsteen: lavaschuim vol luchtbelletjes, zo licht dat het drijft.', klei: 'Klei: fijne, plakkerige grond. Er worden potten, dakpannen en bakstenen van gebakken.', 'lood en zilver': 'Lood- en zilvererts: grijs, zwaar gesteente in de kalk.', kalk: 'Zuivere kalksteen: gebrand in een kalkoven geeft hij kalk voor mortel en witsel.' };
    if (T[so]) return { title: so[0].toUpperCase() + so.slice(1), sub: 'bodemschat', lines: [T[so]] }; }
  if (!house && w.workAt && w.workAt.has(i)) return describeWork(w, w.workAt.get(i));
  const k = w.kind[i], y = g => 'rond ' + w.yearOf(g);
  const o = w.owner[i];
  if (o >= 0) {
    const h = w.houses[o], v = w.villages[h.village];
    const lines = h.phases.map(([f, g]) => `${y(g)}: ${FASE[f]}`);
    const mat = h.white ? 'gekalkte muren' : h.geo === 1 ? 'basalt' : h.geo === 2 ? 'leem met pleister' : h.geo === 3 ? 'zandsteen' : 'kalksteen';
    const dak = h.roof === 1 ? 'gewelfd dak' : 'plat leemdak';
    if (k === K.TERRAS) return { title: `Terras van de familie ${h.family}`, sub: `${v.name}`, lines: [`Aangelegd ${y(w.gen[i])}.`, 'Droge steen, licht hellend naar de berg. Olijven, wijnranken of graan.', 'Waarom terrassen? Op een steile helling spoelt de regen de grond weg. Een vlak terras houdt het regenwater en de aarde vast, zodat er iets kan groeien.'] };
    return { title: h.ruin ? `Ruïne, ooit van de familie ${h.family}` : `Huis van de familie ${h.family}`, sub: `${v.name} · ${mat}, ${dak}`, lines };
  }
  // leren kijken: wat je ziet, en waarom (één zin)
  const LAAG = { 0: 'kalksteen', 1: 'basalt', 2: 'mergel', 3: 'zandsteen' }, laag = LAAG[w.geo[i]];
  const GEO = { 0: 'Kalksteen: regenwater lost de kalk langzaam op en zakt erdoorheen, daarom is het hier droog.', 1: 'Basalt: gestolde lava van een oude vulkaan. Verweerd geeft het een donkere, vruchtbare grond.', 2: 'Mergel: kalk met klei. Water zakt er niet door, dus waar kalksteen op mergel ligt, komt het water als bron weer boven.', 3: 'Zandsteen: samengeperst zand van een oude zee. Het splijt goed tot bouwsteen.' };
  if (w.springs && w.springs.includes(i)) { const dry = (w.drySprings || []).includes(i); return { title: dry ? 'Opgedroogde bron' : 'Bron', sub: 'aan de voet van de rotswand', lines: [dry ? 'Hier liep ooit water. Na jaren droogte zakte het grondwater onder de bron.' : 'Regen zakt boven op de berg door de kalksteen, stroomt onder de grond verder en komt hier naar boven, waar een laag mergel het tegenhoudt.', GEO[w.geo[i]]] }; }
  if (k === K.RIVIER) {
    const m = (w.mouths || []).find(m => m.cell === i || w.chan[i] === m.cell || w.hexDist(i, m.cell) <= 2);
    const [t, l] = w.lake && w.lake[i] ? ['Bergmeer', 'Een drempel van harde rots houdt de rivier hier op. Het meer is de waterkast van het eiland: ook in een droge zomer loopt de beek eronder nog.'] : w.fall && w.fall[i] ? ['Waterval', `Het water valt ${Math.round(w.fall[i] * LEVEL)} m over een harde laag ${laag}. Onderaan slijt het een kom uit; zo schuift de val heel langzaam stroomopwaarts.`]
      : m && m.lagoon === i ? ['Strandmeer', 'Achter de zandwal blijft rivierwater staan. Zoet en zout mengen hier: riet, reigers en steltlopers.']
      : m ? ['Monding (estuarium)', 'De rivier verbreedt als een trechter en vertraagt. Wat ze meevoerde, zand en slib, zakt hier neer en kleurt de zee voor de kust.']
      : w.rapid && w.rapid[i] ? ['Stroomversnelling', 'Het verval is hier groot: het water stroomt snel over de keien en neemt zand en kleine stenen mee (erosie).']
      : w.zone[i] > .45 ? ['Bovenloop', 'Hoog in de bergen: smal, steil en snel. Het water slijt zich in de rots, de bedding ligt vol blokken.']
      : w.zone[i] > .2 ? ['Middenloop', 'Het dal wordt breder en de stroom trager. In de buitenbochten slijt de oever weg, in de binnenbochten blijft grind liggen.']
      : ['Benedenloop', 'Breed en traag, bijna vlak. De rivier zet hier zand en slib af: de vruchtbaarste grond van het eiland.'];
    return { title: t, sub: w.vel ? `stroom ${w.vel[i] > .5 ? 'snel' : w.vel[i] > .25 ? 'matig' : 'traag'}` : '', lines: [l] };
  }
  const T2 = {
    [K.NAT]: ['Helling', w.zone[i] > .6 ? 'Hoog op de berg: cipres, ceder en esdoorn.' : w.zone[i] > .3 ? 'Dennen en kermeseik, met maquis ertussen.' : 'Lage geurige struikjes: tijm, cistus, stekelpimpernel.'],
    [K.ROTS]: ['Rots', w.cliff[i] ? 'Een rotswand. Wie hier bouwt, heeft een achtermuur voor niets.' : 'Kale kalksteen, waar alleen struikjes in de spleten groeien.'],
    [K.RIVIER]: ['Riviertje', 'Het hele jaar water. Wilgen, populieren en oleander langs de oever.'],
    [K.BEDDING]: ['Droge bedding', 'Grind en blokken. Heel soms, na een storm, loopt ze vol. Hier bouwt niemand.'],
    [K.WEIDE]: w.field[i] >= 0 ? ['Ommuurde weide', 'Verder van het dorp, op de koele kant van de helling: het muurtje houdt de dieren uit de akkers en de tuinen.'] : ['Weide langs de bedding', 'Te laag om te bouwen: hier grazen de kuddes.'],
    [K.ZEE]: ['De zee', w.shore && w.shore[i] < 3 ? 'Ondiep en helder boven het zand; hier zwemmen de kinderen en zetten de vissers hun fuiken.' : 'Dieper blauw. De vissers varen hier met hun latijnzeil uit; de handelsschepen ankeren voor de landing.'], [K.STRAND]: ['Strand', 'Grind en zand, parasoldennen en tamarisken.'],
    [K.ZOUT]: ['Zoutpannen', 'Zeewater loopt in ondiepe bekkens en verdampt in de zon. In de zomer harken de zoutwerkers de witte korst bijeen; het zout gaat met de karavanen de berg op, in ruil voor wol, olie en hout.'],
    [K.PAD]: ['Pad', `Uitgesleten door generaties voeten, sinds ${w.yearOf(w.gen[i] || 1)}.`],
    [K.PLEIN]: ['Dorpsplein', 'Niet aangelegd: de open plek die bleef tussen huizen en rots, waar de paden samenkomen.'],
    [K.DORS]: ['Dorsvloer', 'Vlak en rond, aan de rand van het dorp, op de wind om te wannen.'],
    [K.FORT]: ['Het fort', `Byzantijnse kern ${y(3)}, ommuurd en versterkt ${y(6)}, buitenring met ronde torens ${y(10)}, grote zaal ${y(12)}.`],
    [K.AKKER]: ['Akker', w.crop[i] === 1 ? 'Ligt dit jaar braak: om het jaar rust de grond, de kuddes mesten hem.' : w.crop[i] === 2 ? 'Linzen en kikkererwten: ze geven de grond terug wat het graan eruit haalt.' : 'Gerst en tarwe. In de herfst geploegd langs de hoogtelijn, in de winter gezaaid, in het vroege voorjaar groen, in juni geoogst.'],
    [K.TUIN]: ['Moestuin', 'Op een geëffend terras vlak bij huis en water: bonen, uien, kool en kruiden. Hier wordt elke avond water gedragen.'],
    [K.BOOMGAARD]: ['Boomgaard', 'Dicht bij het dorp en het water: wat veel zorg en water vraagt, ligt het dichtst bij huis.'],
    [K.GRACHT]: ['Gracht', `Dwars door de rots uitgehakt ${y(6)}, waar de rug het fort met de berg verbindt.`],
  };
  const t = T2[k] || ['', ''], lines = [t[1]];
  if (k === K.ROTS || k === K.NAT || k === K.GROEVE) lines.push(GEO[w.geo[i]]);
  if (k === K.BEDDING) lines.push('In de winter en na een onweer loopt hier water; in de zomer valt ze droog. Zo ziet een seizoensbeek eruit.');
  if (k === K.STRAND) lines.push(isKiezel(w, i) ? 'De golven slijpen de stenen van de kaap rond tot kiezels en werpen ze hier op: een kiezelstrand. Sterns duiken hier naar vis.' : 'Zand dat de rivier aanvoerde en de golven langs de kust verspreidden. Aan de waterlijn liggen platen strandrots: zand dat tot steen verkit is. Hoger ligt een bruine wal van zeegras die de winterstormen aanspoelden; hij houdt het zand vast. Strandlopers rennen mee met elke golf.');
  return { title: t[0], sub: k === K.ROTS || k === K.NAT ? laag : '', lines };
}

/* ---------- uitsnede voor het spel (spoor 2) ---------- */
// Regio voor het spel (spoor 2), exact in parseLevel-formaat: { id, title, seed, map, elev, zone }.
// map: '.' gras, '^' rots, 'm' moeras/drassig, 'r' weg, '~' water, 'T' bos, 'o' rotsblok, 'H' huis. Odd-r; oneven rijen met spatie vooraan.
// elev: terrasniveau relatief (laagste = 0); scale = aantal wereldniveaus per spelniveau (1 als het past). zone: '#' bebouwbaar. Oorsprong op een even rij, zodat de odd-r-pariteit klopt.
// Het bestaande fort wordt weggelaten: daar bouwt het kind zelf.
export function extractRegion(w, center = w.fort ? w.fort.top : 0, opts = {}) {
  const cols = Math.max(9, Math.min(13, opts.cols || 13)), rows = Math.max(8, Math.min(11, opts.rows || 11));
  const cx0 = center % w.W, cy0 = center / w.W | 0;
  let x0 = Math.max(0, Math.min(w.W - cols, cx0 - (cols >> 1)));
  let y0 = Math.max(0, Math.min(w.H - rows, cy0 - (rows >> 1))); y0 -= y0 & 1;
  const inR = i => { const x = i % w.W, y = i / w.W | 0; return x >= x0 && x < x0 + cols && y >= y0 && y < y0 + rows; };
  // het fort laten we weg: daar ligt het natuurlijke terrein
  const L = w.levNat || w.lev, nat = i => (w.kind[i] === K.FORT || w.kind[i] === K.GRACHT) && w.kindNat ? w.kindNat[i] : w.kind[i];
  // bos: cellen met drie of meer grote bomen
  const BIG = new Set([T.olijf, T.vijg, T.cipres, T.den, T.parasolden, T.ceder, T.taxus, T.eik, T.johannesbrood, T.esdoorn, T.plataan, T.populier]);
  const treeN = new Map(), rh = SQ3 / 2 * CELL;
  for (const t of w.trees) {
    if (!BIG.has(t.type) || (t.until !== undefined && t.until <= 16)) continue;
    const y = Math.round(t.z / rh), x = Math.round(t.x / CELL - .5 * (y & 1)), i = y * w.W + x;
    if (x >= 0 && x < w.W && y >= 0 && y < w.H && inR(i)) treeN.set(i, (treeN.get(i) || 0) + 1);
  }
  // niveaus 0-9: is het hoogteverschil groter dan 10 niveaus, dan wordt het in stappen van 'schaal' wereldniveaus samengedrukt
  let lo = 99, hi = -99;
  for (let y = y0; y < y0 + rows; y++) for (let x = x0; x < x0 + cols; x++) { lo = Math.min(lo, L[y * w.W + x]); hi = Math.max(hi, L[y * w.W + x]); }
  const scale = Math.max(1, Math.ceil((hi - lo) / 9)), E = i => Math.round((L[i] - lo) / scale);
  const map = [], elev = [], zone = [];
  for (let y = y0; y < y0 + rows; y++) {
    let m = '', e = '', z = '';
    for (let x = x0; x < x0 + cols; x++) {
      const i = y * w.W + x, k = nat(i);
      const steep = w.nb[i].some(j => Math.abs(E(j) - E(i)) >= 3);
      let c = '.';
      if (k === K.RIVIER || k === K.ZEE) c = '~';
      else if (k === K.HUIS) c = 'H';
      else if (k === K.PAD || k === K.PLEIN) c = 'r';
      else if (k === K.ROTS) c = steep ? 'o' : '^';
      else if (k === K.BEDDING || (w.flood[i] && w.moist[i] > .6)) c = 'm';
      else if ((treeN.get(i) || 0) >= 3) c = 'T';
      m += c;
      e += String.fromCharCode(48 + Math.min(9, E(i)));
      const ok = !w.flood[i] && !'~Hrom'.includes(c) && k !== K.HOF && k !== K.DORS && k !== K.STRAND;
      z += ok ? '#' : '.';
    }
    const pre = y & 1 ? ' ' : '';
    map.push(pre + m); elev.push(e); zone.push(z);
  }
  const v = w.villages && w.villages[0];
  return { id: `wereld-${w.seed}-${x0}-${y0}`, title: v ? `Bij ${v.name}` : 'De vallei', seed: w.seed, map, elev, zone, origin: [x0, y0], scale };
}

class Heap { // min-heap met getypte rijen
  constructor(cap) { this.k = new Float64Array(cap); this.v = new Int32Array(cap); this.n = 0; }
  push(k, v) {
    if (this.n >= this.k.length) { const k2 = new Float64Array(this.k.length * 2), v2 = new Int32Array(this.k.length * 2); k2.set(this.k); v2.set(this.v); this.k = k2; this.v = v2; }
    let i = this.n++; const K = this.k, V = this.v;
    while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; }
    K[i] = k; V[i] = v;
  }
  topK() { return this.k[0]; }
  pop() {
    const K = this.k, V = this.v, top = V[0], n = --this.n; if (!n) return top;
    const k = K[n], v = V[n]; let i = 0;
    for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; }
    K[i] = k; V[i] = v; return top;
  }
}

/* ---------- voor de speldynamiek: de wereld laat een huis groeien met dezelfde vernaculaire regels ----------
   growHouse(w, village, gen, { zone, attach }) → huis of null. zone: Uint8Array(N) waar gebouwd mag worden;
   attach: cellen waartegen het liefst gebouwd wordt (de muur van de speler). Zet kind, lev, owner en gen van de nieuwe cellen. */
export function growHouse(w, village, gen, opt = {}) { return w._growOne ? w._growOne(village, gen, opt) : null; }

/* ---------- de bouw van de speler in de wereld zetten ----------
   applyBuild(w, region, staat): region = wat extractRegion gaf (origin [x0, y0], scale), staat = newState-vorm van core.js
   ({h, gate, dug, bridge, torch} per spelcel). Zet per wereldcel: w.wall (lagen), w.wallGate, w.torch, en de gracht.
   Geeft de gewijzigde wereldcellen terug. worldAdapter(w) is de kleine adapter voor src/reactie.js. */
export function applyBuild(w, region, s) {
  const N = w.N, ox = region.origin.x ?? region.origin[0], oy = region.origin.y ?? region.origin[1], cols = region.cols || region.map[0].length, rows = region.rows || region.map.length;
  for (const k of ['wall', 'wallGate', 'torch', 'bridge']) if (!w[k]) w[k] = new Uint8Array(N);
  if (!w.kindNat) w.kindNat = Uint8Array.from(w.kind);
  if (!w.levNat) w.levNat = Int16Array.from(w.lev);
  const changed = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const li = y * cols + x, i = (oy + y) * w.W + ox + x;
    const before = [w.wall[i], w.wallGate[i], w.torch[i], w.bridge[i], w.kind[i]];
    w.wall[i] = s.h[li] || 0; w.wallGate[i] = s.gate[li] ? 1 : 0; w.torch[i] = s.torch[li] ? 1 : 0; w.bridge[i] = s.bridge[li] ? 1 : 0;
    if (s.dug[li]) { if (w.kind[i] !== K.GRACHT) w.kind[i] = K.GRACHT; }
    else if (w.kind[i] === K.GRACHT && w.kindNat[i] !== K.GRACHT) w.kind[i] = w.kindNat[i];
    if (before.some((v, k) => v !== [w.wall[i], w.wallGate[i], w.torch[i], w.bridge[i], w.kind[i]][k])) changed.push(i);
  }
  return changed;
}
export function worldAdapter(w) {
  const blocked = i => (w.wall && w.wall[i] > 0 && !w.wallGate[i]) || w.kind[i] === K.ZEE || (w.kind[i] === K.GRACHT && !(w.bridge && w.bridge[i])) || w.kind[i] === K.HUIS;
  return {
    N: w.N, W: w.W, H: w.H,
    nb: i => w.nb[i], kind: i => w.kind[i], lev: i => w.lev[i], wall: i => (w.wall ? w.wall[i] : 0), gate: i => (w.wallGate ? w.wallGate[i] : 0),
    walkable: (i, j) => !blocked(j) && Math.abs(w.lev[j] - w.lev[i]) <= 1,
    xz: i => [w.cx(i), w.cz(i)],
  };
}

/* ---------- grondstoffenkaart voor de settlerlaag: wat de plek kan geven, per cel, als gewone getallen (0..1 tenzij anders vermeld) ----------
   Herbruikbaar: hangt alleen af van de wereld (geologie, water, klimaat), niet van wat er gebouwd is. */
export const STEEN = { 0: { naam: 'kalksteen', bouw: 1, kalk: 1 }, 1: { naam: 'basalt', bouw: .8, kalk: 0 }, 2: { naam: 'mergel', bouw: .25, kalk: .4 }, 3: { naam: 'zandsteen', bouw: .85, kalk: 0 } };
export function resourceMap(w) {
  const { N, nb } = w, wood = new Float32Array(N), cnt = new Uint16Array(N);
  const WOOD = { den: 1, aleppoden: 1, parasolden: .8, ceder: 1, eik: .9, steeneik: .8, plataan: .7, populier: .6, cipres: .5, esdoorn: .7, jeneverbes: .3, taxus: .5, steenlinde: .4, wegedoorn: .2, johannesbrood: .5, olijf: .4 };
  const doodHout = new Float32Array(N);   // brandhout van verdorde bomen en skeletten: oogsten schaadt het bos niet
  for (const t of w.trees) { const nm = TREES[t.type], v = WOOD[nm]; if (!v) continue; const i = cellAt(w, t.x, t.z); if (i < 0) continue; if (t.dood) { doodHout[i] += v * t.s * (t.dood === 2 ? .8 : .6); continue; } wood[i] += v * t.s; cnt[i]++; }
  const slope = i => { let m = 0; for (const j of nb[i]) m = Math.max(m, Math.abs(w.lev[j] - w.lev[i])); return m; };
  const out = { N, W: w.W, H: w.H, steen: new Uint8Array(N), steenKwaliteit: new Float32Array(N), kalk: new Float32Array(N), klei: new Float32Array(N), hout: new Float32Array(N),
    water: new Float32Array(N), waterZeker: new Float32Array(N), waterSoort: new Uint8Array(N), grond: new Float32Array(N), weide: new Float32Array(N), bouwbaar: new Uint8Array(N),
    helling: new Uint8Array(N), hoogte: new Float32Array(N), overstroming: new Uint8Array(N), zee: new Uint8Array(N), vis: new Float32Array(N), zout: new Float32Array(N),
    dekking: w.maquis ? Float32Array.from(w.maquis) : new Float32Array(N), maquisZones: (w.maquisZones || []).map(z => ({ id: z.id, cells: z.cells, dicht: z.dicht })), lev: Int16Array.from(w.lev), rivier: new Uint8Array(N), stroom: w.vel ? Float32Array.from(w.vel) : new Float32Array(N), bronnen: [], landingen: [] };
  // waterbronnen: 3 rivier (altijd), 2 bron (kan opdrogen), 1 seizoensbedding (winter), 0 geen
  const src = new Uint8Array(N), d = new Float32Array(N).fill(99), q = [];
  for (let i = 0; i < N; i++) { const s = w.kind[i] === K.RIVIER ? 3 : w.springs.includes(i) && !(w.drySprings || []).includes(i) ? 2 : w.kind[i] === K.BEDDING ? 1 : 0; if (s) { src[i] = s; d[i] = 0; q.push(i); } }
  for (let k = 0; k < q.length; k++) { const i = q[k]; for (const j of nb[i]) if (d[j] > d[i] + 1 || (d[j] === d[i] + 1 && src[j] < src[i])) { if (d[j] > d[i] + 1) q.push(j); d[j] = d[i] + 1; src[j] = Math.max(src[j], src[i]); } }
  for (let i = 0; i < N; i++) {
    const k = w.kind[i], g = w.geo[i], st = STEEN[g] || STEEN[0], sl = slope(i);
    out.steen[i] = g; out.steenKwaliteit[i] = st.bouw * (k === K.ROTS || w.cliff[i] ? 1 : .55);
    out.kalk[i] = st.kalk; out.klei[i] = (g === 2 ? .8 : 0) + (k === K.BEDDING || k === K.WEIDE ? .4 : 0) > 1 ? 1 : (g === 2 ? .8 : 0) + (k === K.BEDDING || k === K.WEIDE ? .4 : 0);
    out.hout[i] = Math.min(1, wood[i] / 1.2);
    out.waterSoort[i] = d[i] <= 4 ? src[i] : 0; out.water[i] = Math.max(0, 1 - d[i] / 8); out.waterZeker[i] = out.water[i] * [0, .25, .6, 1][src[i]];
    // vruchtbaarheid: vocht, weinig helling, zachte bodem (mergel, alluvium), zon; de berg is schraal
    const soil = (g === 2 ? 1 : g === 3 ? .6 : g === 1 ? .8 : .5) * (k === K.WEIDE || k === K.BEDDING ? 1.2 : 1);
    out.grond[i] = k === K.ZEE || k === K.RIVIER || k === K.ROTS ? 0 : Math.max(0, Math.min(1, soil * (.45 + w.moist[i] * .6) * (1 - sl * .22) * (1 - Math.max(0, w.zone[i] - .55) * 1.6)));
    out.weide[i] = k === K.ZEE || k === K.RIVIER || k === K.ROTS ? 0 : Math.max(0, Math.min(1, (.5 + w.moist[i] * .5) * (1 - sl * .12)));
    out.helling[i] = sl; out.hoogte[i] = w.zone[i]; out.overstroming[i] = w.flood[i]; out.zee[i] = k === K.ZEE ? 1 : 0;
    out.bouwbaar[i] = k !== K.ZEE && k !== K.RIVIER && k !== K.BEDDING && !w.flood[i] && sl <= 2 ? 1 : 0;
    out.vis[i] = k === K.ZEE ? Math.max(0, 1 - (w.shore[i] || 99) / 10) : k === K.RIVIER ? .3 : 0;
    out.zout[i] = k === K.ZOUT ? 1 : k === K.STRAND && w.hm[i] < 1.5 ? .3 : 0;
  }
  for (let i = 0; i < N; i++) out.rivier[i] = w.kind[i] === K.RIVIER ? 1 : 0;
  out.bronnen = (w.springs || []).map(c => ({ cel: c, zeker: bronZekerheid(w, c), droog: (w.drySprings || []).includes(c) }));
  out.landingen = landingsplaatsen(w);
  out.karst = w.karst ? Uint8Array.from(w.karst) : new Uint8Array(N);   // karst aan de kust: breuksteen zonder dekgrond (2 kaal, 1 tussen struikgewas)
  if (w.karst) for (let i = 0; i < N; i++) if (w.karst[i]) out.steenKwaliteit[i] = Math.max(out.steenKwaliteit[i], w.karst[i] === 2 ? .85 : .65);
  // bodemschatten: aders en lagen die bij het gesteente van dit eiland horen (w.karakter.schatten)
  out.schat = new Uint8Array(N); out.schatSoort = ['geen']; out.schatten = [];
  const OK = { marmer: i => w.geo[i] === 0 && w.zone[i] > .25, kalk: i => w.geo[i] === 0, klei: i => w.geo[i] === 2 || w.kind[i] === K.BEDDING, ijzer: i => w.geo[i] === 3, oker: i => w.geo[i] === 3,
    puimsteen: i => w.geo[i] === 1 || w.geo[i] === 3, zwavel: i => w.geo[i] === 1 && w.zone[i] > .3, obsidiaan: i => w.geo[i] === 1, koper: i => w.zone[i] > .35 && (w.geo[i] === 1 || w.geo[i] === 0), 'lood en zilver': i => w.zone[i] > .35 && w.geo[i] === 0 };
  for (const soort of (w.karakter ? w.karakter.schatten : [])) {
    const code = out.schatSoort.push(soort) - 1, rr = rng(w.seed * 131 + code * 17), ok = OK[soort] || (() => false);
    const el = []; for (let i = 0; i < N; i++) if ((w.kind[i] === K.ROTS || w.cliff[i] || w.kind[i] === K.NAT) && ok(i)) el.push(i);
    const n = soort === 'kalk' || soort === 'klei' ? 5 : 2 + Math.floor(rr() * 2);
    for (let k = 0; k < n && el.length; k++) { const c0 = el[Math.floor(rr() * el.length)], cells = [c0], seen = new Set(cells), R0 = 2 + Math.floor(rr() * 3);
      for (let q = 0; q < cells.length; q++) for (const j of nb[cells[q]]) if (!seen.has(j)) { seen.add(j); if (hexD(w, j, c0) <= R0 && ok(j) && w.kind[j] !== K.ZEE) cells.push(j); }
      for (const c of cells) out.schat[c] = code; out.schatten.push({ soort, cel: c0, cells }); }
  }
  out.doodHout = doodHout;
  return out;
}
function cellAt(w, x, z) { const r = Math.round(z / (CELL * Math.sqrt(3) / 2)); const c = Math.round(x / CELL - .5 * (r & 1)); if (r < 0 || c < 0 || r >= w.H || c >= w.W) return -1; return r * w.W + c; }

/* ======================================================================
   Gedeeld met het spel (spoor 2). Pure functies op de wereld w; de wereldregels blijven hier.
   ====================================================================== */
const hexD = (w, a, b) => { const ax = a % w.W, ay = a / w.W | 0, bx = b % w.W, by = b / w.W | 0;
  const q1 = ax - (ay - (ay & 1)) / 2, q2 = bx - (by - (by & 1)) / 2, dq = q1 - q2, dr = ay - by; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
const nbOf = (w, i) => w.nb[i];

// 5. hoe zeker is een bron in een droge reeks (0 valt snel droog .. 1 loopt altijd)
// groot inzijggebied (w.acc) en kalksteen erboven (karst bergt water) maken zeker; hoog op de berg en zandsteen/basalt maken onzeker
export function bronZekerheid(w, cel) {
  const acc = w.acc[cel] || 1, geo = w.geo ? w.geo[cel] : w.geo0[cel], hoog = w.zone[cel];
  let up = 0; for (const j of nbOf(w, cel)) if (w.hm[j] > w.hm[cel] && (w.geo ? w.geo[j] : w.geo0[j]) === 0) up = 1;
  const z = .15 + Math.min(.45, Math.log2(acc + 1) / 18) + up * .2 + (geo === 2 ? .1 : 0) - Math.max(0, hoog - .5) * .5 - (geo === 3 || geo === 1 ? .1 : 0);
  return Math.max(0, Math.min(1, z));
}

// 2. landingsplaatsen: strand aan open water, vlak, beschut in een baai, onderling minstens 12 cellen uit elkaar
export function landingsplaatsen(w, max = 8) {
  const cand = [];
  for (let i = 0; i < w.N; i++) {
    if (w.kind[i] !== K.STRAND || !nbOf(w, i).some(j => w.kind[j] === K.ZEE)) continue;
    let sea = 0, land = 0; const q = [i], seen = new Set(q);
    for (let k = 0; k < q.length; k++) { const c = q[k]; if (hexD(w, c, i) > 5) continue; if (w.kind[c] === K.ZEE) sea++; else land++; for (const j of nbOf(w, c)) if (!seen.has(j)) { seen.add(j); q.push(j); } }
    const beschut = Math.max(0, Math.min(1, land / (sea + land) * 1.6 - .3));            // veel land rondom = een baai
    let steil = 0; for (const j of nbOf(w, i)) steil = Math.max(steil, Math.abs(w.lev[j] - w.lev[i]));
    const diep = nbOf(w, i).some(j => w.kind[j] === K.ZEE && (w.shore[j] || 1) <= 1) ? 1 : 0;
    // zacht: vanaf het strand een pad van minstens 4 cellen landinwaarts met stappen van hoogstens 1 niveau
    let zacht = 0; { const d = new Map([[i, 0]]), q2 = [i]; for (let k = 0; k < q2.length && zacht < 4; k++) { const c = q2[k]; for (const j of nbOf(w, c)) { if (d.has(j) || w.kind[j] === K.ZEE || w.kind[j] === K.RIVIER || Math.abs(w.lev[j] - w.lev[c]) > 1) continue; d.set(j, d.get(c) + 1); q2.push(j); zacht = Math.max(zacht, d.get(j)); } } }
    if (zacht < 4) continue;
    cand.push({ cel: i, score: beschut * 2 + (steil <= 1 ? 1 : 0) + diep * .3 + (w.landingen && w.landingen.includes(i) ? 2 : 0), beschut, zacht: true });
  }
  cand.sort((a, b) => b.score - a.score);
  const out = []; for (const c of cand) { if (out.length >= max) break; if (out.every(o => hexD(w, o.cel, c.cel) >= 12)) out.push(c); }
  return out;
}

// 3. hoe goed is een plek om te wonen: dezelfde regels als de dorpsplaatsing van de wereld (water, halverwege de helling, tegen de rots, zon, vlak)
// r = resourceMap(w). Geeft { score, delen } zodat het spel kan uitleggen waarom.
export function plekScore(w, r, cel) {
  const k = w.kind[cel];
  if (!r.bouwbaar[cel] || k === K.ZEE || k === K.STRAND || k === K.RIVIER) return { score: -Infinity, delen: { reden: 'niet bebouwbaar' } };
  const wd = w.waterDist ? w.waterDist[cel] : 99;
  const delen = {
    water: Math.max(0, 1 - wd / 8) * 4.5 * (.5 + .5 * r.waterZeker[cel] / Math.max(.01, r.water[cel] || .01)) - (wd > 10 ? 4 : 0),
    hoogte: -Math.abs(w.zone[cel] - .3) * 6,
    rots: w.cliff[cel] ? 2.5 : 0,
    zon: Math.max(0, -w.aspectN[cel]) * 1.5,
    helling: r.helling[cel] >= 2 ? -3 : 0,
    grond: 0,
  };
  // akkerland in de buurt (straal 4) telt mee: zonder grond geen dorp
  let g = 0, n = 0; const q = [cel], seen = new Set(q);
  for (let k2 = 0; k2 < q.length; k2++) { const c = q[k2]; if (hexD(w, c, cel) > 4) continue; g += r.grond[c]; n++; for (const j of nbOf(w, c)) if (!seen.has(j)) { seen.add(j); q.push(j); } }
  delen.grond = (g / Math.max(1, n) - .3) * 3;
  const score = Object.values(delen).reduce((a, b) => a + b, 0);
  return { score, delen };
}

// 4. de spellaag: het spel vult ze, de wereld tekent ze (applySpelLaag)
export const WEG = { geen: 0, pad: 1, kalderimi: 2, karrenweg: 3 };
export const OVERSTEEK = { geen: 0, voorde: 1, brug: 2 };
export const GEBRUIK = { geen: 0, akker: 1, tuin: 2, olijf: 3, weide: 4, hakhout: 5, groeve: 6, kleiput: 7, terras: 8, kanaal: 9 };
export function spelLaag(w) { return { weg: new Uint8Array(w.N), oversteek: new Uint8Array(w.N), gebruik: new Uint8Array(w.N), verkeer: new Float32Array(w.N) }; }
// zet de spellaag om in wereldsoorten; geeft de gewijzigde cellen terug. Tekent nu: wegen, voorden en bruggen, akker, tuin, olijf, weide, terras.
// hakhout, groeve, kleiput en kanaal worden bewaard in w.gebruik maar nog niet getekend.
export function applySpelLaag(w, L) {
  const N = w.N, changed = [];
  if (!w.kindNat) w.kindNat = Uint8Array.from(w.kind);
  if (!w.hm0) { w.hm0 = Float32Array.from(w.hm); w.leveled0 = Uint8Array.from(w.leveled); }   // om gelijkgemaakte grond terug te zetten als het gebruik verdwijnt
  if (!w.fields) w.fields = []; if (!w.bridges) w.bridges = [];
  w.gebruik = Uint8Array.from(L.gebruik);
  if (L.verkeer) { w.verkeer = Float32Array.from(L.verkeer); w.verkeerV = (w.verkeerV || 0) + 1; }   // vertrapt gras: de weergave leest het zelf
  const KG = { 1: K.AKKER, 2: K.TUIN, 3: K.BOOMGAARD, 4: K.WEIDE, 8: K.TERRAS, 10: K.HUIS, 11: K.HOF };   // 10 grond onder en tegen een gebouw, 11 erf/hof: aangestampt of geplaveid tot tegen de gevel (samenhang, Thomas 22 dec)
  w.fields = w.fields.filter(f => !f.spel); w.bridges = w.bridges.filter(b => !b.spel);
  for (let i = 0; i < N; i++) {
    const was = w.kind[i], nat = w.kindNat[i];
    if (nat === K.ZEE) continue;
    let k = nat;
    if (KG[L.gebruik[i]] !== undefined && nat !== K.RIVIER) k = KG[L.gebruik[i]];
    if (L.weg[i] && nat !== K.RIVIER) { k = K.PAD; w.path[i] = Math.max(w.path[i], [0, 3, 10, 14][L.weg[i]]); w.paved[i] = L.weg[i] >= 2 ? 1 : 0; if (L.weg[i] === 3) w.route[i] = 1; }
    if (k === K.TUIN || k === K.TERRAS || k === K.HUIS || k === K.HOF) { w.leveled[i] = 1; w.hm[i] = w.lev[i] * LEVEL + .6; }
    else if (w.leveled[i] && !w.leveled0[i]) { w.leveled[i] = 0; w.hm[i] = w.hm0[i]; }
    w.kind[i] = k; if (k !== was) changed.push(i);
  }
  // velden: samenhangende stukken van hetzelfde gebruik, voren langs de hoogtelijn
  const seen = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const t = L.gebruik[i]; if (seen[i] || ![1, 2, 3, 4].includes(t) || w.kind[i] === K.PAD) continue;
    const cells = [i]; seen[i] = 1;
    for (let k = 0; k < cells.length; k++) for (const j of nbOf(w, cells[k])) if (!seen[j] && L.gebruik[j] === t && w.kind[j] !== K.PAD) { seen[j] = 1; cells.push(j); }
    let gx = 0, gz = 0; for (const j of nbOf(w, i)) { const d = w.hm[j] - w.hm[i]; gx += (w.cx(j) - w.cx(i)) * d; gz += (w.cz(j) - w.cz(i)) * d; }
    const ang = ((Math.atan2(gz, gx) + Math.PI / 2) % Math.PI + Math.PI) % Math.PI, id = 10000 + w.fields.length;
    const f = { id, village: -1, type: ['', 'akker', 'tuin', 'boomgaard', 'weide'][t], cells, gen: 0, crop: 0, fruit: t === 3 ? 'olijf' : '', ang, spel: 1 };
    for (const c of cells) { w.field[c] = id; w.fieldAng[c] = ang; w.crop[c] = 0; }
    w.fields.push(f);
  }
  // oversteken: een voorde of brug over de rivier, tussen de twee oevers waar een weg aankomt
  for (let i = 0; i < N; i++) {
    if (!L.oversteek[i] || w.kindNat[i] !== K.RIVIER) continue;
    const dry = nbOf(w, i).filter(j => w.kind[j] !== K.RIVIER && w.kind[j] !== K.ZEE);
    if (!dry.length) continue;
    let a = dry[0], b = dry[dry.length - 1], bd = -1;
    for (const x of dry) for (const y of dry) { const d = (w.cx(x) - w.cx(y)) ** 2 + (w.cz(x) - w.cz(y)) ** 2; if (d > bd) { bd = d; a = x; b = y; } }
    w.bridges.push({ cell: i, cells: [i], a, b, type: L.oversteek[i] === 2 ? 'boog' : 'voorde', gen: 0, use: 6, route: !!w.route[a], span: Math.sqrt(bd), spel: 1 });
    changed.push(i);
  }
  // bruggen over een kloof, bedding of diepe insnijding: aaneengesloten droge cellen met een oversteek worden één brug, van rand tot
  // rand (2 = stenen boog, anders plank)
  const kz = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (!L.oversteek[i] || w.kindNat[i] === K.RIVIER || w.kindNat[i] === K.ZEE || kz[i]) continue;
    const cells = [i]; kz[i] = 1; for (let q = 0; q < cells.length; q++) for (const j of nbOf(w, cells[q])) if (!kz[j] && L.oversteek[j] && w.kindNat[j] !== K.RIVIER && w.kindNat[j] !== K.ZEE) { kz[j] = 1; cells.push(j); }
    const rand = [...new Set(cells.flatMap(c => nbOf(w, c)))].filter(j => !L.oversteek[j] && w.kind[j] !== K.ZEE && w.kind[j] !== K.RIVIER), weg = rand.filter(j => L.weg[j]), kies = weg.length >= 2 ? weg : rand;
    if (kies.length < 2) continue;
    let a = kies[0], b = kies[1], bd = -1; for (const x of kies) for (const y of kies) { const d = (w.cx(x) - w.cx(y)) ** 2 + (w.cz(x) - w.cz(y)) ** 2; if (d > bd) { bd = d; a = x; b = y; } }
    w.bridges.push({ cell: cells[0], cells, a, b, type: L.oversteek[i] === 2 ? 'boog' : 'plank', kloof: 1, gen: 0, use: 6, route: !!w.route[a], span: Math.sqrt(bd), spel: 1 });
    changed.push(...cells);
  }
  return changed;
}

/* kiezel- of zandstrand: een klein baaitje tussen de rotsen, ver van een rivier, wordt een kiezelstrand (de golven slijpen de
   stenen van de kaap rond); een groot strand of een strand bij een riviermonding is zand (de rivier voert het aan). */
export function isKiezel(w, i) {
  if (!w._kiezel) {
    const N = w.N, out = new Uint8Array(N), seen = new Uint8Array(N), riv = new Uint8Array(N);
    let fr = []; for (let c = 0; c < N; c++) if (w.kind[c] === K.RIVIER || w.kind[c] === K.BEDDING) { riv[c] = 1; fr.push(c); }
    for (let d = 0; d < 5; d++) { const nx = []; for (const c of fr) for (const j of w.nb[c]) if (!riv[j]) { riv[j] = 1; nx.push(j); } fr = nx; }
    for (let c = 0; c < N; c++) { if (seen[c] || w.kind[c] !== K.STRAND) continue;
      const cl = [c]; seen[c] = 1; for (let q = 0; q < cl.length; q++) for (const j of w.nb[cl[q]]) if (!seen[j] && w.kind[j] === K.STRAND) { seen[j] = 1; cl.push(j); }
      const zand = cl.length > 14 || cl.some(x => riv[x]) || (w.landingen && cl.some(x => w.landingen.includes(x))) || cl.filter(x => w.geo[x] === 3).length > cl.length / 2;
      if (!zand) for (const x of cl) out[x] = 1; }
    w._kiezel = out;
  }
  return w._kiezel[i] === 1;
}
