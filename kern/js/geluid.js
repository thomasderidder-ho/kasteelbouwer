/* Kern: het geluid van jaar 1, als los onderdeel. Kent geen three.js en geen spelregels: wie het gebruikt, zegt waar het oor is, waar iets klinkt en wat voor weer het is.

   const G = maakGeluid({ map: './geluid/' });
   knop.onclick = () => G.start();                       // browsers laten geluid pas toe na een tik van de speler
   G.oor(cam.x, cam.y, cam.z, rechts.x, rechts.z);       // elk beeld of enkele keren per seconde; rechts = de rechterkant van het beeld
   G.zet({ seizoen: 'droog', uur: 15, wind: .2, regen: 0, sneeuw: 0, bos: .5 });
   G.bron('vuur', { soort: 'vuur', x, y, z, v: 1 });     // zelfde naam opnieuw = verplaatsen; v: 0 = uit; G.bron('vuur', null) = weg
   G.klank('bijl', { x, y, z, v: 1 });                   // één geluid, op het ogenblik dat je het ziet
   G.golf({ x, z, v });                                  // een golf die op het strand breekt; roep dit op samen met het beeld
   G.donder(900);                                        // bliksem op 900 m: de klap komt vanzelf later

   G.blik({ cam: { x, y, z }, punt: { x, y, z }, rechts: [rx, rz] });   // in plaats van G.oor: waar de camera staat en waar ze naar kijkt
   G.wereld({ hoogte: (x, z) => y, kust: [[x, z], ...] });              // één keer: het land, voor de zee en voor wat achter een rand of heuvel ligt
   G.kies('bijl', 'b');                                  // andere variant van een geluid; de vaste keuze staat hieronder in KEUZE

   G.klank('bijl', { x, y, z, wie: 3 });                 // wie = nummer of naam van de persoon: die houdt altijd zijn eigen variant; zonder wie wisselt het per slag

   Alles wat een variant heeft (VAR in geluidkeuze.js) is een bestand uit geluid/var/; alleen de gekozen variant wordt geladen.
   Enkel krekels, dwergooruil en bellen worden hier nog berekend. Bronnen en licenties staan in geluid/BRONNEN.md. */
/* DE MIX, vijf regels (Thomas, 23-12-2026: de zee bleef te luid op de klif). Werken enkel met G.blik en G.wereld.
   1 Luisterpunt: hoe LUID iets is, wordt gemeten vanaf een punt tussen de camera en waar je naar kijkt. Dichtbij ligt het bijna bij de activiteit, uitgezoomd dichter bij de camera.
     Van WELKE KANT iets komt, wordt altijd vanaf de camera gerekend, anders klopt het niet met het beeld.
   2 Zee: overal langs de kust, telkens het dichtste stuk. Ze zwakt af met de afstand tot de waterlijn én met de hoogte erboven; bij storm draagt ze verder.
   3 Rand of heuvel ertussen: zachter en doffer. Geldt voor elk geluid.
   4 Dichtbij kijken: wat in beeld bezig is komt naar voor, zee, wind, regen en dieren gaan opzij. Kijk je van dichtbij naar de zee zelf, dan blijft ze.
   5 Van ver: losse handelingen verdwijnen, er blijft een zachte klank van de omgeving.
   Alles verloopt in ongeveer twee seconden. */
import { createMuziek } from './muziek.js';
import { STUK as OPNAME } from './geluiddata.js';
import { VAR, VSTUK } from './geluidkeuze.js';

/* De gekozen variant per geluid; 'a+b' = meerdere, die elkaar afwisselen (een doorlopend geluid vloeit van de ene opname in de andere over).
   a, b, c = gemaakt met Magnific; d, e, f = echte opnames (bij muziek: tragere proeven van Magnific); 'oud' = de eerste versie: een opname, of een klank die hier berekend werd; 'geen' = stil. Bij muziek is 'oud' de muziek die het spel zelf maakt.
   Keuzes van Thomas, 23-12-2026. Wacht nog op zijn oordeel: wind, winter, regen, hardregen, zee, golf, beek (d). Stil tot er een goede opname is: spade, riet, twijg, stenen, boomval, bel. */
export const KEUZE = { donder: 'a+b', donderver: 'oud', bijl: 'a+b+c', klief: 'a+b', hout: 'a+b', paal: 'a+b', zeil: 'a', plons: 'a', riem: 'a', vuur: 'a', ezel: 'b', geiten: 'oud+a', meeuw: 'oud+b', merel: 'b+oud', uil: 'b', krekel: 'a', cicade: 'oud', kiel: 'b', zee: 'd', muziek: 'oud',
  wind: 'd', winter: 'd', regen: 'd', hardregen: 'd', golf: 'd', beek: 'd', spade: 'geen', riet: 'geen', twijg: 'geen', stenen: 'geen', boomval: 'geen', bel: 'geen' };
const REKEN = ['krekel', 'kiel', 'bel', 'uil'];   // hun 'oud' wordt hier ter plaatse berekend
/* geluiden die in hetzelfde bestand zitten als een ander */
const IN = { kraak: 'boomval', val: 'boomval' }, STUK = { ...OPNAME, ...VSTUK };
/* Thomas: wind nooit luider dan de helft van wat hij was. Zachte wind blijft zoals hij was, storm wordt samengedrukt tot .5. */
export const windmaat = w => w < .3 ? w : .3 + (w - .3) * .2 / .7;

