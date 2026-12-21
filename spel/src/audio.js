/* Kasteelbouwer – geluid, volledig in code (WebAudio).
   Stemming: Middellandse Zee, stoffige namiddag. Getokkelde snaren in een hijaz-modus op D, een bourdon,
   een lijsttrom die soms een slag geeft, wind, krekels en cicaden. Alles zacht: het speelt onder het denken. */
let A = null; // de audiocontext en de knopen
const HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12]; // D Es Fis G A Bes C D
const D3 = 146.83;
const f = (deg, oct = 0) => D3 * 2 ** ((HIJAZ[((deg % 7) + 7) % 7] + 12 * (Math.floor(deg / 7) + oct)) / 12);

export const sound = {
  on: localStorage.getItem('kb.geluid') !== 'uit',
  ready: false, night: 0,
  start(offline) {
    if (A && !offline) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C && !offline) return;
    const ctx = offline || new C(); A = { ctx };
    A.master = ctx.createGain(); A.master.gain.value = this.on ? .8 : 0; A.master.connect(ctx.destination);
    // galm: zelfgemaakte impulsrespons (een stenen binnenplein)
    const len = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    A.rev = ctx.createConvolver(); A.rev.buffer = ir; A.revIn = ctx.createGain(); A.revIn.gain.value = .32; A.revIn.connect(A.rev); A.rev.connect(A.master);
    A.music = ctx.createGain(); A.music.gain.value = .55; A.music.connect(A.master); A.music.connect(A.revIn);
    A.fx = ctx.createGain(); A.fx.gain.value = .9; A.fx.connect(A.master); A.fx.connect(A.revIn);
    A.amb = ctx.createGain(); A.amb.gain.value = .5; A.amb.connect(A.master);
    A.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); { const d = A.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    this.drone(); this.wind(); this.insects(); this.ready = true;
    this.next = ctx.currentTime + 1.5; if (!offline) this.timer = setInterval(() => this.compose(), 250);
  },
  /* voor de trailer: dezelfde muziek en effecten, maar vooraf berekend (OfflineAudioContext) en als WAV teruggegeven */
  async renderOffline(sec, events = [], seed = 3) {
    const sr = 44100, off = new OfflineAudioContext(2, sr * sec, sr), keep = [A, this.on, this.deg, this.next, Math.random];
    let a = seed; Math.random = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    this.on = true; this.start(off); A.master.disconnect(); const comp = off.createDynamicsCompressor(); comp.threshold.value = -28; comp.ratio.value = 4; comp.knee.value = 12; const mk = off.createGain(); mk.gain.value = 2.6; A.master.connect(comp); comp.connect(mk); mk.connect(off.destination); A.master.gain.value = 1; A.music.gain.value = .8; this.next = .2;
    for (let t = 0; t < sec; t += .25) { this.now = t; this.compose(); }
    for (const [t, name, opt] of events) { this.now = t; this.play(name, opt); }
    if (events.night) this.setNight(1);
    this.now = null; const buf = await off.startRendering();
    [A, this.on, this.deg, this.next, Math.random] = keep;
    // WAV, 16 bit
    const n = buf.length, out = new DataView(new ArrayBuffer(44 + n * 4)), w = (o, str) => [...str].forEach((c, k) => out.setUint8(o + k, c.charCodeAt(0)));
    w(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, sr, true); out.setUint32(28, sr * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * 4, true);
    const L = buf.getChannelData(0), R = buf.getChannelData(1); let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
    const g = peak > .95 ? .95 / peak : 1;
    for (let i = 0; i < n; i++) { out.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i] * g)) * 32767, true); out.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i] * g)) * 32767, true); }
    let bin = ''; const u8 = new Uint8Array(out.buffer); for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode(...u8.subarray(i, i + 8192));
    return btoa(bin);
  },
  setOn(v) { this.on = v; localStorage.setItem('kb.geluid', v ? 'aan' : 'uit'); if (A) A.master.gain.setTargetAtTime(v ? .8 : 0, A.ctx.currentTime, .2); },
  setNight(n) { this.night = n; if (!A) return; const t = A.ctx.currentTime; A.cicada.gain.setTargetAtTime(.05 * (1 - n), t, 1); A.cricket.gain.setTargetAtTime(.06 * n, t, 1); },

  /* ----- lagen die altijd klinken ----- */
  drone() {
    const { ctx } = A, g = ctx.createGain(); g.gain.value = .05; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = .7;
    for (const [fr, det] of [[D3 / 2, -4], [D3 / 2, 5], [D3 * .75, 0]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = det; o.connect(lp); o.start(); }
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .07; lg.gain.value = 120; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    lp.connect(g); g.connect(A.music);
  },
  noiseSrc() { const s = A.ctx.createBufferSource(); s.buffer = A.noise; s.loop = true; s.start(); return s; },
  wind() {
    const { ctx } = A, s = this.noiseSrc(), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .8;
    const g = ctx.createGain(); g.gain.value = .12; s.connect(bp); bp.connect(g); g.connect(A.amb);
    const l1 = ctx.createOscillator(), l1g = ctx.createGain(); l1.frequency.value = .05; l1g.gain.value = 260; l1.connect(l1g); l1g.connect(bp.frequency); l1.start();
    const l2 = ctx.createOscillator(), l2g = ctx.createGain(); l2.frequency.value = .11; l2g.gain.value = .07; l2.connect(l2g); l2g.connect(g.gain); l2.start();
    A.windGain = g;
  },
  insects() {
    const { ctx } = A;
    // cicaden: hoge ruis, snel aan en uit
    const s = this.noiseSrc(), hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 6200; hp.Q.value = 3;
    const am = ctx.createGain(); am.gain.value = 0; const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 38; const lg = ctx.createGain(); lg.gain.value = .5; lfo.connect(lg); lg.connect(am.gain); lfo.start();
    const swell = ctx.createOscillator(), sg = ctx.createGain(); swell.frequency.value = .13; sg.gain.value = .5; swell.connect(sg); sg.connect(am.gain); swell.start();
    A.cicada = ctx.createGain(); A.cicada.gain.value = .05; s.connect(hp); hp.connect(am); am.connect(A.cicada); A.cicada.connect(A.amb);
    // krekels bij nacht: een sinus van 4,6 kHz in tjirpjes
    const o = ctx.createOscillator(); o.frequency.value = 4600; const ch = ctx.createGain(); ch.gain.value = 0; const c1 = ctx.createOscillator(); c1.type = 'square'; c1.frequency.value = 22; const c1g = ctx.createGain(); c1g.gain.value = .5; c1.connect(c1g); c1g.connect(ch.gain);
    const c2 = ctx.createOscillator(); c2.type = 'square'; c2.frequency.value = 1.3; const c2g = ctx.createGain(); c2g.gain.value = .5; c2.connect(c2g); c2g.connect(ch.gain);
    o.connect(ch); o.start(); c1.start(); c2.start(); A.cricket = ctx.createGain(); A.cricket.gain.value = 0; ch.connect(A.cricket); A.cricket.connect(A.amb);
  },

  /* ----- instrumenten ----- */
  pluck(freq, t, vel = .5, out = A.music, bright = 1) {
    const { ctx } = A, g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * .32, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + 1.6 + 200 / freq);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(freq * 9 * bright, t); lp.frequency.exponentialRampToValueAtTime(freq * 2, t + .5);
    for (const [k, a] of [[1, 1], [2, .5], [3, .3], [4.02, .16], [5.05, .1]]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = freq * k; og.gain.value = a; o.connect(og); og.connect(lp); o.start(t); o.stop(t + 3); }
    const n = ctx.createBufferSource(), ng = ctx.createGain(), nb = ctx.createBiquadFilter(); n.buffer = A.noise; nb.type = 'bandpass'; nb.frequency.value = freq * 3; nb.Q.value = 2; ng.gain.setValueAtTime(vel * .4, t); ng.gain.exponentialRampToValueAtTime(.001, t + .03); n.connect(nb); nb.connect(ng); ng.connect(g); n.start(t, Math.random()); n.stop(t + .05);
    lp.connect(g); g.connect(out);
  },
  drum(t, vel = .5, out = A.music, high = false) { // lijsttrom: lage slag (dum) of rand (tek)
    const { ctx } = A;
    if (!high) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(52, t + .25); g.gain.setValueAtTime(vel * .7, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g); g.connect(out); o.start(t); o.stop(t + .6); }
    const n = ctx.createBufferSource(), ng = ctx.createGain(), f2 = ctx.createBiquadFilter(); n.buffer = A.noise; f2.type = 'bandpass'; f2.frequency.value = high ? 2600 : 900; f2.Q.value = 1.2;
    ng.gain.setValueAtTime(vel * (high ? .35 : .25), t); ng.gain.exponentialRampToValueAtTime(.001, t + (high ? .06 : .12)); n.connect(f2); f2.connect(ng); ng.connect(out); n.start(t, Math.random()); n.stop(t + .2);
  },
  /* een trage, schaarse melodie: frasen van 3 tot 6 noten die rond de grondtoon cirkelen, met lange rusten */
  compose() {
    if (!A || !this.on) return; const t0 = this.now ?? A.ctx.currentTime; if (this.next > t0 + .6) return;
    const t = Math.max(this.next, t0 + .05), R = Math.random;
    if (R() < .35) { this.next = t + 3 + R() * 4; if (R() < .5) this.drum(t, .3); return; }
    let deg = this.deg ?? 0; const n = 3 + (R() * 4 | 0); let tt = t;
    for (let k = 0; k < n; k++) {
      deg += R() < .5 ? (R() < .5 ? -1 : 1) : (R() < .5 ? -2 : 2); deg = Math.max(-3, Math.min(9, deg));
      if (k === n - 1 && R() < .6) deg = R() < .5 ? 0 : 4;
      this.pluck(f(deg), tt, .3 + R() * .25); if (R() < .25) this.pluck(f(deg), tt + .09, .15); // het tremolo van de oed
      if (k === 0 && R() < .6) this.drum(tt, .35); else if (R() < .25) this.drum(tt + .22, .2, A.music, true);
      tt += [.36, .48, .72, .24][R() * 4 | 0];
    }
    this.deg = deg; this.next = tt + 2 + R() * 5;
  },

  /* ----- effecten ----- */
  play(name, opt = {}) {
    if (!A || !this.on) return; const { ctx } = A, t = (this.now ?? ctx.currentTime) + .01, out = A.fx;
    const burst = (dur, freq, q, vol, type = 'bandpass', sweep) => { const n = ctx.createBufferSource(), g = ctx.createGain(), fl = ctx.createBiquadFilter(); n.buffer = A.noise; fl.type = type; fl.frequency.setValueAtTime(freq, t); if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t + dur); fl.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); n.connect(fl); fl.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + dur + .05); };
    const tone = (fr, dur, vol, type = 'sine', to) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(fr, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05); };
    const h = opt.h || 1;
    switch (name) {
      case 'steen': tone(150 + h * 18, .16, .35, 'sine', 70); burst(.09, 1400 + h * 200, 1.5, .22); break; // steen op steen
      case 'afbreken': burst(.35, 900, .7, .3, 'lowpass', 200); tone(90, .2, .25, 'sine', 50); break;
      case 'graven': burst(.28, 500, .6, .3, 'lowpass', 160); break;
      case 'dichten': burst(.22, 700, .6, .22, 'lowpass', 220); break;
      case 'poort': tone(70, .5, .2, 'sawtooth', 95); burst(.2, 300, 2, .2); this.pluck(f(4, -1), t + .1, .25, out); break;
      case 'brug': tone(180, .12, .2, 'triangle', 120); tone(160, .12, .2, 'triangle', 110); burst(.1, 600, 2, .15); break;
      case 'fakkel': burst(.5, 1800, .5, .18, 'highpass'); break;
      case 'palen': tone(120, .1, .3, 'square', 60); burst(.06, 2000, 2, .15); break;
      case 'nee': this.pluck(f(1), t, .2, out, .5); this.pluck(f(0), t + .14, .18, out, .5); break;
      case 'tik': this.pluck(f(4, 1), t, .12, out, 1.4); break;
      case 'gelukt': [0, 2, 4, 7].forEach((d, k) => this.pluck(f(d, 1), t + k * .16, .35, out, 1.2)); this.drum(t, .5, out); this.drum(t + .48, .4, out); break;
      case 'mislukt': this.pluck(f(2), t, .3, out); this.pluck(f(1), t + .3, .28, out); this.pluck(f(0), t + .7, .25, out); break;
      case 'rover': this.drum(t, .25, out, true); break;
      case 'ster': this.pluck(f(7 + (opt.n || 0) * 2, 1), t, .3, out, 1.6); break;
      case 'les': this.pluck(f(4, 1), t, .2, out); this.pluck(f(7, 1), t + .12, .2, out); break;
    }
  },
};
