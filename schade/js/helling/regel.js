/* Wanneer schuift een helling, en hoe? Zuiver rekenwerk: geen beeld, geen toeval, dus op elk toestel dezelfde uitkomst.
   De som is die van de "oneindige helling" uit de grondmechanica: veiligheid = wat de grond tegenhoudt / wat hem naar beneden trekt. Onder 1 schuift hij.
   Tegenhouden: wrijving (hoek), kleefkracht en wortels. Trekken: het gewicht, meer naarmate het steiler is. Water in de grond draagt een deel van het gewicht en neemt zo wrijving weg.
   gemeten = in een bron gelezen; geschat = keuze van de maker, na te kijken door wie het beter weet. */
const RAD = Math.PI / 180, klem = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, zacht = (a, b, v) => { const u = klem((v - a) / (b - a)); return u * u * (3 - 2 * u); }, meng = (a, b, u) => a + (b - a) * u;
/* wrijf: wrijvingshoek (graden), kleef: kPa, gewicht: nat, kN/m3, dik: losse laag op vlak land (m), drinkt: hoe snel een week regen de laag vult, vorm: hoe de grond beweegt,
   breed: breedte / lengte, loop: helling (graden) waarop de massa stilvalt, ver: hoogste uitloop / lengte, duur: seconden in het spel, steen: aandeel stenen, plat: hoe plat die zijn */
export const ONDERGROND = {
  graniet:    { wrijf: 35, kleef: .8, gewicht: 19.5, dik: 1.05, drinkt: 1,    vorm: 'plaat',  breed: .86, loop: 19, ver: .87, duur: 6.4,  steen: .07, plat: .8,  aarde: [1, 1, 1],         rots: [.2, .18, .145], naam: 'graniet met grof zand' },
  leisteen:   { wrijf: 30, kleef: 1.5, gewicht: 20,  dik: .8,  drinkt: .95,  vorm: 'plaat',  breed: .8,  loop: 20, ver: .8,  duur: 5.6,  steen: .3,  plat: .22, aarde: [.72, .8, .95],     rots: [.105, .11, .12], naam: 'leisteen' },
  kalksteen:  { wrijf: 38, kleef: 2,  gewicht: 19,   dik: .5,  drinkt: .5,   vorm: 'plaat',  breed: .8,  loop: 24, ver: .6,  duur: 4.6,  steen: .34, plat: .7,  aarde: [1.12, .82, .66],   rots: [.42, .4, .35], naam: 'kalksteen met dunne aarde' },
  klei:       { wrijf: 16, kleef: 2.5, gewicht: 20,  dik: 1.55, drinkt: .8,   vorm: 'kom',    breed: 1.12, loop: 7, ver: .4,  duur: 13,   steen: .05, plat: .7,  aarde: [.88, .98, 1.1],   rots: [.42, .4, .35], naam: 'klei onder kalksteen' },
  vulkaan:    { wrijf: 37, kleef: 0,  gewicht: 15.5, dik: .85, drinkt: 1.1,  vorm: 'stroom', breed: .6,  loop: 12, ver: 1.5, duur: 4.2,  steen: .16, plat: .85, aarde: [.62, .56, .54],   rots: [.075, .07, .07], naam: 'vulkanische as en gruis' } };
/* wat de wortels vasthouden (kPa). Gras hoogstens 2,4 en struikgewas 3 (Terwilliger en Waldron 1991), aangeplant bos 6,8 tot 23,2 en de eerste 7 jaar na kap onder 3 (Schmidt e.a. 2001) */
export const WORTEL = { kaal: 0, gras: 1.2, struik: 3, bos: 12 };
export const jongeAanplant = jaar => 1.2 + 1.6 * zacht(0, 7, jaar) + 9 * zacht(6, 18, jaar);
/* wortels zitten vooral in de bovenste halve meter: hoe dieper het glijvlak, hoe minder ze vastpakken */
const greep = diep => klem(1.25 - .55 * diep, .08, 1);
/* q = { helling (graden), grond (naam), nat (0 droog, 1 na weken regen), kom (-1 rug, 1 holte waar water samenloopt), wortel (kPa), last (kPa van een huis bovenaan), snede (m weggegraven aan de voet), drain (0 of 1: greppel of bron afgeleid) } */
export function veiligheid({ helling, grond, nat = 0, kom = 0, wortel = WORTEL.gras, last = 0, snede = 0, drain = 0 }) {
  const G = ONDERGROND[grond], b = helling * RAD, s = Math.sin(b), c = Math.cos(b), dik = G.dik * (1 - .55 * zacht(24, 48, helling)) * (1 + .25 * kom), vol = klem(nat * G.drinkt * (1 + .3 * kom) * (1 - .55 * drain));
  const druk = G.gewicht * dik * c * c - 9.81 * vol * dik * c * c, houdt = G.kleef + wortel * greep(dik) + druk * Math.tan(G.wrijf * RAD), trekt = (G.gewicht * dik + last) * s * c;
  return { fs: trekt > 1e-4 ? houdt * (1 - klem(.16 * snede, 0, .4)) / trekt : 99, dik, vol }; }
