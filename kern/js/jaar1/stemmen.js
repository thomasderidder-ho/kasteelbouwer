/* Jaar 1: wanneer je iemand hoort. De regels (ronde/js/gezin.js, klink) zeggen wie wanneer praat, lacht, roept of neuriet; hier wordt gekozen wat daarvan te horen is.
   Thomas, 24-12-2026: "Stemmen zeer goed. Vermijd wel te veel herhaling, dus niet te veel spraak en wel een grote database."
   1 Ieder zijn eigen stem: bewoner 0 tot 11 en kind 12 tot 16 hebben elk hun eigen opnames (stemlijst.js).
   2 Vooral stilte: er spreekt nooit meer dan één iemand, en na elk gesprekje blijft het een tijd stil (rust). Soms antwoordt de ander nog.
   3 Geheugen: wat je hoorde, komt pas na HERHAAL minuten terug, ook als het spel intussen opnieuw geopend is. Is er niets nieuws over, dan blijft het stil.
   4 Bij het seizoen: elke bewoner heeft zinnen die enkel in één seizoen klinken.
   5 Sleutelmomenten gaan voor: wie iets ontdekt of meemaakt, zegt een zin die enkel daar klinkt (momentzinnen.js, momenten.js). Zolang een zin niet opgenomen is, gebeurt er niets.
   6 Het klopt: een zin die iets beweert, klinkt enkel als het waar is (klopt.js). Wie iets vindt, krijgt een tekstballon (toonZin). Een opname die als een uitroep klinkt (TOON boven HEVIG) blijft voor de storm, het vellen, en enkele mijlpalen (FEL).
   7 Het gezicht past erbij: wie een sleutelmoment uitspreekt, krijgt w.stem = { tot, praat, blij, schrik, zorg }; beeld.js leest dat voor mond, mimiek en gebaar. */
import { PAK } from '../stemlijst.js';
import { maakMomenten, FEL, GEVOEL } from './momenten.js';
import { TEKST, TOON } from '../stemtekst.js';
import { klopt, HEVIG } from './klopt.js';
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
  roep:   { ver: 60, rust: [12, 25],  luid: -20, half: 34, moet: 12 },  // een hut is af, de verkenners komen terug
  schrik: { ver: 60, rust: [5, 12],   luid: -19, half: 34, moet: 2 },   // de storm begint
  moment: { ver: 45, rust: [22, 45],  luid: -21, half: 24 },            // een sleutelmoment; wie roept, klinkt zoals bij schrik
  neurie: { ver: 14, rust: [80, 170], luid: -30, half: 6 },             // alleen aan het werk of met een klusje bij het vuur
};
const ANTWOORD = { praat: .55, raad: .5, spel: .35 }, JAAR = ['groei', 'oogst', 'droog', 'zaai', 'regen', 'bloei'];
/* wie geen eigen geneurie heeft, leent het van iemand met een gelijkende stem, iets hoger of lager */
const NEURIE = { 3: [0, 1.05], 6: [2, 1.04], 8: [10, .95], 4: [7, .95], 5: [11, 1.05], 9: [11, .94] };
/* per bewoner en per soort: [pak, nummer, seizoen, duur, zin] */
const VAN = {}; for (const p in PAK) PAK[p].forEach(([wie, soort, , , duur, zin, sz], i) => ((VAN[wie] ??= {})[soort] ??= []).push({ id: p + '.' + i, p, i, sz: sz || '', duur, zin, tekst: TEKST[zin], hevig: (TOON[p]?.[i] ?? 1) > HEVIG, toonhoogte: TOON[p]?.[i] ?? 1 }));
const LADE = 'kasteel-stemmen-gehoord', KEER = 'kasteel-stemmen-momenten';

