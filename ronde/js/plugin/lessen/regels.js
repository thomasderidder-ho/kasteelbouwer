// Lessen in het spel: wanneer een kind iets vraagt aan een ouder (Thomas, 26-12-2026).
// "Meestal zal het een kind zijn dat vragen stelt aan een ouder, en die gaat dan mee en er volgt een mini-quest/leermoment."
// "Meerdere kansen zijn mogelijk ... Als de speler bewust weigert wordt er later dat jaar een ander onderwerp voorgesteld."
// Zuivere regels, zonder beeld: draait ook in node (ronde/hulp/lessen-proef.mjs). Schrijft nooit in R; alles wat onthouden wordt, staat in L (de eigen staat van de plugin).
//   niet reageren  = een gemiste kans. Na KANSEN gemiste kansen komt dat onderwerp dat jaar niet meer terug.
//   "Nu niet"      = bewust weigeren. Dat onderwerp komt dat jaar niet meer terug; een ander onderwerp mag dan vroeger komen.
//   per seizoen hoogstens één onderwerp en twee vragen (in het allereerste seizoen één), nooit in de Bloeitijd (de raad) en nooit voor de zomerstorm.
// Volgorde en vogels: doc "Lessen in het spel: jaar 1 en volgorde". De tijden van de vogels zijn algemene kennis over Zuid-Europa, niet voor Corsica nagekeken.

export const KANSEN = 3, PER_SEIZOEN = 2, TUSSEN = .22; // TUSSEN = hoeveel van het seizoen er tussen twee vragen ligt
export const VAN = .3, TOT = .8; // enkel in het rustige midden van een seizoen

/* sz = seizoenen waarin je hem hoort (0 Grastijd, 1 Oogsttijd, 2 Droge tijd, 3 Zaaitijd, 4 Wintertijd, 5 Bloeitijd).
   zin = wat de ouder zegt bij het eerste horen. vertelt = wat de vogel je leert over het land. trek = enkel voor de oudste speler. */
export const VOGELS = {
  merel: { naam: 'de merel', Naam: 'De merel', sz: [5, 0, 1, 2, 3, 4], zin: 'Hij zingt traag en laag, van op een dak of een hoge tak.', vertelt: 'Zingt hij bij het eerste licht, dan begint de dag.' },
  koekoek: { naam: 'de koekoek', Naam: 'De koekoek', sz: [0], zin: 'Hij roept zijn eigen naam: koe-koek.', vertelt: 'Hoor je hem, dan is de lente echt begonnen.', trek: 'Hij komt in april uit Afrika en is in de zomer alweer weg.' },
  meeuw: { naam: 'de meeuw', Naam: 'De meeuw', sz: [0, 1, 2, 3, 4, 5], zin: 'Hij lacht en krijst boven de zee.', vertelt: 'Cirkelen er veel meeuwen boven één plek, dan zit daar vis.' },
  kraai: { naam: 'de kraai', Naam: 'De kraai', sz: [0, 1, 2, 3, 4, 5], zin: 'Een schor kra, kra, kra.', vertelt: 'Hij komt af op wat we rond het kamp laten liggen.' },
  roodborst: { naam: 'het roodborstje', Naam: 'Het roodborstje', sz: [0, 1, 3, 4, 5], zin: 'Een dun en helder liedje, ook in de herfst en de winter.', vertelt: 'Waar we de grond omspitten, komt hij wormen zoeken.' },
  nachtegaal: { naam: 'de nachtegaal', Naam: 'De nachtegaal', sz: [0, 1], zin: 'Hij zingt snel en wild, ook in de nacht, diep in de struiken.', vertelt: 'Waar hij zingt, is het dicht en vochtig, vaak bij water.', trek: 'Hij overwintert in Afrika en komt in april terug.' },
  gierzwaluw: { naam: 'de gierzwaluw', Naam: 'De gierzwaluw', sz: [0, 1], zin: 'Hij gilt hoog terwijl hij in groepjes rondjes vliegt.', vertelt: 'Vertrekken ze, dan loopt de zomer ten einde.', trek: 'Hij komt in april en vertrekt al in augustus, terug naar Afrika.' },
};
/* jong = Oliver (vijf vogels), oud = Klaus en Thomas (zeven). De boerenzwaluw uit het voorstel ontbreekt: er is nog geen vrije opname van gevonden; het roodborstje staat in zijn plaats. */
export const REEKS = { jong: ['merel', 'koekoek', 'meeuw', 'kraai', 'roodborst'], oud: ['merel', 'koekoek', 'nachtegaal', 'gierzwaluw', 'meeuw', 'kraai', 'roodborst'] };
export const OVERNAME = { jong: 4, oud: 5 }, OVERNAME_SZ = 4; // zoveel vogels gekend, of zoveel seizoenen bezig
export const niveauVan = speler => speler === 'oliver' ? 'jong' : 'oud';

