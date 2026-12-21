/* Kasteelbouwer – het spel: profielen, bouwplaatsen, gebaren, testen, hints, lessen.
   Regels komen uit core.js; de weergave uit siteview.js; het geluid uit audio.js. */
import * as K from './core.js';
import { LEVELS, byId, VRIJ } from './levels.js';
import META from './meta.js';
import { SiteView, WEATHER } from './siteview.js';
import { sound } from './audio.js';
import { hintFor } from './hint.js';
import { Leven } from './leven.js';

/* ---------- bijstuurbare parameters per kind (schaalbaar: hier draai je aan de knoppen) ---------- */
export const PARAMS = {
  oliver: { hintNa: 25, hintAuto: true, live: true, slack: 2, slackPct: .2, testSnelheid: 4.5, lesAltijd: true },
  klaus: { hintNa: 0, hintAuto: false, live: false, slack: 2, slackPct: .15, testSnelheid: 5.5, lesAltijd: true },
};
const q = new URLSearchParams(location.search);
for (const [k, v] of q) { const m = k.match(/^(oliver|klaus)\.(\w+)$/); if (m && m[2] in PARAMS[m[1]]) PARAMS[m[1]][m[2]] = isNaN(+v) ? v === 'true' : +v; }

/* ---------- power-ups: verdiend met sterren, te gebruiken tijdens het bouwen ---------- */
export const POWERS = [
  { id: 'spoor', naam: 'Verrekijker', ster: 6, tekst: 'Met de verrekijker zie je waar rovers nog binnen kunnen.' },
  { id: 'licht', naam: 'Lantaarn', ster: 15, tekst: 'Met de lantaarn zie je hoe ver elk licht reikt.' },
  { id: 'meetlat', naam: 'Meetlat', ster: 30, tekst: 'Met de meetlat zie je meteen welke uitdaging al lukt.' },
];
const SEIZOENEN = ['lente', 'zomer', 'herfst', 'winter'];
/* ---------- bewaren ---------- */
const STORE = 'kb.v3';
const store = JSON.parse(localStorage.getItem(STORE) || '{}');
const prof = k => (store[k] ||= { sterren: {}, best: {}, les: {}, gespeeld: 0 });
const save = () => localStorage.setItem(STORE, JSON.stringify(store));
const totalStars = k => Object.values(prof(k).sterren).reduce((a, b) => a + b, 0);
const doneCount = k => Object.values(prof(k).sterren).filter(Boolean).length;
const powersOf = k => POWERS.filter(p => totalStars(k) >= p.ster);

/* ---------- pictogrammen (eigen tekeningen, geen beelden) ---------- */
const I = {
  optrekken: '<svg viewBox="0 0 32 32"><path d="M4 26h24v-6H4z" fill="currentColor" opacity=".55"/><path d="M6 19h9v-5H6zM17 19h9v-5h-9zM10 13h12V8H10z" fill="currentColor"/></svg>',
  afbreken: '<svg viewBox="0 0 32 32"><path d="M4 26h24v-6H4z" fill="currentColor" opacity=".55"/><path d="M7 18l6-1 1-5-5 1zM19 16l5 2 2-4-4-2z" fill="currentColor"/><path d="M16 4v6m-4-3l4 3 4-3" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
  poort: '<svg viewBox="0 0 32 32"><path d="M3 27V9h26v18h-8v-7a5 5 0 00-10 0v7z" fill="currentColor"/><path d="M3 9V5h4v3h4V5h4v3h2V5h4v3h4V5h4v4" fill="currentColor"/></svg>',
  graven: '<svg viewBox="0 0 32 32"><path d="M3 22c4-3 8 3 13 0s9 3 13 0v6H3z" fill="currentColor" opacity=".6"/><path d="M20 3l3 3-7 9 2 2-4 3-3-3 3-4 2 2z" fill="currentColor"/></svg>',
  dichten: '<svg viewBox="0 0 32 32"><path d="M3 20h26v8H3z" fill="currentColor" opacity=".6"/><path d="M8 16c2-4 6-6 9-4s6 1 7 4z" fill="currentColor"/></svg>',
  brug: '<svg viewBox="0 0 32 32"><path d="M2 24c5-2 9 2 14 0s9 2 14 0v4H2z" fill="currentColor" opacity=".5"/><path d="M2 14h28v4H2zM5 10h2v4H5zM11 10h2v4h-2zM19 10h2v4h-2zM25 10h2v4h-2z" fill="currentColor"/></svg>',
  fakkel: '<svg viewBox="0 0 32 32"><path d="M14 16h4l-1 13h-2z" fill="currentColor"/><path d="M16 3c4 4 5 7 3 10-1 2-5 2-6 0-2-3 0-6 3-10z" fill="currentColor" opacity=".85"/></svg>',
  palen: '<svg viewBox="0 0 32 32"><path d="M3 22h26v6H3z" fill="currentColor" opacity=".5"/><path d="M7 8h4v18l-2 3-2-3zM14 6h4v20l-2 3-2-3zM21 8h4v18l-2 3-2-3z" fill="currentColor"/></svg>',
  ongedaan: '<svg viewBox="0 0 32 32"><path d="M12 6L4 13l8 7v-5c7 0 12 2 15 9 0-9-5-15-15-15z" fill="currentColor"/></svg>',
  hint: '<svg viewBox="0 0 32 32"><path d="M16 3a9 9 0 00-5 16v4h10v-4a9 9 0 00-5-16zM12 25h8v3h-8z" fill="currentColor"/></svg>',
  ster: on => `<svg viewBox="0 0 32 32"><path d="M16 2l4.2 9 9.8 1.2-7.2 6.7 1.9 9.7L16 23.8 7.3 28.6l1.9-9.7L2 12.2 11.8 11z" fill="${on ? '#e8b04a' : 'rgba(80,60,40,.25)'}" stroke="${on ? '#a8701e' : 'none'}" stroke-width="1"/></svg>`,
  steen: '<svg viewBox="0 0 32 32"><path d="M4 22l3-10 10-3 11 5-2 10-12 3z" fill="#d9c39a"/><path d="M7 12l10-3 11 5-12 2z" fill="#efe0c2"/><path d="M16 16l-12 6" stroke="#a88e68" stroke-width="1"/></svg>',
  geluidAan: '<svg viewBox="0 0 32 32"><path d="M4 12h6l7-6v20l-7-6H4z" fill="currentColor"/><path d="M21 10c3 3 3 9 0 12M24 7c5 5 5 13 0 18" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
  geluidUit: '<svg viewBox="0 0 32 32"><path d="M4 12h6l7-6v20l-7-6H4z" fill="currentColor"/><path d="M21 12l8 8m0-8l-8 8" stroke="currentColor" stroke-width="2"/></svg>',
  draaiL: '<svg viewBox="0 0 32 32"><path d="M26 16a10 10 0 11-4-8" stroke="currentColor" stroke-width="3" fill="none"/><path d="M24 2v8h-8" fill="currentColor"/></svg>',
  hoger: '<svg viewBox="0 0 32 32"><path d="M3 26l9-10 5 5 4-6 8 11z" fill="currentColor"/><path d="M16 3v9m-4-5l4-4 4 4" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>',
  lager: '<svg viewBox="0 0 32 32"><path d="M3 26l9-6 5 3 4-4 8 7z" fill="currentColor"/><path d="M16 3v9m-4-4l4 4 4-4" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>',
  water: '<svg viewBox="0 0 32 32"><path d="M3 12c4-3 7 3 11 0s7 3 11 0 4 0 4 0M3 19c4-3 7 3 11 0s7 3 11 0M3 26c4-3 7 3 11 0s7 3 11 0" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>',
  bos: '<svg viewBox="0 0 32 32"><path d="M10 4l7 11h-4l6 9H1l6-9H3z" fill="currentColor"/><path d="M23 9l6 9h-3l4 6H16l4-6h-3z" fill="currentColor" opacity=".7"/><path d="M9 24h2v5H9z" fill="currentColor"/></svg>',
  rots: '<svg viewBox="0 0 32 32"><path d="M3 27l5-12 6-3 4 5 4-9 7 19z" fill="currentColor"/></svg>',
  effen: '<svg viewBox="0 0 32 32"><path d="M3 22h26v5H3z" fill="currentColor"/><path d="M6 17h20" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3"/></svg>',
  spoor: '<svg viewBox="0 0 32 32"><circle cx="9" cy="16" r="6" stroke="currentColor" stroke-width="2.4" fill="none"/><circle cx="23" cy="16" r="6" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M15 15h2" stroke="currentColor" stroke-width="2.4"/></svg>',
  licht: '<svg viewBox="0 0 32 32"><path d="M11 6h10l2 4v12l-2 4H11l-2-4V10z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="16" cy="16" r="4" fill="currentColor"/><path d="M13 3h6" stroke="currentColor" stroke-width="2"/></svg>',
  meetlat: '<svg viewBox="0 0 32 32"><path d="M3 20L20 3l9 9-17 17z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 15l3 3M12 11l2 2M15 8l3 3M19 4l2 2" stroke="currentColor" stroke-width="2"/></svg>',
  god: '<svg viewBox="0 0 100 100"><circle cx="50" cy="44" r="16" fill="#e8b04a"/><path d="M50 14v10M50 64v10M20 44h10M70 44h10M29 23l7 7M64 58l7 7M71 23l-7 7M36 58l-7 7" stroke="#e8b04a" stroke-width="4"/><path d="M8 92c14-14 26-10 42-14s28 0 42 14z" fill="#6f8a4a"/></svg>',
  heer: '<svg viewBox="0 0 100 100"><path d="M24 92V48h8v-8h8v8h8V40h8v8h8v-8h8v8h4v44z" fill="#d8c19b"/><path d="M44 92V76a6 6 0 0112 0v16z" fill="#3b2c20"/><path d="M50 40V18" stroke="#6b5440" stroke-width="2"/><path d="M50 18h18l-5 5 5 5H50z" fill="#a0452c"/></svg>',
  dorpeling: '<svg viewBox="0 0 100 100"><circle cx="50" cy="26" r="10" fill="#b48a68"/><path d="M36 40h28l6 30H30z" fill="#d8c8a8"/><path d="M38 70h9v22h-9zM53 70h9v22h-9z" fill="#9a7a5a"/><path d="M70 50l10 14" stroke="#ffc070" stroke-width="5"/></svg>',
  burcht: '<svg viewBox="0 0 32 32"><path d="M4 28V12h4v3h3v-3h4v3h2v-3h4v3h3v-3h4v16z" fill="currentColor"/><path d="M13 28v-6a3 3 0 016 0v6z" fill="#2a2119"/></svg>',
  klaus: '<svg viewBox="0 0 100 100"><path d="M20 90V40l8-8 8 8v8h8V34l6-6 6 6v14h8v-8l8-8 8 8v50z" fill="#d8c19b"/><path d="M44 90V74a6 6 0 0112 0v16z" fill="#3b2c20"/><path d="M50 28V8" stroke="#6b5440" stroke-width="2"/><path d="M50 8h16l-4 5 4 5H50z" fill="#a0452c"/></svg>',
  oliver: '<svg viewBox="0 0 100 100"><path d="M26 90V52h48v38z" fill="#d8c19b"/><path d="M22 52l28-24 28 24z" fill="#a0452c"/><path d="M44 90V74a6 6 0 0112 0v16z" fill="#3b2c20"/><circle cx="50" cy="20" r="6" fill="#e8b04a"/><path d="M50 28V14" stroke="#6b5440" stroke-width="2"/></svg>',
};
const TOOLNAAM = { hoger: 'Hoger', lager: 'Lager', water: 'Water', bos: 'Bos', rots: 'Rots', effen: 'Effen', optrekken: 'Muur', afbreken: 'Afbreken', poort: 'Poort', graven: 'Graven', dichten: 'Dichten', brug: 'Brug', fakkel: 'Fakkel', palen: 'Palen' };
const VEEG = new Set(['optrekken', 'afbreken', 'graven', 'dichten', 'palen', 'hoger', 'lager', 'water', 'bos', 'rots', 'effen']);
const GOD = new Set(['hoger', 'lager', 'water', 'bos', 'rots', 'effen']); // die kun je vegen; de rest tik je
const SND = { hoger: 'graven', lager: 'graven', water: 'dichten', bos: 'dichten', rots: 'steen', effen: 'graven', optrekken: 'steen', afbreken: 'afbreken', poort: 'poort', graven: 'graven', dichten: 'dichten', brug: 'brug', fakkel: 'fakkel', palen: 'palen' };

