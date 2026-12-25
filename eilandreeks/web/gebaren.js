/* Eén besturing voor alle kijkpagina's, gelijk aan die van het spel (ronde/js/scherm.js). Vraag van Thomas, 25-12: overal dezelfde vingers.
   wijze 'land' (een eiland, een dorp):  één vinger of slepen = het land verschuift en blijft onder de vinger.
   wijze 'ding' (één model, één dier):   één vinger of slepen = draaien rond het ding, zoals in het spel wanneer je iemand volgt.
   In beide: twee vingers knijpen, draaien en verschuiven tegelijk. Rechter- of middelste muisknop draait en kantelt. Shift verschuift. Wiel zoomt naar de muis. Dubbel tikken gaat dichterbij, nog eens dubbel tikken gaat terug.
   Bij 'land' kantelt de blik mee met de afstand, zoals in het spel: ver weg van bovenaf, dichtbij lager.

   maakGebaren(doek, { cam, stand, zet, raak, oog, wijze, min, max, elMin, elMax, schaal, klaar })
     cam      de THREE-camera (enkel voor de beeldhoek)
     stand()  geeft { x, y, z, r, az, el }: het punt waar de camera naar kijkt, de afstand, de richting en de hoogte, hoeken in radialen. Het oog staat op x + sin(az)·cos(el)·r, z + cos(az)·cos(el)·r.
              Schuift de pagina zacht naar haar doel, geef dan het DOEL, niet de stand van dit moment.
     zet(s)   krijgt een deel daarvan terug. Grenzen van het land legt de pagina zelf op.
     raak(x, y)  mag ontbreken: het punt { x, y, z } van het land onder dat stukje scherm, of null
     oog(s)      mag ontbreken: { x, y, z, ky } als de pagina het oog anders plaatst (boven de grond houdt, of het kijkpunt met het land mee laat stijgen); ky = hoogte van het kijkpunt
     schaal      1 voor een landschap in meter op ware grootte; groter als de pagina een heel eiland als maquette toont
     klaar()     na elke beweging
   Geeft { los(), schuif(dx, dy), zoom(f, x, y), draai(dx, dy) }. */
