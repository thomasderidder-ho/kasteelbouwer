// Proef, hoort NIET bij het spel: wat doen wind, natte grond en hitte met jaar 1 als de plek van een zeil of hut telt?
// De regels van het spel blijven onaangeroerd; deze proef vult ze enkel in het geheugen aan (zie haak hieronder).
// Gebruik: node ronde/hulp/elementen.mjs <eiland-aanleg of -> kaart | hoek | jaar <speler,speler> [van-tot]
//   hoek = per kampplaats de beste droge plek voor vier zeilen binnen 30 m van het vuur; doel op Schuine lagen: wind hoogstens .6, terwijl het grootste deel van het kamp in de wind blijft
//   met KAART=<map> schrijft 'kaart' ook de waarden per meter weg
//   kaart = hoeveel van de toegelaten plekken voor een slaapzeil rond elk kamp winderig, nat of warm zijn
//   spelers: nu (regels van vandaag) | blind (dichtst bij het vuur, lost niets op) | lost (idem, maar bouwt na de eerste keer een muurtje en geulen) | leert (blind in de Grastijd; daarna zoals lost, en elk nieuw zeil of elke hut op een goede plek of achter het muurtje) | goed (kiest vooraf een goede plek) | slechtst (kiest de slechtste plek, lost niets op)
import { registerHooks } from 'node:module'; import fs from 'node:fs';
const [, , eiland = '-', doe = 'kaart', wie = 'nu', zaden = '1-1'] = process.argv, hier = new URL('../..', import.meta.url).href;
globalThis.__jaar1 = globalThis.__corsica = true; if (eiland !== '-') globalThis.__eiland = eiland;
const vervang = (s, a, b) => { if (s.split(a).length !== 2) throw Error('haak past niet meer: ' + a.slice(0, 50)); return s.replace(a, () => b); };
registerHooks({
  resolve(s, c, v) { const r = v(s, c); return r.url.endsWith('/ronde/js/land.js') ? { ...r, url: hier + 'kern/js/jaar1/land.js' } : r; },
  load(url, c, v) { const r = v(url, c); let s = String(r.source);
    if (url.endsWith('/kern/js/jaar1/land.js')) return { ...r, source: s + '\nexport const __ALLES = lijst.filter((p, nr) => nr > 11 && p.g < 2);' }; // PLANTEN bevat enkel de bomen die de spelregels kennen
    if (!url.endsWith('/ronde/js/jaar.js')) return r;
    s = vervang(s, 'for (const k in R.haal) if (R.haal[k]) posten.push(', 'for (const q of globalThis.__last?.(R) ?? []) posten.push(q); for (const k in R.haal) if (R.haal[k]) posten.push(');
    s = vervang(s, "!heeft(R, 'schaduw') ? .85 : 1;", "!heeft(R, 'schaduw') ? globalThis.__hitte?.(R) ?? .85 : 1;");
    s = vervang(s, "if (R.sz === 4 && aard(R).geul && hutplaats(R)", "if (!globalThis.__last && R.sz === 4 && aard(R).geul && hutplaats(R)"); return { ...r, source: s }; },
});
const Q = await import('../js/jaar.js'), { SOORTEN, WERK: TIJD, plekFout, langs } = await import('../js/kamp.js'), { verzamelNu } = await import('../js/eten.js'), { vraagt, antwoord, beginRitme } = await import('../js/ritme.js'), { herzienVinden } = await import('../js/vinden.js');
const { aard } = await import('../js/aard.js'), L = await import('../../kern/js/jaar1/land.js'), { BOMEN, hoogte, helling, klem, NX, NZ, X0, Z0, STAP, PLANTEN, BUREN } = L;

