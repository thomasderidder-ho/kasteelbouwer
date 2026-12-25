/* Maat van de kaart. Het gekende eiland is een vierkant van 420 m rond (0, 0); een ander eiland mag groter en langwerpig zijn
   met in eilanden/<naam>/plek.js: kaart: { x0, z0, nx, nz } (noordwesthoek in m, aantal rasterpunten op 1 m).
   Lengte en breedte zijn een veelvoud van 84 m, want zo groot is een tegel van de grond.
   Op het gekende eiland geven de stukjes shadertekst hieronder letterlijk dezelfde tekst als vroeger. */
import { EILAND } from './eilanden/nu.js';
export const HALF = 210;                                   // rekenmaat voor de rand: zie buiten()
export const { x0: X0, z0: Z0, nx: NX, nz: NZ } = EILAND?.kaart ?? { x0: -210, z0: -210, nx: 421, nz: 421 };
export const X1 = X0 + NX - 1, Z1 = Z0 + NZ - 1, BX = NX - 1, BZ = NZ - 1, TEGEL = 84, TX = BX / TEGEL, TZ = BZ / TEGEL;
export const GEWOON = X0 === -210 && Z0 === -210 && NX === 421 && NZ === 421;
if (TX % 1 || TZ % 1) throw new Error(`kaart ${BX} x ${BZ} m is geen veelvoud van ${TEGEL} m`);
const MX = (X0 + X1) / 2, MZ = (Z0 + Z1) / 2, HX = BX / 2, HZ = BZ / 2, g = v => { const s = String(+v.toFixed(7)); return s.includes('.') ? s : s + '.'; };
/* hoe ver naar buiten: 210 op de rand van de kaart, minder erbinnen, meer erbuiten */
export const buiten = GEWOON ? (x, z) => Math.max(Math.abs(x), Math.abs(z)) : (x, z) => Math.max(Math.abs(x - MX) - HX, Math.abs(z - MZ) - HZ) + HALF;
/* shadertekst: `(p${UV}` = plaats in een kaart met een punt per meter, `p${UVV}` = plaats in een kaart die van rand tot rand loopt */
export const UV = GEWOON ? ' + 210. + .5) / 421.' : ` + vec2(${g(.5 - X0)}, ${g(.5 - Z0)})) / vec2(${NX}., ${NZ}.)`;
export const UVV = GEWOON ? ' / 420. + .5' : ` / vec2(${BX}., ${BZ}.) + vec2(${g(-X0 / BX)}, ${g(-Z0 / BZ)})`;
export const RANDG = (x, z) => GEWOON ? `max(abs(${x}), abs(${z}))` : `(max(abs(${x} - (${g(MX)})) - ${g(HX)}, abs(${z} - (${g(MZ)})) - ${g(HZ)}) + 210.)`;
/* maat in beeldpunten van een kaart die van rand tot rand loopt: m op het gekende eiland, even fijn per meter op een groter, tot 4096 */
export const kaartmaat = m => { const f = Math.min(m / 420, 4096 / Math.max(BX, BZ)); return [BX, BZ].map(b => Math.round(b * f / 16) * 16); };
