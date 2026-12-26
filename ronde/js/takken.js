/* Takken die vrijkomen, blijven zichtbaar en krijgen een plek (Thomas, 26-12-2026: "Bij vrijmaken van terrein, bij rooien van boom of opkuis gevallen boom, wordt er een berg of ril opgetrokken").
   Waar gerooid is, liggen eerst losse takken: R.extra met los: true. Wie vrij is, draagt ze weg (meehelp.js): naar de takkenril als de paaltjes er staan, anders naar de takkenhoop net buiten het kamp ('stapel-tak').
   Komt er later een ril, dan gaat ook de hoop erop. 's Avonds ligt alles op zijn plaats. Het kost geen mensen en de speler hoeft niets te kiezen. rest = aantal bundels. */
import { hoogte, helling, inBeek, GROEN, BRONNEN, STRAND } from './land.js';
import { langs, isLijn, erin, midden, plekFout, rilRuimte } from './kamp.js';
import { route, lengte } from './wegen.js';

export const TAK = { boom: 3, struik: 1, meest: 8, ver: 60, last: 4, hoop: 40 }; // bundels per boom en per struik, per bouwplek hoogstens zoveel; wat verder dan 60 m ligt, blijft in het bos; één mens draagt vier bundels; hoger wordt de hoop niet
const ver = (a, x, z) => Math.hypot(a.x - x, a.z - z), ril = R => R.plannen.filter(p => p.soort === 'ril' && !p.vernield);
const hoop = R => R.extra.find(b => b.id === 'stapel-tak'), losse = R => R.extra.filter(b => b.los && b.rest > 0);
const paaltjes = p => p.delen.every((d, i) => d.laag || p.gezet[i]); // vanaf nu weet iedereen waar de takken naartoe moeten

/* een vrije plek buiten het kamp: niet op een pad, niet bij het water, en liefst waar toch geen slaapzeil kan staan */
function hoopplek(R) {
  const K = R.kamp, V = R.vuur, paden = [...BRONNEN, STRAND].flatMap(b => route(R.net, V.x, V.z, b.x, b.z)), a0 = Math.atan2(BRONNEN[1].x - K.x, BRONNEN[1].z - K.z); let best = null;
  for (let d = 15; d < 28; d += 2) for (let i = 0; i < 24; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .262, x = K.x + Math.sin(a) * d, z = K.z + Math.cos(a) * d; if (hoogte(x, z) < .8 || inBeek(x, z) || helling(x, z).s > .35 || ver(V, x, z) < 13 || R.gezien && !R.gezien(x, z)) continue;
    if (BRONNEN.some(b => ver(b, x, z) < 7) || R.extra.some(b => b.stapel && ver(b, x, z) < 4) || R.plannen.some(p => !p.vernield && p.vorm && (isLijn(p) ? langs(p.vorm.punten, 1).some(q => Math.hypot(q[0] - x, q[1] - z) < 3) : erin(p, x, z, 3)))) continue;
    const punt = d + Math.ceil(i / 2) * .6 + (paden.some(q => Math.hypot(q[0] - x, q[1] - z) < 3) ? 25 : 0) + (plekFout('afdak', { x, z, hoek: 0 }, R, true) ? 0 : 8); if (!best || punt < best.punt) best = { punt, x, z };
  }
  return { x: +(best?.x ?? K.x + Math.sin(a0) * 18).toFixed(1), z: +(best?.z ?? K.z + Math.cos(a0) * 18).toFixed(1) };
}
const maakHoop = R => hoop(R) || (R.extra.push({ id: 'stapel-tak', mat: 'tak', stapel: true, ...hoopplek(R), rest: 0, naam: 'de takken' }), hoop(R));

/* waar de takken nu heen gaan: een ril die nog takken nodig heeft (de leegste eerst), anders de hoop */
export function bestemming(R) {
  const p = ril(R).filter(p => p.klaar != null ? (p.takken || 0) < rilRuimte(p) : paaltjes(p)).sort((a, b) => (a.klaar != null) - (b.klaar != null) || (a.takken || 0) / rilRuimte(a) - (b.takken || 0) / rilRuimte(b))[0];
  if (!p) return { hoop: maakHoop(R), ...plaats(maakHoop(R)) }; const P = langs(p.vorm.punten, 1), [x, z] = P[(p.takken || 0) * 3 % P.length] || midden(p); return { p, x, z };
}
const plaats = q => ({ x: q.x, z: q.z });
function leg(R, naar, n, hout) {
  if (naar.p && !R.plannen.includes(naar.p)) naar = bestemming(R); const q = naar.p || naar.hoop; if (hout) q.hout = hout; q.vers = R.nu;
  if (!naar.p) q.rest = Math.min(TAK.hoop, q.rest + n); else if (q.klaar == null) q.voorraad.tak = (q.voorraad.tak || 0) + n; else { q.takken = (q.takken || 0) + n; R.nieuws.push({ soort: 'takken', p: q }); }
}

