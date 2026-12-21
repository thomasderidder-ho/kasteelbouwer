import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 });
const t0=Date.now(); await p.goto('http://localhost:8123/?style=voxel'); await p.waitForFunction(()=>window.__proef&&window.__proef.world.renderer.info.render.triangles>0,{timeout:60000});
const per = await p.evaluate(()=>{const o=[];window.__proef.world.scene.traverse(m=>{if(m.isMesh&&m.geometry){const g=m.geometry;const n=(g.index?g.index.count:g.attributes.position.count)/3;if(n>5000)o.push([m.parent===window.__proef.world.pieceGroup?'stukken':'?',Math.round(n),m.castShadow])}});return o});console.log(JSON.stringify(per));console.log('klaar na', Date.now()-t0,'ms', JSON.stringify(await p.evaluate(()=>window.__proef.world.renderer.info.render)));
await b.close();
