/* Standpunt kiezen als een schilder: de camera proefkadert honderden standpunten rond het vuur en houdt het beste.
   Afgeleid uit twee schilderijen van Pieter Bruegel die we echt bekeken, De jagers in de sneeuw (1565) en De volkstelling te Bethlehem (1566):
   - hoog standpunt, de horizon ligt op een zesde tot een derde van de bovenrand;
   - de groep mensen staat laag en uit het midden, aan de andere kant loopt het land open de diepte in: dat geeft de diagonaal;
   - wat vooraan staat, is een kader aan de zijkant (een stam, een gevel), nooit iets toevalligs voor de mensen of onderaan in het midden;
   - er is ver land te zien, niet enkel de plek zelf.
   Drie soorten beeld: 'ver' (het kamp in zijn landschap), 'kring' (de kring vooraan, het land erachter) en 'dicht' (gezichten bij het vuur).
   Een proefkader is een raster van kijklijnen tegen eenvoudige vormen (boom = bol op een stam, huis = blok, grond = hoogtes). Verandert niets aan het spel.
   Gewichten en maten hieronder: eigen keuze, afgeregeld op beelden van drie kampplekken. */
export const SOORT = {
  ver:   { d: [12, 14.5, 17.5], el: [.15, .22, .3, .38, .47], u: .4, v: -.4, lucht: .24, diep: .34 },
  kring: { d: [9, 11, 13.5], el: [.13, .19, .26, .36, .5], u: .3, v: -.3, lucht: .2, diep: .26 },
  dicht: { d: [6, 7.2, 8.5], el: [.1, .15, .22, .3], u: .14, v: -.22, lucht: .18, diep: .12 },
};
/* storm: het hele kamp onder een laag stuk lucht, zodat je ziet welk zeil losslaat */
SOORT.storm = { d: [15, 18, 22], el: [.2, .28, .38, .5], u: .22, v: -.24, lucht: .2, diep: .2 };
const klem = (v, a, b) => Math.max(a, Math.min(b, v)), hoek = a => Math.atan2(Math.sin(a), Math.cos(a));
/* W = { g(x, z) hoogte, bomen: [{ x, z, y, h, r, boom }], blokken: [{ mid: [x, z], as: [cos, sin], b, l, h, y }], mensen: [{ x, z, h }], vuur: { x, z }, zonYaw, draai, tan: [breed, hoog], staand, slecht: [{ x, z, r }] } */
export function kader(W, soort, vast = {}) {
  const S = soort.d ? soort : SOORT[soort], { g, vuur: V } = W, vy = Math.max(0, g(V.x, V.z)), [tb, th] = W.tan, KOL = W.staand ? 6 : 12, RIJ = W.staand ? 12 : 8, schaal = W.staand ? 1.3 : 1;
  const D = [0, 0, 0], P = [0, 0, 0], ver = Math.max(...S.d) * schaal;
  const O = W.bomen.filter(b => Math.hypot(b.x - V.x, b.z - V.z) < ver + 45);
  /* eerste vorm op de kijklijn P + t D, tot t = tot: [t, soort] met 1 = boom of struik, 2 = blok */
  const raak = (L, tot) => { let t = tot, s = 0; for (const o of L.bol) { const x = P[0] - o.x, y = (P[1] - o.cy) * o.k, z = P[2] - o.z, dy = D[1] * o.k, a = D[0] * D[0] + dy * dy + D[2] * D[2], b = x * D[0] + y * dy + z * D[2], c = x * x + y * y + z * z - o.r * o.r, w = b * b - a * c; if (w < 0) continue; const q = (-b - Math.sqrt(w)) / a; if (q > .2 && q < t) { t = q; s = 1; } }
    for (const o of L.stam) { const x = P[0] - o.x, z = P[2] - o.z, a = D[0] * D[0] + D[2] * D[2], b = x * D[0] + z * D[2], c = x * x + z * z - o.s * o.s, w = b * b - a * c; if (w < 0) continue; const q = (-b - Math.sqrt(w)) / a, y = P[1] + D[1] * q; if (q > .2 && q < t && y > o.y - 1 && y < o.y + o.h * .5) { t = q; s = 3; } }
    for (const o of W.blokken) { const [c, n] = o.as, px = P[0] - o.mid[0], pz = P[2] - o.mid[1], a = [px * c + pz * n, P[1] - o.y, -px * n + pz * c], d = [D[0] * c + D[2] * n, D[1], -D[0] * n + D[2] * c], m = [[-o.b / 2, o.b / 2], [-.5, o.h], [-o.l / 2, o.l / 2]]; let t0 = .2, t1 = t; for (let i = 0; i < 3 && t0 < t1; i++) { if (Math.abs(d[i]) < 1e-6) { if (a[i] < m[i][0] || a[i] > m[i][1]) t1 = -1; continue; } const u = (m[i][0] - a[i]) / d[i], w = (m[i][1] - a[i]) / d[i]; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } if (t0 < t1) { t = t0; s = o.stapel ? 4 : 2; } }
    return [t, s]; };
  const grond = tot => { let a = 0; for (let t = 1.5; t < tot; t = t * 1.28 + .4) { const y = P[1] + D[1] * t, h = Math.max(0, g(P[0] + D[0] * t, P[2] + D[2] * t)); if (y < h) { let l = a, r = t; for (let i = 0; i < 4; i++) { const m = (l + r) / 2; if (P[1] + D[1] * m < Math.max(0, g(P[0] + D[0] * m, P[2] + D[2] * m))) r = m; else l = m; } return r; } a = t; if (y > 90 && D[1] > 0) break; } return Infinity; };
  let best = null; const ALLE = { bol: O.map(o => o.boom ? { ...o, cy: o.y + o.h * .64, k: o.r / (o.h * .4) } : { ...o, cy: o.y + o.h * .4, k: o.r / (o.h * .62) }), stam: O.filter(o => o.boom).map(o => ({ ...o, s: .28 })) };
  for (const b of W.palen || []) ALLE.stam.push({ x: b.x, z: b.z, y: b.y, h: b.h * 2, s: .16 });
  for (let i = 0; i < 40; i++) { const yaw = i * Math.PI / 20, zon = W.draai == null ? 0 : Math.abs(Math.abs(hoek(W.zonYaw - yaw)) - W.draai * Math.PI / 180); if (vast.yaw != null && Math.abs(hoek(yaw - vast.yaw)) > vast.marge) continue;
    const sx = Math.sin(yaw), sz = Math.cos(yaw); for (const d0 of S.d) for (const el of S.el) { const d = d0 * schaal, ch = Math.cos(el); P[0] = V.x + sx * ch * d; P[2] = V.z + sz * ch * d; P[1] = vy + .6 + Math.sin(el) * d; const pg = Math.max(0, g(P[0], P[2])); if (P[1] < pg + 1.7) continue;
      /* staat de camera zelf vrij? */
      if ((W.palen || []).some(o => Math.hypot(P[0] - o.x, P[2] - o.z) < 3.4) /* paal met spantouwen */ || ALLE.bol.some(o => Math.hypot(P[0] - o.x, (P[1] - o.cy) * o.k, P[2] - o.z) < o.r + 1.3) || ALLE.stam.some(o => Math.hypot(P[0] - o.x, P[2] - o.z) < 1.6 && P[1] < o.y + o.h * .5) || W.blokken.some(o => Math.hypot(P[0] - o.mid[0], P[2] - o.mid[1]) < Math.hypot(o.b, o.l) / 2 + 1.2 && P[1] < o.y + o.h + 1.4)) continue;
      const nabij = { bol: ALLE.bol.filter(o => { const a = (o.x - P[0]) * -sx + (o.z - P[2]) * -sz; return a > -o.r; }), stam: ALLE.stam.filter(o => (o.x - P[0]) * -sx + (o.z - P[2]) * -sz > 0) };
      /* zijn het vuur en de mensen te zien? */
      let mis = 0; const zie = (x, y, z) => { const a = x - P[0], b = y - P[1], c = z - P[2], l = Math.hypot(a, b, c); D[0] = a / l; D[1] = b / l; D[2] = c / l; return raak(nabij, l - .5)[1] === 0 && grond(l - .6) > l - .7; };
      if (!zie(V.x, vy + .5, V.z)) mis += .7; let m = 0; for (const w of W.mensen) if (!zie(w.x, Math.max(0, g(w.x, w.z)) + .8, w.z)) m++; mis += m / Math.max(1, W.mensen.length); if (mis > .75 && best && best.mis < .5) continue;
      /* zit er iemand met zijn rug pal voor het vuur? */
      let rug = 0; for (const w of W.mensen) { const ax = w.x - V.x, az = w.z - V.z, voor = ax * sx + az * sz, zij = Math.abs(ax * sz - az * sx); if (voor > .6 && zij < .55 && P[1] - vy < (P[1] - vy) * 0 + 1.15 + (Math.hypot(P[0] - V.x, P[2] - V.z) - voor) * (1.15 - .5) / Math.max(.6, voor)) rug = Math.max(rug, 1 - zij); }
      for (const kant of S.u ? [-1, 1] : [0]) { const u = S.u * kant * (W.staand ? .45 : 1), ay = yaw + Math.PI + Math.atan(u * tb), /* de blik draait weg van het vuur, naar het open land */ pitch = -el + Math.atan(-S.v * th) * (1 - el * .5); const cx = Math.sin(ay), cz = Math.cos(ay), cp = Math.cos(pitch), sp = Math.sin(pitch), rx = -cz, rz = cx; /* rechts van de blik */
        let lucht = 0, diep = 0, open = 0, voor = 0, massa = 0, kap = 0, stam_ = 0, half = 0, hoop = 0; const n = KOL * RIJ;
        for (let r = 0; r < RIJ; r++) for (let k = 0; k < KOL; k++) { const nx = ((k + .5) / KOL * 2 - 1), ny = 1 - (r + .5) / RIJ * 2, a = nx * tb, b = ny * th, fx = cx * cp - cx * sp * b + rx * a, fy = sp + cp * b, fz = cz * cp - cz * sp * b + rz * a, l = Math.hypot(fx, fy, fz); D[0] = fx / l; D[1] = fy / l; D[2] = fz / l; let [t, s] = raak(nabij, 400); const gr = grond(Math.min(t, 320)); if (gr < t) { t = gr; s = 0; } else if (!s) { lucht++; if (nx * kant * -1 < 0 || !kant) open++; continue; }
          /* aan welke kant staat de groep? de blik draait met u weg, dus de groep staat aan de andere kant */ const groepkant = nx * u < 0;
          if (t > 55) { diep++; if (!groepkant) open++; } if (s && t < d * .8) { const rand = groepkant && Math.abs(nx) > .8; voor += s === 3 && rand ? -.15 : rand && s === 2 ? .3 : ny < -.2 ? 1.6 : 1; } if (s === 1 && t < d * 2.2) massa++; if (s === 4 && t < d * 1.6) hoop++; if (s === 3 && Math.abs(nx + u) < .2 && t < d * 1.7) stam_ = 1; if (s === 2 && t < d * 1.8 && (r === RIJ - 1 || k === 0 || k === KOL - 1)) kap++; }
        lucht /= n; diep /= n; open /= n; voor /= n; massa /= n; let vies = 0; for (const w of W.mensen) { /* niemand half in het kader */ const a = w.x - P[0], c = w.z - P[2], f = a * cx + c * cz, h = Math.max(0, g(w.x, w.z)) + .5 - P[1]; if (f < .5) { half++; continue; } const X = Math.abs(a * rx + c * rz) / f / tb, Y = (h / f - Math.tan(pitch)) / th; if (X > .88 && X < 1.12 || Y < -.86 && X < 1.1) half++; } for (const q of W.slecht || []) { const a = q.x - P[0], c = q.z - P[2], f = a * cx + c * cz; if (f > 1 && f < d * 1.1 && Math.abs(a * rx + c * rz) / f < tb) vies++; }
        /* spantouwen: een paal van een zeil tussen de camera en het vuur trekt lijnen door het hele beeld */ for (const o of W.palen || []) { const a = o.x - P[0], c = o.z - P[2], f = -(a * sx + c * sz); if (f > -.5 && f < d * .85 && Math.abs(a * sz - c * sx) < 2.4) vies += 1.5; }
        const p = { mis: mis * 30, voor: voor * 65, stam: stam_ * 2.5, hoop: hoop / n * 45 /* een stapel hout trekt het oog weg van de mensen */, omweg: S.nu == null ? 0 : Math.abs(hoek(yaw - S.nu)) * (S.traag ?? 1.4), half: half * 1.6, rug: rug * 5, lucht: Math.abs(lucht - S.lucht) * (lucht < S.lucht ? 34 : 22), diep: Math.max(0, S.diep - diep) * 34, open: -Math.min(open, .4) * 12, massa: Math.max(0, massa - .14) * 30, kap: kap / (KOL + RIJ) * 14, steil: Math.max(0, el - .3) * 26, zon: zon * (W.weegZon ?? 3), vies: vies * 2.5, zelfde: (W.eerder || []).reduce((n, y) => n + Math.max(0, 1 - Math.abs(hoek(y - yaw)) / .7), 0) * 4 /* niet telkens dezelfde kijkrichting */ }; let q = 0; for (const k in p) q += p[k];
        if (!best || q < best.q) best = { q, p, mis, yaw, el, d, kant, u, cam: [...P], az: ay, pitch, lucht, diep }; } } }
  if (!best) return null;
  /* omzetten naar wat de camera kent: een punt waar ze omheen draait, afstand, draai en helling */
  const r = best.d, cp = Math.cos(best.pitch), pitch = Math.min(best.pitch, -.052); best.mik = [best.cam[0] + Math.sin(best.az) * cp * r, best.cam[1] + Math.sin(pitch) * r, best.cam[2] + Math.cos(best.az) * cp * r]; best.camYaw = Math.atan2(best.cam[0] - best.mik[0], best.cam[2] - best.mik[2]); best.helling = -pitch; return best;
}
