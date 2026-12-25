/* Waterkuil en bronnen: plaatsen waar het grondwater aan de oppervlakte komt. De kom wordt echt in het land uitgehold; het water erin is een vlakje op de hoogte van het
   grondwater, dus het stijgt en zakt vanzelf met de seizoenen en loopt na het graven van onderuit vol. */
import * as THREE from 'three';
import { BRON1 } from './jaar1/plekken.js';
import { EILAND } from './eilanden/nu.js';
import { klem, mix, glad, h2, RIVIER, JAAR1, langs } from './land.js';
import { X0, Z0, NX } from './maat.js';
import { grondwater, vulling } from './waterloop.js';
/* de kuil ligt op de vlakke oever: laag boven het water, buiten het pad en de akkers. diep = tot net onder het grondwater van de droge tijd */
export const KUIL = { x: 4, z: 36, r: 1.75, diep: 1.6 };
/* gevonden met zoekBronnen (waterloop.js) op het reliëf van dit eiland */
export const BRONNEN = [...EILAND ? EILAND.bronnen : [[-106, -6], [14, -146], [-30, -78], [-86, 54]], ...JAAR1 ? BRON1 : []];
export function graafKuilen(land) { const L = land.kuilen = [...JAAR1 ? [] : [{ ...KUIL, soort: 'kuil' }], ...BRONNEN.map(([x, z]) => ({ x, z, r: 1.25, diep: .5, soort: 'bron' }))]; if (!land.fijn) return; for (const k of L) { k.y = land.op(k.x, k.z) - (k.soort === 'kuil' ? .42 : 0); if (k.soort === 'kuil') { const q = langs(RIVIER, k.x, k.z); k.afstand = Math.max(0, q.d - q.v[1]); k.lijn = q.v[0] - .42; } k.bodem = k.y - k.diep; }
  const oud = land.fijn, na = land.nabij, vorm = (k, h, x, z) => { const q = Math.hypot(x - k.x, z - k.z) / k.r * (1 + .12 * Math.sin(Math.atan2(z - k.z, x - k.x) * 3 + k.x)); return q > 2.4 ? h : mix(k.y, h, glad(1.5, 2.4, q)) - k.diep * glad(1.02, .45, q) + (k.soort === 'kuil' ? .1 : .04) * glad(1, 1.2, q) * glad(1.8, 1.4, q); };
  land.fijn = (x, z) => { let h = oud(x, z); for (const k of L) if (Math.abs(x - k.x) < 4 && Math.abs(z - k.z) < 4) h = vorm(k, h, x, z); return h; };
  land.nabij = (x, z, m) => na(x, z, m) || L.some(k => Math.hypot(x - k.x, z - k.z) < k.r * 2.4 + m);
  let n = 0; const R = () => h2(n++, 911); for (const k of L) { for (let j = Math.floor(k.z) - 4; j <= k.z + 4; j++) for (let i = Math.floor(k.x) - 4; i <= k.x + 4; i++) { const q = Math.hypot(i - k.x, j - k.z) / k.r, o = (j - Z0) * NX + i - X0; if (q > 2.5) continue; land.H[o] = land.fijn(i, j); if (q < (k.soort === 'bron' ? 1.3 : .8)) land.vak[o * 4] = k.soort === 'bron' ? 255 : 225; else if (k.soort === 'kuil') land.vak[o * 4 + 2] = Math.max(land.vak[o * 4 + 2], 245 * glad(1.7, 1.15, q)); }
    const m = k.soort === 'kuil' ? 19 : 9, gat = R() * 6.28; for (let i = 0; i < m; i++) { const a = i / m * 6.283 + R() * .25; if (Math.cos(a - gat) > (k.soort === 'kuil' ? .8 : .6)) continue; const q = k.r * (1.1 + .12 * R()), x = k.x + Math.cos(a) * q, z = k.z + Math.sin(a) * q, b = .4 + .22 * R(); land.muren?.push([x, land.fijn(x, z) + .03, z, b, .2 + .12 * R(), .3 + .14 * R(), -a + 1.57 + (R() - .5) * .5, (R() - .5) * .3]); } } }
/* het water zelf; stof = dezelfde als zee en rivier, met stroom.z = -1 voor stil water */
export function kuilWater(land, stof) { const L = land.kuilen ?? [], M = JAAR1 ? 44 : 18, rand = t => JAAR1 ? 1.02 + .07 * Math.sin(t * 3 + 1) + .035 * Math.sin(t * 7) : 1.1 /* grillige oever */, p = new Float32Array(L.length * (M + 1) * 3), s = new Float32Array(p.length), ix = []; L.forEach((k, a) => { for (let i = 0; i <= M; i++) { const o = a * (M + 1) + i, t = i / M * 6.283; p.set([k.x + (i < M ? Math.cos(t) * k.r * rand(t) : 0), -50, k.z + (i < M ? Math.sin(t) * k.r * rand(t) : 0)], o * 3); s.set([0, 0, -1], o * 3); if (i < M) ix.push(o, a * (M + 1) + M, a * (M + 1) + (i + 1) % M); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('stroom', new THREE.BufferAttribute(s, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, stof); m.frustumCulled = false; m.renderOrder = 6; const nu = { peil: 0, grw: 1, tijd: 1e3 }, hoogte = k => k.soort === 'bron' ? k.y - .1 - .3 * klem(1 - nu.grw) : vulling(k.bodem, grondwater(k.afstand, k.lijn, nu.peil, nu.grw), nu.tijd);
  const zet = o => { Object.assign(nu, o); L.forEach((k, a) => { const y = k.water = hoogte(k); for (let i = 0; i <= M; i++) p[(a * (M + 1) + i) * 3 + 1] = y < k.bodem + .03 ? -50 : y; }); g.attributes.position.needsUpdate = true; };
  return { mesh: m, zet, nu, graaf() { nu.tijd = 0; }, stap(dt) { if (nu.tijd < 60) zet({ tijd: nu.tijd + dt }); } }; }
/* planten blijven weg uit het water en van de rand */
export const inKuil = (x, z, m = 0) => [...JAAR1 ? [] : [[KUIL.x, KUIL.z, KUIL.r]], ...BRONNEN.map(b => [...b, 1.1])].some(k => Math.hypot(x - k[0], z - k[1]) < k[2] * 1.35 + m);
