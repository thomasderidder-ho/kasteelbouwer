// Klein geluid, alles berekend: branding, wind, tikken op steen, regen, een toon bij een vondst.
import { hoogte, kust, klem } from './land.js';
export function maakGeluid() {
  let ac = null, uit = false, G = {};
  const ruis = () => { const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * .96 + (Math.random() * 2 - 1) * .2; d[i] = v; } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
  const kanaal = (soort, f, q = .6) => { const s = ruis(), k = ac.createBiquadFilter(), g = ac.createGain(); k.type = soort; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k).connect(g).connect(G.uit); return g; };
  return {
    start() { if (ac || uit) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); G.uit = ac.createGain(); G.uit.gain.value = .7; G.uit.connect(ac.destination); G.zee = kanaal('lowpass', 420); G.wind = kanaal('bandpass', 700, .4); G.regen = kanaal('highpass', 2400); } catch { ac = null; } },
    aan(v) { uit = !v; if (ac) G.uit.gain.setTargetAtTime(v ? .7 : 0, ac.currentTime, .1); else if (v) this.start(); },
    stap(K, t, regen) { if (!ac) return; const d = Math.abs(kust(K.x) - K.z), n = ac.currentTime; G.zee.gain.setTargetAtTime(klem(1 - d / 70, .06, 1) * (.55 + .35 * Math.sin(t * .5)) * klem(60 / K.afst, .3, 1), n, .5); G.wind.gain.setTargetAtTime(klem(hoogte(K.x, K.z) / 40 + K.afst / 260, .04, .6) * (.7 + .3 * Math.sin(t * .31)), n, .6); G.regen.gain.setTargetAtTime(regen ? .5 : 0, n, .8); },
    tik(d, hout) { if (!ac || d > 75) return; const n = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime((hout ? 210 : 880) * (.9 + Math.random() * .2), n); o.frequency.exponentialRampToValueAtTime(hout ? 110 : 420, n + .06); g.gain.setValueAtTime(.16 * Math.pow(1 - d / 75, 2), n); g.gain.exponentialRampToValueAtTime(.0001, n + (hout ? .12 : .07)); o.connect(g).connect(G.uit); o.start(n); o.stop(n + .15); },
    toon(l = [392, 523, 659]) { if (!ac) return; l.forEach((f, i) => { const n = ac.currentTime + i * .13, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.09, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + 1.3); o.connect(g).connect(G.uit); o.start(n); o.stop(n + 1.4); }); },
  };
}
