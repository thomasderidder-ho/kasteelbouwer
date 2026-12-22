/* Kasteelbouwer – de spelregels van het settler-spel, zonder beeld.
   Het scherm (settler/js/settler.js) en de testspelers roepen dezelfde functies op, zodat ze hetzelfde spel spelen.
   Elke functie past de toestand s aan en geeft een lijst gebeurtenissen terug; het scherm maakt daar meldingen, muziek en figuren van.
     speeldag(s, vrij)        één dag bouwen en dragen → { hand, gebeurt }
     seizoenEinde(s)          seizoen afsluiten (ambachten, kunde, eco, bewoners, wensen, schip) → { gebeurt }
     winGebruik(s, cel, mat)  een vracht van een winplaats: raapplaatsen en leemputten raken op → gebeurtenis of null
     winOp(s, cel, mat)       een winplaats geeft dit materiaal niet meer (bv. de bomen zijn op)
     standVan(s, wz)          nederzetting … bloeiend dorp (alleen stijgen), met s.stand
   Gebeurtenis: { soort, ... } met soort 'klaar' | 'uitgeput' | 'ambacht' | 'kroniek' | 'schip' | 'geenPlaats' | 'vertrek' | 'stand' | 'oogst'. */
import * as H from './handel.js';
import * as WP from './werkplaats.js';
import * as KL from './kalender.js';
import * as HA from './handen.js';
import * as GZ from './gezinnen.js';
import * as DB from './dorpsbouw.js';
import * as E from './eco.js';
import * as BW from './bouw.js';
import * as GA from './gaard.js';
import { bewoners } from './bots.js';
import { K } from '../../wereld/js/world.js';

export const UIT = { raapsteen: 40, leem: 30 };   // vrachten tot een raapplaats of leemput op is

export const STAND = [
  { naam: 'nieuwe plek', ok: () => true },
  { naam: 'nederzetting', ok: s => s.huizen >= 3 },
  { naam: 'gehucht', ok: (s, wz) => s.mensen >= 20 && wz >= .55 },
  // dorp: genoeg mensen, zeker water, en een plek om samen te komen (of zoveel mensen dat het plein vanzelf ontstaat)
  { naam: 'dorp', ok: (s, wz) => s.mensen >= 30 && wz >= .58 && (s.gebouwen.put || s.gebouwen.stortbak || s.bron.soort >= 2) && (s.mem?.plein || s.gebouwen.kapel || s.mensen >= 45) },
  { naam: 'bloeiend dorp', ok: (s, wz) => s.mensen >= 55 && wz >= .68 && s.gebouwen.graanschuur && (s.gebouwen.kapel || s.gebouwen.markt || s.gebouwen.fontein) },
];
export const STANDZIN = { nederzetting: 'De eerste hutten staan. Dit is nu een nederzetting.', gehucht: 'Er wonen nu genoeg mensen voor een gehucht. Het leven wordt rustiger.', dorp: 'Met water dichtbij en een plek om samen te komen is het nu een echt dorp.', 'bloeiend dorp': 'Volle schuren, een plek voor feesten: het dorp bloeit.' };

/* de stand stijgt alleen; geeft de naam, en een gebeurtenis als ze net steeg */
export function standVan(s, wz) {
  let k = 0; while (k + 1 < STAND.length && STAND[k + 1].ok(s, wz)) k++;
  if (k > (s.stand || 0)) { s.stand = k; const naam = STAND[k].naam; s.kroniek.push({ jaar: s.jaar, wat: STANDZIN[naam] }); return { naam, gestegen: { soort: 'stand', naam, zin: STANDZIN[naam] } }; }
  return { naam: STAND[s.stand || 0].naam, gestegen: null };
}

/* wat er gebeurt als een project af is: een afgewerkte weg wordt echt verhard, een vervulde wens verdwijnt */
function naKlaar(s, pr) {
  const P = BW.PLAN[pr.soort]; pr.afT = s.jaar * 4 + s.seizoen;
  if (pr.soort === 'burchtpuin') { s.burcht = { ...(s.burcht || {}), fase: 'open' }; s.voorraad.steen = (s.voorraad.steen || 0) + 30; s.kroniek.push({ jaar: s.jaar, wat: 'De poort van de oude burcht is vrij. Het puin was goede, gekapte steen: genoeg voor veel nieuwe muren.' }); }
  if (pr.soort === 'weg') { for (const i of pr.cellen) if (!s.r.rivier?.[i]) s.W.weg[i] = Math.max(s.W.weg[i], 2); E.herreken(s); }
  if (pr.gevraagd && !P.win && !P.land) s.wensen = (s.wensen || []).filter(w => w !== P.wens);
  const water = (pr.soort === 'hut' || pr.soort === 'huis') ? naarWater(s, pr.werf) : null;
  return { soort: 'klaar', pr, wens: pr.gevraagd ? P.wens : null, water };
}
/* het dorp groeit naar het water: een nieuw huis vlak bij betere bron of een rivier maakt die het water van het dorp.
   Zo kun je een slechte plek te boven komen door verder te bouwen in de goede richting. */
