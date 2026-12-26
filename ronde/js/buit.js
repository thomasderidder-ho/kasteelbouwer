// Wat de kinderen vinden en waar het kamp iets aan heeft: eten, hout, palen, een spoor naar iets nieuws, natte grond voor de waterkuil.
// Wat er nu tekort is, vinden ze eerst. Ze brengen zelf een klein deel mee; de vindplaats blijft bekend, dus wie eten zoekt, haalt de rest.
// Alles is extra: wie niet naar de kinderen kijkt, krijgt het ook. De voordelen zijn klein.
import { TEKST, hoogte, helling, inBeek, klem, DRUIVEN } from './land.js';
import { waterdiepte, waterDragers, erin, isLijn, plekFout } from './kamp.js';
import { VERZAMEL } from './eten.js';
import { VINDEN } from './vinden.js';
import { groeit, leer, kent, SOORT } from './planten.js';

export const PER_GROEP = 1, METSTUREN = 3; // elke groep vindt één keer per seizoen iets nuttigs; stuur je de kinderen zelf ergens heen, dan kan het vaker
const MANDJE = { schelpen: 'schelpen', blad: 'wilde groenten', vijgen: 'vijgen', bramen: 'bramen', kastanjes: 'kastanjes', aardbeiboom: 'boomaardbeien', mirte: 'bessen', asperges: 'asperges' }; if (TEKST.noot) MANDJE.kastanjes = TEKST.noot.eten.naam.toLowerCase();
export const naam = b => b.soort === 'eten' ? MANDJE[b.wat] ?? SOORT[b.wat].naam.toLowerCase() : { hout: 'droge takken', palen: b.wat === 'knot' ? 'dunne palen' : 'twijgen', spoor: VINDEN.find(v => v.id === b.wat)?.titel.toLowerCase(), water: 'natte grond voor een waterkuil' }[b.soort];

const vrij = (R, x, z) => hoogte(x, z) > 1.1 && !inBeek(x, z) && helling(x, z).s < .4 && R.gezien(x, z) && Math.hypot(x - R.kamp.x, z - R.kamp.z) > 15 && !R.plannen.some(p => !p.vernield && !isLijn(p) && erin(p, x, z, 3)) && !Object.values(R.oogst).some(q => Math.hypot(q.x - x, q.z - z) < 8);
function plek(R, bij, straal = 9) { // een vrije plek rond het kamp, of vlak bij het punt dat de speler koos
  for (let n = 0; n < 60; n++) { const a = R.r() * 6.28, d = bij ? R.r() * straal : 18 + R.r() * 26, m = bij || R.kamp, x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d; if (vrij(R, x, z)) return { x: +x.toFixed(1), z: +z.toFixed(1) }; } return null;
}
/* Wilde druiven (Thomas, 26-12-2026: "Gebruiken als oogst vondst door de kinderen"): één keer, in de Droge tijd, als ze rijp zijn. De kinderen gaan naar een rank die echt in het landschap staat:
   eerst de klimmers over een struik of in een els (DRUIVEN), anders een groeiplaats van planten.js, die het beeld daar ook zet. Staat er geen dichtbij, dan zoeken ze zoals altijd. */
const DRUIFVER = 90; // m van het kamp, net binnen het gebied van de kinderen
function druif(R, bij, haalt) {
  if (!SOORT.druif.sz.includes(R.sz)) return null; const kan = q => !inBeek(q.x, q.z) && !inBeek(q.x + 1.5, q.z + 1.4) && hoogte(q.x, q.z) > .8 && R.gezien(q.x, q.z) && !R.plannen.some(p => !p.vernield && !isLijn(p) && erin(p, q.x, q.z, 2)) && (bij ? Math.hypot(q.x - bij.x, q.z - bij.z) < 12 : Math.hypot(q.x - R.kamp.x, q.z - R.kamp.z) < DRUIFVER && haalt(R, q));
  const dichtst = l => l.filter(kan).sort((a, b) => Math.hypot(a.x - R.kamp.x, a.z - R.kamp.z) - Math.hypot(b.x - R.kamp.x, b.z - R.kamp.z))[0]; return dichtst(DRUIVEN) || dichtst(groeit(R).filter(q => q.id === 'druif')) || null;
}
const mist = R => { const n = { twijg: 0, knot: 0 }, l = R.plannen.filter(p => p.klaar == null && !p.vernield && !p.later); for (const p of l) for (const m in n) { const k = p.delen.filter((d, i) => d.mat === m && !p.gezet[i]).length - (p.voorraad[m] || 0); if (k > n[m]) n[m] = k; } return n.knot || n.twijg ? n.knot >= n.twijg ? 'knot' : 'twijg' : null; };

