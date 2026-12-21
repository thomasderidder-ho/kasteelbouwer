/* Bewaren en laden van een dorp (de toestand van de simulatie, eco).
   De wereld zelf (s.w, s.r) bewaren we niet: die volgt opnieuw uit het eilandnummer.
   Wat we wel bewaren is gewone data; Map, Set en getallenrijen (Float32Array e.d.) krijgen een eigen vorm,
   en een rij met vooral nullen wordt kort geschreven (alleen de plaatsen die niet nul zijn).
   inpakken(s) → gewoon JSON-object; uitpakken(w, r, o) → s, klaar om verder te spelen. */
import { rng, herreken, hexField, wildzones } from './eco.js';

export const VERSIE = 1;
// wat uit de wereld volgt of bij het laden opnieuw berekend wordt
const NIET = new Set(['w', 'r', 'R', 'dist', 'reis', 'route']);
const RIJEN = { Float32Array, Float64Array, Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array };

// ruwe bytes als tekst (base64), in brokken zodat lange rijen geen stapelfout geven
function naarB64(u) { let t = ''; for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(t); }
function vanB64(b) { const t = atob(b), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }

function pak(v) {
  if (v == null || typeof v !== 'object') return typeof v === 'number' && !Number.isFinite(v) ? { $n: String(v) } : v;
  if (Array.isArray(v)) return v.map(pak);
  if (v instanceof Map) return { $m: [...v].map(([k, x]) => [pak(k), pak(x)]) };
  if (v instanceof Set) return { $s: [...v].map(pak) };
  const t = v.constructor?.name;
  if (RIJEN[t]) {
    let nz = 0; for (let i = 0; i < v.length; i++) if (v[i]) nz++;
    if (nz * 3 < v.length) { const i0 = [], w0 = []; for (let i = 0; i < v.length; i++) if (v[i]) { i0.push(i); w0.push(v[i]); } return { $t: t, n: v.length, i: i0, v: w0 }; }
    return { $t: t, b: naarB64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) };
  }
  if (typeof v === 'function') return undefined;
  const o = {}; for (const k of Object.keys(v)) { const x = pak(v[k]); if (x !== undefined) o[k] = x; } return o;
}
function uitpak(v) {
  if (v == null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(uitpak);
  if ('$n' in v) return Number(v.$n);
  if (v.$m) return new Map(v.$m.map(([k, x]) => [uitpak(k), uitpak(x)]));
  if (v.$s) return new Set(v.$s.map(uitpak));
  if (v.$t) { const C = RIJEN[v.$t]; if (v.a) return C.from(v.a); if (v.b) { const u = vanB64(v.b); return new C(u.buffer, 0, u.byteLength / C.BYTES_PER_ELEMENT); } const a = new C(v.n); v.i.forEach((i, k) => { a[i] = v.v[k]; }); return a; }
  const o = {}; for (const k of Object.keys(v)) o[k] = uitpak(v[k]); return o;
}

export function inpakken(s) {
  const o = { versie: VERSIE, rng: s.R.staat() };
  for (const k of Object.keys(s)) if (!NIET.has(k) && k !== 'houtNu' && k !== 'wild') { const x = pak(s[k]); if (x !== undefined) o[k] = x; }
  // het hout: alleen wat verschilt van het begin (de rest volgt uit de wereld)
  const hi = [], hv = []; for (let i = 0; i < s.houtNu.length; i++) if (s.houtNu[i] !== s.r.hout[i]) { hi.push(i); hv.push(s.houtNu[i]); }
  o.houtNu = { i: hi, b: naarB64(new Uint8Array(Float32Array.from(hv).buffer)) };
  // het wild: de zones volgen uit de wereld, de stand per zone niet
  if (s.wild) { const { zone, ...rest } = s.wild; o.wild = pak(rest); }
  return o;
}
export function uitpakken(w, r, o) {
  if (!o || o.versie !== VERSIE) throw new Error('Onbekende bewaarversie');
  const s = { w, r };
  for (const k of Object.keys(o)) if (k !== 'versie' && k !== 'rng' && k !== 'houtNu' && k !== 'wild') s[k] = uitpak(o[k]);
  s.R = rng(1); s.R.zet(o.rng);
  s.dist = hexField(w, s.c);
  s.houtNu = Float32Array.from(r.hout); { const u = vanB64(o.houtNu.b), hv = new Float32Array(u.buffer, 0, u.byteLength / 4); o.houtNu.i.forEach((i, k) => { s.houtNu[i] = hv[k]; }); }
  if (o.wild) s.wild = { ...uitpak(o.wild), zone: wildzones(s).zone };
  herreken(s);
  return s;
}
