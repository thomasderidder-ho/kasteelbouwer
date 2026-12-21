/* Kasteelbouwer – van wereldgegevens naar blokjes, op elke resolutie.
   Een brok (chunk) wordt opgebouwd op D blokjes per cel (12, 6, 3 of 2). Alles is een functie van de wereld en de seed,
   dus hetzelfde gebouw ziet er op elke resolutie hetzelfde uit, alleen fijner of grover. Geen DOM, geen three.js. */
import { rng, SQ3 } from './core.js';

export const CELL_M = 3, LEVEL_M = 1.2, GROUND0 = 0.6, WATER_Y = 0.15;
export const CH = 12; // cellen per brokzijde

/* ---------- palet (bleek, warm, stoffig; verzadiging laag) ---------- */
const C = {
  gras: [176, 158, 112], grasDroog: [190, 172, 128], struik: [112, 112, 78], rots: [196, 182, 156], rotsDonker: [150, 138, 118],
  basalt: [104, 98, 96], leem: [196, 164, 124], pad: [206, 188, 154], terras: [150, 116, 82], terrasMuur: [176, 160, 132],
  plein: [200, 184, 152], bedding: [160, 150, 130], kalk: [214, 198, 168], kalkLicht: [228, 216, 190],
  pleister: [[222, 208, 180], [214, 190, 160], [226, 214, 196], [206, 184, 150]],
  hout: [92, 70, 50], deur: [70, 52, 38], gat: [36, 30, 28], dakLeem: [176, 150, 112], gewelf: [212, 196, 166],
  olijf: [124, 128, 96], olijfLicht: [148, 150, 116], vijg: [104, 118, 74], cipres: [58, 72, 52], den: [78, 92, 62], carob: [86, 98, 62], stam: [96, 80, 64],
  roest: [168, 110, 76], korstmos: [190, 160, 90], moeras: [112, 116, 86],
};
export const PALETTE = C;
const hsh = (a, b, c) => { const h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return h - Math.floor(h); };

/* ---------- grondhoogte ---------- */
// Een cel is een vlak terras; tussen cellen met 1 niveau verschil een helling (tenzij er een terrasmuur staat), bij 2 of meer een rotswand.
export function makeGround(w) {
  const W = w.W, H = w.H, rowH = SQ3 / 2;
  const cellAt = (x, z) => { // wereld (in cellen) → cel-index
    const r = z / rowH, q = x - r / 2;
    let rx = Math.round(q), rz = Math.round(r), ry = Math.round(-q - r);
    const dx = Math.abs(rx - q), dz = Math.abs(rz - r), dy = Math.abs(ry + q + r);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy <= dz) rz = -rx - ry;
    const cx = rx + ((rz - (rz & 1)) >> 1), cy = rz;
    if (cx < 0 || cy < 0 || cx >= W || cy >= H) return -1;
    return cy * W + cx;
  };
  const baseY = i => w.kind[i] === 2 ? -0.6 : GROUND0 + w.lev[i] * LEVEL_M - (w.dug && w.dug[i] ? 1.3 : 0);
  const centre = i => [(i % W) + .5 * ((i / W | 0) & 1), (i / W | 0) * rowH];
  // hoogte in meter op wereldpunt (x, z in cellen)
  const height = (x, z) => {
    const i = cellAt(x, z); if (i < 0) return GROUND0;
    let y = baseY(i);
    // naar de dichtstbijzijnde buur met 1 niveau verschil glooien, in de buitenste strook van de cel
    const [cx, cz] = centre(i);
    let blend = 0;
    for (const j of w.nb[i]) {
      const d = w.lev[j] - w.lev[i]; if (Math.abs(d) !== 1 || w.kind[j] === 2 || w.kind[i] === 2) continue;
      if ((d < 0 && w.terraceWall[i]) || (d > 0 && w.terraceWall[j])) continue; // terrasmuur: geen helling
      if (w.use[i] === 7 || w.use[j] === 7 || (w.dug && (w.dug[i] || w.dug[j]))) continue;
      const [jx, jz] = centre(j), ux = jx - cx, uz = jz - cz, t = (x - cx) * ux + (z - cz) * uz; // 0 in het midden, .5 op de rand
      if (t > .2) { const s = Math.min(1, (t - .2) / .3); blend += d * LEVEL_M * .5 * s * s * (3 - 2 * s); }
    }
    return y + blend;
  };
  return { cellAt, height, baseY, centre };
}

