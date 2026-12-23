// Automatische spelers voor de regels: node ronde/proef.mjs [zaad]
import * as Q from './js/jaar.js'; import { BOMEN, STRAND } from './js/land.js'; import { SOORTEN, waterdiepte } from './js/kamp.js'; import { VONDSTEN } from './js/vondsten.js';
const zoek = (R, soort, bij, straal, vorm = {}) => { for (let d = 3; d < straal; d += 1) for (let a = 0; a < 6.28; a += .4) for (const hoek of [0, .8, 1.57]) { const v = { x: bij.x + Math.sin(a) * d, z: bij.z + Math.cos(a) * d, hoek, ...vorm }; const u = Q.plan(R, soort, v); if (!u.fout) return u.plan; } return null; };
const kuilplek = R => { let b = null; for (let d = 4; d < 34; d += 2) for (let a = 0; a < 6.28; a += .35) { const x = R.kamp.x + Math.sin(a) * d, z = R.kamp.z + Math.cos(a) * d, s = waterdiepte(x, z) * 30 + d; if (!b || s < b[0]) b = [s, x, z]; } return { x: b[1], z: b[2] }; };
const SPELERS = {
  braaf(R) { const n = R.nu, z = (s, b = R.kamp, r = 26, v) => zoek(R, s, b, r, v); R.eters = [2, 2, 3, 3, 2, 2][n]; if (n === 0) { z('weide', R.kamp, 20, { b: 10, d: 8 }); for (let i = 0; i < 4; i++) z('afdak'); z('kuil', kuilplek(R), 20); } if (n === 1) { z('rek'); z('schaduw', R.kamp, 12); } if (n === 2) { Q.plan(R, 'dieper'); z('droogrek'); if (Q.kanSoort(R, 'mijt')) z('mijt'); } if (n === 3) { Q.plan(R, 'klieven'); for (let i = 0; i < 3; i++) z('hut'); z('akker', R.kamp, 30, { b: 6, d: 4 }); } if (n === 4) { z('hut'); Q.plan(R, 'rookrek'); const h = R.plannen.find(p => p.soort === 'hut'); if (h) for (const k of [-5, 5, -4, 4]) if (!Q.plan(R, 'geul', { punten: [[h.vorm.x - 5, h.vorm.z + k], [h.vorm.x + 5, h.vorm.z + k]] }).fout) break; } },
  minst(R) { if (R.nu === 0) zoek(R, 'weide', R.kamp, 20, { b: 8, d: 7 }); R.eters = 0; },
  gulzig(R) { for (const s of Object.keys(SOORTEN)) if (Q.kanSoort(R, s)) for (let i = 0; i < SOORTEN[s].max; i++) SOORTEN[s].gebaar === 'direct' ? Q.plan(R, s) : zoek(R, s, R.kamp, 30, SOORTEN[s].gebaar === 'vlak' ? { b: 12, d: 9 } : {}); R.eters = 1; },
};
const [ZZ, BB] = [process.argv[2] || 1, process.argv[3]];
for (const zaad of [+ZZ]) for (const boom of BOMEN.filter(b => !BB || b.id === BB)) for (const naam in SPELERS) {
  let R = Q.nieuw(zaad), t0 = Date.now(), regel = []; while (R.fase === 'aankomst') Q.stap(R, .1); Q.kiesBoom(R, boom.id);
  for (let s = 0; s < 6; s++) {
    SPELERS[naam](R); const vraagt = Q.open(R).reduce((q, p) => q + Q.raming(R, p).handen, 0), vrij = (Q.verdeel(R), R.handen.vrij); for (let i = 0; i < 100; i++) Q.stap(R, .1); Q.begin(R); let n = 0;
    while (R.fase !== 'avond' && n++ < 4000) { Q.stap(R, .1); if (naam === 'braaf' && n % 50 === 0) for (const id of R.actief.keys()) if (R.kinderen.some(k => k.doel === id && k.bij)) Q.vind(R, id); if (n === 700) R = Q.uitpakken(JSON.parse(JSON.stringify(Q.inpakken(R)))); R.nieuws.length = 0; }
    if (R.fase !== 'avond') { console.log('VAST', naam, boom.id, s, R.fase, R.t); process.exit(1); }
    regel.push(`   ${Q.SEIZOENEN[s].naam.padEnd(10)} vraagt ${vraagt.toFixed(1)}/${vrij} klaar [${R.verslag.klaar.map(i => R.plannen.find(p => p.id === i).soort)}] bezig [${R.verslag.bezig.map(i => { const p = R.plannen.find(p => p.id === i); return p.soort + Math.round(p.gezet.filter(Boolean).length / p.gezet.length * 100); })}] eten ${R.eten.toFixed(1)} kuil ${Q.kuilPeil(R).toFixed(2)} bron ${R.bron.id} ${Math.round(R.bron.d)}m gemeld [${R.gemeld}] vondsten ${R.verslag.vondsten.length}`);
    Q.verder(R);
  }
  console.log(`\n${naam}, ${boom.id}, zaad ${zaad} (${Date.now() - t0} ms)`); console.log(regel.join('\n')); console.log('   raad', R.plekken.join(), 'zorgen', R.zorgen.join(), 'stenen', [0, 1, 2, 3].map(g => Q.steen(R, g)).join(), 'gevonden', Object.keys(R.gevonden).length, 'van', VONDSTEN.length);
}
