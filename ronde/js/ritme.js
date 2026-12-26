// Het ritme van een seizoen: wat vraagt iets van de speler, wat mag, en wat gaat vanzelf.
//   zelf doen   : het plan, en daarna hoogstens MOMENTEN keer een vraag. De tijd staat stil tot er een antwoord is (R.wacht).
//   uitnodiging : een teken in de wereld, nooit twee tegelijk, met rust ertussen. Niets missen, niets verliezen.
//   vanzelf     : al de rest. Geen melding, wel een regel in het dagboek.
// Zuivere regels: scherm.js toont ze. Wie deze regels niet aanroept (de proefspelers), speelt zonder vragen.
import * as Q from './jaar.js';
import { SOORTEN } from './kamp.js';
import { hoogte, inBeek } from './land.js';
import { VINDEN } from './vinden.js';
import { vraagOver, vraagWaterVer, neemtOver } from './overname.js';
import { SOORT, kiesPlant } from './planten.js';

export const MOMENTEN = 2, UITNODIGINGEN = 3; // hoogstens zoveel per seizoen
const TUSSEN = .2, STIL = 22, DUUR = 35;      // tussen twee vragen (deel van het seizoen); rust voor een uitnodiging en hoe lang ze blijft (seconden kijktijd)

export function beginRitme(R) { R.ritme = { nu: R.nu, n: 0, t: -1, gehad: [], zelf: !!(R.tochtDoel || R.tochtPlan || R.meehelp), uit: null, uitN: 0, stil: STIL * .6 }; R.wacht = null; R.red = null; } // vlak voor Q.begin
const ritme = R => { if (R.ritme?.nu !== R.nu) { const n = R.wacht; beginRitme(R); R.wacht = n; } return R.ritme; };