/* waar altijd dood hout te rapen valt: onder de dichtste bomen buiten het kamp */
let raap = null; export function raaptak(R) {
  if (raap?.van === R.kamp && raap.boom === R.boom) return raap; const K = R.kamp; let b = null, bd = 1e9; for (const q of GROEN) { if (q.h < 2.5) continue; const d = ver(K, q.x, q.z); if (d > 10 && d < bd && hoogte(q.x, q.z) > .8 && !inBeek(q.x, q.z) && lengte(route(R.net, K.x, K.z, q.x, q.z)) < d * 1.6 + 6) { bd = d; b = q; } }
  const P = route(R.net, K.x, K.z, ...(b ? [b.x, b.z] : [BRONNEN[1].x, BRONNEN[1].z])); let m = 0, i = 1; while (i < P.length - 1 && (m += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])) < 32) i++; /* staan de bomen verder, dan ligt er onderweg al genoeg */ const [x, z] = P[Math.min(i, P.length - 1)] ?? [K.x + 12, K.z];
  return raap = { x, z, van: K, boom: R.boom };
}
/* er komen takken vrij */
export function takkenVrij(R, x, z, n, hout) {
  if (!R.boom || n < 1 || ver(R.kamp, x, z) > TAK.ver) return; const b = R.extra.find(q => q.los && ver(q, x, z) < 3); if (b) { b.rest = Math.min(12, b.rest + n); return; }
  R.takNr = (R.takNr || 0) + 1; R.extra.push({ id: 'tak-' + R.takNr, mat: 'tak', los: true, x: +x.toFixed(1), z: +z.toFixed(1), rest: n, hout, vers: R.nu, naam: 'losse takken' });
}
const boomsoort = R => R.boom === 'den' ? 'den' : 'eik';
export const boomWeg = (R, q) => takkenVrij(R, q.x, q.z, TAK.boom, boomsoort(R));
/* de bouw begint: wat op de plek groeide, moet weg */
export function plekVrij(R, p) {
  if (p.op || p.soort === 'ril' || !p.vorm || p.soort === 'klieven') return; const P = isLijn(p) ? langs(p.vorm.punten, 1.2) : null; let n = 0, h = 0;
  for (const q of GROEN) if (P ? P.some(([x, z]) => Math.hypot(q.x - x, q.z - z) < 1.2) : ver(q, p.vorm.x, p.vorm.z) < 14 && erin(p, q.x, q.z, .4)) { if (q.h > 2) h++; n += q.h > 2 ? TAK.boom : TAK.struik; }
  if (n) takkenVrij(R, p.werf[0] + 1.3, p.werf[1] + .8, Math.min(TAK.meest, n), h ? boomsoort(R) : 'struik');
}
/* de ril is af: wat er al te veel lag, telt mee als vulling */
export function rilKlaar(R, p) { p.takken = Math.min(rilRuimte(p), p.voorraad.tak || 0); p.voorraad = {}; p.vers = R.nu; p.hout ??= hoop(R)?.hout ?? 'struik'; }

/* wat iemand die vrij is kan wegdragen. Geeft { mat, x, z, van, n, naar } of null */
export function takWerk(R) {
  const vrij = b => b.rest - R.wie.reduce((s, w) => s + (w.klein?.van === b && !w.klein.vol ? w.klein.n : 0), 0); let b = losse(R).find(b => vrij(b) > 0);
  if (!b) { const h = hoop(R); if (!h || vrij(h) < 1 || !ril(R).some(p => p.klaar != null && (p.takken || 0) + R.wie.reduce((s, w) => s + (w.klein?.naar?.p === p ? w.klein.n : 0), 0) < rilRuimte(p))) return null; b = h; }
  return { mat: 'tak', x: b.x, z: b.z, s: 0, vol: false, van: b, n: Math.min(TAK.last, vrij(b)), naar: bestemming(R) };
}
export const takOp = (R, T) => { T.van.rest -= T.n; if (T.van.los && T.van.rest <= 0) R.extra = R.extra.filter(b => b !== T.van); };
export const takNeer = (R, T) => leg(R, T.naar, T.n, T.van.hout);
export const takTerug = (R, w) => { const T = w.klein; if (T?.mat === 'tak' && T.vol) takNeer(R, T); }; // hij moet iets anders doen: de takken gaan niet verloren
/* 's avonds: wat nog los ligt, is ook weg */
export function takkenAf(R) { for (const w of R.wie) takTerug(R, w); for (const b of losse(R)) leg(R, bestemming(R), b.rest, b.hout); R.extra = R.extra.filter(b => !b.los); }
