/* Hoe planten van dezelfde soort bij elkaar staan (vaste regel van Thomas, 25 december 2026: "Onderzoek steeds hoe planten in groep groeien binnen dezelfde soort").
   Eén rij per soort. Wat in het landschap een goede plek is, staat in leefwereld.js en zaaien.js; hier staat enkel hoe de groep zelf eruitziet.

   vorm:
     wortelstok  één plant die ondergronds uitdijt: dichte, aaneengesloten vlek; oud in het midden, jong en lager aan de rand; alle stengels zijn dezelfde plant, dus zelfde tint en zelfde ritme. Oude grote vlekken vallen in het midden open
     uitloper    dochters aan bovengrondse uitlopers: losse matten, moeder en dochters door elkaar, zelfde tint
     bol         bollen of knollen die splitsen: kleine, dichte klonten van bijna even grote planten, met daartussen losse zaailingen
     zaad        moederplant met losse zaailingen eromheen: hoe verder, hoe zeldzamer; alle leeftijden, elke plant een eigen tint
     tweejarig   uit zaad; ongeveer de helft is een bloemloze rozet van het eerste jaar, de andere helft bloeit; twee leeftijden, weinig ertussen
     eenjarig    alles kiemde samen: even oud; dicht opeen in het midden en daar smaller en iets hoger, aan de rand breder
     pol         losse pollen op afstand van elkaar, elk met een eigen leeftijd; weinig jonge

   getallen: [vorm, aantal nakomelingen, afstand in meter waarbinnen de helft valt, staart (1 = kort, 3 = enkele zeer ver), bron]. De afstanden zijn schattingen op het oog, behalve waar de bron er een geeft.
   bron: 1 = opgezocht op 25 december 2026, 0 = algemene kennis, nog niet nagekeken.
     varen, rus: wortelstokken en grote vlekken uit één plant (Nature Index, Bracken Fern Ecology; Garden Organic, Rushes: zaad zelden verder dan 2,5 m)
     toorts: helft van het zaad binnen 1 m, hoogstens 11 m; tweejarig, rozet moet eerst groot genoeg zijn (USDA FEIS, Verbascum thapsus)
     vingerhoed: tweejarig, massaal op kapvlakten uit de zaadvoorraad (Acta Botanica Neerlandica 1992)
     kardoen: enkel uit zaad, meest vlak bij de moeder, zelden verder dan 20 m; oudere planten worden bossen met veel stengels (Cal-IPC)
     zeeajuin: meerdere bollen in een klont (Wikipedia, Drimia maritima); tijm: kruipend, tot 30 cm breed (Wikipedia, Thymus herba-barona)
     nieskruid, characias: zaad met een mierenbroodje, door mieren versleept; characias schiet het eerst zelf weg (core.ac.uk 36088312 over Helleborus foetidus; Universitat Autònoma de Barcelona over Euphorbia characias)
     zeegroene zegge: ver kruipende wortelstok, grote vlekken (New Zealand Plant Conservation Network); hangende zegge: zaad kiemt rond de voet, zo wordt één plant een groep (RHS)
     daslook: zaad valt vlak bij de moeder en bollen splitsen, zo ontstaat een dicht tapijt van verschillende leeftijden (AGRIS, Oborny e.a. 2011); acanthus: uitlopers en zaad (The Ferns; Wikiwand)
     braam: scheuten wortelen aan de top en vormen struweel (Garden Organic) */