// ---- vragen: wie = nummer in R.wie, keuzes = [[woorden, wat er gebeurt, waar het te zien is]] ----
const extra = (R, doe) => { if (Q.ploegVrij(R) < 1) Q.maakVrij(R); doe(); Q.verdeel(R); };
const plek = (R, v, w) => { // hoe ziet de weg ernaartoe eruit?
  const zee = [0, 1, 2, 3, 4, 5, 6, 7].some(i => hoogte(v.x + Math.sin(i * .785) * 16, v.z + Math.cos(i * .785) * 16) < .2), beek = [0, 1, 2, 3, 4, 5, 6, 7].some(i => inBeek(v.x + Math.sin(i * .785) * 9, v.z + Math.cos(i * .785) * 9)), h = hoogte(v.x, v.z) - hoogte(w.x, w.z);
  return beek ? 'Langs het water' : h > 5 ? 'Naar boven' : zee ? 'Langs de zee' : h < -5 ? 'Naar beneden' : 'Verder het land in';
};
const naast = (w, v) => { const d = Math.hypot(v.x - w.x, v.z - w.z), r = Math.min(d, 11); return { x: w.x + (v.x - w.x) / d * r, z: w.z + (v.z - w.z) / d * r }; }; // een bordje vlak bij hen, in de goede richting
const VRAAG = {
  tocht(R) { // de verkenners staan op een tweesprong
    const T = R.tocht, w = R.wie[11]; if (R.ritme.zelf || !T || T.fase !== 'heen' || R.t > .48 || !(R.t > .2 || R.gemeld?.length)) return null; const l = [];
    for (const v of VINDEN.filter(v => !v.geit && !R.bekend(v.id) && (v.van ?? 0) <= R.nu).map(v => ({ v, d: Math.hypot(v.x - w.x, v.z - w.z) })).filter(q => q.d > 14 && q.d < 120).sort((a, b) => a.d - b.d)) { const n = plek(R, v.v, w); if (!l.some(q => q[0] === n)) l.push([n, () => { if (T.wijze && !T.klaar) T.rij = [T.naar, ...(T.rij || [])]; /* een zijsprong: daarna volgen ze verder het plan van de speler */ T.naar = { x: v.v.x, z: v.v.z }; T.klaar = false; }, naast(w, v.v)]); }
    const p = { wie: 11, naam: 'De verkenners' }; if (l.length > 1) return { ...p, tekst: ['We kunnen hier twee kanten op. Waar gaan we eerst kijken?', 'Waar gaan we nu zoeken?', 'Hier splitst de weg. Welke kant kiezen we?'][R.nu % 3], keuzes: l.slice(0, 2) };
    const al = R.gezegd.helpt ?? -9; return l.length === 1 && Q.open(R).length > 0 && (al === R.nu || al < R.nu - 1) && { ...p, merk: 'helpt', tekst: 'Zoeken we verder? Of komen we terug om te helpen bouwen?', keuzes: [['Zoek verder', l[0][1], l[0][2]], ['Kom helpen bouwen', () => { T.fase = 'terug'; T.helpt = 1; }]] };
  },
  storm(R) {
    if (R.sz !== 2 || R.stormGeweest || R.t < Q.STORMUUR - .03) return null; const k = [], staat = s => R.plannen.filter(p => p.soort === s && !p.vernield), vast = new Set(staat('vast').filter(p => p.klaar != null).map(p => p.op));
    if (staat('schaduw').some(p => p.klaar != null) || staat('afdak').filter(p => !vast.has(p.id) && p.klaar != null).length > 1) k.push(['De losse zeilen oprollen', () => { R.red = 'zeilen'; }]);
    if (staat('hooi').some(p => p.klaar != null) && !staat('net').some(p => p.klaar != null)) k.push(['Het hooi vastbinden', () => { R.red = 'hooi'; }]); if (staat('oogst').some(p => p.klaar == null)) k.push(['De oogst binnenhalen', () => { R.red = 'oogst'; }]);
    return k.length > 1 && { wie: 3, naam: 'Een herder', tekst: 'De lucht wordt zwart. Er komt een storm! We hebben nog tijd voor één ding.', keuzes: k };
  },
  eten: R => R.eten < 1 && R.t < .85 && R.eters < 6 && R.handen.vrij > 2 && { wie: 0, naam: 'Een visser', tekst: 'Ons eten is bijna op. Moet er iemand extra eten zoeken?', keuzes: [['Ja, stuur iemand mee', () => extra(R, () => { R.eters++; })], ['Nee, bouw verder', () => {}]] },
  over: vraagOver, ver: vraagWaterVer, // een bewoner wil een klus overnemen; het water is te ver
  hout: R => !neemtOver(R, 'brand') && R.hout <= 0 && !R.haal.brand && R.t < .8 && R.handen.vrij > 2 && { wie: 7, naam: 'Een bouwer', tekst: 'We hebben geen brandhout meer. Moet er iemand hout halen in het bos?', keuzes: [['Ja, haal hout', () => extra(R, () => { R.haal.brand++; })], ['Nee, raap takken bij het kamp', () => {}]] },
  plant(R) { // een giftige plant lijkt op wat ze vonden: iemand waarschuwt
    const q = R.twijfel, S = q && SOORT[q.id]; if (!S) return null; const [raad, goed, fout] = S.twijfel, k = [[goed, () => kiesPlant(R, true)], [fout, () => kiesPlant(R, false)]]; if ((R.zaad + q.id.length + R.nu) % 2) k.reverse();
    return { wie: 2, naam: 'De oudste', tekst: `Pas op! Er is een giftige plant die op ${S.naam.toLowerCase()} lijkt. ${raad} Pluk zoiets in het echt nooit zonder iemand die planten kent. Welke nemen we mee?`, keuzes: k };
  },
  /* Eén keuze in de rustige helft van de Oogsttijd en de Wintertijd: samen iets vieren, of iets klaarmaken voor later. Beide zijn goed */
  zomer: R => R.sz === 1 && R.t > .5 && R.t < .8 && { wie: 4, naam: 'Een herder', tekst: 'Dit is de langste dag van het jaar. Wat doen we vanavond?', keuzes: [['Een groot vuur maken en zingen', () => { R.feest = R.nu; }], ['Sterke touwen draaien voor de storm', () => { R.klaargezet = 'vast'; }]] },
  winter: R => R.sz === 4 && R.t > .5 && R.t < .8 && { wie: 9, naam: 'Een zoeker', tekst: 'Het is vroeg donker. Wat doen we op de lange avonden?', keuzes: [['Verhalen vertellen bij het vuur', () => { R.feest = R.nu; }], ['Hout bewerken voor een hut', () => { R.klaargezet = 'hut'; }]] },
  balk(R) {
    const p = R.t > .3 && R.t < .8 && !Q.ligt(R, 'balk') && !R.haal.balk && R.plannen.find(p => p.klaar == null && !p.later && !p.vernield && p.belofte === R.nu && Q.vraagtBalk(p) > 0);
    return p && { wie: 6, naam: 'Een bouwer', tekst: `Er zijn geen balken meer. Wat doen we met ${{ hut: 'de hut' }[p.soort] || SOORTEN[p.soort].naam.toLowerCase()}?`, keuzes: [['Haal balken', () => extra(R, () => { R.haal.balk++; })], ['Later afmaken', () => { p.later = true; }]] };
  },
};
const RIJ = ['storm', 'eten', 'balk', 'hout', 'plant', 'ver', 'over', 'zomer', 'winter', 'tocht']; // het dringendste eerst
export function vraagt(R) { // de vraag die nu openstaat, of een nieuwe die nu mag komen
  if (R.fase !== 'uitvoeren') return null; const M = ritme(R); if (R.wacht) { const v = VRAAG[R.wacht]?.(R); if (v) return { id: R.wacht, ...v }; R.wacht = null; }
  if (R.zoek || M.n >= MOMENTEN || R.sz === 2 && R.stormGeweest && R.eten > .5) return null; // na de storm eerst rust: herstellen komt in het volgende plan
  const voorStorm = R.sz === 2 && !R.stormGeweest;
  for (const id of RIJ) { if (M.gehad.includes(id) || id !== 'storm' && (R.t < .08 || R.t - M.t < TUSSEN || voorStorm && M.n >= MOMENTEN - 1 || voorStorm && R.t > Q.STORMUUR - .15)) continue; const v = VRAAG[id](R); if (v) { M.gehad.push(id); if (v.merk) R.gezegd[v.merk] = R.nu; M.n++; M.t = R.t; R.wacht = id; return { id, ...v }; } }
  return null;
}
export function antwoord(R, i) { const v = R.wacht && VRAAG[R.wacht]?.(R), k = v && v.keuzes[i]; if (!k) return ''; k[1](); R.wacht = null; R.ritme.stil = STIL; return k[0]; }

// ---- uitnodigingen: kan = [{ soort, wie }] wat er nu te zien valt; geeft wat er nu een teken krijgt ----
export function nodigUit(R, kan, dt, bezig) { // bezig = de speler doet al iets: dan komt er niets bij
  const M = ritme(R), was = M.uit; if (was) { const q = kan.find(q => q.soort === was.soort); if (q && !R.wacht && !bezig && (was.s += dt) < DUUR) return q; M.uit = null; M.stil = STIL; return null; }
  if (R.wacht || bezig) { M.stil = Math.max(M.stil, STIL * .5); return null; } if ((M.stil -= dt) > 0 || M.uitN >= UITNODIGINGEN || !kan.length || R.t > .92) return null;
  const q = kan.find(q => q.soort !== M.vorig) || kan[0]; M.uit = { soort: q.soort, s: 0 }; M.vorig = q.soort; M.uitN++; return q;
}
