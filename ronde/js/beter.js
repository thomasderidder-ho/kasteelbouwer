// Verbeteringen aan wat er al staat. Elke verbetering hoort bij één bouwwerk (op), heeft één duidelijk nut, en is een gewoon plan zonder eigen plek.
// De regels die eruit volgen staan in jaar.js (zoek op de naam van de soort). Enkel inlezen via kamp.js.
import { hoogte, toeval } from './land.js';
import { KUIL, wereld, langs, inloop, kantel, verband } from './kamp.js';

// een = zo heet het in de lijst. nut = wat het oplevert, in één zin. staat = wat een bewoner erover zegt als het klaar is.
export const BETER = {
  trap: { naam: 'Stenen trap', een: 'Een trap in de waterkuil', op: 'kuil', van: 1, nut: 'Met een trap raken we ook in de zomer bij het water. Water halen gaat ook sneller.', staat: 'Er is een stenen trap naar het water.' },
  herstel: { naam: 'Zeilen herstellen', een: 'De losgewaaide zeilen herstellen', op: 'afdak', van: 3, nut: 'De palen staan er nog. We hangen het doek weer op, dan kan iedereen er weer slapen.', staat: '' },
  vast: { naam: 'Zeil vastzetten', een: 'Een slaapzeil vastzetten', op: 'afdak', van: 1, nut: 'We leggen zware stenen op de rand. Dan waait het zeil niet weg en blijft het er droger.', staat: 'De rand ligt vol stenen. Dit zeil waait niet weg.' },
  net: { naam: 'Hooi vastleggen', een: 'Touwen over het hooi', op: 'hooi', van: 2, tot: 2, nut: 'We hangen er stenen aan. Dan blaast de wind het hooi niet weg.', staat: 'De touwen houden het hooi op zijn plaats.' },
  stal: { naam: 'Geitenstal', een: 'Een stal in de geitenweide', op: 'weide', van: 3, tot: 4, nut: 'De geiten staan droog in de winter. Ze geven dan meer melk.', staat: 'De geiten staan droog in hun stal.' },
  luifel: { naam: 'Houtafdak', een: 'Een afdak voor brandhout', op: 'hut', van: 3, tot: 4, nut: 'Droog hout brandt langer. We hebben minder brandhout nodig.', staat: 'Naast de hut ligt het brandhout droog.' },
};
for (const [k, S] of Object.entries(BETER)) Object.assign(S, { max: { vast: 4 }[k] || 1, gebaar: 'direct', uitleg: S.nut });
export const HETBETER = { trap: 'de stenen trap', herstel: 'de slaapzeilen', vast: 'de stenen op het zeil', net: 'de touwen over het hooi', stal: 'de geitenstal', luifel: 'het houtafdak' };
export const WERKBETER = { trap: 6, herstel: 1, vast: 2, net: 4, stal: 4.5, luifel: 4.5 };

