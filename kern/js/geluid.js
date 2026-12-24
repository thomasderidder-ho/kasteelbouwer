/* Kern: het geluid van jaar 1, als los onderdeel. Kent geen three.js en geen spelregels: wie het gebruikt, zegt waar het oor is, waar iets klinkt en wat voor weer het is.

   const G = maakGeluid({ map: './geluid/' });
   knop.onclick = () => G.start();                       // browsers laten geluid pas toe na een tik van de speler
   G.oor(cam.x, cam.y, cam.z, rechts.x, rechts.z);       // elk beeld of enkele keren per seconde; rechts = de rechterkant van het beeld
   G.zet({ seizoen: 'droog', uur: 15, wind: .2, regen: 0, sneeuw: 0, bos: .5 });
   G.bron('vuur', { soort: 'vuur', x, y, z, v: 1 });     // zelfde naam opnieuw = verplaatsen; v: 0 = uit; G.bron('vuur', null) = weg
   G.klank('bijl', { x, y, z, v: 1 });                   // één geluid, op het ogenblik dat je het ziet
   G.golf({ x, z, v });                                  // een golf die op het strand breekt; roep dit op samen met het beeld
   G.donder(900);                                        // bliksem op 900 m: de klap komt vanzelf later

   G.blik({ cam: { x, y, z }, punt: { x, y, z }, rechts: [rx, rz], volg: 3 });   // in plaats van G.oor: waar de camera staat, waar ze naar kijkt en wie je eventueel volgt (zelfde wie als bij klank)
   G.wereld({ hoogte: (x, z) => y, kust: [[x, z], ...] });              // één keer: het land, voor de zee en voor wat achter een rand of heuvel ligt
   G.kies('bijl', 'b');                                  // andere variant van een geluid; de vaste keuze staat hieronder in KEUZE

   G.klank('bijl', { x, y, z, wie: 3 });                 // wie = nummer of naam van de persoon: die houdt altijd zijn eigen variant; zonder wie wisselt het per slag

   Alles wat een variant heeft (VAR in geluidkeuze.js) is een bestand uit geluid/var/; alleen de gekozen variant wordt geladen.
   Hoe laat het is: G.zet({ uur, op, onder }) in zonnetijd (op, onder = zonsopgang en zonsondergang; zonder gelden die van het seizoen). Toestel: maakGeluid({ niveau: 'vol' }) of G.niveau('licht').
   Bronnen en licenties staan in geluid/BRONNEN.md. */
/* DE MIX (Thomas, 23 en 24-12-2026: vooral horen wat past bij waar je naar kijkt en waar je mee bezig bent, de rest wordt omgeving). Werkt enkel met G.blik en G.wereld.
   1 Eerst alles even luid: STERKTE zegt hoe luid elk bestand is, PEIL hoe luid het in het spel hoort te zijn.
   2 Luisterpunt: hoe LUID iets is, wordt gemeten vanaf een punt tussen de camera en waar je naar kijkt. Van WELKE KANT het komt, altijd vanaf de camera, anders klopt het niet met het beeld.
   3 Aandacht: wat bij het kijkpunt gebeurt, of wat de gevolgde persoon doet, staat vooraan. Wat ernaast of buiten beeld ligt, wordt zachter en doffer; hoe dichter je kijkt, hoe sterker dat verschil.
   4 Zee, wind, regen en dieren zijn het bed. Ze wijken als er in beeld iets gebeurt; kijk je naar de zee zelf, dan blijft ze. De zee zwakt af met afstand én hoogte; land ertussen dempt elk geluid.
   5 Van ver: losse handelingen verdwijnen, landschap en weer blijven.
   6 Donder en een vallende boom (OVERHEERST) ontsnappen aan 3, 4 en 5: enkel hun eigen afstand telt, en het bed wijkt er even voor.
   7 Niveaus van detail: dichtbij klinkt elke handeling apart, verder samen in één doffe laag, ver enkel de omgeving. Per toestel een grens op het aantal losse geluiden (3 van dezelfde soort; het zwakste valt weg) en op het geheugen.
   8 Elk seizoen heeft zijn eigen dag, van ochtendgloren tot avond. Alle getallen staan in geluidregel.js.
   Alles verloopt in ongeveer twee seconden. */
import { createMuziek } from './muziek.js';
import { maakSpraak } from './stemklank.js';
import { maakThema } from './muziekthema.js';
import { MUZIEKPEIL } from './muziekregel.js';
import { STUK as OPNAME } from './geluiddata.js';
import { VAR, VSTUK } from './geluidkeuze.js';
import { STERKTE } from './geluidsterkte.js';
import { PEIL, LAAGDB, DAG, ROEP, NIVEAU } from './geluidregel.js';   // alle getallen: hoe luid, wanneer, en hoeveel per toestel
export { PEIL, DAG, NIVEAU };

/* De gekozen variant per geluid; 'a+b' = meerdere, die elkaar afwisselen (een doorlopend geluid vloeit van de ene opname in de andere over).
   a, b, c = gemaakt met Magnific; d, e, f = echte opnames (bij muziek: tragere proeven van Magnific); 'oud' = de eerste versie: een opname, of een klank die hier berekend werd; 'geen' = stil. Bij muziek is 'oud' de muziek die het spel zelf maakt, en 'thema' de muziek per sfeer (muziekregel.js), gemaakt uit de versie die Thomas koos.
   Keuzes van Thomas, 23 en 24-12-2026. */
export const KEUZE = { sneeuwbal: 'd', donder: 'a+b', donderver: 'oud', bijl: 'a+b+c', klief: 'a+b', hout: 'a+b', paal: 'a+b', zeil: 'a', plons: 'a', riem: 'a', vuur: 'a', ezel: 'b', geiten: 'oud+a', meeuw: 'oud+b', merel: 'b+oud', uil: 'b', krekel: 'a', cicade: 'oud', kiel: 'b', zee: 'd+e', muziek: 'thema',
  wind: 'd+e', winter: 'd+e', regen: 'd+e', hardregen: 'd+e', golf: 'd+e+f', beek: 'd+e+f', spade: 'd+e', riet: 'd+e', twijg: 'd+e', stenen: 'd+e', boomval: 'd+e+f', bel: 'd+e',
  gemurmel: 'd', kinderen: 'd', fontein: 'd', was: 'a+b', beitel: 'd', aambeeld: 'd', klok: 'd', haan: 'd', hond: 'd', deur: 'd', hak: 'd', maalsteen: 'd', emmer: 'd', bezem: 'd',
  roodborst: 'd+e', nachtegaal: 'd+e', koekoek: 'd', kraai: 'd', gierzwaluw: 'd', kikker: 'd' };
const REKEN = ['krekel', 'kiel', 'bel', 'uil'];   // hun 'oud' wordt hier ter plaatse berekend
/* geluiden die in hetzelfde bestand zitten als een ander */
const IN = { kraak: 'boomval', val: 'boomval' }, STUK = { ...OPNAME, ...VSTUK };
/* Thomas: wind nooit luider dan de helft van wat hij was. Zachte wind blijft zoals hij was, storm wordt samengedrukt tot .5. */
export const windmaat = w => w < .3 ? w : .3 + (w - .3) * .2 / .7;

