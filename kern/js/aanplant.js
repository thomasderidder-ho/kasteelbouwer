/* Aanplant die met de jaren meegroeit: struweel op een wal dat de oever vasthoudt, en een windscherm achter een muurtje.
   Elke plant blijft van jaar 0 tot jaar 10 dezelfde: plaats, helling, aantal stammen en de kant waar elke tak vertrekt liggen vast in haar zaad. Enkel de leeftijd verandert.
   Een tak die op 1,4 m hoogte ontstaat, blijft op 1,4 m hoogte zitten; de plant groeit aan haar toppen, wordt dikker en verliest onderaan blad. Zo herken je haar later terug.

   Soorten (geraadpleegd 24 december 2026):
   - grijze wilg, Salix atrocinerea: struik van 1 tot 4 m met vele stammen, langs oevers, bladverliezend (Conservatoire botanique national de Brest; INPN vermeldt ze voor Corsica). Stekken schieten vlot wortel
   - zwarte els, Alnus glutinosa: smalle, doorzichtige boom van natte oevers (INRAE, overzicht van oeververdediging met levend hout): als jonge plant gezet, want stekken mislukken bijna altijd
   - tamarisk, Tamarix africana: kust van Corsica, tot 6 à 7 m, verdraagt zout en wind, loopt opnieuw uit (Jardin Thuret, INRAE)
   - filaria als trage, wintergroene vulling
   Een windscherm werkt het best als het half doorlaat (Royal Horticultural Society: 50 tot 60 % open). Hoogte per jaar = eigen schatting binnen de volwassen maat. */
import * as THREE from 'three';
import { h2 } from './land.js';
import { G as GA } from './seizoen.js';
const V = (...a) => new THREE.Vector3(...a), G = 2.39996, klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), zacht = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/* h0 = hoogte bij het planten, H = hoogte waar de groei naartoe loopt, tau = traagheid in jaren */
export const SOORT = {
  wilg: { naam: 'Grijze wilg', vorm: 'wilg9', h0: .4, H: 4.1, tau: 4.2, stammen: 11, wijd: .5, open: .34, blad: [84, 100, 58], hout: [66, 60, 44], bloem: [178, 172, 120], bloei: { bloei: .3 }, valt: true },
  els: { naam: 'Zwarte els', vorm: 'els9', h0: .8, H: 10.5, tau: 8.5, stammen: 2, boom: true, wijd: .05, open: .2, blad: [66, 90, 40], hout: [70, 62, 52], valt: true },
  tamarisk: { naam: 'Tamarisk', vorm: 'tamarisk9', h0: .45, H: 3.9, tau: 4.4, stammen: 9, wijd: .52, open: .4, hang: .5, fijn: .8, fijner: .5, dichter: 2.4, blad: [104, 120, 84], hout: [88, 60, 46], bloem: [206, 158, 158], bloei: { bloei: .22, groei: .12 }, valt: true },
  tamariskboom: { naam: 'Tamarisk op stam', vorm: 'tamarisk9', h0: .7, H: 6.6, tau: 5.2, stammen: 1, boom: true, wijd: .2, open: .4, hang: .55, fijn: .95, fijner: .5, dichter: 2.4, blad: [110, 126, 90], hout: [84, 58, 45], bloem: [206, 158, 158], bloei: { bloei: .16, groei: .1 }, valt: true },
  filaria: { naam: 'Filaria', vorm: 'filaria9', h0: .3, H: 3.1, tau: 7.5, stammen: 8, wijd: .36, open: .06, blad: [54, 70, 42], hout: [80, 70, 58] } };
