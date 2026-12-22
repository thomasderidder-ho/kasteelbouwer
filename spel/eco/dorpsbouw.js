/* Bouwwijze van een dorp (doc 'Bouwwijze van een dorp', goedgekeurd door Thomas 21 dec):
   laag 1 wat het dorp heeft (grondstoffen 0..1 rond het dorp + gekende technieken),
   laag 2 de matrix (bouwwijze() van de wereld: muur, dak van het gros, vorige en volgende techniek, schouw),
   laag 3 rang en leeftijd (wat een gebouw krijgt; oude gebouwen houden hun methode tot ze herdekt worden).
   Daarbovenop de lichte renovaties: witten (gezinnen.js), verf op deuren en luiken (palet per dorp), herdekken. */
import { bouwwijze, DAKEN } from '../../wereld/js/bouwwijze.js';
import { K } from '../../wereld/js/world.js';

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
const DAKNAAM = { plat: 'Platte daken', riet: 'Rieten daken', leien: 'Leien daken', pannen: 'Pannendaken', gewelf: 'Gewelven' };
const DAKUITLEG = { plat: 'Aarde op balken: koel, en je kan erop drogen en slapen.', riet: 'Snel gedekt met riet van langs het water; moet om de paar jaar bij.', leien: 'Platen van de eigen leisteen: zwaar, maar ze gaan een leven mee.', pannen: 'Gebakken pannen van de eigen klei: de regen loopt goed af.', gewelf: 'Een stenen boog zonder balken: koel, en gewit blijft hij mooi.' };
const DAKGROND = { plat: g => g.hout < .3 ? 'Er is weinig hout voor spanten.' : 'Eenvoudig en het past overal.', riet: g => g.riet >= .35 ? 'Er groeit veel riet langs het water.' : 'Riet is hier schaars.', leien: g => g.lei >= .6 ? 'De leisteen ligt hier voor het rapen.' : 'Er is leisteen in de buurt.', pannen: g => g.klei >= .6 ? 'Er is goede klei en een pottenbakker.' : 'Er is klei voor pannen.', gewelf: g => g.hout < .3 ? 'Er is weinig hout, en een gewelf heeft geen balken nodig.' : 'Kalk en steen genoeg voor een boog.' };
// is er iets te beslissen? → { reden, vragen: [{ id, vraag, opties: [{ k, naam, uitleg, nu, advies, reden }] }] } of null
export function bouwVraag(s, { altijd = false } = {}) {
  if (s.mensen < BOUWRAAD_VANAF || (!altijd && s.bouwLaterJaar === s.jaar)) return null;
  const kk = kent(s), nieuw = kk.filter(k => !(s.bouwKent || []).includes(k) && ['zadeldak', 'pannen', 'gewelf', 'kalk'].includes(k));
  const tijd = s.bouwVraagJaar == null || s.jaar - s.bouwVraagJaar >= BOUWRAAD_JAREN;
  if (!altijd && !tijd && !nieuw.length) return null;
  const bw = dorp(s), bk = s.bouwKeus || {}, g = bw.grond, vanzelf = bouwwijze({ grond: g, kent: kk, helling: helling(s) }), vragen = [];
  const daken = DAKEN.filter(d => bw.kan[d]);
  if (daken.length >= 2) vragen.push({ id: 'dak', vraag: 'Welke daken krijgen de nieuwe huizen?', opties: daken.map(d => ({ k: d, naam: DAKNAAM[d], uitleg: DAKUITLEG[d], nu: bw.dak === d, advies: vanzelf.dak === d, reden: DAKGROND[d](g) })) });
  if (kk.includes('kalk') || (s.voorraad?.kalk || 0) > 0) { const wit = bw.wit === 1; vragen.push({ id: 'wit', vraag: 'Witten we de huizen, of tonen we de steen?', opties: [
    { k: 'wit', naam: 'Witten', uitleg: 'Koel in de zomer en het dorp straalt. Het kost elk jaar wat kalk.', nu: wit, advies: true, reden: 'Kalk is er, en de zomers zijn heet.' },
    { k: 'steen', naam: 'De steen tonen', uitleg: 'De kleur van de eigen steen. Wat al wit is, blijft wit.', nu: !wit, advies: false, reden: 'Spaart kalk voor de muren.' }] }); }
  if ((s.huizen || 0) >= 6) { const krap = helling(s) >= .25 || bw.hellingdorp; vragen.push({ id: 'samen', vraag: 'Bouwen we in het hart van het dorp tegen elkaar, of met ruimte ertussen?', opties: [
    { k: 'aaneen', naam: 'Tegen elkaar', uitleg: 'Gedeelde muren en smalle straatjes: minder steen, meer schaduw.', nu: bk.samen === 'aaneen', advies: krap, reden: krap ? 'De bouwgrond is krap of steil.' : 'Spaart steen.' },
    { k: 'los', naam: 'Met ruimte', uitleg: 'Elk huis een hof en een boom: meer plaats, minder dicht.', nu: bk.samen === 'los', advies: false, reden: 'Er is ruimte genoeg op vlak land.' },
    { k: 'gewoon', naam: 'Zoals de plek het toelaat', uitleg: 'Dicht waar het krap is, ruimer waar het kan.', nu: !bk.samen || bk.samen === 'gewoon', advies: !krap, reden: 'Het dorp volgt de grond.' }] }); }
  if (!vragen.length) return null;
  const reden = nieuw.length ? `De bewoners kennen nu ${nieuw.map(k => ({ zadeldak: 'het zadeldak', pannen: 'dakpannen', gewelf: 'het gewelf', kalk: 'kalk' })[k]).join(' en ')}. Dat verandert hoe we kunnen bouwen.` : s.bouwVraagJaar == null ? 'Het dorp is groot genoeg om samen te beslissen hoe we bouwen.' : `Vijf jaar na de vorige keer komt de raad opnieuw samen over het bouwen.`;
  return { reden, vragen };
}
// keuze = { dak: 'pannen', wit: 'wit', samen: 'gewoon' } (wat ontbreekt, blijft zoals het was)
export function kiesBouw(s, keuze = {}) {
  s.bouwKeus = { ...(s.bouwKeus || {}), ...keuze }; s.bouwVraagJaar = s.jaar; s.bouwKent = kent(s); s.bw = null;
  const d = [];
  if (keuze.dak) d.push(DAKNAAM[keuze.dak].toLowerCase());
  if (keuze.wit) d.push(keuze.wit === 'wit' ? 'gewitte huizen' : 'de steen tonen');
  if (keuze.samen && keuze.samen !== 'gewoon') d.push(keuze.samen === 'aaneen' ? 'in het hart tegen elkaar' : 'in het hart met ruimte');
  const zin = `De raad besluit over het bouwen: ${d.join(', ') || 'alles blijft zoals het is'}`;
  s.kroniek.push({ jaar: s.jaar, wat: zin }); return zin;
}
export function slaBouwOver(s) { s.bouwLaterJaar = s.jaar; }   // later: volgend jaar komt het weer op tafel
