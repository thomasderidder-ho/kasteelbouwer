/* Kasteelbouwer – de soundtrack (spoor 1). Achtergrondmuziek die vaak zwijgt, zacht opkomt en weer wegebt.
   Geen vaste deuntjes: elke 'golf' kiest een toonladder (maqam), een grondtoon, instrumenten en een tempo naar plek, uur, seizoen,
   weer en stemming, en vindt zijn melodie ter plekke uit, zoals een taksim (vrije improvisatie): beginnen bij de grondtoon,
   langzaam hoger zoeken, terugkeren (de 'seyir' van een maqam). Motieven komen terug, maar telkens verschoven of anders afgesloten.
   Gebeurtenissen (cue) kleuren de volgende golf of laten ze iets vroeger beginnen; alleen speellieden op de markt spelen echt in de wereld.
   Klank (19 dec, Thomas: 'te digitaal, de vorige was beter'): dezelfde instrumenten als de eerste soundtrack: getokkelde snaar (Karplus-Strong),
   ney, bourdon op D en trom, in de oude toonladder D frygisch-dominant (hijaz), soms kurd, nahawand of dorisch; geen kwarttonen.
   Licht (19 dec, Thomas: 'sfeervol maar wat somber; past bij winter, regen, droogte; voor de lente en voorspoed iets opgewekter, subtiel'):
   elke golf krijgt een 'licht' (0..1) uit seizoen, welzijn, weer en gebeurtenis. Veel licht kiest mixolydisch of ajam (D groot),
   met de grote terts als rusttoon, een stem die eerder stijgt, een iets vlotter tempo en een lichtere bourdon. Weinig licht blijft hijaz/kurd. */

// toonladders in cent boven de grondtoon (7 stappen, de octaaf volgt); 'rust' = tonen waarop een frase mag eindigen
const MAQAM = {
  hijaz: { c: [0, 100, 400, 500, 700, 800, 1000], rust: [0, 4] },      // de oude toonladder: D frygisch-dominant
  kurd: { c: [0, 100, 300, 500, 700, 800, 1000], rust: [0, 4] },
  nahawand: { c: [0, 200, 300, 500, 700, 800, 1100], rust: [0, 4] },
  dorisch: { c: [0, 200, 300, 500, 700, 900, 1000], rust: [0, 4] },
  mixolydisch: { c: [0, 200, 400, 500, 700, 900, 1000], rust: [0, 2, 4] },   // zoals rast zonder kwarttoon: de volksmuziek rond de Middellandse Zee
  ajam: { c: [0, 200, 400, 500, 700, 900, 1100], rust: [0, 2, 4] },          // D groot: het helderst, spaarzaam gebruikt
};
const LICHT = new Set(['mixolydisch', 'ajam']);
const GRONDTOON = [146.83];   // altijd D, zoals de bourdon

