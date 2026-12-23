// Verbeteringen aan wat er al staat. Elke verbetering hoort bij één bouwwerk (op), heeft één duidelijk nut, en is een gewoon plan zonder eigen plek.
// De regels die eruit volgen staan in jaar.js (zoek op de naam van de soort). Enkel inlezen via kamp.js.
import { hoogte, toeval } from './land.js';
import { KUIL, wereld, langs, inloop, kantel, verband } from './kamp.js';

// een = zo heet het in de lijst. nut = wat het oplevert, in één zin. staat = wat een bewoner erover zegt als het klaar is.
export const BETER = {
  trap: { naam: 'Stenen trap', een: 'Een trap in de waterkuil', op: 'kuil', van: 1, nut: 'Water halen gaat sneller. Er moet één mens minder water halen.', staat: 'Er is een stenen trap naar het water.' },
  dieper: { naam: 'Kuil dieper', een: 'De waterkuil dieper maken', op: 'kuil', van: 1, tot: 2, nut: 'Dan blijft er ook in de zomer water in staan.', staat: 'De kuil is extra diep.' },
  herstel: { naam: 'Zeilen herstellen', een: 'De losgewaaide zeilen herstellen', op: 'afdak', van: 3, nut: 'De palen staan er nog. We hangen het doek weer op, dan kan iedereen er weer slapen.', staat: '' },
  vast: { naam: 'Zeil vastzetten', een: 'Een slaapzeil vastzetten', op: 'afdak', van: 1, nut: 'We leggen zware stenen op de rand. Dan waait het zeil niet weg en blijft het er droger.', staat: 'De rand ligt vol stenen. Dit zeil waait niet weg.' },
  mest: { naam: 'Mest op het veld', een: 'Mest op het zomerveld', op: 'moes', van: 1, tot: 1, nut: 'We strooien de mest van de geiten. In augustus oogsten we meer.', staat: 'Er ligt mest op. Alles groeit hier goed.' },
  net: { naam: 'Hooi vastleggen', een: 'Touwen over het hooi', op: 'hooi', van: 2, tot: 2, nut: 'We hangen er stenen aan. Dan blaast de wind het hooi niet weg.', staat: 'De touwen houden het hooi op zijn plaats.' },
  muisvrij: { naam: 'Stenen tegen muizen', een: 'Platte stenen aan het voorraadrek', op: 'rek', van: 2, tot: 4, nut: 'Muizen kunnen niet langs een platte steen klimmen. Ze eten niets meer op.', staat: 'De muizen raken er niet meer op.' },
  hoger: { naam: 'Hogere muur', een: 'Een stenen muurtje hoger maken', op: 'muur', van: 2, nut: 'Een hoge muur houdt meer wind tegen.', staat: 'De muur is zo hoog als een mens.' },
  stal: { naam: 'Geitenstal', een: 'Een stal in de geitenweide', op: 'weide', van: 3, tot: 4, nut: 'De geiten staan droog in de winter. Ze geven dan meer melk.', staat: 'De geiten staan droog in hun stal.' },
  droogdak: { naam: 'Dak op het droogrek', een: 'Een dak op het droogrek', op: 'droogrek', van: 3, tot: 4, nut: 'Dan drogen vis en vruchten ook als het regent.', staat: 'Onder het dak droogt alles, ook als het regent.' },
  haard: { naam: 'Haard', een: 'Een haard in een hut', op: 'hut', van: 3, nut: 'Bij een haard kunnen twee mensen extra droog slapen. Hij heeft wel brandhout nodig.', staat: 'Binnen brandt een haard. Het is er lekker warm.' },
  luifel: { naam: 'Houtafdak', een: 'Een afdak voor brandhout', op: 'hut', van: 3, tot: 4, nut: 'Droog hout brandt langer. We hebben minder brandhout nodig.', staat: 'Naast de hut ligt het brandhout droog.' },
};
for (const [k, S] of Object.entries(BETER)) Object.assign(S, { max: { haard: 2, vast: 4 }[k] || 1, gebaar: 'direct', uitleg: S.nut });
export const HETBETER = { trap: 'de stenen trap', dieper: 'de diepere kuil', herstel: 'de slaapzeilen', vast: 'de stenen op het zeil', mest: 'de mest op het veld', net: 'de touwen over het hooi', muisvrij: 'de stenen tegen muizen', hoger: 'de hogere muur', stal: 'de geitenstal', droogdak: 'het dak op het droogrek', haard: 'de haard', luifel: 'het houtafdak' };
export const WERKBETER = { trap: 6, dieper: 6, herstel: 1, vast: 2, mest: 4, net: 4, muisvrij: 5, hoger: 2.6, stal: 4.5, droogdak: 5, haard: 4, luifel: 4.5 };

