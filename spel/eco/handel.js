/* Handelaars met het schip van de lente. Het schip ligt een paar weken voor anker; de handelaars zetten een kraam
   op de kade, lopen het dorp in en zoeken de ambachtslui op. Hoe meer bijzondere producten het dorp heeft
   (olie, wol, potten, kalk, zout, leder, kaas), hoe meer handelaars er komen: zij brengen ook nieuws en ideeën.
   Elke handelaar biedt twee ruilen aan; de speler kiest er hoogstens één per handelaar. Niets moet. */

const NAMEN = [['Yusuf de lakenkoper', '#b5562f'], ['Marta van de overkant', '#2f6f8f'], ['Theo de zoutman', '#d8c296'], ['Rania met de kruiden', '#6e8f3e'], ['Lev de smid-op-reis', '#5b6168'], ['Zoë de pottenkoopster', '#c9875a']];
export const BIJZONDER = ['olie', 'wol', 'potten', 'kalk', 'zout', 'leder', 'kaas', 'honing', 'stof', 'houtskool', 'amandelen', 'wijn', 'vijgen', 'johannesbrood', 'granaat'];
export const GOEDNAAM = { olie: 'olie', wol: 'wol', potten: 'potten', kalk: 'kalk', zout: 'zout', leder: 'leder', kaas: 'kaas', graan: 'graan', hout: 'hout', steen: 'steen', ijzer: 'ijzer', honing: 'honing', stof: 'stof', houtskool: 'houtskool', vis: 'vis', amandelen: 'amandelen', wijn: 'wijn', vijgen: 'gedroogde vijgen', johannesbrood: 'johannesbrood', granaat: 'granaatappels' };

// wat een handelaar kan aanbieden. kost: munten of een goed; geeft: voorraad, of een effect
export const RUIL = {
  ijzer:   { naam: 'IJzeren gereedschap', tekst: 'Scherpe bijlen en schoppen: het werk gaat sneller.', kost: { munten: 8 }, geeft: { ijzer: 2 } },
  kalk:    { naam: 'Zakken kalk', tekst: 'Voor mortel en witsel.', kost: { munten: 6 }, geeft: { kalk: 4 } },
  zaad:    { naam: 'Goed zaad', tekst: 'Graan van de overkant: de akkers geven meer.', kost: { munten: 5 }, effect: 'zaad' },
  stof:    { naam: 'Gekleurde stof', tekst: 'Voor luifels en vlaggen: het dorp krijgt kleur.', kost: { munten: 4 }, effect: 'stof' },
  ezel:    { naam: 'Een jonge ezel', tekst: 'Een ezel draagt meer dan drie mensen.', kost: { munten: 9 }, effect: 'ezel' },
  nieuws:  { naam: 'Nieuws en een idee', tekst: 'Hij vertelt over een techniek van de overkant.', kost: { munten: 2 }, effect: 'nieuws' },
  zout:    { naam: 'Zout', tekst: 'Om vis en vlees te bewaren.', kost: { munten: 4 }, geeft: { zout: 3 } },
  verf:    { naam: 'Blauwe verf', tekst: 'Indigo van de overkant: voor deuren en luiken.', kost: { munten: 4 }, effect: 'blauw' },
  graan:   { naam: 'Graan', tekst: 'Voor als de oogst tegenviel.', kost: { munten: 5 }, geeft: { graan: 6 } },
};
// wat de handelaar graag koopt: een bijzonder product van het dorp (hij betaalt goed)
const PRIJS = { olie: 4, wol: 4.5, potten: 5, kalk: 4, zout: 5, leder: 6, kaas: 4, honing: 5, stof: 6, houtskool: 3, vis: 2, amandelen: 5, wijn: 5, vijgen: 2.5, johannesbrood: 1.8, granaat: 3 };

export function bijzonder(s) { return BIJZONDER.filter(g => (s.voorraad[g] || 0) >= 6); }
/* het schip komt: hoeveel handelaars, en wat bieden ze? */
export function komen(s, R = s.R) {
  const extra = bijzonder(s), n = Math.min(4, 1 + extra.length), lijst = [], vrij = Object.keys(RUIL);
  for (let k = 0; k < n; k++) {
    const [naam, kleur] = NAMEN[(s.jaar * 3 + k * 2) % NAMEN.length];
    const twee = []; for (let t = 0; t < 2 && vrij.length; t++) twee.push(vrij.splice(Math.floor(R() * vrij.length), 1)[0]);
    const koopt = extra[k % Math.max(1, extra.length)] || null;
    lijst.push({ id: k, naam, kleur, waar: k === 0 ? 'kade' : k === 1 ? 'dorp' : 'ambacht', aanbod: twee, koopt, gedaan: false });
  }
  s.handel = { jaar: s.jaar, lijst };
  if (n > 1) s.kroniek.push({ jaar: s.jaar, wat: `Er komen ${n} handelaars met het schip: ze hebben gehoord van ${extra.map(g => GOEDNAAM[g]).join(' en ')}` });
  return s.handel;
}
export function kanRuil(s, h, id) { const r = RUIL[id]; return !h.gedaan && Object.entries(r.kost).every(([m, n]) => (m === 'munten' ? s.munten : s.voorraad[m] || 0) >= n); }
/* ruilen: geeft een gebeurtenis terug, of null */
export function ruil(s, hid, id) {
  const h = s.handel?.lijst[hid]; if (!h || !kanRuil(s, h, id)) return null; const r = RUIL[id];
  for (const [m, n] of Object.entries(r.kost)) { if (m === 'munten') s.munten -= n; else s.voorraad[m] -= n; }
  for (const [m, n] of Object.entries(r.geeft || {})) s.voorraad[m] = (s.voorraad[m] || 0) + n;
  if (r.effect === 'zaad') s.zaad = (s.zaad || 0) + 1;
  if (r.effect === 'stof') (s.kleur ||= []).push('stof');
  if (r.effect === 'ezel') s.ezels = (s.ezels || 1) + 1;
  if (r.effect === 'blauw') (s.pigment ||= {}).blauw = true;
  if (r.effect === 'nieuws') s.kennis = (s.kennis || 0) + 1;
  h.gedaan = true; s.kroniek.push({ jaar: s.jaar, wat: `Bij ${h.naam}: ${r.naam.toLowerCase()}` });
  return { soort: 'ruil', id, effect: r.effect || null };
}
/* de handelaar koopt een bijzonder product (de bewoners verkopen het graag: munten voor later) */
export function verkoopAan(s, hid, n = 4) {
  const h = s.handel?.lijst[hid]; if (!h?.koopt || h.verkocht) return 0; const g = h.koopt; n = Math.min(n, Math.floor(s.voorraad[g] || 0)); if (n <= 0) return 0;
  s.voorraad[g] -= n; const pr = PRIJS[g] ?? 3; s.munten += n * pr; h.verkocht = true; return n * pr;
}
/* na de lente vaart het schip weg met de handelaars */
export function weg(s) { s.handel = null; }
