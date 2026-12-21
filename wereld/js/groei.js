/* Kasteelbouwer – plantengroei (spoor 1, voor het spel van spoor 2). Puur rekenwerk op W.trees; de weergave bouwt daarna de bomen opnieuw.
   Eén stap per jaar. Wat groeit, blijft binnen wat het klimaat van het eiland en de plek dragen; begrazing, betreding en kappen houden
   het land open. Bronnen: algemene kennis van mediterrane vegetatie en successie (phrygana → garrigue → matorral → bos; de meeste
   loofhoutsoorten van de maquis lopen na kappen uit de stronk uit, dennen en cipressen niet; geiten eten zaailingen, maar laten
   doornige kussens, asfodel en de giftige reuzenvenkel staan). Getallen zijn ingeschat, niet gemeten.

   const G = maakGroei(W)
   G.jaar({ regen, begrazing }) → { nieuw, dood, uitgelopen, gegroeid, ms }
        regen: factor voor dit jaar (1 = gewoon, .6 = droog jaar, 1.4 = nat), begrazing: Float32Array(N) 0..1 van het spel (kudden)
   G.blok(Uint8Array N)        cellen waar niets mag opschieten (akkers, tuinen, huizen, plein, paden): 1 = geblokkeerd
   G.bescherm(cellen, aan)     omheind tegen grazers (zaailingen overleven, struiken worden niet afgevreten)
   G.hakhout(cellen, aan)      hakhoutbeheer: wat gekapt wordt loopt sneller en meerstammig uit, geen dennen die opschieten
   G.bos(cellen, aan)          beschermd bos: niet gekapt, niet begraasd, de bomen worden oud en groot (knoestige oude vorm)
   G.plant(cel, soort, n)      jonge boompjes planten (soort als naam, bv. 'olijf', 'steeneik'); beschermd tot ze groot genoeg zijn
   G.meld('vel'|'trek'|'rooi', boom)   de ingrepen melden wat er gebeurt: na vellen kan de stronk uitlopen, na trekken of rooien niet
   G.toestand(cel) → { opbouw, draag, stadium, soorten }   stadium: 'kaal' | 'phrygana' | 'garrigue' | 'matorral' | 'bos'
   G.hout() → Float32Array(N)  staand hout per cel (voor resourceMap/sim)
   G.draag → Float32Array(N)   wat elke cel ten hoogste aan begroeiing draagt (het klimaatplafond)
   Dood hout: een boom die door droogte of ouderdom sterft, blijft eerst verdord staan (t.dood = 1, bruin en ijl), wordt na 3-6 jaar een
   skelet (t.dood = 2, kaal en zilvergrijs) en valt na nog 10-18 jaar om. Kleine planten verdrogen en verdwijnen na 2-3 jaar.
   G.doodHout() → Float32Array(N)   brandhout per cel (verdord + skeletten); rapen schaadt het bos niet
   G.dood(cellen?) → [boom]          de dode bomen (in die cellen); G.raap(boom) → hout: weghalen zonder stronk (er loopt niets uit)
   Bewaren: G.staat() → gewone data (JSON-baar): jaar, toevalsstand, alle planten (kolommen, Float32 in base64), uitloopstronken,
   blok/bescherm/hakhout. G.herstel(staat) zet alles meteen terug (W.trees wordt vervangen; de weergave bouwt daarna de bomen opnieuw). */
import { K, T, TREES, CELL } from './world.js';

