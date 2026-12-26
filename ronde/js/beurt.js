// Een speelbeurt: de speler geeft vooraf in hoe lang hij vandaag mag spelen; dat telt af, zonder extra tijd. De beurt eindigt nooit op de minuut, wel op de avond van een seizoen (Thomas, 26-12-2026).
// BEELD   Een fijne lijn rond de seizoensring, zoals een Time Timer: een volle cirkel is altijd 60 minuten, dus een kwart is een kwartier. Ze wordt korter met de echte tijd.
// EINDE   Is er na dit seizoen minder dan een half seizoen over, dan is dit het laatste. Vanaf dan volgt de lijn het seizoen: ze is precies op als het avond wordt.
// VAST    Eén beurt per dag, zonder verlengen (Thomas, 26-12-2026). Wie vroeger stopt, houdt de rest van zijn tijd voor later die dag. Thomas kan iemand nog een beurt geven.
// Zuivere regels; scherm.js en wie.js tonen ze. Zonder gekozen tijd (B = null) verandert er niets aan het spel.
export const VOL = 60, KEUZES = [10, 20, 30, 45, 60], MIN = 10, STAP = 5; // minuten
const GEWOON = 330, HERVAT = 30 * 6e4, PLAN = .3, AANKOMST = 360; // een seizoen duurde gemiddeld 5,5 min echte tijd (16 seizoenen, 24 en 25-12-2026); speling rond middernacht; het plannen telt voor 30 % van een seizoen; aankomst tot kampplek
const klem = (v, a, b) => Math.max(a, Math.min(b, v)), VOORAF = new Set(['aankomst', 'dagmars', 'kiezen']), BEZIG = new Set(['plannen', 'uitvoeren', 'storm']);

const dag = t => new Date(t).toDateString();
/* op = de laatste avond is bereikt; open = Thomas gaf een nieuwe beurt; geen tijd (min = 0) kan enkel bij Thomas */
export const nieuweBeurt = (min, duur = [], nu = Date.now()) => ({ min, s: 0, duur: duur.slice(-3), dag: dag(nu), laatst: nu, seizoen: null, sz: 0, heel: false, laatste: null, op: false, open: false });
const vandaag = (B, nu) => !!B && (B.dag === dag(nu) || nu - B.laatst < HERVAT); // wie over middernacht heen speelt, speelt zijn beurt gewoon uit
export const looptNog = (B, nu = Date.now()) => vandaag(B, nu) && !B.op && !B.open;
export const isOp = (B, nu = Date.now()) => !!B && B.op && !B.open && B.dag === dag(nu);
export const geefBeurt = (B, nu = Date.now()) => ({ ...nieuweBeurt(0, B?.duur, nu), vorige: B?.min || B?.vorige, open: true });
export const nieuwste = (a, b) => !a ? b || null : !b ? a : b.laatst > a.laatst ? b : a; // dit toestel of een ander
export const seizoenDuur = B => { const l = [GEWOON, ...(B?.duur || [])].slice(-3); return l.reduce((a, b) => a + b, 0) / l.length; }; // het eigen tempo van deze speler
/* hoeveel seizoenen passen er ongeveer in, om bij het kiezen te tonen */
export const ongeveer = (min, duur, vanaf0) => Math.max(1, Math.round((min * 60 - (vanaf0 ? AANKOMST : 0)) / seizoenDuur({ duur })));

const ver = (B, R) => R.fase === 'avond' ? 1 : R.fase === 'plannen' ? PLAN * (1 - Math.exp(-B.sz / 120)) : PLAN + (1 - PLAN) * klem(R.t || 0, 0, 1);
const rest = B => B.min * 60 - B.s;
/* d = echte seconden sinds de vorige keer; id = nummer van het spel. Geeft true als dit net het laatste seizoen werd */
export function tikBeurt(B, R, d, id = '', nu = Date.now()) {
  if (!B?.min || B.op) return false; B.laatst = nu; const k = `${id}/${R.nu}`;
  if (R.fase !== 'avond') B.s += d;
  if (BEZIG.has(R.fase)) { if (B.seizoen !== k) { B.seizoen = k; B.sz = 0; B.heel = R.fase === 'plannen'; if (B.laatste && B.laatste.k !== k) B.laatste = null; } B.sz += d; }
  else if (R.fase === 'avond') { if (B.heel && B.seizoen === k) { B.duur = [...B.duur, Math.round(B.sz)].slice(-3); B.heel = false; } if (B.laatste?.k === k) { B.op = true; return false; } }
  if (B.laatste || B.seizoen !== k || !BEZIG.has(R.fase) && R.fase !== 'avond') return false;
  const p = ver(B, R); if (rest(B) >= (1 - p + .5) * seizoenDuur(B)) return false;
  B.laatste = { k, p, lijn: klem(rest(B), 60, VOL * 60) }; if (R.fase === 'avond') { B.op = true; return false; } return true;
}
export const isLaatste = B => !!B?.laatste;
export const moetStoppen = (B, R) => !!B?.op && R.fase === 'avond';
/* lengte van de lijn, in minuten */
export function lijn(B, R) { if (!B?.min || B.op) return 0; if (B.laatste) return B.laatste.lijn * klem((1 - ver(B, R)) / Math.max(.01, 1 - B.laatste.p), 0, 1) / 60; return Math.min(VOL, Math.max(R && VOORAF.has(R.fase) ? 2 : .5, rest(B) / 60)); }
export const boog = (min, r) => { const v = klem(min / VOL, 0, 1); if (v <= .001) return ''; if (v > .999) return `M0 ${-r}A${r} ${r} 0 1 1 -.01 ${-r}`; const a = v * Math.PI * 2; return `M0 ${-r}A${r} ${r} 0 ${v > .5 ? 1 : 0} 1 ${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`; };
export const slotZin = B => { const m = Math.max(1, Math.round(B.s / 60)); return `Je mocht ${B.min} minuten spelen. Het ${m === 1 ? 'werd 1 minuut' : `werden er ${m}`}.`; };

