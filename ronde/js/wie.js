/* Wie speelt er? Dit scherm komt vóór het laden van het eiland: Klaus, Oliver of Thomas kiest zichzelf en ziet enkel de eigen spelen. Daarna laadt meteen het juiste eiland, dus er wordt maar één keer geladen.
   Bewaren gaat per spel, met een eigen nummer (T.id): op het toestel zelf en in de databank van de pagina. Een spel wordt nooit gewist of door een ander spel overschreven.
   Databank: spel/<id> = de stand (speler, R, S zonder beelden, T, laatst, eiland, aanleg) · van/<id> = van wie een spel is, als Thomas het toewees (gaat voor) · bezet/<id> = welk toestel het spel nu open heeft · begins/<id>-<n> = begin van seizoen n.
   Spellen van voor 25-12-2026 hebben geen speler: die staan bij Thomas, die ze toewijst. */
import { maakRaster } from './eilandraster.js';
import { eilandNaam } from './eilanden.js';
import { kiesTijd, nieuweBeurt, looptNog, isOp, geefBeurt, nieuwste, slotZin, leesBeurt, bewaarBeurt, beurtSleutel } from './beurt.js';
import { aardVan } from './eilandaard.js';
import { PLUGINS, isAan, zetAan, leesKeuzes, startPlugins } from './plugins.js';
export const SPELERS = [['klaus', 'Klaus'], ['oliver', 'Oliver'], ['thomas', 'Thomas']];
const BEHEER = 'thomas', LAND = { '': 'Graniet', kalk: 'Kalk', lei: 'Leisteen', lava: 'Vulkaan', zand: 'Laag land', schuin: 'Schuine lagen' };
const naamVan = id => SPELERS.find(s => s[0] === id)?.[1] ?? 'nog van niemand', landVan = e => eilandNaam(e.split('-')[0]) ?? LAND[e] ?? LAND[e.split('-')[0]] ?? e; /* de vroegere eilanden houden hun oude naam */
const wacht = (p, ms, anders = null) => Promise.race([p, new Promise(r => setTimeout(() => r(anders), ms))]);
const json = t => { try { return JSON.parse(t); } catch { return null; } };

