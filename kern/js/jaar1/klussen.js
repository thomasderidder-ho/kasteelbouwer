/* Jaar 1: dagelijkse werkjes. De regels (ronde/js/jaar.js) zeggen enkel dat iemand ergens bezig is en hoelang al; hier staat hoe dat eruitziet op die plek.
   De regels merken niets van wat hier gebeurt: iemand die voor het beeld het water in stapt, staat voor de regels nog op het strand, en is op tijd terug.
   voor(w, i, ...) geeft: dx, dz (verschuiving), a (kijkrichting), klus (houding en handen, zie kamp/klus.js), breed (voetstand) en na() (gerei tekenen als de handen bekend zijn). */
import * as THREE from 'three';
import { verzamelt } from '../../../ronde/js/jaar.js';
import { PEIL } from '../kust/baai.js';
import { Z, deining } from '../kust/zee.js';
import { lijn } from '../kamp/tuig.js';
import { werpnet, netDragen, netSchudden, WERP, zacht } from '../kamp/klus.js';
import { maakWerpnet } from './model/werpnet.js';
import { maakGerei } from './model/gerei.js';
import { OVER } from './model/bouw.js';
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), meng = (a, b, t) => a + (b - a) * t, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), VLAS = new THREE.Color('#b8a47c');
/* wie doet waar mee? in uitvoeren weet beeld.js dat nog voor iemand ter plaatse is, zodat hij met zijn net op de schouder vertrekt */
export function eters(R) { const uit = new Map(); if (R.fase !== 'uitvoeren') return uit; const l = verzamelt(R); let n = 0; R.wie.forEach((w, i) => { if (w.rol === 'eten') uit.set(i, l[n++] || R.wijze); }); return uit; }

