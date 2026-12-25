/* Echte opnames. De val is vooraf samengesteld (hulp/klank.py): elke klap valt samen met een steen die neerkomt. Stenen leggen: daveincamas, CC BY 4.0, freesound 44240. */
let W = {}, ac = null, aan = false, uit = null, B = {}, loopt = null, leggen = [];
const haal = async (k, u) => { B[k] = await ac.decodeAudioData(await (await fetch(u)).arrayBuffer()); };
export const legTijden = (l, w) => { leggen = l; W = w; };
export function geluidAan() { aan = !aan; if (aan && !ac) { ac = new AudioContext(); uit = ac.createGain(); uit.gain.value = .9; uit.connect(ac.destination); haal('val', W.bestand); haal('leg', W.leg); } if (aan) ac.resume(); else stop(); return aan; }
const stop = () => { if (loopt) { loopt.g.gain.setTargetAtTime(0, ac.currentTime, .05); loopt.s.stop(ac.currentTime + .3); loopt = null; } };
const speel = (b, van = 0, luid = 1, toon = 1, duur) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = toon; g.gain.value = luid; s.connect(g).connect(uit); s.start(0, van, duur); return { s, g }; };
/* a en b = de klok bij het vorige en dit beeld; speelt = loopt de tijd gewoon door? */
export function klink(a, b, speelt) { if (!ac || !aan) return; const v = b - W.nul, binnen = v >= 0 && B.val && v < B.val.duration, sprong = b < a || b - a > .3; if (!speelt || sprong || !binnen) { stop(); if (!speelt || sprong) return; }
  if (binnen && !loopt) { loopt = speel(B.val, v); loopt.t0 = ac.currentTime - v; } else if (loopt && Math.abs(ac.currentTime - loopt.t0 - v) > .25) stop();   /* loopt het beeld achter, dan begint het geluid opnieuw op de juiste plaats */
  if (B.leg) for (const t of leggen) if (t > a && t <= b) { const k = W.knip || [.4, .88]; speel(B.leg, k[Math.floor(t * 7 % 1 * k.length)], .55, .8 + t * 13 % 1 * .25, W.lang || .6); }; }