const klem = (v, a, b) => Math.max(a, Math.min(b, v)), glad = (a, b, v) => { const t = klem((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const BLIK = r => .2 + .62 * glad(5, 95, r);   // zelfde kromme als het spel (basis in kern/js/jaar1/beeld.js)
export function maakGebaren(doek, { cam, stand, zet, raak, oog, wijze = 'land', min = 1, max = 1e6, elMin = .05, elMax = 1.45, schaal = 1, klaar = () => {} }) {
  const vingers = new Map(); let G = null, vorige = null, terug = null; const land = wijze === 'land'; doek.style.touchAction = 'none';
  const px = e => { const b = doek.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const oogVan = s => oog?.(s) ?? { x: s.x + Math.sin(s.az) * Math.cos(s.el) * s.r, y: s.y + Math.sin(s.el) * s.r, z: s.z + Math.cos(s.az) * Math.cos(s.el) * s.r, ky: s.y };
  /* de straal door een punt van het scherm, vanuit een stand die nog niet getekend is */
  function straal(s, x, y) { const o = oogVan(s), P = cam.projectionMatrix.elements, b = doek.clientWidth, h = doek.clientHeight; let fx = s.x - o.x, fy = o.ky - o.y, fz = s.z - o.z; const f = Math.hypot(fx, fy, fz) || 1; fx /= f; fy /= f; fz /= f; const g = Math.hypot(fx, fz) || 1e-6, rx = -fz / g, rz = fx / g, ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy, a = (x / b * 2 - 1 + P[8]) / P[0], c = (1 - y / h * 2 + P[9]) / P[5], X = fx + rx * a + ux * c, Y = fy + uy * c, Z = fz + rz * a + uz * c, n = Math.hypot(X, Y, Z); return { o, x: X / n, y: Y / n, z: Z / n }; }
  function vlak(s, x, y, hoogte) { const q = straal(s, x, y); if (q.y > -.03) return null; const t = (hoogte - q.o.y) / q.y; return t <= 0 || t > s.r * 5 + 20 * schaal ? null : { x: q.o.x + q.x * t, y: hoogte, z: q.o.z + q.z * t }; }
  const pak = (x, y) => { const s = stand(), p = raak ? raak(x, y) : vlak(s, x, y, s.y); return p && Math.hypot(p.x - s.x, p.z - s.z) < s.r * 3.2 + 12 * schaal ? { x: p.x, y: p.y, z: p.z } : null; };
  /* verschuif het kijkpunt tot W weer onder (x, y) ligt; hoogstens max ver, dan neemt de vinger het land opnieuw vast */
  function houd(x, y, W, grens) { const s0 = stand(), s = { ...s0 }; for (let i = 0; i < 6; i++) { const p = vlak(s, x, y, W.y); if (!p) return false; const ex = W.x - p.x, ez = W.z - p.z, e = Math.hypot(ex, ez), k = Math.min(1, s.r / Math.max(e, 1e-3)); s.x += ex * k; s.z += ez * k; if (e < s.r * 1e-3) break; }
    const ux = s.x - s0.x, uz = s.z - s0.z, u = Math.hypot(ux, uz), k = u > grens ? grens / u : 1; zet({ x: s0.x + ux * k, z: s0.z + uz * k }); const n = stand(), p = vlak(n, x, y, W.y); if (p) { W.x = p.x; W.z = p.z; } return true; }
  function schuif(dx, dy) { const s = stand(), m = s.r / doek.clientHeight * 1.05, S = Math.sin(s.az), c = Math.cos(s.az); if (land) { const u = -dx * m, v = -dy * m * 1.5; zet({ x: s.x + u * c + v * S, z: s.z - u * S + v * c }); } else { const k = 2 * Math.tan(cam.fov * Math.PI / 360) * s.r / doek.clientHeight, u = -dx * k, v = -dy * k * Math.sin(s.el); zet({ x: s.x + u * c + v * S, z: s.z - u * S + v * c, y: s.y + dy * k * Math.cos(s.el) }); } }
  function sleep(x, y, dx, dy, ox, oy) { if (!land) return schuif(dx, dy); if (G.W === undefined) G.W = pak(ox, oy); if (!G.W) return schuif(dx, dy); if (!houd(x, y, G.W, Math.hypot(dx, dy) * stand().r / doek.clientHeight * Math.max(4, 1.6 / Math.sin(Math.max(.1, stand().el))) + .02 * schaal)) { G.W = undefined; schuif(dx, dy); } }
  function draai(dx, dy, achter) { const s = stand(), k = achter ? -1 : 1; zet({ az: s.az - dx * .006 * k, el: klem(s.el + dy * .004 * k, elMin, elMax) }); }
  /* zoom naar (x, y). Bij het dichterbij komen vergaat een eigen kanteling vanzelf naar de blik van het spel */
  function zoom(f, x, y, W) { const s = stand(), r = klem(s.r * f, min, max), q = r / s.r, n = { r }; if (land && q !== 1) { const b0 = BLIK(s.r / schaal), b1 = BLIK(r / schaal); n.el = klem(b1 + (s.el - b0) * Math.min(q, 1), elMin, elMax); } W ??= land && x !== undefined ? pak(x, y) : null; zet(n); if (W) houd(x, y, W, Math.abs(r - s.r) * 1.6 + .05 * schaal); }
  /* in het spel: wie voor het midden vastneemt duwt de voorkant opzij, wie erachter vastneemt de achterkant. Rond één ding draait alles met de vinger mee */
  const achter = (x, y) => { if (!land) return false; const s = stand(), o = oogVan(s), P = cam.projectionMatrix.elements; return y < (1 + P[9]) / 2 * doek.clientHeight && !!o; };
  const twee = () => { const [a, b] = [...vingers.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), h: Math.atan2(b[1] - a[1], b[0] - a[0]), mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; };
  doek.addEventListener('pointerdown', e => { try { doek.setPointerCapture(e.pointerId); } catch { /* al losgelaten */ } const [x, y] = px(e); vingers.set(e.pointerId, [x, y]); if (vingers.size === 1) G = { wat: e.shiftKey ? 'schuif' : e.button > 0 || !land ? 'draai' : 'schuif', knop: e.button, achter: achter(x, y), ver: 0, t: performance.now(), x, y }; else if (vingers.size === 2) { const t = twee(); G = { wat: 'twee', ver: 99, ...t, W: land ? pak(t.mx, t.my) ?? undefined : undefined }; } else G = { wat: 'niets', ver: 99 }; });
  doek.addEventListener('pointermove', e => { const v = vingers.get(e.pointerId); if (!v || !G) return; const [x, y] = px(e), dx = x - v[0], dy = y - v[1]; vingers.set(e.pointerId, [x, y]); G.ver += Math.hypot(dx, dy);
    if (G.wat === 'twee' && vingers.size === 2) { const n = twee(), s = stand(), dh = Math.atan2(Math.sin(n.h - G.h), Math.cos(n.h - G.h)); zoom(G.d / Math.max(20, n.d)); zet({ az: s.az + dh }); sleep(n.mx, n.my, n.mx - G.mx, n.my - G.my, G.mx, G.my); Object.assign(G, n); }
    else if (G.wat === 'draai') { if (G.ver > (G.knop ? 0 : 5)) draai(dx, dy, G.achter); } else if (G.wat === 'schuif' && G.ver > 7) sleep(x, y, dx, dy, G.x, G.y); klaar(); });
  function dubbel(x, y) { const nu = performance.now(), v = vorige; vorige = { x, y, t: nu }; if (!v || nu - v.t > 340 || Math.hypot(v.x - x, v.y - y) > 34) return; vorige = null; const s = stand(); if (terug && s.r < terug.r * .7) { const q = terug; terug = null; zet(q); return klaar(); } const p = pak(x, y), r = Math.max(min, s.r * .38); terug = { ...s }; if (land && p) zet({ x: p.x, z: p.z }); zet({ r, ...(land ? { el: klem(BLIK(r / schaal) + (s.el - BLIK(s.r / schaal)) * .38, elMin, elMax) } : {}) }); klaar(); }
  const los = e => { if (!vingers.delete(e.pointerId)) return; const g = G; if (vingers.size) { G = { wat: 'niets', ver: 99 }; return; } G = null; if (g && e.type === 'pointerup' && g.ver < 9 && !g.knop && performance.now() - g.t < 500) dubbel(...px(e)); };
  doek.addEventListener('pointerup', los); doek.addEventListener('pointercancel', los); doek.addEventListener('contextmenu', e => e.preventDefault()); for (const n of ['mousedown', 'auxclick']) doek.addEventListener(n, e => { if (e.button === 1) e.preventDefault(); });
  doek.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) zoom(Math.exp(klem(e.deltaY, -120, 120) * (e.ctrlKey ? .008 : .0016)), ...px(e)); else zet({ az: stand().az + e.deltaX * .003 }); klaar(); }, { passive: false });
  for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });   // iPhone: de pagina zelf zoomt niet mee
  return { los() { vingers.clear(); G = null; }, schuif(dx, dy) { schuif(dx, dy); klaar(); }, draai(dx, dy) { draai(dx, dy); klaar(); }, zoom(f, x, y) { zoom(f, x, y); klaar(); } };
}
/* de uitleg onderaan elke pagina, overal in dezelfde woorden */
export const uitleg = (wijze = 'land', vinger = matchMedia('(pointer: coarse)').matches) => vinger ? `${wijze === 'land' ? 'Eén vinger verschuift' : 'Eén vinger draait'}. Twee vingers zoomen, draaien en verschuiven. Dubbel tikken gaat dichterbij.` : `${wijze === 'land' ? 'Slepen verschuift, slepen met de rechterknop draait' : 'Slepen draait, slepen met Shift verschuift'}. Het wiel zoomt. Dubbel klikken gaat dichterbij.`;
