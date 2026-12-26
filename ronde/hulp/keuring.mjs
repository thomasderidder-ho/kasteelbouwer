// Keurt een eiland (of een aanlegplaats) voor jaar 1: is elke vlakte te verkennen, en is het eerste jaar op elke kampplaats te halen?
// Gebruik: node ronde/hulp/keuring.mjs <eiland of -> [zaden] [plek,plek]      (- = het gekende eiland)
// Spelers: 'nodig' doet enkel wat het spel als nodig aanduidt; 'eten1' doet hetzelfde met één mens voor eten bij de start van elk seizoen; 'niets' bouwt enkel de weide en moet mislukken.
import { registerHooks } from 'node:module';
const [, , eiland = '-', zaden = 1, enkel] = process.argv, hier = new URL('../..', import.meta.url).href;
globalThis.__jaar1 = globalThis.__corsica = true; if (eiland !== '-') globalThis.__eiland = eiland;
registerHooks({ resolve(s, c, v) { const r = v(s, c); return r.url.endsWith('/ronde/js/land.js') ? { ...r, url: hier + 'kern/js/jaar1/land.js' } : r; } });
const Q = await import('../js/jaar.js'), { SOORTEN, waterdiepte } = await import('../js/kamp.js'), { verzamelNu } = await import('../js/eten.js'), { vraagt, antwoord, beginRitme } = await import('../js/ritme.js'), { wilKuil } = await import('../js/overname.js');
const { vlakten, bereik, nieuwNet } = await import('../js/wegen.js'), { BOMEN, STRAND, BRONNEN, zetPlek, hoogte } = await import('../../kern/js/jaar1/land.js'), { VINDEN, herzienVinden } = await import('../js/vinden.js');
let fouten = 0; const zeg = (goed, ...t) => { if (!goed) fouten++; console.log(goed ? '  goed ' : '  FOUT ', ...t); };

console.log(`== ${eiland === '-' ? 'gekend eiland' : eiland}: vlakten vanaf het strand`);
const net = nieuwNet();
for (const v of vlakten()) { const b = bereik(net, STRAND.x, STRAND.z, v.x, v.z); zeg(b.hoe !== 'niet', `${v.m2} m2 op ${v.y} m hoog (${v.x}, ${v.z}):`, b.hoe, b.meter + ' m', b.steil ? `waarvan ${b.steil} m klimmen` : ''); }

const plekken = BOMEN.filter(b => !enkel || enkel.split(',').includes(b.id));
console.log('== kampplaatsen: weg en grondstoffen');
for (const p of plekken) {
  const w = bereik(net, STRAND.x, STRAND.z, p.x, p.z); zeg(w.hoe === 'route', `${p.id}: van het strand`, w.hoe, w.meter + ' m', `op ${hoogte(p.x, p.z).toFixed(0)} m hoog`);
  zetPlek(p.id, 1); herzienVinden(); const ver = []; for (const b of [...BRONNEN, ...VINDEN.filter(v => v.dorp)]) { const r = bereik(net, p.x, p.z, b.x, b.z), nood = b.mat && b.id !== 'riet'; ver.push(`${b.id} ${r.hoe === 'niet' ? 'niet' : r.meter + ' m' + (r.hoe === 'klim' ? ' klimmen' : '')}`); if (nood && r.hoe !== 'route') zeg(false, `${p.id}: ${b.id} is niet te voet te bereiken (${r.hoe})`); } console.log('        ', ver.join(', '));
}

