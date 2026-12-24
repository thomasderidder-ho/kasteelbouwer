/* Kern: laat één opname van een stem horen. De opnames zitten per bewoner en per moment samen in een klein pak (geluid/stemmen/*.mp3, gemiddeld 200 KB);
   een pak wordt pas gehaald als er iemand uit spreekt, en van dat pak wordt enkel het ene zinnetje uitgepakt. Wie wanneer spreekt, staat in jaar1/stemmen.js.
   punt = waar en hoe luid (kern/js/geluid.js): richting, afstand en doffer worden zijn daar geregeld, ook de niveaus van detail. */
import { PAK } from './stemlijst.js';
const MAXPAK = 3e6;   // ingepakt geluid in het geheugen, in bytes; het langst niet gebruikte pak gaat eerst weg
export function maakSpraak(ac, map, punt, nu) {
  const pak = new Map(); let bezig = null;
  const haal = p => { let q = pak.get(p); if (!q) { q = { t: 0, maat: 0, d: fetch(map + 'stemmen/' + p + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(d => { q.maat = d.byteLength; return d; }) }; pak.set(p, q); q.d.catch(e => { console.warn('stem ontbreekt:', p, e); setTimeout(() => pak.delete(p), 20000); }); } q.t = nu(); return q.d; };
  const ruim = () => { let s = 0; for (const q of pak.values()) s += q.maat; for (const [p, q] of [...pak].sort((a, b) => a[1].t - b[1].t)) { if (s < MAXPAK || q.t > nu() - 5) break; s -= q.maat; pak.delete(p); } };
  const pakUit = d => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; try { return new O(1, 1, 32000).decodeAudioData(d.slice(0)); } catch { return ac.decodeAudioData(d); } };
  /* p = pak, i = het hoeveelste zinnetje, o = { x, y, z, v, half, toon }. Geeft een belofte met de duur in seconden, 0 als er niets te horen is */
  async function spraak(p, i, o) {
    const [, , van, n] = PAK[p]?.[i] ?? []; if (!n) return 0; const t0 = nu(); let b; try { b = await pakUit((await haal(p)).slice(van, van + n)); } catch { return 0; } ruim(); if (nu() - t0 > 2.5) return 0;   // te laat: de mond beweegt al niet meer
    const g = punt('stemmen', o, o.half ?? 14, 1, .18); if (!g) return 0; const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = o.toon ?? 1; s.connect(g); s.start(); bezig = s; s.onended = () => { if (bezig === s) bezig = null; g.disconnect(); }; return b.duration / (o.toon ?? 1);
  }
  return Object.assign(spraak, { haal, get spreekt() { return !!bezig; }, get geheugen() { let s = 0; for (const q of pak.values()) s += q.maat; return s / 1e6; } });
}