// ---- drie waarden per plek, alle drie uit het land ----
/* waar de wind vandaan komt [oost, zuid]. Schuine lagen: noordwest, zoals in kern/js/wind.js (tak flpbbt). Andere eilanden hebben nog geen hoofdwind; hier zuidwest, een aanname */
const WIND = eiland.startsWith('schuin') ? [-.8, -.6] : [-.8, .6], DRAAI = [[-.6, .5], [-.3, .8], [0, 1], [.3, .8], [.6, .5]];
/* beplanting aan de windkant breekt de wind: een boom telt tot 14 m ver, een struik tot 7 m; twee bomen of vier struiken geven volle luwte. Een schatting */
/* hoogte per plantensoort in m, opgemeten door de thread Beplanting; keer p.sy = hoogte van de plant zelf */
const HOOG = [2.2,2.6,2.3,9.4,8.5,4.5,4.3,1.9,2.2,2.2,.9,.9,1.1,3,3.3,1.3,3.4,1,.3,.3,.3,.4,8,6.9,6.1,5.4,4.9,5.6,15.4,12.3,10.7,9.9,8.8,7.5,.5,1.3,1.6,1.2,1.7,1,.9,.9,.7,.6,.9,1.9,6.5,5.5,1.2,.9,3.1,2.9,2.3,2.1,2,1.9,1.8,2.1,1,1.3,.6,1.5,1.3,2.2,2.1,8.8,6.7,1.1,1,.3,3.2,6.3,2.7];
const GROEN = L.__ALLES.map(p => ({ x: p.x, z: p.z, h: HOOG[p.s] * (p.sy ?? p.m) })).filter(p => p.h > 1.2).map(p => ({ ...p, soort: p.h > 2 ? 0 : 1 }));
function luwte(x, z) { let b = 0; for (const p of GROEN) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < 1 || d > (p.soort ? 7 : 14)) continue; if ((dx * WIND[0] + dz * WIND[1]) / d / Math.hypot(...WIND) > .7) b += p.soort ? .25 : .5; } return 1 - .55 * Math.min(1, b); }
export function wind(x, z) { // 1 = vol in de wind, 0 = in de luwte. Zelfde regel als openop() in kern/js/wind.js
  const h = hoogte(x, z); let o = 0, som = 0;
  for (const [a, g] of DRAAI) { const u = WIND[0] * Math.cos(a) - WIND[1] * Math.sin(a), w = WIND[1] * Math.cos(a) + WIND[0] * Math.sin(a); let t = 0; for (let s = 6; s < 180; s *= 1.28) t = Math.max(t, (hoogte(x + u * s, z + w * s) - h - 1.2) / s); const q = klem((t - .03) / .17, 0, 1); o += g * (1 - q * q * (3 - 2 * q)); som += g; } return o / som * luwte(x, z);
}
/* natheid: hoeveel regenwater van hogerop over deze plek loopt, gedeeld door hoe snel het weg kan (Beven en Kirkby, 1979): ln(a / tan b) */
const STROOM = (() => { const n = NX * NZ, H = Float32Array.from({ length: n }, (_, k) => hoogte(X0 + k % NX * STAP, Z0 + (k / NX | 0) * STAP)), A = new Float32Array(n).fill(STAP * STAP), rij = Uint32Array.from(H.keys()).sort((a, b) => H[b] - H[a]), B = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  for (const k of rij) { const i = k % NX, j = k / NX | 0; let som = 0; const d = []; for (const [a, b, l] of B) { if (i + a < 0 || j + b < 0 || i + a >= NX || j + b >= NZ) continue; const q = k + a + b * NX, v = (H[k] - H[q]) / l; if (v > 0) { const g = v ** 1.1; som += g; d.push([q, g]); } } for (const [q, g] of d) A[q] += A[k] * g / som; } return A; })();
export function nat(x, z) { let m = 0, n = 0; for (let a = -2; a <= 2; a += 2) for (let b = -2; b <= 2; b += 2) { const i = Math.round((x + a - X0) / STAP), j = Math.round((z + b - Z0) / STAP), A = STROOM[j * NX + i] ?? 0; m += Math.log(A / STAP / Math.max(.02, helling(x + a, z + b, 3).s)); n++; } return m / n; }
export function koel(R, x, z) { return [...GROEN.filter(p => p.h > 2.5), ...BUREN.filter(b => b.bij === R.boom && !(R.omgevallen && b.id === R.valboom?.id)), R.kamp].some(p => Math.hypot(p.x - x, p.z - z) < 5.5); } // onder of vlak naast een kroon
export const GRENS = { wind: .6, nat: 6.5 };

