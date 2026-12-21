/* Boomgaarden en vijgen aan de gevel.
   Een boomgaard wordt aangeplant met één soort. De speler kiest die soort; de ondergrond bepaalt hoe goed ze aanslaat.
   Jonge bomen dragen de eerste jaren niets, dan een beetje, en pas na enkele jaren vol (rijp → vol).
   Wat ze opleveren, kan het dorp eten of ruilen: een goede boomgaard wordt op termijn een exportproduct.
   Daarnaast plant een gezin in een stenen huis graag een vijg tegen de gevel: schaduw op het erf en vijgen voor de winter.

   Bron van de praktijk: algemene kennis van de mediterrane boomteelt (olijf, amandel, vijg, johannesbrood, wijnstok, granaatappel
   waren alle in de Byzantijnse Egeïs bekend). De jaren tot de eerste oogst zijn afgerond en ingekort voor het spel.
   Eco-kwartier z: 0 herfst (sep-nov), 1 winter, 2 lente, 3 zomer. */

const klem = x => Math.max(0, Math.min(1, x));

// geschikt(r, i) → 0..1: hoe goed de soort hier aanslaat. waarom = wat de soort vraagt (voor de kaart).
export const GAARD = {
  olijf: { naam: 'Olijven', boom: 'olijf', product: 'olie', rijp: 6, vol: 12, oogst: 1, per: .55, beurt: true, wereld: 'olijf',
    waarom: 'Kan tegen droogte en kalk; niet hoog op de berg (vorst).',
    geschikt: (r, i) => klem((r.hoogte[i] < .55 ? 1 : 1 - (r.hoogte[i] - .55) * 5) * (.55 + .3 * r.kalk[i] + .3 * r.grond[i]) * (r.water[i] > .8 ? .6 : 1)) },
  amandel: { naam: 'Amandels', boom: 'amandel', product: 'amandelen', rijp: 3, vol: 7, oogst: 3, per: .35, wereld: 'amandel',
    waarom: 'Houdt van stenige, droge hellingen. Natte grond verdraagt hij slecht.',
    geschikt: (r, i) => klem((.45 + .25 * Math.min(2, r.helling[i]) / 2 + .25 * r.kalk[i] + .15 * r.steenKwaliteit[i]) * (r.water[i] > .65 ? .45 : 1) * (r.hoogte[i] > .75 ? .5 : 1)) },
  vijg: { naam: 'Vijgen', boom: 'vijg', product: 'vijgen', rijp: 2, vol: 5, oogst: 3, per: .8, eten: true, wereld: 'vijg',
    waarom: 'Groeit bijna overal waar het warm is, zelfs tussen rotsen; graag wat water in de buurt.',
    geschikt: (r, i) => klem((r.hoogte[i] < .6 ? .55 : .3) + .2 * r.water[i] + .1 * r.grond[i]) },
  johannesbrood: { naam: 'Johannesbrood', boom: 'johannesbrood', product: 'johannesbrood', rijp: 7, vol: 14, oogst: 3, per: .9, wereld: 'johannesbrood',
    waarom: 'Alleen laag bij de warme kust, op kalk. Peulen voor het vee en voor magere jaren.',
    geschikt: (r, i) => klem((r.hoogte[i] < .3 ? 1 : 1 - (r.hoogte[i] - .3) * 4) * (.55 + .45 * r.kalk[i])) },
  wijnstok: { naam: 'Wijngaard', boom: 'wijnrank', product: 'wijn', rijp: 3, vol: 6, oogst: 0, per: .45, terras: true, wereld: 'wijnstok',
    waarom: 'Zonnige hellingen en magere grond; op terrassen het best.',
    geschikt: (r, i, s) => klem((.35 + .2 * Math.min(3, r.helling[i]) / 3 + .2 * r.kalk[i] + (s?.terras?.has(i) ? .25 : 0)) * (r.grond[i] > .85 ? .8 : 1) * (r.water[i] > .7 ? .6 : 1) * (r.hoogte[i] > .7 ? .5 : 1)) },
  granaat: { naam: 'Granaatappels', boom: 'granaat', product: 'granaat', rijp: 3, vol: 6, oogst: 0, per: .5, eten: true, wereld: 'granaat',
    waarom: 'Vraagt goede grond en water in de zomer, dicht bij een bron of beek.',
    geschikt: (r, i) => klem((.2 + .45 * r.water[i] + .35 * r.grond[i]) * (r.hoogte[i] > .6 ? .5 : 1)) },
};
export const SOORTEN = Object.keys(GAARD);
export const isGaard = u => !!GAARD[u];
// wat een boomgaard oplevert, met prijs bij de handelaar (munten per eenheid)
export const PRIJS = { amandelen: 4.5, vijgen: 2, johannesbrood: 1.4, wijn: 4.5, granaat: 2.5 };
export const PRODNAAM = { olie: 'olie', amandelen: 'amandelen', vijgen: 'gedroogde vijgen', johannesbrood: 'johannesbrood', wijn: 'wijn', granaat: 'granaatappels' };
export const VRUCHT = ['granaat', 'vijgen', 'amandelen'];   // wordt gegeten na het graan: wat overblijft, kan het dorp ruilen
export const NOOD = ['johannesbrood'];                        // pas als het graan op is (magere jaren)