export function nieuweBuit(R, bij = null, haalt = () => true) { // { soort, wat, x, z, n, roep, zin } of null. bij = het punt waar de speler hen heen stuurde
  const nu = (R.buit || []).filter(b => b.nu === R.nu), al = new Set(nu.map(b => b.soort)); if (nu.length >= METSTUREN || !bij && nu.length >= 2) return null; const l = [], nood = R.eten < 1.4, D = nu.some(b => b.wat === 'druif') ? null : druif(R, bij, haalt);
  if (D) l.push({ soort: 'eten', wat: 'druif', x: +D.x.toFixed(1), z: +D.z.toFixed(1), n: nood ? .35 : .12, w: nood ? 5 : 3.4, roep: 'Kijk, druiven! Oei, zuur!', zin: `We hebben wilde druiven geplukt. Ze klimmen daar ${D.id ? 'over een dode boom' : D.boom ? 'in een els' : 'over een struik'}. Er hangen er nog meer.` });
  else { // eten: hoe minder er is, hoe meer ze ernaar zoeken en hoe meer ze dragen
    const e = Object.keys(MANDJE).filter(w => VERZAMEL[w].q[R.sz] && !nu.some(b => b.wat === w) && (w !== 'kastanjes' || R.bekend(w))), w = e.length && e[Math.floor(R.r() * e.length)];
    const q = w && (w === 'schelpen' && !bij ? R.oogst.schelpen : w === 'kastanjes' ? VINDEN.find(v => v.id === w) : plek(R, bij)); if (q && (w !== 'kastanjes' || Math.hypot(q.x - R.kamp.x, q.z - R.kamp.z) < 90 && !bij)) l.push({ soort: 'eten', wat: w, x: q.x, z: q.z, n: nood ? .35 : .12, w: nood ? 5 : R.eten < 2.2 ? 2.4 : 1.6, roep: `Kijk, ${MANDJE[w]}! We vullen ons mandje.`, zin: `We hebben ${MANDJE[w]} meegebracht. Er is nog meer. Wie eten zoekt, kan de rest halen.` });
  }
  if (R.hout < 1.3) { const q = plek(R, bij); if (q) l.push({ soort: 'hout', ...q, n: .3, w: R.hout < .5 ? 4 : 2, roep: 'Hier liggen veel droge takken.', zin: 'We hebben droge takken meegebracht. Die zijn goed voor het vuur.' }); }
  { const m = mist(R), q = m && plek(R, bij); if (q) l.push({ soort: 'palen', wat: m, ...q, n: 6, w: 2.2, roep: m === 'knot' ? 'Deze takken zijn lang en recht!' : 'Deze twijgen buigen, maar ze breken niet.', zin: m === 'knot' ? 'We hebben dunne palen meegebracht. De bouwers kunnen ze gebruiken.' : 'We hebben twijgen meegebracht. De bouwers kunnen ze gebruiken.' }); }
  if (R.nu > 0 && !(R.buit || []).some(b => b.soort === 'spoor' && b.nu >= R.nu - 1)) { const m = bij || R.kamp, v = VINDEN.filter(v => !R.bekend(v.id) && !v.dorp && !v.geit && (v.van ?? 0) <= R.nu && Math.hypot(v.x - m.x, v.z - m.z) < (bij ? 30 : 75)).sort((a, b) => Math.hypot(a.x - R.kamp.x, a.z - R.kamp.z) - Math.hypot(b.x - R.kamp.x, b.z - R.kamp.z))[0]; if (v) l.push({ soort: 'spoor', wat: v.id, x: v.x, z: v.z, n: 0, w: 2.6, roep: 'Hier is iets. Dit moeten we thuis vertellen!', zin: v.zin }); }
  if (R.nu < 3 && waterDragers(R.bron?.d ?? 99) > 1 && !R.plannen.some(p => p.soort === 'kuil' && !p.vernield) && !R.natteGrond) /* enkel waar het water ver is: anders hebben we er niets aan */ { let b = null; for (let d = 6; d < 40; d += 2) for (let a = 0; a < 6.28; a += .4) { const x = R.kamp.x + Math.sin(a) * d, z = R.kamp.z + Math.cos(a) * d, k = waterdiepte(x, z) * 40 + d * .6; if ((!b || k < b.k) && R.gezien(x, z) && !plekFout('kuil', { x, z, hoek: 0 }, R)) b = { k, x, z }; } if (b && (!bij || Math.hypot(b.x - bij.x, b.z - bij.z) < 14)) l.push({ soort: 'water', x: +b.x.toFixed(1), z: +b.z.toFixed(1), n: 0, w: 3, roep: 'Mijn voeten zijn nat! De grond is hier heel zacht.', zin: 'We vonden een plek waar de grond nat is. Daar moet je niet diep graven voor een waterkuil.' }); }
  const k = l.filter(b => !al.has(b.soort) || b.w >= 4).sort((a, b) => b.w - a.w)[0]; return k ? { ...k, w: undefined, nu: R.nu } : null;
}
export const LAST = b => b.soort === 'eten' ? 'eten' : b.soort === 'hout' ? 'brand' : b.soort === 'palen' ? b.wat : null; // wat ze zichtbaar dragen
export function gevonden(R, b, ontdek) { (R.buit ||= []).push({ soort: b.soort, wat: b.wat, x: b.x, z: b.z, nu: b.nu, zin: b.zin }); if (b.wat === 'druif') { if (!kent(R, 'druif')) leer(R, { id: 'druif', x: b.x, z: b.z, d: 0 }); /* nu weten de volwassenen het ook */ } else if (b.soort === 'eten') { if (b.wat !== 'kastanjes' && b.wat !== 'schelpen') (R.rijk ||= {})[b.wat] = { x: b.x, z: b.z, nu: b.nu }; } if (b.soort === 'spoor') ontdek(R, b.wat); if (b.soort === 'water') R.natteGrond = { x: b.x, z: b.z }; }
export function thuis(R, b, bij) { // ze leggen het bij de voorraad
  if (b.soort === 'eten') bij(R, b.wat, b.n); if (b.soort === 'hout') R.hout = klem(R.hout + b.n, 0, 6);
  if (b.soort === 'palen') { const p = R.plannen.find(p => p.klaar == null && !p.vernield && !p.later && p.delen.some((d, i) => d.mat === b.wat && !p.gezet[i])); if (p) p.voorraad[b.wat] = (p.voorraad[b.wat] || 0) + b.n; }
}
export const extraPlaats = (R, w) => R.rijk?.[w] ? 1 : 0; // een tweede vindplaats: daar kan één mens meer terecht