export function naarWater(s, huis) {
  const w = s.w, r = s.r, b = s.bron; let best = null;
  for (let i = 0; i < r.N; i++) { const st = r.waterSoort[i]; if (!st || st <= b.soort) continue; if (Math.abs(s.dist[i] - s.dist[huis]) > 4) continue; const d = hexD(w, huis, i); if (d > 3) continue;
    if (!best || st > best.soort || (st === best.soort && d < best.d)) best = { soort: st, d, cel: i }; }
  if (!best) return null;
  const zeker = best.soort === 2 ? (r.bronnen?.find(q => hexD(w, q.cel, best.cel) <= 2)?.zeker ?? .6) : 1;
  s.bron = { ...b, soort: best.soort, d: Math.max(1, best.d + 1), cel: best.cel, zeker, via: huis };
  s.kroniek.push({ jaar: s.jaar, wat: best.soort === 3 ? 'Met de nieuwe huizen bij de rivier heeft het dorp nu water het hele jaar' : 'Met de nieuwe huizen bij de bron haalt het dorp nu daar zijn water' });
  return { cel: best.cel, soort: best.soort };
}
/* waar zou het beter wonen zijn? de dichtste goede plek (plekkenkaart) binnen bereik van het dorp */
export function betereZone(s) {
  if (s.bron.soort >= 3 || (s.bron.soort === 2 && s.bron.zeker >= .6)) return -1;
  let best = -1; for (let i = 0; i < s.r.N; i++) if (s.dist[i] >= 3 && s.dist[i] <= 20 && plekKlasse(s.r, i).k === 3 && (best < 0 || s.dist[i] < s.dist[best])) best = i;
  return best;
}

export function winOp(s, cel, mat) {
  const g = s.win?.get(cel); if (!g) return null;
  const rest = g.filter(x => x !== mat); if (rest.length) s.win.set(cel, rest); else s.win.delete(cel);
  if (mat === 'raapsteen') for (const c of [cel, ...s.w.nb[cel]]) s.r.grond[c] = Math.min(1, s.r.grond[c] + .1);   // schoongeraapt land is beter voor een akker
  return { soort: 'uitgeput', cel, mat, winSoort: mat === 'hout' || mat === 'takken' ? 'houthakker' : mat === 'raapsteen' ? 'raapplaats' : 'leemput' };
}

/* telt de vrachten per winplaats; raapplaats en leemput raken op na UIT vrachten */
export function winGebruik(s, cel, mat) {
  const n = ((s.winGebruik ||= {})[cel] = (s.winGebruik[cel] || 0) + 1);
  return UIT[mat] && n >= UIT[mat] ? winOp(s, cel, mat) : null;
}
export const winTeller = (s, cel) => s.winGebruik?.[cel] || 0;

/* één speldag: bouwen en dragen (bouw.js), afgewerkte projecten, uitgeputte winplaatsen */
export function speeldag(s, vrij) {
  const klaarVoor = new Set(s.projecten.filter(p => p.fase === 'klaar').map(p => p.id)), gebeurt = [];
  const hand = BW.dag(s, vrij);
  for (const pr of s.projecten) if (pr.fase === 'klaar' && !klaarVoor.has(pr.id)) gebeurt.push(naKlaar(s, pr));
  const vracht = new Map(); for (const h of hand) if ((h.wie === 'drager' || h.wie === 'ezel') && s.win?.has(h.van)) vracht.set(h.van, h.last);
  for (const [cel, m] of vracht) { const g = winGebruik(s, cel, m); if (g) gebeurt.push(g); }
  // de kalender: een dag verder; begint er een nieuw van de zes seizoenen, dan gebeurt wat bij die overgang hoort
  s.dagNr = (s.dagNr || 0) + 1; s.jdag = (KL.jdag(s) + 1) % KL.JAAR; if (s.jdag % KL.DAGEN6 === 0) gebeurt.push(...zesdeOvergang(s, KL.zesde(s.jdag)));
  return { hand, vracht, gebeurt };
}

/* hoeveel mensen het schip in de lente meebrengt: alleen als het dorp gezond is, en alleen wie onderdak vindt */
export function lenteSchip(s) {
  const wz = E.welzijn(s), wil = wz.totaal > .5 && s.honger < .05 && s.dorst < .05 ? 2 + Math.floor(s.R() * 4) : 0;
  const n = Math.min(wil, Math.max(0, Math.round(s.huizen * s.p.huis.plaats + 3 - s.mensen)));
  if (n) { s.mensen += n; s.kroniek.push({ jaar: s.jaar, wat: `Met het schip komen ${n} nieuwe mensen: ze hoorden dat het hier goed leven is` }); }
  return { wil, n };
}

/* soort van een kroniekregel, voor muziek en tekens (één plek in plaats van zoeken in de tekst op het scherm) */
export function soortVan(wat) { const t = wat.toLowerCase(); return /droog/.test(t) ? 'droogte' : /overstro|water/.test(t) ? 'overstroming' : /storm/.test(t) ? 'storm' : /vestigt/.test(t) ? 'ambacht' : /vertrek/.test(t) ? 'vertrek' : 'herstel'; }

/* de overgang naar een nieuw van de zes seizoenen (k = het nieuwe): wat het vorige opleverde, en wat het nieuwe brengt.
   Groeitijd: de zee is open, het schip komt met mensen en handelaars. Oogsttijd: het schip vaart weg. */
