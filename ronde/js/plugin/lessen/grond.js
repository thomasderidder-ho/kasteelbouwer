// Les "grond in je hand" (doc "Lessen in het spel: jaar 1 en volgorde"). Het kind van de bouwers vroeg waarom de ene grond plakt en de andere niet.
// Je wrijft met je vinger heen en weer over een handvol grond. Ze doet wat echte grond doet (de handproef die bouwers en boeren gebruiken):
//   zand valt uiteen in korrels, leem wordt een bal maar barst als je er een worstje van rolt, klei rolt dun en glad en buigt tot een ring.
// Daarna kies je de grond voor de hutwanden (vanaf de Zaaitijd). De oudste speler mengt klei met zand en stro tot een proefblokje houdt, zonder getal.
// Op een kalkeiland giet een kind zure wijn op een steen: kalksteen bruist. De keuze verandert niets aan het spel zelf: een plugin schrijft nooit in de stand.
import { grondVan } from './regels.js';
import { maakKaart, wacht } from './kaart.js';

const W = 300, H = 220, SOORT = ['zand', 'leem', 'klei'], NAAM = { zand: 'Zand', leem: 'Leem', klei: 'Klei' };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const hex = (c, f) => { const n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, k = v => Math.round(klem(f > 0 ? v + (255 - v) * f : v * (1 + f), 0, 255)); return `rgb(${k(r)},${k(g)},${k(b)})`; };
/* vast toeval per soort, zodat korrels en barsten elke keer even liggen */
const rnd = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, ((s ^ s >>> 7) >>> 0) / 4294967296));

function maakDoek() {
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1); c.width = W * d; c.height = H * d; c.style.width = W + 'px'; c.style.height = H + 'px'; c.style.maxWidth = '100%'; c.style.height = 'auto'; c.style.aspectRatio = `${W}/${H}`;
  const g = c.getContext('2d'); g.scale(d, d); return { c, g };
}
/* de hand, van boven gezien, pols onderaan. Vingers achter de grond */
function hand(g) {
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#4b3d31'); bg.addColorStop(1, '#3a2f26'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const huid = g.createRadialGradient(150, 150, 20, 150, 150, 150); huid.addColorStop(0, '#e2b293'); huid.addColorStop(1, '#c58a6c'); g.fillStyle = huid;
  for (const [x, top, b] of [[104, 34, 21], [132, 18, 22], [162, 20, 22], [189, 40, 19]]) { g.beginPath(); g.roundRect(x - b / 2, top, b, 130 - top, b / 2); g.fill(); }
  g.beginPath(); g.moveTo(58, 150); g.quadraticCurveTo(40, 112, 62, 96); g.quadraticCurveTo(76, 90, 84, 112); g.lineTo(92, 140); g.fill(); // duim
  g.beginPath(); g.ellipse(148, 150, 76, 62, 0, 0, Math.PI * 2); g.fill(); g.fillRect(100, 170, 98, 60);
  g.strokeStyle = 'rgba(120,70,50,.35)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(98, 128); g.quadraticCurveTo(150, 112, 200, 124); g.moveTo(96, 150); g.quadraticCurveTo(140, 140, 178, 176); g.moveTo(120, 190); g.quadraticCurveTo(110, 160, 112, 132); g.stroke();
}
const CX = 150, CY = 140;
/* een worst langs punten P, met schaduw, kleur en glans */
function worst(g, P, dik, kleur, glans) {
  const pad = () => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
  g.lineCap = g.lineJoin = 'round'; pad(); g.strokeStyle = 'rgba(40,25,15,.35)'; g.lineWidth = dik + 3; g.save(); g.translate(1.5, 3); g.stroke(); g.restore();
  pad(); g.strokeStyle = hex(kleur, -.18); g.lineWidth = dik; g.stroke(); pad(); g.strokeStyle = kleur; g.lineWidth = dik * .72; g.save(); g.translate(0, -dik * .1); g.stroke(); g.restore();
  pad(); g.strokeStyle = hex(kleur, glans ? .45 : .18); g.lineWidth = Math.max(1.2, dik * (glans ? .2 : .14)); g.save(); g.translate(0, -dik * .26); g.globalAlpha = glans ? .9 : .5; g.stroke(); g.restore();
}
const recht = (len, cx = CX, cy = CY) => Array.from({ length: 24 }, (_, i) => [cx - len / 2 + len * i / 23, cy]);
/* gebogen: q 0 = recht, 1 = gesloten ring (naar boven open) */
function boog(len, q) { if (q < .02) return recht(len); const th = Math.PI * 2 * Math.min(q, .985), R = len / th; return Array.from({ length: 48 }, (_, i) => { const f = -th / 2 + th * i / 47; return [CX + R * Math.sin(f), CY + R * (1 - Math.cos(th / 2)) / 2 - R * (1 - Math.cos(f))]; }); } // het midden blijft op zijn plaats
function bal(g, r, kleur, korrel, ry = r) {
  g.fillStyle = 'rgba(40,25,15,.35)'; g.beginPath(); g.ellipse(CX + 2, CY + ry * .55, r * 1.05, ry * .45, 0, 0, Math.PI * 2); g.fill();
  const z = g.createRadialGradient(CX - r * .35, CY - ry * .45, r * .1, CX, CY, r * 1.1); z.addColorStop(0, hex(kleur, .22)); z.addColorStop(1, hex(kleur, -.25)); g.fillStyle = z; g.beginPath(); g.ellipse(CX, CY, r, ry, 0, 0, Math.PI * 2); g.fill();
  if (korrel) { const R = rnd(7); for (let i = 0; i < r * 5; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r * .95; g.fillStyle = R() < .5 ? hex(kleur, .3) : hex(kleur, -.35); g.fillRect(CX + Math.cos(a) * d, CY + Math.sin(a) * d * ry / r, 1.3, 1.3); } }
}