// soorten: z = hoogtezone (0 kust .. 1 top), m = minimum vocht, zout = verdraagt zeewind, uit = loopt uit de stronk uit,
// graas = hoe graag geiten het eten (0..1), groei = toename van de maat per jaar, max = volgroeide maat, leeft = jaren, pion = pionier
// (komt als eerste op open grond), w = gewicht in de begroeiing (boom 1, struik .45, kruid .15)
const S = {
  olijf:        { z: [0, .45], m: .15, zout: 1, uit: 1, graas: .5, groei: .05, max: 1.15, leeft: 500, w: 1 },
  johannesbrood:{ z: [0, .3], m: .15, zout: 1, uit: 1, graas: .4, groei: .04, max: 1.25, leeft: 300, w: 1 },
  den:          { z: [.28, .8], m: .25, uit: 0, graas: .3, groei: .07, max: 1.25, leeft: 160, w: 1, pion: .3 },
  aleppoden:    { z: [0, .5], m: .08, zout: 1, uit: 0, graas: .25, groei: .08, max: 1.2, leeft: 130, w: 1, pion: .4 },
  parasolden:   { z: [0, .3], m: .1, zout: 1, uit: 0, graas: .3, groei: .06, max: 1.35, leeft: 200, w: 1, zand: 1 },
  ceder:        { z: [.55, .95], m: .35, uit: 0, graas: .4, groei: .03, max: 1.5, leeft: 600, w: 1 },
  cipres:       { z: [.2, .8], m: .2, uit: 0, graas: .15, groei: .06, max: 1.25, leeft: 400, w: 1 },
  taxus:        { z: [.35, .9], m: .55, uit: 1, graas: .3, groei: .02, max: 1.2, leeft: 800, w: 1 },
  eik:          { z: [.15, .62], m: .35, uit: 1, graas: .8, groei: .04, max: 1.3, leeft: 400, w: 1 },
  steeneik:     { z: [.12, .75], m: .28, uit: 1, graas: .65, groei: .035, max: 1.25, leeft: 500, w: 1 },
  esdoorn:      { z: [.4, .82], m: .5, uit: 1, graas: .8, groei: .05, max: 1.2, leeft: 200, w: 1 },
  plataan:      { z: [0, .6], m: .7, uit: 1, graas: .6, groei: .09, max: 1.3, leeft: 400, w: 1, water: 1 },
  populier:     { z: [0, .6], m: .7, uit: 1, graas: .7, groei: .12, max: 1.2, leeft: 90, w: 1, water: 1 },
  mastiek:      { z: [0, .5], m: .15, zout: 1, uit: 1, graas: .3, groei: .15, max: 1.3, leeft: 80, w: .45, pion: .15 },
  mirte:        { z: [0, .5], m: .3, zout: 1, uit: 1, graas: .4, groei: .14, max: 1.25, leeft: 80, w: .45 },
  wegedoorn:    { z: [0, .62], m: .22, zout: 1, uit: 1, graas: .5, groei: .13, max: 1.25, leeft: 60, w: .45 },
  steenlinde:   { z: [0, .7], m: .2, zout: 1, uit: 1, graas: .4, groei: .1, max: 1.25, leeft: 150, w: .6 },
  jeneverbes:   { z: [.2, .92], m: .1, uit: 0, graas: .1, groei: .05, max: 1.2, leeft: 300, w: .45 },
  struik:       { z: [0, .65], m: .15, uit: 1, graas: .5, groei: .15, max: 1.1, leeft: 50, w: .45 },
  brem:         { z: [0, .62], m: .1, uit: 1, graas: .2, groei: .3, max: 1.2, leeft: 15, w: .4, pion: 1 },
  kussen:       { z: [0, 1], m: 0, zout: 1, uit: 1, graas: .05, groei: .25, max: 1.5, leeft: 30, w: .25, pion: 1 },
  tijm:         { z: [0, .7], m: 0, zout: 1, uit: 1, graas: .1, groei: .4, max: 1.2, leeft: 12, w: .15, pion: 1 },
  asfodel:      { z: [0, .6], m: .1, uit: 1, graas: 0, groei: .5, max: 1.2, leeft: 10, w: .1, pion: .8 },
  ferula:       { z: [0, .55], m: .15, uit: 1, graas: 0, groei: .45, max: 1.2, leeft: 12, w: .15, pion: .7 },
};
// hulpjes voor bewaren: Float32Array ↔ base64 (browser en node), Uint8Array → lijst van cellen met 1
const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return btoa(s); };
const unb64 = (s, n) => { const b = atob(s), u = new Uint8Array(n * 4); for (let k = 0; k < u.length; k++) u[k] = b.charCodeAt(k); return new Float32Array(u.buffer); };
const lijst = a => { const l = []; for (let i = 0; i < a.length; i++) if (a[i]) l.push(i); return l; };
const NAAM = Object.fromEntries(TREES.map((n, i) => [i, n]));
const PION = Object.keys(S).filter(n => S[n].pion);