const WINDV = 2.2, WINTERV = .28;   // sterkte van de windopnames bij m = 1; nagemeten in de taferelen
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glad = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t); }, R = Math.random, tussen = (a, b) => a + (b - a) * R();
export const LAGEN = ['wind', 'zee', 'beek', 'vogels', 'insecten', 'vee', 'vuur', 'regen', 'donder', 'werk', 'muziek'];
export const JAAR = ['zaai', 'regen', 'bloei', 'groei', 'oogst', 'droog'];
/* per seizoen: blad aan de bomen, en hoeveel merel, dwergooruil, cicade en krekel er te horen zijn */
const LEVEN = { zaai: { blad: .7, merel: .12, uil: 0, cicade: 0, krekel: .35 }, regen: { blad: .25, merel: 0, uil: 0, cicade: 0, krekel: 0 }, bloei: { blad: .6, merel: 1, uil: .5, cicade: 0, krekel: .15 }, groei: { blad: 1, merel: .8, uil: 1, cicade: .15, krekel: .6 }, oogst: { blad: 1, merel: .2, uil: .7, cicade: 1, krekel: 1 }, droog: { blad: .9, merel: 0, uil: .25, cicade: .9, krekel: 1 } };
/* per soort bron: op welke afstand (m) ze half zo sterk is, en bij welke laag ze hoort */
const SOORT = { zee: [45, 'zee'], beek: [14, 'beek'], vuur: [9, 'vuur'], wei: [22, 'vee'], zeil: [14, 'wind'], tent: [12, 'regen'] };

/* iPhone: zonder dit zwijgt het geluid als de stilteschakelaar aan staat */
let stilte = null;
function wekIPhone() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* oudere browser */ }
  if (!stilte) { const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), s = (o, t) => [...t].forEach((c, k) => { b[o + k] = c.charCodeAt(0); }); s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); stilte = document.createElement('audio'); stilte.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); stilte.loop = true; stilte.setAttribute('playsinline', ''); }
  stilte.play().catch(() => {});
}

