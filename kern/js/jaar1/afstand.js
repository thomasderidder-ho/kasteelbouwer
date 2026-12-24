/* Jaar 1: niemand staat in een ander. De regels sturen twee mensen soms naar dezelfde plek; het beeld schuift ze dan rustig een halve meter uit elkaar. De regels zelf merken daar niets van. */
const NIETS = [0, 0], DWARS = { mens: .37, kind: .29, hond: .27, geit: .36, ezel: .62 }, VER = 1.3, NAAST = .86, TUSSEN = 2, RAAP = 1.4, ZWAAR = new Set(['stam', 'balk', 'knot']); /* twee die samen stappen; twee paren onder elkaar; en wie samen raapt */
/* langs een kei: hoever moet wie hier stapt opzij? s = afstand van de kei tot zijn looplijn, al = hoe ver ze nog voor of al achter hem ligt */
const omKei = (s, al, r) => { const q = al / (r + 1.1); if (Math.abs(q) >= 1) return 0; const nodig = r * Math.sqrt(1 - q * q); return Math.abs(s) >= nodig ? 0 : (s < 0 ? -1 : 1) * nodig - s; };
/* wie links loopt, blijft links: anders wisselen ze bij elke bocht van kant en lopen ze door elkaar */
const flank = (a, b, zij) => { if (a.u.naast !== b.w || b.u.naast !== a.w) { a.u.naast = b.w; b.u.naast = a.w; a.u.flank = zij < 0 ? -1 : 1; } return a.u.flank; };
export function maakAfstand(keien = [], struiken = () => []) { /* struiken(x, z) geeft wat daar in de buurt groeit, als [x, z, straal] */
  const U = new WeakMap(); let L = [];
  return {
    van: w => U.get(w) || NIETS,
    stap(R, dt) {
      L = []; const bij = (w, r) => { let u = U.get(w); if (!u) U.set(w, u = [0, 0]); L.push({ w, r, u, x: w.x + u[0], z: w.z + u[1], px: 0, pz: 0, rust: w.zit || w.lig }); };
      R.wie.forEach(w => bij(w, DWARS.mens)); R.kinderen.forEach(w => bij(w, DWARS.kind)); R.honden.forEach(w => bij(w, DWARS.hond)); R.geiten.forEach(w => bij(w, DWARS.geit)); if (R.ezel) bij(R.ezel, DWARS.ezel);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], samen = a.w.maat === b.w && b.w.maat === a.w && !ZWAAR.has(a.w.last?.mat) && !ZWAAR.has(b.w.last?.mat), m = samen ? NAAST + (a.w.last || a.w.draagt ? .2 : 0) + (b.w.last || b.w.draagt ? .2 : 0) : a.w.doet === 'bukken' && b.w.doet === 'bukken' ? RAAP : a.w.maat && b.w.maat ? TUSSEN : a.r + b.r; let dx = b.x - a.x, dz = b.z - a.z; if (samen && !a.w.stil && !b.w.stil && !(a.w.halt > 0) && Math.hypot(dx, dz) < 2.6) { /* wie samen stapt, loopt schouder aan schouder: geen van beiden voorop */ const h = Math.PI / 2 - (a.w.hoek || 0), k = flank(a, b, dx * -Math.sin(h) + dz * Math.cos(h)), ex = -Math.sin(h) * k * m - dx, ez = Math.cos(h) * k * m - dz; a.duo = [b, -ex * .5, -ez * .5]; b.duo = [a, ex * .5, ez * .5]; a.paar = b.paar = true; continue; } if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz); if (d >= m || a.w.hond === b.w || b.w.hond === a.w || a.rust && b.rust) continue;
        if (d < .02) { // wie samen stapt, loopt naast elkaar
          const h = Math.PI / 2 - (a.w.hoek || 0); dx = -Math.sin(h); dz = Math.cos(h); } else { dx /= d; dz /= d; } // op net dezelfde plek: naast elkaar, dwars op de looprichting
        const p = m - d, q = a.rust ? 0 : b.rust ? 1 : .5; a.px -= dx * p * q; a.pz -= dz * p * q; b.px += dx * p * (1 - q); b.pz += dz * p * (1 - q); }
      /* een kind dat meegaat, stapt naast zijn ouder en niet erachter: enkel het kind schuift op */
      R.kinderen.forEach((k, n) => { const a = k.metWie == null ? null : L.find(o => o.w === R.wie[k.metWie]), o = a && L.find(o => o.w === k); if (!o || a.w.stil || k.stil) return; const dx = o.x - a.x, dz = o.z - a.z, h = Math.PI / 2 - (a.w.hoek || 0); if (Math.hypot(dx, dz) > 2.8) return; const ander = R.kinderen.find((q, i) => i < n && q.metWie === k.metWie), z = ander ? -(U.get(ander)?.kant || 1) : o.u.kant ??= dx * -Math.sin(h) + dz * Math.cos(h) < 0 ? -1 : 1, m = .68 + (a.w.last || a.w.draagt ? .28 : 0); o.px += a.x - Math.sin(h) * z * m - Math.cos(h) * .1 - o.x; o.pz += a.z + Math.cos(h) * z * m - Math.sin(h) * .1 - o.z; o.paar = true; });
      /* langs een kei. Wie samen stapt, gaat er samen langs, als één breder geheel; anders drukt de kei de een tegen de ander */
      const gedaan = new Set(); for (const o of L) { const w = o.w; if (gedaan.has(o)) continue; const p = o.duo?.[0], G = p ? [o, p] : [o], gem = f => G.reduce((t, q) => t + f(q), 0) / G.length; let m = 0, h = 0; G.forEach(q => { q.kei = false; gedaan.add(q); });
        if (!(o.rust || w.stil || w.halt > 0)) { h = Math.PI / 2 - (w.hoek || 0); const c = Math.cos(h), n = Math.sin(h), X = gem(q => q.w.x), Z = gem(q => q.w.z), zij = (gem(q => q.x) - X) * -n + (gem(q => q.z) - Z) * c;
          for (const Q of [keien, struiken(X, Z)]) for (const [kx, kz, kr] of Q) { const dx = kx - X, dz = kz - Z; if (dx > 5 || dx < -5 || dz > 5 || dz < -5 || kr > 3) continue; const r = kr * .8 + .32 + (p ? NAAST / 2 : 0), d = omKei(zij - (dx * -n + dz * c), dx * c + dz * n, r); if (Math.abs(d) > Math.abs(m)) m = d; } }
        const ux = gem(q => q.px) - Math.sin(h) * m * .8, uz = gem(q => q.pz) + Math.cos(h) * m * .8; /* ook wie van buiten duwt, duwt het paar als geheel */
        for (const q of G) { q.kei = !!m; q.px = ux + (q.duo?.[1] || 0); q.pz = uz + (q.duo?.[2] || 0); } }
      const op = Math.min(1, dt * 5), rug = Math.max(0, 1 - dt * .7);
      for (const o of L) { const weg = o.paar ? 1 : rug; o.u[0] = (o.u[0] + o.px * op) * weg; o.u[1] = (o.u[1] + o.pz * op) * weg; }
      /* niemand raakt ver van zijn plek in de regels; een paar wordt als geheel teruggehaald, zodat ze onderweg niet in elkaar schuiven */
      const haal = (G, V) => { const x = G.reduce((t, o) => t + o.u[0], 0) / G.length, z = G.reduce((t, o) => t + o.u[1], 0) / G.length, l = Math.hypot(x, z); if (l > V) for (const o of G) { o.u[0] += x * (V / l - 1); o.u[1] += z * (V / l - 1); } };
      const klaar = new Set(); for (const o of L) if (!klaar.has(o)) { const p = o.duo?.[0]; klaar.add(o).add(p); haal(p ? [o, p] : [o], p ? 1.8 : o.kei || o.paar && o.w.metWie != null ? 2.2 : VER); }
    },
  };
}