const TINT = { hout: .43, twijg: .54, riet: .74, steen: .64 };
// De losse delen, in de assen van het bouwwerk zelf. p.kant kiest de vrije zijde (hut) of hoek (weide).
export function beterDelen(p, R) {
  const q = R.plannen.find(o => o.id === p.op), D = []; if (!q) return D; const v = q.vorm, r = toeval(p.id * 7919 + 13), wr = m => (r() - .5) * m, h0 = v.punten ? 0 : hoogte(v.x, v.z);
  const zet = (lx, y, lz, dr, sx, sy, sz, mat, laag, o = {}) => { const [x, z] = wereld(v, lx, lz); D.push({ x, y: (o.grond ? hoogte(x, z) : o.vast ?? h0) + y, z, ry: (v.hoek || 0) + dr, rx: 0, rz: 0, sx, sy, sz, t: (o.t ?? TINT[mat] ?? .4) + wr(.08), mat, laag, ...o }); };
  if (p.soort === 'trap') { const naar = inloop(v, R.vuur) - .12; // vijf treden van de rand naar de put, tegenover de aarden wal, en een rand van stenen rond de planken
    for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { const d = KUIL.rand - .35 - i * .62, a = naar + .12, b = k * .36, y = .06 - KUIL.diep * Math.min(1, (i + .6) / 4.4); zet(Math.cos(a) * d - Math.sin(a) * b, y, Math.sin(a) * d + Math.cos(a) * b, -a + wr(.1), .66, .2, .7, 'steen', i, { opGrond: .06 }); }
    for (let i = 0; i < 9; i++) { const a = naar + .8 + i / 9 * 5.4; zet(Math.cos(a) * 1.5, .1 - KUIL.diep, Math.sin(a) * 1.5, -a, .5, .26, .62, 'steen', 5, { opGrond: .08 }); } return D;
  }
  if (p.soort === 'dieper') { for (let i = 0; i < 12; i++) { const a = 2.2 + (i / 12 - .5) * 3; zet(Math.cos(a) * (KUIL.rand + .5), .5, Math.sin(a) * (KUIL.rand + .5), a, .8, .34, .6, null, 0, { grond: 1, wal: 1 }); } for (let l = 0; l < 4; l++) { const a = l * 1.5708; zet(Math.sin(a) * .8, 1.06 - KUIL.diep - .55, Math.cos(a) * .8, a, 1.75, .27, .16, 'hout', 1, { t: .5 }); } return D; }
  if (p.soort === 'vast') { for (let i = 0; i < 7; i++) zet((i - 3) * .56, .2, -1.72, i, .5 + wr(.12), .38, .42, 'steen', 0, { grond: 1 }); for (const k of [-1, 1]) { zet(k * 2.5, .2, 1.9, k, .55, .4, .5, 'steen', 0, { grond: 1 }); zet(k * 2.05, .95, 1.6, k * .5, .05, 1.85, .05, 'twijg', 1, { rz: k * .5, grond: 1 }); } return D; }
  if (p.soort === 'mest') { const n = Math.max(2, Math.round(v.d / 1.4)); for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) zet(((i + .5) / 4 - .5) * v.b + wr(.5), .16, ((j + .5) / n - .5) * v.d + wr(.4), r() * 3, .55, .16, .45, null, 0, { grond: 1, t: .22 }); return D; }
  if (p.soort === 'net') { for (let i = 0; i < 3; i++) { const a = i * 1.047 + .3; for (const k of [-1, 1]) zet(Math.cos(a) * .82 * k, 1.75, -Math.sin(a) * .82 * k, a, .06, 2.1, .06, 'twijg', 0, { t: .3, rz: k * .62 }); } for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3; zet(Math.cos(a) * 1.55, .62, -Math.sin(a) * 1.55, a, .36, .34, .34, 'steen', 1); } return D; }
  if (p.soort === 'muisvrij') { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { zet(i * 1.6, .12, j * .5, wr(.4), .5, .24, .46, 'steen', 0, { grond: 1 }); zet(i * 1.6, .3, j * .5, wr(.4), .62, .1, .6, 'steen', 1, { t: .72 }); } return D; }
  if (p.soort === 'hoger') { const pl = langs(v.punten, .9); for (let l = 3; l < 6; l++) for (const [x0, z0, a] of pl) { const [x, z] = verband(x0, z0, a, l); D.push({ x: x + wr(.1), y: hoogte(x, z) + .15 + l * .27, z: z + wr(.1), ry: a + wr(.2), rx: 0, rz: kantel(x, z, a), sx: 1 + wr(.22), sy: .3, sz: .42 - (l - 3) * .05 + wr(.08), t: .62 + wr(.18), mat: 'steen', laag: l - 3 }); } return D; }
  if (p.soort === 'stal') { // laag afdak in een hoek van de weide, open naar het midden
    const k = p.kant || 0, sx = k & 1 ? 1 : -1, sz = k & 2 ? 1 : -1, cx = sx * (v.b / 2 - 2), cz = sz * (v.d / 2 - 1.35), hs = [[-1.5, -.9], [1.5, -.9], [1.5, .9], [-1.5, .9]].map(([a, b]) => hoogte(...wereld(v, cx + a, cz + b))), vl = Math.max(...hs);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) zet(cx + a * 1.5, b * sz > 0 ? .55 : .8, cz + b * .9, 0, .15, b * sz > 0 ? 1.9 : 2.4, .15, 'hout', 0, { vast: vl });
    for (const a of [-1, 0, 1]) zet(cx + a, .65, cz + sz * .95, 0, 1.02, 1.3, .1, 'twijg', 1, { vast: vl }); zet(cx + sx * 1.55, .65, cz, 1.5708, 1.8, 1.3, .1, 'twijg', 1, { vast: vl });
    for (let i = 0; i < 4; i++) for (const b of [-1, 1]) zet(cx + (i - 1.5) * .92, 1.72 - b * sz * .16, cz + b * .6, 0, .95, .18, 1.35, 'riet', 2, { vast: vl, rx: sz * .27 }); return D;
  }
  if (p.soort === 'droogdak') { for (const k of [-1, 1]) zet(k * 1.8, 1.9, 0, 0, .12, 2.6, .12, 'hout', 0); zet(0, 3.12, 0, 0, 4.7, .12, .12, 'hout', 1); for (let i = 0; i < 4; i++) for (const k of [-1, 1]) zet((i - 1.5) * 1.18, 2.86, k * .56, 0, 1.2, .16, 1.3, 'riet', 2, { rx: k * .5 }); return D; }
  if (p.soort === 'haard') { // stenen haard tegen de kopse gevel, naar boven toe smaller
    const k = p.kant || 1, B = 2.2; for (let l = 0; l < 9; l++) { const n = l < 3 ? 3 : l < 5 ? 2 : 1, br = l < 3 ? 1.75 : l < 5 ? 1.2 : .74; for (let i = 0; i < n; i++) zet(k * (B + .42 - (l > 4 ? .06 : 0)), .2 + l * .39, ((i + .5) / n - .5) * br, wr(.12), l < 5 ? .74 : .6, .4, br / n * .98, 'steen', l, { t: .6 }); } return D;
  }
  if (p.soort === 'luifel') { // afdak voor brandhout tegen de andere kopse gevel
    const k = p.kant || 1, B = 2.2; for (const j of [-1, 1]) zet(k * (B + 1.45), .7, j * 1.35, 0, .14, 1.9, .14, 'hout', 0); zet(k * (B + 1.45), 1.6, 0, 0, .13, .13, 3.1, 'hout', 1); for (let i = 0; i < 3; i++) zet(k * (B + .85), 1.88, (i - 1) * 1.08, 0, 1.85, .18, 1.1, 'riet', 2, { rz: -k * .3 });
    for (let l = 0; l < 3; l++) for (let i = 0; i < 3; i++) zet(k * (B + .75), .22 + l * .36, (i - 1) * .86, 0, .95, .34, .82, null, 3, { t: .5 }); return D;
  }
  return D;
}
