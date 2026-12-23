// Het land van de proef: hoogte, water, bronnen, planten. Pure data, zonder beeld.
// Later te vervangen door het echte eiland: het spel gebruikt enkel wat hier geëxporteerd wordt.
// x = oost, z = zuid (zee aan de zuidkant), maten in meter.

export const STAP = 2, X0 = -130, Z0 = -112, NX = 131, NZ = 108; // rasterpunten om de 2 m
export const DORP = { x: -8, z: 20 };
// Drie vooraf vastgelegde plekken voor het kamp, elk rond een oude boom die blijft staan. buren = de lagere bomen ernaast [dx, dz]: langs één ervan loopt de omheining, en die valt in de storm.
export const DAGMARS = 74; // zo ver gaan de eerste verkenners, gerekend vanaf de landingsplaats
export const BOMEN = [
  { id: 'eik', naam: 'De oude eik', x: -6, z: -4, m: 1.1, buren: [[10, 5], [-10, 5], [-5, -11]] },
  { id: 'den', naam: 'De oude den', x: 36, z: 40, m: 1, buren: [[3, -12], [-10, -7], [-11, 5]] },
  { id: 'kurk', naam: 'De oude kurkeik', x: -36, z: 24, m: 1.05, buren: [[10, -5], [3, 11], [2, -12]] },
];
export const BUREN = BOMEN.flatMap(b => b.buren.map(([x, z], i) => ({ id: b.id + i, bij: b.id, soort: b.id, x: b.x + x, z: b.z + z, m: .7 + i * .02 })));