const TINT = { hout: .43, twijg: .54, riet: .74, steen: .64 };
// De losse delen, in de assen van het bouwwerk zelf. p.kant kiest de vrije zijde (hut) of hoek (weide).
export function beterDelen(p, R) {
  const q = R.plannen.find(o => o.id === p.op), D = []; if (!q) return D; const v = q.vorm, r = toeval(p.id * 7919 + 13), wr = m => (r() - .5) * m, h0 = v.punten ? 0 : hoogte(v.x, v.z);
  const zet = (lx, y, lz, dr, sx, sy, sz, mat, laag, o = {}) => { const [x, z] = wereld(v, lx, lz); D.push({ x, y: (o.grond ? hoogte(x, z) : o.vast ?? h0) + y, z, ry: (v.hoek || 0) + dr, rx: 0, rz: 0, sx, sy, sz, t: (o.t ?? TINT[mat] ?? .4) + wr(.08), mat, laag, ...o }); };
  if (p.soort === 'trap') { const naar = inloop(v, R.vuur) - .12; // vijf treden van de rand naar de put, tegenover de aarden wal, en een rand van stenen rond de planken
    for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { const d = KUIL.rand - .35 - i * .62, a = naar + .12, b = k * .36, y = .06 - KUIL.diep * Math.min(1, (i + .6) / 4.4); zet(Math.cos(a) * d - Math.sin(a) * b, y, Math.sin(a) * d + Math.cos(a) * b, -a + wr(.1), .66, .2, .7, 'steen', i, { opGrond: .06 }); }
    for (let i = 0; i < 9; i++) { const a = naar + .8 + i / 9 * 5.4; zet(Math.cos(a) * 1.5, .1 - KUIL.diep, Math.sin(a) * 1.5, -a, .5, .26, .62, 'steen', 5, { opGrond: .08 }); } return D;
  }
  if (p.soort === 'vast') { for (let i = 0; i < 7; i++) zet((i - 3) * .56, .2, -1.72, i, .5 + wr(.12), .38, .42, 'steen', 0, { grond: 1 }); for (const k of [-1, 1]) { zet(k * 2.5, .2, 1.9, k, .55, .4, .5, 'steen', 0, { grond: 1 }); zet(k * 2.05, .95, 1.6, k * .5, .05, 1.85, .05, 'twijg', 1, { rz: k * .5, grond: 1 }); } return D; }
  if (p.soort === 'net') { for (let i = 0; i < 3; i++) { const a = i * 1.047 + .3; for (const k of [-1, 1]) zet(Math.cos(a) * .82 * k, 1.75, -Math.sin(a) * .82 * k, a, .06, 2.1, .06, 'twijg', 0, { t: .3, rz: k * .62 }); } for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3; zet(Math.cos(a) * 1.55, .62, -Math.sin(a) * 1.55, a, .36, .34, .34, 'steen', 1); } return D; }
  if (p.soort === 'stal') { // laag afdak in een hoek van de weide, open naar het midden
    const k = p.kant || 0, sx = k & 1 ? 1 : -1, sz = k & 2 ? 1 : -1, cx = sx * (v.b / 2 - 2), cz = sz * (v.d / 2 - 1.35), hs = [[-1.5, -.9], [1.5, -.9], [1.5, .9], [-1.5, .9]].map(([a, b]) => hoogte(...wereld(v, cx + a, cz + b))), vl = Math.max(...hs);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) zet(cx + a * 1.5, b * sz > 0 ? .55 : .8, cz + b * .9, 0, .15, b * sz > 0 ? 1.9 : 2.4, .15, 'hout', 0, { vast: vl });
    for (const a of [-1, 0, 1]) zet(cx + a, .65, cz + sz * .95, 0, 1.02, 1.3, .1, 'twijg', 1, { vast: vl }); zet(cx + sx * 1.55, .65, cz, 1.5708, 1.8, 1.3, .1, 'twijg', 1, { vast: vl });
    for (let i = 0; i < 4; i++) for (const b of [-1, 1]) zet(cx + (i - 1.5) * .92, 1.72 - b * sz * .16, cz + b * .6, 0, .95, .18, 1.35, 'riet', 2, { vast: vl, rx: sz * .27 }); return D;
  }
  if (p.soort === 'luifel') { // afdak voor brandhout tegen de andere kopse gevel
    const k = p.kant || 1, B = 2.2; for (const j of [-1, 1]) zet(k * (B + 1.45), .7, j * 1.35, 0, .14, 1.9, .14, 'hout', 0); zet(k * (B + 1.45), 1.6, 0, 0, .13, .13, 3.1, 'hout', 1); for (let i = 0; i < 3; i++) zet(k * (B + .85), 1.88, (i - 1) * 1.08, 0, 1.85, .18, 1.1, 'riet', 2, { rz: -k * .3 });
    for (let l = 0; l < 3; l++) for (let i = 0; i < 3; i++) zet(k * (B + .75), .22 + l * .36, (i - 1) * .86, 0, .95, .34, .82, null, 3, { t: .5 }); return D;
  }
  return D;
}
