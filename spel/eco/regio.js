/* Meerdere dorpen in één vallei. Een dorp dat zijn velden te ver moet zoeken, laat een groep jonge gezinnen vertrekken
   naar de beste vrije plek in de buurt (een dochterdorp). Buren helpen elkaar in slechte jaren, als er een weg is. */
import * as E from './eco.js';
import * as WG from './wegen.js';

/* hoe goed is een plek om te wonen? Dezelfde logica die de wereld gebruikt: zeker water, goede grond, vlak, niet overstroombaar */
export function plekScore(r, nb, i) {
  if (!r.bouwbaar[i] || r.helling[i] > 1 || r.overstroming[i]) return -1;
  let g = 0, n = 0; const seen = new Set([i]); let ring = [i];
  for (let k = 0; k < 6; k++) { const nx = []; for (const a of ring) for (const b of nb[a]) if (!seen.has(b)) { seen.add(b); nx.push(b); g += r.grond[b]; n++; } ring = nx; }
  return r.waterZeker[i] * 2 + r.water[i] * .5 + g / n * 1.5 + r.weide[i] * .2 - r.hoogte[i] * .5;
}
export function besteVrijePlek(w, r, bezet, van, min = 22, max = 55) {
  const f = WG.reisveld(r, w.nb, { weg: new Uint8Array(r.N), over: new Uint8Array(r.N), verkeer: null }, van, 'voet', max * 2.2);
  let best = -1, bs = 0;
  for (let i = 0; i < r.N; i += 3) { const d = f.d[i]; if (!(d >= min * 1.3 && d <= max * 2)) continue; if (bezet.some(c => hex(w, c, i) < min)) continue; const sc = plekScore(r, w.nb, i); if (sc > bs) { bs = sc; best = i; } }
  return best;
}
const hex = (w, a, b) => w.hexDist ? w.hexDist(a, b) : 99;

export function regio(w, r, centre, seed, bot) { return { w, r, seed, bot, dorpen: [E.sticht(w, r, centre, seed)], kroniek: [] }; }
export function jaar(g, BOTS) {
  for (let z = 0; z < 4; z++) for (const s of g.dorpen) { BOTS[g.bot](s); E.seizoen(s); }
  // dochterdorpen: als de velden ver liggen en het dorp groot is
  for (const s of [...g.dorpen]) {
    let k = 0, n = 0; for (const [i, u] of s.cellen) if (u === 'akker' || u === 'tuin') { k += E.kost(s, i, u); n++; }
    const ver = n ? k / n : 0;
    if (s.mensen > 55 && ver > 1.9 && g.dorpen.length < 4 && s.jaar - (s.laatsteDochter ?? -99) > 8) {
      const c = besteVrijePlek(g.w, g.r, g.dorpen.map(d => d.c), s.c); if (c < 0) continue;
      const d = E.sticht(g.w, g.r, c, g.seed * 7 + g.dorpen.length); d.jaar = s.jaar; d.mensen = 10; s.mensen -= 10; d.voorraad.graan = 12; s.voorraad.graan = Math.max(0, s.voorraad.graan - 12);
      d.ouder = g.dorpen.indexOf(s); s.laatsteDochter = s.jaar; g.dorpen.push(d); g.kroniek.push({ jaar: s.jaar, wat: `Tien mensen trekken weg uit dorp ${d.ouder + 1} en stichten dorp ${g.dorpen.length}` });
    }
  }
  // burenhulp: graan van wie veel heeft naar wie honger heeft, als er een weg tussen ligt
  for (const a of g.dorpen) { a.buren = 0; for (const b of g.dorpen) if (a !== b && a.reis.d[b.c] < 160) a.buren++; }
  for (const a of g.dorpen) if (a.honger > .02 || a.voorraad.graan < a.mensen * .4) for (const b of g.dorpen) {
    if (a === b || !(a.reis.d[b.c] < 160)) continue; const over = b.voorraad.graan - b.mensen * 1.2; if (over <= 0) continue;
    const n = Math.min(over, a.mensen * .6 - a.voorraad.graan, 40 * (a.route.ezel ? 1 : .5)); if (n <= 0) continue;
    b.voorraad.graan -= n; a.voorraad.graan += n; g.kroniek.push({ jaar: a.jaar, wat: `Dorp ${g.dorpen.indexOf(b) + 1} helpt dorp ${g.dorpen.indexOf(a) + 1} met ${Math.round(n)} zakken graan` });
  }
}
