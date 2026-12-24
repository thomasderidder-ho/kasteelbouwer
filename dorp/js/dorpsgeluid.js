/* Het geluid van het dorp. Rekent niets uit over het dorp zelf: het krijgt te horen wie waar wat doet, en laat dat klinken via kern/js/geluid.js.

   const DG = maakDorpsgeluid(G, { hoogte });
   DG.dorp({ jaar, plein: [x, z], bron, was, oven, smidse, kapel, deuren: [[x, z], ...], tuinen });      // na elke jaarwissel; wat er nog niet is: null
   DG.stap(t, { uur, op, onder, wind, regen, seizoen }, WIE);                                            // elk beeld. WIE = [{ id, x, z, loopt, naam, doet, tempo, o, t, lft, vrouw, thuis }]

   Eén regel voor alle afstanden: elk geluid heeft een echte luidheid (DRAAGT), en wat na de afstand niet meer boven de achtergrond uitkomt, valt weg.
   DICHTBIJ hoor je elke slag, op het ogenblik dat je hem ziet, van de plek waar hij gebeurt. VERDER vloeien ze samen in één doffe laag, met het geroezemoes van het plein.
   VAN VER blijft over wat draagt: de klok, het aambeeld, een bijl, een hond. Zo klinkt een groot dorp vanzelf anders dan een klein, en een stil seizoen anders dan de oogst. */
import { DRAAGT, STILTE, LUCHT, WERK, PRAAT, VERBORGEN, STEMMEN, MURMEL, DRUK } from './dorpsregel.js';
import { PAK } from '../../kern/js/stemlijst.js';
import { DORP } from '../../kern/js/geluid.js';
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glad = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/* de stemmen: wie een volwassene is, een kind, en welke zinnen bij het seizoen horen */
const VROUW = new Set([1, 4, 5, 7, 9, 10, 11]) /* gemeten: stem boven 165 Hz */, ZIN = { groot: [], kind: [] }; for (const p in PAK) PAK[p].forEach(([wie, soort, , , duur, zin, sz], i) => { if (wie > 11 ? soort === 'spel' || soort === 'lach' : soort === 'praat' || soort === 'lach') ZIN[wie > 11 ? 'kind' : 'groot'].push({ p, i, wie, soort, duur, zin, sz: sz || '' }); });