/* één handvol: p = hoe ver gerold (0..1), q = hoe ver gebogen (enkel klei) */
function teken(g, s, kleur, p, q, korrels) {
  hand(g);
  if (s === 'zand') { // zakt uit elkaar: de bol wordt een plat hoopje, korrels rollen over de hand
    for (const k of korrels) { g.fillStyle = k.c; g.fillRect(k.x, k.y, k.r, k.r); }
    bal(g, mix(26, 40, p), kleur, true, mix(24, 9, p)); return;
  }
  if (s === 'leem') {
    if (p < .3) return bal(g, mix(28, 24, p / .3), kleur, false);
    const t = klem((p - .3) / .7), len = mix(44, 150, t), dik = mix(24, 12, t), barst = [.22, .5, .76, .38, .63].slice(0, Math.floor(klem((p - .55) / .4) * 5.99));
    if (p < .97) { const P = recht(len); worst(g, P, dik, kleur, false); const R = rnd(11);
      g.strokeStyle = 'rgba(45,28,16,.85)'; g.lineWidth = 1.3; for (const b of barst) { const x = CX - len / 2 + len * b; g.beginPath(); g.moveTo(x, CY - dik / 2); for (let k = 1; k <= 4; k++) g.lineTo(x + (R() - .5) * 4, CY - dik / 2 + dik * .22 * k); g.stroke(); }
      return; }
    // gebroken: stukken met een gaatje ertussen en wat kruimels
    const knip = [0, .22, .5, .76, 1], R = rnd(5);
    for (let i = 0; i < 4; i++) { const a = CX - len / 2 + len * knip[i] + i * 6 - 9, b = CX - len / 2 + len * knip[i + 1] + i * 6 - 9 - 3, dy = (R() - .5) * 6; worst(g, [[a + dik / 2, CY + dy], [b - dik / 2, CY + dy + (R() - .5) * 3]], dik, kleur, false); }
    for (let i = 0; i < 14; i++) { g.fillStyle = hex(kleur, -.1); g.beginPath(); g.arc(CX - 70 + R() * 140, CY + 10 + R() * 14, .8 + R() * 1.6, 0, 7); g.fill(); }
    return;
  }
  // klei
  if (p < .3) return bal(g, mix(28, 24, p / .3), kleur, false);
  const t = klem((p - .3) / .7), len = mix(44, 175, t), dik = mix(24, 9, t); worst(g, boog(len, q), dik, kleur, true);
}

