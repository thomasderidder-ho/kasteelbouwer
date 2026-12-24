/* Alle vogels van jaar 1 in het landschap: wie er is (seizoen, uur, weer), waar hij gaat zitten, voor wie hij opvliegt, en hoe fijn hij getekend wordt.
   Leest de speelstand enkel; de spelregels weten niets van vogels. Welke soorten er zijn, volgt dezelfde tabel als het geluid (geluidregel.js): wat je hoort, kan je zien. */
import * as THREE from 'three';
import { SOORT } from './soorten.js';
import { bouwVogel } from './vorm.js';
import { maakVeren, maakNet } from './veren.js';
import { zetHouding } from './houding.js';
import { maakVogel } from './vlucht.js';
import { maakVlekken } from '../../kamp/contact.js';
import { BOT, DEEL } from './vorm.js';
import { BREED } from './houding.js';
import { DAG } from '../../geluidregel.js';
const MAX = 48, SEIZOEN = ['groei', 'oogst', 'droog', 'zaai', 'regen', 'bloei'], VER = { vol: 260, midden: 200, licht: 150 };
export function maakVogels({ KERN, hoogte, plekken, soorten = SOORT }) {
  const groep = new THREE.Group(), veren = maakVeren(MAX), P = KERN.planten?.P ?? [], S = KERN.planten?.S ?? [], netten = {}, lijst = [], lod = KERN.lod;
  for (const s in soorten) { const m = veren.stof(soorten[s]); netten[s] = [0, 1, 2].map(f => { const n = maakNet(bouwVogel(soorten[s], f), m, veren.schaduw, MAX); n.name = 'vogel ' + s + f; n.renderOrder = 2; n.visible = false; groep.add(n); return n; }); }
  /* hoe hoog staat het daar vol: land, kronen en grote keien, in vakken van 4 m */
  const VAK = 4, kroon = new Map(), sl = (x, z) => Math.floor(x / VAK) * 4096 + Math.floor(z / VAK), vol = (x, z, r, h) => { for (let i = Math.floor((x - r) / VAK); i <= (x + r) / VAK; i++) for (let j = Math.floor((z - r) / VAK); j <= (z + r) / VAK; j++) { const k = i * 4096 + j; if (!(kroon.get(k) > h)) kroon.set(k, h); } };
  for (const p of P) { const q = S[p.s]; if (q && q.h * p.sy >= 1.5) vol(p.x, p.z, q.r * p.sx, p.y + q.h * p.sy); } for (const k of KERN.kamp?.keien?.lijst ?? []) vol(k.x, k.z, k.r, k.top);
  const ruim = (x, z) => Math.max(0, hoogte(x, z), kroon.get(sl(x, z)) ?? 0);
  const vlek = maakVlekken(MAX * 3); groep.add(vlek.mesh); vlek.mesh.name = 'vogelvlek'; let mensen = []; const bang = (x, z, r) => { let b = null, bd = r; for (const m of mensen) { const d = Math.hypot(m.x - x, m.z - z); if (d < bd) { bd = d; b = m; } } return b; };
  const W = { hoogte: (x, z) => Math.max(0, hoogte(x, z)), ruim, wind: [-.96, -.28], bang };
  /* een vrije zitplaats voor deze vogel: niet te dicht bij mensen of bij een andere vogel */
  W.plek = b => { const L = plekken[b.soort]?.(b) ?? [], v = L.filter(p => p.vrij !== false && !bang(p.x, p.z, b.P.schrik * 1.5) && !lijst.some(o => o !== b && o.staat === 'zit' && Math.hypot(o.x - p.x, o.z - p.z) < .8)); if (!v.length) return null; v.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z)); return v[Math.floor(Math.random() * Math.min(5, v.length))]; };
  W.gebied = b => b.gebied; W.plekken = (s, b) => plekken[s]?.(b) ?? [];
  function bij(soort, gebied, zittend = true) { if (lijst.length >= MAX) return null; const b = maakVogel(soorten[soort], (bij.nr = (bij.nr ?? 0) + 1), W); b.soort = soort; b.gebied = gebied; b.x = gebied.x; b.z = gebied.z; const p = zittend && W.plek(b); if (p) { p.vrij = false; b.zet(p); } else b.inLucht(gebied.x + (Math.random() - .5) * gebied.r, Math.max(0, ruim(gebied.x, gebied.z)) + (b.P.hoog[0] + b.P.hoog[1]) / 2, gebied.z + (Math.random() - .5) * gebied.r, Math.random() * 6.28); b.niv = undefined; lijst.push(b); return b; }
  const weg = b => { if (b.plek) b.plek.vrij = true; const i = lijst.indexOf(b); if (i >= 0) lijst.splice(i, 1); };
  let rij = 0; function stap(dt, wie = []) {
    mensen = wie; for (const b of lijst) { b.stap(Math.min(dt, .12)); if (b.alarm) { b.alarm = 0; for (const o of lijst) if (o !== b && o.soort === b.soort && o.staat === 'zit') { const d = Math.hypot(o.x - b.x, o.z - b.z); if (d < 14) o.opvliegen({ x: b.x - Math.cos(b.vlucht) * 6, z: b.z + Math.sin(b.vlucht) * 6 }, .12 + d * .05 + Math.random() * .35); } } }
    teken(); }
  function teken() { for (const s in netten) for (const n of netten[s]) n.geometry.instanceCount = 0; rij = 0; vlek.begin(); const ver = VER[lod?.toestel ?? 'vol']; for (const b of lijst) { const d = lod ? lod.afstand(b.x, b.y, b.z) : 0; if (d > (b.P.ver ?? ver)) continue; b.niv = lod && b.soort !== 'arend' ? Math.min(2, lod.niveau('vogel', d, b.niv)) : 0; /* er is maar één arend, en zijn vleugel is alles wat je ziet: altijd fijn */ zetHouding(veren.data, rij, b.P, b.h, b.s); const n = netten[b.soort][b.niv], k = n.geometry.instanceCount++; n.userData.lijst.setXY(k, rij, b.tint);
      /* waar hij de grond raakt: een zachte vlek onder elke poot en een lichtere onder het lijf */ if (b.staat === 'zit' && d < 40) { const [gx, gz] = b.plek?.helt ?? [0, 0], D = veren.data, o = rij * BREED * 4; vlek.zet(b.x - Math.cos(b.yaw) * .03 * b.s, b.y, b.z + Math.sin(b.yaw) * .03 * b.s, gx, gz, -b.yaw, .2 * b.s, .11 * b.s, .34); for (const K of [BOT.R, BOT.L]) { const q = o + (K + DEEL.voet) * 8 + 4; vlek.zet(D[q] + Math.cos(b.yaw) * .02 * b.s, b.y, D[q + 2] - Math.sin(b.yaw) * .02 * b.s, gx, gz, -b.yaw, .05 * b.s, .03 * b.s, .6); } } rij++; }
    vlek.eind();
    for (const s in netten) for (const n of netten[s]) { n.visible = n.geometry.instanceCount > 0; if (n.visible) n.userData.lijst.needsUpdate = true; } if (rij) veren.tabel.needsUpdate = true; }
  return { groep, lijst, stap, teken, bij, weg, W, netten, ruim, SEIZOEN, DAG };
}