export function maakKlussen({ KERN, groep, Fi, grond, cam }) {
  const G = maakGerei(groep, cam, OVER), S = new Map(), netten = [], sim = KERN.sim, rim = sim?.rimpel, m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), een = V3(1, 1, 1);
  const zee = (x, z) => sim?.hoogte?.(x, z) ?? deining(x, z)[0], water = (x, z) => PEIL + zee(x, z), leg = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => m1.compose(V3(x, y, z), q1.setFromEuler(e1.set(rx, ry, rz, 'YXZ')), V3(s, s, s));
  let wat = new Map(), dt = 0, t = 0, dichtst = null, spetter = true;
  /* de zee ligt daar waar de grond het laagst is; hoe ver hij moet waden tot het water aan de knie komt */
  function kust(x, z) { let best = 1e9, a = 0; for (let i = 0; i < 24; i++) { const h = i / 24 * 6.2832; let s = 0; for (const r of [3, 5, 7]) s += grond(x + Math.cos(h) * r, z + Math.sin(h) * r); if (s < best) { best = s; a = h; } } /* geen rots waar het net valt */ const keien = KERN.kamp?.keien?.lijst || [], vrij = h => { let m = 9; for (const k of keien) if (Math.abs(k.x - x) < 14 && Math.abs(k.z - z) < 14 && k.top > PEIL - .35) for (const r of [3, 6, 8]) m = Math.min(m, Math.hypot(k.x - x - Math.cos(h) * r, k.z - z - Math.sin(h) * r) - k.r - (r > 3 ? 1.9 : .5)); return m; }; { let b = vrij(a), a0 = a; for (const o of [.25, -.25, .5, -.5, .75, -.75, 1, -1]) if (b < 0) { const v = vrij(a0 + o); if (v > b + .1) { b = v; a = a0 + o; } } }
    const c = Math.cos(a), s = Math.sin(a); let ver = 0; while (ver < 4.6 && PEIL - grond(x + c * ver, z + s * ver) < .36) ver += .15; const steil = Math.max(...[0, 1, 2, 3, 4, 5, 6].map(k => Math.abs(grond(x + c * (k + 1), z + s * (k + 1)) - grond(x + c * k, z + s * k)))); return { a, ver, steil }; }
  const staat = w => { let s = S.get(w); if (!s) S.set(w, s = { k: 0, soort: null }); return s; };
  /* benen in het water: kringen, en een plons bij elke stap */
  function benen(naam, st, s) { if (!rim || !spetter) return; const wl = water(st.x, st.z); if (st.y > wl + .2) return; dichtst ??= [st.x, st.z]; st.voet.forEach((q, k) => { const w = Math.min(.8, wl - grond(q.x, q.z)); if (w < .02) return; const zw = q.u >= 0 ? 1 : 0; rim.door(naam + '.' + k, q.x, q.z, .2, Math.min(.5, .16 + w * .8), zw ? -1.1 : 0, .15 + zw * Math.min(1, w * 6) * 1.6); if (s['v' + k] !== undefined && s['v' + k] !== zw) rim.plons(q.x, wl, q.z, zw ? 4 : 9, zw ? .8 : 1.1, Math.cos(st.a) * .3, Math.sin(st.a) * .3); s['v' + k] = zw; }); }
  const netVan = (s, d) => { const f = d < 14 ? 1 : d < 45 ? .5 : .25; let o = netten.find(q => q.f === f && !q.bezet); if (!o) netten.push(o = { f, net: maakWerpnet(groep, f) }); o.bezet = true; return o.net; };
  const opSchouder = c => { const z = c.f.stijl.rechts ? 1 : -1; m1.multiplyMatrices(c.romp, m2.makeTranslation(-.02, .625, z * .155 * c.f.breed)); G.zet('netschouder', m1); };
  const palm = (c, k) => { const e = c.hand[k].elements; return [e[12], e[13], e[14]]; };

  const VIS = {
    /* ondiep water: waden tot de knie, het net werpen, terug naar de korf en uitschudden. Eén worp per beurt van twintig seconden */
    net(s, w, i, d) { const K = s.kust, c = Math.cos(K.a), n = Math.sin(K.a), IN = 4, UIT = IN + WERP.klaar, KORF = 17.7, op = d < IN ? zacht(0, 1, d / IN) * .35 + klem(d / IN) * .65 : d < UIT ? 1 : 1 - klem((d - UIT) / (KORF - UIT)), ver = K.ver * op, fase = d < IN ? 0 : d < UIT ? 1 : d < KORF ? 2 : 3, tw = d - IN, stil = fase === 1;
      const uit = { dx: c * ver, dz: n * ver, a: fase < 2 ? K.a : K.a + Math.PI, breed: stil && tw > 2.4 && tw < 5 ? [-.27, .06] : stil ? [-.09, .07] : fase === 3 ? [.04, .08] : undefined };
      uit.klus = stil ? werpnet(tw) : fase === 3 ? netSchudden(d - KORF) : netDragen(d);
      const kx = w.x - c * .62, kz = w.z - n * .62;                   // de korf staat op het droge
      uit.na = (C, st) => { const h = [palm(C, 0), palm(C, 1)], dist = Math.hypot(cam.position.x - st.x, cam.position.z - st.z), net = netVan(s, dist), wl = water(st.x + c * 3, st.z + n * 3), vis_ = fase > 1 || stil && tw > WERP.haal + 1.6, uitgeschud = fase === 3 ? klem((d - KORF - .8) / 1.1) : 0;
        const r = net.zet({ wijze: stil ? 'water' : fase > 1 ? 'buidel' : 'hand', t: tw, hl: h[0], hr: h[1], x: st.x, z: st.z, a: K.a, wl, bodem: grond, bodem0: Math.max(st.y, fase === 1 ? wl - .12 : st.y), druk: vis_ ? 1 - uitgeschud : 0, lang: fase === 3 ? .5 : .8, kort: fase === 0 ? .8 : .95, klok: t });
        /* de lijn: van zijn linkerhand naar het midden van het net, met een lus die nog in de hand ligt */
        if (stil && tw > WERP.los) { const los = tw < WERP.haal ? .05 + .25 * (1 - zacht(WERP.zonk - 1.2, WERP.zonk, tw)) : .02, van = V3(...h[tw > WERP.haal && h[1][1] > h[0][1] ? 1 : 0]); if (van.distanceTo(r.top) > .12) lijn(Fi, van, r.top, .0045, VLAS, 'touwlijn', los); }
        if (vis_) for (let k = 0; k < 4; k++) { const val = fase === 3 ? klem((d - KORF - .75 - k * .28) / .3) : 0; if (val >= 1) continue; const sp = Math.max(0, Math.sin(t * (17 + k * 2.3) + k * 2)) ** 2 * (Math.sin(t * 1.7 + k * 2.1) > -.1 ? 1 : .15), a = k * 1.9 + .4, y = r.vis.y + .02 + k * .035; G.zet('vis', leg(meng(r.vis.x + Math.cos(a) * .03, kx, val), meng(y, st.y + .2, val * val), meng(r.vis.z + Math.sin(a) * .03, kz, val), a * 2 + sp * .5, .3 * sp, 1.1 - .5 * k + sp * .8, .8)); }
        G.zet(d > KORF + 1.7 ? 'viskorfvol' : 'viskorf', leg(kx, grond(kx, kz) - .01, kz, i * 1.3));
        benen('vis' + i, st, s); if (rim && spetter && stil) { const tl = tw - WERP.los - WERP.vlucht; if (tl >= 0 && !(s.tl >= 0)) for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283, x = st.x + c * 3.55 + Math.cos(a) * 1.7, z = st.z + n * 3.55 + Math.sin(a) * 1.7; rim.plons(x, wl, z, 8, 1.5 + .8 * Math.abs(Math.sin(k * 2.7)), Math.cos(a) * .15, Math.sin(a) * .15); } if (tl >= -.02 && tl < .25) for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; rim.door('net' + i + k, st.x + c * 3.55 + Math.cos(a) * 1.65, st.z + n * 3.55 + Math.sin(a) * 1.65, .22, .1, -3, 1.6); } s.tl = tl; if (tw > WERP.haal && tw < WERP.op + .6) rim.door('hl' + i, r.vis.x, r.vis.z, .28, .14, Math.sin(t * 9) * .8, .5); if (tw > WERP.op + .2 && tw < WERP.klaar && Math.sin(t * 23) > .2) rim.plons(r.vis.x, r.vis.y - .1, r.vis.z, 2, .15); } else s.tl = -1;
        if (fase === 2 && d < KORF - 1 && spetter && rim && Math.sin(t * 19 + i) > .75) rim.plons(r.vis.x, r.vis.y - .12, r.vis.z, 1, .05); };
      return uit; },
  };

  return { G, get netten() { return netten.length; },
    begin(R, dt_, t_) { dt = dt_; t = t_; wat = eters(R); G.begin(); for (const q of netten) q.bezet = false; dichtst = null; spetter = KERN.kwal !== 'licht' || true; },
    voor(w, i) { const s = staat(w), eet = wat.get(i); let uit = null; const d = w.duur || 0;
      if (w.doet === 'vissen' && w.stil && !w.kant) { const sl = w.x.toFixed(1) + w.z.toFixed(1); if (s.sl !== sl) { s.sl = sl; s.kust = kust(w.x, w.z); } uit = VIS.net(s, w, i, d); }
      if (uit) { s.k = Math.min(1, s.k + dt / .45); s.laatst = uit.klus; uit.klus.w = zacht(0, 1, s.k); const na = uit.na; uit.klus.na = C => na(C, uit.st); return uit; }
      s.tl = -1; if (s.k > 0) { s.k -= dt / .45; if (s.k > 0 && s.laatst) return { dx: 0, dz: 0, klus: { ...s.laatst, w: zacht(0, 1, s.k), na: eet === 'vissen' ? C => opSchouder(C) : null }, los: true }; }
      if (eet === 'vissen' && !w.zit) return { dx: 0, dz: 0, klus: { h: {}, doel: [], w: 0, na: C => opSchouder(C) }, los: true };
      return null; },
    eind() { for (const q of netten) if (!q.bezet) q.net.weg(); G.eind(); if (dichtst && rim && Math.hypot(cam.position.x - dichtst[0], cam.position.z - dichtst[1]) < 90) rim.richt(...dichtst); } };
}