/* c = { niveau, eiland, sz, ouder, kind } → { gedaan: [...], keuze, mengsel } */
export async function grondLes(c) {
  const K = maakKaart(), E = grondVan(c.eiland), oud = c.niveau === 'oud', D = maakDoek(); K.beeld.append(D.c);
  const hoop = document.createElement('div'); hoop.className = 'hoopjes'; K.beeld.append(hoop);
  const st = Object.fromEntries(SOORT.map(s => [s, { p: 0, q: 0, klaar: false, korrels: [] }])); let nu = 'zand', klaarBelofte = null, gestopt = false;
  const knop = {}; for (const s of SOORT) { const b = document.createElement('button'), i = document.createElement('i'); i.style.background = E.kleur[s]; b.append(i, NAAM[s]); b.onclick = () => kies(s); knop[s] = b; hoop.append(b); }
  const kies = s => { nu = s; for (const q of SOORT) knop[q].classList.toggle('lnu', q === s); teken(D.g, s, E.kleur[s], st[s].p, st[s].q, st[s].korrels); };
  kies('zand');
  K.zeg(c.kind, 'Waarom plakt deze grond en die niet?'); await wacht(900);
  K.zeg(c.ouder, 'Neem wat in je hand. Wrijf met je vinger heen en weer.');
  K.knoppen([['Nu niet meer', () => { gestopt = true; K.sluit(); klaarBelofte?.(); }]]);

  const ZIN = { zand: 'Zand valt uit elkaar. Daar bouw je geen muur mee.', leem: 'Leem wordt een bal, maar barst als je hem dun rolt. In een wand houdt hij goed.', klei: oud ? 'Klei rol je dun en glad, en hij buigt zonder breken. Maar als hij droogt, krimpt hij en barst hij.' : 'Klei rol je dun en glad. Maar als hij droogt, barst hij.' };
  let vorige = null; const R = rnd(3);
  const wrijf = d => {
    const S = st[nu]; if (S.klaar && !(nu === 'klei' && S.q < 1)) return;
    if (nu === 'klei' && S.p >= 1) S.q = klem(S.q + d / 650); else S.p = klem(S.p + d / 950);
    if (nu === 'zand') for (let i = 0; i < d / 6; i++) { const a = R() * 6.283, r = 30 + R() * 55; S.korrels.push({ x: CX + Math.cos(a) * r, y: CY + 6 + Math.sin(a) * r * .45, r: 1 + R() * 1.4, c: hex(E.kleur.zand, (R() - .5) * .6) }); if (S.korrels.length > 900) S.korrels.shift(); }
    teken(D.g, nu, E.kleur[nu], S.p, S.q, S.korrels);
    const af = nu === 'klei' ? S.q >= 1 : S.p >= 1;
    if (S.p >= 1 && nu === 'klei' && !S.zei) { S.zei = true; K.zeg(c.ouder, 'Mooi dun. Buig hem nu tot een ring.'); }
    if (af && !S.klaar) { S.klaar = true; knop[nu].classList.add('gedaan'); K.zeg(c.ouder, ZIN[nu]); if (nu === 'leem') setTimeout(() => K.open && K.zeg(c.ouder, E.leem), 2600); const over = SOORT.filter(s => !st[s].klaar); if (over.length) setTimeout(() => K.open && kies(over[0]), 1800); else klaarBelofte?.(); }
  };
  D.c.onpointerdown = e => { vorige = [e.clientX, e.clientY]; D.c.setPointerCapture(e.pointerId); };
  D.c.onpointermove = e => { if (!vorige) return; const dx = e.clientX - vorige[0], dy = e.clientY - vorige[1]; vorige = [e.clientX, e.clientY]; wrijf(Math.abs(dx) + Math.abs(dy) * .4); };
  D.c.onpointerup = D.c.onpointercancel = () => { vorige = null; };
  await new Promise(ja => { klaarBelofte = ja; });
  const uit = { gedaan: SOORT.filter(s => st[s].klaar) }; D.c.onpointerdown = D.c.onpointermove = null;
  if (gestopt || !K.open) return { ...uit, gestopt: true };
  await wacht(2400);

  // de keuze voor de hutwanden (vanaf de Zaaitijd); eerder: onthouden voor later
  if (c.sz < 3) { K.zeg(c.ouder, 'Dat onthouden we voor de hutten, na de zomer.'); return klaar(K, uit); }
  const weinigLeem = /schaars/.test(E.leem);
  hoop.remove(); K.leeg(); K.zeg(c.ouder, 'Welke grond nemen we voor de wanden van de hut?');
  let keuze = await kiesUit(K, [['Zand', 'zand'], ['Leem', 'leem'], ['Klei', 'klei']]);
  if (keuze === 'zand') { K.zeg(c.ouder, 'Zand blijft niet plakken. Wat dan?'); keuze = await kiesUit(K, [['Leem', 'leem'], ['Klei', 'klei']]); }
  uit.keuze = keuze;
  if (keuze === 'leem' && !weinigLeem) { K.zeg(c.ouder, 'Goed. Leem houdt, en barst niet als hij droogt.'); }
  else {
    uit.gemengd = true;
    K.zeg(c.ouder, keuze === 'leem' ? 'Er is hier te weinig leem. We mengen klei met zand en stro.' : 'Klei alleen barst. Met zand en stro erbij houdt hij.');
    if (oud) uit.mengsel = await meng(K, D, E, c);
    else { await wacht(2200); K.zeg(c.kind, 'Ik haal stro!'); }
  }
  await wacht(2000);
  if (oud && E.kalk) await kalk(K, D, c);
  K.zeg(c.ouder, 'Ik weet nu welke grond waarvoor dient. Voortaan kies ik zelf.');
  return klaar(K, uit);
}
const klaar = (K, uit) => new Promise(ja => K.knoppen([['Klaar', () => { K.sluit(); ja(uit); }, true]]));
const kiesUit = (K, L) => new Promise(ja => K.knoppen(L.map(([w, v]) => [w, () => ja(v)])));

