/* Kasteelbouwer – proefscène: een uitsnede van het eiland als maquette, met schuiven voor alles wat het beeld bepaalt
   (seizoen, licht, weer, droogte, beplanting, bewoning, verwering, kleur). Elke schuif met ↺ volgt eerst de wereld
   (seizoen, weer, tijd); wie hem verschuift zet hem vast, ↺ laat hem weer los. De weergave zelf is beeld.js. */
import { maakWereldBeeld } from './beeld.js';

const q = new URLSearchParams(location.search);
let seed = +(q.get('seed') || 11), soort = q.get('soort') || 'dorp', breed = +(q.get('breed') || 56);
const MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const pct = v => Math.round(v * 100) + ' %', x2 = v => '×' + (+v).toFixed(2), nr = v => (+v).toFixed(2);

// u: de waarde die de wereld nu zelf gebruikt (getoond zolang de schuif niet vast staat)
const GROEPEN = [
  { naam: 'Uitsnede', open: true, knoppen: 'uitsnede' },
  { naam: 'Tijd en licht', open: true, sch: [
    { id: 'uur', label: 'Tijd van de dag', min: 5, max: 22.5, step: .05, waarde: 15.8, vast: true, fmt: v => { const h = Math.floor(v), m = Math.round((v - h) * 12) * 5; return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }, zet: v => window.__set({ hour: +v }) },
    { id: 'maand', label: 'Seizoen', min: 0, max: 4, step: .01, waarde: 1, vast: true, fmt: v => MAAND[Math.floor((4 + v * 3) % 12)], zet: v => B.zetJaar(+v) },
    { id: 'zon', label: 'Zonlicht', min: 0, max: 2, step: .01, fmt: x2, u: () => 1 },
    { id: 'hemel', label: 'Hemellicht (schaduwkant)', min: 0, max: 2, step: .01, fmt: x2, u: () => 1 },
    { id: 'kaats', label: 'Kaatslicht van de warme grond', min: 0, max: 4, step: .01, fmt: x2, u: () => 1 },
    { id: 'ao', label: 'Schaduw in hoeken', min: 0, max: 1.6, step: .01, fmt: nr, u: () => U().uAOStr.value },
    { id: 'wolk', label: 'Wolkenschaduw', min: 0, max: 1.4, step: .01, fmt: nr, u: () => U().uCloud.value },
    { id: 'haze', label: 'Stofnevel', min: 0, max: 100, step: 1, waarde: 35, vast: true, fmt: v => v + ' %', zet: v => window.__set({ haze: +v }) },
    { id: 'detail', label: 'Detail', min: 50, max: 150, step: 1, waarde: 100, vast: true, fmt: v => v + ' %', zet: v => window.__set({ detail: +v }) },
  ] },
  { naam: 'Droogte, water en weer', open: true, sch: [
    { id: 'droog', label: 'Droogte (barsten in klei en aarde)', min: 0, max: 1, step: .01, fmt: pct, u: () => U().uDroog.value },
    { id: 'nat', label: 'Natte grond', min: 0, max: 1, step: .01, fmt: pct, u: () => U().uWet.value },
    { id: 'groen', label: 'Groen na de regens', min: 0, max: 1.4, step: .01, fmt: nr, u: () => U().uGreenUp.value },
    { id: 'beken', label: 'Kleine beken droog', min: 0, max: 1, step: .01, fmt: pct, u: () => U().uZomerDroog.value },
    { id: 'regen', label: 'Regen', min: 0, max: 1, step: .01, fmt: pct, u: () => U().uRain.value, eigen: v => { window.__rainForce = v; } },
    { id: 'mist', label: 'Mist', min: 0, max: 1, step: .01, fmt: pct, u: () => U().uMist.value, eigen: v => { window.__mistForce = v ?? 0; } },
    { id: 'wind', label: 'Wind (bomen)', min: 0, max: 4, step: .01, fmt: nr, u: () => U().uWind.value },
    { id: 'sneeuw', label: 'Sneeuw (van de top naar beneden)', min: 0, max: 1, step: .01, fmt: pct, u: () => 0 },
  ] },
  { naam: 'Beplanting', open: false, sch: [
    { id: 'dicht', label: 'Dichtheid bomen en struiken', min: 0, max: 1, step: .01, waarde: 1, vast: true, fmt: pct, traag: true, zet: v => melding(`${B.dichtheid(+v)} planten`) },
    { id: 'bloemen', label: 'Bloementapijt', min: 0, max: 1, step: .01, fmt: pct, u: () => U().uFlowers.value },
    { id: 'bloeiL', label: 'Bloesem (lente)', min: 0, max: 1, step: .01, fmt: pct, u: () => U().uBloomL.value },
    { id: 'herfst', label: 'Herfstkleur', min: 0, max: 1, step: .01, fmt: pct, u: () => U().uFall.value },
    { id: 'kaal', label: 'Kale loofbomen', min: 0, max: 1, step: .01, fmt: pct, u: () => U().uBare.value },
    { id: 'gewas', label: 'Gewas op de akkers', min: 0, max: 1, step: .01, fmt: pct, u: () => U().uCropCover.value },
    { id: 'graas', label: 'Begrazing (voor de groei)', min: 0, max: 1, step: .01, waarde: .3, vast: true, fmt: pct, zet: () => {} },
  ], knoppen: 'groei' },
  { naam: 'Bewoning en verwering', open: false, sch: [
    { id: 'gen', label: 'Generaties bewoning', min: 0, max: 16, step: .01, waarde: 16, vast: true, fmt: v => `jaar ${Math.round(800 + v * 25)}`, zet: v => window.__set({ gen: +v }) },
    { id: 'verkeer', label: 'Vertrapt rond huizen en paden', min: 0, max: 1, step: .01, waarde: 0, vast: true, fmt: pct, traag: true, zet: v => B.verkeerRond(+v) },
    { id: 'ouder', label: 'Extra verwering van muren', min: 0, max: 10, step: .1, waarde: 0, vast: true, fmt: v => `+${(+v).toFixed(1)} gen.`, zet: v => B.forceer({ ouder: +v }) },
  ] },
  { naam: 'Beeldtechniek', open: false, uitleg: 'Nabewerking over het hele beeld. Gloed: lichte delen stralen zacht uit. Randen extra gladden: ook dunne takken en touwen zonder trapjes. Licht in hoeken: zwaar, enkel voor krachtige toestellen.', sch: [
    { id: 'gloed', label: 'Gloed (bloom)', min: 0, max: 1, step: .01, waarde: .3, vast: true, fmt: pct, zet: v => B.beeldTechniek({ gloed: +v }) },
    { id: 'smaa', label: 'Randen extra gladden (SMAA)', min: 0, max: 1, step: 1, waarde: 0, vast: true, fmt: v => +v ? 'aan' : 'uit', zet: v => B.beeldTechniek({ smaa: !!+v }) },
    { id: 'gtao', label: 'Licht in hoeken (GTAO, zwaar)', min: 0, max: 1, step: 1, waarde: 0, vast: true, fmt: v => +v ? 'aan' : 'uit', zet: v => B.beeldTechniek({ ao: !!+v }) },
  ] },
  { naam: 'Kleur van het beeld (proef)', open: false, uitleg: 'Een filter over het hele scherm, om snel een stemming te proberen. Wat bevalt, zet ik daarna in de belichting zelf.', sch: [
    { id: 'verz', label: 'Verzadiging', min: 0, max: 2, step: .01, waarde: 1, vast: true, fmt: x2, zet: filter },
    { id: 'contr', label: 'Contrast', min: .5, max: 1.6, step: .01, waarde: 1, vast: true, fmt: x2, zet: filter },
    { id: 'helder', label: 'Helderheid', min: .5, max: 1.6, step: .01, waarde: 1, vast: true, fmt: x2, zet: filter },
    { id: 'warm', label: 'Warmte', min: -1, max: 1, step: .01, waarde: 0, vast: true, fmt: v => (v > 0 ? 'warmer ' : v < 0 ? 'koeler ' : '') + Math.abs(Math.round(v * 100)) + ' %', zet: filter },
  ] },
];
const SCH = {}; for (const g of GROEPEN) for (const s of g.sch || []) SCH[s.id] = s;
const U = () => B.V.U;

