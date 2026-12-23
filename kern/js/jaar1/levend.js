/* Jaar 1: voetstappen voor wie leeft in het spel. gang.js rekent een hele weg vooruit uit; hier is enkel het nu bekend, dus elke voet zoekt zijn plek terwijl het lijf beweegt.
   Een voet die staat, staat vast. Gaat hij op, dan landt hij waar het lijf halverwege de volgende steun zal zijn, volgens de vaart van dit ogenblik. Zelfde invoer (S van gangMens of gangVan) en zelfde
   uitkomst als gang.js, dus figuur.js en viervoeter.js tekenen beide zonder verschil. */
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, frac = v => v - Math.floor(v), glad = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); }, bocht = d => Math.atan2(Math.sin(d), Math.cos(d));
export function maakLevend(g, S) {
  const n = S.poten.length, V = S.poten.map(() => ({ x: 0, y: 0, z: 0, a: 0, gx: 0, gz: 0, k: 0, u: -1, q: .25, duur: 9, van: null, naar: null, t: 0, T: 0, sinds: 9 }));
  const u = { x: 0, y: 0, z: 0, a: 0, v: 0, L: 1, h: 0, dw: 0, fi: 0, ga: 0, bocht: 0, s: {}, voet: V, grond: (p, q) => { const c = Math.cos(u.a), s = Math.sin(u.a); return g(u.x + p * c - q * s, u.z + p * s + q * c) - u.y; } };
  let er = false, vx = 0, vz = 0, ra = 0, va = 0, kant = 1, keer = 0, was = false, loopt = false; const vor = S.poten.map(() => 0);
  const plek = (i, x, z, a) => { const p = S.poten[i], e = S.sta?.(u.s, i, S.dwars ? u.dw : u.h), px = p.x + (e?.[0] ?? 0), pz = p.z + (e?.[1] ?? 0), c = Math.cos(a), s = Math.sin(a), k = 1 / Math.hypot(1, u.h), X = x + px * c * k - pz * s, Z = z + px * s * k + pz * c; return [X, Z, a]; };
  const op = (i, T, hoog) => { const f = V[i]; f.van = [f.x, f.z, f.a, f.gx, f.gz]; f.t = 0; f.T = T; f.u = 0; f.k = hoog; }, hel = (f, x, z) => { f.gx = (g(x + .12, z) - g(x - .12, z)) / .24; f.gz = (g(x, z + .12) - g(x, z - .12)) / .24; };
  const zetNeer = () => V.forEach((f, i) => { const p = plek(i, u.x, u.z, u.a); f.x = p[0]; f.z = p[1]; f.a = p[2]; f.y = g(f.x, f.z); hel(f, f.x, f.z); f.u = -1; f.sinds = 9; });
  /* p = { x, z, a (kijkrichting, 0 = oost), y? } plus wat de tekenaar wil weten (last, ren, leidt, trek, pak ...) */
  return { u, stap(p, dt) { u.s = p; if (!er || Math.hypot(p.x - u.x, p.z - u.z) > 6) { er = true; u.x = p.x; u.z = p.z; u.a = ra = p.a; vx = vz = u.v = 0; u.y = g(u.x, u.z); zetNeer(); loopt = false; } if (dt <= 0) return u; dt = Math.min(dt, .1);
      /* het lijf volgt met een veer zonder doorslag: vertrekken, draaien en stoppen gaan geleidelijk */
      const W = 7.5, ax = (p.x - u.x) * W * W - vx * 2 * W, az = (p.z - u.z) * W * W - vz * 2 * W, e = 1 / (1 + 2 * W * dt + W * W * dt * dt); vx = (vx + (p.x - u.x) * W * W * dt) * e; vz = (vz + (p.z - u.z) * W * W * dt) * e; u.x += vx * dt; u.z += vz * dt; const v = Math.hypot(vx, vz); u.v = v;
      const A = p.a, da = bocht(A - ra), W2 = 6; va = (va + da * W2 * W2 * dt) / (1 + 2 * W2 * dt + W2 * W2 * dt * dt); va = klem(va, -S.draai, S.draai); ra += va * dt; u.bocht = mix(u.bocht, bocht(A - ra), Math.min(1, dt * 5));
      const l = S.lang ?? .4, cx = Math.cos(ra) * l, cz = Math.sin(ra) * l, h = (g(u.x + cx, u.z + cz) - g(u.x - cx, u.z - cz)) / (2 * l); u.h = mix(u.h, h, Math.min(1, dt * 7)); u.y = mix(u.y, g(u.x, u.z), Math.min(1, dt * 14));
      if (S.dwars) { const d = Math.abs(u.dw); if (d < .03) { if (was) keer++; was = false; kant = S.kant(keer, p); } else if (d > .3) was = true; u.dw = mix(d, S.dwars(u.h) * glad(.08, .3, v), Math.min(1, dt * 3)) * kant; } u.a = ra + (S.dwars ? u.dw : 0);
      u.ga = mix(u.ga, glad(.05, S.v0 ?? .6, v), Math.min(1, dt * 12)); const r = S.regel(Math.max(v, .12), u.h, p), L = u.L = mix(u.L, r.L, Math.min(1, dt * 3)), f0 = Math.max(.3, v / L), gaat = v > .14; if (loopt && !gaat) loopt = false;
      if (gaat && !loopt) { loopt = true; let b = 0, m = -9; V.forEach((f, i) => { const q = plek(i, u.x, u.z, u.a), d = (q[0] - f.x) * Math.cos(ra) + (q[1] - f.z) * Math.sin(ra) - (f.u >= 0 ? 9 : 0); if (d > m) { m = d; b = i; } }); u.fi = Math.floor(u.fi) + 1 + r.b - r.o[b] - 1e-4; V.forEach((_, i) => { vor[i] = frac(u.fi + r.o[i]); }); }
      if (loopt) u.fi += dt * f0;
      let lucht = V.filter(f => f.u >= 0).length;
      V.forEach((f, i) => { const F = frac(u.fi + r.o[i]);
        if (loopt && f.u < 0 && F >= r.b && F < 1 - .3 * (1 - r.b) && (vor[i] < r.b || f.sinds > .5 * r.b / f0)) { op(i, klem((1 - F) / f0, .14, 1.1), r.hoog); lucht++; } vor[i] = F;
        if (!loopt && f.u < 0 && lucht < (n > 2 ? 2 : 1) && f.sinds > .12 && !(n > 2 && V[i ^ 1].u >= 0)) { const q = plek(i, u.x, u.z, u.a), d = Math.hypot(q[0] - f.x, q[1] - f.z) + .12 * Math.abs(bocht(q[2] - f.a)) * (S.tol / .06); if (d > S.tol) { op(i, S.zwaai ?? .32, r.hoog * .6); lucht++; } }
        if (f.u >= 0) { f.t += dt; f.u = Math.min(1, f.t / f.T); const rest = f.T - f.t + (loopt ? r.b / 2 / f0 : 0), q = plek(i, u.x + vx * rest, u.z + vz * rest, u.a + va * Math.min(rest, .4)), s = S.voort ? klem(S.voort(f.u, u)) : f.u * f.u * (3 - 2 * f.u); f.x = mix(f.van[0], q[0], s); f.z = mix(f.van[1], q[1], s); f.a = f.van[2] + bocht(q[2] - f.van[2]) * s; const zb = Math.sin(Math.PI * f.u); hel(f, f.x, f.z); f.y = g(f.x, f.z) + f.k * (S.hef ? S.hef(f.u, u) : zb * zb * (1.25 - .5 * f.u)); f.q = 0; f.sinds = 0; if (f.u >= 1) { f.u = -1; f.y = g(f.x, f.z); } }
        else { f.sinds += dt; const T = r.b / f0; f.duur = loopt ? T : 9; f.q = loopt && F < r.b ? klem(F / r.b) : Math.min(f.q + dt / (S.duurmax ?? 1.3), .5); } });
      S.vooraf?.(u); return u; } }; }
/* een houding komt en gaat geleidelijk: k loopt naar 1 zolang iets geldt, en de vorige houding blijft staan tot ze weg is */
export const maakWissel = (duur = .5) => { let nu = null, k = 0; return (wens, dt) => { if (wens === nu) k = Math.min(1, k + dt / duur); else { k -= dt / duur * 1.4; if (k <= 0 || nu == null) { nu = wens; k = 0; } } return [nu, k]; }; };
