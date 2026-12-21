/* Kasteelbouwer – geluid van de wereld (spoor 1). Alles wordt ter plekke opgewekt, geen bestanden.
   Lagen: wind, water, krekels, vogels, geitenbellen, en muziek: bourdon op D, getokkelde snaren in D frygisch-dominant
   (D Es Fis G A Bes C), af en toe een lijsttrom. Volume per laag volgt de camera, de tijd van de dag en het seizoen. */
// iPhone: Web Audio valt onder 'ambient' en zwijgt bij de stilteschakelaar. Met audioSession 'playback'
// (Safari 17+) en een stil, lussend <audio>-element binnen de tik wordt het 'playback' en klinkt het wel.
let keepAlive = null;
export function unlockIOS() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  if (keepAlive) { keepAlive.play().catch(() => {}); return; }
  const sr = 8000, n = sr / 2, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, t) => { for (let k = 0; k < t.length; k++) v.setUint8(o + k, t.charCodeAt(k)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  keepAlive = document.createElement('audio'); keepAlive.src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  keepAlive.loop = true; keepAlive.setAttribute('playsinline', ''); keepAlive.volume = .01;
  keepAlive.play().catch(() => {});
}
import { createMuziek } from './muziek.js';
export function createAudio() {
  unlockIOS();
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const master = ac.createGain(); master.gain.value = 1;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  master.connect(comp).connect(ac.destination);
  const amb = ac.createGain(); amb.gain.value = 1; amb.connect(master);
  const mus = ac.createGain(); mus.gain.value = 1.2; mus.connect(master);
  // galm: korte gegenereerde impulsrespons
  const rev = ac.createConvolver(); { const n = ac.sampleRate * 2.4, b = ac.createBuffer(2, n, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / n, 3.2); } rev.buffer = b; }
  const revG = ac.createGain(); revG.gain.value = .35; rev.connect(revG).connect(master);

  const noiseBuf = (() => { const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let last = 0; for (let k = 0; k < n; k++) { const wn = Math.random() * 2 - 1; last = (last + .02 * wn) / 1.02; d[k] = wn * .5 + last * 3; } return b; })();
  const MZ = createMuziek({ ac, out: mus, rev, noise: noiseBuf });
  const loopNoise = () => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.loopStart = Math.random(); s.start(); return s; };

  // wind
  const wind = loopNoise(), wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 500; wf.Q.value = .7;
  const wg = ac.createGain(); wg.gain.value = 0; wind.connect(wf).connect(wg).connect(amb);
  // water
  const water = loopNoise(), wa = ac.createBiquadFilter(); wa.type = 'bandpass'; wa.frequency.value = 1800; wa.Q.value = 1.4;
  const wa2 = ac.createBiquadFilter(); wa2.type = 'highshelf'; wa2.frequency.value = 3000; wa2.gain.value = 4;
  const wag = ac.createGain(); wag.gain.value = 0; water.connect(wa).connect(wa2).connect(wag).connect(amb);
  // waterval: een diep, breed gedruis (laagdoorlaat) met daarboven het sissen van de nevel
  const fallN = loopNoise(), fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 700; const fh = ac.createBiquadFilter(); fh.type = 'peaking'; fh.frequency.value = 3500; fh.gain.value = 5;
  const fag = ac.createGain(); fag.gain.value = 0; fallN.connect(fl).connect(fh).connect(fag).connect(amb);
  // cicaden (zomer, overdag): een scherp, schurend gezoem dat aanzwelt en wegvalt
  const cic = loopNoise(), cb = ac.createBiquadFilter(); cb.type = 'bandpass'; cb.frequency.value = 5200; cb.Q.value = 6;
  const cAm = ac.createGain(); cAm.gain.value = .5; const cLfo = ac.createOscillator(); cLfo.frequency.value = 42; const cLg = ac.createGain(); cLg.gain.value = .5; cLfo.connect(cLg).connect(cAm.gain); cLfo.start();
  const cG = ac.createGain(); cG.gain.value = 0; cic.connect(cb).connect(cAm).connect(cG).connect(amb);
  // regen: breed ruisen met een laag geroffel
  const rn = loopNoise(), rh = ac.createBiquadFilter(); rh.type = 'highpass'; rh.frequency.value = 900; const rl = ac.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 7000;
  const rG = ac.createGain(); rG.gain.value = 0; rn.connect(rh).connect(rl).connect(rG).connect(amb);
  const rn2 = loopNoise(), rlo = ac.createBiquadFilter(); rlo.type = 'lowpass'; rlo.frequency.value = 400; const rG2 = ac.createGain(); rG2.gain.value = 0; rn2.connect(rlo).connect(rG2).connect(amb);
  let nextFrog = 0;
  const frog = t => { const o = ac.createOscillator(), g = ac.createGain(), am = ac.createOscillator(), ag = ac.createGain(); o.type = 'square'; o.frequency.value = 340 + Math.random() * 140; am.frequency.value = 28 + Math.random() * 10; ag.gain.value = .5;
    am.connect(ag).connect(g.gain); const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.025, t + .03); g.gain.linearRampToValueAtTime(0, t + .35);
    const p = ac.createStereoPanner(); p.pan.value = Math.random() * 1.6 - .8; o.connect(f).connect(g).connect(p).connect(amb); o.start(t); am.start(t); o.stop(t + .4); am.stop(t + .4); };
  // krekels: hoge toon, in pulsjes
  const cr = ac.createOscillator(); cr.frequency.value = 4400; cr.type = 'sine';
  const crAm = ac.createGain(); crAm.gain.value = 0; const crG = ac.createGain(); crG.gain.value = 0;
  cr.connect(crAm).connect(crG).connect(amb); cr.start();
  const crLfo = ac.createOscillator(); crLfo.frequency.value = 28; const crLfoG = ac.createGain(); crLfoG.gain.value = .5; crLfo.connect(crLfoG).connect(crAm.gain); crLfo.start();
  // geluiden van de plek: via een filter dat dichtslaat als je uitzoomt (alles klinkt dan ver en gedempt)
  const farLP = ac.createBiquadFilter(); farLP.type = 'lowpass'; farLP.frequency.value = 9000; farLP.Q.value = .4;
  const env = ac.createGain(); env.gain.value = 1; env.connect(farLP).connect(amb);
  const pan = (node, v) => { const p = ac.createStereoPanner ? ac.createStereoPanner() : null; if (!p) { node.connect(env); return; } p.pan.value = v ?? (Math.random() * 1.4 - .7); node.connect(p).connect(env); };
  // zee: twee lagen ruis met een trage deining
  const sea = loopNoise(), seaF = ac.createBiquadFilter(); seaF.type = 'lowpass'; seaF.frequency.value = 520;
  const seaG = ac.createGain(); seaG.gain.value = 0; sea.connect(seaF).connect(seaG).connect(env);
  // stemmen: korte lettergrepen uit gefilterde ruis (geroezemoes)
  const syl = (t, lvl, low) => {
    const n = ac.createBufferSource(); n.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 5;
    const f0 = (low ? 260 : 420) + Math.random() * 380, d = .07 + Math.random() * .16;
    f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f0 * (.8 + Math.random() * .5), t + d);
    const f2 = ac.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 1300 + Math.random() * 900; f2.gain.value = 9; f2.Q.value = 3;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + .025); g.gain.exponentialRampToValueAtTime(.0005, t + d + .05);
    n.connect(f).connect(f2).connect(g); pan(g); n.start(t, Math.random() * 2); n.stop(t + d + .1);
  };
  // beitel op steen, hamer op aambeeld, hoeven, blaffen, blaten, kapelklok
  const tick = (t, lvl, f0, dec, partials) => {
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + .002); g.gain.exponentialRampToValueAtTime(.0005, t + dec);
    for (const [r, a] of partials) { const o = ac.createOscillator(); o.frequency.value = f0 * r; const og = ac.createGain(); og.gain.value = a; o.connect(og).connect(g); o.start(t); o.stop(t + dec + .05); }
    const n = ac.createBufferSource(); n.buffer = noiseBuf; const hf = ac.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 2500; const ng = ac.createGain(); ng.gain.setValueAtTime(lvl * .8, t); ng.gain.exponentialRampToValueAtTime(.0005, t + .04);
    n.connect(hf).connect(ng); pan(ng); n.start(t, Math.random()); n.stop(t + .06);
    pan(g); g.connect(rev);
  };
  const chisel = (t, lvl) => tick(t, lvl, 2600 + Math.random() * 900, .09, [[1, 1], [1.6, .4]]);
  const anvil = (t, lvl) => tick(t, lvl, 880, .9, [[1, 1], [2.7, .5], [4.4, .25]]);
  const hoof = (t, lvl) => { const n = ac.createBufferSource(); n.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 500; f.Q.value = 3; const g = ac.createGain(); g.gain.setValueAtTime(lvl, t); g.gain.exponentialRampToValueAtTime(.0005, t + .05); n.connect(f).connect(g); pan(g); n.start(t, Math.random()); n.stop(t + .07); };
  const voiceO = (t, lvl, f0, d, form, vib) => {
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * .8, t + d);
    if (vib) { const l = ac.createOscillator(); l.frequency.value = vib; const lg = ac.createGain(); lg.gain.value = f0 * .06; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d + .05); }
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = form; f.Q.value = 2.5;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + .02); g.gain.setValueAtTime(lvl, t + d * .6); g.gain.exponentialRampToValueAtTime(.0005, t + d);
    o.connect(f).connect(g); pan(g); g.connect(rev); o.start(t); o.stop(t + d + .05);
  };
  const bark = (t, lvl) => { voiceO(t, lvl, 520, .09, 1000); voiceO(t + .16, lvl * .8, 480, .09, 950); };
  const bleat = (t, lvl, goat) => voiceO(t, lvl, goat ? 360 : 260, .55 + Math.random() * .3, goat ? 1300 : 1000, goat ? 9 : 6);
  const church = (t, lvl) => { const g = ac.createGain(); g.gain.setValueAtTime(lvl, t); g.gain.exponentialRampToValueAtTime(.0005, t + 4); for (const [r, a] of [[.5, .5], [1, 1], [1.19, .5], [1.5, .3], [2, .25], [2.66, .15]]) { const o = ac.createOscillator(); o.frequency.value = 330 * r; const og = ac.createGain(); og.gain.value = a; o.connect(og).connect(g); o.start(t); o.stop(t + 4.1); } pan(g, 0); g.connect(rev); };
  const gullCry = (t, lvl) => { for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) voiceO(t + k * .28, lvl * (1 - k * .15), 1400 - k * 60, .22, 2300, 14); };
  const surf = (t, lvl) => { const n = ac.createBufferSource(); n.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(400, t + 2.5); const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + .35); g.gain.exponentialRampToValueAtTime(.0005, t + 3); n.connect(f).connect(g); pan(g); n.start(t, Math.random()); n.stop(t + 3.1); };
  const creak = (t, lvl) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(95, t + .5); const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 6; const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + .1); g.gain.exponentialRampToValueAtTime(.0005, t + .6); o.connect(f).connect(g); pan(g); o.start(t); o.stop(t + .7); };
  let nGull = 0, nSurf = 0, nCreak = 0;
  let nVil = 0, nChi = 0, nAnv = 0, nHoof = 0, nDog = 0, nBleat = 0, nChurch = ac.currentTime + 20;
  const S = { wind: 0, water: 0, night: 0, day: 1, summer: 1, herds: 0, music: true, on: true, height: 0 };
  let nextPhrase = ac.currentTime + 1.2, nextBird = ac.currentTime + 2, nextBell = ac.currentTime + 1, nextDrum = ac.currentTime + 12, phraseNo = 0;
  // getokkelde snaar (Karplus-Strong), als buffer per noot
  const cache = new Map();
  const pluck = (freq, when, vel = .5, pan = 0) => {
    const key = Math.round(freq * 10);
    if (!cache.has(key)) {
      const sr = ac.sampleRate, n = Math.floor(sr * 2.2), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), P = Math.floor(sr / freq), buf = new Float32Array(P);
      for (let k = 0; k < P; k++) buf[k] = Math.random() * 2 - 1;
      let idx = 0; for (let k = 0; k < n; k++) { const a = buf[idx], c = buf[(idx + 1) % P]; const v = (a + c) * .5 * .996; buf[idx] = v; d[k] = a; idx = (idx + 1) % P; }
      cache.set(key, b);
    }
    const s = ac.createBufferSource(); s.buffer = cache.get(key);
    const g = ac.createGain(); g.gain.value = vel * .9;
    const p = ac.createStereoPanner ? ac.createStereoPanner() : null; if (p) p.pan.value = pan;
    const hp = ac.createBiquadFilter(); hp.type = 'lowpass'; hp.frequency.value = 2600;
    s.connect(hp).connect(g); (p ? g.connect(p) : g).connect(mus); (p || g).connect(rev);
    s.start(when);
  };
  const SCALE = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17, 19]; // D frygisch-dominant
  const note = st => 146.83 * Math.pow(2, st / 12);
  // fluit (ney): sinus en driehoek, ademruis, een trage vibrato die pas na de aanzet komt
  const flute = (freq, when, dur, vel = .3, pan = 0) => {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = freq; o2.frequency.value = freq; lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, when); lg.gain.linearRampToValueAtTime(freq * .012, when + dur * .6);
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    const g2 = ac.createGain(); g2.gain.value = .35; o2.connect(g2).connect(g); o.connect(g);
    const br = ac.createBufferSource(); br.buffer = noiseBuf; const bf = ac.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = freq * 2; bf.Q.value = 3; const bg = ac.createGain(); bg.gain.value = .12; br.connect(bf).connect(bg).connect(g);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vel * .16, when + .12); g.gain.setValueAtTime(vel * .16, when + dur * .75); g.gain.linearRampToValueAtTime(0, when + dur);
    const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(mus); p.connect(rev);
    for (const x of [o, o2, lfo, br]) { x.start(when); x.stop(when + dur + .05); }
  };
  // muziek per plek: stad levendig met twee stemmen, dorp rustig getokkeld, zee en bergen de fluit, het fort laag en traag
  const pickPlace = () => { const P2 = S.place || {}; let sum = .35; for (const k in P2) sum += P2[k]; let r = Math.random() * sum; for (const k in P2) { r -= P2[k]; if (r < 0) return k; } return 'dorp'; };
  const phrase = t => {
    phraseNo++;
    const pl = pickPlace(); S._pl = pl;
    if (pl === 'zee' || pl === 'berg') {   // lange fluittonen, ver uit elkaar
      let pos = Math.floor(Math.random() * 4) + (pl === 'berg' ? 4 : 2), tt = t; const len = pl === 'berg' ? 2 + Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 4);
      for (let k = 0; k < len; k++) { pos = Math.max(0, Math.min(SCALE.length - 1, pos + [-2, -1, 1, 1, 0][Math.floor(Math.random() * 5)])); const d = (pl === 'berg' ? 1.6 : 1.1) + Math.random() * 1.2;
        flute(note(SCALE[k === len - 1 ? 0 : pos]) * 2, tt, d, .45, (Math.random() - .5) * .8); tt += d * .85; }
      if (pl === 'zee' && Math.random() < .5) pluck(note(0), t + .4, .3, -.3);
      return tt + (pl === 'berg' ? 4 : 1.5);
    }
    const tempo = pl === 'stad' ? .62 : pl === 'fort' ? 1.35 : 1, oct = pl === 'fort' ? .5 : 1;
    let pos = Math.floor(Math.random() * 5) + 2, tt = t;
    const len = (pl === 'stad' ? 6 : 3) + Math.floor(Math.random() * 6);
    for (let k = 0; k < len; k++) {
      pos = Math.max(0, Math.min(SCALE.length - 1, pos + [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)]));
      const last = k === len - 1;
      pluck(note(SCALE[last ? (Math.random() < .5 ? 0 : 4) : pos]) * oct, tt, .35 + Math.random() * .25, (Math.random() - .5) * .5);
      if (Math.random() < .25 && !last) pluck(note(SCALE[pos]) * oct, tt + .09, .25, 0); // tremolo-achtige herhaling
      if (pl === 'stad' && k % 2 === 0) pluck(note(SCALE[Math.max(0, pos - 2)]) * .5, tt, .28, .4);   // een tweede stem eronder
      tt += [.28, .28, .42, .56, .84][Math.floor(Math.random() * 5)] * tempo;
    }
    return tt;
  };
  const drum = (t, low) => {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(low ? 95 : 180, t); o.frequency.exponentialRampToValueAtTime(low ? 48 : 120, t + .25);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(low ? .45 : .18, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + (low ? .6 : .18));
    o.connect(g).connect(mus); g.connect(rev); o.start(t); o.stop(t + .7);
    if (!low) { const n = ac.createBufferSource(); n.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; const ng = ac.createGain(); ng.gain.setValueAtTime(.12, t); ng.gain.exponentialRampToValueAtTime(.001, t + .08); n.connect(f).connect(ng).connect(mus); n.start(t, Math.random()); n.stop(t + .1); }
  };
  const bird = t => {
    const o = ac.createOscillator(), g = ac.createGain(), base = 2400 + Math.random() * 1800;
    let tt = t; g.gain.setValueAtTime(0, t);
    for (let k = 0, n = 2 + Math.floor(Math.random() * 4); k < n; k++) { o.frequency.setValueAtTime(base, tt); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * .5), tt + .06); g.gain.linearRampToValueAtTime(.05, tt + .01); g.gain.linearRampToValueAtTime(0, tt + .08); tt += .1 + Math.random() * .06; }
    const p = ac.createStereoPanner(); p.pan.value = Math.random() * 2 - 1;
    o.connect(g).connect(p).connect(amb); o.start(t); o.stop(tt + .1);
  };
  const bell = t => {
    const f0 = 900 + Math.random() * 500, g = ac.createGain(); g.gain.setValueAtTime(.0, t); g.gain.linearRampToValueAtTime(.05, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + .7);
    for (const r of [1, 2.76, 5.4]) { const o = ac.createOscillator(); o.frequency.value = f0 * r; const og = ac.createGain(); og.gain.value = 1 / r; o.connect(og).connect(g); o.start(t); o.stop(t + .8); }
    const p = ac.createStereoPanner(); p.pan.value = Math.random() * 1.4 - .7; g.connect(p).connect(amb); g.connect(rev);
  };
  function update(st) {
    Object.assign(S, st);
    const t = ac.currentTime, sm = .6;
    const gust = .55 + .45 * Math.sin(t * .23) * Math.sin(t * .071 + 1);
    wg.gain.setTargetAtTime(S.on ? (.05 + S.wind * .22) * gust : 0, t, sm);
    wf.frequency.setTargetAtTime(380 + 520 * gust + S.height * 2, t, sm);
    // traag water kabbelt zacht en laag, snel water ruist luider en helderder
    const fw = S.flow ?? .3;
    wag.gain.setTargetAtTime(S.on ? S.water * (.09 + fw * .2) : 0, t, sm);
    wa.frequency.setTargetAtTime(900 + fw * 1500 + Math.sin(t * (2 + fw * 4)) * 400 * (1 - fw * .5) + Math.sin(t * 7.7) * 200, t, .05);
    wa.Q.value = 2.2 - fw * 1.5;
    fag.gain.setTargetAtTime(S.on ? (S.fall || 0) * .3 : 0, t, sm);
    const swellC = .55 + .45 * Math.sin(t * .31) * Math.sin(t * .113 + 2);
    cG.gain.setTargetAtTime(S.on ? (S.cicada || 0) * .05 * swellC : 0, t, .4);
    rG.gain.setTargetAtTime(S.on ? (S.rain || 0) * .14 : 0, t, 1); rG2.gain.setTargetAtTime(S.on ? (S.rain || 0) * .12 : 0, t, 1);
    if (S.on && (S.frogs || 0) > .05 && t > nextFrog) { const n = 1 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) frog(t + k * .45); nextFrog = t + .8 + Math.random() * 2.5 / S.frogs; }
    const crick = S.on ? Math.max(S.night * .9, (1 - S.day) * .5) * (S.summer * .8 + .2) * (1 - Math.min(1, S.height / 250)) * .035 : 0;
    crG.gain.setTargetAtTime(crick * (Math.sin(t * 2.1) > -.3 ? 1 : .1), t, .1);
    // dichtbij hoor je alles helder, van ver alleen een gedempte gloed
    const near = S.near ?? 0;
    farLP.frequency.setTargetAtTime(500 + 8500 * near * near, t, .5);
    const swell = .6 + .4 * Math.sin(t * .17) * Math.sin(t * .053 + 2);
    seaG.gain.setTargetAtTime(S.on ? (S.sea || 0) * .22 * swell : 0, t, .8);
    seaF.frequency.setTargetAtTime(350 + 450 * swell, t, .8);
    if (S.on) {
      const day = S.day > .3 ? 1 : .25, vil = (S.village || 0) * day;
      if (vil > .02 && t > nVil) { const k = 1 + Math.floor(vil * 5); for (let i = 0; i < k; i++) syl(t + Math.random() * .2, .05 * vil, Math.random() < .5); nVil = t + .12 + Math.random() * .25 / (.3 + vil); }
      if ((S.quarry || 0) > .03 && S.work && t > nChi) { chisel(t + .01, .09 * S.quarry); if (Math.random() < .5) chisel(t + .2 + Math.random() * .1, .06 * S.quarry); nChi = t + .35 + Math.random() * .6; }
      if ((S.smithy || 0) > .03 && S.work && t > nAnv) { for (let k = 0; k < 3; k++) anvil(t + .05 + k * .42, .08 * S.smithy * (k === 2 ? .6 : 1)); nAnv = t + 2.2 + Math.random() * 3; }
      if ((S.caravan || 0) > .03 && t > nHoof) { for (let k = 0; k < 6; k++) hoof(t + k * .17 + Math.random() * .03, .12 * S.caravan * (k % 2 ? .6 : 1)); if (Math.random() < .3) bell(t + .05); nHoof = t + 1; }
      if ((S.herds || 0) > .05 && t > nBleat) { if (Math.random() < S.herds) bleat(t + .05, .06 * S.herds, S.goat); nBleat = t + 1 + Math.random() * 4; }
      if ((S.herds || 0) > .05 && t > nDog) { if (Math.random() < .5) bark(t + .05, .07 * S.herds); nDog = t + 5 + Math.random() * 12; }
      if ((S.sea || 0) > .05 && t > nSurf) { surf(t + .05, .12 * S.sea); nSurf = t + 4 + Math.random() * 5; }
      if ((S.gulls || 0) > .03 && S.day > .3 && t > nGull) { if (Math.random() < .7) gullCry(t + .05, .05 * S.gulls); nGull = t + 2 + Math.random() * 6; }
      if ((S.gulls || 0) > .3 && t > nCreak) { if (Math.random() < .5) creak(t + .05, .05 * S.gulls); nCreak = t + 3 + Math.random() * 5; }
      if ((S.chapel || 0) > .02 && S.day > .3 && t > nChurch) { for (let k = 0; k < 3; k++) church(t + .1 + k * 2.2, .05 * S.chapel); nChurch = t + 60 + Math.random() * 90; }
    }
    if (!S.on) { MZ.tick({ aan: false }, t); return; }
    // muziek: golven die opkomen, spelen en wegebben (muziek.js)
    MZ.tick({ aan: S.music, uur: S.uur, seizoen: S.seizoen, zes: S.zes, zesF: S.zesF, weer: S.weer, place: S.place, cam: S.cam }, t);
    if (t > nextBird) { if (S.day > .3 && S.night < .3 && Math.random() < .6) bird(t + .01); nextBird = t + 1.5 + Math.random() * 5; }
    if (t > nextBell) { if (S.herds > .05 && Math.random() < S.herds) bell(t + .01); nextBell = t + .4 + Math.random() * 2.5; }
  }
  // donder: een scherpe knal dichtbij, of een lang, laag rollen van ver
  const thunder = delay => { const t = ac.currentTime + delay, n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(delay < 2.5 ? 1400 : 500, t); f.frequency.exponentialRampToValueAtTime(90, t + 4);
    const g = ac.createGain(); const v = Math.min(.5, .9 / delay); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .08); for (let k = 1; k < 7; k++) g.gain.linearRampToValueAtTime(v * (.3 + .6 * Math.random()) * (1 - k / 8), t + k * .55); g.gain.linearRampToValueAtTime(0, t + 4.6);
    n.connect(f).connect(g).connect(amb); g.connect(rev); n.start(t); n.stop(t + 4.8); };
  // werkgeluiden voor ingrepen: bijl, kraken, neerslaan, beitel op steen, spade. v = luidheid 0..1 (al gedempt voor afstand)
  const ruis = (t, dur, type, freq, q, v, att = .005) => { const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loopStart = Math.random(); n.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0005, t + dur); n.connect(f).connect(g).connect(amb); g.connect(rev); n.start(t); n.stop(t + dur + .05); return f; };
  const toon = (t, dur, f0, f1, v, type = 'sine') => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g).connect(amb); o.start(t); o.stop(t + dur + .02); };
  const werk = (naam, v = .5) => { if (ac.state !== 'running') return; const t = ac.currentTime + .02; v = Math.min(1, v);
    if (naam === 'bijl') { ruis(t, .09, 'bandpass', 1500 + Math.random() * 500, 3, .35 * v); toon(t, .12, 210, 120, .25 * v, 'triangle'); }
    else if (naam === 'kraak') { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(48, t + 1.6); const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 6;
      const g = ac.createGain(); g.gain.setValueAtTime(0, t); for (let k = 0; k < 9; k++) g.gain.linearRampToValueAtTime((.05 + .1 * Math.random()) * v, t + .1 + k * .18); g.gain.linearRampToValueAtTime(0, t + 1.8); o.connect(f).connect(g).connect(amb); o.start(t); o.stop(t + 1.9); }
    else if (naam === 'plof') { ruis(t, .7, 'lowpass', 260, .7, .7 * v, .01); toon(t, .35, 75, 38, .5 * v); ruis(t + .05, 1.4, 'highpass', 2500, .5, .12 * v, .08); }   // dreun en ritselend blad
    else if (naam === 'beitel') { toon(t, .05, 2400 + Math.random() * 600, 1800, .12 * v, 'square'); ruis(t, .06, 'highpass', 3500, .7, .18 * v); }
    else if (naam === 'spade') { ruis(t, .22, 'bandpass', 600, 1.2, .3 * v, .02); ruis(t + .02, .15, 'highpass', 4000, .5, .08 * v); }
    else if (naam === 'zaag') { ruis(t, .32, 'bandpass', 2200 + Math.random() * 600, 4, .2 * v, .08); ruis(t + .34, .3, 'bandpass', 1700 + Math.random() * 400, 4, .16 * v, .08); }   // trekzaag: heen (hoger) en terug
    else if (naam === 'ruk') { ruis(t, .18, 'lowpass', 500, .8, .3 * v, .01); ruis(t + .03, .25, 'highpass', 3000, .4, .1 * v, .02); }   // wortels scheuren, aarde valt
    else if (naam === 'stenen') { for (let k = 0; k < 5; k++) { toon(t + k * .07 + Math.random() * .04, .06, 900 + Math.random() * 900, 500, .08 * v, 'triangle'); } }
  };
  return {
    ac, update, thunder, werk, cue: (n, o) => MZ.cue(n, o), stemming: o => MZ.stemming(o), muziekVolume: v => MZ.volume(v), muziek: MZ, setVolume: v => master.gain.setTargetAtTime(v, ac.currentTime, .2),
    setMusic: on => { S.music = on; }, resume: () => { unlockIOS(); return ac.resume(); }, suspend: () => { keepAlive?.pause(); return ac.suspend(); },
    hello: () => { const t = ac.currentTime + .05; [0, 7, 12].forEach((st, k) => pluck(note(st), t + k * .12, .6, (k - 1) * .3)); },
  };
}