export function zesdeOvergang(s, k) {
  const k0 = s.kroniek.length, oud = (k + 5) % 6, gebeurt = [{ soort: 'zesde', k, naam: KL.ZES[k].naam }];
  gebeurt.push(...WP.seizoen(s, oud, BW.KU));
  if (k === 3) { const sch = lenteSchip(s); gebeurt.push({ soort: 'schip', ...sch, handel: H.komen(s) }); if (sch.wil > sch.n) gebeurt.push({ soort: 'geenPlaats', n: sch.wil - sch.n });
    if (s.vertrokken) gebeurt.push({ soort: 'vertrek', n: s.vertrokken }); }
  if (k === 4) H.weg(s);
  if (k === 3) { const a = HA.aanbodArbeiders(s); if (a) { s.arbeidersAanbod = a; gebeurt.push({ soort: 'arbeiders', ...a }); } }
  if (k === 4) s.arbeidersAanbod = null;
  if (k === 0) { const o = ontdekking(s); if (o) gebeurt.push(o); if (DB.herdek(s)) gebeurt.push({ soort: 'herdekt' }); for (const p of s.projecten) if (p.riet && p.fase === 'klaar' && !p.versleten && s.jaar - (p.af?.jaar ?? s.jaar) >= BW.RIET_SLIJT) { p.versleten = true; s.kroniek.push({ jaar: s.jaar, wat: `De ${p.naam.toLowerCase()} is verweerd. Een stenen muur zou blijven staan.` }); } verbind(s); const g = GZ.jaar(s, lagenMax, erf); if (g.length) gebeurt.push({ soort: 'aanbouw', lijst: g }); }
  if (k === 5) { gebeurt.push({ soort: 'oogst' }); HA.feest(s); { const up = GZ.renoveer(s, zone); if (up?.length) gebeurt.push({ soort: 'aanbouw', lijst: up }); } }   // het einde van de Oogsttijd: feest
  for (const x of s.kroniek.slice(k0)) if (!gebeurt.some(g => g.zin === x.wat)) gebeurt.push({ soort: 'kroniek', wat: x.wat, aard: soortVan(x.wat) });
  return gebeurt;
}

/* het einde van een kwartaal (de landbouw in eco.js), in een vaste volgorde */
export function seizoenEinde(s, opt = {}) {
  const k0 = s.kroniek.length, z = s.seizoen, mensen0 = s.mensen, gebeurt = [];
  const amb = BW.nieuweAmbachten(s); BW.KU.seizoen(s); E.seizoen(s); if (opt.bewoners !== false) bewoners(s);
  if (amb) gebeurt.push({ soort: 'ambacht', amb });
  if (s.seizoen === 2) s.wensen = E.wensen(s);
  for (const k of s.kroniek.slice(k0)) gebeurt.push({ soort: 'kroniek', wat: k.wat, aard: soortVan(k.wat) });
  { const bg = E.boomGunst(s); if (z === 3 && bg.eten > 0) s.voorraad.graan = (s.voorraad.graan || 0) + bg.eten * s.mensen; if (z === 0 && bg.munten > 0) s.munten = (s.munten || 0) + bg.munten; }
  GZ.bij(s);
  const bij = Math.round(s.mensen) - Math.round(mensen0); if (bij > 0) gebeurt.push({ soort: 'groei', n: bij });
  return { gebeurt, vorig: z };
}

