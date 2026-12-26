/* Jaar 1: zet het spel om naar het geluid van kern/js/geluid.js. Zelfde afspraken als ronde/js/geluid.js, dat dit bestand vervangt:
   start(), aan(v), krak(zwaar), stap(K, t, regen, storm, R, beeld), tik(afstand, hout, plek), toon(lijst). Vervangbaar.
   De mix (luisterpunt, zee, dichtbij en ver) zit in kern/js/geluid.js; hier wordt enkel gezegd waar de camera staat, waar ze naar kijkt en waar de kust loopt. G = voor tests.
   Het uur: zet beeld.dag = dagVan(R) uit ronde/js/dag.js ({ uur, op, onder }, zonnetijd); zonder dat blijft het de oude dag van 9 tot 17 uur. */
import { maakGeluid as maak } from '../geluid.js';
import { maakStemmen } from './stemmen.js';
import { OPNAMES } from '../geluidbron.js';
import { SLAGEN } from './onweer.js';   // zelfde lijst als het beeld: flits eerst, donder na afstand / 340 seconden
import { golfslag } from '../kust/zee.js';
import { K as KERN } from '../kern.js';
import { winterVuren } from '../../../ronde/js/vuren.js';
import { hoogte, STRAND, BRONNEN, X0, Z0, NX, NZ, STAP, zeeCel } from '../../../ronde/js/land.js';
/* de hele kustlijn: droge punten van het raster met zee ernaast, om de 4 m */
const KUST = []; for (let j = 2; j < NZ - 2; j += 2) for (let i = 2; i < NX - 2; i += 2) { const k = j * NX + i; if (!zeeCel(k) && (zeeCel(k + 2) || zeeCel(k - 2) || zeeCel(k + 2 * NX) || zeeCel(k - 2 * NX))) KUST.push([X0 + i * STAP, Z0 + j * STAP]); }
const JAAR = ['groei', 'oogst', 'droog', 'zaai', 'regen', 'bloei'];
/* wie de geluiden opnam: bij de uitleg, onder 'Met dank aan' (verplicht bij CC BY) */
{ const m = document.getElementById('makers')?.content; if (m && !m.querySelector('.klanken')) { const p = document.createElement('p'); p.className = 'klein klanken'; p.append('Geluid: '); OPNAMES.forEach((o, i) => { const a = document.createElement('a'); a.href = o.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = o.wat.toLowerCase().replace(/,$/, ''); p.append(i ? ', ' : '', a, o.maker ? ` (${o.maker}, ${o.licentie})` : ` ${o.licentie.replace(/\.$/, '')}`); }); p.append('.'); m.append(p); } }
export function maakGeluid() {
  const G = maak({ map: './kern/geluid/' }); G.wereld({ hoogte, kust: KUST }); let uit = false, T0 = 0, golfT = null, bijT = 0, flits = 0, film = null, filmT = 0, oog = null, zwaarT = -9;
  const p = (x, z, h = 1) => ({ x, y: Math.max(0, hoogte(x, z)) + h, z }), bij = d => oog ? { x: oog.x + Math.sin(d * 7) * d * .8, y: oog.y, z: oog.z + Math.cos(d * 7) * d * .8 } : null;
  /* mensen die hakken of graven: af en toe een slag, op de plek waar je ze ziet */
  const slag = new Map(); function werk(R, t) { if (R.fase !== 'uitvoeren') return; for (const [nr, w] of R.wie.entries()) { if (w.doet !== 'hakken') continue; const v = slag.get(w) ?? 0; if (t < v) continue; slag.set(w, t + 1.5 + Math.random() * .5); G.klank((w.haal || w.last) === 'twijg' ? 'twijg' : 'bijl', { ...p(w.x, w.z), wie: w.naam ?? nr }); } }
  const stem = maakStemmen((pak, i, o) => G.spraak(pak, i, o), hoogte, Math.random, { toonZin: (w, tekst, duur) => uit_.bijZin?.(w, tekst, duur) });   // bijZin geeft false als er nu geen ballon bij kan
  /* de film van de aankomst: drie zinnen, elk op zijn ogenblik (tijden van landing.js) */
  const FILMZIN = L => [['land', L.TIJD.VAREN - 22, 'schipOp'], ['strand', L.RIT[0].aan + 3, 'sloepOp'], ['schipweg', L.TIJD.ANKEROP + 7, null]]; let filmZ = null; function filmstem(A) { const was = filmZ; filmZ = A.t; if (was == null || A.t < was || A.t - was > 3) return; for (const [id, q, waar] of FILMZIN(A.L)) if (was < q && A.t >= q) { const o = waar ? A.L[waar](A.t) : KERN.C; stem.film(id, { x: o.x, y: 2, z: o.z }); } }
  /* wie bij het vuur hurkt, legt hout bij en port: om de paar tellen een houtje of een twijg, en het vuur leeft even op */
  const NACHT = 1.3; let stook = 0, gloed = -99, oudeDag = null, nachtT = -99, bal = null; // NACHT = zoveel seconden klinkt de oude avond nog na; dan is het beeld donker (DONKER in beeld.js)
  function stoken(R, t) { if (t - nachtT < NACHT + .8) return; const w = R.wie.find(q => q.bezig === 'vuur' && q.stil && !(q.aan <= 0)); if (!w || !R.vuur) return; if (t < stook && stook - t < 9) return; stook = t + 3.5 + Math.random() * 4.5; gloed = t; G.klank(Math.random() < .55 ? 'hout' : 'twijg', { ...p(R.vuur.x, R.vuur.z, .3), v: .6, wie: w.naam }); }
  /* een sneeuwbal die aankomt; een spel dat halverwege stopt, maakt geen geluid */
  function sneeuw(R, t) { const b = R.samen?.bal; if (b) bal = { x: b.x, y: b.y, z: b.z, t0: bal?.t0 ?? t }; else if (bal) { if (t - bal.t0 > .3 && t - bal.t0 < 2) G.klank('sneeuwbal', bal); bal = null; } }
  /* de nacht tussen twee seizoenen: het spel telt al bij het nieuwe seizoen, maar tot het donker is, hoor je nog de oude avond */
  function dagNu(R, D, t) { if (!D) return null; if (oudeDag && oudeDag.fase === 'avond' && R.fase === 'plannen' && R.sz !== oudeDag.sz) nachtT = t; /* R.sz: beeld.dag loopt één beeld achter */ if (oudeDag && t - nachtT < NACHT && t >= nachtT) { oudeDag.fase = R.fase; return oudeDag.D; } oudeDag = { D, fase: R.fase, sz: R.sz }; return D; }
  /* welke muziek past hierbij (kern/js/muziekregel.js). Wisselt hoogstens om de 25 tellen; enkel de storm mag plots */
  let lied = null, liedT = -99; function muziek(R, K, film, D, t) {
    const f = R.fase, dag = f === 'uitvoeren', n = film || f === 'aankomst' ? 'zee' : f === 'storm' ? 'storm' : f === 'dagmars' || f === 'kiezen' ? 'tocht' : f === 'raad' ? 'raad' : f === 'einde' ? R.keuze === 'kamp' ? 'raad' : 'afscheid' : f === 'avond' || t - nachtT < NACHT || D && dag && D.uur > D.onder - .3 ? 'vuur' : f === 'plannen' || D && D.uur < D.op + 1 ? 'ochtend'
      : K.volg?.rol === 'verken' ? 'tocht' : Math.hypot(K.x - STRAND.x, K.z - STRAND.z) < 30 ? 'zee' : R.sz === 4 ? 'winter' : 'werk';
    if (n !== lied && (lied == null || n === 'storm' || lied === 'storm' || t - liedT > 25 || t < liedT)) { lied = n; liedT = t; } return lied; }
  function bronnen(R, storm, K, film) {
    const vuur = R.fase !== 'aankomst' && R.fase !== 'dagmars' && R.fase !== 'kiezen' && R.vuur; G.bron('zee', { soort: 'zee', ...(film ? { x: K.x, y: 0, z: K.z } : p(STRAND.x, STRAND.z, 0)), v: 1 });
    BRONNEN.forEach((b, i) => { if (i === 2) G.bron('beek', { soort: 'beek', ...p(b.x, b.z, .3), v: R.sz === 2 ? .35 : R.sz === 4 || R.sz === 5 ? 1 : .7, stroom: R.sz === 4 ? .9 : .45 }); });
    G.bron('vuur', vuur ? { soort: 'vuur', ...p(R.vuur.x, R.vuur.z, .5), v: (R.hout > 0 ? .8 : .3) + .4 * Math.exp(-Math.max(0, T0 - gloed) / 2.5) } : null);
    { const L = vuur ? winterVuren(R).filter(q => q.brandt) : [], q = L.sort((a, b) => Math.hypot(a.x - K.x, a.z - K.z) - Math.hypot(b.x - K.x, b.z - K.z))[0]; G.bron('vuur2', q ? { soort: 'vuur', ...p(q.x, q.z, .3), v: .35 } : null); }
    const g = R.geiten?.[0], w = R.plannen.find(q => q.soort === 'weide' && q.klaar != null && !q.vernield)?.vorm; G.bron('wei', w || g ? { soort: 'wei', ...p((w || g).x, (w || g).z), v: .7, onrust: storm * .8 } : null);
    const z = R.plannen.find(q => q.soort === 'afdak' && q.klaar != null && !q.vernield)?.vorm; G.bron('zeil', z ? { soort: 'zeil', ...p(z.x, z.z, 1.5) } : null); G.bron('tent', z ? { soort: 'tent', ...p(z.x, z.z, 1.5) } : null);
  }
  /* bijZin = (wie, tekst, duur) => ... : het scherm toont een ballon bij wie iets vond (ronde/js/scherm.js) */
  const uit_ = {
    bijZin: null, G, stem, start() { if (!uit) G.start(); }, aan(v) { uit = !v; if (v) G.start(); G.volume(v ? 1 : 0); },
    krak(zwaar) { zwaarT = T0; G.klank('kraak', bij(14)); if (zwaar) G.klank('val', { ...bij(14), over: 1.6 }); },
    tik(d, hout, q) { if (q) return void G.klank(q.mat === 'steen' ? 'stenen' : q.mat === 'riet' || q.mat === 'gras' ? 'riet' : q.mat === 'twijg' || q.mat === 'tak' && !q.paal ? 'twijg' : q.paal || q.mat === 'balk' || q.mat === 'knot' ? 'paal' : 'hout', { x: q.x, y: q.y, z: q.z, v: .8 }); G.klank('hout', { v: hout ? .5 : .7 }); },
    toon(l = [392, 523, 659]) { const ac = G.context; if (!ac || uit || !G.speelt) return; l.forEach((f, i) => { const n = ac.currentTime + i * .13, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.05, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + 1.1); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + 1.2); }); },
    stap(K, t, regen, storm, R, beeld) {
      T0 = t; if (!R || !G.speelt) return; const c = oog = beeld.cam.position, e = beeld.cam.matrixWorld.elements; { const q = beeld.film ? KERN.C : K; G.blik({ cam: c, punt: { x: q.x, y: Math.max(0, hoogte(q.x, q.z)) + 1.5 + (q.hoog || 0), z: q.z }, rechts: [e[0], e[2]], volg: K.volg ? K.volg.naam ?? R.wie.indexOf(K.volg) : null }); }
      const zee = KERN.U?.uTijd?.value ?? t; if (golfT == null || zee - golfT > 2 || zee < golfT) golfT = zee; if (Math.hypot(c.x - STRAND.x, c.z - STRAND.z) < 130) for (const [, x, z, v] of golfslag(golfT, zee)) G.golf({ x, z, v }); golfT = zee;
      if (R.fase === 'storm') { while (flits < SLAGEN.length && R.st > SLAGEN[flits].st) { const s = SLAGEN[flits++]; if (R.st - s.st < 1) G.donder(s.afst, { pan: Math.max(-.6, Math.min(.6, s.draai / 30)) }); } } else flits = 0;
      /* de film van de aankomst heeft zijn eigen ogenblikken: riemen, kiel op het zand, plons */
      const A = beeld.film, film_ = !!A; if (A) { if (film !== A.nr) { film = A.nr; filmT = A.t; } for (const [q, soort, x, z] of A.L.gebeurtenissen) if (q > filmT && q <= A.t) G.klank(soort, { x, y: .3, z }); filmT = A.t; }
      const D = dagNu(R, beeld.dag, t); if (A) filmstem(A); else { filmZ = null; stem.stap(R, t, c, beeld.weer); } werk(R, t); stoken(R, t); sneeuw(R, t); if (t - bijT < .3 && t > bijT) return; bijT = t; const w = beeld.weer ?? {}; bronnen(R, storm, film_ ? KERN.C : K, film_);
      const sz = D?.sz ?? R.sz; G.niveau(KERN.lod?.toestel ?? KERN.kwal); G.zet({ thema: beeld.muziekthema ?? muziek(R, K, film_, D, t), seizoen: JAAR[sz], naar: JAAR[(sz + 1) % 6], t: (D ? D.dag : Math.min(1, R.t || 0)) * .5, uur: D && !A ? D.uur : w.avond ? 20.3 : A ? 7 : 9 + 8 * ((R.t * 8) % 1), op: A ? 6 : D?.op, onder: D?.onder, wind: w.wind ?? storm, regen: w.regen ?? (regen ? .5 : 0), sneeuw: w.sneeuw ?? 0, bos: .5 });
    },
  }; return uit_;
}
