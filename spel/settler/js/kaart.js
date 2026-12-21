/* De eilandkaart: een zoombare overlay (Thomas 21 dec 22:11: vindplaatsen eerst kort in de wereld, daarna op de kaart,
   met een knop om ze weer in de wereld te tonen; de verkenners kunnen gevolgd worden).
   maakKaart({ W, R, K, data, naar, volg, toonInWereld }) → { open, sluit, open?, wissel }
   data() geeft wat er nu te tekenen valt: { ontdekt, dorp: [[cel, gebruik]], werven: [{cel, naam}], vind: [{cel, soort, naam}],
   plekken: [cel], verkenners: [{id, pad, pos}], kamp, landing, trek: {route, pos} } */
const ICOON = { bron: '💧', rivier: '〰', steen: '⛰', klei: '◍', bos: '🌲', ruine: '▣', grot: '◖', plek: '⚑', kamp: '⛺', landing: '⚓', burcht: '♜' };
export const VIND_ICOON = ICOON;

export function maakKaart({ W, R, K, data, naar, volg, toonInWereld, wereldAan }) {
  // de achtergrond: één keer, 2 px per cel, kleur uit soort en hoogte
  const S = 2, xs = [], zs = []; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < W.N; i++) { const x = W.cx(i), z = W.cz(i); xs.push(x); zs.push(z); if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const sch = S * W.W / (x1 - x0 + 1e-6), BW = Math.ceil((x1 - x0) * sch) + S, BH = Math.ceil((z1 - z0) * sch) + S;
  const px = i => (xs[i] - x0) * sch, pz = i => (zs[i] - z0) * sch;
  const basis = document.createElement('canvas'); basis.width = BW; basis.height = BH;
  { const g = basis.getContext('2d'), img = g.createImageData(BW, BH), d = img.data;
    const kleur = i => { const k = W.kind[i], hh = R.hoogte?.[i] ?? 0;
      if (k === K.ZEE) { const ondiep = (W.shore?.[i] | 0) >= 3; return ondiep ? [120, 170, 186] : [72, 118, 146]; }
      if (k === K.RIVIER) return [86, 140, 170];
      if (k === K.STRAND) return [226, 211, 172];
      if (k === K.ROTS) return [150 + hh * 40, 142 + hh * 38, 128 + hh * 34];
      const bos = Math.min(1, (R.hout?.[i] ?? 0) * 1.2), l = .78 + hh * .3;
      return [(176 - bos * 70) * l, (172 - bos * 30) * l, (120 - bos * 40) * l]; };
    for (let i = 0; i < W.N; i++) { const c = kleur(i), X = Math.round(px(i)), Z = Math.round(pz(i));
      for (let a = -1; a <= S; a++) for (let b = -1; b <= S; b++) { if (X + a < 0 || X + a >= BW || Z + b < 0 || Z + b >= BH) continue; const o = ((Z + b) * BW + X + a) * 4; if (d[o + 3] && (a < 0 || b < 0 || a === S || b === S)) continue; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } }
    g.putImageData(img, 0, 0); }

  const laag = document.createElement('canvas'); laag.width = BW; laag.height = BH; let laagSleutel = '';
  const doos = document.createElement('div'); doos.id = 'eilandkaart'; doos.hidden = true;
  doos.innerHTML = `<div class="kk-top glas"><b>Het eiland</b><span class="kk-uitleg">Sleep en zoom. Tik op een teken.</span>
    <button class="knop licht" id="kkWereld" title="Vindplaatsen in de wereld tonen (V)"></button><button class="knop licht" id="kkVolg" hidden>👁 Volg de verkenners</button><button class="knop licht" id="kkDicht" aria-label="Sluit de kaart">✕</button></div>
    <canvas id="kkDoek"></canvas><div class="kk-info glas" hidden></div>`;
  document.body.append(doos);
  const doek = doos.querySelector('#kkDoek'), ctx = doek.getContext('2d'), info = doos.querySelector('.kk-info');
  let zoom = 1, ox = 0, oz = 0, open = false, kies = null, iconen = [];
  const pas = () => { const r = devicePixelRatio || 1; doek.width = innerWidth * r; doek.height = innerHeight * r; doek.style.width = innerWidth + 'px'; doek.style.height = innerHeight + 'px'; };
  const passend = () => { pas(); const r = devicePixelRatio || 1, z = Math.min(doek.width / BW, (doek.height - 80 * r) / BH) * .94; zoom = z; ox = (doek.width - BW * z) / 2; oz = (doek.height - BH * z) / 2 + 30 * r; };
  const naarScherm = i => [ox + (px(i) + S / 2) * zoom, oz + (pz(i) + S / 2) * zoom];

  function teken() {
    if (!open) return; const D = data(), r = devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#2f4d61'; ctx.fillRect(0, 0, doek.width, doek.height);
    ctx.imageSmoothingEnabled = zoom < 2; ctx.drawImage(basis, ox, oz, BW * zoom, BH * zoom);
    // nevel en dorp in een laag op de schaal van de achtergrond: zacht uitvergroot, geen streepjes
    const sl = D.ontdekt.reduce((n, v) => n + v, 0) + ':' + D.dorp.length;
    if (sl !== laagSleutel) { laagSleutel = sl; const g = laag.getContext('2d'); g.clearRect(0, 0, BW, BH);
      for (let i = 0; i < W.N; i++) { if (W.kind[i] === K.ZEE) continue; const v = D.ontdekt[i]; if (v >= 2) continue; g.fillStyle = v ? 'rgba(238,236,230,.55)' : 'rgba(238,236,230,.93)'; g.fillRect(px(i) - .5, pz(i) - .5, S + 1, S + 1); }
      const GK = { akker: '#c9a94e', tuin: '#7fa05a', weide: '#9cbf6a', hooi: '#b9c46a', gaard: '#6f8f4a', huis: '#b0563c', weg: '#d9cfb8', pad: '#d9cfb8', plein: '#e6dcc6' };
      for (const [i, u] of D.dorp) { g.fillStyle = GK[u] || '#c8b08a'; g.fillRect(px(i) - .5, pz(i) - .5, S + 1, S + 1); } }
    ctx.imageSmoothingEnabled = true; ctx.drawImage(laag, ox, oz, BW * zoom, BH * zoom);
    const c = S * zoom + 1;
    for (const w of D.werven) { const [X, Z] = naarScherm(w.cel); ctx.fillStyle = w.klaar ? '#8e3f2c' : '#e2a65e'; const q = Math.max(3 * r, c * 1.4); ctx.fillRect(X - q / 2, Z - q / 2, q, q); }
    // routes van de verkenners en de trek
    ctx.lineWidth = 2 * r; ctx.setLineDash([5 * r, 4 * r]);
    for (const v of D.verkenners) { ctx.strokeStyle = 'rgba(110,62,62,.85)'; ctx.beginPath(); v.pad.forEach((cel, k) => { const [X, Z] = naarScherm(cel); k ? ctx.lineTo(X, Z) : ctx.moveTo(X, Z); }); ctx.stroke(); }
    ctx.setLineDash([]);
    // tekens
    iconen = []; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${Math.round(15 * r)}px system-ui, sans-serif`;
    const zet = (cel, ico, naam, soort) => { const [X, Z] = naarScherm(cel); iconen.push({ X, Z, cel, naam, soort });
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(X, Z, 11 * r, 0, 7); ctx.fill(); ctx.strokeStyle = kies?.cel === cel ? '#2f8f4e' : 'rgba(30,35,40,.35)'; ctx.lineWidth = (kies?.cel === cel ? 3 : 1) * r; ctx.stroke();
      ctx.fillStyle = '#1d2328'; ctx.fillText(ico, X, Z + r); };
    if (D.landing != null) zet(D.landing, ICOON.landing, 'De aanlegplaats', 'landing');
    if (D.kamp != null && D.fase !== 'spel') zet(D.kamp, ICOON.kamp, 'Het kamp', 'kamp');
    for (const f of D.vind) zet(f.cel, ICOON[f.soort] || '•', f.naam, f.soort);
    for (const p of D.plekken) zet(p, ICOON.plek, 'Een goede plek om te wonen', 'plek');
    for (const v of D.verkenners) { const cel = v.pad[Math.floor(v.pos)]; const [X, Z] = naarScherm(cel); iconen.push({ X, Z, cel, naam: 'De verkenners', soort: 'verkenner', id: v.id });
      ctx.fillStyle = '#6e3e3e'; ctx.beginPath(); ctx.arc(X, Z, 6 * r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * r; ctx.stroke(); }
    if (D.dorpCel != null) zet(D.dorpCel, '⌂', D.dorpNaam || 'Het dorp', 'dorp');
    doos.querySelector('#kkVolg').hidden = !D.verkenners.length;
    doos.querySelector('#kkWereld').textContent = wereldAan() ? '◉ Tekens in de wereld' : '○ Tekens in de wereld';
  }
  // slepen, zoomen (wiel en twee vingers), tikken
  const vingers = new Map(); let sleep = null, knijp = null, bewogen = 0;
  doek.addEventListener('pointerdown', e => { doek.setPointerCapture(e.pointerId); vingers.set(e.pointerId, [e.clientX, e.clientY]); bewogen = 0;
    if (vingers.size === 1) sleep = [e.clientX, e.clientY, ox, oz]; else if (vingers.size === 2) { const [a, b] = [...vingers.values()]; knijp = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom, ox, oz, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; sleep = null; } });
  doek.addEventListener('pointermove', e => { if (!vingers.has(e.pointerId)) return; vingers.set(e.pointerId, [e.clientX, e.clientY]); const r = devicePixelRatio || 1;
    if (knijp && vingers.size === 2) { const [a, b] = [...vingers.values()], f = Math.hypot(a[0] - b[0], a[1] - b[1]) / knijp.d; zoomRond(knijp.mx * r, knijp.my * r, knijp.zoom * f, knijp); bewogen += 10; teken(); }
    else if (sleep) { const dx = e.clientX - sleep[0], dy = e.clientY - sleep[1]; bewogen = Math.max(bewogen, Math.hypot(dx, dy)); ox = sleep[2] + dx * r; oz = sleep[3] + dy * r; teken(); } });
  const los = e => { vingers.delete(e.pointerId); if (vingers.size < 2) knijp = null; if (!vingers.size) { if (bewogen < 6) tik(e); sleep = null; } };
  doek.addEventListener('pointerup', los); doek.addEventListener('pointercancel', e => { vingers.delete(e.pointerId); sleep = null; knijp = null; });
  doek.addEventListener('wheel', e => { e.preventDefault(); const r = devicePixelRatio || 1; zoomRond(e.clientX * r, e.clientY * r, zoom * Math.exp(-e.deltaY * .0015)); teken(); }, { passive: false });
  function zoomRond(mx, my, z, van = { zoom, ox, oz }) { z = Math.max(.5, Math.min(14, z)); const k = z / van.zoom; ox = mx - (mx - van.ox) * k; oz = my - (my - van.oz) * k; zoom = z; }
  function tik(e) { const r = devicePixelRatio || 1, X = e.clientX * r, Z = e.clientY * r; let best = null, bd = 22 * r;
    for (const ic of iconen) { const d = Math.hypot(ic.X - X, ic.Z - Z); if (d < bd) { bd = d; best = ic; } }
    kies = best; if (!best) { info.hidden = true; teken(); return; }
    info.hidden = false; info.innerHTML = `<span>${best.naam}</span><button class="knop licht" id="kkGa">Ga erheen</button>${best.soort === 'verkenner' ? '<button class="knop licht" id="kkVolg2">👁 Volg</button>' : ''}`;
    info.querySelector('#kkGa').onclick = () => { sluit(); naar(best.cel); };
    const v2 = info.querySelector('#kkVolg2'); if (v2) v2.onclick = () => { sluit(); volg(best.id); };
    teken(); }
  doos.querySelector('#kkDicht').onclick = () => sluit();
  doos.querySelector('#kkWereld').onclick = () => { toonInWereld(); teken(); };
  doos.querySelector('#kkVolg').onclick = () => { const v = data().verkenners[0]; sluit(); if (v) volg(v.id); };
  addEventListener('resize', () => { if (open) { passend(); teken(); } });
  let klok = 0;
  function openKaart() { open = true; doos.hidden = false; info.hidden = true; kies = null; passend(); teken(); clearInterval(klok); klok = setInterval(teken, 500); }
  function sluit() { open = false; doos.hidden = true; clearInterval(klok); }
  return { open: openKaart, sluit, get isOpen() { return open; }, wissel: () => open ? sluit() : openKaart(), teken };
}
