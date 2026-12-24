/* De muziek per sfeer: speelt frases uit de gekozen muziek en laat er af en toe één instrument bij komen, telkens anders geschikt. Wat en hoe vaak staat in muziekregel.js.
   const M = maakThema({ ac, uit, galm, map, hz, mono });   uit = waar het geluid heen gaat, galm = een galm of niets
   M.thema('vuur');   zacht overgaan; van en naar een thema met 'plots' slaat het meteen om
   M.stap(t);         een paar keer per seconde; t = ac.currentTime
   M.aan(false);      stil: wat klinkt, sterft uit, en er komt niets bij */
import { THEMA, PLOTS, ZACHT, PLAATS, VAAK } from './muziekregel.js';
import { ZWELLING, TONEN } from './muzieklijst.js';
const MELODIE = new Set(['z3', 'z4', 'z6', 'z7', 'z9']), STRIJK = new Set(['ney', 'pifana', 'gamba', 'stem', 'onrust']), VOORUIT = 1.2; // zoveel seconden vooraf gepland

export function maakThema({ ac, uit, galm, map = 'geluid/', hz = 32000, mono = false, toeval = Math.random, haal: haalEigen }) {
  const R = toeval, rr = ([a, b]) => a + (b - a) * R(), kies = (L, g = () => 1) => { let s = L.reduce((q, x) => q + g(x), 0) * R(); for (const x of L) if ((s -= g(x)) <= 0) return x; return L.at(-1); };
  /* ---------- opnames: pas halen als een thema ze nodig heeft, en loslaten als ze lang niet klonken ---------- */
  const buf = new Map(); // naam -> { b, t, bezig }
  async function haalBestand(n) { const d = await (await fetch(map + 'muz/' + n + '.mp3')).arrayBuffer(), b = await new OfflineAudioContext(1, 1, hz).decodeAudioData(d); if (!mono && n[0] === 'z' || b.numberOfChannels === 1) return b; const m = new AudioBuffer({ length: b.length, sampleRate: b.sampleRate, numberOfChannels: 1 }), u = m.getChannelData(0), [l, r] = [b.getChannelData(0), b.getChannelData(1)]; for (let i = 0; i < u.length; i++) u[i] = (l[i] + r[i]) / 2; return m; }
  function haal(n, t = 0) { let q = buf.get(n); if (!q) { buf.set(n, q = { t, b: null }); q.klaar = (haalEigen ?? haalBestand)(n).then(b => { q.b = b; return b; }).catch(e => { buf.delete(n); console.warn('muziek', n, e.message); }); } q.t = Math.max(q.t, t); return q; }
  const nodig = th => [...Object.keys(th.basis).slice(0, 2), ...th.solo.map(s => s.i)];
  const ruim = t => { const th = THEMA[S.naam], blijf = new Set(th ? th.solo.map(s => s.i) : []); for (const [n, q] of buf) if (q.b && t - q.t > 20 && !blijf.has(n) && n !== S.klaar) buf.delete(n); };
  /* ---------- klank ---------- */
  const G = (v, naar) => { const g = ac.createGain(); g.gain.value = v; if (naar) g.connect(naar); return g; };
  let bus = null; const maakBus = dof => { const f = ac.createBiquadFilter(), g = G(1, f); f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = dof; f.connect(uit); const z = G(1); if (galm) z.connect(galm); return { g, f, z, stil(t, d) { for (const q of [g, z]) { q.gain.cancelScheduledValues(t); q.gain.setValueAtTime(1, t); q.gain.linearRampToValueAtTime(0, t + d); } } }; };
  const S = { naam: null, aan: true, basisT: 0, soloT: 0, eind: 0, zwijgT: 0, vrij: 0, vorigZ: null, vorigF: null, klaar: null, lijst: [], vaak: VAAK }; // vrij = vanaf dan zwijgt de melodie van de zwelling
  function zwelling(n, t, v) { const q = haal(n, t); if (!q.b) return 0; const s = ac.createBufferSource(), g = G(v, bus.g); s.buffer = q.b; s.connect(g); g.connect(G(.18, bus.z)); s.start(t); q.t = t + q.b.duration; S.lijst.push([t, n, v]); return q.b.duration; }
  /* één toon van een instrument: de opname die het dichtst bij de gevraagde hoogte ligt, bijgestemd */
  const vorig = {}; function toon(i, hoogte, t, v, duur, ver = 0) {
    const q = haal(i, t); if (!q.b) return 0; const T = TONEN[i], d = x => Math.abs(x[2] - hoogte), best = Math.min(...T.map(d)); let L = T.filter(x => d(x) < best + 1.3); if (L.length > 1) L = L.filter(x => x !== vorig[i]); const x = vorig[i] = kies(L), tempo = i === 'trom' ? 1 + (R() - .5) * .08 : 2 ** ((hoogte - x[2] + (R() - .5) * .06) / 12);
    const [pan, nat, luid] = PLAATS[i], lang = Math.min(x[1] / tempo, duur ?? 99), s = ac.createBufferSource(), g = G(0), p = ac.createStereoPanner(); s.buffer = q.b; s.playbackRate.value = tempo; p.pan.value = ver ? -pan * 1.8 : pan; v *= luid * (ver ? .3 : 1);
    s.connect(g); let k = g; if (ver) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400; g.connect(f); k = f; } k.connect(p); p.connect(G(ver ? .5 : 1, bus.g)); p.connect(G(nat * (ver ? 1.6 : 1), bus.z));
    const los = STRIJK.has(i) ? Math.min(1.4, lang * .35) : duur ? .5 : .3; g.gain.setValueAtTime(STRIJK.has(i) ? 0 : v, t); if (STRIJK.has(i)) g.gain.linearRampToValueAtTime(v, t + .12); g.gain.setValueAtTime(v, t + lang - los); g.gain.linearRampToValueAtTime(0, t + lang); s.start(t, x[0], x[1]); q.t = t + lang; S.lijst.push([t, i, v, hoogte]); return lang; }
  /* een frase: tonen met adem ertussen. De eerste is het sterkst, de laatste blijft het langst; geen twee keer precies dezelfde maat */
  function frase(s, t) {
    let L = s.frases; if (L.length > 1) L = L.filter(f => f !== S.vorigF); let f = S.vorigF = kies(L); if (f.length > 2 && R() < .2) f = f.slice(R() < .5 ? 1 : 0, f.length - (R() < .5 ? 1 : 0)); const tel = rr(s.tel), strijk = STRIJK.has(s.i), speel = (t0, ver) => { let q = t0; f.forEach((h, n) => { const eind = n === f.length - 1, maat = tel * (.8 + .4 * R()) * (1 + .25 * n / f.length), v = s.v * (n ? .72 + .16 * R() : 1) * (eind && n ? .9 : 1), duur = strijk ? eind ? tel * 2.2 : maat + .7 : eind ? undefined : maat + (Math.abs(f[n + 1] - h) < 3 ? .3 : 2.2); /* op één snaar dempt de volgende toon de vorige */ toon(s.i, s.hoog + h, q, v, duur, ver); if (s.kwint) toon(s.i, s.hoog + h - 5, q + .15 + .25 * R(), v * .7, duur, ver); q += maat; }); return q; };
    const e = speel(t, 0); if (s.echo && R() < s.echo) return speel(e + rr([1.5, 3]), 1) + tel; return e + tel; }
  /* ---------- het verloop ---------- */
  function begin(t) { const th = THEMA[S.naam]; S.eind = t + rr(th.speel); }
  function stap(t) {
    const th = THEMA[S.naam]; if (!th) return; ruim(t); if (!S.aan) return; const tot = t + VOORUIT; S.lijst.length > 400 && S.lijst.splice(0, 200);
    if (tot > S.eind) { if (!S.zwijgT) S.zwijgT = S.eind + rr(th.zwijg); if (tot < S.zwijgT) return; S.zwijgT = 0; S.basisT = tot; S.soloT = tot + rr(ZACHT.solo); begin(tot); }
    if (Object.keys(th.basis).length) {
      if (!S.klaar) { const L = Object.keys(th.basis).filter(n => n !== S.vorigZ); S.klaar = kies(L, n => th.basis[n]); haal(S.klaar, t); }
      if (tot > S.basisT && haal(S.klaar, t).b) { const b = Math.max(S.basisT, S.vrijSolo ?? 0, t + .05); if (b < tot) { const d = zwelling(S.klaar, b, th.v); S.vrij = MELODIE.has(S.klaar) ? b + d * .8 : b + 5; S.basisT = b + Math.max(Math.min(d * .7, 26), rr(th.om)); S.vorigZ = S.klaar; S.klaar = null; } }
    }
    if (th.solo.length && tot > S.soloT) { const s = S.beurt ??= kies(th.solo, q => q.kans ?? 1); if (haal(s.i, t).b) { const b = Math.max(S.soloT, S.vrij, t + .05); if (b < tot) { const e = frase(s, b); S.vrijSolo = th.plots ? 0 : e; S.soloT = Math.max(th.plots ? 0 : e, b + rr(s.om) / (th.plots ? 1 : S.vaak)); S.beurt = null; } } }
  }
  function thema(naam, t = ac.currentTime) {
    if (naam === S.naam) return; if (!THEMA[naam]) return console.warn('onbekend thema:', naam); const oud = THEMA[S.naam], nu = THEMA[naam], plots = oud && (nu.plots || oud.plots); S.naam = naam; S.klaar = null; S.beurt = nu.solo[0]; /* het eigen instrument van het thema eerst */ S.zwijgT = 0; for (const n of nodig(nu)) haal(n, t);
    if (!bus) bus = maakBus(nu.dof); else if (plots) { bus.stil(t, nu.plots ? PLOTS.weg : 2.5); bus = maakBus(nu.dof); } else bus.f.frequency.setTargetAtTime(nu.dof, t, 3);
    if (nu.plots) { S.vrij = S.vrijSolo = 0; S.basisT = S.soloT = t + 4; Promise.all(PLOTS.slag.map(q => haal(q[0], t).klaar)).then(() => { if (S.naam === naam) for (const [i, h, v] of PLOTS.slag) toon(i, h, Math.max(ac.currentTime ?? 0, t) + .05, v); }); }
    else { const na = oud?.plots ? PLOTS.daarna : 0; if (plots) S.vrij = S.vrijSolo = 0; S.basisT = t + na + rr(ZACHT.basis); S.soloT = t + na + rr(ZACHT.solo); }
    begin(t + (oud?.plots ? PLOTS.daarna : 0)); }
  return { thema, stap, aan(v) { if (S.aan && !v && bus) { bus.stil(ac.currentTime, 2); bus = maakBus(THEMA[S.naam]?.dof ?? 8000); } S.aan = v; }, haal, toon, get naam() { return S.naam; }, get vaak() { return S.vaak; }, set vaak(v) { S.vaak = v; }, get lijst() { return S.lijst; }, get speelt() { return S.zwijgT === 0; },
    get bytes() { let s = 0; for (const q of buf.values()) if (q.b) s += q.b.length * q.b.numberOfChannels * 4; return s; } };
}
