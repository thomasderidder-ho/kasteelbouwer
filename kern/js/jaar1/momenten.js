/* Jaar 1: wanneer is er een sleutelmoment? Kijkt elke tel naar de stand van het spel (R) en vergelijkt met de vorige: er is geen regel van het spel voor aangepast, en R wordt enkel gelezen.
   Wat er gezegd wordt, staat in momentzinnen.js; stemmen.js kiest de stem en speelt af. Een pas geladen spel begint stil: wat er al was, is geen moment meer.
   Een moment wacht even tot er iemand binnen gehoorsafstand is die het meemaakte.
   Thomas, 24-12-2026: "npcs doen vrij veel opgewonden uitroepen, onder meer 'wat hebben we gevonden', maar ik zie geen popup." Daarom: een zin over een vondst klinkt enkel op de plek zelf, terwijl het gebeurt, en er staat altijd
   een tekstballon bij (tekst). Keek je elders, dan zegt een verkenner het bij de thuiskomst één keer rustig, ook met een ballon. Rustige opnames gaan voor; een kreet mag enkel bij FEL. */
import { MOMENT } from './momentzinnen.js';
import { regent, STORMUUR } from '../../../ronde/js/jaar.js';
import { vindplaats } from '../../../ronde/js/vinden.js';
import { schat } from '../../../ronde/js/schatten.js';
import { TEKST as LAND } from '../../../ronde/js/land.js';
import { isWeg, isZiek } from '../../../ronde/js/welzijn.js';
const HARD = new Set(['boomkap', 'storm', 'zeilweg', 'boomvalt']);   // geroepen: verder hoorbaar
/* hier mag iemand het uitroepen; bij al de rest wordt een rustige opname gekozen (stemmen.js) */
export const FEL = new Set([...HARD, 'land', 'strand', 'schipweg', 'kuil', 'hut', 'oogst', 'voorstorm', 'geitweg', 'regen']);
/* wat het gezicht toont terwijl iemand het zegt (kern/js/jaar1/beeld.js); staat het er niet bij, dan gewoon spreken */
export const GEVOEL = { schrik: new Set(['storm', 'zeilweg', 'boomvalt', 'boomkap']), zorg: new Set(['voorstorm', 'geitweg', 'ziek', 'honger', 'vertrek', 'mislukt', 'verhuizen']), blij: new Set(['land', 'kuil', 'hut', 'oogst', 'weide', 'afdak', 'akker', 'moes', 'hooi', 'kring', 'bank', 'geitthuis', 'beter', 'regen', 'sneeuw', 'bloei', 'blijven', 'vuur', 'kamp', 'riet', 'steen', 'inham', 'dal', 'rug', 'leem', 'kastanjes', 'schat', 'buit', 'dolfijn', 'vlieger', 'zwaluw']) };
/* wat er in de ballon staat als iemand iets vindt; anders de naam van de vindplaats */
const BALLON = { riet: 'Hier groeit veel riet!', steen: 'Hier liggen genoeg stenen voor onze muurtjes.', inham: 'Hier zit veel vis!', dal: 'Hier kan ooit een dorp komen.', rug: 'Van hier zie je alles!', grot: 'Kijk, een grot!', leem: 'Daar zijn de geiten. Ze staan in de leem!' };
const OP = .15;   // zoals in welzijn.js: het eten is op
const ver = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const EERSTE = ['weide', 'afdak', 'kuil', 'rek', 'schaduw', 'ril', 'muur', 'hooi', 'hut', 'akker', 'moes', 'oogst', 'geul', 'bank', 'kring', 'palen'];
const foto = R => ({ fase: R.fase, nu: R.nu, st: R.st, vind: Object.keys(R.vind).length, vinden: new Set(Object.keys(R.vind)), gevonden: new Set(Object.keys(R.gevonden ?? {})), boom: R.ontdekt.length, verte: R.mars?.ver ?? null, af: new Set(R.plannen.filter(p => p.klaar != null).map(p => p.soort)), kap: R.gekapt.length, gevallen: R.omgevallen, geiten: R.geitenThuis,
  schat: R.schatten?.length ?? 0, mee: (R.speur ?? []).map(g => g.mee), tocht: R.tocht?.fase ?? null, ziek: R.welzijn.ziek.length, weg: R.welzijn.weg.length, eten: R.eten });
