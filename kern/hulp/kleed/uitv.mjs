/* node uitv.mjs <json figuur> <houding> <uit.json>: lijf en tuniek van staan naar zitten, punt per punt, voor Blender */
import { open } from './open.mjs'; import fs from 'fs';
const { p, stop, fout } = await open(400, 300, 's=rust&houding=1', 'stap.html'); await p.waitForFunction(() => ST.Fi.nabij.klaar, null, { timeout: 90000 });
const r = await p.evaluate(async ([wie, id, houding, N]) => {
  const F = await import(new URL('js/kamp/figuur.js', location.href).href), L = await import(new URL('js/jaar1/levend.js', location.href).href), f = F.figuur(wie, id), Fi = ST.Fi;
  ST.S.speelt = false; Object.assign(ST.C, { x: 0, z: 0, y: .5, az: 0, el: .1, r: 2 }); ST.beeld(.001); const cam = window.__cam;
  const T3 = await import('three'), oogC = new T3.PerspectiveCamera(30, 1, .1, 100); oogC.position.set(0, 1, 2); oogC.updateMatrixWorld(); const gang = L.maakLevend(() => 0, F.gangMens(f)), wz = { a: houding, b: houding, m: 0 }; let v = null; const beeld = [];
  for (let i = 0; i <= N; i++) { const m = Math.min(1, i / (N - 12)); Fi.nabij.zetOog(oogC); Fi.begin(); const st = gang.stap({ x: 0, z: 0, a: 0 }, 1 / 24); Fi.teken(f, { gang: st, dist: 1, t: 3, werk: 'neer', meng: m, wz }); Fi.eind(); v = Fi.nabij.vakken.find(v => v.f?.id === id); if (!v) throw Error('geen vak'); const nb = v.uni.uBot.value.image, rij = nb.width * 4; beeld.push(Array.from(nb.data.slice(v.rij * rij, (v.rij + 1) * rij))); }
  const g = v.p.lijf[0], A = k => Array.from(g.attributes[k].array); return { P: A('position'), Bo: A('aBot'), G: A('aGew'), S: A('aDeel'), I: Array.from(g.index.array), beeld, maat: v.uni.uMaat.value.toArray(), lig: v.uni.uLig.value.toArray(), rokLang: f.rokLang, L: f.lengte };
}, [JSON.parse(process.argv[2]), +(process.env.ID || 53), +process.argv[3], +(process.env.N || 60)]).catch(e => { console.log(e.message.slice(0, 600)); });
if (r) { fs.writeFileSync(process.argv[4], JSON.stringify(r)); console.log('punten', r.P.length / 3, 'driehoeken', r.I.length / 3, 'beelden', r.beeld.length, r.beeld[0].length, 'maat', r.maat, 'lig', r.lig, r.rokLang); } console.log('fouten', fout.length); await stop();