/* zeg(pak, nummer, plek) laat een opname horen; nu = minuten op de echte klok; bewaar = waar het geheugen blijft (localStorage), of null */
export function maakStemmen(zeg, hoogte, kies = Math.random, { nu = () => Date.now() / 6e4, bewaar = globalThis.localStorage, aan = STEMMEN_AAN, toonZin = () => {} } = {}) {
  const M = maakMomenten(); let keer = {}, opname = {}, zinnen = {}, los = 0, stil = 0, antwoord = null, vuil = 0; const vrij = {}, gehoord = [];   // gehoord: voor tests en de proefpagina
  try { const d = JSON.parse(bewaar?.getItem(LADE) ?? '{}'), t = nu(); for (const k in d.o) if (d.o[k] <= t && t - d.o[k] < HERHAAL.eigen) opname[k] = d.o[k]; for (const k in d.z) if (d.z[k] <= t && t - d.z[k] < HERHAAL.zin) zinnen[k] = d.z[k]; } catch { /* geen geheugen: dan begint het gewoon opnieuw */ }
  try { keer = JSON.parse(bewaar?.getItem(KEER) ?? '{}') || {}; } catch { /* idem */ }
  const bewaarNu = t => { vuil = t; for (const k in opname) if (t - opname[k] > HERHAAL.eigen) delete opname[k]; for (const k in zinnen) if (t - zinnen[k] > HERHAAL.zin) delete zinnen[k]; try { bewaar?.setItem(LADE, JSON.stringify({ o: opname, z: zinnen })); } catch { /* vol of verboden */ } };
  const tussen = ([a, b]) => a + (b - a) * kies();
  function zoek(wie, soort, sz, duur, R, w, waarom) {
    const [bron, toon] = soort === 'neurie' && !VAN[wie]?.neurie ? NEURIE[wie] ?? [] : [wie, 1], t = nu(), S = STEM[soort], A = (VAN[bron]?.[soort] ?? []).filter(q => (!q.sz || q.sz === sz) && (soort === 'neurie' || soort === 'lach' || (soort === 'schrik' ? R.fase === 'storm' : (!q.hevig || waarom === 'dak') && klopt(q.tekst, soort, R, w, waarom)))); if (!A.length) return null;
    const sinds = q => Math.min((t - (opname[q.id] ?? -1e9)) / HERHAAL.eigen, soort === 'neurie' ? 9 : (t - (zinnen[q.zin] ?? -1e9)) / HERHAAL.zin); let L = A.filter(q => sinds(q) >= 1);
    if (!L.length && S.moet) { const oud = A.reduce((a, b) => sinds(a) > sinds(b) ? a : b); if (t - (opname[oud.id] ?? -1e9) >= S.moet) L = [oud]; }
    /* liefst iets dat even lang duurt als de mond beweegt, en liefst een zin van dit seizoen */
    const past = L.filter(q => q.duur <= (duur || 3) + 1.5); if (past.length) L = past; const eigen = L.filter(q => q.sz); if (eigen.length && kies() < .4) L = eigen; return L.length ? { ...L[Math.floor(kies() * L.length)], toon } : null;
  }
  /* mond, mimiek en gebaar tijdens een sleutelmoment of een uitroep: hoe hoger de stem, hoe sterker */
  function drukUit(w, t, q, id) { const k = Math.max(.35, Math.min(1, (q.toonhoogte - .7) / 1.1)), g = GEVOEL; w.stem = { van: t, tot: t + q.duur, praat: 1 + .6 * k, blij: g.blij.has(id) ? .35 + .4 * k : 0, schrik: g.schrik.has(id) ? .5 + .4 * k : 0, zorg: g.zorg.has(id) ? .45 + .3 * k : 0 }; }
  /* waarom wordt er geroepen? Het laatste dat gebeurde: iets kwam af, of de verkenners kwamen eraan */
  let af = null, tocht = null, reden = null, redenT = -99; function kijkWaarom(R, t) {
    const L = (R.plannen ?? []).filter(p => p.klaar != null && !p.vernield), nieuw = af ? L.filter(p => !af.has(p)) : []; af = new Set(L); if (nieuw.length) { reden = nieuw.some(p => p.soort === 'hut') ? 'dak' : 'klaar'; redenT = t; }
    const terug = R.tocht?.fase === 'terug'; if (!terug) tocht = null; else if (R.tocht !== tocht && R.vuur && Math.hypot(R.wie[11].x - R.vuur.x, R.wie[11].z - R.vuur.z) < 26) { tocht = R.tocht; reden = 'thuis'; redenT = t; } }
  const waarvoor = (m, t) => m.soort !== 'roep' || t - redenT > 25 ? null : reden === 'thuis' && m.wie === 11 ? 'zelf' : reden === 'klaar' && m.wie < 12 ? null : reden;   // een gewoon bouwwerk: enkel een kind dat komt kijken roept
  /* een sleutelmoment: van wie er iets over te zeggen heeft en dichtbij genoeg is, de zin die het langst niet klonk. Geeft true als er iemand sprak */
  function moment(R, t, oog) {
    for (const m of M.open(R, t)) {
      const S = m.hard ? STEM.schrik : STEM.moment, L = []; for (const { wie, w } of m.wie) { const A = VAN[wie]?.['!' + m.id]; if (!A) continue; const y = Math.max(0, hoogte(w.x, w.z)) + (wie < 12 ? 1.5 : 1.1), ver = Math.hypot(w.x - oog.x, y - oog.y, w.z - oog.z); if (ver <= S.ver) for (const q of A) if ((m.fel || !q.hevig) && (!m.enkel || q.tekst.includes(m.enkel))) L.push({ q, wie, w, y, ver }); }
      if (!L.length) continue; L.sort((a, b) => (keer[a.q.id] ?? 0) - (keer[b.q.id] ?? 0) || a.ver - b.ver); const { q, wie, w, y, ver } = L[0]; if (m.tekst && toonZin(w, m.tekst, q.duur) === false) continue; /* geen plaats voor de ballon: dan ook geen zin */ M.klaar(m); keer[q.id] = +nu().toFixed(1); try { bewaar?.setItem(KEER, JSON.stringify(keer)); } catch { /* vol of verboden */ }
      const eind = t + q.duur; m.na?.(); drukUit(w, t, q, m.id); los = eind + .35; stil = Math.max(stil, eind + tussen(S.rust)); antwoord = null; M.rust(eind + (m.hard || R.fase === 'storm' ? 1 : 7)); for (const k of ['roep', 'schrik', 'groet', 'lach', 'neurie']) vrij[k] = Math.max(vrij[k] ?? 0, eind + 12);
      gehoord.push({ t, soort: 'moment', moment: m.id, wie, id: q.id, zin: q.zin, sz: '', duur: q.duur, ver, tekst: m.tekst }); if (gehoord.length > 400) gehoord.shift(); zeg(q.p, q.i, { x: w.x, y, z: w.z, v: 10 ** ((S.luid + 21) / 20), half: S.half, toon: 1, wie }); return true;
    } return false;
  }
  return { gehoord, momenten: M,
    /* de film van de aankomst: er zijn nog geen bewoners, dus plek = waar de stem vandaan komt. id = naam van het moment */
    film(id, plek) { if (!aan) return; const L = []; for (const wie in VAN) for (const q of VAN[wie]['!' + id] ?? []) L.push({ q, wie: +wie }); if (!L.length) return; L.sort((a, b) => (keer[a.q.id] ?? 0) - (keer[b.q.id] ?? 0) || kies() - .5); const { q, wie } = L[0]; keer[q.id] = +nu().toFixed(1); try { bewaar?.setItem(KEER, JSON.stringify(keer)); } catch { /* idem */ } gehoord.push({ t: 0, soort: 'moment', moment: id, wie, id: q.id, zin: q.zin, sz: '', duur: q.duur, ver: 0 }); zeg(q.p, q.i, { ...plek, v: 10 ** ((STEM.schrik.luid + 21) / 20), half: STEM.schrik.half, toon: 1, wie }); },
    stap(R, t, oog, weer) {
    const l = R.samen?.stem ?? []; if (!aan) { l.length = 0; return; } M.stap(R, t, weer); kijkWaarom(R, t); if (t >= los || t < los - 60) moment(R, t, oog); if (!l.length) return; if (t < los - 60) { los = stil = 0; antwoord = null; for (const k in vrij) delete vrij[k]; }   // de klok is teruggezet: een nieuw spel
    for (const m of l.splice(0).sort((a, b) => !!STEM[b.soort]?.moet - !!STEM[a.soort]?.moet)) {
      const S = STEM[m.soort]; if (!S || t < los || t < (vrij[m.soort] ?? 0)) continue; const terug = antwoord && t < antwoord.tot && m.soort === antwoord.soort && m.wie !== antwoord.wie && Math.hypot(m.w.x - antwoord.x, m.w.z - antwoord.z) < 7; if (!S.moet && t < stil && !terug) continue;
      const y = Math.max(0, hoogte(m.w.x, m.w.z)) + (m.wie < 12 ? 1.5 : 1.1), ver = Math.hypot(m.w.x - oog.x, y - oog.y, m.w.z - oog.z); if (ver > S.ver) continue;
      const q = zoek(m.wie, m.soort === 'vertel' && m.duur < 3 ? 'praat' : m.soort, JAAR[R.sz], m.duur, R, m.w, waarvoor(m, t)); if (!q) continue;   // wie op een verhaal antwoordt, zegt iets korts
      const T = nu(); opname[q.id] = T; if (m.soort !== 'neurie') zinnen[q.zin] = T; if (T - vuil > .15) bewaarNu(T);
      const eind = t + q.duur / q.toon, rust = tussen(S.rust); los = eind + .35; stil = eind + rust; if (S.moet || m.soort === 'lach' || m.soort === 'neurie') vrij[m.soort] = stil; if (S.moet) stil = Math.min(stil, eind + 9);
      antwoord = !terug && kies() < (ANTWOORD[m.soort] ?? 0) ? { soort: m.soort, wie: m.wie, x: m.w.x, z: m.w.z, tot: eind + 6 } : null;
      gehoord.push({ t, soort: m.soort, wie: m.wie, id: q.id, zin: q.zin, sz: q.sz, duur: q.duur, ver, terug: !!terug, waarom: waarvoor(m, t) }); if (S.moet) drukUit(m.w, t, q, m.soort === 'schrik' ? 'storm' : m.soort === 'roep' ? 'hut' : ''); if (gehoord.length > 400) gehoord.shift();
      zeg(q.p, q.i, { x: m.w.x, y, z: m.w.z, v: 10 ** ((S.luid + 21) / 20), half: S.half, toon: q.toon, wie: m.wie });
    }
  } };
}
