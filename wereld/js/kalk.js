/* Kasteelbouwer – kalk volgt het gezin, niet het volume (Thomas, 22 dec): wie zijn huis wit, wit ook wat eraan vasthangt. Dat zijn de tuinmuur,
   de borstwering voor de deur, de wang van de buitentrap, de schouw en, dunner, het leem en de rugmuur onder het riet dat bleef.
   Nooit gewit: sokkel, bestrating, treden, grote keermuren, trap, brug en ruïne.
   Elk vlak wordt gewit door wie erop uitkijkt: de binnenkant door het gezin van dat erf, de straatkant door de eigenaar van de muur.
   Verder van het huis wordt de laag dunner en stopt ze; witten twee buren, dan loopt het wit door. Zuivere data, geen three.js. */
import { MOD, S } from './hellingdorp.js';
const glad = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LAAG = 1.4;                                                   // hoger is het een keermuur van het terras, en die blijft steen
const LEEM = [183, 155, 120], KALK = [240, 233, 218], hex = t => '#' + LEEM.map((a, i) => Math.round(a + (KALK[i] - a) * t).toString(16).padStart(2, '0')).join('');

export function kalkMee(G, D) { if (!D.witVan) return G; const { nu, nv } = D.plan, H = [], perErf = new Map(), huis = new Map(), ix = (u, v) => Math.max(0, Math.min(nv - 1, Math.floor(v))) * nu + Math.max(0, Math.min(nu - 1, Math.floor(u)));
  for (const g of D.voeten) { const w = (D.witVan.get(g.id) || 0) * (D.deelsWit?.(g.id, { vol: -1 }) ?? 1); huis.set(g.id, { g, w }); if (w < .05) continue; const h = { g, w, oud: D.oudVan?.get(g.id) ?? .4 }; H.push(h); (perErf.get(g.erf) || perErf.set(g.erf, []).get(g.erf)).push(h); } if (!H.length) return G;
  const ver = (g, u, v) => Math.hypot(Math.max(g.u0 - u, 0, u - g.u0 - g.du), Math.max(g.v0 - v, 0, v - g.v0 - g.dv)) * MOD;
  // hoe wit een punt wordt door het gezin van een erf; zonder erf (een borstwering langs het pad) enkel vlak voor het huis
  const van = (erf, u, v) => { let w = 0; if (erf != null) for (const h of perErf.get(erf) || []) w = Math.max(w, h.w * (1 - glad(5, 11, ver(h.g, u, v)))); return w; }, vlakbij = (u, v) => { let w = 0; for (const h of H) w = Math.max(w, h.w * .9 * (1 - glad(1.6, 4.5, ver(h.g, u, v)))); return w; };
  for (const k of ['massa', 'keermuur', 'boogsteen']) for (const Q of G[k] || []) { const o = Q[4]; if (!o || Q[0][3] == null) continue;
    if (huis.has(o.id)) { if (k !== 'massa') { const w = huis.get(o.id).w; if (w > .05 && k === 'keermuur') o.wit = w; } continue; }   // de wang van de buitentrap
    const naam = String(o.id ?? ''), erf = naam.startsWith('erf') ? +naam.slice(3) : null; if (erf == null && !/^(as|pad)/.test(naam)) continue; if (k === 'boogsteen') continue;
    if (!o.rand && (erf == null || !(o.y1 - o.y0 < LAAG))) continue;   // de keermuur onder een pad blijft steen, ook waar ze laag is
    const [a, b, c, d] = Q, e = [c[3] - a[3], c[1] - a[1], c[4] - a[4]], f = [d[3] - b[3], d[1] - b[1], d[4] - b[4]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, m = [0, 1, 2, 3].reduce((s, i) => [s[0] + Q[i][3] / 4, s[1] + Q[i][4] / 4], [0, 0]), plat = Math.abs(n[1]) / l > .6;
    const uit = s => ix(m[0] + n[0] / l * s * .8, m[1] + n[2] / l * s * .8), zijde = i => D.soort[i] === S.HOF || D.soort[i] === S.SOKKEL ? D.huis[i] >= 0 ? huis.get(D.huis[i])?.g.erf ?? D.huis[i] : null : null, i = uit(1), kijkt = plat ? null : zijde(i), grond = D.niv[i];
    const wie = [...new Set([kijkt ?? erf, ...(plat ? [erf, ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => zijde(ix(m[0] + x, m[1] + y)))] : [])])].filter(q => q != null);
    const W = [0, 1, 2, 3].map(q => { const [, y, , u, v] = Q[q]; const w = Math.max(vlakbij(u, v), ...wie.map(z => van(z, u, v))); return w * (plat ? 1 : .72 + .28 * glad(.05, .6, y - grond)); });
    if (Math.max(...W) < .04) continue; o.witV = W; if (k === 'massa') { const oud = Math.max(...wie.flatMap(z => (perErf.get(z) || []).map(h => h.oud)), .35); o.slijt = [0, 1, 2, 3].map(q => [plat ? 9 : Q[q][1] - grond, 9, 9, oud]); } }
  // een huis onder pannen of steenplaten wordt gewit tot op de vloer.
  // het deel dat onder riet bleef: een dunne laag op leem en rugmuur, een volle op de schouw; de sokkel blijft steen
  for (const k of ['h:leem', 'h:keer', 'h:steen']) for (const Q of G[k] || []) { const h = huis.get(Q[4]?.id); if (!h || h.w < .05 || !h.g.deel && h.g.omzet !== 2) continue; const heel = (h.g.dekking === 'pan' || h.g.dekking === 'plaat') && !h.g.deel, y0 = h.g.vloer ?? h.g.peil ?? 0;
    if (k === 'h:leem') Q[4] = { ...Q[4], kleur: hex(.62 * h.w), wit: .6 * h.w }; else if (Q.slice(0, 4).every(p => p[1] > y0 + (heel ? -.08 : k === 'h:steen' ? .7 : .1))) Q[4] = { ...Q[4], wit: h.w * (heel || k === 'h:steen' ? .95 : .75) }; }
  return G; }