export function toeval(zaad) { // zelfde zaad geeft telkens dezelfde reeks
  let a = zaad >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const klem = (v, a, b) => v < a ? a : v > b ? b : v;
export const zacht = (a, b, v) => { const t = klem((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function ruis(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = zacht(0, 1, x - i), v = zacht(0, 1, z - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const fbm = (x, z) => ruis(x, z) * .55 + ruis(x * 2.1 + 7, z * 2.1) * .3 + ruis(x * 4.3, z * 4.3 + 3) * .15;

export const kust = x => 70 + 5 * Math.sin(x / 23) + 3 * Math.sin(x / 9 + 1);
export const beekX = z => 50 + 9 * Math.sin(z / 28);

function vorm(x, z) {
  const u = kust(x) - z, west = zacht(-42, -64, x);
  let h = u < 0 ? u * .13 : u * .068;
  h += west * 12 * zacht(-1, 9, u);
  const berg = Math.pow(zacht(78, 186, u + 9 * Math.sin(x / 31)), 1.15) * (58 - 20 * zacht(40, 120, x));
  h += berg;
  h += 9 * Math.exp(-(((x + 88) / 26) ** 2 + ((z + 18) / 26) ** 2));
  h += (fbm(x / 17, z / 17) - .5) * (.9 + berg * .32) * zacht(-4, 8, u);
  // dorpsplek: vlakker
  const d = Math.hypot(x - DORP.x, (z - DORP.z) * 1.15), vl = 1 - zacht(18, 44, d);
  h += (4.1 + .05 * (DORP.z - z) - h) * vl * .8;
  // kloof met beek; ter hoogte van de doorwaadbare plek (z = 34) ondiep
  const bed = z > 20 ? .9 - (z - 20) * .018 : .9 + (20 - z) * .035 + Math.max(0, -32 - z) * .42, br = 5 + 2.5 * zacht(5, 40, z);
  const kl = Math.exp(-(Math.abs((x - beekX(z)) / br) ** 2.6));
  if (u > -8) h += (Math.min(bed, h) - h) * kl;
  return h;
}

const H = new Float32Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = vorm(X0 + i * STAP, Z0 + j * STAP);

export const rasterHoogte = H;
export function hoogte(x, z) { // vlak tussen de rasterpunten, gelijk aan de getekende driehoeken
  const fx = klem((x - X0) / STAP, 0, NX - 1.001), fz = klem((z - Z0) / STAP, 0, NZ - 1.001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NX + i;
  const a = H[k], b = H[k + 1], c = H[k + NX], d = H[k + NX + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export function helling(x, z, r = 2) {
  const gx = (hoogte(x + r, z) - hoogte(x - r, z)) / (2 * r), gz = (hoogte(x, z + r) - hoogte(x, z - r)) / (2 * r);
  return { gx, gz, s: Math.hypot(gx, gz) };
}
export const inZee = (x, z) => hoogte(x, z) < .25 && z > 40;
export const inBeek = (x, z) => z < kust(x) - 1 && Math.abs(x - beekX(z)) < 1.6;
export const binnen = (x, z) => x > X0 + 8 && x < X0 + (NX - 5) * STAP && z > Z0 + 14 && z < Z0 + (NZ - 5) * STAP;

export const BRONNEN = [
  { id: 'steen', mat: 'steen', x: 16, z: -34, naam: 'de rotsen' },
  { id: 'hout', mat: 'hout', x: -38, z: -14, naam: 'het bos' },
  { id: 'beek', mat: 'water', x: beekX(33) - 3, z: 33, naam: 'de beek' },
  { id: 'riet', mat: 'riet', x: 43, z: 57, naam: 'het riet aan de beek' },
  { id: 'leem', mat: 'leem', x: beekX(6) - 5.5, z: 6, naam: 'de leem aan de beek' },
];
export const KASTANJES = { x: 80, z: -36 };
export const STRAND = { x: 6, z: 62 };
export const WEIDE = { x: 88, z: 26 };
export const RUINE = { x: -92, z: -16 };
// Alles wat het spel van de kust, de beek en vaste punten wil weten, loopt hierlangs. Zo kan een ander eiland dit bestand vervangen zonder dat de regels wijzigen.
export const zeeCel = k => H[k] < .15 && Z0 + ((k / NX) | 0) * STAP > 40; // cel van het raster waar niemand kan lopen
export const beekCel = k => { const x = X0 + (k % NX) * STAP, z = Z0 + ((k / NX) | 0) * STAP; return Math.abs(x - beekX(z)) < 1.4 && z < kust(x) ? 5 : 0; }; // extra moeite om door de beek te stappen
export const totBeek = (x, z) => Math.abs(x - beekX(z));
export const bovenWater = (x, z) => hoogte(x, z); // meter boven het water in de grond
export const landing = (langs, op) => ({ x: STRAND.x + langs, z: STRAND.z - op }); // vanaf het verzamelpunt op het strand: langs het water, en landinwaarts
export const strandpunt = (langs, op) => { const x = STRAND.x + langs; return { x, z: kust(x) - op }; }; // vanaf de waterlijn
export const afstandZee = (x, z) => Math.abs(kust(x) - z);
export const langsKust = (x, z) => x - STRAND.x;
export const OEVER = []; for (let z = -20; z < 46; z += 4) OEVER.push({ x: beekX(z) - 3.4, z }); // waar wilgen staan
export const DIEP = { x: -37, z: -34 }; // de zware bomen
export const PUNT = {
  inham: [-43, 60], visser: [-44, 61], dal: [82, 6], rug: [-84, 14], grot: [-14, -44], verder: [20, -20], schelp: [[27, -31], [4, -36]], wilgeit: [[-66, 8], [-70, -4]], raapsteen: [[-20, 34], [24, 14]], molensteen: [beekX(-6), -6],
  kraanvogels: [[76, 44], [96, 12]], bron: [[9, -4], [-24, 1]], sporen: [[38, -16], [-44, -6]], olijf: [[68, 8], [-18, 48]], dolfijn: [-14, 90], uitzicht: [-18, 57, 2.7], schildpad: [[4, 50], [-22, 46]], vuurvlieg: [[38, 26], [34, 44]],
};
export const KIJK = { keuze: [-2, 24, 150, 104, .1], kaart: [4, -8, 168, 0], aankomst: [7, 11, 74, .1], begin: [12, 14, 80] }; // standpunten van de camera
export const TEKST = {}; // andere woorden voor vindplaatsen, als het land anders ligt
export const vanKamp = () => 0; // waar aan de kust de vissers van dit kamp staan, gerekend vanaf het strand
export const zetPlek = () => false; // op een groter eiland heeft elke kampplek haar eigen bronnen in de buurt; hier gelden ze voor de drie plekken

// planten: soort 0 = boom, 1 = struik
export const PLANTEN = [];
{
  const r = toeval(77);
  const vrij = (x, z, m) => binnen(x, z) && hoogte(x, z) > 1.2 && !inBeek(x, z) && BOMEN.every(b => Math.hypot(x - b.x, z - b.z) > m) && BUREN.every(b => Math.hypot(x - b.x, z - b.z) > 7) && Math.hypot(x - KASTANJES.x, z - KASTANJES.z) > 11 && Math.hypot(x - RUINE.x, z - RUINE.z) > 9
    && BRONNEN.every(b => Math.hypot(x - b.x, z - b.z) > 5);
  for (let n = 0; n < 5200 && PLANTEN.length < 1500; n++) {
    const x = X0 + r() * NX * STAP, z = Z0 + r() * NZ * STAP, s = helling(x, z).s;
    const bos = Math.exp(-(((x + 48) / 26) ** 2 + ((z + 36) / 24) ** 2)) + .5 * Math.exp(-(((x - 84) / 22) ** 2 + ((z + 34) / 18) ** 2));
    const k = r();
    if (k < bos * .9 && s < .75 && vrij(x, z, 15)) PLANTEN.push({ x, z, soort: 0, m: .75 + r() * .6, hoek: r() * 6.28 });
    else if (k < .3 && s < .95 && vrij(x, z, 13)) { const g = fbm(x / 11 + 40, z / 11); if (g > .5) PLANTEN.push({ x, z, soort: r() < .13 ? 0 : 1, m: .6 + r() * .8, hoek: r() * 6.28 }); }
  }
}
