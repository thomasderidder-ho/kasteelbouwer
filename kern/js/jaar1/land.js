/* Jaar 1: het echte land, in de vorm die de speelregels verwachten (zelfde namen als ronde/js/land.js, dat hierdoor vervangen wordt in de importmap van jaar1.html).
   x = oost, z = zuid, maten in meter. Zuivere data: draait ook in node, zodat proefspelers op hetzelfde land lopen als de speler. */
import { KEIEN, pasAanleg } from '../kust/baai.js';
import { maakLand, pakUit, langs, RIVIER, HALF, klem, bijVoorde } from '../land.js';
import { PLEKKEN, BUREN as BU, BRONPLEK, BRON1, PUNTEN, STRAND as S0, DOMEIN, TEKST } from './plekken.js';
import { pasMond } from '../mond.js';
import { EILAND, NAAM, bestand } from '../eilanden/nu.js';
import { pakPlanten } from '../plantdata.js';
import { graafLaagtes, omtrek, uv, xz, straal } from '../laagtes.js';
import { zoekMeren } from '../eilanden/vondsten.js';
import { HOOFDWIND } from '../wind.js';
import * as RUINEPLAN from '../eilanden/ruineplan.js';
const { MUURPUNTEN, LANDRUINE } = RUINEPLAN;
import * as MAAT from '../maat.js';
export { klem };
const lijst = globalThis.K?.planten?.P ?? (await pakPlanten(true))?.P ?? [];   // plantenlijst van planten.js
const land = globalThis.K?.land ?? (l => { graafLaagtes(l, lijst); pasMond(l); return l; })(maakLand(pasAanleg(await pakUit((await bestand('land', () => import('./landdata.js'))).LAND))));
export const STAP = 2, X0 = DOMEIN[0], Z0 = DOMEIN[1], NX = (DOMEIN[2] - X0) / STAP + 1, NZ = (DOMEIN[3] - Z0) / STAP + 1;
export const DAGMARS = EILAND?.dagmars ?? 172;   // zover als de verste plek ligt, plus een omweg
export const BOMEN = PLEKKEN.map(p => ({ id: p.id, naam: p.naam, x: p.x, z: p.z, m: 1.1, soort: p.soort })), BUREN = BU, STRAND = { ...S0 }, DORP = { x: 34, z: 4 };
export function toeval(zaad) { let a = zaad >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const zacht = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hoogte = (x, z) => land.op(x, z);
export function helling(x, z, r = 2) { const gx = (hoogte(x + r, z) - hoogte(x - r, z)) / (2 * r), gz = (hoogte(x, z + r) - hoogte(x, z - r)) / (2 * r); return { gx, gz, s: Math.hypot(gx, gz) }; }
export const rasterHoogte = Float32Array.from({ length: NX * NZ }, (_, k) => hoogte(X0 + (k % NX) * STAP, Z0 + ((k / NX) | 0) * STAP));
/* rivier: afstand tot de oever en hoogte van het water, één keer per cel opgezocht */
export const LAAGTES = land.laagtes ?? []; const LAAG = LAAGTES; export const bronBij = (x, z, r = 7) => LAAG.filter(k => k.soort === 'bron' && Math.hypot(k.x - x, k.z - z) < r)[0] ?? null;
const oever = (x, z) => { const q = langs(RIVIER, x, z); let u = [q.d - q.v[1], q.v[0]]; for (const k of LAAG) { if (k.soort !== 'bron' || Math.abs(x - k.x) > 36 || Math.abs(z - k.z) > 36) continue; const e = omtrek(k, ...uv(k, x, z)), d = Math.max(-.7, Math.hypot(x - k.x, z - k.z) * (1 - 1 / Math.max(e, .1))); if (d < 32 && d < u[0]) u = [d, k.y]; } return u; }, RD = new Float32Array(NX * NZ), RY = new Float32Array(NX * NZ); for (let k = 0; k < NX * NZ; k++) [RD[k], RY[k]] = oever(X0 + (k % NX) * STAP, Z0 + ((k / NX) | 0) * STAP);
const lees = (F, x, z) => { const a = klem((x - X0) / STAP, 0, NX - 1.001), b = klem((z - Z0) / STAP, 0, NZ - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * NX + i; return (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + NX] * (1 - u) + F[k + NX + 1] * u) * v; };
export const totBeek = (x, z) => Math.max(0, lees(RD, x, z)), bovenWater = (x, z) => Math.max(0, hoogte(x, z) - lees(RY, x, z) + .3), beekvlak = (x, z) => lees(RY, x, z);
/* door een meertje loopt niemand: dat telt als dicht, net als de zee */
const MEER = new Set(zoekMeren(land.H, MAAT.NX, MAAT.NZ, MAAT.X0, MAAT.Z0).flatMap(m => m.cel.filter(c => land.H[c] < m.peil - .25).map(c => { const x = c % MAAT.NX + MAAT.X0, z = (c / MAAT.NX | 0) + MAAT.Z0; return Math.round((z - Z0) / STAP) * NX + Math.round((x - X0) / STAP); })));
export const zeeCel = k => MEER.has(k) || rasterHoogte[k] < .3 && !(RD[k] < 0 && rasterHoogte[k] > -.25), beekCel = k => RD[k] < 0 ? bijVoorde(X0 + (k % NX) * STAP, Z0 + ((k / NX) | 0) * STAP, .6) ? .6 : 14 : 0;   // iedereen gaat bij een voorde over, ook als dat wat verder is

export const inZee = (x, z) => hoogte(x, z) < .35, inBeek = (x, z) => lees(RD, x, z) < .5;
export const binnen = (x, z) => x > X0 + 8 && x < X0 + (NX - 5) * STAP && z > Z0 + 8 && z < Z0 + (NZ - 5) * STAP;
/* kust: de waterlijn van de baai als reeks punten; langs = meter langs het water vanaf het strand (naar het oosten positief), op = meter landinwaarts */
const LIJN = PUNTEN.kust, L0 = LIJN.findIndex(p => p[2] === 0), opLijn = s => { let i = 0; while (i < LIJN.length - 2 && LIJN[i + 1][2] < s) i++; const a = LIJN[i], b = LIJN[i + 1], t = klem((s - a[2]) / (b[2] - a[2]), 0, 1), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [a[0] + dx * t, a[1] + dz * t, -dz / l, dx / l]; };
const zijde = (() => { const [x, z, nx, nz] = opLijn(0); return hoogte(x + nx * 6, z + nz * 6) > hoogte(x - nx * 6, z - nz * 6) ? 1 : -1; })();
export const strandpunt = (s, op) => { const [x, z, nx, nz] = opLijn(s); return { x: x + nx * op * zijde, z: z + nz * op * zijde }; };
/* zelfde punt aan de waterlijn, maar naast de grote rotsblokken: zo dicht mogelijk bij de gevraagde plaats, met vrije weg tot in het water */
export const strandVrij = (s, op) => { for (let n = 0; n < 60; n++) { const q = s + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .5; if ([op, 0, -2, -4].every(o => { const p = strandpunt(q, o); return KEIEN.every(k => Math.hypot(k[0] - p.x, k[1] - p.z) > k[2] * 1.1 + 1.2); })) return strandpunt(q, op); } return strandpunt(s, op); };
export const landing = (s, op) => { const b = strandpunt(s, op); const o = strandpunt(0, 0); return { x: STRAND.x + b.x - o.x, z: STRAND.z + b.z - o.z }; };
export const langsKust = (x, z) => LIJN.reduce((b, p) => { const d = Math.hypot(p[0] - x, p[1] - z); return d < b[0] ? [d, p[2]] : b; }, [1e9, 0])[1], afstandZee = (x, z) => LIJN.reduce((b, p) => Math.min(b, Math.hypot(p[0] - x, p[1] - z)), 1e9);
/* bronnen: elke kampplek heeft haar eigen steen, hout, water, riet en leem in de buurt; vóór de keuze gelden die van de eerste plek */
export const BRONNEN = ['steen', 'hout', 'beek', 'riet', 'leem'].map(id => ({ id, mat: id === 'beek' ? 'water' : id, x: 0, z: 0, naam: { steen: 'de rotsen', hout: 'het bos', beek: 'de beek', riet: 'het riet aan de beek', leem: 'de leem aan de beek' }[id] }));
export const DIEP = {}, KASTANJES = {}, OEVER = [], PUNT = { ...PUNTEN, landruine: LANDRUINE /* { kant, puin }: ligt er bij deze landing een ruïne met losse stenen? */ }; export const RUINE = { x: PUNTEN.ruine[0], z: PUNTEN.ruine[1] }, WEIDE = { x: PUNTEN.weide[0], z: PUNTEN.weide[1] };
/* bomen die de regels kennen (kappen, honing, paddenstoelen); struiken verbergt het beeld zelf. nr = plaats in de plantenlijst van planten.js */
/* op nummer, zoals in eilanden/<naam>/soorten.json: tot 64 overal gelijk, daarna eigen aan het eiland. ronde/hulp/bomen.mjs kijkt na of de namen kloppen */
export const BOOMNR = { alle: [4, 5, 6, 13, 14, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33], schuin: [65, 66, 70, 71], kalk: [65, 66, 70, 71], lava: [65], zand: [65, 66], vulkaan: [65], krater: [65], ruggen: [65, 66], duinen: [65, 66], kommen: [65, 66, 70, 71] };
const SOORT = Object.fromEntries([...BOOMNR.alle, ...(BOOMNR[NAAM] ?? [])].map(n => [n, 1]));
/* de kleine vondsten liggen rond het gekozen kamp, elk op een plek die erbij past; twee mogelijkheden per vondst */
const VOND = { schelp: q => q.s > .3 && q.s < .7, wilgeit: q => q.s > .2 && q.s < .5, raapsteen: q => q.s < .3, kraanvogels: q => q.s < .15 && q.d > 30, bron: q => q.s > .08 && q.s < .3, sporen: q => q.s < .3, olijf: q => q.s < .35, schildpad: q => q.s < .15, vuurvlieg: q => q.rd > 1 && q.rd < 14 };
function strooi(id, zaad) { const P = PLEKKEN.find(p => p.id === id) || PLEKKEN[0], r = toeval(zaad * 131 + id.charCodeAt(0)), al = LAAG.map(k => [k.x, k.z]); { const eigen = s => LAAG.filter(k => k.soort === s && k.kamp === P.id); PUNT.bron = eigen('winter').map(k => [k.x, k.z]); PUNT.sporen = eigen('berm').map(k => xz(k, 0, -.62).map(v => +v.toFixed(2))); } for (const k in VOND) { if (PUNT[k]?.length && (k === 'bron' || k === 'sporen')) continue; PUNT[k] = []; for (let n = 0; n < 900 && PUNT[k].length < 2; n++) { const d = 20 + r() * (n > 400 ? 70 : 38), a = r() * 6.283, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (!binnen(x, z) || hoogte(x, z) < 1 || inBeek(x, z)) continue; const q = { d, s: helling(x, z).s, rd: totBeek(x, z) }; if ((n < 800 ? !VOND[k](q) : q.s > .6) || al.some(([X, Z]) => Math.hypot(X - x, Z - z) < 9)) continue; const p = [+x.toFixed(1), +z.toFixed(1)]; PUNT[k].push(p); al.push(p); } if (!PUNT[k].length) PUNT[k].push([P.x + 20, P.z]); }
    /* de wilde olijf is een echte boom uit de begroeiing (plantensoort 0 en 1): de twee dichtste die ver genoeg van het kamp staan; je staat er net naast */
    const O = lijst.filter(p => (p.s === 0 || p.s === 1) && binnen(p.x, p.z) && Math.hypot(p.x - P.x, p.z - P.z) > 14).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).slice(0, 2); if (O.length && Math.hypot(O[0].x - P.x, O[0].z - P.z) < 95) PUNT.olijf = O.map(p => [+(p.x + .9).toFixed(1), +(p.z + 1.3).toFixed(1)]);
  }
