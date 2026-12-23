// Automatische spelers voor de regels: node ronde/proef.mjs [zaad]
import * as Q from './js/jaar.js'; import { BOMEN, STRAND } from './js/land.js'; import { SOORTEN, waterdiepte, erin, BRAND } from './js/kamp.js'; import { VONDSTEN } from './js/vondsten.js'; import { verzamelNu } from './js/eten.js';
const zoek = (R, soort, bij, straal, vorm = {}) => { for (let d = 3; d < straal; d += 1) for (let a = 0; a < 6.28; a += .4) for (const hoek of [0, .8, 1.57]) { const v = { x: bij.x + Math.sin(a) * d, z: bij.z + Math.cos(a) * d, hoek, ...vorm }; const u = Q.plan(R, soort, v); if (!u.fout) return u.plan; } return null; };
// De waterkuil komt op de laagste plek die mag, het liefst dichtbij.
const graafKuil = R => { const l = []; for (let d = 4; d < 44; d += 2) for (let a = 0; a < 6.28; a += .35) { const x = R.kamp.x + Math.sin(a) * d, z = R.kamp.z + Math.cos(a) * d; l.push([waterdiepte(x, z) * 30 + d, x, z]); } l.sort((a, b) => a[0] - b[0]); for (const [, x, z] of l) if (!Q.plan(R, 'kuil', { x, z, hoek: 0 }).fout) return; };
// De boom moet vrij vallen: over de omheining, niet op een slaapplaats en niet op een mens of dier.
function valProef(R, naam) { const B = R.valboom, s = Math.sin(R.val), c = Math.cos(R.val), w = R.plannen.find(p => p.soort === 'weide'), stuk = w.gezet.filter(g => !g).length; let mis = []; for (let a = 0; a < 7; a += .5) for (const b of [-1.6, 0, 1.6]) { const x = B.x + s * a + c * b, z = B.z + c * a - s * b; for (const p of R.plannen) if (['afdak', 'rek', 'hut', 'kuil'].includes(p.soort) && erin(p, x, z)) mis.push(p.soort); for (const [k, l] of [['mens', R.wie], ['kind', R.kinderen], ['geit', R.geiten], ['hond', R.honden]]) if (l.some(q => Math.hypot(q.x - x, q.z - z) < .7)) mis.push(k); } console.log(`   val ${naam}: ${stuk} delen omheining stuk${mis.length ? ' GERAAKT ' + [...new Set(mis)] : ', niemand geraakt'}`); if (!stuk) console.log('   OMHEINING NIET GERAAKT'); }
// Balken en brandhout: wat de hutten nog vragen (13 per hut) en wat het vuur dit en volgend seizoen opbrandt.
function haalHout(R) {
  const hut = R.plannen.filter(p => p.soort === 'hut' && p.klaar == null), heeft = hut.reduce((q, p) => q + (p.voorraad.balk || 0) + p.delen.filter((d, i) => d.mat === 'balk' && p.gezet[i]).length, 0);
  const nodig = (R.nu < 3 ? 26 : hut.length * 13) - heeft - Q.ligt(R, 'balk'); R.haal = { brand: 0, twijg: 0, knot: 0, balk: 0 };
  if (R.nu && nodig > 0) R.haal.balk = R.nu === 1 || Q.houtSchatting({ ...R, haal: { balk: 1 } }, 'balk', 1) >= nodig ? 1 : 2;
  if (R.hout < BRAND.seizoen[R.nu] + BRAND.seizoen[(R.nu + 1) % 6] && R.nu !== 3) R.haal.brand = 1;
}
// Verbeteringen waar deze speler elk seizoen voor kiest.
const BETER = [[], ['trap', 'mest', 'vast'], ['vast', 'muisvrij'], [], ['haard', 'stal'], []];
const SPELERS = {
  braaf(R) { const n = R.nu, z = (s, b = R.kamp, r = 26, v) => zoek(R, s, b, r, v); R.eters = [2, 2, 3, 3, 2, 2][n]; R.wijze = verzamelNu(R).sort((a, b) => Q.opbrengst(R, R.eters, b) - Q.opbrengst(R, R.eters, a))[0]; if (n === 0) { z('weide', R.kamp, 24, { b: 9, d: 8 }); for (let i = 0; i < 4; i++) z('afdak'); graafKuil(R); z('moes', R.kamp, 30, { b: 7, d: 4.5 }); } if (n === 1) { z('rek'); z('schaduw', R.kamp, 12); z('hooi'); } if (n === 2) { Q.plan(R, 'dieper'); z('droogrek'); if (Q.kanSoort(R, 'mijt')) z('mijt'); } if (n === 3) { Q.plan(R, 'klieven'); for (let i = 0; i < 3; i++) z('hut'); z('akker', R.kamp, 30, { b: 6, d: 4 }); } if (n === 4) { z('hut'); Q.plan(R, 'rookrek'); const h = R.plannen.find(p => p.soort === 'hut'); if (h) for (const k of [-5, 5, -4, 4]) if (!Q.plan(R, 'geul', { punten: [[h.vorm.x - 5, h.vorm.z + k], [h.vorm.x + 5, h.vorm.z + k]] }).fout) break; } for (const s of BETER[n]) if (Q.kanSoort(R, s)) Q.plan(R, s); haalHout(R); },
  vist(R) { this.braaf(R); R.eters = 3; R.wijze = 'vissen'; },
  slordig(R) { this.braaf(R); R.eters = 2; R.wijze = 'vissen'; },
  minst(R) { if (R.nu === 0) zoek(R, 'weide', R.kamp, 24, { b: 8, d: 7.6 }); R.eters = 0; },
  gulzig(R) { for (const s of Object.keys(SOORTEN)) if (Q.kanSoort(R, s)) for (let i = 0; i < SOORTEN[s].max; i++) SOORTEN[s].gebaar === 'direct' ? Q.plan(R, s) : zoek(R, s, R.kamp, 30, SOORTEN[s].gebaar === 'vlak' ? { b: 9, d: s === 'weide' ? 8 : 5 } : {}); R.eters = 1; },
};
const [ZZ, BB] = [process.argv[2] || 1, process.argv[3]];
for (const zaad of [+ZZ]) for (const boom of BOMEN.filter(b => !BB || b.id === BB)) for (const naam in SPELERS) {
  let R = Q.nieuw(zaad), t0 = Date.now(), regel = []; let mars = 0; while (R.fase !== 'kiezen') { if (naam === 'gulzig' && R.fase === 'dagmars' && !R.mars.naar && !R.mars.kijk) { const b = BOMEN[Math.floor(mars / 40) % 3]; Q.stuur(R, ...(mars % 40 < 26 ? [STRAND.x - 96 + mars % 7 * 30, STRAND.z - 22 - mars % 5 * 14] : [b.x, b.z])); } Q.stap(R, .1); if ((mars += .1) > 1800) { console.log('VAST verkenning', naam, R.ontdekt); process.exit(1); } if (Math.abs(mars - 30) < .05) R = Q.uitpakken(JSON.parse(JSON.stringify(Q.inpakken(R)))); } Q.kiesKamp(R, boom.id);
  for (let s = 0; s < 6; s++) {
    SPELERS[naam](R); const vraagt = Q.open(R).reduce((q, p) => q + Q.raming(R, p).handen, 0), vrij = (Q.verdeel(R), R.handen.vrij); for (let i = 0; i < 100; i++) Q.stap(R, .1); Q.begin(R); let n = 0;
    while (R.fase !== 'avond' && n++ < 4000) { Q.stap(R, .1); if (naam === 'braaf' && n % 50 === 0) for (const id of R.actief.keys()) if (R.speur?.some(g => g.doel === id && g.fase === 'kijk')) Q.vind(R, id); if (n === 700) R = Q.uitpakken(JSON.parse(JSON.stringify(Q.inpakken(R)))); R.nieuws.length = 0; if (R.fase === 'storm' && R.st > 25.5 && R.st < 25.7) valProef(R, naam); }
    if (R.fase !== 'avond') { console.log('VAST', naam, boom.id, s, R.fase, R.t); process.exit(1); }
    regel.push(`   ${Q.SEIZOENEN[s].naam.padEnd(10)} vraagt ${vraagt.toFixed(1)}/${vrij} klaar [${R.verslag.klaar.map(i => R.plannen.find(p => p.id === i).soort)}] bezig [${R.verslag.bezig.map(i => { const p = R.plannen.find(p => p.id === i); return p.soort + Math.round(p.gezet.filter(Boolean).length / p.gezet.length * 100); })}] eten ${R.eten.toFixed(1)} ${R.wijze} ${JSON.stringify(R.mand, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v)} kuil ${Q.kuilPeil(R).toFixed(2)} bron ${R.bron.id} ${Math.round(R.bron.d)}m gemeld [${R.gemeld}] vondsten ${R.verslag.vondsten.length}`);
    Q.verder(R);
  }
  console.log(`\n${naam}, ${boom.id}, zaad ${zaad} (${Date.now() - t0} ms)`); console.log(regel.join('\n')); console.log('   raad', R.plekken.join(), 'zorgen', R.zorgen.join(), 'stenen', [0, 1, 2, 3].map(g => Q.steen(R, g)).join(), 'gevonden', Object.keys(R.gevonden).length, 'van', VONDSTEN.length);
}