/* ---------- een brok opbouwen ---------- */
export function buildChunk(w, G, cxI, cyI, D) { return buildRegion(w, G, cxI * CH, cyI * CH, (cxI + 1) * CH, (cyI + 1) * CH, D); }
/* Een rechthoek van cellen [cx0, cx1) × [cy0, cy1) als blokjes op D per cel. */
export function buildRegion(w, G, cx0, cy0, cx1, cy1, D, opt = {}) {
  const s = CELL_M / D;                                   // blokje in meter
  const x0c = cx0 - .5, x1c = cx1, z0c = (cy0 - .5) * SQ3 / 2, z1c = (cy1 - .5) * SQ3 / 2;
  const ox = Math.floor(x0c * CELL_M / s) - 1, oz = Math.floor(z0c * CELL_M / s) - 1;
  const nx = Math.ceil(x1c * CELL_M / s) + 1 - ox, nz = Math.ceil(z1c * CELL_M / s) + 1 - oz;
  // hoogtebereik
  let ymin = 1e9, ymax = -1e9; const gy = new Float32Array(nx * nz), gi = new Int32Array(nx * nz);
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    const wx = (ox + x + .5) * s / CELL_M, wz = (oz + z + .5) * s / CELL_M, i = G.cellAt(wx, wz);
    const h = G.height(wx, wz); gy[z * nx + x] = h; gi[z * nx + x] = i;
    if (h < ymin) ymin = h; if (h > ymax) ymax = h;
  }
  const oy = Math.floor((ymin - 2) / s), ny = Math.ceil((ymax + (opt.headroom ?? 14)) / s) - oy;
  const V = new Voxels(nx, ny, nz, [ox * s, oy * s, oz * s], s);
  // grond
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    const k = z * nx + x, i = gi[k], top = Math.round(gy[k] / s) - oy, wx = ox + x, wz = oz + z;
    const col = groundColour(w, i, wx, wz, s, top);
    const depth = Math.min(top, Math.ceil(2.2 / s));
    for (let y = Math.max(0, top - depth); y < top; y++) { const d = top - 1 - y; const f = d === 0 ? 1 : d < 2 / s * .3 ? .86 : .7; V.set(x, y, z, col[0] * f, col[1] * f, col[2] * f); }
    // rotswand: zichtbare gelaagde kalksteen
    if (i >= 0 && w.kind[i] === 1) for (let y = Math.max(0, top - depth); y < top; y++) { const band = hsh(Math.floor((y + oy) * s / .45), Math.floor(wx * s / 2.5), 3) * .16; const c = w.geo[i] === 1 ? C.basalt : C.rots; const f = .78 + band + ((y + oy) % Math.max(1, Math.round(.45 / s)) === 0 ? -.1 : 0); V.set(x, y, z, c[0] * f, c[1] * f, c[2] * f); }
  }
  const ctx = { w, G, V, s, ox, oy, oz, D, gyAt: (x, z) => G.height(x * s / CELL_M, z * s / CELL_M) };
  // terrasmuren: droge steen op de rand naar het lagere buurterras
  for (let cy = cy0 - 1; cy <= cy1; cy++) for (let cx = cx0 - 1; cx <= cx1; cx++) {
    if (cx < 0 || cy < 0 || cx >= w.W || cy >= w.H) continue; const i = cy * w.W + cx;
    if (w.terraceWall[i]) terraceWall(ctx, i);
  }
  // huizen en bomen
  for (const h of w.houses) { const c = h.cells[0], cx = c % w.W, cy = c / w.W | 0; if (cx >= cx0 - 3 && cx < cx1 + 3 && cy >= cy0 - 3 && cy < cy1 + 3) house(ctx, h); }
  for (let cy = cy0 - 2; cy < cy1 + 2; cy++) for (let cx = cx0 - 2; cx < cx1 + 2; cx++) {
    if (cx < 0 || cy < 0 || cx >= w.W || cy >= w.H) continue; const i = cy * w.W + cx;
    if (w.tree[i]) tree(ctx, i);
  }
  for (const pl of w.plazas) for (const c of pl.cells) { const cx = c % w.W, cy = c / w.W | 0; if (cx >= cx0 - 1 && cx <= cx1 && cy >= cy0 - 1 && cy <= cy1) plazaBits(ctx, pl, c); }
  return V;
}