/* ---------- paneel ---------- */
const paneel = document.getElementById('paneel');
function maakPaneel() {
  for (const g of GROEPEN) {
    const d = document.createElement('details'); d.open = g.open; const sm = document.createElement('summary'); sm.textContent = g.naam; d.append(sm);
    if (g.uitleg) { const p = document.createElement('p'); p.className = 'uitleg'; p.textContent = g.uitleg; d.append(p); }
    if (g.knoppen === 'uitsnede') d.append(knoppenUitsnede());
    for (const s of g.sch || []) {
      const w = document.createElement('div'); w.className = 'sl' + (s.vast ? ' vast' : ''); w.id = 'sl-' + s.id;
      const lb = document.createElement('label'); lb.textContent = s.label; lb.htmlFor = 'in-' + s.id;
      const out = document.createElement('output'); const inp = document.createElement('input'); Object.assign(inp, { type: 'range', id: 'in-' + s.id, min: s.min, max: s.max, step: s.step, value: s.waarde ?? s.min });
      const au = document.createElement('button'); au.className = 'auto'; au.textContent = '↺'; au.title = s.vast && !s.u ? 'Terug naar de beginwaarde' : 'Laat de wereld beslissen (seizoen, weer)'; au.setAttribute('aria-label', au.title);
      s.el = { w, out, inp }; s.aan = !!s.vast;
      inp.addEventListener(s.traag ? 'change' : 'input', () => { s.aan = true; w.classList.add('vast'); toepas(s, +inp.value); });
      if (s.traag) inp.addEventListener('input', () => { out.textContent = s.fmt(+inp.value); });
      au.addEventListener('click', () => { if (s.u) { s.aan = false; w.classList.remove('vast'); toepas(s, null); } else { inp.value = s.waarde; toepas(s, s.waarde); } });
      w.append(lb, out, au, inp); d.append(w); out.textContent = s.fmt(+inp.value);
    }
    if (g.knoppen === 'groei') d.append(knoppenGroei());
    paneel.append(d);
  }
  const r = document.createElement('div'); r.className = 'rij'; r.style.marginTop = '10px';
  r.append(knop('Kopieer instellingen', kopieer), knop('Alles terug', allesTerug)); paneel.append(r);
  const p = document.createElement('p'); p.className = 'uitleg'; p.textContent = 'Kopieer instellingen zet alle vaste waarden op het klembord; plak ze in de chat als je een beeld goed vindt.'; paneel.append(p);
}
function knop(t, f, id) { const b = document.createElement('button'); b.textContent = t; if (id) b.id = id; b.addEventListener('click', f); return b; }
function knoppenUitsnede() {
  const f = document.createDocumentFragment(), r = document.createElement('div'); r.className = 'rij';
  for (const [k, t] of [['burcht', 'Burcht'], ['dorp', 'Dorp'], ['akkers', 'Akkers'], ['kust', 'Kust'], ['kliffen', 'Kliffen en kloof'], ['rivier', 'Rivierdal'], ['bos', 'Struikgewas']]) {
    const b = knop(t, () => { soort = k; bouw(); }); b.dataset.s = k; r.append(b); }
  const r2 = document.createElement('div'); r2.className = 'rij';
  r2.append(knop('Ander eiland', () => { seed++; bouw(); }), knop('Groter', () => { breed = Math.min(96, breed + 12); bouw(); }), knop('Kleiner', () => { breed = Math.max(32, breed - 12); bouw(); }));
  const p = document.createElement('p'); p.className = 'uitleg'; p.id = 'uitsnede-tekst';
  f.append(r, r2, p); return f;
}
function knoppenGroei() {
  const f = document.createElement('div'), r = document.createElement('div'); r.className = 'rij';
  const graas = () => { const a = new Float32Array(B.W.N); a.fill(+SCH.graas.el.inp.value); return a; };
  const jaren = n => { const r = B.groeiJaren(n, { begrazing: graas() }); melding(`${n} jaar groei: ${r.bomen} planten (${r.ms} ms)`); };
  r.append(knop('Kap rond de bewoning', () => melding(`${B.kapRond(6)} bomen en struiken gekapt; de stronken van loofbomen lopen uit`)), knop('+1 jaar groei', () => jaren(1)), knop('+10 jaar groei', () => jaren(10)));
  const p = document.createElement('p'); p.className = 'uitleg'; p.textContent = 'Kap en laat daarna jaren groeien: je ziet hoe het land terugkomt, trager waar veel begraasd wordt. Een nieuw eiland of een andere uitsnede begint weer van de oorspronkelijke begroeiing.';
  f.append(r, p); return f;
}
function toepas(s, v) {
  if (v != null) s.el.out.textContent = s.fmt(v);
  if (s.eigen) return s.eigen(v);
  if (s.zet) return v != null && s.zet(v);
  B.forceer({ [s.id]: v });
}
function filter() { const g = id => +SCH[id].el.inp.value, w = g('warm');
  document.getElementById('c').style.filter = `saturate(${g('verz')}) contrast(${g('contr')}) brightness(${g('helder')})` + (w > 0 ? ` sepia(${w * .35})` : w < 0 ? ` hue-rotate(${w * 18}deg) saturate(${1 + w * .15})` : ''); }
