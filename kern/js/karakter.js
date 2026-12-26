/* Geen twee planten gelijk: elke plant krijgt een leeftijd, een eigen verhouding tussen hoogte en breedte en een eigen helling; de shader rekt de vorm daarbovenop in ongelijke lobben en laat hier en daar een gat (GRILLIG).
   De vooraf berekende plantenlijst blijft gelijk: plaats en soort veranderen niet, enkel het uitzicht, en dat volgt uit het nummer van de plant.
   Zeewind: hoe opener een plek naar de zee ligt, hoe lager een plant blijft en hoe meer ze van de wind weg leunt. Alle maten zijn schattingen op het oog.
   Uitzetten om te vergelijken: globalThis.__karakter = false. */
import { h2, klem, glad } from './land.js';
import { HOOFDWIND, openop } from './wind.js';
import { EILAND } from './eilanden/nu.js';
export const KARAKTER = !!(globalThis.__kruid && globalThis.__jaar1 && globalThis.__karakter !== false && !(typeof location === 'object' && new URLSearchParams(location.search).has('bak') /* plantenlijsten bakken: maten zonder karakter bewaren */));
/* waar de wind vandaan komt; eilanden zonder eigen hoofdwind houden de richting waarin het gras al waait */
const WIND = HOOFDWIND[EILAND?.steen] ?? [.83, -.56], WL = Math.hypot(...WIND), U = WIND[0] / WL, V = WIND[1] / WL;
export const WINDKANT = [U, V];

/* zeewind op een raster van 12 meter, pas berekend waar er planten staan: 0 = luwte of ver van zee, 1 = open rug aan de kust */
export function zeewind(hoogte) { const vak = new Map(), M = 12, punt = (i, j) => { const k = i * 4096 + j; let w = vak.get(k); if (w === undefined) { const x = i * M, z = j * M; let zee = 400; for (let s = 8; s < 400; s *= 1.25) if (hoogte(x + U * s, z + V * s) <= 0) { zee = s; break; } w = zee > 330 ? 0 : glad(330, 30, zee) * glad(.3, .95, openop(hoogte, x, z, WIND)); vak.set(k, w); } return w; };
  return (x, z) => { const u = x / M, v = z / M, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (punt(i, j) * (1 - a) + punt(i + 1, j) * a) * (1 - b) + (punt(i, j + 1) * (1 - a) + punt(i + 1, j + 1) * a) * b; }; }

/* hoe ver de vorm van een soort uiteenloopt: [kans op een laag, breed kussen, hoe smal en rechtop de andere worden]. Gezien op de reeksen van Maxtree (6 tot 9 modellen per soort): kermeseik is nu eens een kussen, dan weer een boompje; boomwolfsmelk een parasol */
const SPREIDING = { kermeseik: [.45, 1.22], filaria: [.15, 1.15], sneeuwbal: [.3, 1.16], wolfsmelk: [.6, 1], mastiek: [.4, 1.08], cistus: [.35, 1.05], tamarisk: [.25, 1.1], boomheide: [.1, 1.2], mirte: [.25, 1.12], rozemarijn: [.3, 1.1], jeneverbes: [.35, 1.2], arbousier: [.15, 1.12] };
/* n = vast getal per plant; jong = 0 tot 1 als de leeftijd al vastligt (groepjes in eetplek.js), anders loot de plant ze zelf */
export function karakter(p, s, n, wind, jong) { const r = k => h2(n, 400 + k), boom = p.g === 0, w = wind(p.x, p.z), v0 = Math.max(.62 * p.sy / p.sx, Math.min(p.sy / p.sx, .66)), hoog = s.h * p.sy > .25;
  if (!boom) { const a = jong ?? r(1); p.oud = !jong && /^(esparto|zeegroen|hangzegge|polgras)/.test(s.naam) && r(8) < .42 || jong !== undefined && /^(esparto|zeegroen)/.test(s.naam) && r(8) < .42 ? JONG : leeftijd(a); /* een deel van de graspollen staat zonder bloei */ const f = a < .24 ? .46 + 1.2 * a : a > .84 ? 1.2 + 1.4 * (a - .84) : .82 + .62 * (a - .24), smal = 1 + .34 * (r(2) - .5); p.sx *= f * smal * (a < .24 ? .9 : 1); p.sy *= f / Math.sqrt(smal) * (a < .24 ? 1.12 : 1) * (.9 + .2 * r(3)); }
  if (!boom && s.naam && !p.vast /* plantenviewer: enkel het verschil in leeftijd */) { const q = SPREIDING[s.naam.replace(/\d+k?$/, '')]; if (q) { const laag = r(7) < q[0]; p.sx *= laag ? 1.14 : 1 / Math.sqrt(q[1]); p.sy *= laag ? .72 : q[1]; } }
  /* op een goede plek staat kardoen als een groepje reuzen */ if (s.naam === 'kardoen1' && p.id === undefined && !p.vast && h2(Math.floor(p.x / 9), Math.floor(p.z / 9) + 7) < .3) { p.sy *= 1.9; p.sx *= 1.4; }
  /* kuiflavendel wordt hoogstens ongeveer 85 cm hoog */ if (s.naam === 'lavendel1' && s.h * p.sy > .72) { const f = (.72 + .13 * r(8)) / (s.h * p.sy); p.sy *= f; p.sx *= Math.sqrt(f); }
  /* de kampbomen en hun buren, vooraan in de lijst, houden hun maat: het spel rekent ermee */ if (boom && n < 12) return;
  p.sy *= 1 - (boom ? .28 : .46) * w; if (!boom) p.sx *= 1 + .1 * w; /* een struik mag een kussen worden, geen schijf */ if (!boom && p.sy < v0 * p.sx) { const g = Math.sqrt(p.sy * p.sx); p.sy = g * Math.sqrt(v0); p.sx = g / Math.sqrt(v0); }
  if (!hoog || p.hel) return; const h = (boom ? .05 : .16) * r(4), a = r(5) * 6.283, k = w * (boom ? .2 : .34) * (.6 + .8 * r(6)); p.hel = [Math.cos(a) * h - U * k, Math.sin(a) * h - V * k]; }

