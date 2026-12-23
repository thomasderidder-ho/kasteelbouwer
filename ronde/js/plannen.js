// Wat je kan plannen: vorm (uit een gebaar), regels voor de plek, en de losse delen in bouwvolgorde.
// Een deel = één blok dat één bewoner op zijn plaats zet.
import { hoogte, helling, inZee, inBeek, binnen, klem, toeval, DORP } from './land.js';

export const SOORTEN = {
  hut: { naam: 'Hut', uitleg: 'Hout en riet. Dak voor 4 mensen.', gebaar: 'gebouw', b: 4.4, l: [5.2, 5.2], mat: 'hout', bedden: 4 },
  huis: { naam: 'Stenen huis', uitleg: 'Sleep het langer voor meer kamers. 4 mensen per kamer.', gebaar: 'gebouw', b: 5, l: [5.2, 14.4], mat: 'steen', bedden: 4 },
  akker: { naam: 'Akker', uitleg: 'Sleep een vlak op zachte grond. Eerst groente, na de Zaaitijd graan.', gebaar: 'vlak', mat: null },
  pad: { naam: 'Pad', uitleg: 'Teken waar je wil. Op een pad gaat alles vlotter, zeker in de regen.', gebaar: 'lijn', mat: 'steen' },
  muur: { naam: 'Muurtje', uitleg: 'Teken een lijn. Het blijft open waar een pad kruist.', gebaar: 'lijn', mat: 'steen' },
  put: { naam: 'Waterput', uitleg: 'Water vlakbij: niemand hoeft nog naar de beek.', gebaar: 'punt', mat: 'steen' },
  boom: { naam: 'Boom', uitleg: 'Weinig werk. Groeit elk seizoen.', gebaar: 'punt', mat: null },
  bank: { naam: 'Bank', uitleg: 'Om te zitten kijken.', gebaar: 'punt', mat: 'hout', kent: 'zitplek' },
  olijf: { naam: 'Olijfgaard', uitleg: 'Geënt met takken van de wilde olijf. Draagt vanaf het tweede jaar.', gebaar: 'vlak', mat: null, kent: 'olijf' },
  bijen: { naam: 'Bijenkorven', uitleg: 'Een thuis voor de zwerm. Akkers in de buurt geven een kwart meer.', gebaar: 'punt', mat: 'hout', kent: 'zwerm' },
  regenbak: { naam: 'Regenbak', uitleg: 'Vangt het dakwater op. Zet hem naast een dak.', gebaar: 'punt', mat: 'steen', kent: 'dakwater' },
};
const wereld = (v, lx, lz) => { const c = Math.cos(v.hoek || 0), s = Math.sin(v.hoek || 0); return [v.x + lx * c + lz * s, v.z - lx * s + lz * c]; };
export const lokaal = (v, x, z) => { const c = Math.cos(v.hoek || 0), s = Math.sin(v.hoek || 0), dx = x - v.x, dz = z - v.z; return [dx * c - dz * s, dx * s + dz * c]; };

export function maat(p) { // rechthoek op de grond
  const v = p.vorm;
  if (p.soort === 'hut') return [5.2, 4.4]; if (p.soort === 'huis') return [v.l, 5];
  if (v.b) return [v.b, v.d]; return [1.6, 1.6];
}
function hoeken(p, extra = 0) { const [a, b] = maat(p); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => wereld(p.vorm, i * (a / 2 + extra), j * (b / 2 + extra))); }
export function overlap(p, q, speling = .5) { // twee gedraaide rechthoeken
  const A = hoeken(p, -speling / 2), B = hoeken(q, -speling / 2);
  for (const P of [A, B]) for (let i = 0; i < 2; i++) {
    const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0], a = A.map(k => k[0] * nx + k[1] * nz), b = B.map(k => k[0] * nx + k[1] * nz);
    if (Math.max(...a) <= Math.min(...b) || Math.max(...b) <= Math.min(...a)) return false;
  }
  return true;
}
export const erin = (p, x, z, m = 0) => { const [a, b] = maat(p), [lx, lz] = lokaal(p.vorm, x, z); return Math.abs(lx) < a / 2 + m && Math.abs(lz) < b / 2 + m; };
export const isLijn = p => !!p.vorm.punten;
export const midden = p => { if (!isLijn(p)) return [p.vorm.x, p.vorm.z]; const q = p.vorm.punten; return q[q.length >> 1]; };
export function langs(punten, stap) { // gelijke stappen langs een getekende lijn: [x, z, richting]
  const uit = []; let rest = 0;
  for (let i = 1; i < punten.length; i++) {
    const [ax, az] = punten[i - 1], [bx, bz] = punten[i], d = Math.hypot(bx - ax, bz - az); let t = rest;
    while (t < d) { uit.push([ax + (bx - ax) * t / d, az + (bz - az) * t / d, Math.atan2(-(bz - az), bx - ax)]); t += stap; }
    rest = t - d;
  }
  return uit;
}

