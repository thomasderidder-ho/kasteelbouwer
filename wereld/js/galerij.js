/* Kasteelbouwer – publieke en professionele gebouwen naast elkaar (Thomas 21 dec: "een overzicht van hoe ze er uit kunnen zien. Ze zijn
   parametrisch: ze passen zich aan aan de beschikbare bouwmethodes, materialen en de directe context. Ze kunnen ook hersteld, uitgebreid
   of gewijzigd worden"). Eén gebouw tegelijk, in zes varianten op een rij; de schuiven sturen niveau, gewit en wat het dorp kent. */
import { maakWereldBeeld } from './beeld.js';
import { K } from './world.js';

const q = new URLSearchParams(location.search);
let seed = +(q.get('seed') || 11), soort = q.get('soort') || 'kapel';
const SOORTEN = [['kapel', 'Kapel'], ['dorpshuis', 'Dorpshuis'], ['schooltje', 'Schooltje'], ['herberg', 'Herberg'], ['koffiehuis', 'Koffiehuis (voorstel)'], ['fontein', 'Fontein'], ['wasplaats', 'Wasplaats'], ['dorpsoven', 'Dorpsoven'], ['dorsvloer', 'Dorsvloer'], ['olijfpers', 'Olijfpers'], ['wijnpers', 'Wijnpers'], ['werkplaats', 'Werkplaats'], ['pakhuis', 'Pakhuis'], ['botenhuis', 'Botenhuis'], ['zoutpan', 'Zoutpan']];
const VAR = [
  { naam: 'Steen en kalk', grond: { steen: 1, hout: .6, leem: .5, kalk: .8, riet: .4, klei: .6 }, wit: .3 },
  { naam: 'Weinig steen: houtskelet en leem', grond: { steen: .15, hout: .85, leem: .7, kalk: .2, riet: .8, klei: .3 }, wit: .2 },
  { naam: 'Weinig steen en hout: leem', grond: { steen: .1, hout: .15, leem: 1, kalk: .1, riet: .3, klei: .5 }, wit: 0 },
  { naam: 'Gegroeid en welvarend', grond: { steen: 1, hout: .7, leem: .5, kalk: 1, riet: .4, klei: .8 }, wit: 1, plus: 3 },
  { naam: 'Beschadigd (storm, verval)', grond: { steen: 1, hout: .6, leem: .5, kalk: .6, riet: .4, klei: .6 }, wit: .3, schade: .7 },
  { naam: 'In herstel: steigers, verse steen', grond: { steen: 1, hout: .6, leem: .5, kalk: .6, riet: .4, klei: .6 }, wit: .3, schade: .7, herstel: .55 },
];
const nr = d => v => (+v).toFixed(d);
const SCH = [
  { id: 'niveau', label: 'Niveau (upgrades bij groei en welvaart)', min: 0, max: 3, step: 1, waarde: 1, fmt: nr(0) },
  { id: 'ambacht', label: 'Werkplaats: ambacht', min: 0, max: 3, step: 1, waarde: 0, fmt: v => ['smid', 'pottenbakker', 'wever', 'timmerman'][+v] },
  { id: 'zadel', label: 'Kent het zadeldak', min: 0, max: 1, step: 1, waarde: 1, fmt: v => +v ? 'ja' : 'nee' },
  { id: 'pannen', label: 'Kent dakpannen', min: 0, max: 1, step: 1, waarde: 1, fmt: v => +v ? 'ja' : 'nee' },
  { id: 'gewelf', label: 'Kent het gewelf', min: 0, max: 1, step: 1, waarde: 1, fmt: v => +v ? 'ja' : 'nee' },
  { id: 'boog', label: 'Kent de boog', min: 0, max: 1, step: 1, waarde: 1, fmt: v => +v ? 'ja' : 'nee' },
];
const paneel = document.getElementById('paneel'), P = id => +SCH.find(s => s.id === id).el.value;
const knop = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.addEventListener('click', f); return b; };
{ const d = document.createElement('details'); d.open = true; const sm = document.createElement('summary'); sm.textContent = 'Gebouw'; d.append(sm); const r = document.createElement('div'); r.className = 'rij';
  for (const [id, nm] of SOORTEN) { const b = knop(nm, () => { soort = id; for (const x of r.children) x.setAttribute('aria-pressed', x === b); toon(true); }); b.setAttribute('aria-pressed', id === soort); r.append(b); } d.append(r); paneel.append(d); }
{ const d = document.createElement('details'); d.open = true; const sm = document.createElement('summary'); sm.textContent = 'Wat het dorp kan'; d.append(sm);
  for (const s of SCH) { const w = document.createElement('div'); w.className = 'sl vast'; const lb = document.createElement('label'); lb.textContent = s.label; lb.htmlFor = 'in-' + s.id;
    const out = document.createElement('output'), inp = document.createElement('input'); Object.assign(inp, { type: 'range', id: 'in-' + s.id, min: s.min, max: s.max, step: s.step, value: s.waarde }); s.el = inp;
    inp.addEventListener('input', () => { out.textContent = s.fmt(+inp.value); }); inp.addEventListener('change', () => toon()); out.textContent = s.fmt(s.waarde); w.append(lb, out, inp); d.append(w); }
  paneel.append(d); }
{ const p = document.createElement('p'); p.className = 'uitleg'; p.innerHTML = 'Van links naar rechts:<br>' + VAR.map((v, k) => `${k + 1}. ${v.naam}`).join('<br>'); paneel.append(p);
  const r = document.createElement('div'); r.className = 'rij'; r.append(knop('Ander eiland', async () => { seed++; await B.bouw(seed); toon(true); }), knop('Van dichtbij', () => kijk(.45, 30)), knop('De hele rij', () => kijk(.55, 0))); paneel.append(r); }