// de soorten golven: welke maqams (met gewicht), welk instrument leidt, wat begeleidt, tempo, dichtheid, hoe luid op zijn hoogst
const GOLF = {
  dorp: { m: { hijaz: 6, dorisch: 1, kurd: 1 }, lead: ['ud'], acc: ['pad'], tempo: [1, 1], dicht: .7, piek: [.55, .85] },
  stad: { m: { hijaz: 6, nahawand: 1 }, lead: ['ud'], acc: ['pad', 'daf', 'tweede'], tempo: [.62, .62], dicht: 1, piek: [.6, .85] },
  zee: { m: { hijaz: 5, dorisch: 1 }, lead: ['ney'], acc: ['pad'], tempo: [1, 1], dicht: .5, piek: [.5, .8] },
  berg: { m: { hijaz: 5, kurd: 1 }, lead: ['ney'], acc: ['pad'], tempo: [1, 1], dicht: .4, piek: [.5, .8], berg: 1 },
  fort: { m: { hijaz: 5, kurd: 2 }, lead: ['ud'], acc: ['pad', 'daf'], tempo: [1.35, 1.35], dicht: .5, piek: [.5, .8], laag: 1 },
  dageraad: { m: { hijaz: 4, dorisch: 2 }, lead: ['ney'], acc: ['pad'], tempo: [1, 1], dicht: .4, piek: [.4, .65] },
  avond: { m: { hijaz: 4, kurd: 2, nahawand: 1 }, lead: ['ud', 'ney'], acc: ['pad'], tempo: [1.2, 1.2], dicht: .5, piek: [.45, .7] },
  nacht: { m: { hijaz: 3, kurd: 2, nahawand: 1 }, lead: ['ney', 'ud'], acc: ['pad'], tempo: [1.4, 1.4], dicht: .3, piek: [.3, .5] },
  winter: { m: { hijaz: 3, kurd: 2, nahawand: 2 }, lead: ['ud', 'ney'], acc: ['pad'], tempo: [1.25, 1.25], dicht: .45, piek: [.4, .65], laag: 1 },
  klaagzang: { m: { kurd: 3, nahawand: 2, hijaz: 2 }, lead: ['ney', 'ud'], acc: ['pad'], tempo: [1.45, 1.45], dicht: .4, piek: [.45, .65], laag: 1 },
  opklaring: { m: { mixolydisch: 3, dorisch: 3, hijaz: 1 }, lead: ['ud', 'ney'], acc: ['pad'], tempo: [.9, .9], dicht: .6, piek: [.5, .7] },
  lente: { m: { mixolydisch: 4, ajam: 1, dorisch: 1.5 }, lead: ['ud', 'ney', 'ud'], acc: ['pad'], tempo: [.82, .95], dicht: .65, piek: [.42, .68], stijgen: 1 },
  voorspoed: { m: { mixolydisch: 4, dorisch: 2, ajam: 1 }, lead: ['ud'], acc: ['pad', 'tweede'], tempo: [.78, .9], dicht: .75, piek: [.45, .7] },
  feest: { m: { mixolydisch: 4, hijaz: 3, dorisch: 1 }, lead: ['ud'], acc: ['pad', 'daf', 'tweede'], tempo: [.62, .62], dicht: 1, piek: [.6, .9] },
  speellieden: { m: { hijaz: 5, dorisch: 1 }, lead: ['ud', 'ney'], acc: ['daf', 'tweede'], tempo: [.62, .7], dicht: 1, piek: [.6, .75] },
};
// welke golf een gebeurtenis oproept; kort = alleen een klein motief, geen hele golf
const CUE = {
  droogte: 'klaagzang', honger: 'klaagzang', ziekte: 'klaagzang', brand: 'klaagzang', overstroming: 'klaagzang', aardbeving: 'klaagzang', storm: 'klaagzang', wolven: 'fort',
  herstel: 'opklaring', opklaring: 'opklaring', nieuwDorp: 'opklaring', oogst: 'feest', feest: 'feest', huwelijk: 'feest', jaarmarkt: 'speellieden', troubadours: 'speellieden', handelaar: 'speellieden', ambacht: { kort: 'ud' },
  schip: 'zee', geboorte: { kort: 'ud' }, bouwKlaar: { kort: 'ud' }, raadsvraag: { kort: 'ney' }, seizoen: { kort: 'seizoen' }, eersteSneeuw: { kort: 'ney' },
};

