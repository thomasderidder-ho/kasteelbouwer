/* Voorgrondlaag: donkere takken en varens aan de rand van het beeld. Schuift sneller mee dan de wereld (parallax). */
import { rng } from './core.js';
const TAU = Math.PI * 2;
export class Foreground {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.t = 0; this.make(); }
  make() {
    const R = rng(4242), mkC = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    // tak met bladeren, van linksboven naar binnen
    const branch = (seed, w, h, flip) => {
      const r = rng(seed), cv = mkC(w, h), x = cv.getContext('2d'); if (flip) { x.translate(w, 0); x.scale(-1, 1); }
      const leaf = (px, py, s, a) => { x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * .5, -s * .35, s, 0); x.quadraticCurveTo(s * .5, s * .35, 0, 0); x.fill(); x.restore(); };
      const limb = (x0, y0, a, len, wd, depth) => {
        const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
        x.strokeStyle = '#050706'; x.lineWidth = wd; x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2 + r.range(-20, 20), (y0 + y1) / 2 + r.range(-10, 20), x1, y1); x.stroke();
        x.fillStyle = '#060908';
        for (let k = 0; k < 14 - depth * 3; k++) { const t = r.range(.3, 1); leaf(x0 + (x1 - x0) * t + r.range(-14, 14), y0 + (y1 - y0) * t + r.range(-10, 16), r.range(18, 34), a + r.range(-1.2, 1.4)); }
        if (depth < 3) for (let k = 0; k < 2; k++) limb(x1, y1, a + r.range(-.7, .8), len * r.range(.5, .75), wd * .6, depth + 1);
      };
      limb(-10, r.range(10, 60), r.range(.15, .45), w * .45, 16, 0);
      limb(-10, r.range(80, 140), r.range(.05, .3), w * .35, 10, 1);
      // maanrand op enkele bladeren
      x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(120,150,190,.18)'); g.addColorStop(.4, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      return cv;
    };
    const ferns = (seed, w, h) => { const r = rng(seed), cv = mkC(w, h), x = cv.getContext('2d'); x.fillStyle = '#040605';
      for (let k = 0; k < 26; k++) { const bx = r.range(0, w), hh = r.range(h * .35, h * .95), lean = r.range(-.5, .5); x.beginPath(); x.moveTo(bx - 5, h); x.quadraticCurveTo(bx + lean * hh * .4, h - hh * .6, bx + lean * hh, h - hh); x.quadraticCurveTo(bx + lean * hh * .4 + 4, h - hh * .5, bx + 5, h); x.fill(); }
      return cv; };
    this.parts = [{ img: branch(11, 560, 360, false), ax: 0, ay: 0, d: 1.0 }, { img: branch(23, 520, 320, true), ax: 1, ay: 0, d: .8 }, { img: ferns(5, 900, 160), ax: .5, ay: 1, d: 1.3 }];
  }
  resize(w, h) { this.DPR = Math.min(2, devicePixelRatio || 1); this.W = w; this.H = h; this.cv.width = w * this.DPR | 0; this.cv.height = h * this.DPR | 0; }
  draw(dt, az, parallax, zoom = 1) {
    this.t += dt; const c = this.c, W = this.W, H = this.H, p = parallax / 100;
    c.setTransform(this.DPR, 0, 0, this.DPR, 0, 0); c.clearRect(0, 0, W, H);
    if (p <= .02) return;
    const s = Math.min(1.2, Math.max(.55, W / 1400));
    for (const q of this.parts) {
      const w = q.img.width * s, h = q.img.height * s, sway = Math.sin(this.t * .7 + q.d * 3) * 6 * q.d;
      const shift = (((az * 140 * q.d * p) % (W * .5)) + W * .5) % (W * .5) - W * .25;
      let x = q.ax === 0 ? -w * .15 : q.ax === 1 ? W - w * .85 : W / 2 - w / 2, y = q.ay === 0 ? -h * .12 : H - h * .8;
      x += q.ax === .5 ? shift * 1.4 : shift * .35; y += q.ay === 0 ? -(1 - p) * h * .5 : (1 - p) * h * .6;
      c.globalAlpha = Math.min(1, p * 1.4) * .95;
      c.drawImage(q.img, x + sway, y + Math.cos(this.t * .5 + q.d) * 3, w * (zoom > 1.6 ? 1.1 : 1), h);
    }
    c.globalAlpha = 1;
  }
}
