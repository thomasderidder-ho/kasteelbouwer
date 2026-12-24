/* Regels voor een riviermonding op eender welke kust. Zuivere data, zonder tekenwerk.
   Twee krachten werken tegen elkaar. De golven gooien zand en grind op tot een wal voor de monding; de rivier spoelt die weg. Hoeveel wal er ligt, is dus een rekening die over het jaar loopt:
   elk seizoen komt er bij wat de golven aanvoeren en gaat er af wat het hoge water meeneemt. Daaruit volgen breedte, hoogte en verloop van de bank, en hoe breed de rivier uitmondt.
     hoog water    de wal spoelt grotendeels weg, de monding is breed, het bruine water loopt vrij de zee in
     halfweg       een wal met een doorbraak op de zwakste plek; de golven duwen de landtong elke maand verder dicht
     laag water    een heel smalle geul, en als de golven winnen gaat ze dicht en blijft er een lagune staan
   Invoer per kust: steen, km2 (stroomgebied), helling (benedenloop), nat (regen t.o.v. Ajaccio), sneeuw (deel van de winterregen dat blijft liggen), korrel (mm), open (0 = beschutte baai, 1 = open zee), strand (m tussen de rotsen).

   Bronnen: rivierafvoer schuurt de drempel uit en golven bouwen hem op, dicht bij weinig afvoer en hoge golven (doi 10.1007/s12237-021-01014-0); de landtong van de Têt was 20 m breed en 1 tot 2 m hoog en verdween
   volledig toen storm en vloedgolf samenvielen, daarna een monding van 250 m (doi 10.3390/w14162463); La Franqui: wal 1 tot 1,5 m, geul 0,6 tot 0,8 m, dicht van eind juli tot eind oktober (doi 10.3390/jmse10121817);
   hoe hoog golven oplopen hangt af van golfhoogte, periode, helling van het strand en korrel, in die volgorde (Poate e.a. 2016, pearl.plymouth.ac.uk 10026.1/9661). De formule voor de oploop is die van Stockdon (2006),
   uit algemene kennis. De ijkgetallen SCHUUR en AANVOER zijn gekozen, niet gemeten: ze zijn afgeregeld op het verloop van La Franqui en de Tavignano. */
import { SEIZ, rivier, stand } from './waterloop.js';
import { EILAND } from './eilanden/nu.js';
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glad = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
/* golven per seizoen op open zee: gewone hoogte, hoogte bij ruw weer (m) en periode (s); westkust van Corsica, schatting */
export const GOLF = [[1.1, 3.4, 7.5], [1.4, 4.2, 8], [1.3, 3.8, 8], [.8, 2.2, 6.5], [.6, 1.5, 5.4], [.7, 1.9, 5.8]];
const SCHUUR = .13, AANVOER = 1.15;
/* de kusten. THUIS is het eiland van jaar 1; de andere zijn proeven om te zien of de regels overal kloppen */
export const KUSTEN = {
  thuis: EILAND ? { naam: EILAND.naam, steen: EILAND.steen, km2: 200, helling: .012, korrel: 2, open: .5, strand: 24, ...EILAND.water } : { naam: 'Granieten baai', steen: 'graniet', km2: 200, helling: .012, korrel: 2, open: .5, strand: 24 },
  kloof: { naam: 'Steile kalkkust', steen: 'kalk', km2: 110, helling: .03, nat: 1.25, sneeuw: .5, korrel: 40, open: .9, strand: 60 },
  vlakte: { naam: 'Vlakke kleikust', steen: 'klei', km2: 160, helling: .002, nat: .8, sneeuw: 0, korrel: .25, open: .55, strand: 400 },
  beek: { naam: 'Droog eiland, open strand', steen: 'graniet', km2: 6, helling: .02, nat: .75, sneeuw: 0, korrel: .6, open: 1, strand: 120 } };
