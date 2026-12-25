/* Metingen in de lopende speltoestand. Wordt in de bladzijde geladen; speel.mjs roept ze op.
   Ze oordelen niet: elke melding is een plek om in bewegend beeld na te kijken. */
window.METERS = (() => {
  const P = PROEF, rond = (v, n = 1) => +v.toFixed(n), draai = a => Math.atan2(Math.sin(a), Math.cos(a));
  const hoog = (x, z) => { const l = P.beeld.kern.land; return l.hoog ? l.hoog(x, z) : l.op(x, z); };
  const wezens = () => { const R = P.R, L = []; R.wie.forEach((w, i) => L.push(['mens ' + i, w])); (R.kinderen || []).forEach((w, i) => L.push(['kind ' + i, w])); (R.geiten || []).forEach((w, i) => L.push(['geit ' + i, w])); (R.honden || []).forEach((w, i) => L.push(['hond ' + i, w])); R.ezel && L.push(['ezel', R.ezel]); return L; };
  const bezig = w => w.doet ? (typeof w.doet === 'string' ? w.doet : w.doet.soort || w.doet.wat || w.doet.naam || w.doet.t || 'iets') : '';
  const bouwstand = () => JSON.stringify(P.R.plannen.map(p => [p.soort, rond(p.deel ?? p.af ?? 0, 2), p.klaar ?? null, (p.g || p.gedaan || []).length || JSON.stringify(p.g ?? p.gedaan ?? 0)])) + P.R.hout + '|' + rond(P.R.eten ?? 0, 0) + '|' + P.R.extra.length;

  /* gedrag gedurende s seconden, tien keer per seconde bekeken */
  function gedrag(s, volgCamera) {
    const uit = { sprongen: [], achteruit: {}, tegelijk: [], rondjes: [], lang: [], camera: [], fasen: [] }, V = new Map(), stap = .1; let wissels = [], vorigFase = P.R.fase, bs = bouwstand(), bsT = 0, cam = null;
    __schilder = false;
    for (let t = 0; t < s; t += stap) {
      P.stap(stap / 2); P.stap(stap / 2); const nu = bouwstand(); if (nu !== bs) { bs = nu; bsT = t; }
      if (P.R.fase !== vorigFase) { uit.fasen.push({ t: rond(t), van: vorigFase, naar: P.R.fase }); vorigFase = P.R.fase; }
      const L = wezens(); let w1 = [];
      for (const [n, w] of L) {
        if (w.uit) { V.delete(n); continue; } const v = V.get(n), d = v ? Math.hypot(w.x - v.x, w.z - v.z) / stap : 0, b = bezig(w), h = w.hoek || 0, houd = (w.zit ? 'zit' : 'staat') + '/' + b;
        if (v) {
          if (d > (n[0] === 'g' || n[0] === 'h' ? 9 : 5)) uit.sprongen.push({ t: rond(t), wie: n, meter: rond(d * stap, 2) });
          if (d > .3 && d < 5) { const r = Math.atan2(w.x - v.x, w.z - v.z), a = Math.abs(draai(r - h)); (uit.achteruit[n] ||= []).push(a); v.dr += Math.abs(draai(r - (v.r ?? r))) < 1 ? draai(r - (v.r ?? r)) : 0; v.r = r; v.weg += d * stap; }
          if (Math.abs(v.dr) > Math.PI * 4) { uit.rondjes.push({ t: rond(t), wie: n, meter: rond(v.weg) }); v.dr = v.weg = 0; } else if (v.weg > 25) v.dr = v.weg = 0;
          if (houd !== v.houd) { w1.push(n + ' ' + v.houd + ' > ' + houd); v.houd = houd; v.sinds = t; v.gemeld = 0; }
          else if (b && !v.gemeld && t - v.sinds > 12 && t - bsT > 12) { v.gemeld = 1; uit.lang.push({ t: rond(t), wie: n, doet: b, zonder_zichtbare_verandering: '12 s of meer' }); }
          v.x = w.x; v.z = w.z;
        } else V.set(n, { x: w.x, z: w.z, houd, sinds: t, dr: 0, weg: 0 });
      }
      wissels.push([t, w1]); wissels = wissels.filter(q => t - q[0] < .6); const W = wissels.flatMap(q => q[1]), M = W.filter(q => /^(mens|kind)/.test(q)); if (M.length >= 4 && M.length >= L.length * .2) { uit.tegelijk.push({ t: rond(t), aantal: M.length, wat: [...new Set(M.map(q => q.replace(/^\S+ \d+ /, '')))].slice(0, 5) }); wissels = []; }
      const c = P.beeld.cam.position, q = P.beeld.cam.quaternion; if (cam) { const d = c.distanceTo(cam.p), a = q.angleTo(cam.q); if (cam.d != null && (d > .4 && d > cam.d * 4 || a > .06 && a > cam.a * 4)) uit.camera.push({ t: rond(t), meter: rond(d, 2), graden: rond(a * 57.3) }); cam = { p: c.clone(), q: q.clone(), d, a }; } else cam = { p: c.clone(), q: q.clone() };
    }
    __schilder = true; const A = {}; for (const [n, l] of Object.entries(uit.achteruit)) { const m = l.filter(a => a > 1.7).length / l.length; if (l.length > 8 && m > .25) A[n] = Math.round(m * 100) + ' % van de weg'; } uit.achteruit = A; return uit; }

  /* staan of zitten ze in een te nette kring of rij? spreiding van afstand en hoek rond het vuur; en iedereen met de voeten in het water */
  function schikking() {
    const R = P.R, L = wezens().filter(([n, w]) => !w.uit), uit = {}; const v = R.vuur, M = v ? L.filter(([n, w]) => /^(mens|kind)/.test(n) && Math.hypot(w.x - v.x, w.z - v.z) < 7) : [];
    if (M.length > 4) { const r = M.map(([, w]) => Math.hypot(w.x - v.x, w.z - v.z)), g = r.reduce((a, b) => a + b) / r.length, h = M.map(([, w]) => Math.atan2(w.x - v.x, w.z - v.z)).sort((a, b) => a - b), k = h.map((a, i) => i ? a - h[i - 1] : a - h.at(-1) + 2 * Math.PI), gk = 2 * Math.PI / k.length; uit.rond_vuur = { aantal: M.length, spreiding_afstand: rond(Math.sqrt(r.reduce((a, b) => a + (b - g) ** 2, 0) / r.length) / g, 2), spreiding_tussenruimte: rond(Math.sqrt(k.reduce((a, b) => a + (b - gk) ** 2, 0) / k.length) / gk, 2), zitten: M.filter(([, w]) => w.zit).length, uitleg: 'onder ongeveer 0,1 en 0,3 oogt het als een nette kring' }; }
    const laag = L.filter(([, w]) => hoog(w.x, w.z) < 0); if (laag.length) uit.onder_waterlijn = laag.map(([n]) => n); return uit; }

  /* voorwerpen waarvan de onderkant duidelijk boven of onder de grond zit; per groep, zodat een dak op palen niet meetelt */
  function zweef(straal = 30) {
    const T = window.__T, sc = P.beeld.kern.sc, K = P.beeld.K, uit = [], B = new T.Box3(), b = new T.Box3(), m = new T.Matrix4(); sc.updateMatrixWorld(true);
    const naam = o => { let n = [], q = o; while (q && q !== sc) { q.name && n.push(q.name); q = q.parent; } return n.reverse().join('/') || o.type + (o.material?.name ? ' ' + o.material.name : ''); };
    const meld = (B, o, i) => { if (B.isEmpty()) return; const x = (B.min.x + B.max.x) / 2, z = (B.min.z + B.max.z) / 2, br = Math.max(B.max.x - B.min.x, B.max.z - B.min.z); if (br > (i != null ? 3.5 : 12) || br < .04 || Math.hypot(x - K.x, z - K.z) > straal) return; let laagste = Infinity; for (const [fx, fz] of [[0, 0], [-1, -1], [1, 1], [-1, 1], [1, -1]]) laagste = Math.min(laagste, hoog(x + fx * br * .35, z + fz * br * .35)); const g = B.min.y - laagste; if (g > .12 && g < 3) uit.push({ wat: naam(o) + (i != null ? ' #' + i : ''), x: rond(x), z: rond(z), boven_grond: rond(g, 2), breed: rond(br, 2) }); };
    const loop = (o, d) => { if (!o.visible) return; if (o.isInstancedMesh) { if (o.count > 4000) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); b.copy(o.geometry.boundingBox).applyMatrix4(m); meld(b, o, i); } return; }
      const eigen = o.isMesh || o.children.length && (Math.abs(o.position.x) + Math.abs(o.position.z) > .01); if (eigen && !o.isSkinnedMesh) { B.setFromObject(o); meld(B, o); return; } if (o.isSkinnedMesh) return; for (const c of o.children) loop(c, d + 1); };
    for (const c of sc.children) loop(c, 0); return uit.sort((a, b) => b.boven_grond - a.boven_grond).slice(0, 60); }

  /* tekens en bordjes ver van wat ze aanduiden, of over elkaar */
  function bordjes() {
    const L = [...document.querySelectorAll('.tk,.wb-bord>button,#labels span,.zeg,.ballon')].filter(e => !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => ({ e, r: e.getBoundingClientRect(), t: (e.textContent || e.title || e.className).trim().slice(0, 40) })).filter(q => q.r.width > 3), over = [];
    for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const a = L[i].r, b = L[j].r, x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (x > 6 && y > 6) over.push([L[i].t, L[j].t]); } return { aantal: L.length, over_elkaar: over, lijst: L.map(q => ({ t: q.t, x: Math.round(q.r.x + q.r.width / 2), y: Math.round(q.r.bottom) })) }; }
  return { gedrag, schikking, zweef, bordjes };
})();
