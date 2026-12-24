/* De steenarend: komt van over de kam aangegleden, vindt stijgende lucht boven de helling, schroeft in ruime bochten omhoog en glijdt weer weg. Hij slaat zelden met de vleugels en landt niet.
   Een bocht met straal r bij snelheid v vraagt een helling van atan(v²/(g·r)): bij 12 m/s en 34 m is dat ongeveer 23 graden. */
import { BIJZONDER } from '../zeldzaam.js';
import { slag, zweef } from './houding.js';
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), hoek = d => Math.atan2(Math.sin(d), Math.cos(d)), G = 9.81;
export const mag = ({ uur, op, onder } = { uur: 12, op: 6, onder: 18 }, weer) => uur > op + 2.5 && uur < onder - 1.5 && !((weer?.regen ?? 0) > .1 || (weer?.wind ?? 0) > .6);
/* waar stijgt de lucht? boven de hoogste helling op een afstand waar je hem kan zien */
export function kam(land, k) { let b = null, bs = -1e9; for (let x = k.x - 75; x <= k.x + 75; x += 7) for (let z = k.z - 85; z <= k.z + 40; z += 7) { const d = Math.hypot(x - k.x, z - k.z); if (d < 45 || d > 100) continue; const s = land(x, z) - d * .12; if (s > bs) { bs = s; b = { x, z, y: land(x, z) }; } } return b; }
export function stuurArend(b, thermiek, ruim, weg) {
  const h = b.h, a0 = Math.atan2(thermiek.z, thermiek.x) + (b.nr % 2 ? .9 : -.9), k = b.nr % 2 ? 1 : -1, top = Math.max(thermiek.y + 34, 46), duur = BIJZONDER.arend.duur; let t = 0, koers = 0, v = 13, rol = 0, slaan = 0, f = 0, sinds = 9;
  Object.assign(b, { x: thermiek.x + Math.cos(a0) * 260, y: top + 22, z: thermiek.z + Math.sin(a0) * 260, staat: 'vlieg' }); koers = Math.atan2(thermiek.z - b.z, thermiek.x - b.x);
  b.stap = dt => { t += dt; const dx = thermiek.x + Math.min(30, t * .25) * k - b.x, dz = thermiek.z - b.z, d = Math.hypot(dx, dz) || 1, r = 34 + 8 * Math.sin(t * .11), gaat = t > duur || b.vertrek;
    /* ver weg: recht op de thermiek af; dichtbij: eromheen blijven draaien; daarna wegglijden */
    const wil = gaat ? koers + .02 * k : Math.atan2(dz, dx) + (d > r * 2.2 ? Math.asin(klem(r / d)) : Math.PI / 2 - klem((d - r) / r, -.7, .9)) * -k, dr = hoek(wil - koers), maxA = G * Math.tan(.5), zij = klem(dr * v * .5, -maxA, maxA);
    rol += (Math.atan(zij / G) - rol) * Math.min(1, dt * 1.6); koers += G * Math.tan(rol) / v * dt; const stijg = gaat ? -1.1 : d < r * 1.8 ? (b.y < top + 26 ? 1.3 : -.2) : -.9; b.vy += (stijg - b.vy) * Math.min(1, dt * .8); b.x += Math.cos(koers) * v * dt; b.z += Math.sin(koers) * v * dt; b.y = Math.max(b.y + b.vy * dt, ruim(b.x, b.z) + 12); b.vx = Math.cos(koers) * v; b.vz = Math.sin(koers) * v;
    /* een paar trage slagen bij het aankomen en af en toe tussendoor */ sinds += dt; if (sinds > 17 + 6 * Math.sin(t)) sinds = 0; slaan += ((sinds < 1.9 && Math.abs(rol) < .3 ? 1 : 0) - slaan) * Math.min(1, dt * 3.5); f = (f + dt * b.P.slag) % 1;
    zweef(h); h.e = .17 + .02 * Math.sin(t * .9); h.el = -.02; h.eh = .05; h.tip = .30; h.pijl = gaat || d > r * 2.2 ? .22 : .02; h.waaier = .25 + .55 * klem(Math.abs(rol) * 2.4); h.staartR = .16 * Math.sin(t * .7) - rol * .25; if (slaan > .02) { const z = { e: h.e, el: h.el, eh: h.eh, tip: h.tip, tw: h.tw, buig: h.buig }; slag(h, f, .62, .12, .8); for (const q in z) h[q] = z[q] + (h[q] - z[q]) * slaan; }
    Object.assign(h, { x: b.x, y: b.y, z: b.z, yaw: -koers, kantel: .02, rol, vouw: 0, been: 0, nek: .02, kort: 0, kopY: .5 * Math.sin(t * .37) * k, kopK: -.35, staartK: 0, scheef: 0 }); if (gaat && d > 330) weg(b); };
  b.stap(1e-4); return b;
}
