/* Kunde: wat het dorp samen leert door te doen (collectieve vaardigheidsboom).
   Elke lijn groeit door het werk dat de bewoners echt doen: wie stenen raapt en stapelt, wordt er beter in.
   Trap 1-3 komen vanzelf; bij trap 4 splitst de lijn en kiest de speler een richting.
   Effect: het werk van die lijn gaat vlotter (minder arbeid per eenheid), en de wereld tekent het fijner (kunde 0..1).
   Zichtbaarheid: een lijn verschijnt pas als er iets in gedaan is; de volgende trap verschijnt als de helft bereikt is. */

export const KUNDE = {
  steen: { naam: 'Steen', trappen: ['Stenen rapen', 'Droog stapelen', 'Strak stapelen'], keuze: { terras: { naam: 'Terrassen bouwen', uitleg: 'Terrassen en keermuren gaan een derde sneller.', plannen: ['terras', 'veldmuur'], factor: .7 }, kalk: { naam: 'Metselen met kalk', uitleg: 'Huizen en stortbakken van steen gaan vlotter; een metselaar komt sneller.', plannen: ['huis', 'stortbak', 'graanschuur'], factor: .8 } },
    uitleg: ['Raapstenen uit weide en ruïne halen en dragen. De eerste trap van alle steenwerk.', 'Stenen zonder mortel op elkaar leggen: veldmuren, putranden.', 'Passende stenen kiezen, rechte lagen, dichte voegen.'] },
  hout: { naam: 'Hout', trappen: ['Sprokkelen', 'Houthakken', 'Vlechten'], keuze: { timmer: { naam: 'Timmeren', uitleg: 'Balken, deuren en daken: schuren en huizen gaan vlotter.', plannen: ['graanschuur', 'huis'], factor: .8 }, hakhout: { naam: 'Hakhout beheren', uitleg: 'Bomen afzetten zodat ze weer uitlopen: het bos raakt niet op.', plannen: ['omheining', 'hut'], factor: .75 } },
    uitleg: ['Dood hout en takken rapen.', 'Bomen vellen, snoeien en in stukken hakken.', 'Takken tot wanden en omheiningen vlechten.'] },
  leem: { naam: 'Leem', trappen: ['Leem steken', 'Leem kneden', 'Lemen wanden'], keuze: { pot: { naam: 'Pottenbakken', uitleg: 'Kruiken en voorraadpotten: een pottenbakker komt sneller.', plannen: ['hut'], factor: .85 }, pleister: { naam: 'Pleisteren', uitleg: 'Gladde, dichte muren: huizen houden beter tegen regen.', plannen: ['huis', 'hut'], factor: .8 } },
    uitleg: ['Leem uit de grond steken bij water.', 'Leem met stro en water mengen tot het goed plakt.', 'Wanden van leem op een vlechtwerk smeren.'] },
  land: { naam: 'Land', trappen: ['Spitten', 'Zaaien en oogsten', 'Akkers op de helling'], keuze: { graan: { naam: 'Graanbouw', uitleg: 'Akkers leveren meer: gouden velden en een dorsvloer.', plannen: ['akker'], factor: .8 }, tuin: { naam: 'Tuinbouw', uitleg: 'Moestuinen en later boomgaarden gaan vlotter.', plannen: ['tuin', 'boomgaard'], factor: .75 } },
    uitleg: ['De grond losmaken met de schop.', 'Weten wanneer je zaait en wanneer je oogst.', 'Op de helling werken zonder dat de grond wegspoelt.'] },
  water: { naam: 'Water', trappen: ['Water dragen', 'Putten graven', 'Water opvangen'], uitleg: ['Water halen bij de bron, met kruiken.', 'Een put graven tot het grondwater en de rand stapelen.', 'Regenwater van daken en rotsen opvangen in een stortbak.'] },
  zee: { naam: 'Zee', trappen: ['Vissen vanaf de kust', 'Netten boeten', 'Zout en zon'], keuze: { tonijn: { naam: 'Tonijnvangst', uitleg: 'In de herfst trekt de tonijn langs: de vissers vangen veel meer.', plannen: ['visplaats'], factor: .8 }, handel: { naam: 'Handel over zee', uitleg: 'Zout en vis voor de overkant: er komen meer handelaars.', plannen: ['zoutpan'], factor: .85 } },
    uitleg: ['Met lijn en fuik vissen vanaf de rotsen.', 'Netten maken en herstellen, de boot onderhouden.', 'Zeewater laten indampen tot zout.'] },
  draad: { naam: 'Draad', trappen: ['Spinnen', 'Weven', 'Verven'], keuze: { kleur: { naam: 'Kleur', uitleg: 'Verven met wortels, schelpen en kruiden: stof met kleur, meer waard en meer kleur in het dorp.', plannen: ['weefhut'], factor: .85 }, zeil: { naam: 'Zeildoek', uitleg: 'Stevig doek voor zeilen en luifels.', plannen: ['weefhut'], factor: .85 } },
    uitleg: ['Wol tot draad spinnen met de spintol.', 'Draad op het weefgetouw tot stof weven.', 'Stof kleuren met wat het eiland geeft.'] },
  vee: { naam: 'Vee', trappen: ['Hoeden', 'Melken en kaas maken', 'Weiden afwisselen'], uitleg: ['Geiten en schapen naar de weide brengen en terug.', 'Melk tot kaas maken die lang goed blijft.', 'De kudde verplaatsen zodat het gras kan herstellen.'] },
};
export const DREMPEL = [0, 0, 15, 50, 120];         // ervaring nodig voor trap t (index = trap; 4 = splitsing)
export const MAT_LIJN = { raapsteen: 'steen', steen: 'steen', hout: 'hout', takken: 'hout', leem: 'leem', klei: 'leem', zand: 'steen' };
export const PLAN_LIJN = { visplaats: 'zee', zoutpan: 'zee', watermolen: 'steen', olijfpers: 'hout', bijenstal: 'hout', weefhut: 'hout', meiler: 'hout', hut: 'hout', huis: 'steen', veldmuur: 'steen', terras: 'steen', put: 'water', stortbak: 'water', graanschuur: 'steen', omheining: 'hout', akker: 'land', tuin: 'land', boomgaard: 'land', hooiland: 'vee', weide: 'vee', plein: 'steen', weg: 'steen', kalkoven: 'steen', kapel: 'steen', uitkijk: 'steen' };