/* basis = sleutel van deze pagina zonder eiland; opslag = localStorage; db = belofte van de databank (of null) */
export function maakSpelers({ basis, opslag, db: dbVraag, nu = () => Date.now() }) {
  const ZIT = 'z' + nu().toString(36) + Math.floor(Math.random() * 1e6).toString(36), SP = basis + ':spel:', BE = basis + ':begins:';
  let db = null, ver = [], van = json(haal(basis + ':van')) || {}, sinds = 0, gezien = 0, nr = null, vrij = true; const bezig = {}, rij = {};
  function haal(k) { try { return opslag.getItem(k); } catch { return null; } }
  const sleutels = () => { try { return Object.keys(opslag); } catch { return []; } };
  const klaar = (async () => { try { db = await dbVraag || null; } catch { db = null; } return db; })();
  let beurten = {}; /* de gekozen speeltijd per speler (beurt.js), van een ander toestel */
  /* oude plaats van het spel: één per eiland, zonder naam. Wordt enkel nog gelezen */
  const oud = () => Object.keys(LAND).concat('schuin-a', 'schuin-b', 'schuin-c').map(e => { const o = json(haal(basis + e)); return o?.R && o.T?.id ? { id: o.T.id, ...o, eiland: e, laatst: o.T.laatst || 0, waar: o.T.stappen?.at(-1)?.naam || '' } : null; }).filter(Boolean);
  const eigen = () => sleutels().filter(k => k.startsWith(SP)).map(k => json(haal(k))).filter(o => o?.R && o.id);
  /* alle spelen, van elk nummer de nieuwste stand. Beelden (schetsen, film) staan enkel op het toestel waar ze gemaakt zijn en gaan mee als dat kan */
  function alle() {
    const M = new Map(); for (const o of [...eigen(), ...oud()]) { const a = M.get(o.id); if (!a || o.laatst > a.laatst) M.set(o.id, o); }
    for (const d of ver) { const a = M.get(d.id); if (!a) M.set(d.id, d); else if (d.laatst > a.laatst + 3000) M.set(d.id, { ...d, S: { ...a.S, ...d.S, film: (a.S?.film || []).filter(f => f.nu < d.R.nu) } }); else a.speler ??= d.speler; }
    return [...M.values()].map(o => ({ ...o, speler: van[o.id] ?? o.speler ?? null })).sort((a, b) => b.laatst - a.laatst);
  }
  const lees = d => { const q = d.data ? { id: d.id, ...d.data() } : d, R = json(q.R), T = json(q.T); return R && T ? { ...q, R, T, S: json(q.S) || {}, eiland: q.eiland ?? '', laatst: q.laatst || 0 } : null; };
  async function ververs() { await klaar; if (!db) return false; try { const [s, v] = await Promise.all([db.collection('spel').get(), db.collection('van').get(), db.collection('beurt').get().then(q => { for (const d of q.docs) beurten[d.id] = d.data(); }, () => {})]); ver = s.docs.map(lees).filter(Boolean); for (const d of v.docs) van[d.id] = d.data().speler; zet(basis + ':van', JSON.stringify(van)); return true; } catch (e) { console.info('databank niet gelezen', e?.message); return false; } }
  function zet(k, v) { try { opslag.setItem(k, v); return true; } catch { return false; } }
  /* vol? dan gaan eerst de beelden van de oudste andere spelen weg, nooit een spel zelf */
  function schrijfHier(o) { const k = SP + o.id, t = JSON.stringify(o); if (zet(k, t)) return true; for (const q of eigen().filter(q => q.id !== o.id && (q.S?.film?.length || q.S?.schetsen)).sort((a, b) => a.laatst - b.laatst)) { zet(SP + q.id, JSON.stringify({ ...q, S: { ...q.S, film: [], schetsen: {} } })); if (zet(k, t)) return true; } return zet(k, JSON.stringify({ ...o, S: { ...o.S, film: [], schetsen: {} } })); }
  /* hoogstens één keer tegelijk per document; wat intussen binnenkomt, vervangt wat nog wachtte */
  async function schrijf(pad, data) { if (!db) return; if (bezig[pad]) { rij[pad] = data; return; } bezig[pad] = true; try { await db.doc(pad).set(data); } catch (e) { console.info('niet in de databank bewaard', e?.message); } bezig[pad] = false; if (rij[pad]) { const d = rij[pad]; delete rij[pad]; await schrijf(pad, d); } }
  const bezet = async id => { try { const s = await db.doc('bezet/' + id).get(); return s.exists ? s.data() : null; } catch { return null; } };
  const K = {
    speler: null, ZIT, klaar, ververs, alle, naamVan, landVan, get db() { return db; }, get nr() { return nr; }, get vrij() { return vrij; }, elders: () => {},
    van: wie => alle().filter(o => o.speler === wie), los: () => alle().filter(o => !o.speler), geef: id => alle().find(o => o.id === id) || null,
    wijs(id, wie) { van[id] = wie; zet(basis + ':van', JSON.stringify(van)); return klaar.then(() => schrijf('van/' + id, { speler: wie, sinds: nu() })); },
    /* dit toestel neemt het spel over. Een ander toestel waar het nog open staat, merkt dat bij zijn volgende bewaarbeurt en stopt met schrijven */
    async neem(o) { nr = o.id; vrij = true; gezien = o.laatst || 0; sinds = nu(); if (!db) { sinds = 0; return; } const b = await bezet(o.id); sinds = Math.max(sinds, (b?.sinds || 0) + 1); await schrijf('bezet/' + o.id, { zit: ZIT, sinds }); },
    /* na het laden: speelde het andere toestel intussen nog even door, dan geldt die laatste stand */
    async nieuwste(id) { const o = K.geef(id); if (!db) return o; try { const s = await db.doc('spel/' + id).get(), d = s.exists && lees(s); if (d) { ver = ver.filter(q => q.id !== id).concat(d); } } catch { /* dan de stand die we al hadden */ } const n = K.geef(id); if (n) gezien = Math.max(gezien, n.laatst); return n; },
    /* o = { R, S, T, waar, eiland, aanleg }. Zonder veilig: in één ruk, voor als de pagina dichtgaat */
    async bewaar(o, ook, haast) {
      if (!vrij) return; const id = o.T.id; if (nr !== id) { nr = id; gezien = 0; sinds = 0; } const laatst = nu(), d = { id, speler: K.speler, laatst, versie: o.versie, waar: o.waar, eiland: o.eiland, ...(o.aanleg ? { aanleg: o.aanleg } : {}) }; schrijfHier({ ...d, R: o.R, S: o.S, T: o.T }); if (!ook || !db) return;
      const { film, schetsen, ...S } = o.S, w = { ...d, R: JSON.stringify(o.R), S: JSON.stringify(S), T: JSON.stringify(o.T) }; delete w.id;
      if (!haast || !sinds) { const b = await bezet(id); if (b && b.zit !== ZIT && b.sinds > (sinds || 0)) { if (sinds || b.sinds > gezien) return stop(); }
        if (!sinds) { try { const s = await db.doc('spel/' + id).get(); if (s.exists && s.data().laatst > gezien + 3000 && gezien) return stop(); } catch { /* niet te lezen: gewoon verder */ } sinds = nu(); schrijf('bezet/' + id, { zit: ZIT, sinds }); } }
      if (!vrij || nr !== id) return; gezien = laatst; schrijf('spel/' + id, w); schrijf('tijd/' + id, { ...o.T, speler: K.speler });
    },
    apart(id) { nr = id; vrij = true; gezien = 0; sinds = 0; },
    beurt: wie => nieuwste(leesBeurt(beurtSleutel(basis, wie)), beurten[wie]), zetBeurt(wie, B, ook = true) { bewaarBeurt(beurtSleutel(basis, wie), B); beurten[wie] = B; return ook ? klaar.then(() => schrijf('beurt/' + wie, { ...B })) : null; },
    /* begin van elk seizoen, om naar terug te gaan als een jaar mislukt */
    begins(id) { return json(haal(BE + id)) || {}; }, zetBegin(id, n, R) { const M = K.begins(id); M[n] = R; for (const k in M) if (+k > n) delete M[k]; if (!zet(BE + id, JSON.stringify(M))) { for (const k of sleutels()) if (k.startsWith(BE) && k !== BE + id && db) try { opslag.removeItem(k); } catch { /* laat staan */ } zet(BE + id, JSON.stringify(M)); } schrijf(`begins/${id}-${n}`, { id, n, R: JSON.stringify(R) }); },
    async haalBegins(id, tot) { if (!db) return; const M = K.begins(id); let bij = false; for (let n = 0; n <= Math.min(tot, 5); n++) if (!M[n]) try { const s = await db.doc(`begins/${id}-${n}`).get(); if (s.exists) { M[n] = json(s.data().R); bij = true; } } catch { return; } if (bij) zet(BE + id, JSON.stringify(M)); },
  };
  function stop() { vrij = false; K.elders(); }
  return K;
}

