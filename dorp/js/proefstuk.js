/* Proefstukken voor de kijkpagina: een smal huisje van 5 bij 1,6 m onder een rieten schilddak, zodat elk materiaal te zien is onder een echte dakrand, op een voet en om een hoek.
   In het dorp zelf wordt dit niet gebruikt; daar tekent huis.js de muren. */
import { Bouw, V, meng, ruis3 } from '../../kern/js/jaar1/model/bouw.js';
import { rietvlak, rietkant } from '../../kern/js/jaar1/model/riet.js';
import { wand } from './skelet.js'; import { steendak, kap } from './steendak.js'; import { stapelmuur } from './stapelmuur.js'; import { openingen } from './opening.js'; import { aarde, spat } from './voet.js'; import { bouwafval } from './bouwplaats.js';
const { een } = V;
export const STUK = {
  leem: { oud: 14, zaad: 4 }, leemnieuw: { oud: 1, zaad: 4 }, plank: { vul: 'plank', oud: 12, zaad: 7 }, planknieuw: { vul: 'plank', oud: 1, zaad: 7 }, skelet: { kaal: true, oud: 0, zaad: 4 },
  /* de overgang: het huis van 14 jaar geleden, met een vak dat na de storm in planken is gezet, een vak met verse leem, en een nieuwe voet aan een rotte stijl */
  overgang: { oud: 15, zaad: 4, per: k => k.i === 3 ? { vul: 'plank', oud: 2 } : k.i === 1 && k.v0(k.p) < 1 ? { oud: .5 } : null, schoen: [{ i: 1, h: .62, oud: .6 }, { i: 3, h: .5, oud: 1.5 }] },
  /* levering 2: links het begin (draaistijl, leren lussen, spijlen), rechts later (gesmede gehengen, kozijn, doek) */
  open: { oud: 9, zaad: 6, open: () => [{ u0: .62, u1: 1.5, v0: 0, v1: 1.86, deur: 1, kant: -1, oud: 9 }, { u0: 2.55, u1: 3.05, v0: .95, v1: 1.62, luik: 1, kant: 1, stand: 1, dorpel: 'hout' }, { u0: 3.8, u1: 4.4, v0: .9, v1: 1.62, luik: 2, stand: 1, ijzer: 1, kozijn: 1, vulling: 'doek', dorpel: 'hout', oud: 3 }] },
  stal: { vul: 'plank', oud: 12, zaad: 8, open: () => [{ u0: .95, u1: 1.85, v0: 0, v1: 1.8, deur: 1, half: 1, stand: 1, kant: -1, ijzer: 1, diepte: 1.4 }, { u0: 2.6, u1: 3.5, v0: 0, v1: 1.86, deur: 1, stand: .55, kant: 1, diepte: 1.4, oud: 5 }, { u0: 4.05, u1: 4.5, v0: 1, v1: 1.6, luik: 1, kant: -1, stand: 0, ijzer: 1 }] },
  /* levering 3: een nieuwe muur, en een muur die drie keer verbouwd is: oude hoek met rechte naad, opgehoogd, raam dichtgezet */
  steen: { steen: 1, oud: 8, zaad: 5, open: () => [{ u0: .8, u1: 1.65, v0: -.2, v1: 1.75, deur: 1, kant: -1, kozijn: 1, dorpel: 'steen', steen: 1, ijzer: 1, oud: 6 }, { u0: 3.1, u1: 3.6, v0: .75, v1: 1.5, luik: 1, kant: 1, stand: 1, ijzer: 1 }] },
  naad: { steen: 1, oud: 3, zaad: 9, open: () => [{ u0: .75, u1: 1.25, v0: .7, v1: 1.4, dicht: 6 }, { u0: 3.7, u1: 4.2, v0: .8, v1: 1.55, luik: 1, kant: -1, stand: 1, ijzer: 1, oud: 3 }], muur: voet => ({ naad: [{ u: 2.7, kant: -1, oud: 22 }] }) },
  hoger: { steen: 1, oud: 1, zaad: 12, open: () => [{ u0: 2.1, u1: 2.6, v0: .5, v1: 1.15, vulling: 'spijlen', hout: 1, oud: 15 }], muur: voet => ({ ophoging: { v: u => voet + 1.45 + .08 * Math.sin(u * 2), oud: 20 } }) },
  /* levering 4: steenplaten op zwaar timmerwerk, met één herstelde plek */
  steendak: { steen: 1, oud: 14, zaad: 15, dak: 'plaat', lap: [{ u: .68, s: .5, r: .55, oud: 1 }], open: () => [{ u0: .8, u1: 1.65, v0: -.2, v1: 1.75, deur: 1, kant: -1, kozijn: 1, dorpel: 'steen', steen: 1, ijzer: 1, oud: 9 }] },
  storm: { oud: 9, zaad: 11, kapot: 1 },
};
export function maakGevelstuk({ grond, zaad = 1, fijn = 1, soort = 'leem' }) {
  const b = new Bouw(grond, zaad, fijn), r = b.r, F = fijn >= 1, S = STUK[soort], L = 5, D = 1.6, hoog = Math.max(...[-L / 2, 0, L / 2].flatMap(x => [0, -D].map(z => grond(x, z)))), voet = hoog + .34, top = voet + 2.5, hell = S.dak ? .5 : .95, P = [[-L / 2, 0], [L / 2, 0], [L / 2, -D], [-L / 2, -D]];
  b.stuk(() => true);
  if (!S.steen) for (let i = 0; i < 4; i++) { const A = P[(i + 1) % 4], B = P[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]); stapelmuur(b, { A, B, bot: u => grond(meng(A[0], B[0], u / l), meng(A[1], B[1], u / l)) - .05, top: () => voet, fijn: i === 2 ? Math.min(fijn, .5) : fijn, zaad: 3, oud: S.voet ?? S.oud, uit: .09, richel: .3, maat: 1.25, droog: true }); }
  const t2 = (z0, z1, l) => u => top + hell * -(z0 + (z1 - z0) * u / l), kant = [[1, 0], [2, 1], [3, 2], [0, 3]], o = { bot: () => voet, fijn, richel: .09, ...S, open: [] }, gat = (S.open?.() ?? []).map(q => ({ ...q, v0: q.v0 + voet, v1: q.v1 + voet }));
  /* A naar B met buiten rechts: de voorgevel loopt van oost naar west */
  const uitk = []; [[P[1], P[0]], [P[2], P[1]], [P[3], P[2]], [P[0], P[3]]].forEach(([A, B], i) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]); b.stuk(() => true); if (S.steen) { const top_ = i === 0 ? () => top : i === 2 ? () => top + hell * D : t2(A[1], B[1], l); stapelmuur(b, { A, B, bot: u => grond(meng(A[0], B[0], u / l), meng(A[1], B[1], u / l)) - .05, top: top_, fijn: i === 2 ? Math.min(fijn, .5) : fijn, zaad: 5, oud: S.oud, ...(i ? {} : { open: gat, ...S.muur?.(voet) }) }); if (!i && gat.length) openingen(b, { open: gat, fijn, zaad: S.zaad, oud: S.oud }); return; } uitk.push(wand(b, { A, B, top: i === 0 ? () => top : i === 2 ? () => top + hell * D : t2(A[1], B[1], l), ...o, zaad: S.zaad + (i ? i * 13 : 0), ...(i ? {} : { open: gat }), ...(i ? { per: null, schoen: [], fijn: i === 2 ? Math.min(fijn, .5) : fijn } : {}), over: i ? .2 : .55 })); if (!i && gat.length) openingen(b, { open: gat, fijn, zaad: S.zaad, oud: S.oud }); });
  spat(b, 0, b.P.length / 3, grond, S.oud); aarde(b, { P: [P[1], P[0], P[3], P[2]], grond, steen: true, zaad: S.zaad, fijn, druip: [.42, 0, .15, 0], loop: (S.open?.() ?? []).filter(q => q.deur).map(q => [L / 2 - (q.u0 + q.u1) / 2, .5]) });
  if (S.kaal) bouwafval(b, { grond, fijn });
  /* dak: sporen en riet, enkel om de muur in een echte schaduw te zetten */
  b.stuk(() => true); const over = .42, zv = over, za = -D - .15, lg = Math.hypot(zv - za, (zv - za) * hell), nn = een([0, 1, hell]); const dak = (u, s, d) => { const z = meng(zv, za, s); return [meng(-L / 2 - .28, L / 2 + .28, u) + nn[0] * d, top + .02 - z * hell + nn[1] * d + .06, z + nn[2] * d]; };
  kap(b, { P: dak, BB: L + .56, LG: lg, soort: S.dak ?? 'riet', fijn, zaad: S.zaad, oud: S.oud }); if (S.dak) { steendak(b, { P: dak, BB: L + .56, LG: lg, fijn, zaad: S.zaad, oud: S.oud, lap: S.lap }); return b.maak(); }
  rietvlak(b, { p: dak, BR: L + .56, LG: lg, DIK: .3, RIJ: 6, F, zaad: 3, uit: [0, 0, 1] }); for (const u of [0, 1]) rietkant(b, { p: dak, u, LG: lg, DIK: .3, F, naar: [u ? 1 : -1, 0, 0], om: !u });
  return b.maak();
}
