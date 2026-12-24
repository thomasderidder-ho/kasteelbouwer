/* Jaar 1: wanneer is er een sleutelmoment? Kijkt elke tel naar de stand van het spel (R) en vergelijkt met de vorige: er is geen regel van het spel voor aangepast, en R wordt enkel gelezen.
   Wat er gezegd wordt, staat in momentzinnen.js; stemmen.js kiest de stem en speelt af. Een pas geladen spel begint stil: wat er al was, is geen moment meer.
   Een moment wacht even tot er iemand binnen gehoorsafstand is die het meemaakte. Vinden de verkenners iets terwijl je elders kijkt, dan vertellen ze het als ze weer bij het kamp zijn, tot het seizoen om is. */
import { MOMENT } from './momentzinnen.js';
import { regent, STORMUUR } from '../../../ronde/js/jaar.js';
import { isWeg, isZiek } from '../../../ronde/js/welzijn.js';
const HARD = new Set(['boomkap', 'storm', 'zeilweg', 'boomvalt']);   // geroepen: verder hoorbaar
const OP = .15;   // zoals in welzijn.js: het eten is op
const ver = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const EERSTE = ['weide', 'afdak', 'kuil', 'rek', 'schaduw', 'muur', 'hooi', 'hut', 'akker', 'moes', 'oogst', 'geul', 'bank', 'kring', 'palen'];
const foto = R => ({ fase: R.fase, nu: R.nu, st: R.st, vind: Object.keys(R.vind).length, vinden: new Set(Object.keys(R.vind)), gevonden: new Set(Object.keys(R.gevonden ?? {})), boom: R.ontdekt.length, verte: R.mars?.ver ?? null, af: new Set(R.plannen.filter(p => p.klaar != null).map(p => p.soort)), kap: R.gekapt.length, gevallen: R.omgevallen, geiten: R.geitenThuis,
  schat: R.schatten?.length ?? 0, mee: (R.speur ?? []).map(g => !!g.mee), ziek: R.welzijn.ziek.length, weg: R.welzijn.weg.length, eten: R.eten });
export function maakMomenten() {
  let vorig = null, spel = null, rij = [], stil = 0, tik = 0, gehad = new Set(), honger = false;
  /* wacht = zo lang na het voorval; tot = zo lang blijft het nog zinvol (s), of 'seizoen'; bij = { x, z, r }: enkel wie daar staat; eens = hoogstens één keer per zoveel seizoenen */
  function meld(R, t, id, { wacht = .4, tot = 9, bij = null, eens = 0 } = {}) { if (!MOMENT[id]) return; if (eens) { const k = id + Math.floor(R.nu / eens); if (gehad.has(k)) return; gehad.add(k); } rij.push({ id, van: t + wacht, tot: tot === 'seizoen' ? Infinity : t + wacht + tot, nu: tot === 'seizoen' ? R.nu : null, bij, hard: HARD.has(id) }); if (rij.length > 12) rij.shift(); }
  function kijk(R, t, V, weer) {
    const N = foto(R), op = f => N.fase === f && V.fase !== f;
    /* het begin */
    if (N.verte && N.verte !== V.verte) meld(R, t, 'verte'); if (N.boom > V.boom) meld(R, t, 'boom', { wacht: 1.2 }); if (op('kiezen')) meld(R, t, 'kiezen', { tot: 20 }); if (V.fase === 'kiezen' && N.fase === 'plannen') meld(R, t, 'kamp', { wacht: 3, tot: 40 });
    if (op('avond') && R.nu === 0) meld(R, t, 'vuur', { wacht: 12, tot: 60 });
    /* wat er gevonden wordt. Wat de kinderen op het spoor kwamen of wat vanzelf bekend wordt, is geen vondst van de verkenners */
    const nieuw = [...N.gevonden].filter(k => !V.gevonden.has(k)); for (const k of nieuw) { const q = R.plek?.[k]; meld(R, t, MOMENT[k] ? k : 'vondst', { wacht: 1, tot: 14, bij: q && !q.zee ? { x: q.x, z: q.z, r: 18 } : null }); }
    for (const k of N.vinden) if (!V.vinden.has(k) && R.fase === 'uitvoeren' && !nieuw.includes('raapsteen')) { if (R.buit?.some(b => b.soort === 'spoor' && b.wat === k && b.nu === R.nu)) meld(R, t, 'vondst', { tot: 12 }); else meld(R, t, MOMENT[k] ? k : 'vind', { tot: 'seizoen' }); }
    if (N.schat > V.schat) meld(R, t, 'schat', { tot: 14 }); N.mee.forEach((m, i) => { if (V.mee[i] && !m) meld(R, t, 'buit', { tot: 12, eens: 1 }); });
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
    stap(R, t, weer) { if (!R.plannen || !R.welzijn) return; if (R !== spel || t < tik - 5) { spel = R; vorig = foto(R); rij = []; stil = 0; gehad = new Set(); honger = R.eten < OP; tik = t; if (R.fase === 'uitvoeren' && R.t > .06) for (const [id, eens, na] of [['boomkap', 3, 0], ['bloei', 1, 0], ['sneeuw', 1, 0], ['regen', 1, .6], ['voorstorm', 1, STORMUUR - .07]]) if (R.t > na) gehad.add(id + Math.floor(R.nu / eens)); return; } if (t - tik < .2) return; tik = t; vorig = kijk(R, t, vorig, weer); rij = rij.filter(m => t <= m.tot && (m.nu == null || m.nu === R.nu && !['raad', 'einde'].includes(R.fase))); },
    /* de momenten die nu mogen klinken, met wie er iets over kan zeggen */
    open(R, t) { if (t < stil || R !== spel) return []; return rij.filter(m => t >= m.van).map(m => { const wie = []; for (const i of new Set(MOMENT[m.id].zin.map(q => q[0]))) { const w = i < 12 ? R.wie[i] : R.kinderen[i - 12]; if (!w || w.uit || i < 12 && (isWeg(R, w) && m.id !== 'vertrek' && m.id !== 'mislukt' || isZiek(R, i)) || w.bezig === 'dutten') continue; if (m.bij && ver(w, m.bij) > m.bij.r) continue; wie.push({ wie: i, w }); } return Object.assign(m, { wie }); }); },
    klaar(m) { rij = rij.filter(q => q !== m && q.id !== m.id); }, rust(t) { stil = t; },
  };
}