export function maakMomenten() {
  let vorig = null, spel = null, rij = [], stil = 0, tik = 0, gehad = new Set(), honger = false, elders = [];
  /* wacht = zo lang na het voorval; tot = zo lang blijft het nog zinvol (s); bij = { x, z, r }: enkel wie daar staat; tekst = dit komt in een ballon boven wie het zegt; enkel = alleen zinnen waar dit in voorkomt; eens = hoogstens één keer per zoveel seizoenen */
  function meld(R, t, id, { wacht = .4, tot = 9, bij = null, eens = 0, tekst = null, enkel = null, na = null } = {}) { if (!MOMENT[id]) return; if (eens) { const k = id + Math.floor(R.nu / eens); if (gehad.has(k)) return; gehad.add(k); } rij.push({ id, van: t + wacht, tot: t + wacht + tot, bij, tekst, enkel, na, hard: HARD.has(id), fel: FEL.has(id) }); if (rij.length > 12) rij.shift(); }
  function kijk(R, t, V, weer) {
    const N = foto(R), op = f => N.fase === f && V.fase !== f;
    /* het begin */
    if (N.verte && N.verte !== V.verte) meld(R, t, 'verte'); if (N.boom > V.boom) meld(R, t, 'boom', { wacht: 1.2 }); if (op('kiezen')) meld(R, t, 'kiezen', { tot: 20 }); if (V.fase === 'kiezen' && N.fase === 'plannen') meld(R, t, 'kamp', { wacht: 3, tot: 40 });
    if (op('avond') && R.nu === 0) meld(R, t, 'vuur', { wacht: 12, tot: 60 });
    /* wat er gevonden wordt. Wat de kinderen op het spoor kwamen of wat vanzelf bekend wordt, is geen vondst van de verkenners */
    const nieuw = [...N.gevonden].filter(k => !V.gevonden.has(k)); for (const k of nieuw) { const q = R.plek?.[k]; meld(R, t, MOMENT[k] ? k : 'vondst', { wacht: 1, tot: 14, bij: q && !q.zee ? { x: q.x, z: q.z, r: 18 } : null }); }
    for (const k of N.vinden) if (!V.vinden.has(k) && R.fase === 'uitvoeren' && !nieuw.includes('raapsteen')) { const v = vindplaats(k), bij = { x: v.x, z: v.z, r: 30 }; if (R.buit?.some(b => b.soort === 'spoor' && b.wat === k && b.nu === R.nu)) meld(R, t, 'vondst', { tot: 12, bij, tekst: `Kijk! ${v.titel}!` }); else { const eigen = MOMENT[k] && !(LAND.noot && k === 'kastanjes'); if (!v.geit) elders.push(k); meld(R, t, eigen ? k : 'vind', { wacht: .8, tot: 14, bij, tekst: BALLON[k] ?? `Kijk! ${v.titel}!`, enkel: eigen ? null : 'questu', na: () => { elders = elders.filter(q => q !== k); } }); } }
    /* terug bij het kamp: wat je niet zelf zag vinden, vertellen ze één keer */
    if (N.nu !== V.nu) elders = []; if (elders.length && R.fase === 'uitvoeren' && R.vuur && R.tocht?.fase === 'terug' && ver(R.wie[10], R.vuur) < 15) { const l = elders.map(k => vindplaats(k).titel.replace(/^Dorpsplek: /, '')).map((s, i) => i ? s[0].toLowerCase() + s.slice(1) : s); elders = []; meld(R, t, 'vind', { tot: 25, bij: { x: R.vuur.x, z: R.vuur.z, r: 18 }, tekst: `We hebben iets gevonden. ${l.length > 1 ? l.slice(0, -1).join(', ') + ' en ' + l.at(-1) : l[0]}.`, enkel: 'cuntà' }); }
    if (N.schat > V.schat) meld(R, t, 'schat', { tot: 14, eens: 2, tekst: `${schat(R.schatten.at(-1).id).naam}. Die bewaren we.` }); N.mee.forEach((m, i) => { const b = V.mee[i]; if (b && !m && b.n > 0) meld(R, t, 'buit', { tot: 12, eens: 1, bij: { x: R.kinderen[i ? 3 : 0].x, z: R.kinderen[i ? 3 : 0].z, r: 6 }, tekst: b.zin.split('. ')[0].replace(/\.$/, '') + '.' }); });
    /* bouwen en bos */
    for (const k of EERSTE) if (N.af.has(k) && !V.af.has(k)) meld(R, t, k, { wacht: 1, tot: 30 }); if (N.kap > V.kap && R.fase === 'uitvoeren') meld(R, t, 'boomkap', { wacht: 0, tot: 2, eens: 3 });
    /* de storm, en wat erna komt */
    if (R.sz === 2 && !R.stormGeweest && R.fase === 'uitvoeren' && R.t > STORMUUR - .07) meld(R, t, 'voorstorm', { tot: 5, eens: 1 });
    if (op('storm')) meld(R, t, 'storm', { wacht: .6, tot: 4 }); if (N.fase === 'storm' && V.fase === 'storm') { const s = R.vliegt?.[0]?.s; if (s && V.st < s && N.st >= s) meld(R, t, 'zeilweg', { wacht: .5, tot: 4 }); if (N.gevallen && !V.gevallen) meld(R, t, 'boomvalt', { wacht: 0, tot: 4 }); }
    if (V.fase === 'storm' && N.fase === 'uitvoeren') { meld(R, t, 'nastorm', { wacht: 1.5, tot: 25 }); if (!N.geiten) meld(R, t, 'geitweg', { wacht: 8, tot: 30 }); } if (N.geiten && !V.geiten) meld(R, t, 'geitthuis', { tot: 25 });
    /* het weer: één keer per jaar */
    if (R.fase === 'uitvoeren') { const nat = regent(R) > .25; if (R.sz === 3 && nat) meld(R, t, 'regen', { wacht: 2, tot: 25, eens: 1 }); if (R.sz === 4 && nat && (weer?.sneeuw ?? 1) > .15) meld(R, t, 'sneeuw', { wacht: 2, tot: 25, eens: 1 }); if (R.sz === 5 && R.t > .05) meld(R, t, 'bloei', { tot: 25, eens: 1 }); }
    /* als het moeilijk gaat */
    if (N.ziek && !V.ziek) meld(R, t, 'ziek', { wacht: 9, tot: 60 }); if (!N.ziek && V.ziek) meld(R, t, 'beter', { wacht: 9, tot: 60 }); if (N.weg > V.weg && !R.welzijn.mislukt) meld(R, t, 'vertrek', { wacht: 6, tot: 40 }); if (R.eten < OP && !honger && R.fase === 'uitvoeren') { honger = true; meld(R, t, 'honger', { tot: 60 }); } if (R.eten > .6) honger = false;
    /* de raad */
    if (op('raad')) meld(R, t, 'raad', { wacht: 2, tot: 40 }); if (op('einde')) meld(R, t, R.welzijn.mislukt ? 'mislukt' : R.keuze === 'kamp' ? 'blijven' : 'verhuizen', { wacht: 2, tot: 40 }); return N;
  }
  return {
    get rij() { return rij; },
    stap(R, t, weer) { if (!R.plannen || !R.welzijn) return; if (R !== spel || t < tik - 5) { spel = R; vorig = foto(R); rij = []; elders = []; stil = 0; gehad = new Set(); honger = R.eten < OP; tik = t; if (R.fase === 'uitvoeren' && R.t > .06) for (const [id, eens, na] of [['boomkap', 3, 0], ['bloei', 1, 0], ['sneeuw', 1, 0], ['regen', 1, .6], ['voorstorm', 1, STORMUUR - .07]]) if (R.t > na) gehad.add(id + Math.floor(R.nu / eens)); return; } if (t - tik < .2) return; tik = t; vorig = kijk(R, t, vorig, weer); rij = rij.filter(m => t <= m.tot); },
    /* de momenten die nu mogen klinken, met wie er iets over kan zeggen */
    open(R, t) { if (t < stil || R !== spel) return []; return rij.filter(m => t >= m.van).map(m => { const wie = []; for (const i of new Set(MOMENT[m.id].zin.map(q => q[0]))) { const w = i < 12 ? R.wie[i] : R.kinderen[i - 12]; if (!w || w.uit || i < 12 && (isWeg(R, w) && m.id !== 'vertrek' && m.id !== 'mislukt' || isZiek(R, i)) || w.bezig === 'dutten') continue; if (m.bij && ver(w, m.bij) > m.bij.r) continue; wie.push({ wie: i, w }); } return Object.assign(m, { wie }); }); },
    klaar(m) { rij = rij.filter(q => q !== m && q.id !== m.id); }, rust(t) { stil = t; },
  };
}
