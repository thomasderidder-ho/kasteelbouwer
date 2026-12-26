// Ruimte: waar niemand door kan. Het vuur, de oude boom, houtstapels en afgewerkte bouwwerken met een dicht volume. Wie loopt, schuift erlangs; de lange weg gaat er al omheen.
import { maat, isLijn, wereld } from './kamp.js';
import { celVan, vergeet } from './wegen.js';

const DICHT = new Set(['hut', 'rek', 'droogrek', 'mijt', 'palen', 'afdak']); // onder een schaduwzeil loop je gewoon door; van een slaapzeil telt enkel de lage kant, zodra het doek hangt
const LIJF = .22, STAPEL = { balk: [2.2, 1.25], knot: [1.3, 1], twijg: [1.2, .95] }; // halve lengte en breedte van een stapel, zoals hij getekend wordt

const KLEIN = { schip: [.85, 1.6], steen: [.85, .5], boot: [.45], geitjes: [.5], huisje: [.45], eikels: [.35], ijs: [.3], dorpje: [.95], goot: [.3, 2.8], tentje: [.6, .85], takken: [.95, 1.2], rotsen: [.95, .85] }; // halve lengte en breedte, of enkel een straal

export function ruimteBij(R) { // enkel opnieuw rekenen als er iets veranderd is
  const P = R.plannen.filter(p => DICHT.has(p.soort) && (p.klaar != null || p.soort === 'afdak' && p.delen.some((d, i) => d.mat === 'zeil' && p.gezet[i])) && !p.vernield && !isLijn(p)), S = R.extra.filter(b => b.stapel && b.rest > 0);
  const K = Object.entries(KLEIN).map(([id, r]) => [id, R.spoor?.[id], r]).filter(([id, q]) => q && (id === 'steen' || q.st.filter(Boolean).length > (id === 'schip' ? 6 : 0))); // wat de kinderen maakten: volwassenen lopen eromheen, kinderen mogen erin
  const sleutel = [R.boom, R.vuur?.x, R.vuur?.z, ...P.map(p => p.id), 's', ...S.map(b => b.id), 'k', ...K.map(([id, q]) => id + q.x)].join(); if (sleutel === R.net.sleutel) return; R.net.sleutel = sleutel;
  const l = []; if (R.vuur) l.push({ x: R.vuur.x, z: R.vuur.z, r: .7 + LIJF }); if (R.boom) l.push({ x: R.kamp.x, z: R.kamp.z, r: .55 + LIJF }); for (const b of S) { const [a, c] = STAPEL[b.mat] || [.9, .9]; l.push({ id: b.id, x: b.x, z: b.z, c: 1, s: 0, a: a + LIJF, b: c + LIJF }); }
  for (const [id, q, [a, b]] of K) { const h = q.hoek || 0, [x, z] = id === 'goot' ? wereld(q, 0, -2.7) : [q.x, q.z]; if (!b) { l.push({ id: 'spoor-' + id, x: q.x, z: q.z, r: a + LIJF, voor: 'groot' }); continue; } l.push({ id: 'spoor-' + id, x, z, c: Math.cos(h), s: Math.sin(h), a: a + LIJF, b: b + LIJF, ...(id !== 'steen' ? { voor: 'groot' } : null) }); if (id === 'rotsen') for (const k of [-1, 1]) { const [X, Z] = wereld(q, k * 1.02, 0); l.push({ id: 'spoor-' + id, x: X, z: Z, c: Math.cos(h), s: Math.sin(h), a: .4, b: .85, voor: 'kind' }); } }
  R.net.vol.fill(0); for (const p of P) { const [a, b] = maat(p), h = p.vorm.hoek || 0, laag = p.soort === 'afdak', [mx, mz] = laag ? wereld(p.vorm, 0, -.75) : [p.vorm.x, p.vorm.z], m = { id: p.id, x: mx, z: mz, c: Math.cos(h), s: Math.sin(h), a: a / 2 + LIJF, b: (laag ? .85 : b / 2) + LIJF }; if (laag) { /* een kind kan verder onder het zeil dan een volwassene, die er rechtop pas vooraan onder past */ const [gx, gz] = wereld(p.vorm, 0, -.38); l.push({ ...m, voor: 'kind' }, { ...m, x: gx, z: gz, b: 1.22 + LIJF, voor: 'groot' }); } else l.push(m); for (let i = -m.a + .3; i < m.a; i += .8) for (let j = -m.b + .3; j < m.b; j += .8) R.net.vol[celVan(m.x + i * m.c + j * m.s, m.z - i * m.s + j * m.c)] = 1; }
  R.net.muren = l; vergeet(R.net);
}
const binnen = (m, x, z) => { const dx = x - m.x, dz = z - m.z; if (m.r) { const d = Math.hypot(dx, dz); return d < m.r ? m.r - d : 0; } const u = dx * m.c - dz * m.s, v = dx * m.s + dz * m.c, d = Math.min(m.a - Math.abs(u), m.b - Math.abs(v)); return d > 0 ? d : 0; };
const uitstap = (m, x, z, vx, vz) => { // het punt op de rand dat bij (x, z) hoort; ligt dat te diep, dan het punt aan de kant van (vx, vz)
  if (binnen(m, x, z) > .75) { x = vx; z = vz; } const dx = x - m.x, dz = z - m.z;
  if (m.r) { const d = Math.hypot(dx, dz); return d < .01 ? [m.x + m.r, m.z] : [m.x + dx / d * m.r, m.z + dz / d * m.r]; }
  let u = dx * m.c - dz * m.s, v = dx * m.s + dz * m.c; const du = m.a - Math.abs(u), dv = m.b - Math.abs(v);
  if (du > 0 && dv > 0) { if (du < dv) u = Math.sign(u || 1) * m.a; else v = Math.sign(v || 1) * m.b; } else { u = Math.max(-m.a, Math.min(m.a, u)); v = Math.max(-m.b, Math.min(m.b, v)); }
  return [m.x + u * m.c + v * m.s, m.z - u * m.s + v * m.c]; };