// Geeft een korte reden terug als het niet kan, anders ''.
export function plekFout(soort, vorm, R) {
  const p = { soort, vorm }, S = SOORTEN[soort];
  if (isLijn(p)) {
    if (vorm.punten.length < 2 || langs(vorm.punten, 1.4).length < 3) return 'Teken een langere lijn.';
    if (langs(vorm.punten, 1.4).length > 70) return 'Dit is te lang voor één plan.';
    for (const [x, z] of langs(vorm.punten, 1.5)) {
      if (!binnen(x, z) || inZee(x, z)) return 'Hier is geen vaste grond.';
      if (inBeek(x, z) && soort === 'muur') return 'Niet door de beek.';
      if (helling(x, z).s > .85) return 'Te steil.';
      if (R.plannen.some(q => ['hut', 'huis'].includes(q.soort) && erin(q, x, z, soort === 'pad' ? -.3 : -.6))) return 'Daar staat een huis.';
    }
    return '';
  }
  const [a, b] = maat(p);
  if (S.gebaar === 'vlak' && (a < 4 || b < 4)) return 'Maak het vlak wat groter.';
  const h = [];
  for (const [x, z] of [...hoeken(p), [vorm.x, vorm.z]]) {
    if (!binnen(x, z) || inZee(x, z) || hoogte(x, z) < .6) return 'Te dicht bij de zee.';
    if (inBeek(x, z)) return 'Hier loopt de beek.';
    h.push(hoogte(x, z));
  }
  const val = Math.max(...h) - Math.min(...h);
  if (S.gebaar === 'gebouw' && val > 2.6) return 'Te steil om te bouwen.';
  if (S.gebaar === 'vlak' && val > Math.max(a, b) * .2) return 'Te steil voor een akker.';
  if (Math.hypot(vorm.x - DORP.x, vorm.z - DORP.z) < 5 + Math.min(a, b) / 2 && soort !== 'bank') return 'Hou de plek rond de dorpsboom vrij.';
  for (const q of R.plannen) {
    if (isLijn(q)) { if (soort !== 'boom' && langs(q.vorm.punten, 1).some(([x, z]) => erin(p, x, z, -.4))) return q.soort === 'pad' ? 'Hier loopt een pad.' : 'Hier staat een muurtje.'; continue; }
    if (overlap(p, q, ['hut', 'huis', 'regenbak'].includes(soort) && ['hut', 'huis'].includes(q.soort) ? .9 : 0)) return 'Hier staat al iets.';
  }
  if (soort === 'put' && !(hoogte(vorm.x, vorm.z) < 4.6 || R.bij('winterbron', vorm.x, vorm.z, 14))) return 'Te hoog: hier zit het water te diep.';
  if (soort === 'regenbak' && !R.plannen.some(q => ['hut', 'huis'].includes(q.soort) && q.klaar && erin(q, vorm.x, vorm.z, 2.4))) return 'Zet hem tegen een afgewerkt dak.';
  return '';
}