function groundColour(w, i, wx, wz, s, top) {
  if (i < 0) return C.gras;
  if (w.dug && w.dug[i]) { const f = .8 + hsh(Math.floor(wx * s / .4), Math.floor(wz * s / .4), 7) * .2; return [118 * f, 94 * f, 70 * f]; }
  const n = .92 + hsh(Math.floor(wx * s / .6), Math.floor(wz * s / .6), 1) * .14;
  const k = w.kind[i];
  let c = k === 10 ? C.moeras : k === 1 ? (w.geo[i] === 1 ? C.basalt : C.rots) : k === 2 ? C.bedding : k === 3 ? C.struik : k === 4 ? C.pad : k === 5 ? C.terras : k === 6 ? C.plein : k === 7 ? C.pad : (w.geo[i] === 2 ? C.leem : C.gras);
  if (k === 0 && hsh(Math.floor(wx * s / 1.4), Math.floor(wz * s / 1.4), 5) > .55) c = C.grasDroog;
  if (k === 5) { // ploegvoren langs de hoogtelijn
    const f = (Math.floor(wz * s / .7) % 2) ? .9 : 1.04; return [c[0] * f * n, c[1] * f * n, c[2] * f * n];
  }
  if (k === 6 || (k === 4 && w.path[i] > 12)) { // plaveisel
    const px = Math.floor(wx * s / .5), pz = Math.floor(wz * s / .5), f = .86 + hsh(px, pz, 2) * .2; return [c[0] * f, c[1] * f, c[2] * f];
  }
  return [c[0] * n, c[1] * n, c[2] * n];
}

/* ---------- terrasmuur ---------- */
function terraceWall(ctx, i) {
  const { w, G, V, s, ox, oy, oz } = ctx; const [cx, cz] = G.centre(i);
  for (const j of w.nb[i]) {
    if (w.lev[j] >= w.lev[i]) continue;
    const [jx, jz] = G.centre(j), ux = jx - cx, uz = jz - cz;
    // de rand van de cel naar j: punten met projectie .42-.5 op de richting naar j
    const R = rng(i * 31 + j);
    const ext = .52 * CELL_M;
    for (let a = -ext; a <= ext; a += s) for (let t = .4; t <= .5; t += s / CELL_M) {
      const px = (cx + ux * t - uz * a / CELL_M) * CELL_M, pz = (cz + uz * t + ux * a / CELL_M) * CELL_M;
      const vx = Math.floor(px / s) - ox, vz = Math.floor(pz / s) - oz;
      if (vx < 0 || vz < 0 || vx >= V.nx || vz >= V.nz) continue;
      if (G.cellAt(px / CELL_M, pz / CELL_M) !== i) continue;
      const top = Math.round(G.baseY(i) / s) - oy + Math.round(.15 / s), bot = Math.round(G.baseY(j) / s) - oy - 1;
      for (let y = bot; y < top; y++) {
        const row = Math.floor((y + oy) * s / .3), stone = Math.floor((a + row * .37) / .45), f = .76 + hsh(stone, row, i) * .3;
        const c = C.terrasMuur; V.set(vx, y, vz, c[0] * f, c[1] * f, c[2] * f);
      }
    }
  }
}