/* basisvoorwaarde: geen zee, niet te steil, iets grond */
export function kan(s, i, soort) {
  const r = s.r; if (r.zee[i] || r.helling[i] > 3) return false;
  if (!soort || soort === 'gaard') return r.grond[i] > .08 && SOORTEN.some(k => GAARD[k].geschikt(r, i, s) > .3);
  return r.grond[i] > .08 && GAARD[soort].geschikt(r, i, s) > .3;
}
/* geschiktheid voor een reeks cellen: gemiddelde, plus een woord en een kleur voor de kaart */
export function score(s, cellen, soort) {
  if (!cellen?.length) return { v: 0, woord: '', kleur: '' };
  let t = 0; for (const c of cellen) t += GAARD[soort].geschikt(s.r, c, s); const v = t / cellen.length;
  return { v, woord: v >= .7 ? 'goed' : v >= .5 ? 'gaat' : v >= .3 ? 'mager' : 'slaat niet aan', kleur: v >= .7 ? 'groen' : v >= .5 ? 'geel' : v >= .3 ? 'oranje' : 'rood' };
}
export function besteSoort(s, cellen) { return SOORTEN.map(k => [k, score(s, cellen, k).v]).sort((a, b) => b[1] - a[1])[0][0]; }

/* groeistand van een boomgaardcel: 0 stekken, 1 jong, 2 draagt de eerste vruchten, 3 volgroeid. f = deel van de volle oogst */
export function stand(s, i) {
  const u = s.cellen.get(i), G = GAARD[u]; if (!G) return null;
  const jaren = s.jaar - (s.plant.get(i) ?? s.jaar), sneller = s.kunde?.keuze?.land === 'tuin' ? .8 : 1;
  const rijp = Math.max(1, Math.round(G.rijp * sneller)), vol = Math.max(rijp + 1, Math.round(G.vol * sneller));
  const f = jaren < rijp ? 0 : Math.min(1, .25 + .75 * (jaren - rijp) / (vol - rijp));
  return { soort: u, jaren, rijp, vol, f, fase: jaren < 1 ? 0 : jaren < rijp ? 1 : f < 1 ? 2 : 3 };
}
export const FASENAAM = ['pas geplant', 'jonge bomen', 'eerste vruchten', 'volgroeid'];

/* oogst van één cel in kwartier z. eff = hoeveel handen er waren; regen = factor van het weer */
export function oogst(s, i, u, z, eff, regen) {
  const G = GAARD[u]; if (!G || z !== G.oogst) return;
  const st = stand(s, i); if (!st.f) return;
  const r = s.r, v = s.voorraad, k = (s.terras.has(i) ? 1.15 : 1) * (G.terras && s.terras.has(i) ? 1.1 : 1);
  const weer = s.weer === 'droogte' ? (u === 'olijf' || u === 'johannesbrood' || u === 'amandel' ? .85 : .6) : Math.min(1.1, .7 + .3 * regen);
  const beurt = G.beurt ? (s.jaar % 2 ? .75 : 1.25) : 1, storm = u === 'olijf' ? (s.stormOlijf || 1) : 1;
  v[G.product] = (v[G.product] || 0) + G.per * st.f * (.5 + .5 * G.geschikt(r, i, s)) * beurt * weer * storm * k * eff;
  const eerst = s.gaardEerst ||= {}, sleutel = u + ':' + (st.fase === 3 ? 'vol' : 'rijp');
  if (!eerst[sleutel]) { eerst[sleutel] = s.jaar; s.kroniek.push({ jaar: s.jaar, wat: st.fase === 3 ? `De ${G.naam.toLowerCase()} staan er volgroeid bij; de oogst is nu volop` : `De jonge ${G.naam.toLowerCase()} dragen voor het eerst` }); }
}
/* arbeid: snoeien in de winter, oogsten in het oogstkwartier; jonge bomen vragen water in de zomer */
export function arbeid(s, i, u, z) {
  const G = GAARD[u]; if (!G) return 0; const st = stand(s, i);
  if (st.fase <= 1) return z === 3 ? .02 : 0;
  return z === G.oogst ? .07 * st.f : z === 1 ? .015 : 0;
}

/* vijgen aan de gevel: een jaar nadat een stenen huis af is, plant het gezin er (meestal) een vijg tegen de zonnige gevel.
   Niet elk gezin: het ene houdt van een tuin, het andere niet. Een vijg draagt na drie jaar wat vijgen en geeft schaduw. */
export function vijgenJaar(s) {
  const V = s.vijgen ||= {};
  for (const pr of s.projecten) {
    if (pr.soort !== 'huis' || pr.fase !== 'klaar' || V[pr.werf] != null || pr.geenVijg) continue;
    if (s.jaar - (pr.af?.jaar ?? s.jaar) < 1) continue;
    const kans = (pr.id * 2654435761 >>> 0) % 100 / 100;   // vast per gezin: de ene wil wel een vijg, de andere niet
    if (kans < .7 && s.r.hoogte[pr.werf] < .7) { V[pr.werf] = s.jaar; if (!s.gaardEerst?.vijggevel) { (s.gaardEerst ||= {}).vijggevel = s.jaar; s.kroniek.push({ jaar: s.jaar, wat: 'Een gezin plant een vijg tegen de gevel van zijn huis' }); } }
    else pr.geenVijg = true;
  }
  // oogst van de gevelvijgen gebeurt in de zomer (zie gevelOogst)
}
export function gevelOogst(s, z, eff) {
  if (z !== 3 || !s.vijgen) return; let n = 0;
  for (const j of Object.values(s.vijgen)) { const a = s.jaar - j; if (a >= 3) n += Math.min(1, .4 + .15 * (a - 3)); }
  if (n) s.voorraad.vijgen = (s.voorraad.vijgen || 0) + n * .2 * eff;
}
export const gevelVijgen = s => Object.keys(s.vijgen || {}).length;