const B = maakWereldBeeld({ seed, natuur: true, uitsnede: { soort: 'bouwgrond', breed: 68, diep: 60 }, lopers: 20 });
let rij = null;
function kijk(pitch, d) { if (!rij) return; const [x, z] = rij.midden; window.__view(x, z, d || rij.breed * .62 + 18, pitch, rij.yaw); }
function plekken() {
  const W = B.W, c0 = B.uitsnede.cel, inU = W.uitsnede, cx = W.cx, cz = W.cz, stap = soort === 'zoutpan' ? 30 : 19, n = VAR.length;
  // een rij van zes plekken door het midden van de uitsnede, in de richting met het vlakste land
  let best = null; for (let a = 0; a < 6; a++) { const an = a * Math.PI / 6, ux = Math.cos(an), uz = Math.sin(an); let s = 0; const cel = [];
    for (let k = 0; k < n; k++) { const t = (k - (n - 1) / 2) * stap, c = B.celOp(cx(c0) + ux * t, cz(c0) + uz * t); if (c < 0 || !inU[c] || W.kind[c] === K.ZEE || W.kind[c] === K.RIVIER) { s += 99; cel.push(c0); continue; } s += Math.max(...W.nb[c].map(j => Math.abs(W.lev[j] - W.lev[c]))); cel.push(c); }
    if (!best || s < best.s) best = { s, cel, an }; }
  return best; }
function toon(nieuw) {
  const W = B.W, { cel, an } = plekken(), am = ['smid', 'pottenbakker', 'wever', 'timmerman'][P('ambacht')];
  const kent = [P('zadel') && 'zadeldak', P('pannen') && 'pannen', P('gewelf') && 'gewelf', P('boog') && 'boog'].filter(Boolean);
  const lijst = VAR.map((v, k) => ({ id: 5000 + k * 7, soort, cel: cel[k], hoek: an + Math.PI, fase: 'klaar', grond: v.grond, kent, wit: v.wit, niveau: v.plus ?? P('niveau'), schade: v.schade || 0, herstel: v.herstel || 0, ambacht: am, ouder: .3 }));
  // bomen weg rond de rij
  if (!W.bomen0) W.bomen0 = W.trees.slice(); const pts = cel.map(c => [W.cx(c), W.cz(c)]), r2 = soort === 'zoutpan' ? 30 : 22;
  W.trees = W.bomen0.filter(t => !pts.some(([x, z]) => Math.hypot(t.x - x, t.z - z) < r2)); B.groei?.verfris?.(); B.herbouwCellen?.();
  B.ingreep?.propsWeg?.(Array.from(W.kind, (_, c) => c).filter(c => pts.some(([x, z]) => Math.hypot(W.cx(c) - x, W.cz(c) - z) < r2 * .6)));
  B.bouwplaats.zet(lijst);
  const [x0, z0] = pts[0], [x1, z1] = pts[pts.length - 1]; rij = { midden: [(x0 + x1) / 2, (z0 + z1) / 2], breed: Math.hypot(x1 - x0, z1 - z0), yaw: an + Math.PI / 2 + .35, pts };
  if (nieuw) kijk(.5, 0); window.__galerij = { lijst, rij, toon: s => { soort = s; toon(true); } };
}
B.klaar.then(() => { toon(true); document.getElementById('load').hidden = true; });
document.getElementById('toggle').addEventListener('click', e => { paneel.hidden = !paneel.hidden; e.currentTarget.setAttribute('aria-expanded', String(!paneel.hidden)); });