export const nieuweStaat = () => ({ v: 1, gekend: [], gevraagd: {}, vogelStart: null, vogelsOver: false, laatsteVogel: null, grond: null, jaren: {}, open: null });
export const jaarVan = (L, R) => (L.jaren[R.jaar ?? 1] ??= { gemist: {}, weg: [], vragen: {}, onderwerp: {}, laatst: null });
const STAM = ['vader', 'moeder', 'grootvader', 'vader', 'moeder', 'tante', 'vader', 'moeder', 'neef', 'zus', 'broer', 'zus'], KINDVAN = [0, 1, 2, 0, 1]; // zoals gezin.js

/* welk kind vraagt het aan wie. Bij de grond is het kind van de bouwers (gezin 2): die ouder weet het. Anders om de beurt een ander kind, bij zijn vader of moeder */
export function wieVraagt(R, onderwerp, beurt = 0) {
  const weg = new Set(R.welzijn?.weg ?? []), kinderen = (R.kinderen ?? []).map((k, i) => ({ k, i, g: KINDVAN[i] })).filter(o => o.k && !weg.has(o.g));
  if (!kinderen.length) return null;
  const voorkeur = onderwerp === 'grond' ? kinderen.filter(o => o.g === 2) : [];
  const o = voorkeur[0] ?? kinderen[beurt % kinderen.length];
  const ouders = (R.wie ?? []).map((w, i) => ({ w, i })).filter(({ w, i }) => w && w.gezin === o.g && (STAM[i] === 'vader' || STAM[i] === 'moeder'));
  const ouder = ouders[(beurt + o.i) % Math.max(1, ouders.length)] ?? (R.wie ?? []).map((w, i) => ({ w, i })).find(({ w }) => w && !weg.has(w.gezin));
  return ouder ? { kind: o.i, ouder: ouder.i, aan: STAM[ouder.i] === 'vader' ? 'papa' : 'mama' } : null;
}

const hoortNu = (v, sz) => VOGELS[v].sz.includes(sz);
const magNu = (R, J, L) => R.fase === 'uitvoeren' && R.t >= VAN && R.t <= TOT && R.sz !== 5 && !(R.sz === 2 && !R.stormGeweest)
  && (J.vragen[R.nu] ?? 0) < (R.nu === 0 ? 1 : PER_SEIZOEN) && !L.open && !(J.laatst && J.laatst.nu === R.nu && R.t - J.laatst.t < TUSSEN);
const open = (J, o) => !J.weg.includes(o) && (J.gemist[o] ?? 0) < KANSEN;

/* wat er nu gevraagd mag worden, of null. Geeft { onderwerp, soort, vogel?, wie } */
export function volgende(L, R, niveau) {
  const J = jaarVan(L, R); if (!magNu(R, J, L)) return null;
  const al = J.onderwerp[R.nu]; // dit seizoen al een onderwerp: enkel dat ene
  const kies = []; const gekend = L.gekend;
  // de grond hoort bij de hutwanden (Zaaitijd). Werd de vogels bewust geweigerd, dan mag de grond als ander onderwerp vroeger komen
  const grondKan = !L.grond?.klaar && open(J, 'grond') && (R.sz >= 3 || (J.weg.includes('vogels') && R.nu > 0));
  if (grondKan && (!al || al === 'grond')) kies.push({ onderwerp: 'grond', soort: 'proef' });
  if (!L.vogelsOver && open(J, 'vogels') && (!al || al === 'vogels')) {
    const over = gekend.length >= OVERNAME[niveau] || (L.vogelStart != null && R.nu - L.vogelStart >= OVERNAME_SZ && gekend.length >= OVERNAME[niveau] - 1);
    const nog = v => VOGELS[v].sz.filter(z => z >= R.sz && z < 5).length, nieuw = REEKS[niveau].filter(v => !gekend.includes(v) && hoortNu(v, R.sz)).sort((a, b) => nog(a) - nog(b))[0], herhaal = gekend.length < 2 ? null : gekend.filter(v => hoortNu(v, R.sz) && L.gevraagd[v] !== R.nu).sort((a, b) => (L.gevraagd[a] ?? -1) - (L.gevraagd[b] ?? -1))[0]; // eerst wie het snelst weer weg is (de koekoek enkel in de Grastijd), anders in de volgorde van REEKS
    if (over && !J.vragen[R.nu]) kies.push({ onderwerp: 'vogels', soort: 'overname' });
    else if (nieuw && (L.laatsteVogel !== 'nieuw' || !herhaal)) kies.push({ onderwerp: 'vogels', soort: 'nieuw', vogel: nieuw });
    else if (herhaal) kies.push({ onderwerp: 'vogels', soort: 'herhaal', vogel: herhaal });
  }
  // in de Zaaitijd gaat de grond voor; wie dit jaar de grond al deed of weigerde, krijgt de vogels
  const q = kies[0]; if (!q) return null;
  const wie = wieVraagt(R, q.onderwerp, Object.values(J.vragen).reduce((a, b) => a + b, 0)); return wie ? { ...q, wie } : null;
}