const deel = (x, y, z, ry, sx, sy, sz, t, o) => ({ x, y, z, ry, rx: 0, rz: 0, sx, sy, sz, t, ...o });

export function delenVan(p, R) {
  const v = p.vorm, r = toeval(p.id * 7919 + 13), D = [], wr = q => (r() - .5) * q;
  if (p.soort === 'pad') {
    for (const [x, z, a] of langs(v.punten, 1.35)) D.push(deel(x + wr(.3), hoogte(x, z) + .04, z + wr(.3), a + wr(.25), 1.2 + wr(.3), .16, 1.7 + wr(.5), .72 + wr(.1), { rz: Math.atan(helling(x, z).gx * Math.cos(a) - helling(x, z).gz * Math.sin(a)) }));
    return D;
  }
  if (p.soort === 'muur') {
    const paden = R.plannen.filter(q => q.soort === 'pad').flatMap(q => langs(q.vorm.punten, .8));
    const pl = langs(v.punten, 1.05).filter(([x, z]) => !paden.some(k => Math.hypot(k[0] - x, k[1] - z) < 1.3) && !R.plannen.some(q => ['hut', 'huis'].includes(q.soort) && erin(q, x, z, .1)));
    for (let i = 0; i < pl.length; i += 5) for (let l = 0; l < 3; l++) for (const [x, z, a] of pl.slice(i, i + 5)) D.push(deel(x + wr(.12), hoogte(x, z) + .17 + l * .34, z + wr(.12), a + wr(.14), 1.02 + wr(.24), .36, .62 - l * .08 + wr(.1), .62 + wr(.16)));
    return D;
  }
  if (p.soort === 'akker' || p.soort === 'olijf') {
    const rij = p.soort === 'akker' ? 1.5 : 4.2, n = Math.max(1, Math.floor(v.d / rij)), m = Math.max(1, Math.round(v.b / (p.soort === 'akker' ? 3 : 4.2)));
    for (let j = 0; j < n; j++) for (let k = 0; k < m; k++) {
      const i = j % 2 ? m - 1 - k : k, [x, z] = wereld(v, (i + .5) / m * v.b - v.b / 2, (j + .5) / n * v.d - v.d / 2), g = helling(x, z), c = Math.cos(v.hoek), s = Math.sin(v.hoek);
      if (p.soort === 'akker') D.push(deel(x, hoogte(x, z) + .05, z, v.hoek, v.b / m + .02, .26, rij * .74, .4 + wr(.06), { rz: Math.atan(g.gx * c - g.gz * s), rx: -Math.atan(g.gx * s + g.gz * c), gewas: 1 }));
      else D.push(deel(x + wr(.8), hoogte(x, z), z + wr(.8), r() * 6, 1, 1, 1, .45, { plant: .55 }));
    }
    return D;
  }
  if (p.soort === 'boom') { const h = hoogte(v.x, v.z); for (let i = 0; i < 3; i++) D.push(deel(v.x + Math.cos(i * 2.1) * .5, h + .05, v.z + Math.sin(i * 2.1) * .5, i, .7, .2, .5, .4)); D.push(deel(v.x, h, v.z, r() * 6, 1, 1, 1, .4, { plant: .7 })); return D; }
  if (p.soort === 'put') {
    const h = hoogte(v.x, v.z), n = R.bij('winterbron', v.x, v.z, 14) ? 5 : 14;
    for (let i = 0; i < n; i++) { const a = i * 2.4; D.push(deel(v.x + Math.cos(a) * 1.9, h + .1, v.z + Math.sin(a) * 1.9, a, .6, .3, .5, .42, { graaf: 1 })); }
    for (let l = 0; l < 2; l++) for (let i = 0; i < 8; i++) { const a = (i + l * .5) * Math.PI / 4; D.push(deel(v.x + Math.cos(a) * .85, h + .2 + l * .4, v.z + Math.sin(a) * .85, -a, .36, .4, .68, .68 + wr(.1))); }
    for (const k of [-1, 1]) D.push(deel(v.x + k * .95, h + 1.2, v.z, 0, .16, 2.4, .16, .45)); D.push(deel(v.x, h + 2.4, v.z, 0, 2.3, .16, .16, .45)); return D;
  }
  if (p.soort === 'bank') { const h = hoogte(v.x, v.z); for (const k of [-.7, .7]) { const [x, z] = wereld(v, k, 0); D.push(deel(x, h + .2, z, v.hoek || 0, .3, .5, .45, .6)); } D.push(deel(v.x, h + .5, v.z, v.hoek || 0, 2, .14, .55, .5)); return D; }
  if (p.soort === 'bijen') { for (let i = 0; i < 4; i++) { const [x, z] = wereld(v, (i % 2) * 1.2 - .6, (i >> 1) * 1.1 - .5), h = hoogte(x, z); D.push(deel(x, h + .2, z, wr(.3), .8, .4, .7, .5), deel(x, h + .75, z, wr(.3), .6, .7, .6, .75)); } return D; }
  if (p.soort === 'regenbak') { const h = hoogte(v.x, v.z); for (let l = 0; l < 3; l++) for (const [a, b, sx, sz] of [[0, .75, 1.7, .25], [0, -.75, 1.7, .25], [.75, 0, .25, 1.3], [-.75, 0, .25, 1.3]]) { const [x, z] = wereld(v, a, b); D.push(deel(x, h + .2 + l * .4, z, v.hoek || 0, sx, .4, sz, .7 + wr(.1))); } return D; }

  // hut en huis
  const [L, B] = maat(p), huis = p.soort === 'huis', Hs = hoeken(p).map(q => hoogte(...q)), vloer = Math.max(...Hs, hoogte(v.x, v.z)) + .12, wand = huis ? 2.75 : 2.1, a = v.hoek;
  const buren = R.plannen.filter(q => q.id !== p.id && ['hut', 'huis'].includes(q.soort) && q.id < p.id);
  const zet = (lx, y, lz, dr, sx, sy, sz, t, o) => { const [x, z] = wereld(v, lx, lz); if (!o?.dak && huis && buren.some(q => erin(q, x, z, .15))) return; D.push(deel(x, y, z, a + dr, sx, sy, sz, t, o)); };
  // sokkel: vult het hoogteverschil met de helling
  const rand = []; { const st = huis ? 1.3 : 1.75, nl = Math.round(L / st), nb = Math.round((B - .5) / st); for (let i = 0; i < nl; i++) rand.push([(i + .5) / nl * L - L / 2, B / 2 - .25, 0, L / nl]); for (let i = 0; i < nb; i++) rand.push([L / 2 - .25, B / 2 - .5 - (i + .5) / nb * (B - 1), 1.5708, (B - 1) / nb]); for (let i = nl - 1; i >= 0; i--) rand.push([(i + .5) / nl * L - L / 2, -B / 2 + .25, 0, L / nl]); for (let i = nb - 1; i >= 0; i--) rand.push([-L / 2 + .25, B / 2 - .5 - (i + .5) / nb * (B - 1), 1.5708, (B - 1) / nb]); }
  const dikte = huis ? .5 : .2, kamers = huis ? Math.max(1, Math.round((L - .6) / 4.6)) : 1;
  const deur = i => { const e = rand[i]; if (e[2] || e[1] < 0) return false; const kb = L / kamers, k = Math.floor((e[0] + L / 2) / kb), m = (k + .5) * kb - L / 2 + (huis ? .6 : 0); return Math.abs(e[0] - m) < e[3] * .499; };
  const raam = i => { const e = rand[i]; return e[1] < 0 && !e[2] && i % 3 === 1; };
  rand.forEach(([lx, lz, dr, sl]) => { const [x, z] = wereld(v, lx, lz), g = Math.min(hoogte(x, z), vloer - .1), hh = vloer - g + .35; zet(lx, vloer - hh / 2, lz, dr, sl * .99, hh, dikte + .12, .52 + wr(.08), { laag: 0 }); });
  if (huis) {
    const lagen = 5, lh = wand / lagen;
    for (let l = 0; l < lagen; l++) {
      rand.forEach(([lx, lz, dr, sl], i) => { if ((deur(i) && l < 4) || (raam(i) && l > 1 && l < 4)) return; zet(lx, vloer + lh * (l + .5), lz, dr, sl * (.97 + wr(.05)), lh * .98, dikte + wr(.06), .7 + wr(.13), { laag: 1 + l }); });
      for (let k = 1; k < kamers; k++) for (const lz of [-B / 4 - .1, B / 4 - .5]) if (l < 4) zet(k * L / kamers - L / 2, vloer + lh * (l + .5), lz, 1.5708, 1.3, lh * .98, .3, .7 + wr(.1), { laag: 1 + l });
    }
  } else {
    for (const lx of [-L / 2 + .15, 0, L / 2 - .15]) for (const lz of [-B / 2 + .15, B / 2 - .15]) if (lx || lz < 0) zet(lx, vloer + wand / 2, lz, 0, .22, wand, .22, .42);
    for (const lz of [-B / 2 + .15, B / 2 - .15]) zet(0, vloer + wand, lz, 0, L, .2, .22, .42);
    rand.forEach(([lx, lz, dr, sl], i) => { if (!deur(i)) zet(lx, vloer + wand / 2 - .05, lz, dr, sl * .96, wand - .2, .16, .78 + wr(.08)); });
  }
  const top = vloer + wand, st = huis ? 1.05 : 1.55, hk = Math.atan(st / (B / 2 + .3)), sch = (B / 2 + .45) / Math.cos(hk), nd = Math.round(L / 1.1);
  for (const lx of huis ? Array.from({ length: kamers + 1 }, (_, k) => k * (L - .5) / kamers - (L - .5) / 2) : [-L / 2 + .1, L / 2 - .1]) for (const k of [-1, 1]) zet(lx, top + st / 2 - .12, k * B / 4, 0, .2, .18, sch * .96, .42, { rx: k * hk, dak: 1 });
  if (huis) for (const k of [-1, 1]) for (let l = 0; l < 2; l++) { const br = B * (.72 - l * .4); zet(k * (L / 2 - .25), top + .25 + l * .42, 0, 1.5708, br, .44, .42, .7 + wr(.1)); }
  zet(0, top + st - .1, 0, 0, L + .3, .2, .2, .42, { dak: 1 });
  for (let i = 0; i < nd; i++) for (const k of [-1, 1]) zet((i + .5) / nd * (L + .5) - L / 2 - .25, top + st / 2 + .08, k * (B / 4 + .1), 0, (L + .5) / nd * .97, huis ? .14 : .24, sch, (huis ? .5 : .6) + wr(.1), { rx: k * hk, dak: 1 });
  return D;
}

export const LADING = { steen: 6, hout: 6 };
export const ZETTIJD = p => p.soort === 'akker' ? 5.2 : p.soort === 'olijf' ? 8 : p.soort === 'boom' ? 3 : 1.5;
export function bedden(p) { return p.soort === 'hut' ? 4 : p.soort === 'huis' ? 4 * Math.max(1, Math.round((p.vorm.l - .6) / 4.6)) : 0; }
export function werfpunt(p) { // waar het materiaal komt te liggen: aan de kant van de dorpsboom
  const [x, z] = midden(p); if (isLijn(p)) return p.vorm.punten[0].slice();
  const [a, b] = maat(p); let best = null;
  for (const [lx, lz] of [[0, b / 2 + 1.7], [0, -b / 2 - 1.7], [a / 2 + 1.7, 0], [-a / 2 - 1.7, 0]]) { const [wx, wz] = wereld(p.vorm, lx, lz), d = Math.hypot(wx - DORP.x, wz - DORP.z) + (hoogte(wx, wz) < .5 ? 99 : 0) + Math.abs(hoogte(wx, wz) - hoogte(x, z)) * 2; if (!best || d < best[0]) best = [d, wx, wz]; }
  return [best[1], best[2]];
}
export { wereld };
