// Eén testspel: node tools/speeltest.mjs <type> <eiland> <zaad> [minuten] [breedte]x[hoogte]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const [type = 'braaf', eiland = '11', zaad = '1', min = '60', maat = '1280x800'] = process.argv.slice(2);
const [VW, VH] = maat.split('x').map(Number), naam = `${type}-e${eiland}-z${zaad}`, uit = (process.env.UIT || '/tmp/speel/') + naam; fs.mkdirSync(uit, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const p = await b.newPage({ viewport: { width: VW, height: VH } });
const fouten = []; p.on('pageerror', e => fouten.push('pageerror: ' + (e.stack || e.message).slice(0, 400))); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) fouten.push('console: ' + m.text().slice(0, 300)); });
const t0 = Date.now();
await p.goto(`http://localhost:${process.env.PORT || 8150}/?eiland=${eiland}`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__klaar || window.__fout, { timeout: 240000 }).catch(() => fouten.push('timeout bij laden'));
const laad = (Date.now() - t0) / 1000;
await p.addScriptTag({ path: new URL('./agent.js', import.meta.url).pathname });
await p.evaluate(([t, z]) => SPELER.start(t, +z), [type, zaad]);
const punten = [...[1, 5, 15, 30, 45].filter(m => m < +min), +min]; let stand;
for (const m of punten) { if (m > +min) break; try { stand = await p.evaluate(m => SPELER.minuut(m), m); } catch (e) { fouten.push('runner: ' + e.message.slice(0, 300)); break; } await p.screenshot({ path: `${uit}/m${String(m).padStart(2, '0')}.jpg`, quality: 70 }); const tl = await p.evaluate(() => SPELER.log()).catch(() => null); if (tl) fs.writeFileSync(uit + '/log.json', JSON.stringify({ type, eiland, zaad, laad, echt: (Date.now() - t0) / 1000, stand, fouten, deels: m, ...tl }, null, 1)); }
const log = await p.evaluate(() => SPELER.log()).catch(e => ({ fout: e.message }));
if (!log.fout) fs.writeFileSync(uit + '/log.json', JSON.stringify({ type, eiland, zaad, laad, echt: (Date.now() - t0) / 1000, stand, fouten, ...log }, null, 1));
console.log(naam, JSON.stringify(stand), 'fouten', fouten.length + (log.fouten?.length || 0), 'vreemd', log.vreemd?.length, 'echt', Math.round((Date.now() - t0) / 1000) + 's');
await b.close();