const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

/* ---------- klok: echt (requestAnimationFrame) of stap voor stap (?klok=stap) voor tests en de trailer ---------- */
const clock = { manual: q.get('klok') === 'stap', t: 0, waits: [] };
function wait(sec) { return new Promise(res => clock.waits.push({ at: clock.t + sec, res })); }
function tick(dt, render = true) {
  clock.t += dt;
  for (const w of clock.waits.filter(w => w.at <= clock.t)) { clock.waits.splice(clock.waits.indexOf(w), 1); w.res(); }
  G.idle += dt; stepWalk(dt); leven.frame(dt);
  if (G.lv && !G.busy && !G.card?.isConnected && G.cfg?.hintAuto && G.cfg.hintNa && G.idle > G.cfg.hintNa && !G.hintShown && !G.live?.ok) showHint();
  view.frame(dt, render);
}

/* ---------- toestand van het spel ---------- */
const canvas = $('#c'), view = new SiteView(canvas, { preserve: q.has('bewaar') });
const G = { kind: null, lv: null, s: null, tool: 'optrekken', marks: [], idle: 0, busy: false, cfg: null, live: null, hintShown: false, power: {} };
const leven = new Leven(view);
window.KB = { G, K, view, PARAMS, sound, clock, leven };

function resize() { view.resize(innerWidth, innerHeight); if (G.lv) view.fitCamera(); }
addEventListener('resize', resize); resize();

