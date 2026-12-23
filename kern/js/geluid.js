/* Kern: het geluid van jaar 1, als los onderdeel. Kent geen three.js en geen spelregels: wie het gebruikt, zegt waar het oor is, waar iets klinkt en wat voor weer het is.

   const G = maakGeluid({ map: './geluid/' });
   knop.onclick = () => G.start();                       // browsers laten geluid pas toe na een tik van de speler
   G.oor(cam.x, cam.y, cam.z, rechts.x, rechts.z);       // elk beeld of enkele keren per seconde; rechts = de rechterkant van het beeld
   G.zet({ seizoen: 'droog', uur: 15, wind: .2, regen: 0, sneeuw: 0, bos: .5 });
   G.bron('vuur', { soort: 'vuur', x, y, z, v: 1 });     // zelfde naam opnieuw = verplaatsen; v: 0 = uit; G.bron('vuur', null) = weg
   G.klank('bijl', { x, y, z, v: 1 });                   // één geluid, op het ogenblik dat je het ziet
   G.golf({ x, z, v });                                  // een golf die op het strand breekt; roep dit op samen met het beeld
   G.donder(900);                                        // bliksem op 900 m: de klap komt vanzelf later

   Doorlopende geluiden zijn ruis die hier berekend wordt (wind, regen) of een opname in een lus (zee, vuur, cicaden).
   Dieren en donder zijn opnames; bronnen en licenties staan in geluid/BRONNEN.md. */
