/* Het vel met platte beelden: elke plantvorm krijgt twee vakjes naast elkaar (van opzij en van schuin boven), en grote planten een groter vakje.
   Hoe scherp een beeld moet zijn, volgt uit hoe groot de plant op het scherm staat waar het beeld de ruimtelijke vorm aflost: 2 x straal / overgangsafstand x beeldpunten.
   Vroeger kreeg elke vorm 112 beeldpunten; een grote boom had er op de iPhone tot 600 nodig (Thomas 26-12: "2D kaarten zijn dichtbij erg lowres").
   Vormen die op dit eiland niet staan, krijgen geen vakje: dat betaalt een groot deel van de scherpte terug. */
export const VAK = 64;   // beeldpunten per rastervakje; een beeld is 2, 3 of 4 rastervakjes breed
const BREED = 48;
/* maten = per vorm 0 (geen beeld), 2, 3 of 4. Geeft de maat van het vel in rastervakjes en per vorm haar plaats als x + 256 y + 65536 maat, zodat één getal per plant volstaat */
export function legVel(maten) {
  const plaats = new Float32Array(maten.length); let x = 0, y = 0, rij = 0;
  for (const m of [4, 3, 2]) { if (x) { x = 0; y += rij; } rij = m; maten.forEach((q, i) => { if (q !== m) return; if (x + 2 * m > BREED) { x = 0; y += m; } plaats[i] = x + 256 * y + 65536 * m; x += 2 * m; }); }
  return { breed: BREED, hoog: y + (x ? rij : 0), plaats };
}
/* rand rond het beeld in beeldpunten, zodat buren niet in elkaar vloeien; altijd even, want het vel met de richting van het blad is half zo fijn */
export const marge = px => 2 * Math.max(1, Math.round(px * .018 / 2));
/* in de shader: een plaats uitpakken tot (x, y, maat) */
export const VELPLAATS = 'vec3 velplaats(float c) { return vec3(mod(c, 256.), mod(floor(c / 256.), 256.), floor(c / 65536.)); }';