/* ---------- menu's ---------- */
function showMenu(screen = 'start') {
  $('#spelui').classList.add('verborgen'); document.body.classList.remove('spelen'); const m = $('#menu'); m.classList.remove('verborgen'); m.innerHTML = '';
  G.lv = null; history.replaceState(null, '', location.pathname + (q.has('klok') ? '?klok=stap' : ''));
  if (screen === 'start') {
    m.append(el('h1', 'sc', 'Kasteelbouwer'), el('p', 'ondertitel', 'Bouw een burcht in de bergen boven de zee.'));
    const pr = el('div', 'profielen');
    for (const k of ['klaus', 'oliver']) {
      const p = prof(k), n = Object.values(p.sterren).reduce((a, b) => a + b, 0);
      const b = el('button', 'profiel', `${I[k]}<h2 class="sc">${k === 'klaus' ? 'Klaus' : 'Oliver'}</h2><p>${n} ${n === 1 ? 'ster' : 'sterren'}</p>`);
      b.onclick = () => { sound.start(); sound.play('tik'); G.kind = k; showMenu('levels'); }; pr.append(b);
    }
    const v = el('button', 'profiel', `${I.heer}<h2 class="sc">Vrij bouwen</h2><p>God, kasteelheer of dorpeling</p>`);
    v.onclick = () => { sound.start(); sound.play('tik'); showMenu('vrij'); }; pr.append(v);
    m.append(pr);
  } else if (screen === 'vrij') {
    const kop = el('div', 'kop'); const tb = el('button', 'knop paneel', '‹'); tb.onclick = () => showMenu('start');
    kop.append(tb, el('h2', 'sc', 'Vrij bouwen')); m.append(kop);
    const pr = el('div', 'profielen');
    for (const [mode, naam, uitleg] of [['god', 'God', 'Vorm het land: rotsen, water, bos. Kies het uur, het seizoen, de regen en hoe oud alles is.'], ['heer', 'Kasteelheer', 'Bouw zonder grenzen. Alle stenen en gereedschap. Test je burcht wanneer je wilt.'], ['dorpeling', 'Dorpeling', 'Wandel zelf door de burcht en het dorp, op ooghoogte.']]) {
      const b = el('button', 'profiel', `${I[mode]}<h2 class="sc">${naam}</h2><p>${uitleg}</p>`); b.onclick = () => { sound.play('tik'); G.kind = 'vrij'; loadVrij(mode); }; pr.append(b);
    }
    m.append(pr);
    const reset = el('button', 'knop paneel', 'Het land opnieuw beginnen'); reset.style.margin = '22px auto 0'; reset.style.display = 'flex';
    reset.onclick = () => { delete store.vrijDef; delete store.vrijBouw; delete store.vrijGroei; save(); sound.play('afbreken'); reset.textContent = 'Het land is weer zoals in het begin.'; };
    m.append(reset);
  } else {
    const k = G.kind, p = prof(k), list = LEVELS.filter(l => l.kind === k);
    const kop = el('div', 'kop'); const tb = el('button', 'knop paneel', '‹'); tb.onclick = () => showMenu('start');
    kop.append(tb, el('h2', 'sc', k === 'klaus' ? 'Klaus' : 'Oliver')); m.append(kop);
    const g = el('div', 'levels');
    const nxt = POWERS.find(pw => totalStars(k) < pw.ster), pws = powersOf(k);
    const bb = el('button', 'lvl', `<small>${SEIZOENEN[Math.floor(doneCount(k) / 5) % 4]}</small><b class="sc" style="display:flex;gap:8px;align-items:center"><span style="width:26px;display:inline-block">${I.burcht}</span>Mijn burcht</b><small>${12 + totalStars(k) * 4} stenen${pws.length ? ' · ' + pws.map(p => p.naam).join(', ') : ''}</small>`);
    bb.style.background = 'rgba(232,176,74,.16)'; bb.onclick = () => { sound.play('tik'); loadVrij('burcht'); }; g.append(bb);
    if (nxt) m.append(el('p', 'ondertitel', `Nog ${nxt.ster - totalStars(k)} ${nxt.ster - totalStars(k) === 1 ? 'ster' : 'sterren'} tot de ${nxt.naam.toLowerCase()}.`));
    let open = true;
    list.forEach((l, n) => {
      const st = p.sterren[l.id] || 0, b = el('button', 'lvl', `<small>${n + 1}</small><b class="sc">${l.title}</b><div class="ss">${[1, 2, 3].map(k => I.ster(st >= k)).join('')}</div>`);
      b.disabled = !open && !q.has('alles'); b.onclick = () => { sound.play('tik'); load(l.id); };
      g.append(b); if (!st) open = false;
    });
    if (!list.length) g.append(el('p', '', 'Deze bouwplaatsen worden nog uitgezet.'));
    m.append(g);
  }
}

/* ---------- een bouwplaats laden ---------- */
function load(id, opt = {}) {
  const def = opt.def || byId(id); if (!def) throw new Error('geen level ' + id);
  G.mode = opt.mode || 'level'; view.fp = null; $('#dpad')?.classList.add('verborgen'); $('#godpaneel')?.classList.add('verborgen');
  G.kind = opt.kind || G.kind || def.kind; G.cfg = PARAMS[G.kind] || PARAMS.oliver;
  const lv = K.parseLevel(def); G.lv = lv; G.s = K.newState(lv); G.marks = []; G.idle = 0; G.hints = 0; G.hintShown = false; G.busy = false;
  G.meta = G.mode === 'level' ? META[id] || null : null; G.target = G.meta ? K.fromList(lv, G.meta.solution) : null;
  if (opt.list) G.s = fromListSafe(lv, opt.list);
  G.tools = opt.tools || toolsFor(lv); if (!G.tools.includes(G.tool)) G.tool = G.tools[0];
  WEATHER.age = opt.age ?? 0; view.setSeason(opt.season || def.season || 'zomer'); view.setRain(!!opt.rain);
  $('#menu').classList.add('verborgen'); $('#spelui').classList.remove('verborgen'); document.body.classList.add('spelen');
  $('#lvltitel').textContent = lv.title;
  view.clearWalkers(); view.clearFx(); view.nightTarget = 0;
  const keepCam = opt.keepCam ? { ...view.cam } : null;
  view.showSite(lv, G.s, { time: opt.time ?? (def.night ? .7 : .58) }); sound.setNight(0);
  if (keepCam) Object.assign(view.cam, keepCam);
  leven.start(lv, G.s, { echt: G.mode !== 'level', mem: opt.groei });
  if (!opt.stil && G.mode === 'level') history.replaceState(null, '', `?level=${id}&kind=${G.kind}${clock.manual ? '&klok=stap' : ''}`);
  buildToolbar(); refresh();
  if (!opt.stil && G.mode === 'level') introCard();
  return lv;
}
function fromListSafe(lv, list) { const s = K.newState(lv); for (const [op, x, y] of list || []) K.act(s, op, K.idx(lv, x, y)); s.log.length = 0; return s; }