import { h2, klem, glad } from './land.js';
import { EILAND } from './eilanden/nu.js';
import { PLEKKEN } from './jaar1/plekken.js';
export const GROEP = {
  varen1: ['wortelstok', 20, 1.1, 1.2, 1], rus1: ['wortelstok', 14, .6, 1.2, 1], zeegroen1: ['wortelstok', 14, .55, 1.1, 1], netel1: ['wortelstok', 14, .5, 1.1, 0], alant1: ['wortelstok', 5, .5, 1.3, 0], nepita1: ['wortelstok', 6, .5, 1.3, 0], esparto1: ['wortelstok', 14, .9, 1.4, 0],
  tijm1: ['uitloper', 16, .5, 1.3, 1], waterkers1: ['uitloper', 12, .5, 1.1, 0], bosaardbei1: ['uitloper', 60, .85, 1.1, 0], pkussen: ['uitloper', 10, 1.3, 1.6, 0], pkussenc: ['uitloper', 9, 1.2, 1.5, 0],
  riet1: ['wortelstok', 24, .55, 1.1, 0],
  affodil1: ['bol', 9, .9, 1.6, 0], zeeajuin1: ['bol', 3, .7, 2.2, 1], look1: ['bol', 14, .45, 1.4, 0], daslook1: ['bol', 60, 1.25, 1.1, 1],
  acanthus1: ['uitloper', 5, .6, 1.4, 1], smeerwortel1: ['wortelstok', 110, 1, 1.1, 0], engelwortel1: ['zaad', 4, .9, 1.7, 0], salie1: ['zaad', 7, .9, 1.7, 0], lupine1: ['eenjarig', 20, 1, 1.4, 0],
  lavendel1: ['zaad', 15, .75, 1.3, 0], immortelle1: ['zaad', 12, 1.3, 1.8, 0], cistus2: ['zaad', 11, 1.2, 1.4, 0], nieskruid1: ['zaad', 9, .8, 1.8, 0], foetidus1: ['zaad', 7, .8, 1.8, 1], characias1: ['zaad', 6, 1.3, 2.2, 1], kardoen1: ['zaad', 10, .95, 1.2, 1], kappertje1: ['zaad', 7, .95, 1.3, 0],
  zeevenkel1: ['zaad', 7, .9, 1.8, 0], lamsoor1: ['zaad', 10, .6, 1.5, 0], venkel1: ['zaad', 6, .9, 1.9, 0], silene1: ['zaad', 7, .7, 1.7, 0], strandbiet1: ['zaad', 6, .9, 2, 0], cichorei1: ['zaad', 5, .9, 1.8, 0],
  vingerhoed1: ['tweejarig', 4, 1.2, 2, 1], toorts1: ['tweejarig', 2, 1.3, 2.2, 1], smyrnium1: ['tweejarig', 12, .8, 1.5, 0], distel1: ['tweejarig', 3, 2, 2.4, 0],
  polgras1: ['pol', 9, 1.6, 1.3, 0], hangzegge1: ['pol', 15, .4, 1, 1], kustzegge1: ['pol', 7, .7, 1.4, 0], kussen1: ['zaad', 8, 1.2, 1.5, 0],
  /* struiken: vast te gebruiken zodra de plantenlijsten opnieuw gebakken worden; leeftijd en hoogte van struiken worden bij het laden niet gewijzigd, want de spelregels lezen luwte uit de lijst */
  /* monnikspeper zaait zich uit in stroken langs het water, Etnabrem los verspreid met jonge planten ertussen, granaatappel maakt wortelopslag aan de voet; op veldfoto's gezien, afstanden geschat */ vitex1: ['zaad', 5, 1.9, 1.2, 0], etna1: ['zaad', 5, 2.1, 1.3, 0], granaat1: ['uitloper', 5, 1.5, 1.2, 0],
  braam1: ['uitloper', 8, 2, 1.4, 1], brem2: ['zaad', 10, 1.6, 1.5, 0], cytisus1: ['zaad', 8, 1.6, 1.5, 0], genista1: ['zaad', 10, 1, 1.4, 0], cistus1: ['zaad', 12, 1.2, 1.4, 0], cistusr1: ['zaad', 10, 1.1, 1.4, 0], boomheide1: ['zaad', 7, 1.8, 1.5, 0], mirte1: ['zaad', 4, 2.5, 2.4, 0], mastiek1: ['zaad', 4, 3, 2.4, 0], rozemarijn1: ['zaad', 8, 1.3, 1.5, 0], wolfsmelk1: ['zaad', 6, 1.6, 1.9, 0], jeneverbes1: ['zaad', 3, 4, 2.6, 0] };
/* hoe ver planten van een soort in elkaar mogen groeien: 1 = gewoon, lager = dichter opeen (tapijten en pollen die in elkaar haken) */
const DICHT = { hangzegge1: .4, kappertje1: .55, riet1: .7, daslook1: .75, smeerwortel1: .48, kardoen1: .42, bosaardbei1: .55, tijm1: .7, varen1: .75 }; export const dichtOpeen = n => DICHT[n] ?? 1;
/* een soort die hier nog niet staat, gedraagt zich als een gewone zaaier */
const GEWOON = ['zaad', 8, 1.2, 1.5, 0]; export const groepVan = n => GROEP[n] ?? GEWOON;
/* voor zaaien.js: [aantal, helft binnen, staart]. Enkel de soorten die altijd in de lijst zitten; eilandflora.js vult aan */
export const SPREID = Object.fromEntries(['varen1', 'pkussen', 'pkussenc', 'lavendel1', 'immortelle1', 'cistus2', 'affodil1', 'nieskruid1', 'zeeajuin1', 'vingerhoed1', 'toorts1', 'distel1', 'kardoen1', 'rus1', 'polgras1', 'kussen1'].map(n => [n, GROEP[n].slice(1, 4)]));
/* hoe ver een nakomeling terechtkomt, u = toeval van 0 tot 1 */
export const afstand = (n, u) => { const [, half, staart] = SPREID[n] || (GROEP[n]?.slice(1, 4) ?? [0, 1.2, 1.5]); return Math.min(14, half * (-Math.log(1 - u * .999) / .693) ** (.5 + .5 * staart)); };