/* de vraag staat in beeld */
export function gevraagd(L, R, q) { const J = jaarVan(L, R); J.vragen[R.nu] = (J.vragen[R.nu] ?? 0) + 1; J.onderwerp[R.nu] = q.onderwerp; J.laatst = { nu: R.nu, t: R.t }; L.open = { ...q, nu: R.nu }; }
/* "Nu niet": dit jaar niet meer */
export function geweigerd(L, R) { const q = L.open; if (!q) return; const J = jaarVan(L, R); if (!J.weg.includes(q.onderwerp)) J.weg.push(q.onderwerp); L.open = null; }
/* de speler ging mee: de les begint (de vraag is weg, ook als de les halverwege stopt) */
export function meegegaan(L, R) { const q = L.open; L.open = null; if (q?.onderwerp === 'vogels' && L.vogelStart == null) L.vogelStart = R.nu; return q; }
/* het seizoen is voorbij en niemand reageerde: een gemiste kans */
export function avond(L, R) { const q = L.open; if (!q) return null; const J = jaarVan(L, R); J.gemist[q.onderwerp] = (J.gemist[q.onderwerp] ?? 0) + 1; L.open = null; return q; }

/* uitkomst van een les */
export function vogelGeleerd(L, R, v) { if (!L.gekend.includes(v)) L.gekend.push(v); L.gevraagd[v] = R.nu; L.laatsteVogel = 'nieuw'; }
export function vogelHerhaald(L, R, v) { L.gevraagd[v] = R.nu; L.laatsteVogel = 'herhaal'; }
export function vogelsOvergenomen(L, ja) { if (ja) L.vogelsOver = true; }
export function grondGedaan(L, R, uitkomst) { L.grond = { klaar: true, nu: R.nu, ...uitkomst }; }

/* grond per eiland: wat je hand vindt en waar de leem zit (doc, tabel "Per eiland"). kalk = de bruisproef kan hier */
export const GROND = {
  dalen: { kleur: { zand: '#b9ad97', leem: '#a08a6c', klei: '#8d7f72' }, zin: 'Hier is veel grof zand. Graniet valt uiteen tot gruis.', leem: 'Leem vind je in de natte laagtes, waar het fijne spul samenspoelt.' },
  schuin: { kleur: { zand: '#cdb88f', leem: '#b28a55', klei: '#8f8574' }, zin: 'Onder de kalk zit klei.', leem: 'Leem vind je bij de bronnen, waar de klei bovenkomt.', kalk: true },
  vulkaan: { kleur: { zand: '#4a4644', leem: '#6c5a4c', klei: '#7a6c62' }, zin: 'Hier is zwarte, losse as. Vruchtbaar, maar ze plakt slecht.', leem: 'Leem is hier schaars. Daarom is dit eiland moeilijker.' },
  leirug: { kleur: { zand: '#9a948a', leem: '#8a7a66', klei: '#6f6a66' }, zin: 'De grond is dun en vol platte steentjes.', leem: 'Leem is schaars, enkel wat in de dalen.' },
  kommen: { kleur: { zand: '#c9b089', leem: '#a6593a', klei: '#8a6a5a' }, zin: 'In de kommen ligt rode leem.', leem: 'Leem ligt onderin de kommen, rood van het ijzer.', kalk: true },
  ruggen: { kleur: { zand: '#d6bf8a', leem: '#b49466', klei: '#8f8270' }, zin: 'Zandsteen wordt weer zand als hij verweert.', leem: 'Leem is schaars, vooral zand.' },
  duinen: { kleur: { zand: '#e1d3ae', leem: '#a99677', klei: '#7f7d78' }, zin: 'Onder het zand zit klei.', leem: 'Graaf je onder het zand, dan vind je klei.' },
  krater: { kleur: { zand: '#bdb3a0', leem: '#9b8669', klei: '#857a6d' }, zin: 'Tufsteen is zacht en wordt fijn gruis.', leem: 'Leem vind je in de laagtes onderaan.' },
};
export const grondVan = eiland => GROND[(eiland ?? '').split('-')[0]] ?? GROND.schuin;
