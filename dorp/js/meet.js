/* Meetkunde voor het dorp: lijnen, loodrechte assen en veelhoeken. Zuivere rekenregels, zonder three.js. */
export const klem = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, meng = (a, b, t) => a + (b - a) * t, glad = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function lot(z) { let s = Math.imul(z + 11, 2654435761) >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const afst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lengte = P => { let l = 0; for (let i = 1; i < P.length; i++) l += afst(P[i - 1], P[i]); return l; };
/* punten op vaste stap langs een lijn */
export function verdeel(P, stap) { const L = lengte(P), n = Math.max(1, Math.round(L / stap)), uit = []; let i = 0, weg = 0; for (let k = 0; k <= n; k++) { const s = L * k / n; while (i < P.length - 2 && weg + afst(P[i], P[i + 1]) < s) weg += afst(P[i], P[++i]); const t = klem((s - weg) / (afst(P[i], P[i + 1]) || 1)); uit.push([meng(P[i][0], P[i + 1][0], t), meng(P[i][1], P[i + 1][1], t)]); } return uit; }
export function strijk(P, r, keer = 1) { for (let n = 0; n < keer; n++) P = P.map((p, i) => { const w = Math.min(r, i, P.length - 1 - i); let x = 0, z = 0, t = 0; for (let k = -w; k <= w; k++) { const g = w + 1 - Math.abs(k); x += P[i + k][0] * g; z += P[i + k][1] * g; t += g; } return [x / t, z / t]; }); return P; }
/* een lijn als meetlat: s = afstand langs de lijn, d = haaks erop (positief = links van de looprichting). punt(s, d) en omgekeerd plaats(x, z) -> [s, d] */
export function lat(P0, stap = .5) {
  const P = verdeel(P0, stap), n = P.length, L = lengte(P), st = L / (n - 1), T = P.map((_, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], l = afst(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const op = s => { const q = klem(s / st, 0, n - 1.0001), i = q | 0, t = q - i, a = P[i], b = P[i + 1], u = T[i], v = T[i + 1]; let x = meng(u[0], v[0], t), z = meng(u[1], v[1], t); const l = Math.hypot(x, z) || 1; x /= l; z /= l; const over = s < 0 ? s : s > L ? s - L : 0; return [meng(a[0], b[0], t) + x * over, meng(a[1], b[1], t) + z * over, x, z]; };
  const punt = (s, d = 0) => { const [x, z, tx, tz] = op(s); return [x + tz * d, z - tx * d]; };
  const plaats = (x, z) => { let b = 1e9, bi = 0; for (let i = 0; i < n; i++) { const d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (d < b) { b = d; bi = i; } } let s = bi * st; for (let k = 0; k < 3; k++) { const [px, pz, tx, tz] = op(s); s += (x - px) * tx + (z - pz) * tz; if (s < 0 || s > L) { s = klem(s, 0, L); break; } } const [px, pz, tx, tz] = op(s); return [s, (x - px) * tz - (z - pz) * tx, Math.hypot(x - px, z - pz)]; };
  return { P, L, op, punt, plaats };
}
export const inVeelhoek = (V, x, z) => { let in_ = false; for (let i = 0, j = V.length - 1; i < V.length; j = i++) { const a = V[i], b = V[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) in_ = !in_; } return in_; };
export const naarLijnstuk = (a, b, x, z) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = klem(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)); return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t]; };
export const naarRand = (V, x, z) => { let b = 1e9; for (let i = 0, j = V.length - 1; i < V.length; j = i++) b = Math.min(b, naarLijnstuk(V[j], V[i], x, z)[0]); return b; };
export const opp = V => { let s = 0; for (let i = 0, j = V.length - 1; i < V.length; j = i++) s += V[j][0] * V[i][1] - V[i][0] * V[j][1]; return Math.abs(s) / 2; };
export const midden = V => [V.reduce((s, p) => s + p[0], 0) / V.length, V.reduce((s, p) => s + p[1], 0) / V.length];
/* overlappen twee bolle veelhoeken? (scheidende as), met speling */
export function raakt(A, B, speling = 0) { for (const [P, Q] of [[A, B], [B, A]]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = afst(a, b) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of P) { const d = p[0] * nx + p[1] * nz; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const p of Q) { const d = p[0] * nx + p[1] * nz; b0 = Math.min(b0, d); b1 = Math.max(b1, d); } if (a1 < b0 + speling || b1 < a0 + speling) return false; } return true; }
