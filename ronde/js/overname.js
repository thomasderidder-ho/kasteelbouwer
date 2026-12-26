// Klussen die uitdoven (Thomas, 26-12-2026): in jaar 1 vraagt een bewoner zelf of hij een klus mag overnemen. Brandhout en water eerst.
// Wie de klus twee seizoenen deed, vraagt het tijdens het derde ogenblik van rust (ritme.js). Ja: de klus verdwijnt uit de lijst van de speler. Ze blijft handen kosten en blijft zichtbaar in het kamp.
// Nog niet: het seizoen erna vraagt hij het opnieuw. Er gaat hoogstens één klus per seizoen over.
//   R.over = { brand, water }  elk { nu, wie } (seizoen en nummer van de bewoner) of afwezig.   R.gedaan = { brand, water } aantal seizoenen dat het gebeurde.   R.overVraag = seizoen van het laatste antwoord
// Is het water te ver, dan klaagt wie het haalt. Wil de speler er iets aan doen, dan staat de waterkuil het volgende seizoen bij wat nodig is.   R.waterVer = { nu, ja }
import * as Q from './jaar.js';
export const EERST = 2; // zoveel seizoenen moet een klus gedaan zijn
const wieDoet = (R, k) => R.wie.findIndex(w => k === 'brand' ? w.rol === 'haal' && w.haal === 'brand' : w.rol === 'water'), een = (R, i) => Q.GEZINNEN[R.wie[i].gezin].een;
export const neemtOver = (R, k) => R.over?.[k] ?? null;
export const waterDragersNu = R => R.handen?.posten.find(p => p.rol === 'water')?.n || 0;

export function telKlus(R) { const g = R.gedaan ??= {}; for (const k of ['brand', 'water']) if (wieDoet(R, k) >= 0) g[k] = (g[k] || 0) + 1; } // bij Begin
/* het brandhout van wie de klus overnam: zo weinig mensen als nodig is om dit seizoen en een deel van het volgende te halen */
export function regelBrand(R) {
  if (!neemtOver(R, 'brand')) return; const w = Q.brandt(R, R.sz) + (R.sz < 5 ? Q.brandt(R, R.sz + 1) * .5 : 0); R.haal.brand = 0; Q.verdeel(R);
  while (R.haal.brand < 3 && R.hout + (R.haal.brand ? Q.houtSchatting(R, 'brand', R.haal.brand) : 0) < w && Q.ploegVrij(R) > 0) { R.haal.brand++; Q.verdeel(R); }
}
const ZEGT = {
  brand: ['Ik haal al een tijd brandhout. Ik weet nu hoeveel het vuur nodig heeft. Zal ik daar voortaan voor zorgen?', 'Ja, zorg jij voor het vuur', 'Nog niet, ik beslis zelf'],
  water: ['Ik haal elke dag water. Ik ken de weg nu goed. Zal ik daar voortaan voor zorgen?', 'Ja, zorg jij voor het water', 'Nog niet, ik kijk zelf mee'],
};
export function vraagOver(R) {
  if (R.t < .2 || R.t > .85 || R.overVraag === R.nu) return null;
  const k = ['water', 'brand'].find(k => !neemtOver(R, k) && (R.gedaan?.[k] || 0) >= EERST && wieDoet(R, k) >= 0); if (!k) return null; const i = wieDoet(R, k), [tekst, ja, nee] = ZEGT[k];
  return { wie: i, naam: een(R, i), tekst, keuzes: [[ja, () => { (R.over ??= {})[k] = { nu: R.nu, wie: i }; R.overVraag = R.nu; }], [nee, () => { R.overVraag = R.nu; }]] };
}
const kuilErbij = R => R.plannen.some(p => p.soort === 'kuil' && !p.vernield);
export function vraagWaterVer(R) { // twee mensen of meer lopen elke dag heen en weer
  if (R.t < .15 || R.t > .85 || R.nu > 4 || R.waterVer || waterDragersNu(R) < 2 || kuilErbij(R)) return null; const i = wieDoet(R, 'water'); if (i < 0) return null;
  return { wie: i, naam: een(R, i), tekst: `Het water is te ver! Met ${waterDragersNu(R) > 2 ? 'drie' : 'twee'} mensen lopen we de hele dag heen en weer.`, keuzes: [['Volgend seizoen graven we een waterkuil', () => { R.waterVer = { nu: R.nu, ja: true }; }], ['Haal het voorlopig nog daar', () => { R.waterVer = { nu: R.nu, ja: false }; }]] };
}
export const wilKuil = R => !!R.waterVer?.ja && Q.kanSoort(R, 'kuil') && !R.plannen.some(p => p.soort === 'kuil' && !p.vernield && p.klaar != null);
