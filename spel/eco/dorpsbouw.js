/* Bouwwijze van een dorp (doc 'Bouwwijze van een dorp', goedgekeurd door Thomas 21 dec):
   laag 1 wat het dorp heeft (grondstoffen 0..1 rond het dorp + gekende technieken),
   laag 2 de matrix (bouwwijze() van de wereld: muur, dak van het gros, vorige en volgende techniek, schouw),
   laag 3 rang en leeftijd (wat een gebouw krijgt; oude gebouwen houden hun methode tot ze herdekt worden).
   Daarbovenop de lichte renovaties: witten (gezinnen.js), verf op deuren en luiken (palet per dorp), herdekken. */
import { bouwwijze, DAKEN, dorpThema } from '../../wereld/js/bouwwijze.js';
import { K } from '../../wereld/js/world.js';
import * as BM from '../../wereld/js/bouwmatrix.js';

// rang: hoeveel moeite een gebouw waard is (1 laag, 2 gewoon, 3 gemeenschap, 4 hoog)
export const RANG = { hut: 1, tent: 1, stal: 1, schuur: 1, afdak: 1, pergola: 1, hooiberg: 1, kalkoven: 1,
  huis: 2, werkplaats: 2, graanschuur: 2, pakhuis: 2, oven: 2, botenhuis: 2,
  plein: 3, uitkijk: 3, dorpshuis: 3, schooltje: 3, fontein: 3, wasplaats: 3, herberg: 3, gaanderij: 3,
  kapel: 4, raadskamer: 4, poort: 4 };