export const vanKamp = (x, z) => klem(langsKust(x, z), -14, 60); export { TEKST };
export function zetPlek(id, zaad = 1) { const B = BRONPLEK[id] || BRONPLEK[PLEKKEN[0].id]; for (const b of BRONNEN) [b.x, b.z] = B[b.id]; { const b = BRONNEN[2], k = bronBij(b.x, b.z, 4), P = PLEKKEN.find(p => p.id === id) ?? PLEKKEN[0]; b.naam = k ? 'de bron' : 'de beek'; if (k) { /* water halen doe je aan de rand, langs de kant van het kamp maar nooit boven op de kopwand */ let m = 1e9; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, r = straal(k, a) + .9, [x, z] = xz(k, Math.cos(a) * r, Math.sin(a) * r), w = Math.hypot(P.x - x, P.z - z) + 9 * Math.max(0, Math.sin(a) - .15); if (w < m) { m = w; [b.x, b.z] = [Math.round(x * 10) / 10, Math.round(z * 10) / 10]; } } } } [DIEP.x, DIEP.z] = B.balk; [KASTANJES.x, KASTANJES.z] = B.kastanjes; OEVER.length = 0; for (const [x, z] of B.wilgen) OEVER.push({ x, z }); strooi(id, zaad); return true; }
zetPlek(PLEKKEN[0].id);
/* waar de wind vandaan komt [oost, zuid]: de hoofdwind van het eiland, anders zuidwest (aanname) */
export const WIND = (w => { const l = Math.hypot(...w); return w.map(v => v / l); })(HOOFDWIND[EILAND?.steen] ?? [-.8, .6]);
export const KIJK = PUNTEN.kijk;
/* struiken waar je liever omheen loopt */
export const STRUIKEN = lijst.filter(p => p.g === 1 && p.m > .4).concat(MUURPUNTEN); /* ook om de muren van een ruïne loopt men heen */
/* oude muren en oud water van dit eiland, voor de spelregels (elementen.js: luwte; jaar.js waterBron: water halen). Leeg zolang ruineplan.js ze niet geeft.
   OUDEMUUR: { x0, z0, x1, z1, h: [hoogtes in m, gelijk verdeeld], gat: [plaats, breedte, onder, boven] of een lijst daarvan }. OUDWATER: { soort: 'put' of 'regenbak', x, z } */
