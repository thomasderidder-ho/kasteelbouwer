/* Wegen en oversteken. Pure data.
   Wie loopt waar? Bewoners kiezen vanzelf de snelste route. Veel gebruik laat een pad ontstaan; een pad dat weinig
   gebruikt wordt, groeit weer dicht. Wat de speler aanlegt, kost materiaal en moet passen bij het terrein:
     te voet (bewoner, herder): ook steile stukken, tot twee treden per cel;
     ezel (handelaar met muildieren): één trede per cel, of twee op een kalderimi met treden;
     kar: alleen op een karrenweg, één trede per cel, en over een rivier alleen met een brug.
   Een voorde is goedkoop maar kan alleen waar de stroom traag is; een brug kost veel steen. */

export const WEG = ['geen', 'pad', 'kalderimi', 'karrenweg'];
export const SNEL = [1, .8, .6, .45];             // tijd per cel ten opzichte van open terrein
export const WEGP = {
  pad: { drempel: 1.4, verval: .6 },              // verkeer per jaar waarboven een pad ontstaat
  kalderimi: { steen: .6, arbeid: .06 },          // per cel
  karrenweg: { steen: .3, arbeid: .1 },
  voorde: { arbeid: .4, maxStroom: .35 },
  brug: { steen: 12, kalk: 2, arbeid: 2 },        // × (1 + 2 × stroom)
};

/* de wegenlaag bij een nederzetting */
export function wegenStaat(r) { return { weg: new Uint8Array(r.N), over: new Uint8Array(r.N), verkeer: new Float32Array(r.N) }; } // over: 1 voorde, 2 brug

/* kost van een stap i → j voor een reiziger ('voet', 'ezel', 'kar'); Infinity = kan niet */
export function stap(r, W, i, j, wie = 'voet') {
  const li = W.dek?.[i] ? W.dek[i] - 1 : r.lev[i], lj = W.dek?.[j] ? W.dek[j] - 1 : r.lev[j];   // over een brug loop je op het brugdek
  const dh = Math.abs(lj - li), wg = Math.max(W.weg[i] === W.weg[j] ? W.weg[j] : Math.min(W.weg[i], W.weg[j]), 0);
  if (r.zee[j]) return Infinity;
  if (r.rivier[j]) { const o = W.over[j]; if (wie === 'kar' && o !== 2) return Infinity; if (!o) return wie === 'voet' ? 6 + r.stroom[j] * 20 : Infinity; }
  if (wie === 'voet' && dh > 2) return Infinity;
  if (wie === 'ezel' && dh > (wg >= 2 ? 2 : 1)) return Infinity;
  if (wie === 'kar' && (dh > 1 || wg < 3)) return Infinity;
  return (1 + dh * (wg >= 2 ? .45 : .9)) * SNEL[wg];
}
/* reistijd vanaf een cel naar alles binnen bereik (Dijkstra met een eenvoudige hoop) */
export function reisveld(r, nb, W, bron, wie = 'voet', maxD = 90) {
  const d = new Float64Array(r.N).fill(Infinity), prev = new Int32Array(r.N).fill(-1), h = [[0, bron]]; d[bron] = 0;
  const push = (k, i) => { h.push([k, i]); let n = h.length - 1; while (n) { const p = (n - 1) >> 1; if (h[p][0] <= h[n][0]) break; [h[p], h[n]] = [h[n], h[p]]; n = p; } };
  const pop = () => { const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let n = 0; for (;;) { const a = 2 * n + 1, b = a + 1; let m = n; if (a < h.length && h[a][0] < h[m][0]) m = a; if (b < h.length && h[b][0] < h[m][0]) m = b; if (m === n) break; [h[m], h[n]] = [h[n], h[m]]; n = m; } } return top; };
  while (h.length) { const [k, i] = pop(); if (k > d[i] || k > maxD) continue; for (const j of nb[i]) { const c = stap(r, W, i, j, wie); if (c === Infinity) continue; const nk = k + c; if (nk < d[j]) { d[j] = nk; prev[j] = i; push(nk, j); } } }
  return { d, prev };
}
export function pad(prev, i) { const p = []; for (let k = i; k >= 0; k = prev[k]) p.push(k); return p.reverse(); }

/* elk jaar: het verkeer van het dorp naar zijn velden (en van de karavaan) slijt paden uit, of laat ze dichtgroeien */
export function slijt(r, W, prev, gebruik, extra = []) {
  for (let i = 0; i < r.N; i++) W.verkeer[i] *= WEGP.pad.verval;
  for (const [cel, gewicht] of gebruik) for (let k = prev[cel]; k >= 0; k = prev[k]) W.verkeer[k] += gewicht;
  for (const [cellen, gewicht] of extra) for (const k of cellen) W.verkeer[k] += gewicht;
  let nieuw = 0;
  for (let i = 0; i < r.N; i++) {
    if (W.weg[i] === 0 && W.verkeer[i] > WEGP.pad.drempel && !r.rivier[i]) { W.weg[i] = 1; nieuw++; }
    else if (W.weg[i] === 1 && W.verkeer[i] < WEGP.pad.drempel / 5) W.weg[i] = 0;
  }
  return nieuw;
}
/* wat de speler kan aanleggen */
export function kanVerharden(r, W, i, soort, vorige = -1) {
  if (r.rivier[i] || r.zee[i] || W.weg[i] >= WEG.indexOf(soort)) return false;
  if (soort === 'karrenweg' && vorige >= 0 && Math.abs(r.lev[i] - r.lev[vorige]) > 1) return false;
  return true;
}
export function kostVerharden(r, W, cellen, soort) { const p = WEGP[soort]; let n = 0; for (let k = 0; k < cellen.length; k++) if (kanVerharden(r, W, cellen[k], soort, cellen[k - 1] ?? -1) || r.rivier[cellen[k]]) n++; return { steen: n * p.steen, arbeid: n * p.arbeid, n }; }
export function kanOversteek(r, W, i, soort) { if (!r.rivier[i] || W.over[i] >= (soort === 'brug' ? 2 : 1)) return false; return soort === 'brug' || r.stroom[i] <= WEGP.voorde.maxStroom; }
export function kostOversteek(r, i, soort) { const p = WEGP[soort], f = soort === 'brug' ? 1 + 2 * r.stroom[i] : 1; return { steen: (p.steen || 0) * f, kalk: (p.kalk || 0) * f, arbeid: p.arbeid * f }; }

/* de handelsroute: van de rand van de kaart of de kust naar het dorp, voor ezels en (als het kan) voor karren */
export function uitgangen(r) { const o = []; for (let i = 0; i < r.N; i++) { const x = i % r.W, y = i / r.W | 0; if ((x === 2 || y === 2 || x === r.W - 3 || y === r.H - 3) && !r.zee[i] && !r.rivier[i] && r.helling[i] <= 1) o.push(i); } return o; }
export function handelsroute(r, nb, W, dorp, wie) {
  const f = reisveld(r, nb, W, dorp, wie, 400); let best = -1;
  for (const u of r.uitgang) if (f.d[u] < (best < 0 ? Infinity : f.d[best])) best = u;
  // een haven: de kust telt als uitgang voor wie een steiger heeft
  return best < 0 ? null : { kost: f.d[best], cellen: pad(f.prev, best), wie };
}