const OVERHEERST = new Set(['donder', 'donderver', 'kraak', 'val']), LUS = new Set(['wind', 'winter', 'regen', 'hardregen', 'zee', 'beek', 'vuur', 'cicade', 'krekel', 'kikker', 'zeil', 'gemurmel', 'kinderen', 'fontein']);
/* wat rondom je klinkt, blijft links en rechts verschillend; de rest komt van één plek */
const BREED = new Set(['wind', 'winter', 'regen', 'hardregen', 'zee', 'cicade', 'krekel']);
const db = v => 10 ** (v / 20);
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glad = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t); }, R = Math.random, tussen = (a, b) => a + (b - a) * R();
export const LAGEN = ['wind', 'zee', 'beek', 'vogels', 'insecten', 'vee', 'vuur', 'regen', 'donder', 'werk', 'muziek', 'stemmen'];
export const JAAR = ['zaai', 'regen', 'bloei', 'groei', 'oogst', 'droog'];
/* per soort bron: op welke afstand (m) ze half zo sterk is, en bij welke laag ze hoort */
const SOORT = { zee: [45, 'zee'], beek: [14, 'beek'], vuur: [9, 'vuur'], wei: [22, 'vee'], zeil: [14, 'wind'], tent: [12, 'regen'], gemurmel: [22, 'stemmen'], kinderen: [22, 'stemmen'], fontein: [7, 'beek'] };
/* geluiden van het dorp: worden pas gehaald als er een dorp is (G.haal), zodat jaar 1 er niets van merkt */
export const DORP = new Set(['was', 'beitel', 'aambeeld', 'klok', 'haan', 'hond', 'deur', 'hak', 'maalsteen', 'emmer', 'bezem']);

/* iPhone: zonder dit zwijgt het geluid als de stilteschakelaar aan staat */
let stilte = null;
function wekIPhone() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* oudere browser */ }
  if (!stilte) { const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), s = (o, t) => [...t].forEach((c, k) => { b[o + k] = c.charCodeAt(0); }); s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); stilte = document.createElement('audio'); stilte.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); stilte.loop = true; stilte.setAttribute('playsinline', ''); }
  stilte.play().catch(() => {});
}

