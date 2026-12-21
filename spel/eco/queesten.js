/* Kleine queesten: een bewoner vraagt iets kleins, de speler helpt (of niet). Ze helpen wie weinig doet op weg
   en kleuren het dorp: elke volbrachte queeste laat iets zien (bloemen in kruiken, vlaggetjes, een luifel, een bank).
   Hoogstens één tegelijk. Niets moet: 'Later' mag altijd.

   En de dorpsraad: vanaf RAAD_VANAF mensen komt er elke lente een raad samen die één opdracht kiest uit wat de
   bewoners het meest nodig hebben. De speler kiest mee; afwijken mag. Werk dat bij de opdracht past, krijgt steun. */
import * as BW from './bouw.js';
import * as E from './eco.js';

const telCellen = (s, soort) => { let n = 0; for (const u of s.cellen.values()) if (u === soort) n++; return n; };
const klaarSinds = (s, soort, t) => s.projecten.some(p => p.soort === soort && p.fase === 'klaar' && (p.afT ?? -1) >= t);
const nu = s => s.jaar * 4 + s.seizoen;
const kanPlan = (s, soort) => { const P = BW.PLAN[soort]; return !!P && (!P.ambacht || !!s.ambacht?.[P.ambacht]); };
const heeftWin = (s, soort) => [...(s.win || new Map()).values()].some(g => g.includes(BW.WIN[soort].geeft[0]));

export const QUEESTEN = [
  // de houthakker stelt dit zelf voor, ook aan wie veel doet (altijd: true)
  { id: 'bos', plan: 'bosrust', kleur: 'bosrand', altijd: true, wie: 'De houthakker', vraag: 'We kappen veel. Zullen we een stuk bos sparen? Voor onze kinderen later, en voor koelte in de zomer. Teken vier vlakken bos of meer.', klaarZin: 'Het gespaarde bos krijgt een rand van stenen. Niemand kapt er nog: de bomen worden oud en geven schaduw.',
    wanneer: s => heeftWin(s, 'houthakker') && telCellen(s, 'gespaard') === 0 && (s.jaar >= 3 || Object.values(s.winGebruik || {}).reduce((a, b) => a + b, 0) > 40), doel: s => telCellen(s, 'gespaard') >= 4 },
  // een kleine tocht tijdens het voorbereiden: geen werkdagen, de wereld leeft door (Thomas 21 dec 12:43: kleine queesten bij het plannen)
  { id: 'verken', plan: 'verken', kleur: 'stapel', altijd: true, wie: 'De oudste', vraag: 'Wat ligt er achter de heuvels? Nu we het seizoen voorbereiden, kunnen twee jonge mensen gaan kijken. Het kost geen werkdagen.', klaarZin: 'De verkenners zijn terug met verhalen. Op de hoogste plek die ze zagen, stapelden ze een steenmannetje.',
    wanneer: s => s.ritme === 'voorbereiden' && s.jaar >= 1 && (s.onbekend ?? 0) > .35, doel: (s, q) => (s.verkendNa ?? -1) >= q.start },
  { id: 'moestuin', plan: 'tuin', kleur: 'kruiken', vraag: 'Mag er een klein moestuintje komen, bij het water? Twee vakjes is genoeg.', klaarZin: 'Het moestuintje groeit. Bij de deuren staan nu bloemen in oude kruiken.',
    wanneer: s => telCellen(s, 'tuin') === 0 && s.mensen >= 10, doel: (s, q) => telCellen(s, 'tuin') >= 2, beloning: { groente: 3 } },
  { id: 'stenen', plan: 'raapplaats', kleur: 'stapel', vraag: 'In de weide liggen zoveel stenen. Zullen we ze rapen? Dan hebben we ze om mee te bouwen.', klaarZin: 'De kinderen rapen mee. Langs het pad ligt een nette stapel stenen.',
    wanneer: s => !heeftWin(s, 'raapplaats'), doel: (s, q) => heeftWin(s, 'raapplaats') },
  { id: 'akkers', plan: 'akker', kleur: 'vogelverschrikker', vraag: 'Met vier akkers hebben we brood genoeg voor de winter. Help je ze uitzetten?', klaarZin: 'Vier akkers! Op de akker staat een vogelverschrikker met een oude hoed.',
    wanneer: s => telCellen(s, 'akker') < 4 && s.mensen >= 12, doel: s => telCellen(s, 'akker') >= 4 },
  { id: 'pad', plan: 'weg', kleur: 'paaltjes', vraag: 'Het is ver lopen naar het water. Een goed pad zou helpen.', klaarZin: 'Het pad naar het water ligt er. Met paaltjes langs de kant, voor in het donker.',
    wanneer: s => s.bron.d >= 4 && s.mensen >= 14, doel: (s, q) => klaarSinds(s, 'weg', q.start) },
  { id: 'omheining', plan: 'omheining', kleur: 'bel', vraag: 'De geiten eten van de groenten! Kan er een omheining komen?', klaarZin: 'De geiten blijven binnen. De oudste geit draagt nu een belletje.',
    wanneer: s => telCellen(s, 'weide') > 0 && kanPlan(s, 'omheining'), doel: (s, q) => klaarSinds(s, 'omheining', q.start) },
  { id: 'schuur', plan: 'graanschuur', kleur: 'luifel', vraag: 'Waar laten we het graan als het regent? Een schuur zou mooi zijn.', klaarZin: 'De schuur staat. Er hangt een gestreepte luifel voor de deur.',
    wanneer: s => s.mensen >= 15 && !s.gebouwen.graanschuur, doel: (s, q) => klaarSinds(s, 'graanschuur', q.start) },
  { id: 'plein', plan: 'plein', kleur: 'vlaggetjes', vraag: 'Waar dansen we na de oogst? We willen een plein.', klaarZin: 'Het plein is klaar. Er hangen vlaggetjes tussen de huizen.',
    wanneer: s => s.mensen >= 18 && !s.mem?.plein, doel: s => !!s.mem?.plein },
  { id: 'huis', plan: 'huis', kleur: 'bank', vraag: 'Een echt huis van steen, warm in de winter. Wie durft het eerste?', klaarZin: 'Het eerste stenen huis staat. Voor de deur staat een bank om in de zon te zitten.',
    wanneer: s => s.mensen >= 18 && !s.gebouwen.huis && kanPlan(s, 'huis'), doel: (s, q) => klaarSinds(s, 'huis', q.start) },
];