/* ---------- waar mag wat: dezelfde regel voor het scherm en de testspelers ---------- */
export const hexD = (w, a, b) => { const ax = a % w.W, ay = a / w.W | 0, bx = b % w.W, by = b / w.W | 0, q1 = ax - (ay - (ay & 1)) / 2, q2 = bx - (by - (by & 1)) / 2, dq = q1 - q2, dr = ay - by; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
const VAST = new Set([K.HUIS, K.HOF, K.PLEIN]);
export const WINNEE = { houthakker: 'Hier staan te weinig bomen of struiken.', raapplaats: 'Hier liggen geen losse stenen.', leemput: 'Hier is geen klei of vette aarde.' };
export const LANDNEE = { akker: 'Hier is de grond te mager, te steil of te nat voor een akker.', tuin: 'Een moestuin vraagt goede grond en water dichtbij.', weide: 'Hier groeit te weinig gras voor een weide.', gespaard: 'Hier staat geen bos om te sparen.', hooi: 'Hooien kan alleen op vlak grasland.', gaard: 'Hier slaat geen enkele boomsoort goed aan: te steil, te hoog of te zout.' };
/* null als het mag, anders de reden in een zin voor het kind.
   ctx: { ontdekt (0/1/2 per cel, of leeg = alles gekend), ruines: [cel], start: bool (eerste hutten), bomenBij(cel, ringen) → bomen } */
export function plekFout(s, soort, i, ctx = {}) {
  const w = s.w, r = s.r, k = w.kind[i], hd = (a, b) => hexD(w, a, b);
  if (soort === 'burchtpuin') return ctx.poort != null && hd(i, ctx.poort) <= 2 ? null : 'Tik bij de poort van de oude burcht.';
  if (soort === 'brug') return i < 0 || k === K.ZEE ? 'Daar is de zee.' : s.dist[i] > 26 ? 'Te ver van het dorp.' : s.projecten.some(p => p.fase !== 'klaar' && p.cellen.includes(i)) ? 'Daar wordt al gebouwd.' : null;
  if (i < 0 || k === K.ZEE || k === K.RIVIER || VAST.has(k)) return 'Daar staat al iets of het is water.';
  // kloven (Thomas 21 dec 21:18): niets bouwen in de kloof, en geen huis, schuur of tuinmuur die over de rand hangt
  if (w.kloof?.[i] && !BW.PLAN[soort]?.land) return 'Dat is een kloof. Daar kan je niet bouwen. Over de kloof kan wel een brug.';
  if (w.kloof?.[i] && BW.PLAN[soort]?.land && soort !== 'bosrust') return 'In de kloof is het te steil en te donker voor een veld.';
  if (!BW.PLAN[soort]?.land && !['weg', 'pad', 'uitkijk'].includes(soort) && randKloof(s, i)) return 'Te dicht bij de rand van de kloof: de muren zouden over de rand hangen. Een stapje verder kan het.';
  if (['veldmuur', 'omheining', 'tuin'].includes(soort) && randKloof(s, i, 3)) return 'Hier valt het land steil weg. Een muur of tuin zou er over de rand hangen.';
  if ((ctx.ruines || []).includes(i) && !(soort === 'huis' && (ctx.ruinesKlein || []).includes(i))) return soort === 'huis' ? 'Daar liggen oude muren die de bewoners nog niet kennen.' : 'Daar liggen de oude muren. Een stenen huis kan erop verder bouwen.';
  if (s.boom != null && hd(s.boom, i) <= 1 && !BW.PLAN[soort]?.land) return 'Daar groeit de dorpsboom: hij heeft ruimte nodig.';
  if (s.pleinVrij?.includes(i) && !BW.PLAN[soort]?.land && !['plein', 'kapel', 'fontein', 'markt', 'weg', 'pad'].includes(soort)) return 'Hier blijft het plein rond de dorpsboom vrij. Daar komen later de jaarmarkten.';
  if (s.dist[i] > (BW.PLAN[soort]?.werk ? (['visplaats', 'zoutpan'].includes(soort) ? 80 : 45) : 26)) return 'Te ver van het dorp.';   // een werkplaats staat bij haar grondstof, mag verder
  if (s.projecten.some(p => (p.fase !== 'klaar' || BW.PLAN[p.soort].vast) && (p.cellen.includes(i) || p.werf === i))) return 'Daar wordt al gebouwd.';
  if (i === s.c) return 'Dat is het plein.';
  if (!BW.PLAN[soort]?.land && !['weg', 'pad', 'plein'].includes(soort) && toegangen(s, i) < OPEN.toegang) return 'Dan raakt het plein te veel ingesloten. Een plein heeft minstens twee toegangen nodig.';
  if (!ctx.onteigen && soort !== 'huis' && s.projecten.some(p => (p.aanbouw || []).some(a => a.cel === i))) { const pv = GZ.prive(s, i, erf); return `Hier staat de ${pv?.aanbouw || 'aanbouw'} van de familie ${pv?.naam || ''}. Je kan dit stuk onteigenen: dan bouwen ze meteen ergens anders.`; }
  // een huis (5,8 × 4,7 m) reikt tot in de buurcellen: daar mag geen ander bouwwerk of plein staan, en omgekeerd
  if (!BW.PLAN[soort]?.land && !['weg', 'pad'].includes(soort)) { const vast = j => s.projecten.some(p => !BW.PLAN[p.soort]?.land && p.soort !== 'weg' && (p.werf === j || (p.soort !== 'plein' && p.cellen.includes(j))));
    const huisBij = j => s.projecten.some(p => (p.soort === 'huis' || p.soort === 'hut') && (p.werf === j || p.cellen.includes(j)));
    const zn = zone(s, i);
    if (soort === 'huis' && zn === 'kern') {   // in de kern mogen huizen tegen elkaar en aan het plein staan, als er een doorgang blijft
      if (w.nb[i].includes(s.boom)) return 'Daar groeit de dorpsboom: hij heeft ruimte nodig.';
      const vrij = w.nb[i].filter(j => !vast(j) && w.kind[j] !== K.ZEE && w.kind[j] !== K.RIVIER).length;
      if (vrij < Math.min(richt(s, i).doorgang, w.nb[i].length)) return 'Zo zit het huis helemaal ingesloten. Laat aan minstens één kant een doorgang.';
      if (w.nb[i].some(j => s.projecten.some(p => (VUIL.has(p.soort) || BW.PLAN[p.soort]?.werk) && p.werf === j))) return 'In de kern mag een huis tegen een ander huis, maar niet tegen een oven of werkplaats.';
      if (w.nb[i].some(j => s.projecten.some(p => (p.soort === 'huis' || p.soort === 'hut') && p.werf === j))) return 'Zo staan de huizen op elkaar. Eén cel verder kan het huis met een muur tegen het buurhuis aansluiten.';   // een huis van 5,8 × 4,7 m beslaat ook zijn buurcellen: aansluiten = 2 cellen tussen de middens
      if (BW.bovenOp(s, i) == null && teDicht(s, i, vast)) return 'Hier wordt het te dicht. Laat open ruimte voor een pleintje, een boom of een tuin.'; }
    else if (soort === 'huis' && zn !== 'kern' && s.projecten.some(p => (p.soort === 'huis' || p.soort === 'hut') && p.werf !== i && hd(p.werf, i) <= richt(s, i).randAfstand - 1 && !(BW.bovenOp(s, i) === p.id))) return 'Aan de rand krijgt elk huis een eigen erf met een tuin. Zet het iets verder van het buurhuis.';
    else if (soort === 'huis' && w.nb[i].some(j => vast(j) || s.pleinVrij?.includes(j) || j === s.boom)) return 'Aan de rand van het dorp heeft een huis ruimte rond zich nodig: een erf en een tuin. Dichter bij het plein mogen huizen tegen elkaar.';
    if (soort !== 'huis' && soort !== 'hut' && !ctx.onteigen) { const pv = GZ.prive(s, i, erf); if (pv && (pv.aanbouw || zn !== 'kern')) return `Hier ligt het erf van de familie ${pv.naam || ''}${pv.aanbouw ? ` met hun ${pv.aanbouw}` : ''}. Je kan dit stuk onteigenen: dan bouwen ze meteen ergens anders.`; }
    if (soort !== 'huis' && w.nb[i].some(huisBij) && zn !== 'kern' && !ctx.onteigen) return 'Te dicht bij een huis. Laat er wat ruimte rond.'; }
  if (soort === 'uitkijk') { if (zone(s, i) === 'buiten') return 'Een uitkijkterras hoort aan de rand van het dorp.'; if (uitzicht(s, i).val < OPEN.val) return 'Van hier zie je niet ver genoeg. Zoek een plek waar het land wegvalt.'; }
  if (ctx.start && soort === 'hut' && hd(i, s.c) > 4) return 'Dichter bij het plein: de eerste hutten staan dicht bij elkaar.';
  const PL = BW.PLAN[soort];
  if (PL.werk) { if (ctx.ontdekt && ctx.ontdekt[i] < 2) return 'Dit land kennen de bewoners nog niet goed. Stuur eerst verkenners.'; const WK = WP.WERK[soort]; if (!WK.kan(s, i)) return `Een ${WK.naam.toLowerCase()} hoort ${WK.waar}.`; }
  if (PL.win) {
    if (ctx.ontdekt && ctx.ontdekt[i] < 2) return 'Dit land kennen de bewoners nog niet goed. Stuur eerst verkenners.';
    if (!(s.reis.d[i] < 120)) return 'Te ver om elke dag heen en weer te lopen.';
    if (s.win?.has(i) || s.projecten.some(p => p.werf === i)) return 'Daar is al een werkplek.';
    if (PL.win === 'houthakker' && hd(i, s.c) < 3) return 'Zo dicht bij het plein staan geen bomen om te kappen.';
    if (!BW.WIN[PL.win].kan(s, i)) return WINNEE[PL.win];
    if (PL.win === 'houthakker' && ctx.bomenBij && (ctx.bomenBij(i, 5) || []).length < 3) return 'Hier groeien vooral struiken: genoeg voor takken, maar te weinig echte bomen voor hout. Kies een plek in het bos.';
    return null;
  }
  if (PL.gebruik) return E.kanGebruik(s, i, PL.gebruik) ? null : LANDNEE[PL.gebruik];
  if (soort === 'terras') return r.helling[i] >= 1 && r.helling[i] <= 3 ? null : 'Een terras hoort op een helling.';
  if (PL.werk && ['watermolen', 'visplaats', 'zoutpan'].includes(soort)) return r.helling[i] <= 2 ? null : 'Te steil om er te werken.';   // aan het water: nat mag
  if (PL.vast) return r.bouwbaar[i] && r.helling[i] <= 1 ? null : 'Te steil of te nat om op te bouwen.';
  return null;
}
/* de dichtste goede plek (in reistijd) voor een soort, of -1 */
export function dichtstePlek(s, soort, ctx = {}, behalve = -1) { let b = -1; for (let i = 0; i < s.w.N; i++) if (i !== behalve && !plekFout(s, soort, i, ctx) && (b < 0 || s.reis.d[i] < s.reis.d[b])) b = i; return b; }

/* een nieuw dorp zoals het scherm het sticht: in de lente, zonder huizen, de bewoners bouwen niet zelf */
export function nieuwDorp(w, r, cel, seed) { const s = E.sticht(w, r, cel, seed, {}); BW.bouwLaag(s); s.seizoen = 2; s.jdag = KL.START; s.ezels = 1; s.zelfHuizen = false; s.huizen = 0; return s; }

/* ---------- de plekkenkaart: achter de schermen weet het spel wat een goede, matige of slechte woonplek is ----------
   De verkenners vertellen het onderweg (ballonnen met een kleur) en bij het kiezen van een plek.
   3 goed, 2 matig, 1 slecht, 0 geen woonplek (zee, rivier, te steil). */
export const KLASSE = ['', 'slecht', 'matig', 'goed'];
export function plekKlasse(r, i) {
  if (!r.bouwbaar[i] || r.helling[i] > 2) return { k: 0, waarom: '' };
  const wz = r.waterZeker[i], vlak = r.helling[i] <= 1, grond = r.grond[i];
  if (wz >= .5 && vlak && grond >= .3) return { k: 3, waarom: r.waterSoort[i] === 3 ? 'Goede plek: een rivier en vlak land' : 'Goede plek: zeker water en vlak land' };
  if (wz < .2) return { k: 1, waarom: r.waterSoort[i] === 1 ? 'Een beek die in de zomer droogvalt' : 'Geen zeker water dichtbij' };
  return { k: 2, waarom: wz < .5 ? 'Water, maar onzeker in de zomer' : !vlak ? 'Water, maar steil land' : 'Water, maar arme grond' };
}

/* ontdekkingen die het dorp zelf doet, na genoeg ervaring. Tongewelf: wie met kalk metselt en al enkele stenen huizen bouwde,
   leert een gewelf slaan; nieuwe huizen krijgen dan een tongewelf (koel, geen balken nodig), dat later gewit kan worden.
   Nieuws van handelaars (s.kennis) maakt de kans groter. */
const huizenKlaar = s => s.projecten.filter(p => p.soort === 'huis' && p.fase === 'klaar').length;
export const ONTDEK = {
  // zonnedoek (Thomas 22 dec): wie stof heeft, spant in de zomer doeken over loggia en steegjes
  zonnedoek: { naam: 'het zonnedoek', zin: 'Iemand spant een oud doek tussen twee huizen tegen de middagzon. Het steegje eronder blijft koel. Voortaan hangen er in de zomer doeken, waar eerst rieten matten hingen.',
    kan: s => s.mensen >= 30 && (s.ambacht.weefster || (s.voorraad.stof || 0) >= 2) && huizenKlaar(s) >= 6, kans: .35 },
  // windhaag (Thomas 22 dec): na een storm of na jaren wind leren ze dat een haag de tuinen spaart
  windhaag: { naam: 'de windhaag', zin: 'Na de wind zien de bewoners dat de tuin achter de oude rietkraag gespaard bleef. Ze planten hagen van cipres en tamarisk aan de windzijde. Over een paar jaar staan ze hoog en beschutten ze akkers, tuinen en bomen.',
    kan: s => s.jaar >= 3 && ((s.stormen || 0) >= 1 || s.jaar >= 6) && [...s.cellen.values()].filter(u => u === 'tuin' || u === 'akker' || GA.isGaard(u)).length >= 4, kans: .3 },
  waterrad: { naam: 'het waterrad', zin: 'Een timmerman en een metselaar bedenken samen een waterrad: de beek kan de molensteen draaien. Het is duur en veel werk, maar een groeiend stadje heeft meer meel nodig dan een ezel kan malen.',
    kan: s => s.mensen >= 80 && s.ambacht.timmerman && s.ambacht.metselaar && s.ambacht.molenaar && (s.stand || 0) >= 5, kans: .25 },
  // de windmolen op de kam: voor een groot dorp zonder beek voor een waterrad (upgrades, Thomas 21 dec)
  windmolen: { naam: 'de windmolen', zin: 'Een timmerman en de molenaar bouwen een molen die de wind laat werken: wieken van zeildoek op een stenen toren. Op een kam boven het dorp maalt hij het graan, ook in de zomer als de beek droog staat.',
    kan: s => s.mensen >= 60 && s.ambacht.timmerman && s.ambacht.molenaar && s.projecten.some(p => p.soort === 'watermolen' && p.fase === 'klaar') && s.ontdekking?.waterrad == null, kans: .3 },
  zadeldak: { naam: 'het zadeldak', zin: 'De timmerlui leren spanten zetten: een schuin dak met twee kanten. Het regenwater loopt beter af dan van een plat dak. Waar genoeg hout is, krijgen nieuwe huizen een zadeldak.',
    kan: s => (s.ambacht.timmerman || s.kunde?.keuze?.hout === 'timmer' || s.projecten.filter(p => p.soort === 'graanschuur' && p.fase === 'klaar').length >= 2) && (s.profiel?.hout ?? 0) > 6 && huizenKlaar(s) >= 2, kans: .4 },
  pannendak: { naam: 'dakpannen', zin: 'De pottenbakker bakt pannen van de klei van het eiland. Nieuwe zadeldaken krijgen pannen, en oude huizen worden stilaan opnieuw gedekt. De kleur volgt de klei.',
    kan: s => (s.ambacht.pottenbakker || s.ploeg?.keuze === 'vast') && (s.profiel?.klei ?? 0) > 0 && s.ontdekking?.zadeldak != null && huizenKlaar(s) >= 3, kans: .35 },
  tongewelf: { naam: 'het tongewelf', zin: 'Een metselaar ontdekt hoe je een tongewelf slaat: een gebogen stenen dak, koel in de zomer en zonder balken. Nieuwe huizen krijgen voortaan een gewelf; later kan je ze witten.',
    kan: s => { const n = s.projecten.filter(p => p.soort === 'huis' && p.fase === 'klaar').length; return (s.gebouwen.kalkoven || s.kunde?.keuze?.steen === 'kalk' || s.voorraad.kalk >= 4) && (s.ambacht.metselaar ? n >= 4 : n >= 8) && s.jaar >= 5; }, kans: .35 },
};
/* daken evolueren: zie dorpsbouw.herdek (15 % per jaar, hoogste rang en oudste eerst) */
export function ontdekking(s) {
  const O = s.ontdekking ||= {};
  for (const [k, d] of Object.entries(ONTDEK)) { if (O[k] != null || !d.kan(s)) continue;
    if (s.R() < d.kans + .1 * (s.kennis || 0)) { O[k] = s.jaar; s.kroniek.push({ jaar: s.jaar, wat: `Ontdekt: ${d.naam}` }); return { soort: 'ontdekking', id: k, zin: d.zin }; } }
  return null;
}

/* dorpskern en dorpsrand (Thomas 21 dec 16:00). De kern ligt rond het plein en de dorpsboom: daar staan huizen tegen elkaar,
   met gedeelde muren en gevels aan het plein. De rand heeft erven en tuinen rond elk huis. Groeit het dorp, dan schuift de
   rand op: wat eerst rand was, wordt kern. Pas vanaf 6 woningen is er een kern. */
/* Open ruimte (Thomas 21 dec 16:06: voldoende grote tuinen en open ruimte voor pleinen en bomen).
   Kern: binnen 2 cellen rond een nieuw huis blijft minstens OPEN.kern van het land open (straatjes, pleintjes, bomen, hoven).
   Rand: huizen staan minstens OPEN.randAfstand cellen uit elkaar, zodat elk huis een eigen ring van erf en tuin heeft.
   erf(s, p) = de vrije buurcellen van een huis: daar tekent de wereld het erf, de tuin en een boom. */
export const OPEN = { kern: .3, randAfstand: 6, toegang: 2, val: 6, valBereik: 6, doorgang: 4 };
/* Richtwaarden, geen dwang (Thomas 21 dec 21:16, uit de dorpsplanner: "zal steeds afhankelijk zijn van context").
   De getallen in OPEN gelden op vlak, ruim land. Op een helling of waar weinig bouwgrond is, schuiven de huizen dichter:
   randhuizen tot de helft dichter (minstens 3), de kern iets voller, een doorgang van 3 vrije buren volstaat. */
export function richt(s, i) {
  const w = s.w, r = s.r, hel = r.helling?.[i] || 0, rond = new Set([i]);
  for (let k = 0; k < 3; k++) for (const c of [...rond]) for (const j of w.nb[c]) rond.add(j);
  const land = [...rond].filter(j => w.kind[j] !== K.ZEE && w.kind[j] !== K.RIVIER), goed = land.filter(j => r.bouwbaar?.[j] !== 0 && (r.helling?.[j] || 0) <= 1).length / Math.max(1, rond.size);
  const krap = (hel >= 2 ? .6 : hel >= 1 ? .85 : 1) * (goed < .35 ? .65 : goed < .55 ? .85 : 1);
  const samen = s.bouwKeus?.samen, sk = samen === 'aaneen' ? .6 : samen === 'los' ? 1.5 : 1;   // de bouwraad: in de kern dichter of ruimer
  return { randAfstand: Math.max(3, Math.round(OPEN.randAfstand * krap)), kern: Math.min(.6, OPEN.kern * (krap < .8 ? .7 : 1) * sk), doorgang: krap < .8 ? 3 : OPEN.doorgang, krap };
}
/* Uitzicht van een cel: hoeveel meter het land binnen valBereik cellen wegvalt en in welke richting (hoek = atan2(dz, dx) in wereldmeters,
   naar de laagste cel). Een uitkijkterras vraagt minstens OPEN.val meter val. */
export function uitzicht(s, i) {
  const w = s.w; let laag = i, d = new Map([[i, 0]]), rij = [i];
  while (rij.length) { const c = rij.shift(), dc = d.get(c); if (dc >= OPEN.valBereik) continue; for (const j of w.nb[c]) if (!d.has(j)) { d.set(j, dc + 1); rij.push(j); if (w.hm[j] < w.hm[laag]) laag = j; } }
  return { val: w.hm[i] - Math.max(0, w.hm[laag]), laag, hoek: w.cx ? Math.atan2(w.cz(laag) - w.cz(i), w.cx(laag) - w.cx(i)) : 0 };
}
/* Toegangen tot het plein (Thomas 16:27: een plein heeft minstens 2 toegangen). De ring = landcellen die aan het plein grenzen.
   Een toegang = een aaneengesloten stuk vrije ring; een brede opening (4+ cellen) telt dubbel. Is de hele ring vrij, dan telt dat als ruim genoeg. Geeft het aantal
   toegangen dat overblijft als er op cel i gebouwd wordt (Infinity als i niet aan het plein ligt). */
export function toegangen(s, i) {
  const w = s.w, pl = new Set([...(s.pleinVrij || []), ...(s.boom != null ? [s.boom] : [])]); if (!pl.size) return Infinity;
  const ring = new Set(); for (const c of pl) for (const j of w.nb[c]) if (!pl.has(j) && w.kind[j] !== K.ZEE && w.kind[j] !== K.RIVIER) ring.add(j);
  if (!ring.has(i)) return Infinity;
  const dicht = j => j === i || VAST.has(w.kind[j]) || s.projecten.some(p => !BW.PLAN[p.soort]?.land && !['weg', 'pad', 'plein'].includes(p.soort) && (p.werf === j || p.cellen.includes(j)));
  const vrij = [...ring].filter(j => !dicht(j)); if (vrij.length === ring.size) return Infinity;
  let n = 0; const gezien = new Set();
  for (const j of vrij) { if (gezien.has(j)) continue; let len = 1; const st = [j]; gezien.add(j); while (st.length) { const c = st.pop(); for (const k of w.nb[c]) if (ring.has(k) && !gezien.has(k) && !dicht(k)) { gezien.add(k); st.push(k); len++; } } n += len >= 4 ? 2 : 1; }   // een brede opening (4+ cellen) is ruim genoeg voor twee
  return n;
}
/* Bouwlagen (Thomas 16:27: regel over bouwhoogte en bouwlagen; referentie hoogstens 2 bouwlagen).
   Kern: hoogstens 2 lagen. Rand en buiten: 1 laag met zolder. De kapel(toren) is de enige uitzondering. Op een helling telt de bergzijde. */
export const LAGEN = { kern: 2, rand: 1, buiten: 1, laagHoogte: 2.8 };
export const lagenMax = (s, i) => LAGEN[zone(s, i)] ?? 1;   // Thomas 16:21: rand 6 cellen, testen in de dorpsplanner
function teDicht(s, i, vast) {
  const w = s.w, rond = []; for (const j of w.nb[i]) for (const k of [j, ...w.nb[j]]) if (!rond.includes(k)) rond.push(k);
  const land = rond.filter(j => w.kind[j] !== K.ZEE && w.kind[j] !== K.RIVIER);
  const bebouwd = land.filter(j => j === i || vast(j) || j === s.boom).length;
  return land.length >= 6 && 1 - bebouwd / land.length < richt(s, i).kern;
}
export const onteigenbaar = (s, soort, i) => soort !== 'huis' && soort !== 'hut' && !!GZ.prive(s, i, erf);
export const onteigen = (s, cellen) => GZ.onteigen(s, cellen, lagenMax, erf);
/* ligt cel i aan een steile rand (een buur minstens 'val' niveaus lager, of een kloof ernaast)? */
export function randKloof(s, i, val = 2) { const r = s.r, w = s.w; return w.nb[i].some(j => w.kloof?.[j] || r.lev[i] - r.lev[j] >= val); }
export function erf(s, p) {
  const w = s.w, bezet = j => s.projecten.some(q => !BW.PLAN[q.soort]?.land && q.soort !== 'weg' && q.soort !== 'pad' && q !== p && (q.werf === j || q.cellen.includes(j)));
  return w.nb[p.werf].filter(j => w.kind[j] !== K.ZEE && w.kind[j] !== K.RIVIER && !VAST.has(w.kind[j]) && !w.kloof?.[j] && Math.abs(s.r.lev[j] - s.r.lev[p.werf]) <= 1 && !randKloof(s, j, 3) && !bezet(j) && j !== s.boom && !s.pleinVrij?.includes(j) && !p.cellen.includes(j));
}
const VUIL = new Set(['kalkoven', 'oven', 'houthakker', 'leemput', 'raapplaats', 'meiler']);   // rook, stof of lawaai: niet tegen een woning
export function kernStraal(s) {
  const n = s.projecten.filter(p => (p.soort === 'huis' || p.soort === 'hut') && p.fase === 'klaar').length;
  if (n < 6) return 0; const m = s.boom ?? s.c, plein = Math.max(1, ...(s.pleinVrij || []).map(c => hexD(s.w, c, m)));   // de kern begint aan de rand van het plein
  return Math.min(plein + 7, plein + .5 + Math.sqrt(n) * .5);   // dorpsplanner: a .5, b .5, max +7
}
export function zone(s, i) {
  const m = s.boom ?? s.c, R = kernStraal(s), d = hexD(s.w, i, m);
  if (d <= R) return 'kern';
  // ook waar het al dicht bebouwd is (3 of meer van de 6 buren), schuift de kern op
  if (R > 0 && d <= R + 3 && s.w.nb[i].filter(j => s.projecten.some(p => (p.soort === 'huis' || p.soort === 'hut' || p.soort === 'plein') && (p.werf === j || p.cellen.includes(j)))).length >= 3) return 'kern';
  return d <= R + 6 ? 'rand' : 'buiten';
}

/* verbinden (Thomas 22 dec: woningen, muren en tuinmuren vormen één geheel): bewoners zetten nadien, vanzelf en zonder taak,
   een tuinmuur tussen twee buren op hexafstand 2-3 (kern en rand) (de wereld tekent de lijn tussen de dichtste hoeken, met een poort).
   Nooit over een weg, plein, water of geplande werf; valt weg als dat later verandert. Hoogstens 2 per jaar. */
export function verbindOk(s, v) {
  const a = s.projecten.find(p => p.id === v.tussen[0]), b = s.projecten.find(p => p.id === v.tussen[1]);
  if (!a || !b || a.fase !== 'klaar' || b.fase !== 'klaar') return false;
  const w = s.w, d = w.hexDist(a.werf, b.werf); if (d < 2 || d > 3) return false;
  const tus = []; for (const j of w.nb[a.werf]) { if (w.hexDist(j, b.werf) === d - 1) tus.push(j); if (d === 3) for (const k of w.nb[j]) if (w.hexDist(k, b.werf) === 1 && !tus.includes(k)) tus.push(k); }
  if (!tus.length) return false;
  return tus.every(j => w.kind[j] !== K.ZEE && w.kind[j] !== K.RIVIER && !(s.W?.weg?.[j] > 0) && !s.pleinVrij?.includes(j) && j !== s.boom
    && !s.projecten.some(q => q !== a && q !== b && q.soort !== 'bosrust' && (q.werf === j || q.cellen?.includes(j))));
}
export function verbind(s) {
  s.verbindingen = (s.verbindingen || []).filter(v => verbindOk(s, v));
  const huizen = s.projecten.filter(p => p.soort === 'huis' && p.fase === 'klaar'), al = new Set(s.verbindingen.map(v => v.tussen.join('-')));
  let n = 0;
  for (const a of huizen) for (const b of huizen) { if (n >= 2 || a.id >= b.id || al.has(a.id + '-' + b.id) || s.w.hexDist(a.werf, b.werf) > 3) continue;
    const v = { id: 'vb' + a.id + '-' + b.id, tussen: [a.id, b.id], jaar: s.jaar };
    if (((a.id * 7 + b.id * 13 + s.jaar) % 3) && verbindOk(s, v)) { s.verbindingen.push(v); n++; } }
}
