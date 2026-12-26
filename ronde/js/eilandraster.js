/* Kies een eiland: een raster met de acht eilanden in vogelvlucht. Tik je er een aan, dan staan de uitleg, de geologie en een doorsnede ernaast (op een telefoon eronder, als blad).
   maakRaster({ kies(id), terug(), nu, aard }) geeft het element. aard(id) geeft { voordeel, nadeel } uit de spelregels; zonder aard staat er niets over. Alles wat een eiland is, staat in eilanden.js. */
import { EILANDEN, PAKKET } from './eilanden.js';
const BEELD = id => `./ronde/beeld/eiland/${id}.jpg`;
const el = (n, k, t) => { const e = document.createElement(n); if (k) e.className = k; if (t) e.textContent = t; return e; };
const knop = (t, k, doe) => { const b = el('button', k, t); b.type = 'button'; b.onclick = doe; return b; };

export function maakRaster({ kies, terug, aard, nu = 'schuin' }) {
  const doos = el('div', 'eilandraster'), kop = el('header'), rooster = el('div', 'er-rooster'), blad = el('section', 'er-blad'), K = {}; let gekozen = null;
  const tel = el('div'); tel.append(el('h1', '', 'Kies een eiland'), el('p', '', 'Tik op een eiland om te lezen hoe het er is.')); kop.append(tel); if (terug) kop.append(knop('Terug', 'er-terug', terug));
  rooster.setAttribute('role', 'group'); rooster.setAttribute('aria-label', 'Acht eilanden'); blad.setAttribute('aria-live', 'polite');
  for (const e of EILANDEN) { const b = K[e.id] = knop('', 'er-kaart', () => toon(e, true)), i = el('img'), t = el('span'); b.dataset.eiland = e.id; i.src = BEELD(e.id); i.alt = `${e.naam} van boven gezien`; i.width = 900; i.height = 1000; t.append(el('b', '', e.naam), el('i', '', e.steen), el('small', '', e.kort)); b.append(i, t); rooster.append(b); }
  const dicht = () => { doos.classList.remove('open'); K[gekozen?.id]?.focus({ preventScroll: true }); };
  function toon(e, open) {
    gekozen = e; for (const id in K) K[id].setAttribute('aria-pressed', id === e.id); doos.classList.toggle('open', !!open);
    const i = el('img'), tekst = el('div', 'er-tekst'), cv = el('canvas'), ga = knop(`Naar ${e.naam}`, 'groot', () => { ga.disabled = true; kies(e.id); }), x = knop('Sluit', 'er-dicht', dicht), voet = el('div', 'er-voet'); i.src = BEELD(e.id); i.alt = ''; ga.id = 'eilandkies';
    const h = el('h2', '', e.naam); h.append(el('small', '', e.soort)); tekst.append(h, el('p', '', e.uitleg));
    const q = aard?.(e.id); if (q?.voordeel || q?.nadeel) { const u = el('ul'); if (q.voordeel) u.append(el('li', 'plus', q.voordeel)); if (q.nadeel) u.append(el('li', 'min', q.nadeel)); tekst.append(u); }
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `Doorsnede van ${e.naam}: ${e.steen}`); tekst.append(el('h3', '', `De grond: ${e.steen.toLowerCase()}`), cv, el('p', '', e.geologie), el('p', 'er-noot', `De doorsneden hebben allemaal dezelfde schaal. De hoogte is drie keer vergroot. ${e.woord[0].toUpperCase()}${e.woord.slice(1)}.`)); voet.append(x, ga); blad.replaceChildren(i, tekst, voet); tekst.scrollTop = 0; requestAnimationFrame(() => tekenSnede(cv, e));
    if (open && getComputedStyle(blad).position === 'fixed') ga.focus({ preventScroll: true });
  }
  doos.addEventListener('keydown', e => { if (e.key === 'Escape' && doos.classList.contains('open')) dicht(); });
  doos.addEventListener('click', e => { if (e.target === doos) dicht(); }); /* tik naast het blad */
  const maat = new ResizeObserver(() => { const cv = blad.querySelector('canvas'); if (cv && gekozen) tekenSnede(cv, gekozen); }); maat.observe(blad);
  doos.append(kop, rooster, blad); toon(EILANDEN.find(e => e.id === nu) ?? EILANDEN[1], false); return doos;
}