export const hoogteIn = (s, t) => s.h0 + (s.H - s.h0) * (1 - Math.exp(-Math.max(0, t) / s.tau));
/* scheut vol blad langs een lijst punten, zoals in struikvorm.js */
const pluim = (P, T, pt, r, zaad, m, bloem = 0) => { const n = pt.length - 1, R = pt.map((p, i) => { const t = i / n, w = i === 0 || i === n ? 0 : r * (t < .4 ? .75 : 1.05 - .5 * t); return Array.from({ length: m }, (_, k) => { const a = k / m * 6.2832 + i * .6, q = w * (.7 + .6 * h2(zaad + k, i + 3)); return V(p.x + Math.cos(a) * q, p.y + (h2(zaad + k, i + 40) - .5) * w * .5, p.z + Math.sin(a) * q); }); });
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = R[i][k], b = R[i][(k + 1) % m], c = R[i + 1][(k + 1) % m], d = R[i + 1][k]; for (const D of i === 0 ? [[a, d, c]] : i === n - 1 ? [[a, c, b]] : [[a, d, c], [a, c, b]]) { const t = bloem && h2(zaad * 3 + k, i + D.length) < bloem ? 100 : 255; for (const v of D) { P.push(v.x, v.y, v.z); T.push(t); } } } };
const buis = (P, T, a, b, da, db, m) => { const d = b.clone().sub(a).normalize(), u = (Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).cross(d).normalize(), v = d.clone().cross(u), q = (o, w, k) => { const t = k / m * 6.2832; return o.clone().addScaledVector(u, Math.cos(t) * w).addScaledVector(v, Math.sin(t) * w); }; for (let k = 0; k < m; k++) for (const p of [q(a, da, k), q(a, da, k + 1), q(b, db, k + 1), q(a, da, k), q(b, db, k + 1), q(b, db, k)]) { P.push(p.x, p.y, p.z); T.push(0); } };
/* de vorm van één plant op leeftijd t (jaren). wind = richting waar de plant van weg leunt */
export function vorm(soort, zaad, t, wind = null) { const s = SOORT[soort], P = [], T = [], R = k => h2(zaad, k), leun = wind ? V(Math.sin(wind), 0, -Math.cos(wind)).multiplyScalar(s.boom ? .3 : .16) : V();
  for (let k = 0; k < s.stammen; k++) { const geboren = k < 3 ? 0 : (k - 2) * .55 * (.7 + .6 * R(k)); if (t < geboren) continue;
    const lt = t - geboren, deel = s.boom ? (k ? .62 : 1) : .74 + .34 * R(k + 20), h = hoogteIn(s, lt) * deel, a = k * G + R(1) * 6.28, uit = s.boom ? (k ? .22 : .03) : s.wijd * (.35 + .75 * Math.sqrt((k + .5) / s.stammen)), voet = s.boom ? .06 * k : .03 + .13 * R(k + 30) ** 2, bocht = (R(k + 40) - .5) * 1.1;
    /* de stam op hoogte y ligt vast: hij hangt enkel van y af, niet van de leeftijd */
    const as = y => { const q = y / 3.2; return V(Math.cos(a) * (voet + uit * y * (.55 + .45 * q)) + Math.sin(y * 1.7 + k) * .05 * y * bocht * 2, y, Math.sin(a) * (voet + uit * y * (.55 + .45 * q)) + Math.cos(y * 1.4 + k * 2) * .05 * y * bocht * 2).addScaledVector(leun, y * q * .8); };
    const dik = (s.boom ? .012 + .0125 * h : .008 + .0075 * h) * (k ? .8 : 1), n = Math.max(3, Math.ceil(h / .45)), w0 = i => dik * (1 - .86 * i / n); for (let i = 0; i < n; i++) buis(P, T, as(i ? h * i / n : -.18), as(h * (i + 1) / n), w0(i), w0(i + 1), s.boom ? 6 : 4);
    /* zijtakken op vaste hoogte: ze ontstaan zodra de top er voorbij is en groeien daarna trager door. Onderaan valt het blad op den duur weg. Elke tak draagt twee of drie twijgen, zodat het blad in losse plukken zit met lucht ertussen */
    const stap = s.boom ? .3 : .4, tuit = s.hang || 0, f = s.fijn || 1; for (let j = 0, y = .22 + .2 * R(k + 50); y < h - .12; j++, y += stap * (.7 + .6 * h2(zaad + k, j))) { const over = h - y, z = zaad + k, kaal = y < h * s.open && h2(z, j + 90) < zacht(h * s.open, h * s.open * .35, y) * zacht(1.2, 2.6, h); if (kaal) continue;
      const w = a + j * G + (s.boom ? 0 : (h2(z, j + 60) - .5) * 1.4), l = Math.min(.29 * h, .16 + (s.boom ? .36 : .24) * over) * (.6 + .6 * h2(z, j + 70)), A = as(y), stijg = (s.boom ? .42 : .6) - tuit * .3, op = (q, w2, l2, st) => q.clone().add(V(Math.cos(w2) * l2, l2 * st, Math.sin(w2) * l2)), E = op(A, w, l, stijg), dw = dik * (.2 + .2 * Math.min(1, l));
      if (l > .22) buis(P, T, A, E, dw, dw * .45, 3); const r = (s.boom ? .15 : .19) * f * (.35 + .8 * Math.min(1, l)), tw = l > .75 ? 4 : l > .4 ? 3 : 1;
      for (let q = 0; q < tw; q++) { const e = tw === 1 ? .2 : .38 + .62 * q / (tw - 1), B = A.clone().lerp(E, e), w2 = w + (q === tw - 1 ? 0 : (q % 2 ? 1 : -1) * (.75 + .4 * h2(z, j * 5 + q))), l2 = l * (tw === 1 ? .8 : .52) * (.8 + .4 * h2(z, j * 5 + q + 200)) + .06, C = op(B, w2, l2 * .55, stijg + .1), D = op(C, w2, l2 * .6, stijg - .15 - tuit * 1.3); if (l > .75) buis(P, T, B, C, dw * .4, dw * .22, 3); pluim(P, T, [B.clone().lerp(C, .15), C, D], r * (.8 + .4 * h2(z, j * 5 + q + 80)), z * 7 + j * 5 + q, 4, s.bloem ? .9 : 0); } }
    /* de top: een verse scheut */
    const B = as(Math.max(.08, h - .42 * Math.min(1, h))), C = as(h), D = C.clone().add(V(Math.cos(a) * .1, .12 + .08 * h2(zaad, k + 3) - tuit * .1, Math.sin(a) * .1)); pluim(P, T, [B, B.clone().lerp(C, .6), D], .05 + .035 * Math.min(2.4, h), zaad * 5 + k, 4); }
  return [P, T, s]; }