/* ---------- huis (R3-R6) ---------- */
function house(ctx, h) {
  const { w, G, V, s, ox, oy, oz, D } = ctx, R = rng(h.seed);
  const mat = h.mat === 'basalt' ? C.basalt : h.mat === 'leem' ? C.leem : C.kalk;
  const plaster = h.plaster >= 0 ? C.pleister[h.plaster] : null;
  const ang = h.rot * Math.PI / 180, ca = Math.cos(ang), sa = Math.sin(ang);
  // elke cel van het huis is een kamer: een licht scheve doos, gedraaid volgens h.rot
  h.cells.forEach((c, k) => {
    const [cx, cz] = G.centre(c), base = G.baseY(c), Rk = rng(h.seed + k * 17);
    const hw = CELL_M * (k ? Rk.range(.32, .44) : h.width / 2), hd = CELL_M * (k ? Rk.range(.3, .42) : h.depth / 2);
    const storeys = k ? (Rk() < .4 ? h.storeys : 1) : h.storeys, wallH = storeys * 2.7 + (k ? 0 : 0);
    const roof = k && Rk() < .3 ? 'plat' : h.roof;
    const px0 = cx * CELL_M, pz0 = cz * CELL_M, thick = .7;
    const lowY = Math.round((base - 1.2) / s) - oy, y0 = Math.round(base / s) - oy, yTop = Math.round((base + wallH) / s) - oy;
    const xmin = Math.floor((px0 - CELL_M * .7) / s) - ox, xmax = Math.ceil((px0 + CELL_M * .7) / s) - ox, zmin = Math.floor((pz0 - CELL_M * .7) / s) - oz, zmax = Math.ceil((pz0 + CELL_M * .7) / s) - oz;
    const ruin = h.ruin;
    for (let vz = Math.max(0, zmin); vz <= Math.min(V.nz - 1, zmax); vz++) for (let vx = Math.max(0, xmin); vx <= Math.min(V.nx - 1, xmax); vx++) {
      const wx = (vx + ox + .5) * s - px0, wz = (vz + oz + .5) * s - pz0;
      const u = wx * ca + wz * sa, v = -wx * sa + wz * ca;                 // lokale assen
      const wob = (hsh(Math.floor(u / .5), k, h.id) - .5) * .12;           // onregelmatige gevel
      if (Math.abs(u) > hw + wob || Math.abs(v) > hd + wob) continue;
      const edge = Math.abs(u) > hw - thick || Math.abs(v) > hd - thick;
      const side = Math.abs(u) / hw > Math.abs(v) / hd ? (u > 0 ? 'O' : 'W') : (v > 0 ? 'Z' : 'N');
      // dak: plat met borstwering, of een gewelf (bol)
      let top = yTop;
      const rn = Math.max(Math.abs(u) / hw, Math.abs(v) / hd);
      if (roof === 'gewelf' || roof === 'koepel') { const bulge = roof === 'koepel' ? Math.sqrt(Math.max(0, 1 - (u * u) / (hw * hw) - (v * v) / (hd * hd))) * 1.3 : Math.sqrt(Math.max(0, 1 - (v * v) / (hd * hd))) * .9; top = yTop + Math.round(bulge / s); }
      else if (edge && rn > .9) top = yTop + Math.max(1, Math.round(.3 / s));
      if (ruin) { top = Math.min(top, y0 + Math.round((1.2 + hsh(Math.floor(u / .6), Math.floor(v / .6), h.id) * 2.6) / s)); if (!edge) continue; }
      for (let y = Math.max(0, lowY); y < Math.min(V.ny, top); y++) {
        const wy = (y + oy) * s - base;                                    // hoogte boven de vloer
        if (!edge && y < yTop - 1 && !(roof !== 'plat' && y >= yTop - 1)) { if (y < y0) { V.set(vx, y, vz, mat[0] * .6, mat[1] * .6, mat[2] * .6); } continue; } // hol binnen
        // openingen: deur aan de luwe zijde, kleine ramen hoog, rookgaten onder de dakrand
        if (edge && !ruin && D >= 6) {
          const along = side === 'O' || side === 'W' ? v : u;
          if (side === h.doorSide && k === 0 && Math.abs(along) < .45 && wy > 0 && wy < 1.9) { if (Math.abs(u) > hw - .25 || Math.abs(v) > hd - .25) { V.set(vx, y, vz, ...C.deur); } continue; }
          if (side !== 'W' && storeys > 1 && Math.abs(along - .6) < .25 && wy > 3.6 && wy < 4.3) { V.set(vx, y, vz, ...C.gat); continue; }
          if (D >= 12 && side !== 'W' && Math.abs(along + .4) < .13 && Math.abs(wy - (wallH - .35)) < .12) { V.set(vx, y, vz, ...C.gat); continue; }
        }
        // steen of pleister; vochtband onderaan, herstelvakken, korstmos aan de noordzijde
        let c = mat;
        const row = Math.floor((y + oy) * s / .26), along2 = (side === 'O' || side === 'W') ? v : u, stone = Math.floor((along2 + (row % 2) * .2) / (h.mat === 'basalt' ? .45 : .6));
        let f = .82 + hsh(stone, row, h.id) * .26;
        if (plaster && wy > .3 && !(hsh(Math.floor(along2 / .7), Math.floor(wy / .7), h.id + 3) < .18 && side === 'W')) { c = plaster; f = .95 + hsh(Math.floor(along2 / 1.2), Math.floor(wy / 1.2), h.id) * .06; }
        if (wy < .5) f *= .84;                                             // vochtband
        if (side === 'N' && hsh(stone, row, 9) < .08) c = C.korstmos;
        if (y >= yTop && roof === 'plat') { c = C.dakLeem; f = .9 + hsh(vx, vz, 4) * .12; }
        if (y >= yTop && roof !== 'plat') { c = plaster || C.gewelf; f = .95; }
        V.set(vx, y, vz, c[0] * f, c[1] * f, c[2] * f);
      }
    }
    // dingen op het platte dak
    if (roof === 'plat' && !ruin && D >= 6 && k === 0) h.roofItems.forEach((it, n) => {
      const a = (n - 1) * .8, px = px0 + ca * a, pz = pz0 + sa * a, vx = Math.floor(px / s) - ox, vz = Math.floor(pz / s) - oz, yb = yTop;
      const col = it === 'kruik' ? C.roest : it === 'vijgen' ? [120, 90, 70] : it === 'stro' ? [210, 190, 130] : it === 'was' ? [230, 226, 214] : C.hout;
      const r = Math.max(1, Math.round(.25 / s)), hh = Math.max(1, Math.round((it === 'ladder' ? 1.6 : .4) / s));
      for (let y = 0; y < hh; y++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) V.set(vx + dx, yb + y, vz + dz, ...col);
    });
    // buitentrap tegen de gevel
    if (h.stairOut && k === 0 && !ruin) {
      const steps = Math.round(2.7 / .3);
      for (let st = 0; st < steps; st++) for (let b = 0; b < .9; b += s) {
        const a = -hw + .3 + st * .3, px = px0 + ca * a - sa * (hd + .2 + b), pz = pz0 + sa * a + ca * (hd + .2 + b);
        const vx = Math.floor(px / s) - ox, vz = Math.floor(pz / s) - oz;
        for (let y = y0; y < y0 + Math.round((st + 1) * .3 / s); y++) V.set(vx, y, vz, mat[0] * .9, mat[1] * .9, mat[2] * .9);
      }
    }
  });
}

