/* Jaar 1: de aankomst, de intro voor het spel begint. Beelden, tijden, standpunten en tekst komen uit kust/film.js (4:55, zeven fasen) en kust/landing.js; hier staat enkel hoe het spel
   ze afspeelt. Spatie, pijl of 'Volgende' springt naar de volgende fase, Escape of 'Overslaan' naar het begin van het spel. Slepen en knijpen: zelf rondkijken (kust/rondkijk.js). Dezelfde mensen en dieren stappen daarna verder in het spel.
   maakAankomst({ K, Fi, Di, F, G, hond, ezel }) geeft { loopt, start(R, klaar), stap(dt), teken(), stop(), sloeg }. Vervangbaar: zonder dit bestand begint het spel op het strand. */
import { maakLanding } from '../kust/landing.js';
import { maakLicht } from '../kust/licht.js';
import { maakFilm } from '../kust/film.js';
import { maakRondkijk } from '../kust/rondkijk.js';
import { KEIEN, STRAND } from '../kust/baai.js';
import { DRAAI, richt } from '../kust/aanleg.js';
const glad = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/* welke bewoner uit de speelregels speelt welke rol in de landing: 0-9 en 11 volwassenen, 8 en 9 zijn daar de kinderen (hier 12 en hoger). De eerste twee zoeken aan het einde een pad: dat zijn de verkenners (11 en 10), zodat het spel verdergaat waar de film stopt */
export const ROLLEN = [11, 10, 1, 9, 3, 7, 4, 0, 12, 13, 5, 2];
export function maakAankomst(o) {
  const { K } = o, L = maakLanding(o), LI = maakLicht(K), FM = maakFilm(L), { T, TIJD } = L; K.sc.add(L.groep); L.groep.visible = false;
  const el = document.createElement('div'); el.id = 'film'; el.hidden = true; const tekst = document.createElement('p'), knop = document.createElement('button'); knop.textContent = 'Overslaan'; knop.id = 'filmweg'; tekst.setAttribute('aria-live', 'polite'); const verder = document.createElement('button'), rij = document.createElement('div'); verder.textContent = 'Volgende'; verder.id = 'filmverder'; rij.append(verder, knop); el.append(tekst, rij); document.body.append(el);
  /* even donker waar de tijd verspringt */ const dip = document.createElement('div'); dip.style.cssText = 'position:fixed;inset:0;background:#10130f;opacity:0;pointer-events:none'; el.before(dip);
  verder.onclick = () => A.volgende(); addEventListener('keydown', e => { if (!A.loopt || e.repeat || ![' ', 'ArrowRight', 'Escape'].includes(e.key)) return; e.preventDefault(); if (e.key === 'Escape') A.stop(true); else A.volgende(); });
  /* struiken en bomen waar de camera in terecht kan komen */ const S = K.planten?.S, kruin = (x, z, y) => { for (const p of K.planten?.P || []) { if (p.weg) continue; const s = S[p.s], h = s.h * p.sy; if (h > .9 && Math.abs(p.x - x) < 9 && Math.hypot(p.x - x, p.z - z) < s.r * p.sx + .8 && y < p.y + h + .4) return true; } return false; };
  const RK = maakRondkijk({ land: K.land, keien: KEIEN, planten: kruin, schip: L.schipOp }); RK.neem(K.ren.domElement, () => A.loopt); const tip = document.createElement('small'); tip.id = 'filmtip'; tip.textContent = 'Sleep over het beeld om rond te kijken.'; el.prepend(tip);
  let t = 0, tik = 0, oog = null, stand = -1, zin = '', klaar = null, spel = null; const toonZin = () => { const z = FM.tekst(t); if (z !== zin) tekst.textContent = zin = z; }; const A = {
    /* naar de volgende fase; na de laatste begint het spel */
    volgende() { if (!A.loopt) return; const n = FM.volgende(t); if (n >= FM.eind) return A.stop(); t = n; stand = -1; toonZin(); },
    loopt: false, L, FM, zoom: f => RK.zoom(f), rond: RK, get t() { return t; }, /* nummer van het stuk: verspringt telkens als de tijd verspringt */ get nr() { return FM.stuk(t); }, get fase() { return FM.fase(t); },
    start(R, na) { spel = R; klaar = na; t = FM.stukken[0].van; stand = -1; zin = ''; A.loopt = true; RK.los(); RK.gebruikt = false; tip.hidden = false; if (K.sim) K.sim.altijd = true; /* de zee rekent ook als het schip nog ver weg is */ el.hidden = false; document.body.classList.add('film'); toonZin(); knop.onclick = () => A.stop(true); },
    /* klok vooruit; na het laatste stuk begint het spel */
    stap(dt) { if (!A.loopt) return; tik = dt; t = FM.stap(t, dt); if (t >= FM.eind) A.stop(); else toonZin(); },
    /* na weer(): zonsopgang over het seizoen heen, camera, boten en mensen */
    teken() { const { nr: i, op: [x, z, r, az, h] } = FM.camera(t), hard = stand < 0 || i !== stand && FM.knip(i), smal = innerWidth < innerHeight ? 1.35 : 1; stand = i; /* de spelcamera glijdt zelf niet, dus gebeurt dat hier */ if (!tip.hidden && (RK.gebruikt || FM.fase(t) > 1)) tip.hidden = true; const doel = RK.op([x, z, r * smal, az, h], tik, hard, t), w = 1 - Math.exp(-tik * 7); if (hard) oog = doel; else oog = oog.map((v, k) => v + (k === 3 ? (doel[3] - v + 540) % 360 - 180 : doel[k] - v) * w); for (const c of [K.C, K.D]) Object.assign(c, { x: oog[0], z: oog[1], r: oog[2], az: oog[3], el: oog[4], hoog: 0 }); dip.style.opacity = FM.dip(t).toFixed(2); LI.zet(glad(6, TIJD.VAREN + 34, t)); L.toon(t, { beroer: true }); K.vuil = true; },
    /* iedereen staat waar de film eindigt */
    stop(sla) { if (!A.loopt) return; A.loopt = false; RK.los(); A.sloeg = !!sla; if (K.sim) K.sim.altijd = false; el.hidden = true; dip.style.opacity = 0; document.body.classList.remove('film'); L.groep.visible = false; /* iedereen op droog zand, vrij van rotsen, bagage en elkaar; wie niet in de film meespeelde (landing.js kent minder mensen dan het spel) komt bij de groep staan */
      const g = K.land.raster.grof, bezet = L.goed.map(q => [...q.strand, .75]), vrij = (x, z) => g(x, z) > .6 && KEIEN.every(k => Math.hypot(k[0] - x, k[1] - z) > k[2] * 1.15 + .5) && bezet.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2]);
      const bij = (w, x, z, ang) => { const [a, b] = richt(x, z); zet(w, STRAND[0] + a, STRAND[1] + b, ang + DRAAI); }, zet = (w, x, z, ang, ruim = .9) => { if (!w) return; let X = x, Z = z; for (let n = 1; n < 260 && !vrij(X, Z); n++) { const a = n * 2.4, r = .35 * Math.sqrt(n); X = x + Math.cos(a) * r; Z = z + Math.sin(a) * r; } bezet.push([X, Z, ruim]); Object.assign(w, { x: X, z: Z, hoek: Math.PI / 2 - ang, stil: true, nx: null, nz: null }); }, uitFilm = (w, b) => { if (w && b) { const p = b.L.at(-1).l.op(T); zet(w, p.x, p.z, p.ang ?? 0, b.gang ? 1.1 : .9); } };
      ROLLEN.forEach((q, i) => uitFilm(q < 12 ? spel.wie[q] : spel.kinderen[q - 12], L.bewoner[i])); for (const b of L.beesten) uitFilm(b.d === L.hond ? spel.honden[0] : b.d === L.ezel ? spel.ezel : spel.geiten[L.G.indexOf(b.d)], b);
      spel.wie.forEach((w, i) => ROLLEN.includes(i) || bij(w, .4 + .3 * (i % 3), 2.2 + .4 * (i % 4), -.6)); spel.kinderen.forEach((w, i) => ROLLEN.includes(12 + i) || bij(w, -.6, -7 - i * .8, i)); spel.honden.slice(1).forEach((w, i) => bij(w, -1.5, -5 - i, 1)); K.vuil = true; K.ren.shadowMap.needsUpdate = true; klaar?.(); },
  }; return A; }
