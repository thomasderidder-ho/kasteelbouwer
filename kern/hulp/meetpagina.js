/* Meetpagina: meet het laden per stap en daarna de kost per beeld, oud en licht. Dit script draait vóór het spel. */
(() => {
  addEventListener('error', e => { if (!window.__klaar) window.__fout ??= e.message || 'onbekende fout'; });
  window.__q = '?eiland=11&nieuw&gids=0&vast=1';
  const T = window.__mT = { gl: { vertalen: 0, sturen: 0, tekens: 0, progs: 0, laatste: 0 }, haper: [], start: performance.now() };
  // elk beeld onder controle houden
  const echt = window.requestAnimationFrame.bind(window); let q = [], hand = false, id = 1;
  window.requestAnimationFrame = f => { if (!hand) return echt(f); q.push(f); return id++; }; window.__echtRaf = echt;
  window.__hand = v => { hand = v; if (!v) { const l = q; q = []; l.forEach(f => echt(f)); } };
  const px = new Uint8Array(4); window.__stap = () => { const t0 = performance.now(), l = q; q = []; for (const f of l) f(performance.now()); const t1 = performance.now(), g = KS.B.renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return [t1 - t0, performance.now() - t0]; };
  // grafische opdrachten klokken
  const P = WebGL2RenderingContext.prototype, G = T.gl; const klok = (n, sl) => { const o = P[n]; P[n] = function (...a) { const t = performance.now(), r = o.apply(this, a), d = performance.now() - t; G[sl] += d; if (sl === 'vertalen') G.laatste = performance.now(); return r; }; };
  for (const n of ['compileShader', 'linkProgram', 'getProgramParameter', 'getProgramInfoLog', 'getShaderParameter', 'getShaderInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'useProgram']) klok(n, 'vertalen');
  for (const n of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'bufferData', 'bufferSubData', 'generateMipmap']) klok(n, 'sturen');
  const ss = P.shaderSource; T.bron = []; P.shaderSource = function (s, t) { G.tekens += t.length; this.__br ??= new Map(); this.__br.set(s, t); return ss.call(this, s, t); };
  const at = P.attachShader, paar = new Map(); P.attachShader = function (p, s) { const l = paar.get(p) || []; l.push(this.__br?.get(s)); paar.set(p, l); return at.call(this, p, s); };
  const lp = P.linkProgram; P.linkProgram = function (p) { G.progs++; T.bron.push(paar.get(p)); return lp.call(this, p); };
  const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { const r = gc.call(this, k, ...a); if (/webgl/.test(k) && !T.context) T.context = performance.now(); return r; };
  const s1 = v => (v / 1000).toFixed(1).replace('.', ',') + ' s', m1 = v => v.toFixed(1).replace('.', ',') + ' ms', el = i => document.getElementById(i), zeg = t => el('mStand').textContent = t;
  const rij = (t, w, uit = '') => { const tr = document.createElement('tr'); for (const x of [t, uit ? w + ', ' + uit : w]) { const td = document.createElement('td'); td.textContent = x; tr.append(td); } el('mTab').append(tr); };
  const wacht = ms => new Promise(r => setTimeout(r, ms)), adem = () => new Promise(r => echt(() => setTimeout(r, 0)));
  const R = window.__mR = { versie: 1, wanneer: new Date().toISOString() };
  async function loop() {
    const t0 = performance.now(); while (!window.__klaar) { if (window.__fout) throw new Error('Het eiland kon niet laden: ' + window.__fout); zeg('Het eiland laadt: ' + s1(performance.now())); await wacht(200); if (performance.now() - t0 > 3e5) throw new Error('Laden duurde meer dan 5 minuten'); }
    const kl = performance.now(), g0 = { ...G }, res = performance.getEntriesByType('resource').filter(r => /\.js/.test(r.name)), dl = Math.max(0, ...res.map(r => r.responseEnd));
    // haperingen in de eerste 10 seconden
    let v = performance.now(), pv = G.progs, gv = G.vertalen; const eind = v + (window.__kort ? 500 : 10000); zeg('Het eiland staat er. Ik kijk 10 seconden of het beeld hapert.');
    await new Promise(r => { const f = () => { const n = performance.now(); if (n - v > 80) T.haper.push([Math.round(n - kl), Math.round(n - v), G.progs - pv, Math.round(G.vertalen - gv)]); v = n; pv = G.progs; gv = G.vertalen; n < eind ? echt(f) : r(); }; echt(f); });
    const gl = KS.B.renderer.getContext(), di = gl.getExtension('WEBGL_debug_renderer_info');
    R.toestel = { gpu: di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : '?', ua: navigator.userAgent, scherm: [innerWidth, innerHeight, devicePixelRatio], beeld: [gl.drawingBufferWidth, gl.drawingBufferHeight], kernen: navigator.hardwareConcurrency };
    R.laden = { totaal: kl, download: dl, context: T.context || 0, vertalen: g0.vertalen, sturen: g0.sturen, opbouw: Math.max(0, kl - dl - g0.vertalen - g0.sturen), programmas: g0.progs, tekens: g0.tekens }; R.haper = T.haper;
    rij('Grafische kaart', R.toestel.gpu.replace(/^ANGLE \(|,[^,]*\)$/g, '').slice(0, 60)); rij('Laden, totaal', s1(kl)); rij('Bestanden ophalen', s1(dl)); rij('Shaders vertalen', s1(g0.vertalen), g0.progs + ' programma’s'); rij('Naar de grafische kaart', s1(g0.sturen)); rij('Eiland opbouwen', s1(R.laden.opbouw)); rij('Haperingen in de eerste 10 s', String(T.haper.length), T.haper.length ? 'langste ' + Math.max(...T.haper.map(h => h[1])) + ' ms' : '');
    await bewaar();
    /* vertalen zonder te blokkeren: de browser vertaalt op de achtergrond, wij vragen enkel of het klaar is. Na de limiet gaan we verder met de volgende stap; wat dan nog bezig is, laten we met rust, want ook wissen wacht tot het klaar is. */
    const kan = gl.getExtension('KHR_parallel_shader_compile'), KLAAR = 0x91B1; R.versie = 2; R.stil = !!kan;
    const vertaal = async (lijst, limiet, tekst) => { if (!kan) return null; if (window.__kort) limiet = 3; const t = performance.now(), ps = lijst.map(([vs, fs]) => { const uniek = Math.random().toFixed(7), p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs.replace(/void main\s*\(\s*\)\s*\{/, `uniform float uTest;\nvoid main() { if (uTest > 9${uniek.slice(2)}.) discard;`)]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); } gl.linkProgram(p); return p; }); let open = ps, laatst = 0;
      while (open.length) { await wacht(25); open = open.filter(p => !gl.getProgramParameter(p, KLAAR)); const d = performance.now() - t; if (d - laatst > 500) { laatst = d; zeg(`${tekst} Al ${Math.round(d / 1000)} s bezig, na ${limiet} s ga ik verder.`); } if (d > limiet * 1000) break; }
      const ms = performance.now() - t, fout = ps.filter(p => !open.includes(p) && !gl.getProgramParameter(p, gl.LINK_STATUS)).length; ps.forEach(p => { if (!open.includes(p)) gl.deleteProgram(p); }); return { ms: Math.round(ms), klaar: ps.length - open.length, van: ps.length, fout }; };
    const toon = r => !r ? 'niet meetbaar' : r.klaar < r.van ? `niet klaar na ${s1(r.ms)}` : s1(r.ms), med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    // de shaders van het nieuwe spel (de kern), telkens nieuw voor de browser
    zeg('Ik vertaal de shaders van het nieuwe spel.'); try { const K = await (await fetch('./kern-shaders.json')).json(), V = R.kern = {}; V.mist = await vertaal([K.mist], 60, 'Nieuw spel, mist en lichtbundels.'); await bewaar(); V.mistLicht = await vertaal([K.mistLicht], 60, 'Nieuw spel, lichtere mist.'); await bewaar(); rij('Nieuw spel: mist en lichtbundels', toon(V.mist), 'lichtere versie ' + toon(V.mistLicht)); V.alles = await vertaal(K.kern, 90, 'Nieuw spel, alle shaders samen.'); rij('Nieuw spel: alle shaders', toon(V.alles), K.kern.length + ' programma’s'); await bewaar(); V.corsica = await vertaal(K.corsica, 60, 'Corsicaans landschap.'); rij('Extra voor Corsica', toon(V.corsica), K.corsica.length + ' programma’s'); } catch (e) { R.kernFout = String(e).slice(0, 200); }
    await bewaar();
    // beeldproef: oud en licht vanuit vier standpunten
    /* op Direct3D (Windows) duurt elke vertaling zo lang dat het beeld tientallen seconden zou stilstaan; daar meten we enkel de vorige wereld zelf. Mac en iPhone meten beide. */
    const lichtKan = !/Direct3D/.test(R.toestel.gpu) && !window.__d3d; zeg(lichtKan ? 'Ik maak de lichte versie klaar.' : 'Ik meet het beeld.'); await adem();
    const { B, G: S } = KS; KS.sticht(); S.snelTest = true; await wacht(1000); __hand(true);  window.__snap = 1; document.body.classList.add('meten');
    const { maakLichteNatuur } = await import('./licht/licht.js'), { maakLichteGrond } = await import('./licht/grond.js'), render = await (await fetch('./js/wereld/render.js')).text(), wt = await (await fetch('./js/wereld/world.js')).text(), i = wt.indexOf('export const TREES = ['), TREES = [...wt.slice(wt.indexOf('[', i), wt.indexOf(']', i)).matchAll(/'([^']+)'/g)].map(m => m[1]);
    window.__rainForce = 0; B.zetTijd({ uur: 16.2, yt: .55, meteen: true }); const kijk = () => KS.kijk(S.s.c, 45); kijk(); for (let k = 0; k < 6; k++) __stap();
    let t = performance.now(); let N, gr; const oud = []; if (lichtKan) { N = await maakLichteNatuur({ B, bron: { render, TREES } }); gr = maakLichteGrond({ B, bron: { ruis: N.ruis } }); R.bouwLicht = performance.now() - t; B.scene.add(N.groep); N.groep.visible = false; B.scene.traverse(o => { if (o.isInstancedMesh && ((o.userData.type && o.userData.feno !== undefined && o.parent !== N.groep) || N.propM.includes(o))) oud.push(o); }); }
    const ren = B.renderer, echtR = ren.render.bind(ren); let licht = false; ren.render = (s, c) => { B.V.U.uKenOn.value = 0; if (s !== B.scene || !licht) return echtR(s, c); const w = oud.map(o => o.visible); oud.forEach(o => o.visible = false); N.groep.visible = true; N.kies(B.camera); echtR(s, c); N.groep.visible = false; oud.forEach((o, k) => o.visible = w[k]); };
    R.beeld = {}; for (const [naam, tekst, dx, dy, dz] of [['laag', 'Tussen de planten', 22, 7, 16], ['dorp', 'Bij het dorp', 38, 30, 22], ['half', 'Halfver', 150, 110, 90], ['ver', 'Hele eiland', 420, 330, 270]]) {
      kijk(); const [x, y, z] = B.celXYZ(S.s.c); B.controls.target.set(x, y, z); B.camera.position.set(x + dx, y + dy, z + dz); B.controls.update(); const r = R.beeld[naam] = {};
      for (const l of lichtKan ? [false, true] : [false]) { zeg(tekst + ': ' + (l ? 'lichte' : 'oude') + ' versie meten'); await adem(); licht = l; gr?.zet(l); if (l) gr.dichtbij(x, z); for (let k = 0; k < 3; k++) __stap(); const a = [], c = [], e0 = performance.now(); while (a.length < 4 || (performance.now() - e0 < 1200 && a.length < 200)) { ren.shadowMap.needsUpdate = true; const [cpu, tot] = __stap(); a.push(tot); c.push(cpu); if (a.length % 10 === 0) await adem(); } r[l ? 'licht' : 'oud'] = [med(a), med(c), ren.info.render.triangles, ren.info.render.calls]; }
      rij(tekst, 'nu ' + m1(r.oud[0]), r.licht ? 'licht ' + m1(r.licht[0]) : 'licht niet gemeten'); await bewaar(); }
    licht = false; gr?.zet(false); __hand(false); document.body.classList.remove('meten'); await bewaar();
    // vertaalproef van de vorige wereld als laatste, telkens één keer: op Direct3D kan dit lang duren
    { const L = T.bron.filter(b => b?.[0] && b[1]).map(b => b[0].includes('gl_Position') ? b : [b[1], b[0]]), zwaar = L.reduce((a, b) => b[1].length > a[1].length ? b : a), zonder = [zwaar[0], zwaar[1].replace(/for \(int k = 0; k < 8; k\+\+\)/g, 'for (int k = 0; k < 1; k++)')]; R.vertaal2 = { tekens: zwaar[1].length }; R.vertaal2.zonderBundels = await vertaal([zonder], 60, 'Vorige wereld, zware shader zonder lichtbundels.'); await bewaar(); R.vertaal2.zwaar = await vertaal([zwaar], 60, 'Vorige wereld, zware shader met lichtbundels.'); rij('Vorige wereld: één zware shader', toon(R.vertaal2.zwaar), 'zonder lichtbundels ' + toon(R.vertaal2.zonderBundels)); }
    await bewaar(true); 
  }
  let db; async function bewaar(klaar) { try { db ??= await Promise.race([window.claude?.use?.('db'), wacht(8000).then(() => null)]); if (db) { await db.doc('metingen/' + R.wanneer.replace(/[:.]/g, '-')).set(JSON.parse(JSON.stringify(R))); R.bewaard = 1; } } catch (e) { R.dbFout = String(e).slice(0, 200); } if (klaar) { zeg(R.bewaard ? 'Klaar. De cijfers zijn bewaard, je hoeft niets door te sturen.' : 'Klaar. Bewaren lukte niet: kopieer de cijfers en plak ze in de chat.'); document.body.dataset.klaar = 1; } }
  addEventListener('DOMContentLoaded', () => { el('mKopie').onclick = async e => { try { await navigator.clipboard.writeText(JSON.stringify(R)); e.target.textContent = 'Gekopieerd'; } catch { el('mRuw').hidden = false; el('mRuw').value = JSON.stringify(R); el('mRuw').select(); } };
    loop().catch(async e => { R.fout = String(e.stack || e).slice(0, 600); await bewaar(); zeg('Gestopt: ' + e.message); document.body.dataset.klaar = 1; }); });
})();