function allesTerug() { for (const s of Object.values(SCH)) { if (s.u) { s.aan = false; s.el.w.classList.remove('vast'); toepas(s, null); } else if (s.waarde != null) { s.el.inp.value = s.waarde; s.el.out.textContent = s.fmt(s.waarde); if (!s.traag || s.id !== 'dicht' || B.W.dicht < 1) toepas(s, s.waarde); } } filter(); }
function instellingen() { const o = { seed, soort, breed }; for (const s of Object.values(SCH)) if (s.aan) o[s.id] = +s.el.inp.value; return o; }
async function kopieer() { const t = JSON.stringify(instellingen()); try { await navigator.clipboard.writeText(t); melding('Instellingen gekopieerd'); } catch { melding(t, 12000); } }
let mT = 0; function melding(t, ms = 3500) { const m = document.getElementById('melding'); m.textContent = t; m.hidden = false; clearTimeout(mT); mT = setTimeout(() => { m.hidden = true; }, ms); }

/* ---------- de wereld ---------- */
maakPaneel();
const B = maakWereldBeeld({ seed, uitsnede: { soort, breed, diep: Math.round(breed * .86) }, lopers: 80 });
async function bouw() {
  document.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === soort));
  B.zetUitsnede({ soort, breed, diep: Math.round(breed * .86) }); await B.bouw(seed); naBouw();
}
function naBouw() {
  document.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === soort));
  const u = B.uitsnede, [a, b2, c, d] = u.box;
  document.getElementById('uitsnede-tekst').textContent = `Eiland ${B.W.naam} (nr. ${seed}), ${Math.round(b2 - a)} × ${Math.round(d - c)} m. ${B.W.karakter.beschrijving}`;
  history.replaceState(null, '', `?seed=${seed}&soort=${soort}&breed=${breed}`);
  // wat vast stond blijft vast; de beplanting en het verkeer horen bij het eiland en worden opnieuw gezet
  for (const id of ['uur', 'maand', 'haze', 'detail', 'gen', 'ouder']) toepas(SCH[id], +SCH[id].el.inp.value);
  if (+SCH.dicht.el.inp.value < 1) B.dichtheid(+SCH.dicht.el.inp.value);
  if (+SCH.verkeer.el.inp.value > 0) B.verkeerRond(+SCH.verkeer.el.inp.value);
}
B.klaar.then(naBouw);
document.getElementById('toggle').addEventListener('click', e => { const p = paneel; p.hidden = !p.hidden; e.currentTarget.setAttribute('aria-expanded', String(!p.hidden)); });

// schuiven die de wereld volgen tonen live wat ze nu doet; onderaan rechts de rekenkost
let fps = 60, lt = performance.now(), n = 0;
(function lus() { requestAnimationFrame(lus); n++; const t = performance.now(); if (t - lt > 500) { fps = n * 1000 / (t - lt); n = 0; lt = t;
  if (!B.W || !window.__ready) return;
  for (const s of Object.values(SCH)) if (s.u && !s.aan) { const v = s.u(); s.el.inp.value = v; s.el.out.textContent = s.fmt(v); }
  const i = B.renderer.info.render; document.getElementById('hud').textContent = `${Math.round(fps)} beelden/s · ${(i.triangles / 1e6).toFixed(2)} M driehoeken · ${i.calls} tekenopdrachten\n${B.W.trees.length} planten · ${B.W.houses.length} huizen op het eiland`; } })();
window.__proef = { B, instellingen, SCH };