export function maakGroei(w) {
  const { N, nb } = w, KR = w.karakter || { regen: 1, bos: 1 }, SQ = Math.sqrt(3);
  const cel = (x, z) => { const r = Math.round(z / (CELL * SQ / 2)), c = Math.round(x / CELL - .5 * (r & 1)); return r < 0 || c < 0 || r >= w.H || c >= w.W ? -1 : r * w.W + c; };
  let zaad = (w.seed * 2654435761 + 17) >>> 0; const R = () => (zaad = (Math.imul(zaad, 1664525) + 1013904223) >>> 0) / 4294967296;
  const blok = new Uint8Array(N), schut = new Uint8Array(N), hak = new Uint8Array(N), oudb = new Uint8Array(N), draag = new Float32Array(N);
  let JAAR = 0;
  // het klimaatplafond: hoeveel begroeiing (in boom-eenheden) een cel ten hoogste draagt. Vocht en regen van het eiland, bodem,
  // kale rots, hoogte (wind en kou op de top) en zoutnevel aan de kust.
  const vrij = k => k === K.NAT || k === K.ROTS || k === K.STRAND || k === K.BEDDING || k === K.PAD;
  for (let i = 0; i < N; i++) {
    const k = w.kind[i]; if (!vrij(k) || w.lake?.[i]) continue;
    const m = Math.min(1, (w.moist[i] || 0) * KR.regen), z = w.zone[i], geo = w.geo0 ? w.geo0[i] : w.geo[i];
    const bodem = geo === 2 ? 1.15 : geo === 3 ? .95 : geo === 1 ? 1.05 : .85;
    let d = (.35 + m * 2.6) * bodem * (.7 + .3 * Math.min(1.6, KR.bos));
    if (k === K.ROTS) d *= w.cliff[i] ? .15 : .45; if (k === K.STRAND) d *= .35; if (k === K.PAD) d *= .15; if (k === K.BEDDING) d *= .25;   // grindbedding: elke winterbui spoelt erdoor
    if (z > .82) d *= .35; else if (z > .7) d *= .7;
    if (w.kustD && w.kustD[i] <= 1) d *= .55; if (w.karst && w.karst[i] === 2) d *= .5;
    draag[i] = d;
  }
  const geschikt = (n, i) => { const s = S[n]; if (!s) return 0; const z = w.zone[i], m = Math.min(1, (w.moist[i] || 0) * KR.regen);
    if (z < s.z[0] - .04 || z > s.z[1] + .04 || m < s.m) return 0;
    if (s.water && !(w.waterDist && w.waterDist[i] <= 1)) return 0;
    if (s.zand && w.kind[i] !== K.STRAND && !(w.kustD && w.kustD[i] <= 2)) return 0;
    if (!s.zout && w.kustD && w.kustD[i] <= 2) return .2;
    if (w.kind[i] === K.BEDDING && !['struik', 'mirte', 'plataan', 'populier', 'brem'].includes(n)) return 0;
    return 1; };
  // stand per boom: leeftijd (bij de start willekeurig, de oude wereld is al oud), jong = groeit nog naar zijn eindmaat
  for (const t of w.trees) if (t.leeftijd == null) { const s = S[NAAM[t.type]]; t.leeftijd = s ? Math.floor(R() * s.leeft * .7) : 50; if (t.eind == null) t.eind = t.s; }
  const stronken = [];   // { type, x, z, jaar }
  const meld = (wat, t) => { if (!t) return; const n = NAAM[t.type]; if (wat === 'vel' && S[n]?.uit && !t.dood) stronken.push({ type: t.type, x: t.x, z: t.z, jaar: JAAR, s: t.s, i: cel(t.x, t.z) });
    if (wat === 'rooi') { const k = stronken.findIndex(s => Math.hypot(s.x - t.x, s.z - t.z) < .5); if (k >= 0) stronken.splice(k, 1); } };
  const nieuw = (type, x, z, s, o = {}) => ({ type, x, z, s, eind: 0, gen: 0, rot: R() * 6.28, var: R(), lean: (R() - .5) * .15, browse: 0, leeftijd: 0, jong: 1, ...o });

  function jaar(opt = {}) {
    const t0 = performance.now(), regen = opt.regen ?? 1, graas = opt.begrazing, uit = { nieuw: 0, dood: 0, uitgelopen: 0, gegroeid: 0 };
    JAAR++;
    // opbouw per cel en zaadbronnen in de buurt
    const B = new Float32Array(N), NC = new Uint8Array(N), per = new Map();
    for (const t of w.trees) { const i = cel(t.x, t.z); if (i < 0) continue; t._c = i; const s = S[NAAM[t.type]]; const sz = t.jong ? Math.max(t.s, t.eind * .6) : t.s; B[i] += (s ? s.w : .5) * sz * sz * (t.dood ? .3 : 1); NC[i]++;
      if (s && !t.jong && !t.dood) { let m = per.get(i); if (!m) per.set(i, m = {}); m[NAAM[t.type]] = (m[NAAM[t.type]] || 0) + t.s; } }
    const druk = i => Math.min(1, (graas ? graas[i] : 0) + (w.graze[i] ? .35 : 0) + (w.verkeer ? w.verkeer[i] * .8 : 0)) * (schut[i] ? 0 : 1);
    // 1. groei en ouderdom: jong groeit naar zijn eindmaat zolang de plek het draagt; begrazing remt; oud sterft (laat een gat)
    const weg = new Set();
    const klein = s => s.w < .4, sterf = (t, s) => { if (!klein(s) && t.s > .5) { t.dood = 1; t.doodJaar = JAAR; uit.verdord = (uit.verdord || 0) + 1; } else if (klein(s) && !t.dood) { t.dood = 1; t.doodJaar = JAAR; } else weg.add(t); };
    for (const t of w.trees) { const n = NAAM[t.type], s = S[n]; if (!s) continue; t.leeftijd++;
      if (t.dood) { const jr = JAAR - (t.doodJaar ?? 0), v = t.var ?? .5;   // dood hout: verdord → skelet → valt om
        if (klein(s)) { if (jr > 2 + v) weg.add(t); } else if (t.dood === 1 && jr > 3 + v * 3) t.dood = 2; else if (t.dood === 2 && jr > 13 + v * 8) weg.add(t); continue; }
      const i = t._c, vol = i >= 0 && draag[i] > 0 ? B[i] / draag[i] : 2;
      if (t.jong) { const p = druk(i) * s.graas, g = s.groei * (hak[i] && t.hak ? 1.5 : 1) * Math.min(1.3, regen) * (vol > 1 ? .25 : 1) * (1 - p * .8);
        if (p > .3 && R() < p * .35 * (t.s < .35 ? 1 : .3)) { weg.add(t); continue; }   // afgevreten
        t.s = Math.min(t.eind, t.s + g); t.browse = p > .3 ? 1 : 0; uit.gegroeid++;
        if (t.s >= t.eind - .01) t.jong = 0; }
      // beschermd bos: niemand kapt, de bomen worden oud en groot (tot 1,25 × hun gewone maat), knoestig vanaf hun zestigste
      if (i >= 0 && oudb[i] && s.w >= 1 && !t.jong) { if (t.s < s.max * 1.25) t.s = Math.min(s.max * 1.25, t.s + s.groei * .3); if (t.leeftijd > 60 || t.s > s.max) t.old = 1; }
      if (t.leeftijd > s.leeft * (.8 + (t.var || .5) * .4) * (i >= 0 && oudb[i] ? 1.4 : 1) && R() < .2) sterf(t, s);
      else if (regen < .7 && s.m > .3 && R() < (.7 - regen) * .04) sterf(t, s);   // droogte: wat veel water vraagt, verdort
      else if (regen < .8 && i >= 0 && (w.moist[i] || 0) * KR.regen * regen < .18 && R() < .02) sterf(t, s);   // op de droogste plekken het eerst
      else if (vol > 1.35 && t.jong && R() < .3) weg.add(t);   // te vol: de jongste delven het onderspit
    }
    // 2. uitlopen: een gevelde loofboom of struik zet na een jaar scheuten uit de stronk (meerstammig hakhout)
    for (let k = stronken.length - 1; k >= 0; k--) { const st = stronken[k]; if (JAAR - st.jaar < 1) continue; stronken.splice(k, 1);
      if (st.i >= 0 && blok[st.i]) continue; const n = NAAM[st.type], p = druk(st.i) * S[n].graas; if (R() < p * .6) continue;
      w.trees.push(nieuw(st.type, st.x, st.z, .3 + (hak[st.i] ? .1 : 0), { eind: Math.max(.7, st.s), hak: 1 })); uit.uitgelopen++; }
    // 3. opslag: zaad uit de buurt (2 ringen), pioniers waaien overal aan; kiemen vraagt vocht, ruimte en rust van grazers
    for (let i = 0; i < N; i++) {
      if (draag[i] <= 0 || blok[i] || w.busy?.[i] || (w.verkeer && w.verkeer[i] > .35)) continue;
      const ruimte = 1 - B[i] / draag[i]; if (ruimte < .15 || NC[i] >= Math.min(3, 1 + Math.round(draag[i] * .7))) continue;   // ook het aantal planten per cel blijft begrensd
      const kans = ruimte * .22 * Math.min(1.4, regen) * Math.min(1, draag[i]) * (oudb[i] ? 2.2 : 1); if (R() > kans) continue;   // beschermd bos sluit zich
      const bron = {}; let som = 0;
      for (const j of [i, ...nb[i]]) for (const q of (j === i ? [i] : [j, ...nb[j]])) { const m = per.get(q); if (!m) continue; for (const n in m) { const v = m[n] * (q === i ? 1.5 : q === j ? 1 : .5); bron[n] = (bron[n] || 0) + v; } }
      for (const n of PION) bron[n] = (bron[n] || 0) + S[n].pion * .4 * (ruimte > .7 ? 1.5 : .5);   // open grond: pioniers
      const kies = []; for (const n in bron) { const g = geschikt(n, i) * bron[n] * (1 - druk(i) * S[n].graas * .9) * (hak[i] && !S[n].uit ? .1 : 1) * (oudb[i] ? (S[n].w >= 1 ? 3 : .4) : 1); if (g > 0) { kies.push([n, g]); som += g; } }
      if (!som) continue; let r = R() * som, n = kies[0][0]; for (const [m, g] of kies) { r -= g; if (r <= 0) { n = m; break; } }
      const a = R() * 6.28, d = R() * CELL * .45, x = w.cx(i) + Math.cos(a) * d, z = w.cz(i) + Math.sin(a) * d;
      w.trees.push(nieuw(T[n], x, z, .12, { eind: (.75 + R() * .5) * S[n].max / 1.2 * (w.kind[i] === K.ROTS ? .8 : 1) * (w.kustD && w.kustD[i] <= 2 ? .85 : 1), wind: w.kustD && w.kustD[i] <= 2 ? 1 : 0, browse: druk(i) > .3 ? 1 : 0 }));
      NC[i]++; uit.nieuw++;
    }
    if (weg.size) { w.trees = w.trees.filter(t => !weg.has(t)); uit.dood = weg.size; }
    for (const t of w.trees) delete t._c;
    uit.ms = +(performance.now() - t0).toFixed(1);
    return uit;
  }
  function toestand(i) {
    let opbouw = 0, bomen = 0; const soorten = {};
    for (const t of w.trees) { if (cel(t.x, t.z) !== i) continue; const n = NAAM[t.type], s = S[n]; opbouw += (s ? s.w : .5) * t.s * t.s; soorten[n] = (soorten[n] || 0) + 1; if (t.dood) { soorten.dood = (soorten.dood || 0) + 1; continue; } if (s && s.w >= 1 && t.s > .6) bomen++; }
    const stadium = opbouw < .1 ? 'kaal' : bomen >= 2 ? 'bos' : opbouw > 1.2 ? 'matorral' : opbouw > .45 ? 'garrigue' : 'phrygana';
    return { opbouw: +opbouw.toFixed(2), draag: +draag[i].toFixed(2), stadium, soorten };
  }
  const doodW = t => { const s = S[NAAM[t.type]]; return (s ? s.w : .5) * t.s * t.s * (t.dood === 2 ? .8 : .6); };
  function doodHout() { const H = new Float32Array(N); for (const t of w.trees) { if (!t.dood) continue; const i = cel(t.x, t.z); if (i >= 0) H[i] += doodW(t); } return H; }
  function dood(cellen) { const C = cellen ? new Set(cellen) : null; return w.trees.filter(t => t.dood && (!C || C.has(cel(t.x, t.z)))); }
  function raap(t) { const k = w.trees.indexOf(t); if (k < 0 || !t.dood) return 0; w.trees.splice(k, 1); return +doodW(t).toFixed(2); }
  function hout() { const H = new Float32Array(N); for (const t of w.trees) { const s = S[NAAM[t.type]]; if (!s || s.w < .4 || t.dood) continue; const i = cel(t.x, t.z); if (i >= 0) H[i] += s.w * t.s * t.s; } return H; }
  /* bewaren en terugzetten. Planten als kolommen: per eigenschap één Float32Array (base64), NaN = ontbreekt. Zo blijft een eiland met
     10 000 tot 20 000 planten rond 1 MB tekst, en komt elke boom met al zijn eigenschappen (maat, leeftijd, dood, geplant…) terug. */
  function staat() {
    const keys = new Set(), bool = new Set(); for (const t of w.trees) for (const k in t) { const v = t[k]; if (typeof v === 'number') keys.add(k); else if (typeof v === 'boolean') { keys.add(k); bool.add(k); } }
    const n = w.trees.length, kol = {};
    for (const k of keys) { const a = new Float32Array(n); w.trees.forEach((t, j) => { const v = t[k]; a[j] = v == null ? NaN : +v; }); kol[k] = b64(a); }
    return { v: 1, jaar: JAAR, zaad, n, kol, bool: [...bool], stronken: stronken.map(q => ({ ...q })), blok: lijst(blok), schut: lijst(schut), hak: lijst(hak), oud: lijst(oudb) };
  }
  function herstel(st) {
    if (!st || !st.kol) return false; JAAR = st.jaar ?? 0; if (st.zaad != null) zaad = st.zaad >>> 0;
    const n = st.n, K2 = Object.keys(st.kol), A = Object.fromEntries(K2.map(k => [k, unb64(st.kol[k], n)])), B2 = new Set(st.bool || []);
    const T2 = new Array(n); for (let j = 0; j < n; j++) { const t = {}; for (const k of K2) { const v = A[k][j]; if (v === v) t[k] = B2.has(k) ? !!v : v; } T2[j] = t; }
    w.trees.length = 0; for (const t of T2) w.trees.push(t);
    stronken.length = 0; for (const q of st.stronken || []) stronken.push({ ...q });
    for (const [arr, l] of [[blok, st.blok], [schut, st.schut], [hak, st.hak], [oudb, st.oud]]) { arr.fill(0); for (const i of l || []) arr[i] = 1; }
    return true;
  }
  return {
    jaar, meld, toestand, hout, doodHout, dood, raap, draag, staat, herstel, get jaarNu() { return JAAR; },
    blok(arr) { blok.set(arr.subarray ? arr.subarray(0, N) : arr); },
    bescherm(cellen, aan = true) { for (const c of cellen) schut[c] = aan ? 1 : 0; },
    hakhout(cellen, aan = true) { for (const c of cellen) hak[c] = aan ? 1 : 0; },
    // beschermd bos: omheind tegen grazers en niet gekapt; de bomen worden oud. Wat nu al groot is, telt meteen als oude boom.
    bos(cellen, aan = true) { const C = new Set(cellen); for (const c of cellen) { oudb[c] = aan ? 1 : 0; schut[c] = aan ? 1 : 0; } let n = 0;
      if (aan) for (const t of w.trees) { const s2 = S[NAAM[t.type]]; if (!s2 || s2.w < 1 || t.dood || t.jong || t.s < .95) continue; if (C.has(cel(t.x, t.z)) && !t.old) { t.old = 1; n++; } }
      return n; },
    plant(i, soort, n = 1) { const t = T[soort]; if (t == null || !S[soort]) return 0; schut[i] = 1;
      for (let k = 0; k < n; k++) { const a = R() * 6.28, d = n > 1 ? CELL * .3 : 0; w.trees.push(nieuw(t, w.cx(i) + Math.cos(a + k * 2.1) * d, w.cz(i) + Math.sin(a + k * 2.1) * d, .2, { eind: S[soort].max * .95, geplant: 1 })); } return n; },
  };
}