/* ac: enkel voor de proefopname buiten de klok om (OfflineAudioContext) */
export function maakGeluid({ map = './geluid/', ac: eigen = null, keuze = {} } = {}) {
  const KIES = { ...KEUZE, ...keuze }, kern = n => IN[n] ?? n, soorten = n => String(KIES[kern(n)]).split('+'), naamVan = (n, q, v) => v === 'oud' && OPNAME[q] ? n : v === 'geen' || v === 'oud' && REKEN.includes(q) ? '' : n + '-' + v, vn = (n, v = soorten(n)[0]) => naamVan(n, kern(n), v), best = (n, v = soorten(n)[0]) => naamVan(kern(n), kern(n), v), rekent = n => KIES[n] === 'oud';
  let ac = null, k = null, klaar = null, wekker = 0, hard = 1;
  const S = { seizoen: 'droog', naar: null, t: 0, uur: 15, wind: .2, regen: 0, sneeuw: 0, bos: .5, plek: { zee: .5, dorp: .5 }, welzijn: .6 }, aan = Object.fromEntries(LAGEN.map(n => [n, true])), oor = [0, 0, 0, 1, 0], bronnen = new Map(), volg = {}, land = { hoogte: null, kust: null };
  /* M = stand van de mix: lp luisterpunt, punt waar je naar kijkt; dicht, ver, druk (er gebeurt iets in beeld), zeeNabij: telkens 0 tot 1 */
  const M = { aan: false, lp: [0, 0, 0], punt: [0, 0, 0], d: 30, dicht: 0, ver: 0, druk: 0, zeeNabij: 0, laatst: -99, kust: null };

  /* ---------- opbouw: pas na de eerste tik van de speler ---------- */
  function bouw() {
    ac = eigen ?? new (window.AudioContext || window.webkitAudioContext)();
    const G = (v = 0, naar) => { const g = ac.createGain(); g.gain.value = v; if (naar) g.connect(naar); return g; }, F = (type, f, q = .7, naar) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (naar) b.connect(naar); return b; };
    const rem = ac.createDynamicsCompressor(); rem.threshold.value = -14; rem.ratio.value = 4; rem.attack.value = .004; rem.release.value = .3;
    /* plafond: wat dan nog te luid is, wordt zacht afgerond in plaats van te kraken */
    const plafond = ac.createWaveShaper(); plafond.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 512 - 1, a = Math.abs(x); return Math.sign(x) * (a < .55 ? a : .55 + .37 * Math.tanh((a - .55) / .37)); }); rem.connect(plafond).connect(ac.destination);
    /* bed = alles wat doorloopt; het wijkt even opzij voor een klap (donder, vallende boom), anders verdrinkt die in regen en wind */
    const uit = G(hard, rem), bed = G(1, uit), laag = {}, mix = {}; for (const n of LAGEN) laag[n] = G(aan[n] ? 1 : 0, mix[n] = G(1, /wind|zee|beek|regen/.test(n) ? bed : uit));
    /* galm van een vallei: weinig, laat en dof */
    const galm = ac.createConvolver(), sr = ac.sampleRate; { const n = Math.floor(sr * 2.6), b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += ((R() * 2 - 1) - l) * (.5 - .4 * i / n); d[i] = l * Math.pow(1 - i / n, 3) * Math.min(1, i / (sr * .03)); } } galm.buffer = b; } const galmUit = G(.5, uit); galm.connect(galmUit);
    /* roze ruis, links en rechts verschillend, zodat wind en regen breed klinken; het eind loopt over in het begin */
    const lus = (sec, vul) => { const n = Math.floor(sr * sec), x = Math.floor(sr * .5), b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const t = new Float32Array(n + x); vul(t); const d = b.getChannelData(c); d.set(t.subarray(0, n)); for (let i = 0; i < x; i++) { const w = i / x; d[i] = t[i] * Math.sqrt(w) + t[n + i] * Math.sqrt(1 - w); } } return b; };
    const ruis = lus(7, d => { let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; a = .99765 * a + w * .099; b = .963 * b + w * .2965; c = .57 * c + w * 1.0527; d[i] = (a + b + c + w * .1848) * .11; } });
    const speel = (buf, naar, tempo = 1) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = tempo; s.connect(naar); s.start(0, R() * buf.duration); return s; };
    /* opnames: blad = wind in de bomen, kaal = winter; regen zacht en hard lopen in elkaar over */
    const weer = { wind: G(0, laag.wind), winter: G(0, laag.wind), regen: G(0, laag.regen), hardregen: G(0, laag.regen) };
    /* boomkrekels: drie zuivere tonen met elk een eigen ritme */
    const krekels = [[2790, 41, 1.13, -.7], [2930, 47, .87, .5], [3080, 38, .71, .1]].map(([f, tril, tempo, p]) => { const g = G(0), a = G(.5, g), o = ac.createOscillator(), l = ac.createOscillator(), lg = G(.5, a.gain), pn = ac.createStereoPanner(); o.frequency.value = f; l.frequency.value = tril; l.connect(lg); o.connect(a); pn.pan.value = p; g.connect(pn).connect(laag.insecten); o.start(); l.start(); return { g, tempo, f: R() * 9 }; });
    const cicade = { g: G(0, laag.insecten) }, krekelG = G(0, laag.insecten); const muz = G(1, laag.muziek);
    k = { G, F, uit, bed, laag, mix, galm, galmUit, ruis, speel, weer, krekels, krekelG, muz, cicade, opname: {}, muziek: createMuziek({ ac, out: muz, rev: galm, noise: ruis }) };
  }
  /* opnames: één voor één, elk geluid speelt zodra het binnen is. Lukt er een niet, dan ontbreekt alleen dat geluid. */
  async function haal(n) { if (!n || k.opname[n]) return; try { const r = await fetch(map + (n in OPNAME ? '' : 'var/') + n + '.mp3'); if (!r.ok) throw new Error(r.status); k.opname[n] = await ac.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('geluid ontbreekt:', n, e); } }
  const laad = () => Promise.all(Object.keys(VAR).filter(n => n !== 'muziek').flatMap(n => soorten(n).map(v => best(n, v))).map(haal));
  /* een opname eindeloos: twee spelers die telkens in elkaar overvloeien, dus geen hoorbare naad */
  function draai(kiesOpname, naar, tempo = 1) { const x = 2.5; let volgende = 0, n = null; const los = []; return { stap(t) { if (t < volgende - .5) return; n = kiesOpname(); const b = k.opname[n], L = b.duration / tempo - x - .1, s = ac.createBufferSource(), g = k.G(0, naar), t0 = Math.max(t, volgende), eerst = !volgende, o = eerst ? R() * (b.duration - 3 * x * tempo) : 0, l = L - o / tempo; s.buffer = b; s.playbackRate.value = tempo; s.connect(g); const c = Float32Array.from({ length: 17 }, (_, i) => Math.sin(i / 16 * Math.PI / 2)); g.gain.setValueAtTime(0, t0); g.gain.setValueCurveAtTime(c, t0 + .001, x); g.gain.setValueCurveAtTime(c.slice().reverse(), t0 + Math.max(l, x + .01), x); s.start(t0, o); s.stop(t0 + Math.max(l, x + .01) + x + .05); volgende = t0 + Math.max(l, x + .01); los.push(s); if (los.length > 3) los.shift(); }, get n() { return n; }, stop() { for (const s of los) try { s.stop(); } catch { /* al gestopt */ } } }; }

  /* zelfde, maar wisselt van opname zodra een andere variant gekozen is; met meerdere gekozen varianten vloeit de ene in de andere over. Doet niets zolang er geen opname is. */
  const lusVan = (naam, naar, tempo) => { let d = null; const er = () => soorten(naam).map(v => best(naam, v)).filter(n => k.opname[n]); return { stap(t) { const L = er(); if (d?.n && !L.includes(d.n)) { d.stop(); d = null; } if (!L.length) return false; (d ??= draai(() => { const M = er(), N = M.filter(n => n !== d?.n), Q = N.length ? N : M; return Q[Math.floor(R() * Q.length)]; }, naar, tempo)).stap(t); return true; }, stop() { d?.stop(); } }; };

  /* ---------- ruimte: hoe sterk, hoe dof en van welke kant ---------- */
  /* ligt er land tussen het luisterpunt en (x, y, z)? 0 = vrij zicht, 1 = helemaal erachter */
  function schaduw(x, y, z) { if (!M.aan || !land.hoogte) return 0; const [a, b, c] = M.lp, d = Math.hypot(x - a, z - c); if (d < 6) return 0; let over = 0; const n = Math.min(14, 3 + Math.ceil(d / 6)); for (let i = 1; i < n; i++) { const q = i / n; over = Math.max(over, land.hoogte(a + (x - a) * q, c + (z - c) * q) - (b + (y - b) * q)); } return glad(0, 2.5, over); }
  function plaats(o, half) {
    if (o?.x == null) return { v: 1, dof: 1, pan: o?.pan ?? 0, d: 0 };
    const dx = o.x - oor[0], dz = o.z - oor[2], y = o.y ?? oor[1], dc = Math.hypot(dx, y - oor[1], dz) || .01, d = M.aan ? Math.hypot(o.x - M.lp[0], y - M.lp[1], o.z - M.lp[2]) : dc, weg = schaduw(o.x, y + 1, o.z);
    return { v: (1 - .55 * weg) / (1 + (d / half) ** 2) ** .75, dof: Math.exp(-d / 160) * (1 - .35 * S.sneeuw) * (1 - .6 * weg), pan: klem((dx * oor[3] + dz * oor[4]) / dc * Math.min(1, dc / 6), -1, 1) * .8, d };
  }
  /* de zee op één plek van de kust: ver van het water en hoog erboven wordt ze zacht (regel 2) */
  function plaatsZee(o) { if (!M.aan) return plaats(o, SOORT.zee[0]); const p = plaats({ ...o, y: 0 }, 1), zwaar = 1 + .6 * glad(.4, 1, S.wind), opZee = land.hoogte && land.hoogte(M.lp[0], M.lp[2]) < 0, dh = opZee ? 0 : Math.hypot(o.x - M.lp[0], o.z - M.lp[2]), h = klem(M.lp[1] - 2, 0, 40), weg = opZee ? 0 : schaduw(o.x, 1, o.z); return { ...p, v: Math.max(.07 * M.ver, Math.exp(-h / (17 * zwaar)) * (1 - .55 * weg) / (1 + (dh / (20 * zwaar)) ** 2) ** .75), dof: Math.exp(-(dh + h) / 160) * (1 - .6 * weg), d: dh }; }
  /* hoe hard iets meetelt in de mix: bij het kijkpunt naar voor, ernaast opzij, van ver weg (regels 4 en 5) */
  const nadruk = (o, laag) => { if (!M.aan || o?.x == null || laag === 'donder' || laag === 'zee') return 1; const bij = 1 - glad(8, 20, Math.hypot(o.x - M.punt[0], o.z - M.punt[2])); return (1 + .35 * M.dicht * bij) * (1 - .45 * M.dicht * (1 - bij)) * (1 - .85 * M.ver); };
  function mixen(t) {
    if (!M.aan) return; const dt = klem(t - (M.t ?? t - 9), 0, 9); M.t = t; const e = 1 - Math.exp(-dt / .8), [cx, cy, cz] = oor, P = M.doel, d = Math.hypot(P[0] - cx, P[1] - cy, P[2] - cz), f = .82 - .45 * glad(40, 200, d), L = [0, 1, 2].map(i => oor[i] + (P[i] - oor[i]) * f); if (land.hoogte) L[1] = Math.max(L[1], Math.max(0, land.hoogte(L[0], L[2])) + 1.6);
    for (let i = 0; i < 3; i++) { M.lp[i] += (L[i] - M.lp[i]) * e; M.punt[i] += (P[i] - M.punt[i]) * e; } M.dicht += (1 - glad(16, 62, d) - M.dicht) * e; M.ver += (glad(95, 220, d) - M.ver) * e;
    let bezig = t - M.laatst < 5 ? 1 : 0; for (const b of bronnen.values()) if (b.soort !== 'zee' && (b.v ?? 1) > .1 && Math.hypot(b.x - M.punt[0], b.z - M.punt[2]) < 12) bezig = Math.max(bezig, .6); M.druk += (bezig - M.druk) * (1 - Math.exp(-dt / 1.3));
    if (land.kust) { let best = 1e9, zn = 1e9; for (const q of land.kust) { const a = (q[0] - M.lp[0]) ** 2 + (q[1] - M.lp[2]) ** 2, b = (q[0] - M.punt[0]) ** 2 + (q[1] - M.punt[2]) ** 2; if (a < best) { best = a; M.kust = q; } if (b < zn) zn = b; } M.zeeNabij += ((land.hoogte?.(M.punt[0], M.punt[2]) < 0 ? 1 : 1 - glad(6, 18, Math.sqrt(zn))) - M.zeeNabij) * e; }
    const naar = M.dicht * (.4 + .6 * M.druk), X = { zee: (1 - .6 * naar * (1 - .7 * M.zeeNabij)) * (1 - .3 * M.ver), wind: 1 - .5 * naar, regen: 1 - .3 * naar, insecten: 1 - .4 * naar, vogels: 1 - .4 * naar, beek: 1 }; for (const n in X) zacht(k.mix[n].gain, X[n], t, .4);
  }
  /* één los geluid: naar een laag, met afstand, richting en een beetje galm */
  function punt(laag, o, half, v = 1, nat = .25) { const p = laag === 'zee' ? plaatsZee(o) : plaats(o, half), g = k.G(v * p.v * (o?.v ?? 1) * nadruk(o, laag), null), f = k.F('lowpass', 300 + 15000 * p.dof ** 2, .4), pn = ac.createStereoPanner(); pn.pan.value = p.pan; g.connect(f).connect(pn).connect(k.laag[laag]); const z = k.G(nat * Math.min(1, .3 + p.d / 60), k.galm); pn.connect(z); return aan[laag] && g.gain.value > .0015 ? g : null; }
  /* welke variant klinkt er: een persoon houdt zijn eigen, anders telkens een andere dan daarnet */
  const vorigStuk = {}, vorigSoort = {};
  const soort = (n, wie) => { const L = soorten(n).filter(v => k.opname[best(n, v)]); if (L.length < 2) return L[0] ?? 'geen'; if (wie != null) { let h = 7; for (const c of String(wie)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return L[h % L.length]; } const M = L.filter(v => v !== vorigSoort[n]); return vorigSoort[n] = M[Math.floor(R() * M.length)]; };
  const stukje = (n, naar, t, { i, tempo = 1, v = 1, op = .008, af = .12, wie } = {}) => { const q = soort(n, wie), b = k.opname[best(n, q)], sleutel = vn(n, q), L = STUK[sleutel]; if (!b || !naar || !L?.length) return 0; i ??= Math.floor(R() * L.length); if (L.length > 1 && i === vorigStuk[sleutel]) i = (i + 1) % L.length; vorigStuk[sleutel] = i;   // nooit twee keer dezelfde slag na elkaar
    const [o, d] = L[i], l = d / tempo, s = ac.createBufferSource(), g = k.G(0, naar); s.buffer = b; s.playbackRate.value = tempo; s.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + op); g.gain.setValueAtTime(v, t + Math.max(op, l - af)); g.gain.linearRampToValueAtTime(0, t + l); s.start(t, o, d); return l; };
  const tik = (naar, t, type, f, q, v, duur, op = .003) => { if (!naar) return; const s = ac.createBufferSource(), b = k.F(type, f, q), g = k.G(0, naar); s.buffer = k.ruis; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + op); g.gain.exponentialRampToValueAtTime(.0004, t + op + duur); s.connect(b).connect(g); s.start(t, R() * 6); s.stop(t + op + duur + .02); return b; };
  const toon = (naar, t, f0, f1, v, duur, type = 'sine') => { if (!naar) return; const o = ac.createOscillator(), g = k.G(0, naar); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + duur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.0004, t + duur); o.connect(g); o.start(t); o.stop(t + duur + .02); };

  /* ---------- losse geluiden bij wat je ziet gebeuren ---------- */
  const wijk = (t, diep, duur) => { const p = k.bed.gain; p.cancelScheduledValues(t); p.setTargetAtTime(diep, t, .03); p.setTargetAtTime(1, t + duur, 1.2); };
  /* een handeling: één slag uit de gekozen opname, telkens een beetje anders van toon en kracht */
  const slag = (naam, v, spreiding = .06, o) => (n, t, wie) => stukje(naam, n, t, { tempo: tussen(1 - spreiding, 1 + spreiding), v: v * tussen(.8, 1), wie, ...o });
  const KLANK = {
    bijl: [34, slag('bijl', .8)], klief: [34, slag('klief', .9)], paal: [30, slag('paal', .9)], hout: [16, slag('hout', .6, .1)], stenen: [18, slag('stenen', .7, .1)], spade: [18, slag('spade', .7)],
    riet: [14, slag('riet', .5, .08, { op: .06, af: .3 })], twijg: [14, slag('twijg', .6, .08, { op: .04, af: .3 })], riem: [22, slag('riem', .7, .06, { op: .1, af: .4 })], plons: [20, slag('plons', .8, .08, { op: .02, af: .2 })],
    kraak: [60, (n, t) => { wijk(t, .6, 2); stukje('kraak', n, t, { v: 1.1, op: .05, af: .6 }); }],
    val: [90, (n, t) => { wijk(t, .4, 1); stukje('val', n, t, { v: 1.5, op: .03, af: 1 }); }],
    zeillos: [40, (n, t) => { const b = k.opname[best('zeil')]; if (!b || !n) return; const s = ac.createBufferSource(), g = k.G(0, n); s.buffer = b; s.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(2.2, t + .04); g.gain.setTargetAtTime(0, t + .7, .4); s.start(t, R() * (b.duration - 3), 2.6); }],
    kiel: [34, (n, t) => { if (!rekent('kiel')) return void stukje('kiel', n, t, { v: .9, af: .5 }); for (let j = 0; j < 26; j++) tik(n, t + j * .05 + R() * .04, 'bandpass', tussen(700, 2600), 1.5, tussen(.25, .8) * (1 - j / 34), .05, .004); tik(n, t, 'lowpass', 220, .7, 2, 1.1, .08); for (const [r, a] of [[1, 1], [2.42, .55], [3.9, .3]]) toon(n, t + 1.2, 110 * r, 107 * r, .4 * a, .25 / Math.sqrt(r)); }],
    geit: [26, (n, t) => stukje('geiten', n, t, { tempo: tussen(.94, 1.08), v: .9 }), 'vee'],
    ezel: [45, (n, t) => stukje('ezel', n, t, { v: .6, af: .5 }), 'vee'],
    meeuw: [60, (n, t) => stukje('meeuw', n, t, { v: .8 }), 'vogels'],
    bel: [20, (n, t) => bel(n, t, tussen(620, 980)), 'vee'],
  };
  const bel = (n, t, f, v = .1) => { if (!rekent('bel')) return void stukje('bel', n, t, { v: v * 6, tempo: f / 800, af: .4 }); for (const [r, a, d] of [[1, 1, .5], [1.51, .6, .35], [2.27, .45, .22], [3.4, .25, .12]]) toon(n, t, f * r, f * r * .997, v * a, d); tik(n, t, 'bandpass', f * 3, 2, v * .8, .02, .001); };
  function klank(naam, o = {}) { if (!k || !loopt()) return; const q = KLANK[naam]; if (!q) return console.warn('onbekend geluid:', naam); if (M.aan && !q[2] && o.x != null && Math.hypot(o.x - M.punt[0], o.z - M.punt[2]) < 15) M.laatst = nu(); const n = punt(q[2] ?? 'werk', o, q[0]); if (n) q[1](n, nu() + (o.over ?? 0) + .01, o.wie); }
  /* golf op kiezel: de opname begint net voor het breken en eindigt met het water dat tussen de stenen terugloopt */
  function golf(o = {}) { if (!k || !loopt() || !best('golf')) return; volg.golf = nu(); const v = o.v ?? .5, n = punt('zee', { ...o, v: 1 }, 40, .3 + .9 * v, .1); if (n) stukje('golf', n, nu() + .02, { tempo: tussen(.92, 1.08) * (1.08 - .16 * v), v: .55, op: .7, af: 1.4 }); }
  /* geluid legt 340 m per seconde af: eerst het licht, dan de klap; hoe verder, hoe doffer en langer */
  function donder(afstand = 1500, o = {}) { if (!k || !loopt()) return; const t = nu() + (o.meteen ? 0 : afstand / 340) + .02, dichtbij = afstand < 1100; wijk(t, dichtbij ? .35 : .65, dichtbij ? 1.4 : 2.5); const n = k.F('lowpass', klem(9e6 / afstand / afstand * 900, 220, 9000), .4), g = k.G(klem(1.25 - afstand / 4200, .22, 1.15), k.laag.donder), pn = ac.createStereoPanner(); pn.pan.value = o.pan ?? tussen(-.5, .5); n.connect(pn).connect(g); g.connect(k.G(.5, k.galm)); stukje(dichtbij && soorten('donder').some(v => k.opname[best('donder', v)]) ? 'donder' : 'donderver', n, t, { v: dichtbij ? .75 : 1, tempo: tussen(dichtbij ? .94 : .86, 1.02), op: .004, af: 1.5 }); }

  /* ---------- enkele keren per seconde: alles bijsturen ---------- */
  const nu = () => volg.nu ?? ac.currentTime, loopt = () => !!eigen || ac.state === 'running';
  const zacht = (p, v, t, s = .5) => p.setTargetAtTime(v, t, s);
  const keer = (n, t, min, max) => { if (volg[n] == null) { volg[n] = t + R() * Math.min(max, 12); return false; } if (t < volg[n]) return false; volg[n] = t + tussen(min, max); return true; };
  function stap(t0) {
    if (!k) return; if (t0 != null) volg.nu = t0; else if (ac.state !== 'running') return; const t = nu();
    const A = LEVEN[S.seizoen], B = LEVEN[S.naar ?? S.seizoen], L = n => A[n] + (B[n] - A[n]) * S.t, u = S.uur, dag = glad(5.2, 7, u) * (1 - glad(19.5, 21, u)), nacht = 1 - dag, w = klem(S.wind), r = klem(S.regen), hoog = glad(60, 260, (M.aan ? M.lp[1] : oor[1]) - (S.grond ?? 0)), stil = (1 - glad(.03, .25, r)) * (1 - glad(.45, .8, w));
    mixen(t);
    /* wind: de vlagen komen van wie S.wind zet; bij zachte wind ademt hij hier traag. m = hoe luid, nooit boven .5 */
    const adem = .72 + .28 * Math.sin(t * .31 + 1.7 * Math.sin(t * .083)), m = windmaat(w) * (w < .5 ? adem : .9 + .1 * adem), V = k.weer, kaal = klem(Math.max(S.sneeuw, (.5 - L('blad')) * 3));
    zacht(V.wind.gain, WINDV * m ** 1.35 * (1 - kaal) * (.5 + .5 * S.bos) * (1 - .3 * hoog), t); zacht(V.winter.gain, WINTERV * m * kaal, t); k.lus ??= Object.fromEntries(Object.keys(V).map(n => [n, lusVan(n, V[n])])); if (kaal < 1) k.lus.wind.stap(t); if (kaal > 0) k.lus.winter.stap(t);
    const hard2 = glad(.35, .8, r); zacht(V.regen.gain, .6 * r ** .7 * (1 - hard2) * (1 - .4 * hoog), t, .8); zacht(V.hardregen.gain, .75 * r * hard2 * (1 - .4 * hoog), t, .8); if (r > .01) { k.lus.regen.stap(t); if (r > .3) k.lus.hardregen.stap(t); }
    const zon = dag * stil; zacht(k.cicade.g.gain, .26 * L('cicade') * zon * glad(9, 11, u) * (1 - glad(18, 19.5, u)) * (.3 + .7 * S.bos) * (.7 + .3 * Math.sin(t * .21)) * (1 - .7 * hoog), t, 1.5); if (k.cicade.g.gain.value > .0005 || L('cicade') * zon > .05) (k.speelCicade ??= lusVan('cicade', k.cicade.g)).stap(t);
    for (const c of k.krekels) zacht(c.g.gain, (rekent('krekel') ? .026 : 0) * L('krekel') * nacht * stil * (1 - .8 * hoog) * (Math.sin(t * c.tempo * 3.6 + c.f) > -.2 ? 1 : 0) * (.6 + .4 * Math.sin(t * .13 + c.f)), t, .05);
    const nachtkoor = L('krekel') * nacht * stil * (1 - .8 * hoog); zacht(k.krekelG.gain, .07 * nachtkoor, t, 1); if (nachtkoor > .02) (k.speelKrekel ??= lusVan('krekel', k.krekelG)).stap(t);
    /* vogels: de merel vooral vroeg en laat, de dwergooruil 's nachts, elk een tijdje op dezelfde plek */
    const zang = L('merel') * stil * (glad(4.6, 5.6, u) * (1 - glad(8, 11, u)) + .22 * dag + glad(17.5, 19, u) * (1 - glad(20.4, 21.2, u))); if (zang > .03 && keer('merel', t, 5, 9 + 14 / Math.max(.2, zang))) { if (!(volg.merelTot > t)) { volg.merelTot = t + tussen(30, 80); volg.merelP = { pan: tussen(-.8, .8), v: tussen(.35, .9) }; } stukje('merel', punt('vogels', volg.merelP, 1, .3, .8), t + .02, { tempo: tussen(.97, 1.03) }); }
    const uil = L('uil') * nacht * stil; if (uil > .05) { if (!(volg.uilTot > t) && keer('uilrust', t, 25, 90)) { volg.uilTot = t + tussen(25, 70); volg.uilP = { pan: tussen(-.8, .8), f: tussen(1180, 1330), v: tussen(.4, 1) }; } if (volg.uilTot > t && keer('uil', t, 2.5, 2.9)) { const p = volg.uilP, n = punt('vogels', p, 1, 1, rekent('uil') ? 1.4 : .5); if (!rekent('uil')) stukje('uil', n, t + .03, { v: .22 }); else if (n) { const t = nu() + .03, o = ac.createOscillator(), g = k.G(0, n); o.frequency.setValueAtTime(p.f * 1.03, t); o.frequency.linearRampToValueAtTime(p.f * .97, t + .22); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .05); g.gain.setValueAtTime(.08, t + .13); g.gain.linearRampToValueAtTime(0, t + .24); o.connect(g); o.start(t); o.stop(t + .26); } } }
    /* bronnen op hun plek */
    let zee = 0; for (const [naam, b] of bronnen) { const [half, laag] = SOORT[b.soort], p = b.soort === 'zee' ? plaatsZee(M.aan && M.kust ? { x: M.kust[0], z: M.kust[1] } : b) : plaats(b, b.half ?? half), v = p.v * (b.v ?? 1) * nadruk(b, laag); b.k ??= maakBron(b, laag); zacht(b.k.g.gain, v, t, .3); zacht(b.k.f.frequency, 300 + 15000 * p.dof ** 2, t, .3); zacht(b.k.p.pan, p.pan * (b.soort === 'zee' ? .5 : 1), t, .3); b.k.stap?.(t, v, w, r, p); if (b.soort === 'zee') zee = Math.max(zee, v); if (b.weg && t > b.weg) { b.k.stop(); bronnen.delete(naam); } }
    if (zee > .08 && dag > .3 && w < .75 && r < .3 && keer('meeuw', t, 25, 90)) klank('meeuw', { pan: tussen(-.8, .8), v: .35 * Math.sqrt(zee) * tussen(.4, 1) });
    if (t - (volg.muz ?? -1) > .24) { volg.muz = t; const weer = w > .6 && r > .2 ? 'storm' : r > .12 ? 'regen' : S.sneeuw > .5 && S.seizoen === 'regen' ? 'bewolkt' : 'helder', i = JAAR.indexOf(S.seizoen); k.muziek.stemming({ welzijn: S.welzijn, spanning: w > .6 ? .6 : .2 }); const eigenLied = KIES.muziek !== 'oud'; lied(); k.muziek.tick({ aan: aan.muziek && !eigenLied, uur: u, seizoen: [2, 3, 0, 0, 1, 1][i], zes: i, zesF: S.t * 8, weer, place: S.plek }, t); }
  }
  function maakBron(b, laag) {
    const g = k.G(0), f = k.F('lowpass', 9000, .4), p = ac.createStereoPanner(), los = []; g.connect(f).connect(p).connect(k.laag[laag]); const uit = { g, f, p, stop() { for (const s of los) s.stop(); p.disconnect(); } }, lus = (n, naar, tempo) => { const d = lusVan(n, naar, tempo); los.push(d); return t => d.stap(t); };
    if (b.soort === 'zee') { const rust = k.G(1, g), zwaarF = k.F('lowpass', 900, .5), zwaar = k.G(0, g), gr = k.G(0, g); zwaarF.connect(zwaar); los.push(k.speel(k.ruis, k.F('lowpass', 240, .6, gr))); const a = lus('zee', rust, 1), c = lus('zee', zwaarF, .62); uit.stap = (t, v, w) => { if (v < .004) return; a(t); const z = glad(.3, .95, w); if (z > .01) c(t); const mee = t - (volg.golf ?? -99) < 14; zacht(rust.gain, (mee ? .3 : .6) * (.55 + .8 * w), t); zacht(zwaar.gain, 1.3 * z, t); zacht(gr.gain, .08 + .9 * z * (.7 + .3 * Math.sin(t * .8)), t); }; }
    else if (b.soort === 'beek') { const s = k.G(0, g), a = lus('beek', s); uit.stap = (t, v) => { if (v < .01) return; a(t); zacht(s.gain, .5 + .9 * (b.stroom ?? .5), t); }; }
    else if (b.soort === 'vuur') { const a = lus('vuur', g, 1), gl = k.G(.22, g); los.push(k.speel(k.ruis, k.F('lowpass', 260, .5, gl), .7)); uit.stap = (t, v, w) => { if (v < .004) return; a(t); zacht(gl.gain, .16 + .3 * w + .07 * Math.sin(t * 5.3) * Math.sin(t * 1.9), t, .1); }; }
    else if (b.soort === 'wei') { const rij = [710, 790, 905]; uit.stap = (t, v, w, r) => { if (v < .02) return; const o = { x: b.x + tussen(-5, 5), y: b.y, z: b.z + tussen(-5, 5) }, druk = 1 + 3 * (b.onrust ?? 0), wakker = u => glad(5, 7, u) * (1 - glad(20, 22, u)); const l = .12 + .88 * wakker(S.uur); if (keer('blaat' + b.naam, t, 14 / druk, 70 / druk / l)) klank('geit', { ...o, v: (b.v ?? 1) * tussen(.4, 1) }); if (keer('bel' + b.naam, t, .5 / druk, 5 / druk / l)) { const n = punt('vee', o, 20, (b.v ?? 1) * tussen(.3, 1)), f = rij[Math.floor(R() * 3)]; for (let j = 0, m = 1 + R() * 3; j < m; j++) bel(n, t + .01 + j * tussen(.12, .3), f, .05 * tussen(.4, 1)); } }; }
    else if (b.soort === 'zeil') { const s = k.G(0, g), a = lus('zeil', s); uit.stap = (t, v, w) => { if (v < .02 || w < .22) { zacht(s.gain, 0, t); return; } a(t); zacht(s.gain, 1.1 * windmaat(w) * glad(.2, .6, w) * (.75 + .25 * Math.sin(t * 1.3 + 2 * Math.sin(t * .47))), t, .2); }; }
    /* onder een zeil hoor je dezelfde regen, iets gedempt */
    else if (b.soort === 'tent') { const s = k.G(0, k.F('lowpass', 2600, .4, g)), a = lus('regen', s); uit.stap = (t, v, w, r) => { if (v < .02 || r < .01) { zacht(s.gain, 0, t); return; } a(t); zacht(s.gain, .5 * r, t, .8); }; }
    return uit;
  }

  /* een vast muziekstuk (variant a, b, c) in plaats van de muziek die het spel zelf maakt; het loopt als stroom binnen, dus zonder lang laden */
  let liedEl = null, liedG = null; function lied() { if (eigen) return; const n = KIES.muziek === 'oud' ? null : KIES.muziek; if (liedEl && liedEl.dataset.n !== n) { liedEl.pause(); liedG.disconnect(); liedEl = null; } if (!n || n === 'geen') return; if (!liedEl) { liedEl = document.createElement('audio'); liedEl.dataset.n = n; liedEl.src = map + 'var/muziek-' + n + '.mp3'; liedEl.loop = true; liedG = k.G(0, k.laag.muziek); ac.createMediaElementSource(liedEl).connect(liedG); liedG.gain.setTargetAtTime(.45, nu(), 2); } if (aan.muziek && liedEl.paused) liedEl.play().catch(() => {}); if (!aan.muziek) liedEl.pause(); }
  const zichtbaar = () => { if (!ac || !volg.speelt) return; if (document.hidden) { ac.suspend(); stilte?.pause(); liedEl?.pause(); } else { ac.resume(); wekIPhone(); } };
  return {
    S, LAGEN, KLANKEN: Object.keys(KLANK), get keuze() { return { ...KIES }; },
    /* andere variant van een geluid ('geen' = stil); geeft een belofte zodra ze geladen is */
    async kies(n, v) { if (!VAR[n]) return console.warn('geen varianten van', n); KIES[n] = v; if (k && n !== 'muziek') await Promise.all(soorten(n).map(v => haal(best(n, v)))); },
    /* start en hervat; geeft true zodra er geluid is. De opnames laden intussen, wind en regen klinken meteen. */
    async start() { if (!eigen) wekIPhone(); if (!k) { bouw(); klaar = laad(); if (!eigen) document.addEventListener('visibilitychange', zichtbaar); } if (eigen) { await klaar; return true; } volg.speelt = true; await ac.resume(); if (!wekker) wekker = setInterval(stap, 90); return ac.state === 'running'; },
    async stop() { volg.speelt = false; clearInterval(wekker); wekker = 0; stilte?.pause(); liedEl?.pause(); await ac?.suspend(); },
    get speelt() { return !!volg.speelt; }, get geladen() { return klaar; }, get muziek() { return k?.muziek; }, get context() { return ac; },
    zet(o) { Object.assign(S, o); }, oor(x, y, z, rx = 1, rz = 0) { const l = Math.hypot(rx, rz) || 1; oor[0] = x; oor[1] = y; oor[2] = z; oor[3] = rx / l; oor[4] = rz / l; },
    blik({ cam, punt: q, rechts = [1, 0] }) { this.oor(cam.x, cam.y, cam.z, ...rechts); M.doel = [q.x, q.y, q.z]; if (!M.aan) { M.aan = true; M.t = null; } }, wereld(o) { Object.assign(land, o); }, get mix() { return M; },
    bron(naam, o) { const b = bronnen.get(naam); if (!o) { if (b) { b.v = 0; b.weg = k ? nu() + 2 : 0; if (!b.k) bronnen.delete(naam); } } else if (b) Object.assign(b, o, { weg: 0 }); else if (SOORT[o.soort]) bronnen.set(naam, { v: 1, ...o, naam }); else console.warn('onbekende bron:', o.soort); },
    laag(n, v) { aan[n] = !!v; if (k) zacht(k.laag[n].gain, v === true ? 1 : +v, nu(), .3); }, volume(v) { hard = v; if (k) zacht(k.uit.gain, v, nu(), .15); },
    klank, golf, donder, stap, gebeurtenis: (n, o) => k?.muziek.cue(n, o),
  };
}
