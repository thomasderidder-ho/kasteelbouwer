/* Jaar 1: wanneer je iemand hoort. De regels (ronde/js/gezin.js, klink) zeggen wie wanneer praat, lacht, roept of neuriet; hier wordt gekozen wat daarvan te horen is.
   Thomas, 24-12-2026: "Stemmen zeer goed. Vermijd wel te veel herhaling, dus niet te veel spraak en wel een grote database."
   1 Ieder zijn eigen stem: bewoner 0 tot 11 en kind 12 tot 16 hebben elk hun eigen opnames (stemlijst.js).
   2 Vooral stilte: er spreekt nooit meer dan één iemand, en na elk gesprekje blijft het een tijd stil (rust). Soms antwoordt de ander nog.
   3 Geheugen: wat je hoorde, komt pas na HERHAAL minuten terug, ook als het spel intussen opnieuw geopend is. Is er niets nieuws over, dan blijft het stil.
   4 Bij het seizoen: elke bewoner heeft zinnen die enkel in één seizoen klinken. */
import { PAK } from '../stemlijst.js';
/* HELEMAAL UIT: zet dit op false, dan zwijgt iedereen en wordt er niets geladen */
export const STEMMEN_AAN = true;
export const HERHAAL = { eigen: 25, zin: 10 };   // minuten: dezelfde opname; dezelfde zin door iemand anders
/* ver = tot hoeveel meter van de camera; rust = zoveel seconden stilte erna, van tot; luid = LUFS vlakbij (vuur is -29); half = afstand (m) waarop het half zo sterk is;
   moet = mag bij uitzondering vroeger terugkomen (minuten), want een kreet hoort bij wat je ziet. Afstanden en tijden: eigen keuze, op het gehoor bij te stellen */
export const STEM = {
  praat:  { ver: 22, rust: [22, 60],  luid: -23, half: 11 },            // twee mensen aan de praat
  vertel: { ver: 26, rust: [9, 20],   luid: -22, half: 14 },            // 's avonds: één verteller, de kring luistert
  raad:   { ver: 26, rust: [8, 20],   luid: -22, half: 14 },            // op de raad en bij het einde
  spel:   { ver: 40, rust: [18, 45],  luid: -23, half: 17 },            // kinderen onder elkaar
  lach:   { ver: 30, rust: [25, 60],  luid: -26, half: 13 },
  groet:  { ver: 26, rust: [25, 60],  luid: -23, half: 13, moet: 4 },   // iemand komt geladen thuis
  roep:   { ver: 60, rust: [12, 25],  luid: -20, half: 34, moet: 3 },   // een bouwwerk is af, de verkenners komen terug
  schrik: { ver: 60, rust: [5, 12],   luid: -19, half: 34, moet: 2 },   // de storm begint
  neurie: { ver: 14, rust: [80, 170], luid: -30, half: 6 },             // alleen aan het werk of met een klusje bij het vuur
};
const ANTWOORD = { praat: .55, raad: .5, spel: .35 }, JAAR = ['groei', 'oogst', 'droog', 'zaai', 'regen', 'bloei'];
/* wie geen eigen geneurie heeft, leent het van iemand met een gelijkende stem, iets hoger of lager */
const NEURIE = { 3: [0, 1.05], 6: [2, 1.04], 8: [10, .95], 4: [7, .95], 5: [11, 1.05], 9: [11, .94] };
/* per bewoner en per soort: [pak, nummer, seizoen, duur, zin] */
const VAN = {}; for (const p in PAK) PAK[p].forEach(([wie, soort, , , duur, zin, sz], i) => ((VAN[wie] ??= {})[soort] ??= []).push({ id: p + '.' + i, p, i, sz: sz || '', duur, zin }));
const LADE = 'kasteel-stemmen-gehoord';