export function maakDorpsgeluid(G, { hoogte, kies = Math.random } = {}) {
  const tussen = ([a, b]) => a + (b - a) * kies(), P = (q, h = 1) => ({ x: q[0], z: q[1], y: hoogte(q[0], q[1]) + h });
  let D = null, W = {}, ruis = 34, lp = [0, 0, 0], vorig = null, lijst = []; const slag = new Map(), plan = {}, gehoord = new Map();
  const druk = soort => { const Q = DRUK[soort], op = W.op ?? 6, onder = W.onder ?? 18, u = W.uur ?? 12, T = [op - 2, op - .6, op + 1.5, (op + onder) / 2, onder - .7, onder + 1], V = [Q[4], ...Q]; if (u <= T[0]) return V[0]; for (let i = 1; i < 6; i++) if (u < T[i]) return V[i - 1] + (V[i] - V[i - 1]) * (u - T[i - 1]) / (T[i] - T[i - 1]); return V[5]; };
  /* hoeveel dB steekt dit hier nog boven de achtergrond uit? */
  const over = (naam, x, z, binnen) => DRAAGT[naam] - 20 * Math.log10(Math.max(1, Math.hypot(x - lp[0], z - lp[2], 2))) - LUCHT * Math.hypot(x - lp[0], z - lp[2]) - (binnen ? 14 : 0) - ruis;
  function klink(naam, plek, v = 1, o = {}) { const draag = over(naam, plek.x, plek.z, o.binnen) + 20 * Math.log10(Math.max(.05, v)); if (draag <= 0 && Math.hypot(plek.x - lp[0], plek.z - lp[2]) > 40) return false; G.klank(naam, { ...plek, v: v * (o.binnen ? .6 : 1), draag, wie: o.wie, over: o.over }); lijst.push([vorig, naam, Math.round(draag)]); if (lijst.length > 200) lijst.shift(); return true; }

  /* wie werkt: de slag valt op hetzelfde punt van de beweging als in het beeld */
  function werk(w) {
    const q = !w.loopt && WERK[w.naam.replace(/\d+$/, '')]?.[w.doet]; if (!q) { slag.delete(w.id); return; }
    const [naam, v, f, punt, na] = q, n = Math.floor(w.t * f * (w.tempo ?? 1) + (w.o ?? 0) - punt + 1), oud = slag.get(w.id); slag.set(w.id, n); if (oud == null || n === oud || n - oud > 2) return;
    const p = P([w.x + Math.cos(w.a ?? 0) * .7, w.z + Math.sin(w.a ?? 0) * .7], .5); if (!klink(naam, p, v * (.85 + .15 * kies()), { wie: w.id })) return;
    if (na && kies() < .7) for (let i = 0, m = 2 + Math.floor(kies() * 3); i < m; i++) klink(na, p, .55 + .3 * kies(), { wie: w.id, over: .55 + i * (.27 + .05 * kies()) });
  }
  /* wat achter muren en daken gebeurt: telkens een reeks, dan een lange pauze */
  const eens = (n, t, pauze, v) => { const q = plan[n] ??= { t: t + tussen(pauze) * kies() }; if (t < q.t) return false; q.t = t + tussen(pauze) / Math.max(.12, v); return true; };
  function reeks(n, t, plek, v, o) { const R = VERBORGEN[n]; if (!eens(n, t, R.pauze, v)) return; const m = Math.round(tussen(R.reeks)); plan[n].t += m / R.tempo; let s = 0; plan[n].rij = Array.from({ length: m }, () => { const w = t + s; s += (1 + .16 * (kies() - .5)) / R.tempo; return w; }); plan[n].plek = plek(); plan[n].o = o; }
  const speelRij = (n, t) => { const q = plan[n]; while (q?.rij?.length && q.rij[0] <= t) { q.rij.shift(); klink(n, q.plek, .8 + .2 * kies(), q.o); } };
  /* een plek uit het zicht: achter de huizen, niet waar je naar kijkt */
  const achter = L => { const m = G.mix.punt, ver = L.filter(q => Math.hypot(q[0] - m[0], q[1] - m[2]) > 22), K = ver.length ? ver : L; return P(K[Math.floor(kies() * K.length)] ?? D.plein, .5); };
  function verborgen(t) {
    const j = D.jaar, op = W.op ?? 6, onder = W.onder ?? 18, u = W.uur ?? 12, buiten = druk('buiten'), stil = 1 - .8 * klem(W.regen ?? 0);
    if (D.smidse) reeks('aambeeld', t, () => P(D.smidse), buiten > .5 ? 1 : .05, { binnen: true });
    if (u > op - 1 && u < op + 2.5) reeks('maalsteen', t, () => P(D.deuren[Math.floor(kies() * D.deuren.length)] ?? D.plein), 1, { binnen: true });
    if (j >= VERBORGEN.hond.vanaf) reeks('hond', t, () => achter(D.deuren), (u > onder - .5 || u < op ? 1.5 : .7) * stil, {});
    if (j >= VERBORGEN.haan.vanaf && eens('haan', t, VERBORGEN.haan.pauze, (u > op - 1.6 && u < op + 1.2 ? 1 : u < onder && u > op ? .14 : .03) * stil)) klink('haan', achter(D.tuinen.length ? D.tuinen : D.deuren), .8 + .2 * kies());
    for (const n of ['aambeeld', 'maalsteen', 'hond']) speelRij(n, t);
    if (D.kapel && j >= VERBORGEN.klok.vanaf) { const uur = [op, (op + onder) / 2, onder].findIndex(q => Math.abs(u - q) < .35), q = plan.klok ??= { bij: -1, rij: [] }; if (uur >= 0 && uur !== q.bij) { q.rij = []; let s = t + 4; for (let a = 0; a < 3; a++, s += VERBORGEN.klok.tussen) for (let b = 0; b < 3; b++, s += VERBORGEN.klok.slag) q.rij.push(s); } q.bij = uur; while (q.rij.length && q.rij[0] <= t) { q.rij.shift(); klink('klok', P(D.kapel, 6), 1); } }
  }
  /* één stem tegelijk, van iemand die je ziet praten, en daarna een tijd niets */
  let zwijgt = 0; function stem(t, wie) {
    if (t < zwijgt || !G.spraak) return; const m = G.mix.punt, L = wie.filter(w => Math.hypot(w.x - m[0], w.z - m[2]) < STEMMEN.ver && Math.hypot(w.x - lp[0], w.z - lp[2]) < 1.6 * STEMMEN.ver); if (!L.length) { zwijgt = t + 1; return; } const w = L[Math.floor(kies() * L.length)], kind = w.lft < 13, nu = Date.now() / 6e4;
    const A = ZIN[kind ? 'kind' : 'groot'].filter(q => (kind || VROUW.has(q.wie) === !!w.vrouw) && (!q.sz || q.sz === W.seizoen) && nu - (gehoord.get(q.zin) ?? -99) > STEMMEN.herhaal), eigen = A.filter(q => q.wie % 6 === w.id % 6), K = eigen.length ? eigen : A; if (!K.length) { zwijgt = t + 9; return; }
    const q = K[Math.floor(kies() * K.length)]; gehoord.set(q.zin, nu); zwijgt = t + q.duur + tussen(STEMMEN.rust); G.spraak(q.p, q.i, { ...P([w.x, w.z], kind ? 1 : 1.5), half: STEMMEN.half, v: q.soort === 'lach' ? .45 : .6 }); lijst.push([t, 'stem ' + q.soort, w.id]);
  }
  /* het geroezemoes: op de plek waar de meeste mensen samen staan, luider met meer mensen, zachter als je er zelf bij staat */
  function murmel(naam, L, k = 1) {
    if (!L.length) return void G.bron(naam, null); const x = L.reduce((s, w) => s + w.x, 0) / L.length, z = L.reduce((s, w) => s + w.z, 0) / L.length, d = Math.hypot(x - lp[0], z - lp[2]), v = k * Math.sqrt(klem(L.length / MURMEL.vol)) * druk('buiten') * (MURMEL.dichtbij + (1 - MURMEL.dichtbij) * glad(6, 20, d));
    G.bron(naam, { soort: naam, ...P([x, z], 1.5), v });
  }
  let bij = -9; const thuis = new Map();
  return {
    dorp(d) { D = { deuren: [], tuinen: [], ...d }; slag.clear(); thuis.clear(); if (G.context) G.haal(DORP); }, get lijst() { return lijst; }, get ruis() { return ruis; }, over, plan,
    haal: () => G.haal(DORP),
    stap(t, weer, WIE) {
      if (!D || !G.speelt) return; W = weer; vorig = t; lp = G.mix.lp; ruis = STILTE.nacht + (STILTE.dag - STILTE.nacht) * druk('buiten') + STILTE.wind * klem(W.wind ?? 0) + STILTE.regen * klem(W.regen ?? 0);
      const wakker = druk('buiten') > .35 && (W.regen ?? 0) < .6; if (wakker) for (const w of WIE) werk(w); verborgen(t); if (t - bij < .4 && t > bij) return; bij = t;
      /* een deur gaat open als iemand thuiskomt of vertrekt */
      for (const w of WIE) if (w.thuis) { const bijDeur = Math.hypot(w.x - w.thuis[0], w.z - w.thuis[1]) < .9 && !w.loopt, was = thuis.get(w.id); thuis.set(w.id, bijDeur); if (was != null && was !== bijDeur) klink('deur', P(w.thuis), .8, { wie: w.id }); }
      const praat = wakker ? WIE.filter(w => !w.loopt && PRAAT.has(w.naam)) : [], spel = wakker ? WIE.filter(w => w.naam === 'tikken') : []; murmel('gemurmel', praat); murmel('kinderen', spel, MURMEL.kind); if (wakker) stem(t, praat.concat(spel));
      G.bron('bronbak', { soort: D.was ? 'fontein' : 'beek', ...P(D.bron, .6), v: 1, stroom: .3 }); const bakt = D.oven && WIE.some(w => w.naam === 'bakken' && !w.loopt); G.bron('oven', bakt ? { soort: 'vuur', ...P(D.oven, 1), v: .6 } : null);
    },
  };
}