// ---- gevolg: enkel handen en humeur, nooit voorraad of een gezin ----
const slaap = R => R.plannen.filter(p => (p.soort === 'afdak' || p.soort === 'hut') && p.klaar != null && !p.vernield), staan = (R, s) => R.plannen.filter(p => p.soort === s && p.klaar != null && !p.vernield), W = new Map();
const waarde = (f, p) => { const k = f.name + p.vorm.x + ',' + p.vorm.z; if (!W.has(k)) W.set(k, f(p.vorm.x, p.vorm.z)); return W.get(k); };
const lijn = (R, s, p, naar, ver) => staan(R, s).some(m => langs(m.vorm.punten, 1).some(([x, z]) => { const dx = x - p.vorm.x, dz = z - p.vorm.z, d = Math.hypot(dx, dz); return d < ver && (dx * naar[0] + dz * naar[1]) / d > .75; }));
const hoger = p => { const h = helling(p.vorm.x, p.vorm.z, 4), l = h.s || 1; return [h.gx / l, h.gz / l]; };
export const waait = R => { const vast = new Set(staan(R, 'vast').map(q => q.op)); return slaap(R).filter(p => p.soort === 'afdak' && !vast.has(p.id) && waarde(wind, p) > GRENS.wind && !lijn(R, 'muur', p, WIND, 10)); }; // luwte achter een muurtje van 1 m: 10 keer de hoogte
export const staatNat = R => slaap(R).filter(p => waarde(nat, p) > GRENS.nat && !lijn(R, 'geul', p, hoger(p), 9));
const WINDIG = [0, 1, 0, 1, 1, 1], REGENT = [0, 0, 0, 1, 1, 1]; // Grastijd: enkel de les, zonder kost. Droge tijd: daar is de zomerstorm de wind
/* samen: in de Oogsttijd hoogstens 2 mensen, vanaf de Zaaitijd 1, en in de Wintertijd 2 waar er vandaag al 1 water schept (grens van de thread Spelronde). MAX=ruim = eerste proef: 3; MAX=midden = altijd 2 */
const RUIM = process.env.MAX === 'ruim', hoogst = R => RUIM ? 3 : process.env.MAX === 'midden' ? 2 : R.sz < 3 ? 2 : R.sz === 4 && aard(R).geul ? 2 : 1;
export const last = R => {
  const w0 = WINDIG[R.sz] ? Math.min(2, Math.ceil(waait(R).length / 2)) : 0, n = REGENT[R.sz] ? Math.min(2, Math.ceil(staatNat(R).length / 2)) : 0, w = Math.min(w0, hoogst(R)), l = []; if (w) l.push({ rol: 'nat', n: w, tekst: 'zeilen rechtzetten', el: 'wind' });
  const graaft = R.plannen.filter(p => p.soort === 'geul' && p.klaar == null && !p.vernield && p.ploeg > 0).length, m = Math.max(0, Math.min(n, hoogst(R) - w) - graaft); /* wie anders water schept, graaft dan de geul: die kost geen mens extra */ if (m) l.push({ rol: 'nat', n: m, tekst: 'water wegscheppen', el: 'nat' }); return l;
};
const schaduwrijk = R => { const s = slaap(R).filter(p => p.soort === 'afdak'); return !s.length || s.filter(p => koel(R, p.vorm.x, p.vorm.z)).length * 2 >= s.length; };