/* wat een herlaadbeurt moet onthouden, in dit venster: wie speelt, en eenmalig wat er meteen open moet ({ open: id }, { nieuw: 1 } of { kies: 1 } = het raster met de eilanden) */
const SESSIE = 'kasteel-speler', sessie = () => { try { return json(sessionStorage.getItem(SESSIE)) || {}; } catch { return {}; } };
export const onthoud = v => { try { sessionStorage.setItem(SESSIE, JSON.stringify(v)); } catch { /* dan vraagt het spel het opnieuw */ } };

/* welk eiland en welke aanlegplaats de pagina gaat laden */
function zetLand(basis, eiland, aanleg) { const anders = eiland !== window.__eiland; window.__eiland = eiland; window.__sleutel = basis + eiland; if (aanleg) window.__aanleg = aanleg; else if (anders) { let a; try { a = opslag().getItem('eerste-jaar-aanleg-' + eiland) ?? undefined; } catch { /* geen opslag */ } window.__aanleg = a; } try { opslag().setItem('eerste-jaar-eiland', eiland); if (aanleg) opslag().setItem('eerste-jaar-aanleg-' + eiland.split('-')[0], aanleg); } catch { /* geen opslag */ } }
const opslag = () => { try { return window.localStorage; } catch { return null; } };
const wanneer = t => { const d = new Date(t), v = new Date(), dag = q => new Date(q.getFullYear(), q.getMonth(), q.getDate()).getTime(), n = Math.round((dag(v) - dag(d)) / 864e5), uur = `${d.getHours()}.${String(d.getMinutes()).padStart(2, '0')} uur`; return !t ? '' : n === 0 ? `vandaag, ${uur}` : n === 1 ? `gisteren, ${uur}` : d.toLocaleDateString('nl-BE', { day: 'numeric', month: 'long' }); };