/* ---------- vrij bouwen: Mijn burcht (kind), God, kasteelheer, dorpeling ---------- */
const ALLE = ['optrekken', 'afbreken', 'poort', 'graven', 'dichten', 'brug', 'fakkel', 'palen'];
function vrijDef() {
  const d = store.vrijDef ? JSON.parse(JSON.stringify(store.vrijDef)) : JSON.parse(JSON.stringify(VRIJ));
  d.map = d.map.map(r => r.replace(/\s+/g, '')); d.elev = d.elev.map(r => r.replace(/\s+/g, '')); return d;
}
/* de gegroeide nederzetting: per kind bij Mijn burcht, gedeeld bij kasteelheer en God */
function groeiVan(mode, k) { return mode === 'burcht' || (mode === 'dorpeling' && store.vrijTerug === 'burcht') ? prof(k).groei : store.vrijGroei; }
function saveGroei() { if (G.mode === 'burcht') prof(G.kind).groei = leven.mem; else if (G.mode === 'heer' || G.mode === 'god') store.vrijGroei = leven.mem; else return; save(); }
function metHuizen(def, mem) { if (!mem) return def; const W = def.map[0].length; for (const i of mem.huizen || []) { const x = i % W, y = i / W | 0; if (!def.map[y] || def.map[y][x] !== '.') continue; const r = [...def.map[y]]; r[x] = 'H'; def.map[y] = r.join(''); } return def; }
function loadVrij(mode, opt = {}) {
  if (mode === 'dorpeling') store.vrijTerug = ['god', 'heer', 'burcht'].includes(G.mode) ? G.mode : 'heer';
  G.vrijMode = mode; const groei = groeiVan(mode, G.kind), def = metHuizen(vrijDef(), groei);
  if (mode === 'burcht') {
    const k = G.kind, st = totalStars(k), p = prof(k);
    def.title = 'Mijn burcht'; def.inv = { stenen: 12 + st * 4, fakkel: Math.floor(st / 4), brug: st >= 3 ? 2 : 0, gracht: Math.floor(st / 2), fundering: 0 };
    const tools = ['optrekken', 'afbreken', 'poort', ...(def.inv.gracht ? ['graven', 'dichten'] : []), ...(def.inv.brug ? ['brug'] : []), ...(def.inv.fakkel ? ['fakkel'] : [])];
    const n = doneCount(k);
    load('vrij', { def, mode, groei, list: p.burcht, tools, season: SEIZOENEN[Math.floor(n / 5) % 4], age: Math.min(.85, n / 30), rain: !clock.manual && Math.random() < .25, stil: opt.stil, kind: k });
    G.cfg = PARAMS[k]; if (!opt.stil) say(`Je hebt ${def.inv.stenen} stenen. Elke ster geeft je er vier bij.`, 4);
  } else {
    G.cfg = { ...PARAMS.klaus, live: true };
    const tools = mode === 'god' ? ['hoger', 'lager', 'water', 'bos', 'rots', 'effen'] : ALLE;
    const list = mode === 'dorpeling' && store.vrijTerug === 'burcht' ? prof(G.kind).burcht : store.vrijBouw;
    load('vrij', { def, mode, groei, list, tools, season: store.vrijSeizoen || 'zomer', age: store.vrijEeuwen || 0, time: store.vrijUur ?? .58, rain: !!store.vrijRegen, stil: opt.stil, keepCam: opt.keepCam, kind: 'vrij' });
    if (mode === 'god') godPanel();
    if (mode === 'dorpeling') startWalk();
  }
  $('#lvltitel').textContent = { burcht: 'Mijn burcht', god: 'God', heer: 'Kasteelheer', dorpeling: 'Dorpeling' }[mode];
}
function saveVrij() {
  if (G.mode === 'burcht') { prof(G.kind).burcht = K.toList(G.s); save(); }
  else if (G.mode === 'heer' || G.mode === 'god') { store.vrijBouw = K.toList(G.s); save(); }
}
/* God: het land vormen. Elke wijziging leest de bouwplaats opnieuw in; wat gebouwd is, blijft staan waar het kan. */
function godEdit(op, cells) {
  const d = vrijDef(), lv = G.lv, marks = new Set(Object.values(lv.marks).flat());
  let changed = 0;
  const gh = new Set(leven.mem.huizen);
  for (const i of new Set(cells)) {
    if (op === 'effen' && gh.has(i)) { gh.delete(i); changed++; continue; }
    if (marks.has(i)) continue; const x = i % lv.W, y = i / lv.W | 0, row = [...d.map[y]], er = [...d.elev[y]];
    const e = +er[x];
    if (op === 'hoger' && e < 9) { er[x] = String(e + 1); changed++; }
    else if (op === 'lager' && e > 0) { er[x] = String(e - 1); changed++; }
    else if (op === 'water' && row[x] !== '~') { row[x] = '~'; changed++; }
    else if (op === 'bos' && row[x] !== 'T') { row[x] = 'T'; changed++; }
    else if (op === 'rots' && row[x] !== '^') { row[x] = '^'; changed++; }
    else if (op === 'effen' && row[x] !== '.') { row[x] = '.'; changed++; }
    d.map[y] = row.join(''); d.elev[y] = er.join('');
  }
  if (!changed) return false;
  store.vrijDef = d; store.vrijBouw = K.toList(G.s); store.vrijGroei = { ...leven.mem, huizen: [...gh] }; save();
  loadVrij('god', { stil: true, keepCam: true }); return true;
}
function godPanel() {
  let p = $('#godpaneel');
  if (!p) {
    p = el('div', 'paneel', ''); p.id = 'godpaneel'; document.body.append(p);
    p.innerHTML = `<label>Uur<input type="range" id="gUur" min="0" max="1" step=".01"></label>
      <label>Eeuwen<input type="range" id="gEeuw" min="0" max="1" step=".05"></label>
      <div class="rij" id="gSeizoen">${SEIZOENEN.map(s => `<button class="knop" data-s="${s}">${s}</button>`).join('')}</div>
      <div class="rij"><button class="knop" id="gRegen">Regen</button><button class="knop" id="gHeer">Bouwen</button><button class="knop" id="gWandel">Wandelen</button></div>`;
    p.querySelector('#gUur').oninput = e => { store.vrijUur = +e.target.value; view.setTime(store.vrijUur); view.opt.time = store.vrijUur; sound.setNight(Math.max(0, (store.vrijUur - .8) / .2)); save(); };
    p.querySelector('#gEeuw').onchange = e => { store.vrijEeuwen = WEATHER.age = +e.target.value; view.update(G.s); save(); };
    p.querySelectorAll('#gSeizoen .knop').forEach(b => b.onclick = () => { store.vrijSeizoen = b.dataset.s; view.setSeason(b.dataset.s); save(); markGod(); });
    p.querySelector('#gRegen').onclick = () => { store.vrijRegen = !store.vrijRegen; view.setRain(store.vrijRegen); sound.setRain?.(store.vrijRegen); save(); markGod(); };
    p.querySelector('#gHeer').onclick = () => loadVrij('heer', { keepCam: true });
    p.querySelector('#gWandel').onclick = () => loadVrij('dorpeling', { kind: G.kind });
  }
  p.classList.remove('verborgen'); p.querySelector('#gUur').value = store.vrijUur ?? .58; p.querySelector('#gEeuw').value = store.vrijEeuwen || 0; markGod();
}
function markGod() { const p = $('#godpaneel'); p.querySelectorAll('#gSeizoen .knop').forEach(b => b.classList.toggle('aan', b.dataset.s === (store.vrijSeizoen || 'zomer'))); p.querySelector('#gRegen').classList.toggle('aan', !!store.vrijRegen); }
/* Dorpeling: op ooghoogte wandelen; muren, bos en water houden je tegen, poorten niet */
const walkKeys = new Set();
function startWalk() {
  const lv = G.lv, start = lv.marks.p[0] ?? lv.marks.V[0], [x, z] = view.cellXZ(start), [vx, , vz] = pt(lv.marks.V[0], 0);
  view.fp = { x, z, yaw: Math.atan2(vx - x, vz - z), pitch: -.05, walk: 0 };
  $('#gereedschap').classList.add('verborgen'); $('#testknop').classList.add('verborgen'); $('#ongedaan').classList.add('verborgen'); $('#hintknop').classList.add('verborgen'); $('#powerknop').classList.add('verborgen');
  $('#dpad').classList.remove('verborgen'); say('Sleep om rond te kijken. Wandel met de pijlen.', 4);
}
function walkable(fromI, toI) {
  const lv = G.lv, s = G.s; if (toI < 0) return false; if (toI === fromI) return true;
  const t = lv.terrain[toI]; if (t === 'bos' || t === 'blok' || lv.marks.H.includes(toI)) return false;
  if ((t === 'rivier' || (s.dug[toI] && K.waterMap(s).w[toI])) && !s.bridge[toI]) return false;
  if (s.h[toI] && !s.gate[toI]) return false;
  return Math.abs(lv.lev[toI] - lv.lev[fromI]) <= 1;
}
function stepWalk(dt) {
  const f = view.fp; if (!f) return;
  let fw = 0, st = 0; if (walkKeys.has('w')) fw += 1; if (walkKeys.has('s')) fw -= 1; if (walkKeys.has('a')) st -= 1; if (walkKeys.has('d')) st += 1;
  if (walkKeys.has('l')) f.yaw += dt * 1.6; if (walkKeys.has('r')) f.yaw -= dt * 1.6;
  if (!fw && !st) return;
  const sp = 2.6 * dt, nx = f.x + (Math.sin(f.yaw) * fw - Math.cos(f.yaw) * st) * sp, nz = f.z + (Math.cos(f.yaw) * fw + Math.sin(f.yaw) * st) * sp;
  const a = view.cellAt(f.x, f.z), b = view.cellAt(nx, nz);
  if (b >= 0 && walkable(a < 0 ? b : a, b)) { f.x = nx; f.z = nz; f.walk += dt * 9; }
  else if (b < 0) { const w = view.G.cellAt(nx / 3, nz / 3); if (w >= 0) { f.x = nx; f.z = nz; f.walk += dt * 9; } }
}
function toolsFor(lv) {
  const t = ['optrekken', 'afbreken'], gs = lv.goals.map(g => g.t);
  if (gs.some(g => ['evacuatie', 'nacht', 'storm', 'poorten'].includes(g)) || lv.goals.some(g => g.t === 'zicht' && g.doel !== 'uitkijk') || lv.les?.gebaar === 'poort') t.push('poort');
  if (lv.inv.gracht) t.push('graven', 'dichten');
  if (lv.inv.brug) t.push('brug');
  if (lv.inv.fakkel) t.push('fakkel');
  if (lv.inv.fundering) t.push('palen');
  return t;
}
function buildToolbar() {
  const bar = $('#gereedschap'); bar.innerHTML = '';
  for (const t of G.tools) {
    const b = el('button', 'tool' + (t === G.tool ? ' aan' : ''), `${I[t]}<span>${TOOLNAAM[t]}</span>`); b.dataset.t = t;
    b.onclick = () => { G.tool = t; sound.play('tik'); for (const x of bar.children) x.classList.toggle('aan', x.dataset.t === t); maybeLesson(t); };
    bar.append(b);
  }
  $('#ongedaan').innerHTML = I.ongedaan; $('#hintknop').innerHTML = I.hint + '<span>Hint</span>';
  $('#hintknop').classList.toggle('verborgen', !G.target);
  $('#powerknop').innerHTML = I.draaiL + '<span>Draai</span>';
  $('#wandelknop').innerHTML = I.dorpeling.replace('viewBox="0 0 100 100"', 'viewBox="0 0 100 100" style="width:26px;height:26px"') + '<span>Wandel</span>';
  $('#wandelknop').classList.toggle('verborgen', !['burcht', 'heer', 'god'].includes(G.mode));
  const box = $('#powers'); box.innerHTML = ''; G.power = {};
  if (G.mode === 'level' || G.mode === 'burcht') for (const pw of powersOf(G.kind)) {
    const b = el('button', 'knop paneel', `${I[pw.id]}<span>${pw.naam}</span>`); b.onclick = () => { G.power[pw.id] = !G.power[pw.id]; b.classList.toggle('aan', G.power[pw.id]); sound.play('tik'); if (!G.power[pw.id]) { view.highlight(null, 'gevaar'); view.lightRings(false); view.highlight(null, 'licht'); } refresh(); };
    box.append(b);
  }
}

