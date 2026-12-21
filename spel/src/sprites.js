/* Vooraf getekende sprites en texturen, alles met code (zelfde techniek als 'Bliksem op het grasveld'). */
import { rng } from './core.js';

export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
const TAU = Math.PI * 2;

export function glowSprite(r, g, b, pow, size = 128) {
  const s = mk(size), x = s.getContext('2d'), h = size / 2, gr = x.createRadialGradient(h, h, 0, h, h, h);
  for (let i = 0; i <= 10; i++) { const t = i / 10; gr.addColorStop(t, `rgba(${r},${g},${b},${Math.pow(1 - t, pow)})`); }
  x.fillStyle = gr; x.fillRect(0, 0, size, size); return s;
}
export function flameSprite() {
  const s = mk(64, 128), x = s.getContext('2d'), gr = x.createRadialGradient(32, 100, 2, 32, 86, 64);
  gr.addColorStop(0, 'rgba(255,252,220,1)'); gr.addColorStop(.22, 'rgba(255,214,96,.95)'); gr.addColorStop(.5, 'rgba(255,120,24,.75)'); gr.addColorStop(.8, 'rgba(200,40,4,.35)'); gr.addColorStop(1, 'rgba(150,20,0,0)');
  x.fillStyle = gr; x.beginPath(); x.moveTo(32, 2); x.bezierCurveTo(40, 34, 62, 62, 58, 96); x.bezierCurveTo(54, 126, 10, 126, 6, 96); x.bezierCurveTo(2, 64, 26, 40, 32, 2); x.fill();
  return s;
}
export function mistSprite(seed = 3, w = 512, h = 256) {
  const R = rng(seed), s = mk(w, h), x = s.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const px = R.range(w * .15, w * .85), py = R.range(h * .3, h * .7), r = R.range(h * .22, h * .45), gr = x.createRadialGradient(px, py, 0, px, py, r);
    gr.addColorStop(0, `rgba(200,214,226,${R.range(.18, .34)})`); gr.addColorStop(1, 'rgba(200,214,226,0)');
    x.fillStyle = gr; x.save(); x.translate(px, py); x.scale(1.9, .62); x.translate(-px, -py); x.fillRect(0, 0, w, h); x.restore();
  }
  return s;
}
/* naadloze mist (voor een bewegend vlak) */
export function mistTile(seed = 5, n = 512) {
  const R = rng(seed), s = mk(n), x = s.getContext('2d');
  for (let i = 0; i < 70; i++) {
    const px = R.range(0, n), py = R.range(0, n), r = R.range(n * .06, n * .2), a = R.range(.05, .16);
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
      const gr = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r);
      gr.addColorStop(0, `rgba(210,222,234,${a})`); gr.addColorStop(1, 'rgba(210,222,234,0)');
      x.fillStyle = gr; x.save(); x.translate(px + ox, py + oy); x.scale(2.2, .8); x.translate(-px - ox, -py - oy); x.fillRect(px + ox - r * 2.4, py + oy - r, r * 4.8, r * 2); x.restore();
    }
  }
  return s;
}
export function vignette() {
  const s = mk(256), x = s.getContext('2d'), gr = x.createRadialGradient(120, 116, 40, 128, 128, 200);
  gr.addColorStop(0, 'rgba(0,3,8,0)'); gr.addColorStop(.55, 'rgba(0,3,8,.28)'); gr.addColorStop(1, 'rgba(0,3,8,.92)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256); return s;
}

/* ---------- materiaaltexturen (naadloos) ---------- */
export function stoneTex(seed = 11, n = 256, tone = [150, 144, 130]) {
  const R = rng(seed), s = mk(n), x = s.getContext('2d');
  x.fillStyle = '#2a2824'; x.fillRect(0, 0, n, n);
  const rowsN = 8, rh = n / rowsN;
  for (let r = 0; r < rowsN; r++) {
    let px = r % 2 ? -R.range(10, 30) : 0;
    while (px < n) {
      const w = R.range(n * .1, n * .2), l = R.range(.78, 1.12), y = r * rh;
      const c = tone.map(v => Math.min(255, v * l | 0));
      for (const ox of [0, n, -n]) {
        x.fillStyle = `rgb(${c})`; x.fillRect(px + 1.5 + ox, y + 1.5, w - 3, rh - 3);
        x.fillStyle = 'rgba(255,248,225,.13)'; x.fillRect(px + 1.5 + ox, y + 1.5, w - 3, 2.5);
        x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(px + 1.5 + ox, y + rh - 4, w - 3, 2.5);
        for (let k = 0; k < 6; k++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,250,230'},${R.range(.04, .1)})`; x.fillRect(px + ox + R.range(2, w - 5), y + R.range(2, rh - 5), R.range(2, 6), R.range(1, 3)); }
      }
      px += w;
    }
  }
  // mos en vocht onderaan
  for (let i = 0; i < 40; i++) { const px = R.range(0, n), py = R.range(n * .5, n); x.fillStyle = `rgba(${R.int(40, 70)},${R.int(80, 110)},${R.int(36, 50)},${R.range(.06, .18)})`; x.beginPath(); x.ellipse(px, py, R.range(4, 16), R.range(2, 6), 0, 0, TAU); x.fill(); }
  return s;
}
export function plankTex(seed = 21, n = 128) {
  const R = rng(seed), s = mk(n), x = s.getContext('2d');
  const k = 6, w = n / k;
  for (let i = 0; i < k; i++) {
    const l = R.range(.8, 1.15); x.fillStyle = `rgb(${88 * l | 0},${62 * l | 0},${38 * l | 0})`; x.fillRect(i * w, 0, w, n);
    x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(i * w, 0, 1.5, n);
    for (let g = 0; g < 7; g++) { x.strokeStyle = `rgba(30,18,8,${R.range(.15, .35)})`; x.lineWidth = .8; x.beginPath(); const gx = i * w + R.range(2, w - 2); x.moveTo(gx, 0); x.bezierCurveTo(gx + R.range(-3, 3), n * .3, gx + R.range(-3, 3), n * .7, gx, n); x.stroke(); }
  }
  return s;
}
export function slateTex(seed = 31, n = 128, tone = [58, 64, 76]) {
  const R = rng(seed), s = mk(n), x = s.getContext('2d');
  x.fillStyle = '#16181e'; x.fillRect(0, 0, n, n);
  const rows = 10, rh = n / rows;
  for (let r = 0; r < rows; r++) { let px = r % 2 ? -rh * .5 : 0; while (px < n) { const w = rh * R.range(.8, 1.2), l = R.range(.75, 1.15); x.fillStyle = `rgb(${tone.map(v => v * l | 0)})`; x.beginPath(); x.moveTo(px + 1, r * rh); x.lineTo(px + w - 1, r * rh); x.lineTo(px + w - 1, r * rh + rh * .8); x.quadraticCurveTo(px + w / 2, r * rh + rh * 1.15, px + 1, r * rh + rh * .8); x.fill(); px += w; } }
  return s;
}
export function thatchTex(seed = 41, n = 128) {
  const R = rng(seed), s = mk(n), x = s.getContext('2d');
  x.fillStyle = '#3a2e1c'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 1400; i++) { const px = R.range(0, n), py = R.range(0, n), l = R.range(8, 22); x.strokeStyle = `rgba(${R.int(120, 170)},${R.int(96, 128)},${R.int(56, 76)},${R.range(.3, .7)})`; x.lineWidth = R.range(.6, 1.4); x.beginPath(); x.moveTo(px, py); x.lineTo(px + R.range(-2, 2), py + l); x.stroke(); }
  return s;
}
export function barkTex(seed = 51, n = 64) {
  const R = rng(seed), s = mk(n), x = s.getContext('2d');
  x.fillStyle = '#2a1e14'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(${R.int(60, 100)},${R.int(44, 70)},${R.int(28, 44)},.6)`; x.lineWidth = R.range(1, 3); const px = R.range(0, n); x.beginPath(); x.moveTo(px, 0); x.lineTo(px + R.range(-4, 4), n); x.stroke(); }
  return s;
}

/* ---------- seizoenen ---------- */
export const SEASON = {
  herfst: { grass: [74, 82, 44], grass2: [96, 88, 48], leaf: [['#4a2410', '#8e3e18', '#c4702e'], ['#4a3a10', '#8a6a20', '#c8a040'], ['#2c3418', '#4c5a26', '#7a8436']], snow: 0, flowers: ['#c8a050', '#a86a40'], fallen: 1 },
  winter: { grass: [70, 76, 70], grass2: [88, 92, 90], leaf: [['#1c1e1a', '#2c2e28', '#3c3e36']], snow: 1, flowers: [], fallen: 0 },
  lente:  { grass: [58, 96, 44], grass2: [80, 120, 56], leaf: [['#1e3a1a', '#3a6a2a', '#78a850'], ['#2a4a22', '#4c7c34', '#9cc870']], snow: 0, flowers: ['#f1efe2', '#f3df7c', '#c9a8f0', '#e8a0b8'], fallen: 0 },
  zomer:  { grass: [64, 98, 40], grass2: [92, 112, 48], leaf: [['#14301a', '#2a5a2a', '#4c8a3a']], snow: 0, flowers: ['#f3df7c', '#f1efe2'], fallen: 0 },
};

/* ---------- grondtextuur van een bouwplaats (geschilderd, Bliksem-techniek) ---------- */
/* ppc: pixels per cel. pad: extra cellen rondom. Geeft canvas + info terug. */
export function paintGround(lv, opt = {}) {
  const ppc = opt.ppc || 48, pad = opt.pad ?? 8, season = SEASON[opt.season || lv.season] || SEASON.herfst;
  const W = lv.W + pad * 2, H = lv.H + pad * 2, cw = W * ppc, ch = H * ppc;
  const R = rng((lv.seed || 1) * 977 + 13), s = mk(cw, ch), x = s.getContext('2d');
  const terr = (cx, cy) => { const gx = cx - pad, gy = cy - pad; if (gx < 0 || gy < 0 || gx >= lv.W || gy >= lv.H) return outer(lv, gx, gy); return lv.terrain[gy * lv.W + gx]; };
  const [g0, g1, g2] = season.grass;
  x.fillStyle = `rgb(${g0},${g1},${g2})`; x.fillRect(0, 0, cw, ch);
  // vlekken
  for (let i = 0; i < W * H * .5; i++) { const px = R.range(0, cw), py = R.range(0, ch), dark = R() < .5; const c = dark ? season.grass.map(v => v * .7 | 0) : season.grass2; x.fillStyle = `rgba(${c},${R.range(.12, .3)})`; x.beginPath(); x.ellipse(px, py, R.range(ppc * .6, ppc * 2.4), R.range(ppc * .4, ppc * 1.4), R.range(0, 3), 0, TAU); x.fill(); }
  // per celtype
  for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
    const t = terr(cx, cy), px = cx * ppc, py = cy * ppc;
    if (t === 'weg') {
      x.fillStyle = 'rgba(92,76,52,.9)'; x.beginPath(); x.ellipse(px + ppc / 2, py + ppc / 2, ppc * .62, ppc * .62, 0, 0, TAU); x.fill();
    } else if (t === 'moeras') {
      x.fillStyle = 'rgba(50,46,26,.7)'; x.beginPath(); x.ellipse(px + ppc / 2, py + ppc / 2, ppc * .7, ppc * .55, R.range(0, 3), 0, TAU); x.fill();
      x.fillStyle = 'rgba(20,34,30,.85)'; x.beginPath(); x.ellipse(px + ppc * R.range(.3, .7), py + ppc * R.range(.3, .7), ppc * .28, ppc * .16, R.range(0, 3), 0, TAU); x.fill();
    } else if (t === 'rots') {
      x.fillStyle = 'rgba(86,84,76,.75)'; x.beginPath(); x.ellipse(px + ppc / 2, py + ppc / 2, ppc * .7, ppc * .62, R.range(0, 3), 0, TAU); x.fill();
      for (let k = 0; k < 5; k++) { x.fillStyle = `rgba(${R.int(100, 140)},${R.int(100, 136)},${R.int(92, 120)},.5)`; x.beginPath(); x.ellipse(px + R.range(0, ppc), py + R.range(0, ppc), R.range(3, ppc * .25), R.range(2, ppc * .15), R.range(0, 3), 0, TAU); x.fill(); }
    } else if (t === 'rivier') {
      x.fillStyle = 'rgba(70,64,40,.95)'; x.beginPath(); x.ellipse(px + ppc / 2, py + ppc / 2, ppc * .78, ppc * .78, 0, 0, TAU); x.fill();
    } else if (t === 'bos') {
      x.fillStyle = 'rgba(16,24,14,.55)'; x.beginPath(); x.ellipse(px + ppc / 2, py + ppc / 2, ppc * .75, ppc * .7, 0, 0, TAU); x.fill();
    }
  }
  // wegsporen en oevers in een tweede ronde (bovenop)
  for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
    const t = terr(cx, cy), px = cx * ppc, py = cy * ppc;
    if (t === 'weg') for (let k = 0; k < 9; k++) { x.fillStyle = `rgba(${R.int(110, 150)},${R.int(96, 124)},${R.int(70, 90)},.5)`; x.beginPath(); x.ellipse(px + R.range(0, ppc), py + R.range(0, ppc), R.range(1.5, 4), R.range(1, 2.5), 0, 0, TAU); x.fill(); }
    if (t === 'rivier') for (let k = 0; k < 10; k++) { const a = R.range(0, TAU), d = ppc * R.range(.5, .8); const l = R.int(96, 150); x.fillStyle = `rgb(${l},${l + 4},${l})`; x.beginPath(); x.ellipse(px + ppc / 2 + Math.cos(a) * d, py + ppc / 2 + Math.sin(a) * d, R.range(1.5, 4), R.range(1, 2.6), 0, 0, TAU); x.fill(); }
  }
  // grassprieten
  x.lineCap = 'round';
  const blades = W * H * (opt.blades ?? 150);
  for (let i = 0; i < blades; i++) {
    const px = R.range(0, cw), py = R.range(0, ch), t = terr(px / ppc | 0, py / ppc | 0);
    if (t === 'weg' || t === 'rivier' || t === 'rots') continue;
    const l = R.range(ppc * .08, ppc * .22), a = R.range(-.8, .8) - Math.PI / 2;
    const lt = R.range(14, 40);
    x.strokeStyle = season.snow ? `hsl(${R.int(80, 120)},${R.int(6, 16)}%,${lt + 20 | 0}%)` : `hsl(${R.int(60, 110)},${R.int(26, 46)}%,${lt | 0}%)`;
    x.lineWidth = R.range(.8, 1.8); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  // gevallen blad / bloemen
  if (season.fallen) for (let i = 0; i < W * H * 6; i++) { const px = R.range(0, cw), py = R.range(0, ch); x.fillStyle = R.pick(['#8e3b1a', '#b5561f', '#c9a23a', '#7a4a22']); x.globalAlpha = .6; x.beginPath(); x.ellipse(px, py, R.range(1.5, 3), R.range(1, 1.8), R.range(0, 3), 0, TAU); x.fill(); }
  x.globalAlpha = 1;
  for (const col of season.flowers) for (let i = 0; i < W * H * .3; i++) { const px = R.range(0, cw), py = R.range(0, ch), t = terr(px / ppc | 0, py / ppc | 0); if (t !== 'gras') continue; for (let k = 0; k < 5; k++) { x.fillStyle = col; x.beginPath(); x.arc(px + R.range(-6, 6), py + R.range(-4, 4), R.range(1, 1.8), 0, TAU); x.fill(); } }
  if (season.snow) { for (let i = 0; i < W * H * 3; i++) { const px = R.range(0, cw), py = R.range(0, ch); x.fillStyle = `rgba(226,232,240,${R.range(.2, .6)})`; x.beginPath(); x.ellipse(px, py, R.range(ppc * .1, ppc * .6), R.range(ppc * .06, ppc * .3), R.range(0, 3), 0, TAU); x.fill(); } }
  return { canvas: s, ppc, pad, W, H };
}
/* terrein buiten de bouwplaats: bos en wat weide, zodat het landschap doorloopt */
export function outer(lv, gx, gy) {
  const d = Math.max(-gx, -gy, gx - lv.W + 1, gy - lv.H + 1);
  // rivier en weg lopen door tot buiten de rand
  const cx = Math.max(0, Math.min(lv.W - 1, gx)), cy = Math.max(0, Math.min(lv.H - 1, gy)), t = lv.terrain[cy * lv.W + cx];
  if (t === 'rivier' || (t === 'weg' && d < 6)) return t;
  const h = Math.sin(gx * 1.7 + gy * .9) + Math.sin(gx * .5 - gy * 1.3);
  return d > 2 || h > .6 ? 'bos' : 'gras';
}

/* geschilderde boom (loof of naald), voeten onderaan in het midden */
export function treeSprite(pal, seed, conif) {
  const R = rng(seed), s = mk(160, 200), x = s.getContext('2d'); x.translate(80, 190);
  const ell = (px, py, rx, ry, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(px, py, rx, ry, 0, 0, TAU); x.fill(); };
  ell(18, 0, 50, 13, 'rgba(0,0,0,.4)');
  if (conif) {
    x.fillStyle = '#2a1e14'; x.fillRect(-5, -40, 10, 40);
    for (let k = 0; k < 5; k++) { const w = 54 - k * 9, y = -30 - k * 28; x.fillStyle = k % 2 ? '#13251a' : '#0e1e14'; x.beginPath(); x.moveTo(-w, y); x.quadraticCurveTo(0, y - 70 + k * 6, w, y); x.quadraticCurveTo(0, y + 8, -w, y); x.fill(); x.fillStyle = 'rgba(120,160,150,.16)'; x.beginPath(); x.moveTo(-w * .9, y - 2); x.quadraticCurveTo(-w * .3, y - 50, 0, y - 62 + k * 6); x.lineTo(-w * .2, y - 6); x.fill(); }
  } else {
    x.fillStyle = '#2e2116'; x.fillRect(-7, -70, 14, 70); x.fillStyle = '#5a4430'; x.fillRect(-7, -70, 4, 70);
    x.strokeStyle = '#2e2116'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -55); x.lineTo(-30, -95); x.moveTo(0, -62); x.lineTo(26, -100); x.stroke();
    const bl = []; for (let k = 0; k < 9; k++) { const a = R.range(0, TAU), d = R.range(.1, .55) * 56; bl.push([Math.cos(a) * d, -120 + Math.sin(a) * d * .8, R.range(.38, .62) * 56]); }
    for (const b of bl) ell(b[0], b[1], b[2], b[2] * .9, pal[0]);
    for (const b of bl) ell(b[0] - b[2] * .18, b[1] - b[2] * .2, b[2] * .72, b[2] * .64, pal[1]);
    for (const b of bl) ell(b[0] - b[2] * .36, b[1] - b[2] * .4, b[2] * .36, b[2] * .28, pal[2]);
    x.strokeStyle = 'rgba(170,200,230,.22)'; x.lineWidth = 2; for (let k = 0; k < bl.length; k += 2) { const b = bl[k]; x.beginPath(); x.arc(b[0], b[1], b[2] * .94, Math.PI * 1.08, Math.PI * 1.42); x.stroke(); }
  }
  return s;
}