/* oploop van de golven op het strand (m boven zee), 2 % hoogste */
export const oploop = (H, T, tan) => { const L = 1.56 * T * T; return 1.1 * (.35 * tan * Math.sqrt(H * L) + Math.sqrt(H * L * (.563 * tan * tan + .004)) / 2); };
/* elke soort zand heeft zijn eigen helling: fijn zand ligt vlak, grind steil */
export const strandhelling = mm => klem(.095 * mm ** .22, .03, .2);
/* een heel jaar aan een kust. jaar = volgnummer: het ene jaar is natter of stormachtiger dan het andere, en de rivier breekt telkens elders door */
export function kustjaar(K = KUSTEN.thuis, jaar = 1) { const lot = n => { const v = Math.sin(jaar * 127.1 + n * 311.7) * 43758.5453; return jaar === 1 ? .5 : v - Math.floor(v); }, nat = (K.nat ?? 1) * mix(.78, 1.22, lot(1)), ruw = mix(.85, 1.15, lot(2)), R = rivier(K.steen, { km2: K.km2, helling: K.helling, nat, ...K.sneeuw === undefined ? {} : { sneeuw: K.sneeuw } }), tan = strandhelling(K.korrel);
  let wal = .6, top = .8; const uit = []; for (let ronde = 0; ronde < 4; ronde++) R.forEach((r, i) => { const [h, hs, T] = GOLF[i], H = h * K.open * ruw, Hs = hs * K.open * ruw;
    /* kracht van het water per meter breedte (diepte x snelheid²; helling zit in de snelheid) tegen de energie van de golven (hoogte² x periode); grof grind laat zich moeilijker wegspoelen */
    const wegdeel = 1 - Math.exp(-SCHUUR * (r.diep * r.snel ** 2 * r.breed + .3 * r.vloed.diep * r.vloed.snel ** 2 * r.vloed.breed) / (1 + .25 * Math.log2(1 + K.korrel))), bij = 1 - Math.exp(-AANVOER * (H * H * T + .25) * (.55 + .45 * glad(.1, 1, K.korrel)));
    /* evenwicht: wat er ligt na dit seizoen */ wal = klem(wal * (1 - wegdeel) + (1 - wal * (1 - wegdeel)) * bij * (1 - .85 * wegdeel));
    /* breedte van de monding: genoeg doorsnede om het water aan de snelheid door te laten waarbij de bodem net blijft liggen */
    const v = 1 + .45 * Math.log10(1 + K.korrel), md = klem(.42 * r.q ** .36, .1, 2.5), vrij = Math.min(K.strand * .92, r.q / (v * md) * mix(1, 1.5, 1 - wal)), kracht = r.q / (.05 + .55 * H * H * T), dicht = 1 - glad(.15, .55, kracht), mond = vrij * (1 - glad(.5, 1, dicht));
    /* kam: zo hoog als de golven van ruw weer oplopen, lager waar het hoge water hem heeft afgevlakt; dik: hoeveel meter van zee tot lagune */
    const op = oploop(Hs, T, tan); top = Math.max(op, mix(top, op, .3)) * (1 - .25 * wegdeel);   // de hoogste storm van de voorbije maanden blijft in de kam te lezen
    const kam = Math.max(.3, top * mix(.5, 1, wal)), dik = klem(kam / tan * .75 + 2.5, 3, 40) * mix(.45, 1, wal);
    /* waterstand achter de wal (m boven zee): open volgt ze de rivier; dicht vult de lagune zich tot er evenveel door de wal sijpelt als er binnenkomt */
    const lag = mix(.02 + .8 * r.diep, kam * .85 * r.q / (r.q + .15), dicht), breekt = dicht > .5 && r.vloed.diep * .8 > kam * .6;
    uit[i] = { ...r, ...stand(r), wal, dicht, mond, monddiep: dicht > .97 ? 0 : md, kam, dik, breekt, lagune: Math.min(lag, kam + .15 + .5 * (1 - wal)), soort: dicht > .97 ? breekt ? 'dicht, breekt kort open na onweer' : 'dicht' : mond > K.strand * .5 || wal < .3 ? 'weggespoeld' : 'doorbraak', uit: mix(-1, 1, lot(3)), zaad: jaar }; }); return uit; }
export const mondjaar = (K, jaar) => Object.fromEntries(kustjaar(K, jaar).map((w, i) => [SEIZ[i], w]));
/* de maten die het beeld nodig heeft; ze lopen tussen twee seizoenen gewoon in elkaar over */
export const MAAT = ['wal', 'dicht', 'mond', 'monddiep', 'kam', 'dik', 'lagune'];
