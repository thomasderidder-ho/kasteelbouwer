// Trailer van 20 s uit de echte engine: stapklok, beeld per beeld, muziek en geluid vooraf berekend met dezelfde audiocode.
// Gebruik: node tools/trailer.mjs [uit.mp4] [fps]
import puppeteer from 'puppeteer-core';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [out = '/mnt/project-files/kasteel/spel/trailer.mp4', fps = 24] = process.argv.slice(2);
const FPS = +fps, T = 20, dir = '/tmp/trailer'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto('http://localhost:8125/?klok=stap&bewaar', { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 2500));
// voorbereiding in de pagina: een burcht op de vrije rots, en een tekstlaag
await p.evaluate(() => {
  localStorage.clear();
  const st = document.createElement('style'); st.textContent = `#tt{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;z-index:50;text-align:center;color:#f6e6c6;text-shadow:0 2px 18px rgba(0,0,0,.55)}
  #tt h1{font-family:'Alegreya SC',serif;font-size:84px;margin:0;letter-spacing:.03em} #tt p{font-family:'Alegreya Sans',sans-serif;font-size:30px;margin:8px 0 0;background:rgba(40,28,18,.45);padding:6px 18px;border-radius:10px}
  body.film #spelui #boven,body.film #links,body.film #rechts,body.film #melding,body.film #geluidknop{visibility:hidden}
  body.film2 #spelui{visibility:hidden}`;
  document.head.append(st); const d = document.createElement('div'); d.id = 'tt'; document.body.append(d);
  window.TT = (h, s, o = 1) => { d.innerHTML = h ? `<h1>${h}</h1>${s ? `<p>${s}</p>` : ''}` : (s ? `<p style="font-size:34px">${s}</p>` : ''); d.style.opacity = o; };
  // burcht op de vrije rots: muur langs de rand van het plateau, torens op de hoeken, een poort naar de weg
  window.burcht = () => {
    const lv = KB.G.lv, K = KB.K, s = KB.G.s, edge = [];
    for (let i = 0; i < lv.N; i++) if (lv.lev[i] >= 2 && lv.zone[i] && K.nb6(lv, i).some(j => lv.lev[j] < 2)) edge.push(i);
    const road = lv.terrain.findIndex((t, i) => t === 'weg' && lv.lev[i] >= 1);
    const gate = edge.reduce((a, i) => (K.dist(lv, i, road) < K.dist(lv, a, road) ? i : a), edge[0]);
    for (const i of edge) { K.act(s, 'optrekken', i); K.act(s, 'optrekken', i); }
    edge.forEach((i, k) => { const nbs = K.nb6(lv, i).filter(j => edge.includes(j)).length; if (nbs <= 1 || k % 5 === 0) { K.act(s, 'optrekken', i); if (k % 2) K.act(s, 'optrekken', i); } });
    K.act(s, 'poort', gate); for (const j of K.nb6(lv, gate)) if (s.h[j] && !s.gate[j]) K.act(s, 'fakkel', j);
    s.log.length = 0; KB.view.update(s); return { edge: edge.length, gate };
  };
});
const ev = (fn, ...a) => p.evaluate(fn, ...a);
const shot = async k => { await p.screenshot({ path: `${dir}/f${String(k).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 88 }); };
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const events = []; let frame = 0;
async function run(sec, perFrame) { const n = Math.round(sec * FPS); for (let k = 0; k < n; k++) { const u = k / n; await perFrame(u, k); await ev(() => KB.step(1, 1 / 24)); await shot(frame++); } }

// 1. titel boven de burcht in het gouden uur (0–3,5 s)
await ev(() => { document.body.classList.add('film', 'film2'); KB.vrij('heer'); KB.view.setTime(.64); burcht(); });
let tSec = 0; events.push([0.3, 'poort']);
await run(3.5, async u => ev((u) => { const c = KB.view.cam; c.az = -1.25 + u * .45; c.el = .5 + u * .08; c.dist = 62 - u * 8; TT('Kasteelbouwer', u > .25 ? 'een burcht in de bergen boven de zee' : '', Math.min(1, u * 4) * (u > .85 ? (1 - u) / .15 : 1)); }, u));
tSec += 3.5;
// 2. zelf bouwen: o02, steen per steen (3,5–8 s)
await ev(() => { TT('', ''); document.body.classList.remove('film2'); KB.load('o02', 'oliver'); KB.view.fitCamera(); KB.view.cam.dist *= .82; });
const sol = await ev(() => KB.G.meta.solution);
const per = 4.5 / (sol.length + 1);
await run(4.5, async (u, k) => {
  const t = k / FPS, n = Math.floor(t / per);
  await ev((n, sol, u) => { const c = KB.view.cam; c.az = KB.view.homeCam.az - .25 + u * .35; while (KB.done < n && KB.done < sol.length) { const [op, x, y] = sol[KB.done++]; KB.act(op, x, y); } if (u < .5) TT('', 'Veeg een muur. Hak er een poort in.'); else TT('', ''); }, n, sol, u);
});
for (let k = 0; k < sol.length; k++) events.push([tSec + per * (k + 1), sol[k][0] === 'poort' ? 'poort' : 'steen', { h: 2 }]);
tSec += 4.5;
// 3. test: rovers stuiten op de muur, de herders lopen door de poort (8–12 s)
await ev(() => { const v = KB.view, lv = KB.G.lv, [x, z] = v.cellXZ(lv.marks.V[0]); v.cam.tx = x; v.cam.tz = z; v.cam.dist = v.homeCam.dist * .55; v.cam.el = .75; KB.testing = KB.test(); });
events.push([tSec + .1, 'rover'], [tSec + 3.6, 'gelukt']);
await run(4, async u => ev(u => { const c = KB.view.cam; c.az += .002; TT('', u < .45 ? 'Druk op Test. Houdt je burcht stand?' : ''); }, u));
tSec += 4;
// 4. de nacht valt op de lantaarnrots (12–15 s)
await ev(() => { TT('', ''); document.body.classList.add('film2'); KB.load('o04', 'oliver'); KB.solve(); KB.view.fitCamera(); KB.view.cam.dist *= .7; KB.view.cam.el = .62; KB.view.nightTarget = 1; });
events.push([tSec + .2, 'fakkel']);
await run(3, async u => ev(u => { const c = KB.view.cam; c.az = KB.view.homeCam.az + .4 - u * .3; TT('', u > .2 && u < .9 ? 'Licht bij de poort, als het nacht wordt.' : ''); }, u));
tSec += 3;
// 5. seizoenen en regen over de burcht (15–18 s)
await ev(() => { TT('', ''); KB.vrij('heer'); burcht(); KB.view.setTime(.6); KB.view.setSeason('herfst'); KB.view.setRain(true); KB.view.cam.el = .38; KB.view.cam.dist = 40; });
await run(3, async u => ev(u => { const c = KB.view.cam; c.az = .4 + u * .5; if (u > .5) KB.view.setSeason('winter'); TT('', u > .15 ? 'Regen, seizoenen, en een burcht die oud wordt.' : ''); }, u));
tSec += 3;
// 6. slot (18–20 s)
await ev(() => { KB.view.setRain(false); KB.view.setSeason('zomer'); KB.view.setTime(.72); });
await run(2, async u => ev(u => { const c = KB.view.cam; c.az = -.6 + u * .2; c.el = .7 + u * .2; c.dist = 70 + u * 10; TT('Kasteelbouwer', 'voor Klaus en Oliver', Math.min(1, u * 3)); }, u));
console.log('beelden', frame);
// geluid
const wav = await ev(async (ev) => { const r = await KB.sound.renderOffline(20, ev); return r; }, events);
fs.writeFileSync(`${dir}/geluid.wav`, Buffer.from(wav, 'base64'));
await b.close();
execFileSync('/usr/bin/ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/f%04d.jpg`, '-i', `${dir}/geluid.wav`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k', '-af', 'afade=t=in:d=0.4,afade=t=out:st=19:d=1', '-vf', 'fade=t=in:d=0.4,fade=t=out:st=19.4:d=0.6', '-shortest', out]);
console.log('trailer', out);
