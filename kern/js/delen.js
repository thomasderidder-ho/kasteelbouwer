/* Landschapsonderdelen die elk apart uit kunnen, om op zwakkere toestellen ruimte te maken voor belangrijkere functies.
   Achter elk onderdeel zit iets dat blijft staan: onder het gras ligt de geschilderde grond, achter het losse blad de bladmassa, achter het wandreliëf het land zelf.
   Daardoor valt er nergens een gat en is er geen grens te zien. ORDE = volgorde van uitzetten, naar de meting op de Mac en de iPhone van 23 december: eerst wat veel tijd geeft en weinig beeld kost.
   Los blad en keien gaven geen meetbare winst en staan daarom achteraan; mist en lichtbundels dragen de sfeer en gaan als laatste. */
export const DEEL = {
rand: 'Zachte randen', mistfijn: 'Fijne mist', wand: 'Reliëf in de rotswanden', dichtbij: 'Planten verder weg ruimtelijk', gras: 'Gras vooraan', laag: 'Lage kruiden en kussens', ...(globalThis.__kruid ? { kruid: 'Hoog gras en bloemen' } : {}), blad: 'Los blad verder weg', keien: 'Kleine keien', mist: 'Mist en lichtbundels' };
export const ORDE = Object.keys(DEEL);
export function maakDelen({ S, gras, wand, rotsen, planten, beeld, mist, kruid, ververs }) {
  const aan = Object.fromEntries(ORDE.map(n => [n, true])), vol = { schil: S.schil, dicht: S.dicht, keien: rotsen.count, aa: S.aa };
  const plant = () => planten?.verberg(p => (p.g === 2 && !aan.laag) || (p.g === 3 && !(aan.wand && aan.laag)));
  const doe = {
    mistfijn: v => { beeld.u1.uStappen.value = v ? S.stappen : Math.ceil(S.stappen / 2); }, mist,
    rand: v => { if (beeld.doel.samples !== (v ? vol.aa : 0)) { beeld.doel.samples = v ? vol.aa : 0; beeld.doel.dispose(); } },
    keien: v => { rotsen.count = v ? vol.keien : rotsen.userData.groot ?? vol.keien; },
    blad: v => { S.schil = vol.schil * (v ? 1 : .5); if (planten) planten.uni.uSchil.value = S.schil; },
    dichtbij: v => { S.dicht = vol.dicht * (v ? 1 : .7); if (planten) planten.uni.uDicht.value = S.dicht; },
    gras: v => { gras.userData.uit = !v; }, laag: plant, kruid: v => { if (kruid) { kruid.groep.visible = v; kruid.groep.userData.uit = !v; } }, wand: v => { wand.visible = v; plant(); } };
  const zet = (n, v) => { if (!(n in doe) || aan[n] === v) return; aan[n] = v; doe[n](v); ververs(); };
  /* ruimte(3) zet de eerste drie van de volgorde uit en de rest aan */
  return { aan, zet, ruimte: k => ORDE.forEach((n, i) => zet(n, i >= k)) }; }
