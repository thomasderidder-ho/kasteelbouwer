import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [VW, VH] = [+(process.env.VW || 1280), +(process.env.VH || 800)];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const p = await b.newPage({ viewport: { width: VW, height: VH } });
const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.stack.slice(0,500))); p.on('console', m => { if (m.type() === 'error' || m.text().startsWith('T:')) errs.push(m.text().slice(0, 300)); });
await p.goto('http://localhost:' + (process.env.PORT || 8150) + '/' + (process.env.Q || ''), { waitUntil: 'load' });
await p.waitForFunction(() => window.__klaar || window.__fout, { timeout: 180000 }).catch(e => errs.push('timeout'));
const stappen = JSON.parse(process.argv[2] || '[]');
for (const [naam, js, wacht] of stappen) {
  let r; try { r = await p.evaluate(js); } catch (e) { r = 'FOUT ' + e.message; }
  await p.waitForTimeout(wacht ?? 2500);
  if (naam) await p.screenshot({ path: `/tmp/st/${naam}.png` });
  console.log(naam || '-', JSON.stringify(r)?.slice(0, 400));
}
console.log(errs.slice(0, 8).join('\n') || 'geen fouten'); await b.close();
