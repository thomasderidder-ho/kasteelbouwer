/* Werkplaatsen en seizoensploegen (Thomas 21 dec: ambachtsvoorstel akkoord).
   Drie soorten ambachten: (1) kunde die het dorp zelf leert (kunde.js), (2) een vaste werkplaats met een meester,
   bij de grondstof en met een eigen seizoen (hier), (3) een seizoensploeg die van buiten komt (hier, het dorp kiest).
   De zeven nieuwe meesters komen in de lente wonen (bouw.js AMBACHT); daarna richt de speler hun werkplaats in.
   Een werkplaats werkt alleen in haar seizoen(en) en levert dan een product; dat geeft ervaring in een kundelijn.
   Seizoenen: de zes van kalender.js (0 Zaaitijd, 1 Regentijd, 2 Bloeitijd, 3 Groeitijd, 4 Oogsttijd, 5 Droge tijd);
   een werkplaats levert aan het einde van haar seizoen. */
import { K } from '../../wereld/js/world.js';

const kust = (s, i) => s.w.nb[i].some(j => s.w.kind[j] === K.ZEE);
const bijRivier = (s, i) => s.w.kind[i] === K.RIVIER || s.w.nb[i].some(j => s.w.kind[j] === K.RIVIER) || (s.r.stroom?.[i] ?? 0) > .15;
const RB = new WeakMap(), rivierBij = s => { if (!RB.has(s.dist)) { let ok = false; for (let i = 0; i < s.w.N && !ok; i++) if (s.dist[i] <= 45 && bijRivier(s, i) && (s.r.helling?.[i] ?? 0) <= 2) ok = true; RB.set(s.dist, ok); } return RB.get(s.dist); };
const telGebruik = (s, u) => { let n = 0; for (const x of s.cellen.values()) if (x === u) n++; return n; };

// plan → werkplaats. kan(s, i) = mag de werkplaats hier staan; waar = uitleg als het niet mag
export const WERK = {
  visplaats:  { amb: 'visser', naam: 'Vissersplaats', seizoen: [3, 0], lijn: 'zee', waar: 'aan de kust, waar vis is',
    kan: (s, i) => kust(s, i) && ((s.r.vis?.[i] ?? 0) > .15 || s.w.nb[i].some(j => (s.r.vis?.[j] ?? 0) > .2)),
    maak: (s, t) => { const n = 4 + t; s.voorraad.vis = (s.voorraad.vis || 0) + n; return { xp: 3, zin: `De vissers brengen een goede vangst binnen.` }; } },
  zoutpan:    { amb: 'zoutwinner', naam: 'Zoutpannen', seizoen: [5], lijn: 'zee', waar: 'op de rotsen aan zee, waar zout neerslaat',
    kan: (s, i) => kust(s, i) && ((s.r.zout?.[i] ?? 0) > .15 || s.w.kind[i] === K.STRAND || s.w.nb[i].some(j => (s.r.zout?.[j] ?? 0) > .2)),
    maak: s => { s.voorraad.zout = (s.voorraad.zout || 0) + 5; return { xp: 2, zin: 'In de zomerzon is het zout gekristalliseerd. De zoutwinner schept het op.' }; } },
  // de molenaar maalt eerst met een ezelmolen in het dorp. Een waterrad is een dure, late uitvinding (ontdekking 'waterrad'),
  // voor een stadje dat groeit: pas dan komt de molen aan de beek (Thomas 21 dec 16:03)
  watermolen: { amb: 'molenaar', naam: 'Molen', seizoen: [4], lijn: 'land', waar: 'in het dorp: een ezel draait de molensteen (later, met het waterrad, aan de beek)',
    kan: (s, i) => s.ontdekking?.waterrad != null && rivierBij(s) ? bijRivier(s, i) : s.dist[i] <= 6,
    maak: s => { const g = (s.voorraad.graan || 0) * .08; s.voorraad.graan = (s.voorraad.graan || 0) + g; return { xp: 2, zin: 'De molen maalt de oogst. Meel bewaart beter dan graan: er gaat minder verloren.' }; } },
  olijfpers:  { amb: 'olieperser', naam: 'Olijfpers', seizoen: [1], lijn: 'land', waar: 'bij het dorp, op vlak land',
    kan: (s, i) => s.dist[i] <= 10 && (s.r.helling?.[i] ?? 0) <= 1,
    maak: s => { const n = 3 + telGebruik(s, 'olijf') * .3; s.voorraad.olie = (s.voorraad.olie || 0) + n; return { xp: 2, zin: 'In de winter draait de olijfpers. De eerste olie is groen en scherp.' }; } },
  bijenstal:  { amb: 'imker', naam: 'Bijenstal', seizoen: [4], lijn: 'land', waar: 'in de struiken met tijm en salie, buiten het dorp',
    kan: (s, i) => s.dist[i] >= 3 && s.dist[i] <= 30 && ((s.r.dekking?.[i] ?? .3) > .1 || (s.r.weide?.[i] ?? 0) > .3) && (s.r.hout?.[i] ?? 0) < .7,
    maak: s => { s.voorraad.honing = (s.voorraad.honing || 0) + 3; return { xp: 1, zin: 'De imker oogst de honing. De bijen bestuiven ook de tuinen.' }; } },
  weefhut:    { amb: 'weefster', naam: 'Weefhut', seizoen: [1], lijn: 'draad', waar: 'in het dorp',
    kan: (s, i) => s.dist[i] <= 6,
    maak: s => { const wol = Math.min(4, Math.floor(s.voorraad.wol || 0)), vlas = Math.min(3, telGebruik(s, 'akker') * .3); if (wol < 1 && vlas < 1) return { xp: .5, zin: null }; s.voorraad.wol -= wol; s.voorraad.stof = (s.voorraad.stof || 0) + wol * .75 + vlas * .5;
      return { xp: 3, zin: wol >= 1 ? 'Op de lange winteravonden wordt er gesponnen en geweven. Er is nieuwe stof.' : 'Er is geen wol, maar wel vlas van de akkers. De weefster maakt er linnen van.' }; } },
  meiler:     { amb: 'houtskoolbrander', naam: 'Houtskoolmeiler', seizoen: [0], lijn: 'hout', waar: 'in het bos, niet te dicht bij het dorp',
    kan: (s, i) => s.dist[i] >= 4 && ((s.r.hout?.[i] ?? 0) > .3 || (s.r.dekking?.[i] ?? 0) > .45),
    maak: s => { if ((s.voorraad.hout || 0) < 4) return { xp: .5, zin: null }; s.voorraad.hout -= 4; s.voorraad.houtskool = (s.voorraad.houtskool || 0) + 3; return { xp: 2, zin: 'De meiler smeult dagenlang. Houtskool brandt heter dan hout: goed voor de kalkoven en later de smid.' }; } },
};
export const WERK_VAN = Object.fromEntries(Object.entries(WERK).map(([k, w]) => [w.amb, k]));