/* ---------- na elke wijziging: voorraad, doelen (live voor Oliver) ---------- */
function refresh() {
  const lv = G.lv, L = K.left(G.s), inv = lv.inv;
  const vr = $('#voorraad'); vr.innerHTML = '';
  vr.append(el('span', L.stenen <= 0 ? 'op' : '', `${I.steen}${L.stenen}`));
  for (const [k, ic] of [['fakkel', 'fakkel'], ['brug', 'brug'], ['gracht', 'graven'], ['fundering', 'palen']]) if (inv[k]) vr.append(el('span', L[k] <= 0 ? 'op' : '', `${I[ic]}${L[k]}`));
  for (const b of $('#gereedschap').children) { const t = b.dataset.t; }
  G.live = K.runAll(G.s);
  const d = $('#doelen'); d.innerHTML = '';
  const live = G.cfg.live || G.power.meetlat;
  lv.goals.forEach((g, n) => { const ok = live && G.live.res[n].ok; d.append(el('span', 'doel' + (ok ? ' ok' : ''), `<i>${ok ? '✓' : n + 1}</i>${K.GOAL_NAME[g.t]}`)); });
  $('#ongedaan').disabled = !G.marks.length;
  if (G.power.spoor) showDanger();
  if (G.power.licht) { view.lightRings(true); const r = K.runGoal(G.s, { t: 'nacht', poort: false }); view.highlight(r.dark, 'licht'); }
  if (G.mode === 'heer' || G.mode === 'god') { vr.innerHTML = ''; vr.append(el('span', '', `${I.steen}${K.used(G.s).stenen}`)); }
}

/* ---------- kaarten ---------- */
function card(html, buttons, opt = {}) {
  return new Promise(res => {
    const sl = el('div', 'sluier'), k = el('div', 'kaart', html), rij = el('div', 'rij');
    for (const [label, val, cls] of buttons) { const b = el('button', 'knop ' + (cls || ''), label); b.onclick = () => { sound.play('tik'); sl.remove(); res(val); }; rij.append(b); }
    k.append(rij); sl.append(k); $('#kaartlaag').append(sl); G.card = sl; G.idle = 0;
    if (opt.auto) wait(opt.auto).then(() => { if (sl.isConnected) { sl.remove(); res(buttons[0][1]); } });
  });
}
async function introCard() {
  const lv = G.lv, goals = lv.goals.map((g, n) => `<li><b style="background:var(--inkt2)">${n + 1}</b><span>${K.GOAL_TEXT[g.t](g)}</span></li>`).join('');
  G.busy = true;
  await card(`<h2 class="sc">${lv.title}</h2><p>${lv.intro}</p><ul>${goals}</ul><p style="opacity:.7;font-size:15px">Je hebt ${lv.inv.stenen} ${lv.inv.stenen === 1 ? 'steen' : 'stenen'}. Neem je tijd.</p>`, [['Bouwen', 1, 'groot']]);
  G.busy = false; G.idle = 0;
  if (!prof(G.kind).les.optrekken && !(lv.les && lv.les.gebaar === 'optrekken')) maybeLesson('optrekken'); // de allereerste keer: hoe bouw je
  else if (lv.les) maybeLesson(lv.les.gebaar, lv.les.tekst, 'lv:' + lv.id);
  else for (const g of lv.goals) { // nieuwe soort uitdaging: één korte les, de eerste keer
    const key = g.t === 'zicht' ? (g.doel === 'uitkijk' ? 'toren' : 'zicht') : g.t === 'indringers' && g.klim ? 'ladder' : g.t === 'storm' ? 'storm' : g.t === 'gracht' ? 'gracht' : null;
    if (key && !prof(G.kind).les[key]) { maybeLesson(key); break; }
  }
}
function maybeLesson(gebaar, tekst, key = gebaar) {
  const p = prof(G.kind); if (p.les[key]) return;
  tekst ||= LES[gebaar]; if (!tekst) return;
  p.les[key] = 1; p.les[gebaar] = 1; save(); sound.play('les');
  card(`<div class="les"><div style="color:var(--roest)">${I[gebaar] || I[LESICOON[gebaar]] || ''}</div><div><h2 class="sc">${TOOLNAAM[gebaar] || LESNAAM[gebaar] || ''}</h2><p>${tekst}</p></div></div>`, [['Begrepen', 1, 'groot']]);
}
const LESICOON = { toren: 'optrekken', zicht: 'spoor', ladder: 'optrekken', storm: 'poort', gracht: 'graven' };
const LESNAAM = { toren: 'Toren', zicht: 'Zichtlijn', ladder: 'Ladders', storm: 'Wind', gracht: 'Water' };
const LES = {
  toren: 'Veeg drie keer over dezelfde plek. Drie lagen hoog is een toren. Vanop een toren zie je ver, en hij geeft licht.',
  zicht: 'Reizigers op de weg moeten je poort zien. Bomen en hoge muren staan in de weg.',
  ladder: 'Deze rovers klimmen over één laag stenen. Bouw je muur twee lagen hoog. Een poort houdt ze ook tegen.',
  storm: 'Een poort moet tussen twee muren staan. Een losse pilaar waait om.',
  gracht: 'Water stroomt van de rivier in je gracht, maar niet naar boven. Graaf vanaf het water.',
  optrekken: 'Sleep met je vinger over de grond. Daar groeit een muur. Sleep over een muur om hem een laag hoger te maken.',
  afbreken: 'Sleep over een muur om er een laag af te halen. Je krijgt de stenen terug.',
  poort: 'Tik op je muur om er een poort in te hakken. Dorpelingen kunnen erdoor, rovers niet. Een poort is twee lagen hoog en staat tussen twee muren.',
  graven: 'Sleep van het water weg om een gracht te graven. Het water stroomt erin als de gracht niet hoger ligt.',
  dichten: 'Sleep over een gracht om ze weer dicht te gooien.',
  brug: 'Tik op water om er een brug over te leggen. Dorpelingen lopen erover. Rovers niet: de brug is te smal voor hun karren.',
  fakkel: 'Tik op een muur om er een fakkel aan te hangen. Ze verlicht de cellen rondom. Een toren geeft ook licht.',
  palen: 'In zachte grond zakt een muur weg. Sla eerst palen in, dan kun je erop bouwen.',
};