/* leeftijd van 0 (zaailing) tot 1 (oud): e = plaats in de groep (0 midden, 1 rand), t = toeval van 0 tot 1 */
/* kardoen: de moeder in het midden, daarrond volgroeide planten, vanaf ongeveer een meter kleine zaailingen (Thomas, 26 december 2026) */
export const karJong = (d, t) => d < .05 ? .97 : d < 1.05 ? .42 + .4 * t : .03 + .22 * t;
const OUD = {
  wortelstok: (e, t) => .98 - .72 * e ** 1.6 - .22 * t, uitloper: (e, t) => .85 - .3 * e - .5 * t * t, bol: (e, t) => t < .2 ? .12 + .5 * t : .55 + .4 * t, pol: (e, t) => t < .14 ? .12 : .4 + .6 * t,
  zaad: (e, t) => e < .12 ? .95 : klem(.86 - .5 * e - .45 * (t - .35), .04, .92), tweejarig: (e, t) => t < .46 ? .04 + .4 * t : .6 + .4 * t, eenjarig: (e, t) => .42 + .2 * t };
export const oudIn = (naam, e, t) => klem(OUD[groepVan(naam)[0]](klem(e, 0, 1), t), .02, .98);

/* zoekt in een kant-en-klare plantenlijst welke planten samen een groep vormen (dichter bij elkaar dan ongeveer de helft-afstand) en geeft elke plant een leeftijd (p.jong), zoals bij haar soort past.
   Binnen een groep vertrekken alle planten van dezelfde maat; de leeftijd maakt daarna het verschil. Planten uit één wortelstok of bol krijgen dezelfde tint en verkleuren samen (p.samen) */
/* de lage kussens zijn een verzamelvorm zonder vaste soort. Thomas (25-12): enkel als het echt nodig is. Vier op de vijf worden daarom een herkenbare soort, per plek van een paar meter dezelfde; langs muren en richels blijven er enkele over */
const KUSSENVOOR = { pkussen: ['cistus2', 'tijm1', 'nepita1', 'lavendel1'], pkussenb: ['tijm1', 'silene1', 'zeegroen1', 'nepita1'], pkussenc: ['immortelle1', 'lavendel1', 'tijm1', 'cistus2'] };
export function kussensWeg(P, S) { if (EILAND?.alles) return; const nr = Object.fromEntries(S.map((s, i) => [s.naam, i]));
  for (const [van, naar] of Object.entries(KUSSENVOOR)) { const L = naar.filter(n => n in nr), s = nr[van]; if (s === undefined || !L.length) continue; P.forEach((p, i) => { if (p.s !== s || p.vast || h2(i, 911) < .2) return; const a = Math.floor(p.x / 3.4 + .35 * Math.sin(p.z * .7)), b = Math.floor(p.z / 3.4 + .35 * Math.sin(p.x * .6)); p.s = nr[L[Math.floor(h2(a * 131 + b * 17, 912) ** 1.35 * L.length) % L.length]]; }); } }
/* Een deel van de volgroeide planten wordt een andere, grotere of oudere versie: [versie, kans, vanaf welke leeftijd]. Niet binnen 40 m van een kampplek: daar rekent het spel met de luwte van de struiken zoals ze gebakken zijn */
/* plantenviewer: welke planten van een groep een andere versie zijn; k = volgnummer, 0 is de moeder in het midden */
export const INGROEP = { vitex1: k => k % 2 ? 'vitex2' : null, etna1: k => k % 5 === 0 ? null : k % 2 ? 'etna2' : 'etna1', granaat1: k => k ? 'granaat2' : null, kardoen1: k => k ? null : 'kardoen2', salie1: k => k % 5 < 3 && k % 5 !== 1 ? 'salie2' : null, smeerwortel1: k => k % 2 ? 'smeerwortel2' : null, acanthus1: k => k % 3 === 0 ? 'acanthus2' : null, lupine1: k => k % 4 === 1 ? 'lupine2' : null };
const WISSEL = { kardoen1: ['kardoen2', .75, .93], smeerwortel1: ['smeerwortel2', .5, 0], acanthus1: ['acanthus2', .45, .6], lupine1: ['lupine2', .22, .45], salie1: ['salie2', .6, .4], kermeseik1: ['kermeseik2', .025, 0], taxus3: ['taxus5', .45, 0] };
function wissel(P, S) { if (EILAND?.alles) return; const nr = Object.fromEntries(S.map((s, i) => [s.naam, i])), W = new Map(Object.entries(WISSEL).filter(([a, [b]]) => a in nr && b in nr).map(([a, [b, kans, van]]) => [nr[a], [nr[b], kans, van]]));
  P.forEach((p, i) => { const w = W.get(p.s); if (!w || p.vast || p.gast || p.weg || p.sx < .01 || (p.jong ?? 1) < w[2] || h2(i, 921) > w[1] || PLEKKEN.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 40)) return; const h = S[w[0]].h; p.s = w[0]; if (h > 2 && !/^kardoen/.test(S[w[0]].naam)) { const m = .85 + .3 * h2(i, 922); p.sx = p.sy = p.m = m; } }); }