if (doe === 'kaart') {
  for (const b of BOMEN) { const R = Q.nieuw(1); R.ontdekt = BOMEN.map(q => q.id); R.mars = null; Q.kiesKamp(R, b.id); const l = [];
    for (let x = R.kamp.x - 33; x <= R.kamp.x + 33; x += 2) for (let z = R.kamp.z - 33; z <= R.kamp.z + 33; z += 2) { if (![0, .8, 1.57].some(h => !plekFout('afdak', { x, z, hoek: h }, R))) continue; l.push({ x, z, d: Math.hypot(x - R.vuur.x, z - R.vuur.z), w: wind(x, z), n: nat(x, z), k: koel(R, x, z) }); }
    const pc = f => Math.round(100 * l.filter(f).length / l.length), g = q => q.w <= GRENS.wind && q.n <= GRENS.nat, kw = (k, p) => l.map(q => q[k]).sort((a, b) => a - b)[l.length * p | 0]?.toFixed(2);
    console.log(JSON.stringify({ eiland, kamp: b.id, plekken: l.length, winderig: pc(q => q.w > GRENS.wind), nat: pc(q => q.n > GRENS.nat), beide: pc(q => q.w > GRENS.wind && q.n > GRENS.nat), goed: pc(g), goedKoel: pc(q => g(q) && q.k), koel: pc(q => q.k), wind: [.1, .5, .9].map(p => kw('w', p)), natheid: [.1, .5, .9].map(p => kw('n', p)) }));
    if (process.env.KAART) { const g = []; for (let z = R.kamp.z - 40; z <= R.kamp.z + 40; z++) for (let x = R.kamp.x - 40; x <= R.kamp.x + 40; x++) g.push([+hoogte(x, z).toFixed(2), [0, .8, 1.57].some(h => !plekFout('afdak', { x, z, hoek: h }, R)) ? 1 : 0, +wind(x, z).toFixed(2), +nat(x, z).toFixed(2), koel(R, x, z) ? 1 : 0]); fs.writeFileSync(`${process.env.KAART}/${eiland}-${b.id}.json`, JSON.stringify({ vuur: [R.vuur.x - R.kamp.x, R.vuur.z - R.kamp.z], bomen: PLANTEN.filter(p => !p.soort && Math.hypot(p.x - R.kamp.x, p.z - R.kamp.z) < 56).map(p => [p.x - R.kamp.x, p.z - R.kamp.z]), g })); } }
} else if (doe === 'hoek') {
  const VOL = 22; // zoveel van de 32 meetpunten binnen 6 m moeten bruikbaar en droog zijn: ruimte voor ongeveer vier zeilen
  for (const b of BOMEN) { const R = Q.nieuw(1); R.ontdekt = BOMEN.map(q => q.id); R.mars = null; Q.kiesKamp(R, b.id); const veld = new Map(), hoeken = [];
    for (let i = -32; i <= 32; i += 2) for (let j = -32; j <= 32; j += 2) { const x = R.kamp.x + i, z = R.kamp.z + j; if ([0, .8, 1.57].some(h => !plekFout('afdak', { x, z, hoek: h }, R))) veld.set(i + ',' + j, { i, j, x, z, w: wind(x, z), droog: nat(x, z) <= GRENS.nat }); }
    for (const q of veld.values()) { if (Math.hypot(q.x - R.vuur.x, q.z - R.vuur.z) > 30) continue; const bij = []; for (let u = -6; u <= 6; u += 2) for (let v = -6; v <= 6; v += 2) { const p = u * u + v * v <= 40 && veld.get(`${q.i + u},${q.j + v}`); if (p) bij.push(p); } if (bij.filter(p => p.droog).length >= VOL) hoeken.push({ q, w: bij.reduce((a, p) => a + p.w, 0) / bij.length }); }
    const t = hoeken.sort((a, c) => a.w - c.w)[0], alle = [...veld.values()];
    console.log(JSON.stringify({ eiland, kamp: b.id, naam: b.naam, inOrde: !!t && t.w <= GRENS.wind, plek: t && [t.q.x, t.q.z], wind: t && +t.w.toFixed(2), totVuur: t && Math.round(Math.hypot(t.q.x - R.vuur.x, t.q.z - R.vuur.z)), luwDeel: Math.round(100 * alle.filter(p => p.w <= GRENS.wind).length / alle.length) })); }
} else {
  const TERREIN = { weide: { b: 8, d: 7.6 } }, WERK = [['weide', 'afdak', 'afdak'], ['afdak', 'afdak', 'rek'], ['oogst', 'vast', 'vast'], ['herstel', 'hut'], ['hut', 'muur'], []], aantal = (R, k) => R.plannen.filter(p => p.soort === k && !p.vernield).length;
  let sp = 'nu'; const score = (R, p) => (wind(p.x, p.z) > GRENS.wind && !(sp === 'leert' && lijn(R, 'muur', { vorm: p }, WIND, 10)) ? 1 : 0) + (nat(p.x, p.z) > GRENS.nat ? 1 : 0);
  function zoek(R, k) {
    if (!Q.kanSoort(R, k) || (SOORTEN[k].max || 1) <= aantal(R, k)) return null; if (SOORTEN[k].op || SOORTEN[k].gebaar === 'direct') return Q.plan(R, k).plan; const kies = (sp === 'goed' || sp === 'slechtst' || sp === 'leert' && R.nu > 0) && (k === 'afdak' || k === 'hut'), l = [];
    for (let d = k === 'muur' ? 7 : 3; d < 32; d++) for (let a = 0; a < 6.28; a += .4) for (const h of [0, .8, 1.57]) { const x = R.kamp.x + Math.sin(a) * d, z = R.kamp.z + Math.cos(a) * d, vorm = SOORTEN[k].gebaar === 'lijn' ? { punten: [[x - Math.cos(a) * 4, z + Math.sin(a) * 4], [x + Math.cos(a) * 4, z - Math.sin(a) * 4]] } : { x, z, hoek: h, ...TERREIN[k] };
      if (kies) { if (!plekFout(k, vorm, R)) { l.push({ vorm, s: score(R, { x, z }) * (sp === 'slechtst' ? -1 : 1) + d * .001 }); break; } continue; } const u = Q.plan(R, k, vorm); if (!u.fout) return u.plan; }
    l.sort((a, b) => a.s - b.s);
    if (k === 'hut') for (let i = 0; i < l.length; i += Math.max(1, l.length / 40 | 0)) { const u = Q.plan(R, k, l[i].vorm); if (u.fout) continue; zet(R, u.plan); if (u.plan.ploeg) return u.plan; Q.schrap(R, u.plan.id); } // het spel toont hoeveel mensen een hut vraagt: is er te weinig volk, dan zoekt de speler een plek dichter bij het hout en de leem
    return l[0] ? Q.plan(R, k, l[0].vorm).plan : null;
  }
  function dwars(R, k, p, naar, ds) { for (const d of ds) for (const half of [5, 4, 3]) { const x = p.vorm.x + naar[0] * d, z = p.vorm.z + naar[1] * d, u = Q.plan(R, k, { punten: [[x - naar[1] * half, z + naar[0] * half], [x + naar[1] * half, z - naar[0] * half]] }); if (!u.fout) return u.plan; } return null; }
  const beste = R => verzamelNu(R).sort((a, b) => Q.opbrengst(R, 2, b) - Q.opbrengst(R, 2, a))[0], zet = (R, p) => { const n = p.gewas ? 1 : Q.nodig(R, p); while ((p.ploeg || 0) < n && Q.zetPloeg(R, p, 1)); if (!Q.belofte(R, p).ok && !(p.ploeg >= n)) p.ploeg = 0; };
  function beurt(R) {
    R.wijze = beste(R); R.eters = 6; for (let e = 0; e <= 6; e++) if (R.eten + Q.opbrengst(R, e, R.wijze) - 1.03 >= 1.2) { R.eters = e; break; } const w = Q.brandt(R, R.sz) + (R.sz < 5 ? .5 * Q.brandt(R, R.sz + 1) : 0); R.haal.brand = 3; for (let b = 0; b <= 3; b++) if (R.hout + (b ? Q.houtSchatting({ ...R, haal: { ...R.haal, brand: b } }, 'brand', b) : 0) >= w) { R.haal.brand = b; break; } R.haal.balk = R.nu === 3 && Q.ligt(R, 'balk') < 13 ? 1 : 0; Q.verdeel(R); for (const p of Q.open(R)) p.ploeg = 0;
    if (sp === 'lost' || sp === 'leert') { const a = waait(R); if (a.length && aantal(R, 'muur') < 3) { const p = a.map(q => dwars(R, 'muur', q, WIND, [4, 5, 6, 8])).find(Boolean); if (p) zet(R, p); } }
    for (const k of R.nu === 2 && Q.slaapplaats(R) < 12 ? ['oogst', 'afdak', 'afdak'] : WERK[R.nu]) { const p = R.plannen.find(p => p.soort === k && p.klaar == null && !p.vernield && !p.ploeg) || zoek(R, k); if (p) zet(R, p); }
    if (sp === 'lost' || sp === 'leert') if (R.nu >= 3) for (const q of staatNat(R)) { const p = dwars(R, 'geul', q, hoger(q), [3.5, 4.5, 6, 7.5]); if (p) { zet(R, p); break; } } // eerst een dak, dan pas de geul
  }
  const GEUL = TIJD.geul;
  for (sp of wie.split(',')) { TIJD.geul = sp === 'nu' ? GEUL : GEUL * +(process.env.GEUL || .5); /* GEUL=1 = even duur als vandaag */ globalThis.__last = sp === 'nu' ? null : last; globalThis.__hitte = sp === 'nu' ? null : R => schaduwrijk(R) ? 1 : .75; SOORTEN.muur.van = 1; SOORTEN.geul.van = sp === 'nu' ? 4 : 3;
    for (const b of BOMEN.filter(b => !process.env.KAMP || process.env.KAMP === b.id)) for (let z = +String(zaden).split('-')[0], tot = +String(zaden).split('-').at(-1); z <= tot; z++) { W.clear(); const R = Q.nieuw(z); R.ontdekt = BOMEN.map(q => q.id); R.mars = null; Q.kiesKamp(R, b.id); herzienVinden(); const kost = [], vrij = [], moed = []; let warm = 0, les = 0; const log = [];
      for (let s = 0; s < 6 && R.fase !== 'einde'; s++) { beurt(R); log.push(R.plannen.filter(p => p.klaar == null && !p.vernield).map(p => p.soort + ':' + (p.ploeg || 0) + '/' + Q.nodig(R, p) + (Q.belofte(R, p).ok ? '' : '!')).join(',')); Q.begin(R); beginRitme(R); const l = last(R); if (sp !== 'nu') { const g = R.plannen.filter(p => p.soort === 'geul' && p.klaar == null && p.ploeg > 0).length; kost.push((l.map(q => q.el[0] + q.n).join('') + (g ? 'g' + g : '')) || '0'); if (l.length) R.moed = Math.max(0, R.moed - 1); } vrij.push(Q.handen(R).vrij); if (s === 2) warm = sp === 'nu' ? 1 : schaduwrijk(R) ? 0 : 1; let k = 0; while (R.fase !== 'avond' && k++ < 9000) { Q.stap(R, .1); R.nieuws.length = 0; if (vraagt(R)) antwoord(R, 0); } if (!s) les = waait(R).length; moed.push(R.moed); Q.verder(R); }
      if (process.env.VERHAAL) console.log(sp, b.id, JSON.stringify(R.welzijn.kroniek), log.join(' / '));
      const Z = R.welzijn; console.log(JSON.stringify({ eiland, kamp: b.id, sp, z, uit: Z.mislukt ? 'mislukt' : Z.weg.length ? 'gezin weg' : 'gelukt', kost: kost.join(' '), uren: kost.join('').match(/\d/g)?.reduce((a, b) => a + +b, 0) ?? 0, vrij: vrij.join(' '), moed: moed.join(' '), eten: +R.eten.toFixed(1), klaar: R.plannen.filter(p => p.klaar != null && !p.vernield).length, slaap: slaap(R).length, muur: aantal(R, 'muur'), geul: aantal(R, 'geul'), warm, les })); } }
}