// ---- bewaren: per speler, op dit toestel ----
const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const beurtSleutel = (basis, speler) => `${basis}:beurt:${speler}`;
export const leesBeurt = k => lees(k);
export const bewaarBeurt = (k, B) => { try { localStorage.setItem(k, JSON.stringify(B)); } catch { /* geen opslag: de beurt geldt tot de pagina dichtgaat */ } };

// ---- kiezen op het schip, voor het laden. sz = seizoen waarin het spel staat (null = nieuw spel). Geeft de gekozen minuten ----
export function kiesTijd(doos, { duur = [], sz = null, vorige = null, vrij = false } = {}) {
  const el = (n, t, k) => { const e = document.createElement(n); if (t) e.textContent = t; if (k) e.className = k; return e; };
  return new Promise(klaar => {
    const h = el('h1', 'Hoe lang mag je vandaag spelen?'), u = el('div', '', 'tijdkeuze'), S = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), rij = el('div', '', 'tijden'), zin = el('p', '', 'klein'), weg = el('button', 'Vertrek', 'groot'), voet = el('div', '', 'rij'); let min = null;
    S.setAttribute('viewBox', '-60 -60 120 120'); S.setAttribute('role', 'slider'); S.setAttribute('aria-label', 'Speeltijd in minuten'); S.setAttribute('aria-valuemin', MIN); S.setAttribute('aria-valuemax', VOL); S.setAttribute('tabindex', '0'); weg.type = 'button'; weg.id = 'vertrek'; weg.disabled = true; if (vrij) { const b = el('button', 'Zonder tijd'); b.type = 'button'; b.onclick = () => klaar(0); voet.append(b); } voet.append(weg);
    const punt = (a, r) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`; let vast = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; vast += `<path d="M${punt(a, 52.5)}L${punt(a, i % 3 ? 55 : 57.5)}" stroke="#8a8371" stroke-width="1.2"/>`; } for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .05; vast += `<path d="M${punt(a, 36)}A36 36 0 0 1 ${punt(a + .947, 36)}" fill="none" stroke="${sz != null && i < sz ? '#a09a8c' : '#d8d0bd'}" stroke-width="7"/>`; }
    function toon() { S.innerHTML = `${vast}<circle r="48" fill="none" stroke="#e4dccb" stroke-width="5"/><path d="${boog(min || 0, 48)}" fill="none" stroke="#d9971c" stroke-width="5"/>${min ? `<circle cx="${(Math.sin(min / VOL * Math.PI * 2) * 48).toFixed(2)}" cy="${(-Math.cos(min / VOL * Math.PI * 2) * 48).toFixed(2)}" r="5.5" fill="#d9971c" stroke="#fff" stroke-width="2"/>` : ''}<text y="${min ? 5 : 4}" text-anchor="middle" font-size="${min ? 22 : 11}" font-weight="600" fill="#2b2a28">${min || 'hoeveel?'}</text>${min ? '<text y="17" text-anchor="middle" font-size="9" fill="#5b574e">minuten</text>' : ''}`; if (min) { S.setAttribute('aria-valuenow', min); const n = ongeveer(min, duur, sz == null); zin.textContent = `Dat ${n === 1 ? 'is ongeveer 1 seizoen' : `zijn ongeveer ${n} seizoenen`}. Je stopt altijd op het einde van een seizoen.`; } else zin.textContent = vorige ? `Vorige keer was het ${vorige} minuten.` : 'Tik op een tijd, of sleep over de cirkel.'; weg.disabled = !min; for (const b of rij.children) b.setAttribute('aria-pressed', +b.dataset.min === min); }
    const zet = v => { min = klem(Math.round(v / STAP) * STAP, MIN, VOL); toon(); }, wijs = e => { const q = S.getBoundingClientRect(), x = e.clientX - q.left - q.width / 2, y = e.clientY - q.top - q.height / 2; let v = Math.atan2(x, -y) / Math.PI / 2 * VOL; if (v < 0) v += VOL; if (min && Math.abs(v - min) > VOL / 2) v = min > VOL / 2 ? VOL : MIN; /* over de top slepen springt niet van lang naar kort */ zet(v); };
    let sleept = false; S.addEventListener('pointerdown', e => { sleept = true; min = null; S.setPointerCapture(e.pointerId); wijs(e); e.preventDefault(); }); S.addEventListener('pointermove', e => { if (sleept) wijs(e); }); for (const n of ['pointerup', 'pointercancel']) S.addEventListener(n, () => { sleept = false; }); S.addEventListener('keydown', e => { const d = /Right|Up/.test(e.key) ? STAP : /Left|Down/.test(e.key) ? -STAP : 0; if (d) { e.preventDefault(); zet((min || MIN - d) + d); } });
    for (const m of KEUZES) { const b = el('button', `${m}`); b.type = 'button'; b.dataset.min = m; b.setAttribute('aria-label', `${m} minuten`); b.onclick = () => zet(m); rij.append(b); } weg.onclick = () => klaar(min); u.append(S, rij, zin); toon(); doos.replaceChildren(h, u, voet);
  });
}
