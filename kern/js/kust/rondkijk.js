/* Kust: zelf rondkijken tijdens de film van de aankomst. Slepen draait de blik om wat de film toont, knijpen of het wiel komt dichterbij of gaat verder weg; het verhaal loopt door.
   Wie loslaat, houdt zijn blik nog RUST seconden en glijdt dan zacht terug. Waar de film van standpunt wisselt en niemand sleept, begint ze met haar eigen blik, zodat niemand iets mist.
   maakRondkijk({ land, keien, planten, schip }) geeft { neem(doek, loopt), zoom(f), op(kijk, dt, knip, t), bezig, gebruikt, los() }; kijk = [x, z, afstand, richting, helling]. */
const RUST = 5, TERUG = .9, GRAAD = Math.PI / 180, klem = (v, a, b) => Math.max(a, Math.min(b, v)), rond = a => (a + 540) % 360 - 180;
export function maakRondkijk({ land, keien = [], planten = null, schip }) {
  let daz = 0, del = 0, dr = 1, stil = 0, actief = false; const vingers = new Map();
  /* staat er iets tussen de camera en waar ze naar kijkt, of zit ze erin: grond, kei, schip of struik? */
  const dicht = ([x, z, r, az, el], t) => { const a = az * GRAAD, e = el * GRAAD, sx = Math.sin(a) * Math.cos(e), sz = -Math.cos(a) * Math.cos(e), y0 = Math.max(0, land.op(x, z)) + 1.2, ps = schip(t), ca = Math.cos(ps.a), sa = Math.sin(ps.a);
    const erin = (px, py, pz, ruim) => { const l = Math.abs((px - ps.x) * ca + (pz - ps.z) * sa), b = Math.abs((pz - ps.z) * ca - (px - ps.x) * sa); return l < 8.4 + ruim && b < 2.9 + ruim && py < (ruim ? 13 : 3.4); };
    const bijSchip = erin(x, 0, z, 2.2);
    for (let i = 3; i <= 12; i++) { const s = r * i / 12, px = x + sx * s, pz = z + sz * s, py = y0 + Math.sin(e) * s; if (py < Math.max(0, land.op(px, pz)) + (i === 12 ? 2 : .5)) return true; if (keien.some(k => Math.hypot(k[0] - px, k[1] - pz) < k[2] + .4 && py < land.op(k[0], k[1]) + k[2] * k[3] + .5)) return true; if (i === 12 ? erin(px, py, pz, 1.6) : !bijSchip && erin(px, py, pz, 0)) return true; }
    const px = x + sx * r, pz = z + sz * r, py = y0 + Math.sin(e) * r; return !!planten?.(px, pz, py); };
  const A = { get bezig() { return daz !== 0 || del !== 0 || dr !== 1 || actief; }, gebruikt: false,
    los() { daz = del = 0; dr = 1; stil = 0; actief = false; vingers.clear(); },
    zoom(f) { dr = klem(dr * f, .6, 1.9); stil = 0; A.gebruikt = true; },
    neem(doek, loopt) { const klaar = e => { if (!vingers.delete(e.pointerId)) return; actief = vingers.size > 0; stil = 0; if (loopt()) e.stopImmediatePropagation(); };
      doek.addEventListener('pointerdown', e => { if (!loopt()) return; e.stopImmediatePropagation(); try { doek.setPointerCapture(e.pointerId); } catch { /* al losgelaten */ } vingers.set(e.pointerId, [e.clientX, e.clientY, e.clientY < innerHeight / 2 ? -1 : 1]); /* boven het midden: de verte vastgenomen */ actief = true; stil = 0; }, true);
      doek.addEventListener('pointermove', e => { const v = vingers.get(e.pointerId); if (!v || !loopt()) return; e.stopImmediatePropagation(); const dx = e.clientX - v[0], dy = e.clientY - v[1]; v[0] = e.clientX; v[1] = e.clientY; if (vingers.size > 1) return; const k = (e.pointerType === 'touch' ? .34 : .24) * v[2]; daz = rond(daz + dx * k); del = klem(del + dy * k * .6, -40, 65); A.gebruikt = true; }, true);
      doek.addEventListener('pointerup', klaar, true); doek.addEventListener('pointercancel', klaar, true); },
    /* de blik van de film met wat de speler eraan veranderde */
    op(q, dt, knip, t) { if (!A.bezig) return q; if (!actief) { stil += dt; if (knip && stil > 1) { A.los(); return q; } if (stil > RUST) { const w = 1 - Math.exp(-dt * TERUG * klem(stil - RUST, 0, 1)); daz -= daz * w; del -= del * w; dr += (1 - dr) * w; if (Math.abs(daz) < .1 && Math.abs(del) < .1 && Math.abs(dr - 1) < .005) { A.los(); return q; } } }
      const u = [q[0], q[1], q[2] * dr, q[3] + daz, klem(q[4] + del, 3, 72)]; if (Math.abs(daz) > 3 || Math.abs(del) > 2 || Math.abs(dr - 1) > .03) { for (let i = 0; i < 18 && u[4] < 72 && dicht(u, t); i++) u[4] = Math.min(72, u[4] + 4); /* over het obstakel heen kijken */ for (let i = 0; i < 8 && dicht(u, t); i++) u[2] *= 1.12; } del = klem(del, 3 - q[4], 72 - q[4]); return u; },
  }; return A; }
