/* Upgrades van de huizen (Thomas 21 dec: alle tien). De bewoners doen ze zelf, geleidelijk, zonder werkdagen van een ploeg,
   maar elk vraagt zijn grondstof uit de voorraad en soms een ambacht. Een upgrade toont dat het dorp verder is.
   Sommige volgen vanzelf uit wat al gebeurt (pannendak = het dak, verdieping en pergola = aanbouw, luiken = verf).
   Elk jaar in de Droge tijd (na het witten), hoogstens een paar per jaar, netjes gezinnen eerst. */
import { rietBij } from './bouw.js';
const h = (a, b = 0) => (((a * 2654435761) ^ (b * 40503 + 0x9e37)) >>> 0) % 1000 / 1000;
// uit de voorraad; raapsteen, leem en hout mag het gezin ook zelf halen bij een winplaats van het dorp
const RAAP = new Set(['raapsteen', 'leem', 'hout']);
const winHeeft = (s, m) => [...(s.win?.values?.() || [])].some(g => g.includes?.(m));
const neem = (s, kost) => { const uit = {};
  for (const [m, n] of Object.entries(kost)) { if ((s.voorraad[m] || 0) >= n) uit[m] = n; else if (!(RAAP.has(m) && winHeeft(s, m))) return false; }
  for (const [m, n] of Object.entries(uit)) s.voorraad[m] -= n; return true; };

// de upgrades die het gezin zelf kiest: wanneer het kan, wat het kost, en de kroniekzin
export const UPGRADE = {
  kruiken:   { kan: (s, p, g) => s.ambacht?.pottenbakker && g.karakter.tuin > .3, kost: { potten: 1 }, zin: 'bloemen in oude kruiken bij de deur' },
  mozaiek:   { kan: (s, p, g) => g.karakter.netjes > .55 && s.jaar * 4 + s.seizoen - (p.afT ?? 1e9) >= 12 && (s.profiel?.zee ?? 0) + (s.profiel?.vis ?? 0) > 0, kost: { raapsteen: 1 }, zin: 'een kiezelmozaïek op het binnenplaatsje, met kiezels van het strand' },
  oven:      { kan: (s, p, g) => s.mensen >= 30 && (g.volw + g.kind) >= 4 && !buurOven(s, p), kost: { leem: 1, raapsteen: 2 }, zin: 'een buitenoven, ook voor de buren' },
  dakgoot:   { kan: (s, p) => s.ambacht?.pleisteraar && s.gebouwen?.stortbak && p.dakvorm !== 'plat', kost: { kalk: 1 }, zin: 'een dakgoot die het regenwater naar de stortbak leidt' },
  tegels:    { kan: (s, p) => s.ambacht?.pottenbakker && p.dakvorm === 'plat', kost: { potten: 2 }, zin: 'terracotta tegels op het dakterras' },
  // zomerschaduw (Thomas 22 dec): eerst rieten matten waar riet groeit, later doek (ontdekking 'zonnedoek'); boven loggia/pergola en het steegje.
  // Ze hangen alleen in de warme seizoenen (Groeitijd, Oogsttijd, Droge tijd) en dekken een deel af.
  rietmat:   { kan: (s, p, g) => dorpRiet(s) && (p.zone === 'kern' || (p.aanbouw || []).some(a => a.soort === 'pergola')) && g.karakter.tuin + g.karakter.netjes > .6, kost: {}, zin: 'rieten matten als zomerschaduw boven de loggia en het steegje' },
  zonnedoek: { kan: (s, p) => s.ontdekking?.zonnedoek != null && (p.zone === 'kern' || (p.upgrades || []).includes('rietmat')), kost: { stof: 1 }, zin: 'gespannen doeken tegen de zomerzon, over de loggia en half over het steegje' },
  duiventil: { kan: (s, p, g) => s.mensen >= 40 && p.zone !== 'kern' && g.karakter.vee > .5, kost: { hout: 2, raapsteen: 1 }, zin: 'een duiventil: mest voor de tuin en af en toe een duif in de pot' },
};
function dorpRiet(s) { if (s.rietJaar !== s.jaar) { s.rietJaar = s.jaar; s.rietDorp = rietBij(s, [s.c]); } return s.rietDorp; }
function buurOven(s, p) { return s.projecten.some(q => q !== p && q.soort === 'huis' && (q.upgrades || []).includes('oven') && Math.abs(q.id - p.id) <= 3); }   // één oven per straatje

/* elk jaar: een paar gezinnen voegen iets toe. zone(p) = 'kern'|'rand' (van spel.js), om de duiventil buiten de kern te houden */
export function jaar(s, zone = () => 'rand') {
  const max = Math.max(1, Math.round((s.gezinnen?.length || 0) * .12)), rij = [...(s.gezinnen || [])].sort((a, b) => b.karakter.netjes - a.karakter.netjes || a.id - b.id), nieuw = [];
  for (const g of rij) { if (nieuw.length >= max) break;
    const p = s.projecten.find(q => q.id === g.huis && q.soort === 'huis' && q.fase === 'klaar'); if (!p) continue;
    if (h(g.id, s.jaar + 31) > .45) continue;   // niet elk jaar
    const z = { ...p, zone: zone(s, p.werf) };
    const kies = Object.entries(UPGRADE).find(([k, u]) => !(p.upgrades || []).includes(k) && u.kan(s, z, g) && neem(s, u.kost)); if (!kies) continue;
    (p.upgrades ||= []).push(kies[0]); nieuw.push({ gezin: g.naam, wat: kies[1].zin });
  }
  if (nieuw.length) s.kroniek.push({ jaar: s.jaar, wat: nieuw.length === 1 ? `De familie ${nieuw[0].gezin} maakt ${nieuw[0].wat}` : `${nieuw.length} families verfraaien hun huis (${nieuw.map(n => n.wat.split(',')[0]).join('; ')})` });
  return nieuw;
}

/* alles wat de wereld per huis tekent: de eigen keuzes plus wat volgt uit dak, aanbouw en verf */
export function lijst(p) {
  const u = new Set(p.upgrades || []);
  if (p.dak === 'pannen') u.add('pannendak');
  if (p.deurKleur) u.add('luiken');
  for (const a of p.aanbouw || []) { if (a.soort === 'pergola') u.add('pergola'); if (a.soort === 'verdieping') u.add('verdieping'); }
  if (p.dakvorm === 'gewelf' && (p.wit || 0) > .7) u.add('witdak');
  if (u.has('zonnedoek')) u.delete('rietmat');
  return [...u];
}
