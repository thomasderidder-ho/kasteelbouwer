// Kleine kampvuren in de winter: bij de hutten en slaapzeilen, voor de gezinnen die daar slapen. Zuivere regels: waar, voor wie, en of het brandt.
// Ze kosten niets extra. Het grote vuur brandt in de winter zachter, het hout wordt verdeeld. Is het brandhout op, dan brandt enkel het grote vuur nog.
import { hoogte, helling, inBeek } from './land.js';
import { erin, isLijn, langs, wereld, SOORTEN } from './kamp.js';

export const MAX = 3, KLEIN = .45, AFSTAND = 5.5; // hoogstens drie, 45 % van de grootte van het kampvuur, en zo ver van elkaar en van het kampvuur (m)
const ver = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const kan = (R, x, z, eigen) => hoogte(x, z) > .7 && !inBeek(x, z) && helling(x, z).s < .3 && !(R.vol?.(x, z, 1.1)) && !R.extra.some(b => ver(b, { x, z }) < (b.stapel ? 2.4 : 1.6)) && !(R.schatplek && ver(R.schatplek, { x, z }) < 2.4) && !R.plannen.some(p => !p.vernield && p.soort !== 'schaduw' && (isLijn(p) ? langs(p.vorm.punten, 1).some(q => Math.hypot(q[0] - x, q[1] - z) < 1.4) : p.vorm.x != null && !SOORTEN[p.soort].op && erin(p, x, z, p === eigen ? .9 : 1.3)));

export function winterVuren(R) { // [{ x, z, bij, gezin, brandt }] ; bij = nummer van het bouwwerk, gezin = wie er zit (0 tot 3). Leeg buiten de winter
  if (R.sz !== 4 || !R.boom || ['raad', 'einde', 'storm'].includes(R.fase)) return []; const huis = R.plannen.filter(p => (p.soort === 'hut' || p.soort === 'afdak') && p.klaar != null && !p.vernield).sort((a, b) => (b.soort === 'hut') - (a.soort === 'hut') || a.id - b.id);
  const sleutel = huis.map(p => p.id).join() + '/' + R.plannen.filter(p => !p.vernield).length + '/' + R.extra.length; let W = R.winterplek; if (W?.sleutel !== sleutel) { // enkel opnieuw zoeken als er iets bij kwam
    const l = []; for (const p of huis) { if (l.length >= MAX) break; const S = SOORTEN[p.soort]; let best = null; for (const [lx, lz] of [[0, 1], [.5, 1], [-.5, 1], [1, 0], [-1, 0], [0, -1]]) for (const d of [2.2, 2.9, 3.6]) { const [x, z] = wereld(p.vorm, lx * (lz ? 2.4 : S.l / 2 + d), lz * (S.b / 2 + d)); if (ver(R.vuur, { x, z }) < AFSTAND || l.some(q => ver(q, { x, z }) < AFSTAND) || !kan(R, x, z, p)) continue; const k = d + (lz === 1 ? 0 : 1.5) + helling(x, z).s * 6; if (!best || k < best.k) best = { k, x, z }; } if (best) l.push({ x: +best.x.toFixed(2), z: +best.z.toFixed(2), bij: p.id, gezin: l.length + 1 }); }
    W = R.winterplek = { sleutel, l };
  }
  return W.l.map(q => ({ ...q, brandt: R.hout > 0 }));
}
export const grootVuur = R => (winterVuren(R).some(q => q.brandt) ? .75 : 1) * (R.feest === R.nu ? 1.35 : 1); // zoveel zachter brandt het grote vuur als er kleine vuren zijn