/* zeg(pak, nummer, plek) laat een opname horen; nu = minuten op de echte klok; bewaar = waar het geheugen blijft (localStorage), of null */
export function maakStemmen(zeg, hoogte, kies = Math.random, { nu = () => Date.now() / 6e4, bewaar = globalThis.localStorage, aan = STEMMEN_AAN } = {}) {
  let opname = {}, zinnen = {}, los = 0, stil = 0, antwoord = null, vuil = 0; const vrij = {}, gehoord = [];   // gehoord: voor tests en de proefpagina
  try { const d = JSON.parse(bewaar?.getItem(LADE) ?? '{}'), t = nu(); for (const k in d.o) if (d.o[k] <= t && t - d.o[k] < HERHAAL.eigen) opname[k] = d.o[k]; for (const k in d.z) if (d.z[k] <= t && t - d.z[k] < HERHAAL.zin) zinnen[k] = d.z[k]; } catch { /* geen geheugen: dan begint het gewoon opnieuw */ }
  const bewaarNu = t => { vuil = t; for (const k in opname) if (t - opname[k] > HERHAAL.eigen) delete opname[k]; for (const k in zinnen) if (t - zinnen[k] > HERHAAL.zin) delete zinnen[k]; try { bewaar?.setItem(LADE, JSON.stringify({ o: opname, z: zinnen })); } catch { /* vol of verboden */ } };
  const tussen = ([a, b]) => a + (b - a) * kies();
  function zoek(wie, soort, sz, duur) {
    const [bron, toon] = soort === 'neurie' && !VAN[wie]?.neurie ? NEURIE[wie] ?? [] : [wie, 1], t = nu(), S = STEM[soort], A = (VAN[bron]?.[soort] ?? []).filter(q => !q.sz || q.sz === sz); if (!A.length) return null;
    const sinds = q => Math.min((t - (opname[q.id] ?? -1e9)) / HERHAAL.eigen, soort === 'neurie' ? 9 : (t - (zinnen[q.zin] ?? -1e9)) / HERHAAL.zin); let L = A.filter(q => sinds(q) >= 1);
    if (!L.length && S.moet) { const oud = A.reduce((a, b) => sinds(a) > sinds(b) ? a : b); if (t - (opname[oud.id] ?? -1e9) >= S.moet) L = [oud]; }
    /* liefst iets dat even lang duurt als de mond beweegt, en liefst een zin van dit seizoen */
    const past = L.filter(q => q.duur <= (duur || 3) + 1.5); if (past.length) L = past; const eigen = L.filter(q => q.sz); if (eigen.length && kies() < .4) L = eigen; return L.length ? { ...L[Math.floor(kies() * L.length)], toon } : null;
  }
  return { gehoord, stap(R, t, oog) {
    const l = R.samen?.stem; if (!l?.length) return; if (!aan) { l.length = 0; return; } if (t < los - 60) { los = stil = 0; antwoord = null; for (const k in vrij) delete vrij[k]; }   // de klok is teruggezet: een nieuw spel
    for (const m of l.splice(0).sort((a, b) => !!STEM[b.soort]?.moet - !!STEM[a.soort]?.moet)) {
      const S = STEM[m.soort]; if (!S || t < los || t < (vrij[m.soort] ?? 0)) continue; const terug = antwoord && t < antwoord.tot && m.soort === antwoord.soort && m.wie !== antwoord.wie && Math.hypot(m.w.x - antwoord.x, m.w.z - antwoord.z) < 7; if (!S.moet && t < stil && !terug) continue;
      const y = Math.max(0, hoogte(m.w.x, m.w.z)) + (m.wie < 12 ? 1.5 : 1.1), ver = Math.hypot(m.w.x - oog.x, y - oog.y, m.w.z - oog.z); if (ver > S.ver) continue;
      const q = zoek(m.wie, m.soort === 'vertel' && m.duur < 3 ? 'praat' : m.soort, JAAR[R.sz], m.duur); if (!q) continue;   // wie op een verhaal antwoordt, zegt iets korts
      const T = nu(); opname[q.id] = T; if (m.soort !== 'neurie') zinnen[q.zin] = T; if (T - vuil > .15) bewaarNu(T);
      const eind = t + q.duur / q.toon, rust = tussen(S.rust); los = eind + .35; stil = eind + rust; if (S.moet || m.soort === 'lach' || m.soort === 'neurie') vrij[m.soort] = stil; if (S.moet) stil = Math.min(stil, eind + 9);
      antwoord = !terug && kies() < (ANTWOORD[m.soort] ?? 0) ? { soort: m.soort, wie: m.wie, x: m.w.x, z: m.w.z, tot: eind + 6 } : null;
      gehoord.push({ t, soort: m.soort, wie: m.wie, id: q.id, zin: q.zin, sz: q.sz, duur: q.duur, ver, terug: !!terug }); if (gehoord.length > 400) gehoord.shift();
      zeg(q.p, q.i, { x: m.w.x, y, z: m.w.z, v: 10 ** ((S.luid + 21) / 20), half: S.half, toon: q.toon, wie: m.wie });
    }
  } };
}
