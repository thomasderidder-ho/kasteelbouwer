/* Kasteelbouwer – proefscène: een uitsnede van het eiland als maquette, met schuiven voor alles wat het beeld bepaalt
   (seizoen, licht, weer, droogte, beplanting, bewoning, verwering, kleur). Elke schuif met ↺ volgt eerst de wereld
   (seizoen, weer, tijd); wie hem verschuift zet hem vast, ↺ laat hem weer los. De weergave zelf is beeld.js. */
import { maakWereldBeeld } from './beeld.js';
import { TYPE_NAAM, ZES, zesVan } from './weer.js';

const q = new URLSearchParams(location.search);
let seed = +(q.get('seed') || 11), soort = q.get('soort') || 'dorp', breed = +(q.get('breed') || 56);
const MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const pct = v => Math.round(v * 100) + ' %', x2 = v => '×' + (+v).toFixed(2), nr = v => (+v).toFixed(2);

// u: de waarde die de wereld nu zelf gebruikt (getoond zolang de schuif niet vast staat)
// het tempo als de tijd loopt: weken per seconde (een weerdag in de wereld staat voor ongeveer een week; 48 per jaar)
const TEMPO = [null, ['1 week per seconde', 1], ['1 maand per seconde', 4.3], ['1 seizoen per seconde', 12], ['1 jaar per 3 seconden', 16], ['1 jaar per seconde', 48]];
const GROEPEN = [
  { naam: 'De tijd', open: true, knoppen: 'tijd', uitleg: 'Week: het jaar rond, met het weer van die week. Jaren: de planten groeien en sterven naar het weer van elk jaar (nat, droog, droogte), kale hellingen spoelen af, muren verweren. Geen week en geen jaar is hetzelfde. Terug in de jaren bouwt het eiland opnieuw op.', sch: [
    { id: 'dag', label: 'Week van het jaar', min: 0, max: 47, step: 1, waarde: 14, vast: true, fmt: v => dagTekst(+v), zet: v => zetDag(+v) },
    { id: 'jaren', label: 'Jaren (groei, verval, afspoeling)', min: 0, max: 150, step: 1, waarde: 0, vast: true, traag: true, fmt: v => jaarTekst(+v), zet: v => naarJaar(+v) },
    { id: 'tempo', label: 'Tempo als de tijd loopt', min: 1, max: 5, step: 1, waarde: 2, vast: true, fmt: v => TEMPO[+v][0], zet: () => {} },
  ] },
  { naam: 'Uitsnede', open: true, knoppen: 'uitsnede' },
  { naam: 'Tijd en licht', open: true, sch: [
    { id: 'uur', label: 'Tijd van de dag', min: 5, max: 22.5, step: .05, waarde: 15.8, vast: true, fmt: v => { const h = Math.floor(v), m = Math.round((v - h) * 12) * 5; return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }, zet: v => window.__set({ hour: +v }) },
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
  { naam: 'Beeldtechniek', open: false, uitleg: 'Lichtbundels: zonlicht dat door kruinen en langs kliffen in de nevel valt (vraagt rekenwerk, op de gsm standaard uit). Doorschijnend blad: tegen de zon in licht het blad op. Gloed: lichte delen stralen zacht uit. Randen extra gladden: ook dunne takken en touwen zonder trapjes. Licht in hoeken: zwaar, enkel voor krachtige toestellen.', sch: [
    { id: 'diepte', label: 'Diepte (hoeken, kruinen, koele schaduw)', min: 0, max: 2, step: .01, waarde: 1, vast: true, fmt: pct, zet: v => B.beeldTechniek({ diepte: +v }) },
    { id: 'bundels', label: 'Lichtbundels in de nevel', min: 0, max: 1.5, step: .01, waarde: .6, vast: true, fmt: pct, zet: v => B.beeldTechniek({ bundels: +v }) },
    { id: 'blad', label: 'Doorschijnend blad tegen de zon', min: 0, max: 1.5, step: .01, waarde: .4, vast: true, fmt: pct, zet: v => B.beeldTechniek({ blad: +v }) },
    { id: 'gloed', label: 'Gloed (bloom)', min: 0, max: 1, step: .01, waarde: .3, vast: true, fmt: pct, zet: v => B.beeldTechniek({ gloed: +v }) },
    { id: 'smaa', label: 'Randen extra gladden (SMAA)', min: 0, max: 1, step: 1, waarde: 0, vast: true, fmt: v => +v ? 'aan' : 'uit', zet: v => B.beeldTechniek({ smaa: !!+v }) },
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
    if (g.knoppen === 'tijd') d.append(knoppenTijd());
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
  r.append(knop('Kap rond de bewoning', () => melding(`${B.kapRond(6)} bomen en struiken gekapt; de stronken van loofbomen lopen uit`)));
  const p = document.createElement('p'); p.className = 'uitleg'; p.textContent = 'Kap en schuif daarna de jaren verder (bovenaan): je ziet hoe het land terugkomt, trager waar veel begraasd wordt. Een nieuw eiland of een andere uitsnede begint weer van de oorspronkelijke begroeiing.';
  f.append(r, p); return f;
}
/* ---------- de tijd: week van het jaar, jaren, en de tijd laten lopen ---------- */
const ytVan = d => (((d + .5) / 12 - .5) % 4 + 4) % 4;
function dagTekst(d) { const mo = (4 + ytVan(d) * 3) % 12, wd = window.__weer?.WD?.dag; return `${ZES[zesVan(mo)]} · ${MAAND[Math.floor(mo)]}${wd ? ' · ' + (TYPE_NAAM[wd.type] || wd.type) : ''}`; }
function jaarTekst(j) { const t = window.__beeld?.W ? window.__beeld.tijd.type(j) : 'normaal'; return `jaar ${j}${t !== 'normaal' ? ' · ' + (t === 'droogte' ? 'droogtejaar' : t + ' jaar') : ''}`; }
function zetDag(d, meteen) { B.zetTijd({ yt: ytVan(d), meteen }); }
let bezig = false;
async function naarJaar(j) { if (bezig) return; bezig = true;
  try { if (j < B.tijd.jaar) { melding('Terug in de tijd: het eiland wordt opnieuw opgebouwd…', 8000); await bouw(); }   // naBouw zet de jaren weer
    else { const r = B.tijd.naar(j, { begrazing: graasArr() }); if (r?.ms != null) melding(`Jaar ${j}: ${r.bomen} planten (${r.ms} ms)`); } } finally { bezig = false; } }
function graasArr() { const a = new Float32Array(B.W.N); a.fill(+SCH.graas.el.inp.value); return a; }
let loopt = false, acc = 0, tl = 0;
function knoppenTijd() { const r = document.createElement('div'); r.className = 'rij';
  const b = knop('▶ Laat de tijd lopen', () => { loopt = !loopt; b.textContent = loopt ? '❚❚ Zet de tijd stil' : '▶ Laat de tijd lopen'; b.setAttribute('aria-pressed', loopt); tl = performance.now(); acc = 0; }, 'tijdknop');
  r.append(b); return r; }
function tijdStap(t) {
  if (!loopt || !B.W || !window.__ready || bezig) { tl = t; return; }
  const dt = Math.min(.25, (t - tl) / 1000); tl = t; acc += dt * TEMPO[+SCH.tempo.el.inp.value][1]; if (acc < 1) return;
  let d = +SCH.dag.el.inp.value, nieuwJaar = false; while (acc >= 1) { acc -= 1; d = (d + 1) % 48; if (d === 0) nieuwJaar = true; }
  SCH.dag.el.inp.value = d; zetDag(d, +SCH.tempo.el.inp.value >= 3);
  if (nieuwJaar) { const j = +SCH.jaren.el.inp.value + 1; if (j <= +SCH.jaren.el.inp.max) { SCH.jaren.el.inp.value = j; SCH.jaren.el.out.textContent = jaarTekst(j); B.tijd.naar(j, { begrazing: graasArr() }); } }
  SCH.dag.el.out.textContent = dagTekst(d);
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
  for (const id of ['uur', 'dag', 'haze', 'detail', 'gen', 'ouder']) toepas(SCH[id], +SCH[id].el.inp.value);
  zetDag(+SCH.dag.el.inp.value, true);
  if (+SCH.dicht.el.inp.value < 1) B.dichtheid(+SCH.dicht.el.inp.value);
  if (+SCH.verkeer.el.inp.value > 0) B.verkeerRond(+SCH.verkeer.el.inp.value);
  const j = +SCH.jaren.el.inp.value; if (j > 0) { const r = B.tijd.naar(j, { begrazing: graasArr() }); melding(`Jaar ${j}: ${r.bomen} planten (${r.ms} ms)`); }
  SCH.jaren.el.out.textContent = jaarTekst(j);
}
B.klaar.then(naBouw);
document.getElementById('toggle').addEventListener('click', e => { const p = paneel; p.hidden = !p.hidden; e.currentTarget.setAttribute('aria-expanded', String(!p.hidden)); });

// schuiven die de wereld volgen tonen live wat ze nu doet; onderaan rechts de rekenkost
let fps = 60, lt = performance.now(), n = 0;
(function lus() { requestAnimationFrame(lus); n++; const t = performance.now(); tijdStap(t); if (t - lt > 500) { fps = n * 1000 / (t - lt); n = 0; lt = t;
  if (!B.W || !window.__ready) return;
  for (const s of Object.values(SCH)) if (s.u && !s.aan) { const v = s.u(); s.el.inp.value = v; s.el.out.textContent = s.fmt(v); }
  SCH.dag.el.out.textContent = dagTekst(+SCH.dag.el.inp.value);   // het weer van de week komt pas als de wereld er is
  const i = B.renderer.info.render; document.getElementById('hud').textContent = `${Math.round(fps)} beelden/s · ${(i.triangles / 1e6).toFixed(2)} M driehoeken · ${i.calls} tekenopdrachten\n${B.W.trees.length} planten · ${B.W.houses.length} huizen op het eiland`; } })();
window.__proef = { B, instellingen, SCH };