/* takkenscherm tegen de geiten en stokken, enkel de eerste jaren; en de wal zelf wordt met de jaren groen */
export function maakAanplant({ K, lijst }) { const PL = K.planten, groep = new THREE.Group(), stof = {}; let nu = -1;
  /* dezelfde stoffen als de andere planten, maar deze vormen gaan ver weg niet over in een vlak kaartje: ze blijven staan en verliezen enkel hun losse blaadjes */
  for (const [n, m] of [['dicht', PL.dichtM], ['blad', PL.bladM]]) { const q = stof[n] = new THREE.MeshLambertMaterial({ side: m.side }); q.customProgramCacheKey = () => 'aanplant-' + n; q.onBeforeCompile = (sh, r) => { m.onBeforeCompile(sh, r); sh.vertexShader = sh.vertexShader.replace(/vZ = clamp\([^;]*;/, 'vZ = 1.;'); }; }
  const diep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); diep.onBeforeCompile = sh => { sh.uniforms.uKaal = GA.uKaal; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 kl; uniform vec4 uKaal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif (kl.a > .1 && kl.a < .9 && uKaal.x > .5) transformed = vec3(0.);'); };
  const er = lijst.map(p => ({ ...p, s: null })), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0);
  const weg = p => { if (!p.s) return; for (const m of p.mesh) { groep.remove(m); m.dispose(); } PL.los.weg(p.s); p.s = null; };
  function zet(t) { if (t === nu) return 0; nu = t; const b = performance.now(); let tel = 0; for (const p of er) { weg(p); const lt = t - (p.later || 0); if (lt < 0) continue; const [P, T, o] = vorm(p.soort, p.zaad, lt * (p.groei || 1), p.wind), s = p.s = PL.los.bouw(o.vorm, P, T, o.blad, o.hout, o.bloem || o.blad, { klasse: o.valt ? 'loof' : 'altijd', ...(o.valt && { kaal: -1 }), bloei: o.bloei || {}, fijner: o.fijner || .5, dichter: o.dichter || 1.5 }); PL.los.bij(s); p.R = s.R; p.h = s.h;
      const iL = new THREE.InstancedBufferAttribute(new Float32Array([p.licht || 1, s.R, .5, (h2(p.zaad, 91) - .5) * .3]), 4), y = p.y ?? K.land.op(p.x, p.z); M4.compose(V(p.x, y, p.z), Q.setFromAxisAngle(Y, 0), V(1, 1, 1)); s.geo.setAttribute('iL', iL); const m = new THREE.InstancedMesh(s.geo, stof.dicht, 1); m.setMatrixAt(0, M4); m.castShadow = true; m.customDepthMaterial = diep; p.mesh = [m]; tel += s.t.length / 3; if (s.sch) { s.sch.geo.setAttribute('iL', iL); const q = new THREE.InstancedMesh(s.sch.geo, stof.blad, 1); q.setMatrixAt(0, M4); q.frustumCulled = false; p.mesh.push(q); tel += s.sch.geo.attributes.position.count / 3; } for (const q of p.mesh) { q.renderOrder = 1; groep.add(q); } }
    K.ren.shadowMap.needsUpdate = true; K.vuil = true; T_.ms = performance.now() - b; T_.driehoeken = tel; return tel; }
  const T_ = { groep, zet, er, stof, ms: 0, driehoeken: 0, volg(cam) { for (const p of er) if (p.s && p.mesh[1]) p.mesh[1].visible = cam.position.distanceTo(p.mesh[0].getWorldPosition(new THREE.Vector3())) >= 0 && Math.hypot(cam.position.x - p.x, cam.position.z - p.z) < p.R * PL.uni.uSchil.value * 1.05; } }; return T_; }