/* ac: enkel voor de proefopname buiten de klok om (OfflineAudioContext) */
export function maakGeluid({ map = './geluid/', ac: eigen = null, keuze = {}, niveau: trap = 'vol' } = {}) {
  const KIES = { ...KEUZE, ...keuze }, kern = n => IN[n] ?? n, soorten = n => String(KIES[kern(n)]).split('+'), naamVan = (n, q, v) => v === 'oud' && OPNAME[q] ? n : v === 'geen' || v === 'oud' && REKEN.includes(q) ? '' : n + '-' + v, vn = (n, v = soorten(n)[0]) => naamVan(n, kern(n), v), best = (n, v = soorten(n)[0]) => naamVan(kern(n), kern(n), v), rekent = n => KIES[n] === 'oud';
  let N = NIVEAU[trap] ?? NIVEAU.vol, ac = null, k = null, klaar = null, wekker = 0, hard = 1;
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
    const uit = G(hard, rem), bed = G(1, uit), laag = {}, mix = {}; for (const n of LAGEN) laag[n] = G(aan[n] ? 1 : 0, mix[n] = G(1, G(db(LAAGDB[n] ?? 0), /wind|zee|beek|regen/.test(n) ? bed : uit)));
    /* galm van een vallei: weinig, laat en dof */
    const galm = ac.createConvolver(), sr = ac.sampleRate; { const n = Math.floor(sr * N.galm), b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += ((R() * 2 - 1) - l) * (.5 - .4 * i / n); d[i] = l * Math.pow(1 - i / n, 3) * Math.min(1, i / (sr * .03)); } } galm.buffer = b; } const galmUit = G(.5, uit); galm.connect(galmUit);
    /* roze ruis, links en rechts verschillend, zodat wind en regen breed klinken; het eind loopt over in het begin */
    const lus = (sec, vul) => { const n = Math.floor(sr * sec), x = Math.floor(sr * .5), b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const t = new Float32Array(n + x); vul(t); const d = b.getChannelData(c); d.set(t.subarray(0, n)); for (let i = 0; i < x; i++) { const w = i / x; d[i] = t[i] * Math.sqrt(w) + t[n + i] * Math.sqrt(1 - w); } } return b; };
    const ruis = lus(7, d => { let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; a = .99765 * a + w * .099; b = .963 * b + w * .2965; c = .57 * c + w * 1.0527; d[i] = (a + b + c + w * .1848) * .11; } });
    const speel = (buf, naar, tempo = 1) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = tempo; s.connect(naar); s.start(0, R() * buf.duration); return s; };
    /* opnames: blad = wind in de bomen, kaal = winter; regen zacht en hard lopen in elkaar over */
    const weer = { wind: G(0, laag.wind), winter: G(0, laag.wind), regen: G(0, laag.regen), hardregen: G(0, laag.regen) };
    /* boomkrekels: drie zuivere tonen met elk een eigen ritme */
    const krekels = [[2790, 41, 1.13, -.7], [2930, 47, .87, .5], [3080, 38, .71, .1]].map(([f, tril, tempo, p]) => { const g = G(0), a = G(.5, g), o = ac.createOscillator(), l = ac.createOscillator(), lg = G(.5, a.gain), pn = ac.createStereoPanner(); o.frequency.value = f; l.frequency.value = tril; l.connect(lg); o.connect(a); pn.pan.value = p; g.connect(pn).connect(laag.insecten); o.start(); l.start(); return { g, tempo, f: R() * 9 }; });
    const cicade = { g: G(0, laag.insecten) }, krekelG = G(0, laag.insecten), kikkerP = ac.createStereoPanner(), kikkerG = G(0, kikkerP); kikkerP.connect(laag.insecten); const muz = G(1, laag.muziek);
    k = { G, F, uit, bed, laag, mix, galm, galmUit, ruis, speel, weer, krekels, krekelG, kikkerG, kikkerP, muz, cicade, ver: {}, opname: {}, gebruikt: {}, muziek: createMuziek({ ac, out: muz, rev: galm, noise: ruis }) };
  }
  /* opnames: één voor één, elk geluid speelt zodra het binnen is. Lukt er een niet, dan ontbreekt alleen dat geluid. */
  const onderweg = new Map(), haal = n => { if (!n || k.opname[n]) return Promise.resolve(); if (!onderweg.has(n)) onderweg.set(n, haalNu(n).finally(() => setTimeout(() => onderweg.delete(n), k.opname[n] ? 0 : 20000))); return onderweg.get(n); };
  /* uitpakken gebeurt één voor één (dat vraagt even veel geheugen) en op de fijnheid van het toestel. Losse geluiden worden mono: hun richting komt van het spel. */
  let rij = Promise.resolve(), bytes = 0; const maat = b => b.length * b.numberOfChannels * 4;
  const haalOp = async n => { const r = await fetch(map + (n in OPNAME ? '' : 'var/') + n + '.mp3'); if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); };
  const pakUit = (n, d, hz = N.hz) => rij = rij.catch(() => {}).then(async () => { d = await (d ?? haalOp(n)); if (eigen) return ac.decodeAudioData(d); const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; try { return await new O(2, 1, hz).decodeAudioData(d.slice(0)); } catch { return ac.decodeAudioData(d); } });
  const knip = (b, van, n, kanalen) => { const u = ac.createBuffer(kanalen, n, b.sampleRate); for (let c = 0; c < kanalen; c++) u.copyToChannel(b.getChannelData(Math.min(c, b.numberOfChannels - 1)).subarray(van, van + n), c); return u; };
  /* Een mp3 bestaat uit losse brokjes van 26 ms. Van een doorlopend geluid bewaren we het kleine, ingepakte bestand en pakken we telkens enkel een stuk uit: dat spaart geheugen en rekenwerk. plekken = waar elk brokje begint. */
  function plekken(u) { const KB = { 3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] }, P = []; let i = u[0] === 73 && u[1] === 68 && u[2] === 51 ? 10 + (u[6] << 21 | u[7] << 14 | u[8] << 7 | u[9]) : 0, duur = 0; while (i + 4 < u.length) { const soort = u[i + 1] >> 3 & 3, kb = KB[soort]?.[u[i + 2] >> 4], hz = [44100, 48000, 32000][u[i + 2] >> 2 & 3] / (soort === 3 ? 1 : 2); if (u[i] !== 255 || u[i + 1] >> 5 !== 7 || (u[i + 1] >> 1 & 3) !== 1 || !kb || !hz) { if (P.length) break; i++; continue; } P.push(i); duur = (soort === 3 ? 1152 : 576) / hz; i += Math.floor((soort === 3 ? 144000 : 72000) * kb / hz) + (u[i + 2] >> 1 & 1); } P.shift(); return { P, duur }; }
  const ingepakt = new Map(); async function stuk(n, sec) { let q = ingepakt.get(n); if (!q) { const d = await haalOp(n); q = { d, ...plekken(new Uint8Array(d)) }; ingepakt.set(n, q); } q.t = nu(); const { d, P, duur } = q, w = Math.ceil(sec / duur); if (P.length < w + 20) return pakUit(n, d.slice(0), N.hzLus); const i = Math.floor(R() * (P.length - w - 4)); return pakUit(n, d.slice(P[i], P[i + w + 3]), N.hzLus); }
  async function haalNu(n) { try { const b = await pakUit(n); k.opname[n] = eigen ? b : knip(b, 0, b.length, 1); bytes += maat(k.opname[n]); k.gebruikt[n] = nu(); } catch (e) { console.warn('geluid ontbreekt:', n, e); } }
  /* eerst van elk los geluid één variant, daarna de andere zolang er plaats is; wat dan nog ontbreekt, komt binnen zodra het gevraagd wordt */
  async function laad() { const L = Object.keys(VAR).filter(n => n !== 'muziek' && !DORP.has(n) && (eigen || !LUS.has(n))).map(n => soorten(n).map(v => best(n, v)).filter(Boolean)); if (eigen) await Promise.all(L.map(q => haal(q[0]))); else for (const q of L) if (bytes < N.mb * 5e5) await haal(q[0]); const rest = L.flatMap(q => q.slice(1)); if (eigen) return Promise.all(rest.map(haal)); (async () => { for (const n of rest) if (bytes < N.mb * 4e5) await haal(n); })(); }
  /* een doorlopend geluid eindeloos: telkens een ander stuk van N.snee seconden, uit telkens een andere opname, die in elkaar overvloeien. Zo is er geen naad, en staat er per geluid nooit een hele opname in het geheugen. */
  const eff = (n, bestand) => db((PEIL[kern(n)] ?? -26) - (STERKTE[bestand] ?? -20)), lussen = new Set(), X = 2.5;
  function lusVan(naam, naar, tempo = 1) {
    let klaarSnee = null, bezig = false, wissel = 0, nuSpeelt = null, vorige = null, spelers = []; const alle = () => soorten(naam).map(v => best(naam, v)).filter(Boolean);
    const kies = () => { const A = alle(), Q = A.filter(n => n !== vorige); return vorige = (Q.length ? Q : A)[Math.floor(R() * (Q.length || A.length))]; }, snij = (b, n) => { const l = Math.min(b.length, Math.floor(N.snee * tempo * b.sampleRate)), u = eigen ? b : knip(b, Math.floor(R() * (b.length - l)), l, BREED.has(kern(naam)) ? b.numberOfChannels : 1); u.n = n; return u; };
    const L = { laatst: -99, get n() { return nuSpeelt?.n; }, get bytes() { return spelers.reduce((s, q) => s + maat(q.buffer), klaarSnee ? maat(klaarSnee) : 0); },
      stap(t) { L.laatst = t; lussen.add(L); spelers = spelers.filter(q => q.eind > t); const A = alle(); if (nuSpeelt && !A.includes(nuSpeelt.n)) { L.stop(); lussen.add(L); } if (klaarSnee && !A.includes(klaarSnee.n)) klaarSnee = null; if (!A.length) return false;
        if (!klaarSnee && !bezig && t > wissel - 2.5) { const n = kies(); if (eigen) klaarSnee = k.opname[n] ? snij(k.opname[n], n) : null; else { bezig = true; stuk(n, N.snee * tempo).then(b => { klaarSnee = snij(b, n); }).catch(e => console.warn('geluid ontbreekt:', n, e)).finally(() => { setTimeout(() => { bezig = false; }, klaarSnee ? 0 : 20000); }); } }
        if (klaarSnee && t > wissel - .5) { const b = klaarSnee, s = ac.createBufferSource(), g = k.G(0, naar), t0 = Math.max(t, wissel) + .001, l = Math.max(b.duration / tempo - X - .1, X + .01), c = Float32Array.from({ length: 17 }, (_, i) => Math.sin(i / 16 * Math.PI / 2) * eff(naam, b.n)); klaarSnee = null; s.buffer = b; s.playbackRate.value = tempo; s.connect(g); g.gain.setValueAtTime(0, t0 - .001); g.gain.setValueCurveAtTime(c, t0, X); g.gain.setValueCurveAtTime(c.slice().reverse(), t0 + l, X); s.start(t0); s.stop(t0 + l + X + .05); wissel = t0 + l; spelers.push({ s, g, buffer: b, eind: wissel + X + .1 }); nuSpeelt = b; }
        return !!nuSpeelt; },
      stop() { for (const q of spelers) try { q.g.disconnect(); q.s.stop(); } catch { /* al gestopt */ } spelers = []; nuSpeelt = klaarSnee = null; wissel = 0; lussen.delete(L); } };
    return L; }
  const totaal = () => bytes + (k.thema?.bytes ?? 0) + [...ingepakt.values()].reduce((s, q) => s + q.d.byteLength, 0) + [...lussen].reduce((s, L) => s + L.bytes, 0);
  /* wat 12 seconden zwijgt, gaat uit het geheugen; is er dan nog te veel, dan ook de losse geluiden die het langst niet klonken */
  function ruim(t) { for (const L of lussen) if (t - L.laatst > 12) L.stop(); for (const [n, q] of ingepakt) if (t - q.t > 60) ingepakt.delete(n); for (const n of Object.keys(k.opname).sort((a, b) => k.gebruikt[a] - k.gebruikt[b])) { if (totaal() < N.mb * 1e6 && bytes < N.mb * 5e5 || t - k.gebruikt[n] < 8) break; bytes -= maat(k.opname[n]); delete k.opname[n]; } }

  /* ---------- het uur: vijf momenten per seizoen (DAG in geluidregel.js), ertussen vloeiend ---------- */
  function opDag(s, n) { const D = DAG[s], q = D[n]; if (q == null) return 0; if (!Array.isArray(q)) return q; const op = S.op ?? D.op, onder = S.onder ?? D.onder, u = S.uur, T = [op - 2, op - .6, op + 1.5, (op + onder) / 2, onder - .7, onder + 1], V = [q[4], ...q]; if (u <= T[0]) return V[0]; for (let i = 1; i < 6; i++) if (u < T[i]) return V[i - 1] + (V[i] - V[i - 1]) * (u - T[i - 1]) / (T[i] - T[i - 1]); return V[5]; }
  /* zegt het spel niet welk thema het is (S.thema), dan volgt de muziek het weer, het uur en het seizoen */
  const vanzelf = (w, r) => { const D = DAG[S.seizoen], op = S.op ?? D.op, onder = S.onder ?? D.onder; return w > .6 && r > .2 ? 'storm' : S.uur > onder - .3 || S.uur < op - 1.5 ? 'vuur' : S.uur < op + 1 ? 'ochtend' : S.seizoen === 'regen' ? 'winter' : 'werk'; };
  const waarde = n => { const a = opDag(S.seizoen, n); return S.naar && S.t ? a + (opDag(S.naar, n) - a) * S.t : a; };

  /* ---------- ruimte: hoe sterk, hoe dof en van welke kant ---------- */
  /* ligt er land tussen het luisterpunt en (x, y, z)? 0 = vrij zicht, 1 = helemaal erachter */
  function schaduw(x, y, z) { if (!M.aan || !land.hoogte) return 0; const [a, b, c] = M.lp, d = Math.hypot(x - a, z - c); if (d < 6) return 0; let over = 0; const n = Math.min(14, 3 + Math.ceil(d / 6)); for (let i = 1; i < n; i++) { const q = i / n; over = Math.max(over, land.hoogte(a + (x - a) * q, c + (z - c) * q) - (b + (y - b) * q)); } return glad(0, 2.5, over); }
  function plaats(o, half) {
    if (o?.x == null) return { v: 1, dof: 1, pan: o?.pan ?? 0, d: 0 };
    const dx = o.x - oor[0], dz = o.z - oor[2], y = o.y ?? oor[1], dc = Math.hypot(dx, y - oor[1], dz) || .01, d = M.aan ? Math.hypot(o.x - M.lp[0], y - M.lp[1], o.z - M.lp[2]) : dc, weg = schaduw(o.x, y + 1, o.z);
    return { v: (1 - .55 * weg) / (1 + (d / half) ** 2) ** .75, dof: Math.exp(-d / 160) * (1 - .35 * S.sneeuw) * (1 - .6 * weg), pan: klem((dx * oor[3] + dz * oor[4]) / dc * Math.min(1, dc / 6), -1, 1) * .8, d };
  }
  /* de zee op één plek van de kust: ver van het water en hoog erboven wordt ze zacht (regel 2) */
  function plaatsZee(o) { if (!M.aan) return plaats(o, SOORT.zee[0]); const p = plaats({ ...o, y: 0 }, 1), zwaar = 1 + .6 * glad(.4, 1, S.wind), opZee = land.hoogte && land.hoogte(M.lp[0], M.lp[2]) < 0, dh = opZee ? 0 : Math.hypot(o.x - M.lp[0], o.z - M.lp[2]), h = klem(M.lp[1] - 2, 0, 40), weg = opZee ? 0 : schaduw(o.x, 1, o.z); return { ...p, v: Math.max(.2 * M.ver, Math.exp(-h / (27 * zwaar)) * (1 - .55 * weg) / (1 + (dh / (20 * zwaar)) ** 2) ** .75), dof: Math.exp(-(dh + h) / 160) * (1 - .6 * weg), d: dh }; }
  /* aandacht, 0 tot 1: ligt dit bij het kijkpunt en in beeld, of doet de gevolgde persoon het? */
  function aandacht(o) { if (!M.aan) return 1; if (M.volg != null && o?.wie === M.volg) return 1; if (o?.x == null) return .5; const r = klem(M.d * .3, 7, 30), a = 1 - glad(r, 2.6 * r, Math.hypot(o.x - M.punt[0], o.z - M.punt[2])), fx = M.punt[0] - oor[0], fz = M.punt[2] - oor[2], dx = o.x - oor[0], dz = o.z - oor[2]; return Math.max(a, .35 * glad(.2, .8, (fx * dx + fz * dz) / ((Math.hypot(fx, fz) || 1) * (Math.hypot(dx, dz) || 1)))); }
  /* hoe hard iets meetelt in de mix (regels 3, 5 en 6) */
  const nadruk = (o, laag, a = aandacht(o)) => !M.aan || laag === 'donder' || laag === 'zee' || o?.vrij ? 1 : db(2 * M.dicht * a - (4 + 9 * M.dicht) * (1 - a) - (laag === 'beek' ? 4 : 17) * M.ver);
  function mixen(t) {
    if (!M.aan) return; const dt = klem(t - (M.t ?? t - 9), 0, 9); M.t = t; const e = 1 - Math.exp(-dt / .8), [cx, cy, cz] = oor, P = M.doel, d = Math.hypot(P[0] - cx, P[1] - cy, P[2] - cz), f = .82 - .45 * glad(40, 200, d), L = [0, 1, 2].map(i => oor[i] + (P[i] - oor[i]) * f); if (land.hoogte) L[1] = Math.max(L[1], Math.max(0, land.hoogte(L[0], L[2])) + 1.6);
    for (let i = 0; i < 3; i++) { M.lp[i] += (L[i] - M.lp[i]) * e; M.punt[i] += (P[i] - M.punt[i]) * e; } M.d += (d - M.d) * e; M.dicht += (1 - glad(16, 62, d) - M.dicht) * e; M.ver += (glad(95, 220, d) - M.ver) * e;
    let bezig = t - M.laatst < 5 ? 1 : 0; for (const b of bronnen.values()) if (b.soort !== 'zee' && (b.v ?? 1) > .1 && Math.hypot(b.x - M.punt[0], b.z - M.punt[2]) < 12) bezig = Math.max(bezig, .6); M.druk += (bezig - M.druk) * (1 - Math.exp(-dt / 1.3));
    if (land.kust) { let best = 1e9, zn = 1e9; for (const q of land.kust) { const a = (q[0] - M.lp[0]) ** 2 + (q[1] - M.lp[2]) ** 2, b = (q[0] - M.punt[0]) ** 2 + (q[1] - M.punt[2]) ** 2; if (a < best) { best = a; M.kust = q; } if (b < zn) zn = b; } M.zeeNabij += ((land.hoogte?.(M.punt[0], M.punt[2]) < 0 ? 1 : 1 - glad(6, 18, Math.sqrt(zn))) - M.zeeNabij) * e; }
    const naar = M.dicht * (.35 + .65 * M.druk), X = { zee: db(-10 * naar * (1 - .85 * M.zeeNabij)), wind: db(2 * M.ver - 4 * naar), regen: db(M.ver - 5 * naar), insecten: db(-7 * naar - 6 * M.ver), vogels: db(-6 * naar - 4 * M.ver) }; for (const n in X) zacht(k.mix[n].gain, X[n], t, .4);
  }
  /* één los geluid: naar een laag, met afstand, richting en een beetje galm. Verder weg (N.stem) delen alle geluiden drie vaste kanalen: links, midden en rechts, dof en met een vaste galm. */
  function gedeeld(laag, pan) { const i = pan < -.25 ? 0 : pan > .25 ? 2 : 1; return k.ver[laag + i] ??= (() => { const f = k.F('lowpass', 1500, .4), pn = ac.createStereoPanner(); pn.pan.value = (i - 1) * .55; f.connect(pn).connect(k.laag[laag]); pn.connect(k.G(.3, k.galm)); return f; })(); }
  function punt(laag, o, half, v = 1, nat = .25) { if (laag === 'stemmen') M.stemTot = nu() + 3.5;
    const p = laag === 'zee' ? plaatsZee(o) : plaats(o, half), los = laag === 'donder' || laag === 'zee' || o?.vrij, a = los ? 1 : aandacht(o); let sterk = v * p.v * (o?.v ?? 1) * nadruk(o, laag, a); if (!aan[laag]) return null;
    if (M.aan && !los && o?.x != null) { const d = p.d * (1.25 - .75 * a), [g0, g1, g2] = N.stem; /* o.draag = hoeveel dB dit hier nog boven de stilte uitkomt; wat ver draagt (een klok, een bijl), blijft ook voorbij de grens hoorbaar. Het verschil is samengedrukt (.45), anders verdrinkt alles behalve de klok */ const draagt = (o.draag ?? 0) > 0; if (!draagt && (d > g2 || d > g1 && R() < .5)) return null; if (d > g0) { sterk *= 1 - glad(.7 * g2, g2, d); if (draagt) sterk = Math.max(sterk, v * (o.v ?? 1) * db(Math.min(0, (o.draag - 32) * .45)) * glad(.5 * g2, g2, d)); if (sterk < .0015) return null; const g = k.G(sterk, gedeeld(laag, p.pan)); g.ver = true; return g; } }
    if (sterk < .0015) return null; const g = k.G(sterk, null), f = k.F('lowpass', 300 + 15000 * (p.dof * (1 - .4 * (1 - a))) ** 2, .4), pn = ac.createStereoPanner(); pn.pan.value = p.pan; g.connect(f).connect(pn).connect(k.laag[laag]); const z = k.G(nat * Math.min(1, .3 + p.d / 60), k.galm); pn.connect(z); return g; }
  /* hoogstens N.los losse geluiden tegelijk (N.ver in de gedeelde laag), en 3 van dezelfde soort: het zwakste maakt plaats (regel 7) */
  let stemmen = [];
  function plek(n, t, l, sterk, g, ver) { stemmen = stemmen.filter(q => q.eind > t); const zelfde = stemmen.filter(q => q.n === n), groep = stemmen.filter(q => q.ver === ver), vol = zelfde.length > 2 ? zelfde : groep.length >= (ver ? N.ver : N.los) ? groep : null; if (vol) { const w = vol.reduce((a, b) => a.sterk < b.sterk ? a : b); if (w.sterk > sterk) return false; w.g.gain.cancelScheduledValues(t); w.g.gain.setTargetAtTime(0, t, .04); w.eind = 0; } stemmen.push({ n, eind: t + l, sterk, g, ver }); return true; }
  /* welke variant klinkt er: een persoon houdt zijn eigen, anders telkens een andere dan daarnet */
  const vorigStuk = {}, vorigSoort = {};
  const soort = (n, wie) => { const alle = soorten(n), L = alle.filter(v => k.opname[best(n, v)]); if (!eigen && L.length < alle.length && (!L.length || R() < .2)) haal(best(n, alle.find(v => !L.includes(v)))); if (L.length < 2 && (wie == null || !L.length)) return L[0] ?? 'geen'; if (wie != null) { let h = 7; for (const c of String(wie)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const v = alle[h % alle.length]; if (L.includes(v)) return v; if (!eigen) haal(best(n, v)); return L[h % L.length]; } if (n === 'val' && L.includes(vorigSoort.kraak)) return vorigSoort.kraak; const M = L.filter(v => v !== vorigSoort[n]); return vorigSoort[n] = M[Math.floor(R() * M.length)]; };
  const stukje = (n, naar, t, { i, tempo = 1, v = 1, op = .008, af = .12, wie } = {}) => { const q = soort(n, wie), b = k.opname[best(n, q)], sleutel = vn(n, q), L = STUK[sleutel]; if (!b || !naar || !L?.length) return 0; k.gebruikt[best(n, q)] = t; i ??= Math.floor(R() * L.length); if (L.length > 1 && i === vorigStuk[sleutel]) i = (i + 1) % L.length; vorigStuk[sleutel] = i;   // nooit twee keer dezelfde slag na elkaar
    const [o, d] = L[i], l = d / tempo, s = ac.createBufferSource(), g = k.G(0, naar); v *= eff(n, best(n, q)); if (!OVERHEERST.has(n) && !plek(n, t, l, v * (naar.gain?.value ?? 1), g, !!naar.ver)) { g.disconnect(); return 0; } s.buffer = b; s.playbackRate.value = tempo; s.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + op); g.gain.setValueAtTime(v, t + Math.max(op, l - af)); g.gain.linearRampToValueAtTime(0, t + l); s.start(t, o, d); return l; };
  const tik = (naar, t, type, f, q, v, duur, op = .003) => { if (!naar) return; const s = ac.createBufferSource(), b = k.F(type, f, q), g = k.G(0, naar); s.buffer = k.ruis; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + op); g.gain.exponentialRampToValueAtTime(.0004, t + op + duur); s.connect(b).connect(g); s.start(t, R() * 6); s.stop(t + op + duur + .02); return b; };
  const toon = (naar, t, f0, f1, v, duur, type = 'sine') => { if (!naar) return; const o = ac.createOscillator(), g = k.G(0, naar); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + duur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.0004, t + duur); o.connect(g); o.start(t); o.stop(t + duur + .02); };

  /* ---------- losse geluiden bij wat je ziet gebeuren ---------- */
  const wijk = (t, diep, duur) => { const p = k.bed.gain; p.cancelScheduledValues(t); p.setTargetAtTime(diep, t, .15); p.setTargetAtTime(1, t + duur, 1.2); };
  /* een handeling: één slag uit de gekozen opname, telkens een beetje anders van toon en kracht */
  const slag = (naam, v, spreiding = .06, o) => (n, t, wie) => stukje(naam, n, t, { tempo: tussen(1 - spreiding, 1 + spreiding), v: v * tussen(.8, 1), wie, ...o });
  const KLANK = {
    bijl: [34, slag('bijl', 1)], klief: [34, slag('klief', 1)], paal: [30, slag('paal', 1)], hout: [16, slag('hout', 1, .1)], stenen: [18, slag('stenen', 1, .1)], spade: [18, slag('spade', 1)],
    riet: [14, slag('riet', 1, .08, { op: .06, af: .3 })], twijg: [14, slag('twijg', 1, .08, { op: .04, af: .3 })], riem: [22, slag('riem', 1, .06, { op: .1, af: .4 })], plons: [20, slag('plons', 1, .08, { op: .02, af: .2 })],
    sneeuwbal: [16, slag('sneeuwbal', 1, .1)],
    kraak: [60, (n, t) => { wijk(t, .6, 2); stukje('kraak', n, t, { v: .6, op: .05, af: .6 }); }],
    val: [90, (n, t) => { wijk(t, .4, 1); stukje('val', n, t, { v: 1, op: .03, af: 1 }); }],
    zeillos: [40, async (n, t) => { const z = best('zeil'); if (!n) return; await haal(z); const b = k.opname[z]; if (!b) return; t = Math.max(t, nu()); k.gebruikt[z] = t; const s = ac.createBufferSource(), g = k.G(0, n); s.buffer = b; s.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.8 * eff('zeil', z), t + .04); g.gain.setTargetAtTime(0, t + .7, .4); s.start(t, R() * (b.duration - 3), 2.6); }],
    kiel: [34, (n, t) => { if (!rekent('kiel')) return void stukje('kiel', n, t, { v: 1, af: .5 }); for (let j = 0; j < 26; j++) tik(n, t + j * .05 + R() * .04, 'bandpass', tussen(700, 2600), 1.5, tussen(.25, .8) * (1 - j / 34), .05, .004); tik(n, t, 'lowpass', 220, .7, 2, 1.1, .08); for (const [r, a] of [[1, 1], [2.42, .55], [3.9, .3]]) toon(n, t + 1.2, 110 * r, 107 * r, .4 * a, .25 / Math.sqrt(r)); }],
    geit: [26, (n, t) => stukje('geiten', n, t, { tempo: tussen(.94, 1.08) }), 'vee'],
    ezel: [45, (n, t) => stukje('ezel', n, t, { af: .5 }), 'vee'],
    meeuw: [60, (n, t) => stukje('meeuw', n, t), 'vogels'],
    /* het dorp (dorp/js/dorpsgeluid.js) */
    was: [15, slag('was', 1, .08)], beitel: [24, slag('beitel', 1, .05)], hak: [15, slag('hak', 1, .08)], emmer: [12, slag('emmer', 1, .06, { op: .03, af: .4 })], bezem: [10, slag('bezem', 1, .08, { op: .04, af: .2 })], maalsteen: [9, slag('maalsteen', 1, .05, { op: .1, af: .3 })], deur: [13, slag('deur', 1, .07, { af: .2 })],
    aambeeld: [34, slag('aambeeld', 1, .015)], hond: [40, slag('hond', 1, .04, { op: .02, af: .3 }), 'vee'], haan: [42, slag('haan', 1, .04, { op: .02, af: .3 }), 'vee'], klok: [90, (n, t) => stukje('klok', n, t, { v: 1, op: .003, af: 1.5 }), 'vee'],
    bel: [20, (n, t) => bel(n, t, tussen(620, 980)), 'vee'],
  };
  const bel = (n, t, f, v = .1) => { if (!rekent('bel')) return void stukje('bel', n, t, { v: Math.min(1.2, v * 20), tempo: tussen(.94, 1.06) * (f / 800) ** .3, af: .4 }); for (const [r, a, d] of [[1, 1, .5], [1.51, .6, .35], [2.27, .45, .22], [3.4, .25, .12]]) toon(n, t, f * r, f * r * .997, v * a, d); tik(n, t, 'bandpass', f * 3, 2, v * .8, .02, .001); };
  function klank(naam, o = {}) { if (OVERHEERST.has(naam)) o = { ...o, vrij: true }; if (!k || !loopt()) return; const q = KLANK[naam]; if (!q) return console.warn('onbekend geluid:', naam); if (M.aan && !q[2] && o.x != null && Math.hypot(o.x - M.punt[0], o.z - M.punt[2]) < 15) M.laatst = nu(); const n = punt(q[2] ?? 'werk', o, q[0]); if (n) q[1](n, nu() + (o.over ?? 0) + .01, o.wie); }
  /* golf op kiezel: de opname begint net voor het breken en eindigt met het water dat tussen de stenen terugloopt */
  function golf(o = {}) { if (!k || !loopt() || !best('golf')) return; volg.golf = nu(); const v = o.v ?? .5, n = punt('zee', { ...o, v: 1 }, 40, .3 + .9 * v, .1); if (n) stukje('golf', n, nu() + .02, { tempo: tussen(.92, 1.08) * (1.08 - .16 * v), op: .7, af: 1.4 }); }
  /* geluid legt 340 m per seconde af: eerst het licht, dan de klap; hoe verder, hoe doffer en langer */
  function donder(afstand = 1500, o = {}) { if (!k || !loopt()) return; const t = nu() + (o.meteen ? 0 : afstand / 340) + .02, dichtbij = afstand < 1100; wijk(t, dichtbij ? .55 : .75, dichtbij ? 1.4 : 2.5); const n = k.F('lowpass', klem(9e6 / afstand / afstand * 900, 220, 9000), .4), g = k.G(klem(1.25 - afstand / 4200, .22, 1.15), k.laag.donder), pn = ac.createStereoPanner(); pn.pan.value = o.pan ?? tussen(-.5, .5); n.connect(pn).connect(g); g.connect(k.G(.5, k.galm)); stukje(dichtbij && soorten('donder').some(v => k.opname[best('donder', v)]) ? 'donder' : 'donderver', n, t, { tempo: tussen(dichtbij ? .94 : .86, 1.02), op: .004, af: 1.5 }); }

  /* ---------- enkele keren per seconde: alles bijsturen ---------- */
  const nu = () => volg.nu ?? ac.currentTime, loopt = () => !!eigen || ac.state === 'running';
  const zacht = (p, v, t, s = .5) => p.setTargetAtTime(v, t, s);
  const keer = (n, t, min, max) => { if (volg[n] == null) { volg[n] = t + R() * Math.min(max, 12); return false; } if (t < volg[n]) return false; volg[n] = t + tussen(min, max); return true; };
  function stap(t0) {
    if (!k) return; if (t0 != null) volg.nu = t0; else if (ac.state !== 'running') return; const t = nu();
    const w = klem(S.wind), r = klem(S.regen), hoog = glad(60, 260, (M.aan ? M.lp[1] : oor[1]) - (S.grond ?? 0)), stil = (1 - glad(.03, .25, r)) * (1 - glad(.45, .8, w)), blad = waarde('blad'), dt = klem(t - (volg.t ?? t), 0, 1); volg.t = t;
    mixen(t); if (!eigen && keer('ruim', t, 3, 4)) ruim(t);
    /* wind: de vlagen komen van wie S.wind zet; bij zachte wind ademt hij hier traag. m = hoe luid, nooit boven .5 */
    const adem = .72 + .28 * Math.sin(t * .31 + 1.7 * Math.sin(t * .083)), m = windmaat(w) * (w < .5 ? adem * waarde('wind') : .9 + .1 * adem), V = k.weer, kaal = klem(Math.max(S.sneeuw, (.5 - blad) * 3));
    zacht(V.wind.gain, m / .5 * (1 - kaal) * (.5 + .5 * S.bos) * (1 - .3 * hoog), t); zacht(V.winter.gain, m / .5 * kaal, t); k.lus ??= Object.fromEntries(Object.keys(V).map(n => [n, lusVan(n, V[n])])); if (kaal < 1) k.lus.wind.stap(t); if (kaal > 0) k.lus.winter.stap(t);
    const hard2 = glad(.35, .8, r); zacht(V.regen.gain, Math.min(1, (r / .5) ** .7) * (1 - hard2) * (1 - .4 * hoog), t, .8); zacht(V.hardregen.gain, r * hard2 * (1 - .4 * hoog), t, .8); if (r > .01) { k.lus.regen.stap(t); if (r > .3) k.lus.hardregen.stap(t); }
    /* insecten en kikkers als doorlopend koor; de kikkers zitten aan de beek */
    const koor = (n, g, v, traag = 1.5) => { zacht(g.gain, v, t, traag); if (v > .01) (k['koor' + n] ??= lusVan(n, g)).stap(t); };
    koor('cicade', k.cicade.g, waarde('cicade') * stil * (.3 + .7 * S.bos) * (.7 + .3 * Math.sin(t * .21)) * (1 - .7 * hoog));
    if (rekent('krekel')) for (const c of k.krekels) zacht(c.g.gain, .026 * waarde('krekel') * stil * (1 - .8 * hoog) * (Math.sin(t * c.tempo * 3.6 + c.f) > -.2 ? 1 : 0) * (.6 + .4 * Math.sin(t * .13 + c.f)), t, .05); else koor('krekel', k.krekelG, waarde('krekel') * stil * (1 - .8 * hoog));
    { let p = null; for (const b of bronnen.values()) if (b.soort === 'beek' && (b.v ?? 1) > .05) { const q = plaats(b, 26); if (!p || q.v > p.v) p = q; } koor('kikker', k.kikkerG, p ? waarde('kikker') * stil * p.v : 0); if (p) zacht(k.kikkerP.pan, p.pan, t, .4); }
    /* vogels: elke soort zingt een tijdje op dezelfde plek; hoe vaak hangt af van seizoen en uur */
    for (const n in ROEP) { const v = waarde(n) * stil * (1 - .5 * hoog), q = volg['f' + n] ??= { f: .6 + .35 * R(), tot: 0 }; if (v < .02) continue; q.f += dt * v / ROEP[n]; if (q.f < 1) continue; q.f = tussen(-.35, .35); if (q.tot < t) { q.tot = t + tussen(30, 80); q.p = { pan: tussen(-.8, .8), v: tussen(.6, 1) }; } stukje(n, punt('vogels', q.p, 1, 1, n === 'koekoek' ? 1.2 : .7), t + .02, { tempo: tussen(.97, 1.03), op: .03, af: .3 }); }
    const uil = waarde('uil') * stil; if (uil > .05) { if (!(volg.uilTot > t) && keer('uilrust', t, 10, 20 + 30 / uil)) { volg.uilTot = t + tussen(25, 70); volg.uilP = { pan: tussen(-.8, .8), f: tussen(1180, 1330), v: tussen(.4, 1) }; } if (volg.uilTot > t && keer('uil', t, 2.5, 2.9)) { const p = volg.uilP, n = punt('vogels', p, 1, 1, rekent('uil') ? 1.4 : .5); if (!rekent('uil')) stukje('uil', n, t + .03); else if (n) { const t = nu() + .03, o = ac.createOscillator(), g = k.G(0, n); o.frequency.setValueAtTime(p.f * 1.03, t); o.frequency.linearRampToValueAtTime(p.f * .97, t + .22); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .05); g.gain.setValueAtTime(.08, t + .13); g.gain.linearRampToValueAtTime(0, t + .24); o.connect(g); o.start(t); o.stop(t + .26); } } }
    /* de muziek wijkt: half zo sterk als iemand spreekt, wat zachter als je dicht op het werk kijkt; in de storm telt het uur niet */
    { const th = KIES.muziek === 'thema', spreekt = t < (M.stemTot ?? 0); zacht(k.muz.gain, (th ? k.thema?.naam === 'storm' ? 1 : .5 + .5 * waarde('muziek') : waarde('muziek')) * (spreekt ? .45 : 1) * (1 - .35 * M.dicht * M.druk), t, spreekt ? .4 : 2); }
    /* bronnen op hun plek */
    let zee = 0; for (const [naam, b] of bronnen) { const [half, laag] = SOORT[b.soort], p = b.soort === 'zee' ? plaatsZee(M.aan && M.kust ? { x: M.kust[0], z: M.kust[1] } : b) : plaats(b, b.half ?? half), v = p.v * (b.v ?? 1) * nadruk(b, laag) * (b.soort === 'vuur' ? waarde('vuur') : 1); b.k ??= maakBron(b, laag); zacht(b.k.g.gain, v, t, .3); zacht(b.k.f.frequency, 300 + 15000 * (p.dof * (b.soort === 'zee' ? 1 : 1 - .4 * (1 - aandacht(b)))) ** 2, t, .3); zacht(b.k.p.pan, p.pan * (b.soort === 'zee' ? .5 : 1), t, .3); b.k.stap?.(t, v, w, r, p); if (b.soort === 'zee') zee = Math.max(zee, v); if (b.weg && t > b.weg) { b.k.stop(); bronnen.delete(naam); } }
    if (zee > .08 && S.uur > (S.op ?? DAG[S.seizoen].op) && S.uur < (S.onder ?? DAG[S.seizoen].onder) && w < .75 && r < .3 && keer('meeuw', t, 25, 90)) klank('meeuw', { pan: tussen(-.8, .8), v: .35 * Math.sqrt(zee) * tussen(.4, 1) });
    if (t - (volg.muz ?? -1) > .24) { volg.muz = t; const weer = w > .6 && r > .2 ? 'storm' : r > .12 ? 'regen' : S.sneeuw > .5 && S.seizoen === 'regen' ? 'bewolkt' : 'helder', i = JAAR.indexOf(S.seizoen); k.muziek.stemming({ welzijn: S.welzijn, spanning: w > .6 ? .6 : .2 }); const eigenLied = KIES.muziek !== 'oud'; lied(); if (KIES.muziek === 'thema' && aan.muziek && !eigen) { (k.thema ??= maakThema({ ac, uit: k.G(db(MUZIEKPEIL + 22), k.muz), galm: k.galm, map, hz: Math.min(32000, N.hzLus), mono: N.hzLus < 32000 })).aan(true); k.thema.thema(S.thema ?? vanzelf(w, r), t); k.thema.stap(t); } else k.thema?.aan(false); k.muziek.tick({ aan: aan.muziek && !eigenLied, uur: S.uur, seizoen: [2, 3, 0, 0, 1, 1][i], zes: i, zesF: S.t * 8, weer, place: S.plek }, t); }
  }
  function maakBron(b, laag) {
    const g = k.G(0), f = k.F('lowpass', 9000, .4), p = ac.createStereoPanner(), los = []; g.connect(f).connect(p).connect(k.laag[laag]); const uit = { g, f, p, stop() { for (const s of los) s.stop(); p.disconnect(); } }, lus = (n, naar, tempo) => { const d = lusVan(n, naar, tempo); los.push(d); return t => d.stap(t); };
    if (b.soort === 'zee') { const rust = k.G(1, g), zwaarF = k.F('lowpass', 900, .5), zwaar = k.G(0, g); zwaarF.connect(zwaar); const a = lus('zee', rust, 1), c = lus('zee', zwaarF, .62); uit.stap = (t, v, w) => { if (v < .004) return; a(t); const z = glad(.3, .95, w); if (z > .01) c(t); const mee = t - (volg.golf ?? -99) < 14; zacht(rust.gain, (mee ? .5 : 1) * (.7 + .5 * w), t); zacht(zwaar.gain, 1.5 * z, t); }; }
    else if (b.soort === 'beek') { const s = k.G(0, g), a = lus('beek', s); uit.stap = (t, v) => { if (v < .01) return; a(t); zacht(s.gain, .5 + .9 * (b.stroom ?? .5), t); }; }
    else if (b.soort === 'vuur') { const a = lus('vuur', g, 1); uit.stap = (t, v) => { if (v < .004) return; a(t); }; }
    else if (b.soort === 'wei') { const rij = [710, 790, 905]; uit.stap = (t, v, w, r) => { if (v < .02) return; const o = { x: b.x + tussen(-5, 5), y: b.y, z: b.z + tussen(-5, 5) }, druk = 1 + 3 * (b.onrust ?? 0); const l = Math.max(.08, waarde('vee')); if (keer('blaat' + b.naam, t, 14 / druk, 70 / druk / l)) klank('geit', { ...o, v: (b.v ?? 1) * tussen(.4, 1) }); if (keer('bel' + b.naam, t, .5 / druk, 5 / druk / l)) { const n = punt('vee', o, 20, (b.v ?? 1) * tussen(.3, 1)), f = rij[Math.floor(R() * 3)]; for (let j = 0, m = 1 + R() * 3; j < m; j++) bel(n, t + .01 + j * tussen(.12, .3), f, .05 * tussen(.4, 1)); } }; }
    else if (b.soort === 'zeil') { const s = k.G(0, g), a = lus('zeil', s); uit.stap = (t, v, w) => { if (v < .02 || w < .22) { zacht(s.gain, 0, t); return; } a(t); zacht(s.gain, 2 * windmaat(w) * glad(.2, .6, w) * (.75 + .25 * Math.sin(t * 1.3 + 2 * Math.sin(t * .47))), t, .2); }; }
    /* onder een zeil hoor je dezelfde regen, iets gedempt */
    else if (b.soort === 'tent') { const s = k.G(0, k.F('lowpass', 2600, .4, g)), a = lus('regen', s); uit.stap = (t, v, w, r) => { if (v < .02 || r < .01) { zacht(s.gain, 0, t); return; } a(t); zacht(s.gain, .5 * r, t, .8); }; }
    else if (LUS.has(b.soort)) { const a = lus(b.soort, g); uit.stap = (t, v) => { if (v > .004) a(t); }; }
    return uit;
  }

  /* een vast muziekstuk (variant a, b, c) in plaats van de muziek die het spel zelf maakt; het loopt als stroom binnen, dus zonder lang laden */
  let liedEl = null, liedG = null; function lied() { if (eigen) return; const n = KIES.muziek === 'oud' || KIES.muziek === 'thema' ? null : KIES.muziek; if (liedEl && liedEl.dataset.n !== n) { liedEl.pause(); liedG.disconnect(); liedEl = null; } if (!n || n === 'geen') return; if (!liedEl) { liedEl = document.createElement('audio'); liedEl.dataset.n = n; liedEl.src = map + 'var/muziek-' + n + '.mp3'; liedEl.loop = true; liedG = k.G(0, k.muz); ac.createMediaElementSource(liedEl).connect(liedG); liedG.gain.setTargetAtTime(.45, nu(), 2); } if (aan.muziek && liedEl.paused) liedEl.play().catch(() => {}); if (!aan.muziek) liedEl.pause(); }
  const zichtbaar = () => { if (!ac || !volg.speelt) return; if (document.hidden) { ac.suspend(); stilte?.pause(); liedEl?.pause(); } else { ac.resume(); wekIPhone(); } };
  return {
    S, LAGEN, KLANKEN: Object.keys(KLANK), get keuze() { return { ...KIES }; },
    /* andere variant van een geluid ('geen' = stil); geeft een belofte zodra ze geladen is */
    async kies(n, v) { if (!VAR[n]) return console.warn('geen varianten van', n); KIES[n] = v; if (k && n !== 'muziek') { if (!LUS.has(n) || eigen) await Promise.all(soorten(n).map(v => haal(best(n, v)))); } },
    /* start en hervat; geeft true zodra er geluid is. De opnames laden intussen, wind en regen klinken meteen. */
    async start() { if (!eigen) wekIPhone(); if (!k) { bouw(); klaar = laad(); if (!eigen) document.addEventListener('visibilitychange', zichtbaar); } if (eigen) { await klaar; return true; } volg.speelt = true; await ac.resume(); if (!wekker) wekker = setInterval(stap, N.ms); return ac.state === 'running'; },
    async stop() { volg.speelt = false; clearInterval(wekker); wekker = 0; stilte?.pause(); liedEl?.pause(); await ac?.suspend(); },
    get speelt() { return !!volg.speelt; }, get geladen() { return klaar; }, get muziek() { return k?.muziek; }, get thema() { return k?.thema; }, get context() { return ac; },
    zet(o) { Object.assign(S, o); }, oor(x, y, z, rx = 1, rz = 0) { const l = Math.hypot(rx, rz) || 1; oor[0] = x; oor[1] = y; oor[2] = z; oor[3] = rx / l; oor[4] = rz / l; },
    blik({ cam, punt: q, rechts = [1, 0], volg: wie = null }) { M.volg = wie; this.oor(cam.x, cam.y, cam.z, ...rechts); M.doel = [q.x, q.y, q.z]; if (!M.aan) { M.aan = true; M.t = null; } }, wereld(o) { Object.assign(land, o); }, get mix() { return M; }, get peil() { return PEIL; }, waarde,
    /* ander toestel of zwaar belast: 'vol', 'midden' of 'licht'; al uitgepakt geluid blijft tot het vervangen wordt */
    niveau(n) { if (!NIVEAU[n] || N === NIVEAU[n]) return; N = NIVEAU[n]; if (wekker) { clearInterval(wekker); wekker = setInterval(stap, N.ms); } }, get lagen() { return k?.mix; }, get stemmen() { const t = k ? nu() : 0; return stemmen.filter(q => q.eind > t).length; }, get geheugen() { return k ? totaal() / 1e6 : 0; }, get delen() { return { los: bytes / 1e6, lussen: Object.fromEntries([...lussen].map(L => [L.n, +(L.bytes / 1e6).toFixed(1)])) }; }, aandacht,
    bron(naam, o) { const b = bronnen.get(naam); if (!o) { if (b) { b.v = 0; b.weg = k ? nu() + 2 : 0; if (!b.k) bronnen.delete(naam); } } else if (b) Object.assign(b, o, { weg: 0 }); else if (SOORT[o.soort]) bronnen.set(naam, { v: 1, ...o, naam }); else console.warn('onbekende bron:', o.soort); },
    /* een stem uit geluid/stemmen (stemklank.js); gebeurt het in beeld, dan wijken wind en zee even */
    spraak(p, i, o) { if (!k || !loopt()) return Promise.resolve(0); if (M.aan && Math.hypot(o.x - M.punt[0], o.z - M.punt[2]) < 15) M.laatst = nu(); return (k.spraak ??= maakSpraak(ac, map, punt, nu))(p, i, o); },
    laag(n, v) { aan[n] = !!v; if (k) zacht(k.laag[n].gain, v === true ? 1 : +v, nu(), .3); }, volume(v) { hard = v; if (k) zacht(k.uit.gain, v, nu(), .15); },
    /* geluiden vooraf binnenhalen, bijvoorbeeld die van het dorp */ haal: L => Promise.all([...L].filter(n => VAR[n]).flatMap(n => soorten(n).map(v => haal(best(n, v))))),
    klank, golf, donder, stap, gebeurtenis: (n, o) => k?.muziek.cue(n, o),
  };
}