/* Een bloemstengel groeit van onder naar boven, terwijl het seizoen vordert; bij het verdorren valt eerst de top weg. y = hoogte in de plant, g = hoe ver deze plant in de overgang zit */
export const OPGROEI = KARAKTER ? `float opgroei(float y, float a, float b, float g) { float h = clamp(y / 1.1, 0., 1.); if (b < a) h = 1. - h; return smoothstep(.04 + .38 * h, .55 + .42 * h, g); }` : '';
/* in de shader, op het punt zelf bij hout en op het aanhechtingspunt bij blad, zodat twijg en blad samen blijven. o = plaats van de plant, R = haar straal */
export const GRILLIG = KARAKTER ? `vec3 grillig(vec3 p, vec3 o, float R) { float s = fract(sin(dot(floor(o.xz * 16.), vec2(12.9898, 78.233))) * 43758.5453) * 6.283, a = atan(p.z, p.x), l = length(p.xz), kr = R > 2.4 ? .6 : 1., w = smoothstep(.06, .5, l) * kr, hv = R > 1.4 ? min(p.y, l) * smoothstep(.1, R * .6, l) * kr : p.y * w;   /* een boom: dicht bij de stam niet op en neer schuiven, anders knikken de gesteltakken */
  return vec3(p.xz * (1. + w * (.2 * sin(a + s) + .17 * sin(a * 2. + s * 2.7 + p.y) + .12 * sin(a * 3. + s * 4.1 - p.y * 1.6))), p.y + hv * (.17 * sin(a + s * 3.3) + .15 * sin(a * 3. + s * 1.7) + .1 * sin(a * 5. + s * 5.3))).xzy; }
/* oude struiken en bomen verliezen het blad onderaan: dan zie je de stammen en is het geen bol tot op de grond. R = straal in de eigen maat van de vorm */
bool kaleVoet_(vec3 p, vec3 o, float R) { float u = fract(sin(dot(floor(o.xz * 16.), vec2(71.13, 23.77))) * 43758.5453), a = atan(p.z, p.x); return p.y < R * smoothstep(.6, 1.2, R) * (u * u * .85 + .16 * sin(a * 2. + u * 40.) - .1); }
bool gat_(vec3 p, vec3 o, float hl, float R) { float s = fract(sin(dot(floor(o.xz * 16.), vec2(39.346, 11.135))) * 43758.5453) * 6.283, a = atan(p.z, p.x); return kaleVoet_(p, o, R) || hl < .05 + .4 * smoothstep(.35, 1., sin(a * 2. + s + p.y * 1.3) * .6 + sin(a * 3. - s * 2. - p.y * 2.1) * .5); }` : '';

/* Versies van een kruid: een jonge plant heeft minder stengels en blad en nog geen bloemstengel; bij een oudere plant ontbreekt hier en daar een stengel, bij elke plant een andere.
   Zo zijn er veel vormen uit één model, zonder extra tekenopdracht. n = nummer van de stengel (kruidkaart.js, nr); a = leeftijd van 1 tot 8 (p.oud), 0 = niet gekend en dus volgroeid; tot en met JONG bloeit de plant nog niet */
export const JONG = 2, leeftijd = a => 1 + Math.min(7, Math.floor(klem(a, 0, 1) * 8)), VERSIE = KARAKTER ? `bool weg_(float n, vec3 o, float a) { if (n < .5 || a < .5) return false; if (n > 11.5 && a < ${JONG}.5) return true; float k = mod(n, 12.); if (k < 1.5) return false; float s = fract(sin(dot(floor(o.xz * 16.), vec2(52.71, 17.93))) * 43758.5453); return fract(sin(k * 17.31 + s * 91.7) * 4375.85) > (a < ${JONG}.5 ? .3 + .15 * a : .52 + .09 * a - .2 * s); }` : '';
