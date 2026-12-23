/* Controle van de houtkapregel: node landgeheugen/hulp-bos.mjs. Drukt de opbrengst per leeftijd af en toetst de afspraken. */
import * as B from './js/bos.js';
const M = 153, jaren = (v, n, vreet) => { for (let i = 0; i < n * 6; i++) B.groei(v, 1 / 6, vreet); return v; }, eis = (naam, goed) => { console.log(goed ? 'goed ' : 'FOUT ', naam); if (!goed) process.exitCode = 1; };
for (const s of ['kastanje', 'steeneik', 'den']) for (const j of [1, 2, 4, 7, 12, 16]) { const v = B.nieuw(s, j); console.log(s, j, B.fase(v), '|', B.zeg(B.oogst(v, M)), '|', B.oogst(v, M).m3.toFixed(1), 'm3, per jaar', (B.oogst(v, M).m3 / j).toFixed(2)); }
const ha = j => B.oogst(B.nieuw('kastanje', j), 1e4).m3; eis('15 jaar geeft ongeveer 160 m3 per hectare', Math.abs(ha(3.75) - 160) < 20); eis('50 jaar geeft ongeveer 535 m3', Math.abs(ha(12.5) - 535) < 5); { let b = 0, w = 0; for (let j = 2; j < 16; j += .25) if (ha(j) / j > b) { b = ha(j) / j; w = j; } eis('hoogste aanwas per jaar rond 6,5 speljaar (26 echte): ' + w, w > 5.5 && w < 8); }
{ const v = B.nieuw('kastanje', 5); B.kap(v, M); jaren(v, 4); eis('kastanje is 4 jaar na de kap weer hakhout', B.fase(v) === 'hakhout' && v.leven === 1); }
{ const v = B.nieuw('kastanje', 5); B.kap(v, M); jaren(v, 4, true); eis('geiten doden de stronken, dan komt bos uit zaad', !B.levend(v)); jaren(v, 10); eis('en dat duurt 10 jaar', B.fase(v) === 'bos uit zaad'); }
{ const v = B.nieuw('den', 14); B.kap(v, M); jaren(v, 2.5); eis('den loopt niet uit, eerst struiken', B.fase(v) === 'struiken' && !B.levend(v)); }
{ const v = B.nieuw('kastanje', 2); for (let i = 0; i < 6; i++) { B.kap(v, M); jaren(v, 1.2); } eis('telkens te jong kappen put de stronk uit', v.leven < .3); }
{ const v = B.nieuw('kastanje', 5), h = B.nieuw('kastanje', 12); B.dun(v, M); jaren(v, 7); eis('één stam per stronk geeft op 12 jaar meer balken dan gewoon hakhout', B.oogst(v, M).balken > B.oogst(h, M).balken); }
