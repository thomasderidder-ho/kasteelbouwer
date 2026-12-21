/* Het boek ❦: wat het dorp kan, wat je kunt maken, waarmee en door wie.
   Opgesplitst in hoofdstukken (tabs), elk onderdeel als kaart met een tekening in code (SVG, geen beelden van buiten). */

// kleuren: zandsteen, aarde, groen, hout, water
const C = { zand: '#e7d6b0', steen: '#cfc5b0', steenD: '#a99f8c', aarde: '#b07a4f', aardeL: '#d4a373', groen: '#7a9a5a', groenD: '#4f6f42', hout: '#8b5a3c', houtL: '#b9824f', riet: '#d9b45a', water: '#5fa8c8', kalk: '#f4efe4', inkt: '#3b2f2a', rood: '#c1543a' };
const svg = (g, bg = C.zand) => `<svg viewBox="0 0 64 64" class="ill" aria-hidden="true"><rect x="0" y="0" width="64" height="64" rx="12" fill="${bg}"/>${g}</svg>`;
const grond = (y = 50, k = C.aardeL) => `<path d="M0 ${y} Q32 ${y - 4} 64 ${y} V64 H0Z" fill="${k}"/>`;
const steen = (x, y, w = 8, h = 5, k = C.steen) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="${k}" stroke="${C.steenD}" stroke-width=".8"/>`;
const boom = (x, y, r = 9) => `<rect x="${x - 1.5}" y="${y}" width="3" height="${r * 1.2}" fill="${C.hout}"/><circle cx="${x}" cy="${y - r * .3}" r="${r}" fill="${C.groen}"/><circle cx="${x + r * .4}" cy="${y - r * .6}" r="${r * .6}" fill="${C.groenD}" opacity=".5"/>`;
const muurtje = (x, y, n = 4, lagen = 2) => { let g = ''; for (let l = 0; l < lagen; l++) for (let k = 0; k < n; k++) g += steen(x + k * 9 + (l % 2) * 4, y - l * 5.5, 8.5, 5); return g; };

export const ILL = {
  // land en winplaatsen
  houthakker: svg(grond() + boom(18, 30, 10) + boom(46, 26, 12) + `<rect x="26" y="44" width="12" height="6" rx="2" fill="${C.houtL}"/><ellipse cx="32" cy="44" rx="6" ry="2" fill="${C.aardeL}"/><line x1="30" y1="44" x2="38" y2="34" stroke="${C.hout}" stroke-width="2.2"/><path d="M36 32 l5 -1 l-1 5z" fill="${C.steenD}"/>`),
  raapplaats: svg(grond(46, C.groen) + steen(8, 48, 9, 6) + steen(22, 52, 7, 5) + steen(34, 47, 10, 6) + steen(48, 51, 8, 5) + `<path d="M18 40 q4 -8 10 -2" stroke="${C.inkt}" stroke-width="2" fill="none"/><circle cx="16" cy="34" r="3" fill="${C.aarde}"/>` + muurtje(36, 40, 2, 1)),
  leemput: svg(grond(42) + `<ellipse cx="32" cy="50" rx="20" ry="7" fill="${C.aarde}"/><ellipse cx="32" cy="51" rx="14" ry="4" fill="#8a5a3a"/><line x1="48" y1="30" x2="40" y2="48" stroke="${C.hout}" stroke-width="2.2"/><rect x="45" y="27" width="6" height="5" fill="${C.steenD}"/>` + `<path d="M6 46 q8 -3 14 0" stroke="${C.water}" stroke-width="2.5" fill="none"/>`),
  akker: svg(`<rect x="0" y="0" width="64" height="64" rx="12" fill="${C.aardeL}"/>` + [10, 20, 30, 40, 50].map(y => `<path d="M4 ${y} Q32 ${y - 3} 60 ${y}" stroke="${C.aarde}" stroke-width="3" fill="none"/><path d="M8 ${y - 3} l2 -5 M20 ${y - 4} l2 -5 M32 ${y - 4} l2 -5 M44 ${y - 4} l2 -5 M54 ${y - 3} l2 -5" stroke="${C.riet}" stroke-width="1.6"/>`).join('')),
  tuin: svg(grond(40, C.aarde) + [14, 28, 42].map(x => `<circle cx="${x}" cy="46" r="5" fill="${C.groen}"/><circle cx="${x + 4}" cy="52" r="4" fill="${C.groenD}"/>`).join('') + steen(4, 56, 10, 5) + steen(16, 57, 10, 5) + steen(28, 56, 10, 5) + steen(40, 57, 10, 5) + steen(52, 56, 9, 5) + `<path d="M50 30 l4 -10 l4 10z" fill="${C.rood}"/>`),
  weide: svg(grond(44, C.groen) + `<ellipse cx="26" cy="44" rx="8" ry="5" fill="#f2ede2"/><circle cx="34" cy="41" r="3" fill="${C.inkt}"/><line x1="21" y1="48" x2="21" y2="52" stroke="${C.inkt}" stroke-width="1.5"/><line x1="30" y1="48" x2="30" y2="52" stroke="${C.inkt}" stroke-width="1.5"/>` + [6, 18, 46, 58].map(x => `<line x1="${x}" y1="36" x2="${x}" y2="52" stroke="${C.hout}" stroke-width="2"/>`).join('') + `<path d="M6 40 H18 M46 40 H58 M6 46 H18 M46 46 H58" stroke="${C.houtL}" stroke-width="1.5"/>`),
  plein: svg(grond(38) + boom(46, 28, 10) + `<ellipse cx="26" cy="48" rx="20" ry="8" fill="${C.steen}"/><circle cx="24" cy="44" r="5" fill="${C.steenD}"/><rect x="21" y="39" width="6" height="2" fill="${C.water}"/>`),
  // bouwwerken
  hut: svg(grond() + `<rect x="18" y="34" width="28" height="16" rx="3" fill="${C.aarde}"/><path d="M14 36 L32 14 L50 36 Z" fill="${C.riet}"/><path d="M32 14 L24 36 M32 14 L40 36" stroke="${C.houtL}" stroke-width="1"/><rect x="29" y="40" width="7" height="10" rx="2" fill="${C.inkt}"/>`),
  huis: svg(grond() + `<rect x="14" y="26" width="36" height="24" fill="${C.steen}"/>` + muurtje(14, 46, 4, 1) + `<rect x="12" y="22" width="40" height="5" fill="${C.houtL}"/><rect x="28" y="36" width="8" height="14" fill="${C.hout}"/><rect x="18" y="31" width="6" height="5" fill="${C.inkt}"/><rect x="40" y="31" width="6" height="5" fill="${C.inkt}"/>`),
  veldmuur: svg(grond(48, C.groen) + muurtje(2, 46, 7, 3)),
  omheining: svg(grond(48, C.groen) + [8, 22, 36, 50].map(x => `<line x1="${x}" y1="28" x2="${x}" y2="52" stroke="${C.hout}" stroke-width="2.5"/>`).join('') + [34, 39, 44].map(y => `<path d="M6 ${y} Q30 ${y + 2} 56 ${y}" stroke="${C.houtL}" stroke-width="2" fill="none"/>`).join('')),
  put: svg(grond() + `<ellipse cx="32" cy="38" rx="14" ry="5" fill="${C.water}"/>` + muurtje(18, 46, 3, 2) + `<line x1="20" y1="38" x2="20" y2="18" stroke="${C.hout}" stroke-width="2.5"/><line x1="44" y1="38" x2="44" y2="18" stroke="${C.hout}" stroke-width="2.5"/><line x1="18" y1="18" x2="46" y2="18" stroke="${C.hout}" stroke-width="2.5"/><line x1="32" y1="18" x2="32" y2="30" stroke="${C.inkt}"/><rect x="29" y="29" width="6" height="5" fill="${C.houtL}"/>`),
  terras: svg(`<rect x="0" y="0" width="64" height="64" rx="12" fill="${C.zand}"/><path d="M0 22 H64 V30 H0Z" fill="${C.groen}"/>` + muurtje(0, 33, 8, 1) + `<path d="M0 40 H64 V48 H0Z" fill="${C.groen}"/>` + muurtje(0, 51, 8, 1) + `<path d="M0 58 H64 V64 H0Z" fill="${C.aardeL}"/>`),
  graanschuur: svg(grond() + `<rect x="10" y="28" width="44" height="22" fill="${C.steen}"/><path d="M6 30 L32 14 L58 30Z" fill="${C.houtL}"/><rect x="26" y="34" width="12" height="16" fill="${C.hout}"/>` + `<path d="M14 46 l3 -8 M18 46 l3 -8" stroke="${C.riet}" stroke-width="2"/>`),
  stortbak: svg(grond() + `<rect x="12" y="30" width="40" height="18" fill="${C.kalk}" stroke="${C.steenD}"/><rect x="15" y="33" width="34" height="5" fill="${C.water}"/><path d="M8 12 L24 22 L24 28" stroke="${C.steenD}" stroke-width="2.5" fill="none"/>` + [0, 1, 2].map(k => `<line x1="${30 + k * 6}" y1="10" x2="${28 + k * 6}" y2="18" stroke="${C.water}" stroke-width="1.5"/>`).join('')),
  kalkoven: svg(grond() + `<path d="M16 50 L20 22 H44 L48 50Z" fill="${C.steen}" stroke="${C.steenD}"/><path d="M27 50 a5 5 0 0 1 10 0" fill="${C.rood}"/><path d="M30 20 q-4 -8 2 -14 q4 6 0 14" fill="#ddd" opacity=".8"/>`),
  kapel: svg(grond() + `<rect x="18" y="26" width="28" height="24" fill="${C.kalk}"/><path d="M18 26 a14 12 0 0 1 28 0" fill="#7fa9c9"/><rect x="28" y="36" width="8" height="14" rx="4" fill="${C.hout}"/><line x1="32" y1="6" x2="32" y2="14" stroke="${C.inkt}" stroke-width="2"/><line x1="28" y1="9" x2="36" y2="9" stroke="${C.inkt}" stroke-width="2"/>`),
  weg: svg(grond(30, C.groen) + `<path d="M20 64 Q26 40 34 30 Q42 20 40 6 L50 6 Q52 22 44 34 Q36 46 34 64Z" fill="${C.steen}"/>` + [[28, 54], [32, 44], [38, 36], [42, 26], [44, 16]].map(([x, y]) => `<path d="M${x - 5} ${y} h10" stroke="${C.steenD}" stroke-width="1.5"/>`).join('')),
};
// materialen (klein, voor de ketens en de lijstjes)
export const MAT_ILL = {
  raapsteen: svg(steen(12, 34, 14, 9) + steen(30, 38, 12, 8) + steen(20, 22, 16, 9) + steen(40, 26, 12, 8), C.zand),
  steen: svg(`<rect x="12" y="20" width="40" height="24" fill="${C.steen}" stroke="${C.steenD}" stroke-width="1.5"/><line x1="32" y1="20" x2="32" y2="44" stroke="${C.steenD}"/>`, C.zand),
  hout: svg([0, 1, 2].map(k => `<rect x="10" y="${18 + k * 10}" width="44" height="8" rx="4" fill="${C.houtL}" stroke="${C.hout}"/><circle cx="12" cy="${22 + k * 10}" r="4" fill="${C.aardeL}" stroke="${C.hout}"/>`).join(''), C.zand),
  takken: svg(`<path d="M8 44 L56 20 M14 46 L54 30 M10 36 L50 14 M30 32 l6 -12 M40 26 l8 6" stroke="${C.hout}" stroke-width="2.5" fill="none"/><path d="M28 30 h10" stroke="${C.riet}" stroke-width="5"/>`, C.zand),
  leem: svg(`<ellipse cx="32" cy="38" rx="20" ry="12" fill="${C.aarde}"/><ellipse cx="28" cy="34" rx="8" ry="4" fill="${C.aardeL}" opacity=".6"/>`, C.zand),
  kalk: svg(`<path d="M18 48 Q16 26 32 22 Q48 26 46 48Z" fill="${C.kalk}" stroke="${C.steenD}"/><path d="M20 30 h24" stroke="${C.steenD}"/>`, C.zand),
  zand: svg(`<path d="M10 46 Q32 22 54 46Z" fill="#e8cf8f"/>`, C.zand),
};
// ambachten: het werktuig
export const AMB_ILL = {
  stapelaar: svg(muurtje(10, 46, 5, 3) + `<circle cx="50" cy="20" r="5" fill="${C.aarde}"/>`, C.zand),
  vlechter: svg(`<path d="M12 50 Q32 10 52 50" stroke="${C.houtL}" stroke-width="3" fill="none"/>` + [20, 28, 36, 44].map(x => `<line x1="${x}" y1="${x === 20 || x === 44 ? 36 : 28}" x2="${x}" y2="52" stroke="${C.hout}" stroke-width="2"/>`).join(''), C.zand),
  groevewerker: svg(`<path d="M0 64 V30 L20 24 V40 H40 V20 L64 14 V64Z" fill="${C.steen}"/><line x1="26" y1="38" x2="40" y2="16" stroke="${C.hout}" stroke-width="2.5"/><path d="M36 12 l10 4 l-3 3z" fill="${C.steenD}"/>`, C.zand),
  steenkapper: svg(`<rect x="14" y="34" width="30" height="16" fill="${C.steen}" stroke="${C.steenD}"/><line x1="44" y1="14" x2="34" y2="32" stroke="${C.hout}" stroke-width="3"/><rect x="40" y="10" width="10" height="7" fill="${C.steenD}"/>`, C.zand),
  kalkbrander: ILL.kalkoven, metselaar: svg(muurtje(6, 50, 5, 3) + `<path d="M40 22 l14 -6 l2 4 l-14 6z" fill="${C.steenD}"/><line x1="40" y1="24" x2="34" y2="30" stroke="${C.hout}" stroke-width="3"/>`, C.zand),
  pleisteraar: svg(`<rect x="8" y="12" width="30" height="40" fill="${C.kalk}"/><rect x="38" y="12" width="16" height="40" fill="${C.steen}"/><path d="M30 30 h16 v6 h-16z" fill="${C.steenD}"/><line x1="40" y1="36" x2="40" y2="46" stroke="${C.hout}" stroke-width="3"/>`, C.zand),
  timmerman: svg(`<rect x="8" y="38" width="48" height="8" fill="${C.houtL}" stroke="${C.hout}"/><line x1="24" y1="14" x2="40" y2="34" stroke="${C.hout}" stroke-width="3"/><rect x="16" y="10" width="14" height="7" fill="${C.steenD}"/>`, C.zand),
  pottenbakker: svg(`<path d="M22 50 Q12 34 24 22 H40 Q52 34 42 50Z" fill="${C.aarde}"/><rect x="26" y="16" width="12" height="7" fill="${C.aarde}"/><path d="M20 34 h24" stroke="${C.aardeL}" stroke-width="2"/>`, C.zand),
  smid: svg(`<path d="M12 40 h40 l-6 8 h-28z" fill="${C.inkt}"/><rect x="26" y="48" width="12" height="8" fill="${C.inkt}"/><circle cx="46" cy="24" r="6" fill="${C.rood}" opacity=".8"/>`, C.zand),
  waterbouwer: svg(`<path d="M0 44 H64 V64 H0Z" fill="${C.water}"/>` + muurtje(4, 40, 3, 2) + muurtje(36, 40, 3, 2), C.zand),
  beeldhouwer: svg(`<rect x="22" y="40" width="20" height="12" fill="${C.steen}"/><circle cx="32" cy="28" r="9" fill="${C.kalk}" stroke="${C.steenD}"/>`, C.zand),
  houtsnijder: svg(`<path d="M18 50 Q14 30 32 16 Q50 30 46 50Z" fill="${C.houtL}" stroke="${C.hout}"/><path d="M26 34 q6 -8 12 0 q-6 8 -12 0" fill="none" stroke="${C.hout}" stroke-width="2"/>`, C.zand),
  schrijver: svg(`<rect x="12" y="18" width="40" height="30" fill="#f6efdc" stroke="${C.steenD}"/><path d="M18 26 h28 M18 32 h28 M18 38 h20" stroke="${C.inkt}"/><line x1="44" y1="44" x2="54" y2="30" stroke="${C.inkt}" stroke-width="2"/>`, C.zand),
};
// kunde: één tekening per lijn
export const KUNDE_ILL = { steen: AMB_ILL.stapelaar, hout: ILL.houthakker, leem: ILL.leemput, land: ILL.akker, water: ILL.put, vee: ILL.weide };

/* het boek tekenen. ctx levert de gegevens en de teksten uit het spel. */
export function boekHtml(ctx, hoofdstuk = 'kunde', open = null) {
  const H = [['kunde', 'Wat we kunnen'], ['land', 'Land'], ['bouwen', 'Bouwen'], ['ketens', 'Ketens'], ['ambachten', 'Ambachten']];
  const tabs = H.map(([k, n]) => `<button class="btab${k === hoofdstuk ? ' aan' : ''}" data-h="${k}">${n}</button>`).join('');
  let inhoud = '';
  if (hoofdstuk === 'kunde') inhoud = ctx.kunde();
  else if (hoofdstuk === 'ketens') inhoud = ctx.ketens();
  else {
    const items = hoofdstuk === 'land' ? ctx.land : hoofdstuk === 'bouwen' ? ctx.bouw : ctx.ambachten;
    const det = open && items.find(x => x.k === open);
    inhoud = (det ? `<div class="bdetail">${det.ill}<div><h3>${det.naam}</h3>${det.status ? `<span class="${det.ok ? 'ok' : 'nog'}">${det.status}</span>` : ''}${det.lang}</div></div>` : `<p class="klein">Tik op een kaart voor meer uitleg.</p>`) +
      `<div class="bkaarten">${items.map(x => `<button class="bkaart${x.ok ? '' : ' dicht'}${x.k === open ? ' gekozen' : ''}" data-k="${x.k}">${x.ill}<b>${x.naam}</b>${x.status ? `<span class="${x.ok ? 'ok' : 'nog'}">${x.status}</span>` : ''}<small>${x.kort}</small>${x.mats ? `<span class="bmats">${x.mats}</span>` : ''}</button>`).join('')}</div>`;
  }
  return `<div class="bkop"><h2>❦ Het boek</h2><button class="knop licht" id="boekDicht">Sluiten</button></div><nav class="btabs">${tabs}</nav><div class="binhoud">${inhoud}</div>`;
}
