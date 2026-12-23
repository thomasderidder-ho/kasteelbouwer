/* Kamp: samenwerken. Kleine regels die elk bouwwerk gebruikt: naar een stuk toe gaan, op elkaar wachten, het dichtste werk eerst, en een stuk zijn begintijd geven.
   Een stuk (zie luister in opbouw.js) heeft een voet en een top; een bewoner is een Loper uit volk.js. */
export const STAP = { valt: 1, recht: 2, span: 3, til: 4, groeit: 5, zeil: 6, sleep: 7 };
const mix = (a, b, t) => a + (b - a) * t;
export const afst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), plat = s => [s.voet[0], s.voet[2]], hier = a => [a.x, a.z];
/* soort en duur van de beweging; lig = zoveel seconden vooraf ligt het stuk al klaar; eind, eindT = daarna gaat het weer weg, in omgekeerde beweging */
export const zet = (s, t0, dt, stap, o = {}) => Object.assign(s, { t0, dt, stap }, o);
export function maakPloeg(g) {
  const samen = T => { const t = Math.max(...T.map(a => a.t)); for (const a of T) a.tot(t, 'staan'); return t; };
  /* naast een stuk gaan staan, aan de kant waar je vandaan komt */
  const bij = (a, q, af = .62, o = {}) => { const d = afst(hier(a), q), k = Math.max(0, d - af) / (d || 1), x = mix(a.x, q[0], k), z = mix(a.z, q[1], k); if (d - af > .1) a.naar(x, z, { recht: d < 5, v: d < 5 ? a.v * .8 : undefined, ...o }); return a; };
  const hoogte = s => Math.max(0, Math.min(s.voet[1], s.top[1]) - g(...plat(s)) - .1);
  /* een rij stukken verdelen: wie eerst vrij is, neemt het dichtste */
  const verdeel = (T, rij, f, ver = (a, s) => afst(hier(a), plat(s))) => { const over = rij.slice(); while (over.length) { const a = T.reduce((p, q) => q.t < p.t ? q : p); let k = 0; over.forEach((s, i) => { if (ver(a, s) < ver(a, over[k])) k = i; }); f(a, over.splice(k, 1)[0]); } };
  const leg = (dt, werk, stap = STAP.valt, last) => (a, s) => { bij(a, plat(s), .55, last ? { last } : {}); a.doe(dt, werk, { kijk: plat(s) }); zet(s, a.t - .45, .4, stap); };
  const paal = s => s.voet[1] < g(...plat(s)) - .02 && s.top[1] > g(s.top[0], s.top[2]) + .45;
  return { samen, bij, hoogte, verdeel, leg, paal };
}