// ---- spelers ----
const TERREIN = { weide: { b: 8, d: 7.6 } }, WERK = [['weide', 'afdak', 'afdak'], ['afdak', 'afdak', 'rek'], ['oogst', 'vast', 'vast'], ['herstel', 'hut'], ['hut', 'muur'], []];
const aantal = (R, k) => R.plannen.filter(p => p.soort === k && !p.vernield).length;
function zoek(R, k) { if (!Q.kanSoort(R, k) || (SOORTEN[k].max || 1) <= aantal(R, k)) return null; if (SOORTEN[k].op || SOORTEN[k].gebaar === 'direct') return Q.plan(R, k).plan; for (let d = k === 'muur' ? 7 : 3; d < 32; d++) for (let a = 0; a < 6.28; a += .4) for (const h of [0, .8, 1.57]) { const x = R.kamp.x + Math.sin(a) * d, z = R.kamp.z + Math.cos(a) * d, u = Q.plan(R, k, SOORTEN[k].gebaar === 'lijn' ? { punten: [[x - Math.cos(a) * 4, z + Math.sin(a) * 4], [x + Math.cos(a) * 4, z - Math.sin(a) * 4]] } : { x, z, hoek: h, ...TERREIN[k] }); if (!u.fout) return u.plan; } return null; }
const beste = R => verzamelNu(R).sort((a, b) => Q.opbrengst(R, 2, b) - Q.opbrengst(R, 2, a))[0];
function werk(R, lijst) { for (const p of Q.open(R)) p.ploeg = 0; for (const k of lijst) { const p = R.plannen.find(p => p.soort === k && p.klaar == null && !p.vernield && !p.ploeg) || zoek(R, k); if (!p) continue; const n = p.gewas ? 1 : Q.nodig(R, p); while ((p.ploeg || 0) < n && Q.zetPloeg(R, p, 1)); if (!Q.belofte(R, p).ok && !(p.ploeg >= n)) p.ploeg = 0; } }
const SPELERS = {
  nodig(R) { R.wijze = beste(R); R.eters = 6; for (let e = 0; e <= 6; e++) if (R.eten + Q.opbrengst(R, e, R.wijze) - 1.03 >= 1.2) { R.eters = e; break; } const w = Q.brandt(R, R.sz) + (R.sz < 5 ? .5 * Q.brandt(R, R.sz + 1) : 0); if (!R.over?.brand) R.haal.brand = 3; for (let b = 0; b <= 3 && !R.over?.brand; b++) if (R.hout + (b ? Q.houtSchatting({ ...R, haal: { ...R.haal, brand: b } }, 'brand', b) : 0) >= w) { R.haal.brand = b; break; } R.haal.balk = R.nu === 3 && Q.ligt(R, 'balk') < 13 ? 1 : 0; Q.verdeel(R); werk(R, [...(wilKuil(R) ? ['kuil'] : []), ...(R.nu === 2 && Q.slaapplaats(R) < 12 ? ['oogst', 'afdak', 'afdak'] : WERK[R.nu])]); },
  eten1(R) { R.eters = 1; Q.verdeel(R); werk(R, WERK[R.nu]); },
  niets(R) { Q.verdeel(R); if (!R.nu) werk(R, ['weide']); },
};
console.log('== een heel jaar per kampplaats');
for (const p of plekken) for (const naam in SPELERS) for (let z = 1; z <= +zaden; z++) {
  const R = Q.nieuw(z); R.ontdekt = BOMEN.map(b => b.id); R.mars = null; Q.kiesKamp(R, p.id); const laatst = [];
  for (let s = 0; s < 6 && R.fase !== 'einde'; s++) { SPELERS[naam](R); Q.begin(R); beginRitme(R); const af = new Set(R.plannen.filter(q => q.klaar != null)); let k = 0, l = 0; while (R.fase !== 'avond' && k++ < 9000) { Q.stap(R, .1); R.nieuws.length = 0; if (vraagt(R)) antwoord(R, 0); for (const q of R.plannen) if (q.klaar != null && !af.has(q)) { af.add(q); l = R.t; } } laatst.push(Math.round(l * 100)); Q.verder(R); }
  const W = R.welzijn, uit = W.mislukt ? 'mislukt' : W.weg.length ? W.weg.length + ' gezin weg' : 'gelukt'; zeg((naam === 'niets') === !!W.mislukt && (naam === 'niets' || !W.weg.length), `${p.id} ${naam} zaad ${z}: ${uit}, eten op het einde ${R.eten.toFixed(1)}, gevonden ${VINDEN.filter(v => R.bekend(v.id)).length} van ${VINDEN.length}, laatste werk klaar op ${laatst.join(', ')} %`);
}
console.log(fouten ? `${fouten} punten na te kijken` : 'alles in orde');
