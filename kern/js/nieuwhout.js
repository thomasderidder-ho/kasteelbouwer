/* Drie soorten op vraag van Thomas (26 december 2026): monnikspeper, Etnabrem en granaatappel, "struik tem boom voorzien". Elke soort heeft drie bouwwijzen: lage struik (2), hoge struik met vele stammen (1) en een boompje op één of twee stammen (3).
   Monnikspeper, Vitex agnus-castus: vochtige plekken langs beken en aan de kust (Useful Temperate Plants), samen met oleander en tamarisk (EUNIS, habitat 1327). Bladverliezend; handvormig blad met vijf tot zeven smalle blaadjes, paarsblauwe aren van juni tot september, daarna donkere bolletjes die op de kale takken blijven.
   Etnabrem, Genista etnensis: Corsica en Sardinië (ondersoort sarda) en Sicilië, zonnige, stenige, arme grond (Wikipedia); 4,5 tot 6 m, uitzonderlijk hoger; groene, bijna bladloze, hangende twijgen; massaal goudgele bloei in juli (Trees and Shrubs Online).
   Granaatappel, Punica granatum: inheems van Iran tot Afghanistan, rond de Middellandse Zee een oude cultuurplant (Trees and Shrubs Online), op de Balearen soms verwilderd (Herbari Virtual UIB). Dus nooit als gewone wilde struik: enkel bij muren, ruïnes en in tuinen.
   Kleur per maand, vorm van de kroon en winterbeeld nagekeken op veldfoto's (iNaturalist Open Data; er zit geen foto in het spel). Aantallen en maten van bloemen zijn een schatting op het oog. */