/* mengen (oudste speler): hoeveel zand en stro bij de klei? Een proefblokje droogt en barst, brokkelt of houdt. Geen getal in beeld */
async function meng(K, D, E, c) {
  const rij = K.onder(document.createElement('label')); rij.className = 'schuif'; const s = document.createElement('input'); s.type = 'range'; s.min = 0; s.max = 100; s.value = 15; rij.append('veel klei', s, 'veel zand en stro');
  const blok = (m, droog, uit) => { const g = D.g; hand(g); const kl = hex(E.kleur.klei, mix(0, .12, m) + droog * .18), x = CX - 46, y = CY - 26; g.fillStyle = 'rgba(40,25,15,.35)'; g.fillRect(x + 4, y + 6, 92, 56);
    g.fillStyle = kl; g.fillRect(x, y, 92, 52); g.fillStyle = hex(E.kleur.klei, .25 + droog * .1); g.fillRect(x, y, 92, 6);
    const R = rnd(9); g.strokeStyle = '#d9c27a'; g.lineWidth = 1; for (let i = 0; i < m * 40; i++) { const a = x + 4 + R() * 84, b = y + 8 + R() * 40, h = R() * 3; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 6 * Math.cos(h), b + 6 * Math.sin(h)); g.stroke(); } // stro
    if (uit === 'barst') { g.strokeStyle = 'rgba(40,24,14,.9)'; g.lineWidth = 1.6; for (const [a, b] of [[20, 0], [55, 0], [74, 52]]) { g.beginPath(); g.moveTo(x + a, y + b); for (let k = 1; k < 6; k++) g.lineTo(x + a + (R() - .5) * 10, y + b + (b ? -1 : 1) * k * 7); g.stroke(); } }
    if (uit === 'brokkel') { g.fillStyle = '#3a2f26'; for (const [a, b, r] of [[0, 0, 12], [92, 0, 10], [0, 52, 9], [92, 52, 13], [40, 52, 6]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill(); } for (let i = 0; i < 20; i++) { g.fillStyle = kl; g.fillRect(x - 20 + R() * 132, y + 58 + R() * 14, 2, 2); } } };
  blok(.15, 0); s.oninput = () => blok(s.value / 100, 0);
  K.zeg(c.ouder, 'Hoeveel zand en stro doen we erbij? Maak een proefblokje.');
  for (let poging = 1; ; poging++) {
    await new Promise(ja => K.knoppen([['Maak een proefblokje', ja, true]]));
    s.disabled = true; const m = s.value / 100; for (let t = 0; t <= 1; t += .05) { blok(m, t); await wacht(60); }
    const uit = m < .32 ? 'barst' : m > .7 ? 'brokkel' : 'houdt'; blok(m, 1, uit); s.disabled = false;
    if (uit === 'houdt') { K.zeg(c.ouder, 'Die houdt. Zo mengen we het.'); rij.remove(); K.knoppen([]); return { pogingen: poging, deel: Math.round(m * 100) }; }
    K.zeg(c.ouder, uit === 'barst' ? 'Te veel klei: hij krimpt en barst.' : 'Te veel zand: hij brokkelt.');
    if (poging >= 4) { K.zeg(c.ouder, 'Ik doe het wel eens voor. Kijk.'); s.value = 50; blok(.5, 1, 'houdt'); rij.remove(); await wacht(1800); return { pogingen: poging, voorgedaan: true }; }
  }
}