/* ---- de doorsnede ---- */
const LUCHT = '#d3e0e4', ZEE = '#6f9fb5', NAT = '#2378b0';
function tekenSnede(cv, e) {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio); if (!w) return; cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'); g.scale(d, d);
  const { van, stap, h: P } = e.snede, tot = van + (P.length - 1) * stap, mid = (van + tot) / 2, s = w / 1080, sy = Math.min(s * 3, (h - 40) / 137), nul = h - 22, px = x => w / 2 + (x - mid) * s, py = y => nul - y * sy, X = x => (x - w / 2) / s + mid;
  const op = x => { const u = Math.max(0, Math.min(P.length - 1.001, (x - van) / stap)), i = u | 0; return x < van || x > tot ? -8 : P[i] + (P[i + 1] - P[i]) * (u - i); }, toeval = i => { const a = Math.sin(i * 12.9898) * 43758.5; return a - Math.floor(a); };
  g.fillStyle = LUCHT; g.fillRect(0, 0, w, h); g.fillStyle = ZEE; g.fillRect(0, nul, w, h);
  const omtrek = () => { g.beginPath(); g.moveTo(0, h); for (let q = 0; q <= w; q += 2) g.lineTo(q, py(op(X(q)))); g.lineTo(w, h); g.closePath(); }, band = (a, b, k) => { g.beginPath(); for (let q = 0; q <= w; q += 3) g.lineTo(q, py(a(X(q)))); for (let q = w; q >= 0; q -= 3) g.lineTo(q, py(b(X(q)))); g.closePath(); g.fillStyle = k; g.fill(); }, lijn = (f, k, b = 1) => { g.beginPath(); for (let q = 0; q <= w; q += 3) g.lineTo(q, py(f(X(q)))); g.strokeStyle = k; g.lineWidth = b; g.stroke(); };
  const korrel = (n, k, m) => { g.fillStyle = k; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(toeval(i + m * 97) * w, toeval(i * 3.7 + 11 + m * 31) * h, m, 0, 7); g.fill(); } }, streep = (hoek, af, k, b = 1) => { g.strokeStyle = k; g.lineWidth = b; const t = Math.tan(hoek); for (let q = -h * 3; q < w + h * 3; q += af) { g.beginPath(); g.moveTo(q, h); g.lineTo(q + h / t, 0); g.stroke(); } };
  const vlak = x => { const u = Math.max(0, Math.min(PAKKET.length - 1.001, (x + 650) / 50)), i = u | 0; return PAKKET[i] + (PAKKET[i + 1] - PAKKET[i]) * (u - i); }, diep = () => -40;
  g.save(); omtrek(); g.clip();
  ({
    dalen() { g.fillStyle = '#c9a596'; g.fillRect(0, 0, w, h); korrel(500, '#8d6f66', .9); korrel(420, '#efdfd6', 1.1); },
    schuin() { g.fillStyle = '#b9ab8c'; g.fillRect(0, 0, w, h); band(() => 200, x => vlak(x) - 16, '#e9dfc4'); band(x => vlak(x) - 16, x => vlak(x) - 31, '#7f8a88'); band(x => vlak(x) - 31, x => vlak(x) - 42, '#dccfae'); for (const o of [-5, -10, -35, -39]) lijn(x => vlak(x) + o, '#b7a77f', .7); lijn(x => vlak(x) - 15.4, NAT, 2.2); },
    vulkaan() { g.fillStyle = '#514846'; g.fillRect(0, 0, w, h); for (let i = 1; i < 9; i++) lijn(x => op(x) - i * 13 - 3 * Math.sin(x * .02 + i * 2), i % 3 ? '#3a3332' : '#8a4b38', i % 3 ? 1.2 : 2); korrel(260, '#2b2627', 1.2); band(x => 7 - ((x - mid) / 170) ** 2, diep, '#4f8fb4c0'); },
    leirug() { g.fillStyle = '#7c868c'; g.fillRect(0, 0, w, h); streep(1.05, 5, '#59636a', 1.1); streep(1.05, 23, '#a3abae', 1.6); },
    kommen() { g.fillStyle = '#e4dbc3'; g.fillRect(0, 0, w, h); for (let y = -12; y < 44; y += 6) lijn(() => y, '#c3b691', .8); g.fillStyle = '#7f745a'; for (const [x, y, a, b] of [[-190, 5, 46, 3], [-60, 9, 30, 4], [160, 7, 52, 3], [20, 15, 15, 3.4]]) { g.beginPath(); g.ellipse(px(x), py(y), a * s, b * sy, 0, 0, 7); g.fill(); } g.strokeStyle = '#7f745a'; g.lineWidth = 1.4; for (const [x, y] of [[-240, 6], [150, 8]]) { g.beginPath(); g.moveTo(px(x), py(op(x))); g.lineTo(px(x + 7), py((op(x) + y) / 2)); g.lineTo(px(x + 2), py(y)); g.stroke(); } band(() => 3, diep, '#5a9bc28c'); },
    ruggen() { g.fillStyle = '#c69a63'; g.fillRect(0, 0, w, h); streep(.5, 13, '#a87b48', 1); for (const [a, b] of [[-420, -262], [-20, 128], [215, 330]]) { g.fillStyle = '#8f8a6c'; g.beginPath(); g.moveTo(px(a), py(op(a)) - 2); g.lineTo(px(b), py(op(b)) - 2); g.lineTo(px(b) - 62, h); g.lineTo(px(a) - 62, h); g.fill(); } },
    duinen() { g.fillStyle = '#a58f70'; g.fillRect(0, 0, w, h); for (const y of [-6, -1, 4, 9, 14]) lijn(x => y + 1.4 * Math.sin(x * .013 + y), '#8b7658', .8); band(() => 200, x => x < -290 ? 3 - (x + 290) * -.004 : x > 90 && x < 330 ? 6.5 : op(x) - .4, '#ecd9a6'); for (const [a, b, y] of [[-490, -290, 3.4], [92, 328, 7]]) { g.beginPath(); g.moveTo(px(a), py(y)); g.lineTo(px(b), py(y)); g.strokeStyle = NAT; g.lineWidth = 1.8; g.stroke(); } },
    krater() { g.fillStyle = '#cdb07f'; g.fillRect(0, 0, w, h); for (let i = 1; i < 9; i++) { const o = i * 5; lijn(x => (x < mid ? 30 - Math.abs(x - van - 190) * .15 : 46 - Math.abs(x - tot + 140) * .17) - o + 5, i % 3 ? '#a98a58' : '#5e5146', i % 3 ? 1 : 1.8); } korrel(120, '#5e5146', 1); },
  })[e.id]?.(); g.restore();
  g.beginPath(); let pen = false; for (let q = 0; q <= w; q += 2) { const y = op(X(q)); if (y > .4) { pen ? g.lineTo(q, py(y)) : g.moveTo(q, py(y)); pen = true; } else pen = false; } g.strokeStyle = '#6b8a45'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.stroke();
  const tekst = (t, x, y, k = '#24313a') => { g.font = '600 14px "Barlow Semi Condensed",sans-serif'; g.textAlign = 'center'; const b = g.measureText(t).width / 2 + 4, q = Math.max(b, Math.min(w - b, px(x))); g.lineWidth = 3.5; g.strokeStyle = '#ffffffd8'; g.lineJoin = 'round'; g.strokeText(t, q, y); g.fillStyle = k; g.fillText(t, q, y); }, boven = (t, x, k) => tekst(t, x, py(Math.max(...[-60, -30, 0, 30, 60].map(o => op(x + o)))) - 7, k), stip = x => { g.beginPath(); g.arc(px(x), py(op(x)), 4, 0, 7); g.fillStyle = NAT; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.stroke(); };
  ({
    dalen() { stip(-400); boven('beek', -400, NAT); tekst('graniet', 60, py(14)); },
    schuin() { for (let x = van; x < tot; x += 4) if (op(x) < vlak(x) - 16 && op(x + 4) >= vlak(x + 4) - 16 && op(x) > 1) { stip(x); boven('bron', x - 40, NAT); break; } boven('kalk', 40); tekst('klei', -170, py(vlak(-170) - 26) + 2); },
    vulkaan() { tekst('lava en as', mid + 40, py(52)); tekst('zoet water', mid, py(1) + 3, NAT); },
    leirug() { tekst('platen leisteen', mid, py(10)); },
    kommen() { boven('kom', -230); boven('kom', 150); tekst('gang', -90, py(15)); stip(van + 38); tekst('bron', van + 10, py(9), NAT); tekst('kalk', 60, py(19)); },
    ruggen() { boven('harde laag', -150); boven('hard', 180); tekst('zacht', 60, nul + 15); boven('moeras', -350, NAT); },
    duinen() { boven('duin', -400); boven('klei', -160); boven('zand', 220); },
    krater() { boven('rand', van + 190); boven('rand', tot - 140); tekst('baai', mid, nul + 15, '#1d5b80'); },
  })[e.id]?.();
}
