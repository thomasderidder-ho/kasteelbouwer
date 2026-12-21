/* Kasteelbouwer – geschilderde 2,5D-diorama (canvas 2D), dezelfde techniek als 'Bliksem op het grasveld':
   geschilderde grond, vooraf getekende sprites, een lichtkaart op lage resolutie, mistbanken en achtergrondlagen. */
import { PIECES, MAXZ, nb4, waterMap, rng } from './core.js';
import { treeSprite, mk, glowSprite, flameSprite, mistSprite, vignette, stoneTex, slateTex, thatchTex, plankTex, paintGround, outer, SEASON } from './sprites.js';

const TAU = Math.PI * 2, LAYER = .8;
let S = null;
function sprites() {
  if (S) return S;
  S = { warm: glowSprite(255, 196, 130, 1.7), fire: glowSprite(255, 150, 50, 1.6), white: glowSprite(235, 242, 255, 2.6), win: glowSprite(255, 200, 120, 2.2), moon: glowSprite(200, 215, 255, 1.4),
    flame: flameSprite(), mist: mistSprite(3), vig: vignette(), stone: stoneTex(11, 128), slate: slateTex(31, 64), thatch: thatchTex(41, 64), plank: plankTex(21, 64) };
  S.trees = {}; return S;
}
export class Diorama {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.t = 0; this.params = { mist: 55, licht: 45, parallax: 60, angle: 38, az: -.6, zoom: 1, night: .2, season: 'herfst', rain: 0 }; this.lm = mk(64, 64); this.lc = this.lm.getContext('2d'); sprites(); }
  resize(w, h) { this.DPR = Math.min(2, devicePixelRatio || 1); this.W = w; this.H = h; this.cv.width = w * this.DPR | 0; this.cv.height = h * this.DPR | 0; this.lm.width = Math.ceil(w / 4); this.lm.height = Math.ceil(h / 4); }
  setParams(p) { const reb = p.season && p.season !== this.params.season; Object.assign(this.params, p); if (reb && this.lv) this.build(this.lv, this.st); }
  build(lv, st, p = {}) {
    Object.assign(this.params, p); this.lv = lv; this.st = st; this.pad = 10;
    this.ground = paintGround(lv, { ppc: 40, pad: this.pad, season: this.params.season });
    const season = SEASON[this.params.season] || SEASON.herfst, R = rng(lv.seed * 13 + 5);
    this.treeVar = []; for (let k = 0; k < 6; k++) this.treeVar.push(treeSprite(R.pick(season.leaf), 100 + k, k >= 4));
    // bomen, rotsen, pollen in de wereld
    this.props = []; const pad = this.pad;
    for (let gy = -pad; gy < lv.H + pad; gy++) for (let gx = -pad; gx < lv.W + pad; gx++) {
      const inside = gx >= 0 && gy >= 0 && gx < lv.W && gy < lv.H, t = inside ? lv.terrain[gy * lv.W + gx] : outer(lv, gx, gy);
      const wx = gx + .5 - lv.W / 2, wz = gy + .5 - lv.H / 2;
      if (t === 'bos') { const n = inside ? 2 : 1; for (let k = 0; k < n; k++) this.props.push({ k: 'tree', x: wx + R.range(-.4, .4), z: wz + R.range(-.4, .4), v: R.int(0, 5), s: R.range(.85, 1.25) }); }
      if (t === 'blok' || (t === 'rots' && R() < .5)) this.props.push({ k: 'rock', x: wx + R.range(-.3, .3), z: wz + R.range(-.3, .3), r: t === 'blok' ? .5 : R.range(.18, .32), pts: Array.from({ length: 8 }, () => R.range(.8, 1.15)) });
    }
    this.mists = []; for (let k = 0; k < 12; k++) this.mists.push({ x: R.range(-1, 1), y: R.range(.1, .95), w: R.range(.5, .9), h: R.range(.18, .3), v: R.range(.006, .02), d: R.range(.3, 1) });
    this.fl = []; for (let k = 0; k < 40; k++) this.fl.push({ x: R.range(-lv.W / 2, lv.W / 2), z: R.range(-lv.H / 2, lv.H / 2), ph: R.range(0, TAU) });
    this.wmap = waterMap(st).w; this.paintWater();
    this.bands = [this.band(5, '#1d2333', 1.2, 'berg'), this.band(9, '#151b20', .7, 'heuvel'), this.band(13, '#0b110d', 0, 'bos')];
  }
  paintWater() {
    const lv = this.lv, G = this.ground, ppc = G.ppc, pad = this.pad, wm = this.wmap, w = G.canvas.width, h = G.canvas.height;
    const mask = mk(w, h), mx = mask.getContext('2d'); mx.fillStyle = '#fff';
    this.wet = [];
    for (let gy = -pad; gy < lv.H + pad; gy++) for (let gx = -pad; gx < lv.W + pad; gx++) {
      const inside = gx >= 0 && gy >= 0 && gx < lv.W && gy < lv.H, wet = inside ? wm[gy * lv.W + gx] : outer(lv, gx, gy) === 'rivier';
      if (wet) { mx.fillRect((gx + pad) * ppc, (gy + pad) * ppc, ppc, ppc); this.wet.push([gx - lv.W / 2, gy - lv.H / 2]); }
    }
    const layer = (blur, grow, fill, alpha) => { const L = mk(w, h), lx = L.getContext('2d'); lx.filter = `blur(${blur}px)`; for (const [dx, dy] of [[0, 0], [grow, 0], [-grow, 0], [0, grow], [0, -grow]]) lx.drawImage(mask, dx, dy); lx.filter = 'none';
      // drempel: alfa scherper maken
      const d = lx.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.max(0, Math.min(255, (d.data[i] - 110) * 3)); lx.putImageData(d, 0, 0);
      lx.globalCompositeOperation = 'source-in'; if (typeof fill === 'function') fill(lx); else { lx.fillStyle = fill; lx.fillRect(0, 0, w, h); } const gx2 = G.canvas.getContext('2d'); gx2.globalAlpha = alpha; gx2.drawImage(L, 0, 0); gx2.globalAlpha = 1; };
    layer(ppc * .35, ppc * .28, '#4a3e28', .9);
    layer(ppc * .3, ppc * .12, '#2a2a1c', .9);
    layer(ppc * .25, 0, lx => { const g = lx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0c2028'); g.addColorStop(1, '#0a1a22'); lx.fillStyle = g; lx.fillRect(0, 0, w, h); }, 1);
    layer(ppc * .25, -ppc * .15, '#06121a', .7);
  }
  band(seed, col, rough, kind) {
    const R = rng(seed), w = 1600, h = 260, s = mk(w, h), x = s.getContext('2d'); x.fillStyle = col; x.beginPath(); x.moveTo(0, h);
    for (let px = 0; px <= w; px += 6) { const t = px / w * TAU; let y; if (kind === 'bos') y = h * .5 - Math.abs(Math.sin(px * .19)) * 28 - R.range(0, 14) - Math.sin(t * 3) * 14; else y = h * (.5 - rough * (.22 * Math.sin(t * 2 + seed) + .14 * Math.sin(t * 5 + seed) + .07 * Math.sin(t * 13))); x.lineTo(px, y); }
    x.lineTo(w, h); x.fill(); return s;
  }
  /* projectie: wereld (x, y omhoog, z) naar scherm */
  proj(x, y, z) { const P = this.P; const rx = x * P.ca - z * P.sa, rz = x * P.sa + z * P.ca; return [P.cx + rx * P.s, P.cy + rz * P.s * P.k - y * P.s * P.v, rz]; }

  frame(dt) {
    this.t += dt; const t = this.t, c = this.c, lv = this.lv, st = this.st, prm = this.params, S0 = sprites();
    const W = this.W, H = this.H, ang = prm.angle * Math.PI / 180, ext = Math.max(lv.W, lv.H);
    const sc = (W < H ? W / (lv.W * .78) : Math.min(W / (ext * 1.15), H / (ext * 1.05 * Math.sin(ang) + 2.5))) * prm.zoom;
    this.P = { s: sc, k: Math.sin(ang), v: Math.cos(ang), ca: Math.cos(prm.az), sa: Math.sin(prm.az), cx: W / 2, cy: H * .54 };
    const P = this.P;
    c.setTransform(this.DPR, 0, 0, this.DPR, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    // hemel en achtergrondlagen (parallax)
    const farY = this.proj(0, 0, -(ext / 2 + this.pad))[1];
    const sky = c.createLinearGradient(0, 0, 0, Math.max(60, farY + 40)); sky.addColorStop(0, '#0a1022'); sky.addColorStop(.6, '#28324a'); sky.addColorStop(1, '#5a5058');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.globalAlpha = .9; c.drawImage(S0.moon, W * .18 - 90, Math.min(farY, H * .3) * .35 - 90, 180, 180); c.globalAlpha = 1;
    const par = prm.parallax / 100;
    this.bands.forEach((b, k) => { const depth = [.15, .35, .6][k] * (.3 + par * 1.4), off = ((-prm.az * 600 * depth) % 1600 + 1600) % 1600, bh = 260 * (W / 1600) * (.9 + k * .1), y = farY - bh * .55 + (2 - k) * -12 * par; for (let o = -off; o < W; o += 1600 * (W / 1600) * 1.4) c.drawImage(b, o, y, 1600 * (W / 1600) * 1.4, bh); });
    // grond
    const G = this.ground, gw = G.W, gh = G.H;
    c.setTransform(this.DPR * P.s * P.ca, this.DPR * P.s * P.k * P.sa, -this.DPR * P.s * P.sa, this.DPR * P.s * P.k * P.ca, this.DPR * P.cx, this.DPR * P.cy);
    c.drawImage(G.canvas, -gw / 2, -gh / 2, gw, gh);
    // glinsteringen op het water
    c.lineCap = 'round';
    for (const [x, z] of this.wet) for (let k = 0; k < 2; k++) { const p = (t * .18 + k * .5 + x * .13 + z * .07) % 1; c.strokeStyle = `rgba(170,200,235,${.28 * Math.sin(p * Math.PI)})`; c.lineWidth = .025; c.beginPath(); c.moveTo(x + .15 + p * .5, z + .3 + k * .4); c.lineTo(x + .42 + p * .5, z + .3 + k * .4); c.stroke(); }
    // gegraven grachtcellen (droog)
    for (let i = 0; i < lv.N; i++) if (st.dug[i] && !this.wmap[i]) { const x = i % lv.W - lv.W / 2, z = (i / lv.W | 0) - lv.H / 2; c.fillStyle = '#3a2c1c'; c.fillRect(x + .06, z + .06, .88, .88); }
    // tekenlijst
    const list = [];
    const lights = [];
    const kindAt = (i, z) => { const id = st.occ[z]?.[i]; if (!id) return null; return st.pieces.find(p => p.id === id).type; };
    const conn = (j, z) => j >= 0 && !!kindAt(j, z) && PIECES[kindAt(j, z)].blocks;
    const TH = .62, half = (1 - TH) / 2;
    for (let i = 0; i < lv.N; i++) {
      const cx = i % lv.W - lv.W / 2 + .5, cz = (i / lv.W | 0) - lv.H / 2 + .5, x0 = i % lv.W, y0 = i / lv.W | 0;
      for (let z = 0; z < MAXZ; z++) {
        const k = kindAt(i, z); if (!k || !PIECES[k].stack) continue;
        const L = conn(x0 > 0 ? i - 1 : -1, z), Rr = conn(x0 < lv.W - 1 ? i + 1 : -1, z), U = conn(y0 > 0 ? i - lv.W : -1, z), D = conn(y0 < lv.H - 1 ? i + lv.W : -1, z);
        const boxes = [[cx - TH / 2, cz - TH / 2, cx + TH / 2, cz + TH / 2]];
        if (L) boxes.push([cx - .5, cz - TH / 2, cx - TH / 2, cz + TH / 2]); if (Rr) boxes.push([cx + TH / 2, cz - TH / 2, cx + .5, cz + TH / 2]);
        if (U) boxes.push([cx - TH / 2, cz - .5, cx + TH / 2, cz - TH / 2]); if (D) boxes.push([cx - TH / 2, cz + TH / 2, cx + TH / 2, cz + .5]);
        const top = st.height[i] === z + 1;
        for (const b of boxes) list.push({ d: this.depth((b[0] + b[2]) / 2, (b[1] + b[3]) / 2) + z * .001, f: () => this.box(b, z * LAYER, (z + 1) * LAYER, top) });
      }
    }
    for (const p of st.pieces) {
      const i = p.cells[0], cx = i % lv.W - lv.W / 2 + .5, cz = (i / lv.W | 0) - lv.H / 2 + .5;
      if (p.type === 'toren') { list.push({ d: this.depth(cx, cz), f: () => this.tower(cx, cz) }); lights.push([S0.win, cx, 3 * LAYER + .4, cz, 1.1, .3]); }
      else if (p.type === 'poort') list.push({ d: this.depth(cx, cz), f: () => this.gate(cx, cz, p.rot) });
      else if (p.type === 'steunbeer') list.push({ d: this.depth(cx, cz), f: () => this.box([cx - .2, cz - .2, cx + .2, cz + .2], 0, 1.2, false) });
      else if (p.type === 'brug') list.push({ d: this.depth(cx, cz) - .5, f: () => this.bridge(cx, cz, p.rot) });
      else if (p.type === 'fakkel') { const y = st.height[i] * LAYER + .15; list.push({ d: this.depth(cx, cz) + .01, f: () => this.torch(cx, y, cz, lights) }); }
    }
    for (const i of lv.marks.H) { const cx = i % lv.W - lv.W / 2 + .5, cz = (i / lv.W | 0) - lv.H / 2 + .5; list.push({ d: this.depth(cx, cz), f: () => this.house(cx, cz) }); lights.push([S0.win, cx, .3, cz, 1.4, .4]); }
    for (const i of lv.marks.V) { const cx = i % lv.W - lv.W / 2 + .5, cz = (i / lv.W | 0) - lv.H / 2 + .5; list.push({ d: this.depth(cx, cz), f: () => this.banner(cx, cz) }); }
    for (const i of lv.marks.p) { const cx = i % lv.W - lv.W / 2 + .5, cz = (i / lv.W | 0) - lv.H / 2 + .5; for (let k = 0; k < 2; k++) { const ox = k ? .18 : -.15, oz = k ? .1 : -.08; list.push({ d: this.depth(cx + ox, cz + oz), f: () => this.person(cx + ox, cz + oz, k) }); } lights.push([S0.warm, cx - .15, .3, cz - .08, 1.6, .25]); }
    for (const pr of this.props) list.push({ d: this.depth(pr.x, pr.z), f: () => pr.k === 'tree' ? this.tree(pr) : this.rock(pr) });
    list.sort((a, b) => a.d - b.d);
    c.setTransform(this.DPR, 0, 0, this.DPR, 0, 0);
    for (const o of list) o.f();
    // mist (bewegend, met parallax)
    const mist = prm.mist / 100;
    for (const m of this.mists) { const x = ((m.x + t * m.v + prm.az * m.d * par * .4) % 2.4 + 2.4) % 2.4 - .7; c.globalAlpha = mist * .5 * (.5 + m.d * .5); c.drawImage(S0.mist, x * W, m.y * H - m.h * H / 2, m.w * W, m.h * H); }
    c.globalAlpha = 1;
    // lichtkaart: omgeving + vignet + maan, dan lichtbronnen optellen en vermenigvuldigen
    const lc = this.lc, LW = this.lm.width, LH = this.lm.height, lic = prm.licht / 100, night = prm.night || 0;
    lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = 1;
    const amb = [60 + lic * 90 - night * 30, 78 + lic * 90 - night * 34, 108 + lic * 80 - night * 30].map(v => Math.max(18, v | 0));
    lc.fillStyle = `rgb(${amb})`; lc.fillRect(0, 0, LW, LH); lc.drawImage(S0.vig, 0, 0, LW, LH);
    lc.globalCompositeOperation = 'lighter';
    const mg = lc.createLinearGradient(0, 0, LW * .8, LH); mg.addColorStop(0, 'rgba(110,140,190,.22)'); mg.addColorStop(.6, 'rgba(110,140,190,.03)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); lc.fillStyle = mg; lc.fillRect(0, 0, LW, LH);
    for (const [spr, x, y, z, r, a] of lights) { const [sx, sy] = this.proj(x, y, z), rr = r * P.s / 4 * 2.2; lc.globalAlpha = Math.min(1, a * (1.2 + night) * (1.3 - lic * .5)); lc.drawImage(spr, sx / 4 - rr, sy / 4 - rr, rr * 2, rr * 2); }
    c.globalCompositeOperation = 'multiply'; c.drawImage(this.lm, 0, 0, W, H);
    // optellende gloed
    c.globalCompositeOperation = 'lighter';
    for (const [spr, x, y, z, r, a] of lights) if (spr === S0.warm || spr === S0.fire) { const [sx, sy] = this.proj(x, y, z), rr = r * P.s * .35; c.globalAlpha = a * .7; c.drawImage(spr, sx - rr, sy - rr, rr * 2, rr * 2); }
    // vuurvliegjes
    for (const f of this.fl) { const b = Math.max(0, Math.sin(t * 1.3 + f.ph * 3)); if (b < .1) continue; const [sx, sy] = this.proj(f.x + Math.sin(t * .4 + f.ph) * .4, .4 + Math.sin(t * .6 + f.ph) * .15, f.z + Math.cos(t * .3 + f.ph) * .3); c.globalAlpha = b * .6; c.drawImage(S0.warm, sx - 5, sy - 5, 10, 10); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    // regen
    if (prm.rain) { c.strokeStyle = 'rgba(170,190,210,.35)'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 160; k++) { const x = (k * 97.3 + t * 40) % W, y = (k * 57.1 + t * 900) % H; c.moveTo(x, y); c.lineTo(x - 2, y + 12); } c.stroke(); }
  }
  depth(x, z) { const P = this.P; return x * P.sa + z * P.ca; }
  /* een balk met metselwerk; zijvlakken naar de kijker, bovenvlak altijd */
  box([x0, z0, x1, z1], y0, y1, crenel, plain) {
    const c = this.c, S0 = sprites(), P = this.P;
    const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const faces = [[0, 1, [0, -1]], [1, 2, [1, 0]], [2, 3, [0, 1]], [3, 0, [-1, 0]]];
    for (const [a, b, n] of faces) {
      const facing = n[0] * P.sa + n[1] * P.ca; if (facing <= 0) continue;
      const A = this.proj(corners[a][0], y0, corners[a][1]), B = this.proj(corners[b][0], y0, corners[b][1]), Bt = this.proj(corners[b][0], y1, corners[b][1]), At = this.proj(corners[a][0], y1, corners[a][1]);
      if (plain) { c.fillStyle = '#77715f'; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(Bt[0], Bt[1]); c.lineTo(At[0], At[1]); c.fill(); }
      else this.texQuad(A, B, Bt, At, S0.stone, Math.hypot(corners[b][0] - corners[a][0], corners[b][1] - corners[a][1]), y1 - y0);
      // licht van de maan (van linksachter): vlakken naar de maan lichter
      const moon = -n[0] * .7 - n[1] * .5, shade = moon > 0 ? 0 : Math.min(.45, -moon * .5 + .1);
      c.fillStyle = `rgba(8,10,16,${shade})`; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(Bt[0], Bt[1]); c.lineTo(At[0], At[1]); c.fill();
    }
    const T = corners.map(([x, z]) => this.proj(x, y1, z));
    c.fillStyle = '#8a8476'; c.beginPath(); c.moveTo(T[0][0], T[0][1]); for (const p of T) c.lineTo(p[0], p[1]); c.fill();
    c.strokeStyle = 'rgba(30,26,20,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(T[0][0], T[0][1]); for (const p of T) c.lineTo(p[0], p[1]); c.closePath(); c.stroke();
    if (crenel) {
      const lx = x1 - x0, lz = z1 - z0, alongX = lx >= lz, len = alongX ? lx : lz, n = Math.max(1, Math.round(len / .2));
      for (let k = 0; k < n; k += 2) { const u0 = k * len / n, u1 = (k + 1) * len / n;
        for (const side of [0, 1]) { const e = .11; const b = alongX ? [x0 + u0, side ? z1 - e : z0, x0 + u1, side ? z1 : z0 + e] : [side ? x1 - e : x0, z0 + u0, side ? x1 : x0 + e, z0 + u1]; this.box(b, y1, y1 + .2, false, true); } }
    }
  }
  texQuad(A, B, Bt, At, img, uLen, vLen) {
    const c = this.c; c.save(); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(Bt[0], Bt[1]); c.lineTo(At[0], At[1]); c.closePath(); c.clip();
    // affiene afbeelding van het beeld op het vlak: u langs A→B, v langs A→At
    const ux = (B[0] - A[0]) / uLen, uy = (B[1] - A[1]) / uLen, vx = (At[0] - A[0]) / vLen, vy = (At[1] - A[1]) / vLen, k = 1 / (img.width / 1.6);
    c.setTransform(this.DPR * ux * k, this.DPR * uy * k, -this.DPR * vx * k, -this.DPR * vy * k, this.DPR * A[0], this.DPR * A[1]);
    const n = Math.ceil(uLen / 1.6) + 1, m = Math.ceil(vLen / 1.6) + 1;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) c.drawImage(img, i * img.width, -img.height * (j + 1), img.width + .5, img.height + .5);
    c.restore();
  }
  tower(x, z) {
    const c = this.c, S0 = sprites(), P = this.P, r = .58, h = 3 * LAYER + .1, n = 18;
    for (let k = 0; k < n; k++) {
      const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, mx = Math.cos((a0 + a1) / 2), mz = Math.sin((a0 + a1) / 2), facing = mx * P.sa + mz * P.ca; if (facing <= 0) continue;
      const A = this.proj(x + Math.cos(a0) * r, 0, z + Math.sin(a0) * r), B = this.proj(x + Math.cos(a1) * r, 0, z + Math.sin(a1) * r), Bt = this.proj(x + Math.cos(a1) * r, h, z + Math.sin(a1) * r), At = this.proj(x + Math.cos(a0) * r, h, z + Math.sin(a0) * r);
      this.texQuad(A, B, Bt, At, S0.stone, TAU * r / n, h);
      const moon = -mx * .7 - mz * .5; c.fillStyle = `rgba(8,10,16,${Math.max(0, .1 - moon * .4)})`; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(Bt[0], Bt[1]); c.lineTo(At[0], At[1]); c.fill();
    }
    // kegeldak
    const tip = this.proj(x, h + 1.3, z), rr = r + .14;
    for (let k = 0; k < n; k++) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, mx = Math.cos((a0 + a1) / 2), mz = Math.sin((a0 + a1) / 2); if (mx * P.sa + mz * P.ca < -.2) continue; const A = this.proj(x + Math.cos(a0) * rr, h, z + Math.sin(a0) * rr), B = this.proj(x + Math.cos(a1) * rr, h, z + Math.sin(a1) * rr); const moon = -mx * .7 - mz * .5, l = 54 + moon * 26; c.fillStyle = `rgb(${l | 0},${l + 6 | 0},${l + 18 | 0})`; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(tip[0], tip[1]); c.fill(); }
    c.strokeStyle = 'rgba(20,20,26,.5)'; c.lineWidth = 1; for (let k = 1; k < 5; k++) { const y = h + 1.3 * k / 5, ry = rr * (1 - k / 5); c.beginPath(); for (let j = 0; j <= 20; j++) { const a = j / 20 * TAU; if (Math.cos(a) * P.sa + Math.sin(a) * P.ca < 0) continue; const p = this.proj(x + Math.cos(a) * ry, y, z + Math.sin(a) * ry); j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); }
    // schietgat met licht
    const w = this.proj(x + P.sa * r, 1.4, z + P.ca * r); c.fillStyle = '#ffc070'; c.fillRect(w[0] - 1.5, w[1] - 6, 3, 12);
  }
  gate(x, z, rot) {
    const ax = rot === 0, d = .34;
    const b1 = ax ? [x - .5, z - d, x - .18, z + d] : [x - d, z - .5, x + d, z - .18], b2 = ax ? [x + .18, z - d, x + .5, z + d] : [x - d, z + .18, x + d, z + .5];
    this.box(b1, 0, 1.85); this.box(b2, 0, 1.85);
    const top = ax ? [x - .18, z - d, x + .18, z + d] : [x - d, z - .18, x + d, z + .18]; this.box(top, 1.05, 1.85);
    // deur
    const c = this.c, P = this.P, nx = ax ? 0 : 1, nz = ax ? 1 : 0, s = (nx * P.sa + nz * P.ca) > 0 ? 1 : -1;
    const A = this.proj(x - (ax ? .18 : 0) + nx * d * s, 0, z - (ax ? 0 : .18) + nz * d * s), B = this.proj(x + (ax ? .18 : 0) + nx * d * s, 0, z + (ax ? 0 : .18) + nz * d * s), Bt = this.proj(x + (ax ? .18 : 0) + nx * d * s, 1.05, z + (ax ? 0 : .18) + nz * d * s), At = this.proj(x - (ax ? .18 : 0) + nx * d * s, 1.05, z - (ax ? 0 : .18) + nz * d * s);
    this.texQuad(A, B, Bt, At, sprites().plank, .36, 1.05);
    c.strokeStyle = '#1a1a1c'; c.lineWidth = 2; for (const f of [.3, .75]) { c.beginPath(); c.moveTo(A[0] + (At[0] - A[0]) * f, A[1] + (At[1] - A[1]) * f); c.lineTo(B[0] + (Bt[0] - B[0]) * f, B[1] + (Bt[1] - B[1]) * f); c.stroke(); }
  }
  bridge(x, z, rot) { const c = this.c, ax = rot, a = ax ? [[x - .4, z - .7], [x + .4, z - .7], [x + .4, z + .7], [x - .4, z + .7]] : [[x - .7, z - .4], [x + .7, z - .4], [x + .7, z + .4], [x - .7, z + .4]]; const p = a.map(([u, v]) => this.proj(u, .05, v)); c.fillStyle = '#5a4028'; c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (const q of p) c.lineTo(q[0], q[1]); c.fill(); c.strokeStyle = '#2a1c10'; c.lineWidth = 1; for (let k = 1; k < 7; k++) { const f = k / 7; const A = ax ? [p[0], p[1]] : [p[0], p[3]], B = ax ? [p[3], p[2]] : [p[1], p[2]]; c.beginPath(); c.moveTo(A[0][0] + (B[0][0] - A[0][0]) * f, A[0][1] + (B[0][1] - A[0][1]) * f); c.lineTo(A[1][0] + (B[1][0] - A[1][0]) * f, A[1][1] + (B[1][1] - A[1][1]) * f); c.stroke(); } }
  torch(x, y, z, lights) {
    const c = this.c, S0 = sprites(), [sx, sy] = this.proj(x, y, z), s = this.P.s, t = this.t;
    c.strokeStyle = '#2a1a10'; c.lineWidth = Math.max(1.5, s * .03); c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, sy - s * .25); c.stroke();
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { const hh = s * (.26 + Math.sin(t * 17 + k * 2 + x) * .05), ww = hh * .5; c.drawImage(S0.flame, sx - ww / 2 + (k - 1) * 2, sy - s * .25 - hh, ww, hh * 1.05); }
    c.globalCompositeOperation = 'source-over';
    lights.push([S0.warm, x, y + .3, z, 2.4 + Math.sin(t * 9 + x) * .1, .9]); lights.push([S0.fire, x, y + .35, z, .7, .6]);
  }
  house(x, z) {
    const c = this.c, S0 = sprites(), w = .36, d = .3, h = .55;
    this.box([x - w, z - d, x + w, z + d], 0, h);
    // eenvoudig zadeldak als twee vlakken
    const R1 = [this.proj(x - w - .06, h, z - d - .06), this.proj(x + w + .06, h, z - d - .06), this.proj(x + w + .06, h + .45, z), this.proj(x - w - .06, h + .45, z)];
    const R2 = [this.proj(x - w - .06, h, z + d + .06), this.proj(x + w + .06, h, z + d + .06), this.proj(x + w + .06, h + .45, z), this.proj(x - w - .06, h + .45, z)];
    for (const [Q, l] of [[R1, .9], [R2, .7]]) { this.texQuad(Q[0], Q[1], Q[2], Q[3], S0.thatch, .84, .55); c.fillStyle = `rgba(0,0,0,${1 - l - .05})`; c.beginPath(); c.moveTo(Q[0][0], Q[0][1]); for (const p of Q) c.lineTo(p[0], p[1]); c.fill(); }
    const wdw = this.proj(x + .1, .28, z + d * (this.P.ca > 0 ? 1 : -1)); c.fillStyle = '#ffb860'; c.fillRect(wdw[0] - 3, wdw[1] - 3, 6, 6);
  }
  banner(x, z) { const c = this.c, t = this.t, [sx, sy] = this.proj(x, 0, z), s = this.P.s; c.fillStyle = '#4a4438'; c.beginPath(); c.ellipse(sx, sy, s * .22, s * .22 * this.P.k, 0, 0, TAU); c.fill(); c.strokeStyle = '#2a1c10'; c.lineWidth = Math.max(1.5, s * .03); c.beginPath(); c.moveTo(sx + s * .25, sy); c.lineTo(sx + s * .25, sy - s * 1.5); c.stroke(); c.fillStyle = '#7a1e1a'; c.beginPath(); c.moveTo(sx + s * .25, sy - s * 1.5); for (let k = 0; k <= 6; k++) c.lineTo(sx + s * (.25 + k * .08), sy - s * 1.5 + Math.sin(t * 3 + k) * s * .03); for (let k = 6; k >= 0; k--) c.lineTo(sx + s * (.25 + k * .08), sy - s * 1.2 + Math.sin(t * 3 + k) * s * .03); c.fill(); }
  person(x, z, k) { const c = this.c, [sx, sy] = this.proj(x, 0, z), s = this.P.s * .9; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(sx + 3, sy, s * .12, s * .05, 0, 0, TAU); c.fill(); c.fillStyle = k ? '#4a4232' : '#3a3a44'; c.beginPath(); c.moveTo(sx - s * .11, sy); c.quadraticCurveTo(sx - s * .1, sy - s * .3, sx, sy - s * .42); c.quadraticCurveTo(sx + s * .1, sy - s * .3, sx + s * .11, sy); c.fill(); c.fillStyle = '#b08868'; c.beginPath(); c.arc(sx + s * .01, sy - s * .44, s * .05, 0, TAU); c.fill(); c.fillStyle = k ? '#4a4232' : '#3a3a44'; c.beginPath(); c.arc(sx, sy - s * .46, s * .06, Math.PI, 0); c.fill(); if (!k) { c.fillStyle = '#ffc070'; c.fillRect(sx + s * .1, sy - s * .24, s * .05, s * .06); } }
  tree(p) { const c = this.c, img = this.treeVar[p.v], [sx, sy] = this.proj(p.x, 0, p.z), s = this.P.s * p.s * 1.35; c.drawImage(img, sx - s * .5, sy - s * 1.19, s, s * 1.25); }
  rock(p) { const c = this.c, [sx, sy] = this.proj(p.x, 0, p.z), s = this.P.s * p.r; c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(sx + s * .4, sy + s * .1, s * 1.1, s * .45, 0, 0, TAU); c.fill(); const pts = p.pts.map((q, k) => { const a = k / p.pts.length * TAU; return [sx + Math.cos(a) * s * q, sy - s * .4 + Math.sin(a) * s * .7 * q]; }); c.fillStyle = '#3a4046'; c.beginPath(); c.moveTo(...pts[0]); for (const q of pts) c.lineTo(...q); c.fill(); c.save(); c.translate(sx - s * .12, sy - s * .52); c.scale(.75, .72); c.translate(-sx, -sy + s * .4); c.fillStyle = '#6c757b'; c.beginPath(); c.moveTo(...pts[0]); for (const q of pts) c.lineTo(...q); c.fill(); c.restore(); }
  dispose() {}
}