/* kalk (oudste speler, op een kalkeiland): zure wijn op twee stenen. Kalksteen bruist, de kiezel van het strand niet */
async function kalk(K, D, c) {
  const g = D.g, bel = []; let tijd = 0, op = { a: false, b: false }, loopt = true;
  const steen = (x, y, kleur, rand) => { g.fillStyle = 'rgba(30,20,12,.4)'; g.beginPath(); g.ellipse(x + 3, y + 16, 40, 12, 0, 0, 7); g.fill(); g.fillStyle = kleur; g.beginPath(); rand.forEach(([a, b], i) => i ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b)); g.closePath(); g.fill(); };
  const KALK = [[-38, 6], [-30, -18], [-6, -26], [24, -20], [38, 0], [30, 16], [-8, 20], [-32, 16]], KIES = [[-30, 4], [-24, -14], [0, -20], [22, -14], [30, 4], [18, 16], [-14, 18]];
  const tek = () => { const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#6a5a48'); b.addColorStop(1, '#4e4235'); g.fillStyle = b; g.fillRect(0, 0, W, H);
    steen(90, 120, '#e3dccb', KALK); steen(214, 124, '#8d8a86', KIES); g.fillStyle = '#fff8'; g.font = '13px "Barlow Semi Condensed",sans-serif'; g.textAlign = 'center';
    for (const b of bel) { g.strokeStyle = `rgba(255,255,255,${b.a})`; g.lineWidth = 1; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.stroke(); }
    for (const [k, x] of [['a', 90], ['b', 214]]) if (op[k]) { g.fillStyle = 'rgba(110,30,50,.35)'; g.beginPath(); g.ellipse(x, 114, 18, 6, 0, 0, 7); g.fill(); } };
  const loop = () => { if (!loopt) return; tijd++; if (op.a) for (let i = 0; i < 2; i++) bel.push({ x: 76 + Math.random() * 28, y: 116 + Math.random() * 6, r: .8 + Math.random() * 2, a: .9 }); for (const b of bel) { b.y -= .25 + b.r * .1; b.a -= .012; } while (bel.length && bel[0].a <= 0) bel.shift(); tek(); requestAnimationFrame(loop); };
  K.leeg(); K.zeg(c.kind, 'Kijk, ik heb wat zure wijn meegenomen. Giet eens op een steen.'); loop();
  await new Promise(ja => { D.c.onpointerdown = e => { const r = D.c.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width; if (x < W / 2 && !op.a) { op.a = true; K.zeg(c.kind, 'Het bruist!'); setTimeout(() => K.open && K.zeg(c.ouder, 'Dat is kalksteen. Later branden we er kalk van.'), 1500); } else if (x >= W / 2 && !op.b) { op.b = true; K.zeg(c.kind, 'Deze doet niets.'); } if (op.a && op.b) setTimeout(ja, 3200); };
    K.knoppen([['Verder', ja]]); });
  loopt = false; D.c.onpointerdown = null;
}