export function createMuziek({ ac, out, rev, noise }) {
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], lerp = (a, b, f) => a + (b - a) * f, rr = ([a, b]) => lerp(a, b, R());
  const wpick = o => { let s = 0; for (const k in o) s += o[k]; let x = R() * s; for (const k in o) { x -= o[k]; if (x <= 0) return k; } return Object.keys(o)[0]; };
  // bussen: de golf (omhullende), de vaste muziekvolume-knop, en de muziek in de wereld (speellieden, luider dichtbij)
  const vol = ac.createGain(); vol.gain.value = .7; vol.connect(out);
  const bus = ac.createGain(); bus.gain.value = 0; bus.connect(vol);
  const send = ac.createGain(); send.gain.value = .55; bus.connect(send); if (rev) send.connect(rev);
  const dieg = ac.createGain(); dieg.gain.value = 0; dieg.connect(vol); if (rev) dieg.connect(rev);
  // eigen bijhouden van de omhullende, zodat ook een offline-context (zonder lopende klok) juist plant
  let env = { t0: 0, v0: 0, t1: 0, v1: 0 };
  const envAt = t => t >= env.t1 ? env.v1 : t <= env.t0 ? env.v0 : lerp(env.v0, env.v1, (t - env.t0) / (env.t1 - env.t0));
  const ramp = (now, v, dur) => { const v0 = envAt(now); bus.gain.cancelScheduledValues(now); bus.gain.setValueAtTime(v0, now); bus.gain.linearRampToValueAtTime(v, now + dur); env = { t0: now, v0, t1: now + dur, v1: v }; };

  /* ---------- instrumenten ---------- */
  const cache = new Map();
  // getokkelde snaar (Karplus-Strong), precies zoals in de eerste soundtrack
  function snaar(soort, freq, t, vel, p, dest) {
    const key = Math.round(freq * 10);
    if (!cache.has(key)) {
      const sr = ac.sampleRate, n = Math.floor(sr * 2.2), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), P = Math.floor(sr / freq), buf = new Float32Array(P);
      for (let k = 0; k < P; k++) buf[k] = Math.random() * 2 - 1;
      let idx = 0; for (let k = 0; k < n; k++) { const a = buf[idx], c = buf[(idx + 1) % P]; buf[idx] = (a + c) * .5 * .996; d[k] = a; idx = (idx + 1) % P; }
      cache.set(key, b);
    }
    const s = ac.createBufferSource(); s.buffer = cache.get(key);
    const g = ac.createGain(); g.gain.value = vel * .9;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    s.connect(lp).connect(g); panTo(g, p, dest); s.start(t);
  }
  const panTo = (node, p, dest) => { const s = ac.createStereoPanner ? ac.createStereoPanner() : null; if (s) { s.pan.value = p; node.connect(s).connect(dest); } else node.connect(dest); };
  // fluit (ney), zoals in de eerste soundtrack: sinus en driehoek, ademruis, een trage vibrato die pas na de aanzet komt
  function ney(freq, t, dur, vel, p, dest) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = freq; o2.frequency.value = freq; lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(freq * .012, t + dur * .6);
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    const g2 = ac.createGain(); g2.gain.value = .35; o2.connect(g2).connect(g); o.connect(g);
    const br = ac.createBufferSource(); br.buffer = noise; const bf = ac.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = freq * 2; bf.Q.value = 3; const bg = ac.createGain(); bg.gain.value = .12; br.connect(bf).connect(bg).connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * .16, t + .12); g.gain.setValueAtTime(vel * .16, t + dur * .75); g.gain.linearRampToValueAtTime(0, t + dur);
    panTo(g, p, dest); for (const x of [o, o2, lfo, br]) { x.start(t); x.stop(t + dur + .05); }
  }
  // trom, zoals in de eerste soundtrack: een lage slag, of een hoge met een tikje ruis
  function daf(t, soort, vel, dest) {
    const low = soort === 'dum', o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(low ? 95 : 180, t); o.frequency.exponentialRampToValueAtTime(low ? 48 : 120, t + .25);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((low ? .45 : .18) * vel * 1.6, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + (low ? .6 : .18));
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + .7);
    if (!low) { const n = ac.createBufferSource(); n.buffer = noise; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; const ng = ac.createGain(); ng.gain.setValueAtTime(.12 * vel * 1.6, t); ng.gain.exponentialRampToValueAtTime(.001, t + .08); n.connect(f).connect(ng).connect(dest); n.start(t, Math.random()); n.stop(t + .1); }
  }
  // bourdon, zoals in de eerste soundtrack: D2 met D3 en A3 als zaagtanden, gedempt; komt op en gaat weg met de golf
  function pad(freq, t, dur, dest, sterk = 1) {
    const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9 * sterk, t + 8); g.gain.setValueAtTime(.9 * sterk, t + Math.max(8, dur - 8)); g.gain.linearRampToValueAtTime(0, t + dur);
    for (const [fq, a] of [[73.42, .5], [110, .28], [73.6, .4], [146.8, .3], [220.2, .14], [293.7, .1]]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; const og = ac.createGain(); og.gain.value = a * .09; o.connect(og).connect(f); o.start(t); o.stop(t + dur); }
  }
  function speel(inst, freq, t, dur, vel, p, dest) { if (inst === 'ney') ney(freq, t, Math.max(.5, dur), vel, p, dest); else snaar('ud', freq, t, vel, p, dest); }

  /* ---------- de golf: plan, frasen, begeleiding ---------- */
  const M = { fase: 'rust', tot: 3 + R() * 12, golf: null, volgende: 0, cue: null, kort: [], stem: { welzijn: .6, spanning: .2 }, motief: null, vorigeGolf: null, vorigWeer: null, vorigSeizoen: null, log: [] };
  const toon = (g, deg) => { const o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7; return g.tonic * Math.pow(2, (MAQAM[g.maqam].c[i] + 1200 * o) / 1200); };

  function kiesSoort(ctx) {
    const P = ctx.place || {}, u = ctx.uur ?? 15, s = ctx.seizoen ?? 1, w = {};
    w.dorp = .5 + (P.dorp || 0) * 2; w.stad = (P.stad || 0) * 3; w.zee = .2 + (P.zee || 0) * 2; w.berg = (P.berg || 0) * 2.2; w.fort = (P.fort || 0) * 2;
    if (u > 4.8 && u < 8.5) w.dageraad = 3;
    if (u > 18 && u < 21.5) w.avond = 2.5;
    if (u >= 21.5 || u < 4.8) { for (const k in w) w[k] *= .25; w.nacht = 4; }
    const z6 = ctx.zes, zf = ctx.zesF ?? 0;   // zes seizoenen (0 Zaaitijd .. 5 Droge tijd); zonder: de oude vier
    if (z6 != null ? z6 === 1 : s === 3) w.winter = 1.8;   // Regentijd: somber
    const st = M.stem, dag = u > 7 && u < 19.5, nat = /regen|storm|onweer|sneeuw|mist/.test(ctx.weer || '');
    if (st.welzijn < .35) w.klaagzang = (.35 - st.welzijn) * 8; if (st.welzijn > .75) w.opklaring = (st.welzijn - .75) * 6;
    if ((z6 != null ? z6 === 2 || z6 === 3 : s === 0) && dag && !nat && st.spanning < .45) w.lente = 1.2 + st.welzijn * 1.6;   // Bloei- en Groeitijd: helder, licht
    if (z6 === 5 && zf > 5.5) w.klaagzang = (w.klaagzang || 0) + 1.2;   // late Droge tijd: dorst, wachten op regen
    if (st.welzijn > .65 && st.spanning < .35 && dag && (z6 != null ? z6 !== 1 : s !== 3)) w.voorspoed = (st.welzijn - .65) * 7;   // het gaat goed
    if (nat) { if (w.lente) w.lente *= .2; if (w.voorspoed) w.voorspoed *= .3; }
    if (M.vorigeGolf && w[M.vorigeGolf]) w[M.vorigeGolf] *= .4;   // niet twee keer na elkaar hetzelfde
    return wpick(w);
  }
  function maakGolf(now, ctx, soort, cue) {
    const G = GOLF[soort], st = M.stem, m = { ...G.m };
    // stemming en seizoen kleuren de toonladder: tegenslag maakt het donkerder, welzijn lichter, de lente helderder
    if (soort !== 'klaagzang' && st.welzijn < .4) { m.kurd = (m.kurd || 0) + 1.5; m.nahawand = (m.nahawand || 0) + 1; }
    if (st.spanning > .5) m.hijaz = (m.hijaz || 0) + 2;
    if (!cue && ctx.seizoen === 0) m.dorisch = (m.dorisch || 0) + .8; if (!cue && ctx.seizoen === 2) m.kurd = (m.kurd || 0) + .5;
    if (M.golf && m[M.golf.maqam] && M.golf.maqam !== 'hijaz') m[M.golf.maqam] *= .5;
    // licht: lente en voorspoed maken de toonladder groot; regen, winter, nacht, droogte en tegenslag houden ze donker
    const u = ctx.uur ?? 15, nacht = u >= 21.5 || u < 4.8, wt = ctx.weer || '';
    let licht = (ctx.zes != null ? [.3, 0, .6, .55, .35, (ctx.zesF ?? 5) > 5.5 ? 0 : .15][ctx.zes] : [.55, .3, .12, 0][ctx.seizoen ?? 1]) + Math.max(0, st.welzijn - .55) * .9 - st.spanning * .8;
    if (/regen|storm|onweer|mist/.test(wt)) licht *= .3; else if (wt === 'helder') licht += .1;
    if (nacht) licht *= .35; if (soort === 'klaagzang' || soort === 'winter' || soort === 'fort') licht = 0;
    if (soort === 'lente' || soort === 'voorspoed') licht = Math.max(licht, .5); if (cue && (soort === 'feest' || soort === 'opklaring')) licht = Math.max(licht, .45);
    licht = Math.max(0, Math.min(.8, licht));
    if (licht > .05) { m.mixolydisch = (m.mixolydisch || 0) + licht * 5; m.ajam = (m.ajam || 0) + Math.max(0, licht - .5) * 2.5; for (const k of ['hijaz', 'kurd', 'nahawand']) if (m[k]) m[k] *= 1 - licht * .75; }
    else { delete m.mixolydisch; delete m.ajam; }
    const lead = pick(G.lead), tempo = rr(G.tempo) * (ctx.seizoen === 3 ? .9 : 1) * (1 - .1 * licht), duur = (soort === 'speellieden' ? 120 : 70) + R() * 110;
    let tonic = pick(GRONDTOON); if (G.laag) tonic = Math.min(tonic, 146.83); if (G.hoog) tonic *= 1.12;
    const g = { soort, maqam: wpick(m), tonic, lead, acc: G.acc.filter(a => a !== lead || a === 'ud'), tempo, dicht: G.dicht * (.8 + R() * .4),
      piek: rr(G.piek) * (R() < .2 ? .55 : 1), begin: now, duur, opkomst: soort === 'speellieden' ? 6 : 14 + R() * 22, uitdoof: 12 + R() * 20, deg: 0, frase: 0, stijgen: !!G.stijgen, cue, plek: cue && cue.plaats, daf: G.acc.includes('daf') && R() < .7, licht };
    if (g.licht > .4) g.stijgen = true;
    return g;
  }
  // frasen zoals in de eerste soundtrack: een snaar die rondwandelt in de toonladder met af en toe een tremolo, of lange fluittonen ver uit elkaar
  const SC = g => { const c = MAQAM[g.maqam].c, out = []; for (const o of [0, 1]) for (const x of c) out.push(x + 1200 * o); return out.slice(0, 12); };
  const nt = (g, cent) => g.tonic * Math.pow(2, cent / 1200);
  function frase(g, t, dest, eind) {
    const S = SC(g);
    if (g.lead === 'ney') {
      let pos = Math.floor(R() * 4) + (g.soort === 'berg' ? 4 : 2), tt = t; const len = g.soort === 'berg' ? 2 + Math.floor(R() * 3) : 3 + Math.floor(R() * 4);
      const rust = MAQAM[g.maqam].rust, stap = g.stijgen ? [-1, 1, 1, 2, 0] : [-2, -1, 1, 1, 0];
      for (let k = 0; k < len && tt < eind; k++) { pos = Math.max(0, Math.min(S.length - 1, pos + stap[Math.floor(R() * 5)])); const d = ((g.soort === 'berg' ? 1.6 : 1.1) + R() * 1.2) * (g.tempo > 1.2 ? 1.2 : 1);
        ney(nt(g, S[k === len - 1 ? pick(rust) : pos]) * 2, tt, d, .45, (R() - .5) * .8, dest); tt += d * .85; }
      if (g.soort === 'zee' && R() < .5) snaar('ud', nt(g, 0), t + .4, .3, -.3, dest);
      return tt + (g.soort === 'berg' ? 4 : 1.5);
    }
    const oct = g.laag ? .5 : 1; let pos = Math.floor(R() * 5) + 2, tt = t;
    const len = (g.acc.includes('tweede') ? 6 : 3) + Math.floor(R() * 6);
    const rust = MAQAM[g.maqam].rust, stap = g.stijgen ? [-1, -1, 1, 1, 2, 2, 0] : [-2, -1, -1, 1, 1, 2, 0];
    for (let k = 0; k < len && tt < eind; k++) {
      pos = Math.max(0, Math.min(S.length - 1, pos + stap[Math.floor(R() * 7)]));
      const last = k === len - 1;
      snaar('ud', nt(g, S[last ? pick(rust) : pos]) * oct, tt, .35 + R() * .25, (R() - .5) * .5, dest);
      if (R() < .25 && !last) snaar('ud', nt(g, S[pos]) * oct, tt + .09, .25, 0, dest);   // tremolo-achtige herhaling
      if (g.acc.includes('tweede') && k % 2 === 0) snaar('ud', nt(g, S[Math.max(0, pos - 2)]) * .5, tt, .28, .4, dest);   // een tweede stem eronder
      tt += [.28, .28, .42, .56, .84][Math.floor(R() * 5)] * g.tempo;
    }
    return tt;
  }
  // ritme van de lijsttrom: maqsum (dum tek - tek dum - tek -), of één slag per maat in het fort
  function trom(g, t, eind, dest) {
    let tt = t + .1;
    if (g.soort === 'fort') for (let k = 0; k < 8 && tt < eind; k++) { daf(tt, k % 2 === 0 ? 'dum' : 'tek', .6, dest); tt += .6; }
    else for (let k = 0; k < (g.acc.includes('tweede') ? 16 : 8) && tt < eind; k++) { daf(tt, k % 4 === 0 || k % 8 === 6 ? 'dum' : 'tek', .6, dest); tt += (k % 2 ? .55 : .35) * (g.acc.includes('tweede') ? .75 : 1); }
    return tt;
  }
  // een kort motief buiten de golven: voor kleine gebeurtenissen (iets gebouwd, een geboorte, een nieuw seizoen); altijd zacht
  function kortMotief(now, soort, ctx) {
    const helder = (ctx.seizoen === 0 || M.stem.welzijn > .7) && M.stem.spanning < .4 && !/regen|storm|onweer/.test(ctx.weer || '');
    const g = { tonic: 146.83, maqam: helder ? 'mixolydisch' : 'hijaz' }, S = SC(g), inst = soort === 'seizoen' ? (ctx.seizoen === 1 || ctx.seizoen === 3 ? 'ney' : 'ud') : soort, t = now + .2;
    const lijn = inst === 'ney' ? [4, 2, 3] : [0, 2, 4, 2, 0];
    const tmp = ac.createGain(); tmp.gain.value = .45; tmp.connect(vol); if (rev) tmp.connect(rev);
    let tt = t; for (const d of lijn) { if (inst === 'ney') ney(nt(g, S[d]) * 2, tt, 1.3, .45, (R() - .5) * .5, tmp); else snaar('ud', nt(g, S[d]), tt, .45, (R() - .5) * .5, tmp); tt += inst === 'ney' ? 1.1 : .28; }
    M.log.push([+now.toFixed(1), 'motief', soort]);
  }

  /* ---------- elke kwartseconde: wat doet de muziek nu ---------- */
  function tick(ctx, now) {
    const aan = ctx.aan !== false;
    // het weer zelf is ook een gebeurtenis: storm laat de muziek zwijgen, na de storm klaart het op, de eerste sneeuw klinkt als een bel
    const wt = ctx.weer || null;
    if (wt !== M.vorigWeer) { if ((M.vorigWeer === 'storm' || M.vorigWeer === 'stortregen' || M.vorigWeer === 'onweer') && (wt === 'helder' || wt === 'bewolkt' || wt === 'wind')) cue('opklaring', { sterkte: .6 });
      if (wt === 'sneeuw' && M.vorigWeer !== 'sneeuw') cue('eersteSneeuw'); M.vorigWeer = wt; }
    if (ctx.seizoen != null && ctx.seizoen !== M.vorigSeizoen) { if (M.vorigSeizoen != null) cue('seizoen'); M.vorigSeizoen = ctx.seizoen; }
    const stormt = wt === 'storm' || wt === 'stortregen';
    // speellieden klinken echt op hun plek: luider als je dichtbij bent, gedempt van ver
    if (M.golf && M.golf.plek && ctx.cam) { const d = Math.hypot(ctx.cam[0] - M.golf.plek[0], ctx.cam[1] - M.golf.plek[1]); dieg.gain.setTargetAtTime(aan ? Math.max(0, 1 - d / 260) * 1.1 : 0, now, .5); } else dieg.gain.setTargetAtTime(0, now, 1);
    if (!aan) { if (M.fase === 'spel') { ramp(now, 0, 3); M.fase = 'rust'; M.tot = now + 20; } return; }
    while (M.kort.length) kortMotief(now, M.kort.shift(), ctx);
    if (M.fase === 'rust') {
      const cueKlaar = M.cue && now > M.tot - 30 * (1 - Math.min(1, M.cue.sterkte ?? .6)) - 8;
      if ((now > M.tot || cueKlaar) && !stormt) {
        const soort = M.cue ? CUE[M.cue.naam] : kiesSoort(ctx); const g = maakGolf(now, ctx, soort, M.cue); M.cue = null;
        M.golf = g; M.vorigeGolf = soort; M.fase = 'spel'; M.volgende = now + 1 + R() * 3; M.motief = null;
        const dest = g.plek ? dieg : bus; g.dest = dest;
        if (g.plek) ramp(now, 0, 1); else ramp(now, g.piek, g.opkomst);
        if (g.plek) { dieg.gain.cancelScheduledValues(now); }
        if (g.acc.includes('pad') && !g.plek) pad(g.tonic, now, g.duur + g.uitdoof, dest, (g.soort === 'berg' ? 1.3 : g.soort === 'stad' || g.soort === 'feest' ? .65 : 1) * (1 - .4 * g.licht));
        M.log.push([+now.toFixed(1), 'golf', soort, g.maqam, g.lead, Math.round(g.tonic), +g.piek.toFixed(2), Math.round(g.duur), 'licht ' + g.licht.toFixed(2)]);
      }
      return;
    }
    const g = M.golf, eind = g.begin + g.duur;
    if (stormt && !g.plek) { ramp(now, 0, 8); M.fase = 'rust'; M.tot = now + 40 + R() * 40; M.log.push([+now.toFixed(1), 'storm: stil']); return; }
    if (now > eind || (M.cue && now > g.begin + 30 && CUE[M.cue.naam] !== g.soort)) {   // uitdoven; een nieuwe gebeurtenis mag de golf iets vroeger laten eindigen
      ramp(now, 0, g.uitdoof); M.fase = 'rust';
      const nacht = (ctx.uur ?? 15) >= 21.5 || (ctx.uur ?? 15) < 4.8;
      M.tot = now + g.uitdoof + (20 + R() * 70) * (nacht ? 1.6 : 1) * (ctx.place?.stad > .5 ? .7 : 1) * (R() < .15 ? 2.2 : 1);   // soms lang helemaal niets
      M.log.push([+now.toFixed(1), 'uitdoven', Math.round(M.tot - now)]); return;
    }
    if (now >= M.volgende - .4) {
      const t = Math.max(now + .05, M.volgende);
      let tt = frase(g, t, g.dest, eind);
      if (g.daf && now > (M.trom || 0)) { tt = Math.max(tt, trom(g, tt + .5, eind, g.dest)); M.trom = now + (g.acc.includes('tweede') ? 9 : 20) + R() * (g.acc.includes('tweede') ? 10 : 25); }
      const druk = g.acc.includes('tweede'); M.volgende = tt + (druk ? 1.5 : 3) + R() * (druk ? 3 : 7) / Math.max(.4, g.dicht);
    }
  }
  function cue(naam, o = {}) {
    const c = CUE[naam]; if (!c) return;
    if (typeof c === 'object') { if (M.kort.length < 2) M.kort.push(c.kort); return; }
    if (!M.cue || (o.sterkte ?? .6) >= (M.cue.sterkte ?? .6)) M.cue = { naam, sterkte: o.sterkte ?? .6, plaats: c === 'speellieden' ? o.plaats : null };
  }
  return { tick, cue, stemming: s => Object.assign(M.stem, s), volume: v => vol.gain.setTargetAtTime(v * .7, ac.currentTime, .3), M };
}
