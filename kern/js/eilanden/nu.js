/* Op welk eiland speelt dit? Zonder keuze: het eigen eiland van jaar 1, onveranderd. Met ?eiland=<naam> in het adres (of globalThis.__eiland in node) komt alles wat aan het land vasthangt
   uit de map eilanden/<naam>/: plek.js (gesteente, rivier, kampplekken, bronnen, namen), land.js (hoogtekaart), plantdata-*.js. Gemaakt met kern/hulp/eiland-bak.mjs.
   Op elk eiland gelijk, want de film van de landing is erop gemaakt: de plek waar de sloep landt, de vaarweg en de riviermonding. De rest van de baai staat in kust/baai.js. */
const vraag = globalThis.__eiland ?? (typeof location === 'undefined' ? null : new URLSearchParams(globalThis.__q ?? location.search).get('eiland'));
export const NAAM = globalThis.__jaar1 && /^[a-z0-9]+$/.test(vraag || '') ? vraag : null;
export const EILAND = NAAM ? (await import(`./${NAAM}/plek.js`)).PLEK : null;
export const bestand = (soort, anders) => NAAM ? import(`./${NAAM}/${soort}.js`) : anders();