// de zeven meesters: wanneer ze komen (bouw.js voegt ze toe aan AMBACHT)
export const MEESTERS = {
  visser:           { trede: 2, naam: 'Visser', vraagt: s => s.mensen >= 16 && s.jaar >= 1, geeft: 'vis uit zee, in de lente en de herfst' },
  zoutwinner:       { trede: 2, naam: 'Zoutwinner', vraagt: s => s.mensen >= 22 && s.ambacht.visser, geeft: 'zout uit zeewater, in de zomer' },
  molenaar:         { trede: 2, naam: 'Molenaar', vraagt: s => s.mensen >= 26 && telGebruik(s, 'akker') >= 5, geeft: 'meel: de oogst bewaart beter' },
  olieperser:       { trede: 2, naam: 'Olieperser', vraagt: s => s.mensen >= 28, geeft: 'olijfolie, in de winter' },
  imker:            { trede: 2, naam: 'Imker', vraagt: s => s.mensen >= 20 && s.jaar >= 2, geeft: 'honing, in de zomer' },
  weefster:         { trede: 2, naam: 'Spinster en weefster', vraagt: s => s.mensen >= 24 && telGebruik(s, 'weide') >= 3, geeft: 'stof uit wol, in de winter' },
  houtskoolbrander: { trede: 3, naam: 'Houtskoolbrander', vraagt: s => s.mensen >= 32 && (s.profiel?.hout ?? 0) > 8, geeft: 'houtskool, in de herfst' },
};

/* aan het einde van elk van de zes seizoenen: de werkplaatsen die klaar zijn, leveren als het hun seizoen was. z = het seizoen dat net voorbij is (0..5) */
export function seizoen(s, z, KU) {
  const o = [];
  for (const pr of s.projecten) { const W = WERK[pr.soort]; if (!W || pr.fase !== 'klaar' || !W.seizoen.includes(z)) continue;
    const t = KU ? KU.trap(s, W.lijn) : 0, r = W.maak(s, t); if (KU && r.xp) KU.xp(s, W.lijn, r.xp * 3);
    if (r.zin) { s.kroniek.push({ jaar: s.jaar, wat: r.zin }); o.push({ soort: 'werk', plan: pr.soort, cel: pr.werf, zin: r.zin }); } }
  o.push(...ploegSeizoen(s, z));
  return o;
}

/* seizoensploeg: pottenbakkers van de overkant (een ploeg van zes, lente tot herfst).
   Het eerste bezoek komt vanzelf; daarna kiest het dorp: elk jaar terug, of één van hen blijft als vaste meester. */
export const PLOEG = { naam: 'pottenbakkers', wanneer: s => s.mensen >= 24 && (s.profiel?.klei ?? 1) > 0 };
export function ploegSeizoen(s, z) {
  const P = (s.ploeg ||= { bezoek: 0, keuze: null, hier: false }), o = [];
  if (z === 2 && !P.hier && PLOEG.wanneer(s) && (P.bezoek === 0 || P.keuze === 'jaarlijks')) { P.hier = true; P.bezoek++; o.push({ soort: 'ploeg', fase: 'komt', zin: P.bezoek === 1 ? 'Met het schip komt een ploeg pottenbakkers van de overkant. Ze zetten een oven bij de leemput en werken tot de herfst.' : 'De pottenbakkers zijn terug, zoals afgesproken.' }); }
  if (P.hier && (z === 3 || z === 4)) { s.voorraad.potten = (s.voorraad.potten || 0) + 4; }
  if (P.hier && z === 5) { P.hier = false; o.push({ soort: 'ploeg', fase: 'weg', vraag: P.keuze == null, zin: 'De pottenbakkers pakken in. Ze laten kruiken en voorraadpotten achter.' }); }
  for (const x of o) s.kroniek.push({ jaar: s.jaar, wat: x.zin });
  return o;
}
export function kiesPloeg(s, keuze) { const P = (s.ploeg ||= { bezoek: 1, keuze: null, hier: false }); P.keuze = keuze;
  if (keuze === 'vast') { s.ambacht.pottenbakker = 1; s.kroniek.push({ jaar: s.jaar, wat: 'Eén van de pottenbakkers blijft: het dorp heeft nu een eigen pottenbakker.' }); }
  else s.kroniek.push({ jaar: s.jaar, wat: 'Het dorp spreekt af dat de pottenbakkers elk jaar terugkomen.' }); }