import { createMuziek } from './muziek.js';
import { STUK } from './geluiddata.js';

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
export function maakGeluid({ map = './geluid/', ac: eigen = null } = {}) {
  let ac = null, k = null, klaar = null, wekker = 0, hard = 1;
  const S = { seizoen: 'droog', naar: null, t: 0, uur: 15, wind: .2, regen: 0, sneeuw: 0, bos: .5, plek: { zee: .5, dorp: .5 }, welzijn: .6 }, aan = Object.fromEntries(LAGEN.map(n => [n, true])), oor = [0, 0, 0, 1, 0], bronnen = new Map(), volg = {};

  /* ---------- opbouw: pas na de eerste tik van de speler ---------- */
  function bouw() {
    ac = eigen ?? new (window.AudioContext || window.webkitAudioContext)();
    const G = (v = 0, naar) => { const g = ac.createGain(); g.gain.value = v; if (naar) g.connect(naar); return g; }, F = (type, f, q = .7, naar) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (naar) b.connect(naar); return b; };
    const rem = ac.createDynamicsCompressor(); rem.threshold.value = -14; rem.ratio.value = 4; rem.attack.value = .004; rem.release.value = .3;
    /* plafond: wat dan nog te luid is, wordt zacht afgerond in plaats van te kraken */
    const plafond = ac.createWaveShaper(); plafond.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 512 - 1, a = Math.abs(x); return Math.sign(x) * (a < .55 ? a : .55 + .37 * Math.tanh((a - .55) / .37)); }); rem.connect(plafond).connect(ac.destination);
    /* bed = alles wat doorloopt; het wijkt even opzij voor een klap (donder, vallende boom), anders verdrinkt die in regen en wind */
    const uit = G(hard, rem), bed = G(1, uit), laag = {}; for (const n of LAGEN) laag[n] = G(aan[n] ? 1 : 0, /wind|zee|beek|regen/.test(n) ? bed : uit);
    /* galm van een vallei: weinig, laat en dof */
    const galm = ac.createConvolver(), sr = ac.sampleRate; { const n = Math.floor(sr * 2.6), b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += ((R() * 2 - 1) - l) * (.5 - .4 * i / n); d[i] = l * Math.pow(1 - i / n, 3) * Math.min(1, i / (sr * .03)); } } galm.buffer = b; } const galmUit = G(.5, uit); galm.connect(galmUit);
    /* roze ruis, links en rechts verschillend, zodat wind en regen breed klinken; het eind loopt over in het begin */
    const lus = (sec, vul) => { const n = Math.floor(sr * sec), x = Math.floor(sr * .5), b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const t = new Float32Array(n + x); vul(t); const d = b.getChannelData(c); d.set(t.subarray(0, n)); for (let i = 0; i < x; i++) { const w = i / x; d[i] = t[i] * Math.sqrt(w) + t[n + i] * Math.sqrt(1 - w); } } return b; };
    const ruis = lus(7, d => { let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; a = .99765 * a + w * .099; b = .963 * b + w * .2965; c = .57 * c + w * 1.0527; d[i] = (a + b + c + w * .1848) * .11; } });
    /* regen: duizenden losse druppels in plaats van ruis. fijn = op blad en aarde, dof = op gespannen zeil */
    const drup = (aantal, lo, hi, duur) => d => { const m = aantal * d.length / sr; for (let j = 0; j < m; j++) { const p = Math.floor(R() * d.length), f = tussen(lo, hi) * 6.283 / sr, a = .05 + .5 * R() ** 5, n = Math.floor(sr * duur * tussen(.5, 1.5)); for (let i = 0; i < n && p + i < d.length; i++) d[p + i] += a * Math.exp(-5 * i / n) * Math.sin(f * i) * (i < 6 ? i / 6 : 1); } };
    const fijn = lus(4, drup(2600, 1500, 7500, .004)), dof = lus(5, drup(110, 170, 520, .035));
    const speel = (buf, naar, tempo = 1) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = tempo; s.connect(naar); s.start(0, R() * buf.duration); return s; };
    /* wind: een diepe romp, het lijf, ritselend blad, en gefluit rond stammen en touwen bij harde wind */
    const wind = { diep: G(0, laag.wind), lijf: G(0, laag.wind), blad: G(0, laag.wind), fluit: G(0, laag.wind) }; wind.lijfF = F('bandpass', 420, .5, wind.lijf); wind.bladF = F('bandpass', 3400, .5, wind.blad); speel(ruis, F('lowpass', 150, .7, wind.diep), .8); speel(ruis, wind.lijfF, .9); speel(ruis, wind.bladF, 1.1); wind.pijp = [[610, 16], [930, 22]].map(([f, q]) => { const b = F('bandpass', f, q, wind.fluit); speel(ruis, b); return b; });
    const regen = { fijn: G(0, laag.regen), dof: G(0, laag.regen) }; regen.F = F('lowpass', 9000, .5, regen.fijn); speel(fijn, regen.F); speel(ruis, F('bandpass', 1500, .3, regen.dof));
    /* boomkrekels: drie zuivere tonen met elk een eigen ritme */
    const krekels = [[2790, 41, 1.13, -.7], [2930, 47, .87, .5], [3080, 38, .71, .1]].map(([f, tril, tempo, p]) => { const g = G(0), a = G(.5, g), o = ac.createOscillator(), l = ac.createOscillator(), lg = G(.5, a.gain), pn = ac.createStereoPanner(); o.frequency.value = f; l.frequency.value = tril; l.connect(lg); o.connect(a); pn.pan.value = p; g.connect(pn).connect(laag.insecten); o.start(); l.start(); return { g, tempo, f: R() * 9 }; });
    const cicade = { g: G(0, laag.insecten) }; const muz = G(1, laag.muziek);
    k = { G, F, uit, bed, laag, galm, ruis, dof, speel, wind, regen, krekels, cicade, opname: {}, muziek: createMuziek({ ac, out: muz, rev: galm, noise: ruis }) };
  }
  /* opnames: één voor één, elk geluid speelt zodra het binnen is. Lukt er een niet, dan ontbreekt alleen dat geluid. */
  async function laad() { await Promise.all(Object.keys(STUK).map(async n => { try { const r = await fetch(map + n + '.mp3'); if (!r.ok) throw new Error(r.status); const b = await ac.decodeAudioData(await r.arrayBuffer()); k.opname[n] = b; if (n === 'cicade') k.speelCicade = draai(n, k.cicade.g); } catch (e) { console.warn('geluid ontbreekt:', n, e); } })); }
  /* een opname eindeloos: twee spelers die telkens in elkaar overvloeien, dus geen hoorbare naad */
  function draai(n, naar, tempo = 1) { const b = k.opname[n], x = 2.5, L = b.duration / tempo - x - .1; let volgende = 0; const los = []; return { stap(t) { if (t < volgende - .5) return; const s = ac.createBufferSource(), g = k.G(0, naar), t0 = Math.max(t, volgende), eerst = !volgende, o = eerst ? R() * (b.duration - 3 * x * tempo) : 0, l = L - o / tempo; s.buffer = b; s.playbackRate.value = tempo; s.connect(g); const c = Float32Array.from({ length: 17 }, (_, i) => Math.sin(i / 16 * Math.PI / 2)); g.gain.setValueAtTime(0, t0); g.gain.setValueCurveAtTime(c, t0 + .001, x); g.gain.setValueCurveAtTime(c.slice().reverse(), t0 + Math.max(l, x + .01), x); s.start(t0, o); s.stop(t0 + Math.max(l, x + .01) + x + .05); volgende = t0 + Math.max(l, x + .01); los.push(s); if (los.length > 3) los.shift(); }, stop() { for (const s of los) try { s.stop(); } catch { /* al gestopt */ } } }; }

  /* ---------- ruimte: hoe sterk, hoe dof en van welke kant ---------- */
  function plaats(o, half) { if (o?.x == null) return { v: 1, dof: 1, pan: o?.pan ?? 0, d: 0 }; const dx = o.x - oor[0], dz = o.z - oor[2], dy = (o.y ?? oor[1]) - oor[1], d = Math.hypot(dx, dy, dz) || .01; return { v: 1 / (1 + (d / half) ** 2) ** .75, dof: Math.exp(-d / 160) * (1 - .35 * S.sneeuw), pan: klem((dx * oor[3] + dz * oor[4]) / d * Math.min(1, d / 6), -1, 1) * .8, d }; }
  /* één los geluid: naar een laag, met afstand, richting en een beetje galm */
  function punt(laag, o, half, v = 1, nat = .25) { const p = plaats(o, half), g = k.G(v * p.v * (o?.v ?? 1), null), f = k.F('lowpass', 300 + 15000 * p.dof ** 2, .4), pn = ac.createStereoPanner(); pn.pan.value = p.pan; g.connect(f).connect(pn).connect(k.laag[laag]); const z = k.G(nat * Math.min(1, .3 + p.d / 60), k.galm); pn.connect(z); return aan[laag] && g.gain.value > .0015 ? g : null; }
  const stukje = (n, naar, t, { i, tempo = 1, v = 1 } = {}) => { const b = k.opname[n], L = STUK[n]; if (!b || !naar || !L?.length) return 0; const [o, d] = L[i ?? Math.floor(R() * L.length)], s = ac.createBufferSource(), g = k.G(v, naar); s.buffer = b; s.playbackRate.value = tempo; s.connect(g); s.start(t, o, d); return d / tempo; };
  const tik = (naar, t, type, f, q, v, duur, op = .003) => { if (!naar) return; const s = ac.createBufferSource(), b = k.F(type, f, q), g = k.G(0, naar); s.buffer = k.ruis; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + op); g.gain.exponentialRampToValueAtTime(.0004, t + op + duur); s.connect(b).connect(g); s.start(t, R() * 6); s.stop(t + op + duur + .02); return b; };
  const toon = (naar, t, f0, f1, v, duur, type = 'sine') => { if (!naar) return; const o = ac.createOscillator(), g = k.G(0, naar); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + duur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.0004, t + duur); o.connect(g); o.start(t); o.stop(t + duur + .02); };

  /* ---------- losse geluiden bij wat je ziet gebeuren ---------- */
  const wijk = (t, diep, duur) => { const p = k.bed.gain; p.cancelScheduledValues(t); p.setTargetAtTime(diep, t, .03); p.setTargetAtTime(1, t + duur, 1.2); };
  const hout = (n, t, f, v, duur) => { for (const [r, a] of [[1, 1], [2.42, .55], [3.9, .3]]) toon(n, t, f * r, f * r * .97, v * a, duur / Math.sqrt(r)); };
  /* een vezel die breekt: een opname als die er is, anders een korte droge knap */
  const knap = (n, t, tempo, v) => { if (k.opname.hout) return stukje('hout', n, t, { tempo, v }); hout(n, t, 420 * tempo, .3 * v, .05); tik(n, t, 'bandpass', 1900 * tempo, .8, 2 * v, .035, .001); if (R() < .5) tik(n, t + tussen(.02, .07), 'bandpass', 2600 * tempo, .8, 1.2 * v, .03, .001); };
  const KLANK = {
    bijl: [34, (n, t) => { hout(n, t, tussen(165, 215), .5, .13); tik(n, t, 'bandpass', tussen(1300, 1900), 1.2, 1.5, .05, .001); if (R() < .4) tik(n, t + .12, 'highpass', 3500, .5, .12, .1); }],
    klief: [34, (n, t) => { hout(n, t, tussen(120, 150), .7, .16); tik(n, t, 'bandpass', 900, .8, 1.8, .07, .001); for (let j = 0; j < 3; j++) hout(n, t + tussen(.18, .5), tussen(260, 420), .16, .1); }],
    paal: [30, (n, t) => { toon(n, t, 105, 72, .9, .2); tik(n, t, 'lowpass', 420, .7, 1.6, .1, .002); }],
    hout: [16, (n, t) => hout(n, t, tussen(190, 340), .35, .12)],
    stenen: [18, (n, t) => { for (let j = 0, m = 2 + R() * 3; j < m; j++) { const s = t + j * tussen(.06, .16), f = tussen(900, 2100); toon(n, s, f, f * .96, .09, .05); toon(n, s, f * 2.3, f * 2.2, .04, .03); tik(n, s, 'bandpass', 1700, .7, .5, .04, .001); } }],
    spade: [18, (n, t) => { const b = tik(n, t, 'bandpass', 2600, .7, .7, .24, .05); b?.frequency.exponentialRampToValueAtTime(900, t + .28); tik(n, t + .55, 'lowpass', 600, .6, .9, .22, .02); }],
    riet: [14, (n, t) => { for (let j = 0; j < 7; j++) tik(n, t + j * tussen(.03, .09), 'bandpass', tussen(3200, 6500), 1.2, tussen(.4, 1.3), .07, .012); }],
    twijg: [14, (n, t) => { const f = tussen(300, 460); for (let j = 0; j < 4; j++) toon(n, t + j * tussen(.05, .1), f * (1 + j * .06), f * (1.08 + j * .06), .05, .05, 'sawtooth'); tik(n, t + .1, 'bandpass', 2400, .8, .8, .18, .05); }],
    kraak: [60, (n, t) => { wijk(t, .6, 2); for (let j = 0, s = t; j < 9; j++) { knap(n, s, tussen(.5, .75), .5 + j * .07); s += tussen(.08, .5) * (1 - j * .07); } }],
    val: [90, (n, t) => { wijk(t, .4, 1); tik(n, t, 'highpass', 1800, .4, 1.3, 1.9, .25); tik(n, t, 'lowpass', 190, .8, 3.6, 1.1, .02); toon(n, t, 62, 34, .7, .8); for (let j = 0; j < 9; j++) knap(n, t + tussen(.02, 1.1), tussen(.55, 1), tussen(.4, 1)); }],
    zeillos: [40, (n, t) => { knap(n, t, 1.2, .5); for (let j = 0; j < 9; j++) tik(n, t + .05 + j * tussen(.07, .13), 'lowpass', tussen(500, 1200), .7, 1.6 * (1 - j * .08), .09, .008); }],
    riem: [22, (n, t) => { toon(n, t, 210, 260, .05, .22, 'sawtooth'); const b = tik(n, t + .15, 'bandpass', 900, .7, .6, .5, .08); b?.frequency.exponentialRampToValueAtTime(2200, t + .7); for (let j = 0; j < 5; j++) { const f = tussen(700, 1500); toon(n, t + .75 + j * tussen(.05, .14), f, f * 1.5, .05, .05); } }],
    kiel: [34, (n, t) => { for (let j = 0; j < 26; j++) tik(n, t + j * .05 + R() * .04, 'bandpass', tussen(700, 2600), 1.5, tussen(.25, .8) * (1 - j / 34), .05, .004); tik(n, t, 'lowpass', 220, .7, 2, 1.1, .08); hout(n, t + 1.2, 110, .4, .25); }],
    plons: [20, (n, t) => { const b = tik(n, t, 'bandpass', 700, .5, 1.1, .4, .02); b?.frequency.exponentialRampToValueAtTime(2600, t + .3); for (let j = 0; j < 5; j++) { const f = tussen(500, 1300); toon(n, t + tussen(.1, .5), f, f * 1.7, .07, .06); } }],
    geit: [26, (n, t) => stukje('geiten', n, t, { tempo: tussen(.94, 1.08), v: .9 }), 'vee'],
    ezel: [45, (n, t) => stukje('ezel', n, t, { v: .9 }), 'vee'],
    meeuw: [60, (n, t) => stukje('meeuw', n, t, { v: .8 }), 'vogels'],
    bel: [20, (n, t) => bel(n, t, tussen(620, 980)), 'vee'],
  };
  const bel = (n, t, f, v = .1) => { for (const [r, a, d] of [[1, 1, .5], [1.51, .6, .35], [2.27, .45, .22], [3.4, .25, .12]]) toon(n, t, f * r, f * r * .997, v * a, d); tik(n, t, 'bandpass', f * 3, 2, v * .8, .02, .001); };
  function klank(naam, o = {}) { if (!k || !loopt()) return; const q = KLANK[naam]; if (!q) return console.warn('onbekend geluid:', naam); const n = punt(q[2] ?? 'werk', o, q[0]); if (n) q[1](n, nu() + (o.over ?? 0) + .01); }
  /* golf op kiezel: aanzwellen, breken, en dan het water dat tussen de stenen terugloopt */
  function golf(o = {}) { if (!k || !loopt()) return; volg.golf = nu(); const v = o.v ?? .5, n = punt('zee', { ...o, v: 1 }, 40, .3 + .9 * v, .1); if (!n) return; const t = nu() + .02, op = 1.1 - .5 * v, s = ac.createBufferSource(), f = k.F('lowpass', 350, .5), g = k.G(0, n); s.buffer = k.ruis; s.loop = true; s.connect(f).connect(g); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1400 + 3000 * v, t + op); f.frequency.exponentialRampToValueAtTime(500, t + op + 2.2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + op * .7); g.gain.linearRampToValueAtTime(1.1, t + op); g.gain.exponentialRampToValueAtTime(.12, t + op + 1.6); g.gain.linearRampToValueAtTime(0, t + op + 3.4); s.start(t, R() * 6); s.stop(t + op + 3.5); tik(n, t + op + .7, 'bandpass', 5200, .6, .35 + .3 * v, 2.6, .9); }
  /* geluid legt 340 m per seconde af: eerst het licht, dan de klap; hoe verder, hoe doffer en langer */
  function donder(afstand = 1500, o = {}) { if (!k || !loopt()) return; const t = nu() + (o.meteen ? 0 : afstand / 340) + .02, dichtbij = afstand < 1100; wijk(t, dichtbij ? .35 : .65, dichtbij ? 1.4 : 2.5); const n = k.F('lowpass', klem(9e6 / afstand / afstand * 900, 220, 9000), .4), g = k.G(klem(1.25 - afstand / 4200, .22, 1.15), k.laag.donder), pn = ac.createStereoPanner(); pn.pan.value = o.pan ?? tussen(-.5, .5); n.connect(pn).connect(g); g.connect(k.G(.5, k.galm)); stukje(dichtbij && STUK.donderdicht ? 'donderdicht' : 'donderver', n, t, { tempo: tussen(.86, 1.02) }); if (dichtbij) { tik(n, t, 'highpass', 1200, .4, 1.4, .3, .002); toon(n, t + .03, 58, 32, .8, 1.3); } }

  /* ---------- enkele keren per seconde: alles bijsturen ---------- */
  const nu = () => volg.nu ?? ac.currentTime, loopt = () => !!eigen || ac.state === 'running';
  const zacht = (p, v, t, s = .5) => p.setTargetAtTime(v, t, s);
  const keer = (n, t, min, max) => { if (volg[n] == null) { volg[n] = t + R() * Math.min(max, 12); return false; } if (t < volg[n]) return false; volg[n] = t + tussen(min, max); return true; };
  function stap(t0) {
    if (!k) return; if (t0 != null) volg.nu = t0; else if (ac.state !== 'running') return; const t = nu();
    const A = LEVEN[S.seizoen], B = LEVEN[S.naar ?? S.seizoen], L = n => A[n] + (B[n] - A[n]) * S.t, u = S.uur, dag = glad(5.2, 7, u) * (1 - glad(19.5, 21, u)), nacht = 1 - dag, w = klem(S.wind), r = klem(S.regen), hoog = glad(60, 260, oor[1] - (S.grond ?? 0)), stil = (1 - glad(.03, .25, r)) * (1 - glad(.45, .8, w));
    /* wind: de vlagen komen van wie S.wind zet; bij zachte wind ademt hij hier traag */
    const adem = .72 + .28 * Math.sin(t * .31 + 1.7 * Math.sin(t * .083)), q = w * (w < .5 ? adem : 1), W = k.wind;
    zacht(W.diep.gain, 1.0 * q ** 1.6 * (1 + .5 * hoog), t); zacht(W.lijf.gain, .05 + .62 * q ** 1.35, t); zacht(W.lijfF.frequency, 260 + 620 * q + 90 * hoog, t); zacht(W.blad.gain, (.14 * q + .7 * q ** 2) * L('blad') * (.3 + .7 * S.bos) * (1 - .6 * hoog), t, .35); zacht(W.fluit.gain, 1.7 * glad(.45, 1, w) * (1 - .5 * L('blad')) + .5 * glad(.15, .5, w) * (1 - L('blad')), t); W.pijp.forEach((b, i) => zacht(b.frequency, [560, 860][i] * (1 + .32 * q + .05 * Math.sin(t * (.7 + i * .4))), t, .4));
    zacht(k.regen.fijn.gain, .4 * r ** .8 * (1 - .4 * hoog), t, .8); zacht(k.regen.dof.gain, .15 * r ** 1.3, t, .8); zacht(k.regen.F.frequency, 4200 + 5000 * r, t, .8);
    const zon = dag * stil; zacht(k.cicade.g.gain, .26 * L('cicade') * zon * glad(9, 11, u) * (1 - glad(18, 19.5, u)) * (.3 + .7 * S.bos) * (.7 + .3 * Math.sin(t * .21)) * (1 - .7 * hoog), t, 1.5); if (k.cicade.g.gain.value > .0005 || L('cicade') * zon > .05) k.speelCicade?.stap(t);
    for (const c of k.krekels) zacht(c.g.gain, .026 * L('krekel') * nacht * stil * (1 - .8 * hoog) * (Math.sin(t * c.tempo * 3.6 + c.f) > -.2 ? 1 : 0) * (.6 + .4 * Math.sin(t * .13 + c.f)), t, .05);
    /* vogels: de merel vooral vroeg en laat, de dwergooruil 's nachts, elk een tijdje op dezelfde plek */
    const zang = L('merel') * stil * (glad(4.6, 5.6, u) * (1 - glad(8, 11, u)) + .22 * dag + glad(17.5, 19, u) * (1 - glad(20.4, 21.2, u))); if (zang > .03 && keer('merel', t, 3.2, 5 + 7 / Math.max(.2, zang))) { if (!(volg.merelTot > t)) { volg.merelTot = t + tussen(30, 80); volg.merelP = { pan: tussen(-.8, .8), v: tussen(.35, .9) }; } stukje('merel', punt('vogels', volg.merelP, 1, .3, .8), t + .02, { tempo: tussen(.97, 1.03) }); }
    const uil = L('uil') * nacht * stil; if (uil > .05) { if (!(volg.uilTot > t) && keer('uilrust', t, 25, 90)) { volg.uilTot = t + tussen(25, 70); volg.uilP = { pan: tussen(-.8, .8), f: tussen(1180, 1330), v: tussen(.4, 1) }; } if (volg.uilTot > t && keer('uil', t, 2.5, 2.9)) { const p = volg.uilP, n = punt('vogels', p, 1, 1, 1.4); if (n) { const t = nu() + .03, o = ac.createOscillator(), g = k.G(0, n); o.frequency.setValueAtTime(p.f * 1.03, t); o.frequency.linearRampToValueAtTime(p.f * .97, t + .22); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .05); g.gain.setValueAtTime(.08, t + .13); g.gain.linearRampToValueAtTime(0, t + .24); o.connect(g); o.start(t); o.stop(t + .26); } } }
    /* bronnen op hun plek */
    let zee = 0; for (const [naam, b] of bronnen) { const [half, laag] = SOORT[b.soort], p = plaats(b, b.half ?? half), v = p.v * (b.v ?? 1); b.k ??= maakBron(b, laag); zacht(b.k.g.gain, v, t, .3); zacht(b.k.f.frequency, 300 + 15000 * p.dof ** 2, t, .3); zacht(b.k.p.pan, p.pan * (b.soort === 'zee' ? .5 : 1), t, .3); b.k.stap?.(t, v, w, r, p); if (b.soort === 'zee') zee = Math.max(zee, v); if (b.weg && t > b.weg) { b.k.stop(); bronnen.delete(naam); } }
    if (zee > .08 && dag > .3 && w < .75 && r < .3 && keer('meeuw', t, 9, 34)) klank('meeuw', { pan: tussen(-.8, .8), v: .35 * Math.sqrt(zee) * tussen(.4, 1) });
    if (t - (volg.muz ?? -1) > .24) { volg.muz = t; const weer = w > .6 && r > .2 ? 'storm' : r > .12 ? 'regen' : S.sneeuw > .5 && S.seizoen === 'regen' ? 'bewolkt' : 'helder', i = JAAR.indexOf(S.seizoen); k.muziek.stemming({ welzijn: S.welzijn, spanning: w > .6 ? .6 : .2 }); k.muziek.tick({ aan: aan.muziek, uur: u, seizoen: [2, 3, 0, 0, 1, 1][i], zes: i, zesF: S.t * 8, weer, place: S.plek }, t); }
  }
  function maakBron(b, laag) {
    const g = k.G(0), f = k.F('lowpass', 9000, .4), p = ac.createStereoPanner(), los = []; g.connect(f).connect(p).connect(k.laag[laag]); const uit = { g, f, p, stop() { for (const s of los) s.stop(); p.disconnect(); } }, lus = (n, naar, tempo) => { let d = null; los.push({ stop: () => d?.stop() }); return t => { if (!k.opname[n]) return; d ??= draai(n, naar, tempo); d.stap(t); }; };
    if (b.soort === 'zee') { const rust = k.G(1, g), zwaarF = k.F('lowpass', 900, .5), zwaar = k.G(0, g), gr = k.G(0, g); zwaarF.connect(zwaar); los.push(k.speel(k.ruis, k.F('lowpass', 240, .6, gr))); const a = lus('zee', rust, 1), c = lus('zee', zwaarF, .62); uit.stap = (t, v, w) => { if (v < .004) return; a(t); const z = glad(.3, .95, w); if (z > .01) c(t); const mee = t - (volg.golf ?? -99) < 14; zacht(rust.gain, (mee ? .3 : .6) * (.55 + .8 * w), t); zacht(zwaar.gain, 1.3 * z, t); zacht(gr.gain, .08 + .9 * z * (.7 + .3 * Math.sin(t * .8)), t); }; }
    else if (b.soort === 'beek') { const a = k.F('bandpass', 900, 1.1, k.G(.55, g)), c = k.F('bandpass', 2300, .9, k.G(.4, g)); los.push(k.speel(k.ruis, a), k.speel(k.ruis, c, 1.2)); uit.stap = (t, v) => { if (v < .02) return; const s = b.stroom ?? .5; zacht(a.frequency, 520 + 500 * s + 180 * Math.sin(t * 2.3) + 120 * Math.sin(t * 5.1), t, .09); zacht(c.frequency, 1700 + 1300 * s + 400 * Math.sin(t * 3.7), t, .09); if (keer(b, t, .05, .28)) { const f = tussen(420, 1250); toon(g, t + .01, f, f * tussen(1.2, 1.7), .035 * R(), tussen(.03, .08)); } }; }
    else if (b.soort === 'vuur') { const a = lus('vuur', g, 1), gl = k.G(.22, g); los.push(k.speel(k.ruis, k.F('lowpass', 260, .5, gl), .7)); uit.stap = (t, v, w) => { if (v < .004) return; a(t); zacht(gl.gain, .16 + .3 * w + .07 * Math.sin(t * 5.3) * Math.sin(t * 1.9), t, .1); }; }
    else if (b.soort === 'wei') { const rij = [710, 790, 905]; uit.stap = (t, v, w, r) => { if (v < .02) return; const o = { x: b.x + tussen(-5, 5), y: b.y, z: b.z + tussen(-5, 5) }, druk = 1 + 3 * (b.onrust ?? 0), wakker = u => glad(5, 7, u) * (1 - glad(20, 22, u)); const l = .12 + .88 * wakker(S.uur); if (keer('blaat' + b.naam, t, 6 / druk, 30 / druk / l)) klank('geit', { ...o, v: (b.v ?? 1) * tussen(.4, 1) }); if (keer('bel' + b.naam, t, .5 / druk, 5 / druk / l)) { const n = punt('vee', o, 20, (b.v ?? 1) * tussen(.3, 1)), f = rij[Math.floor(R() * 3)]; for (let j = 0, m = 1 + R() * 3; j < m; j++) bel(n, t + .01 + j * tussen(.12, .3), f, .05 * tussen(.4, 1)); } }; }
    else if (b.soort === 'zeil') { uit.stap = (t, v, w) => { if (v < .02 || w < .22) return; if (keer('klap' + b.naam, t, .12, .15 + 1.6 * (1 - w) ** 2)) for (let j = 0, m = 1 + R() * 3 * w; j < m; j++) tik(g, t + .01 + j * tussen(.07, .14), 'lowpass', tussen(260, 480 + 900 * w), .8, 1.9 * w ** 1.5 * tussen(.4, 1), .08, .012); }; }
    else if (b.soort === 'tent') { const d = k.G(0, g); los.push(k.speel(k.dof, d)); uit.stap = (t, v, w, r) => zacht(d.gain, .7 * r, t, .8); }
    return uit;
  }

  const zichtbaar = () => { if (!ac || !volg.speelt) return; if (document.hidden) { ac.suspend(); stilte?.pause(); } else { ac.resume(); wekIPhone(); } };
  return {
    S, LAGEN, KLANKEN: Object.keys(KLANK).filter(n => n !== 'ezel' || STUK.ezel),
    /* start en hervat; geeft true zodra er geluid is. De opnames laden intussen, wind en regen klinken meteen. */
    async start() { if (!eigen) wekIPhone(); if (!k) { bouw(); klaar = laad(); if (!eigen) document.addEventListener('visibilitychange', zichtbaar); } if (eigen) { await klaar; return true; } volg.speelt = true; await ac.resume(); if (!wekker) wekker = setInterval(stap, 90); return ac.state === 'running'; },
    async stop() { volg.speelt = false; clearInterval(wekker); wekker = 0; stilte?.pause(); await ac?.suspend(); },
    get speelt() { return !!volg.speelt; }, get geladen() { return klaar; }, get muziek() { return k?.muziek; }, get context() { return ac; },
    zet(o) { Object.assign(S, o); }, oor(x, y, z, rx = 1, rz = 0) { const l = Math.hypot(rx, rz) || 1; oor[0] = x; oor[1] = y; oor[2] = z; oor[3] = rx / l; oor[4] = rz / l; },
    bron(naam, o) { const b = bronnen.get(naam); if (!o) { if (b) { b.v = 0; b.weg = k ? nu() + 2 : 0; if (!b.k) bronnen.delete(naam); } } else if (b) Object.assign(b, o, { weg: 0 }); else if (SOORT[o.soort]) bronnen.set(naam, { v: 1, ...o, naam }); else console.warn('onbekende bron:', o.soort); },
    laag(n, v) { aan[n] = !!v; if (k) zacht(k.laag[n].gain, v === true ? 1 : +v, nu(), .3); }, volume(v) { hard = v; if (k) zacht(k.uit.gain, v, nu(), .15); },
    klank, golf, donder, stap, gebeurtenis: (n, o) => k?.muziek.cue(n, o),
  };
}