/* hoe ver boven of onder de grens: rustig, kruipt (scheuren, scheve bomen: het voorteken), schuift */
export const staat = fs => fs >= 1.15 ? 'rustig' : fs >= 1 ? 'kruipt' : 'schuift';
/* lees het land rond een punt: welke kant is naar beneden, hoe steil, hoe lang is het steile stuk, ligt het in een holte? h(x, z) = hoogte in meter */
export function lees(h, x, z, r = 3) {
  let gx = 0, gz = 0; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, y = h(x + r * Math.sin(a), z + r * Math.cos(a)); gx += y * Math.sin(a); gz += y * Math.cos(a); } gx /= 6 * r; gz /= 6 * r;
  const g = Math.hypot(gx, gz), dx = g > 1e-6 ? -gx / g : 0, dz = g > 1e-6 ? -gz / g : 1, y0 = h(x, z), lijn = s => h(x + dx * s, z + dz * s), hoekOp = s => Math.atan((lijn(s - 1) - lijn(s + 1)) / 2) / RAD, kom = klem(((h(x - dz * 5, z + dx * 5) + h(x + dz * 5, z - dx * 5)) / 2 - y0) / 1.2, -1, 1);
  return { x, z, hoek: Math.atan2(dx, dz), helling: Math.atan(g) / RAD, kom, hoekOp, lijn }; }
/* het hele oordeel voor een plek. Schuift ze, dan ook de vorm: waar de scheur komt, hoe lang, breed en diep, hoe ver ze uitloopt en hoe mensen ze herstellen */
export function beoordeel(h, x, z, om) {
  const L = lees(h, x, z), v = veiligheid({ ...om, helling: L.helling, kom: L.kom }), G = ONDERGROND[om.grond], rots = veiligheid({ ...om, nat: .1, last: 0, snede: 0, helling: L.helling, kom: L.kom }).fs < .8, uit = { ...L, ...v, grond: om.grond, staat: rots ? 'rots' : staat(v.fs), vorm: G.vorm }; if (rots || v.fs >= 1) return uit;   /* zo steil dat deze grond er zelfs droog niet blijft liggen: daar ligt geen losse laag, daar is rots */
  const los = s => veiligheid({ ...om, last: 0, helling: Math.max(.5, L.hoekOp(s)), kom: L.kom }).fs < 1.12; let op = 0, neer = 0; while (op < 7 && los(-op - 1)) op++; while (neer < 7 && los(neer + 1)) neer++;
  const groot = klem(Math.min(op + neer, (G.vorm === 'kom' ? 4.3 : 8.6) * v.dik * (1 + .5 * (1 - v.fs))), 5.5, 9.6), lang = groot, midden = (neer - op) / 2; let ver = 0; const kan = G.ver * lang; while (ver < kan && L.hoekOp(midden + lang / 2 + ver) > G.loop - 6 * ver / kan) ver += .25; ver = klem(ver, .28 * lang, kan);
  /* ligt er een klif in de weg, dan valt de grond eraf in plaats van te schuiven: dat is een andere gebeurtenis (steenval), die hier niet gebeurt */
  const hd = L.helling, sx = Math.sin(L.hoek), cx = Math.cos(L.hoek); for (let s = -lang * .8 - 2; s <= lang * .5 + ver + 2.5; s += 1) for (const q of [-.5, 0, .5]) { const e = q * G.breed * lang, X = x + sx * s + cx * e, Z = z + cx * s - sx * e; if (Math.hypot(h(X + 1, Z) - h(X - 1, Z), h(X, Z + 1) - h(X, Z - 1)) / 2 > Math.tan(Math.min(58, hd + 20) * RAD)) return Object.assign(uit, { staat: 'klif' }); }
  return Object.assign(uit, { lang, breed: G.breed * lang, diep: Math.min(v.dik, .26 * lang), ver, midden, duur: G.duur, herstel: G.vorm === 'kom' ? 'greppel' : 'staken' }); }
