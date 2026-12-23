// Doorrekenen zonder beeld: automatische spelers spelen n jaar. node ronde/proef.mjs [jaren] [zaden]
import * as Q from './js/ronde.js'; import { DORP } from './js/land.js'; import { SOORTEN, plekFout } from './js/plannen.js'; import { VONDSTEN } from './js/vondsten.js';
const [jaren = 1, zaden = 3] = process.argv.slice(2).map(Number);
const zoek = (R, soort, maak, rmin = 8, rmax = 46) => { for (let d = rmin; d < rmax; d += 2) for (let a = 0; a < 6.28; a += .35) { const v = maak(DORP.x + Math.cos(a) * d, DORP.z + Math.sin(a) * d, -a - 1.57); if (!plekFout(soort, v, R)) return v; } };
const VORM = { hut: (x, z, hoek) => ({ x, z, hoek }), huis: (x, z, hoek) => ({ x, z, hoek, l: 9.8 }), akker: (x, z) => ({ x, z, hoek: 0, b: 12, d: 10 }), put: (x, z) => ({ x, z }), boom: (x, z) => ({ x, z }), olijf: (x, z) => ({ x, z, hoek: 0, b: 12, d: 12 }) };
const SPELERS = {
  braaf: ['put', 'hut', 'hut', 'akker', 'pad', 'hut', 'akker', 'huis', 'boom', 'akker', 'huis', 'olijf', 'huis', 'akker', 'huis'],
  wonen: ['hut', 'hut', 'hut', 'huis', 'huis', 'huis', 'akker', 'put', 'huis', 'huis'],
  niets: [],
};
for (const [naam, lijst] of Object.entries(SPELERS)) for (let zaad = 1; zaad <= zaden; zaad++) {
  const R = Q.nieuw(zaad), wacht = lijst.slice(), regels = []; let vond = 0;
  for (let s = 0; s < jaren * 6; s++) {
    let som = Q.open(R).reduce((a, p) => a + Q.raming(R, p).handen, 0);
    while (wacht.length && som < R.handen.vrij) { const k = wacht.shift(); const v = k === 'pad' ? { punten: [[DORP.x + 4, DORP.z - 6], [6, 0], [12, -16], [16, -30]] } : zoek(R, k, VORM[k]); if (!v || (SOORTEN[k].kent && !R.kent[SOORTEN[k].kent])) continue; const u = Q.plan(R, k, v); if (u.plan) som += Q.raming(R, u.plan).handen; else regels.push('   !' + k + ' ' + u.fout); }
    const h = R.handen, voor = Q.open(R).length; for (let i = 0; i < 300; i++) Q.stap(R, .1); // 30 s plannen
    Q.begin(R); const gezien = new Set(); let lui = 0, n = 0, bijKind = new Set();
    while (R.fase === 'uitvoeren') { Q.stap(R, .1); n++; for (const k of R.actief.keys()) if (R.gevonden[k] == null) gezien.add(k); for (const w of R.wie) if (w.rol === 'bouw' && !w.taak) lui++; for (const k of R.kinderen) if (k.bij) bijKind.add(k.doel); if (naam === 'braaf' && n % 250 === 0) for (const k of R.kinderen) if (k.bij && Q.vind(R, k.doel)) { vond++; break; } }
    regels.push(`  j${R.jaar} ${Q.SEIZOENEN[R.sz].naam.padEnd(11)} mensen ${R.mensen} vrij ${h.vrij} (${h.posten.map(p => p.rol + p.n).join(' ')}) gepland ${som.toFixed(1)} open ${voor} klaar ${R.verslag.klaar.map(i => R.plannen.find(p => p.id === i).soort).join(',') || '-'} | lui ${(lui / n / h.vrij * 100).toFixed()}% | te vinden ${gezien.size}, bij kind ${bijKind.size}${s < 6 && zaad === 1 ? ' ' + [...gezien].join(',') : ''}`);
    Q.verder(R);
  }
  if (zaad === 1 || naam === 'braaf') console.log(naam, 'zaad', zaad, 'gevonden', vond + '/' + VONDSTEN.length, 'dak', Q.bedTotaal(R), '\n' + regels.join('\n'));
}
