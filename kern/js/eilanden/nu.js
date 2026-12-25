/* Op welk eiland speelt dit? Zonder keuze: het eigen eiland van jaar 1, onveranderd. Met ?eiland=<naam> in het adres (of globalThis.__eiland in node) komt alles wat aan het land vasthangt
   uit de map eilanden/<naam>/: plek.js (gesteente, rivier, kampplekken, bronnen, namen), land.js (hoogtekaart), plantdata-*.js. Gemaakt met kern/hulp/eiland-bak.mjs.
   Op elk eiland gelijk, want de film van de landing is erop gemaakt: de plek waar de sloep landt, de vaarweg en de riviermonding. De rest van de baai staat in kust/baai.js. */
/* een naam mag ook de aanlegplaats meekrijgen: 'schuin-c' is het eiland schuin, aanlegplaats C (zo kiest het startscherm, en zo heeft elke plaats haar eigen bewaard spel) */
const heel = globalThis.__eiland ?? (typeof location === 'undefined' ? null : new URLSearchParams(globalThis.__q ?? location.search).get('eiland'));
const [vraag, kade] = (heel || '').split('-'); export const VASTE_KADE = !!kade; // zo'n naam ligt vast: dan geen keuze vanaf het schip (spellen uit versie 19)
export const NAAM = globalThis.__jaar1 && /^[a-z0-9]+$/.test(vraag || '') ? vraag : null;
const plek = NAAM ? (await import(`./${NAAM}/plek.js`)).PLEK : null;
/* een eiland met drie aanlegplaatsen: wat bij de gekozen plaats hoort (kampplekken, bronnen, rekengebied, namen) staat in per: { A: {...}, B: {...}, C: {...} } en komt bovenop de rest */
const waar = kade?.toUpperCase() ?? globalThis.__aanleg ?? (typeof location === 'undefined' ? null : new URLSearchParams(globalThis.__q ?? location.search).get('aanleg'));
export const KANT = plek?.per ? plek.per[waar] ? waar : Object.keys(plek.per)[0] : null;
export const EILAND = KANT ? { ...plek, ...plek.per[KANT] } : plek;
/* eigenmond: de beek heeft haar eigen monding, dus de uitgewerkte riviermonding en lagune van het eerste eiland (mond.js) vallen weg. OOST vervangt in formules en shadertekst de grens 'ten oosten hiervan begint de monding' */
export const EIGENMOND = !!EILAND?.eigenmond, OOST = v => EIGENMOND ? typeof v === 'number' ? 1e9 : '1e9' : v;
export const bestand = (soort, anders) => NAAM ? import(`./${NAAM}/${soort}${KANT && soort.startsWith('plantdata') ? '-' + KANT : ''}.js`) : anders();