/* ---------- bomen (O6) ---------- */
function tree(ctx, i) {
  const { w, G, V, s, ox, oy, oz } = ctx, R = rng(i * 7 + 1), t = w.tree[i], age = w.treeAge[i] / 255;
  const [cx, cz] = G.centre(i), px = (cx + R.range(-.25, .25)) * CELL_M, pz = (cz + R.range(-.25, .25)) * CELL_M;
  const base = G.height(px / CELL_M, pz / CELL_M), vx = Math.floor(px / s) - ox, vz = Math.floor(pz / s) - oz, vy = Math.round(base / s) - oy;
  const blob = (bx, by, bz, rx, ry, rz, col, var_ = .12) => {
    const ax = Math.ceil(rx / s), ay = Math.ceil(ry / s), az = Math.ceil(rz / s);
    for (let y = -ay; y <= ay; y++) for (let z = -az; z <= az; z++) for (let x = -ax; x <= ax; x++) {
      const d = (x * s / rx) ** 2 + (y * s / ry) ** 2 + (z * s / rz) ** 2; if (d > 1) continue;
      const n = hsh(Math.floor((bx * s + x * s) / .35), Math.floor((by * s + y * s) / .35), Math.floor((bz * s + z * s) / .35));
      if (d > .7 && n < .35) continue; // rafelige rand
      const f = 1 - var_ + n * var_ * 2 + (y > 0 ? .08 : -.06);
      V.set(bx + x, by + y, bz + z, col[0] * f, col[1] * f, col[2] * f);
    }
  };
  const trunk = (hgt, r, lean = 0) => { const n = Math.round(hgt / s), rr = Math.max(0, Math.round(r / s) - 1); for (let y = 0; y < n; y++) { const sx = Math.round(lean * y * s / s); for (let dz = -rr; dz <= rr; dz++) for (let dx = -rr; dx <= rr; dx++) V.set(vx + dx + sx, vy + y, vz + dz, ...C.stam); } };
  if (t === 1) { // olijf: knoestige stam, brede zilvergroene kruin
    const sc = .7 + age * .8; trunk(1.2 * sc, .25 * sc, .3);
    for (let k = 0; k < 4; k++) blob(vx + Math.round(R.range(-1, 1) * sc / s), vy + Math.round((1.6 + R.range(0, .8)) * sc / s), vz + Math.round(R.range(-1, 1) * sc / s), 1.1 * sc, .7 * sc, 1.1 * sc, k % 2 ? C.olijf : C.olijfLicht, .16);
  } else if (t === 2) { const sc = .8 + age * .5; trunk(1 * sc, .18 * sc); blob(vx, vy + Math.round(1.8 * sc / s), vz, 1.6 * sc, 1.1 * sc, 1.6 * sc, C.vijg); }
  else if (t === 3) { const sc = .8 + age * .6; trunk(.6, .15); blob(vx, vy + Math.round(3.4 * sc / s), vz, .55 * sc, 3.2 * sc, .55 * sc, C.cipres, .1); }
  else if (t === 4) { const sc = .8 + age * .7; trunk(4 * sc, .22 * sc); blob(vx, vy + Math.round(5 * sc / s), vz, 2.2 * sc, 1 * sc, 2.2 * sc, C.den); blob(vx + Math.round(.8 / s), vy + Math.round(5.8 * sc / s), vz, 1.4 * sc, .7 * sc, 1.4 * sc, C.den); }
  else if (t === 5) { const sc = .8 + age * .6; trunk(1.3 * sc, .22 * sc); blob(vx, vy + Math.round(2.2 * sc / s), vz, 2 * sc, 1.3 * sc, 2 * sc, C.carob); }
  else if (t === 7) { blob(vx, vy + Math.round(.4 / s), vz, R.range(1.1, 1.4), .95, R.range(1, 1.3), C.rots, .14); }
  else if (t === 6) { blob(vx, vy + Math.round(.3 / s), vz, R.range(.5, .9), .45, R.range(.5, .9), C.struik, .2); }
}