const st = s => (s.kunde ||= { xp: {}, keuze: {}, gezien: {} });
export function xp(s, lijn, n) { if (!lijn || !(n > 0)) return; const K = st(s); K.xp[lijn] = (K.xp[lijn] || 0) + n; }
// trap 0 = nog niets gedaan, 1-3 bereikt, 4 = splitsing gekozen
export function trap(s, lijn) { const K = st(s), x = K.xp[lijn] || 0; if (!(x > 0)) return 0; let t = 1; for (let k = 2; k <= 3; k++) if (x >= DREMPEL[k]) t = k; if (K.keuze[lijn]) t = 4; return t; }
// voortgang naar de volgende trap, 0..1
export function voortgang(s, lijn) { const t = trap(s, lijn), x = st(s).xp[lijn] || 0; if (t >= 4 || t === 0) return t >= 4 ? 1 : 0; const a = DREMPEL[t], b = DREMPEL[t + 1]; return Math.max(0, Math.min(1, (x - a) / (b - a))); }
// mag de speler kiezen? (lijn met splitsing, genoeg ervaring, nog niet gekozen)
export function kanKiezen(s, lijn) { const K = st(s); return !!KUNDE[lijn].keuze && !K.keuze[lijn] && (K.xp[lijn] || 0) >= DREMPEL[4]; }
export function kies(s, lijn, tak) { const K = st(s); if (!kanKiezen(s, lijn) || !KUNDE[lijn].keuze[tak]) return false; K.keuze[lijn] = tak; s.kroniek?.push({ jaar: s.jaar, wat: `Het dorp legt zich toe op ${KUNDE[lijn].keuze[tak].naam.toLowerCase()}` }); return true; }
// kunde 0..1 voor de weergave (bouwplaats.kunde)
export function kunde(s, lijn) { const t = trap(s, lijn); return t === 0 ? 0 : Math.min(1, (t - 1 + voortgang(s, lijn)) / 3); }
// arbeid per eenheid in die lijn: elke trap 7 % minder; een gekozen richting geeft extra op haar plannen
export function factor(s, lijn, soort) { const t = trap(s, lijn); let f = 1 - .07 * Math.max(0, Math.min(3, t) - 1); const k = st(s).keuze[lijn], C = k && KUNDE[lijn].keuze?.[k]; if (C && soort && C.plannen.includes(soort)) f *= C.factor; return f; }
// per seizoen: wat op het land en bij het vee gebeurt, telt ook
export function seizoen(s) { let akker = 0, weide = 0; for (const [, u] of s.cellen || []) { if (u === 'akker' || u === 'tuin') akker++; else if (u === 'weide') weide++; } xp(s, 'land', akker * .2); xp(s, 'vee', weide * .3); if (s.bron?.cel >= 0 && !s.gebouwen?.put) xp(s, 'water', 2 + s.mensen * .1); }
// welke trappen zijn nieuw sinds de vorige keer (voor advies en melding)
export function nieuw(s) { const K = st(s), o = []; for (const l in KUNDE) { const t = trap(s, l), g = K.gezien[l] || 0; if (t > g) { o.push({ lijn: l, trap: t }); K.gezien[l] = t; } else if (kanKiezen(s, l) && !K.gezien[l + '?']) { o.push({ lijn: l, kiezen: true }); K.gezien[l + '?'] = 1; } } return o; }