/* ---------- gebaren: vegen en tikken ---------- */
const ptrs = new Map(); let drag = null, camG = null;
function hexLine(a, b) {
  const lv = G.lv, [ax, ay] = K.toAxial(a % lv.W, a / lv.W | 0), [bx, by] = K.toAxial(b % lv.W, b / lv.W | 0);
  const n = Math.max(Math.abs(ax - bx), Math.abs(ay - by), Math.abs(ax + ay - bx - by)), out = [];
  for (let k = 1; k <= n; k++) {
    const t = k / n, fq = ax + (bx - ax) * t + 1e-6, fr = ay + (by - ay) * t + 1e-6, fs = -fq - fr;
    let rq = Math.round(fq), rr = Math.round(fr); const rs = Math.round(fs), dq = Math.abs(rq - fq), dr = Math.abs(rr - fr), ds = Math.abs(rs - fs);
    if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
    const [x, y] = K.fromAxial(rq, rr); const i = K.idx(lv, x, y); if (i >= 0) out.push(i);
  }
  return out;
}
/* tikgebaren (poort, brug, fakkel) springen naar de dichtstbijzijnde cel waar ze kunnen: een kind mikt niet op de millimeter */
function snapPick(x, y, op) {
  const i = view.pick(x, y); if (!G.lv) return i;
  if (i >= 0 && K.can(G.s, op, i).ok) return i;
  // een muur kan het doel verbergen: zoek op het scherm de dichtstbijzijnde cel waar het gebaar kan
  const a = view.cellToScreen(0), b2 = view.cellToScreen(1), cell = Math.hypot(a.x - b2.x, a.y - b2.y);
  let best = i, bd = Math.max(40, cell * .9);
  for (let j = 0; j < G.lv.N; j++) { if (!K.can(G.s, op, j).ok) continue; const c = view.cellToScreen(j, op === 'brug' ? 0 : G.s.h[j] * 2); const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = j; } }
  return best;
}
function previewStroke() {
  if (!drag || !drag.cells.length) { view.preview(null); return; }
  if (GOD.has(drag.op)) { view.preview(drag.cells, 'afbreken', true); return; }
  const c = K.clone(G.s), r = K.stroke(c, drag.op, drag.cells);
  view.preview(r.done.length ? [...new Set(r.done)] : drag.cells, drag.op, r.done.length > 0);
  drag.fail = r.fail;
}
function commit() {
  const d = drag; drag = null; view.preview(null); if (!d || !d.cells.length) return;
  G.idle = 0; hideHint();
  if (GOD.has(d.op)) { if (godEdit(d.op, d.cells)) sound.play(SND[d.op]); return; }
  const mark = G.s.log.length, r = K.stroke(G.s, d.op, d.cells);
  if (r.done.length) {
    G.marks.push(mark); sound.play(SND[d.op], { h: G.s.h[r.done[r.done.length - 1]] });
    view.update(G.s, [...new Set(r.done)]); refresh(); saveVrij();
    reageer(d.op, r.done);
    const tow = r.done.find(i => K.isTower(G.s, i) && G.s.h[i] === K.TOWER); if (tow != null && !prof(G.kind).les.toren) { prof(G.kind).les.toren = 1; save(); say('Drie lagen hoog: een toren. Een toren geeft licht en je ziet ver.'); }
  } else if (r.fail.length) { sound.play('nee'); say(r.fail[0][1]); }
}
function say(t, sec = 3.2) { const m = $('#melding'); m.textContent = t; m.classList.remove('verborgen'); m.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => { m.style.opacity = 0; setTimeout(() => m.classList.add('verborgen'), 400); }, sec * 1000); }

canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  sound.start(); if (!G.lv || G.busy) return;
  canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (e.pointerType === 'mouse' && e.button !== 0) { camG = { mouse: e.button, x: e.clientX, y: e.clientY }; return; }
  if (view.fp) { camG = { look: true, x: e.clientX, y: e.clientY }; return; }
  if (ptrs.size >= 2) { drag = null; view.preview(null); camG = startPinch(); return; }
  const tapOp = !VEEG.has(G.tool), i = tapOp ? snapPick(e.clientX, e.clientY, G.tool) : view.pick(e.clientX, e.clientY);
  drag = { op: G.tool, cells: i >= 0 ? [i] : [], x: e.clientX, y: e.clientY, last: i, tap: tapOp };
  previewStroke();
});
canvas.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) { hover(e); return; }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (camG) { moveCam(e); return; }
  if (!drag) return;
  if (drag.tap) { const i = snapPick(e.clientX, e.clientY, drag.op); drag.cells = i >= 0 ? [i] : []; previewStroke(); return; }
  const i = view.pick(e.clientX, e.clientY);
  if (i >= 0 && i !== drag.last) {
    const add = drag.last >= 0 ? hexLine(drag.last, i) : [i];
    for (const j of add) if (!drag.cells.includes(j)) drag.cells.push(j);
    drag.last = i; previewStroke();
  }
});
const endPtr = e => {
  ptrs.delete(e.pointerId);
  if (camG) { if (ptrs.size === 0) camG = null; else if (ptrs.size === 1 && !camG.mouse && !camG.look) camG = null; return; }
  if (drag) commit();
};
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; camG = null; view.preview(null); });
function hover(e) { if (e.pointerType !== 'mouse' || !G.lv || G.busy) return; const now = performance.now(); if (now - (hover.t || 0) < 50) return; hover.t = now; const i = view.pick(e.clientX, e.clientY); if (i === hover.i) return; hover.i = i; if (i >= 0) { const ok = K.can(G.s, G.tool, i).ok; view.preview([i], G.tool, ok); } else view.preview(null); }
canvas.addEventListener('pointerleave', () => { if (!drag) view.preview(null); });
canvas.addEventListener('wheel', e => { e.preventDefault(); G.idle = 0; const c = view.cam; c.dist = clampDist(c.dist * Math.exp(e.deltaY * .0012)); }, { passive: false });
function clampDist(d) { const lv = G.lv, m = Math.max(lv?.W || 10, lv?.H || 10) * K.SQ3 * 1.5; return Math.max(10, Math.min(m * 3.2, d)); }
function startPinch() { const [a, b] = [...ptrs.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; }
function moveCam(e) {
  const c = view.cam;
  if (camG.look) { const f = view.fp; f.yaw -= (e.clientX - camG.x) * .005; f.pitch = Math.max(-1, Math.min(.9, f.pitch - (e.clientY - camG.y) * .004)); camG.x = e.clientX; camG.y = e.clientY; return; }
  if (camG.mouse) { // rechts: draaien en kantelen; midden: verschuiven
    const dx = e.clientX - camG.x, dy = e.clientY - camG.y; camG.x = e.clientX; camG.y = e.clientY;
    if (camG.mouse === 2) { c.az -= dx * .006; c.el = Math.max(.35, Math.min(1.35, c.el + dy * .004)); } else pan(dx, dy);
    return;
  }
  if (ptrs.size < 2) return;
  const n = startPinch();
  c.dist = clampDist(c.dist * camG.d / Math.max(1, n.d));
  let da = n.ang - camG.ang; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2; c.az -= da;
  pan(n.mx - camG.mx, n.my - camG.my);
  camG = n;
}
function pan(dx, dy) { const c = view.cam, k = c.dist * .0016; c.tx -= (Math.cos(c.az) * dx + Math.sin(c.az) * dy) * k; c.tz -= (-Math.sin(c.az) * dx + Math.cos(c.az) * dy) * k; const lv = G.lv, mx = (lv.W + 12) * 3, mz = (lv.H + 12) * 3 * K.SQ3 / 2; c.tx = Math.max(0, Math.min(mx, c.tx)); c.tz = Math.max(0, Math.min(mz, c.tz)); }
const KEYMAP = { w: 'w', ArrowUp: 'w', s: 's', ArrowDown: 's', a: 'a', d: 'd', ArrowLeft: 'l', ArrowRight: 'r', q: 'l', e: 'r' };
addEventListener('keyup', e => { if (KEYMAP[e.key]) walkKeys.delete(KEYMAP[e.key]); });
addEventListener('keydown', e => {
  if (!G.lv || G.busy || G.card?.isConnected) return; const c = view.cam;
  if (view.fp) { if (KEYMAP[e.key]) { walkKeys.add(KEYMAP[e.key]); e.preventDefault(); } return; }
  if (e.key === 'ArrowLeft' || e.key === 'q') c.az += .2; if (e.key === 'ArrowRight' || e.key === 'e') c.az -= .2;
  if (e.key === 'ArrowUp') c.el = Math.min(1.35, c.el + .08); if (e.key === 'ArrowDown') c.el = Math.max(.35, c.el - .08);
  if ((e.key === 'z' && (e.ctrlKey || e.metaKey)) || e.key === 'Backspace') doUndo();
  const n = +e.key; if (n >= 1 && n <= G.tools.length) $('#gereedschap').children[n - 1].click();
});

/* ---------- ongedaan maken (per gebaar) ---------- */
function doUndo() {
  if (!G.marks.length || G.busy) return; const mark = G.marks.pop(), cells = [];
  while (G.s.log.length > mark) cells.push(K.undo(G.s).i);
  sound.play('afbreken'); view.update(G.s, cells); refresh(); saveVrij(); G.idle = 0;
  leven.replan(); leven.sync();
}
/* de omgeving reageert op elke bouwdaad: routes, kijkers, dragers, en in vrij bouwen groeit de nederzetting */
function reageer(op, cells) {
  const nieuw = leven.onBuild(op, cells) || []; leven.sync();
  if (nieuw.length) { saveGroei(); sound.play('dichten'); if (!prof(G.kind).les.huis) { prof(G.kind).les.huis = 1; save(); say('Er komt een huis bij, tegen je muur. Je burcht trekt mensen aan.'); } }
  const w = leven.people.find(p => p.wacht && !p.gezegd); if (w && G.mode !== 'level') { w.gezegd = 1; say('Een bewoner kan niet meer naar zijn werk. Zijn pad loopt nu tegen een muur.'); }
}
$('#ongedaan').onclick = doUndo;
$('#wandelknop').onclick = () => { sound.play('tik'); G.walkKind = G.kind; loadVrij('dorpeling'); };
for (const b of document.querySelectorAll('#dpad .knop')) {
  const k = b.dataset.k, on = e => { e.preventDefault(); walkKeys.add(k); }, off = () => walkKeys.delete(k);
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
}
$('#terug').onclick = () => {
  sound.play('tik'); view.clearWalkers(); view.fp = null; walkKeys.clear(); view.setRain(false);
  for (const id of ['#gereedschap', '#testknop', '#ongedaan', '#hintknop', '#powerknop']) $(id).classList.remove('verborgen');
  $('#dpad').classList.add('verborgen'); $('#godpaneel')?.classList.add('verborgen');
  if (G.mode === 'dorpeling') { if (store.vrijTerug === 'burcht') G.kind = G.walkKind; return loadVrij(store.vrijTerug || 'heer'); }
  showMenu(['god', 'heer'].includes(G.mode) ? 'vrij' : 'levels');
};
$('#powerknop').onclick = () => { view.cam.az += Math.PI / 3; sound.play('tik'); };
const geluidIcoon = () => { for (const b of [$('#geluidknop'), $('#geluid2')]) b.innerHTML = sound.on ? I.geluidAan : I.geluidUit; };
for (const b of [$('#geluidknop'), $('#geluid2')]) b.onclick = () => { sound.start(); sound.setOn(!sound.on); geluidIcoon(); };
geluidIcoon();

/* ---------- hints: wijzen naar een cel uit de bewezen oplossing ---------- */
function hintCell() { return G.target ? hintFor(G.s, G.target) : null; }
const HINTS_VRIJ = 2;
function showHint() {
  const h = hintCell(); G.hintShown = true; if (!h) return;
  const [i, op, txt] = h; view.highlight([i], 'hint'); const ht = $('#hinttekst'); ht.textContent = txt; ht.classList.remove('verborgen');
  sound.play('les'); G.hintCell = i;
  if (G.tools.includes(op) && G.tool !== op && G.kind === 'oliver') { G.tool = op; for (const x of $('#gereedschap').children) x.classList.toggle('aan', x.dataset.t === op); }
}
function hideHint() { if (!G.hintShown) return; G.hintShown = false; view.highlight(null, 'hint'); $('#hinttekst').classList.add('verborgen'); }
$('#hintknop').onclick = async () => {
  sound.start(); hideHint(); G.hints = (G.hints || 0) + 1;
  if (G.kind === 'klaus' && G.hints === HINTS_VRIJ + 1) { const ok = await card('<h2 class="sc">Nog een hint?</h2><p>Twee hints zijn gratis. Met meer hints krijg je op deze bouwplaats hoogstens twee sterren.</p>', [['Ja, toon de hint', 1, 'groot'], ['Zelf proberen', 0]]); if (!ok) { G.hints--; return; } }
  showHint();
};
// verrekijker: de weg van een rover die nog binnen kan, rood op de grond
function showDanger() { const g = G.lv.goals.find(g => g.t === 'indringers') || { t: 'indringers' }, r = K.runGoal(G.s, g); const p = r.paths.find(p => G.lv.marks.V.includes(p[p.length - 1])); view.highlight(p || [], 'gevaar'); }

/* ---------- testen: de uitdaging speelt zich af ---------- */
async function test() {
  if (G.busy || !G.lv) return null; G.busy = true; hideHint(); view.preview(null);
  const ui = [$('#gereedschap'), $('#rechts'), $('#links')]; ui.forEach(e => e.style.visibility = 'hidden');
  const lv = G.lv, res = K.runAll(G.s), sp = G.cfg.testSnelheid;
  for (const r of res.res) {
    const g = r.g;
    if (g.t === 'indringers') {
      say('De rovers komen.', 2.5); const blocked = r.paths.map(p => !lv.marks.V.includes(p[p.length - 1]));
      const dur = view.walkers(r.paths, 'rover', { speed: sp, blocked, klim: g.klim ?? lv.rules.klim }); sound.play('rover');
      await wait(Math.min(dur, 6) + .4);
      if (!r.ok) { const v = r.paths.find(p => lv.marks.V.includes(p[p.length - 1])); if (v) view.highlight(v, 'gevaar'); }
    } else if (g.t === 'evacuatie') {
      say('De zandstorm komt eraan. Iedereen naar binnen!', 2.5); view.setWind?.(1);
      const blocked = lv.marks.p.map(p => r.fails.includes(p));
      const dur = view.walkers(r.paths, 'dorpeling', { speed: sp * .9, blocked }); await wait(Math.min(dur, 6) + .4);
      if (!r.ok) view.highlight(r.fails, 'gevaar');
    } else if (g.t === 'nacht') {
      say('Het wordt nacht.', 2.5); view.nightTarget = 1; sound.setNight(1); await wait(2.2);
      view.lightRings(true); if (r.dark.length) view.highlight(r.dark, 'gevaar'); await wait(1.6);
    } else if (g.t === 'zicht') {
      if (g.doel === 'uitkijk') { const x = lv.marks.X[0], t = r.seers[0] ?? firstTower(); if (t != null) view.sightLine(pt(t, G.s.h[t] + .5), pt(x, 1.5), r.ok); }
      else { const w = lv.marks.W[0], gate = r.vis?.[0] ?? firstGate(); if (w != null && gate != null) view.sightLine(pt(w, 1.6), pt(gate, 1.2), r.ok); }
      say(r.why, 2.5); await wait(2.2);
    } else if (g.t === 'storm') {
      say('De wind trekt aan.', 2); if (r.fall.length) view.highlight(r.fall, 'gevaar'); await wait(1.8);
    } else { if (!r.ok) say(r.why); await wait(1.2); }
    if (!r.ok) break; // bij de eerste mislukte uitdaging stoppen we: daar valt iets te leren
  }
  if (res.ok) { // de nederzetting groeit tegen de burcht die standhoudt
    let n = 0; for (let k = 0; k < (G.mode === 'level' ? 3 : 2); k++) { const nw = leven.groei(1); if (nw.length) { n++; sound.play('dichten'); await wait(.55); } }
    if (n) { saveGroei(); say(G.mode === 'level' ? 'Je burcht houdt stand. Er komen mensen wonen.' : 'Er komen mensen wonen bij je burcht.', 2.2); await wait(1.2); }
  }
  const out = await result(res);
  view.clearWalkers(); view.clearFx(); view.nightTarget = 0; sound.setNight(lv.raw.night ? 1 : 0);
  ui.forEach(e => e.style.visibility = ''); G.busy = false; G.idle = 0; refresh();
  return out;
}
const pt = (i, up) => { const [x, z] = view.cellXZ(i); return [x, view.groundY(i) + up, z]; };
const firstGate = () => { for (let i = 0; i < G.lv.N; i++) if (G.s.gate[i]) return i; return null; };
const firstTower = () => { for (let i = 0; i < G.lv.N; i++) if (K.isTower(G.s, i)) return i; return null; };
$('#testknop').onclick = () => { sound.start(); test(); };

async function result(res) {
  const lv = G.lv, p = prof(G.kind), u = res.used, items = u.fakkel + u.brug + u.gracht + u.fundering, minItems = G.meta?.items ?? 0;
  const min = G.meta?.min, work = res.moves + items, minWork = min == null ? null : min + minItems;
  let st = res.ok && G.mode === 'level' ? K.stars(lv, work, minWork, G.cfg) : 0;
  if (G.kind === 'klaus' && (G.hints || 0) > HINTS_VRIJ) st = Math.min(st, 2);
  let html;
  if (G.mode !== 'level') {
    sound.play(res.ok ? 'gelukt' : 'mislukt');
    const lis = res.res.map(r => `<li><b style="background:${r.ok ? 'var(--groen)' : 'var(--roest)'}">${r.ok ? '✓' : '·'}</b><span>${r.why}</span></li>`).join('');
    await card(`<h2 class="sc">${res.ok ? 'Je burcht houdt stand' : 'Nog niet'}</h2><ul>${lis}</ul><p>Je gebruikte ${res.moves} stenen.</p>`, [['Verder bouwen', 1, 'groot']], { auto: clock.manual ? 1 : 0 });
    return { ok: res.ok, stones: res.moves };
  }
  const before = powersOf(G.kind).length;
  if (res.ok) {
    sound.play('gelukt');
    const old = p.sterren[lv.id] || 0; p.sterren[lv.id] = Math.max(old, st); p.best[lv.id] = Math.min(p.best[lv.id] ?? 1e9, res.moves); p.gespeeld++; save();
    const wat = (n, m) => `${n} ${n === 1 ? 'steen' : 'stenen'}${m ? ` en ${m} ${m === 1 ? 'hulpmiddel' : 'hulpmiddelen'}` : ''}`;
    const zuinig = min == null ? '' : work <= minWork ? 'Zuiniger kan niet.' : `Het kan ook met ${wat(min, minItems)}. Probeer je het nog eens?`;
    const hintNote = G.kind === 'klaus' && (G.hints || 0) > HINTS_VRIJ ? ' Met veel hints krijg je hoogstens twee sterren.' : '';
    html = `<h2 class="sc">Gelukt!</h2><div class="sterren">${[1, 2, 3].map(k => I.ster(st >= k)).join('')}</div><p>${res.res.map(r => r.why).join(' ')}</p><p>Je gebruikte ${wat(res.moves, items)}. ${zuinig}${hintNote}</p>`;
    [1, 2, 3].slice(0, st).forEach(k => wait(.35 * k).then(() => sound.play('ster', { n: k })));
    const nu = powersOf(G.kind); if (nu.length > before) { const pw = nu[nu.length - 1]; html += `<div class="les" style="margin-top:10px"><div style="color:var(--roest);width:48px">${I[pw.id]}</div><p><b>Nieuw: de ${pw.naam.toLowerCase()}!</b> ${pw.tekst}</p></div>`; }
  } else {
    sound.play('mislukt');
    const lis = res.res.map((r, n) => `<li><b style="background:${r.ok ? 'var(--groen)' : 'var(--roest)'}">${r.ok ? '✓' : '·'}</b><span>${r.why}</span></li>`).join('');
    html = `<h2 class="sc">Nog niet</h2><ul>${lis}</ul><p style="font-size:16px;opacity:.75">Kijk waar het misging en bouw verder.</p>`;
  }
  const list = LEVELS.filter(l => l.kind === lv.kind), nxt = list[list.findIndex(l => l.id === lv.id) + 1];
  const btn = res.ok ? [[nxt ? 'Volgende' : 'Klaar', 'volgende', 'groot'], ['Verder schaven', 'blijf']] : [['Verder bouwen', 'blijf', 'groot']];
  const keuze = await card(html, btn, { auto: clock.manual ? 1 : 0 });
  if (keuze === 'volgende' && !clock.manual) { if (nxt) load(nxt.id); else showMenu('levels'); }
  return { ok: res.ok, stars: st, stones: res.moves, min };
}

/* ---------- testhaak: alles oproepbaar, met vaste klok ---------- */
Object.assign(window.KB, {
  load: (id, kind) => { KB.done = 0; return load(id, { kind, stil: true }); },
  vrij: mode => loadVrij(mode, { stil: true }), done: 0,
  act(op, x, y) { const i = K.idx(G.lv, x, y), m = G.s.log.length, r = K.act(G.s, op, i); if (r.ok) { G.marks.push(m); view.update(G.s, [i]); refresh(); reageer(op, [i]); } return r; },
  stroke(op, xy) { drag = { op, cells: xy.map(([x, y]) => K.idx(G.lv, x, y)) }; commit(); return K.used(G.s); },
  undo: doUndo, test, hint: () => { showHint(); return hintCell(); },
  state: () => ({ level: G.lv?.id, used: K.used(G.s), live: G.live?.res.map(r => r.ok), list: K.toList(G.s) }),
  step(n = 1, dt = 1 / 60) { for (let k = 0; k < n; k++) tick(dt, k === n - 1); },
  solve() { for (const [op, x, y] of G.meta.solution) this.act(op, x, y); return K.runAll(G.s).ok; },
  /* speelronde: elke bouwplaats leeg moet falen, met de bewezen oplossing moet ze slagen met drie sterren */
  speelronde() {
    const out = [];
    for (const def of LEVELS) {
      const lv = K.parseLevel(def), m = META[def.id];
      const empty = K.runAll(K.newState(lv)).ok;
      let ok = false, st = 0, err = '';
      try { const s = K.fromList(lv, m.solution); const r = K.runAll(s); ok = r.ok; st = r.ok ? K.stars(lv, r.moves, m.min, PARAMS[def.kind]) : 0; if (r.moves !== m.min) err = `stenen ${r.moves} ≠ min ${m.min}`; } catch (e) { err = e.message; }
      out.push({ id: def.id, leegFaalt: !empty, oplossing: ok, sterren: st, err });
    }
    return out;
  },
  cell: (x, y) => view.cellToScreen(K.idx(G.lv, x, y)),
});

/* ---------- lus ---------- */
let last = performance.now();
let skip = 0;
function loop(now) {
  const raw = (now - last) / 1000;
  // stil beeld (niemand raakt iets aan, niets loopt, geen regen): maar een kwart van de beelden tekenen, voor batterij en warmte
  const calm = !clock.manual && G.idle > 3 && !view.walkersList.length && view.rain < .02 && !view.fp && !ptrs.size;
  if (calm && (skip = (skip + 1) % 4)) { requestAnimationFrame(loop); return; }
  last = now; const dt = Math.min(calm ? .25 : .05, raw); if (!clock.manual) tick(dt); else view.frame(0); requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- start ---------- */
{
  const lid = q.get('level'), kind = q.get('kind');
  if (lid && byId(lid)) { G.kind = kind || byId(lid).kind; load(lid, { kind: G.kind, stil: q.has('stil') }); }
  else showMenu('start');
}
