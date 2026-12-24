/* Jaar 1: niemand staat in een ander. De regels sturen twee mensen soms naar dezelfde plek; het beeld schuift ze dan rustig een halve meter uit elkaar. De regels zelf merken daar niets van. */
const NIETS = [0, 0], DWARS = { mens: .37, kind: .29, hond: .27, geit: .36, ezel: .62 }, VER = 1.1, NAAST = .95, TUSSEN = 1.5, RAAP = 1.4; /* twee die samen stappen; twee paren onder elkaar; en wie samen raapt */
export function maakAfstand() {
  const U = new WeakMap(); let L = [];
  return {
    van: w => U.get(w) || NIETS,
    stap(R, dt) {
      L = []; const bij = (w, r) => { let u = U.get(w); if (!u) U.set(w, u = [0, 0]); L.push({ w, r, u, x: w.x + u[0], z: w.z + u[1], px: 0, pz: 0, rust: w.zit || w.lig }); };
      R.wie.forEach(w => bij(w, DWARS.mens)); R.kinderen.forEach(w => bij(w, DWARS.kind)); R.honden.forEach(w => bij(w, DWARS.hond)); R.geiten.forEach(w => bij(w, DWARS.geit)); if (R.ezel) bij(R.ezel, DWARS.ezel);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], samen = a.w.maat === b.w && !a.w.last && !b.w.last && b.w.maat === a.w, m = samen ? NAAST : a.w.doet === 'bukken' && b.w.doet === 'bukken' ? RAAP : a.w.maat && b.w.maat ? TUSSEN : a.r + b.r; let dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz); if (d >= m || a.w.hond === b.w || b.w.hond === a.w || a.rust && b.rust) continue;
        if (d < .02 || samen) { // wie samen stapt, loopt naast elkaar
          const h = Math.PI / 2 - (a.w.hoek || 0); const kant = samen && dx * -Math.sin(h) + dz * Math.cos(h) < 0 ? -1 : 1; dx = -Math.sin(h) * kant; dz = Math.cos(h) * kant; } else { dx /= d; dz /= d; } // op net dezelfde plek: naast elkaar, dwars op de looprichting
        const p = m - d, q = a.rust ? 0 : b.rust ? 1 : .5; a.px -= dx * p * q; a.pz -= dz * p * q; b.px += dx * p * (1 - q); b.pz += dz * p * (1 - q); }
      const op = Math.min(1, dt * 5), weg = Math.max(0, 1 - dt * .7);
      for (const o of L) { o.u[0] = (o.u[0] + o.px * op) * weg; o.u[1] = (o.u[1] + o.pz * op) * weg; const l = Math.hypot(...o.u); if (l > VER) { o.u[0] *= VER / l; o.u[1] *= VER / l; } }
    },
  };
}
