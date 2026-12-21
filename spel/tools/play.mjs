// Speelt met echte muis-/aanraakgebaren: node tools/play.mjs <level> <uit-prefix> [touch]
// Veegt de bewezen oplossing (optrekken als vegen per rij), tikt poorten/fakkels/bruggen, drukt Test en maakt schermafdrukken.
import puppeteer from 'puppeteer-core';
const [id = 'o02', out = '/tmp/play', touch] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport(touch ? { width: 393, height: 852, deviceScaleFactor: 1, hasTouch: true, isMobile: true } : { width: 1180, height: 820, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://localhost:8125/?level=${id}&kind=oliver`, { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 4000));
const sleep = ms => new Promise(r => setTimeout(r, ms));
// introkaart en les wegklikken
for (let k = 0; k < 3; k++) { const ok = await p.$('.sluier .knop.groot'); if (!ok) break; await ok.click(); await sleep(300); }
await p.screenshot({ path: out + '-0.png' });
const sol = await p.evaluate(() => KB.G.meta.solution);
const scr = async (x, y) => p.evaluate((x, y) => KB.cell(x, y), x, y);
const dismiss = async () => { for (let k = 0; k < 3; k++) { const ok = await p.$('.sluier .knop.groot'); if (!ok) break; await ok.click(); await sleep(250); } };
const tool = async t => { await p.evaluate(t => { [...document.querySelectorAll('.tool')].find(b => b.dataset.t === t)?.click(); }, t); await sleep(150); await dismiss(); };
const seen = new Set();
// eerst alle optrekken: aaneengesloten buren als één veeg, de rest als tik (laag per laag)
await tool('optrekken');
const ups = sol.filter(o => o[0] === 'optrekken').map(o => [o[1], o[2]]);
const adj = async (a, b) => p.evaluate((a, b) => KB.K.dist(KB.G.lv, KB.K.idx(KB.G.lv, ...a), KB.K.idx(KB.G.lv, ...b)) === 1, a, b);
const runs = []; let cur = [];
const seenL = new Set();
for (const c of ups) { const key = c.join(','); if (seenL.has(key)) { runs.push([c]); continue; } seenL.add(key); if (cur.length && await adj(cur[cur.length - 1], c)) cur.push(c); else { if (cur.length) runs.push(cur); cur = [c]; } }
if (cur.length) runs.push(cur);
const press = async pts => {
  const xy = []; for (const [x, y] of pts) xy.push(await scr(x, y));
  if (touch) { await p.touchscreen.touchStart(xy[0].x, xy[0].y); for (const c of xy.slice(1)) await p.touchscreen.touchMove(c.x, c.y); await sleep(60); await p.touchscreen.touchEnd(); }
  else { await p.mouse.move(xy[0].x, xy[0].y); await p.mouse.down(); for (const c of xy.slice(1)) await p.mouse.move(c.x, c.y, { steps: 5 }); await sleep(60); await p.mouse.up(); }
  await sleep(300);
};
for (const r of runs) await press(r);
for (const [op, x, y] of sol) if (op !== 'optrekken') { await tool(op); await press([[x, y]]); }
const st = await p.evaluate(() => KB.state());
console.log('na bouwen', JSON.stringify(st.used), 'doelen', JSON.stringify(st.live), 'min', await p.evaluate(() => KB.G.meta.min));
// kaarten (lessen) wegklikken
for (let k = 0; k < 3; k++) { const ok = await p.$('.sluier .knop.groot'); if (!ok) break; await ok.click(); await sleep(300); }
await p.screenshot({ path: out + '-1.png' });
await p.click('#testknop'); await sleep(2500); await p.screenshot({ path: out + '-2.png' });
await sleep(9000); await p.screenshot({ path: out + '-3.png' });
console.log(errs.join('\n') || 'geen fouten');
await b.close();