export const rang = soort => RANG[soort] ?? 2;
const ORDE = Object.fromEntries(DAKEN.map((d, i) => [d, i]));   // plat < riet < leien < pannen < gewelf
const h = (a, b = 0) => { let x = (a * 374761393 + b * 668265263) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

/* laag 1: grondstoffen binnen ongeveer een dag dragen (dist ≤ 30), elk 0..1: genoeg ≥ .5, schaars .2-.5, bijna niet < .2 */
export function grond(s) {
  const { r, dist, w } = s; let n = 0, riet = 0, lei = 0, oker = 0, rood = 0, koper = 0, st = 0, ka = 0, ho = 0, kl = 0;
  const schat = r.schat, soort = r.schatSoort || [];
  for (let i = 0; i < r.N; i++) { if (dist[i] > 30) continue; n++;
    if (r.rivier?.[i] || w.kind?.[i] === K.BEDDING) riet++;
    st += r.steenKwaliteit[i] > .5; ka += r.kalk[i] > .5 && r.steenKwaliteit[i] > .4; ho += r.hout[i] > .3; kl += r.klei[i] > .5;
    if (w.geo?.[i] === 3) { lei++; rood++; }
    if (schat?.[i]) { const nm = soort[schat[i]]; if (nm === 'oker') oker++; else if (nm === 'koper') koper++; } }
  n = Math.max(1, n);
  const leemput = [...(s.win?.values?.() || [])].some(g => g.includes?.('leem'));
  const f = (x, k) => Math.min(1, x / n * k);
  return {
    steen: f(st, 2),
    hout: f(ho, 3.5),
    leem: Math.min(1, .3 + f(kl, 2) + (leemput ? .2 : 0)),
    klei: f(kl, 2),
    kalk: Math.min(1, f(ka, 4) + (s.gebouwen?.kalkoven ? .2 : 0)),
    riet: Math.min(1, riet / n * 6),
    lei: Math.min(1, lei / n * 1.2),          // zandsteen splijt in platen (geen schist op deze eilanden)
    pigment: { oker: oker > 0, rood: rood / n > .15, groen: koper > 0, blauw: !!s.pigment?.blauw },
  };
}
/* de technieken die het dorp kent (uit de ontdekkingen en ambachten van het spel) */
export function kent(s) {
  const O = s.ontdekking || {}, k = [];
  if (O.zadeldak != null) k.push('zadeldak');
  if (O.pannendak != null) k.push('pannen');
  if (O.tongewelf != null) k.push('gewelf');
  if (s.gebouwen?.kalkoven || s.kunde?.keuze?.steen === 'kalk') k.push('kalk');
  if (s.ambacht?.timmerman) k.push('houtskelet');
  return k;
}
/* het palet voor deuren en luiken: 2-3 samenhangende kleuren uit wat ter plaatse gewonnen wordt (oker, rode aarde,
   kopergroen) of via een handelaar (blauw). Zonder pigment: onbehandeld hout. */
const VERF = { oker: '#b8893e', rood: '#97503a', groen: '#5f7a5c', blauw: '#4d6a86' };
export function palet(g) { const p = Object.keys(VERF).filter(k => g.pigment[k]).map(k => VERF[k]); return p.slice(0, 3); }

/* het dorp als geheel, één keer per jaar (of na een ontdekking) opnieuw */
/* gemiddelde steilte van de bouwgrond rond het plein (0..1): per landcel binnen 6 cellen het grootste niveauverschil met een buur / 3,
   zoals de dorpsplanner van de wereld. Bepaalt mee of het een hellingdorp is (bouwwijze.js). */
export function helling(s) {
  if (s.hellingC != null) return s.hellingC; const { w, r } = s; let som = 0, n = 0;
  for (let i = 0; i < w.N; i++) { if (s.dist[i] > 6 || w.kind[i] === K.ZEE || w.kind[i] === K.RIVIER) continue; let m = 0; for (const j of w.nb[i]) if (w.kind[j] !== K.ZEE) m = Math.max(m, Math.abs(r.lev[i] - r.lev[j])); som += Math.min(1, m / 3); n++; }
  return (s.hellingC = n ? som / n : 0);
}
export function dorp(s) {
  const kk = kent(s), sleutel = s.jaar + ':' + kk.join(',') + ':' + !!s.pigment?.blauw + ':' + JSON.stringify(s.bouwKeus || {});
  if (s.bw?.sleutel === sleutel) return s.bw;
  const g = grond(s), bk = s.bouwKeus || {}, bw = bouwwijze({ grond: g, kent: kk, helling: helling(s), dak: bk.dak || null });
  if (bk.wit === 'steen') bw.wit = 0; else if (bk.wit === 'wit' && (s.voorraad?.kalk > 0 || kk.includes('kalk'))) bw.wit = 1;
  if (bk.combo) { const c = bk.combo; bw.muur = c.muur === 'houtskelet' ? 'houtskelet' : c.muur === 'leem' ? 'leem' : 'steen'; bw.afwerking = c.afwerking; bw.schikking = c.schikking; if (c.schikking === 'terras' && c.dak === 'gewelf' && c.afwerking === 'kalkwit') bw.hellingdorp = true; else if (c.schikking !== 'terras') bw.hellingdorp = false; }
  if (!bw.kan.riet && g.riet >= .2 && g.hout >= .2) bw.kan.riet = true;   // riet mag zonder zadeldak (steil rieten dak)
  s.bw = { sleutel, grond: g, kent: kk, ...bw, palet: palet(g) };
  return s.bw;
}

/* laag 3: wat een nieuw gebouw krijgt. Rang 1 de eenvoudigste uitvoering, rang 2 de methode van het gros (een paar
   voorlopers al de volgende techniek), rang 3 het beste wat vlot kan, rang 4 het beste, ook met handel voor wat schaars is. */
export function voor(s, pr, proef = false) {
  const bw = dorp(s), rg = rang(pr.soort), k = h(pr.id, 7); let d = bw.dak, handel = null;
  if (rg === 1) d = bw.kan.riet ? 'riet' : 'plat';
  else if (rg === 2) { if (bw.volgende && k < .2) d = bw.volgende; }
  else { if (bw.volgende) d = bw.volgende;
    if (rg >= 4 || pr.soort === 'dorpshuis') {   // handel vult een schaarse grondstof aan (Thomas: ja, alleen rang 3-4)
      const kentP = bw.kent.includes('pannen'), kentG = bw.kent.includes('gewelf');
      if (proef) { /* raming: geen handel */ }
      else if (kentG && !bw.kan.gewelf && bw.muur === 'steen' && (s.munten || 0) >= 6) { d = 'gewelf'; handel = { kalk: 6 }; }
      else if (kentP && !bw.kan.pannen && ORDE[d] < ORDE.pannen && (s.munten || 0) >= 6) { d = 'pannen'; handel = { pannen: 6 }; } } }
  const vorm = d === 'plat' ? { dakvorm: 'plat', dak: 'aarde' } : d === 'riet' ? { dakvorm: 'zadel', dak: 'riet' } : d === 'leien' ? { dakvorm: 'zadel', dak: 'steen' } : d === 'pannen' ? { dakvorm: 'zadel', dak: 'pannen' } : { dakvorm: 'gewelf', dak: 'steen' };
  const uit = { ...vorm, dakNaam: d, bouw: rg === 1 && bw.muur === 'leem' ? 'houtskelet' : bw.muur, schouw: bw.schouw };
  if (bw.afwerking) uit.afwerking = bw.afwerking; if (bw.schikking) uit.schikking = bw.schikking;
  if (pr.soort === 'huis' && pr.werf != null) {   // huisrichting (wereldthread 22 dec): de assen van het dichtste huis binnen 7 cellen, ±90°, ±2,5°
    let best = null, bd = 7; for (const q of s.projecten) if (q !== pr && q.soort === 'huis' && q.werf != null) { const d = s.w.hexDist(pr.werf, q.werf); if (d < bd) { bd = d; best = q; } }
    if (best) uit.hoek = (best.hoek ?? (best.id * 1.3) % (Math.PI / 3)) + Math.floor(h(pr.id, 11) * 4) * Math.PI / 2 + (h(pr.id, 12) - .5) * 2 * 2.5 * Math.PI / 180; }
  if (pr.soort === 'huis' && s.bouwKeus?.neven?.length) uit.neven = [...s.bouwKeus.neven];   // mengvorm: vast bij het plannen, latere keuzes veranderen dit huis niet
  if (handel) { s.munten -= 6; uit.handel = handel; s.kroniek?.push({ jaar: s.jaar, wat: `Een handelaar brengt ${handel.kalk ? 'kalk' : 'pannen'} voor ${pr.soort === 'kapel' ? 'de kapel' : 'het ' + pr.soort}` }); }
  // rang 3-4: meteen gewit als het dorp kalk kent (of die via handel kwam)
  if (rg >= 3 && (bw.wit || handel?.kalk)) { uit.wit = 1; uit.gewit = s.jaar; }
  return uit;
}

/* herdekken en renoveren: 15 % van de huizen per jaar, hoogste rang en oudste eerst, naar het dak van het gros
   (een gewelf slaan is geen herdekken: dat blijft bij een nieuw gebouw) */
export function herdek(s) {
  const bw = dorp(s), doel = bw.dak === 'gewelf' ? (bw.kan.pannen ? 'pannen' : bw.kan.leien ? 'leien' : null) : bw.dak; if (!doel) return 0;
  const alle = s.projecten.filter(p => p.fase === 'klaar' && rang(p.soort) >= 2 && p.dakvorm);
  const oud = alle.filter(p => p.dakvorm !== 'gewelf' && ORDE[p.dakNaam ?? naam(p)] < ORDE[doel]).sort((a, b) => rang(b.soort) - rang(a.soort) || a.id - b.id);
  const max = Math.max(1, Math.round(alle.length * .15)); let n = 0;
  for (const p of oud) { if (n >= max) break; if ((s.voorraad.hout || 0) >= 1) s.voorraad.hout -= 1; else if (h(p.id, s.jaar) < .5) continue;
    Object.assign(p, doel === 'pannen' ? { dakvorm: 'zadel', dak: 'pannen' } : doel === 'leien' ? { dakvorm: 'zadel', dak: 'steen' } : { dakvorm: 'zadel', dak: 'riet' }, { dakNaam: doel, herdekt: s.jaar }); n++; }
  if (n) s.kroniek.push({ jaar: s.jaar, wat: n === 1 ? `Een familie legt ${doel === 'pannen' ? 'pannen' : doel === 'leien' ? 'leien' : 'riet'} op het oude dak` : `${n} oude daken krijgen ${doel === 'pannen' ? 'pannen' : doel === 'leien' ? 'leien' : 'riet'}` });
  return n;
}
const naam = p => p.dakvorm === 'gewelf' ? 'gewelf' : p.dak === 'pannen' ? 'pannen' : p.dak === 'riet' ? 'riet' : p.dak === 'steen' ? 'leien' : 'plat';

/* verf op deuren en luiken (lichte renovatie, geen werkdagen): netjes gezinnen eerst, een kleur uit het palet van het dorp */
export function verf(s, huis, gezin) {
  const pl = dorp(s).palet; if (!pl.length || huis.deurKleur || (s.voorraad.hout || 0) < .5) return false;
  if (gezin.karakter.netjes < .35 && h(gezin.id, s.jaar) < .7) return false;
  huis.deurKleur = pl[Math.floor(h(huis.id, 3) * pl.length)]; return true;
}

/* De bouwraad (Thomas 22 dec). Grote bouwkeuzes beslist het dorp eens per 5 jaar, of eerder als zich een bepalende keuze aandient
   (een nieuwe dak- of bouwtechniek ontdekt). De raad legt de mogelijkheden voor die binnen de logica van het dorp vallen (grond,
   materiaal, kennis: bouwwijze.js) en geeft advies met de reden. Binnen de keuze blijft zachte variatie (bouwwijzeVoor: ouderdom,
   rang, zone, toeval per huis). De keuze geldt voor nieuwbouw en renovatie; wat er staat, blijft staan. Kleine renovaties
   (witten, verf, upgrades) beslissen de gezinnen zelf. Fijnregeling van de regels zelf doet Thomas via een melding. */
export const BOUWRAAD_VANAF = 25, BOUWRAAD_JAREN = 5;
// de context voor de bouwmatrix van de wereld (bouwmatrix.js): grondstoffen rond het dorp en de steilte
export function matrixCtx(s) { const g = dorp(s).grond || grond(s); return { helling: helling(s), hout: g.hout, steen: g.steen, kalk: g.kalk, riet: g.riet, klei: g.klei, lei: g.lei, leem: g.leem }; }
export const DEELNAAM = Object.fromEntries(Object.entries(BM.BOUWDELEN).map(([d, l]) => [d, Object.fromEntries(l.map(o => [o.id, o.naam]))]));
// is er iets te beslissen? → { reden, voorstellen: [{ keuze: {muur,dak,afwerking,schikking}, soort, reden, nadelen, score }] (eerste = advies) } of null
export function bouwVraag(s, { altijd = false } = {}) {
  if (s.mensen < BOUWRAAD_VANAF || (!altijd && s.bouwLaterJaar === s.jaar)) return null;
  const kk = kent(s), nieuw = kk.filter(k => !(s.bouwKent || []).includes(k) && ['zadeldak', 'pannen', 'gewelf', 'kalk', 'houtskelet'].includes(k));
  const tijd = s.bouwVraagJaar == null || s.jaar - s.bouwVraagJaar >= BOUWRAAD_JAREN;
  if (!altijd && !tijd && !nieuw.length) return null;
  const ctx = matrixCtx(s), huidig = s.bouwKeus?.combo || nuCombo(s), voorstellen = BM.raadVoorstel(ctx, kk, huidig);
  // altijd iets te kiezen: aanvullen tot drie met de beste andere logische combinaties, liefst met een ander dak
  for (const c of BM.combinaties(ctx, kk)) { if (voorstellen.length >= 3) break; if (voorstellen.some(o => ['muur', 'dak', 'afwerking', 'schikking'].every(d => o.keuze[d] === c.keuze[d]))) continue;
    if (voorstellen.length < 2 || !voorstellen.some(o => o.keuze.dak === c.keuze.dak)) voorstellen.push({ ...c, soort: 'anders', reden: 'een andere manier die hier ook kan' }); }
  if (voorstellen.length < 2) return null;
  const reden = nieuw.length ? `De bewoners kennen nu ${nieuw.map(k => ({ zadeldak: 'het zadeldak', pannen: 'dakpannen', gewelf: 'het gewelf', kalk: 'kalk', houtskelet: 'het houtskelet' })[k]).join(' en ')}. Dat verandert hoe we kunnen bouwen.` : s.bouwVraagJaar == null ? 'Het dorp is groot genoeg om samen te beslissen hoe we bouwen.' : 'Vijf jaar na de vorige keer komt de raad opnieuw samen over het bouwen.';
  return { reden, voorstellen };
}
// hoe het dorp nu bouwt, in de termen van de matrix (voor de eerste raad)
function nuCombo(s) { const bw = dorp(s), kk = kent(s);
  return { muur: bw.muur === 'houtskelet' ? 'houtskelet' : bw.muur === 'leem' ? 'leem' : kk.includes('kalk') ? 'kalksteen' : 'raapsteen', dak: bw.dak, afwerking: bw.wit ? 'kalkwit' : 'naakt', schikking: bw.hellingdorp ? 'terras' : s.bouwKeus?.samen === 'aaneen' ? 'rij' : 'vrij' }; }
// keuze = { muur, dak, afwerking, schikking } uit de matrix
export function kiesBouw(s, keuze) {
  s.bouwKeus = { combo: { ...keuze }, dak: keuze.dak, wit: keuze.afwerking === 'kalkwit' || keuze.afwerking === 'kleur' ? 'wit' : 'steen', samen: keuze.schikking === 'rij' || keuze.schikking === 'terras' ? 'aaneen' : keuze.schikking === 'vrij' ? 'los' : 'gewoon' };
  s.bouwVraagJaar = s.jaar; s.bouwKent = kent(s); s.bw = null;
  const zin = `De raad besluit over het bouwen: ${['muur', 'dak', 'afwerking', 'schikking'].map(d => DEELNAAM[d][keuze[d]].toLowerCase()).join(', ')}`;
  s.kroniek.push({ jaar: s.jaar, wat: zin }); return zin;
}
/* naast de hoofdkeuze: hoogstens 2 mengvormen (logisch volgens de matrix) en hoogstens 2 uitzonderlijke gebouwen (treffers) per dorp,
   als kans, nooit als plicht. Een treffer wordt het eerstvolgende gebouw met die functie. */
export const TREF_PLAN = { opslag: 'graanschuur', water: 'stortbak', vis: 'visplaats' };
export function extraVoor(s, keuze) {
  const ctx = matrixCtx(s), kk = kent(s), al = s.treffers || [];
  const meng = BM.mengOpties(ctx, kk, keuze).filter(m => m.status === 'logisch');
  const tref = al.length >= 2 ? [] : BM.treffers(ctx, kk, keuze).filter(t => TREF_PLAN[t.functie] && !al.some(x => x.id === t.id)).slice(0, 2 - al.length);
  return { meng, tref };
}
export function kiesExtra(s, neven = [], tref = []) {
  if (!s.bouwKeus) return; s.bouwKeus.neven = neven.slice(0, 2);
  const maxId = Math.max(0, ...s.projecten.map(p => p.id));
  for (const id of tref) { const t = BM.treffers(matrixCtx(s), kent(s), s.bouwKeus.combo).find(x => x.id === id); if (!t || (s.treffers || []).length >= 2) continue;
    (s.treffers ||= []).push({ id, functie: t.functie, plan: TREF_PLAN[t.functie], naam: t.naam, jaar: s.jaar, na: maxId, pr: null }); s.kroniek.push({ jaar: s.jaar, wat: `De raad wil het eens proberen: ${t.naam.toLowerCase()}` }); }
}
// bij het plannen: is dit het gebouw voor een gekozen treffer?
export function trefferVoor(s, pr) { const t = (s.treffers || []).find(x => !x.pr && x.plan === pr.soort && pr.id > x.na); if (!t) return null; t.pr = pr.id; pr.treffer = t.id; return t; }
export function slaBouwOver(s) { s.bouwLaterJaar = s.jaar; }   // later: volgend jaar komt het weer op tafel

/* het dorpsthema (Thomas 22 dec: één organisme, eindeloze variatie op één thema): één steen, één witgraad, plint, kruin en grond voor
   alle gebouwen. Berekend bij de bouwkeuze en vast tot de volgende raad, zodat het beeld niet verspringt. */
export function thema(s, geo, seed) {
  const bw = dorp(s), sleutel = `${s.bouwVraagJaar ?? -1}|${JSON.stringify(s.bouwKeus || null)}|${geo}`;
  if (s.thema?.sleutel !== sleutel) s.thema = { sleutel, t: dorpThema(bw, { geo, kalk: matrixCtx(s).kalk ?? .4, seed, wit: bw.afwerking === 'naakt' || bw.afwerking === 'leempleister' ? 0 : null }) };
  return s.thema.t;
}
