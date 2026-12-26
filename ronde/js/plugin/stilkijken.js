/* Plugin "stil kijken": wat wind en regenwater met een plek doen, staat er pas in woorden als je het gezien hebt. Meteen bouwen mag altijd.
   Het beeld zelf zit in kern/js/stilvlaag.js en kern/js/jaar1/stilkijk.js; kiesplek.js zorgt dat er bij de voorgestelde plekken een goede zit.
   Eerst een reeks om te vergelijken: 0 = gewoon spel, enkel meten; 1 = met stil kijken. Na de reeks staat de plugin vanzelf uit. */
import { vorige, volgendeBeurt, maakMeting } from './spelmeting.js';
export const REEKS = [0, 1, 0, 1];
const SOORT = ['afdak', 'hut'], WIND = 'In de wind', klein = (t, i) => i ? t[0].toLowerCase() + t.slice(1) : t;

export default { async start(m) {
  const beurt = m.speler ? volgendeBeurt(await vorige(m), Date.now()) : -1 /* ?plugin=stilkijken zonder speler: altijd met, zonder meten */;
  if (beurt >= REEKS.length) return { alleenMeten: true };
  const met = beurt < 0 || !!REEKS[beurt], meting = beurt < 0 ? null : maakMeting(m, beurt, met ? 'met' : 'gewoon');
  let spel = null, ooit = false; const L = []; // L: de plekken die de speler al bekeken heeft
  /* wie een zeil verhangt, zoekt al een betere plek: daar blijft alles zoals het was */
  const telt = g => SOORT.includes(g?.soort) && !spel?.R.plannen.some(p => p.los), gezien = g => L.find(q => q.soort === g.soort && Math.hypot(q.x - g.x, q.z - g.z) < 1);
  const zichtbaar = (w, g) => { const q = gezien(g); return w.filter(t => t === WIND ? q?.wind : q?.nat); };
  const meet = !meting ? {} : { dicht() { meting.bewaar(); }, geplaatst(g, s) { if (!telt(g)) return; const p = s.plek(g.soort, g.x, g.z); meting.geplaatst({ seizoen: s.R.nu, wind: g.soort === 'afdak' && p.wind, water: p.water, gezien: !!gezien(g)?.nat }); } };
  const stap = (proef, dt, s) => { spel = s; if (!s.R) return; const g = telt(proef) ? proef : null; if (meting && document.getElementById('voor')?.hidden !== false /* op het startscherm telt niets */) meting.stap(dt, g, s.id, s.R.nu); return g; };
  if (!met) return { alleenMeten: true, ...meet, stap(...a) { stap(...a); } };
  return { ...meet,
    stap(proef, dt, s) {
      const g = stap(proef, dt, s), kan = g?.mag, z = s.beeld.stilkijk?.stap(kan ? { R: s.R, soort: g.soort, x: g.x, z: g.z } : null, dt, s.beeld.K.afst); if (!kan || !z) return;
      let q = gezien(g); if (!q) L.push(q = { soort: g.soort, x: g.x, z: g.z });
      if (z.zagWind && !q.wind || z.zagNat && !q.nat) { q.wind ||= z.zagWind; q.nat ||= z.zagNat; if (q.nat) ooit = true; s.ververs(); }
    },
    woorden: (w, g) => telt(g) ? zichtbaar(w, g) : w,
    plekken: (P, g) => !telt(g) || !spel ? P : P.map(q => { const p = { soort: g.soort, x: q.x, z: q.z }, w = zichtbaar(spel.plek(g.soort, q.x, q.z).woorden, p); return w.length ? { ...q, tekst: [...w, q.tekst].map(klein).join(', '), let: true } : { ...q, open: !gezien(p)?.nat }; }),
    kop: (l, g) => telt(g) && g.mag && !gezien(g)?.nat ? [`${g.naam}: hier kan het`] : l,
    zinnen: (l, g) => telt(g) && g.mag && !ooit ? ['Hou even stil en kijk wat hier gebeurt.'] : l,
  };
} };