import { h2 } from './land.js';
import { V, G, tel, jaar } from './kruidkaart.js';
import { TOOI, OP, kies, top, roos } from './struiktooi.js';
import { eigenKroon, KROON } from './kroon.js';
import { TINT, LEVEN } from './kruidlaag.js';
import { KLASSE_C } from './corsica.js';
import { BLADRIJK } from './bladeren.js';
export const NIEUWHOUT = BLADRIJK && KROON ? ['vitex1', 'vitex2', 'vitex3', 'etna1', 'etna2', 'etna3', 'granaat1', 'granaat2', 'granaat3'] : [];
if (NIEUWHOUT.length) { const vit = () => [104, 94, 82], etn = y => y < 1.4 ? [104, 92, 78] : [92, 92, 62], gra = () => [112, 98, 82];
  eigenKroon({
    vitex1: ['vitex', 3.3, 2.1, 211, [66, 90, 48], vit, .25, 1.5, 'vitextak'], vitex2: ['vitexlaag', 1.7, 1.35, 217, [68, 92, 50], vit, .2, 2.4, 'vitextak'], vitex3: ['vitexboom', 4.7, 2.4, 223, [66, 90, 48], vit, .27, 1.2, 'vitextak'],
    etna1: ['etna', 3.7, 1.9, 227, [104, 122, 62], etn, .34, 1.35, 'etnatak'], etna2: ['etnalaag', 1.8, 1.25, 229, [106, 126, 64], etn, .27, 2.1, 'etnatak'], etna3: ['etnaboom', 5.8, 2.7, 233, [102, 120, 62], etn, .38, 1, 'etnatak'],
    granaat1: ['granaat', 2.9, 1.7, 239, [62, 88, 34], gra, .2, 1.7, 'granaattak'], granaat2: ['granaatlaag', 1.6, 1.2, 241, [64, 92, 36], gra, .17, 2.5, 'granaattak'], granaat3: ['granaatboom', 4.1, 2, 251, [60, 86, 33], gra, .22, 1.35, 'granaattak'] });
  Object.assign(KLASSE_C, { vitex: 'altijd', etna: 'altijd', granaat: 'altijd' });
  Object.assign(TINT, {
    vitex: { zaai: [1.2, 1.02, .66], groei: [1.02, 1.1, .82], oogst: [.94, 1, .9], droog: [.96, .98, .84] },
    etna: { zaai: [.94, .94, .84], regen: [.86, .9, .84], bloei: [.96, 1.02, .82], groei: [1.04, 1.14, .8], oogst: [1.04, 1.06, .78], droog: [1.02, .98, .78] },
    granaat: { zaai: [1.75, 1.18, .72], bloei: [1.42, 1.08, .8], groei: [1.18, 1.22, .86], oogst: [.96, 1.02, .86], droog: [.98, .98, .8] } });
  Object.assign(LEVEN, { vitex: { zaai: [.8], regen: [0], bloei: [0] }, granaat: { zaai: [.85], regen: [0], bloei: [.3] } });
  const zij = (k, r) => V(Math.cos(k * G) * r, (h2(k, 1181) - .5) * r, Math.sin(k * G) * r);
  /* de vrucht: bijna rond, met zes flauwe kanten en onderaan het open kroontje van de kelk */
  const appel = (b, P, r, deel, k) => { const L = r * 1.8, sch = (h2(k, 1182) - .5) * .6, sz = (h2(k, 1183) - .5) * .6, m = tel(12, 8), prof = tel(0, 1) ? [[0, .2], [.22, .86], [.6, 1], [.95, .4], [1.2, .46]] : [[0, .16], [.08, .52], [.24, .88], [.45, 1.02], [.66, .97], [.84, .7], [.95, .36], [1.04, .27], [1.24, .5]];
    const punt = (i, j) => { const a = i / m * 6.2832, [h, w0] = prof[j], kroon = j === prof.length - 1, w = kroon ? w0 * (i % 2 ? .62 : 1.12) : w0, hh = kroon ? h * (i % 2 ? .9 : 1.04) : h, kant = 1 + .035 * Math.cos(6 * a + k), y = -hh * L, u = V(Math.cos(a), 0, Math.sin(a)); return [V(P.x + u.x * w * r * kant + sch * y, P.y + y, P.z + u.z * w * r * kant + sz * y), .38 + .16 * Math.cos(a), 1.2 + .22 * (.5 - Math.min(1, h)), u.multiplyScalar(.35 + .65 * w).add(V(0, .75 * (.5 - h) + .12, 0)).normalize()]; }, H = [];
    for (let i = 0; i < m; i++) for (let j = 0; j + 1 < prof.length; j++) { const A = punt(i, j), B = punt(i + 1, j), C = punt(i, j + 1), D = punt(i + 1, j + 1); H.push(A, C, B, B, C, D); } b.vlak('gladvrucht', P, H, OP, deel, .88 + .24 * h2(k, 1184), 120); };
  Object.assign(TOOI, {
    /* monnikspeper: rechte aren aan het eind van de scheuten, de langste bovenaan; in de herfst dezelfde aar met donkere bolletjes */
    vitex: { delen: [jaar(null, null, null, [150, 160, 128, .4], [112, 92, 190, 1, 140, 120, 204], [110, 90, 178, .8, 134, 120, 184]), jaar([92, 78, 66, 1], [80, 68, 58, .85], [84, 74, 64, .4], null, null, [122, 120, 92, .7])],
      bouw(b, uit, m) { kies(uit, .8, 1191, .15).forEach((q, k) => { const d = q.d.clone().multiplyScalar(.55).addScaledVector(q.n, .3).add(V(0, .75, 0)).normalize(), P = top(q, m, 1.25), l = .22 + .1 * h2(k, 1192); b.twijg('vitexaar', P, d, l, l * .27, OP, 0, .88 + .24 * h2(k, 1193), tel(3, 2), k); if (k % 2) b.twijg('vitexbes', P.clone().add(zij(k, .02)), d, l * .95, l * .2, OP, 1, .88 + .24 * h2(k, 1194), 2, k); }); } },
    /* Etnabrem: de hele kroon goud, bloemen langs de hangende twijgen van dat jaar; daarna hier en daar bruine peulen */
    etna: { delen: [jaar(null, null, null, null, [214, 164, 30, 1, 226, 184, 52], [208, 168, 52, .18]), jaar([104, 84, 58, .5], null, null, null, null, [120, 104, 62, .7])],
      bouw(b, uit, m) { uit.forEach((q, k) => { if (h2(k, 1201) > .86) return; const d = q.d.clone().add(V(0, -.55, 0)).normalize(); b.twijg('etnabloei', q.p.clone().addScaledVector(q.n, .03), d, m * 1.8, m * .95, OP, 0, .84 + .3 * h2(k, 1202), tel(3, 2), k); if (k % 3 === 1) b.twijg('etnabloei', q.p.clone().addScaledVector(q.d, m * .5).addScaledVector(q.n, .06), d.clone().add(zij(k, .6)).normalize(), m * 1.5, m * .85, OP, 0, .86 + .3 * h2(k, 1203), tel(2, 1), k + 7); if (k % 3 === 0) for (let i = 0; i < 2; i++) b.kom('vrucht', top(q, m, .6 + .5 * i).add(zij(k + i, .05)), V(0, -1, 0), .008, -.02, OP, 1, .9, 4); }); } },
    /* granaatappel: vermiljoenrode, gekreukte bloemen op een vlezige rode kelk; vruchten groen, dan geelrood; in de winter hangt er nog een enkele, bruin en gebarsten */
    granaat: { delen: [
      /* kroonbladen */ jaar(null, null, null, [190, 34, 14, .7], [194, 32, 14, 1], [186, 38, 18, .3]),
      /* kelk en knop */ jaar(null, null, null, [164, 30, 16, 1], [162, 28, 16, 1], [158, 44, 24, .35]),
      /* vrucht */ jaar([146, 34, 26, 1, 168, 84, 40], [92, 54, 40, .28], null, null, [148, 128, 62, .45], [164, 116, 56, 1, 158, 66, 38])],
      bouw(b, uit, m) { kies(uit, .5, 1211, .1).forEach((q, k) => { const P = top(q, m, 1.35).addScaledVector(q.n, .03), d = q.n.clone().multiplyScalar(.8).add(V((h2(k, 1212) - .5) * .6, -.15 + .5 * h2(k, 1213), (h2(k, 1214) - .5) * .6)).normalize(); if (k % 3) { b.kom('gladvrucht', P.clone().addScaledVector(d, .02), d.clone().negate(), .013, .034, OP, 1, 1, tel(6, 4)); b.kom('granaatbloem', P.clone().addScaledVector(d, .035), d, .034 + .01 * h2(k, 1215), .016, OP, 0, .92 + .16 * h2(k, 1216), tel(6, 4)); } else b.kom('gladvrucht', P, d, .012, -.03, OP, 1, 1.05, 5); });
        kies(uit, .11, 1221, .12).forEach((q, k) => { const r = .038 + .014 * h2(k, 1222), P = top(q, m, .9).addScaledVector(q.n, .05); appel(b, P, r, 2, k); if (k % 5 === 0) appel(b, P.clone().add(zij(k, r * 1.7)), r * .85, 2, k + 1); }); } } }); }