export const inIets = (R, q) => R.net.muren.some(m => m.voor !== 'groot' && binnen(m, q.x, q.z) > .02);
// een doel dat in iets dichts ligt, wordt een plek ernaast
const nietVoor = (m, w) => m.voor && (m.voor === 'kind') !== !!w.kind;
export function ernaast(muren, w, x, z, mag) { for (const m of muren) if (!nietVoor(m, w) && !mag?.includes(m.id) && binnen(m, x, z) > .02) return uitstap(m, x, z, w.x, w.z); return [x, z]; }

// één stap van w naar (nx, nz), op weg naar (tx, tz): wie ergens tegenaan loopt, schuift erlangs aan de kortste kant
export function schuif(muren, w, nx, nz, tx, tz, mag) {
  const st = Math.hypot(nx - w.x, nz - w.z); if (w.door > 0) { w.door = Math.min(6, w.door) - st; return [nx, nz]; } const uit = schuifLangs(muren, w, nx, nz, tx, tz, mag, st);
  if (!uit) return [nx, nz]; const b = w.bots ||= { n: 0, x: w.x, z: w.z }; /* n en door in meter en niet in stappen: van dichtbij loopt de klok trager en zijn de stappen klein */ // komt hij in een nauwe hoek niet vooruit, dan stapt hij er gewoon door in plaats van te blijven trappelen
  if (Math.hypot(b.x - w.x, b.z - w.z) > .8) { b.n = 0; b.x = w.x; b.z = w.z; } else if ((b.n += st) > 2.4) { b.n = 0; w.door = 6; }
  return uit;
}
function schuifLangs(muren, w, nx, nz, tx, tz, mag, st) {
  for (const m of muren) { if (nietVoor(m, w) || mag?.includes(m.id) || !binnen(m, nx, nz)) continue;
    if (binnen(m, w.x, w.z) > .05) { const [x, z] = uitstap({ ...m }, w.x, w.z, w.x, w.z), d = Math.hypot(x - w.x, z - w.z) || 1, s = Math.min(d, st); return [w.x + (x - w.x) / d * s, w.z + (z - w.z) / d * s]; } // hij stond er al in: rustig naar buiten
    if (m.r) { const a = Math.atan2(w.z - m.z, w.x - m.x), b = Math.atan2(tz - m.z, tx - m.x), v = Math.atan2(Math.sin(b - a), Math.cos(b - a)), h = a + Math.sign(v || 1) * Math.min(Math.abs(v), st / m.r); return [m.x + Math.cos(h) * m.r, m.z + Math.sin(h) * m.r]; }
    const L = (x, z) => [(x - m.x) * m.c - (z - m.z) * m.s, (x - m.x) * m.s + (z - m.z) * m.c], p = L(w.x, w.z), t = L(tx, tz), H = [m.a, m.b], k = H[0] - Math.abs(p[0]) < H[1] - Math.abs(p[1]) ? 0 : 1, o = 1 - k, kant = Math.sign(p[k] || 1); // k: haaks op de wand, o: langs de wand
    const over = t[k] * kant < -H[k] + .01, r = Math.sign((over ? p[o] + t[o] : t[o] - p[o]) || 1); p[k] = kant * H[k]; p[o] += r * (over ? st : Math.min(st, Math.abs(t[o] - p[o])));
    return [m.x + p[0] * m.c + p[1] * m.s, m.z - p[0] * m.s + p[1] * m.c]; }
  return null;
}