const vanRuines = f => f ? ['A', 'B', 'C'].flatMap(k => f(k) ?? []) : [];
export const OUDEMUUR = vanRuines(RUINEPLAN.RUINEMUREN), OUDWATER = vanRuines(RUINEPLAN.RUINEBRON);
/* wilde druiven die over een struik of in een els klimmen (lijstplant.js KLIMMERS). Ze worden bij het laden gezaaid en staan niet in de vooraf berekende lijst: zonder beeld is dit dus leeg */
export const DRUIVEN = lijst.filter(p => p.gast && p.m > .01 && /^druifklim/.test(globalThis.K?.planten?.S[p.s]?.naam)).map(p => ({ x: p.x, z: p.z, boom: globalThis.K.planten.S[p.gast.s].naam === 'els1' }));
export const PLANTEN = lijst.map((p, nr) => ({ x: p.x, z: p.z, soort: 0, m: p.m, hoek: p.d, nr, s: p.s, g: p.g, dik: [22, 23, 28, 29, 31, 32, 33].includes(p.s) && p.m > .8 /* één dikke stam: daar kan een bijennest in */ })).filter(p => p.g === 0 && SOORT[p.s] && p.nr > 11 && p.m > .05 && binnen(p.x, p.z));
/* alles wat hoger is dan 1,2 m, met zijn hoogte in m: dat geeft schaduw en luwte, ook als de regels het niet kennen als boom. HOOG = hoogte per soort bij maat 1, opgemeten; vanaf nummer 65 eigen aan het eiland */
const HOOG = [2.2, 2.6, 2.3, 9.4, 8.5, 4.5, 4.3, 1.9, 2.2, 2.2, .9, .9, 1.1, 3, 3.3, 1.3, 3.4, 1, .3, .3, .3, .4, 8, 6.9, 6.1, 5.4, 4.9, 5.6, 15.4, 12.3, 10.7, 9.9, 8.8, 7.5, .5, 1.3, 1.6, 1.2, 1.7, 1, .9, .9, .7, .6, .9, 1.9, 6.5, 5.5, 1.2, .9, 3.1, 2.9, 2.3, 2.1, 2, 1.9, 1.8, 2.1, 1, 1.3, .6, 1.5, 1.3, 2.2, 2.1, ...({ schuin: [8.8, 6.7, 1.1, 1, .3, 3.2, 6.3, 2.7], kalk: [8.8, 6.7, 1.1, 1, .3, 3.2, 6.3, 2.7], lava: [3.2], zand: [8.5, 3.2] }[NAAM] ?? [])];
export const GROEN = lijst.filter((p, nr) => nr > 11 && p.g < 2).map(p => ({ x: p.x, z: p.z, h: (HOOG[p.s] ?? 0) * (p.sy ?? p.m) })).filter(p => p.h > 1.2);