/* een nieuwe queeste aanbieden? null als er al een loopt of niets past */
export function aanbod(s, { alleenAltijd = false } = {}) {
  if (s.queeste) return null;
  const gedaan = new Set(s.queestenGedaan || []), later = s.queesteLater || {};
  const q = QUEESTEN.find(q => (!alleenAltijd || q.altijd) && !gedaan.has(q.id) && !(later[q.id] > nu(s) - 2) && q.wanneer(s));
  return q || null;
}
export function aanvaard(s, id) { s.queeste = { id, start: nu(s) }; }
export function later(s, id) { (s.queesteLater ||= {})[id] = nu(s); }
/* elke dag: is de lopende queeste volbracht? → { q, kleur } of null */
export function kijkQueeste(s) {
  if (!s.queeste) return null;
  const q = QUEESTEN.find(x => x.id === s.queeste.id); if (!q) { s.queeste = null; return null; }
  if (!q.doel(s, s.queeste)) { if (nu(s) - s.queeste.start > 8) { later(s, q.id); s.queeste = null; } return null; }   // na twee jaar vergeten de bewoners hun vraag (ze komen er later op terug)
  s.queeste = null; (s.queestenGedaan ||= []).push(q.id); (s.kleur ||= []).push(q.kleur);
  s.vertrouwen = Math.min(1, s.vertrouwen + .05);
  for (const [m, a] of Object.entries(q.beloning || {})) s.voorraad[m] = (s.voorraad[m] || 0) + a;
  s.kroniek.push({ jaar: s.jaar, wat: q.klaarZin });
  return { q, kleur: q.kleur };
}

/* ---------- de dorpsraad ---------- */
export const RAAD_VANAF = 25;
export const OPDRACHT = {
  water: 'Water dichtbij, ook in de zomer', voorraad: 'Een volle schuur voor slechte jaren', samen: 'Een plek om samen te komen', wonen: 'Een dak voor iedereen',
  verbonden: 'Een goede weg naar de haven', rust: 'Minder zwaar werk', warmte: 'Warm de winter door', werk: 'Iets maken om te verkopen', aanzien: 'Laten zien wie we zijn' };
/* in de lente: de raad komt samen als het dorp groot genoeg is en er nog geen opdracht loopt; geeft de keuzes */
export function raadKeuzes(s) {
  if (s.mensen < RAAD_VANAF || s.seizoen !== 2 || (s.raad && !s.raad.klaar && s.raad.jaar === s.jaar)) return null;
  const w = (s.wensen?.length ? s.wensen : E.wensen(s)).filter(x => OPDRACHT[x]);
  const extra = ['samen', 'verbonden', 'voorraad', 'water'].filter(x => !w.includes(x));
  const k = [...w, ...extra].slice(0, 3); return k.length ? k : null;
}
export function kiesOpdracht(s, wens) { s.raad = { opdracht: wens, jaar: s.jaar, klaar: false }; s.kroniek.push({ jaar: s.jaar, wat: `De dorpsraad kiest een opdracht: ${OPDRACHT[wens].toLowerCase()}` }); }
/* past dit plan bij de opdracht van de raad? */
export function pastBijRaad(s, soort) { const o = s.raad && !s.raad.klaar ? s.raad.opdracht : null; if (!o) return false; const P = BW.PLAN[soort]; return P?.wens === o || (E.WENS[o]?.projecten || []).includes(P?.eco || soort); }
/* aan het einde van een seizoen: is de opdracht volbracht (de bewoners vragen er niet meer om)? */
export function kijkRaad(s) {
  if (!s.raad || s.raad.klaar) return null;
  const nog = E.wensen(s).includes(s.raad.opdracht);
  const gebouwd = s.projecten.some(p => p.fase === 'klaar' && (p.afT ?? -1) >= s.raad.jaar * 4 + 2 && pastBijRaad(s, p.soort));
  if (nog && !gebouwd) return null;
  if (!gebouwd && s.jaar === s.raad.jaar) return null;   // niet vanzelf in hetzelfde jaar
  s.raad.klaar = true; s.vertrouwen = Math.min(1, s.vertrouwen + .1);
  s.kroniek.push({ jaar: s.jaar, wat: `De opdracht van de raad is volbracht: ${OPDRACHT[s.raad.opdracht].toLowerCase()}` });
  return { opdracht: s.raad.opdracht };
}
