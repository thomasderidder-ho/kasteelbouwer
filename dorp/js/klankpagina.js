/* Luisterproef van het dorp: dezelfde pagina als de kijkproef (dorp/js/pagina.js), met geluid erbij. Raakt geen spel. */
await import('./pagina.js');
import { maakGeluid } from '../../kern/js/geluid.js'; import { DAG } from '../../kern/js/geluidregel.js'; import { maakDorpsgeluid } from './dorpsgeluid.js'; import { bezigen, kudde } from './leven.js'; import { STAAT } from './staat.js'; import { midden } from './meet.js';
const $ = q => document.getElementById(q), { K } = window.DORP, land = K.land, hoogte = (x, z) => land.op(x, z);
const G = maakGeluid({ map: './kern/geluid/', keuze: { muziek: 'geen' }, niveau: K.lod?.toestel ?? K.kwal }), DG = maakDorpsgeluid(G, { hoogte });
/* de kustlijn, om de 5 m */
const kust = []; for (let z = -190; z <= 190; z += 5) for (let x = -190; x <= 190; x += 5) if (hoogte(x, z) >= 0 && (hoogte(x + 5, z) < 0 || hoogte(x - 5, z) < 0 || hoogte(x, z + 5) < 0 || hoogte(x, z - 5) < 0)) kust.push([x, z]);
G.wereld({ hoogte, kust });
let jaar = -1, moment = 'ochtend', aan = false;
const uurVan = s => { const D = DAG[s]; return { gloren: D.op - .5, ochtend: D.op + 2.4, middag: (D.op + D.onder) / 2, avond: D.onder + .1 }[moment]; };
function nieuwJaar() { jaar = STAAT.jaar; const D = STAAT.D, j = jaar, C = D.cellen.filter(c => c.jaar <= j), W = bezigen(), pub = n => { const c = C.find(q => q.publiek === n); return c ? midden(c.hoek) : null; }, sm = C.find(c => c.nut === 'smidse');
  DG.dorp({ jaar: j, plein: D.net.pleinV.m, bron: D.net.bron, was: j >= 4 ? D.net.bron : null, oven: pub('oven'), kapel: pub('kapel'), smidse: sm ? midden(sm.hoek) : null, deuren: [...new Map(W.map(w => [w.thuis.join(), w.thuis])).values()], tuinen: D.tuinen.filter(t => t.jaar <= j).map(t => midden(t.hoek)) }); }
const NAAM = { bijl: 'bijl', hout: 'hout', hak: 'hak in de grond', spade: 'spade', stenen: 'stenen stapelen', beitel: 'de metselaar tikt', emmer: 'water scheppen', was: 'natte was op steen', riet: 'graan', aambeeld: 'de smid', maalsteen: 'graan malen, achter een muur', hond: 'een hond', haan: 'een haan', klok: 'de kapelklok', deur: 'een deur' };
let bij = 0; function stap() {
  requestAnimationFrame(stap); if (!aan || !G.speelt) return; if (jaar !== STAAT.jaar) nieuwJaar(); const t = G.context.currentTime, s = $('seizoen').value, D = DAG[s], c = K.cam.position, e = K.cam.matrixWorld.elements, q = K.C;
  G.blik({ cam: c, punt: { x: q.x, y: hoogte(q.x, q.z) + 1.5, z: q.z }, rechts: [e[0], e[2]] }); const uur = uurVan(s), weer = { seizoen: s, uur, op: D.op, onder: D.onder, wind: s === 'regen' ? .3 : .2, regen: 0 }; DG.stap(t, weer, bezigen());
  if (performance.now() - bij < 400) return; bij = performance.now(); G.zet({ ...weer, sneeuw: 0, bos: .4 }); const k = kudde(); G.bron('kudde', k ? { soort: 'wei', x: k[0], y: hoogte(...k) + .5, z: k[1], v: .7 } : null);
  const nu = new Set(DG.lijst.filter(q => t - q[0] < 5).map(q => q[1].startsWith('stem') ? 'iemand spreekt' : NAAM[q[1]])); const d = Math.round(Math.hypot(c.x - q.x, c.z - q.z)); $('hoor').textContent = nu.size ? 'Je hoort: ' + [...nu].slice(-4).join(', ') : 'Even geen los geluid.';
}
$('klank').onclick = async () => { aan = !aan; $('klank').setAttribute('aria-pressed', aan); $('klank').textContent = aan ? 'Geluid uit' : 'Geluid aan'; if (aan) { $('hoor').textContent = 'De geluiden worden geladen…'; await G.start(); DG.haal(); nieuwJaar(); } else { await G.stop(); $('hoor').textContent = ''; } };
for (const b of document.querySelectorAll('[data-m]')) b.onclick = () => { moment = b.dataset.m; for (const q of document.querySelectorAll('[data-m]')) q.setAttribute('aria-pressed', q === b); };
/* kijkpunten: van een straat tot het hele dorp */
const PLEK = { plein: () => ({ x: 69, z: -.5, r: 17, el: 20 }), bron: () => ({ x: STAAT.D.net.bron[0], z: STAAT.D.net.bron[1], r: 14, el: 20 }), dorp: () => ({ x: 62, z: -8, r: 72, el: 16 }), ver: () => ({ x: 62, z: -8, r: 230, el: 20 }) };
for (const b of document.querySelectorAll('[data-p]')) b.onclick = () => Object.assign(K.D, PLEK[b.dataset.p]());
window.__klank = { G, DG, bezigen, zetMoment: m => document.querySelector(`[data-m=${m}]`).click(), plek: p => document.querySelector(`[data-p=${p}]`).click() }; requestAnimationFrame(stap);