/* visdammen: hoogstens drie plaatsen in de rivier, stroomafwaarts van de plek waar water gehaald wordt, met een oever waar je in kan stappen. Enkel als de rivier dichter ligt dan het strand.
   f = stroomrichting, kant = waar de visser op de oever staat, sta = waar hij in het water staat, fuik = waar de korf ligt (o) en waar de mond naar wijst (r) */
const damBewaard = new Map(); export function visdammen(kx, kz) { if (kx === undefined) return []; const s = kx + ',' + kz; if (damBewaard.has(s)) return damBewaard.get(s); const uit = [], b = BRONNEN.find(q => q.id === 'beek'), k0 = RIVIER.reduce((m, p, k) => { const d = Math.hypot(p[0] - b.x, p[1] - b.z); return d < m[0] ? [d, k] : m; }, [1e9, 0])[1], zeeAf = afstandZee(kx, kz);
  for (let k = k0 + 3; k < RIVIER.length - 6 && uit.length < 3; k++) { const p = RIVIER[k], q = RIVIER[k + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), f = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], af = Math.hypot(p[0] - kx, p[1] - kz); if (af > zeeAf * .85 || p[3] < 2.6 || uit.some(u => Math.hypot(u.x - p[0], u.z - p[1]) < 11)) continue;
    const bodem = Math.min(hoogte(p[0], p[1]), hoogte(p[0] + f[0], p[1] + f[1])), wl = p[2] - .3, zij = [1, -1].map(z => { let v = 1; while (v < 7 && hoogte(p[0] - f[1] * z * v, p[1] + f[0] * z * v) < wl + .08) v += .1; const x = p[0] + f[0] * .75 - f[1] * z * (v + .35), zz = p[1] + f[1] * .75 + f[0] * z * (v + .35); return { z, v, x, zz, h: helling(x, zz, 1).s, d: Math.hypot(x - kx, zz - kz) }; }).filter(o => o.h < .55 && o.v < 6).sort((a, c) => a.d - c.d)[0]; if (!zij) continue;
    const z = zij.z, nx = -f[1] * z, nz = f[0] * z, a = Math.atan2(-nz, -nx), fx = p[0] + f[0] * .8, fz = p[1] + f[1] * .8, dr = Math.cos(a) * f[1] - Math.sin(a) * f[0]; uit.push({ x: p[0], z: p[1], f, bodem, wl, a, rechts: dr > 0, kant: { x: zij.x, z: zij.zz }, sta: [fx + nx * .5, fz + nz * .5], fuik: { o: [fx, Math.max(hoogte(fx, fz), bodem) + .2, fz], r: [-f[0], 0, -f[1]] } }); }
  damBewaard.set(s, uit); return uit; }