export function groepeer(P, S) { groepen_(P, S); wissel(P, S); }
function groepen_(P, S) { kussensWeg(P, S); const per = new Map(); P.forEach((p, i) => { if (p.g > 1 && !p.vast /* leeftijd ligt al vast (plantenviewer) */ && p.sx > .01 && !p.weg /* weggeruimd bij kamp of pad */ && GROEP[S[p.s].naam] && S[p.s].h < 1.9) per.has(p.s) ? per.get(p.s).push(i) : per.set(p.s, [i]); });
  for (const [nr, L] of per) { const naam = S[nr].naam, [vorm, , half] = GROEP[naam], D = Math.max(1.1, half * 1.4) + S[nr].r * .6, vak = new Map(), sl = (i, j) => i * 65536 + j, ouder = L.map((_, k) => k), wortel = k => { while (ouder[k] !== k) k = ouder[k] = ouder[ouder[k]]; return k; };
    L.forEach((i, k) => { const p = P[i], a = Math.floor(p.x / D) + 9999, b = Math.floor(p.z / D) + 9999; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const q of vak.get(sl(a + u, b + v)) ?? []) if (Math.hypot(P[L[q]].x - p.x, P[L[q]].z - p.z) < D) ouder[wortel(k)] = wortel(q); const s = sl(a, b); vak.has(s) ? vak.get(s).push(k) : vak.set(s, [k]); });
    const groepen = new Map(); L.forEach((i, k) => { const w = wortel(k); groepen.has(w) ? groepen.get(w).push(i) : groepen.set(w, [i]); });
    for (const G of groepen.values()) { const n = G.length, gem = f => G.reduce((s, i) => s + f(P[i]), 0) / n, z0 = h2(G[0], 611), kloon = /wortelstok|uitloper|bol/.test(vorm);
      /* het midden: bij zaad de grootste plant, anders het zwaartepunt; bij grote zaaigroepen heeft elke plek haar eigen moeder, dus dan telt de afstand tot de dichtstbijzijnde grote plant */
      const cx = gem(p => p.x), cz = gem(p => p.z), sx = gem(p => p.sx), sy = gem(p => p.sy), kar = naam === 'kardoen1' && n > 2, M = kar ? [[...G].sort((a, b) => Math.hypot(P[a].x - cx, P[a].z - cz) - Math.hypot(P[b].x - cx, P[b].z - cz))[0]] : vorm === 'zaad' ? [...G].sort((a, b) => P[b].sx - P[a].sx).slice(0, Math.ceil(n / 7)) : null, rand = Math.max(.35, ...G.map(i => Math.hypot(P[i].x - cx, P[i].z - cz)));
      for (const i of G) { const p = P[i], t = h2(i, 612), e = n < 2 ? .1 : M ? Math.min(...M.map(m => Math.hypot(P[m].x - p.x, P[m].z - p.z))) / (half * 1.6) : Math.hypot(p.x - cx, p.z - cz) / rand;
        p.jong = n < 2 ? .3 + .65 * t : kar ? karJong(e * half * 1.6, t) : oudIn(naam, e, t); p.sx = sx; p.sy = sy; if (vorm === 'eenjarig') { p.sx *= .82 + .3 * e; p.sy *= 1.08 - .16 * e; }
        if (kloon) { p.l = .94 + .12 * z0 + .05 * (t - .5); p.samen = (z0 - .5) * .34 + (t - .5) * .06; }
        /* oud midden van een grote wortelstokvlek: dun en open */ if (vorm === 'wortelstok' && n > 11 && z0 > .35 && e < .34 && h2(i, 613) < .72) p.sx = p.sy = p.m = .001; } } } }