/* eerst kiezen, dan de plugins van die speler starten, dan pas laadt het eiland */
export async function kiesSpel() { await kies(); const P = window.__spelers; if (P?.speler) await leesKeuzes(await wacht(P.klaar, 4000)); await startPlugins({ speler: P?.speler, spel: window.__open ?? null, db: P?.db }); }
async function kies() {
  const q = new URLSearchParams(window.__q ?? location.search); if (q.has('test') || window.__begin || !window.__spel) return;
  const basis = window.__sleutel.slice(0, window.__sleutel.length - window.__eiland.length), P = window.__spelers = maakSpelers({ basis, opslag: opslag(), db: (async () => await window.claude?.use?.('db'))() });
  const s = sessie(), kaal = { speler: s.speler }; P.speler = SPELERS.some(x => x[0] === s.speler) ? s.speler : null; onthoud(kaal);
  const lezen = P.ververs(); P.klaar.then(leesKeuzes);
  const open = async o => { await wacht(P.neem(o), 4000); onthoud({ speler: P.speler }); zetLand(basis, o.eiland, o.aanleg); window.__open = o.id; };
  if (P.speler && s.open) { await wacht(lezen, 6000); const o = P.geef(s.open); if (o) return open(o); }
  if (P.speler && (s.nieuw || window.__meteen) && !s.kies) return;
  window.__meteen = false;
  /* de vraag staat over het beeld bij het kampvuur; de balk wacht tot er gekozen is */
  const L = document.getElementById('laden'), v = document.getElementById('voor'), in_ = document.getElementById('voorin'), el = (n, t, k) => { const e = document.createElement(n); if (t) e.textContent = t; if (k) e.className = k; return e; }, knop = (t, doe, k) => { const b = el('button', t, k); b.type = 'button'; b.onclick = doe; return b; };
  L?.classList.add('wacht'); v.classList.add('wie'); v.hidden = false;
  await new Promise(klaar => {
    let scherm = null; const toon = (...e) => in_.replaceChildren(...e.flat().filter(Boolean)), ga = async o => { in_.querySelectorAll('button').forEach(b => { b.disabled = true; }); if (o) { await wacht(lezen, 5000); if (P.speler !== BEHEER && isOp(P.beurt(P.speler))) return mijn(); /* op een ander toestel al opgespeeld */ await open(P.geef(o.id) || o); } else onthoud({ speler: P.speler }); klaar(); };
    const spel = (o, klas) => { const b = knop('', () => ga(o), klas); b.dataset.spel = o.id; b.append(el('b', `${klas === 'groot' ? 'Verder: ' : ''}${o.waar || 'waar je was'}`), el('small', [landVan(o.eiland), wanneer(o.laatst)].filter(Boolean).join(', '))); return b; };
    let zoekt = true; const zoekend = () => zoekt ? el('p', 'Even kijken of er nog spelen op andere toestellen staan.', 'klein') : null;
    function wie() { scherm = wie; const u = el('div', '', 'spelers'); for (const [id, naam] of SPELERS) { const n = P.van(id).length, b = knop('', () => { P.speler = id; onthoud({ speler: id }); mijn(); }); b.dataset.speler = id; b.append(el('b', naam), el('small', n ? n === 1 ? '1 spel' : `${n} spelen` : zoekt ? ' ' : 'nog geen spel')); u.append(b); } toon(el('h1', 'Wie speelt er?'), u); }
    /* een nieuw spel begint met de keuze van het eiland */
    let raster = null; function nieuw() { const nu = window.__eiland; raster?.remove(); raster = maakRaster({ nu, aard: aardVan, terug: () => { raster.remove(); raster = null; v.hidden = false; if (!P.speler) wie(); else mijn(); }, kies: async id => { zetLand(basis, id); await ga(null); raster.remove(); raster = null; } }); v.hidden = true; document.body.append(raster); }
    let alles = false; function mijn() {
      scherm = mijn; const L = P.van(P.speler), los = P.los(), u = el('div', '', 'spelen'), r = el('div', '', 'rij'), Bt = P.beurt(P.speler); if (P.speler !== BEHEER && isOp(Bt)) { r.append(knop('Iemand anders', () => { P.speler = null; onthoud({}); wie(); }, 'groot')); return toon(el('h1', `Tot morgen, ${naamVan(P.speler)}`), el('p', `Je speeltijd voor vandaag is op. ${slotZin(Bt)}`), el('p', 'Je spel is bewaard. Morgen geef je opnieuw in hoe lang je mag spelen.', 'klein'), r); } (alles ? L : L.slice(0, 4)).forEach((o, i) => u.append(spel(o, i ? '' : 'groot'))); if (!alles && L.length > 4) u.append(knop(`Toon ook de ${L.length - 4} oudere`, () => { alles = true; mijn(); }));
      r.append(knop('Iemand anders', () => { P.speler = null; onthoud({}); alles = false; wie(); }), knop('Nieuw spel', nieuw, L.length ? '' : 'groot')); r.lastChild.id = 'nieuwspel';
      const zelf = P.speler === BEHEER; toon(el('h1', `Dag ${naamVan(P.speler)}`), zoekend(), L.length ? u : !zoekt && el('p', 'Je hebt nog geen spel.'), los.length && !zelf ? el('p', los.length === 1 ? 'Er is nog een spel zonder naam. Is het van jou? Vraag Thomas om het aan jou te geven.' : 'Er zijn nog spelen zonder naam. Is er een van jou? Vraag Thomas om het aan jou te geven.', 'klein') : null,
        zelf && P.alle().length ? knop(los.length ? `Van wie is dit? ${los.length} ${los.length === 1 ? 'spel' : 'spelen'} zonder naam` : 'Een spel aan iemand anders geven', wijs) : null, zelf ? SPELERS.filter(([id]) => id !== BEHEER && isOp(P.beurt(id))).map(([id, naam]) => { const b = knop(`${naam} mag vandaag nog eens spelen`, () => { P.zetBeurt(id, geefBeurt(P.beurt(id))); mijn(); }); b.dataset.geef = id; return b; }) : null, zelf && Object.keys(PLUGINS).length ? knop('Extra\'s per speler', extra) : null, r); }
    /* Thomas zet plugins aan of uit per speler. Het geldt vanaf de volgende keer dat die speler een spel opent */
    function extra() { scherm = extra; const u = el('div', '', 'toewijzen'); for (const [naam, L] of Object.entries(PLUGINS)) { const d = el('div'), k = el('div', '', 'keuzes'); d.dataset.plugin = naam; d.append(el('b', L.titel), el('small', 'Aan bij de spelers die gekleurd zijn.')); for (const [id, wie] of SPELERS) { const b = knop(wie, () => { const aan = !isAan(naam, id); zetAan(P.db, naam, id, aan); b.setAttribute('aria-pressed', aan); }); b.setAttribute('aria-pressed', isAan(naam, id)); k.append(b); } d.append(k); u.append(d); }
      const r = el('div', '', 'rij'); r.append(knop('Klaar', mijn, 'groot')); toon(el('h1', 'Extra\'s per speler'), u, r); }
    function wijs() { scherm = wijs; const u = el('div', '', 'toewijzen'), A = P.alle(); for (const o of [...A.filter(o => !o.speler), ...A.filter(o => o.speler)]) { const d = el('div'), k = el('div', '', 'keuzes'), min = Math.round((o.T.totaal ?? 0) / 60); d.dataset.spel = o.id; d.append(el('b', `${o.waar || 'Spel'}, ${landVan(o.eiland)}`), el('small', [`Laatst gespeeld: ${wanneer(o.laatst)}`, min ? `${min} min gespeeld` : 'minder dan 1 min gespeeld'].join('. '))); for (const [id, naam] of SPELERS) { const b = knop(naam, () => { P.wijs(o.id, id); for (const c of k.children) c.setAttribute('aria-pressed', c === b); }); b.setAttribute('aria-pressed', o.speler === id); k.append(b); } d.append(k); u.append(d); }
      const r = el('div', '', 'rij'); r.append(knop('Klaar', mijn, 'groot')); toon(el('h1', 'Van wie is dit spel?'), zoekend(), u, r); }
    (P.speler ? mijn : wie)(); if (P.speler && s.kies) nieuw(); lezen.finally(() => { zoekt = false; if (in_.querySelector('button:disabled')) return; const y = in_.scrollTop; scherm(); in_.scrollTop = y; }); setTimeout(() => { if (zoekt) { zoekt = false; if (!in_.querySelector('button:disabled')) scherm(); } }, 12000);
  });
  /* hoe lang speel je? Eén keer per dag: wie later die dag terugkomt, speelt verder met de tijd die over is */
  if (P.speler) { const B = P.beurt(P.speler); if (!looptNog(B)) { const o = window.__open ? P.geef(window.__open) : null; v.hidden = false; const min = await kiesTijd(in_, { duur: B?.duur, vorige: B?.min || B?.vorige, vrij: P.speler === BEHEER, sz: o && !['aankomst', 'dagmars', 'kiezen'].includes(o.R.fase) ? o.R.sz : null }); P.zetBeurt(P.speler, nieuweBeurt(min, B?.duur)); } else P.zetBeurt(P.speler, B, false); }
  v.hidden = true; v.classList.remove('wie'); L?.classList.remove('wacht'); window.__vanaf = performance.now(); await new Promise(r => { requestAnimationFrame(() => setTimeout(r, 30)); setTimeout(r, 200); }); /* eerst de balk tonen, want tijdens het laden staat het script vast */
}
