/* Niveaus van detail, op één plek voor beeld, geluid en werking. Elk onderdeel vraagt hier wat het moet doen in plaats van zelf een afstand te kiezen.
   Drie dingen samen bepalen het antwoord: het toestel (vol = game-pc, midden = iPhone, licht = Mac), de afstand tot de camera, en hoe hard het toestel nu moet werken (druk).
   VASTE REGEL: dit bestuurt enkel hoe iets eruitziet, klinkt of hoe vaak het beeld ervan ververst wordt. De spelregels (ronde/js/jaar.js en wat daarbij hoort) mogen dit bestand nooit inladen: de uitkomst van een spel is op elk toestel gelijk. ronde/hulp/lod-proef.mjs kijkt dat na. */
export const TOESTELLEN = ['vol', 'midden', 'licht'];
/* grens in meter waar het volgende, lichtere niveau begint: [0 -> 1, 1 -> 2, 2 -> weg]. Ontbreekt een getal, dan bestaat die stap niet.
   De afstand is die van een normale lens; wie inzoomt, komt dichterbij (zie afstand). */
const V = Infinity;
export const GRENS = {
  bouw:    { vol: [60, 150, V],  midden: [25, 80, V],  licht: [15, 50, V] },    // hut, zeil, muurtje, rek: volle, lichte en verre vorm
  gerei:   { vol: [30, 70, 170], midden: [16, 45, 110], licht: [10, 30, 70] },  // kruiken, scherven, kisten, sprokkelhout, wat je enkel van dichtbij herkent
  mens:    { vol: [27, 60, 100], midden: [7, 28, 60], licht: [5, 16, 42] },      // 0 = alles, 1 = fijne tussenversie (van zover af niet te onderscheiden), 2 = grof eigen lijf, daarna het verre lijf van mens.js
  dier:    { vol: [32, 80, V],   midden: [16, 45, V],  licht: [10, 34, V] },    // drie roosters (beest.js)
  vogel:   { vol: [8, 30, V],    midden: [5.5, 20, V], licht: [4, 14, V] },    // kleiner dan een ezel: de losse veren zie je enkel van dichtbij
  stem:    { vol: [18, 45, 90],  midden: [16, 38, 75], licht: [14, 32, 60] },   // 0 = eigen richting en galm, 1 = samen in één doffe laag, 2 = enkel in de omgeving
  gedrag:  { vol: [40, 120, V],  midden: [22, 60, V],  licht: [14, 40, V] },    // blik, handen, gebaren: 0 = elk beeld, 1 = om de 2, 2 = om de 4 (zie beurt)
};
/* hoeveel er tegelijk op het zwaarste niveau mag staan: [niveau 0, niveau 1]. Wie het verst staat, zakt eerst een niveau */
export const MAX = { mens: { vol: [14, 14], midden: [4, 9], licht: [2, 5] }, stem: { vol: [24, 2], midden: [14, 2], licht: [8, 2] } };
/* hoe fijn een vorm gebouwd wordt per niveau: 1 = alles, .5 = een vijfde van de driehoeken, .25 = silhouet */
export const FIJN = [1, .5, .25];
/* om de hoeveel beelden de schaduwkaart ververst wordt: [vaste dingen, wat beweegt] */
export const SCHADUW = { vol: [2, 2], midden: [12, 2], licht: [16, 3] };
const SPELING = 1.12, BEURT = [1, 2, 4];

export function maakLod(toestel = 'vol') {
  if (!TOESTELLEN.includes(toestel)) toestel = 'vol';
  let ox = 0, oy = 0, oz = 0, lens = 1, druk = 0, beeld = 0; const eigen = {};
  const L = {
    toestel, get druk() { return druk; }, get beeld() { return beeld; },
    /* één keer per beeld, voor er getekend wordt */
    begin(cam) { beeld++; const e = cam.matrixWorld.elements; ox = e[12]; oy = e[13]; oz = e[14]; lens = Math.tan((cam.fov || 34) * Math.PI / 360) / Math.tan(17 * Math.PI / 180) / (cam.zoom || 1); },
    /* hoe hard het toestel moet werken: 0 = ruim op tijd, 1 = haalt het niet. Alle grenzen krimpen dan samen, tot 55 % */
    zetDruk(v) { druk = Math.max(0, Math.min(1, v)); },
    /* voor proeven en metingen: zelf een grens opleggen, bv. eigen('bouw', [40, 100, Infinity]); null = terug */
    eigen(soort, g) { if (g) eigen[soort] = g; else delete eigen[soort]; },
    grens(soort) { const g = eigen[soort] ?? GRENS[soort][toestel], k = 1 - .45 * druk; return g.map(v => v * k); },
    max: soort => MAX[soort][toestel],
    /* afstand tot het oog, omgerekend naar een normale lens */
    afstand: (x, y, z) => Math.hypot(x - ox, y - oy, z - oz) * lens,
    /* welk niveau past er (0 = volledig, 3 = weg)? was = het vorige antwoord: wie al fijn is, blijft dat iets langer, zodat niets heen en weer springt */
    niveau(soort, d, was) { const g = eigen[soort] ?? GRENS[soort][toestel], k = 1 - .45 * druk; for (let i = 0; i < 3; i++) if (d < g[i] * k * (was !== undefined && was <= i ? SPELING : 1)) return i; return 3; },
    fijn: niv => FIJN[Math.min(niv, 2)],
    /* mag dit nu opnieuw berekend worden? nr spreidt het werk, zodat niet alles in hetzelfde beeld valt. Tel zelf de verstreken tijd op */
    beurt(nr, niv) { const n = BEURT[Math.min(niv, 2)]; return (beeld + nr) % n === 0; },
    schaduw: SCHADUW[toestel],
  };
  return L;
}