function plazaBits(ctx, pl, c) {
  const { G, V, s, ox, oy, oz } = ctx; if (c !== pl.cells[pl.cells.length - 1] || !pl.well) return;
  const [cx, cz] = G.centre(c), px = cx * CELL_M, pz = cz * CELL_M, base = G.baseY(c), vx = Math.floor(px / s) - ox, vz = Math.floor(pz / s) - oz, vy = Math.round(base / s) - oy;
  const r = Math.round(.7 / s), r2 = Math.round(.45 / s), hgt = Math.max(1, Math.round(.7 / s));
  for (let y = 0; y < hgt; y++) for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, z); if (d <= r && d > r2) V.set(vx + x, vy + y, vz + z, ...C.kalk); else if (d <= r2 && y === 0) V.set(vx + x, vy + y, vz + z, ...C.gat); }
}

/* ---------- blokjes en mesher met hoekschaduw ---------- */
export class Voxels {
  constructor(nx, ny, nz, o, s) { this.nx = nx; this.ny = ny; this.nz = nz; this.o = o; this.s = s; this.c = new Uint32Array(nx * ny * nz); }
  set(x, y, z, r, g, b) { x |= 0; y |= 0; z |= 0; if (x < 0 || y < 0 || z < 0 || x >= this.nx || y >= this.ny || z >= this.nz) return; this.c[(y * this.nz + z) * this.nx + x] = 1 << 24 | (Math.max(0, Math.min(255, r | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, b | 0)); }
  get(x, y, z) { if (x < 0 || y < 0 || z < 0 || x >= this.nx || y >= this.ny || z >= this.nz) return 0; return this.c[(y * this.nz + z) * this.nx + x]; }
  /* geeft typed arrays terug (positie, normaal, kleur, index); de rand van 1 blokje rondom wordt niet getekend (die hoort bij de buur) */
  mesh() {
    const { nx, ny, nz, s, c } = this, [ox, oy, oz] = this.o;
    const F = [[1, 0, 0, [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [-1, 0, 0, [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]], [0, 1, 0, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [0, -1, 0, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]], [0, 0, 1, [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]], [0, 0, -1, [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]];
    const shade = [.86, .8, 1, .55, .9, .76];
    let cap = 1 << 16, pos = new Float32Array(cap * 3), nor = new Int8Array(cap * 3), col = new Uint8Array(cap * 3), n = 0;
    const grow = () => { cap *= 2; const p = new Float32Array(cap * 3); p.set(pos); pos = p; const q = new Int8Array(cap * 3); q.set(nor); nor = q; const r = new Uint8Array(cap * 3); r.set(col); col = r; };
    const g = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) ? 0 : c[(y * nz + z) * nx + x];
    for (let y = 0; y < ny; y++) for (let z = 1; z < nz - 1; z++) for (let x = 1; x < nx - 1; x++) {
      const v = c[(y * nz + z) * nx + x]; if (!v) continue;
      const r = v >> 16 & 255, gg = v >> 8 & 255, b = v & 255;
      for (let f = 0; f < 6; f++) {
        const [dx, dy, dz, corners] = F[f];
        if (g(x + dx, y + dy, z + dz)) continue;
        if (n + 4 > cap) grow();
        for (const [cx, cy, cz] of corners) {
          const sx = cx ? 1 : -1, sy = cy ? 1 : -1, sz = cz ? 1 : -1;
          let occ;
          if (dx) occ = (g(x + dx, y + sy, z) ? 1 : 0) + (g(x + dx, y, z + sz) ? 1 : 0) + (g(x + dx, y + sy, z + sz) ? 1 : 0);
          else if (dy) occ = (g(x + sx, y + dy, z) ? 1 : 0) + (g(x, y + dy, z + sz) ? 1 : 0) + (g(x + sx, y + dy, z + sz) ? 1 : 0);
          else occ = (g(x + sx, y, z + dz) ? 1 : 0) + (g(x, y + sy, z + dz) ? 1 : 0) + (g(x + sx, y + sy, z + dz) ? 1 : 0);
          const sh = shade[f] * (1 - occ * .16);
          pos[n * 3] = ox + (x + cx) * s; pos[n * 3 + 1] = oy + (y + cy) * s; pos[n * 3 + 2] = oz + (z + cz) * s;
          nor[n * 3] = dx; nor[n * 3 + 1] = dy; nor[n * 3 + 2] = dz;
          col[n * 3] = r * sh; col[n * 3 + 1] = gg * sh; col[n * 3 + 2] = b * sh; n++;
        }
      }
    }
    const idx = new Uint32Array(n / 4 * 6);
    for (let q = 0, k = 0; q < n; q += 4) { idx[k++] = q; idx[k++] = q + 1; idx[k++] = q + 2; idx[k++] = q; idx[k++] = q + 2; idx[k++] = q + 3; }
    return { pos: pos.subarray(0, n * 3), nor: nor.subarray(0, n * 3), col: col.subarray(0, n * 3), idx, quads: n / 4 };
  }
}
